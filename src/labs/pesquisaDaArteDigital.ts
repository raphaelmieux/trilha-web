/**
 * A pesquisa da história da arte digital — HM090 requisito 2, primeira metade.
 *
 * "Fazer uma pesquisa sobre a história da arte digital." É o motor da
 * pesquisa da AP045 (`pesquisaEmSites.ts`) com outro assunto, como a da AP052:
 * um recorte de perguntas, oito páginas misturadas, fichas com a fonte presa e
 * um mito a desmentir.
 *
 * O mito é o que quem cresceu com o celular na mão costuma achar: que a arte
 * digital nasceu com a internet, há uns vinte anos. A teoria do módulo 2 conta
 * as datas, mas a pesquisa o encontra numa página sem autor, e é numa fonte
 * confiável que o desbravador acha as exposições de 1965.
 *
 * ── Os sites são inventados, e os fatos não ──────────────────────────────
 * Nenhuma página imita um site de verdade, pela razão da AP052: fingir ser um
 * museu real seria pôr palavras na boca de quem não as escreveu. O que é de
 * verdade é o que as confiáveis dizem — as datas, os nomes, as exposições —, e
 * é isso que a Edge Function confere no relatório (`ai-gateway/redacao.ts`,
 * projeto `HM090-historia-da-arte-digital`).
 */

import type { Pagina, PerguntaGuia, Pesquisa } from './pesquisaEmSites';

/**
 * Sete candidatas, quatro certas.
 *
 * As três erradas são os três jeitos de errar um recorte: a de outro assunto
 * (o preço de um aparelho é compra, e não história), a do assunto que não
 * explica nada (a cor preferida de alguém) e a grande demais (todos os
 * artistas do mundo). A ordem mistura as duas espécies.
 */
export const PERGUNTAS: PerguntaGuia[] = [
  { id: 'pioneiros', texto: 'Quem fez as primeiras obras com máquinas eletrônicas?', doRecorte: true },
  { id: 'preco', texto: 'Quanto custa uma mesa digitalizadora hoje?', doRecorte: false,
    porque: 'É outro assunto: o preço de um aparelho é compra, e não a história da arte digital.' },
  { id: 'exposicoes', texto: 'Quando a arte feita por computador começou a ser exposta?', doRecorte: true },
  { id: 'cor', texto: 'Qual é a cor preferida dos artistas digitais?', doRecorte: false,
    porque: 'É do assunto, mas não explica nada da história: a cor preferida de alguém não conta como a arte digital surgiu.' },
  { id: 'brasil', texto: 'Quem foram os pioneiros da arte digital no Brasil?', doRecorte: true },
  { id: 'todos', texto: 'Quem são todos os artistas digitais do mundo', doRecorte: false,
    porque: 'Grande demais: há milhões de pessoas fazendo arte digital hoje, e nenhum relatório cabe nelas.' },
  { id: 'popular', texto: 'Como o computador pessoal e a internet mudaram a arte digital?', doRecorte: true },
];

