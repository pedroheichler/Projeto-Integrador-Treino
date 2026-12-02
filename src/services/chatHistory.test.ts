import { describe, expect, it } from 'vitest';
import { conversationTitle, fromStoredMessage, toStoredMessage } from './chatHistory';

const treino = {
  dayName: 'Quarta',
  focus: 'Pernas',
  exercises: [{ name: 'Agachamento com Barra', sets: 4, reps: '8-10', rest: '2:00' }],
};

describe('conversationTitle', () => {
  it('usa a primeira mensagem, sem quebras de linha nem espaços sobrando', () => {
    expect(conversationTitle('  Monte um treino\nde pernas  ')).toBe('Monte um treino de pernas');
  });

  it('corta mensagens longas', () => {
    const titulo = conversationTitle('a'.repeat(200));
    expect(titulo.length).toBeLessThanOrEqual(60);
    expect(titulo.endsWith('…')).toBe(true);
  });
});

describe('toStoredMessage', () => {
  it('guarda pergunta e resposta', () => {
    expect(toStoredMessage({ id: '1', role: 'user', text: 'Oi' })).toEqual(
      { role: 'user', text: 'Oi', workout_card: null, failed_day: null });
  });

  it('guarda o cartão do treino gravado', () => {
    const stored = toStoredMessage({ id: '2', role: 'assistant', text: '', workoutCard: treino });
    expect(JSON.parse(stored!.workout_card!)).toEqual(treino);
  });

  it('guarda o aviso de treino que não foi salvo', () => {
    expect(toStoredMessage({ id: '3', role: 'assistant', text: '⚠️ Erro', error: 'workout', failedDay: 'Quarta' }))
      .toEqual({ role: 'assistant', text: '⚠️ Erro', workout_card: null, failed_day: 'Quarta' });
  });

  it('não guarda resposta pela metade, falha de pedido nem balão vazio', () => {
    expect(toStoredMessage({ id: '4', role: 'assistant', text: 'Mon', streaming: true })).toBeNull();
    expect(toStoredMessage({ id: '5', role: 'assistant', text: '⚠️ Sem conexão', error: 'request' })).toBeNull();
    expect(toStoredMessage({ id: '6', role: 'assistant', text: '  ' })).toBeNull();
  });
});

describe('fromStoredMessage', () => {
  it('volta a mensagem para a tela como era', () => {
    expect(fromStoredMessage({ id: 'a', role: 'user', text: 'Oi', workout_card: null, failed_day: null }))
      .toEqual({ id: 'a', role: 'user', text: 'Oi' });
    expect(fromStoredMessage({ id: 'b', role: 'assistant', text: '', workout_card: JSON.stringify(treino), failed_day: null }))
      .toEqual({ id: 'b', role: 'assistant', text: '', workoutCard: treino });
    expect(fromStoredMessage({ id: 'c', role: 'assistant', text: '⚠️ Erro', workout_card: null, failed_day: 'Quarta' }))
      .toEqual({ id: 'c', role: 'assistant', text: '⚠️ Erro', error: 'workout', failedDay: 'Quarta' });
  });

  it('cartão corrompido vira só o texto, sem quebrar a conversa', () => {
    expect(fromStoredMessage({ id: 'd', role: 'assistant', text: 'Pronto', workout_card: '{quebrado', failed_day: null }))
      .toEqual({ id: 'd', role: 'assistant', text: 'Pronto' });
  });
});
