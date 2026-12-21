import { compilarGo, moduloDe, type PastaGo, type ProgramaGo } from './goSimulado';
import { ProcessoGo } from './goServidor';
import { palavras } from './terminalDoJava';

/**
 * O terminal dos laboratórios da CC-SI003.
 *
 * É o Linux da CC-SI001 com o Go 1.24.7 no lugar do gcc. Os comandos são os
 * do `go`: `go mod init` escreve o `go.mod`, `go build` deixa na pasta **um
 * arquivo só** com o nome do módulo — o binário único do requisito 2.5 —, e
 * `go run` compila num lugar escondido e roda na hora. `./clube` roda o que o
 * último `go build` deixou: mudar o código e rodar sem compilar roda a versão
 * de antes, como na CC-SI001.
 *
 * As mensagens são as do `go` de verdade, copiadas de uma execução dele: o
 * `go.mod` que falta, o "no go files listed", o "unknown command", o
 * "exit status N" que só o `go run` escreve. O que o `go` tem e o simulador
 * não imita sai com `[simulador]`, em português.
 *
 * Duas coisas do Go que as lições usam e que só existem pela linha de
 * comando: a variável de ambiente na frente do comando (`GOMAXPROCS=1
 * ./clube`, que muda quantos núcleos as rotinas usam, e `GOOS=windows go
 * build`, que gera o binário de outro sistema), e o `-race`, que liga o
 * detector de corrida no binário.
 *
 * O terminal não guarda nada: recebe a pasta e o estado — os executáveis — e
 * devolve o que escreveria, o estado novo e, quando o `go mod init` ou o
 * programa escreveram arquivos, a pasta nova.
 *
 * O programa que chega ao `http.ListenAndServe` não volta para o prompt: a
 * ação traz o processo de pé (`servidor`), e quem o guarda, manda os pedidos
 * e aperta o Ctrl+C é a tela. O que se escreve no Ctrl+C também é do
 * terminal (`textoDoCtrlC`): o `go run` diz "signal: interrupt", o binário
 * rodado direto não diz nada.
 */

export const PASTA_DO_TERMINAL_GO = 'projeto';
export const DIRETORIO_GO = '/home/desbravador/projeto';
const VERSAO = 'go1.24.7';

export interface ExecutavelGo {
  programa: ProgramaGo;
  /** As fontes de quando foi compilado: é a versão que ele roda. */
  fontes: string;
  corrida: boolean;
  /** O sistema para o qual foi gerado: o de outro sistema não roda aqui. */
  sistema: 'linux' | 'windows' | 'darwin';
}

export interface EstadoDoGo {
  executaveis: Record<string, ExecutavelGo>;
}

export const estadoInicialGo = (): EstadoDoGo => ({ executaveis: {} });

/** O que um comando fez, para as tarefas lerem. */
export interface ExecucaoDoGo {
  comando: 'mod' | 'build' | 'run' | 'rodar';
  argumentos: string[];
  /** As variáveis de ambiente escritas na frente do comando. */
  ambiente: Record<string, string>;
  /** As fontes da pasta na hora do comando. */
  fontes: string;
  /** No `./` e no `go run`: as fontes que de fato rodaram. */
  rodou?: string;
  /** No build e no run: compilou. */
  compilou: boolean;
  /** No build e no run: com `-race`. No `./`: o binário foi gerado com `-race`. */
  corrida: boolean;
  /** No build: o arquivo que saiu, e para qual sistema. */
  gerou?: string;
  sistema?: string;
  /** O que o comando escreveu no terminal. */
  saida: string;
  /** A saída do programa sozinha, sem a compilação nem o "exit status". */
  saidaDoPrograma: string;
  codigo: number;
  /** O tempo do relógio simulado no fim do programa, em nanossegundos. */
  tempoNs?: number;
  /** O programa ficou de pé, ouvindo nesta porta. */
  ouvindo?: number;
  /** Quantas corridas o detector relatou. */
  corridas?: number;
  limite?: boolean;
}

export interface LinhaDoTerminalGo { k: 'out' | 'err'; t: string }

export interface AcaoDoGo {
  terminal: LinhaDoTerminalGo[];
  codigo: number;
  estado: EstadoDoGo;
  /** A pasta depois do comando, quando ele escreveu nela. */
  arquivos?: PastaGo;
  limpar?: boolean;
  execucao?: ExecucaoDoGo;
  /** O programa subiu um servidor e continua de pé: o prompt só volta no Ctrl+C. */
  servidor?: ProcessoGo;
}