/*
  As oito páginas.

  Três especializadas e completas, duas especializadas que respondem uma coisa
  só, e três que não são confiáveis por três motivos diferentes: o blog sem
  autor que afirma o que não é verdade, o vídeo que escreve para ser clicado e
  o fórum em que qualquer um responde qualquer coisa.

  Cada completa deixa uma das quatro perguntas de fora — o museu não fala do
  Brasil, a universidade não chega aos computadores de casa, a reportagem não
  conta os primeiros desenhos —, de modo que o caderno sai de mais de um site.
*/
export const PAGINAS: Pagina[] = [
  {
    id: 'museu',
    titulo: 'A história da arte digital',
    site: 'Museu de Arte e Tecnologia',
    endereco: 'museuartetecnologia.org.br/historia-da-arte-digital',
    autor: 'Profa. Lúcia Andrade, curadora do museu',
    data: '14/03/2022',
    resumo: 'Do osciloscópio ao computador de casa: os primeiros artistas a usar máquinas eletrônicas, as primeiras exposições e o que mudou nos anos 1980.',
    paragrafos: [
      { id: 'museu-1', responde: 'pioneiros',
        texto: 'Nos anos 1950, o americano Ben Laposky fotografou as linhas de luz que um osciloscópio, aparelho de laboratório, desenhava na tela. Ele chamou as fotos de abstrações eletrônicas, e elas estão entre as primeiras obras feitas com uma máquina eletrônica.' },
      { id: 'museu-2', responde: 'exposicoes', desmente: true,
        texto: 'A arte feita por computador é bem mais antiga que a internet. Em 1965, os desenhos de Georg Nees e de Frieder Nake, na Alemanha, e os de A. Michael Noll, nos Estados Unidos, foram as primeiras obras de computador expostas em galerias. Eram desenhos de linhas traçados por uma máquina de plotar a partir de um programa.' },
      { id: 'museu-3', responde: 'exposicoes',
        texto: 'Em 1968, a exposição Cybernetic Serendipity, organizada por Jasia Reichardt em Londres, mostrou ao público obras feitas com computador, música eletrônica e robôs, e foi visitada por dezenas de milhares de pessoas.' },
      { id: 'museu-4', responde: 'popular',
        texto: 'Nos anos 1980, o computador pessoal chegou às casas e os artistas deixaram de depender dos laboratórios. Em 1985, o pintor Andy Warhol fez diante do público um retrato da cantora Debbie Harry num computador Amiga.' },
    ],
    fontes: [
      'Catálogos das exposições de 1965 e de Cybernetic Serendipity, do acervo do museu.',
      'Fotografias originais de Ben Laposky, cedidas para a exposição permanente.',
    ],
    confiavel: true,
    pista: 'Tem autora identificada, data de publicação e lista de onde tirou as informações, num site de museu.',
    termos: ['historia', 'arte', 'digital', 'laposky', 'osciloscopio', 'nees', 'nake', 'noll', 'exposicao', 'warhol', 'computador'],
  },
  {
    id: 'universidade',
    titulo: 'Arte e computador: os primeiros passos, no mundo e no Brasil',
    site: 'Departamento de Artes Visuais — Universidade do Planalto',
    endereco: 'artesvisuais.unplanalto.edu.br/arte-e-computador',
    autor: 'Prof. Ricardo Lima, professor de história da arte',
    data: '05/08/2021',
    resumo: 'Os primeiros programas de desenho, as exposições dos anos 1960 e Waldemar Cordeiro, pioneiro da arte por computador no Brasil.',
    paragrafos: [
      { id: 'universidade-1', responde: 'pioneiros',
        texto: 'Em 1963, Ivan Sutherland criou o Sketchpad, o primeiro programa em que se desenhava direto na tela do computador, com uma caneta de luz. A ideia de desenhar formas que o computador guarda e muda está por trás de todo programa de desenho de hoje.' },
      { id: 'universidade-2', responde: 'exposicoes',
        texto: 'As primeiras exposições de arte por computador aconteceram em 1965, na Alemanha e nos Estados Unidos. Três anos depois, em 1968, Londres recebeu a exposição Cybernetic Serendipity, que levou a arte feita com máquinas a um público muito maior.' },
      { id: 'universidade-3', responde: 'brasil',
        texto: 'No Brasil, o artista Waldemar Cordeiro começou a fazer obras com o computador da Universidade de São Paulo no fim dos anos 1960, junto com o físico Giorgio Moscati. Em 1971, Cordeiro organizou em São Paulo a exposição Arteônica, nome que ele criou juntando arte e eletrônica.' },
    ],
    fontes: [
      'Textos de Waldemar Cordeiro publicados no catálogo da exposição Arteônica.',
      'Documentação do Sketchpad, publicada pelo autor em 1963.',
    ],
    confiavel: true,
    pista: 'Tem autor identificado, data e lista de fontes, num site de universidade.',
    termos: ['historia', 'arte', 'digital', 'sketchpad', 'sutherland', 'cordeiro', 'arteonica', 'brasil', 'exposicao', 'computador'],
  },
  {
    id: 'reportagem',
    titulo: 'Da Arteônica às salas imersivas: a arte digital brasileira e o mundo',
    site: 'Revista Cultura em Pauta',
    endereco: 'culturaempauta.com.br/2023/06/arte-digital',
    autor: 'Fernanda Rocha, repórter de cultura',
    data: '19/06/2023',
    resumo: 'Uma reportagem sobre os pioneiros brasileiros, o computador que chegou às casas e as obras que hoje cobrem salas inteiras.',
    paragrafos: [
      { id: 'reportagem-1', responde: 'brasil',
        texto: 'Waldemar Cordeiro é lembrado como o pioneiro da arte por computador no Brasil: no fim dos anos 1960 ele já usava o computador da Universidade de São Paulo, e a exposição Arteônica, que organizou em 1971, foi uma das primeiras do país sobre o assunto.' },
      { id: 'reportagem-2', responde: 'exposicoes',
        texto: 'Antes de Cordeiro, a arte por computador já tinha ganhado as galerias: as primeiras exposições foram em 1965, na Alemanha e nos Estados Unidos, e a de Londres, em 1968, chamou a atenção do mundo.' },
      { id: 'reportagem-3', responde: 'popular',
        texto: 'Com os computadores de casa, nos anos 1980, e os programas de pintura e de foto, nos anos 1990, qualquer pessoa pôde fazer arte digital. Em 1995 saiu Toy Story, o primeiro longa-metragem todo animado em computador, e com a internet as obras passaram a circular pelo mundo todo.' },
    ],
    fontes: [
      'Entrevistas com professores de arte de universidades brasileiras.',
      'Catálogo da exposição Arteônica, de 1971.',
    ],
    confiavel: true,
    pista: 'É uma reportagem assinada, com data, que diz quem foi entrevistado e onde os dados foram conferidos.',
    termos: ['historia', 'arte', 'digital', 'cordeiro', 'arteonica', 'brasil', 'toy', 'story', 'internet', 'computador'],
  },
  {
    id: 'glossario',
    titulo: 'Sketchpad',
    site: 'Portal do Desenho Técnico',
    endereco: 'portaldodesenho.com.br/glossario/sketchpad',
    autor: 'Equipe do portal, revisão de Marta Souza',
    data: '11/11/2020',
    resumo: 'O que foi o Sketchpad, o primeiro programa de desenho na tela.',
    paragrafos: [
      { id: 'glossario-1', responde: 'pioneiros',
        texto: 'Sketchpad foi o programa criado por Ivan Sutherland em 1963, no qual se desenhava direto na tela com uma caneta de luz. É considerado o avô dos programas de desenho e de design que existem hoje.' },
    ],
    fontes: ['Apostila do curso técnico de desenho, 2019.'],
    confiavel: true,
    pista: 'É curta, mas diz quem escreveu e revisou, quando, e de onde tirou o que afirma.',
    termos: ['historia', 'arte', 'digital', 'sketchpad', 'sutherland', 'desenho', 'computador'],
  },
  {
    id: 'linha-do-tempo',
    titulo: 'Linha do tempo da arte digital',
    site: 'Associação de Professores de Arte',
    endereco: 'aparte.org.br/linha-do-tempo/arte-digital',
    autor: 'Profa. Cláudia Reis, para a associação',
    data: '02/04/2024',
    resumo: 'As datas das primeiras exposições de arte digital, numa linha do tempo para a sala de aula.',
    paragrafos: [
      { id: 'linha-1', responde: 'exposicoes',
        texto: 'Primeiras exposições de arte por computador: Alemanha e Estados Unidos, 1965. Cybernetic Serendipity, Londres, 1968. Arteônica, São Paulo, 1971. As datas são as dos catálogos de cada exposição.' },
    ],
    fontes: ['Datas conferidas nos catálogos originais de cada exposição.'],
    confiavel: true,
    pista: 'Tem autora, data e diz onde as datas foram conferidas, num site de associação de professores.',
    termos: ['historia', 'arte', 'digital', 'linha', 'tempo', 'exposicao', 'datas'],
  },
  {
    id: 'blog',
    titulo: 'Você sabia? A arte digital é mais nova do que você pensa',
    site: 'Curiosidades da Arte',
    endereco: 'curiosidadesdaarte-exemplo.com/arte-digital-e-nova',
    autor: null,
    data: null,
    resumo: 'A história da arte digital que ninguém te conta. Descubra quando ela começou de verdade!',
    paragrafos: [
      { id: 'blog-1', responde: 'pioneiros',
        texto: 'A arte digital nasceu com a internet, lá pelos anos 2000. Antes disso o computador só fazia conta, e ninguém pensava em fazer desenho com ele.' },
      { id: 'blog-2', responde: 'popular',
        texto: 'O primeiro artista digital do mundo foi quem postou o primeiro desenho numa rede social. Antes disso, não existia nada.' },
    ],
    fontes: [],
    confiavel: false,
    pista: 'Não tem autor, não tem data e não cita fonte nenhuma, e o que afirma é falso: as primeiras exposições de arte por computador foram em 1965.',
    termos: ['historia', 'arte', 'digital', 'internet', 'computador', 'desenho'],
  },
  {
    id: 'video',
    titulo: 'A ARTE DIGITAL VAI ACABAR COM OS ARTISTAS?! (assista até o fim!!!)',
    site: 'TopCuriosidades — vídeos',
    endereco: 'videos-exemplo.com/topcuriosidades/arte-digital-vai-acabar',
    autor: 'Canal TopCuriosidades',
    data: '20/01/2025',
    resumo: 'Toda a história da arte digital em 3 minutos, e o que vai acontecer com os artistas!',
    paragrafos: [
      { id: 'video-1', responde: 'popular',
        texto: 'Com o computador, ninguém mais precisa saber desenhar: a máquina faz tudo sozinha, e em pouco tempo não vai existir mais nenhum artista no mundo!' },
      { id: 'video-2',
        texto: 'Fique até o fim para descobrir o ÚNICO programa que todo artista vai ter que usar, antes que seja tarde demais! Deixe o seu like e se inscreva no canal.' },
    ],
    fontes: [],
    confiavel: false,
    pista: 'O título foi escrito para ser clicado, as previsões não citam fonte nenhuma, e o vídeo existe para ganhar visualizações.',
    termos: ['historia', 'arte', 'digital', 'artistas', 'computador'],
  },
  {
    id: 'forum',
    titulo: 'Quem inventou a arte digital?',
    site: 'Fórum Pergunte Aqui',
    endereco: 'pergunteaqui-exemplo.com/t/quem-inventou-a-arte-digital',
    autor: 'Respostas de usuários com apelido',
    data: '08/05/2024',
    resumo: 'Alguém sabe quem inventou a arte digital? É para um trabalho do clube.',
    paragrafos: [
      { id: 'forum-1', responde: 'pioneiros',
        texto: 'Resposta de user_77: foi a empresa que fez o Photoshop, todo mundo sabe.' },
      { id: 'forum-2', responde: 'brasil',
        texto: 'Resposta de desenha_bem: no Brasil ninguém fazia isso, só começou faz pouco tempo.' },
      { id: 'forum-3',
        texto: 'Resposta de pedrinho: acho que foi um japonês, mas não lembro o nome.' },
    ],
    fontes: [],
    confiavel: false,
    pista: 'Qualquer pessoa responde qualquer coisa, com apelido, e as respostas se contradizem. O Photoshop é de 1990, e Waldemar Cordeiro já fazia arte por computador no Brasil nos anos 1960.',
    termos: ['historia', 'arte', 'digital', 'inventou', 'brasil', 'photoshop'],
  },
];

