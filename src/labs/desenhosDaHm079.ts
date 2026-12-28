import {
  achatarObjetos, comCaixaRefeita, contrasteFunciona, hierarquiaFunciona, hslDe, margemMinima, margemPedida,
  pesoVisual, silhueta, textos, textosQueNaoSeLeem,
  type Arte, type Caminho, type Grupo, type Objeto, type Prancha, type Referencia, type Texto,
} from './design';
import { areaPintada, booleana, caixaDosContornos, type Caixa, type Contorno, type No } from './vetor';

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

export type TipoDeDesenho = 'emblema_d1' | 'desenho_a_mao_livre' | 'animal_em_detalhe' | 'cartaz_do_evento' | 'rosto_vetorizado'
  | 'emblema_do_clube';

/**
 * Os desenhos que esta tela abre, de qualquer trilha: os seis da HM079 e o
 * projeto de desenho vetorial da HM090. O motor é o mesmo; o tipo, não — e a
 * banca da HM079 só conhece os seis dela (`TipoDeDesenho`).
 */
export type TipoDeDesenhoDoLaboratorio = TipoDeDesenho | 'projeto_desenho_vetorial';

export interface ContextoDoDesenho {
  arte: Arte;
  /** As ferramentas que o editor avisou que agiram, pelo nome da coluna. */
  usos: readonly string[];
  /** O que o editor avisou que a pessoa olhou: `tamanhos:<prancha>`, `zoom:2:<prancha>`. */
  vistos?: readonly string[];
  /**
   * O último texto que cada bloco teve, pelo id. Converter em curvas guarda o
   * id e perde as letras: sem isto, o nome que virou desenho não se leria mais.
   */
  escritos?: Readonly<Record<string, string>>;
  /** No rosto: a pessoa disse de quem é a foto, e que pode usá-la. */
  permissao?: boolean;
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
  tipo: TipoDeDesenhoDoLaboratorio;
  /** A prancha em que o desenho acontece, e que vai para o instrutor. */
  prancha: string;
  nomeDoArquivo: string;
  inicial: Arte;
  /** O recado de quando a lição abre. */
  aviso: string;
  metas: MetaDoDesenho[];
  /**
   * O rosto: abre o rastreador de bitmap, não guarda rascunho no navegador e
   * não manda o SVG na entrega. A foto e o desenho de um rosto são dado
   * pessoal, e o computador do clube é de todo mundo.
   */
  rosto?: true;
}

/* ── O que se mede em qualquer desenho ───────────────────────────────────── */

const SEM_PALETA: Arte['paleta'] = { fundo: null, texto: null, destaque: null, apoio: null, neutro: null };
const canto = (x: number, y: number): No => ({ x, y, entrada: null, saida: null, tipo: 'canto' });

export const pranchaDo = (c: ContextoDoDesenho, id: string): Prancha | undefined =>
  c.arte.pranchas.find(p => p.id === id);

/**
 * O contorno de uma forma pintada, em coordenadas da prancha; vazio no que não
 * tem tinta. O grupo fica de fora porque os filhos já vêm um a um.
 */
export const contornosPintados = (o: Objeto): Contorno[] =>
  (o.tipo === 'grupo' ? [] : silhueta(o).filter(c => c.nos.length >= 3));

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

/* ── O cartaz de um evento ───────────────────────────────────────────────── */

/*
 * O rascunho chega com tudo o que um cartaz de primeira vez tem: o nome do
 * evento no mesmo tamanho do resto, letra amarela no branco, um bloco
 * encostado na borda e um parágrafo que ninguém lê passando. Falta dizer
 * quando e onde. O evento é a feijoada do clube, que nenhuma vereda usa; quem
 * quiser divulgar outro escreve por cima, e as contas valem do mesmo jeito.
 */
const texto = (id: string, conteudo: string, x: number, y: number, largura: number, corpo: number, cor: string,
  extra: Partial<Texto> = {}): Texto => ({
  id, nome: id, tipo: 'texto', texto: conteudo, x, y, largura, familia: 'Arial', peso: 400, corpo,
  entrelinha: 1.2, cor, alinhamento: 'esquerda', ...extra,
});

const CARTAZ_INICIAL: Arte = {
  paleta: SEM_PALETA,
  pranchas: [{
    id: 'cartaz', nome: 'Cartaz do evento', largura: 420, altura: 594, fundo: '#FFFFFF',
    objetos: [
      texto('titulo', 'Feijoada beneficente', 0, 60, 380, 22, '#F2C94C', { peso: 700 }),
      texto('chamada', 'Traga a família e os amigos: o almoço é servido no salão a partir do meio-dia, com feijoada, '
        + 'arroz, couve, farofa e laranja, e toda a renda vai para a viagem do clube ao campori do ano que vem.',
      40, 140, 340, 22, '#F2C94C'),
    ],
  }],
};

