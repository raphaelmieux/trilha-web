import { describe, it, expect } from 'vitest';
import { compilarGo, executarGo, type PastaGo } from './goSimulado';
import { goDisponivel, rodarNoGo, normalizarGo } from './goDeVerdade';
import { LICOES_DA_CC_SI003, VARIANTES_DA_CC_SI003, type LicaoDaCcSi003 } from './metasDaCcSi003';
import { GO_MOD } from './modelosDaCcSi003';
import * as R from './referenciasDaCcSi003';

/*
  As soluções de referência e os modelos da CC-SI003 no Go 1.24.7 de verdade.

  As tarefas conferem pelo simulador. Se ele e o Go discordassem numa das
  entradas que elas usam, a lição aprovaria um programa que no computador do
  clube escreveria outra coisa. Então cada programa roda nos dois, com cada
  entrada e cada dados.go das tarefas.

  Três coisas mudam de uma execução para outra no Go de verdade e saem
  normalizadas dos dois lados: a ordem dos avisos que chegam juntos, os
  tempos medidos (e quantos núcleos a máquina tem), e o total da corrida — de
  que só se compara o que o detector relata.
*/

const REFERENCIAS: Record<LicaoDaCcSi003, PastaGo> = {
  compilar: { 'main.go': R.REF_COMPILAR },
  erros: { 'main.go': R.REF_ERROS },
  rotinas: { 'main.go': R.REF_ROTINAS },
  canais: { 'main.go': R.REF_CANAIS },
  corrida: { 'main.go': R.REF_CORRIDA },
  tempo: { 'main.go': R.REF_TEMPO },
  nucleos: {},
};

interface Rodada { entrada?: string; dados?: string; corrida?: boolean }

const RODADAS: Record<LicaoDaCcSi003, Rodada[]> = {
  compilar: [{}],
  erros: VARIANTES_DA_CC_SI003.erros.map(entrada => ({ entrada })),
  rotinas: [{}],
  canais: VARIANTES_DA_CC_SI003.canais.map(dados => ({ dados })),
  corrida: [{}, { corrida: true }],
  tempo: VARIANTES_DA_CC_SI003.tempo.map(dados => ({ dados })),
  nucleos: [{}],
};

function normalizar(licao: LicaoDaCcSi003, saida: string, modelo = false): string {
  let l = saida.replace(/\n$/, '').split('\n');
  if (licao === 'rotinas') l = [...l.filter(x => x.startsWith('aviso')).sort(), ...l.filter(x => !x.startsWith('aviso'))];
  let t = l.join('\n');
  // as rotinas dormem 300ms, e o Go de verdade numa máquina ocupada acorda um
  // pouco depois: arredondado a 10ms, sai 310ms de vez em quando. O que a lição
  // separa é 300ms de 1.2s (uma depois da outra) e de 0s (a main sem esperar),
  // e descer à centena guarda essa diferença
  if (licao === 'rotinas') t = t.replace(/todos avisados em (\d+)ms/, (_, n: string) => `todos avisados em ${Math.floor(Number(n) / 100) * 100}ms`);
  if (licao === 'tempo' || licao === 'nucleos') t = t.replace(/\d+(\.\d+)?(ns|µs|ms|s)\b/g, 'D').replace(/núcleos em uso: \d+/, 'núcleos em uso: N');
  // sem o detector, o total da corrida muda de uma execução para outra no Go de
  // verdade — às vezes sai certo —, e só a referência tem de dar 40000 sempre
  if (licao === 'corrida' && modelo) t = t.replace(/presenças: (?!40000\b)\d+/, 'presenças: 40000');
  return t;
}

function resumoDaCorrida(erro = '') {
  return { avisos: erro.includes('WARNING: DATA RACE'), linhas: [...new Set(erro.match(/main\.go:\d+/g) ?? [])].sort(), sai: /Found \d+ data race/.test(erro) };
}

function simular(licao: LicaoDaCcSi003, pasta: PastaGo, r: Rodada, modelo: boolean) {
  const c = compilarGo(pasta);
  const base = { compilacao: normalizarGo(c.texto) };
  if (!c.ok) return base;
  const x = executarGo(c.programa!, { entrada: r.entrada, corrida: r.corrida, arquivos: pasta, limitePassos: 20_000_000 });
  return { ...base, saida: normalizar(licao, x.saida, modelo), erro: r.corrida ? resumoDaCorrida(x.erro) : normalizarGo(x.erro), codigo: x.codigo };
}

function noGo(licao: LicaoDaCcSi003, pasta: PastaGo, r: Rodada, modelo: boolean) {
  const g = rodarNoGo(pasta, { entrada: r.entrada, corrida: r.corrida });
  const base = { compilacao: g.compilacao };
  if (g.saida === undefined) return base;
  return { ...base, saida: normalizar(licao, g.saida, modelo), erro: r.corrida ? resumoDaCorrida(g.erro) : g.erro, codigo: g.codigo };
}

const programas = (licao: LicaoDaCcSi003) => [
  { qual: 'referência', pasta: { 'go.mod': GO_MOD, ...LICOES_DA_CC_SI003[licao].arquivos, ...REFERENCIAS[licao] } },
  { qual: 'modelo', pasta: { 'go.mod': GO_MOD, ...LICOES_DA_CC_SI003[licao].arquivos } },
];

describe('as referências da CC-SI003 rodam no simulador', () => {
  it('cada lição tem referência, menos a que só se roda', () => {
    for (const licao of Object.keys(LICOES_DA_CC_SI003) as LicaoDaCcSi003[]) {
      if (licao !== 'nucleos') expect(REFERENCIAS[licao]['main.go'], licao).toBeTruthy();
    }
  });
});

describe.runIf(goDisponivel())('a CC-SI003 no Go de verdade', () => {
  for (const licao of Object.keys(LICOES_DA_CC_SI003) as LicaoDaCcSi003[]) {
    for (const { qual, pasta } of programas(licao)) {
      if (qual === 'referência' && !REFERENCIAS[licao]['main.go']) continue;
      it(`${licao}: ${qual}`, () => {
        for (const r of RODADAS[licao]) {
          const p = r.dados ? { ...pasta, 'dados.go': r.dados } : pasta;
          expect(simular(licao, p, r, qual === 'modelo'), JSON.stringify(r)).toEqual(noGo(licao, p, r, qual === 'modelo'));
        }
      }, 300000);
    }
  }
});
