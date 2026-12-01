import { lerArquivoKotlin, ErroDeSintaxe, NaoSuportado, type ArquivoKotlin } from './kotlinSintaxe';
import { analisarKotlin, type Analise, type Problema } from './kotlinAnalisador';
import { Executor, Lancado, SemFim, type Nativo } from './kotlinExecucao';
import { linhaEColuna } from './kotlinLexico';
import { BIBLIOTECAS_KOTLIN } from './bibliotecasKotlin';

/**
 * `kotlinc clube.kt` seguido de `java ClubeKt`, no navegador.
 *
 * Três etapas, como no `kotlinc`: ler, conferir os tipos, rodar. Se a leitura
 * ou a conferência acham erro, **nada roda** — a diferença entre linguagem
 * compilada e interpretada que a CC-MB001 já ensinou com o Dart, e que o
 * Kotlin cobra do mesmo jeito.
 *
 * A pasta é um mapa de nome para texto: os arquivos `.kt` do programa, que
 * o `kotlinc` compila juntos, como compila os de um projeto.
 */

export type PastaKotlin = Record<string, string>;

/* As bibliotecas são lidas uma vez: a árvore delas não muda entre execuções. */
let bibliotecasLidas: ArquivoKotlin[] | null = null;
const extras = new Map<string, ArquivoKotlin>();

export function bibliotecasDoKotlin(adicionais: Record<string, string> = {}): ArquivoKotlin[] {
  if (!bibliotecasLidas) {
    bibliotecasLidas = Object.entries(BIBLIOTECAS_KOTLIN).map(([k, f]) => lerArquivoKotlin(`<${k}>`, f, true));
  }
  const r = [...bibliotecasLidas];
  for (const [k, f] of Object.entries(adicionais)) {
    let a = extras.get(k);
    if (!a || a.fonte !== f) {
      a = lerArquivoKotlin(`<${k}>`, f, true);
      extras.set(k, a);
    }
    r.push(a);
  }
  return r;
}

export interface Leitura {
  arquivos: ArquivoKotlin[];
  problemas: Problema[];
  analise: Analise | null;
}

/** Lê e confere: o que o `kotlinc` faz antes de gerar qualquer coisa. */
export function compilarKotlin(pasta: PastaKotlin, bibliotecasAdicionais: Record<string, string> = {}): Leitura {
  const arquivos: ArquivoKotlin[] = [];
  const problemas: Problema[] = [];
  for (const [nome, fonte] of Object.entries(pasta)) {
    if (!nome.endsWith('.kt')) continue;
    try {
      arquivos.push(lerArquivoKotlin(nome, fonte));
    } catch (e) {
      if (e instanceof ErroDeSintaxe || e instanceof NaoSuportado) {
        problemas.push({ arquivo: nome, ini: e.ini, fim: e.fim, mensagem: e.message });
      } else throw e;
    }
  }
  if (problemas.length) return { arquivos, problemas, analise: null };
  const analise = analisarKotlin(arquivos, bibliotecasDoKotlin(bibliotecasAdicionais));
  return { arquivos, problemas: analise.problemas, analise };
}

/**
 * O problema como o `kotlinc` o escreve: `clube.kt:3:15: error: ...`. O que
 * é limite do simulador sai marcado, em português, para não passar por erro
 * do programa.
 */
export function problemaNoTerminal(p: Problema, pasta: PastaKotlin): string {
  const { linha, coluna } = linhaEColuna(pasta[p.arquivo] ?? '', p.ini);
  if (p.mensagem.startsWith('O simulador de Kotlin')) return `${p.arquivo}:${linha}:${coluna}: [simulador] ${p.mensagem}`;
  return `${p.arquivo}:${linha}:${coluna}: error: ${p.mensagem}`;
}

/** Os problemas na ordem do `kotlinc`: por arquivo, linha e coluna. */
export function ordenarProblemas(ps: Problema[]): Problema[] {
  return [...ps].sort((a, b) => a.arquivo.localeCompare(b.arquivo) || a.ini - b.ini);
}

export interface ResultadoDoKotlin {
  saida: string;
  /** O que o terminal mostra depois da saída: os erros de compilação ou a exceção. */
  erro: string | null;
  problemas: Problema[];
  semFim: boolean;
  leitura: Leitura;
}

/**
 * Compila e roda o `main` do arquivo principal. Com erro de compilação nada
 * roda; a exceção não tratada sai como a JVM a escreve, com a linha do
 * programa em que ela nasceu.
 */
export function executarProgramaKotlin(
  pasta: PastaKotlin, principal: string, entrada: string[] = [],
  opcoes: { bibliotecas?: Record<string, string>; nativos?: Record<string, Nativo>; passos?: number } = {},
): ResultadoDoKotlin {
  const leitura = compilarKotlin(pasta, opcoes.bibliotecas);
  if (leitura.problemas.length || !leitura.analise) {
    const ps = ordenarProblemas(leitura.problemas);
    return { saida: '', erro: ps.map(p => problemaNoTerminal(p, pasta)).join('\n'), problemas: ps, semFim: false, leitura };
  }
  const ex = new Executor(leitura.analise, leitura.arquivos, { entrada, nativos: opcoes.nativos, passos: opcoes.passos });
  try {
    ex.rodarMain(principal);
    return { saida: ex.saida, erro: null, problemas: [], semFim: false, leitura };
  } catch (e) {
    if (e instanceof SemFim) {
      return { saida: ex.saida, erro: 'O programa não terminou: ele passou do limite de passos do simulador. Procure um laço cuja condição nunca fica falsa.', problemas: [], semFim: true, leitura };
    }
    if (e instanceof Lancado) {
      const arq = pasta[e.arquivo] !== undefined ? e.arquivo : principal;
      const { linha } = linhaEColuna(pasta[arq] ?? '', e.ini);
      const classe = arq.replace(/\.kt$/, '').split('/').pop()!;
      const nomeDaClasse = `${classe[0].toUpperCase()}${classe.slice(1)}Kt`;
      return { saida: ex.saida, erro: `${ex.cabecalhoDaExcecao(e.valor)}\n\tat ${nomeDaClasse}.main(${arq.split('/').pop()}:${linha})`, problemas: [], semFim: false, leitura };
    }
    if (e instanceof RangeError) {
      return { saida: ex.saida, erro: 'Exception in thread "main" java.lang.StackOverflowError', problemas: [], semFim: false, leitura };
    }
    throw e;
  }
}
