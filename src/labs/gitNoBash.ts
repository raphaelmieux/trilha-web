import { absoluto, acharSh, arquivoSh, pastaSh, percorrer, porByte, porNo, type NoSh, type Sistema } from './bashSistema';
import type { Fds, Shell } from './bashExecucao';
import { estaIgnorado, ignorados } from './gitignore';
import { sha1 } from './etag';

/**
 * O `git` do terminal da CC-IE002: o pedaço que a integração contínua pede —
 * `init`, `status`, `add`, `commit`, `log`, `remote` e `push` —, escrito como o
 * git 2.43 do Ubuntu 24.04 escreve, num terminal em C.UTF-8.
 *
 * O da CC003 fala português e mora no outro terminal; este mora no bash da
 * CC-IE001, que fala a língua do Linux, e uma mensagem do git em português
 * entre as do Docker em inglês seria um computador que não existe.
 *
 * Os hashes são os de verdade: o blob, a árvore e o commit são montados byte a
 * byte como o git os monta, e é por isso que o `git log` daqui sai com o mesmo
 * número que o git de verdade daria na mesma pasta, no mesmo minuto, com o
 * mesmo autor. `gitNoBash.test.ts` confere contra o git da máquina.
 *
 * ── O que não se imita ─────────────────────────────────────────────────────
 * O bloco de progresso do `push` — "Enumerating objects", "Writing objects",
 * "Total 3 (delta 1)" — fica de fora. As contas dependem de como o git monta o
 * pacote, com os objetos de fronteira e os deltas, e um número plausível e
 * errado é o que esta casa não escreve. O resto do push sai como sai: o
 * endereço, a linha do ramo e os erros.
 */

/* ── Os objetos ───────────────────────────────────────────────────────────── */

const codificador = new TextEncoder();
const hex = (b: Uint8Array) => [...b].map(x => x.toString(16).padStart(2, '0')).join('');

/** Os bytes do arquivo: o texto em UTF-8, e o binário byte a byte, como o Python o gravou. */
function bytesDe(no: NoSh): Uint8Array {
  const c = no.conteudo ?? '';
  return no.binario ? Uint8Array.from(c, ch => ch.charCodeAt(0)) : codificador.encode(c);
}

function objeto(tipo: string, corpo: Uint8Array): string {
  const cabeca = codificador.encode(`${tipo} ${corpo.length}\0`);
  const tudo = new Uint8Array(cabeca.length + corpo.length);
  tudo.set(cabeca);
  tudo.set(corpo, cabeca.length);
  return hex(sha1(tudo));
}

export interface ArquivoNoGit { modo: '100644' | '100755'; hash: string; conteudo: string; binario?: boolean }
type Arvore = Record<string, ArquivoNoGit>;

/** A árvore do git: as pastas por dentro, cada entrada com o modo, o nome e os 20 bytes do hash. */
function hashDaArvore(arquivos: Arvore, prefixo = ''): string {
  const filhos = new Map<string, { pasta: boolean }>();
  for (const caminho of Object.keys(arquivos)) {
    if (!caminho.startsWith(prefixo)) continue;
    const resto = caminho.slice(prefixo.length);
    const i = resto.indexOf('/');
    filhos.set(i < 0 ? resto : resto.slice(0, i), { pasta: i >= 0 });
  }
  /* A ordem do git compara a pasta como se o nome terminasse em barra. */
  const nomes = [...filhos.keys()].sort((a, b) => porByte(filhos.get(a)!.pasta ? `${a}/` : a, filhos.get(b)!.pasta ? `${b}/` : b));
  const partes: Uint8Array[] = [];
  for (const nome of nomes) {
    const pasta = filhos.get(nome)!.pasta;
    const h = pasta ? hashDaArvore(arquivos, `${prefixo}${nome}/`) : arquivos[`${prefixo}${nome}`].hash;
    partes.push(codificador.encode(`${pasta ? '40000' : arquivos[`${prefixo}${nome}`].modo} ${nome}\0`));
    partes.push(Uint8Array.from(h.match(/../g)!, x => parseInt(x, 16)));
  }
  const corpo = new Uint8Array(partes.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of partes) { corpo.set(p, o); o += p.length; }
  return objeto('tree', corpo);
}

/* ── O repositório ────────────────────────────────────────────────────────── */

export interface CommitNoGit {
  hash: string;
  pai: string | null;
  arquivos: Arvore;
  mensagem: string;
  autor: string;
  email: string;
  /** Segundos desde 1970. */
  quando: number;
}

export interface RepositorioNoGit {
  raiz: string;
  ramo: string;
  /** O commit em que o ramo está, ou null antes do primeiro. */
  cabeca: string | null;
  commits: Record<string, CommitNoGit>;
  indice: Arvore;
  remotos: Record<string, string>;
  /** O ramo do remoto que este acompanha, depois do push -u. */
  acompanha?: { remoto: string; ramo: string };
  /** O que se sabe do remoto: ramo → commit, como o origin/main do git. */
  doRemoto: Record<string, string>;
  /** Nasceu de um clone: o log decorado mostra também o origin/HEAD. */
  clonado?: boolean;
}

/** Um repositório do GitHub: o que chegou nele, e a pasta de onde se clona. */
export interface RepositorioRemoto {
  url: string;
  ramos: Record<string, string>;
  commits: Record<string, CommitNoGit>;
}

export interface Empurrao { remoto: RepositorioRemoto; ramo: string; antes: string | null; depois: string }

export interface EstadoDoGit {
  repositorios: RepositorioNoGit[];
  /** Os endereços que existem no GitHub, e o que cada um já recebeu. */
  remotos: Record<string, RepositorioRemoto>;
  /** O que acontece no GitHub depois de um push: a esteira roda. */
  aoEmpurrar?: (e: Empurrao) => void;
}

