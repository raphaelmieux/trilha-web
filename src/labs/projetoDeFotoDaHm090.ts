/**
 * O projeto de fotografia digital da HM090 — requisito 13.2.
 *
 * "Fazer um projeto digital de fotografia digital, 100% de sua autoria." A
 * foto é da pessoa: ela a abre do próprio aparelho, e o tratamento acontece no
 * editor de foto da CC-DG003, o mesmo programa com outro arquivo.
 *
 * ── A foto não sai do navegador ──────────────────────────────────────────
 * É a decisão do rosto da HM079, pelo mesmo motivo: a foto de alguém é dado
 * pessoal, e o computador do clube é de todo mundo. Ela fica só na memória da
 * tela, não vira rascunho, e a entrega leva as medidas do que foi feito — o
 * tamanho, o enquadramento, o tratamento —, e não a foto. O instrutor a vê no
 * aparelho de quem fez, e o arquivo exportado se baixa para lá.
 *
 * ── O que se confere ─────────────────────────────────────────────────────
 * - a foto é de quem a abre, e quem aparece nela deixou: são as duas
 *   declarações que nenhum programa faz por ninguém;
 * - ela foi enquadrada — recortada ou endireitada — e tratada na luz ou na
 *   cor. O tratamento se mede comparando ponto a ponto com a foto de antes,
 *   pelo mapa da cena que o motor guarda: recortar muda o tamanho e o
 *   enquadramento, e não pode passar por tratar;
 * - a tratada foi exportada com outro nome, e a original continua na pasta:
 *   exportar por cima é perder a foto de verdade;
 * - e a obra tem nome e uma frase do que foi feito nela.
 */

import { aplicarMapa, MAPA_IDENTIDADE, pixel, type Imagem, type Mapa } from './raster';
import type { ArquivoDeImagem } from './formatosDeImagem';

export type ArquivoNaPasta = ArquivoDeImagem & { original: boolean };

export type QuemAparece = '' | 'ninguem' | 'com-licenca' | 'sem-licenca';

export const QUEM_APARECE: { id: Exclude<QuemAparece, ''>; nome: string }[] = [
  { id: 'ninguem', nome: 'Ninguém aparece na foto' },
  { id: 'com-licenca', nome: 'Aparece alguém, e a pessoa (ou os pais dela) deixou' },
  { id: 'sem-licenca', nome: 'Aparece alguém, e ainda não pedi licença' },
];

export interface ContextoDoProjetoDeFoto {
  /** A foto como foi aberta, para comparar. */
  original: Imagem | null;
  nomeOriginal: string;
  /** A imagem que o editor mostra agora. */
  atual: Imagem | null;
  pasta: ArquivoNaPasta[];
  minha: boolean;
  quemAparece: QuemAparece;
  titulo: string;
  sobre: string;
}

export const CONTEXTO_INICIAL: ContextoDoProjetoDeFoto = {
  original: null, nomeOriginal: '', atual: null, pasta: [], minha: false, quemAparece: '', titulo: '', sobre: '',
};

export const PALAVRAS_DO_SOBRE = 12;
/** Quanto a cor muda, em média, para contar como tratamento: menos que isso é ruído de reamostrar. */
export const DIFERENCA_DO_TRATAMENTO = 6;

const palavras = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

const mapaIgual = (m: Mapa, n: Mapa) =>
  (['a', 'b', 'c', 'd', 'e', 'f'] as const).every(k => Math.abs(m[k] - n[k]) < 1e-6);

/** Recortada ou endireitada: o tamanho mudou, ou a cena passou a ser vista de outro jeito. */
export function enquadrada(ctx: ContextoDoProjetoDeFoto): boolean {
  const { original: o, atual: a } = ctx;
  if (!o || !a) return false;
  return a.largura !== o.largura || a.altura !== o.altura || !mapaIgual(a.mapa, MAPA_IDENTIDADE);
}

/** O mapa ao contrário; `null` se ele achatar a imagem num ponto. */
export function inverso(m: Mapa): Mapa | null {
  const det = m.a * m.d - m.b * m.c;
  if (Math.abs(det) < 1e-12) return null;
  return {
    a: m.d / det, b: -m.b / det, c: -m.c / det, d: m.a / det,
    e: (m.c * m.f - m.d * m.e) / det, f: (m.b * m.e - m.a * m.f) / det,
  };
}

/**
 * Quanto a cor mudou, em média, em relação à foto de antes, ponto a ponto da
 * mesma cena. Cada ponto da foto de agora é levado à foto de antes pelo mapa:
 * recortar e girar não contam, só a luz e a cor.
 */
