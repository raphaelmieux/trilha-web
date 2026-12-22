import { parseDocument, isMap, isScalar, isSeq, type Node as NoDoYaml } from 'yaml';
import { bashC } from './bashSimulado';
import { arquivoSh, pastaSh, porNo, type Sistema } from './bashSistema';
import { novoDocker, type Imagem } from './dockerEstado';
import { programasDoDocker } from './dockerSimulado';
import type { Contexto } from './dockerProcessos';
import type { ArquivoNoGit } from './gitNoBash';
import { curlNaRede } from './curlNaRede';
import type { Internet, Maquina } from './internet';
import { programasDoSsh, type Programas } from './sshSimulado';

/**
 * A esteira do GitHub Actions, para o requisito 6 da CC-IE002: um fluxo que
 * verifica o código a cada push e diz o resultado.
 *
 * Quem a escreve é a pessoa, em `.github/workflows/<nome>.yml`, e é por isso
 * que a esteira precisa ler o arquivo como o GitHub lê: o `on:` decide se o
 * push dispara, o `runs-on:` diz a máquina, e cada passo é uma ação (`uses:`)
 * ou um script (`run:`). O script roda no bash da CC-IE002, com o Docker,
 * como o GitHub o roda — `bash -eo pipefail`: o primeiro comando que falha
 * para o passo, e o passo que falha para o trabalho.
 *
 * Três decisões erram calado se invertidas:
 *
 * - **sem o checkout, a pasta está vazia.** A máquina do GitHub não tem o
 *   repositório até a ação `actions/checkout` trazê-lo, e o `docker build .`
 *   de um fluxo sem ela não acha Dockerfile nenhum. É o erro do primeiro
 *   fluxo de todo mundo;
 * - **a máquina é nova a cada execução.** Nada do que a execução anterior
 *   construiu sobrevive: nem a imagem, nem o volume;
 * - **a verificação roda dentro da imagem.** A máquina do GitHub tem Python,
 *   mas esta esteira não o simula fora de um contêiner — e o que se verifica
 *   é a imagem que vai ser entregue, e não um Python que ela não tem. O
 *   `python` solto diz isso, marcado como limite do simulador.
 */

export interface PassoDaExecucao {
  nome: string;
  estado: 'sucesso' | 'falha' | 'pulado';
  log: string;
}

export interface TrabalhoDaExecucao {
  id: string;
  nome: string;
  /** `pulado` é o trabalho que esperava outro (`needs:`) e o outro não passou. */
  estado: 'sucesso' | 'falha' | 'pulado';
  passos: PassoDaExecucao[];
}

export interface ExecucaoDaEsteira {
  numero: number;
  /** O name: do fluxo, ou o caminho do arquivo quando não há. */
  fluxo: string;
  arquivo: string;
  commit: string;
  mensagem: string;
  estado: 'sucesso' | 'falha';
  trabalhos: TrabalhoDaExecucao[];
  /** O arquivo do fluxo não se lê: o GitHub mostra a execução falha, sem trabalho nenhum. */
  erro?: string;
}

export const DONO_DO_REPOSITORIO = 'pioneiros';
export const NOME_DO_REPOSITORIO = 'almoxarifado';
export const URL_DO_REPOSITORIO = `https://github.com/${DONO_DO_REPOSITORIO}/${NOME_DO_REPOSITORIO}.git`;
const AREA = `/home/runner/work/${NOME_DO_REPOSITORIO}/${NOME_DO_REPOSITORIO}`;

/* ── Ler o fluxo como o GitHub lê ─────────────────────────────────────────── */

type Mapa = Record<string, unknown>;
const mapa = (x: unknown): Mapa => (x && typeof x === 'object' && !Array.isArray(x) ? x as Mapa : {});

/** A linha de um nó do YAML, para a mensagem de erro dizer onde. */
function linhaDe(texto: string, no: NoDoYaml | null | undefined): number {
  const pos = no?.range?.[0] ?? 0;
  return texto.slice(0, pos).split('\n').length;
}

function colunaDe(texto: string, no: NoDoYaml | null | undefined): number {
  const pos = no?.range?.[0] ?? 0;
  return pos - texto.lastIndexOf('\n', pos - 1);
}

