/**
 * A porta do bash da CC-IE001: um comando digitado no terminal, um `bash -c`
 * ou um script rodado, sobre um computador.
 *
 * As três formas existem porque as mensagens mudam com elas (`bashExecucao.ts`
 * explica), e porque as travas conferem as três contra o bash de verdade:
 * o `-c` é o jeito de rodar uma linha sem terminal, e o script é o que o
 * requisito 4.3 pede.
 */

import { clonarSistema, type Sistema } from './bashSistema';
import {
  Balde, Entrada, LimiteDePassos, Saiu, Terminal, chamar, executarTexto, novoShell, rodarProtegido,
  type Fds, type Shell, type Trecho,
} from './bashExecucao';

export interface ResultadoDoBash {
  saida: string;
  erro: string;
  codigo: number;
  /** A saída e o erro na ordem em que saíram, para o terminal. */
  trechos: Trecho[];
  sistema: Sistema;
  /** O shell depois do comando: o `cd` e as variáveis valem para a linha seguinte. */
  shell: Shell;
  /** O comando não terminou: laço sem fim, ou muito trabalho para o simulador. */
  interrompido?: boolean;
}

export interface OpcoesDoBash {
  entrada?: string;
  /** A saída vai para um terminal (o `ls` em colunas) ou para um cano (um por linha). */
  terminal?: boolean;
  limiteDePassos?: number;
  /** Os programas que o computador tem além dos do bash: o `docker` da CC-IE002. */
  externos?: Shell['externos'];
}

function rodar(sh: Shell, src: string, op: OpcoesDoBash): ResultadoDoBash {
  const term = new Terminal(op.terminal ?? false);
  const fds = { 0: new Entrada(op.entrada ?? '', op.terminal ?? false), 1: term.saida, 2: term.erro };
  if (op.externos) sh.externos = op.externos;
  if (op.limiteDePassos) sh.passos = { n: 0, max: op.limiteDePassos };
  else sh.passos = { n: 0, max: sh.passos.max };
  let codigo: number;
  let interrompido = false;
  try {
    codigo = sh.modo === 'interativo' ? executarTexto(sh, src, fds) : rodarProtegido(sh, src, fds);
  } catch (e) {
    if (e instanceof Saiu) codigo = e.codigo;
    else if (e instanceof LimiteDePassos) {
      interrompido = true;
      codigo = 130;
      term.erro.escrever('[simulador] o comando não terminou: um laço que não para, ou trabalho demais para o simulador. Ele foi interrompido, como o Ctrl+C faria.\n');
    } else throw e;
  }
  sh.status = codigo;
  return { saida: term.textoDaSaida, erro: term.textoDoErro, codigo, trechos: term.trechos, sistema: sh.sis, shell: sh, interrompido };
}

/** `bash -c 'linha'`, num computador que não é mudado: devolve o computador novo. */
export function bashC(sis: Sistema, cwd: string, linha: string, op: OpcoesDoBash = {}): ResultadoDoBash {
  const sh = novoShell(clonarSistema(sis), cwd, 'c');
  return rodar(sh, linha, op);
}

/** O shell do terminal: guarda o lugar e as variáveis de uma linha para a outra. */
export function novoTerminal(sis: Sistema, cwd: string): Shell {
  return novoShell(clonarSistema(sis), cwd, 'interativo');
}

/** Uma linha digitada no terminal aberto. O shell muda; o sistema dentro dele também. */
export function digitar(sh: Shell, linha: string, op: OpcoesDoBash = {}): ResultadoDoBash {
  sh.sis = clonarSistema(sh.sis);
  const r = rodar(sh, linha, { terminal: true, ...op });
  return r;
}

/**
 * Um programa rodado direto, sem shell em volta: o comando de um contêiner da
 * CC-IE002. O `docker run imagem cat /x` não passa por bash nenhum, e por isso
 * o erro é o do `cat`, sem "bash: line 1:" na frente. O `sh -c` de dentro de
 * uma Debian é o dash, como o `/bin/sh` do cron.
 */
export function executarArgv(
  sis: Sistema, cwd: string, env: Record<string, string>, argv: string[],
  op: { entrada?: string | null; limiteDePassos?: number; externos?: Shell['externos'] } = {},
): ResultadoDoBash {
  const term = new Terminal(false);
  const fds: Fds = { 0: new Entrada(op.entrada ?? '', false), 1: term.saida, 2: term.erro };
  const ehSh = argv[0] === 'sh' || argv[0] === '/bin/sh' || argv[0] === '/usr/bin/sh';
  const sh = ehSh && argv[1] === '-c'
    ? novoShell(sis, cwd, 'c', argv[3] ?? argv[0], argv.slice(4), env)
    : novoShell(sis, cwd, 'c', 'bash', [], env);
  if (ehSh) sh.dash = true;
  /* Sem shell em volta, ninguém define o PWD: o `env` de um contêiner não o mostra. */
  else sh.vars.delete('PWD');
  sh.externos = op.externos;
  sh.passos = { n: 0, max: op.limiteDePassos ?? 200_000 };
  let codigo: number;
  let interrompido = false;
  try {
    codigo = ehSh && argv[1] === '-c' ? rodarProtegido(sh, argv[2] ?? '', fds) : chamar(sh, argv[0], argv.slice(1), fds);
  } catch (e) {
    if (e instanceof Saiu) codigo = e.codigo;
    else if (e instanceof LimiteDePassos) {
      interrompido = true;
      codigo = 130;
      term.erro.escrever('[simulador] o comando não terminou: um laço que não para, ou trabalho demais para o simulador. Ele foi interrompido.\n');
    } else throw e;
  }
  return { saida: term.textoDaSaida, erro: term.textoDoErro, codigo, trechos: term.trechos, sistema: sis, shell: sh, interrompido };
}

export { Balde };
