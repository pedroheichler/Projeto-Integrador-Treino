import { describe, expect, it } from 'vitest';
import { friendlyError, parseFoodAnalysis } from './foodAI';

const httpError = (status: number, message: string, code?: string) =>
  Object.assign(new Error(message), { status, code });

describe('friendlyError', () => {
  it('IA desligada (503): mostra a mensagem do servidor, não "sobrecarregada"', () => {
    const msg = 'A IA funciona quando o app está ligado ao servidor do Kronos.';
    expect(friendlyError(httpError(503, msg, 'ia_desligada'), 'text').message).toBe(msg);
  });

  it('IA ocupada (503 ou 529): avisa que está sobrecarregada', () => {
    const msg = 'A IA está sobrecarregada no momento. Tente de novo em instantes.';
    expect(friendlyError(httpError(503, msg, 'ia_ocupada'), 'photo').message).toBe(msg);
    expect(friendlyError(httpError(529, 'Overloaded'), 'photo').message).toMatch(/sobrecarregada/);
  });

  it('400 na análise por descrição não fala em foto', () => {
    const msg = friendlyError(httpError(400, 'A IA não conseguiu processar esse pedido.', 'pedido_invalido'), 'text').message;
    expect(msg).not.toMatch(/foto|imagem/i);
  });

  it('400 na análise por foto pede outra foto', () => {
    const msg = friendlyError(httpError(400, 'A IA não conseguiu processar esse pedido.', 'pedido_invalido'), 'photo').message;
    expect(msg).toMatch(/foto/i);
  });
});

describe('parseFoodAnalysis', () => {
  const fallback = 'A IA não retornou um resultado válido.';

  it('lê o JSON mesmo com texto ao redor', () => {
    const result = parseFoodAnalysis(
      'Aqui está: {"name": "Frango com arroz", "calories": 410.4, "protein": 44, "carbs": 42, "fat": 7, "confidence": "alta"}',
      fallback,
    );
    expect(result).toEqual({
      name: 'Frango com arroz', calories: 410, protein: 44, carbs: 42, fat: 7, confidence: 'alta', notes: undefined,
    });
  });

  it('JSON quebrado vira a mensagem amigável, não um SyntaxError', () => {
    expect(() => parseFoodAnalysis('{"name": "Frango", "calories": }', fallback)).toThrow(fallback);
  });

  it('resposta sem JSON vira a mensagem amigável', () => {
    expect(() => parseFoodAnalysis('Não sei dizer.', fallback)).toThrow(fallback);
  });

  it('erro apontado pela IA é repassado', () => {
    expect(() => parseFoodAnalysis('{"error": "Não há comida na foto"}', fallback)).toThrow('Não há comida na foto');
  });
});
