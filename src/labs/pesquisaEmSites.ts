/**
 * A pesquisa em sites especializados, sem o assunto dentro.
 *
 * Nasceu como a pesquisa do bug do milênio, da AP045, e é a mesma pesquisa na
 * história das linguagens da AP052: um recorte de perguntas, um buscador com
 * páginas confiáveis e não confiáveis misturadas, fichas com a fonte presa e
 * um mito a desmentir. O que muda de uma para outra é o assunto — as
 * perguntas, as páginas, as dicas e o mito —, e é ele que entra aqui como
 * `Pesquisa`. Duas cópias do motor divergiriam no primeiro ajuste, e uma
 * trilha passaria a ensinar a avaliar fonte de um jeito e a outra de outro.
 *
 * As decisões de cada peça estão escritas onde a peça está, e valem para as
 * duas pesquisas.
 */

import { acerto, andamentoDaClassificacao, andamentoDoConjunto } from './andamentoDoConjunto';
import { dicasDaClassificacao, dicasDoConjunto } from './dicasDaTarefa';
import { analyzeQuery, parseAddress } from '../lib/webSkills';
import {
  BUSCADOR, NOVA_GUIA, consultaDoBuscador, normalizar as normalizarFrase, raiz, type Resultado,
} from './redeDoNavegador';

/* ── O assunto ─────────────────────────────────────────────────────────── */

export interface PerguntaGuia {
  id: string;
  texto: string;
  /** Faz parte do recorte que o relatório precisa. */
  doRecorte: boolean;
  /** Por que ela fica de fora, quando fica — mostrado só depois de conferir. */
  porque?: string;
}

export interface Paragrafo {
  id: string;
  texto: string;
  /** A pergunta do recorte que este trecho responde, quando responde alguma. */
  responde?: string;
  /** O trecho desmente o mito que uma página não confiável afirma. */
  desmente?: boolean;
}

export interface Pagina {
  id: string;
  titulo: string;
  site: string;
  endereco: string;
  /** Quem assina — `null` é página sem autor. */
  autor: string | null;
  /** Quando foi publicada — `null` é página sem data. */
  data: string | null;
  /** O resumo que aparece no resultado da busca. */
  resumo: string;
  paragrafos: Paragrafo[];
  /** As referências que a página cita. Vazio é página que não cita nada. */
  fontes: string[];
  /** Confiável ou não: nunca aparece na tela, é o que o desbravador decide. */
  confiavel: boolean;
  /**
   * Por que ela é ou não confiável. Aparece só na tela de conclusão: mostrada
   * ao avaliar, diria se a avaliação estava certa, e dois botões virariam
   * duas tentativas.
   */
  pista: string;
  /** As palavras que fazem a página subir na busca. */
  termos: string[];
}

export interface Pesquisa {
  /** Interno, e não muda: é por ele que a lição acha o assunto. */
  id: string;
  /** Com artigo, para caber numa frase: "o bug do milênio". */
  assunto: string;
  /**
   * As palavras que fazem uma busca ser sobre o assunto, já sem acento. Busca
   * sem nenhuma delas não devolve nada — e não devolve as páginas de qualquer
   * jeito, senão digitar "futebol" levaria ao assunto.
   */
  palavrasDoAssunto: string[];
  /** A busca que o passo a passo sugere. */
  buscaSugerida: string;
  /** O convite da página inicial do Buscador. */
  dicaDaBusca: string;
  /** O passo do recorte que diz o que marcar, no vocabulário do assunto. */
  marqueNoRecorte: string;
  perguntas: PerguntaGuia[];
  paginas: Pagina[];
  dicasDaPergunta: Record<string, string>;
  dicasDaPagina: Record<string, string>;
  /** A meta do mito: o que uma página não confiável afirma, e onde desmenti-lo. */
  mito: { titulo: string; detalhe: string; passos: string[] };
}

export const perguntasDoRecorte = (pq: Pesquisa) => pq.perguntas.filter(p => p.doRecorte).map(p => p.id);

export const umaPerguntaDe = (pq: Pesquisa, id: string) => pq.perguntas.find(p => p.id === id);

