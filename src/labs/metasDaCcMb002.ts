import { AppFlutter, compilarFlutter, type Aparelho, type Disco, type NoDaArvore, type NoDeTela } from './appFlutter';
import { dependenciasDoPubspec, type PastaDart } from './dartSimulado';
import { MEMBROS } from './chamadaDoClube';
import { feriadosDoAno } from './brasilApiGuardada';

/**
 * Os dez laboratórios da CC-MB002.
 *
 * ── Um projeto do Flutter, de verdade ────────────────────────────────────
 * Cada um abre o arranjo que o `flutter create` deixa: o `pubspec.yaml` e o
 * `lib/main.dart`, e às vezes um `lib/dados.dart` com o que a tela mostra,
 * só de leitura. O `pubspec.yaml` só se escreve nas lições que pedem pacote
 * do pub — declarar a dependência é metade do requisito 4.5 e do 4.6, e
 * quem importa sem declarar recebe o erro que o `flutter run` dá.
 *
 * ── A tarefa se confere rodando o aplicativo ─────────────────────────────
 * É a regra da CC-FE004 e da CC-FE006: cada meta abre o aplicativo do zero
 * (`AppFlutter`), toca, digita, gira, fecha e reabre, deixa o tempo passar,
 * e lê o que ficou na tela. Há muitos programas certos para a mesma tela, e
 * o que se confere é a tela.
 *
 * A **variante** troca o `lib/dados.dart` antes de abrir: quem escreveu as
 * três unidades à mão acerta a lição e erra a de quatro; quem escreveu o
 * nome da especialidade no detalhe erra quando se toca em outra.
 *
 * ── Cada laboratório tem a sua armadilha, e ela acontece de verdade ──────
 * O placar que muda a variável sem `setState` e não muda a tela; o
 * cronômetro que cria um temporizador a cada `build` e passa a contar cada
 * vez mais depressa; a `ListView` dentro de uma `Column`, com a mensagem
 * mais conhecida do Flutter; o pacote importado sem estar no `pubspec`.
 * Nenhuma é inventada pela plataforma: saem do hospedeiro rodando o
 * programa, como sairiam no aparelho.
 */

export type LicaoDaCcMb002 =
  | 'primeiro' | 'arvore' | 'layout' | 'estado' | 'ciclo'
  | 'navegacao' | 'lista' | 'api' | 'disco' | 'instalavel';

export interface TerminalDoFlutter {
  /** A pasta de quando o APK foi gerado, ou `null` se não foi. */
  apk: string | null;
  /** A pasta do APK instalado no emulador. */
  instalado: string | null;
  /** O aplicativo instalado foi aberto pelo ícone, depois de instalado. */
  abertoInstalado: boolean;
}

export interface ContextoDoFlutter {
  pasta: PastaDart;
  /** Os aparelhos em que a pasta de agora rodou. */
  aparelhosRodados: Set<Aparelho>;
  /** O inspetor de widgets foi aberto com a pasta de agora rodando. */
  inspetorAberto: boolean;
  terminal: TerminalDoFlutter;
}

export interface MetaDeFlutter {
  id: string;
  titulo: string;
  passos: string[];
  feita: (ctx: ContextoDoFlutter) => boolean;
  motivo?: (ctx: ContextoDoFlutter) => string | undefined;
}

export interface DefinicaoDaLicaoDeFlutter {
  projeto: string;
  arquivos: PastaDart;
  editaveis: string[];
  abre: string;
  /** A lição tem terminal, para o `flutter build apk` e o `flutter install`. */
  terminal?: boolean;
  metas: MetaDeFlutter[];
}

/** A assinatura de uma pasta: o que o APK e o "rodou nos dois" guardam. */
export const assinaturaDaPasta = (p: PastaDart) => JSON.stringify(Object.keys(p).sort().map(k => [k, p[k]]));

/* ────────────────────────────────────────────────────────────────────────
   Ferramentas das metas
   ──────────────────────────────────────────────────────────────────────── */

export const compila = (ctx: ContextoDoFlutter) => compilarFlutter(ctx.pasta).ok;

/** O aplicativo aberto do zero, com a pasta de agora (ou a variante). */
export function abrir(ctx: ContextoDoFlutter, opcoes: { dados?: string; disco?: Disco; rede?: boolean } = {}): AppFlutter | null {
  if (!compila(ctx)) return null;
  const pasta = opcoes.dados === undefined ? ctx.pasta : { ...ctx.pasta, 'lib/dados.dart': opcoes.dados };
  const app = new AppFlutter(pasta, { disco: opcoes.disco, rede: opcoes.rede });
  return app.rodando ? app : null;
}

const filhosDe = (n: NoDeTela): NoDeTela[] =>
  Object.values(n.filhos).flatMap(f => (Array.isArray(f) ? f : f ? [f] : []));

/** Todos os nós de baixo de `n`, ele incluído. */
export function nosDe(n: NoDeTela | null): NoDeTela[] {
  if (!n) return [];
  return [n, ...filhosDe(n).flatMap(nosDe)];
}

const textosDe = (n: NoDeTela | null) => nosDe(n).filter(x => x.tipo === 'Text').map(x => x.props.texto as string);

/** O título da barra do alto da tela de cima. */
export function tituloDaBarra(app: AppFlutter): string | null {
  const barra = app.nos('AppBar')[0];
  if (!barra) return null;
  return textosDe(barra.filhos.title as NoDeTela | null)[0] ?? null;
}

/** Os textos da tela de cima, fora a barra do alto. */
export function textosDoCorpo(app: AppFlutter): string[] {
  const corpo = app.nos('Scaffold')[0];
  const raiz = corpo ? (corpo.filhos.body as NoDeTela | null) : app.arvore();
  return textosDe(raiz);
}

function tocarOnde(app: AppFlutter, teste: (t: { tipo: string; texto: string }) => boolean): boolean {
  const alvo = app.tocaveis().find(teste);
  if (!alvo) return false;
  app.tocar(alvo.id);
  return true;
}

export const tocarTexto = (app: AppFlutter, texto: string) => tocarOnde(app, t => t.texto.includes(texto));

const errosDoConsole = (app: AppFlutter) => app.console.filter(l => l.tipo === 'erro').map(l => l.texto);
const saidaDoConsole = (app: AppFlutter) => app.console.filter(l => l.tipo === 'saida').map(l => l.texto);

function acharNaArvore(n: NoDaArvore | null, teste: (x: NoDaArvore) => boolean): NoDaArvore[] {
  if (!n) return [];
  return [...(teste(n) ? [n] : []), ...n.filhos.flatMap(f => acharNaArvore(f, teste))];
}

/** O primeiro widget do Flutter debaixo de `n`, pulando os do programa. */
function primeiroDoFlutter(n: NoDaArvore): NoDaArvore | null {
  for (const f of n.filhos) {
    if (!f.doPrograma) return f;
    const x = primeiroDoFlutter(f);
    if (x) return x;
  }
  return null;
}

