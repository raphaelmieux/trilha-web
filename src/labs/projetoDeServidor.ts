import type { Pasta } from './nodeSimulado';
import type { PedidoHttp } from './servidorSimulado';
import type { ModoDaRede } from './redeExterna';
import { ehResposta, type Resposta } from './clienteHttp';

/**
 * O projeto de servidor da CC-BE006, na modalidade Serviço: a API das
 * saídas do clube, escrita uma vez e conferida nas três linguagens.
 *
 * ── Uma API, três linguagens ─────────────────────────────────────────────
 * O requisito 1 deixa a pessoa fazer o projeto em Node, em C# ou em Java,
 * conforme a vereda que concluiu, e o dono da plataforma decidiu que as três
 * valem. As tarefas são escritas aqui, uma vez, e falam com a API pelo que
 * ela responde — o código, o corpo, o que ficou no log —, nunca pelo código
 * de uma linguagem: há muitas APIs certas para o mesmo contrato, e o que se
 * confere é o contrato. O passo a passo, esse, é de cada linguagem.
 *
 * ── O contrato ───────────────────────────────────────────────────────────
 * As saídas do clube: `id`, `titulo`, `data` (AAAA-MM-DD), `vagas` e, desde
 * a lição de falha, `feriado`. Sete rotas — listar, buscar, criar,
 * atualizar, apagar, listar os inscritos e inscrever —, uma a mais que as
 * seis do requisito 3.1, porque ver quem se inscreveu é a rota que a pessoa
 * sente falta primeiro. Os códigos são os da CC-BE001: 200, 201, 204, 400,
 * 401, 404, e o 409 da saída lotada, que é conflito com o estado da saída e
 * não erro de quem pediu.
 *
 * ── Cada lição traz a armadilha dela ─────────────────────────────────────
 * A lista escrita na rota, que acerta o clube e erra a variante; a validação
 * que recusa tudo, inclusive o certo; as saídas iniciais duplicadas a cada
 * subida; a chave escrita no código; o `catch` que trata a rede caída e
 * esquece o 503; e o teste que não importa nada do projeto.
 */

export type LinguagemDoServico = 'node' | 'csharp' | 'java';
export type EtapaDoServico = 'comeco' | 'rotas' | 'entrada' | 'banco' | 'acesso' | 'falha' | 'testes';
export type LicaoDeConstrucao = Exclude<EtapaDoServico, 'comeco'>;

export const LICOES_DE_CONSTRUCAO: LicaoDeConstrucao[] = ['rotas', 'entrada', 'banco', 'acesso', 'falha', 'testes'];

const ORDEM: EtapaDoServico[] = ['comeco', ...LICOES_DE_CONSTRUCAO];
/** A etapa de onde a lição parte: a chegada da anterior. */
export const partidaDe = (licao: LicaoDeConstrucao): EtapaDoServico => ORDEM[ORDEM.indexOf(licao) - 1];

export const PORTA_DA_API = 3000;

export interface SaidaInicial { id: number; titulo: string; data: string; vagas: number }

export const SAIDAS_DO_CLUBE: SaidaInicial[] = [
  { id: 1, titulo: 'Acampamento de inverno', data: '2026-07-10', vagas: 30 },
  { id: 2, titulo: 'Trilha do Pico', data: '2026-08-15', vagas: 12 },
  { id: 3, titulo: 'Visita ao museu', data: '2026-05-23', vagas: 2 },
];

/** Outras saídas, de outro clube: quem escreveu a lista do clube à mão acerta a de cima e erra esta. */
export const SAIDAS_DA_VARIANTE: SaidaInicial[] = [
  { id: 1, titulo: 'Campori da associação', data: '2027-04-21', vagas: 60 },
  { id: 2, titulo: 'Caminhada no parque', data: '2027-03-06', vagas: 3 },
  { id: 3, titulo: 'Oficina de nós', data: '2027-02-13', vagas: 15 },
  { id: 4, titulo: 'Feira de especialidades', data: '2027-09-18', vagas: 40 },
];

/** A chave que a referência usa no ambiente. A pessoa escolhe a dela. */
export const CHAVE_DE_EXEMPLO = 'pinheiro-azul-2026';
/** A chave que a conferência põe no ambiente para ver se ela vem mesmo de lá. */
export const CHAVE_DA_CONFERENCIA = 'chave-trocada-na-conferencia';

/* ────────────────────────────────────────────────────────────────────────
   A conferência
   ──────────────────────────────────────────────────────────────────────── */

/** Um pedido da conferência: fixo, ou montado a partir das respostas de antes. */
export type Passo = PedidoHttp | ((anteriores: Resposta[]) => PedidoHttp);

export interface CenarioDoServico {
  id: string;
  /** Sobe com as saídas iniciais da variante, e não as do clube. */
  variante?: boolean;
  /**
   * De onde vem a chave dos pedidos que escrevem. `pessoa`: a que a pessoa
   * configurou no ambiente. `outra`: a conferência troca a do ambiente antes
   * de subir, e é ela que vai nos pedidos. Sem campo: nenhuma.
   */
  chave?: 'pessoa' | 'outra';
  rede?: ModoDaRede;
  pedidos: (chave: string) => Passo[];
  /** Pedidos depois de parar e subir de novo, com o banco e o log da primeira vez. */
  depoisDeReiniciar?: (chave: string) => Passo[];
}

export interface ResultadoDoCenarioDoServico {
  subiu: boolean;
  respostas: Resposta[];
  reinicio: Resposta[];
  /** Os arquivos de log da pasta depois do cenário, juntos. */
  log: string;
  /** O que o servidor escreveu no terminal. */
  saida: string;
  erro: string | null;
  /** A chave que foi nos pedidos. */
  chave: string;
}

/** O servidor de uma linguagem, de pé para a conferência. */
export interface ServidorParaConferir {
  pedir(p: PedidoHttp): Promise<Resposta>;
  /** Para o servidor, e devolve o que precisa sobreviver à próxima subida: o banco e os arquivos. */
  parar(): Promise<unknown>;
  estado(): { saida: string; erro: string | null; vivo: boolean; log: string };
}

/**
 * Como uma linguagem sobe a API para a conferência. `guardado` é o que a
 * subida anterior devolveu ao parar, e `null` na primeira.
 */
export type SubirApi = (o: { variante: boolean; chave?: 'pessoa' | 'outra'; rede: ModoDaRede }, guardado: unknown) =>
  Promise<{ servidor: ServidorParaConferir; chave: string } | { erro: string }>;

interface Subida { subiu: boolean; respostas: Resposta[]; saida: string; erro: string | null; log: string; guardar: unknown; chave: string }

export async function rodarCenarioDoServico(c: CenarioDoServico, subir: SubirApi): Promise<ResultadoDoCenarioDoServico> {
  const opcoes = { variante: !!c.variante, chave: c.chave, rede: c.rede ?? 'normal' as ModoDaRede };
  const uma = async (passos: (chave: string) => Passo[], guardado: unknown): Promise<Subida | { erro: string }> => {
    const s = await subir(opcoes, guardado);
    if ('erro' in s) return { erro: s.erro };
    const subiu = s.servidor.estado().vivo;
    const respostas: Resposta[] = [];
    if (subiu) for (const p of passos(s.chave)) respostas.push(await s.servidor.pedir(typeof p === 'function' ? p(respostas) : p));
    const antes = s.servidor.estado();
    const guardar = await s.servidor.parar();
    const depois = s.servidor.estado();
    return { subiu, respostas, saida: depois.saida || antes.saida, erro: depois.erro ?? antes.erro, log: depois.log || antes.log, guardar, chave: s.chave };
  };
  const semSubir = (erro: string): ResultadoDoCenarioDoServico => ({ subiu: false, respostas: [], reinicio: [], log: '', saida: '', erro, chave: '' });
  const a = await uma(c.pedidos, null);
  if (!('subiu' in a)) return semSubir(a.erro);
  const comum = { respostas: a.respostas, chave: a.chave };
  if (!c.depoisDeReiniciar) return { ...comum, subiu: a.subiu, reinicio: [], log: a.log, saida: a.saida, erro: a.erro };
  const b = await uma(c.depoisDeReiniciar, a.guardar);
  if (!('subiu' in b)) return { ...semSubir(b.erro), ...comum };
  return { ...comum, subiu: a.subiu && b.subiu, reinicio: b.respostas, log: b.log, saida: a.saida + b.saida, erro: a.erro ?? b.erro };
}

/* ── Os pedidos ── */

export function pedidoDaApi(metodo: string, caminho: string, corpo?: unknown, chave = ''): PedidoHttp {
  const texto = corpo === undefined ? '' : typeof corpo === 'string' ? corpo : JSON.stringify(corpo);
  const cab: [string, string][] = [['host', `localhost:${PORTA_DA_API}`], ['accept', 'application/json'], ['user-agent', 'conferencia/1.0']];
  if (texto) cab.push(['content-type', 'application/json'], ['content-length', String(new TextEncoder().encode(texto).length)]);
  if (chave) cab.push(['authorization', `Bearer ${chave}`]);
  return { metodo, caminho, porta: PORTA_DA_API, cabecalhos: cab, corpo: texto };
}

