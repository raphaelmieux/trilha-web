import { compilarJava, executarJava, type Compilacao, type PastaJava, type ResultadoDoJava } from './javaSimulado';
import { projetoNovo, rodarMaven, textoDoTerminal, dependenciasDoPom } from './mavenSimulado';
import { fontesDoJava, type ExecucaoDoJava, type ModoDoJava } from './terminalDoJava';
import type { Classe } from './javaTipos';
import { nomeDoTipo } from './javaTipos';
import type { MotorSqlJs } from './sqliteNoNode';
import {
  MODELO_JVM, PROGRAMA_DO_CLUBE, MODELO_MEMBRO, MODELO_UNIDADE, MODELO_CLUBE, MODELO_ATIVIDADE,
  MODELO_CAIXA, MODELO_PROGRAMA_DO_CAIXA, MEMBRO_DA_HERANCA, PROGRAMA_DA_HERANCA, MODELO_DESBRAVADOR,
  MODELO_CONSELHEIRO, PROGRAMA_DOS_PONTOS, MODELO_PONTUAVEL, MODELO_ESPECIALIDADE, MODELO_ACAMPAMENTO,
  MODELO_SERVICO, MODELO_PROGRAMA_DA_INSCRICAO, MODELO_INSCRICAO, MODELO_EXCECAO_DA_INSCRICAO, pomDoClube,
  APP_DAS_UNIDADES, DEPENDENCIA_DO_SQLITE, APP_DO_CLUBE, MEMBRO_DO_APP, MODELO_DAO,
} from './modelosDaCcBe003';

/**
 * As oito lições de fazer da CC-BE003 — Java —, e o que cada uma cobra.
 *
 * ── Duas telas, um terminal ──────────────────────────────────────────────
 * As seis primeiras são programas de console, com o `javac` e o `java` de
 * um JDK; as duas últimas são um projeto Maven, com o `mvn` e o banco. A
 * lição diz em qual modo abre.
 *
 * ── O que se confere ─────────────────────────────────────────────────────
 * Compilar e rodar custa milissegundos no simulador, então as tarefas
 * conferem o código de agora a cada mudança: compilam, rodam com entradas que
 * a pessoa não escolheu e com um `Main` que ela não escreveu. A **variante**
 * troca o programa que usa as classes por outro, com outros nomes e outros
 * números: quem escreveu "Clube Pioneiros: 2 unidades" direto no `resumo()`
 * acerta a lição e erra a variante.
 *
 * E há o **gesto**: o que a pessoa fez no terminal. Ver o compilador recusar,
 * ver a JVM rodar o `.class` de antes, ver o driver faltar — isso só
 * acontece fazendo. O gesto vem marcado com as fontes de então, e o que pede
 * as fontes de agora vale só para elas.
 */

export type LicaoDaCcBe003 = 'jvm' | 'classes' | 'encapsulamento' | 'heranca' | 'interfaces' | 'excecoes' | 'maven' | 'app';

export interface ContextoDoJava {
  arquivos: PastaJava;
  /** O que o terminal rodou, do mais antigo ao mais novo. */
  execucoes: ExecucaoDoJava[];
  /** O SQLite carregado: sem ele, as lições do banco não têm como conferir. */
  sqlite?: MotorSqlJs;
}

export interface MetaDoJava {
  id: string;
  titulo: string;
  passos: string[];
  feita: (ctx: ContextoDoJava) => boolean;
  /** O que falta, dito sem dar a resposta. */
  motivo?: (ctx: ContextoDoJava) => string | undefined;
}

export interface DefinicaoDaLicaoJava {
  modo: ModoDoJava;
  arquivos: PastaJava;
  editaveis: string[];
  abre: string;
  /** O que o `Scanner` lê, uma linha por vez — a caixa de entrada em cima do terminal. */
  entrada?: string;
  metas: MetaDoJava[];
}

/* ────────────────────────────────────────────────────────────────────────
   O que se confere, guardado pelas fontes
   ──────────────────────────────────────────────────────────────────────── */

const memoria = new Map<string, unknown>();
function lembrar<T>(chave: string, f: () => T): T {
  if (memoria.has(chave)) return memoria.get(chave) as T;
  const v = f();
  if (memoria.size > 300) memoria.clear();
  memoria.set(chave, v);
  return v;
}

const soJava = (p: PastaJava) => Object.fromEntries(Object.entries(p).filter(([n]) => n.endsWith('.java')));

export function compilacao(arquivos: PastaJava): Compilacao {
  return lembrar(`c|${fontesDoJava(arquivos)}`, () => compilarJava(soJava(arquivos)));
}

/** A classe que a pessoa escreveu, pelo nome, e só se a pasta compila. */
function classe(arquivos: PastaJava, nome: string): Classe | undefined {
  const c = compilacao(arquivos);
  return c.ok ? c.analise?.doUsuario.find(x => x.nome === nome && !x.externa) : undefined;
}

/** O programa de console rodado com uma entrada. */
export function rodar(arquivos: PastaJava, entrada: string[] = [], principal = 'Main'): ResultadoDoJava {
  return lembrar(`r|${principal}|${entrada.join('\n')}|${fontesDoJava(arquivos)}`, () => executarJava(soJava(arquivos), { principal, entrada, limiteDePassos: 400_000 }));
}

