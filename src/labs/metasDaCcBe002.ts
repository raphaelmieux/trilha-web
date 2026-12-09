import { executarProgramaCsharp, type PastaCs, type ResultadoDoCsharp } from './csharpSimulado';
import { iniciarAspNet, CONFIGURACAO_DO_MODELO } from './aspnetSimulado';
import { rodarTestes, type ResultadoDosTestes } from './xunitSimulado';
import { USINGS_DO_MODELO_DE_TESTES } from './modeloDeTestes';
import { compilarProjeto, fontesDoDotnet, type ExecucaoDoDotnet, type ModoDoDotnet } from './terminalDoDotnet';
import { ehResposta, type PedidoDoCliente, type Resposta } from './clienteHttp';
import type { PedidoHttp } from './servidorSimulado';
import type { Bancos, MotorSqlJs } from './sqliteNoNode';
import type { InfoDeTipo } from './csharpAnalisador';
import { semAnul } from './csharpTipos';
import {
  MODELO_COMPILAR, MODELO_MEMBRO, PROGRAMA_DOS_MEMBROS, PROGRAMA_DAS_ATIVIDADES, MODELO_ATIVIDADES,
  MODELO_CAIXA, MODELO_PROGRAMA_DO_CAIXA, MODELO_API, MODELO_INJECAO, MODELO_BANCO, PROGRAMA_DO_SERVIDOR_DE_TESTES,
  MODELO_TAXA, MODELO_TESTES,
} from './modelosDaCcBe002';

/**
 * As oito lições de fazer da CC-BE002 — C# —, e o que cada uma cobra.
 *
 * ── Uma linguagem compilada, e por isso três tipos de tela ───────────────
 * As quatro primeiras são programas de console (`dotnet run`), as três do
 * meio são uma API (`dotnet run` deixa o servidor de pé e o cliente de testes
 * pede a ele), e a última é a pasta com dois projetos do `dotnet test`. A
 * lição diz em qual modo abre; o terminal é o mesmo.
 *
 * ── O que se confere ─────────────────────────────────────────────────────
 * Compilar e rodar custa milissegundos no simulador, então as tarefas
 * conferem o código de agora a cada mudança, sem botão de conferir: compilam,
 * rodam com entradas que a pessoa não escolheu, e sobem o servidor escondido
 * para mandar pedidos a ele. A **variante** troca o programa que usa a classe
 * da pessoa por outro, com outros nomes e outros números: quem escreveu
 * "Ana, 12 anos" no `Apresentar` acerta a lição e erra a variante.
 *
 * E há o **gesto**: o que a pessoa fez no terminal e no cliente. Ver o
 * compilador recusar só acontece rodando o programa quebrado; o servidor que
 * guarda os dados só se mostra a quem parou e subiu de novo. O gesto vem
 * marcado com as fontes de então, e vale só para as fontes de agora.
 */

export type LicaoDaCcBe002 = 'compilar' | 'classes' | 'heranca' | 'excecoes' | 'api' | 'injecao' | 'banco' | 'testes';

export interface ContextoDoDotnet {
  arquivos: PastaCs;
  /** O que o terminal rodou, do mais antigo ao mais novo. */
  execucoes: ExecucaoDoDotnet[];
  /** O que o cliente de testes mandou, com a subida do servidor que respondeu. */
  cliente: PedidoDoCliente[];
  /** O SQLite carregado: sem ele, o laboratório do banco não tem como conferir. */
  sqlite?: MotorSqlJs;
}

export interface MetaDoDotnet {
  id: string;
  titulo: string;
  passos: string[];
  feita: (ctx: ContextoDoDotnet) => boolean;
  /** O que falta, dito sem dar a resposta: aparece quando a tarefa ainda não está feita. */
  motivo?: (ctx: ContextoDoDotnet) => string | undefined;
}

export interface DefinicaoDaLicao {
  modo: ModoDoDotnet;
  arquivos: PastaCs;
  editaveis: string[];
  abre: string;
  /** O que o `Console.ReadLine()` lê, uma linha por vez — a caixa de entrada em cima do terminal. */
  entrada?: string;
  metas: MetaDoDotnet[];
}

/* ────────────────────────────────────────────────────────────────────────
   O que se confere, guardado pelas fontes
   ──────────────────────────────────────────────────────────────────────── */

const memoria = new Map<string, unknown>();
function lembrar<T>(chave: string, f: () => T): T {
  if (memoria.has(chave)) return memoria.get(chave) as T;
  const v = f();
  if (memoria.size > 400) memoria.clear();
  memoria.set(chave, v);
  return v;
}

/** Os erros e avisos do projeto de agora. */
export function compilacao(arquivos: PastaCs, modo: ModoDoDotnet): { erros: number; avisos: number; tipos: Map<string, InfoDeTipo> | null } {
  return lembrar(`c|${modo}|${fontesDoDotnet(arquivos)}`, () => {
    if (modo === 'testes') {
      const r = rodarTestes(arquivos);
      return { erros: r.erros.length, avisos: r.avisos.length, tipos: null };
    }
    const l = compilarProjeto(arquivos, modo);
    return { erros: l.problemas.length, avisos: l.avisos.length, tipos: l.analise?.tipos ?? null };
  });
}

/** O tipo que a pessoa declarou, pelo nome, e só se o projeto compila. */
function tipoDeclarado(arquivos: PastaCs, modo: ModoDoDotnet, nome: string): InfoDeTipo | undefined {
  const c = compilacao(arquivos, modo);
  const t = c.tipos?.get(nome);
  return t && !t.biblioteca ? t : undefined;
}

/** O programa de console rodado com uma entrada. */
export function rodar(arquivos: PastaCs, entrada: string[]): ResultadoDoCsharp {
  return lembrar(`r|${entrada.join('\n')}|${fontesDoDotnet(arquivos)}`, () => executarProgramaCsharp(arquivos, entrada));
}

const saidaDe = (arquivos: PastaCs, entrada: string[] = []) => {
  const r = rodar(arquivos, entrada);
  return r.problemas.length || r.caiu ? null : r.saida;
};

/** `GET /membros/2`, `POST /membros {"nome":"Caio"}`: o pedido do roteiro, com os cabeçalhos do cliente de testes. */
export function pedidoDe(linha: string, porta = 5000): PedidoHttp {
  const [metodo, caminho, ...resto] = linha.split(' ');
  const corpo = resto.join(' ');
  const cab: [string, string][] = [['host', `localhost:${porta}`], ['user-agent', 'cliente-de-testes/1.0'], ['accept', '*/*']];
  if (corpo) cab.push(['content-type', 'application/json'], ['content-length', String(new TextEncoder().encode(corpo).length)]);
  return { metodo, caminho, porta, cabecalhos: cab, corpo };
}