export function jsonDaResposta(r: Resposta | undefined): unknown {
  if (!ehResposta(r)) return undefined;
  try { return JSON.parse(r.corpo); } catch { return undefined; }
}

const status = (r: Resposta | undefined) => (ehResposta(r) ? r.status : null);
const idDa = (r: Resposta | undefined) => {
  const j = jsonDaResposta(r) as { id?: unknown } | undefined;
  return typeof j?.id === 'number' ? j.id : -1;
};

/* ────────────────────────────────────────────────────────────────────────
   O que se pergunta à linguagem e não à API
   ──────────────────────────────────────────────────────────────────────── */

export interface ResultadoDosTestes {
  total: number;
  passaram: number;
  falharam: number;
  saida: string;
}

export interface ContextoDoServico {
  arquivos: Pasta;
  /** A última conferência, por cenário. `null` quando não houve, ou ficou velha. */
  cenarios: Record<string, ResultadoDoCenarioDoServico> | null;
  /** Os testes rodados na última conferência. */
  testes: ResultadoDosTestes | null;
  /** O que cada linguagem sabe ler do projeto dela. */
  linguagem: LeituraDaLinguagem;
}

/** O que só a linguagem sabe dizer do projeto. */
export interface LeituraDaLinguagem {
  nome: string;
  /** O comando que roda os testes no terminal. */
  comandoDeTeste: string;
  /** Os arquivos de teste que importam código do projeto. */
  testesQueUsamOProjeto(arquivos: Pasta): string[];
  /** Onde a chave mora, numa oração que se lê sozinha: o motivo a põe depois de um travessão. */
  ondeMoraAChave: string;
}

/* ── O que vai para o repositório ── */

/** As linhas do .gitignore, em expressões: o bastante para pasta, arquivo e `*.ext`. */
export function ignorados(gitignore: string | undefined): RegExp[] {
  return (gitignore ?? '').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#') && !l.startsWith('!')).map(l => {
    const pasta = l.endsWith('/');
    const base = l.replace(/^\//, '').replace(/\/$/, '');
    const re = base.replace(/[.+^${}()|[\]\\]/g, '\\$&').split('**').map(t => t.replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]')).join('.*');
    return new RegExp(`(^|/)${re}${pasta ? '/' : '(/|$)'}`);
  });
}

export const versionados = (arquivos: Pasta): string[] => {
  const ign = ignorados(arquivos['.gitignore']);
  return Object.keys(arquivos).filter(n => !ign.some(r => r.test(n)));
};

/* ────────────────────────────────────────────────────────────────────────
   Os cenários de cada lição
   ──────────────────────────────────────────────────────────────────────── */

const SAIDA_NOVA = { titulo: 'Trilha da cachoeira', data: '2026-09-12', vagas: 2 };

/** Os pedidos que escrevem levam a chave quando o cenário tem uma. */
const rotas = (chave: string): Passo[] => [
  pedidoDaApi('GET', '/saidas'),
  pedidoDaApi('GET', '/saidas/2'),
  pedidoDaApi('GET', '/saidas/999'),
  pedidoDaApi('POST', '/saidas', SAIDA_NOVA, chave),
  ant => pedidoDaApi('GET', `/saidas/${idDa(ant[3])}`),
  pedidoDaApi('PUT', '/saidas/2', { titulo: 'Trilha do Pico, com pernoite', data: '2026-08-15', vagas: 12 }, chave),
  pedidoDaApi('GET', '/saidas/2'),
  pedidoDaApi('PUT', '/saidas/999', { titulo: 'Nenhuma', data: '2026-08-15', vagas: 5 }, chave),
  pedidoDaApi('DELETE', '/saidas/1', undefined, chave),
  pedidoDaApi('GET', '/saidas/1'),
  pedidoDaApi('DELETE', '/saidas/1', undefined, chave),
  /* A visita ao museu tem duas vagas: a terceira inscrição não cabe. */
  pedidoDaApi('POST', '/saidas/3/inscricoes', { nome: 'Ana' }),
  pedidoDaApi('POST', '/saidas/3/inscricoes', { nome: 'Bia' }),
  pedidoDaApi('POST', '/saidas/3/inscricoes', { nome: 'Caio' }),
  pedidoDaApi('GET', '/saidas/3/inscricoes'),
  pedidoDaApi('POST', '/saidas/999/inscricoes', { nome: 'Davi' }),
];

/** As entradas que não podem entrar, cada uma por um motivo. */
export const ENTRADAS_RUINS: [string, unknown][] = [
  ['sem título', { data: '2026-09-12', vagas: 10 }],
  ['título em branco', { titulo: '   ', data: '2026-09-12', vagas: 10 }],
  ['título de 81 letras', { titulo: 'x'.repeat(81), data: '2026-09-12', vagas: 10 }],
  ['data em outro formato', { titulo: 'Saída', data: '12/09/2026', vagas: 10 }],
  ['data que não existe', { titulo: 'Saída', data: '2026-02-30', vagas: 10 }],
  ['vagas zero', { titulo: 'Saída', data: '2026-09-12', vagas: 0 }],
  ['vagas demais', { titulo: 'Saída', data: '2026-09-12', vagas: 101 }],
  ['vagas com vírgula', { titulo: 'Saída', data: '2026-09-12', vagas: 2.5 }],
  ['vagas como texto', { titulo: 'Saída', data: '2026-09-12', vagas: '10' }],
  ['título que é número', { titulo: 42, data: '2026-09-12', vagas: 10 }],
  ['uma lista no lugar do objeto', [SAIDA_NOVA]],
];

/** As certas que ficam na beirada: quem recusa demais as recusa. */
export const ENTRADAS_NA_BEIRADA: [string, unknown][] = [
  ['uma vaga', { titulo: 'Conversa com o pastor', data: '2026-10-03', vagas: 1 }],
  ['cem vagas', { titulo: 'Campori', data: '2026-11-13', vagas: 100 }],
  ['título de 80 letras', { titulo: 'y'.repeat(80), data: '2026-10-03', vagas: 5 }],
  ['dia 29 de fevereiro num ano bissexto', { titulo: 'Acampamento do Carnaval', data: '2028-02-29', vagas: 20 }],
];

const entrada = (chave: string): Passo[] => [
  ...ENTRADAS_RUINS.map(([, corpo]) => pedidoDaApi('POST', '/saidas', corpo, chave)),
  pedidoDaApi('POST', '/saidas', '{"titulo": "Saída", "data": ', chave),
  pedidoDaApi('PUT', '/saidas/2', { titulo: '', data: '2026-08-15', vagas: 12 }, chave),
  pedidoDaApi('PUT', '/saidas/2', { titulo: 'Trilha do Pico', data: '2026-08-15', vagas: -3 }, chave),
  pedidoDaApi('POST', '/saidas/2/inscricoes', { nome: '' }),
  pedidoDaApi('POST', '/saidas/2/inscricoes', {}),
  pedidoDaApi('POST', '/saidas/2/inscricoes', { nome: 7 }),
  pedidoDaApi('GET', '/saidas'),
  pedidoDaApi('GET', '/saidas/2'),
  ...ENTRADAS_NA_BEIRADA.map(([, corpo]) => pedidoDaApi('POST', '/saidas', corpo, chave)),
];
/** Onde cada bloco começa na lista de pedidos de `entrada`. */
const E = {
  ruins: 0,
  quebrado: ENTRADAS_RUINS.length,
  putRuim: ENTRADAS_RUINS.length + 1,
  inscricaoRuim: ENTRADAS_RUINS.length + 3,
  lista: ENTRADAS_RUINS.length + 6,
  pico: ENTRADAS_RUINS.length + 7,
  beirada: ENTRADAS_RUINS.length + 8,
};

const banco = (chave: string): Passo[] => [
  pedidoDaApi('POST', '/saidas', SAIDA_NOVA, chave),
  pedidoDaApi('DELETE', '/saidas/1', undefined, chave),
  pedidoDaApi('POST', '/saidas/3/inscricoes', { nome: 'Ana' }),
  pedidoDaApi('PUT', '/saidas/2', { titulo: 'Trilha do Pico, com pernoite', data: '2026-08-15', vagas: 12 }, chave),
];
const bancoDepois = (): Passo[] => [
  pedidoDaApi('GET', '/saidas'),
  pedidoDaApi('GET', '/saidas/1'),
  pedidoDaApi('GET', '/saidas/3/inscricoes'),
  pedidoDaApi('GET', '/saidas/2'),
];

