import type { PedidoHttp, RespostaHttp } from './servidorSimulado';

/**
 * O exemplo de servidor da teoria da CC-BE001: o código, e o que o cliente
 * de testes recebe quando se pede a ele.
 *
 * Um servidor não escreve a resposta no terminal: o terminal só mostra que
 * ele subiu, e o que importa sai pela rede. Por isso o quadro do lado não é
 * o terminal do JavaScript. É a troca, pedido por pedido: o que foi pedido
 * e o código e o corpo que voltaram, como o cliente de testes do
 * laboratório os recebe. `exemplosDeServidor.test.ts` sobe cada exemplo no simulado e no
 * Express de verdade, e a transcrição tem de bater com a da lição.
 *
 * O pedido se escreve numa linha: o método, o caminho e, quando houver, o
 * corpo em JSON depois de um espaço — `POST /lanches {"nome":"Pipoca"}`.
 */

export function pedidoDoExemplo(linha: string): PedidoHttp {
  const m = /^([A-Z]+) (\S+)(?: (.+))?$/.exec(linha.trim());
  if (!m) throw new Error(`Pedido de exemplo ilegível: ${linha}`);
  const [, metodo, caminho, corpo = ''] = m;
  const cabecalhos: [string, string][] = [['accept', '*/*']];
  if (corpo) cabecalhos.push(['content-type', 'application/json'], ['content-length', String(new TextEncoder().encode(corpo).length)]);
  return { metodo, caminho, porta: 3000, cabecalhos, corpo };
}

const tipoDe = (r: RespostaHttp) => r.cabecalhos.find(([k]) => k.toLowerCase() === 'content-type')?.[1] ?? '';

/*
  O JSON arrumado para caber no quadro da lição: um objeto raso numa linha
  só, e a lista com um item por linha. O recuo de dois espaços de sempre
  poria cada campo numa linha, e uma lista de dois lanches ocuparia a altura
  da tela inteira.
*/
const LINHA = 64;
function emLinha(v: unknown): string | null {
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  const partes = Array.isArray(v)
    ? v.map(emLinha)
    : Object.entries(v).map(([k, x]) => { const t = emLinha(x); return t === null ? null : `${JSON.stringify(k)}: ${t}`; });
  if (partes.some(p => p === null)) return null;
  const t = Array.isArray(v) ? `[${partes.join(', ')}]` : partes.length ? `{ ${partes.join(', ')} }` : '{}';
  return t.length <= LINHA ? t : null;
}
export function jsonMostrado(v: unknown, recuo = ''): string {
  const t = emLinha(v);
  if (t !== null) return t;
  const dentro = `${recuo}  `;
  if (Array.isArray(v)) return `[\n${v.map(x => dentro + jsonMostrado(x, dentro)).join(',\n')}\n${recuo}]`;
  const o = v as Record<string, unknown>;
  return `{\n${Object.entries(o).map(([k, x]) => `${dentro}${JSON.stringify(k)}: ${jsonMostrado(x, dentro)}`).join(',\n')}\n${recuo}}`;
}

/** O corpo como a lição o mostra: o JSON arrumado, o resto como veio. */
export function corpoMostrado(r: RespostaHttp): string {
  if (r.corpo === '') return '';
  if (/json/.test(tipoDe(r))) {
    try { return jsonMostrado(JSON.parse(r.corpo)); } catch { /* mostra como veio */ }
  }
  return r.corpo.replace(/\n+$/, '');
}

export type RespostaDoExemplo = RespostaHttp | { falha: string };

/**
 * A transcrição inteira: o comando, o que o terminal escreveu ao subir, e
 * cada troca. As linhas do terminal vêm aparadas no fim, e as trocas
 * separadas por uma linha em branco.
 */
export function transcrever(terminal: string, pedidos: string[], respostas: RespostaDoExemplo[]): string {
  const partes = [`$ node servidor.js\n${terminal.replace(/\n+$/, '')}`.replace(/\n$/, '')];
  pedidos.forEach((p, i) => {
    const r = respostas[i];
    if (!r || 'falha' in r) { partes.push(`→ ${p}\n✕ sem resposta`); return; }
    const corpo = corpoMostrado(r);
    partes.push(`→ ${p}\n← ${r.status} ${r.mensagem}${corpo ? `\n${corpo}` : ''}`);
  });
  return partes.join('\n\n');
}
