import { achatarObjetos, comCaixaRefeita, hslDe, type Arte, type Caminho, type Objeto, type Prancha } from './design';
import {
  areaPintada, booleana, caixaDosContornos, contornoDaElipse, contornoDoRetangulo,
  type Caixa, type Contorno, type No,
} from './vetor';

/*
 * HM079 requisito 9 — os desenhos, e o que cada um precisa mostrar.
 *
 * A folha pede três dos seis, e cada um diz o que o desenho tem de mostrar:
 * o D1 "o uso de linhas guia e régua", o de mão livre "o uso da ferramenta",
 * o animal "o uso de detalhes". É isso que as tarefas medem — o que a técnica
 * deixa no arquivo —, e nunca o gosto: nenhuma conta aqui diz se o desenho
 * ficou bonito, porque quem diz isso é o profissional do requisito 10.
 *
 * Tudo se lê da prancha, e não do clique. Ter puxado uma guia e apagado
 * depois não mostra guia nenhuma no arquivo que vai para o instrutor; o que
 * só o gesto diz — simplificar um traço, mudar a suavização — vem do que o
 * editor avisou que agiu (`usos`).
 */

export type TipoDeDesenho = 'emblema_d1' | 'desenho_a_mao_livre' | 'animal_em_detalhe';

export interface ContextoDoDesenho {
  arte: Arte;
  /** As ferramentas que o editor avisou que agiram, pelo nome da coluna. */
  usos: readonly string[];
}

export interface MetaDoDesenho {
  id: string;
  titulo: string;
  detalhe?: string;
  passos: string[];
  feita: (c: ContextoDoDesenho) => boolean;
  andamento?: (c: ContextoDoDesenho) => string | undefined;
}

export interface Desenho {
  tipo: TipoDeDesenho;
  /** A prancha em que o desenho acontece, e que vai para o instrutor. */
  prancha: string;
  nomeDoArquivo: string;
  inicial: Arte;
  /** O recado de quando a lição abre. */
  aviso: string;
  metas: MetaDoDesenho[];
}

/* ── O que se mede em qualquer desenho ───────────────────────────────────── */

const SEM_PALETA: Arte['paleta'] = { fundo: null, texto: null, destaque: null, apoio: null, neutro: null };
const canto = (x: number, y: number): No => ({ x, y, entrada: null, saida: null, tipo: 'canto' });

export const pranchaDo = (c: ContextoDoDesenho, id: string): Prancha | undefined =>
  c.arte.pranchas.find(p => p.id === id);

/** O contorno de uma forma pintada, em coordenadas da prancha; vazio no que não tem tinta. */
export function contornosPintados(o: Objeto): Contorno[] {
  if (o.tipo === 'retangulo') return [contornoDoRetangulo(o.x, o.y, o.largura, o.altura)];
  if (o.tipo === 'elipse') return [contornoDaElipse(o.x, o.y, o.largura, o.altura)];
  if (o.tipo === 'caminho' && o.preenchimento !== null) return o.contornos.filter(c => c.fechado && c.nos.length >= 3);
  return [];
}

const corDe = (o: Objeto): string | null =>
  o.tipo === 'retangulo' || o.tipo === 'elipse' ? o.preenchimento : o.tipo === 'caminho' ? o.preenchimento : null;

/** As formas pintadas, na ordem em que se pintam — o índice é a altura na pilha. */
export function formasPintadas(p: Prancha): { o: Objeto; ordem: number; contornos: Contorno[]; area: number }[] {
  return achatarObjetos(p.objetos).flatMap((o, ordem) => {
    const contornos = contornosPintados(o);
    if (contornos.length === 0) return [];
    const area = areaPintada(contornos);
    return area > 0 ? [{ o, ordem, contornos, area }] : [];
  });
}

const centro = (c: Caixa) => ({ x: c.x + c.largura / 2, y: c.y + c.altura / 2 });
const dentro = (pt: { x: number; y: number }, c: Caixa) =>
  pt.x >= c.x && pt.x <= c.x + c.largura && pt.y >= c.y && pt.y <= c.y + c.altura;