/** Os eventos do on:, nas três formas que o GitHub aceita: o nome, a lista e o mapa. */
function disparaNoPush(on: unknown, ramo: string): boolean {
  if (on === 'push') return true;
  if (Array.isArray(on)) return on.includes('push');
  const m = mapa(on);
  if (!('push' in m)) return false;
  const push = mapa(m.push);
  const ramos = push.branches;
  if (!Array.isArray(ramos)) return true;
  return ramos.some(r => {
    const re = new RegExp(`^${String(r).replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*/g, '.*').replace(/\*/g, '[^/]*')}$`);
    return re.test(ramo);
  });
}

interface FluxoLido { nome: string; dados: Mapa; erro?: string; texto: string }

function lerFluxo(caminho: string, texto: string): FluxoLido {
  const doc = parseDocument(texto, { uniqueKeys: true });
  const invalido = (linha: number, detalhe: string): FluxoLido => ({ nome: caminho, dados: {}, texto, erro: `Invalid workflow file: ${caminho}#L${linha}\n${detalhe}` });
  if (doc.errors.length) {
    const e = doc.errors[0];
    return invalido(e.linePos?.[0]?.line ?? 1, `You have an error in your yaml syntax on line ${e.linePos?.[0]?.line ?? 1}`);
  }
  const raiz = doc.contents;
  if (!isMap(raiz)) return invalido(1, 'The workflow is not valid. Unexpected value');
  const dados = mapa(doc.toJS());
  const nome = typeof dados.name === 'string' ? dados.name : caminho;
  if (!('on' in dados)) return invalido(1, `The workflow is not valid. ${caminho} (Line: 1, Col: 1): Required property is missing: on`);
  if (!('jobs' in dados)) return invalido(1, `The workflow is not valid. ${caminho} (Line: 1, Col: 1): Required property is missing: jobs`);
  const jobs = raiz.get('jobs', true);
  if (!isMap(jobs) || !jobs.items.length) return invalido(linhaDe(texto, jobs as NoDoYaml), `The workflow is not valid. ${caminho} (Line: ${linhaDe(texto, jobs as NoDoYaml)}, Col: ${colunaDe(texto, jobs as NoDoYaml)}): Unexpected value ''`);
  for (const par of jobs.items) {
    const trabalho = par.value as NoDoYaml;
    if (!isMap(trabalho)) return invalido(linhaDe(texto, trabalho), `The workflow is not valid. ${caminho} (Line: ${linhaDe(texto, trabalho)}, Col: ${colunaDe(texto, trabalho)}): Unexpected value`);
    if (!trabalho.has('runs-on')) return invalido(linhaDe(texto, trabalho), `The workflow is not valid. ${caminho} (Line: ${linhaDe(texto, trabalho)}, Col: ${colunaDe(texto, trabalho)}): Required property is missing: runs-on`);
    const passos = trabalho.get('steps', true);
    if (!isSeq(passos)) return invalido(linhaDe(texto, trabalho), `The workflow is not valid. ${caminho} (Line: ${linhaDe(texto, trabalho)}, Col: ${colunaDe(texto, trabalho)}): Required property is missing: steps`);
    for (const p of passos.items) {
      if (!isMap(p)) return invalido(linhaDe(texto, p as NoDoYaml), `The workflow is not valid. ${caminho} (Line: ${linhaDe(texto, p as NoDoYaml)}, Col: ${colunaDe(texto, p as NoDoYaml)}): Unexpected value '${isScalar(p) ? String(p.value) : ''}'`);
      if (!p.has('run') && !p.has('uses')) {
        return invalido(linhaDe(texto, p as NoDoYaml), `The workflow is not valid. ${caminho} (Line: ${linhaDe(texto, p as NoDoYaml)}, Col: ${colunaDe(texto, p as NoDoYaml)}): Required property is missing: run`);
      }
    }
  }
  const expr = expressaoInvalida(caminho, texto);
  if (expr) return { nome, dados: {}, texto, erro: expr };
  const jobsJs = mapa(dados.jobs);
  for (const par of jobs.items) {
    const id = String(isScalar(par.key) ? par.key.value : par.key);
    for (const n of necessidades(mapa(jobsJs[id]))) {
      if (!(n in jobsJs)) {
        const no = (par.value as unknown as { get: (k: string, f: boolean) => NoDoYaml }).get('needs', true);
        return invalido(linhaDe(texto, no), `The workflow is not valid. ${caminho} (Line: ${linhaDe(texto, no)}, Col: ${colunaDe(texto, no)}): Job '${id}' depends on unknown job '${n}'.`);
      }
    }
  }
  return { nome, dados, texto };
}

