/**
 * Histórico de conversas com o Kronos IA, guardado no servidor (tabelas
 * ai_conversations e ai_messages). Cada usuário só vê as próprias conversas.
 *
 * Guardar é um extra: se falhar, a conversa continua na tela normalmente.
 */
import { api } from './api';
import type { UIMessage } from '../components/AIChat';

export interface ConversationSummary {
  id: string;
  title: string;
  updated_at: string;
}

export interface StoredMessage {
  role: 'user' | 'assistant';
  text: string;
  workout_card: string | null;
  failed_day: string | null;
}

const MAX_TITLE = 60;

/** Título da conversa a partir da primeira pergunta. */
export function conversationTitle(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length <= MAX_TITLE ? clean : `${clean.slice(0, MAX_TITLE - 1).trimEnd()}…`;
}

/**
 * O que vai para o banco. Resposta ainda chegando, falha de pedido (que some
 * ao tentar de novo) e balão vazio não são guardados.
 */
export function toStoredMessage(m: UIMessage): StoredMessage | null {
  if (m.streaming || m.error === 'request') return null;
  if (!m.workoutCard && !m.text.trim()) return null;
  return {
    role: m.role,
    text: m.text,
    workout_card: m.workoutCard ? JSON.stringify(m.workoutCard) : null,
    failed_day: m.error === 'workout' ? m.failedDay ?? null : null,
  };
}

/** Do banco de volta para o balão da tela. */
export function fromStoredMessage(row: StoredMessage & { id: string }): UIMessage {
  const message: UIMessage = { id: row.id, role: row.role, text: row.text };
  if (row.workout_card) {
    try {
      message.workoutCard = JSON.parse(row.workout_card);
    } catch {
      // Cartão ilegível: fica só o texto
    }
  }
  if (row.failed_day) {
    message.error = 'workout';
    message.failedDay = row.failed_day;
  }
  return message;
}

export async function listConversations(): Promise<ConversationSummary[]> {
  const { data, error } = await api
    .from('ai_conversations')
    .select('id, title, updated_at')
    .order('updated_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data ?? []) as ConversationSummary[];
}

export async function loadConversation(id: string): Promise<UIMessage[]> {
  const { data, error } = await api
    .from('ai_messages')
    .select('id, role, text, workout_card, failed_day')
    .eq('conversation_id', id)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return ((data ?? []) as (StoredMessage & { id: string })[]).map(fromStoredMessage);
}

export async function createConversation(id: string, title: string): Promise<void> {
  const { error } = await api.from('ai_conversations').insert({ id, title });
  if (error) throw error;
}

export async function saveMessage(conversationId: string, m: UIMessage): Promise<void> {
  const stored = toStoredMessage(m);
  if (!stored) return;
  const { error } = await api.from('ai_messages').insert({ id: m.id, conversation_id: conversationId, ...stored });
  if (error) throw error;
  // Conversa usada por último aparece primeiro na lista
  await api.from('ai_conversations').update({ updated_at: new Date().toISOString() }).eq('id', conversationId);
}

export async function deleteConversation(id: string): Promise<void> {
  const { error } = await api.from('ai_conversations').delete().eq('id', id);
  if (error) throw error;
}
