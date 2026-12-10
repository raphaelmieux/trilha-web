import { describe, it, expect, beforeAll } from 'vitest';
import initSqlJs from 'sql.js';
import { TOPICOS_DE_CSHARP } from './csharp';
import {
  terminalDoExemplo, terminalNoSimulador, transcreverAspNet, trocasNoSimulador, testesNoSimulador,
  pastaDoExemploDeTeste, resumoDoDotnetTest,
} from '../labs/exemploDeCsharp';
import { servir } from '../labs/metasDaCcBe002';
import { ehResposta } from '../labs/clienteHttp';
import { dotnetDisponivel, rodarNoDotnet } from '../labs/csharpDeVerdade';
import { normalizarCorpo, rodarNoAspNet } from '../labs/aspnetDeVerdade';
import { rodarTestesDeVerdade } from '../labs/xunitDeVerdade';
import type { MotorSqlJs } from '../labs/sqliteNoNode';

/*
  Os exemplos da teoria da CC-BE002, rodando — no simulador sempre, e no
  .NET de verdade no CI.

  É a trava dos exemplos de Swift e de servidor, pelo motivo escrito lá:
  escrever de cabeça o que um programa escreve erra por pouco e com
  frequência, e quem compara o próprio programa com um exemplo errado
  conclui que o dele é que está errado. No C# os enganos mais prováveis são a
  coluna do erro do compilador, o aviso de nulo que aparece antes da saída, e
  o nome das propriedades que o JSON escreve em minúscula.

  São três quadros: o terminal do dotnet run, a troca com o cliente de
  testes, e o resumo do dotnet test.
*/

let SQL: MotorSqlJs;
beforeAll(async () => { SQL = (await initSqlJs()) as unknown as MotorSqlJs; });

const deConsole = TOPICOS_DE_CSHARP.filter(t => t.exemploComo === 'csharp');
const deServidor = TOPICOS_DE_CSHARP.filter(t => t.exemploComo === 'aspnet');
const deTeste = TOPICOS_DE_CSHARP.filter(t => t.exemploComo === 'xunit');

describe('os exemplos de C# da teoria', () => {
  it('existem — a lista vazia aprovaria tudo sem conferir nada', () => {
    expect(deConsole.length).toBeGreaterThanOrEqual(12);
    expect(deServidor.length).toBeGreaterThanOrEqual(8);
    expect(deTeste.length).toBeGreaterThanOrEqual(3);
    expect(deConsole.length + deServidor.length + deTeste.length).toBe(TOPICOS_DE_CSHARP.length);
  });

  it.each(deConsole.map(t => [t.id, t] as const))('%s: o terminal é o que a lição mostra', (_, t) => {
    expect(terminalDoExemplo(terminalNoSimulador(t.exemplo!, t.exemploEntrada))).toBe(t.exemploSaida);
  });

  it.each(deServidor.map(t => [t.id, t] as const))('%s: a troca é a que a lição mostra', (_, t) => {
    expect(t.exemploPedidos?.length).toBeGreaterThan(0);
    expect(transcreverAspNet(t.exemploPedidos!, trocasNoSimulador(t.exemplo!, t.exemploPedidos!, SQL))).toBe(t.exemploSaida);
  });

  it.each(deTeste.map(t => [t.id, t] as const))('%s: o dotnet test é o que a lição mostra', (_, t) => {
    expect(testesNoSimulador(t.exemplo!)).toBe(t.exemploSaida);
  });

  /* O exemplo de compilação existe para mostrar que nada rodou: se a saída aparecer, a lição mente. */
  it('o exemplo de compilação não escreve a linha de antes do erro', () => {
    const t = deConsole.find(x => x.id === 'compilacao')!;
    expect(t.exemploSaida).not.toContain('Antes do erro');
    expect(t.exemploSaida).toMatch(/error CS/);
  });

  it.skipIf(!dotnetDisponivel())('o .NET de verdade escreve o mesmo terminal', () => {
    const reais = rodarNoDotnet(deConsole.map(t => ({ arquivos: { 'Program.cs': t.exemplo! }, entrada: t.exemploEntrada ?? [] })));
    const diferentes = deConsole.flatMap((t, i) => {
      const real = terminalDoExemplo({ avisos: reais[i].avisos, erros: reais[i].erros, saida: reais[i].saida, excecao: reais[i].excecao });
      return real === t.exemploSaida ? [] : [`${t.id}\n  real: ${JSON.stringify(real)}\n  lição: ${JSON.stringify(t.exemploSaida)}`];
    });
    expect(diferentes, diferentes.join('\n')).toEqual([]);
  }, 1_200_000);

  it.skipIf(!dotnetDisponivel())('o ASP.NET de verdade responde o mesmo', async () => {
    const reais = await rodarNoAspNet(deServidor.map(t => ({ arquivos: { 'Program.cs': t.exemplo! }, pedidos: t.exemploPedidos! })));
    const diferentes = deServidor.flatMap((t, i) => {
      const s = servir({ 'Program.cs': t.exemplo! }, t.exemploPedidos!, SQL)
        .map(r => (r && ehResposta(r) ? { status: r.status, corpo: normalizarCorpo(r.corpo) } : null));
      const real = reais[i].respostas.map(r => ({ status: r.status, corpo: r.corpo }));
      return JSON.stringify(real) === JSON.stringify(s) && !reais[i].erros.length
        ? [] : [`${t.id}\n  real: ${JSON.stringify(real)} ${reais[i].erros.join(' ')}\n  simulador: ${JSON.stringify(s)}`];
    });
    expect(diferentes, diferentes.join('\n')).toEqual([]);
  }, 1_200_000);

  it.skipIf(!dotnetDisponivel())('o xUnit de verdade dá o mesmo resumo', async () => {
    const reais = await rodarTestesDeVerdade(deTeste.map(t => ({ arquivos: pastaDoExemploDeTeste(t.exemplo!) })));
    const diferentes = deTeste.flatMap((t, i) => {
      const real = resumoDoDotnetTest(reais[i].terminal);
      return real === t.exemploSaida && !reais[i].erros.length ? [] : [`${t.id}\n  real: ${JSON.stringify(real)} ${reais[i].erros.join(' ')}\n  lição: ${JSON.stringify(t.exemploSaida)}`];
    });
    expect(diferentes, diferentes.join('\n')).toEqual([]);
  }, 1_200_000);
});
