import { api } from './api';

/**
 * Fila de escritas para funcionar sem internet.
 *
 * O caso real é a academia no subsolo: você marca a série, a gravação falha e
 * o treino inteiro se perde sem você perceber. Aqui toda escrita do modo treino
 * passa por esta fila — é aplicada na tela na hora, guardada no disco e enviada
 * quando a conexão voltar.
 *
 * Deduplicação por chave: editar o peso da mesma série cinco vezes offline
 * gera um envio só, com o último valor.
 */

const STORAGE_KEY = 'kronos_fila_offline';
const MAX_TENTATIVAS = 5;

export type OperacaoPendente =
  | { tipo: 'set_log'; chave: string; dados: Record<string, unknown> }
  | { tipo: 'exercise_progress'; chave: string; dados: Record<string, unknown> };

type ItemFila = OperacaoPendente & { criadoEm: number; tentativas: number };

type Ouvinte = (estado: EstadoFila) => void;

export interface EstadoFila {
  pendentes: number;
  online: boolean;
  sincronizando: boolean;
  falhou: boolean;
}

let fila: ItemFila[] = carregar();
let sincronizando = false;
let falhou = false;
const ouvintes = new Set<Ouvinte>();

function carregar(): ItemFila[] {
  try {
    const bruto = localStorage.getItem(STORAGE_KEY);
    const lista = bruto ? JSON.parse(bruto) : [];
    return Array.isArray(lista) ? lista : [];
  } catch {
    return [];
  }
}

function salvar() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fila));
  } catch (err) {
    // Cota cheia: melhor perder o registro mais antigo do que travar o app
    console.error('Não foi possível guardar a fila offline:', err);
    fila = fila.slice(-100);
  }
}

function estado(): EstadoFila {
  return {
    pendentes: fila.length,
    online: navigator.onLine,
    sincronizando,
    falhou,
  };
}

function avisar() {
  const atual = estado();
  for (const ouvinte of ouvintes) ouvinte(atual);
}

export function observarFila(ouvinte: Ouvinte): () => void {
  ouvintes.add(ouvinte);
  ouvinte(estado());
  return () => ouvintes.delete(ouvinte);
}

const mesmaChave = (a: OperacaoPendente, b: OperacaoPendente) => a.tipo === b.tipo && a.chave === b.chave;

// Sem rede, servidor fora do ar ou sessão vencida: o registro está certo, é só
// tentar de novo mais tarde. Diferente de um registro que o servidor recusa.
function falhaTemporaria(err: unknown): boolean {
  const { code, status } = (err ?? {}) as { code?: string; status?: number };
  return code === 'network' || status === 401 || (status ?? 0) >= 500;
}

/** Envia uma operação; se falhar ou estiver offline, guarda para depois. */
export async function enfileirar(op: OperacaoPendente): Promise<void> {
  // Junta com o que já estava pendente para a mesma chave: cada operação traz
  // só os campos que mudaram (ajustar o peso não informa "feito"), então
  // substituir a anterior apagaria a marcação da série.
  const anterior = fila.find(item => mesmaChave(item, op));
  const completa = { ...op, dados: { ...anterior?.dados, ...op.dados } } as OperacaoPendente;

  if (navigator.onLine) {
    try {
      await executar(completa);
      // O servidor já tem o valor mais novo: o que estava pendente ficou
      // velho e não pode subir depois por cima dele.
      if (anterior && fila.includes(anterior)) {
        fila = fila.filter(item => item !== anterior);
        salvar();
        avisar();
      }
      return;
    } catch (err) {
      console.warn('Envio falhou, guardando para sincronizar depois:', err);
    }
  }

  fila = fila.filter(item => !mesmaChave(item, op));
  fila.push({ ...completa, criadoEm: Date.now(), tentativas: 0 });
  salvar();
  avisar();
}

async function executar(op: OperacaoPendente): Promise<void> {
  if (op.tipo === 'set_log') {
    const { error } = await api
      .from('set_logs')
      .upsert(op.dados, { onConflict: 'user_id,exercise_id,date,set_index' });
    if (error) throw error;
    return;
  }

  const { error } = await api
    .from('exercise_progress')
    .upsert(op.dados, { onConflict: 'exercise_id,user_id,date' });
  if (error) throw error;
}

/** Tenta enviar tudo o que está pendente, em ordem. */
export async function sincronizar(): Promise<void> {
  if (sincronizando || fila.length === 0 || !navigator.onLine) return;

  sincronizando = true;
  falhou = false;
  avisar();

  const enviados = new Set<ItemFila>();
  const recusados = new Set<ItemFila>();

  // Percorre uma cópia: enquanto os envios acontecem, o usuário continua
  // treinando e a fila pode receber registros novos.
  for (const item of [...fila]) {
    // Já foi trocado por uma versão mais nova da mesma série
    if (!fila.includes(item)) continue;
    try {
      await executar(item);
      enviados.add(item);
    } catch (err) {
      console.error('Falha ao sincronizar item da fila:', err);
      falhou = true;
      // Sem rede não adianta insistir nos próximos, e a falha não é do registro
      if (falhaTemporaria(err)) break;
      recusados.add(item);
    }
  }

  fila = fila
    .filter(item => !enviados.has(item))
    .map(item => (recusados.has(item) ? { ...item, tentativas: item.tentativas + 1 } : item))
    // Desiste depois de várias tentativas para não travar a fila inteira
    // num registro problemático (ex: exercício apagado no servidor).
    .filter(item => item.tentativas < MAX_TENTATIVAS);
  salvar();
  sincronizando = false;
  avisar();
}

export function pendentes(): number {
  return fila.length;
}

/** Liga a sincronização automática: ao voltar a conexão e ao abrir o app. */
export function iniciarSincronizacaoAutomatica(): () => void {
  const aoVoltar = () => { avisar(); sincronizar(); };
  const aoCair = () => avisar();

  window.addEventListener('online', aoVoltar);
  window.addEventListener('offline', aoCair);

  // Também tenta quando a aba volta ao primeiro plano
  const aoFocar = () => { if (navigator.onLine) sincronizar(); };
  document.addEventListener('visibilitychange', aoFocar);

  sincronizar();

  return () => {
    window.removeEventListener('online', aoVoltar);
    window.removeEventListener('offline', aoCair);
    document.removeEventListener('visibilitychange', aoFocar);
  };
}
