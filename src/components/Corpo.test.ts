import { describe, expect, it } from 'vitest';
import { movingAverage, weightTrend } from './Corpo';

const p = (date: string, weight: number) => ({ id: date, date, weight });

describe('movingAverage', () => {
  it('usa os registros dos últimos 7 dias, não os últimos 7 registros', () => {
    const avg = movingAverage([p('2026-10-01', 90), p('2026-10-31', 80), p('2026-11-01', 82)]);
    expect(avg.map(a => a.avg)).toEqual([90, 80, 81]);
  });

  it('a janela inclui o registro de 6 dias atrás e deixa de fora o de 7', () => {
    const avg = movingAverage([p('2026-11-01', 70), p('2026-11-02', 80), p('2026-11-08', 90)]);
    expect(avg[2]).toEqual({ date: '2026-11-08', avg: 85 });
  });
});

describe('weightTrend', () => {
  it('sem registros, ou com um só, não há tendência', () => {
    expect(weightTrend([])).toBeNull();
    expect(weightTrend([p('2026-11-01', 80)])).toBeNull();
  });

  it('pesagem diária: compara a média de hoje com a de 7 dias atrás', () => {
    const points = [1, 2, 3, 4, 5, 6, 7].map(d => p(`2026-11-0${d}`, 80));
    points.push(p('2026-11-08', 73));
    const trend = weightTrend(points)!;
    expect(trend.days).toBe(7);
    expect(trend.delta).toBeCloseTo(-1, 5); // média (80×6 + 73) / 7 = 79, contra 80
  });

  it('pesagem semanal: compara com a semana anterior', () => {
    const trend = weightTrend([p('2026-11-01', 82), p('2026-11-08', 81), p('2026-11-15', 80.5)])!;
    expect(trend.days).toBe(7);
    expect(trend.delta).toBeCloseTo(-0.5, 5);
  });

  it('registros a um mês de distância não viram variação "na semana"', () => {
    const trend = weightTrend([p('2026-10-01', 80), p('2026-10-31', 79)])!;
    expect(trend.days).toBe(30);
    expect(trend.delta).toBeCloseTo(-1, 5);
  });

  it('menos de uma semana de registros: variação real no período', () => {
    const trend = weightTrend([p('2026-11-01', 80), p('2026-11-02', 79)])!;
    expect(trend.days).toBe(1);
    expect(trend.delta).toBeCloseTo(-1, 5);
  });
});