const acesso = (chave: string): Passo[] => [
  pedidoDaApi('POST', '/saidas', SAIDA_NOVA),
  pedidoDaApi('PUT', '/saidas/2', { titulo: 'Sem chave', data: '2026-08-15', vagas: 12 }),
  pedidoDaApi('DELETE', '/saidas/1'),
  pedidoDaApi('POST', '/saidas', SAIDA_NOVA, 'chave-chutada'),
  pedidoDaApi('DELETE', '/saidas/1', undefined, `${chave}x`),
  pedidoDaApi('GET', '/saidas'),
  pedidoDaApi('GET', '/saidas/2'),
  pedidoDaApi('POST', '/saidas/3/inscricoes', { nome: 'Ana' }),
  pedidoDaApi('POST', '/saidas', SAIDA_NOVA, chave),
  pedidoDaApi('DELETE', '/saidas/1', undefined, chave),
];

const comFeriado = (chave: string): Passo[] => [
  pedidoDaApi('POST', '/saidas', { titulo: 'Passeio de Tiradentes', data: '2026-04-21', vagas: 20 }, chave),
  pedidoDaApi('POST', '/saidas', { titulo: 'Passeio do dia seguinte', data: '2026-04-22', vagas: 20 }, chave),
  pedidoDaApi('POST', '/saidas', { titulo: 'Caminhada da consciência', data: '2027-11-20', vagas: 20 }, chave),
  pedidoDaApi('PUT', '/saidas/2', { titulo: 'Trilha do Pico no Natal', data: '2026-12-25', vagas: 12 }, chave),
  pedidoDaApi('GET', '/saidas'),
];
const semServico = (chave: string): Passo[] => [
  pedidoDaApi('POST', '/saidas', { titulo: 'Passeio de Tiradentes', data: '2026-04-21', vagas: 20 }, chave),
  pedidoDaApi('GET', '/saidas'),
  pedidoDaApi('GET', '/saidas/2'),
];

export const CENARIOS_DO_SERVICO: Record<LicaoDeConstrucao, CenarioDoServico[]> = {
  rotas: [
    { id: 'rotas', pedidos: rotas },
    { id: 'rotas-variante', variante: true, pedidos: () => [pedidoDaApi('GET', '/saidas'), pedidoDaApi('GET', '/saidas/4')] },
  ],
  entrada: [{ id: 'entrada', pedidos: entrada }],
  banco: [
    { id: 'banco', pedidos: banco, depoisDeReiniciar: bancoDepois },
    { id: 'banco-duas-subidas', pedidos: () => [pedidoDaApi('GET', '/saidas')], depoisDeReiniciar: () => [pedidoDaApi('GET', '/saidas')] },
  ],
  acesso: [
    { id: 'acesso', chave: 'pessoa', pedidos: acesso },
    { id: 'acesso-outra-chave', chave: 'outra', pedidos: c => [pedidoDaApi('POST', '/saidas', SAIDA_NOVA, CHAVE_DE_EXEMPLO === c ? 'nenhuma' : CHAVE_DE_EXEMPLO), pedidoDaApi('POST', '/saidas', SAIDA_NOVA, c)] },
  ],
  falha: [
    { id: 'falha', chave: 'pessoa', pedidos: comFeriado, depoisDeReiniciar: () => [pedidoDaApi('GET', '/saidas/3')] },
    { id: 'fora-do-ar', chave: 'pessoa', rede: 'fora-do-ar', pedidos: semServico },
    { id: 'sem-internet', chave: 'pessoa', rede: 'sem-internet', pedidos: semServico },
  ],
  testes: [{ id: 'testes-api', chave: 'pessoa', pedidos: c => [pedidoDaApi('GET', '/saidas'), pedidoDaApi('POST', '/saidas', SAIDA_NOVA, c)] }],
};

/* ────────────────────────────────────────────────────────────────────────
   As tarefas
   ──────────────────────────────────────────────────────────────────────── */

export type Passos = { node: string[]; csharp?: string[]; java?: string[] };

export interface MetaDoServico {
  id: string;
  titulo: string;
  passos: Passos;
  /** Os cenários de que a tarefa depende: sem eles conferidos, ela não fecha. */
  cenarios: string[];
  /** Pede os testes rodados na conferência. */
  pedeTestes?: boolean;
  feita: (ctx: ContextoDoServico) => boolean;
  motivo?: (ctx: ContextoDoServico) => string | undefined;
}

const cen = (ctx: ContextoDoServico, id: string) => ctx.cenarios?.[id];
const r = (ctx: ContextoDoServico, id: string, i: number) => cen(ctx, id)?.respostas[i];
const rr = (ctx: ContextoDoServico, id: string, i: number) => cen(ctx, id)?.reinicio[i];
const st = (ctx: ContextoDoServico, id: string, i: number) => status(r(ctx, id, i));
const lista = (x: Resposta | undefined) => {
  const j = jsonDaResposta(x);
  return Array.isArray(j) ? (j as Record<string, unknown>[]) : null;
};
const titulos = (x: Resposta | undefined) => lista(x)?.map(s => s.titulo) ?? null;
const campo = (x: Resposta | undefined, k: string) => (jsonDaResposta(x) as Record<string, unknown> | undefined)?.[k];

const descreva = (x: Resposta | undefined) =>
  !x ? 'nada' : ehResposta(x) ? `${x.status}${x.corpo ? ` com ${x.corpo.length > 70 ? `${x.corpo.slice(0, 70)}…` : x.corpo}` : ''}` : x.mensagem;

/** O motivo que vale para toda tarefa da conferência, na ordem em que a pessoa precisa saber. */
export function motivoComum(ctx: ContextoDoServico, cenarios: string[]): string | undefined {
  if (!ctx.cenarios) return 'Clique em Conferir: a API sobe escondida e recebe os pedidos de teste.';
  for (const id of cenarios) {
    const c = cen(ctx, id);
    if (!c) return 'Clique em Conferir de novo.';
    if (!c.subiu) {
      const e = c.erro?.split('\n').filter(Boolean).pop();
      return e ? `A API não subiu: ${e}` : `A API não ficou ouvindo na porta ${PORTA_DA_API}.`;
    }
    const todas = [...c.respostas, ...c.reinicio];
    const caiu = todas.find(x => !ehResposta(x) && x.falha === 'caiu');
    if (caiu) {
      const e = c.erro?.split('\n').filter(Boolean).pop();
      return `A API caiu durante os pedidos${e ? `: ${e}` : '.'}`;
    }
    if (todas.some(x => !ehResposta(x) && x.falha === 'recusado')) return `A API subiu, mas não na porta ${PORTA_DA_API}.`;
    if (todas.some(x => !ehResposta(x))) return 'Um pedido ficou sem resposta: alguma rota termina sem responder.';
  }
  return undefined;
}

const NODE_ROTAS = 'No app.js, escreva a rota com app.post, app.put ou app.delete, como as duas de ler que já existem.';