export const REINICIAR = 'REINICIAR';

/**
 * O servidor de agora, subido escondido, com os pedidos do roteiro; o
 * `REINICIAR` é o Ctrl+C e o `dotnet run` de novo, com o mesmo disco.
 */
export function servir(arquivos: PastaCs, roteiro: string[], sqlite?: MotorSqlJs): (Resposta | null)[] {
  return lembrar(`s|${roteiro.join('\n')}|${sqlite ? 1 : 0}|${fontesDoDotnet(arquivos)}`, () => {
    const bancos: Bancos = {};
    const subir = () => iniciarAspNet({ ...CONFIGURACAO_DO_MODELO, ...arquivos }, { sqlite, bancos, passos: 400_000 });
    let p = subir();
    const r: (Resposta | null)[] = [];
    for (const l of roteiro) {
      if (l === REINICIAR) { p.parar(); p = subir(); continue; }
      r.push(p.estado().vivo ? p.pedir(pedidoDe(l)) : null);
    }
    p.parar();
    return r;
  });
}

const statusDe = (r: Resposta | null | undefined) => (r && ehResposta(r) ? r.status : null);
function jsonDe(r: Resposta | null | undefined): unknown {
  if (!r || !ehResposta(r)) return undefined;
  try { return JSON.parse(r.corpo); } catch { return undefined; }
}
const lista = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => !!x && typeof x === 'object') : []);
const nomes = (v: unknown) => lista(v).map(x => x.nome);

/** Os testes de agora, rodados. */
export function testes(arquivos: PastaCs): ResultadoDosTestes {
  return lembrar(`t|${fontesDoDotnet(arquivos)}`, () => rodarTestes(arquivos));
}

const agora = (ctx: ContextoDoDotnet) => fontesDoDotnet(ctx.arquivos);
/** O terminal rodou este comando com as fontes de agora, e o que aconteceu passa em `ok`. */
const rodouAgora = (ctx: ContextoDoDotnet, comando: ExecucaoDoDotnet['comando'], ok: (e: ExecucaoDoDotnet) => boolean) =>
  ctx.execucoes.some(e => e.comando === comando && e.fontes === agora(ctx) && ok(e));

/* ────────────────────────────────────────────────────────────────────────
   1. Compilar: o que o compilador recusa antes de rodar
   ──────────────────────────────────────────────────────────────────────── */

const proximaIdade = (arquivos: PastaCs, nome: string, idade: number) =>
  (saidaDe(arquivos, [nome, String(idade)]) ?? '').includes(`${nome} vai fazer ${idade + 1} anos.`);

const METAS_COMPILAR: MetaDoDotnet[] = [
  {
    id: 'viu-recusar',
    titulo: 'Ver o compilador recusar o programa',
    passos: [
      'No terminal, digite dotnet run e aperte Enter (ou clique no botão dotnet run).',
      'Leia as linhas que começam com o caminho do Program.cs: elas dizem a linha, a coluna e o erro.',
      'Repare que nenhuma linha do programa rodou — nem a que pergunta o nome, que vem antes do erro.',
    ],
    feita: ctx => ctx.execucoes.some(e => (e.comando === 'run' || e.comando === 'build') && !e.compilou),
  },
  {
    id: 'compila',
    titulo: 'Fazer o programa compilar',
    passos: [
      'O erro CS0029 diz que um texto não vira um número sozinho: Console.ReadLine() devolve texto.',
      'Para ler um número, converta o texto: int.Parse(...) recebe o texto e devolve o int.',
      'Na conta da próxima idade, some um número, e não um texto entre aspas.',
      'Rode dotnet build: quando ele disser "Compilação com êxito", esta tarefa fecha.',
    ],
    feita: ctx => compilacao(ctx.arquivos, 'console').erros === 0,
    motivo: ctx => {
      const n = compilacao(ctx.arquivos, 'console').erros;
      return n ? `O compilador ainda acha ${n === 1 ? '1 erro' : `${n} erros`}.` : undefined;
    },
  },
  {
    id: 'sem-avisos',
    titulo: 'Tirar o aviso de valor nulo',
    passos: [
      'O aviso CS8600 diz que Console.ReadLine() pode devolver null — quando a entrada acaba.',
      'Ele não impede de rodar, mas avisa um erro que pode acontecer: o programa que confia num texto que é null cai.',
      'Diga o que fazer se vier null: Console.ReadLine() ?? "" usa um texto vazio no lugar.',
      'Faça o mesmo onde a idade é lida, e rode dotnet build: 0 Aviso(s).',
    ],
    feita: ctx => { const c = compilacao(ctx.arquivos, 'console'); return c.erros === 0 && c.avisos === 0; },
    motivo: ctx => {
      const c = compilacao(ctx.arquivos, 'console');
      return c.erros === 0 && c.avisos ? `O compilador ainda avisa ${c.avisos === 1 ? '1 coisa' : `${c.avisos} coisas`}.` : undefined;
    },
  },
  {
    id: 'proxima-idade',
    titulo: 'Dizer a idade certa do próximo aniversário',
    passos: [
      'Escreva na caixa Entrada um nome e uma idade, um por linha.',
      'Rode dotnet run e confira a última linha: "Ana vai fazer 13 anos." para quem tem 12.',
      'A conta é a idade lida mais um. Ela precisa valer para qualquer nome e qualquer idade.',
    ],
    feita: ctx => proximaIdade(ctx.arquivos, 'Beto', 9) && proximaIdade(ctx.arquivos, 'Lia', 14),
    motivo: ctx => (compilacao(ctx.arquivos, 'console').erros ? 'Primeiro o programa precisa compilar.' : undefined),
  },
  {
    id: 'rodou',
    titulo: 'Rodar o programa consertado',
    passos: ['Com o programa compilando, rode dotnet run no terminal e veja ele perguntar e responder.'],
    feita: ctx => rodouAgora(ctx, 'run', e => e.compilou && !e.caiu && /vai fazer/.test(e.saida ?? '')),
  },
];

/* ────────────────────────────────────────────────────────────────────────
   2. Classes: o molde de cada membro
   ──────────────────────────────────────────────────────────────────────── */

export const OUTRO_PROGRAMA_DOS_MEMBROS = `var caio = new Membro("Caio", 10, "Tucano");
Console.WriteLine(caio.Apresentar());
caio.FazerAniversario();
caio.FazerAniversario();
Console.WriteLine(caio.Apresentar());
`;