const caixaDentro = (a: Caixa, b: Caixa, folga = 0.5) =>
  a.x >= b.x - folga && a.y >= b.y - folga
  && a.x + a.largura <= b.x + b.largura + folga && a.y + a.altura <= b.y + b.altura + folga;

const refletirNo = (n: No, eixo: number): No => ({
  ...n, x: 2 * eixo - n.x,
  entrada: n.entrada && { x: 2 * eixo - n.entrada.x, y: n.entrada.y },
  saida: n.saida && { x: 2 * eixo - n.saida.x, y: n.saida.y },
});

/**
 * Quanto a forma coincide com o próprio reflexo no eixo: um é simétrica.
 *
 * É a área em comum sobre a área que as duas cobrem, e não a posição dos nós:
 * a metade espelhada com Refletir e unida tem nós em outra ordem, e o escudo
 * desenhado nó por nó sobre as guias também vale.
 */
export function simetriaNoEixo(cs: Contorno[], eixo: number): number {
  const refletidos = cs.map(c => ({ ...c, nos: c.nos.map(n => refletirNo(n, eixo)) }));
  const a = areaPintada(cs);
  if (a === 0) return 0;
  const comum = areaPintada(booleana(cs, refletidos, 'intersecao'));
  return comum / (2 * a - comum);
}

const naGuia = (v: number, guias: readonly number[], tol = 1) => guias.some(g => Math.abs(g - v) <= tol);

/* ── O emblema D1 ────────────────────────────────────────────────────────── */

/*
 * A plataforma não traz a arte oficial do D1, e não afirma as proporções dele:
 * as duas páginas que descrevem o emblema dos Desbravadores falam do
 * triângulo de ponta para baixo, do escudo, da espada e das quatro cores, e
 * não dizem onde fica cada peça. O que se confere é a construção que a lição
 * ensina — o eixo, as alturas, as formas apoiadas nas guias, a medida lida na
 * régua —, e quem dá as posições é o emblema do uniforme, na frente de quem
 * desenha.
 *
 * A única medida dada é a do topo: 320, que é o tamanho do emblema nesta
 * prancha, e não uma proporção dele. A altura sai do emblema de verdade.
 */
export const EMBLEMA = { largura: 480, altura: 480, eixo: 240, topo: 320 } as const;

export interface TrianguloDoEmblema { o: Caminho; ordem: number; topo: [No, No]; ponta: No; caixa: Caixa }

/** O triângulo de ponta para baixo: três nós de canto, dois no alto à mesma altura e a ponta embaixo. */
export function trianguloDoEmblema(p: Prancha): TrianguloDoEmblema | null {
  const candidatos = formasPintadas(p).flatMap(f => {
    if (f.o.tipo !== 'caminho' || f.contornos.length !== 1) return [];
    const nos = f.contornos[0].nos;
    if (nos.length !== 3 || nos.some(n => n.entrada || n.saida)) return [];
    const [a, b, ponta] = [...nos].sort((m, n) => m.y - n.y);
    if (Math.abs(a.y - b.y) > 1 || ponta.y - a.y < 40) return [];
    const topo: [No, No] = a.x <= b.x ? [a, b] : [b, a];
    if (ponta.x <= topo[0].x || ponta.x >= topo[1].x) return [];
    return [{ o: f.o as Caminho, ordem: f.ordem, topo, ponta, caixa: caixaDosContornos(f.contornos), area: f.area }];
  });
  if (candidatos.length === 0) return null;
  const maior = candidatos.reduce((m, c) => (c.area > m.area ? c : m));
  return { o: maior.o, ordem: maior.ordem, topo: maior.topo, ponta: maior.ponta, caixa: maior.caixa };
}

const guiasDe = (p: Prancha) => p.guias ?? { x: [], y: [] };

export function alturasMarcadas(p: Prancha): number {
  const ys = [...guiasDe(p).y].filter(y => y > 0 && y < p.altura).sort((a, b) => a - b);
  return ys.filter((y, i) => i === 0 || y - ys[i - 1] >= 8).length;
}

