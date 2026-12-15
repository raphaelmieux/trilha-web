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

/**
 * `solucao` é o projeto da CC-BE006: a solução inteira, com a API em
 * `Clube/` e os testes em `Clube.Testes/`, e o terminal na pasta dela — de
 * onde o `dotnet test` acha os dois, e o `dotnet run` precisa do `--project`.
 */
export type ModoDoDotnet = 'console' | 'servidor' | 'testes' | 'solucao';

export const PASTA_DO_PROJETO = PASTA_DA_SOLUCAO;

/** A pasta em que o terminal abre: o projeto, ou o de testes, que é de onde o `dotnet test` roda. */
export function diretorioDoTerminal(modo: ModoDoDotnet): string {
  return modo === 'testes' ? 'Clube/Clube.Testes' : 'Clube';
}

/** O projeto da API dentro da solução. */
export const PROJETO_DA_API = 'Clube';

export type AcaoDoDotnet =
  | { tipo: 'saida'; saida: string; codigo: number; limpar?: boolean; execucao?: ExecucaoDoDotnet }
  /** `dotnet run` num projeto web: quem sobe o servidor é a tela. */
  | { tipo: 'servidor'; eco: string }
  /** `export`, `unset`: o ambiente do terminal muda, e o próximo `dotnet run` o leva. */
  | { tipo: 'ambiente'; ambiente: Record<string, string>; saida: string };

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
  if (modo !== 'testes' && modo !== 'solucao') return `${PASTA_DO_PROJETO}/Clube.csproj`;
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
  if (modo === 'solucao') return compilarCsharp(apiDaSolucao(pasta), { bibliotecas: BIBLIOTECAS_ASPNET, usings: USINGS_IMPLICITOS_DA_WEB });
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
  const dlls = modo === 'testes' || modo === 'solucao'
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

/** Os arquivos da API, como o compilador do projeto `Clube` os vê: sem o prefixo da pasta. */
export function apiDaSolucao(pasta: PastaCs): PastaCs {
  const r: PastaCs = {};
  for (const [n, t] of Object.entries(pasta)) if (n.startsWith(`${PROJETO_DA_API}/`)) r[n.slice(PROJETO_DA_API.length + 1)] = t;
  return r;
}

const temTestes = (pasta: PastaCs) => Object.keys(pasta).some(n => n.startsWith('Clube.Testes/') && n.endsWith('.cs'));

const AJUDA = [
  'Comandos deste terminal:',
  '  dotnet run     compila e roda o programa',
  '  dotnet build   só compila, e mostra os erros e os avisos',
  '  dotnet test    roda os testes do projeto de testes',
  '  export NOME=VALOR   põe uma variável no ambiente do terminal',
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
  /** As variáveis que o terminal exportou. */
  ambiente?: Record<string, string>;
}