const propriedade = (t: InfoDeTipo | undefined, nome: string, tipo: string) => {
  const m = t?.membros.get(nome);
  const s = m ? semAnul(m.tipo) : null;
  return !!m && !m.campo && m.acesso === 'public' && m.temGet && s?.k === 'nom' && s.nome === tipo;
};

const METAS_CLASSES: MetaDoDotnet[] = [
  {
    id: 'propriedades',
    titulo: 'Dar ao Membro um nome, uma idade e uma unidade',
    passos: [
      'Abra o Membro.cs. Dentro da classe, uma propriedade é escrita assim: public string Nome { get; set; }',
      'O Nome e a Unidade são texto (string); a Idade é um número inteiro (int).',
      'As três precisam ser public, senão o Program.cs não as enxerga.',
    ],
    feita: ctx => {
      const t = tipoDeclarado(ctx.arquivos, 'console', 'Membro');
      return propriedade(t, 'Nome', 'string') && propriedade(t, 'Idade', 'int') && propriedade(t, 'Unidade', 'string');
    },
    motivo: ctx => (compilacao(ctx.arquivos, 'console').erros ? 'O projeto ainda não compila: leia o primeiro erro no terminal.' : undefined),
  },
  {
    id: 'construtor',
    titulo: 'Escrever o construtor que recebe os três',
    passos: [
      'O construtor tem o nome da classe e nenhum tipo de retorno: public Membro(string nome, int idade, string unidade)',
      'Dentro dele, guarde cada parâmetro na propriedade: Nome = nome;',
      'O Program.cs cria os membros com new Membro("Ana", 12, "Águia"): a ordem dos parâmetros tem de ser essa.',
    ],
    feita: ctx => {
      const t = tipoDeclarado(ctx.arquivos, 'console', 'Membro');
      return !!t?.construtores.some(c => c.params.length === 3 && c.acesso === 'public');
    },
  },
  {
    id: 'apresentar',
    titulo: 'Apresentar cada membro com os dados dele',
    passos: [
      'Escreva um método public string Apresentar() que devolve o texto com return.',
      'O texto é "Ana, 12 anos, unidade Águia" — monte-o com $"{Nome}, {Idade} anos, unidade {Unidade}".',
      'Use as propriedades, e não nomes escritos à mão: o mesmo método serve para todos os membros.',
    ],
    feita: ctx => {
      const a = saidaDe(ctx.arquivos);
      const b = saidaDe({ ...ctx.arquivos, 'Program.cs': OUTRO_PROGRAMA_DOS_MEMBROS });
      return !!a && a.includes('Ana, 12 anos, unidade Águia') && a.includes('Beto, 13 anos, unidade Falcão')
        && !!b && b.includes('Caio, 10 anos, unidade Tucano');
    },
  },
  {
    id: 'aniversario',
    titulo: 'Fazer aniversário somar um ano',
    passos: [
      'Escreva um método public void FazerAniversario() que soma um à Idade: Idade++;',
      'Rode o programa: depois do aniversário, a Ana tem 13 anos.',
    ],
    feita: ctx => {
      const a = saidaDe(ctx.arquivos);
      const b = saidaDe({ ...ctx.arquivos, 'Program.cs': OUTRO_PROGRAMA_DOS_MEMBROS });
      return !!a && a.includes('Ana agora tem 13 anos.') && !!b && b.includes('Caio, 12 anos, unidade Tucano');
    },
  },
  {
    id: 'idade-guardada',
    titulo: 'Deixar só o próprio membro mudar a idade',
    passos: [
      'Hoje qualquer parte do programa pode escrever ana.Idade = 99. A idade só deveria mudar fazendo aniversário.',
      'Troque o set da Idade por private set: de fora se lê, e só a classe escreve.',
      'O FazerAniversario continua funcionando, porque ele está dentro da classe.',
    ],
    feita: ctx => {
      const m = tipoDeclarado(ctx.arquivos, 'console', 'Membro')?.membros.get('Idade');
      return !!m && m.temGet && (!m.temSet || m.acessoDoSet === 'private') && !m.init;
    },
  },
];

/* ────────────────────────────────────────────────────────────────────────
   3. Interface e herança
   ──────────────────────────────────────────────────────────────────────── */

export const OUTRO_PROGRAMA_DAS_ATIVIDADES = `List<IAtividade> atividades =
[
    new Acampamento("Campori", 4),
    new Caminhada("Subida da serra", 12),
];
foreach (var a in atividades) Console.WriteLine($"{a.Nome}: {a.Pontos()} pontos");
`;

const herdaDe = (t: InfoDeTipo | undefined, mae: string) => {
  const m = t?.mae ? semAnul(t.mae) : null;
  return m?.k === 'nom' && m.nome === mae;
};
const implementa = (t: InfoDeTipo | undefined, nome: string) => !!t?.interfaces.some(i => i.k === 'nom' && i.nome === nome);

const METAS_HERANCA: MetaDoDotnet[] = [
  {
    id: 'interface',
    titulo: 'Escrever a interface IAtividade',
    passos: [
      'Uma interface diz o que uma coisa sabe fazer, sem dizer como: interface IAtividade { ... }',
      'Ela tem uma propriedade string Nome { get; } e um método int Pontos(); — sem corpo, só a assinatura.',
    ],
    feita: ctx => {
      const t = tipoDeclarado(ctx.arquivos, 'console', 'IAtividade');
      const p = t?.metodos.get('Pontos')?.[0];
      const r = p ? semAnul(p.ret) : null;
      return t?.tipo === 'interface' && propriedade(t, 'Nome', 'string') && r?.k === 'nom' && r.nome === 'int';
    },
    motivo: ctx => (compilacao(ctx.arquivos, 'console').erros ? 'O projeto ainda não compila: leia o primeiro erro no terminal.' : undefined),
  },
  {
    id: 'base',
    titulo: 'Escrever a classe Atividade, que as outras herdam',
    passos: [
      'A classe abstrata guarda o que toda atividade tem: abstract class Atividade : IAtividade',
      'Ela tem a propriedade Nome e um construtor que a recebe.',
      'O Pontos() fica abstrato nela — public abstract int Pontos(); —, porque cada atividade conta de um jeito.',
    ],
    feita: ctx => {
      const t = tipoDeclarado(ctx.arquivos, 'console', 'Atividade');
      return !!t && t.abstrato && implementa(t, 'IAtividade') && propriedade(t, 'Nome', 'string');
    },
  },
  {
    id: 'herdam',
    titulo: 'Fazer a Caminhada e o Acampamento herdarem da Atividade',
    passos: [
      'class Caminhada : Atividade — os dois pontos dizem de quem ela herda.',
      'O construtor dela recebe o nome e os quilômetros, e passa o nome adiante: : base(nome)',
      'Cada uma escreve o seu Pontos() com public override int Pontos().',
    ],
    feita: ctx => herdaDe(tipoDeclarado(ctx.arquivos, 'console', 'Caminhada'), 'Atividade')
      && herdaDe(tipoDeclarado(ctx.arquivos, 'console', 'Acampamento'), 'Atividade'),
  },
  {
    id: 'pontos',
    titulo: 'Contar os pontos de cada atividade',
    passos: [
      'A caminhada vale 10 pontos por quilômetro; o acampamento, 50 por noite.',
      'Rode o programa: a Trilha do Morro, de 8 km, vale 80 pontos, e o total do mês é 210.',
    ],
    feita: ctx => {
      const a = saidaDe(ctx.arquivos);
      const b = saidaDe({ ...ctx.arquivos, 'Program.cs': OUTRO_PROGRAMA_DAS_ATIVIDADES });
      return !!a && a.includes('Trilha do Morro: 80 pontos') && a.includes('Acampamento de inverno: 100 pontos') && a.includes('Total: 210 pontos')
        && !!b && b.includes('Campori: 200 pontos') && b.includes('Subida da serra: 120 pontos');
    },
  },
];

