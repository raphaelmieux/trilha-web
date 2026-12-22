import { compilarC, executarProgramaC, type PastaC } from './cSimulado';
import { ForaDoSimulador } from './cLexico';
import { argumentoNaLinhaDoValgrind } from './linhaDoValgrind';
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
 *
 * ── Um terminal, dois compiladores ───────────────────────────────────────
 * A CC-SI002 abre o mesmo Linux com o g++ (`terminalDoCpp.ts`). O que muda
 * entre os dois é o `Compilador`: o nome do comando, a extensão das fontes e
 * quem compila e roda. O resto — o executável velho, o ./ esquecido, o
 * Valgrind — é o mesmo bash, e escrito duas vezes divergiria no primeiro
 * ajuste.
 */

/** O que o terminal precisa saber de um compilador. */
export interface Compilador {
  /** O nome que o driver escreve nas mensagens: gcc, g++. */
  nome: string;
  /** Os comandos que o chamam. */
  comandos: string[];
  /** O programa que lê cada arquivo: cc1, cc1plus. */
  leitor: string;
  /** A extensão das fontes que vão na linha do comando. */
  extensao: string;
  /** A linguagem, para o recado de arquivo errado. */
  linguagem: string;
  compilar(pasta: PastaC, arquivos: string[], diretorio: string): { texto: string; ok: boolean; avisos: number; programa?: unknown };
  executar(programa: unknown, op: OpcoesDoRodar): ResultadoDoRodar;
  /** Entende `-O2` e o `--tool=dhat`: o g++ da CC-SI005 mede o executável otimizado e o pico de memória. */
  mede?: boolean;
}

export interface OpcoesDoRodar {
  entrada: string;
  valgrind: boolean;
  completo: boolean;
  limiteDePassos: number;
  /** A linha inteira, como o Valgrind a escreve em "Command:". */
  comando: string;
  pid: number;
  /** O que vem depois do nome do programa: é o argv. */
  args: string[];
  /** O nome com que o programa foi chamado: é o argv[0]. */
  programa: string;
  /** A pasta, que o programa abre com o ifstream. */
  arquivos: PastaC;
  otimizado: boolean;
  dhat: boolean;
}

export interface ResultadoDoRodar {
  heap?: Omit<HeapDaExecucaoC, 'ferramenta'>;
  pedacos: { canal: 'out' | 'err'; texto: string }[];
  terminal: string;
  saida: string;
  codigo: number;
  sinal?: string;
  limite?: boolean;
  mensagemDoShell?: string;
}

export const GCC: Compilador = {
  nome: 'gcc', comandos: ['gcc', 'cc'], leitor: 'cc1', extensao: '.c', linguagem: 'C',
  compilar: (pasta, arquivos, diretorio) => compilarC(pasta, arquivos, { diretorio }),
  executar: (programa, op) => executarProgramaC(programa as Parameters<typeof executarProgramaC>[0], {
    entrada: op.entrada, saidaEhTerminal: true, entradaEhTerminal: true,
    valgrind: op.valgrind, leakCheckFull: op.completo, limiteDePassos: op.limiteDePassos,
    comando: op.comando, pid: op.pid,
  }),
};

export const PASTA_DO_TERMINAL_C = 'projeto';
export const DIRETORIO_C = '/home/desbravador/projeto';

export interface ExecutavelC {
  programa: unknown;
  /** Compilado com `-O2`. */
  otimizado?: boolean;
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
  /** O compilador vem como 'gcc' nas duas veredas: é o passo de compilar. */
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
  /** No valgrind e no `./`: o que o heap viu. */
  heap?: HeapDaExecucaoC;
  /** O executável rodado foi compilado com `-O2`. */
  otimizado?: boolean;
  /** O programa passou do teto de passos e foi interrompido. */
  limite?: boolean;
}

export interface HeapDaExecucaoC {
  ferramenta: 'nenhuma' | 'memcheck' | 'memcheck-full' | 'dhat';
  pedidos: number;
  devolvidos: number;
  bytes: number;
  emUsoNoFim: number;
  perdidoDeVez: number;
  picoBytes: number;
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
  return Object.keys(pasta).filter(k => /\.(c|h|cpp|hpp)$/.test(k)).sort().map(k => `${k}\n${pasta[k]}`).join('\n\u0000');
}

const ajuda = (c: Compilador) => [
  'Comandos deste terminal:',
  `  ${`${c.nome} -Wall -g -o clube clube${c.extensao}`.padEnd(32)}compila (ponha todos os ${c.extensao} do programa)`,
  '  ./clube                         roda o que foi compilado',
  '  valgrind --leak-check=full ./clube',
  '                                  roda vigiando a memória',
  '  ls, cat, pwd, clear',
  '',
].join('\n');

