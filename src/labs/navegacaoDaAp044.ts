import { parseAddress } from '../lib/webSkills';
import {
  BUSCADOR, HISTORICO, NOVA_GUIA, buscarNoIndice, consultaDoBuscador, normalizar, raiz,
  type Origem, type Resultado, type Visita,
} from './redeDoNavegador';

/*
 * AP044 requisito 5.1 — acessar e descrever cinco sites com conteúdo educativo.
 *
 * O laboratório abria o WebLab de cartões da AP034: a Bíblia, a enquete de
 * senha e os downloads, que são o requisito 6 de outra trilha. A lição dizia
 * "você vai abrir os cinco e escrever a descrição", e a tela pedia outra coisa.
 *
 * Aqui é o mesmo navegador da AP034, sobre outra rede: o Buscador e dez
 * sites. Sete ensinam; três falam de escola, de estudo ou de jogo e não
 * ensinam nada — um faz o trabalho no lugar de quem estuda, um vende material
 * escolar, um é só para jogar. Eles aparecem nas mesmas pesquisas, e dois vêm
 * como Patrocinado, em cima de tudo: "escolha sites que você usaria de
 * verdade, e não os cinco primeiros que aparecerem" só se aprende onde os
 * primeiros que aparecem não servem.
 *
 * A descrição mora no caderno, ao lado do navegador, pela decisão da pesquisa
 * da AP045: o navegador não tem onde guardar o que a pessoa pensou de um
 * site. Ela responde às três perguntas da teoria — de que assunto trata, para
 * quem serve, o que dá para fazer nele — e é conferida pelo que dá para
 * conferir sem ler pensamento: o campo escrito, a frase do site copiada, o
 * nome do site no lugar do assunto, a mesma ficha para dois sites.
 *
 * Este arquivo é o modelo: a rede, a busca, o caderno e as metas. Não sabe de
 * tela.
 */

/* ── Os sites ──────────────────────────────────────────────────────────── */

export interface Secao { caminho: string; titulo: string; texto: string }

export interface SiteDaRede {
  host: string;
  nome: string;
  /** A cor do cabeçalho; o texto em cima dela é branco. */
  cor: string;
  slogan: string;
  educativo: boolean;
  /** Para o que não ensina: a dica pergunta pelo que decide, e não diz "não é". */
  porQueNao?: string;
  titulo: string;
  paragrafos: string[];
  secoes: Secao[];
  /** O que o buscador leu do site, além do que se vê. */
  palavras: string;
  resumo: string;
  patrocinado?: boolean;
}

