import { nomeCompleto, type LabType, type Specialty } from '../types';
import {
  codigoDaInsigniaDaVereda, codigoDaInsigniaDoLaboratorioDeVereda, VEREDAS, licoesDaVereda,
  veredasAbertas, type Vereda,
} from '../curriculum/veredas';
import { getAllSpecialties } from '../curriculum';
import { TODOS_OS_DEGRAUS, alcancou } from './escadasDeInsignia';
import { CURIOSIDADES, ICONE_DO_TEMA } from './catalogoDeCuriosidades';
import { mestrados, mestradosConquistados } from './mestrados';
import { NIVEIS_DA_INSIGNIA, type NivelDaInsignia } from './nivelDaInsignia';

/*
 * O catálogo de insígnias, e o que cada uma exige.
 *
 * Eram seis, e a trilha inteira podia ser percorrida sem que quase nada
 * acontecesse — o que é o oposto do que uma insígnia serve para fazer.
 *
 * Aqui elas são dado, não código espalhado: cada uma diz o próprio critério
 * sobre um resumo do que a pessoa fez. O motor (gamification.ts) monta esse
 * resumo uma vez e passa por todas; nada aqui toca o banco, e por isso tudo
 * pode ser testado sem servidor.
 *
 * ── Nada de gravação nova ────────────────────────────────────────────────
 * Todo critério sai do que a plataforma já guarda: progresso por requisito,
 * tentativas de lição, eventos de atividade, matrícula e certificados. Uma
 * insígnia que precisasse de um campo novo obrigaria a inventar histórico para
 * quem já usa o aplicativo, ou a deixá-lo para trás.
 *
 * ── Insígnia não se perde ────────────────────────────────────────────────
 * Os critérios só olham para marcas acumuladas — quantas lições, qual a maior
 * sequência —, nunca para o estado do momento. Uma insígnia que sumisse porque
 * a sequência foi quebrada puniria quem voltou depois de faltar, que é
 * exatamente quem mais precisa de um motivo para continuar.
 */

/** Tudo o que se sabe sobre o percurso de alguém, já contado. */
export interface ResumoDoDesbravador {
  /** Requisitos com status `completed`. */
  requisitos: number;
  /** Lições distintas com tentativa aprovada. */
  licoes: number;
  /** Lições em que acertou tudo. */
  licoesPerfeitas: number;
  /** Módulos com todos os requisitos cumpridos. */
  modulos: number;
  /** Trilhas com todos os requisitos cumpridos, pelo código. */
  trilhas: string[];
  /** Laboratórios distintos concluídos. */
  laboratorios: Set<LabType>;
  /** Avaliações finais concluídas, e quantas com nota cheia. */
  provas: number;
  provasPerfeitas: number;
  /** A maior sequência de dias já alcançada. */
  melhorSequencia: number;
  /** Dias distintos em que houve alguma atividade. */
  diasAtivos: number;
  /** As horas do dia (0–23) em que houve atividade. */
  horas: Set<number>;
  /** Os dias da semana (0 = domingo) em que houve atividade. */
  diasDaSemana: Set<number>;
  /**
   * As curiosidades alcançadas, cada uma com o instante em que foi alcançada
   * (`null` quando não há data que se possa afirmar) — ver `curiosidades.ts`.
   */
  curiosidades: Map<string, string | null>;
  /** XP somado em todas as matrículas. */
  xp: number;
  /** Certificados ativos, pelo código da trilha. */
  certificados: string[];
  /** Veredas percorridas até o fim — teoria lida e laboratório vencido. */
  veredas: string[];
  /**
   * Os laboratórios de vereda vencidos, já pelo código da insígnia de cada um.
   *
   * Não é `laboratorios`: aquele conta `LabType`, que é a mecânica de uma lição
   * de trilha, e alimenta a escada de Laboratórios. O de vereda não tem
   * `LabType` — é uma lição dentro de uma vereda —, e a insígnia dele é de
   * identidade, uma por laboratório, e não degrau de escada nenhuma.
   */
  laboratoriosDeVereda: string[];
}

