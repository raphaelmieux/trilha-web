import { absoluto, acharSh, clonarNo } from './bashSistema';
import { construir } from './dockerBuild';
import {
  comandoMostrado, criarRede, escreverLinhas, iniciar, ligar, lerPorta, pararContainer, portasMostradas, prepararVolumes, proximaPortaLivre,
  puxar, removerContainer, statusMostrado, type Saidas,
} from './dockerContainers';
import { acharImagem, comEtiqueta, duracaoHumana, idDoConteudo, novoId, tabela, type Container, type Docker, type Imagem, type Montagem, type PortaPublicada } from './dockerEstado';
import { executar, type Contexto } from './dockerProcessos';
import { emOrdemDeDependencia, lerProjeto, type ProjetoDoCompose, type ServicoDoCompose } from './composeArquivo';

/**
 * O `docker compose` da CC-IE002, conferido contra o Compose 5.7.1.
 *
 * O compose de verdade faz as operações em paralelo, e a ordem das linhas
 * muda de uma execução para outra: "site Started" sai ora antes, ora depois
 * de "banco Started". A conferência roda o compose com
 * `COMPOSE_PARALLEL_LIMIT=1`, que o faz terminar um recurso antes de começar
 * o seguinte, e o que sobra de sorteio — qual de dois irmãos vem primeiro —
 * a normalização ordena pelo nome. O simulador escreve essa forma, que é uma
 * das que o compose escreve.
 *
 * O projeto é o que os rótulos dizem: um contêiner pertence ao projeto pelo
 * nome dele e do serviço, como no compose, e não por estar numa lista nossa.
 * É por isso que o `docker compose down` numa pasta encontra o que o `up` de
 * ontem deixou.
 */

const linha = (s: Saidas, tipo: string, nome: string, verbo: string) => s.escrever(2, ` ${tipo} ${nome} ${verbo} \n`);

function avisar(d: Docker, s: Saidas, avisos: string[]) {
  const hora = new Date(d.agora * 1000).toISOString().replace(/\.\d+Z$/, 'Z');
  for (const a of avisos) s.escrever(2, `time="${hora}" level=warning msg="${a}"\n`);
}

const doProjeto = (d: Docker, p: string) => d.containers.filter(c => c.projeto?.nome === p);
const doServico = (d: Docker, p: string, servico: string) => doProjeto(d, p).filter(c => c.projeto!.servico === servico && !c.projeto!.umaVez);

/* ── O contêiner de um serviço ────────────────────────────────────────────── */

function imagemDoServico(p: ProjetoDoCompose, sv: ServicoDoCompose): string {
  return sv.imagem ? comEtiqueta(sv.imagem) : `${p.nome}-${sv.nome}:latest`;
}

/** O que, se mudar, faz o `up` recriar o contêiner: a imagem e a configuração. */
function assinatura(d: Docker, p: ProjetoDoCompose, sv: ServicoDoCompose, ambiente: string[]): string {
  const img = acharImagem(d, imagemDoServico(p, sv));
  return idDoConteudo(JSON.stringify([img?.id, sv.portas, ambiente, sv.volumes, sv.command, sv.entrypoint, sv.workdir, sv.saude]));
}

function lerEnvFile(texto: string): [string, string][] {
  const r: [string, string][] = [];
  for (const l of texto.split('\n')) {
    const t = l.trim();
    if (!t || t.startsWith('#') || !t.includes('=')) continue;
    const i = t.indexOf('=');
    r.push([t.slice(0, i), t.slice(i + 1)]);
  }
  return r;
}

function ambienteDoServico(d: Docker, p: ProjetoDoCompose, sv: ServicoDoCompose, img: Imagem, s: Saidas): string[] {
  let env = [...img.config.env];
  const definir = (k: string, v: string | undefined) => {
    env = env.filter(e => !e.startsWith(`${k}=`));
    if (v !== undefined) env.push(`${k}=${v}`);
  };
  for (const f of sv.envFile) {
    const no = acharSh(d.host.disco, absoluto(p.pasta, f));
    for (const [k, v] of lerEnvFile(no?.conteudo ?? '')) definir(k, v);
  }
  for (const [k, v] of sv.ambiente) definir(k, v ?? s.ambiente[k]);
  return env;
}

