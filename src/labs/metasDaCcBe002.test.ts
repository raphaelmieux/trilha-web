import { describe, it, expect, beforeAll } from 'vitest';
import initSqlJs from 'sql.js';
import { LICOES_DA_CC_BE002, servir, pedidoDe, type ContextoDoDotnet, type LicaoDaCcBe002 } from './metasDaCcBe002';
import { REFERENCIAS_DA_CC_BE002 } from './referenciasDaCcBe002';
import { interpretarDotnet, fontesDoDotnet, type ExecucaoDoDotnet } from './terminalDoDotnet';
import type { PedidoDoCliente } from './clienteHttp';
import type { PastaCs } from './csharpSimulado';
import type { MotorSqlJs } from './sqliteNoNode';

/*
  As lições de fazer da CC-BE002, conferidas sem tela: cada modelo abre sem
  nenhuma tarefa feita, cada referência fecha todas, e o caminho errado que
  cada lição existe para mostrar não fecha a tarefa dele.
*/

let sqlite: MotorSqlJs;
beforeAll(async () => { sqlite = (await initSqlJs()) as unknown as MotorSqlJs; });

const LICOES = Object.keys(LICOES_DA_CC_BE002) as LicaoDaCcBe002[];
const comReferencia = (l: LicaoDaCcBe002, mais: PastaCs = {}): PastaCs => ({ ...LICOES_DA_CC_BE002[l].arquivos, ...REFERENCIAS_DA_CC_BE002[l], ...mais });

/** O que a pessoa faria no terminal: os comandos, com a entrada da lição. */
function noTerminal(arquivos: PastaCs, l: LicaoDaCcBe002, comandos: string[], entrada?: string): ExecucaoDoDotnet[] {
  const d = LICOES_DA_CC_BE002[l];
  return comandos.flatMap(c => {
    const a = interpretarDotnet(c, { arquivos, modo: d.modo, entrada: (entrada ?? d.entrada ?? '').split('\n') });
    return a.tipo === 'saida' && a.execucao ? [a.execucao] : [];
  });
}

/** O que a pessoa faria no cliente: os pedidos ao servidor de agora, e um reinício no meio. */
function noCliente(arquivos: PastaCs, roteiro: string[]): PedidoDoCliente[] {
  const fontes = fontesDoDotnet(arquivos);
  const r = servir(arquivos, roteiro, sqlite);
  let subida = 1;
  let i = 0;
  const pedidos: PedidoDoCliente[] = [];
  for (const linha of roteiro) {
    if (linha === 'REINICIAR') { subida += 1; continue; }
    const resposta = r[i++];
    if (resposta) pedidos.push({ pedido: pedidoDe(linha), resposta, execucao: subida, fontes });
  }
  return pedidos;
}

const contexto = (arquivos: PastaCs, mais: Partial<ContextoDoDotnet> = {}): ContextoDoDotnet => ({ arquivos, execucoes: [], cliente: [], sqlite, ...mais });
const feitas = (l: LicaoDaCcBe002, ctx: ContextoDoDotnet) => LICOES_DA_CC_BE002[l].metas.filter(m => m.feita(ctx)).map(m => m.id);
const meta = (l: LicaoDaCcBe002, id: string) => LICOES_DA_CC_BE002[l].metas.find(m => m.id === id)!;

describe('as lições da CC-BE002', () => {
  it('são as oito do previsto', () => {
    expect(LICOES).toHaveLength(8);
  });

  it.each(LICOES)('%s abre sem nenhuma tarefa feita', l => {
    expect(feitas(l, contexto(LICOES_DA_CC_BE002[l].arquivos))).toEqual([]);
  });

  /* Rodar o modelo só fecha a tarefa de ver o erro — que é o que se ganha rodando o programa quebrado. */
  it.each(LICOES)('%s: rodar o modelo não fecha nada além de ver o erro', l => {
    const d = LICOES_DA_CC_BE002[l];
    const ctx = contexto(d.arquivos, { execucoes: noTerminal(d.arquivos, l, ['dotnet build', 'dotnet run', 'dotnet test']) });
    expect(feitas(l, ctx).filter(id => !['viu-recusar', 'viu-cair'].includes(id))).toEqual([]);
  });

  it.each(LICOES)('%s: toda tarefa tem passo a passo', l => {
    for (const m of LICOES_DA_CC_BE002[l].metas) expect(m.passos.length, m.id).toBeGreaterThan(0);
  });

  it.each(LICOES)('%s: o modelo só deixa escrever o que a lição pede', l => {
    const d = LICOES_DA_CC_BE002[l];
    for (const e of d.editaveis) expect(d.arquivos[e], e).toBeDefined();
    for (const r of Object.keys(REFERENCIAS_DA_CC_BE002[l])) expect(d.editaveis, r).toContain(r);
    expect(d.arquivos[d.abre]).toBeDefined();
  });
});

