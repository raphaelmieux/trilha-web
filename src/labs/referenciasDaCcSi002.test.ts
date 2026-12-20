import { describe, it, expect } from 'vitest';
import { compilarERodarCpp } from './cppSimulado';
import { gppDisponivel, rodarNoGpp } from './gppDeVerdade';
import { normalizarCompilacao, normalizarValgrind } from './cDeVerdade';
import { LICOES_DA_CC_SI002, ENTRADAS_DA_CC_SI002, ESPIA, type LicaoDaCcSi002 } from './metasDaCcSi002';
import * as R from './referenciasDaCcSi002';

/*
  As soluções de referência da CC-SI002 no g++ e no Valgrind de verdade.

  As tarefas conferem a saída pelo simulador. Se ele e o g++ discordassem
  numa das entradas que elas usam, a lição aprovaria um programa que no
  computador do clube escreveria outra coisa — ou reprovaria o certo. Então
  cada referência roda nos dois, com cada entrada das tarefas, e a
  compilação, a saída, o código de saída e o relatório do Valgrind têm de
  coincidir. Os modelos de partida também: é com eles que a pessoa vê o g++
  recusar e o Valgrind achar o vazamento.

  O tempo medido é a exceção, e é da máquina: o relógio do simulador mede
  passos, e o de verdade mede o processador de quem roda. Ele sai trocado
  por N dos dois lados. A razão entre as duas soluções, que é o que a lição
  mede, foi calibrada contra o g++ -O0 (`CUSTO_DO_PASSO_NS` e os custos da
  biblioteca, em `cppExecucao.ts`).
*/

const DIR = '/home/desbravador/projeto';
const semTempo = (t: string) => t.replace(/\d+ us/g, 'N us');

const REFERENCIAS: Record<LicaoDaCcSi002, string> = {
  compilar: R.REFERENCIA_COMPILAR,
  classe: R.REFERENCIA_CLASSE,
  conteineres: R.REFERENCIA_CONTEINERES,
  modelos: R.REFERENCIA_MODELOS,
  inteligentes: R.REFERENCIA_INTELIGENTES,
  sobrecarga: R.REFERENCIA_SOBRECARGA,
  tempo: R.REFERENCIA_TEMPO,
  desempenho: R.REFERENCIA_DESEMPENHO,
};

/** O modelo do desempenho é a conta lenta: com as dez mil passagens, o Valgrind levaria minutos. */
const entradasDoModelo = (licao: LicaoDaCcSi002) =>
  licao === 'desempenho' ? ENTRADAS_DA_CC_SI002.desempenho.filter(e => Number(e.split(' ')[0]) <= 500) : ENTRADAS_DA_CC_SI002[licao];

function conferir(pasta: Record<string, string>, entradas: string[]) {
  for (const entrada of entradas) {
    const g = rodarNoGpp(pasta, ['main.cpp'], entrada);
    const base = { entrada, saidaEhTerminal: false, diretorio: DIR, limiteDePassos: 20_000_000 };
    const s = compilarERodarCpp(pasta, ['main.cpp'], base);
    expect(normalizarCompilacao(s.compilacao.texto, DIR), 'compilação').toBe(g.compilacao);
    if (g.saida === undefined) { expect(s.execucao).toBeUndefined(); return; }
    expect(semTempo(s.execucao!.saida), `saída com ${JSON.stringify(entrada)}`).toBe(semTempo(g.saida));
    expect(s.execucao!.erro).toBe(g.erro);
    expect(s.execucao!.codigo).toBe(g.codigo);
    const v = compilarERodarCpp(pasta, ['main.cpp'], { ...base, valgrind: true, leakCheckFull: true });
    expect(normalizarValgrind(v.execucao!.erro), `Valgrind com ${JSON.stringify(entrada)}`).toBe(g.valgrind);
  }
}

describe.runIf(gppDisponivel())('a CC-SI002 no g++ e no Valgrind de verdade', () => {
  for (const licao of Object.keys(LICOES_DA_CC_SI002) as LicaoDaCcSi002[]) {
    it(`${licao}: referência`, () => {
      conferir({ ...LICOES_DA_CC_SI002[licao].arquivos, 'main.cpp': REFERENCIAS[licao] }, ENTRADAS_DA_CC_SI002[licao]);
    }, 600000);
    it(`${licao}: modelo`, () => {
      conferir({ ...LICOES_DA_CC_SI002[licao].arquivos }, entradasDoModelo(licao));
    }, 600000);
  }

  it('classes: a função espiã é recusada pelos dois, com as mesmas palavras', () => {
    const pasta = { 'main.cpp': R.REFERENCIA_CLASSE + ESPIA };
    const g = rodarNoGpp(pasta, ['main.cpp'], '');
    const s = compilarERodarCpp(pasta, ['main.cpp'], { diretorio: DIR });
    expect(g.saida).toBeUndefined();
    expect(normalizarCompilacao(s.compilacao.texto, DIR)).toBe(g.compilacao);
  }, 120000);
});
