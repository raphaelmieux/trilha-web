import { fichasDoCampori, csvDasFichas, nomesParaBuscar, type Ficha } from './fichasDoCampori';
import type { LinguagemDoSistema } from './buscaDoSistema';

/**
 * O projeto de sistema da CC-SI005: a busca nas fichas do campori, escrita
 * uma vez e conferida nas três linguagens.
 *
 * ── Um programa, três linguagens ─────────────────────────────────────────
 * O requisito 1 deixa a pessoa fazer o projeto em C++, em Go ou em Rust,
 * conforme a vereda que concluiu, e o dono da plataforma decidiu que as três
 * valem. As tarefas falam com o programa pelo que ele faz de fora — o que
 * escreve na saída e no erro, o código com que sai, o que o Valgrind e o
 * runtime do Go dizem dele —, nunca pelo código de uma linguagem: há muitos
 * programas certos para o mesmo contrato, e o que se confere é o contrato.
 *
 * ── O contrato ───────────────────────────────────────────────────────────
 * `busca --arquivo fichas.csv (--nome NOME | --consultas nomes.txt)`. A
 * primeira linha diz quantas fichas carregou e em quanto tempo; com `--nome`,
 * uma linha por ficha achada ou "nenhuma ficha com o nome"; com `--consultas`,
 * quantos nomes achou de quantos procurou. No erro padrão: o uso, que sai com
 * 2; o arquivo que não abre, que sai com 1; e quantas linhas foram ignoradas.
 * O Go escreve também a memória viva e as rotinas, no fim: é a ferramenta de
 * diagnóstico dele.
 *
 * ── A variante ───────────────────────────────────────────────────────────
 * Outro campori, num arquivo de outro nome, e uma lista de nomes com linhas
 * em branco. Quem escreveu o arquivo ou o nome no código acerta o clube e erra
 * a variante; quem contou a linha em branco como nome erra a contagem.
 */

/* ── Os dados ── */

export const FICHAS_DO_CLUBE = fichasDoCampori(1500);
const FICHAS_DA_VARIANTE = fichasDoCampori(1200, 77);
const FICHAS_PEQUENAS = fichasDoCampori(1000, 5);
const FICHAS_GRANDES = fichasDoCampori(4000, 5);

/** Um nome que existe no clube (e se repete, para a busca devolver mais de uma ficha). */
export const NOME_DO_CLUBE = maisRepetido(FICHAS_DO_CLUBE);
const NOME_DA_VARIANTE = maisRepetido(FICHAS_DA_VARIANTE);

