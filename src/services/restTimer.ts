/**
 * Cronômetro de descanso entre as séries e o aviso de que ele acabou.
 *
 * No app Android o aviso é uma notificação nativa, agendada pelo próprio
 * sistema: ela toca mesmo com o app em segundo plano ou com a tela apagada,
 * que é quando a contagem da tela para. A ponte "KronosNative" é criada em
 * MainActivity (android/.../NativeBridge.java).
 *
 * No navegador não existe a ponte, e o aviso usa a notificação da web.
 */

export interface RestTimer {
  exerciseId: string;
  /** Segundos que faltam, para a tela */
  remaining: number;
  total: number;
  /** Hora em que o descanso termina (ms desde 1970) */
  endsAt: number;
}

interface KronosNative {
  scheduleRestEnd(seconds: number): void;
  cancelRestEnd(): void;
}

const native = (): KronosNative | undefined =>
  (globalThis as { KronosNative?: KronosNative }).KronosNative;

export function startRestTimer(exerciseId: string, seconds: number, now: number = Date.now()): RestTimer {
  return { exerciseId, remaining: seconds, total: seconds, endsAt: now + seconds * 1000 };
}

/**
 * Segundos que faltam, calculados pelo relógio. Contar "menos um" a cada
 * segundo atrasava o cronômetro sempre que o app saía da tela.
 */
export function remainingSeconds(endsAt: number, now: number = Date.now()): number {
  return Math.max(0, Math.ceil((endsAt - now) / 1000));
}

export function scheduleRestEndNotification(seconds: number): void {
  native()?.scheduleRestEnd(seconds);
}

export function cancelRestEndNotification(): void {
  native()?.cancelRestEnd();
}

/** Aviso pelo navegador, para quando o app não está rodando no Android. */
export function showRestEndInBrowser(): void {
  if (native()) return;
  const WebNotification = (globalThis as { Notification?: typeof Notification }).Notification;
  if (!WebNotification || WebNotification.permission !== 'granted') return;
  new WebNotification('Descanso acabou! 💪', {
    body: 'Hora da próxima série',
    icon: `${import.meta.env.BASE_URL}kronos-icon.png`,
    silent: false,
  });
}
