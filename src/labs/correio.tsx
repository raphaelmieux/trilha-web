import { useEffect, useRef, useState } from 'react';
import {
  TECLAS_DO_CORREIO, andarNaLista, type AvisoComDesfazer,
} from './comportamentoDoCorreio';
import type React from 'react';
import {
  Mail, Pencil, Inbox, Reply, Forward, Archive, Paperclip, Link2,
  Settings, Search, Star, ArrowLeft, X, ChevronDown, ChevronLeft, ChevronRight,
  RotateCw, EllipsisVertical, Trash2, OctagonAlert, MailOpen, FolderInput,
  Minus, Maximize2, Minimize2, Keyboard, FileText, FileImage, FileArchive, File as Arquivo,
  Download,
} from 'lucide-react';
import { CAMADA_DO_MENU, CAMADA_DO_VEU_DO_MENU } from './camadas';
import {
  CRITERIOS_DE_SELECAO, avatarDe, dataNaLista, dataPorExtenso, resumoDosDestinatarios,
  type CriterioDeSelecao,
} from './caixaDoCorreio';

/*
 * A janela do correio de navegador, em peças.
 *
 * ── Uma janela para os quatro correios ───────────────────────────────────
 * A plataforma tem quatro laboratórios de correio: o da AP034, que ensina a
 * receber; o da AP044, que ensina a enviar; o da CC-ES005, que analisa golpes;
 * e o da CC-ES007, que organiza a correspondência do clube. Os três últimos
 * nasceram desta janela, e o primeiro era um cartão da plataforma. Os quatro
 * vestem esta, pela razão de `word.tsx`, `excel.tsx` e `explorer.tsx`: quatro
 * correios diferentes ensinariam que cada caixa de entrada é um programa novo.
 *
 * ── E ela é um correio de verdade ────────────────────────────────────────
 * Ela foi, por um tempo, uma lista que não lembrava de nada: a mensagem lida
 * continuava igual à que ninguém abriu, não havia barra em cima da lista, não
 * havia como escolher várias, e a estrela só avisava que não fazia parte do
 * exercício. Quem saía dali para o correio do clube não reconhecia o programa.
 * Hoje ela tem o que todo correio de navegador tem: a não lida em negrito, a
 * caixinha de escolher com o menu de critérios, a barra que muda quando há
 * escolha, a estrela, a data na ponta, as ações que aparecem ao passar o
 * ponteiro, a mensagem com o círculo de quem mandou e os detalhes do envio,
 * as setas para a vizinha, os anexos em cartão, os atalhos de teclado e o
 * aviso com Desfazer.
 *
 * ── O que fica aqui e o que fica em cada laboratório ─────────────────────
 * Aqui fica o que é do **programa**: como uma linha se desenha, o que as
 * barras têm, onde a janelinha de escrever se abre. Lá fica o que é do
 * **exercício**: que mensagens existem, que tarefas se cobram, o que cada
 * botão faz com elas. A memória de cada mensagem — lida, estrela, escolhida,
 * pasta — mora em `caixaDoCorreio.ts`, e o laboratório a entrega às peças.
 *
 * As peças só guardam estado de **tela**: um menu aberto, os detalhes do
 * cabeçalho à mostra, a janelinha minimizada. Nada disso é lido por tarefa
 * nenhuma.
 *
 * ── E a peça aparece pela presença do setter ─────────────────────────────
 * É a regra do `aoBuscar` do Explorador e do `aoPreencher` da grade do Excel:
 * o botão Escrever só existe quando o laboratório entrega `aoEscrever`, e a
 * engrenagem só quando ele entrega `aoAbrirConfiguracoes`. Os comandos das
 * barras são a exceção, e é a exceção de todo programa: eles aparecem
 * **sempre**, desligados quando o laboratório não os atende.
 */

/* As cores são as do correio, e não as da plataforma: dentro de uma janela
   clara, um botão com a cor da plataforma seria a única peça fora do lugar.
   E a superfície clara diz a própria cor, senão os títulos da plataforma —
   que são quase brancos — somem em cima do papel. */
