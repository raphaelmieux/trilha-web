import { AppIos, compilarIos, PRODUTO, type EstadoDoApp } from './appIos';
import { executarProgramaSwift, compilarSwift } from './swiftSimulado';
import type { NoDeTela } from './appFlutter';
import type { ArquivoSwift, Expr, Instr, DeclDeTipo } from './swiftSintaxe';

/**
 * Os sete laboratórios da CC-MB004.
 *
 * ── Três no terminal, quatro no Xcode ────────────────────────────────────
 * Os três primeiros são a linguagem: opcional, estrutura e classe,
 * protocolo. Rodam no terminal, com `swiftc main.swift -o clube && ./clube`,
 * porque nada se escreve para o iPhone sem a linguagem — o arranjo da
 * CC-MB001 e do console da CC-MB003. Os quatro últimos são o Xcode, com o
 * simulador de iPhone ao lado e o console embaixo.
 *
 * ── A tarefa se confere rodando ──────────────────────────────────────────
 * É a regra da CC-MB002 e da CC-MB003: cada meta roda o programa, ou abre o
 * aplicativo do zero, toca, gira, manda para o início, e lê o que ficou. Há
 * muitos programas certos para a mesma tela, e o que se confere é a tela. A
 * **variante** troca o `Dados.swift` ou o `main.swift` só de leitura antes de
 * rodar: quem escreveu as quatro unidades à mão acerta a lição e erra a de
 * cinco.
 *
 * ── Cada laboratório tem a sua armadilha ─────────────────────────────────
 * O `!` que derruba o programa na idade escrita por extenso; a ficha que é
 * classe e muda junto com a cópia; o contador sem `@State` que o Swift nem
 * deixa compilar; a linha da chamada com estado próprio, que marca e não
 * conta. Nenhuma é inventada: saem do simulador como sairiam no Mac.
 */

export type LicaoDaCcMb004 = 'opcional' | 'estrutura' | 'protocolo' | 'projeto' | 'interface' | 'estado' | 'final';

/** O que se escolheu no assistente de projeto novo do Xcode. */
export interface AssistenteDoXcode { modelo: string; nome: string; organizacao: string; interface: string }

export interface ContextoDoXcode {
  /** Os arquivos como estavam na última execução. */
  arquivos: Record<string, string>;
  /** Os arquivos da última vez que o app chegou ao simulador, ou `null`. */
  rodadoNoSimulador: string | null;
  assistente: AssistenteDoXcode | null;
}

export interface MetaDoXcode {
  id: string;
  titulo: string;
  passos: string[];
  feita: (ctx: ContextoDoXcode) => boolean;
  motivo?: (ctx: ContextoDoXcode) => string | undefined;
}

export interface DefinicaoDaLicaoDoXcode {
  projeto: string;
  arquivos: Record<string, string>;
  editaveis: string[];
  abre: string;
  /** Sem simulador: o terminal com o `swiftc`. */
  console?: { entrada: string[] };
  /** A lição começa sem projeto: o assistente do Xcode é que o cria. */
  assistente?: boolean;
  metas: MetaDoXcode[];
}

export const assinaturaDoProjeto = (p: Record<string, string>) => JSON.stringify(Object.keys(p).sort().map(k => [k, p[k]]));
export const projetoDaAssinatura = (s: string): Record<string, string> => Object.fromEntries(JSON.parse(s) as [string, string][]);

export const MAIN = 'main.swift';
export const APP = 'Clube/ClubeApp.swift';
export const TELA = 'Clube/ContentView.swift';
export const DADOS = 'Clube/Dados.swift';

/* ────────────────────────────────────────────────────────────────────────
   Ferramentas das metas
   ──────────────────────────────────────────────────────────────────────── */

const naoCompila = 'O programa não compila: o erro está no terminal.';
const naoCompilaApp = 'O projeto não compila: o erro está no navegador de problemas, à esquerda do console.';

/** Roda o programa de console com a entrada dada; a variante troca arquivos só de leitura. */
export function rodar(ctx: ContextoDoXcode, entrada: string[] = [], trocar: Record<string, string> = {}) {
  return executarProgramaSwift({ ...ctx.arquivos, ...trocar }, MAIN, entrada);
}

const linhas = (s: string) => s.split('\n').filter(l => l !== '');

/** A árvore lida do arquivo: para as metas que conferem o que foi escrito, e não só o que saiu. */
function arquivosLidos(ctx: ContextoDoXcode): ArquivoSwift[] {
  const so = Object.fromEntries(Object.entries(ctx.arquivos).filter(([k]) => k.endsWith('.swift')));
  return compilarSwift(so, MAIN).arquivos;
}

function todosOsTipos(arqs: ArquivoSwift[]): DeclDeTipo[] {
  const r: DeclDeTipo[] = [];
  const andar = (ts: DeclDeTipo[]) => { for (const t of ts) { r.push(t); andar(t.tipos); } };
  for (const a of arqs) andar(a.tipos);
  return r;
}

/** Toda expressão do programa, para contar o que se escreveu: os `!` que desembrulham, por exemplo. */
export function expressoesDe(arqs: ArquivoSwift[]): Expr[] {
  const r: Expr[] = [];
  const ver = (x: unknown) => {
    if (!x || typeof x !== 'object') return;
    if (Array.isArray(x)) { x.forEach(ver); return; }
    const o = x as Record<string, unknown>;
    if (typeof o.k === 'string' && typeof o.ini === 'number') r.push(o as unknown as Expr);
    for (const [k, v] of Object.entries(o)) if (k !== 'arquivo' && k !== 'fonte') ver(v);
  };
  for (const a of arqs) ver([a.topo, a.funcoes, a.vars, a.tipos, a.previas]);
  return r.filter(e => !('corpo' in e && Array.isArray((e as { corpo: unknown }).corpo) && (e as { k: string }).k === 'bloco'));
}

