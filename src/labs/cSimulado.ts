import { preprocessar, ErroDeCompilacao, ForaDoSimulador, type Diagnostico, type Pedaco } from './cLexico';
import { lerUnidade, novoEscopo, type Funcao, type VarDecl } from './cSintaxe';
import { analisarUnidade, NATIVAS, GLOBAIS_DA_BIBLIOTECA } from './cAnalisador';
import { textoDosDiagnosticos } from './cDiagnosticos';
import { executarC, type OpcoesDaExecucao, type ResultadoDaExecucao, type ProgramaC } from './cExecucao';

/**
 * O `gcc -Wall -g` e o `./programa` da CC-SI001.
 *
 * Cada `.c` da linha de comando é uma unidade de tradução, com os próprios
 * `#include`: é por isso que esquecer o `lista.c` na linha do gcc não dá erro
 * de compilação nenhum, e sim do ligador — o `main.c` compila sozinho, com o
 * protótipo que o `lista.h` prometeu, e só na hora de juntar se descobre que
 * ninguém escreveu a função. As mensagens do `ld` são as dele, com o caminho
 * inteiro do arquivo, que é o que o `-g` grava.
 *
 * Com erro, nenhum executável sai, e o `./programa` que estava lá continua
 * sendo o de antes: é o mesmo tropeço do `.class` velho da CC-BE003.
 */

export type PastaC = Record<string, string>;

export interface CompilacaoC {
  ok: boolean;
  /** O que o gcc escreve no terminal, em ordem. */
  texto: string;
  diags: Diagnostico[];
  programa?: ProgramaC;
  avisos: number;
}

export interface OpcoesDoGcc {
  /** A pasta de trabalho, que o `ld` escreve antes do nome do arquivo. */
  diretorio?: string;
  /** O nome do arquivo temporário do objeto, que o `ld` cita (o gcc sorteia um). */
  objetos?: string[];
}

