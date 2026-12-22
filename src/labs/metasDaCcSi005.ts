import { programaDaEtapa, ETAPAS_DO_SISTEMA, ARQUIVO_DO_PROGRAMA, type EtapaDoSistema, type LinguagemDoSistema } from './buscaDoSistema';
import { DADOS_DA_PASTA, DADOS_DO_SISTEMA, METAS_DO_SISTEMA, NOME_DO_CLUBE, type LicaoDoSistema, type MetaDoSistema } from './projetoDeSistema';
import { BUSCA_EM_PYTHON, METAS_DA_MEDICAO, MEDIR, PYTHON_MEMORIA, PYTHON_TEMPO, medicaoInicial } from './medicaoDoSistema';
import { COMPILAR, EXECUTAVEL } from './terminalDoSistema';
import { VERIFICACOES_DO_REPOSITORIO_DO_SISTEMA } from './repositorioDoSistema';
import { metasDoCadernoDaCcSi005 } from './propostaDoSistema';
import { PASSOS_DO_TERMINAL } from './passosDeTerminal';

/**
 * As lições de construção da CC-SI005, na linguagem que a pessoa escolheu:
 * de que etapa do programa cada uma parte, que arquivos a pasta tem, que
 * botões a barra do terminal oferece e o que se cobra.
 *
 * Cada lição parte do programa que a anterior deixou pronto, pela decisão da
 * CC-MB005: mandar refazer o que a lição de antes cobrou ensinaria que o
 * trabalho anterior não conta. O registro mora fora do teste, porque quem o
 * lê é a tela e a trava de "nenhuma tarefa abre feita".
 */

export type LicaoDaCcSi005 = LicaoDoSistema | 'medicao';

/**
 * As nove lições da vereda: as seis de construção, que abrem no laboratório
 * da linguagem; a das versões, que abre no terminal com o repositório da
 * linguagem; e a proposta e a apresentação, que são caderno e as mesmas para
 * as três.
 */
export type LicaoDoProjetoDeSistema = LicaoDaCcSi005 | 'proposta' | 'versoes' | 'apresentacao';

export const LINGUAGENS_DA_CC_SI005: { id: LinguagemDoSistema; nome: string; vereda: string; descricao: string }[] = [
  { id: 'cpp', nome: 'C++', vereda: 'cc-si002', descricao: 'O g++ e o Valgrind, como na CC-SI002.' },
  { id: 'go', nome: 'Go', vereda: 'cc-si003', descricao: 'O go build e o runtime que conta a memória e as rotinas, como na CC-SI003.' },
  { id: 'rust', nome: 'Rust', vereda: 'cc-si004', descricao: 'O cargo e o Valgrind, como na CC-SI004.' },
];

/** As veredas das quais basta uma: o requisito 1. */
export const VEREDAS_DA_LINGUAGEM_DO_SISTEMA = LINGUAGENS_DA_CC_SI005.map(l => l.vereda);

export const linguagensDoSistemaLiberadas = (concluida: (id: string) => boolean): LinguagemDoSistema[] =>
  LINGUAGENS_DA_CC_SI005.filter(l => concluida(l.vereda)).map(l => l.id);

export interface DefinicaoDaLicaoDoSistema {
  metas: MetaDoSistema[];
  /** A pasta de partida: o programa, os dados do clube e os textos da lição. */
  arquivos: Record<string, string>;
  /** O que se escreve: o programa e os textos. Os dados e o busca.py são só de leitura. */
  editaveis: string[];
  abre: string;
  botoes: string[];
  /** A lição tem conferência: o programa roda escondido com os arquivos de teste. */
  confere: boolean;
}

const partidaDe = (l: LicaoDaCcSi005): EtapaDoSistema => ETAPAS_DO_SISTEMA[ETAPAS_DO_SISTEMA.indexOf(l) - 1];

const dados = () => Object.fromEntries(DADOS_DA_PASTA.map(n => [n, DADOS_DO_SISTEMA[n]]));

