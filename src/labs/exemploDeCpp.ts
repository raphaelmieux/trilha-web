import { compilarCpp, executarProgramaCpp } from './cppSimulado';

/**
 * O que o quadro ao lado do exemplo de C++ mostra, e como se confere.
 *
 * É o terminal da CC-SI001 com o g++: `g++ -Wall -g -o cantina cantina.cpp`
 * e `./cantina` — ou o `valgrind --leak-check=full ./cantina` nos tópicos de
 * memória. Com erro de compilação, o segundo comando nem aparece.
 *
 * `exemplosDeCpp.test.ts` monta isto do simulador e cobra o texto que a lição
 * mostra; e roda o mesmo programa no g++ e no Valgrind de verdade. O tempo
 * medido é a exceção, e é da máquina: o quadro mostra o do relógio do
 * simulador, e a comparação troca os números por N dos dois lados.
 */

export const ARQUIVO_DO_EXEMPLO_CPP = 'cantina.cpp';
export const PID_DO_EXEMPLO_CPP = 4343;

export function terminalDoExemploCpp(codigo: string, op: { entrada?: string[]; valgrind?: boolean } = {}): string {
  const pasta = { [ARQUIVO_DO_EXEMPLO_CPP]: codigo };
  const linhas = [`$ g++ -Wall -g -o cantina ${ARQUIVO_DO_EXEMPLO_CPP}`];
  const c = compilarCpp(pasta, [ARQUIVO_DO_EXEMPLO_CPP]);
  if (c.texto) linhas.push(c.texto.replace(/\n$/, ''));
  if (!c.ok || !c.programa) return linhas.join('\n');
  const comando = op.valgrind ? 'valgrind --leak-check=full ./cantina' : './cantina';
  linhas.push(`$ ${comando}`);
  const r = executarProgramaCpp(c.programa, {
    entrada: (op.entrada ?? []).map(l => `${l}\n`).join(''),
    saidaEhTerminal: true, valgrind: !!op.valgrind, leakCheckFull: !!op.valgrind,
    comando: './cantina', pid: PID_DO_EXEMPLO_CPP, limiteDePassos: 5_000_000,
  });
  const t = r.terminal.replace(/\n$/, '');
  if (t) linhas.push(t);
  return linhas.join('\n');
}