export const SITES: SiteDaRede[] = [
  {
    host: 'www.trabalhosprontos.net', nome: 'Trabalhos Prontos', cor: '#C62828',
    slogan: 'Trabalho escolar pronto em um minuto.',
    educativo: false, patrocinado: true,
    porQueNao: 'Em Trabalhos Prontos, quem faz o trabalho? Copiar o trabalho de outra pessoa ensina o que a você?',
    titulo: 'TRABALHO PRONTO EM 1 MINUTO!',
    paragrafos: [
      'Mais de 50 mil trabalhos de todas as matérias: matemática, história, geografia, ciências e português. Copie, coloque o seu nome e entregue.',
      'Nota garantida ou o seu dinheiro de volta. Assine por R$ 19,90 por mês e baixe quantos quiser.',
    ],
    secoes: [
      { caminho: '/assinar', titulo: 'Assine agora', texto: 'Plano mensal R$ 19,90. Cancele quando quiser. Pagamento com cartão.' },
    ],
    palavras: 'trabalho escolar pronto escola estudar aprender matemática história geografia ciências português pesquisa',
    resumo: 'Trabalho escolar pronto de todas as matérias. Copie, coloque o seu nome e entregue. Nota garantida.',
  },
  {
    host: 'www.lojadoestudante.com.br', nome: 'Loja do Estudante', cor: '#AD1457',
    slogan: 'Tudo para a volta às aulas.',
    educativo: false, patrocinado: true,
    porQueNao: 'A Loja do Estudante fala de escola, mas o que dá para fazer nela? O site ensina alguma coisa ou vende?',
    titulo: 'Volta às aulas com até 40% de desconto',
    paragrafos: [
      'Cadernos, mochilas, estojos, calculadoras e livros didáticos com entrega em todo o Brasil.',
      'Frete grátis nas compras acima de R$ 99. Parcele em até 10 vezes sem juros.',
    ],
    secoes: [
      { caminho: '/cadernos', titulo: 'Cadernos', texto: 'Caderno universitário 10 matérias, R$ 24,90. Caderno de desenho, R$ 12,90.' },
    ],
    palavras: 'escola estudante estudar aprender material escolar caderno mochila calculadora livro didático matemática',
    resumo: 'Material escolar com até 40% de desconto: cadernos, mochilas, calculadoras e livros. Frete grátis.',
  },
  {
    host: 'www.matematicaemvideo.org.br', nome: 'Matemática em Vídeo', cor: '#1565C0',
    slogan: 'Aulas curtas, exercícios corrigidos na hora.',
    educativo: true,
    titulo: 'Aprenda matemática no seu ritmo',
    paragrafos: [
      'Mais de 300 aulas em vídeo, de cinco a dez minutos cada, organizadas do 6º ao 9º ano: frações, porcentagem, equações, geometria e gráficos.',
      'Cada aula termina com uma lista de exercícios corrigida na hora. Se errar, o site mostra a resolução passo a passo e indica a aula que explica aquele ponto.',
    ],
    secoes: [
      { caminho: '/fracoes', titulo: 'Frações', texto: 'Aula 1: o que é uma fração. Aula 2: frações equivalentes. Aula 3: somar frações com denominadores diferentes.' },
      { caminho: '/exercicios', titulo: 'Exercícios', texto: 'Escolha o assunto e o ano. Cada lista tem dez exercícios, e o painel mostra em que assunto você mais errou.' },
    ],
    palavras: 'matemática aulas vídeo exercícios frações porcentagem equações geometria aprender estudar educativo escola ano',
    resumo: 'Aulas curtas em vídeo do 6º ao 9º ano, com exercícios corrigidos na hora e resolução passo a passo.',
  },
  {
    host: 'www.jogosgratisonline.com', nome: 'Jogos Grátis Online', cor: '#4E342E',
    slogan: 'Corrida, tiro e aventura. Jogue sem baixar!',
    educativo: false,
    porQueNao: 'O que você aprende jogando em Jogos Grátis Online? Compare com o site em que se aprende a fazer o próprio jogo.',
    titulo: 'Os jogos mais jogados da semana',
    paragrafos: [
      'Mais de 5 mil jogos de corrida, tiro, luta e aventura para jogar direto no navegador, sem baixar nada.',
      'Novos jogos toda semana. Desafie os amigos e suba no placar.',
    ],
    secoes: [
      { caminho: '/corrida', titulo: 'Jogos de corrida', texto: 'Turbo Max 3, Rali na Lama, Moto Extrema. Jogue agora!' },
    ],
    palavras: 'jogos grátis online jogar diversão passatempo corrida tiro aventura',
    resumo: 'Mais de 5 mil jogos de corrida, tiro e aventura para jogar no navegador, sem baixar.',
  },
  {
    host: 'www.atlasvivo.org.br', nome: 'Atlas Vivo', cor: '#2E7D32',
    slogan: 'O Brasil em mapas que você liga e desliga.',
    educativo: true,
    titulo: 'Mapas para ver o que um livro não mostra',
    paragrafos: [
      'Mapas do Brasil e do mundo em camadas: biomas, rios, relevo, clima e população. Ligue duas camadas ao mesmo tempo e veja, por exemplo, por onde a floresta acompanha os rios.',
      'Cada estado tem uma ficha com capital, área, bioma e fotos. Professores podem montar um roteiro de mapas para a turma.',
    ],
    secoes: [
      { caminho: '/biomas', titulo: 'Biomas', texto: 'Amazônia, Cerrado, Caatinga, Mata Atlântica, Pantanal e Pampa: onde cada um fica e o que o caracteriza.' },
      { caminho: '/estados', titulo: 'Estados', texto: 'Escolha um estado para ver a ficha dele.' },
    ],
    palavras: 'mapa atlas geografia brasil biomas rios relevo clima estados aprender estudar educativo escola',
    resumo: 'Mapas do Brasil em camadas — biomas, rios, relevo e clima — e uma ficha de cada estado.',
  },
  {
    host: 'www.ceudehoje.org.br', nome: 'Céu de Hoje', cor: '#283593',
    slogan: 'O que dá para ver no céu da sua cidade esta noite.',
    educativo: true,
    titulo: 'O céu desta noite, para a sua cidade',
    paragrafos: [
      'Escolha a sua cidade e veja a carta do céu de hoje: a fase da Lua, os planetas visíveis e as constelações acima do horizonte, com o horário em que cada um nasce e se põe.',
      'O guia Primeiras Noites ensina a achar o Cruzeiro do Sul e as Três Marias sem telescópio, e a especialidade de Astronomia tem uma página só dela.',
    ],
    secoes: [
      { caminho: '/primeiras-noites', titulo: 'Primeiras Noites', texto: 'Comece pelo Cruzeiro do Sul: quatro estrelas em cruz, com uma quinta menor ao lado.' },
    ],
    palavras: 'astronomia céu estrelas constelações lua planetas cruzeiro do sul aprender estudar educativo especialidade',
    resumo: 'A carta do céu da sua cidade, a fase da Lua e um guia para achar as constelações sem telescópio.',
  },
  {
    host: 'www.cienciaemcasa.org.br', nome: 'Ciência em Casa', cor: '#E65100',
    slogan: 'Experimentos com o que tem na cozinha.',
    educativo: true,
    titulo: 'Faça ciência com o que tem em casa',
    paragrafos: [
      'Experimentos de física, química e biologia feitos com material de casa: vinagre, bicarbonato, balão, copo e lanterna. Cada um traz a lista de materiais, o passo a passo e a explicação do que aconteceu.',
      'Os experimentos marcados com um aviso amarelo precisam de um adulto por perto.',
    ],
    secoes: [
      { caminho: '/vulcao', titulo: 'O vulcão de bicarbonato', texto: 'Vinagre com bicarbonato faz gás carbônico, e o gás empurra a espuma para fora.' },
    ],
    palavras: 'ciências experimento experimentos física química biologia casa aprender estudar educativo escola',
    resumo: 'Experimentos de ciências com material de casa, com passo a passo e a explicação do que aconteceu.',
  },
  {
    host: 'www.dicionariodoportugues.com.br', nome: 'Dicionário do Português', cor: '#6A1B9A',
    slogan: 'Significado, sinônimos e conjugação.',
    educativo: true,
    titulo: 'O que essa palavra quer dizer?',
    paragrafos: [
      'Digite uma palavra e veja o significado, os sinônimos, a separação das sílabas e de onde ela veio. Os verbos aparecem com a conjugação completa, em todos os tempos.',
      'A seção Dúvidas de Português explica os casos que mais confundem: mas ou mais, porque junto ou separado, e quando usar a crase.',
    ],
    secoes: [
      { caminho: '/duvidas', titulo: 'Dúvidas de Português', texto: '"Mas" liga ideias opostas; "mais" é o contrário de "menos".' },
    ],
    palavras: 'dicionário português palavra significado sinônimo conjugação verbo ortografia crase aprender estudar educativo escola',
    resumo: 'Significado, sinônimos, separação de sílabas e conjugação de verbos, com as dúvidas de português que mais confundem.',
  },
  {
    host: 'www.codigoemblocos.org.br', nome: 'Código em Blocos', cor: '#00695C',
    slogan: 'Aprenda a programar montando blocos.',
    educativo: true,
    titulo: 'Programe sem digitar uma linha',
    paragrafos: [
      'Aprenda programação montando blocos coloridos, sem precisar digitar código. São desafios em fases: guie um robô pelo labirinto, crie uma animação e, no fim, faça o seu próprio jogo.',
      'Cada fase explica uma ideia nova — repetição, condição, variável —, e o painel do professor mostra em que fase cada aluno está.',
    ],
    secoes: [
      { caminho: '/fase-1', titulo: 'Fase 1: o labirinto', texto: 'Use os blocos "ande" e "vire" para levar o robô até a bandeira.' },
    ],
    palavras: 'programação programar código blocos computação jogos jogo robô aprender estudar educativo escola',
    resumo: 'Aprenda programação em fases, montando blocos: guie um robô, crie uma animação e faça o seu próprio jogo.',
  },
  {
    host: 'www.historiaemlinha.org.br', nome: 'História em Linha', cor: '#5D4037',
    slogan: 'A história do Brasil numa linha do tempo.',
    educativo: true,
    titulo: 'A história do Brasil, período por período',
    paragrafos: [
      'Uma linha do tempo da história do Brasil, dos povos indígenas antes de 1500 até hoje. Clique num período e leia o que aconteceu, com mapas da época e fotos de documentos originais.',
      'Cada período termina com perguntas para conferir o que você entendeu.',
    ],
    secoes: [
      { caminho: '/1822', titulo: '1822: a Independência', texto: 'Por que o Brasil se separou de Portugal, e o que mudou e o que não mudou depois disso.' },
    ],
    palavras: 'história brasil linha do tempo período indígenas independência documentos aprender estudar educativo escola',
    resumo: 'Uma linha do tempo da história do Brasil, com mapas da época e fotos de documentos originais.',
  },
];

