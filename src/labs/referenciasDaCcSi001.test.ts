import { describe, it, expect } from 'vitest';
import { compilarERodarC } from './cSimulado';
import { gccDisponivel, rodarNoGcc, normalizarCompilacao, normalizarValgrind } from './cDeVerdade';
import { LICOES_DA_CC_SI001, ENTRADAS_DA_CC_SI001, type LicaoDaCcSi001 } from './metasDaCcSi001';
import * as R from './referenciasDaCcSi001';

/*
  As soluções de referência da CC-SI001 no gcc e no Valgrind de verdade.

  As tarefas conferem a saída pelo simulador. Se ele e o gcc discordassem
  numa das entradas que elas usam, a lição aprovaria um programa que no
  computador do clube escreveria outra coisa — ou reprovaria o certo. Então
  cada referência roda nos dois, com cada entrada das tarefas, e a
  compilação, a saída, o código de saída e o relatório do Valgrind têm de
  coincidir. Os modelos de partida também: é com eles que a pessoa vê o gcc
  recusar e o programa cair.
*/

const DIR = '/home/desbravador/projeto';

const REFERENCIAS: Record<LicaoDaCcSi001, Record<string, string>> = {
  compilar: { 'clube.c': R.REFERENCIA_COMPILAR },
  ponteiros: { 'clube.c': R.REFERENCIA_PONTEIROS },
  vetores: { 'clube.c': R.REFERENCIA_VETORES },
  memoria: { 'clube.c': R.REFERENCIA_MEMORIA },
  segfault: { 'clube.c': R.REFERENCIA_SEGFAULT },
  arquivos: { 'unidade.h': R.REFERENCIA_ARQUIVOS_H },
  vazamento: { 'clube.c': R.REFERENCIA_VAZAMENTO },
  lista: { 'clube.c': R.REFERENCIA_LISTA },
  examinador: { 'clube.c': R.REFERENCIA_EXAMINADOR },
};

/** As entradas que as tarefas de cada lição usam. */
const ENTRADAS: Record<LicaoDaCcSi001, string[]> = {
  compilar: [''],
  ponteiros: ['12 30\n', '5 8\n'],
  vetores: ['8 7 10 6 9\nLobo Guara\n', '5 5 5 5 10\nOnca\n', '1 2 3 4 5\nTico e Teco\n'],
  memoria: ['8\n10 11 12 12 13 11 14 13\n', '12\n10 11 12 13 14 15 10 11 12 13 14 15\n', '3\n10 10 13\n'],
  segfault: ['Zeca\n', 'Bruno\n', 'Ana\n', 'Caio\n'],
  arquivos: [''],
  vazamento: ['3\nAna\nBia\nCaio\n', '5\nDavi\nEva\nFabi\nGabi\nHeitor\n'],
  lista: ['=\n+ Ana\n+ Bia\n+ Caio\n=\n', '+ Ana\n+ Bia\n? Bia\n? Ana\n? Zeca\n', '+ A\n+ B\n+ C\n+ D\n- A\n=\n- C\n=\n- D\n=\n- Z\n- B\n=\n', '+ A\n+ B\n+ C\n- B\n+ D\n+ E\n'],
  examinador: ['Ana 12 Falcao\nBia 11 Onca\nCaio 16 Falcao\nDavi 11 Falcao\nEva 9 Lobo\nFabi 14 Lobo\n.\n', 'Lia 8 Onca\nMia 13 Onca\nNina 17 Lobo\n.\n', ENTRADAS_DA_CC_SI001.camporiGrande().entrada],
};

/** O endereço que o %p escreve muda a cada execução no Linux de verdade. */
const semEndereco = (t: string) => t.replace(/0x[0-9a-f]{6,}/g, '0xX');

const programas = (licao: LicaoDaCcSi001) => [
  { qual: 'referência', pasta: { ...LICOES_DA_CC_SI001[licao].arquivos, ...REFERENCIAS[licao] } },
  { qual: 'modelo', pasta: { ...LICOES_DA_CC_SI001[licao].arquivos } },
];

describe.runIf(gccDisponivel())('a CC-SI001 no gcc e no Valgrind de verdade', () => {
  for (const licao of Object.keys(LICOES_DA_CC_SI001) as LicaoDaCcSi001[]) {
    for (const { qual, pasta } of programas(licao)) {
      it(`${licao}: ${qual}`, () => {
        const arquivos = LICOES_DA_CC_SI001[licao].compilar;
        for (const entrada of ENTRADAS[licao]) {
          const g = rodarNoGcc(pasta, arquivos, entrada);
          const base = { entrada, saidaEhTerminal: false, entradaEhTerminal: false, diretorio: DIR };
          const s = compilarERodarC(pasta, arquivos, base);
          expect(normalizarCompilacao(s.compilacao.texto, DIR), 'compilação').toBe(g.compilacao);
          if (g.saida === undefined) { expect(s.execucao).toBeUndefined(); continue; }
          expect(semEndereco(s.execucao!.saida), `saída com ${JSON.stringify(entrada)}`).toBe(semEndereco(g.saida));
          expect(s.execucao!.erro).toBe(g.erro);
          expect(s.execucao!.codigo).toBe(g.codigo);
          /* O modelo do 6 chama media sem protótipo: o double volta lido como int, e o
             Valgrind acusa o valor sem iniciar dentro da glibc, que o simulador não imita. */
          if (licao === 'arquivos' && qual === 'modelo') continue;
          const v = compilarERodarC(pasta, arquivos, { ...base, valgrind: true, leakCheckFull: true });
          expect(normalizarValgrind(v.execucao!.erro), `Valgrind com ${JSON.stringify(entrada)}`).toBe(g.valgrind);
        }
      }, 300000);
    }
  }
});