const saidaDe = (arquivos: PastaJava, entrada: string[] = [], principal = 'Main') => {
  const r = rodar(arquivos, entrada, principal);
  return r.compilacao.ok && r.codigo === 0 && !r.limiteDePassos ? r.saida : null;
};

/** O projeto Maven rodado com `mvn -q compile exec:java`, uma vez por entrada, com o mesmo banco. */
export function rodarProjeto(arquivos: PastaJava, entradas: string[][], sqlite?: MotorSqlJs): { texto: string; codigo: number }[] {
  if (!sqlite) return entradas.map(() => ({ texto: '', codigo: 1 }));
  return lembrar(`m|${entradas.map(e => e.join('\n')).join('\u0001')}|${fontesDoJava(arquivos)}`, () => {
    let p = projetoNovo(arquivos);
    return entradas.map(e => {
      const r = rodarMaven(p, ['-q', 'compile', 'exec:java'], { sqlite, entrada: e, limiteDePassos: 400_000 });
      p = r.projeto;
      return { texto: textoDoTerminal(r.terminal), codigo: r.codigo };
    });
  });
}

const deAgora = (ctx: ContextoDoJava) => fontesDoJava(ctx.arquivos);

/** O comando rodou com as fontes de agora e deu o que se espera. */
function feitoAgora(ctx: ContextoDoJava, comando: ExecucaoDoJava['comando'], f: (e: ExecucaoDoJava) => boolean) {
  const agora = deAgora(ctx);
  return ctx.execucoes.some(e => e.comando === comando && e.fontes === agora && f(e));
}

const naoCompila = (ctx: ContextoDoJava) => (compilacao(ctx.arquivos).ok ? undefined : 'A pasta ainda não compila: rode javac Main.java e leia o primeiro erro.');

/** O texto do arquivo sem os comentários, para procurar o que se escreveu e não o que se explicou. */
const semComentarios = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

/* ────────────────────────────────────────────────────────────────────────
   1. Do .java à JVM
   ──────────────────────────────────────────────────────────────────────── */

const METAS_JVM: MetaDoJava[] = [
  {
    id: 'viu-recusar',
    titulo: 'Ver o javac recusar o programa',
    passos: [
      'No terminal, digite javac Main.java e aperte Enter (ou clique no botão javac).',
      'Leia a mensagem: ela diz o arquivo, a linha e o que falta, com um ^ embaixo do lugar.',
      'Digite ls: nenhum Main.class apareceu. Com erro, o javac não gera nada para a JVM rodar.',
    ],
    feita: ctx => ctx.execucoes.some(e => e.comando === 'javac' && !e.compilou),
  },
  {
    id: 'compilou',
    titulo: 'Compilar o Main.java',
    passos: [
      'O erro diz que falta um ; no fim de uma linha. Ponha o ponto e vírgula no lugar que o ^ aponta.',
      'Rode javac Main.java de novo. Quando ele não escrever nada, compilou: o silêncio é a resposta.',
      'Digite ls: agora existe o Main.class, o bytecode que a JVM vai rodar.',
    ],
    feita: ctx => feitoAgora(ctx, 'javac', e => e.compilou),
    motivo: naoCompila,
  },
  {
    id: 'rodou',
    titulo: 'Rodar o programa na JVM',
    passos: [
      'Digite java Main — sem o .java e sem o .class: o java recebe o nome da classe.',
      'Confira a divisão: 48 membros em 6 unidades dá 8 por unidade.',
    ],
    feita: ctx => feitoAgora(ctx, 'java', e => e.rodou === deAgora(ctx) && /Membros por unidade: 8/.test(e.saida)),
  },
  {
    id: 'classe-antiga',
    titulo: 'Ver a JVM rodar o .class de antes',
    passos: [
      'Com o programa compilado, mude a frase de boas-vindas no Main.java (troque Pioneiros pelo nome do seu clube).',
      'Sem rodar o javac, digite java Main. A frase de antes aparece: a JVM roda o Main.class, e ele ainda é o antigo.',
      'Agora rode javac Main.java e java Main de novo, e a frase nova aparece.',
    ],
    feita: ctx => ctx.execucoes.some(e => e.comando === 'java' && !!e.rodou && e.rodou !== e.fontes && e.codigo === 0),
  },
];

/* ────────────────────────────────────────────────────────────────────────
   2. Quatro classes que se conhecem
   ──────────────────────────────────────────────────────────────────────── */

export const OUTRO_PROGRAMA_DO_CLUBE = `public class Main {
    public static void main(String[] args) {
        Clube clube = new Clube("Estrela do Sul");
        Unidade lobo = new Unidade("Lobo");
        Unidade onca = new Unidade("Onça");
        Unidade arara = new Unidade("Arara");
        clube.adicionar(lobo);
        clube.adicionar(onca);
        clube.adicionar(arara);
        Membro eva = new Membro("Eva", 10);
        Membro gil = new Membro("Gil", 15);
        Membro ivo = new Membro("Ivo", 12);
        lobo.adicionar(eva);
        onca.adicionar(gil);
        onca.adicionar(ivo);
        Atividade nos = new Atividade("Oficina de nós");
        nos.inscrever(gil);
        nos.inscrever(eva);
        nos.inscrever(ivo);
        System.out.println(clube.resumo());
        for (Unidade u : clube.getUnidades()) {
            System.out.println(u.resumo());
        }
        System.out.println(nos.resumo());
    }
}
`;

