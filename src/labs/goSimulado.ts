import { lerArquivoGo, type ArquivoGo } from './goSintaxe';
import { ErroDeSintaxeGo, ForaDoSimuladorGo, type DiagnosticoGo } from './goLexico';
import {
  Verificador, verificarPacote, novasAnotacoes, ordenarDiagnosticos, ErroForaGo,
  type Anotacoes, type Pacote,
} from './goAnalisador';
import { FONTES_DA_BIBLIOTECA, ORDEM_DA_BIBLIOTECA } from './goBiblioteca';
import { ExecutorGo, ForaDoSimuladorGoExec, type OpcoesDaExecucaoGo, type ResultadoDaExecucaoGo } from './goExecucao';

/**
 * O `go build` e o `go run` da CC-SI003.
 *
 * O compilador do Go junta todos os `.go` da pasta num pacote só — é por isso
 * que uma função escrita no `lista.go` se usa no `main.go` sem `import`
 * nenhum —, e o cabeçalho das mensagens é o nome do módulo do `go.mod`
 * ("# clube"). Com os arquivos escritos na linha (`go run main.go`), ele lê só
 * aqueles, e o cabeçalho vira "# command-line-arguments": o tropeço clássico
 * de rodar um arquivo e esquecer o vizinho que tem a função.
 *
 * A biblioteca é lida uma vez, pelo mesmo analisador, e as anotações dela
 * são copiadas para cada compilação.
 */

export type PastaGo = Record<string, string>;

export interface ProgramaGo {
  anot: Anotacoes;
  pacotes: Pacote[];
  /** Os arquivos que entraram, para o executor escrever os caminhos da pilha. */
  arquivos: string[];
  /** Os pacotes que o programa importa: são eles que pesam no heap do começo. */
  importados?: string[];
}

export interface CompilacaoGo {
  ok: boolean;
  /** O que o compilador escreve no terminal (com o cabeçalho), vazio quando compila. */
  texto: string;
  diags: DiagnosticoGo[];
  programa?: ProgramaGo;
  /** O que existe em Go e o simulador não tem, em português. */
  foraDoSimulador?: string;
}

interface Biblioteca { anot: Anotacoes; pacotes: Map<string, Pacote>; lista: Pacote[] }
let biblioteca: Biblioteca | null = null;

function lerBiblioteca(): Biblioteca {
  if (biblioteca) return biblioteca;
  const anot = novasAnotacoes();
  const pacotes = new Map<string, Pacote>();
  const lista: Pacote[] = [];
  for (const caminho of ORDEM_DA_BIBLIOTECA) {
    const fonte = FONTES_DA_BIBLIOTECA[caminho];
    const a = lerArquivoGo(`${caminho}.go`, fonte);
    const v = new Verificador(anot, pacotes);
    const p = verificarPacote(v, a.pacote, caminho, [a], true);
    if (v.diags.length) throw new Error(`a biblioteca ${caminho} não compila: ${v.diags.map(d => `${d.lin}:${d.col}: ${d.msg}`).join('; ')}`);
    pacotes.set(caminho, p);
    lista.push(p);
  }
  biblioteca = { anot, pacotes, lista };
  return biblioteca;
}

function copiarAnotacoes(a: Anotacoes): Anotacoes {
  const n = novasAnotacoes();
  for (const k of Object.keys(n) as (keyof Anotacoes)[]) {
    const origem = a[k] as Map<unknown, unknown> | Set<unknown>;
    (n as unknown as Record<string, unknown>)[k] = origem instanceof Map ? new Map(origem) : new Set(origem);
  }
  return n;
}

/** O nome do módulo, lido do `go.mod`: é o cabeçalho das mensagens do compilador. */
export function moduloDe(pasta: PastaGo): string | null {
  const m = pasta['go.mod']?.match(/^\s*module\s+(\S+)/m);
  return m ? m[1] : null;
}