/** Os contextos que uma expressão pode citar num passo. */
const CONTEXTOS = new Set(['secrets', 'github', 'env', 'vars', 'needs', 'steps', 'job', 'runner', 'inputs', 'matrix', 'strategy']);
const EXPRESSAO = /\$\{\{\s*(.*?)\s*\}\}/g;

/**
 * O GitHub confere as expressões antes de rodar qualquer coisa: o
 * `${{ secret.CHAVE }}`, sem o s, reprova o arquivo inteiro com a linha. Sem
 * isso o passo rodaria com o texto vazio no lugar da chave, e o erro
 * apareceria lá na frente, no ssh, com cara de chave errada.
 */
function expressaoInvalida(caminho: string, texto: string): string | null {
  for (const m of texto.matchAll(EXPRESSAO)) {
    const nome = /^[A-Za-z_][\w-]*/.exec(m[1])?.[0];
    if (!nome || CONTEXTOS.has(nome) || ['true', 'false', 'null', 'success', 'failure', 'always', 'cancelled', 'contains', 'startsWith', 'endsWith', 'format', 'join', 'toJSON', 'fromJSON', 'hashFiles'].includes(nome)) continue;
    const antes = texto.slice(0, m.index);
    const linha = antes.split('\n').length;
    const coluna = m.index! - antes.lastIndexOf('\n');
    return `Invalid workflow file: ${caminho}#L${linha}\nThe workflow is not valid. ${caminho} (Line: ${linha}, Col: ${coluna}): Unrecognized named-value: '${nome}'. Located at position 1 within expression: ${m[1]}`;
  }
  return null;
}

/** Os trabalhos que este espera, nas duas formas do `needs:`. */
function necessidades(t: Mapa): string[] {
  const n = t.needs;
  if (typeof n === 'string') return [n];
  return Array.isArray(n) ? n.map(String) : [];
}

interface ContextoDaExpressao { segredos: Record<string, string>; github: Record<string, string>; env: Record<string, string> }

/** Troca cada `${{ ... }}` pelo valor, como o GitHub faz antes de o bash ver o script. */
function expandir(texto: string, c: ContextoDaExpressao): string {
  return texto.replace(EXPRESSAO, (_, corpo: string) => {
    const m = /^(secrets|github|env|vars)\.([\w-]+)$/.exec(corpo.trim());
    if (!m) return '';
    if (m[1] === 'secrets') return c.segredos[m[2]] ?? '';
    if (m[1] === 'github') return c.github[m[2]] ?? '';
    if (m[1] === 'env') return c.env[m[2]] ?? '';
    return '';
  });
}

/**
 * O valor de um segredo nunca aparece no log: vira `***`, linha por linha,
 * porque a chave de várias linhas sai no log uma linha de cada vez.
 */
function mascarar(log: string, segredos: Record<string, string>): string {
  const pedacos = Object.values(segredos).flatMap(v => [v, ...v.split('\n')]).map(v => v.trim()).filter(v => v.length >= 3);
  pedacos.sort((a, b) => b.length - a.length);
  let r = log;
  for (const p of pedacos) r = r.split(p).join('***');
  return r;
}

/* ── Rodar ────────────────────────────────────────────────────────────────── */

const MAQUINAS = ['ubuntu-latest', 'ubuntu-24.04', 'ubuntu-22.04'];

/** A máquina nova de cada trabalho: a pasta de trabalho vazia, o Docker com as imagens públicas. */
function maquinaDoRunner(agora: number): Sistema {
  const sis: Sistema = {
    disco: pastaSh({ home: pastaSh({ runner: pastaSh({}, agora) }, agora), tmp: pastaSh({}, agora, 0o777) }, agora),
    usuario: 'runner', agora, crontab: null, correio: [],
  };
  let caminho = '';
  for (const p of AREA.split('/').filter(Boolean)) {
    caminho += `/${p}`;
    porNo(sis, caminho, pastaSh({}, agora));
  }
  return sis;
}

function nomeDoPasso(p: Mapa): string {
  if (typeof p.name === 'string') return p.name;
  if (typeof p.uses === 'string') return `Run ${p.uses}`;
  const run = String(p.run ?? '');
  return `Run ${run.split('\n')[0]}`;
}

