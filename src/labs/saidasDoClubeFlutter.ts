/**
 * O aplicativo do projeto da CC-MB005, em Flutter: as Saídas do clube.
 *
 * ── Um aplicativo só, em sete etapas ─────────────────────────────────────
 * O clube planeja as saídas nos feriados: o acampamento de Tiradentes, a
 * caminhada de Corpus Christi. O aplicativo lista os feriados do ano, guarda
 * no celular o que se combinou para cada um, avisa, e funciona sem internet
 * com a última lista que baixou. Cada laboratório parte da etapa anterior, e
 * a referência de um é o modelo do seguinte — é a regra da CC006 e da
 * CC-FE007, pelo motivo escrito lá.
 *
 * ── As etapas saem de um molde, e não de sete cópias ─────────────────────
 * Sete arquivos de duzentas linhas, quase iguais, divergiriam no primeiro
 * ajuste: a tela de Sobre corrigida numa etapa e esquecida nas outras. O
 * molde diz o que cada etapa acrescenta, e o CI passa cada uma no `flutter
 * analyze` de verdade.
 *
 * ── Cada etapa de partida traz a armadilha da lição ──────────────────────
 * A anotação guardada na memória, que some ao fechar, e guardada pelo nome,
 * que mistura os dois Carnavais; a busca sem `try`, que gira para sempre sem
 * internet; o painel do tablet sem chave, que mostra a anotação do feriado
 * de antes. Nenhuma é inventada: são as que todo mundo escreve primeiro.
 */

import { feriadosDoAno } from './brasilApiGuardada';

/** As etapas do aplicativo, na ordem em que as lições as constroem. */
export const ETAPAS_DO_APP = ['comeco', 'telas', 'memoria', 'disco', 'api', 'offline', 'aviso', 'adaptar'] as const;
export type EtapaDoApp = (typeof ETAPAS_DO_APP)[number];

const ate = (e: EtapaDoApp, x: EtapaDoApp) => ETAPAS_DO_APP.indexOf(e) >= ETAPAS_DO_APP.indexOf(x);
const se = (cond: boolean, texto: string) => (cond ? texto : '');

/** Os feriados como `lib/dados.dart` os traz enquanto o app não busca na rede. */
export const dadosEmDart = (ano: number) => `class Feriado {
  final String data;
  final String nome;
  final String dia;
  const Feriado(this.data, this.nome, this.dia);
}

const feriados = [
${feriadosDoAno(ano).map(f => `  Feriado('${f.date}', '${f.name}', '${f.weekday}'),`).join('\n')}
];
`;

const PACOTES = {
  shared_preferences: 'shared_preferences: ^2.3.2',
  http: 'http: ^1.2.2',
  permission_handler: 'permission_handler: ^11.3.1',
  flutter_local_notifications: 'flutter_local_notifications: ^17.2.4',
};

export const pubspecDaEtapa = (e: EtapaDoApp) => `name: saidas
description: As saídas do clube nos feriados do ano.
publish_to: 'none'
version: 1.0.0+1

environment:
  sdk: '>=3.5.0 <4.0.0'

dependencies:
  flutter:
    sdk: flutter
${[
    ate(e, 'disco') && PACOTES.shared_preferences,
    ate(e, 'api') && PACOTES.http,
    ate(e, 'aviso') && PACOTES.permission_handler,
    ate(e, 'aviso') && PACOTES.flutter_local_notifications,
  ].filter(Boolean).map(l => `  ${l}`).join('\n')}

flutter:
  uses-material-design: true
`.replace('\n\n\nflutter:', '\n\nflutter:');

/** O manifesto do Android, que o `permission_handler` lê: sem a linha, a licença volta negada sem perguntar. */
export const manifestoDoFlutter = (comNotificacao: boolean) => `<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <uses-permission android:name="android.permission.INTERNET" />
${comNotificacao ? '    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />\n' : ''}    <application android:label="Saídas" android:icon="@mipmap/ic_launcher">
        <activity android:name=".MainActivity" android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
`;

export const MAIN_FLUTTER = 'lib/main.dart';
export const DADOS_FLUTTER = 'lib/dados.dart';
export const MANIFESTO_FLUTTER = 'android/app/src/main/AndroidManifest.xml';

/* ── O código, etapa por etapa ───────────────────────────────────────────── */