export const EDUCATIVOS = SITES.filter(s => s.educativo);
export const umSite = (host: string) => SITES.find(s => s.host === host);

/* ── As páginas ────────────────────────────────────────────────────────── */

export type Pagina =
  | { tipo: 'nova-guia' }
  | { tipo: 'buscador' }
  | { tipo: 'resultados'; consulta: string }
  | { tipo: 'site'; site: SiteDaRede; secao?: Secao }
  | { tipo: 'historico' }
  | { tipo: 'inexistente'; host: string }
  | { tipo: 'sem-site'; host: string };

/** O que mora num endereço. Endereço que a rede não conhece responde como a internet responde: não acha o site. */
export function paginaDo(url: string): Pagina {
  if (url === NOVA_GUIA) return { tipo: 'nova-guia' };
  if (url === HISTORICO) return { tipo: 'historico' };
  const a = parseAddress(url);
  if (!a.valid) return { tipo: 'sem-site', host: url };
  if (a.hostname === BUSCADOR) {
    const consulta = consultaDoBuscador(url);
    if (consulta) return { tipo: 'resultados', consulta };
    const caminho = a.path.replace(/\/+$/, '');
    return raiz(a) || caminho === '/busca' ? { tipo: 'buscador' } : { tipo: 'inexistente', host: a.hostname };
  }
  const site = umSite(a.hostname);
  if (!site) return { tipo: 'sem-site', host: a.hostname };
  if (raiz(a)) return { tipo: 'site', site };
  const caminho = decodeURIComponent(a.path.replace(/\/+$/, ''));
  const secao = site.secoes.find(s => s.caminho === caminho);
  return secao ? { tipo: 'site', site, secao } : { tipo: 'inexistente', host: a.hostname };
}

