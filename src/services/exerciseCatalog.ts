import { useEffect, useState } from 'react';

/**
 * Base de exercícios do Kronos: 873 exercícios em português com músculos,
 * equipamento, nível e passo a passo.
 *
 * Fonte: https://github.com/gugeldev/exercicios-bd-ptbr (CC0 1.0, domínio
 * público). O arquivo public/exercicios.json é gerado por
 * scripts/importar-exercicios.mjs e vai dentro do app, então funciona sem
 * internet. Ele só é baixado na primeira vez que alguma tela precisa dele.
 */

export interface CatalogExercise {
  id: string;
  nome: string;
  /** Músculos principais, como slug: "peito", "inferior-das-costas"... */
  musculos: string[];
  secundarios: string[];
  /** Slug do equipamento: "barra", "peso-do-corpo"...; null quando não informado */
  equipamento: string | null;
  nivel: string | null;
  categoria: string | null;
  passos: string[];
}

export interface Catalog {
  exercicios: CatalogExercise[];
  /** Nome normalizado → exercício, para achar o exercício de um treino pelo nome */
  porNome: Map<string, CatalogExercise>;
  fonte: string;
}

// ── Rótulos ──────────────────────────────────────────────────────────────────
// A base usa slugs sem acento; na tela eles aparecem com o nome usual na academia.

const MUSCULOS: Record<string, string> = {
  abdominais: 'Abdômen',
  abdutores: 'Abdutores',
  adutores: 'Adutores',
  antebracos: 'Antebraços',
  biceps: 'Bíceps',
  dorsais: 'Dorsais',
  gluteos: 'Glúteos',
  'inferior-das-costas': 'Lombar',
  isquiotibiais: 'Posterior de coxa',
  'meio-das-costas': 'Meio das costas',
  ombros: 'Ombros',
  panturrilhas: 'Panturrilhas',
  peito: 'Peito',
  pescoco: 'Pescoço',
  quadriceps: 'Quadríceps',
  trapezio: 'Trapézio',
  triceps: 'Tríceps',
};

const EQUIPAMENTOS: Record<string, string> = {
  barra: 'Barra',
  'barra-w': 'Barra W',
  'bola-de-exercicio': 'Bola suíça',
  'bola-medicinal': 'Bola medicinal',
  cabo: 'Polia',
  faixas: 'Elástico',
  halteres: 'Halteres',
  kettlebell: 'Kettlebell',
  maquina: 'Máquina',
  outros: 'Outros',
  'peso-do-corpo': 'Peso do corpo',
  'rolo-de-espuma': 'Rolo de espuma',
};

const NIVEIS: Record<string, string> = {
  iniciante: 'Iniciante',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
};

/** Slug desconhecido vira texto legível: "meio-das-costas" → "Meio das costas" */
function fallbackLabel(slug: string): string {
  const text = slug.replace(/-/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export const muscleLabel = (slug: string) => MUSCULOS[slug] ?? fallbackLabel(slug);
export const equipmentLabel = (slug: string) => EQUIPAMENTOS[slug] ?? fallbackLabel(slug);
export const levelLabel = (slug: string) => NIVEIS[slug] ?? fallbackLabel(slug);

/** Resumo curto para listas: "Peito · Barra" */
export function exerciseSummary(exercise: CatalogExercise): string {
  return [
    exercise.musculos.map(muscleLabel).join(', '),
    exercise.equipamento ? equipmentLabel(exercise.equipamento) : null,
  ].filter(Boolean).join(' · ');
}

/**
 * Músculos do exercício para mostrar na tela: principais primeiro, depois os
 * secundários. A base repete alguns músculos nas duas listas; aqui cada um
 * aparece uma vez só.
 */
export function muscleChips(exercise: CatalogExercise): { slug: string; text: string; main: boolean }[] {
  const secondary = exercise.secundarios.filter(slug => !exercise.musculos.includes(slug));
  return [
    ...exercise.musculos.map(slug => ({ slug, main: true })),
    ...secondary.map(slug => ({ slug, main: false })),
  ]
    .filter((chip, index, all) => all.findIndex(other => other.slug === chip.slug) === index)
    .map(chip => ({ ...chip, text: muscleLabel(chip.slug) }));
}

// ── Carregamento ─────────────────────────────────────────────────────────────

/** Sem acento, minúsculo e sem espaços sobrando: a busca não depende de como foi digitado */
export function normalizeName(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

let loading: Promise<Catalog> | null = null;

export function loadCatalog(): Promise<Catalog> {
  if (!loading) {
    loading = fetch(`${import.meta.env.BASE_URL}exercicios.json`)
      .then(response => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<{ fonte: string; exercicios: CatalogExercise[] }>;
      })
      .then(data => {
        const porNome = new Map<string, CatalogExercise>();
        for (const exercise of data.exercicios) {
          const key = normalizeName(exercise.nome);
          // Nomes repetidos na base: fica o primeiro
          if (!porNome.has(key)) porNome.set(key, exercise);
        }
        return { exercicios: data.exercicios, porNome, fonte: data.fonte };
      })
      .catch(error => {
        // Deixa tentar de novo na próxima vez
        loading = null;
        throw error;
      });
  }
  return loading;
}

/** Base de exercícios, ou null enquanto carrega (ou se não deu para carregar). */
export function useExerciseCatalog(): Catalog | null {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  useEffect(() => {
    let active = true;
    loadCatalog()
      .then(result => { if (active) setCatalog(result); })
      .catch(error => console.warn('Base de exercícios indisponível:', error));
    return () => { active = false; };
  }, []);
  return catalog;
}

// ── Busca ────────────────────────────────────────────────────────────────────

/** Exercício da base com exatamente este nome (sem diferenciar acento e maiúscula). */
export function findByName(catalog: Catalog | null, name: string): CatalogExercise | undefined {
  return catalog?.porNome.get(normalizeName(name));
}

/**
 * Busca por nome, músculo ou equipamento. Todas as palavras digitadas
 * precisam aparecer; resultados em que elas aparecem no nome vêm antes,
 * e os que começam pelo que foi digitado vêm primeiro.
 */
export function searchCatalog(catalog: Catalog | null, query: string, limit = 8): CatalogExercise[] {
  const terms = normalizeName(query).split(' ').filter(Boolean);
  if (!catalog || terms.length === 0) return [];
  const whole = terms.join(' ');

  const results: { exercise: CatalogExercise; score: number }[] = [];
  for (const exercise of catalog.exercicios) {
    const name = normalizeName(exercise.nome);
    const extra = normalizeName([
      ...exercise.musculos.map(muscleLabel),
      exercise.equipamento ? equipmentLabel(exercise.equipamento) : '',
    ].join(' '));

    let score = 0;
    let matched = true;
    for (const term of terms) {
      if (name.includes(term)) {
        // Palavra do nome que começa com o termo vale mais que um pedaço no meio
        score += (` ${name}`).includes(` ${term}`) ? 0 : 1;
      } else if (extra.includes(term)) {
        score += 3;
      } else {
        matched = false;
        break;
      }
    }
    if (!matched) continue;
    if (name === whole) score -= 10;
    else if (name.startsWith(whole)) score -= 5;
    results.push({ exercise, score });
  }

  return results
    .sort((a, b) => a.score - b.score || a.exercise.nome.length - b.exercise.nome.length)
    .slice(0, limit)
    .map(result => result.exercise);
}
