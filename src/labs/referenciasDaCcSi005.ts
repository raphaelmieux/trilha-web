import type { LinguagemDoSistema } from './buscaDoSistema';
import { medicaoInicial } from './medicaoDoSistema';

/*
 * Os textos que a solução de referência da CC-SI005 escreve: o ESTRUTURA.md
 * da lição da estrutura e o MEDICAO.md da lição da medição. Moram fora dos
 * testes porque o repositório da lição das versões os traz na história — são
 * os arquivos que a pessoa escreveu nas lições de antes —, e duas cópias do
 * mesmo texto divergiriam no primeiro ajuste.
 */

/** O ESTRUTURA.md: diz o que é a estrutura, por que ela, e o que se mediu. */
export const ESTRUTURA_DE_REFERENCIA = `# A estrutura da busca

As fichas ficam numa tabela de dispersão com 1024 baldes. Cada balde guarda as
posições das fichas cujo nome cai nele pela conta da dispersão, a do djb2 em 32
bits. Procurar um nome é fazer a conta uma vez e olhar só o balde dele, e não a
lista inteira.

Escolhi a tabela porque a busca é sempre pelo nome exato: não preciso das fichas
em ordem, só de achar depressa. Antes, com a lista, as 200 consultas no arquivo
grande demoravam 4 vezes mais que no pequeno; com a tabela, quase o mesmo.
`;

/**
 * O que o simulador mediu com fichas.csv e nomes.txt, no executável otimizado
 * de cada linguagem, e o que o Python do Pyodide mediu com o busca.py. O lado
 * compilado é exato — o simulador mede passos, e não o relógio da máquina —;
 * o do Python muda a cada execução, como no computador do clube.
 * `repositorioDoSistema.test.ts` mede de novo e confere.
 */
export const MEDIDAS_DE_REFERENCIA: Record<LinguagemDoSistema | 'python', { cargaUs: number; consultasUs: number; kib: number }> = {
  cpp: { cargaUs: 447, consultasUs: 22, kib: 372 },
  go: { cargaUs: 482, consultasUs: 68, kib: 264 },
  rust: { cargaUs: 309, consultasUs: 33, kib: 255 },
  python: { cargaUs: 7719, consultasUs: 1580, kib: 409 },
};

/** O MEDICAO.md com os números de cima, como a pessoa o preencheria. */
export function medicaoDeReferencia(l: LinguagemDoSistema): string {
  const a = MEDIDAS_DE_REFERENCIA[l];
  const p = MEDIDAS_DE_REFERENCIA.python;
  const vezes = (p.consultasUs / a.consultasUs).toFixed(1).replace('.', ',');
  return medicaoInicial(l)
    .replace('| Carregar as fichas (µs) | | |', `| Carregar as fichas (µs) | ${a.cargaUs} | ${p.cargaUs} |`)
    .replace('| Procurar os nomes (µs) | | |', `| Procurar os nomes (µs) | ${a.consultasUs} | ${p.consultasUs} |`)
    .replace('| Memória (KiB) | | |', `| Memória (KiB) | ${a.kib} | ${p.kib} |`)
    .replace('Conclusão:\n', `Conclusão: a busca em Python procura ${vezes} vezes mais devagar.\n`);
}
