import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  cancelRestEndNotification,
  remainingSeconds,
  scheduleRestEndNotification,
  showRestEndInBrowser,
  startRestTimer,
} from './restTimer';

afterEach(() => vi.unstubAllGlobals());

describe('cronômetro de descanso', () => {
  it('começa com o tempo cheio e a hora em que termina', () => {
    expect(startRestTimer('supino', 60, 1_000_000)).toEqual({
      exerciseId: 'supino', remaining: 60, total: 60, endsAt: 1_060_000,
    });
  });

  it('o tempo que falta vem do relógio, não da contagem de segundos', () => {
    const timer = startRestTimer('supino', 60, 1_000_000);
    // O app ficou 45 s em segundo plano, com a contagem da tela parada
    expect(remainingSeconds(timer.endsAt, 1_045_000)).toBe(15);
  });

  it('arredonda para cima: só zera quando o tempo acabou de verdade', () => {
    expect(remainingSeconds(1_060_000, 1_059_200)).toBe(1);
    expect(remainingSeconds(1_060_000, 1_060_000)).toBe(0);
  });

  it('depois do fim continua em zero', () => {
    expect(remainingSeconds(1_060_000, 1_090_000)).toBe(0);
  });
});

describe('aviso de fim do descanso', () => {
  it('no app Android, agenda a notificação nativa', () => {
    const KronosNative = { scheduleRestEnd: vi.fn(), cancelRestEnd: vi.fn() };
    vi.stubGlobal('KronosNative', KronosNative);

    scheduleRestEndNotification(90);

    expect(KronosNative.scheduleRestEnd).toHaveBeenCalledWith(90);
  });

  it('no app Android, cancelar o descanso cancela a notificação', () => {
    const KronosNative = { scheduleRestEnd: vi.fn(), cancelRestEnd: vi.fn() };
    vi.stubGlobal('KronosNative', KronosNative);

    cancelRestEndNotification();

    expect(KronosNative.cancelRestEnd).toHaveBeenCalled();
  });

  it('no app Android, o aviso do navegador não é usado (a nativa já avisa)', () => {
    const Notification = Object.assign(vi.fn(), { permission: 'granted' });
    vi.stubGlobal('KronosNative', { scheduleRestEnd: vi.fn(), cancelRestEnd: vi.fn() });
    vi.stubGlobal('Notification', Notification);

    showRestEndInBrowser();

    expect(Notification).not.toHaveBeenCalled();
  });

  it('no navegador, mostra a notificação quando há permissão', () => {
    const Notification = Object.assign(vi.fn(), { permission: 'granted' });
    vi.stubGlobal('Notification', Notification);

    showRestEndInBrowser();

    expect(Notification).toHaveBeenCalledWith('Descanso acabou! 💪', expect.objectContaining({ body: 'Hora da próxima série' }));
  });

  it('no navegador, sem permissão não mostra nada', () => {
    const Notification = Object.assign(vi.fn(), { permission: 'denied' });
    vi.stubGlobal('Notification', Notification);

    showRestEndInBrowser();

    expect(Notification).not.toHaveBeenCalled();
  });

  it('sem app e sem suporte a notificação, agendar e cancelar não fazem nada', () => {
    expect(() => { scheduleRestEndNotification(60); cancelRestEndNotification(); showRestEndInBrowser(); }).not.toThrow();
  });
});
