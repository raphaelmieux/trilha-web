/**
 * As lições de fazer da CC-IE003 — pôr o almoxarifado no ar —, e o que cada
 * uma cobra.
 *
 * A tarefa lê três coisas, como na CC-IE002:
 *
 * - **o servidor de agora**: o que está no disco dele, o que o Docker dele tem
 *   de pé, o que o volume do banco guarda;
 * - **o GitHub**: o que o main tem e o que ele já teve — um segredo que passou
 *   por um commit continua lá, nos commits de antes;
 * - **o gesto**, que é o que o terminal e os painéis registraram: entrar no
 *   servidor, ver o site responder de fora. O que se fez fica feito.
 *
 * O que ela não faz é bater no site para conferir. Cada pedido ao almoxarifado
 * vira uma linha no log dele, e o log é o que a lição 6 manda ler: uma tela
 * que conferisse batendo poria no log uma visita que ninguém fez.
 */

import { acharSh, type NoSh } from './bashSistema';
import { lerArquivoPrivado, lerLinhaPublica, mesmaChave } from './chavesSsh';
import { CASA_DA_CC_IE003, PROJETO_DA_CC_IE003, SENHA_DE_DESENVOLVIMENTO, computadorDeCasa } from './computadorDaCcIe003';
import type { Container, Docker } from './dockerEstado';
import type { Contexto } from './dockerProcessos';
import { URL_DO_REPOSITORIO } from './esteiraDoGithub';
import type { CommitNoGit, RepositorioRemoto } from './gitNoBash';
import { estaIgnorado, ignorados } from './gitignore';
import { CASA_NO_SERVIDOR, MundoDaImplantacao, PASTA_NO_SERVIDOR, SITE, type ServidorNoProvedor } from './mundoDaImplantacao';
import { lerCluster, type ClusterPg } from './postgresSimulado';
import { CODIGO_DE_BARRAS, REFERENCIAS_DA_CC_IE003, SENHA_DO_SERVIDOR, aplicar, type PassoDaImplantacao } from './referenciasDaCcIe003';
import { APP_DO_ALMOXARIFADO } from './computadorDaCcIe002';
import { parse } from 'yaml';
import type { ExecucaoDaEsteira } from './esteiraDoGithub';
import type { MotorSqlJs } from './sqliteNoNode';
import { metasDoCadernoDaCcIe003, type LicaoDoCadernoDaCcIe003 } from './propostaDaImplantacao';

export type LicaoDaCcIe003 = 'servidor' | 'segredos' | 'dominio' | 'esteira' | 'log' | 'backup' | 'recuperacao';

export interface MetaDaImplantacao {
  id: string;
  titulo: string;
  passos: string[];
  feita: (m: MundoDaImplantacao) => boolean;
  /** O que falta, dito sem dar a resposta. */
  motivo?: (m: MundoDaImplantacao) => string | undefined;
  /** O que se fez fica feito; as outras leem o mundo de agora. */
  gesto?: boolean;
}

export interface DefinicaoDaLicaoDeImplantacao {
  metas: MetaDaImplantacao[];
  /** O que aconteceu antes de a lição abrir: as lições de antes, e o que mudou no clube desde então. */
  preparo: PassoDaImplantacao[];
}

/* ── O GitHub ─────────────────────────────────────────────────────────────── */

const URL_SEM_PONTO_GIT = URL_DO_REPOSITORIO.replace(/\.git$/, '');

export const remotoDo = (m: MundoDaImplantacao): RepositorioRemoto => m.remotos[URL_DO_REPOSITORIO];

/** O que o main do GitHub guarda agora, pelo caminho do arquivo. */
export function noMain(m: MundoDaImplantacao): Record<string, string> {
  const r = remotoDo(m);
  const h = r?.ramos.main;
  if (!h) return {};
  return Object.fromEntries(Object.entries(r.commits[h].arquivos).map(([k, a]) => [k, a.conteudo]));
}

/** Todo texto que já passou por um commit do GitHub, em qualquer arquivo: é o que quem clonou antes tem. */
function historico(m: MundoDaImplantacao): string[] {
  const r = remotoDo(m);
  if (!r) return [];
  return Object.values(r.commits).flatMap((c: CommitNoGit) => Object.values(c.arquivos).map(a => a.conteudo));
}

/* ── O servidor ───────────────────────────────────────────────────────────── */

const noServidor = (s: ServidorNoProvedor, caminho: string): NoSh | null => acharSh(s.maquina.sis.disco, caminho) ?? null;
const arquivoNoServidor = (s: ServidorNoProvedor, nome: string) => {
  const no = noServidor(s, `${PASTA_NO_SERVIDOR}/${nome}`);
  return no?.tipo === 'arquivo' ? no.conteudo ?? '' : null;
};

const valorNoEnv = (texto: string | null, nome: string) => texto === null ? null : (new RegExp(`^${nome}=(.*)$`, 'm').exec(texto)?.[1]?.trim() ?? null);

/** O contêiner de um serviço do projeto do compose da pasta do almoxarifado. */
const doProjeto = (d: Docker, servico: string): Container | undefined =>
  d.containers.find(c => c.projeto?.nome === 'almoxarifado' && c.projeto.servico === servico);

const envDoContainer = (c: Container, nome: string) => c.env.find(e => e.startsWith(`${nome}=`))?.slice(nome.length + 1);

/** O cluster do Postgres que o volume dos dados guarda: a senha que o banco aceita, e as tabelas. */
function clusterNoVolume(d: Docker): ClusterPg | null {
  const banco = doProjeto(d, 'banco');
  const nome = banco?.montagens.find(x => x.tipo === 'volume' && x.destino === '/var/lib/postgresql/data')?.origem ?? 'almoxarifado_dados';
  const vol = d.volumes.find(v => v.nome === nome);
  const no = vol && acharSh(vol.dados, '/trilha-banco.json');
  return no && no.tipo === 'arquivo' ? lerCluster(no.conteudo ?? '{}') : null;
}

/** Os nomes dos materiais que o banco guarda, lidos do SQLite que o cluster carrega. */
function materiais(motor: MotorSqlJs | undefined, c: ClusterPg | null): string[] | null {
  const b = c?.bancos.almoxarifado?.sqlite;
  if (!motor || !b) return null;
  const db = new motor.Database(Uint8Array.from(atob(b), ch => ch.charCodeAt(0)));
  try {
    const r = db.exec('SELECT nome FROM materiais ORDER BY nome') as { values: unknown[][] }[];
    return (r[0]?.values ?? []).map(v => String(v[0]));
  } catch {
    return [];
  } finally {
    db.close();
  }
}

/* ── O que o terminal e os painéis registraram ────────────────────────────── */

const curlDeCasaPara = (m: MundoDaImplantacao, destino: RegExp) =>
  m.executados.some(e => e.maquina === m.casa.nome && /(^|[;&|]\s*)curl\s/.test(e.linha) && destino.test(e.linha) && e.codigo === 0 && e.saida.length > 0);

