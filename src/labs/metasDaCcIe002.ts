/**
 * As lições de fazer da CC-IE002 — Docker —, e o que cada uma cobra.
 *
 * É o arranjo da CC-IE001, com o daemon ao lado do terminal. A tarefa lê três
 * coisas:
 *
 * - **o que ficou no computador**: as imagens com as etiquetas, os
 *   contêineres que ainda existem, os volumes e o que há dentro deles;
 * - **o projeto, construído de novo numa cópia limpa** — o Dockerfile de
 *   agora, num daemon que nunca viu a pasta. A imagem que a pessoa construiu
 *   ontem e o Dockerfile que ela apagou hoje não contam: o que se entrega é o
 *   Dockerfile, e é ele que tem de funcionar no computador de outra pessoa;
 * - **o gesto**, que é o que o terminal registrou: ver a página do nginx, ver o
 *   banco sumir com o contêiner e voltar com o volume. O que se fez fica feito.
 *
 * A cópia limpa custa um build inteiro, então ela é guardada pela impressão
 * da pasta do projeto: enquanto nada muda, a tela não constrói de novo.
 */

import { parseDocument } from 'yaml';
import { acharSh, clonarSistema, gravar, type NoSh, type Sistema } from './bashSistema';
import { andarRelogio } from './dockerSimulado';
import type { Contexto } from './dockerProcessos';
import { IMAGENS_DO_CI, IMAGENS_PUBLICAS, imagemPublica } from './dockerImagens';
import type { Docker, Imagem } from './dockerEstado';
import { SessaoDeDocker, type ResultadoDoComando } from './sessaoDeDocker';
import { arquivosDoRemoto, type ArquivoNoGit, type EstadoDoGit } from './gitNoBash';
import { URL_DO_REPOSITORIO, rodarAEsteira, type ExecucaoDaEsteira } from './esteiraDoGithub';
import { estaIgnorado, ignorados } from './gitignore';
import {
  ALMOXARIFADO, BANCO_CONFIGURAVEL, DESPEDIDA, DOCKERFILE_DO_ALMOXARIFADO, DOCKERFILE_DO_RELATORIO, DOCKERIGNORE_DO_ALMOXARIFADO,
  COMPOSE_EM_JSON, PROJETO_DA_CC_IE002, RELATORIO, computadorComProjeto, projetoDaIntegracao, projetoDeDiagnosticar, projetoDeEmpacotar,
  projetoDeOrquestrar, projetoDoAlmoxarifado, projetoDoYaml,
} from './computadorDaCcIe002';

export type LicaoDaCcIe002 = 'imagem-publica' | 'dockerfile' | 'camadas' | 'volume' | 'yaml' | 'orquestrar' | 'diagnosticar' | 'integracao' | 'empacotar';

export interface ExecutadoNoDocker {
  linha: string;
  cwd: string;
  codigo: number;
  saida: string;
  erro: string;
  /** O que a caixa de entrada mandava ao teclado quando a linha rodou. */
  entrada: string;
}

export interface ContextoDoDocker {
  sis: Sistema;
  docker: Docker;
  executados: ExecutadoNoDocker[];
  /** O Python e o SQLite de quem roda a conferência: a cópia limpa usa os mesmos. */
  motor: Contexto;
  /** O git do terminal e o GitHub do outro lado: o que foi enviado, e o que a esteira rodou. */
  git?: EstadoDoGit;
  execucoes?: ExecucaoDaEsteira[];
}

export interface MetaDoDocker {
  id: string;
  titulo: string;
  passos: string[];
  feita: (ctx: ContextoDoDocker) => boolean;
  /** O que falta, dito sem dar a resposta. */
  motivo?: (ctx: ContextoDoDocker) => string | undefined;
  /** O que se fez fica feito; as outras leem o computador de agora. */
  gesto?: boolean;
}

export interface DefinicaoDaLicaoDocker {
  inicial: () => Sistema;
  metas: MetaDoDocker[];
  /** O que já aconteceu antes de a lição abrir, digitado no terminal sem a pessoa ver: o repositório que já existe. */
  preparar?: string[];
}

/** A sessão de uma lição como ela abre: o computador de partida, e o que ele já tinha feito antes. */
export function sessaoDaLicao(licao: LicaoDaCcIe002, motor: Contexto): SessaoDeDocker {
  const def = LICOES_DA_CC_IE002[licao];
  const s = new SessaoDeDocker(def.inicial(), PROJETO_DA_CC_IE002, motor, imagensDoComputador());
  for (const l of def.preparar ?? []) {
    const r = s.digitar(l);
    if (r.codigo !== 0) throw new Error(`a preparação da lição ${licao} falhou em: ${l}\n${r.trechos.map(t => t.texto).join('')}`);
  }
  return s;
}

/* ── O que o terminal registrou ───────────────────────────────────────────── */

const ehComando = (linha: string, sub: RegExp) => new RegExp(`(^|[;&|]\\s*)docker\\s+(?:container\\s+)?${sub.source}`).test(linha);
const texto = (e: ExecutadoNoDocker) => `${e.saida}${e.erro}`;
const algum = (ctx: ContextoDoDocker, f: (e: ExecutadoNoDocker, i: number) => boolean) => ctx.executados.some(f);

/* ── O computador de agora ────────────────────────────────────────────────── */

export function arquivoDoProjeto(sis: Sistema, nome: string): string | null {
  const no = acharSh(sis.disco, `${PROJETO_DA_CC_IE002}/${nome}`);
  return no?.tipo === 'arquivo' ? no.conteudo ?? '' : null;
}

const imagemComNome = (d: Docker, repo: string) => d.imagens.filter(i => i.referencias.some(r => r.split(':')[0] === repo));

/** As instruções do Dockerfile, sem comentário nem linha vazia, com as continuações juntas. */
export function instrucoes(dockerfile: string): { nome: string; args: string }[] {
  const juntas = dockerfile.replace(/\\\n/g, ' ');
  return juntas.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#')).map(l => {
    const m = /^(\S+)\s*(.*)$/.exec(l)!;
    return { nome: m[1].toUpperCase(), args: m[2] };
  });
}

/* ── A cópia limpa ────────────────────────────────────────────────────────── */

export const imagensDoComputador = () => IMAGENS_PUBLICAS.filter(i => IMAGENS_DO_CI.includes(i.referencia)).map(imagemPublica);

/** A impressão da pasta do projeto: o que muda nela muda a conferência. */
function impressao(sis: Sistema): string {
  const no = acharSh(sis.disco, PROJETO_DA_CC_IE002);
  const partes: string[] = [];
  const andar = (n: NoSh, c: string) => {
    if (n.tipo === 'arquivo') partes.push(`${c}\u0000${n.conteudo ?? ''}`);
    else for (const [k, f] of Object.entries(n.filhos ?? {}).sort()) andar(f, `${c}/${k}`);
  };
  if (no) andar(no, '');
  return partes.join('\u0001');
}

interface Conferencia { resultados: ResultadoDoComando[]; docker: Docker }

const guardadas = new Map<string, Conferencia>();

/**
 * Roda as linhas num computador que nunca viu o projeto: só a pasta de
 * agora, as imagens públicas e um daemon vazio. Os arquivos da cópia podem
 * mudar no meio — é como a conferência edita o código para ver o cache.
 */
export function conferir(ctx: ContextoDoDocker, chave: string, linhas: (string | ((s: SessaoDeDocker) => void))[]): Conferencia {
  const id = `${chave}\u0002${impressao(ctx.sis)}`;
  const ja = guardadas.get(id);
  if (ja) return ja;
  const s = new SessaoDeDocker(clonarSistema(ctx.sis), PROJETO_DA_CC_IE002, ctx.motor, imagensDoComputador());
  const resultados: ResultadoDoComando[] = [];
  for (const l of linhas) {
    if (typeof l === 'function') { l(s); continue; }
    resultados.push(s.digitar(l));
    if (s.preso) s.interromper();
  }
  const r = { resultados, docker: s.docker };
  if (guardadas.size > 40) guardadas.clear();
  guardadas.set(id, r);
  return r;
}

const saidaDe = (r: ResultadoDoComando) => r.trechos.map(t => t.texto).join('');

/** Constrói o projeto de agora com a etiqueta `conferencia`. */
function construido(ctx: ContextoDoDocker): { ok: boolean; saida: string; imagem?: Imagem } {
  if (arquivoDoProjeto(ctx.sis, 'Dockerfile') === null) return { ok: false, saida: '' };
  const c = conferir(ctx, 'build', ['docker build -t conferencia .']);
  const imagem = imagemComNome(c.docker, 'conferencia')[0];
  return { ok: c.resultados[0].codigo === 0 && !!imagem, saida: saidaDe(c.resultados[0]), imagem };
}