export const CSS_DO_CORREIO = `
.co-janela {
  flex: 1; min-height: 0; display: flex; flex-direction: column; position: relative;
  background: #F6F8FC; color: #202124;
  font-family: system-ui, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 13.5px;
}
.co-topo {
  display: flex; align-items: center; gap: 12px; padding: 8px 14px;
  background: #F6F8FC;
}
.co-marca { display: inline-flex; align-items: center; gap: 8px; font-size: 18px; color: #444746; flex: none; }
.co-busca {
  flex: 1; max-width: 720px; background: #E9EEF6; border: none; border-radius: 999px;
  padding: 9px 16px; font-size: 13.5px; color: #202124; display: flex; gap: 10px; align-items: center;
}
.co-busca:focus-within { background: #FFFFFF; box-shadow: 0 1px 3px rgba(60,64,67,.3); }
.co-busca-campo {
  flex: 1; min-width: 0; border: none; background: transparent;
  font: inherit; color: #202124; outline: none;
}
.co-icone {
  display: inline-flex; align-items: center; justify-content: center;
  width: 36px; height: 36px; flex: none; border-radius: 999px; border: none;
  background: none; color: #444746; cursor: pointer;
}
.co-icone:hover { background: rgba(68,71,70,.08); }
.co-icone:disabled { color: #BDC1C6; cursor: default; background: none; }
.co-icone:focus-visible { outline: 2px solid #0B57D0; outline-offset: 1px; }
.co-icone[aria-pressed="true"] { color: #E37400; }
.co-icone.pequeno { width: 30px; height: 30px; }
.co-conta {
  width: 32px; height: 32px; border-radius: 999px; flex: none;
  display: inline-flex; align-items: center; justify-content: center;
  color: #FFFFFF; font-weight: 600; font-size: 14px;
}
.co-corpo { flex: 1; min-height: 0; display: flex; padding: 0 16px 16px 0; }
.co-lado { width: 230px; flex: none; padding: 4px 8px 10px 0; overflow-y: auto; }
.co-escrever {
  display: inline-flex; align-items: center; gap: 12px; padding: 16px 22px;
  border-radius: 16px; background: #C2E7FF; color: #001D35; border: none;
  font-size: 14px; font-weight: 500; cursor: pointer; margin: 4px 8px 16px;
}
.co-escrever:hover { background: #A8DBFF; box-shadow: 0 1px 3px rgba(60,64,67,.3); }
.co-pasta {
  display: flex; align-items: center; gap: 16px; width: 100%; text-align: left;
  padding: 7px 12px 7px 26px; border: none; background: none; cursor: pointer;
  border-radius: 0 999px 999px 0; color: #202124; font-size: 13.5px;
}
.co-pasta:hover { background: #E9EEF6; }
.co-pasta[aria-current="true"] { background: #D3E3FD; font-weight: 700; color: #001D35; }
.co-pasta[data-nao-lidas] { font-weight: 700; }
.co-pasta-numero { margin-left: auto; font-size: 12px; }
.co-quadro {
  flex: 1; min-width: 0; display: flex; flex-direction: column;
  background: #FFFFFF; border-radius: 16px; overflow: hidden;
}
.co-barra {
  display: flex; align-items: center; gap: 2px; padding: 4px 10px 4px 14px;
  min-height: 48px; flex: none; border-bottom: 1px solid #F1F3F4; flex-wrap: wrap;
}
.co-barra-direita {
  margin-left: auto; display: inline-flex; align-items: center; gap: 2px;
  font-size: 12px; color: #5F6368;
}
.co-separador { width: 1px; height: 20px; background: #DADCE0; margin: 0 6px; flex: none; }
.co-escolha { display: inline-flex; align-items: center; border-radius: 6px; }
.co-escolha:hover { background: rgba(68,71,70,.08); }
.co-escolha input { width: 16px; height: 16px; margin: 0 2px 0 8px; accent-color: #0B57D0; cursor: pointer; }
.co-lista { flex: 1; min-height: 0; min-width: 0; overflow: auto; }
.co-linha {
  display: flex; gap: 4px; align-items: center; width: 100%; position: relative;
  padding: 0 10px 0 6px; min-height: 40px; border-bottom: 1px solid #F1F3F4;
  background: #F2F6FC; color: #202124; cursor: pointer;
}
.co-linha[data-lida="false"] { background: #FFFFFF; }
.co-linha[aria-selected="true"] { background: #C2DBFF; }
.co-linha:hover { box-shadow: inset 1px 0 0 #DADCE0, inset -1px 0 0 #DADCE0, 0 1px 2px 0 rgba(60,64,67,.3); z-index: 1; }
.co-linha:focus-within { box-shadow: inset 3px 0 0 #0B57D0; }
.co-linha-escolha { width: 16px; height: 16px; margin: 0 6px; accent-color: #0B57D0; cursor: pointer; flex: none; }
.co-linha-abrir {
  flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px;
  padding: 10px 0; border: none; background: none; text-align: left;
  color: inherit; font: inherit; cursor: pointer;
}
.co-linha-abrir:focus-visible { outline: none; }
.co-de { width: 168px; flex: none; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.co-linha[data-lida="false"] .co-de,
.co-linha[data-lida="false"] .co-linha-assunto,
.co-linha[data-lida="false"] .co-quando { font-weight: 700; color: #1F1F1F; }
.co-linha-texto { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.co-linha-resumo { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.co-linha-previa { color: #5F6368; }
.co-linha-anexos { display: flex; gap: 6px; flex-wrap: wrap; }
.co-chip-anexo {
  display: inline-flex; align-items: center; gap: 6px; max-width: 190px;
  padding: 3px 10px; border: 1px solid #DADCE0; border-radius: 999px;
  font-size: 12px; color: #3C4043; background: #FFFFFF;
}
.co-chip-anexo span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.co-etiqueta {
  display: inline-flex; align-items: center; padding: 0 6px; border-radius: 4px;
  background: #DDDDDD; color: #444746; font-size: 11.5px; line-height: 18px;
  margin-right: 6px; white-space: nowrap; font-weight: 400;
}
.co-etiqueta[data-tom="perigo"] { background: #FCE8E6; color: #A50E0E; }
.co-quando { flex: none; font-size: 12px; color: #5F6368; min-width: 56px; text-align: right; }
.co-rapidas { display: none; flex: none; align-items: center; gap: 0; }
@media (hover: hover) {
  .co-linha:hover .co-rapidas { display: inline-flex; }
  .co-linha:hover .co-quando { display: none; }
}
.co-leitura { flex: 1; min-width: 0; min-height: 0; display: flex; flex-direction: column; }
.co-msg { flex: 1; min-width: 0; min-height: 0; overflow: auto; padding: 18px 24px 24px 24px; }
.co-assunto { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin: 0 0 18px 52px; }
.co-assunto h2 { font-size: 22px; font-weight: 400; color: #1F1F1F; margin: 0; }
.co-cabecalho { display: flex; gap: 12px; align-items: flex-start; }
.co-avatar {
  width: 40px; height: 40px; border-radius: 999px; flex: none;
  display: inline-flex; align-items: center; justify-content: center;
  color: #FFFFFF; font-size: 17px; font-weight: 500;
}
.co-quem { flex: 1; min-width: 0; }
.co-quem strong { color: #1F1F1F; font-size: 14px; }
.co-endereco { color: #5F6368; font-size: 12.5px; word-break: break-all; }
.co-para {
  display: inline-flex; align-items: center; gap: 2px; border: none; background: none;
  padding: 0; color: #5F6368; font-size: 12.5px; cursor: pointer;
}
.co-para:hover { color: #202124; }
.co-cab-direita { display: flex; align-items: center; gap: 2px; flex: none; color: #5F6368; font-size: 12px; }
.co-detalhes {
  margin: 8px 0 4px 52px; padding: 10px 14px; border: 1px solid #DADCE0; border-radius: 8px;
  box-shadow: 0 1px 3px rgba(60,64,67,.15); font-size: 12.5px; color: #202124;
  border-collapse: separate; max-width: 100%;
}
.co-detalhes th { color: #5F6368; font-weight: 400; text-align: right; padding: 2px 10px 2px 0; vertical-align: top; white-space: nowrap; }
.co-detalhes td { padding: 2px 0; word-break: break-word; }
.co-texto-msg { margin: 18px 0 0 52px; white-space: pre-wrap; line-height: 1.6; font-size: 14px; color: #222222; }
.co-links { margin: 12px 0 0 52px; line-height: 1.9; }
.co-link {
  color: #1A73E8; text-decoration: underline; cursor: pointer;
  margin-right: 14px; word-break: break-word;
}
.co-link:focus-visible { outline: 2px solid #1A73E8; outline-offset: 2px; }
.co-anexos { margin: 22px 0 0 52px; padding-top: 14px; border-top: 1px solid #F1F3F4; }
.co-anexos-titulo { font-size: 13px; font-weight: 500; color: #444746; margin-bottom: 10px; }
.co-anexos-lista { display: flex; gap: 10px; flex-wrap: wrap; }
.co-cartao-anexo {
  display: flex; flex-direction: column; width: 180px; border: 1px solid #DADCE0;
  border-radius: 8px; overflow: hidden; background: #FFFFFF; text-align: left;
  color: #202124; font: inherit; padding: 0;
}
button.co-cartao-anexo { cursor: pointer; }
button.co-cartao-anexo:hover { box-shadow: 0 1px 3px rgba(60,64,67,.3); }
.co-cartao-capa {
  height: 72px; display: flex; align-items: center; justify-content: center;
  background: #F1F3F4;
}
.co-cartao-nome {
  display: flex; align-items: flex-start; gap: 6px; padding: 8px 10px;
  font-size: 12px; word-break: break-all; border-top: 1px solid #F1F3F4;
}
.co-cartao-tamanho { display: block; color: #5F6368; font-size: 11px; }
.co-responder { display: flex; gap: 10px; flex-wrap: wrap; margin: 26px 0 0 52px; }
.co-bt {
  display: inline-flex; align-items: center; gap: 6px; padding: 7px 16px;
  border: 1px solid #747775; border-radius: 999px; background: #FFFFFF;
  font-size: 13px; color: #444746; cursor: pointer; font-weight: 500;
}
.co-bt:hover { background: #F1F3F4; }
.co-bt.primario { background: #0B57D0; border-color: #0B57D0; color: #FFFFFF; }
.co-bt.primario:hover { background: #0A4BB5; }
.co-veu { position: fixed; inset: 0; z-index: ${CAMADA_DO_VEU_DO_MENU}; }
.co-ancora { position: relative; display: inline-flex; }
.co-menu {
  position: absolute; top: calc(100% + 2px); left: 0; z-index: ${CAMADA_DO_MENU};
  min-width: 200px; padding: 6px 0; background: #FFFFFF; border-radius: 6px;
  box-shadow: 0 2px 6px 2px rgba(60,64,67,.15), 0 1px 2px rgba(60,64,67,.3);
}
.co-menu.direita { left: auto; right: 0; }
.co-menu-item {
  display: flex; align-items: center; gap: 12px; width: 100%; text-align: left;
  padding: 7px 18px; border: none; background: none; color: #202124;
  font-size: 13.5px; cursor: pointer; white-space: nowrap;
}
.co-menu-item:hover, .co-menu-item:focus-visible { background: #F1F3F4; outline: none; }
.co-menu-item:disabled { color: #9AA0A6; cursor: default; background: none; }
.co-janelinha {
  position: absolute; right: 16px; bottom: 0; width: min(560px, calc(100% - 32px));
  background: #FFFFFF; border-radius: 8px 8px 0 0;
  box-shadow: 0 8px 10px 1px rgba(0,0,0,.14), 0 3px 14px 2px rgba(0,0,0,.12), 0 5px 5px -3px rgba(0,0,0,.2);
  display: flex; flex-direction: column; max-height: 88%; z-index: 5;
}
.co-janelinha[data-modo="minimizada"] { width: 280px; }
.co-janelinha[data-modo="minimizada"] > :not(.co-janelinha-topo) { display: none; }
.co-janelinha[data-modo="maximizada"] {
  right: 50%; bottom: 50%; transform: translate(50%, 50%);
  width: min(900px, calc(100% - 48px)); height: calc(100% - 48px); max-height: none;
  border-radius: 8px;
}
.co-sombra-da-janelinha { position: absolute; inset: 0; background: rgba(0,0,0,.4); z-index: 4; }
.co-janelinha-topo {
  background: #F2F6FC; padding: 4px 6px 4px 14px; border-radius: 8px 8px 0 0;
  display: flex; align-items: center; font-size: 13.5px; font-weight: 500; gap: 2px; flex: none;
}
.co-janelinha-titulo { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: pointer; }
.co-janelinha-miolo { flex: 1; min-height: 0; overflow: auto; display: flex; flex-direction: column; }
.co-campo {
  border: none; border-bottom: 1px solid #E0E0E0; padding: 8px 14px;
  font-size: 13.5px; width: 100%; color: #202124; background: transparent;
}
.co-campo:focus { outline: none; border-bottom-color: #0B57D0; }
.co-linha-campo { display: flex; align-items: center; border-bottom: 1px solid #E0E0E0; margin: 0 14px; }
.co-linha-campo .co-campo { border-bottom: none; padding-left: 0; }
.co-janelinha > .co-campo, .co-janelinha-miolo > .co-campo { width: auto; margin: 0 14px; padding-left: 0; }
.co-rotulo { padding: 0 8px 0 0; color: #5F6368; font-size: 13px; flex: none; }
.co-copias { padding: 0 4px; color: #444746; font-size: 13px; background: none; border: none; cursor: pointer; white-space: nowrap; }
.co-copias:hover { text-decoration: underline; }
.co-texto {
  flex: 1; min-height: 140px; border: none; padding: 12px 14px; resize: none;
  font: inherit; color: #202124; background: transparent; overflow-y: auto;
}
.co-texto:focus { outline: none; }
/* O corpo é o campo com a ortografia da plataforma, e o convite cinza dele
   pousa no branco da janela, e não no fundo escuro da plataforma. */
.co-texto[data-vazio]::before { color: #5F6368; }
.co-assinatura { padding: 0 14px 8px; color: #5F6368; font-size: 12.5px; white-space: pre-wrap; }
.co-historico {
  margin: 0 14px 10px; padding-left: 10px; border-left: 2px solid #DADCE0;
  color: #5F6368; font-size: 12px; white-space: pre-wrap; max-height: 96px; overflow: auto;
}
.co-pe {
  display: flex; align-items: center; gap: 6px; padding: 10px 14px; flex: none;
  flex-wrap: wrap;
}
.co-pe-fim { margin-left: auto; }
.co-anexo {
  display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px;
  border: 1px solid #DADCE0; border-radius: 6px; font-size: 12px; color: #202124;
}
.co-previa {
  margin: 0 14px 10px; padding: 10px; border-radius: 6px;
  background: #FEF7E0; border: 1px solid #F1D68C; font-size: 12.5px; color: #202124;
}
.co-previa.perigo { background: #FCE8E6; border-color: #F0B4AE; }
.co-config { flex: 1; min-height: 0; overflow: auto; padding: 18px 22px; background: #FFFFFF; border-radius: 16px; margin: 0 16px 16px; }
.co-config h2 { color: #202124; }
.co-fichas { display: flex; flex-wrap: wrap; gap: 4px; padding: 4px 0; flex: 1; min-width: 0; }
.co-ficha {
  display: inline-flex; align-items: center; gap: 4px; padding: 2px 6px 2px 8px;
  border-radius: 999px; background: #E8F0FE; color: #174EA6; font-size: 12px;
  max-width: 100%;
}
.co-ficha span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.co-ficha button { border: none; background: none; cursor: pointer; color: #174EA6; line-height: 0; }
.co-mais {
  padding: 2px 8px; border-radius: 999px; background: #F1F3F4; color: #5F6368; font-size: 12px;
}
.co-abas { display: flex; gap: 6px; margin-bottom: 14px; flex-wrap: wrap; }
.co-aba {
  padding: 7px 12px; border: 1px solid #DADCE0; border-radius: 6px;
  background: #FFFFFF; color: #202124; font-size: 13px; cursor: pointer;
}
.co-aba[aria-pressed="true"] { background: #E8F0FE; border-color: #0B57D0; color: #174EA6; }
.co-aviso {
  margin: 0 14px 10px; padding: 10px 12px; border-radius: 6px; font-size: 12.5px;
  background: #FEF7E0; border: 1px solid #F1D68C; color: #202124;
}
.co-aviso[data-tom="ruim"] { background: #FCE8E6; border-color: #F0B4AE; }
.co-aviso[data-tom="bom"] { background: #E6F4EA; border-color: #A8D5B5; }
.co-vinculo {
  display: flex; align-items: center; gap: 8px; margin: 10px 14px; padding: 8px 10px;
  border: 1px solid #DADCE0; border-radius: 8px; font-size: 12.5px; color: #202124;
}
/*
  A regra do desligado vem **depois** da do primário, e não antes: mesma
  especificidade, e escrita primeiro ela perde — o botão desligado sairia azul
  e branco, com cara de clicável. É a ordem que a CC-ES001, a CC-ES004 e a
  CC-ES005 precisaram, e errá-la não estoura nada.
*/
.co-bt:disabled, .co-bt.primario:disabled {
  background: #F1F3F4; border-color: #E0E0E0; color: #9AA0A6; cursor: not-allowed;
}

/* O aviso do programa, embaixo — "Conversa arquivada", com o Desfazer ao
   lado. É dele, e não da plataforma: o que ele diz é o que o programa fez, e
   não se a tarefa está cumprida. Fica no meio, e não no canto esquerdo onde o
   correio de verdade o põe, porque ali mora a cápsula de volta da moldura, que
   está numa camada acima e o cobriria inteiro. */
.co-lanchinho {
  position: absolute; left: 50%; transform: translateX(-50%); bottom: 24px; z-index: 6;
  max-width: calc(100% - 48px); width: max-content;
  display: flex; align-items: center; gap: 16px; padding: 12px 16px;
  background: #303030; color: #F2F2F2; border-radius: 4px; font-size: 13.5px;
  box-shadow: 0 3px 5px -1px rgba(0,0,0,.2), 0 6px 10px rgba(0,0,0,.14);
}
.co-lanchinho button { border: none; background: none; cursor: pointer; font: inherit; }
.co-lanchinho-desfazer { color: #A8C7FA; font-weight: 500; }
.co-lanchinho-fechar { color: #C4C7C5; line-height: 0; }

/* A barra que diz para onde o link vai, no canto de baixo — onde o navegador
   a põe. Escrever o destino ao lado do link poria na nossa tela a resposta que
   o programa imitado já dá na dele, e apagaria o gesto que o requisito 5
   manda: parar o ponteiro em cima e ler. */
.co-destino {
  position: absolute; left: 0; bottom: 0; max-width: 80%; z-index: 7;
  background: #FFFFFF; border: 1px solid #DADCE0; border-bottom: none;
  border-left: none; border-radius: 0 6px 0 0; padding: 3px 10px;
  font-size: 11.5px; color: #3C4043;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}

.co-ajuda {
  position: absolute; inset: 0; z-index: 8; background: rgba(0,0,0,.4);
  display: flex; align-items: center; justify-content: center; padding: 16px;
}
.co-ajuda-caixa {
  background: #FFFFFF; color: #202124; border-radius: 12px; padding: 20px 24px;
  width: min(560px, 100%); max-height: 100%; overflow: auto;
  box-shadow: 0 4px 16px rgba(0,0,0,.3);
}
.co-ajuda-caixa h2 { font-size: 18px; font-weight: 500; margin: 0 0 12px; color: #202124; }
.co-ajuda-caixa table { width: 100%; border-collapse: collapse; font-size: 13px; }
.co-ajuda-caixa td { padding: 5px 0; border-bottom: 1px solid #F1F3F4; }
.co-ajuda-caixa kbd {
  display: inline-block; min-width: 22px; text-align: center; padding: 1px 6px;
  border: 1px solid #DADCE0; border-bottom-width: 2px; border-radius: 4px;
  font-family: inherit; font-size: 12px; background: #F8F9FA;
}

/*
  No celular a lateral vira uma fileira no alto: uma coluna de 230px ao lado da
  lista deixa a mensagem sem largura nenhuma, e ler a mensagem é o que as
  lições pedem. É a regra de sempre — reduzir a tela nunca reduz o que dá para
  fazer nela: as pastas continuam todas ali, e só mudam de lugar. A data e a
  ação rápida dividem o espaço, e as linhas quebram o remetente em cima do
  assunto, como o aplicativo do celular faz.
*/
@media (max-width: 720px) {
  .co-topo { gap: 6px; padding: 6px 8px; }
  .co-marca span { display: none; }
  .co-corpo { flex-direction: column; padding: 0; }
  .co-quadro { border-radius: 0; }
  .co-lado {
    width: auto; display: flex; align-items: center; gap: 4px;
    overflow-x: auto; padding: 6px; flex: none;
  }
  .co-escrever { margin: 0 6px 0 0; padding: 8px 14px; flex: none; border-radius: 12px; }
  .co-pasta { width: auto; flex: none; border-radius: 999px; padding: 6px 12px; gap: 8px; }
  .co-linha-abrir { flex-direction: column; align-items: stretch; gap: 2px; }
  .co-de { width: auto; }
  .co-msg { padding: 14px; }
  .co-assunto, .co-detalhes, .co-texto-msg, .co-links, .co-anexos, .co-responder { margin-left: 0; }
  /* A data desce para baixo do remetente: ao lado, ela espremia o endereço em
     três linhas, e o endereço é o que as lições mandam ler. */
  .co-cabecalho { flex-wrap: wrap; }
  .co-cab-direita { width: 100%; padding-left: 52px; }
  .co-lanchinho { bottom: 72px; }
  .co-janelinha { right: 0; width: 100%; }
}
`;

