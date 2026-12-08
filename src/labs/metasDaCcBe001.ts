import { parse } from 'acorn';
import { visitar } from './esm';
import type { FalhaDoPedido, Pasta } from './nodeSimulado';
import type { PedidoHttp, RespostaHttp, RotaRegistrada } from './servidorSimulado';
import type { Bancos } from './sqliteNoNode';
import {
  AMBIENTE_8, API_PARTIDA, DADOS_DO_CLUBE, IGNORADOS_DO_GIT, PACOTE_COM_EXPRESS, PACOTE_SEM_EXPRESS,
  SERVIDOR_1, SERVIDOR_2, SERVIDOR_3, SERVIDOR_4, SERVIDOR_5, SERVIDOR_6, SERVIDOR_8, SERVIDOR_8_PARTIDA,
  AMBIENTE_DE_EXEMPLO_8, IGNORADOS_8, PACOTE_COM_AMBIENTE,
} from './referenciasDaCcBe001';

/**
 * Os nove laboratórios da CC-BE001.
 *
 * ── Uma API, nove lições ─────────────────────────────────────────────────
 * Todos abrem a mesma janela: o editor com a pasta do projeto, o terminal
 * embaixo — onde se instala o Express, se sobe o servidor e se aperta Ctrl+C
 * — e o cliente de testes ao lado, que manda pedidos para o localhost:3000.
 * O que muda é de onde se parte e o que se cobra. Cada lição parte da
 * solução de referência da anterior: é a mesma API dos membros do clube,
 * crescendo.
 *
 * ── Duas leituras ────────────────────────────────────────────────────────
 * A **conferência** sobe o programa de agora num processo escondido, do jeito
 * que o `npm start` subiria, e manda os pedidos de cada cenário. O que se
 * confere é o que volta — código, corpo e o que o terminal escreveu —, e não
 * como foi escrito: há muitos servidores certos para a mesma API. A
 * **variante** separa o certo do decorado, como na CC-FE004: quem escreveu a
 * lista de membros à mão na rota acerta a lista do clube e erra a outra.
 *
 * O **gesto** é o que a pessoa fez no cliente de testes e no terminal. Ele
 * vem com as fontes do servidor que respondeu, porque mudar o código não muda
 * o servidor que já está de pé — é a primeira coisa que esta vereda ensina, e
 * a primeira lição a cobra.
 */

export type LicaoDaCcBe001 =
  | 'primeiro' | 'rotas' | 'middleware' | 'status' | 'validar'
  | 'crud' | 'banco' | 'ambiente' | 'documentar';

export type Resposta = RespostaHttp | FalhaDoPedido;

export interface Cenario {
  id: string;
  /** Os arquivos mudados antes de subir. Sem ela, os da pessoa como estão. */
  variante?: (a: Pasta) => Pasta;
  pedidos: PedidoHttp[];
  /** Pedidos depois de parar e subir de novo, com o banco da primeira vez. */
  depoisDeReiniciar?: PedidoHttp[];
}

export interface ResultadoDoCenario {
  /** O processo ficou de pé ouvindo depois de subir. */
  subiu: boolean;
  respostas: Resposta[];
  reinicio: Resposta[];
  saida: string;
  erro: string | null;
  rotas: RotaRegistrada[];
}

export interface PedidoDoCliente {
  pedido: PedidoHttp;
  resposta: Resposta;
  /** De qual subida do servidor veio a resposta. `null` quando não havia servidor. */
  execucao: number | null;
  /** As fontes do servidor que respondeu, como estavam quando ele subiu. */
  fontes: string | null;
  /** O pedido saiu de uma rodada da coleção, e não de um envio solto. */
  rodada?: number;
}

export interface ItemDaColecao {
  nome: string;
  metodo: string;
  url: string;
  cabecalhos: [string, string][];
  corpo: string;
}

export interface ContextoDoServidor {
  arquivos: Pasta;
  /** O que o `npm install` pôs em `node_modules`. */
  modulos: Record<string, string>;
  /** A última conferência, por cenário. `null` quando não houve, ou ficou velha. */
  cenarios: Record<string, ResultadoDoCenario> | null;
  cliente: PedidoDoCliente[];
  comandos: string[];
  colecao: ItemDaColecao[];
}

export interface MetaDoServidor {
  id: string;
  titulo: string;
  passos: string[];
  feita: (ctx: ContextoDoServidor) => boolean;
  motivo?: (ctx: ContextoDoServidor) => string | undefined;
}

export interface DefinicaoDaLicaoDeServidor {
  projeto: string;
  arquivos: Pasta;
  /** Os pacotes já instalados quando a lição abre. */
  modulos: Record<string, string>;
  editaveis: string[];
  /** Arquivos que a pessoa pode criar — o `.env` não existe até alguém criá-lo. */
  criaveis?: string[];
  abre: string;
  cenarios: Cenario[];
  metas: MetaDoServidor[];
}