describe('cada referência fecha a lição dela', () => {
  it('compilar: com o programa quebrado rodado antes, e o consertado depois', () => {
    const antes = LICOES_DA_CC_BE002.compilar.arquivos;
    const depois = comReferencia('compilar');
    const execucoes = [...noTerminal(antes, 'compilar', ['dotnet run']), ...noTerminal(depois, 'compilar', ['dotnet run'])];
    expect(feitas('compilar', contexto(depois, { execucoes }))).toEqual(LICOES_DA_CC_BE002.compilar.metas.map(m => m.id));
  });

  it.each(['classes', 'heranca', 'injecao'] as const)('%s', l => {
    expect(feitas(l, contexto(comReferencia(l)))).toEqual(LICOES_DA_CC_BE002[l].metas.map(m => m.id));
  });

  it('excecoes: com uma palavra na entrada antes de consertar', () => {
    const execucoes = noTerminal(LICOES_DA_CC_BE002.excecoes.arquivos, 'excecoes', ['dotnet run'], 'cem');
    expect(feitas('excecoes', contexto(comReferencia('excecoes'), { execucoes }))).toEqual(LICOES_DA_CC_BE002.excecoes.metas.map(m => m.id));
  });

  it('api: com as quatro operações mandadas pelo cliente', () => {
    const a = comReferencia('api');
    const cliente = noCliente(a, ['POST /membros {"nome":"Caio","unidade":"Tucano"}', 'PUT /membros/1 {"nome":"Ana Clara","unidade":"Águia"}', 'DELETE /membros/2']);
    expect(feitas('api', contexto(a, { cliente }))).toEqual(LICOES_DA_CC_BE002.api.metas.map(m => m.id));
  });

  it('banco: com o dado visto voltar depois de subir de novo', () => {
    const a = comReferencia('banco');
    const cliente = noCliente(a, ['POST /membros {"nome":"Gil","unidade":"Águia"}', 'REINICIAR', 'GET /membros']);
    expect(feitas('banco', contexto(a, { cliente }))).toEqual(LICOES_DA_CC_BE002.banco.metas.map(m => m.id));
  });

  it('testes: com o dotnet test rodado no terminal', () => {
    const a = comReferencia('testes');
    const execucoes = noTerminal(a, 'testes', ['dotnet test']);
    expect(feitas('testes', contexto(a, { execucoes }))).toEqual(LICOES_DA_CC_BE002.testes.metas.map(m => m.id));
  });
});