const ESTRUTURA_INICIAL = '# A estrutura da busca\n\n';

function botoesDa(licao: LicaoDaCcSi005, l: LinguagemDoSistema): string[] {
  const exe = EXECUTAVEL[l];
  switch (licao) {
    case 'opcoes': return [COMPILAR[l], `${exe} --arquivo fichas.csv --nome "${NOME_DO_CLUBE}"`, exe];
    case 'leitura': return [COMPILAR[l], `${exe} --arquivo fichas.csv --consultas nomes.txt`];
    case 'erros': return [COMPILAR[l], `${exe} --arquivo sumiu.csv --nome "${NOME_DO_CLUBE}"`];
    case 'estrutura': return [COMPILAR[l], `${exe} --arquivo fichas.csv --consultas nomes.txt`];
    case 'vazamentos': return l === 'go'
      ? [COMPILAR.go, `${exe} --arquivo fichas.csv --consultas nomes.txt`]
      : [COMPILAR[l], `valgrind --leak-check=full ${exe} --arquivo fichas.csv --consultas nomes.txt`];
    case 'medicao': return [...new Set([MEDIR[l].compilar, MEDIR[l].tempo, MEDIR[l].memoria]), PYTHON_TEMPO, PYTHON_MEMORIA];
  }
}

export function licaoDoSistema(licao: LicaoDaCcSi005, l: LinguagemDoSistema): DefinicaoDaLicaoDoSistema {
  const programa = programaDaEtapa(l, partidaDe(licao));
  const fontes = Object.keys(programa);
  const extras: Record<string, string> = licao === 'estrutura' ? { 'ESTRUTURA.md': ESTRUTURA_INICIAL }
    : licao === 'medicao' ? { 'busca.py': BUSCA_EM_PYTHON, 'MEDICAO.md': medicaoInicial(l) } : {};
  return {
    metas: licao === 'medicao' ? METAS_DA_MEDICAO : METAS_DO_SISTEMA[licao],
    arquivos: { ...programa, ...dados(), ...extras },
    editaveis: [...fontes, ...Object.keys(extras).filter(n => n.endsWith('.md'))],
    abre: licao === 'medicao' ? 'MEDICAO.md' : ARQUIVO_DO_PROGRAMA[l],
    botoes: botoesDa(licao, l),
    confere: licao !== 'medicao',
  };
}

export const LICOES_DA_CC_SI005: LicaoDaCcSi005[] = ['opcoes', 'leitura', 'erros', 'estrutura', 'vazamentos', 'medicao'];

const ehDeConstrucao = (l: LicaoDoProjetoDeSistema): l is LicaoDaCcSi005 => (LICOES_DA_CC_SI005 as string[]).includes(l);

/** As tarefas de cada lição, pelos ids: as mesmas nas três linguagens. */
export function verificacoesDoProjetoDeSistema(l: LicaoDoProjetoDeSistema): string[] {
  if (ehDeConstrucao(l)) return (l === 'medicao' ? METAS_DA_MEDICAO : METAS_DO_SISTEMA[l]).map(m => m.id);
  if (l === 'versoes') return VERIFICACOES_DO_REPOSITORIO_DO_SISTEMA;
  return metasDoCadernoDaCcSi005(l).map(m => m.id);
}

/** O passo a passo de cada tarefa, das três linguagens juntas: a trava cobra que nenhuma fique sem. */
export function passosDoProjetoDeSistema(l: LicaoDoProjetoDeSistema): Record<string, string[]> {
  if (ehDeConstrucao(l)) {
    const metas = l === 'medicao' ? METAS_DA_MEDICAO : METAS_DO_SISTEMA[l];
    return Object.fromEntries(metas.map(m => [m.id, [...m.passos.cpp, ...m.passos.go, ...m.passos.rust]]));
  }
  if (l === 'versoes') return PASSOS_DO_TERMINAL;
  return Object.fromEntries(metasDoCadernoDaCcSi005(l).map(m => [m.id, m.passos]));
}
