import { describe, it, expect } from 'vitest';
import { LICOES_DA_CC_MB002, assinaturaDaPasta, telasAlcancaveis, type ContextoDoFlutter, type LicaoDaCcMb002 } from './metasDaCcMb002';
import { SOLUCOES_DE_FLUTTER } from './referenciasDaCcMb002';
import { VEREDAS, licoesDaVereda } from '../curriculum/veredas';
import { compilarFlutter } from './appFlutter';

/*
  Os dez laboratórios da CC-MB002, conferidos pelo motor.

  O modelo abre sem nada verde, a solução de referência fecha tudo, e cada
  armadilha que a lição existe para mostrar reprova a meta dela — o caminho
  errado que todo mundo tenta primeiro precisa continuar errado aqui.
*/

const ids = Object.keys(LICOES_DA_CC_MB002) as LicaoDaCcMb002[];

const contexto = (pasta: Record<string, string>, tudo = false): ContextoDoFlutter => ({
  pasta,
  aparelhosRodados: new Set(tudo ? ['android', 'iphone'] : []),
  inspetorAberto: tudo,
  terminal: tudo ? { apk: assinaturaDaPasta(pasta), instalado: assinaturaDaPasta(pasta), abertoInstalado: true } : { apk: null, instalado: null, abertoInstalado: false },
});
const solucao = (id: LicaoDaCcMb002) => ({ ...LICOES_DA_CC_MB002[id].arquivos, ...SOLUCOES_DE_FLUTTER[id] });
const meta = (id: LicaoDaCcMb002, m: string) => LICOES_DA_CC_MB002[id].metas.find(x => x.id === m)!;
const comMain = (id: LicaoDaCcMb002, trocar: (s: string) => string) => {
  const p = solucao(id);
  return { ...p, 'lib/main.dart': trocar(p['lib/main.dart']) };
};

describe('os laboratórios da CC-MB002', () => {
  it('são dez, e a vereda declara as metas que o registro tem', () => {
    const v = VEREDAS.find(x => x.id === 'cc-mb002')!;
    const labs = licoesDaVereda(v).filter(l => l.tipo === 'flutter');
    expect(labs).toHaveLength(10);
    for (const l of labs) {
      if (l.tipo !== 'flutter') continue;
      expect(l.verificacoes).toEqual(LICOES_DA_CC_MB002[l.licao].metas.map(m => m.id));
    }
    expect(Object.keys(SOLUCOES_DE_FLUTTER).sort()).toEqual([...ids].sort());
  });

  it.each(ids)('%s: o modelo compila e abre sem nada verde', id => {
    const def = LICOES_DA_CC_MB002[id];
    expect(compilarFlutter(def.arquivos).erro).toBeNull();
    expect(def.metas.filter(m => m.feita(contexto(def.arquivos))).map(m => m.id)).toEqual([]);
  });

  it.each(ids)('%s: a solução de referência fecha tudo', id => {
    const def = LICOES_DA_CC_MB002[id];
    expect(def.metas.filter(m => !m.feita(contexto(solucao(id), true))).map(m => m.id)).toEqual([]);
  });

  it.each(ids)('%s: só se escreve nos arquivos que a lição deixa', id => {
    const def = LICOES_DA_CC_MB002[id];
    for (const nome of Object.keys(SOLUCOES_DE_FLUTTER[id])) expect(def.editaveis).toContain(nome);
  });
});

