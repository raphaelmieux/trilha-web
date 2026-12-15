import { rodarMaven, projetoNovo, textoDoTerminal, type ProjetoMaven } from './mavenSimulado';
import type { MotorSqlJs } from './sqliteNoNode';
import { projetoJavaDaEtapa, varianteDosDadosJava, PROGRAMA_JAVA, ARQUIVO_DOS_DADOS_JAVA, TESTE_JAVA } from './saidasApiJava';
import {
  CENARIOS_DO_SERVICO, CHAVE_DA_CONFERENCIA, CHAVE_DE_EXEMPLO, METAS_DO_SERVICO, partidaDe, rodarCenarioDoServico,
  type LeituraDaLinguagem, type LicaoDeConstrucao, type MetaDoServico, type ResultadoDoCenarioDoServico,
  type ResultadoDosTestes, type SubirApi, type EtapaDoServico,
} from './projetoDeServidor';

/**
 * A API das saídas em Java: como ela sobe para a conferência, como os testes
 * rodam, e o que só o Java sabe dizer do projeto.
 *
 * A conferência sobe o projeto como o terminal subiria — `mvn compile
 * exec:java`, com as variáveis que a pessoa exportou —, e o processo fica de
 * pé enquanto os pedidos chegam, porque o Javalin segura a JVM. O que o
 * programa escreveu em disco (o log) e o banco sobrevivem a parar e subir de
 * novo, como no computador do clube.
 */

/** As classes que o código principal declara: é por elas que se sabe se um teste o usa. */
function tiposDaApi(arquivos: Record<string, string>): string[] {
  const nomes = new Set<string>();
  for (const [n, t] of Object.entries(arquivos)) {
    if (!n.startsWith('src/main/java/') || !n.endsWith('.java')) continue;
    for (const m of t.matchAll(/\b(?:class|record|interface|enum)\s+([A-Z]\w*)/g)) nomes.add(m[1]);
  }
  return [...nomes];
}

export const LEITURA_JAVA: LeituraDaLinguagem = {
  nome: 'Java',
  comandoDeTeste: 'mvn test',
  ondeMoraAChave: 'a chave mora na variável de ambiente CHAVE_DA_API, com export CHAVE_DA_API=... no terminal antes do mvn exec:java',
  testesQueUsamOProjeto: arquivos => {
    const tipos = tiposDaApi(arquivos);
    return Object.keys(arquivos).filter(n => n.startsWith('src/test/java/') && n.endsWith('.java')
      && tipos.some(t => new RegExp(`\\b${t}\\b`).test(arquivos[n].replace(/\/\/[^\n]*/g, ''))));
  },
};

/** O que sobrevive a parar e subir: o banco e os arquivos que o programa escreveu (o log). */
interface Guardado { bancos: Record<string, Uint8Array>; disco: Record<string, string> }

export interface OpcoesDoJavaNoServico {
  /** As variáveis que a pessoa exportou no terminal. */
  ambiente: Record<string, string>;
  sqlite?: MotorSqlJs;
}

/** O projeto Maven com tudo já baixado: o computador do clube tem as dependências no repositório local. */
function projetoPronto(arquivos: Record<string, string>): ProjetoMaven {
  const p = projetoNovo(arquivos);
  return { ...p, baixados: ['io.javalin:javalin:6.7.0', 'org.slf4j:slf4j-simple:2.0.17', 'com.fasterxml.jackson.core:jackson-databind:2.18.3', 'org.xerial:sqlite-jdbc:3.47.1.0', 'org.junit.jupiter:junit-jupiter:5.12.2'] };
}

export function subirApiNoJava(arquivos: Record<string, string>, opcoes: OpcoesDoJavaNoServico): SubirApi {
  return async (o, guardado) => {
    const g = guardado as Guardado | null;
    let pasta = arquivos;
    if (o.variante) pasta = { ...pasta, ...varianteDosDadosJava(arquivos) };
    const env: Record<string, string> = { ...opcoes.ambiente };
    let chave = '';
    if (o.chave === 'outra') { env.CHAVE_DA_API = CHAVE_DA_CONFERENCIA; chave = CHAVE_DA_CONFERENCIA; }
    else if (o.chave === 'pessoa') chave = env.CHAVE_DA_API ?? '';
    const projeto = { ...projetoPronto(pasta), bancos: { ...(g?.bancos ?? {}) } };
    const r = rodarMaven(projeto, ['-B', 'compile', 'exec:java'], {
      sqlite: opcoes.sqlite, env, rede: o.rede, limiteDePassos: 600_000, disco: { ...(g?.disco ?? {}) },
    });
    if (!r.processo) {
      const t = textoDoTerminal(r.terminal);
      return { erro: r.limite ?? (t.split('\n').filter(l => /ERROR|Exception|error:/.test(l)).slice(0, 6).join('\n') || t.slice(-800)) };
    }
    const processo = r.processo;
    const naSubida = textoDoTerminal(r.terminal);
    const doProgramaNaSubida = textoDoTerminal(processo.terminal()).length;
    const logDe = (d: Map<string, string>) => [...d.keys()].filter(n => /\.log$/.test(n)).sort().map(n => d.get(n)!).join('');
    return {
      chave,
      servidor: {
        pedir: async pedido => {
          const x = processo.pedir(pedido);
          if ('falha' in x) throw new Error(x.mensagem);
          return x;
        },
        parar: async () => {
          const { arquivos: a, bancos } = processo.parar();
          return { bancos, disco: Object.fromEntries(a) } satisfies Guardado;
        },
        estado: () => {
          const terminal = naSubida + textoDoTerminal(processo.terminal()).slice(doProgramaNaSubida);
          return { saida: terminal, erro: null, vivo: processo.vivo(), log: logDe(processo.arquivos()) };
        },
      },
    };
  };
}