const PUBSPEC = (extras: string[] = []) => `name: clube
description: Um aplicativo do Clube Pioneiros.
publish_to: 'none'
version: 1.0.0+1

environment:
  sdk: '>=3.5.0 <4.0.0'

dependencies:
  flutter:
    sdk: flutter
${extras.map(e => `  ${e}\n`).join('')}
flutter:
  uses-material-design: true
`;

export const PUBSPEC_SIMPLES = PUBSPEC();
export const PUBSPEC_COM = (pacotes: string[]) => PUBSPEC(pacotes);

const VERSOES: Record<string, string> = { http: 'http: ^1.2.2', shared_preferences: 'shared_preferences: ^2.3.2' };
const declarou = (ctx: ContextoDoFlutter, pacote: string) => dependenciasDoPubspec(ctx.pasta['pubspec.yaml'] ?? '').has(pacote);
export const linhaDoPacote = (pacote: string) => VERSOES[pacote];

/* ────────────────────────────────────────────────────────────────────────
   Os dados das lições
   ──────────────────────────────────────────────────────────────────────── */

const textoDart = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

export const UNIDADES = [
  { nome: 'Águia', conselheiro: 'Tia Rute', pontos: 120 },
  { nome: 'Falcão', conselheiro: 'Tio Márcio', pontos: 95 },
  { nome: 'Tucano', conselheiro: 'Tia Lúcia', pontos: 110 },
];
const UNIDADES_DA_VARIANTE = [
  { nome: 'Arara', conselheiro: 'Tio Samuel', pontos: 88 },
  { nome: 'Jaguar', conselheiro: 'Tia Cleide', pontos: 102 },
  { nome: 'Onça', conselheiro: 'Tio Ronaldo', pontos: 76 },
  { nome: 'Lobo', conselheiro: 'Tia Marta', pontos: 91 },
];
const dadosDasUnidades = (us: typeof UNIDADES) => `// As unidades do clube, como a secretaria as manda.

class Unidade {
  final String nome;
  final String conselheiro;
  final int pontos;
  const Unidade(this.nome, this.conselheiro, this.pontos);
}

const unidades = [
${us.map(u => `  Unidade(${textoDart(u.nome)}, ${textoDart(u.conselheiro)}, ${u.pontos}),`).join('\n')}
];
`;

export const ESPECIALIDADES = [
  { nome: 'Internet', area: 'Ciência e Tecnologia', requisitos: 10 },
  { nome: 'Arte de Acampar', area: 'Atividades Recreativas', requisitos: 12 },
  { nome: 'Primeiros Socorros', area: 'Saúde e Ciência', requisitos: 9 },
];
const ESPECIALIDADES_DA_VARIANTE = [
  { nome: 'Nós e Amarras', area: 'Atividades Recreativas', requisitos: 11 },
  { nome: 'Astronomia', area: 'Estudos da Natureza', requisitos: 14 },
  { nome: 'Culinária', area: 'Habilidades Domésticas', requisitos: 8 },
];
const dadosDasEspecialidades = (es: typeof ESPECIALIDADES) => `// As especialidades que o clube oferece neste semestre.

class Especialidade {
  final String nome;
  final String area;
  final int requisitos;
  const Especialidade(this.nome, this.area, this.requisitos);
}

const especialidades = [
${es.map(e => `  Especialidade(${textoDart(e.nome)}, ${textoDart(e.area)}, ${e.requisitos}),`).join('\n')}
];
`;

const dadosDosMembros = (ms: { nome: string; unidade: string }[]) => `// Os membros do clube, da chamada da secretaria.

class Membro {
  final String nome;
  final String unidade;
  const Membro(this.nome, this.unidade);
}

const membros = [
${ms.map(m => `  Membro(${textoDart(m.nome)}, ${textoDart(m.unidade)}),`).join('\n')}
];
`;
export const MEMBROS_DA_LISTA = MEMBROS.map(m => ({ nome: m.nome, unidade: m.unidade }));
const MEMBROS_DA_VARIANTE = MEMBROS_DA_LISTA.slice(0, 5);

export const ATIVIDADES = ['Acampamento de Inverno', 'Caminhada ecológica', 'Culto jovem'];

/* ────────────────────────────────────────────────────────────────────────
   As dez lições
   ──────────────────────────────────────────────────────────────────────── */

const PRIMEIRO = `import 'package:flutter/material.dart';

// O primeiro aplicativo
//
// Este é um aplicativo Flutter inteiro: o main chama runApp, e o widget
// MeuApp descreve a tela. Execute e veja-o no celular ao lado.
//
// Depois:
//   1. troque o título da barra do alto para: Clube Pioneiros
//   2. troque o texto do meio da tela para: Bem-vindo, desbravador!
//   3. escreva no console, com print, antes do runApp:
//        O Dart roda, o Flutter desenha.
//   4. rode no Android e no iPhone: é o mesmo código, compilado para cada um.

void main() {
  runApp(const MeuApp());
}

class MeuApp extends StatelessWidget {
  const MeuApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      home: Scaffold(
        appBar: AppBar(title: const Text('Meu aplicativo')),
        body: const Center(
          child: Text('Olá, mundo'),
        ),
      ),
    );
  }
}
`;

const ARVORE = `import 'package:flutter/material.dart';

// A árvore da ficha
//
// Monte, no body, esta árvore de widgets:
//
//     Center
//     └── Column
//         ├── Icon(Icons.hiking, size: 64)
//         ├── Text('Davi Souza')
//         └── Text('Unidade Falcão')
//
// Depois, tire a Column para um widget seu, chamado FichaDoMembro, e use-o
// no lugar dela. Por último, abra o inspetor de widgets (o botão de árvore,
// em cima do celular) e encontre a FichaDoMembro na árvore inteira.

void main() => runApp(const MeuApp());

class MeuApp extends StatelessWidget {
  const MeuApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      home: Scaffold(
        appBar: AppBar(title: const Text('Ficha')),
        body: const Text('Davi Souza'),
      ),
    );
  }
}
`;

const LAYOUT = `import 'package:flutter/material.dart';
import 'dados.dart';

// O quadro das unidades
//
// Os dados das unidades estão em lib/dados.dart. Monte uma tela com um
// cartão por unidade, um embaixo do outro (uma Column), e cada cartão assim,
// lado a lado (uma Row):
//
//     [ícone]  Águia           120 pts
//              Tia Rute
//
// - o ícone é Icon(Icons.flag);
// - o nome e o conselheiro ficam um em cima do outro (outra Column);
// - essa Column vai num Expanded, para os pontos ficarem na ponta direita;
// - os pontos são um Text com o número e " pts".
//
// Monte os cartões a partir da lista unidades — e não escrevendo cada um.

void main() => runApp(const MeuApp());

class MeuApp extends StatelessWidget {
  const MeuApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      home: Scaffold(
        appBar: AppBar(title: const Text('Unidades')),
        body: const Column(
          children: [
            Text('Quadro de pontos'),
          ],
        ),
      ),
    );
  }
}
`;

