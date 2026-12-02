import { useState, useRef, useEffect, type ReactNode } from 'react';
import { Send, Loader2, Sparkles, RotateCcw, CheckCircle2, Calendar } from 'lucide-react';
import type { Squad } from '../types';
import {
  sendMessage,
  buildWorkoutContext,
  type ChatMessage,
  type WorkoutExercise,
  type WorkoutCreatedEvent,
} from '../services/workoutChat';

interface WorkoutCard {
  dayName: string;
  focus: string;
  exercises: WorkoutExercise[];
}

export interface UIMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  streaming?: boolean;
  retryable?: boolean;
  workoutCard?: WorkoutCard;
  /**
   * Balão de aviso, não resposta da IA: 'request' = o pedido falhou,
   * 'workout' = a IA montou o treino mas ele não foi salvo no app.
   */
  error?: 'request' | 'workout';
  /** Dia do treino que não foi salvo (error === 'workout') */
  failedDay?: string;
}

/**
 * Monta o histórico que vai para a IA a partir dos balões da tela.
 *
 * - pedido que falhou some por inteiro (o aviso de erro e a pergunta sem
 *   resposta), senão a IA receberia o texto do aviso como se fosse dela;
 * - treino criado vira uma nota na resposta da IA, para ela saber que aquele
 *   dia já foi montado (e treino que não foi salvo, que não foi);
 * - balões seguidos do mesmo lado viram um turno só.
 */
export function buildChatHistory(messages: UIMessage[]): ChatMessage[] {
  const history: ChatMessage[] = [];

  messages.forEach((m, i) => {
    if (m.error === 'request') return;
    if (m.role === 'user' && messages[i + 1]?.error === 'request') return;

    let text = m.text;
    if (m.workoutCard) {
      const { dayName, focus, exercises } = m.workoutCard;
      const lista = exercises.map(ex => `${ex.name} ${ex.sets}x${ex.reps}`).join('; ');
      text = `(Nota do app: o treino de ${dayName}${focus ? `, ${focus},` : ''} foi gravado no plano do usuário: ${lista}.)`;
    } else if (m.error === 'workout') {
      text = `(Nota do app: o treino${m.failedDay ? ` de ${m.failedDay}` : ''} não foi salvo no plano do usuário por causa de um erro.)`;
    }
    if (!text.trim()) return;

    const role = m.role === 'user' ? 'user' : 'model';
    const last = history[history.length - 1];
    if (last && last.role === role) last.text += `\n\n${text}`;
    else history.push({ role, text });
  });

  return history;
}

/** Traduz a falha de um pedido à IA: o que mostrar e se vale oferecer "Tentar novamente". */
export function classifyChatError(err: unknown): { message: string; retryable: boolean } {
  const raw = err instanceof Error ? err.message : 'Erro desconhecido';
  const { status, code } = (err ?? {}) as { status?: number; code?: string };
  let msg = raw;

  try {
    const jsonStart = raw.indexOf('{');
    if (jsonStart !== -1) {
      const parsed = JSON.parse(raw.slice(jsonStart));
      const inner = parsed?.error?.message ?? parsed?.message;
      if (inner) msg = inner;
    }
  } catch { /* não era JSON */ }

  // O servidor responde 503 tanto para "IA ocupada" quanto para "IA desligada":
  // só o primeiro caso melhora tentando de novo
  if (status === 529 || code === 'ia_ocupada' || msg.toLowerCase().includes('overload')) {
    return { message: 'Servidores sobrecarregados. Tente novamente em alguns segundos.', retryable: true };
  }
  if (status === 429 || msg.includes('rate') || msg.includes('quota')) {
    return { message: 'Limite de requisições atingido. Aguarde alguns segundos.', retryable: true };
  }
  if (code === 'ia_indisponivel') {
    return { message: msg, retryable: true };
  }
  if (err instanceof TypeError || msg.includes('fetch')) {
    return { message: 'Sem conexão. Verifique sua internet e tente de novo.', retryable: true };
  }
  if (status === 401 || msg.includes('API_KEY') || msg.includes('api key') || msg.includes('auth')) {
    return { message: 'Sua sessão expirou. Entre novamente para usar a IA.', retryable: false };
  }
  return { message: msg, retryable: false };
}

