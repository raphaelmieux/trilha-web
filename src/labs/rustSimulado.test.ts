import { describe, it, expect } from 'vitest';
import { CASOS_RUST, type CasoRust } from './casosDeRust';
import { cargoBuild } from './rustCompilador';
import { ExecutorRust } from './rustExecucao';
import { rustDisponivel, rodarNoRust, normalizarRust } from './rustDeVerdade';

/**
 * O simulador de Rust escreve o que o Rust 1.97.0 escreve: os erros e os
 * avisos do rustc na ordem dele, o verificador de empréstimos, o rodapé do
 * cargo, a saída e o pânico. Os casos foram tirados do cargo de verdade, e no
 * CI ele é rodado de novo para conferir que eles continuam valendo.
 */

function simular(c: CasoRust) {
  const b = cargoBuild(c.pasta);
  const r: Record<string, unknown> = { compilacao: b.texto };
  if (!b.ok) return r;
  const x = new ExecutorRust(b.compilacao.programa!, b.compilacao.fontes, { entrada: c.entrada }).executar();
  return { ...r, saida: x.saida, erro: normalizarRust(x.erro), codigo: x.codigo };
}

function esperado(c: CasoRust) {
  return Object.fromEntries(Object.entries({ compilacao: c.compilacao, saida: c.saida, erro: c.erro, codigo: c.codigo }).filter(([, v]) => v !== undefined));
}

describe('o simulador de Rust escreve o que o rustc escreve', () => {
  it('tem casos de sintaxe, de tipo, de empréstimo, de aviso e de pânico', () => {
    expect(CASOS_RUST.length).toBeGreaterThan(60);
    const comp = CASOS_RUST.map(c => c.compilacao).join('\n');
    for (const codigo of ['E0382', 'E0499', 'E0502', 'E0505', 'E0597', 'E0308', 'E0599']) expect(comp).toContain(`error[${codigo}]`);
    expect(comp).toContain('warning: unused variable');
    expect(comp).toContain('never used');
    expect(CASOS_RUST.some(c => c.erro?.includes('panicked at'))).toBe(true);
    expect(CASOS_RUST.some(c => c.codigo === 0 && c.saida)).toBe(true);
  });
  for (const c of CASOS_RUST) {
    it(c.nome, () => {
      expect(simular(c)).toEqual(esperado(c));
    });
  }
});

describe.runIf(rustDisponivel())('o Rust de verdade escreve o que os casos dizem', () => {
  for (const c of CASOS_RUST) {
    it(c.nome, () => {
      const r = rodarNoRust(c.pasta, { entrada: c.entrada });
      expect(Object.fromEntries(Object.entries(r).filter(([, v]) => v !== undefined))).toEqual(esperado(c));
    }, 300000);
  }
});