export interface ContextoDoTerminalGo {
  arquivos: PastaGo;
  estado: EstadoDoGo;
  /** O que o programa lê do teclado. */
  entrada?: string;
  limiteDePassos?: number;
}

/** As fontes como um texto só: duas execuções com o mesmo texto são o mesmo programa. */
export function fontesDoGo(pasta: PastaGo): string {
  return Object.keys(pasta).filter(k => k.endsWith('.go') || k === 'go.mod').sort().map(k => `${k}\n${pasta[k]}`).join('\n\u0000');
}

const AJUDA = [
  'Comandos deste terminal:',
  '  go mod init clube               cria o go.mod do módulo',
  '  go build                        compila a pasta num binário só (com -race, vigia corridas)',
  '  go run .                        compila e roda na hora',
  '  ./clube                         roda o binário que o go build deixou',
  '  GOMAXPROCS=1 ./clube            roda usando um núcleo só',
  '  ls, cat, pwd, clear',
  '',
].join('\n');

const so = (estado: EstadoDoGo, t: string, codigo = 0, k: 'out' | 'err' = 'out', execucao?: ExecucaoDoGo, arquivos?: PastaGo): AcaoDoGo =>
  ({ terminal: t ? [{ k, t }] : [], codigo, estado, ...(execucao ? { execucao } : {}), ...(arquivos ? { arquivos } : {}) });

const SEM_GO_MOD = "go: go.mod file not found in current directory or any parent directory; see 'go help modules'\n";

/** Os arquivos que o programa pode ler e escrever: a pasta toda, menos o código. */
const dadosDa = (pasta: PastaGo) => pasta;