function imports(e: EtapaDoApp): string {
  return [
    ate(e, 'disco') && "import 'dart:convert';",
    "import 'package:flutter/material.dart';",
    ate(e, 'aviso') && "import 'package:flutter_local_notifications/flutter_local_notifications.dart';",
    ate(e, 'api') && "import 'package:http/http.dart' as http;",
    ate(e, 'aviso') && "import 'package:permission_handler/permission_handler.dart';",
    ate(e, 'disco') && "import 'package:shared_preferences/shared_preferences.dart';",
    !ate(e, 'api') && "import 'dados.dart';",
  ].filter(Boolean).join('\n');
}

function principal(e: EtapaDoApp): string {
  if (!ate(e, 'aviso')) return "void main() => runApp(const MaterialApp(home: Inicio()));\n";
  return `final notificacoes = FlutterLocalNotificationsPlugin();

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await notificacoes.initialize(const InitializationSettings(
    android: AndroidInitializationSettings('@mipmap/ic_launcher'),
    iOS: DarwinInitializationSettings(),
  ));
  runApp(const MaterialApp(home: Inicio()));
}
`;
}

/** A classe do feriado mora no `main.dart` quando a lista vem da rede: o `dados.dart` deixa de existir. */
const FERIADO = `class Feriado {
  final String data;
  final String nome;
  final String dia;
  const Feriado(this.data, this.nome, this.dia);
}

Feriado feriadoDe(dynamic j) => Feriado(j['date'], j['name'], j['weekday']);
`;

const MEMORIA = `/// As anotações, guardadas pelo nome do feriado.
final anotacoes = <String, String>{};
`;

function estadoDoInicio(e: EtapaDoApp): string {
  if (!ate(e, 'api')) return '';
  const carregar = !ate(e, 'offline')
    ? `  Future<void> carregar() async {
    final resposta = await http.get(Uri.parse('https://brasilapi.com.br/api/feriados/v1/2026'));
    setState(() {
      feriados = [for (final j in jsonDecode(resposta.body)) feriadoDe(j)];
      carregando = false;
    });
  }`
    : `  Future<void> carregar() async {
    setState(() {
      carregando = true;
      aviso = null;
    });
    final prefs = await SharedPreferences.getInstance();
    try {
      final resposta = await http.get(Uri.parse('https://brasilapi.com.br/api/feriados/v1/2026'));
      await prefs.setString('feriados', resposta.body);
      setState(() {
        feriados = [for (final j in jsonDecode(resposta.body)) feriadoDe(j)];
        carregando = false;
      });
    } catch (e) {
      final salvos = prefs.getString('feriados');
      setState(() {
        feriados = salvos == null ? [] : [for (final j in jsonDecode(salvos)) feriadoDe(j)];
        aviso = salvos == null
            ? 'Sem conexão. Ligue a internet e tente de novo.'
            : 'Sem conexão: mostrando a lista salva.';
        carregando = false;
      });
    }
  }`;
  return `  List<Feriado> feriados = [];
  bool carregando = true;
${se(ate(e, 'offline'), '  String? aviso;\n')}${se(ate(e, 'adaptar'), '  Feriado? escolhido;\n')}
  @override
  void initState() {
    super.initState();
    carregar();
  }

${carregar}

`;
}

function abrirDetalhe(e: EtapaDoApp): string {
  const destino = e === 'comeco' ? 'const Detalhe()' : 'Detalhe(feriado: f)';
  if (!ate(e, 'adaptar')) {
    return `  void abrir(Feriado f) {
    Navigator.push(context, MaterialPageRoute(builder: (context) => ${destino}));
  }
`;
  }
  return `  void abrir(Feriado f, bool largo) {
    if (largo) {
      setState(() => escolhido = f);
    } else {
      Navigator.push(context, MaterialPageRoute(builder: (context) => ${destino}));
    }
  }
`;
}

