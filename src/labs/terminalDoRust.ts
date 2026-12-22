import { cargoBuild, type Compilacao } from './rustCompilador';
import { ExecutorRust, ForaDoSimuladorRustExec } from './rustExecucao';
import { palavras } from './terminalDoJava';

/**
 * O terminal dos laboratórios da CC-SI004.
 *
 * É o Linux da CC-SI001 com o Rust 1.97.0, e quem manda é o cargo: `cargo
 * init` escreve o `Cargo.toml`, `cargo build` compila e deixa o executável em
 * `target/debug/clube`, `cargo run` compila o que mudou e roda, e `cargo
 * check` só confere — o verificador de empréstimos inteiro, sem gerar
 * executável. `./target/debug/clube` roda o que o último build deixou: mudar o
 * código e rodar sem compilar roda a versão de antes, como na CC-SI001.
 *
 * Três coisas do cargo que o terminal imita porque a lição as encontra, e que
 * foram medidas no cargo de verdade:
 *
 * - **o build sem mudança não compila de novo, e repete os avisos.** O cargo
 *   guarda o que o rustc disse e o escreve outra vez sem a linha
 *   "Compiling": quem deixa um aviso para depois continua vendo ele;
 * - **o build que falhou compila de novo na próxima vez**, porque não houve
 *   o que guardar;
 * - **o `cargo run` não acrescenta nada quando o programa sai com outro
 *   código.** O pânico escreve a mensagem dele, e o código de saída é o do
 *   programa — 101.
 *
 * As mensagens do bash e do cargo ficam em inglês, como num terminal em
 * `C.UTF-8`. O que o cargo tem e o simulador não imita sai com `[simulador]`,
 * em português.
 *
 * O terminal não guarda nada: recebe a pasta e o estado — o executável e o que
 * o último build disse — e devolve o que escreveria, o estado novo e, quando o
 * `cargo init` ou o programa escreveram arquivos, a pasta nova.
 */

export const PASTA_DO_TERMINAL_RUST = 'clube';
export const DIRETORIO_RUST = '/home/desbravador/clube';
/** O nome do pacote, que é o do executável: o `name` do `Cargo.toml`, e `clube` antes de haver um. */
export function pacoteDe(pasta: PastaDoRust): string {
  return pasta['Cargo.toml']?.match(/^\s*name\s*=\s*"([^"]+)"/m)?.[1] ?? 'clube';
}
const binario = (pasta: PastaDoRust, release = false) => `target/${release ? 'release' : 'debug'}/${pacoteDe(pasta)}`;

export const CARGO_TOML_DO_CLUBE = `[package]
name = "clube"
version = "0.1.0"
edition = "2024"

[dependencies]
`;

const OLA = 'fn main() {\n    println!("Hello, world!");\n}\n';

export type PastaDoRust = Record<string, string>;

export interface ExecutavelRust {
  compilacao: Compilacao;
  /** As fontes de quando foi compilado: é a versão que ele roda. */
  fontes: string;
}

/** O que o rustc disse no último build bem-sucedido, para o cargo repetir sem compilar de novo. */
interface Guardado { fontes: string; avisos: string }

export interface EstadoDoRust {
  executaveis: Record<string, ExecutavelRust>;
  build?: Guardado;
  release?: Guardado;
  check?: Guardado;
}

export const estadoInicialRust = (): EstadoDoRust => ({ executaveis: {} });

/** O que um comando fez, para as tarefas lerem. */
/** O que o Valgrind contou: as tarefas leem daqui, e não do texto. */
export interface HeapDaExecucao {
  ferramenta: 'memcheck' | 'memcheck-full' | 'dhat';
  pedidos: number;
  devolvidos: number;
  bytes: number;
  emUsoNoFim: number;
  perdidoDeVez: number;
  picoBytes: number;
}