export const novoEstadoDoGit = (urls: string[] = []): EstadoDoGit => ({
  repositorios: [],
  remotos: Object.fromEntries(urls.map(u => [u, { url: u, ramos: {}, commits: {} }])),
});

/** A identidade do .gitconfig da casa, como o git a lê. */
function lerConfig(sis: Sistema, casa: string): { nome?: string; email?: string; ramoPadrao?: string } {
  const t = acharSh(sis.disco, `${casa}/.gitconfig`)?.conteudo ?? '';
  const r: { nome?: string; email?: string; ramoPadrao?: string } = {};
  let secao = '';
  for (const l of t.split('\n')) {
    const s = /^\s*\[([^\]\s]+)\]\s*$/.exec(l);
    if (s) { secao = s[1].toLowerCase(); continue; }
    const kv = /^\s*([A-Za-z]+)\s*=\s*(.*?)\s*$/.exec(l);
    if (!kv) continue;
    const k = `${secao}.${kv[1].toLowerCase()}`;
    if (k === 'user.name') r.nome = kv[2];
    if (k === 'user.email') r.email = kv[2];
    if (k === 'init.defaultbranch') r.ramoPadrao = kv[2];
  }
  return r;
}

function acharRepositorio(g: EstadoDoGit, cwd: string): RepositorioNoGit | undefined {
  return g.repositorios.filter(r => cwd === r.raiz || cwd.startsWith(`${r.raiz}/`)).sort((a, b) => b.raiz.length - a.raiz.length)[0];
}

/** A pasta de trabalho: os arquivos que o git enxerga, com o que ele ignora já tirado. */
function trabalho(sis: Sistema, r: RepositorioNoGit): { arquivos: Arvore; ignorado: (c: string) => boolean } {
  const regras = ignorados(acharSh(sis.disco, `${r.raiz}/.gitignore`)?.conteudo);
  const arquivos: Arvore = {};
  percorrer(sis.disco, r.raiz, (caminho, no) => {
    if (no.tipo !== 'arquivo') return;
    const rel = caminho.slice(r.raiz.length + 1);
    if (rel === '.git' || rel.startsWith('.git/')) return;
    arquivos[rel] = { modo: no.modo & 0o100 ? '100755' : '100644', hash: objeto('blob', bytesDe(no)), conteudo: no.conteudo ?? '', binario: no.binario };
  });
  return { arquivos, ignorado: c => estaIgnorado(regras, c) };
}

const arvoreDaCabeca = (r: RepositorioNoGit): Arvore => (r.cabeca ? r.commits[r.cabeca].arquivos : {});

/* ── A conta de linhas que o commit escreve ───────────────────────────────── */

const linhas = (t: string) => (t === '' ? [] : t.replace(/\n$/, '').split('\n'));

/** Quantas linhas entram e saem: o diff mínimo, pela maior subsequência comum. */
function mudancas(antes: string, depois: string): { mais: number; menos: number } {
  const a = linhas(antes), b = linhas(depois);
  const m = a.length, n = b.length;
  let ant = new Array<number>(n + 1).fill(0);
  for (let i = 1; i <= m; i++) {
    const cur = new Array<number>(n + 1).fill(0);
    for (let j = 1; j <= n; j++) cur[j] = a[i - 1] === b[j - 1] ? ant[j - 1] + 1 : Math.max(ant[j], cur[j - 1]);
    ant = cur;
  }
  const comum = ant[n];
  return { mais: n - comum, menos: m - comum };
}

/* ── Os comandos ──────────────────────────────────────────────────────────── */

interface Saidas { out: (t: string) => void; err: (t: string) => void; terminal: boolean }

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
const curto = (h: string) => h.slice(0, 7);

function relativoAoCwd(rel: string, r: RepositorioNoGit, cwd: string): string {
  const deCwd = cwd === r.raiz ? '' : cwd.slice(r.raiz.length + 1);
  if (!deCwd) return rel;
  if (rel.startsWith(`${deCwd}/`)) return rel.slice(deCwd.length + 1);
  return `${'../'.repeat(deCwd.split('/').length)}${rel}`;
}

const FORA_DE_REPOSITORIO = 'fatal: not a git repository (or any of the parent directories): .git\n';

function init(g: EstadoDoGit, sis: Sistema, cwd: string, args: string[], s: Saidas, casa: string): number {
  const alvo = absoluto(cwd, args.find(a => !a.startsWith('-')) ?? '.');
  const ja = g.repositorios.find(r => r.raiz === alvo);
  const quieto = args.includes('-q') || args.includes('--quiet');
  if (ja) { if (!quieto) s.out(`Reinitialized existing Git repository in ${alvo}/.git/\n`); return 0; }
  if (!acharSh(sis.disco, alvo)) porNo(sis, alvo, pastaSh({}, sis.agora));
  const cfg = lerConfig(sis, casa);
  const ramo = cfg.ramoPadrao ?? 'master';
  porNo(sis, `${alvo}/.git`, pastaSh({
    HEAD: arquivoSh(`ref: refs/heads/${ramo}\n`, sis.agora),
    config: arquivoSh('[core]\n\trepositoryformatversion = 0\n\tfilemode = true\n\tbare = false\n\tlogallrefupdates = true\n', sis.agora),
  }, sis.agora));
  g.repositorios.push({ raiz: alvo, ramo, cabeca: null, commits: {}, indice: {}, remotos: {}, doRemoto: {} });
  if (!cfg.ramoPadrao) {
    s.err(['Using \'master\' as the name for the initial branch. This default branch name',
      'is subject to change. To configure the initial branch name to use in all',
      'of your new repositories, which will suppress this warning, call:', '',
      '\tgit config --global init.defaultBranch <name>', '',
      'Names commonly chosen instead of \'master\' are \'main\', \'trunk\' and',
      '\'development\'. The just-created branch can be renamed via this command:', '',
      '\tgit branch -m <name>'].map(l => `hint: ${l}`).join('\n') + '\n');
  }
  if (!quieto) s.out(`Initialized empty Git repository in ${alvo}/.git/\n`);
  return 0;
}

