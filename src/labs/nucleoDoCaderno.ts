/**
 * O núcleo do caderno da CC-BE004: o que o Jupyter faz por baixo de cada célula.
 *
 * O pandas e o matplotlib são os de verdade, do Pyodide. O que se escreve aqui
 * é só o que o IPython põe em volta deles, na parte que a vereda ensina:
 *
 * - as variáveis de uma célula valem na seguinte, num espaço de nomes só, até
 *   alguém reiniciar o núcleo;
 * - a última linha que é expressão aparece embaixo da célula, como `Out[n]`, e
 *   um ponto e vírgula no fim a cala — `df.plot();` é o gesto de todo mundo;
 * - DataFrame aparece como tabela, cortada no meio quando é grande, e o resto
 *   aparece pelo `repr`, como no Jupyter;
 * - a figura do matplotlib aparece quando a célula acaba, ou no `plt.show()`;
 * - o erro mostra só as linhas das células, e não as de dentro do pandas.
 *
 * ── A tabela chega como dado, e não como HTML ────────────────────────────
 * O Jupyter desenha o `_repr_html_` do DataFrame direto na página. Aqui a
 * página é a da plataforma, e qualquer objeto pode ter um `_repr_html_` que
 * devolva o que quiser. O núcleo lê o HTML que o pandas gerou — que é dele, e
 * por isso tem o corte, o "…" e as dimensões iguais aos do Jupyter — e devolve
 * as células como texto. Quem desenha a tabela é o React, e nada que uma
 * célula produza vira marcação na página.
 *
 * ── E a figura chega com o que se lê nela ────────────────────────────────
 * A imagem é o PNG que o matplotlib desenhou. Junto vão o título, os rótulos
 * dos eixos, os limites do eixo e quantas barras, linhas, pontos e fatias cada
 * eixo tem: as tarefas do requisito 5 conferem isso, e o requisito 6 — o
 * gráfico que engana — confere o eixo que não começa no zero.
 */

/** Onde o caderno trabalha: os arquivos da lição e os que ele gravar. */
export const PASTA_DO_CADERNO = '/caderno';

/** Uma célula da tabela, com o texto que o pandas formatou. */
export interface CelulaDaTabela { texto: string; colunas?: number; linhas?: number }

export interface TabelaDoCaderno {
  /** As linhas do cabeçalho: mais de uma quando há índice com nome ou colunas em níveis. */
  cabecalho: CelulaDaTabela[][];
  /** Cada linha: o índice (que o pandas escreve em `th`) e os valores. */
  corpo: { indice: CelulaDaTabela[]; valores: CelulaDaTabela[] }[];
  /** "61 rows × 7 columns", quando o pandas cortou a tabela; senão vazio. */
  dimensoes: string;
  /** O tamanho de verdade, cortada ou não. */
  forma: [number, number];
  /** Os nomes das colunas, para as tarefas. */
  nomes: string[];
  /**
   * A mesma tabela como o pandas a escreve em texto. É o que a transcrição dos
   * exemplos da teoria mostra, e o que o leitor de tela poderia ler inteiro.
   */
  texto: string;
}

/** O que se mede de um eixo de uma figura. */
export interface EixoDaFigura {
  titulo: string;
  rotuloX: string;
  rotuloY: string;
  limitesX: [number, number];
  limitesY: [number, number];
  barras: number;
  linhas: number;
  pontos: number;
  fatias: number;
}

export type SaidaDaCelula =
  /* O que foi escrito no stdout ou no stderr, na ordem em que saiu. */
  | { tipo: 'fluxo'; fluxo: 'saida' | 'erro'; texto: string }
  /* O valor da última expressão, ou o que `display()` mostrou. */
  | { tipo: 'texto'; texto: string; resultado: boolean }
  | { tipo: 'tabela'; tabela: TabelaDoCaderno; resultado: boolean }
  | { tipo: 'imagem'; png: string; titulo: string; eixos: EixoDaFigura[] }
  | { tipo: 'erro'; nome: string; mensagem: string; traceback: string };

export interface ResultadoDaCelula {
  /** O número do `In [n]`: conta toda célula executada desde a última reinicialização. */
  n: number;
  saidas: SaidaDaCelula[];
  ok: boolean;
}

