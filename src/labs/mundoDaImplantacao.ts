import { acharSh, gravar, type Sistema } from './bashSistema';
import { passarTempo, type ExecucaoDoCron } from './bashCron';
import { impressao, lerLinhaPublica, NOME_DO_TIPO } from './chavesSsh';
import { PROJETO_DA_CC_IE003, sistemaDoServidor } from './computadorDaCcIe003';
import { pedirNaRede, type EntregaNaRede } from './curlNaRede';
import { andarRelogio } from './dockerContainers';
import { novoDocker, type Imagem } from './dockerEstado';
import type { Contexto } from './dockerProcessos';
import { URL_DO_REPOSITORIO, rodarAEsteira, type ExecucaoDaEsteira } from './esteiraDoGithub';
import { arquivosDoRemoto, novoEstadoDoGit, programaGit, type Empurrao, type EstadoDoGit, type RepositorioRemoto } from './gitNoBash';
import { IPV4, novaInternet, semente, servidorSsh, type Internet, type Maquina } from './internet';
import { programasNaRede } from './programasNaRede';
import type { Programas } from './sshSimulado';
import { TerminalEmRede, type ResultadoNoTerminal } from './terminalEmRede';

/**
 * O mundo da CC-IE003: o computador de casa, a internet, e os três painéis
 * que se usam pelo navegador — o do provedor, onde se cria o servidor; o do
 * registro do domínio, onde o nome passa a apontar para ele; e o do GitHub,
 * onde moram o código, a esteira e os segredos dela.
 *
 * Os painéis são da plataforma, e não um programa imitado: cada provedor e
 * cada registro desenha o seu de um jeito, e o que se ensina é o que todos
 * pedem — a chave pública, o endereço, o registro A, o segredo pelo nome.
 *
 * O GitHub é um só para todas as máquinas: o repositório que o computador de
 * casa empurra é o que o servidor clona e a esteira constrói. O resto do git
 * é de cada máquina — o servidor reconstruído chega sem o clone de antes.
 */

export const DOMINIO = 'pioneiros.example';
export const SITE = `almoxarifado.${DOMINIO}`;
export const USUARIO_DO_SERVIDOR = 'deploy';
export const CASA_NO_SERVIDOR = '/home/deploy';
export const PASTA_NO_SERVIDOR = `${CASA_NO_SERVIDOR}/almoxarifado`;
export const MOTD_DO_SERVIDOR = 'Welcome to Ubuntu 24.04.3 LTS (GNU/Linux 6.8.0-90-generic x86_64)\n\n * Documentation:  https://help.ubuntu.com\n\n';

/**
 * Os endereços que o provedor entrega, na ordem. São da faixa reservada para
 * documentação (203.0.113.0/24): nenhum é de alguém de verdade. Servidor
 * reconstruído ganha o seguinte — e é por isso que o registro do domínio
 * precisa mudar junto.
 */
export const ENDERECOS_DO_PROVEDOR = ['203.0.113.10', '203.0.113.27', '203.0.113.44', '203.0.113.61', '203.0.113.78', '203.0.113.95'];

export interface ChaveNoProvedor { nome: string; linha: string; impressao: string }

export interface ServidorNoProvedor {
  id: number;
  nome: string;
  ip: string;
  criadoEm: number;
  /** O nome da chave cadastrada que o provedor pôs no authorized_keys. */
  chave: string;
  maquina: Maquina;
}

/** O que o painel do provedor sabe dizer das chaves do servidor, como o console de boot as escreve. */
export const impressoesDoServidor = (s: ServidorNoProvedor) => Object.values(s.maquina.sshd!.chaves).map(c => ({ tipo: NOME_DO_TIPO[c.tipo], impressao: impressao(c.blob) }));

/** Um pedido do navegador do laboratório, e o que voltou. */
export interface Visita { url: string; metodo: string; quando: number; entrega: EntregaNaRede }

