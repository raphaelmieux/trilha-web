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
  /**
   * Uma frase: o que ela resolve nesta trilha.
   *
   * Só a essencial precisa dela, porque só a tela da trilha trancada a mostra:
   * quem está do lado de fora precisa saber por que aquela vereda vem antes. A
   * recomendação comum aparece como emblema, sem texto — ver abaixo.
   */
  porque?: string;
  /**
   * A trilha não começa sem esta vereda concluída.
   *
   * Só onde o requisito oficial supõe um conhecimento que a trilha não ensina.
   * Sem isto, é recomendação: aparece em destaque e não impede nada.
   */
  essencial?: boolean;
}

/* Recomendação comum: só o id. A frase é da essencial. */
const r = (...ids: string[]): RecomendacaoDeVereda[] => ids.map(vereda => ({ vereda }));

/*
  ── Todas as que ajudam, e não as duas mais fáceis ────────────────────────
  A tabela listava duas ou três por trilha, cada uma com uma frase de porquê,
  e as escolhidas tendiam a ser as primeiras de cada grupo — as que se fazem
  sem pré-requisito. A AP064 publica um site com domínio e servidor e não
  apontava a vereda de implantação; a AP049 fala de software do problema à
  entrega e apontava só a de blocos. O dono da plataforma pediu todas as que
  ajudam na especialidade, e no lugar do cartão com nome e explicação um
  quadro só com os emblemas: a vereda se reconhece pela arte, e o nome está
  no título do emblema para quem passa o mouse ou ouve a tela.

  "Ajuda" quer dizer que um módulo da trilha toca no assunto da vereda — o
  título do módulo está ao lado de cada escolha. Vereda funda continua
  entrando quando o assunto é aquele: ela aparece trancada, com o cadeado no
  aro, e o caminho até ela é o das veredas que ela pede.

  A ordem é a de fazer: quando duas recomendadas se exigem, a que abre a
  outra vem primeiro. `recomendacoes.test.ts` cobra.
*/
export const VEREDAS_RECOMENDADAS: Record<string, RecomendacaoDeVereda[]> = {
  /* Download e o arquivo disfarçado (módulos 1 e 4), a conta que o golpe
     quer, as ferramentas do dia a dia na nuvem, o e-mail (módulo 7) e a
     página que a busca encontra. */
  AP034: r('cc-es001', 'cc-es005', 'cc-es006', 'cc-es007', 'html'),

  /* A página escrita à mão e a tabela (módulos 2 e 3), a aparência dela, a
     imagem que carrega rápido (módulo 4) e o site de verdade, que responde.
     A HTML saiu desta trilha, e não trava: a AP035 ensina esse HTML. */
  AP035: r('html', 'css', 'cc-dg001', 'cc-dg003', 'cc-fe003'),

  /* Achar as coisas depois (módulo 5), a ideia de programa ao lado da
     máquina, e cuidar dela, que é também cuidar da conta. */
  AP041: r('cc-es001', 'cc001', 'cc-es005'),

  /* Escrever é só o começo (módulo 2) e o que se faz com o arquivo pronto
     (módulo 5): pasta, editor e PDF. E o programa que alguém escreveu. */
  AP042: r('cc-es001', 'cc-es002', 'cc-es004', 'cc001'),

  /* A cópia que salva, o documento e a planilha (módulos 2 a 4) — a CC-ES001
     e a CC-ES003 saíram daqui — e a nuvem onde a cópia fica. */
  AP043: r('cc-es001', 'cc-es002', 'cc-es003', 'cc-es006'),

  /* Do bit ao terabyte, os vírus, a agenda, o texto com estilos, a planilha
     que filtra, a apresentação e o correio — a CC-ES002 e a CC-ES007 saíram
     daqui. */
  AP044: r('cc-es001', 'cc-es002', 'cc-es003', 'cc-es005', 'cc-es007', 'cc-es011'),

  /* Usuário e programador (módulo 2), a impressora certa (módulo 3), o
     sistema que se escolhe e o perfil que engana (módulo 6), e ensinar com
     uma apresentação que se entende (módulo 7). */
  AP045: r('cc001', 'cc-es005', 'cc-es011', 'cc-dg005', 'cc-ie001'),

  /* Do problema ao software, inteiro: a lógica, a linguagem, a versão no Git,
     o programa maior, o banco e o projeto que junta tudo. */
  AP049: r('cc001', 'cc002', 'cc003', 'cc004', 'cc005', 'cc006'),

  /* O programa para o clube é em Python (módulo 6); quem traduz o programa e
     os jeitos de organizá-lo (módulos 2 e 4) se veem numa linguagem
     interpretada, numa compilada e numa orientada a objetos. */
  AP052: r('cc001', 'cc002', 'cc004', 'cc-fe003', 'cc-si001', 'cc-be003'),

  /* As três línguas de uma página (módulo 2) e a página escrita à mão, com a
     cor, a imagem e a hierarquia que o designer decide. */
  AP063: r('html', 'css', 'cc-fe003', 'cc-dg001', 'cc-dg003'),

  /* A página com HTML, CSS e JavaScript, a que muda com o cadastro, as
     imagens, a identidade do clube e o caminho do nome ao servidor. */
  AP064: r('html', 'css', 'cc-fe003', 'cc-fe004', 'cc-be001', 'cc-dg001', 'cc-dg003',
    'cc-dg004', 'cc-ie003'),

  /* As duas de design nasceram como o caminho preparatório desta trilha: os
     princípios que a banca olha, o editor vetorial, e o que vem depois do
     desenho — a marca, o cartaz impresso e o projeto inteiro. */
  HM079: r('cc-dg001', 'cc-dg002', 'cc-dg004', 'cc-dg005', 'cc-dg006'),

  /* Os projetos de autoria (módulo 6): o desenho vetorial, a foto tratada e a
     animação, que no Scratch se faz quadro a quadro. */
  HM090: r('cc-dg001', 'cc-dg002', 'cc-dg003', 'cc001'),
};