/** Um arquivo da pasta: texto como texto, binário (o .db) em base64. */
export type ArquivoDoCaderno = string | { base64: string };

/**
 * O núcleo, em Python. Roda uma vez por Pyodide e define as três funções que o
 * worker chama: reiniciar, gravar a pasta e rodar uma célula.
 */
export const NUCLEO_DO_CADERNO = String.raw`
import ast as _ast, base64 as _b64, io as _io, json as _json, linecache as _lc
import os as _os, sys as _sys, traceback as _tb, types as _types, warnings as _warnings
from html.parser import HTMLParser as _HTMLParser

_os.environ['MPLBACKEND'] = 'module://trilha_inline'
_os.makedirs('${PASTA_DO_CADERNO}', exist_ok=True)
_os.chdir('${PASTA_DO_CADERNO}')

_trilha = {'ns': None, 'n': 0, 'saidas': None}
_MAX_TEXTO = 20000
_MAX_FIGURAS = 12

def _trilha_reiniciar():
    _trilha['ns'] = {'__name__': '__main__', '__builtins__': __builtins__, 'display': _trilha_exibir}
    _trilha['n'] = 0
    # Um núcleo novo não lembra de figura nenhuma, como o do Jupyter.
    plt = _sys.modules.get('matplotlib.pyplot')
    if plt is not None:
        plt.close('all')

# ── O backend do matplotlib ──────────────────────────────────────────────
# É o inline do Jupyter: desenha num Agg, e o show manda a figura para baixo
# da célula. Fica num arquivo de módulo, fora da pasta do caderno, porque o
# matplotlib escolhe o backend pelo nome do módulo, na primeira figura — e só
# então importa o Agg: quem não desenha não paga o matplotlib.
_os.makedirs('/trilha', exist_ok=True)
with open('/trilha/trilha_inline.py', 'w') as _f:
    _f.write(
        'from matplotlib.backends.backend_agg import FigureCanvasAgg as FigureCanvas\n'
        'from matplotlib.backend_bases import FigureManagerBase as FigureManager\n'
        'import builtins\n'
        'def show(*args, **kwargs):\n'
        '    builtins._trilha_mostrar()\n'
    )
if '/trilha' not in _sys.path:
    _sys.path.insert(0, '/trilha')
import builtins as _builtins
_builtins._trilha_mostrar = lambda: _trilha_coletar_figuras()

# ── O que sai da célula ──────────────────────────────────────────────────
class _Fluxo(_io.TextIOBase):
    def __init__(self, nome):
        self.nome = nome
    def writable(self):
        return True
    def write(self, texto):
        saidas = _trilha['saidas']
        if saidas is None or not texto:
            return len(texto)
        if saidas and saidas[-1]['tipo'] == 'fluxo' and saidas[-1]['fluxo'] == self.nome:
            saidas[-1]['texto'] += texto
        else:
            saidas.append({'tipo': 'fluxo', 'fluxo': self.nome, 'texto': texto})
        return len(texto)

def _cortar(texto):
    if len(texto) <= _MAX_TEXTO:
        return texto
    return texto[:_MAX_TEXTO] + '\n… (saída cortada: passou de %d caracteres)' % _MAX_TEXTO

class _LeitorDaTabela(_HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.secao = None
        self.linha = None
        self.celula = None
        self.cabecalho = []
        self.corpo = []
        self.no_p = False
        self.dimensoes = ''
        self.no_style = False
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'style':
            self.no_style = True
        elif tag in ('thead', 'tbody'):
            self.secao = tag
        elif tag == 'tr':
            self.linha = []
        elif tag in ('th', 'td') and self.linha is not None:
            self.celula = {'tag': tag, 'texto': ''}
            if a.get('colspan') and a['colspan'] != '1':
                self.celula['colunas'] = int(a['colspan'])
            if a.get('rowspan') and a['rowspan'] != '1':
                self.celula['linhas'] = int(a['rowspan'])
        elif tag == 'p':
            self.no_p = True
    def handle_endtag(self, tag):
        if tag == 'style':
            self.no_style = False
        elif tag in ('th', 'td') and self.celula is not None:
            self.celula['texto'] = self.celula['texto'].strip()
            self.linha.append(self.celula)
            self.celula = None
        elif tag == 'tr' and self.linha is not None:
            if self.secao == 'thead':
                self.cabecalho.append([_sem_tag(c) for c in self.linha])
            else:
                self.corpo.append({
                    'indice': [_sem_tag(c) for c in self.linha if c['tag'] == 'th'],
                    'valores': [_sem_tag(c) for c in self.linha if c['tag'] == 'td'],
                })
            self.linha = None
        elif tag == 'p':
            self.no_p = False
    def handle_data(self, dado):
        if self.no_style:
            return
        if self.celula is not None:
            self.celula['texto'] += dado
        elif self.no_p:
            self.dimensoes += dado

def _sem_tag(c):
    return {k: v for k, v in c.items() if k != 'tag'}

def _tabela(df):
    leitor = _LeitorDaTabela()
    leitor.feed(df._repr_html_())
    return {
        'cabecalho': leitor.cabecalho,
        'corpo': leitor.corpo,
        'dimensoes': leitor.dimensoes.strip(),
        'forma': [int(df.shape[0]), int(df.shape[1])],
        'nomes': [str(c) for c in df.columns],
        'texto': _cortar(repr(df)),
    }

def _representar(valor, resultado):
    pd = _sys.modules.get('pandas')
    if pd is not None and isinstance(valor, pd.DataFrame):
        return {'tipo': 'tabela', 'tabela': _tabela(valor), 'resultado': resultado}
    return {'tipo': 'texto', 'texto': _cortar(repr(valor)), 'resultado': resultado}

def _trilha_exibir(*valores):
    for v in valores:
        _trilha['saidas'].append(_representar(v, False))

def _numero(x):
    return float(x)

def _medir_eixo(ax):
    from matplotlib.container import BarContainer
    from matplotlib.collections import PathCollection
    from matplotlib.patches import Wedge
    barras = sum(len(c) for c in ax.containers if isinstance(c, BarContainer))
    fatias = sum(1 for p in ax.patches if isinstance(p, Wedge))
    # O ponto sem valor não se desenha, e não conta: a dispersão de oito linhas
    # com um ausente mostra sete pontos.
    import numpy as np
    pontos = 0
    for c in ax.collections:
        if isinstance(c, PathCollection):
            xy = np.ma.filled(np.ma.asarray(c.get_offsets(), dtype=float), np.nan)
            if xy.size:
                pontos += int(np.isfinite(xy).all(axis=1).sum())
    linhas = sum(1 for l in ax.lines if len(l.get_xdata()) > 1)
    return {
        'titulo': ax.get_title() or ax.get_title('left') or ax.get_title('right'),
        'rotuloX': ax.get_xlabel(),
        'rotuloY': ax.get_ylabel(),
        'limitesX': [_numero(v) for v in ax.get_xlim()],
        'limitesY': [_numero(v) for v in ax.get_ylim()],
        'barras': barras, 'linhas': linhas, 'pontos': pontos, 'fatias': fatias,
    }

def _trilha_coletar_figuras():
    plt = _sys.modules.get('matplotlib.pyplot')
    saidas = _trilha['saidas']
    if plt is None or saidas is None:
        return
    for num in plt.get_fignums():
        fig = plt.figure(num)
        if sum(1 for s in saidas if s['tipo'] == 'imagem') < _MAX_FIGURAS:
            b = _io.BytesIO()
            # O aviso que sair daqui é do núcleo desenhando, e não da célula:
            # o Agg do Pyodide reclama de coordenada fracionária em toda figura.
            with _warnings.catch_warnings():
                _warnings.simplefilter('ignore')
                fig.savefig(b, format='png', dpi=100, bbox_inches='tight')
            titulo = fig._suptitle.get_text() if fig._suptitle is not None else ''
            saidas.append({
                'tipo': 'imagem',
                'png': _b64.b64encode(b.getvalue()).decode('ascii'),
                'titulo': titulo,
                'eixos': [_medir_eixo(ax) for ax in fig.axes],
            })
    plt.close('all')

# ── O erro ───────────────────────────────────────────────────────────────
def _trilha_erro(e, n):
    nome = type(e).__name__
    mensagem = ''.join(_tb.format_exception_only(type(e), e)).strip()
    if isinstance(e, SyntaxError):
        quadros = []
    else:
        quadros = [q for q in _tb.extract_tb(e.__traceback__) if q.filename.startswith('Cell In[')]
    linhas = ['Traceback (most recent call last):']
    for q in quadros:
        linhas.append('  %s, line %d' % (q.filename, q.lineno))
        if q.line:
            linhas.append('    ' + q.line.strip())
    if isinstance(e, SyntaxError) and e.lineno:
        linhas.append('  Cell In[%d], line %d' % (n, e.lineno))
        if e.text:
            linhas.append('    ' + e.text.rstrip())
            if e.offset:
                recuo = len(e.text) - len(e.text.lstrip())
                linhas.append('    ' + ' ' * max(0, e.offset - 1 - recuo) + '^')
    linhas.append(mensagem)
    return {'tipo': 'erro', 'nome': nome, 'mensagem': mensagem, 'traceback': '\n'.join(linhas)}

def _calada(codigo, ultima):
    # O ponto e vírgula depois da última expressão cala o Out, como no IPython.
    # A coluna que o ast dá é em bytes de UTF-8: um "preço" antes dela a
    # deslocaria, contada em letras.
    linha = codigo.splitlines()[ultima.end_lineno - 1].encode('utf-8')
    resto = linha[ultima.end_col_offset:].decode('utf-8', 'replace')
    resto = resto.split('#', 1)[0].strip()
    return resto.startswith(';')

def _trilha_rodar(codigo):
    if _trilha['ns'] is None:
        _trilha_reiniciar()
    _trilha['n'] += 1
    n = _trilha['n']
    nome = 'Cell In[%d]' % n
    _lc.cache[nome] = (len(codigo), None, [l + '\n' for l in codigo.splitlines()], nome)
    saidas = []
    _trilha['saidas'] = saidas
    antigos = (_sys.stdout, _sys.stderr)
    _sys.stdout, _sys.stderr = _Fluxo('saida'), _Fluxo('erro')
    ok = True
    try:
        # Os filtros de aviso são os do IPython: os do Python, que calam o
        # ResourceWarning e o DeprecationWarning de dentro das bibliotecas, e
        # mais o DeprecationWarning da própria célula, que é de quem estuda.
        with _warnings.catch_warnings():
            _warnings.filterwarnings('default', category=DeprecationWarning, module='__main__')
            arvore = _ast.parse(codigo, filename=nome, mode='exec')
            ultima = None
            if arvore.body and isinstance(arvore.body[-1], _ast.Expr):
                ultima = arvore.body.pop()
            exec(compile(arvore, nome, 'exec'), _trilha['ns'])
            if ultima is not None:
                valor = eval(compile(_ast.Expression(ultima.value), nome, 'eval'), _trilha['ns'])
                if valor is not None and not _calada(codigo, ultima):
                    _trilha['ns']['_'] = valor
                    saidas.append(_representar(valor, True))
        _trilha_coletar_figuras()
    except BaseException as e:
        ok = False
        _trilha_coletar_figuras()
        saidas.append(_trilha_erro(e, n))
    finally:
        _sys.stdout, _sys.stderr = antigos
        _trilha['saidas'] = None
    for s in saidas:
        if s['tipo'] == 'fluxo':
            s['texto'] = _cortar(s['texto'])
    return _json.dumps({'n': n, 'saidas': saidas, 'ok': ok}, ensure_ascii=False)

def _trilha_gravar(arquivos_json):
    for nome, conteudo in _json.loads(arquivos_json).items():
        caminho = _os.path.join('${PASTA_DO_CADERNO}', nome)
        _os.makedirs(_os.path.dirname(caminho), exist_ok=True)
        if isinstance(conteudo, dict):
            with open(caminho, 'wb') as f:
                f.write(_b64.b64decode(conteudo['base64']))
        else:
            with open(caminho, 'w', encoding='utf-8') as f:
                f.write(conteudo)

def _quadros():
    # Os DataFrames do caderno, pelo nome: o que as tarefas perguntam.
    pd = _sys.modules.get('pandas')
    if pd is None or _trilha['ns'] is None:
        return []
    return [(n, v) for n, v in _trilha['ns'].items()
            if not n.startswith('_') and isinstance(v, pd.DataFrame)]

def _series():
    pd = _sys.modules.get('pandas')
    if pd is None or _trilha['ns'] is None:
        return []
    return [(n, v) for n, v in _trilha['ns'].items()
            if not n.startswith('_') and isinstance(v, pd.Series)]

def _linha(v, rotulo):
    # Os números de uma linha, pelo rótulo do índice: o valor, numa Série;
    # as colunas numéricas, num DataFrame. Rótulo que não existe dá vazio.
    try:
        x = v.loc[rotulo]
    except Exception:
        return []
    valores = list(x.values) if hasattr(x, 'values') else [x]
    numeros = []
    for y in valores:
        try:
            f = float(y)
        except (TypeError, ValueError):
            continue
        if f == f:
            numeros.append(f)
    return numeros

def _ao_json(v):
    try:
        import numpy as np
        if isinstance(v, np.generic):
            return v.item()
    except ImportError:
        pass
    if isinstance(v, (list, tuple, set)):
        return [_ao_json(x) for x in v]
    if isinstance(v, dict):
        return {str(k): _ao_json(x) for k, x in v.items()}
    if v is None or isinstance(v, (bool, int, float, str)):
        return v
    return repr(v)

def _trilha_perguntar(perguntas_json):
    # Cada pergunta é uma expressão em Python, avaliada no espaço de nomes do
    # caderno, com os DataFrames à mão em quadros() e as Séries em series().
    # A pergunta que estoura responde None: a tarefa fica por fazer, e a
    # célula de quem estuda não fica sabendo de nada.
    respostas = {}
    extras = {'quadros': _quadros, 'series': _series, 'linha': _linha}
    for chave, expr in _json.loads(perguntas_json).items():
        try:
            with _warnings.catch_warnings():
                _warnings.simplefilter('ignore')
                valor = eval(expr, dict(_trilha['ns'] or {}, **extras))
            respostas[chave] = _ao_json(valor)
        except Exception:
            respostas[chave] = None
    return _json.dumps(respostas, ensure_ascii=False)

def _trilha_pasta():
    # O que está na pasta agora, para a lateral: nome e tamanho.
    itens = []
    for raiz, _d, nomes in _os.walk('${PASTA_DO_CADERNO}'):
        for nome in nomes:
            caminho = _os.path.join(raiz, nome)
            itens.append({'nome': _os.path.relpath(caminho, '${PASTA_DO_CADERNO}'),
                          'bytes': _os.path.getsize(caminho)})
    return _json.dumps(sorted(itens, key=lambda i: i['nome']), ensure_ascii=False)
`;

