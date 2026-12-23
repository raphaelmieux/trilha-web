import { acharSh, type NoSh } from './bashSistema';
import { comandoMostrado, portasMostradas } from './dockerContainers';
import type { Contexto } from './dockerProcessos';
import { URL_DO_REPOSITORIO, type ExecucaoDaEsteira } from './esteiraDoGithub';
import { LICOES_DA_CC_IE003, mundoDaLicao, type LicaoDaCcIe003 } from './metasDaCcIe003';
import { PROJETO_DA_CC_IE003 } from './computadorDaCcIe003';
import { PASTA_NO_SERVIDOR, impressoesDoServidor, type MundoDaImplantacao } from './mundoDaImplantacao';
import type { ResultadoNoTerminal } from './terminalEmRede';

/**
 * Um laboratório da CC-IE003 inteiro: o mundo, os gestos que ficaram feitos e
 * a conferência das tarefas. É o que o worker hospeda — e o que as travas usam
 * na mesma thread —, e a tela só recebe o retrato dele depois de cada coisa
 * feita.
 */

export interface ArquivoNoRetrato { nome: string; texto: string | null }
export interface ContainerNoRetrato { nome: string; imagem: string; estado: string; portas: string; comando: string }

export interface ServidorNoRetrato {
  id: number;
  nome: string;
  ip: string;
  chave: string;
  impressoes: { tipo: string; impressao: string }[];
  containers: ContainerNoRetrato[];
  volumes: string[];
}

export interface RetratoDaImplantacao {
  prompt: string;
  cwd: string;
  /** A máquina em que o terminal está: "clube" é o computador de casa. */
  maquina: string;
  emCasa: boolean;
  /** O comando anterior parou numa pergunta: a próxima linha é a resposta. */
  perguntando: boolean;
  /** A pasta do projeto na máquina do terminal, e os arquivos dela. */
  pasta: string;
  arquivos: ArquivoNoRetrato[];
  provedor: { chaves: { nome: string; impressao: string }[]; servidores: ServidorNoRetrato[] };
  zona: { nome: string; ip: string }[];
  github: { commits: { hash: string; mensagem: string }[]; execucoes: ExecucaoDaEsteira[]; segredos: string[] };
  metas: { id: string; feita: boolean; motivo?: string }[];
  /** A hora do mundo, em segundos desde 1970: o cron e o cronômetro usam esta. */
  agora: number;
  /** A hora do Destruir que começou o exercício de recuperação. */
  derrubadoEm?: number;
}

/** Um gesto nos painéis, como a tela o manda. */
export type PedidoDoPainel =
  | { tipo: 'cadastrar-chave'; nome: string; linha: string }
  | { tipo: 'criar-servidor'; nome: string; chave: string }
  | { tipo: 'destruir-servidor'; id: number }
  | { tipo: 'registro'; nome: string; ip: string }
  | { tipo: 'apagar-registro'; nome: string }
  | { tipo: 'segredo'; nome: string; valor: string }
  | { tipo: 'apagar-segredo'; nome: string };

/** O que o navegador mostra de uma página. */
export interface PaginaNoNavegador {
  url: string;
  /** O cadeado: a página veio por HTTPS, com um certificado que o navegador aceita. */
  segura: boolean;
  status?: number;
  tipo?: string;
  corpo?: string;
  /** A página não abriu: o que o navegador diz no lugar dela. */
  erro?: string;
}

/** O que a tela pede ao laboratório: o worker o repassa sem mexer. */
export type PedidoAImplantacao =
  | { tipo: 'abrir'; licao: LicaoDaCcIe003 }
  | { tipo: 'digitar'; linha: string; entrada: string; agoraMs: number }
  | { tipo: 'desistir' }
  | { tipo: 'gravar'; caminho: string; texto: string }
  | { tipo: 'ler'; caminho: string }
  | { tipo: 'painel'; pedido: PedidoDoPainel; agoraMs: number }
  | { tipo: 'visitar'; url: string; agoraMs: number }
  | { tipo: 'esperar'; segundos: number }
  | { tipo: 'recomecar' };

export interface RespostaDaImplantacao {
  resultado?: ResultadoNoTerminal;
  retrato: RetratoDaImplantacao;
  /** O painel recusou o pedido, ou o editor não salvou: a frase de quem recusou. */
  erro?: string;
  pagina?: PaginaNoNavegador;
  /** O texto de um arquivo aberto no editor. */
  texto?: string;
}