const ESTADO = `import 'package:flutter/material.dart';

// O placar da gincana
//
// Toque no botão +: o número da tela não muda. Mas o console mostra a conta
// subindo. Descubra por quê, e conserte — o placar precisa ser um widget
// com estado.
//
// Depois:
//   - acrescente um botão Zerar (um ElevatedButton com o texto Zerar), que
//     volta o placar para 0;
//   - tire o título para um widget sem estado, TituloDaGincana, que recebe
//     o nome da gincana pelo construtor e o mostra num Text.

void main() => runApp(MaterialApp(home: Placar()));

class Placar extends StatelessWidget {
  Placar({super.key});

  int pontos = 0;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Gincana da Primavera')),
      body: Center(
        child: Text('$pontos', style: const TextStyle(fontSize: 64)),
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: () {
          pontos++;
          print('pontos: $pontos');
        },
        child: const Icon(Icons.add),
      ),
    );
  }
}
`;

const CICLO = `import 'dart:async';
import 'package:flutter/material.dart';

// O cronômetro da prova
//
// A chave liga e desliga o cronômetro. Do jeito que está, ele conta cada vez
// mais depressa — e, desligado, continua tentando contar: veja o console.
//
// Conserte:
//   - o temporizador começa no initState, uma vez só;
//   - e é cancelado no dispose, quando o cronômetro sai da tela.
// E escreva no console, com print, as palavras initState, build e dispose,
// cada uma no método de mesmo nome do cronômetro.

void main() => runApp(const MaterialApp(home: Prova()));

class Prova extends StatefulWidget {
  const Prova({super.key});

  @override
  State<Prova> createState() => _ProvaState();
}

class _ProvaState extends State<Prova> {
  bool mostrar = true;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Prova de nós')),
      body: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Text('Mostrar cronômetro'),
              Switch(
                value: mostrar,
                onChanged: (v) => setState(() => mostrar = v),
              ),
            ],
          ),
          if (mostrar) const Cronometro(),
        ],
      ),
    );
  }
}

class Cronometro extends StatefulWidget {
  const Cronometro({super.key});

  @override
  State<Cronometro> createState() => _CronometroState();
}

class _CronometroState extends State<Cronometro> {
  int segundos = 0;

  @override
  Widget build(BuildContext context) {
    Timer.periodic(const Duration(seconds: 1), (t) {
      setState(() => segundos++);
    });
    return Text('$segundos s', style: const TextStyle(fontSize: 48));
  }
}
`;

const NAVEGACAO = `import 'package:flutter/material.dart';
import 'dados.dart';

// As especialidades do semestre
//
// Tocar numa especialidade da lista precisa abrir a tela Detalhe, e o
// Detalhe precisa mostrar a especialidade que foi tocada: o nome na barra do
// alto e, no meio, quantos requisitos ela tem ("10 requisitos").
//
// No Detalhe, um botão Concluir volta para a lista devolvendo true, e a
// lista marca a especialidade concluída com Icon(Icons.check_circle) no
// trailing do ListTile.

void main() => runApp(const MaterialApp(home: Lista()));

class Lista extends StatefulWidget {
  const Lista({super.key});

  @override
  State<Lista> createState() => _ListaState();
}

class _ListaState extends State<Lista> {
  final concluidas = <String>{};

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Especialidades')),
      body: ListView(
        children: [
          for (final e in especialidades)
            ListTile(
              title: Text(e.nome),
              subtitle: Text(e.area),
              onTap: () {},
            ),
        ],
      ),
    );
  }
}

class Detalhe extends StatelessWidget {
  const Detalhe({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Detalhe')),
      body: const Center(child: Text('Requisitos')),
    );
  }
}
`;

const LISTA = `import 'package:flutter/material.dart';
import 'dados.dart';

// Os membros do clube
//
// Execute: a tela mostra um erro em vez da lista. Leia a mensagem no console
// e conserte. Depois:
//   - troque a ListView de filhos escritos por uma ListView.builder, que
//     monta cada ListTile a partir da lista membros;
//   - deitado (em paisagem), mostre os membros numa grade de duas colunas
//     (GridView.count), e em pé continue a lista.

void main() => runApp(const MaterialApp(home: Membros()));

class Membros extends StatelessWidget {
  const Membros({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Membros')),
      body: Column(
        children: [
          Text('\${membros.length} membros'),
          ListView(
            children: [
              for (final m in membros)
                ListTile(title: Text(m.nome), subtitle: Text(m.unidade)),
            ],
          ),
        ],
      ),
    );
  }
}
`;

const API = `import 'package:flutter/material.dart';

// Os feriados do ano
//
// Busque os feriados de 2026 na BrasilAPI, neste endereço:
//
//     https://brasilapi.com.br/api/feriados/v1/2026
//
// - o pacote http precisa estar declarado no pubspec.yaml;
// - enquanto a resposta não chega, a tela mostra um CircularProgressIndicator;
// - quando chega, um ListTile por feriado, com o nome e a data;
// - sem conexão (desligue a rede no botão em cima do celular), a tela mostra
//   uma mensagem — e não fica girando para sempre.

void main() => runApp(const MaterialApp(home: Feriados()));

class Feriados extends StatefulWidget {
  const Feriados({super.key});

  @override
  State<Feriados> createState() => _FeriadosState();
}

class _FeriadosState extends State<Feriados> {
  List<dynamic> feriados = [];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Feriados de 2026')),
      body: ListView.builder(
        itemCount: feriados.length,
        itemBuilder: (context, i) => ListTile(
          title: Text(feriados[i]['name']),
          subtitle: Text(feriados[i]['date']),
        ),
      ),
    );
  }
}
`;

const DISCO = `import 'package:flutter/material.dart';

// A ficha que não se perde
//
// Guarde o nome e a chave de avisos no aparelho, com o pacote
// shared_preferences, quando a pessoa tocar em Salvar — e leia os dois de
// volta no initState, para continuarem lá depois de fechar o aplicativo
// (o botão Fechar o app, em cima do celular) e abrir de novo.
//
// O pacote precisa estar declarado no pubspec.yaml.

void main() => runApp(const MaterialApp(home: Ficha()));

class Ficha extends StatefulWidget {
  const Ficha({super.key});

  @override
  State<Ficha> createState() => _FichaState();
}

class _FichaState extends State<Ficha> {
  final nome = TextEditingController();
  bool avisos = false;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Minha ficha')),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          children: [
            TextField(
              controller: nome,
              decoration: const InputDecoration(labelText: 'Seu nome'),
            ),
            Row(
              children: [
                const Expanded(child: Text('Avisos da unidade')),
                Switch(
                  value: avisos,
                  onChanged: (v) => setState(() => avisos = v),
                ),
              ],
            ),
            ElevatedButton(
              onPressed: () {},
              child: const Text('Salvar'),
            ),
          ],
        ),
      ),
    );
  }
}
`;