export function interpretarGo(linha: string, ctx: ContextoDoTerminalGo): AcaoDoGo {
  const partes = palavras(linha.trim());
  const ambiente: Record<string, string> = {};
  while (partes.length && /^[A-Z_][A-Z0-9_]*=/.test(partes[0])) {
    const p = partes.shift()!;
    const i = p.indexOf('=');
    ambiente[p.slice(0, i)] = p.slice(i + 1);
  }
  const [cmd, ...args] = partes;
  const { estado } = ctx;
  if (!cmd) {
    if (Object.keys(ambiente).length) return so(estado, '[simulador] Uma variável sozinha na linha fica valendo para os próximos comandos no bash de verdade; este terminal só a entende na frente de um comando, como em GOMAXPROCS=1 ./clube.\n', 1, 'err');
    return so(estado, '');
  }
  if (cmd === 'clear') return { terminal: [], codigo: 0, estado, limpar: true };
  if (cmd === 'help' || cmd === 'ajuda') return so(estado, AJUDA);
  if (cmd === 'pwd') return so(estado, `${DIRETORIO_GO}\n`);
  if (cmd === 'ls') {
    const nomes = [...new Set([...Object.keys(ctx.arquivos).filter(n => !n.includes('/')), ...Object.keys(estado.executaveis)])].sort((a, b) => a.localeCompare(b));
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
  if (cmd === 'go') return comandoGo(args, ambiente, ctx);
  if (cmd.startsWith('./')) return rodar(cmd, args, ambiente, ctx);
  if (cmd in estado.executaveis) {
    return so(estado, `${cmd}: command not found\n[simulador] Para rodar um programa da pasta escreva ./${cmd}: sem o ./ o bash procura ${cmd} entre os programas instalados no sistema, e não aqui.\n`, 127, 'err');
  }
  return so(estado, `${cmd}: command not found\n`, 127, 'err');
}

function comandoGo(args: string[], ambiente: Record<string, string>, ctx: ContextoDoTerminalGo): AcaoDoGo {
  const { estado } = ctx;
  const [sub, ...resto] = args;
  if (!sub || sub === 'help') {
    return so(estado, 'Go is a tool for managing Go source code.\n\nUsage:\n\n\tgo <command> [arguments]\n\n[simulador] Este terminal entende go mod init, go build, go run e go version.\n', sub ? 0 : 2, sub ? 'out' : 'err');
  }
  if (sub === 'version') return so(estado, `go version ${VERSAO} linux/amd64\n`);
  if (sub === 'mod') return modInit(resto, ctx);
  if (sub === 'build') return build(resto, ambiente, ctx);
  if (sub === 'run') return run(resto, ambiente, ctx);
  if (['vet', 'test', 'fmt', 'get', 'install', 'clean', 'doc', 'env', 'list', 'tool', 'work', 'generate', 'fix', 'bug', 'telemetry'].includes(sub)) {
    return so(estado, `[simulador] O go ${sub} existe no Go de verdade, mas este terminal só imita go mod init, go build, go run e go version.\n`, 1, 'err');
  }
  return so(estado, `go ${sub}: unknown command\nRun 'go help' for usage.\n`, 2, 'err');
}

function modInit(args: string[], ctx: ContextoDoTerminalGo): AcaoDoGo {
  const { estado } = ctx;
  if (args[0] !== 'init') {
    return so(estado, `[simulador] Do go mod, este terminal só imita o go mod init.\n`, 1, 'err');
  }
  const nomes = args.slice(1);
  const execucao = (saida: string, codigo: number): ExecucaoDoGo => ({ comando: 'mod', argumentos: args, ambiente: {}, fontes: fontesDoGo(ctx.arquivos), compilou: false, corrida: false, saida, saidaDoPrograma: '', codigo });
  if ('go.mod' in ctx.arquivos) {
    const t = `go: ${DIRETORIO_GO}/go.mod already exists\n`;
    return so(estado, t, 1, 'err', execucao(t, 1));
  }
  if (nomes.length > 1) {
    const t = "go: 'go mod init' accepts at most one argument\n";
    return so(estado, t, 1, 'err', execucao(t, 1));
  }
  if (!nomes.length) {
    const t = `go: cannot determine module path for source directory ${DIRETORIO_GO} (outside GOPATH, module path must be specified)\n\nExample usage:\n\t'go mod init example.com/m' to initialize a v0 or v1 module\n\t'go mod init example.com/m/v2' to initialize a v2 module\n\nRun 'go help mod init' for more information.\n`;
    return so(estado, t, 1, 'err', execucao(t, 1));
  }
  const modulo = nomes[0];
  if (!/^[a-zA-Z0-9][\w.\-/~]*$/.test(modulo)) {
    const t = `go: invalid module path "${modulo}"\n[simulador] Um nome de módulo é uma palavra sem espaço nem acento, como clube ou exemplo.com/clube.\n`;
    return so(estado, t, 1, 'err', execucao(t, 1));
  }
  const goMod = `module ${modulo}\n\ngo 1.24.7\n`;
  const t = `go: creating new go.mod: module ${modulo}\ngo: to add module requirements and sums:\n\tgo mod tidy\n`;
  return so(estado, t, 0, 'err', execucao(t, 0), { ...ctx.arquivos, 'go.mod': goMod });
}

/** O que o `go build` e o `go run` leem da linha: as opções, o pacote ou os arquivos, e o resto. */
interface LinhaDoGo { corrida: boolean; saida?: string; arquivos?: string[]; resto: string[]; erro?: { texto: string; codigo: number } }

function lerLinha(args: string[], comando: 'build' | 'run'): LinhaDoGo {
  let corrida = false;
  let saida: string | undefined;
  let i = 0;
  for (; i < args.length && args[i].startsWith('-'); i++) {
    const a = args[i];
    if (a === '-race') corrida = true;
    else if (a === '-o' && comando === 'build') {
      if (i + 1 >= args.length) return { corrida, resto: [], erro: { texto: 'flag needs an argument: -o\nusage: go build [-o output] [build flags] [packages]\nRun \'go help build\' for details.\n', codigo: 2 } };
      saida = args[++i];
    } else {
      return { corrida, resto: [], erro: { texto: `[simulador] A opção ${a} existe no go ${comando} de verdade, mas este terminal só entende -race${comando === 'build' ? ' e -o' : ''}.\n`, codigo: 1 } };
    }
  }
  const alvo = args.slice(i);
  if (!alvo.length) return { corrida, saida, resto: [] };
  if (alvo[0] === '.' || alvo[0] === './') return { corrida, saida, resto: alvo.slice(1) };
  if (alvo[0].endsWith('.go')) {
    const arquivos: string[] = [];
    let j = 0;
    for (; j < alvo.length && alvo[j].endsWith('.go'); j++) arquivos.push(alvo[j].replace(/^\.\//, ''));
    return { corrida, saida, arquivos, resto: alvo.slice(j) };
  }
  return { corrida, saida, resto: alvo, erro: { texto: `package ${alvo[0]} is not in std (/usr/local/go/src/${alvo[0]})\n`, codigo: 1 } };
}

function compilar(ctx: ContextoDoTerminalGo, linha: LinhaDoGo): { ok: boolean; texto: string; programa?: ProgramaGo; erro?: string } {
  if (linha.arquivos) {
    const falta = linha.arquivos.find(a => !(a in ctx.arquivos));
    if (falta) return { ok: false, texto: '', erro: `stat ${falta}: no such file or directory\n` };
  } else if (!('go.mod' in ctx.arquivos)) {
    return { ok: false, texto: '', erro: SEM_GO_MOD };
  } else if (!Object.keys(ctx.arquivos).some(n => n.endsWith('.go') && !n.includes('/') && !n.endsWith('_test.go'))) {
    return { ok: false, texto: '', erro: `no Go files in ${DIRETORIO_GO}\n` };
  }
  const c = compilarGo(ctx.arquivos, linha.arquivos);
  if (c.ok && !temMain(c.programa!)) {
    const cab = linha.arquivos ? 'command-line-arguments' : moduloDe(ctx.arquivos) ?? 'command-line-arguments';
    return { ok: false, texto: `# ${cab}\nruntime.main_main·f: function main is undeclared in the main package\n` };
  }
  if (!c.ok) {
    if (c.foraDoSimulador) return { ok: false, texto: `[simulador] ${c.foraDoSimulador.replace(/^\[simulador\]\s*/, '')}\n` };
    return { ok: false, texto: c.texto };
  }
  return { ok: true, texto: '', programa: c.programa };
}

function temMain(p: ProgramaGo): boolean {
  const main = p.pacotes[p.pacotes.length - 1];
  return !!main?.escopo.nomes.get('main');
}

function build(args: string[], ambiente: Record<string, string>, ctx: ContextoDoTerminalGo): AcaoDoGo {
  const { estado } = ctx;
  const linha = lerLinha(args, 'build');
  if (linha.erro) return so(estado, linha.erro.texto, linha.erro.codigo, 'err');
  const sistema = (ambiente.GOOS ?? 'linux') as ExecutavelGo['sistema'];
  if (!['linux', 'windows', 'darwin'].includes(sistema)) {
    return so(estado, `[simulador] O GOOS=${ambiente.GOOS} existe no Go de verdade, mas este terminal só gera para linux, windows e darwin.\n`, 1, 'err');
  }
  if (linha.corrida && sistema !== 'linux') {
    return so(estado, `[simulador] O detector de corrida só roda no sistema em que se está: gere o binário com -race sem o GOOS.\n`, 1, 'err');
  }
  const fontes = fontesDoGo(ctx.arquivos);
  const c = compilar(ctx, linha);
  const base = linha.saida ?? (linha.arquivos ? linha.arquivos[0].replace(/\.go$/, '') : (moduloDe(ctx.arquivos) ?? 'clube').split('/').pop()!);
  const nome = linha.saida ?? (sistema === 'windows' ? `${base}.exe` : base);
  const texto = c.erro ?? c.texto;
  const execucao: ExecucaoDoGo = {
    comando: 'build', argumentos: args, ambiente, fontes, compilou: c.ok, corrida: linha.corrida, saida: texto,
    saidaDoPrograma: '', codigo: c.ok ? 0 : 1, ...(c.ok ? { gerou: nome, sistema } : {}),
  };
  if (!c.ok) return so(estado, texto, 1, 'err', execucao);
  const novo: EstadoDoGo = { executaveis: { ...estado.executaveis, [nome]: { programa: c.programa!, fontes, corrida: linha.corrida, sistema } } };
  return so(novo, '', 0, 'out', execucao);
}

function run(args: string[], ambiente: Record<string, string>, ctx: ContextoDoTerminalGo): AcaoDoGo {
  const { estado } = ctx;
  if (!args.filter(a => a !== '-race').length) return so(estado, 'go: no go files listed\n', 1, 'err');
  const linha = lerLinha(args, 'run');
  if (linha.erro) return so(estado, linha.erro.texto, linha.erro.codigo, 'err');
  const fontes = fontesDoGo(ctx.arquivos);
  const c = compilar(ctx, linha);
  const base = { comando: 'run' as const, argumentos: args, ambiente, fontes, corrida: linha.corrida };
  if (!c.ok) {
    const texto = c.erro ?? c.texto;
    return so(estado, texto, 1, 'err', { ...base, compilou: false, saida: texto, saidaDoPrograma: '', codigo: 1 });
  }
  return executar(c.programa!, fontes, linha.resto, linha.corrida, ambiente, ctx, base, true);
}

function rodar(alvo: string, args: string[], ambiente: Record<string, string>, ctx: ContextoDoTerminalGo): AcaoDoGo {
  const { estado } = ctx;
  const nome = alvo.replace(/^\.\//, '');
  const exe = estado.executaveis[nome];
  if (!exe) {
    if (nome in ctx.arquivos) {
      return so(estado, `bash: ${alvo}: Permission denied\n[simulador] ${nome} é ${nome.endsWith('.go') ? 'o código-fonte' : 'um arquivo de texto'}, e não um programa: compile com go build e rode o binário que ele deixar.\n`, 126, 'err');
    }
    return so(estado, `bash: ${alvo}: No such file or directory\n`, 127, 'err');
  }
  if (exe.sistema !== 'linux') {
    const t = `bash: ${alvo}: cannot execute binary file: Exec format error\n`;
    return so(estado, t, 126, 'err', {
      comando: 'rodar', argumentos: args, ambiente, fontes: fontesDoGo(ctx.arquivos), rodou: exe.fontes, compilou: true,
      corrida: false, saida: t, saidaDoPrograma: '', codigo: 126,
    });
  }
  return executar(exe.programa, exe.fontes, args, exe.corrida, ambiente, ctx,
    { comando: 'rodar', argumentos: args, ambiente, fontes: fontesDoGo(ctx.arquivos), corrida: exe.corrida }, false, alvo);
}

function executar(
  programa: ProgramaGo, rodou: string, args: string[], corrida: boolean, ambiente: Record<string, string>,
  ctx: ContextoDoTerminalGo, base: Pick<ExecucaoDoGo, 'comando' | 'argumentos' | 'ambiente' | 'fontes' | 'corrida'>,
  goRun: boolean, alvo?: string,
): AcaoDoGo {
  const { estado } = ctx;
  const p = new ProcessoGo(programa, {
    args, entrada: ctx.entrada ?? '', corrida, arquivos: dadosDa(ctx.arquivos), ambiente,
    limitePassos: ctx.limiteDePassos ?? 5_000_000, diretorio: DIRETORIO_GO,
    programa: goRun ? `/tmp/go-build/b001/exe/${(moduloDe(ctx.arquivos) ?? 'main').split('/').pop()}` : alvo ?? './clube',
  });
  if (p.estado === 'ouvindo') {
    /* O servidor de pé: o que ele escreveu até agora aparece, e o resto chega com os pedidos. */
    const saida = p.terminal;
    const terminal: LinhaDoTerminalGo[] = p.x.partes.map(q => ({ k: q.canal === 'erro' ? 'err' : 'out', t: q.texto }));
    return {
      terminal, codigo: 0, estado, servidor: p,
      execucao: { ...base, rodou, compilou: true, saida, saidaDoPrograma: p.x.saida, codigo: 0, ouvindo: p.porta! },
    };
  }
  const r = p.resultado!;
  const terminal: LinhaDoTerminalGo[] = r.partes.map(q => ({ k: q.canal === 'erro' ? 'err' : 'out', t: q.texto }));
  let saida = r.partes.map(p => p.texto).join('');
  if (r.limite) {
    const t = `${saida && !saida.endsWith('\n') ? '\n' : ''}[simulador] O programa passou do limite de passos e foi interrompido: deve haver um laço que não termina, ou que demora demais.\n`;
    terminal.push({ k: 'err', t });
    saida += t;
  } else if (goRun && r.codigo !== 0) {
    const t = `exit status ${r.codigo}\n`;
    terminal.push({ k: 'err', t });
    saida += t;
  }
  /* O programa pode ter escrito arquivos: eles aparecem na pasta, como no computador. */
  const mudou = Object.keys(r.arquivos).some(k => r.arquivos[k] !== ctx.arquivos[k]) || Object.keys(ctx.arquivos).some(k => !(k in r.arquivos));
  const codigo = r.limite ? 130 : goRun ? (r.codigo === 0 ? 0 : 1) : r.codigo;
  const execucao: ExecucaoDoGo = {
    ...base, rodou, compilou: true, saida, saidaDoPrograma: r.saida, codigo: r.codigo, tempoNs: r.tempoNs,
    corridas: r.corridas, ...(r.limite ? { limite: true } : {}),
  };
  return { terminal, codigo, estado, execucao, ...(mudou ? { arquivos: r.arquivos } : {}) };
}

/**
 * O que o terminal escreve no Ctrl+C de um servidor de pé. O bash ecoa o ^C;
 * o `go run`, que espera o programa, diz ainda como ele acabou.
 */
export function textoDoCtrlC(e: Pick<ExecucaoDoGo, 'comando'>): string {
  return e.comando === 'run' ? '^C\nsignal: interrupt\n' : '^C\n';
}