const visitouComSucesso = (m: MundoDaImplantacao, url: RegExp) =>
  m.visitas.some(v => url.test(v.url) && v.entrega.tipo === 'resposta' && v.entrega.status === 200);

/* ── Lição 2: o servidor ──────────────────────────────────────────────────── */

/** As chaves públicas que o computador de casa tem, com a privada ao lado. */
function chavesDeCasa(m: MundoDaImplantacao): Uint8Array[] {
  const pasta = acharSh(m.casa.sis.disco, `${CASA_DA_CC_IE003}/.ssh`);
  if (pasta?.tipo !== 'pasta') return [];
  return Object.entries(pasta.filhos ?? {})
    .filter(([n, f]) => n.endsWith('.pub') && f.tipo === 'arquivo' && pasta.filhos?.[n.slice(0, -4)])
    .map(([, f]) => lerLinhaPublica(f.conteudo ?? '')?.blob)
    .filter((b): b is Uint8Array => !!b);
}

function servidorComAChaveDeCasa(m: MundoDaImplantacao): ServidorNoProvedor | undefined {
  const deCasa = chavesDeCasa(m);
  return m.servidores.find(s => {
    const autorizadas = noServidor(s, '/home/deploy/.ssh/authorized_keys')?.conteudo ?? '';
    return autorizadas.split('\n').some(l => {
      const k = lerLinhaPublica(l);
      return k && deCasa.some(b => mesmaChave(b, k.blob));
    });
  });
}

const repositorioNoServidor = (m: MundoDaImplantacao, s: ServidorNoProvedor) =>
  m.gitDe(s.maquina).repositorios.find(r => r.raiz === PASTA_NO_SERVIDOR && Object.values(r.remotos).some(u => u.replace(/\.git$/, '') === URL_SEM_PONTO_GIT));

function noAr(m: MundoDaImplantacao): string | undefined {
  const s = m.servidor;
  if (!s) return 'Crie o servidor antes.';
  const d = s.maquina.docker;
  const web = doProjeto(d, 'web'), banco = doProjeto(d, 'banco');
  if (!web && !banco) return 'O compose ainda não subiu nada no servidor: rode-o na pasta do almoxarifado, lá dentro.';
  if (!banco || banco.estado !== 'running') return 'O banco não está de pé no servidor: docker compose ps -a e docker compose logs banco dizem por quê.';
  if (!web || web.estado !== 'running') return 'O aplicativo não está de pé no servidor: docker compose logs web diz por quê.';
  if (!clusterNoVolume(d)) return 'O banco não guarda os dados num volume: eles iriam embora com o contêiner.';
  return undefined;
}

const SERVIDOR: DefinicaoDaLicaoDeImplantacao = {
  preparo: [
    { linha: 'git init' },
    { linha: 'git add .' },
    { linha: 'git commit -m "Almoxarifado na web, com o banco num contêiner"' },
    { linha: `git remote add origin ${URL_DO_REPOSITORIO}` },
    { linha: 'git push -u origin main' },
  ],
  metas: [
    {
      id: 'chave',
      titulo: 'Criar o servidor que só a sua chave abre',
      passos: [
        'No terminal, crie o par de chaves: ssh-keygen -t ed25519. O Enter aceita o lugar de sempre, ~/.ssh/id_ed25519.',
        'Mostre a chave pública com cat ~/.ssh/id_ed25519.pub e copie a linha inteira, que começa por ssh-ed25519.',
        'No painel do Provedor, cadastre a chave com um nome que diga de que computador ela é.',
        'Crie o servidor escolhendo essa chave. O arquivo sem .pub é a chave privada, e ele não sai do seu computador.',
      ],
      feita: m => !!servidorComAChaveDeCasa(m),
      motivo: m => {
        if (!chavesDeCasa(m).length) return 'O computador de casa ainda não tem um par de chaves: o ssh-keygen cria.';
        if (!m.chaves.length) return 'Cadastre a chave pública no painel do Provedor.';
        if (!m.servidores.length) return 'Crie o servidor no painel do Provedor.';
        return 'O servidor foi criado com uma chave que não é a deste computador.';
      },
    },
    {
      id: 'entrou',
      titulo: 'Entrar no servidor pelo ssh, conferindo quem responde',
      passos: [
        'No terminal de casa: ssh deploy@ e o endereço que o painel do Provedor mostra.',
        'Na primeira vez o ssh mostra a impressão da chave do servidor e pergunta se continua. Compare com a impressão ED25519 que o painel mostra antes de responder yes.',
        'O prompt muda para deploy@ e o nome do servidor: daqui em diante, cada linha roda lá.',
      ],
      gesto: true,
      feita: m => m.executados.some(e => e.maquina === m.casa.nome && e.depois !== m.casa.nome && /^ssh\s/.test(e.linha) && e.codigo === 0),
      motivo: () => 'Entre no servidor pelo ssh, do terminal de casa.',
    },
    {
      id: 'clonou',
      titulo: 'Trazer o código do GitHub para o servidor',
      passos: [
        'Dentro do servidor, na pasta de casa dele: git clone e o endereço do repositório do clube.',
        'O git clone traz o histórico junto. É por ele que o servidor vai se atualizar depois, com um git pull.',
      ],
      feita: m => !!m.servidor && !!repositorioNoServidor(m, m.servidor),
      motivo: m => {
        const s = m.servidor;
        if (!s) return 'Crie o servidor antes.';
        if (noServidor(s, PASTA_NO_SERVIDOR)) return 'A pasta do almoxarifado chegou ao servidor sem o git: copiada, ela não tem de onde se atualizar. Apague-a e clone do GitHub.';
        return 'O código ainda não está no servidor: o git clone o traz do GitHub.';
      },
    },
    {
      id: 'env',
      titulo: 'Escrever no servidor o .env dele, com uma senha só dele',
      passos: [
        'O .env não vem no clone, porque o .gitignore o deixa fora do repositório. Ele se escreve no próprio servidor.',
        'Dentro do servidor, na pasta do almoxarifado: editar .env, e uma linha SENHA_DO_BANCO= com uma senha nova, de pelo menos 12 caracteres.',
        'Não copie o .env do seu computador: a senha de desenvolvimento é para a sua máquina, e a do servidor é outra.',
      ],
      feita: m => {
        const s = m.servidor;
        const v = s && valorNoEnv(arquivoNoServidor(s, '.env'), 'SENHA_DO_BANCO');
        return !!v && v !== SENHA_DE_DESENVOLVIMENTO && v.length >= 12;
      },
      motivo: m => {
        const s = m.servidor;
        if (!s) return 'Crie o servidor antes.';
        const texto = arquivoNoServidor(s, '.env');
        if (texto === null) return 'Não há .env na pasta do almoxarifado no servidor.';
        const v = valorNoEnv(texto, 'SENHA_DO_BANCO');
        if (!v) return 'O .env do servidor não tem a linha SENHA_DO_BANCO= com uma senha.';
        if (v === SENHA_DE_DESENVOLVIMENTO) return 'É a senha de desenvolvimento, a do seu computador: o servidor público precisa de uma só dele.';
        return 'A senha do servidor precisa de pelo menos 12 caracteres.';
      },
    },
    {
      id: 'no-ar',
      titulo: 'Subir o aplicativo e o banco no servidor, cada um no seu contêiner',
      passos: [
        'Dentro do servidor, na pasta do almoxarifado: docker compose up -d --build --wait.',
        'O compose constrói a imagem do aplicativo ali mesmo e baixa a do Postgres. O --wait espera o banco dizer que aceita conexão.',
        'docker compose ps mostra os dois de pé, e docker volume ls mostra o volume em que o banco guarda os dados.',
      ],
      feita: m => !noAr(m),
      motivo: m => noAr(m),
    },
    {
      id: 'de-fora',
      titulo: 'Ver o almoxarifado responder de fora, pelo endereço do servidor',
      passos: [
        'Saia do servidor com exit, para estar de novo no computador de casa.',
        'curl http:// e o endereço do servidor, com :8000 no fim. Ou abra o mesmo endereço no Navegador.',
        'A resposta veio pela internet, de outra máquina: o almoxarifado está no ar, ainda sem nome e sem cadeado.',
      ],
      gesto: true,
      feita: m => {
        const s = m.servidor;
        if (!s) return false;
        const alvo = new RegExp(`(^|//)${s.ip.replace(/\./g, '\\.')}:8000(/|\\s|$)`);
        return curlDeCasaPara(m, alvo) || visitouComSucesso(m, alvo);
      },
      motivo: () => 'Peça o almoxarifado do computador de casa, pelo endereço do servidor e a porta 8000.',
    },
  ],
};

