/**
 * As duas lições da CC-MB005 que nenhum programa tem onde guardar: a
 * proposta e o teste de uso com a apresentação.
 *
 * ── Por que são tela da plataforma ───────────────────────────────────────
 * Os requisitos 3 a 7 acontecem em programas — o projeto, o simulador, o
 * terminal —, e as lições deles abrem nos laboratórios da plataforma
 * escolhida. Os requisitos 2, 8 e 9 não: uma proposta se escreve para o
 * examinador, um teste de uso se anota olhando alguém usar, e uma
 * apresentação se planeja para quinze minutos. É a regra do caderno da CC006
 * e da CC-FE007, pelo motivo escrito lá. E elas não dependem da plataforma:
 * o caderno é o mesmo para quem escolheu Flutter, Kotlin ou Swift.
 *
 * ── O mapa é de aplicativo, e as permissões vêm dele ─────────────────────
 * O requisito 2 pede "mapa de telas e relação das permissões que o
 * aplicativo solicitará". Uma permissão solta numa lista não diz nada; amarrada
 * à tela em que ela é usada e ao motivo, ela é o que o requisito 3.5 vai
 * cobrar depois. E a passagem de dados do requisito 3.1 começa no mapa: a
 * tela que recebe alguma coisa diz o quê.
 */

import { palavrasDe, publicoDefinido } from './projetoDeDesign';

export type LicaoDoCadernoDaCcMb005 = 'proposta' | 'teste';

/* ── A proposta, que é o requisito 2 ──────────────────────────────────────── */

/** O dia em que o examinador aprova: véspera do primeiro commit das Saídas. */
export const HOJE_DA_PROPOSTA_DAS_SAIDAS = '2026-11-08';

export interface TelaDoAplicativo {
  id: string;
  nome: string;
  /** O que a tela mostra, numa frase. */
  mostra: string;
  /** Os ids das telas a que ela leva. */
  leva: string[];
  /** O que ela recebe de quem a abre — o feriado tocado, por exemplo. Vazio é nada. */
  recebe: string;
}

/**
 * As permissões que se pedem. A internet fica na lista mesmo sem caixa
 * nenhuma para a pessoa: no Android ela se declara, e a proposta relaciona o
 * que o app vai solicitar ao sistema.
 */
export const PERMISSOES = [
  { id: 'internet', nome: 'Internet', recurso: null },
  { id: 'notificacao', nome: 'Notificações', recurso: 'notificacao' },
  { id: 'camera', nome: 'Câmera', recurso: 'camera' },
  { id: 'localizacao', nome: 'Localização', recurso: 'localizacao' },
  { id: 'microfone', nome: 'Microfone', recurso: null },
  { id: 'contatos', nome: 'Contatos', recurso: null },
] as const;

export type Permissao = (typeof PERMISSOES)[number]['id'];

/** Os recursos do aparelho do requisito 3.5. O sensor de movimento não pede licença à pessoa. */
export const RECURSOS = [
  { id: 'notificacao', nome: 'Notificação', pede: 'notificacao' },
  { id: 'camera', nome: 'Câmera', pede: 'camera' },
  { id: 'localizacao', nome: 'Localização', pede: 'localizacao' },
  { id: 'sensor', nome: 'Sensor de movimento', pede: null },
] as const;

export type Recurso = (typeof RECURSOS)[number]['id'];

export interface PermissaoPedida {
  id: Permissao;
  /** A tela em que ela é usada. */
  tela: string;
  justificativa: string;
}

export interface PropostaDeAplicativo {
  problema: string;
  publico: string;
  telas: TelaDoAplicativo[];
  /** De onde vêm os dados de fora, numa frase. */
  fonteExterna: string;
  recurso: Recurso | null;
  permissoes: PermissaoPedida[];
  aprovadaEm: string | null;
  devolvida: string | null;
}

export const PROPOSTA_EM_BRANCO: PropostaDeAplicativo = {
  problema: '', publico: '', telas: [], fonteExterna: '', recurso: null, permissoes: [], aprovadaEm: null, devolvida: null,
};