export type Tier = NivelDaInsignia;

export interface Insignia {
  code: string;
  nome: string;
  descricao: string;
  icone: string;
  tier: Tier;
  /** A família a que ela pertence, ou nada se ela não pertence a escada nenhuma. */
  familia?: string;
  /*
    Fora da escala das sete classes.

    As curiosidades e os Mestrados: não têm ordem interna que justifique
    classe. A tela as desenha em círculo
    off-white, que é a forma que nenhuma classe usa — é assim que se lê que
    elas são de outra natureza. O `tier` delas existe só porque a coluna é
    NOT NULL, e nada o desenha.
  */
  semClasse?: boolean;
  /** Cumpriu? Recebe o resumo já pronto. */
  conquistou: (r: ResumoDoDesbravador) => boolean;
}

/*
  Um laboratório é uma tarefa inteira, com tela própria e retorno próprio — a
  parte da trilha em que se faz alguma coisa, em vez de responder sobre ela.
  Cada um vale a sua marca.
*/
const LABORATORIOS: [LabType, string, string][] = [
  ['web_lab', 'Navegação com cuidado', 'Concluiu o laboratório de navegar e pesquisar.'],
  ['mail_lab', 'Correio em ordem', 'Concluiu o laboratório de e-mail e golpes.'],
  ['threat_lab', 'Caça-ameaças', 'Concluiu o laboratório de ameaças e proteção.'],
  ['pact_builder', 'Compromisso assinado', 'Escreveu o próprio compromisso de uso da internet.'],
  ['filipenses', 'Filtro de Filipenses', 'Concluiu o estudo de Filipenses 4:8.'],
  ['redacao_guiada', 'Relatório construído', 'Montou um relatório pesquisando etapa por etapa.'],
  ['redacao_historia_dos_computadores', 'História dos computadores', 'Escreveu sobre a história dos computadores, pesquisando etapa por etapa.'],
  ['redacao_evolucao_da_computacao', 'Evolução contada', 'Montou o relatório sobre a evolução da computação, etapa por etapa.'],
  ['sites_educativos', 'Cinco sites visitados', 'Visitou cinco sites educativos e anotou o que encontrou em cada um.'],
  ['code_lab', 'Página escrita à mão', 'Concluiu o laboratório de HTML.'],
  ['table_challenge', 'Dados em linhas e colunas', 'Montou uma página com tabela.'],
  ['image_compress', 'Imagens leves', 'Espremeu uma foto até caber em 15 KB sem deixar de ser vista.'],
  ['image_create', 'Estúdio do clube', 'Desenhou o logo, os botões e o header do site.'],
  ['site_lab', 'Site de quatro páginas', 'Montou um site completo e navegável.'],
  ['ai_lab', 'Pedido bem feito', 'Concluiu o laboratório de produção com IA.'],
  ['computer_care', 'Máquina cuidada', 'Concluiu o laboratório de cuidados com o computador.'],
  ['file_manager', 'Pastas em ordem', 'Concluiu o laboratório de pastas e arquivos.'],
  ['formatacao_texto', 'Documento apresentável', 'Formatou um documento inteiro, da folha às listas.'],
  ['operacoes_arquivo', 'Tarefas do dia', 'Compactou, exportou em pdf, instalou e imprimiu.'],
  ['insercao_texto', 'Documento montado', 'Inseriu tabela, imagem, cabeçalho e numeração num documento.'],
  ['planilha', 'Planilha que calcula', 'Montou uma planilha com alinhamento, mesclagem e fórmulas.'],
  ['area_de_trabalho', 'Dono da máquina', 'Consultou, ajustou e capturou o que o sistema mostra.'],
  ['estilos_texto', 'Documento que se monta sozinho', 'Aplicou estilos e deixou o sumário se montar a partir deles.'],
  ['planilha_avancada', 'Planilha que responde', 'Filtrou, congelou o cabeçalho e desenhou o gráfico certo.'],
  ['banco_de_dados', 'Agenda com estrutura', 'Montou um banco de dados com vinte e cinco fichas.'],
  ['apresentacao', 'Apresentação pronta', 'Montou uma apresentação com modelo, mídia e PDF.'],
  ['correio_completo', 'Correio do clube', 'Escreveu, anexou, arquivou, respondeu e encaminhou.'],
  ['configuracoes_sistema', 'Máquina ajustada', 'Limpou o disco, escolheu os programas padrão e criou um usuário.'],
  ['diagrama_binario', 'Caminho dos bits', 'Montou o diagrama do teclado à tela, com o código binário nas setas.'],
  ['pesquisa_web', 'Fonte conferida', 'Pesquisou em sites especializados e fez fichas com a fonte presa.'],
  ['relatorio_de_pesquisa', 'Relatório com referências', 'Escreveu um relatório a partir das próprias fichas de pesquisa.'],
  ['apresentacao_de_ferramentas', 'Ferramentas apresentadas', 'Apresentou para que servem o Visual Studio Code e o Figma, um slide para cada um.'],
  ['pagina_no_bloco_de_notas', 'Página no Bloco de Notas', 'Escreveu uma página no Bloco de Notas, salvou como .html e a abriu no navegador.'],
  ['pagina_com_validacao', 'Formulário que confere', 'Escreveu uma página com menu, center e footer, e um formulário que confere o e-mail e avisa no fim.'],
  ['construtor_de_site', 'Página sem código', 'Montou a mesma página num construtor visual, exportou e a abriu no navegador.'],
  ['site_dinamico', 'Site que guarda', 'Fez o site do clube com servidor, cadastro com a senha protegida e formulário de contato.'],
  ['projeto_do_site', 'Projeto no papel', 'Escreveu o projeto do site do clube, da capa à conclusão, com o mapa, o domínio e o cronograma.'],
  ['pesquisa_das_linguagens', 'Linguagens pesquisadas', 'Pesquisou a história das linguagens de programação e fez fichas com a fonte presa.'],
  ['relatorio_das_linguagens', 'História das linguagens', 'Escreveu o relatório da história das linguagens a partir das próprias fichas.'],
  ['programa_para_o_clube', 'Programa do clube', 'Programou o placar da gincana: soma as provas, aguenta o dado errado e diz quem ganhou.'],
  ['uml_do_clube', 'Sistema modelado', 'Desenhou em UML o empréstimo do almoxarifado: quem usa o sistema e o que ele guarda.'],
  ['sprint_do_clube', 'Sprint conduzida', 'Conduziu uma sprint em Scrum, da planning à retrospectiva, com o pronto que é pronto.'],
  ['estudo_de_caso_agil', 'Estudo de caso', 'Escreveu o estudo de caso da sprint: o contexto, a técnica, como foi, o resultado e o que se aprendeu.'],
  ['ferramentas_do_programa', 'Programa na mão', 'Mostrou vinte ferramentas e cinco atalhos do editor vetorial, e disse por que escolheu o programa.'],
  ['emblema_d1', 'Emblema D1 construído', 'Construiu o emblema D1 sobre guias e régua: o eixo, as alturas e as peças simétricas.'],
  ['desenho_a_mao_livre', 'Traço livre', 'Desenhou à mão livre com o lápis, alisou o traço e o mudou como vetor.'],
  ['animal_em_detalhe', 'Animal em detalhe', 'Deu ao animal olho com brilho, volume com sombra e luz, e partes que se repetem.'],
  ['cartaz_do_evento', 'Cartaz do evento', 'Fez o cartaz de um evento do clube que se lê de longe: o título, quando e onde, contraste e margem.'],
  ['rosto_vetorizado', 'Rosto vetorizado', 'Vetorizou a foto de um rosto com poucas cores e acertou um contorno à mão.'],
  ['emblema_do_clube', 'Emblema do clube', 'Desenhou o emblema do clube com o nome em curvas, pronto para o crachá e para a bandeira.'],
  ['banca_de_profissionais', 'Banca de profissionais', 'Levou três desenhos à banca, consertou os problemas e decidiu as sugestões, sabendo por quê.'],
  ['pesquisa_da_arte_digital', 'Arte digital pesquisada', 'Pesquisou a história da arte digital e fez fichas com a fonte presa.'],
  ['relatorio_da_arte_digital', 'História da arte digital', 'Escreveu o relatório da história da arte digital a partir das próprias fichas.'],
  ['obras_de_arte_digital', 'Cinco obras apresentadas', 'Apresentou cinco obras de arte digital com o autor, o ano, o tipo e a fonte oficial de cada uma.'],
  ['projeto_desenho_vetorial', 'Desenho de sua autoria', 'Fez um desenho vetorial todo seu, com uma curva feita à caneta, cores escolhidas e a assinatura.'],
  ['projeto_fotografia_digital', 'Foto tratada', 'Enquadrou e tratou uma foto que tirou, exportou sem apagar a original e contou o que fez.'],
  ['projeto_video_digital', 'Vídeo montado', 'Montou um vídeo seu com cenas aparadas, uma transição, o título e os créditos, e o exportou.'],
  ['projeto_animacao_digital', 'Animação quadro a quadro', 'Desenhou uma animação quadro a quadro com a casca de cebola e a exportou em GIF.'],
];

