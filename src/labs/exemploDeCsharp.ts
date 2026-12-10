import { executarProgramaCsharp } from './csharpSimulado';
import { iniciarAspNet, CONFIGURACAO_DO_MODELO } from './aspnetSimulado';
import { pedidoDe, REINICIAR } from './metasDaCcBe002';
import { corpoMostrado } from './exemploDeServidor';
import type { Bancos, MotorSqlJs } from './sqliteNoNode';
import { rodarTestes, parteDoTeste, PASTA_DA_SOLUCAO } from './xunitSimulado';
import { normalizarTeste } from './xunitDeVerdade';
import { USINGS_DO_MODELO_DE_TESTES } from './modeloDeTestes';

/**
 * O que o quadro ao lado do exemplo de C# mostra, e como se confere.
 *
 * ── O programa de console ─────────────────────────────────────────────────
 * O terminal do `dotnet run`: os avisos do compilador primeiro, e então os
 * erros — e, com erro, nada mais, porque um programa que não compila não
 * roda linha nenhuma —, ou a saída do programa e a primeira linha da exceção
 * que ninguém tratou. A pilha embaixo dela fica de fora: ela traz o caminho
 * da pasta de quem rodou, e no quadro da lição seria ruído.
 *
 * `exemplosDeCsharp.test.ts` monta isto do simulador e do .NET de verdade, e
 * os dois têm de dar o texto que a lição mostra.
 *
 * ── O servidor ────────────────────────────────────────────────────────────
 * A troca com o cliente de testes, pela decisão do exemplo de servidor da
 * CC-BE001: o servidor não escreve a resposta no terminal, ele a manda pela
 * rede. O terminal do ASP.NET escreve cinco linhas de registro ao subir, e o
 * quadro guarda só a que importa, a da porta.
 */

export interface TerminalDoCsharp {
  avisos: string[];
  erros: string[];
  saida: string;
  /** A primeira linha da exceção que derrubou o programa. */
  excecao: string | null;
}

export function terminalDoExemplo(t: TerminalDoCsharp): string {
  const linhas = [...t.avisos];
  if (t.erros.length) linhas.push(...t.erros);
  else {
    const saida = t.saida.replace(/\n$/, '');
    if (saida) linhas.push(saida);
    if (t.excecao) linhas.push(t.excecao);
  }
  return ['$ dotnet run', ...linhas].join('\n');
}

/** O terminal do exemplo, rodado no simulador. */
export function terminalNoSimulador(codigo: string, entrada: string[] = []): TerminalDoCsharp {
  const r = executarProgramaCsharp({ 'Program.cs': codigo }, entrada);
  const compilou = r.problemas.length === 0;
  return {
    avisos: r.avisos,
    erros: compilou ? [] : (r.erro ?? '').split('\n').filter(Boolean),
    saida: r.saida,
    excecao: r.caiu ? (r.erro ?? '').split('\n')[0] : null,
  };
}

export interface TrocaDoExemplo {
  status: number;
  mensagem: string;
  corpo: string;
}

/** A transcrição do exemplo de servidor: o comando, a porta e cada troca. */
export function transcreverAspNet(pedidos: string[], respostas: (TrocaDoExemplo | null)[]): string {
  const partes = ['$ dotnet run\nNow listening on: http://localhost:5000'];
  let i = 0;
  for (const p of pedidos) {
    if (p === REINICIAR) { partes.push('^C\n$ dotnet run\nNow listening on: http://localhost:5000'); continue; }
    const r = respostas[i++];
    if (!r) { partes.push(`→ ${p}\n✕ sem resposta`); continue; }
    /* A página de erro do Development tem trinta linhas; a lição lê a primeira, que diz o que houve. */
    const corpo = r.status >= 500 ? r.corpo.split('\n')[0] : r.corpo;
    partes.push(`→ ${p}\n← ${r.status} ${r.mensagem}${corpo ? `\n${corpo}` : ''}`);
  }
  return partes.join('\n\n');
}

/**
 * O exemplo de servidor no simulador: os pedidos na ordem, com um Ctrl+C e
 * uma subida nova onde o roteiro diz `REINICIAR` — o banco é o mesmo arquivo
 * entre as duas.
 */
export function trocasNoSimulador(codigo: string, pedidos: string[], sqlite?: MotorSqlJs): (TrocaDoExemplo | null)[] {
  const bancos: Bancos = {};
  const subir = () => iniciarAspNet({ ...CONFIGURACAO_DO_MODELO, 'Program.cs': codigo }, { sqlite, bancos });
  let p = subir();
  const r: (TrocaDoExemplo | null)[] = [];
  for (const linha of pedidos) {
    if (linha === REINICIAR) { p.parar(); p = subir(); continue; }
    const x = p.pedir(pedidoDe(linha));
    r.push('falha' in x ? null : { status: x.status, mensagem: x.mensagem, corpo: corpoMostrado(x) });
  }
  p.parar();
  return r;
}

/* ── Os testes ────────────────────────────────────────────────────────────
   O exemplo de teste é o arquivo do projeto de testes, e a classe testada
   mora nele mesmo: um exemplo de dois arquivos pediria um quadro de dois.
   O quadro mostra o dotnet test sem o que muda de máquina para máquina — a
   versão da ferramenta, as pastas, a duração e a pilha —, e fica com o que
   a lição lê: qual teste falhou, a mensagem do Assert e a conta do fim. */

/** A pasta do exemplo: o projeto do clube, vazio, e o arquivo de testes da lição. */
export function pastaDoExemploDeTeste(codigo: string): Record<string, string> {
  return {
    ...USINGS_DO_MODELO_DE_TESTES,
    'Clube/Program.cs': 'Console.WriteLine("Cantina");\n',
    'Clube.Testes/CantinaTestes.cs': codigo,
  };
}

/**
 * O resumo do dotnet test, lido do terminal já normalizado (o do simulador
 * passado por `normalizarTeste`, e o do .NET de verdade como ele volta).
 */
export function resumoDoDotnetTest(terminal: string): string {
  const linhas = ['$ dotnet test'];
  let naMensagem = false;
  for (const l of terminal.split('\n')) {
    const erro = /([^/\\ ]+\.cs\(\d+,\d+\): error CS\d+: .*?)( \[[^\]]*\])?$/.exec(l.trim());
    if (erro) { if (!linhas.includes(erro[1])) linhas.push(erro[1]); continue; }
    if (/^ {2}Com falha /.test(l)) { linhas.push(l.trim().replace(/ \[[^\]]*\]$/, '')); continue; }
    if (/^ {2}Mensagem de erro:/.test(l)) { naMensagem = true; continue; }
    if (/^ {2}Rastreamento de pilha:/.test(l)) { naMensagem = false; continue; }
    if (naMensagem) { linhas.push(`  ${l.trim()}`); continue; }
    const fim = /^(Aprovado!|Com falha!)\s+– (.*?), Duração:/.exec(l);
    if (fim) linhas.push(`${fim[1]} – ${fim[2].replace(/\s+/g, ' ')}`);
  }
  return linhas.join('\n');
}

export function testesNoSimulador(codigo: string): string {
  return resumoDoDotnetTest(normalizarTeste(parteDoTeste(rodarTestes(pastaDoExemploDeTeste(codigo)).terminal), PASTA_DA_SOLUCAO));
}