/** As peças de dentro — escudo, espada —, por cima do triângulo e simétricas no eixo. */
export function pecasSimetricas(p: Prancha): { o: Objeto; simetria: number }[] {
  const t = trianguloDoEmblema(p);
  if (!t) return [];
  return formasPintadas(p)
    .filter(f => f.ordem > t.ordem && f.o.id !== t.o.id && dentro(centro(caixaDosContornos(f.contornos)), t.caixa))
    .map(f => ({ o: f.o, simetria: simetriaNoEixo(f.contornos, EMBLEMA.eixo) }));
}

export type CorDoEmblema = 'vermelho' | 'dourado' | 'azul' | 'branco';
export const CORES_DO_EMBLEMA: CorDoEmblema[] = ['vermelho', 'dourado', 'azul', 'branco'];

export function familiaDaCor(hex: string): CorDoEmblema | null {
  const { h, s, l } = hslDe(hex);
  if (l >= 0.92) return 'branco';
  if (l < 0.15 || l > 0.8) return null;
  if (s >= 0.45 && (h >= 340 || h <= 15)) return 'vermelho';
  if (s >= 0.45 && h >= 35 && h <= 60) return 'dourado';
  if (s >= 0.35 && h >= 195 && h <= 250) return 'azul';
  return null;
}

const coresUsadas = (p: Prancha) =>
  new Set(formasPintadas(p).flatMap(f => { const c = corDe(f.o); const fam = c && familiaDaCor(c); return fam ? [fam] : []; }));

const EMBLEMA_INICIAL: Arte = {
  paleta: SEM_PALETA,
  pranchas: [{ id: 'emblema', nome: 'Emblema D1', largura: EMBLEMA.largura, altura: EMBLEMA.altura, fundo: '#FFFFFF', objetos: [] }],
};

