import type { PythonDoFluxo, ResultadoDoFluxo } from './fluxoDePython';
import { motorNaMesmaThread, type MotorDoFluxo, type LimiteDoFluxo } from './fluxoRuntime';
import { projetoPythonDaEtapa, PROGRAMA_PYTHON, TESTE_PYTHON } from './fluxoDoClubePython';
import {
  METAS_DOS_DADOS, partidaDosDados, conferirDados,
  type LeituraDosDados, type LicaoDeDados, type MetaDosDados, type RodarDados,
  type ResultadoDosTestesDeDados, type ConferenciaDeDados, type ExecucaoDeDados,
} from './projetoDoFluxoDeDados';
import { TOKEN_DO_CLUBE } from './associacaoGuardada';

/**
 * O fluxo de dados da CC-BE006 em Python: como ele roda, como os testes
 * rodam, e as lições no formato do laboratório.
 *
 * A pasta que o Python vê é o projeto mais o que o fluxo deixou da execução
 * anterior — o banco, o log, o relatório —, e o código ganha do que sobrou:
 * um arquivo do projeto com o mesmo nome de uma sobra é o que a pessoa
 * escreveu, e não o que o fluxo gravou.
 */

export const LEITURA_PANDAS: LeituraDosDados = {
  nome: 'Python',
  comandoDoFluxo: `python ${PROGRAMA_PYTHON}`,
  comandoDeTeste: 'python -m unittest',
  arquivosDeTeste: arquivos => Object.keys(arquivos).filter(n => /(^|\/)test[^/]*\.py$/.test(n)),
  importaOProjeto: texto => /^\s*(from\s+fluxo\s+import\b|import\s+fluxo\b)/m.test(texto),
};

/** O comando que não terminou vira uma execução que caiu, com o motivo no erro. */
export const comoExecucao = (r: ResultadoDoFluxo | LimiteDoFluxo): ResultadoDoFluxo =>
  ('limite' in r ? { saida: '', erro: `Execução interrompida: ${r.limite}\n`, codigo: 1, arquivos: {}, binarios: {} } : r);

/** Os números do resumo do unittest: "Ran 5 tests" e "FAILED (failures=1, errors=2)". */
export function resumoDoUnittest(r: ResultadoDoFluxo): ResultadoDosTestesDeDados {
  const texto = r.erro;
  const total = Number(/^Ran (\d+) tests? in /m.exec(texto)?.[1] ?? 0);
  const falhas = Number(/failures=(\d+)/.exec(texto)?.[1] ?? 0);
  const erros = Number(/errors=(\d+)/.exec(texto)?.[1] ?? 0);
  return { total, falharam: falhas + erros, saida: `${r.saida}${r.erro}`, codigo: r.codigo };
}

/** Como a conferência roda o fluxo e os testes: no worker, na tela; no Pyodide de teste, nas travas. */
export function rodarDadosComMotor(motor: MotorDoFluxo, arquivos: Record<string, string>): RodarDados {
  return {
    fluxo: async o => comoExecucao(await motor.rodar({
      argumentos: [PROGRAMA_PYTHON],
      arquivos: { ...(o.antes?.arquivos ?? {}), ...arquivos },
      binarios: o.antes?.binarios,
      ambiente: o.ambiente,
      rede: o.rede,
    })) satisfies ExecucaoDeDados,
    testes: async o => resumoDoUnittest(comoExecucao(await motor.rodar({ argumentos: ['-m', 'unittest'], arquivos, rede: o.rede }))),
  };
}

export const rodarDadosNoPython = (py: PythonDoFluxo, arquivos: Record<string, string>): RodarDados =>
  rodarDadosComMotor(motorNaMesmaThread(py), arquivos);

export async function conferirNoPython(licao: LicaoDeDados, py: PythonDoFluxo, arquivos: Record<string, string>, ambiente: Record<string, string>): Promise<ConferenciaDeDados> {
  return conferirDados(licao, rodarDadosNoPython(py, arquivos), ambiente);
}

export async function conferirComMotor(licao: LicaoDeDados, motor: MotorDoFluxo, arquivos: Record<string, string>, ambiente: Record<string, string>): Promise<ConferenciaDeDados> {
  return conferirDados(licao, rodarDadosComMotor(motor, arquivos), ambiente);
}

/* ── A lição, no formato do laboratório ── */

export interface DefinicaoDosDadosNoPython {
  licao: LicaoDeDados;
  arquivos: Record<string, string>;
  editaveis: string[];
  criaveis: string[];
  abre: string;
  /** O que já está exportado no terminal quando a lição abre. */
  ambiente: Record<string, string>;
  metas: MetaDosDados[];
}

/** Até a lição do segredo o token mora no código; a partir dela, o terminal já o exportou. */
export const ambienteDosDados = (etapa: string): Record<string, string> =>
  ['segredo', 'falha', 'testes'].includes(etapa) ? { ASSOCIACAO_TOKEN: TOKEN_DO_CLUBE } : {};

export function definicaoDosDadosNoPython(licao: LicaoDeDados): DefinicaoDosDadosNoPython {
  const arquivos = projetoPythonDaEtapa(partidaDosDados(licao));
  const chegada = projetoPythonDaEtapa(licao);
  const criaveis = Object.keys(chegada).filter(n => !(n in arquivos));
  return {
    licao,
    arquivos,
    editaveis: [...Object.keys(arquivos), ...criaveis],
    criaveis,
    abre: licao === 'testes' ? TESTE_PYTHON : PROGRAMA_PYTHON,
    ambiente: ambienteDosDados(partidaDosDados(licao)),
    metas: METAS_DOS_DADOS[licao],
  };
}

/** A referência de uma lição: os arquivos e o ambiente exportado. */
export const referenciaDosDadosNoPython = (licao: LicaoDeDados) => ({ arquivos: projetoPythonDaEtapa(licao), ambiente: ambienteDosDados(licao) });