function maisRepetido(fs: Ficha[]): string {
  const n = new Map<string, number>();
  for (const f of fs) n.set(f.nome, (n.get(f.nome) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0];
}

/** A lista do outro campori, escrita à mão: linhas em branco no meio e no fim. */
function comLinhasEmBranco(texto: string): string {
  return texto.split('\n').filter(Boolean).map((l, i) => (i % 10 === 9 ? `${l}\n` : l)).join('\n') + '\n\n\n';
}

/** As linhas que uma ficha mal escrita pode ter: faltando campo, idade por extenso, linha vazia. */
export const FICHAS_RUINS = 'id;nome;unidade;idade\n1;Ana Souza;Arara;12\n2;Bruno Lima;Onça\n3;Carla Dias;Lobo;doze\n\n4;Davi Melo;Arara;13\n';

export const DADOS_DO_SISTEMA: Record<string, string> = {
  'fichas.csv': csvDasFichas(FICHAS_DO_CLUBE),
  'nomes.txt': nomesParaBuscar(FICHAS_DO_CLUBE, 300),
  'inscritos.csv': csvDasFichas(FICHAS_DA_VARIANTE),
  'procurar.txt': comLinhasEmBranco(nomesParaBuscar(FICHAS_DA_VARIANTE, 200)),
  'ruins.csv': FICHAS_RUINS,
  'pequeno.csv': csvDasFichas(FICHAS_PEQUENAS),
  'grande.csv': csvDasFichas(FICHAS_GRANDES),
  'nomes-grandes.txt': nomesParaBuscar(FICHAS_GRANDES, 200),
};

/** Os dados que a pasta da pessoa tem: os do clube, que é com o que ela trabalha. Os outros são da conferência. */
export const DADOS_DA_PASTA = ['fichas.csv', 'nomes.txt'];

/* ── A conferência ── */

export type Ferramenta = 'memcheck' | 'dhat';

export interface CenarioDoSistema {
  id: string;
  args: string[];
  /** Roda debaixo do Valgrind (no C++ e no Rust; o Go mede por dentro). */
  ferramenta?: Ferramenta;
}

export interface ExecucaoDoSistema {
  compilou: boolean;
  /** O que o compilador escreveu, quando não compilou. */
  compilacao: string;
  saida: string;
  erro: string;
  codigo: number;
  /** O que o simulador não imita, quando parou por isso. */
  foraDoSimulador?: string;
}

/** Como uma linguagem compila e roda o programa da pessoa, com os dados da conferência na pasta. */
export type RodarSistema = (programa: Record<string, string>, c: CenarioDoSistema, dados: Record<string, string>) => ExecucaoDoSistema;

const C = (id: string, args: string[], ferramenta?: Ferramenta): CenarioDoSistema => ({ id, args, ferramenta });

export const CENARIOS_DO_SISTEMA = {
  nome: C('nome', ['--arquivo', 'fichas.csv', '--nome', NOME_DO_CLUBE]),
  nomeVariante: C('nome-variante', ['--arquivo', 'inscritos.csv', '--nome', NOME_DA_VARIANTE]),
  nomeAusente: C('nome-ausente', ['--arquivo', 'fichas.csv', '--nome', 'Ninguém Daqui']),
  semArgumentos: C('sem-argumentos', []),
  soArquivo: C('so-arquivo', ['--arquivo', 'fichas.csv']),
  consultas: C('consultas', ['--arquivo', 'fichas.csv', '--consultas', 'nomes.txt']),
  consultasBrancas: C('consultas-brancas', ['--arquivo', 'inscritos.csv', '--consultas', 'procurar.txt']),
  arquivoQueFalta: C('arquivo-que-falta', ['--arquivo', 'sumiu.csv', '--nome', 'Ana Souza']),
  consultasQueFaltam: C('consultas-que-faltam', ['--arquivo', 'fichas.csv', '--consultas', 'sumiu.txt']),
  linhasRuins: C('linhas-ruins', ['--arquivo', 'ruins.csv', '--nome', 'Ana Souza']),
  pequeno: C('pequeno', ['--arquivo', 'pequeno.csv', '--consultas', 'nomes-grandes.txt']),
  grande: C('grande', ['--arquivo', 'grande.csv', '--consultas', 'nomes-grandes.txt']),
  vazamento: C('vazamento', ['--arquivo', 'fichas.csv', '--consultas', 'nomes.txt'], 'memcheck'),
};

type IdDoCenario = keyof typeof CENARIOS_DO_SISTEMA;

/* ── O que se espera ── */

const linhaDaFicha = (f: Ficha) => `${f.id} | ${f.nome} | ${f.unidade} | ${f.idade} anos`;

/** As linhas que a busca por um nome escreve depois da primeira. */
export function esperadoDoNome(fichas: Ficha[], nome: string): string[] {
  const achadas = fichas.filter(f => f.nome === nome);
  return achadas.length ? achadas.map(linhaDaFicha) : [`nenhuma ficha com o nome ${nome}`];
}

/** Quantos nomes da lista estão nas fichas, sem contar linha em branco. */
export function esperadoDasConsultas(fichas: Ficha[], lista: string): { achados: number; total: number } {
  const nomes = new Set(fichas.map(f => f.nome));
  const procurados = lista.split('\n').filter(Boolean);
  return { achados: procurados.filter(n => nomes.has(n)).length, total: procurados.length };
}

/** A primeira linha do contrato: quantas fichas, e o tempo. */
export function lerCarga(saida: string): { fichas: number; us: number } | null {
  const m = /^(\d+) fichas carregadas em (\d+) µs$/m.exec(saida);
  return m ? { fichas: Number(m[1]), us: Number(m[2]) } : null;
}

export function lerConsultas(saida: string): { achados: number; total: number; us: number } | null {
  const m = /^(\d+) de (\d+) nomes encontrados em (\d+) µs$/m.exec(saida);
  return m ? { achados: Number(m[1]), total: Number(m[2]), us: Number(m[3]) } : null;
}

/** O que o programa escreveu na saída depois da linha da carga, sem a linha de memória do Go. */
const corpo = (saida: string) => saida.split('\n').filter(l => l && !/fichas carregadas em|^memória em uso:/.test(l));

/** As rotinas vivas no fim, que o Go escreve. */
export const lerRotinas = (saida: string) => { const m = /rotinas: (\d+)$/m.exec(saida); return m ? Number(m[1]) : null; };

/** O que o memcheck diz do que ficou perdido. `null` quando ele não rodou. */
export function perdidoDeVez(erro: string): number | null {
  if (/All heap blocks were freed/.test(erro)) return 0;
  const m = /definitely lost: ([\d,]+) bytes/.exec(erro);
  return m ? Number(m[1].replace(/,/g, '')) : null;
}

/** O programa caiu: o abort do C++, a falha de segmentação, o panic do Go e do Rust. */
export function caiu(e: ExecucaoDoSistema): string | null {
  if (/^panic:/m.test(e.erro)) return 'o Go entrou em pânico';
  if (/panicked at/.test(e.erro)) return 'o Rust entrou em pânico';
  if (/terminate called/.test(e.erro)) return 'o C++ abortou com uma exceção que ninguém pegou';
  if (/Segmentation fault/.test(e.erro) || e.codigo === 139) return 'o programa caiu com falha de segmentação';
  if (e.codigo === 134) return 'o programa abortou';
  return null;
}

/* ── O que só a linguagem sabe dizer ── */

export interface LeituraDaLinguagem {
  nome: string;
  /** A estrutura pronta da biblioteca que o programa usa, quando usa. */
  estruturaPronta(fonte: string): string | null;
  /** A ferramenta que prova que não vaza, no nome que a pessoa digita. */
  ferramenta: string;
}

const semComentarios = (fonte: string) => fonte.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

export const LEITURAS: Record<LinguagemDoSistema, LeituraDaLinguagem> = {
  cpp: {
    nome: 'C++',
    estruturaPronta: f => /std::(unordered_map|unordered_multimap|unordered_set|multimap|map|set)\b/.exec(semComentarios(f))?.[0] ?? null,
    ferramenta: 'valgrind --leak-check=full',
  },
  go: {
    nome: 'Go',
    estruturaPronta: f => (/\bmap\[/.test(semComentarios(f)) ? 'map' : null),
    ferramenta: 'runtime.ReadMemStats e runtime.NumGoroutine',
  },
  rust: {
    nome: 'Rust',
    estruturaPronta: f => /\b(HashMap|BTreeMap|HashSet|BTreeSet)\b/.exec(semComentarios(f))?.[0] ?? null,
    ferramenta: 'valgrind --leak-check=full',
  },
};

/* ── O contexto ── */

/** O que a pessoa fez no terminal e que a conferência não refaz. */
export interface RegistroDoSistema {
  /** As fontes do último build que deu certo. */
  construiu: Record<string, string> | null;
  /** A ferramenta de diagnóstico rodada, com as fontes de quando rodou e o que ela disse. */
  diagnostico: { fontes: Record<string, string>; limpo: boolean } | null;
  /** As medidas da lição de medição: as últimas de cada tipo, das mais antigas às mais novas. */
  medidas?: MedidasDoSistema;
}

/** Uma medida de tempo: o que a busca escreveu, com que argumentos e em que programa. */
export interface MedidaDeTempo {
  args: string[];
  cargaUs: number;
  consultasUs: number;
  /** As fontes do programa compilado que rodou; no Python, o texto do busca.py. */
  fontes: Record<string, string>;
  /** Compilado com otimização: o -O2, o --release. O Go sempre otimiza. */
  otimizado: boolean;
}

/** Uma medida de memória: o pico do DHAT e do tracemalloc, o heap vivo do Go no fim. */
export interface MedidaDeMemoria {
  args: string[];
  bytes: number;
  fontes: Record<string, string>;
}

export interface MedidasDoSistema {
  tempos: MedidaDeTempo[];
  memorias: MedidaDeMemoria[];
  temposDoPython: MedidaDeTempo[];
  memoriasDoPython: MedidaDeMemoria[];
}

export const MEDIDAS_VAZIAS: MedidasDoSistema = { tempos: [], memorias: [], temposDoPython: [], memoriasDoPython: [] };

/** Quantas medidas de cada tipo ficam guardadas: a tabela pode citar qualquer uma delas. */
const MEDIDAS_GUARDADAS = 8;

export function comMedida<K extends keyof MedidasDoSistema>(r: RegistroDoSistema, tipo: K, m: MedidasDoSistema[K][number]): RegistroDoSistema {
  const atual = r.medidas ?? MEDIDAS_VAZIAS;
  return { ...r, medidas: { ...atual, [tipo]: [...(atual[tipo] as MedidasDoSistema[K][number][]), m].slice(-MEDIDAS_GUARDADAS) } };
}

export const REGISTRO_VAZIO: RegistroDoSistema = { construiu: null, diagnostico: null };

export interface ContextoDoSistema {
  linguagem: LinguagemDoSistema;
  arquivos: Record<string, string>;
  /** A última conferência, por cenário. `null` quando não houve, ou ficou velha. */
  execucoes: Partial<Record<string, ExecucaoDoSistema>> | null;
  registro: RegistroDoSistema;
}

/* ── As tarefas ── */

export type LicaoDoSistema = 'opcoes' | 'leitura' | 'erros' | 'estrutura' | 'vazamentos';
export const LICOES_DE_CONSTRUCAO_DO_SISTEMA: LicaoDoSistema[] = ['opcoes', 'leitura', 'erros', 'estrutura', 'vazamentos'];

export type PassosDoSistema = Record<LinguagemDoSistema, string[]>;

export interface MetaDoSistema {
  id: string;
  titulo: string;
  passos: PassosDoSistema;
  /** Os cenários de que a tarefa depende: sem eles conferidos, ela não fecha. */
  cenarios: IdDoCenario[];
  feita: (ctx: ContextoDoSistema) => boolean;
  motivo?: (ctx: ContextoDoSistema) => string | undefined;
}

const ex = (ctx: ContextoDoSistema, id: IdDoCenario) => ctx.execucoes?.[CENARIOS_DO_SISTEMA[id].id];
const iguais = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);
const fontesIguais = (a: Record<string, string>, b: Record<string, string>) =>
  Object.keys(a).length === Object.keys(b).length && Object.entries(a).every(([k, v]) => b[k] === v);

/** As fontes do programa na pasta: o que o build lê, sem os dados nem os textos. */
export function fontesDoPrograma(arquivos: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(arquivos).filter(([n]) => /\.(cpp|h|hpp|go|rs|toml|mod)$/.test(n)));
}