export function compilarGo(pasta: PastaGo, arquivos?: string[]): CompilacaoGo {
  const lib = lerBiblioteca();
  const nomes = arquivos ?? Object.keys(pasta).filter(n => n.endsWith('.go') && !n.includes('/') && !n.endsWith('_test.go')).sort();
  const modulo = moduloDe(pasta);
  const cabecalho = arquivos ? '# command-line-arguments' : `# ${modulo ?? 'command-line-arguments'}`;
  const textoDe = (ds: DiagnosticoGo[]) => `${cabecalho}\n${ds.map(d => (d.arq ? `./${d.arq}:${d.lin}:${d.col}: ${d.msg}` : d.msg)).join('\n')}\n`;
  const lidos: ArquivoGo[] = [];
  const sintaxe: DiagnosticoGo[] = [];
  try {
    for (const n of nomes) {
      try {
        lidos.push(lerArquivoGo(n, pasta[n]));
      } catch (e) {
        if (e instanceof ErroDeSintaxeGo) sintaxe.push(e.diag);
        else throw e;
      }
    }
    if (sintaxe.length) {
      const ds = ordenarDiagnosticos(sintaxe);
      return { ok: false, texto: textoDe(ds), diags: ds };
    }
    const anot = copiarAnotacoes(lib.anot);
    const v = new Verificador(anot, lib.pacotes);
    const pkg = verificarPacote(v, lidos[0]?.pacote ?? 'main', 'main', lidos, false);
    if (v.diags.length) {
      const ds = ordenarDiagnosticos(v.diags);
      return { ok: false, texto: textoDe(ds), diags: ds };
    }
    return { ok: true, texto: '', diags: [], programa: { anot, pacotes: [...lib.lista, pkg], arquivos: nomes, importados: [...new Set(lidos.flatMap(l => l.imports.map(i => i.caminho)))] } };
  } catch (e) {
    if (e instanceof ForaDoSimuladorGo || e instanceof ErroForaGo) {
      return { ok: false, texto: `${e.message}\n`, diags: [], foraDoSimulador: e.message };
    }
    throw e;
  }
}

export function executarGo(prog: ProgramaGo, op: OpcoesDaExecucaoGo = {}): ResultadoDaExecucaoGo & { foraDoSimulador?: string } {
  const x = new ExecutorGo(prog.anot, prog.pacotes, { importados: prog.importados, ...op });
  try {
    return x.executar();
  } catch (e) {
    if (e instanceof ForaDoSimuladorGoExec || e instanceof ForaDoSimuladorGo) {
      x.escrever('erro', `${e.message}\n`);
      return { saida: x.saida, erro: x.erro, partes: x.partes, codigo: 2, arquivos: x.arquivos, tempoNs: x.relogio, passos: x.passos, corridas: x.corridas, limite: false, rotinas: x.rotinas.length - 1, foraDoSimulador: e.message };
    }
    throw e;
  }
}

export interface ResultadoDoGoRun extends Partial<ResultadoDaExecucaoGo> {
  compilacao: string;
  /** O que aparece no terminal, na ordem, com o "exit status" do go run no fim. */
  terminal: string;
  codigo: number;
}

/** O `go run`: compila e roda, e escreve "exit status N" quando o programa termina com erro. */
export function goRun(pasta: PastaGo, op: OpcoesDaExecucaoGo & { arquivos?: PastaGo; nomes?: string[] } = {}): ResultadoDoGoRun {
  const c = compilarGo(pasta, op.nomes);
  if (!c.ok) return { compilacao: c.texto, terminal: c.texto, codigo: 1 };
  const r = executarGo(c.programa!, { arquivos: op.arquivos ?? pasta, ...op });
  if (r.limite) return { ...r, compilacao: '', terminal: r.partes.map(p => p.texto).join(''), codigo: -1 };
  let terminal = r.partes.map(p => p.texto).join('');
  let erro = r.erro;
  if (r.codigo !== 0) { terminal += `exit status ${r.codigo}\n`; erro += `exit status ${r.codigo}\n`; }
  return { ...r, erro, compilacao: '', terminal, codigo: r.codigo === 0 ? 0 : 1 };
}