export interface ExecucaoDoRust {
  comando: 'init' | 'build' | 'check' | 'run' | 'rodar' | 'valgrind';
  argumentos: string[];
  /** As fontes da pasta na hora do comando. */
  fontes: string;
  /** No `./` e no `cargo run`: as fontes que de fato rodaram. */
  rodou?: string;
  /** No build, no check e no run: compilou. */
  compilou: boolean;
  /** No build, no check e no run: compilou de verdade agora, e não repetiu o guardado. */
  recompilou?: boolean;
  /** Os códigos de erro do rustc nesta compilação (E0382, E0502…). */
  erros: string[];
  /** Quantos avisos o rustc deu. */
  avisos: number;
  /** O que o comando escreveu no terminal. */
  saida: string;
  /** A saída do programa sozinha, sem o cargo. */
  saidaDoPrograma: string;
  /** O que o programa escreveu no canal de erro: o pânico mora aqui. */
  erroDoPrograma: string;
  codigo: number;
  limite?: boolean;
  /** Debaixo do Valgrind: o que ele contou. */
  heap?: HeapDaExecucao;
  /** O executável que rodou (`target/release/busca`). */
  executavel?: string;
}

export interface LinhaDoTerminalRust { k: 'out' | 'err'; t: string }

export interface AcaoDoRust {
  terminal: LinhaDoTerminalRust[];
  codigo: number;
  estado: EstadoDoRust;
  /** A pasta depois do comando, quando ele escreveu nela. */
  arquivos?: PastaDoRust;
  limpar?: boolean;
  execucao?: ExecucaoDoRust;
}

export interface ContextoDoTerminalRust {
  arquivos: PastaDoRust;
  estado: EstadoDoRust;
  /** O que o programa lê do teclado. */
  entrada?: string;
  limiteDePassos?: number;
}

/** As fontes como um texto só: duas execuções com o mesmo texto são o mesmo programa. */
export function fontesDoRust(pasta: PastaDoRust): string {
  return Object.keys(pasta).filter(k => k.endsWith('.rs') || k === 'Cargo.toml').sort().map(k => `${k}\n${pasta[k]}`).join('\n\u0000');
}

const AJUDA = [
  'Comandos deste terminal:',
  '  cargo init                      cria o Cargo.toml do pacote nesta pasta',
  '  cargo check                     confere o código sem gerar o executável',
  '  cargo build                     compila e deixa o executável em target/debug/clube',
  '  cargo run                       compila o que mudou e roda (cargo run -- a b passa argumentos)',
  '  cargo build --release           compila o executável otimizado, em target/release',
  '  ./target/debug/clube            roda o executável que o último build deixou',
  '  valgrind ./target/debug/clube   roda debaixo do Valgrind (--leak-check=full, --tool=dhat)',
  '  ls, cat, pwd, clear',
  '',
].join('\n');

const so = (estado: EstadoDoRust, t: string, codigo = 0, k: 'out' | 'err' = 'out', execucao?: ExecucaoDoRust, arquivos?: PastaDoRust): AcaoDoRust =>
  ({ terminal: t ? [{ k, t }] : [], codigo, estado, ...(execucao ? { execucao } : {}), ...(arquivos ? { arquivos } : {}) });

const SEM_CARGO_TOML = `error: could not find \`Cargo.toml\` in \`${DIRETORIO_RUST}\` or any parent directory\n`;

export function interpretarRust(linha: string, ctx: ContextoDoTerminalRust): AcaoDoRust {
  const partes = palavras(linha.trim());
  const { estado } = ctx;
  if (partes.length && /^[A-Z_][A-Z0-9_]*=/.test(partes[0])) {
    return so(estado, '[simulador] Este terminal não entende variável de ambiente na frente do comando: rode o comando sozinho.\n', 1, 'err');
  }
  const [cmd, ...args] = partes;
  if (!cmd) return so(estado, '');
  if (cmd === 'clear') return { terminal: [], codigo: 0, estado, limpar: true };
  if (cmd === 'help' || cmd === 'ajuda') return so(estado, AJUDA);
  if (cmd === 'pwd') return so(estado, `${DIRETORIO_RUST}\n`);
  if (cmd === 'ls') return listar(args[0], ctx);
  if (cmd === 'cat') return mostrar(args[0], ctx);
  if (cmd === 'cargo') return comandoCargo(args, ctx);
  if (cmd === 'rustc') {
    if (args[0] === '--version' || args[0] === '-V') return so(estado, 'rustc 1.97.0 (2d8144b78 2026-07-07)\n');
    return so(estado, '[simulador] O rustc sozinho compila um arquivo e não sabe do pacote: neste laboratório quem chama o rustc é o cargo. Use cargo build ou cargo run.\n', 1, 'err');
  }
  if (cmd.startsWith('./') || cmd.startsWith('target/')) return rodarBinario(cmd, args, ctx);
  if (cmd === 'valgrind') return valgrind(args, ctx);
  if (cmd === pacoteDe(ctx.arquivos)) {
    return so(estado, `${cmd}: command not found\n[simulador] O executável mora em target/debug: escreva ./target/debug/${cmd}, ou use cargo run.\n`, 127, 'err');
  }
  return so(estado, `${cmd}: command not found\n`, 127, 'err');
}

