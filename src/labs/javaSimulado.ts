import { lerArquivoJava, NaoSuportado, type ArquivoJava } from './javaSintaxe';
import { diagnosticoDoJavac } from './javaLexico';
import { analisarJava, type Analise, type Problema } from './javaAnalisador';
import { BIBLIOTECAS_JAVA } from './bibliotecasJava';
import { Executor, LimiteDePassos, ExcecaoJava, Saida, type OpcoesDoJava } from './javaExecucao';
import { APOS_INICIAR, registrarExcecao, registrarSaida } from './javaNativos';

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

let bibliotecasLidas: ArquivoJava[] | null = null;
function bibliotecas(): ArquivoJava[] {
  if (!bibliotecasLidas) {
    bibliotecasLidas = Object.entries(BIBLIOTECAS_JAVA).map(([nome, fonte]) => {
      const r = lerArquivoJava(`${nome}.java`, fonte, true);
      if (r.erros.length) throw new Error(`A biblioteca ${nome} do simulador de Java não lê: ${r.erros[0].message}`);
      return r.arquivo;
    });
  }
  return bibliotecasLidas;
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

export function compilarJava(pasta: PastaJava): Compilacao {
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
    analise = analisarJava(lidos, bibliotecas());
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
}

export function executarJava(pasta: PastaJava, opcoes: OpcoesDoJava & { principal?: string } = {}): ResultadoDoJava {
  const compilacao = compilarJava(pasta);
  const arquivos = new Map(opcoes.arquivos ?? []);
  if (!compilacao.ok || !compilacao.analise) {
    return { compilacao, saida: '', erro: '', terminal: [], codigo: 1, limiteDePassos: false, arquivos };
  }
  const a = compilacao.analise;
  const ex = new Executor(a, { ...opcoes, arquivos });
  ex.aoIniciar = c => APOS_INICIAR[c.qualificado]?.(ex);
  const nomePrincipal = opcoes.principal ?? 'Main';
  const principal = a.doUsuario.find(c => c.nome === nomePrincipal) ?? a.doUsuario.find(c => c.metodos.some(m => m.nome === 'main'));
  let codigo = 1;
  let limiteDePassos = false;
  try {
    if (!principal) ex.escrever('err', `Error: Could not find or load main class ${nomePrincipal}\nCaused by: java.lang.ClassNotFoundException: ${nomePrincipal}\n`);
    else codigo = ex.rodarMain(principal);
  } catch (e) {
    if (e instanceof LimiteDePassos) limiteDePassos = true;
    else throw e;
  }
  return { compilacao, saida: ex.saida, erro: ex.erro, terminal: ex.terminal, codigo, limiteDePassos, arquivos };
}