/* ────────────────────────────────────────────────────────────────────────
   4. Exceções
   ──────────────────────────────────────────────────────────────────────── */

export const SONDA_DO_CAIXA = `var c = new Caixa();
c.Depositar(10);
try
{
    c.Sacar(25);
    Console.WriteLine("passou");
}
catch (SaldoInsuficienteException)
{
    Console.WriteLine($"recusou {c.Saldo}");
}
`;

const ehExcecao = (t: InfoDeTipo | undefined, tipos: Map<string, InfoDeTipo> | null): boolean => {
  let atual = t;
  for (let i = 0; atual && i < 10; i++) {
    const m = atual.mae ? semAnul(atual.mae) : null;
    if (m?.k !== 'nom') return false;
    if (m.nome === 'Exception') return true;
    atual = tipos?.get(m.nome);
  }
  return false;
};

const METAS_EXCECOES: MetaDoDotnet[] = [
  {
    id: 'viu-cair',
    titulo: 'Ver o programa cair com uma exceção',
    passos: [
      'Escreva na caixa Entrada uma palavra no lugar do número — por exemplo, cem.',
      'Rode dotnet run: o programa compila, começa, e cai no meio com "Unhandled exception".',
      'Leia a primeira linha: o tipo da exceção, a mensagem, e mais embaixo a linha do Program.cs em que ela aconteceu.',
    ],
    feita: ctx => ctx.execucoes.some(e => e.comando === 'run' && e.caiu),
  },
  {
    id: 'texto-nao-derruba',
    titulo: 'Não cair quando digitam um texto',
    passos: [
      'Envolva a leitura do valor num try { ... } catch (FormatException) { ... }.',
      'No catch, escreva uma mensagem para o tesoureiro — por exemplo, que é preciso digitar um número.',
      'Outro caminho: decimal.TryParse devolve false em vez de lançar a exceção.',
    ],
    feita: ctx => { const r = rodar(ctx.arquivos, ['cem']); return !r.problemas.length && !r.caiu && r.saida.trim().length > 'Quanto sacar?'.length; },
  },
  {
    id: 'excecao-propria',
    titulo: 'Criar a SaldoInsuficienteException',
    passos: [
      'Uma exceção própria é uma classe que herda de Exception: class SaldoInsuficienteException : Exception',
      'Dê a ela um construtor que recebe a mensagem e a passa adiante: : base(mensagem)',
    ],
    feita: ctx => {
      const c = compilacao(ctx.arquivos, 'console');
      return ehExcecao(tipoDeclarado(ctx.arquivos, 'console', 'SaldoInsuficienteException'), c.tipos);
    },
    motivo: ctx => (compilacao(ctx.arquivos, 'console').erros ? 'O projeto ainda não compila: leia o primeiro erro no terminal.' : undefined),
  },
  {
    id: 'sacar-recusa',
    titulo: 'Fazer o caixa recusar o saque maior que o saldo',
    passos: [
      'No Sacar, antes de tirar o dinheiro, confira: if (valor > Saldo)',
      'Se for maior, lance a exceção: throw new SaldoInsuficienteException("...");',
      'O throw interrompe o método: a linha que tira o dinheiro não chega a rodar, e o saldo fica como estava.',
    ],
    feita: ctx => (saidaDe({ ...ctx.arquivos, 'Program.cs': SONDA_DO_CAIXA }) ?? '').includes('recusou 10'),
  },
  {
    id: 'trata-saldo',
    titulo: 'Avisar o tesoureiro sem cair',
    passos: [
      'No Program.cs, envolva o caixa.Sacar(valor) num try, e pegue a SaldoInsuficienteException no catch.',
      'No catch, escreva a mensagem da exceção: Console.WriteLine(e.Message);',
      'Rode com 500 na entrada: o programa avisa e termina, e o saldo continua R$ 100,00.',
    ],
    feita: ctx => {
      const r = rodar(ctx.arquivos, ['500']);
      const ok = rodar(ctx.arquivos, ['30']);
      return !r.problemas.length && !r.caiu && !ok.caiu && ok.saida.includes('R$ 70,00')
        && (saidaDe({ ...ctx.arquivos, 'Program.cs': SONDA_DO_CAIXA }) ?? '').includes('recusou 10');
    },
  },
];

/* ────────────────────────────────────────────────────────────────────────
   5, 6 e 7. A API dos membros: na memória, por injeção, e no banco
   ──────────────────────────────────────────────────────────────────────── */

export const ROTEIRO_DA_API = [
  'GET /membros/2', 'GET /membros/9',
  'POST /membros {"nome":"Caio","unidade":"Tucano"}', 'GET /membros',
  'PUT /membros/1 {"nome":"Ana Clara","unidade":"Águia"}', 'GET /membros/1', 'PUT /membros/9 {"nome":"X","unidade":"Y"}',
  'DELETE /membros/2', 'GET /membros/2', 'DELETE /membros/9',
  'POST /membros {"nome":"","unidade":"Tucano"}',
];

interface LeituraDaApi {
  subiu: boolean;
  um: boolean; nenhum: boolean;
  criou: boolean; listaComNovo: boolean;
  mudou: boolean; mudarInexistente: boolean;
  apagou: boolean; apagarInexistente: boolean;
  recusaVazio: boolean;
}