/** O que existe na pasta, com o target que o build deixou. */
function nomesDe(ctx: ContextoDoTerminalRust): string[] {
  const n = Object.keys(ctx.arquivos);
  for (const b of Object.keys(ctx.estado.executaveis)) n.push(b);
  if (ctx.estado.build || ctx.estado.check || ctx.estado.release) n.push('target/');
  return n;
}

function listar(alvo: string | undefined, ctx: ContextoDoTerminalRust): AcaoDoRust {
  const { estado } = ctx;
  const dir = (alvo ?? '').replace(/^\.\//, '').replace(/\/+$/, '');
  const prefixo = dir ? `${dir}/` : '';
  const filhos = new Set<string>();
  for (const n of nomesDe(ctx)) {
    if (!n.startsWith(prefixo)) continue;
    const resto = n.slice(prefixo.length);
    if (!resto) continue;
    const primeiro = resto.split('/')[0];
    if (primeiro && !primeiro.startsWith('.')) filhos.add(primeiro);
  }
  if (dir && !filhos.size) {
    if (dir in ctx.arquivos) return so(estado, `${dir}\n`);
    return so(estado, `ls: cannot access '${dir}': No such file or directory\n`, 2, 'err');
  }
  const lista = [...filhos].sort((a, b) => a.localeCompare(b));
  return so(estado, lista.length ? `${lista.join('  ')}\n` : '');
}

function mostrar(alvo: string | undefined, ctx: ContextoDoTerminalRust): AcaoDoRust {
  const { estado } = ctx;
  const nome = (alvo ?? '').replace(/^\.\//, '');
  if (!nome) return so(estado, '');
  if (nome in estado.executaveis) return so(estado, `[simulador] ${nome} é um executável: instruções de máquina, e não texto. O cat de verdade encheria a tela de símbolos.\n`, 1, 'err');
  const texto = ctx.arquivos[nome];
  if (texto !== undefined) return so(estado, texto.endsWith('\n') || !texto ? texto : `${texto}\n`);
  if (nomesDe(ctx).some(n => n.startsWith(`${nome}/`))) return so(estado, `cat: ${nome}: Is a directory\n`, 1, 'err');
  return so(estado, `cat: ${nome}: No such file or directory\n`, 1, 'err');
}

function comandoCargo(args: string[], ctx: ContextoDoTerminalRust): AcaoDoRust {
  const { estado } = ctx;
  const [sub, ...resto] = args;
  if (!sub || sub === 'help' || sub === '--help' || sub === '-h') {
    return so(estado, "Rust's package manager\n\nUsage: cargo [OPTIONS] [COMMAND]\n\n[simulador] Este terminal entende cargo init, cargo check, cargo build, cargo run e cargo --version.\n");
  }
  if (sub === '--version' || sub === '-V' || sub === 'version') return so(estado, 'cargo 1.97.0 (c980f4866 2026-06-30)\n');
  if (sub === 'init') return init(resto, ctx);
  if (sub === 'build' || sub === 'b') return compilar('build', resto, ctx);
  if (sub === 'check' || sub === 'c') return compilar('check', resto, ctx);
  if (sub === 'run' || sub === 'r') return compilar('run', resto, ctx);
  if (sub === 'new') {
    return so(estado, '[simulador] O cargo new cria o pacote numa pasta nova, e este terminal vive numa pasta só: aqui o pacote se cria com cargo init.\n', 1, 'err');
  }
  if (['test', 'fmt', 'clippy', 'add', 'remove', 'doc', 'clean', 'update', 'install', 'bench', 'tree', 'search', 'publish', 'fix'].includes(sub)) {
    return so(estado, `[simulador] O cargo ${sub} existe no cargo de verdade, mas este terminal só imita cargo init, cargo check, cargo build e cargo run.\n`, 1, 'err');
  }
  return so(estado, `error: no such command: \`${sub}\`\n\nhelp: view all installed commands with \`cargo --list\`\nhelp: find a package to install \`${sub}\` with \`cargo search cargo-${sub}\`\n`, 101, 'err');
}

function init(args: string[], ctx: ContextoDoTerminalRust): AcaoDoRust {
  const { estado } = ctx;
  const fontes = fontesDoRust(ctx.arquivos);
  const execucao = (saida: string, codigo: number): ExecucaoDoRust => ({
    comando: 'init', argumentos: args, fontes, compilou: false, erros: [], avisos: 0, saida, saidaDoPrograma: '', erroDoPrograma: '', codigo,
  });
  if (args.length) {
    return so(estado, `[simulador] Este terminal só imita o cargo init sem opções: o pacote se chama ${pacoteDe(ctx.arquivos)}, como a pasta.\n`, 1, 'err');
  }
  if ('Cargo.toml' in ctx.arquivos) {
    const t = '    Creating binary (application) package\nerror: `cargo init` cannot be run on existing Cargo packages\nhelp: use `cargo new` to create a package in a new subdirectory\n';
    return so(estado, t, 101, 'err', execucao(t, 101));
  }
  /* O cargo init guarda o src/main.rs que já existe: é o código de quem chegou antes dele. */
  const nova: PastaDoRust = { ...ctx.arquivos, 'Cargo.toml': CARGO_TOML_DO_CLUBE, '.gitignore': ctx.arquivos['.gitignore'] ?? '/target\n' };
  if (!('src/main.rs' in nova)) nova['src/main.rs'] = OLA;
  const t = '    Creating binary (application) package\nnote: see more `Cargo.toml` keys and their definitions at https://doc.rust-lang.org/cargo/reference/manifest.html\n';
  return so(estado, t, 0, 'err', execucao(t, 0), nova);
}

const FINISHED = (perfil: 'dev' | 'release') => perfil === 'dev'
  ? '    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.42s\n'
  : '    Finished `release` profile [optimized] target(s) in 0.42s\n';

/** Os códigos de erro e a contagem de avisos, tirados do que o rustc escreveu. */
function resumo(texto: string): { erros: string[]; avisos: number } {
  const erros = [...texto.matchAll(/^error\[(E\d{4})\]/gm)].map(m => m[1]);
  const avisos = Number(texto.match(/generated (\d+) warnings?/)?.[1] ?? 0);
  return { erros, avisos };
}

function compilar(comando: 'build' | 'check' | 'run', args: string[], ctx: ContextoDoTerminalRust): AcaoDoRust {
  const { estado } = ctx;
  let release = false;
  let i = 0;
  for (; i < args.length && args[i] !== '--'; i++) {
    const a = args[i];
    if (a === '--release' || a === '-r') { if (comando === 'check') return so(estado, '[simulador] O cargo check confere sem gerar executável, e o --release não muda o que ele diz: rode sem ele.\n', 1, 'err'); release = true; }
    else if (a === '-q' || a === '--quiet') return so(estado, '[simulador] Este terminal não imita o --quiet: rode sem ele, e as linhas do cargo aparecem.\n', 1, 'err');
    else return so(estado, `error: unexpected argument '${a}' found\n\nUsage: cargo ${comando} [OPTIONS]${comando === 'run' ? ' [ARGS]...' : ''}\n\nFor more information, try '--help'.\n${comando === 'run' ? `[simulador] Para passar ${a} ao programa, escreva cargo run -- ${a}.\n` : ''}`, 1, 'err');
  }
  const argumentos = args.slice(i + 1);
  if (argumentos.length && comando !== 'run') return so(estado, `error: unexpected argument '${argumentos[0]}' found\n`, 1, 'err');
  const fontes = fontesDoRust(ctx.arquivos);
  const base = { comando, argumentos: args, fontes } as const;
  if (!('Cargo.toml' in ctx.arquivos)) {
    return so(estado, SEM_CARGO_TOML, 101, 'err', { ...base, compilou: false, erros: [], avisos: 0, saida: SEM_CARGO_TOML, saidaDoPrograma: '', erroDoPrograma: '', codigo: 101 });
  }
  const perfil = release ? 'release' : 'dev';
  const chave: 'build' | 'release' | 'check' = comando === 'check' ? 'check' : release ? 'release' : 'build';
  const guardado = estado[chave];
  let texto: string;
  let compilou: boolean;
  let recompilou: boolean;
  let novo: EstadoDoRust = estado;
  const alvo = binario(ctx.arquivos, release);
  if (guardado && guardado.fontes === fontes && (comando === 'check' || estado.executaveis[alvo]?.fontes === fontes)) {
    /* Nada mudou: o cargo repete o que o rustc disse, sem compilar. */
    texto = guardado.avisos + FINISHED(perfil);
    compilou = true;
    recompilou = false;
  } else {
    const b = cargoBuild(ctx.arquivos, pacoteDe(ctx.arquivos));
    recompilou = true;
    compilou = b.ok;
    const verbo = comando === 'check' ? 'Checking' : 'Compiling';
    let t = b.texto.replace(/^ {3}Compiling /, verbo === 'Checking' ? '    Checking ' : '   Compiling ');
    if (release) t = t.replace('    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.42s\n', FINISHED('release'));
    texto = t;
    if (b.ok) {
      const semLinhas = t.split('\n').slice(1).join('\n').replace(/ {4}Finished[^\n]*\n$/, '');
      novo = { ...estado, [chave]: { fontes, avisos: semLinhas } };
      if (comando !== 'check') novo = { ...novo, executaveis: { ...novo.executaveis, [alvo]: { compilacao: b.compilacao, fontes } } };
    } else {
      novo = { ...estado, [chave]: undefined };
    }
  }
  const { erros, avisos } = resumo(texto);
  if (!compilou || comando !== 'run') {
    const codigo = compilou ? 0 : 101;
    return so(novo, texto, codigo, 'err', { ...base, compilou, recompilou, erros, avisos, saida: texto, saidaDoPrograma: '', erroDoPrograma: '', codigo });
  }
  const linhaRunning = `     Running \`${alvo}${argumentos.length ? ` ${argumentos.join(' ')}` : ''}\`\n`;
  const exe = novo.executaveis[alvo]!;
  const r = executar(exe, argumentos, ctx, { programa: alvo, perfil });
  const terminal: LinhaDoTerminalRust[] = [{ k: 'err', t: texto + linhaRunning }, ...r.terminal];
  const saida = texto + linhaRunning + r.terminal.map(x => x.t).join('');
  return {
    terminal, codigo: r.codigo, estado: novo, ...(r.arquivos ? { arquivos: r.arquivos } : {}),
    execucao: { ...base, rodou: exe.fontes, compilou, recompilou, erros, avisos, saida, saidaDoPrograma: r.saida, erroDoPrograma: r.erro, codigo: r.codigo, ...(r.limite ? { limite: true } : {}) },
  };
}

function rodarBinario(cmd: string, args: string[], ctx: ContextoDoTerminalRust): AcaoDoRust {
  const { estado } = ctx;
  const nome = cmd.replace(/^\.\//, '');
  const exe = estado.executaveis[nome];
  if (!exe) {
    if (nome in ctx.arquivos) {
      return so(estado, `bash: ${cmd}: Permission denied\n[simulador] ${nome} é ${nome.endsWith('.rs') ? 'o código-fonte' : 'um arquivo de texto'}, e não um programa: compile com cargo build e rode o executável que ele deixar em target/debug.\n`, 126, 'err');
    }
    return so(estado, `bash: ${cmd}: No such file or directory\n`, 127, 'err');
  }
  const r = executar(exe, args, ctx, { programa: cmd, perfil: nome.startsWith('target/release/') ? 'release' : 'dev' });
  const fontes = fontesDoRust(ctx.arquivos);
  return {
    terminal: r.terminal, codigo: r.codigo, estado, ...(r.arquivos ? { arquivos: r.arquivos } : {}),
    execucao: {
      comando: 'rodar', argumentos: args, fontes, rodou: exe.fontes, compilou: true, erros: [], avisos: 0, executavel: nome,
      saida: r.terminal.map(x => x.t).join(''), saidaDoPrograma: r.saida, erroDoPrograma: r.erro, codigo: r.codigo, ...(r.limite ? { limite: true } : {}),
    },
  };
}

/**
 * O Valgrind na frente do executável: o memcheck (o padrão), com ou sem
 * `--leak-check=full`, e o DHAT. Ele escreve no canal de erro, antes e
 * depois do que o programa escreve.
 */
function valgrind(args: string[], ctx: ContextoDoTerminalRust): AcaoDoRust {
  const { estado } = ctx;
  let ferramenta: HeapDaExecucao['ferramenta'] = 'memcheck';
  let cheio = false;
  let i = 0;
  for (; i < args.length && args[i].startsWith('-'); i++) {
    const a = args[i];
    if (a === '--leak-check=full' || a === '--leak-check=yes') cheio = true;
    else if (a === '--tool=dhat') ferramenta = 'dhat';
    else if (a === '--tool=memcheck' || a === '--leak-check=summary') { /* o padrão */ }
    else return so(estado, `[simulador] Este terminal imita o valgrind com --leak-check=full e com --tool=dhat, e não o ${a}.\n`, 1, 'err');
  }
  if (ferramenta !== 'dhat' && cheio) ferramenta = 'memcheck-full';
  const [cmd, ...resto] = args.slice(i);
  if (!cmd) return so(estado, 'valgrind: no program specified\nvalgrind: Use --help for more information.\n', 1, 'err');
  const nome = cmd.replace(/^\.\//, '');
  const exe = estado.executaveis[nome];
  if (!exe) return so(estado, `valgrind: ${cmd}: No such file or directory\n`, 127, 'err');
  const r = executar(exe, resto, ctx, { programa: cmd, perfil: nome.startsWith('target/release/') ? 'release' : 'dev', valgrind: ferramenta });
  return {
    terminal: r.terminal, codigo: r.codigo, estado, ...(r.arquivos ? { arquivos: r.arquivos } : {}),
    execucao: {
      comando: 'valgrind', argumentos: resto, fontes: fontesDoRust(ctx.arquivos), rodou: exe.fontes, compilou: true, erros: [], avisos: 0, executavel: nome,
      saida: r.terminal.map(x => x.t).join(''), saidaDoPrograma: r.saida, erroDoPrograma: r.erro, codigo: r.codigo, ...(r.limite ? { limite: true } : {}), ...(r.heap ? { heap: r.heap } : {}),
    },
  };
}

function executar(exe: ExecutavelRust, args: string[], ctx: ContextoDoTerminalRust, op: { programa: string; perfil: 'dev' | 'release'; valgrind?: HeapDaExecucao['ferramenta'] }) {
  const x = new ExecutorRust(exe.compilacao.programa!, exe.compilacao.fontes, {
    entrada: ctx.entrada ?? '', args, arquivos: ctx.arquivos, limiteDePassos: ctx.limiteDePassos ?? 5_000_000, idDaThread: 4242,
    programa: op.programa, perfil: op.perfil, pacote: pacoteDe(ctx.arquivos), valgrind: op.valgrind,
  });
  const lerHeap = (): HeapDaExecucao | undefined => {
    if (!op.valgrind) return undefined;
    const h = x.heap;
    const vivos = h.vivos();
    return {
      ferramenta: op.valgrind, pedidos: h.allocs, devolvidos: h.frees, bytes: h.total,
      emUsoNoFim: vivos.reduce((s, b) => s + b.bytes, 0), perdidoDeVez: vivos.filter(b => b.perdido).reduce((s, b) => s + b.bytes, 0), picoBytes: h.pico.bytes,
    };
  };
  const terminal: LinhaDoTerminalRust[] = [];
  try {
    const r = x.executar();
    for (const p of r.partes) terminal.push({ k: p.canal === 'erro' ? 'err' : 'out', t: p.texto });
    let erro = r.erro;
    if (r.limite) {
      const t = `${r.saida && !r.saida.endsWith('\n') ? '\n' : ''}[simulador] O programa passou do limite de passos e foi interrompido: deve haver um laço que não termina, ou que demora demais.\n`;
      terminal.push({ k: 'err', t });
      erro += t;
    }
    const mudou = Object.keys(r.arquivos).some(k => r.arquivos[k] !== ctx.arquivos[k]);
    const heap = r.limite ? undefined : lerHeap();
    return { terminal, codigo: r.limite ? 130 : r.codigo, saida: r.saida, erro, limite: r.limite, ...(heap ? { heap } : {}), ...(mudou ? { arquivos: { ...ctx.arquivos, ...r.arquivos } } : {}) };
  } catch (e) {
    if (e instanceof ForaDoSimuladorRustExec) {
      for (const p of x.partes) terminal.push({ k: p.canal === 'erro' ? 'err' : 'out', t: p.texto });
      terminal.push({ k: 'err', t: `${e.message}\n` });
      return { terminal, codigo: 1, saida: x.partes.filter(p => p.canal === 'saida').map(p => p.texto).join(''), erro: e.message, limite: false, heap: undefined as HeapDaExecucao | undefined };
    }
    throw e;
  }
}
