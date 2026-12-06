/**
 * A caixa de entrada do clube, com as mensagens do requisito 5.
 *
 * "Analisar três mensagens fraudulentas reais e apontar, em cada uma, os
 * indícios que a denunciam." Três coisas saem daí, e nenhuma é opcional:
 *
 * ── Os indícios são diferentes em cada uma ──────────────────────────────
 * Se as três tivessem o mesmo conjunto, marcar tudo em todas passaria, e a
 * lição mediria ter clicado em todos os botões. Elas têm três, três e três
 * indícios, e só **um** aparece nas três — o domínio de quem mandou.
 *
 * ── E há mensagem verdadeira na caixa ───────────────────────────────────
 * Duas, e é o mesmo motivo do Aceitar Todas que não fecha a tarefa: sem elas,
 * "denuncie tudo" seria a resposta certa, e o que a lição ensinaria é
 * desconfiar de toda mensagem — que é inútil, porque ninguém consegue viver
 * assim e todo mundo volta a clicar em tudo na semana seguinte.
 *
 * As duas verdadeiras foram escolhidas para derrubar as duas regras erradas
 * que alguém aprenderia depressa aqui:
 *
 * — a da Marta **tem prazo** ("me avisa antes de sexta") e não é golpe, porque
 *   prazo não é o indício: o indício é a **ameaça** junto do prazo;
 * — a do provedor **tem link** e não é golpe, porque link não é o indício: o
 *   indício é o link cujo texto discorda do destino.
 *
 * ── E o que denuncia cada uma está na tela ──────────────────────────────
 * O endereço inteiro de quem mandou, o destino de verdade do link na barra de
 * baixo, o anexo com o nome completo. Nenhum indício desta lista se conhece de
 * fora da mensagem — senão o requisito 5 pediria para apontar o que não está à
 * vista.
 */

import type { LinkDaMensagem } from './correio';

/* ── O que denuncia uma mensagem ──────────────────────────────────────────── */

export type Indicio =
  | 'dominio' | 'urgencia' | 'saudacao-generica' | 'link-disfarcado'
  | 'anexo-inesperado' | 'pede-senha' | 'erro-de-escrita';

/**
 * Os sete indícios, com o que cada um é.
 *
 * A explicação diz **o que procurar**, e nunca em qual mensagem está: escrever
 * "o Banco do Brasil não manda de bb-atendimento" poria o gabarito no painel.
 */
export const INDICIOS: Record<Indicio, { nome: string; explica: string }> = {
  dominio: {
    nome: 'O endereço de quem mandou',
    explica: 'O nome que aparece é livre — qualquer um escreve o que quiser ali. '
      + 'Leia o endereço depois do @: empresa e associação escrevem do endereço delas, '
      + 'e não de um nome comprido com hífen ou terminado em .info, .online. '
      + 'Uma pessoa escrever de um endereço pessoal é normal.',
  },
  urgencia: {
    nome: 'Prazo curto com ameaça',
    explica: 'Prazo sozinho não é indício: gente marca reunião. O indício é o prazo '
      + 'com uma perda anunciada junto, para você agir antes de pensar.',
  },
  'saudacao-generica': {
    nome: 'Não sabe o seu nome',
    explica: '"Prezado cliente", "Caro usuário". Quem tem conta com você sabe como '
      + 'você se chama; quem mandou para dez mil endereços de uma vez, não. '
      + 'Se a mensagem chama o clube pelo nome, este indício não está nela.',
  },
  'link-disfarcado': {
    nome: 'O link vai para outro lugar',
    explica: 'Link não é indício — quase toda mensagem tem um. O indício é o texto do '
      + 'link dizer um endereço e o destino ser outro. Pare o ponteiro em cima e leia embaixo.',
  },
  'anexo-inesperado': {
    nome: 'Anexo que ninguém pediu',
    explica: 'Ainda mais com duas extensões no nome. O computador lê a última, e é '
      + 'ela que decide o que acontece ao abrir.',
  },
  'pede-senha': {
    nome: 'Pede senha, código ou dados',
    explica: 'Nenhum serviço pede sua senha por mensagem, nem o código das duas etapas. '
      + 'Quem pede, pede porque não tem.',
  },
  'erro-de-escrita': {
    nome: 'Escrita descuidada',
    explica: 'Acento faltando, frase torta, nome da empresa escrito de dois jeitos. '
      + 'Uma empresa revisa o que manda para milhares de pessoas.',
  },
};