/** Chamada que roda uma célula; devolve o JSON de `ResultadoDaCelula`. */
export const rodarCelula = (codigo: string) => `_trilha_rodar(${JSON.stringify(codigo)})`;

/** Chamada que grava os arquivos da pasta do caderno. */
export const gravarArquivos = (arquivos: Record<string, ArquivoDoCaderno>) =>
  `_trilha_gravar(${JSON.stringify(JSON.stringify(arquivos))})`;

/** Chamada que esquece todas as variáveis e recomeça a contagem. */
export const REINICIAR_NUCLEO = '_trilha_reiniciar()';

/**
 * Chamada que responde às perguntas das tarefas: cada valor é uma expressão em
 * Python avaliada no espaço de nomes do caderno, com `quadros()` e `series()`
 * devolvendo os DataFrames e as Séries como pares (nome, valor), e
 * `linha(v, rótulo)` os números de uma linha.
 */
export const perguntarAoNucleo = (perguntas: Record<string, string>) =>
  `_trilha_perguntar(${JSON.stringify(JSON.stringify(perguntas))})`;

/** Chamada que lista a pasta do caderno. */
export const LISTAR_PASTA = '_trilha_pasta()';

/**
 * Os pacotes que a célula vai pedir, além dos que o Pyodide acha nos `import`.
 *
 * O pandas importa o matplotlib só quando alguém desenha, e por dentro: o
 * `df.plot()` de uma célula sem `import matplotlib` estouraria com
 * ModuleNotFoundError, porque o Pyodide só baixa o que vê escrito. Quem chama
 * um dos métodos que desenham leva o matplotlib junto.
 */
export function pacotesDaCelula(codigo: string): string[] {
  return /\.(plot|hist|boxplot)\b/.test(codigo) ? ['matplotlib'] : [];
}
