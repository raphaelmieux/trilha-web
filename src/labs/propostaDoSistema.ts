/**
 * As duas lições da CC-SI005 que nenhum programa tem onde guardar: a
 * proposta e a apresentação.
 *
 * ── Por que são tela da plataforma ───────────────────────────────────────
 * Os requisitos 3 a 7 acontecem no editor e no terminal, e as lições deles
 * abrem no laboratório da linguagem escolhida. O 2 e o 8 não: uma proposta se
 * escreve para o examinador, e uma apresentação se planeja para quinze
 * minutos. É a regra do caderno da CC006 e da CC-BE006, pelo motivo escrito
 * lá.
 *
 * ── A justificativa é do problema, e não da pessoa ───────────────────────
 * O requisito 2 pede por que o problema exige uma linguagem de sistema:
 * desempenho, memória, concorrência ou acesso ao aparelho. "É a linguagem que
 * eu sei" responde outra pergunta — por que esta das três, e não por que uma
 * das três —, e é a primeira resposta em que todo mundo pensa. Ela está na
 * lista, junto de "é a mais usada", para a proposta poder devolvê-las.
 *
 * ── A medição roda na frente do examinador ───────────────────────────────
 * O requisito 8 diz "executando a medição de desempenho durante a
 * apresentação". A tabela pronta, a captura de tela e o executável de
 * depuração (que compila mais depressa) aparecem como opções porque são o que
 * se faz quando o tempo aperta, e nenhuma é a medição acontecendo.
 */

import { palavrasDe } from './projetoDeDesign';
import type { LinguagemDoSistema } from './buscaDoSistema';

export type LicaoDoCadernoDaCcSi005 = 'proposta' | 'apresentacao';

export const LINGUAGENS_DA_PROPOSTA: { id: LinguagemDoSistema; nome: string; vereda: string }[] = [
  { id: 'cpp', nome: 'C++', vereda: 'CC-SI002' },
  { id: 'go', nome: 'Go', vereda: 'CC-SI003' },
  { id: 'rust', nome: 'Rust', vereda: 'CC-SI004' },
];

/** O dia em que o examinador aprova: véspera do primeiro commit da história da busca. */
export const HOJE_DA_PROPOSTA_DO_SISTEMA = '2026-12-13';

/**
 * As razões que se dão, e o vocabulário com que a justificativa as nomeia. As
 * duas últimas não são do problema: são da pessoa, ou da moda.
 */
export const MOTIVOS = [
  { id: 'desempenho', nome: 'Desempenho: o programa precisa responder depressa', vale: true, fala: /r[aá]pid|depressa|tempo|lent|velocid|desempenho|µs|milissegund|segund/i },
  { id: 'memoria', nome: 'Memória: o programa precisa caber em pouca memória', vale: true, fala: /mem[oó]ria|bytes|KiB|MiB|ocupa|caber/i },
  { id: 'concorrencia', nome: 'Concorrência: o programa faz várias coisas ao mesmo tempo', vale: true, fala: /ao mesmo tempo|paralel|rotina|thread|n[uú]cleo|concorr/i },
  { id: 'hardware', nome: 'Acesso ao aparelho: o programa fala com um dispositivo', vale: true, fala: /hardware|dispositivo|sensor|placa|porta serial|driver|aparelho/i },
  { id: 'conhecida', nome: 'É a linguagem que eu já sei', vale: false, fala: /$^/ },
  { id: 'moda', nome: 'É a linguagem mais usada hoje', vale: false, fala: /$^/ },
] as const;

export type Motivo = (typeof MOTIVOS)[number]['id'];

export interface PropostaDoSistema {
  linguagem: LinguagemDoSistema | null;
  problema: string;
  motivos: Motivo[];
  justificativa: string;
  aprovadaEm: string | null;
  devolvida: string | null;
}

export const PROPOSTA_DO_SISTEMA_EM_BRANCO: PropostaDoSistema = {
  linguagem: null, problema: '', motivos: [], justificativa: '', aprovadaEm: null, devolvida: null,
};

export const PALAVRAS_DO_PROBLEMA_DO_SISTEMA = 12;
export const PALAVRAS_DA_JUSTIFICATIVA = 15;

