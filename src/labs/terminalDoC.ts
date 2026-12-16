import { compilarC, executarProgramaC, type PastaC } from './cSimulado';
import { ForaDoSimulador } from './cLexico';
import type { ProgramaC } from './cExecucao';
import { palavras } from './terminalDoJava';

/**
 * O terminal dos laboratórios da CC-SI001.
 *
 * É um Linux em `C.UTF-8` com o gcc e o Valgrind: `gcc -Wall -g -o clube
 * clube.c` compila e deixa o executável na pasta, e `./clube` roda **o que
 * foi compilado** — mudar o código e rodar sem compilar roda a versão de
 * antes, como o `.class` velho da CC-BE003. Com erro, nenhum executável sai,
 * e o que estava lá continua sendo o de antes.
 *
 * O compilador é sempre o `gcc -Wall -g`: é o que as lições ensinam e o que o
 * simulador imita. O `-Wall` liga os avisos que pegam metade dos erros de C,
 * e o `-g` grava as linhas que o Valgrind cita. Uma linha sem os dois é
 * recusada com `[simulador]`, e não compilada calada com avisos que o gcc de
 * verdade não daria.
 *
 * As mensagens do bash e do gcc ficam em inglês, como num terminal em
 * `C.UTF-8`: é a língua das mensagens do gcc que o simulador imita, e um bash
 * em português ao lado delas seria outra máquina.
 *
 * O terminal não guarda nada: recebe a pasta e o estado — os executáveis — e
 * devolve o que escreveria e o estado novo.
 */

export const PASTA_DO_TERMINAL_C = 'projeto';
export const DIRETORIO_C = '/home/desbravador/projeto';

export interface ExecutavelC {
  programa: ProgramaC;
  /** As fontes de quando foi compilado: é a versão que ele roda. */
  fontes: string;
}

export interface EstadoDoC {
  executaveis: Record<string, ExecutavelC>;
  /** O pid do próximo processo: o Valgrind o escreve em toda linha. */
  pid: number;
}

export const estadoInicialC = (): EstadoDoC => ({ executaveis: {}, pid: 31407 });

/** O que um comando fez, para as tarefas lerem. */
export interface ExecucaoDoC {
  comando: 'gcc' | 'rodar' | 'valgrind';
  argumentos: string[];
  /** As fontes da pasta na hora do comando. */
  fontes: string;
  /** No `./` e no `valgrind`: as fontes de quando o executável foi compilado. */
  rodou?: string;
  /** No gcc: compilou e saiu executável. */
  compilou: boolean;
  /** No gcc: quantos avisos. */
  avisos: number;
  /** O que o comando escreveu no terminal. */
  saida: string;
  /** A saída do programa sozinha, sem o Valgrind e sem a linha do bash. */
  saidaDoPrograma: string;
  codigo: number;
  sinal?: string;
  /** No valgrind: com `--leak-check=full`. */
  completo?: boolean;
}

export interface LinhaDoTerminalC { k: 'out' | 'err'; t: string }

export interface AcaoDoC {
  terminal: LinhaDoTerminalC[];
  codigo: number;
  estado: EstadoDoC;
  limpar?: boolean;
  execucao?: ExecucaoDoC;
}

export interface ContextoDoTerminalC {
  arquivos: PastaC;
  estado: EstadoDoC;
  /** O que o programa lê do teclado. */
  entrada?: string;
  limiteDePassos?: number;
}

/** As fontes como um texto só: duas execuções com o mesmo texto são o mesmo programa. */
export function fontesDoC(pasta: PastaC): string {
  return Object.keys(pasta).filter(k => /\.[ch]$/.test(k)).sort().map(k => `${k}\n${pasta[k]}`).join('\n\u0000');
}

const AJUDA = [
  'Comandos deste terminal:',
  '  gcc -Wall -g -o clube clube.c   compila (ponha todos os .c do programa)',
  '  ./clube                         roda o que foi compilado',
  '  valgrind --leak-check=full ./clube',
  '                                  roda vigiando a memória',
  '  ls, cat, pwd, clear',
  '',
].join('\n');

const so = (estado: EstadoDoC, t: string, codigo = 0, k: 'out' | 'err' = 'out', execucao?: ExecucaoDoC): AcaoDoC =>
  ({ terminal: t ? [{ k, t }] : [], codigo, estado, ...(execucao ? { execucao } : {}) });

