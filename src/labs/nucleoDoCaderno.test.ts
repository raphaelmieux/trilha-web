import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { carregarPyodideDaAnalise, type PyodideDaAnalise } from './pyodideDeTeste';
import {
  gravarArquivos, LISTAR_PASTA, NUCLEO_DO_CADERNO, pacotesDaCelula, perguntarAoNucleo, REINICIAR_NUCLEO,
  rodarCelula, type ResultadoDaCelula, type SaidaDaCelula,
} from './nucleoDoCaderno';

/*
  O núcleo roda sobre o pandas e o matplotlib de verdade. O que se confere aqui
  é o que o IPython põe em volta deles: o que aparece embaixo de cada célula, o
  que sobrevive de uma célula para a seguinte, e o que se mede de uma figura.
*/

let py: PyodideDaAnalise;

beforeAll(async () => {
  py = await carregarPyodideDaAnalise();
  py.runPython(NUCLEO_DO_CADERNO);
}, 300_000);

beforeEach(() => { py.runPython(REINICIAR_NUCLEO); });

const rodar = (codigo: string): ResultadoDaCelula =>
  JSON.parse(py.runPython(rodarCelula(codigo)) as string);

const doTipo = <T extends SaidaDaCelula['tipo']>(r: ResultadoDaCelula, tipo: T) =>
  r.saidas.filter((s): s is Extract<SaidaDaCelula, { tipo: T }> => s.tipo === tipo);

describe('o núcleo do caderno', () => {
  it('guarda as variáveis de uma célula para a seguinte, e conta as células', () => {
    expect(rodar('x = 2').n).toBe(1);
    const r = rodar('x * 21');
    expect(r.n).toBe(2);
    expect(r.saidas).toEqual([{ tipo: 'texto', texto: '42', resultado: true }]);
  });

  it('reiniciar esquece as variáveis e recomeça a contagem', () => {
    rodar('x = 2');
    py.runPython(REINICIAR_NUCLEO);
    const r = rodar('x');
    expect(r.n).toBe(1);
    expect(r.ok).toBe(false);
    expect(doTipo(r, 'erro')[0].mensagem).toBe("NameError: name 'x' is not defined");
  });

  it('só a última linha aparece, e o ponto e vírgula a cala', () => {
    expect(rodar('1\n2').saidas).toEqual([{ tipo: 'texto', texto: '2', resultado: true }]);
    expect(rodar('3;').saidas).toEqual([]);
    expect(rodar('3;  # sem Out').saidas).toEqual([]);
    // A coluna do ast é em bytes: o acento antes do ponto e vírgula não o desloca.
    expect(rodar('len("preço, ação");').saidas).toEqual([]);
    expect(rodar('y = 3').saidas).toEqual([]);
    expect(rodar('None').saidas).toEqual([]);
  });

  it('o print sai na ordem, junto do valor no fim', () => {
    const r = rodar('print("a")\nprint("b")\n"c"');
    expect(r.saidas).toEqual([
      { tipo: 'fluxo', fluxo: 'saida', texto: 'a\nb\n' },
      { tipo: 'texto', texto: "'c'", resultado: true },
    ]);
  });

  it('DataFrame vira tabela, com o texto que o pandas formatou', () => {
    const r = rodar(
      'import pandas as pd\n'
      + 'df = pd.DataFrame({"unidade": ["Águia", "Tucano"], "pontos": [10.5, None]})\n'
      + 'df',
    );
    const [t] = doTipo(r, 'tabela');
    expect(t.resultado).toBe(true);
    expect(t.tabela.nomes).toEqual(['unidade', 'pontos']);
    expect(t.tabela.forma).toEqual([2, 2]);
    expect(t.tabela.cabecalho).toEqual([[{ texto: '' }, { texto: 'unidade' }, { texto: 'pontos' }]]);
    expect(t.tabela.corpo).toEqual([
      { indice: [{ texto: '0' }], valores: [{ texto: 'Águia' }, { texto: '10.5' }] },
      { indice: [{ texto: '1' }], valores: [{ texto: 'Tucano' }, { texto: 'NaN' }] },
    ]);
    expect(t.tabela.dimensoes).toBe('');
  });

  it('a tabela grande sai cortada no meio, com as dimensões, como no Jupyter', () => {
    const [t] = doTipo(rodar('import pandas as pd\npd.DataFrame({"n": range(100)})'), 'tabela');
    expect(t.tabela.forma).toEqual([100, 1]);
    expect(t.tabela.dimensoes).toBe('100 rows × 1 columns');
    const indices = t.tabela.corpo.map(l => l.indice[0].texto);
    expect(indices.slice(0, 2)).toEqual(['0', '1']);
    expect(indices).toContain('...');
    expect(indices[indices.length - 1]).toBe('99');
  });

  it('o texto de uma célula nunca vira marcação: o HTML do valor chega escapado como texto', () => {
    const [t] = doTipo(rodar('import pandas as pd\npd.DataFrame({"a": ["<b>x</b>"]})'), 'tabela');
    expect(t.tabela.corpo[0].valores[0].texto).toBe('<b>x</b>');
  });

  it('a Série aparece como texto, que é como o Jupyter a mostra', () => {
    const [s] = doTipo(rodar('import pandas as pd\npd.Series([1, 2], name="n")'), 'texto');
    expect(s.texto).toBe('0    1\n1    2\nName: n, dtype: int64');
  });

  it('display mostra no meio da célula, sem ser o Out', () => {
    const r = rodar('import pandas as pd\ndisplay(pd.DataFrame({"a": [1]}))\nprint("depois")');
    expect(r.saidas.map(s => s.tipo)).toEqual(['tabela', 'fluxo']);
    expect((r.saidas[0] as { resultado: boolean }).resultado).toBe(false);
  });

  it('o erro mostra só as linhas das células, e não as de dentro do pandas', () => {
    const r = rodar('import pandas as pd\ndf = pd.DataFrame({"pontos": [1]})\ndf["pontso"]');
    expect(r.ok).toBe(false);
    const [e] = doTipo(r, 'erro');
    expect(e.nome).toBe('KeyError');
    expect(e.mensagem).toBe("KeyError: 'pontso'");
    expect(e.traceback).toBe(
      'Traceback (most recent call last):\n  Cell In[1], line 3\n    df["pontso"]\nKeyError: \'pontso\'',
    );
    expect(e.traceback).not.toContain('site-packages');
  });

  it('o erro de sintaxe aponta a coluna, e nada da célula roda', () => {
    const r = rodar('x = 1\nprint(x');
    expect(r.ok).toBe(false);
    const [e] = doTipo(r, 'erro');
    expect(e.nome).toBe('SyntaxError');
    expect(e.traceback).toContain('Cell In[1], line 2');
    expect(rodar('x').ok).toBe(false);
  });

  it('o que a célula escreveu antes do erro continua aparecendo', () => {
    const r = rodar('print("antes")\n1/0');
    expect(r.saidas.map(s => s.tipo)).toEqual(['fluxo', 'erro']);
    expect(doTipo(r, 'erro')[0].mensagem).toBe('ZeroDivisionError: division by zero');
  });

  it('o aviso do pandas sai no stderr, com a linha da célula', () => {
    const r = rodar(
      'import warnings\nwarnings.warn("cuidado", FutureWarning)',
    );
    const [f] = doTipo(r, 'fluxo');
    expect(f.fluxo).toBe('erro');
    expect(f.texto).toContain('Cell In[1]:2: FutureWarning: cuidado');
  });
});