/** O motivo que vale para toda tarefa da conferência, na ordem em que a pessoa precisa saber. */
export function motivoComum(ctx: ContextoDoSistema, cenarios: IdDoCenario[]): string | undefined {
  if (!ctx.execucoes) return 'Clique em Conferir: o programa é compilado e rodado com os arquivos de teste.';
  for (const id of cenarios) {
    const e = ex(ctx, id);
    if (!e) return 'Clique em Conferir de novo.';
    if (!e.compilou) return `O programa não compila: ${e.compilacao.split('\n').find(l => /error|erro/i.test(l)) ?? e.compilacao.split('\n')[0]}`;
    if (e.foraDoSimulador) return e.foraDoSimulador;
  }
  return undefined;
}

const comando = (c: CenarioDoSistema) => `busca ${c.args.map(a => (/\s/.test(a) ? `"${a}"` : a)).join(' ')}`.trim();

/** Por que a busca por um nome não saiu certa. */
function motivoDoNome(ctx: ContextoDoSistema, id: IdDoCenario, fichas: Ficha[], nome: string): string | undefined {
  const e = ex(ctx, id)!;
  const c = CENARIOS_DO_SISTEMA[id];
  const queda = caiu(e);
  if (queda) return `Com ${comando(c)}, ${queda}.`;
  const carga = lerCarga(e.saida);
  if (!carga) return `Com ${comando(c)}, a primeira linha não diz "N fichas carregadas em T µs".`;
  if (carga.fichas !== fichas.length) return `Com ${comando(c)}, carregou ${carga.fichas} fichas, e o arquivo tem ${fichas.length}.`;
  if (!iguais(corpo(e.saida), esperadoDoNome(fichas, nome))) return `Com ${comando(c)}, as fichas escritas não são as de ${nome} nesse arquivo.`;
  return undefined;
}


