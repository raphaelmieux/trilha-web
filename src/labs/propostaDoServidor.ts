/**
 * As duas lições da CC-BE006 que nenhum programa tem onde guardar: a
 * proposta e a apresentação.
 *
 * ── Por que são tela da plataforma ───────────────────────────────────────
 * Os requisitos 3 a 6 acontecem em programas — o editor, o terminal, o
 * cliente de testes —, e as lições deles abrem no laboratório da linguagem
 * escolhida. O 2 e o 7 não: uma proposta se escreve para o examinador, e uma
 * apresentação se planeja para quinze minutos. É a regra do caderno da CC006,
 * da CC-FE007 e da CC-MB005, pelo motivo escrito lá. E elas não dependem da
 * linguagem: o caderno é o mesmo para quem escreve em Node, em C#, em Java,
 * com pandas ou em R.
 *
 * ── A modalidade é a da vereda que a pessoa fez ─────────────────────────
 * O requisito 1 amarra a modalidade a uma das veredas anteriores: o Serviço
 * pede a CC-BE001, a CC-BE002 ou a CC-BE003, e os Dados pedem a CC-BE004 ou a
 * CC-BE005. A proposta só aceita a modalidade cuja vereda está concluída — o
 * caderno recebe quais estão liberadas, e a escolha que não está fica
 * vermelha com o nome das veredas que faltam.
 *
 * ── A origem decide a modalidade, e não o contrário ─────────────────────
 * Um serviço recebe o dado de quem o usa, pelas rotas; um fluxo de dados o
 * busca numa fonte de fora. Uma planilha que alguém do clube digita não é
 * nenhuma das duas, e é a primeira coisa em que todo mundo pensa. A origem é
 * uma escolha, e não só um texto, para a proposta poder dizer isso.
 */

import { palavrasDe, publicoDefinido } from './projetoDeDesign';

export type LicaoDoCadernoDaCcBe006 = 'proposta' | 'apresentacao';
export type ModalidadeDoServidor = 'servico' | 'dados';

export const MODALIDADES: { id: ModalidadeDoServidor; nome: string; descricao: string; veredas: string[] }[] = [
  { id: 'servico', nome: 'Serviço', descricao: 'Uma API que recebe pedidos, guarda num banco e responde com o código de status certo.', veredas: ['CC-BE001', 'CC-BE002', 'CC-BE003'] },
  { id: 'dados', nome: 'Dados', descricao: 'Um fluxo que busca dados numa fonte de fora, trata, guarda num banco e publica um relatório.', veredas: ['CC-BE004', 'CC-BE005'] },
];

/** O dia em que o examinador aprova: véspera do primeiro commit da história do projeto. */
export const HOJE_DA_PROPOSTA_DO_SERVIDOR = '2026-12-06';

export const ORIGENS = [
  { id: 'quem-usa', nome: 'Quem usa o sistema manda, pelas rotas', serve: 'servico' },
  { id: 'fonte-externa', nome: 'Um serviço de outra organização, que responde pela rede', serve: 'dados' },
  { id: 'digitada', nome: 'Uma planilha que alguém do clube digita', serve: null },
] as const;

export type Origem = (typeof ORIGENS)[number]['id'];

export interface PropostaDoServidor {
  modalidade: ModalidadeDoServidor | null;
  problema: string;
  origem: Origem | null;
  /** A origem com nome: quem manda, ou qual serviço de fora. */
  origemDescrita: string;
  /** Quem consome o resultado: a secretaria, as famílias, o site do clube. */
  consumidor: string;
  aprovadaEm: string | null;
  devolvida: string | null;
}

export const PROPOSTA_EM_BRANCO: PropostaDoServidor = {
  modalidade: null, problema: '', origem: null, origemDescrita: '', consumidor: '', aprovadaEm: null, devolvida: null,
};

export const PALAVRAS_DO_PROBLEMA = 12;
export const PALAVRAS_DA_ORIGEM = 5;

/** A origem serve à modalidade escolhida? */
export const origemServe = (p: PropostaDoServidor) =>
  !!p.modalidade && ORIGENS.find(o => o.id === p.origem)?.serve === p.modalidade;