/** Uma data escrita como se escreve num cartaz: "18 de outubro", "18/10", "sábado, 18". */
export const TEM_DATA = /\b\d{1,2}\s*(?:de\s+(?:janeiro|fevereiro|março|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\b|\/\s*\d{1,2})/i;
export const PALAVRAS_DO_CARTAZ = 30;

const palavras = (p: Prancha) => textos(p).reduce((n, t) => n + (t.texto.trim().match(/\S+/g)?.length ?? 0), 0);

/** O título do cartaz: o bloco de maior peso. */
export function tituloDoCartaz(p: Prancha): Texto | null {
  const ts = textos(p);
  return ts.length === 0 ? null : ts.reduce((m, t) => (pesoVisual(t) > pesoVisual(m) ? t : m));
}

const noCartaz = <T>(c: ContextoDoDesenho, f: (p: Prancha) => T, vazio: T): T => {
  const p = pranchaDo(c, 'cartaz');
  return p ? f(p) : vazio;
};

const metasDoCartaz: MetaDoDesenho[] = [
  {
    id: 'titulo',
    titulo: 'O nome do evento é a letra maior, sozinha',
    detalhe: 'O nome bem maior que todo o resto, e nada no mesmo tamanho dele: é a primeira coisa que o olho de quem passa pega.',
    passos: [
      'Escolha o nome do evento e aumente o Corpo no painel de Propriedades.',
      'Ele precisa ficar quase o dobro do texto que mais se repete no cartaz.',
      'Nenhum outro bloco no mesmo tamanho: dois títulos e o olho não sabe por onde começar.',
    ],
    feita: c => noCartaz(c, p => { const t = tituloDoCartaz(p); return !!t && hierarquiaFunciona(p, t.id); }, false),
  },
  {
    id: 'quando-onde',
    titulo: 'Dizer quando e onde',
    detalhe: 'Um bloco com a data — "18 de outubro" ou "18/10" — e outro com o local, cada um separado do nome do evento.',
    passos: [
      'Escolha o Texto (T) e clique no cartaz.',
      'Escreva a data e a hora num bloco: "Domingo, 18 de outubro, ao meio-dia".',
      'Escreva o local em outro: "Salão da igreja".',
      'Os dois em letra média: menores que o nome, maiores que o resto.',
    ],
    feita: c => noCartaz(c, p => {
      const t = tituloDoCartaz(p);
      const outros = textos(p).filter(x => x.id !== t?.id);
      return outros.some(x => TEM_DATA.test(x.texto)) && outros.filter(x => x.texto.trim().length > 0).length >= 2;
    }, false),
  },
  {
    id: 'contraste',
    titulo: 'Toda letra se lê de longe',
    detalhe: 'Letra clara em fundo escuro, ou o contrário. Amarelo no branco não se lê do outro lado da rua.',
    passos: [
      'Abra o Medidor de contraste, no painel da direita, e clique em cada texto.',
      'Troque a cor da letra, ou ponha um retângulo escuro atrás dela, até o medidor dizer que passa.',
    ],
    feita: c => noCartaz(c, p => textos(p).length > 0 && contrasteFunciona(p), false),
    andamento: c => noCartaz(c, p => {
      const n = textosQueNaoSeLeem(p).length;
      return n > 0 && n < textos(p).length ? `${n} bloco${n > 1 ? 's' : ''} ainda não se lê${n > 1 ? 'em' : ''}` : undefined;
    }, undefined),
  },
  {
    id: 'margem',
    titulo: 'Nada encostado na borda',
    detalhe: 'Uma margem em volta de tudo: o corte da gráfica não é perfeito, e a faixa dobra na costura.',
    passos: [
      'Arraste o que está colado na borda para dentro.',
      'Um fundo que cobre o cartaz inteiro pode ir até a borda: é ele que a gráfica corta.',
    ],
    feita: c => noCartaz(c, p => textos(p).length > 0 && margemMinima(p) >= margemPedida(p), false),
  },
  {
    id: 'pouco',
    titulo: `Caber numa olhada: até ${PALAVRAS_DO_CARTAZ} palavras`,
    detalhe: 'O que não se lê em poucos segundos vai no folheto, e não no cartaz.',
    passos: [
      'Corte o parágrafo comprido: deixe só o que quem passa precisa saber para ir.',
      'Os detalhes — o cardápio, para onde vai a renda — vão no folheto ou na mensagem do grupo.',
    ],
    feita: c => noCartaz(c, p => { const n = palavras(p); return n >= 3 && n <= PALAVRAS_DO_CARTAZ; }, false),
    andamento: c => noCartaz(c, p => { const n = palavras(p); return n > PALAVRAS_DO_CARTAZ ? `${n} palavras` : undefined; }, undefined),
  },
  {
    id: 'desenho',
    titulo: 'Um desenho vetorial no cartaz: três formas, pelo menos',
    detalhe: 'O cartaz também é desenho: a panela, o sol, a moldura — formas pintadas feitas no programa.',
    passos: [
      'Desenhe com a Elipse (E), o Retângulo (R), a Caneta (P) ou o Lápis (N).',
      'Pinte cada forma, e ponha atrás do texto as que forem fundo.',
    ],
    feita: c => noCartaz(c, p => formasPintadas(p).length >= 3, false),
    andamento: c => noCartaz(c, p => { const n = formasPintadas(p).length; return n > 0 && n < 3 ? `${n} de 3 formas` : undefined; }, undefined),
  },
];

/* ── O rosto vetorizado ──────────────────────────────────────────────────── */

/*
 * Os dois caminhos da lição, um depois do outro: o rastreador de bitmap faz a
 * mancha geral das cores, e a caneta, por cima da foto meio apagada, acerta o
 * que ficou estranho. A foto nunca chega ao arquivo: ela é uma referência, e
 * referência não sai no SVG.
 */
export const ID_DA_FOTO = 'foto-do-rosto';
export const ID_DO_RASTREIO = 'rastreio';
export const OPACIDADE_DO_DECALQUE = 0.6;
export const CORES_DO_ROSTO = { minimo: 2, maximo: 6 } as const;
/** A menor mancha que fica, em fração da área da foto: o que é menor que isso é sujeira. */
export const MENOR_MANCHA = 0.001;

const ROSTO_INICIAL: Arte = {
  paleta: SEM_PALETA,
  pranchas: [{ id: 'rosto', nome: 'Rosto vetorizado', largura: 480, altura: 600, fundo: '#FFFFFF', objetos: [] }],
};

export const fotoDoRosto = (p: Prancha) =>
  p.objetos.find((o): o is Referencia => o.tipo === 'referencia' && o.id === ID_DA_FOTO && !!o.imagem);
export const rastreioDoRosto = (p: Prancha) =>
  p.objetos.find((o): o is Grupo => o.tipo === 'grupo' && o.id === ID_DO_RASTREIO);
const caminhosDoRastreio = (p: Prancha) =>
  achatarObjetos(rastreioDoRosto(p)?.filhos ?? []).filter((o): o is Caminho => o.tipo === 'caminho');

export function coresDoRastreio(p: Prancha): number {
  return new Set(caminhosDoRastreio(p).map(c => c.preenchimento?.toUpperCase()).filter(Boolean)).size;
}

/** A menor mancha do rastreio, em fração da área da foto. */
export function menorManchaDoRastreio(p: Prancha): number {
  const foto = fotoDoRosto(p);
  const areas = caminhosDoRastreio(p).flatMap(c => c.contornos.map(k => areaPintada([k])));
  if (!foto || areas.length === 0) return 0;
  return Math.min(...areas) / (foto.largura * foto.altura);
}

const noRosto = <T>(c: ContextoDoDesenho, f: (p: Prancha) => T, vazio: T): T => {
  const p = pranchaDo(c, 'rosto');
  return p ? f(p) : vazio;
};

const metasDoRosto: MetaDoDesenho[] = [
  {
    id: 'permissao',
    titulo: 'Dizer de quem é o rosto',
    detalhe: 'A foto é sua, ou de alguém que deixou — e, se for de outra criança ou adolescente, com a permissão de quem cuida dela.',
    passos: [
      'Abra Objeto › Vetorizar bitmap….',
      'Marque a caixa que diz de quem é a foto. Sem ela, o programa não abre foto nenhuma.',
    ],
    feita: c => c.permissao === true,
  },
  {
    id: 'foto',
    titulo: 'Trazer a foto para baixo do desenho',
    detalhe: 'A foto entra travada, por baixo de tudo, e fica só no seu navegador: ela não vai para o servidor.',
    passos: [
      'Em Vetorizar bitmap, aperte Escolher foto e escolha a foto do rosto.',
      'Ela aparece na prancha, e na lista de camadas como "Foto do rosto (bloqueada)".',
    ],
    feita: c => noRosto(c, p => !!fotoDoRosto(p), false),
  },
  {
    id: 'transparencia',
    titulo: 'Pôr o filtro de transparência na foto',
    detalhe: `A foto meio apagada, com opacidade de ${OPACIDADE_DO_DECALQUE * 100}% ou menos: dá para ver o desenho por cima dela.`,
    passos: [
      'Em Vetorizar bitmap, baixe a Opacidade da foto.',
      'A foto clareia na prancha, e o que se desenha por cima passa a se ver.',
    ],
    feita: c => noRosto(c, p => { const f = fotoDoRosto(p); return !!f && f.opacidade <= OPACIDADE_DO_DECALQUE; }, false),
  },
  {
    id: 'rastrear',
    titulo: 'Vetorizar a foto com o rastreador',
    detalhe: 'O rastreador lê a foto e desenha sozinho as manchas de cor parecida.',
    passos: [
      'Em Vetorizar bitmap, aperte Rastrear.',
      'Aparece o grupo "Rosto vetorizado" por cima da foto: são caminhos, e dá para editar cada um.',
      'Rastrear de novo troca o grupo anterior pelo novo.',
    ],
    feita: c => c.usos.includes('Vetorizar bitmap') && noRosto(c, p => caminhosDoRastreio(p).length >= 2, false),
  },
  {
    id: 'cores',
    titulo: `Poucas cores: de ${CORES_DO_ROSTO.minimo} a ${CORES_DO_ROSTO.maximo}`,
    detalhe: 'Poucas cores dão formas grandes e simples, com cara de cartaz; muitas dão formas pequenas e um arquivo pesado.',
    passos: [
      `Baixe o controle Cores para ${CORES_DO_ROSTO.maximo} ou menos.`,
      'Rastreie de novo e compare.',
    ],
    feita: c => noRosto(c, p => { const n = coresDoRastreio(p); return n >= CORES_DO_ROSTO.minimo && n <= CORES_DO_ROSTO.maximo; }, false),
    andamento: c => noRosto(c, p => { const n = coresDoRastreio(p); return n > CORES_DO_ROSTO.maximo ? `${n} cores` : undefined; }, undefined),
  },
  {
    id: 'manchas',
    titulo: 'Descartar as manchas pequenas',
    detalhe: 'As regiões tão pequenas que só seriam sujeira saem do desenho.',
    passos: [
      'Suba o controle Manchas e rastreie de novo.',
      'Os pontinhos soltos no rosto somem, e as formas grandes ficam.',
    ],
    feita: c => noRosto(c, p => caminhosDoRastreio(p).length > 0 && menorManchaDoRastreio(p) >= MENOR_MANCHA, false),
  },
  {
    id: 'caneta',
    titulo: 'Acertar um contorno à mão, por cima da foto',
    detalhe: 'O rastreador erra no que é pequeno — o olho, a boca. Por cima da foto meio apagada, contorne um deles com a caneta.',
    passos: [
      'Escolha a Caneta (P) e contorne o olho ou a boca, nó por nó, olhando a foto embaixo.',
      'Feche o contorno clicando no primeiro nó, e pinte.',
      'Ou ajuste os nós de uma mancha do rastreio com a ferramenta de nós (A).',
    ],
    feita: c => noRosto(c, p => {
      const foto = fotoDoRosto(p);
      if (!foto || !['Caneta', 'Curvatura', 'Lápis', 'Editar nós'].some(u => c.usos.includes(u))) return false;
      if (c.usos.includes('Editar nós') && caminhosDoRastreio(p).length > 0) return true;
      const doRastreio = new Set(caminhosDoRastreio(p).map(k => k.id));
      return achatarObjetos(p.objetos).some(o => o.tipo === 'caminho' && !doRastreio.has(o.id)
        && o.contornos.some(k => k.nos.length >= 3)
        && dentro(centro(caixaDosContornos(o.contornos)), { x: foto.x, y: foto.y, largura: foto.largura, altura: foto.altura }));
    }, false),
  },
];

/* ── O emblema do clube ou da unidade ────────────────────────────────────── */

/*
 * O emblema vai ao crachá, pequeno, e à bandeira, grande, e a teoria pede
 * três coisas por isso: poucas cores, formas fortes e o texto em curvas antes
 * da gráfica. O nome chega escrito em Space Mono, que é a fonte cujo arquivo
 * o programa tem — converter qualquer outra é o "o arquivo da fonte não está
 * neste computador" que a lição ensina a esperar.
 */
const MOLDE_DO_NOME = 'Nome do clube';

const EMBLEMA_DO_CLUBE_INICIAL: Arte = {
  paleta: SEM_PALETA,
  pranchas: [{
    id: 'emblema', nome: 'Emblema do clube', largura: 400, altura: 400, fundo: '#FFFFFF',
    objetos: [texto('nome', MOLDE_DO_NOME, 80, 300, 240, 28, '#1F2A24', { familia: 'Space Mono', peso: 700, alinhamento: 'centro' })],
  }],
};

const noEmblemaDoClube = <T>(c: ContextoDoDesenho, f: (p: Prancha) => T, vazio: T): T => {
  const p = pranchaDo(c, 'emblema');
  return p ? f(p) : vazio;
};

/** A forma do emblema: a maior forma pintada, se ela ocupa boa parte da prancha. */
export function formaDoEmblema(p: Prancha) {
  const fs = formasPintadas(p);
  if (fs.length === 0) return null;
  const maior = fs.reduce((m, f) => (f.area > m.area ? f : m));
  return maior.area >= 0.3 * p.largura * p.altura ? maior : null;
}

/** Os blocos de texto e o que virou curva de um deles: o id é o mesmo, e o último texto dele está em `escritos`. */
function nomesDoEmblema(c: ContextoDoDesenho, p: Prancha): { id: string; texto: string; emCurvas: boolean }[] {
  return achatarObjetos(p.objetos).flatMap((o): { id: string; texto: string; emCurvas: boolean }[] => {
    if (o.tipo === 'texto') return [{ id: o.id, texto: o.texto, emCurvas: false }];
    const escrito = c.escritos?.[o.id];
    return o.tipo === 'caminho' && escrito !== undefined ? [{ id: o.id, texto: escrito, emCurvas: true }] : [];
  });
}

const nomeDeVerdade = (t: string) => t.trim() !== MOLDE_DO_NOME && (t.match(/\p{L}/gu)?.length ?? 0) >= 3;

/** As tintas do emblema: preenchimentos e traços, sem repetir. */
export function tintasDoEmblema(p: Prancha): string[] {
  const tintas = new Set<string>();
  for (const o of achatarObjetos(p.objetos)) {
    const c = corDe(o);
    if (c && contornosPintados(o).length > 0) tintas.add(c.toUpperCase());
    if (o.tipo === 'texto') tintas.add(o.cor.toUpperCase());
    if ((o.tipo === 'caminho' || o.tipo === 'retangulo' || o.tipo === 'elipse') && o.traco) tintas.add(o.traco.cor.toUpperCase());
  }
  return [...tintas];
}

const metasDoEmblemaDoClube: MetaDoDesenho[] = [
  {
    id: 'forma',
    titulo: 'A forma do emblema',
    detalhe: 'Uma forma grande e pintada, que ocupa boa parte da prancha: o escudo, o círculo, o losango da unidade.',
    passos: [
      'Desenhe a forma com a Elipse (E), o Polígono ou a Caneta (P).',
      'Ela precisa cobrir pelo menos um terço da prancha: é a base de tudo.',
      'Pinte com a cor principal do clube ou da unidade.',
    ],
    feita: c => noEmblemaDoClube(c, p => formaDoEmblema(p) !== null, false),
  },
  {
    id: 'simbolo',
    titulo: 'Um símbolo por cima da forma: duas peças, pelo menos',
    detalhe: 'O que representa o clube ou a unidade — o bicho, a árvore, a estrela —, em peças pintadas por cima da forma.',
    passos: [
      'Desenhe o símbolo com a Caneta, as formas ou o Lápis.',
      'As peças ficam por cima da forma na lista de camadas, com o meio delas dentro dela.',
      'Formas fortes: o emblema vai ser visto pequeno, e detalhe fino some.',
    ],
    feita: c => noEmblemaDoClube(c, p => {
      const base = formaDoEmblema(p);
      if (!base) return false;
      const caixa = caixaDosContornos(base.contornos);
      const nomes = new Set(nomesDoEmblema(c, p).map(n => n.id));
      return formasPintadas(p).filter(f => f.ordem > base.ordem && !nomes.has(f.o.id)
        && dentro(centro(caixaDosContornos(f.contornos)), caixa)).length >= 2;
    }, false),
  },
  {
    id: 'nome',
    titulo: 'O nome do clube ou da unidade',
    detalhe: 'Troque "Nome do clube" pelo nome de verdade.',
    passos: [
      'Escolha o texto com a Seleção (V).',
      'No painel de Propriedades, troque o Conteúdo do texto pelo nome do clube ou da unidade.',
      'Deixe na fonte Space Mono: é a que se converte em curvas neste programa.',
    ],
    feita: c => noEmblemaDoClube(c, p => nomesDoEmblema(c, p).some(n => nomeDeVerdade(n.texto)), false),
  },
  {
    id: 'cores',
    titulo: 'Poucas cores: de duas a quatro',
    detalhe: 'Cada cor a mais é uma linha a mais no bordado e um custo a mais na gráfica.',
    passos: [
      'Conte as cores do emblema: preenchimentos, traços e a letra.',
      'Se passar de quatro, troque as parecidas por uma só com o Conta-gotas (I).',
    ],
    feita: c => noEmblemaDoClube(c, p => { const n = tintasDoEmblema(p).length; return formaDoEmblema(p) !== null && n >= 2 && n <= 4; }, false),
    andamento: c => noEmblemaDoClube(c, p => { const n = tintasDoEmblema(p).length; return n > 4 ? `${n} cores` : undefined; }, undefined),
  },
  {
    id: 'curvas',
    titulo: 'Converter o nome em curvas',
    detalhe: 'Antes da gráfica, o texto vira desenho: assim a letra sai igual num computador que não tem a fonte.',
    passos: [
      'Com o nome escrito, escolha o texto.',
      'Objeto › Converter em curvas.',
      'Na lista de camadas, ele continua com o nome, mas agora é um caminho: as letras não se editam mais.',
    ],
    feita: c => noEmblemaDoClube(c, p => {
      const ns = nomesDoEmblema(c, p);
      return c.usos.includes('Converter em curvas') && ns.length > 0
        && ns.every(n => n.emCurvas) && ns.some(n => nomeDeVerdade(n.texto));
    }, false),
  },
  {
    id: 'pequeno',
    titulo: 'Conferir no tamanho do crachá',
    detalhe: 'Olhar o emblema pequeno, como ele vai ficar no crachá.',
    passos: [
      'Exibir › Ver em 64, 32 e 16 px: o painel da direita mostra o emblema nos três tamanhos.',
      'O que some em 32 pixels é detalhe demais: engrosse, ou tire.',
    ],
    feita: c => !!c.vistos?.includes('tamanhos:emblema'),
  },
  {
    id: 'agrupar',
    titulo: 'Agrupar o emblema',
    detalhe: 'A forma, o símbolo e o nome num grupo só, para ele mudar de tamanho inteiro.',
    passos: [
      'Escolha tudo com Ctrl+A.',
      'Ctrl+G agrupa.',
    ],
    feita: c => noEmblemaDoClube(c, p => {
      const base = formaDoEmblema(p);
      if (!base) return false;
      return achatarObjetos(p.objetos).some(g => {
        if (g.tipo !== 'grupo') return false;
        const ids = new Set(achatarObjetos(g.filhos).map(o => o.id));
        return ids.has(base.o.id) && ids.size >= 4;
      });
    }, false),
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
  cartaz_do_evento: {
    tipo: 'cartaz_do_evento', prancha: 'cartaz', nomeDoArquivo: 'cartaz-do-evento.svg', inicial: CARTAZ_INICIAL,
    aviso: 'O rascunho do cartaz da feijoada chegou como todo primeiro cartaz chega. Arrume este, ou escreva por cima o evento do seu clube ou da sua igreja.',
    metas: metasDoCartaz,
  },
  rosto_vetorizado: {
    tipo: 'rosto_vetorizado', prancha: 'rosto', nomeDoArquivo: 'rosto-vetorizado.svg', inicial: ROSTO_INICIAL, rosto: true,
    aviso: 'A foto é lida no seu navegador e não vai para o servidor. Nem a foto nem o desenho ficam guardados aqui: recarregar a página começa de novo.',
    metas: metasDoRosto,
  },
  emblema_do_clube: {
    tipo: 'emblema_do_clube', prancha: 'emblema', nomeDoArquivo: 'emblema-do-clube.svg', inicial: EMBLEMA_DO_CLUBE_INICIAL,
    aviso: 'O emblema do seu clube ou da sua unidade: se já existe um, tenha ele na frente; se não, este é o primeiro.',
    metas: metasDoEmblemaDoClube,
  },
};
