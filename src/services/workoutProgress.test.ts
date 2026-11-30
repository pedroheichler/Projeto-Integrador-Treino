import { describe, expect, it } from 'vitest';
import { dayDoneThisWeek, doneInPlan, setMarks } from './workoutProgress';

describe('marcação das séries de um exercício', () => {
  it('acompanha o aumento do número de séries: as novas começam desmarcadas', () => {
    expect(setMarks([true, true], 3)).toEqual([true, true, false]);
  });

  it('acompanha a redução do número de séries', () => {
    expect(setMarks([true, false, true, true], 2)).toEqual([true, false]);
  });

  it('sem marcação guardada, segue o estado do exercício', () => {
    expect(setMarks(undefined, 3, true)).toEqual([true, true, true]);
    expect(setMarks(undefined, 2, false)).toEqual([false, false]);
  });

  it('com 2 de 3 séries feitas o exercício não está concluído', () => {
    // Era o erro: o exercício passava de 2 para 3 séries e a marcação continuava com 2 posições
    expect(setMarks([true, true], 3).every(Boolean)).toBe(false);
  });
});

describe('treino do dia concluído na semana', () => {
  const dia = (...exercicios: [string, boolean][]) => ({
    exercises: exercicios.map(([id, completed]) => ({ id, completed })),
  });

  it('conta o treino feito hoje', () => {
    expect(dayDoneThisWeek(dia(['a', true], ['b', true]), new Set())).toBe(true);
  });

  it('conta o treino feito em outro dia desta semana', () => {
    // "completed" só diz respeito a hoje; a sexta feita ontem vem na lista da semana
    expect(dayDoneThisWeek(dia(['a', false], ['b', false]), new Set(['a', 'b']))).toBe(true);
  });

  it('não conta enquanto faltar exercício', () => {
    expect(dayDoneThisWeek(dia(['a', true], ['b', false]), new Set(['a']))).toBe(false);
  });

  it('dia de descanso não é treino concluído', () => {
    expect(dayDoneThisWeek(dia(), new Set())).toBe(false);
  });
});

describe('exercícios concluídos numa data, frente ao plano atual', () => {
  it('conta os concluídos que estão no plano', () => {
    expect(doneInPlan(['a', 'b'], new Set(['a', 'b', 'c']))).toBe(2);
  });

  it('não conta exercício que já saiu do plano', () => {
    // Era o erro: concluir um exercício, excluí-lo e a aba Progresso mostrar "1/1"
    // para um dia em que o exercício que restou no plano não foi feito
    expect(doneInPlan(['excluido'], new Set(['restou']))).toBe(0);
  });

  it('data sem registro vale zero', () => {
    expect(doneInPlan(undefined, new Set(['a']))).toBe(0);
  });
});