interface AIChatProps {
  squad: Squad;
  streak: number;
  progressStats: {
    thisWeekByDate: Record<string, number>;
    lastWeekByDate: Record<string, number>;
    loading: boolean;
  };
  /**
   * Grava o treino no plano. Rejeita com um Error de mensagem pronta para
   * mostrar quando o treino não foi salvo.
   */
  onCreateWorkout: (dayName: string, focus: string, exercises: WorkoutExercise[]) => Promise<void>;
}

const QUICK_ACTIONS = [
  {
    label: 'Analisar progresso',
    prompt: 'Analise meu progresso atual considerando minha sequência de treinos e exercícios completados esta semana vs semana passada. Dê feedback específico e sugestões práticas de melhoria.',
  },
  {
    label: 'Sugerir dieta',
    prompt: 'Com base no meu plano de treino semanal, sugira um plano alimentar completo com macros recomendados (proteína, carboidrato, gordura) e exemplos de refeições para dias de treino e dias de descanso.',
  },
  {
    label: 'Ajustar treino',
    prompt: 'Analise meu plano de treino semanal e sugira ajustes para otimizar resultados: volume, frequência por músculo, exercícios complementares e progressão de carga.',
  },
  {
    label: 'Me motivar',
    prompt: 'Faça uma análise motivacional do meu desempenho recente e me dê dicas práticas para manter a consistência e superar platôs.',
  },
];

function renderInlineMarkdown(text: string): ReactNode[] {
  return text.split(/(\*\*.*?\*\*|\*.*?\*)/g).filter(Boolean).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }

    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }

    return part;
  });
}

function MarkdownMessage({ text }: { text: string }) {
  return (
    <div className="prose-sm">
      {text.split('\n').map((line, index) => {
        if (line.startsWith('### ')) {
          return <h3 key={index} className="text-sm font-bold text-[var(--text)] mt-3 mb-1">{renderInlineMarkdown(line.slice(4))}</h3>;
        }

        if (line.startsWith('## ')) {
          return <h2 key={index} className="text-sm font-bold text-[var(--text)] mt-3 mb-1">{renderInlineMarkdown(line.slice(3))}</h2>;
        }

        if (line.startsWith('- ')) {
          return <div key={index} className="ml-4 flex gap-2 text-[var(--text)]"><span aria-hidden="true">•</span><span>{renderInlineMarkdown(line.slice(2))}</span></div>;
        }

        return line
          ? <span key={index} className="block">{renderInlineMarkdown(line)}</span>
          : <br key={index} />;
      })}
    </div>
  );
}