function inicio(e: EtapaDoApp): string {
  const largo = ate(e, 'adaptar');
  const lista = `ListView.builder(
            itemCount: feriados.length,
            itemBuilder: (context, i) => ListTile(
              title: Text(feriados[i].nome),
              subtitle: Text('\${feriados[i].dia}, \${feriados[i].data}'),
              onTap: () => abrir(feriados[i]${largo ? ', largo' : ''}),
            ),
          )`;
  const acoes = e === 'comeco' ? '' : `
        actions: [
          TextButton(
            onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (context) => const Anotacoes())),
            child: const Text('Anotações'),
          ),
          TextButton(
            onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (context) => const Sobre())),
            child: const Text('Sobre'),
          ),
        ],`;
  let corpo: string;
  let antes = '';
  if (ate(e, 'offline')) {
    antes = `    final lista = Column(
      children: [
        if (aviso != null) Text(aviso!),
        if (aviso != null) TextButton(onPressed: carregar, child: const Text('Tentar de novo')),
        Expanded(
          child: ${lista},
        ),
      ],
    );
`;
    corpo = largo
      ? `carregando
          ? const Center(child: CircularProgressIndicator())
          : largo
              ? Row(
                  children: [
                    Expanded(child: lista),
                    Expanded(
                      child: escolhido == null
                          ? const Center(child: Text('Escolha um feriado na lista.'))
                          : PainelDoFeriado(key: ValueKey(escolhido!.data), feriado: escolhido!),
                    ),
                  ],
                )
              : lista`
      : `carregando ? const Center(child: CircularProgressIndicator()) : lista`;
  } else if (ate(e, 'api')) {
    corpo = `carregando
          ? const Center(child: CircularProgressIndicator())
          : ${lista}`;
  } else {
    corpo = lista.replace(/\n {4}/g, '\n');
  }
  return `class Inicio extends StatefulWidget {
  const Inicio({super.key});

  @override
  State<Inicio> createState() => _InicioState();
}

class _InicioState extends State<Inicio> {
${estadoDoInicio(e)}${abrirDetalhe(e)}
  @override
  Widget build(BuildContext context) {
${largo ? '    final largo = MediaQuery.of(context).size.width >= 600;\n' : ''}${antes}    return Scaffold(
      appBar: AppBar(
        title: const Text('Feriados de 2026'),${acoes}
      ),
      body: ${corpo},
    );
  }
}
`;
}

function detalhe(e: EtapaDoApp): string {
  if (e === 'comeco') {
    return `class Detalhe extends StatelessWidget {
  const Detalhe({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Feriado')),
      body: const Center(child: Text('Aqui vai o feriado tocado.')),
    );
  }
}
`;
  }
  if (e === 'telas') {
    return `class Detalhe extends StatelessWidget {
  final Feriado feriado;
  const Detalhe({super.key, required this.feriado});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(feriado.nome)),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(feriado.nome),
            Text('\${feriado.dia}, \${feriado.data}'),
          ],
        ),
      ),
    );
  }
}
`;
  }
  return `class Detalhe extends StatelessWidget {
  final Feriado feriado;
  const Detalhe({super.key, required this.feriado});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(feriado.nome)),
      body: PainelDoFeriado(feriado: feriado),
    );
  }
}

${painel(e)}`;
}

function painel(e: EtapaDoApp): string {
  const memoria = e === 'memoria';
  const ler = memoria
    ? `  @override
  void initState() {
    super.initState();
    anotacao.text = anotacoes[widget.feriado.nome] ?? '';
  }

  void salvar() {
    anotacoes[widget.feriado.nome] = anotacao.text;
    setState(() => aviso = 'Anotação salva.');
  }
`
    : `  @override
  void initState() {
    super.initState();
    ler();
  }

  Future<void> ler() async {
    final prefs = await SharedPreferences.getInstance();
    final todas = jsonDecode(prefs.getString('anotacoes') ?? '{}');
    final esta = todas[widget.feriado.data];
    setState(() => anotacao.text = esta == null ? '' : esta['texto']);
  }

  Future<void> salvar() async {
    final prefs = await SharedPreferences.getInstance();
    final todas = jsonDecode(prefs.getString('anotacoes') ?? '{}');
    if (anotacao.text.trim().isEmpty) {
      todas.remove(widget.feriado.data);
    } else {
      todas[widget.feriado.data] = {
        'nome': widget.feriado.nome,
        'dia': widget.feriado.dia,
        'texto': anotacao.text,
      };
    }
    await prefs.setString('anotacoes', jsonEncode(todas));
    setState(() => aviso = 'Anotação salva.');
  }
`;
  const avisar = !ate(e, 'aviso') ? '' : `
  Future<void> avisar() async {
    final licenca = await Permission.notification.request();
    if (!licenca.isGranted) {
      setState(() => aviso = 'Sem permissão para avisar. Dá para ligar nos ajustes do celular.');
      return;
    }
    await notificacoes.show(
      1,
      'Saída no feriado',
      '\${widget.feriado.nome}: \${anotacao.text}',
      const NotificationDetails(android: AndroidNotificationDetails('saidas', 'Saídas do clube')),
    );
    setState(() => aviso = 'Aviso marcado.');
  }
`;
  const botoes = ate(e, 'aviso')
    ? `          Row(
            children: [
              ElevatedButton(onPressed: salvar, child: const Text('Salvar')),
              TextButton(onPressed: avisar, child: const Text('Avisar')),
            ],
          ),`
    : '          ElevatedButton(onPressed: salvar, child: const Text(\'Salvar\')),';
  return `class PainelDoFeriado extends StatefulWidget {
  final Feriado feriado;
  const PainelDoFeriado({super.key, required this.feriado});

  @override
  State<PainelDoFeriado> createState() => _PainelDoFeriadoState();
}

class _PainelDoFeriadoState extends State<PainelDoFeriado> {
  final anotacao = TextEditingController();
  String aviso = '';

${ler}${avisar}
  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(widget.feriado.nome),
          Text('\${widget.feriado.dia}, \${widget.feriado.data}'),
          TextField(
            controller: anotacao,
            decoration: const InputDecoration(labelText: 'Anotação'),
          ),
${botoes}
          Text(aviso),
        ],
      ),
    );
  }
}
`;
}