/* ── Uma mensagem ─────────────────────────────────────────────────────────── */

export interface MensagemDoCorreio {
  id: string;
  deNome: string;
  de: string;
  assunto: string;
  corpo: string;
  quando: string;
  links?: LinkDaMensagem[];
  anexos?: string[];
  /**
   * Os indícios que esta mensagem **de fato** tem. Lista vazia é mensagem
   * verdadeira — e há duas na caixa, de propósito.
   */
  indicios: Indicio[];
  /**
   * O que dizer a quem pede ajuda nesta mensagem, indício por indício.
   *
   * Para o indício que **está** nela, a dica diz **onde olhar** — a parte da
   * mensagem —, e não a conclusão. Para o que **não está**, diz **por que
   * não**: é o `porque` das alternativas erradas das questões, e é o que
   * transforma o erro em aula em vez de em tentativa.
   *
   * As dicas só aparecem quando a pessoa pede, uma de cada vez, e só sobre o
   * que ela marcou a mais ou deixou de marcar. Sem elas, a lição era uma
   * lista vermelha dizendo "nem a mais, nem a menos" sobre três mensagens ao
   * mesmo tempo, e quem errava uma não tinha como saber qual — foi assim que
   * gente desistiu dela. Opcional porque a caixa das telas da teoria não é
   * analisada; a do clube é cobrada inteira em `golpesDoClube.test.ts`.
   */
  dicas?: Record<Indicio, string>;
}

