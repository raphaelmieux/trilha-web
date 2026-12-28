/**
 * O motor do animador da HM090 — quadros desenhados um a um.
 *
 * ── O quadro é a lista do que se fez nele, e não os pontos ───────────────
 * Cada quadro guarda os gestos em ordem — um traço de pincel, um balde de
 * tinta —, e a imagem sai de refazê-los numa folha em branco. É o que cabe no
 * rascunho do navegador: doze quadros de 480 por 360 são dois milhões de
 * pontos, e os mesmos doze em traços são algumas dezenas de milhares de
 * números. E é o que torna o desfazer e a comparação entre quadros contas
 * baratas, sem guardar imagem nenhuma.
 *
 * ── Dezesseis cores, e nenhuma no meio ───────────────────────────────────
 * O papel é a cor zero, e o resto é uma paleta fixa de quinze. Sem borda
 * suavizada, o balde enche a região inteira em vez de deixar o halo cinza
 * que o programa de verdade deixa quando a linha foi suavizada, e o GIF sai
 * sem quantizar nada: cada ponto já é o índice da tabela de cores, que é como
 * o formato guarda imagem. A paleta curta é a decisão de quem anima à mão
 * desde o desenho animado de celuloide — poucas cores, chapadas.
 *
 * ── O GIF é escrito aqui ─────────────────────────────────────────────────
 * O formato de 1989 que todo navegador, todo aplicativo de conversa e todo
 * celular abrem e repetem em laço sozinhos. O compressor é o LZW da
 * especificação, de tamanho de código variável; `animacao.test.ts` lê o
 * arquivo de volta com um decodificador escrito à parte e confere ponto a
 * ponto. O GIF conta o tempo em centésimos de segundo, então 12 quadros por
 * segundo viram 8 centésimos cada, que é 12,5 — a diferença não se vê.
 */

export const LARGURA_DA_ANIMACAO = 480;
export const ALTURA_DA_ANIMACAO = 360;

export interface CorDaPaleta { nome: string; hex: string }

/** A cor 0 é o papel: a borracha pinta com ela, e a casca de cebola a deixa transparente. */
export const PALETA_DA_ANIMACAO: CorDaPaleta[] = [
  { nome: 'Papel', hex: '#FFFFFF' },
  { nome: 'Preto', hex: '#1B1B1F' },
  { nome: 'Cinza', hex: '#8A8D93' },
  { nome: 'Vermelho', hex: '#E5383B' },
  { nome: 'Laranja', hex: '#F4842D' },
  { nome: 'Amarelo', hex: '#FFD23F' },
  { nome: 'Verde-claro', hex: '#8BD448' },
  { nome: 'Verde', hex: '#2E9E5B' },
  { nome: 'Verde-escuro', hex: '#1F5E3A' },
  { nome: 'Azul-claro', hex: '#5BC0EB' },
  { nome: 'Azul', hex: '#2D5BD3' },
  { nome: 'Roxo', hex: '#7B4FC9' },
  { nome: 'Rosa', hex: '#F28AB2' },
  { nome: 'Marrom', hex: '#8B5A2B' },
  { nome: 'Pele clara', hex: '#F6CFA9' },
  { nome: 'Pele escura', hex: '#9C6644' },
];

export const PAPEL = 0;

/* Forma que vai para o rascunho é `type`, e não `interface`: é a regra do jsonb. */
export type Traco = { tipo: 'traco'; cor: number; espessura: number; pontos: number[] };
export type Balde = { tipo: 'balde'; cor: number; x: number; y: number };
export type Gesto = Traco | Balde;
export type Quadro = { id: string; gestos: Gesto[] };
export type Animacao = { quadros: Quadro[]; qps: number };

/** As velocidades que o animador oferece. 12 é "animar em dois", a de quase todo desenho animado. */
export const VELOCIDADES = [6, 8, 12, 24] as const;

let contador = 0;
export const novoIdDeQuadro = () => `q${Date.now().toString(36)}${(contador++).toString(36)}`;

export const quadroEmBranco = (id = novoIdDeQuadro()): Quadro => ({ id, gestos: [] });

/* ── Pintar na folha ──────────────────────────────────────────────────── */

const dentro = (x: number, y: number) => x >= 0 && y >= 0 && x < LARGURA_DA_ANIMACAO && y < ALTURA_DA_ANIMACAO;

