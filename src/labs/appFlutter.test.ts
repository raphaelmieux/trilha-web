import { describe, it, expect } from 'vitest';
import { AppFlutter, compilarFlutter } from './appFlutter';
import { linhasDeErro } from './dartSimulado';
import { PUBSPEC_COM, PUBSPEC_SIMPLES, linhaDoPacote } from './metasDaCcMb002';
import { PUBSPEC_DO_APARELHO, LEMBRETE_FLUTTER, ARRANJO_FLUTTER } from './aparelhoFlutterDeExemplo';

/*
  O hospedeiro do Flutter: o que ele faz por baixo, conferido.

  As metas dos laboratórios dependem dele, e ele erra calado de um jeito que
  só a tela mostraria — o estado que se perde numa reconstrução, o print que
  sai a cada toque no filho, o erro de viewport que não aparece. Cada caso
  aqui é uma das decisões escritas no começo de `appFlutter.ts`.
*/

const pasta = (main: string, pubspec = PUBSPEC_SIMPLES) => ({ 'lib/main.dart': main, 'pubspec.yaml': pubspec });
const app = (main: string, opcoes = {}) => new AppFlutter(pasta(main), opcoes);
const saida = (a: AppFlutter) => a.console.filter(l => l.tipo === 'saida').map(l => l.texto);
const erros = (a: AppFlutter) => a.console.filter(l => l.tipo === 'erro').map(l => l.texto);

const CONTADOR = `import 'package:flutter/material.dart';
void main() => runApp(const MaterialApp(home: Tela()));
class Tela extends StatelessWidget {
  const Tela({super.key});
  @override
  Widget build(BuildContext context) {
    print('build da tela');
    return const Scaffold(body: Center(child: Placar()));
  }
}
class Placar extends StatefulWidget {
  const Placar({super.key});
  @override
  State<Placar> createState() => _PlacarState();
}
class _PlacarState extends State<Placar> {
  int n = 0;
  @override
  Widget build(BuildContext context) {
    print('build do placar $n');
    return TextButton(onPressed: () => setState(() => n++), child: Text('$n'));
  }
}
`;

describe('o estado mora no elemento', () => {
  it('setState reconstrói só o placar, e o número sobrevive', () => {
    const a = app(CONTADOR);
    const botao = a.tocaveis()[0];
    a.tocar(botao.id);
    a.tocar(botao.id);
    expect(a.textos()).toContain('2');
    expect(saida(a)).toEqual(['build da tela', 'build do placar 0', 'build do placar 1', 'build do placar 2']);
  });

  it('mudar a variável sem setState não muda a tela', () => {
    const a = app(CONTADOR.replace('setState(() => n++)', 'n++'));
    a.tocar(a.tocaveis()[0].id);
    expect(a.textos()).toContain('0');
    expect(a.textos()).not.toContain('1');
  });

  it('o widget sai da árvore e o State recebe o dispose', () => {
    const a = app(`import 'package:flutter/material.dart';
void main() => runApp(const MaterialApp(home: Pai()));
class Pai extends StatefulWidget {
  const Pai({super.key});
  @override
  State<Pai> createState() => _PaiState();
}
class _PaiState extends State<Pai> {
  bool ver = true;
  @override
  Widget build(BuildContext context) {
    return Scaffold(body: Column(children: [
      Switch(value: ver, onChanged: (v) => setState(() => ver = v)),
      if (ver) const Filho(),
    ]));
  }
}
class Filho extends StatefulWidget {
  const Filho({super.key});
  @override
  State<Filho> createState() => _FilhoState();
}
class _FilhoState extends State<Filho> {
  @override
  void initState() { super.initState(); print('init'); }
  @override
  void dispose() { print('dispose'); super.dispose(); }
  @override
  Widget build(BuildContext context) => const Text('filho');
}
`);
    a.tocar(a.tocaveis().find(t => t.tipo === 'Switch')!.id);
    expect(saida(a)).toEqual(['init', 'dispose']);
    expect(a.textos()).not.toContain('filho');
  });
});