/* ── Um menu de correio ───────────────────────────────────────────────────── */

export interface ItemDoMenu {
  rotulo: string;
  aoEscolher?: () => void;
  icone?: typeof Inbox;
}

/**
 * Um botão que abre uma lista de comandos embaixo dele.
 *
 * O menu fica na camada dos menus, acima da bolha de tarefas da plataforma —
 * é a regra de `camadas.ts`, escrita depois de o menu da linha do Explorador
 * sair com Excluir atrás da bolha no celular.
 */
export function MenuDoCorreio({ rotulo, icone: Icone, itens, direita, texto }: {
  rotulo: string;
  icone: typeof Inbox;
  itens: ItemDoMenu[];
  direita?: boolean;
  /** Ao lado do ícone, como no "Mover para" com nome. Sem ele, só o ícone. */
  texto?: string;
}) {
  const [aberto, setAberto] = useState(false);
  const algum = itens.some(i => i.aoEscolher);
  return (
    <span className="co-ancora">
      <button type="button" className={texto ? 'co-copias' : 'co-icone'} aria-label={rotulo}
        title={rotulo} aria-haspopup="menu" aria-expanded={aberto} disabled={!algum}
        onClick={() => setAberto(a => !a)}>
        <Icone className="w-4 h-4" />{texto}
      </button>
      {aberto && (
        <>
          <div className="co-veu" onClick={() => setAberto(false)} aria-hidden />
          <div className={direita ? 'co-menu direita' : 'co-menu'} role="menu"
            onKeyDown={e => { if (e.key === 'Escape') setAberto(false); }}>
            {itens.map(i => {
              const IconeDoItem = i.icone;
              return (
                <button key={i.rotulo} type="button" role="menuitem" className="co-menu-item"
                  disabled={!i.aoEscolher}
                  onClick={() => { setAberto(false); i.aoEscolher?.(); }}>
                  {IconeDoItem && <IconeDoItem className="w-4 h-4" />} {i.rotulo}
                </button>
              );
            })}
          </div>
        </>
      )}
    </span>
  );
}

