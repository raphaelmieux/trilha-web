import { parseDocument, isMap, isScalar, isSeq, type Document, type YAMLMap } from 'yaml';
import { absoluto, acharSh, type Sistema } from './bashSistema';

/**
 * O arquivo do `docker compose` da CC-IE002: ler o YAML, conferir o que o
 * compose confere e escrever as mesmas recusas que o Compose 5.7.1 escreve.
 *
 * O YAML é lido pela biblioteca `yaml` (ISC), e as mensagens são as do go-yaml
 * que o compose usa: "found character that cannot start any token" para o
 * tab, "mapping values are not allowed in this context" para o recuo a mais.
 * É a primeira coisa que a lição de YAML mostra — o arquivo que parece certo
 * e o programa que recusa —, e uma mensagem nossa no lugar da do compose
 * ensinaria a reconhecer o que o computador do clube não escreve.
 *
 * O que não vem do arquivo vem do ambiente: o `${SENHA}` lê a variável do
 * terminal e, sem ela, o `.env` da pasta do projeto. Sem nenhum dos dois, o
 * compose avisa e põe texto vazio — e é por isso que a senha esquecida não
 * derruba nada na hora: o banco recusa depois, longe de onde a variável
 * faltou.
 */

export interface DependenciaDoServico { servico: string; condicao: 'service_started' | 'service_healthy' | 'service_completed_successfully' }

export interface ServicoDoCompose {
  nome: string;
  imagem?: string;
  build?: { contexto: string; dockerfile?: string };
  portas: string[];
  ambiente: [string, string | undefined][];
  envFile: string[];
  volumes: string[];
  dependeDe: DependenciaDoServico[];
  command?: string[];
  entrypoint?: string[];
  workdir?: string;
  saude?: { teste: string[]; intervalo: number; tentativas: number };
  nomeDoContainer?: string;
}

export interface ProjetoDoCompose {
  nome: string;
  arquivo: string;
  pasta: string;
  servicos: ServicoDoCompose[];
  volumes: string[];
  avisos: string[];
}

export type Leitura = ProjetoDoCompose | { erro: string; avisos: string[] };

const NOMES_DO_ARQUIVO = ['compose.yaml', 'compose.yml', 'docker-compose.yaml', 'docker-compose.yml'];

const CHAVES_DO_TOPO = new Set(['version', 'name', 'services', 'volumes', 'networks', 'configs', 'secrets', 'include']);
const CHAVES_DO_SERVICO = new Set([
  'image', 'build', 'ports', 'environment', 'env_file', 'volumes', 'depends_on', 'command', 'entrypoint', 'working_dir',
  'healthcheck', 'restart', 'container_name', 'networks', 'expose', 'stdin_open', 'tty', 'labels', 'hostname', 'user',
  'deploy', 'profiles', 'pull_policy', 'init', 'extra_hosts', 'logging', 'platform',
]);

/** O nome do projeto: a pasta em minúsculas, só com letra, número, hífen e sublinhado. */
export function nomeDoProjeto(pasta: string): string {
  const base = pasta.split('/').filter(Boolean).pop() ?? 'default';
  return base.toLowerCase().replace(/[^a-z0-9_-]/g, '').replace(/^[_-]+/, '') || 'default';
}

/* ── As mensagens do go-yaml ──────────────────────────────────────────────── */

function linhaDe(doc: Document, offset: number): number {
  const fonte = String((doc as unknown as { source?: string }).source ?? '');
  return fonte.slice(0, offset).split('\n').length;
}