/** O que falta na proposta, nas palavras de quem a devolve. Vazio é completa. */
export function faltasDaProposta(p: PropostaDoServidor, liberadas: ModalidadeDoServidor[]): string[] {
  const faltas: string[] = [];
  const modalidade = MODALIDADES.find(m => m.id === p.modalidade);
  if (!modalidade) faltas.push('Falta escolher a modalidade: Serviço ou Dados.');
  else if (!liberadas.includes(modalidade.id)) faltas.push(`A modalidade ${modalidade.nome} pede ${modalidade.veredas.join(', ')}: conclua uma delas antes.`);
  if (palavrasDe(p.problema).length < PALAVRAS_DO_PROBLEMA) faltas.push('O problema precisa dizer o que acontece hoje, e o que o projeto muda.');
  if (!p.origem) faltas.push('Falta dizer de onde vêm os dados.');
  else if (p.origem === 'digitada') faltas.push('Uma planilha digitada à mão não é a origem de nenhuma das duas modalidades: um serviço recebe pelas rotas, e um fluxo busca numa fonte de fora.');
  else if (!origemServe(p)) faltas.push(`A origem escolhida não é a de ${modalidade?.nome ?? 'nenhuma modalidade'}: um serviço recebe de quem o usa, e um fluxo busca numa fonte de fora.`);
  if (palavrasDe(p.origemDescrita).length < PALAVRAS_DA_ORIGEM) faltas.push('A origem precisa de nome: quem manda os dados, ou qual serviço de fora os entrega.');
  if (!publicoDefinido(p.consumidor)) faltas.push('Quem consome o resultado precisa ser gente ou sistema de verdade, e não "todo mundo".');
  return faltas;
}

export function enviarProposta(p: PropostaDoServidor, liberadas: ModalidadeDoServidor[], hoje: string): PropostaDoServidor {
  const faltas = faltasDaProposta(p, liberadas);
  if (faltas.length) return { ...p, devolvida: faltas.join(' ') };
  return { ...p, aprovadaEm: p.aprovadaEm ?? hoje, devolvida: null };
}

/* ── A apresentação, que é o requisito 7 ──────────────────────────────────── */

export type ParteDaApresentacao = 'problema' | 'demonstracao' | 'falha' | 'perguntas';

export const PARTES_DA_APRESENTACAO: { id: ParteDaApresentacao; nome: string; obrigatoria: boolean }[] = [
  { id: 'problema', nome: 'O problema e quem consome o resultado', obrigatoria: true },
  { id: 'demonstracao', nome: 'O projeto funcionando', obrigatoria: true },
  { id: 'falha', nome: 'A falha provocada e como o sistema reagiu', obrigatoria: true },
  { id: 'perguntas', nome: 'Perguntas do examinador', obrigatoria: false },
];

export const MINUTOS_DA_APRESENTACAO = 15;

export type Roteiro = Partial<Record<ParteDaApresentacao, number>>;

export const minutosDoRoteiro = (r: Roteiro) => Object.values(r).reduce<number>((s, m) => s + (m ?? 0), 0);

export const roteiroCabe = (r: Roteiro) =>
  minutosDoRoteiro(r) <= MINUTOS_DA_APRESENTACAO && PARTES_DA_APRESENTACAO.every(p => !p.obrigatoria || (r[p.id] ?? 0) > 0);

/** O projeto funcionando leva a maior fatia: a falha só ensina alguma coisa depois de se ver o que ela interrompe. */
export const demonstracaoNoCentro = (r: Roteiro) =>
  (r.demonstracao ?? 0) > 0 && PARTES_DA_APRESENTACAO.every(p => p.id === 'demonstracao' || (r[p.id] ?? 0) <= (r.demonstracao ?? 0));

/**
 * A falha que se provoca. O requisito pede uma deliberada, durante a
 * demonstração, e a explicação de como o sistema reagiu: desligar o servidor
 * não tem reação nenhuma para explicar — ele só some —, e o vídeo gravado não
 * é provocado durante coisa nenhuma.
 */
export const FALHAS = [
  { id: 'rede', nome: 'Tirar a internet, ou o serviço de fora, no meio da demonstração', vale: true },
  { id: 'entrada', nome: 'Mandar um dado errado: a data que não existe, a vaga escrita como texto', vale: true },
  { id: 'desligar', nome: 'Desligar o servidor, ou fechar o terminal', vale: false },
  { id: 'video', nome: 'Mostrar um vídeo, gravado antes, com a falha acontecendo', vale: false },
] as const;

