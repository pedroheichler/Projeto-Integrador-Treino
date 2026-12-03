/**
 * Contas do progresso do treino que não dependem da tela.
 */

/**
 * Marcação das séries de um exercício, sempre com uma posição por série.
 * O número de séries pode mudar no editor depois que a marcação foi guardada:
 * as séries novas entram desmarcadas e as que deixaram de existir saem.
 * Sem marcação guardada, todas seguem o estado do exercício (concluído ou não).
 */
export function setMarks(saved: boolean[] | undefined, sets: number, completed = false): boolean[] {
  if (!saved) return Array(sets).fill(completed);
  return Array.from({ length: sets }, (_, i) => saved[i] ?? false);
}

/**
 * O treino de um dia do plano já foi feito nesta semana?
 *
 * `completed` de cada exercício só vale para hoje. `doneEarlier` traz os
 * exercícios concluídos nos outros dias da semana, senão o treino de segunda
 * apareceria como pendente na terça.
 */
export function dayDoneThisWeek(
  day: { exercises: { id: string; completed: boolean }[] },
  doneEarlier: ReadonlySet<string>,
): boolean {
  return day.exercises.length > 0 && day.exercises.every(ex => ex.completed || doneEarlier.has(ex.id));
}

/**
 * Quantos dos exercícios concluídos numa data ainda fazem parte do plano.
 * O exercício excluído continua no histórico, mas não entra na conta do dia
 * frente ao plano: senão o dia apareceria completo com um exercício que não
 * está mais nele.
 */
export function doneInPlan(doneIds: readonly string[] | undefined, planIds: ReadonlySet<string>): number {
  return (doneIds ?? []).filter(id => planIds.has(id)).length;
}