function consultasCertas(ctx: ContextoDoSistema, id: IdDoCenario, fichas: Ficha[], lista: string): string | undefined {
  const e = ex(ctx, id)!;
  const c = CENARIOS_DO_SISTEMA[id];
  const queda = caiu(e);
  if (queda) return `Com ${comando(c)}, ${queda}.`;
  const r = lerConsultas(e.saida);
  if (!r) return `Com ${comando(c)}, nenhuma linha diz "A de B nomes encontrados em T µs".`;
  const esperado = esperadoDasConsultas(fichas, lista);
  if (r.total !== esperado.total) return `Com ${comando(c)}, ${r.total} nomes procurados, e a lista tem ${esperado.total}${r.total > esperado.total ? ' — a linha em branco não é um nome' : ''}.`;
  if (r.achados !== esperado.achados) return `Com ${comando(c)}, ${r.achados} achados, e ${esperado.achados} desses nomes estão nas fichas.`;
  return undefined;
}

const okDe = (ctx: ContextoDoSistema, cenarios: IdDoCenario[], f: () => string | undefined) => !motivoComum(ctx, cenarios) && !f();

const D = DADOS_DO_SISTEMA;

const OPCOES: MetaDoSistema[] = [
  {
    id: 'arquivo-e-nome',
    titulo: 'O arquivo e o nome vêm da linha de comando',
    cenarios: ['nome', 'nomeVariante', 'nomeAusente'],
    passos: {
      cpp: [
        'O main recebe int argc, char* argv[]. A função opcao percorre argv e devolve o que vem depois de "--arquivo" e de "--nome".',
        `Troque o "fichas.csv" e o nome escritos no código pelo que opcao devolve. Compile com g++ -Wall -g -o busca busca.cpp e rode ./busca --arquivo fichas.csv --nome "${NOME_DO_CLUBE}".`,
        'A conferência roda com outro arquivo, de outro nome, e outro nome procurado: o que estiver escrito no código erra ali.',
      ],
      go: [
        'O pacote flag lê as opções: arquivo := flag.String("arquivo", "", "...") e nome := flag.String("nome", "", "..."), e depois flag.Parse().',
        `Troque o "fichas.csv" e o nome escritos no código por *arquivo e *nome. Rode go build e ./busca --arquivo fichas.csv --nome "${NOME_DO_CLUBE}".`,
        'A conferência roda com outro arquivo, de outro nome, e outro nome procurado: o que estiver escrito no código erra ali.',
      ],
      rust: [
        'env::args().collect() dá os argumentos num Vec<String>. A função opcao procura "--arquivo" e "--nome" e devolve Option<String>.',
        `Troque o "fichas.csv" e o nome escritos no código pelo que opcao devolve. Rode cargo build e ./target/debug/busca --arquivo fichas.csv --nome "${NOME_DO_CLUBE}".`,
        'A conferência roda com outro arquivo, de outro nome, e outro nome procurado: o que estiver escrito no código erra ali.',
      ],
    },
    feita: ctx => okDe(ctx, ['nome', 'nomeVariante', 'nomeAusente'], () =>
      motivoDoNome(ctx, 'nome', FICHAS_DO_CLUBE, NOME_DO_CLUBE)
      ?? motivoDoNome(ctx, 'nomeVariante', FICHAS_DA_VARIANTE, NOME_DA_VARIANTE)
      ?? motivoDoNome(ctx, 'nomeAusente', FICHAS_DO_CLUBE, 'Ninguém Daqui')),
    motivo: ctx => motivoComum(ctx, ['nome', 'nomeVariante', 'nomeAusente'])
      ?? motivoDoNome(ctx, 'nome', FICHAS_DO_CLUBE, NOME_DO_CLUBE)
      ?? motivoDoNome(ctx, 'nomeVariante', FICHAS_DA_VARIANTE, NOME_DA_VARIANTE)
      ?? motivoDoNome(ctx, 'nomeAusente', FICHAS_DO_CLUBE, 'Ninguém Daqui'),
  },
  {
    id: 'uso',
    titulo: 'Sem as opções, o programa diz como se usa e sai com 2',
    cenarios: ['semArgumentos', 'soArquivo'],
    passos: {
      cpp: ['Se o arquivo ou o nome vier vazio, escreva em std::cerr a linha que começa por "uso: busca --arquivo" e saia com return 2.', 'Nada na saída padrão: o uso é recado para quem digitou, e vai para o erro.'],
      go: ['Se *arquivo ou *nome for "", escreva com fmt.Fprintln(os.Stderr, ...) a linha que começa por "uso: busca --arquivo" e saia com os.Exit(2).', 'Nada na saída padrão: o uso é recado para quem digitou, e vai para o erro.'],
      rust: ['Se opcao devolver None, escreva com eprintln! a linha que começa por "uso: busca --arquivo" e saia com process::exit(2).', 'Nada na saída padrão: o uso é recado para quem digitou, e vai para o erro.'],
    },
    feita: ctx => okDe(ctx, ['semArgumentos', 'soArquivo'], () => motivoDoUso(ctx)),
    motivo: ctx => motivoComum(ctx, ['semArgumentos', 'soArquivo']) ?? motivoDoUso(ctx),
  },
  {
    id: 'binario',
    titulo: 'Compilar o executável no terminal',
    cenarios: [],
    passos: {
      cpp: ['No terminal: g++ -Wall -g -o busca busca.cpp. O executável busca aparece na pasta, e é ele que roda.'],
      go: ['No terminal: go build. O executável busca aparece na pasta, com tudo dentro.'],
      rust: ['No terminal: cargo build. O executável fica em target/debug/busca.'],
    },
    feita: ctx => !!ctx.registro.construiu && fontesIguais(ctx.registro.construiu, fontesDoPrograma(ctx.arquivos)),
    motivo: ctx => (!ctx.registro.construiu ? 'Compile o programa no terminal.' : !fontesIguais(ctx.registro.construiu, fontesDoPrograma(ctx.arquivos)) ? 'O código mudou depois do último build: compile de novo.' : undefined),
  },
];