/** Um gesto num dos painéis, como ficou registrado: é por ele que as tarefas dos painéis se conferem. */
export type AcaoNoPainel =
  | { painel: 'provedor'; tipo: 'cadastrar-chave'; nome: string; linha: string }
  | { painel: 'provedor'; tipo: 'criar-servidor'; nome: string; chave: string }
  | { painel: 'provedor'; tipo: 'destruir-servidor'; id: number }
  | { painel: 'dominio'; tipo: 'registro'; nome: string; ip: string }
  | { painel: 'dominio'; tipo: 'apagar-registro'; nome: string }
  | { painel: 'github'; tipo: 'segredo'; nome: string; valor: string }
  | { painel: 'github'; tipo: 'apagar-segredo'; nome: string }
  | { painel: 'navegador'; tipo: 'visitar'; url: string };

export interface ExecutadoNaRede {
  linha: string;
  /** A máquina em que a linha rodou: a do prompt na hora. */
  maquina: string;
  /** A máquina em que o terminal ficou: o ssh sem comando entra no servidor. */
  depois: string;
  /** As respostas que o comando pediu no meio, como o yes da chave do servidor. */
  respostas: string[];
  cwd: string;
  codigo: number;
  saida: string;
  erro: string;
  quando: number;
}

export class MundoDaImplantacao {
  readonly net: Internet = novaInternet();
  readonly casa: Maquina;
  readonly chaves: ChaveNoProvedor[] = [];
  readonly servidores: ServidorNoProvedor[] = [];
  /** O repositório do clube no GitHub, que todas as máquinas veem. */
  readonly remotos: Record<string, RepositorioRemoto> = novoEstadoDoGit([URL_DO_REPOSITORIO]).remotos;
  /** Settings › Secrets and variables › Actions, pelo nome. */
  readonly segredos: Record<string, string> = {};
  readonly execucoes: ExecucaoDaEsteira[] = [];
  /** Quantas execuções a esteira já tinha quando a lição abriu: as de antes são do preparo. */
  marcoDaLicao = 0;
  /** O mesmo, para o cron dos servidores. */
  marcoDoCron = 0;
  readonly visitas: Visita[] = [];
  readonly executados: ExecutadoNaRede[] = [];
  readonly acoes: (AcaoNoPainel & { quando: number })[] = [];
  /** O que o cron dos servidores rodou, na ordem: a cópia da noite que deu certo, e a que não deu. */
  readonly cron: (ExecucaoDoCron & { maquina: string })[] = [];
  /** Os servidores já criados, para o próximo ganhar o endereço seguinte. */
  private criados = 0;
  private readonly gits = new Map<Maquina, EstadoDoGit>();
  readonly programasDe: (m: Maquina) => Programas;
  terminal: TerminalEmRede;
  private ultimo: number | null = null;
  /** O comando que parou numa pergunta, e as respostas que ele já recebeu: é ele que fica registrado. */
  private perguntado: { linha: string; maquina: string; cwd: string; respostas: string[] } | null = null;

  constructor(casa: Sistema, readonly ctx: Contexto, private readonly imagens: Imagem[] = []) {
    this.casa = { nome: 'clube', ip: '192.168.0.20', sis: casa, docker: novoDocker(casa, imagens), publica: false };
    this.casa.docker.semente = 0x51ed2701;
    this.net.maquinas.push(this.casa);
    this.programasDe = programasNaRede(this.net, ctx, m => ({ git: programaGit(this.gitDe(m), `/home/${m.sis.usuario}`) }));
    this.terminal = new TerminalEmRede(this.net, this.casa, PROJETO_DA_CC_IE003, this.programasDe);
  }

  get agora(): number { return this.casa.sis.agora; }

  /** O git de uma máquina: o dela, com o GitHub de todas. */
  gitDe(m: Maquina): EstadoDoGit {
    let g = this.gits.get(m);
    if (!g) {
      g = { repositorios: [], remotos: this.remotos, aoEmpurrar: e => this.aoEmpurrar(e) };
      this.gits.set(m, g);
    }
    return g;
  }