const metasDoEmblema: MetaDoDesenho[] = [
  {
    id: 'eixo',
    titulo: 'Puxar a guia do eixo',
    detalhe: 'Uma guia vertical no meio da prancha: é o eixo de simetria do emblema.',
    passos: [
      'Aperte a régua da esquerda e arraste para dentro da prancha: sai uma guia vertical.',
      `Solte quando a régua de cima marcar ${EMBLEMA.eixo}, que é a metade dos ${EMBLEMA.largura} de largura.`,
      `Se soltar fora do lugar, arraste a guia de novo, ou escreva ${EMBLEMA.eixo} em "Guia vertical em x", no painel da direita com nada escolhido.`,
    ],
    feita: c => { const p = pranchaDo(c, 'emblema'); return !!p && naGuia(EMBLEMA.eixo, guiasDe(p).x); },
  },
  {
    id: 'alturas',
    titulo: 'Marcar as alturas com guias horizontais',
    detalhe: 'Três guias horizontais, pelo menos: onde começa o triângulo, onde passam as peças de dentro, onde fica a ponta.',
    passos: [
      'Com o emblema do uniforme na frente, veja em que alturas as peças começam e terminam.',
      'Aperte a régua de cima e arraste para baixo: sai uma guia horizontal.',
      'Ponha uma guia em cada altura que se repete. Duas guias muito juntas, a menos de 8, contam como uma.',
    ],
    feita: c => { const p = pranchaDo(c, 'emblema'); return !!p && alturasMarcadas(p) >= 3; },
    andamento: c => { const p = pranchaDo(c, 'emblema'); const n = p ? alturasMarcadas(p) : 0; return n > 0 && n < 3 ? `${n} de 3 alturas marcadas` : undefined; },
  },
  {
    id: 'triangulo',
    titulo: 'Apoiar o triângulo nas guias',
    detalhe: 'O triângulo de ponta para baixo, com os dois cantos de cima numa guia horizontal e a ponta no eixo e numa guia.',
    passos: [
      'Com a Caneta (P), clique nos três cantos e clique de novo no primeiro para fechar. Com as guias à vista, cada clique gruda na guia mais perto.',
      'Ou desenhe com a ferramenta Triângulo e reflita com Refletir (O), segurando Alt: ele sai com a ponta para baixo.',
      'Confira cada canto com a ferramenta de nós (A): os dois de cima na mesma guia horizontal, a ponta no eixo e numa guia.',
    ],
    feita: c => {
      const p = pranchaDo(c, 'emblema'); const t = p && trianguloDoEmblema(p);
      if (!p || !t) return false;
      const g = guiasDe(p);
      return t.topo.every(n => naGuia(n.y, g.y)) && naGuia(t.ponta.y, g.y) && Math.abs(t.ponta.x - EMBLEMA.eixo) <= 1;
    },
  },
  {
    id: 'regua',
    titulo: `Medir o topo na régua: ${EMBLEMA.topo} de largura, centrado no eixo`,
    detalhe: `O lado de cima do triângulo mede ${EMBLEMA.topo} na régua, com ${EMBLEMA.topo / 2} para cada lado do eixo.`,
    passos: [
      `Leia na régua de cima onde ficam os dois cantos: ${EMBLEMA.eixo - EMBLEMA.topo / 2} e ${EMBLEMA.eixo + EMBLEMA.topo / 2}.`,
      'Se quiser, puxe uma guia vertical em cada um: o canto gruda nela.',
      'Escolha o triângulo e confira a Largura no painel de Propriedades.',
    ],
    feita: c => {
      const p = pranchaDo(c, 'emblema'); const t = p && trianguloDoEmblema(p);
      if (!t) return false;
      const [a, b] = t.topo;
      return Math.abs(b.x - a.x - EMBLEMA.topo) <= 1 && Math.abs((a.x + b.x) / 2 - EMBLEMA.eixo) <= 1;
    },
  },
  {
    id: 'pecas',
    titulo: 'Escudo e espada simétricos no eixo',
    detalhe: 'Duas peças por cima do triângulo, pelo menos, cada uma igual dos dois lados do eixo.',
    passos: [
      'Desenhe metade do escudo com a Caneta, com o último nó no eixo.',
      'Duplique (Ctrl+D), reflita a cópia com Refletir (O) e arraste até as duas metades se encontrarem no eixo.',
      'Escolha as duas metades e Objeto › Unir: o escudo vira uma forma só.',
      'A espada é um retângulo fino centrado no eixo: com só ele escolhido, Centralizar na horizontal o põe no meio da prancha, que é o eixo.',
      'As peças precisam estar por cima do triângulo na lista de camadas.',
    ],
    feita: c => { const p = pranchaDo(c, 'emblema'); return !!p && pecasSimetricas(p).filter(x => x.simetria >= 0.9).length >= 2; },
    andamento: c => {
      const p = pranchaDo(c, 'emblema'); if (!p) return undefined;
      const ps = pecasSimetricas(p);
      const boas = ps.filter(x => x.simetria >= 0.9).length;
      if (ps.length === 0) return undefined;
      return `${boas} de 2 peças simétricas${ps.length > boas ? ` — ${ps.length - boas} ainda torta${ps.length - boas > 1 ? 's' : ''}` : ''}`;
    },
  },
  {
    id: 'cores',
    titulo: 'Pintar com as quatro cores do emblema',
    detalhe: 'Vermelho, dourado, azul e branco, cada uma em alguma peça. O fundo branco da prancha não conta.',
    passos: [
      'Escolha uma peça e mude o Preenchimento no painel de Propriedades.',
      'Copie de onde cada cor está no emblema do uniforme.',
      'O branco precisa ser de uma peça, e não do fundo: o emblema sai num tecido que não é branco.',
    ],
    feita: c => { const p = pranchaDo(c, 'emblema'); return !!p && coresUsadas(p).size === 4; },
    andamento: c => {
      const p = pranchaDo(c, 'emblema'); if (!p) return undefined;
      const n = coresUsadas(p).size;
      return n > 0 && n < 4 ? `${n} de 4 cores` : undefined;
    },
  },
];

/* ── O desenho à mão livre ───────────────────────────────────────────────── */

/** O nome que o lápis dá ao caminho que desenha — é por ele que se acha o traço feito à mão. */
export const NOME_DO_TRACO_DE_LAPIS = 'Traço de lápis';
const COR_DO_LAPIS = '#1F2A24';
export const TRACOS_PEDIDOS = 6;

