import { lerArquivoJava, NaoSuportado, type ArquivoJava } from './javaSintaxe';
import { diagnosticoDoJavac } from './javaLexico';
import { analisarJava, type Analise, type Problema } from './javaAnalisador';
import { BIBLIOTECAS_JAVA, BIBLIOTECA_DO_SQLITE_JDBC } from './bibliotecasJava';
import { BIBLIOTECA_DO_JAVALIN, BIBLIOTECA_DO_JACKSON, BIBLIOTECA_DO_JUNIT } from './bibliotecasJavalin';
import { Executor, LimiteDePassos, ExcecaoJava, Saida, type OpcoesDoJava } from './javaExecucao';
import { APOS_INICIAR, registrarExcecao, registrarSaida } from './javaNativos';
import { fecharBancos } from './javaJdbc';
import './javaNativosDoSistema';
import { hospedarJavalin, servidoresOuvindo, atender, type HospedeDoJavalin } from './javalinSimulado';
import type { PedidoHttp, RespostaHttp } from './servidorSimulado';
import type { FalhaDoPedido } from './nodeSimulado';

/**
 * O `javac` e o `java` da plataforma juntos: o que o terminal mostra quando
 * se compila e se roda um programa da CC-BE003.
 *
 * As mensagens do compilador são as do `javac` 21, em inglês — o JDK não
 * traz tradução —, no formato dele: o arquivo e a linha, a linha do código e
 * o acento circunflexo embaixo do lugar. E com erro nenhuma linha roda: o
 * `java` nem começa, que é a diferença que as linguagens compiladas têm a
 * ensinar.
 */

registrarExcecao(ExcecaoJava);
registrarSaida(Saida);

export type PastaJava = Record<string, string>;

const lidas = new Map<string, ArquivoJava>();
function lerBiblioteca(nome: string, fonte: string): ArquivoJava {
  let f = lidas.get(nome);
  if (!f) {
    const r = lerArquivoJava(`${nome}.java`, fonte, true);
    if (r.erros.length) throw new Error(`A biblioteca ${nome} do simulador de Java não lê: ${r.erros[0].message}`);
    lidas.set(nome, (f = r.arquivo));
  }
  return f;
}

/**
 * O que está no classpath: a biblioteca do JDK sempre, e o driver do SQLite
 * só quando o projeto o traz — pelo `pom.xml`, ou pelo `-cp` do `java`.
 */
export interface Classpath {
  sqliteJdbc?: boolean;
  /** O Javalin, que o `pom.xml` da CC-BE006 traz. */
  javalin?: boolean;
  /** O jackson-databind: o Javalin só escreve JSON com ele no caminho. */
  jackson?: boolean;
  /** O slf4j-simple: sem ele, o log do Javalin não sai em lugar nenhum. */
  slf4j?: boolean;
  /** O junit-jupiter, no escopo de teste. */
  junit?: boolean;
}

function bibliotecas(cp: Classpath = {}): ArquivoJava[] {
  const todas = Object.entries(BIBLIOTECAS_JAVA).map(([n, f]) => lerBiblioteca(n, f));
  if (cp.sqliteJdbc) todas.push(...Object.entries(BIBLIOTECA_DO_SQLITE_JDBC).map(([n, f]) => lerBiblioteca(n, f)));
  if (cp.javalin) todas.push(...Object.entries(BIBLIOTECA_DO_JAVALIN).map(([n, f]) => lerBiblioteca(n, f)));
  if (cp.jackson) todas.push(...Object.entries(BIBLIOTECA_DO_JACKSON).map(([n, f]) => lerBiblioteca(n, f)));
  if (cp.junit) todas.push(...Object.entries(BIBLIOTECA_DO_JUNIT).map(([n, f]) => lerBiblioteca(n, f)));
  return todas;
}