function lerApi(arquivos: PastaCs, sqlite?: MotorSqlJs): LeituraDaApi {
  const r = servir(arquivos, ROTEIRO_DA_API, sqlite);
  const um = jsonDe(r[0]) as Record<string, unknown> | undefined;
  const criado = jsonDe(r[2]) as Record<string, unknown> | undefined;
  const loc = r[2] && ehResposta(r[2]) ? r[2].cabecalhos.find(([k]) => k.toLowerCase() === 'location')?.[1] : undefined;
  const depois = jsonDe(r[5]) as Record<string, unknown> | undefined;
  return {
    subiu: r.length > 0 && r[0] !== null,
    um: statusDe(r[0]) === 200 && um?.id === 2 && um?.nome === 'Beto',
    nenhum: statusDe(r[1]) === 404,
    criou: statusDe(r[2]) === 201 && criado?.nome === 'Caio' && typeof criado?.id === 'number' && !!loc && loc.endsWith(`/membros/${String(criado?.id)}`),
    listaComNovo: nomes(jsonDe(r[3])).includes('Caio'),
    mudou: [200, 204].includes(statusDe(r[4]) ?? 0) && depois?.nome === 'Ana Clara',
    mudarInexistente: statusDe(r[6]) === 404,
    apagou: statusDe(r[7]) === 204 && statusDe(r[8]) === 404,
    apagarInexistente: statusDe(r[9]) === 404,
    recusaVazio: statusDe(r[10]) === 400,
  };
}

const servidorCompila = (ctx: ContextoDoDotnet) => compilacao(ctx.arquivos, 'servidor').erros === 0;
const motivoDoServidor = (ctx: ContextoDoDotnet) =>
  (!servidorCompila(ctx) ? 'O projeto ainda não compila: rode dotnet build e leia o primeiro erro.'
    : !lerApi(ctx.arquivos, ctx.sqlite).subiu ? 'O servidor não chega a ficar de pé: rode dotnet run e leia o terminal.' : undefined);

/** O cliente mandou este pedido a um servidor com as fontes de agora, e a resposta passa em `ok`. */
const mandou = (ctx: ContextoDoDotnet, metodo: string, ok: (status: number) => boolean) =>
  ctx.cliente.some(c => c.fontes === agora(ctx) && c.pedido.metodo === metodo && ehResposta(c.resposta) && ok(c.resposta.status));

const metasDaApi = (prefixo: string): MetaDoDotnet[] => [
  {
    id: `${prefixo}um`,
    titulo: 'Buscar um membro pelo id',
    passos: [
      'Escreva a rota app.MapGet("/membros/{id:int}", (int id) => ...). O {id:int} vira o parâmetro int id.',
      'Procure na lista o membro com aquele id: membros.FirstOrDefault(m => m.Id == id).',
      'Achou: Results.Ok(membro). Não achou: Results.NotFound(), que é o 404.',
    ],
    feita: ctx => { const a = lerApi(ctx.arquivos, ctx.sqlite); return a.um && a.nenhum; },
    motivo: motivoDoServidor,
  },
  {
    id: `${prefixo}criar`,
    titulo: 'Cadastrar um membro novo',
    passos: [
      'Escreva app.MapPost("/membros", (Membro novo) => ...): o corpo do pedido vira o parâmetro novo.',
      'Dê ao novo o próximo id — um a mais que o maior da lista — e acrescente-o à lista.',
      'Responda com Results.Created($"/membros/{criado.Id}", criado): é o 201, com o endereço do criado.',
    ],
    feita: ctx => { const a = lerApi(ctx.arquivos, ctx.sqlite); return a.criou && a.listaComNovo; },
    motivo: motivoDoServidor,
  },
  {
    id: `${prefixo}mudar`,
    titulo: 'Mudar os dados de um membro',
    passos: [
      'Escreva app.MapPut("/membros/{id:int}", (int id, Membro dados) => ...).',
      'Ache o membro pelo id; se não existir, Results.NotFound().',
      'Troque o que mudou e responda Results.NoContent() — o 204, que diz "feito, e não tenho nada a mostrar".',
    ],
    feita: ctx => { const a = lerApi(ctx.arquivos, ctx.sqlite); return a.mudou && a.mudarInexistente; },
    motivo: motivoDoServidor,
  },
  {
    id: `${prefixo}apagar`,
    titulo: 'Apagar um membro',
    passos: [
      'Escreva app.MapDelete("/membros/{id:int}", (int id) => ...).',
      'Se o membro não existe, Results.NotFound(); se existe, tire-o e responda Results.NoContent().',
      'Confira no cliente: depois do DELETE, o GET do mesmo id responde 404.',
    ],
    feita: ctx => { const a = lerApi(ctx.arquivos, ctx.sqlite); return a.apagou && a.apagarInexistente; },
    motivo: motivoDoServidor,
  },
  {
    id: `${prefixo}nome`,
    titulo: 'Recusar o cadastro sem nome',
    passos: [
      'No começo do MapPost, confira o nome: string.IsNullOrWhiteSpace(novo.Nome).',
      'Sem nome, responda Results.BadRequest(...) — o 400 —, antes de acrescentar qualquer coisa.',
    ],
    feita: ctx => lerApi(ctx.arquivos, ctx.sqlite).recusaVazio,
    motivo: motivoDoServidor,
  },
];

const METAS_API: MetaDoDotnet[] = [
  ...metasDaApi(''),
  {
    id: 'cliente',
    titulo: 'Testar as quatro operações pelo cliente',
    passos: [
      'Rode dotnet run: o terminal fica com o servidor de pé.',
      'No cliente de testes, mande um POST, um PUT e um DELETE para http://localhost:5000/membros, cada um com o que ele pede.',
      'As respostas aparecem embaixo, com o código de cada uma: 201, 204 e 204.',
    ],
    feita: ctx => mandou(ctx, 'POST', s => s === 201) && mandou(ctx, 'PUT', s => s === 204 || s === 200) && mandou(ctx, 'DELETE', s => s === 204),
  },
];

/** O membro criado num pedido continua lá no pedido seguinte. */
export const ROTEIRO_DE_GUARDAR = ['POST /membros {"nome":"Dora","unidade":"Águia"}', 'GET /membros'];
const guardaEntrePedidos = (arquivos: PastaCs, sqlite?: MotorSqlJs) => {
  const r = servir(arquivos, ROTEIRO_DE_GUARDAR, sqlite);
  return statusDe(r[0]) === 201 && nomes(jsonDe(r[1])).includes('Dora');
};