/** Os arquivos dentro da imagem, a partir da pasta de trabalho dela. */
function arquivosNaImagem(img: Imagem): string[] {
  const r: string[] = [];
  const andar = (n: NoSh, c: string) => {
    if (n.tipo === 'arquivo') r.push(c);
    else for (const [k, f] of Object.entries(n.filhos ?? {})) andar(f, `${c}/${k}`);
  };
  const raiz = acharSh(img.disco, img.config.workdir || '/');
  if (raiz && img.config.workdir && img.config.workdir !== '/') andar(raiz, img.config.workdir);
  return r;
}

const ROTEIRO_DO_CADASTRO = "printf '1\\nCorda\\n5\\n2\\n0\\n'";

/* ── Lição 1: rodar uma imagem pública ────────────────────────────────────── */

const ehNginx = (ref: string) => ref.split(':')[0] === 'nginx';

const IMAGEM_PUBLICA: DefinicaoDaLicaoDocker = {
  inicial: () => computadorComProjeto({}),
  metas: [
    {
      id: 'hello', gesto: true, titulo: 'Rodar a primeira imagem',
      passos: [
        'Digite docker run hello-world.',
        'O Docker procura a imagem no computador; se não achar, baixa do registro.',
        'O contêiner escreve um texto explicando o que aconteceu, e termina.',
      ],
      feita: ctx => algum(ctx, e => ehComando(e.linha, /run\b/) && /hello-world/.test(e.linha) && e.saida.includes('Hello from Docker!')),
    },
    {
      id: 'nginx', gesto: true, titulo: 'Servir uma página com o nginx',
      passos: [
        'O nginx não termina: ele fica de pé, servindo páginas. Rode-o em segundo plano com -d.',
        'O contêiner ouve a porta 80 por dentro. Publique-a no computador com -p 8080:80.',
        'Use a imagem nginx:1.27-alpine, que já está no computador.',
        'Exemplo: docker run -d --name site -p 8080:80 nginx:1.27-alpine',
      ],
      feita: ctx => algum(ctx, e => e.codigo === 0 && ehComando(e.linha, /run\b/) && /nginx/.test(e.linha) && /(^|\s)(-\w*d\w*|--detach)(\s|$)/.test(e.linha) && /(-p|--publish)[\s=]*\S*:80\b/.test(e.linha)),
      motivo: ctx => algum(ctx, e => ehComando(e.linha, /run\b/) && /nginx/.test(e.linha) && !/(-p|--publish)/.test(e.linha))
        ? 'O contêiner subiu, mas sem -p a porta 80 dele fica só lá dentro: o computador não tem como chegar a ela.' : undefined,
    },
    {
      id: 'pagina', gesto: true, titulo: 'Pedir a página ao nginx',
      passos: [
        'O curl pede uma página como o navegador pede.',
        'Peça à porta que você publicou: curl localhost:8080',
        'A resposta é o HTML da página de boas-vindas do nginx.',
      ],
      feita: ctx => algum(ctx, e => /(^|[;&|]\s*)curl\b/.test(e.linha) && e.saida.includes('Welcome to nginx!')),
      motivo: ctx => algum(ctx, e => /(^|[;&|]\s*)curl\b/.test(e.linha) && /\(7\)/.test(e.erro))
        ? 'O curl não achou ninguém nessa porta: confira com docker ps qual porta do computador leva à 80 do contêiner.' : undefined,
    },
    {
      id: 'ps', gesto: true, titulo: 'Ver o que está rodando',
      passos: [
        'docker ps lista os contêineres de pé, com a imagem, o estado e as portas.',
        'Rode-o com o nginx de pé e confira a coluna PORTS.',
      ],
      feita: ctx => algum(ctx, e => ehComando(e.linha, /(ps|ls)\b/) && /nginx/.test(e.saida) && /->80\/tcp/.test(e.saida)),
    },
    {
      id: 'logs', gesto: true, titulo: 'Ler o log do contêiner',
      passos: [
        'Tudo o que o programa de dentro escreve fica guardado no log do contêiner.',
        'Depois de pedir a página, rode docker logs com o nome do contêiner.',
        'A linha do seu pedido está lá, com o GET e o 200.',
      ],
      feita: ctx => algum(ctx, e => ehComando(e.linha, /logs\b/) && /"GET \/ HTTP\/1\.1" 200/.test(e.saida)),
    },
    {
      id: 'limpo', titulo: 'Parar e apagar o que subiu',
      passos: [
        'docker stop para o contêiner; ele continua existindo, parado.',
        'docker rm o apaga. docker ps -a mostra os parados também.',
        'Apague todos os contêineres do nginx que você criou.',
      ],
      feita: ctx => algum(ctx, e => ehComando(e.linha, /run\b/) && /nginx/.test(e.linha) && e.codigo === 0) && !ctx.docker.containers.some(c => ehNginx(c.imagemRef)),
      motivo: ctx => {
        const n = ctx.docker.containers.filter(c => ehNginx(c.imagemRef)).length;
        if (!algum(ctx, e => ehComando(e.linha, /run\b/) && /nginx/.test(e.linha) && e.codigo === 0)) return 'Primeiro suba o nginx: só se apaga o que existe.';
        return n ? `Ainda há ${n} contêiner${n > 1 ? 'es' : ''} do nginx no computador. Os parados também contam.` : undefined;
      },
    },
  ],
};

/* ── Lição 2: escrever o Dockerfile ───────────────────────────────────────── */

function fromDoDockerfile(sis: Sistema): string | null {
  const df = arquivoDoProjeto(sis, 'Dockerfile');
  if (df === null) return null;
  return instrucoes(df).find(i => i.nome === 'FROM')?.args.split(/\s+/)[0] ?? '';
}

const DOCKERFILE: DefinicaoDaLicaoDocker = {
  inicial: projetoDoAlmoxarifado,
  metas: [
    {
      id: 'base', titulo: 'Partir de uma imagem com versão',
      passos: [
        'Crie o arquivo Dockerfile na pasta do projeto: editar Dockerfile.',
        'A primeira instrução diz de que imagem partir: FROM python:3.12-slim.',
        'Sem a versão, o Docker usa a mais nova que houver no dia — e o projeto muda de Python sem ninguém pedir.',
      ],
      feita: ctx => { const f = fromDoDockerfile(ctx.sis); return !!f && /^python:\d+\.\d+/.test(f); },
      motivo: ctx => {
        const f = fromDoDockerfile(ctx.sis);
        if (f === null) return 'Ainda não há Dockerfile na pasta do projeto.';
        if (!f) return 'O Dockerfile não tem a linha FROM.';
        if (!f.startsWith('python')) return 'O programa é Python: a imagem de partida precisa ter o Python dentro.';
        if (!/:\d/.test(f)) return 'Diga a versão da imagem depois dos dois pontos: sem ela, vale a mais nova do dia.';
        return undefined;
      },
    },
    {
      id: 'constroi', titulo: 'Construir a imagem do almoxarifado',
      passos: [
        'Depois do FROM: WORKDIR /app, COPY . . e CMD ["python", "principal.py"].',
        'Construa com docker build -t almoxarifado . (o ponto é a pasta do projeto).',
        'Quem confere constrói o Dockerfile de agora de novo, num computador limpo.',
      ],
      feita: ctx => imagemComNome(ctx.docker, 'almoxarifado').length > 0 && construido(ctx).ok,
      motivo: ctx => {
        if (arquivoDoProjeto(ctx.sis, 'Dockerfile') === null) return 'Ainda não há Dockerfile na pasta do projeto.';
        if (!construido(ctx).ok) return 'O Dockerfile de agora não constrói: rode docker build e leia o erro.';
        if (!imagemComNome(ctx.docker, 'almoxarifado').length) return 'Construa com a etiqueta almoxarifado (-t almoxarifado).';
        return undefined;
      },
    },
    {
      id: 'programa', titulo: 'O programa roda pela imagem',
      passos: [
        'O almoxarifado lê o teclado. Sem -i o contêiner não tem teclado, e o primeiro input() cai.',
        `Mande as respostas pelo cano: ${ROTEIRO_DO_CADASTRO} | docker run -i --rm almoxarifado`,
        'Ou escreva as respostas na caixa "O que o teclado manda", e rode docker run -i --rm almoxarifado.',
      ],
      feita: ctx => {
        if (!construido(ctx).ok) return false;
        const c = conferir(ctx, 'roda', ['docker build -q -t conferencia . > /dev/null', `${ROTEIRO_DO_CADASTRO} | docker run -i --rm conferencia`]);
        const s = saidaDe(c.resultados[1]);
        return s.includes('1 - Corda: 5') && s.includes(DESPEDIDA);
      },
      motivo: ctx => (!construido(ctx).ok ? 'Primeiro a imagem precisa construir.' : 'A imagem constrói, mas o programa não chega ao fim: confira o CMD e rode a imagem com -i.'),
    },
    {
      id: 'sem-banco', titulo: 'Deixar o banco de casa fora da imagem',
      passos: [
        'O COPY . . leva tudo o que está na pasta, inclusive o almoxarifado.db com os materiais do clube.',
        'Quem receber a imagem recebe os dados junto. Crie um .dockerignore com o nome do arquivo.',
        'Construa de novo: o COPY passa a pular o que o .dockerignore lista.',
      ],
      feita: ctx => { const c = construido(ctx); return c.ok && !arquivosNaImagem(c.imagem!).some(a => a.endsWith('/almoxarifado.db')); },
      motivo: ctx => (!construido(ctx).ok ? 'Primeiro a imagem precisa construir.' : 'A imagem construída agora ainda leva um almoxarifado.db dentro.'),
    },
    {
      id: 'rodou', gesto: true, titulo: 'Usar o almoxarifado de dentro do contêiner',
      passos: [
        'Rode a sua imagem com -i e um roteiro de respostas: cadastre, liste e saia.',
        'O menu aparece, e o cadastro funciona, sem nada instalado no computador além do Docker.',
      ],
      feita: ctx => algum(ctx, e => ehComando(e.linha, /run\b/) && /\balmoxarifado\b/.test(e.linha) && e.saida.includes('Escolha:') && e.saida.includes(DESPEDIDA)),
    },
  ],
};