describe('as mensagens do Flutter aparecem quando o Flutter as daria', () => {
  it('lista direto na coluna: unbounded height', () => {
    const a = app(`import 'package:flutter/material.dart';
void main() => runApp(MaterialApp(home: Scaffold(body: Column(children: [ListView(children: const [Text('a')])]))));
`);
    expect(erros(a).some(e => e.startsWith('Vertical viewport was given unbounded height.'))).toBe(true);
    expect(a.nos('Erro')).toHaveLength(1);
  });

  it('com o Expanded, a lista aparece', () => {
    const a = app(`import 'package:flutter/material.dart';
void main() => runApp(MaterialApp(home: Scaffold(body: Column(children: [Expanded(child: ListView(children: const [Text('a')]))]))));
`);
    expect(erros(a)).toEqual([]);
    expect(a.textos()).toEqual(['a']);
  });

  it('setState depois do dispose', () => {
    const a = app(`import 'dart:async';
import 'package:flutter/material.dart';
void main() => runApp(const MaterialApp(home: Pai()));
class Pai extends StatefulWidget {
  const Pai({super.key});
  @override
  State<Pai> createState() => _PaiState();
}
class _PaiState extends State<Pai> {
  bool ver = true;
  @override
  Widget build(BuildContext context) => Scaffold(body: Column(children: [
    Switch(value: ver, onChanged: (v) => setState(() => ver = v)),
    if (ver) const Relogio(),
  ]));
}
class Relogio extends StatefulWidget {
  const Relogio({super.key});
  @override
  State<Relogio> createState() => _RelogioState();
}
class _RelogioState extends State<Relogio> {
  int s = 0;
  @override
  void initState() {
    super.initState();
    Timer.periodic(const Duration(seconds: 1), (t) => setState(() => s++));
  }
  @override
  Widget build(BuildContext context) => Text('$s');
}
`);
    a.avancar(1000);
    a.tocar(a.tocaveis().find(t => t.tipo === 'Switch')!.id);
    a.avancar(1000);
    expect(erros(a).some(e => e.includes('setState() called after dispose()'))).toBe(true);
  });
});

describe('o compilador confere o uso do Flutter', () => {
  const primeiro = (main: string, pubspec = PUBSPEC_SIMPLES) => linhasDeErro(compilarFlutter(pasta(main, pubspec)).erro)[0];
  const tela = (corpo: string) => `import 'package:flutter/material.dart';\nvoid main() => runApp(MaterialApp(home: Scaffold(body: ${corpo})));\n`;

  it('Text recebe texto', () => {
    expect(primeiro(tela('Text(42)'))).toBe("lib/main.dart:2:61: Error: The argument type 'int' can't be assigned to the parameter type 'String'.");
  });

  it('parâmetro que o widget não tem', () => {
    expect(primeiro(tela("Text('a', colour: Colors.red)"))).toBe("lib/main.dart:2:66: Error: No named parameter with the name 'colour'.");
  });

  it('o child obrigatório do Expanded', () => {
    expect(primeiro(tela('Expanded()'))).toBe("lib/main.dart:2:64: Error: Required named parameter 'child' must be provided.");
  });

  it('o build que faltou', () => {
    const erro = compilarFlutter(pasta(`import 'package:flutter/material.dart';
void main() => runApp(const Tela());
class Tela extends StatelessWidget {
  const Tela({super.key});
}
`)).erro;
    expect(linhasDeErro(erro)[0]).toBe("lib/main.dart:3:7: Error: The non-abstract class 'Tela' is missing implementations for these members:");
    expect(erro).toContain(' - StatelessWidget.build');
  });

  it('o widget de um State é a classe do extends', () => {
    expect(primeiro(`import 'package:flutter/material.dart';
void main() => runApp(const MaterialApp(home: Tela(nome: 'a')));
class Tela extends StatefulWidget {
  final String nome;
  const Tela({super.key, required this.nome});
  @override
  State<Tela> createState() => _TelaState();
}
class _TelaState extends State<Tela> {
  @override
  Widget build(BuildContext context) => Text(widget.nom);
}
`)).toBe("lib/main.dart:11:53: Error: The getter 'nom' isn't defined for the class 'Tela'.");
  });

  it('pacote fora do pubspec não se resolve', () => {
    expect(primeiro("import 'package:http/http.dart' as http;\nvoid main() {}\n"))
      .toBe("lib/main.dart:1:8: Error: Couldn't resolve the package 'http' in 'package:http/http.dart'.");
    expect(compilarFlutter(pasta("import 'package:http/http.dart' as http;\nvoid main() {}\n", PUBSPEC_COM([linhaDoPacote('http')]))).ok).toBe(true);
  });
});

