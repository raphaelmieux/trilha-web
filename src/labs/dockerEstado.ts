import type { EstadoDoCaddy } from './caddySimulado';
import type { Internet } from './internet';
import { clonarNo, pastaSh, type NoSh, type Sistema } from './bashSistema';

/**
 * O que o daemon do Docker da CC-IE002 guarda: as imagens, os contêineres e
 * os volumes, e o relógio em que tudo isso acontece.
 *
 * O daemon é um só para o terminal inteiro, como no computador do clube: o
 * contêiner que a lição de volumes deixou parado continua na lista do `docker
 * ps -a` da lição seguinte, e é isso que ensina o `--rm`.
 *
 * Nada aqui roda programa nenhum — isso é de `dockerProcessos.ts`. Aqui ficam
 * o modelo e as contas que a tela do terminal precisa fazer igual ao Docker 29:
 * a tabela do `docker ps`, o tamanho em "180MB" e o "2 seconds ago".
 */

export type TipoDaImagem = 'debian-python' | 'hello' | 'nginx' | 'postgres' | 'caddy';

export interface ConfigDaImagem {
  env: string[];
  cmd: string[] | null;
  entrypoint: string[] | null;
  workdir: string;
  /** "80/tcp" */
  expostas: string[];
  /** As pastas que a imagem declara como volume: o Postgres declara a dos dados. */
  volumes: string[];
}

export interface Imagem {
  /** "python:3.12-slim", sempre com a etiqueta. */
  referencias: string[];
  /** Os 64 hexadecimais, sem o "sha256:". */
  id: string;
  config: ConfigDaImagem;
  disco: NoSh;
  /** A coluna DISK USAGE e a CONTENT SIZE, em bytes. */
  tamanho: number;
  conteudo: number;
  criada: number;
  tipo: TipoDaImagem;
  /** Veio do registro: o `docker build` não a apaga quando a etiqueta passa para outra. */
  publica?: boolean;
}

export interface Montagem {
  tipo: 'volume' | 'bind';
  /** O nome do volume, ou o caminho absoluto no computador. */
  origem: string;
  destino: string;
}

/**
 * Uma porta publicada. O `ip` é o endereço do computador em que ela ouve:
 * sem ele, todos (o 0.0.0.0); com `127.0.0.1`, só quem está na própria
 * máquina chega — que é como o aplicativo fica atrás do Caddy sem que
 * ninguém de fora o alcance por baixo do HTTPS.
 */
export interface PortaPublicada { host: number; container: string; ip?: string }

export type EstadoDoContainer = 'created' | 'running' | 'exited';

export interface Linha { fd: 1 | 2; texto: string }

export interface Container {
  id: string;
  nome: string;
  imagemId: string;
  /** O nome da imagem como foi escrito no `docker run`, para a coluna IMAGE. */
  imagemRef: string;
  /** O que o contêiner roda: o entrypoint seguido do comando. */
  argv: string[];
  env: string[];
  workdir: string;
  portas: PortaPublicada[];
  montagens: Montagem[];
  estado: EstadoDoContainer;
  codigo: number;
  criado: number;
  terminado: number;
  iniciado: number;
  disco: NoSh;
  logs: Linha[];
  rm: boolean;
  /** Até quando o `sleep` do contêiner dorme. */
  acordaEm?: number;
  /** O contêiner que serve: o nginx ouve a porta 80, e o Python ouve onde o programa mandou. */
  servico?: 'nginx' | 'postgres' | 'sleep' | 'python' | 'caddy';
  /** O Caddy de pé: a configuração que vale e os certificados que ele ainda tenta obter. */
  caddy?: EstadoDoCaddy;
  /** O endereço e a porta em que o servidor do Python ficou ouvindo. */
  ouve?: { endereco: string; porta: number };
  /** A hora em que o Postgres passa a aceitar conexões: antes dela, quem tenta é recusado. */
  prontoEm?: number;
  /** As redes em que ele está, com o endereço que cada uma deu e os nomes pelos quais os vizinhos o acham. */
  redes?: LigacaoDeRede[];
  /** O serviço de um projeto do compose a que ele pertence. */
  projeto?: { nome: string; servico: string; numero: number; assinatura: string; umaVez?: boolean };
  saude?: Saude;
}

export interface LigacaoDeRede { rede: string; ip: string; apelidos: string[] }

/** O healthcheck: o comando, de quanto em quanto tempo, e quantas falhas seguidas o fazem "unhealthy". */
export interface Saude { teste: string[]; intervalo: number; tentativas: number }

