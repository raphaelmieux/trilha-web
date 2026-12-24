/**
 * A pesquisa do bug do milênio — AP045 requisito 6, primeira metade.
 *
 * "Pesquisar em sites especializados e apresentar um relatório a respeito do
 * que foi o bug do milênio." A frase tem uma palavra que decide tudo:
 * **especializados**. Pesquisar qualquer coisa é digitar e clicar no primeiro
 * resultado. Pesquisar em site especializado é saber distinguir um do outro — e
 * o primeiro resultado raramente é o especializado, porque quem escreve para
 * ser clicado escreve melhor título do que quem escreve para acertar.
 *
 * ── A BNCC por trás ──────────────────────────────────────────────────────
 * O laboratório é a sequência que a BNCC de Língua Portuguesa do 6º ao 9º ano
 * pede para a pesquisa escolar, na ordem dela: fazer o recorte antes de buscar
 * (EF67LP20, EF89LP24), avaliar a fonte — quem escreveu, quando, com que
 * referências (EF69LP32) —, tomar nota com as próprias palavras e com a fonte
 * presa (EF69LP35, EF69LP43), e desconfiar da informação que circula sem dono,
 * que é a notícia falsa de EF09LP01 com vinte e cinco anos de idade. O
 * relatório, na lição seguinte, é escrito a partir das fichas, e não das
 * páginas.
 *
 * ── Os sites são inventados, e os fatos não ──────────────────────────────
 * Nenhuma página imita um site de verdade: fingir ser uma enciclopédia real
 * ou um jornal real seria pôr palavras na boca de quem não as escreveu. O que é
 * de verdade é o que as confiáveis dizem, e é isso que a Edge Function confere
 * no relatório (`ai-gateway/redacao.ts`, projeto `AP045-bug-do-milenio`).
 */

import * as motor from './pesquisaEmSites';
import type { Pagina, PerguntaGuia, Pesquisa } from './pesquisaEmSites';

/* ── As perguntas do recorte ───────────────────────────────────────────── */

export type PerguntaId =
  | 'causa' | 'temor' | 'correcao' | 'resultado'
  | 'inventor' | 'rapido' | 'tudo';

/**
 * Sete candidatas, quatro certas.
 *
 * As três erradas são os três jeitos de errar um recorte: a que é de outro
 * assunto, a que é do assunto e não ajuda a explicá-lo, e a que é grande
 * demais para caber num relatório. A ordem mistura as duas espécies — lista
 * com as certas em cima ensinaria a marcar as primeiras.
 */
export const PERGUNTAS: (PerguntaGuia & { id: PerguntaId })[] = [
  { id: 'causa', texto: 'Por que o bug existia?', doRecorte: true },
  { id: 'inventor', texto: 'Quem inventou o computador?', doRecorte: false,
    porque: 'É outro assunto: a história do computador começa muito antes do problema do ano 2000.' },
  { id: 'temor', texto: 'O que as pessoas temiam que acontecesse?', doRecorte: true },
  { id: 'rapido', texto: 'Qual era o computador mais rápido de 1999?', doRecorte: false,
    porque: 'É da mesma época, mas não explica nada do bug: a velocidade não tinha a ver com a data.' },
  { id: 'correcao', texto: 'O que foi feito para evitar o problema?', doRecorte: true },
  { id: 'tudo', texto: 'Tudo sobre a história da informática', doRecorte: false,
    porque: 'Grande demais: ninguém responde "tudo" num relatório, e a busca devolveria milhões de páginas sem foco.' },
  { id: 'resultado', texto: 'O que aconteceu de fato na virada do ano?', doRecorte: true },
];

/* ── As páginas ────────────────────────────────────────────────────────── */