export const PALAVRAS_DO_PROBLEMA = 12;
export const PALAVRAS_DO_QUE_A_TELA_MOSTRA = 4;
export const PALAVRAS_DO_QUE_RECEBE = 2;
export const PALAVRAS_DA_FONTE = 4;
export const PALAVRAS_DA_JUSTIFICATIVA = 6;
export const MINIMO_DE_TELAS = 4;

export const telasDescritas = (p: PropostaDeAplicativo) =>
  p.telas.filter(t => t.nome.trim() !== '' && palavrasDe(t.mostra).length >= PALAVRAS_DO_QUE_A_TELA_MOSTRA);

/** As telas que se alcançam a partir da primeira, seguindo as setas: é o que faz um mapa ser mapa. */
export function telasAlcancaveis(p: PropostaDeAplicativo): Set<string> {
  const vistas = new Set<string>();
  const fila = p.telas.length ? [p.telas[0].id] : [];
  while (fila.length) {
    const id = fila.shift()!;
    if (vistas.has(id)) continue;
    vistas.add(id);
    p.telas.find(t => t.id === id)?.leva.forEach(x => fila.push(x));
  }
  return vistas;
}

export const telasSoltas = (p: PropostaDeAplicativo) => {
  const alcancadas = telasAlcancaveis(p);
  return p.telas.filter(t => !alcancadas.has(t.id));
};

/**
 * As telas que recebem alguma coisa de quem as abre. Só vale quem tem quem a
 * abra: uma tela que diz receber o feriado, mas a que nenhuma seta chega,
 * recebe de ninguém.
 */
export const telasQueRecebem = (p: PropostaDeAplicativo) =>
  p.telas.filter(t => palavrasDe(t.recebe).length >= PALAVRAS_DO_QUE_RECEBE && p.telas.some(x => x.leva.includes(t.id)));

/** As permissões que a proposta precisa relacionar: a do recurso e a da internet, se há dados de fora. */
export function permissoesNecessarias(p: PropostaDeAplicativo): Permissao[] {
  const r: Permissao[] = [];
  if (palavrasDe(p.fonteExterna).length > 0) r.push('internet');
  const pede = RECURSOS.find(x => x.id === p.recurso)?.pede;
  if (pede) r.push(pede);
  return r;
}

export const permissoesSemMotivo = (p: PropostaDeAplicativo) =>
  p.permissoes.filter(x => !p.telas.some(t => t.id === x.tela) || palavrasDe(x.justificativa).length < PALAVRAS_DA_JUSTIFICATIVA);

export const permissoesQueFaltam = (p: PropostaDeAplicativo) =>
  permissoesNecessarias(p).filter(x => !p.permissoes.some(y => y.id === x));

/** O que falta na proposta, nas palavras de quem a devolve. Vazio é completa. */
export function faltasDaProposta(p: PropostaDeAplicativo): string[] {
  const faltas: string[] = [];
  if (palavrasDe(p.problema).length < PALAVRAS_DO_PROBLEMA) faltas.push('O problema precisa dizer o que acontece hoje, e o que o aplicativo muda.');
  if (!publicoDefinido(p.publico)) faltas.push('O público precisa ser gente de verdade, e não "todo mundo".');
  if (telasDescritas(p).length < MINIMO_DE_TELAS) faltas.push(`O mapa precisa de pelo menos ${MINIMO_DE_TELAS} telas, cada uma dizendo o que mostra.`);
  else if (telasSoltas(p).length) faltas.push(`Não há caminho até ${telasSoltas(p).map(t => t.nome).join(', ')} a partir da primeira tela.`);
  if (p.telas.length && !telasQueRecebem(p).length) faltas.push('Alguma tela precisa receber alguma coisa de quem a abre: é a passagem de dados.');
  if (palavrasDe(p.fonteExterna).length < PALAVRAS_DA_FONTE) faltas.push('Falta dizer de onde vêm os dados de fora.');
  if (!p.recurso) faltas.push('Falta escolher o recurso do aparelho que o aplicativo vai usar.');
  if (permissoesQueFaltam(p).length) faltas.push(`Faltam permissões na relação: ${permissoesQueFaltam(p).map(x => PERMISSOES.find(y => y.id === x)!.nome).join(', ')}.`);
  if (permissoesSemMotivo(p).length) faltas.push('Cada permissão precisa dizer em que tela é usada, e para quê.');
  return faltas;
}