export const tracosDeLapis = (p: Prancha): Caminho[] =>
  achatarObjetos(p.objetos).filter((o): o is Caminho => o.tipo === 'caminho' && o.nome.startsWith(NOME_DO_TRACO_DE_LAPIS));

const DESENHO_INICIAL: Arte = {
  paleta: SEM_PALETA,
  pranchas: [{ id: 'desenho', nome: 'Desenho à mão livre', largura: 640, altura: 480, fundo: '#FFFFFF', objetos: [] }],
};

const tracos = (c: ContextoDoDesenho) => { const p = pranchaDo(c, 'desenho'); return p ? tracosDeLapis(p) : []; };

const metasDaMaoLivre: MetaDoDesenho[] = [
  {
    id: 'tracos',
    titulo: `Desenhar com o lápis: ${TRACOS_PEDIDOS} traços, pelo menos`,
    detalhe: 'O desenho é seu: um bicho, uma árvore, a barraca, uma assinatura. Cada traço vira um caminho na lista de camadas.',
    passos: [
      'Escolha o Lápis (N) na coluna de ferramentas.',
      'Aperte na prancha e risque arrastando, como num papel. Ao soltar, o traço vira um caminho com nós.',
      'Na lista de camadas, cada traço aparece como "Traço de lápis".',
    ],
    feita: c => tracos(c).length >= TRACOS_PEDIDOS,
    andamento: c => { const n = tracos(c).length; return n > 0 && n < TRACOS_PEDIDOS ? `${n} de ${TRACOS_PEDIDOS} traços` : undefined; },
  },
  {
    id: 'suavizacao',
    titulo: 'Mudar a suavização e desenhar com ela',
    detalhe: 'A suavização tira o tremido da mão: quanto maior, mais liso o traço.',
    passos: [
      'Com o Lápis na mão, a barra de cima mostra a Suavização.',
      'Arraste o controle para um número maior e risque de novo: compare os dois traços.',
    ],
    feita: c => c.usos.includes('Suavização') && tracos(c).length > 0,
  },
  {
    id: 'fechada',
    titulo: 'Fechar uma forma à mão',
    detalhe: 'Um traço que termina perto de onde começou vira uma forma fechada, com preenchimento.',
    passos: [
      'Com o Lápis, risque em volta e termine bem perto do ponto em que começou.',
      'Ao soltar, a forma fecha e ganha um preenchimento cinza — mude a cor dele depois.',
    ],
    feita: c => tracos(c).some(t => t.contornos.some(k => k.fechado)),
  },
  {
    id: 'simplificar',
    titulo: 'Simplificar um traço',
    detalhe: 'Simplificar tira os nós sobrando, e o traço fica mais leve sem mudar de forma.',
    passos: [
      'Escolha um traço com a Seleção (V).',
      'Objeto › Simplificar caminho.',
      'Olhe com a ferramenta de nós (A) antes e depois: sobram menos nós.',
      'Se o programa disser que não há nós sobrando, pegue o Lápis, suba a Suavização na barra de cima e simplifique de novo: Simplificar alisa com a mesma régua.',
    ],
    feita: c => c.usos.includes('Simplificar'),
  },
  {
    id: 'vetor',
    titulo: 'Mudar a cor e a espessura de um traço depois',
    detalhe: 'O traço feito à mão continua sendo vetor: a cor e a espessura mudam a qualquer hora.',
    passos: [
      'Escolha um traço com a Seleção (V).',
      'No painel de Propriedades, mude a cor do traço.',
      'Mude a espessura também, no mesmo traço ou em outro.',
    ],
    feita: c => {
      const ts = tracos(c);
      return ts.some(t => t.traco && t.traco.cor.toUpperCase() !== COR_DO_LAPIS) && ts.some(t => t.traco && t.traco.espessura !== 2);
    },
    andamento: c => {
      const ts = tracos(c);
      const cor = ts.some(t => t.traco && t.traco.cor.toUpperCase() !== COR_DO_LAPIS);
      const espessura = ts.some(t => t.traco && t.traco.espessura !== 2);
      if (cor === espessura) return undefined;
      return cor ? 'A cor mudou; falta a espessura' : 'A espessura mudou; falta a cor';
    },
  },
  {
    id: 'prancha',
    titulo: 'Ocupar a prancha',
    detalhe: 'O desenho pronto ocupa pelo menos metade da largura e metade da altura da prancha.',
    passos: [
      'Desenhe grande: um desenho num canto da prancha some quando for impresso.',
      'Se ele ficou pequeno, escolha todos os traços (Ctrl+A) e use a Escala (S), arrastando para longe do centro.',
    ],
    feita: c => {
      const p = pranchaDo(c, 'desenho'); const ts = tracos(c);
      if (!p || ts.length === 0) return false;
      const k = caixaDosContornos(ts.flatMap(t => t.contornos));
      return k.largura >= p.largura / 2 && k.altura >= p.altura / 2;
    },
  },
];