/*
  As oito páginas.

  Três especializadas e completas, duas especializadas que respondem uma coisa
  só, e três que não são confiáveis por três motivos diferentes: o blog sem
  autor que afirma o que nunca aconteceu, o vídeo que escreve para ser clicado
  e o fórum em que qualquer um responde qualquer coisa.

  As duas incompletas são a razão de a meta das fichas pedir as quatro
  perguntas: com uma página que respondesse tudo, bastaria abrir uma. Mesmo as
  completas deixam algum buraco, de modo que o caderno sai de mais de um site.
*/
export const PAGINAS: Pagina[] = [
  {
    id: 'acervo',
    titulo: 'O bug do milênio: o problema do ano 2000',
    site: 'Acervo Histórico da Computação',
    endereco: 'acervocomputacao.edu.br/y2k',
    autor: 'Profa. Helena Martins, curadora do acervo',
    data: '14/03/2019',
    resumo: 'Por que tantos programas guardavam o ano com dois dígitos, o que se temia na virada de 1999 para 2000 e como o problema foi corrigido.',
    paragrafos: [
      { id: 'acervo-1', responde: 'causa',
        texto: 'Nas décadas de 1960 e 1970, a memória dos computadores era muito cara. Para economizar espaço, muitos programas guardavam o ano com apenas dois dígitos: 1998 virava simplesmente 98. Para o programa, o século era sempre o 19.' },
      { id: 'acervo-2', responde: 'causa',
        texto: 'O problema aparece na virada: o ano 2000 seria gravado como 00. Um programa que calculasse a idade de alguém nascido em 1985 faria 00 menos 85 e chegaria a um número negativo, ou entenderia que o ano era 1900.' },
      { id: 'acervo-3', responde: 'temor',
        texto: 'Temia-se que sistemas de bancos, de energia elétrica, de telefonia e de hospitais falhassem à meia-noite de 31 de dezembro de 1999, justamente porque todos dependiam de contas com datas.' },
      { id: 'acervo-4', responde: 'resultado', desmente: true,
        texto: 'Na virada, os desastres previstos não aconteceram. Nenhum avião caiu por causa do bug e não houve apagão em larga escala. Houve falhas pequenas, como sistemas mostrando o ano 1900, que foram corrigidas em poucos dias.' },
    ],
    fontes: [
      'Relatório final do comitê de acompanhamento do ano 2000, 2000.',
      'Entrevistas com programadores que trabalharam na correção, arquivo do acervo.',
    ],
    confiavel: true,
    pista: 'Tem autora identificada, data de publicação e lista de onde tirou as informações, num site de instituição de ensino.',
    termos: ['bug', 'milenio', 'y2k', '2000', 'ano', 'problema', 'historia', 'computacao'],
  },
  {
    id: 'enciclopedia',
    titulo: 'Problema do ano 2000 (Y2K)',
    site: 'Enciclopédia Livre de Tecnologia',
    endereco: 'enciclotec.org/problema-do-ano-2000',
    autor: 'Verbete escrito e revisado por voluntários — ver histórico de edições',
    data: '02/08/2023',
    resumo: 'O Y2K, também chamado bug do milênio, foi um problema de programação ligado ao registro do ano com dois dígitos.',
    paragrafos: [
      { id: 'enciclo-1', responde: 'causa',
        texto: 'O nome Y2K junta Y, de year (ano, em inglês), com 2K, que quer dizer dois mil. O problema estava no jeito de guardar datas, e não nas máquinas em si.' },
      { id: 'enciclo-2', responde: 'correcao',
        texto: 'Governos e empresas do mundo todo passaram anos revisando programas. A correção mais comum foi guardar o ano com quatro dígitos; outra foi ensinar o programa a entender 00 como 2000. O custo total é estimado em cerca de 300 bilhões de dólares.' },
      { id: 'enciclo-3', responde: 'resultado',
        texto: 'Até hoje se discute se o risco foi exagerado. A maioria dos especialistas atribui a calmaria da virada ao trabalho de correção feito antes dela.' },
    ],
    fontes: [
      'Relatórios de governos sobre a preparação para o ano 2000.',
      'Artigos de revistas de computação publicados entre 1997 e 2001.',
    ],
    confiavel: true,
    pista: 'O verbete diz quem escreve, mostra o histórico de edições, tem data e lista as referências.',
    termos: ['y2k', 'ano', '2000', 'problema', 'bug', 'milenio', 'enciclopedia'],
  },
  {
    id: 'reportagem',
    titulo: 'Dez anos depois: o que o bug do milênio ensinou',
    site: 'Revista Ciência em Pauta',
    endereco: 'cienciaempauta.com.br/2010/01/bug-do-milenio',
    autor: 'Marcos Tavares, repórter de tecnologia',
    data: '01/01/2010',
    resumo: 'Uma década depois da virada, a reportagem volta aos dias de medo e conta o que de fato aconteceu.',
    paragrafos: [
      { id: 'reportagem-1', responde: 'temor',
        texto: 'No fim de 1999 muita gente foi ao mercado estocar água, comida e dinheiro vivo. Havia medo de que os caixas eletrônicos parassem e de que as contas saíssem erradas no começo do ano.' },
      { id: 'reportagem-2', responde: 'correcao',
        texto: 'Programadores aposentados que conheciam a linguagem COBOL, usada nos sistemas antigos dos bancos, foram chamados de volta ao trabalho. Os sistemas foram testados com o relógio adiantado para depois da virada.' },
      { id: 'reportagem-3', responde: 'resultado',
        texto: 'O que se viu em 1º de janeiro foram falhas pequenas: alguns sites mostraram o ano como 19100, e alguns recibos saíram com a data de 1900. Tudo corrigido em pouco tempo.' },
    ],
    fontes: [
      'Entrevistas com técnicos de bancos e de companhias de energia.',
      'Arquivo da própria revista, edições de dezembro de 1999 e janeiro de 2000.',
    ],
    confiavel: true,
    pista: 'Reportagem assinada por um repórter, com data, numa revista de ciência, que conta com quem conversou.',
    termos: ['bug', 'milenio', 'reportagem', '2000', 'virada', 'ano', 'dez', 'anos'],
  },
  {
    id: 'glossario',
    titulo: 'Glossário de informática: Y2K',
    site: 'Portal do Técnico em Informática',
    endereco: 'portaldotecnico.com.br/glossario/y2k',
    autor: 'Equipe de professores do portal',
    data: '20/05/2021',
    resumo: 'Y2K: sigla para o problema do ano 2000, causado pelo registro do ano com dois dígitos.',
    paragrafos: [
      { id: 'glossario-1', responde: 'causa',
        texto: 'Y2K é a sigla do problema do ano 2000. Os programas que guardavam o ano com dois dígitos não sabiam diferenciar 1900 de 2000, porque os dois ficavam escritos como 00.' },
    ],
    fontes: ['Dicionário de termos técnicos de informática, edição de 2018.'],
    confiavel: true,
    pista: 'É um portal de ensino técnico, com autoria e data. Só responde uma coisa, porque é um glossário.',
    termos: ['y2k', 'glossario', 'sigla', 'ano', '2000', 'bug', 'milenio'],
  },
  {
    id: 'linha-do-tempo',
    titulo: 'Linha do tempo da computação: de 1990 a 2000',
    site: 'Associação de Professores de Informática',
    endereco: 'apinformatica.org.br/linha-do-tempo/1990-2000',
    autor: 'Comissão de história da associação',
    data: '10/09/2020',
    resumo: 'Os principais acontecimentos da computação na última década do século 20, ano a ano.',
    paragrafos: [
      { id: 'linha-1',
        texto: '1991: começa a funcionar a World Wide Web. 1995: a internet é aberta ao público no Brasil.' },
      { id: 'linha-2', responde: 'correcao',
        texto: '1997 a 1999: empresas e governos montam equipes para revisar programas antigos antes da virada do ano. No Brasil, bancos e órgãos do governo criam planos de prevenção e testes.' },
    ],
    fontes: ['Arquivos de jornais da década de 1990.', 'Livros de história da computação.'],
    confiavel: true,
    pista: 'Uma associação de professores, com autoria, data e fontes. É confiável, e fala do bug em uma linha só.',
    termos: ['linha', 'tempo', 'computacao', '1990', '2000', 'historia', 'milenio'],
  },
  {
    id: 'blog',
    titulo: 'O DIA EM QUE OS AVIÕES CAÍRAM: a verdade sobre o bug do milênio',
    site: 'Mistérios da Tecnologia',
    endereco: 'misteriosdatecnologia-exemplo.com',
    autor: null,
    data: null,
    resumo: 'Ninguém te contou o que aconteceu de verdade na virada de 2000. Aviões caíram e o governo escondeu tudo.',
    paragrafos: [
      { id: 'blog-1',
        texto: 'Na virada de 2000 vários aviões caíram no mundo inteiro por causa do bug do milênio, mas a mídia escondeu tudo para não assustar ninguém.' },
      { id: 'blog-2',
        texto: 'O bug era um vírus criado por hackers para destruir os computadores no dia 1º de janeiro. Quem tinha antivírus se salvou.' },
    ],
    fontes: [],
    confiavel: false,
    pista: 'Não diz quem escreveu, não tem data e não cita de onde tirou nada. E afirma um segredo que "a mídia escondeu" sem prova nenhuma.',
    termos: ['bug', 'milenio', 'verdade', 'avioes', '2000', 'misterio', 'ano'],
  },
  {
    id: 'video',
    titulo: 'VOCÊ NÃO VAI ACREDITAR no que aconteceu em 2000!!!',
    site: 'TopCuriosidades — vídeos',
    endereco: 'videos-exemplo.com/topcuriosidades/bug2000',
    autor: 'Canal TopCuriosidades',
    data: '07/11/2022',
    resumo: '10 FATOS CHOCANTES sobre o bug do milênio que vão te deixar sem dormir! Assista até o fim!',
    paragrafos: [
      { id: 'video-1',
        texto: 'Descrição do vídeo: o bug do milênio quase acabou com o mundo! Os computadores iam explodir e só não explodiram por sorte. Deixe seu like e se inscreva!' },
    ],
    fontes: [],
    confiavel: false,
    pista: 'O título é escrito para ser clicado, com letras maiúsculas e exclamações, e a descrição exagera sem citar fonte nenhuma. Ter um nome de canal não é ter autoria.',
    termos: ['bug', 'milenio', '2000', 'aconteceu', 'curiosidades', 'video', 'ano'],
  },
  {
    id: 'forum',
    titulo: 'alguém sabe o que foi o bug do milênio?',
    site: 'Fórum Pergunte Aqui',
    endereco: 'pergunteaqui-exemplo.com/t/bug-do-milenio',
    autor: 'usuario_2093 e outros',
    data: '15/06/2016',
    resumo: 'Pergunta de um usuário, com 4 respostas.',
    paragrafos: [
      { id: 'forum-1',
        texto: 'Resposta de gamer_zz: acho que era um vírus, meu tio falou.' },
      { id: 'forum-2',
        texto: 'Resposta de anonimo77: foi quando os computadores pararam de funcionar por uma semana.' },
    ],
    fontes: [],
    confiavel: false,
    pista: 'Qualquer pessoa responde qualquer coisa, com apelido, e as respostas se contradizem. "Meu tio falou" não é fonte.',
    termos: ['bug', 'milenio', 'forum', 'pergunta', 'alguem', 'sabe'],
  },
];

