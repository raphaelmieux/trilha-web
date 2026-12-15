/**
 * A API de inscrições da associação, que o fluxo de dados da CC-BE006 coleta.
 *
 * A modalidade Dados pede um fluxo que **colete de fora**, trate, guarde e
 * publique (requisito 3.2), e a fonte de fora é esta: as inscrições do
 * campori, pedidas pela secretaria de cada clube à associação. O endereço é
 * `api.associacao.example`, num domínio reservado — não há associação de
 * verdade por trás dele, e o nome não deixa a lição parecer o sistema de
 * alguém.
 *
 * ── O que ela tem de propósito ───────────────────────────────────────────
 * - **Página.** Vinte inscrições por vez, com `total_paginas` na resposta.
 *   Quem lê só a primeira coleta um terço do clube e nada avisa.
 * - **A mesma inscrição em duas páginas.** Uma inscrição nova entrou enquanto
 *   se paginava, e a última da primeira página volta como primeira da
 *   segunda. É como paginação por posição se comporta de verdade, e é o
 *   duplicado que o tratamento tem de tirar.
 * - **A unidade escrita de cinco jeitos** — "Falcão", "falcao", "FALCÃO ",
 *   " Falcão", "Falcao" —, porque cada clube digita no formulário.
 * - **A idade às vezes texto, às vezes nula**, e **a data em dois formatos**.
 * - **Um token por clube.** Sem ele, 401; com o de outro clube, as
 *   inscrições do outro clube. É por aí que a conferência troca os dados: o
 *   token que ela põe no ambiente é o de outro clube, e quem escreveu o
 *   relatório à mão, ou o token no código, erra.
 *
 * As respostas são calculadas, e não lidas da rede: a conferência não pode
 * depender do Wi-Fi do computador do clube, e o fluxo tem de poder falhar
 * quando a lição manda, e não quando o roteador quer. É a decisão da
 * BrasilAPI guardada.
 */

export const HOST_DA_ASSOCIACAO = 'api.associacao.example';
export const ENDERECO_DAS_INSCRICOES = `https://${HOST_DA_ASSOCIACAO}/v1/campori/inscricoes`;

/** O token do Clube Pioneiros, que a associação mandou por e-mail. */
export const TOKEN_DO_CLUBE = 'pioneiros-7f3a9c2e';
/** O token que a conferência põe no ambiente: é o de outro clube, com outras inscrições. */
export const TOKEN_DA_CONFERENCIA = 'sentinelas-41d8b06f';

export const POR_PAGINA = 20;

/** As unidades como o clube as escreve no cadastro: é para estas que o tratamento leva as variações. */
export const UNIDADES = ['Águia', 'Arara', 'Falcão', 'Onça', 'Tucano'] as const;

/** Uma inscrição como a associação a manda, sem tratamento nenhum. */
export interface InscricaoCrua {
  id: string;
  nome: string;
  idade: number | string | null;
  unidade: string;
  pagou: boolean;
  inscrito_em: string;
}

/** A mesma inscrição, como o tratamento tem de deixá-la. */
export interface InscricaoTratada {
  id: string;
  nome: string;
  idade: number | null;
  unidade: (typeof UNIDADES)[number];
  pagou: boolean;
  inscrito_em: string;
}

const NOMES_DOS_PIONEIROS = [
  'Ana Clara Ribeiro', 'Bruno Tavares', 'Carla Menezes', 'Davi Lacerda', 'Eduarda Pinto', 'Felipe Andrade',
  'Gabriela Souto', 'Heitor Campos', 'Isabela Freitas', 'João Victor Alves', 'Kaique Moreira', 'Larissa Duarte',
  'Mateus Correia', 'Natália Brandão', 'Otávio Lima', 'Pietra Nogueira', 'Rafael Coutinho', 'Sofia Barreto',
  'Tiago Fonseca', 'Valentina Rocha', 'Arthur Peixoto', 'Beatriz Vieira', 'Caio Rezende', 'Daniela Prado',
  'Enzo Cardoso', 'Fernanda Teles', 'Gustavo Pires', 'Helena Macedo', 'Igor Sampaio', 'Júlia Cavalcanti',
  'Leonardo Dias', 'Manuela Farias', 'Nicolas Torres', 'Olívia Batista', 'Pedro Aguiar', 'Rebeca Antunes',
  'Samuel Bezerra', 'Tainá Guimarães', 'Vitor Matos', 'Yasmin Rangel', 'Lucas Siqueira', 'Mariana Leal',
  'Rodrigo Valente', 'Lívia Cordeiro', 'Henrique Barros', 'Alice Monteiro',
];

const NOMES_DOS_SENTINELAS = [
  'Adriana Queiroz', 'Benício Lopes', 'Cecília Amaral', 'Diego Rocha', 'Elisa Martins', 'Fábio Neves',
  'Giovana Pacheco', 'Hugo Salgado', 'Iara Mendonça', 'Joaquim Brito', 'Kelly Arruda', 'Lorenzo Paiva',
  'Melissa Toledo', 'Noah Figueiredo', 'Paula Esteves', 'Quintino Reis', 'Renata Sales', 'Saulo Viana',
  'Talita Moura', 'Ulisses Garcia', 'Vanessa Bastos', 'Wesley Cunha', 'Ximena Faria', 'Yuri Medeiros',
  'Zoe Carvalho', 'André Lustosa', 'Bianca Serra', 'Cauã Ventura', 'Débora Fontes', 'Emanuel Saraiva',
  'Flávia Rios',
];

