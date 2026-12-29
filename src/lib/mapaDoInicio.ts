import { nomeCompleto } from '../types';

/*
 * O mapa da página inicial: as trilhas e as veredas como caminhos.
 *
 * ── Por que um mapa, e não a lista de cartões ────────────────────────────
 * O painel listava treze trilhas e cinquenta e uma veredas em cartões do
 * mesmo tamanho, cada um com a sua barra. Tudo ali era verdade, e nada dizia
 * o que leva a quê: que a AP042 só abre depois da AP041, que a CC-ES012 pede
 * três outras. O mapa responde isso de relance — a linha é a exigência, e ela
 * fica vermelha quando a pessoa já passou por ali.
 *
 * Aqui mora só a conta: o estado de cada nó e onde ele cai. O desenho é de
 * `components/inicio`, e a regra de quem está liberado é a mesma do resto da
 * plataforma, recebida pronta — duas regras de cadeado na mesma tela
 * desenhariam uma trilha aberta no mapa e trancada no cartão ao lado.
 */

/**
 * Os quatro estados de um nó, do mais andado ao menos.
 *
 * `disponivel` é o convite, e não um "zero por cento": o nó pulsa de leve, e
 * é o único que se mexe na tela.
 */
export type EstadoNoMapa = 'feita' | 'andando' | 'disponivel' | 'trancada';

export interface NoDoMapa {
  /** O `code` da trilha, ou o `id` da vereda — é por ele que as exigências apontam. */
  id: string;
  code: string;
  nome: string;
  /** Quem vem antes, pelo `id`. Exigência fora do mapa não desenha linha. */
  antes: string[];
  estado: EstadoNoMapa;
  /** De 0 a 100, para o anel em volta do emblema. */
  pct: number;
  /** Para onde o nó leva. */
  rota: string;
  /** O que o leitor de tela ouve: o nome e o estado, escritos. */
  rotulo: string;
}

/**
 * O estado de um nó, a partir do que o resto da plataforma já sabe.
 *
 * A ordem das perguntas é a decisão: concluída vence tudo (quem terminou não
 * vê cadeado, mesmo que a trilha tenha ganhado exigência depois); trancada
 * vem antes de andando, porque uma vereda com lição vencida e exigência nova
 * levaria a uma porta fechada se o mapa a pintasse de em andamento.
 */
export function estadoNoMapa(s: {
  concluida: boolean;
  liberada: boolean;
  comecou: boolean;
}): EstadoNoMapa {
  if (s.concluida) return 'feita';
  if (!s.liberada) return 'trancada';
  if (s.comecou) return 'andando';
  return 'disponivel';
}

const ESCRITO: Record<EstadoNoMapa, string> = {
  feita: 'concluída',
  andando: 'em andamento',
  disponivel: 'pode começar',
  trancada: 'trancada',
};

/** "AP042 Computação 2, em andamento, 58%" — o nó lido em voz alta. */
export function rotuloDoNo(nome: string, estado: EstadoNoMapa, pct: number): string {
  return estado === 'andando' ? `${nome}, ${ESCRITO[estado]}, ${pct}%` : `${nome}, ${ESCRITO[estado]}`;
}

export interface MapaDisposto {
  /** Os nós de cada coluna, na ordem de cima para baixo. */
  colunas: NoDoMapa[][];
  /** Quantas linhas a coluna mais cheia tem. */
  altura: number;
  /** Coluna e linha de cada nó; a linha pode ser fracionária, para centrar colunas curtas. */
  lugar: Map<string, { coluna: number; linha: number }>;
}

/**
 * Onde cada nó cai: a coluna é a profundidade da exigência, e a linha, a
 * média das linhas de quem vem antes.
 *
 * É o desenho em camadas mais simples que existe, e basta: os grupos têm no
 * máximo treze veredas. Pela média, quem exige a CC-ES002 fica ao lado dela,
 * e as linhas quase não se cruzam. Coluna mais curta que a mais cheia é
 * centrada, senão o mapa pende para cima.
 *
 * Exigência que aponta para fora do grupo não conta para a profundidade: a
 * CC-ES001 pede a CC001, que mora em Base, e mesmo assim abre a coluna de
 * Escritório. Ciclo não existe no currículo, mas a conta não entra em laço
 * se um dia existir — o nó em visita conta como raiz.
 */