export const DICA_DA_PERGUNTA: Record<PerguntaId, string> = {
  causa: 'Falta uma: um relatório sobre um problema explica de onde ele veio.',
  temor: 'Falta uma: pense no que se dizia antes da virada do ano.',
  correcao: 'Falta uma: pense no que se fez nos anos antes da virada.',
  resultado: 'Falta uma: pense no que se viu depois da meia-noite de 2000.',
  inventor: '“Quem inventou o computador?”: ela é sobre o bug do ano 2000, ou sobre outra história?',
  rapido: '“Qual era o computador mais rápido de 1999?”: saber a resposta explica alguma coisa sobre o bug?',
  tudo: '“Tudo sobre a história da informática”: cabe num relatório? E o que uma busca dessas devolveria?',
};

export const DICA_DA_PAGINA: Record<string, string> = {
  acervo: 'Em “Acervo Histórico da Computação”: confira quem assina, a data e a lista de fontes no fim. Falta alguma das três?',
  enciclopedia: 'Em “Enciclopédia Livre de Tecnologia”: quem escreve ali, e onde se vê o que foi mudado? Olhe também as fontes no fim.',
  reportagem: 'Em “Revista Ciência em Pauta”: quem assina, quando, e de onde a reportagem tirou o que conta?',
  glossario: 'Em “Portal do Técnico em Informática”: a página é curta, mas diz quem escreveu, quando e o que consultou?',
  'linha-do-tempo': 'Em “Associação de Professores de Informática”: quem assina, quando, e o que a linha do tempo cita no fim?',
  blog: 'Em “Mistérios da Tecnologia”: quem assina esta página, e quando ela foi escrita? De onde ela tirou o que conta?',
  video: 'Em “TopCuriosidades — vídeos”: o título foi escrito para informar ou para ser clicado? E o que o vídeo cita?',
  forum: 'Em “Fórum Pergunte Aqui”: quem responde ali — alguém que estudou o assunto, ou qualquer pessoa?',
};

