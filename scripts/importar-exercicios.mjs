/**
 * Importa a base de exercícios para dentro do app.
 *
 * Fonte: https://github.com/gugeldev/exercicios-bd-ptbr (tradução para o
 * português do free-exercise-db), licença CC0 1.0 (domínio público).
 *
 * O script baixa a versão completa em português numa versão fixa (commit) e
 * grava em public/exercicios.json só o que o app usa: nome, músculos,
 * equipamento, nível e passo a passo. As imagens ficam de fora: elas não têm
 * a mesma licença dos dados.
 *
 * Uso:
 *   node scripts/importar-exercicios.mjs            # versão fixa abaixo
 *   node scripts/importar-exercicios.mjs <commit>   # outra versão
 */

import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const REPOSITORIO = 'gugeldev/exercicios-bd-ptbr';
const VERSAO_PADRAO = '6bb9118e46cf8d0ee98b42e0285bae5036d04a19';
const ARQUIVO = 'exercises/exercises-ptbr-full-translation.json';

const versao = process.argv[2] ?? VERSAO_PADRAO;
const url = `https://raw.githubusercontent.com/${REPOSITORIO}/${versao}/${ARQUIVO}`;
const destino = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'exercicios.json');

const texto = (valor) => (typeof valor === 'string' ? valor.replace(/\s+/g, ' ').trim() : '');
const lista = (valor) => (Array.isArray(valor) ? valor.map(texto).filter(Boolean) : []);

const resposta = await fetch(url);
if (!resposta.ok) {
  console.error(`Não foi possível baixar ${url} (HTTP ${resposta.status})`);
  process.exit(1);
}
const origem = await resposta.json();

const exercicios = origem
  .map((e) => ({
    id: texto(e.id),
    nome: texto(e.name),
    musculos: lista(e.primaryMuscles),
    secundarios: lista(e.secondaryMuscles),
    equipamento: texto(e.equipment) || null,
    nivel: texto(e.level) || null,
    categoria: texto(e.category) || null,
    passos: lista(e.instructions),
  }))
  .filter((e) => e.id && e.nome)
  .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

const saida = {
  fonte: `https://github.com/${REPOSITORIO}`,
  versao,
  licenca: 'CC0-1.0',
  exercicios,
};

await writeFile(destino, JSON.stringify(saida) + '\n', 'utf8');
console.log(`${exercicios.length} exercícios gravados em ${path.relative(process.cwd(), destino)}`);
