import type { Specialty } from '../types';

/*
 * As trilhas anunciadas, ainda sem lições.
 *
 * O clube precisa ver o percurso inteiro desde já — uma trilha que aparece
 * pronta no dia em que fica pronta não deixa ninguém se planejar. Enquanto
 * `emConstrucao` for verdadeiro elas aparecem acinzentadas no painel, sem link
 * e sem permitir início.
 *
 * Eram quatro, todas de Computação. A AP042 saiu daqui quando os requisitos
 * dela foram publicados e a trilha ganhou conteúdo — que é exatamente o
 * percurso previsto abaixo, e a AP043 saiu pelo mesmo caminho. Depois entraram
 * outras quatro, de duas famílias novas, cujo emblema e cujo fundo de
 * certificado já estão no repositório. E depois HM079 e HM090, que inverteram
 * essa ordem: os requisitos chegaram primeiro e a arte vem depois — ver
 * "A arte é condição para abrir, e não para anunciar", no CLAUDE.md.
 *
 * Ficam neste arquivo, e não cada uma no seu, porque não há o que separar: são
 * declarações de existência. Quando os requisitos de uma chegarem, ela ganha o
 * próprio arquivo e sai daqui.
 *
 * A descrição diz o que se sabe e nada além. Inventar ementa para requisito que
 * ainda não foi publicado é prometer ao clube um conteúdo que pode não ser esse.
 *
 * Os requisitos das seis chegaram juntos a `public/curriculum files/`, em 2 de
 * novembro de 2026, e a descrição continuou dizendo que eles "serão
 * publicados quando a trilha abrir" por semanas: o cartão anunciava uma
 * espera que já tinha acabado. Ela diz agora o que é verdade — os requisitos
 * saíram, as lições não —, sem prometer data, e cada trilha sai daqui quando
 * ganhar as dela.
 *
 * ── O nível também é o que se sabe ───────────────────────────────────────
 * `level` é campo obrigatório e não dá para deixar em branco, então ele sai do
 * que o próprio nome da especialidade já diz: "Avançado" é avançado, e a
 * básica de um par é a básica. Onde o nome não diz nada, fica o meio. Isso é
 * ordenação de vitrine, e não identidade — quem identifica é `code` —, e por
 * isso um nível provisório aqui não estraga nada além da ordem em que os
 * cartões saem, que se corrige junto com os requisitos.
 */

function anunciada(
  code: string,
  name: string,
  level: Specialty['level'],
  familia: string,
  description: string,
  preRequisito?: string,
): Specialty {
  return {
    code, name, level, familia, description,
    ...(preRequisito ? { preRequisito } : {}),
    emConstrucao: true,
    requirements: [],
    modules: [],
  };
}

/*
  Programação: escrever o programa, e não só usar o computador.

  Duas especialidades separadas do resto porque o assunto é outro — a família
  Computação trata da máquina e do que se faz nela; aqui se escreve o que a
  máquina executa. É também para onde as veredas de Back-end e Sistemas
  apontam quando ganharem conteúdo.
*/
export const ap049 = anunciada('AP049', 'Desenvolvimento de Software', 'avancado', 'Programação',
  'Levar um sistema do problema ao programa que funciona. Os requisitos oficiais já saíram; as lições ainda não.');

export const ap052 = anunciada('AP052', 'Informática Programável', 'intermediario', 'Programação',
  'Fazer o computador executar o que se escreveu. Os requisitos oficiais já saíram; as lições ainda não.');

/*
  Web Design: o par básico e avançado, como Internet e Internet Avançado.

  A AP064 traz o pré-requisito escrito no próprio nome, e por isso ele fica
  registrado desde já: é `preRequisitoCumprido` que segura a trilha, e não um
  requisito dentro dela pedindo prova do que a plataforma já sabe. Registrado
  agora, o cartão avançado já nasce com o cadeado certo em vez de ganhá-lo no
  dia em que o conteúdo chegar.
*/
export const ap063 = anunciada('AP063', 'Web Designer', 'intermediario', 'Web Design',
  'Desenhar e construir páginas para a web. Os requisitos oficiais já saíram; as lições ainda não.');

export const ap064 = anunciada('AP064', 'Web Designer, Avançado', 'avancado', 'Web Design',
  'A continuação da Web Designer, no nível avançado. Os requisitos oficiais já saíram; as lições ainda não.',
  'AP063');

/*
  Artes e Habilidades Manuais: a primeira família que não é de computação.

  Na tela o grupo se chama Fina Arte — ver `nomeDoGrupo`, em `curriculum/index.ts`.
  A família continua com o nome da área oficial porque é ela que dá o código do
  Mestrado (`mestrado_artes_e_habilidades_manuais`), já semeado no banco.

  HM079 e HM090 são especialidades do clube, com ficha oficial própria, e o
  assunto delas é desenho e arte feitos no computador — não a máquina, e não o
  programa que se escreve. Entram aqui porque o desbravador as cumpre com as
  mesmas ferramentas que esta plataforma ensina, e porque a família de veredas
  de Design existe justamente para preparar quem vai enfrentá-las: quem
  percorre CC-DG001 e CC-DG002 chega na ficha da HM079 sabendo o que é nó,
  alça e curva de Bézier.

  O nível é o do meio nas duas. Nenhuma traz "Avançado" no nome, não formam par
  entre si, e a ficha oficial não gradua — então é ordenação de vitrine, e nada
  mais, como diz a regra escrita no topo deste arquivo.
*/
export const hm079 = anunciada('HM079', 'Desenho Vetorial', 'intermediario', 'Artes e Habilidades Manuais',
  'Desenho que se amplia sem perder qualidade, feito em programa vetorial. Os requisitos oficiais já saíram; as lições ainda não.');

export const hm090 = anunciada('HM090', 'Arte Digital', 'intermediario', 'Artes e Habilidades Manuais',
  'As formas da arte feita por computador, e dois projetos de autoria própria. Os requisitos oficiais já saíram; as lições ainda não.');

export const anunciadas = [ap049, ap052, ap063, ap064, hm079, hm090];
