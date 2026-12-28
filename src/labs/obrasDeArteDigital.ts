/**
 * O caderno das cinco obras — HM090 requisito 8.
 *
 * "Apresentar as imagens de, pelo menos, 5 artes digitais e dizer o nome do
 * autor e da obra." O dono da plataforma decidiu que a plataforma não hospeda
 * a imagem de ninguém: a obra é de quem a fez, e uma cópia guardada aqui seria
 * distribuir arte alheia. O caderno guarda o que se diz de cada obra — o nome,
 * o autor, o ano, o tipo de arte digital — e o link da fonte oficial, que é
 * onde o instrutor vê a imagem.
 *
 * ── O que se confere, e o que não se confere ──────────────────────────────
 * A plataforma não tem como saber se a obra existe nem se o autor é aquele: é
 * o instrutor que abre o link e confere. O que dá para conferir é o que faz a
 * apresentação ficar de pé:
 *
 * - cada obra tem nome e autor, que é o que o requisito pede com todas as
 *   letras;
 * - o ano tem quatro algarismos e cai entre o começo da arte digital e hoje;
 * - o tipo é um dos que a trilha ensina, ou "outra";
 * - a fonte é oficial: a página do museu, da galeria, da instituição ou do
 *   próprio artista. Quem repostou, a loja que vende camiseta com a imagem e
 *   o buscador de imagens não são a fonte da obra, e é o erro de todo mundo na
 *   primeira vez — o primeiro resultado do buscador é quase sempre um deles;
 * - são cinco obras diferentes, e não a mesma cinco vezes;
 * - cada uma tem uma frase dizendo o que a faz ser arte digital, que é o que o
 *   desbravador vai dizer ao apresentar.
 *
 * Nada aqui abre verde: as metas só olham as obras que já têm nome e autor, e
 * exigem cinco delas antes de dizer que o resto confere — zero obra sem ano
 * não é obra com ano.
 */

import { diaEmBrasilia } from '../lib/diaEmBrasilia';

export type TipoDeArte =
  | 'fractal' | 'interativa' | 'imersiva'
  | 'pintura' | 'digigravura' | 'modelagem' | 'fotografia'
  | 'animacao' | 'video' | 'ciberart'
  | '2d' | '3d' | 'pixel' | 'vetor' | 'outra';

/** Os tipos e as categorias que a trilha ensina, nos módulos 3 e 4. */
export const TIPOS: { id: TipoDeArte; nome: string }[] = [
  { id: 'fractal', nome: 'Arte fractal' },
  { id: 'interativa', nome: 'Arte interativa' },
  { id: 'imersiva', nome: 'Arte imersiva' },
  { id: 'pintura', nome: 'Pintura digital' },
  { id: 'digigravura', nome: 'Digigravura' },
  { id: 'modelagem', nome: 'Modelagem digital' },
  { id: 'fotografia', nome: 'Fotografia digital' },
  { id: 'animacao', nome: 'Animação digital' },
  { id: 'video', nome: 'Vídeo digital' },
  { id: 'ciberart', nome: 'Ciberart' },
  { id: '2d', nome: 'Arte digital 2D' },
  { id: '3d', nome: 'Arte digital 3D' },
  { id: 'pixel', nome: 'Pixel art' },
  { id: 'vetor', nome: 'Desenho vetorial' },
  { id: 'outra', nome: 'Outra forma de arte digital' },
];

export type OrigemDaFonte = 'museu' | 'artista' | 'instituicao' | 'repostagem' | 'loja' | 'buscador';

/**
 * De onde é a página do link. As três primeiras são fontes oficiais; as três
 * últimas aparecem na lista porque é onde todo mundo cai na primeira vez, e
 * escondê-las faria a escolha parecer óbvia.
 */