/** O que o Firefox escreve no lugar da página, pelo erro do caminho. */
const ERRO_DO_NAVEGADOR: Record<number, string> = {
  6: 'Não foi possível encontrar este site: o nome não tem registro no DNS.',
  7: 'Não foi possível conectar: o servidor recusou a conexão nessa porta.',
  28: 'A conexão expirou: o endereço não responde.',
  35: 'Conexão segura falhou: o servidor não tem certificado para este nome.',
  52: 'O servidor fechou a conexão sem responder.',
  56: 'A conexão foi reiniciada pelo servidor.',
};

export class LaboratorioDeImplantacao {
  private mundo: MundoDaImplantacao;
  /** O gesto feito fica feito: ter entrado no servidor não se desfaz saindo dele. */
  private readonly gestos = new Set<string>();

  constructor(readonly licao: LicaoDaCcIe003, private readonly motor: Contexto) {
    this.mundo = mundoDaLicao(licao, motor);
  }

  digitar(linha: string, entrada: string, agoraMs?: number): RespostaDaImplantacao {
    return { resultado: this.mundo.digitar(linha, entrada, agoraMs), retrato: this.retrato() };
  }

  desistir(): RespostaDaImplantacao {
    return { resultado: this.mundo.desistir(), retrato: this.retrato() };
  }

  /** O editor salva na máquina do terminal, como o nano salvaria lá. */
  gravar(caminho: string, texto: string): RespostaDaImplantacao {
    const r = this.mundo.gravar(caminho, texto);
    if (r === 'ok') return { retrato: this.retrato() };
    const pasta = caminho.slice(0, caminho.lastIndexOf('/')) || '/';
    return { retrato: this.retrato(), erro: r === 'EISDIR' ? `[ ${caminho} is a directory ]` : `[ Directory '${pasta}' does not exist ]` };
  }

  abrir(caminho: string): RespostaDaImplantacao {
    const t = this.mundo.ler(caminho);
    if (t === 'binario') return { retrato: this.retrato(), erro: `${caminho} é um arquivo binário` };
    if (t === 'pasta') return { retrato: this.retrato(), erro: `${caminho} é uma pasta` };
    return { retrato: this.retrato(), texto: t ?? '' };
  }

  painel(p: PedidoDoPainel, agoraMs?: number): RespostaDaImplantacao {
    const m = this.mundo;
    m.acompanhar(agoraMs);
    let erro: string | null = null;
    switch (p.tipo) {
      case 'cadastrar-chave': erro = m.cadastrarChave(p.nome, p.linha); break;
      case 'criar-servidor': { const s = m.criarServidor(p.nome, p.chave); erro = typeof s === 'string' ? s : null; break; }
      case 'destruir-servidor': erro = m.destruirServidor(p.id); break;
      case 'registro': erro = m.definirRegistro(p.nome, p.ip); break;
      case 'apagar-registro': m.apagarRegistro(p.nome); break;
      case 'segredo': erro = m.definirSegredo(p.nome, p.valor); break;
      case 'apagar-segredo': m.apagarSegredo(p.nome); break;
      default: { const nunca: never = p; throw new Error(`pedido de painel desconhecido: ${JSON.stringify(nunca)}`); }
    }
    return { retrato: this.retrato(), erro: erro ?? undefined };
  }

  visitar(url: string, agoraMs?: number): RespostaDaImplantacao {
    const v = this.mundo.visitar(url, agoraMs);
    const e = v.entrega;
    const pagina: PaginaNoNavegador = e.tipo === 'erro'
      ? { url: v.url, segura: false, erro: ERRO_DO_NAVEGADOR[e.codigo] ?? e.texto }
      : {
        url: v.url, segura: v.url.startsWith('https://'), status: e.status,
        tipo: e.cabecalhos.find(([k]) => k.toLowerCase() === 'content-type')?.[1],
        corpo: new TextDecoder().decode(e.corpo),
      };
    return { retrato: this.retrato(), pagina };
  }

  /** O tempo que passa sem ninguém digitar: o certificado sendo pedido, o banco subindo. */
  esperar(segundos: number): RespostaDaImplantacao {
    this.mundo.andar(segundos);
    return { retrato: this.retrato() };
  }

