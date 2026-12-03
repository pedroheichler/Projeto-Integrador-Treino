import { beforeEach, describe, expect, it, vi } from 'vitest';

// A fila fala com o servidor só por api.from(tabela).upsert(dados): é o que trocamos aqui.
const upsert = vi.fn<(tabela: string, dados: Record<string, unknown>) => Promise<{ error: unknown }>>();

vi.mock('./api', () => ({
  api: {
    from: (tabela: string) => ({
      upsert: (dados: Record<string, unknown>) => upsert(tabela, dados),
    }),
  },
}));

const ok = { error: null };
const semRede = { error: { code: 'network', message: 'Sem conexão com o servidor.' } };
const recusado = { error: { code: 'forbidden', status: 403, message: 'Sem permissão.' } };

let online = true;

/** Carrega o módulo do zero, com a fila vazia, como ao abrir o app. */
async function abrirApp() {
  vi.resetModules();
  return import('./offlineQueue');
}

const serie = (dados: Record<string, unknown>) => ({
  tipo: 'set_log' as const,
  chave: 'ex1:2026-11-28:0',
  dados: { user_id: 'u1', exercise_id: 'ex1', date: '2026-11-28', set_index: 0, ...dados },
});

beforeEach(() => {
  online = true;
  upsert.mockReset();
  upsert.mockResolvedValue(ok);

  const guardado = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => guardado.get(k) ?? null,
    setItem: (k: string, v: string) => { guardado.set(k, v); },
    removeItem: (k: string) => { guardado.delete(k); },
  });
  vi.stubGlobal('navigator', { get onLine() { return online; } });
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('fila offline', () => {
  it('mantém a série marcada quando o peso é ajustado depois, ainda sem conexão', async () => {
    const fila = await abrirApp();
    online = false;

    await fila.enfileirar(serie({ weight: null, done: true }));
    // O ajuste de peso não informa "done": não pode apagar a marcação que já estava na fila
    await fila.enfileirar(serie({ weight: 40 }));

    online = true;
    await fila.sincronizar();

    expect(upsert).toHaveBeenCalledTimes(1);
    expect(upsert.mock.calls[0][1]).toMatchObject({ weight: 40, done: true });
    expect(fila.pendentes()).toBe(0);
  });

  it('não regrava o valor antigo da fila por cima de um envio mais novo que deu certo', async () => {
    const fila = await abrirApp();

    upsert.mockResolvedValueOnce(semRede);
    await fila.enfileirar(serie({ weight: 50 }));
    expect(fila.pendentes()).toBe(1);

    await fila.enfileirar(serie({ weight: 55 }));
    expect(fila.pendentes()).toBe(0);

    await fila.sincronizar();
    const pesosEnviadosComSucesso = upsert.mock.calls.slice(1).map(chamada => chamada[1].weight);
    expect(pesosEnviadosComSucesso).toEqual([55]);
  });

  it('não descarta o que está pendente por causa de falha de rede', async () => {
    const fila = await abrirApp();
    online = false;
    await fila.enfileirar(serie({ weight: 40, done: true }));

    // Wi-Fi ligado, mas o servidor não responde: pode acontecer muitas vezes seguidas
    online = true;
    upsert.mockResolvedValue(semRede);
    for (let i = 0; i < 8; i++) await fila.sincronizar();
    expect(fila.pendentes()).toBe(1);

    upsert.mockResolvedValue(ok);
    await fila.sincronizar();
    expect(fila.pendentes()).toBe(0);
  });

  it('desiste de um registro que o servidor recusa cinco vezes', async () => {
    const fila = await abrirApp();
    online = false;
    await fila.enfileirar(serie({ weight: 40 }));

    online = true;
    upsert.mockResolvedValue(recusado);
    for (let i = 0; i < 5; i++) await fila.sincronizar();
    expect(fila.pendentes()).toBe(0);
  });

  it('guarda o que foi registrado enquanto a sincronização estava em andamento', async () => {
    const fila = await abrirApp();
    online = false;
    await fila.enfileirar(serie({ weight: 40 }));

    online = true;
    let responder!: (resultado: { error: unknown }) => void;
    upsert.mockReturnValueOnce(new Promise(resolve => { responder = resolve; }));
    const sincronizando = fila.sincronizar();

    // A conexão cai no meio do envio e o usuário marca outra série
    online = false;
    await fila.enfileirar({ ...serie({ weight: 45 }), chave: 'ex1:2026-11-28:1' });

    responder(ok);
    await sincronizando;
    expect(fila.pendentes()).toBe(1);
  });
});