export const ORIGENS: { id: OrigemDaFonte; nome: string; oficial: boolean }[] = [
  { id: 'museu', nome: 'Museu ou galeria que guarda ou expôs a obra', oficial: true },
  { id: 'artista', nome: 'Página do próprio artista', oficial: true },
  { id: 'instituicao', nome: 'Universidade ou enciclopédia que cita as fontes', oficial: true },
  { id: 'repostagem', nome: 'Perfil de alguém que repostou a imagem', oficial: false },
  { id: 'loja', nome: 'Loja que vende produtos com a imagem', oficial: false },
  { id: 'buscador', nome: 'Resultado do buscador de imagens', oficial: false },
];

export interface Obra {
  id: string;
  titulo: string;
  autor: string;
  /** Como foi digitado: a conferência diz o que há de errado com ele. */
  ano: string;
  tipo: TipoDeArte | '';
  link: string;
  origem: OrigemDaFonte | '';
  /** O que faz a obra ser arte digital, com as palavras de quem apresenta. */
  porQue: string;
}

/* `type`, e não `interface`: o caderno viaja para o rascunho do navegador. */
export type CadernoDeObras = { obras: Obra[] };

export const PEDIDAS = 5;
/** A arte digital começa nos anos 1950: antes disso não há obra que seja ela. */
export const PRIMEIRO_ANO = 1950;
export const PALAVRAS_DO_PORQUE = 8;

export const obraVazia = (id: string): Obra => ({
  id, titulo: '', autor: '', ano: '', tipo: '', link: '', origem: '', porQue: '',
});

export const CADERNO_INICIAL: CadernoDeObras = {
  obras: Array.from({ length: PEDIDAS }, (_, i) => obraVazia(`obra-${i + 1}`)),
};

const normalizar = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

export const palavras = (s: string) => normalizar(s).split(/[^a-z0-9]+/).filter(Boolean);

/** Tem nome e autor: é com estas que as outras contas se fazem. */
export const temNomeEAutor = (o: Obra) => o.titulo.trim().length >= 2 && o.autor.trim().length >= 2;

export const obrasComNome = (c: CadernoDeObras) => c.obras.filter(temNomeEAutor);

/** O nome que a dica usa para apontar a obra sem dizer o número da linha. */
export const rotuloDa = (o: Obra) => `“${o.titulo.trim()}”`;

/* ── O ano ────────────────────────────────────────────────────────────── */

export function problemaDoAno(o: Obra, hoje = diaEmBrasilia()): string | undefined {
  const ano = o.ano.trim();
  const esteAno = Number(hoje.slice(0, 4));
  if (!ano) return 'falta o ano';
  if (!/^\d{4}$/.test(ano)) return 'o ano se escreve com quatro algarismos';
  const n = Number(ano);
  if (n < PRIMEIRO_ANO) return 'a arte digital começou nos anos 1950: confira o ano na fonte';
  if (n > esteAno) return 'o ano ainda não chegou: confira na fonte';
  return undefined;
}

/* ── A fonte ──────────────────────────────────────────────────────────── */

/*
  Endereços que só apontam para a imagem de outro lugar. Não é lista de sites
  ruins: é a lista de quem nunca é a fonte de uma obra, por mais que o
  resultado apareça em primeiro. Vai pelo caminho, e não só pelo domínio: a
  página de um museu no Google Arts & Culture é a fonte, e a pesquisa de
  imagens do Google não é.
*/
function soApontaParaAObra(host: string, caminho: string): boolean {
  const de = (dominio: string) => host === dominio || host.endsWith(`.${dominio}`) || host.includes(`.${dominio}.`) || host.startsWith(`${dominio}.`);
  if (de('pinterest')) return true;
  if (de('duckduckgo') || de('yandex')) return true;
  if (host.startsWith('images.google.')) return true;
  if ((de('google') || de('bing')) && /^\/(search|imgres|images)\b/.test(caminho)) return true;
  return false;
}

export function hostDo(link: string): string | undefined {
  try {
    const u = new URL(link.trim());
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return undefined;
    return u.hostname.toLowerCase();
  } catch {
    return undefined;
  }
}

