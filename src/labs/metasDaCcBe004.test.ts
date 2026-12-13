import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { carregarPyodideDaAnalise, type PyodideDaAnalise } from './pyodideDeTeste';
import {
  gravarArquivos, NUCLEO_DO_CADERNO, perguntarAoNucleo, REINICIAR_NUCLEO, rodarCelula,
  type ArquivoDoCaderno, type ResultadoDaCelula,
} from './nucleoDoCaderno';
import { codigo, texto, type CelulaDoCaderno } from './cadernoDeAnalise';
import {
  caminhoNoCaderno, impressaoDoCaderno, LICOES_DA_CC_BE004, perguntaDaProposta,
  type ContextoDoCaderno, type LicaoDaCcBe004, type RegistroDoCaderno,
} from './metasDaCcBe004';
import { RELATORIO_DE_REFERENCIA, REFERENCIAS_DA_CC_BE004 } from './referenciasDaCcBe004';

/*
  As tarefas da CC-BE004 conferidas no pandas de verdade, sobre os dados reais
  do IBGE. Para cada lição: o caderno de partida, rodado inteiro, não fecha
  tarefa nenhuma; com as células da referência, fecha todas; e os caminhos
  errados que a lição existe para mostrar continuam vermelhos.
*/

let py: PyodideDaAnalise;
const PASTA = 'public/assets/dados/ibge/';

beforeAll(async () => {
  py = await carregarPyodideDaAnalise();
  py.runPython(NUCLEO_DO_CADERNO);
  const arquivos: Record<string, ArquivoDoCaderno> = {};
  for (const a of ['municipios.csv', 'censo2022.csv', 'pib_municipios.csv'] as const) {
    arquivos[caminhoNoCaderno(a)] = readFileSync(PASTA + a, 'utf8');
  }
  arquivos[caminhoNoCaderno('ibge.db')] = { base64: readFileSync(`${PASTA}ibge.db`).toString('base64') };
  py.runPython(gravarArquivos(arquivos));
}, 300_000);

/* Roda as células de código em ordem, num núcleo novo, e guarda as saídas. */
function executar(celulas: CelulaDoCaderno[]): CelulaDoCaderno[] {
  py.runPython(REINICIAR_NUCLEO);
  return celulas.map(c => {
    if (c.tipo !== 'codigo') return c;
    const r = JSON.parse(py.runPython(rodarCelula(c.fonte)) as string) as ResultadoDaCelula;
    return { ...c, saidas: r.saidas, n: r.n, rodouCom: c.fonte };
  });
}

function contexto(licao: LicaoDaCcBe004, celulas: CelulaDoCaderno[], registro: RegistroDoCaderno = {}): ContextoDoCaderno {
  const rodadas = executar(celulas);
  const respostas = JSON.parse(py.runPython(perguntarAoNucleo(LICOES_DA_CC_BE004[licao].perguntas)) as string);
  return { celulas: rodadas, respostas, registro };
}

const feitas = (licao: LicaoDaCcBe004, ctx: ContextoDoCaderno) =>
  LICOES_DA_CC_BE004[licao].metas.filter(m => m.feita(ctx)).map(m => m.id);
const todas = (licao: LicaoDaCcBe004) => LICOES_DA_CC_BE004[licao].metas.map(m => m.id);

/* A lição 9 só fecha com o relatório escrito e a proposta aprovada antes. */
function relatorio(): CelulaDoCaderno[] {
  const r = RELATORIO_DE_REFERENCIA;
  return [texto(r.pergunta), texto(r.dados), texto(r.metodo), texto('## Gráficos\n\nAbaixo.'),
    ...REFERENCIAS_DA_CC_BE004.analise(), texto(r.conclusao)];
}
function registroAprovado(celulas: CelulaDoCaderno[]): RegistroDoCaderno {
  return {
    aprovacao: { em: 1, pergunta: perguntaDaProposta(celulas) },
    primeiraExecucaoEm: 2,
    tudoLimpoCom: impressaoDoCaderno(celulas),
  };
}

const LICOES = Object.keys(LICOES_DA_CC_BE004) as LicaoDaCcBe004[];