const forcas = (ctx: ContextoDoXcode) => expressoesDe(arquivosLidos(ctx)).filter(e => e.k === 'forca').length;

/** O aplicativo aberto do zero, com o projeto de agora (ou a variante). */
export function abrir(ctx: ContextoDoXcode, trocar: Record<string, string> = {}): AppIos | null {
  const arquivos = { ...ctx.arquivos, ...trocar };
  if (compilarIos(arquivos).problemas.length) return null;
  const app = new AppIos(arquivos);
  app.abrir();
  return app.estado === 'aberto' ? app : null;
}

const filhosDe = (n: NoDeTela): NoDeTela[] => Object.values(n.filhos).flatMap(f => (Array.isArray(f) ? f : f ? [f] : []));
export function nosDe(n: NoDeTela | null): NoDeTela[] {
  if (!n) return [];
  return [n, ...filhosDe(n).flatMap(nosDe)];
}

/** O título da barra de navegação da tela da vez. */
export const tituloDaBarra = (app: AppIos): string | null => {
  const p = nosDe(app.arvore()).find(n => n.tipo === 'Pilha');
  return p ? String(p.props.titulo ?? '') : null;
};

/** As linhas da lista, cada uma com os textos de dentro. */
export const linhasDaLista = (app: AppIos): string[][] =>
  nosDe(app.arvore()).filter(n => n.tipo === 'List').flatMap(l => filhosDe(l).flatMap(f => (f.tipo === 'Section' ? filhosDe(f) : [f])))
    .map(l => nosDe(l).flatMap(n => [n.props.texto, n.props.titulo].filter((x): x is string => typeof x === 'string' && !!x)));

export const simbolosDaTela = (app: AppIos): string[] =>
  nosDe(app.arvore()).flatMap(n => (n.tipo === 'Image' || n.tipo === 'Label' ? [String(n.props.simbolo ?? '')] : []));

export const tocarTexto = (app: AppIos, texto: string, tipo?: string) => {
  const id = app.acharTocavel(texto, tipo);
  if (!id) return false;
  app.tocar(id);
  return true;
};

const alternarTexto = (app: AppIos, texto: string) => {
  const id = app.acharTocavel(texto, 'Toggle');
  if (!id) return false;
  app.alternar(id);
  return true;
};

const temTexto = (app: AppIos, t: string) => app.textos().some(x => x === t);
const consoleDe = (app: AppIos) => app.console.map(l => l.texto);
const estado = (app: AppIos): EstadoDoApp => app.estado;

/* ────────────────────────────────────────────────────────────────────────
   1. Opcional
   ──────────────────────────────────────────────────────────────────────── */

const OPCIONAL = `// Crachá do acampamento.
//
// O programa lê três linhas que a secretaria digita: o nome, o apelido e a
// idade. O apelido pode vir em branco, e a idade às vezes vem por extenso
// ("doze"), porque é assim que a ficha de papel chega.
//
// O crachá sai assim:
//   Ana (Nana) — 12 anos
// Sem apelido, só o nome:
//   Bia — 11 anos
// Com a idade que não é número:
//   Caio (Cacá) — idade a conferir
// E se não vier linha nenhuma:
//   Ficha sem nome

let nome = readLine()!
let apelido = readLine()!
let idade = Int(readLine()!)!

print(nome)
`;

/* ────────────────────────────────────────────────────────────────────────
   2. Estrutura e classe
   ──────────────────────────────────────────────────────────────────────── */

const ESTRUTURA = `// Fichas e unidades.
//
// Cada desbravador tem uma ficha com as especialidades que já concluiu. Antes
// de acrescentar uma, a secretaria guarda uma cópia da ficha para comparar
// depois: a cópia tem de continuar como estava.
//
// E todos os membros de uma unidade apontam para a mesma unidade: trocar o
// conselheiro tem de aparecer para todos eles.
//
// O programa deveria escrever:
//   Antes: 1 especialidade(s)
//   Agora: 2 especialidade(s)
//   Conselheiro da Ana: Tio Davi
//   Conselheiro da Bia: Tio Davi

class Ficha {
    var nome: String
    var especialidades: [String]

    init(nome: String, especialidades: [String]) {
        self.nome = nome
        self.especialidades = especialidades
    }
}

struct Unidade {
    var nome: String
    var conselheiro: String
}

struct Membro {
    var ficha: Ficha
    var unidade: Unidade
}

let aguia = Unidade(nome: "Águia", conselheiro: "Tia Rute")
var ana = Membro(ficha: Ficha(nome: "Ana", especialidades: ["Nós e amarras"]), unidade: aguia)
var bia = Membro(ficha: Ficha(nome: "Bia", especialidades: []), unidade: aguia)

let antes = ana.ficha
ana.ficha.especialidades.append("Primeiros socorros")

print("Antes: \\(antes.especialidades.count) especialidade(s)")
print("Agora: \\(ana.ficha.especialidades.count) especialidade(s)")

ana.unidade.conselheiro = "Tio Davi"
print("Conselheiro da Ana: \\(ana.unidade.conselheiro)")
print("Conselheiro da Bia: \\(bia.unidade.conselheiro)")
`;

/* ────────────────────────────────────────────────────────────────────────
   3. Protocolo
   ──────────────────────────────────────────────────────────────────────── */

export const ATIVIDADES = 'Atividades.swift';

const PROTOCOLO_ATIVIDADES = `// As atividades da gincana. Cada tipo conta pontos do seu jeito:
// - Prova: 10 pontos por acerto.
// - Corrida: 30 pontos para o primeiro lugar, 20 para o segundo,
//   10 para o terceiro e nenhum para os outros.
// - Desafio: 50 pontos se completou, nenhum se não.
//
// O placar do main.swift soma todas sem saber de que tipo cada uma é: só sabe
// que é uma Atividade. E escreve cada uma pelo resumo(), que é o mesmo para
// todas — escreva-o uma vez só, para o protocolo inteiro.

protocol Atividade {
    var nome: String { get }
    func pontos() -> Int
}

struct Prova: Atividade {
    var nome: String
    var acertos: Int

    func pontos() -> Int {
        acertos * 10
    }
}

struct Corrida {
    var nome: String
    var colocacao: Int
}
`;

