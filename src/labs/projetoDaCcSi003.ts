import { compilarGo, executarGo, type PastaGo } from './goSimulado';
import { ProcessoGo } from './goServidor';
import type { ResultadoDaExecucaoGo } from './goExecucao';
import type { PedidoHttp, RespostaHttp } from './servidorSimulado';
import type { FalhaDoPedido } from './nodeSimulado';
import { fontesDoGo, type ExecucaoDoGo } from './terminalDoGo';
import { linhas, semComentarios, type ContextoDoGo, type DefinicaoDaLicaoGo, type MetaDoGo } from './metasDaCcSi003';
import { GO_MOD } from './modelosDaCcSi003';

/**
 * O projeto da CC-SI003 — o requisito 6: construir um serviço ou uma
 * ferramenta de linha de comando em Go, e apresentá-lo ao examinador.
 *
 * A pessoa escolhe uma das duas, e a tela guarda a escolha. As duas pedem a
 * mesma coisa por baixo: um programa compilado num binário só, que lê o que
 * vem de fora — um arquivo, ou um pedido —, devolve o que se pediu, e **diz**
 * o que deu errado em vez de cair. É a lição do erro como valor de volta, que
 * a ferramenta cobra pela linha com defeito e o serviço pelo código 400.
 *
 * As tarefas conferem o programa rodando, e não o código:
 *
 * - a **ferramenta** roda por baixo com as opções da lição e, de novo, com o
 *   arquivo de outro clube. Quem escreveu a lista à mão, ou leu sempre o
 *   membros.csv, acerta a primeira e erra a segunda;
 * - o **serviço** sobe escondido, um processo novo por cenário, e recebe os
 *   pedidos que o examinador mandaria — e de novo com o dados.go de outro
 *   clube. Cada cenário começa do zero, como um servidor que acabou de subir.
 *
 * O gesto é o que se apresenta: o binário rodado no terminal, ou o serviço de
 * pé respondendo ao cliente de testes. E o README é o roteiro da
 * apresentação — ele cita cada opção, ou cada rota, que o código declara.
 */

export type ModalidadeDoProjetoGo = 'cli' | 'http';

export interface PedidoDoClienteGo {
  pedido: PedidoHttp;
  resposta: RespostaHttp | FalhaDoPedido;
  /** As fontes do servidor que respondeu, ou nada se ninguém estava de pé. */
  fontes: string | null;
}

/** O contexto das lições de Go, com o que o cliente de testes mandou ao serviço de pé. */
export interface ContextoDoProjetoGo extends ContextoDoGo {
  cliente?: PedidoDoClienteGo[];
}

export const PORTA_DO_SERVICO = 8080;

/* ────────────────────────────────────────────────────────────────────────
   Os modelos e os dados
   ──────────────────────────────────────────────────────────────────────── */

export const MODELO_PROJETO_CLI = `// O projeto: a ferramenta clube, que responde perguntas sobre a lista de
// membros pela linha de comando. É o programa que você vai apresentar.
//
// Ela lê o arquivo que a opção -arquivo disser — os dados estão em
// membros.csv, uma pessoa por linha: nome;unidade;idade — e:
//
//   ./clube -arquivo membros.csv
//       escreve cada membro, na ordem do arquivo, e o total no fim:
//         Ana (Águia, 12 anos)
//         Bruno (Falcão, 13 anos)
//         ...
//         total: 6
//
//   ./clube -arquivo membros.csv -unidade Falcão
//       só os membros daquela unidade, e o total deles
//
//   ./clube -arquivo membros.csv -resumo
//       quantos membros tem cada unidade, na ordem em que a unidade
//       aparece pela primeira vez no arquivo:
//         Águia: 2
//         Falcão: 2
//         ...
//
// O que pode dar errado é dito, e não derruba a ferramenta:
//   - o arquivo que não existe: escreva no erro padrão "erro: " e a
//     mensagem do Go, e termine com os.Exit(1);
//   - a linha com defeito — campo faltando, idade que não é número —:
//     escreva no erro padrão "linha N: " e o motivo, pule a linha e siga.
//
// Depois: go mod init clube, go build, e ./clube com as opções.
// Por último, o README.md: é o roteiro da sua apresentação.
package main

func main() {
}
`;

export const MEMBROS_CSV = `Ana;Águia;12
Bruno;Falcão;13
Carla;Águia;11
Davi;Tucano;14
Edu;Falcão;doze
Fernanda;Tucano;12
Gabriel;Falcão;15
`;

/** O arquivo de outro clube, com que as tarefas rodam a ferramenta de novo. */
export const OUTRO_CLUBE_CSV = `Helena;Coruja;10
Igor;Raposa
João;Raposa;13
Lia;Coruja;12
Marcos;Lobo;11
Nina;Raposa;14
`;

export const README_CLI = `# clube

## Como usar

(Os comandos para compilar e rodar a ferramenta, e cada opção dela.)

## Como funciona

(O que cada parte do código faz, em poucas frases: é o roteiro da apresentação.)
`;

