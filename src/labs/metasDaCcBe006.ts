/**
 * As nove lições de laboratório da CC-BE006, e de onde vêm as tarefas de cada
 * uma.
 *
 * ── Duas modalidades, os mesmos nove lugares ─────────────────────────────
 * O Serviço e os Dados constroem coisas diferentes, e as seis lições de
 * construção de cada um foram escritas uma vez, em `projetoDeServidor.ts` e em
 * `projetoDoFluxoDeDados.ts`. Elas ocupam os mesmos seis lugares da vereda, um
 * assunto por lugar: os dados chegando (as rotas, ou a coleta), conferir o que
 * chega (validar, ou tratar), o banco, o segredo, a falha de fora e os testes.
 * A teoria de cada lugar fala das duas modalidades, e o laboratório abre a da
 * pessoa.
 *
 * As outras três lições são as mesmas para as duas: a proposta e a
 * apresentação são caderno (`propostaDoServidor.ts`), e as versões são o
 * terminal no repositório da linguagem escolhida (`repositorioDoServidor.ts`).
 */

import { METAS_DO_SERVICO, type LicaoDeConstrucao } from './projetoDeServidor';
import { METAS_DOS_DADOS, type LicaoDeDados } from './projetoDoFluxoDeDados';
import { VERIFICACOES_DO_REPOSITORIO_DE_SERVIDOR, type LinguagemDoProjetoDeServidor } from './repositorioDoServidor';
import { metasDoCadernoDaCcBe006, type LicaoDoCadernoDaCcBe006, type ModalidadeDoServidor } from './propostaDoServidor';

export type LugarDeConstrucao = 'chegada' | 'conferencia' | 'banco' | 'segredo' | 'falha' | 'testes';

export const LUGARES_DE_CONSTRUCAO: LugarDeConstrucao[] = ['chegada', 'conferencia', 'banco', 'segredo', 'falha', 'testes'];

/** As lições da vereda: os seis lugares de construção, o caderno e as versões. */
export type LicaoDaCcBe006 = LugarDeConstrucao | LicaoDoCadernoDaCcBe006 | 'versoes';

/** Que lição de cada modalidade mora em cada lugar. */
export const LICAO_DO_LUGAR: Record<LugarDeConstrucao, { servico: LicaoDeConstrucao; dados: LicaoDeDados }> = {
  chegada: { servico: 'rotas', dados: 'coleta' },
  conferencia: { servico: 'entrada', dados: 'tratamento' },
  banco: { servico: 'banco', dados: 'banco' },
  segredo: { servico: 'acesso', dados: 'segredo' },
  falha: { servico: 'falha', dados: 'falha' },
  testes: { servico: 'testes', dados: 'testes' },
};

export const ehLugarDeConstrucao = (l: LicaoDaCcBe006): l is LugarDeConstrucao =>
  (LUGARES_DE_CONSTRUCAO as string[]).includes(l);

/** As modalidades e as linguagens, com a vereda que libera cada uma: o requisito 1. */
export const LINGUAGENS_DA_VEREDA: { id: LinguagemDoProjetoDeServidor; nome: string; modalidade: ModalidadeDoServidor; vereda: string; descricao: string }[] = [
  { id: 'node', nome: 'Node', modalidade: 'servico', vereda: 'cc-be001', descricao: 'Express e o SQLite do Node, como na CC-BE001.' },
  { id: 'csharp', nome: 'C#', modalidade: 'servico', vereda: 'cc-be002', descricao: 'ASP.NET com o EF Core e o xUnit, como na CC-BE002.' },
  { id: 'java', nome: 'Java', modalidade: 'servico', vereda: 'cc-be003', descricao: 'Javalin com o Maven e o JUnit, como na CC-BE003.' },
  { id: 'pandas', nome: 'Pandas', modalidade: 'dados', vereda: 'cc-be004', descricao: 'Python com o pandas e o unittest, como na CC-BE004.' },
  { id: 'r', nome: 'R', modalidade: 'dados', vereda: 'cc-be005', descricao: 'O R com o RSQLite e o testthat, como na CC-BE005.' },
];

/** As veredas das quais basta uma, na ordem em que a vereda as pede. */
export const VEREDAS_DE_UMA_DAS_MODALIDADES = LINGUAGENS_DA_VEREDA.map(l => l.vereda);

/** As linguagens que a pessoa pode escolher, pelas veredas que ela concluiu. */
export const linguagensLiberadas = (concluida: (id: string) => boolean): LinguagemDoProjetoDeServidor[] =>
  LINGUAGENS_DA_VEREDA.filter(l => concluida(l.vereda)).map(l => l.id);

export const modalidadesLiberadas = (concluida: (id: string) => boolean): ModalidadeDoServidor[] =>
  [...new Set(LINGUAGENS_DA_VEREDA.filter(l => concluida(l.vereda)).map(l => l.modalidade))];

/** Os ids das tarefas de uma lição: as duas modalidades, num lugar de construção. */
export function verificacoesDaLicao(licao: LicaoDaCcBe006): string[] {
  if (ehLugarDeConstrucao(licao)) {
    const { servico, dados } = LICAO_DO_LUGAR[licao];
    return [...new Set([...METAS_DO_SERVICO[servico].map(m => m.id), ...METAS_DOS_DADOS[dados].map(m => m.id)])];
  }
  if (licao === 'versoes') return VERIFICACOES_DO_REPOSITORIO_DE_SERVIDOR;
  return metasDoCadernoDaCcBe006(licao).map(m => m.id);
}

/** O passo a passo de cada tarefa, das cinco linguagens juntas: a trava cobra que nenhuma fique sem. */
export function passosDaLicao(licao: LicaoDaCcBe006): Record<string, string[]> | null {
  if (!ehLugarDeConstrucao(licao)) return null;
  const { servico, dados } = LICAO_DO_LUGAR[licao];
  const r: Record<string, string[]> = {};
  for (const m of METAS_DO_SERVICO[servico]) r[m.id] = [...(r[m.id] ?? []), ...m.passos.node, ...(m.passos.csharp ?? []), ...(m.passos.java ?? [])];
  for (const m of METAS_DOS_DADOS[dados]) r[m.id] = [...(r[m.id] ?? []), ...m.passos.pandas, ...m.passos.r];
  return r;
}
