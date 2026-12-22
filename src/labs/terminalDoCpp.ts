import { compilarCpp, executarProgramaCpp } from './cppSimulado';
import type { ProgramaCpp } from './cppAnalisador';
import { interpretarNoCompilador, DIRETORIO_C, type AcaoDoC, type Compilador, type ContextoDoTerminalC } from './terminalDoC';

/**
 * O terminal dos laboratórios da CC-SI002: o mesmo Linux da CC-SI001, com o
 * g++ no lugar do gcc.
 *
 * `g++ -Wall -g -o clube main.cpp` deixa o executável na pasta e `./clube`
 * roda o que foi compilado, como lá. O que é do g++ está aqui: o leitor de
 * cada arquivo é o `cc1plus`, e é ele que diz quando um arquivo não existe.
 */

export const GPP: Compilador = {
  nome: 'g++', comandos: ['g++', 'c++'], leitor: 'cc1plus', extensao: '.cpp', linguagem: 'C++',
  compilar: (pasta, arquivos, diretorio) => compilarCpp(pasta, arquivos, { diretorio }),
  executar: (programa, op) => executarProgramaCpp(programa as ProgramaCpp, {
    entrada: op.entrada, saidaEhTerminal: true,
    valgrind: op.valgrind, leakCheckFull: op.completo, limiteDePassos: op.limiteDePassos,
    comando: op.comando, pid: op.pid,
    args: op.args, programa: op.programa, arquivos: op.arquivos, otimizado: op.otimizado, dhat: op.dhat, pasta: DIRETORIO_C,
  }),
  mede: true,
};

export function interpretarCpp(linha: string, ctx: ContextoDoTerminalC): AcaoDoC {
  return interpretarNoCompilador(linha, ctx, GPP);
}