function motivoDoUso(ctx: ContextoDoSistema): string | undefined {
  for (const id of ['semArgumentos', 'soArquivo'] as const) {
    const e = ex(ctx, id)!;
    const c = comando(CENARIOS_DO_SISTEMA[id]);
    const queda = caiu(e);
    if (queda) return `Com ${c}, ${queda}.`;
    if (e.codigo !== 2) return `Com ${c}, o programa saiu com ${e.codigo}, e não com 2.`;
    if (!/^uso: busca --arquivo/m.test(e.erro)) return `Com ${c}, o erro padrão não diz "uso: busca --arquivo ...".`;
    if (e.saida.trim()) return `Com ${c}, alguma coisa saiu na saída padrão: o uso vai para o erro.`;
  }
  return undefined;
}

const LEITURA: MetaDoSistema[] = [
  {
    id: 'consultas',
    titulo: 'Ler os nomes de um segundo arquivo, com --consultas',
    cenarios: ['consultas', 'nome'],
    passos: {
      cpp: ['Leia "--consultas" com opcao, como o "--nome". Com ela, abra o arquivo com std::ifstream e leia linha por linha com std::getline.', 'Para cada nome, tabela.buscar(linha); conte os procurados e os achados, e escreva "A de B nomes encontrados em T µs", medindo com std::chrono como a carga.', 'O uso passa a aceitar um ou outro: (--nome NOME | --consultas nomes.txt).'],
      go: ['consultas := flag.String("consultas", "", "..."). Com ela, abra com os.Open e leia com bufio.NewScanner, linha por linha.', 'Para cada nome, tabela.Buscar(lc.Text()); conte os procurados e os achados, e escreva "A de B nomes encontrados em T µs", com time.Since como a carga.', 'O uso passa a aceitar um ou outro: (--nome NOME | --consultas nomes.txt).'],
      rust: ['Leia "--consultas" com opcao. Com ela, fs::read_to_string e .lines(), como as fichas.', 'Para cada nome, tabela.buscar(nome); conte os procurados e os achados, e escreva "A de B nomes encontrados em T µs", com Instant como a carga.', 'O uso passa a aceitar um ou outro: (--nome NOME | --consultas nomes.txt).'],
    },
    feita: ctx => okDe(ctx, ['consultas', 'nome'], () => consultasCertas(ctx, 'consultas', FICHAS_DO_CLUBE, D['nomes.txt']) ?? motivoDoNome(ctx, 'nome', FICHAS_DO_CLUBE, NOME_DO_CLUBE)),
    motivo: ctx => motivoComum(ctx, ['consultas', 'nome']) ?? consultasCertas(ctx, 'consultas', FICHAS_DO_CLUBE, D['nomes.txt']) ?? motivoDoNome(ctx, 'nome', FICHAS_DO_CLUBE, NOME_DO_CLUBE),
  },
  {
    id: 'linha-em-branco',
    titulo: 'A linha em branco não é um nome procurado',
    cenarios: ['consultasBrancas'],
    passos: {
      cpp: ['Lista escrita à mão tem linha em branco no meio e no fim. Antes de contar, pule a linha vazia: if (linha.empty()) continue;'],
      go: ['Lista escrita à mão tem linha em branco no meio e no fim. Antes de contar, pule a linha vazia: if lc.Text() == "" { continue }'],
      rust: ['Lista escrita à mão tem linha em branco no meio e no fim. Antes de contar, pule a linha vazia: if nome.is_empty() { continue; }'],
    },
    feita: ctx => okDe(ctx, ['consultasBrancas'], () => consultasCertas(ctx, 'consultasBrancas', FICHAS_DA_VARIANTE, D['procurar.txt'])),
    motivo: ctx => motivoComum(ctx, ['consultasBrancas']) ?? consultasCertas(ctx, 'consultasBrancas', FICHAS_DA_VARIANTE, D['procurar.txt']),
  },
];