export interface Rede {
  nome: string;
  id: string;
  /** O terceiro número do endereço: 17 é a bridge, 18 a primeira rede que alguém criou. */
  faixa: number;
  criada: number;
  proximo: number;
}

export interface Volume { nome: string; criado: number; dados: NoSh }

export interface Docker {
  imagens: Imagem[];
  containers: Container[];
  volumes: Volume[];
  /** As redes que alguém criou; a bridge, a host e a none existem sempre e não moram aqui. */
  redes: Rede[];
  /** Segundos desde 1970: cada comando anda um pouco, como anda a mão de quem digita. */
  agora: number;
  semente: number;
  /** O computador do clube: de onde vem o contexto do `docker build` e o `-v ./pasta`. */
  host: Sistema;
  /** O contêiner que prendeu o terminal: um servidor rodado sem `-d`, até o Ctrl+C. */
  primeiroPlano?: string;
  /** O `docker compose up` sem `-d` que prendeu o terminal, e os contêineres que ele para no Ctrl+C. */
  composeNaFrente?: { projeto: string; containers: string[] };
  /** A internet em que este Docker está, quando ele roda num servidor: é por ela que o Let's Encrypt chega ao Caddy. */
  mundo?: Internet;
}

export function novoDocker(host: Sistema, imagens: Imagem[] = []): Docker {
  return { imagens, containers: [], volumes: [], redes: [], agora: host.agora, semente: 0x9e3779b9, host };
}

export function clonarDocker(d: Docker): Docker {
  return {
    ...d,
    imagens: d.imagens.map(i => ({ ...i, referencias: [...i.referencias] })),
    containers: d.containers.map(c => ({ ...c, disco: clonarNo(c.disco), logs: [...c.logs], portas: c.portas.map(p => ({ ...p })), caddy: c.caddy && (JSON.parse(JSON.stringify(c.caddy)) as EstadoDoCaddy), montagens: [...c.montagens], redes: c.redes?.map(r => ({ ...r, apelidos: [...r.apelidos] })) })),
    volumes: d.volumes.map(v => ({ ...v, dados: clonarNo(v.dados) })),
    redes: d.redes.map(r => ({ ...r })),
    host: { ...d.host, disco: clonarNo(d.host.disco), correio: [...d.host.correio] },
  };
}

/* ── Os números que o Docker sorteia ─────────────────────────────────────── */

/** Um sorteio que se repete: o mesmo terminal dá os mesmos ids, e a lição dá o mesmo resultado. */
function sortear(d: Docker): number {
  let x = d.semente >>> 0;
  x ^= x << 13; x >>>= 0;
  x ^= x >>> 17;
  x ^= x << 5; x >>>= 0;
  d.semente = x;
  return x;
}

export function novoId(d: Docker): string {
  let s = '';
  while (s.length < 64) s += sortear(d).toString(16).padStart(8, '0');
  return s.slice(0, 64);
}

/** Um id que sai do conteúdo: a mesma imagem construída duas vezes tem o mesmo id. */
export function idDoConteudo(texto: string): string {
  let h1 = 0x811c9dc5, h2 = 0x01000193, h3 = 0x9e3779b9, h4 = 0x85ebca6b;
  for (let i = 0; i < texto.length; i++) {
    const c = texto.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ c, 0x5bd1e995) >>> 0;
    h3 = Math.imul(h3 + c, 0x27d4eb2d) >>> 0;
    h4 = Math.imul(h4 ^ (c << 3), 0x165667b1) >>> 0;
  }
  let s = '';
  for (let k = 0; s.length < 64; k++) {
    const v = Math.imul([h1, h2, h3, h4][k % 4] ^ (k * 0x9e3779b9), 0x85ebca6b) >>> 0;
    s += v.toString(16).padStart(8, '0');
  }
  return s.slice(0, 64);
}