  /** O push que chega ao GitHub roda a esteira, com os segredos de agora e a internet em volta do runner. */
  private aoEmpurrar(e: Empurrao) {
    const arquivos = arquivosDoRemoto(e.remoto, e.ramo);
    if (!arquivos) return;
    const c = e.remoto.commits[e.depois];
    this.execucoes.push(...rodarAEsteira({
      numero: this.execucoes.length + 1, ramo: e.ramo, commit: e.depois, mensagem: c.mensagem, arquivos, agora: this.agora,
      segredos: { ...this.segredos }, rede: { net: this.net, programasDe: this.programasDe },
    }, this.ctx, this.imagens));
  }

  /* ── O relógio ──────────────────────────────────────────────────────────── */

  /** O tempo passa igual em todas as máquinas: o certificado, o log e a cópia da noite usam a mesma hora. */
  andar(segundos: number) {
    if (segundos <= 0) return;
    for (const m of this.net.maquinas) {
      andarRelogio(m.docker, segundos);
      const ate = m.sis.agora + segundos;
      if (m !== this.casa && m.sis.crontab) {
        /* O cron do servidor roda o que estiver agendado, minuto a minuto, com o docker da máquina. */
        const r = passarTempo(m.sis, ate, { externos: this.programasDe(m), host: m.nome });
        m.sis = r.sistema;
        m.docker.host = r.sistema;
        this.cron.push(...r.execucoes.map(e => ({ ...e, maquina: m.nome })));
      } else m.sis.agora = ate;
    }
  }

  /** Anda pelo tempo que passou de verdade desde o último gesto. */
  acompanhar(agoraMs?: number) {
    if (agoraMs === undefined) return;
    if (this.ultimo !== null) this.andar(Math.floor((agoraMs - this.ultimo) / 1000));
    this.ultimo = agoraMs;
  }

  /* ── O terminal ─────────────────────────────────────────────────────────── */

  digitar(linha: string, entrada = '', agoraMs?: number): ResultadoNoTerminal {
    this.acompanhar(agoraMs);
    const antes = this.perguntado ?? { linha: linha.trim(), maquina: this.terminal.maquina.nome, cwd: this.terminal.cwd, respostas: [] };
    if (this.perguntado) this.perguntado = { ...antes, respostas: [...antes.respostas, linha] };
    const r = this.terminal.digitar(linha, entrada);
    if (r.pergunta) {
      this.perguntado = this.perguntado ?? { ...antes, respostas: [] };
      return r;
    }
    const feito = this.perguntado ?? antes;
    this.perguntado = null;
    if (feito.linha) {
      this.executados.push({
        linha: feito.linha, maquina: feito.maquina, depois: this.terminal.maquina.nome, respostas: feito.respostas,
        cwd: feito.cwd, codigo: r.codigo, quando: this.agora,
        saida: r.trechos.filter(t => t.fd === 1).map(t => t.texto).join(''),
        erro: r.trechos.filter(t => t.fd === 2).map(t => t.texto).join(''),
      });
    }
    return r;
  }

  /** O Ctrl+C no meio da pergunta: o comando desiste, e nada fica registrado. */
  desistir(): ResultadoNoTerminal {
    this.perguntado = null;
    return this.terminal.desistir();
  }

  /** O editor salva na máquina em que o terminal está: é lá que o arquivo vai morar. */
  gravar(caminho: string, texto: string): 'ok' | 'ENOENT' | 'EISDIR' | 'ENOTDIR' {
    return gravar(this.terminal.maquina.sis, caminho, texto);
  }

  /** O texto de um arquivo da máquina do terminal; `null` quando não existe, e `binario` quando o editor não abre. */
  ler(caminho: string): string | null | 'binario' | 'pasta' {
    const no = acharSh(this.terminal.maquina.sis.disco, caminho);
    if (!no) return null;
    if (no.tipo === 'pasta') return 'pasta';
    return no.binario ? 'binario' : no.conteudo ?? '';
  }