function motivoDoArquivoQueFalta(ctx: ContextoDoSistema): string | undefined {
  for (const [id, arquivo] of [['arquivoQueFalta', 'sumiu.csv'], ['consultasQueFaltam', 'sumiu.txt']] as const) {
    const e = ex(ctx, id)!;
    const c = comando(CENARIOS_DO_SISTEMA[id]);
    const queda = caiu(e);
    if (queda) return `Com ${c}, ${queda}.`;
    if (e.codigo !== 1) return `Com ${c}, o programa saiu com ${e.codigo}${e.codigo === 0 ? ', como se tivesse dado certo' : ''}, e não com 1.`;
    if (!new RegExp(`^busca: .*${arquivo.replace('.', '\\.')}`, 'm').test(e.erro)) return `Com ${c}, o erro padrão não diz, numa linha começada por "busca:", que ${arquivo} não abriu.`;
  }
  return undefined;
}

function motivoDasLinhasRuins(ctx: ContextoDoSistema): string | undefined {
  const e = ex(ctx, 'linhasRuins')!;
  const c = comando(CENARIOS_DO_SISTEMA.linhasRuins);
  const queda = caiu(e);
  if (queda) return `Com ${c}, ${queda}.`;
  const carga = lerCarga(e.saida);
  if (!carga) return `Com ${c}, a primeira linha não diz "N fichas carregadas em T µs".`;
  if (carga.fichas !== 2) return `Com ${c}, carregou ${carga.fichas} fichas: das cinco linhas, só duas são fichas inteiras${carga.fichas === 3 ? ' — a idade "doze" não é número, e não vira zero' : ''}.`;
  if (!/^busca: 3 linhas ignoradas$/m.test(e.erro)) return `Com ${c}, o erro padrão não diz "busca: 3 linhas ignoradas": a que falta um campo, a da idade por extenso e a vazia.`;
  if (!iguais(corpo(e.saida), ['1 | Ana Souza | Arara | 12 anos'])) return `Com ${c}, a ficha da Ana Souza não saiu como no arquivo.`;
  return undefined;
}

const ERROS: MetaDoSistema[] = [
  {
    id: 'arquivo-que-falta',
    titulo: 'O arquivo que não existe vira recado, e o programa sai com 1',
    cenarios: ['arquivoQueFalta', 'consultasQueFaltam'],
    passos: {
      cpp: ['Depois de abrir com std::ifstream, confira: if (!f) { std::cerr << "busca: não consegui abrir " << arquivo << "\\n"; return 1; }', 'O ifstream que não abre não avisa nada: sem a conferência, o programa lê zero fichas e diz que deu certo.', 'Faça o mesmo com o arquivo das consultas.'],
      go: ['Troque o panic(err) por um recado: fmt.Fprintln(os.Stderr, "busca: não consegui abrir", *arquivo) e os.Exit(1).', 'Faça o mesmo com o arquivo das consultas.'],
      rust: ['Troque o .unwrap() do fs::read_to_string por um match: Ok(t) => t, e Err(_) escreve "busca: não consegui abrir ..." com eprintln! e sai com process::exit(1).', 'Faça o mesmo com o arquivo das consultas.'],
    },
    feita: ctx => okDe(ctx, ['arquivoQueFalta', 'consultasQueFaltam'], () => motivoDoArquivoQueFalta(ctx)),
    motivo: ctx => motivoComum(ctx, ['arquivoQueFalta', 'consultasQueFaltam']) ?? motivoDoArquivoQueFalta(ctx),
  },
  {
    id: 'linhas-ruins',
    titulo: 'A linha mal escrita é ignorada e contada, e as outras entram',
    cenarios: ['linhasRuins'],
    passos: {
      cpp: ['Antes de ler os campos, confira p.size() != 4: ignore a linha e conte.', 'std::stoi("doze") lança std::invalid_argument. Ponha os dois stoi num try, e no catch (const std::exception&) ignore e conte.', 'No fim da carga, se houve alguma: std::cerr << "busca: " << ignoradas << " linhas ignoradas\\n".'],
      go: ['Antes de ler os campos, confira len(p) != 4: ignore a linha e conte. Sem isso, p[3] entra em pânico.', 'O erro do strconv.Atoi estava no _: "doze" virava zero sem ninguém saber. Guarde o erro e, se não for nil, ignore e conte.', 'No fim da carga, se houve alguma: fmt.Fprintf(os.Stderr, "busca: %d linhas ignoradas\\n", ignoradas).'],
      rust: ['Antes de ler os campos, confira partes.len() != 4: ignore a linha e conte. Sem isso, partes[3] entra em pânico.', 'Troque os .unwrap() do parse por um match nos dois Result: se algum for Err, ignore e conte.', 'No fim da carga, se houve alguma: eprintln!("busca: {} linhas ignoradas", ignoradas).'],
    },
    feita: ctx => okDe(ctx, ['linhasRuins'], () => motivoDasLinhasRuins(ctx)),
    motivo: ctx => motivoComum(ctx, ['linhasRuins']) ?? motivoDasLinhasRuins(ctx),
  },
];

const palavras = (t: string) => t.split(/\s+/).filter(w => /\p{L}/u.test(w)).length;

function motivoDaEstrutura(ctx: ContextoDoSistema): string | undefined {
  const fonte = Object.values(fontesDoPrograma(ctx.arquivos)).join('\n');
  const pronta = LEITURAS[ctx.linguagem].estruturaPronta(fonte);
  if (pronta) return `O programa usa ${pronta}, que é a estrutura pronta da biblioteca: o requisito pede uma escrita por você.`;
  return consultasCertas(ctx, 'grande', FICHAS_GRANDES, D['nomes-grandes.txt']) ?? consultasCertas(ctx, 'pequeno', FICHAS_PEQUENAS, D['nomes-grandes.txt']);
}