function ambienteDe(...fontes: unknown[]): Record<string, string> {
  const r: Record<string, string> = {};
  for (const f of fontes) for (const [k, v] of Object.entries(mapa(f))) r[k] = String(v);
  return r;
}

export interface Disparo {
  numero: number;
  ramo: string;
  commit: string;
  mensagem: string;
  arquivos: Record<string, ArquivoNoGit>;
  agora: number;
  /** Os segredos do repositório (Settings › Secrets and variables › Actions), pelo nome. */
  segredos?: Record<string, string>;
  /** A internet em que o runner está: é por ela que o passo de publicar entra no servidor. */
  rede?: { net: Internet; programasDe: (m: Maquina) => Programas };
}

/** Os fluxos que este push dispara, cada um com a sua execução. */
export function rodarAEsteira(d: Disparo, ctx: Contexto, imagens: Imagem[]): ExecucaoDaEsteira[] {
  const fluxos = Object.keys(d.arquivos).filter(c => /^\.github\/workflows\/[^/]+\.ya?ml$/.test(c)).sort();
  const execucoes: ExecucaoDaEsteira[] = [];
  for (const arquivo of fluxos) {
    const lido = lerFluxo(arquivo, d.arquivos[arquivo].conteudo);
    const base = { numero: d.numero + execucoes.length, fluxo: lido.nome, arquivo, commit: d.commit, mensagem: d.mensagem.split('\n')[0] };
    if (lido.erro) { execucoes.push({ ...base, estado: 'falha', trabalhos: [], erro: lido.erro }); continue; }
    if (!disparaNoPush(lido.dados.on, d.ramo)) continue;
    const trabalhos: TrabalhoDaExecucao[] = [];
    const jobs = mapa(lido.dados.jobs);
    const feitos = new Map<string, TrabalhoDaExecucao>();
    /* Cada trabalho espera os do needs:; o que esperava um que não passou é pulado. */
    const pendentes = Object.keys(jobs);
    while (pendentes.length) {
      const k = pendentes.findIndex(id => necessidades(mapa(jobs[id])).every(n => feitos.has(n)));
      if (k < 0) break;
      const [id] = pendentes.splice(k, 1);
      const t = mapa(jobs[id]);
      const r = necessidades(t).every(n => feitos.get(n)!.estado === 'sucesso')
        ? rodarTrabalho(id, t, lido.dados, d, ctx, imagens)
        : { id, nome: typeof t.name === 'string' ? t.name : id, estado: 'pulado' as const, passos: [] };
      feitos.set(id, r);
      trabalhos.push(r);
    }
    execucoes.push({ ...base, estado: trabalhos.every(t => t.estado !== 'falha') ? 'sucesso' : 'falha', trabalhos });
  }
  return execucoes;
}

