import { compilarJava, rodarCompilado, acharPrincipal, classeNaoEncontrada, type PastaJava, type ProcessoJava } from './javaSimulado';
import { rodarMaven, rodarJavaNoProjeto, RAIZ_DO_PROJETO_JAVA, type ProjetoMaven, type LinhaDoTerminal } from './mavenSimulado';
import type { MotorSqlJs } from './sqliteNoNode';
import type { ModoDaRede } from './redeExterna';
import { comandoDeAmbiente, COMANDOS_DE_AMBIENTE } from './ambienteDoShell';

/**
 * O terminal dos laboratórios da CC-BE003.
 *
 * No console é o `javac` e o `java` de um JDK instalado: `javac Main.java`
 * compila e deixa os `.class` na pasta, e `java Main` roda **o que foi
 * compilado** — mudar o código e rodar de novo sem o `javac` roda a versão de
 * antes, que é a primeira coisa que a JVM ensina sobre si mesma. `java
 * Main.java` é o lançador de um arquivo só, que compila na memória e não acha
 * a classe do arquivo ao lado. No projeto Maven é o `mvn` e o `java -cp` do
 * `mavenSimulado.ts`.
 *
 * O terminal não guarda nada: recebe a pasta e o estado — o que o `javac`
 * deixou, o projeto do Maven — e devolve o que escreveria e o estado novo.
 */

export type ModoDoJava = 'console' | 'maven';

export const PASTA_DO_TERMINAL = 'clube';

export interface EstadoDoJava {
  /** Os fontes do último `javac` que deu certo: são eles que os `.class` guardam. */
  compilado: PastaJava | null;
  /** O projeto do Maven, com o `target` e o repositório local. */
  projeto: ProjetoMaven;
}

export const estadoInicial = (arquivos: PastaJava): EstadoDoJava => ({
  compilado: null,
  projeto: { arquivos, bancos: {}, alvo: null, baixados: [] },
});

/** O que um comando fez, para as tarefas lerem: o comando, as fontes de então e o resultado. */
export interface ExecucaoDoJava {
  comando: 'javac' | 'java' | 'mvn';
  argumentos: string[];
  /** As fontes da pasta na hora do comando. */
  fontes: string;
  /** As fontes que de fato rodaram: as do `.class`, no `java`; as do `target`, no Maven. */
  rodou?: string;
  compilou: boolean;
  saida: string;
  codigo: number;
  /** O programa caiu com uma exceção que ninguém tratou. */
  caiu: boolean;
}

export interface AcaoDoJava {
  terminal: LinhaDoTerminal[];
  codigo: number;
  estado: EstadoDoJava;
  limpar?: boolean;
  execucao?: ExecucaoDoJava;
  limiteDePassos?: boolean;
  /** `export`, `unset`: o ambiente novo, que o próximo `mvn exec:java` leva. */
  ambiente?: Record<string, string>;
  /**
   * O programa deixou um servidor ouvindo: o comando não acabou, e o terminal
   * fica sem prompt até o Ctrl+C. Só o projeto da CC-BE006 chega aqui.
   */
  processo?: ProcessoJava;
}

export interface ContextoDoTerminalJava {
  modo: ModoDoJava;
  arquivos: PastaJava;
  estado: EstadoDoJava;
  entrada?: string[];
  sqlite?: MotorSqlJs;
  limiteDePassos?: number;
  /** As variáveis do terminal: só o projeto da CC-BE006 as tem. */
  ambiente?: Record<string, string>;
  rede?: ModoDaRede;
  /** O que o programa escreveu numa execução anterior, fora do código: o log. */
  disco?: Record<string, string>;
}

/** As fontes como um texto só: duas execuções com o mesmo texto são o mesmo programa. */
export function fontesDoJava(pasta: PastaJava): string {
  return Object.keys(pasta).filter(k => k.endsWith('.java') || k === 'pom.xml').sort().map(k => `${k}\n${pasta[k]}`).join('\n\u0000');
}

