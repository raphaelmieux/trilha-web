/*
 * Os roteiros das telas que as lições de teoria mostram.
 *
 * ── O que é um roteiro ───────────────────────────────────────────────────
 * Uma cena (`cenas.tsx`) abre um laboratório com um arquivo de exemplo; o
 * roteiro diz o que fazer nele — clicar, digitar, escolher — e em que momento
 * fotografar. Cada `foto` vira um arquivo em
 * `public/assets/exemplos/<vereda>/<tópico>-<n>.png`, na ordem em que aparece,
 * e o tópico da lição declara as mesmas telas em `telas`, com a legenda de cada
 * uma. `telasDasLicoes.test.ts` confere que as duas listas batem.
 *
 * ── Por que roteiro, e não imagem solta ──────────────────────────────────
 * As janelas mudam: um botão troca de grupo, a faixa ganha um comando. Imagem
 * guardada sem receita fica mostrando o programa de seis meses atrás, e
 * referência que diverge do laboratório é pior do que referência nenhuma —
 * a lição apontaria para um botão que a pessoa não encontra. Com a receita no
 * repositório, refazer todas é um comando:
 *
 *     node scripts/capturar-exemplos.mjs            (todas)
 *     node scripts/capturar-exemplos.mjs CC-ES002   (uma vereda)
 *     node scripts/capturar-exemplos.mjs estilo     (um tópico)
 *
 * Os seletores são os do Playwright — `text=`, `role=`, CSS —, e o roteiro é
 * só dado: nada aqui importa tela, para o teste poder lê-lo sem montar nada.
 */

import { ROTEIROS_DO_EDITOR } from './roteiros/editorDeTexto';
import { ROTEIROS_DOS_FUNDAMENTOS } from './roteiros/fundamentosVisuais';
import { ROTEIROS_DO_DESENHO_VETORIAL } from './roteiros/desenhoVetorial';
import { ROTEIROS_DA_IMAGEM_DIGITAL } from './roteiros/imagemDigital';
import { ROTEIROS_DA_IDENTIDADE_VISUAL } from './roteiros/identidadeVisual';
import { ROTEIROS_DA_DIAGRAMACAO } from './roteiros/diagramacao';
import { ROTEIROS_DO_PROJETO_DE_DESIGN } from './roteiros/projetoDeDesign';
import { ROTEIROS_DO_PROJETO_DOCUMENTAL } from './roteiros/projetoDocumental';
import { ROTEIROS_DO_PROJETO_DE_DADOS } from './roteiros/projetoDeDados';
import { ROTEIROS_DA_ANALISE } from './roteiros/analiseDeDados';
import { ROTEIROS_DA_ESTATISTICA } from './roteiros/analiseEstatistica';
import { ROTEIROS_DE_ARQUIVOS } from './roteiros/arquivos';
import { ROTEIROS_DE_PLANILHA } from './roteiros/planilhas';
import { ROTEIROS_DE_PDF } from './roteiros/documentosPortateis';
import { ROTEIROS_DE_CONTAS } from './roteiros/contasESeguranca';
import { ROTEIROS_DA_COMUNICACAO } from './roteiros/comunicacaoEAgenda';
import { ROTEIROS_DA_NUVEM } from './roteiros/trabalhoCompartilhado';
import { ROTEIROS_DOS_DADOS } from './roteiros/dadosEFormularios';
import { ROTEIROS_DAS_APRESENTACOES } from './roteiros/apresentacoes';
import { ROTEIROS_DA_INTERNET } from './roteiros/internet';