/*
  Estas ficam **acima** de `INSIGNIAS`, e não por estilo.

  O array logo abaixo é um literal avaliado quando o módulo carrega, e ele
  chama `classeDoLaboratorio` para cada laboratório. Se as tabelas morassem
  depois dele, a chamada cairia na zona morta do `const` e o módulo inteiro
  estouraria com "Cannot access before initialization" — em toda tela que
  mostra insígnia, e só em produção, porque em teste unitário o módulo às
  vezes carrega por outro caminho. É a irmã do ciclo de ESM que tirou o
  `LIMIAR_DOMINIO` de `progress.ts`: ordem de inicialização não avisa, quebra.
*/
/*
  A classe de um percurso, e de quem o marca.

  Um sistema de sete classes que desse a mesma a toda trilha diria "você
  concluiu uma especialidade" e calaria sobre qual — e a AP035 avançada custa
  muito mais que a AP034 básica. Com três níveis isso nunca coube; com sete,
  cabe, e é o que faz a estante dizer o que a pessoa fez **e** quão difícil
  era.
*/
const CLASSE_DA_TRILHA: Record<Specialty['level'], NivelDaInsignia> = {
  basico: 'pesquisador',
  intermediario: 'excursionista',
  avancado: 'lider',
};

/* O laboratório fica um patamar abaixo da trilha dele, pelo mesmo motivo. */
const CLASSE_DO_LABORATORIO: Record<Specialty['level'], NivelDaInsignia> = {
  basico: 'companheiro',
  intermediario: 'pesquisador',
  avancado: 'pioneiro',
};