export interface Compilacao {
  ok: boolean;
  /** O que o `javac` escreve, com o "N errors" no fim. Vazio quando compila. */
  saida: string;
  problemas: Problema[];
  analise: Analise | null;
  /** O que o simulador não lê: sai como limite dele, em português. */
  limite: string | null;
}

export function compilarJava(pasta: PastaJava, classpath: Classpath = {}): Compilacao {
  const nomes = Object.keys(pasta).filter(n => n.endsWith('.java'));
  const lidos: ArquivoJava[] = [];
  const problemas: Problema[] = [];
  try {
    for (const nome of nomes) {
      const r = lerArquivoJava(nome, pasta[nome]);
      lidos.push(r.arquivo);
      for (const e of r.erros) problemas.push({ arquivo: nome, pos: e.pos, mensagem: e.message });
    }
  } catch (e) {
    if (e instanceof NaoSuportado) return { ok: false, saida: '', problemas: [], analise: null, limite: e.message };
    throw e;
  }
  if (problemas.length) return { ok: false, saida: escreverProblemas(problemas, pasta, false), problemas, analise: null, limite: null };
  let analise: Analise;
  try {
    analise = analisarJava(lidos, bibliotecas(classpath));
  } catch (e) {
    if (e instanceof NaoSuportado) return { ok: false, saida: '', problemas: [], analise: null, limite: e.message };
    throw e;
  }
  if (analise.problemas.length) {
    return { ok: false, saida: escreverProblemas(analise.problemas, pasta, analise.simplificada), problemas: analise.problemas, analise, limite: null };
  }
  return { ok: true, saida: '', problemas: [], analise, limite: null };
}

export function escreverProblemas(ps: Problema[], pasta: PastaJava, simplificada: boolean): string {
  const linhas = ps.map(p => diagnosticoDoJavac(p.arquivo, pasta[p.arquivo] ?? '', p.pos, 'error', p.mensagem));
  if (simplificada) linhas.push('Note: Some messages have been simplified; recompile with -Xdiags:verbose to get full output');
  linhas.push(`${ps.length} error${ps.length === 1 ? '' : 's'}`);
  return linhas.join('\n') + '\n';
}

/** O que o lançador do `java` diz, num computador em pt-BR, quando não acha a classe. */
export const classeNaoEncontrada = (nome: string) =>
  `Erro: Não foi possível localizar nem carregar a classe principal ${nome}\nCausada por: java.lang.ClassNotFoundException: ${nome}\n`;

export interface ResultadoDoJava {
  compilacao: Compilacao;
  saida: string;
  erro: string;
  terminal: { k: 'out' | 'err'; t: string }[];
  codigo: number;
  /** O programa passou do limite de passos: o laço que não termina. */
  limiteDePassos: boolean;
  /** Os arquivos do projeto depois de rodar. */
  arquivos: Map<string, string>;
  /** Os bancos do projeto depois de rodar, em bytes. */
  bancos: Record<string, Uint8Array>;
  /**
   * O `main` acabou com um Javalin ouvindo: o processo continua de pé, como o
   * do Java de verdade, porque o Jetty tem threads próprias. Os arquivos e os
   * bancos acima são os de quando o `main` acabou; os de quando o processo
   * para saem do `parar()`.
   */
  processo?: ProcessoJava;
}

/** O processo do `java` que ficou de pé servindo pedidos. */
export interface ProcessoJava {
  pedir(p: PedidoHttp): RespostaHttp | FalhaDoPedido;
  /** O terminal inteiro até agora: a subida e o que cada pedido escreveu. */
  terminal(): { k: 'out' | 'err'; t: string }[];
  portas(): number[];
  vivo(): boolean;
  /** Os arquivos que o programa escreveu até agora: o log. */
  arquivos(): Map<string, string>;
  /** O Ctrl+C: fecha os bancos e devolve o que ficou no disco. */
  parar(): { arquivos: Map<string, string>; bancos: Record<string, Uint8Array> };
}

