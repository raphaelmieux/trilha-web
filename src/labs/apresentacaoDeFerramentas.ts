import { mestreDoModelo, type Apresentacao, type Slide } from './apresentacao';
import { normalizar } from '../lib/respostaTexto';
import { andamentoDaClassificacao } from './andamentoDoConjunto';
import { dicasDaClassificacao } from './dicasDaTarefa';

/*
 * AP063 requisito 2 — a função do Visual Studio Code e a do Figma, numa
 * apresentação.
 *
 * O documento pede "ilustração ou multimídia", e o dono da plataforma escolheu
 * a apresentação: um slide por ferramenta, com o nome no título, a tela dela
 * e, no corpo, para que ela serve. É o PowerPoint da AP044, e quem já fez
 * aquela trilha reencontra a mesma janela.
 *
 * ── As telas são capturas, e o nome não diz de quê ───────────────────────
 * A pasta Imagens traz quatro capturas com o nome que o Windows dá a uma
 * captura de tela, data e hora. Com "tela do Figma.png" escrito no arquivo, o
 * slide certo sairia de ler o nome, e a lição — reconhecer a tela, que é o que
 * a teoria diz que o slide serve para ensinar a quem nunca viu — não
 * aconteceria. As quatro são do mesmo computador: o VS Code, o Figma, o Visual
 * Studio sem o Code (a confusão que a teoria manda não fazer) e o Bloco de
 * Notas do módulo 4.
 *
 * As telas são desenhadas, e não fotografadas: a licença do repositório não
 * comporta captura de programa comercial, e o desenho guarda o que se
 * reconhece — a lateral com a pasta do projeto e o código colorido de um lado,
 * as pranchas com as camadas do outro —, sem logotipo de ninguém.
 *
 * ── A função se confere pela palavra que a decide ─────────────────────────
 * "O Figma é um programa legal" não diz função nenhuma, e é a frase que se
 * escreve primeiro. O corpo de cada slide precisa de uma frase com corpo
 * (`PALAVRAS_DA_FUNCAO` palavras, no mínimo) e de alguma palavra do trabalho
 * daquela ferramenta: código para um, desenho de tela para o outro. Não se
 * cobra a frase da teoria, e é de propósito: o requisito pede "em frases
 * suas", e conferir uma frase exata ensinaria a copiar.
 */

export type Ferramenta = 'vscode' | 'figma';
export type TelaDaCaptura = Ferramenta | 'visual-studio' | 'bloco-de-notas';

export interface Captura {
  arquivo: string;
  tela: TelaDaCaptura;
}

/** A pasta Imagens do computador, na ordem em que o Windows a lista. */
export const CAPTURAS: readonly Captura[] = [
  { arquivo: 'Captura de tela 2026-11-03 101512.png', tela: 'visual-studio' },
  { arquivo: 'Captura de tela 2026-11-03 101547.png', tela: 'figma' },
  { arquivo: 'Captura de tela 2026-11-03 101633.png', tela: 'bloco-de-notas' },
  { arquivo: 'Captura de tela 2026-11-03 101708.png', tela: 'vscode' },
];

/* Uma captura de tela cheia num monitor comum. */
export const PIXELS_DA_CAPTURA = [1920, 1080] as const;

export const telaDoArquivo = (arquivo: string): TelaDaCaptura | undefined =>
  CAPTURAS.find(c => c.arquivo === arquivo)?.tela;

export const NOME_DA_FERRAMENTA: Record<Ferramenta, string> = {
  vscode: 'Visual Studio Code',
  figma: 'Figma',
};

/* ── Que slide é de qual ferramenta ─────────────────────────────────────── */

/**
 * O título nomeia o VS Code? "Visual Studio" sozinho não conta: é outro
 * programa, maior, da mesma empresa — e é a confusão que a teoria nomeia.
 */
const nomeiaVsCode = (t: string) => /\b(visual studio code|vs ?code)\b/.test(t);
const nomeiaFigma = (t: string) => /\bfigma\b/.test(t);
const nomeiaSoVisualStudio = (t: string) => /\bvisual studio\b/.test(t) && !nomeiaVsCode(t);

