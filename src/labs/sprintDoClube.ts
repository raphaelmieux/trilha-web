import { andamentoDaClassificacao, andamentoDoConjunto, acerto } from './andamentoDoConjunto';
import { dicasDaClassificacao, dicasDoConjunto } from './dicasDaTarefa';

/*
 * AP049 requisito 7 — uma sprint em Scrum, do backlog à retrospectiva.
 *
 * O projeto é o sistema de empréstimo do almoxarifado, o mesmo que o módulo 4
 * desenhou em UML: a equipe do clube vai construí-lo, e a primeira sprint é
 * esta. O requisito pede um estudo de caso, e um estudo de caso conta um
 * projeto que aconteceu; é aqui que ele acontece, e é deste registro que o
 * laboratório seguinte escreve.
 *
 * ── O que a pessoa decide, e o que já vem decidido ───────────────────────
 * A estimativa de cada história e a capacidade da equipe vêm escritas: no
 * Scrum quem estima é quem faz, e o desbravador aqui faz o papel de quem
 * conduz a planning com o que a equipe disse. O que ele decide é o que o
 * Scrum pede de quem planeja: a ordem do backlog pelo que a Product Owner
 * pediu, a meta, o que cabe na sprint, quem tira o obstáculo, o que conta como
 * pronto, para onde vai o que sobrou e o que muda na próxima.
 *
 * ── A sprint não termina bem, de propósito ───────────────────────────────
 * O computador do clube para no segundo dia, e a devolução funciona no último
 * mas não foi testada com o almoxarife. Uma sprint em que tudo deu certo não
 * ensinaria a parte que mais ensina — o estudo de caso não é propaganda, diz a
 * teoria —, e é por isso que o quadro só fecha com a devolução fora de Feito.
 */

export type Coluna = 'a-fazer' | 'fazendo' | 'feito';
export type Destino = 'product-backlog' | 'sprint-atual' | 'apagar';

export interface Historia {
  id: string;
  texto: string;
  /** O rótulo curto, para o cartão do quadro. */
  curto: string;
  pontos: number;
  /** O que a Product Owner disse dela. */
  valor: 'alta' | 'media' | 'baixa';
  dependeDe: string[];
}

export const HISTORIAS: Historia[] = [
  { id: 'cadastrar', curto: 'Cadastrar os materiais', pontos: 3, valor: 'alta', dependeDe: [],
    texto: 'Como almoxarife, quero cadastrar os materiais do clube, para o sistema saber o que existe.' },
  { id: 'emprestar', curto: 'Registrar o empréstimo', pontos: 5, valor: 'alta', dependeDe: ['cadastrar'],
    texto: 'Como almoxarife, quero registrar o empréstimo, para saber com quem está cada material.' },
  { id: 'devolver', curto: 'Registrar a devolução', pontos: 3, valor: 'alta', dependeDe: ['emprestar'],
    texto: 'Como almoxarife, quero registrar a devolução, para o material voltar a ficar disponível.' },
  { id: 'atrasados', curto: 'Ver os atrasados', pontos: 5, valor: 'media', dependeDe: ['emprestar'],
    texto: 'Como diretor, quero ver os empréstimos atrasados, para cobrar quem não devolveu.' },
  { id: 'consultar', curto: 'Consultar o disponível', pontos: 3, valor: 'media', dependeDe: ['cadastrar'],
    texto: 'Como desbravador, quero consultar os materiais disponíveis, para pedir só o que tem.' },
  { id: 'cor', curto: 'Escolher a cor', pontos: 2, valor: 'baixa', dependeDe: [],
    texto: 'Como diretor, quero escolher a cor do sistema, para ele ficar com a cara do clube.' },
];
export const historia = (id: string) => HISTORIAS.find(h => h.id === id)!;

/** A ordem em que o backlog chegou: a de quem anotou os pedidos, e não a de quem decide. */
export const ORDEM_DE_CHEGADA = ['cor', 'atrasados', 'devolver', 'consultar', 'emprestar', 'cadastrar'];