/* ── Lição 3: construir e reconstruir ─────────────────────────────────────── */

const CACHE_DO_PIP = /\[\d+\/\d+\] RUN pip install[^\n]*\n#\d+ CACHED/;

const CAMADAS: DefinicaoDaLicaoDocker = {
  inicial: () => computadorComProjeto({ 'relatorio.py': RELATORIO, 'requirements.txt': 'tabulate==0.9.0\n', Dockerfile: DOCKERFILE_DO_RELATORIO }),
  metas: [
    {
      id: 'relatorio', titulo: 'Construir e rodar o relatório',
      passos: [
        'O Dockerfile já está na pasta: construa com docker build -t relatorio:1.0 .',
        'O RUN pip install instala o tabulate dentro da imagem.',
        'Rode com docker run --rm relatorio:1.0 e confira a tabela.',
      ],
      feita: ctx => {
        if (!imagemComNome(ctx.docker, 'relatorio').length || !construido(ctx).ok) return false;
        const c = conferir(ctx, 'relatorio', ['docker build -q -t conferencia . > /dev/null', 'docker run --rm conferencia']);
        const s = saidaDe(c.resultados[1]);
        return s.includes('Material') && s.includes('Panela grande');
      },
      motivo: ctx => (!imagemComNome(ctx.docker, 'relatorio').length ? 'Ainda não há imagem com o nome relatorio no computador.' : !construido(ctx).ok ? 'O Dockerfile de agora não constrói: rode docker build e leia o erro.' : 'A imagem constrói, mas o relatório não sai: rode-a e leia o erro.'),
    },
    {
      id: 'reinstala', gesto: true, titulo: 'Ver o pip instalar de novo por causa de uma linha',
      passos: [
        'Mude qualquer coisa no relatorio.py — o título, por exemplo — e construa de novo.',
        'Leia a saída do build: o passo do pip install roda inteiro outra vez.',
        'O COPY . . copiou o código antes do pip, e o código mudou: tudo o que vem depois é refeito.',
      ],
      feita: ctx => ctx.executados.some((e, i) => ehComando(e.linha, /build\b/) && e.codigo === 0 && /RUN pip install/.test(texto(e)) && !CACHE_DO_PIP.test(texto(e))
        && ctx.executados.slice(0, i).some(a => ehComando(a.linha, /build\b/) && a.codigo === 0)),
    },
    {
      id: 'ordem', titulo: 'Instalar antes de copiar o código',
      passos: [
        'Copie primeiro só o requirements.txt, instale, e só depois copie o resto:',
        'COPY requirements.txt .',
        'RUN pip install -r requirements.txt',
        'COPY . .',
        'Quem confere constrói, muda o relatorio.py e constrói de novo: o pip precisa sair CACHED.',
      ],
      feita: ctx => {
        if (!construido(ctx).ok) return false;
        const c = conferir(ctx, 'ordem', [
          'docker build -t conferencia . > /dev/null 2>&1',
          s => { const caminho = `${PROJETO_DA_CC_IE002}/relatorio.py`; gravar(s.sis, caminho, `${acharSh(s.sis.disco, caminho)?.conteudo ?? ''}# conferido\n`); },
          'docker build -t conferencia .',
        ]);
        return CACHE_DO_PIP.test(saidaDe(c.resultados[1]));
      },
      motivo: ctx => (!construido(ctx).ok ? 'O Dockerfile de agora não constrói: rode docker build e leia o erro.' : 'Mudando o relatorio.py, o pip ainda roda de novo: alguma coisa que muda é copiada antes dele.'),
    },
    {
      id: 'viu-cache', gesto: true, titulo: 'Ver o pip sair CACHED',
      passos: [
        'Com a ordem certa, construa, mude o relatorio.py e construa de novo.',
        'O passo do pip sai CACHED: só o COPY do código e o que vem depois dele são refeitos.',
      ],
      feita: ctx => algum(ctx, e => ehComando(e.linha, /build\b/) && e.codigo === 0 && CACHE_DO_PIP.test(texto(e))),
    },
    {
      id: 'versoes', titulo: 'Guardar duas versões com etiquetas',
      passos: [
        'A etiqueta depois dos dois pontos é a versão: relatorio:1.0, relatorio:1.1.',
        'Construa a versão com a ordem consertada como relatorio:1.1, e deixe a 1.0 como estava.',
        'docker images mostra as duas, cada uma com o seu ID.',
      ],
      feita: ctx => {
        const ids = new Set(ctx.docker.imagens.filter(i => i.referencias.some(r => /^relatorio:\d+\.\d+$/.test(r))).map(i => i.id));
        return ids.size >= 2;
      },
      motivo: ctx => {
        const refs = ctx.docker.imagens.flatMap(i => i.referencias).filter(r => r.startsWith('relatorio:'));
        if (!refs.length) return 'Ainda não há imagem com o nome relatorio.';
        return refs.every(r => /^relatorio:\d+\.\d+$/.test(r)) ? 'As etiquetas apontam para a mesma imagem: construa depois de mudar o Dockerfile.' : 'Use etiquetas de versão, como relatorio:1.0 e relatorio:1.1.';
      },
    },
  ],
};

/* ── Lição 4: guardar os dados num volume ─────────────────────────────────── */

/* O input() escreve a pergunta sem quebra de linha, e a lista sai colada nela: "Escolha: 1 - Barraca: 4". */
const LISTADO = /(\d+) - ([^:\n]+): (\d+)$/gm;

function envDaImagem(img: Imagem, nome: string): string | undefined {
  const e = img.config.env.find(x => x.startsWith(`${nome}=`));
  return e?.slice(nome.length + 1);
}

/** Um volume com nome — e não o anônimo, de 64 letras — que tem um banco dentro. */
function volumesComBanco(d: Docker): string[] {
  const temDb = (n: NoSh): boolean => (n.tipo === 'arquivo' ? false : Object.entries(n.filhos ?? {}).some(([k, f]) => (f.tipo === 'arquivo' && k.endsWith('.db') && !!f.binario) || temDb(f)));
  return d.volumes.filter(v => !/^[0-9a-f]{64}$/.test(v.nome) && temDb(v.dados)).map(v => v.nome);
}