describe('as figuras do matplotlib', () => {
  it('df.plot sem import do matplotlib pede o pacote, e a figura sai no fim da célula', () => {
    expect(pacotesDaCelula('df.plot.bar()')).toEqual(['matplotlib']);
    expect(pacotesDaCelula('df.hist()')).toEqual(['matplotlib']);
    expect(pacotesDaCelula('df.head()')).toEqual([]);
    const r = rodar(
      'import pandas as pd\n'
      + 'df = pd.DataFrame({"unidade": ["Águia", "Tucano"], "pontos": [10, 7]})\n'
      + 'df.plot.bar(x="unidade", y="pontos", title="Pontos por unidade");',
    );
    expect(r.ok).toBe(true);
    const [img] = doTipo(r, 'imagem');
    expect(img.png.length).toBeGreaterThan(1000);
    expect(img.eixos).toHaveLength(1);
    expect(img.eixos[0]).toMatchObject({ titulo: 'Pontos por unidade', rotuloX: 'unidade', barras: 2 });
  });

  it('mede o que se lê no eixo: rótulos, limites e o tipo de marca', () => {
    const r = rodar(
      'import matplotlib.pyplot as plt\n'
      + 'fig, ax = plt.subplots(1, 3)\n'
      + 'ax[0].plot([1, 2, 3], [4, 5, 6]); ax[0].set_ylabel("km")\n'
      + 'ax[1].scatter([1, 2, 3], [1, 2, 3]); ax[1].set_xlabel("idade")\n'
      + 'ax[2].pie([1, 2]); ax[0].set_ylim(4, 6)\n'
      + 'fig.suptitle("Três")',
    );
    const [img] = doTipo(r, 'imagem');
    expect(img.titulo).toBe('Três');
    expect(img.eixos.map(e => [e.linhas, e.pontos, e.fatias])).toEqual([[1, 0, 0], [0, 3, 0], [0, 0, 2]]);
    expect(img.eixos[0].rotuloY).toBe('km');
    expect(img.eixos[0].limitesY).toEqual([4, 6]);
    expect(img.eixos[1].rotuloX).toBe('idade');
    // O último valor é o Text do suptitle, e aparece como no Jupyter.
    expect(doTipo(r, 'texto')[0].texto).toBe("Text(0.5, 0.98, 'Três')");
  });

  it('plt.show manda a figura naquela hora, e a seguinte vem depois do print', () => {
    const r = rodar(
      'import matplotlib.pyplot as plt\n'
      + 'plt.plot([1, 2]); plt.show()\nprint("entre")\nplt.bar(["a"], [1]);',
    );
    expect(r.saidas.map(s => s.tipo)).toEqual(['imagem', 'fluxo', 'imagem']);
  });

  it('a figura não passa para a célula seguinte', () => {
    rodar('import matplotlib.pyplot as plt\nplt.plot([1, 2]);');
    expect(doTipo(rodar('1'), 'imagem')).toEqual([]);
  });
});

