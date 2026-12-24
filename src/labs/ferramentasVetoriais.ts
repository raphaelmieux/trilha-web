/**
 * As contas das ferramentas de desenho que não cabem numa forma pronta: o
 * traço à mão livre, a curva que passa pelos pontos, o polígono e a estrela,
 * girar, refletir e escalar em volta do centro, cortar um caminho num nó,
 * apagar com a borracha e encaixar nas guias.
 *
 * Moram fora de `editorDeDesign.tsx` porque são geometria, e geometria se
 * confere sem tela: o lápis que entregasse quarenta nós por traço, ou a
 * borracha que apagasse a forma inteira com uma passada na beirada, estariam
 * errados do mesmo jeito no navegador e no teste.
 */

import {
  achatar, booleana, contornoDoPoligono, escalar, unirTodos, areaPintada, caixaDosPontos,
  type Contorno, type No, type Ponto, type Caixa,
} from './vetor';
import { comCaixaRefeita, emCaminho, caixaDe, type Caminho, type Objeto, type Guias } from './design';

/* ── O traço à mão livre ──────────────────────────────────────────────────── */

/**
 * Tirar os pontos que quase não mudam o desenho (Ramer–Douglas–Peucker).
 *
 * O ponteiro manda um ponto a cada movimento, e um risco de dois segundos tem
 * duzentos. Com duzentos nós o caminho não se edita: a pessoa abre "Editar
 * nós" e acha uma serrinha de quadradinhos. Fica o ponto que está a mais de
 * `tolerancia` da reta entre os que sobraram — o mesmo critério que o lápis
 * dos programas chama de fidelidade.
 */
export function simplificar(pts: Ponto[], tolerancia: number): Ponto[] {
  if (pts.length <= 2) return pts.slice();
  const fica = new Array<boolean>(pts.length).fill(false);
  fica[0] = true;
  fica[pts.length - 1] = true;
  const pilha: [number, number][] = [[0, pts.length - 1]];
  while (pilha.length > 0) {
    const [i, j] = pilha.pop()!;
    const [a, b] = [pts[i], pts[j]];
    const base = Math.hypot(b.x - a.x, b.y - a.y);
    let pior = -1;
    let distancia = 0;
    for (let k = i + 1; k < j; k++) {
      const p = pts[k];
      const d = base === 0
        ? Math.hypot(p.x - a.x, p.y - a.y)
        : Math.abs((b.x - a.x) * (a.y - p.y) - (a.x - p.x) * (b.y - a.y)) / base;
      if (d > distancia) { distancia = d; pior = k; }
    }
    if (pior >= 0 && distancia > tolerancia) {
      fica[pior] = true;
      pilha.push([i, pior], [pior, j]);
    }
  }
  return pts.filter((_, k) => fica[k]);
}

const arred = (n: number) => Math.round(n * 100) / 100;

/**
 * Um contorno suave que passa por todos os pontos, na ordem.
 *
 * É a curva de Catmull-Rom escrita como Bézier: a alça de cada nó aponta na
 * direção do vizinho de trás para o da frente, com um sexto da distância
 * entre eles. É o que a ferramenta de curvatura faz — a pessoa clica onde a
 * linha passa e o programa decide as alças — e é o que alisa o risco do
 * lápis. Aberto, as pontas ficam de canto, sem alça para fora.
 */