/** Separa a linha como o shell separa: por espaço, com as aspas juntando. */
export function palavras(linha: string): string[] {
  const r: string[] = [];
  let atual = '';
  let tem = false;
  let aspas: string | null = null;
  for (const c of linha) {
    if (aspas) {
      if (c === aspas) aspas = null;
      else atual += c;
    } else if (c === '"' || c === "'") {
      aspas = c;
      tem = true;
    } else if (/\s/.test(c)) {
      if (tem || atual) r.push(atual);
      atual = '';
      tem = false;
    } else {
      atual += c;
      tem = true;
    }
  }
  if (tem || atual) r.push(atual);
  return r;
}

const AJUDA = [
  'Comandos deste terminal:',
  '  javac Main.java    compila (e o que ele usa, que esteja na pasta)',
  '  java Main          roda o que foi compilado',
  '  mvn compile        compila o projeto Maven',
  '  mvn exec:java      roda o projeto pelo Maven',
  '  ls, cat, pwd, clear',
  '',
].join('\n');

const saida = (estado: EstadoDoJava, t: string, codigo = 0, k: 'out' | 'err' = 'out', execucao?: ExecucaoDoJava): AcaoDoJava =>
  ({ terminal: t ? [{ k, t }] : [], codigo, estado, ...(execucao ? { execucao } : {}) });

function listar(ctx: ContextoDoTerminalJava): string[] {
  if (ctx.modo === 'console') {
    const fontes = Object.keys(ctx.arquivos);
    const classes = ctx.estado.compilado ? Object.keys(ctx.estado.compilado).flatMap(n => nomesDasClasses(ctx.estado.compilado![n])) : [];
    return [...fontes, ...classes.map(c => `${c}.class`), ...Object.keys(ctx.estado.projeto.bancos)].sort((a, b) => a.localeCompare(b));
  }
  const raiz = new Set<string>();
  for (const n of Object.keys(ctx.arquivos)) raiz.add(n.includes('/') ? n.slice(0, n.indexOf('/')) : n);
  if (ctx.estado.projeto.alvo) raiz.add('target');
  for (const b of Object.keys(ctx.estado.projeto.bancos)) raiz.add(b);
  for (const n of Object.keys(ctx.disco ?? {})) raiz.add(n.includes('/') ? n.slice(0, n.indexOf('/')) : n);
  return [...raiz].sort((a, b) => a.localeCompare(b));
}

/** As classes de topo que um fonte declara: o que o `javac` deixa como `.class` ao lado. */
function nomesDasClasses(fonte: string): string[] {
  const sem = fonte.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:[^"\\\n]|\\.)*"/g, ' ');
  const r: string[] = [];
  let nivel = 0;
  const re = /[{}]|\b(?:class|interface|enum|record)\s+([A-Za-z_]\w*)/g;
  for (let m = re.exec(sem); m; m = re.exec(sem)) {
    if (m[0] === '{') nivel++;
    else if (m[0] === '}') nivel--;
    else if (nivel === 0) r.push(m[1]);
  }
  return r;
}