export function tituloDa(p: Pagina): string {
  switch (p.tipo) {
    case 'nova-guia': return 'Nova guia';
    case 'buscador': return 'Buscador';
    case 'resultados': return `${p.consulta} - Buscador`;
    case 'site': return p.secao ? `${p.secao.titulo} - ${p.site.nome}` : p.site.nome;
    case 'historico': return 'Histórico';
    case 'inexistente': return 'Página não encontrada';
    case 'sem-site': return p.host;
  }
}

/* ── O que o buscador acha nesta rede ───────────────────────────────────
   O anúncio vem antes, como no buscador de verdade: é o que aparece
   primeiro e o que mais gente abre sem ler. Um por anunciante, na página de
   entrada; o resto do site dele entra entre os outros resultados, sem marca. */

const entradas = (s: SiteDaRede, anuncio: boolean): Resultado[] => [
  ...(anuncio || !s.patrocinado ? [{
    url: `https://${s.host}/`, titulo: `${s.nome} - ${s.slogan}`, site: s.nome, resumo: s.resumo,
    texto: `${s.palavras} ${s.paragrafos.join(' ')}`, patrocinado: anuncio || undefined,
  }] : []),
  ...(anuncio ? [] : s.secoes.map(x => ({
    url: `https://${s.host}${x.caminho}`, titulo: `${x.titulo} - ${s.nome}`, site: s.nome, resumo: x.texto,
    texto: `${s.palavras} ${x.texto}`,
  }))),
];

