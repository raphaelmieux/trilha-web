/**
 * O projeto de desenho vetorial da HM090 — requisito 13.1.
 *
 * "Fazer um projeto digital de desenho vetorial, 100% de sua autoria." É o
 * editor de design dos desenhos da HM079, com a mesma moldura e a mesma
 * entrega em SVG (`DesenhoVetorialLab`), partindo de uma prancha em branco: o
 * motor é o mesmo, e o tipo é da HM090.
 *
 * O que se confere é o que um desenho vetorial de autoria própria tem que um
 * desenho copiado não tem, e só o que dá para ler da prancha:
 *
 * - **formas desenhadas na prancha**, e nada colado por cima: foto posta no
 *   desenho e imagem de referência são de outro alguém, ou são o rascunho, e
 *   não o desenho;
 * - **uma curva feita à mão**, com as alças da caneta: é o gesto que separa o
 *   desenho vetorial de um amontoado de retângulos;
 * - **cores escolhidas**, e não só o cinza de quando a forma nasce;
 * - **a assinatura**, num texto na prancha, como todo artista assina a obra.
 *
 * O que a prancha não diz — que a ideia é sua, que não se decalcou o
 * desenho de ninguém — a lição de teoria do módulo 6 ensina, e o instrutor
 * confere conversando. Nenhuma conta aqui finge que mede isso.
 */

import { achatarObjetos, type Arte, type Prancha } from './design';
import { formasPintadas, pranchaDo, type ContextoDoDesenho, type Desenho, type MetaDoDesenho } from './desenhosDaHm079';

export const PRANCHA_DO_PROJETO = 'projeto';
export const FORMAS_PEDIDAS = 8;
export const CORES_PEDIDAS = 3;

/** O cinza com que a forma nasce no editor: não é cor escolhida por ninguém. */
const CORES_DE_FABRICA = new Set(['#cccccc', '#c8c8c8', '#d9d9d9', '#bfbfbf', '#808080', '#999999']);

const PROJETO_INICIAL: Arte = {
  paleta: { fundo: null, texto: null, destaque: null, apoio: null, neutro: null },
  pranchas: [{ id: PRANCHA_DO_PROJETO, nome: 'Projeto de desenho vetorial', largura: 800, altura: 600, fundo: '#FFFFFF', objetos: [] }],
};

const prancha = (c: ContextoDoDesenho): Prancha | undefined => pranchaDo(c, PRANCHA_DO_PROJETO);

/** Foto e imagem de referência coladas na prancha: não são o desenho. */
export const coladas = (p: Prancha) =>
  achatarObjetos(p.objetos).filter(o => o.tipo === 'foto' || o.tipo === 'referencia');

/** Os caminhos com pelo menos um nó de curva: alguém puxou a alça. */
export const comCurva = (p: Prancha) =>
  achatarObjetos(p.objetos).filter(o => o.tipo === 'caminho'
    && o.contornos.some(ct => ct.nos.some(n => n.entrada !== null || n.saida !== null)));

/** As cores de preenchimento escolhidas, sem o cinza de fábrica. */
export function coresEscolhidas(p: Prancha): Set<string> {
  const cores = new Set<string>();
  for (const { o } of formasPintadas(p)) {
    const cor = o.tipo === 'retangulo' || o.tipo === 'elipse' || o.tipo === 'caminho' ? o.preenchimento : null;
    if (cor && !CORES_DE_FABRICA.has(cor.toLowerCase())) cores.add(cor.toLowerCase());
  }
  return cores;
}

/**
 * O texto que assina o desenho: pelo menos duas letras, e não o "Texto" com que
 * a ferramenta o cria — esse ninguém escreveu.
 */
export const assinatura = (p: Prancha) =>
  achatarObjetos(p.objetos).find(o => o.tipo === 'texto'
    && o.texto.replace(/[^\p{L}]/gu, '').length >= 2 && o.texto.trim().toLowerCase() !== 'texto');

const metasDoProjeto: MetaDoDesenho[] = [
  {
    id: 'formas',
    titulo: `Desenhar ${FORMAS_PEDIDAS} formas, pelo menos, sem nada colado`,
    detalhe: 'O desenho é seu e de sua escolha: um bicho, a barraca, a fogueira, o emblema da unidade. Nada de foto ou imagem colada na prancha.',
    passos: [
      'Pense no que vai desenhar. Se quiser, faça um rascunho no papel antes.',
      'Use o Retângulo (M), a Elipse (L) e a Caneta (P) para montar o desenho, forma por forma.',
      'Se houver foto ou imagem colada na prancha, apague: ela não é desenho seu.',
    ],
    feita: c => { const p = prancha(c); return !!p && formasPintadas(p).length >= FORMAS_PEDIDAS && coladas(p).length === 0; },
    andamento: c => {
      const p = prancha(c);
      if (!p) return undefined;
      const n = formasPintadas(p).length;
      if (coladas(p).length > 0) return `${Math.min(n, FORMAS_PEDIDAS)} de ${FORMAS_PEDIDAS} formas — há imagem colada na prancha`;
      return n > 0 && n < FORMAS_PEDIDAS ? `${n} de ${FORMAS_PEDIDAS} formas` : undefined;
    },
  },
  {
    id: 'curva',
    titulo: 'Fazer uma curva à mão, com a caneta',
    detalhe: 'Uma curva de Bézier: aperte e arraste ao pôr o nó, e as alças aparecem.',
    passos: [
      'Escolha a Caneta (P).',
      'Clique para pôr um nó; para o seguinte, aperte e arraste antes de soltar: a linha entre os dois vira curva.',
      'Feche a forma clicando no primeiro nó, ou aperte Enter para deixá-la aberta.',
    ],
    feita: c => { const p = prancha(c); return !!p && comCurva(p).length > 0; },
  },
  {
    id: 'cores',
    titulo: `Escolher ${CORES_PEDIDAS} cores, pelo menos`,
    detalhe: 'O cinza com que a forma nasce não conta: as cores são escolha sua.',
    passos: [
      'Escolha uma forma e mude o Preenchimento no painel de Propriedades, à direita.',
      'Use cores diferentes nas partes do desenho.',
    ],
    feita: c => { const p = prancha(c); return !!p && coresEscolhidas(p).size >= CORES_PEDIDAS; },
    andamento: c => {
      const p = prancha(c);
      const n = p ? coresEscolhidas(p).size : 0;
      return n > 0 && n < CORES_PEDIDAS ? `${n} de ${CORES_PEDIDAS} cores` : undefined;
    },
  },
  {
    id: 'assinatura',
    titulo: 'Assinar o desenho',
    detalhe: 'Todo artista assina a obra: escreva o seu nome, ou as suas iniciais, num canto da prancha.',
    passos: [
      'Escolha o Texto (T) e clique num canto da prancha.',
      'Escreva o seu nome ou as suas iniciais.',
    ],
    feita: c => { const p = prancha(c); return !!p && !!assinatura(p); },
  },
];

export const PROJETO_VETORIAL: Desenho = {
  tipo: 'projeto_desenho_vetorial',
  prancha: PRANCHA_DO_PROJETO,
  nomeDoArquivo: 'projeto-de-desenho-vetorial.svg',
  inicial: PROJETO_INICIAL,
  aviso: 'A prancha está em branco, e o desenho é seu: o tema, as formas e as cores. Nada copiado, nada colado — é isso que faz o projeto ser 100% seu.',
  metas: metasDoProjeto,
};
