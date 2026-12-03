import { beforeEach, describe, expect, it, vi } from 'vitest';

type Call = [method: string, args: unknown[]];
type Answer = { data: unknown; error: { message: string } | null };

// Cliente falso: guarda as chamadas encadeadas e responde o que o teste mandar
const fake = vi.hoisted(() => ({
  queries: [] as { table: string; calls: Call[] }[],
  answer: (_table: string, _calls: Call[]): Answer => ({ data: [], error: null }),
}));

vi.mock('./api', () => ({
  api: {
    from(table: string) {
      const calls: Call[] = [];
      fake.queries.push({ table, calls });
      const builder: any = new Proxy({}, {
        get(_target, prop: string) {
          if (prop === 'then') {
            return (resolve: (a: Answer) => unknown, reject: (e: unknown) => unknown) =>
              Promise.resolve(fake.answer(table, calls)).then(resolve, reject);
          }
          return (...args: unknown[]) => { calls.push([prop, args]); return builder; };
        },
      });
      return builder;
    },
    rpc: (fn: string) => Promise.resolve(fake.answer(`rpc:${fn}`, [])),
  },
}));

import { collectWeekFacts } from './weeklyReport';
import { effectiveWaterGoal } from './waterGoal';

const has = (calls: Call[], method: string, ...args: unknown[]) =>
  calls.some(([m, a]) => m === method && JSON.stringify(a) === JSON.stringify(args));

beforeEach(() => {
  fake.queries.length = 0;
  fake.answer = () => ({ data: [], error: null });
});

describe('meta de água (RN03)', () => {
  it('a meta salva pelo usuário vem primeiro', () => {
    expect(effectiveWaterGoal(2500, 90)).toBe(2500);
  });

  it('sem meta salva: 35 ml por kg, arredondado para 10 ml', () => {
    expect(effectiveWaterGoal(null, 90)).toBe(3150);
    expect(effectiveWaterGoal(undefined, 72.5)).toBe(2540);
  });

  it('sem meta e sem peso: 2000 ml', () => {
    expect(effectiveWaterGoal(null, null)).toBe(2000);
    expect(effectiveWaterGoal(null, 0)).toBe(2000);
  });
});

describe('collectWeekFacts', () => {
  it('a meta de água usa o último peso registrado, mesmo de semanas atrás', async () => {
    fake.answer = (table, calls) => {
      if (table === 'body_weight') {
        // Só a consulta do peso mais recente (limit 1) acha a pesagem antiga
        return { data: has(calls, 'limit', 1) ? [{ date: '2026-01-05', weight: 90 }] : [], error: null };
      }
      if (table === 'water_intake') {
        const days = ['01', '02', '03', '04', '05', '06', '07'];
        return { data: days.map(d => ({ date: `2026-02-${d}`, ml: 2500 })), error: null };
      }
      // Sem meta salva (maybeSingle devolve null)
      if (table === 'diet_settings') return { data: null, error: null };
      return { data: [], error: null };
    };

    const facts = await collectWeekFacts('u1');
    expect(facts.pesoAtual).toBe(90);
    // 2500 ml por dia não bate a meta de 3150 ml (35 ml × 90 kg)
    expect(facts.diasComMetaAgua).toBe(0);
  });

  it('só séries concluídas contam para "carga subiu"', async () => {
    await collectWeekFacts('u1');
    const setLogs = fake.queries.find(q => q.table === 'set_logs')!;
    expect(has(setLogs.calls, 'eq', 'done', true)).toBe(true);
  });

  it('consulta que falha não vira zero: o resumo não é gerado', async () => {
    fake.answer = table =>
      table === 'water_intake'
        ? { data: null, error: { message: 'Sem conexão com o servidor.' } }
        : { data: [], error: null };

    await expect(collectWeekFacts('u1')).rejects.toThrow(/dados da semana/);
  });
});