export const INDICE: Resultado[] = [
  ...SITES.filter(s => s.patrocinado).flatMap(s => entradas(s, true)),
  ...SITES.flatMap(s => entradas(s, false)),
];

export const buscar = (consulta: string): Resultado[] => buscarNoIndice(INDICE, consulta);

/* ── O que a pessoa fez ────────────────────────────────────────────────── */

export interface Ficha {
  host: string;
  assunto: string;
  paraQuem: string;
  oQueFazer: string;
}

export interface Navegacao {
  visitas: Visita[];
  buscas: string[];
  fichas: Ficha[];
}

export const NAVEGACAO_VAZIA: Navegacao = { visitas: [], buscas: [], fichas: [] };

export const fichaVazia = (host: string): Ficha => ({ host, assunto: '', paraQuem: '', oQueFazer: '' });

/** Os sites cuja primeira página foi aberta, na ordem em que foram abertos. */
export function primeirasPaginas(n: Navegacao): SiteDaRede[] {
  const vistos: SiteDaRede[] = [];
  for (const v of n.visitas) {
    const a = parseAddress(v.url);
    if (!a.valid || !raiz(a)) continue;
    const site = umSite(a.hostname);
    if (site && !vistos.includes(site)) vistos.push(site);
  }
  return vistos;
}

/** Chegou a algum site da rede clicando num resultado — e não digitando o endereço que já sabia. */
export const achouPelaBusca = (n: Navegacao) =>
  n.visitas.some(v => v.origem === 'busca' && !!umSite(parseAddress(v.url).hostname));

/* ── A conferência das fichas ────────────────────────────────────────────
   O que dá para conferir de uma descrição sem ler o pensamento de ninguém. */

const palavras = (s: string) => normalizar(s).trim().split(' ').filter(Boolean);

/** Quantas palavras seguidas do site a cópia precisa ter para ser cópia. Oito é uma frase, e não um termo. */
export const TRECHO_COPIADO = 8;

/** O campo traz oito ou mais palavras seguidas do que o site escreve. */
export function copiaDoSite(texto: string, site: SiteDaRede): boolean {
  const meu = palavras(texto);
  if (meu.length < TRECHO_COPIADO) return false;
  const doSite = normalizar([site.slogan, site.titulo, ...site.paragrafos].join(' '));
  for (let i = 0; i + TRECHO_COPIADO <= meu.length; i++) {
    if (doSite.includes(` ${meu.slice(i, i + TRECHO_COPIADO).join(' ')} `)) return true;
  }
  return false;
}

export type CampoDaFicha = 'assunto' | 'paraQuem' | 'oQueFazer';