export const EQUIPE = {
  productOwner: 'Rute, a diretora',
  scrumMaster: 'Marcos, o conselheiro',
  desenvolvedores: ['Lia', 'Davi', 'Caio'],
};
export const CAPACIDADE = 12;
export const DIAS_DA_SPRINT = 10;

/** O bilhete da Product Owner, lido na planning. */
export const BILHETE_DA_PO = [
  'O que mais precisamos agora: o almoxarife conseguir emprestar e receber de volta pelo sistema.',
  'Ver os atrasados e a consulta dos desbravadores vêm depois.',
  'A cor pode esperar.',
  'E lembrem: não dá para emprestar o que não foi cadastrado, nem devolver o que não foi emprestado.',
];

export const METAS_POSSIVEIS: { id: string; texto: string; porque?: string }[] = [
  { id: 'emprestar-e-devolver', texto: 'O almoxarife empresta e recebe de volta pelo sistema.' },
  { id: 'tudo', texto: 'Fazer todas as histórias do backlog.',
    porque: 'Isso é a lista, e não uma meta: o backlog inteiro passa da capacidade, e a sprint pega um pedaço dele.' },
  { id: 'atrasados', texto: 'O diretor vê quem está atrasado.',
    porque: 'A diretora disse que os atrasados vêm depois: sem empréstimo registrado, não há atraso para ver.' },
  { id: 'cor', texto: 'O sistema fica com a cara do clube.',
    porque: 'É a história que a diretora disse que pode esperar.' },
];
export const META_CERTA = 'emprestar-e-devolver';
export const SPRINT_CERTA = ['cadastrar', 'emprestar', 'devolver'];
export const PRONTAS_CERTAS = ['cadastrar', 'emprestar'];

export const QUEM_TIRA_O_OBSTACULO: { id: string; texto: string; porque?: string }[] = [
  { id: 'scrum-master', texto: `${EQUIPE.scrumMaster} (Scrum Master)` },
  { id: 'po', texto: `${EQUIPE.productOwner} (Product Owner)`,
    porque: 'A Product Owner decide o que é mais importante no produto. Tirar o que atrapalha a equipe é de outro papel.' },
  { id: 'davi', texto: 'O próprio Davi, sozinho',
    porque: 'Davi está parado, e quem está parado é quem mais precisa de ajuda: o Scrum tem um papel para isso.' },
  { id: 'esperar', texto: 'Ninguém: esperar a sprint acabar',
    porque: 'Esperar oito dias parado tira o empréstimo da sprint, e a meta cai junto.' },
];

/** O que cada um diz em cada daily. O dia 2 traz o obstáculo; o 9 e o 10, a devolução que não foi testada. */
export const DAILIES: Record<number, { quem: string; fala: string }[]> = {
  1: [
    { quem: 'Lia', fala: 'Ontem fizemos a planning. Hoje começo o cadastro dos materiais.' },
    { quem: 'Davi', fala: 'Hoje começo o registro do empréstimo.' },
    { quem: 'Caio', fala: 'Vou ajudar a Lia no cadastro até sobrar a devolução.' },
  ],
  2: [
    { quem: 'Lia', fala: 'O cadastro está andando.' },
    { quem: 'Davi', fala: 'Estou parado: o computador do clube não liga, e o meu código está só nele.' },
    { quem: 'Caio', fala: 'Sigo com a Lia no cadastro.' },
  ],
  3: [
    { quem: 'Lia', fala: 'O cadastro está quase.' },
  ],
  4: [
    { quem: 'Lia', fala: 'Cadastro pronto: testado e mostrado ao almoxarife.' },
    { quem: 'Caio', fala: 'Começo o registro da devolução.' },
  ],
  5: [{ quem: 'Davi', fala: 'O empréstimo está andando; perdi dois dias com o computador.' }],
  6: [{ quem: 'Caio', fala: 'A devolução depende do empréstimo, e estou esperando o Davi terminar a parte que ela usa.' }],
  7: [{ quem: 'Davi', fala: 'Empréstimo pronto: testado e mostrado ao almoxarife.' }],
  8: [{ quem: 'Caio', fala: 'Agora consigo andar com a devolução.' }],
  9: [{ quem: 'Caio', fala: 'A devolução funciona no meu computador. Ainda não testei com o almoxarife.' }],
  10: [{ quem: 'Caio', fala: 'Último dia: não deu tempo de testar a devolução com o almoxarife.' }],
};