export type FalhaProvocada = (typeof FALHAS)[number]['id'];

export const PALAVRAS_DE_COMO_PROVOCAR = 6;
export const PALAVRAS_DA_REACAO = 15;

/**
 * A reação explicada diz o que quem usava viu e onde a falha ficou
 * registrada. Sem o log, "deu erro e continuou" é uma afirmação que ninguém
 * na sala pode conferir; sem o que se viu, é um log que ninguém leu.
 */
export const reacaoExplicada = (texto: string) =>
  palavrasDe(texto).length >= PALAVRAS_DA_REACAO
  && /\blog\b|registr/i.test(texto)
  && /\b[45]\d\d\b|mensagem|aviso|continu|relat[oó]rio anterior|última/i.test(texto);

export interface ContextoDoCadernoDaCcBe006 {
  proposta: PropostaDoServidor;
  /** As modalidades cujas veredas a pessoa concluiu: o requisito 1. */
  liberadas: ModalidadeDoServidor[];
  /** Começou a programar antes de a proposta voltar aprovada — o campo da CC006. */
  comecouAntes: boolean;
  roteiro: Roteiro;
  falha: FalhaProvocada | null;
  comoProvocar: string;
  reacao: string;
}

export const contextoDoCadernoDaCcBe006 = (liberadas: ModalidadeDoServidor[] = ['servico', 'dados']): ContextoDoCadernoDaCcBe006 => ({
  proposta: PROPOSTA_EM_BRANCO,
  liberadas,
  comecouAntes: false,
  roteiro: {},
  falha: null,
  comoProvocar: '',
  reacao: '',
});

export interface MetaDoCadernoDaCcBe006 {
  id: string;
  titulo: string;
  detalhe: string;
  onde: string;
  passos: string[];
  feita: (c: ContextoDoCadernoDaCcBe006) => boolean;
}