const DISCOS = new Map<number, [number, number][]>();
/** Os deslocamentos de um disco do raio dado; com raio pequeno, ao menos o ponto do meio. */
function disco(raio: number): [number, number][] {
  const chave = Math.round(raio * 4) / 4;
  const pronto = DISCOS.get(chave);
  if (pronto) return pronto;
  const r = Math.max(0.5, chave);
  const lado = Math.ceil(r);
  const d: [number, number][] = [];
  for (let dy = -lado; dy <= lado; dy++) {
    for (let dx = -lado; dx <= lado; dx++) if (dx * dx + dy * dy <= r * r) d.push([dx, dy]);
  }
  if (!d.length) d.push([0, 0]);
  DISCOS.set(chave, d);
  return d;
}

function carimbar(px: Uint8Array, x: number, y: number, cor: number, d: [number, number][]) {
  const cx = Math.round(x), cy = Math.round(y);
  for (const [dx, dy] of d) {
    const a = cx + dx, b = cy + dy;
    if (dentro(a, b)) px[b * LARGURA_DA_ANIMACAO + a] = cor;
  }
}

/**
 * Um traço: discos carimbados ao longo de cada trecho, a meio raio um do
 * outro, para a linha não sair em contas quando o dedo corre.
 */
export function pintarTraco(px: Uint8Array, t: Traco, desde = 0): void {
  const d = disco(t.espessura / 2);
  const passo = Math.max(0.5, t.espessura / 4);
  const p = t.pontos;
  if (p.length < 2) return;
  if (desde === 0) carimbar(px, p[0], p[1], t.cor, d);
  for (let k = Math.max(2, desde); k + 1 < p.length; k += 2) {
    const x0 = p[k - 2], y0 = p[k - 1], x1 = p[k], y1 = p[k + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / passo));
    for (let i = 1; i <= n; i++) carimbar(px, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, t.cor, d);
  }
}

/** O balde: enche a região de mesma cor em que se clicou, vizinha de lado e de cima, linha por linha. */
export function pintarBalde(px: Uint8Array, b: Balde): void {
  const W = LARGURA_DA_ANIMACAO, H = ALTURA_DA_ANIMACAO;
  const x0 = Math.floor(b.x), y0 = Math.floor(b.y);
  if (!dentro(x0, y0)) return;
  const alvo = px[y0 * W + x0];
  if (alvo === b.cor) return;
  const pilha: number[] = [x0, y0];
  while (pilha.length) {
    const y = pilha.pop()!, x = pilha.pop()!;
    let e = x;
    while (e > 0 && px[y * W + e - 1] === alvo) e--;
    let acimaAberto = false, abaixoAberto = false;
    for (let i = e; i < W && px[y * W + i] === alvo; i++) {
      px[y * W + i] = b.cor;
      if (y > 0) {
        const cima = px[(y - 1) * W + i] === alvo;
        if (cima && !acimaAberto) { pilha.push(i, y - 1); acimaAberto = true; } else if (!cima) acimaAberto = false;
      }
      if (y < H - 1) {
        const baixo = px[(y + 1) * W + i] === alvo;
        if (baixo && !abaixoAberto) { pilha.push(i, y + 1); abaixoAberto = true; } else if (!baixo) abaixoAberto = false;
      }
    }
  }
}

export function pintarGesto(px: Uint8Array, g: Gesto): void {
  if (g.tipo === 'traco') pintarTraco(px, g);
  else pintarBalde(px, g);
}

const FOLHAS = new WeakMap<Quadro, Uint8Array>();

/**
 * A imagem de um quadro, refeita dos gestos dele. Guardada pelo próprio
 * objeto: quadro que mudou é objeto novo, e o que não mudou não se refaz.
 * Quem recebe não escreve nela — para pintar por cima, copia.
 */
export function folhaDoQuadro(q: Quadro): Uint8Array {
  const pronta = FOLHAS.get(q);
  if (pronta) return pronta;
  const px = new Uint8Array(LARGURA_DA_ANIMACAO * ALTURA_DA_ANIMACAO);
  for (const g of q.gestos) pintarGesto(px, g);
  FOLHAS.set(q, px);
  return px;
}

export function folhaEmBranco(px: Uint8Array): boolean {
  for (let k = 0; k < px.length; k++) if (px[k] !== PAPEL) return false;
  return true;
}

