/**
 * A pesquisa da história das linguagens de programação — AP052 requisito 1,
 * primeira metade.
 *
 * "Pesquisar a história das linguagens de programação e apresentar um
 * relatório com os resultados obtidos." É o motor da pesquisa da AP045
 * (`pesquisaEmSites.ts`) com outro assunto: um recorte de perguntas, oito
 * páginas misturadas, fichas com a fonte presa e um mito a desmentir.
 *
 * O mito é o que mais circula entre quem está começando: que o JavaScript é o
 * Java numa versão para sites, feita pela mesma empresa. A teoria do módulo 5
 * não toca nisso de propósito — é a pesquisa que o encontra, numa página sem
 * autor, e é numa fonte confiável que o desbravador acha quem criou cada uma.
 *
 * ── Os sites são inventados, e os fatos não ──────────────────────────────
 * Nenhuma página imita um site de verdade: fingir ser uma enciclopédia real
 * ou um museu real seria pôr palavras na boca de quem não as escreveu. O que é
 * de verdade é o que as confiáveis dizem — as datas, os nomes, as empresas —,
 * e é isso que a Edge Function confere no relatório (`ai-gateway/redacao.ts`,
 * projeto `AP052-historia-das-linguagens`).
 */

import type { Pagina, PerguntaGuia, Pesquisa } from './pesquisaEmSites';

/**
 * Sete candidatas, quatro certas.
 *
 * As três erradas são os três jeitos de errar um recorte, como na AP045: a de
 * outro assunto (o mouse é um aparelho), a do assunto que não explica nada (a
 * cor de um logotipo) e a grande demais (milhares de linguagens). A ordem
 * mistura as duas espécies.
 */
export const PERGUNTAS: PerguntaGuia[] = [
  { id: 'primeiro', texto: 'Quem escreveu o primeiro programa, e para que máquina?', doRecorte: true },
  { id: 'mouse', texto: 'Quem inventou o mouse?', doRecorte: false,
    porque: 'É outro assunto: o mouse é um aparelho, e não uma linguagem de programação.' },
  { id: 'alto-nivel', texto: 'Como os programadores deixaram de escrever em zeros e uns?', doRecorte: true },
  { id: 'logotipo', texto: 'De que cor é o logotipo do Python?', doRecorte: false,
    porque: 'É do assunto, mas não explica nada da história: a cor de um logotipo não muda o jeito de programar.' },
  { id: 'populares', texto: 'Que linguagens chegaram com os computadores pessoais e a internet?', doRecorte: true },
  { id: 'todas', texto: 'Como funciona cada uma das linguagens que já existiram', doRecorte: false,
    porque: 'Grande demais: existem milhares de linguagens, e nenhum relatório cabe nelas todas.' },
  { id: 'hoje', texto: 'Que linguagens se usam hoje, e para quê?', doRecorte: true },
];

