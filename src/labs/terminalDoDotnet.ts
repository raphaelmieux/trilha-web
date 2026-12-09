import { compilarCsharp, executarProgramaCsharp, ordenarProblemas, problemaNoTerminal, type PastaCs, type Leitura } from './csharpSimulado';
import { BIBLIOTECAS_ASPNET, USINGS_IMPLICITOS_DA_WEB } from './bibliotecasAspNet';
import { rodarTestes, PASTA_DA_SOLUCAO, type ResultadoDosTestes } from './xunitSimulado';

/**
 * O terminal dos laboratórios da CC-BE002: `dotnet run`, `dotnet build`,
 * `dotnet test`, e o pouco de shell que se usa em volta — `ls`, `cat`,
 * `clear`. Ele não guarda nada: recebe a pasta e devolve o que escreveria,
 * e o servidor que fica de pé é a tela quem segura.
 *
 * O texto é o do .NET 8 num computador em português, tirado do SDK de
 * verdade: o MSBuild escreve "Compilação com êxito" e "FALHA da compilação",
 * a linha de restauração continua em inglês, e cada erro sai com o caminho
 * inteiro e o projeto entre colchetes no fim. O `dotnet run` de um programa
 * que não compila não roda linha nenhuma, e diz isso.
 */

export type ModoDoDotnet = 'console' | 'servidor' | 'testes';

export const PASTA_DO_PROJETO = PASTA_DA_SOLUCAO;

/** A pasta em que o terminal abre: o projeto, ou o de testes, que é de onde o `dotnet test` roda. */
export function diretorioDoTerminal(modo: ModoDoDotnet): string {
  return modo === 'testes' ? 'Clube/Clube.Testes' : 'Clube';
}

export type AcaoDoDotnet =
  | { tipo: 'saida'; saida: string; codigo: number; limpar?: boolean; execucao?: ExecucaoDoDotnet }
  /** `dotnet run` num projeto web: quem sobe o servidor é a tela. */
  | { tipo: 'servidor'; eco: string };

/** O que um comando do `dotnet` fez, para as tarefas lerem: o comando, as fontes de então e o resultado. */
export interface ExecucaoDoDotnet {
  comando: 'run' | 'build' | 'test';
  fontes: string;
  compilou: boolean;
  erros: string[];
  avisos: string[];
  /** O que o programa escreveu, no `dotnet run` de console. */
  saida?: string;
  /** O programa caiu com uma exceção que ninguém tratou. */
  caiu?: boolean;
  testes?: ResultadoDosTestes['testes'];
}

/** As fontes como um texto só: duas execuções com o mesmo texto viram o mesmo programa. */
export function fontesDoDotnet(pasta: PastaCs): string {
  return Object.keys(pasta).filter(k => k.endsWith('.cs')).sort().map(k => `${k}\n${pasta[k]}`).join('\n\u0000');
}

/** O arquivo de projeto de cada arquivo: o `Clube.csproj`, ou o dos testes. */
function projetoDe(arquivo: string, modo: ModoDoDotnet): string {
  if (modo !== 'testes') return `${PASTA_DO_PROJETO}/Clube.csproj`;
  return arquivo.startsWith('Clube.Testes/')
    ? `${PASTA_DO_PROJETO}/Clube.Testes/Clube.Testes.csproj`
    : `${PASTA_DO_PROJETO}/Clube/Clube.csproj`;
}