export const DICA_DA_PERGUNTA: Record<string, string> = {
  pioneiros: 'Falta uma: uma história começa pelo começo. Pense em quem usou primeiro uma máquina eletrônica para fazer arte.',
  exposicoes: 'Falta uma: pense em quando o público pôde ver essas obras pela primeira vez.',
  brasil: 'Falta uma: o relatório é de um clube brasileiro. Quem fez isso aqui?',
  popular: 'Falta uma: pense em como a arte digital saiu dos laboratórios e chegou a todo mundo.',
  preco: '“Quanto custa uma mesa digitalizadora hoje?”: o preço de um aparelho conta a história da arte digital?',
  cor: '“Qual é a cor preferida dos artistas digitais?”: saber isso explica alguma coisa sobre como a arte digital surgiu?',
  todos: '“Quem são todos os artistas digitais do mundo”: cabe num relatório? Quantas pessoas fazem arte digital hoje?',
};

export const DICA_DA_PAGINA: Record<string, string> = {
  museu: 'Em “Museu de Arte e Tecnologia”: confira quem assina, a data e a lista de fontes no fim. Falta alguma das três?',
  universidade: 'Em “Departamento de Artes Visuais”: quem escreveu, quando, e de onde tirou o que conta?',
  reportagem: 'Em “Revista Cultura em Pauta”: quem assina, quando, e onde a reportagem conferiu o que conta?',
  glossario: 'Em “Portal do Desenho Técnico”: a página é curta, mas diz quem escreveu, quando e o que consultou?',
  'linha-do-tempo': 'Em “Associação de Professores de Arte”: quem assina, quando, e onde as datas foram conferidas?',
  blog: 'Em “Curiosidades da Arte”: quem assina esta página, e quando ela foi escrita? De onde ela tirou o que conta?',
  video: 'Em “TopCuriosidades — vídeos”: o título foi escrito para informar ou para ser clicado? E o que o vídeo cita?',
  forum: 'Em “Fórum Pergunte Aqui”: quem responde ali — alguém que estudou o assunto, ou qualquer pessoa?',
};