/*
  Os nomes que o Docker dá a quem não recebeu `--name`: um adjetivo e o
  sobrenome de alguém da ciência ou da computação, como o `namesgenerator` do
  Moby. A lista é um pedaço da de lá.
*/
const ADJETIVOS = ['admiring', 'agitated', 'amazing', 'bold', 'brave', 'busy', 'charming', 'clever', 'cool', 'dazzling', 'determined', 'distracted', 'eager', 'ecstatic', 'elastic', 'epic', 'exciting', 'fervent', 'focused', 'friendly', 'gallant', 'gifted', 'happy', 'hopeful', 'jolly', 'keen', 'kind', 'laughing', 'loving', 'modest', 'musing', 'nifty', 'optimistic', 'peaceful', 'pensive', 'quirky', 'relaxed', 'serene', 'sharp', 'silly', 'stoic', 'sweet', 'tender', 'trusting', 'upbeat', 'vibrant', 'vigilant', 'wizardly', 'wonderful', 'youthful', 'zealous'];
const SOBRENOMES = ['albattani', 'babbage', 'bardeen', 'bohr', 'borg', 'carson', 'curie', 'darwin', 'dirac', 'einstein', 'euclid', 'faraday', 'fermi', 'franklin', 'galileo', 'goldberg', 'hamilton', 'hopper', 'hypatia', 'johnson', 'kepler', 'knuth', 'lamarr', 'lovelace', 'matsumoto', 'mclean', 'meitner', 'newton', 'noether', 'pascal', 'payne', 'ritchie', 'sammet', 'shannon', 'tesla', 'thompson', 'torvalds', 'turing', 'visvesvaraya', 'wozniak', 'yonath'];

export function nomeSorteado(d: Docker): string {
  for (;;) {
    const n = `${ADJETIVOS[sortear(d) % ADJETIVOS.length]}_${SOBRENOMES[sortear(d) % SOBRENOMES.length]}`;
    if (!d.containers.some(c => c.nome === n)) return n;
  }
}

/* ── A referência de uma imagem ──────────────────────────────────────────── */

/** "python" vira "python:latest"; o "docker.io/library/" que a pessoa escreve sai. */
export function comEtiqueta(ref: string): string {
  const sem = ref.replace(/^(docker\.io\/)?(library\/)?/, '');
  const ultimo = sem.slice(sem.lastIndexOf('/') + 1);
  return ultimo.includes(':') || sem.includes('@') ? sem : `${sem}:latest`;
}

export function acharImagem(d: Docker, ref: string): Imagem | undefined {
  const r = comEtiqueta(ref);
  const porId = /^[0-9a-f]{4,64}$/.test(ref) ? d.imagens.find(i => i.id.startsWith(ref)) : undefined;
  return porId ?? d.imagens.find(i => i.referencias.includes(r));
}

export function acharContainer(d: Docker, ref: string): Container | undefined {
  return d.containers.find(c => c.nome === ref) ?? (ref.length >= 1 && /^[0-9a-f]+$/.test(ref) ? d.containers.find(c => c.id.startsWith(ref)) : undefined);
}

/* ── O que a tela escreve ─────────────────────────────────────────────────── */

/**
 * O `HumanSizeWithPrecision` do go-units, com três algarismos: 25.9kB,
 * 180MB, 74.5MB. Base mil, como o Docker usa para imagem.
 */
export function tamanhoHumano(bytes: number): string {
  const unidades = ['B', 'kB', 'MB', 'GB', 'TB'];
  let v = bytes;
  let i = 0;
  while (v >= 1000 && i < unidades.length - 1) { v /= 1000; i++; }
  return `${Number(v.toPrecision(3))}${unidades[i]}`;
}

/** O `HumanDuration` do go-units, que é o que o `docker ps` escreve. */
export function duracaoHumana(segundos: number): string {
  const s = Math.max(0, Math.round(segundos));
  if (s < 1) return 'Less than a second';
  if (s === 1) return '1 second';
  if (s < 60) return `${s} seconds`;
  const min = Math.round(s / 60);
  if (min === 1) return 'About a minute';
  if (min < 60) return `${min} minutes`;
  const h = Math.round(s / 3600);
  if (h === 1) return 'About an hour';
  if (h < 48) return `${h} hours`;
  return `${Math.round(s / 86400)} days`;
}

/**
 * A tabela do `text/tabwriter` do Go, como o Docker a abre: largura mínima
 * 10 e três espaços de folga. Cada coluna tem a largura da célula mais larga
 * mais a folga, nunca menos de 10, e a última não é preenchida — é por isso
 * que "PORTS" vazia ocupa dez colunas e "DRIVER" ganha quatro espaços.
 */
export function tabela(linhas: string[][]): string {
  const larguras: number[] = [];
  for (const l of linhas) l.forEach((c, i) => { larguras[i] = Math.max(larguras[i] ?? 10, [...c].length + 3); });
  return linhas.map(l => l.map((c, i) => (i === l.length - 1 ? c : c + ' '.repeat(larguras[i] - [...c].length))).join('')).join('\n') + '\n';
}

/* ── O disco de um contêiner ──────────────────────────────────────────────── */

export const pastaVazia = (agora = 0): NoSh => pastaSh({}, agora);