/** O tipo de algum campo da classe cita a outra: é assim que uma classe conhece a outra. */
function conhece(c: Classe | undefined, outra: string): boolean {
  return !!c && [...c.campos.values()].some(f => !f.mods.has('static') && new RegExp(`\\b${outra}\\b`).test(nomeDoTipo(f.t)));
}

const linhasDe = (s: string | null) => (s ?? '').split('\n');

const METAS_CLASSES: MetaDoJava[] = [
  {
    id: 'campos',
    titulo: 'Dar a cada uma das quatro classes o que ela guarda',
    passos: [
      'Abra o Membro.java. Um campo é declarado dentro da classe e fora dos métodos: private String nome;',
      'No construtor, guarde o que chegou: this.nome = nome; (o this.nome é o campo, o nome sozinho é o parâmetro).',
      'Faça o mesmo nas outras três: a Unidade e o Clube guardam um nome, e a Atividade também.',
      'O Membro devolve nos métodos get o que guardou, em vez do "" e do 0 do esqueleto.',
    ],
    feita: ctx => ['Membro', 'Unidade', 'Clube', 'Atividade'].every(n => {
      const c = classe(ctx.arquivos, n);
      return !!c && [...c.campos.values()].some(f => !f.mods.has('static'));
    }),
    motivo: naoCompila,
  },
  {
    id: 'relacionadas',
    titulo: 'Ligar as classes: o clube tem unidades, a unidade tem membros',
    passos: [
      'A unidade guarda uma lista de membros: private final List<Membro> membros = new ArrayList<>();',
      'O clube guarda uma lista de unidades, e a atividade guarda a lista de quem se inscreveu.',
      'O adicionar e o inscrever acrescentam na lista com add, e o getMembros e o getUnidades devolvem a lista.',
    ],
    feita: ctx => conhece(classe(ctx.arquivos, 'Clube'), 'Unidade') && conhece(classe(ctx.arquivos, 'Unidade'), 'Membro')
      && conhece(classe(ctx.arquivos, 'Atividade'), 'Membro'),
  },
  {
    id: 'resumo-do-clube',
    titulo: 'Contar as unidades e os membros do clube',
    passos: [
      'O resumo do clube é "Clube Pioneiros: 2 unidades, 4 membros".',
      'O número de unidades é o tamanho da lista: unidades.size().',
      'Os membros estão nas unidades: percorra as unidades com for e some o tamanho da lista de membros de cada uma.',
      'Rode javac Main.java e java Main para ver a primeira linha.',
    ],
    feita: ctx => linhasDe(saidaDe(ctx.arquivos))[0] === 'Clube Pioneiros: 2 unidades, 4 membros'
      && linhasDe(saidaDe({ ...ctx.arquivos, 'Main.java': OUTRO_PROGRAMA_DO_CLUBE }))[0] === 'Clube Estrela do Sul: 3 unidades, 3 membros',
  },
  {
    id: 'resumo-das-unidades',
    titulo: 'Listar os membros de cada unidade',
    passos: [
      'O resumo da unidade é "Unidade Águia: Ana (12), Beto (13)".',
      'Monte o texto de cada membro, nome e idade entre parênteses, e junte com String.join(", ", partes).',
    ],
    feita: ctx => {
      const a = linhasDe(saidaDe(ctx.arquivos));
      const b = linhasDe(saidaDe({ ...ctx.arquivos, 'Main.java': OUTRO_PROGRAMA_DO_CLUBE }));
      return a[1] === 'Unidade Águia: Ana (12), Beto (13)' && a[2] === 'Unidade Falcão: Caio (11), Duda (14)'
        && b[2] === 'Unidade Onça: Gil (15), Ivo (12)';
    },
  },
  {
    id: 'resumo-da-atividade',
    titulo: 'Dizer quem se inscreveu na atividade',
    passos: ['O resumo é "Trilha do cerrado: 2 inscritos — Ana, Caio": o nome, quantos e os nomes na ordem em que se inscreveram.'],
    feita: ctx => linhasDe(saidaDe(ctx.arquivos))[3] === 'Trilha do cerrado: 2 inscritos — Ana, Caio'
      && linhasDe(saidaDe({ ...ctx.arquivos, 'Main.java': OUTRO_PROGRAMA_DO_CLUBE }))[4] === 'Oficina de nós: 3 inscritos — Gil, Eva, Ivo',
  },
];

/* ────────────────────────────────────────────────────────────────────────
   3. Encapsulamento: o caixa que não fica negativo
   ──────────────────────────────────────────────────────────────────────── */

export const TESTE_DO_CAIXA = `public class TesteDoCaixa {
    public static void main(String[] args) {
        CaixaDaUnidade c = new CaixaDaUnidade("Tucano");
        c.depositar(30);
        c.depositar(12.5);
        System.out.println("saldo " + c.getSaldo() + " " + c.getUnidade());
        try { c.depositar(-5); System.out.println("deposito negativo aceito"); }
        catch (IllegalArgumentException e) { System.out.println("deposito negativo recusado"); }
        try { c.sacar(100); System.out.println("saque grande aceito"); }
        catch (IllegalStateException e) { System.out.println("saque grande recusado"); }
        try { c.sacar(0); System.out.println("saque zero aceito"); }
        catch (IllegalArgumentException e) { System.out.println("saque zero recusado"); }
        c.sacar(20);
        System.out.println("saldo " + c.getSaldo());
    }
}
`;