const ROTAS: MetaDoServico[] = [
  {
    id: 'ler',
    titulo: 'Listar e buscar, com 404 para o que não existe',
    cenarios: ['rotas', 'rotas-variante'],
    passos: {
      node: [
        'GET /saidas já existe no app.js. Escreva ao lado app.get(\'/saidas/:id\', ...): Number(req.params.id) e banco.buscar(id).',
        'Saída que não existe é 404 com { erro: \'Saída não encontrada\' } — e não 200 com um corpo vazio. Rode npm start e peça GET /saidas/2 e GET /saidas/999 no cliente de testes.',
        'As saídas vêm do dados.js. Não escreva nenhuma delas dentro da rota: a conferência troca o dados.js por outro clube.',
      ],
      csharp: [
        'GET /saidas já existe no Program.cs. Escreva ao lado app.MapGet("/saidas/{id:int}", (int id, IRepositorio repo) => ...) com repo.Buscar(id).',
        'Saída que não existe é 404: Results.NotFound(new { erro = "Saída não encontrada" }) — e não 200 com null. Rode dotnet run e peça GET /saidas/2 e GET /saidas/999 no cliente de testes.',
        'As saídas vêm do Dados.cs. Não escreva nenhuma delas dentro da rota: a conferência troca o Dados.cs por outro clube.',
      ],
      java: [
        'GET /saidas já existe no App.java. Escreva ao lado app.get("/saidas/{id}", ctx -> ...) com repo.buscar(ctx.pathParamAsClass("id", Integer.class).get()).',
        'Saída que não existe é 404: ctx.status(404).json(Map.of("erro", "Saída não encontrada")) — e não 200 com null. Rode mvn compile exec:java e peça GET /saidas/2 e GET /saidas/999 no cliente de testes.',
        'As saídas vêm do Dados.java. Não escreva nenhuma delas dentro da rota: a conferência troca o Dados.java por outro clube.',
      ],
    },
    feita: ctx => st(ctx, 'rotas', 0) === 200 && (titulos(r(ctx, 'rotas', 0))?.length ?? 0) >= 3 && st(ctx, 'rotas', 1) === 200
      && campo(r(ctx, 'rotas', 1), 'titulo') === 'Trilha do Pico' && st(ctx, 'rotas', 2) === 404
      && (titulos(r(ctx, 'rotas-variante', 0))?.includes('Feira de especialidades') ?? false)
      && campo(r(ctx, 'rotas-variante', 1), 'titulo') === 'Feira de especialidades',
    motivo: ctx => motivoComum(ctx, ['rotas', 'rotas-variante'])
      ?? (st(ctx, 'rotas', 2) !== 404 ? `GET /saidas/999 devolveu ${descreva(r(ctx, 'rotas', 2))}: o que não existe é 404.`
        : 'Com as saídas de outro clube no arquivo de dados, a lista não mudou: as saídas estão escritas dentro da rota.'),
  },
  {
    id: 'criar',
    titulo: 'Criar uma saída: 201, e ela aparece depois',
    cenarios: ['rotas'],
    passos: {
      node: [
        NODE_ROTAS,
        'app.post(\'/saidas\', ...) lê titulo, data e vagas do req.body, cria a saída com o próximo id e responde res.status(201).json(nova).',
        'Ponha também o endereço da saída nova no cabeçalho Location: res.status(201).location(`/saidas/${nova.id}`).json(nova).',
      ],
      csharp: [
        'app.MapPost("/saidas", (SaidaPedido pedido, IRepositorio repo) => ...): monte uma Saida com os campos do pedido e guarde com repo.Criar(...).',
        'Responda Results.Created($"/saidas/{nova.Id}", nova): o 201 leva o endereço da saída nova no cabeçalho Location.',
        'A Memoria precisa ser uma só para todos os pedidos, e é o AddSingleton que garante isso. Com AddScoped, cada pedido ganha uma memória nova e esquece a saída criada.',
      ],
      java: [
        'app.post("/saidas", ctx -> ...): leia o corpo com ctx.bodyAsClass(SaidaPedido.class) e guarde com repo.criar(corpo.titulo(), corpo.data(), corpo.vagas()).',
        'Responda ctx.header("Location", "/saidas/" + nova.id()) e ctx.status(201).json(nova): o 201 leva o endereço da saída nova no cabeçalho Location.',
        'A Memoria é criada uma vez, no começo do main, e todas as rotas usam a mesma. Criada dentro de uma rota, cada pedido teria uma memória nova e esqueceria a saída criada.',
      ],
    },
    feita: ctx => st(ctx, 'rotas', 3) === 201 && idDa(r(ctx, 'rotas', 3)) > 0 && st(ctx, 'rotas', 4) === 200
      && campo(r(ctx, 'rotas', 4), 'titulo') === SAIDA_NOVA.titulo,
    motivo: ctx => motivoComum(ctx, ['rotas'])
      ?? (st(ctx, 'rotas', 3) !== 201 ? `POST /saidas devolveu ${descreva(r(ctx, 'rotas', 3))}: criar é 201, com a saída nova no corpo.`
        : 'A saída foi criada, mas GET /saidas/{id dela} não a acha: confira se o id que voltou é o que ficou guardado.'),
  },
  {
    id: 'mudar-e-apagar',
    titulo: 'Atualizar e apagar, com 404 para o que não existe',
    cenarios: ['rotas'],
    passos: {
      node: [
        'app.put(\'/saidas/:id\', ...): se a saída não existe, 404; se existe, troca os campos e responde 200 com ela.',
        'app.delete(\'/saidas/:id\', ...): apaga e responde res.status(204).end() — 204 não tem corpo.',
        'Apagar a mesma saída de novo é 404: ela já não existe.',
      ],
      csharp: [
        'app.MapPut("/saidas/{id:int}", ...): se repo.Buscar(id) é null, NaoAchou(); senão, repo.Atualizar(...) e Results.Ok com a saída.',
        'app.MapDelete("/saidas/{id:int}", ...): repo.Apagar(id) ? Results.NoContent() : NaoAchou() — 204 não tem corpo.',
        'Apagar a mesma saída de novo é 404: ela já não existe.',
      ],
      java: [
        'app.put("/saidas/{id}", ...): se repo.buscar(id) é null, naoAchou(ctx); senão, ctx.json(repo.atualizar(...)).',
        'app.delete("/saidas/{id}", ...): se repo.apagar(id), ctx.status(204); senão, naoAchou(ctx) — 204 não tem corpo.',
        'Apagar a mesma saída de novo é 404: ela já não existe.',
      ],
    },
    feita: ctx => st(ctx, 'rotas', 5) === 200 && campo(r(ctx, 'rotas', 6), 'titulo') === 'Trilha do Pico, com pernoite'
      && st(ctx, 'rotas', 7) === 404 && st(ctx, 'rotas', 8) === 204 && st(ctx, 'rotas', 9) === 404 && st(ctx, 'rotas', 10) === 404,
    motivo: ctx => motivoComum(ctx, ['rotas'])
      ?? (st(ctx, 'rotas', 5) !== 200 ? `PUT /saidas/2 devolveu ${descreva(r(ctx, 'rotas', 5))}.`
        : st(ctx, 'rotas', 7) !== 404 ? `PUT /saidas/999 devolveu ${descreva(r(ctx, 'rotas', 7))}: o que não existe é 404.`
          : st(ctx, 'rotas', 8) !== 204 ? `DELETE /saidas/1 devolveu ${descreva(r(ctx, 'rotas', 8))}: apagar é 204, sem corpo.`
            : 'Depois de apagar, a saída ainda aparece, ou apagar de novo não deu 404.'),
  },
  {
    id: 'inscrever',
    titulo: 'Inscrever, e recusar com 409 quando lota',
    cenarios: ['rotas'],
    passos: {
      node: [
        'app.post(\'/saidas/:id/inscricoes\', ...): saída que não existe é 404.',
        'Conte os inscritos da saída: se já são tantos quanto as vagas, responda 409 com { erro: \'Saída lotada\' }.',
        'Senão, guarde { id, saidaId, nome } e responda 201. E app.get(\'/saidas/:id/inscricoes\', ...) devolve a lista.',
      ],
      csharp: [
        'app.MapPost("/saidas/{id:int}/inscricoes", (int id, InscricaoPedido pedido, IRepositorio repo) => ...): saída que não existe é 404.',
        'Se repo.Inscritos(id).Count já chegou a saida.Vagas, responda Results.Conflict(new { erro = "Saída lotada" }).',
        'Senão, repo.Inscrever(id, nome) e 201. E app.MapGet("/saidas/{id:int}/inscricoes", ...) devolve a lista.',
      ],
      java: [
        'app.post("/saidas/{id}/inscricoes", ...): saída que não existe é 404.',
        'Se repo.inscritos(id).size() já chegou a saida.vagas(), responda ctx.status(409).json(Map.of("erro", "Saída lotada")).',
        'Senão, repo.inscrever(id, nome) e 201. E app.get("/saidas/{id}/inscricoes", ...) devolve a lista.',
      ],
    },
    feita: ctx => st(ctx, 'rotas', 11) === 201 && st(ctx, 'rotas', 12) === 201 && st(ctx, 'rotas', 13) === 409
      && (lista(r(ctx, 'rotas', 14))?.length ?? 0) === 2 && st(ctx, 'rotas', 15) === 404,
    motivo: ctx => motivoComum(ctx, ['rotas'])
      ?? (st(ctx, 'rotas', 11) !== 201 ? `A primeira inscrição na visita ao museu devolveu ${descreva(r(ctx, 'rotas', 11))}.`
        : st(ctx, 'rotas', 13) !== 409 ? `A visita ao museu tem duas vagas, e a terceira inscrição devolveu ${descreva(r(ctx, 'rotas', 13))}: lotada é 409.`
          : st(ctx, 'rotas', 15) !== 404 ? 'Inscrever numa saída que não existe precisa dar 404.'
            : 'GET /saidas/3/inscricoes não devolveu os dois inscritos.'),
  },
];