/** As rotas recebem o repositório por parâmetro, e a lista solta saiu do Program.cs. */
const usaRepositorio = (ctx: ContextoDoDotnet) => {
  const p = ctx.arquivos['Program.cs'] ?? '';
  return (p.match(/IRepositorioDeMembros\s+\w+\s*[,)]/g) ?? []).length >= 4 && !/var\s+membros\s*=\s*new\s+List/.test(p);
};

const METAS_INJECAO: MetaDoDotnet[] = [
  {
    id: 'interface',
    titulo: 'Escrever a interface do repositório',
    passos: [
      'Um repositório é quem guarda os membros. A interface diz o que ele sabe fazer: interface IRepositorioDeMembros',
      'Dê a ela os métodos que as rotas usam: listar todos, buscar por id, criar, mudar e apagar.',
    ],
    feita: ctx => {
      const t = tipoDeclarado(ctx.arquivos, 'servidor', 'IRepositorioDeMembros');
      return t?.tipo === 'interface' && [...t.metodos.values()].flat().length >= 4;
    },
    motivo: motivoDoServidor,
  },
  {
    id: 'implementa',
    titulo: 'Escrever a classe que guarda na memória',
    passos: [
      'class RepositorioNaMemoria : IRepositorioDeMembros — a lista de membros passa a morar dentro dela.',
      'Cada método da interface ganha corpo, com o que as rotas faziam com a lista.',
    ],
    feita: ctx => {
      const tipos = compilacao(ctx.arquivos, 'servidor').tipos;
      return !!tipos && [...tipos.values()].some(t => !t.biblioteca && t.tipo === 'class' && implementa(t, 'IRepositorioDeMembros'));
    },
  },
  {
    id: 'registrado',
    titulo: 'Registrar o repositório no contêiner',
    passos: [
      'Antes do builder.Build(), diga ao contêiner quem atende a interface: builder.Services.AddSingleton<IRepositorioDeMembros, RepositorioNaMemoria>();',
      'Singleton quer dizer um só objeto para o servidor inteiro — é o que faz os dados durarem entre um pedido e outro.',
    ],
    feita: ctx => /builder\s*\.\s*Services\s*\.\s*Add(Singleton|Scoped|Transient)\s*<\s*IRepositorioDeMembros\s*,\s*\w+\s*>/.test(ctx.arquivos['Program.cs'] ?? ''),
  },
  {
    id: 'rotas-recebem',
    titulo: 'Fazer as rotas receberem o repositório, sem quebrar nenhuma',
    passos: [
      'Cada rota pede o repositório como parâmetro: (IRepositorioDeMembros repo) => repo.Todos()',
      'O ASP.NET vê que o tipo está registrado e entrega o objeto: isso é a injeção de dependência.',
      'A lista solta no Program.cs sai: quem guarda os membros agora é o repositório.',
      'As cinco operações continuam respondendo como antes: buscar, cadastrar, mudar, apagar e recusar o sem nome.',
    ],
    feita: ctx => {
      if (!usaRepositorio(ctx)) return false;
      const a = lerApi(ctx.arquivos, ctx.sqlite);
      return a.um && a.nenhum && a.criou && a.mudou && a.mudarInexistente && a.apagou && a.apagarInexistente && a.recusaVazio;
    },
    motivo: ctx => (usaRepositorio(ctx) ? motivoDoServidor(ctx) ?? 'Alguma das operações deixou de responder como antes.' : undefined),
  },
  {
    id: 'guarda',
    titulo: 'Guardar o membro de um pedido para o seguinte',
    passos: [
      'Mande um POST e depois um GET da lista: o criado tem de aparecer.',
      'Se sumir, o repositório está registrado como Scoped ou Transient: um objeto novo a cada pedido, com uma lista nova.',
      'Registrado como Singleton, o objeto é um só enquanto o servidor estiver de pé.',
    ],
    feita: ctx => usaRepositorio(ctx) && guardaEntrePedidos(ctx.arquivos, ctx.sqlite),
    motivo: ctx => (usaRepositorio(ctx) ? motivoDoServidor(ctx) : 'Primeiro as rotas precisam receber o repositório.'),
  },
];

export const ROTEIRO_DE_PERSISTIR = ['POST /membros {"nome":"Eva","unidade":"Falcão"}', REINICIAR, 'GET /membros'];
const persiste = (arquivos: PastaCs, sqlite?: MotorSqlJs) => {
  const r = servir(arquivos, ROTEIRO_DE_PERSISTIR, sqlite);
  return statusDe(r[0]) === 201 && nomes(jsonDe(r[1])).includes('Eva');
};

/** O contexto está escrito, e as rotas o recebem no lugar da lista na memória. */
const usaBanco = (ctx: ContextoDoDotnet) => {
  const p = ctx.arquivos['Program.cs'] ?? '';
  return herdaDe(tipoDeclarado(ctx.arquivos, 'servidor', 'ClubeDb'), 'DbContext')
    && (p.match(/ClubeDb\s+\w+\s*[,)]/g) ?? []).length >= 2 && !/var\s+membros\s*=\s*new\s+List/.test(p);
};

