import { arquivoSh, pastaSh, type NoSh } from './bashSistema';
import type { Imagem, TipoDaImagem } from './dockerEstado';

/**
 * As imagens públicas da CC-IE002, como o Docker Hub as serve.
 *
 * O registro é guardado, como a BrasilAPI da CC-FE004 e a associação da
 * CC-BE006: o laboratório não sai para a internet, e a lição precisa dar o
 * mesmo resultado todo dia. As configurações — o PATH, o comando, o
 * entrypoint, as portas, os volumes — e os ids foram lidos do `docker image
 * inspect` das imagens de verdade, e as camadas do manifesto amd64 de cada
 * uma, nas versões que o `ci.yml` puxa por digest. O `ci.yml` puxa do espelho
 * do Docker Hub que o Google mantém: o Docker Hub limita quem puxa sem conta,
 * e o runner divide o endereço com muita gente.
 *
 * O disco de cada imagem é só o que uma lição alcança: o `ls /` de uma Debian,
 * os programas do `/usr/local/bin` do Python, a página do nginx. O resto do
 * sistema não está aqui, e o programa que existe na imagem de verdade e não
 * no simulador responde que é limite do simulador, e não que não existe.
 */

export interface ImagemPublica {
  referencia: string;
  tipo: TipoDaImagem;
  id: string;
  /** As camadas como o `docker pull` as anuncia. */
  camadas: string[];
  tamanho: number;
  conteudo: number;
  config: Imagem['config'];
  /** A versão do Python, que o `python --version` escreve. */
  versaoPython?: string;
}

const PATH_PADRAO = 'PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin';

export const IMAGENS_PUBLICAS: ImagemPublica[] = [
  {
    referencia: 'hello-world:latest', tipo: 'hello',
    id: '8c1bdbe92e92a6c632bd8ece95b3547a40c7607df1e44fd91f649a030a4abdd1',
    camadas: ['4f55086f7dd0', 'd5e71e642bf5'],
    tamanho: 25_900, conteudo: 9_490,
    config: { env: [PATH_PADRAO], cmd: ['/hello'], entrypoint: null, workdir: '/', expostas: [], volumes: [] },
  },
  {
    referencia: 'python:3.12-slim', tipo: 'debian-python',
    id: 'd348349087e79cfc52b4a3eda389c62ff9cee8f71f01cafb9e0f4e3e7eb70c14',
    camadas: ['95e67d9a68c4', 'a60f705b6f2b', '00bfd61f23e6', '7e491ac8ab84'],
    tamanho: 180_000_000, conteudo: 45_500_000,
    versaoPython: '3.12.16',
    config: {
      env: [
        'PATH=/usr/local/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin', 'LANG=C.UTF-8',
        'GPG_KEY=7169605F62C751356D054A26A821E680E5FA6305', 'PYTHON_VERSION=3.12.16',
        'PYTHON_SHA256=b5796915dc45ff745cfb4e990a7e7c93d6f546328a102ce31448d69ebc37575c',
      ],
      cmd: ['python3'], entrypoint: null, workdir: '/', expostas: [], volumes: [],
    },
  },
  {
    referencia: 'nginx:1.27-alpine', tipo: 'nginx',
    id: '65645c7bb6a0661892a8b03b89d0743208a18dd2f3f17a54ef4b76fb8e2f2a10',
    camadas: ['f18232174bc9', '61ca4f733c80', 'b464cfdf2a63', 'd7e507024086', '81bd8ed7ec67', '197eb75867ef', '34a64644b756', '39c2ddfd6010'],
    tamanho: 74_500_000, conteudo: 21_900_000,
    config: {
      env: [PATH_PADRAO, 'NGINX_VERSION=1.27.5', 'PKG_RELEASE=1', 'DYNPKG_RELEASE=1', 'NJS_VERSION=0.8.10', 'NJS_RELEASE=1'],
      cmd: ['nginx', '-g', 'daemon off;'], entrypoint: ['/docker-entrypoint.sh'], workdir: '/', expostas: ['80/tcp'], volumes: [],
    },
  },
  {
    referencia: 'postgres:16', tipo: 'postgres',
    id: 'ecbbbb0453093dc78b6b392958709fe7a7c631c1e860f0123ef4938c2c5246ea',
    camadas: ['95e67d9a68c4', '0347c1bf629e', '1ad96e3d26bb', 'dac87e3a267d', '3bf7f1cb790c', 'd80ce70e3038', 'fb4ee8d51eaf', '46f3d694b4cd', '457ef333867d', '7180a4f6598d', 'c00221385dfd', 'bae90a3284fe', '2189c7097eed'],
    tamanho: 668_000_000, conteudo: 172_000_000,
    config: {
      env: [PATH_PADRAO + ':/usr/lib/postgresql/16/bin', 'GOSU_VERSION=1.20', 'LANG=en_US.utf8', 'PG_MAJOR=16', 'PG_VERSION=16.16-1.pgdg13+1', 'PGDATA=/var/lib/postgresql/data'],
      cmd: ['postgres'], entrypoint: ['docker-entrypoint.sh'], workdir: '/', expostas: ['5432/tcp'], volumes: ['/var/lib/postgresql/data'],
    },
  },
  {
    referencia: 'caddy:2.10.2', tipo: 'caddy',
    id: 'c3d7ee5d2b11f9dc54f947f68a734c84e9c9666c92c88a7f30b9cba5da182adb',
    camadas: ['d49a2dee86fb', '15dab9c57989', 'c108b7dc59eb', '0f5b24603697', '4f4fb700ef54'],
    tamanho: 83_200_000, conteudo: 22_900_000,
    config: {
      env: [PATH_PADRAO, 'CADDY_VERSION=v2.10.2', 'XDG_CONFIG_HOME=/config', 'XDG_DATA_HOME=/data'],
      cmd: ['caddy', 'run', '--config', '/etc/caddy/Caddyfile', '--adapter', 'caddyfile'], entrypoint: null, workdir: '/srv',
      expostas: ['2019/tcp', '443/tcp', '443/udp', '80/tcp'], volumes: [],
    },
  },
];