const ENTRADA: MetaDoServico[] = [
  {
    id: 'recusa-o-errado',
    titulo: 'Recusar com 400 toda saída errada, sem guardar nada',
    cenarios: ['entrada'],
    passos: {
      node: [
        'Escreva validar.js com uma função validarSaida(corpo) que devolve a lista de erros: titulo texto não vazio de até 80 letras, data AAAA-MM-DD que exista no calendário, vagas número inteiro de 1 a 100.',
        'No POST e no PUT, antes de qualquer outra coisa: const erros = validarSaida(req.body); if (erros.length > 0) return res.status(400).json({ erros });',
        'Number.isInteger recusa 2.5 e "10" de uma vez. Para a data, monte um Date e confira se o dia, o mês e o ano continuam os mesmos: 2026-02-30 vira 2 de março.',
        'Validar demais também é defeito: uma vaga, cem vagas, um título de 80 letras e 29 de fevereiro de 2028 são saídas certas, e precisam dar 201.',
      ],
      csharp: [
        'Escreva Validar.cs com public static List<string> Saida(SaidaPedido pedido): titulo não vazio de até 80 letras, data AAAA-MM-DD que exista no calendário, vagas de 1 a 100.',
        'No POST e no PUT, antes de guardar: var erros = Validar.Saida(pedido); if (erros.Count > 0) return Results.BadRequest(new { erros });',
        'Para a data, DateOnly.TryParseExact(texto, "yyyy-MM-dd", out _) recusa 2026-02-30 e 12/09/2026 de uma vez.',
        'A web lê "10" como 10 se ninguém disser nada. Deixe o JSON estrito: builder.Services.ConfigureHttpJsonOptions(o => o.SerializerOptions.NumberHandling = JsonNumberHandling.Strict); — com using System.Text.Json.Serialization;',
        'Validar demais também é defeito: uma vaga, cem vagas, um título de 80 letras e 29 de fevereiro de 2028 são saídas certas, e precisam dar 201.',
      ],
      java: [
        'Lido para o registro SaidaPedido, o Jackson converte "10" em 10 sem ninguém pedir: a validação do registro já montado não tem como recusar o número escrito como texto.',
        'Leia o corpo como árvore: JsonNode corpo = ctx.bodyAsClass(JsonNode.class); — com import com.fasterxml.jackson.databind.JsonNode; — e escreva Validar.java com public static List<String> saida(JsonNode corpo).',
        'Na árvore nada se converte: corpo.path("vagas").isInt() responde false para "10" e para 2.5, e corpo.path("titulo").isTextual() responde false para 42. Confira também corpo.isObject(), porque uma lista no lugar do objeto também chega.',
        'Para a data, LocalDate.parse(texto) dentro de um try, com catch (DateTimeParseException e): ele recusa 2026-02-30 e 12/09/2026 de uma vez.',
        'No POST e no PUT, antes de guardar: if (!erros.isEmpty()) { ctx.status(400).json(Map.of("erros", erros)); return; }',
        'Validar demais também é defeito: uma vaga, cem vagas, um título de 80 letras e 29 de fevereiro de 2028 são saídas certas, e precisam dar 201.',
      ],
    },
    /* Recusar tudo também passaria pelo que é errado: por isso as certas da
       beirada viajam junto, e não numa tarefa própria — essa abriria verde. */
    feita: ctx => ENTRADAS_RUINS.every((_, i) => st(ctx, 'entrada', E.ruins + i) === 400)
      && st(ctx, 'entrada', E.putRuim) === 400 && st(ctx, 'entrada', E.putRuim + 1) === 400
      && (titulos(r(ctx, 'entrada', E.lista))?.length ?? -1) === SAIDAS_DO_CLUBE.length
      && campo(r(ctx, 'entrada', E.pico), 'titulo') === 'Trilha do Pico'
      && ENTRADAS_NA_BEIRADA.every((_, i) => st(ctx, 'entrada', E.beirada + i) === 201),
    motivo: ctx => {
      const m = motivoComum(ctx, ['entrada']);
      if (m) return m;
      const i = ENTRADAS_RUINS.findIndex((_, k) => st(ctx, 'entrada', E.ruins + k) !== 400);
      if (i >= 0) return `Uma saída com ${ENTRADAS_RUINS[i][0]} devolveu ${descreva(r(ctx, 'entrada', E.ruins + i))}: tinha de ser 400.`;
      if (st(ctx, 'entrada', E.putRuim) !== 400 || st(ctx, 'entrada', E.putRuim + 1) !== 400) return 'O PUT aceitou uma saída errada: valide no PUT como no POST.';
      const k = ENTRADAS_NA_BEIRADA.findIndex((_, j) => st(ctx, 'entrada', E.beirada + j) !== 201);
      if (k >= 0) return `Uma saída certa — ${ENTRADAS_NA_BEIRADA[k][0]} — devolveu ${descreva(r(ctx, 'entrada', E.beirada + k))}: a validação está recusando o que vale. Confira os limites com <= e >=.`;
      return 'Algum pedido recusado mudou a lista de saídas assim mesmo: valide antes de guardar.';
    },
  },
  {
    id: 'recusa-o-corpo-quebrado',
    titulo: 'Recusar com 400 o corpo que não é JSON, sem cair',
    cenarios: ['entrada'],
    passos: {
      node: [
        'Mande pelo cliente de testes um corpo cortado no meio, como {"titulo": "Saída", "data": — o express.json recusa, e o erro vai para o tratador de erros.',
        'Escreva no fim do app.js o tratador de quatro parâmetros: app.use((err, req, res, next) => { ... }).',
        'Quando err.status for 400, responda res.status(400).json({ erro: \'O corpo não é um JSON válido\' }). Sem o tratador, a resposta sai em HTML.',
      ],
      csharp: [
        'Mande pelo cliente de testes um corpo cortado no meio, como {"titulo": "Saída", "data": — o ASP.NET lança BadHttpRequestException antes de chegar à rota, e a página de exceção sai em texto.',
        'Escreva um middleware antes das rotas: app.Use(async (contexto, proximo) => { try { await proximo(); } catch (BadHttpRequestException) { ... } });',
        'No catch: contexto.Response.StatusCode = 400; e await contexto.Response.WriteAsJsonAsync(new { erro = "O corpo não é um JSON válido" });',
      ],
      java: [
        'Mande pelo cliente de testes um corpo cortado no meio, como {"titulo": "Saída", "data": — o Jackson lança JsonProcessingException, e o Javalin responde 500 Server Error.',
        'Registre um tratador antes das rotas: app.exception(JsonProcessingException.class, (e, ctx) -> ...); — com import com.fasterxml.jackson.core.JsonProcessingException;',
        'No tratador: ctx.status(400).json(Map.of("erro", "O corpo não é um JSON válido")); — é erro de quem pediu, e a resposta sai em JSON como as outras.',
      ],
    },
    feita: ctx => st(ctx, 'entrada', E.quebrado) === 400 && jsonDaResposta(r(ctx, 'entrada', E.quebrado)) !== undefined,
    motivo: ctx => motivoComum(ctx, ['entrada'])
      ?? (st(ctx, 'entrada', E.quebrado) !== 400 ? `O corpo quebrado devolveu ${descreva(r(ctx, 'entrada', E.quebrado))}: é erro de quem pediu, 400.`
        : 'O corpo quebrado deu 400, mas a resposta não é JSON: escreva o tratador de erros de quatro parâmetros.'),
  },
  {
    id: 'recusa-inscricao',
    titulo: 'Recusar a inscrição sem nome',
    cenarios: ['entrada'],
    passos: {
      node: [
        'Em validar.js, escreva validarInscricao(corpo): nome texto, não vazio, de até 60 letras.',
        'Na rota de inscrição, valide depois de achar a saída e antes de contar as vagas.',
      ],
      csharp: [
        'Em Validar.cs, escreva Inscricao(InscricaoPedido pedido): nome não vazio, de até 60 letras.',
        'Na rota de inscrição, valide depois de achar a saída e antes de contar as vagas.',
      ],
      java: [
        'Em Validar.java, escreva inscricao(JsonNode corpo): nome texto, não vazio, de até 60 letras.',
        'Na rota de inscrição, valide depois de achar a saída e antes de contar as vagas.',
      ],
    },
    feita: ctx => [0, 1, 2].every(k => st(ctx, 'entrada', E.inscricaoRuim + k) === 400),
    motivo: ctx => motivoComum(ctx, ['entrada'])
      ?? `As inscrições com nome vazio, sem nome e com número no nome devolveram ${[0, 1, 2].map(k => st(ctx, 'entrada', E.inscricaoRuim + k)).join(', ')}: as três são 400.`,
  },
];

/* As iniciais entram uma vez só. Na memória isso é verdade de graça, e por
   isso viaja junto com "sobrevive" em vez de ser tarefa própria. */
const duasSubidasIguais = (ctx: ContextoDoServico) => {
  const a = titulos(r(ctx, 'banco-duas-subidas', 0));
  const b = titulos(rr(ctx, 'banco-duas-subidas', 0));
  return !!a && !!b && a.length === SAIDAS_DO_CLUBE.length && b.length === SAIDAS_DO_CLUBE.length;
};

