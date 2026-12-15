import { comandoDeAmbiente, COMANDOS_DE_AMBIENTE } from './ambienteDoShell';
import { palavras } from './terminalDoJava';
import type { ExecucaoDoFluxo } from './fluxoDePython';

/**
 * O terminal do fluxo de dados em Python: o `python` de um computador com o
 * pandas instalado, e o pouco de shell que a lição pede.
 *
 * Ele não roda nada: devolve o que escreveria, ou o comando que a tela
 * entrega ao Python. Quem roda é a tela, que tem o motor e espera por ele.
 */

export const PASTA_DO_TERMINAL_DO_FLUXO = 'fluxo';

export type AcaoDoFluxo =
  | { tipo: 'saida'; texto: string; codigo: number }
  | { tipo: 'limpar' }
  | { tipo: 'ambiente'; ambiente: Record<string, string>; texto: string }
  | { tipo: 'rodar'; argumentos: ExecucaoDoFluxo['argumentos'] };

export interface ContextoDoTerminalDoFluxo {
  /** O projeto e o que o fluxo deixou na pasta. */
  arquivos: Record<string, string>;
  binarios: string[];
  ambiente: Record<string, string>;
}

const AJUDA = [
  'Comandos deste terminal:',
  '  python fluxo.py        roda o fluxo',
  '  python -m unittest     roda os testes',
  '  export NOME=VALOR      põe uma variável no ambiente',
  '  ls, cat, pwd, clear',
  '',
].join('\n');

export function interpretarFluxo(linha: string, ctx: ContextoDoTerminalDoFluxo): AcaoDoFluxo {
  const partes = palavras(linha.trim());
  const [cmd, ...args] = partes;
  const saida = (texto: string, codigo = 0): AcaoDoFluxo => ({ tipo: 'saida', texto, codigo });
  if (!cmd) return saida('');
  if (cmd === 'clear' || cmd === 'cls') return { tipo: 'limpar' };
  if (cmd === 'help' || cmd === 'ajuda') return saida(AJUDA);
  if (cmd === 'pwd') return saida(`/home/desbravador/${PASTA_DO_TERMINAL_DO_FLUXO}\n`);
  if (COMANDOS_DE_AMBIENTE.has(cmd)) {
    const r = comandoDeAmbiente(linha, ctx.ambiente);
    return r.ambiente ? { tipo: 'ambiente', ambiente: r.ambiente, texto: r.saida } : saida(r.saida, r.codigo);
  }
  if (cmd === 'ls') {
    const pasta = (args.find(a => !a.startsWith('-')) ?? '').replace(/\/+$/, '');
    const nomes = [...Object.keys(ctx.arquivos), ...ctx.binarios];
    const dentro = pasta ? nomes.filter(n => n.startsWith(`${pasta}/`)).map(n => n.slice(pasta.length + 1)) : nomes;
    if (pasta && !dentro.length) return saida(`ls: não foi possível acessar '${pasta}': Arquivo ou diretório inexistente\n`, 2);
    const itens = [...new Set(dentro.filter(n => !n.startsWith('.')).map(n => (n.includes('/') ? n.slice(0, n.indexOf('/')) : n)))];
    return saida(`${itens.sort((a, b) => a.localeCompare(b)).join('  ')}\n`);
  }
  if (cmd === 'cat') {
    const nome = (args[0] ?? '').replace(/^\.\//, '');
    if (!nome) return saida('cat: falta o nome do arquivo\n', 1);
    if (ctx.binarios.includes(nome)) return saida(`[simulador] ${nome} é um banco SQLite, um arquivo binário: o cat mostraria bytes sem sentido. Quem lê ele é o sqlite3.\n`, 1);
    const texto = ctx.arquivos[nome];
    if (texto === undefined) return saida(`cat: ${nome}: Arquivo ou diretório inexistente\n`, 1);
    return saida(texto.endsWith('\n') || !texto ? texto : `${texto}\n`);
  }
  if (cmd === 'python' || cmd === 'python3') {
    if (!args.length) return saida('[simulador] O Python interativo não abre aqui: rode um arquivo, como python fluxo.py.\n', 1);
    if (args[0] === '-m') {
      if (args[1] === 'unittest') return { tipo: 'rodar', argumentos: ['-m', 'unittest', ...args.slice(2)] };
      if (args[1] === 'pip') return saida('[simulador] O pandas já está instalado neste computador, e o resto o fluxo usa da biblioteca padrão.\n', 1);
      return saida(`[simulador] Este terminal roda python -m unittest; o módulo ${args[1] ?? ''} fica de fora.\n`, 1);
    }
    if (args[0].startsWith('-')) return saida(`[simulador] A opção ${args[0]} do python não é deste terminal.\n`, 1);
    const arquivo = args[0].replace(/^\.\//, '');
    if (!(arquivo in ctx.arquivos)) return saida(`python3: can't open file '/home/desbravador/${PASTA_DO_TERMINAL_DO_FLUXO}/${arquivo}': [Errno 2] No such file or directory\n`, 2);
    return { tipo: 'rodar', argumentos: [arquivo, ...args.slice(1)] };
  }
  if (cmd === 'pip' || cmd === 'pip3') return saida('[simulador] O pandas já está instalado neste computador, e o resto o fluxo usa da biblioteca padrão.\n', 1);
  return saida(`bash: ${cmd}: comando não encontrado\n`, 127);
}