/** A data em que as imagens públicas foram construídas, para o `docker images`. */
const CRIADAS_EM = 1796000000;

/* ── O disco de cada imagem ──────────────────────────────────────────────── */

const RAIZ_DEBIAN = ['bin', 'boot', 'dev', 'etc', 'home', 'lib', 'lib64', 'media', 'mnt', 'opt', 'proc', 'root', 'run', 'sbin', 'srv', 'sys', 'tmp', 'usr', 'var'];

const OS_RELEASE_DEBIAN = `PRETTY_NAME="Debian GNU/Linux 13 (trixie)"
NAME="Debian GNU/Linux"
VERSION_ID="13"
VERSION="13 (trixie)"
VERSION_CODENAME=trixie
DEBIAN_VERSION_FULL=13.8
ID=debian
HOME_URL="https://www.debian.org/"
SUPPORT_URL="https://www.debian.org/support"
BUG_REPORT_URL="https://bugs.debian.org/"
`;

const BIN_DO_PYTHON = ['2to3', '2to3-3.12', 'idle', 'idle3', 'idle3.12', 'pip', 'pip3', 'pip3.12', 'pydoc', 'pydoc3', 'pydoc3.12', 'python', 'python-config', 'python3', 'python3-config', 'python3.12', 'python3.12-config'];

export const PAGINA_DO_NGINX = `<!DOCTYPE html>
<html>
<head>
<title>Welcome to nginx!</title>
<style>
html { color-scheme: light dark; }
body { width: 35em; margin: 0 auto;
font-family: Tahoma, Verdana, Arial, sans-serif; }
</style>
</head>
<body>
<h1>Welcome to nginx!</h1>
<p>If you see this page, the nginx web server is successfully installed and
working. Further configuration is required.</p>

<p>For online documentation and support please refer to
<a href="http://nginx.org/">nginx.org</a>.<br/>
Commercial support is available at
<a href="http://nginx.com/">nginx.com</a>.</p>

<p><em>Thank you for using nginx.</em></p>
</body>
</html>
`;

const PAGINA_50X = `<!DOCTYPE html>
<html>
<head>
<title>Error</title>
</head>
<body>
<h1>An error occurred.</h1>
</body>
</html>
`;

function pastas(nomes: string[], t: number, extras: Record<string, NoSh> = {}): NoSh {
  const filhos: Record<string, NoSh> = {};
  for (const n of nomes) filhos[n] = pastaSh({}, t, n === 'tmp' ? 0o777 : n === 'root' ? 0o700 : 0o755);
  return pastaSh({ ...filhos, ...extras }, t);
}

function discoDebianPython(t: number): NoSh {
  const disco = pastas(RAIZ_DEBIAN, t);
  const f = disco.filhos!;
  f.etc.filhos!['os-release'] = arquivoSh(OS_RELEASE_DEBIAN, t);
  const bin: Record<string, NoSh> = {};
  for (const n of BIN_DO_PYTHON) bin[n] = arquivoSh('', t, 0o755);
  f.usr.filhos!.local = pastaSh({
    bin: pastaSh(bin, t),
    lib: pastaSh({ 'python3.12': pastaSh({ 'site-packages': pastaSh({ pip: pastaSh({}, t) }, t) }, t) }, t),
  }, t);
  return disco;
}

function discoDoNginx(t: number): NoSh {
  const disco = pastas(['bin', 'dev', 'docker-entrypoint.d', 'etc', 'home', 'lib', 'media', 'mnt', 'opt', 'proc', 'root', 'run', 'sbin', 'srv', 'sys', 'tmp', 'usr', 'var'], t);
  const f = disco.filhos!;
  f['docker-entrypoint.sh'] = arquivoSh('', t, 0o755);
  f.usr.filhos!.share = pastaSh({ nginx: pastaSh({ html: pastaSh({ '50x.html': arquivoSh(PAGINA_50X, t), 'index.html': arquivoSh(PAGINA_DO_NGINX, t) }, t) }, t) }, t);
  return disco;
}