/** A classe da insígnia de uma trilha concluída. */
export function classeDaTrilha(codigo: string): NivelDaInsignia {
  const trilha = getAllSpecialties().find(e => e.code === codigo);
  /* Sem trilha, a classe que reivindica menos: uma insígnia de percurso que o
     currículo não conhece não deveria se anunciar como a mais alta. */
  return trilha ? CLASSE_DA_TRILHA[trilha.level] : 'amigo';
}

/** A classe dos laboratórios de uma trilha deste nível — o da trilha anunciada, antes de o tipo existir. */
export const classeDosLaboratoriosDoNivel = (nivel: Specialty['level']): NivelDaInsignia => CLASSE_DO_LABORATORIO[nivel];

/** A classe da insígnia de um laboratório, pela trilha em que ele aparece. */
export function classeDoLaboratorio(lab: LabType): NivelDaInsignia {
  for (const e of getAllSpecialties())
    for (const m of e.modules)
      for (const l of m.lessons)
        if (l.labType === lab) return CLASSE_DO_LABORATORIO[e.level];
  return 'amigo';
}

/*
  A vereda não tem nível — tem tamanho, e grava `'basico'` justamente para não
  reivindicar grau nenhum. Então a classe dela sai de quantas lições ela tem,
  que é a única medida honesta de quanto ela custa.

  Uma vereda que ganhe lição sobe de classe para quem ainda não a concluiu;
  quem já concluiu fica com a que recebeu, porque insígnia não se perde.
*/
const TAMANHO_DA_VEREDA: [number, NivelDaInsignia][] = [
  [2, 'amigo'], [5, 'companheiro'], [9, 'pesquisador'],
  [13, 'pioneiro'], [18, 'excursionista'], [25, 'guia'],
];

