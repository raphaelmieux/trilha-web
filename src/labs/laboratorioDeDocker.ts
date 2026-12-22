import { acharSh, type NoSh } from './bashSistema';
import type { Contexto } from './dockerProcessos';
import { comandoMostrado, portasMostradas } from './dockerContainers';
import { LICOES_DA_CC_IE002, imagensDoComputador, type ContextoDoDocker, type ExecutadoNoDocker, type LicaoDaCcIe002 } from './metasDaCcIe002';
import { PROJETO_DA_CC_IE002 } from './computadorDaCcIe002';
import { SessaoDeDocker, type ResultadoDoComando } from './sessaoDeDocker';

/**
 * Um laboratório da CC-IE002 inteiro: o computador, o registro do que se
 * digitou e a conferência das tarefas. É o que o worker hospeda — e o que as
 * travas usam na mesma thread —, e a tela só recebe o retrato dele depois de
 * cada coisa feita.
 *
 * A conferência mora aqui, e não na tela, porque ela precisa do motor: a
 * tarefa de construir constrói o projeto de novo numa cópia limpa, com o
 * mesmo Python e o mesmo SQLite que o terminal usa.
 */

export interface ArquivoDoProjeto {
  /** O caminho a partir da pasta do projeto: "Dockerfile", "dados/x.csv". */
  nome: string;
  /** O texto, ou null quando o arquivo é binário e o editor não o abre. */
  texto: string | null;
}

export interface ContainerNoRetrato { nome: string; imagem: string; estado: string; portas: string; comando: string }

export interface RetratoDoDocker {
  cwd: string;
  preso: boolean;
  arquivos: ArquivoDoProjeto[];
  containers: ContainerNoRetrato[];
  imagens: string[];
  volumes: string[];
  metas: { id: string; feita: boolean; motivo?: string }[];
}

export interface RespostaDoDocker { resultado?: ResultadoDoComando; retrato: RetratoDoDocker }

export class LaboratorioDeDocker {
  private sessao: SessaoDeDocker;
  private readonly executados: ExecutadoNoDocker[] = [];
  /** O gesto feito fica feito: ver o banco sumir não se desfaz apagando o contêiner depois. */
  private readonly gestos = new Set<string>();

  constructor(readonly licao: LicaoDaCcIe002, private readonly motor: Contexto) {
    this.sessao = this.nova();
  }

  private nova() {
    return new SessaoDeDocker(LICOES_DA_CC_IE002[this.licao].inicial(), PROJETO_DA_CC_IE002, this.motor, imagensDoComputador());
  }

  digitar(linha: string, entrada: string, agoraMs?: number): RespostaDoDocker {
    const resultado = this.sessao.digitar(linha, { entrada, agoraMs });
    if (linha.trim()) {
      this.executados.push({
        linha: linha.trim(), cwd: resultado.cwd, codigo: resultado.codigo, entrada,
        saida: resultado.trechos.filter(t => t.fd === 1).map(t => t.texto).join(''),
        erro: resultado.trechos.filter(t => t.fd === 2).map(t => t.texto).join(''),
      });
    }
    return { resultado, retrato: this.retrato() };
  }

  interromper(agoraMs?: number): RespostaDoDocker {
    return { resultado: this.sessao.interromper(agoraMs), retrato: this.retrato() };
  }

  gravar(nome: string, texto: string): RespostaDoDocker {
    this.sessao.gravar(`${PROJETO_DA_CC_IE002}/${nome}`, texto);
    return { retrato: this.retrato() };
  }

  recomecar(): RespostaDoDocker {
    this.sessao = this.nova();
    this.executados.length = 0;
    this.gestos.clear();
    return { retrato: this.retrato() };
  }

  retrato(): RetratoDoDocker {
    const d = this.sessao.docker;
    const ctx: ContextoDoDocker = { sis: this.sessao.sis, docker: d, executados: this.executados, motor: this.motor };
    const metas = LICOES_DA_CC_IE002[this.licao].metas.map(m => {
      let feita = this.gestos.has(m.id);
      if (!feita) {
        feita = m.feita(ctx);
        if (feita && m.gesto) this.gestos.add(m.id);
      }
      return { id: m.id, feita, motivo: feita ? undefined : m.motivo?.(ctx) };
    });
    return {
      cwd: this.sessao.shell.cwd,
      preso: this.sessao.preso,
      arquivos: arquivosDoProjeto(acharSh(this.sessao.sis.disco, PROJETO_DA_CC_IE002)),
      containers: d.containers.map(c => ({ nome: c.nome, imagem: c.imagemRef, estado: c.estado, portas: portasMostradas(c, d), comando: comandoMostrado(c.argv) })),
      imagens: d.imagens.flatMap(i => i.referencias).sort(),
      volumes: d.volumes.map(v => v.nome),
      metas,
    };
  }
}

function arquivosDoProjeto(raiz: NoSh | null | undefined): ArquivoDoProjeto[] {
  const r: ArquivoDoProjeto[] = [];
  const andar = (n: NoSh, c: string) => {
    for (const [k, f] of Object.entries(n.filhos ?? {}).sort(([a], [b]) => a.localeCompare(b))) {
      const nome = c ? `${c}/${k}` : k;
      if (f.tipo === 'pasta') andar(f, nome);
      else r.push({ nome, texto: f.binario ? null : f.conteudo ?? '' });
    }
  };
  if (raiz?.tipo === 'pasta') andar(raiz, '');
  return r;
}