const BANCO: MetaDoServico[] = [
  {
    id: 'sobrevive',
    titulo: 'Guardar no banco: o que mudou sobrevive a parar e subir',
    cenarios: ['banco', 'banco-duas-subidas'],
    passos: {
      node: [
        'Escreva banco.js com o DatabaseSync do node:sqlite, num arquivo saidas.db, e as tabelas saidas e inscricoes.',
        'As saídas do dados.js entram no banco só quando a tabela está vazia — SELECT count(*) antes de inserir. Sem isso, cada npm start soma mais três iguais.',
        'Troque o require(\'./memoria\') do app.js por require(\'./banco\'), com as mesmas funções: listar, buscar, criar, atualizar, apagar, inscritos e inscrever.',
        'Rode npm start, crie uma saída, aperte Ctrl+C e suba de novo: ela continua lá.',
      ],
      csharp: [
        'Escreva Banco.cs com a ClubeDb : DbContext — DbSet<Saida> e DbSet<Inscricao> — e a classe Banco : IRepositorio, que recebe a ClubeDb no construtor e responde às mesmas perguntas da Memoria.',
        'No Program.cs: builder.Services.AddDbContext<ClubeDb>(o => o.UseSqlite("Data Source=saidas.db")); e troque AddSingleton<IRepositorio, Memoria>() por AddScoped<IRepositorio, Banco>(). As rotas não mudam.',
        'Depois do Build, num escopo: db.Database.EnsureCreated(); e, só se !db.Saidas.Any(), db.Saidas.AddRange(Dados.Saidas) e db.SaveChanges(). Sem o Any, cada dotnet run soma mais três iguais.',
        'Rode dotnet run, crie uma saída, aperte Ctrl+C e suba de novo: ela continua lá.',
      ],
      java: [
        'No pom.xml, acrescente a dependência org.xerial:sqlite-jdbc:3.47.1.0. Sem ela, o DriverManager responde No suitable driver.',
        'Escreva Banco.java: public class Banco implements Repositorio, com cada método abrindo DriverManager.getConnection("jdbc:sqlite:saidas.db") num try-with-resources e usando PreparedStatement. As rotas não mudam.',
        'No construtor do Banco, CREATE TABLE IF NOT EXISTS para saidas e inscricoes, e as saídas do Dados.java só se SELECT COUNT(*) FROM saidas der zero. Sem essa conta, cada subida soma mais três iguais.',
        'Leia a contagem e feche o ResultSet antes de inserir: com ele aberto, o criar, que usa outra conexão, recebe SQLITE_BUSY — a leitura que não terminou segura o arquivo.',
        'No App.java, troque new Memoria() por new Banco() — e o main passa a dizer throws Exception, porque o Banco pode lançar SQLException. Rode, crie uma saída, aperte Ctrl+C e suba de novo: ela continua lá.',
      ],
    },
    feita: ctx => {
      const depois = titulos(rr(ctx, 'banco', 0));
      return !!depois && depois.includes(SAIDA_NOVA.titulo) && !depois.includes('Acampamento de inverno')
        && status(rr(ctx, 'banco', 1)) === 404 && (lista(rr(ctx, 'banco', 2))?.length ?? 0) === 1
        && campo(rr(ctx, 'banco', 3), 'titulo') === 'Trilha do Pico, com pernoite'
        && duasSubidasIguais(ctx);
    },
    motivo: ctx => motivoComum(ctx, ['banco', 'banco-duas-subidas'])
      ?? (!(titulos(rr(ctx, 'banco', 0)) ?? []).includes(SAIDA_NOVA.titulo)
        ? 'Depois de parar e subir de novo, a saída criada sumiu: ela ainda mora na memória.'
        : !duasSubidasIguais(ctx)
          ? `Na primeira subida a lista tinha ${titulos(r(ctx, 'banco-duas-subidas', 0))?.length ?? '?'} saídas, e na segunda ${titulos(rr(ctx, 'banco-duas-subidas', 0))?.length ?? '?'}: as iniciais entram de novo a cada subida.`
          : 'Depois de subir de novo, a saída apagada voltou, a atualização se perdeu, ou a inscrição sumiu.'),
  },
];

const ACESSO: MetaDoServico[] = [
  {
    id: 'escrever-pede-chave',
    titulo: 'Criar, mudar e apagar pedem a chave: 401 sem ela',
    cenarios: ['acesso'],
    passos: {
      node: [
        'Escreva um middleware exigirChave(req, res, next): compara req.get(\'authorization\') com `Bearer ${process.env.CHAVE_DA_API}` e, se não bater, responde 401.',
        'Ponha ele no POST, no PUT e no DELETE de /saidas: app.post(\'/saidas\', exigirChave, (req, res) => ...).',
        'Uma chave errada também é 401. E nada muda: o 401 sai antes de qualquer gravação.',
        'Ler e se inscrever continuam sem chave: GET /saidas, GET /saidas/:id e a inscrição são de qualquer membro do clube.',
      ],
      csharp: [
        'Leia a chave do ambiente — var chave = app.Configuration["CHAVE_DA_API"]; — e escreva bool TemChave(string? autorizacao) => !string.IsNullOrEmpty(chave) && autorizacao == $"Bearer {chave}";',
        'No POST, no PUT e no DELETE, receba o cabeçalho com [FromHeader(Name = "Authorization")] string? autorizacao — e using Microsoft.AspNetCore.Mvc; — e comece com if (!TemChave(autorizacao)) return Results.Unauthorized();',
        'Uma chave errada também é 401. E nada muda: o 401 sai antes de qualquer gravação.',
        'Ler e se inscrever continuam sem chave: GET /saidas, GET /saidas/{id} e a inscrição são de qualquer membro do clube.',
      ],
      java: [
        'Leia a chave do ambiente no começo do main: String chave = System.getenv("CHAVE_DA_API");',
        'Escreva static boolean temChave(Context ctx, String chave): chave != null, não vazia, e ("Bearer " + chave).equals(ctx.header("Authorization")).',
        'No POST, no PUT e no DELETE, comece com if (!temChave(ctx, chave)) { ctx.status(401); return; } — uma chave errada também é 401, e nada muda antes dele.',
        'Ler e se inscrever continuam sem chave: GET /saidas, GET /saidas/{id} e a inscrição são de qualquer membro do clube.',
      ],
    },
    feita: ctx => [0, 1, 2, 3, 4].every(i => { const s = st(ctx, 'acesso', i); return s === 401 || s === 403; })
      && (titulos(r(ctx, 'acesso', 5))?.length ?? -1) === SAIDAS_DO_CLUBE.length
      && campo(r(ctx, 'acesso', 6), 'titulo') === 'Trilha do Pico'
      && st(ctx, 'acesso', 8) === 201 && st(ctx, 'acesso', 9) === 204
      && st(ctx, 'acesso', 5) === 200 && st(ctx, 'acesso', 6) === 200 && st(ctx, 'acesso', 7) === 201,
    motivo: ctx => {
      const m = motivoComum(ctx, ['acesso']);
      if (m) return m;
      const sem = [0, 1, 2, 3, 4].find(i => ![401, 403].includes(st(ctx, 'acesso', i) ?? 0));
      if (sem !== undefined) return `Um pedido ${sem >= 3 ? 'com a chave errada' : 'sem chave'} devolveu ${descreva(r(ctx, 'acesso', sem))}: tinha de ser 401.`;
      if (st(ctx, 'acesso', 5) !== 200 || st(ctx, 'acesso', 7) !== 201) return 'Ler ou se inscrever sem chave foi recusado: a chave é só para quem muda as saídas.';
      if (st(ctx, 'acesso', 8) !== 201) {
        return cen(ctx, 'acesso')?.chave
          ? `Com a chave certa, criar devolveu ${descreva(r(ctx, 'acesso', 8))}: confira se a rota compara com a chave que vem do ambiente.`
          : `Com a chave certa, criar devolveu ${descreva(r(ctx, 'acesso', 8))}: a API subiu sem chave nenhuma — ${ctx.linguagem.ondeMoraAChave}.`;
      }
      return 'Algum pedido recusado mudou as saídas assim mesmo: o 401 precisa sair antes de gravar.';
    },
  },
  {
    id: 'chave-do-ambiente',
    titulo: 'A chave vem do ambiente, e não do código',
    cenarios: ['acesso-outra-chave'],
    passos: {
      node: [
        'Crie o arquivo .env com uma linha: CHAVE_DA_API=uma-chave-sua.',
        'No package.json, o start passa a ser "node --env-file=.env servidor.js".',
        'No código, a chave aparece só como process.env.CHAVE_DA_API: a conferência troca o valor do .env e confere que só a nova abre.',
      ],
      csharp: [
        'No terminal, antes do dotnet run: export CHAVE_DA_API=uma-chave-sua. O IConfiguration lê as variáveis de ambiente sozinho.',
        'No código, a chave aparece só como app.Configuration["CHAVE_DA_API"]: a conferência troca o valor do ambiente e confere que só a nova abre.',
      ],
      java: [
        'No terminal, antes do mvn exec:java: export CHAVE_DA_API=uma-chave-sua. O System.getenv lê só o que foi exportado no terminal que sobe o servidor.',
        'No código, a chave aparece só como System.getenv("CHAVE_DA_API"): a conferência troca o valor do ambiente e confere que só a nova abre.',
      ],
    },
    feita: ctx => { const s = st(ctx, 'acesso-outra-chave', 0); return (s === 401 || s === 403) && st(ctx, 'acesso-outra-chave', 1) === 201; },
    motivo: ctx => motivoComum(ctx, ['acesso-outra-chave'])
      ?? (st(ctx, 'acesso-outra-chave', 1) !== 201
        ? `Com outra chave no ambiente, o pedido com ela devolveu ${descreva(r(ctx, 'acesso-outra-chave', 1))}: o servidor não está lendo a chave do ambiente — ${ctx.linguagem.ondeMoraAChave}.`
        : 'Com outra chave no ambiente, a chave antiga ainda abre: ela está escrita no código.'),
  },
  {
    id: 'segredo-fora',
    titulo: 'O segredo fica fora do repositório',
    cenarios: ['acesso'],
    passos: {
      node: [
        'Acrescente .env ao .gitignore: o arquivo continua na sua máquina e não vai para o repositório.',
        'Confira que o valor da chave não aparece em nenhum arquivo que vai para o repositório.',
      ],
      csharp: [
        'O valor da chave não aparece em nenhum arquivo do projeto: nem no Program.cs, nem no appsettings.json, que vão para o repositório.',
        'Ela mora só no ambiente do terminal, e cada computador exporta a sua.',
      ],
      java: [
        'O valor da chave não aparece em nenhum arquivo do projeto: nem no App.java, nem num arquivo de configuração que vá para o repositório.',
        'Ela mora só no ambiente do terminal, e cada computador exporta a sua.',
      ],
    },
    feita: ctx => {
      const chave = cen(ctx, 'acesso')?.chave;
      if (!chave) return false;
      return versionados(ctx.arquivos).every(n => !ctx.arquivos[n].includes(chave));
    },
    motivo: ctx => {
      const m = motivoComum(ctx, ['acesso']);
      if (m) return m;
      const chave = cen(ctx, 'acesso')?.chave ?? '';
      if (!chave) return `A conferência não achou a chave da API — ${ctx.linguagem.ondeMoraAChave}.`;
      const onde = versionados(ctx.arquivos).filter(n => ctx.arquivos[n].includes(chave));
      return `O valor da chave está em ${onde.join(', ')}, que vai para o repositório: ${onde.includes('.env') ? 'ponha .env no .gitignore' : 'tire ele do código e leia do ambiente'}.`;
    },
  },
];