/*
  As oito páginas.

  Três especializadas e completas, duas especializadas que respondem uma coisa
  só, e três que não são confiáveis por três motivos diferentes: o blog sem
  autor que afirma o que não é verdade, o vídeo que escreve para ser clicado e
  o fórum em que qualquer um responde qualquer coisa.

  Cada completa deixa uma das quatro perguntas de fora — o acervo não chega ao
  presente, a enciclopédia não fala de Ada Lovelace, a reportagem não conta o
  compilador —, de modo que o caderno sai de mais de um site.
*/
export const PAGINAS: Pagina[] = [
  {
    id: 'museu',
    titulo: 'A história das linguagens de programação',
    site: 'Acervo Histórico da Computação',
    endereco: 'acervocomputacao.edu.br/linguagens',
    autor: 'Profa. Helena Martins, curadora do acervo',
    data: '10/05/2021',
    resumo: 'Das engrenagens de Babbage ao C: quem escreveu os primeiros programas e como as linguagens foram se afastando dos zeros e uns.',
    paragrafos: [
      { id: 'museu-1', responde: 'primeiro',
        texto: 'Em 1843, a matemática inglesa Ada Lovelace escreveu os passos para que a Máquina Analítica, projetada por Charles Babbage, calculasse uma sequência de números. A máquina nunca foi construída, mas o texto de Ada é considerado o primeiro algoritmo escrito para uma máquina.' },
      { id: 'museu-2', responde: 'alto-nivel',
        texto: 'Os primeiros computadores eletrônicos, nos anos 1940, eram programados em código de máquina, número por número, e depois em Assembly, com palavras curtas no lugar dos números. A americana Grace Hopper defendia que se pudesse programar com palavras e criou, no começo dos anos 1950, um dos primeiros compiladores.' },
      { id: 'museu-3', responde: 'alto-nivel',
        texto: 'Em 1957, uma equipe da IBM liderada por John Backus lançou o Fortran, feito para cálculos de ciência e engenharia. Foi a primeira linguagem de alto nível usada em larga escala: uma linha passou a valer muitas instruções de máquina.' },
      { id: 'museu-4', responde: 'populares',
        texto: 'O BASIC, criado em 1964 numa universidade americana para estudantes de qualquer curso, chegou aos computadores pessoais e foi a primeira linguagem de muita gente. Em 1972, Dennis Ritchie criou o C nos laboratórios Bell, para escrever o sistema Unix.' },
    ],
    fontes: [
      'Documentos originais do Acervo Histórico da Computação.',
      'Manuais das primeiras versões do Fortran e do BASIC, digitalizados pelo acervo.',
    ],
    confiavel: true,
    pista: 'Tem autor identificado, data de publicação e lista de onde tirou as informações, num site de instituição de ensino.',
    termos: ['historia', 'linguagens', 'linguagem', 'programacao', 'ada', 'lovelace', 'fortran', 'basic', 'hopper', 'compilador'],
  },
  {
    id: 'enciclopedia',
    titulo: 'Linguagem de programação',
    site: 'Enciclopédia Livre de Tecnologia',
    endereco: 'enciclotec.org/linguagem-de-programacao',
    autor: 'Verbete escrito e revisado por voluntários — ver histórico de edições',
    data: '15/01/2024',
    resumo: 'O que é uma linguagem de programação, de onde vieram as de alto nível, e as linguagens mais usadas hoje.',
    paragrafos: [
      { id: 'enciclo-1', responde: 'alto-nivel',
        texto: 'As primeiras linguagens eram de baixo nível: o código de máquina e o Assembly. O Fortran, lançado pela IBM em 1957, é considerado a primeira linguagem de alto nível de uso amplo, e depois dele vieram o COBOL, de 1959, para programas de empresas, e muitas outras.' },
      { id: 'enciclo-2', responde: 'populares',
        texto: 'Nos anos 1990, com a internet, surgiram linguagens que estão entre as mais usadas até hoje: o Python, lançado em 1991 pelo holandês Guido van Rossum; o Java, lançado em 1995 pela empresa Sun Microsystems; e o JavaScript, também de 1995, criado na empresa Netscape para dar movimento às páginas da web.' },
      { id: 'enciclo-3', responde: 'populares', desmente: true,
        texto: 'Apesar do nome, Java e JavaScript são linguagens diferentes, criadas por pessoas diferentes em empresas diferentes: o Java foi desenvolvido na Sun Microsystems por uma equipe liderada por James Gosling, e o JavaScript foi criado por Brendan Eich na Netscape. O nome parecido foi uma escolha de propaganda da época.' },
      { id: 'enciclo-4', responde: 'hoje',
        texto: 'Hoje o Python é muito usado em escolas, em ciência de dados e para automatizar tarefas; o JavaScript roda em praticamente todo site; e o Scratch, de blocos encaixáveis, é usado no mundo inteiro por quem está começando.' },
    ],
    fontes: [
      'Documentação oficial de cada linguagem citada.',
      'Notas de lançamento das primeiras versões do Python, do Java e do JavaScript.',
    ],
    confiavel: true,
    pista: 'É um verbete revisado, com histórico de edições à vista, data e lista de fontes no fim.',
    termos: ['linguagem', 'linguagens', 'programacao', 'fortran', 'cobol', 'python', 'java', 'javascript', 'scratch'],
  },
  {
    id: 'reportagem',
    titulo: 'De Ada Lovelace ao Scratch: a programação contada pelas pessoas',
    site: 'Revista Ciência em Pauta',
    endereco: 'cienciaempauta.com.br/2022/09/historia-da-programacao',
    autor: 'Mariana Costa, repórter de tecnologia',
    data: '22/09/2022',
    resumo: 'Uma reportagem sobre quem programou primeiro, as linguagens dos computadores de casa e as que as crianças aprendem hoje.',
    paragrafos: [
      { id: 'reportagem-1', responde: 'primeiro',
        texto: 'Muito antes dos computadores eletrônicos, Ada Lovelace já pensava em máquinas que seguissem instruções. Nas anotações que fez sobre a Máquina Analítica de Charles Babbage, em 1843, está o que se considera o primeiro programa. Em homenagem a ela, uma linguagem padronizada em 1983 recebeu o nome de Ada.' },
      { id: 'reportagem-2', responde: 'populares',
        texto: 'Nos anos 1980, quem tinha um computador em casa quase sempre aprendia BASIC: era a linguagem que vinha junto com a máquina, e muitos programadores de hoje digitaram os primeiros programas copiando listagens de revistas.' },
      { id: 'reportagem-3', responde: 'hoje',
        texto: 'Hoje, nas escolas, as crianças costumam começar pelo Scratch, lançado pelo MIT em 2007, e depois passam ao Python. E há uma linguagem brasileira conhecida no mundo todo: o Lua, criado em 1993 na PUC do Rio de Janeiro e usado dentro de muitos jogos.' },
    ],
    fontes: [
      'Entrevistas com professores de programação de escolas públicas.',
      'Documentação do Scratch, publicada pelo MIT.',
      'Documentação do Lua, publicada pela PUC-Rio.',
    ],
    confiavel: true,
    pista: 'É uma reportagem assinada, com data, que diz quem foi entrevistado e onde os dados foram conferidos.',
    termos: ['historia', 'programacao', 'ada', 'lovelace', 'basic', 'scratch', 'python', 'lua', 'linguagens'],
  },
  {
    id: 'glossario',
    titulo: 'Compilador',
    site: 'Portal do Técnico em Informática',
    endereco: 'portaldotecnico.com.br/glossario/compilador',
    autor: 'Equipe do portal, revisão de Carlos Mendes',
    data: '03/03/2020',
    resumo: 'O que é um compilador, e quem criou os primeiros.',
    paragrafos: [
      { id: 'glossario-1', responde: 'alto-nivel',
        texto: 'Compilador é o programa que traduz o código fonte inteiro para código de máquina antes de ele rodar. Foi ele que permitiu programar com palavras no lugar de números: Grace Hopper criou um dos primeiros compiladores em 1952, e a ideia abriu caminho para as linguagens de alto nível.' },
    ],
    fontes: ['Apostila do curso técnico em informática, 2019.'],
    confiavel: true,
    pista: 'É curta, mas diz quem escreveu e revisou, quando, e de onde tirou o que afirma.',
    termos: ['compilador', 'hopper', 'linguagem', 'programacao'],
  },
  {
    id: 'linha-do-tempo',
    titulo: 'Linha do tempo das linguagens de programação',
    site: 'Associação de Professores de Informática',
    endereco: 'apinformatica.org.br/linha-do-tempo/linguagens',
    autor: 'Profa. Sílvia Rocha, para a associação',
    data: '18/08/2023',
    resumo: 'As datas das linguagens mais conhecidas, numa linha do tempo para a sala de aula.',
    paragrafos: [
      { id: 'linha-1', responde: 'populares',
        texto: 'BASIC, 1964. C, 1972. Python, 1991. Lua, 1993, no Brasil. Java e JavaScript, 1995. As datas são as dos primeiros lançamentos públicos de cada linguagem.' },
    ],
    fontes: ['Datas conferidas na documentação oficial de cada linguagem.'],
    confiavel: true,
    pista: 'Tem autora, data e diz onde as datas foram conferidas, num site de associação de professores.',
    termos: ['linha', 'tempo', 'linguagens', 'programacao', 'datas', 'historia'],
  },
  {
    id: 'blog',
    titulo: 'Você sabia? A verdade que ninguém conta sobre o JavaScript',
    site: 'Curiosidades Tech',
    endereco: 'curiosidadestech-exemplo.com/verdade-javascript',
    autor: null,
    data: null,
    resumo: 'A história das linguagens de programação que os professores não contam. Descubra de onde veio o JavaScript!',
    paragrafos: [
      { id: 'blog-1', responde: 'populares',
        texto: 'O JavaScript nada mais é do que o Java numa versão leve, criado pela mesma empresa para os sites. É por isso que os dois têm o mesmo nome: é a mesma linguagem, só que menor.' },
      { id: 'blog-2', responde: 'hoje',
        texto: 'E o Python? Foi inventado por uma grande empresa de buscas, em 2005, para os funcionários dela. Hoje todo mundo usa.' },
    ],
    fontes: [],
    confiavel: false,
    pista: 'Não tem autor, não tem data e não cita fonte nenhuma, e as duas coisas que afirma são falsas: o JavaScript não é o Java, e o Python é de 1991.',
    termos: ['historia', 'linguagens', 'programacao', 'javascript', 'java', 'python', 'verdade'],
  },
  {
    id: 'video',
    titulo: 'AS 5 LINGUAGENS QUE VÃO DESAPARECER (a número 3 vai te chocar!!!)',
    site: 'TopCuriosidades — vídeos',
    endereco: 'videos-exemplo.com/topcuriosidades/linguagens-que-vao-sumir',
    autor: 'Canal TopCuriosidades',
    data: '01/02/2025',
    resumo: 'Toda a história das linguagens de programação em 5 minutos, e as que você NÃO deve aprender!',
    paragrafos: [
      { id: 'video-1', responde: 'hoje',
        texto: 'Programar em COBOL? Ninguém mais faz isso, essa linguagem morreu faz tempo! E o Java vai sumir no ano que vem, pode anotar.' },
      { id: 'video-2',
        texto: 'Fique até o fim para descobrir qual é a ÚNICA linguagem que você deve aprender, antes que seja tarde demais! Deixe o seu like e se inscreva no canal.' },
    ],
    fontes: [],
    confiavel: false,
    pista: 'O título foi escrito para ser clicado, as previsões não citam fonte nenhuma, e o vídeo existe para ganhar visualizações.',
    termos: ['historia', 'linguagens', 'linguagem', 'programacao', 'cobol', 'java', 'aprender'],
  },
  {
    id: 'forum',
    titulo: 'Qual foi a primeira linguagem de programação do mundo?',
    site: 'Fórum Pergunte Aqui',
    endereco: 'pergunteaqui-exemplo.com/t/primeira-linguagem-de-programacao',
    autor: 'Respostas de usuários com apelido',
    data: '12/07/2024',
    resumo: 'Alguém sabe qual foi a primeira linguagem de programação da história? É para um trabalho da escola.',
    paragrafos: [
      { id: 'forum-1', responde: 'primeiro',
        texto: 'Resposta de user_123: a primeira linguagem do mundo foi o HTML, todo mundo sabe disso.' },
      { id: 'forum-2', responde: 'primeiro',
        texto: 'Resposta de ana_prog: não, foi o Python. Meu tio trabalha com computador e falou.' },
      { id: 'forum-3',
        texto: 'Resposta de joaozinho: acho que foi o Java, mas não tenho certeza.' },
    ],
    fontes: [],
    confiavel: false,
    pista: 'Qualquer pessoa responde qualquer coisa, com apelido, e as respostas se contradizem. "Meu tio falou" não é fonte, e o HTML nem é linguagem de programação.',
    termos: ['primeira', 'linguagem', 'programacao', 'historia', 'html', 'python', 'java'],
  },
];