/** A justificativa diz, com palavras dela, ao menos uma das razões marcadas que valem. */
export function justificativaDiz(p: PropostaDoSistema): boolean {
  const marcadas = MOTIVOS.filter(m => m.vale && p.motivos.includes(m.id));
  return palavrasDe(p.justificativa).length >= PALAVRAS_DA_JUSTIFICATIVA && marcadas.some(m => m.fala.test(p.justificativa));
}

/** O que falta na proposta, nas palavras de quem a devolve. Vazio é completa. */
export function faltasDaPropostaDoSistema(p: PropostaDoSistema, liberadas: LinguagemDoSistema[]): string[] {
  const faltas: string[] = [];
  const l = LINGUAGENS_DA_PROPOSTA.find(x => x.id === p.linguagem);
  if (!l) faltas.push('Falta dizer em que linguagem vai ser: C++, Go ou Rust.');
  else if (!liberadas.includes(l.id)) faltas.push(`${l.nome} pede a ${l.vereda}, e ela não está concluída.`);
  if (palavrasDe(p.problema).length < PALAVRAS_DO_PROBLEMA_DO_SISTEMA) faltas.push('O problema precisa dizer o que acontece hoje, e o que o programa resolve.');
  const invalidas = MOTIVOS.filter(m => !m.vale && p.motivos.includes(m.id));
  if (invalidas.length) faltas.push(`"${invalidas[0].nome}" responde por que esta linguagem, e não por que o problema pede uma linguagem de sistema: diga o que ele exige — tempo, memória, várias coisas ao mesmo tempo, ou o aparelho.`);
  if (!MOTIVOS.some(m => m.vale && p.motivos.includes(m.id))) faltas.push('Falta marcar o que o problema exige de uma linguagem de sistema.');
  else if (!justificativaDiz(p)) faltas.push(`A justificativa precisa explicar, em pelo menos ${PALAVRAS_DA_JUSTIFICATIVA} palavras, a razão marcada: quanto tempo, quanta memória, o que acontece ao mesmo tempo, ou que aparelho.`);
  return faltas;
}

export function enviarPropostaDoSistema(p: PropostaDoSistema, liberadas: LinguagemDoSistema[], hoje: string): PropostaDoSistema {
  const faltas = faltasDaPropostaDoSistema(p, liberadas);
  if (faltas.length) return { ...p, devolvida: faltas.join(' ') };
  return { ...p, aprovadaEm: p.aprovadaEm ?? hoje, devolvida: null };
}

/* ── A apresentação, que é o requisito 8 ──────────────────────────────────── */

export type ParteDaApresentacaoDoSistema = 'problema' | 'demonstracao' | 'medicao' | 'perguntas';

export const PARTES_DA_APRESENTACAO_DO_SISTEMA: { id: ParteDaApresentacaoDoSistema; nome: string; obrigatoria: boolean }[] = [
  { id: 'problema', nome: 'O problema, e por que ele pede uma linguagem de sistema', obrigatoria: true },
  { id: 'demonstracao', nome: 'O programa rodando: as opções, o arquivo e o erro tratado', obrigatoria: true },
  { id: 'medicao', nome: 'A medição, rodada na hora, contra a versão em Python', obrigatoria: true },
  { id: 'perguntas', nome: 'Perguntas do examinador', obrigatoria: false },
];

export const MINUTOS_DA_APRESENTACAO_DO_SISTEMA = 15;
/** Compilar a versão otimizada e rodar as duas, com a memória, não cabe em menos. */
export const MINUTOS_DA_MEDICAO = 3;

export type RoteiroDoSistema = Partial<Record<ParteDaApresentacaoDoSistema, number>>;

export const minutosDoRoteiroDoSistema = (r: RoteiroDoSistema) => Object.values(r).reduce<number>((s, m) => s + (m ?? 0), 0);

export const roteiroDoSistemaCabe = (r: RoteiroDoSistema) =>
  minutosDoRoteiroDoSistema(r) <= MINUTOS_DA_APRESENTACAO_DO_SISTEMA
  && PARTES_DA_APRESENTACAO_DO_SISTEMA.every(p => !p.obrigatoria || (r[p.id] ?? 0) > 0)
  && (r.medicao ?? 0) >= MINUTOS_DA_MEDICAO;