const INSTALAVEL = `import 'package:flutter/material.dart';

// O aplicativo do clube
//
// Este aplicativo tem duas telas: a agenda e o detalhe de cada atividade.
// Termine-o:
//   1. uma terceira tela, Perfil, aberta por um IconButton(Icons.person) nas
//      actions da barra da agenda — com o que você quiser mostrar nela;
//   2. a chave "Vou participar" do detalhe guardada no aparelho, com o
//      shared_preferences, para continuar marcada depois de fechar o app;
//   3. no terminal, gere o instalável: flutter build apk
//   4. instale no emulador (flutter install) e abra o aplicativo instalado.

void main() => runApp(const MaterialApp(home: Agenda()));

const atividades = ['Acampamento de Inverno', 'Caminhada ecológica', 'Culto jovem'];

class Agenda extends StatelessWidget {
  const Agenda({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Agenda do clube')),
      body: ListView(
        children: [
          for (final a in atividades)
            ListTile(
              title: Text(a),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => Navigator.push(
                context,
                MaterialPageRoute(builder: (context) => Atividade(nome: a)),
              ),
            ),
        ],
      ),
    );
  }
}

class Atividade extends StatefulWidget {
  final String nome;
  const Atividade({super.key, required this.nome});

  @override
  State<Atividade> createState() => _AtividadeState();
}

class _AtividadeState extends State<Atividade> {
  bool vou = false;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(widget.nome)),
      body: Row(
        children: [
          const Expanded(child: Text('Vou participar')),
          Switch(value: vou, onChanged: (v) => setState(() => vou = v)),
        ],
      ),
    );
  }
}
`;

/* ────────────────────────────────────────────────────────────────────────
   As metas
   ──────────────────────────────────────────────────────────────────────── */

const naoCompila = 'O programa não compila: execute e leia o erro no console.';

function metasDoPrimeiro(): MetaDeFlutter[] {
  return [
    {
      id: 'tituloDoClube',
      titulo: 'A barra do alto diz Clube Pioneiros',
      passos: ['No AppBar, troque o texto do title para Clube Pioneiros.', 'Execute de novo e confira a barra.'],
      feita: ctx => { const app = abrir(ctx); return !!app && tituloDaBarra(app) === 'Clube Pioneiros'; },
      motivo: ctx => (compila(ctx) ? undefined : naoCompila),
    },
    {
      id: 'boasVindas',
      titulo: 'O meio da tela diz Bem-vindo, desbravador!',
      passos: ['No body, o Text dentro do Center: troque Olá, mundo por Bem-vindo, desbravador!'],
      feita: ctx => { const app = abrir(ctx); return !!app && textosDoCorpo(app).includes('Bem-vindo, desbravador!'); },
    },
    {
      id: 'printNoConsole',
      titulo: 'O console diz: O Dart roda, o Flutter desenha.',
      passos: ["No main, antes do runApp, escreva print('O Dart roda, o Flutter desenha.');", 'O print é do Dart: a frase sai no console, e não na tela.'],
      feita: ctx => { const app = abrir(ctx); return !!app && saidaDoConsole(app).includes('O Dart roda, o Flutter desenha.'); },
    },
    {
      id: 'doisAparelhos',
      titulo: 'O mesmo código rodou no Android e no iPhone',
      passos: ['Em cima do celular, escolha Android e clique em Executar.', 'Escolha iPhone e clique em Executar de novo — sem mudar uma linha.'],
      feita: ctx => compila(ctx) && ctx.aparelhosRodados.has('android') && ctx.aparelhosRodados.has('iphone'),
    },
  ];
}

function metasDaArvore(): MetaDeFlutter[] {
  return [
    {
      id: 'centroComColuna',
      titulo: 'O body é um Center com uma Column dentro',
      passos: ['Troque o body por Center(child: Column(children: [...])).', 'O Center centraliza; a Column empilha o que vai dentro dela.'],
      feita: ctx => {
        const app = abrir(ctx);
        return !!app && acharNaArvore(app.inspetor(), n => n.classe === 'Center').some(n => primeiroDoFlutter(n)?.classe === 'Column');
      },
      motivo: ctx => (compila(ctx) ? undefined : naoCompila),
    },
    {
      id: 'tresNaColuna',
      titulo: 'Na Column: o ícone, Davi Souza e Unidade Falcão',
      passos: ["Dentro da Column, nesta ordem: const Icon(Icons.hiking, size: 64), const Text('Davi Souza') e const Text('Unidade Falcão')."],
      feita: ctx => {
        const app = abrir(ctx);
        if (!app) return false;
        return app.nos('Column').some(c => {
          const fs = nosDe(c);
          const textos = fs.filter(x => x.tipo === 'Text').map(x => x.props.texto);
          return fs.some(x => x.tipo === 'Icon' && x.props.icone === 'hiking') && textos.includes('Davi Souza') && textos.includes('Unidade Falcão');
        });
      },
    },
    {
      id: 'widgetProprio',
      titulo: 'A Column mora num widget seu, FichaDoMembro',
      passos: [
        'Escreva class FichaDoMembro extends StatelessWidget, com o construtor const FichaDoMembro({super.key}).',
        'No build dela, devolva a Column.',
        'No body, use Center(child: FichaDoMembro()).',
      ],
      feita: ctx => {
        const app = abrir(ctx);
        return !!app && acharNaArvore(app.inspetor(), n => n.classe === 'FichaDoMembro' && n.doPrograma).some(n => primeiroDoFlutter(n)?.classe === 'Column');
      },
    },
    {
      id: 'abriuInspetor',
      titulo: 'O inspetor mostrou a árvore inteira',
      passos: ['Com o programa rodando, clique no botão Inspetor, em cima do celular.', 'Repare que a árvore tem bem mais widgets do que você escreveu: MaterialApp, Scaffold, AppBar...'],
      feita: ctx => compila(ctx) && ctx.inspetorAberto,
    },
  ];
}

/** As linhas de cartão de unidade: cada `Row` que tem o nome de uma unidade. */
function cartoes(app: AppFlutter, nomes: string[]) {
  return app.nos('Row').filter(r => textosDe(r).some(t => nomes.includes(t)));
}

