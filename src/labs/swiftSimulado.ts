import { lerArquivoSwift, ErroDeSintaxe, NaoSuportado, type ArquivoSwift } from './swiftSintaxe';
import { analisarSwift, type Analise, type Problema } from './swiftAnalisador';
import { Executor, Falha, Lancado, SemFim, MODULO, type Nativo } from './swiftExecucao';
import { linhaEColuna } from './swiftLexico';
import { BIBLIOTECAS_SWIFT } from './bibliotecasSwift';

/**
 * `swiftc main.swift -o clube && ./clube`, no navegador.
 *
 * Três etapas, como no `swiftc`: ler, conferir os tipos, rodar. Se a leitura
 * ou a conferência acham erro, **nada roda** — nenhuma linha de saída, nem as
 * de antes do erro. É a diferença entre linguagem compilada e interpretada
 * que a CC-MB001 ensinou com o Dart e que o Swift cobra do mesmo jeito.
 *
 * A pasta é um mapa de nome para texto: os arquivos `.swift` do programa,
 * que o `swiftc` compila juntos. Só o `main.swift` pode ter instrução solta
 * no topo, como no Swift de verdade.
 */

export type PastaSwift = Record<string, string>;

let bibliotecasLidas: ArquivoSwift[] | null = null;
const extras = new Map<string, ArquivoSwift>();

export function bibliotecasDoSwift(adicionais: Record<string, string> = {}): ArquivoSwift[] {
  if (!bibliotecasLidas) {
    bibliotecasLidas = Object.entries(BIBLIOTECAS_SWIFT).map(([k, f]) => lerArquivoSwift(`<${k}>`, f, true));
  }
  const r = [...bibliotecasLidas];
  for (const [k, f] of Object.entries(adicionais)) {
    let a = extras.get(k);
    if (!a || a.fonte !== f) {
      a = lerArquivoSwift(`<${k}>`, f, true);
      extras.set(k, a);
    }
    r.push(a);
  }
  return r;
}

export interface Leitura {
  arquivos: ArquivoSwift[];
  problemas: Problema[];
  avisos: Problema[];
  analise: Analise | null;
}

/** Lê e confere: o que o `swiftc` faz antes de gerar qualquer coisa. */
export function compilarSwift(pasta: PastaSwift, principal = 'main.swift', bibliotecasAdicionais: Record<string, string> = {}): Leitura {
  const arquivos: ArquivoSwift[] = [];
  const problemas: Problema[] = [];
  for (const [nome, fonte] of Object.entries(pasta)) {
    if (!nome.endsWith('.swift')) continue;
    try {
      arquivos.push(lerArquivoSwift(nome, fonte));
    } catch (e) {
      if (e instanceof ErroDeSintaxe || e instanceof NaoSuportado) {
        problemas.push({ arquivo: nome, ini: e.ini, fim: e.fim, mensagem: e.message });
      } else throw e;
    }
  }
  if (problemas.length) return { arquivos, problemas, avisos: [], analise: null };
  const analise = analisarSwift(arquivos, bibliotecasDoSwift(bibliotecasAdicionais), principal);
  return { arquivos, problemas: analise.problemas, avisos: analise.avisos, analise };
}

/**
 * O problema como o `swiftc` o escreve: `main.swift:3:15: error: ...`. O que
 * é limite do simulador sai marcado, em português, para não passar por erro
 * do programa.
 */
export function problemaNoTerminal(p: Problema, pasta: PastaSwift, tipo: 'error' | 'warning' = 'error'): string {
  const { linha, coluna } = linhaEColuna(pasta[p.arquivo] ?? '', p.ini);
  const nome = p.arquivo.split('/').pop();
  if (p.mensagem.startsWith('O simulador de Swift')) return `${nome}:${linha}:${coluna}: [simulador] ${p.mensagem}`;
  return `${nome}:${linha}:${coluna}: ${tipo}: ${p.mensagem}`;
}

/** Os problemas na ordem do `swiftc`: por arquivo, linha e coluna. */
export function ordenarProblemas(ps: Problema[]): Problema[] {
  return [...ps].sort((a, b) => a.arquivo.localeCompare(b.arquivo) || a.ini - b.ini);
}

export interface ResultadoDoSwift {
  saida: string;
  /** O que o terminal mostra: os erros de compilação ou o erro fatal. */
  erro: string | null;
  avisos: string[];
  problemas: Problema[];
  semFim: boolean;
  /** O programa compilou e caiu rodando: `Fatal error`. */
  caiu: boolean;
  leitura: Leitura;
}

/** O erro fatal como o Swift o escreve: `clube/main.swift:5: Fatal error: ...`. */
export function falhaNoTerminal(f: Falha, pasta: PastaSwift): string {
  if (f.arquivo === null) return `Swift/ContiguousArrayBuffer.swift:690: ${f.mensagem}`;
  const { linha } = linhaEColuna(pasta[f.arquivo] ?? '', f.ini);
  return `${MODULO}/${f.arquivo.split('/').pop()}:${linha}: ${f.mensagem}`;
}

/**
 * Compila e roda o topo do `main.swift`. Com erro de compilação nada roda;
 * o erro fatal sai como o Swift o escreve, com a linha do programa em que
 * ele aconteceu.
 */
export function executarProgramaSwift(
  pasta: PastaSwift, principal = 'main.swift', entrada: string[] = [],
  opcoes: { bibliotecas?: Record<string, string>; nativos?: Record<string, Nativo>; passos?: number } = {},
): ResultadoDoSwift {
  const leitura = compilarSwift(pasta, principal, opcoes.bibliotecas);
  const avisos = ordenarProblemas(leitura.avisos).map(p => problemaNoTerminal(p, pasta, 'warning'));
  if (leitura.problemas.length || !leitura.analise) {
    const ps = ordenarProblemas(leitura.problemas);
    return { saida: '', erro: ps.map(p => problemaNoTerminal(p, pasta)).join('\n'), avisos, problemas: ps, semFim: false, caiu: false, leitura };
  }
  const ex = new Executor(leitura.analise, leitura.arquivos, { entrada, nativos: opcoes.nativos, passos: opcoes.passos });
  try {
    ex.rodarPrograma(principal);
    return { saida: ex.saida, erro: null, avisos, problemas: [], semFim: false, caiu: false, leitura };
  } catch (e) {
    if (e instanceof SemFim) {
      return { saida: ex.saida, erro: '[simulador] O programa não terminou: ele passou do limite de passos do simulador. Procure um laço cuja condição nunca fica falsa.', avisos, problemas: [], semFim: true, caiu: false, leitura };
    }
    if (e instanceof Falha) {
      return { saida: ex.saida, erro: falhaNoTerminal(e, pasta), avisos, problemas: [], semFim: false, caiu: true, leitura };
    }
    /* O erro que ninguém pegou sobe até o topo, e o Swift o escreve como erro fatal. */
    if (e instanceof Lancado) {
      return { saida: ex.saida, erro: `Swift/ErrorType.swift:200: Fatal error: Error raised at top level: ${ex.descrever(e.valor, undefined, true)}`, avisos, problemas: [], semFim: false, caiu: true, leitura };
    }
    if (e instanceof RangeError) {
      return { saida: ex.saida, erro: '[simulador] O programa caiu: uma função chamou a si mesma sem parar.', avisos, problemas: [], semFim: false, caiu: true, leitura };
    }
    throw e;
  }
}