/* A unidade escrita de cinco jeitos, em rodízio. */
function unidadeComoDigitada(canonica: string, i: number): string {
  const sem = canonica.normalize('NFD').replace(/\p{M}/gu, '');
  switch (i % 5) {
    case 0: return canonica;
    case 1: return sem.toLowerCase();
    case 2: return `${canonica.toUpperCase()} `;
    case 3: return ` ${canonica}`;
    default: return sem;
  }
}

/* A data do formulário: em dois formatos, conforme o aparelho de quem inscreveu. */
function dataComoDigitada(iso: string, i: number): string {
  if (i % 3 !== 2) return iso;
  const [a, m, d] = iso.split('-');
  return `${d}/${m}/${a}`;
}

function montar(prefixo: string, nomes: string[], semente: number): { cruas: InscricaoCrua[]; tratadas: InscricaoTratada[] } {
  const cruas: InscricaoCrua[] = [];
  const tratadas: InscricaoTratada[] = [];
  nomes.forEach((nome, i) => {
    const id = `${prefixo}-${String(i + 1).padStart(4, '0')}`;
    const unidade = UNIDADES[(i * 3 + semente) % UNIDADES.length];
    const anos = 10 + ((i * 7 + semente) % 6);
    const idade: number | null = i % 17 === 9 ? null : anos;
    const dia = 1 + ((i * 5 + semente) % 28);
    const mes = 2 + (i % 3);
    const iso = `2027-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
    const pagou = (i + semente) % 4 !== 0;
    cruas.push({
      id, nome,
      idade: idade === null ? null : i % 7 === 3 ? String(idade) : idade,
      unidade: unidadeComoDigitada(unidade, i),
      pagou,
      inscrito_em: dataComoDigitada(iso, i),
    });
    tratadas.push({ id, nome, idade, unidade, pagou, inscrito_em: iso });
  });
  return { cruas, tratadas };
}

const PIONEIROS = montar('PIO', NOMES_DOS_PIONEIROS, 0);
const SENTINELAS = montar('SEN', NOMES_DOS_SENTINELAS, 2);

export interface ClubeDaAssociacao {
  nome: string;
  token: string;
  /** As inscrições como a associação as guarda, sem repetição. */
  cruas: InscricaoCrua[];
  /** O que o tratamento tem de entregar, na mesma ordem. */
  tratadas: InscricaoTratada[];
}

export const CLUBES: ClubeDaAssociacao[] = [
  { nome: 'Clube Pioneiros', token: TOKEN_DO_CLUBE, ...PIONEIROS },
  { nome: 'Clube Sentinelas', token: TOKEN_DA_CONFERENCIA, ...SENTINELAS },
];

/**
 * As páginas como a API as manda. A segunda página começa pela última da
 * primeira: a inscrição que entrou durante a paginação empurrou todas uma
 * posição para a frente.
 */
export function paginasDo(clube: ClubeDaAssociacao): InscricaoCrua[][] {
  const r: InscricaoCrua[][] = [];
  const todas = clube.cruas;
  r.push(todas.slice(0, POR_PAGINA));
  for (let inicio = POR_PAGINA - 1; inicio < todas.length; inicio += POR_PAGINA) r.push(todas.slice(inicio, inicio + POR_PAGINA));
  return r.filter(p => p.length > 0);
}

/** Quantas inscrições chegam somando todas as páginas, repetida inclusive. */
export const totalCruoDo = (clube: ClubeDaAssociacao) => paginasDo(clube).reduce((n, p) => n + p.length, 0);

export interface RespostaDaAssociacao { status: number; corpo: unknown }

/** Responde a um pedido à associação, ou `null` quando o endereço não é dela. */
export function respostaDaAssociacao(href: string, metodo: string, cabecalhos: [string, string][]): RespostaDaAssociacao | null {
  const url = new URL(href);
  if (url.hostname !== HOST_DA_ASSOCIACAO) return null;
  if (url.pathname.replace(/\/+$/, '') !== '/v1/campori/inscricoes') return { status: 404, corpo: { erro: 'endereço não encontrado' } };
  if (metodo !== 'GET') return { status: 405, corpo: { erro: 'só GET' } };
  const auth = cabecalhos.find(([k]) => k.toLowerCase() === 'authorization')?.[1] ?? '';
  const token = /^Bearer\s+(.+)$/i.exec(auth.trim())?.[1]?.trim() ?? '';
  if (!token) return { status: 401, corpo: { erro: 'token ausente: mande Authorization: Bearer <token>' } };
  const clube = CLUBES.find(c => c.token === token);
  if (!clube) return { status: 401, corpo: { erro: 'token inválido' } };
  const paginas = paginasDo(clube);
  const pedida = url.searchParams.get('pagina');
  const pagina = pedida === null ? 1 : Number(pedida);
  if (!Number.isInteger(pagina) || pagina < 1) return { status: 400, corpo: { erro: 'pagina tem de ser um inteiro a partir de 1' } };
  return {
    status: 200,
    corpo: {
      clube: clube.nome,
      evento: 'campori-2027',
      pagina,
      por_pagina: POR_PAGINA,
      total_paginas: paginas.length,
      inscricoes: paginas[pagina - 1] ?? [],
    },
  };
}