const ESPERADO_DO_CAIXA = 'saldo 42.5 Tucano\ndeposito negativo recusado\nsaque grande recusado\nsaque zero recusado\nsaldo 22.5\n';

const caixaSoComTeste = (ctx: ContextoDoJava) => ({ 'CaixaDaUnidade.java': ctx.arquivos['CaixaDaUnidade.java'] ?? '', 'TesteDoCaixa.java': TESTE_DO_CAIXA });

const METAS_ENCAPSULAMENTO: MetaDoJava[] = [
  {
    id: 'privados',
    titulo: 'Fechar os campos do caixa',
    passos: [
      'No CaixaDaUnidade.java, troque public por private nos dois campos.',
      'O unidade pode ser também final: ele não muda depois que o caixa nasce.',
    ],
    feita: ctx => {
      const c = classe(ctx.arquivos, 'CaixaDaUnidade') ?? compilacao({ 'CaixaDaUnidade.java': ctx.arquivos['CaixaDaUnidade.java'] ?? '' }).analise?.doUsuario.find(x => x.nome === 'CaixaDaUnidade');
      const campos = c ? [...c.campos.values()].filter(f => !f.mods.has('static')) : [];
      return campos.length > 0 && campos.every(f => f.mods.has('private'));
    },
  },
  {
    id: 'viu-recusar',
    titulo: 'Ver o compilador proteger o campo',
    passos: [
      'Com os campos privados, rode javac Main.java.',
      'Leia o erro: saldo has private access in CaixaDaUnidade. De fora da classe, ninguém mexe no saldo — nem o Main.',
    ],
    feita: ctx => ctx.execucoes.some(e => e.comando === 'javac' && !e.compilou && /has private access in CaixaDaUnidade/.test(e.saida)),
  },
  {
    id: 'metodos',
    titulo: 'Depositar e sacar só o que faz sentido',
    passos: [
      'Escreva getSaldo() e getUnidade(), que devolvem os campos.',
      'Escreva depositar(double valor): com valor zero ou negativo, lance new IllegalArgumentException("..."); senão, some ao saldo.',
      'Escreva sacar(double valor): valor zero ou negativo é IllegalArgumentException; valor maior que o saldo é new IllegalStateException("Saldo insuficiente.").',
      'A conferência usa o caixa com outros valores: o saldo nunca pode ficar negativo.',
    ],
    feita: ctx => saidaDe(caixaSoComTeste(ctx), [], 'TesteDoCaixa') === ESPERADO_DO_CAIXA,
    motivo: ctx => {
      const r = rodar(caixaSoComTeste(ctx), [], 'TesteDoCaixa');
      if (!r.compilacao.ok) return 'O caixa ainda não tem os quatro métodos que a conferência chama: getSaldo, getUnidade, depositar e sacar.';
      return undefined;
    },
  },
  {
    id: 'main',
    titulo: 'Fazer o Main usar o caixa pelos métodos',
    passos: [
      'No Main.java, deposite com caixa.depositar(50) e tente o saque com caixa.sacar(80).',
      'O saque maior que o saldo lança a exceção: ponha ele num try e, no catch (IllegalStateException e), escreva e.getMessage().',
      'No fim, escreva o saldo com caixa.getSaldo(): "Saldo da Águia: 50.0".',
    ],
    feita: ctx => {
      const s = saidaDe(ctx.arquivos);
      return !!s && s.includes('Saldo da Águia: 50.0') && /Saldo insuficiente/.test(s);
    },
    motivo: naoCompila,
  },
];

/* ────────────────────────────────────────────────────────────────────────
   4. Herança: o desbravador e o conselheiro são membros
   ──────────────────────────────────────────────────────────────────────── */

export const OUTRO_PROGRAMA_DA_HERANCA = `import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Membro> membros = List.of(
            new Conselheiro("Tio Davi", 41, "Lobo"),
            new Desbravador("Gil", 15, "Guia"));
        for (Membro m : membros) {
            System.out.println(m.descricao());
        }
    }
}
`;

const ESPERADO_DA_HERANCA = 'Ana, 12 anos — desbravador, classe Amigo\nBeto, 13 anos — desbravador, classe Companheiro\nTia Rute, 34 anos — conselheiro da unidade Águia\nVisitante, 11 anos\n';

const estende = (c: Classe | undefined, mae: string) => !!c && c.mae?.k === 'classe' && c.mae.c.nome === mae;