  recomecar(): RespostaDaImplantacao {
    this.mundo = mundoDaLicao(this.licao, this.motor);
    this.gestos.clear();
    return { retrato: this.retrato() };
  }

  retrato(): RetratoDaImplantacao {
    const m = this.mundo;
    const metas = LICOES_DA_CC_IE003[this.licao].metas.map(x => {
      let feita = this.gestos.has(x.id);
      if (!feita) {
        feita = x.feita(m);
        if (feita && x.gesto) this.gestos.add(x.id);
      }
      return { id: x.id, feita, motivo: feita ? undefined : x.motivo?.(m) };
    });
    const emCasa = m.terminal.maquina === m.casa;
    const pasta = emCasa ? PROJETO_DA_CC_IE003 : PASTA_NO_SERVIDOR;
    return {
      prompt: m.terminal.prompt(),
      cwd: m.terminal.cwd,
      maquina: m.terminal.maquina.nome,
      emCasa,
      perguntando: m.terminal.perguntando,
      pasta,
      arquivos: arquivosDe(acharSh(m.terminal.maquina.sis.disco, pasta)),
      provedor: {
        chaves: m.chaves.map(c => ({ nome: c.nome, impressao: c.impressao })),
        servidores: m.servidores.map(s => ({
          id: s.id, nome: s.nome, ip: s.ip, chave: s.chave, impressoes: impressoesDoServidor(s),
          containers: s.maquina.docker.containers.map(c => ({ nome: c.nome, imagem: c.imagemRef, estado: c.estado, portas: portasMostradas(c, s.maquina.docker), comando: comandoMostrado(c.argv) })),
          volumes: s.maquina.docker.volumes.map(v => v.nome),
        })),
      },
      zona: Object.entries(m.net.zona).map(([nome, ip]) => ({ nome, ip })).sort((a, b) => a.nome.localeCompare(b.nome)),
      github: { commits: commitsDoMain(m), execucoes: m.execucoes, segredos: Object.keys(m.segredos).sort() },
      metas,
      agora: m.agora,
      derrubadoEm: m.acoes.find(a => a.painel === 'provedor' && a.tipo === 'destruir-servidor')?.quando,
    };
  }

  atender(m: Exclude<PedidoAImplantacao, { tipo: 'abrir' }>): RespostaDaImplantacao {
    switch (m.tipo) {
      case 'digitar': return this.digitar(m.linha, m.entrada, m.agoraMs);
      case 'desistir': return this.desistir();
      case 'gravar': return this.gravar(m.caminho, m.texto);
      case 'ler': return this.abrir(m.caminho);
      case 'painel': return this.painel(m.pedido, m.agoraMs);
      case 'visitar': return this.visitar(m.url, m.agoraMs);
      case 'esperar': return this.esperar(m.segundos);
      case 'recomecar': return this.recomecar();
      default: { const nunca: never = m; throw new Error(`pedido desconhecido: ${JSON.stringify(nunca)}`); }
    }
  }

  /** Para as travas: o mundo por trás do retrato. */
  get mundoAtual(): MundoDaImplantacao { return this.mundo; }
}

function commitsDoMain(m: MundoDaImplantacao): { hash: string; mensagem: string }[] {
  const r = m.remotos[URL_DO_REPOSITORIO];
  const out: { hash: string; mensagem: string }[] = [];
  for (let h: string | null = r?.ramos.main ?? null; h; h = r.commits[h].pai) out.push({ hash: h, mensagem: r.commits[h].mensagem.split('\n')[0] });
  return out;
}

function arquivosDe(raiz: NoSh | null | undefined): ArquivoNoRetrato[] {
  const r: ArquivoNoRetrato[] = [];
  const andar = (n: NoSh, c: string) => {
    for (const [k, f] of Object.entries(n.filhos ?? {}).sort(([a], [b]) => a.localeCompare(b))) {
      if (k === '.git') continue;
      const nome = c ? `${c}/${k}` : k;
      if (f.tipo === 'pasta') andar(f, nome);
      else r.push({ nome, texto: f.binario ? null : f.conteudo ?? '' });
    }
  };
  if (raiz?.tipo === 'pasta') andar(raiz, '');
  return r;
}