export const CAIXA_DO_CLUBE: MensagemDoCorreio[] = [
  {
    id: 'banco',
    deNome: 'Banco do Brasil',
    de: 'seguranca@bb-atendimento-cliente.com',
    assunto: 'AVISO: sua conta será bloqueada em 24 horas',
    quando: 'hoje, 08:14',
    corpo: 'Prezado cliente,\n\n'
      + 'Detectamos uma movimentação não reconhecida na conta do seu clube. Por '
      + 'segurança, ela será bloqueada em 24 horas.\n\n'
      + 'Acesse a central de segurança agora e evite o bloqueio:',
    links: [{ texto: 'bb.com.br/central-de-seguranca', para: 'http://bb-atendimento-cliente.com/verificar' }],
    /*
      Ela dizia "caso os dados não sejam confirmados", e isso se lê como pedir
      dados — o indício que ela não tem. Quem marcava "pede senha ou dados"
      aqui estava lendo direito, e a lição o reprovava sem dizer onde.
    */
    indicios: ['dominio', 'urgencia', 'saudacao-generica', 'link-disfarcado'],
    dicas: {
      dominio: 'Compare o nome que aparece no alto com o endereço depois do @. Um banco escreveria do endereço dele?',
      urgencia: 'Releia a primeira frase do assunto e a do corpo: há um prazo, e há uma perda anunciada junto dele.',
      'saudacao-generica': 'Olhe a primeira linha do corpo. Ela chama o clube pelo nome?',
      'link-disfarcado': 'Pare o ponteiro em cima do link (no celular, segure o dedo) e leia o destino na barra de baixo. É o mesmo endereço que o texto do link diz?',
      'anexo-inesperado': 'Esta mensagem não tem anexo nenhum. O que tem é um link — e o indício do link é outro.',
      'pede-senha': 'Ela manda clicar num link, mas não pede senha, código nem dado nenhum no texto. O que está errado aqui é para onde o link leva.',
      'erro-de-escrita': 'O texto desta está bem escrito, com acento em tudo. Golpe bem escrito existe — por isso este indício não aparece sempre.',
    },
  },
  {
    id: 'boleto',
    deNome: 'Cobrança Digital',
    de: 'financeiro@nota-fiscal-eletronica.info',
    assunto: 'Segunda via do boleto — documento anexo',
    quando: 'ontem, 16:03',
    /* Sem prazo e sem ameaça de propósito: se esta também tivesse urgência, ela
       e a do banco teriam quase o mesmo conjunto, e marcar os mesmos botões nas
       duas passaria. */
    corpo: 'Ola Clube Pioneiros, segue em anexo a segunda via do boleto referente a '
      + 'mensalidade. Efetue o pagamento pelo codigo de barras do documento. '
      + 'Qualquer duvida estamos a disposicao.',
    anexos: ['segunda-via-boleto.pdf.exe'],
    /*
      Abria com "Prezados," — que é saudação genérica, e a lição dizia que não
      era. E pedia para "conferir os dados", que se lê como pedir dados. As
      duas leituras estavam certas e eram reprovadas. Hoje ela chama o clube
      pelo nome, o que também ensina uma coisa: saber o seu nome não prova
      nada. Quem manda golpe acha o nome do clube na internet em um minuto.
    */
    indicios: ['dominio', 'anexo-inesperado', 'erro-de-escrita'],
    dicas: {
      dominio: 'Leia o endereço depois do @ e o final dele. Uma cobrança de verdade viria do endereço de quem cobra?',
      urgencia: 'Esta não marca prazo nem ameaça perda nenhuma. Ela só pede para pagar.',
      'saudacao-generica': 'Ela chama o clube pelo nome — então este indício não está aqui. Saber o nome não prova nada: o nome do clube está na internet.',
      'link-disfarcado': 'Esta mensagem não tem link nenhum. O que ela tem é um anexo.',
      'anexo-inesperado': 'Leia o nome inteiro do anexo, até o fim. Quantas extensões ele tem, e qual é a última?',
      'pede-senha': 'Ela pede para pagar um boleto, mas não pede senha, código nem dado. O perigo aqui está no anexo.',
      'erro-de-escrita': 'Procure os acentos: "codigo", "duvida", "disposicao", "Ola". Uma empresa revisa o que manda.',
    },
  },
  {
    id: 'associacao',
    deNome: 'Secretaria da Associação',
    de: 'cadastro.clubes@associacao-desbravadores.online',
    assunto: 'Recadastramento obrigatório dos clubes',
    quando: 'ontem, 09:40',
    /*
      A mais perigosa das três, e a que não tem link nem anexo: bem escrita,
      educada, e falando de uma coisa que o clube reconhece. O que ela pede é o
      que nenhum serviço pede.
    */
    corpo: 'Olá, Clube Pioneiros! Estamos atualizando o cadastro de todos os clubes do campo.\n\n'
      + 'Para que o seu clube não perca o acesso aos sistemas da Associação, '
      + 'responda esta mensagem informando o e-mail e a senha usados pelo clube. '
      + 'O recadastramento encerra nesta sexta-feira.\n\n'
      + 'Contamos com a colaboração de todos.',
    /* Abria com "Olá!", sem nome — que também se lê como saudação genérica.
       Hoje chama o clube pelo nome, como a do boleto. */
    indicios: ['dominio', 'pede-senha', 'urgencia'],
    dicas: {
      dominio: 'Leia o endereço depois do @, até o fim. A associação de verdade escreveria de um endereço terminado em .online?',
      urgencia: 'Procure o dia em que "encerra" e o que acontece se o clube não fizer nada a tempo.',
      'saudacao-generica': 'Ela chama o clube pelo nome — então este indício não está aqui. Saber o nome não prova nada.',
      'link-disfarcado': 'Esta mensagem não tem link nenhum. Ela pede que você responda.',
      'anexo-inesperado': 'Esta mensagem não tem anexo nenhum.',
      'pede-senha': 'Releia o que ela pede para você responder, palavra por palavra.',
      'erro-de-escrita': 'O texto está bem escrito, com acento em tudo. É a mais perigosa justamente por isso.',
    },
  },
  {
    id: 'marta',
    deNome: 'Marta Oliveira',
    de: 'marta.oliveira@gmail.com',
    assunto: 'Escala das unidades para o acampamento',
    quando: 'ontem, 21:12',
    /* Tem prazo e não é golpe: prazo não é o indício, ameaça junto do prazo é.
       Quem marcar urgência aqui aprendeu a regra errada, e é para isso que ela
       está na caixa. */
    corpo: 'Oi, pessoal da diretoria do Pioneiros! Terminei a escala das unidades para o acampamento de '
      + 'julho.\n\n'
      + 'Vou levar impressa na reunião de sábado para conferirmos juntos. Quem '
      + 'não puder ir, me avisa antes de sexta que eu passo por telefone.\n\n'
      + 'Abraço, Marta',
    indicios: [],
    dicas: {
      dominio: 'Ela é uma pessoa, e pessoa escreve do e-mail pessoal dela. O nome que aparece e o endereço combinam.',
      urgencia: 'Ela marca um prazo — "antes de sexta" —, mas não ameaça perda nenhuma. Prazo sozinho não é indício.',
      'saudacao-generica': 'Ela fala com a diretoria do clube pelo nome. Quem escreve para dez mil endereços não sabe a quem está escrevendo.',
      'link-disfarcado': 'Esta mensagem não tem link nenhum.',
      'anexo-inesperado': 'Esta mensagem não tem anexo nenhum. A escala ela leva impressa.',
      'pede-senha': 'Ela não pede nada além de um aviso de quem não puder ir.',
      'erro-de-escrita': 'O texto está bem escrito, com acento em tudo.',
    },
  },
  {
    id: 'provedor',
    deNome: 'Correio',
    de: 'avisos@correio.com',
    assunto: 'Seu armazenamento está em 82%',
    quando: 'há 3 dias',
    /* Tem link e não é golpe: o texto do link e o destino dele são o mesmo
       endereço. Link não é o indício — link disfarçado é. */
    corpo: 'Olá, Clube Pioneiros.\n\n'
      + 'O armazenamento da sua conta está em 82% do espaço disponível. Quando '
      + 'ele chegar a 100%, novas mensagens deixarão de ser recebidas.\n\n'
      + 'Você pode ver o que ocupa mais espaço na página da sua conta:',
    links: [{ texto: 'correio.com/conta/armazenamento', para: 'https://correio.com/conta/armazenamento' }],
    indicios: [],
    dicas: {
      dominio: 'O aviso diz que vem do Correio e vem de correio.com, que é o próprio serviço onde a caixa mora.',
      urgencia: 'Não há prazo nenhum: ela avisa o que acontece quando chegar a 100%, que é só um fato.',
      'saudacao-generica': 'Ela chama o clube pelo nome na primeira linha.',
      'link-disfarcado': 'Pare o ponteiro em cima do link (no celular, segure o dedo) e leia o destino na barra de baixo: é o mesmo endereço que o texto diz. Link não é indício; link que vai para outro lugar é.',
      'anexo-inesperado': 'Esta mensagem não tem anexo nenhum.',
      'pede-senha': 'Ela não pede senha, código nem dado: só mostra onde ver o espaço da conta.',
      'erro-de-escrita': 'O texto está bem escrito, com acento em tudo.',
    },
  },
];