const METAS_HERANCA: MetaDoJava[] = [
  {
    id: 'estende',
    titulo: 'Fazer o desbravador e o conselheiro serem membros',
    passos: [
      'No Desbravador.java, escreva public class Desbravador extends Membro.',
      'Faça o mesmo no Conselheiro.java. A partir daí os dois têm nome, idade e descricao() sem escrever de novo.',
    ],
    feita: ctx => {
      const c = compilacao(ctx.arquivos).analise;
      const d = c?.doUsuario.find(x => x.nome === 'Desbravador');
      const k = c?.doUsuario.find(x => x.nome === 'Conselheiro');
      return estende(d, 'Membro') && estende(k, 'Membro');
    },
  },
  {
    id: 'super',
    titulo: 'Passar o nome e a idade para o construtor do Membro',
    passos: [
      'O construtor do Desbravador recebe (String nome, int idade, String classe).',
      'A primeira linha dele chama o construtor da mãe: super(nome, idade); — o Membro guarda o que é dele.',
      'Depois guarde a classe num campo do próprio Desbravador. O Conselheiro faz o mesmo com a unidade.',
    ],
    feita: ctx => ['Desbravador', 'Conselheiro'].every(n => /\bsuper\s*\(\s*\w+\s*,\s*\w+\s*\)/.test(semComentarios(ctx.arquivos[`${n}.java`] ?? '')))
      && compilacao(ctx.arquivos).ok,
    motivo: naoCompila,
  },
  {
    id: 'sobrescreve',
    titulo: 'Sobrescrever a descrição, aproveitando a da mãe',
    passos: [
      'No Desbravador, escreva um método public String descricao() com @Override na linha de cima.',
      'Ele devolve super.descricao() + " — desbravador, classe " + classe: o começo vem pronto do Membro.',
      'No Conselheiro: super.descricao() + " — conselheiro da unidade " + unidade.',
    ],
    feita: ctx => ['Desbravador', 'Conselheiro'].every(n => {
      const t = semComentarios(ctx.arquivos[`${n}.java`] ?? '');
      return /@Override\s+public\s+String\s+descricao\s*\(\s*\)/.test(t) && /super\.descricao\s*\(\s*\)/.test(t);
    }),
  },
  {
    id: 'saida',
    titulo: 'Descrever cada membro pelo que ele é',
    passos: [
      'Rode javac Main.java e java Main. O laço do Main chama descricao() de cada um, sem saber de que classe ele é.',
      'O visitante é só Membro, e usa a descrição da mãe.',
    ],
    feita: ctx => saidaDe(ctx.arquivos) === ESPERADO_DA_HERANCA
      && saidaDe({ ...ctx.arquivos, 'Main.java': OUTRO_PROGRAMA_DA_HERANCA }) === 'Tio Davi, 41 anos — conselheiro da unidade Lobo\nGil, 15 anos — desbravador, classe Guia\n',
  },
];

/* ────────────────────────────────────────────────────────────────────────
   5. Interface: tudo o que rende pontos
   ──────────────────────────────────────────────────────────────────────── */

export const OUTRO_PROGRAMA_DOS_PONTOS = `import java.util.List;

public class Main {
    static int total(List<Pontuavel> feitos) {
        int soma = 0;
        for (Pontuavel p : feitos) {
            soma += p.pontos();
        }
        return soma;
    }

    public static void main(String[] args) {
        List<Pontuavel> feitos = List.of(new Servico("Doação de agasalhos", 5), new Acampamento("Acampamento de inverno", 2));
        for (Pontuavel p : feitos) {
            System.out.println(p.descricao() + ": " + p.pontos() + " pontos");
        }
        System.out.println("Total: " + total(feitos) + " pontos");
    }
}
`;

const ESPERADO_DOS_PONTOS = 'Especialidade Nós e Amarras: 10 pontos\nAcampamento Campori (4 dias): 20 pontos\nServiço Mutirão do córrego (3 h): 6 pontos\nTotal: 36 pontos\n';

const implementa = (c: Classe | undefined, i: string) => !!c && c.interfaces.some(t => t.k === 'classe' && t.c.nome === i);

const METAS_INTERFACES: MetaDoJava[] = [
  {
    id: 'interface',
    titulo: 'Escrever o contrato do que rende pontos',
    passos: [
      'No Pontuavel.java, declare dois métodos sem corpo: int pontos(); e String descricao();',
      'A interface diz o que todo Pontuavel sabe responder, e não como: cada classe responde do seu jeito.',
    ],
    feita: ctx => {
      const c = compilacao({ 'Pontuavel.java': ctx.arquivos['Pontuavel.java'] ?? '' }).analise?.doUsuario.find(x => x.nome === 'Pontuavel');
      return !!c && c.tipo === 'interface' && ['pontos', 'descricao'].every(n => c.metodos.some(m => m.nome === n && m.params.length === 0));
    },
  },
  {
    id: 'implementa',
    titulo: 'Fazer as três classes cumprirem o contrato',
    passos: [
      'No Especialidade.java, escreva implements Pontuavel depois do nome da classe.',
      'O compilador vai exigir os dois métodos: escreva-os com @Override. A especialidade vale 10 pontos.',
      'O acampamento vale 5 pontos por dia, e o serviço vale 2 pontos por hora.',
    ],
    feita: ctx => ['Especialidade', 'Acampamento', 'Servico'].every(n => implementa(classe(ctx.arquivos, n), 'Pontuavel')),
    motivo: naoCompila,
  },
  {
    id: 'pontos',
    titulo: 'Somar os pontos sem perguntar de que tipo é cada um',
    passos: [
      'A descrição é "Especialidade Nós e Amarras", "Acampamento Campori (4 dias)", "Serviço Mutirão do córrego (3 h)".',
      'Rode javac Main.java e java Main. O total() do Main não sabe que existem três classes: ele só chama pontos().',
    ],
    feita: ctx => saidaDe(ctx.arquivos) === ESPERADO_DOS_PONTOS
      && saidaDe({ ...ctx.arquivos, 'Main.java': OUTRO_PROGRAMA_DOS_PONTOS }) === 'Serviço Doação de agasalhos (5 h): 10 pontos\nAcampamento Acampamento de inverno (2 dias): 10 pontos\nTotal: 20 pontos\n',
  },
];