export function enviarProposta(p: PropostaDeAplicativo, hoje: string): PropostaDeAplicativo {
  const faltas = faltasDaProposta(p);
  if (faltas.length) return { ...p, devolvida: faltas.join(' ') };
  return { ...p, aprovadaEm: p.aprovadaEm ?? hoje, devolvida: null };
}

/* ── O teste de uso, que é o requisito 8 ──────────────────────────────────── */

/**
 * Quem testa. O requisito diz "uma pessoa que não participou do
 * desenvolvimento", e as outras duas são as que todo mundo chama primeiro:
 * quem ajudou sabe onde fica cada botão, e o examinador viu a proposta.
 */
export const TESTADORES = [
  { id: 'colega', nome: 'O colega da unidade que ajudou a escrever o código' },
  { id: 'examinador', nome: 'O examinador, que aprovou a proposta' },
  { id: 'de-fora', nome: 'Um desbravador de outra unidade, que nunca viu o aplicativo' },
] as const;

export type Testador = (typeof TESTADORES)[number]['id'];

/** Como conduzir. "Sem instruções" é sem ensinar o caminho; dizer o que se quer fazer não ensina caminho nenhum. */
export const CONDUCOES = [
  { id: 'explicar', nome: 'Mostrar as telas antes, para ela não se perder' },
  { id: 'ajudar', nome: 'Segurar o celular junto, e ir dizendo onde tocar' },
  { id: 'tarefa', nome: 'Dar uma tarefa, entregar o celular e anotar em silêncio' },
] as const;

export type Conducao = (typeof CONDUCOES)[number]['id'];

export interface Dificuldade {
  /** A tela em que ela aconteceu. */
  onde: string;
  /** O que a pessoa tentou fazer. */
  tentou: string;
  /** O que aconteceu: onde ela travou, o que ela não achou. */
  aconteceu: string;
  /** O que mudou no aplicativo depois, por causa dela. */
  mudou: string;
}

export const DIFICULDADE_EM_BRANCO: Dificuldade = { onde: '', tentou: '', aconteceu: '', mudou: '' };
export const PALAVRAS_DA_DIFICULDADE = 5;
export const DIFICULDADES_PEDIDAS = 3;

export const dificuldadeAnotada = (d: Dificuldade) =>
  d.onde.trim() !== '' && palavrasDe(d.tentou).length >= PALAVRAS_DA_DIFICULDADE && palavrasDe(d.aconteceu).length >= PALAVRAS_DA_DIFICULDADE;

/** Três dificuldades são três, e não a mesma escrita três vezes. */
export const dificuldadesDistintas = (ds: Dificuldade[]) =>
  new Set(ds.filter(dificuldadeAnotada).map(d => d.aconteceu.trim().toLowerCase())).size;

/* ── A apresentação, que é o requisito 9 ──────────────────────────────────── */

export type ParteDaApresentacao = 'problema' | 'aparelho' | 'teste' | 'perguntas';

export const PARTES_DA_APRESENTACAO: { id: ParteDaApresentacao; nome: string; obrigatoria: boolean }[] = [
  { id: 'problema', nome: 'O problema e quem usa', obrigatoria: true },
  { id: 'aparelho', nome: 'O aplicativo funcionando no aparelho', obrigatoria: true },
  { id: 'teste', nome: 'O teste de uso e o que mudou depois', obrigatoria: true },
  { id: 'perguntas', nome: 'Perguntas do examinador', obrigatoria: false },
];

export const MINUTOS_DA_APRESENTACAO = 15;

export type Roteiro = Partial<Record<ParteDaApresentacao, number>>;