/** O `mvn test`, no formato que as tarefas leem. */
export function testesNoJava(arquivos: Record<string, string>): ResultadoDosTestes {
  const r = rodarMaven(projetoPronto(arquivos), ['-B', 'test'], { limiteDePassos: 600_000 });
  const saida = textoDoTerminal(r.terminal);
  const m = /Tests run: (\d+), Failures: (\d+), Errors: (\d+), Skipped: \d+\n/.exec(saida.split('Results:').pop() ?? '');
  if (!m) return { total: 0, passaram: 0, falharam: /COMPILATION ERROR/.test(saida) ? 1 : 0, saida };
  const total = Number(m[1]);
  const falharam = Number(m[2]) + Number(m[3]);
  return { total, passaram: total - falharam, falharam, saida };
}

export interface ConferenciaNoJava {
  cenarios: Record<string, ResultadoDoCenarioDoServico>;
  testes: ResultadoDosTestes | null;
}

/** Roda os cenários da lição e, se ela pede, os testes. */
export async function conferirNoJava(licao: LicaoDeConstrucao, arquivos: Record<string, string>, opcoes: OpcoesDoJavaNoServico): Promise<ConferenciaNoJava> {
  const subir = subirApiNoJava(arquivos, opcoes);
  const cenarios: Record<string, ResultadoDoCenarioDoServico> = {};
  for (const c of CENARIOS_DO_SERVICO[licao]) cenarios[c.id] = await rodarCenarioDoServico(c, subir);
  const testes = METAS_DO_SERVICO[licao].some(m => m.pedeTestes) ? testesNoJava(arquivos) : null;
  return { cenarios, testes };
}

/* ── A lição, no formato do laboratório de Java ── */

export interface DefinicaoDoProjetoJava {
  licao: LicaoDeConstrucao;
  arquivos: Record<string, string>;
  editaveis: string[];
  criaveis: string[];
  abre: string;
  /** O que já está exportado no terminal quando a lição abre. */
  ambiente: Record<string, string>;
  metas: MetaDoServico[];
}

/** O ambiente de uma etapa: a partir do acesso, a chave de exemplo já foi exportada. */
export const ambienteDaEtapaJava = (etapa: EtapaDoServico): Record<string, string> =>
  ['acesso', 'falha', 'testes'].includes(etapa) ? { CHAVE_DA_API: CHAVE_DE_EXEMPLO } : {};

/** Os arquivos que a pessoa não escreve: os dados do clube, que a conferência troca pelos da variante. */
const SO_DE_LEITURA = new Set([ARQUIVO_DOS_DADOS_JAVA]);

export function definicaoNoJava(licao: LicaoDeConstrucao): DefinicaoDoProjetoJava {
  const partida = partidaDe(licao);
  const arquivos = projetoJavaDaEtapa(partida);
  const chegada = projetoJavaDaEtapa(licao);
  const criaveis = Object.keys(chegada).filter(n => !(n in arquivos));
  return {
    licao,
    arquivos,
    editaveis: [...Object.keys(arquivos), ...criaveis].filter(n => !SO_DE_LEITURA.has(n)),
    criaveis,
    abre: licao === 'testes' ? TESTE_JAVA : PROGRAMA_JAVA,
    ambiente: ambienteDaEtapaJava(partida),
    metas: METAS_DO_SERVICO[licao],
  };
}

/** A referência de uma lição: os arquivos e o ambiente exportado. */
export const referenciaNoJava = (licao: LicaoDeConstrucao) => ({ arquivos: projetoJavaDaEtapa(licao), ambiente: ambienteDaEtapaJava(licao) });