/** O assunto inteiro, como o motor da pesquisa o recebe. */
export const PESQUISA_DO_BUG: Pesquisa = {
  id: 'bug-do-milenio',
  assunto: 'o bug do milênio',
  palavrasDoAssunto: ['bug', 'milenio', 'y2k', '2000'],
  buscaSugerida: 'bug do milênio',
  dicaDaBusca: 'Pesquise o assunto do seu trabalho: o bug do milênio, o problema do ano 2000…',
  marqueNoRecorte: 'Em Perguntas, marque só as que ajudam a explicar o que foi o bug.',
  perguntas: PERGUNTAS,
  paginas: PAGINAS,
  dicasDaPergunta: DICA_DA_PERGUNTA,
  dicasDaPagina: DICA_DA_PAGINA,
  mito: {
    titulo: 'Desmentir a história dos aviões com uma fonte confiável',
    detalhe: 'Uma das páginas afirma que aviões caíram na virada do ano. Ache numa fonte confiável o trecho que diz o que aconteceu, e marque a ficha como "desmente".',
    passos: [
      'Leia o que a página sem autor diz sobre os aviões — sem fazer ficha dela.',
      'Procure, nas páginas confiáveis, o trecho que conta o que aconteceu de fato na virada.',
      'Faça a ficha desse trecho e marque a caixa "desmente".',
    ],
  },
};

