import type { ExecucaoDoFluxo, ResultadoDoFluxo } from './fluxoDePython';
import type { LimiteDoFluxo, MotorDoFluxo } from './fluxoRuntime';
import { Rscript } from './rscript';
import { pedirNaRede } from './redeExterna';
import { projetoRDaEtapa, PROGRAMA_R, TESTE_R, COMANDO_DE_TESTE_R } from './fluxoDoClubeR';
import {
  METAS_DOS_DADOS, partidaDosDados, conferirDados,
  type LeituraDosDados, type LicaoDeDados, type MetaDosDados, type RodarDados,
  type ResultadoDosTestesDeDados, type ConferenciaDeDados, type ExecucaoDeDados,
} from './projetoDoFluxoDeDados';
import { ambienteDosDados } from './fluxoNoPython';

/**
 * O fluxo de dados da CC-BE006 em R: `Rscript fluxo.R` e os testes do
 * testthat, no R de verdade do webR, pelo `Rscript` de `rscript.ts`.
 *
 * O motor é um só para a tela e para as travas: o webR já roda o R num
 * worker dele, e quem conversa com o worker é a mesma classe nos dois.
 */

export const LEITURA_R: LeituraDosDados = {
  nome: 'R',
  comandoDoFluxo: `Rscript ${PROGRAMA_R}`,
  comandoDeTeste: `Rscript -e '${COMANDO_DE_TESTE_R}'`,
  arquivosDeTeste: arquivos => Object.keys(arquivos).filter(n => /^tests\/test[^/]*\.R$/i.test(n)),
  importaOProjeto: texto => /^\s*source\(\s*["'](\.\.\/)?fluxo\.R["']/m.test(texto),
};

/** O Rscript como motor do fluxo: os argumentos do terminal, e a rede pelo modo. */
export function motorDoR(rscript: Rscript): MotorDoFluxo {
  return {
    encerrar: () => rscript.encerrar(),
    rodar: async (e: ExecucaoDoFluxo): Promise<ResultadoDoFluxo | LimiteDoFluxo> => {
      const modo = e.rede ?? 'normal';
      const comando = e.argumentos[0] === '-e' ? { expressao: e.argumentos.slice(1).join(' ') } : { arquivo: e.argumentos[0] };
      return rscript.rodar({
        comando,
        arquivos: e.arquivos,
        binarios: e.binarios,
        ambiente: e.ambiente,
        rede: { chave: modo, pedir: (url, cabecalhos) => pedirNaRede(url, { cabecalhos, modo }) },
      });
    },
  };
}

const comoExecucao = (r: ResultadoDoFluxo | LimiteDoFluxo): ResultadoDoFluxo =>
  ('limite' in r ? { saida: '', erro: `Execução interrompida: ${r.limite}\n`, codigo: 1, arquivos: {}, binarios: {} } : r);

/*
  A conferência roda os testes pelo mesmo test_dir da pessoa, e pede ao
  resultado quantos testes rodaram e quantos falharam: o resumo que o testthat
  escreve conta expectativas, e o requisito fala de testes.
*/
const MARCA = '[trilha-testes]';
const TESTES_CONTADOS = `local({ r <- as.data.frame(testthat::test_dir("tests", stop_on_failure = FALSE)); `
  + `cat(sprintf("\\n${MARCA} %d %d\\n", nrow(r), sum(r$failed > 0 | r$error))) })`;

export function resumoDoTestthat(r: ResultadoDoFluxo): ResultadoDosTestesDeDados {
  const m = new RegExp(`^\\${MARCA} (\\d+) (\\d+)$`, 'm').exec(r.saida);
  const saida = `${r.saida}${r.erro}`.replace(new RegExp(`\\n?\\${MARCA}.*\\n`), '');
  if (!m) return { total: 0, falharam: 0, saida, codigo: r.codigo || 1 };
  const falharam = Number(m[2]);
  return { total: Number(m[1]), falharam, saida, codigo: falharam ? 1 : r.codigo };
}

export function rodarDadosComMotorR(motor: MotorDoFluxo, arquivos: Record<string, string>): RodarDados {
  return {
    fluxo: async o => comoExecucao(await motor.rodar({
      argumentos: [PROGRAMA_R],
      arquivos: { ...(o.antes?.arquivos ?? {}), ...arquivos },
      binarios: o.antes?.binarios,
      ambiente: o.ambiente,
      rede: o.rede,
    })) satisfies ExecucaoDeDados,
    testes: async o => resumoDoTestthat(comoExecucao(await motor.rodar({ argumentos: ['-e', TESTES_CONTADOS], arquivos, rede: o.rede }))),
  };
}

export async function conferirComMotorR(licao: LicaoDeDados, motor: MotorDoFluxo, arquivos: Record<string, string>, ambiente: Record<string, string>): Promise<ConferenciaDeDados> {
  return conferirDados(licao, rodarDadosComMotorR(motor, arquivos), ambiente);
}

/* ── A lição, no formato do laboratório ── */

export interface DefinicaoDosDadosNoR {
  licao: LicaoDeDados;
  arquivos: Record<string, string>;
  editaveis: string[];
  criaveis: string[];
  abre: string;
  ambiente: Record<string, string>;
  metas: MetaDosDados[];
}

export function definicaoDosDadosNoR(licao: LicaoDeDados): DefinicaoDosDadosNoR {
  const arquivos = projetoRDaEtapa(partidaDosDados(licao));
  const chegada = projetoRDaEtapa(licao);
  const criaveis = Object.keys(chegada).filter(n => !(n in arquivos));
  return {
    licao,
    arquivos,
    editaveis: [...Object.keys(arquivos), ...criaveis],
    criaveis,
    abre: licao === 'testes' ? TESTE_R : PROGRAMA_R,
    ambiente: ambienteDosDados(partidaDosDados(licao)),
    metas: METAS_DOS_DADOS[licao],
  };
}

export const referenciaDosDadosNoR = (licao: LicaoDeDados) => ({ arquivos: projetoRDaEtapa(licao), ambiente: ambienteDosDados(licao) });

export { Rscript };