  /* ── O painel do provedor ───────────────────────────────────────────────── */

  /** Cadastra uma chave pública. A privada colada no lugar é recusada pelo que ela é. */
  cadastrarChave(nome: string, linha: string): string | null {
    const n = nome.trim();
    if (!n) return 'Dê um nome à chave, para saber depois de que computador ela é.';
    if (/PRIVATE KEY/.test(linha)) return 'Isto é uma chave privada. Ela não sai do seu computador: cole aqui o conteúdo do arquivo que termina em .pub.';
    const chave = lerLinhaPublica(linha);
    if (!chave) return 'Não é uma chave pública SSH. Ela começa por ssh-ed25519, ssh-rsa ou ecdsa-sha2-nistp256.';
    if (this.chaves.some(c => c.nome === n)) return `Já existe uma chave chamada ${n}.`;
    const imp = impressao(chave.blob);
    if (this.chaves.some(c => c.impressao === imp)) return 'Esta chave já está cadastrada.';
    this.chaves.push({ nome: n, linha: linha.trim().split(/\s+/).slice(0, 3).join(' '), impressao: imp });
    this.registrar({ painel: 'provedor', tipo: 'cadastrar-chave', nome: n, linha });
    return null;
  }

  /** Cria um servidor com o Ubuntu e o Docker, entrando só com a chave escolhida. */
  criarServidor(nome: string, nomeDaChave: string): ServidorNoProvedor | string {
    const n = nome.trim();
    if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(n)) return 'O nome do servidor usa letras minúsculas, números e hífen, como um nome de máquina.';
    const chave = this.chaves.find(c => c.nome === nomeDaChave);
    if (!chave) return 'Escolha a chave SSH com que você vai entrar. Sem ela, ninguém entra no servidor.';
    const ip = ENDERECOS_DO_PROVEDOR[this.criados];
    if (!ip) return 'O limite de servidores desta conta acabou.';
    this.criados += 1;
    const sis = sistemaDoServidor(this.agora, chave.linha);
    const maquina: Maquina = {
      nome: n, ip, sis, docker: novoDocker(sis, []), publica: true,
      sshd: servidorSsh(semente(this.net, `host-${n}-${ip}`), MOTD_DO_SERVIDOR),
    };
    maquina.docker.semente = 0x7e3a0000 + this.criados * 0x1f1f;
    maquina.docker.mundo = this.net;
    this.net.maquinas.push(maquina);
    const s: ServidorNoProvedor = { id: this.criados, nome: n, ip, criadoEm: this.agora, chave: chave.nome, maquina };
    this.servidores.push(s);
    this.registrar({ painel: 'provedor', tipo: 'criar-servidor', nome: n, chave: nomeDaChave });
    return s;
  }

  /** Destrói o servidor: o disco, os contêineres e os volumes vão juntos, e o endereço deixa de responder. */
  destruirServidor(id: number): string | null {
    const s = this.servidores.find(x => x.id === id);
    if (!s) return 'Esse servidor não existe mais.';
    /* Quem estava dentro dele cai para o computador de casa, como a conexão que o servidor fecha. */
    if (this.terminal.profundidade > 1) this.terminal = new TerminalEmRede(this.net, this.casa, PROJETO_DA_CC_IE003, this.programasDe);
    this.servidores.splice(this.servidores.indexOf(s), 1);
    this.net.maquinas.splice(this.net.maquinas.indexOf(s.maquina), 1);
    this.registrar({ painel: 'provedor', tipo: 'destruir-servidor', id });
    return null;
  }

  /* ── O painel do domínio ────────────────────────────────────────────────── */

  /** O nome completo de um registro escrito no painel: "almoxarifado" é almoxarifado.pioneiros.example. */
  static nomeCompleto(nome: string): string {
    const n = nome.trim().toLowerCase().replace(/\.$/, '');
    if (!n || n === '@') return DOMINIO;
    return n.endsWith(`.${DOMINIO}`) || n === DOMINIO ? n : `${n}.${DOMINIO}`;
  }

  definirRegistro(nome: string, ip: string): string | null {
    const completo = MundoDaImplantacao.nomeCompleto(nome);
    if (!/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)*[a-z0-9-]+\.example$/.test(completo)) return 'O nome do registro usa letras, números e hífen.';
    const m = IPV4.exec(ip.trim());
    if (!m || m.slice(1).some(x => Number(x) > 255)) return 'Um registro A aponta para um endereço IPv4, quatro números de 0 a 255 separados por ponto.';
    this.net.zona[completo] = ip.trim();
    this.registrar({ painel: 'dominio', tipo: 'registro', nome: completo, ip: ip.trim() });
    return null;
  }

  apagarRegistro(nome: string) {
    const completo = MundoDaImplantacao.nomeCompleto(nome);
    delete this.net.zona[completo];
    this.registrar({ painel: 'dominio', tipo: 'apagar-registro', nome: completo });
  }

  /* ── O painel do GitHub ─────────────────────────────────────────────────── */

  /** O GitHub guarda o nome em maiúsculas, e recusa o que começa por GITHUB_. */
  definirSegredo(nome: string, valor: string): string | null {
    const n = nome.trim().toUpperCase();
    if (!/^[A-Z_][A-Z0-9_]*$/.test(n)) return 'Secret names can only contain alphanumeric characters ([a-z], [A-Z], [0-9]) or underscores (_). Spaces are not allowed. Must start with a letter ([a-z], [A-Z]) or underscores (_).';
    if (n.startsWith('GITHUB_')) return 'Secret names must not start with GITHUB_.';
    if (!valor) return 'Secret value is required.';
    this.segredos[n] = valor;
    this.registrar({ painel: 'github', tipo: 'segredo', nome: n, valor });
    return null;
  }

  apagarSegredo(nome: string) {
    delete this.segredos[nome];
    this.registrar({ painel: 'github', tipo: 'apagar-segredo', nome });
  }

  /* ── O navegador ────────────────────────────────────────────────────────── */

  /** Uma página pedida do computador de casa, que é de onde o clube a abre. */
  visitar(url: string, agoraMs?: number): Visita {
    this.acompanhar(agoraMs);
    const u = /^[a-z]+:\/\//i.test(url.trim()) ? url.trim() : `http://${url.trim()}`;
    let entrega = pedirNaRede(this.net, this.casa, this.ctx, { url: u, metodo: 'GET', cabecalhos: [['User-Agent', 'Mozilla/5.0 (X11; Linux x86_64) Firefox/134.0']] });
    let atual = u;
    /* O navegador segue o redirecionamento sozinho, como segue o da porta 80 para a 443. */
    for (let i = 0; i < 5 && entrega.tipo === 'resposta' && [301, 302, 307, 308].includes(entrega.status); i++) {
      const para = entrega.cabecalhos.find(([k]) => k.toLowerCase() === 'location')?.[1];
      if (!para) break;
      atual = para;
      entrega = pedirNaRede(this.net, this.casa, this.ctx, { url: para, metodo: 'GET' });
    }
    const v: Visita = { url: atual, metodo: 'GET', quando: this.agora, entrega };
    this.visitas.push(v);
    this.registrar({ painel: 'navegador', tipo: 'visitar', url: atual });
    return v;
  }

  private registrar(a: AcaoNoPainel) {
    this.acoes.push({ ...a, quando: this.agora });
  }

  /** O servidor que o provedor criou por último e ainda existe: é nele que as lições trabalham. */
  get servidor(): ServidorNoProvedor | undefined {
    return this.servidores[this.servidores.length - 1];
  }
}