/* ── A barra de cima ──────────────────────────────────────────────────────── */

/**
 * O topo do correio: marca, caixa de pesquisa, ajuda, engrenagem e conta.
 *
 * A caixa de pesquisa é enfeite quando o laboratório não entrega `aoBuscar`, e
 * é honesto que seja: ela existe em todo correio. Com `aoBuscar` ela vira
 * campo de verdade — o requisito 4.3 da CC-ES007 é achar na busca o que foi
 * arquivado, que é a diferença entre arquivar e excluir.
 */
export function TopoDoCorreio({ aoAbrirConfiguracoes, busca, aoBuscar, extra, conta, aoAbrirAtalhos }: {
  aoAbrirConfiguracoes?: () => void;
  busca?: string;
  aoBuscar?: (termo: string) => void;
  extra?: React.ReactNode;
  /** O endereço de quem está usando o correio: vira o círculo da conta. */
  conta?: { nome: string; endereco: string };
  aoAbrirAtalhos?: () => void;
}) {
  const circulo = conta ? avatarDe(conta.nome, conta.endereco) : undefined;
  return (
    <div className="co-topo">
      <span className="co-marca">
        <Mail className="w-6 h-6" style={{ color: '#C5221F' }} /> <span>Correio</span>
      </span>
      <div className="co-busca">
        <Search className="w-4 h-4" style={{ color: '#444746' }} />
        {aoBuscar
          ? (
            <>
              <input
                className="co-busca-campo" value={busca ?? ''} aria-label="Pesquisar no correio"
                placeholder="Pesquisar no correio" data-busca-do-correio
                onChange={e => aoBuscar(e.target.value)}
                onKeyDown={e => { if (e.key === 'Escape') aoBuscar(''); }}
              />
              {busca && (
                <button type="button" className="co-icone pequeno" aria-label="Limpar a pesquisa"
                  onClick={() => aoBuscar('')}>
                  <X className="w-4 h-4" />
                </button>
              )}
            </>
          )
          : <span style={{ color: '#5F6368' }}>Pesquisar no correio</span>}
      </div>
      {extra}
      <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 2 }}>
        {aoAbrirAtalhos && (
          <button type="button" className="co-icone" aria-label="Atalhos de teclado"
            title="Atalhos de teclado (?)" onClick={aoAbrirAtalhos}>
            <Keyboard className="w-5 h-5" />
          </button>
        )}
        {aoAbrirConfiguracoes && (
          <button type="button" className="co-icone" aria-label="Configurações"
            title="Configurações" onClick={aoAbrirConfiguracoes}>
            <Settings className="w-5 h-5" />
          </button>
        )}
        {conta && circulo && (
          <span className="co-conta" style={{ background: circulo.cor }}
            title={`${conta.nome}\n${conta.endereco}`} aria-label={`Conta: ${conta.endereco}`}>
            {circulo.letra}
          </span>
        )}
      </span>
    </div>
  );
}

/* ── A lateral ────────────────────────────────────────────────────────────── */

export interface PastaDoCorreio {
  id: string;
  nome: string;
  icone: typeof Inbox;
  /** Quantas mensagens ela tem; ausente não desenha número nenhum. */
  quantas?: number;
  /**
   * Quantas ainda não foram lidas. Presente, é este o número que aparece, e a
   * pasta fica em negrito enquanto houver alguma — que é como o correio diz
   * onde há o que ler. Zero não desenha número nenhum.
   */
  naoLidas?: number;
}

/**
 * A coluna da esquerda.
 *
 * A Lixeira entra na lista mesmo sem exercício nenhum que a use, porque ela
 * existe em todo correio e uma lateral sem ela seria outra lateral.
 */
export function LateralDoCorreio({ pastas, atual, aoTrocar, aoEscrever }: {
  pastas: PastaDoCorreio[];
  atual: string;
  aoTrocar: (id: string) => void;
  aoEscrever?: () => void;
}) {
  return (
    <nav className="co-lado" aria-label="Pastas">
      {aoEscrever && (
        <button type="button" className="co-escrever" aria-label="Escrever" title="Escrever (c)"
          onClick={aoEscrever}>
          <Pencil className="w-5 h-5" /> Escrever
        </button>
      )}
      {pastas.map(p => {
        const Icone = p.icone;
        const numero = p.naoLidas !== undefined
          ? (p.naoLidas > 0 ? p.naoLidas : undefined)
          : p.quantas;
        return (
          <button key={p.id} type="button" className="co-pasta"
            aria-current={p.id === atual}
            data-nao-lidas={p.naoLidas ? '' : undefined}
            onClick={() => aoTrocar(p.id)}>
            <Icone className="w-4 h-4" /> {p.nome}
            {numero !== undefined && <span className="co-pasta-numero">{numero}</span>}
          </button>
        );
      })}
    </nav>
  );
}

/* ── O quadro branco onde mora a lista ou a mensagem ──────────────────────── */

export function QuadroDoCorreio({ children }: { children: React.ReactNode }) {
  return <div className="co-quadro">{children}</div>;
}

/* ── A barra de cima da lista ─────────────────────────────────────────────── */

export interface ComandosDaLista {
  aoAtualizar?: () => void;
  aoArquivar?: () => void;
  aoDenunciar?: () => void;
  aoExcluir?: () => void;
  /** Na pasta em que arquivar não cabe — Arquivados, Spam, Lixeira. */
  aoRestaurar?: () => void;
  aoMarcarLidas?: (lida: boolean) => void;
  aoMarcarTodasLidas?: () => void;
  destinos?: { id: string; nome: string }[];
  aoMover?: (pasta: string) => void;
}