const FERRAMENTAS: readonly Ferramenta[] = ['vscode', 'figma'];

const NOMEIA: Record<Ferramenta, (titulo: string) => boolean> = { vscode: nomeiaVsCode, figma: nomeiaFigma };
const OUTRA: Record<Ferramenta, Ferramenta> = { vscode: 'figma', figma: 'vscode' };

/**
 * O slide de uma ferramenta: o primeiro cujo título a nomeia, e só a ela.
 *
 * O título que nomeia as duas — "VS Code e Figma" — é a capa, e não o slide
 * de nenhuma: "um slide por ferramenta" é o que o requisito pede.
 */
export function slideDa(ap: Apresentacao, f: Ferramenta): Slide | undefined {
  return ap.slides.find(s => {
    const t = normalizar(s.titulo);
    return NOMEIA[f](t) && !NOMEIA[OUTRA[f]](t);
  });
}

/* ── A tela de cada slide ───────────────────────────────────────────────── */

const telasDo = (s: Slide) => s.imagens.map(i => telaDoArquivo(i.legenda)).filter(Boolean) as TelaDaCaptura[];

/** O slide tem a tela da ferramenta dele, e nenhuma outra? Sem imagem, não respondeu. */
export function telaConfere(s: Slide | undefined, f: Ferramenta): boolean | undefined {
  if (!s) return undefined;
  const telas = telasDo(s);
  if (!telas.length) return undefined;
  return telas.every(t => t === f);
}

/* ── A função de cada uma ───────────────────────────────────────────────── */

/** Uma frase que diga para que se usa: menos que isto é rótulo, e não função. */
export const PALAVRAS_DA_FUNCAO = 8;

/*
  O trabalho de cada ferramenta, nas palavras que alguém usaria para contá-lo.

  São raízes, e não palavras inteiras: "desenho", "desenhar", "desenha" são o
  mesmo trabalho. E nenhuma raiz é das duas — "tela" ficou com o Figma porque é
  ele que desenha as telas; quem escreve "o código da tela" no slide do VS Code
  já disse "código".
*/
const RAIZES_DA_FUNCAO: Record<Ferramenta, readonly string[]> = {
  vscode: ['codig', 'program', 'html', 'css', 'javascript', 'editor', 'edita', 'tag', 'escrev', 'digit'],
  figma: ['desenh', 'layout', 'tela', 'prototip', 'design', 'interface', 'prancha', 'visual'],
};

const palavrasDo = (s: Slide) => normalizar(s.topicos.join(' ')).split(' ').filter(Boolean);

export function explicaAFuncao(s: Slide | undefined, f: Ferramenta): boolean | undefined {
  if (!s) return undefined;
  const palavras = palavrasDo(s);
  if (!palavras.length) return undefined;
  if (palavras.length < PALAVRAS_DA_FUNCAO) return false;
  return palavras.some(p => RAIZES_DA_FUNCAO[f].some(r => p.startsWith(r)));
}

/**
 * O mesmo corpo nos dois slides não explica nenhum dos dois.
 *
 * Uma frase que conta as duas ferramentas passa nas raízes de cada uma, e
 * copiada para os dois slides fecharia a tarefa sem que nenhum slide dissesse
 * a função da ferramenta dele. Por isso o segundo corpo igual não conta.
 */
export function corposIguais(ap: Apresentacao): boolean {
  const [a, b] = FERRAMENTAS.map(f => slideDa(ap, f));
  if (!a || !b || a === b) return false;
  const corpo = (s: Slide) => normalizar(s.topicos.join(' '));
  return corpo(a) !== '' && corpo(a) === corpo(b);
}

const funcaoDe = (ap: Apresentacao, f: Ferramenta): boolean | undefined => {
  const r = explicaAFuncao(slideDa(ap, f), f);
  return r && f === 'figma' && corposIguais(ap) ? false : r;
};

/* ── A apresentação de partida ──────────────────────────────────────────── */