export const PESQUISA_DA_ARTE_DIGITAL: Pesquisa = {
  id: 'historia-da-arte-digital',
  assunto: 'a história da arte digital',
  palavrasDoAssunto: [
    'arte', 'digital', 'computador', 'sketchpad', 'laposky', 'cordeiro', 'arteonica',
    'exposicao', 'fractal', 'animacao', 'warhol', 'pixel',
  ],
  buscaSugerida: 'história da arte digital',
  dicaDaBusca: 'Pesquise o assunto do seu trabalho: a história da arte digital…',
  marqueNoRecorte: 'Em Perguntas, marque só as que ajudam a contar como a arte digital surgiu e mudou.',
  perguntas: PERGUNTAS,
  paginas: PAGINAS,
  dicasDaPergunta: DICA_DA_PERGUNTA,
  dicasDaPagina: DICA_DA_PAGINA,
  mito: {
    titulo: 'Desmentir que a arte digital nasceu com a internet, com uma fonte confiável',
    detalhe: 'Uma das páginas afirma que a arte digital nasceu com a internet, nos anos 2000. Ache numa fonte confiável o trecho que diz quando as primeiras obras de computador foram expostas, e marque a ficha como "desmente".',
    passos: [
      'Leia o que a página sem autor diz sobre quando a arte digital nasceu — sem fazer ficha dela.',
      'Procure, nas páginas confiáveis, o trecho que diz quando as obras de computador foram expostas pela primeira vez.',
      'Faça a ficha desse trecho e marque a caixa "desmente".',
    ],
  },
};