const so = (estado: EstadoDoC, t: string, codigo = 0, k: 'out' | 'err' = 'out', execucao?: ExecucaoDoC): AcaoDoC =>
  ({ terminal: t ? [{ k, t }] : [], codigo, estado, ...(execucao ? { execucao } : {}) });

export function interpretarC(linha: string, ctx: ContextoDoTerminalC): AcaoDoC {
  return interpretarNoCompilador(linha, ctx, GCC);
}

export function interpretarNoCompilador(linha: string, ctx: ContextoDoTerminalC, comp: Compilador): AcaoDoC {
  const partes = palavras(linha.trim());
  const [cmd, ...args] = partes;
  const estado = ctx.estado;
  if (!cmd) return so(estado, '');
  if (cmd === 'clear') return { terminal: [], codigo: 0, estado, limpar: true };
  if (cmd === 'help' || cmd === 'ajuda') return so(estado, ajuda(comp));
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
  if (comp.comandos.includes(cmd)) return compilar(args, ctx, comp);
  if (GCC_E_GPP.includes(cmd)) {
    return so(estado, `[simulador] Este terminal tem o ${comp.nome}: a lição é em ${comp.linguagem}, e o código se compila com ${comp.nome} -Wall -g.\n`, 1, 'err');
  }
  if (cmd === 'valgrind') return valgrind(args, ctx, comp);
  if (cmd.startsWith('./')) return rodar(cmd, args, ctx, false, false, comp);
  if (cmd in estado.executaveis || cmd === 'a.out') {
    return so(estado, `${cmd}: command not found\n[simulador] Para rodar um programa da pasta escreva ./${cmd}: sem o ./ o bash procura ${cmd} entre os programas instalados no sistema, e não aqui.\n`, 127, 'err');
  }
  return so(estado, `${cmd}: command not found\n`, 127, 'err');
}

const GCC_E_GPP = ['gcc', 'cc', 'g++', 'c++', 'clang', 'clang++'];

function compilar(args: string[], ctx: ContextoDoTerminalC, comp: Compilador): AcaoDoC {
  const { estado } = ctx;
  const n = comp.nome;
  let saidaNome = 'a.out';
  let wall = false;
  let g = false;
  let otimizado = false;
  const arquivos: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-o') {
      if (i + 1 >= args.length) return so(estado, `${n}: error: missing filename after ‘-o’\n`, 1, 'err');
      saidaNome = args[++i];
    } else if (a === '-Wall') wall = true;
    else if (a === '-g') g = true;
    else if (comp.mede && (a === '-O2' || a === '-O0')) otimizado = a === '-O2';
    else if (a.startsWith('-')) {
      return so(estado, `[simulador] Este terminal só entende ${n} -Wall -g -o nome arquivos${comp.extensao}. A opção ${a} existe no ${n} de verdade, mas o simulador não a imita.\n`, 1, 'err');
    } else arquivos.push(a);
  }
  if (!arquivos.length) return so(estado, `${n}: fatal error: no input files\ncompilation terminated.\n`, 1, 'err');
  if (!wall || !g) {
    const falta = [!wall && '-Wall', !g && '-g'].filter(Boolean).join(' e ');
    return so(estado, `[simulador] Escreva ${falta} na linha do ${n}. Este terminal compila sempre como ${n} -Wall -g: o -Wall liga os avisos que pegam metade dos erros, e o -g grava as linhas que o Valgrind cita.\n`, 1, 'err');
  }
  /* O leitor para no primeiro arquivo que não existe, como o cc1 e o cc1plus de verdade. */
  const falta = arquivos.find(a => !(a in ctx.arquivos));
  if (falta) return so(estado, `${comp.leitor}: fatal error: ${falta}: No such file or directory\ncompilation terminated.\n`, 1, 'err');
  const cabecalho = arquivos.find(a => /\.(h|hpp)$/.test(a));
  if (cabecalho) {
    return so(estado, `[simulador] O ${cabecalho} não vai na linha do ${n}: quem o lê é o #include dos ${comp.extensao} que o usam. Ponha só os arquivos ${comp.extensao}.\n`, 1, 'err');
  }
  const outro = arquivos.find(a => !a.endsWith(comp.extensao));
  if (outro) return so(estado, `[simulador] O ${outro} não é um arquivo ${comp.extensao}: este terminal compila só código ${comp.linguagem}.\n`, 1, 'err');
  const fontes = fontesDoC(ctx.arquivos);
  let texto: string;
  let ok = false;
  let avisos = 0;
  let programa: unknown;
  try {
    const c = comp.compilar(ctx.arquivos, arquivos, DIRETORIO_C);
    texto = c.texto;
    ok = c.ok;
    avisos = c.avisos;
    programa = c.programa;
  } catch (e) {
    if (!(e instanceof ForaDoSimulador)) throw e;
    texto = `[simulador] ${e.message}\n`;
  }
  const execucao: ExecucaoDoC = { comando: 'gcc', argumentos: args, fontes, compilou: ok, avisos, saida: texto, saidaDoPrograma: '', codigo: ok ? 0 : 1 };
  const novo = ok && programa ? { ...estado, executaveis: { ...estado.executaveis, [saidaNome]: { programa, fontes, ...(otimizado ? { otimizado } : {}) } } } : estado;
  return so(novo, texto, ok ? 0 : 1, 'err', execucao);
}

