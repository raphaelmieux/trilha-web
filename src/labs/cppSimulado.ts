import { preprocessar, ErroDeCompilacao, ForaDoSimulador, type Diagnostico } from './cLexico';
import { textoDosDiagnosticos } from './cDiagnosticos';
import { lerUnidadeCpp, novaTabela } from './cppSintaxe';
import { AnalisadorCpp } from './cppAnalisadorStd';
import type { ProgramaCpp, FuncInfo } from './cppAnalisador';
import { nomeDoTipo, type TipoCpp } from './cppTipos';
import { executarCpp, type OpcoesCpp, type ResultadoCpp } from './cppExecucao';

/**
 * O `g++ -Wall -g` e o `./programa` da CC-SI002.
 *
 * Como no simulador de C, cada `.cpp` da linha de comando é uma unidade de
 * tradução, e o ligador junta as funções pelo nome com os tipos — é o que
 * ele escreve quando falta uma: undefined reference to `Unidade::mostrar()'.
 */

export type PastaCpp = Record<string, string>;

export interface CompilacaoCpp {
  ok: boolean;
  texto: string;
  diags: Diagnostico[];
  programa?: ProgramaCpp;
  avisos: number;
}

export interface OpcoesDoGpp { diretorio?: string; objetos?: string[] }

export function compilarCpp(pasta: PastaCpp, arquivos: string[], op: OpcoesDoGpp = {}): CompilacaoCpp {
  const diags: Diagnostico[] = [];
  const tardios: Diagnostico[] = [];
  let erros = 0;
  const programas: { a: AnalisadorCpp; arq: string; obj: string }[] = [];
  for (const [i, arq] of arquivos.entries()) {
    const obj = op.objetos?.[i] ?? `/tmp/cc${['TJEDnX', 'MZSwSi', 'QMwndh', 'a8Kd2p'][i % 4]}.o`;
    if (!(arq in pasta)) return { ok: false, texto: `cc1plus: fatal error: ${arq}: No such file or directory\ncompilation terminated.\n`, diags: [], avisos: 0 };
    try {
      const pre = preprocessar(arq, pasta, true);
      const tab = novaTabela();
      const u = lerUnidadeCpp(arq, pre.pedacos, tab);
      const a = new AnalisadorCpp(arq, pre.bibliotecas, pasta);
      a.incluidoEm = pre.incluidoEm;
      // os erros de sintaxe ficam no lugar deles, na ordem do arquivo
      const sintaxe = u.erros.map(e => ({ ...e.diag, contexto: contextoDaSintaxe(e.diag) }));
      a.usaStd = tab.usaStd;
      a.registrar(u.itens);
      a.analisarTudo(u);
      diags.push(...mesclar(sintaxe, a.diags));
      tardios.push(...a.tardios);
      erros += a.erros + sintaxe.filter(d => d.tipo === 'error' || d.tipo === 'fatal error').length;
      programas.push({ a, arq, obj });
    } catch (e) {
      if (e instanceof ErroDeCompilacao) {
        diags.push({ ...e.diag, contexto: '' });
        const texto = textoDosDiagnosticos(diags, pasta, true) + (e.diag.tipo === 'fatal error' ? 'compilation terminated.\n' : '');
        return { ok: false, texto, diags, avisos: diags.filter(d => d.tipo === 'warning').length };
      }
      throw e;
    }
  }
  diags.push(...tardios);
  const texto = textoDosDiagnosticos(diags, pasta, true);
  const avisos = diags.filter(d => d.tipo === 'warning').length;
  if (erros) return { ok: false, texto, diags, avisos };
  // o ligador
  const dir = op.diretorio ?? '/home/desbravador/projeto';
  const definidas = new Map<string, FuncInfo>();
  for (const { a } of programas) for (const f of a.todasFuncoes) if (f.def) definidas.set(chave(f), f);
  for (const { a } of programas) for (const c of a.classes.values()) for (const f of [...c.ctores, ...(c.dtor ? [c.dtor] : []), ...[...c.metodos.values()].flat()]) if (f.def || f.implicita) definidas.set(chave(f), f);
  const ld: string[] = [];
  const porFuncao = new Map<string, string[]>();
  for (const { a, obj } of programas) {
    for (const x of a.externos) {
      if (definidas.has(chave(x.f))) { const d = definidas.get(chave(x.f))!; if (d !== x.f) { x.f.def = d.def; x.f.nLocais = d.nLocais; x.f.params = d.params; x.f.analisada = true; } continue; }
      const quem = x.funcao ? nomeDoLigador(x.funcao) : '_start';
      const cab = `/usr/bin/ld: ${obj}: in function \`${quem}':`;
      const linhas = porFuncao.get(cab) ?? [];
      linhas.push(`${dir}/${x.p.arq}:${x.p.lin}:(.text+0x${(0x13 + 0x1e * linhas.length).toString(16)}): undefined reference to \`${nomeDoLigador(x.f)}'`);
      porFuncao.set(cab, linhas);
    }
  }
  for (const [cab, linhas] of porFuncao) ld.push(`${cab}\n${linhas.map((l, i) => (i ? `/usr/bin/ld: ${l}` : l)).join('\n')}`);
  const temMain = programas.some(({ a }) => a.todasFuncoes.some(f => f.nome === 'main' && f.def && !f.classe));
  if (!temMain) ld.push("/usr/bin/ld: /usr/lib/gcc/x86_64-linux-gnu/13/../../../x86_64-linux-gnu/Scrt1.o: in function `_start':\n(.text+0x1b): undefined reference to `main'");
  if (ld.length) return { ok: false, texto: texto + ld.join('\n') + '\ncollect2: error: ld returned 1 exit status\n', diags, avisos };
  const prog: ProgramaCpp = {
    funcoes: programas.flatMap(({ a }) => a.todasFuncoes),
    globais: programas.flatMap(({ a }) => a.globais),
    classes: programas.flatMap(({ a }) => [...a.classes.values()]),
    usaLibstdcxx: programas.some(({ a }) => a.usaLibstdcxx),
    lambdas: new Map(programas.flatMap(({ a }) => [...a.lambdas])),
  };
  return { ok: true, texto, diags, programa: prog, avisos };
}