export function disporMapa(nos: readonly NoDoMapa[]): MapaDisposto {
  const porId = new Map(nos.map(n => [n.id, n]));
  const profundidade = new Map<string, number>();
  const visitando = new Set<string>();

  const fundo = (id: string): number => {
    const ja = profundidade.get(id);
    if (ja !== undefined) return ja;
    if (visitando.has(id)) return 0;
    visitando.add(id);
    const n = porId.get(id)!;
    const d = n.antes
      .filter(a => porId.has(a))
      .reduce((m, a) => Math.max(m, fundo(a) + 1), 0);
    visitando.delete(id);
    profundidade.set(id, d);
    return d;
  };
  nos.forEach(n => fundo(n.id));

  const colunas: NoDoMapa[][] = [];
  for (const n of nos) (colunas[profundidade.get(n.id)!] ??= []).push(n);
  /* Coluna vazia no meio não acontece — profundidade d só existe se d-1 existe —,
     mas o filtro deixa a conta honesta se acontecer. */
  const cheias = colunas.filter(c => c && c.length > 0);

  /* A média se tira das linhas já centradas, que são as que se desenham: com
     as de antes de centrar, o nó iria para o lado de onde o pai estaria, e
     não de onde ele está. */
  const altura = Math.max(1, ...cheias.map(c => c.length));
  const lugar = new Map<string, { coluna: number; linha: number }>();
  const media = (n: NoDoMapa) => {
    const ls = n.antes.filter(a => lugar.has(a)).map(a => lugar.get(a)!.linha);
    return ls.length ? ls.reduce((s, l) => s + l, 0) / ls.length : 0;
  };
  cheias.forEach((col, ci) => {
    /* A primeira coluna fica na ordem do currículo, que é a ordem em que se
       percorre. As outras, pela média — e o `sort` é estável, então dois nós
       com a mesma média ficam na ordem do currículo também. */
    if (ci > 0) col.sort((a, b) => media(a) - media(b));
    const folga = (altura - col.length) / 2;
    col.forEach((n, i) => lugar.set(n.id, { coluna: ci, linha: i + folga }));
  });
  return { colunas: cheias, altura, lugar };
}

/**
 * Qual grupo de veredas o mapa abre mostrando.
 *
 * O da vereda do "Continue de onde parou", se for uma vereda: é onde a pessoa
 * está, e o "Você está aqui" precisa estar à vista. Senão, o primeiro grupo
 * com alguma em andamento; senão, o primeiro com alguma para começar; senão,
 * o primeiro. Abrir sempre em Base mostraria a quem já terminou Base um mapa
 * todo concluído e nenhum caminho adiante.
 */
export function grupoQueAbre(
  grupos: readonly { nome: string; nos: readonly Pick<NoDoMapa, 'id' | 'estado'>[] }[],
  aqui?: string,
): string | undefined {
  if (aqui) {
    const daqui = grupos.find(g => g.nos.some(n => n.id === aqui));
    if (daqui) return daqui.nome;
  }
  return (grupos.find(g => g.nos.some(n => n.estado === 'andando'))
    ?? grupos.find(g => g.nos.some(n => n.estado === 'disponivel'))
    ?? grupos[0])?.nome;
}

interface SituacaoDoNo {
  pct: number;
  concluida: boolean;
  liberada: boolean;
  comecou: boolean;
}

/**
 * O nó de uma trilha. A exigência é o `preRequisito` dela, que aponta pelo
 * código — o mesmo `id` do nó.
 */
export function noDaTrilha(
  e: { code: string; name: string; preRequisito?: string },
  s: SituacaoDoNo,
): NoDoMapa {
  const estado = estadoNoMapa(s);
  return {
    id: e.code, code: e.code, nome: e.name,
    antes: e.preRequisito ? [e.preRequisito] : [],
    estado, pct: s.pct,
    rota: `/especialidade/${e.code}`,
    rotulo: rotuloDoNo(nomeCompleto(e), estado, s.pct),
  };
}

/**
 * O nó de uma vereda. As exigências são as de `preRequisitos` e as de
 * `umaDestas`, todas desenhadas: a linha diz "esta leva àquela", e a página
 * da vereda é que explica se basta uma.
 */
export function noDaVereda(
  v: { id: string; code: string; name: string; preRequisitos?: string[]; umaDestas?: string[] },
  s: SituacaoDoNo,
): NoDoMapa {
  const estado = estadoNoMapa(s);
  return {
    id: v.id, code: v.code, nome: v.name,
    antes: [...(v.preRequisitos ?? []), ...(v.umaDestas ?? [])],
    estado, pct: s.pct,
    rota: `/vereda/${v.code}`,
    rotulo: rotuloDoNo(nomeCompleto(v), estado, s.pct),
  };
}