/* ── Lição 3: os segredos ─────────────────────────────────────────────────── */

function senhaNova(m: MundoDaImplantacao): string | undefined {
  const s = m.servidor;
  if (!s) return 'Crie o servidor antes.';
  const d = s.maquina.docker;
  const cluster = clusterNoVolume(d);
  if (!cluster) return 'O banco do servidor não tem mais os dados: o volume sumiu.';
  const lista = materiais(m.ctx.sqlite, cluster);
  if (lista && !['Barraca', 'Corda', 'Lanterna'].every(x => lista.includes(x))) return 'Os materiais do clube sumiram do banco: o volume foi apagado junto. Trocar a senha não pede apagar os dados.';
  if (historico(m).some(t => t.includes(cluster.senha))) return 'A senha que o banco aceita está nos commits do GitHub. Tirar o arquivo do main não apaga os commits de antes, e quem clonou antes a tem: a senha precisa mudar.';
  if (cluster.senha.length < 12) return 'A senha nova precisa de pelo menos 12 caracteres.';
  const env = arquivoNoServidor(s, '.env');
  if (env === null) return 'O servidor ficou sem .env. O git pull apaga o arquivo que deixou de estar no repositório: ele se escreve de novo, ali.';
  if (valorNoEnv(env, 'SENHA_DO_BANCO') !== cluster.senha) return 'O .env do servidor não tem a senha que o banco aceita.';
  const web = doProjeto(d, 'web');
  if (!web || web.estado !== 'running') return 'O aplicativo não está de pé no servidor: docker compose logs web diz por quê.';
  if (envDoContainer(web, 'POSTGRES_PASSWORD') !== cluster.senha) return 'O aplicativo ainda roda com a senha de antes: o .env só vale para o contêiner criado depois dele.';
  return undefined;
}

const SEGREDOS: DefinicaoDaLicaoDeImplantacao = {
  preparo: [
    ...SERVIDOR.preparo,
    ...REFERENCIAS_DA_CC_IE003.servidor,
    /*
      O que aconteceu na semana: para o próximo voluntário não precisar
      perguntar a senha, alguém pôs o .env do servidor no repositório, e o
      servidor o recebeu num git pull. E o clube cadastrou o material.
    */
    { arquivo: `${PROJETO_DA_CC_IE003}/.env`, conteudo: `SENHA_DO_BANCO=${SENHA_DO_SERVIDOR}\n` },
    { linha: 'git add -f .env' },
    { linha: 'git commit -m "Guarda o .env do servidor, para ninguém precisar perguntar a senha"' },
    { linha: 'git push' },
    { linha: 'ssh deploy@203.0.113.10' },
    { linha: 'cd almoxarifado' },
    { linha: 'git pull' },
    { linha: 'exit' },
    { linha: 'curl -s -d nome=Barraca -d quantidade=6 http://203.0.113.10:8000' },
    { linha: 'curl -s -d nome=Corda -d quantidade=14 http://203.0.113.10:8000' },
    { linha: 'curl -s -d nome=Lanterna -d quantidade=9 http://203.0.113.10:8000' },
  ],
  metas: [
    {
      id: 'fora-do-repo',
      titulo: 'Tirar o .env do repositório',
      passos: [
        'No computador de casa: git rm --cached .env. O --cached tira o arquivo do repositório e deixa o seu na pasta.',
        'Confira que o .gitignore tem a linha .env. Ele não tira o que já foi commitado: só impede que entre de novo.',
        'git commit e git push, para o main do GitHub deixar de ter o arquivo.',
      ],
      feita: m => {
        const main = noMain(m);
        return !('.env' in main) && estaIgnorado(ignorados(main['.gitignore']), '.env');
      },
      motivo: m => {
        const main = noMain(m);
        if ('.env' in main) return 'O main do GitHub ainda tem o .env.';
        return 'O .gitignore do main não deixa o .env de fora.';
      },
    },
    {
      id: 'exemplo',
      titulo: 'Deixar no repositório um exemplo do .env, sem senha de verdade',
      passos: [
        'No computador de casa, crie .env.example com as mesmas linhas do .env e um valor que é só lembrete, como SENHA_DO_BANCO=troque-esta-senha.',
        'Ele entra no repositório: quem clona sabe que variáveis criar, sem receber o valor de nenhuma.',
        'git add .env.example, commit e push.',
      ],
      feita: m => {
        const v = valorNoEnv(noMain(m)['.env.example'] ?? null, 'SENHA_DO_BANCO');
        return v !== null && !senhasDeVerdade(m).includes(v);
      },
      motivo: m => {
        const ex = noMain(m)['.env.example'];
        if (ex === undefined) return 'O main do GitHub ainda não tem o .env.example.';
        const v = valorNoEnv(ex, 'SENHA_DO_BANCO');
        if (v === null) return 'O .env.example não tem a linha SENHA_DO_BANCO=.';
        return 'O .env.example traz uma senha de verdade: ele vai para o repositório, e o valor dele é só lembrete.';
      },
    },
    {
      id: 'senha-nova',
      titulo: 'Trocar a senha do banco, sem perder o material do clube',
      passos: [
        'A senha que estava no .env passou por um commit e ficou no histórico do GitHub: ela precisa mudar.',
        'O POSTGRES_PASSWORD só vale na primeira vez que o banco sobe. Num volume que já tem dados, quem troca a senha é o próprio banco: dentro do servidor, na pasta do almoxarifado, docker compose exec -T banco psql -U clube -d almoxarifado -c "ALTER USER clube PASSWORD \'a-senha-nova\'".',
        'git pull, para o servidor receber o main sem o .env. O git apaga o arquivo que saiu do repositório, então escreva o .env de novo, com a senha nova.',
        'docker compose up -d recria os contêineres com o .env novo. Não use down -v: o -v apaga o volume, e com ele o material do clube.',
      ],
      feita: m => !senhaNova(m),
      motivo: m => senhaNova(m),
    },
  ],
};