/*
  A fala do Davi no terceiro dia depende de quem foi escolhido para tirar o
  obstáculo: se ela fosse a mesma para todo mundo, diria a resposta a quem
  escolheu errado.
*/
export function dailyDoDia(dia: number, obstaculo: string | null): { quem: string; fala: string }[] {
  const base = DAILIES[dia] ?? [];
  if (dia !== 3) return base;
  const davi = obstaculo === 'scrum-master'
    ? { quem: 'Davi', fala: 'O Marcos conseguiu com a secretaria um computador reserva e recuperou o disco. Voltei ao empréstimo.' }
    : { quem: 'Davi', fala: 'Continuo parado: ninguém teve tempo de correr atrás de outro computador.' };
  return [davi, ...base];
}

export const PEDIDO_DA_REVIEW = 'Ficou ótimo. E se o sistema mandasse uma mensagem para quem atrasou a devolução?';

/** O que sai da review: a história que não ficou pronta e o pedido novo. */
export const SAIDAS_DA_REVIEW: { id: string; texto: string; certo: Destino; dica: string }[] = [
  { id: 'devolver', texto: 'Registrar a devolução — não ficou pronta', certo: 'product-backlog',
    dica: 'A devolução não está pronta: pronto é testado e mostrado. O que não ficou pronto não some e não fica na sprint que acabou: para onde vai o que ainda é preciso fazer?' },
  { id: 'mensagem', texto: 'Mandar mensagem para quem atrasou — pedido novo da diretora', certo: 'product-backlog',
    dica: 'O pedido novo é da Product Owner, e é bom. A sprint acabou, e no meio de uma sprint ele mudaria a meta: onde ficam os pedidos para ela ordenar?' },
];
export const DESTINOS: { id: Destino; texto: string }[] = [
  { id: 'product-backlog', texto: 'Product Backlog' },
  { id: 'sprint-atual', texto: 'A sprint que acabou' },
  { id: 'apagar', texto: 'Apagar' },
];

export const MELHORIAS: { id: string; texto: string; porque?: string }[] = [
  { id: 'testar-cedo', texto: 'Testar cada história com o almoxarife assim que ela funcionar, e não no fim.' },
  { id: 'copia-do-codigo', texto: 'Guardar uma cópia do código fora do computador do clube, e combinar um computador reserva com a secretaria.' },
  { id: 'sabado', texto: 'Trabalhar no sábado para compensar.',
    porque: 'Esticar o horário esconde o problema e cansa a equipe: a retrospectiva procura o que mudar no jeito de trabalhar.' },
  { id: 'sem-daily', texto: 'Tirar a daily, para sobrar mais tempo.',
    porque: 'Foi na daily do segundo dia que o computador parado apareceu, e não no último.' },
  { id: 'culpado', texto: 'Descobrir quem errou.',
    porque: 'A retrospectiva olha o jeito de trabalhar, e não procura culpado: quem tem medo de ser culpado esconde o problema na próxima daily.' },
];
export const MELHORIAS_CERTAS = ['testar-cedo', 'copia-do-codigo'];

export interface Sprint {
  /** O Product Backlog, de cima para baixo. */
  backlog: string[];
  meta: string | null;
  /** O que a planning puxou para a sprint. */
  sprintBacklog: string[];
  /** 0 enquanto a sprint não começou; depois, o dia de agora. */
  dia: number;
  quadro: Record<string, Coluna>;
  obstaculo: string | null;
  review: Record<string, Destino | null>;
  melhorias: string[];
}

export const SPRINT_INICIAL: Sprint = {
  backlog: [...ORDEM_DE_CHEGADA],
  meta: null,
  sprintBacklog: [],
  dia: 0,
  quadro: {},
  obstaculo: null,
  review: { devolver: null, mensagem: null },
  melhorias: [],
};