describe('as tarefas da CC-BE004', () => {
  /* O caderno abre sem nada rodado, num núcleo vazio: é o estado em que a
     pessoa o encontra. Rodar a célula que a lição entrega já é um gesto — o
     da junção pelo nome e o do gráfico do jornal são tarefas por isso. */
  it.each(LICOES)('%s: o caderno abre sem tarefa nenhuma feita', licao => {
    py.runPython(REINICIAR_NUCLEO);
    const respostas = JSON.parse(py.runPython(perguntarAoNucleo(LICOES_DA_CC_BE004[licao].perguntas)) as string);
    const ctx = { celulas: LICOES_DA_CC_BE004[licao].partida, respostas, registro: {} };
    expect(feitas(licao, ctx)).toEqual([]);
  }, 60_000);

  it.each(LICOES)('%s: o caderno de partida roda inteiro sem erro, e não fecha o que é de quem estuda', licao => {
    const ctx = contexto(licao, LICOES_DA_CC_BE004[licao].partida);
    expect(ctx.celulas.flatMap(c => c.saidas.filter(s => s.tipo === 'erro'))).toEqual([]);
    const soDeRodar: Partial<Record<LicaoDaCcBe004, string[]>> = {
      combinar: ['viu-vazio'], 'grafico-que-engana': ['original'],
    };
    expect(feitas(licao, ctx)).toEqual(soDeRodar[licao] ?? []);
  }, 60_000);

  it.each(LICOES.filter(l => l !== 'analise'))('%s: a referência fecha todas', licao => {
    const d = LICOES_DA_CC_BE004[licao];
    const ctx = contexto(licao, [...d.partida, ...REFERENCIAS_DA_CC_BE004[licao]()]);
    expect(ctx.celulas.flatMap(c => c.saidas.filter(s => s.tipo === 'erro'))).toEqual([]);
    expect(feitas(licao, ctx)).toEqual(todas(licao));
  }, 60_000);

  it('analise: a referência, aprovada antes e executada inteira, fecha todas', () => {
    const celulas = relatorio();
    const ctx = contexto('analise', celulas, registroAprovado(celulas));
    expect(ctx.celulas.flatMap(c => c.saidas.filter(s => s.tipo === 'erro'))).toEqual([]);
    expect(feitas('analise', ctx)).toEqual(todas('analise'));
  }, 60_000);
});