export function folhasIguais(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) return false;
  return true;
}

export const quadroEmBrancoNaFolha = (q: Quadro) => folhaEmBranco(folhaDoQuadro(q));

/** As cores que aparecem na animação, fora o papel. */
export function coresUsadas(a: Animacao): number[] {
  const vistas = new Set<number>();
  for (const q of a.quadros) {
    const px = folhaDoQuadro(q);
    for (let k = 0; k < px.length; k++) if (px[k] !== PAPEL) vistas.add(px[k]);
  }
  return [...vistas].sort((x, y) => x - y);
}

/* ── O GIF ────────────────────────────────────────────────────────────── */

/** Centésimos de segundo por quadro, que é a unidade do GIF. */
export const centesimosPorQuadro = (qps: number) => Math.max(2, Math.round(100 / qps));

/** O compressor LZW do GIF, com o código crescendo de 5 até 12 bits. */
export function comprimirLzw(indices: Uint8Array, tamanhoMinimo: number): Uint8Array {
  const limpar = 1 << tamanhoMinimo;
  const fim = limpar + 1;
  const saida: number[] = [];
  let acumulado = 0, bits = 0;
  let tamanho = tamanhoMinimo + 1;
  let proximo = fim + 1;
  let tabela = new Map<number, number>();
  const emitir = (codigo: number) => {
    acumulado |= codigo << bits;
    bits += tamanho;
    while (bits >= 8) { saida.push(acumulado & 0xff); acumulado >>>= 8; bits -= 8; }
  };
  emitir(limpar);
  if (!indices.length) { emitir(fim); if (bits > 0) saida.push(acumulado & 0xff); return Uint8Array.from(saida); }
  let prefixo = indices[0];
  for (let i = 1; i < indices.length; i++) {
    const k = indices[i];
    const chave = (prefixo << 8) | k;
    const achado = tabela.get(chave);
    if (achado !== undefined) { prefixo = achado; continue; }
    emitir(prefixo);
    if (proximo === 4096) {
      emitir(limpar);
      tabela = new Map();
      proximo = fim + 1;
      tamanho = tamanhoMinimo + 1;
    } else {
      if (proximo >= 1 << tamanho) tamanho++;
      tabela.set(chave, proximo++);
    }
    prefixo = k;
  }
  emitir(prefixo);
  emitir(fim);
  if (bits > 0) saida.push(acumulado & 0xff);
  return Uint8Array.from(saida);
}

/**
 * A animação inteira num GIF que repete para sempre. Cada quadro ocupa a
 * tela toda e substitui o anterior, sem transparência: é o que o desenho
 * animado é, uma folha depois da outra.
 */
export function codificarGif(a: Animacao): Uint8Array {
  const W = LARGURA_DA_ANIMACAO, H = ALTURA_DA_ANIMACAO;
  const b: number[] = [];
  const texto = (s: string) => { for (const c of s) b.push(c.charCodeAt(0)); };
  const curto = (n: number) => { b.push(n & 0xff, (n >> 8) & 0xff); };
  texto('GIF89a');
  curto(W); curto(H);
  /* Tabela global de 16 cores (2^(3+1)), 4 bits por primária. */
  b.push(0x80 | (3 << 4) | 3, 0, 0);
  for (const c of PALETA_DA_ANIMACAO) {
    const v = parseInt(c.hex.slice(1), 16);
    b.push((v >> 16) & 0xff, (v >> 8) & 0xff, v & 0xff);
  }
  /* A extensão que todo leitor entende como "repetir sempre". */
  b.push(0x21, 0xff, 0x0b); texto('NETSCAPE2.0'); b.push(0x03, 0x01, 0x00, 0x00, 0x00);
  const atraso = centesimosPorQuadro(a.qps);
  for (const q of a.quadros) {
    b.push(0x21, 0xf9, 0x04, 1 << 2); curto(atraso); b.push(0x00, 0x00);
    b.push(0x2c); curto(0); curto(0); curto(W); curto(H); b.push(0x00);
    b.push(4);
    const dados = comprimirLzw(folhaDoQuadro(q), 4);
    for (let k = 0; k < dados.length; k += 255) {
      const pedaco = dados.subarray(k, k + 255);
      b.push(pedaco.length, ...pedaco);
    }
    b.push(0x00);
  }
  b.push(0x3b);
  return Uint8Array.from(b);
}