export const MODELO_PROJETO_HTTP = `// O projeto: o serviço das inscrições do campori. É o programa que você vai
// apresentar.
//
// As unidades e as vagas de cada uma estão em dados.go. O serviço ouve na
// porta 8080 e responde em JSON:
//
//   GET  /unidades          a lista das unidades, com as vagas de agora
//   GET  /unidades/{nome}   uma unidade; 404 se ela não existe
//   POST /inscricoes        inscreve; o corpo é
//                             {"nome":"Ana","unidade":"Tucano","idade":12}
//                           responde 201 com a inscrição, e a unidade
//                           perde uma vaga
//   GET  /inscricoes        as inscrições feitas até agora — uma lista,
//                           que antes da primeira é []
//
// O pedido errado volta com o código certo, e não derruba o serviço:
//   400 — o corpo não é JSON, o nome está vazio, ou a idade fica fora
//         de 10 a 15 anos
//   404 — a unidade não existe
//   409 — a unidade não tem mais vaga
//
// Depois: go mod init clube, go build, ./clube, e os pedidos pelo cliente
// de testes. Por último, o README.md: é o roteiro da sua apresentação.
package main

func main() {
}
`;

export const DADOS_HTTP = `package main

// Unidade é uma unidade do clube e as vagas que ela ainda tem no campori.
type Unidade struct {
	Nome  string \`json:"nome"\`
	Vagas int    \`json:"vagas"\`
}

var unidades = []Unidade{
	{Nome: "Águia", Vagas: 3},
	{Nome: "Falcão", Vagas: 2},
	{Nome: "Tucano", Vagas: 4},
}
`;

/** O dados.go de outro clube, com que as tarefas sobem o serviço de novo. */
export const DADOS_HTTP_VARIANTE = `package main

// Unidade é uma unidade do clube e as vagas que ela ainda tem no campori.
type Unidade struct {
	Nome  string \`json:"nome"\`
	Vagas int    \`json:"vagas"\`
}

var unidades = []Unidade{
	{Nome: "Coruja", Vagas: 1},
	{Nome: "Lobo", Vagas: 2},
	{Nome: "Raposa", Vagas: 3},
}
`;

export const README_HTTP = `# clube

## Como usar

(Os comandos para compilar e subir o serviço, e cada rota que ele atende.)

## Como funciona

(O que cada parte do código faz, em poucas frases: é o roteiro da apresentação.)
`;

/* ────────────────────────────────────────────────────────────────────────
   Rodar por baixo, guardado pelas fontes
   ──────────────────────────────────────────────────────────────────────── */

const memoria = new Map<string, unknown>();
function lembrar<T>(chave: string, f: () => T): T {
  if (memoria.has(chave)) return memoria.get(chave) as T;
  const v = f();
  if (memoria.size > 200) memoria.clear();
  memoria.set(chave, v);
  return v;
}

const comModulo = (a: PastaGo): PastaGo => ('go.mod' in a ? a : { ...a, 'go.mod': GO_MOD });

function compilacao(a: PastaGo) {
  const p = comModulo(a);
  return lembrar(`c|${fontesDoGo(p)}`, () => compilarGo(p));
}

const naoCompila = (a: PastaGo) => !compilacao(a).ok;

/** A ferramenta rodada por baixo, com estas opções e esta pasta de dados. */
export function rodarFerramenta(arquivos: PastaGo, args: string[], extras: PastaGo = {}): ResultadoDaExecucaoGo | null {
  const c = compilacao(arquivos);
  if (!c.ok) return null;
  const pasta = { ...comModulo(arquivos), ...extras };
  return lembrar(`f|${JSON.stringify(args)}|${JSON.stringify(extras)}|${fontesDoGo(pasta)}`, () =>
    executarGo(c.programa!, { args, arquivos: pasta, limitePassos: 4_000_000 }));
}

/* ────────────────────────────────────────────────────────────────────────
   A ferramenta
   ──────────────────────────────────────────────────────────────────────── */

interface RodadaDaFerramenta { args: string[]; extras?: PastaGo; saida: string[] }