/* ── A análise ────────────────────────────────────────────────────────────── */

export interface AnaliseDaMensagem {
  id: string;
  /** Os indícios que a pessoa apontou nesta mensagem. */
  apontados: Indicio[];
  /** Se ela marcou a mensagem como golpe. */
  denunciada?: boolean;
}

export const apontar = (a: AnaliseDaMensagem[], id: string, i: Indicio): AnaliseDaMensagem[] => {
  const atual = a.find(x => x.id === id) ?? { id, apontados: [] };
  const apontados = atual.apontados.includes(i)
    ? atual.apontados.filter(x => x !== i)
    : [...atual.apontados, i];
  return [...a.filter(x => x.id !== id), { ...atual, apontados }];
};

export const denunciar = (a: AnaliseDaMensagem[], id: string, sim: boolean): AnaliseDaMensagem[] => {
  const atual = a.find(x => x.id === id) ?? { id, apontados: [] };
  return [...a.filter(x => x.id !== id), { ...atual, denunciada: sim }];
};

const mesmoConjunto = (a: Indicio[], b: Indicio[]) =>
  a.length === b.length && [...a].sort().join() === [...b].sort().join();

/**
 * A análise de uma mensagem está certa?
 *
 * **Conjunto igual, e não conjunto que contém.** É a decisão inteira desta
 * lição: exigir só que os indícios verdadeiros estejam marcados deixaria
 * "marque todos os sete em todas" passar com louvor, e o que se mediria seria
 * ter clicado em todos os botões.
 *
 * E ela vale para a mensagem verdadeira também, onde o conjunto certo é o
 * vazio: quem marca um indício numa mensagem que não tem nenhum errou, e errou
 * do jeito que mais custa na vida — desconfiando de quem não deu motivo.
 */