function montagensDoServico(d: Docker, p: ProjetoDoCompose, sv: ServicoDoCompose): Montagem[] {
  const ms: Montagem[] = [];
  for (const v of sv.volumes) {
    const partes = v.split(':');
    if (partes.length === 1) { ms.push({ tipo: 'volume', origem: novoId(d), destino: partes[0] }); continue; }
    const [origem, destino] = partes;
    if (/^[./~]/.test(origem)) ms.push({ tipo: 'bind', origem: absoluto(p.pasta, origem), destino });
    else ms.push({ tipo: 'volume', origem: `${p.nome}_${origem}`, destino });
  }
  return ms;
}

function criarContainer(d: Docker, p: ProjetoDoCompose, sv: ServicoDoCompose, img: Imagem, s: Saidas, umaVez?: { comando?: string[]; env?: string[] }): Container {
  let env = ambienteDoServico(d, p, sv, img, s);
  /* O -e do run vale por cima do que o arquivo diz, só para este contêiner. */
  for (const e of umaVez?.env ?? []) {
    const k = e.split('=')[0];
    env = [...env.filter(x => x.split('=')[0] !== k), e.includes('=') ? e : `${e}=${s.ambiente[e] ?? ''}`];
  }
  const portas: PortaPublicada[] = [];
  if (!umaVez) {
    for (const t of sv.portas) {
      const r = lerPorta(t);
      if (typeof r !== 'string') portas.push(r);
    }
    for (const x of portas) if (!x.host) x.host = proximaPortaLivre(d);
  }
  const ep = sv.entrypoint ?? img.config.entrypoint ?? [];
  const cmd = umaVez?.comando?.length ? umaVez.comando : sv.command ?? (sv.entrypoint ? [] : img.config.cmd ?? []);
  const id = novoId(d);
  const nome = umaVez ? `${p.nome}-${sv.nome}-run-${id.slice(0, 12)}` : sv.nomeDoContainer ?? `${p.nome}-${sv.nome}-1`;
  const c: Container = {
    id, nome, imagemId: img.id, imagemRef: sv.imagem ?? `${p.nome}-${sv.nome}`, argv: [...ep, ...cmd], env,
    workdir: sv.workdir ?? (img.config.workdir || '/'), portas, montagens: prepararVolumes(d, montagensDoServico(d, p, sv), img),
    estado: 'created', codigo: 0, criado: d.agora, iniciado: 0, terminado: 0, disco: clonarNo(img.disco), logs: [], rm: false,
    projeto: { nome: p.nome, servico: sv.nome, numero: 1, assinatura: assinatura(d, p, sv, env), umaVez: !!umaVez },
    saude: sv.saude && sv.saude.teste[0] !== 'NONE' ? { ...sv.saude } : undefined,
  };
  d.containers.unshift(c);
  const rede = d.redes.find(r => r.nome === `${p.nome}_default`)!;
  ligar(d, c, rede, [sv.nome, nome]);
  return c;
}

/* ── A saúde ──────────────────────────────────────────────────────────────── */

type Estado = 'starting' | 'healthy' | 'unhealthy';

/** O healthcheck roda dentro do contêiner, como um `exec`: o pg_isready existe no Postgres e não no nginx. */
function passa(d: Docker, c: Container, ctx: Contexto): boolean {
  const img = d.imagens.find(i => i.id === c.imagemId);
  if (!img || !c.saude) return false;
  const [modo, ...resto] = c.saude.teste;
  const argv = modo === 'CMD-SHELL' ? ['/bin/sh', '-c', resto.join(' ')] : modo === 'CMD' ? resto : c.saude.teste;
  if (!argv.length) return false;
  const r = executar(d, c, img.tipo, { argv, entrada: null, naFrente: false, exec: true }, ctx);
  return !r.naoAchou && r.codigo === 0;
}

export function saudeDe(d: Docker, c: Container, ctx: Contexto): Estado | undefined {
  if (!c.saude || c.estado !== 'running') return undefined;
  const passou = d.agora - c.iniciado;
  if (passou < c.saude.intervalo) return 'starting';
  if (passa(d, c, ctx)) return 'healthy';
  return passou >= c.saude.intervalo * c.saude.tentativas ? 'unhealthy' : 'starting';
}