/**
 * Ela chega com a capa e mais nada. A capa nomeia as duas ferramentas, e por
 * isso não é slide de nenhuma: quem escreve o resto descobre por que um título
 * que fala das duas não serve a uma.
 */
export const APRESENTACAO_INICIAL: Apresentacao = {
  modelo: 'facetas',
  mestre: mestreDoModelo('facetas'),
  slides: [
    {
      id: 'capa', titulo: 'VS Code e Figma: as ferramentas de um site',
      topicos: ['Clube Pioneiros — Web Designer'], layout: 'titulo',
      imagens: [], imagensAlinhadas: false, video: 'nenhuma', audio: 'nenhuma',
      notas: '', caixas: [],
    },
  ],
  pdf: null,
};

/* ── O que se viu ────────────────────────────────────────────────────────── */

/**
 * O retrato do que foi apresentado. Apresentar uma versão e mudar depois
 * deixa de valer, como o PDF que congela na AP044: quem apresenta à
 * liderança mostra a versão que vai entregar.
 */
export const impressaoDaApresentacao = (ap: Apresentacao) => JSON.stringify(
  ap.slides.map(s => [s.titulo, s.topicos, s.imagens.map(i => i.legenda)]),
);

export interface ContextoDaApresentacao {
  ap: Apresentacao;
  /** O retrato da última apresentação que foi do primeiro slide ao último. */
  apresentada: string | null;
}

/* ── As tarefas ──────────────────────────────────────────────────────────── */

export interface MetaDaApresentacao {
  id: string;
  titulo: string;
  detalhe: (c: ContextoDaApresentacao) => string;
  onde: string;
  passos: string[];
  andamento?: (c: ContextoDaApresentacao) => string;
  dicas?: (c: ContextoDaApresentacao) => string[];
  feita: (c: ContextoDaApresentacao) => boolean;
}

function metaDoSlide(f: Ferramenta): MetaDaApresentacao {
  const nome = NOME_DA_FERRAMENTA[f];
  return {
    id: `slide-do-${f}`,
    titulo: `Um slide para o ${nome}`,
    detalhe: ({ ap }) => {
      if (f === 'vscode' && ap.slides.some(s => nomeiaSoVisualStudio(normalizar(s.titulo)))) {
        return 'Um título diz "Visual Studio", sem o Code: esse é outro programa, maior, da mesma empresa.';
      }
      if (ap.slides.some(s => { const t = normalizar(s.titulo); return NOMEIA[f](t) && NOMEIA[OUTRA[f]](t); })
        && !slideDa(ap, f)) {
        return `O único título que cita o ${nome} cita também a outra ferramenta. Um slide para cada uma.`;
      }
      return `Um slide novo com o nome "${nome}" no título — e só ele.`;
    },
    onde: 'Página Inicial › Novo Slide',
    passos: [
      'Na guia Página Inicial, clique em Novo Slide e escolha Título e Conteúdo.',
      `Clique no título do slide novo e escreva "${nome}".`,
      'Um slide por ferramenta: o título que fala das duas é a capa, e não serve a nenhuma.',
    ],
    feita: ({ ap }) => !!slideDa(ap, f),
  };
}

