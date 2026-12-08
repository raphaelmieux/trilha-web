/// <reference lib="webworker" />

/**
 * O servidor da CC-BE001 mora aqui enquanto estiver de pé.
 *
 * O worker do JavaScript da CC-FE003 roda um programa e acaba; este não
 * acaba: depois de `app.listen` o processo fica vivo, guardando as variáveis
 * do programa — a lista de membros na memória, o banco aberto —, e cada
 * pedido do cliente de testes chega como uma mensagem. É o que faz o
 * cadastro feito por um POST aparecer no GET seguinte, e sumir quando o
 * servidor é parado e subido de novo sem banco.
 *
 * Um laço sem fim dentro de uma rota trava este worker, e não a página: quem
 * o encerra é o prazo de `servidorRuntime.ts`, como o Ctrl+C encerraria.
 */

import { iniciarNode, type ProcessoNode, type Pasta } from './nodeSimulado';
import type { Bancos, MotorSqlJs } from './sqliteNoNode';
import type { PedidoHttp } from './servidorSimulado';

export type MensagemAoServidor =
  | { tipo: 'iniciar'; pasta: Pasta; principal: string; modulos: Record<string, string>; env: Record<string, string>; bancos: Bancos }
  | { tipo: 'pedir'; pedido: PedidoHttp }
  | { tipo: 'parar' };

let processo: ProcessoNode | null = null;
let motor: Promise<MotorSqlJs> | null = null;

/* O SQLite só é baixado quando o programa o pede: a primeira lição não tem
   banco nenhum, e não precisa esperar um megabyte de WebAssembly. */
function carregarSqlite(): Promise<MotorSqlJs> {
  motor ??= Promise.all([
    import('sql.js'),
    import('../../node_modules/sql.js/dist/sql-wasm.wasm?url'),
  ]).then(([m, w]) => m.default({ locateFile: () => w.default }));
  return motor;
}

const estado = () => {
  const r = processo!.resultado();
  return { saida: r.saida, erro: r.erro, semFim: r.semFim, pasta: r.pasta, bancos: r.bancos, portas: r.portas, rotas: r.rotas, vivo: processo!.vivo() };
};

self.onmessage = async (ev: MessageEvent<MensagemAoServidor>) => {
  const m = ev.data;
  if (m.tipo === 'iniciar') {
    const querBanco = Object.entries(m.pasta).some(([n, t]) => /\.(c|m)?js$/.test(n) && t.includes('node:sqlite'));
    const sqlite = querBanco ? await carregarSqlite() : undefined;
    processo = await iniciarNode(m.pasta, m.principal, {
      modulos: m.modulos, env: m.env, bancos: m.bancos, sqlite,
      ouvirRejeicoes: aoRejeitar => {
        const h = (e: PromiseRejectionEvent) => { e.preventDefault(); aoRejeitar(e.reason); };
        self.addEventListener('unhandledrejection', h);
        return () => self.removeEventListener('unhandledrejection', h);
      },
    });
    self.postMessage({ tipo: 'iniciado', ...estado() });
  } else if (m.tipo === 'pedir') {
    if (!processo) return;
    const resposta = await processo.pedir(m.pedido);
    self.postMessage({ tipo: 'resposta', resposta, ...estado() });
  } else if (m.tipo === 'parar') {
    if (!processo) return;
    processo.parar();
    self.postMessage({ tipo: 'parado', ...estado() });
  }
};