/* ── A ordem ──────────────────────────────────────────────────────────── */

const PESO = { alta: 0, media: 1, baixa: 2 } as const;

/** Cada regra quebrada da ordem, com a dica dela: dependência ou o que a Product Owner disse. */
export function regrasQuebradas(backlog: readonly string[]): string[] {
  const pos = (id: string) => backlog.indexOf(id);
  const quebradas: string[] = [];
  for (const h of HISTORIAS) {
    for (const d of h.dependeDe) {
      if (pos(d) > pos(h.id)) {
        quebradas.push(`"${h.curto}" está acima de "${historia(d).curto}", e depende dela: dá para fazer uma antes de existir a outra?`);
      }
    }
  }
  for (const a of HISTORIAS) for (const b of HISTORIAS) {
    if (PESO[a.valor] > PESO[b.valor] && pos(a.id) < pos(b.id)) {
      quebradas.push(`"${a.curto}" está acima de "${b.curto}": releia o bilhete da Product Owner — qual das duas ela disse que vem antes?`);
    }
  }
  return quebradas;
}

export const pontosDe = (ids: readonly string[]) => ids.reduce((s, id) => s + historia(id).pontos, 0);

/** O que se pode fazer na planning: a sprint só começa com ela fechada. */
export const planningFechada = (s: Sprint) =>
  regrasQuebradas(s.backlog).length === 0 && s.meta === META_CERTA && conjuntoIgual(s.sprintBacklog, SPRINT_CERTA);

const conjuntoIgual = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && b.every(x => a.includes(x));

/** Os cartões que estão em Feito, na ordem do quadro. */
export const emFeito = (s: Sprint) => s.sprintBacklog.filter(id => s.quadro[id] === 'feito');

/* ── As metas ─────────────────────────────────────────────────────────── */

export interface MetaDaSprint {
  id: string;
  titulo: string;
  detalhe: string;
  onde: string;
  passos: string[];
  feita: (s: Sprint) => boolean;
  andamento?: (s: Sprint) => string;
  dicas?: (s: Sprint) => string[];
}

const porqueDe = (lista: { id: string; porque?: string }[], id: string | null) =>
  lista.find(x => x.id === id)?.porque;