/** A classe da insígnia de uma vereda percorrida até o fim. */
export function classeDaVereda(id: string): NivelDaInsignia {
  const vereda = VEREDAS.find(v => v.id === id);
  if (!vereda) return 'amigo';
  return classeDoTamanhoDaVereda(licoesDaVereda(vereda).length);
}

/**
 * A classe de uma vereda com tantas lições. A Faixa a pede para a vereda
 * anunciada, que ainda não tem lição: o tamanho dela é o previsto, um módulo
 * de teoria e um de laboratório por laboratório anunciado.
 */
export function classeDoTamanhoDaVereda(licoes: number): NivelDaInsignia {
  return TAMANHO_DA_VEREDA.find(([teto]) => licoes <= teto)?.[1] ?? 'lider';
}

/*
  O laboratório de vereda fica um patamar abaixo da vereda dele, pela razão
  que já põe o de trilha abaixo da trilha: um laboratório é uma lição dentro
  do percurso, e não pode valer o mesmo que fechá-lo. Amigo é o chão — não há
  patamar abaixo do primeiro.
*/
/** A classe da insígnia de um laboratório de vereda. */
export function classeDoLaboratorioDeVereda(veredaId: string): NivelDaInsignia {
  const daVereda = NIVEIS_DA_INSIGNIA.indexOf(classeDaVereda(veredaId));
  return NIVEIS_DA_INSIGNIA[Math.max(0, daVereda - 1)];
}

/** Uma insígnia de laboratório de vereda, como o catálogo e a estante a veem. */
export interface InsigniaDeLaboratorioDeVereda {
  code: string;
  nome: string;
  descricao: string;
  icone: 'lab';
  classe: NivelDaInsignia;
  veredaId: string;
  licaoId: string;
}

/**
 * As insígnias dos laboratórios de vereda, na ordem em que se percorre.
 *
 * Ficam fora de `INSIGNIAS` pela mesma razão das de trilha e de vereda: nascem
 * do currículo, e o laboratório novo entra sozinho. O que continua sendo à mão
 * é a linha na tabela, e `estante.test.ts` cobra os dois sentidos — linha
 * semeada sem lugar na estante, e lugar na estante sem linha semeada.
 *
 * Só as veredas abertas: semear prêmio por laboratório que ninguém pode abrir é
 * prometer por nada, a regra que já vale para a insígnia da vereda inteira.
 */
export function insigniasDosLaboratoriosDeVereda(
  registro: Vereda[] = veredasAbertas(),
): InsigniaDeLaboratorioDeVereda[] {
  return registro.flatMap(v => licoesDaVereda(v)
    .filter(l => l.tipo !== 'teoria')
    .map(l => ({
      code: codigoDaInsigniaDoLaboratorioDeVereda(v.id, l.id),
      nome: l.titulo,
      descricao: `Concluiu o laboratório “${l.titulo}” da vereda ${nomeCompleto(v)}.`,
      icone: 'lab' as const,
      classe: classeDoLaboratorioDeVereda(v.id),
      veredaId: v.id,
      licaoId: l.id,
    })));
}