const METAS: Record<LicaoDoCadernoDaCcBe006, MetaDoCadernoDaCcBe006[]> = {
  proposta: [
    {
      id: 'modalidade',
      titulo: 'Escolher a modalidade',
      detalhe: 'Serviço ou Dados, conforme a vereda que você concluiu.',
      onde: 'Na proposta',
      passos: [
        'O Serviço é uma API, e pede a CC-BE001, a CC-BE002 ou a CC-BE003.',
        'Os Dados são um fluxo que busca, trata e publica, e pedem a CC-BE004 ou a CC-BE005.',
        'Escolha a modalidade cuja vereda você já concluiu.',
      ],
      feita: c => !!c.proposta.modalidade && c.liberadas.includes(c.proposta.modalidade),
    },
    {
      id: 'problema-e-consumidor',
      titulo: 'Dizer o problema e quem consome o resultado',
      detalhe: 'O que acontece hoje, o que o projeto muda, e quem vai usar o que ele entrega.',
      onde: 'Na proposta',
      passos: [
        'No problema, conte o que acontece hoje e o que muda com o projeto.',
        `Escreva pelo menos ${PALAVRAS_DO_PROBLEMA} palavras.`,
        'Em quem consome, diga quem é: a secretaria do clube, o site das famílias, o aplicativo da unidade. "Todo mundo" não vale.',
      ],
      feita: c => palavrasDe(c.proposta.problema).length >= PALAVRAS_DO_PROBLEMA && publicoDefinido(c.proposta.consumidor),
    },
    {
      id: 'origem-dos-dados',
      titulo: 'Dizer de onde vêm os dados',
      detalhe: 'Um serviço recebe de quem o usa; um fluxo busca numa fonte de fora.',
      onde: 'Na proposta',
      passos: [
        'Escolha a origem que serve à sua modalidade: no Serviço, quem usa manda pelas rotas; nos Dados, um serviço de outra organização responde pela rede.',
        'A planilha que alguém digita não é a origem de nenhuma das duas.',
        `Dê nome à origem, com pelo menos ${PALAVRAS_DA_ORIGEM} palavras: quem manda, ou qual serviço de fora.`,
      ],
      feita: c => origemServe(c.proposta) && palavrasDe(c.proposta.origemDescrita).length >= PALAVRAS_DA_ORIGEM,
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
  apresentacao: [
    {
      id: 'cabe-em-quinze',
      titulo: 'Montar um roteiro que cabe em quinze minutos',
      detalhe: 'O problema, o projeto funcionando e a falha provocada, com os minutos de cada parte.',
      onde: 'No roteiro',
      passos: [
        'Dê minutos a cada parte. As três primeiras precisam de algum tempo.',
        `A soma não passa de ${MINUTOS_DA_APRESENTACAO}.`,
        'Nenhuma parte pode ter mais minutos que o projeto funcionando.',
      ],
      feita: c => roteiroCabe(c.roteiro) && demonstracaoNoCentro(c.roteiro),
    },
    {
      id: 'falha-provocada',
      titulo: 'Escolher a falha e como provocá-la',
      detalhe: 'Uma falha de verdade, provocada durante a demonstração, que o sistema trata.',
      onde: 'Na falha',
      passos: [
        'Escolha uma falha que o sistema trata: o serviço de fora caindo, ou um dado errado chegando.',
        'Desligar o servidor não tem reação para explicar, e o vídeo gravado não é provocado na hora.',
        `Escreva como vai provocar, com pelo menos ${PALAVRAS_DE_COMO_PROVOCAR} palavras: o que você vai fazer, e em que momento.`,
      ],
      feita: c => FALHAS.some(f => f.id === c.falha && f.vale) && palavrasDe(c.comoProvocar).length >= PALAVRAS_DE_COMO_PROVOCAR,
    },
    {
      id: 'reacao-explicada',
      titulo: 'Explicar como o sistema reagiu',
      detalhe: 'O que quem usava viu, e onde a falha ficou registrada.',
      onde: 'Na falha',
      passos: [
        'Diga o que quem usava viu: o código de status, a mensagem, o relatório anterior que continuou valendo.',
        'Diga onde a falha ficou registrada: a linha que apareceu no log.',
        `Pelo menos ${PALAVRAS_DA_REACAO} palavras.`,
      ],
      feita: c => FALHAS.some(f => f.id === c.falha && f.vale) && reacaoExplicada(c.reacao),
    },
  ],
};

export const metasDoCadernoDaCcBe006 = (licao: LicaoDoCadernoDaCcBe006) => METAS[licao];

/** A proposta como a solução de referência a escreve, em cada modalidade. */
export const PROPOSTA_DE_REFERENCIA: Record<ModalidadeDoServidor, PropostaDoServidor> = {
  servico: {
    modalidade: 'servico',
    problema: 'As saídas do clube são combinadas por mensagem, e ninguém sabe quantas vagas sobram. A API guarda as saídas e as inscrições, e recusa quem chega depois de as vagas acabarem.',
    origem: 'quem-usa',
    origemDescrita: 'O site do clube, quando um conselheiro cria uma saída ou alguém se inscreve',
    consumidor: 'O site do clube e a secretaria do Clube Pioneiros',
    aprovadaEm: null,
    devolvida: null,
  },
  dados: {
    modalidade: 'dados',
    problema: 'A secretaria copia as inscrições do campori à mão, da página da associação para uma planilha, e erra a unidade. O fluxo busca as inscrições, trata e publica o relatório.',
    origem: 'fonte-externa',
    origemDescrita: 'A API de inscrições do campori, mantida pela associação',
    consumidor: 'A secretaria e os conselheiros do Clube Pioneiros',
    aprovadaEm: null,
    devolvida: null,
  },
};

/** A apresentação como a solução de referência a planeja. */
export const APRESENTACAO_DE_REFERENCIA = {
  roteiro: { problema: 2, demonstracao: 7, falha: 4, perguntas: 2 } as Roteiro,
  falha: 'rede' as FalhaProvocada,
  comoProvocar: 'No meio da demonstração, ligo o modo sem internet e peço a lista de novo.',
  reacao: 'Quem usava recebeu o código 503 com a mensagem de que o serviço de fora não respondeu, e o resto continuou funcionando. A linha da falha apareceu no log, com a hora.',
};