/** Um trecho, e a página em que ele mora. */
export function acharParagrafo(pq: Pesquisa, id: string): { pagina: Pagina; paragrafo: Paragrafo } | undefined {
  for (const pagina of pq.paginas) {
    const paragrafo = pagina.paragrafos.find(x => x.id === id);
    if (paragrafo) return { pagina, paragrafo };
  }
  return undefined;
}

/* ── A busca ───────────────────────────────────────────────────────────── */

/** Sem acento e sem maiúscula: a busca não pode depender de quem lembra do til. */
export const normalizar = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const palavras = (s: string) => normalizar(s).split(/[^a-z0-9]+/).filter(Boolean);

/**
 * O que o buscador devolve para uma busca.
 *
 * A ordem é por quantos termos da busca a página tem, e no empate as não
 * confiáveis sobem: é o que acontece de verdade, porque título escrito para
 * ser clicado é título que repete as palavras que as pessoas digitam. Se o
 * especializado viesse sempre em primeiro, a lição viraria "clique no
 * primeiro", que é o hábito que ela existe para desfazer.
 *
 * Os operadores são os do Buscador da AP034 e da AP044, e mudam o resultado
 * do mesmo jeito: as aspas exigem a expressão nessa ordem, `site:` só deixa
 * aquele site, o menos tira o que traz a palavra. É o mesmo Buscador em toda
 * trilha, e a página dele diz "confira as aspas e os operadores" quando não
 * acha nada — aqui ela não pode estar mentindo. O que muda é a ordem: lá cada
 * rede só filtra, e aqui a ordem é a lição.
 */
export function buscar(pq: Pesquisa, consulta: string): Pagina[] {
  const q = analyzeQuery(consulta);
  const pedidas = new Set([...q.terms, ...q.phrases].flatMap(palavras));
  if (!pq.palavrasDoAssunto.some(t => pedidas.has(t))) return [];
  const pontos = (p: Pagina) => p.termos.filter(t => pedidas.has(t)).length;
  const texto = (p: Pagina) =>
    normalizarFrase(`${p.titulo} ${p.site} ${p.resumo} ${p.paragrafos.map(x => x.texto).join(' ')} ${p.endereco}`);
  return pq.paginas
    .filter(p => {
      const t = texto(p);
      const host = parseAddress(urlDa(p)).hostname;
      return q.phrases.every(f => t.includes(normalizarFrase(f)))
        && q.sites.every(s => host === s || host.endsWith(`.${s}`))
        && q.exclusions.every(e => !t.includes(normalizarFrase(e)));
    })
    .map(p => ({ p, n: pontos(p) }))
    .filter(x => x.n > 0)
    .sort((a, b) => b.n - a.n || Number(a.p.confiavel) - Number(b.p.confiavel))
    .map(x => x.p);
}

/* ── O endereço de cada coisa ──────────────────────────────────────────── */

/** O endereço de uma página, como a barra o mostra e o resultado o aponta. */
export const urlDa = (p: Pagina) => `https://${p.endereco}`;

/**
 * Os resultados no formato do Buscador compartilhado. A data vai na frente
 * do resumo, como o buscador de verdade a põe: é uma das pistas de quando a
 * página foi escrita, e ela está onde está na vida. Nenhum é patrocinado: o
 * primeiro sobe pelo título, e não por pagar — é outra lição, a da AP044.
 */
export const resultadosDa = (pq: Pesquisa, consulta: string): Resultado[] =>
  buscar(pq, consulta).map(p => ({
    url: urlDa(p), titulo: p.titulo, site: p.site,
    resumo: p.data ? `${p.data} — ${p.resumo}` : p.resumo,
    texto: p.paragrafos.map(x => x.texto).join(' '),
  }));

/** O que mora num endereço desta rede. */
export type TelaDaPesquisa =
  | { tipo: 'buscador' }
  | { tipo: 'resultados'; consulta: string }
  | { tipo: 'pagina'; pagina: Pagina }
  | { tipo: 'inexistente'; host: string }
  | { tipo: 'sem-site'; host: string };

const caminhoSemBarra = (path: string) => decodeURIComponent(path.replace(/\/+$/, ''));