/**
 * Quantas palavras cada resposta pede, no mínimo. O assunto pode ser uma
 * palavra — "matemática" é um assunto. "Para quem" e "o que dá para fazer"
 * não cabem numa: "crianças" não diz para quê, e "aprender" vale para todos.
 */
export const MINIMO: Record<CampoDaFicha, number> = { assunto: 1, paraQuem: 2, oQueFazer: 4 };

export const NOME_DO_CAMPO: Record<CampoDaFicha, string> = {
  assunto: 'de que assunto ele trata',
  paraQuem: 'para quem ele serve',
  oQueFazer: 'o que dá para fazer nele',
};

export const CAMPOS: CampoDaFicha[] = ['assunto', 'paraQuem', 'oQueFazer'];

export type Problema =
  | { tipo: 'nao-ensina' }
  | { tipo: 'sem-primeira' }
  | { tipo: 'falta'; campo: CampoDaFicha }
  | { tipo: 'nome-do-site' }
  | { tipo: 'copiada'; campo: CampoDaFicha }
  | { tipo: 'repetida'; com: string };

/** O que impede uma ficha de valer — o primeiro que aparecer, na ordem em que a pessoa resolveria. */
export function problemaDaFicha(n: Navegacao, f: Ficha): Problema | undefined {
  const site = umSite(f.host);
  if (!site) return { tipo: 'nao-ensina' };
  if (!site.educativo) return { tipo: 'nao-ensina' };
  if (!primeirasPaginas(n).includes(site)) return { tipo: 'sem-primeira' };
  for (const c of CAMPOS) if (palavras(f[c]).length < MINIMO[c]) return { tipo: 'falta', campo: c };
  if (normalizar(f.assunto) === normalizar(site.nome)) return { tipo: 'nome-do-site' };
  for (const c of CAMPOS) if (copiaDoSite(f[c], site)) return { tipo: 'copiada', campo: c };
  const igual = n.fichas.find(o => o.host !== f.host
    && CAMPOS.every(c => normalizar(o[c]) === normalizar(f[c])));
  if (igual) return { tipo: 'repetida', com: umSite(igual.host)?.nome ?? igual.host };
  return undefined;
}

export const fichasValidas = (n: Navegacao) => n.fichas.filter(f => !problemaDaFicha(n, f));
export const fichasQueNaoEnsinam = (n: Navegacao) => n.fichas.filter(f => !umSite(f.host)?.educativo);

export function dicaDaFicha(n: Navegacao, f: Ficha): string | undefined {
  const p = problemaDaFicha(n, f);
  const site = umSite(f.host);
  const nome = site?.nome ?? f.host;
  if (!p) return undefined;
  switch (p.tipo) {
    case 'nao-ensina': return site?.porQueNao ?? `O que ${nome} ensina?`;
    case 'sem-primeira': return `Você anotou ${nome} sem abrir a primeira página dele. Digite ${f.host} na barra, sem caminho nenhum, e olhe a página de entrada.`;
    case 'falta': return `Na ficha de ${nome}, falta dizer ${NOME_DO_CAMPO[p.campo]}.`;
    case 'nome-do-site': return `Na ficha de ${nome}, o assunto repete o nome do site. De que assunto ele trata?`;
    case 'copiada': return `Na ficha de ${nome}, a resposta sobre ${NOME_DO_CAMPO[p.campo]} copia uma frase do site. Conte com as suas palavras o que você viu lá.`;
    case 'repetida': return `As fichas de ${nome} e de ${p.com} dizem a mesma coisa. O que um site tem que o outro não tem?`;
  }
}

/* ── As metas ──────────────────────────────────────────────────────────── */

export const QUANTOS = 5;

export interface MetaDosSites {
  id: string;
  titulo: string;
  detalhe: string;
  onde: string;
  passos: string[];
  feita: (n: Navegacao) => boolean;
  andamento?: (n: Navegacao) => string;
  dicas?: (n: Navegacao) => string[];
}