export type Acao =
  /**
   * Clica. `direito` abre o menu de contexto; `duplo` dá dois cliques; `com`
   * segura uma tecla junto — Shift soma à seleção, como em todo editor.
   */
  | { clicar: string; direito?: boolean; duplo?: boolean; com?: 'Shift' | 'Control' }
  /** Digita no que estiver com o foco, tecla por tecla. */
  | { digitar: string }
  /** Aperta uma tecla ou combinação: `Enter`, `Shift+Enter`, `Control+z`. */
  | { tecla: string }
  /** Escolhe uma opção numa caixa de seleção. */
  | { escolher: string; valor: string }
  /**
   * Preenche um campo de uma vez. Serve ao campo de data, que se digita na
   * ordem do idioma do navegador — dia antes do mês aqui, mês antes do dia
   * lá fora — e recebe o valor no formato da máquina, `2026-07-13`, sempre.
   */
  | { preencher: string; valor: string }
  /**
   * Aperta o botão num ponto do elemento, dado em fração da caixa dele
   * (`[0.5, 0.5]` é o meio), e solta ali ou depois de arrastar até `ate`. É o
   * gesto da caneta: clicar põe um nó de canto, arrastar puxa a alça.
   */
  | { ponto: string; em: [number, number]; ate?: [number, number]; com?: 'Shift' | 'Control' }
  /** Seleciona, dentro do elemento ou do campo, o primeiro trecho com este texto. */
  | { selecionar: string; texto: string }
  /** Seleciona do começo do primeiro elemento ao fim do segundo. */
  | { selecionarBlocos: [string, string] }
  /** Rola a janela até o elemento ficar no alto da tela. */
  | { rolarAte: string }
  /** Passa o ponteiro por cima, para a dica ou o destino do link aparecer. */
  | { apontar: string }
  /**
   * Fotografa a tela. `destaque` circula o que a legenda manda olhar — o botão
   * a apertar, a marca que apareceu —, como faz todo tutorial de programa. Um
   * item que é lista vira um círculo só em volta de todos os elementos dela.
   */
  | { foto: true; destaque?: string | (string | string[])[] };

export interface Roteiro {
  /** O código da vereda ou da trilha, que é também a pasta das imagens. */
  vereda: string;
  /** O id do tópico, ou do marcador de telas na lição de trilha, que é também o começo do nome de cada imagem. */
  topico: string;
  /** A cena de `cenas.tsx`. */
  cena: string;
  /** A tela em que se fotografa. Padrão: 1280 × 720, a tela de notebook mais comum — numa mais estreita a fileira de guias corta as contextuais, que são justamente o assunto de mais de um tópico. */
  largura?: number;
  altura?: number;
  acoes: Acao[];
}

export const ROTEIROS: Roteiro[] = [
  ...ROTEIROS_DO_EDITOR,
  ...ROTEIROS_DOS_FUNDAMENTOS,
  ...ROTEIROS_DO_DESENHO_VETORIAL,
  ...ROTEIROS_DA_IMAGEM_DIGITAL,
  ...ROTEIROS_DA_IDENTIDADE_VISUAL,
  ...ROTEIROS_DA_DIAGRAMACAO,
  ...ROTEIROS_DO_PROJETO_DE_DESIGN,
  ...ROTEIROS_DO_PROJETO_DOCUMENTAL,
  ...ROTEIROS_DO_PROJETO_DE_DADOS,
  ...ROTEIROS_DA_ANALISE,
  ...ROTEIROS_DA_ESTATISTICA,
  ...ROTEIROS_DE_ARQUIVOS,
  ...ROTEIROS_DE_PLANILHA,
  ...ROTEIROS_DE_PDF,
  ...ROTEIROS_DE_CONTAS,
  ...ROTEIROS_DA_COMUNICACAO,
  ...ROTEIROS_DA_NUVEM,
  ...ROTEIROS_DOS_DADOS,
  ...ROTEIROS_DAS_APRESENTACOES,
  ...ROTEIROS_DA_INTERNET,
];

/** Os nomes das imagens que um roteiro produz, na ordem. */
export const imagensDoRoteiro = (r: Roteiro): string[] =>
  r.acoes.filter(a => 'foto' in a).map((_, i) => `${r.vereda}/${r.topico}-${i + 1}.png`);