/* ────────────────────────────────────────────────────────────────────────
   6. Exceções: a que o compilador cobra e a que ele não cobra
   ──────────────────────────────────────────────────────────────────────── */

export const TESTE_DA_INSCRICAO = `public class TesteDaInscricao {
    static void tentar(int idade) {
        try {
            Inscricao.inscrever("X", idade);
            System.out.println(idade + " aceito");
        } catch (InscricaoRecusadaException e) {
            System.out.println(idade + " recusado");
        }
    }
    public static void main(String[] args) {
        tentar(9);
        tentar(10);
        tentar(15);
        tentar(16);
    }
}
`;

const pastaDaInscricao = (ctx: ContextoDoJava) => ({
  'Inscricao.java': ctx.arquivos['Inscricao.java'] ?? '',
  'InscricaoRecusadaException.java': ctx.arquivos['InscricaoRecusadaException.java'] ?? '',
  'TesteDaInscricao.java': TESTE_DA_INSCRICAO,
});

const METAS_EXCECOES: MetaDoJava[] = [
  {
    id: 'viu-cair',
    titulo: 'Ver uma idade escrita por extenso derrubar o programa',
    passos: [
      'Compile com javac Main.java. Na caixa Entrada, escreva um nome e, na linha de baixo, doze por extenso.',
      'Rode java Main. O Integer.parseInt não sabe ler "doze" e lança NumberFormatException, e o programa cai.',
      'O compilador não avisou nada: a NumberFormatException é não verificada — estende RuntimeException.',
    ],
    feita: ctx => ctx.execucoes.some(e => e.comando === 'java' && e.caiu && /NumberFormatException/.test(e.saida)),
  },
  {
    id: 'verificada',
    titulo: 'Criar a exceção verificada da inscrição recusada',
    passos: [
      'No InscricaoRecusadaException.java, escreva public class InscricaoRecusadaException extends Exception.',
      'Dê a ela um construtor que recebe a mensagem e a passa adiante: super(mensagem);',
      'Por estender Exception (e não RuntimeException), quem a lança é obrigado a avisar, e quem chama, a tratar.',
    ],
    feita: ctx => {
      const c = compilacao({ 'InscricaoRecusadaException.java': ctx.arquivos['InscricaoRecusadaException.java'] ?? '' }).analise?.doUsuario.find(x => x.nome === 'InscricaoRecusadaException');
      return estende(c, 'Exception');
    },
  },
  {
    id: 'lanca',
    titulo: 'Recusar quem tem menos de 10 ou mais de 15 anos',
    passos: [
      'No Inscricao.java, acrescente throws InscricaoRecusadaException depois dos parênteses do inscrever.',
      'Dentro dele, se a idade for menor que 10 ou maior que 15, lance: throw new InscricaoRecusadaException("...");',
      'A conferência tenta 9, 10, 15 e 16 anos: as pontas valem.',
    ],
    feita: ctx => saidaDe(pastaDaInscricao(ctx), [], 'TesteDaInscricao') === '9 recusado\n10 aceito\n15 aceito\n16 recusado\n',
  },
  {
    id: 'viu-obrigar',
    titulo: 'Ver o compilador cobrar o tratamento',
    passos: [
      'Com o throws escrito no inscrever, rode javac Main.java.',
      'Leia: unreported exception InscricaoRecusadaException; must be caught or declared to be thrown. É a exceção verificada: o compilador não deixa esquecer dela.',
    ],
    feita: ctx => ctx.execucoes.some(e => e.comando === 'javac' && !e.compilou && /unreported exception InscricaoRecusadaException/.test(e.saida)),
  },
  {
    id: 'trata',
    titulo: 'Tratar as duas, sem o programa cair',
    passos: [
      'No Main, ponha a leitura da idade e o inscrever dentro de um try.',
      'No catch (NumberFormatException e), escreva "Idade inválida: " e o que foi digitado.',
      'No catch (InscricaoRecusadaException e), escreva "Inscrição recusada: " + e.getMessage().',
      'Rode com uma idade certa, uma fora da faixa e uma por extenso: as três terminam sem erro.',
    ],
    feita: ctx => {
      const a = saidaDe(ctx.arquivos, ['Ana', '12']);
      const b = saidaDe(ctx.arquivos, ['Bia', '8']);
      const c = saidaDe(ctx.arquivos, ['Caio', 'doze']);
      return !!a && a.includes('Ana está inscrito no acampamento.') && !!b && b.includes('Inscrição recusada') && !b.includes('Bia está inscrito')
        && !!c && c.includes('Idade inválida: doze');
    },
    motivo: naoCompila,
  },
];

/* ────────────────────────────────────────────────────────────────────────
   7. Maven: o driver vem pelo pom.xml
   ──────────────────────────────────────────────────────────────────────── */

const temSqliteNoPom = (pom: string) => dependenciasDoPom(pom).some(d => d.grupo === 'org.xerial' && d.artefato === 'sqlite-jdbc' && d.versao === '3.47.1.0' && d.escopo === 'compile');

const args = (e: ExecucaoDoJava) => e.argumentos.filter(a => !a.startsWith('-'));