/** A linha do erro como o MSBuild a escreve: o caminho inteiro na frente, o projeto entre colchetes no fim. */
function linhaDoMsbuild(linha: string, modo: ModoDoDotnet): string {
  if (linha.includes('[simulador]')) return linha;
  const m = /^([^(]+\.cs)\(/.exec(linha);
  if (!m) return linha;
  return `${PASTA_DO_PROJETO}/${linha} [${projetoDe(m[1], modo)}]`;
}

export function compilarProjeto(pasta: PastaCs, modo: ModoDoDotnet): Leitura {
  if (modo === 'servidor') return compilarCsharp(pasta, { bibliotecas: BIBLIOTECAS_ASPNET, usings: USINGS_IMPLICITOS_DA_WEB });
  return compilarCsharp(pasta);
}

function diagnosticos(leitura: Leitura, pasta: PastaCs): { erros: string[]; avisos: string[] } {
  return {
    erros: ordenarProblemas(leitura.problemas).map(p => problemaNoTerminal(p, pasta)),
    avisos: ordenarProblemas(leitura.avisos).map(p => problemaNoTerminal(p, pasta, 'warning')),
  };
}

const RESTAURAR = '  Determining projects to restore...\n  All projects are up-to-date for restore.\n';

function saidaDoBuild(erros: string[], avisos: string[], modo: ModoDoDotnet): string {
  const linhas = [...erros, ...avisos].map(l => linhaDoMsbuild(l, modo));
  const dlls = modo === 'testes'
    ? [`  Clube -> ${PASTA_DO_PROJETO}/Clube/bin/Debug/net8.0/Clube.dll`, `  Clube.Testes -> ${PASTA_DO_PROJETO}/Clube.Testes/bin/Debug/net8.0/Clube.Testes.dll`]
    : [`  Clube -> ${PASTA_DO_PROJETO}/bin/Debug/net8.0/Clube.dll`];
  const resumo = `    ${avisos.length} Aviso(s)\n    ${erros.length} Erro(s)\n\nTempo Decorrido 00:00:01.02\n`;
  if (erros.length) {
    return `Versão do MSBuild 17.8.64+8859a167a para .NET\n${RESTAURAR}${linhas.join('\n')}\n\nFALHA da compilação.\n\n${linhas.join('\n')}\n${resumo}`;
  }
  const avisosAntes = avisos.length ? `${linhas.join('\n')}\n` : '';
  const avisosDepois = avisos.length ? `\n${linhas.join('\n')}` : '';
  return `Versão do MSBuild 17.8.64+8859a167a para .NET\n${RESTAURAR}${avisosAntes}${dlls.join('\n')}\n\nCompilação com êxito.${avisosDepois}\n${resumo}`;
}

const AJUDA = [
  'Comandos deste terminal:',
  '  dotnet run     compila e roda o programa',
  '  dotnet build   só compila, e mostra os erros e os avisos',
  '  dotnet test    roda os testes do projeto de testes',
  '  ls             lista os arquivos da pasta',
  '  cat ARQUIVO    mostra um arquivo',
  '  clear          limpa o terminal',
  '',
].join('\n');

export interface ContextoDoTerminal {
  arquivos: PastaCs;
  modo: ModoDoDotnet;
  /** O que o `Console.ReadLine()` vai ler, uma linha por vez. */
  entrada?: string[];
}

/** Os arquivos que o `ls` mostra na pasta em que o terminal está. */
function listar(arquivos: PastaCs, modo: ModoDoDotnet): string[] {
  const nomes = Object.keys(arquivos);
  if (modo !== 'testes') return [...nomes, 'Clube.csproj'].sort((a, b) => a.localeCompare(b));
  const daqui = nomes.filter(n => n.startsWith('Clube.Testes/')).map(n => n.slice('Clube.Testes/'.length));
  return [...daqui, 'Clube.Testes.csproj'].sort((a, b) => a.localeCompare(b));
}

export function interpretarDotnet(texto: string, ctx: ContextoDoTerminal): AcaoDoDotnet {
  const partes = texto.trim().split(/\s+/).filter(Boolean);
  const [cmd, sub, ...resto] = partes;
  const saida = (s: string, codigo = 0, execucao?: ExecucaoDoDotnet): AcaoDoDotnet => ({ tipo: 'saida', saida: s, codigo, ...(execucao ? { execucao } : {}) });
  if (!cmd) return saida('');
  if (cmd === 'clear' || cmd === 'cls') return { tipo: 'saida', saida: '', codigo: 0, limpar: true };
  if (cmd === 'help' || cmd === 'ajuda') return saida(AJUDA);
  if (cmd === 'pwd') return saida(`/home/desbravador/${diretorioDoTerminal(ctx.modo)}\n`);
  if (cmd === 'ls') return saida(`${listar(ctx.arquivos, ctx.modo).join('  ')}\n`);
  if (cmd === 'cat') {
    if (!sub) return saida('cat: falta o nome do arquivo\n', 1);
    const nome = ctx.modo === 'testes' && !sub.includes('/') ? `Clube.Testes/${sub}` : sub.replace(/^\.\.\/Clube\//, 'Clube/').replace(/^\.\//, '');
    if (nome in ctx.arquivos) return saida(ctx.arquivos[nome].endsWith('\n') ? ctx.arquivos[nome] : `${ctx.arquivos[nome]}\n`);
    return saida(`cat: ${sub}: Arquivo ou diretório inexistente\n`, 1);
  }
  if (cmd !== 'dotnet') return saida(`bash: ${cmd}: comando não encontrado\n`, 127);
  if (!sub || sub === '--help' || sub === '-h') return saida(AJUDA);
  if (sub === '--version') return saida('8.0.134\n');
  if (resto.length && !(sub === 'run' && resto.every(r => r.startsWith('--')))) {
    return saida(`[simulador] Este terminal entende "dotnet ${sub}" sem nada depois.\n`, 1);
  }
  const fontes = fontesDoDotnet(ctx.arquivos);

  if (sub === 'build') {
    if (ctx.modo === 'testes') {
      const r = rodarTestes(ctx.arquivos);
      const exec: ExecucaoDoDotnet = { comando: 'build', fontes, compilou: r.compilou, erros: r.erros, avisos: r.avisos };
      return saida(saidaDoBuild(r.erros, r.avisos, ctx.modo), r.compilou ? 0 : 1, exec);
    }
    const leitura = compilarProjeto(ctx.arquivos, ctx.modo);
    const { erros, avisos } = diagnosticos(leitura, ctx.arquivos);
    return saida(saidaDoBuild(erros, avisos, ctx.modo), erros.length ? 1 : 0, { comando: 'build', fontes, compilou: !erros.length, erros, avisos });
  }

  if (sub === 'test') {
    if (ctx.modo !== 'testes') {
      return saida(`${RESTAURAR}  Clube -> ${PASTA_DO_PROJETO}/bin/Debug/net8.0/Clube.dll\n[simulador] Esta pasta não tem projeto de testes: o dotnet test compila e não acha teste nenhum para rodar.\n`);
    }
    const r = rodarTestes(ctx.arquivos);
    const exec: ExecucaoDoDotnet = { comando: 'test', fontes, compilou: r.compilou, erros: r.erros, avisos: r.avisos, testes: r.testes };
    if (!r.compilou) {
      const linhas = [...r.erros, ...r.avisos].map(l => linhaDoMsbuild(l, ctx.modo));
      return saida(`${RESTAURAR}${linhas.join('\n')}\n`, 1, exec);
    }
    const falhou = r.testes.some(t => t.estado === 'falhou');
    return saida(r.terminal.split('\n').map(l => linhaDoMsbuild(l, ctx.modo)).join('\n'), falhou ? 1 : 0, exec);
  }

  if (sub === 'run') {
    if (ctx.modo === 'testes') {
      return saida('Não é possível executar o projeto.\nVerifique se você tem um projeto executável e se o "dotnet run" dá suporte a ele.\nUm projeto executável deve ter como alvo uma estrutura executável (por exemplo, net8.0) e ter o OutputType "Exe".\nO OutputType atual é "Library".\n', 1);
    }
    if (ctx.modo === 'servidor') return { tipo: 'servidor', eco: '' };
    const r = executarProgramaCsharp(ctx.arquivos, ctx.entrada ?? []);
    const erros = r.problemas.map(p => problemaNoTerminal(p, ctx.arquivos));
    const exec: ExecucaoDoDotnet = { comando: 'run', fontes, compilou: !erros.length, erros, avisos: r.avisos, saida: r.saida, caiu: r.caiu };
    const avisos = r.avisos.map(l => linhaDoMsbuild(l, ctx.modo));
    if (erros.length) {
      const linhas = [...erros.map(l => linhaDoMsbuild(l, ctx.modo)), ...avisos];
      return saida(`${linhas.join('\n')}\n\nOcorreu uma falha no build. Corrija os erros de build e execute novamente.\n`, 1, exec);
    }
    const cabeca = avisos.length ? `${avisos.join('\n')}\n` : '';
    const queda = r.erro ? `${r.erro.replace(/ in (?!\/)([^\s]+\.cs):line/g, ` in ${PASTA_DO_PROJETO}/$1:line`)}\n` : '';
    return saida(`${cabeca}${r.saida}${queda}`, r.caiu ? 134 : 0, exec);
  }

  return saida(`[simulador] Este terminal entende dotnet run, dotnet build e dotnet test. "dotnet ${sub}" existe no .NET de verdade e não faz parte deste laboratório.\n`, 1);
}