/* ── O motor, preso a este assunto ────────────────────────────────────────
   Os nomes de antes, para quem já os importava daqui: o motor é o mesmo da
   AP052, e estes são só ele com o bug do milênio já escolhido. */

export const PERGUNTAS_DO_RECORTE = motor.perguntasDoRecorte(PESQUISA_DO_BUG) as PerguntaId[];
export const umaPergunta = (id: PerguntaId) => PERGUNTAS.find(p => p.id === id)!;
export const umaPagina = (id: string) => PAGINAS.find(p => p.id === id);
export const acharParagrafo = (id: string) => motor.acharParagrafo(PESQUISA_DO_BUG, id);
export const buscar = (consulta: string) => motor.buscar(PESQUISA_DO_BUG, consulta);
export const resultadosDa = (consulta: string) => motor.resultadosDa(PESQUISA_DO_BUG, consulta);
export const telaDo = (url: string) => motor.telaDo(PESQUISA_DO_BUG, url);
export const problemaDaAnotacao = (f: Pick<motor.Ficha, 'paragrafoId' | 'anotacao'>) => motor.problemaDaAnotacao(PESQUISA_DO_BUG, f);
export const problemaDaFicha = (f: motor.Ficha) => motor.problemaDaFicha(PESQUISA_DO_BUG, f);
export const fichaResponde = (f: motor.Ficha) => motor.fichaResponde(PESQUISA_DO_BUG, f);
export const METAS_DA_PESQUISA = motor.metasDaPesquisa(PESQUISA_DO_BUG);
export const fichasParaEntregar = (c: motor.Caderno) => motor.fichasParaEntregar(PESQUISA_DO_BUG, c);

export {
  CADERNO_VAZIO, MIN_PALAVRAS_DA_FICHA, contarPalavras, copiaDaFonte, normalizar, referenciaDaPagina,
  tituloDaTela, urlDa,
} from './pesquisaEmSites';
export type {
  Avaliacao, Caderno, Ficha, FichaEntregue, MetaDaPesquisa, Pagina, Paragrafo, PerguntaGuia, TelaDaPesquisa,
} from './pesquisaEmSites';
