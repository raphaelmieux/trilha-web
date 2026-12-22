import { digitar, novoTerminal } from './bashSimulado';
import { sistemaDoCaso } from './casosDeBash';
import type { Sistema } from './bashSistema';

/**
 * O que o quadro ao lado do exemplo de Bash mostra, e como se confere.
 *
 * É o terminal do laboratório da CC-IE001, com a cantina no lugar do clube: a
 * pasta é `~/cantina`, e cada linha do exemplo é um comando digitado ali, com
 * o que ele escreveu embaixo. Quando o tópico traz `exemploPedidos`, o exemplo
 * é um script — o `fechamento.sh` da cantina — e os pedidos são as linhas
 * digitadas para rodá-lo.
 *
 * O exemplo é a cantina, e não o clube, pela regra de toda vereda: os
 * laboratórios contam as fichas e os logs do clube, e uma teoria que fizesse a
 * mesma conta sobre os mesmos arquivos poria a resposta na lição.
 *
 * `exemplosDeBash.test.ts` monta o quadro do simulador e cobra o texto da
 * lição; e roda as mesmas linhas no bash 5.2.21 de verdade, numa sessão só,
 * para o `cd` e as variáveis valerem de uma linha para a seguinte.
 */

export const PASTA_DO_EXEMPLO_BASH = 'cantina';
export const SCRIPT_DO_EXEMPLO_BASH = 'fechamento.sh';

export const VENDAS_DA_CANTINA = `data,produto,quantidade,preco
2026-11-07,pastel,14,6
2026-11-07,suco,9,4
2026-11-07,pipoca,20,3
2026-11-14,pastel,11,6
2026-11-14,cachorro-quente,8,7
2026-11-14,suco,12,4
2026-11-21,pipoca,17,3
2026-11-21,pastel,16,6
2026-11-21,suco,7,4
`;

export const CARDAPIO_DA_CANTINA = `pastel de queijo
pastel de carne
cachorro-quente
pipoca doce
pipoca salgada
suco de caju
suco de uva
`;

export const CAIXA_DA_CANTINA = `2026-11-07 15:00 INFO caixa aberto
2026-11-07 16:40 ERRO troco errado
2026-11-14 15:02 INFO caixa aberto
2026-11-14 17:10 AVISO pouco troco
2026-11-21 15:00 INFO caixa aberto
2026-11-21 18:05 ERRO nota rasgada
`;

export const ESTOQUE_DA_CANTINA = `2026-11-07 14:00 INFO chegou o queijo
2026-11-14 14:30 ERRO faltou óleo
2026-11-21 14:15 INFO chegou o suco
2026-11-21 19:00 ERRO geladeira desligada
`;

export const FORNECEDORES_DA_CANTINA = `Padaria do Zé;(61) 3333-1020;ze@padaria.com.br
Mercado Bom Preço;61 3333 4050;compras@bompreco.com.br
Distribuidora Sol;6133337080;sol.distribuidora.com.br
Hortifruti Verde;(61)3333-9090;verde@hortifruti
`;

export const ARQUIVOS_DA_CANTINA: Record<string, string> = {
  'cantina/vendas.csv': VENDAS_DA_CANTINA,
  'cantina/cardapio.txt': CARDAPIO_DA_CANTINA,
  'cantina/logs/caixa.log': CAIXA_DA_CANTINA,
  'cantina/logs/estoque.log': ESTOQUE_DA_CANTINA,
  'cantina/fornecedores.txt': FORNECEDORES_DA_CANTINA,
};

export interface OpcoesDoExemploBash {
  /** O exemplo é o script `fechamento.sh`, e estes são os comandos digitados para rodá-lo. */
  pedidos?: string[];
}

/** As linhas digitadas: as do exemplo, ou os pedidos quando o exemplo é um script. */
export function linhasDoExemploBash(exemplo: string, op: OpcoesDoExemploBash = {}): string[] {
  return op.pedidos ?? exemplo.split('\n').filter(l => l.trim() !== '');
}

/** Os arquivos da cantina, mais o script quando o exemplo é um. Sem o x: dar a permissão é gesto da lição. */
export function arquivosDoExemploBash(exemplo: string, op: OpcoesDoExemploBash = {}): Record<string, string> {
  return op.pedidos ? { ...ARQUIVOS_DA_CANTINA, [`${PASTA_DO_EXEMPLO_BASH}/${SCRIPT_DO_EXEMPLO_BASH}`]: exemplo } : ARQUIVOS_DA_CANTINA;
}

export function computadorDoExemploBash(exemplo: string, op: OpcoesDoExemploBash = {}): Sistema {
  return sistemaDoCaso({ arquivos: arquivosDoExemploBash(exemplo, op) });
}

/** O terminal, linha por linha: o prompt com o comando, e o que ele escreveu na ordem em que saiu. */
export function terminalDoExemploBash(exemplo: string, op: OpcoesDoExemploBash = {}): string {
  const sh = novoTerminal(computadorDoExemploBash(exemplo, op), `/home/desbravador/${PASTA_DO_EXEMPLO_BASH}`);
  const partes: string[] = [];
  for (const linha of linhasDoExemploBash(exemplo, op)) {
    /* Para o quadro, a saída vai para um cano: o ls em colunas depende da largura da janela de quem lê. */
    const r = digitar(sh, linha, { terminal: false });
    partes.push(`$ ${linha}\n${r.trechos.map(t => t.texto).join('')}`);
  }
  return partes.join('').replace(/\n+$/, '');
}

/**
 * A mesma sessão como um script só, para o bash de verdade: cada linha
 * precedida do prompt que o quadro mostra, e o erro junto da saída, na ordem.
 */
export function sessaoDoExemploBash(exemplo: string, op: OpcoesDoExemploBash = {}): string {
  const aspas = (t: string) => `'${t.replace(/'/g, "'\\''")}'`;
  /* O printf do prompt mudaria o $?, e o exemplo do código de saída o lê: ele é guardado antes e devolvido depois. */
  const corpo = linhasDoExemploBash(exemplo, op)
    .map(l => `__s=$?; printf '%s\\n' ${aspas(`$ ${l}`)}; (exit $__s)\n${l}`).join('\n');
  return `exec 2>&1\ncd ${PASTA_DO_EXEMPLO_BASH}\n${corpo}\n`;
}
