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
  /* ── As que já têm conteúdo ── */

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
