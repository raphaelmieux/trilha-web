import { describe, it, expect } from 'vitest';
import { CASOS_GO } from './casosDeGo';
import { compilarGo, executarGo } from './goSimulado';
import { goDisponivel, rodarNoGo, normalizarGo } from './goDeVerdade';

/**
 * O simulador de Go escreve o que o Go 1.24.7 escreve: a mensagem do
 * compilador, a saída, o pânico com a pilha, o impasse e o relatório do
 * detector de corrida. Os casos foram tirados do Go de verdade, e no CI ele
 * é rodado de novo para conferir que eles continuam valendo.
 */

function simular(c: (typeof CASOS_GO)[number]) {
  const comp = compilarGo(c.pasta);
  const r: Record<string, unknown> = { compilacao: normalizarGo(comp.texto) };
  if (!comp.ok) return r;
  const x = executarGo(comp.programa!, { args: c.args, entrada: c.entrada, corrida: c.corrida, arquivos: c.pasta });
  return { ...r, saida: x.saida, erro: normalizarGo(x.erro), codigo: x.codigo };
}

function esperado(c: (typeof CASOS_GO)[number]) {
  return Object.fromEntries(Object.entries({ compilacao: c.compilacao, saida: c.saida, erro: c.erro, codigo: c.codigo }).filter(([, v]) => v !== undefined));
}

describe('o simulador de Go escreve o que o Go escreve', () => {
  it('tem casos de compilação, de execução, de pânico, de impasse e de corrida', () => {
    expect(CASOS_GO.length).toBeGreaterThan(40);
    expect(CASOS_GO.some(c => c.compilacao.includes('syntax error'))).toBe(true);
    expect(CASOS_GO.some(c => c.compilacao.includes('declared and not used'))).toBe(true);
    expect(CASOS_GO.some(c => c.erro?.includes('deadlock'))).toBe(true);
    expect(CASOS_GO.some(c => c.erro?.includes('WARNING: DATA RACE'))).toBe(true);
    expect(CASOS_GO.some(c => c.erro?.startsWith('panic:'))).toBe(true);
  });
  for (const c of CASOS_GO) {
    it(c.nome, () => {
      expect(simular(c)).toEqual(esperado(c));
    });
  }
});

/**
 * O detector de corrida de verdade escolhe qual dos dois acessos relata
 * primeiro conforme a ordem em que as rotinas rodaram, que muda de uma
 * execução para outra. Para os casos de corrida, a conferência contra o Go
 * olha o que não muda: quantos avisos, em que linhas, e o código de saída.
 */
function resumoDaCorrida(erro = '') {
  return {
    avisos: erro.split('WARNING: DATA RACE').length - 1,
    linhas: [...new Set(erro.match(/main\.go:\d+/g) ?? [])].sort(),
    total: erro.match(/Found \d+ data race/)?.[0] ?? null,
  };
}

describe.runIf(goDisponivel())('o Go de verdade escreve o que os casos dizem', () => {
  for (const c of CASOS_GO) {
    it(c.nome, () => {
      const r = rodarNoGo(c.pasta, c);
      for (const t of c.talvez ?? []) if (r.saida) r.saida = r.saida.replace(t, '');
      const obtido = Object.fromEntries(Object.entries(r).filter(([, v]) => v !== undefined));
      if (c.corrida) {
        expect({ ...obtido, erro: resumoDaCorrida(r.erro) }).toEqual({ ...esperado(c), erro: resumoDaCorrida(c.erro) });
        return;
      }
      expect(obtido).toEqual(esperado(c));
    }, 300000);
  }
});
