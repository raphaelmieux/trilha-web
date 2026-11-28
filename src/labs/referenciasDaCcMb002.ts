import { PUBSPEC_COM, linhaDoPacote, type LicaoDaCcMb002 } from './metasDaCcMb002';

/**
 * As soluções de referência da CC-MB002 — arquivo à parte, e não no
 * currículo, pela razão de `referenciasDaCcMb001.ts`: gabarito no currículo
 * fica a um import de distância da tela. Duas travas as usam: a que roda as
 * metas e a que clica; e o CI as passa no `flutter analyze` de verdade.
 */

const PRIMEIRO = `import 'package:flutter/material.dart';

void main() {
  print('O Dart roda, o Flutter desenha.');
  runApp(const MeuApp());
}

class MeuApp extends StatelessWidget {
  const MeuApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      home: Scaffold(
        appBar: AppBar(title: const Text('Clube Pioneiros')),
        body: const Center(
          child: Text('Bem-vindo, desbravador!'),
        ),
      ),
    );
  }
}
`;

const ARVORE = `import 'package:flutter/material.dart';

void main() => runApp(const MeuApp());

class MeuApp extends StatelessWidget {
  const MeuApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      home: Scaffold(
        appBar: AppBar(title: const Text('Ficha')),
        body: const Center(child: FichaDoMembro()),
      ),
    );
  }
}

class FichaDoMembro extends StatelessWidget {
  const FichaDoMembro({super.key});

  @override
  Widget build(BuildContext context) {
    return const Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(Icons.hiking, size: 64),
        Text('Davi Souza'),
        Text('Unidade Falcão'),
      ],
    );
  }
}
`;

const LAYOUT = `import 'package:flutter/material.dart';
import 'dados.dart';

void main() => runApp(const MeuApp());

class MeuApp extends StatelessWidget {
  const MeuApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      home: Scaffold(
        appBar: AppBar(title: const Text('Unidades')),
        body: Column(
          children: [
            for (final u in unidades)
              Padding(
                padding: const EdgeInsets.all(12),
                child: Row(
                  children: [
                    const Icon(Icons.flag),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(u.nome, style: const TextStyle(fontSize: 18)),
                          Text(u.conselheiro),
                        ],
                      ),
                    ),
                    Text('\${u.pontos} pts'),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }
}
`;

const ESTADO = `import 'package:flutter/material.dart';

void main() => runApp(const MaterialApp(home: Placar()));

class Placar extends StatefulWidget {
  const Placar({super.key});

  @override
  State<Placar> createState() => _PlacarState();
}

class _PlacarState extends State<Placar> {
  int pontos = 0;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const TituloDaGincana(nome: 'Gincana da Primavera')),
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text('$pontos', style: const TextStyle(fontSize: 64)),
            ElevatedButton(
              onPressed: () => setState(() => pontos = 0),
              child: const Text('Zerar'),
            ),
          ],
        ),
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: () => setState(() => pontos++),
        child: const Icon(Icons.add),
      ),
    );
  }
}

class TituloDaGincana extends StatelessWidget {
  final String nome;
  const TituloDaGincana({super.key, required this.nome});

  @override
  Widget build(BuildContext context) {
    return Text(nome);
  }
}
`;

const CICLO = `import 'dart:async';
import 'package:flutter/material.dart';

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
  Timer? relogio;

  @override
  void initState() {
    super.initState();
    print('initState');
    relogio = Timer.periodic(const Duration(seconds: 1), (t) {
      setState(() => segundos++);
    });
  }

  @override
  void dispose() {
    print('dispose');
    relogio?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    print('build');
    return Text('$segundos s', style: const TextStyle(fontSize: 48));
  }
}
`;

const NAVEGACAO = `import 'package:flutter/material.dart';
import 'dados.dart';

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
              trailing: concluidas.contains(e.nome) ? const Icon(Icons.check_circle) : null,
              onTap: () async {
                final feito = await Navigator.push(
                  context,
                  MaterialPageRoute(builder: (context) => Detalhe(especialidade: e)),
                );
                if (feito == true) {
                  setState(() => concluidas.add(e.nome));
                }
              },
            ),
        ],
      ),
    );
  }
}

class Detalhe extends StatelessWidget {
  final Especialidade especialidade;
  const Detalhe({super.key, required this.especialidade});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(especialidade.nome)),
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text('\${especialidade.requisitos} requisitos'),
            ElevatedButton(
              onPressed: () => Navigator.pop(context, true),
              child: const Text('Concluir'),
            ),
          ],
        ),
      ),
    );
  }
}
`;