/** Espera o contêiner ficar saudável: o relógio anda de intervalo em intervalo, até acertar ou cansar. */
function esperarSaude(d: Docker, c: Container, ctx: Contexto): Estado | 'sem-saude' | 'saiu' {
  if (c.estado !== 'running') return 'saiu';
  if (!c.saude) return 'sem-saude';
  for (let i = 0; i <= c.saude.tentativas; i++) {
    const e = saudeDe(d, c, ctx);
    if (e === 'healthy' || e === 'unhealthy') return e;
    d.agora = Math.max(d.agora, c.iniciado + c.saude.intervalo * (i + 1));
  }
  return saudeDe(d, c, ctx) ?? 'unhealthy';
}

/* ── O build ──────────────────────────────────────────────────────────────── */

/** O build que o compose manda ao BuildKit: a mesma saída do `docker build`, com o pedaço do bake na frente e o da procedência no fim, e na saída padrão. */
function construirServico(d: Docker, p: ProjetoDoCompose, sv: ServicoDoCompose, s: Saidas, ctx: Contexto): boolean {
  const ref = `${p.nome}-${sv.nome}`;
  linha(s, 'Image', ref, 'Building');
  const bake = `#1 [internal] load local bake definitions\n#1 reading from stdin ${400 + ref.length * 2}B done\n#1 DONE 0.0s\n\n`;
  if (acharSh(d.host.disco, sv.build!.contexto)?.tipo !== 'pasta') {
    s.escrever(1, bake.replace(/\n\n$/, '\n'));
    s.escrever(2, `unable to prepare context: path "${sv.build!.contexto}" not found\n\n`);
    return false;
  }
  const r = construir(d, {
    contexto: sv.build!.contexto, dockerfile: sv.build!.dockerfile ? absoluto(sv.build!.contexto, sv.build!.dockerfile) : undefined,
    nomeDoDockerfile: sv.build!.dockerfile, etiqueta: ref,
  }, ctx);
  const corpo = r.erro.replace(/^#0 building with .*\n\n/, '').replace(/^#(\d+)(?= )/gm, (_m, n: string) => `#${Number(n) + 1}`);
  if (r.codigo !== 0) {
    s.escrever(1, bake + corpo.replace(/^ERROR: failed to build: .*\n/m, ''));
    const m = /^ERROR: failed to build: (.*)$/m.exec(r.erro);
    s.escrever(2, `${m ? m[1] : 'failed to solve'}\n`);
    return false;
  }
  const ult = Math.max(...[...corpo.matchAll(/^#(\d+) /gm)].map(x => Number(x[1])));
  const avisos = /\n \d+ warnings? found[\s\S]*$/.exec(corpo)?.[0] ?? '';
  s.escrever(1, `${bake}${corpo.slice(0, corpo.length - avisos.length)}\n#${ult + 1} resolving provenance for metadata file\n#${ult + 1} DONE 0.0s\n${avisos}`);
  linha(s, 'Image', ref, 'Built');
  return true;
}

/** A imagem do serviço: a que já existe, a que se puxa do registro, ou a que se constrói. */
function garantirImagem(d: Docker, p: ProjetoDoCompose, sv: ServicoDoCompose, s: Saidas, ctx: Contexto, reconstruir: boolean): Imagem | null {
  const ref = imagemDoServico(p, sv);
  const tem = acharImagem(d, ref);
  if (tem && !(reconstruir && sv.build)) return tem;
  if (sv.build) return construirServico(d, p, sv, s, ctx) ? acharImagem(d, ref) ?? null : null;
  linha(s, 'Image', sv.imagem!, 'Pulling');
  const r = puxar(d, ref, { ...s, escrever: () => {} }, 2, false);
  if (r === 'nao-existe') {
    const msg = `failed to resolve reference "docker.io/library/${ref}": docker.io/library/${ref}: not found`;
    s.escrever(2, ` Image ${sv.imagem} Error ${msg}\nError response from daemon: ${msg}\n`);
    return null;
  }
  linha(s, 'Image', sv.imagem!, 'Pulled');
  return r;
}

/* ── up ───────────────────────────────────────────────────────────────────── */

/** `forcar` é o `--force-recreate`: recria mesmo sem nada mudado, que é como se testa o que sobrevive a um contêiner novo. */
interface Opcoes { detach: boolean; wait: boolean; build: boolean; forcar?: boolean; servicos: string[] }

function servicosPedidos(p: ProjetoDoCompose, nomes: string[]): ServicoDoCompose[] {
  if (!nomes.length) return p.servicos;
  const alvo = new Set<string>();
  const juntar = (n: string) => {
    if (alvo.has(n)) return;
    alvo.add(n);
    for (const dep of p.servicos.find(x => x.nome === n)?.dependeDe ?? []) juntar(dep.servico);
  };
  nomes.forEach(juntar);
  return p.servicos.filter(x => alvo.has(x.nome));
}

function up(d: Docker, p: ProjetoDoCompose, o: Opcoes, s: Saidas, ctx: Contexto): number {
  for (const n of o.servicos) if (!p.servicos.some(x => x.nome === n)) { s.escrever(2, `no such service: ${n}\n`); return 1; }
  const ordem = emOrdemDeDependencia(servicosPedidos(p, o.servicos));
  const imagens = new Map<string, Imagem>();
  for (const sv of ordem) {
    const img = garantirImagem(d, p, sv, s, ctx, o.build);
    if (!img) return 1;
    imagens.set(sv.nome, img);
  }
  const nomeDaRede = `${p.nome}_default`;
  if (!d.redes.some(r => r.nome === nomeDaRede)) {
    linha(s, 'Network', nomeDaRede, 'Creating');
    criarRede(d, nomeDaRede);
    linha(s, 'Network', nomeDaRede, 'Created');
  }
  for (const v of p.volumes) {
    const nome = `${p.nome}_${v}`;
    if (!d.volumes.some(x => x.nome === nome)) {
      linha(s, 'Volume', nome, 'Creating');
      d.volumes.push({ nome, criado: d.agora, dados: { tipo: 'pasta', filhos: {}, modo: 0o755, mtime: d.agora } });
      linha(s, 'Volume', nome, 'Created');
    }
  }
  /* Primeiro se cria (ou recria) tudo; depois se inicia, na ordem das dependências. */
  const alvo = new Map<string, Container>();
  const jaRodando = new Set<string>();
  for (const sv of ordem) {
    const img = imagens.get(sv.nome)!;
    const atual = doServico(d, p.nome, sv.nome)[0];
    const env = ambienteDoServico(d, p, sv, img, s);
    if (atual && !o.forcar && atual.projeto!.assinatura === assinatura(d, p, sv, env)) {
      alvo.set(sv.nome, atual);
      if (atual.estado === 'running') jaRodando.add(sv.nome);
      continue;
    }
    if (atual) {
      linha(s, 'Container', atual.nome, 'Recreate');
      pararContainer(d, atual);
      removerContainer(d, atual, false);
      const novo = criarContainer(d, p, sv, img, s);
      linha(s, 'Container', novo.nome, 'Recreated');
      alvo.set(sv.nome, novo);
      continue;
    }
    const nome = sv.nomeDoContainer ?? `${p.nome}-${sv.nome}-1`;
    linha(s, 'Container', nome, 'Creating');
    alvo.set(sv.nome, criarContainer(d, p, sv, img, s));
    linha(s, 'Container', nome, 'Created');
  }
  const naFrente = !o.detach;
  for (const sv of ordem) {
    const c = alvo.get(sv.nome)!;
    for (const dep of sv.dependeDe) {
      const dc = alvo.get(dep.servico);
      if (!dc || dep.condicao === 'service_started') continue;
      linha(s, 'Container', dc.nome, 'Waiting');
      if (dep.condicao === 'service_healthy') {
        const e = esperarSaude(d, dc, ctx);
        if (e === 'sem-saude') {
          s.escrever(2, ` Container ${dc.nome} Error dependency ${dep.servico} failed to start\n Container ${c.nome} not started: condition "service_healthy" of service "${dep.servico}" not met \ndependency failed to start: container ${dc.nome} has no healthcheck configured\n`);
          return 1;
        }
        if (e !== 'healthy') {
          s.escrever(2, ` Container ${dc.nome} Error dependency ${dep.servico} failed to start\ndependency failed to start: container ${dc.nome} is unhealthy\n`);
          return 1;
        }
        linha(s, 'Container', dc.nome, 'Healthy');
      } else if (dc.estado === 'running' || dc.codigo !== 0) {
        s.escrever(2, `service "${dep.servico}" didn't complete successfully: exit ${dc.codigo}\n`);
        return 1;
      } else linha(s, 'Container', dc.nome, 'Exited');
    }
    if (jaRodando.has(sv.nome)) { linha(s, 'Container', c.nome, 'Running'); continue; }
    linha(s, 'Container', c.nome, 'Starting');
    const img = imagens.get(sv.nome)!;
    const r = iniciar(d, c, img, s, ctx, naFrente, null);
    if (r.erroDoDaemon) {
      s.escrever(2, `Error response from daemon: ${r.erroDoDaemon}\n`);
      return 1;
    }
    linha(s, 'Container', c.nome, 'Started');
  }
  if (o.wait) {
    for (const sv of ordem) {
      const c = alvo.get(sv.nome)!;
      linha(s, 'Container', c.nome, 'Waiting');
      const e = esperarSaude(d, c, ctx);
      if (e === 'saiu') { s.escrever(2, `container ${c.nome} exited (${c.codigo})\n`); return 1; }
      if (e === 'unhealthy') { s.escrever(2, `container ${c.nome} is unhealthy\n`); return 1; }
      linha(s, 'Container', c.nome, 'Healthy');
    }
  }
  if (naFrente) {
    /* Preso ao terminal: os logs saem com o prefixo do serviço, cada um no canal em que o programa escreveu. */
    const prefixos = rotulos([...alvo.values()]);
    s.escrever(1, `Attaching to ${[...alvo.values()].map(c => prefixos.nome(c)).join(', ')}\n`);
    for (const c of [...alvo.values()].sort((a, b) => (a.nome < b.nome ? -1 : 1))) {
      for (const l of c.logs) for (const t of l.texto.replace(/\n$/, '').split('\n')) s.escrever(l.fd, `${prefixos.de(c)}${t}\n`);
    }
    d.composeNaFrente = { projeto: p.nome, containers: [...alvo.values()].map(c => c.id) };
  }
  return 0;
}

/** O rótulo de cada contêiner nos logs: o serviço e o número, alinhados pelo mais comprido. */
function rotulos(cs: Container[]) {
  const nome = (c: Container) => (c.projeto ? `${c.projeto.servico}-${c.projeto.numero}` : c.nome);
  const larg = Math.max(0, ...cs.map(c => nome(c).length));
  return { nome, de: (c: Container) => `${nome(c).padEnd(larg + 1)} | ` };
}

/** O Ctrl+C no `docker compose up` sem `-d`: ele para os contêineres e devolve o terminal. */
export function interromperCompose(d: Docker, s: Pick<Saidas, 'escrever'>): boolean {
  const f = d.composeNaFrente;
  if (!f) return false;
  d.composeNaFrente = undefined;
  s.escrever(2, ' Compose Stopping Gracefully Stopping... press Ctrl+C again to force\n');
  const cs = f.containers.map(id => d.containers.find(c => c.id === id)).filter((c): c is Container => !!c);
  for (const c of [...cs].reverse()) {
    if (c.estado !== 'running') continue;
    linha(s as Saidas, 'Container', c.nome, 'Stopping');
    pararContainer(d, c);
    linha(s as Saidas, 'Container', c.nome, 'Stopped');
  }
  s.escrever(2, '\n');
  return true;
}

/* ── down, stop, start, restart ───────────────────────────────────────────── */

function emOrdemInversa(d: Docker, p: ProjetoDoCompose | null, nome: string): Container[] {
  const cs = doProjeto(d, nome).filter(c => !c.projeto!.umaVez);
  if (!p) return cs.sort((a, b) => (a.nome < b.nome ? -1 : 1));
  const ordem = emOrdemDeDependencia(p.servicos).map(x => x.nome).reverse();
  return cs.sort((a, b) => ordem.indexOf(a.projeto!.servico) - ordem.indexOf(b.projeto!.servico) || (a.nome < b.nome ? -1 : 1));
}

function down(d: Docker, p: ProjetoDoCompose, volumes: boolean, s: Saidas): number {
  const cs = emOrdemInversa(d, p, p.nome);
  for (const c of cs) {
    linha(s, 'Container', c.nome, 'Stopping');
    pararContainer(d, c);
    linha(s, 'Container', c.nome, 'Stopped');
    linha(s, 'Container', c.nome, 'Removing');
    removerContainer(d, c, volumes);
    linha(s, 'Container', c.nome, 'Removed');
  }
  const rede = d.redes.find(r => r.nome === `${p.nome}_default`);
  if (rede) {
    linha(s, 'Network', rede.nome, 'Removing');
    d.redes = d.redes.filter(r => r !== rede);
    linha(s, 'Network', rede.nome, 'Removed');
  }
  if (volumes) {
    for (const v of p.volumes) {
      const nome = `${p.nome}_${v}`;
      if (!d.volumes.some(x => x.nome === nome)) continue;
      linha(s, 'Volume', nome, 'Removing');
      d.volumes = d.volumes.filter(x => x.nome !== nome);
      linha(s, 'Volume', nome, 'Removed');
    }
  }
  return 0;
}

/** Os serviços pedidos pelo nome existem? Sem nome nenhum, valem todos. */
function servicosValidos(p: ProjetoDoCompose, nomes: string[], s: Saidas): boolean {
  const falta = nomes.find(n => !p.servicos.some(x => x.nome === n));
  if (falta) s.escrever(2, `no such service: ${falta}\n`);
  return !falta;
}

function pararTodos(d: Docker, p: ProjetoDoCompose, s: Saidas, nomes: string[] = []): number {
  if (!servicosValidos(p, nomes, s)) return 1;
  for (const c of emOrdemInversa(d, p, p.nome)) {
    if (nomes.length && !nomes.includes(c.projeto!.servico)) continue;
    linha(s, 'Container', c.nome, 'Stopping');
    pararContainer(d, c);
    linha(s, 'Container', c.nome, 'Stopped');
  }
  return 0;
}

function iniciarTodos(d: Docker, p: ProjetoDoCompose, s: Saidas, ctx: Contexto, reiniciar: boolean, nomes: string[] = []): number {
  if (!servicosValidos(p, nomes, s)) return 1;
  const ordem = emOrdemDeDependencia(p.servicos).filter(sv => !nomes.length || nomes.includes(sv.nome));
  for (const sv of ordem) {
    for (const c of doServico(d, p.nome, sv.nome)) {
      if (reiniciar) { linha(s, 'Container', c.nome, 'Restarting'); pararContainer(d, c); } else if (c.estado === 'running') continue;
      else linha(s, 'Container', c.nome, 'Starting');
      const img = d.imagens.find(i => i.id === c.imagemId)!;
      const r = iniciar(d, c, img, s, ctx, false, null);
      if (r.erroDoDaemon) { s.escrever(2, `Error response from daemon: ${r.erroDoDaemon}\n`); return 1; }
      linha(s, 'Container', c.nome, 'Started');
    }
  }
  return 0;
}

/* ── ps e logs ────────────────────────────────────────────────────────────── */

function statusComSaude(d: Docker, c: Container, ctx: Contexto): string {
  const base = statusMostrado(d, c);
  const e = saudeDe(d, c, ctx);
  if (!e) return base;
  return `${base} (${e === 'starting' ? 'health: starting' : e})`;
}

function ps(d: Docker, nome: string, todos: boolean, quieto: boolean, s: Saidas, ctx: Contexto, formato?: string): number {
  const cs = doProjeto(d, nome).filter(c => (todos || c.estado === 'running') && !c.projeto!.umaVez).sort((a, b) => (a.nome < b.nome ? -1 : 1));
  if (quieto) { s.escrever(1, cs.map(c => `${c.id}\n`).join('')); return 0; }
  if (formato !== undefined) {
    const campos: Record<string, (c: Container) => string> = {
      Name: c => c.nome, Service: c => c.projeto!.servico, State: c => c.estado, Image: c => c.imagemRef,
      Status: c => statusComSaude(d, c, ctx), Ports: c => portasMostradas(c, d), ID: c => c.id.slice(0, 12),
    };
    for (const c of cs) {
      s.escrever(1, `${formato.replace(/\{\{\s*\.(\w+)\s*\}\}/g, (m, k: string) => (campos[k] ? campos[k](c) : m))}\n`);
    }
    return 0;
  }
  const linhas = [['NAME', 'IMAGE', 'COMMAND', 'SERVICE', 'CREATED', 'STATUS', 'PORTS']];
  for (const c of cs) {
    const criado = d.agora - c.criado;
    linhas.push([c.nome, c.imagemRef, comandoMostrado(c.argv), c.projeto!.servico, criado < 1 ? 'Less than a second ago' : `${duracaoHumana(criado)} ago`, statusComSaude(d, c, ctx), portasMostradas(c, d)]);
  }
  s.escrever(1, tabela(linhas));
  return 0;
}

function logs(d: Docker, p: ProjetoDoCompose, servicos: string[], s: Saidas): number {
  for (const n of servicos) if (!p.servicos.some(x => x.nome === n)) { s.escrever(2, `no such service: ${n}\n`); return 1; }
  const cs = doProjeto(d, p.nome).filter(c => !c.projeto!.umaVez && (!servicos.length || servicos.includes(c.projeto!.servico))).sort((a, b) => (a.nome < b.nome ? -1 : 1));
  const r = rotulos(cs);
  for (const c of cs) for (const l of c.logs) for (const t of l.texto.replace(/\n$/, '').split('\n')) s.escrever(1, `${r.de(c)}${t}\n`);
  return 0;
}

/* ── exec e run ───────────────────────────────────────────────────────────── */

function exec(d: Docker, p: ProjetoDoCompose, servico: string, argv: string[], s: Saidas, ctx: Contexto): number {
  const c = doServico(d, p.nome, servico).find(x => x.estado === 'running');
  if (!c) { s.escrever(2, `service "${servico}" is not running\n`); return 1; }
  const img = d.imagens.find(i => i.id === c.imagemId)!;
  const r = executar(d, c, img.tipo, { argv, entrada: s.entrada || null, naFrente: true, exec: true }, ctx);
  if (r.naoAchou) {
    s.escrever(2, `OCI runtime exec failed: exec failed: unable to start container process: exec: "${r.naoAchou}": executable file not found in $PATH\n`);
    return 127;
  }
  escreverLinhas(s, r.linhas);
  return r.codigo;
}

function run(d: Docker, p: ProjetoDoCompose, servico: string, comando: string[], rm: boolean, s: Saidas, ctx: Contexto, envs: string[] = []): number {
  const sv = p.servicos.find(x => x.nome === servico);
  if (!sv) { s.escrever(2, `no such service: ${servico}\n`); return 1; }
  const deps = p.servicos.filter(x => sv.dependeDe.some(y => y.servico === x.nome));
  if (deps.length) {
    const ss: Saidas = { ...s, escrever: (fd, t) => { if (!/^ Container \S+ Running \n$/.test(t)) s.escrever(fd, t); } };
    for (const dep of emOrdemDeDependencia(deps)) {
      const c = doServico(d, p.nome, dep.nome)[0];
      if (c?.estado === 'running') linha(s, 'Container', c.nome, 'Running');
    }
    const r = up(d, p, { detach: true, wait: false, build: false, servicos: deps.map(x => x.nome) }, ss, ctx);
    if (r) return r;
    for (const dep of sv.dependeDe) {
      if (dep.condicao !== 'service_healthy') continue;
      const c = doServico(d, p.nome, dep.servico)[0];
      linha(s, 'Container', c.nome, 'Waiting');
      if (esperarSaude(d, c, ctx) !== 'healthy') { s.escrever(2, `dependency failed to start: container ${c.nome} is unhealthy\n`); return 1; }
      linha(s, 'Container', c.nome, 'Healthy');
    }
  }
  const img = garantirImagem(d, p, sv, s, ctx, false);
  if (!img) return 1;
  if (!d.redes.some(r => r.nome === `${p.nome}_default`)) {
    linha(s, 'Network', `${p.nome}_default`, 'Creating');
    criarRede(d, `${p.nome}_default`);
    linha(s, 'Network', `${p.nome}_default`, 'Created');
  }
  const c = criarContainer(d, p, sv, img, s, { comando, env: envs });
  linha(s, 'Container', c.nome, 'Creating');
  linha(s, 'Container', c.nome, 'Created');
  const r = iniciar(d, c, img, s, ctx, true, s.entrada || null);
  if (r.erroDoDaemon) { s.escrever(2, `Error response from daemon: ${r.erroDoDaemon}\n`); return 1; }
  escreverLinhas(s, r.linhas);
  if (rm) { pararContainer(d, c); removerContainer(d, c, true); }
  /* O programa que sai com erro deixa uma linha vazia no fim: é o erro do compose, sem texto nenhum. */
  if (r.codigo !== 0) s.escrever(2, '\n');
  return r.codigo;
}

/* ── A porta ──────────────────────────────────────────────────────────────── */

const USO = `Usage:  docker compose [OPTIONS] COMMAND

Define and run multi-container applications with Docker
`;

export function compose(d: Docker, args: string[], s: Saidas, ctx: Contexto): number {
  let arquivo: string | undefined;
  let nome: string | undefined;
  let i = 0;
  for (; i < args.length; i++) {
    const a = args[i];
    if (a === '-f' || a === '--file') arquivo = args[++i];
    else if (a === '-p' || a === '--project-name') nome = args[++i];
    else if (a.startsWith('-')) { s.escrever(2, `[simulador] a opção ${a} do docker compose não faz parte deste laboratório.\n`); return 1; }
    else break;
  }
  const [sub, ...resto] = args.slice(i);
  if (!sub) { s.escrever(1, USO); return 0; }
  const conhecidos = ['up', 'down', 'ps', 'logs', 'exec', 'run', 'stop', 'start', 'restart', 'build'];
  if (!conhecidos.includes(sub)) {
    if (['config', 'pull', 'push', 'ls', 'top', 'cp', 'kill', 'rm', 'images', 'events', 'pause', 'unpause', 'port', 'create', 'watch', 'version', 'attach', 'stats', 'wait', 'scale', 'alpha', 'commit', 'export', 'volumes'].includes(sub)) {
      s.escrever(2, `[simulador] o "docker compose ${sub}" existe no Compose de verdade, mas ainda não neste laboratório.\n`);
      return 1;
    }
    s.escrever(2, `unknown docker command: "compose ${sub}"\n`);
    return 1;
  }
  const leitura = lerProjeto(d.host, s.cwd, s.ambiente, { arquivo, nome });
  avisar(d, s, leitura.avisos);
  if ('erro' in leitura) {
    if (sub === 'down' || sub === 'ps') {
      /* Sem arquivo, o compose ainda acha o projeto pelo nome da pasta, pelos rótulos dos contêineres. */
      if (leitura.erro === 'no configuration file provided: not found') { s.escrever(2, `${leitura.erro}\n`); return 1; }
    }
    s.escrever(2, `${leitura.erro}\n`);
    return 1;
  }
  const p = leitura;
  const flags = new Set(resto.filter(x => x.startsWith('-')));
  const posicionais = resto.filter(x => !x.startsWith('-'));
  switch (sub) {
    case 'up':
      return up(d, p, { detach: flags.has('-d') || flags.has('--detach'), wait: flags.has('--wait'), build: flags.has('--build'), forcar: flags.has('--force-recreate'), servicos: posicionais }, s, ctx);
    case 'down': return down(d, p, flags.has('-v') || flags.has('--volumes'), s);
    case 'ps': {
      const f = resto.indexOf('--format');
      return ps(d, p.nome, flags.has('-a') || flags.has('--all'), flags.has('-q') || flags.has('--quiet'), s, ctx, f >= 0 ? resto[f + 1] : undefined);
    }
    case 'logs': return logs(d, p, posicionais, s);
    case 'stop': return pararTodos(d, p, s, posicionais);
    case 'start': return iniciarTodos(d, p, s, ctx, false, posicionais);
    case 'restart': return iniciarTodos(d, p, s, ctx, true, posicionais);
    case 'build': {
      for (const sv of emOrdemDeDependencia(p.servicos)) if (sv.build && !construirServico(d, p, sv, s, ctx)) return 1;
      return 0;
    }
    case 'exec': {
      const k = resto.findIndex(x => !x.startsWith('-'));
      if (k < 0 || k === resto.length - 1) { s.escrever(2, `"docker compose exec" requires at least 2 arguments.\nSee 'docker compose exec --help'.\n\nUsage:  docker compose exec [OPTIONS] SERVICE COMMAND [ARGS...]\n\nExecute a command in a running container\n`); return 1; }
      return exec(d, p, resto[k], resto.slice(k + 1), s, ctx);
    }
    case 'run': {
      let rm = false;
      const envs: string[] = [];
      let k = 0;
      for (; k < resto.length; k++) {
        const a = resto[k];
        if (a === '--rm') rm = true;
        else if (a === '-e' || a === '--env') envs.push(resto[++k] ?? '');
        else if (a === '-T' || a === '--no-TTY' || a === '-i' || a === '--interactive') continue;
        else if (a.startsWith('-')) { s.escrever(2, `[simulador] a opção ${a} do docker compose run não faz parte deste laboratório.\n`); return 1; }
        else break;
      }
      if (k >= resto.length) { s.escrever(2, `"docker compose run" requires at least 1 argument.\n`); return 1; }
      return run(d, p, resto[k], resto.slice(k + 1), rm, s, ctx, envs);
    }
    default: return 1;
  }
}