interface Comparacao {
  preparados: { tipo: 'new file' | 'modified' | 'deleted'; caminho: string }[];
  naoPreparados: { tipo: 'modified' | 'deleted'; caminho: string }[];
  novos: string[];
}

function comparar(sis: Sistema, r: RepositorioNoGit): Comparacao {
  const cabeca = arvoreDaCabeca(r);
  const { arquivos, ignorado } = trabalho(sis, r);
  const c: Comparacao = { preparados: [], naoPreparados: [], novos: [] };
  for (const p of [...new Set([...Object.keys(cabeca), ...Object.keys(r.indice)])].sort(porByte)) {
    const h = cabeca[p], i = r.indice[p];
    if (!h && i) c.preparados.push({ tipo: 'new file', caminho: p });
    else if (h && !i) c.preparados.push({ tipo: 'deleted', caminho: p });
    else if (h && i && (h.hash !== i.hash || h.modo !== i.modo)) c.preparados.push({ tipo: 'modified', caminho: p });
  }
  for (const p of Object.keys(r.indice).sort(porByte)) {
    const w = arquivos[p];
    if (!w) c.naoPreparados.push({ tipo: 'deleted', caminho: p });
    else if (w.hash !== r.indice[p].hash || w.modo !== r.indice[p].modo) c.naoPreparados.push({ tipo: 'modified', caminho: p });
  }
  for (const p of Object.keys(arquivos).sort(porByte)) if (!r.indice[p] && !ignorado(p)) c.novos.push(p);
  return c;
}

/** Os não acompanhados como o status os lista: a pasta que só tem coisa nova aparece uma vez, com a barra. */
function novosNoStatus(novos: string[], r: RepositorioNoGit): string[] {
  const acompanhados = Object.keys(r.indice);
  const r2 = new Set<string>();
  for (const p of novos) {
    const partes = p.split('/');
    let mostrado = p;
    for (let i = 1; i < partes.length; i++) {
      const pasta = `${partes.slice(0, i).join('/')}/`;
      if (!acompanhados.some(a => a.startsWith(pasta))) { mostrado = pasta; break; }
    }
    r2.add(mostrado);
  }
  return [...r2].sort(porByte);
}

const ROTULO: Record<string, string> = { 'new file': 'new file:   ', modified: 'modified:   ', deleted: 'deleted:    ' };

function frente(r: RepositorioNoGit): { linhas: string[] } {
  if (!r.acompanha) return { linhas: [] };
  const nome = `${r.acompanha.remoto}/${r.acompanha.ramo}`;
  const deLa = r.doRemoto[r.acompanha.ramo];
  let n = 0;
  for (let h = r.cabeca; h && h !== deLa; h = r.commits[h].pai) n++;
  if (!n) return { linhas: [`Your branch is up to date with '${nome}'.`] };
  return { linhas: [`Your branch is ahead of '${nome}' by ${plural(n, 'commit', 'commits')}.`, '  (use "git push" to publish your local commits)'] };
}

function status(sis: Sistema, r: RepositorioNoGit, cwd: string, args: string[], s: Saidas): number {
  const c = comparar(sis, r);
  const rel = (p: string) => relativoAoCwd(p, r, cwd);
  if (args.includes('-s') || args.includes('--short')) {
    const todos = new Map<string, [string, string]>();
    for (const p of c.preparados) todos.set(p.caminho, [p.tipo === 'new file' ? 'A' : p.tipo === 'deleted' ? 'D' : 'M', ' ']);
    for (const p of c.naoPreparados) { const x = todos.get(p.caminho) ?? [' ', ' ']; x[1] = p.tipo === 'deleted' ? 'D' : 'M'; todos.set(p.caminho, x); }
    const out = [...todos].sort(([a], [b]) => porByte(a, b)).map(([p, [x, y]]) => `${x}${y} ${rel(p)}`);
    for (const p of novosNoStatus(c.novos, r)) out.push(`?? ${rel(p)}`);
    if (out.length) s.out(`${out.join('\n')}\n`);
    return 0;
  }
  /* Cada bloco termina numa linha vazia: o do ramo que acompanha, o "No commits yet" e cada seção. */
  const o: string[] = [`On branch ${r.ramo}`];
  const f = frente(r).linhas;
  if (f.length) o.push(...f, '');
  if (!r.cabeca) o.push('', 'No commits yet', '');
  if (c.preparados.length) {
    o.push('Changes to be committed:', r.cabeca ? '  (use "git restore --staged <file>..." to unstage)' : '  (use "git rm --cached <file>..." to unstage)');
    for (const p of c.preparados) o.push(`\t${ROTULO[p.tipo]}${rel(p.caminho)}`);
    o.push('');
  }
  if (c.naoPreparados.length) {
    o.push('Changes not staged for commit:',
      c.naoPreparados.some(p => p.tipo === 'deleted') ? '  (use "git add/rm <file>..." to update what will be committed)' : '  (use "git add <file>..." to update what will be committed)',
      '  (use "git restore <file>..." to discard changes in working directory)');
    for (const p of c.naoPreparados) o.push(`\t${ROTULO[p.tipo]}${rel(p.caminho)}`);
    o.push('');
  }
  const novos = novosNoStatus(c.novos, r);
  if (novos.length) {
    o.push('Untracked files:', '  (use "git add <file>..." to include in what will be committed)');
    for (const p of novos) o.push(`\t${rel(p)}`);
    o.push('');
  }
  if (c.preparados.length) { /* com algo preparado, o status não escreve a frase do fim */ }
  else if (c.naoPreparados.length) o.push('no changes added to commit (use "git add" and/or "git commit -a")');
  else if (novos.length) o.push('nothing added to commit but untracked files present (use "git add" to track)');
  else if (!r.cabeca) o.push('nothing to commit (create/copy files and use "git add" to track)');
  else o.push('nothing to commit, working tree clean');
  s.out(`${o.join('\n')}\n`);
  return 0;
}

