import type { Fds } from './bashExecucao';
import type { Sistema } from './bashSistema';
import type { Docker } from './dockerEstado';
import { blobDe, type ChavePublica, type TipoDeChave } from './chavesSsh';

/**
 * A internet da CC-IE003: as máquinas, os endereços e a zona de DNS que o
 * painel do registro de domínio edita.
 *
 * Até a CC-IE002 havia um computador só, e o `curl` falava com o `localhost`.
 * Implantar é pôr o programa numa máquina que não é a sua, e alcançá-la pelo
 * nome, de fora: por isso cada máquina tem o próprio disco, o próprio Docker
 * e o próprio endereço, e quem liga um nome a um endereço é a zona — que
 * começa vazia, como começa a de um domínio recém-registrado.
 *
 * O relógio é um só: as máquinas vivem no mesmo mundo, e o certificado que
 * vence, o log que tem hora e a cópia de segurança da noite precisam da mesma
 * hora em todo lugar.
 */

export interface ServidorSsh {
  /** As chaves do host, uma de cada tipo, como o `ssh-keygen -A` gera numa máquina nova. */
  chaves: Record<TipoDeChave, ChavePublica>;
  /** A versão que o servidor anuncia, que o `ssh-keyscan` mostra. */
  versao: string;
  /** O texto de boas-vindas da sessão interativa. */
  motd: string;
}

export interface Maquina {
  /** O nome que o prompt mostra e que o `hostname` escreve. */
  nome: string;
  /** O endereço público, ou o da rede de casa quando a máquina não é alcançável de fora. */
  ip: string;
  sis: Sistema;
  docker: Docker;
  /** O sshd, quando a máquina aceita conexões na porta 22. */
  sshd?: ServidorSsh;
  /** Alcançável pela internet: o computador de casa sai, mas ninguém entra nele. */
  publica: boolean;
}

export interface Internet {
  maquinas: Maquina[];
  /** Os registros A da zona: o nome completo e o endereço. */
  zona: Record<string, string>;
  /** As respostas que a pessoa já deu às perguntas do comando que está sendo refeito. */
  respostas: string[];
  /** A pergunta que o último comando deixou sem resposta. */
  pendente?: string;
  /** O `ssh` interativo que acabou de entrar: a sessão troca de máquina depois do comando. */
  entrar?: { maquina: Maquina; usuario: string };
  /** Contador para as sementes do que se sorteia: chaves, sais do known_hosts. */
  sorteios: number;
  /** O Let's Encrypt: as emissões de cada nome, que o limite semanal conta. */
  acme?: { emissoes: { nomes: string; quando: number }[]; contas: number };
}

export const novaInternet = (): Internet => ({ maquinas: [], zona: {}, respostas: [], sorteios: 0 });

export const semente = (net: Internet, coisa: string) => `${coisa}#${++net.sorteios}`;

/** As chaves de host de uma máquina nova: uma de cada tipo, como o primeiro boot as cria. */
export function servidorSsh(semente: string, motd: string): ServidorSsh {
  const tipos: TipoDeChave[] = ['ssh-rsa', 'ecdsa-sha2-nistp256', 'ssh-ed25519'];
  return {
    chaves: Object.fromEntries(tipos.map(t => [t, { tipo: t, blob: blobDe(t, `${semente}:${t}`), comentario: '' }])) as Record<TipoDeChave, ChavePublica>,
    versao: 'SSH-2.0-OpenSSH_9.6p1 Ubuntu-3ubuntu13.20',
    motd,
  };
}

export const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

export type Resolucao = { maquina: Maquina; ip: string } | { erro: 'nome' } | { erro: 'sem-resposta'; ip: string };

/**
 * O nome que um programa da máquina `de` pede, como o resolvedor dela
 * resolve: o localhost é ela mesma, o endereço é quem tem o endereço, e o
 * resto é a zona. O endereço que ninguém tem não responde — a conexão espera
 * até desistir, que é o que acontece com o IP digitado errado.
 */
export function resolver(net: Internet, de: Maquina, nome: string): Resolucao {
  const n = nome.toLowerCase().replace(/\.$/, '');
  if (n === 'localhost' || n === '127.0.0.1' || n === de.nome) return { maquina: de, ip: n === de.nome ? de.ip : '127.0.0.1' };
  if (IPV4.test(n)) {
    const m = net.maquinas.find(x => x.ip === n);
    if (m && (m.publica || m === de)) return { maquina: m, ip: n };
    return { erro: 'sem-resposta', ip: n };
  }
  const ip = net.zona[n];
  if (!ip) return { erro: 'nome' };
  const m = net.maquinas.find(x => x.ip === ip && (x.publica || x === de));
  return m ? { maquina: m, ip } : { erro: 'sem-resposta', ip };
}

/** A máquina em que um programa roda, achada pelo disco que o shell entregou. */
export function maquinaDoSistema(net: Internet, sis: Sistema): Maquina | undefined {
  return net.maquinas.find(m => m.sis === sis || m.sis.disco === sis.disco);
}

/* ── As perguntas no meio do comando ──────────────────────────────────────── */

/**
 * O terminal simulado roda um comando de uma vez, sem parar no meio. Quando
 * um programa precisa perguntar — o `ssh` diante de uma máquina que ele não
 * conhece, o `ssh-keygen` sem `-f` —, ele escreve a pergunta, deixa ela
 * pendente e para. A sessão mostra a pergunta; a resposta da pessoa volta
 * para a fila, e o comando é refeito desde o começo, achando a resposta
 * quando chegar no mesmo ponto. É por isso que esses programas perguntam
 * antes de mexer em qualquer coisa: refeito, o comando não pode fazer duas
 * vezes o que fez antes da pergunta.
 *
 * Sem terminal — um script, a esteira do GitHub —, ninguém responde, e o
 * programa recebe `null`, que é o que o de verdade recebe sem tty.
 */
export function perguntar(net: Internet, fds: Fds, fd: 1 | 2, texto: string): string | null {
  const ehTerminal = fds[0].ehTerminal && fds[1].ehTerminal;
  if (!ehTerminal) return null;
  const r = net.respostas.shift();
  if (r !== undefined) {
    fds[fd].escrever(`${texto}${r}\n`);
    return r;
  }
  fds[fd].escrever(texto);
  net.pendente = texto;
  return null;
}

/** O código que o programa devolve quando parou numa pergunta: a sessão a reconhece pelo `pendente`. */
export const PAROU_NA_PERGUNTA = 255;