export const INSIGNIAS: Insignia[] = [
  /*
    As treze escadas, achatadas: cada degrau é uma insígnia, e a classe dela é
    a posição na escada. Eram trinta e nove marcas escritas uma a uma, com o
    `tier` decidido a olho — e o `tier` daqui nunca era lido, porque a tela lê
    o do banco: as duas fontes divergiram em silêncio por meses. Agora existe
    uma só, e `insignias.test.ts` confere o banco contra ela.
  */
  ...TODOS_OS_DEGRAUS.map(({ escada, ...d }): Insignia => ({
    code: d.code, nome: d.nome, descricao: d.descricao, icone: escada.icone,
    tier: d.classe, familia: escada.familia,
    conquistou: r => alcancou(escada, d, r),
  })),

  /*
    ── Fora das escadas: as curiosidades ─────────────────────────────────
    Medem **como** e **quando** se estuda, e não quanto. Não são acúmulo e
    não formam escada: dar a elas uma das sete classes fingiria uma ordem que
    não existe. O catálogo mora em `catalogoDeCuriosidades.ts` e as regras em
    `curiosidades.ts`; aqui só se pergunta se o resumo já a traz — o resumo é
    quem lê os eventos e sabe a data em que cada uma foi alcançada.
  */
  ...CURIOSIDADES.map((c): Insignia => ({
    code: c.code, nome: c.nome, descricao: c.descricao, icone: ICONE_DO_TEMA[c.tema],
    tier: 'companheiro', semClasse: true,
    conquistou: r => r.curiosidades.has(c.code),
  })),

  /*
    ── Os Mestrados ───────────────────────────────────────────────────────
    Também sem classe: um Mestrado fecha um conjunto, e não é degrau de nada.
    O da plataforma e o oficial saem de `mestrados.ts`.
  */
  ...mestrados().map((m): Insignia => ({
    code: m.code, nome: m.nome, descricao: m.descricao, icone: 'award',
    tier: 'companheiro', semClasse: true,
    conquistou: r => mestradosConquistados(r.trilhas, r.veredas).includes(m.code),
  })),

  /*
    ── Uma por laboratório ────────────────────────────────────────────────
    Não são acúmulo tampouco: cada uma diz que **aquele** laboratório foi
    vencido. A classe vem da dificuldade do que ela marca — o nível da trilha
    a que o laboratório pertence, um patamar abaixo da trilha inteira, porque
    um laboratório é uma lição dentro dela e não pode valer o mesmo que
    fechá-la.
  */
  ...LABORATORIOS.map(([lab, nome, descricao]): Insignia => ({
    code: `lab_${lab}`, nome, descricao, icone: 'lab',
    tier: classeDoLaboratorio(lab),
    conquistou: r => r.laboratorios.has(lab),
  })),
];



/**
 * As insígnias por trilha concluída.
 *
 * Ficam fora da lista fixa porque nascem do currículo: o código sai do código da
 * trilha, e a próxima especialidade entra sozinha. O que ainda é feito à mão é
 * semear a linha na tabela — insígnia que não existe lá é ignorada sem erro.
 */
export function codigoDaInsigniaDaTrilha(codigoDaTrilha: string): string {
  return `${codigoDaTrilha.toLowerCase()}_complete`;
}

/** Os códigos conquistados, dado o resumo. */
export function insigniasConquistadas(r: ResumoDoDesbravador): string[] {
  const codigos = INSIGNIAS.filter(i => i.conquistou(r)).map(i => i.code);
  /* Só as das veredas abertas. A conta de lições soma também o que foi vencido
     numa vereda em construção, e é o certo para as escadas; aqui seria
     conceder uma insígnia que a estante não tem onde pôr. */
  const abertas = new Set(insigniasDosLaboratoriosDeVereda().map(i => i.code));
  return [
    ...codigos,
    ...r.trilhas.map(codigoDaInsigniaDaTrilha),
    ...r.veredas.map(codigoDaInsigniaDaVereda),
    ...r.laboratoriosDeVereda.filter(c => abertas.has(c)),
  ];
}

/**
 * Os códigos que a tela desenha sem classe, em círculo.
 *
 * Sai do próprio catálogo em vez de ser uma segunda lista: duas cópias
 * divergem no primeiro ajuste, e uma insígnia que saísse daqui e ficasse lá
 * viraria triângulo azul sem nada reprovar.
 */
export const SEM_CLASSE: ReadonlySet<string> = new Set(
  INSIGNIAS.filter(i => i.semClasse).map(i => i.code),
);