export function diferencaDeCor(original: Imagem, atual: Imagem, amostras = 24): number {
  /* O mapa leva a cena à imagem; para ir da foto de agora à de antes, desfaz-se
     o da de agora e aplica-se o da de antes. */
  const daCena = inverso(atual.mapa);
  if (!daCena) return 0;
  let soma = 0;
  let n = 0;
  for (let i = 0; i < amostras; i++) {
    for (let j = 0; j < amostras; j++) {
      const x = ((i + 0.5) / amostras) * atual.largura;
      const y = ((j + 0.5) / amostras) * atual.altura;
      const [cx, cy] = aplicarMapa(daCena, x, y);
      const [sx, sy] = aplicarMapa(original.mapa, cx, cy);
      if (sx < 0 || sy < 0 || sx >= original.largura || sy >= original.altura) continue;
      const [r1, g1, b1] = pixel(atual, Math.floor(x), Math.floor(y));
      const [r0, g0, b0] = pixel(original, Math.floor(sx), Math.floor(sy));
      soma += (Math.abs(r1 - r0) + Math.abs(g1 - g0) + Math.abs(b1 - b0)) / 3;
      n++;
    }
  }
  return n === 0 ? 0 : soma / n;
}

export const tratada = (ctx: ContextoDoProjetoDeFoto) =>
  !!ctx.original && !!ctx.atual && diferencaDeCor(ctx.original, ctx.atual) >= DIFERENCA_DO_TRATAMENTO;

/** A original continua na pasta, com o nome com que foi aberta. */
export const originalGuardada = (ctx: ContextoDoProjetoDeFoto) =>
  ctx.pasta.some(a => a.original && a.nome === ctx.nomeOriginal);

/** O que foi exportado com outro nome que o da original. */
export const exportadas = (ctx: ContextoDoProjetoDeFoto) =>
  ctx.pasta.filter(a => !a.original && a.nome !== ctx.nomeOriginal);

export interface MetaDaFoto {
  id: string;
  titulo: string;
  passos: string[];
  feita: (c: ContextoDoProjetoDeFoto) => boolean;
  dicas?: (c: ContextoDoProjetoDeFoto) => string[];
}

export const METAS_DA_FOTO: MetaDaFoto[] = [
  {
    id: 'foto',
    titulo: 'Abrir uma foto que você tirou',
    passos: [
      'Tire uma foto com o celular ou a câmera: um lugar, um objeto, a natureza, um momento do clube.',
      'Clique em Abrir a minha foto e escolha o arquivo.',
      'Marque a caixa que diz que foi você que tirou a foto.',
    ],
    feita: c => !!c.original && c.minha,
    dicas: c => (c.original && !c.minha ? ['A foto foi você que tirou? O projeto é 100% seu só se a foto também for.'] : []),
  },
  {
    id: 'licenca',
    titulo: 'Quem aparece na foto deixou',
    passos: [
      'Diga se aparece alguém na foto.',
      'Se aparece, peça licença à pessoa antes — e, se for criança, aos pais dela.',
    ],
    feita: c => !!c.original && (c.quemAparece === 'ninguem' || c.quemAparece === 'com-licenca'),
    dicas: c => (c.quemAparece === 'sem-licenca'
      ? ['Aparecer numa foto é escolha de quem aparece. Peça licença antes de seguir, ou use outra foto.']
      : []),
  },
  {
    id: 'enquadrar',
    titulo: 'Enquadrar: recortar ou endireitar',
    passos: [
      'Escolha a ferramenta Recortar (C) na coluna de ferramentas.',
      'No painel Recortar e endireitar, acerte o ângulo em Endireitar, se o horizonte estiver torto, e ajuste o quadro em volta do que importa.',
      'Aplique o recorte.',
    ],
    feita: enquadrada,
  },
  {
    id: 'tratar',
    titulo: 'Tratar a luz ou a cor',
    passos: [
      'No painel Ajustes, mexa na Exposição, no Contraste ou na Temperatura até a foto ficar como você quer.',
      'Clique em Aplicar ajustes.',
      'Tratar não é mentir: não apague nem acrescente coisas que mudam o que aconteceu.',
    ],
    feita: tratada,
  },
  {
    id: 'exportar',
    titulo: 'Exportar a foto tratada sem apagar a original',
    passos: [
      'Abra Arquivo › Exportar como… e escolha JPG.',
      'Dê ao arquivo um nome novo: com o nome da original, ela seria apagada.',
      'Depois, se quiser, baixe a foto tratada para o seu aparelho.',
    ],
    feita: c => exportadas(c).length > 0 && originalGuardada(c),
    dicas: c => (!originalGuardada(c) && c.original
      ? ['A original foi substituída: exportar com o nome dela escreve por cima. Abra a foto de novo e exporte com outro nome.']
      : []),
  },
  {
    id: 'sobre',
    titulo: 'Dar um nome à foto e dizer o que você fez',
    passos: [
      'Escreva um nome para a sua obra.',
      `Em pelo menos ${PALAVRAS_DO_SOBRE} palavras, diga o que você fotografou, o que mudou na foto e por quê.`,
    ],
    feita: c => c.titulo.trim().length >= 2 && palavras(c.sobre).length >= PALAVRAS_DO_SOBRE,
  },
];

/** O que a entrega leva: as medidas, e nunca a foto. */
export const medidasDoProjeto = (c: ContextoDoProjetoDeFoto) => ({
  titulo: c.titulo.trim(),
  sobre: c.sobre.trim(),
  largura: c.atual?.largura ?? 0,
  altura: c.atual?.altura ?? 0,
  enquadrada: enquadrada(c),
  diferenca: c.original && c.atual ? Math.round(diferencaDeCor(c.original, c.atual)) : 0,
  exportadas: exportadas(c).map(a => a.nome),
});