const METAS_BANCO: MetaDoDotnet[] = [
  {
    id: 'contexto',
    titulo: 'Escrever o ClubeDb, o contexto do banco',
    passos: [
      'Crie a classe class ClubeDb : DbContext, com using Microsoft.EntityFrameworkCore; no topo.',
      'O construtor recebe as opções e passa adiante: public ClubeDb(DbContextOptions<ClubeDb> opcoes) : base(opcoes) { }',
      'A tabela é uma propriedade: public DbSet<Membro> Membros => Set<Membro>();',
    ],
    feita: ctx => {
      const t = tipoDeclarado(ctx.arquivos, 'servidor', 'ClubeDb');
      const m = t?.membros.get('Membros');
      const s = m ? semAnul(m.tipo) : null;
      return herdaDe(t, 'DbContext') && s?.k === 'nom' && s.nome === 'DbSet';
    },
    motivo: motivoDoServidor,
  },
  {
    id: 'registrado',
    titulo: 'Ligar o contexto ao SQLite',
    passos: [
      'Antes do builder.Build(): builder.Services.AddDbContext<ClubeDb>(o => o.UseSqlite("Data Source=clube.db"));',
      'O clube.db é um arquivo na pasta do projeto: é nele que os membros vão morar.',
    ],
    feita: ctx => /AddDbContext\s*<\s*ClubeDb\s*>\s*\([^)]*UseSqlite\s*\(\s*"Data Source=[^"]+"/.test(ctx.arquivos['Program.cs'] ?? ''),
  },
  {
    id: 'tabela',
    titulo: 'Criar a tabela quando o servidor sobe',
    passos: [
      'Sem a tabela, o primeiro GET responde 500 com "no such table: Membros".',
      'Depois do builder.Build(), abra um escopo e peça ao banco que se crie se não existir:',
      'using (var escopo = app.Services.CreateScope()) escopo.ServiceProvider.GetRequiredService<ClubeDb>().Database.EnsureCreated();',
    ],
    feita: ctx => ctx.sqlite !== undefined && usaBanco(ctx) && statusDe(servir(ctx.arquivos, ['GET /membros'], ctx.sqlite)[0]) === 200,
    motivo: ctx => (!ctx.sqlite ? 'O banco ainda está carregando.' : motivoDoServidor(ctx)),
  },
  {
    id: 'guarda',
    titulo: 'Gravar no banco com SaveChanges',
    passos: [
      'As rotas recebem o banco como parâmetro: (ClubeDb db) => db.Membros.ToList()',
      'No POST: db.Membros.Add(novo); e então db.SaveChanges(); — sem o SaveChanges, nada vai para o arquivo.',
      'Responda com o membro criado: o banco preencheu o Id dele.',
    ],
    feita: ctx => ctx.sqlite !== undefined && usaBanco(ctx) && guardaEntrePedidos(ctx.arquivos, ctx.sqlite),
    motivo: ctx => (!ctx.sqlite ? 'O banco ainda está carregando.' : motivoDoServidor(ctx)),
  },
  {
    id: 'sobrevive',
    titulo: 'Os membros sobrevivem a desligar o servidor',
    passos: [
      'Com o servidor de pé, cadastre um membro pelo cliente.',
      'Pare o servidor (Ctrl+C) e suba de novo com dotnet run.',
      'Peça a lista: o membro continua lá, porque estava no clube.db, e não na memória.',
    ],
    feita: ctx => ctx.sqlite !== undefined && usaBanco(ctx) && persiste(ctx.arquivos, ctx.sqlite),
    motivo: ctx => (!ctx.sqlite ? 'O banco ainda está carregando.' : motivoDoServidor(ctx)),
  },
  {
    id: 'viu-sobreviver',
    titulo: 'Ver com os próprios olhos o dado voltar',
    passos: [
      'Mande um POST pelo cliente, pare o servidor, suba de novo, e mande um GET da lista.',
      'O membro do POST aparece na resposta do GET, que veio de outra subida do servidor.',
    ],
    feita: ctx => ctx.cliente.some(c => c.fontes === agora(ctx) && c.pedido.metodo === 'POST' && ehResposta(c.resposta) && c.resposta.status === 201 && (() => {
      let nome: unknown;
      try { nome = (JSON.parse(c.resposta.corpo) as Record<string, unknown>).nome; } catch { return false; }
      return ctx.cliente.some(d => d.fontes === agora(ctx) && d.execucao !== null && c.execucao !== null && d.execucao > c.execucao
        && d.pedido.metodo === 'GET' && ehResposta(d.resposta) && d.resposta.status === 200 && nomes((() => { try { return JSON.parse(d.resposta.corpo); } catch { return null; } })()).includes(nome));
    })()),
  },
];

/* ────────────────────────────────────────────────────────────────────────
   8. Testes
   ──────────────────────────────────────────────────────────────────────── */

/** As calculadoras com um defeito plantado: testes que conferem alguma coisa reprovam pelo menos uma. */
const DEFEITOS_DA_TAXA: ((fonte: string) => string)[] = [
  /* Quem tem menos de 10 anos paga o mesmo que os outros. */
  f => f.replace(/idade\s*<\s*10\s*\?\s*40m?\s*:\s*80m?/, 'idade < 10 ? 80m : 80m'),
  /* O desconto de irmãos some. */
  f => f.replace(/\*\s*0\.9m/, '* 1m'),
];

const aprovados = (r: ResultadoDosTestes) => r.testes.filter(t => t.estado === 'aprovado').length;
const falhas = (r: ResultadoDosTestes) => r.testes.filter(t => t.estado === 'falhou').length;
const fonteDosTestes = (a: PastaCs) => Object.entries(a).filter(([k]) => k.startsWith('Clube.Testes/') && k.endsWith('.cs')).map(([, v]) => v).join('\n');

const METAS_TESTES: MetaDoDotnet[] = [
  {
    id: 'enxerga',
    titulo: 'Fazer o projeto de testes enxergar a calculadora',
    passos: [
      'Rode dotnet test no terminal e leia o erro CS0122: "CalculadoraDeTaxa é inacessível".',
      'Uma classe sem public é internal: ela só se vê dentro do próprio projeto, e os testes moram em outro.',
      'Abra Clube/CalculadoraDeTaxa.cs e escreva public na frente de class.',
    ],
    feita: ctx => testes(ctx.arquivos).compilou,
    motivo: ctx => { const r = testes(ctx.arquivos); return r.compilou ? undefined : `O dotnet test ainda acha ${r.erros.length === 1 ? '1 erro' : `${r.erros.length} erros`}.`; },
  },
  {
    id: 'tres',
    titulo: 'Escrever três testes que passam',
    passos: [
      'Cada teste é um método public void com [Fact] em cima, dentro de uma classe public.',
      'Arrume, aja e confira: crie a calculadora, chame um método, e compare com Assert.Equal(esperado, obtido).',
      'Rode dotnet test: no fim, "Aprovado!" com Aprovado: 3 ou mais e Com falha: 0.',
    ],
    feita: ctx => { const r = testes(ctx.arquivos); return r.compilou && aprovados(r) >= 3 && falhas(r) === 0; },
    motivo: ctx => {
      const r = testes(ctx.arquivos);
      if (!r.compilou) return undefined;
      return falhas(r) ? `${falhas(r) === 1 ? '1 teste falha' : `${falhas(r)} testes falham`}: leia a mensagem de cada um no terminal.` : `${aprovados(r)} de 3 passando.`;
    },
  },
  {
    id: 'teoria',
    titulo: 'Testar vários casos com um [Theory]',
    passos: [
      'Um [Theory] é um teste que recebe parâmetros: [Theory] e, embaixo, uma linha [InlineData(...)] por caso.',
      'Por exemplo, [InlineData(9, 40)] e [InlineData(12, 80)], num método que recebe int idade e decimal esperado.',
      'Cada [InlineData] aparece como um teste à parte no resumo.',
    ],
    feita: ctx => {
      const r = testes(ctx.arquivos);
      const porMetodo = new Map<string, number>();
      for (const t of r.testes) if (t.estado === 'aprovado' && t.nome.endsWith(')')) porMetodo.set(`${t.classe}.${t.metodo}`, (porMetodo.get(`${t.classe}.${t.metodo}`) ?? 0) + 1);
      return falhas(r) === 0 && [...porMetodo.values()].some(n => n >= 2);
    },
  },
  {
    id: 'excecao',
    titulo: 'Testar que a idade negativa é recusada',
    passos: [
      'A calculadora lança ArgumentOutOfRangeException para idade negativa.',
      'O teste confere isso com Assert.Throws<ArgumentOutOfRangeException>(() => calc.Taxa(-1));',
      'O teste passa quando a exceção acontece; se ela não acontecer, ele falha.',
    ],
    feita: ctx => {
      const r = testes(ctx.arquivos);
      return r.compilou && falhas(r) === 0 && /Assert\s*\.\s*Throws\s*<\s*(System\.)?ArgumentOutOfRangeException\s*>/.test(fonteDosTestes(ctx.arquivos));
    },
  },
  {
    id: 'pega-defeito',
    titulo: 'Fazer os testes pegarem um defeito',
    passos: [
      'Um teste só vale se ele falha quando o código está errado. Assert.True(true) passa sempre, e não confere nada.',
      'Aqui a calculadora é estragada de dois jeitos — a meia-entrada some, e o desconto de irmãos some —, escondido de você.',
      'Escreva testes que confiram a taxa de quem tem menos de 10 anos e o total com desconto: cada defeito tem de reprovar algum.',
    ],
    feita: ctx => {
      const r = testes(ctx.arquivos);
      if (!r.compilou || falhas(r) || aprovados(r) < 3) return false;
      const fonte = ctx.arquivos['Clube/CalculadoraDeTaxa.cs'] ?? '';
      return DEFEITOS_DA_TAXA.every(estragar => {
        const estragada = estragar(fonte);
        if (estragada === fonte) return false;
        const m = testes({ ...ctx.arquivos, 'Clube/CalculadoraDeTaxa.cs': estragada });
        return m.compilou && falhas(m) > 0;
      });
    },
  },
  {
    id: 'rodou',
    titulo: 'Rodar os testes no terminal',
    passos: ['Com tudo passando, rode dotnet test e leia o resumo: "Aprovado!".'],
    feita: ctx => rodouAgora(ctx, 'test', e => e.compilou && !!e.testes?.length && e.testes.every(t => t.estado !== 'falhou')),
  },
];