export const METAS_DA_SPRINT: MetaDaSprint[] = [
  {
    id: 'ordem',
    titulo: 'Ordenar o Product Backlog',
    detalhe: 'O backlog chegou na ordem em que os pedidos foram anotados. Quem decide a ordem é a Product Owner, e ela deixou um bilhete.',
    onde: 'Aba Backlog › setas de cada história',
    passos: [
      'Leia o bilhete da Product Owner, no alto do Backlog.',
      'Suba o que ela disse que mais precisa, e desça o que pode esperar.',
      'Confira as dependências: uma história não pode ficar acima daquela de que ela depende.',
    ],
    feita: s => regrasQuebradas(s.backlog).length === 0,
    andamento: s => {
      const n = regrasQuebradas(s.backlog).length;
      return n ? `${n} ${n > 1 ? 'regras quebradas' : 'regra quebrada'}` : 'confere';
    },
    /* A ordem de chegada quebra regras de propósito: antes de mexer, a dica
       seria a resposta dada antes da tentativa. */
    dicas: s => (s.backlog.join() === ORDEM_DE_CHEGADA.join() ? [] : regrasQuebradas(s.backlog)),
  },
  {
    id: 'meta',
    titulo: 'Escolher a meta da sprint',
    detalhe: 'A meta diz, numa frase, o que a sprint vai entregar. É por ela que se decide o que entra.',
    onde: 'Aba Planning › Meta da sprint',
    passos: [
      'Releia a primeira frase do bilhete da Product Owner.',
      'A meta é o que fica pronto no fim, e não a lista inteira.',
    ],
    feita: s => s.meta === META_CERTA,
    andamento: s => (s.meta === null ? 'nada escolhido ainda' : s.meta === META_CERTA ? 'confere' : 'não confere'),
    dicas: s => {
      const p = porqueDe(METAS_POSSIVEIS, s.meta);
      return p ? [p] : [];
    },
  },
  {
    id: 'sprint-backlog',
    titulo: 'Puxar para a sprint o que a meta pede, sem passar da capacidade',
    detalhe: `A equipe disse que faz ${CAPACIDADE} pontos nesta sprint de duas semanas. Puxe as histórias que a meta precisa.`,
    onde: 'Aba Planning › Sprint Backlog',
    passos: [
      'Marque, no Product Backlog, as histórias que entram na sprint.',
      'Para a meta acontecer, olhe também de que cada uma depende.',
      `Some os pontos: a conta não pode passar de ${CAPACIDADE}.`,
    ],
    feita: s => conjuntoIgual(s.sprintBacklog, SPRINT_CERTA) && pontosDe(s.sprintBacklog) <= CAPACIDADE,
    andamento: s => {
      const conta = andamentoDoConjunto(s.sprintBacklog, SPRINT_CERTA);
      const pontos = pontosDe(s.sprintBacklog);
      return s.sprintBacklog.length ? `${conta}; ${pontos} de ${CAPACIDADE} pontos` : conta;
    },
    dicas: s => dicasDoConjunto(s.sprintBacklog, SPRINT_CERTA,
      id => `"${historia(id).curto}" não é o que a meta da sprint pede: releia a meta.`,
      () => 'Falta uma história de que a meta precisa: releia a meta, e veja de que cada história da sprint depende.'),
  },
  {
    id: 'obstaculo',
    titulo: 'Dizer quem tira o obstáculo do caminho',
    detalhe: 'Alguém da equipe vai parar no meio da sprint. No Scrum há um papel para isso.',
    onde: 'Aba Quadro › daily do dia em que alguém parar',
    passos: [
      'Comece a sprint e passe os dias pela daily.',
      'Quando alguém disser que está parado, escolha quem resolve.',
      'Releia o que cada papel faz: quem decide o produto, quem faz o trabalho, quem tira o que atrapalha.',
    ],
    feita: s => s.obstaculo === 'scrum-master',
    andamento: s => (s.obstaculo === null ? 'nada escolhido ainda' : s.obstaculo === 'scrum-master' ? 'confere' : 'não confere'),
    dicas: s => {
      const p = porqueDe(QUEM_TIRA_O_OBSTACULO, s.obstaculo);
      return p ? [p] : [];
    },
  },
  {
    id: 'quadro',
    titulo: 'Fechar a sprint com Feito só no que ficou pronto',
    detalhe: 'Pronto é testado e mostrado ao almoxarife. Funcionar no computador de quem fez ainda não é pronto.',
    onde: 'Aba Quadro › setas de cada cartão',
    passos: [
      'Mova cada cartão conforme o que a equipe diz na daily.',
      'Só vai para Feito o que alguém disse que foi testado e mostrado.',
      `Passe os dias até o fim da sprint, no dia ${DIAS_DA_SPRINT}.`,
    ],
    feita: s => s.dia >= DIAS_DA_SPRINT && conjuntoIgual(emFeito(s), PRONTAS_CERTAS),
    andamento: s => {
      if (s.dia === 0) return 'a sprint ainda não começou';
      const conta = andamentoDoConjunto(emFeito(s), PRONTAS_CERTAS);
      return s.dia < DIAS_DA_SPRINT ? `dia ${s.dia} de ${DIAS_DA_SPRINT}; em Feito: ${conta}` : conta;
    },
    dicas: s => (s.dia < DIAS_DA_SPRINT ? [] : dicasDoConjunto(emFeito(s), PRONTAS_CERTAS,
      id => `"${historia(id).curto}" está em Feito: releia a daily — alguém disse que ela foi testada e mostrada?`,
      id => `"${historia(id).curto}" não está em Feito: releia a daily do dia em que alguém falou dela.`)),
  },
  {
    id: 'review',
    titulo: 'Levar o que sobrou da review para o lugar dele',
    detalhe: 'Na review, a Product Owner vê o que ficou pronto e pede uma coisa nova. Sobram duas coisas para decidir.',
    onde: 'Aba Review',
    passos: [
      'Encerre a sprint, depois do último dia, para abrir a review.',
      'Para cada coisa que sobrou, escolha para onde ela vai.',
      'A sprint que acabou não recebe mais nada, e o que ainda é preciso fazer não se apaga.',
    ],
    feita: s => SAIDAS_DA_REVIEW.every(x => s.review[x.id] === x.certo),
    andamento: s => andamentoDaClassificacao(SAIDAS_DA_REVIEW.map(x => acerto(s.review[x.id], s.review[x.id] === x.certo))),
    dicas: s => dicasDaClassificacao(SAIDAS_DA_REVIEW.map(x => [acerto(s.review[x.id], s.review[x.id] === x.certo), x.dica] as const)),
  },
  {
    id: 'retro',
    titulo: 'Escolher, na retrospectiva, as duas mudanças para a próxima sprint',
    detalhe: 'A retrospectiva pergunta como a equipe pode trabalhar melhor. Duas coisas atrapalharam esta sprint.',
    onde: 'Aba Retrospectiva',
    passos: [
      'Lembre o que atrapalhou: o que aconteceu no segundo dia, e o que aconteceu com a devolução.',
      'Marque as duas mudanças que evitam isso na próxima sprint.',
      'A retrospectiva olha o jeito de trabalhar, e não procura culpado.',
    ],
    feita: s => conjuntoIgual(s.melhorias, MELHORIAS_CERTAS),
    andamento: s => andamentoDoConjunto(s.melhorias, MELHORIAS_CERTAS),
    dicas: s => dicasDoConjunto(s.melhorias, MELHORIAS_CERTAS,
      id => porqueDe(MELHORIAS, id) ?? '',
      id => (id === 'testar-cedo'
        ? 'Falta uma mudança: lembre por que a devolução não ficou pronta.'
        : 'Falta uma mudança: lembre o que aconteceu no segundo dia.')),
  },
];

