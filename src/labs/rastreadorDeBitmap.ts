import { suavizar, simplificar } from './ferramentasVetoriais';
import { areaComSinal, contornoDoPoligono, type Contorno, type Ponto } from './vetor';

/*
 * O rastreador de bitmap: a foto entra como pontos e sai como manchas de cor
 * chapada, que é o "Vetorizar bitmap" do Inkscape e o "Rastreamento de
 * imagem" do Illustrator.
 *
 * Roda no navegador de quem estuda, e não manda nada a lugar nenhum: a foto
 * é o rosto de alguém. Por isso ele é escrito aqui, em contas puras sobre os
 * bytes da imagem, e se testa sem navegador nenhum.
 *
 * São os três controles que a lição ensina, e cada um muda o resultado do
 * jeito que ela diz:
 *
 * - **cores**: a foto é reduzida a essa quantidade de cores (k-médias). Poucas
 *   dão formas grandes e simples; muitas, formas pequenas e um arquivo pesado;
 * - **suavização**: arredonda o serrilhado dos pixels da borda — com zero, o
 *   contorno segue a escadinha;
 * - **manchas**: descarta as regiões menores que esse número de pixels, que só
 *   seriam sujeira.
 *
 * As manchas se empilham da cor mais clara para a mais escura, cada uma
 * cobrindo tudo o que é tão escuro quanto ela. É o modo empilhado dos
 * rastreadores: sem ele, a borda entre duas cores sairia com uma fresta
 * branca de meio pixel, porque dois contornos vizinhos nunca coincidem depois
 * de alisados.
 */

/** Os pontos da imagem, como o canvas os devolve: quatro bytes por ponto, RGBA. */
export interface Imagem { largura: number; altura: number; dados: Uint8ClampedArray }

export interface OpcoesDoRastreio {
  cores: number;
  /** De 0 a 10. */
  suavizacao: number;
  /** Em pixels da imagem: as regiões menores somem. */
  manchas: number;
}

export const OPCOES_PADRAO: OpcoesDoRastreio = { cores: 8, suavizacao: 2, manchas: 0 };

/** Uma camada do resultado: a cor e os contornos dela, em pixels da imagem. */
export interface Camada { cor: string; contornos: Contorno[] }

type Rgb = [number, number, number];

const luminancia = ([r, g, b]: Rgb) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const hex = ([r, g, b]: Rgb) => `#${[r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`.toUpperCase();

/** Os pontos como cor sólida: o transparente vira branco, que é o papel atrás. */
function pontos(img: Imagem): Rgb[] {
  const ps: Rgb[] = [];
  for (let i = 0; i < img.largura * img.altura; i++) {
    const a = img.dados[i * 4 + 3] / 255;
    ps.push([0, 1, 2].map(c => img.dados[i * 4 + c] * a + 255 * (1 - a)) as Rgb);
  }
  return ps;
}

/**
 * A paleta de k cores e a cor de cada ponto.
 *
 * Os centros começam nos quantis de luminosidade, e não sorteados: a mesma
 * foto com os mesmos controles dá sempre o mesmo desenho, que é o que deixa
 * comparar "4 cores" com "6 cores" mudando uma coisa só.
 */