const PLACAR = `// O placar da gincana. Este arquivo não muda: ele só usa o que o
// Atividades.swift declara.

let atividades: [Atividade] = [
    Prova(nome: "Perguntas bíblicas", acertos: 7),
    Corrida(nome: "Revezamento", colocacao: 2),
    Desafio(nome: "Fogueira", completou: true),
    Corrida(nome: "Corrida do saco", colocacao: 5),
]

var total = 0
for atividade in atividades {
    print(atividade.resumo())
    total += atividade.pontos()
}
print("Total: \\(total) pontos")
`;

const PLACAR_VARIANTE = `let atividades: [Atividade] = [
    Corrida(nome: "A", colocacao: 1),
    Corrida(nome: "B", colocacao: 3),
    Corrida(nome: "C", colocacao: 4),
    Desafio(nome: "D", completou: false),
    Prova(nome: "E", acertos: 2),
]

var total = 0
for atividade in atividades {
    print(atividade.resumo())
    total += atividade.pontos()
}
print("Total: \\(total) pontos")
`;

/* ────────────────────────────────────────────────────────────────────────
   O projeto do Xcode
   ──────────────────────────────────────────────────────────────────────── */

export const appDoProjeto = (nome: string) => `import SwiftUI

@main
struct ${nome.replace(/[^A-Za-z0-9_]/g, '')}App: App {
    var body: some Scene {
        WindowGroup {
            ContentView()
        }
    }
}
`;

/** A `ContentView.swift` que o modelo de App do Xcode 16 escreve. */
export const TELA_DO_MODELO = `import SwiftUI

struct ContentView: View {
    var body: some View {
        VStack {
            Image(systemName: "globe")
                .imageScale(.large)
                .foregroundStyle(.tint)
            Text("Hello, world!")
        }
        .padding()
    }
}

#Preview {
    ContentView()
}
`;

/**
 * O que o assistente cria. O identificador do pacote é a organização mais o
 * nome do produto, com espaço virando hífen — é como o Xcode o compõe, e é
 * ele que a App Store usa para dizer que dois envios são o mesmo app.
 */
export const identificadorDoPacote = (organizacao: string, nome: string) => `${organizacao}.${nome.replace(/\s+/g, '-')}`;

export const MODELOS_DO_XCODE = [
  { id: 'app', nome: 'App', descricao: 'Um aplicativo para iPhone, com a interface em SwiftUI.' },
  { id: 'game', nome: 'Game', descricao: 'Um jogo, com SpriteKit, SceneKit ou Metal.' },
  { id: 'ar', nome: 'Augmented Reality App', descricao: 'Um app de realidade aumentada.' },
];

export function projetoDoAssistente(a: AssistenteDoXcode): Record<string, string> {
  const pasta = a.nome.replace(/[^A-Za-z0-9_-]/g, '') || 'App';
  return {
    [`${pasta}/${pasta.replace(/-/g, '')}App.swift`]: appDoProjeto(a.nome),
    [`${pasta}/ContentView.swift`]: TELA_DO_MODELO,
  };
}

const arquivoDaTela = (arqs: Record<string, string>) => Object.keys(arqs).find(k => k.endsWith('ContentView.swift'));

/* ────────────────────────────────────────────────────────────────────────
   5. Interface
   ──────────────────────────────────────────────────────────────────────── */

export const dadosDasUnidades = (us: { nome: string; simbolo: string; membros: string[] }[]) => `// As unidades do clube. Este arquivo não muda: a tela lê daqui.

struct Unidade: Identifiable {
    let id: Int
    let nome: String
    let simbolo: String
    let membros: [String]
}

let unidades = [
${us.map((u, i) => `    Unidade(id: ${i + 1}, nome: "${u.nome}", simbolo: "${u.simbolo}", membros: [${u.membros.map(m => `"${m}"`).join(', ')}]),`).join('\n')}
]
`;

export const UNIDADES = [
  { nome: 'Águia', simbolo: 'mountain.2', membros: ['Ana', 'Caio', 'Davi'] },
  { nome: 'Falcão', simbolo: 'flame', membros: ['Bia', 'Eva'] },
  { nome: 'Tucano', simbolo: 'leaf', membros: ['Fábio', 'Gabi', 'Hugo', 'Iara'] },
];

export const UNIDADES_VARIANTE = [
  { nome: 'Lobo', simbolo: 'pawprint', membros: ['Júlia'] },
  { nome: 'Coruja', simbolo: 'moon', membros: ['Leo', 'Mia'] },
  { nome: 'Pantera', simbolo: 'star', membros: ['Nina', 'Otto', 'Paulo'] },
  { nome: 'Gavião', simbolo: 'sun.max', membros: ['Rui', 'Sara'] },
];

/* ────────────────────────────────────────────────────────────────────────
   6. Estado e ciclo de vida
   ──────────────────────────────────────────────────────────────────────── */

export const dadosDosMembros = (ms: string[]) => `// Os membros da chamada. Este arquivo não muda: a tela lê daqui.

let membros = [${ms.map(m => `"${m}"`).join(', ')}]
`;

export const MEMBROS = ['Ana', 'Bia', 'Caio', 'Davi'];
export const MEMBROS_VARIANTE = ['Eva', 'Fábio', 'Gabi', 'Hugo', 'Iara'];

