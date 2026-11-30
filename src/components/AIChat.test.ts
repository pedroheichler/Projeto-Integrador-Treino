import { describe, expect, it } from 'vitest';
import { buildChatHistory, classifyChatError, type UIMessage } from './AIChat';

const httpError = (status: number, message: string, code?: string) =>
  Object.assign(new Error(message), { status, code });

const treino = {
  dayName: 'Segunda',
  focus: 'Peito e tríceps',
  exercises: [
    { name: 'Supino reto', sets: 4, reps: '8-12', rest: '60s' },
    { name: 'Tríceps corda', sets: 3, reps: '12', rest: '45s' },
  ],
};

describe('buildChatHistory', () => {
  it('converte a conversa para o formato da IA', () => {
    const messages: UIMessage[] = [
      { id: '1', role: 'user', text: 'Oi' },
      { id: '2', role: 'assistant', text: 'Olá!' },
    ];
    expect(buildChatHistory(messages)).toEqual([
      { role: 'user', text: 'Oi' },
      { role: 'model', text: 'Olá!' },
    ]);
  });

  it('pedido que falhou não volta para a IA: nem o aviso de erro, nem a pergunta', () => {
    const messages: UIMessage[] = [
      { id: '1', role: 'user', text: 'Oi' },
      { id: '2', role: 'assistant', text: 'Olá!' },
      { id: '3', role: 'user', text: 'Monta meu treino' },
      { id: '4', role: 'assistant', text: '⚠️ Limite de requisições atingido.', error: 'request', retryable: true },
    ];
    expect(buildChatHistory(messages)).toEqual([
      { role: 'user', text: 'Oi' },
      { role: 'model', text: 'Olá!' },
    ]);
  });

  it('treino criado fica registrado na resposta da IA', () => {
    const messages: UIMessage[] = [
      { id: '1', role: 'user', text: 'Monta peito na segunda' },
      { id: '2', role: 'assistant', text: 'Montei um treino de peito.' },
      { id: '3', role: 'assistant', text: '', workoutCard: treino },
    ];
    const history = buildChatHistory(messages);
    expect(history).toHaveLength(2);
    expect(history[1].role).toBe('model');
    expect(history[1].text).toContain('Montei um treino de peito.');
    expect(history[1].text).toContain('Segunda');
    expect(history[1].text).toContain('Supino reto');
    expect(history[1].text).toContain('Tríceps corda');
  });

  it('treino que não foi salvo fica registrado como não salvo', () => {
    const messages: UIMessage[] = [
      { id: '1', role: 'user', text: 'Monta peito na segunda' },
      { id: '2', role: 'assistant', text: '⚠️ Não foi possível salvar o treino.', error: 'workout', failedDay: 'Segunda' },
    ];
    const history = buildChatHistory(messages);
    expect(history).toHaveLength(2);
    expect(history[1].text).toMatch(/Segunda/);
    expect(history[1].text).toMatch(/não foi salvo/);
    expect(history[1].text).not.toContain('⚠️');
  });

  it('balão vazio (resposta ainda chegando) fica de fora', () => {
    const messages: UIMessage[] = [
      { id: '1', role: 'user', text: 'Oi' },
      { id: '2', role: 'assistant', text: '', streaming: true },
    ];
    expect(buildChatHistory(messages)).toEqual([{ role: 'user', text: 'Oi' }]);
  });
});

describe('classifyChatError', () => {
  it('IA sobrecarregada, como o servidor manda (503 ia_ocupada): pode tentar de novo', () => {
    const result = classifyChatError(
      httpError(503, 'A IA está sobrecarregada no momento. Tente de novo em instantes.', 'ia_ocupada'));
    expect(result.retryable).toBe(true);
    expect(result.message).toMatch(/sobrecarregad/i);
  });

  it('IA desligada (503 ia_desligada): mostra a mensagem do servidor, sem botão de tentar de novo', () => {
    const msg = 'A IA funciona quando o app está ligado ao servidor do Kronos.';
    expect(classifyChatError(httpError(503, msg, 'ia_desligada'))).toEqual({ message: msg, retryable: false });
  });

  it('limite de pedidos (429): pode tentar de novo', () => {
    expect(classifyChatError(httpError(429, 'Muitos pedidos à IA em pouco tempo.', 'limite_ia')).retryable).toBe(true);
  });

  it('sessão expirada (401): pede para entrar de novo', () => {
    const result = classifyChatError(httpError(401, 'Sessão expirada. Entre novamente.', 'unauthorized'));
    expect(result.retryable).toBe(false);
    expect(result.message).toMatch(/entre novamente/i);
    expect(result.message).not.toMatch(/Edge Function/);
  });
});