function add(sis: Sistema, r: RepositorioNoGit, cwd: string, args: string[], s: Saidas): number {
  const forcar = args.includes('-f') || args.includes('--force');
  const tudo = args.includes('-A') || args.includes('--all');
  const caminhos = args.filter(a => !a.startsWith('-'));
  if (!caminhos.length && !tudo) {
    s.err('Nothing specified, nothing added.\nhint: Maybe you wanted to say \'git add .\'?\nhint: Turn this message off by running\nhint: "git config advice.addEmptyPathspec false"\n');
    return 0;
  }
  const { arquivos, ignorado } = trabalho(sis, r);
  const alvos = tudo ? [''] : caminhos.map(c => {
    const a = absoluto(cwd, c);
    return a === r.raiz ? '' : a.startsWith(`${r.raiz}/`) ? a.slice(r.raiz.length + 1) : null;
  });
  const recusados: string[] = [];
  for (let i = 0; i < alvos.length; i++) {
    const alvo = alvos[i];
    if (alvo === null) { s.err(`fatal: ${caminhos[i]}: '${caminhos[i]}' is outside repository at '${r.raiz}'\n`); return 128; }
    const dentro = (p: string) => alvo === '' || p === alvo || p.startsWith(`${alvo}/`);
    const daqui = Object.keys(arquivos).filter(dentro);
    const doIndice = Object.keys(r.indice).filter(dentro);
    if (!daqui.length && !doIndice.length) { s.err(`fatal: pathspec '${caminhos[i]}' did not match any files\n`); return 128; }
    for (const p of daqui) {
      if (!r.indice[p] && ignorado(p) && !forcar) {
        /* O ignorado só é recusado quando foi pedido pelo nome; dentro de uma pasta, ele é pulado calado. */
        if (p === alvo) recusados.push(relativoAoCwd(p, r, cwd));
        continue;
      }
      r.indice[p] = arquivos[p];
    }
    for (const p of doIndice) if (!arquivos[p]) delete r.indice[p];
  }
  if (recusados.length) {
    s.err(`The following paths are ignored by one of your .gitignore files:\n${recusados.join('\n')}\nhint: Use -f if you really want to add them.\nhint: Turn this message off by running\nhint: "git config advice.addIgnoredFile false"\n`);
    return 1;
  }
  return 0;
}

/** A mensagem como o git a guarda: sem os espaços do fim de cada linha, sem as linhas vazias das pontas. */
function limparMensagem(partes: string[]): string {
  const t = partes.join('\n\n').split('\n').map(l => l.replace(/\s+$/, '')).join('\n').replace(/^\n+|\n+$/g, '').replace(/\n{3,}/g, '\n\n');
  return t;
}

function commit(g: EstadoDoGit, sis: Sistema, r: RepositorioNoGit, cwd: string, args: string[], s: Saidas, casa: string): number {
  const mensagens: string[] = [];
  let todos = false;
  let quieto = false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-q' || a === '--quiet') quieto = true;
    else if (a === '-m' || a === '--message') {
      if (i + 1 >= args.length) { s.err("error: switch `m' requires a value\n"); return 129; }
      mensagens.push(args[++i]);
    } else if (/^-[amq]+$/.test(a)) {
      if (a.includes('a')) todos = true;
      if (a.includes('q')) quieto = true;
      if (a.includes('m')) { if (i + 1 >= args.length) { s.err("error: switch `m' requires a value\n"); return 129; } mensagens.push(args[++i]); }
    } else if (a.startsWith('--message=')) mensagens.push(a.slice(10));
    else if (a === '--all') todos = true;
    else { s.err(`[simulador] a opção ${a} do git commit não faz parte deste laboratório.\n`); return 1; }
  }
  if (todos) {
    const { arquivos } = trabalho(sis, r);
    for (const p of Object.keys(r.indice)) {
      if (arquivos[p]) r.indice[p] = arquivos[p];
      else delete r.indice[p];
    }
  }
  const cabeca = arvoreDaCabeca(r);
  const c = comparar(sis, r);
  if (!c.preparados.length) {
    status(sis, r, cwd, [], { ...s, out: t => s.out(t) });
    return 1;
  }
  if (!mensagens.length) {
    s.err('[simulador] sem o -m, o git abriria um editor para a mensagem. Escreva-a na linha: git commit -m "o que mudou"\n');
    return 1;
  }
  const mensagem = limparMensagem(mensagens);
  if (!mensagem) { s.err('Aborting commit due to empty commit message.\n'); return 1; }
  const cfg = lerConfig(sis, casa);
  if (!cfg.nome || !cfg.email) {
    s.err('Author identity unknown\n\n*** Please tell me who you are.\n\nRun\n\n  git config --global user.email "you@example.com"\n  git config --global user.name "Your Name"\n\nto set your account\'s default identity.\nOmit --global to set the identity only in this repository.\n\n');
    s.err(`fatal: unable to auto-detect email address (${sis.usuario}@clube.(none))\n`);
    return 128;
  }
  const arquivos = { ...r.indice };
  const arvore = hashDaArvore(arquivos);
  const assinatura = `${cfg.nome} <${cfg.email}> ${sis.agora} -0300`;
  const corpo = `tree ${arvore}\n${r.cabeca ? `parent ${r.cabeca}\n` : ''}author ${assinatura}\ncommitter ${assinatura}\n\n${mensagem}\n`;
  const hash = objeto('commit', codificador.encode(corpo));
  const raiz = !r.cabeca;
  r.commits[hash] = { hash, pai: r.cabeca, arquivos, mensagem, autor: cfg.nome, email: cfg.email, quando: sis.agora };
  r.cabeca = hash;
  let mais = 0, menos = 0;
  const modos: string[] = [];
  for (const { caminho: p } of c.preparados) {
    const antes = cabeca[p], depois = arquivos[p];
    const contar = (x?: ArquivoNoGit) => (x && !x.binario ? x.conteudo : '');
    const m = mudancas(contar(antes), contar(depois));
    mais += m.mais; menos += m.menos;
    if (!antes) modos.push(` create mode ${depois.modo} ${p}`);
    else if (!depois) modos.push(` delete mode ${antes.modo} ${p}`);
    else if (antes.modo !== depois.modo) modos.push(` mode change ${antes.modo} => ${depois.modo} ${p}`);
  }
  const partes = [plural(c.preparados.length, 'file changed', 'files changed')];
  if (mais || !menos) partes.push(plural(mais, 'insertion(+)', 'insertions(+)'));
  if (menos || !mais) partes.push(plural(menos, 'deletion(-)', 'deletions(-)'));
  if (!quieto) s.out(`[${r.ramo}${raiz ? ' (root-commit)' : ''} ${curto(hash)}] ${mensagem.split('\n')[0]}\n ${partes.join(', ')}\n${modos.length ? `${modos.join('\n')}\n` : ''}`);
  void g;
  return 0;
}