/** As senhas que o banco já aceitou ou que algum .env do mundo já teve: nenhuma serve de exemplo. */
function senhasDeVerdade(m: MundoDaImplantacao): string[] {
  const r: string[] = [SENHA_DE_DESENVOLVIMENTO, SENHA_DO_SERVIDOR];
  const s = m.servidor;
  if (s) {
    const c = clusterNoVolume(s.maquina.docker);
    if (c) r.push(c.senha);
    const v = valorNoEnv(arquivoNoServidor(s, '.env'), 'SENHA_DO_BANCO');
    if (v) r.push(v);
  }
  return r;
}

/* ── Lição 4: o domínio e o HTTPS ─────────────────────────────────────────── */

function emDiaComOMain(m: MundoDaImplantacao, nome: string): boolean {
  const s = m.servidor;
  return !!s && arquivoNoServidor(s, nome) === (noMain(m)[nome] ?? null);
}

const DOMINIO: DefinicaoDaLicaoDeImplantacao = {
  preparo: [...SEGREDOS.preparo, ...REFERENCIAS_DA_CC_IE003.segredos],
  metas: [
    {
      id: 'registro',
      titulo: 'Fazer o nome do almoxarifado apontar para o servidor',
      passos: [
        'No painel do Domínio, crie um registro do tipo A com o nome almoxarifado e o endereço do servidor.',
        'O registro A liga um nome a um endereço IPv4. Depois dele, almoxarifado.pioneiros.example chega ao servidor de qualquer lugar.',
      ],
      feita: m => !!m.servidor && m.net.zona[SITE] === m.servidor.ip,
      motivo: m => {
        const ip = m.net.zona[SITE];
        if (!ip) return `Ainda não há registro para ${SITE}.`;
        return `O registro de ${SITE} aponta para ${ip}, que não é o servidor.`;
      },
    },
    {
      id: 'porta-fechada',
      titulo: 'Pôr o Caddy na frente e fechar a porta 8000 para fora',
      passos: [
        'No computador de casa, crie o Caddyfile com o nome do site e, dentro das chaves, reverse_proxy web:8000.',
        'No compose.yaml, acrescente o serviço caddy, com a imagem caddy:2.10.2, as portas 80 e 443 e o Caddyfile montado em /etc/caddy/Caddyfile.',
        'Tire do web o ports "8000:8000": o Caddy o alcança pela rede do projeto, e mais ninguém precisa.',
        'Commit e push. No servidor, git pull e docker compose up -d: a mudança passa pelo repositório, e não só pelo servidor.',
      ],
      feita: m => !portaFechada(m),
      motivo: m => portaFechada(m),
    },
    {
      id: 'certificado-guardado',
      titulo: 'Guardar o certificado num volume',
      passos: [
        'O Caddy guarda o certificado em /data. Sem volume ali, cada contêiner novo pede outro ao Let\'s Encrypt, que entrega no máximo cinco iguais por semana.',
        'No serviço caddy do compose.yaml, em volumes, acrescente caddy_data:/data, e declare caddy_data em volumes, no fim do arquivo.',
      ],
      feita: m => !certificadoGuardado(m),
      motivo: m => certificadoGuardado(m),
    },
    {
      id: 'https',
      titulo: 'Abrir o almoxarifado pelo nome, com o cadeado',
      passos: [
        'Abra https://almoxarifado.pioneiros.example no Navegador, ou peça com curl do computador de casa.',
        'Se o Caddy ainda está pedindo o certificado, espere um pouco: docker compose logs caddy mostra o "certificate obtained successfully".',
      ],
      gesto: true,
      feita: m => curlDeCasaPara(m, new RegExp(`https://${SITE.replace(/\./g, '\\.')}`)) || visitouComSucesso(m, new RegExp(`^https://${SITE.replace(/\./g, '\\.')}`)),
      motivo: () => `Peça https://${SITE} do computador de casa.`,
    },
  ],
};

function portaFechada(m: MundoDaImplantacao): string | undefined {
  const s = m.servidor;
  if (!s) return 'Crie o servidor antes.';
  const d = s.maquina.docker;
  const caddy = doProjeto(d, 'caddy');
  if (!caddy || caddy.estado !== 'running') return 'Não há Caddy de pé no projeto do servidor.';
  const publica = (c: Container, porta: number) => c.portas.some(p => p.host === porta && (!p.ip || p.ip === '0.0.0.0'));
  if (!publica(caddy, 80) || !publica(caddy, 443)) return 'O Caddy precisa das portas 80 e 443 publicadas: a 80 é por onde o Let\'s Encrypt confere o nome.';
  const web = doProjeto(d, 'web');
  if (web && publica(web, 8000)) return 'O almoxarifado ainda responde na porta 8000, por fora do Caddy e sem HTTPS.';
  if (!emDiaComOMain(m, 'compose.yaml') || !emDiaComOMain(m, 'Caddyfile')) return 'O compose.yaml ou o Caddyfile do servidor não é o do GitHub: a próxima atualização desfaria a mudança.';
  return undefined;
}

function certificadoGuardado(m: MundoDaImplantacao): string | undefined {
  const s = m.servidor;
  if (!s) return 'Crie o servidor antes.';
  const caddy = doProjeto(s.maquina.docker, 'caddy');
  if (!caddy) return 'Não há Caddy no projeto do servidor.';
  const vol = caddy.montagens.find(x => x.tipo === 'volume' && x.destino === '/data');
  if (!vol) return 'O /data do Caddy não está num volume: o certificado iria embora com o contêiner.';
  const v = s.maquina.docker.volumes.find(x => x.nome === vol.origem);
  const cert = v && acharSh(v.dados, `/caddy/certificates/acme-v02.api.letsencrypt.org-directory/${SITE}/${SITE}.json`);
  if (!cert) return 'O volume do Caddy ainda não tem o certificado do site.';
  if (!emDiaComOMain(m, 'compose.yaml')) return 'O compose.yaml do servidor não é o do GitHub.';
  return undefined;
}

/* ── Lição 5: a esteira que publica ───────────────────────────────────────── */