export interface OpcoesDeExecucao extends OpcoesDoJava {
  /** A classe do `main`, pelo nome simples ou pelo nome com o pacote. */
  principal?: string;
  classpath?: Classpath;
  /** O nome da thread do `main` no log: `main` no `java`, `clube.App.main()` no `exec:java`. */
  threadPrincipal?: string;
  /** O limite de passos de cada pedido ao servidor que ficou de pé. */
  passosPorPedido?: number;
}

/** A classe que o `java` procuraria por esse nome: com pacote, o nome inteiro; sem, a do pacote padrão. */
export function acharPrincipal(a: Analise, nome: string) {
  return a.doUsuario.find(c => c.binario === nome);
}

export function executarJava(pasta: PastaJava, opcoes: OpcoesDeExecucao = {}): ResultadoDoJava {
  return rodarCompilado(compilarJava(pasta, opcoes.classpath), opcoes);
}

/** Roda o que já foi compilado: é o `java` depois do `javac`, e o `exec:java` depois do `compile`. */
export function rodarCompilado(compilacao: Compilacao, opcoes: OpcoesDeExecucao = {}, cabecalho?: (ex: Executor) => void): ResultadoDoJava {
  const arquivos = new Map(opcoes.arquivos ?? []);
  const bancos = { ...(opcoes.bancos ?? {}) };
  if (!compilacao.ok || !compilacao.analise) {
    return { compilacao, saida: '', erro: '', terminal: [], codigo: 1, limiteDePassos: false, arquivos, bancos };
  }
  const a = compilacao.analise;
  const ex = new Executor(a, { ...opcoes, arquivos, bancos });
  ex.aoIniciar = c => APOS_INICIAR[c.qualificado]?.(ex);
  const hospede: HospedeDoJavalin = {
    threadPrincipal: opcoes.threadPrincipal ?? 'main',
    slf4j: !!opcoes.classpath?.slf4j,
    jackson: !!opcoes.classpath?.jackson,
    agora: () => Date.now(),
  };
  hospedarJavalin(ex, hospede);
  cabecalho?.(ex);
  const nomePrincipal = opcoes.principal ?? 'Main';
  const principal = acharPrincipal(a, nomePrincipal) ?? (opcoes.principal ? undefined : a.doUsuario.find(c => c.metodos.some(m => m.nome === 'main')));
  let codigo = 1;
  let limiteDePassos = false;
  let saiu = false;
  try {
    if (!principal) ex.escrever('err', classeNaoEncontrada(nomePrincipal));
    else {
      const antes = ex.aoSair;
      ex.aoSair = () => { saiu = true; antes(); };
      codigo = ex.rodarMain(principal);
    }
  } catch (e) {
    if (e instanceof LimiteDePassos) limiteDePassos = true;
    else throw e;
  }
  /* Um Javalin ouvindo segura o processo, a não ser que o main tenha caído ou chamado System.exit. */
  if (!limiteDePassos && !saiu && codigo === 0 && servidoresOuvindo(ex).length) {
    let vivo = true;
    const processo: ProcessoJava = {
      pedir: p => (vivo ? atender(ex, p, { passos: opcoes.passosPorPedido ?? 2_000_000 }) : { falha: 'recusado', mensagem: `connect ECONNREFUSED 127.0.0.1:${p.porta}` }),
      terminal: () => ex.terminal,
      portas: () => (vivo ? servidoresOuvindo(ex) : []),
      vivo: () => vivo,
      arquivos: () => arquivos,
      parar: () => {
        if (vivo) {
          vivo = false;
          fecharBancos(ex);
        }
        return { arquivos, bancos };
      },
    };
    return { compilacao, saida: ex.saida, erro: ex.erro, terminal: ex.terminal, codigo, limiteDePassos, arquivos, bancos: { ...bancos }, processo };
  }
  fecharBancos(ex);
  return { compilacao, saida: ex.saida, erro: ex.erro, terminal: ex.terminal, codigo, limiteDePassos, arquivos, bancos };
}