describe('as armadilhas continuam armadilhas', () => {
  it('rodar num aparelho só não demonstra o multiplataforma', () => {
    const ctx = contexto(solucao('primeiro'), true);
    ctx.aparelhosRodados = new Set(['android']);
    expect(meta('primeiro', 'doisAparelhos').feita(ctx)).toBe(false);
  });

  it('a Column solta no body, sem o widget próprio, não fecha a última parte da árvore', () => {
    const p = comMain('arvore', s => s.replace('body: const Center(child: FichaDoMembro())', "body: const Center(child: Column(children: [Icon(Icons.hiking, size: 64), Text('Davi Souza'), Text('Unidade Falcão')]))"));
    expect(meta('arvore', 'tresNaColuna').feita(contexto(p, true))).toBe(true);
    expect(meta('arvore', 'widgetProprio').feita(contexto(p, true))).toBe(false);
  });

  it('as três unidades escritas à mão acertam a lição e erram a variante', () => {
    const p = comMain('layout', s => s.replace('for (final u in unidades)', "for (final u in const [Unidade('Águia', 'Tia Rute', 120), Unidade('Falcão', 'Tio Márcio', 95), Unidade('Tucano', 'Tia Lúcia', 110)])"));
    expect(compilarFlutter(p).ok).toBe(true);
    expect(meta('layout', 'umCartaoPorUnidade').feita(contexto(p))).toBe(false);
  });

  it('sem Expanded, os pontos não vão para a ponta', () => {
    const p = comMain('layout', s => s.replace('Expanded(\n                      child: Column(', 'SizedBox(\n                      child: Column('));
    expect(meta('layout', 'pontosNaPonta').feita(contexto(p))).toBe(false);
  });

  it('o placar sem setState não muda a tela', () => {
    const p = comMain('estado', s => s.replace('onPressed: () => setState(() => pontos++)', 'onPressed: () { pontos++; }'));
    expect(meta('estado', 'tocarMuda').feita(contexto(p))).toBe(false);
  });

  it('o temporizador no build acelera, e sem dispose o erro aparece', () => {
    const noBuild = comMain('ciclo', s => s
      .replace("    relogio = Timer.periodic(const Duration(seconds: 1), (t) {\n      setState(() => segundos++);\n    });\n", '')
      .replace("    print('build');\n", "    print('build');\n    relogio = Timer.periodic(const Duration(seconds: 1), (t) {\n      setState(() => segundos++);\n    });\n"));
    expect(meta('ciclo', 'umPorSegundo').feita(contexto(noBuild))).toBe(false);
    const semCancelar = comMain('ciclo', s => s.replace('    relogio?.cancel();\n', ''));
    expect(meta('ciclo', 'umPorSegundo').feita(contexto(semCancelar))).toBe(true);
    expect(meta('ciclo', 'paraAoDesligar').feita(contexto(semCancelar))).toBe(false);
  });

  it('o detalhe com o nome escrito à mão erra quando se toca em outra', () => {
    const p = comMain('navegacao', s => s.replace('appBar: AppBar(title: Text(especialidade.nome))', "appBar: AppBar(title: const Text('Primeiros Socorros'))"));
    expect(meta('navegacao', 'mostraOQueTocou').feita(contexto(p))).toBe(false);
  });

  it('a lista sem Expanded estoura, e a grade só deitado', () => {
    const semExpanded = comMain('lista', s => s.replace('          Expanded(\n            child: deitado', '          SizedBox(\n            child: deitado'));
    expect(meta('lista', 'semEstouro').feita(contexto(semExpanded))).toBe(false);
    const sempreLista = comMain('lista', s => s.replace('final deitado = MediaQuery.of(context).orientation == Orientation.landscape;', 'final deitado = false;'));
    expect(meta('lista', 'gradeDeitado').feita(contexto(sempreLista))).toBe(false);
  });

  it('sem try, a tela sem rede gira para sempre', () => {
    const p = comMain('api', s => s.replace(/ {4}try \{\n([\s\S]*?) {4}\} catch \(e\) \{[\s\S]*?\n {4}\}\n {2}\}/, '$1  }'));
    expect(compilarFlutter(p).ok).toBe(true);
    expect(meta('api', 'mostraFeriados').feita(contexto(p))).toBe(true);
    expect(meta('api', 'semRede').feita(contexto(p))).toBe(false);
  });

  it('importar sem declarar no pubspec não compila', () => {
    const p = { ...solucao('api'), 'pubspec.yaml': LICOES_DA_CC_MB002.api.arquivos['pubspec.yaml'] };
    expect(compilarFlutter(p).ok).toBe(false);
    expect(meta('api', 'pacoteDeclarado').feita(contexto(p))).toBe(false);
  });

  it('gravar numa chave e ler de outra não traz o nome de volta', () => {
    const p = comMain('disco', s => s.replace("prefs.getString('nome')", "prefs.getString('Nome')"));
    expect(meta('disco', 'grava').feita(contexto(p))).toBe(true);
    expect(meta('disco', 'nomeVolta').feita(contexto(p))).toBe(false);
  });

  it('o nome escrito no código, no lugar do que foi gravado, não passa', () => {
    const p = comMain('disco', s => s.replace("prefs.getString('nome') ?? ''", "prefs.getString('nome') ?? 'Bia Souza'"));
    expect(meta('disco', 'nomeVolta').feita(contexto(p))).toBe(false);
  });

  it('a mesma chave para todas as atividades marca as três de uma vez', () => {
    const p = comMain('instalavel', s => s.split('widget.nome, ').join("'vou', ").replace('prefs.getBool(widget.nome)', "prefs.getBool('vou')"));
    expect(meta('instalavel', 'participacaoGuardada').feita(contexto(p))).toBe(false);
  });

  it('o APK de antes da última mudança não vale pelo de agora', () => {
    const p = solucao('instalavel');
    const ctx = contexto(p, true);
    ctx.terminal = { ...ctx.terminal, apk: assinaturaDaPasta(LICOES_DA_CC_MB002.instalavel.arquivos) };
    expect(meta('instalavel', 'apkGerado').feita(ctx)).toBe(false);
  });

  it('a exploração acha as três telas da solução, e duas no modelo', () => {
    expect(telasAlcancaveis(contexto(solucao('instalavel'))).size).toBe(3);
    expect(telasAlcancaveis(contexto(LICOES_DA_CC_MB002.instalavel.arquivos)).size).toBe(2);
  });
});