/* ── O animal em detalhe ─────────────────────────────────────────────────── */

/*
 * O tucunaré chega como silhueta — uma forma só, sem olho nem escama —, que é
 * o "completar" da folha. Quem prefere outro bicho apaga e desenha: o corpo é
 * a maior forma pintada que não cobre a prancha inteira, e não o id dele.
 */
const CORPO_DO_TUCUNARE: Caminho = comCaixaRefeita<Caminho>({
  id: 'corpo', nome: 'Corpo do tucunaré', tipo: 'caminho', x: 0, y: 0, largura: 0, altura: 0,
  preenchimento: '#C9A227', traco: null,
  contornos: [{ fechado: true, nos: [
    { x: 500, y: 200, entrada: { x: 470, y: 255 }, saida: { x: 470, y: 150 }, tipo: 'canto' },
    { x: 320, y: 125, entrada: { x: 420, y: 125 }, saida: { x: 220, y: 125 }, tipo: 'suave' },
    { x: 140, y: 175, entrada: { x: 180, y: 150 }, saida: null, tipo: 'canto' },
    canto(70, 130),
    canto(70, 270),
    { x: 140, y: 225, entrada: null, saida: { x: 180, y: 250 }, tipo: 'canto' },
    { x: 320, y: 275, entrada: { x: 220, y: 275 }, saida: { x: 420, y: 275 }, tipo: 'suave' },
  ] }],
});

const ANIMAL_INICIAL: Arte = {
  paleta: SEM_PALETA,
  pranchas: [{ id: 'animal', nome: 'Animal em detalhe', largura: 640, altura: 400, fundo: '#DCEFF5', objetos: [CORPO_DO_TUCUNARE] }],
};

export const PARTES_PEDIDAS = 6;

/** O corpo: a maior forma pintada que não é fundo — o que cobre quase a prancha inteira é água, e não bicho. */
export function corpoDoAnimal(p: Prancha) {
  const fs = formasPintadas(p).filter(f => f.area < 0.9 * p.largura * p.altura);
  return fs.length === 0 ? null : fs.reduce((m, f) => (f.area > m.area ? f : m));
}

/** As partes: as formas pintadas por cima do corpo, com o centro dentro dele. */
export function partesDoAnimal(p: Prancha) {
  const corpo = corpoDoAnimal(p);
  if (!corpo) return [];
  const caixa = caixaDosContornos(corpo.contornos);
  return formasPintadas(p).filter(f => f.ordem > corpo.ordem && dentro(centro(caixaDosContornos(f.contornos)), caixa));
}

/** O olho e o brilho: uma forma pequena por cima de outra, dentro dela e bem mais clara. */
export function olhoComBrilho(p: Prancha): boolean {
  const corpo = corpoDoAnimal(p);
  if (!corpo) return false;
  const pequenas = partesDoAnimal(p).filter(f => f.area <= corpo.area / 20);
  return pequenas.some(olho => pequenas.some(brilho => {
    if (brilho.ordem <= olho.ordem) return false;
    const [co, cb] = [corDe(olho.o), corDe(brilho.o)];
    return !!co && !!cb && caixaDentro(caixaDosContornos(brilho.contornos), caixaDosContornos(olho.contornos))
      && hslDe(cb).l >= hslDe(co).l + 0.25;
  }));
}