const VOLUME: DefinicaoDaLicaoDocker = {
  inicial: () => computadorComProjeto(
    { ...ALMOXARIFADO, 'banco.py': BANCO_CONFIGURAVEL, Dockerfile: DOCKERFILE_DO_ALMOXARIFADO, '.dockerignore': DOCKERIGNORE_DO_ALMOXARIFADO },
  ),
  metas: [
    {
      id: 'perdeu', gesto: true, titulo: 'Ver o cadastro sumir com o contêiner',
      passos: [
        'Construa a imagem (docker build -t almoxarifado .) e cadastre um material com --rm.',
        'Rode de novo e liste: "Nenhum material cadastrado."',
        'O banco foi gravado na camada do contêiner, e o --rm a apagou junto com ele.',
      ],
      feita: ctx => ctx.executados.some((e, i) => ehComando(e.linha, /run\b/) && e.saida.includes('Nenhum material cadastrado.')
        && ctx.executados.slice(0, i).some(a => ehComando(a.linha, /run\b/) && [...a.saida.matchAll(LISTADO)].length > 0)),
    },
    {
      id: 'lugar', titulo: 'Dizer à imagem onde guardar o banco',
      passos: [
        'O banco.py desta pasta lê o lugar do banco da variável ALMOXARIFADO_BANCO.',
        'No Dockerfile, antes do CMD: ENV ALMOXARIFADO_BANCO=/dados/almoxarifado.db',
        'A pasta /dados é a que o volume vai ocupar. Construa de novo.',
      ],
      feita: ctx => { const c = construido(ctx); return c.ok && !!envDaImagem(c.imagem!, 'ALMOXARIFADO_BANCO')?.startsWith('/'); },
      motivo: ctx => {
        const c = construido(ctx);
        if (!c.ok) return 'O Dockerfile de agora não constrói: rode docker build e leia o erro.';
        const v = envDaImagem(c.imagem!, 'ALMOXARIFADO_BANCO');
        if (v === undefined) return 'A imagem ainda não define ALMOXARIFADO_BANCO.';
        return 'Use um caminho absoluto, começando pela barra.';
      },
    },
    {
      id: 'volume', titulo: 'Guardar o banco num volume com nome',
      passos: [
        'Monte um volume na pasta do banco: docker run -i --rm -v estoque:/dados almoxarifado',
        'O volume se cria sozinho na primeira vez, e o banco vai para dentro dele.',
        'docker volume ls mostra o volume estoque.',
      ],
      feita: ctx => volumesComBanco(ctx.docker).length > 0,
      motivo: ctx => (ctx.docker.volumes.some(v => !/^[0-9a-f]{64}$/.test(v.nome)) ? 'O volume existe, mas ainda não tem banco dentro: confira se ele está montado na pasta que ALMOXARIFADO_BANCO diz.' : undefined),
    },
    {
      id: 'sobreviveu', gesto: true, titulo: 'Ver o cadastro voltar num contêiner novo',
      passos: [
        'Cadastre com o volume montado, e saia: o --rm apaga o contêiner.',
        'Rode um contêiner novo com o mesmo -v estoque:/dados e liste.',
        'O material está lá: ele morava no volume, e não no contêiner.',
      ],
      feita: ctx => algum(ctx, e => {
        if (!ehComando(e.linha, /run\b/) || !/(-v|--volume|--mount)[\s=]*(?![./~])[\w.-]+:\//.test(e.linha)) return false;
        return [...e.saida.matchAll(LISTADO)].some(m => !e.linha.includes(m[2]) && !e.entrada.includes(m[2]));
      }),
    },
    {
      id: 'conferido', titulo: 'O volume guarda para qualquer um',
      passos: [
        'Quem confere constrói a imagem de agora, cadastra com um volume e lista num contêiner novo.',
        'Se o banco não for para a pasta do volume, a lista volta vazia.',
      ],
      feita: ctx => {
        const c = construido(ctx);
        const caminho = c.ok ? envDaImagem(c.imagem!, 'ALMOXARIFADO_BANCO') : undefined;
        if (!caminho?.startsWith('/')) return false;
        const pasta = caminho.slice(0, caminho.lastIndexOf('/')) || '/';
        const r = conferir(ctx, 'volume', [
          'docker build -q -t conferencia . > /dev/null',
          `printf '1\\nCorda\\n5\\n0\\n' | docker run -i --rm -v conferido:${pasta} conferencia`,
          `printf '2\\n0\\n' | docker run -i --rm -v conferido:${pasta} conferencia`,
        ]);
        return saidaDe(r.resultados[2]).includes('Corda: 5');
      },
      motivo: () => 'Construída do jeito que está, a imagem ainda não guarda o banco onde um volume possa ficar com ele.',
    },
  ],
};

/* ── As lições do compose: o almoxarifado na web, com o banco ao lado ─────── */

const ehCompose = (linha: string, sub: RegExp) => new RegExp(`(^|[;&|]\\s*)docker\\s+compose\\s+(?:-f\\s+\\S+\\s+|-p\\s+\\S+\\s+)*${sub.source}`).test(linha);
const NENHUM = 'Nenhum material cadastrado.';
/* O --wait espera o healthcheck; sem ele, a conferência anda o relógio como quem espera olhando a tela. */
const esperar = (segundos: number) => (s: SessaoDeDocker) => andarRelogio(s.docker, segundos);

/** O compose.yaml de agora, lido como o compose o leria, ou o erro do YAML. */
function composeDoProjeto(sis: Sistema): { dados: Record<string, unknown> } | { erro: string } | null {
  const t = arquivoDoProjeto(sis, 'compose.yaml');
  if (t === null) return null;
  const doc = parseDocument(t, { uniqueKeys: true });
  if (doc.errors.length) return { erro: doc.errors[0].message.split('\n')[0] };
  const dados = doc.toJS() as unknown;
  return dados && typeof dados === 'object' && !Array.isArray(dados) ? { dados: dados as Record<string, unknown> } : { erro: 'o arquivo não é um mapa de chaves' };
}

type Mapa = Record<string, unknown>;
const mapa = (x: unknown): Mapa => (x && typeof x === 'object' && !Array.isArray(x) ? x as Mapa : {});

/** As variáveis de um serviço, nas duas formas que o compose aceita: o mapa e a lista "A=1". */
function ambienteDoServico(servico: Mapa): Record<string, string> {
  const e = servico.environment;
  if (Array.isArray(e)) return Object.fromEntries(e.map(String).map(x => { const k = x.indexOf('='); return k < 0 ? [x, ''] : [x.slice(0, k), x.slice(k + 1)]; }));
  return Object.fromEntries(Object.entries(mapa(e)).map(([k, v]) => [k, v === null || v === undefined ? '' : String(v)]));
}

/** O .env da pasta, como o compose o lê para trocar os ${...}. */
function envDoProjeto(sis: Sistema): Record<string, string> {
  const t = arquivoDoProjeto(sis, '.env') ?? '';
  const r: Record<string, string> = {};
  for (const l of t.split('\n')) {
    const m = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(l);
    if (m && !l.trim().startsWith('#')) r[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
  return r;
}

const interpolar = (v: string, env: Record<string, string>) => v.replace(/\$\{([A-Za-z_][A-Za-z0-9_]*)(?::?-[^}]*)?\}|\$([A-Za-z_][A-Za-z0-9_]*)/g, (_, a, b) => env[a ?? b] ?? '');

function servicos(sis: Sistema): Record<string, Mapa> {
  const c = composeDoProjeto(sis);
  return c && 'dados' in c ? Object.fromEntries(Object.entries(mapa(c.dados.services)).map(([k, v]) => [k, mapa(v)])) : {};
}

/** O serviço da imagem do Postgres, e o que é construído da pasta. */
const servicoDoBanco = (sis: Sistema) => Object.entries(servicos(sis)).find(([, s]) => /^postgres(:|$)/.test(String(s.image ?? '')));
const servicoDoApp = (sis: Sistema) => Object.entries(servicos(sis)).find(([, s]) => s.build !== undefined);

function igual(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) || Array.isArray(b)) return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => igual(x, b[i]));
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const ka = Object.keys(a).sort(), kb = Object.keys(b).sort();
    return igual(ka, kb) && ka.every(k => igual((a as Mapa)[k], (b as Mapa)[k]));
  }
  return a === b;
}

/** O primeiro caminho em que os dois diferem: "services.banco.healthcheck". */
function ondeDifere(a: unknown, b: unknown, c = ''): string | null {
  if (igual(a, b)) return null;
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const d = ondeDifere((a as Mapa)[k], (b as Mapa)[k], c ? `${c}.${k}` : k);
      if (d) return d;
    }
  }
  return c || 'o arquivo inteiro';
}

/** Sobe o projeto de agora num computador limpo e pede a página. */
function sobeEResponde(ctx: ContextoDoDocker): { ok: boolean; pagina: string; subida: string } {
  if (composeDoProjeto(ctx.sis) === null) return { ok: false, pagina: '', subida: '' };
  const c = conferir(ctx, 'sobe', ['docker compose up -d --build --wait', 'curl -s localhost:8000']);
  return { ok: c.resultados[0].codigo === 0, pagina: saidaDe(c.resultados[1]), subida: saidaDe(c.resultados[0]) };
}