export function interpretarC(linha: string, ctx: ContextoDoTerminalC): AcaoDoC {
  const partes = palavras(linha.trim());
  const [cmd, ...args] = partes;
  const estado = ctx.estado;
  if (!cmd) return so(estado, '');
  if (cmd === 'clear') return { terminal: [], codigo: 0, estado, limpar: true };
  if (cmd === 'help' || cmd === 'ajuda') return so(estado, AJUDA);
  if (cmd === 'pwd') return so(estado, `${DIRETORIO_C}\n`);
  if (cmd === 'ls') {
    const nomes = [...Object.keys(ctx.arquivos), ...Object.keys(estado.executaveis)].sort((a, b) => a.localeCompare(b));
    return so(estado, nomes.length ? `${nomes.join('  ')}\n` : '');
  }
  if (cmd === 'cat') {
    const nome = (args[0] ?? '').replace(/^\.\//, '');
    if (!nome) return so(estado, '', 0);
    if (nome in estado.executaveis) return so(estado, `[simulador] ${nome} é um executável: instruções de máquina, e não texto. O cat de verdade encheria a tela de símbolos.\n`, 1, 'err');
    const texto = ctx.arquivos[nome];
    if (texto !== undefined) return so(estado, texto.endsWith('\n') || !texto ? texto : `${texto}\n`);
    return so(estado, `cat: ${nome}: No such file or directory\n`, 1, 'err');
  }
  if (cmd === 'gcc' || cmd === 'cc') return gcc(args, ctx);
  if (cmd === 'valgrind') return valgrind(args, ctx);
  if (cmd.startsWith('./')) return rodar(cmd, args, ctx, false, false);
  if (cmd in estado.executaveis || cmd === 'a.out') {
    return so(estado, `${cmd}: command not found\n[simulador] Para rodar um programa da pasta escreva ./${cmd}: sem o ./ o bash procura ${cmd} entre os programas instalados no sistema, e não aqui.\n`, 127, 'err');
  }
  return so(estado, `${cmd}: command not found\n`, 127, 'err');
}

function gcc(args: string[], ctx: ContextoDoTerminalC): AcaoDoC {
  const { estado } = ctx;
  let saidaNome = 'a.out';
  let wall = false;
  let g = false;
  const arquivos: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-o') {
      if (i + 1 >= args.length) return so(estado, "gcc: error: missing filename after '-o'\ngcc: fatal error: no input files\ncompilation terminated.\n", 1, 'err');
      saidaNome = args[++i];
    } else if (a === '-Wall') wall = true;
    else if (a === '-g') g = true;
    else if (a.startsWith('-')) {
      return so(estado, `[simulador] Este terminal só entende gcc -Wall -g -o nome arquivos.c. A opção ${a} existe no gcc de verdade, mas o simulador não a imita.\n`, 1, 'err');
    } else arquivos.push(a);
  }
  if (!arquivos.length) return so(estado, 'gcc: fatal error: no input files\ncompilation terminated.\n', 1, 'err');
  if (!wall || !g) {
    const falta = [!wall && '-Wall', !g && '-g'].filter(Boolean).join(' e ');
    return so(estado, `[simulador] Escreva ${falta} na linha do gcc. Este terminal compila sempre como gcc -Wall -g: o -Wall liga os avisos que pegam metade dos erros de C, e o -g grava as linhas que o Valgrind cita.\n`, 1, 'err');
  }
  const cabecalho = arquivos.find(a => a.endsWith('.h'));
  if (cabecalho) {
    return so(estado, `[simulador] O ${cabecalho} não vai na linha do gcc: quem o lê é o #include dos .c que o usam. Ponha só os arquivos .c.\n`, 1, 'err');
  }
  const faltam = arquivos.filter(a => !(a in ctx.arquivos));
  if (faltam.length) {
    const t = faltam.map(a => `gcc: error: ${a}: No such file or directory\n`).join('') + (faltam.length === arquivos.length ? 'gcc: fatal error: no input files\ncompilation terminated.\n' : '');
    return so(estado, t, 1, 'err');
  }
  const naoC = arquivos.find(a => !a.endsWith('.c'));
  if (naoC) return so(estado, `[simulador] O ${naoC} não é um arquivo .c: este terminal compila só código C.\n`, 1, 'err');
  const fontes = fontesDoC(ctx.arquivos);
  let texto: string;
  let ok = false;
  let avisos = 0;
  let programa: ProgramaC | undefined;
  try {
    const c = compilarC(ctx.arquivos, arquivos, { diretorio: DIRETORIO_C });
    texto = c.texto;
    ok = c.ok;
    avisos = c.avisos;
    programa = c.programa;
  } catch (e) {
    if (!(e instanceof ForaDoSimulador)) throw e;
    texto = `[simulador] ${e.message}\n`;
  }
  const execucao: ExecucaoDoC = { comando: 'gcc', argumentos: args, fontes, compilou: ok, avisos, saida: texto, saidaDoPrograma: '', codigo: ok ? 0 : 1 };
  const novo = ok && programa ? { ...estado, executaveis: { ...estado.executaveis, [saidaNome]: { programa, fontes } } } : estado;
  return so(novo, texto, ok ? 0 : 1, 'err', execucao);
}

