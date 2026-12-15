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
import type { Bancos } from './sqliteNoNode';
import { carregarSqlite } from './sqliteNoNavegador';
import type { PedidoHttp } from './servidorSimulado';
import type { ModoDaRede } from './redeExterna';
import { executarTestesNode } from './rodarTestesNoNode';

export type MensagemAoServidor =
  | { tipo: 'iniciar'; pasta: Pasta; principal: string; modulos: Record<string, string>; env: Record<string, string>; bancos: Bancos; rede?: ModoDaRede }
  | { tipo: 'testar'; pasta: Pasta; modulos: Record<string, string>; env: Record<string, string>; bancos: Bancos }
  | { tipo: 'pedir'; pedido: PedidoHttp }
  | { tipo: 'parar' };

let processo: ProcessoNode | null = null;
const estado = () => {
  const r = processo!.resultado();
  return { saida: r.saida, erro: r.erro, semFim: r.semFim, pasta: r.pasta, bancos: r.bancos, portas: r.portas, rotas: r.rotas, vivo: processo!.vivo() };
};

const ouvirRejeicoes = (aoRejeitar: (motivo: unknown) => void) => {
  const h = (e: PromiseRejectionEvent) => { e.preventDefault(); aoRejeitar(e.reason); };
  self.addEventListener('unhandledrejection', h);
  return () => self.removeEventListener('unhandledrejection', h);
};

const querBanco = (pasta: Pasta) => Object.entries(pasta).some(([n, t]) => /\.(c|m)?js$/.test(n) && t.includes('node:sqlite'));

self.onmessage = async (ev: MessageEvent<MensagemAoServidor>) => {
  const m = ev.data;
  if (m.tipo === 'iniciar') {
    const sqlite = querBanco(m.pasta) ? await carregarSqlite() : undefined;
    processo = await iniciarNode(m.pasta, m.principal, { modulos: m.modulos, env: m.env, bancos: m.bancos, sqlite, rede: m.rede, ouvirRejeicoes });
    self.postMessage({ tipo: 'iniciado', ...estado() });
  } else if (m.tipo === 'testar') {
    /* O node --test: um worker por rodada, que acaba junto com ela. */
    const sqlite = querBanco(m.pasta) ? await carregarSqlite() : undefined;
    const resultado = await executarTestesNode(m.pasta, { modulos: m.modulos, env: m.env, bancos: m.bancos, sqlite, ouvirRejeicoes });
    self.postMessage({ tipo: 'testado', resultado });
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