/* ── Lição 5: o compose em YAML ───────────────────────────────────────────── */

const DADOS_DO_JSON = JSON.parse(COMPOSE_EM_JSON) as unknown;

const YAML: DefinicaoDaLicaoDocker = {
  inicial: projetoDoYaml,
  metas: [
    {
      id: 'json', gesto: true, titulo: 'Subir o projeto pelo compose em JSON',
      passos: [
        'A pasta tem um compose.json, e não um compose.yaml.',
        'O compose lê JSON, porque todo JSON também é YAML: docker compose -f compose.json up -d --build --wait',
        'Depois de ver os dois serviços de pé, desça tudo: docker compose -f compose.json down',
      ],
      feita: ctx => algum(ctx, e => e.codigo === 0 && /-f\s+compose\.json/.test(e.linha) && ehCompose(e.linha, /up\b/)),
    },
    {
      id: 'equivalente', titulo: 'Escrever o mesmo compose em YAML',
      passos: [
        'Crie o compose.yaml: editar compose.yaml.',
        'Cada chave do JSON vira uma linha "chave: valor"; o que está dentro de outra chave vai recuado dois espaços.',
        'Uma lista do JSON vira linhas começando por "- ", no recuo da lista.',
        'As aspas só são necessárias onde o texto confundiria o YAML, como "8000:8000".',
      ],
      feita: ctx => { const c = composeDoProjeto(ctx.sis); return !!c && 'dados' in c && igual(c.dados, DADOS_DO_JSON); },
      motivo: ctx => {
        const c = composeDoProjeto(ctx.sis);
        if (c === null) return 'Ainda não há compose.yaml na pasta.';
        if ('erro' in c) return `O compose.yaml não se lê como YAML: ${c.erro}`;
        return `O compose.yaml ainda diz outra coisa que o compose.json em ${ondeDifere(c.dados, DADOS_DO_JSON)}.`;
      },
    },
    {
      id: 'comentario', titulo: 'Explicar uma escolha num comentário',
      passos: [
        'O JSON não tem comentário; o YAML tem: tudo depois de # é para quem lê, e o compose ignora.',
        'Escreva no compose.yaml, por exemplo, por que o aplicativo espera o banco ficar saudável.',
      ],
      feita: ctx => /(^|\s)#\s*\S/m.test(arquivoDoProjeto(ctx.sis, 'compose.yaml') ?? ''),
    },
    {
      id: 'recuos', titulo: 'Escrever com recuo, e não com chaves',
      passos: [
        'O YAML aceita as chaves e os colchetes do JSON, mas o jeito dele é o recuo.',
        'Tire do compose.yaml as chaves { } e as aspas em volta dos nomes das chaves.',
        'A lista curta do healthcheck pode ficar entre colchetes: é o único lugar em que eles ajudam a ler.',
      ],
      feita: ctx => { const t = arquivoDoProjeto(ctx.sis, 'compose.yaml'); return t !== null && t.trim() !== '' && !/[{}]/.test(t.replace(/\$\{[^}]*\}/g, '')) && !/^\s*-?\s*["'][^"']+["']\s*:/m.test(t); },
      motivo: ctx => (arquivoDoProjeto(ctx.sis, 'compose.yaml') === null ? 'Ainda não há compose.yaml na pasta.' : 'O compose.yaml ainda tem chaves { }, ou nomes de chave entre aspas, como o JSON.'),
    },
    {
      id: 'recuo-errado', gesto: true, titulo: 'Ver o que um recuo errado faz',
      passos: [
        'No YAML o recuo é a estrutura. Tire dois espaços de uma linha de dentro do serviço banco, ou troque os espaços por um Tab.',
        'Rode docker compose up -d e leia o erro: ele diz a linha em que o YAML deixou de fazer sentido.',
        'Conserte o recuo de volta.',
      ],
      feita: ctx => algum(ctx, e => ehCompose(e.linha, /\w+/) && e.codigo !== 0 && /yaml:/.test(e.erro)),
    },
    {
      id: 'sobe', titulo: 'Subir o projeto pelo compose.yaml',
      passos: [
        'Sem o -f, o compose procura o compose.yaml sozinho: docker compose up -d --build --wait',
        'Peça a página: curl localhost:8000',
        'Quem confere sobe o compose.yaml de agora num computador limpo e pede a mesma página.',
      ],
      feita: ctx => { const r = sobeEResponde(ctx); return r.ok && r.pagina.includes(NENHUM); },
      motivo: ctx => (composeDoProjeto(ctx.sis) === null ? 'Ainda não há compose.yaml na pasta.' : 'Subido do jeito que está, o compose.yaml não chega à página do almoxarifado.'),
    },
  ],
};

/* ── Lição 6: orquestrar o aplicativo e o banco ───────────────────────────── */

const ROTEIRO_DA_PERSISTENCIA = [
  'docker compose up -d --build --wait',
  'curl -s -d nome=Corda -d quantidade=3 localhost:8000',
  'docker compose down',
  'docker compose up -d --wait',
  'curl -s localhost:8000',
];