const curto = (h: string) => h.slice(0, 7);

/** As execuções da esteira desde que a lição abriu: as do preparo não são da pessoa. */
const execucoesDaLicao = (m: MundoDaImplantacao): ExecucaoDaEsteira[] => m.execucoes.slice(m.marcoDaLicao);

/** A execução que entrou no servidor e puxou o próprio commit: é isso que "publicou sozinha" quer dizer. */
const publicou = (e: ExecucaoDaEsteira) => e.estado === 'sucesso'
  && e.trabalhos.some(t => t.estado === 'sucesso' && t.passos.some(p => p.log.includes(`..${curto(e.commit)}\n`)));

function chaveDaEsteira(m: MundoDaImplantacao): string | undefined {
  const s = m.servidor;
  if (!s) return 'Crie o servidor antes.';
  const valor = Object.values(m.segredos).find(v => v.includes('PRIVATE KEY'));
  if (!valor) return 'A esteira ainda não tem uma chave: a privada vai num segredo do GitHub.';
  const k = lerArquivoPrivado(valor);
  if (k === 'invalido') return 'O segredo não tem a chave privada inteira: copie o arquivo do começo ao fim, com as linhas BEGIN e END.';
  const pessoais = m.chaves.map(c => lerLinhaPublica(c.linha)?.blob).filter((b): b is Uint8Array => !!b);
  if (pessoais.some(b => mesmaChave(b, k.blob))) return 'É a sua própria chave: se ela vazar da esteira, quem a tem entra como você. A esteira ganha um par só dela.';
  const autorizadas = noServidor(s, '/home/deploy/.ssh/authorized_keys')?.conteudo ?? '';
  if (!autorizadas.split('\n').some(l => { const p = lerLinhaPublica(l); return p && mesmaChave(p.blob, k.blob); })) return 'O servidor não conhece a chave da esteira: a pública dela vai no authorized_keys de lá.';
  if (historico(m).some(t => t.includes('PRIVATE KEY'))) return 'Uma chave privada passou por um commit do GitHub: ela não serve mais. Crie outra, e guarde-a só no segredo.';
  return undefined;
}

type Mapa = Record<string, unknown>;
const mapa = (x: unknown): Mapa => (x && typeof x === 'object' && !Array.isArray(x) ? x as Mapa : {});
const lista = (x: unknown): unknown[] => (Array.isArray(x) ? x : x === undefined || x === null ? [] : [x]);
const comandosDoTrabalho = (j: Mapa) => lista(j.steps).map(p => String(mapa(p).run ?? ''));

/** O que o fluxo do main faz: dispara no push para o main, verifica num trabalho e publica noutro, que espera o primeiro. */
function verificaAntes(m: MundoDaImplantacao): string | undefined {
  const fluxos = Object.entries(noMain(m)).filter(([c]) => /^\.github\/workflows\/[^/]+\.ya?ml$/.test(c));
  if (!fluxos.length) return 'O main ainda não tem um fluxo em .github/workflows.';
  let motivo = 'Nenhum fluxo tem um trabalho que entra no servidor pelo ssh para publicar.';
  for (const [, texto] of fluxos) {
    let dados: Mapa;
    try { dados = mapa(parse(texto)); } catch { motivo = 'O fluxo não é um YAML que se leia.'; continue; }
    const on = dados.on ?? dados.true;
    const push = typeof on === 'string' ? (on === 'push' ? {} : null) : Array.isArray(on) ? (on.includes('push') ? {} : null) : mapa(on).push !== undefined ? mapa(mapa(on).push) : null;
    const jobs = mapa(dados.jobs);
    const publica = Object.entries(jobs).find(([, j]) => comandosDoTrabalho(mapa(j)).some(c => /\bssh\s/.test(c)));
    if (!publica) continue;
    if (!push) { motivo = 'O fluxo que publica não dispara no push.'; continue; }
    const ramos = lista(push.branches).map(String);
    if (ramos.length && !ramos.includes('main')) { motivo = 'O fluxo que publica não dispara no push para o main.'; continue; }
    if (!ramos.length) { motivo = 'O fluxo publica em todo push, de qualquer ramo: um ramo de teste iria parar no servidor. Restrinja ao main.'; continue; }
    const precisa = lista(mapa(publica[1]).needs).map(String);
    if (!precisa.length) { motivo = `O trabalho ${publica[0]} publica sem esperar a verificação: um push quebrado iria direto para o servidor.`; continue; }
    const verifica = precisa.some(n => comandosDoTrabalho(mapa(jobs[n])).some(c => /docker (compose )?build|py_compile|unittest|pytest/.test(c)));
    if (!verifica) { motivo = `O trabalho ${publica[0]} espera ${precisa.join(', ')}, que não verifica nada: ele precisa construir a imagem ou rodar uma conferência.`; continue; }
    return undefined;
  }
  return motivo;
}

const ESTEIRA: DefinicaoDaLicaoDeImplantacao = {
  preparo: [...DOMINIO.preparo, ...REFERENCIAS_DA_CC_IE003.dominio],
  metas: [
    {
      id: 'chave-da-esteira',
      titulo: 'Dar à esteira uma chave só dela, guardada num segredo',
      passos: [
        'No computador de casa, crie outro par: ssh-keygen -t ed25519 -f ~/.ssh/esteira -N "". Esse par é da esteira, e não seu.',
        'Ponha a pública no servidor: cat ~/.ssh/esteira.pub | ssh deploy@ e o endereço do servidor, com "cat >> ~/.ssh/authorized_keys" no fim.',
        'Mostre a privada com cat ~/.ssh/esteira, copie do BEGIN ao END e guarde no painel do GitHub num segredo, como CHAVE_DO_SERVIDOR.',
        'Guarde o nome do servidor noutro segredo, SERVIDOR. A chave privada nunca vai para um arquivo do repositório.',
      ],
      feita: m => !chaveDaEsteira(m),
      motivo: m => chaveDaEsteira(m),
    },
    {
      id: 'verifica-antes',
      titulo: 'Escrever o fluxo que verifica e só então publica',
      passos: [
        'No computador de casa, crie .github/workflows/publicar.yml, com on: push e branches: [main].',
        'Um trabalho verificar, que faz o checkout e constrói a imagem com docker build.',
        'Um trabalho publicar com needs: verificar: ele só roda se o verificar passar.',
        'No publicar, escreva a chave do segredo num arquivo com chmod 600, ponha o servidor no known_hosts com ssh-keyscan e rode pelo ssh: cd almoxarifado && git pull && docker compose up -d --build --wait.',
      ],
      feita: m => !verificaAntes(m),
      motivo: m => verificaAntes(m),
    },
    {
      id: 'publicou-sozinha',
      titulo: 'Ver um push chegar ao servidor sem ninguém entrar nele',
      passos: [
        'git add, commit e git push do fluxo. O push dispara a esteira no GitHub.',
        'No painel do GitHub, abra a execução: o verificar, depois o publicar, com o git pull trazendo o commit que você enviou.',
        'Se um passo falhou, o log dele diz por quê: a chave aberta demais, o servidor fora do known_hosts, um segredo com o nome errado.',
      ],
      gesto: true,
      feita: m => execucoesDaLicao(m).some(publicou),
      motivo: m => {
        const es = execucoesDaLicao(m);
        if (!es.length) return 'Ainda não houve push depois que o fluxo existe.';
        const ultima = es[es.length - 1];
        if (ultima.estado === 'falha') return 'A última execução falhou: abra-a no painel do GitHub e veja em que passo.';
        return 'A execução passou, mas não publicou: nenhum passo trouxe o commit para o servidor.';
      },
    },
  ],
};