export function problemaDaFonte(o: Obra): string | undefined {
  const link = o.link.trim();
  if (!link) return 'falta o link da fonte';
  const host = hostDo(link);
  if (!host || !host.includes('.')) return 'o link começa com https:// e leva à página da obra';
  let caminho = '/';
  try { caminho = new URL(link).pathname; } catch { /* já conferido acima */ }
  if (caminho === '/' || caminho === '') return 'o link leva à página inicial do site, e não à página da obra';
  if (soApontaParaAObra(host, caminho)) {
    return 'esse endereço é de um buscador ou de um mural de imagens, que só aponta para a obra';
  }
  if (!o.origem) return 'falta dizer de onde é a página';
  const origem = ORIGENS.find(x => x.id === o.origem);
  if (!origem?.oficial) return 'essa página não é a fonte oficial da obra';
  return undefined;
}

/* ── A meta ───────────────────────────────────────────────────────────── */

export interface MetaDasObras {
  id: string;
  titulo: string;
  passos: string[];
  feita: (c: CadernoDeObras) => boolean;
  /** "3 de 5", enquanto a meta não está feita. */
  andamento: (c: CadernoDeObras) => string | undefined;
  /** Uma dica por obra que não confere agora, sem nunca dizer a resposta. */
  dicas: (c: CadernoDeObras) => string[];
}

/** Uma conta por obra: as cinco com nome e autor, e cada uma conferida. */
function porObra(
  ok: (o: Obra) => boolean,
  dica: (o: Obra) => string,
  rotulo: string,
): Pick<MetaDasObras, 'feita' | 'andamento' | 'dicas'> {
  return {
    feita: c => {
      const com = obrasComNome(c);
      return com.length >= PEDIDAS && com.every(ok);
    },
    andamento: c => {
      const com = obrasComNome(c);
      if (com.length === 0) return undefined;
      return `${com.filter(ok).length} de ${Math.max(com.length, PEDIDAS)} ${rotulo}`;
    },
    dicas: c => obrasComNome(c).filter(o => !ok(o)).map(dica),
  };
}

const repetidas = (c: CadernoDeObras): Set<string> => {
  const vistas = new Map<string, string>();
  const rep = new Set<string>();
  for (const o of obrasComNome(c)) {
    for (const chave of [`obra:${normalizar(o.titulo)}|${normalizar(o.autor)}`, o.link.trim() ? `link:${o.link.trim().toLowerCase()}` : '']) {
      if (!chave) continue;
      const antes = vistas.get(chave);
      if (antes && antes !== o.id) { rep.add(o.id); rep.add(antes); } else vistas.set(chave, o.id);
    }
  }
  return rep;
};

const porQueProprio = (c: CadernoDeObras) => {
  const textos = obrasComNome(c).map(o => normalizar(o.porQue));
  return (o: Obra) => {
    const t = normalizar(o.porQue);
    return palavras(o.porQue).length >= PALAVRAS_DO_PORQUE && textos.filter(x => x === t).length === 1
      && t !== normalizar(o.titulo);
  };
};