const CHAMADA = `import SwiftUI

// A chamada da reunião. Marcar um membro como presente tem de mudar a contagem
// lá embaixo, e Limpar chamada desmarca todo mundo.
//
// "Ver resumo" abre a tela do resumo; ela escreve no console quando aparece e
// quando some, para você ver o ciclo de vida da tela acontecendo.

struct LinhaDaChamada: View {
    let nome: String
    @State private var presente = false

    var body: some View {
        Toggle(nome, isOn: $presente)
    }
}

struct ContentView: View {
    var presentes: [Bool] = Array(repeating: false, count: membros.count)

    var body: some View {
        NavigationStack {
            List {
                Section("Membros") {
                    ForEach(membros.indices, id: \\.self) { i in
                        LinhaDaChamada(nome: membros[i])
                    }
                }
                Section {
                    Text("Presentes: \\(presentes.filter { $0 }.count)")
                    Button("Limpar chamada") {
                        presentes = Array(repeating: false, count: membros.count)
                    }
                }
            }
            .navigationTitle("Chamada")
        }
    }
}
`;

/* ────────────────────────────────────────────────────────────────────────
   7. O aplicativo
   ──────────────────────────────────────────────────────────────────────── */

export const dadosDoPlacar = (us: string[]) => `// As unidades da gincana. Este arquivo não muda: o placar lê daqui.

let unidadesDaGincana = [${us.map(u => `"${u}"`).join(', ')}]
`;

export const PLACAR_UNIDADES = ['Águia', 'Falcão', 'Tucano'];
export const PLACAR_UNIDADES_VARIANTE = ['Lobo', 'Coruja', 'Pantera', 'Gavião'];

const APLICATIVO = `import SwiftUI

// O placar da gincana, do jeito que o clube vai usar no sábado:
//
// - uma linha por unidade, com o nome e os pontos ("Águia — 0 pontos"),
//   e um botão "+10" em cada linha;
// - em cima, o líder: "Líder: Águia", ou "Líder: ninguém ainda" enquanto
//   ninguém tem ponto;
// - embaixo, "Zerar placar", que pergunta antes ("Zerar o placar?", com
//   "Zerar" e "Cancelar") — zerar sem querer no meio da gincana não tem volta.

struct ContentView: View {
    var body: some View {
        NavigationStack {
            Text("Placar")
                .navigationTitle("Gincana")
        }
    }
}
`;

/* ────────────────────────────────────────────────────────────────────────
   As lições
   ──────────────────────────────────────────────────────────────────────── */

const projetoIos = (tela: string, dados?: string): Record<string, string> => ({
  [APP]: appDoProjeto('Clube'), [TELA]: tela, ...(dados ? { [DADOS]: dados } : {}),
});