export const DICA_DA_PERGUNTA: Record<string, string> = {
  primeiro: 'Falta uma: uma história começa pelo começo. Pense em antes de existir computador eletrônico.',
  'alto-nivel': 'Falta uma: pense em como se programavam os primeiros computadores, e no que mudou isso.',
  populares: 'Falta uma: pense nas linguagens que chegaram às casas e às páginas da web.',
  hoje: 'Falta uma: um relatório de história termina no presente.',
  mouse: '“Quem inventou o mouse?”: o mouse é uma linguagem de programação, ou um aparelho?',
  logotipo: '“De que cor é o logotipo do Python?”: saber a cor explica alguma coisa sobre a história das linguagens?',
  todas: '“Como funciona cada uma das linguagens que já existiram”: cabe num relatório? Quantas linguagens existem?',
};

export const DICA_DA_PAGINA: Record<string, string> = {
  museu: 'Em “Acervo Histórico da Computação”: confira quem assina, a data e a lista de fontes no fim. Falta alguma das três?',
  enciclopedia: 'Em “Enciclopédia Livre de Tecnologia”: quem escreve ali, e onde se vê o que foi mudado? Olhe também as fontes no fim.',
  reportagem: 'Em “Revista Ciência em Pauta”: quem assina, quando, e de onde a reportagem tirou o que conta?',
  glossario: 'Em “Portal do Técnico em Informática”: a página é curta, mas diz quem escreveu, quando e o que consultou?',
  'linha-do-tempo': 'Em “Associação de Professores de Informática”: quem assina, quando, e onde as datas foram conferidas?',
  blog: 'Em “Curiosidades Tech”: quem assina esta página, e quando ela foi escrita? De onde ela tirou o que conta?',
  video: 'Em “TopCuriosidades — vídeos”: o título foi escrito para informar ou para ser clicado? E o que o vídeo cita?',
  forum: 'Em “Fórum Pergunte Aqui”: quem responde ali — alguém que estudou o assunto, ou qualquer pessoa?',
};

