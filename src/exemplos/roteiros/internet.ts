import type { Acao, Roteiro } from '../roteiros';

/*
 * AP034 Internet, no webmail do laboratório de correio, com a caixa do Davi,
 * dos Sentinelas do Cerrado — e não a do exercício. O motivo está em
 * `caixaDosSentinelas.ts`.
 *
 * A trilha usa o mesmo roteiro das veredas: `vereda` aqui é o código da
 * trilha, que é também a pasta das imagens, e `topico` é o id do marcador
 * escrito no texto da lição (`<div data-telas="...">`).
 */

const T = 'AP034';

const mensagem = (assunto: string) => `.co-linha:has-text("${assunto}")`;
const FICHA = mensagem('Ficha de inscrição');
const VIDEOMAX = mensagem('assinatura foi suspensa');
const BOLETO = mensagem('Boleto em atraso');
/* O nome e o endereço, num círculo só: é a dupla que se compara. */
const QUEM = ['.co-quem strong', '.co-quem .co-endereco'];
const CARTAO = '.co-cartao-anexo';
const VOLTAR = '.co-barra [aria-label="Voltar"]';
const CONTADOR = '.co-pasta-numero';

const r = (topico: string, acoes: Acao[]): Roteiro =>
  ({ vereda: T, topico, cena: 'sentinelas-correio', largura: 1280, altura: 800, acoes });

export const ROTEIROS_DA_INTERNET: Roteiro[] = [
  /* ── Download e upload ── */
  r('anexo', [
    { foto: true, destaque: ['.co-chip-anexo >> nth=0', '.co-chip-anexo >> nth=1'] },
    { clicar: FICHA },
    { foto: true, destaque: [CARTAO] },
  ]),
  /* ── E-mail ── */
  r('email', [
    { clicar: FICHA },
    { foto: true, destaque: [QUEM] },
    { clicar: '.co-para' },
    { foto: true, destaque: ['.co-detalhes'] },
  ]),
  /* ── Webmail ── */
  r('webmail', [
    { foto: true, destaque: [FICHA, CONTADOR] },
    { clicar: FICHA },
    { clicar: VOLTAR },
    { foto: true, destaque: [FICHA, CONTADOR] },
  ]),
  /* ── Ameaças ── */
  r('ameacas-por-email', [
    { clicar: VIDEOMAX },
    { apontar: '.co-link' },
    { foto: true, destaque: ['.co-link', '.co-destino', QUEM] },
    { clicar: VOLTAR },
    { clicar: BOLETO },
    { foto: true, destaque: [CARTAO, QUEM] },
  ]),
];