/**
 * A barra de cima da lista.
 *
 * Sem nada escolhido ela tem a caixinha, o Atualizar e o menu de mais
 * opções. Com alguma escolhida, ela troca pelos comandos que agem sobre a
 * escolha: arquivar, denunciar, excluir, marcar como lida ou não lida, mover.
 * É essa troca que ensina que os comandos da barra valem para as marcadas, e
 * não para a mensagem em que o ponteiro está.
 *
 * O contador da ponta é o do correio de verdade, "1–5 de 5", com as setas das
 * páginas desligadas quando tudo cabe numa só.
 */
export function BarraDaLista({
  caixa, aoSelecionar, selecionadas, total, algumaNaoLida, comandos = {},
}: {
  caixa: 'nenhuma' | 'algumas' | 'todas';
  aoSelecionar: (criterio: CriterioDeSelecao) => void;
  selecionadas: number;
  total: number;
  /** Entre as escolhidas há alguma não lida? Decide o rótulo do botão. */
  algumaNaoLida?: boolean;
  comandos?: ComandosDaLista;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = caixa === 'algumas';
  }, [caixa]);
  const icone = (rotulo: string, Icone: typeof Inbox, aoClicar?: () => void) => (
    <button type="button" className="co-icone" aria-label={rotulo} title={rotulo}
      onClick={aoClicar} disabled={!aoClicar}>
      <Icone className="w-[18px] h-[18px]" />
    </button>
  );
  const c = comandos;
  return (
    <div className="co-barra" role="toolbar" aria-label="Ações da lista">
      <span className="co-escolha">
        <input ref={ref} type="checkbox" aria-label="Selecionar"
          checked={caixa === 'todas'}
          onChange={() => aoSelecionar(caixa === 'nenhuma' ? 'todas' : 'nenhuma')} />
        <MenuDoCorreio rotulo="Opções de seleção" icone={ChevronDown}
          itens={CRITERIOS_DE_SELECAO.map(k => ({ rotulo: k.nome, aoEscolher: () => aoSelecionar(k.id) }))} />
      </span>
      {selecionadas === 0
        ? (
          <>
            {icone('Atualizar', RotateCw, c.aoAtualizar)}
            <MenuDoCorreio rotulo="Mais opções" icone={EllipsisVertical}
              itens={[{ rotulo: 'Marcar todas como lidas', aoEscolher: c.aoMarcarTodasLidas, icone: MailOpen }]} />
          </>
        )
        : (
          <>
            {c.aoRestaurar
              ? icone('Mover para a caixa de entrada', Inbox, c.aoRestaurar)
              : icone('Arquivar', Archive, c.aoArquivar)}
            {icone('Denunciar spam', OctagonAlert, c.aoDenunciar)}
            {icone('Excluir', Trash2, c.aoExcluir)}
            <span className="co-separador" />
            {algumaNaoLida
              ? icone('Marcar como lida', MailOpen, c.aoMarcarLidas && (() => c.aoMarcarLidas!(true)))
              : icone('Marcar como não lida', Mail, c.aoMarcarLidas && (() => c.aoMarcarLidas!(false)))}
            <MenuDoCorreio rotulo="Mover para" icone={FolderInput}
              itens={(c.destinos ?? []).map(d => ({
                rotulo: d.nome, aoEscolher: c.aoMover && (() => c.aoMover!(d.id)),
              }))} />
            <span style={{ fontSize: 12.5, color: '#444746', marginLeft: 8 }}>
              {selecionadas} {selecionadas === 1 ? 'selecionada' : 'selecionadas'}
            </span>
          </>
        )}
      <span className="co-barra-direita">
        {total > 0 ? `1–${total} de ${total}` : '0 de 0'}
        <button type="button" className="co-icone pequeno" aria-label="Mais recentes" disabled>
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button type="button" className="co-icone pequeno" aria-label="Mais antigas" disabled>
          <ChevronRight className="w-4 h-4" />
        </button>
      </span>
    </div>
  );
}

/* ── A lista ──────────────────────────────────────────────────────────────── */

export interface AcoesRapidas {
  aoArquivar?: () => void;
  aoExcluir?: () => void;
  aoMarcarLida?: (lida: boolean) => void;
}

/**
 * Uma linha da lista: a caixinha, a estrela, quem mandou, o assunto, o começo
 * do corpo, os anexos e a data.
 *
 * A não lida sai em negrito e em branco; a lida, em letra comum sobre o cinza
 * azulado. É a primeira coisa que um correio diz, e a lista sem ela não dizia
 * o que já tinha sido visto.
 *
 * A linha é um bloco que se clica, e dentro dele o botão de abrir — porque a
 * caixinha e a estrela também são botões, e botão dentro de botão é HTML
 * inválido que o navegador desmancha. É o defeito do `<button>` dentro de
 * `<button>` que o laboratório de Configurações já teve.
 */
