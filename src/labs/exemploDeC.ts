import { compilarC, executarProgramaC } from './cSimulado';

/**
 * O que o quadro ao lado do exemplo de C mostra, e como se confere.
 *
 * É o terminal dos dois comandos, um depois do outro: `gcc -Wall -g -o
 * cantina cantina.c` e `./cantina` — ou o `valgrind --leak-check=full
 * ./cantina`, quando o tópico é de memória. Com erro de compilação, o segundo
 * comando nem aparece: sem executável, não há o que rodar, e é a lição da
 * vereda inteira.
 *
 * O terminal é o de verdade, com a saída indo para a tela: ela sai linha a
 * linha, e o programa que cai depois de um `printf` com `\n` mostra o que
 * escreveu antes. É assim que a pessoa vê no laboratório.
 *
 * `exemplosDeC.test.ts` monta isto do simulador e cobra o texto que a lição
 * mostra; e roda o mesmo programa no gcc e no Valgrind de verdade, cobrando
 * a mesma compilação, a mesma saída e o mesmo relatório de memória. A saída
 * de lá vai por cano, e a comparação é feita assim dos dois lados.
 */

export const ARQUIVO_DO_EXEMPLO = 'cantina.c';
export const PID_DO_EXEMPLO = 4242;

export function terminalDoExemploC(codigo: string, op: { entrada?: string[]; valgrind?: boolean } = {}): string {
  const pasta = { [ARQUIVO_DO_EXEMPLO]: codigo };
  const linhas = [`$ gcc -Wall -g -o cantina ${ARQUIVO_DO_EXEMPLO}`];
  const c = compilarC(pasta, [ARQUIVO_DO_EXEMPLO]);
  if (c.texto) linhas.push(c.texto.replace(/\n$/, ''));
  if (!c.ok || !c.programa) return linhas.join('\n');
  const comando = op.valgrind ? 'valgrind --leak-check=full ./cantina' : './cantina';
  linhas.push(`$ ${comando}`);
  const r = executarProgramaC(c.programa, {
    entrada: (op.entrada ?? []).map(l => `${l}\n`).join(''),
    saidaEhTerminal: true, entradaEhTerminal: true,
    valgrind: !!op.valgrind, leakCheckFull: !!op.valgrind, comando: './cantina', pid: PID_DO_EXEMPLO,
  });
  const t = r.terminal.replace(/\n$/, '');
  if (t) linhas.push(t);
  return linhas.join('\n');
}
