import { lerArquivoJava, NaoSuportado, type ArquivoJava } from './javaSintaxe';
import { diagnosticoDoJavac } from './javaLexico';
import { analisarJava, type Analise, type Problema } from './javaAnalisador';
import { BIBLIOTECAS_JAVA, BIBLIOTECA_DO_SQLITE_JDBC } from './bibliotecasJava';
import { Executor, LimiteDePassos, ExcecaoJava, Saida, type OpcoesDoJava } from './javaExecucao';
import { APOS_INICIAR, registrarExcecao, registrarSaida } from './javaNativos';
import { fecharBancos } from './javaJdbc';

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
}

function bibliotecas(cp: Classpath = {}): ArquivoJava[] {
  const todas = Object.entries(BIBLIOTECAS_JAVA).map(([n, f]) => lerBiblioteca(n, f));
  if (cp.sqliteJdbc) todas.push(...Object.entries(BIBLIOTECA_DO_SQLITE_JDBC).map(([n, f]) => lerBiblioteca(n, f)));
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
}

export interface OpcoesDeExecucao extends OpcoesDoJava {
  /** A classe do `main`, pelo nome simples ou pelo nome com o pacote. */
  principal?: string;
  classpath?: Classpath;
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
  cabecalho?.(ex);
  const nomePrincipal = opcoes.principal ?? 'Main';
  const principal = acharPrincipal(a, nomePrincipal) ?? (opcoes.principal ? undefined : a.doUsuario.find(c => c.metodos.some(m => m.nome === 'main')));
  let codigo = 1;
  let limiteDePassos = false;
  try {
    if (!principal) ex.escrever('err', classeNaoEncontrada(nomePrincipal));
    else codigo = ex.rodarMain(principal);
  } catch (e) {
    if (e instanceof LimiteDePassos) limiteDePassos = true;
    else throw e;
  } finally {
    fecharBancos(ex);
  }
  return { compilacao, saida: ex.saida, erro: ex.erro, terminal: ex.terminal, codigo, limiteDePassos, arquivos, bancos };
}
