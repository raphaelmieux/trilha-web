import { describe, it, expect } from 'vitest';
import { compilarCpp, executarProgramaCpp } from './cppSimulado';
import { normalizarValgrind } from './cDeVerdade';
import { gppDisponivel, rodarComandosNoGpp } from './gppDeVerdade';
import { BUSCA_EM_CPP } from './buscaEmCpp';
import { argumentoNaLinhaDoValgrind } from './linhaDoValgrind';
import { fichasDoCampori, csvDasFichas, nomesParaBuscar } from './fichasDoCampori';

/*
 * O heap e o relógio do simulador de C++ para a CC-SI005, conferidos contra
 * o g++ 13.3 e o Valgrind 3.22 de verdade com o programa da vereda: a busca
 * nas fichas do campori, com argumentos e arquivos. O memcheck se compara
 * linha a linha, e o DHAT nas três linhas que ele mede. O que muda de uma
 * execução para outra sai dos dois lados: o pid, os endereços, os
 * microssegundos e as leituras e escritas, que o simulador não conta.
 */
const fichas = fichasDoCampori(1500);
const PASTA = { 'busca.cpp': BUSCA_EM_CPP, 'fichas.csv': csvDasFichas(fichas), 'nomes.txt': nomesParaBuscar(fichas, 600) };

interface Caso { nome: string; args: string[]; ferramenta: 'memcheck' | 'dhat' }
const CASOS: Caso[] = [
  { nome: 'a busca por um nome, no memcheck', args: ['--arquivo', 'fichas.csv', '--nome', fichas[7].nome], ferramenta: 'memcheck' },
  { nome: 'as consultas de um arquivo, no memcheck', args: ['--arquivo', 'fichas.csv', '--consultas', 'nomes.txt'], ferramenta: 'memcheck' },
  { nome: 'o arquivo que não existe', args: ['--arquivo', 'nao.csv'], ferramenta: 'memcheck' },
  { nome: 'sem argumento nenhum', args: [], ferramenta: 'memcheck' },
  { nome: 'as consultas de um arquivo, no DHAT', args: ['--arquivo', 'fichas.csv', '--consultas', 'nomes.txt'], ferramenta: 'dhat' },
];

const comando = (c: Caso) => `${c.ferramenta === 'dhat' ? 'valgrind --tool=dhat --dhat-out-file=/dev/null' : 'valgrind --leak-check=full'} ./busca ${c.args.map(a => `'${a}'`).join(' ')}`;

function normalizar(t: string, dhat: boolean): string {
  let r = normalizarValgrind(t).replace(/\d+ µs/g, 'N µs');
  if (dhat) r = r.split('\n').filter(l => /Total:|At t-gmax|At t-end|^\S+ fichas|nomes encontrados|nenhuma ficha/.test(l)).join('\n');
  return r;
}

function noSimulador(c: Caso): { saida: string; erro: string; codigo: number } {
  const comp = compilarCpp({ 'busca.cpp': BUSCA_EM_CPP }, ['busca.cpp'], {});
  const r = executarProgramaCpp(comp.programa!, {
    args: c.args, programa: './busca', arquivos: PASTA, saidaEhTerminal: false,
    valgrind: c.ferramenta === 'memcheck', leakCheckFull: true, dhat: c.ferramenta === 'dhat',
    comando: ['./busca', ...c.args].map(argumentoNaLinhaDoValgrind).join(' '), limiteDePassos: 5e8,
  });
  return { saida: r.saida, erro: r.erro, codigo: r.codigo };
}

describe('a busca do campori no simulador de C++', () => {
  it('compila sem aviso', () => {
    expect(compilarCpp({ 'busca.cpp': BUSCA_EM_CPP }, ['busca.cpp'], {}).texto).toBe('');
  });

  it('o relógio põe as duas metades na ordem de grandeza do g++ -O0 e do -O2', () => {
    const comp = compilarCpp({ 'busca.cpp': BUSCA_EM_CPP }, ['busca.cpp'], {});
    const tempos = (otimizado: boolean) => {
      const r = executarProgramaCpp(comp.programa!, { args: ['--arquivo', 'fichas.csv', '--consultas', 'nomes.txt'], programa: './busca', arquivos: PASTA, otimizado, limiteDePassos: 5e8 });
      return [...r.saida.matchAll(/(\d+) µs/g)].map(m => Number(m[1]));
    };
    const [carga0, busca0] = tempos(false);
    const [carga2, busca2] = tempos(true);
    // medidos com as 1500 fichas: no g++ -O0 a carga leva cerca de 1600 µs e
    // as 600 consultas cerca de 200; no -O2, cerca de 550 e 70
    expect(carga0).toBeGreaterThan(800); expect(carga0).toBeLessThan(3200);
    expect(busca0).toBeGreaterThan(80); expect(busca0).toBeLessThan(450);
    expect(carga2).toBeLessThan(carga0 / 1.8);
    expect(busca2).toBeLessThan(busca0 / 1.8);
  });
});

describe.runIf(gppDisponivel())('a busca do campori escreve o que o g++ e o Valgrind de verdade escrevem', () => {
  const real = rodarComandosNoGpp(PASTA, 'busca.cpp', 'busca', CASOS.map(comando));
  CASOS.forEach((c, i) => {
    it(c.nome, () => {
      const r = real.resultados[i];
      const s = noSimulador(c);
      const dhat = c.ferramenta === 'dhat';
      expect(s.codigo).toBe(r.codigo);
      expect(normalizar(s.saida, false)).toBe(normalizar(r.saida, false));
      expect(normalizar(s.erro, dhat)).toBe(normalizar(r.erro, dhat));
    }, 300000);
  });
});