export const METAS_DAS_OBRAS: MetaDasObras[] = [
  {
    id: 'cinco',
    titulo: 'Cinco obras, com o nome e o autor de cada uma',
    passos: [
      'Pense em obras de arte digital que você já viu: num museu, num filme, num jogo, numa exposição.',
      'Procure cada uma numa fonte confiável e anote o nome da obra e o nome de quem a fez.',
      'Preencha as cinco linhas do caderno. Se quiser mostrar mais, acrescente outras.',
    ],
    feita: c => obrasComNome(c).length >= PEDIDAS,
    andamento: c => `${Math.min(obrasComNome(c).length, PEDIDAS)} de ${PEDIDAS} com nome e autor`,
    dicas: () => [],
  },
  {
    id: 'ano',
    titulo: 'O ano de cada obra',
    passos: [
      'Na página da fonte, procure quando a obra foi feita ou exposta pela primeira vez.',
      'Escreva o ano com os quatro algarismos.',
    ],
    ...porObra(o => !problemaDoAno(o), o => `Em ${rotuloDa(o)}: ${problemaDoAno(o)}.`, 'com o ano'),
  },
  {
    id: 'tipo',
    titulo: 'O tipo de arte digital de cada obra',
    passos: [
      'Olhe a obra e pergunte o que ela faz: repete a forma? Responde a quem participa? Se move? Foi desenhada em pixels ou em formas?',
      'Escolha o tipo ou a categoria que mais a define. Se nenhum servir, escolha "Outra" e explique na frase.',
    ],
    ...porObra(o => o.tipo !== '', o => `Em ${rotuloDa(o)}: que tipo de arte digital ela é? Pense no que a obra faz.`, 'com o tipo'),
  },
  {
    id: 'fonte',
    titulo: 'A fonte oficial de cada obra',
    passos: [
      'Abra a página do museu, da galeria, da instituição ou do próprio artista que mostra a obra.',
      'Copie o endereço da barra do navegador, com o https:// do começo, e cole no caderno.',
      'Diga de onde é a página. Perfil que repostou, loja e buscador de imagens não são a fonte da obra.',
    ],
    ...porObra(o => !problemaDaFonte(o), o => `Em ${rotuloDa(o)}: ${problemaDaFonte(o)}.`, 'com a fonte oficial'),
  },
  {
    id: 'diferentes',
    titulo: 'Cinco obras diferentes',
    passos: [
      'Confira que nenhuma obra aparece duas vezes, nem com o mesmo link.',
      'Se duas forem a mesma, troque uma delas por outra obra.',
    ],
    feita: c => obrasComNome(c).length >= PEDIDAS && repetidas(c).size === 0,
    andamento: c => {
      const n = repetidas(c).size;
      return obrasComNome(c).length === 0 ? undefined : n === 0 ? 'nenhuma repetida' : `${n} repetidas`;
    },
    dicas: c => {
      const rep = repetidas(c);
      return obrasComNome(c).filter(o => rep.has(o.id)).map(o => `Em ${rotuloDa(o)}: ela, ou o link dela, aparece em outra linha do caderno.`);
    },
  },
  {
    id: 'porque',
    titulo: 'O que faz cada uma ser arte digital',
    passos: [
      'Para cada obra, escreva uma frase com as suas palavras: o que nela é digital?',
      `Pelo menos ${PALAVRAS_DO_PORQUE} palavras, e uma frase diferente para cada obra.`,
    ],
    feita: c => {
      const ok = porQueProprio(c);
      const com = obrasComNome(c);
      return com.length >= PEDIDAS && com.every(ok);
    },
    andamento: c => {
      const ok = porQueProprio(c);
      const com = obrasComNome(c);
      return com.length === 0 ? undefined : `${com.filter(ok).length} de ${Math.max(com.length, PEDIDAS)} com a frase`;
    },
    dicas: c => {
      const ok = porQueProprio(c);
      return obrasComNome(c).filter(o => !ok(o)).map(o =>
        palavras(o.porQue).length < PALAVRAS_DO_PORQUE
          ? `Em ${rotuloDa(o)}: a frase precisa de pelo menos ${PALAVRAS_DO_PORQUE} palavras. O que nela foi feito com o computador?`
          : `Em ${rotuloDa(o)}: a frase é igual à de outra obra, ou repete o nome. O que só esta obra tem?`);
    },
  },
];

/** O que se entrega: a lista que o instrutor vai abrir, link por link. */
export const obrasParaEntregar = (c: CadernoDeObras) =>
  obrasComNome(c).map(o => ({
    titulo: o.titulo.trim(), autor: o.autor.trim(), ano: o.ano.trim(), tipo: o.tipo,
    link: o.link.trim(), origem: o.origem, porQue: o.porQue.trim(),
  }));