/** O que a sprint deixou, para o estudo de caso ler: o registro de um projeto que aconteceu. */
export function diarioDaSprint(s: Sprint): string[] {
  const nomes = (ids: readonly string[]) => ids.map(id => historia(id).curto.toLowerCase()).join(', ');
  return [
    `Projeto: o sistema de empréstimo do almoxarifado do clube.`,
    `Equipe: ${EQUIPE.productOwner} como Product Owner, ${EQUIPE.scrumMaster} como Scrum Master, e ${EQUIPE.desenvolvedores.join(', ').replace(/, ([^,]*)$/, ' e $1')} como desenvolvedores.`,
    `Sprint de duas semanas, com ${CAPACIDADE} pontos de capacidade.`,
    `Meta da sprint: ${METAS_POSSIVEIS.find(m => m.id === s.meta)?.texto ?? '—'}`,
    `Sprint Backlog: ${nomes(s.sprintBacklog)} (${pontosDe(s.sprintBacklog)} pontos).`,
    'No segundo dia, o computador do clube não ligou e o Davi ficou parado; o Scrum Master conseguiu um computador reserva com a secretaria.',
    `Ficou pronto: ${nomes(emFeito(s))}.`,
    'Não ficou pronto: o registro da devolução, que funcionou mas não foi testado com o almoxarife.',
    'Na review, a diretora pediu uma mensagem para quem atrasa; o pedido e a devolução voltaram para o Product Backlog.',
    `Na retrospectiva, a equipe decidiu: ${s.melhorias.map(id => MELHORIAS.find(m => m.id === id)!.texto.toLowerCase().replace(/\.$/, '')).join('; ')}.`,
  ];
}

/** O diário gravado no evento da sprint, ou vazio se ele não vier como lista de frases. */
export function lerDiario(metadata: unknown): string[] {
  const d = (metadata as Record<string, unknown> | null)?.diario;
  return Array.isArray(d) ? d.filter((x): x is string => typeof x === 'string' && x.trim().length > 0) : [];
}
