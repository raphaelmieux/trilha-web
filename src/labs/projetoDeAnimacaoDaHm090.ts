/**
 * O projeto de animação digital da HM090 — requisito 13.4.
 *
 * "Fazer um projeto digital de animação digital, 100% de sua autoria." Aqui a
 * animação é a de quadro a quadro, a mais antiga e a que se faz sem saber
 * nada além de desenhar: uma folha depois da outra, cada uma um pouco
 * diferente, passando rápido. É o que o animador em `animacao.ts` desenha.
 *
 * ── O que se confere ─────────────────────────────────────────────────────
 * - doze quadros desenhados, que a 12 por segundo é um segundo de animação, e
 *   nenhum em branco: o quadro vazio pisca na tela como uma folha que caiu;
 * - cada quadro muda alguma coisa do anterior. Duplicar o quadro é o começo
 *   do próximo, e não ele inteiro, e doze cópias de um desenho são um
 *   desenho, e não uma animação;
 * - a casca de cebola foi usada em três quadros pelo menos: é ver o quadro de
 *   antes clarinho embaixo que deixa acertar o passo seguinte, e é a
 *   ferramenta que faz a animação quadro a quadro ser possível à mão;
 * - quem fez assistiu ao que fez tocando, uma volta inteira;
 * - o GIF exportado é o da versão final. Mexer depois de exportar deixa o
 *   arquivo baixado com a versão velha, e a tarefa volta a pedir;
 * - e a obra tem dono, nome e uma frase do que se move nela.
 *
 * ── A comparação é da folha, e não dos gestos ────────────────────────────
 * Dois quadros com gestos diferentes podem dar a mesma imagem — um traço
 * apagado pela borracha inteiro —, e é a imagem que aparece na tela. Por isso
 * "muda" compara a folha pintada, ponto a ponto.
 */

import {
  coresUsadas, folhaDoQuadro, folhaEmBranco, folhasIguais, quadroEmBranco, type Animacao,
} from './animacao';

/* Forma que vai para o rascunho é `type`, e não `interface`: é a regra do jsonb. */
export type ContextoDaAnimacao = {
  animacao: Animacao;
  /** Os quadros, pelo id, em que se desenhou com a casca de cebola ligada e um quadro antes para ver. */
  comCebola: string[];
  /** Assistiu à animação tocando uma volta inteira. */
  tocou: boolean;
  /** Conta cada mudança da animação; o GIF exportado guarda a conta de quando saiu. */
  versao: number;
  exportada: number | null;
  nomeDoArquivo: string;
  minha: boolean;
  titulo: string;
  sobre: string;
};

export const QUADROS_PEDIDOS = 12;
export const QUADROS_COM_CEBOLA = 3;
export const PALAVRAS_DO_SOBRE = 12;

export function contextoInicial(): ContextoDaAnimacao {
  return {
    animacao: { qps: 12, quadros: [quadroEmBranco()] },
    comCebola: [], tocou: false, versao: 0, exportada: null, nomeDoArquivo: '',
    minha: false, titulo: '', sobre: '',
  };
}

const palavras = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
const letras = (s: string) => s.normalize('NFD').replace(/[^a-zA-Z]/g, '').length;
const plural = (n: number, um: string, varios: string) => (n === 1 ? um : varios);

/** Os quadros em branco, pela posição contada de 1. */
export function quadrosEmBranco(a: Animacao): number[] {
  return a.quadros.flatMap((q, k) => (folhaEmBranco(folhaDoQuadro(q)) ? [k + 1] : []));
}

/** Os quadros iguais ao anterior, pela posição contada de 1. */
export function quadrosRepetidos(a: Animacao): number[] {
  const iguais: number[] = [];
  for (let k = 1; k < a.quadros.length; k++) {
    if (folhasIguais(folhaDoQuadro(a.quadros[k]), folhaDoQuadro(a.quadros[k - 1]))) iguais.push(k + 1);
  }
  return iguais;
}

export const quadrosComCebola = (ctx: ContextoDaAnimacao) => {
  const ids = new Set(ctx.animacao.quadros.slice(1).map(q => q.id));
  return ctx.comCebola.filter(id => ids.has(id)).length;
};

const partesDoCaderno = (ctx: ContextoDaAnimacao) => [
  { ok: ctx.minha, falta: 'No caderno, marque que foi você quem desenhou cada quadro: é a declaração que nenhum programa faz por ninguém.' },
  { ok: letras(ctx.titulo) >= 2, falta: 'Dê um nome à animação, no caderno. Obra sem nome é "aquela do boneco que pula".' },
  { ok: palavras(ctx.sobre).length >= PALAVRAS_DO_SOBRE, falta: `Conte em pelo menos ${PALAVRAS_DO_SOBRE} palavras o que se move e por que você escolheu essa velocidade.` },
];

export interface MetaDaAnimacao {
  id: string;
  titulo: string;
  passos: string[];
  feita: (ctx: ContextoDaAnimacao) => boolean;
  andamento?: (ctx: ContextoDaAnimacao) => string | undefined;
  dicas?: (ctx: ContextoDaAnimacao) => string[];
}