/* ── Lição 6: o erro de produção ──────────────────────────────────────────── */

const ESTA_NO_LOG = /NumericValueOutOfRange|integer out of range/;
const pediuComCodigo = (e: { linha: string }) => new RegExp(`quantidade=\\d{10,}`).test(e.linha);

function consertado(m: MundoDaImplantacao): string | undefined {
  const s = m.servidor;
  if (!s) return 'Crie o servidor antes.';
  const app = noMain(m)['app.py'];
  if (app === undefined || app === APP_DO_ALMOXARIFADO) return 'O app.py do main ainda é o de antes do conserto.';
  if (arquivoNoServidor(s, 'app.py') !== app) return 'O conserto está no GitHub e ainda não está no servidor.';
  const tentativas = m.executados.filter(e => e.maquina === m.casa.nome && /(^|[;&|]\s*)curl\s/.test(e.linha) && pediuComCodigo(e));
  const depois = tentativas.filter(e => e.codigo === 0 && e.saida.trim().length > 0);
  if (!depois.length) return tentativas.length ? 'O almoxarifado ainda não responde com a quantidade do código de barras: ele cai sem dizer nada.' : 'Peça de novo, do computador de casa, com a quantidade do código de barras.';
  return undefined;
}

const LOG: DefinicaoDaLicaoDeImplantacao = {
  preparo: [
    ...ESTEIRA.preparo,
    ...REFERENCIAS_DA_CC_IE003.esteira,
    /* A semana: a secretaria cadastrou o apito, e depois a lona com a leitora de código de barras no campo errado. */
    { linha: `curl -s -d nome=Apito -d quantidade=12 https://${SITE}` },
    { linha: `curl -s -d nome=Lona -d quantidade=${CODIGO_DE_BARRAS} https://${SITE}` },
    { linha: `curl -s https://${SITE}` },
  ],
  metas: [
    {
      id: 'achou',
      titulo: 'Achar no log o erro que a secretaria não viu',
      passos: [
        'A secretaria diz que o cadastro da lona "não funciona": a página volta vazia, sem mensagem nenhuma.',
        'Entre no servidor e, na pasta do almoxarifado, peça o log do aplicativo: docker compose logs web.',
        'Procure o traceback: a última linha dele diz o tipo do erro e por quê.',
      ],
      gesto: true,
      feita: m => m.executados.some(e => e.maquina !== m.casa.nome && /\blogs\b/.test(e.linha) && ESTA_NO_LOG.test(`${e.saida}${e.erro}`))
        || m.executados.some(e => e.maquina === m.casa.nome && /^ssh\s.*\blogs\b/.test(e.linha) && ESTA_NO_LOG.test(`${e.saida}${e.erro}`)),
      motivo: () => 'Leia o log do aplicativo no servidor até achar o erro.',
    },
    {
      id: 'consertado',
      titulo: 'Recusar a quantidade que não cabe, antes de ela chegar ao banco',
      passos: [
        'O banco guarda a quantidade num INTEGER, que vai até 2147483647. O código de barras tem treze algarismos: isdigit() diz que sim, e o banco recusa.',
        'No app.py do computador de casa, recuse também a quantidade grande demais, com uma resposta 400 que diga o que se espera.',
        'Commit e push: a esteira publica. Depois peça de novo, do computador de casa, com a quantidade do código de barras.',
      ],
      feita: m => !consertado(m),
      motivo: m => consertado(m),
    },
    {
      id: 'pela-esteira',
      titulo: 'Fazer o conserto chegar pelo caminho de sempre',
      passos: [
        'Não edite o app.py dentro do servidor: o próximo git pull desfaria, e ninguém saberia que o servidor tinha um código que o GitHub não tem.',
        'O conserto vai do computador de casa para o GitHub, e a esteira o leva ao servidor.',
      ],
      gesto: true,
      feita: m => execucoesDaLicao(m).some(e => publicou(e) && remotoDo(m).commits[e.commit]?.arquivos['app.py']?.conteudo !== APP_DO_ALMOXARIFADO),
      motivo: () => 'O conserto ainda não passou pela esteira.',
    },
  ],
};

/* ── Lição 7: a cópia de segurança ────────────────────────────────────────── */

/** O texto é uma cópia do banco que restaura o material de agora: o pg_dump, com a tabela e as linhas. */
function copiaQueServe(texto: string, nomes: string[]): boolean {
  if (!texto.includes('PostgreSQL database dump') || !/COPY (public\.)?materiais/.test(texto)) return false;
  return nomes.every(n => texto.includes(`\t${n}\t`));
}

/** Os nomes do material que o banco do servidor de agora guarda. */
function materialDeAgora(m: MundoDaImplantacao): string[] {
  const s = m.servidor;
  return (s && materiais(m.ctx.sqlite, clusterNoVolume(s.maquina.docker))) ?? [];
}

/** Os arquivos .sql de uma pasta, por nome, com o conteúdo. */
function sqlsEm(no: NoSh | null | undefined, base = ''): { caminho: string; texto: string; mtime: number }[] {
  if (!no || no.tipo !== 'pasta') return [];
  return Object.entries(no.filhos ?? {}).flatMap(([k, f]) => f.tipo === 'pasta'
    ? sqlsEm(f, `${base}/${k}`)
    : k.endsWith('.sql') ? [{ caminho: `${base}/${k}`, texto: f.conteudo ?? '', mtime: f.mtime }] : []);
}

const cronDaLicao = (m: MundoDaImplantacao) => m.cron.slice(m.marcoDoCron);