export const PESQUISA_DAS_LINGUAGENS: Pesquisa = {
  id: 'historia-das-linguagens',
  assunto: 'a história das linguagens de programação',
  palavrasDoAssunto: [
    'linguagem', 'linguagens', 'programacao', 'programar', 'fortran', 'cobol', 'basic', 'python',
    'java', 'javascript', 'compilador', 'lovelace', 'hopper', 'scratch', 'lua',
  ],
  buscaSugerida: 'história das linguagens de programação',
  dicaDaBusca: 'Pesquise o assunto do seu trabalho: a história das linguagens de programação…',
  marqueNoRecorte: 'Em Perguntas, marque só as que ajudam a contar como as linguagens surgiram e mudaram.',
  perguntas: PERGUNTAS,
  paginas: PAGINAS,
  dicasDaPergunta: DICA_DA_PERGUNTA,
  dicasDaPagina: DICA_DA_PAGINA,
  mito: {
    titulo: 'Desmentir que Java e JavaScript são a mesma linguagem, com uma fonte confiável',
    detalhe: 'Uma das páginas afirma que o JavaScript é o Java numa versão para sites, feito pela mesma empresa. Ache numa fonte confiável o trecho que diz o que são as duas, e marque a ficha como "desmente".',
    passos: [
      'Leia o que a página sem autor diz sobre o JavaScript — sem fazer ficha dela.',
      'Procure, nas páginas confiáveis, o trecho que diz quem criou cada uma das duas linguagens.',
      'Faça a ficha desse trecho e marque a caixa "desmente".',
    ],
  },
};