/** Quantas vezes a busca no arquivo grande demora mais que no pequeno, que tem um quarto das fichas. */
export function razaoDoCrescimento(ctx: ContextoDoSistema): number | null {
  const g = lerConsultas(ex(ctx, 'grande')?.saida ?? '');
  const p = lerConsultas(ex(ctx, 'pequeno')?.saida ?? '');
  if (!g || !p) return null;
  return g.us / Math.max(1, p.us);
}

function motivoDoCrescimento(ctx: ContextoDoSistema): string | undefined {
  const r = razaoDoCrescimento(ctx);
  if (r === null) return 'A busca com --consultas não escreveu o tempo.';
  if (r >= 2) return `Com quatro vezes mais fichas, a busca demorou ${r.toFixed(1).replace('.', ',')} vezes mais: ela ainda olha ficha por ficha.`;
  return undefined;
}

const MIN_PALAVRAS_DA_ESTRUTURA = 50;

function motivoDoTexto(ctx: ContextoDoSistema): string | undefined {
  const t = ctx.arquivos['ESTRUTURA.md'];
  if (!t) return 'Crie o arquivo ESTRUTURA.md na pasta.';
  if (palavras(t) < MIN_PALAVRAS_DA_ESTRUTURA) return `O ESTRUTURA.md tem ${palavras(t)} palavras: diga em pelo menos ${MIN_PALAVRAS_DA_ESTRUTURA} o que a tabela guarda e por que ela.`;
  if (!/dispers|balde|hash/i.test(t)) return 'O ESTRUTURA.md não diz o que é a estrutura: a tabela de dispersão, os baldes.';
  if (!/porque|pois|já que|por isso/i.test(t)) return 'O ESTRUTURA.md descreve a estrutura, mas não diz por que ela, e não outra.';
  if (!/\d+\s*µs|\d+\s*vezes/i.test(t)) return 'O ESTRUTURA.md não cita o que se mediu: o tempo das consultas, antes e depois.';
  return undefined;
}

const ESTRUTURA: MetaDoSistema[] = [
  {
    id: 'tabela-propria',
    titulo: 'Uma tabela de dispersão escrita por você, que não demora mais com mais fichas',
    cenarios: ['grande', 'pequeno'],
    passos: {
      cpp: ['Uma função dispersao(const std::string&) que devolve std::uint32_t: h começa em 5381, e para cada caractere h = h * 33 ^ c. Em 32 bits: a conta em 64 passa de 2^53, e o simulador para.', 'A classe Tabela tem um vetor de baldes, cada balde um std::vector<std::size_t> com as posições das fichas cujo nome cai nele.', 'inserir põe a posição no balde dispersao(nome) % baldes.size(); buscar olha só esse balde. Sem std::unordered_map: a estrutura é sua.', 'A conferência procura os mesmos 200 nomes em mil fichas e em quatro mil. Olhando ficha por ficha, o tempo cresce quatro vezes; olhando só um balde, quase não muda.'],
      go: ['Uma função dispersao(s string) uint32: h começa em 5381, e para cada byte h = h*33 ^ uint32(s[i]).', 'A Tabela tem baldes [][]int, com as posições das fichas cujo nome cai em cada um.', 'Inserir põe a posição no balde dispersao(nome) % len(baldes); Buscar olha só esse balde. Sem map: a estrutura é sua.', 'A conferência procura os mesmos 200 nomes em mil fichas e em quatro mil. Olhando ficha por ficha, o tempo cresce quatro vezes; olhando só um balde, quase não muda.'],
      rust: ['Uma função dispersao(texto: &str) -> u32: h começa em 5381, e para cada byte h = h.wrapping_mul(33) ^ b. O wrapping é a volta dos 32 bits, que o Rust não deixa acontecer calada.', 'A Tabela tem baldes: Vec<Vec<usize>>, com as posições das fichas cujo nome cai em cada um.', 'inserir põe a posição no balde dispersao(nome) % baldes.len(); buscar olha só esse balde. Sem HashMap: a estrutura é sua.', 'A conferência procura os mesmos 200 nomes em mil fichas e em quatro mil. Olhando ficha por ficha, o tempo cresce quatro vezes; olhando só um balde, quase não muda.'],
    },
    feita: ctx => okDe(ctx, ['grande', 'pequeno'], () => motivoDaEstrutura(ctx) ?? motivoDoCrescimento(ctx)),
    motivo: ctx => motivoComum(ctx, ['grande', 'pequeno']) ?? motivoDaEstrutura(ctx) ?? motivoDoCrescimento(ctx),
  },
  {
    id: 'razao-escrita',
    titulo: 'A razão da escolha, escrita no ESTRUTURA.md',
    cenarios: [],
    passos: {
      cpp: ['Crie ESTRUTURA.md: o que a tabela guarda em cada balde, por que ela e não a lista de antes, e os dois tempos das consultas, o de antes e o de depois.'],
      go: ['Crie ESTRUTURA.md: o que a tabela guarda em cada balde, por que ela e não a lista de antes, e os dois tempos das consultas, o de antes e o de depois.'],
      rust: ['Crie ESTRUTURA.md: o que a tabela guarda em cada balde, por que ela e não a lista de antes, e os dois tempos das consultas, o de antes e o de depois.'],
    },
    feita: ctx => !motivoDoTexto(ctx),
    motivo: motivoDoTexto,
  },
];