const distanciaDeMatiz = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };

/** Quais tons da cor do corpo as partes têm: um mais escuro é sombra, um mais claro é luz. */
export function tonsDoCorpo(p: Prancha): { sombra: boolean; luz: boolean } {
  const corpo = corpoDoAnimal(p); const cc = corpo && corDe(corpo.o);
  if (!cc) return { sombra: false, luz: false };
  const base = hslDe(cc);
  const tons = partesDoAnimal(p).flatMap(f => { const c = corDe(f.o); return c ? [hslDe(c)] : []; })
    .filter(t => t.s >= 0.15 && base.s >= 0.15 && distanciaDeMatiz(t.h, base.h) <= 20);
  return { sombra: tons.some(t => t.l <= base.l - 0.08), luz: tons.some(t => t.l >= base.l + 0.08) };
}

const r = (n: number) => Math.round(n * 2) / 2;

/** A forma sem o lugar: duas peças com a mesma assinatura são uma duplicada da outra, em outro ponto. */
export function assinaturaDaForma(o: Objeto): string | null {
  if (o.tipo === 'retangulo' || o.tipo === 'elipse') return `${o.tipo}|${r(o.largura)}|${r(o.altura)}`;
  if (o.tipo !== 'caminho') return null;
  const nos = o.contornos.flatMap(c => c.nos.map(n => [
    r(n.x - o.x), r(n.y - o.y),
    n.entrada ? `${r(n.entrada.x - o.x)},${r(n.entrada.y - o.y)}` : '-',
    n.saida ? `${r(n.saida.x - o.x)},${r(n.saida.y - o.y)}` : '-',
  ].join(':')));
  return `caminho|${nos.join(';')}`;
}

export function maiorRepeticao(p: Prancha): number {
  const contagem = new Map<string, number>();
  for (const f of partesDoAnimal(p)) {
    const a = assinaturaDaForma(f.o);
    if (a) contagem.set(a, (contagem.get(a) ?? 0) + 1);
  }
  return Math.max(0, ...contagem.values());
}

export function animalAgrupado(p: Prancha): boolean {
  const corpo = corpoDoAnimal(p);
  if (!corpo) return false;
  const grupos = achatarObjetos(p.objetos).filter(o => o.tipo === 'grupo');
  return grupos.some(g => {
    const dentroDoGrupo = new Set(achatarObjetos(g.tipo === 'grupo' ? g.filhos : []).map(o => o.id));
    return dentroDoGrupo.has(corpo.o.id)
      && partesDoAnimal(p).filter(f => dentroDoGrupo.has(f.o.id)).length >= PARTES_PEDIDAS;
  });
}

const comAnimal = <T>(c: ContextoDoDesenho, f: (p: Prancha) => T, vazio: T): T => {
  const p = pranchaDo(c, 'animal');
  return p ? f(p) : vazio;
};