const METAS_MAVEN: MetaDoJava[] = [
  {
    id: 'sem-driver',
    titulo: 'Ver o programa não achar o driver do banco',
    passos: [
      'No terminal, rode mvn compile exec:java (ou clique no botão).',
      'O programa compila — o java.sql vem com o Java —, mas cai com: No suitable driver found for jdbc:sqlite:clube.db.',
      'O driver que fala com o SQLite não vem com o Java: é uma biblioteca de fora, e o projeto ainda não a pediu.',
    ],
    feita: ctx => ctx.execucoes.some(e => e.comando === 'mvn' && /No suitable driver found for jdbc:sqlite/.test(e.saida)),
  },
  {
    id: 'dependencia',
    titulo: 'Pedir o sqlite-jdbc no pom.xml',
    passos: [
      'No pom.xml, entre </properties> e <build>, abra <dependencies> e feche </dependencies>.',
      'Dentro, uma <dependency> com <groupId>org.xerial</groupId>, <artifactId>sqlite-jdbc</artifactId> e <version>3.47.1.0</version>.',
      'É esse endereço — grupo, artefato e versão — que o Maven procura na Maven Central.',
    ],
    feita: ctx => temSqliteNoPom(ctx.arquivos['pom.xml'] ?? ''),
  },
  {
    id: 'arvore',
    titulo: 'Ver a dependência na árvore do projeto',
    passos: [
      'Rode mvn dependency:tree. Na primeira vez, o Maven baixa o sqlite-jdbc da Central: as linhas de Downloading mostram de onde.',
      'A árvore mostra o projeto em cima e, pendurado nele, org.xerial:sqlite-jdbc:jar:3.47.1.0:compile.',
    ],
    feita: ctx => ctx.execucoes.some(e => e.comando === 'mvn' && args(e).includes('dependency:tree') && /\\- org\.xerial:sqlite-jdbc:jar:3\.47\.1\.0:compile/.test(e.saida)),
  },
  {
    id: 'rodou',
    titulo: 'Rodar o programa com o driver',
    passos: [
      'Rode mvn compile exec:java de novo. Agora o driver está no classpath, e as três unidades aparecem.',
      'Repare na ordem: o SQLite compara as letras pelo código, e o Á vem depois do T.',
    ],
    feita: ctx => feitoAgora(ctx, 'mvn', e => args(e).includes('exec:java') && e.codigo === 0 && /Unidade Falcão/.test(e.saida)),
  },
  {
    id: 'pacote',
    titulo: 'Empacotar o projeto num jar',
    passos: [
      'Rode mvn package. O Maven passa pelas fases na ordem: recursos, compilação, testes e, no fim, o jar.',
      'Leia a linha Building jar: o arquivo target/clube-1.0.jar é o programa pronto para levar a outro computador.',
    ],
    feita: ctx => feitoAgora(ctx, 'mvn', e => args(e).includes('package') && /BUILD SUCCESS/.test(e.saida)),
  },
];

/* ────────────────────────────────────────────────────────────────────────
   8. O app do clube, com banco
   ──────────────────────────────────────────────────────────────────────── */

export const TESTE_DO_DAO = `package clube;

public class TesteDoDao {
    public static void main(String[] args) throws Exception {
        MembroDao dao = new MembroDao("jdbc:sqlite:teste.db");
        dao.criarTabela();
        dao.criarTabela();
        dao.inserir(new Membro("Zé d'Ávila", 13));
        dao.inserir(new Membro("Lia", 10));
        for (Membro m : dao.listar()) System.out.println(m.getNome() + "|" + m.getIdade());
    }
}
`;

const DAO = 'src/main/java/clube/MembroDao.java';