function rodarTrabalho(id: string, t: Mapa, fluxo: Mapa, d: Disparo, ctx: Contexto, imagens: Imagem[]): TrabalhoDaExecucao {
  const nome = typeof t.name === 'string' ? t.name : id;
  const maquina = String(t['runs-on']);
  const passos: PassoDaExecucao[] = [];
  if (!MAQUINAS.includes(maquina)) {
    return { id, nome, estado: 'falha', passos: [{ nome: 'Set up job', estado: 'falha', log: `[simulador] esta esteira só tem máquinas Ubuntu: ${MAQUINAS.join(', ')}. O runs-on pede ${maquina}.\n` }] };
  }
  let sis = maquinaDoRunner(d.agora);
  const docker = novoDocker(sis, imagens);
  const externos: Programas = { ...programasDoDocker(docker, ctx) };
  if (d.rede) {
    /* O runner sai para a internet com um endereço da Azure, e ninguém entra nele. */
    const runner: Maquina = { nome: 'fv-az1873-512', ip: '20.172.3.15', sis, docker, publica: false };
    Object.assign(externos, programasDoSsh(d.rede.net, runner, d.rede.programasDe), {
      curl: (a: string[], f: Parameters<Programas[string]>[1], sh: Parameters<Programas[string]>[2]) => { runner.sis = sh.sis; return curlNaRede(d.rede!.net, runner, ctx, a, f, sh); },
    });
    const ssh = externos.ssh, scp = externos.scp, kg = externos['ssh-keygen'], ks = externos['ssh-keyscan'];
    for (const [n, f] of Object.entries({ ssh, scp, 'ssh-keygen': kg, 'ssh-keyscan': ks })) {
      externos[n] = (a, fd, sh) => { runner.sis = sh.sis; return f(a, fd, sh); };
    }
  }
  const segredos = d.segredos ?? {};
  const github = { sha: d.commit, ref_name: d.ramo, repository: `${DONO_DO_REPOSITORIO}/${NOME_DO_REPOSITORIO}`, workspace: AREA, actor: DONO_DO_REPOSITORIO };
  passos.push({ nome: 'Set up job', estado: 'sucesso', log: `Runner Image: ${maquina}\n` });
  let falhou = false;
  for (const passo of (Array.isArray(t.steps) ? t.steps : []).map(mapa)) {
    const nomeP = nomeDoPasso(passo);
    if (falhou) { passos.push({ nome: nomeP, estado: 'pulado', log: '' }); continue; }
    if (typeof passo.uses === 'string') {
      const acao = passo.uses;
      if (/^actions\/checkout@v[2-5]$/.test(acao)) {
        for (const [c, a] of Object.entries(d.arquivos)) {
          const caminho = `${AREA}/${c}`;
          let pasta = AREA;
          for (const p of c.split('/').slice(0, -1)) { pasta += `/${p}`; porNo(sis, pasta, pastaSh({}, d.agora)); }
          porNo(sis, caminho, { ...arquivoSh(a.conteudo, d.agora, a.modo === '100755' ? 0o755 : 0o644), binario: a.binario });
        }
        passos.push({ nome: nomeP, estado: 'sucesso', log: `Syncing repository: ${DONO_DO_REPOSITORIO}/${NOME_DO_REPOSITORIO}\nChecking out the ref\n/usr/bin/git log -1 --format=%H\n${d.commit}\n` });
        continue;
      }
      passos.push({ nome: nomeP, estado: 'falha', log: `[simulador] a ação ${acao} existe no GitHub, mas não nesta esteira. Daqui se usa o actions/checkout, e o resto se faz com o Docker, num run:.\n` });
      falhou = true;
      continue;
    }
    const envBruto = ambienteDe(fluxo.env, t.env, passo.env);
    const env = Object.fromEntries(Object.entries(envBruto).map(([k, v]) => [k, expandir(v, { segredos, github, env: envBruto })]));
    const script = expandir(String(passo.run ?? ''), { segredos, github, env });
    const exportar = Object.entries({ CI: 'true', GITHUB_ACTIONS: 'true', GITHUB_SHA: d.commit, GITHUB_REF_NAME: d.ramo, GITHUB_WORKSPACE: AREA, ...env })
      .map(([k, v]) => `export ${k}=${aspas(v)}`).join('\n');
    const pasta = typeof passo['working-directory'] === 'string' ? `${AREA}/${passo['working-directory']}` : AREA;
    const semPython = /(^|[\s;&|(])(python3?|pip3?)(\s|$)/m.test(script.replace(/docker[^\n]*/g, ''));
    const r = bashC(sis, pasta, `${exportar}\nset -eo pipefail\n${script}`, { externos });
    sis = r.sistema;
    docker.host = sis;
    let log = mascarar(r.trechos.map(x => x.texto).join(''), segredos);
    if (r.codigo === 127 && semPython && /python3?: command not found|pip3?: command not found/.test(log)) {
      log += '[simulador] a máquina do GitHub tem Python, mas esta esteira roda as verificações dentro da imagem: docker run --rm <imagem> python -m unittest\n';
    }
    if (docker.primeiroPlano || docker.composeNaFrente) {
      passos.push({ nome: nomeP, estado: 'falha', log: `${log}Error: The job running on runner GitHub Actions 2 has exceeded the maximum execution time of 360 minutes.\n` });
      falhou = true;
      continue;
    }
    if (r.codigo !== 0) log += `Error: Process completed with exit code ${r.codigo}.\n`;
    passos.push({ nome: nomeP, estado: r.codigo === 0 ? 'sucesso' : 'falha', log });
    if (r.codigo !== 0) falhou = true;
  }
  passos.push({ nome: 'Complete job', estado: falhou ? 'pulado' : 'sucesso', log: 'Cleaning up orphan processes\n' });
  return { id, nome, estado: falhou ? 'falha' : 'sucesso', passos };
}

const aspas = (v: string) => `'${v.replace(/'/g, `'\\''`)}'`;