/** Os arquivos que o `ls` mostra na pasta em que o terminal está. */
function listar(arquivos: PastaCs, modo: ModoDoDotnet): string[] {
  const nomes = Object.keys(arquivos);
  if (modo === 'solucao') {
    /* O ls não mostra o .gitignore, como todo ls sem o -a. */
    const topo = new Set(nomes.filter(n => !n.startsWith('.')).map(n => (n.includes('/') ? `${n.split('/')[0]}/` : n)));
    return [...topo, 'Clube.sln'].sort((a, b) => a.localeCompare(b));
  }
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
  if (cmd === 'export' || cmd === 'unset' || cmd === 'echo' || cmd === 'env' || cmd === 'printenv') return shell(texto.trim(), ctx.ambiente ?? {});
  if (cmd !== 'dotnet') return saida(`bash: ${cmd}: comando não encontrado\n`, 127);
  if (!sub || sub === '--help' || sub === '-h') return saida(AJUDA);
  if (sub === '--version') return saida('8.0.134\n');
  if (ctx.modo === 'solucao') {
    const r = solucao(sub, resto, ctx);
    if (r) return r;
  }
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

/**
 * O `dotnet` na pasta da solução. O `run` precisa saber qual projeto rodar,
 * e sem o `--project` ele diz isso; o `test` e o `build` acham os dois
 * projetos pelo `Clube.sln`.
 */
function solucao(sub: string, resto: string[], ctx: ContextoDoTerminal): AcaoDoDotnet | null {
  const saida = (s: string, codigo = 0, execucao?: ExecucaoDoDotnet): AcaoDoDotnet => ({ tipo: 'saida', saida: s, codigo, ...(execucao ? { execucao } : {}) });
  const fontes = fontesDoDotnet(ctx.arquivos);
  if (sub === 'run') {
    const i = resto.indexOf('--project');
    if (i < 0) return saida(`Não foi possível localizar um projeto para executar. Verifique se existe um projeto em ${PASTA_DO_PROJETO} ou passe o caminho para o projeto usando --project.\n`, 1);
    const alvo = (resto[i + 1] ?? '').replace(/\/$/, '').replace(/^\.\//, '');
    if (alvo === 'Clube.Testes') return saida('Não é possível executar o projeto.\nVerifique se você tem um projeto executável e se o "dotnet run" dá suporte a ele.\nUm projeto executável deve ter como alvo uma estrutura executável (por exemplo, net8.0) e ter o OutputType "Exe".\nO OutputType atual é "Library".\n', 1);
    if (alvo !== PROJETO_DA_API) return saida(`MSBUILD : error MSB1009: Arquivo de projeto não existe.\nOpção: ${alvo}\n`, 1);
    return { tipo: 'servidor', eco: '' };
  }
  if (resto.length) return null;
  if (sub === 'build' || sub === 'test') {
    if (!temTestes(ctx.arquivos)) {
      if (sub === 'test') return saida(`${RESTAURAR}  Clube -> ${PASTA_DO_PROJETO}/Clube/bin/Debug/net8.0/Clube.dll\n[simulador] A solução ainda não tem projeto de testes: o dotnet test compila e não acha teste nenhum para rodar.\n`);
      const leitura = compilarProjeto(ctx.arquivos, 'solucao');
      const erros = ordenarProblemas(leitura.problemas).map(p => problemaNoTerminal(p, ctx.arquivos)).map(l => l.replace(/^(?!\[)/, `${PROJETO_DA_API}/`));
      const avisos = ordenarProblemas(leitura.avisos).map(p => problemaNoTerminal(p, ctx.arquivos, 'warning')).map(l => l.replace(/^(?!\[)/, `${PROJETO_DA_API}/`));
      return saida(saidaDoBuild(erros, avisos, 'solucao').replace(`${PASTA_DO_PROJETO}/Clube.Testes/bin/Debug/net8.0/Clube.Testes.dll`, '').replace(/\n {2}Clube\.Testes -> \n/, '\n'), erros.length ? 1 : 0, { comando: 'build', fontes, compilou: !erros.length, erros, avisos });
    }
    const r = rodarTestes(ctx.arquivos);
    if (sub === 'build') return saida(saidaDoBuild(r.erros, r.avisos, 'solucao'), r.compilou ? 0 : 1, { comando: 'build', fontes, compilou: r.compilou, erros: r.erros, avisos: r.avisos });
    const exec: ExecucaoDoDotnet = { comando: 'test', fontes, compilou: r.compilou, erros: r.erros, avisos: r.avisos, testes: r.testes };
    if (!r.compilou) return saida(`${RESTAURAR}${[...r.erros, ...r.avisos].map(l => linhaDoMsbuild(l, 'solucao')).join('\n')}\n`, 1, exec);
    return saida(r.terminal.split('\n').map(l => linhaDoMsbuild(l, 'solucao')).join('\n'), r.testes.some(t => t.estado === 'falhou') ? 1 : 0, exec);
  }
  return null;
}

/** O pouco de bash que mexe no ambiente: export, unset, echo $NOME, env. */
function shell(linha: string, ambiente: Record<string, string>): AcaoDoDotnet {
  const saida = (s: string, codigo = 0): AcaoDoDotnet => ({ tipo: 'saida', saida: s, codigo });
  const [cmd, ...resto] = linha.split(/\s+/);
  const tirarAspas = (v: string) => v.replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1');
  if (cmd === 'export') {
    if (!resto.length) return saida(Object.entries(ambiente).map(([k, v]) => `declare -x ${k}="${v}"\n`).join(''));
    const novo = { ...ambiente };
    for (const r of resto) {
      const i = r.indexOf('=');
      const nome = i < 0 ? r : r.slice(0, i);
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(nome)) return saida(`bash: export: \`${r}': não é um identificador válido\n`, 1);
      if (i >= 0) novo[nome] = tirarAspas(r.slice(i + 1));
    }
    return { tipo: 'ambiente', ambiente: novo, saida: '' };
  }
  if (cmd === 'unset') {
    const novo = { ...ambiente };
    for (const r of resto) delete novo[r];
    return { tipo: 'ambiente', ambiente: novo, saida: '' };
  }
  if (cmd === 'echo') return saida(`${resto.join(' ').replace(/\$\{?([A-Za-z_][A-Za-z0-9_]*)\}?/g, (_m, n: string) => ambiente[n] ?? '')}\n`);
  return saida(Object.entries(ambiente).map(([k, v]) => `${k}=${v}\n`).join(''));
}