export const COMO_MOSTRAR = [
  { id: 'ao-vivo', nome: 'Compilar e rodar as duas versões na frente do examinador, com os mesmos arquivos', vale: true },
  { id: 'tabela', nome: 'Mostrar a tabela do MEDICAO.md, preenchida em casa', vale: false },
  { id: 'captura', nome: 'Mostrar a captura de tela da medição feita antes', vale: false },
  { id: 'depuracao', nome: 'Rodar a versão sem otimização, que compila mais depressa', vale: false },
] as const;

export type ComoMostrar = (typeof COMO_MOSTRAR)[number]['id'];

/**
 * Os comandos que se vão digitar na apresentação: a versão otimizada
 * compilada, o executável dela e o busca.py, com os mesmos arquivos. Sem o
 * otimizado, a comparação é contra a mão amarrada; sem o Python, não há com
 * o que comparar.
 */
export function comandosDaMedicao(texto: string): string | null {
  const linhas = texto.split('\n').map(l => l.trim()).filter(Boolean);
  if (!linhas.some(l => /g\+\+[^\n]*-O2|\bgo build\b|cargo build[^\n]*--release/.test(l))) return 'Falta o comando que compila a versão otimizada: g++ com -O2, go build ou cargo build --release.';
  if (!linhas.some(l => /(^|\s)(\.\/busca|\.\/target\/release\/busca)\b/.test(l))) return 'Falta o comando que roda o executável otimizado.';
  if (!linhas.some(l => /\bpython3?\s+busca\.py\b/.test(l))) return 'Falta o comando que roda a versão em Python.';
  const arquivos = linhas.filter(l => /busca(\.py)?\b/.test(l) && /--arquivo/.test(l)).map(l => /--arquivo\s+(\S+)/.exec(l)?.[1]);
  if (new Set(arquivos).size > 1) return 'As duas versões precisam rodar com o mesmo arquivo de fichas, senão a comparação não compara nada.';
  return null;
}

export const PALAVRAS_DA_LEITURA = 15;

/**
 * O que o número mostra: quantas vezes, de tempo e de memória, e por quê. Sem
 * o porquê, a razão é um número que muda no computador seguinte e ninguém
 * sabe dizer de onde ele vem.
 */
export const leituraExplicada = (t: string) =>
  palavrasDe(t).length >= PALAVRAS_DA_LEITURA
  && /vezes/i.test(t)
  && /mem[oó]ria|KiB|MiB|bytes/i.test(t)
  && /compil|interpret|tabela|estrutura|dispers|m[aá]quina/i.test(t);

export interface ContextoDoCadernoDaCcSi005 {
  proposta: PropostaDoSistema;
  /** As linguagens cujas veredas a pessoa concluiu: o requisito 1. */
  liberadas: LinguagemDoSistema[];
  /** Começou a programar antes de a proposta voltar aprovada — o campo da CC006. */
  comecouAntes: boolean;
  roteiro: RoteiroDoSistema;
  comoMostrar: ComoMostrar | null;
  comandos: string;
  leitura: string;
}

export const contextoDoCadernoDaCcSi005 = (liberadas: LinguagemDoSistema[] = ['cpp', 'go', 'rust']): ContextoDoCadernoDaCcSi005 => ({
  proposta: PROPOSTA_DO_SISTEMA_EM_BRANCO,
  liberadas,
  comecouAntes: false,
  roteiro: {},
  comoMostrar: null,
  comandos: '',
  leitura: '',
});

export interface MetaDoCadernoDaCcSi005 {
  id: string;
  titulo: string;
  detalhe: string;
  onde: string;
  passos: string[];
  feita: (c: ContextoDoCadernoDaCcSi005) => boolean;
}