const temFeriado = (x: Resposta | undefined, nome: string | null) => campo(x, 'feriado') === nome;

const FALHA: MetaDoServico[] = [
  {
    id: 'feriado',
    titulo: 'Dizer se a saída cai num feriado, consultando a BrasilAPI',
    cenarios: ['falha'],
    passos: {
      node: [
        'Escreva feriados.js com async function feriadoDe(data): busca https://brasilapi.com.br/api/feriados/v1/ANO com fetch e devolve o name do feriado daquela data, ou null.',
        'No POST e no PUT, antes de guardar: const feriado = await feriadoDe(req.body.data). A rota passa a ser async.',
        'Guarde o feriado com a saída — uma coluna feriado na tabela —, e devolva ele no corpo.',
      ],
      csharp: [
        'Escreva Feriados.cs com public static async Task<string?> De(string data): busca https://brasilapi.com.br/api/feriados/v1/ANO com um HttpClient e devolve o Name do feriado daquela data, ou null.',
        'Leia a lista com await resposta.Content.ReadFromJsonAsync<List<Feriado>>() — com using System.Net.Http.Json; e um record Feriado(string Date, string Name).',
        'No POST e no PUT, a rota passa a ser async, e a saída leva Feriado = await Feriados.De(pedido.Data!). Acrescente public string? Feriado { get; set; } à Saida.',
      ],
      java: [
        'Escreva Feriados.java com public static String de(String data): busca https://brasilapi.com.br/api/feriados/v1/ANO com o HttpClient do Java e devolve o nome do feriado daquela data, ou null.',
        'HttpClient.newHttpClient().send(HttpRequest.newBuilder(URI.create(endereco)).GET().build(), HttpResponse.BodyHandlers.ofString()) devolve a resposta; leia a lista com new ObjectMapper().readTree(resposta.body()) e percorra com for (JsonNode f : lista).',
        'Acrescente String feriado ao registro Saida, com um segundo construtor de quatro valores que chama this(..., null): o Dados.java não sabe do feriado e continua compilando por ele.',
        'No POST e no PUT, passe Feriados.de(data) para o repositório.',
      ],
    },
    feita: ctx => temFeriado(r(ctx, 'falha', 0), 'Tiradentes') && temFeriado(r(ctx, 'falha', 1), null)
      && temFeriado(r(ctx, 'falha', 2), 'Dia da consciência negra') && temFeriado(r(ctx, 'falha', 3), 'Natal')
      && temFeriado(rr(ctx, 'falha', 0), null),
    motivo: ctx => motivoComum(ctx, ['falha'])
      ?? (!temFeriado(r(ctx, 'falha', 0), 'Tiradentes') ? `A saída de 21 de abril de 2026 voltou com feriado ${JSON.stringify(campo(r(ctx, 'falha', 0), 'feriado'))}: devia ser "Tiradentes".`
        : !temFeriado(r(ctx, 'falha', 2), 'Dia da consciência negra') ? 'A saída de 20 de novembro de 2027 não veio com o feriado: consulte o ano da data, e não um ano fixo.'
          : !temFeriado(r(ctx, 'falha', 3), 'Natal') ? 'Mudar a data com PUT não consultou o feriado de novo.'
            : 'A saída de 22 de abril veio com feriado: devia ser null.'),
  },
  {
    id: 'servico-fora-do-ar',
    titulo: 'Com a BrasilAPI fora do ar, criar continua funcionando',
    cenarios: ['fora-do-ar'],
    passos: {
      node: [
        'Fora do ar, a BrasilAPI responde 503: o fetch volta normalmente, e é resposta.ok que diz que deu errado.',
        'Em feriadoDe: if (!resposta.ok) throw new Error(`a BrasilAPI respondeu ${resposta.status}`) — o mesmo catch trata os dois casos.',
        'No catch, devolva null: a saída é criada sem o feriado, com 201.',
      ],
      csharp: [
        'Fora do ar, a BrasilAPI responde 503: o GetAsync volta normalmente, com uma página de erro em HTML no corpo.',
        'Chame resposta.EnsureSuccessStatusCode() antes de ler: ele lança HttpRequestException para o 503. Sem ele, o ReadFromJsonAsync tenta ler o HTML e lança JsonException.',
        'No catch (HttpRequestException), devolva null: a saída é criada sem o feriado, com 201.',
      ],
      java: [
        'Fora do ar, a BrasilAPI responde 503: o send volta normalmente, com uma página de erro em HTML no corpo.',
        'Confira resposta.statusCode() antes de ler: if (resposta.statusCode() != 200) throw new IOException("a BrasilAPI respondeu " + resposta.statusCode()); — o mesmo catch trata os dois casos.',
        'No catch, devolva null: a saída é criada sem o feriado, com 201.',
      ],
    },
    feita: ctx => st(ctx, 'fora-do-ar', 0) === 201 && temFeriado(r(ctx, 'fora-do-ar', 0), null) && st(ctx, 'fora-do-ar', 1) === 200,
    motivo: ctx => motivoComum(ctx, ['fora-do-ar'])
      ?? `Com a BrasilAPI respondendo 503, criar a saída devolveu ${descreva(r(ctx, 'fora-do-ar', 0))}: o 503 é resposta, e o código tenta ler a lista de feriados dela.`,
  },
  {
    id: 'sem-internet',
    titulo: 'Sem internet, criar continua funcionando',
    cenarios: ['sem-internet'],
    passos: {
      node: [
        'Sem internet o fetch nem volta: ele lança TypeError: fetch failed.',
        'Ponha o fetch dentro de try { ... } catch (e) { ... } e, no catch, devolva null.',
        'Sem o try, a promessa rejeitada derruba a rota: o pedido fica sem resposta, ou a API cai.',
      ],
      csharp: [
        'Sem internet o GetAsync nem volta: ele lança HttpRequestException, porque o nome do servidor não se resolve.',
        'Ponha a consulta dentro de try { ... } catch (HttpRequestException e) { ... } e, no catch, devolva null.',
        'Sem o try, a exceção sobe até a rota, e o pedido de criar a saída volta 500.',
      ],
      java: [
        'Sem internet o send nem volta: ele lança ConnectException, que é uma IOException, porque o nome do servidor não se resolve.',
        'Ponha a consulta dentro de try { ... } catch (IOException | InterruptedException e) { ... } e, no catch, devolva null. O send declara as duas, e o javac cobra que alguém trate.',
        'Sem o try, a exceção sobe até a rota, e o pedido de criar a saída volta 500.',
      ],
    },
    feita: ctx => st(ctx, 'sem-internet', 0) === 201 && temFeriado(r(ctx, 'sem-internet', 0), null) && st(ctx, 'sem-internet', 2) === 200,
    motivo: ctx => motivoComum(ctx, ['sem-internet'])
      ?? `Sem internet, criar a saída devolveu ${descreva(r(ctx, 'sem-internet', 0))}: trate o erro do fetch com try e catch.`,
  },
  {
    id: 'log-dos-pedidos',
    titulo: 'Registrar cada pedido num arquivo de log',
    cenarios: ['falha'],
    passos: {
      node: [
        'Escreva log.js com registrar(texto): fs.mkdirSync(\'logs\', { recursive: true }) uma vez, e fs.appendFileSync(\'logs/api.log\', ...) com a hora e o texto.',
        'Um middleware no começo do app.js registra quando a resposta sai: res.on(\'finish\', () => registrar(`${req.method} ${req.originalUrl} ${res.statusCode}`)).',
        'appendFileSync acrescenta: o log de ontem continua lá depois de subir de novo.',
      ],
      csharp: [
        'Escreva Log.cs com public static void Registrar(string texto): Directory.CreateDirectory("logs") e File.AppendAllText("logs/api.log", ...) com a hora e o texto.',
        'No middleware do app.Use, depois do try: Log.Registrar($"{contexto.Request.Method} {contexto.Request.Path} {contexto.Response.StatusCode}");',
        'AppendAllText acrescenta: o log de ontem continua lá depois de subir de novo.',
      ],
      java: [
        'Escreva Log.java com public static void registrar(String texto): new File("logs").mkdirs() e um new FileWriter("logs/api.log", true) que escreve a hora e o texto.',
        'No App.java, um tratador que roda depois de cada pedido: app.after(ctx -> Log.registrar(ctx.method() + " " + ctx.path() + " " + ctx.statusCode()));',
        'O true do FileWriter acrescenta: o log de ontem continua lá depois de subir de novo.',
      ],
    },
    feita: ctx => {
      const log = cen(ctx, 'falha')?.log ?? '';
      return /POST \/saidas\b.*\b201\b/.test(log) && /PUT \/saidas\/2\b.*\b200\b/.test(log) && /GET \/saidas\/3\b.*\b200\b/.test(log);
    },
    motivo: ctx => {
      const m = motivoComum(ctx, ['falha']);
      if (m) return m;
      const log = cen(ctx, 'falha')?.log ?? '';
      if (!log) return 'Nenhum arquivo de log apareceu na pasta depois dos pedidos: escreva o log num arquivo, como logs/api.log.';
      if (!/GET \/saidas\/3\b.*\b200\b/.test(log)) return 'O log não guardou o pedido feito depois de parar e subir de novo: acrescente ao arquivo, sem reescrever.';
      return 'O log não tem uma linha por pedido com o método, o caminho e o código da resposta.';
    },
  },
  {
    id: 'log-da-falha',
    titulo: 'Registrar no log quando a BrasilAPI falha',
    cenarios: ['fora-do-ar', 'sem-internet'],
    passos: {
      node: [
        'No catch de feriadoDe, antes de devolver null, chame registrar com o que aconteceu: registrar(`AVISO feriado de ${data} não consultado: ${e.message}`).',
        'É o log que conta, no dia seguinte, por que as saídas daquela tarde vieram sem feriado.',
      ],
      csharp: [
        'No catch de Feriados.De, antes de devolver null, registre o que aconteceu: Log.Registrar($"AVISO feriado de {data} não consultado: {e.Message}");',
        'É o log que conta, no dia seguinte, por que as saídas daquela tarde vieram sem feriado.',
      ],
      java: [
        'No catch de Feriados.de, antes de devolver null, registre o que aconteceu: Log.registrar("AVISO feriado de " + data + " não consultado: " + e.getMessage());',
        'É o log que conta, no dia seguinte, por que as saídas daquela tarde vieram sem feriado.',
      ],
    },
    feita: ctx => ['fora-do-ar', 'sem-internet'].every(id => (cen(ctx, id)?.log ?? '').split('\n').some(l => /feriado|brasilapi/i.test(l) && !/^\S+ (GET|POST|PUT|DELETE) /.test(l))),
    motivo: ctx => motivoComum(ctx, ['fora-do-ar', 'sem-internet'])
      ?? 'Com a BrasilAPI caída, o log não diz nada sobre ela: registre a falha no catch, citando o feriado ou a BrasilAPI.',
  },
];