function senhaForaDoCompose(sis: Sistema): string | undefined {
  const banco = servicoDoBanco(sis);
  if (!banco) return 'O compose.yaml ainda não tem um serviço com a imagem do Postgres.';
  const literais = Object.values(servicos(sis)).map(ambienteDoServico).map(e => e.POSTGRES_PASSWORD).filter(v => v !== undefined && !/\$\{?[A-Za-z_]/.test(v));
  if (literais.length) return 'A senha do banco está escrita dentro do compose.yaml: quem tiver o arquivo tem a senha.';
  const env = envDoProjeto(sis);
  const usadas = Object.values(servicos(sis)).map(ambienteDoServico).map(e => e.POSTGRES_PASSWORD).filter(Boolean);
  if (!usadas.length) return 'Nenhum serviço define POSTGRES_PASSWORD.';
  if (usadas.some(v => interpolar(v!, env) === '')) return 'O compose.yaml pede a senha a uma variável, mas o .env não a define.';
  if (!/^\s*\/?\.env\s*$/m.test(arquivoDoProjeto(sis, '.gitignore') ?? '')) return 'O .env tem a senha e ainda não está no .gitignore: o próximo commit o leva junto.';
  return undefined;
}

const ORQUESTRAR: DefinicaoDaLicaoDocker = {
  inicial: projetoDeOrquestrar,
  metas: [
    {
      id: 'sobe', titulo: 'Subir o aplicativo e o banco juntos',
      passos: [
        'Crie o compose.yaml com dois serviços: web, construído da pasta (build: .), e banco, da imagem postgres:16.',
        'O app.py lê quatro variáveis: BANCO_HOST, POSTGRES_DB, POSTGRES_USER e POSTGRES_PASSWORD. O BANCO_HOST é o nome do serviço do banco.',
        'O banco cria o usuário e o banco a partir das mesmas POSTGRES_DB, POSTGRES_USER e POSTGRES_PASSWORD.',
        'Publique a porta 8000 do web e suba: docker compose up -d --build --wait',
      ],
      feita: ctx => { const r = sobeEResponde(ctx); return r.ok && r.pagina.includes(NENHUM); },
      motivo: ctx => {
        if (composeDoProjeto(ctx.sis) === null) return 'Ainda não há compose.yaml na pasta.';
        const c = composeDoProjeto(ctx.sis)!;
        if ('erro' in c) return `O compose.yaml não se lê como YAML: ${c.erro}`;
        if (!servicoDoBanco(ctx.sis)) return 'Falta o serviço do banco, com a imagem postgres:16.';
        if (!servicoDoApp(ctx.sis)) return 'Falta o serviço do aplicativo, construído da pasta com build: .';
        return 'Subidos do jeito que estão, os dois não chegam à página: rode, e leia docker compose logs web. Se ele chegou antes do banco, a tarefa de esperar diz como.';
      },
    },
    {
      id: 'cadastrou', gesto: true, titulo: 'Cadastrar pela página',
      passos: [
        'O almoxarifado na web recebe o cadastro por POST: curl -d nome=Corda -d quantidade=3 localhost:8000',
        'Depois peça a lista: curl localhost:8000',
      ],
      feita: ctx => algum(ctx, e => /(^|[;&|]\s*)curl\b/.test(e.linha) && e.saida.includes('Cadastrado:')),
    },
    {
      id: 'no-banco', gesto: true, titulo: 'Ver o cadastro dentro do banco',
      passos: [
        'Entre no contêiner do banco e pergunte direto ao Postgres:',
        "docker compose exec banco psql -U clube -d almoxarifado -c 'SELECT * FROM materiais'",
      ],
      feita: ctx => algum(ctx, e => ehCompose(e.linha, /exec\b/) && /psql/.test(e.linha) && /\(\d+ rows?\)/.test(e.saida) && !/\(0 rows\)/.test(e.saida)),
    },
    {
      id: 'persiste', titulo: 'O banco sobrevive ao down',
      passos: [
        'O docker compose down apaga os contêineres. Sem volume, o banco vai junto.',
        'Monte um volume com nome na pasta dos dados do Postgres: /var/lib/postgresql/data, e declare-o em volumes: no fim do arquivo.',
        'Quem confere cadastra, desce, sobe de novo e pede a lista.',
      ],
      feita: ctx => {
        if (!sobeEResponde(ctx).ok) return false;
        const c = conferir(ctx, 'persiste', ROTEIRO_DA_PERSISTENCIA);
        return saidaDe(c.resultados[4]).includes('Corda: 3');
      },
      motivo: ctx => (!sobeEResponde(ctx).ok ? 'Primeiro os dois precisam subir juntos.' : 'Depois de um down e um up, a lista volta vazia: o banco ainda mora no contêiner.'),
    },
    {
      id: 'espera', titulo: 'O aplicativo espera o banco ficar pronto',
      passos: [
        'O Postgres leva uns segundos para aceitar conexão, e o aplicativo cai se chegar antes.',
        'Dê ao banco um healthcheck com pg_isready, e diga no web: depends_on, banco, condition: service_healthy.',
        'Quem confere sobe sem o --wait, espera alguns segundos e pede a página.',
      ],
      feita: ctx => {
        if (composeDoProjeto(ctx.sis) === null) return false;
        const c = conferir(ctx, 'espera', ['docker compose up -d --build', esperar(8), 'curl -s localhost:8000']);
        return saidaDe(c.resultados[1]).includes(NENHUM);
      },
      motivo: ctx => (composeDoProjeto(ctx.sis) === null ? 'Ainda não há compose.yaml na pasta.' : 'Subido sem o --wait, o aplicativo ainda chega antes do banco e cai: leia docker compose logs web.'),
    },
    {
      id: 'senha', titulo: 'A senha fora do compose.yaml',
      passos: [
        'Escreva a senha num arquivo .env: SENHA_DO_BANCO=uma-senha-sua',
        'No compose.yaml, os dois serviços pedem a senha por ${SENHA_DO_BANCO}: o compose troca pelo valor do .env.',
        'Ponha .env no .gitignore: o compose.yaml vai para o repositório, a senha não.',
      ],
      feita: ctx => !senhaForaDoCompose(ctx.sis) && sobeEResponde(ctx).ok,
      motivo: ctx => senhaForaDoCompose(ctx.sis) ?? 'Com a senha no .env, os dois ainda precisam subir juntos.',
    },
  ],
};

/* ── Lição 7: achar pelo log o que o arquivo não mostra ───────────────────── */

const appDoProjeto = (sis: Sistema) => arquivoDoProjeto(sis, 'app.py') ?? '';

const DIAGNOSTICAR: DefinicaoDaLicaoDocker = {
  inicial: projetoDeDiagnosticar,
  metas: [
    {
      id: 'leu-log', gesto: true, titulo: 'Ler no log por que o aplicativo caiu',
      passos: [
        'Suba como está: docker compose up -d --build',
        'docker compose ps -a mostra o web parado. O motivo não está no compose.yaml: está no log.',
        'Rode docker compose logs web e leia a última linha do erro.',
      ],
      feita: ctx => algum(ctx, e => ehCompose(e.linha, /logs\b/) && /(Connection refused|password authentication failed)/.test(e.saida)),
    },
    {
      id: 'espera', titulo: 'O aplicativo espera o banco',
      passos: [
        'O "Connection refused" quer dizer que não havia ninguém ouvindo: o aplicativo chegou antes de o banco ficar pronto.',
        'O depends_on em lista só espera o contêiner do banco começar, e não o Postgres aceitar conexão.',
        'Troque por depends_on, banco, condition: service_healthy. O banco já tem healthcheck.',
      ],
      feita: ctx => {
        const app = servicoDoApp(ctx.sis), banco = servicoDoBanco(ctx.sis);
        if (!app || !banco || !banco[1].healthcheck) return false;
        return mapa(mapa(app[1].depends_on)[banco[0]]).condition === 'service_healthy';
      },
      motivo: () => 'O aplicativo ainda sobe assim que o contêiner do banco começa, sem esperar ele ficar saudável.',
    },
    {
      id: 'senha', titulo: 'A mesma senha dos dois lados',
      passos: [
        'Com o aplicativo esperando, o log passa a dizer "password authentication failed for user clube".',
        'O log do banco diz o mesmo do lado de lá: docker compose logs banco.',
        'Compare o POSTGRES_PASSWORD do web com o do banco: os dois têm de vir da mesma variável do .env.',
        'O Postgres guarda a senha no volume na primeira vez: depois de mudar, desça com docker compose down -v.',
      ],
      feita: ctx => {
        const app = servicoDoApp(ctx.sis), banco = servicoDoBanco(ctx.sis);
        if (!app || !banco) return false;
        const env = envDoProjeto(ctx.sis);
        const a = ambienteDoServico(app[1]).POSTGRES_PASSWORD, b = ambienteDoServico(banco[1]).POSTGRES_PASSWORD;
        return !!a && !!b && /\$\{?[A-Za-z_]/.test(a) && interpolar(a, env) !== '' && interpolar(a, env) === interpolar(b, env);
      },
      motivo: () => 'O aplicativo ainda não usa a mesma senha que o banco recebe do .env.',
    },
    {
      id: 'escuta', titulo: 'O servidor ouve fora do contêiner',
      passos: [
        'Com o aplicativo de pé, o curl diz "(56) Recv failure: Connection reset by peer".',
        'O servidor ouve no 127.0.0.1, que dentro do contêiner é só o próprio contêiner: a porta publicada não chega a ele.',
        'No app.py, faça o HTTPServer ouvir em "0.0.0.0".',
      ],
      feita: ctx => /HTTPServer\(\(\s*["'](0\.0\.0\.0)?["']\s*,/.test(appDoProjeto(ctx.sis)),
      motivo: () => 'O servidor do app.py ainda ouve só por dentro do contêiner.',
    },
    {
      id: 'print', titulo: 'O que o programa escreve chega ao log',
      passos: [
        'docker compose logs web não mostra o "Almoxarifado na porta 8000" que o app.py escreve.',
        'Fora de um terminal, o Python guarda a saída num bloco e só escreve quando ele enche — e um servidor nunca enche.',
        'Escreva print(..., flush=True), ou dê ao serviço a variável PYTHONUNBUFFERED=1.',
      ],
      feita: ctx => {
        if (/print\([^)]*flush\s*=\s*True/.test(appDoProjeto(ctx.sis))) return true;
        const df = arquivoDoProjeto(ctx.sis, 'Dockerfile') ?? '';
        if (instrucoes(df).some(i => i.nome === 'ENV' && /PYTHONUNBUFFERED(=|\s+)\S/.test(i.args))) return true;
        const app = servicoDoApp(ctx.sis);
        return !!app && /^.+$/.test(ambienteDoServico(app[1]).PYTHONUNBUFFERED ?? '') && ambienteDoServico(app[1]).PYTHONUNBUFFERED !== '0';
      },
      motivo: () => 'A primeira linha que o servidor escreve ainda fica presa no buffer do Python.',
    },
    {
      id: 'funciona', titulo: 'O almoxarifado funciona sem ninguém esperar por ele',
      passos: [
        'Desça tudo, com os volumes: docker compose down -v',
        'Suba sem o --wait, como o computador do clube subiria ao ligar: docker compose up -d --build',
        'Espere alguns segundos, peça a página e leia o log do web.',
      ],
      feita: ctx => {
        if (composeDoProjeto(ctx.sis) === null) return false;
        const c = conferir(ctx, 'funciona', ['docker compose up -d --build', esperar(8), 'curl -s localhost:8000', 'docker compose logs web']);
        return saidaDe(c.resultados[1]).includes(NENHUM) && saidaDe(c.resultados[2]).includes('Almoxarifado na porta 8000');
      },
      motivo: () => 'Subido do zero e sem o --wait, o almoxarifado ainda não responde, ou não diz no log que subiu.',
    },
  ],
};


/* ── As lições do GitHub ──────────────────────────────────────────────────── */

const ehGit = (linha: string, sub: RegExp) => new RegExp(`(^|[;&|]\\s*)git\\s+${sub.source}`).test(linha);

/** O que o GitHub tem no main agora, ou null antes do primeiro push. */
const noGithub = (ctx: ContextoDoDocker) => (ctx.git ? arquivosDoRemoto(ctx.git.remotos[URL_DO_REPOSITORIO]) : null);

/** A pasta de agora como o git a enviaria: sem o que o .gitignore esconde. */
function pastaComoEnviada(sis: Sistema): Record<string, ArquivoNoGit> {
  const raiz = acharSh(sis.disco, PROJETO_DA_CC_IE002);
  const regras = ignorados(acharSh(sis.disco, `${PROJETO_DA_CC_IE002}/.gitignore`)?.conteudo);
  const r: Record<string, ArquivoNoGit> = {};
  const andar = (n: NoSh, c: string) => {
    for (const [k, f] of Object.entries(n.filhos ?? {})) {
      const rel = c ? `${c}/${k}` : k;
      if (rel === '.git' || estaIgnorado(regras, rel)) continue;
      if (f.tipo === 'pasta') andar(f, rel);
      else r[rel] = { modo: f.modo & 0o100 ? '100755' : '100644', hash: '', conteudo: f.conteudo ?? '', binario: f.binario };
    }
  };
  if (raiz) andar(raiz, '');
  return r;
}

const fluxosDe = (arquivos: Record<string, ArquivoNoGit>) => Object.keys(arquivos).filter(c => /^\.github\/workflows\/[^/]+\.ya?ml$/.test(c));
const logDe = (e: ExecucaoDaEsteira) => e.trabalhos.flatMap(t => t.passos.map(p => p.log)).join('');
const testesRodaram = (e: ExecucaoDaEsteira) => /Ran \d+ tests? in/.test(logDe(e));

/* O defeito que a conferência planta: listar devolve nada, e todo teste que lista falha. */
const QUEBRA = '\n\ndef listar(conexao):\n    return []\n';

const esteiraGuardada = new Map<string, ExecucaoDaEsteira[]>();
/** A esteira rodada sobre a pasta de agora, como se ela tivesse sido enviada — com o defeito, ou sem. */
function esteiraDaPasta(ctx: ContextoDoDocker, quebrar: boolean): ExecucaoDaEsteira[] {
  const arquivos = pastaComoEnviada(ctx.sis);
  if (quebrar && arquivos['banco.py']) arquivos['banco.py'] = { ...arquivos['banco.py'], conteudo: `${arquivos['banco.py'].conteudo}${QUEBRA}` };
  const id = `${quebrar}\u0002${JSON.stringify(Object.entries(arquivos).sort().map(([k, v]) => [k, v.conteudo]))}`;
  const ja = esteiraGuardada.get(id);
  if (ja) return ja;
  const r = rodarAEsteira({ numero: 1, ramo: 'main', commit: '0'.repeat(40), mensagem: 'conferência', arquivos, agora: ctx.docker.agora }, ctx.motor, imagensDoComputador());
  if (esteiraGuardada.size > 20) esteiraGuardada.clear();
  esteiraGuardada.set(id, r);
  return r;
}

const INTEGRACAO: DefinicaoDaLicaoDocker = {
  inicial: projetoDaIntegracao,
  metas: [
    {
      id: 'enviou', gesto: true, titulo: 'Pôr o projeto no GitHub',
      passos: [
        'Comece o repositório na pasta do projeto: git init',
        'Prepare tudo e faça o primeiro commit: git add . e git commit -m "Almoxarifado em contêiner"',
        `Ligue ao repositório do clube no GitHub: git remote add origin ${URL_DO_REPOSITORIO}`,
        'Envie, dizendo de onde o main vai acompanhar: git push -u origin main',
      ],
      feita: ctx => algum(ctx, e => ehGit(e.linha, /push\b/) && e.codigo === 0) && !!noGithub(ctx),
    },
    {
      id: 'fluxo', titulo: 'Um fluxo que roda a cada push',
      passos: [
        'O GitHub lê os fluxos da pasta .github/workflows: crie .github/workflows/verificar.yml',
        'Diga quando ele roda (on: push) e numa máquina de quê (runs-on: ubuntu-latest), dentro de jobs:.',
        'Cada passo de steps: é uma ação (uses:) ou um comando (run:).',
        'Envie o arquivo com um commit e um git push: o GitHub só lê o que chegou lá.',
      ],
      feita: ctx => {
        const remoto = noGithub(ctx);
        return !!remoto && (ctx.execucoes ?? []).some(e => !e.erro && remoto[e.arquivo] !== undefined);
      },
      motivo: ctx => {
        const remoto = noGithub(ctx);
        if (!remoto) return 'O projeto ainda não está no GitHub.';
        if (!fluxosDe(remoto).length) return 'O GitHub ainda não tem nenhum arquivo em .github/workflows.';
        const erro = (ctx.execucoes ?? []).filter(e => e.erro).pop();
        return erro ? `O GitHub não conseguiu ler o fluxo: ${erro.erro!.split('\n')[1] ?? erro.erro}` : 'O fluxo que está no GitHub não roda no push ao main.';
      },
    },
    {
      id: 'verifica', titulo: 'O fluxo roda os testes, e reprova o código quebrado',
      passos: [
        'A máquina do GitHub chega vazia: o primeiro passo é uses: actions/checkout@v4, que traz o repositório.',
        'Depois, construa a imagem num run: — docker build -t almoxarifado .',
        'E rode os testes dentro dela: docker run --rm almoxarifado python -m unittest -v',
        'Quem confere roda o fluxo da pasta de agora duas vezes: com o código como está, e com o listar quebrado.',
      ],
      feita: ctx => {
        if (!fluxosDe(pastaComoEnviada(ctx.sis)).length) return false;
        const bom = esteiraDaPasta(ctx, false), ruim = esteiraDaPasta(ctx, true);
        return bom.length > 0 && bom.every(e => e.estado === 'sucesso') && bom.some(testesRodaram) && ruim.some(e => e.estado === 'falha' && testesRodaram(e));
      },
      motivo: ctx => {
        if (!fluxosDe(pastaComoEnviada(ctx.sis)).length) return 'Ainda não há fluxo em .github/workflows na pasta.';
        const bom = esteiraDaPasta(ctx, false);
        if (!bom.length) return 'O fluxo da pasta não roda num push ao main.';
        const falho = bom.find(e => e.estado === 'falha');
        if (falho) return falho.erro ? 'O GitHub não consegue ler o fluxo da pasta.' : `Com o código como está, o fluxo falha em "${falho.trabalhos.flatMap(t => t.passos).find(p => p.estado === 'falha')?.nome}".`;
        if (!bom.some(testesRodaram)) return 'O fluxo passa, mas não roda teste nenhum: ele aprovaria qualquer código.';
        return 'Com o listar quebrado, o fluxo continua passando: ele não está conferindo o que os testes conferem.';
      },
    },
    {
      id: 'viu-falhar', gesto: true, titulo: 'Ver o GitHub reprovar um push',
      passos: [
        'Quebre o código de propósito: no banco.py, tire o COLLATE NOCASE do listar.',
        'Faça o commit e envie. Abra a execução no painel do GitHub: o passo dos testes falha, e diz qual.',
      ],
      feita: ctx => (ctx.execucoes ?? []).some(e => e.estado === 'falha' && /FAILED \(/.test(logDe(e))),
    },
    {
      id: 'viu-passar', gesto: true, titulo: 'Ver o conserto aprovado',
      passos: [
        'Ponha o COLLATE NOCASE de volta, faça o commit e envie.',
        'A execução nova sai verde: o GitHub diz em cada commit se ele passou.',
      ],
      feita: ctx => {
        const ex = ctx.execucoes ?? [];
        const falhou = ex.findIndex(e => e.estado === 'falha' && testesRodaram(e));
        return falhou >= 0 && ex.slice(falhou + 1).some(e => e.estado === 'sucesso' && testesRodaram(e));
      },
    },
  ],
};

/* ── Lição 9: o projeto para outra pessoa rodar ───────────────────────────── */

/** Os comandos do README: as linhas dos blocos de código que chamam o docker. */
export function comandosDoReadme(readme: string): string[] {
  const r: string[] = [];
  let dentro = false;
  for (const l of readme.split('\n')) {
    if (/^\s*```/.test(l)) { dentro = !dentro; continue; }
    const linha = l.trim().replace(/^\$\s+/, '');
    if (dentro && /^docker\s/.test(linha)) r.push(linha);
  }
  return r;
}

/** O -t pede um terminal, e quem confere não tem um: o resto da linha é o da pessoa. */
const semTerminal = (linha: string) => linha.replace(/(\s)-it(\s)/, '$1-i$2').replace(/(\s)-ti(\s)/, '$1-i$2').replace(/(\s)-t(\s)/, '$1');

/** Roda o README num computador que só tem o que está no GitHub: cadastra, sai, e lista num contêiner novo. */
function outraPessoa(ctx: ContextoDoDocker): { ok: boolean; motivo?: string } {
  const remoto = noGithub(ctx);
  if (!remoto) return { ok: false, motivo: 'O projeto ainda não está no GitHub: é de lá que outra pessoa o pega.' };
  const readme = remoto['README.md']?.conteudo;
  if (readme === undefined) return { ok: false, motivo: 'O GitHub ainda não tem README.md.' };
  const comandos = comandosDoReadme(readme);
  const build = comandos.filter(c => /^docker\s+build\b/.test(c));
  const run = comandos.filter(c => /^docker\s+run\b/.test(c));
  if (!build.length || !run.length) return { ok: false, motivo: 'O README ainda não tem, num bloco de código, o docker build e o docker run.' };
  const sis = computadorComProjeto(Object.fromEntries(Object.entries(remoto).filter(([, a]) => !a.binario).map(([k, a]) => [k, a.conteudo])));
  const id = `outra\u0002${JSON.stringify(Object.entries(remoto).sort().map(([k, v]) => [k, v.conteudo]))}`;
  const c = conferir({ ...ctx, sis }, id, [
    ...build,
    `printf '1\\nCorda\\n5\\n0\\n' | ${semTerminal(run[0])}`,
    `printf '2\\n0\\n' | ${semTerminal(run[0])}`,
  ]);
  const falha = c.resultados.findIndex(r => r.codigo !== 0);
  if (falha >= 0 && falha < build.length) return { ok: false, motivo: `No computador de outra pessoa, o "${build[falha]}" do README falha: o GitHub não tem tudo o que ele precisa.` };
  const semVolume = !/\s(-v|--volume|--mount)[\s=]/.test(run[0]);
  if (falha >= 0) return { ok: false, motivo: `No computador de outra pessoa, o "${run[0]}" do README não chega ao fim${semVolume ? ': sem o volume, a pasta do banco nem existe no contêiner' : ''}.` };
  if (!saidaDe(c.resultados[c.resultados.length - 1]).includes('Corda: 5')) return { ok: false, motivo: 'Seguindo o README, o material cadastrado some quando o contêiner sai: falta o volume na linha do docker run.' };
  return { ok: true };
}

const EMPACOTAR: DefinicaoDaLicaoDocker = {
  inicial: projetoDeEmpacotar,
  preparar: [
    'git init -q',
    'git add .',
    'git commit -q -m "Almoxarifado do clube"',
    `git remote add origin ${URL_DO_REPOSITORIO}`,
    'git push -q -u origin main',
  ],
  metas: [
    {
      id: 'imagem', titulo: 'A imagem do almoxarifado, sem o banco de casa',
      passos: [
        'Escreva o Dockerfile e o .dockerignore, como na lição do Dockerfile.',
        'O banco desta pasta é o de quem programou: ele fica fora da imagem.',
      ],
      feita: ctx => { const c = construido(ctx); return c.ok && !arquivosNaImagem(c.imagem!).some(a => a.endsWith('/almoxarifado.db')); },
      motivo: ctx => (!construido(ctx).ok ? 'O Dockerfile de agora não constrói.' : 'A imagem ainda leva o almoxarifado.db de quem programou.'),
    },
    {
      id: 'dados', titulo: 'Os dados de quem usa num volume',
      passos: [
        'Quem roda o almoxarifado no computador dele precisa que o estoque sobreviva ao contêiner.',
        'ENV ALMOXARIFADO_BANCO=/dados/almoxarifado.db no Dockerfile, e um -v na linha do docker run.',
      ],
      feita: ctx => { const c = construido(ctx); return c.ok && !!envDaImagem(c.imagem!, 'ALMOXARIFADO_BANCO')?.startsWith('/'); },
      motivo: () => 'A imagem ainda não diz onde guardar o banco.',
    },
    {
      id: 'readme', titulo: 'Um README que diz como rodar',
      passos: [
        'Crie o README.md: para que serve o programa, o que é preciso (só o Docker), e os comandos.',
        'Ponha os comandos num bloco de código, entre linhas de três crases, um por linha: o docker build e o docker run com -i e o -v.',
        'Quem lê copia a linha: ela precisa funcionar como está escrita.',
      ],
      feita: ctx => {
        const t = arquivoDoProjeto(ctx.sis, 'README.md');
        if (!t) return false;
        const cs = comandosDoReadme(t);
        return cs.some(c => /^docker\s+build\b/.test(c)) && cs.some(c => /^docker\s+run\b/.test(c) && /\s-\w*i/.test(c) && /\s(-v|--volume|--mount)[\s=]/.test(c)) && /docker/i.test(t.replace(/```[\s\S]*?```/g, ''));
      },
      motivo: ctx => {
        const t = arquivoDoProjeto(ctx.sis, 'README.md');
        if (t === null) return 'Ainda não há README.md na pasta.';
        const cs = comandosDoReadme(t);
        if (!cs.some(c => /^docker\s+build\b/.test(c))) return 'O README ainda não tem o docker build num bloco de código.';
        if (!cs.some(c => /^docker\s+run\b/.test(c))) return 'O README ainda não tem o docker run num bloco de código.';
        if (!cs.some(c => /^docker\s+run\b/.test(c) && /\s-\w*i/.test(c))) return 'O almoxarifado lê o teclado: sem o -i no docker run, quem seguir o README vê o programa cair na primeira pergunta.';
        if (!cs.some(c => /^docker\s+run\b/.test(c) && /\s(-v|--volume|--mount)[\s=]/.test(c))) return 'O docker run do README ainda não monta um volume: o estoque de quem usa sumiria.';
        return 'Fora do bloco de código, o README ainda não diz o que é preciso para rodar.';
      },
    },
    {
      id: 'enviado', titulo: 'Tudo no GitHub',
      passos: [
        'Outra pessoa pega o projeto do GitHub, e não do seu computador.',
        'Faça o commit do Dockerfile, do .dockerignore e do README.md, e envie: git push.',
        'git status diz se ficou alguma coisa para trás.',
      ],
      feita: ctx => {
        const remoto = noGithub(ctx);
        if (!remoto) return false;
        return ['Dockerfile', '.dockerignore', 'README.md'].every(n => arquivoDoProjeto(ctx.sis, n) !== null && remoto[n]?.conteudo === arquivoDoProjeto(ctx.sis, n));
      },
      motivo: ctx => {
        const remoto = noGithub(ctx);
        const faltam = ['Dockerfile', '.dockerignore', 'README.md'].filter(n => arquivoDoProjeto(ctx.sis, n) === null || remoto?.[n]?.conteudo !== arquivoDoProjeto(ctx.sis, n));
        return `Ainda não chegaram ao GitHub como estão na pasta: ${faltam.join(', ')}.`;
      },
    },
    {
      id: 'outra-pessoa', titulo: 'Outra pessoa roda seguindo o README',
      passos: [
        'Quem confere pega o que está no GitHub, num computador que só tem o Docker.',
        'Roda o docker build do README, cadastra pelo docker run, sai, e roda de novo listando.',
        'O material precisa estar lá: quem seguiu as instruções não perdeu o que cadastrou.',
      ],
      feita: ctx => outraPessoa(ctx).ok,
      motivo: ctx => outraPessoa(ctx).motivo,
    },
  ],
};

export const LICOES_DA_CC_IE002: Record<LicaoDaCcIe002, DefinicaoDaLicaoDocker> = {
  'imagem-publica': IMAGEM_PUBLICA,
  dockerfile: DOCKERFILE,
  camadas: CAMADAS,
  volume: VOLUME,
  yaml: YAML,
  orquestrar: ORQUESTRAR,
  diagnosticar: DIAGNOSTICAR,
  integracao: INTEGRACAO,
  empacotar: EMPACOTAR,
};

export { DOCKERIGNORE_DO_ALMOXARIFADO };
