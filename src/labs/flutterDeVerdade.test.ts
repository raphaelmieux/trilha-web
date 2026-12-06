import { describe, it, expect } from 'vitest';
import { analisarNoFlutter, flutterDisponivel } from './flutterDeVerdade';
import { compilarFlutter } from './appFlutter';
import { LICOES_DA_CC_MB002, PUBSPEC_COM, linhaDoPacote, type LicaoDaCcMb002 } from './metasDaCcMb002';
import { SOLUCOES_DE_FLUTTER } from './referenciasDaCcMb002';
import { VEREDAS, licoesDaVereda } from '../curriculum/veredas';
import { LEMBRETE_FLUTTER, ARRANJO_FLUTTER } from './aparelhoFlutterDeExemplo';
import { ETAPAS_DO_APP, projetoFlutterDaEtapa, dadosEmDart, DADOS_FLUTTER } from './saidasDoClubeFlutter';

/*
  A biblioteca do Flutter da plataforma, conferida contra o Flutter de verdade.

  Ela é escrita à mão (`bibliotecasFlutter.ts`), e o perigo é duplo: ensinar
  um nome que o Flutter não tem, ou recusar um que ele tem. As soluções de
  referência e os exemplos da teoria passam pelo `flutter analyze` sem erro
  nenhum; e cada programa que o simulador recusa, ele recusa também. No CI o
  Flutter está instalado e a conferência é obrigatória; fora dele, ela é
  pulada.
*/

const PUBSPEC = PUBSPEC_COM([linhaDoPacote('http'), linhaDoPacote('shared_preferences')]);
const tela = (corpo: string) => `import 'package:flutter/material.dart';\nvoid main() => runApp(MaterialApp(home: Scaffold(body: ${corpo})));\n`;

/** Os programas que o simulador recusa — o Flutter de verdade tem de recusar também. */
const RECUSADOS: Record<string, string> = {
  textoComNumero: tela('Text(42)'),
  parametroQueNaoExiste: tela("Text('a', colour: Colors.red)"),
  expandedSemFilho: tela('Expanded()'),
  colunaComChild: tela("Column(child: Text('a'))"),
  semBuild: "import 'package:flutter/material.dart';\nvoid main() => runApp(const Tela());\nclass Tela extends StatelessWidget {\n  const Tela({super.key});\n}\n",
  widgetComCampoErrado: "import 'package:flutter/material.dart';\nvoid main() => runApp(const MaterialApp(home: Tela(nome: 'a')));\nclass Tela extends StatefulWidget {\n  final String nome;\n  const Tela({super.key, required this.nome});\n  @override\n  State<Tela> createState() => _TelaState();\n}\nclass _TelaState extends State<Tela> {\n  @override\n  Widget build(BuildContext context) => Text(widget.nom);\n}\n",
  awaitForaDeAsync: tela("Text('a')").replace('void main() => runApp(', "void f() { await Future.delayed(const Duration(seconds: 1)); }\nvoid main() => runApp("),
  appBarComTexto: "import 'package:flutter/material.dart';\nvoid main() => runApp(const MaterialApp(home: Scaffold(appBar: Text('a'))));\n",
  iconeQueNaoExiste: tela('Icon(Icons.dinossauro)'),
};

describe('o Flutter de verdade concorda com a biblioteca da plataforma', () => {
  it('o simulador recusa cada programa da lista de recusados', () => {
    for (const [nome, main] of Object.entries(RECUSADOS)) {
      expect(compilarFlutter({ 'lib/main.dart': main, 'pubspec.yaml': PUBSPEC }).ok, nome).toBe(false);
    }
  });

  it('nas soluções, nos exemplos e nos recusados', () => {
    if (!flutterDisponivel()) return;
    const projetos: Record<string, Record<string, string>> = {};
    for (const id of Object.keys(LICOES_DA_CC_MB002) as LicaoDaCcMb002[]) {
      projetos[`solucao_${id}`] = { ...LICOES_DA_CC_MB002[id].arquivos, ...SOLUCOES_DE_FLUTTER[id] };
    }
    const vereda = VEREDAS.find(v => v.id === 'cc-mb002')!;
    for (const t of licoesDaVereda(vereda).flatMap(l => (l.tipo === 'teoria' ? l.topicos : []))) {
      if (t.exemploComo === 'flutter') projetos[`exemplo_${t.id.replace(/-/g, '_')}`] = { 'lib/main.dart': t.exemplo! };
    }
    /* O aparelho: a licença e a notificação, escritas à mão nas bibliotecas do simulador. */
    projetos.aparelho_lembrete = { 'lib/main.dart': LEMBRETE_FLUTTER };
    projetos.aparelho_arranjo = { 'lib/main.dart': ARRANJO_FLUTTER };
    /* As etapas das Saídas do clube, da CC-MB005: cada partida e cada referência das lições de aplicativo. */
    for (const etapa of ETAPAS_DO_APP) projetos[`saidas_${etapa}`] = projetoFlutterDaEtapa(etapa);
    projetos.saidas_variante = { ...projetoFlutterDaEtapa('telas'), [DADOS_FLUTTER]: dadosEmDart(2027) };
    for (const [nome, main] of Object.entries(RECUSADOS)) projetos[`recusado_${nome}`] = { 'lib/main.dart': main };
    const erros = analisarNoFlutter(projetos);
    const diferencas: string[] = [];
    for (const [nome, lista] of Object.entries(erros)) {
      const deveRecusar = nome.startsWith('recusado_');
      if (deveRecusar && !lista.length) diferencas.push(`${nome}: o simulador recusa, e o flutter analyze aceitou`);
      if (!deveRecusar && lista.length) diferencas.push(`${nome}: ${lista.join(' | ')}`);
    }
    if (diferencas.length) console.log(`::error title=Flutter de verdade::${diferencas.join('%0A')}`);
    expect(diferencas).toEqual([]);
  }, 900000);
});
