import { describe, it, expect } from 'vitest';
import { interpretarCpp } from './terminalDoCpp';
import { interpretarC } from './terminalDoC';
import { estadoInicialC, type ContextoDoTerminalC, type EstadoDoC } from './terminalDoC';

/*
 * O que o terminal de C++ ganhou para a CC-SI005: o programa recebe a linha
 * de comando e abre os arquivos da pasta, o -O2 vira o relógio do executável
 * otimizado, e o valgrind --tool=dhat escreve o pico.
 */
const BUSCA = `#include <fstream>
#include <iostream>
#include <string>
int main(int argc, char* argv[]) {
    if (argc < 2) { std::cerr << "uso: conta ARQUIVO\\n"; return 2; }
    std::ifstream f(argv[1]);
    if (!f) { std::cerr << "conta: não consegui abrir " << argv[1] << "\\n"; return 1; }
    std::string linha;
    int n = 0;
    while (std::getline(f, linha)) n++;
    std::cout << argv[0] << " leu " << n << " linhas\\n";
    return 0;
}
`;

function sessao(arquivos: Record<string, string>) {
  let estado: EstadoDoC = estadoInicialC();
  return (linha: string) => {
    const ctx: ContextoDoTerminalC = { arquivos, estado };
    const r = interpretarCpp(linha, ctx);
    estado = r.estado;
    return { ...r, texto: r.terminal.map(l => l.t).join('') };
  };
}

describe('o terminal de C++ da CC-SI005', () => {
  const pasta = { 'conta.cpp': BUSCA, 'nomes.txt': 'Ana\nBia\nCaio\n' };

  it('o programa recebe os argumentos e abre o arquivo da pasta', () => {
    const t = sessao(pasta);
    expect(t('g++ -Wall -g -o conta conta.cpp').codigo).toBe(0);
    const r = t('./conta nomes.txt');
    expect(r.texto).toBe('./conta leu 3 linhas\n');
    expect(r.execucao?.argumentos).toEqual(['nomes.txt']);
    const sem = t('./conta');
    expect(sem.codigo).toBe(2);
    expect(t('./conta faltando.txt').texto).toBe('conta: não consegui abrir faltando.txt\n');
  });

  it('o -O2 compila e marca o executável como otimizado', () => {
    const t = sessao(pasta);
    expect(t('g++ -Wall -g -O2 -o conta conta.cpp').codigo).toBe(0);
    expect(t('./conta nomes.txt').execucao?.otimizado).toBe(true);
    expect(t('g++ -Wall -g -O0 -o conta conta.cpp').codigo).toBe(0);
    expect(t('./conta nomes.txt').execucao?.otimizado).toBeUndefined();
  });

  it('o valgrind --tool=dhat escreve o pico, e a linha do Command leva os argumentos', () => {
    const t = sessao(pasta);
    t('g++ -Wall -g -o conta conta.cpp');
    const r = t('valgrind --tool=dhat ./conta nomes.txt');
    expect(r.texto).toMatch(/DHAT, a dynamic heap analysis tool/);
    expect(r.texto).toMatch(/Command: \.\/conta nomes\.txt\n/);
    expect(r.texto).toMatch(/At t-gmax: [\d,]+ bytes in \d+ blocks/);
    expect(r.texto).toMatch(/\/home\/desbravador\/projeto\/dhat\.out\.\d+/);
    expect(r.execucao?.heap?.ferramenta).toBe('dhat');
    expect(r.execucao?.heap?.picoBytes).toBeGreaterThan(73728);
    expect(r.execucao?.heap?.emUsoNoFim).toBe(0);
  });

  it('o memcheck diz quanto vazou, para a tarefa ler sem analisar o texto', () => {
    const t = sessao({ 'v.cpp': '#include <iostream>\nint main() {\n    int* p = new int[10];\n    p[0] = 1;\n    std::cout << p[0] << "\\n";\n    return 0;\n}\n' });
    t('g++ -Wall -g -o v v.cpp');
    const r = t('valgrind --leak-check=full ./v');
    expect(r.execucao?.heap).toMatchObject({ ferramenta: 'memcheck-full', perdidoDeVez: 40 });
  });

  it('o espaço dentro de um argumento sai com a barra na linha do Command', () => {
    const t = sessao(pasta);
    t('g++ -Wall -g -o conta conta.cpp');
    expect(t("valgrind ./conta 'nomes.txt'").texto).toMatch(/Command: \.\/conta nomes\.txt\n/);
  });

  it('o terminal de C continua recusando o que ele não imita', () => {
    const r = interpretarC('gcc -Wall -g -O2 -o a a.c', { arquivos: { 'a.c': 'int main(void) { return 0; }\n' }, estado: estadoInicialC() });
    expect(r.terminal.map(l => l.t).join('')).toMatch(/\[simulador\].*-O2/);
  });
});