const DIAS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MESES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** A data do log, no fuso de quem fez o commit: o computador do clube está em -0300. */
function dataDoLog(quando: number): string {
  const d = new Date((quando - 3 * 3600) * 1000);
  const dois = (n: number) => String(n).padStart(2, '0');
  return `${DIAS[d.getUTCDay()]} ${MESES[d.getUTCMonth()]} ${d.getUTCDate()} ${dois(d.getUTCHours())}:${dois(d.getUTCMinutes())}:${dois(d.getUTCSeconds())} ${d.getUTCFullYear()} -0300`;
}

function log(r: RepositorioNoGit, args: string[], s: Saidas): number {
  if (!r.cabeca) { s.err(`fatal: your current branch '${r.ramo}' does not have any commits yet\n`); return 128; }
  const umaLinha = args.includes('--oneline');
  const decorar = args.includes('--decorate') || (s.terminal && !args.includes('--no-decorate'));
  let limite = Infinity;
  for (let i = 0; i < args.length; i++) {
    const m = /^-(\d+)$/.exec(args[i]) ?? (args[i] === '-n' ? [args[i], args[i + 1]] : null);
    if (m) limite = Number(m[1]);
  }
  const marcas = (h: string) => {
    const m: string[] = [];
    if (h === r.cabeca) m.push(`HEAD -> ${r.ramo}`);
    for (const [ramo, c] of Object.entries(r.doRemoto)) if (c === h) m.push(`origin/${ramo}`);
    if (r.clonado && r.doRemoto.main === h) m.push('origin/HEAD');
    return decorar && m.length ? ` (${m.join(', ')})` : '';
  };
  const out: string[] = [];
  let n = 0;
  for (let h: string | null = r.cabeca; h && n < limite; h = r.commits[h].pai, n++) {
    const c = r.commits[h];
    if (umaLinha) out.push(`${curto(h)}${marcas(h)} ${c.mensagem.split('\n')[0]}`);
    else {
      if (out.length) out.push('');
      out.push(`commit ${h}${marcas(h)}`, `Author: ${c.autor} <${c.email}>`, `Date:   ${dataDoLog(c.quando)}`, '', ...c.mensagem.split('\n').map(l => `    ${l}`));
    }
  }
  s.out(`${out.join('\n')}\n`);
  return 0;
}

function remote(g: EstadoDoGit, r: RepositorioNoGit, args: string[], s: Saidas): number {
  const [sub, nome, url] = args;
  if (!sub) { if (Object.keys(r.remotos).length) s.out(`${Object.keys(r.remotos).join('\n')}\n`); return 0; }
  if (sub === '-v') {
    s.out(Object.entries(r.remotos).map(([n, u]) => `${n}\t${u} (fetch)\n${n}\t${u} (push)\n`).join(''));
    return 0;
  }
  if (sub === 'add') {
    if (!nome || !url) { s.err('usage: git remote add [<options>] <name> <url>\n'); return 129; }
    if (r.remotos[nome]) { s.err(`error: remote ${nome} already exists.\n`); return 3; }
    r.remotos[nome] = url;
    return 0;
  }
  if (sub === 'set-url') {
    if (!r.remotos[nome]) { s.err(`error: No such remote '${nome}'\n`); return 2; }
    r.remotos[nome] = url;
    return 0;
  }
  if (sub === 'remove' || sub === 'rm') {
    if (!r.remotos[nome]) { s.err(`error: No such remote: '${nome}'\n`); return 2; }
    delete r.remotos[nome];
    return 0;
  }
  void g;
  s.err(`[simulador] o "git remote ${sub}" não faz parte deste laboratório.\n`);
  return 1;
}

