/**
 * A linha de comando `docker` da CC-IE002, com as mensagens do Docker 29.
 *
 * As opções são lidas como o `pflag` do Go lê: a longa com `--nome valor` ou
 * `--nome=valor`, as curtas juntas (`-it`), e no `run` e no `exec` a primeira
 * palavra que não é opção encerra as opções — o que vem depois é do programa
 * do contêiner, e `docker run imagem ls -la` não lê o `-la` como opção do
 * Docker. Os erros são os dele, com o "Usage:" e o código 125.
 */

export interface Opcao { curta?: string; valor: boolean }
export type Especificacao = Record<string, Opcao>;

export interface Lidas {
  opcoes: Map<string, string[]>;
  posicionais: string[];
}

export const USOS: Record<string, string> = {
  run: 'docker run [OPTIONS] IMAGE [COMMAND] [ARG...]',
  exec: 'docker exec [OPTIONS] CONTAINER COMMAND [ARG...]',
  ps: 'docker ps [OPTIONS]',
  logs: 'docker logs [OPTIONS] CONTAINER',
  stop: 'docker stop [OPTIONS] CONTAINER [CONTAINER...]',
  start: 'docker start [OPTIONS] CONTAINER [CONTAINER...]',
  restart: 'docker restart [OPTIONS] CONTAINER [CONTAINER...]',
  rm: 'docker rm [OPTIONS] CONTAINER [CONTAINER...]',
  rmi: 'docker rmi [OPTIONS] IMAGE [IMAGE...]',
  images: 'docker images [OPTIONS] [REPOSITORY[:TAG]]',
  pull: 'docker pull [OPTIONS] NAME[:TAG|@DIGEST]',
  build: 'docker buildx build [OPTIONS] PATH | URL | -',
  'volume create': 'docker volume create [OPTIONS] [VOLUME]',
  'volume ls': 'docker volume ls [OPTIONS]',
  'volume rm': 'docker volume rm [OPTIONS] VOLUME [VOLUME...]',
  'volume inspect': 'docker volume inspect [OPTIONS] VOLUME [VOLUME...]',
};

export class ErroDeUso {
  constructor(readonly texto: string, readonly codigo: number) {}
}

/** O nome do subcomando como o "Run 'docker ... --help'" escreve. */
const nomeDeAjuda = (sub: string) => (sub === 'build' ? 'buildx build' : sub);

export function erroDeOpcao(sub: string, motivo: string): ErroDeUso {
  return new ErroDeUso(`${motivo}\n\nUsage:  ${USOS[sub]}\n\nRun 'docker ${nomeDeAjuda(sub)} --help' for more information\n`, 125);
}

/** "requires at least 1 argument", "requires 1 argument", "requires at least 2 arguments". */
export function erroDeArgumentos(sub: string, quantos: string): ErroDeUso {
  const prefixo = sub === 'build' ? 'ERROR: ' : '';
  const veja = ['run', 'exec', 'stop', 'rm'].includes(sub) ? 'See' : 'Run';
  return new ErroDeUso(`${prefixo}docker: 'docker ${nomeDeAjuda(sub)}' requires ${quantos}\n\nUsage:  ${USOS[sub]}\n\n${veja} 'docker ${nomeDeAjuda(sub)} --help' for more information\n`, 1);
}

export function lerOpcoes(sub: string, args: string[], espec: Especificacao, paraNoPrimeiro: boolean): Lidas {
  const opcoes = new Map<string, string[]>();
  const posicionais: string[] = [];
  const por = (nome: string, v: string) => opcoes.set(nome, [...(opcoes.get(nome) ?? []), v]);
  const porCurta = new Map(Object.entries(espec).filter(([, o]) => o.curta).map(([n, o]) => [o.curta!, n]));
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') { posicionais.push(...args.slice(i + 1)); break; }
    if (a.startsWith('--') && a.length > 2) {
      const [nome, ...resto] = a.slice(2).split('=');
      const o = espec[nome];
      if (!o) throw erroDeOpcao(sub, `unknown flag: --${nome}`);
      if (o.valor) {
        if (resto.length) por(nome, resto.join('='));
        else if (i + 1 < args.length) por(nome, args[++i]);
        else throw erroDeOpcao(sub, `flag needs an argument: --${nome}`);
      } else por(nome, resto.length ? resto.join('=') : 'true');
      continue;
    }
    if (a.startsWith('-') && a.length > 1) {
      for (let k = 1; k < a.length; k++) {
        const ch = a[k];
        const nome = porCurta.get(ch);
        if (!nome) throw erroDeOpcao(sub, `unknown shorthand flag: '${ch}' in ${a}`);
        if (espec[nome].valor) {
          const resto = a.slice(k + 1);
          if (resto) por(nome, resto.startsWith('=') ? resto.slice(1) : resto);
          else if (i + 1 < args.length) por(nome, args[++i]);
          else throw erroDeOpcao(sub, `flag needs an argument: '${ch}' in ${a}`);
          break;
        }
        por(nome, 'true');
      }
      continue;
    }
    posicionais.push(a);
    if (paraNoPrimeiro) { posicionais.push(...args.slice(i + 1)); break; }
  }
  return { opcoes, posicionais };
}

export const tem = (l: Lidas, nome: string) => { const v = l.opcoes.get(nome); return !!v && v[v.length - 1] !== 'false'; };
export const valor = (l: Lidas, nome: string) => { const v = l.opcoes.get(nome); return v ? v[v.length - 1] : undefined; };
export const valores = (l: Lidas, nome: string) => l.opcoes.get(nome) ?? [];

export const ESPEC: Record<string, Especificacao> = {
  run: {
    detach: { curta: 'd', valor: false }, interactive: { curta: 'i', valor: false }, tty: { curta: 't', valor: false },
    rm: { valor: false }, name: { valor: true }, publish: { curta: 'p', valor: true }, env: { curta: 'e', valor: true },
    volume: { curta: 'v', valor: true }, workdir: { curta: 'w', valor: true }, entrypoint: { valor: true },
    'env-file': { valor: true }, network: { valor: true }, restart: { valor: true }, user: { curta: 'u', valor: true },
  },
  exec: { interactive: { curta: 'i', valor: false }, tty: { curta: 't', valor: false }, workdir: { curta: 'w', valor: true }, env: { curta: 'e', valor: true } },
  ps: { all: { curta: 'a', valor: false }, quiet: { curta: 'q', valor: false }, format: { valor: true }, filter: { curta: 'f', valor: true } },
  logs: { follow: { curta: 'f', valor: false }, tail: { curta: 'n', valor: true } },
  stop: { time: { curta: 't', valor: true } },
  start: { attach: { curta: 'a', valor: false }, interactive: { curta: 'i', valor: false } },
  restart: { time: { curta: 't', valor: true } },
  rm: { force: { curta: 'f', valor: false }, volumes: { curta: 'v', valor: false } },
  rmi: { force: { curta: 'f', valor: false } },
  images: { quiet: { curta: 'q', valor: false }, all: { curta: 'a', valor: false }, format: { valor: true } },
  pull: { quiet: { curta: 'q', valor: false } },
  build: { tag: { curta: 't', valor: true }, file: { curta: 'f', valor: true }, quiet: { curta: 'q', valor: false }, 'no-cache': { valor: false }, progress: { valor: true } },
  'volume create': {},
  'volume ls': { quiet: { curta: 'q', valor: false } },
  'volume rm': { force: { curta: 'f', valor: false } },
  'volume inspect': {},
};