export const minutosDoRoteiro = (r: Roteiro) => Object.values(r).reduce<number>((s, m) => s + (m ?? 0), 0);

export const roteiroCabe = (r: Roteiro) =>
  minutosDoRoteiro(r) <= MINUTOS_DA_APRESENTACAO && PARTES_DA_APRESENTACAO.every(p => !p.obrigatoria || (r[p.id] ?? 0) > 0);

/** O aparelho leva a maior fatia: é a parte que o requisito torna obrigatória. */
export const aparelhoNoCentro = (r: Roteiro) =>
  (r.aparelho ?? 0) > 0 && PARTES_DA_APRESENTACAO.every(p => p.id === 'aparelho' || (r[p.id] ?? 0) <= (r.aparelho ?? 0));

/**
 * O que se mostra no aparelho: cada peça do requisito 3 e do 4, vista de
 * verdade. A falta de internet e o fechar o app só aparecem se alguém os
 * provoca, e por isso se planejam.
 */
export const NO_APARELHO = [
  { id: 'telas', nome: 'Andar pelas quatro telas, levando um feriado para a tela dele' },
  { id: 'fechar', nome: 'Anotar, fechar o aplicativo de verdade, e abrir de novo' },
  { id: 'aviao', nome: 'Ligar o modo avião e mostrar o que o aplicativo faz' },
  { id: 'recurso', nome: 'Usar o recurso do aparelho, com o pedido de licença' },
  { id: 'girar', nome: 'Girar o aparelho no meio de uma anotação' },
] as const;

export type NoAparelho = (typeof NO_APARELHO)[number]['id'];

export const APARELHOS = [
  { id: 'fisico', nome: 'Um celular de verdade, com o aplicativo instalado' },
  { id: 'emulador', nome: 'O emulador no computador, projetado na parede' },
  { id: 'video', nome: 'Um vídeo gravado antes, mostrando o aplicativo' },
] as const;

export type Aparelho = (typeof APARELHOS)[number]['id'];

export interface ContextoDoCadernoDaCcMb005 {
  proposta: PropostaDeAplicativo;
  /** Começou a programar antes de a proposta voltar aprovada — o campo da CC006. */
  comecouAntes: boolean;
  testador: Testador | null;
  conducao: Conducao | null;
  dificuldades: Dificuldade[];
  roteiro: Roteiro;
  noAparelho: NoAparelho[];
  aparelho: Aparelho | null;
}

export const contextoDoCadernoDaCcMb005 = (): ContextoDoCadernoDaCcMb005 => ({
  proposta: PROPOSTA_EM_BRANCO,
  comecouAntes: false,
  testador: null,
  conducao: null,
  dificuldades: [DIFICULDADE_EM_BRANCO, DIFICULDADE_EM_BRANCO, DIFICULDADE_EM_BRANCO],
  roteiro: {},
  noAparelho: [],
  aparelho: null,
});

export interface MetaDoCadernoDaCcMb005 {
  id: string;
  titulo: string;
  detalhe: string;
  onde: string;
  passos: string[];
  feita: (c: ContextoDoCadernoDaCcMb005) => boolean;
}

