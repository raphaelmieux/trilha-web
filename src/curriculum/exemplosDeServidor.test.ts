import { describe, it, expect, beforeAll } from 'vitest';
import initSqlJs from 'sql.js';
import { TOPICOS_DE_NODE } from './node';
import { iniciarNode } from '../labs/nodeSimulado';
import { normalizar, normalizarSaida, rodarServidorDeVerdade } from '../labs/servidorDeVerdade';
import { pedidoDoExemplo, transcrever, type RespostaDoExemplo } from '../labs/exemploDeServidor';
import type { MotorSqlJs } from '../labs/sqliteNoNode';

/*
  Os exemplos de servidor da teoria da CC-BE001, rodando.

  É a trava de `exemplosDeJavascript.test.ts` com o que um servidor tem a
  mais: ele não termina, e o que importa não sai no terminal — sai pela
  rede. Cada exemplo sobe no simulado, recebe os pedidos que a lição
  declara, e a transcrição da troca tem de ser, caractere por caractere, a
  que a lição mostra. Depois sobe no Express de verdade, e as respostas e o
  terminal têm de bater com os do simulado — senão a lição mostra uma troca
  que o servidor do computador do clube não faria.
*/

let SQL: MotorSqlJs;
beforeAll(async () => { SQL = await initSqlJs(); });

const EXEMPLOS = TOPICOS_DE_NODE.filter(t => t.exemploComo === 'servidor');

async function noSimulado(codigo: string, pedidos: string[]) {
  const p = await iniciarNode({ 'servidor.js': codigo }, 'servidor.js', { modulos: { express: '5.1.0' }, sqlite: SQL });
  const respostas: RespostaDoExemplo[] = [];
  for (const x of pedidos) {
    const r = await p.pedir(pedidoDoExemplo(x));
    respostas.push('falha' in r ? { falha: r.falha } : r);
  }
  p.parar();
  const { saida, erro } = p.resultado();
  return { respostas, terminal: saida + (erro ?? '') };
}

describe('os exemplos de servidor da teoria', () => {
  it('existem, e cada um declara os pedidos e a troca', () => {
    expect(EXEMPLOS.length).toBeGreaterThanOrEqual(8);
    for (const t of EXEMPLOS) {
      expect(t.exemploPedidos?.length, t.id).toBeGreaterThan(0);
      expect(t.exemploSaida, t.id).toBeTruthy();
    }
  });

  it.each(EXEMPLOS.map(t => [t.id, t] as const))('%s: a troca é a que a lição mostra', async (_id, t) => {
    const { respostas, terminal } = await noSimulado(t.exemplo!, t.exemploPedidos!);
    expect(transcrever(terminal, t.exemploPedidos!, respostas)).toBe(t.exemploSaida);
  });

  it.each(EXEMPLOS.map(t => [t.id, t] as const))('%s: o Express de verdade responde o mesmo', async (_id, t) => {
    const simulado = await noSimulado(t.exemplo!, t.exemploPedidos!);
    const real = await rodarServidorDeVerdade({ 'servidor.js': t.exemplo! }, 'servidor.js', t.exemploPedidos!.map(pedidoDoExemplo));
    expect(real.respostas.map(normalizar)).toEqual(simulado.respostas.map(normalizar));
    expect(normalizarSaida(real.saida)).toEqual(normalizarSaida(simulado.terminal));
  }, 20000);
});