export function quantizar(img: Imagem, k: number): { paleta: Rgb[]; indices: Uint8Array } {
  const ps = pontos(img);
  const n = ps.length;
  const indices = new Uint8Array(n);
  if (n === 0) return { paleta: [], indices };
  const ordem = ps.map((p, i) => [luminancia(p), i] as const).sort((a, b) => a[0] - b[0]);
  let centros: Rgb[] = Array.from({ length: k }, (_, j) => [...ps[ordem[Math.min(n - 1, Math.floor(((j + 0.5) / k) * n))][1]]] as Rgb);
  for (let volta = 0; volta < 12; volta++) {
    const soma = centros.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < n; i++) {
      let melhor = 0;
      let dist = Infinity;
      for (let j = 0; j < centros.length; j++) {
        const d = (ps[i][0] - centros[j][0]) ** 2 + (ps[i][1] - centros[j][1]) ** 2 + (ps[i][2] - centros[j][2]) ** 2;
        if (d < dist) { dist = d; melhor = j; }
      }
      indices[i] = melhor;
      const s = soma[melhor];
      s[0] += ps[i][0]; s[1] += ps[i][1]; s[2] += ps[i][2]; s[3]++;
    }
    centros = centros.map((c, j) => (soma[j][3] === 0 ? c : [soma[j][0] / soma[j][3], soma[j][1] / soma[j][3], soma[j][2] / soma[j][3]]));
  }
  /* Só as cores que algum ponto usa, da mais clara para a mais escura. */
  const usadas = [...new Set(indices)].sort((a, b) => luminancia(centros[b]) - luminancia(centros[a]));
  const nova = new Map(usadas.map((j, posicao) => [j, posicao]));
  for (let i = 0; i < n; i++) indices[i] = nova.get(indices[i])!;
  return { paleta: usadas.map(j => centros[j]), indices };
}

/**
 * Tira as regiões pequenas da máscara, e tapa os furos pequenos dela.
 *
 * As duas coisas, e não só a primeira: um ponto claro solto no meio do cabelo
 * é tão sujeira quanto um ponto escuro solto na testa, e sobraria como um
 * furinho na mancha de cima.
 */
export function semManchas(mascara: Uint8Array, largura: number, altura: number, minimo: number): Uint8Array {
  if (minimo <= 1) return mascara;
  const m = Uint8Array.from(mascara);
  for (const valor of [1, 0]) {
    const visto = new Uint8Array(m.length);
    for (let inicio = 0; inicio < m.length; inicio++) {
      if (visto[inicio] || m[inicio] !== valor) continue;
      const regiao: number[] = [];
      let tocaBorda = false;
      const fila = [inicio];
      visto[inicio] = 1;
      while (fila.length > 0) {
        const i = fila.pop()!;
        regiao.push(i);
        const [x, y] = [i % largura, Math.floor(i / largura)];
        if (x === 0 || y === 0 || x === largura - 1 || y === altura - 1) tocaBorda = true;
        for (const [vx, vy] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
          if (vx < 0 || vy < 0 || vx >= largura || vy >= altura) continue;
          const j = vy * largura + vx;
          if (!visto[j] && m[j] === valor) { visto[j] = 1; fila.push(j); }
        }
      }
      /* O furo que toca a borda é o fundo da foto, e não furo. */
      if (regiao.length < minimo && (valor === 1 || !tocaBorda)) for (const i of regiao) m[i] = 1 - valor;
    }
  }
  return m;
}

/**
 * Os contornos da máscara, pela borda dos pixels.
 *
 * Cada lado de um ponto pintado que encosta num ponto vazio é uma aresta, e as
 * arestas andam com a tinta à direita. Onde duas regiões se tocam só pela
 * quina, o caminho vira para dentro da tinta, e elas saem separadas: é a
 * vizinhança de quatro, a mesma das manchas. Os furos saem como contornos no
 * sentido contrário, e a regra par-ímpar os desenha vazados.
 */