export const METAS_DA_APRESENTACAO: MetaDaApresentacao[] = [
  metaDoSlide('vscode'),
  metaDoSlide('figma'),
  {
    id: 'telas',
    titulo: 'A tela certa em cada slide',
    detalhe: ({ ap }) => {
      if (!slideDa(ap, 'vscode') || !slideDa(ap, 'figma')) return 'Primeiro os dois slides; depois a tela de cada um.';
      return 'Cada slide com a captura da ferramenta dele, e só ela. O nome do arquivo não diz qual é: olhe a tela.';
    },
    onde: 'Inserir › Imagens',
    passos: [
      'Vá ao slide de uma das ferramentas.',
      'Na guia Inserir, clique em Imagens: a pasta Imagens abre com quatro capturas de tela.',
      'Olhe cada miniatura. O VS Code tem a pasta do projeto na lateral e o código colorido; o Figma tem as camadas à esquerda e as telas desenhadas no meio.',
      'Escolha a captura e clique em Inserir. Errou? Clique na imagem do slide e aperte Delete.',
      'Faça o mesmo no slide da outra ferramenta.',
    ],
    andamento: ({ ap }) => andamentoDaClassificacao(FERRAMENTAS.map(f => telaConfere(slideDa(ap, f), f))),
    dicas: ({ ap }) => dicasDaClassificacao(FERRAMENTAS.map(f => [
      telaConfere(slideDa(ap, f), f),
      f === 'vscode'
        ? 'A tela no slide do VS Code é a de um editor leve, com a pasta do projeto na lateral, ou a de um programa cheio de barras e janelas — ou de um que não colore nada?'
        : 'A tela no slide do Figma mostra código escrito, ou telas desenhadas com a lista de camadas ao lado?',
    ] as const)),
    feita: ({ ap }) => FERRAMENTAS.every(f => telaConfere(slideDa(ap, f), f) === true),
  },
  {
    id: 'funcao',
    titulo: 'A função de cada uma, em frases suas',
    detalhe: ({ ap }) => {
      const curtos = FERRAMENTAS.filter(f => {
        const s = slideDa(ap, f);
        return s && palavrasDo(s).length > 0 && palavrasDo(s).length < PALAVRAS_DA_FUNCAO;
      });
      if (corposIguais(ap)) return 'Os dois slides têm o mesmo corpo. Cada um diz a função da ferramenta dele.';
      if (curtos.length) {
        return `O corpo do slide do ${NOME_DA_FERRAMENTA[curtos[0]]} ainda é um rótulo: uma frase inteira dizendo o que se faz nele.`;
      }
      return 'No corpo de cada slide, para que a ferramenta serve: o que se faz nela, e em que momento do site.';
    },
    onde: 'O corpo do slide',
    passos: [
      'Clique no corpo do slide, embaixo do título.',
      `Escreva uma frase de pelo menos ${PALAVRAS_DA_FUNCAO} palavras dizendo o que se faz nessa ferramenta.`,
      'Pense no caminho de um site: em qual das duas se desenha, e em qual se escreve?',
      '"É um programa legal" não diz função nenhuma; "Nele eu escrevo o HTML da página" diz.',
    ],
    andamento: ({ ap }) => andamentoDaClassificacao(FERRAMENTAS.map(f => funcaoDe(ap, f))),
    dicas: ({ ap }) => dicasDaClassificacao(FERRAMENTAS.map(f => [
      funcaoDe(ap, f),
      f === 'vscode'
        ? 'O corpo do slide do VS Code diz o que se faz nele? Pergunte-se o que sai dele no fim do dia.'
        : 'O corpo do slide do Figma diz o que se faz nele? Pense no que existe antes de a primeira linha de código ser escrita.',
    ] as const)),
    feita: ({ ap }) => FERRAMENTAS.every(f => funcaoDe(ap, f) === true),
  },
  {
    id: 'apresentar',
    titulo: 'Apresentar do começo ao fim',
    detalhe: ({ ap, apresentada }) => {
      if (!slideDa(ap, 'vscode') || !slideDa(ap, 'figma')) return 'Quando os dois slides existirem, apresente do primeiro ao último.';
      if (apresentada) return 'A apresentação mudou depois da última vez que você a passou: apresente de novo a versão de agora.';
      return 'Do primeiro slide ao último, em tela cheia, como vai ser na frente da liderança.';
    },
    onde: 'Apresentação de Slides › Do Começo (F5)',
    passos: [
      'Aperte F5, ou vá em Apresentação de Slides › Do Começo.',
      'Passe os slides com a seta para a direita ou o espaço, até o último.',
      'Leia cada um como se a plateia estivesse ali: a tela se reconhece? A frase diz para que serve?',
      'Mudou alguma coisa depois? Apresente de novo: vale a versão que você vai mostrar.',
    ],
    feita: ({ ap, apresentada }) =>
      !!slideDa(ap, 'vscode') && !!slideDa(ap, 'figma') && apresentada === impressaoDaApresentacao(ap),
  },
];