function metasDoLayout(): MetaDeFlutter[] {
  const comVariante = (ctx: ContextoDoFlutter, fazer: (app: AppFlutter, us: typeof UNIDADES) => boolean) => {
    for (const [dados, us] of [[undefined, UNIDADES], [dadosDasUnidades(UNIDADES_DA_VARIANTE), UNIDADES_DA_VARIANTE]] as const) {
      const app = abrir(ctx, { dados });
      if (!app || !fazer(app, us as typeof UNIDADES)) return false;
    }
    return true;
  };
  return [
    {
      id: 'umCartaoPorUnidade',
      titulo: 'Um cartão (Row) por unidade, um embaixo do outro',
      passos: [
        'No body, uma Column com os cartões: children: [for (final u in unidades) Row(children: [...])].',
        'O for dentro da lista monta um cartão por unidade — se a secretaria mandar quatro, saem quatro.',
      ],
      feita: ctx => comVariante(ctx, (app, us) => cartoes(app, us.map(u => u.nome)).length === us.length),
      motivo: ctx => (compila(ctx) ? undefined : naoCompila),
    },
    {
      id: 'nomeSobreConselheiro',
      titulo: 'Em cada cartão, o nome em cima do conselheiro (outra Column)',
      passos: ['Dentro da Row, uma Column com Text(u.nome) e Text(u.conselheiro).', 'Use crossAxisAlignment: CrossAxisAlignment.start para os dois começarem na mesma margem.'],
      feita: ctx => comVariante(ctx, (app, us) => us.every(u => cartoes(app, [u.nome]).some(r =>
        nosDe(r).some(c => c.tipo === 'Column' && textosDe(c).includes(u.nome) && textosDe(c).includes(u.conselheiro))))),
    },
    {
      id: 'pontosNaPonta',
      titulo: 'O ícone na esquerda, os pontos na ponta direita',
      passos: [
        'A Row começa com const Icon(Icons.flag).',
        'A Column do nome vai dentro de um Expanded: ele ocupa o que sobra e empurra o que vem depois para a direita.',
        "Por último, Text('${u.pontos} pts').",
      ],
      feita: ctx => comVariante(ctx, (app, us) => us.every(u => cartoes(app, [u.nome]).some(r => {
        const fs = (r.filhos.children as NoDeTela[]) ?? [];
        const ultimo = fs[fs.length - 1];
        return fs[0] && nosDe(fs[0]).some(x => x.tipo === 'Icon' && x.props.icone === 'flag')
          && fs.some(f => f.tipo === 'Expanded' && textosDe(f).includes(u.nome))
          && !!ultimo && textosDe(ultimo).includes(`${u.pontos} pts`);
      }))),
    },
  ];
}

const NUMEROS = /^-?\d+$/;
const numeroDoPlacar = (app: AppFlutter) => textosDoCorpo(app).find(t => NUMEROS.test(t)) ?? null;
const tocarMais = (app: AppFlutter) => tocarOnde(app, t => t.texto.includes('[add]') || t.texto.includes('+'));

function metasDoEstado(): MetaDeFlutter[] {
  return [
    {
      id: 'tocarMuda',
      titulo: 'Tocar no + três vezes mostra 3 na tela',
      passos: [
        'Troque StatelessWidget por StatefulWidget: a classe Placar fica só com o construtor e o createState, e o resto vai para class _PlacarState extends State<Placar>.',
        'A variável pontos vai para o _PlacarState.',
        'No botão, mude a conta dentro do setState: setState(() => pontos++); — é ele que avisa o Flutter para desenhar de novo.',
      ],
      feita: ctx => {
        const app = abrir(ctx);
        if (!app) return false;
        for (let i = 0; i < 3; i++) if (!tocarMais(app)) return false;
        return numeroDoPlacar(app) === '3';
      },
      motivo: ctx => (compila(ctx) ? undefined : naoCompila),
    },
    {
      id: 'comEstado',
      titulo: 'O placar é um widget com estado',
      passos: ['A classe Placar estende StatefulWidget, e o estado mora em _PlacarState.'],
      feita: ctx => { const app = abrir(ctx); return !!app && acharNaArvore(app.inspetor(), n => n.doPrograma && n.comEstado).length > 0; },
    },
    {
      id: 'zerar',
      titulo: 'O botão Zerar volta o placar para 0',
      passos: ["Acrescente um ElevatedButton(onPressed: () => setState(() => pontos = 0), child: const Text('Zerar')).", 'Ponha o número e o botão numa Column dentro do Center.'],
      feita: ctx => {
        const app = abrir(ctx);
        if (!app) return false;
        tocarMais(app); tocarMais(app);
        if (numeroDoPlacar(app) !== '2') return false;
        return tocarTexto(app, 'Zerar') && numeroDoPlacar(app) === '0';
      },
    },
    {
      id: 'tituloSemEstado',
      titulo: 'O título é TituloDaGincana, um widget sem estado',
      passos: [
        'Escreva class TituloDaGincana extends StatelessWidget, com um campo final String nome e o construtor const TituloDaGincana({super.key, required this.nome}).',
        'O build devolve Text(nome).',
        "Na barra: appBar: AppBar(title: const TituloDaGincana(nome: 'Gincana da Primavera')).",
      ],
      feita: ctx => {
        const app = abrir(ctx);
        return !!app && acharNaArvore(app.inspetor(), n => n.classe === 'TituloDaGincana' && n.doPrograma && !n.comEstado).length > 0
          && tituloDaBarra(app) === 'Gincana da Primavera';
      },
    },
  ];
}

const textoDoCronometro = (app: AppFlutter) => textosDoCorpo(app).find(t => /^\d+ s$/.test(t)) ?? null;
const DEPOIS_DO_DISPOSE = 'setState() called after dispose()';

function metasDoCiclo(): MetaDeFlutter[] {
  return [
    {
      id: 'umPorSegundo',
      titulo: 'O cronômetro conta um por segundo',
      passos: [
        'Tire o Timer.periodic de dentro do build: o build roda de novo a cada setState, e cada vez cria mais um temporizador.',
        'Guarde o temporizador num campo — Timer? relogio; — e crie-o no initState, depois do super.initState().',
      ],
      feita: ctx => {
        const app = abrir(ctx);
        if (!app || textoDoCronometro(app) !== '0 s') return false;
        app.avancar(1000);
        if (textoDoCronometro(app) !== '1 s') return false;
        app.avancar(2000);
        return textoDoCronometro(app) === '3 s';
      },
      motivo: ctx => (compila(ctx) ? undefined : naoCompila),
    },
    {
      id: 'paraAoDesligar',
      titulo: 'Desligado, o cronômetro para de contar — sem erro no console',
      passos: [
        'Escreva o dispose no _CronometroState: cancele o temporizador (relogio?.cancel();) e chame super.dispose() no fim.',
        'Desligue a chave, espere alguns segundos e confira o console.',
      ],
      feita: ctx => {
        const app = abrir(ctx);
        if (!app || !textoDoCronometro(app)) return false;
        app.avancar(1000);
        const chave = app.tocaveis().find(t => t.tipo === 'Switch');
        if (!chave) return false;
        app.tocar(chave.id);
        app.avancar(3000);
        return !textoDoCronometro(app) && !errosDoConsole(app).some(e => e.includes(DEPOIS_DO_DISPOSE));
      },
    },
    {
      id: 'cicloNoConsole',
      titulo: 'O console mostra initState, build e dispose, nessa ordem',
      passos: [
        "No _CronometroState: print('initState'); no initState, print('build'); no build e print('dispose'); no dispose.",
        'O initState sai uma vez, antes do primeiro build; o dispose sai quando a chave desliga.',
      ],
      feita: ctx => {
        const app = abrir(ctx);
        if (!app) return false;
        app.avancar(1000);
        const chave = app.tocaveis().find(t => t.tipo === 'Switch');
        if (!chave) return false;
        app.tocar(chave.id);
        const s = saidaDoConsole(app);
        const i = s.indexOf('initState');
        const b = s.indexOf('build');
        const d = s.indexOf('dispose');
        return i >= 0 && b > i && d > b && s.filter(x => x === 'initState').length === 1;
      },
    },
  ];
}