function copiaAgendada(m: MundoDaImplantacao): string | undefined {
  const s = m.servidor;
  if (!s) return 'Crie o servidor antes.';
  if (!s.maquina.sis.crontab?.trim()) return 'O servidor ainda não tem nada agendado: o crontab é de cada usuário, e mora no servidor.';
  const rodadas = cronDaLicao(m).filter(e => e.maquina === s.nome);
  if (!rodadas.length) return 'O cron ainda não rodou nada: espere até a hora marcada.';
  const falhou = rodadas.filter(e => e.codigo !== 0);
  const nomes = materialDeAgora(m);
  const copias = sqlsEm(noServidor(s, `${CASA_NO_SERVIDOR}`)).filter(c => copiaQueServe(c.texto, nomes));
  const daNoite = copias.some(c => rodadas.some(e => e.codigo === 0 && Math.abs(c.mtime - e.quando) < 120));
  if (daNoite) return undefined;
  if (falhou.length) {
    const ultima = falhou[falhou.length - 1];
    const disse = `${ultima.erro}${ultima.saida}`.trim().split('\n')[0];
    return `A cópia agendada falhou${disse ? `, dizendo: ${disse}` : ''}. O cron roda sem a pasta e o PATH do terminal, e corta a linha no primeiro %.`;
  }
  return 'O cron rodou, e não deixou uma cópia do banco: o que ele roda é o que está no crontab.';
}

const BACKUP: DefinicaoDaLicaoDeImplantacao = {
  preparo: [...LOG.preparo, ...REFERENCIAS_DA_CC_IE003.log],
  metas: [
    {
      id: 'script',
      titulo: 'Escrever a cópia do banco, com a data no nome, e guardá-la no repositório',
      passos: [
        'No computador de casa, crie backup.sh: ele entra na pasta do almoxarifado e roda docker compose exec -T banco pg_dump -U clube almoxarifado, mandando a saída para um arquivo em ~/backups com a data no nome, $(date +%F).',
        'O -T é porque o cron não tem terminal. Comece o script com #!/bin/sh e set -e, e use caminhos inteiros: /home/deploy/almoxarifado, /home/deploy/backups.',
        'chmod +x backup.sh, git add, commit e push: a esteira leva o script ao servidor.',
        'No servidor, rode ~/almoxarifado/backup.sh uma vez e veja o arquivo aparecer em ~/backups.',
      ],
      feita: m => {
        const s = m.servidor;
        const noRepo = remotoDo(m)?.ramos.main && remotoDo(m).commits[remotoDo(m).ramos.main].arquivos['backup.sh'];
        return !!s && !!noRepo && noRepo.modo === '100755' && sqlsEm(noServidor(s, CASA_NO_SERVIDOR)).some(c => copiaQueServe(c.texto, materialDeAgora(m)));
      },
      motivo: m => {
        const r = remotoDo(m);
        const a = r?.ramos.main ? r.commits[r.ramos.main].arquivos['backup.sh'] : undefined;
        if (!a) return 'O main do GitHub ainda não tem o backup.sh.';
        if (a.modo !== '100755') return 'O backup.sh do repositório não é executável: chmod +x antes do commit.';
        return 'O servidor ainda não tem uma cópia do banco com o material de agora: rode o backup.sh lá.';
      },
    },
    {
      id: 'agendada',
      titulo: 'Agendar a cópia para toda madrugada',
      passos: [
        'No servidor: crontab -e, ou echo com a linha e | crontab -. A linha: 5 3 * * * e o caminho inteiro do backup.sh.',
        'Mande o que a cópia escreve para um log, com >> /home/deploy/backups/backup.log 2>&1 no fim: sem isso, o erro da madrugada some.',
        'Não escreva $(date +%F) na linha do crontab: o cron corta a linha no primeiro %. A data fica dentro do script.',
        'Espere a madrugada com o botão do relógio, e confira em ~/backups a cópia das 3h05.',
      ],
      gesto: true,
      feita: m => !copiaAgendada(m),
      motivo: m => copiaAgendada(m),
    },
    {
      id: 'fora-do-servidor',
      titulo: 'Guardar a cópia fora do servidor',
      passos: [
        'A cópia que mora no servidor vai junto com ele, se ele sumir.',
        'Do computador de casa: scp -r deploy@ e o servidor, com :backups e ~/ no fim. A pasta inteira vem para casa.',
      ],
      feita: m => sqlsEm(acharSh(m.casa.sis.disco, CASA_DA_CC_IE003)).some(c => copiaQueServe(c.texto, materialDeAgora(m))),
      motivo: () => 'O computador de casa ainda não tem uma cópia do banco com o material de agora.',
    },
  ],
};

/* ── Lição 8: o plano de recuperação, cronometrado ────────────────────────── */

const SECOES_DO_MANUAL: [string, RegExp][] = [
  ['publicar', /publica/i],
  ['atualizar', /atualiz/i],
  ['derrubar', /derrub|tirar do ar|parar/i],
  ['restaurar', /restaur|recuper/i],
  ['cópia de segurança', /c[óo]pia|backup/i],
];