function push(g: EstadoDoGit, r: RepositorioNoGit, args: string[], s: Saidas): number {
  const montante = args.includes('-u') || args.includes('--set-upstream');
  const quieto = args.includes('-q') || args.includes('--quiet');
  const posicionais = args.filter(a => !a.startsWith('-'));
  let remoto = posicionais[0];
  let ramo = posicionais[1];
  if (!remoto) {
    if (r.acompanha) { remoto = r.acompanha.remoto; ramo = r.acompanha.ramo; }
    else if (!Object.keys(r.remotos).length) {
      s.err('fatal: No configured push destination.\nEither specify the URL from the command-line or configure a remote repository using\n\n    git remote add <name> <url>\n\nand then push using the remote name\n\n    git push <name>\n\n');
      return 128;
    } else {
      s.err(`fatal: The current branch ${r.ramo} has no upstream branch.\nTo push the current branch and set the remote as upstream, use\n\n    git push --set-upstream origin ${r.ramo}\n\nTo have this happen automatically for branches without a tracking\nupstream, see 'push.autoSetupRemote' in 'git help config'.\n\n`);
      return 128;
    }
  }
  ramo ??= r.ramo;
  const url = r.remotos[remoto];
  if (!url) {
    s.err(`fatal: '${remoto}' does not appear to be a git repository\nfatal: Could not read from remote repository.\n\nPlease make sure you have the correct access rights\nand the repository exists.\n`);
    return 128;
  }
  const destino = g.remotos[url] ?? g.remotos[`${url}.git`] ?? g.remotos[url.replace(/\.git$/, '')];
  if (!destino) {
    s.err(`remote: Repository not found.\nfatal: repository '${url.replace(/\.git$/, '')}/' not found\n`);
    return 128;
  }
  if (ramo !== r.ramo || !r.cabeca) {
    s.err(`error: src refspec ${ramo} does not match any\nerror: failed to push some refs to '${url}'\n`);
    return 1;
  }
  const antes = destino.ramos[ramo] ?? null;
  if (antes === r.cabeca) {
    if (!quieto) s.err('Everything up-to-date\n');
    if (montante) { r.acompanha = { remoto, ramo }; if (!quieto) s.out(`branch '${ramo}' set up to track '${remoto}/${ramo}'.\n`); }
    return 0;
  }
  /* Só se empurra o que continua a história do remoto: o commit dele precisa estar na corrente daqui. */
  let continua = antes === null;
  for (let h: string | null = r.cabeca; h && !continua; h = r.commits[h].pai) if (h === antes) continua = true;
  if (!continua) {
    s.err(`To ${url}\n ! [rejected]        ${ramo} -> ${ramo} (fetch first)\nerror: failed to push some refs to '${url}'\nhint: Updates were rejected because the remote contains work that you do not\nhint: have locally. This is usually caused by another repository pushing to\nhint: the same ref. If you want to integrate the remote changes, use\nhint: 'git pull' before pushing again.\nhint: See the 'Note about fast-forwards' in 'git push --help' for details.\n`);
    return 1;
  }
  for (let h: string | null = r.cabeca; h && h !== antes; h = r.commits[h].pai) destino.commits[h] = r.commits[h];
  destino.ramos[ramo] = r.cabeca;
  r.doRemoto[ramo] = r.cabeca;
  if (!quieto) s.err(`To ${url}\n${antes ? `   ${curto(antes)}..${curto(r.cabeca)}  ${ramo} -> ${ramo}` : ` * [new branch]      ${ramo} -> ${ramo}`}\n`);
  if (montante) { r.acompanha = { remoto, ramo }; if (!quieto) s.out(`branch '${ramo}' set up to track '${remoto}/${ramo}'.\n`); }
  g.aoEmpurrar?.({ remoto: destino, ramo, antes, depois: r.cabeca });
  return 0;
}

function rmCached(sis: Sistema, r: RepositorioNoGit, cwd: string, args: string[], s: Saidas): number {
  if (!args.includes('--cached')) { s.err('[simulador] sem o --cached, o git rm apagaria o arquivo também. Este laboratório só tira do índice: git rm --cached <arquivo>\n'); return 1; }
  const caminhos = args.filter(a => !a.startsWith('-'));
  for (const c of caminhos) {
    const a = absoluto(cwd, c);
    const rel = a.slice(r.raiz.length + 1);
    if (!r.indice[rel]) { s.err(`fatal: pathspec '${c}' did not match any files\n`); return 128; }
  }
  for (const c of caminhos) {
    const rel = absoluto(cwd, c).slice(r.raiz.length + 1);
    delete r.indice[rel];
    s.out(`rm '${rel}'\n`);
  }
  void sis;
  return 0;
}

/* ── clone e pull, para o servidor da CC-IE003 ─────────────────────────────── */

/** O endereço como o git o mostra no "From": sem o ".git" do fim. */
const semPontoGit = (url: string) => url.replace(/\.git$/, '');

function remotoDe(g: EstadoDoGit, url: string): RepositorioRemoto | undefined {
  return g.remotos[url] ?? g.remotos[`${url}.git`] ?? g.remotos[url.replace(/\.git$/, '')];
}

/** Escreve uma árvore numa pasta, criando as pastas do caminho. */
function escreverArquivo(sis: Sistema, raiz: string, rel: string, a: ArquivoNoGit) {
  let pasta = raiz;
  for (const p of rel.split('/').slice(0, -1)) {
    pasta += `/${p}`;
    if (!acharSh(sis.disco, pasta)) porNo(sis, pasta, pastaSh({}, sis.agora));
  }
  porNo(sis, `${raiz}/${rel}`, { ...arquivoSh(a.conteudo, sis.agora, a.modo === '100755' ? 0o755 : 0o644), binario: a.binario });
}

function apagarArquivo(sis: Sistema, raiz: string, rel: string) {
  const partes = rel.split('/');
  const pai = acharSh(sis.disco, [raiz, ...partes.slice(0, -1)].join('/'));
  if (pai?.filhos) delete pai.filhos[partes[partes.length - 1]];
  /* A pasta que ficou vazia sai junto: o git não guarda pasta. */
  for (let i = partes.length - 1; i > 0; i--) {
    const caminho = [raiz, ...partes.slice(0, i)].join('/');
    const no = acharSh(sis.disco, caminho);
    if (!no || Object.keys(no.filhos ?? {}).length) break;
    const avo = acharSh(sis.disco, [raiz, ...partes.slice(0, i - 1)].join('/'));
    if (avo?.filhos) delete avo.filhos[partes[i - 1]];
  }
}

/**
 * O `git clone` de um repositório do GitHub simulado. A pasta nasce com os
 * arquivos do último commit e já acompanha o origin/main — que é o que faz o
 * `git pull` do servidor funcionar sem configurar nada.
 */