const METAS: Record<LicaoDoCadernoDaCcMb005, MetaDoCadernoDaCcMb005[]> = {
  proposta: [
    {
      id: 'problema-e-publico',
      titulo: 'Dizer o problema e o público',
      detalhe: 'O que acontece hoje, o que o aplicativo muda, e quem vai usá-lo.',
      onde: 'Na proposta',
      passos: [
        'No problema, conte o que acontece hoje — o clube decide a saída do feriado na última hora, e ninguém lembra o que combinou — e o que o aplicativo muda.',
        `Escreva pelo menos ${PALAVRAS_DO_PROBLEMA} palavras.`,
        'No público, diga quem é: os conselheiros e os desbravadores do clube. "Todo mundo" não vale.',
      ],
      feita: c => palavrasDe(c.proposta.problema).length >= PALAVRAS_DO_PROBLEMA && publicoDefinido(c.proposta.publico),
    },
    {
      id: 'mapa-de-telas',
      titulo: 'Desenhar o mapa de telas',
      detalhe: `Pelo menos ${MINIMO_DE_TELAS} telas, o que cada uma mostra, e para onde cada uma leva.`,
      onde: 'No mapa de telas',
      passos: [
        'Acrescente uma tela por vez: o nome dela e, numa frase, o que ela mostra.',
        'A primeira tela é a que abre quando se toca no ícone do aplicativo.',
        'Em cada tela, marque as telas a que ela leva. Toda tela precisa ter um caminho a partir da primeira.',
      ],
      feita: c => telasDescritas(c.proposta).length >= MINIMO_DE_TELAS && telasSoltas(c.proposta).length === 0,
    },
    {
      id: 'passa-dados',
      titulo: 'Dizer o que passa de uma tela para outra',
      detalhe: 'A tela que recebe alguma coisa de quem a abre: é a passagem de dados do requisito 3.1.',
      onde: 'No mapa de telas',
      passos: [
        'Na tela que mostra um item escolhido, diga o que ela recebe — por exemplo, "o feriado tocado".',
        'Ela precisa ter quem a abra: alguma outra tela tem de levar a ela.',
      ],
      feita: c => telasQueRecebem(c.proposta).length > 0,
    },
    {
      id: 'permissoes',
      titulo: 'Relacionar as permissões, cada uma com o seu motivo',
      detalhe: 'De onde vêm os dados, o recurso do aparelho, e as permissões que os dois pedem.',
      onde: 'Nas permissões',
      passos: [
        'Diga de onde vêm os dados de fora, e escolha o recurso do aparelho que o aplicativo vai usar.',
        'Dados de fora pedem a permissão de Internet; o recurso pede a dele. O sensor de movimento não pede nenhuma.',
        `Para cada permissão, escolha a tela em que ela é usada e escreva para quê, com pelo menos ${PALAVRAS_DA_JUSTIFICATIVA} palavras.`,
      ],
      feita: c => !!c.proposta.recurso && palavrasDe(c.proposta.fonteExterna).length >= PALAVRAS_DA_FONTE
        && c.proposta.permissoes.length > 0 && permissoesQueFaltam(c.proposta).length === 0 && permissoesSemMotivo(c.proposta).length === 0,
    },
    {
      id: 'aprovada-antes',
      titulo: 'Ter a proposta aprovada antes de programar',
      detalhe: 'O requisito diz que a execução não pode começar antes da aprovação.',
      onde: 'Na proposta',
      passos: [
        'Clique em Enviar para aprovação.',
        'Se ela voltar, leia o que falta, complete e envie de novo.',
        'Só depois de aprovada, clique em Começar a programar.',
      ],
      feita: c => c.proposta.aprovadaEm !== null && !c.comecouAntes,
    },
  ],
  teste: [
    {
      id: 'quem-testa',
      titulo: 'Entregar o aplicativo a quem não o fez, sem ensinar o caminho',
      detalhe: 'Uma pessoa que não participou do desenvolvimento, usando o aplicativo sem instruções.',
      onde: 'No teste de uso',
      passos: [
        'Escolha quem testa: alguém que nunca viu o aplicativo. Quem ajudou sabe onde fica cada botão.',
        'Escolha como conduzir: uma tarefa, como "descubra quando é Tiradentes e anote o que a unidade vai levar", e depois silêncio.',
        'Mostrar as telas antes, ou ir dizendo onde tocar, é dar as instruções que o teste existe para não dar.',
      ],
      feita: c => c.testador === 'de-fora' && c.conducao === 'tarefa',
    },
    {
      id: 'tres-dificuldades',
      titulo: 'Anotar três dificuldades',
      detalhe: 'Onde a pessoa estava, o que ela tentou, e o que aconteceu.',
      onde: 'No teste de uso',
      passos: [
        'Para cada dificuldade, diga a tela, o que a pessoa tentou fazer e o que aconteceu.',
        `Escreva pelo menos ${PALAVRAS_DA_DIFICULDADE} palavras no que ela tentou e no que aconteceu.`,
        'Três dificuldades diferentes: a mesma escrita três vezes conta uma.',
      ],
      feita: c => c.dificuldades.filter(dificuldadeAnotada).length >= DIFICULDADES_PEDIDAS && dificuldadesDistintas(c.dificuldades) >= DIFICULDADES_PEDIDAS,
    },
    {
      id: 'o-que-mudou',
      titulo: 'Dizer o que mudou depois do teste',
      detalhe: 'É o que o requisito 9 pede para relatar na apresentação.',
      onde: 'No teste de uso',
      passos: [
        'Em cada dificuldade, conte o que mudou no aplicativo por causa dela.',
        `Pelo menos ${PALAVRAS_DA_DIFICULDADE} palavras em cada uma.`,
      ],
      feita: c => c.dificuldades.filter(dificuldadeAnotada).length >= DIFICULDADES_PEDIDAS
        && c.dificuldades.filter(dificuldadeAnotada).every(d => palavrasDe(d.mudou).length >= PALAVRAS_DA_DIFICULDADE),
    },
    {
      id: 'cabe-em-quinze',
      titulo: 'Montar um roteiro que cabe em quinze minutos',
      detalhe: 'O problema, o aplicativo no aparelho e o teste de uso, com os minutos de cada parte.',
      onde: 'Na apresentação',
      passos: [
        'Dê minutos a cada parte do roteiro. As três primeiras precisam de algum tempo.',
        `A soma não passa de ${MINUTOS_DA_APRESENTACAO}.`,
        'Nenhuma parte pode ter mais minutos que o aplicativo no aparelho.',
      ],
      feita: c => roteiroCabe(c.roteiro) && aparelhoNoCentro(c.roteiro),
    },
    {
      id: 'aparelho-fisico',
      titulo: 'Mostrar num aparelho de verdade, cada peça do aplicativo',
      detalhe: 'O requisito pede aparelho físico, e cada peça só aparece se alguém a provoca.',
      onde: 'Na apresentação',
      passos: [
        'Escolha o celular de verdade. O emulador e o vídeo parecem o aplicativo, e o requisito pede o aparelho.',
        'Marque tudo o que vai mostrar: as telas, fechar e abrir, o modo avião, o recurso e girar.',
      ],
      feita: c => c.aparelho === 'fisico' && NO_APARELHO.every(x => c.noAparelho.includes(x.id)),
    },
  ],
};