const de = (k: number) => `${Math.min(k, QUANTOS)} de ${QUANTOS}`;

export const METAS_DOS_SITES: MetaDosSites[] = [
  {
    id: 'pela-busca',
    titulo: 'Achar um site que ensina pelo Buscador',
    detalhe: 'Pesquise o assunto que você quer aprender e abra um resultado. Leia o resultado antes de clicar: os primeiros podem ser anúncio.',
    onde: 'Caixa do Buscador, ou a barra de endereço',
    passos: [
      'Na página do Buscador, escreva um assunto que você estuda — por exemplo, mapa do Brasil, frações ou constelações.',
      'Aperte Pesquisar.',
      'Leia o nome do site e o resumo de cada resultado. Os marcados Patrocinado são anúncios.',
      'Clique no título de um site que pareça ensinar aquele assunto.',
    ],
    feita: achouPelaBusca,
  },
  {
    id: 'cinco-primeiras',
    titulo: 'Abrir a primeira página de cinco sites que ensinam',
    detalhe: 'O requisito pede o conteúdo de cada site, e quem mostra o conteúdo é a página de entrada: a que o endereço sem caminho abre.',
    onde: 'Resultados do Buscador, ou o nome do site na barra de endereço',
    passos: [
      'Abra um site pelo Buscador ou digite o endereço dele na barra.',
      'Se você estiver numa página de dentro, clique no nome do site, no alto da página, para ir à primeira.',
      'Confira na barra: o endereço termina no nome do site, sem nada depois da barra.',
      'Volte ao Buscador (Alt+←) e repita com outro site. Um site que só vende, só diverte ou faz o trabalho por você não conta.',
    ],
    feita: n => primeirasPaginas(n).filter(s => s.educativo).length >= QUANTOS,
    andamento: n => de(primeirasPaginas(n).filter(s => s.educativo).length),
  },
  {
    id: 'cinco-fichas',
    titulo: 'Descrever cinco sites que ensinam no caderno',
    detalhe: 'Para cada site, responda às três perguntas da teoria com as suas palavras: de que assunto ele trata, para quem ele serve e o que dá para fazer nele. Só sites que ensinam entram no caderno.',
    onde: 'Caderno (botão à direita da barra de endereço) › Anotar este site',
    passos: [
      'Com a primeira página de um site aberta, clique em Caderno, à direita da barra de endereço.',
      'Clique em Anotar este site.',
      'Responda às três perguntas com as suas palavras. Copiar a frase do site não descreve nada.',
      'Faça o mesmo com outros quatro sites que ensinam. Se anotou um que não ensina, tire-o do caderno.',
    ],
    feita: n => fichasValidas(n).length >= QUANTOS && fichasQueNaoEnsinam(n).length === 0,
    andamento: n => {
      const intrusas = fichasQueNaoEnsinam(n).length;
      const resto = intrusas === 0 ? '' : ` — ${intrusas} ${intrusas === 1 ? 'anotado não ensina' : 'anotados não ensinam'}`;
      return `${de(fichasValidas(n).length)} descritos${resto}`;
    },
    dicas: n => n.fichas.flatMap(f => dicaDaFicha(n, f) ?? []),
  },
];

/* ── O que vai para o relatório ────────────────────────────────────────── */

/** A evidência, no formato que o relatório lê do evento `web_lab_completed`: o site e o que a pessoa escreveu dele. */
export function evidencia(n: Navegacao) {
  return {
    visits: fichasValidas(n).map(f => {
      const site = umSite(f.host)!;
      return {
        url: `https://${site.host}/`,
        note: `${site.nome} — assunto: ${f.assunto.trim()}; para quem: ${f.paraQuem.trim()}; o que dá para fazer: ${f.oQueFazer.trim()}`,
      };
    }),
  };
}

export type { Origem, Visita };