export function LinhaDaLista({
  id, de, assunto, previa, quando, hoje, anexos, lida = true, selecionada,
  aoSelecionar, estrela, aoEstrela, etiqueta, direita, aoAbrir, rapidas,
}: {
  id?: string;
  de: string;
  assunto: string;
  previa?: string;
  quando?: string;
  /** O dia de hoje, AAAA-MM-DD, para a data mostrar só a hora. */
  hoje?: string;
  anexos?: string[];
  lida?: boolean;
  selecionada?: boolean;
  aoSelecionar?: () => void;
  estrela?: boolean;
  aoEstrela?: () => void;
  /** Uma etiqueta antes do assunto — "Spam", o nome da pasta numa busca. */
  etiqueta?: React.ReactNode;
  /** O que aparece na ponta direita além da data — a contagem de cópia oculta. */
  direita?: React.ReactNode;
  /** Sem ele a linha é texto, e não botão. */
  aoAbrir?: () => void;
  rapidas?: AcoesRapidas;
}) {
  const parar = (f?: () => void) => (e: React.MouseEvent) => { e.stopPropagation(); f?.(); };
  const resumo = (
    <span className="co-linha-resumo">
      {etiqueta}
      <span className="co-linha-assunto">{assunto || '(sem assunto)'}</span>
      {previa && <span className="co-linha-previa"> - {previa}</span>}
    </span>
  );
  const miolo = (
    <>
      <span className="co-de">{de}</span>
      <span className="co-linha-texto">
        {resumo}
        {anexos && anexos.length > 0 && (
          <span className="co-linha-anexos">
            {anexos.slice(0, 2).map(a => (
              <span key={a} className="co-chip-anexo" title={a}>
                <IconeDoAnexo nome={a} tamanho={13} /> <span>{a}</span>
              </span>
            ))}
            {anexos.length > 2 && <span className="co-mais">+{anexos.length - 2}</span>}
          </span>
        )}
      </span>
    </>
  );
  return (
    <div className="co-linha" data-lida={lida} aria-selected={selecionada ?? false}
      data-id={id} role="row"
      onClick={aoAbrir}
      style={aoAbrir ? undefined : { cursor: 'default' }}>
      {aoSelecionar && (
        <input type="checkbox" className="co-linha-escolha" checked={selecionada ?? false}
          aria-label={`Selecionar: ${assunto}`}
          onClick={e => e.stopPropagation()} onChange={aoSelecionar} />
      )}
      {aoEstrela && (
        <button type="button" className="co-icone pequeno" aria-pressed={estrela ?? false}
          aria-label={estrela ? `Tirar a estrela: ${assunto}` : `Marcar com estrela: ${assunto}`}
          title={estrela ? 'Com estrela' : 'Sem estrela'} onClick={parar(aoEstrela)}>
          <Star className="w-[18px] h-[18px]" fill={estrela ? '#F4B400' : 'none'}
            style={{ color: estrela ? '#F4B400' : undefined }} />
        </button>
      )}
      {aoAbrir
        ? (
          <button type="button" className="co-linha-abrir" aria-label={`Abrir: ${assunto}`}
            onClick={parar(aoAbrir)}>
            {miolo}
          </button>
        )
        : <span className="co-linha-abrir" style={{ cursor: 'default' }}>{miolo}</span>}
      {direita && (
        <span style={{ fontSize: 11.5, color: '#5F6368', whiteSpace: 'nowrap' }}>{direita}</span>
      )}
      {quando !== undefined && <span className="co-quando">{dataNaLista(quando, hoje)}</span>}
      {rapidas && (
        <span className="co-rapidas">
          {rapidas.aoArquivar && (
            <button type="button" className="co-icone pequeno" aria-label={`Arquivar: ${assunto}`}
              title="Arquivar" onClick={parar(rapidas.aoArquivar)}>
              <Archive className="w-4 h-4" />
            </button>
          )}
          {rapidas.aoExcluir && (
            <button type="button" className="co-icone pequeno" aria-label={`Excluir: ${assunto}`}
              title="Excluir" onClick={parar(rapidas.aoExcluir)}>
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          {rapidas.aoMarcarLida && (
            <button type="button" className="co-icone pequeno"
              aria-label={lida ? `Marcar como não lida: ${assunto}` : `Marcar como lida: ${assunto}`}
              title={lida ? 'Marcar como não lida' : 'Marcar como lida'}
              onClick={parar(() => rapidas.aoMarcarLida!(!lida))}>
              {lida ? <Mail className="w-4 h-4" /> : <MailOpen className="w-4 h-4" />}
            </button>
          )}
        </span>
      )}
    </div>
  );
}

/**
 * A lista e, em cima dela, a barra.
 *
 * As setas para cima e para baixo andam de linha em linha, como no correio de
 * verdade — e o `j`/`k` dos atalhos usa o mesmo caminho.
 */
export function ListaDoCorreio({ vazia, barra, children }: {
  /** O que dizer quando não há nada — cada pasta diz uma coisa diferente. */
  vazia?: string;
  barra?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <>
      {barra}
      <div className="co-lista" role="grid" aria-label="Mensagens"
        onKeyDown={e => {
          const passo = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
          if (!passo) return;
          if (andarNaLista(e.currentTarget, passo)) e.preventDefault();
        }}>
        {vazia
          ? <p style={{ padding: '20px 24px', color: '#5F6368' }}>{vazia}</p>
          : children}
      </div>
    </>
  );
}

/* ── A mensagem aberta ────────────────────────────────────────────────────── */

/**
 * Os comandos que todo correio tem em volta da mensagem aberta.
 *
 * Eles aparecem **sempre**, e o que muda entre as lições é se o laboratório
 * entregou a função de cada um: sem ela o botão fica desligado, como fica num
 * programa quando o comando não cabe no que está aberto. Esconder o botão
 * ensinaria que o programa muda de tamanho conforme a tarefa.
 */
export interface AcoesDaMensagem {
  aoVoltar?: () => void;
  aoArquivar?: () => void;
  /** Na mensagem arquivada ou no spam, o caminho de volta para a entrada. */
  aoRestaurar?: () => void;
  aoDenunciar?: () => void;
  aoExcluir?: () => void;
  aoMarcarNaoLida?: () => void;
  destinos?: { id: string; nome: string }[];
  aoMover?: (pasta: string) => void;
  aoResponder?: () => void;
  aoEncaminhar?: () => void;
  aoMarcarEstrela?: () => void;
  aoMaisRecente?: () => void;
  aoMaisAntiga?: () => void;
}

/**
 * A barra de cima da mensagem aberta.
 *
 * Voltar, arquivar, denunciar, excluir, marcar como não lida e mover, e na
 * ponta a posição da mensagem na lista com as setas para a vizinha — que é
 * como se lê uma caixa de entrada inteira sem voltar à lista a cada mensagem.
 */
export function BarraDaMensagem({ acoes, extra, posicao }: {
  acoes: AcoesDaMensagem;
  extra?: React.ReactNode;
  posicao?: { atual: number; total: number };
}) {
  const icone = (rotulo: string, Icone: typeof Reply, aoClicar?: () => void) => (
    <button type="button" className="co-icone" aria-label={rotulo} title={rotulo}
      onClick={aoClicar} disabled={!aoClicar}>
      <Icone className="w-[18px] h-[18px]" />
    </button>
  );
  return (
    <div className="co-barra" role="toolbar" aria-label="Ações da mensagem">
      {icone('Voltar', ArrowLeft, acoes.aoVoltar)}
      {acoes.aoRestaurar
        ? icone('Mover para a caixa de entrada', Inbox, acoes.aoRestaurar)
        : icone('Arquivar', Archive, acoes.aoArquivar)}
      {icone('Denunciar spam', OctagonAlert, acoes.aoDenunciar)}
      {icone('Excluir', Trash2, acoes.aoExcluir)}
      <span className="co-separador" />
      {icone('Marcar como não lida', Mail, acoes.aoMarcarNaoLida)}
      <MenuDoCorreio rotulo="Mover para" icone={FolderInput}
        itens={(acoes.destinos ?? []).map(d => ({
          rotulo: d.nome, aoEscolher: acoes.aoMover && (() => acoes.aoMover!(d.id)),
        }))} />
      <MenuDoCorreio rotulo="Mais" icone={EllipsisVertical}
        itens={[
          { rotulo: 'Responder', aoEscolher: acoes.aoResponder, icone: Reply },
          { rotulo: 'Encaminhar', aoEscolher: acoes.aoEncaminhar, icone: Forward },
          { rotulo: 'Marcar com estrela', aoEscolher: acoes.aoMarcarEstrela, icone: Star },
        ]} />
      {extra}
      <span className="co-barra-direita">
        {posicao && `${posicao.atual} de ${posicao.total}`}
        <button type="button" className="co-icone pequeno" aria-label="Mais recente"
          title="Mais recente (k)" onClick={acoes.aoMaisRecente} disabled={!acoes.aoMaisRecente}>
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button type="button" className="co-icone pequeno" aria-label="Mais antiga"
          title="Mais antiga (j)" onClick={acoes.aoMaisAntiga} disabled={!acoes.aoMaisAntiga}>
          <ChevronRight className="w-4 h-4" />
        </button>
      </span>
    </div>
  );
}

/**
 * Um link dentro da mensagem.
 *
 * O `texto` é o que se lê; o `para` é para onde ele vai de verdade. Eles podem
 * discordar, e **é essa discordância que o requisito 5 da CC-ES005 manda
 * apontar**: um link escrito "banco.com.br" levando a outro lugar é o indício
 * mais comum que existe, e o único que não se vê sem parar o ponteiro em cima.
 */
export interface LinkDaMensagem {
  texto: string;
  para: string;
}

/** Um anexo, com ou sem tamanho. */
export type AnexoNaLeitura = string | { nome: string; tamanho?: string };

const nomeDoAnexo = (a: AnexoNaLeitura) => (typeof a === 'string' ? a : a.nome);

/** O desenho do arquivo pela **última** extensão, que é a que o computador lê. */
function IconeDoAnexo({ nome, tamanho = 16 }: { nome: string; tamanho?: number }) {
  const ext = nome.toLowerCase().split('.').pop() ?? '';
  const [Icone, cor] = ext === 'pdf' ? [FileText, '#D93025']
    : ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext) ? [FileImage, '#D93025']
      : ['zip', 'rar', '7z'].includes(ext) ? [FileArchive, '#5F6368']
        : ['doc', 'docx', 'odt', 'txt'].includes(ext) ? [FileText, '#1A73E8']
          : [Arquivo, '#5F6368'];
  return <Icone style={{ width: tamanho, height: tamanho, color: cor, flex: 'none' }} aria-hidden />;
}

/**
 * A mensagem aberta.
 *
 * O endereço de quem mandou vem **inteiro**, ao lado do nome, e não escondido
 * atrás dele. É por ele que se descobre que "Banco do Brasil" escreveu de um
 * domínio que não é do banco, e um correio que mostrasse só o nome apagaria o
 * primeiro indício que o requisito 5 da CC-ES005 manda apontar.
 *
 * A linha "para mim" abre os detalhes do envio, como no correio de verdade: de
 * quem, para quem, com cópia para quem, quando, e o domínio que enviou.
 */
export function LeituraDaMensagem({
  assunto, deNome, de, corpo, quando, para, cc, cco, eu, etiqueta, estrela,
  anexos, aoAbrirAnexo, links, aoApontarLink, acoes, posicao, rodape, children,
}: {
  assunto: string;
  deNome: string;
  de: string;
  corpo: string;
  quando?: string;
  /** Ausente é "para mim". */
  para?: string[];
  cc?: string[];
  /** Quantos receberam em cópia oculta — quem recebe só vê isso se for quem mandou. */
  cco?: number;
  /** O endereço de quem está lendo, para virar "mim" na linha de destinatários. */
  eu?: string;
  /** A pasta em que a mensagem está, ao lado do assunto. */
  etiqueta?: string;
  estrela?: boolean;
  anexos?: AnexoNaLeitura[];
  /** Presente, o cartão do anexo é um botão. */
  aoAbrirAnexo?: (nome: string) => void;
  links?: LinkDaMensagem[];
  /** Presente, apontar um link avisa o laboratório para onde ele vai. */
  aoApontarLink?: (para: string | undefined) => void;
  /** Presente, a barra de cima e os botões de responder se desenham. */
  acoes?: AcoesDaMensagem;
  posicao?: { atual: number; total: number };
  rodape?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const [detalhes, setDetalhes] = useState(false);
  const circulo = avatarDe(deNome, de);
  const dominio = de.split('@')[1] ?? de;
  return (
    <div className="co-leitura">
      {acoes && <BarraDaMensagem acoes={acoes} posicao={posicao} />}
      <div className="co-msg">
        <div className="co-assunto">
          <h2>{assunto || '(sem assunto)'}</h2>
          {etiqueta && <span className="co-etiqueta">{etiqueta}</span>}
        </div>
        <div className="co-cabecalho">
          <span className="co-avatar" style={{ background: circulo.cor }} aria-hidden>{circulo.letra}</span>
          <div className="co-quem">
            <div>
              <strong>{deNome}</strong>{' '}
              <span className="co-endereco">&lt;{de}&gt;</span>
            </div>
            <button type="button" className="co-para" aria-expanded={detalhes}
              aria-label="Mostrar detalhes" onClick={() => setDetalhes(d => !d)}>
              {resumoDosDestinatarios(para, cc, eu)} <ChevronDown className="w-3 h-3" />
            </button>
          </div>
          <div className="co-cab-direita">
            {quando && <span style={{ marginRight: 4 }}>{dataPorExtenso(quando)}</span>}
            {acoes && (
              <>
                <button type="button" className="co-icone pequeno" aria-pressed={estrela ?? false}
                  aria-label={estrela ? 'Tirar a estrela' : 'Marcar com estrela'}
                  title={estrela ? 'Com estrela' : 'Sem estrela'}
                  onClick={acoes.aoMarcarEstrela} disabled={!acoes.aoMarcarEstrela}>
                  <Star className="w-[18px] h-[18px]" fill={estrela ? '#F4B400' : 'none'}
                    style={{ color: estrela ? '#F4B400' : undefined }} />
                </button>
                <button type="button" className="co-icone pequeno" aria-label="Responder rápido"
                  title="Responder" onClick={acoes.aoResponder} disabled={!acoes.aoResponder}>
                  <Reply className="w-[18px] h-[18px]" />
                </button>
              </>
            )}
          </div>
        </div>
        {detalhes && (
          <table className="co-detalhes">
            <tbody>
              <tr><th>de:</th><td><strong>{deNome}</strong> &lt;{de}&gt;</td></tr>
              <tr><th>para:</th><td>{para ? (para.join(', ') || '—') : (eu ?? 'mim')}</td></tr>
              {cc && cc.length > 0 && <tr><th>cc:</th><td>{cc.join(', ')}</td></tr>}
              {cco !== undefined && cco > 0 && (
                <tr><th>cco:</th><td>{cco} {cco === 1 ? 'destinatário' : 'destinatários'} em cópia oculta</td></tr>
              )}
              {quando && <tr><th>data:</th><td>{dataPorExtenso(quando)}</td></tr>}
              <tr><th>assunto:</th><td>{assunto || '(sem assunto)'}</td></tr>
              <tr><th>enviado por:</th><td>{dominio}</td></tr>
            </tbody>
          </table>
        )}
        {children}
        <p className="co-texto-msg">{corpo}</p>
        {links && links.length > 0 && (
          <p className="co-links">
            {links.map(l => (
              <a
                key={l.texto} href={l.para} className="co-link"
                onClick={e => e.preventDefault()}
                onMouseEnter={() => aoApontarLink?.(l.para)}
                onMouseLeave={() => aoApontarLink?.(undefined)}
                onFocus={() => aoApontarLink?.(l.para)}
                onBlur={() => aoApontarLink?.(undefined)}
              >
                {l.texto}
              </a>
            ))}
          </p>
        )}
        {anexos && anexos.length > 0 && (
          <div className="co-anexos">
            <p className="co-anexos-titulo">
              {anexos.length === 1 ? 'Um anexo' : `${anexos.length} anexos`}
            </p>
            <div className="co-anexos-lista">
              {anexos.map(a => {
                const nome = nomeDoAnexo(a);
                const tamanho = typeof a === 'string' ? undefined : a.tamanho;
                const conteudo = (
                  <>
                    <span className="co-cartao-capa"><IconeDoAnexo nome={nome} tamanho={30} /></span>
                    <span className="co-cartao-nome">
                      <IconeDoAnexo nome={nome} tamanho={14} />
                      <span>
                        {nome}
                        {tamanho && <span className="co-cartao-tamanho">{tamanho}</span>}
                      </span>
                      {aoAbrirAnexo && <Download className="w-3.5 h-3.5" style={{ marginLeft: 'auto', flex: 'none', color: '#5F6368' }} aria-hidden />}
                    </span>
                  </>
                );
                return aoAbrirAnexo
                  ? (
                    <button key={nome} type="button" className="co-cartao-anexo"
                      aria-label={`Anexo: ${nome}`} onClick={() => aoAbrirAnexo(nome)}>
                      {conteudo}
                    </button>
                  )
                  : <span key={nome} className="co-cartao-anexo">{conteudo}</span>;
              })}
            </div>
          </div>
        )}
        {acoes && (
          <div className="co-responder">
            <button type="button" className="co-bt" aria-label="Responder" onClick={acoes.aoResponder}
              disabled={!acoes.aoResponder}>
              <Reply className="w-4 h-4" /> Responder
            </button>
            <button type="button" className="co-bt" aria-label="Encaminhar" onClick={acoes.aoEncaminhar}
              disabled={!acoes.aoEncaminhar}>
              <Forward className="w-4 h-4" /> Encaminhar
            </button>
          </div>
        )}
        {rodape}
      </div>
    </div>
  );
}

/**
 * Para onde o link aponta, no canto de baixo da janela.
 *
 * É onde o navegador a mostra, e é o único lugar em que o destino de verdade
 * de um link aparece antes de alguém clicar nele.
 */
export const DestinoDoLink = ({ para }: { para?: string }) =>
  (para ? <span className="co-destino">{para}</span> : null);

/* ── O aviso do programa, com Desfazer ────────────────────────────────────── */

export function LanchinhoDoCorreio({ aviso, aoFechar }: {
  aviso: AvisoComDesfazer | null;
  aoFechar: () => void;
}) {
  if (!aviso) return null;
  return (
    <div className="co-lanchinho" role="status">
      <span>{aviso.texto}</span>
      {aviso.aoDesfazer && (
        <button type="button" className="co-lanchinho-desfazer"
          onClick={() => { aviso.aoDesfazer!(); aoFechar(); }}>
          Desfazer
        </button>
      )}
      <button type="button" className="co-lanchinho-fechar" aria-label="Fechar o aviso" onClick={aoFechar}>
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

/* ── Os atalhos de teclado ────────────────────────────────────────────────── */

export function AjudaDosAtalhos({ aoFechar }: { aoFechar: () => void }) {
  return (
    <div className="co-ajuda" onClick={aoFechar}>
      <div className="co-ajuda-caixa" role="dialog" aria-label="Atalhos de teclado"
        onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <h2>Atalhos de teclado</h2>
          <button type="button" className="co-icone" style={{ marginLeft: 'auto' }}
            aria-label="Fechar os atalhos" onClick={aoFechar}>
            <X className="w-5 h-5" />
          </button>
        </div>
        <table>
          <tbody>
            {TECLAS_DO_CORREIO.map(([tecla, faz]) => (
              <tr key={tecla}>
                <td style={{ width: 110 }}><kbd>{tecla}</kbd></td>
                <td>{faz}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ── A janelinha de escrever ──────────────────────────────────────────────── */

/**
 * A janelinha de escrever, no canto de baixo — como no correio de verdade.
 *
 * Ela minimiza, para se ler outra mensagem com a resposta pela metade, e
 * maximiza, para escrever com espaço. O que está escrito fica onde estava:
 * minimizar só esconde.
 */
export function JanelinhaDeEscrever({ titulo, aoDescartar, children }: {
  titulo?: string;
  aoDescartar: () => void;
  children: React.ReactNode;
}) {
  const [modo, setModo] = useState<'normal' | 'minimizada' | 'maximizada'>('normal');
  return (
    <>
      {modo === 'maximizada' && <div className="co-sombra-da-janelinha" onClick={() => setModo('normal')} />}
      <div className="co-janelinha" data-modo={modo} role="dialog" aria-label={titulo ?? 'Nova mensagem'}>
        <div className="co-janelinha-topo">
          <span className="co-janelinha-titulo"
            onClick={() => setModo(m => (m === 'minimizada' ? 'normal' : 'minimizada'))}>
            {titulo ?? 'Nova mensagem'}
          </span>
          <button type="button" className="co-icone pequeno"
            aria-label={modo === 'minimizada' ? 'Restaurar a janela' : 'Minimizar'}
            onClick={() => setModo(m => (m === 'minimizada' ? 'normal' : 'minimizada'))}>
            <Minus className="w-4 h-4" />
          </button>
          <button type="button" className="co-icone pequeno"
            aria-label={modo === 'maximizada' ? 'Sair da tela cheia' : 'Tela cheia'}
            onClick={() => setModo(m => (m === 'maximizada' ? 'normal' : 'maximizada'))}>
            {modo === 'maximizada' ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button type="button" aria-label="Descartar a mensagem" className="co-icone pequeno"
            title="Fechar e descartar" onClick={aoDescartar}>
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="co-janelinha-miolo">{children}</div>
      </div>
    </>
  );
}

/** Uma linha de endereço da janelinha: rótulo à esquerda, campo à direita. */
export function CampoDeEndereco({ rotulo, valor, aoMudar, extra }: {
  rotulo: string;
  valor: string;
  aoMudar: (v: string) => void;
  extra?: React.ReactNode;
}) {
  return (
    <div className="co-linha-campo">
      <span className="co-rotulo">{rotulo}</span>
      <input className="co-campo" value={valor} aria-label={rotulo}
        onChange={e => aoMudar(e.target.value)} />
      {extra}
    </div>
  );
}

/* ── Configurações ────────────────────────────────────────────────────────── */

export function CaixaDeConfiguracoes({ titulo, explica, aoVoltar, children }: {
  titulo: string;
  explica?: string;
  aoVoltar: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="co-config">
      <button type="button" className="co-bt" aria-label="Voltar para o correio"
        onClick={aoVoltar} style={{ marginBottom: 14 }}>
        <ArrowLeft className="w-4 h-4" /> Voltar
      </button>
      <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 4 }}>{titulo}</h2>
      {explica && (
        <p style={{ color: '#5F6368', fontSize: 12.5, marginBottom: 10 }}>{explica}</p>
      )}
      {children}
    </div>
  );
}

/* ── Muitos destinatários ─────────────────────────────────────────────────── */

/**
 * Um campo de endereços que aguenta cinquenta e dois.
 *
 * Ele mostra as primeiras e diz quantas faltam, que é o que todo correio faz —
 * e é a razão de o vazamento passar despercebido: ninguém vê os cinquenta e um
 * endereços, vê "e mais 49".
 */
export function CampoDeDestinatarios({
  rotulo, enderecos, aoTirar, aoAcrescentar, mostrarAte = 3, extra,
}: {
  rotulo: string;
  enderecos: string[];
  aoTirar?: (endereco: string) => void;
  /** O que se digita e se confirma com Enter. Sem ele, o campo é só de leitura. */
  aoAcrescentar?: (endereco: string) => void;
  mostrarAte?: number;
  extra?: React.ReactNode;
}) {
  const visiveis = enderecos.slice(0, mostrarAte);
  const restam = enderecos.length - visiveis.length;
  return (
    <div className="co-linha-campo">
      <span className="co-rotulo">{rotulo}</span>
      <div className="co-fichas">
        {visiveis.map(e => (
          <span key={e} className="co-ficha">
            <span>{e}</span>
            {aoTirar && (
              <button type="button" aria-label={`Tirar ${e}`} onClick={() => aoTirar(e)}>
                <X className="w-3 h-3" />
              </button>
            )}
          </span>
        ))}
        {restam > 0 && <span className="co-mais">e mais {restam}</span>}
        {aoAcrescentar && (
          <input
            className="co-campo" style={{ flex: 1, minWidth: 120, borderBottom: 'none' }}
            aria-label={rotulo} placeholder="Escreva um endereço e tecle Enter"
            onKeyDown={e => {
              if (e.key !== 'Enter') return;
              e.preventDefault();
              const v = (e.target as HTMLInputElement).value.trim();
              if (!v) return;
              aoAcrescentar(v);
              (e.target as HTMLInputElement).value = '';
            }}
          />
        )}
      </div>
      {extra}
    </div>
  );
}

/* ── O pé da janelinha ────────────────────────────────────────────────────── */

/**
 * A barra de baixo de quem está escrevendo.
 *
 * Anexar e inserir vínculo ficam lado a lado, que é onde os dois ficam num
 * correio de verdade — e é o que faz o requisito 4.2 da CC-ES007 ser uma
 * escolha e não uma instrução. A lixeira da ponta descarta o rascunho.
 */
export function PeDeEscrever({ aoEnviar, podeEnviar = true, aoAnexar, aoInserirVinculo, aoDescartar, extra }: {
  aoEnviar?: () => void;
  podeEnviar?: boolean;
  aoAnexar?: () => void;
  aoInserirVinculo?: () => void;
  aoDescartar?: () => void;
  extra?: React.ReactNode;
}) {
  return (
    <div className="co-pe">
      <button type="button" className="co-bt primario" aria-label="Enviar" onClick={aoEnviar}
        disabled={!aoEnviar || !podeEnviar}>
        Enviar
      </button>
      {aoAnexar && (
        <button type="button" className="co-icone" aria-label="Anexar arquivo" title="Anexar arquivo"
          onClick={aoAnexar}>
          <Paperclip className="w-[18px] h-[18px]" />
        </button>
      )}
      {aoInserirVinculo && (
        <button type="button" className="co-icone" aria-label="Inserir vínculo de arquivo"
          title="Inserir vínculo de arquivo" onClick={aoInserirVinculo}>
          <Link2 className="w-[18px] h-[18px]" />
        </button>
      )}
      {extra}
      {aoDescartar && (
        <button type="button" className="co-icone co-pe-fim" aria-label="Descartar rascunho"
          title="Descartar rascunho" onClick={aoDescartar}>
          <Trash2 className="w-[18px] h-[18px]" />
        </button>
      )}
    </div>
  );
}

/**
 * Um vínculo dentro da mensagem.
 *
 * Ele mostra o nome do arquivo e **quem consegue abrir**, que é o campo que o
 * correio de verdade mostra e a metade do requisito 4.2 que ninguém conta.
 */
export function VinculoDaMensagem({ nome, quemAbre, aoTrocarAcesso, aoTirar }: {
  nome: string;
  quemAbre: string;
  aoTrocarAcesso?: () => void;
  aoTirar?: () => void;
}) {
  return (
    <div className="co-vinculo">
      <Link2 className="w-4 h-4" style={{ color: '#5F6368' }} />
      <span style={{ flex: 1, minWidth: 0 }}>
        <strong>{nome}</strong>
        <span style={{ color: '#5F6368' }}> — {quemAbre}</span>
      </span>
      {aoTrocarAcesso && (
        <button type="button" className="co-bt" onClick={aoTrocarAcesso}>Mudar quem abre</button>
      )}
      {aoTirar && (
        <button type="button" className="co-bt" aria-label={`Tirar o vínculo ${nome}`}
          onClick={aoTirar}>
          <X className="w-3 h-3" />
        </button>
      )}
    </div>
  );
}

/**
 * O aviso do provedor.
 *
 * Ele diz o que o **correio** sabe — "o anexo passa de 25 MB" — e nunca se a
 * tarefa está cumprida. É a regra da régua de status do Word, do painel de
 * Problemas do Python e do aviso do digitalizador.
 */
export function AvisoDoCorreio({ tom, children }: {
  tom?: 'bom' | 'ruim';
  children: React.ReactNode;
}) {
  return <p className="co-aviso" data-tom={tom}>{children}</p>;
}

/* ── As abas das configurações ────────────────────────────────────────────── */

/**
 * As abas de dentro das Configurações.
 *
 * Elas existem **todas**, sempre, mesmo nas lições que só usam uma: é assim
 * que um programa é.
 */
export function AbasDasConfiguracoes({ abas, atual, aoTrocar }: {
  abas: { id: string; nome: string }[];
  atual: string;
  aoTrocar: (id: string) => void;
}) {
  return (
    <div className="co-abas">
      {abas.map(a => (
        <button key={a.id} type="button" className="co-aba" aria-pressed={a.id === atual}
          onClick={() => aoTrocar(a.id)}>
          {a.nome}
        </button>
      ))}
    </div>
  );
}

export function BotaoDoCorreio({ primario, children, ...resto }: {
  primario?: boolean;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={primario ? 'co-bt primario' : 'co-bt'} {...resto}>
      {children}
    </button>
  );
}