export function telaDo(pq: Pesquisa, url: string): TelaDaPesquisa {
  if (url === NOVA_GUIA) return { tipo: 'buscador' };
  const a = parseAddress(url);
  if (!a.valid) return { tipo: 'sem-site', host: url };
  if (a.hostname === BUSCADOR) {
    const consulta = consultaDoBuscador(url);
    if (consulta) return { tipo: 'resultados', consulta };
    return raiz(a) || caminhoSemBarra(a.path) === '/busca' ? { tipo: 'buscador' } : { tipo: 'inexistente', host: a.hostname };
  }
  const doHost = pq.paginas.filter(p => parseAddress(urlDa(p)).hostname === a.hostname);
  if (!doHost.length) return { tipo: 'sem-site', host: a.hostname };
  const pagina = doHost.find(p => caminhoSemBarra(parseAddress(urlDa(p)).path) === caminhoSemBarra(a.path));
  return pagina ? { tipo: 'pagina', pagina } : { tipo: 'inexistente', host: a.hostname };
}

export function tituloDaTela(t: TelaDaPesquisa): string {
  switch (t.tipo) {
    case 'buscador': return 'Buscador';
    case 'resultados': return `${t.consulta} - Buscador`;
    case 'pagina': return t.pagina.titulo;
    case 'inexistente': return 'Página não encontrada';
    case 'sem-site': return t.host;
  }
}

/* ── As fichas ─────────────────────────────────────────────────────────── */

export type Avaliacao = 'confiavel' | 'nao-confiavel';

export type Ficha = {
  id: string;
  /** O trecho de onde ela saiu — é daí que vêm a página e a fonte. */
  paragrafoId: string;
  pergunta: string;
  /** O que a pessoa anotou, com as próprias palavras. */
  anotacao: string;
  /** Marcada por quem anotou: este trecho desmente o que outra página afirmou. */
  desmente: boolean;
};

export type Caderno = {
  /** As perguntas que a pessoa marcou para guiar a pesquisa. */
  recorte: string[];
  /** As buscas feitas, na ordem. */
  buscas: string[];
  /** As páginas abertas. */
  abertas: string[];
  /** Como a pessoa avaliou cada página aberta. */
  avaliacoes: Record<string, Avaliacao>;
  fichas: Ficha[];
};

export const CADERNO_VAZIO: Caderno = { recorte: [], buscas: [], abertas: [], avaliacoes: {}, fichas: [] };

export const contarPalavras = (s: string) => palavras(s).length;

/**
 * A anotação repete a fonte? Oito palavras seguidas iguais é cópia.
 *
 * Oito, e não menos, porque três ou quatro palavras em comum acontecem em
 * qualquer paráfrase honesta — "o ano 2000", "de dois dígitos". Oito seguidas
 * não acontecem sem copiar. A conta ignora acento e maiúscula, senão trocar
 * uma letra por maiúscula viraria paráfrase.
 */
export function copiaDaFonte(anotacao: string, fonte: string, seguidas = 8): boolean {
  const a = palavras(anotacao);
  const f = palavras(fonte);
  if (a.length < seguidas) return false;
  const pedacos = new Set<string>();
  for (let i = 0; i + seguidas <= f.length; i++) pedacos.add(f.slice(i, i + seguidas).join(' '));
  for (let i = 0; i + seguidas <= a.length; i++) {
    if (pedacos.has(a.slice(i, i + seguidas).join(' '))) return true;
  }
  return false;
}

/** O mínimo de uma anotação: menos que isto é título, e não nota. */
export const MIN_PALAVRAS_DA_FICHA = 8;

/**
 * O que a tela pode dizer de uma anotação enquanto ela é escrita.
 *
 * Só tamanho e cópia. Se a fonte é confiável ela **não** diz: avisar "esta
 * página não é confiável" na hora de fazer a ficha responderia a outra tarefa
 * inteira, e dois botões de avaliação virariam duas tentativas.
 */
export function problemaDaAnotacao(pq: Pesquisa, f: Pick<Ficha, 'paragrafoId' | 'anotacao'>): string | null {
  const achado = acharParagrafo(pq, f.paragrafoId);
  if (!achado) return 'O trecho desta ficha não existe mais.';
  if (contarPalavras(f.anotacao) < MIN_PALAVRAS_DA_FICHA) return `Escreva a anotação com pelo menos ${MIN_PALAVRAS_DA_FICHA} palavras.`;
  if (copiaDaFonte(f.anotacao, achado.paragrafo.texto)) return 'A anotação repete o texto da página. Escreva com as suas palavras.';
  return null;
}