/** As seções do manual que existem e trazem comando: título de segunda ordem, e um bloco de código logo abaixo. */
function secoesDoManual(texto: string): Set<string> {
  const achadas = new Set<string>();
  const partes = texto.split(/^## /m).slice(1);
  for (const p of partes) {
    const titulo = p.split('\n')[0];
    if (!/```/.test(p)) continue;
    for (const [nome, re] of SECOES_DO_MANUAL) if (re.test(titulo)) achadas.add(nome);
  }
  return achadas;
}

/** O Destruir do servidor em uso, que começa o cronômetro: o primeiro desde que a lição abriu. */
const derrubada = (m: MundoDaImplantacao) => m.acoes.find(a => a.painel === 'provedor' && a.tipo === 'destruir-servidor');

export const MINUTOS_DA_RECUPERACAO = 45;

function restaurado(m: MundoDaImplantacao): string | undefined {
  const d = derrubada(m);
  if (!d) return 'Destrua o servidor no painel do provedor: o exercício começa aí, com o cronômetro.';
  const s = m.servidores.find(x => x.criadoEm >= d.quando);
  if (!s) return 'Crie o servidor novo no painel do provedor.';
  if (m.net.zona[SITE] !== s.ip) return 'O nome do almoxarifado ainda aponta para o servidor que foi destruído.';
  const dd = s.maquina.docker;
  const web = doProjeto(dd, 'web'), caddy = doProjeto(dd, 'caddy');
  if (!web || web.estado !== 'running' || !caddy || caddy.estado !== 'running') return 'O almoxarifado ainda não está de pé no servidor novo.';
  const cadd = caddy.montagens.find(x => x.destino === '/data');
  const v = cadd && dd.volumes.find(x => x.nome === cadd.origem);
  if (!v || !acharSh(v.dados, `/caddy/certificates/acme-v02.api.letsencrypt.org-directory/${SITE}/${SITE}.json`)) return 'O Caddy do servidor novo ainda não tem o certificado.';
  const lista = materiais(m.ctx.sqlite, clusterNoVolume(dd)) ?? [];
  if (!['Apito', 'Barraca', 'Corda', 'Lanterna'].every(n => lista.includes(n))) return 'O banco do servidor novo ainda não tem o material do clube: a cópia não voltou.';
  return undefined;
}

function esteiraDeVolta(m: MundoDaImplantacao): string | undefined {
  const d = derrubada(m);
  const s = d && m.servidores.find(x => x.criadoEm >= d.quando);
  if (!s) return 'Restaure o servidor antes.';
  const valor = Object.values(m.segredos).find(v => v.includes('PRIVATE KEY'));
  const k = valor ? lerArquivoPrivado(valor) : 'invalido';
  if (k === 'invalido') return 'A esteira não tem mais uma chave no segredo.';
  const autorizadas = noServidor(s, '/home/deploy/.ssh/authorized_keys')?.conteudo ?? '';
  if (!autorizadas.split('\n').some(l => { const p = lerLinhaPublica(l); return p && mesmaChave(p.blob, k.blob); })) return 'O servidor novo não conhece a chave da esteira: o próximo push não publicaria.';
  return undefined;
}

const RECUPERACAO: DefinicaoDaLicaoDeImplantacao = {
  preparo: [...BACKUP.preparo, ...REFERENCIAS_DA_CC_IE003.backup],
  metas: [
    {
      id: 'manual',
      titulo: 'Escrever o manual de operação',
      passos: [
        'No computador de casa, crie OPERACAO.md com uma seção ## para cada tarefa: publicar, atualizar, derrubar, cópia de segurança e restaurar.',
        'Cada seção traz os comandos num bloco de código: quem abrir o manual daqui a um ano não lembra de nada, e o manual é o que ele tem.',
        'Diga onde está a senha do banco sem escrevê-la: o manual vai para o repositório.',
        'git add, commit e push antes de destruir o servidor.',
      ],
      feita: m => {
        const t = noMain(m)['OPERACAO.md'] ?? '';
        return secoesDoManual(t).size === SECOES_DO_MANUAL.length && !senhasDeVerdade(m).some(x => t.includes(x));
      },
      motivo: m => {
        const t = noMain(m)['OPERACAO.md'];
        if (t === undefined) return 'O main do GitHub ainda não tem o OPERACAO.md.';
        const vazadas = senhasDeVerdade(m).filter(x => t.includes(x));
        if (vazadas.length) return 'O manual traz uma senha de verdade: ele vai para o repositório.';
        const tem = secoesDoManual(t);
        const faltam = SECOES_DO_MANUAL.map(([n]) => n).filter(n => !tem.has(n));
        return `Falta no manual, com os comandos num bloco de código: ${faltam.join(', ')}.`;
      },
    },
    {
      id: 'restaurado',
      titulo: 'Destruir o servidor e restaurar tudo seguindo só o manual',
      passos: [
        'Com o manual no GitHub, destrua o servidor no painel do provedor. Daqui em diante, o histórico do terminal está desligado: o que vale é o que o manual diz.',
        'Siga o manual: o servidor novo, o registro do domínio, o clone, o .env, o compose e a cópia mais nova do banco.',
        'O endereço do servidor novo é outro. O nome do almoxarifado precisa apontar para ele.',
      ],
      feita: m => !restaurado(m),
      motivo: m => restaurado(m),
    },
    {
      id: 'esteira-de-volta',
      titulo: 'Devolver a chave da esteira ao servidor novo',
      passos: [
        'O provedor só pôs no servidor novo a chave que você escolheu. A da esteira volta pelo mesmo caminho da lição 5: cat ~/.ssh/esteira.pub | ssh deploy@ e o endereço novo, com "cat >> ~/.ssh/authorized_keys".',
      ],
      feita: m => !esteiraDeVolta(m),
      motivo: m => esteiraDeVolta(m),
    },
    {
      id: 'no-tempo',
      titulo: `Ter o site de volta em até ${MINUTOS_DA_RECUPERACAO} minutos, contando do Destruir`,
      passos: [
        'O cronômetro começa no Destruir e para quando o almoxarifado responde de novo, com o material e o cadeado.',
        'Se passar do tempo, o manual tem um buraco: veja onde você travou, conserte o manual e recomece a lição.',
      ],
      gesto: true,
      feita: m => {
        const d = derrubada(m);
        return !!d && !restaurado(m) && m.agora - d.quando <= MINUTOS_DA_RECUPERACAO * 60;
      },
      motivo: m => {
        const d = derrubada(m);
        if (!d) return 'O cronômetro começa quando o servidor for destruído.';
        const min = Math.floor((m.agora - d.quando) / 60);
        if (min > MINUTOS_DA_RECUPERACAO) return `Já se passaram ${min} minutos: o manual precisa ficar mais curto de seguir. Recomece a lição com ele consertado.`;
        return `${min} de ${MINUTOS_DA_RECUPERACAO} minutos.`;
      },
    },
  ],
};

/* ── O registro ───────────────────────────────────────────────────────────── */

export const LICOES_DA_CC_IE003: Record<LicaoDaCcIe003, DefinicaoDaLicaoDeImplantacao> = {
  servidor: SERVIDOR,
  segredos: SEGREDOS,
  dominio: DOMINIO,
  esteira: ESTEIRA,
  log: LOG,
  backup: BACKUP,
  recuperacao: RECUPERACAO,
};

/** O mundo de uma lição como ela abre: o computador de casa, e o que aconteceu antes. */
export function mundoDaLicao(licao: LicaoDaCcIe003, ctx: Contexto): MundoDaImplantacao {
  const m = new MundoDaImplantacao(computadorDeCasa(), ctx);
  aplicar(m, LICOES_DA_CC_IE003[licao].preparo, (p, saida, codigo) => {
    if (codigo !== 0) throw new Error(`o preparo da lição ${licao} falhou em ${JSON.stringify(p)}:\n${saida}`);
  });
  /* O que o preparo fez não é da pessoa: as tarefas só contam o que ela fizer daqui em diante. */
  m.executados.length = 0;
  m.visitas.length = 0;
  m.acoes.length = 0;
  m.marcoDaLicao = m.execucoes.length;
  m.marcoDoCron = m.cron.length;
  return m;
}

/*
 * As nove lições da vereda: as sete do mundo da implantação, e as duas do
 * caderno — o plano e a apresentação —, que não abrem servidor nenhum.
 */
export type LicaoDaImplantacao = LicaoDaCcIe003 | LicaoDoCadernoDaCcIe003;

export const ehLicaoDoMundo = (l: LicaoDaImplantacao): l is LicaoDaCcIe003 => l in LICOES_DA_CC_IE003;

/** Os ids das tarefas de uma lição, do mundo ou do caderno. */
export const verificacoesDaImplantacao = (l: LicaoDaImplantacao): string[] =>
  ehLicaoDoMundo(l) ? LICOES_DA_CC_IE003[l].metas.map(m => m.id) : metasDoCadernoDaCcIe003(l).map(m => m.id);

/** O passo a passo de cada tarefa, que a moldura mostra em "Como fazer?". */
export const passosDaImplantacao = (l: LicaoDaImplantacao): Record<string, string[]> =>
  Object.fromEntries((ehLicaoDoMundo(l) ? LICOES_DA_CC_IE003[l].metas : metasDoCadernoDaCcIe003(l)).map(m => [m.id, m.passos]));