export function AIChat({ squad, streak, progressStats, onCreateWorkout }: AIChatProps) {
  const [messages, setMessages] = useState<UIMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [lastFailedMsg, setLastFailedMsg] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // A resposta da IA leva vários segundos. Ao gravar o treino, usa a função da
  // tela atual, que conhece o plano carregado: a do momento do envio podia
  // ter o plano ainda vazio e dizer que o dia não existia.
  const createWorkoutRef = useRef(onCreateWorkout);
  useEffect(() => {
    createWorkoutRef.current = onCreateWorkout;
  }, [onCreateWorkout]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async (text: string) => {
    if (!text.trim() || loading) return;

    const trimmed = text.trim();
    const context = buildWorkoutContext(squad, streak, progressStats);

    const history = buildChatHistory(messages);

    setLastFailedMsg(null);
    setMessages(prev => [...prev, { id: crypto.randomUUID(), role: 'user', text: trimmed }]);
    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    setLoading(true);

    const aiId = crypto.randomUUID();
    setMessages(prev => [...prev, { id: aiId, role: 'assistant', text: '', streaming: true }]);

    // Troca o balão da resposta por um aviso de que o pedido falhou
    const failRequest = (message: string, retryable: boolean) => {
      if (retryable) setLastFailedMsg(trimmed);
      setMessages(prev =>
        prev.map(m =>
          m.id === aiId
            ? { ...m, text: `⚠️ ${message}`, streaming: false, retryable, error: 'request' as const }
            : m
        )
      );
    };

    try {
      let fullText = '';
      // A IA pode montar mais de um dia na mesma resposta
      const workouts: WorkoutCreatedEvent[] = [];

      for await (const chunk of sendMessage(history, trimmed, context)) {
        if (typeof chunk === 'string') {
          fullText += chunk;
          setMessages(prev =>
            prev.map(m => (m.id === aiId ? { ...m, text: fullText } : m))
          );
        } else if ((chunk as WorkoutCreatedEvent).__workoutCreated__) {
          workouts.push(chunk as WorkoutCreatedEvent);
        }
      }

      if (!fullText.trim() && workouts.length === 0) {
        failRequest('A IA não respondeu. Tente de novo.', true);
        return;
      }

      // O texto que veio antes do treino continua na conversa; sem texto, o balão vazio sai
      setMessages(prev =>
        fullText.trim()
          ? prev.map(m => (m.id === aiId ? { ...m, streaming: false } : m))
          : prev.filter(m => m.id !== aiId)
      );

      // Um treino por vez: o cartão de "adicionado" só aparece depois de gravado
      for (const ev of workouts) {
        try {
          await createWorkoutRef.current(ev.dayName, ev.focus, ev.exercises);
          setMessages(prev => [...prev, {
            id: crypto.randomUUID(),
            role: 'assistant',
            text: '',
            workoutCard: { dayName: ev.dayName, focus: ev.focus, exercises: ev.exercises },
          }]);
        } catch (err: unknown) {
          const reason = err instanceof Error && err.message
            ? err.message
            : `Não foi possível salvar o treino de ${ev.dayName}. Tente de novo.`;
          setMessages(prev => [...prev, {
            id: crypto.randomUUID(),
            role: 'assistant',
            text: `⚠️ ${reason}`,
            error: 'workout',
            failedDay: ev.dayName,
          }]);
        }
      }
    } catch (err: unknown) {
      const { message, retryable } = classifyChatError(err);
      failRequest(message, retryable);
    } finally {
      setLoading(false);
    }
  };

  // Tentar de novo: o aviso e a pergunta que falhou saem, e a pergunta é reenviada
  const retry = (errorId: string) => {
    if (!lastFailedMsg || loading) return;
    setMessages(prev =>
      prev.filter((m, i) => m.id !== errorId && !(m.role === 'user' && prev[i + 1]?.id === errorId))
    );
    send(lastFailedMsg);
  };

  const isEmpty = messages.length === 0;

  return (
    <div className="flex flex-col gap-4">
      {/* Empty state */}
      {isEmpty && (
        <div className="mb-2">
          <p className="text-[10px] text-[var(--text-2)] uppercase tracking-widest font-medium mb-1.5">
            Kronos AI
          </p>
          <h1
            className="text-4xl font-black uppercase tracking-wider text-[var(--text)] leading-tight mb-6"
            style={{ fontFamily: "'Barlow Condensed', sans-serif" }}
          >
            COMO POSSO<br />TE AJUDAR?
          </h1>
          <div className="grid grid-cols-2 gap-2">
            {QUICK_ACTIONS.map(action => (
              <button
                type="button"
                key={action.label}
                onClick={() => send(action.prompt)}
                disabled={loading}
                className="min-h-[44px] bg-[var(--surface)] border border-[var(--border)] rounded-xl p-4 text-left hover:border-[var(--accent-line)] hover:bg-[var(--surface-2)] transition-all group disabled:opacity-50"
              >
                <Sparkles size={13} aria-hidden="true" className="text-[var(--accent)] mb-2.5" />
                <p className="text-xs font-semibold text-[var(--text)] group-hover:text-[var(--text)] transition-colors leading-tight">
                  {action.label}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Messages */}
      {!isEmpty && (
        <div className="space-y-3">
          {messages.map(msg => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {/* Workout created card */}
              {msg.workoutCard ? (
                <div className="max-w-[88%] bg-[var(--surface)] border border-[var(--accent-line)] rounded-2xl p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <CheckCircle2 size={15} className="text-[var(--accent)] shrink-0" />
                    <span className="text-sm font-semibold text-[var(--accent)]">
                      Treino adicionado na {msg.workoutCard.dayName}!
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mb-3">
                    <Calendar size={12} className="text-[var(--text-2)]" />
                    <span className="text-xs text-[var(--text-2)]">
                      {msg.workoutCard.focus} · {msg.workoutCard.exercises.length}{' '}
                      {msg.workoutCard.exercises.length === 1 ? 'exercício' : 'exercícios'}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {msg.workoutCard.exercises.map((ex, i) => (
                      <div key={i} className="flex items-baseline justify-between gap-4">
                        <span className="text-xs text-[var(--text)] flex-1">{ex.name}</span>
                        <span className="text-xs text-[var(--text-2)] shrink-0 tabular-nums">
                          {ex.sets}×{ex.reps}
                        </span>
                      </div>
                    ))}
                  </div>
                  <p className="text-[10px] text-[var(--text-3)] mt-3">
                    Veja em Semana → {msg.workoutCard.dayName}
                  </p>
                </div>
              ) : (
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[var(--accent-soft)] border border-[var(--accent-line)] text-[var(--text)]'
                      : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text)]'
                  }`}
                >
                  {msg.text ? (
                    <>
                      {msg.role === 'assistant' ? (
                        <MarkdownMessage text={msg.text} />
                      ) : (
                        <span>{msg.text}</span>
                      )}
                      {msg.streaming && (
                        <span className="inline-block w-0.5 h-3.5 bg-[var(--accent)] ml-0.5 animate-pulse align-middle" />
                      )}
                      {msg.retryable && lastFailedMsg && msg.id === messages[messages.length - 1].id && (
                        <button
                          type="button"
                          onClick={() => retry(msg.id)}
                          className="min-h-[44px] flex items-center gap-1.5 mt-2 text-xs text-[var(--accent)] hover:text-[var(--accent)] transition-colors"
                        >
                          <RotateCcw size={11} aria-hidden="true" />
                          Tentar novamente
                        </button>
                      )}
                    </>
                  ) : (
                    <div className="flex gap-1.5 py-0.5 items-center" role="status" aria-label="Assistente digitando">
                      <span className="w-1.5 h-1.5 bg-[var(--accent)] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-1.5 h-1.5 bg-[var(--accent)] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-1.5 h-1.5 bg-[var(--accent)] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
      )}

      {/* Quick chips */}
      {!isEmpty && (
        <div className="flex gap-2 flex-wrap">
          {QUICK_ACTIONS.map(action => (
            <button
              type="button"
              key={action.label}
              onClick={() => send(action.prompt)}
              disabled={loading}
              className="min-h-[44px] text-xs text-[var(--text-2)] border border-[var(--border)] rounded-full px-3 py-1.5 hover:border-[var(--accent-line)] hover:text-[var(--accent)] transition-colors disabled:opacity-40 whitespace-nowrap"
            >
              {action.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setMessages([])}
            disabled={loading}
            aria-label="Limpar conversa"
            className="min-h-[44px] text-xs text-[var(--text-3)] border border-[var(--border)] rounded-full px-3 py-1.5 hover:border-red-500/30 hover:text-red-400 transition-colors disabled:opacity-40 flex items-center gap-1"
          >
            <RotateCcw size={10} aria-hidden="true" />
            Limpar
          </button>
        </div>
      )}

      {/* Input */}
      <div className={`${isEmpty ? 'mt-2' : ''} border-t border-[var(--border)] pt-4`}>
        <div className="flex gap-2 items-end">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            onInput={e => {
              const t = e.currentTarget;
              t.style.height = 'auto';
              t.style.height = `${Math.min(t.scrollHeight, 120)}px`;
            }}
            placeholder="Pergunte sobre treino, dieta, progresso..."
            aria-label="Mensagem para o assistente"
            rows={1}
            className="flex-1 bg-[var(--surface)] border border-[var(--border)] focus:border-[var(--accent-line)] rounded-xl px-4 py-3 text-sm text-[var(--text)] placeholder-[var(--text-3)] outline-none transition-colors resize-none"
            style={{ minHeight: 44, maxHeight: 120 }}
          />
          <button
            type="button"
            onClick={() => send(input)}
            disabled={!input.trim() || loading}
            aria-label={loading ? 'Enviando mensagem' : 'Enviar mensagem'}
            className="w-11 h-11 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors flex items-center justify-center shrink-0"
          >
            {loading
              ? <Loader2 size={16} aria-hidden="true" className="animate-spin text-[var(--btn-fg)]" />
              : <Send size={16} aria-hidden="true" className="text-[var(--btn-fg)]" />
            }
          </button>
        </div>
        <p className="text-[10px] text-[var(--text-3)] mt-2 text-center">
          Enter para enviar · Shift+Enter para nova linha
        </p>
      </div>
    </div>
  );
}