const metasDoAnimal: MetaDoDesenho[] = [
  {
    id: 'partes',
    titulo: `Pôr as partes por cima do corpo: ${PARTES_PEDIDAS}, pelo menos`,
    detalhe: 'Olho, nadadeiras, listras, escamas: formas menores por cima da forma grande.',
    passos: [
      'Trabalhe do grande para o pequeno: primeiro as nadadeiras e a cabeça, depois as listras, por último as escamas.',
      'Desenhe com a Caneta (P), a Elipse (E) ou o Lápis (N), e pinte cada parte.',
      'Cada parte precisa ficar por cima do corpo na lista de camadas, com o meio dela dentro do corpo.',
    ],
    feita: c => comAnimal(c, p => partesDoAnimal(p).length >= PARTES_PEDIDAS, false),
    andamento: c => { const n = comAnimal(c, p => partesDoAnimal(p).length, 0); return n > 0 && n < PARTES_PEDIDAS ? `${n} de ${PARTES_PEDIDAS} partes` : undefined; },
  },
  {
    id: 'olho',
    titulo: 'O olho com um ponto de brilho',
    detalhe: 'Uma forma pequena e escura, e por cima dela uma menor e bem mais clara: é o brilho que faz o olho parecer vivo.',
    passos: [
      'Desenhe o olho com a Elipse (E), segurando Shift para sair um círculo, e pinte de escuro.',
      'Desenhe um círculo bem menor, branco, dentro do olho, perto da borda de cima.',
      'O brilho vai por cima do olho na lista de camadas: Objeto › Trazer para a frente, se precisar.',
    ],
    feita: c => comAnimal(c, olhoComBrilho, false),
  },
  {
    id: 'volume',
    titulo: 'Sombra e luz da mesma cor do corpo',
    detalhe: 'Uma parte num tom mais escuro da cor do corpo, que é a sombra, e outra num tom mais claro, que é a luz.',
    passos: [
      'Desenhe a sombra embaixo da barriga e pinte com a cor do corpo, só que mais escura.',
      'O conta-gotas (I) traz a cor do corpo; depois escureça no seletor de cor.',
      'Desenhe a luz no lombo, com a mesma cor mais clara.',
    ],
    feita: c => comAnimal(c, p => { const t = tonsDoCorpo(p); return t.sombra && t.luz; }, false),
    andamento: c => comAnimal(c, p => {
      const t = tonsDoCorpo(p);
      if (t.sombra === t.luz) return undefined;
      return t.sombra ? 'A sombra está lá; falta a luz' : 'A luz está lá; falta a sombra';
    }, undefined),
  },
  {
    id: 'repetir',
    titulo: 'Duplicar o que se repete: três peças iguais, pelo menos',
    detalhe: 'Escamas, listras, pintas: desenha-se uma vez e duplica-se, e todas saem iguais.',
    passos: [
      'Desenhe uma escama e pinte.',
      'Com ela escolhida, Ctrl+D duplica; arraste a cópia para o lado.',
      'Repita até ter a fileira. Mude só o lugar: girar ou esticar uma cópia faz dela outra forma.',
    ],
    feita: c => comAnimal(c, p => maiorRepeticao(p) >= 3, false),
    andamento: c => { const n = comAnimal(c, maiorRepeticao, 0); return n === 2 ? '2 de 3 peças iguais' : undefined; },
  },
  {
    id: 'agrupar',
    titulo: 'Agrupar o animal',
    detalhe: 'O corpo e as partes num grupo só, para o animal mudar de lugar inteiro.',
    passos: [
      'Escolha tudo com Ctrl+A, ou arraste um laço em volta do animal.',
      'Ctrl+G agrupa.',
      'Arraste o grupo: o animal anda inteiro, sem deixar escama para trás.',
    ],
    feita: c => comAnimal(c, animalAgrupado, false),
  },
];

/* ── O catálogo ──────────────────────────────────────────────────────────── */

export const DESENHOS: Record<TipoDeDesenho, Desenho> = {
  emblema_d1: {
    tipo: 'emblema_d1', prancha: 'emblema', nomeDoArquivo: 'emblema-d1.svg', inicial: EMBLEMA_INICIAL,
    aviso: 'Tenha o emblema D1 do uniforme ou do manual do clube na frente. A plataforma não traz a arte oficial: '
      + 'ela confere a construção — o eixo, as alturas, as peças apoiadas nas guias e a medida lida na régua.',
    metas: metasDoEmblema,
  },
  desenho_a_mao_livre: {
    tipo: 'desenho_a_mao_livre', prancha: 'desenho', nomeDoArquivo: 'desenho-a-mao-livre.svg', inicial: DESENHO_INICIAL,
    aviso: 'O desenho é de sua escolha. O que ele precisa mostrar é o lápis: os traços, a suavização, a forma fechada à mão.',
    metas: metasDaMaoLivre,
  },
  animal_em_detalhe: {
    tipo: 'animal_em_detalhe', prancha: 'animal', nomeDoArquivo: 'animal-em-detalhe.svg', inicial: ANIMAL_INICIAL,
    aviso: 'O tucunaré chegou só com a silhueta. Complete com os detalhes — ou apague e desenhe outro bicho do mesmo jeito.',
    metas: metasDoAnimal,
  },
};