describe('o que fica calado', () => {
  it('o aviso de recurso de dentro do Python não aparece, como no Jupyter', () => {
    rodar('import sqlite3\nc = sqlite3.connect(":memory:")');
    py.runPython(REINICIAR_NUCLEO);
    const r = rodar('import gc\ngc.collect()\n1');
    expect(r.saidas).toEqual([{ tipo: 'texto', texto: '1', resultado: true }]);
  });

  it('a dispersão conta só os pontos desenhados: o que não tem valor não aparece', () => {
    const r = rodar('import matplotlib.pyplot as plt\nplt.scatter([1, 2, 3], [1, float("nan"), 3]);');
    expect(doTipo(r, 'imagem')[0].eixos[0].pontos).toBe(2);
  });
});

describe('a pasta do caderno', () => {
  it('lê CSV e consulta SQL nos arquivos que a lição pôs, e lista o que ele gravou', () => {
    py.runPython(gravarArquivos({ 'dados/membros.csv': 'nome,idade\nAna,12\nBia,\n' }));
    py.runPython(
      'import sqlite3\n'
      + 'c = sqlite3.connect("/caderno/clube.db")\n'
      + 'c.execute("drop table if exists unidade")\n'
      + 'c.execute("create table unidade (nome text, membros int)")\n'
      + 'c.execute("insert into unidade values (\'Águia\', 8)")\n'
      + 'c.commit(); c.close()',
    );
    const r = rodar(
      'import pandas as pd, sqlite3\n'
      + 'm = pd.read_csv("dados/membros.csv")\n'
      + 'u = pd.read_sql_query("SELECT * FROM unidade", sqlite3.connect("clube.db"))\n'
      + 'print(m["idade"].isna().sum(), u.loc[0, "membros"])\n'
      + 'm.to_csv("limpo.csv", index=False)',
    );
    expect(r.ok).toBe(true);
    expect(doTipo(r, 'fluxo')[0].texto).toBe('1 8\n');
    const pasta = JSON.parse(py.runPython(LISTAR_PASTA) as string) as { nome: string }[];
    expect(pasta.map(p => p.nome)).toEqual(expect.arrayContaining(['clube.db', 'dados/membros.csv', 'limpo.csv']));
  });
});

describe('as perguntas das tarefas', () => {
  it('respondem no espaço de nomes do caderno, com os DataFrames à mão', () => {
    rodar('import pandas as pd\ngo = pd.DataFrame({"nome": ["A", "B"], "populacao": [9, 3]})\ns = go["nome"]');
    const r = JSON.parse(py.runPython(perguntarAoNucleo({
      ordenado: '[n for n, v in quadros() if v["populacao"].is_monotonic_decreasing]',
      linhas: 'len(go)',
      serie: '[n for n, v in series()]',
      estoura: 'naoexiste + 1',
    })) as string);
    expect(r).toEqual({ ordenado: ['go'], linhas: 2, serie: ['s'], estoura: null });
  });

  it('a pergunta não muda o caderno', () => {
    rodar('x = 1');
    py.runPython(perguntarAoNucleo({ muda: 'globals().__setitem__("x", 2)' }));
    expect(rodar('x').saidas).toEqual([{ tipo: 'texto', texto: '1', resultado: true }]);
  });
});
