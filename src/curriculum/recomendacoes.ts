/**
 * Que veredas complementam cada trilha, e quais delas são indispensáveis.
 *
 * ── A diferença entre recomendar e travar ────────────────────────────────
 * Recomendar é barato e quase sempre certo: a vereda existe porque alguém
 * precisava daquilo, e dizer isso na hora certa poupa o desbravador de aprender
 * na marra. Travar é caro, e é a plataforma inventando um pré-requisito que o
 * documento oficial da especialidade não tem — quem avalia no clube não vai
 * cobrar a vereda, porque ela não está na ficha.
 *
 * Então trava só onde a trilha é impraticável sem a vereda: onde o requisito
 * oficial supõe um conhecimento que a trilha não ensina em lugar nenhum e a
 * vereda ensina inteiro.
 *
 * ── Por que a AP035 não trava atrás da vereda de HTML ────────────────────
 * Ela seria a candidata óbvia, e é justamente o contra-exemplo. A CC-FE001 saiu
 * da AP035 — e a AP035 continua tendo os requisitos 3.1 a 3.14, um por
 * elemento, com o HTML ensinado ali dentro. Travá-la atrás da vereda exigiria
 * um curso opcional que repete o conteúdo da própria trilha, para começar a
 * trilha. É recomendação forte, e nada além disso.
 *
 * ── E a trava só aponta para vereda aberta ───────────────────────────────
 * Vereda em construção tem zero lições, e "concluída" nunca fica verdadeiro
 * para ela: a trava seria permanente e ninguém entenderia por quê. É a mesma
 * armadilha do "zero de zero é tudo" que já apareceu no percentual das veredas,
 * e `recomendacoes.test.ts` a cobra.
 */

export interface RecomendacaoDeVereda {
  /** O `id` interno da vereda, e não o código da tela — o código pode mudar. */
  vereda: string;
  /** Uma frase: o que ela resolve nesta trilha. Aparece na tela. */
  porque: string;
  /**
   * A trilha não começa sem esta vereda concluída.
   *
   * Só onde o requisito oficial supõe um conhecimento que a trilha não ensina.
   * Sem isto, é recomendação: aparece em destaque e não impede nada.
   */
  essencial?: boolean;
}

