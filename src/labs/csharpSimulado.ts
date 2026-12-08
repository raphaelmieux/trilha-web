import { lerArquivoCs, ErroDeSintaxe, NaoSuportado, type ArquivoCs } from './csharpSintaxe';
import { analisarCsharp, type Analise, type Problema, type UsingsImplicitos } from './csharpAnalisador';
import { Executor, Falha, ExcecaoCs, SemFim, type OpcoesDoExecutor } from './csharpExecucao';
import { linhaEColuna } from './csharpLexico';
import { BIBLIOTECAS_CSHARP, USINGS_IMPLICITOS_DE_CONSOLE } from './bibliotecasCsharp';

/**
 * `dotnet run`, no navegador.
 *
 * Três etapas, como no `dotnet build`: ler, conferir os tipos, rodar. Se a
 * leitura ou a conferência acham erro, **nada roda** — nenhuma linha de
 * saída, nem as de antes do erro. Os avisos saem antes da saída do programa,
 * como o `dotnet run` os escreve, e não impedem nada.
 *
 * As mensagens do compilador saem em português, porque é assim que o .NET as
 * escreve num computador em português; as das exceções saem em inglês,
 * porque o runtime não é traduzido. As duas metades são o que o desbravador
 * vai ver no computador do clube.
 *
 * A pasta é um mapa de nome para texto: os `.cs` do projeto, que o
 * compilador lê juntos. Só um deles pode ter instrução solta no topo — o
 * `Program.cs`, como no projeto que o `dotnet new console` cria.
 */

export type PastaCs = Record<string, string>;

let bibliotecasLidas: ArquivoCs[] | null = null;
const extras = new Map<string, ArquivoCs>();

export function bibliotecasDoCsharp(adicionais: Record<string, string> = {}): ArquivoCs[] {
  if (!bibliotecasLidas) {
    bibliotecasLidas = Object.entries(BIBLIOTECAS_CSHARP).map(([k, f]) => lerArquivoCs(`<${k}>`, f, true));
  }
  const r = [...bibliotecasLidas];
  for (const [k, f] of Object.entries(adicionais)) {
    let a = extras.get(k);
    if (!a || a.fonte !== f) {
      a = lerArquivoCs(`<${k}>`, f, true);
      extras.set(k, a);
    }
    r.push(a);
  }
  return r;
}

export interface Leitura {
  arquivos: ArquivoCs[];
  problemas: Problema[];
  avisos: Problema[];
  analise: Analise | null;
}

/** Lê e confere: o que o `dotnet build` faz antes de gerar qualquer coisa. */
export function compilarCsharp(pasta: PastaCs, opcoes: { bibliotecas?: Record<string, string>; usings?: UsingsImplicitos; principal?: string } = {}): Leitura {
  const arquivos: ArquivoCs[] = [];
  const problemas: Problema[] = [];
  for (const [nome, fonte] of Object.entries(pasta)) {
    if (!nome.endsWith('.cs')) continue;
    try {
      arquivos.push(lerArquivoCs(nome, fonte));
    } catch (e) {
      if (e instanceof ErroDeSintaxe) {
        for (const x of [e, ...e.outros]) problemas.push({ arquivo: nome, ini: x.ini, fim: x.fim, codigo: x.codigo, mensagem: x.message });
      }
      else if (e instanceof NaoSuportado) problemas.push({ arquivo: nome, ini: e.ini, fim: e.fim, codigo: 'SIM', mensagem: e.message });
      else throw e;
    }
  }
  if (problemas.length) return { arquivos, problemas, avisos: [], analise: null };
  const analise = analisarCsharp(arquivos, bibliotecasDoCsharp(opcoes.bibliotecas), opcoes.principal ?? 'Program.cs', opcoes.usings ?? USINGS_IMPLICITOS_DE_CONSOLE);
  return { arquivos, problemas: analise.problemas, avisos: analise.avisos, analise };
}

/**
 * O problema como o `dotnet build` o escreve: `Program.cs(3,15): error CS0029: ...`.
 * O que é limite do simulador sai marcado, em português, para não passar por
 * erro do programa.
 */
export function problemaNoTerminal(p: Problema, pasta: PastaCs, tipo: 'error' | 'warning' = 'error'): string {
  if (!p.arquivo) return `CSC : ${tipo} ${p.codigo}: ${p.mensagem}`;
  const { linha, coluna } = linhaEColuna(pasta[p.arquivo] ?? '', p.ini);
  if (p.codigo === 'SIM') return `${p.arquivo}(${linha},${coluna}): [simulador] ${p.mensagem}`;
  return `${p.arquivo}(${linha},${coluna}): ${tipo} ${p.codigo}: ${p.mensagem}`;
}

/** Os problemas por arquivo, linha e coluna. */
export function ordenarProblemas(ps: Problema[]): Problema[] {
  return [...ps].sort((a, b) => a.arquivo.localeCompare(b.arquivo) || a.ini - b.ini);
}

export interface ResultadoDoCsharp {
  saida: string;
  /** O que o terminal mostra em vermelho: os erros de compilação, ou a exceção que ninguém tratou. */
  erro: string | null;
  avisos: string[];
  problemas: Problema[];
  semFim: boolean;
  /** O programa compilou e caiu rodando: `Unhandled exception`. */
  caiu: boolean;
  leitura: Leitura;
}

/**
 * Compila e roda. Com erro de compilação nada roda; a exceção que ninguém
 * tratou sai como o .NET a escreve, com a linha do programa em que ela
 * aconteceu.
 */
export function executarProgramaCsharp(pasta: PastaCs, entrada: string[] = [], opcoes: OpcoesDoExecutor & { bibliotecas?: Record<string, string>; usings?: string[] } = {}): ResultadoDoCsharp {
  const leitura = compilarCsharp(pasta, opcoes);
  const avisos = ordenarProblemas(leitura.avisos).map(p => problemaNoTerminal(p, pasta, 'warning'));
  if (leitura.problemas.length || !leitura.analise) {
    const ps = ordenarProblemas(leitura.problemas);
    return { saida: '', erro: ps.map(p => problemaNoTerminal(p, pasta)).join('\n'), avisos, problemas: ps, semFim: false, caiu: false, leitura };
  }
  const ex = new Executor(leitura.analise, leitura.arquivos, { ...opcoes, entrada });
  const base = { avisos, problemas: [], leitura };
  try {
    ex.rodarPrograma();
    return { ...base, saida: ex.saida, erro: null, semFim: false, caiu: false };
  } catch (e) {
    if (e instanceof SemFim) {
      return { ...base, saida: ex.saida, erro: '[simulador] O programa não terminou: ele passou do limite de passos do simulador. Procure um laço cuja condição nunca fica falsa.', semFim: true, caiu: false };
    }
    if (e instanceof ExcecaoCs) return { ...base, saida: ex.saida, erro: ex.textoDaExcecao(e.obj), semFim: false, caiu: true };
    if (e instanceof Falha) {
      return { ...base, saida: ex.saida, erro: `[simulador] O simulador de C# não tem ${e.message}. É um limite do simulador, e não um erro do programa.`, semFim: false, caiu: true };
    }
    if (e instanceof RangeError) return { ...base, saida: ex.saida, erro: 'Stack overflow.', semFim: false, caiu: true };
    throw e;
  }
}