const LISTA: RodadaDaFerramenta[] = [
  {
    args: ['-arquivo', 'membros.csv'],
    saida: ['Ana (Águia, 12 anos)', 'Bruno (Falcão, 13 anos)', 'Carla (Águia, 11 anos)', 'Davi (Tucano, 14 anos)',
      'Fernanda (Tucano, 12 anos)', 'Gabriel (Falcão, 15 anos)', 'total: 6'],
  },
  {
    args: ['-arquivo', 'outro-clube.csv'], extras: { 'outro-clube.csv': OUTRO_CLUBE_CSV },
    saida: ['Helena (Coruja, 10 anos)', 'João (Raposa, 13 anos)', 'Lia (Coruja, 12 anos)', 'Marcos (Lobo, 11 anos)',
      'Nina (Raposa, 14 anos)', 'total: 5'],
  },
];
const FILTRO: RodadaDaFerramenta[] = [
  { args: ['-arquivo', 'membros.csv', '-unidade', 'Falcão'], saida: ['Bruno (Falcão, 13 anos)', 'Gabriel (Falcão, 15 anos)', 'total: 2'] },
  {
    args: ['-arquivo', 'outro-clube.csv', '-unidade', 'Raposa'], extras: { 'outro-clube.csv': OUTRO_CLUBE_CSV },
    saida: ['João (Raposa, 13 anos)', 'Nina (Raposa, 14 anos)', 'total: 2'],
  },
];
const RESUMO: RodadaDaFerramenta[] = [
  { args: ['-arquivo', 'membros.csv', '-resumo'], saida: ['Águia: 2', 'Falcão: 2', 'Tucano: 2'] },
  { args: ['-arquivo', 'outro-clube.csv', '-resumo'], extras: { 'outro-clube.csv': OUTRO_CLUBE_CSV }, saida: ['Coruja: 2', 'Raposa: 2', 'Lobo: 1'] },
];
/** A linha com defeito de cada arquivo: a idade por extenso num, o campo que falta no outro. */
const DEFEITOS: { args: string[]; extras: PastaGo; linha: number }[] = [
  { args: ['-arquivo', 'membros.csv'], extras: {}, linha: 5 },
  { args: ['-arquivo', 'outro-clube.csv'], extras: { 'outro-clube.csv': OUTRO_CLUBE_CSV }, linha: 2 },
];
const SEM_ARQUIVO = ['-arquivo', 'faltando.csv'];
const ERRO_SEM_ARQUIVO = 'erro: open faltando.csv: no such file or directory';

/** Todas as rodadas com que as tarefas conferem a ferramenta, para a trava que roda no Go de verdade. */
export const RODADAS_DA_FERRAMENTA: { args: string[]; extras: PastaGo }[] = [
  ...[...LISTA, ...FILTRO, ...RESUMO].map(r => ({ args: r.args, extras: r.extras ?? {} })),
  { args: SEM_ARQUIVO, extras: {} },
];

const descreverArgs = (args: string[]) => `./clube ${args.join(' ')}`;

function confereRodada(arquivos: PastaGo, r: RodadaDaFerramenta): string | undefined {
  const x = rodarFerramenta(arquivos, r.args, r.extras);
  if (!x) return 'O programa de agora não compila: rode go build e leia o erro.';
  const cmd = descreverArgs(r.args);
  if (x.limite) return `Com ${cmd}, o programa não termina: deve haver um laço que nunca acaba.`;
  if (/^panic:/m.test(x.erro)) return `Com ${cmd}, o programa caiu num panic. O erro tem de ser dito, e não derrubar a ferramenta.`;
  if (x.codigo !== 0) return `Com ${cmd}, o programa termina com o código ${x.codigo}, e não 0.`;
  const tem = linhas(x.saida);
  const i = r.saida.findIndex((l, k) => tem[k] !== l);
  if (i >= 0) return `Com ${cmd}, a linha ${i + 1} devia ser "${r.saida[i]}" e saiu "${tem[i] ?? '(nada)'}".`;
  if (tem.length > r.saida.length) return `Com ${cmd}, sai uma linha a mais: "${tem[r.saida.length]}".`;
  return undefined;
}

const confereTodas = (arquivos: PastaGo, rodadas: RodadaDaFerramenta[]) => {
  for (const r of rodadas) {
    const m = confereRodada(arquivos, r);
    if (m) return m;
  }
  return undefined;
};

function semArquivo(arquivos: PastaGo): string | undefined {
  const x = rodarFerramenta(arquivos, SEM_ARQUIVO);
  if (!x) return 'O programa de agora não compila: rode go build e leia o erro.';
  const cmd = descreverArgs(SEM_ARQUIVO);
  if (/^panic:/m.test(x.erro)) return `Com ${cmd}, o programa caiu num panic: o erro do os.Open tem de ser conferido, e dito.`;
  if (x.saida.trim()) return `Com ${cmd}, o programa escreveu na saída padrão. A mensagem de erro vai para o erro padrão — fmt.Fprintln(os.Stderr, ...) —, e a saída fica vazia.`;
  if (linhas(x.erro)[0] !== ERRO_SEM_ARQUIVO) return `Com ${cmd}, a primeira linha do erro padrão devia ser "${ERRO_SEM_ARQUIVO}" e saiu "${linhas(x.erro)[0] || '(nada)'}".`;
  if (x.codigo !== 1) return `Com ${cmd}, o programa termina com o código ${x.codigo}: quem chamou a ferramenta só sabe que deu errado pelo código 1.`;
  return undefined;
}

function defeitos(arquivos: PastaGo): string | undefined {
  for (const d of DEFEITOS) {
    const x = rodarFerramenta(arquivos, d.args, d.extras);
    if (!x) return 'O programa de agora não compila: rode go build e leia o erro.';
    const cmd = descreverArgs(d.args);
    if (/^panic:/m.test(x.erro)) return `Com ${cmd}, o programa caiu num panic na linha com defeito.`;
    if (x.codigo !== 0) return `Com ${cmd}, o programa termina com o código ${x.codigo}: a linha com defeito se pula, e a ferramenta segue até o fim.`;
    if (!linhas(x.erro).some(l => l.startsWith(`linha ${d.linha}: `))) {
      return `Com ${cmd}, o erro padrão devia ter uma linha começando com "linha ${d.linha}: ", dizendo o defeito.`;
    }
    if (linhas(x.saida).some(l => l.startsWith(`linha ${d.linha}`))) return `Com ${cmd}, o aviso da linha com defeito saiu na saída padrão: ele vai para o erro padrão.`;
  }
  return confereTodas(arquivos, LISTA);
}