/* ────────────────────────────────────────────────────────────────────────
   O registro
   ──────────────────────────────────────────────────────────────────────── */

export const LICOES_DA_CC_BE002: Record<LicaoDaCcBe002, DefinicaoDaLicao> = {
  compilar: { modo: 'console', arquivos: { 'Program.cs': MODELO_COMPILAR }, editaveis: ['Program.cs'], abre: 'Program.cs', entrada: 'Ana\n12', metas: METAS_COMPILAR },
  classes: {
    modo: 'console', arquivos: { 'Program.cs': PROGRAMA_DOS_MEMBROS, 'Membro.cs': MODELO_MEMBRO }, editaveis: ['Membro.cs'], abre: 'Membro.cs', metas: METAS_CLASSES,
  },
  heranca: {
    modo: 'console', arquivos: { 'Program.cs': PROGRAMA_DAS_ATIVIDADES, 'Atividades.cs': MODELO_ATIVIDADES }, editaveis: ['Atividades.cs'], abre: 'Atividades.cs', metas: METAS_HERANCA,
  },
  excecoes: {
    modo: 'console', arquivos: { 'Program.cs': MODELO_PROGRAMA_DO_CAIXA, 'Caixa.cs': MODELO_CAIXA }, editaveis: ['Program.cs', 'Caixa.cs'], abre: 'Program.cs', entrada: '30', metas: METAS_EXCECOES,
  },
  api: { modo: 'servidor', arquivos: { 'Program.cs': MODELO_API }, editaveis: ['Program.cs'], abre: 'Program.cs', metas: METAS_API },
  injecao: { modo: 'servidor', arquivos: { 'Program.cs': MODELO_INJECAO }, editaveis: ['Program.cs'], abre: 'Program.cs', metas: METAS_INJECAO },
  banco: { modo: 'servidor', arquivos: { 'Program.cs': MODELO_BANCO }, editaveis: ['Program.cs'], abre: 'Program.cs', metas: METAS_BANCO },
  testes: {
    modo: 'testes',
    arquivos: {
      ...USINGS_DO_MODELO_DE_TESTES,
      ...Object.fromEntries(Object.entries(CONFIGURACAO_DO_MODELO).map(([k, v]) => [`Clube/${k}`, v])),
      'Clube/Program.cs': PROGRAMA_DO_SERVIDOR_DE_TESTES,
      'Clube/CalculadoraDeTaxa.cs': MODELO_TAXA,
      'Clube.Testes/CalculadoraDeTaxaTestes.cs': MODELO_TESTES,
    },
    editaveis: ['Clube/CalculadoraDeTaxa.cs', 'Clube.Testes/CalculadoraDeTaxaTestes.cs'],
    abre: 'Clube.Testes/CalculadoraDeTaxaTestes.cs',
    metas: METAS_TESTES,
  },
};

/**
 * O que as tarefas rodam, lição a lição: os programas com as entradas, e os
 * roteiros de pedidos. A trava do .NET de verdade roda o mesmo em cada
 * referência e confere que ele responde o que o simulador responde — senão
 * a lição aprovaria um programa que no computador do clube faz outra coisa.
 */
export const RODADAS_DE_CONSOLE: Partial<Record<LicaoDaCcBe002, { programa?: string; entrada: string[] }[]>> = {
  compilar: [{ entrada: ['Beto', '9'] }, { entrada: ['Lia', '14'] }],
  classes: [{ entrada: [] }, { programa: OUTRO_PROGRAMA_DOS_MEMBROS, entrada: [] }],
  heranca: [{ entrada: [] }, { programa: OUTRO_PROGRAMA_DAS_ATIVIDADES, entrada: [] }],
  excecoes: [{ entrada: ['cem'] }, { entrada: ['500'] }, { entrada: ['30'] }, { programa: SONDA_DO_CAIXA, entrada: [] }],
};
export const ROTEIROS_DE_SERVIDOR: Partial<Record<LicaoDaCcBe002, string[][]>> = {
  api: [ROTEIRO_DA_API],
  injecao: [ROTEIRO_DA_API, ROTEIRO_DE_GUARDAR],
  banco: [['GET /membros'], ROTEIRO_DE_GUARDAR, ROTEIRO_DE_PERSISTIR],
};

/** Para as travas: as metas de uma lição, por chave. */
export const metasDaCcBe002 = (l: LicaoDaCcBe002) => LICOES_DA_CC_BE002[l].metas;