function metasDaNavegacao(): MetaDeFlutter[] {
  const tocarItem = (app: AppFlutter, nome: string) => tocarOnde(app, t => t.tipo === 'ListTile' && t.texto.split(' ').length > 0 && t.texto.startsWith(nome));
  return [
    {
      id: 'abreODetalhe',
      titulo: 'Tocar numa especialidade abre a tela Detalhe',
      passos: ['No onTap do ListTile: Navigator.push(context, MaterialPageRoute(builder: (context) => Detalhe(especialidade: e)));'],
      feita: ctx => {
        const app = abrir(ctx);
        return !!app && tocarItem(app, 'Internet') && app.quantasTelas === 2 && app.classesNaTela().includes('Detalhe');
      },
      motivo: ctx => (compila(ctx) ? undefined : naoCompila),
    },
    {
      id: 'mostraOQueTocou',
      titulo: 'O Detalhe mostra a especialidade que foi tocada',
      passos: [
        'No Detalhe, um campo final Especialidade especialidade; e o construtor const Detalhe({super.key, required this.especialidade}).',
        'Na barra: Text(especialidade.nome). No meio: Text(\'${especialidade.requisitos} requisitos\').',
      ],
      feita: ctx => {
        for (const [dados, es] of [[undefined, ESPECIALIDADES], [dadosDasEspecialidades(ESPECIALIDADES_DA_VARIANTE), ESPECIALIDADES_DA_VARIANTE]] as const) {
          const e = es[2];
          const app = abrir(ctx, { dados });
          if (!app || !tocarItem(app, e.nome) || app.quantasTelas !== 2) return false;
          if (tituloDaBarra(app) !== e.nome || !textosDoCorpo(app).includes(`${e.requisitos} requisitos`)) return false;
        }
        return true;
      },
    },
    {
      id: 'volta',
      titulo: 'O botão Concluir volta para a lista',
      passos: ["No Detalhe, um ElevatedButton(onPressed: () => Navigator.pop(context, true), child: const Text('Concluir'))."],
      feita: ctx => {
        const app = abrir(ctx);
        const telas = (a: AppFlutter) => a.quantasTelas;
        return !!app && tocarItem(app, 'Arte de Acampar') && telas(app) === 2 && tocarTexto(app, 'Concluir') && telas(app) === 1;
      },
    },
    {
      id: 'devolveResultado',
      titulo: 'A lista marca a concluída com o ícone de feito',
      passos: [
        'No onTap, espere o resultado: onTap: () async { final feito = await Navigator.push(...); ... }.',
        'Se feito == true, guarde o nome dentro de um setState: setState(() => concluidas.add(e.nome));',
        'No ListTile: trailing: concluidas.contains(e.nome) ? const Icon(Icons.check_circle) : null.',
      ],
      feita: ctx => {
        const app = abrir(ctx);
        if (!app || !tocarItem(app, 'Internet') || !tocarTexto(app, 'Concluir')) return false;
        app.avancar(50);
        const tiles = app.nos('ListTile');
        const comIcone = (nome: string) => tiles.some(t => textosDe(t).includes(nome) && nosDe(t.filhos.trailing as NoDeTela | null).some(x => x.tipo === 'Icon' && x.props.icone === 'check_circle'));
        return comIcone('Internet') && !comIcone('Arte de Acampar') && !comIcone('Primeiros Socorros');
      },
    },
  ];
}

const VIEWPORT = /viewport was given unbounded/;
const nomesNaTela = (app: AppFlutter, ms: { nome: string }[]) => {
  const t = new Set(app.textos());
  return ms.every(m => t.has(m.nome));
};

function metasDaLista(): MetaDeFlutter[] {
  return [
    {
      id: 'semEstouro',
      titulo: 'A tela abre sem o erro de viewport',
      passos: [
        'A mensagem é "Vertical viewport was given unbounded height": a Column não dá altura aos filhos, e a lista não sabe até onde ir.',
        'Envolva a ListView num Expanded — ele dá à lista o espaço que sobra na Column.',
      ],
      feita: ctx => {
        const app = abrir(ctx);
        return !!app && !app.nos('Erro').length && !errosDoConsole(app).some(e => VIEWPORT.test(e));
      },
      motivo: ctx => (compila(ctx) ? undefined : naoCompila),
    },
    {
      id: 'todosOsMembros',
      titulo: 'A lista mostra todos os membros da coleção',
      passos: ['Cada ListTile tem title: Text(m.nome) e subtitle: Text(m.unidade).', 'A lista sai da coleção membros: se a chamada mudar, a tela muda junto.'],
      feita: ctx => {
        for (const [dados, ms] of [[undefined, MEMBROS_DA_LISTA], [dadosDosMembros(MEMBROS_DA_VARIANTE), MEMBROS_DA_VARIANTE]] as const) {
          const app = abrir(ctx, { dados });
          if (!app || app.nos('ListView').length === 0 || !nomesNaTela(app, ms) || app.nos('ListTile').length !== ms.length) return false;
        }
        return true;
      },
    },
    {
      id: 'sobDemanda',
      titulo: 'A lista é uma ListView.builder',
      passos: ['ListView.builder(itemCount: membros.length, itemBuilder: (context, i) => ListTile(...membros[i]...)).', 'O builder monta cada item quando ele vai aparecer — com mil membros, monta os que cabem na tela.'],
      feita: ctx => { const app = abrir(ctx); return !!app && app.nos('ListView').some(l => l.props.construtor === true); },
    },
    {
      id: 'gradeDeitado',
      titulo: 'Deitado, os membros aparecem numa grade de duas colunas',
      passos: [
        'Pergunte a orientação: final deitado = MediaQuery.of(context).orientation == Orientation.landscape;',
        'Se deitado, GridView.count(crossAxisCount: 2, childAspectRatio: 4, children: [...]); se não, a ListView.builder.',
        'Gire o celular com o botão em cima dele para conferir.',
      ],
      feita: ctx => {
        const app = abrir(ctx);
        if (!app || app.nos('GridView').length) return false;
        app.girar();
        const grade = app.nos('GridView')[0];
        return !!grade && (grade.props.colunas as number) >= 2 && nomesNaTela(app, MEMBROS_DA_LISTA) && !app.nos('Erro').length;
      },
    },
  ];
}

