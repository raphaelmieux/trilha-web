import { describe, it, expect, beforeAll } from 'vitest';
import initSqlJs from 'sql.js';
import { TOPICOS_DE_JAVA } from './java';
import { terminalNoSimulador, terminalDoJdk, mavenNoSimulador, projetoDoExemplo, transcreverMaven } from '../labs/exemploDeJava';
import { javaDisponivel, rodarNoJdk, semQuadrosDoJdk } from '../labs/javaDeVerdade';
import { mavenDisponivel, rodarNoMaven } from '../labs/mavenDeVerdade';
import type { MotorSqlJs } from '../labs/sqliteNoNode';

/*
  Os exemplos da teoria da CC-BE003, rodando — no simulador sempre, e no JDK
  e no Maven de verdade no CI.

  É a trava dos exemplos de C# e de Swift, pelo motivo escrito lá: escrever
  de cabeça o que um programa escreve erra por pouco e com frequência, e quem
  compara o próprio programa com um exemplo errado conclui que o dele é que
  está errado. No Java os enganos mais prováveis são o lugar do acento
  circunflexo embaixo do erro, o rastro da exceção, e a mensagem do lançador,
  que num computador em pt-BR sai em português.
*/

let SQL: MotorSqlJs;
beforeAll(async () => { SQL = (await initSqlJs()) as unknown as MotorSqlJs; });

const deConsole = TOPICOS_DE_JAVA.filter(t => t.exemploComo === 'java');
const deMaven = TOPICOS_DE_JAVA.filter(t => t.exemploComo === 'maven');
const comandos = (linha: string) => linha.split(' ');

describe('os exemplos de Java da teoria', () => {
  it('existem — a lista vazia aprovaria tudo sem conferir nada', () => {
    expect(deConsole.length).toBeGreaterThanOrEqual(14);
    expect(deMaven.length).toBeGreaterThanOrEqual(5);
    const semExemplo = TOPICOS_DE_JAVA.filter(t => !t.exemplo);
    expect(deConsole.length + deMaven.length + semExemplo.length).toBe(TOPICOS_DE_JAVA.length);
    for (const t of deMaven) {
      expect(t.exemploArquivo, t.id).toBeDefined();
      expect(t.exemploPedidos?.length, t.id).toBeGreaterThan(0);
    }
  });

  it.each(deConsole.map(t => [t.id, t] as const))('%s: o terminal é o que a lição mostra', (_, t) => {
    expect(terminalNoSimulador(t.exemplo!, t.exemploEntrada)).toBe(t.exemploSaida);
  });

  it.each(deMaven.map(t => [t.id, t] as const))('%s: o Maven escreve o que a lição mostra', (_, t) => {
    const textos = mavenNoSimulador(projetoDoExemplo(t.exemplo!, t.exemploArquivo as 'pom.xml' | 'App.java'), t.exemploPedidos!, SQL);
    expect(transcreverMaven(t.exemploPedidos!, textos)).toBe(t.exemploSaida);
  });

  /* O exemplo de compilação existe para mostrar que nada rodou: se a saída aparecer, a lição mente. */
  it('o exemplo de compilação não roda a linha de antes do erro', () => {
    const t = deConsole.find(x => x.id === 'compilacao')!;
    expect(t.exemploSaida).not.toContain('Antes do erro');
    expect(t.exemploSaida).not.toContain('$ java Main');
    expect(t.exemploSaida).toMatch(/error: incompatible types/);
  });

  /* A lição de persistência promete que a segunda execução vê a primeira. */
  it('o exemplo do banco mostra os dados da execução anterior', () => {
    const t = deMaven.find(x => x.id === 'jdbc')!;
    expect(t.exemploSaida).toContain('Vendas: 1,');
    expect(t.exemploSaida).toContain('Vendas: 2,');
  });

  it.skipIf(!javaDisponivel())('o JDK de verdade escreve o mesmo terminal', () => {
    const reais = rodarNoJdk(deConsole.map(t => ({ arquivos: { 'Main.java': t.exemplo! }, entrada: t.exemploEntrada ?? [] })));
    const diferentes = deConsole.flatMap((t, i) => {
      const real = terminalDoJdk(reais[i], semQuadrosDoJdk);
      return real === t.exemploSaida ? [] : [`${t.id}\n  real: ${JSON.stringify(real)}\n  lição: ${JSON.stringify(t.exemploSaida)}`];
    });
    expect(diferentes, diferentes.join('\n')).toEqual([]);
  }, 600_000);

  it.skipIf(!javaDisponivel() || !mavenDisponivel())('o Maven de verdade escreve o mesmo terminal', async () => {
    const diferentes: string[] = [];
    for (const t of deMaven) {
      const arquivos = projetoDoExemplo(t.exemplo!, t.exemploArquivo as 'pom.xml' | 'App.java');
      const reais = await rodarNoMaven(t.exemploPedidos!.map((linha, i) => ({ ...(i === 0 ? { arquivos } : {}), comando: comandos(linha) })));
      const real = transcreverMaven(t.exemploPedidos!, reais.map(r => r.texto));
      if (real !== t.exemploSaida) diferentes.push(`${t.id}\n  real: ${JSON.stringify(real)}\n  lição: ${JSON.stringify(t.exemploSaida)}`);
    }
    expect(diferentes, diferentes.join('\n')).toEqual([]);
  }, 900_000);
});