function anotacoesDart(e: EtapaDoApp): string {
  if (e === 'telas') {
    return `class Anotacoes extends StatelessWidget {
  const Anotacoes({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Anotações')),
      body: const Center(child: Text('Nenhuma anotação ainda.')),
    );
  }
}
`;
  }
  if (e === 'memoria') {
    return `class Anotacoes extends StatelessWidget {
  const Anotacoes({super.key});

  @override
  Widget build(BuildContext context) {
    final nomes = anotacoes.keys.toList();
    return Scaffold(
      appBar: AppBar(title: const Text('Anotações')),
      body: nomes.isEmpty
          ? const Center(child: Text('Nenhuma anotação ainda.'))
          : ListView(
              children: [
                for (final n in nomes) ListTile(title: Text(n), subtitle: Text(anotacoes[n]!)),
              ],
            ),
    );
  }
}
`;
  }
  return `class Anotacoes extends StatefulWidget {
  const Anotacoes({super.key});

  @override
  State<Anotacoes> createState() => _AnotacoesState();
}

class _AnotacoesState extends State<Anotacoes> {
  Map<String, dynamic> todas = {};

  @override
  void initState() {
    super.initState();
    ler();
  }

  Future<void> ler() async {
    final prefs = await SharedPreferences.getInstance();
    final lidas = jsonDecode(prefs.getString('anotacoes') ?? '{}');
    setState(() => todas = lidas);
  }

  @override
  Widget build(BuildContext context) {
    final datas = todas.keys.toList();
    return Scaffold(
      appBar: AppBar(title: const Text('Anotações')),
      body: datas.isEmpty
          ? const Center(child: Text('Nenhuma anotação ainda.'))
          : ListView(
              children: [
                for (final d in datas)
                  ListTile(
                    title: Text(todas[d]['nome']),
                    subtitle: Text(todas[d]['texto']),
                    onTap: () => Navigator.push(
                      context,
                      MaterialPageRoute(builder: (context) => Detalhe(feriado: Feriado(d, todas[d]['nome'], todas[d]['dia']))),
                    ),
                  ),
              ],
            ),
    );
  }
}
`;
}

const SOBRE = `class Sobre extends StatelessWidget {
  const Sobre({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Sobre')),
      body: const Padding(
        padding: EdgeInsets.all(16),
        child: Text('Saídas do clube 1.0. Os feriados vêm da BrasilAPI; as anotações ficam só neste celular.'),
      ),
    );
  }
}
`;

/** O `lib/main.dart` de uma etapa. */
export function mainDaEtapa(e: EtapaDoApp): string {
  return [
    imports(e),
    principal(e),
    ate(e, 'api') ? FERIADO : '',
    e === 'memoria' ? MEMORIA : '',
    inicio(e),
    detalhe(e),
    e === 'comeco' ? '' : anotacoesDart(e),
    e === 'comeco' ? '' : SOBRE,
  ].filter(Boolean).join('\n');
}

/** O projeto inteiro de uma etapa: o código, o `pubspec.yaml`, e o que mais ela tiver. */
export function projetoFlutterDaEtapa(e: EtapaDoApp): Record<string, string> {
  return {
    [MAIN_FLUTTER]: mainDaEtapa(e),
    ...(ate(e, 'api') ? {} : { [DADOS_FLUTTER]: dadosEmDart(2026) }),
    'pubspec.yaml': pubspecDaEtapa(e),
    ...(ate(e, 'api') ? { [MANIFESTO_FLUTTER]: manifestoDoFlutter(ate(e, 'aviso')) } : {}),
  };
}