const TESTES: MetaDoServico[] = [
  {
    id: 'tres-testes',
    titulo: 'Três testes automatizados, todos passando',
    cenarios: ['testes-api'],
    pedeTestes: true,
    passos: {
      node: [
        'Crie a pasta test e, nela, validar.test.js.',
        'const { test } = require(\'node:test\'); const assert = require(\'node:assert\'); e importe as funções de ../validar.',
        'Escreva pelo menos três test(...) — uma saída certa aceita, a data que não existe recusada, vagas fora do limite recusadas —, e rode npm test.',
      ],
      csharp: [
        'O projeto de testes já existe ao lado: Clube.Testes, com o xUnit. Crie nele ValidarTestes.cs.',
        'Comece com using Clube; e uma public class ValidarTestes. Cada teste é um método com [Fact].',
        'Escreva pelo menos três — uma saída certa aceita, a data que não existe recusada, vagas fora do limite recusadas — e rode dotnet test.',
      ],
      java: [
        'No pom.xml, acrescente org.junit.jupiter:junit-jupiter:5.12.2 com <scope>test</scope>.',
        'Crie src/test/java/clube/ValidarTest.java, com import static org.junit.jupiter.api.Assertions.*; e import org.junit.jupiter.api.Test;. Cada teste é um método com @Test.',
        'Escreva pelo menos três — uma saída certa aceita, a data que não existe recusada, vagas fora do limite recusadas — e rode mvn test.',
      ],
    },
    /* Separar o código para testar não pode quebrar a API: ela continua
       respondendo, e isso viaja junto — sozinho, abriria verde. */
    feita: ctx => !!ctx.testes && ctx.testes.total >= 3 && ctx.testes.falharam === 0 && ctx.testes.passaram >= 3
      && st(ctx, 'testes-api', 0) === 200 && st(ctx, 'testes-api', 1) === 201,
    motivo: ctx => {
      if (!ctx.testes) return 'Clique em Conferir: os testes rodam junto.';
      const m = motivoComum(ctx, ['testes-api']);
      if (m) return m;
      if (st(ctx, 'testes-api', 1) !== 201) return `Os testes rodam, mas a API parou de criar saídas: criar devolveu ${descreva(r(ctx, 'testes-api', 1))}.`;
      if (ctx.testes.total === 0) return `${ctx.linguagem.comandoDeTeste} não achou nenhum teste.`;
      if (ctx.testes.falharam > 0) return `${ctx.testes.falharam} de ${ctx.testes.total} testes falharam: rode ${ctx.linguagem.comandoDeTeste} e leia o que cada um diz.`;
      return `Há ${ctx.testes.total} teste${ctx.testes.total === 1 ? '' : 's'}: o requisito pede pelo menos três.`;
    },
  },
  {
    id: 'testam-o-projeto',
    titulo: 'Os testes conferem o código do projeto',
    cenarios: ['testes-api'],
    pedeTestes: true,
    passos: {
      node: [
        'Um teste que não importa nada do projeto — assert.strictEqual(1 + 1, 2) — passa sempre, e não confere nada.',
        'O arquivo de teste importa as funções do projeto, como require(\'../validar\'), e testa elas.',
      ],
      csharp: [
        'Um teste que não usa nada do projeto — Assert.Equal(2, 1 + 1) — passa sempre, e não confere nada.',
        'O teste chama o que o projeto declara, como Validar.Saida(...), e confere a resposta. A classe Validar precisa ser public: internal não se vê de outro projeto.',
      ],
      java: [
        'Um teste que não usa nada do projeto — assertEquals(2, 1 + 1) — passa sempre, e não confere nada.',
        'O teste chama o que o projeto declara, como Validar.saida(...) e Validar.dataExiste(...), e confere a resposta. Para montar um corpo, new ObjectMapper().readTree("{...}").',
      ],
    },
    feita: ctx => ctx.linguagem.testesQueUsamOProjeto(ctx.arquivos).length > 0,
    motivo: () => 'Nenhum arquivo de teste importa código do projeto: importe as funções que você escreveu e teste elas.',
  },
];

export const METAS_DO_SERVICO: Record<LicaoDeConstrucao, MetaDoServico[]> = {
  rotas: ROTAS, entrada: ENTRADA, banco: BANCO, acesso: ACESSO, falha: FALHA, testes: TESTES,
};

/** Os cenários que as tarefas de uma lição leem. */
export const cenariosDaLicao = (licao: LicaoDeConstrucao) => CENARIOS_DO_SERVICO[licao];