/** Por que uma ficha não vale para o relatório, ou `null` quando vale. */
export function problemaDaFicha(pq: Pesquisa, f: Ficha): string | null {
  const achado = acharParagrafo(pq, f.paragrafoId);
  if (!achado) return 'O trecho desta ficha não existe mais.';
  if (!achado.pagina.confiavel) return `Esta ficha saiu de "${achado.pagina.site}", que não é uma fonte em que se possa confiar.`;
  return problemaDaAnotacao(pq, f);
}

/**
 * A ficha responde à pergunta que diz responder?
 *
 * Separada de `problemaDaFicha` porque é uma coisa que a tela **não** diz:
 * afirmar "este trecho não fala disso" entregaria qual trecho fala. A conta
 * serve à meta, que fica vermelha e manda reler.
 */
export const fichaResponde = (pq: Pesquisa, f: Ficha): boolean =>
  acharParagrafo(pq, f.paragrafoId)?.paragrafo.responde === f.pergunta;

/** A referência, do jeito que vai para o fim do relatório. */
export function referenciaDaPagina(p: Pagina): string {
  const autor = p.autor ? `${p.autor}. ` : '';
  const data = p.data ? ` Publicado em ${p.data}.` : '';
  return `${autor}${p.titulo}. ${p.site}. Disponível em: ${p.endereco}.${data}`;
}

/* ── As metas ──────────────────────────────────────────────────────────── */

const mesmoConjunto = <T>(a: readonly T[], b: readonly T[]) =>
  a.length === b.length && new Set(a).size === a.length && a.every(x => b.includes(x));

/** O número por extenso, para as metas dizerem "quatro perguntas" e não "4 perguntas". */
const POR_EXTENSO = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze'];
export const porExtenso = (n: number, feminino = false): string => {
  if (feminino && n === 1) return 'uma';
  if (feminino && n === 2) return 'duas';
  return POR_EXTENSO[n] ?? String(n);
};

export interface MetaDaPesquisa {
  id: string;
  titulo: string;
  detalhe: string;
  onde: string;
  passos: string[];
  feita: (c: Caderno) => boolean;
  /** Quanto falta, nas tarefas de marcar um conjunto exato — ver `andamentoDoConjunto.ts`. */
  andamento?: (c: Caderno) => string;
  /** As dicas, item por item, que a pessoa pede — ver `dicasDaTarefa.ts`. */
  dicas?: (c: Caderno) => string[];
}