describe('navegação, disco, rede e orientação', () => {
  const NAVEGA = `import 'package:flutter/material.dart';
void main() => runApp(const MaterialApp(home: A()));
class A extends StatefulWidget {
  const A({super.key});
  @override
  State<A> createState() => _AState();
}
class _AState extends State<A> {
  String r = 'nada';
  @override
  Widget build(BuildContext context) => Scaffold(body: Column(children: [
    Text(r),
    ElevatedButton(onPressed: () async {
      final v = await Navigator.push(context, MaterialPageRoute(builder: (context) => const B()));
      setState(() => r = '$v');
    }, child: const Text('ir')),
  ]));
}
class B extends StatelessWidget {
  const B({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(appBar: AppBar(title: const Text('B')), body: ElevatedButton(onPressed: () => Navigator.pop(context, 7), child: const Text('volta')));
}
`;

  it('push empilha, pop devolve o resultado ao await', () => {
    const a = app(NAVEGA);
    a.tocar(a.tocaveis().find(t => t.texto === 'ir')!.id);
    expect(a.quantasTelas).toBe(2);
    expect(a.telaDeCima()).toBe('B');
    a.tocar(a.tocaveis().find(t => t.texto === 'volta')!.id);
    expect(a.quantasTelas).toBe(1);
    expect(a.textos()).toContain('7');
  });

  it('voltar pela seta entrega null', () => {
    const a = app(NAVEGA);
    a.tocar(a.tocaveis().find(t => t.texto === 'ir')!.id);
    a.voltar();
    expect(a.textos()).toContain('null');
  });

  it('o disco sobrevive a fechar e abrir; a memória, não', () => {
    const disco = new Map();
    const main = `import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
void main() => runApp(const MaterialApp(home: V()));
class V extends StatefulWidget {
  const V({super.key});
  @override
  State<V> createState() => _VState();
}
class _VState extends State<V> {
  int vezes = 0;
  int naMemoria = 0;
  @override
  void initState() { super.initState(); contar(); }
  Future<void> contar() async {
    final p = await SharedPreferences.getInstance();
    final n = (p.getInt('vezes') ?? 0) + 1;
    await p.setInt('vezes', n);
    setState(() { vezes = n; naMemoria++; });
  }
  @override
  Widget build(BuildContext context) => Text('$vezes/$naMemoria');
}
`;
    const a = new AppFlutter(pasta(main, PUBSPEC_COM([linhaDoPacote('shared_preferences')])), { disco });
    a.avancar(100);
    expect(a.textos()).toEqual(['1/1']);
    a.fechar();
    a.abrir();
    a.avancar(100);
    expect(a.textos()).toEqual(['2/1']);
  });

  it('a rede demora; sem rede, o get lança', () => {
    const main = `import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
void main() => runApp(const MaterialApp(home: R()));
class R extends StatefulWidget {
  const R({super.key});
  @override
  State<R> createState() => _RState();
}
class _RState extends State<R> {
  String s = 'esperando';
  @override
  void initState() { super.initState(); ir(); }
  Future<void> ir() async {
    try {
      final r = await http.get(Uri.parse('https://brasilapi.com.br/api/feriados/v1/2026'));
      setState(() => s = 'código \${r.statusCode}');
    } catch (e) {
      setState(() => s = 'falhou');
    }
  }
  @override
  Widget build(BuildContext context) => Text(s);
}
`;
    const p = pasta(main, PUBSPEC_COM([linhaDoPacote('http')]));
    const com = new AppFlutter(p);
    expect(com.textos()).toEqual(['esperando']);
    com.avancar(400);
    expect(com.textos()).toEqual(['esperando']);
    com.avancar(1000);
    expect(com.textos()).toEqual(['código 200']);
    const sem = new AppFlutter(p, { rede: false });
    sem.avancar(2000);
    expect(sem.textos()).toEqual(['falhou']);
  });

  it('girar reconstrói quem perguntou a orientação', () => {
    const a = app(`import 'package:flutter/material.dart';
void main() => runApp(const MaterialApp(home: O()));
class O extends StatelessWidget {
  const O({super.key});
  @override
  Widget build(BuildContext context) => Text(MediaQuery.of(context).orientation == Orientation.portrait ? 'em pé' : 'deitado');
}
`);
    expect(a.textos()).toEqual(['em pé']);
    a.girar();
    expect(a.textos()).toEqual(['deitado']);
  });
});