export function compilarC(pasta: PastaC, arquivos: string[], op: OpcoesDoGcc = {}): CompilacaoC {
  const diags: Diagnostico[] = [];
  const funcoes = new Map<string, { f: Funcao; arq: string; obj: string }>();
  const globais: { v: VarDecl; arq: string }[] = [];
  const pendentes: { nome: string; p: Pedaco; obj: string; funcao: string | null }[] = [];
  let erros = 0;
  const dir = op.diretorio ?? '/home/desbravador/projeto';
  for (const [i, arq] of arquivos.entries()) {
    const obj = op.objetos?.[i] ?? `/tmp/cc${['TJEDnX', 'MZSwSi', 'QMwndh', 'a8Kd2p'][i % 4]}.o`;
    if (!(arq in pasta)) {
      return { ok: false, texto: `cc1: fatal error: ${arq}: No such file or directory\ncompilation terminated.\n`, diags: [], avisos: 0 };
    }
    try {
      const pre = preprocessar(arq, pasta);
      const esc = novoEscopo();
      const u = lerUnidade(arq, pre.pedacos, esc, pre.bibliotecas);
      const a = analisarUnidade(u, esc, pre.bibliotecas, pasta);
      diags.push(...a.diags);
      erros += a.erros;
      for (const f of a.funcoes) {
        const antes = funcoes.get(f.nome);
        if (antes && !f.estatica) {
          pendentes.push({ nome: `\u0000multiplo:${f.nome}:${antes.arq}:${antes.f.p.lin}:${antes.obj}`, p: f.p, obj, funcao: f.nome });
          continue;
        }
        funcoes.set(f.nome, { f, arq, obj });
      }
      for (const g of a.globais) globais.push({ v: g, arq });
      for (const [nome, p] of a.externos) {
        if (NATIVAS[nome] || GLOBAIS_DA_BIBLIOTECA[nome]) continue;
        const f = u.funcoes.find(x => x.p.arq === p.arq && x.p.lin <= p.lin && x.corpo.fecha.lin >= p.lin);
        pendentes.push({ nome, p, obj, funcao: f?.nome ?? null });
      }
    } catch (e) {
      if (e instanceof ErroDeCompilacao) {
        diags.push({ ...e.diag, funcao: undefined });
        const texto = textoDosDiagnosticos(diags, pasta) + (e.diag.tipo === 'fatal error' ? 'compilation terminated.\n' : '');
        return { ok: false, texto, diags, avisos: diags.filter(d => d.tipo === 'warning').length };
      }
      throw e;
    }
  }
  let texto = textoDosDiagnosticos(diags, pasta);
  const avisos = diags.filter(d => d.tipo === 'warning').length;
  if (erros) return { ok: false, texto, diags, avisos };
  // o ligador
  const ld: string[] = [];
  const porObjeto = new Map<string, string[]>();
  for (const p of pendentes) {
    if (p.nome.startsWith('\u0000multiplo:')) {
      const [, nome, arqAntes, linAntes, objAntes] = p.nome.split(':');
      ld.push(`/usr/bin/ld: ${p.obj}: in function \`${nome}':\n${dir}/${p.p.arq}:${p.p.lin}: multiple definition of \`${nome}'; ${objAntes}:${dir}/${arqAntes}:${linAntes}: first defined here`);
      continue;
    }
    if (funcoes.has(p.nome) || globais.some(g => g.v.nome === p.nome)) continue;
    const cab = `/usr/bin/ld: ${p.obj}: in function \`${p.funcao ?? '_start'}':`;
    const linhas = porObjeto.get(cab) ?? [];
    linhas.push(`${dir}/${p.p.arq}:${p.p.lin}:(.text+0x${(0x13 + 0x1e * linhas.length).toString(16)}): undefined reference to \`${p.nome}'`);
    porObjeto.set(cab, linhas);
  }
  /* O ld escreve "in function" uma vez por função, e cada referência a mais
     dentro dela volta a começar pelo nome dele. */
  for (const [cab, linhas] of porObjeto) ld.push(`${cab}\n${linhas.map((l, i) => (i ? `/usr/bin/ld: ${l}` : l)).join('\n')}`);
  if (!funcoes.has('main')) ld.push("/usr/bin/ld: /usr/lib/gcc/x86_64-linux-gnu/13/../../../x86_64-linux-gnu/Scrt1.o: in function `_start':\n(.text+0x1b): undefined reference to `main'");
  if (ld.length) {
    texto += ld.join('\n') + '\ncollect2: error: ld returned 1 exit status\n';
    return { ok: false, texto, diags, avisos };
  }
  const prog: ProgramaC = { funcoes: new Map([...funcoes].map(([n, x]) => [n, x.f])), globais };
  return { ok: true, texto, diags, programa: prog, avisos };
}

export interface ExecucaoC extends ResultadoDaExecucao {
  /** O que o terminal mostra: a saída e o erro na ordem em que saíram, e a linha do bash no fim. */
  terminal: string;
}

export function executarProgramaC(prog: ProgramaC, op: OpcoesDaExecucao = {}): ExecucaoC {
  const r = executarC(prog, op);
  let terminal = r.pedacos.map(p => p.texto).join('');
  if (r.limite) terminal += (terminal && !terminal.endsWith('\n') ? '\n' : '') + '[simulador] O programa passou do limite de passos e foi interrompido: deve haver um laço que não termina.\n';
  if (r.mensagemDoShell) terminal += (terminal && !terminal.endsWith('\n') ? '\n' : '') + r.mensagemDoShell + '\n';
  return { ...r, terminal };
}

/** Compila e roda de uma vez, como as travas fazem. */
export function compilarERodarC(pasta: PastaC, arquivos: string[], op: OpcoesDaExecucao & OpcoesDoGcc = {}): { compilacao: CompilacaoC; execucao?: ExecucaoC } {
  try {
    const compilacao = compilarC(pasta, arquivos, op);
    if (!compilacao.ok || !compilacao.programa) return { compilacao };
    return { compilacao, execucao: executarProgramaC(compilacao.programa, op) };
  } catch (e) {
    if (e instanceof ForaDoSimulador) return { compilacao: { ok: false, texto: `[simulador] ${e.message}\n`, diags: [], avisos: 0 } };
    throw e;
  }
}