describe('o caminho errado de cada lição não fecha a tarefa', () => {
  it('a idade escrita à mão acerta a Ana e erra a variante', () => {
    const a = { 'Program.cs': 'Console.Write("Nome: ");\nConsole.ReadLine();\nConsole.Write("Idade: ");\nConsole.ReadLine();\nConsole.WriteLine("Ana vai fazer 13 anos.");\n' };
    expect(meta('compilar', 'compila').feita(contexto(a))).toBe(true);
    expect(meta('compilar', 'proxima-idade').feita(contexto(a))).toBe(false);
  });

  it('rodar o programa quebrado não conta como rodar o consertado', () => {
    const quebrado = LICOES_DA_CC_BE002.compilar.arquivos;
    const certo = comReferencia('compilar');
    expect(meta('compilar', 'rodou').feita(contexto(certo, { execucoes: noTerminal(quebrado, 'compilar', ['dotnet run']) }))).toBe(false);
  });

  it('o aviso de nulo é outra tarefa: compilar com aviso não a fecha', () => {
    const a = { 'Program.cs': 'Console.Write("Nome: ");\nstring nome = Console.ReadLine();\nConsole.Write("Idade: ");\nint idade = int.Parse(Console.ReadLine()!);\nConsole.WriteLine($"{nome} vai fazer {idade + 1} anos.");\n' };
    expect(meta('compilar', 'compila').feita(contexto(a))).toBe(true);
    expect(meta('compilar', 'sem-avisos').feita(contexto(a))).toBe(false);
  });

  it('o Apresentar com o nome escrito à mão erra o outro programa', () => {
    const a = comReferencia('classes', {
      'Membro.cs': REFERENCIAS_DA_CC_BE002.classes['Membro.cs'].replace('$"{Nome}, {Idade} anos, unidade {Unidade}"', 'Nome == "Ana" ? "Ana, 12 anos, unidade Águia" : "Beto, 13 anos, unidade Falcão"'),
    });
    expect(meta('classes', 'apresentar').feita(contexto(a))).toBe(false);
  });

  it('a idade com set público não fecha a tarefa da idade guardada', () => {
    const a = comReferencia('classes', { 'Membro.cs': REFERENCIAS_DA_CC_BE002.classes['Membro.cs'].replace('public int Idade { get; private set; }', 'public int Idade { get; set; }') });
    expect(meta('classes', 'idade-guardada').feita(contexto(a))).toBe(false);
    expect(meta('classes', 'aniversario').feita(contexto(a))).toBe(true);
  });

  it('o Sacar que não lança deixa o saldo negativo e não fecha a recusa', () => {
    const a = comReferencia('excecoes', { 'Caixa.cs': REFERENCIAS_DA_CC_BE002.excecoes['Caixa.cs'].replace(/if \(valor > Saldo\) throw[^;]+;\n\s*/, '') });
    expect(meta('excecoes', 'sacar-recusa').feita(contexto(a))).toBe(false);
  });

  it('o repositório registrado como Scoped perde o criado no pedido seguinte', () => {
    const a = comReferencia('injecao', { 'Program.cs': REFERENCIAS_DA_CC_BE002.injecao['Program.cs'].replace('AddSingleton', 'AddScoped') });
    expect(meta('injecao', 'registrado').feita(contexto(a))).toBe(true);
    expect(meta('injecao', 'guarda').feita(contexto(a))).toBe(false);
  });

  it('sem o SaveChanges, o banco não guarda nada', () => {
    const a = comReferencia('banco', { 'Program.cs': REFERENCIAS_DA_CC_BE002.banco['Program.cs'].replace('    db.SaveChanges();\n', '') });
    expect(meta('banco', 'contexto').feita(contexto(a))).toBe(true);
    expect(meta('banco', 'guarda').feita(contexto(a))).toBe(false);
    expect(meta('banco', 'sobrevive').feita(contexto(a))).toBe(false);
  });

  it('sem o EnsureCreated, a tabela não existe', () => {
    const a = comReferencia('banco', { 'Program.cs': REFERENCIAS_DA_CC_BE002.banco['Program.cs'].replace(/using \(var escopo[\s\S]*?\n\}\n/, '') });
    expect(meta('banco', 'tabela').feita(contexto(a))).toBe(false);
  });

  it('a lista na memória responde o roteiro do banco e não fecha nenhuma tarefa de banco', () => {
    const a = comReferencia('banco', { 'Program.cs': REFERENCIAS_DA_CC_BE002.api['Program.cs'] });
    expect(feitas('banco', contexto(a))).toEqual([]);
  });

  it('a calculadora sem public não aparece para os testes', () => {
    const a = comReferencia('testes', { 'Clube/CalculadoraDeTaxa.cs': REFERENCIAS_DA_CC_BE002.testes['Clube/CalculadoraDeTaxa.cs'].replace('public class', 'class') });
    expect(meta('testes', 'enxerga').feita(contexto(a))).toBe(false);
  });

  it('testes que não conferem nada passam, e não pegam defeito nenhum', () => {
    const fracos = `using Clube;

namespace Clube.Testes;

public class CalculadoraDeTaxaTestes
{
    private readonly CalculadoraDeTaxa _calc = new();

    [Fact] public void Um() => Assert.True(true);
    [Fact] public void Dois() => Assert.NotNull(_calc);
    [Fact] public void Tres() => Assert.Throws<ArgumentOutOfRangeException>(() => _calc.Taxa(-1));
}
`;
    const a = comReferencia('testes', { 'Clube.Testes/CalculadoraDeTaxaTestes.cs': fracos });
    expect(meta('testes', 'tres').feita(contexto(a))).toBe(true);
    expect(meta('testes', 'pega-defeito').feita(contexto(a))).toBe(false);
  });
});