/*
  As dicas do recorte e das páginas moram em cada `Pesquisa`.

  Pedidas, uma de cada vez, e só sobre o que está errado agora. A pergunta
  marcada a mais diz por que não serve; a que falta diz em que parte da
  história olhar, sem dizer qual é. E a página avaliada errado recebe as
  perguntas que decidem — quem assina, quando, o que cita —, e nunca a
  `pista`: a pista é o veredito, e ela continua só na tela de conclusão.
*/
export function metasDaPesquisa(pq: Pesquisa): MetaDaPesquisa[] {
  const recorte = perguntasDoRecorte(pq);
  const nPerguntas = porExtenso(pq.perguntas.length, true);
  const nRecorte = porExtenso(recorte.length, true);
  const nPaginas = porExtenso(pq.paginas.length);
  const acertoDaPagina = (c: Caderno, p: Pagina) =>
    acerto(c.avaliacoes[p.id], c.avaliacoes[p.id] === (p.confiavel ? 'confiavel' : 'nao-confiavel'));
  const dicaDaPergunta = (id: string) => pq.dicasDaPergunta[id];

  return [
    {
      id: 'recorte',
      titulo: 'Escolher as perguntas que a pesquisa vai responder',
      detalhe: `Antes de buscar, decida o que você quer descobrir. Das ${nPerguntas} perguntas do caderno, ${nRecorte} servem a um relatório sobre ${pq.assunto}.`,
      onde: 'Caderno de pesquisa › Perguntas',
      passos: [
        'Abra o caderno, no painel ao lado do navegador.',
        pq.marqueNoRecorte,
        'Deixe de fora a que é de outro assunto, a que não explica nada e a que é grande demais.',
      ],
      /* Conjunto igual, e não "contém": marcar todas deixaria o recorte
         sem recorte nenhum. */
      feita: c => mesmoConjunto(c.recorte, recorte),
      andamento: c => andamentoDoConjunto(c.recorte, recorte),
      dicas: c => dicasDoConjunto(c.recorte, recorte, dicaDaPergunta, dicaDaPergunta),
    },
    {
      id: 'fontes',
      titulo: 'Avaliar cada resultado da busca',
      detalhe: `Abra os ${nPaginas} resultados e diga, de cada um, se é uma fonte confiável. Olhe quem escreveu, quando, e de onde a página tirou o que diz.`,
      onde: 'Botões "Confiável" e "Não confiável", no alto de cada página',
      passos: [
        `Busque por "${pq.buscaSugerida}" e abra o primeiro resultado.`,
        'Procure o autor, a data e a lista de fontes no fim da página.',
        'Marque Confiável ou Não confiável e volte aos resultados para abrir o próximo.',
      ],
      feita: c => pq.paginas.every(p => c.avaliacoes[p.id] === (p.confiavel ? 'confiavel' : 'nao-confiavel')),
      andamento: c => andamentoDaClassificacao(pq.paginas.map(p => acertoDaPagina(c, p))),
      dicas: c => dicasDaClassificacao(pq.paginas.map(p => [acertoDaPagina(c, p), pq.dicasDaPagina[p.id]] as const)),
    },
    {
      id: 'fichas',
      titulo: `Fazer fichas que respondam às ${nRecorte} perguntas`,
      detalhe: 'Cada ficha guarda um trecho, a pergunta que ele responde e a sua anotação, com as suas palavras. A fonte vai presa a ela sozinha. Ficha de página não confiável não pode ficar no caderno.',
      onde: 'Botão "Fazer ficha" ao lado de cada trecho',
      passos: [
        'Numa página confiável, clique em "Fazer ficha" no trecho que responde a uma pergunta.',
        'Escolha a pergunta e escreva, com as suas palavras, o que o trecho diz.',
        `Faça pelo menos uma ficha para cada uma das ${nRecorte} perguntas, e apague qualquer ficha que tenha vindo de página não confiável.`,
      ],
      /*
        As do recorte cobertas por ficha que vale **e** que responde, e nenhuma
        ficha de fonte ruim sobrando. A segunda metade é condição, e não item
        próprio: como item ela abriria verde, porque um caderno sem ficha
        nenhuma não tem ficha ruim.
      */
      feita: c => recorte.every(q =>
        c.fichas.some(f => f.pergunta === q && problemaDaFicha(pq, f) === null && fichaResponde(pq, f)))
        && c.fichas.every(f => acharParagrafo(pq, f.paragrafoId)?.pagina.confiavel === true),
    },
    {
      id: 'mito',
      titulo: pq.mito.titulo,
      detalhe: pq.mito.detalhe,
      onde: 'Caixa "Esta ficha desmente o que outra página afirmou", na ficha',
      passos: pq.mito.passos,
      feita: c => c.fichas.some(f => f.desmente
        && problemaDaFicha(pq, f) === null
        && acharParagrafo(pq, f.paragrafoId)?.paragrafo.desmente === true),
    },
  ];
}

/* ── O que a lição seguinte recebe ─────────────────────────────────────── */

/**
 * A ficha como ela viaja para o relatório: com a fonte já escrita.
 *
 * Vai no evento de conclusão, e não numa tabela nova — é a mesma decisão de
 * "lição vencida é um evento". O relatório lê a última pesquisa concluída e
 * não precisa conhecer as páginas: a referência já sai pronta daqui, e o
 * trecho vai junto para a conferência de cópia.
 */
export type FichaEntregue = {
  id: string;
  pergunta: string;
  anotacao: string;
  trecho: string;
  desmente: boolean;
  fonte: string;
  site: string;
};

export function fichasParaEntregar(pq: Pesquisa, c: Caderno): FichaEntregue[] {
  return c.fichas.flatMap(f => {
    const achado = acharParagrafo(pq, f.paragrafoId);
    if (!achado || problemaDaFicha(pq, f) !== null) return [];
    return [{
      id: f.id, pergunta: f.pergunta, anotacao: f.anotacao.trim(),
      trecho: achado.paragrafo.texto, desmente: f.desmente,
      fonte: referenciaDaPagina(achado.pagina), site: achado.pagina.site,
    }];
  });
}