function clone(g: EstadoDoGit, sis: Sistema, cwd: string, args: string[], s: Saidas): number {
  const quieto = args.includes('-q') || args.includes('--quiet');
  const [url, dir] = args.filter(a => !a.startsWith('-'));
  if (!url) { s.err('fatal: You must specify a repository to clone.\n\nusage: git clone [<options>] [--] <repo> [<dir>]\n'); return 129; }
  const nome = dir ?? semPontoGit(url).replace(/\/+$/, '').split('/').pop()!;
  const alvo = absoluto(cwd, nome);
  const ja = acharSh(sis.disco, alvo);
  if (ja && (ja.tipo !== 'pasta' || Object.keys(ja.filhos ?? {}).length)) {
    s.err(`fatal: destination path '${nome}' already exists and is not an empty directory.\n`);
    return 128;
  }
  if (!quieto) s.err(`Cloning into '${nome}'...\n`);
  const remoto = remotoDe(g, url);
  if (!remoto) {
    /* O GitHub responde ao repositório que não existe como responde ao privado: pedindo login. */
    const m = /^(https:\/\/[^/]+)/.exec(url);
    s.err(m ? `fatal: could not read Username for '${m[1]}': terminal prompts disabled\n` : `fatal: repository '${url}' does not exist\n`);
    return 128;
  }
  porNo(sis, alvo, pastaSh({}, sis.agora));
  porNo(sis, `${alvo}/.git`, pastaSh({ HEAD: arquivoSh('ref: refs/heads/main\n', sis.agora) }, sis.agora));
  const cabeca = remoto.ramos.main ?? null;
  const r: RepositorioNoGit = {
    raiz: alvo, ramo: 'main', cabeca, commits: { ...remoto.commits }, indice: {}, remotos: { origin: url },
    acompanha: cabeca ? { remoto: 'origin', ramo: 'main' } : undefined, doRemoto: cabeca ? { main: cabeca } : {}, clonado: true,
  };
  g.repositorios.push(r);
  if (!cabeca) { s.err('warning: You appear to have cloned an empty repository.\n'); return 0; }
  const arvore = remoto.commits[cabeca].arquivos;
  for (const [rel, a] of Object.entries(arvore)) escreverArquivo(sis, alvo, rel, a);
  r.indice = { ...arvore };
  return 0;
}

/** O diffstat do merge: o nome, o número de linhas e a barrinha de + e -. */
function diffstat(antes: Arvore, depois: Arvore): string[] {
  const caminhos = [...new Set([...Object.keys(antes), ...Object.keys(depois)])]
    .filter(p => antes[p]?.hash !== depois[p]?.hash || antes[p]?.modo !== depois[p]?.modo).sort(porByte);
  const conta = (x?: ArquivoNoGit) => (x && !x.binario ? x.conteudo : '');
  const mud = caminhos.map(p => ({ p, ...mudancas(conta(antes[p]), conta(depois[p])) }));
  const largNome = Math.max(...caminhos.map(p => p.length));
  const maior = Math.max(...mud.map(m => m.mais + m.menos));
  const largNum = String(maior).length;
  const barra = Math.min(40, 80 - largNome - largNum - 6);
  const escala = (n: number) => (maior > barra && n ? Math.max(1, Math.floor((n * barra) / maior)) : n);
  const out = mud.map(m => {
    const total = m.mais + m.menos;
    const g = `${'+'.repeat(escala(m.mais))}${'-'.repeat(escala(m.menos))}`;
    return ` ${m.p.padEnd(largNome)} | ${String(total).padStart(largNum)}${g ? ` ${g}` : ''}`;
  });
  const mais = mud.reduce((n, m) => n + m.mais, 0), menos = mud.reduce((n, m) => n + m.menos, 0);
  const partes = [plural(caminhos.length, 'file changed', 'files changed')];
  if (mais || !menos) partes.push(plural(mais, 'insertion(+)', 'insertions(+)'));
  if (menos || !mais) partes.push(plural(menos, 'deletion(-)', 'deletions(-)'));
  out.push(` ${partes.join(', ')}`);
  for (const p of caminhos) {
    if (!antes[p]) out.push(` create mode ${depois[p].modo} ${p}`);
    else if (!depois[p]) out.push(` delete mode ${antes[p].modo} ${p}`);
  }
  return out;
}

/**
 * O `git pull` de quem só recebe: busca o que chegou no GitHub e avança, se
 * der para avançar. O servidor nunca faz commit, então o caso de verdade é o
 * avanço — e os dois tropeços que param ele: o arquivo do repositório mexido
 * à mão no servidor, e o arquivo novo do repositório com o mesmo nome de um
 * que alguém criou ali sem commitar. Os dois param antes de mexer em nada,
 * como no git: o arquivo de configuração que ninguém acompanha (o `.env`)
 * fica onde está.
 */