export function suavizar(pts: Ponto[], fechado: boolean): Contorno {
  const n = pts.length;
  const vizinho = (i: number) => (fechado ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  const nos: No[] = pts.map((p, i) => {
    const ponta = !fechado && (i === 0 || i === n - 1);
    if (n < 3 && !fechado) return { x: arred(p.x), y: arred(p.y), entrada: null, saida: null, tipo: 'canto' };
    const [a, c] = [vizinho(i - 1), vizinho(i + 1)];
    const t = { x: (c.x - a.x) / 6, y: (c.y - a.y) / 6 };
    const entrada = !fechado && i === 0 ? null : { x: arred(p.x - t.x), y: arred(p.y - t.y) };
    const saida = !fechado && i === n - 1 ? null : { x: arred(p.x + t.x), y: arred(p.y + t.y) };
    return { x: arred(p.x), y: arred(p.y), entrada, saida, tipo: ponta ? 'canto' : 'suave' };
  });
  return { nos, fechado };
}

/**
 * O risco do lápis virando caminho: simplificar e alisar, nessa ordem.
 *
 * Fecha quando a ponta volta perto do começo, como o lápis dos programas — a
 * distância é de tela, e não da prancha, para valer igual em qualquer zoom.
 */
export function riscoEmContorno(pts: Ponto[], tolerancia: number, fecharPerto: number | null): Contorno | null {
  if (pts.length < 2) return null;
  const primeiro = pts[0];
  const ultimo = pts[pts.length - 1];
  const fechar = fecharPerto !== null && pts.length >= 8
    && Math.hypot(ultimo.x - primeiro.x, ultimo.y - primeiro.y) <= fecharPerto;
  let poucos = simplificar(pts, tolerancia);
  if (fechar && poucos.length > 3) poucos = poucos.slice(0, -1);
  if (poucos.length < 2) return null;
  if (poucos.length === 2 && Math.hypot(poucos[1].x - poucos[0].x, poucos[1].y - poucos[0].y) < 1) return null;
  return suavizar(poucos, fechar && poucos.length >= 3);
}

/**
 * Simplificar um caminho que já existe: refazê-lo com menos nós, pela mesma
 * conta do lápis.
 *
 * É o comando que a teoria do módulo 5 manda usar depois do traço à mão
 * livre. A curva é achatada em pontos, os que quase não mudam o desenho saem,
 * e a curva suave passa pelos que ficaram — por isso quina vira curva, como
 * em todo programa. Devolve o contorno de antes quando não há o que tirar.
 */
export function simplificarContorno(c: Contorno, tolerancia: number): Contorno {
  if (c.nos.length < 4) return c;
  let pts = achatar(c, 8);
  if (c.fechado && pts.length > 1) pts = [...pts, pts[0]];
  let poucos = simplificar(pts, tolerancia);
  if (c.fechado) poucos = poucos.slice(0, -1);
  if (poucos.length >= c.nos.length || poucos.length < (c.fechado ? 3 : 2)) return c;
  return suavizar(poucos, c.fechado);
}

/* ── Polígono e estrela ───────────────────────────────────────────────────── */

export type FormaDeVertices = 'triangulo' | 'poligono' | 'estrela';

/** Os vértices, em volta da origem, antes de encaixar na caixa. */
function verticesDe(forma: FormaDeVertices, lados: number, pontas: number): Ponto[] {
  if (forma === 'triangulo') return [{ x: 0.5, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
  const passos = forma === 'estrela' ? pontas * 2 : lados;
  /* A razão do raio de dentro é a da estrela regular de cinco pontas: com
     ela, as arestas das pontas vizinhas ficam na mesma reta. */
  const dentro = Math.cos((2 * Math.PI) / 5) / Math.cos(Math.PI / 5);
  return Array.from({ length: passos }, (_, i) => {
    const ang = -Math.PI / 2 + (i * 2 * Math.PI) / passos;
    const r = forma === 'estrela' && i % 2 === 1 ? dentro : 1;
    return { x: r * Math.cos(ang), y: r * Math.sin(ang) };
  });
}

/**
 * Triângulo, hexágono ou estrela de cinco pontas ocupando a caixa inteira.
 *
 * Encaixar pela caixa dos vértices, e não pelo círculo em que eles moram: a
 * estrela inscrita num círculo deixa um vão embaixo, e a forma arrastada até
 * a guia ficaria aquém dela.
 */
export function contornoNaCaixa(forma: FormaDeVertices, c: Caixa, lados = 6, pontas = 5): Contorno {
  const vs = verticesDe(forma, lados, pontas);
  const b = caixaDosPontos(vs);
  const sx = b.largura === 0 ? 0 : c.largura / b.largura;
  const sy = b.altura === 0 ? 0 : c.altura / b.altura;
  return contornoDoPoligono(vs.map(v => ({ x: arred(c.x + (v.x - b.x) * sx), y: arred(c.y + (v.y - b.y) * sy) })));
}

/* ── Girar, refletir e escalar em volta do centro ─────────────────────────── */

/** O centro da caixa que todos os objetos ocupam juntos. */
export function centroDe(os: Objeto[]): Ponto {
  const cs = os.map(caixaDe);
  const x0 = Math.min(...cs.map(c => c.x));
  const y0 = Math.min(...cs.map(c => c.y));
  const x1 = Math.max(...cs.map(c => c.x + c.largura));
  const y1 = Math.max(...cs.map(c => c.y + c.altura));
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
}

const transformarContornos = (cs: Contorno[], t: (p: Ponto) => Ponto): Contorno[] => cs.map(c => ({
  ...c,
  nos: c.nos.map(n => {
    const p = t(n);
    return { ...n, x: arred(p.x), y: arred(p.y), entrada: n.entrada && t(n.entrada), saida: n.saida && t(n.saida) };
  }),
}));

/**
 * Girar um objeto em volta de um ponto, em graus no sentido do relógio.
 *
 * Retângulo e elipse viram caminho no primeiro giro: o modelo guarda a forma
 * pela caixa, e uma caixa não fica torta. É o que todo editor faz por dentro,
 * e o nome da camada continua o mesmo. Texto e foto não giram aqui, e a
 * resposta é `null` — dizer que girou e desenhar reto seria mentir na tela.
 */
export function girarObjeto(o: Objeto, centro: Ponto, graus: number): Objeto | null {
  if (graus % 360 === 0) return o;
  const rad = (graus * Math.PI) / 180;
  const [cos, sin] = [Math.cos(rad), Math.sin(rad)];
  const t = (p: Ponto): Ponto => ({
    x: arred(centro.x + (p.x - centro.x) * cos - (p.y - centro.y) * sin),
    y: arred(centro.y + (p.x - centro.x) * sin + (p.y - centro.y) * cos),
  });
  if (o.tipo === 'grupo') {
    const filhos = o.filhos.map(f => girarObjeto(f, centro, graus));
    return filhos.some(f => f === null) ? null : comCaixaRefeita({ ...o, filhos: filhos as Objeto[] });
  }
  const c = emCaminho(o);
  if (!c) return null;
  return comCaixaRefeita<Caminho>({ ...c, contornos: transformarContornos(c.contornos, t) });
}

/**
 * Espelhar em volta de um eixo que passa pelo centro.
 *
 * `vertical` é o eixo em pé: a esquerda vai para a direita, que é o espelho de
 * quem desenha metade de um rosto e reflete a outra. Retângulo e elipse
 * continuam o que são, porque o espelho deles é eles mesmos no outro lugar.
 */
export function refletirObjeto(o: Objeto, centro: Ponto, eixo: 'vertical' | 'horizontal'): Objeto | null {
  const [sx, sy] = eixo === 'vertical' ? [-1, 1] : [1, -1];
  switch (o.tipo) {
    case 'grupo': {
      const filhos = o.filhos.map(f => refletirObjeto(f, centro, eixo));
      return filhos.some(f => f === null) ? null : comCaixaRefeita({ ...o, filhos: filhos as Objeto[] });
    }
    case 'retangulo':
    case 'elipse':
      return eixo === 'vertical'
        ? { ...o, x: arred(2 * centro.x - o.x - o.largura) }
        : { ...o, y: arred(2 * centro.y - o.y - o.altura) };
    case 'caminho':
      return comCaixaRefeita<Caminho>({ ...o, contornos: escalar(o.contornos, centro, sx, sy) });
    default:
      return null;
  }
}

/* ── A tesoura ────────────────────────────────────────────────────────────── */

/**
 * Cortar um contorno num nó.
 *
 * O fechado abre ali: o nó cortado vira as duas pontas, começo e fim, e a
 * forma continua inteira na tela — é a borda que deixou de ser um anel. O
 * aberto se parte em dois, cada um com uma cópia do nó. Cortar na ponta de um
 * aberto não corta nada, e a resposta é o contorno como estava.
 */
export function cortarContorno(c: Contorno, i: number): Contorno[] {
  const n = c.nos.length;
  if (i < 0 || i >= n) return [c];
  const no = c.nos[i];
  if (c.fechado) {
    const girados = [...c.nos.slice(i), ...c.nos.slice(0, i)];
    return [{
      fechado: false,
      nos: [{ ...girados[0], entrada: null, tipo: 'canto' }, ...girados.slice(1), { ...no, saida: null, tipo: 'canto' }],
    }];
  }
  if (i === 0 || i === n - 1) return [c];
  return [
    { fechado: false, nos: [...c.nos.slice(0, i), { ...no, saida: null, tipo: 'canto' }] },
    { fechado: false, nos: [{ ...no, entrada: null, tipo: 'canto' }, ...c.nos.slice(i + 1)] },
  ];
}

/* ── A borracha ───────────────────────────────────────────────────────────── */

/** Um círculo de doze lados: na espessura da borracha, ninguém separa de um círculo. */
const disco = (p: Ponto, r: number): Contorno => contornoDoPoligono(Array.from({ length: 12 }, (_, k) => {
  const a = (k * Math.PI) / 6;
  return { x: p.x + r * Math.cos(a), y: p.y + r * Math.sin(a) };
}));

/** A área que a borracha cobriu: discos ao longo do rastro, perto o bastante para não deixar fresta. */
export function areaDoRastro(rastro: Ponto[], raio: number): Contorno[] {
  if (rastro.length === 0) return [];
  const pontos: Ponto[] = [rastro[0]];
  for (let k = 1; k < rastro.length; k++) {
    const [a, b] = [rastro[k - 1], rastro[k]];
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    const passos = Math.max(1, Math.ceil(d / (raio * 0.5)));
    for (let s = 1; s <= passos; s++) pontos.push({ x: a.x + ((b.x - a.x) * s) / passos, y: a.y + ((b.y - a.y) * s) / passos });
  }
  return unirTodos(pontos.map(p => disco(p, raio)));
}

/**
 * O que a borracha faz com um objeto: tira dele a área por onde passou.
 *
 * Só o que tem área apaga — retângulo, elipse e caminho fechado e preenchido.
 * O resultado é `'sumiu'` quando nada sobra, e `null` quando a borracha não
 * tocou: a tela precisa saber a diferença, senão a passada no vazio viraria
 * um passo no Ctrl+Z que não desfaz nada.
 */
export function apagarComBorracha(o: Objeto, area: Contorno[]): Objeto | 'sumiu' | null {
  if (area.length === 0) return null;
  if (o.tipo !== 'retangulo' && o.tipo !== 'elipse' && o.tipo !== 'caminho') return null;
  const c = emCaminho(o);
  if (!c || !c.preenchimento) return null;
  const fechados = c.contornos.filter(k => k.fechado);
  if (fechados.length === 0 || fechados.length !== c.contornos.length) return null;
  const antes = areaPintada(fechados);
  const depois = booleana(fechados, area, 'subtracao');
  const sobra = areaPintada(depois);
  if (sobra < 0.5) return 'sumiu';
  if (Math.abs(antes - sobra) <= Math.max(0.5, antes * 0.002)) return null;
  return comCaixaRefeita<Caminho>({ ...c, contornos: depois });
}

/* ── As guias ─────────────────────────────────────────────────────────────── */

export const SEM_GUIAS: Guias = { x: [], y: [] };

/** O valor encaixado na guia mais perto, se alguma estiver a menos de `tol`. */
export function encaixar(valor: number, guias: number[], tol: number): number {
  let melhor = valor;
  let d = tol;
  for (const g of guias) {
    const e = Math.abs(g - valor);
    if (e <= d) { d = e; melhor = g; }
  }
  return melhor;
}

/** O ponto encaixado nas guias, cada eixo no seu. */
export const encaixarPonto = (p: Ponto, guias: Guias, tol: number): Ponto =>
  ({ x: encaixar(p.x, guias.x, tol), y: encaixar(p.y, guias.y, tol) });

/**
 * Quanto a caixa precisa andar para uma das bordas — ou o meio — encostar
 * numa guia. É o encaixe de quem arrasta: a borda que chegar mais perto
 * manda, e cada eixo decide sozinho.
 */
export function ajusteDaCaixa(c: Caixa, guias: Guias, tol: number): { dx: number; dy: number } {
  const melhor = (valores: number[], alvos: number[]) => {
    let ajuste = 0;
    let d = tol;
    for (const v of valores) {
      for (const g of alvos) {
        const e = Math.abs(g - v);
        if (e <= d) { d = e; ajuste = g - v; }
      }
    }
    return ajuste;
  };
  return {
    dx: melhor([c.x, c.x + c.largura / 2, c.x + c.largura], guias.x),
    dy: melhor([c.y, c.y + c.altura / 2, c.y + c.altura], guias.y),
  };
}

/** A caixa que vários objetos ocupam juntos. */
export function caixaDeTodos(os: Objeto[]): Caixa {
  const cs = os.map(caixaDe);
  const x = Math.min(...cs.map(c => c.x));
  const y = Math.min(...cs.map(c => c.y));
  return {
    x, y,
    largura: Math.max(...cs.map(c => c.x + c.largura)) - x,
    altura: Math.max(...cs.map(c => c.y + c.altura)) - y,
  };
}