function discoDoPostgres(t: number): NoSh {
  const disco = discoDebianSemPython(t);
  disco.filhos!.var.filhos!.lib = pastaSh({ postgresql: pastaSh({ data: pastaSh({}, t, 0o700) }, t) }, t);
  return disco;
}

function discoDebianSemPython(t: number): NoSh {
  const disco = pastas(RAIZ_DEBIAN, t);
  disco.filhos!.etc.filhos!['os-release'] = arquivoSh(OS_RELEASE_DEBIAN, t);
  return disco;
}

/* ── caddy ─────────────────────────────────────────────────────────────────── */

/**
 * O disco da imagem do Caddy: o Alpine, o Caddyfile de exemplo da imagem e
 * as pastas de dados abertas a todos. A imagem não declara VOLUME nenhum, e é
 * por isso que o certificado some com o contêiner quando ninguém monta /data.
 */
function discoDoCaddy(t: number): NoSh {
  const disco = pastas(['bin', 'config', 'data', 'dev', 'etc', 'home', 'lib', 'media', 'mnt', 'opt', 'proc', 'root', 'run', 'sbin', 'srv', 'sys', 'tmp', 'usr', 'var'], t);
  const f = disco.filhos!;
  f.etc.filhos!.caddy = pastaSh({ Caddyfile: arquivoSh(CADDYFILE_DA_IMAGEM, t) }, t);
  f.usr.filhos!.share = pastaSh({ caddy: pastaSh({ 'index.html': arquivoSh('<!DOCTYPE html>\n<html>\n<head>\n\t<title>Caddy works!</title>\n</head>\n<body>\n\t<h1>Caddy works!</h1>\n</body>\n</html>\n', t) }, t) }, t);
  f.data.filhos!.caddy = pastaSh({}, t, 0o1777);
  f.config.filhos!.caddy = pastaSh({}, t, 0o1777);
  return disco;
}

const CADDYFILE_DA_IMAGEM = `# The Caddyfile is an easy way to configure your Caddy web server.
#
# Unless the file starts with a global options block, the first
# uncommented line is always the address of your site.
#
# To use your own domain name (with automatic HTTPS), first make
# sure your domain's A/AAAA DNS records are properly pointed to
# this machine's public IP, then replace ":80" below with your
# domain name.

:80 {
	# Set this path to your site's directory.
	root * /usr/share/caddy

	# Enable the static file server.
	file_server

	# Another common task is to set up a reverse proxy:
	# reverse_proxy localhost:8080

	# Or serve a PHP site through php-fpm:
	# php_fastcgi localhost:9000
}

# Refer to the Caddy docs for more information:
# https://caddyserver.com/docs/caddyfile
`;

export function discoDaImagem(tipo: TipoDaImagem, t = CRIADAS_EM): NoSh {
  switch (tipo) {
    case 'hello': return pastaSh({ hello: arquivoSh('', t, 0o755) }, t);
    case 'debian-python': return discoDebianPython(t);
    case 'nginx': return discoDoNginx(t);
    case 'postgres': return discoDoPostgres(t);
    case 'caddy': return discoDoCaddy(t);
    default: { const nunca: never = tipo; return nunca; }
  }
}

/** A imagem pública como ela fica no disco depois do `docker pull`. */
export function imagemPublica(p: ImagemPublica): Imagem {
  return {
    referencias: [p.referencia], id: p.id, config: { ...p.config, env: [...p.config.env] },
    disco: discoDaImagem(p.tipo), tamanho: p.tamanho, conteudo: p.conteudo, criada: CRIADAS_EM, tipo: p.tipo, publica: true,
  };
}

export function acharPublica(ref: string): ImagemPublica | undefined {
  return IMAGENS_PUBLICAS.find(p => p.referencia === ref);
}

/** A versão do Python de uma imagem: a do PYTHON_VERSION que ela traz no ambiente. */
export function versaoDoPython(env: string[]): string {
  return env.find(e => e.startsWith('PYTHON_VERSION='))?.slice('PYTHON_VERSION='.length) ?? '3.12.16';
}

export const TEXTO_DO_HELLO = `
Hello from Docker!
This message shows that your installation appears to be working correctly.

To generate this message, Docker took the following steps:
 1. The Docker client contacted the Docker daemon.
 2. The Docker daemon pulled the "hello-world" image from the Docker Hub.
    (amd64)
 3. The Docker daemon created a new container from that image which runs the
    executable that produces the output you are currently reading.
 4. The Docker daemon streamed that output to the Docker client, which sent it
    to your terminal.

To try something more ambitious, you can run an Ubuntu container with:
 $ docker run -it ubuntu bash

Share images, automate workflows, and more with a free Docker ID:
 https://hub.docker.com/

For more examples and ideas, visit:
 https://docs.docker.com/get-started/

`;

/**
 * As imagens que o computador da CC-IE002 traz e que o CI puxa antes. Mora
 * aqui, e não ao lado de quem fala com o Docker de verdade, porque a tela a
 * lê: aquele arquivo importa o processo do Node, que não vai ao navegador.
 */
export const IMAGENS_DO_CI = ['hello-world:latest', 'python:3.12-slim', 'nginx:1.27-alpine', 'postgres:16'];
