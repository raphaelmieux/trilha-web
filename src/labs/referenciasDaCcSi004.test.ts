import { describe, it, expect } from 'vitest';
import { cargoBuild } from './rustCompilador';
import { ExecutorRust } from './rustExecucao';
import { rustDisponivel, rodarNoRust, normalizarRust } from './rustDeVerdade';
import {
  MODELO_CARGO, MODELO_POSSE, ENTRADA_POSSE, MODELO_OPTION, ENTRADA_OPTION, MODELO_RESULT, ENTRADA_RESULT,
  MODELO_TRACO, MODELO_VERIFICADOR, MODELO_LISTA, ENTRADA_LISTA, MODELO_PROJETO, MEMBROS_CSV, OUTRO_CSV,
} from './modelosDaCcSi004';
import {
  REF_CARGO, REF_POSSE, REF_OPTION, REF_RESULT, REF_TRACO, MAIN_VARIANTE_TRACO, REF_VERIFICADOR, REF_LISTA, REF_PROJETO,
} from './referenciasDaCcSi004';
import { trocarMain, VARIANTES_DA_CC_SI004 } from './metasDaCcSi004';

/**
 * Cada modelo e cada referência dos laboratórios da CC-SI004, rodados com
 * cada entrada que as tarefas usam, escrevem no simulador o que escrevem no
 * Rust 1.97.0 de verdade: o defeito com que a lição abre é o que o rustc
 * faz, e a saída que a tarefa espera é a que o programa certo escreve.
 */

interface Execucao { nome: string; codigo: string; entrada?: string; args?: string[]; arquivos?: Record<string, string> }

const ARQUIVOS = { 'membros.csv': MEMBROS_CSV, 'outro.csv': OUTRO_CSV };

export const EXECUCOES: Execucao[] = [
  { nome: 'cargo: modelo', codigo: MODELO_CARGO },
  { nome: 'cargo: referência', codigo: REF_CARGO },
  { nome: 'posse: modelo', codigo: MODELO_POSSE, entrada: ENTRADA_POSSE },
  ...[ENTRADA_POSSE, ...VARIANTES_DA_CC_SI004.posse].map((entrada, i) => ({ nome: `posse: referência ${i}`, codigo: REF_POSSE, entrada })),
  { nome: 'option: modelo', codigo: MODELO_OPTION, entrada: ENTRADA_OPTION },
  ...[ENTRADA_OPTION, ...VARIANTES_DA_CC_SI004.option].map((entrada, i) => ({ nome: `option: referência ${i}`, codigo: REF_OPTION, entrada })),
  { nome: 'result: modelo', codigo: MODELO_RESULT, entrada: ENTRADA_RESULT },
  ...[ENTRADA_RESULT, ...VARIANTES_DA_CC_SI004.result].map((entrada, i) => ({ nome: `result: referência ${i}`, codigo: REF_RESULT, entrada })),
  { nome: 'traço: modelo', codigo: MODELO_TRACO },
  { nome: 'traço: referência', codigo: REF_TRACO },
  { nome: 'traço: referência com o main de outro clube', codigo: trocarMain(REF_TRACO, MAIN_VARIANTE_TRACO) },
  { nome: 'verificador: modelo', codigo: MODELO_VERIFICADOR },
  { nome: 'verificador: referência', codigo: REF_VERIFICADOR },
  { nome: 'lista: modelo', codigo: MODELO_LISTA, entrada: ENTRADA_LISTA },
  ...[ENTRADA_LISTA, ...VARIANTES_DA_CC_SI004.lista].map((entrada, i) => ({ nome: `lista: referência ${i}`, codigo: REF_LISTA, entrada })),
  { nome: 'projeto: modelo', codigo: MODELO_PROJETO, args: ['membros.csv'], arquivos: ARQUIVOS },
  ...VARIANTES_DA_CC_SI004.projeto.map((args, i) => ({ nome: `projeto: referência ${i} (${args.join(' ') || 'sem argumentos'})`, codigo: REF_PROJETO, args, arquivos: ARQUIVOS })),
];

function simular(x: Execucao) {
  const pasta = { 'src/main.rs': x.codigo };
  const b = cargoBuild(pasta);
  const r: Record<string, unknown> = { compilacao: b.texto };
  if (!b.ok) return r;
  const e = new ExecutorRust(b.compilacao.programa!, b.compilacao.fontes, { entrada: x.entrada ?? '', args: x.args, arquivos: x.arquivos }).executar();
  return { ...r, saida: e.saida, erro: normalizarRust(e.erro), codigo: e.codigo };
}

describe('os laboratórios da CC-SI004 rodam no simulador', () => {
  it('tem modelo e referência de cada lição', () => {
    for (const l of ['cargo', 'posse', 'option', 'result', 'traço', 'verificador', 'lista', 'projeto']) {
      expect(EXECUCOES.some(x => x.nome.startsWith(`${l}: modelo`))).toBe(true);
      expect(EXECUCOES.some(x => x.nome.startsWith(`${l}: referência`))).toBe(true);
    }
  });
  for (const x of EXECUCOES.filter(x => x.nome.includes('referência'))) {
    it(`${x.nome} compila sem aviso e termina`, () => {
      const r = simular(x);
      expect(r.compilacao).not.toMatch(/^(warning|error)/m);
      expect(r.codigo === 0 || x.nome.startsWith('projeto')).toBe(true);
    });
  }
});

describe.runIf(rustDisponivel())('o Rust de verdade escreve o que o simulador escreve', () => {
  for (const x of EXECUCOES) {
    it(x.nome, () => {
      const real = rodarNoRust({ 'src/main.rs': x.codigo, ...(x.arquivos ?? {}) }, { entrada: x.entrada, args: x.args });
      expect(simular(x)).toEqual(Object.fromEntries(Object.entries(real).filter(([, v]) => v !== undefined)));
    }, 300000);
  }
});