const ENDERECO_DA_API = 'https://brasilapi.com.br/api/feriados/v1/2026';
export { ENDERECO_DA_API };

function metasDaApi(): MetaDeFlutter[] {
  const nomes = feriadosDoAno(2026).map(f => f.name);
  return [
    {
      id: 'pacoteDeclarado',
      titulo: 'O pacote http está no pubspec.yaml, e o programa o importa',
      passos: [
        'No pubspec.yaml, embaixo de dependencies, na mesma margem do flutter:, escreva:  http: ^1.2.2',
        "No main.dart: import 'package:http/http.dart' as http;  e  import 'dart:convert';",
      ],
      feita: ctx => declarou(ctx, 'http') && compila(ctx) && /package:http\/http\.dart/.test(ctx.pasta['lib/main.dart'] ?? ''),
      motivo: ctx => (declarou(ctx, 'http') && !compila(ctx) ? naoCompila : undefined),
    },
    {
      id: 'mostraCarregando',
      titulo: 'Enquanto a resposta não chega, a tela mostra o indicador',
      passos: [
        'Um campo bool carregando = true;',
        'No build: if (carregando) return const Center(child: CircularProgressIndicator()); — no body do Scaffold.',
        'No initState, chame uma função async carregar().',
      ],
      feita: ctx => { const app = abrir(ctx); return !!app && app.nos('CircularProgressIndicator').length > 0 && !nomes.some(n => app.textos().includes(n)); },
    },
    {
      id: 'mostraFeriados',
      titulo: 'Quando a resposta chega, um ListTile por feriado',
      passos: [
        `Em carregar(): final resposta = await http.get(Uri.parse('${ENDERECO_DA_API}'));`,
        'Depois, dentro de um setState: feriados = jsonDecode(resposta.body); carregando = false;',
      ],
      feita: ctx => {
        const app = abrir(ctx);
        if (!app) return false;
        app.avancar(3000);
        const t = app.textos();
        return !app.nos('CircularProgressIndicator').length && nomes.every(n => t.includes(n)) && app.nos('ListTile').length === nomes.length;
      },
    },
    {
      id: 'semRede',
      titulo: 'Sem conexão, a tela mostra uma mensagem — e para de girar',
      passos: [
        'Envolva o http.get num try { ... } catch (e) { ... }.',
        "No catch, dentro de um setState: carregando = false; erro = 'Sem conexão. Tente de novo mais tarde.'; — e mostre o erro num Text.",
      ],
      feita: ctx => {
        const app = abrir(ctx, { rede: false });
        if (!app) return false;
        app.avancar(3000);
        return !app.nos('CircularProgressIndicator').length && textosDoCorpo(app).length > 0 && !nomes.some(n => app.textos().includes(n));
      },
    },
  ];
}

function metasDoDisco(): MetaDeFlutter[] {
  const campo = (app: AppFlutter) => app.nos('TextField')[0] ?? null;
  const preencherESalvar = (app: AppFlutter, nome: string, ligar: boolean) => {
    const c = campo(app);
    if (!c) return false;
    app.digitar(c.id, nome);
    if (ligar) {
      const chave = app.tocaveis().find(t => t.tipo === 'Switch');
      if (!chave) return false;
      app.tocar(chave.id);
    }
    if (!tocarTexto(app, 'Salvar')) return false;
    app.avancar(200);
    return true;
  };
  return [
    {
      id: 'pacoteDeclarado',
      titulo: 'O shared_preferences está no pubspec.yaml, e o programa o importa',
      passos: [
        'No pubspec.yaml, embaixo de dependencies:  shared_preferences: ^2.3.2',
        "No main.dart: import 'package:shared_preferences/shared_preferences.dart';",
      ],
      feita: ctx => declarou(ctx, 'shared_preferences') && compila(ctx) && /package:shared_preferences\//.test(ctx.pasta['lib/main.dart'] ?? ''),
      motivo: ctx => (declarou(ctx, 'shared_preferences') && !compila(ctx) ? naoCompila : undefined),
    },
    {
      id: 'grava',
      titulo: 'Salvar grava o nome no aparelho',
      passos: [
        'No onPressed do Salvar: () async { final prefs = await SharedPreferences.getInstance(); await prefs.setString(\'nome\', nome.text); await prefs.setBool(\'avisos\', avisos); }',
      ],
      feita: ctx => {
        const disco: Disco = new Map();
        const app = abrir(ctx, { disco });
        if (!app) return false;
        /* Espera a leitura do início: digitar antes dela chegar seria a pessoa
           escrevendo no primeiro trinta avos de segundo. */
        app.avancar(200);
        return preencherESalvar(app, 'Ana Clara', false) && [...disco.values()].includes('Ana Clara');
      },
    },
    {
      id: 'nomeVolta',
      titulo: 'Depois de fechar e abrir, o nome continua lá',
      passos: [
        'No initState, chame uma função async ler().',
        "Em ler(): final prefs = await SharedPreferences.getInstance(); setState(() => nome.text = prefs.getString('nome') ?? '');",
      ],
      feita: ctx => {
        const disco: Disco = new Map();
        const app = abrir(ctx, { disco });
        if (!app) return false;
        app.avancar(200);
        if (campo(app)?.props.valor !== '') return false;
        if (!preencherESalvar(app, 'Bia Souza', false)) return false;
        app.fechar();
        app.abrir();
        app.avancar(200);
        return campo(app)?.props.valor === 'Bia Souza';
      },
    },
    {
      id: 'chaveVolta',
      titulo: 'Depois de fechar e abrir, a chave de avisos continua ligada',
      passos: ["Em ler(), também: avisos = prefs.getBool('avisos') ?? false; — dentro do mesmo setState."],
      feita: ctx => {
        const disco: Disco = new Map();
        const app = abrir(ctx, { disco });
        if (!app) return false;
        app.avancar(200);
        if (!preencherESalvar(app, 'Caio', true)) return false;
        app.fechar();
        app.abrir();
        app.avancar(200);
        return app.nos('Switch')[0]?.props.ligado === true;
      },
    },
  ];
}

/**
 * As telas que se alcançam tocando, a partir da primeira: uma volta pelos
 * botões de cada tela, dois níveis para baixo, e volta.
 */