export function contornosDaMascara(mascara: Uint8Array, largura: number, altura: number): Ponto[][] {
  const pintado = (x: number, y: number) => x >= 0 && y >= 0 && x < largura && y < altura && mascara[y * largura + x] === 1;
  type Aresta = { x: number; y: number; dx: number; dy: number; usada: boolean };
  const saindoDe = new Map<number, Aresta[]>();
  const chave = (x: number, y: number) => y * (largura + 1) + x;
  const por = (x: number, y: number, dx: number, dy: number) => {
    const a = { x, y, dx, dy, usada: false };
    const k = chave(x, y);
    const lista = saindoDe.get(k);
    if (lista) lista.push(a); else saindoDe.set(k, [a]);
  };
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      if (!pintado(x, y)) continue;
      if (!pintado(x, y - 1)) por(x, y, 1, 0);
      if (!pintado(x + 1, y)) por(x + 1, y, 0, 1);
      if (!pintado(x, y + 1)) por(x + 1, y + 1, -1, 0);
      if (!pintado(x - 1, y)) por(x, y + 1, 0, -1);
    }
  }
  const lacos: Ponto[][] = [];
  for (const lista of saindoDe.values()) {
    for (const primeira of lista) {
      if (primeira.usada) continue;
      const laco: Ponto[] = [];
      let a: Aresta | undefined = primeira;
      while (a && !a.usada) {
        a.usada = true;
        laco.push({ x: a.x, y: a.y });
        const [fx, fy] = [a.x + a.dx, a.y + a.dy];
        const livres: Aresta[] = (saindoDe.get(chave(fx, fy)) ?? []).filter(b => !b.usada);
        /* Direita, em frente, esquerda: virar para dentro da tinta. */
        const direita: [number, number] = [-a.dy, a.dx];
        const frente: [number, number] = [a.dx, a.dy];
        a = livres.find(b => b.dx === direita[0] && b.dy === direita[1])
          ?? livres.find(b => b.dx === frente[0] && b.dy === frente[1])
          ?? livres[0];
      }
      lacos.push(soCantos(laco));
    }
  }
  return lacos.filter(l => l.length >= 3);
}

/** Tira os pontos no meio de uma reta: a borda de pixels é feita de muitos. */
function soCantos(laco: Ponto[]): Ponto[] {
  const n = laco.length;
  return laco.filter((p, i) => {
    const [a, b] = [laco[(i - 1 + n) % n], laco[(i + 1) % n]];
    return (p.x - a.x) * (b.y - p.y) - (p.y - a.y) * (b.x - p.x) !== 0;
  });
}

/** Simplificar um laço fechado: parte em dois pelos pontos mais distantes, e simplifica cada metade. */
function simplificarLaco(laco: Ponto[], tolerancia: number): Ponto[] {
  if (laco.length <= 4 || tolerancia <= 0) return laco;
  let longe = 0;
  for (let i = 1; i < laco.length; i++) {
    if (Math.hypot(laco[i].x - laco[0].x, laco[i].y - laco[0].y) > Math.hypot(laco[longe].x - laco[0].x, laco[longe].y - laco[0].y)) longe = i;
  }
  const ida = simplificar(laco.slice(0, longe + 1), tolerancia);
  const volta = simplificar([...laco.slice(longe), laco[0]], tolerancia);
  return [...ida, ...volta.slice(1, -1)];
}

/** A foto em manchas: uma camada por cor, da mais clara, que fica embaixo, para a mais escura. */
export function rastrear(img: Imagem, opcoes: OpcoesDoRastreio): Camada[] {
  const k = Math.max(2, Math.min(16, Math.round(opcoes.cores)));
  const { paleta, indices } = quantizar(img, k);
  const tolerancia = opcoes.suavizacao <= 0 ? 0 : 0.3 + opcoes.suavizacao * 0.15;
  return paleta.flatMap((cor, nivel) => {
    const mascara = new Uint8Array(indices.length);
    for (let i = 0; i < indices.length; i++) mascara[i] = indices[i] >= nivel ? 1 : 0;
    const limpa = nivel === 0 ? mascara : semManchas(mascara, img.largura, img.altura, opcoes.manchas);
    const contornos = contornosDaMascara(limpa, img.largura, img.altura)
      .map(l => simplificarLaco(l, tolerancia))
      .filter(l => l.length >= 3 && Math.abs(areaComSinal(l)) >= 1)
      .map(l => (opcoes.suavizacao > 0 ? suavizar(l, true) : contornoDoPoligono(l)));
    return contornos.length > 0 ? [{ cor: hex(cor), contornos }] : [];
  });
}
