import { describe, it, expect } from 'vitest';
import { compilarERodarC } from './cSimulado';
import { gccDisponivel, rodarNoGcc, normalizarCompilacao, normalizarValgrind } from './cDeVerdade';
import { CASOS_C } from './casosDeC';

/*
  O simulador de C, conferido duas vezes — pela razão do de Java, do de C# e
  dos outros.

  Cada caso diz o que o gcc 13.3 escreve ao compilar com `-Wall -g`, o que o
  programa escreve rodando com a entrada e a saída por cano, e o que o
  `valgrind --leak-check=full` escreve. O simulador tem de escrever o mesmo —
  e o gcc e o Valgrind de verdade também, rodando os mesmos programas no CI.
  Se discordam, a lição ensina a reconhecer uma mensagem que o computador do
  clube não vai mostrar.
*/

const DIR = '/home/desbravador/projeto';

describe('o simulador de C escreve o que o gcc e o Valgrind escrevem', () => {
  it('tem casos de compilação, de execução e de memória', () => {
    expect(CASOS_C.length).toBeGreaterThanOrEqual(20);
    expect(CASOS_C.some(c => c.codigo === 139)).toBe(true);
    expect(CASOS_C.some(c => c.valgrind?.includes('definitely lost in loss record'))).toBe(true);
    expect(CASOS_C.some(c => c.compilacao.includes('error:'))).toBe(true);
  });

  for (const c of CASOS_C) {
    it(c.nome, () => {
      const base = { entrada: c.entrada ?? '', saidaEhTerminal: false, entradaEhTerminal: false, diretorio: DIR };
      const r = compilarERodarC(c.pasta, c.arquivos, base);
      expect(normalizarCompilacao(r.compilacao.texto, DIR)).toBe(c.compilacao);
      if (c.codigo === undefined) { expect(r.execucao).toBeUndefined(); return; }
      expect(r.execucao!.saida).toBe(c.saida);
      expect(r.execucao!.erro).toBe(c.erro);
      expect(r.execucao!.codigo).toBe(c.codigo);
      if (c.valgrind !== undefined) {
        const v = compilarERodarC(c.pasta, c.arquivos, { ...base, valgrind: true, leakCheckFull: true });
        expect(normalizarValgrind(v.execucao!.erro)).toBe(c.valgrind);
      }
    });
  }
});

describe.runIf(gccDisponivel())('o gcc e o Valgrind de verdade escrevem o que os casos dizem', () => {
  for (const c of CASOS_C) {
    it(c.nome, () => {
      const r = rodarNoGcc(c.pasta, c.arquivos, c.entrada ?? '');
      expect(r.compilacao).toBe(c.compilacao);
      expect(r.saida).toBe(c.saida);
      expect(r.erro).toBe(c.erro);
      expect(r.codigo).toBe(c.codigo);
      if (c.valgrind !== undefined) expect(r.valgrind).toBe(c.valgrind);
    }, 120000);
  }
});