const LISTA = `import 'package:flutter/material.dart';
import 'dados.dart';

void main() => runApp(const MaterialApp(home: Membros()));

class Membros extends StatelessWidget {
  const Membros({super.key});

  @override
  Widget build(BuildContext context) {
    final deitado = MediaQuery.of(context).orientation == Orientation.landscape;
    return Scaffold(
      appBar: AppBar(title: const Text('Membros')),
      body: Column(
        children: [
          Text('\${membros.length} membros'),
          Expanded(
            child: deitado
                ? GridView.count(
                    crossAxisCount: 2,
                    childAspectRatio: 4,
                    children: [
                      for (final m in membros)
                        ListTile(title: Text(m.nome), subtitle: Text(m.unidade)),
                    ],
                  )
                : ListView.builder(
                    itemCount: membros.length,
                    itemBuilder: (context, i) => ListTile(
                      title: Text(membros[i].nome),
                      subtitle: Text(membros[i].unidade),
                    ),
                  ),
          ),
        ],
      ),
    );
  }
}
`;

const API = `import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;

void main() => runApp(const MaterialApp(home: Feriados()));

class Feriados extends StatefulWidget {
  const Feriados({super.key});

  @override
  State<Feriados> createState() => _FeriadosState();
}

class _FeriadosState extends State<Feriados> {
  List<dynamic> feriados = [];
  bool carregando = true;
  String? erro;

  @override
  void initState() {
    super.initState();
    carregar();
  }

  Future<void> carregar() async {
    try {
      final resposta = await http.get(Uri.parse('https://brasilapi.com.br/api/feriados/v1/2026'));
      setState(() {
        feriados = jsonDecode(resposta.body);
        carregando = false;
      });
    } catch (e) {
      setState(() {
        erro = 'Sem conexão. Tente de novo mais tarde.';
        carregando = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Feriados de 2026')),
      body: carregando
          ? const Center(child: CircularProgressIndicator())
          : erro != null
              ? Center(child: Text(erro!))
              : ListView.builder(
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
import 'package:shared_preferences/shared_preferences.dart';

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
  void initState() {
    super.initState();
    ler();
  }

  Future<void> ler() async {
    final prefs = await SharedPreferences.getInstance();
    setState(() {
      nome.text = prefs.getString('nome') ?? '';
      avisos = prefs.getBool('avisos') ?? false;
    });
  }

  Future<void> salvar() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('nome', nome.text);
    await prefs.setBool('avisos', avisos);
  }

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
              onPressed: salvar,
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
import 'package:shared_preferences/shared_preferences.dart';

void main() => runApp(const MaterialApp(home: Agenda()));

const atividades = ['Acampamento de Inverno', 'Caminhada ecológica', 'Culto jovem'];

class Agenda extends StatelessWidget {
  const Agenda({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Agenda do clube'),
        actions: [
          IconButton(
            icon: const Icon(Icons.person),
            onPressed: () => Navigator.push(
              context,
              MaterialPageRoute(builder: (context) => const Perfil()),
            ),
          ),
        ],
      ),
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
  void initState() {
    super.initState();
    ler();
  }

  Future<void> ler() async {
    final prefs = await SharedPreferences.getInstance();
    setState(() => vou = prefs.getBool(widget.nome) ?? false);
  }

  Future<void> mudar(bool v) async {
    setState(() => vou = v);
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(widget.nome, v);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(widget.nome)),
      body: Row(
        children: [
          const Expanded(child: Text('Vou participar')),
          Switch(value: vou, onChanged: mudar),
        ],
      ),
    );
  }
}

class Perfil extends StatelessWidget {
  const Perfil({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Perfil')),
      body: const Center(child: Text('Davi Souza, unidade Falcão')),
    );
  }
}
`;

export const SOLUCOES_DE_FLUTTER: Record<LicaoDaCcMb002, Record<string, string>> = {
  primeiro: { 'lib/main.dart': PRIMEIRO },
  arvore: { 'lib/main.dart': ARVORE },
  layout: { 'lib/main.dart': LAYOUT },
  estado: { 'lib/main.dart': ESTADO },
  ciclo: { 'lib/main.dart': CICLO },
  navegacao: { 'lib/main.dart': NAVEGACAO },
  lista: { 'lib/main.dart': LISTA },
  api: { 'lib/main.dart': API, 'pubspec.yaml': PUBSPEC_COM([linhaDoPacote('http')]) },
  disco: { 'lib/main.dart': DISCO, 'pubspec.yaml': PUBSPEC_COM([linhaDoPacote('shared_preferences')]) },
  instalavel: { 'lib/main.dart': INSTALAVEL },
};
