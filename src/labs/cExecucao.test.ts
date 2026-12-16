import { describe, it, expect } from 'vitest';
import { compilarERodarC } from './cSimulado';
import { PROFUNDIDADE_MAXIMA } from './cExecucao';

/*
  O que as comparações com o gcc de verdade não alcançam, porque elas rodam
  com a saída num cano: o terminal. Lá a saída sai a cada linha, e é por
  isso que o programa que cai com falha de segmentação mostra o que escreveu
  antes de cair — no cano, o mesmo texto morre no buffer.
*/

const um = (fonte: string) => ({ 'main.c': fonte });

describe('o processo no terminal', () => {
  const caindo = um('#include <stdio.h>\nint main(void) {\n    int *p = NULL;\n    printf("antes\\n");\n    *p = 1;\n    return 0;\n}\n');

  it('no terminal, a linha escrita antes da queda aparece; no cano, morre no buffer', () => {
    const tty = compilarERodarC(caindo, ['main.c']).execucao!;
    expect(tty.terminal).toBe('antes\nSegmentation fault (core dumped)\n');
    expect(tty.codigo).toBe(139);
    const cano = compilarERodarC(caindo, ['main.c'], { saidaEhTerminal: false }).execucao!;
    expect(cano.saida).toBe('');
  });

  it('a saída do programa e os erros do Valgrind saem na ordem em que aconteceram', () => {
    const r = compilarERodarC(um('#include <stdio.h>\n#include <stdlib.h>\nint main(void) {\n    int *v = malloc(2 * sizeof(int));\n    printf("um\\n");\n    v[2] = 3;\n    printf("dois\\n");\n    free(v);\n    return 0;\n}\n'), ['main.c'], { valgrind: true, leakCheckFull: true }).execucao!;
    const t = r.terminal;
    expect(t.indexOf('um\n')).toBeLessThan(t.indexOf('Invalid write of size 4'));
    expect(t.indexOf('Invalid write of size 4')).toBeLessThan(t.indexOf('dois\n'));
    expect(t).toContain('All heap blocks were freed -- no leaks are possible');
  });

  it('o laço que não termina para no limite de passos, dizendo que foi o simulador', () => {
    const r = compilarERodarC(um('#include <stdio.h>\nint main(void) {\n    int i = 0;\n    while (i < 10) printf("%d\\n", i);\n    return 0;\n}\n'), ['main.c'], { limiteDePassos: 2000 }).execucao!;
    expect(r.limite).toBe(true);
    expect(r.terminal).toContain('[simulador]');
  });

  it('a recursão infinita cai com falha de segmentação, e a funda dentro do limite não cai', () => {
    const fonte = (n: number) => um(`#include <stdio.h>\nint soma(int n) { return n == 0 ? 0 : n + soma(n - 1); }\nint main(void) {\n    printf("%d\\n", soma(${n}));\n    return 0;\n}\n`);
    expect(compilarERodarC(fonte(PROFUNDIDADE_MAXIMA - 5), ['main.c']).execucao!.saida).toBe(`${((PROFUNDIDADE_MAXIMA - 5) * (PROFUNDIDADE_MAXIMA - 4)) / 2}\n`);
    const inf = compilarERodarC(um('int f(int n) { return f(n + 1) + 1; }\nint main(void) { return f(0); }\n'), ['main.c']).execucao!;
    expect(inf.sinal).toBe('SIGSEGV');
  });

  it('o que o C tem e o simulador não, diz que é limite dele', () => {
    const r = compilarERodarC(um('int main(void) {\n    goto fim;\nfim:\n    return 0;\n}\n'), ['main.c']);
    expect(r.compilacao.ok).toBe(false);
    expect(r.compilacao.texto).toMatch(/^\[simulador\]/);
  });

  it('esquecer o arquivo na linha do gcc é erro do ligador, e não do compilador', () => {
    const pasta = {
      'lista.h': '#ifndef LISTA_H\n#define LISTA_H\nint soma(int a, int b);\n#endif\n',
      'lista.c': '#include "lista.h"\nint soma(int a, int b) { return a + b; }\n',
      'main.c': '#include <stdio.h>\n#include "lista.h"\nint main(void) {\n    printf("%d\\n", soma(2, 3));\n    return 0;\n}\n',
    };
    const sem = compilarERodarC(pasta, ['main.c']);
    expect(sem.compilacao.texto).toContain("undefined reference to `soma'");
    expect(sem.compilacao.texto).toContain('collect2: error: ld returned 1 exit status');
    expect(compilarERodarC(pasta, ['main.c', 'lista.c']).execucao!.saida).toBe('5\n');
  });
});