export const metasDoCadernoDaCcMb005 = (licao: LicaoDoCadernoDaCcMb005) => METAS[licao];

/** A proposta como a solução de referência a escreve: as Saídas do clube. */
export const PROPOSTA_DAS_SAIDAS: PropostaDeAplicativo = {
  problema: 'O clube decide a saída de cada feriado na última hora, e ninguém lembra o que foi combinado. O aplicativo mostra os feriados do ano e guarda o que a unidade combinou para cada um.',
  publico: 'Os conselheiros e os desbravadores do Clube Pioneiros',
  telas: [
    { id: 't1', nome: 'Feriados', mostra: 'A lista dos feriados do ano', leva: ['t2', 't3', 't4'], recebe: '' },
    { id: 't2', nome: 'Feriado', mostra: 'O dia, a data e a anotação de um feriado', leva: [], recebe: 'o feriado tocado' },
    { id: 't3', nome: 'Anotações', mostra: 'Os feriados que já têm alguma anotação', leva: [], recebe: '' },
    { id: 't4', nome: 'Sobre', mostra: 'De onde vêm os feriados do aplicativo', leva: [], recebe: '' },
  ],
  fonteExterna: 'A lista de feriados da BrasilAPI',
  recurso: 'notificacao',
  permissoes: [
    { id: 'internet', tela: 't1', justificativa: 'Para buscar a lista de feriados na BrasilAPI.' },
    { id: 'notificacao', tela: 't2', justificativa: 'Para avisar a unidade do que combinou para o feriado.' },
  ],
  aprovadaEm: null,
  devolvida: null,
};