export function telasAlcancaveis(ctx: ContextoDoFlutter): Set<string> {
  const vistas = new Set<string>();
  const app0 = abrir(ctx);
  if (!app0) return vistas;
  app0.avancar(200);
  const topo = (app: AppFlutter) => app.telaDeCima() ?? '';
  vistas.add(topo(app0));
  const explorar = (caminho: number[], nivel: number) => {
    const app = abrir(ctx, { disco: new Map() });
    if (!app) return;
    app.avancar(200);
    for (const i of caminho) {
      const t = app.tocaveis().filter(x => x.tipo !== 'Switch' && x.tipo !== 'Checkbox')[i];
      if (!t) return;
      app.tocar(t.id);
      app.avancar(200);
    }
    vistas.add(topo(app));
    if (nivel >= 2) return;
    const n = app.tocaveis().filter(x => x.tipo !== 'Switch' && x.tipo !== 'Checkbox').length;
    for (let i = 0; i < Math.min(n, 6); i++) explorar([...caminho, i], nivel + 1);
  };
  explorar([], 0);
  return vistas;
}

function metasDoInstalavel(): MetaDeFlutter[] {
  return [
    {
      id: 'tresTelas',
      titulo: 'O aplicativo tem três telas, alcançadas tocando',
      passos: [
        'Escreva class Perfil extends StatelessWidget, com um Scaffold e o que quiser mostrar.',
        'Na barra da Agenda: actions: [IconButton(icon: const Icon(Icons.person), onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (context) => const Perfil())))].',
      ],
      feita: ctx => telasAlcancaveis(ctx).size >= 3,
      motivo: ctx => (compila(ctx) ? undefined : naoCompila),
    },
    {
      id: 'participacaoGuardada',
      titulo: 'Vou participar continua marcado depois de fechar o app',
      passos: [
        'No onChanged da chave, além do setState, grave: prefs.setBool(widget.nome, v) — o nome da atividade é a chave.',
        'No initState do _AtividadeState, leia: vou = prefs.getBool(widget.nome) ?? false, dentro de um setState.',
      ],
      feita: ctx => {
        const disco: Disco = new Map();
        const app = abrir(ctx, { disco });
        if (!app) return false;
        app.avancar(200);
        if (!tocarOnde(app, t => t.tipo === 'ListTile' && t.texto.startsWith(ATIVIDADES[0]))) return false;
        app.avancar(200);
        const chave = app.tocaveis().find(t => t.tipo === 'Switch');
        if (!chave) return false;
        app.tocar(chave.id);
        app.avancar(200);
        app.fechar();
        app.abrir();
        app.avancar(200);
        if (!tocarOnde(app, t => t.tipo === 'ListTile' && t.texto.startsWith(ATIVIDADES[0]))) return false;
        app.avancar(200);
        const ligada = app.nos('Switch')[0]?.props.ligado === true;
        app.voltar();
        if (!tocarOnde(app, t => t.tipo === 'ListTile' && t.texto.startsWith(ATIVIDADES[1]))) return false;
        app.avancar(200);
        return ligada && app.nos('Switch')[0]?.props.ligado === false;
      },
    },
    {
      id: 'apkGerado',
      titulo: 'O APK foi gerado com o código de agora',
      passos: ['No terminal, digite: flutter build apk', 'Se mudar o código depois, gere de novo: o APK guarda o código de quando foi gerado.'],
      feita: ctx => compila(ctx) && ctx.terminal.apk === assinaturaDaPasta(ctx.pasta),
    },
    {
      id: 'instaladoEAberto',
      titulo: 'O APK foi instalado no emulador e aberto pelo ícone',
      passos: ['No terminal: flutter install', 'Depois, toque no ícone do aplicativo na tela inicial do emulador.'],
      feita: ctx => compila(ctx) && ctx.terminal.instalado === assinaturaDaPasta(ctx.pasta) && ctx.terminal.abertoInstalado,
    },
  ];
}

export const LICOES_DA_CC_MB002: Record<LicaoDaCcMb002, DefinicaoDaLicaoDeFlutter> = {
  primeiro: { projeto: 'clube', abre: 'lib/main.dart', editaveis: ['lib/main.dart'], arquivos: { 'lib/main.dart': PRIMEIRO, 'pubspec.yaml': PUBSPEC_SIMPLES }, metas: metasDoPrimeiro() },
  arvore: { projeto: 'clube', abre: 'lib/main.dart', editaveis: ['lib/main.dart'], arquivos: { 'lib/main.dart': ARVORE, 'pubspec.yaml': PUBSPEC_SIMPLES }, metas: metasDaArvore() },
  layout: {
    projeto: 'clube', abre: 'lib/main.dart', editaveis: ['lib/main.dart'],
    arquivos: { 'lib/main.dart': LAYOUT, 'lib/dados.dart': dadosDasUnidades(UNIDADES), 'pubspec.yaml': PUBSPEC_SIMPLES }, metas: metasDoLayout(),
  },
  estado: { projeto: 'clube', abre: 'lib/main.dart', editaveis: ['lib/main.dart'], arquivos: { 'lib/main.dart': ESTADO, 'pubspec.yaml': PUBSPEC_SIMPLES }, metas: metasDoEstado() },
  ciclo: { projeto: 'clube', abre: 'lib/main.dart', editaveis: ['lib/main.dart'], arquivos: { 'lib/main.dart': CICLO, 'pubspec.yaml': PUBSPEC_SIMPLES }, metas: metasDoCiclo() },
  navegacao: {
    projeto: 'clube', abre: 'lib/main.dart', editaveis: ['lib/main.dart'],
    arquivos: { 'lib/main.dart': NAVEGACAO, 'lib/dados.dart': dadosDasEspecialidades(ESPECIALIDADES), 'pubspec.yaml': PUBSPEC_SIMPLES }, metas: metasDaNavegacao(),
  },
  lista: {
    projeto: 'clube', abre: 'lib/main.dart', editaveis: ['lib/main.dart'],
    arquivos: { 'lib/main.dart': LISTA, 'lib/dados.dart': dadosDosMembros(MEMBROS_DA_LISTA), 'pubspec.yaml': PUBSPEC_SIMPLES }, metas: metasDaLista(),
  },
  api: { projeto: 'clube', abre: 'lib/main.dart', editaveis: ['lib/main.dart', 'pubspec.yaml'], arquivos: { 'lib/main.dart': API, 'pubspec.yaml': PUBSPEC_SIMPLES }, metas: metasDaApi() },
  disco: { projeto: 'clube', abre: 'lib/main.dart', editaveis: ['lib/main.dart', 'pubspec.yaml'], arquivos: { 'lib/main.dart': DISCO, 'pubspec.yaml': PUBSPEC_SIMPLES }, metas: metasDoDisco() },
  instalavel: {
    projeto: 'clube', abre: 'lib/main.dart', editaveis: ['lib/main.dart', 'pubspec.yaml'], terminal: true,
    arquivos: { 'lib/main.dart': INSTALAVEL, 'pubspec.yaml': PUBSPEC_COM([linhaDoPacote('shared_preferences')]) }, metas: metasDoInstalavel(),
  },
};