export const LICOES_DA_CC_MB004: Record<LicaoDaCcMb004, DefinicaoDaLicaoDoXcode> = {
  opcional: {
    projeto: 'cracha', arquivos: { [MAIN]: OPCIONAL }, editaveis: [MAIN], abre: MAIN,
    console: { entrada: ['Ana', 'Nana', '12'] },
    metas: [
      {
        id: 'cracha', titulo: 'Escrever o crachá com o apelido',
        passos: [
          'Rode com a entrada que já está lá (Ana, Nana, 12) e veja o que sai.',
          'Monte o texto com o nome, o apelido entre parênteses e a idade: "\\(nome) (\\(apelido)) — \\(idade) anos".',
          'O travessão é "—", e não "-": copie do comentário do arquivo.',
        ],
        feita: ctx => linhas(rodar(ctx, ['Ana', 'Nana', '12']).saida).includes('Ana (Nana) — 12 anos'),
        motivo: ctx => {
          const r = rodar(ctx, ['Ana', 'Nana', '12']);
          if (r.problemas.length) return naoCompila;
          return `Com Ana, Nana e 12, saiu: ${JSON.stringify(r.saida.trim())}.`;
        },
      },
      {
        id: 'semApelido', titulo: 'Sem apelido, só o nome',
        passos: [
          'Troque a entrada para Bia, uma linha em branco e 11, e rode.',
          'Linha em branco não é nil: o readLine() devolve "", um texto vazio.',
          'Pergunte se o apelido está vazio com apelido.isEmpty antes de pôr os parênteses.',
        ],
        feita: ctx => linhas(rodar(ctx, ['Bia', '', '11']).saida).includes('Bia — 11 anos'),
        motivo: ctx => `Com Bia, apelido em branco e 11, saiu: ${JSON.stringify(rodar(ctx, ['Bia', '', '11']).saida.trim())}.`,
      },
      {
        id: 'idadeEscrita', titulo: 'Idade por extenso não derruba o programa',
        passos: [
          'Rode com Caio, Cacá e doze. O Int("doze") devolve nil — e o ! no nil derruba o programa.',
          'Troque o ! por if let: if let idade = Int(textoDaIdade) { ... } else { ... }.',
          'Sem idade que seja número, escreva "idade a conferir".',
        ],
        feita: ctx => {
          const r = rodar(ctx, ['Caio', 'Cacá', 'doze']);
          return !r.caiu && linhas(r.saida).includes('Caio (Cacá) — idade a conferir');
        },
        motivo: ctx => {
          const r = rodar(ctx, ['Caio', 'Cacá', 'doze']);
          return r.caiu ? 'Com a idade "doze", o programa caiu: o erro fatal está no terminal.' : `Com Caio, Cacá e doze, saiu: ${JSON.stringify(r.saida.trim())}.`;
        },
      },
      {
        id: 'semEntrada', titulo: 'Sem linha nenhuma, "Ficha sem nome"',
        passos: [
          'Apague toda a entrada e rode: o readLine() devolve nil quando as linhas acabam.',
          'Ponha o crachá numa função que devolve o texto, e comece por guard let nome = readLine() else { return "Ficha sem nome" }.',
          'No topo do main.swift não existe return; dentro da função, existe.',
        ],
        feita: ctx => {
          const r = rodar(ctx, []);
          return !r.caiu && linhas(r.saida).join('\n') === 'Ficha sem nome';
        },
        motivo: ctx => {
          const r = rodar(ctx, []);
          return r.caiu ? 'Sem entrada nenhuma, o programa caiu.' : `Sem entrada nenhuma, saiu: ${JSON.stringify(r.saida.trim())}.`;
        },
      },
      {
        id: 'semExclamacao', titulo: 'Nenhum ! para desembrulhar',
        passos: [
          'O ! diz ao Swift "confie em mim, aqui nunca é nil" — e quando é, o programa cai.',
          'Cada valor que pode faltar se trata com if let, guard let ou ??.',
        ],
        feita: ctx => !rodar(ctx, ['Ana', 'Nana', '12']).problemas.length && forcas(ctx) === 0,
        motivo: ctx => `Ainda há ${forcas(ctx)} ! no programa.`,
      },
    ],
  },

  estrutura: {
    projeto: 'fichas', arquivos: { [MAIN]: ESTRUTURA }, editaveis: [MAIN], abre: MAIN,
    console: { entrada: [] },
    metas: [
      {
        id: 'copia', titulo: 'A cópia da ficha continua como estava',
        passos: [
          'Rode e compare "Antes" com "Agora": os dois mudaram, porque Ficha é classe e antes aponta para a mesma ficha.',
          'Troque class Ficha por struct Ficha: a estrutura é copiada quando se guarda em outra variável.',
          'A estrutura ganha o init sozinha: o init escrito à mão pode sair.',
        ],
        feita: ctx => {
          const l = linhas(rodar(ctx).saida);
          return l.includes('Antes: 1 especialidade(s)') && l.includes('Agora: 2 especialidade(s)');
        },
        motivo: ctx => {
          const r = rodar(ctx);
          return r.problemas.length ? naoCompila : `Saiu: ${linhas(r.saida).slice(0, 2).join(' / ')}.`;
        },
      },
      {
        id: 'unidade', titulo: 'Trocar o conselheiro aparece para a unidade inteira',
        passos: [
          'Rode: a Ana vê o Tio Davi e a Bia ainda vê a Tia Rute. Cada membro guardou uma cópia da unidade.',
          'Troque struct Unidade por class Unidade: todos passam a apontar para a mesma.',
          'A classe não ganha init sozinha: escreva init(nome: String, conselheiro: String).',
        ],
        feita: ctx => {
          const l = linhas(rodar(ctx).saida);
          return l.includes('Conselheiro da Ana: Tio Davi') && l.includes('Conselheiro da Bia: Tio Davi');
        },
        motivo: ctx => {
          const r = rodar(ctx);
          return r.problemas.length ? naoCompila : `Saiu: ${linhas(r.saida).slice(2).join(' / ')}.`;
        },
      },
      {
        id: 'fichaEstrutura', titulo: 'Ficha é estrutura',
        passos: ['A ficha é um valor: cada um guarda a sua, e copiar não divide nada.'],
        feita: ctx => todosOsTipos(arquivosLidos(ctx)).some(t => t.nome === 'Ficha' && t.tipo === 'struct'),
      },
      {
        id: 'unidadeClasse', titulo: 'Unidade é classe',
        passos: ['A unidade é uma só, e muitos apontam para ela: é a referência da classe.'],
        feita: ctx => todosOsTipos(arquivosLidos(ctx)).some(t => t.nome === 'Unidade' && t.tipo === 'class'),
      },
    ],
  },

  protocolo: {
    projeto: 'gincana', arquivos: { [ATIVIDADES]: PROTOCOLO_ATIVIDADES, [MAIN]: PLACAR }, editaveis: [ATIVIDADES], abre: ATIVIDADES,
    console: { entrada: [] },
    metas: [
      {
        id: 'compila', titulo: 'O placar compila',
        passos: [
          'Rode e leia o primeiro erro: o main.swift usa coisas que o Atividades.swift ainda não tem.',
          'Diga que Corrida é uma Atividade: struct Corrida: Atividade.',
          'Escreva struct Desafio: Atividade, com nome e completou: Bool.',
        ],
        feita: ctx => !rodar(ctx).problemas.length,
        motivo: () => naoCompila,
      },
      {
        id: 'resumo', titulo: 'Um resumo só, para o protocolo inteiro',
        passos: [
          'O main.swift chama atividade.resumo(), que nenhum tipo tem.',
          'Escreva extension Atividade { func resumo() -> String { "\\(nome): \\(pontos()) pontos" } } — vale para todo tipo que conforma.',
          'Cada linha sai "Perguntas bíblicas: 70 pontos".',
        ],
        feita: ctx => {
          const r = rodar(ctx);
          const tipos = todosOsTipos(arquivosLidos(ctx));
          const proprios = tipos.filter(t => t.tipo !== 'extension' && t.tipo !== 'protocol' && t.funcoes.some(f => f.nome === 'resumo'));
          return !r.problemas.length && linhas(r.saida).includes('Perguntas bíblicas: 70 pontos') && !proprios.length;
        },
        motivo: ctx => {
          const tipos = todosOsTipos(arquivosLidos(ctx));
          if (tipos.some(t => t.tipo !== 'extension' && t.tipo !== 'protocol' && t.funcoes.some(f => f.nome === 'resumo'))) return 'O resumo() está escrito dentro de um tipo: escreva-o uma vez, na extensão do protocolo.';
          return undefined;
        },
      },
      {
        id: 'corrida', titulo: 'A corrida conta pela colocação',
        passos: [
          'Em Corrida, escreva func pontos() -> Int com um switch na colocação: case 1: 30, case 2: 20, case 3: 10, default: 0.',
          'O placar confere também 1º, 3º e 4º lugares.',
        ],
        feita: ctx => {
          const l = linhas(rodar(ctx, [], { [MAIN]: PLACAR_VARIANTE }).saida);
          return l.includes('A: 30 pontos') && l.includes('B: 10 pontos') && l.includes('C: 0 pontos') && linhas(rodar(ctx).saida).includes('Revezamento: 20 pontos');
        },
        motivo: ctx => `No placar de conferência saiu: ${linhas(rodar(ctx, [], { [MAIN]: PLACAR_VARIANTE }).saida).slice(0, 3).join(' / ') || '(nada)'}.`,
      },
      {
        id: 'desafio', titulo: 'O desafio vale 50 ou nada',
        passos: ['Em Desafio, pontos() devolve completou ? 50 : 0.'],
        feita: ctx => linhas(rodar(ctx).saida).includes('Fogueira: 50 pontos') && linhas(rodar(ctx, [], { [MAIN]: PLACAR_VARIANTE }).saida).includes('D: 0 pontos'),
      },
      {
        id: 'total', titulo: 'O total soma tudo',
        passos: ['Com as três regras certas, o total do placar é 140 pontos.'],
        feita: ctx => linhas(rodar(ctx).saida).includes('Total: 140 pontos') && linhas(rodar(ctx, [], { [MAIN]: PLACAR_VARIANTE }).saida).includes('Total: 60 pontos'),
      },
    ],
  },

  projeto: {
    projeto: 'Clube', arquivos: {}, editaveis: [], abre: '', assistente: true,
    metas: [
      {
        id: 'criou', titulo: 'Criar o projeto Clube, de br.clube',
        passos: [
          'Em Welcome to Xcode, clique em Create New Project.',
          'Escolha iOS e o modelo App, e clique em Next.',
          'Product Name: Clube. Organization Identifier: br.clube. Interface: SwiftUI.',
          'Repare no Bundle Identifier que o Xcode monta: br.clube.Clube. É ele que identifica o app na App Store.',
        ],
        feita: ctx => !!ctx.assistente && ctx.assistente.modelo === 'app' && ctx.assistente.nome === 'Clube' && ctx.assistente.organizacao === 'br.clube' && ctx.assistente.interface === 'SwiftUI',
        motivo: ctx => (ctx.assistente ? `O projeto foi criado como ${identificadorDoPacote(ctx.assistente.organizacao, ctx.assistente.nome)}; a lição pede br.clube.Clube.` : 'Ainda não há projeto.'),
      },
      {
        id: 'rodou', titulo: 'Rodar no simulador',
        passos: [
          'Lá em cima, o destino diz em que aparelho roda: deixe o iPhone 16.',
          'Clique em Run (o triângulo), ou ⌘R. O simulador liga e abre o app.',
        ],
        feita: ctx => ctx.rodadoNoSimulador !== null,
      },
      {
        id: 'saudacao', titulo: 'Trocar o Hello, world! pela saudação do clube',
        passos: [
          'Na ContentView.swift, troque "Hello, world!" por "Bem-vindo ao Clube Pioneiros".',
          'Rode de novo: o simulador mostra o texto novo.',
        ],
        feita: ctx => {
          if (!ctx.rodadoNoSimulador) return false;
          const app = abrir({ ...ctx, arquivos: projetoDaAssinatura(ctx.rodadoNoSimulador) });
          return !!app && temTexto(app, 'Bem-vindo ao Clube Pioneiros');
        },
        motivo: ctx => (!ctx.rodadoNoSimulador ? 'Rode no simulador primeiro.' : 'O app que está no simulador ainda não mostra "Bem-vindo ao Clube Pioneiros": rode depois de mudar.'),
      },
      {
        id: 'console', titulo: 'Escrever no console quando a tela aparece',
        passos: [
          'Depois do .padding() do VStack, acrescente .onAppear { print("O app abriu") }.',
          'Rode: a linha aparece no console, embaixo do editor — é lá que o print de um app vai parar.',
        ],
        feita: ctx => {
          if (!ctx.rodadoNoSimulador) return false;
          const app = abrir({ ...ctx, arquivos: projetoDaAssinatura(ctx.rodadoNoSimulador) });
          return !!app && consoleDe(app).includes('O app abriu');
        },
      },
    ],
  },

  interface: {
    projeto: 'Clube', arquivos: projetoIos(TELA_DO_MODELO, dadosDasUnidades(UNIDADES)), editaveis: [TELA], abre: TELA,
    metas: [
      {
        id: 'titulo', titulo: 'A tela se chama Unidades',
        passos: [
          'Troque o VStack por NavigationStack { List { } }.',
          'Na List, acrescente .navigationTitle("Unidades").',
        ],
        feita: ctx => { const app = abrir(ctx); return !!app && tituloDaBarra(app) === 'Unidades'; },
        motivo: ctx => (abrir(ctx) ? undefined : naoCompilaApp),
      },
      {
        id: 'linhas', titulo: 'Uma linha por unidade, com o nome e quantos membros',
        passos: [
          'Dentro da List, ForEach(unidades) { unidade in ... }: Unidade é Identifiable, então não precisa de id:.',
          'Cada linha mostra o nome e "3 membros": HStack { Text(unidade.nome); Spacer(); Text("\\(unidade.membros.count) membros") }.',
          'A conferência troca o Dados.swift por outras quatro unidades: nada de escrever os nomes à mão.',
        ],
        feita: ctx => {
          for (const [dados, us] of [[dadosDasUnidades(UNIDADES), UNIDADES], [dadosDasUnidades(UNIDADES_VARIANTE), UNIDADES_VARIANTE]] as const) {
            const app = abrir(ctx, { [DADOS]: dados });
            if (!app) return false;
            const ls = linhasDaLista(app);
            if (!us.every(u => ls.some(l => l.includes(u.nome) && l.some(t => t === `${u.membros.length} membros`)))) return false;
          }
          return true;
        },
      },
      {
        id: 'simbolo', titulo: 'Cada linha com o símbolo da unidade',
        passos: [
          'Troque o Text(unidade.nome) por Label(unidade.nome, systemImage: unidade.simbolo).',
          'O nome do símbolo é de SF Symbols, a coleção de ícones do iOS.',
        ],
        feita: ctx => {
          const app = abrir(ctx, { [DADOS]: dadosDasUnidades(UNIDADES_VARIANTE) });
          return !!app && UNIDADES_VARIANTE.every(u => simbolosDaTela(app).includes(u.simbolo));
        },
      },
      {
        id: 'detalhe', titulo: 'Tocar a unidade abre os membros dela',
        passos: [
          'Embrulhe a linha num NavigationLink { Detalhe(unidade: unidade) } label: { ...a linha... }.',
          'Escreva struct Detalhe: View com let unidade: Unidade, e no body uma List(unidade.membros, id: \\.self) { Text($0) }.',
          'Na List do detalhe, .navigationTitle(unidade.nome).',
        ],
        feita: ctx => {
          const app = abrir(ctx, { [DADOS]: dadosDasUnidades(UNIDADES_VARIANTE) });
          if (!app) return false;
          const u = UNIDADES_VARIANTE[2];
          if (!tocarTexto(app, u.nome, 'NavigationLink')) return false;
          return tituloDaBarra(app) === u.nome && u.membros.every(m => temTexto(app, m)) && app.podeVoltar;
        },
      },
    ],
  },

  estado: {
    projeto: 'Clube', arquivos: projetoIos(CHAMADA, dadosDosMembros(MEMBROS)), editaveis: [TELA], abre: TELA,
    metas: [
      {
        id: 'conta', titulo: 'Marcar presença muda a contagem',
        passos: [
          'Rode e leia o erro: a ContentView é uma estrutura, e o body não pode mudar presentes.',
          'Ponha @State private na frente de var presentes: o valor passa a morar fora da estrutura, e mudar redesenha.',
          'Rode, marque dois membros, e veja a contagem parada em zero: cada linha tem o próprio @State presente, e a ContentView nunca fica sabendo.',
          'Na LinhaDaChamada, troque @State private var presente = false por @Binding var presente: Bool.',
          'Na ContentView, passe a ligação: LinhaDaChamada(nome: membros[i], presente: $presentes[i]).',
        ],
        feita: ctx => {
          const app = abrir(ctx);
          if (!app) return false;
          alternarTexto(app, MEMBROS[0]);
          alternarTexto(app, MEMBROS[2]);
          return temTexto(app, 'Presentes: 2');
        },
        motivo: ctx => {
          const app = abrir(ctx);
          if (!app) return naoCompilaApp;
          alternarTexto(app, MEMBROS[0]);
          alternarTexto(app, MEMBROS[2]);
          return `Depois de marcar ${MEMBROS[0]} e ${MEMBROS[2]}, a tela diz: ${app.textos().find(t => t.startsWith('Presentes')) ?? '(sem contagem)'}.`;
        },
      },
      {
        id: 'limpa', titulo: 'Limpar chamada desmarca todo mundo',
        passos: ['Com o @Binding, mudar presentes na ContentView muda as chaves das linhas também.'],
        feita: ctx => {
          const app = abrir(ctx);
          if (!app) return false;
          alternarTexto(app, MEMBROS[1]);
          alternarTexto(app, MEMBROS[3]);
          if (!temTexto(app, 'Presentes: 2')) return false;
          tocarTexto(app, 'Limpar chamada');
          const chaves = nosDe(app.arvore()).filter(n => n.tipo === 'Toggle');
          return temTexto(app, 'Presentes: 0') && chaves.length === MEMBROS.length && chaves.every(c => !c.props.ligado);
        },
      },
      {
        id: 'resumo', titulo: 'A tela de resumo aparece e some no console',
        passos: [
          'Na segunda Section, acrescente NavigationLink("Ver resumo") { Resumo(presentes: presentes.filter { $0 }.count) }.',
          'Escreva struct Resumo: View com let presentes: Int, mostrando Text("\\(presentes) presentes").',
          'No Resumo, .onAppear { print("Resumo apareceu") } e .onDisappear { print("Resumo sumiu") }.',
          'Abra o resumo e volte: as duas linhas saem no console, nessa ordem.',
        ],
        feita: ctx => {
          const app = abrir(ctx);
          if (!app) return false;
          alternarTexto(app, MEMBROS[0]);
          if (!tocarTexto(app, 'Ver resumo', 'NavigationLink')) return false;
          const abriu = temTexto(app, '1 presentes');
          app.voltar();
          const c = consoleDe(app);
          return abriu && c.indexOf('Resumo apareceu') >= 0 && c.indexOf('Resumo sumiu') > c.indexOf('Resumo apareceu');
        },
      },
      {
        id: 'sobrevive', titulo: 'A chamada sobrevive a girar, ao início e ao resumo',
        passos: [
          'Marque alguém, gire o iPhone, vá para o início e volte, abra o resumo e volte: a marca continua.',
          'O @State vive enquanto a tela ocupa o mesmo lugar e o app não é encerrado.',
        ],
        feita: ctx => {
          const app = abrir(ctx);
          if (!app) return false;
          alternarTexto(app, MEMBROS[1]);
          app.girar();
          app.inicio();
          app.abrir();
          if (estado(app) !== 'aberto') return false;
          if (tocarTexto(app, 'Ver resumo', 'NavigationLink')) app.voltar();
          return temTexto(app, 'Presentes: 1');
        },
      },
      {
        id: 'variante', titulo: 'Funciona com qualquer número de membros',
        passos: ['A conferência troca o Dados.swift por cinco membros: use membros.count, e não um 4 escrito à mão.'],
        feita: ctx => {
          const app = abrir(ctx, { [DADOS]: dadosDosMembros(MEMBROS_VARIANTE) });
          if (!app) return false;
          for (const m of MEMBROS_VARIANTE) alternarTexto(app, m);
          return temTexto(app, `Presentes: ${MEMBROS_VARIANTE.length}`);
        },
      },
    ],
  },

  final: {
    projeto: 'Clube', arquivos: projetoIos(APLICATIVO, dadosDoPlacar(PLACAR_UNIDADES)), editaveis: [TELA], abre: TELA,
    metas: [
      {
        id: 'lista', titulo: 'Uma linha por unidade, com os pontos',
        passos: [
          'Guarde os pontos num @State: @State private var pontos = Array(repeating: 0, count: unidadesDaGincana.count).',
          'Na List, ForEach(unidadesDaGincana.indices, id: \\.self) { i in ... } com Text("\\(unidadesDaGincana[i]) — \\(pontos[i]) pontos").',
          'A conferência troca o Dados.swift por quatro unidades.',
        ],
        feita: ctx => [PLACAR_UNIDADES, PLACAR_UNIDADES_VARIANTE].every(us => {
          const app = abrir(ctx, { [DADOS]: dadosDoPlacar(us) });
          return !!app && us.every(u => temTexto(app, `${u} — 0 pontos`));
        }),
        motivo: ctx => (abrir(ctx) ? undefined : naoCompilaApp),
      },
      {
        id: 'somar', titulo: 'O +10 de cada linha soma na unidade dela',
        passos: ['Em cada linha, Button("+10") { pontos[i] += 10 }, depois de um Spacer().'],
        feita: ctx => {
          const app = abrir(ctx, { [DADOS]: dadosDoPlacar(PLACAR_UNIDADES_VARIANTE) });
          if (!app) return false;
          const botoes = app.tocaveis().filter(t => t.texto === '+10');
          if (botoes.length !== PLACAR_UNIDADES_VARIANTE.length) return false;
          app.tocar(botoes[2].id);
          app.tocar(app.tocaveis().filter(t => t.texto === '+10')[2].id);
          return temTexto(app, `${PLACAR_UNIDADES_VARIANTE[2]} — 20 pontos`) && temTexto(app, `${PLACAR_UNIDADES_VARIANTE[0]} — 0 pontos`);
        },
      },
      {
        id: 'lider', titulo: 'O líder, ou ninguém ainda',
        passos: [
          'Em cima da lista, um Text com o líder. Quem tem mais pontos: pontos.indices.max(by: { pontos[$0] < pontos[$1] }) — devolve um opcional.',
          'Ninguém lidera com zero pontos: if let i = ..., pontos[i] > 0 { "Líder: \\(unidadesDaGincana[i])" } else { "Líder: ninguém ainda" }.',
        ],
        feita: ctx => {
          const app = abrir(ctx, { [DADOS]: dadosDoPlacar(PLACAR_UNIDADES_VARIANTE) });
          if (!app || !temTexto(app, 'Líder: ninguém ainda')) return false;
          app.tocar(app.tocaveis().filter(t => t.texto === '+10')[3].id);
          return temTexto(app, `Líder: ${PLACAR_UNIDADES_VARIANTE[3]}`);
        },
      },
      {
        id: 'zerar', titulo: 'Zerar pergunta antes',
        passos: [
          'Um @State private var confirmando = false, e Button("Zerar placar") { confirmando = true }.',
          'Na List, .alert("Zerar o placar?", isPresented: $confirmando) { Button("Zerar") { ... } ; Button("Cancelar") { } }.',
          'Cancelar fecha sem mudar nada; Zerar volta todo mundo a zero.',
        ],
        feita: ctx => {
          const app = abrir(ctx);
          if (!app) return false;
          const mais = () => app.tocaveis().filter(t => t.texto === '+10');
          if (!mais().length) return false;
          app.tocar(mais()[0].id);
          if (!tocarTexto(app, 'Zerar placar')) return false;
          if (!app.tocaveis().some(t => t.texto === 'Cancelar')) return false;
          tocarTexto(app, 'Cancelar');
          if (!temTexto(app, `${PLACAR_UNIDADES[0]} — 10 pontos`)) return false;
          tocarTexto(app, 'Zerar placar');
          const zerar = app.tocaveis().find(t => t.texto === 'Zerar');
          if (!zerar) return false;
          app.tocar(zerar.id);
          return temTexto(app, `${PLACAR_UNIDADES[0]} — 0 pontos`);
        },
      },
      {
        id: 'sobrevive', titulo: 'O placar sobrevive a girar e ao início',
        passos: ['Some pontos, gire o iPhone, vá para o início e volte ao app: o placar continua.'],
        feita: ctx => {
          const app = abrir(ctx);
          if (!app) return false;
          const mais = app.tocaveis().filter(t => t.texto === '+10');
          if (!mais.length) return false;
          app.tocar(mais[1].id);
          app.girar();
          app.inicio();
          app.abrir();
          return temTexto(app, `${PLACAR_UNIDADES[1]} — 10 pontos`);
        },
      },
    ],
  },
};

export function contextoInicial(licao: LicaoDaCcMb004): ContextoDoXcode {
  return { arquivos: LICOES_DA_CC_MB004[licao].arquivos, rodadoNoSimulador: null, assistente: null };
}

export { PRODUTO, arquivoDaTela };
export type { Instr };

/**
 * O projeto em que um exemplo da teoria roda: o app do modelo e o exemplo no
 * lugar da `ContentView.swift`. O exemplo escreve a tela, e não o `@main`,
 * porque é a tela que a lição mostra — o ponto de entrada é sempre o mesmo, e
 * repeti-lo em cada exemplo esconderia o que muda.
 */
export function projetoDoExemplo(codigo: string): Record<string, string> {
  return { [APP]: appDoProjeto(PRODUTO), [TELA]: codigo };
}
