import { digitar, novoTerminal } from './bashSimulado';
import { clonarSistema } from './bashSistema';
import type { Shell } from './bashExecucao';
import type { Internet, Maquina } from './internet';
import type { Programas } from './sshSimulado';

/**
 * O terminal da CC-IE003: o mesmo bash da CC-IE001, mas que pode estar em
 * mais de uma máquina. O `ssh` sem comando entra no servidor — o prompt
 * muda, e as linhas seguintes rodam lá — e o `exit` volta.
 *
 * É também aqui que mora a outra metade das perguntas (`internet.ts`): o
 * comando que parou numa pergunta fica guardado, e a resposta o refaz desde
 * o começo, com o disco de antes. Refazer sobre o disco que a primeira
 * tentativa deixou faria o `ssh-keygen` achar a própria chave pela metade.
 */

export interface Trecho { fd: 1 | 2; texto: string }

export interface ResultadoNoTerminal {
  trechos: Trecho[];
  codigo: number;
  /** A pergunta que o comando deixou: a próxima linha é a resposta, e o bloco será refeito inteiro. */
  pergunta?: string;
  /** Este resultado refaz o bloco do comando anterior, que tinha parado numa pergunta. */
  refeito?: boolean;
}

interface Andar { maquina: Maquina; shell: Shell }

export class TerminalEmRede {
  private pilha: Andar[];
  private pendente: { linha: string; respostas: string[]; entrada: string } | null = null;

  constructor(readonly net: Internet, origem: Maquina, cwd: string, private readonly programasDe: (m: Maquina) => Programas) {
    this.pilha = [{ maquina: origem, shell: novoTerminal(origem.sis, cwd) }];
  }

  private get topo(): Andar { return this.pilha[this.pilha.length - 1]; }
  get maquina(): Maquina { return this.topo.maquina; }
  get shell(): Shell { return this.topo.shell; }
  get cwd(): string { return this.topo.shell.cwd; }
  get usuario(): string { return this.topo.shell.sis.usuario; }
  get profundidade(): number { return this.pilha.length; }
  get perguntando(): boolean { return !!this.pendente; }

  /** O que o prompt mostra: "deploy@vps-pioneiros:~$". */
  prompt(): string {
    const casa = this.usuario === 'root' ? '/root' : `/home/${this.usuario}`;
    const c = this.cwd === casa ? '~' : this.cwd.startsWith(`${casa}/`) ? `~${this.cwd.slice(casa.length)}` : this.cwd;
    return `${this.usuario}@${this.maquina.nome}:${c}${this.usuario === 'root' ? '#' : '$'} `;
  }

  /** Uma linha digitada. Se o comando anterior perguntou alguma coisa, a linha é a resposta. */
  digitar(linha: string, entrada = '', semTerminal = false): ResultadoNoTerminal {
    if (this.pendente) {
      const p = this.pendente;
      this.pendente = null;
      return { ...this.rodar(p.linha, p.entrada, [...p.respostas, linha], false), refeito: true };
    }
    const t = linha.trim();
    if ((t === 'exit' || t === 'logout') && this.pilha.length > 1) return this.sair();
    return this.rodar(linha, entrada, [], semTerminal);
  }

  /** O Ctrl+D: num servidor, fecha a sessão; no computador de casa, não faz nada. */
  sair(): ResultadoNoTerminal {
    if (this.pilha.length === 1) return { trechos: [], codigo: 0 };
    const saiu = this.pilha.pop()!;
    saiu.maquina.sis = saiu.shell.sis;
    const ip = saiu.maquina.ip;
    return { trechos: [{ fd: 1, texto: 'logout\n' }, { fd: 2, texto: `Connection to ${ip} closed.\n` }], codigo: 0 };
  }

  /** Desiste da pergunta pendente, como o Ctrl+C no meio do prompt do ssh. */
  desistir(): ResultadoNoTerminal {
    this.pendente = null;
    return { trechos: [{ fd: 1, texto: '^C\n' }], codigo: 130 };
  }

  /** `semTerminal` roda a linha como num cano: as travas comparam com o programa de verdade sem tty. */
  private rodar(linha: string, entrada: string, respostas: string[], semTerminal: boolean): ResultadoNoTerminal {
    const { maquina, shell } = this.topo;
    shell.sis = maquina.sis;
    const antes = clonarSistema(maquina.sis);
    const cwdAntes = shell.cwd;
    this.net.respostas = [...respostas];
    this.net.pendente = undefined;
    this.net.entrar = undefined;
    const r = digitar(shell, linha, { entrada, externos: this.programasDe(maquina), terminal: !semTerminal });
    if (this.net.pendente) {
      /* O comando parou: nada do que ele fez fica, e a linha volta com a resposta. */
      maquina.sis = antes;
      shell.sis = antes;
      shell.cwd = cwdAntes;
      this.pendente = { linha, respostas, entrada };
      const pergunta = this.net.pendente;
      this.net.pendente = undefined;
      return { trechos: r.trechos, codigo: r.codigo, pergunta };
    }
    shell.sis = r.sistema;
    maquina.sis = r.sistema;
    maquina.docker.host = r.sistema;
    /* Lido por uma função: o TypeScript acha que a atribuição de antes do digitar ainda vale. */
    const entrar = tirarEntrada(this.net);
    if (entrar && r.codigo === 0) {
      const casa = entrar.usuario === 'root' ? '/root' : `/home/${entrar.usuario}`;
      this.pilha.push({ maquina: entrar.maquina, shell: novoTerminal(entrar.maquina.sis, casa) });
    }
    return { trechos: r.trechos, codigo: r.codigo };
  }
}

function tirarEntrada(net: Internet): Internet['entrar'] {
  const e = net.entrar;
  net.entrar = undefined;
  return e;
}