/** As fontes de uma pasta, para comparar o servidor que respondeu com o código de agora. */
export const fontesDe = (pasta: Pasta) =>
  JSON.stringify(Object.keys(pasta).filter(n => !/^node_modules\//.test(n)).sort().map(n => [n, pasta[n]]));

/* ────────────────────────────────────────────────────────────────────────
   Como o programa sobe
   ──────────────────────────────────────────────────────────────────────── */

export interface ComoSobe {
  principal: string;
  /** Os arquivos de `--env-file`, em ordem. */
  arquivosDeAmbiente: string[];
  /** O comando que sobe, como o terminal o escreve. */
  comando: string;
}

/** O que o `npm start` roda: o script de partida do package.json, ou `node servidor.js`. */
export function comoSobe(arquivos: Pasta): ComoSobe | { erro: string } {
  let script = 'node servidor.js';
  try {
    const pacote = JSON.parse(arquivos['package.json'] ?? '{}') as { scripts?: Record<string, string> };
    if (pacote.scripts?.start) script = pacote.scripts.start;
  } catch {
    return { erro: 'O package.json não é um JSON válido: o npm não consegue ler os scripts.' };
  }
  return lerComandoNode(script);
}

/** Lê `node [--env-file=x]... arquivo.js`. */
export function lerComandoNode(linha: string): ComoSobe | { erro: string } {
  const partes = linha.trim().split(/\s+/);
  if (partes[0] !== 'node') return { erro: `Este terminal só sobe programas com node: "${linha}" não é um deles.` };
  const arquivosDeAmbiente: string[] = [];
  let principal: string | null = null;
  for (let i = 1; i < partes.length; i++) {
    const p = partes[i];
    const m = /^--env-file(?:-if-exists)?=(.+)$/.exec(p);
    if (m) arquivosDeAmbiente.push(m[1].replace(/^\.\//, ''));
    else if (p === '--env-file') arquivosDeAmbiente.push((partes[++i] ?? '').replace(/^\.\//, ''));
    else if (!p.startsWith('-') && principal === null) principal = p.replace(/^\.\//, '');
  }
  if (!principal) return { erro: 'Falta o nome do arquivo depois de node.' };
  return { principal, arquivosDeAmbiente, comando: linha.trim() };
}

/* ────────────────────────────────────────────────────────────────────────
   A conferência
   ──────────────────────────────────────────────────────────────────────── */

export interface ProcessoParaConferir {
  pedir(p: PedidoHttp): Promise<Resposta>;
  parar(): Promise<void> | void;
  estado(): { saida: string; erro: string | null; bancos: Bancos; rotas: RotaRegistrada[]; vivo: boolean };
}

export type Subir = (pasta: Pasta, principal: string, opcoes: { modulos: Record<string, string>; env: Record<string, string>; bancos: Bancos }) => Promise<ProcessoParaConferir>;

/** Roda um cenário num processo novo, do jeito que o `npm start` subiria o programa. */
export async function rodarCenario(
  c: Cenario, arquivos: Pasta, modulos: Record<string, string>, subir: Subir, lerAmbiente: (texto: string) => Record<string, string>,
): Promise<ResultadoDoCenario> {
  const pasta = c.variante ? c.variante(arquivos) : arquivos;
  const como = comoSobe(pasta);
  const vazio = { subiu: false, respostas: [], reinicio: [], rotas: [] };
  if ('erro' in como) return { ...vazio, saida: '', erro: como.erro };
  const env: Record<string, string> = {};
  for (const a of como.arquivosDeAmbiente) {
    if (!(a in pasta)) return { ...vazio, saida: '', erro: `node: ${a}: not found` };
    Object.assign(env, lerAmbiente(pasta[a]));
  }
  const uma = async (pedidos: PedidoHttp[], bancos: Bancos) => {
    const p = await subir(pasta, como.principal, { modulos, env, bancos });
    const subiu = p.estado().vivo;
    const respostas: Resposta[] = [];
    for (const x of pedidos) respostas.push(await p.pedir(x));
    await p.parar();
    return { subiu, respostas, ...p.estado() };
  };
  const a = await uma(c.pedidos, {});
  const b = c.depoisDeReiniciar ? await uma(c.depoisDeReiniciar, a.bancos) : null;
  return {
    subiu: a.subiu, respostas: a.respostas, reinicio: b?.respostas ?? [],
    saida: a.saida + (b?.saida ?? ''), erro: a.erro ?? b?.erro ?? null, rotas: a.rotas,
  };
}

/* ────────────────────────────────────────────────────────────────────────
   Ferramentas
   ──────────────────────────────────────────────────────────────────────── */

const corpoJson = (corpo: unknown): [string, string][] => {
  const t = JSON.stringify(corpo);
  return [['content-type', 'application/json'], ['content-length', String(new TextEncoder().encode(t).length)]];
};

export const pedir = (metodo: string, caminho: string, corpo?: unknown, extra: [string, string][] = [], porta = 3000): PedidoHttp => {
  const texto = corpo === undefined ? '' : typeof corpo === 'string' ? corpo : JSON.stringify(corpo);
  const cab: [string, string][] = [['host', `localhost:${porta}`], ['accept', '*/*'], ['user-agent', 'cliente-de-testes/1.0']];
  if (texto) cab.push(...(typeof corpo === 'string'
    ? [['content-type', 'application/json'], ['content-length', String(new TextEncoder().encode(texto).length)]] as [string, string][]
    : corpoJson(corpo)));
  return { metodo, caminho, porta, cabecalhos: [...cab, ...extra], corpo: texto };
};

export const ehResposta = (r: Resposta | undefined): r is RespostaHttp => !!r && !('falha' in r);
const status = (r: Resposta | undefined) => (ehResposta(r) ? r.status : null);
export function jsonDe(r: Resposta | undefined): unknown {
  if (!ehResposta(r)) return undefined;
  try { return JSON.parse(r.corpo); } catch { return undefined; }
}

const resultado = (ctx: ContextoDoServidor, id: string) => ctx.cenarios?.[id];
const resp = (ctx: ContextoDoServidor, id: string, i: number) => resultado(ctx, id)?.respostas[i];
const respDoReinicio = (ctx: ContextoDoServidor, id: string, i: number) => resultado(ctx, id)?.reinicio[i];

const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** O motivo que vale para qualquer tarefa da conferência, na ordem em que a pessoa precisa saber. */
function motivoComum(ctx: ContextoDoServidor, cenarios: string[]): string | undefined {
  if (!ctx.modulos.express) return 'O Express não está instalado: rode npm install express no terminal.';
  if (!ctx.cenarios) return 'Clique em Conferir: o servidor sobe escondido e recebe os pedidos de teste.';
  for (const id of cenarios) {
    const r = resultado(ctx, id);
    if (!r) return 'Clique em Conferir de novo.';
    if (!r.subiu) {
      const e = r.erro?.split('\n').filter(Boolean).pop();
      return e ? `O servidor não subiu: ${e}` : 'O servidor terminou sem ficar ouvindo numa porta: falta o app.listen.';
    }
    const caiu = [...r.respostas, ...r.reinicio].find(x => !ehResposta(x) && x.falha === 'caiu');
    if (caiu) {
      const e = r.erro?.split('\n').filter(Boolean).pop();
      return `O servidor caiu durante os testes${e ? `: ${e}` : '.'}`;
    }
    const recusado = [...r.respostas, ...r.reinicio].find(x => !ehResposta(x) && x.falha === 'recusado');
    if (recusado) return 'O servidor subiu, mas não na porta que os testes procuram.';
    const sem = [...r.respostas, ...r.reinicio].find(x => !ehResposta(x));
    if (sem) return 'Um pedido ficou sem resposta: alguma rota termina sem res.send, res.json ou res.sendStatus.';
  }
  return undefined;
}

const descreva = (r: Resposta | undefined) =>
  !r ? 'nada' : ehResposta(r) ? `${r.status} ${r.mensagem}${r.corpo ? ` com ${r.corpo.length > 80 ? `${r.corpo.slice(0, 80)}…` : r.corpo}` : ''}` : r.mensagem;

/** As respostas que o cliente de testes recebeu de um servidor que rodava o código de agora. */
const doClienteDeAgora = (ctx: ContextoDoServidor) => {
  const agora = fontesDe(ctx.arquivos);
  return ctx.cliente.filter(p => p.fontes === agora);
};

const caminhoSemBusca = (c: string) => c.split('?')[0];

/* ────────────────────────────────────────────────────────────────────────
   Os dados do clube, e as outras listas da conferência
   ──────────────────────────────────────────────────────────────────────── */

export interface Membro { id: number; nome: string; unidade: string; idade: number }

const MEMBROS_DO_CLUBE: Membro[] = [
  { id: 1, nome: 'Ana Clara Ribeiro', unidade: 'Águia', idade: 12 },
  { id: 2, nome: 'Bruno Tavares', unidade: 'Onça', idade: 11 },
  { id: 3, nome: 'Carla Menezes', unidade: 'Tucano', idade: 13 },
  { id: 4, nome: 'Davi Lacerda', unidade: 'Águia', idade: 10 },
  { id: 5, nome: 'Elisa Prado', unidade: 'Lobo-guará', idade: 14 },
  { id: 6, nome: 'Felipe Araújo', unidade: 'Onça', idade: 12 },
];

/* A outra lista: outros nomes, outros ids, uma unidade a mais. Quem escreveu
   os membros do clube dentro da rota acerta a primeira e erra esta. */
const MEMBROS_DA_VARIANTE: Membro[] = [
  { id: 10, nome: 'Gustavo Lima', unidade: 'Tucano', idade: 13 },
  { id: 11, nome: 'Helena Costa', unidade: 'Pantera', idade: 12 },
  { id: 12, nome: 'Igor Nunes', unidade: 'Tucano', idade: 11 },
  { id: 13, nome: 'Júlia Freitas', unidade: 'Águia', idade: 15 },
];

const DADOS_DA_VARIANTE = `const UNIDADES = ['Águia', 'Onça', 'Tucano', 'Lobo-guará', 'Pantera'];

const MEMBROS = [
${MEMBROS_DA_VARIANTE.map(m => `  { id: ${m.id}, nome: '${m.nome}', unidade: '${m.unidade}', idade: ${m.idade} },`).join('\n')}
];

module.exports = { UNIDADES, MEMBROS };
`;

const comOutrosDados = (a: Pasta): Pasta => ({ ...a, 'dados.js': DADOS_DA_VARIANTE });
const comAmbiente = (env: string) => (a: Pasta): Pasta => ({ ...a, '.env': env });

/* ────────────────────────────────────────────────────────────────────────
   Leitura do código, para as duas tarefas que só se respondem olhando o texto
   ──────────────────────────────────────────────────────────────────────── */

function arvore(codigo: string) {
  for (const sourceType of ['script', 'module'] as const) {
    try { return parse(codigo, { ecmaVersion: 'latest', sourceType }); } catch { /* tenta o outro */ }
  }
  return null;
}

/**
 * Algum `prepare` ou `exec` recebe o comando montado com o valor dentro —
 * crase com `${}`, ou `+`? É a porta da injeção de SQL, e o resultado certo
 * não a denuncia: o nome comum entra bem dos dois jeitos.
 */
export function comandoColado(codigo: string): boolean {
  const a = arvore(codigo);
  if (!a) return false;
  let colado = false;
  visitar(a as never, raw => {
    const n = raw as unknown as Record<string, unknown> & { type: string };
    if (n.type !== 'CallExpression') return;
    const c = n.callee as Record<string, unknown> & { type: string };
    const p = c.type === 'MemberExpression' ? (c.property as { name?: string }).name : undefined;
    if (p !== 'prepare' && p !== 'exec') return;
    const arg = (n.arguments as (Record<string, unknown> & { type: string })[])[0];
    if (!arg) return;
    if (arg.type === 'TemplateLiteral' && (arg.expressions as unknown[]).length > 0) colado = true;
    if (arg.type === 'BinaryExpression' && arg.operator === '+') colado = true;
  });
  return colado;
}

/* ────────────────────────────────────────────────────────────────────────
   Módulo 1 — o primeiro servidor
   ──────────────────────────────────────────────────────────────────────── */

const MODELO_1 = `// O servidor do clube.
//
// 1. No terminal, instale o Express:  npm install express
// 2. Escreva aqui um servidor que responda GET / com um texto
//    e que ouça na porta 3000.
// 3. Suba o servidor com:  node servidor.js
//    e mande um GET para http://localhost:3000 pelo cliente de testes.
`;

const instalouExpress = (ctx: ContextoDoServidor) => {
  try {
    const p = JSON.parse(ctx.arquivos['package.json'] ?? '{}') as { dependencies?: Record<string, string> };
    return !!p.dependencies?.express && !!ctx.modulos.express;
  } catch { return false; }
};

const respostasDaRaiz = (ctx: ContextoDoServidor) =>
  ctx.cliente.filter(p => p.pedido.metodo === 'GET' && caminhoSemBusca(p.pedido.caminho) === '/' && status(p.resposta) === 200);

const PRIMEIRO: DefinicaoDaLicaoDeServidor = {
  projeto: 'api-do-clube',
  abre: 'servidor.js',
  arquivos: { 'package.json': PACOTE_SEM_EXPRESS, 'servidor.js': MODELO_1 },
  modulos: {},
  editaveis: ['servidor.js'],
  cenarios: [{ id: 'raiz', pedidos: [pedir('GET', '/'), pedir('GET', '/nada')] }],
  metas: [
    {
      id: 'instalou',
      titulo: 'Instalar o Express no projeto',
      passos: [
        'No terminal, embaixo, digite npm install express e aperte Enter.',
        'Abra o package.json: o Express aparece em "dependencies".',
      ],
      feita: instalouExpress,
      motivo: () => 'O Express ainda não está no projeto: rode npm install express no terminal.',
    },
    {
      id: 'responde',
      titulo: 'Escrever um servidor que responde GET / na porta 3000',
      passos: [
        'No servidor.js, comece com const express = require(\'express\'); e const app = express();.',
        'Escreva a rota: app.get(\'/\', (req, res) => { res.send(\'Olá!\'); });',
        'No fim, app.listen(3000, () => console.log(\'Servidor ouvindo\'));',
        'Clique em Conferir.',
      ],
      feita: ctx => {
        const r = resp(ctx, 'raiz', 0);
        return ehResposta(r) && r.status === 200 && r.corpo.trim().length > 0 && status(resp(ctx, 'raiz', 1)) === 404;
      },
      motivo: ctx => motivoComum(ctx, ['raiz']) ?? `O GET / respondeu ${descreva(resp(ctx, 'raiz', 0))}.`,
    },
    {
      id: 'pediu',
      titulo: 'Subir o servidor e mandar um GET pelo cliente de testes',
      passos: [
        'No terminal, digite node servidor.js. A linha do console.log aparece, e o terminal fica ocupado: o servidor está de pé.',
        'No cliente de testes, deixe GET e http://localhost:3000, e clique em Enviar.',
        'A resposta chega com 200 OK e o seu texto.',
      ],
      feita: ctx => respostasDaRaiz(ctx).length > 0,
      motivo: ctx => (ctx.cliente.some(p => !ehResposta(p.resposta) && p.resposta.falha === 'recusado')
        ? 'O cliente bateu na porta 3000 e ninguém atendeu: suba o servidor no terminal antes de enviar.'
        : 'Mande um GET para http://localhost:3000 pelo cliente de testes.'),
    },
    {
      id: 'subiu-de-novo',
      titulo: 'Mudar o texto e ver a resposta mudar',
      passos: [
        'Com o servidor de pé, mude o texto do res.send e salve.',
        'Envie o GET de novo: a resposta é a antiga. O servidor que está rodando leu o arquivo quando subiu.',
        'No terminal, aperte Ctrl+C (ou o botão Parar) e suba de novo com node servidor.js.',
        'Envie o GET outra vez: agora vem o texto novo.',
      ],
      feita: ctx => {
        const r = respostasDaRaiz(ctx);
        return r.some(a => r.some(b => a.execucao !== b.execucao && ehResposta(a.resposta) && ehResposta(b.resposta) && a.resposta.corpo !== b.resposta.corpo));
      },
      motivo: ctx => (respostasDaRaiz(ctx).length === 0
        ? 'Primeiro mande um GET / pelo cliente e receba o 200.'
        : 'Ainda não veio um texto diferente de outra subida do servidor: mude o texto, pare com Ctrl+C e suba de novo.'),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   Módulo 2 — rotas que leem
   ──────────────────────────────────────────────────────────────────────── */

const MODELO_2 = SERVIDOR_1.replace(`const app = express();
`, `const { MEMBROS } = require('./dados');

const app = express();
`).replace(`app.listen(3000`, `// Falta: GET /membros, que devolve a lista em JSON — e, com ?unidade=, só os daquela unidade.
// Falta: GET /membros/:id, que devolve um membro só.

app.listen(3000`);

const naUnidade = (lista: Membro[], u: string) => lista.filter(m => m.unidade === u);

const ROTAS: DefinicaoDaLicaoDeServidor = {
  projeto: 'api-do-clube',
  abre: 'servidor.js',
  arquivos: { 'package.json': PACOTE_COM_EXPRESS, 'dados.js': DADOS_DO_CLUBE, 'servidor.js': MODELO_2 },
  modulos: { express: '5.1.0' },
  editaveis: ['servidor.js'],
  cenarios: [
    {
      id: 'clube',
      pedidos: [
        pedir('GET', '/membros'), pedir('GET', '/membros/3'),
        pedir('GET', '/membros?unidade=On%C3%A7a'), pedir('GET', '/membros?unidade=%C3%81guia'),
      ],
    },
    {
      id: 'outra-lista',
      variante: comOutrosDados,
      pedidos: [pedir('GET', '/membros'), pedir('GET', '/membros/12'), pedir('GET', '/membros?unidade=Tucano')],
    },
  ],
  metas: [
    {
      id: 'lista',
      titulo: 'GET /membros devolve a lista em JSON',
      passos: [
        'Escreva app.get(\'/membros\', (req, res) => { ... }).',
        'Dentro, res.json(MEMBROS): o Express transforma a lista em JSON e põe o Content-Type.',
        'Não copie os membros para dentro da rota: a conferência troca o dados.js por outra lista.',
      ],
      feita: ctx => igual(jsonDe(resp(ctx, 'clube', 0)), MEMBROS_DO_CLUBE) && igual(jsonDe(resp(ctx, 'outra-lista', 0)), MEMBROS_DA_VARIANTE),
      motivo: ctx => motivoComum(ctx, ['clube', 'outra-lista'])
        ?? (igual(jsonDe(resp(ctx, 'clube', 0)), MEMBROS_DO_CLUBE)
          ? 'Com outra lista no dados.js, o GET /membros continuou devolvendo a do clube: a lista foi escrita dentro da rota.'
          : `O GET /membros respondeu ${descreva(resp(ctx, 'clube', 0))}.`),
    },
    {
      id: 'um',
      titulo: 'GET /membros/:id devolve o membro daquele id',
      passos: [
        'Escreva app.get(\'/membros/:id\', ...). O que vier no lugar de :id chega em req.params.id.',
        'req.params.id é texto: "3" não é igual a 3. Converta com Number(req.params.id) antes de comparar.',
        'Ache o membro com MEMBROS.find(m => m.id === id) e devolva com res.json.',
      ],
      feita: ctx => igual(jsonDe(resp(ctx, 'clube', 1)), MEMBROS_DO_CLUBE[2]) && igual(jsonDe(resp(ctx, 'outra-lista', 1)), MEMBROS_DA_VARIANTE[2]),
      motivo: ctx => {
        const m = motivoComum(ctx, ['clube', 'outra-lista']);
        if (m) return m;
        const r = resp(ctx, 'clube', 1);
        if (ehResposta(r) && r.status === 200 && r.corpo === '') {
          return 'O GET /membros/3 voltou 200 sem corpo nenhum: o find não achou ninguém. O id da rota chega como texto — compare com Number(req.params.id).';
        }
        return `O GET /membros/3 respondeu ${descreva(r)}.`;
      },
    },
    {
      id: 'filtro',
      titulo: 'GET /membros?unidade=Onça devolve só os da unidade',
      passos: [
        'Na rota de /membros, leia a busca: const { unidade } = req.query;.',
        'Se veio unidade, devolva MEMBROS.filter(m => m.unidade === unidade); se não veio, a lista inteira.',
        'No cliente, mande GET http://localhost:3000/membros?unidade=Onça.',
      ],
      feita: ctx => igual(jsonDe(resp(ctx, 'clube', 2)), naUnidade(MEMBROS_DO_CLUBE, 'Onça'))
        && igual(jsonDe(resp(ctx, 'clube', 3)), naUnidade(MEMBROS_DO_CLUBE, 'Águia'))
        && igual(jsonDe(resp(ctx, 'outra-lista', 2)), naUnidade(MEMBROS_DA_VARIANTE, 'Tucano')),
      motivo: ctx => motivoComum(ctx, ['clube', 'outra-lista']) ?? `O GET /membros?unidade=Onça respondeu ${descreva(resp(ctx, 'clube', 2))}.`,
    },
    {
      id: 'testou',
      titulo: 'Testar as duas rotas no cliente de testes',
      passos: [
        'Suba o servidor com o código de agora.',
        'No cliente, mande um GET para /membros/2 e outro para /membros?unidade=Tucano.',
        'Os dois têm de voltar 200.',
      ],
      feita: ctx => {
        const ok = doClienteDeAgora(ctx).filter(p => p.pedido.metodo === 'GET' && status(p.resposta) === 200);
        return ok.some(p => /^\/membros\/\d+\/?$/.test(caminhoSemBusca(p.pedido.caminho)))
          && ok.some(p => /^\/membros\/?\?.*unidade=/.test(p.pedido.caminho));
      },
      motivo: () => 'Mande os dois pedidos pelo cliente, com o servidor rodando o código de agora — se você mudou o código, suba de novo.',
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   Módulo 3 — middleware
   ──────────────────────────────────────────────────────────────────────── */

const MODELO_3 = SERVIDOR_2
  .replace(`const app = express();
`, `const app = express();

const proximoId = () => Math.max(0, ...MEMBROS.map(m => m.id)) + 1;
`)
  .replace(`app.listen(3000`, `// Cadastra um membro novo. O corpo chega em JSON:
// { "nome": "...", "unidade": "...", "idade": 12 }
app.post('/membros', (req, res) => {
  const { nome, unidade, idade } = req.body;
  const novo = { id: proximoId(), nome, unidade, idade };
  MEMBROS.push(novo);
  res.json(novo);
});

app.listen(3000`);

const GABRIEL = { nome: 'Gabriel Souza', unidade: 'Tucano', idade: 11 };

const MIDDLEWARE: DefinicaoDaLicaoDeServidor = {
  projeto: 'api-do-clube',
  abre: 'servidor.js',
  arquivos: { 'package.json': PACOTE_COM_EXPRESS, 'dados.js': DADOS_DO_CLUBE, 'servidor.js': MODELO_3 },
  modulos: { express: '5.1.0' },
  editaveis: ['servidor.js'],
  cenarios: [
    { id: 'cadastro', pedidos: [pedir('POST', '/membros', GABRIEL), pedir('GET', '/membros'), pedir('GET', '/nada')] },
    { id: 'json-quebrado', pedidos: [pedir('POST', '/membros', '{"nome": "Gabriel"')] },
  ],
  metas: [
    {
      id: 'corpo-lido',
      titulo: 'Ler o corpo JSON do POST',
      passos: [
        'Mande pelo cliente um POST para /membros com um corpo JSON. A resposta é um 500: req.body é undefined.',
        'O Express não lê o corpo sozinho. Antes das rotas, escreva app.use(express.json());.',
        'Suba de novo e mande o POST outra vez.',
      ],
      feita: ctx => {
        const novo = jsonDe(resp(ctx, 'cadastro', 0)) as Partial<Membro> | undefined;
        const lista = jsonDe(resp(ctx, 'cadastro', 1));
        return (status(resp(ctx, 'cadastro', 0)) ?? 0) < 300 && novo?.nome === GABRIEL.nome
          && Array.isArray(lista) && lista.some((m: Membro) => m.nome === GABRIEL.nome);
      },
      motivo: ctx => {
        const m = motivoComum(ctx, ['cadastro']);
        if (m) return m;
        const r = resp(ctx, 'cadastro', 0);
        if (ehResposta(r) && /req\.body|reading 'nome'|property 'nome'/.test(r.corpo)) {
          return 'O POST respondeu 500 porque req.body é undefined: falta o app.use(express.json()) antes das rotas.';
        }
        return `O POST /membros respondeu ${descreva(r)}.`;
      },
    },
    {
      id: 'registro',
      titulo: 'Escrever no terminal uma linha para cada pedido',
      passos: [
        'Escreva um middleware seu: app.use((req, res, next) => { console.log(req.method, req.url); next(); });.',
        'Ponha-o antes das rotas: um middleware escrito depois delas só roda para o pedido que nenhuma rota respondeu.',
        'Sem o next(), o pedido para ali e o cliente fica esperando.',
      ],
      feita: ctx => {
        const s = resultado(ctx, 'cadastro')?.saida ?? '';
        return /POST \/membros/.test(s) && /GET \/membros/.test(s) && /GET \/nada/.test(s)
          && ehResposta(resp(ctx, 'cadastro', 1));
      },
      motivo: ctx => {
        const m = motivoComum(ctx, ['cadastro']);
        if (m) return m;
        const s = resultado(ctx, 'cadastro')?.saida ?? '';
        if (/GET \/nada/.test(s) && !/GET \/membros/.test(s)) {
          return 'Só o pedido de /nada apareceu no terminal: o middleware está escrito depois das rotas.';
        }
        return 'O terminal não mostrou uma linha com o método e o caminho de cada pedido.';
      },
    },
    {
      id: 'erro-em-json',
      titulo: 'Responder o erro em JSON, com o código certo',
      passos: [
        'Mande um POST com o JSON quebrado — {"nome": "Gabriel" sem a chave de fechar. Volta uma página HTML de erro.',
        'Depois de todas as rotas, escreva um middleware de erro, com quatro parâmetros: app.use((err, req, res, next) => { ... }).',
        'Dentro, responda res.status(err.status ?? 500).json({ erro: err.message }).',
      ],
      feita: ctx => {
        const r = resp(ctx, 'json-quebrado', 0);
        const j = jsonDe(r) as { erro?: unknown } | undefined;
        return status(r) === 400 && typeof j?.erro === 'string';
      },
      motivo: ctx => {
        const m = motivoComum(ctx, ['json-quebrado']);
        if (m) return m;
        const r = resp(ctx, 'json-quebrado', 0);
        if (ehResposta(r) && r.status === 500 && jsonDe(r)) return 'O erro veio em JSON, mas com 500: o JSON quebrado é culpa de quem pediu, e o err.status diz 400.';
        if (ehResposta(r) && /<pre>/.test(r.corpo)) return 'O JSON quebrado ainda volta como a página HTML de erro do Express: falta o middleware de erro, com quatro parâmetros, depois das rotas.';
        return `O POST com JSON quebrado respondeu ${descreva(r)}.`;
      },
    },
    {
      id: 'enviou-json',
      titulo: 'Mandar um POST com corpo JSON pelo cliente',
      passos: [
        'No cliente, escolha POST e o endereço http://localhost:3000/membros.',
        'Na aba Corpo, escreva { "nome": "Seu Nome", "unidade": "Tucano", "idade": 11 }.',
        'Envie, com o servidor rodando o código de agora: a resposta traz o membro com o id.',
      ],
      feita: ctx => doClienteDeAgora(ctx).some(p => p.pedido.metodo === 'POST' && (status(p.resposta) ?? 999) < 300
        && p.pedido.cabecalhos.some(([k, v]) => k.toLowerCase() === 'content-type' && /json/.test(v))),
      motivo: () => 'Mande o POST pelo cliente, com o corpo em JSON, ao servidor rodando o código de agora.',
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   Módulo 4 — códigos de status
   ──────────────────────────────────────────────────────────────────────── */

const MODELO_4 = SERVIDOR_3.replace(`// O erro que chega até aqui`, `// Remove um membro.
app.delete('/membros/:id', (req, res) => {
  const i = MEMBROS.findIndex(m => m.id === Number(req.params.id));
  MEMBROS.splice(i, 1);
  res.send('Apagado');
});

// O erro que chega até aqui`);

const STATUS: DefinicaoDaLicaoDeServidor = {
  projeto: 'api-do-clube',
  abre: 'servidor.js',
  arquivos: { 'package.json': PACOTE_COM_EXPRESS, 'dados.js': DADOS_DO_CLUBE, 'servidor.js': MODELO_4 },
  modulos: { express: '5.1.0' },
  editaveis: ['servidor.js'],
  cenarios: [{
    id: 'codigos',
    pedidos: [
      pedir('GET', '/membros/99'),
      pedir('POST', '/membros', GABRIEL),
      pedir('DELETE', '/membros/2'),
      pedir('GET', '/membros/2'),
      pedir('DELETE', '/membros/99'),
      pedir('GET', '/membros'),
    ],
  }],
  metas: [
    {
      id: 'nao-encontrado',
      titulo: 'Membro que não existe responde 404, com o erro em JSON',
      passos: [
        'Mande GET /membros/99 pelo cliente: volta 200, sem corpo nenhum. Para quem pediu, parece que deu certo.',
        'Na rota, se o find não achou ninguém, responda res.status(404).json({ erro: \'Membro não encontrado\' }).',
        'O return na frente impede que a rota continue e tente responder duas vezes.',
      ],
      feita: ctx => {
        const r = resp(ctx, 'codigos', 0);
        return status(r) === 404 && typeof (jsonDe(r) as { erro?: unknown } | undefined)?.erro === 'string' && status(resp(ctx, 'codigos', 3)) === 404;
      },
      motivo: ctx => motivoComum(ctx, ['codigos']) ?? `O GET /membros/99 respondeu ${descreva(resp(ctx, 'codigos', 0))}.`,
    },
    {
      id: 'criado',
      titulo: 'Cadastro responde 201 Created, com o membro criado',
      passos: [
        'No POST, troque res.json(novo) por res.status(201).json(novo).',
        '201 diz "criei uma coisa nova"; 200 diz só "deu certo".',
      ],
      feita: ctx => {
        const r = resp(ctx, 'codigos', 1);
        const j = jsonDe(r) as Partial<Membro> | undefined;
        return status(r) === 201 && j?.nome === GABRIEL.nome && typeof j?.id === 'number';
      },
      motivo: ctx => motivoComum(ctx, ['codigos']) ?? `O POST /membros respondeu ${descreva(resp(ctx, 'codigos', 1))}.`,
    },
    {
      id: 'sem-conteudo',
      titulo: 'Remover responde 204 No Content, sem corpo',
      passos: [
        'No DELETE, troque res.send(\'Apagado\') por res.sendStatus(204).',
        '204 diz "feito, e não há nada para devolver": o corpo vai vazio.',
      ],
      feita: ctx => {
        const r = resp(ctx, 'codigos', 2);
        return ehResposta(r) && r.status === 204 && r.corpo === '';
      },
      motivo: ctx => motivoComum(ctx, ['codigos']) ?? `O DELETE /membros/2 respondeu ${descreva(resp(ctx, 'codigos', 2))}.`,
    },
    {
      id: 'nao-apaga-outro',
      titulo: 'Remover quem não existe responde 404, sem apagar ninguém',
      passos: [
        'Mande DELETE /membros/99 e depois GET /membros: sumiu o último membro da lista.',
        'O findIndex devolve -1 quando não acha, e splice(-1, 1) remove o último.',
        'Antes do splice, se i for -1, responda 404 com o erro em JSON.',
      ],
      feita: ctx => {
        const lista = jsonDe(resp(ctx, 'codigos', 5));
        return status(resp(ctx, 'codigos', 4)) === 404 && Array.isArray(lista)
          && lista.length === MEMBROS_DO_CLUBE.length && lista.some((m: Membro) => m.id === 6);
      },
      motivo: ctx => {
        const m = motivoComum(ctx, ['codigos']);
        if (m) return m;
        const lista = jsonDe(resp(ctx, 'codigos', 5));
        if (Array.isArray(lista) && !lista.some((x: Membro) => x.id === 6)) {
          return 'Depois do DELETE /membros/99, o Felipe — o último da lista — sumiu: o splice recebeu -1.';
        }
        return `O DELETE /membros/99 respondeu ${descreva(resp(ctx, 'codigos', 4))}.`;
      },
    },
    {
      id: 'viu-os-codigos',
      titulo: 'Ver no cliente 200, 201, 204 e 404',
      passos: [
        'Com o servidor rodando o código de agora, faça pelo cliente os pedidos que dão cada um dos quatro.',
        'A linha de status, em cima da resposta, mostra o código e o nome dele.',
      ],
      feita: ctx => {
        const vistos = new Set(doClienteDeAgora(ctx).map(p => status(p.resposta)));
        return [200, 201, 204, 404].every(c => vistos.has(c));
      },
      motivo: ctx => {
        const vistos = new Set(doClienteDeAgora(ctx).map(p => status(p.resposta)));
        const faltam = [200, 201, 204, 404].filter(c => !vistos.has(c));
        return `Ainda não chegou ${faltam.join(', ')} ao cliente, vindo do servidor com o código de agora.`;
      },
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   Módulo 5 — validar o que o cliente manda
   ──────────────────────────────────────────────────────────────────────── */

const INVALIDOS: { corpo: unknown; o_que: string }[] = [
  { corpo: {}, o_que: 'nome' },
  { corpo: { nome: '   ', unidade: 'Águia', idade: 12 }, o_que: 'nome' },
  { corpo: { nome: 'Gabi', unidade: 'Águia', idade: 'doze' }, o_que: 'idade' },
  { corpo: { nome: 'Gabi', unidade: 'Águia', idade: 12.5 }, o_que: 'idade' },
  { corpo: { nome: 'Gabi', unidade: 'Águia', idade: 9 }, o_que: 'idade' },
  { corpo: { nome: 'Gabi', unidade: 'Águia', idade: 16 }, o_que: 'idade' },
  { corpo: { nome: 'Gabi', unidade: 'Pantera', idade: 12 }, o_que: 'unidade' },
];

/* O cadastro chega encurtado — o corpo inteiro espalhado no membro novo —,
   que é como o atalho aparece na vida: escreve-se menos, e o cliente passa a
   escolher o próprio id. */
const MODELO_5 = SERVIDOR_4.replace(`  const { nome, unidade, idade } = req.body;
  const novo = { id: proximoId(), nome, unidade, idade };`, `  const novo = { id: proximoId(), ...req.body };`);

const VALIDAR: DefinicaoDaLicaoDeServidor = {
  projeto: 'api-do-clube',
  abre: 'servidor.js',
  arquivos: { 'package.json': PACOTE_COM_EXPRESS, 'dados.js': DADOS_DO_CLUBE, 'servidor.js': MODELO_5 },
  modulos: { express: '5.1.0' },
  editaveis: ['servidor.js'],
  cenarios: [
    { id: 'invalidos', pedidos: [...INVALIDOS.map(x => pedir('POST', '/membros', x.corpo)), pedir('GET', '/membros')] },
    {
      id: 'valido',
      pedidos: [
        pedir('POST', '/membros', { nome: 'Gabi Souza', unidade: 'Tucano', idade: 11, id: 1, admin: true }),
        pedir('GET', '/membros/1'),
        pedir('GET', '/membros'),
      ],
    },
    { id: 'outra-unidade', variante: comOutrosDados, pedidos: [pedir('POST', '/membros', { nome: 'Gabi', unidade: 'Pantera', idade: 12 })] },
  ],
  metas: [
    ...(['nome', 'idade', 'unidade'] as const).map((campo): MetaDoServidor => ({
      id: campo,
      titulo: campo === 'nome' ? 'Recusar o cadastro sem nome, com 400'
        : campo === 'idade' ? 'Recusar idade que não é um inteiro de 10 a 15, com 400'
          : 'Recusar unidade que não é do clube, com 400',
      passos: campo === 'nome' ? [
        'Escreva uma função validarMembro(corpo) que devolve a lista do que está errado.',
        'O nome tem de ser texto, e não pode ser só espaços: typeof corpo.nome !== \'string\' || corpo.nome.trim() === \'\'.',
        'No POST, se a lista não estiver vazia, responda res.status(400).json({ erros }) e não cadastre nada.',
      ] : campo === 'idade' ? [
        'A idade tem de ser número inteiro: Number.isInteger(corpo.idade) recusa "doze" e 12.5 de uma vez.',
        'E tem de estar entre 10 e 15 — confira os dois lados.',
      ] : [
        'A unidade tem de estar na lista UNIDADES do dados.js: UNIDADES.includes(corpo.unidade).',
        'Use a lista, e não os nomes escritos à mão: a conferência abre uma unidade nova no dados.js.',
      ],
      feita: ctx => {
        const idx = INVALIDOS.map((x, i) => (x.o_que === campo ? i : -1)).filter(i => i >= 0);
        const lista = jsonDe(resp(ctx, 'invalidos', INVALIDOS.length));
        const recusou = idx.every(i => status(resp(ctx, 'invalidos', i)) === 400 && typeof jsonDe(resp(ctx, 'invalidos', i)) === 'object');
        const ninguem = Array.isArray(lista) && lista.length === MEMBROS_DO_CLUBE.length;
        const extra = campo !== 'unidade' || status(resp(ctx, 'outra-unidade', 0)) === 201;
        return recusou && ninguem && extra;
      },
      motivo: ctx => {
        const m = motivoComum(ctx, campo === 'unidade' ? ['invalidos', 'outra-unidade'] : ['invalidos']);
        if (m) return m;
        const i = INVALIDOS.findIndex((x, k) => x.o_que === campo && status(resp(ctx, 'invalidos', k)) !== 400);
        if (i >= 0) return `O POST com ${JSON.stringify(INVALIDOS[i].corpo)} respondeu ${descreva(resp(ctx, 'invalidos', i))}.`;
        const lista = jsonDe(resp(ctx, 'invalidos', INVALIDOS.length));
        if (Array.isArray(lista) && lista.length !== MEMBROS_DO_CLUBE.length) return 'Os pedidos recusados entraram na lista mesmo assim: o return tem de vir antes do push.';
        return 'Com uma unidade nova no dados.js, o cadastro nela foi recusado: as unidades estão escritas à mão na validação.';
      },
    })),
    {
      id: 'so-o-conferido',
      titulo: 'Gravar só os campos conferidos, com o id do servidor',
      passos: [
        'Um cliente pode mandar "id": 1 e "admin": true junto. Se o novo membro for o corpo inteiro, ele entra com o id de outra pessoa.',
        'Monte o novo membro campo por campo: { id: proximoId(), nome: corpo.nome.trim(), unidade: corpo.unidade, idade: corpo.idade }.',
      ],
      feita: ctx => {
        const novo = jsonDe(resp(ctx, 'valido', 0)) as Record<string, unknown> | undefined;
        const ana = jsonDe(resp(ctx, 'valido', 1)) as Partial<Membro> | undefined;
        const lista = jsonDe(resp(ctx, 'valido', 2));
        return status(resp(ctx, 'valido', 0)) === 201 && novo?.id === 7 && !('admin' in (novo ?? {}))
          && ana?.nome === 'Ana Clara Ribeiro' && Array.isArray(lista) && lista.length === 7;
      },
      motivo: ctx => {
        const m = motivoComum(ctx, ['valido']);
        if (m) return m;
        const novo = jsonDe(resp(ctx, 'valido', 0)) as Record<string, unknown> | undefined;
        if (novo && 'admin' in novo) return 'O membro criado guardou o "admin": true que o cliente mandou.';
        if (novo?.id === 1) return 'O membro criado ficou com o id 1, que é da Ana: o id veio do corpo do pedido.';
        return `O POST válido respondeu ${descreva(resp(ctx, 'valido', 0))}.`;
      },
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   Módulo 6 — o CRUD completo
   ──────────────────────────────────────────────────────────────────────── */

const MODELO_6 = SERVIDOR_5.replace(`app.delete('/membros/:id'`, `// Um link para apagar, que a secretaria pediu para pôr no site.
app.get('/membros/:id/apagar', (req, res) => {
  const i = MEMBROS.findIndex(m => m.id === Number(req.params.id));
  if (i !== -1) MEMBROS.splice(i, 1);
  res.send('Apagado');
});

// Falta: PUT /membros/:id, que troca os dados de um membro.

app.delete('/membros/:id'`);

const CARLA_14 = { nome: 'Carla Menezes', unidade: 'Tucano', idade: 14 };

const CRUD: DefinicaoDaLicaoDeServidor = {
  projeto: 'api-do-clube',
  abre: 'servidor.js',
  arquivos: { 'package.json': PACOTE_COM_EXPRESS, 'dados.js': DADOS_DO_CLUBE, 'servidor.js': MODELO_6 },
  modulos: { express: '5.1.0' },
  editaveis: ['servidor.js'],
  cenarios: [
    {
      id: 'alterar',
      pedidos: [
        pedir('PUT', '/membros/3', CARLA_14), pedir('GET', '/membros/3'),
        pedir('PUT', '/membros/99', CARLA_14), pedir('PUT', '/membros/3', { nome: '', unidade: 'Tucano', idade: 14 }),
        pedir('GET', '/membros/3'),
      ],
    },
    { id: 'link', pedidos: [pedir('GET', '/membros/2/apagar'), pedir('GET', '/membros/2')] },
    {
      id: 'ciclo',
      pedidos: [
        pedir('POST', '/membros', GABRIEL), pedir('GET', '/membros/7'),
        pedir('PUT', '/membros/7', { ...GABRIEL, idade: 12 }), pedir('GET', '/membros/7'),
        pedir('DELETE', '/membros/7'), pedir('GET', '/membros/7'),
      ],
    },
  ],
  metas: [
    {
      id: 'alterar',
      titulo: 'PUT /membros/:id troca os dados e devolve o membro como ficou',
      passos: [
        'Escreva app.put(\'/membros/:id\', ...).',
        'Ache o membro; se não houver, 404. Valide o corpo com a mesma validarMembro do POST; se houver erro, 400.',
        'Troque nome, unidade e idade do membro achado e responda res.json(membro).',
      ],
      feita: ctx => {
        const r = jsonDe(resp(ctx, 'alterar', 0)) as Partial<Membro> | undefined;
        const depois = jsonDe(resp(ctx, 'alterar', 1)) as Partial<Membro> | undefined;
        return status(resp(ctx, 'alterar', 0)) === 200 && r?.idade === 14 && depois?.idade === 14 && depois?.id === 3;
      },
      motivo: ctx => motivoComum(ctx, ['alterar']) ?? `O PUT /membros/3 respondeu ${descreva(resp(ctx, 'alterar', 0))}.`,
    },
    {
      id: 'alterar-errado',
      titulo: 'PUT de quem não existe é 404; PUT com dado inválido é 400, sem mudar nada',
      passos: [
        'Confira os dois casos na rota do PUT, antes de mexer no membro.',
        'O PUT inválido não pode deixar o membro pela metade: valide tudo antes de trocar qualquer campo.',
      ],
      feita: ctx => status(resp(ctx, 'alterar', 2)) === 404 && status(resp(ctx, 'alterar', 3)) === 400
        && (jsonDe(resp(ctx, 'alterar', 4)) as Partial<Membro> | undefined)?.nome === 'Carla Menezes',
      motivo: ctx => motivoComum(ctx, ['alterar'])
        ?? (status(resp(ctx, 'alterar', 2)) !== 404 ? `O PUT /membros/99 respondeu ${descreva(resp(ctx, 'alterar', 2))}.`
          : status(resp(ctx, 'alterar', 3)) !== 400 ? `O PUT com nome vazio respondeu ${descreva(resp(ctx, 'alterar', 3))}.`
            : 'Depois do PUT recusado, o nome da Carla mudou: a troca começou antes da validação.'),
    },
    {
      id: 'get-nao-apaga',
      titulo: 'Nenhum GET apaga nada',
      passos: [
        'O link /membros/:id/apagar apaga com um GET. Navegadores, buscadores e prévias de mensagem visitam links sozinhos — e cada visita apaga alguém.',
        'Apague essa rota: remover é o DELETE /membros/:id, que já existe.',
      ],
      feita: ctx => status(resp(ctx, 'link', 1)) === 200,
      motivo: ctx => motivoComum(ctx, ['link']) ?? 'Depois de um GET em /membros/2/apagar, o Bruno sumiu: a rota que apaga com GET continua lá.',
    },
    {
      id: 'ciclo',
      titulo: 'Criar, ler, alterar e remover o mesmo membro, em sequência',
      passos: [
        'É a conferência das quatro rotas juntas: POST cria o 7, GET o lê, PUT o altera, DELETE o remove, e o GET seguinte é 404.',
        'Faça o mesmo pelo cliente para ver cada resposta.',
      ],
      feita: ctx => igual(
        [0, 1, 2, 3, 4, 5].map(i => status(resp(ctx, 'ciclo', i))),
        [201, 200, 200, 200, 204, 404],
      ) && (jsonDe(resp(ctx, 'ciclo', 3)) as Partial<Membro> | undefined)?.idade === 12,
      motivo: ctx => motivoComum(ctx, ['ciclo'])
        ?? `Os códigos da sequência foram ${[0, 1, 2, 3, 4, 5].map(i => status(resp(ctx, 'ciclo', i)) ?? '—').join(', ')}, e deviam ser 201, 200, 200, 200, 204, 404.`,
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   Módulo 7 — o banco
   ──────────────────────────────────────────────────────────────────────── */

const DAVILA = { nome: "Gabriel D'Ávila", unidade: 'Tucano', idade: 11 };

const BANCO: DefinicaoDaLicaoDeServidor = {
  projeto: 'api-do-clube',
  abre: 'servidor.js',
  arquivos: { 'package.json': PACOTE_COM_EXPRESS, 'dados.js': DADOS_DO_CLUBE, 'servidor.js': SERVIDOR_6 },
  modulos: { express: '5.1.0' },
  editaveis: ['servidor.js'],
  cenarios: [
    {
      id: 'reinicia',
      pedidos: [pedir('POST', '/membros', DAVILA), pedir('GET', '/membros')],
      depoisDeReiniciar: [pedir('GET', '/membros'), pedir('GET', '/membros/3')],
    },
    {
      id: 'remove',
      pedidos: [pedir('DELETE', '/membros/2'), pedir('PUT', '/membros/3', CARLA_14)],
      depoisDeReiniciar: [pedir('GET', '/membros/2'), pedir('GET', '/membros/3'), pedir('GET', '/membros/99')],
    },
  ],
  metas: [
    {
      id: 'no-banco',
      titulo: 'O cadastro sobrevive a parar e subir o servidor',
      passos: [
        'Hoje os membros moram num array: Ctrl+C e tudo o que foi cadastrado some.',
        'No topo, const { DatabaseSync } = require(\'node:sqlite\'); e const db = new DatabaseSync(\'clube.db\');.',
        'Crie a tabela com db.exec(\'CREATE TABLE IF NOT EXISTS membros (...)\') e troque cada rota para ler e gravar nela.',
      ],
      feita: ctx => {
        const depois = jsonDe(respDoReinicio(ctx, 'reinicia', 0));
        return /node:sqlite/.test(ctx.arquivos['servidor.js'] ?? '') && Array.isArray(depois)
          && depois.some((m: Membro) => m.nome === DAVILA.nome);
      },
      motivo: ctx => {
        const m = motivoComum(ctx, ['reinicia']);
        if (m) return m;
        if (!/node:sqlite/.test(ctx.arquivos['servidor.js'] ?? '')) return 'O servidor ainda não usa o node:sqlite.';
        return 'Depois de parar e subir de novo, o membro cadastrado não estava na lista.';
      },
    },
    {
      id: 'sem-duplicar',
      titulo: 'Os membros da secretaria entram uma vez só',
      passos: [
        'A tabela nasce vazia, e os membros do dados.js precisam entrar nela uma vez.',
        'Conte antes: se SELECT count(*) der zero, insira; se não, a tabela já tem gente.',
        'Inserir a cada subida põe o clube em dobro na segunda vez.',
      ],
      feita: ctx => {
        const antes = jsonDe(resp(ctx, 'reinicia', 1));
        const depois = jsonDe(respDoReinicio(ctx, 'reinicia', 0));
        return Array.isArray(antes) && Array.isArray(depois) && antes.length === 7 && depois.length === 7
          && (jsonDe(respDoReinicio(ctx, 'reinicia', 1)) as Partial<Membro> | undefined)?.nome === 'Carla Menezes';
      },
      motivo: ctx => {
        const m = motivoComum(ctx, ['reinicia']);
        if (m) return m;
        const depois = jsonDe(respDoReinicio(ctx, 'reinicia', 0));
        if (Array.isArray(depois) && depois.length > 7) return `Na segunda subida a lista tinha ${depois.length} membros: os da secretaria entraram de novo.`;
        return 'A lista não tem os seis membros da secretaria mais o cadastrado.';
      },
    },
    {
      id: 'parametros',
      titulo: 'Passar os valores separados do comando, com ?',
      passos: [
        'Cadastre "Gabriel D\'Ávila" pelo cliente. Com o nome colado dentro do comando, o apóstrofo fecha o texto do SQL no meio.',
        'Escreva o comando com pontos de interrogação e passe os valores no run: db.prepare(\'INSERT INTO membros (nome, unidade, idade) VALUES (?, ?, ?)\').run(nome, unidade, idade).',
        'É assim que nenhum texto que chega do cliente vira comando no banco.',
      ],
      feita: ctx => /node:sqlite/.test(ctx.arquivos['servidor.js'] ?? '') && !comandoColado(ctx.arquivos['servidor.js'] ?? '')
        && status(resp(ctx, 'reinicia', 0)) === 201
        && (jsonDe(resp(ctx, 'reinicia', 0)) as Partial<Membro> | undefined)?.nome === DAVILA.nome,
      motivo: ctx => {
        if (comandoColado(ctx.arquivos['servidor.js'] ?? '')) return 'Algum prepare ou exec monta o comando com o valor dentro — crase com ${} ou +. Use ? e passe os valores no run, no get ou no all.';
        return motivoComum(ctx, ['reinicia']) ?? `O cadastro de ${DAVILA.nome} respondeu ${descreva(resp(ctx, 'reinicia', 0))}.`;
      },
    },
    {
      id: 'remover-e-alterar',
      titulo: 'Remover e alterar também ficam gravados',
      passos: [
        'O DELETE e o PUT têm de mexer na tabela, e não num array que sobrou.',
        'Use r.changes, que o run devolve, para saber se alguém foi removido: zero é 404.',
      ],
      feita: ctx => status(respDoReinicio(ctx, 'remove', 0)) === 404
        && (jsonDe(respDoReinicio(ctx, 'remove', 1)) as Partial<Membro> | undefined)?.idade === 14
        && status(respDoReinicio(ctx, 'remove', 2)) === 404,
      motivo: ctx => motivoComum(ctx, ['remove'])
        ?? (status(respDoReinicio(ctx, 'remove', 0)) !== 404
          ? 'Depois de parar e subir, o membro removido voltou.'
          : 'Depois de parar e subir, a idade alterada voltou ao que era.'),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   Módulo 8 — variáveis de ambiente
   ──────────────────────────────────────────────────────────────────────── */

const CHAVE_DE_TESTE = 'jatoba-77-conferencia';

const chaveDoAmbiente = (ctx: ContextoDoServidor) =>
  status(resp(ctx, 'chave', 0)) === 401 && status(resp(ctx, 'chave', 1)) === 401 && status(resp(ctx, 'chave', 2)) === 204;

const AMBIENTE: DefinicaoDaLicaoDeServidor = {
  projeto: 'api-do-clube',
  abre: 'servidor.js',
  arquivos: {
    'package.json': PACOTE_COM_EXPRESS, 'dados.js': DADOS_DO_CLUBE, 'servidor.js': SERVIDOR_8_PARTIDA,
    '.gitignore': IGNORADOS_DO_GIT,
  },
  modulos: { express: '5.1.0' },
  editaveis: ['servidor.js', 'package.json', '.gitignore', '.env', '.env.exemplo'],
  criaveis: ['.env', '.env.exemplo'],
  cenarios: [
    {
      id: 'chave',
      variante: comAmbiente(`PORTA=3000\nCHAVE_DA_DIRETORIA=${CHAVE_DE_TESTE}\n`),
      pedidos: [
        pedir('DELETE', '/membros/2'),
        pedir('DELETE', '/membros/2', undefined, [['x-chave', 'pinheiro-42']]),
        pedir('DELETE', '/membros/2', undefined, [['x-chave', CHAVE_DE_TESTE]]),
      ],
    },
    { id: 'porta', variante: comAmbiente(`PORTA=3100\nCHAVE_DA_DIRETORIA=${CHAVE_DE_TESTE}\n`), pedidos: [pedir('GET', '/', undefined, [], 3100)] },
    { id: 'sem-chave', variante: comAmbiente('PORTA=3000\n'), pedidos: [pedir('DELETE', '/membros/2')] },
  ],
  metas: [
    {
      id: 'chave-do-ambiente',
      titulo: 'A chave da diretoria vem do ambiente, e não do código',
      passos: [
        'Crie o arquivo .env com uma linha: CHAVE_DA_DIRETORIA=pinheiro-42 (e PORTA=3000).',
        'No servidor.js, troque a chave escrita por process.env.CHAVE_DA_DIRETORIA.',
        'No package.json, faça o npm start carregar o arquivo: "start": "node --env-file=.env servidor.js".',
        'A conferência sobe com outra chave no .env: só ela pode abrir o DELETE.',
      ],
      feita: ctx => chaveDoAmbiente(ctx),
      motivo: ctx => {
        const m = motivoComum(ctx, ['chave']);
        if (m) return m;
        if (status(resp(ctx, 'chave', 1)) === 204) return 'Com outra chave no .env, a pinheiro-42 continuou abrindo o DELETE: ela está escrita no código.';
        if (status(resp(ctx, 'chave', 2)) === 401) return 'A chave do .env não abriu o DELETE: o npm start não carrega o .env (falta --env-file=.env), ou o código não lê process.env.';
        return `O DELETE sem chave respondeu ${descreva(resp(ctx, 'chave', 0))}.`;
      },
    },
    {
      id: 'porta-do-ambiente',
      titulo: 'A porta também vem do ambiente',
      passos: [
        'No servidor.js, const PORTA = process.env.PORTA ?? 3000;.',
        'O .env diz PORTA=3000. No computador onde a API for publicada, a porta é outra, e o código não muda.',
      ],
      feita: ctx => status(resp(ctx, 'porta', 0)) === 200,
      motivo: ctx => motivoComum(ctx, ['porta']) ?? 'Com PORTA=3100 no .env, o servidor não atendeu na 3100.',
    },
    {
      id: 'sem-chave-fecha',
      titulo: 'Sem a chave no ambiente, a porta da diretoria não fica aberta',
      passos: [
        'Apague a chave do .env e mande um DELETE sem o cabeçalho x-chave: ele passa. undefined é igual a undefined.',
        'Logo depois de ler as variáveis, confira: se a chave não veio, escreva o motivo com console.error e saia com process.exit(1).',
      ],
      /* Só vale com a chave vindo do ambiente: com ela escrita no código, o
         .env sem chave não muda nada, e a tarefa fecharia sem ninguém ter
         pensado no caso. */
      feita: ctx => {
        const r = resultado(ctx, 'sem-chave');
        return chaveDoAmbiente(ctx) && !!r && (!r.subiu || status(r.respostas[0]) === 401);
      },
      motivo: ctx => {
        if (!ctx.cenarios) return motivoComum(ctx, ['sem-chave']);
        if (!chaveDoAmbiente(ctx)) return 'Primeiro faça a chave vir do ambiente.';
        return 'Sem CHAVE_DA_DIRETORIA no .env, um DELETE sem chave nenhuma removeu o membro.';
      },
    },
    {
      id: 'fora-do-git',
      titulo: 'O .env fica fora do git, e o exemplo vai no lugar dele',
      passos: [
        'No .gitignore, acrescente uma linha .env — o git passa a fingir que o arquivo não existe.',
        'Crie o .env.exemplo com os mesmos nomes e valores de mentira, como CHAVE_DA_DIRETORIA=troque-por-uma-chave-secreta. É ele que vai para o repositório, para quem baixar saber o que precisa preencher.',
      ],
      feita: ctx => {
        const ignorados = (ctx.arquivos['.gitignore'] ?? '').split('\n').map(l => l.trim());
        const exemplo = ctx.arquivos['.env.exemplo'] ?? '';
        const real = /CHAVE_DA_DIRETORIA\s*=\s*(\S+)/.exec(ctx.arquivos['.env'] ?? '')?.[1];
        return ignorados.some(l => l === '.env' || l === '/.env' || l === '.env*')
          && /CHAVE_DA_DIRETORIA\s*=/.test(exemplo) && !!real && !exemplo.includes(real);
      },
      motivo: ctx => {
        const ignorados = (ctx.arquivos['.gitignore'] ?? '').split('\n').map(l => l.trim());
        if (!ignorados.some(l => l === '.env' || l === '/.env' || l === '.env*')) return 'O .gitignore ainda não tem a linha .env.';
        if (!('.env' in ctx.arquivos)) return 'Ainda não há arquivo .env.';
        if (!/CHAVE_DA_DIRETORIA\s*=/.test(ctx.arquivos['.env.exemplo'] ?? '')) return 'Falta o .env.exemplo, com o nome CHAVE_DA_DIRETORIA.';
        return 'O .env.exemplo traz a chave de verdade: ele vai para o repositório, e a chave junto.';
      },
    },
    {
      id: 'sem-segredo-no-codigo',
      titulo: 'Nenhuma chave escrita no código',
      passos: [
        'Procure no servidor.js: a pinheiro-42 não pode aparecer em lugar nenhum, nem num comentário.',
        'O código vai para o repositório inteiro, com o histórico: o que foi escrito ali uma vez fica para sempre em algum commit.',
      ],
      feita: ctx => {
        const real = /CHAVE_DA_DIRETORIA\s*=\s*(\S+)/.exec(ctx.arquivos['.env'] ?? '')?.[1];
        const codigo = ctx.arquivos['servidor.js'] ?? '';
        return !codigo.includes('pinheiro-42') && (!real || !codigo.includes(real)) && /process\.env/.test(codigo);
      },
      motivo: () => 'A chave ainda aparece escrita no servidor.js.',
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   Módulo 9 — documentar e demonstrar
   ──────────────────────────────────────────────────────────────────────── */

/** O pedaço da documentação que fala de uma rota: do título dela até o próximo título. */
export function secaoDaRota(doc: string, metodo: string, caminho: string): string | null {
  const linhas = doc.split('\n');
  const escapado = caminho.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`^#{1,6}\\s+\`?${metodo}\\s+${escapado}\`?\\s*$`, 'i');
  const i = linhas.findIndex(l => re.test(l.trim()));
  if (i < 0) return null;
  const fim = linhas.findIndex((l, k) => k > i && /^#{1,6}\s/.test(l));
  return linhas.slice(i, fim < 0 ? undefined : fim).join('\n');
}

const codigosDaSecao = (secao: string) => new Set([...secao.matchAll(/\b([1-5]\d\d)\b/g)].map(m => Number(m[1])));

/** A rota da API que um pedido do cliente acerta, pelo método e pelo caminho. */
export function rotaDoPedido(rotas: RotaRegistrada[], metodo: string, caminho: string): RotaRegistrada | null {
  const so = caminhoSemBusca(caminho).replace(/\/$/, '') || '/';
  for (const r of rotas) {
    if (r.metodo !== metodo.toUpperCase() && r.metodo !== 'ALL') continue;
    const re = new RegExp(`^${r.caminho.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/:[A-Za-z_$][\w$]*/g, '[^/]+')}$`, 'i');
    if (re.test(so)) return r;
  }
  return null;
}

const rotasDaApi = (ctx: ContextoDoServidor) => resultado(ctx, 'rotas')?.rotas ?? [];

const caminhoDoItem = (url: string) => {
  try { const u = new URL(url); return u.pathname + u.search; } catch { return url; }
};

/** A última rodada da coleção, se rodou contra o código de agora. */
export function rodadaDeAgora(ctx: ContextoDoServidor): PedidoDoCliente[] {
  const agora = fontesDe(ctx.arquivos);
  const ultima = Math.max(-1, ...ctx.cliente.map(p => p.rodada ?? -1));
  if (ultima < 0) return [];
  const r = ctx.cliente.filter(p => p.rodada === ultima);
  return r.every(p => p.fontes === agora) ? r : [];
}

const DOCUMENTAR: DefinicaoDaLicaoDeServidor = {
  projeto: 'api-do-clube',
  abre: 'API.md',
  arquivos: {
    'package.json': PACOTE_COM_AMBIENTE, 'dados.js': DADOS_DO_CLUBE, 'servidor.js': SERVIDOR_8,
    '.gitignore': IGNORADOS_8, '.env': AMBIENTE_8, '.env.exemplo': AMBIENTE_DE_EXEMPLO_8, 'API.md': API_PARTIDA,
  },
  modulos: { express: '5.1.0' },
  editaveis: ['API.md', 'servidor.js', '.env'],
  cenarios: [{ id: 'rotas', pedidos: [pedir('GET', '/')] }],
  metas: [
    {
      id: 'cada-rota',
      titulo: 'Documentar cada rota, com as respostas que ela dá',
      passos: [
        'No API.md, escreva um título por rota, com o método e o caminho: ## GET /membros/:id.',
        'Embaixo, diga o que ela faz e liste cada resposta possível com o código: - **404**: quando o membro não existe.',
        'A conferência lê as rotas que o servidor registra de verdade — não esqueça nenhuma.',
      ],
      feita: ctx => {
        const rotas = rotasDaApi(ctx);
        const doc = ctx.arquivos['API.md'] ?? '';
        return rotas.length > 0 && rotas.every(r => {
          const s = secaoDaRota(doc, r.metodo, r.caminho);
          return !!s && codigosDaSecao(s).size > 0;
        });
      },
      motivo: ctx => {
        const m = motivoComum(ctx, ['rotas']);
        if (m) return m;
        const doc = ctx.arquivos['API.md'] ?? '';
        const falta = rotasDaApi(ctx).find(r => !secaoDaRota(doc, r.metodo, r.caminho));
        if (falta) return `O API.md não tem um título para ${falta.metodo} ${falta.caminho}.`;
        const sem = rotasDaApi(ctx).find(r => codigosDaSecao(secaoDaRota(doc, r.metodo, r.caminho) ?? '').size === 0);
        return sem ? `A seção de ${sem.metodo} ${sem.caminho} não diz nenhum código de resposta.` : undefined;
      },
    },
    {
      id: 'parametros',
      titulo: 'Dizer os parâmetros de cada rota',
      passos: [
        'Toda rota com :id no caminho explica o que é o id.',
        'O GET /membros explica a busca ?unidade=, e o DELETE explica o cabeçalho x-chave.',
        'Quem lê a documentação não tem o código aberto: o que não está escrito ali não existe para ele.',
      ],
      feita: ctx => {
        const doc = ctx.arquivos['API.md'] ?? '';
        const rotas = rotasDaApi(ctx);
        return rotas.length > 0 && rotas.every(r => {
          const s = secaoDaRota(doc, r.metodo, r.caminho);
          if (!s) return false;
          const nomes = [...r.caminho.matchAll(/:([A-Za-z_$][\w$]*)/g)].map(x => x[1]);
          if (r.metodo === 'GET' && r.caminho === '/membros') nomes.push('unidade');
          if (r.metodo === 'DELETE') nomes.push('x-chave');
          const corpo = s.split('\n').slice(1).join('\n');
          return nomes.every(n => corpo.includes(n));
        });
      },
      motivo: ctx => motivoComum(ctx, ['rotas']) ?? 'Alguma seção não explica um parâmetro da rota: o :id do caminho, a busca ?unidade= ou o cabeçalho x-chave.',
    },
    {
      id: 'colecao-cobre',
      titulo: 'Montar no cliente uma coleção com um pedido para cada rota',
      passos: [
        'No cliente, monte um pedido e clique em Salvar na coleção. Dê um nome que diga o que ele testa.',
        'Uma rota pode ter mais de um pedido — o que dá certo e o que dá erro —, mas toda rota precisa de pelo menos um.',
      ],
      feita: ctx => {
        const rotas = rotasDaApi(ctx);
        return rotas.length > 0 && rotas.every(r => ctx.colecao.some(i => rotaDoPedido([r], i.metodo, caminhoDoItem(i.url))));
      },
      motivo: ctx => {
        const m = motivoComum(ctx, ['rotas']);
        if (m) return m;
        const falta = rotasDaApi(ctx).find(r => !ctx.colecao.some(i => rotaDoPedido([r], i.metodo, caminhoDoItem(i.url))));
        return falta ? `A coleção não tem pedido para ${falta.metodo} ${falta.caminho}.` : undefined;
      },
    },
    {
      id: 'colecao-roda',
      titulo: 'Rodar a coleção inteira, com cada resposta documentada',
      passos: [
        'Com o servidor rodando o código de agora, clique em Rodar a coleção.',
        'Nenhum pedido pode voltar 5xx, e cada código que voltou tem de estar na seção daquela rota no API.md.',
        'Ponha na coleção pelo menos um pedido que dá erro de propósito — um 400 ou um 404: a demonstração mostra também o que a API recusa.',
      ],
      feita: ctx => {
        const rodada = rodadaDeAgora(ctx);
        const rotas = rotasDaApi(ctx);
        const doc = ctx.arquivos['API.md'] ?? '';
        if (rodada.length === 0 || rodada.length < ctx.colecao.length || rotas.length === 0) return false;
        const documentado = rodada.every(p => {
          if (!ehResposta(p.resposta) || p.resposta.status >= 500) return false;
          const r = rotaDoPedido(rotas, p.pedido.metodo, p.pedido.caminho);
          if (!r) return false;
          return codigosDaSecao(secaoDaRota(doc, r.metodo, r.caminho) ?? '').has(p.resposta.status);
        });
        return documentado && rodada.some(p => ehResposta(p.resposta) && p.resposta.status >= 400);
      },
      motivo: ctx => {
        const m = motivoComum(ctx, ['rotas']);
        if (m) return m;
        const rodada = rodadaDeAgora(ctx);
        if (rodada.length === 0) return 'Rode a coleção com o servidor rodando o código de agora — se você mudou algum arquivo, suba de novo.';
        const doc = ctx.arquivos['API.md'] ?? '';
        for (const p of rodada) {
          if (!ehResposta(p.resposta)) return `O pedido ${p.pedido.metodo} ${p.pedido.caminho} ficou sem resposta.`;
          if (p.resposta.status >= 500) return `O pedido ${p.pedido.metodo} ${p.pedido.caminho} voltou ${p.resposta.status}.`;
          const r = rotaDoPedido(rotasDaApi(ctx), p.pedido.metodo, p.pedido.caminho);
          if (!r) return `O pedido ${p.pedido.metodo} ${p.pedido.caminho} não bate com nenhuma rota da API.`;
          if (!codigosDaSecao(secaoDaRota(doc, r.metodo, r.caminho) ?? '').has(p.resposta.status)) {
            return `${p.pedido.metodo} ${p.pedido.caminho} voltou ${p.resposta.status}, e a seção de ${r.metodo} ${r.caminho} não fala desse código.`;
          }
        }
        return 'Nenhum pedido da coleção mostrou um erro: ponha um que a API recusa, como um POST sem nome.';
      },
    },
  ],
};

export const LICOES_DA_CC_BE001: Record<LicaoDaCcBe001, DefinicaoDaLicaoDeServidor> = {
  primeiro: PRIMEIRO,
  rotas: ROTAS,
  middleware: MIDDLEWARE,
  status: STATUS,
  validar: VALIDAR,
  crud: CRUD,
  banco: BANCO,
  ambiente: AMBIENTE,
  documentar: DOCUMENTAR,
};

export const metasDaCcBe001 = (licao: LicaoDaCcBe001): MetaDoServidor[] => LICOES_DA_CC_BE001[licao].metas;

export const contextoVazio = (licao: LicaoDaCcBe001): ContextoDoServidor => ({
  arquivos: { ...LICOES_DA_CC_BE001[licao].arquivos },
  modulos: { ...LICOES_DA_CC_BE001[licao].modulos },
  cenarios: null,
  cliente: [],
  comandos: [],
  colecao: [],
});