/** As opções que o código declara com o pacote flag. */
export function opcoesDoCodigo(codigo: string): string[] {
  return [...semComentarios(codigo).matchAll(/flag\.(?:String|Bool|Int|Int64|Uint|Float64|Duration)(?:Var)?\(\s*(?:&\w+\s*,\s*)?"([^"]+)"/g)].map(m => m[1]);
}

/* ────────────────────────────────────────────────────────────────────────
   O serviço
   ──────────────────────────────────────────────────────────────────────── */

export interface PedidoDoCenario { metodo: string; caminho: string; corpo?: string }

/** O que o cenário recebeu: as respostas, ou por que o serviço nem subiu. */
export type ResultadoDoCenario =
  | { subiu: true; respostas: (RespostaHttp | FalhaDoPedido)[]; terminal: string }
  | { subiu: false; motivo: string };

const json = (corpo: string): unknown => {
  try { return JSON.parse(corpo); } catch { return undefined; }
};

/** Sobe o serviço escondido, manda os pedidos em ordem, e para. */
export function servir(arquivos: PastaGo, dados: string | undefined, pedidos: PedidoDoCenario[]): ResultadoDoCenario {
  const pasta = { ...comModulo(arquivos), ...(dados ? { 'dados.go': dados } : {}) };
  return lembrar(`s|${JSON.stringify(pedidos)}|${fontesDoGo(pasta)}`, () => {
    const c = compilacao(pasta);
    if (!c.ok) return { subiu: false, motivo: 'O programa de agora não compila: rode go build e leia o erro.' };
    const p = new ProcessoGo(c.programa!, { arquivos: pasta, limitePassos: 3_000_000 });
    if (p.estado !== 'ouvindo') {
      const r = p.resultado!;
      const caiu = r.erro.split('\n').find(l => l.trim()) ?? '';
      return { subiu: false, motivo: r.limite
        ? 'O programa não termina e não sobe o serviço: deve haver um laço antes do ListenAndServe.'
        : `O programa terminou sem ficar de pé${caiu ? ` — ${caiu}` : ''}: o serviço sobe com http.ListenAndServe(":8080", ...).` };
    }
    if (p.porta !== PORTA_DO_SERVICO) {
      const porta = p.porta;
      p.parar();
      return { subiu: false, motivo: `O serviço subiu na porta ${porta}, e o enunciado pede a ${PORTA_DO_SERVICO}.` };
    }
    const respostas = pedidos.map(q => p.pedir({ metodo: q.metodo, caminho: q.caminho, porta: PORTA_DO_SERVICO, cabecalhos: q.corpo !== undefined ? [['Content-Type', 'application/json']] : [], corpo: q.corpo ?? '' }));
    const terminal = p.terminal;
    p.parar();
    return { subiu: true, respostas, terminal };
  });
}

interface Unidade { nome: string; vagas: number }
const UNIDADES: Record<'clube' | 'outro', Unidade[]> = {
  clube: [{ nome: 'Águia', vagas: 3 }, { nome: 'Falcão', vagas: 2 }, { nome: 'Tucano', vagas: 4 }],
  outro: [{ nome: 'Coruja', vagas: 1 }, { nome: 'Lobo', vagas: 2 }, { nome: 'Raposa', vagas: 3 }],
};
const DADOS_DE = { clube: undefined, outro: DADOS_HTTP_VARIANTE } as const;
/** A unidade sem acento, que vai no caminho, e a de menos vagas, que esgota primeiro. */
const NO_CAMINHO = { clube: 'Tucano', outro: 'Raposa' } as const;
const MENOR = { clube: 'Falcão', outro: 'Coruja' } as const;
const CLUBES = ['clube', 'outro'] as const;
type Clube = typeof CLUBES[number];

const inscricao = (nome: string, unidade: string, idade: number) => JSON.stringify({ nome, unidade, idade });

const descrever = (q: PedidoDoCenario) => `${q.metodo} ${q.caminho}${q.corpo !== undefined ? ` com ${q.corpo}` : ''}`;
const comOutro = (c: Clube) => (c === 'outro' ? ' (com o dados.go de outro clube)' : '');

const ehJson = (r: RespostaHttp) => /application\/json/i.test(r.cabecalhos.find(([k]) => k.toLowerCase() === 'content-type')?.[1] ?? '');

function respostaOk(r: RespostaHttp | FalhaDoPedido, q: PedidoDoCenario, status: number, c: Clube): string | RespostaHttp {
  if ('falha' in r) {
    return r.falha === 'caiu'
      ? `${descrever(q)}${comOutro(c)} derrubou o serviço, ou ficou sem resposta: o pedido errado volta com um código, e o serviço segue de pé.`
      : `${descrever(q)}${comOutro(c)} ficou sem resposta: ${r.mensagem}`;
  }
  if (r.status !== status) return `${descrever(q)}${comOutro(c)} respondeu ${r.status}, e devia responder ${status}.`;
  return r;
}

const iguais = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const temCampos = (o: unknown, nome: string, unidade: string, idade: number) =>
  !!o && typeof o === 'object' && (o as Record<string, unknown>).nome === nome && (o as Record<string, unknown>).unidade === unidade && (o as Record<string, unknown>).idade === idade;

/** Um cenário: pedidos e, para cada um, o que tem de voltar. Devolve o primeiro problema. */
type Esperado = { status: number; corpo?: (v: unknown) => string | undefined };
function cenario(arquivos: PastaGo, c: Clube, passos: Passos): string | undefined {
  const r = servir(arquivos, DADOS_DE[c], passos.map(p => p.q));
  if (!r.subiu) return r.motivo;
  for (let i = 0; i < passos.length; i++) {
    const { q, e } = passos[i];
    const ok = respostaOk(r.respostas[i], q, e.status, c);
    if (typeof ok === 'string') return ok;
    if (e.corpo) {
      if (!ehJson(ok)) return `${descrever(q)}${comOutro(c)} não diz que responde JSON: ponha o cabeçalho Content-Type: application/json antes de escrever.`;
      const v = json(ok.corpo);
      if (v === undefined) return `${descrever(q)}${comOutro(c)} devolveu um corpo que não é JSON: ${ok.corpo.slice(0, 60)}`;
      const m = e.corpo(v);
      if (m) return `${descrever(q)}${comOutro(c)}: ${m}`;
    }
  }
  return undefined;
}

const emTodos = (f: (c: Clube) => string | undefined) => {
  for (const c of CLUBES) {
    const m = f(c);
    if (m) return m;
  }
  return undefined;
};

type Passos = { q: PedidoDoCenario; e: Esperado }[];
type NomeDoCenario = 'lista' | 'uma' | 'inscreve' | 'recusa' | 'vagas';

/** Os pedidos de cada cenário e o que cada um tem de devolver, para o clube e para o outro. */
function passosDe(c: Clube): Record<NomeDoCenario, Passos> {
  const u = UNIDADES[c].find(x => x.nome === NO_CAMINHO[c])!;
  const menor = UNIDADES[c].find(x => x.nome === MENOR[c])!;
  const post = (corpo: string, status: number, corpoEsperado?: Esperado['corpo']): Passos[number] =>
    ({ q: { metodo: 'POST', caminho: '/inscricoes', corpo }, e: { status, ...(corpoEsperado ? { corpo: corpoEsperado } : {}) } });
  const esgotada = UNIDADES[c].map(x => (x.nome === menor.nome ? { ...x, vagas: 0 } : x));
  return {
    lista: [
      { q: { metodo: 'GET', caminho: '/unidades' }, e: { status: 200, corpo: v => (iguais(v, UNIDADES[c]) ? undefined : `devia ser ${JSON.stringify(UNIDADES[c])}, e veio ${JSON.stringify(v)}.`) } },
    ],
    uma: [
      { q: { metodo: 'GET', caminho: `/unidades/${u.nome}` }, e: { status: 200, corpo: v => (iguais(v, u) ? undefined : `devia ser ${JSON.stringify(u)}, e veio ${JSON.stringify(v)}.`) } },
      { q: { metodo: 'GET', caminho: '/unidades/Pantera' }, e: { status: 404 } },
    ],
    inscreve: [
      { q: { metodo: 'GET', caminho: '/inscricoes' }, e: { status: 200, corpo: v => (iguais(v, []) ? undefined : v === null ? 'antes da primeira inscrição veio null: a lista nunca criada sai null em JSON. Comece com uma lista vazia, []Inscricao{}.' : `antes da primeira inscrição devia vir [], e veio ${JSON.stringify(v)}.`) } },
      post(inscricao('Ana', u.nome, 12), 201, v => (temCampos(v, 'Ana', u.nome, 12) ? undefined : `devia voltar a inscrição, com nome, unidade e idade, e veio ${JSON.stringify(v)}.`)),
      { q: { metodo: 'GET', caminho: '/inscricoes' }, e: { status: 200, corpo: v => (Array.isArray(v) && v.length === 1 && temCampos(v[0], 'Ana', u.nome, 12) ? undefined : `devia listar a inscrição da Ana, e veio ${JSON.stringify(v)}.`) } },
      { q: { metodo: 'GET', caminho: `/unidades/${u.nome}` }, e: { status: 200, corpo: v => (iguais(v, { ...u, vagas: u.vagas - 1 }) ? undefined : `depois da inscrição a unidade devia ter ${u.vagas - 1} vagas, e veio ${JSON.stringify(v)}.`) } },
    ],
    recusa: [
      post('{"nome": "Ana", ', 400),
      post(inscricao('Ana', u.nome, 30), 400),
      post(inscricao('Ana', u.nome, 9), 400),
      post(inscricao('', u.nome, 12), 400),
      post(inscricao('Ana', 'Pantera', 12), 404),
      post(inscricao('Bia', u.nome, 15), 201),
      { q: { metodo: 'GET', caminho: '/inscricoes' }, e: { status: 200, corpo: v => (Array.isArray(v) && v.length === 1 && temCampos(v[0], 'Bia', u.nome, 15) ? undefined : `só a inscrição certa da Bia devia ter entrado, e veio ${JSON.stringify(v)}.`) } },
    ],
    vagas: [
      ...['Ana', 'Bia', 'Caio', 'Duda'].slice(0, menor.vagas + 1).map((n, i) => post(inscricao(n, menor.nome, 12), i < menor.vagas ? 201 : 409)),
      { q: { metodo: 'GET', caminho: '/unidades' }, e: { status: 200, corpo: v => (iguais(v, esgotada) ? undefined : `depois de esgotar, a lista devia ser ${JSON.stringify(esgotada)}, e veio ${JSON.stringify(v)}.`) } },
    ],
  };
}

const conferirCenario = (nome: NomeDoCenario) => (arquivos: PastaGo) => emTodos(c => cenario(arquivos, c, passosDe(c)[nome]));
const lista = conferirCenario('lista');
const uma = conferirCenario('uma');
const inscreve = conferirCenario('inscreve');
const recusa = conferirCenario('recusa');
const vagas = conferirCenario('vagas');

/** Todos os cenários com que as tarefas conferem o serviço, para a trava que roda no Go de verdade. */
export function cenariosDoServico(): { dados: string; pedidos: PedidoDoCenario[] }[] {
  return CLUBES.flatMap(c => Object.values(passosDe(c)).map(ps => ({ dados: DADOS_DE[c] ?? DADOS_HTTP, pedidos: ps.map(p => p.q) })));
}

/** As rotas que o código registra: "GET /unidades/{nome}". */
export function rotasDoCodigo(codigo: string): string[] {
  return [...semComentarios(codigo).matchAll(/\.Handle(?:Func)?\(\s*"([^"]+)"/g)].map(m => m[1]);
}

/* ────────────────────────────────────────────────────────────────────────
   O README, que é o roteiro da apresentação
   ──────────────────────────────────────────────────────────────────────── */

function secaoDoReadme(texto: string, titulo: RegExp): string | null {
  const partes = texto.split(/^##\s+/m).slice(1);
  const achada = partes.find(p => titulo.test(p.split('\n')[0]));
  return achada === undefined ? null : achada.split('\n').slice(1).join('\n');
}

const palavrasDe = (t: string) => t.replace(/\([^)]*\)/g, ' ').split(/\s+/).filter(p => /\p{L}/u.test(p)).length;

/** O que falta no README, ou nada. Ele cita cada opção, ou cada rota, que o código declara. */
export function faltaNoReadme(arquivos: PastaGo, modalidade: ModalidadeDoProjetoGo): string | undefined {
  const readme = arquivos['README.md'] ?? '';
  const usar = secaoDoReadme(readme, /como usar/i);
  const funciona = secaoDoReadme(readme, /como funciona/i);
  if (usar === null || funciona === null) return 'O README precisa das duas seções: "## Como usar" e "## Como funciona".';
  if (!/\bgo build\b/.test(usar)) return 'Em "Como usar", escreva o comando que compila: go build.';
  if (!/\.\/clube\b/.test(usar)) return 'Em "Como usar", escreva como se roda o binário: ./clube.';
  const codigo = Object.entries(arquivos).filter(([n]) => n.endsWith('.go')).map(([, t]) => t).join('\n');
  if (modalidade === 'cli') {
    const opcoes = opcoesDoCodigo(codigo);
    if (!opcoes.length) return 'O código ainda não declara nenhuma opção com o pacote flag: o README cita as que existem.';
    const falta = opcoes.find(o => !new RegExp(`(^|[\\s\`(])--?${o.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'm').test(usar));
    if (falta) return `Em "Como usar", explique a opção -${falta}: o código a declara, e quem usa a ferramenta precisa saber dela.`;
  } else {
    const rotas = rotasDoCodigo(codigo);
    if (!rotas.length) return 'O código ainda não registra nenhuma rota: o README cita as que existem.';
    for (const rota of rotas) {
      const [metodo, caminho] = rota.includes(' ') ? rota.split(/\s+/, 2) : ['', rota];
      const linha = usar.split('\n').find(l => l.includes(caminho) && (!metodo || l.includes(metodo)));
      if (!linha) return `Em "Como usar", explique a rota ${rota}: o código a registra, e quem usa o serviço precisa saber dela.`;
    }
  }
  if (palavrasDe(funciona) < 40) return 'Em "Como funciona", conte com suas palavras o que cada parte do código faz — é o roteiro da apresentação, e ainda está curto.';
  return undefined;
}

/* ────────────────────────────────────────────────────────────────────────
   As tarefas
   ──────────────────────────────────────────────────────────────────────── */

const fezAgora = (ctx: ContextoDoGo, f: (e: ExecucaoDoGo) => boolean) => {
  const agora = fontesDoGo(ctx.arquivos);
  return ctx.execucoes.some(e => e.fontes === agora && f(e));
};

/** Uma tarefa que roda o programa: feita quando a conferência não acha problema. */
const pelaConferencia = (id: string, titulo: string, passos: string[], conferir: (a: PastaGo) => string | undefined): MetaDoGo => ({
  id, titulo, passos,
  feita: ctx => !naoCompila(ctx.arquivos) && conferir(ctx.arquivos) === undefined,
  motivo: ctx => conferir(ctx.arquivos),
});

const metasDaFerramenta: MetaDoGo[] = [
  {
    id: 'cli-binario',
    titulo: 'Gerar o binário e rodá-lo com -arquivo',
    passos: [
      'No terminal: go mod init clube — a pasta vira um módulo.',
      'go build deixa na pasta um arquivo só, o clube.',
      'Rode o binário com a opção: ./clube -arquivo membros.csv',
      'Mudou o código? go build de novo: o ./clube roda a versão do último build.',
    ],
    feita: ctx => fezAgora(ctx, e => e.comando === 'rodar' && e.compilou && e.argumentos.some(a => a.replace(/^--?/, '').split('=')[0] === 'arquivo')),
    motivo: ctx => {
      if (!('go.mod' in ctx.arquivos)) return 'A pasta ainda não é um módulo: go mod init clube.';
      if (fezAgora(ctx, e => e.comando === 'build' && e.compilou)) return 'O binário está pronto: rode ./clube -arquivo membros.csv.';
      return 'Compile com go build e rode o binário com ./clube -arquivo membros.csv.';
    },
  },
  pelaConferencia('cli-lista', 'Listar os membros do arquivo, com o total', [
    'Declare a opção com arquivo := flag.String("arquivo", "", "o arquivo dos membros") e chame flag.Parse().',
    'Abra o arquivo com os.Open(*arquivo) e leia linha a linha com bufio.NewScanner.',
    'Parta cada linha com strings.Split(linha, ";") e escreva fmt.Printf("%s (%s, %d anos)\\n", ...).',
    'No fim, escreva total: e quantos membros saíram.',
    'A tarefa roda também com o arquivo de outro clube: o nome do arquivo vem da opção, e não do código.',
  ], a => confereTodas(a, LISTA)),
  pelaConferencia('cli-filtro', 'Mostrar só uma unidade com -unidade', [
    'Declare a segunda opção: unidade := flag.String("unidade", "", "...").',
    'Na hora de escrever, pule quem não for da unidade — quando *unidade não está vazio.',
    'O total conta só os que saíram.',
  ], a => confereTodas(a, FILTRO)),
  pelaConferencia('cli-resumo', 'Contar cada unidade com -resumo', [
    'Declare resumo := flag.Bool("resumo", false, "...").',
    'Conte num mapa: contagem[m.Unidade]++.',
    'O mapa não guarda ordem: guarde também, numa lista, cada unidade na primeira vez que ela aparece, e escreva na ordem dessa lista.',
  ], a => confereTodas(a, RESUMO)),
  pelaConferencia('cli-sem-arquivo', 'Dizer que o arquivo não existe, sem cair', [
    'Confira o erro que o os.Open devolve: if err != nil { ... }.',
    'Escreva no erro padrão: fmt.Fprintln(os.Stderr, "erro:", err).',
    'Termine com os.Exit(1): é como quem chamou a ferramenta sabe que deu errado.',
    'Teste no terminal: ./clube -arquivo faltando.csv',
  ], semArquivo),
  pelaConferencia('cli-defeito', 'Pular a linha com defeito, dizendo qual', [
    'Conte as linhas enquanto lê: linha++ a cada Scan.',
    'Se a linha não tem três campos, ou o strconv.Atoi devolve erro, escreva no erro padrão "linha N: " e o motivo.',
    'Depois do aviso, continue: a linha com defeito não pode levar as outras junto.',
  ], defeitos),
  {
    id: 'cli-readme',
    titulo: 'Escrever o README, que é o roteiro da apresentação',
    passos: [
      'Em "## Como usar": go build, ./clube, e cada opção que o código declara (-arquivo, -unidade, -resumo), com um exemplo.',
      'Em "## Como funciona": com suas palavras, o que cada parte do código faz — as opções, a leitura, os erros.',
      'É isso que você vai contar ao examinador, com a ferramenta rodando na frente dele.',
    ],
    feita: ctx => faltaNoReadme(ctx.arquivos, 'cli') === undefined,
    motivo: ctx => faltaNoReadme(ctx.arquivos, 'cli'),
  },
];

/** O pedido do cliente de testes que o serviço de agora respondeu. */
const respondeuAgora = (ctx: ContextoDoProjetoGo) => {
  const agora = fontesDoGo(ctx.arquivos);
  return (ctx.cliente ?? []).some(c => c.fontes === agora && !('falha' in c.resposta));
};

const metasDoServico: MetaDoGo[] = [
  {
    id: 'http-de-pe',
    titulo: 'Subir o serviço e receber a resposta pelo cliente de testes',
    passos: [
      'No terminal: go mod init clube e go build.',
      'Rode ./clube: o terminal fica sem prompt, porque o serviço está de pé esperando pedidos.',
      'Na aba Cliente, mande GET http://localhost:8080/unidades.',
      'Mudou o código? Ctrl+C, go build e ./clube de novo: o serviço de pé é o do último build.',
    ],
    feita: ctx => respondeuAgora(ctx as ContextoDoProjetoGo),
    motivo: ctx => {
      if (!('go.mod' in ctx.arquivos)) return 'A pasta ainda não é um módulo: go mod init clube.';
      const c = (ctx as ContextoDoProjetoGo).cliente ?? [];
      if (c.length && c.every(x => x.fontes !== fontesDoGo(ctx.arquivos))) return 'O serviço que respondeu é o de antes da última mudança: Ctrl+C, go build e ./clube de novo.';
      return 'Suba o serviço com go build e ./clube, e mande um pedido pela aba Cliente.';
    },
  },
  pelaConferencia('http-lista', 'Responder a lista das unidades em JSON', [
    'Registre a rota: http.HandleFunc("GET /unidades", listar).',
    'No handler: w.Header().Set("Content-Type", "application/json") antes de escrever.',
    'Escreva a lista com json.NewEncoder(w).Encode(unidades).',
    'Suba com http.ListenAndServe(":8080", nil).',
  ], lista),
  pelaConferencia('http-uma', 'Responder uma unidade, e 404 para a que não existe', [
    'Registre "GET /unidades/{nome}" e leia o nome com r.PathValue("nome").',
    'Procure a unidade na lista; achou, escreva só ela em JSON.',
    'Não achou: http.Error(w, "unidade não existe", http.StatusNotFound).',
  ], uma),
  pelaConferencia('http-inscreve', 'Inscrever com POST, e a unidade perder uma vaga', [
    'Escreva o tipo Inscricao, com as tags json:"nome", json:"unidade" e json:"idade".',
    'Guarde as inscrições numa lista que começa vazia: var inscricoes = []Inscricao{}. Nunca criada, ela sai null em JSON.',
    'Em "POST /inscricoes": leia o corpo com json.NewDecoder(r.Body).Decode(&nova).',
    'Ache a unidade pelo índice e diminua: unidades[i].Vagas--.',
    'Responda w.WriteHeader(http.StatusCreated) e a inscrição em JSON. E registre "GET /inscricoes".',
  ], inscreve),
  pelaConferencia('http-recusa', 'Recusar o pedido errado com 400 e 404, sem cair', [
    'O Decode devolve erro quando o corpo não é JSON: responda 400 e saia com return.',
    'Confira o nome vazio e a idade fora de 10 a 15 anos: 400.',
    'A unidade que não existe: 404.',
    'Depois de cada http.Error, return — senão o handler continua e inscreve mesmo assim.',
  ], recusa),
  pelaConferencia('http-vagas', 'Recusar com 409 quando acabam as vagas', [
    'Antes de inscrever, confira unidades[i].Vagas == 0.',
    'Sem vaga: http.Error(w, "sem vagas", http.StatusConflict), e return.',
    'A tarefa roda também com o dados.go de outro clube: as vagas vêm da lista, e não do código.',
  ], vagas),
  {
    id: 'http-readme',
    titulo: 'Escrever o README, que é o roteiro da apresentação',
    passos: [
      'Em "## Como usar": go build, ./clube, e cada rota que o código registra — o método e o caminho na mesma linha —, com um exemplo de pedido.',
      'Em "## Como funciona": com suas palavras, o que cada parte do código faz — as rotas, os códigos de erro, as vagas.',
      'É isso que você vai contar ao examinador, com o serviço de pé respondendo na frente dele.',
    ],
    feita: ctx => faltaNoReadme(ctx.arquivos, 'http') === undefined,
    motivo: ctx => faltaNoReadme(ctx.arquivos, 'http'),
  },
];

export const PROJETO_DA_CC_SI003: Record<ModalidadeDoProjetoGo, DefinicaoDaLicaoGo> = {
  cli: {
    arquivos: { 'main.go': MODELO_PROJETO_CLI, 'membros.csv': MEMBROS_CSV, 'README.md': README_CLI },
    editaveis: ['main.go', 'README.md'],
    abre: 'main.go',
    botoes: ['go mod init clube', 'go build', './clube -arquivo membros.csv'],
    conferirDepoisDe: 400,
    metas: metasDaFerramenta,
  },
  http: {
    arquivos: { 'main.go': MODELO_PROJETO_HTTP, 'dados.go': DADOS_HTTP, 'README.md': README_HTTP },
    editaveis: ['main.go', 'README.md'],
    abre: 'main.go',
    botoes: ['go mod init clube', 'go build', './clube'],
    conferirDepoisDe: 400,
    metas: metasDoServico,
  },
};

export const NOME_DA_MODALIDADE: Record<ModalidadeDoProjetoGo, string> = {
  cli: 'Ferramenta de linha de comando',
  http: 'Serviço HTTP',
};
