import { digitar, novoTerminal } from './bashSimulado';
import { gravar, type Sistema } from './bashSistema';
import type { Shell } from './bashExecucao';
import type { Docker, Imagem } from './dockerEstado';
import { novoDocker } from './dockerEstado';
import { andarRelogio, interromperCompose, interromperPrimeiroPlano, programasDoDocker } from './dockerSimulado';
import type { Contexto } from './dockerProcessos';
import { arquivosDoRemoto, novoEstadoDoGit, programaGit, type EstadoDoGit } from './gitNoBash';
import { URL_DO_REPOSITORIO, rodarAEsteira, type ExecucaoDaEsteira } from './esteiraDoGithub';

/**
 * O computador de um laboratório da CC-IE002: o bash da CC-IE001 com o
 * `docker` e o `curl` como programas, e o daemon guardado ao lado.
 *
 * Mora fora da tela porque roda num worker, junto do Pyodide e do sql.js: o
 * motor é síncrono, e o Python que roda dentro de um contêiner também é —
 * na thread da página, cada `docker run` congelaria a tela. As travas usam a
 * mesma sessão na mesma thread.
 *
 * O relógio do daemon anda com o relógio de verdade entre um comando e outro.
 * É isso que faz o Postgres precisar de uns segundos antes de aceitar
 * conexão, e o `docker ps` dizer "Up 12 seconds": quem esperou, esperou. O
 * que roda dentro de um comando — o `--wait`, o healthcheck — anda o relógio
 * sozinho, como o daemon de verdade espera.
 */

/** O que um comando escreveu, na ordem, e como o terminal ficou depois dele. */
export interface ResultadoDoComando {
  trechos: { fd: 1 | 2; texto: string }[];
  codigo: number;
  cwd: string;
  /** O comando não devolveu o prompt: o contêiner está na frente, até o Ctrl+C. */
  preso: boolean;
}

export class SessaoDeDocker {
  readonly shell: Shell;
  readonly docker: Docker;
  /** O git do terminal, com o repositório do clube no GitHub esperando o primeiro push. */
  readonly git: EstadoDoGit;
  /** O que a esteira rodou a cada push, da primeira para a mais nova. */
  readonly execucoes: ExecucaoDaEsteira[] = [];
  private ultimo: number | null = null;

  constructor(sis: Sistema, cwd: string, readonly ctx: Contexto, private readonly imagens: Imagem[] = []) {
    this.shell = novoTerminal(sis, cwd);
    this.docker = novoDocker(this.shell.sis, imagens);
    this.git = novoEstadoDoGit([URL_DO_REPOSITORIO]);
    this.git.aoEmpurrar = e => {
      const arquivos = arquivosDoRemoto(e.remoto, e.ramo);
      if (!arquivos) return;
      const c = e.remoto.commits[e.depois];
      this.execucoes.push(...rodarAEsteira(
        { numero: this.execucoes.length + 1, ramo: e.ramo, commit: e.depois, mensagem: c.mensagem, arquivos, agora: this.docker.agora },
        this.ctx, this.imagens,
      ));
    };
  }

  private externos() {
    return { ...programasDoDocker(this.docker, this.ctx), git: programaGit(this.git, `/home/${this.shell.sis.usuario}`) };
  }

  get sis(): Sistema { return this.shell.sis; }

  /** O terminal está preso a um contêiner, ou a um `compose up` sem `-d`. */
  get preso(): boolean { return !!this.docker.primeiroPlano || !!this.docker.composeNaFrente; }

  /** Anda o relógio do daemon pelo tempo que passou de verdade desde o último comando. */
  private andar(agoraMs?: number) {
    if (agoraMs === undefined) return;
    if (this.ultimo !== null) {
      const segundos = Math.floor((agoraMs - this.ultimo) / 1000);
      if (segundos > 0) andarRelogio(this.docker, segundos);
    }
    this.ultimo = agoraMs;
  }

  /** Uma linha digitada no terminal; `entrada` é o que o teclado manda a quem ler. */
  digitar(linha: string, opcoes: { entrada?: string; agoraMs?: number } = {}): ResultadoDoComando {
    this.andar(opcoes.agoraMs);
    const r = digitar(this.shell, linha, { entrada: opcoes.entrada, externos: this.externos() });
    this.shell.sis = r.sistema;
    this.docker.host = r.sistema;
    return { trechos: r.trechos, codigo: r.codigo, cwd: this.shell.cwd, preso: this.preso };
  }

  /** O Ctrl+C: solta o terminal do contêiner da frente, ou para o que o `compose up` subiu. */
  interromper(agoraMs?: number): ResultadoDoComando {
    this.andar(agoraMs);
    const trechos: ResultadoDoComando['trechos'] = [];
    if (this.docker.composeNaFrente) {
      interromperCompose(this.docker, { escrever: (fd, texto) => trechos.push({ fd, texto }) });
    } else if (this.docker.primeiroPlano) {
      interromperPrimeiroPlano(this.docker);
      trechos.push({ fd: 1, texto: '^C' });
    }
    return { trechos, codigo: 130, cwd: this.shell.cwd, preso: this.preso };
  }

  /** O editor salvou um arquivo do computador. */
  gravar(caminho: string, texto: string): boolean {
    return gravar(this.shell.sis, caminho, texto) === 'ok';
  }
}