function valgrind(args: string[], ctx: ContextoDoTerminalC): AcaoDoC {
  let completo = false;
  let i = 0;
  for (; i < args.length && args[i].startsWith('-'); i++) {
    if (args[i] === '--leak-check=full') completo = true;
    else return so(ctx.estado, `[simulador] Este terminal só entende valgrind ./programa e valgrind --leak-check=full ./programa. A opção ${args[i]} existe no Valgrind de verdade, mas o simulador não a imita.\n`, 1, 'err');
  }
  const alvo = args[i];
  if (!alvo) return so(ctx.estado, 'valgrind: no program specified\nvalgrind: Use --help for more information.\n', 1, 'err');
  return rodar(alvo, args.slice(i + 1), ctx, true, completo);
}

function rodar(alvo: string, argumentos: string[], ctx: ContextoDoTerminalC, comValgrind: boolean, completo: boolean): AcaoDoC {
  const { estado } = ctx;
  const nome = alvo.replace(/^\.\//, '');
  const fontes = fontesDoC(ctx.arquivos);
  const exe = estado.executaveis[nome];
  const args = comValgrind ? [...(completo ? ['--leak-check=full'] : []), alvo, ...argumentos] : argumentos;
  if (!exe) {
    if (nome in ctx.arquivos) {
      const t = comValgrind
        ? `valgrind: ${alvo}: Permission denied\n`
        : `bash: ${alvo}: Permission denied\n[simulador] ${nome} é o código-fonte, e não um programa: compile com o gcc e rode o executável que ele gerar.\n`;
      return so(estado, t, 126, 'err');
    }
    const t = comValgrind ? `valgrind: ${alvo}: No such file or directory\n` : `bash: ${alvo}: No such file or directory\n`;
    return so(estado, t, 127, 'err');
  }
  if (!alvo.startsWith('./') && comValgrind) {
    return so(estado, `valgrind: ${alvo}: command not found\n[simulador] Escreva ./${nome}: o Valgrind procura o programa como o bash procura.\n`, 127, 'err');
  }
  const r = executarProgramaC(exe.programa, {
    entrada: ctx.entrada ?? '', saidaEhTerminal: true, entradaEhTerminal: true,
    valgrind: comValgrind, leakCheckFull: completo, limiteDePassos: ctx.limiteDePassos ?? 2_000_000,
    comando: alvo, pid: estado.pid,
  });
  const terminal: LinhaDoTerminalC[] = r.pedacos.map(p => ({ k: p.canal, t: p.texto }));
  if (r.limite) terminal.push({ k: 'err', t: `${r.terminal.endsWith('\n') ? '' : '\n'}[simulador] O programa passou do limite de passos e foi interrompido: deve haver um laço que não termina.\n` });
  if (r.mensagemDoShell) terminal.push({ k: 'err', t: `${r.mensagemDoShell}\n` });
  const execucao: ExecucaoDoC = {
    comando: comValgrind ? 'valgrind' : 'rodar', argumentos: args, fontes, rodou: exe.fontes,
    compilou: true, avisos: 0, saida: r.terminal, saidaDoPrograma: r.saida, codigo: r.codigo,
    ...(r.sinal ? { sinal: r.sinal } : {}), ...(comValgrind ? { completo } : {}),
  };
  return { terminal, codigo: r.codigo, estado: { ...estado, pid: estado.pid + 1 + (comValgrind ? 2 : 0) }, execucao };
}