function valgrind(args: string[], ctx: ContextoDoTerminalC, comp: Compilador): AcaoDoC {
  let completo = false;
  let dhat = false;
  let i = 0;
  for (; i < args.length && args[i].startsWith('-'); i++) {
    if (args[i] === '--leak-check=full') completo = true;
    else if (comp.mede && args[i] === '--tool=dhat') dhat = true;
    else if (comp.mede && args[i] === '--tool=memcheck') { /* o padrão */ }
    else return so(ctx.estado, `[simulador] Este terminal só entende valgrind ./programa e valgrind --leak-check=full ./programa. A opção ${args[i]} existe no Valgrind de verdade, mas o simulador não a imita.\n`, 1, 'err');
  }
  const alvo = args[i];
  if (!alvo) return so(ctx.estado, 'valgrind: no program specified\nvalgrind: Use --help for more information.\n', 1, 'err');
  return rodar(alvo, args.slice(i + 1), ctx, true, completo, comp, dhat);
}

function rodar(alvo: string, argumentos: string[], ctx: ContextoDoTerminalC, comValgrind: boolean, completo: boolean, comp: Compilador, dhat = false): AcaoDoC {
  const { estado } = ctx;
  const nome = alvo.replace(/^\.\//, '');
  const fontes = fontesDoC(ctx.arquivos);
  const exe = estado.executaveis[nome];
  const args = comValgrind ? [...(completo ? ['--leak-check=full'] : []), ...(dhat ? ['--tool=dhat'] : []), alvo, ...argumentos] : argumentos;
  if (!exe) {
    if (nome in ctx.arquivos) {
      const t = comValgrind
        ? `valgrind: ${alvo}: Permission denied\n`
        : `bash: ${alvo}: Permission denied\n[simulador] ${nome} é o código-fonte, e não um programa: compile com o ${comp.nome} e rode o executável que ele gerar.\n`;
      return so(estado, t, 126, 'err');
    }
    const t = comValgrind ? `valgrind: ${alvo}: No such file or directory\n` : `bash: ${alvo}: No such file or directory\n`;
    return so(estado, t, 127, 'err');
  }
  if (!alvo.startsWith('./') && comValgrind) {
    return so(estado, `valgrind: ${alvo}: command not found\n[simulador] Escreva ./${nome}: o Valgrind procura o programa como o bash procura.\n`, 127, 'err');
  }
  const r = comp.executar(exe.programa, {
    entrada: ctx.entrada ?? '', valgrind: comValgrind && !dhat, completo, limiteDePassos: ctx.limiteDePassos ?? 2_000_000,
    comando: [alvo, ...argumentos].map(argumentoNaLinhaDoValgrind).join(' '), pid: estado.pid,
    args: argumentos, programa: alvo, arquivos: ctx.arquivos, otimizado: !!exe.otimizado, dhat,
  });
  const heap: HeapDaExecucaoC | undefined = r.heap && { ...r.heap, ferramenta: !comValgrind ? 'nenhuma' : dhat ? 'dhat' : completo ? 'memcheck-full' : 'memcheck' };
  const terminal: LinhaDoTerminalC[] = r.pedacos.map(p => ({ k: p.canal, t: p.texto }));
  if (r.limite) terminal.push({ k: 'err', t: `${r.terminal.endsWith('\n') ? '' : '\n'}[simulador] O programa passou do limite de passos e foi interrompido: deve haver um laço que não termina, ou que demora demais.\n` });
  if (r.mensagemDoShell) terminal.push({ k: 'err', t: `${r.mensagemDoShell}\n` });
  const execucao: ExecucaoDoC = {
    comando: comValgrind ? 'valgrind' : 'rodar', argumentos: args, fontes, rodou: exe.fontes,
    compilou: true, avisos: 0, saida: r.terminal, saidaDoPrograma: r.saida, codigo: r.codigo,
    ...(r.sinal ? { sinal: r.sinal } : {}), ...(comValgrind ? { completo } : {}), ...(r.limite ? { limite: true } : {}),
    ...(heap ? { heap } : {}), ...(exe.otimizado ? { otimizado: true } : {}),
  };
  return { terminal, codigo: r.codigo, estado: { ...estado, pid: estado.pid + 1 + (comValgrind ? 2 : 0) }, execucao };
}