export function interpretarJava(linha: string, ctx: ContextoDoTerminalJava): AcaoDoJava {
  const partes = palavras(linha.trim());
  const [cmd, ...args] = partes;
  const estado = ctx.estado;
  if (!cmd) return saida(estado, '');
  if (cmd === 'clear' || cmd === 'cls') return { terminal: [], codigo: 0, estado, limpar: true };
  if (cmd === 'help' || cmd === 'ajuda') return saida(estado, AJUDA);
  if (cmd === 'pwd') return saida(estado, `${RAIZ_DO_PROJETO_JAVA}\n`);
  if (cmd === 'ls') return saida(estado, `${listar(ctx).join('  ')}\n`);
  if (COMANDOS_DE_AMBIENTE.has(cmd)) {
    if (!ctx.ambiente) return saida(estado, `[simulador] Este terminal não guarda variáveis: nesta lição nada se lê do ambiente.\n`, 1, 'err');
    const r = comandoDeAmbiente(linha, ctx.ambiente);
    return { ...saida(estado, r.saida, r.codigo, r.codigo === 0 ? 'out' : 'err'), ...(r.ambiente ? { ambiente: r.ambiente } : {}) };
  }
  if (cmd === 'cat') {
    const nome = (args[0] ?? '').replace(/^\.\//, '');
    if (!nome) return saida(estado, 'cat: falta o nome do arquivo\n', 1, 'err');
    const texto = ctx.arquivos[nome] ?? ctx.disco?.[nome];
    if (texto !== undefined) return saida(estado, texto.endsWith('\n') || !texto ? texto : `${texto}\n`);
    return saida(estado, `cat: ${nome}: Arquivo ou diretório inexistente\n`, 1, 'err');
  }
  const fontes = fontesDoJava(ctx.arquivos);

  if (cmd === 'mvn') {
    if (ctx.modo !== 'maven') return saida(estado, `[simulador] Esta pasta não é um projeto Maven: não há pom.xml. Aqui se compila com javac e se roda com java.\n`, 1, 'err');
    const r = rodarMaven({ ...estado.projeto, arquivos: ctx.arquivos }, args, {
      sqlite: ctx.sqlite, entrada: ctx.entrada, limiteDePassos: ctx.limiteDePassos, env: ctx.ambiente, rede: ctx.rede, disco: ctx.disco,
    });
    const texto = r.terminal.map(t => t.t).join('');
    const execucao: ExecucaoDoJava = {
      comando: 'mvn', argumentos: args, fontes, rodou: r.projeto.alvo?.classes ? fontesDoJava(r.projeto.alvo.classes) : undefined,
      compilou: !/COMPILATION ERROR/.test(texto), saida: texto, codigo: r.codigo, caiu: /An exception occurred while executing the Java class/.test(texto),
    };
    return {
      terminal: r.terminal, codigo: r.codigo, estado: { ...estado, projeto: r.projeto }, execucao, limiteDePassos: r.limiteDePassos,
      ...(r.processo ? { processo: r.processo } : {}),
    };
  }

  if (cmd === 'javac') {
    if (ctx.modo === 'maven') return saida(estado, '[simulador] Neste projeto quem compila é o Maven: mvn compile. O javac sozinho não sabe do sqlite-jdbc que o pom.xml traz.\n', 1, 'err');
    const nomes = args.filter(a => !a.startsWith('-'));
    if (!nomes.length) return saida(estado, 'Usage: javac <options> <source files>\nuse --help for a list of possible options\n', 2, 'err');
    const pedidos = nomes.flatMap(n => (n === '*.java' ? Object.keys(ctx.arquivos).filter(x => x.endsWith('.java')) : [n]));
    const falta = pedidos.find(n => !(n in ctx.arquivos));
    if (falta) return saida(estado, `error: file not found: ${falta}\nUsage: javac <options> <source files>\nuse --help for a list of possible options\n`, 2, 'err');
    /* O `javac` compila o que foi pedido e o que ele usa da pasta; o simulador compila a pasta inteira. */
    const fontesJava = Object.fromEntries(Object.entries(ctx.arquivos).filter(([n]) => n.endsWith('.java')));
    const c = compilarJava(fontesJava);
    if (c.limite) return saida(estado, `[simulador] ${c.limite}\n`, 1, 'err');
    const execucao: ExecucaoDoJava = { comando: 'javac', argumentos: args, fontes, compilou: c.ok, saida: c.saida, codigo: c.ok ? 0 : 1, caiu: false };
    return saida(c.ok ? { ...estado, compilado: fontesJava } : estado, c.saida, c.ok ? 0 : 1, 'err', execucao);
  }

  if (cmd === 'java') {
    if (ctx.modo === 'maven') {
      const r = rodarJavaNoProjeto({ ...estado.projeto, arquivos: ctx.arquivos }, args, { sqlite: ctx.sqlite, entrada: ctx.entrada, limiteDePassos: ctx.limiteDePassos });
      const texto = r.terminal.map(t => t.t).join('');
      const execucao: ExecucaoDoJava = {
        comando: 'java', argumentos: args, fontes, rodou: estado.projeto.alvo?.classes ? fontesDoJava(estado.projeto.alvo.classes) : undefined,
        compilou: true, saida: texto, codigo: r.codigo, caiu: /^Exception in thread "main"/m.test(texto),
      };
      return { terminal: r.terminal, codigo: r.codigo, estado: { ...estado, projeto: r.projeto }, execucao, limiteDePassos: r.limiteDePassos };
    }
    return javaNoConsole(args, ctx, fontes);
  }

  return saida(estado, `bash: ${cmd}: comando não encontrado\n`, 127, 'err');
}

function javaNoConsole(args: string[], ctx: ContextoDoTerminalJava, fontes: string): AcaoDoJava {
  const estado = ctx.estado;
  let i = 0;
  while (i < args.length && args[i].startsWith('-')) i += args[i] === '-cp' || args[i] === '-classpath' ? 2 : 1;
  const alvo = args[i];
  if (!alvo) return saida(estado, 'Uso: java [options] <mainclass> [args...]\n           (para executar uma classe)\n   ou  java [options] -jar <jarfile> [args...]\n           (para executar um arquivo jar)\n', 1, 'err');
  const argumentos = args.slice(i + 1);
  const opcoes = { entrada: ctx.entrada, sqlite: ctx.sqlite, bancos: estado.projeto.bancos, raiz: RAIZ_DO_PROJETO_JAVA, limiteDePassos: ctx.limiteDePassos, argumentos };
  const comBancos = (bancos: Record<string, Uint8Array>): EstadoDoJava => ({ ...estado, projeto: { ...estado.projeto, bancos } });

  /* `java Main.java`: o lançador de um arquivo só, que compila na memória só aquele arquivo. */
  if (alvo.endsWith('.java')) {
    if (!(alvo in ctx.arquivos)) return saida(estado, `error: file not found: ${alvo}\n`, 1, 'err');
    const c = compilarJava({ [alvo]: ctx.arquivos[alvo] });
    if (!c.ok) {
      const texto = c.limite ? `[simulador] ${c.limite}\n` : `${c.saida}error: compilation failed\n`;
      return saida(estado, texto, 1, 'err', { comando: 'java', argumentos: args, fontes, compilou: false, saida: texto, codigo: 1, caiu: false });
    }
    const primeira = c.analise!.doUsuario.find(x => !x.externa);
    const r = rodarCompilado(c, { ...opcoes, principal: primeira?.binario ?? alvo.replace(/\.java$/, '') });
    const texto = r.terminal.map(t => t.t).join('');
    return {
      terminal: r.terminal, codigo: r.codigo, estado: comBancos(r.bancos), limiteDePassos: r.limiteDePassos,
      execucao: { comando: 'java', argumentos: args, fontes, rodou: fontesDoJava({ [alvo]: ctx.arquivos[alvo] }), compilou: true, saida: texto, codigo: r.codigo, caiu: /^Exception in thread "main"/m.test(texto) },
    };
  }

  const compilado = estado.compilado;
  const c = compilado ? compilarJava(compilado) : null;
  if (!c?.analise || !acharPrincipal(c.analise, alvo)) {
    const texto = classeNaoEncontrada(alvo);
    return saida(estado, texto, 1, 'err', { comando: 'java', argumentos: args, fontes, compilou: true, saida: texto, codigo: 1, caiu: false });
  }
  const r = rodarCompilado(c, { ...opcoes, principal: alvo });
  const texto = r.terminal.map(t => t.t).join('');
  return {
    terminal: r.terminal, codigo: r.codigo, estado: comBancos(r.bancos), limiteDePassos: r.limiteDePassos,
    execucao: { comando: 'java', argumentos: args, fontes, rodou: fontesDoJava(compilado!), compilou: true, saida: texto, codigo: r.codigo, caiu: /^Exception in thread "main"/m.test(texto) },
  };
}
