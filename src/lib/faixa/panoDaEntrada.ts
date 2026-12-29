import type { PecaDaFaixa } from './catalogoDaFaixa';

/*
  O pano que atravessa a tela de entrar: todas as peças da Faixa, cheias,
  passando devagar atrás do cartão.

  É decoração, e por isso mora fora do pacote de entrada (`PanoDaEntrada`
  chega por `lazy()`), mas a conta de onde cada peça vai é regra, e mora aqui,
  testável sem navegador.

  ── Duas peças de altura, no mínimo ───────────────────────────────────────
  O primeiro desenho tinha uma fileira só, e o dono da plataforma pediu o pano
  mais largo, com lugar para dois emblemas um embaixo do outro. O pano se
  enche em colunas: cada coluna empilha peças até a altura útil, e a altura
  útil é a de dois patches com a folga entre eles — os maiores da Faixa —,
  então qualquer par cabe. Os pins, pequenos, empilham quatro.

  ── Espalhadas, e não por material ────────────────────────────────────────
  São quinhentos e tantos pins e catorze patches. Intercalar por rodadas —
  um patch, três buttons, seis pins — esgota os patches na décima quarta
  rodada, e daí em diante são minutos de pano só de pins. Cada material se
  espalha pela fila inteira na proporção dele, e um emblema de trilha passa a
  cada poucas colunas do começo ao fim.

  ── A volta sem emenda ────────────────────────────────────────────────────
  O trilho corre da posição zero até a largura de todas as colunas, e então
  recomeça. Para o recomeço não se ver, as primeiras colunas se repetem no fim,
  o bastante para cobrir o trecho visível. Repetir a fila inteira, que é o
  truque de costume, dobraria as setecentas peças na página por nada.
*/

/** A altura em que cada material aparece no pano, em pixels de CSS. */
export function alturaNoPano(p: Pick<PecaDaFaixa, 'material' | 'h'>): number {
  switch (p.material) {
    case 'patch': return 92;
    case 'button-aureo': return 84;
    case 'button': return 68;
    case 'pin-curioso': return 52;
    case 'pin': return Math.round(30 + (p.h - 30) * 0.6);
  }
}

/** A folga entre peças da mesma coluna, e entre uma coluna e a seguinte. */
export const FOLGA_NO_PANO = 12;

/** Dois patches e a folga entre eles, que é a menor altura em que qualquer par cabe, e quatro pixels para o giro das peças não roçar a bainha. */
export const ALTURA_UTIL_DO_PANO = 2 * 92 + FOLGA_NO_PANO + 4;

/** O pano inteiro: a altura útil, as duas bainhas de 16 px e um respiro de 12 px junto de cada uma. */
export const ALTURA_DO_PANO = ALTURA_UTIL_DO_PANO + 2 * 16 + 2 * 12;

/** Quanto do começo se repete no fim: mais do que a diagonal de uma tela grande. */
export const VOLTA_MINIMA = 3200;

/** A largura de uma peça no pano, pela proporção dela. */
export function larguraNoPano(p: Pick<PecaDaFaixa, 'material' | 'w' | 'h'>): number {
  return Math.round(p.w * alturaNoPano(p) / p.h);
}

/**
 * A fila do pano: cada material espalhado pela fila inteira na proporção dele.
 *
 * A posição de uma peça é o meio do intervalo que ela ocupa no próprio
 * material — a terceira de catorze patches vai a 2,5/14 do caminho —, e a fila
 * é a ordem dessas posições. O empate cai na ordem dos materiais, para que a
 * fila seja a mesma em toda visita e em todo teste.
 */
export function filaDoPano<P extends Pick<PecaDaFaixa, 'material'>>(pecas: readonly P[]): P[] {
  const ordem = ['patch', 'button-aureo', 'button', 'pin-curioso', 'pin'] as const;
  const porMaterial = new Map<string, P[]>();
  for (const p of pecas) {
    const lista = porMaterial.get(p.material) ?? [];
    lista.push(p);
    porMaterial.set(p.material, lista);
  }
  return [...porMaterial.entries()]
    .flatMap(([material, lista]) => lista.map((p, i) => ({
      p, chave: (i + 0.5) / lista.length, desempate: ordem.indexOf(material as typeof ordem[number]),
    })))
    .sort((a, b) => a.chave - b.chave || a.desempate - b.desempate)
    .map(x => x.p);
}

export interface ColunaDoPano<P> {
  pecas: P[];
  /** A largura da peça mais larga da coluna. */
  largura: number;
}

/** Enche colunas de cima para baixo, até a altura útil, na ordem da fila. */
export function colunasDoPano<P extends Pick<PecaDaFaixa, 'material' | 'w' | 'h'>>(
  fila: readonly P[],
  alturaUtil = ALTURA_UTIL_DO_PANO,
): ColunaDoPano<P>[] {
  const colunas: ColunaDoPano<P>[] = [];
  let atual: ColunaDoPano<P> | null = null;
  let ocupado = 0;
  for (const p of fila) {
    const h = alturaNoPano(p);
    const precisa = atual && atual.pecas.length > 0 ? ocupado + FOLGA_NO_PANO + h : h;
    if (!atual || precisa > alturaUtil) {
      atual = { pecas: [], largura: 0 };
      colunas.push(atual);
      ocupado = 0;
    }
    ocupado = atual.pecas.length > 0 ? ocupado + FOLGA_NO_PANO + h : h;
    atual.pecas.push(p);
    atual.largura = Math.max(atual.largura, larguraNoPano(p));
  }
  return colunas;
}

/** A distância que o trilho anda numa volta: todas as colunas, com a folga depois de cada uma. */
export function larguraDaVolta(colunas: readonly ColunaDoPano<unknown>[]): number {
  return colunas.reduce((soma, c) => soma + c.largura + FOLGA_NO_PANO, 0);
}

/** As primeiras colunas, repetidas no fim até cobrir `minimo` pixels. */
export function colunasDaEmenda<P>(colunas: readonly ColunaDoPano<P>[], minimo = VOLTA_MINIMA): ColunaDoPano<P>[] {
  const emenda: ColunaDoPano<P>[] = [];
  let coberto = 0;
  for (const c of colunas) {
    if (coberto >= minimo) break;
    emenda.push(c);
    coberto += c.largura + FOLGA_NO_PANO;
  }
  return emenda;
}

/*
  A arte do pano é a miniatura, e não o PNG do certificado.

  `scripts/miniaturasDaFaixa.mjs` gera uma por arte no build, na mesma árvore
  de pastas, em WebP. As pastas que ele cobre são as que o catálogo usa, e
  `miniaturas.test.ts` confere as duas listas.
*/
export function miniaturaDe(arte: string): string {
  return arte.replace(/^assets\/([^/]+)\/(.+)\.png$/i, 'assets/miniaturas/$1/$2.webp');
}

/** O giro de cada peça é o da Faixa, mais contido: no pano em movimento, peça muito torta parece solta. */
export function giroNoPano(giro: number): number {
  return Math.max(-8, Math.min(8, giro));
}