/** A chave repetida: o go-yaml diz onde ela apareceu primeiro, e o compose diz em qual bloco do topo. */
function chaveRepetida(texto: string, linha: number): string | null {
  const linhas = texto.split('\n');
  const atual = linhas[linha - 1] ?? '';
  const m = /^(\s*)([^\s:#][^:]*?)\s*:/.exec(atual);
  if (!m) return null;
  const [, recuo, chave] = m;
  for (let i = linha - 2; i >= 0; i--) {
    const l = linhas[i];
    if (!l.trim() || l.trim().startsWith('#')) continue;
    const r = /^(\s*)/.exec(l)![1];
    if (r.length < recuo.length) break;
    if (r.length === recuo.length && new RegExp(`^\\s*${chave.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*:`).test(l)) {
      if (!recuo.length) return `yaml: construct errors: line ${linha}: mapping key "${chave}" already defined at line ${i + 1}`;
      let topo = 1;
      for (let k = i; k >= 0; k--) if (/^\S/.test(linhas[k])) { topo = k + 1; break; }
      return `\u0000yaml: construct errors: line ${topo}: line ${linha}: mapping key "${chave}" already defined at line ${i + 1}`;
    }
  }
  return null;
}

function erroDoYaml(texto: string, doc: Document, caminho: string): string | null {
  const tab = texto.split('\n').findIndex(l => /^\s*\t/.test(l));
  if (tab >= 0) return `yaml: line ${tab + 1}: found character that cannot start any token`;
  if (!doc.errors.length) return null;
  const e = doc.errors[0];
  const linha = e.linePos?.[0].line ?? linhaDe(doc, e.pos[0]);
  if (e.code === 'DUPLICATE_KEY') {
    const m = chaveRepetida(texto, linha);
    if (m) return m.startsWith('\u0000') ? `failed to parse ${caminho}: ${m.slice(1)}` : m;
  }
  if (e.code === 'BLOCK_AS_IMPLICIT_KEY' && /block sequence/.test(e.message)) return `yaml: line ${linha}: did not find expected key`;
  if (e.code === 'BLOCK_AS_IMPLICIT_KEY' || e.code === 'MULTILINE_IMPLICIT_KEY') {
    const fim = doc.errors.find(x => x.code === 'MULTILINE_IMPLICIT_KEY')?.linePos?.[1]?.line ?? linha + 1;
    return `yaml: line ${fim}: mapping values are not allowed in this context`;
  }
  if (e.code === 'MISSING_CHAR' && /quote/.test(e.message)) return `yaml: line ${linha}: found unexpected end of stream`;
  return `yaml: line ${linha}: did not find expected key`;
}

/* ── O ambiente e a interpolação ──────────────────────────────────────────── */

function lerDotEnv(texto: string): Record<string, string> {
  const r: Record<string, string> = {};
  for (const linha of texto.split('\n')) {
    const t = linha.trim();
    if (!t || t.startsWith('#')) continue;
    const i = t.indexOf('=');
    if (i < 0) continue;
    let v = t.slice(i + 1).trim();
    if (/^(["']).*\1$/.test(v)) v = v.slice(1, -1);
    r[t.slice(0, i).trim()] = v;
  }
  return r;
}

function interpolar(texto: string, vars: Record<string, string>, avisos: string[], faltaram: Set<string>): string {
  return texto.replace(/\$\$|\$\{([A-Za-z_][A-Za-z0-9_]*)(?:(:?[-?])([^}]*))?\}|\$([A-Za-z_][A-Za-z0-9_]*)/g, (todo, n1, op, padrao, n2) => {
    if (todo === '$$') return '$';
    const nome = n1 ?? n2;
    const v = vars[nome];
    if (op === ':-') return v ? v : padrao;
    if (op === '-') return v !== undefined ? v : padrao;
    if (v !== undefined) return v;
    if (!faltaram.has(nome)) {
      faltaram.add(nome);
      avisos.push(`The \\"${nome}\\" variable is not set. Defaulting to a blank string.`);
    }
    return '';
  });
}

function interpolarTudo(no: unknown, vars: Record<string, string>, avisos: string[], faltaram: Set<string>): unknown {
  if (typeof no === 'string') return interpolar(no, vars, avisos, faltaram);
  if (Array.isArray(no)) return no.map(x => interpolarTudo(x, vars, avisos, faltaram));
  if (no && typeof no === 'object') return Object.fromEntries(Object.entries(no).map(([k, v]) => [k, interpolarTudo(v, vars, avisos, faltaram)]));
  return no;
}

/* ── A leitura ────────────────────────────────────────────────────────────── */

function lista(v: unknown): string[] | undefined {
  if (v === undefined || v === null) return undefined;
  if (Array.isArray(v)) return v.map(String);
  /* O comando escrito como texto é partido como o shell partiria, sem shell nenhum. */
  return String(v).match(/"[^"]*"|'[^']*'|\S+/g)?.map(x => x.replace(/^(["'])(.*)\1$/, '$2')) ?? [];
}

function duracao(v: unknown, padrao: number): number {
  if (v === undefined) return padrao;
  const m = /^(\d+)(ms|s|m|h)?$/.exec(String(v));
  if (!m) return padrao;
  const n = Number(m[1]);
  return m[2] === 'm' ? n * 60 : m[2] === 'h' ? n * 3600 : m[2] === 'ms' ? Math.max(1, Math.round(n / 1000)) : n;
}

/** Acha o arquivo do projeto na pasta, na ordem em que o compose procura. */
export function acharArquivo(sis: Sistema, cwd: string, escolhido?: string): string | null {
  if (escolhido) return absoluto(cwd, escolhido);
  for (const n of NOMES_DO_ARQUIVO) {
    const c = absoluto(cwd, n);
    if (acharSh(sis.disco, c)?.tipo === 'arquivo') return c;
  }
  return null;
}

export function lerProjeto(sis: Sistema, cwd: string, ambiente: Record<string, string>, opcoes: { arquivo?: string; nome?: string } = {}): Leitura {
  const avisos: string[] = [];
  const caminho = acharArquivo(sis, cwd, opcoes.arquivo);
  if (!caminho) return { erro: 'no configuration file provided: not found', avisos };
  const no = acharSh(sis.disco, caminho);
  if (!no || no.tipo !== 'arquivo') return { erro: `open ${caminho}: no such file or directory`, avisos };
  const pasta = caminho.slice(0, caminho.lastIndexOf('/')) || '/';
  const texto = no.conteudo ?? '';
  if (!texto.trim()) return { erro: 'empty compose file', avisos };
  const doc = parseDocument(texto, { uniqueKeys: true });
  const ruim = erroDoYaml(texto, doc, caminho);
  if (ruim) return { erro: ruim, avisos };
  const dotEnv = acharSh(sis.disco, `${pasta}/.env`);
  const vars = { ...lerDotEnv(dotEnv?.tipo === 'arquivo' ? dotEnv.conteudo ?? '' : ''), ...ambiente };
  const faltaram = new Set<string>();
  const bruto = interpolarTudo(doc.toJS(), vars, avisos, faltaram) as Record<string, unknown> | null;
  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) return { erro: 'Top-level object must be a mapping', avisos };
  const validar = (msg: string) => ({ erro: `validating ${caminho}: ${msg}`, avisos });
  for (const k of Object.keys(bruto)) {
    if (!CHAVES_DO_TOPO.has(k) && !k.startsWith('x-')) return validar(` additional properties '${k}' not allowed`);
  }
  if ('version' in bruto) avisos.unshift(`${caminho}: the attribute \`version\` is obsolete, it will be ignored, please remove it to avoid potential confusion`);
  const servicosBrutos = (bruto.services ?? {}) as Record<string, unknown>;
  if (typeof servicosBrutos !== 'object' || Array.isArray(servicosBrutos)) return validar('services must be a mapping');
  const volumesDoTopo = Object.keys((bruto.volumes ?? {}) as Record<string, unknown>);
  const servicos: ServicoDoCompose[] = [];
  for (const [nome, v] of Object.entries(servicosBrutos)) {
    if (v !== null && (typeof v !== 'object' || Array.isArray(v))) return { erro: `services.${nome} must be a mapping`, avisos };
    const sv = (v ?? {}) as Record<string, unknown>;
    for (const k of Object.keys(sv)) {
      if (!CHAVES_DO_SERVICO.has(k) && !k.startsWith('x-')) return validar(`services.${nome}.${k} false schema`);
    }
    if (sv.ports !== undefined && !Array.isArray(sv.ports)) return validar(`services.${nome}.ports must be a array`);
    if (sv.volumes !== undefined && !Array.isArray(sv.volumes)) return validar(`services.${nome}.volumes must be a array`);
    if (sv.environment !== undefined && sv.environment !== null && typeof sv.environment !== 'object') return validar(`services.${nome}.environment must be a mapping`);
    const ambienteDoServico: [string, string | undefined][] = [];
    if (Array.isArray(sv.environment)) {
      for (const e of sv.environment.map(String)) {
        const i = e.indexOf('=');
        ambienteDoServico.push(i < 0 ? [e, undefined] : [e.slice(0, i), e.slice(i + 1)]);
      }
    } else if (sv.environment) {
      for (const [k, x] of Object.entries(sv.environment as Record<string, unknown>)) ambienteDoServico.push([k, x === null ? undefined : String(x)]);
    }
    let build: ServicoDoCompose['build'];
    if (typeof sv.build === 'string') build = { contexto: absoluto(pasta, sv.build) };
    else if (sv.build && typeof sv.build === 'object') {
      const b = sv.build as Record<string, unknown>;
      build = { contexto: absoluto(pasta, String(b.context ?? '.')), dockerfile: b.dockerfile ? String(b.dockerfile) : undefined };
    }
    const dep: DependenciaDoServico[] = [];
    if (Array.isArray(sv.depends_on)) for (const x of sv.depends_on) dep.push({ servico: String(x), condicao: 'service_started' });
    else if (sv.depends_on && typeof sv.depends_on === 'object') {
      for (const [k, x] of Object.entries(sv.depends_on as Record<string, { condition?: string }>)) {
        dep.push({ servico: k, condicao: (x?.condition ?? 'service_started') as DependenciaDoServico['condicao'] });
      }
    }
    let saude: ServicoDoCompose['saude'];
    if (sv.healthcheck && typeof sv.healthcheck === 'object') {
      const h = sv.healthcheck as Record<string, unknown>;
      const t = Array.isArray(h.test) ? h.test.map(String) : h.test !== undefined ? ['CMD-SHELL', String(h.test)] : [];
      saude = { teste: t, intervalo: duracao(h.interval, 30), tentativas: Number(h.retries ?? 3) };
    }
    servicos.push({
      nome,
      imagem: sv.image !== undefined ? String(sv.image) : undefined,
      build,
      portas: (sv.ports as unknown[] | undefined)?.map(String) ?? [],
      ambiente: ambienteDoServico,
      envFile: lista(sv.env_file) ?? [],
      volumes: (sv.volumes as unknown[] | undefined)?.map(String) ?? [],
      dependeDe: dep,
      command: lista(sv.command),
      entrypoint: lista(sv.entrypoint),
      workdir: sv.working_dir ? String(sv.working_dir) : undefined,
      saude,
      nomeDoContainer: sv.container_name ? String(sv.container_name) : undefined,
    });
  }
  for (const s of servicos) {
    if (!s.imagem && !s.build) return { erro: `service "${s.nome}" has neither an image nor a build context specified: invalid compose project`, avisos };
    for (const d of s.dependeDe) {
      if (!servicos.some(x => x.nome === d.servico)) return { erro: `service "${s.nome}" depends on undefined service "${d.servico}": invalid compose project`, avisos };
    }
    for (const v of s.volumes) {
      const origem = v.split(':')[0];
      if (v.includes(':') && !/^[./~]/.test(origem) && !volumesDoTopo.includes(origem)) {
        return { erro: `service "${s.nome}" refers to undefined volume ${origem}: invalid compose project`, avisos };
      }
    }
    for (const p of s.portas) {
      const partes = p.split('/')[0].split(':');
      if (partes.length > 2 && !/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.test(partes.slice(0, -2).join(':'))) return { erro: `invalid IP address: ${partes.slice(0, -2).join(':')}`, avisos };
    }
    for (const f of s.envFile) {
      const c = absoluto(pasta, f);
      if (acharSh(sis.disco, c)?.tipo !== 'arquivo') return { erro: `env file ${c} not found: stat ${c}: no such file or directory`, avisos };
    }
  }
  const nome = opcoes.nome ?? (typeof bruto.name === 'string' ? bruto.name : nomeDoProjeto(pasta));
  return { nome, arquivo: caminho, pasta, servicos, volumes: volumesDoTopo, avisos };
}

/** O serviço na ordem em que se cria: o de que outro depende vem antes dele. */
export function emOrdemDeDependencia(servicos: ServicoDoCompose[]): ServicoDoCompose[] {
  const feitos: ServicoDoCompose[] = [];
  const visitar = (s: ServicoDoCompose, caminho: Set<string>) => {
    if (feitos.includes(s) || caminho.has(s.nome)) return;
    caminho.add(s.nome);
    for (const d of s.dependeDe) visitar(servicos.find(x => x.nome === d.servico)!, caminho);
    feitos.push(s);
  };
  for (const s of [...servicos].sort((a, b) => (a.nome < b.nome ? -1 : 1))) visitar(s, new Set());
  return feitos;
}

export type { YAMLMap };
export { isMap, isScalar, isSeq };