const METAS_APP: MetaDoJava[] = [
  {
    id: 'dao',
    titulo: 'Gravar e ler os membros pelo MembroDao',
    passos: [
      'No criarTabela, abra a conexão com DriverManager.getConnection(url) e rode CREATE TABLE IF NOT EXISTS membro (id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, idade INTEGER NOT NULL).',
      'No inserir, use um PreparedStatement com INSERT INTO membro (nome, idade) VALUES (?, ?), e ligue os dois ? com setString e setInt.',
      'No listar, rode SELECT nome, idade FROM membro ORDER BY id e, para cada linha do ResultSet, crie um Membro.',
      'A conferência grava um nome com apóstrofo: Zé d\'Ávila. Com o PreparedStatement, ele entra como qualquer outro.',
    ],
    feita: ctx => {
      const pasta = { ...ctx.arquivos, 'src/main/java/clube/TesteDoDao.java': TESTE_DO_DAO, 'pom.xml': ctx.arquivos['pom.xml'].replace('<mainClass>clube.App</mainClass>', '<mainClass>clube.TesteDoDao</mainClass>') };
      const [r] = rodarProjeto(pasta, [[]], ctx.sqlite);
      return r.codigo === 0 && r.texto === "Zé d'Ávila|13\nLia|10\n";
    },
    motivo: ctx => (ctx.sqlite ? undefined : 'O banco ainda está carregando.'),
  },
  {
    id: 'preparado',
    titulo: 'Mandar os valores separados do comando',
    passos: [
      'O nome e a idade nunca entram no texto do SQL com +: eles vão nos ? do PreparedStatement.',
      'Colar o nome no SQL quebra o comando no primeiro apóstrofo, e é a porta da injeção de SQL.',
    ],
    feita: ctx => {
      const t = semComentarios(ctx.arquivos[DAO] ?? '');
      return /prepareStatement\s*\(/.test(t) && /\bset(String|Int)\s*\(/.test(t) && !/execute(Update|Query)?\s*\([^;]*"\s*\+/.test(t);
    },
  },
  {
    id: 'fecha',
    titulo: 'Fechar a conexão em todo caminho',
    passos: [
      'Abra a conexão num try com recursos: try (Connection c = DriverManager.getConnection(url)) { ... }.',
      'O que se abre entre os parênteses do try é fechado no fim do bloco, até quando uma exceção acontece no meio.',
    ],
    feita: ctx => (semComentarios(ctx.arquivos[DAO] ?? '').match(/try\s*\(\s*Connection\b/g) ?? []).length >= 3,
  },
  {
    id: 'persiste',
    titulo: 'Ver os membros continuarem lá na execução seguinte',
    passos: [
      'Na caixa Entrada, escreva Ana;12 e, na linha de baixo, Beto;13. Rode mvn compile exec:java.',
      'Troque a entrada por Caio;11 e rode de novo. A lista mostra os três: Ana e Beto ficaram no clube.db.',
      'É o que o banco faz por um programa: o que ele guardou continua lá depois que ele termina.',
    ],
    feita: ctx => {
      const agora = deAgora(ctx);
      const rodadas = ctx.execucoes.filter(e => e.comando === 'mvn' && e.fontes === agora && args(e).includes('exec:java') && e.codigo === 0);
      /* Conta só o que o programa escreveu: as linhas do Maven começam com [INFO], e a primeira rodada ainda tem as do download. */
      const doPrograma = (e: ExecucaoDoJava) => linhasDe(e.saida).filter(l => l && !l.startsWith('['));
      return rodadas.some((e, i) => {
        const nomes = doPrograma(e);
        return i > 0 && nomes.length >= 2 && rodadas.slice(0, i).some(a => doPrograma(a).length < nomes.length);
      });
    },
  },
];

/* ────────────────────────────────────────────────────────────────────────
   As lições
   ──────────────────────────────────────────────────────────────────────── */

export const LICOES_DA_CC_BE003: Record<LicaoDaCcBe003, DefinicaoDaLicaoJava> = {
  jvm: { modo: 'console', arquivos: { 'Main.java': MODELO_JVM }, editaveis: ['Main.java'], abre: 'Main.java', metas: METAS_JVM },
  classes: {
    modo: 'console',
    arquivos: { 'Main.java': PROGRAMA_DO_CLUBE, 'Membro.java': MODELO_MEMBRO, 'Unidade.java': MODELO_UNIDADE, 'Clube.java': MODELO_CLUBE, 'Atividade.java': MODELO_ATIVIDADE },
    editaveis: ['Membro.java', 'Unidade.java', 'Clube.java', 'Atividade.java'],
    abre: 'Membro.java',
    metas: METAS_CLASSES,
  },
  encapsulamento: {
    modo: 'console',
    arquivos: { 'Main.java': MODELO_PROGRAMA_DO_CAIXA, 'CaixaDaUnidade.java': MODELO_CAIXA },
    editaveis: ['Main.java', 'CaixaDaUnidade.java'],
    abre: 'CaixaDaUnidade.java',
    metas: METAS_ENCAPSULAMENTO,
  },
  heranca: {
    modo: 'console',
    arquivos: { 'Main.java': PROGRAMA_DA_HERANCA, 'Membro.java': MEMBRO_DA_HERANCA, 'Desbravador.java': MODELO_DESBRAVADOR, 'Conselheiro.java': MODELO_CONSELHEIRO },
    editaveis: ['Desbravador.java', 'Conselheiro.java'],
    abre: 'Desbravador.java',
    metas: METAS_HERANCA,
  },
  interfaces: {
    modo: 'console',
    arquivos: { 'Main.java': PROGRAMA_DOS_PONTOS, 'Pontuavel.java': MODELO_PONTUAVEL, 'Especialidade.java': MODELO_ESPECIALIDADE, 'Acampamento.java': MODELO_ACAMPAMENTO, 'Servico.java': MODELO_SERVICO },
    editaveis: ['Pontuavel.java', 'Especialidade.java', 'Acampamento.java', 'Servico.java'],
    abre: 'Pontuavel.java',
    metas: METAS_INTERFACES,
  },
  excecoes: {
    modo: 'console',
    arquivos: { 'Main.java': MODELO_PROGRAMA_DA_INSCRICAO, 'Inscricao.java': MODELO_INSCRICAO, 'InscricaoRecusadaException.java': MODELO_EXCECAO_DA_INSCRICAO },
    editaveis: ['Main.java', 'Inscricao.java', 'InscricaoRecusadaException.java'],
    abre: 'Main.java',
    entrada: 'Ana\n12',
    metas: METAS_EXCECOES,
  },
  maven: {
    modo: 'maven',
    arquivos: { 'pom.xml': pomDoClube(), 'src/main/java/clube/App.java': APP_DAS_UNIDADES },
    editaveis: ['pom.xml'],
    abre: 'pom.xml',
    metas: METAS_MAVEN,
  },
  app: {
    modo: 'maven',
    arquivos: { 'pom.xml': pomDoClube(DEPENDENCIA_DO_SQLITE), 'src/main/java/clube/App.java': APP_DO_CLUBE, 'src/main/java/clube/Membro.java': MEMBRO_DO_APP, [DAO]: MODELO_DAO },
    editaveis: [DAO],
    abre: DAO,
    entrada: 'Ana;12\nBeto;13',
    metas: METAS_APP,
  },
};