/*
  O que a CC-MB005 pede do aparelho no Flutter: a licença de notificar, a
  notificação local, e o tablet que é mais largo.
*/
describe('o aparelho do Flutter', () => {
  const comPacotes = (main: string, extras: Record<string, string> = {}) => ({ 'lib/main.dart': main, 'pubspec.yaml': PUBSPEC_DO_APARELHO, ...extras });
  const tocarEm = (a: AppFlutter, rotulo: string) => {
    const t = a.tocaveis().find(x => x.texto === rotulo);
    expect(t, `nada tocável com "${rotulo}"`).toBeTruthy();
    a.tocar(t!.id);
  };

  it('a notificação pede licença, e aparece em faixa', () => {
    const a = new AppFlutter(comPacotes(LEMBRETE_FLUTTER));
    expect(a.erroDeCompilacao).toBeNull();
    a.avancar(100);
    tocarEm(a, 'Lembrar');
    a.avancar(10);
    expect(a.pedindoLicenca).toBe(true);
    a.responderLicenca(true);
    a.avancar(10);
    expect(a.textos()).toContain('Avisado');
    expect(a.faixas.map(n => n.titulo)).toEqual(['Reunião']);
  });

  it('negada no Android, pergunta outra vez; negada de novo, não pergunta mais', () => {
    const a = new AppFlutter(comPacotes(LEMBRETE_FLUTTER));
    a.avancar(100);
    tocarEm(a, 'Lembrar');
    a.avancar(10);
    a.responderLicenca(false);
    a.avancar(10);
    expect(a.textos()).toContain('Sem licença');
    tocarEm(a, 'Lembrar');
    a.avancar(10);
    expect(a.pedindoLicenca).toBe(true);
    a.responderLicenca(false);
    tocarEm(a, 'Lembrar');
    a.avancar(10);
    expect(a.pedindoLicenca).toBe(false);
    expect(a.notificacoes).toEqual([]);
  });

  it('sem a linha no manifesto, o Android nega sem perguntar', () => {
    const manifesto = '<manifest xmlns:android="http://schemas.android.com/apk/res/android"><application android:label="clube" /></manifest>';
    const a = new AppFlutter(comPacotes(LEMBRETE_FLUTTER, { 'android/app/src/main/AndroidManifest.xml': manifesto }));
    a.avancar(100);
    tocarEm(a, 'Lembrar');
    a.avancar(10);
    expect(a.pedindoLicenca).toBe(false);
    expect(a.textos()).toContain('Sem licença');
  });

  it('o tablet é largo o bastante para duas colunas', () => {
    expect(new AppFlutter(comPacotes(ARRANJO_FLUTTER)).textos()).toContain('Uma coluna');
    expect(new AppFlutter(comPacotes(ARRANJO_FLUTTER), { aparelho: 'tablet' }).textos()).toContain('Duas colunas');
    expect(new AppFlutter(comPacotes(ARRANJO_FLUTTER), { aparelho: 'ipad' }).textos()).toContain('Duas colunas');
  });
});