function pull(g: EstadoDoGit, sis: Sistema, r: RepositorioNoGit, s: Saidas): number {
  if (!r.acompanha) {
    s.err(`There is no tracking information for the current branch.\nPlease specify which branch you want to merge with.\nSee git-pull(1) for details.\n\n    git pull <remote> <branch>\n\nIf you wish to set tracking information for this branch you can do so with:\n\n    git branch --set-upstream-to=origin/<branch> ${r.ramo}\n\n`);
    return 1;
  }
  const url = r.remotos[r.acompanha.remoto];
  const remoto = url ? remotoDe(g, url) : undefined;
  if (!remoto) {
    s.err(`remote: Repository not found.\nfatal: repository '${semPontoGit(url ?? '')}/' not found\n`);
    return 128;
  }
  const novo = remoto.ramos[r.acompanha.ramo] ?? null;
  const conhecido = r.doRemoto[r.acompanha.ramo] ?? null;
  if (novo && novo !== conhecido) {
    for (const [h, c] of Object.entries(remoto.commits)) r.commits[h] ??= c;
    s.err(`From ${semPontoGit(url)}\n   ${conhecido ? curto(conhecido) : '0000000'}..${curto(novo)}  ${r.acompanha.ramo.padEnd(10)} -> ${r.acompanha.remoto}/${r.acompanha.ramo}\n`);
    r.doRemoto[r.acompanha.ramo] = novo;
  }
  if (!novo || novo === r.cabeca) { s.out('Already up to date.\n'); return 0; }
  let avanca = !r.cabeca;
  for (let h: string | null = novo; h && !avanca; h = r.commits[h].pai) if (h === r.cabeca) avanca = true;
  if (!avanca) {
    s.err(['hint: You have divergent branches and need to specify how to reconcile them.', 'hint: You can do so by running one of the following commands sometime before', 'hint: your next pull:', 'hint:', 'hint:   git config pull.rebase false  # merge', 'hint:   git config pull.rebase true   # rebase', 'hint:   git config pull.ff only       # fast-forward only', 'hint:', 'hint: You can replace "git config" with "git config --global" to set a default', 'hint: preference for all repositories. You can also pass --rebase, --no-rebase,', 'hint: or --ff-only on the command line to override the configured default per', 'hint: invocation.', 'fatal: Need to specify how to reconcile divergent branches.'].join('\n') + '\n');
    return 128;
  }
  const antes = arvoreDaCabeca(r);
  const depois = remoto.commits[novo].arquivos;
  const atualizando = `Updating ${r.cabeca ? curto(r.cabeca) : '0000000'}..${curto(novo)}\n`;
  const { arquivos: naPasta } = trabalho(sis, r);
  const mudam = [...new Set([...Object.keys(antes), ...Object.keys(depois)])].filter(p => antes[p]?.hash !== depois[p]?.hash).sort(porByte);
  const mexidos = mudam.filter(p => antes[p] && (naPasta[p]?.hash !== antes[p].hash || r.indice[p]?.hash !== antes[p].hash));
  const atropelados = mudam.filter(p => !antes[p] && naPasta[p] && naPasta[p].hash !== depois[p]?.hash);
  if (mexidos.length || atropelados.length) {
    /* Num cano o "Updating" sai depois do erro: a saída padrão espera o buffer, e a de erro não. */
    if (s.terminal) s.out(atualizando);
    if (mexidos.length) s.err(`error: Your local changes to the following files would be overwritten by merge:\n${mexidos.map(p => `\t${p}\n`).join('')}Please commit your changes or stash them before you merge.\n`);
    if (atropelados.length) s.err(`error: The following untracked working tree files would be overwritten by merge:\n${atropelados.map(p => `\t${p}\n`).join('')}Please move or remove them before you merge.\n`);
    s.err('Aborting\n');
    if (!s.terminal) s.out(atualizando);
    return 1;
  }
  for (const p of mudam) {
    if (depois[p]) escreverArquivo(sis, r.raiz, p, depois[p]);
    else apagarArquivo(sis, r.raiz, p);
  }
  r.cabeca = novo;
  r.indice = { ...depois };
  s.out(`${atualizando}Fast-forward\n${diffstat(antes, depois).join('\n')}\n`);
  return 0;
}

const USO = `usage: git [-v | --version] [-h | --help] [-C <path>] [-c <name>=<value>]
           [--exec-path[=<path>]] [--html-path] [--man-path] [--info-path]
           [-p | --paginate | -P | --no-pager] [--no-replace-objects] [--bare]
           [--git-dir=<path>] [--work-tree=<path>] [--namespace=<name>]
           [--config-env=<name>=<envvar>] <command> [<args>]
`;

/** O `git`, como programa do bash da CC-IE002. */
export function programaGit(g: EstadoDoGit, casa: string): (args: string[], fds: Fds, sh: Shell) => number {
  return (args, fds, sh) => {
    const s: Saidas = { out: t => fds[1].escrever(t), err: t => fds[2].escrever(t), terminal: fds[1].ehTerminal };
    const [sub, ...resto] = args;
    if (!sub) { s.out(USO); return 1; }
    if (sub === '--version' || sub === 'version') { s.out('git version 2.43.0\n'); return 0; }
    if (sub === 'init') return init(g, sh.sis, sh.cwd, resto, s, casa);
    if (sub === 'clone') return clone(g, sh.sis, sh.cwd, resto, s);
    const r = acharRepositorio(g, sh.cwd);
    const precisa = ['status', 'add', 'commit', 'log', 'remote', 'push', 'rm', 'pull'];
    if (precisa.includes(sub) && !r) { s.err(FORA_DE_REPOSITORIO); return 128; }
    switch (sub) {
      case 'status': return status(sh.sis, r!, sh.cwd, resto, s);
      case 'add': return add(sh.sis, r!, sh.cwd, resto, s);
      case 'commit': return commit(g, sh.sis, r!, sh.cwd, resto, s, casa);
      case 'log': return log(r!, resto, s);
      case 'remote': return remote(g, r!, resto, s);
      case 'push': return push(g, r!, resto, s);
      case 'rm': return rmCached(sh.sis, r!, sh.cwd, resto, s);
      case 'pull': return pull(g, sh.sis, r!, s);
      default:
        if (['diff', 'fetch', 'checkout', 'switch', 'branch', 'merge', 'restore', 'reset', 'show', 'stash', 'tag', 'config', 'rebase'].includes(sub)) {
          s.err(`[simulador] o "git ${sub}" existe no git de verdade, mas ainda não neste laboratório.\n`);
          return 1;
        }
        s.err(`git: '${sub}' is not a git command. See 'git --help'.\n`);
        return 1;
    }
  };
}

/** O que o remoto tem no ramo, como uma pasta: é de onde a esteira e "outra pessoa" partem. */
export function arquivosDoRemoto(r: RepositorioRemoto, ramo = 'main'): Arvore | null {
  const h = r.ramos[ramo];
  return h ? r.commits[h].arquivos : null;
}