/** O erro de sintaxe dentro de uma função leva o cabeçalho dela; o leitor só sabe o nome. */
function contextoDaSintaxe(d: Diagnostico): string {
  return d.funcao ? `In function ‘${d.funcao}’` : '';
}

function ordem(d: Diagnostico): number { return d.lin * 10000 + d.col; }

/** Os erros de sintaxe e os da análise, na ordem do arquivo, como o g++ os encontra numa passada só. */
function mesclar(sintaxe: Diagnostico[], analise: Diagnostico[]): Diagnostico[] {
  if (!sintaxe.length) return analise;
  const r: Diagnostico[] = [];
  let i = 0;
  for (const d of analise) {
    while (i < sintaxe.length && ordem(sintaxe[i]) <= ordem(d) && d.tipo !== 'note') r.push(sintaxe[i++]);
    r.push(d);
  }
  while (i < sintaxe.length) r.push(sintaxe[i++]);
  return r;
}

function chave(f: FuncInfo): string { return nomeDoLigador(f); }

/** O nome que o ligador escreve: a função com os tipos dos parâmetros, demangled. */
function nomeDoLigador(f: FuncInfo): string {
  if (f.nome === 'main' && !f.classe) return 'main';
  const classe = f.classe && !f.amiga ? `${f.classe.def.nomeCompleto}::` : '';
  const params = f.params.map(p => tipoDoLigador(p.tipo)).join(', ');
  return `${classe}${f.nome}(${params})${f.metodoConst ? ' const' : ''}`;
}

function tipoDoLigador(t: TipoCpp): string {
  switch (t.k) {
    case 'ref': return `${tipoDoLigador(t.alvo)}&`;
    case 'ptr': return `${tipoDoLigador(t.alvo)}*`;
    case 'std': if (t.nome === 'string') return `std::__cxx11::basic_string<char, std::char_traits<char>, std::allocator<char> >${t.constante ? ' const' : ''}`; break;
  }
  const n = nomeDoTipo({ ...t, constante: false } as TipoCpp);
  return t.constante ? `${n} const` : n;
}

export interface ExecucaoCpp extends ResultadoCpp { terminal: string }

export function executarProgramaCpp(prog: ProgramaCpp, op: OpcoesCpp = {}): ExecucaoCpp {
  const r = executarCpp(prog, op);
  let terminal = r.pedacos.map(p => p.texto).join('');
  if (r.limite) terminal += (terminal && !terminal.endsWith('\n') ? '\n' : '') + '[simulador] O programa passou do limite de passos e foi interrompido: deve haver um laço que não termina.\n';
  if (r.mensagemDoShell) terminal += (terminal && !terminal.endsWith('\n') ? '\n' : '') + r.mensagemDoShell + '\n';
  return { ...r, terminal };
}

export function compilarERodarCpp(pasta: PastaCpp, arquivos: string[], op: OpcoesCpp & OpcoesDoGpp = {}): { compilacao: CompilacaoCpp; execucao?: ExecucaoCpp } {
  try {
    const compilacao = compilarCpp(pasta, arquivos, op);
    if (!compilacao.ok || !compilacao.programa) return { compilacao };
    return { compilacao, execucao: executarProgramaCpp(compilacao.programa, op) };
  } catch (e) {
    if (e instanceof ForaDoSimulador) return { compilacao: { ok: false, texto: `[simulador] ${e.message}\n`, diags: [], avisos: 0 } };
    throw e;
  }
}