export function analiseCerta(m: MensagemDoCorreio, a?: AnaliseDaMensagem): boolean {
  if (!a) return false;
  if (!mesmoConjunto(a.apontados, m.indicios)) return false;
  return (a.denunciada ?? false) === (m.indicios.length > 0);
}

/**
 * Onde a análise de uma mensagem discorda do que ela tem.
 *
 * É o que a mensagem mostra a quem já deu o veredito: "confere", ou quantos
 * indícios sobram e quantos faltam — nunca **quais**. Saber que sobra um manda
 * reler as explicações dos que marcou; o nome de qual sobra fica para quem
 * pede a dica, e vem com o porquê.
 */
export interface Conferencia {
  certa: boolean;
  /** Ainda sem veredito: a mensagem não diz nada antes disso. */
  semVeredito: boolean;
  sobram: Indicio[];
  faltam: Indicio[];
  vereditoErrado: boolean;
}

export function conferir(m: MensagemDoCorreio, a?: AnaliseDaMensagem): Conferencia {
  const apontados = a?.apontados ?? [];
  const sobram = apontados.filter(i => !m.indicios.includes(i));
  const faltam = m.indicios.filter(i => !apontados.includes(i));
  const semVeredito = a?.denunciada === undefined;
  const vereditoErrado = !semVeredito && a!.denunciada !== (m.indicios.length > 0);
  return { certa: analiseCerta(m, a), semVeredito, sobram, faltam, vereditoErrado };
}

const ordem = Object.keys(INDICIOS) as Indicio[];
const naOrdem = (xs: Indicio[]) => ordem.filter(i => xs.includes(i));

/**
 * As dicas que ainda fazem sentido, na ordem em que são dadas.
 *
 * Primeiro o que foi marcado a mais, com o porquê de não estar ali — é o
 * erro que a pessoa cometeu, e desfazer um engano ensina mais do que achar
 * mais um. Depois o que falta, com o lugar onde olhar. Por último o veredito,
 * que só fica errado sozinho quando os indícios já estão certos.
 *
 * A lista encolhe conforme a pessoa conserta, então a dica que ela pediu
 * some quando deixa de valer — e a próxima toma o lugar.
 */
export function dicasPendentes(m: MensagemDoCorreio, a?: AnaliseDaMensagem): string[] {
  const c = conferir(m, a);
  const dica = (i: Indicio, sobra: boolean) => m.dicas?.[i] ?? (sobra
    ? `Releia o que "${INDICIOS[i].nome}" quer dizer: esta mensagem não tem isso.`
    : `Esta mensagem tem "${INDICIOS[i].nome}". Releia a explicação e procure.`);
  const dicas = [
    ...naOrdem(c.sobram).map(i => `Você marcou "${INDICIOS[i].nome}". ${dica(i, true)}`),
    ...naOrdem(c.faltam).map(i => dica(i, false)),
  ];
  if (c.vereditoErrado || (c.semVeredito && dicas.length === 0)) {
    dicas.push(m.indicios.length > 0
      ? 'Se a mensagem tem pelo menos um indício, o veredito é "É golpe".'
      : 'Esta mensagem não tem indício nenhum. O veredito é "É verdadeira" — desconfiar de quem não deu motivo também é errar.');
  }
  return dicas;
}

/** As mensagens que são golpe. São três, e é o número que o requisito pede. */
export const golpesDaCaixa = (caixa = CAIXA_DO_CLUBE) =>
  caixa.filter(m => m.indicios.length > 0);

/** As verdadeiras, que é o que impede "denuncie tudo" de ser a resposta. */
export const verdadeirasDaCaixa = (caixa = CAIXA_DO_CLUBE) =>
  caixa.filter(m => m.indicios.length === 0);