describe('os caminhos errados continuam vermelhos', () => {
  const comPartida = (licao: LicaoDaCcBe004, ...extra: CelulaDoCaderno[]) =>
    [...LICOES_DA_CC_BE004[licao].partida, ...extra];

  it('combinar: a junção que deixa o município sem par de fora não vale, e diz por quê', () => {
    const ctx = contexto('combinar', comPartida('combinar',
      codigo('brasil = municipios.merge(censo, on="codigo")\nbrasil.shape')));
    const juntou = LICOES_DA_CC_BE004.combinar.metas.find(m => m.id === 'juntou')!;
    expect(juntou.feita(ctx)).toBe(false);
    expect(juntou.motivo!(ctx)).toContain('how="left"');
  }, 60_000);

  it('filtrar: do menos para o mais populoso não é a ordem pedida', () => {
    const ctx = contexto('filtrar', comPartida('filtrar',
      codigo('goias = brasil[brasil["uf"] == "GO"].sort_values("populacao")[["nome", "populacao"]]')));
    expect(feitas('filtrar', ctx)).toEqual(['filtrou']);
  }, 60_000);

  it('ausentes: preencher com a média é inventar um município, e diz por quê', () => {
    const ctx = contexto('ausentes', comPartida('ausentes',
      codigo('brasil["populacao"] = brasil["populacao"].fillna(brasil["populacao"].mean())\n'
        + 'brasil["area_km2"] = brasil["area_km2"].fillna(0)\nsem = brasil.dropna(subset=["populacao"])\nsem = sem.iloc[:-1]')));
    const tratou = LICOES_DA_CC_BE004.ausentes.metas.find(m => m.id === 'tratou')!;
    expect(tratou.feita(ctx)).toBe(false);
    expect(tratou.motivo!(ctx)).toContain('inventado');
  }, 60_000);

  it('ausentes: uma frase solta não é justificativa', () => {
    const ctx = contexto('ausentes', comPartida('ausentes', texto('Tirei a linha porque sim.')));
    expect(feitas('ausentes', ctx)).not.toContain('justificou');
  }, 60_000);

  it('gráficos: o gráfico sem nome nos eixos não fecha, e diz o que falta', () => {
    const ctx = contexto('graficos', comPartida('graficos',
      codigo('brasil.groupby("regiao")["populacao"].sum().plot.bar(title="População");')));
    const colunas = LICOES_DA_CC_BE004.graficos.metas.find(m => m.id === 'colunas')!;
    expect(colunas.feita(ctx)).toBe(false);
    expect(colunas.motivo!(ctx)).toBe('O gráfico existe e falta o nome do eixo y.');
  }, 60_000);

  it('gráficos: um histograma não é um segundo tipo ao lado das colunas', () => {
    const ctx = contexto('graficos', comPartida('graficos',
      codigo('brasil["populacao"].plot.hist(title="Municípios", xlabel="habitantes", ylabel="quantos");')));
    expect(feitas('graficos', ctx)).toEqual(['colunas']);
  }, 60_000);

  it('gráfico que engana: mudar o limite sem chegar ao zero não corrige', () => {
    const ctx = contexto('grafico-que-engana', comPartida('grafico-que-engana',
      codigo('ax = medianas.plot.bar(title="Mediana", xlabel="região", ylabel="habitantes")\nax.set_ylim(5000, 16000);')));
    expect(feitas('grafico-que-engana', ctx)).toEqual(['original']);
  }, 60_000);

  it('análise: o código que rodou antes da aprovação não deixa a proposta valer', () => {
    const celulas = relatorio();
    const ctx = contexto('analise', celulas, { ...registroAprovado(celulas), primeiraExecucaoEm: 0 });
    const aprovada = LICOES_DA_CC_BE004.analise.metas.find(m => m.id === 'aprovada')!;
    expect(aprovada.feita(ctx)).toBe(false);
    expect(aprovada.motivo!(ctx)).toBe('O código começou antes da aprovação.');
  }, 60_000);

  it('análise: a pergunta trocada depois da aprovação pede aprovação de novo', () => {
    const celulas = relatorio();
    const registro = registroAprovado(celulas);
    celulas[0] = texto('# Pergunta\n\nQual região tem mais municípios?');
    const ctx = contexto('analise', celulas, registro);
    expect(feitas('analise', ctx)).not.toContain('aprovada');
  }, 60_000);

  it('análise: código mudado depois do "executar tudo" não é o que foi executado', () => {
    const celulas = relatorio();
    const registro = registroAprovado(celulas);
    const mexido = celulas.map(c => (c.tipo === 'codigo' && /corr/.test(c.fonte) ? { ...c, fonte: `${c.fonte}\n# depois` } : c));
    const ctx = contexto('analise', mexido, registro);
    expect(feitas('analise', ctx)).not.toContain('reprodutivel');
  }, 60_000);
});

describe('os dados do IBGE que as lições citam', () => {
  /* Os números escritos nos enunciados e nos passos saem destes arquivos. Uma
     versão nova dos dados que os mudasse reprova aqui, e não em silêncio. */
  it('os fatos dos enunciados continuam verdadeiros', () => {
    py.runPython(REINICIAR_NUCLEO);
    const r = JSON.parse(py.runPython(rodarCelula(
      'import pandas as pd\nm = pd.read_csv("dados/municipios.csv")\nc = pd.read_csv("dados/censo2022.csv")\n'
      + 'b = m.merge(c, on="codigo", how="left")\n'
      + 'print(len(m), len(c), int(c["populacao"].sum()), int(m["nome"].duplicated().sum()))\n'
      + 'print(b[b["populacao"].isna()]["nome"].tolist())\n'
      + 's = b[b["regiao"] == "Sudeste"]["populacao"]\nprint(round(s.mean() / s.median(), 1))',
    )) as string) as ResultadoDaCelula;
    expect(r.saidas).toEqual([{
      tipo: 'fluxo', fluxo: 'saida',
      texto: "5571 5570 203080756 273\n['Boa Esperança do Norte']\n4.7\n",
    }]);
  }, 60_000);
});