const METAS: Record<LicaoDoCadernoDaCcSi005, MetaDoCadernoDaCcSi005[]> = {
  proposta: [
    {
      id: 'linguagem',
      titulo: 'Escolher a linguagem',
      detalhe: 'C++, Go ou Rust, conforme a vereda que você concluiu.',
      onde: 'Na proposta',
      passos: [
        'O C++ pede a CC-SI002, o Go a CC-SI003 e o Rust a CC-SI004.',
        'Escolha a linguagem cuja vereda você já concluiu.',
      ],
      feita: c => !!c.proposta.linguagem && c.liberadas.includes(c.proposta.linguagem),
    },
    {
      id: 'problema',
      titulo: 'Dizer o problema',
      detalhe: 'O que acontece hoje, e o que o programa resolve.',
      onde: 'Na proposta',
      passos: [
        'Conte o que acontece hoje: quem procura as fichas, quantas são, quanto demora.',
        `E o que o programa muda. Pelo menos ${PALAVRAS_DO_PROBLEMA_DO_SISTEMA} palavras.`,
      ],
      feita: c => palavrasDe(c.proposta.problema).length >= PALAVRAS_DO_PROBLEMA_DO_SISTEMA,
    },
    {
      id: 'justificativa',
      titulo: 'Justificar por que uma linguagem de sistema',
      detalhe: 'O que o problema exige: tempo, memória, várias coisas ao mesmo tempo, ou o aparelho.',
      onde: 'Na justificativa',
      passos: [
        'Marque o que o problema exige. "É a linguagem que eu sei" e "é a mais usada" falam de você, e não do problema.',
        `Explique a razão marcada, com pelo menos ${PALAVRAS_DA_JUSTIFICATIVA} palavras: quanto tempo, quanta memória, o que acontece ao mesmo tempo.`,
      ],
      feita: c => !MOTIVOS.some(m => !m.vale && c.proposta.motivos.includes(m.id)) && justificativaDiz(c.proposta),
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
      detalhe: 'O problema, o programa rodando e a medição, com os minutos de cada parte.',
      onde: 'No roteiro',
      passos: [
        'Dê minutos a cada parte. As três primeiras precisam de algum tempo.',
        `A medição leva pelo menos ${MINUTOS_DA_MEDICAO}: compilar a versão otimizada e rodar as duas, com a memória.`,
        `A soma não passa de ${MINUTOS_DA_APRESENTACAO_DO_SISTEMA}.`,
      ],
      feita: c => roteiroDoSistemaCabe(c.roteiro),
    },
    {
      id: 'medicao-ao-vivo',
      titulo: 'Planejar a medição rodando na hora',
      detalhe: 'O requisito pede executar a medição durante a apresentação.',
      onde: 'Na medição',
      passos: [
        'Escolha rodar as duas versões na frente do examinador. A tabela pronta e a captura não são a medição acontecendo.',
        'Escreva os comandos, um por linha: o que compila a versão otimizada, o que roda o executável, e o python busca.py.',
        'Os dois com o mesmo --arquivo.',
      ],
      feita: c => COMO_MOSTRAR.some(x => x.id === c.comoMostrar && x.vale) && comandosDaMedicao(c.comandos) === null,
    },
    {
      id: 'leitura-da-medicao',
      titulo: 'Dizer o que o número mostra',
      detalhe: 'Quantas vezes, de tempo e de memória, e por quê.',
      onde: 'Na medição',
      passos: [
        'Diga quantas vezes uma versão é mais rápida que a outra, e a memória das duas.',
        'E por quê: o compilado contra o interpretado, a tabela de dispersão.',
        `Pelo menos ${PALAVRAS_DA_LEITURA} palavras.`,
      ],
      feita: c => leituraExplicada(c.leitura),
    },
  ],
};

export const metasDoCadernoDaCcSi005 = (licao: LicaoDoCadernoDaCcSi005) => METAS[licao];

/** A proposta como a solução de referência a escreve. */
export const PROPOSTA_DO_SISTEMA_DE_REFERENCIA: PropostaDoSistema = {
  linguagem: 'go',
  problema: 'No campori, a secretaria procura cada desbravador numa planilha de mil e quinhentas fichas, e a fila da entrada para enquanto isso.',
  motivos: ['desempenho', 'memoria'],
  justificativa: 'A busca roda no computador velho da entrada, com pouca memória, e precisa responder em menos de um segundo para centenas de nomes seguidos.',
  aprovadaEm: null,
  devolvida: null,
};

/** A apresentação como a solução de referência a planeja. */
export const APRESENTACAO_DO_SISTEMA_DE_REFERENCIA = {
  roteiro: { problema: 2, demonstracao: 5, medicao: 5, perguntas: 3 } as RoteiroDoSistema,
  comoMostrar: 'ao-vivo' as ComoMostrar,
  comandos: 'go build\n./busca --arquivo fichas.csv --consultas nomes.txt\npython busca.py --arquivo fichas.csv --consultas nomes.txt\npython busca.py --arquivo fichas.csv --consultas nomes.txt --memoria',
  leitura: 'A busca em Go procura umas vinte vezes mais depressa e ocupa menos memória que a em Python, porque é compilada e a tabela de dispersão olha só um balde.',
};