export const VEREDAS_RECOMENDADAS: Record<string, RecomendacaoDeVereda[]> = {
  /*
    ── Toda trilha aconselha ─────────────────────────────────────────────
    Seis trilhas abriram sem recomendação nenhuma — e duas delas, a AP043 e a
    AP044, são as trilhas de onde quatro veredas dizem ter saído. A vereda
    registrava a origem, e a trilha de origem não dizia nada dela: quem
    estava na AP043 nunca ficava sabendo que a CC-ES001 existia por causa
    daquela tela.

    O dono da plataforma pediu que toda trilha aconselhe, no mesmo cartão das
    outras. `recomendacoes.test.ts` cobra as duas coisas: trilha aberta sem
    recomendação, e vereda com origem numa trilha que essa trilha não cita.

    A ordem é a de fazer: quando duas recomendadas se exigem, a que abre a
    outra vem primeiro.
  */

  AP034: [
    {
      vereda: 'cc-es001',
      porque: 'O módulo 1 fala de download, e o 4 de vírus que se disfarça de arquivo. A '
        + 'vereda ensina a ler o nome inteiro, extensão incluída, e a achar onde o arquivo '
        + 'baixado foi parar.',
    },
    {
      vereda: 'cc-es005',
      porque: 'A trilha ensina a reconhecer o golpe; a vereda cuida da conta que o golpe quer: '
        + 'senha forte, verificação em duas etapas e o que fazer quando alguém entra nela.',
    },
  ],

  AP043: [
    {
      vereda: 'cc-es001',
      porque: 'Detalhes de arquivo, atalho e cópia de segurança aparecem aqui numa lição cada. '
        + 'A vereda nasceu desta trilha, e é onde pasta, nome e cópia viram hábito.',
    },
    {
      vereda: 'cc-es003',
      porque: 'O orçamento do acampamento usa fórmula e intervalo. A vereda também nasceu '
        + 'daqui, e vai além: função, gráfico e a planilha que não quebra quando alguém mexe.',
    },
  ],

  AP044: [
    {
      vereda: 'cc-es002',
      porque: 'O boletim do clube se formata com estilos e ganha sumário. A vereda nasceu '
        + 'desta trilha, e é onde o documento inteiro se faz assim, com legenda e revisão.',
    },
    {
      vereda: 'cc-es011',
      porque: 'A apresentação do clube usa modelo e layout; a vereda ensina a montar e a '
        + 'apresentar uma do começo ao fim.',
    },
    {
      vereda: 'cc-es007',
      porque: 'Para, Cc e Cco aparecem aqui num aviso só. A vereda também saiu daqui, e cuida '
        + 'do correio e da agenda do clube inteiros, com convite, resposta e reunião.',
    },
  ],

  AP045: [
    {
      vereda: 'cc001',
      porque: 'O módulo das sete palavras separa usuário de programador. A vereda é onde se '
        + 'passa de um para o outro, montando um programa de verdade com blocos.',
    },
    {
      vereda: 'cc-es005',
      porque: 'Catfishing é golpe de perfil falso. A vereda treina o mesmo olhar em mensagens '
        + 'de golpe e ensina a proteger a conta que o golpista quer.',
    },
    {
      vereda: 'cc-es011',
      porque: 'Ensinar Computação 1 ou 2 para um grupo pede uma apresentação que se entende. '
        + 'A vereda ensina a montar uma assim, slide por slide.',
    },
  ],

  /* As duas veredas de design nasceram como o caminho preparatório da HM079
     e da HM090 — está escrito no registro delas —, e nenhuma das duas trilhas
     dizia isso a quem estava nelas. */
  HM079: [
    {
      vereda: 'cc-dg001',
      porque: 'Os seus desenhos vão ser avaliados por profissionais, e eles olham hierarquia, '
        + 'contraste e alinhamento. A vereda ensina esses princípios e mede cada um.',
    },
    {
      vereda: 'cc-dg002',
      porque: 'É a preparação desta trilha: nó, alça e curva de Bézier no mesmo editor, em '
        + 'nove laboratórios, antes dos desenhos que a banca vai ver.',
    },
  ],

  HM090: [
    {
      vereda: 'cc-dg001',
      porque: 'Uma obra também precisa ser lida. A vereda ensina cor, contraste e hierarquia, '
        + 'que valem para o desenho, a foto e o vídeo dos seus projetos.',
    },
    {
      vereda: 'cc-dg003',
      porque: 'Tratar uma fotografia sua é um dos quatro projetos. A vereda ensina pixel, '
        + 'resolução e formato, e o que se perde a cada ajuste.',
    },
    {
      vereda: 'cc-dg002',
      porque: 'Criar um desenho vetorial é outro dos quatro projetos. A vereda ensina a curva '
        + 'de Bézier e o editor antes de a obra ser sua.',
    },
  ],

  /* ── As que já tinham ── */

  AP035: [
    {
      vereda: 'html',
      porque: 'Os requisitos 3.1 a 3.14 pedem os elementos do HTML um por um. A vereda '
        + 'percorre todos com laboratório, e quem a faz antes chega aqui só conferindo.',
      /* Não é essencial de propósito: a AP035 ensina esse HTML. Ver o cabeçalho. */
    },
    {
      vereda: 'css',
      porque: 'O requisito 2.4 fala de cores em hexadecimal, e o site do requisito 5 fica '
        + 'legível de verdade quando se sabe dar aparência a ele.',
    },
  ],

  AP041: [
    {
      vereda: 'cc001',
      porque: 'Computação 1 apresenta o computador; a vereda mostra o que se manda ele fazer. '
        + 'Uma explica a máquina, a outra a ideia de programa — e as duas juntas se sustentam.',
    },
  ],

  AP042: [
    {
      vereda: 'cc001',
      porque: 'Depois de aprender a usar os programas dos outros, montar um próprio é o '
        + 'passo que mostra que software é coisa que gente escreve.',
    },
  ],

  /* A AP049 nasceu trancada atrás da CC001, quando só se tinha o nome dela e o
     palpite era o de uma trilha que supõe programar. Os requisitos dizem
     outra coisa: ela define software, linguagem, os estudos de programação, o
     código binário e a compilação no módulo 1 e 2, e os três laboratórios —
     os diagramas de UML, a sprint em Scrum e o estudo de caso — não pedem uma
     linha de código. O dono da plataforma escolheu recomendar, como na AP052. */
  AP049: [
    {
      vereda: 'cc001',
      porque: 'A trilha fala de sequência, repetição e condição; a vereda é onde se monta '
        + 'um programa com elas, e as duas juntas se sustentam.',
    },
  ],

  /* A AP052 nasceu trancada atrás da CC001, quando só se tinha o nome dela e o
     palpite era o de uma placa a programar. Os requisitos dizem outra coisa:
     ela define lógica, sequência, decisão e repetição no módulo 1, e o
     programa do requisito 4 é escrito em Python, num laboratório que parte de
     um programa que já roda. O dono da plataforma escolheu recomendar a
     vereda de Python, e não exigi-la — trancar exigiria um curso opcional que
     a ficha oficial não pede. */
  AP052: [
    {
      vereda: 'cc002',
      porque: 'O programa para o clube é escrito em Python. A trilha ensina o necessário '
        + 'para chegar lá; a vereda é onde a linguagem se aprende inteira.',
    },
  ],

  /* A AP063 nasceu trancada atrás das duas, quando só se tinha o nome dela.
     Os requisitos dizem outra coisa: ela define HTML, tags, body e CSS e
     escreve uma página simples à mão — ensina o assunto, como a AP035, e
     trancá-la exigiria um curso opcional que repete a própria trilha. */
  AP063: [
    {
      vereda: 'html',
      porque: 'A trilha escreve uma página simples; a vereda vai da tag ao site inteiro, '
        + 'com tabela, imagem e formulário.',
    },
    {
      vereda: 'css',
      porque: 'A trilha define CSS em uma lição; a vereda é onde a página ganha cor, '
        + 'espaço e lugar na tela.',
    },
  ],

  /* A AP064 também nasceu trancada atrás das duas, e pelo mesmo motivo da
     AP063: só se tinha o nome. Os requisitos chegaram e a trilha ensina o que
     usa — o menu, o center e o footer, a validação em JavaScript, o servidor
     com banco —, e a AP063, que é o pré-requisito dela, já escreveu a página
     à mão. As veredas vão mais fundo em cada um, e ficam recomendadas. */
  AP064: [
    {
      vereda: 'css',
      porque: 'A trilha centraliza e dá cor à página; a vereda é onde ela ganha layout e '
        + 'se ajeita na tela pequena.',
    },
    {
      vereda: 'cc-fe004',
      porque: 'O requisito 4 confere um e-mail em JavaScript; a vereda é onde a página '
        + 'inteira passa a responder ao que se faz nela.',
    },
    {
      vereda: 'cc-be001',
      porque: 'O site do requisito 6 tem servidor e banco; a vereda constrói uma API '
        + 'inteira, com rotas, validação e testes.',
    },
  ],
};