export const METAS_DA_ANIMACAO: MetaDaAnimacao[] = [
  {
    id: 'quadros',
    titulo: `Desenhar ${QUADROS_PEDIDOS} quadros, nenhum em branco`,
    passos: [
      'Desenhe o primeiro quadro com o Pincel (B): o boneco, a bola, o que vai se mover.',
      'Na linha do tempo, embaixo, use Duplicar para copiar o quadro, e mude a cópia um pouquinho.',
      `Repita até ter ${QUADROS_PEDIDOS} quadros. A 12 quadros por segundo, isso é um segundo de animação.`,
      'Quadro que sobrou em branco se exclui com o botão Excluir da linha do tempo.',
    ],
    feita: ctx => ctx.animacao.quadros.length >= QUADROS_PEDIDOS && quadrosEmBranco(ctx.animacao).length === 0,
    andamento: ctx => {
      const brancos = quadrosEmBranco(ctx.animacao).length;
      const desenhados = ctx.animacao.quadros.length - brancos;
      return brancos ? `${desenhados} ${plural(desenhados, 'desenhado', 'desenhados')} — ${brancos} em branco` : `${desenhados} de ${QUADROS_PEDIDOS} desenhados`;
    },
    dicas: ctx => {
      const brancos = quadrosEmBranco(ctx.animacao);
      const faltam = QUADROS_PEDIDOS - (ctx.animacao.quadros.length - brancos.length);
      return [
        ...brancos.map(n => `O quadro ${n} está em branco: na animação ele pisca como uma folha vazia. Desenhe nele ou exclua-o.`),
        ...(faltam > 0 ? [`${plural(faltam, 'Falta 1 quadro', `Faltam ${faltam} quadros`)}. O caminho mais curto é Duplicar o último e mexer no que deve andar.`] : []),
      ];
    },
  },
  {
    id: 'muda',
    titulo: 'Mudar alguma coisa de um quadro para o outro',
    passos: [
      'Duplicar dá um quadro igual ao anterior: é o começo, e não o quadro pronto.',
      'Na cópia, apague com a Borracha (E) o que vai se mover e desenhe de novo um pouco adiante.',
      'Mudança pequena dá movimento suave; mudança grande dá um pulo.',
    ],
    feita: ctx => ctx.animacao.quadros.length >= QUADROS_PEDIDOS && quadrosRepetidos(ctx.animacao).length === 0,
    andamento: ctx => {
      const iguais = quadrosRepetidos(ctx.animacao).length;
      if (iguais) return `${iguais} ${plural(iguais, 'quadro igual', 'quadros iguais')} ao anterior`;
      const mudam = Math.max(0, ctx.animacao.quadros.length - 1);
      return `${Math.min(mudam, QUADROS_PEDIDOS - 1)} de ${QUADROS_PEDIDOS - 1} trocas de quadro mudam`;
    },
    dicas: ctx => quadrosRepetidos(ctx.animacao).map(n =>
      `O quadro ${n} está igual ao ${n - 1}. Na tela ele parece um engasgo: mexa no que deveria andar.`),
  },
  {
    id: 'cebola',
    titulo: 'Desenhar com a casca de cebola ligada',
    passos: [
      'Ligue a Casca de cebola na linha do tempo, ou em Exibir › Casca de cebola.',
      'O quadro anterior aparece clarinho em vermelho embaixo do que você desenha, e o seguinte em verde.',
      `Desenhe por cima dele em pelo menos ${QUADROS_COM_CEBOLA} quadros: é por ele que se acerta o tamanho do passo.`,
    ],
    feita: ctx => quadrosComCebola(ctx) >= QUADROS_COM_CEBOLA,
    andamento: ctx => `${Math.min(quadrosComCebola(ctx), QUADROS_COM_CEBOLA)} de ${QUADROS_COM_CEBOLA} quadros`,
  },
  {
    id: 'tocar',
    titulo: 'Assistir à animação tocando, uma volta inteira',
    passos: [
      'Aperte Reproduzir na linha do tempo, ou Controlar › Reproduzir (Enter).',
      'Deixe passar do último quadro de volta ao primeiro: é tocando que se vê o quadro que pula.',
      'Se ficou rápido ou devagar demais, troque a Velocidade ao lado.',
    ],
    feita: ctx => ctx.tocou,
  },
  {
    id: 'exportar',
    titulo: 'Exportar o GIF da versão final',
    passos: [
      'Abra Arquivo › Exportar GIF animado….',
      'Dê um nome ao arquivo e aperte Exportar: o GIF se baixa para o seu aparelho.',
      'Se mexer na animação depois, exporte de novo: o arquivo baixado não muda sozinho.',
    ],
    feita: ctx => ctx.exportada !== null && ctx.exportada === ctx.versao && ctx.animacao.quadros.length >= QUADROS_PEDIDOS,
    dicas: ctx => (ctx.exportada !== null && ctx.exportada !== ctx.versao
      ? ['Você mexeu na animação depois de exportar: o arquivo baixado ficou com a versão antiga. Exporte de novo.']
      : []),
  },
  {
    id: 'caderno',
    titulo: 'Assinar e contar a obra no caderno',
    passos: [
      'Abra o caderno pelo botão ao lado.',
      'Marque que foi você quem desenhou cada quadro, e dê um nome à animação.',
      `Conte em pelo menos ${PALAVRAS_DO_SOBRE} palavras o que se move e por que essa velocidade.`,
    ],
    feita: ctx => partesDoCaderno(ctx).every(p => p.ok),
    andamento: ctx => `${partesDoCaderno(ctx).filter(p => p.ok).length} de 3 conferem`,
    dicas: ctx => partesDoCaderno(ctx).filter(p => !p.ok).map(p => p.falta),
  },
];

/** O que vai na entrega: as medidas, e não os desenhos, que ficam no GIF de quem fez. */
export function medidasDaAnimacao(ctx: ContextoDaAnimacao) {
  const a = ctx.animacao;
  return {
    quadros: a.quadros.length,
    qps: a.qps,
    segundos: Math.round((a.quadros.length / a.qps) * 10) / 10,
    comCebola: quadrosComCebola(ctx),
    cores: coresUsadas(a).length,
    titulo: ctx.titulo.trim(),
  };
}
