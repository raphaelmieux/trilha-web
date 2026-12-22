import { describe, it, expect } from 'vitest';
import { compilarERodarCpp } from './cppSimulado';
import { normalizarCompilacao, normalizarValgrind } from './cDeVerdade';
import { gppDisponivel, rodarNoGpp } from './gppDeVerdade';
import { CASOS_CPP } from './casosDeCpp';

/*
  O simulador de C++, conferido duas vezes — pela razão do de C, do de Java e
  dos outros.

  Cada caso diz o que o g++ 13.3 escreve ao compilar com `-Wall -g`, o que o
  programa escreve rodando com a entrada e a saída por cano, e o que o
  `valgrind --leak-check=full` escreve. O simulador tem de escrever o mesmo —
  e o g++ e o Valgrind de verdade também, rodando os mesmos programas no CI.
  Se discordam, a lição ensina a reconhecer uma mensagem que o computador do
  clube não vai mostrar.
*/

const DIR = '/home/desbravador/projeto';

describe('o simulador de C++ escreve o que o g++ e o Valgrind escrevem', () => {
  it('tem casos de compilação, de execução, de exceção e de memória', () => {
    expect(CASOS_CPP.length).toBeGreaterThanOrEqual(30);
    expect(CASOS_CPP.some(c => c.codigo === 134)).toBe(true);
    expect(CASOS_CPP.some(c => c.valgrind?.includes('definitely lost in loss record'))).toBe(true);
    expect(CASOS_CPP.some(c => c.valgrind?.includes('possibly lost in loss record'))).toBe(true);
    expect(CASOS_CPP.some(c => c.compilacao.includes('error:'))).toBe(true);
    expect(CASOS_CPP.some(c => c.compilacao.includes('In instantiation of'))).toBe(true);
  });

  for (const c of CASOS_CPP) {
    it(c.nome, () => {
      const base = { entrada: c.entrada ?? '', saidaEhTerminal: false, entradaEhTerminal: false, diretorio: DIR };
      const r = compilarERodarCpp(c.pasta, c.arquivos, base);
      expect(normalizarCompilacao(r.compilacao.texto, DIR)).toBe(c.compilacao);
      if (c.codigo === undefined) { expect(r.execucao).toBeUndefined(); return; }
      expect(r.execucao!.saida).toBe(c.saida);
      expect(r.execucao!.erro).toBe(c.erro);
      expect(r.execucao!.codigo).toBe(c.codigo);
      if (c.valgrind !== undefined) {
        const v = compilarERodarCpp(c.pasta, c.arquivos, { ...base, valgrind: true, leakCheckFull: true });
        expect(normalizarValgrind(v.execucao!.erro)).toBe(c.valgrind);
      }
    });
  }
});

describe.runIf(gppDisponivel())('o g++ e o Valgrind de verdade escrevem o que os casos dizem', () => {
  for (const c of CASOS_CPP) {
    it(c.nome, () => {
      const r = rodarNoGpp(c.pasta, c.arquivos, c.entrada ?? '');
      expect(r.compilacao).toBe(c.compilacao);
      expect(r.saida).toBe(c.saida);
      expect(r.erro).toBe(c.erro);
      expect(r.codigo).toBe(c.codigo);
      if (c.valgrind !== undefined) expect(r.valgrind).toBe(c.valgrind);
    }, 180000);
  }
});

describe('o que o simulador de C++ não imita, ele diz', () => {
  it('a conta de 64 bits que passaria de 2^53 para, em vez de perder os bits de baixo', () => {
    const fonte = '#include <iostream>\n#include <string>\nunsigned long dispersao(const std::string& s) {\n    unsigned long h = 5381;\n    for (unsigned char c : s) h = h * 33 ^ c;\n    return h;\n}\nint main() {\n    std::cout << dispersao("Tiago Castro Moura") % 1024 << "\\n";\n    return 0;\n}\n';
    const r = compilarERodarCpp({ 'main.cpp': fonte }, ['main.cpp'], { entrada: '', saidaEhTerminal: false, diretorio: DIR });
    expect(r.execucao!.saida).toBe('');
    expect(r.execucao!.erro).toMatch(/^\[simulador\] .*2\^53.*std::uint32_t/);
    expect(r.execucao!.codigo).toBe(1);
  });
});