function motivoDoVazamento(ctx: ContextoDoSistema): string | undefined {
  const e = ex(ctx, 'vazamento')!;
  const queda = caiu(e);
  if (queda) return `Com ${comando(CENARIOS_DO_SISTEMA.vazamento)}, ${queda}.`;
  const certas = consultasCertas(ctx, 'vazamento', FICHAS_DO_CLUBE, D['nomes.txt']);
  if (certas) return certas;
  if (ctx.linguagem === 'go') {
    const r = lerRotinas(e.saida);
    if (r === null) return 'A última linha não diz "memória em uso: N KiB, rotinas: R".';
    if (r > 1) return `No fim, ${r} rotinas continuam vivas: a do progresso espera para sempre num canal que ninguém fecha.`;
    return undefined;
  }
  const perdido = perdidoDeVez(e.erro);
  if (perdido === null) return 'O Valgrind não chegou a dizer o que ficou perdido.';
  if (perdido > 0) return `O Valgrind acha ${perdido.toLocaleString('pt-BR')} bytes perdidos de vez: ${ctx.linguagem === 'cpp' ? 'as fichas pedidas com new e nunca devolvidas' : 'os textos guardados com leak'}.`;
  return undefined;
}

const VAZAMENTOS: MetaDoSistema[] = [
  {
    id: 'sem-vazar',
    titulo: 'Nada fica perdido no fim',
    cenarios: ['vazamento'],
    passos: {
      cpp: ['Rode valgrind --leak-check=full ./busca --arquivo fichas.csv --consultas nomes.txt e leia o "definitely lost": é cada ficha pedida com new.', 'Guarde as fichas por valor, num std::vector<Ficha>, e não por ponteiro: o vetor devolve tudo sozinho quando a tabela sai de cena.', 'buscar passa a devolver &fichas[p], o endereço dentro do vetor.'],
      go: ['A última linha diz quantas rotinas estão vivas no fim. A do progresso fica esperando no for n := range lidas, porque ninguém fecha o canal.', 'Depois da carga, close(progresso). E espere ela terminar com um sync.WaitGroup: feito.Add(1) antes do go, defer feito.Done() dentro, feito.Wait() depois do close.', 'Num programa que fica de pé, cada carga deixaria mais uma rotina parada, para sempre.'],
      rust: ['Rode valgrind --leak-check=full ./target/debug/busca --arquivo fichas.csv --consultas nomes.txt e leia o "definitely lost": são os textos guardados com leak.', 'Troque o &\'static str da Ficha por String, e o .to_string().leak() por .to_string(): a ficha passa a ser dona do texto, e o texto vai embora com ela.', 'O leak resolve a briga com o tempo de vida dizendo ao Rust que o texto nunca morre — e ele não morre mesmo.'],
    },
    feita: ctx => okDe(ctx, ['vazamento'], () => motivoDoVazamento(ctx)),
    motivo: ctx => motivoComum(ctx, ['vazamento']) ?? motivoDoVazamento(ctx),
  },
  {
    id: 'comprovado',
    titulo: 'Comprovar com a ferramenta, no programa de agora',
    cenarios: [],
    passos: {
      cpp: ['Depois do conserto, compile e rode o Valgrind de novo no terminal: "All heap blocks were freed" é a prova.'],
      go: ['Depois do conserto, compile e rode de novo no terminal: "rotinas: 1" na última linha é a prova.'],
      rust: ['Depois do conserto, compile e rode o Valgrind de novo no terminal: "definitely lost: 0 bytes" é a prova. Os 544 bytes "still reachable" são da biblioteca do Rust, e não seus.'],
    },
    feita: ctx => !!ctx.registro.diagnostico?.limpo && fontesIguais(ctx.registro.diagnostico.fontes, fontesDoPrograma(ctx.arquivos)),
    motivo: ctx => {
      const d = ctx.registro.diagnostico;
      if (!d) return `Rode no terminal: ${LEITURAS[ctx.linguagem].ferramenta}.`;
      if (!fontesIguais(d.fontes, fontesDoPrograma(ctx.arquivos))) return 'O código mudou depois do diagnóstico: rode de novo.';
      if (!d.limpo) return 'O último diagnóstico ainda achou o vazamento.';
      return undefined;
    },
  },
];

export const METAS_DO_SISTEMA: Record<LicaoDoSistema, MetaDoSistema[]> = {
  opcoes: OPCOES,
  leitura: LEITURA,
  erros: ERROS,
  estrutura: ESTRUTURA,
  vazamentos: VAZAMENTOS,
};

/** Os cenários que a conferência de uma lição roda: os das tarefas dela. */
export function cenariosDaLicao(licao: LicaoDoSistema): CenarioDoSistema[] {
  const ids = new Set(METAS_DO_SISTEMA[licao].flatMap(m => m.cenarios));
  return [...ids].map(id => CENARIOS_DO_SISTEMA[id]);
}

/** Roda a conferência de uma lição: cada cenário, com os dados todos na pasta. */
export function conferirSistema(licao: LicaoDoSistema, arquivos: Record<string, string>, rodar: RodarSistema): Record<string, ExecucaoDoSistema> {
  const programa = fontesDoPrograma(arquivos);
  const r: Record<string, ExecucaoDoSistema> = {};
  for (const c of cenariosDaLicao(licao)) r[c.id] = rodar(programa, c, DADOS_DO_SISTEMA);
  return r;
}
