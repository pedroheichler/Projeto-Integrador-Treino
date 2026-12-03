import { describe, expect, it } from 'vitest';
import { muscleChips, type CatalogExercise } from './exerciseCatalog';

const exercicio = (musculos: string[], secundarios: string[]): CatalogExercise => ({
  id: 'x', nome: 'Exercício', musculos, secundarios,
  equipamento: null, nivel: null, categoria: null, passos: [],
});

describe('músculos mostrados no passo a passo', () => {
  it('lista os principais antes dos secundários', () => {
    expect(muscleChips(exercicio(['peito'], ['ombros', 'triceps']))).toEqual([
      { slug: 'peito', text: 'Peito', main: true },
      { slug: 'ombros', text: 'Ombros', main: false },
      { slug: 'triceps', text: 'Tríceps', main: false },
    ]);
  });

  it('não repete o músculo que a base traz como principal e também como secundário', () => {
    // Caso real da base: "Alongamento da Parte Superior das Costas"
    expect(muscleChips(exercicio(['meio-das-costas'], ['meio-das-costas']))).toEqual([
      { slug: 'meio-das-costas', text: 'Meio das costas', main: true },
    ]);
  });
});
