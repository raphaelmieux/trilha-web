import type { LabType } from '../types';

/*
  O motor de um laboratório: a tela que o monta.

  O tipo de laboratório é a identidade dele — é por ele que a insígnia se
  chama `lab_<tipo>`, e é por ser de uma trilha só que o pin dele orbita um
  patch só na Faixa. O motor é outra coisa: a redação guiada monta o relatório
  da AP034, o da AP041 e o da AP045. Era o mesmo tipo nas três lições, e por
  isso três trilhas venciam o laboratório e só uma insígnia existia para elas.

  Os sites da AP044 ficam no motor do navegador da AP034 por outra razão: as
  duas telas são diferentes — redes diferentes no mesmo navegador —, mas
  gravam o mesmo evento, `web_lab_completed`. É o motor que deixa o evento
  gravado sem a lição achar o tipo pela trilha, em `atividade.ts`.

  Separar as duas ideias deixa cada trilha com o seu tipo sem copiar tela
  nenhuma. Tipo sem entrada aqui é motor de si mesmo, que é o caso de quase
  todos.
*/
const MOTOR: Partial<Record<LabType, LabType>> = {
  redacao_historia_dos_computadores: 'redacao_guiada',
  redacao_evolucao_da_computacao: 'redacao_guiada',
  sites_educativos: 'web_lab',
  /* As duas da AP063 também são telas próprias que gravam o evento de outra
     trilha: a apresentação o da AP044, a página o do site da AP035. */
  apresentacao_de_ferramentas: 'apresentacao',
  pagina_no_bloco_de_notas: 'site_lab',
  /* A página com validação da AP064 também grava o evento do site da AP035. */
  pagina_com_validacao: 'site_lab',
  construtor_de_site: 'site_lab',
  site_dinamico: 'site_lab',
  projeto_do_site: 'site_lab',
  /* A pesquisa e o relatório da AP052 são as telas da AP045 com outro
     assunto, e gravam os mesmos eventos. O programa da AP052 é tela própria:
     o Python das veredas, que nenhuma trilha usava. */
  pesquisa_das_linguagens: 'pesquisa_web',
  relatorio_das_linguagens: 'relatorio_de_pesquisa',
  /* Os diagramas de UML da AP049 são tela própria, e gravam o evento do
     diagrama da AP045, que já conta na ofensiva e no XP. */
  uml_do_clube: 'diagrama_binario',
  /* Os laboratórios da HM079 são telas próprias, e gravam o evento do
     laboratório de desenhar imagens da AP035, que já conta na ofensiva e no
     XP. */
  ferramentas_do_programa: 'image_create',
  emblema_d1: 'image_create',
  desenho_a_mao_livre: 'image_create',
  animal_em_detalhe: 'image_create',
  cartaz_do_evento: 'image_create',
  rosto_vetorizado: 'image_create',
  banca_de_profissionais: 'image_create',
  emblema_do_clube: 'image_create',
  /* A pesquisa e o relatório da HM090 são as telas da AP045 com outro
     assunto, como os da AP052. */
  pesquisa_da_arte_digital: 'pesquisa_web',
  relatorio_da_arte_digital: 'relatorio_de_pesquisa',
  /* O projeto de desenho vetorial da HM090 abre a tela dos desenhos da HM079,
     e grava o mesmo evento. */
  projeto_desenho_vetorial: 'image_create',
  /* O de fotografia é tela própria, o editor de foto da CC-DG003 com a foto
     da pessoa, e grava o mesmo evento dos desenhos. */
  projeto_fotografia_digital: 'image_create',
  /* O de vídeo também: o editor de vídeo é o quinto programa da suíte. */
  projeto_video_digital: 'image_create',
  /* O de animação também: o animador é o quarto programa da suíte de criação. */
  projeto_animacao_digital: 'image_create',
};

export function motorDoLaboratorio(tipo: LabType): LabType {
  return MOTOR[tipo] ?? tipo;
}
