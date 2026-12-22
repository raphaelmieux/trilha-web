import { pedirNaRede, type ModoDaRede } from './redeExterna';

/**
 * O fluxo de dados da CC-BE006, em Python: `python fluxo.py` e `python -m
 * unittest`, rodados no CPython do Pyodide com o pandas de verdade.
 *
 * O Python é o de verdade, e o pandas também — o que se simula é só o que
 * fica fora da máquina e o que o terminal faria em volta do programa:
 *
 * - **A rede.** `urllib.request.urlopen` é trocado por um que pergunta a
 *   `redeExterna.ts`, e o `pd.read_json(url)` passa por ele também, porque o
 *   pandas chama o `urlopen` do módulo. As exceções são as classes de
 *   verdade, com as mensagens de verdade: o 503 é `HTTPError` ("HTTP Error
 *   503: Service Unavailable"), e sem internet é `URLError` com o
 *   `gaierror` -3 do Linux. `HTTPError` é filha de `URLError`, e por isso a
 *   armadilha do Python não é a do Node: quem trata só `HTTPError` cai sem
 *   internet, e quem trata `URLError` pega os dois.
 * - **A pasta.** Os arquivos do projeto são escritos em `~/fluxo` antes de
 *   cada execução, e o que o programa deixou lá — o banco, o log, o
 *   relatório — volta. A pasta é refeita a cada vez, pela decisão de
 *   `projetoDePython.ts`: sobra de uma execução não pode fazer a seguinte
 *   passar.
 * - **O ambiente.** `os.environ` é o que a pessoa exportou, e nada mais.
 *
 * O interpretador vive entre execuções, e três coisas dele também viveriam,
 * erradas: os módulos do projeto em `sys.modules` (o teste importaria o
 * `fluxo.py` de antes), os manipuladores do `logging` (o `basicConfig` da
 * segunda execução não faz nada, e o log passaria a ir para o arquivo da
 * primeira) e o diretório de trabalho. As três se refazem aqui, e o
 * `tracemalloc` também: ligado por uma execução, deixaria a seguinte mais
 * lenta, o que estraga a medida de tempo da CC-SI005.
 *
 * O rastro de erro fica só com as linhas da pasta do projeto, mais a última
 * linha: as de dentro do `urllib`, do `runpy` e deste harness não são as do
 * Python que a pessoa vai rodar em casa, e a linha que importa é a dela. O
 * caminho é absoluto, como o Python escreve desde a 3.9.
 */

export const PASTA_DO_FLUXO = '/home/desbravador/fluxo';

/** O que se pede ao Python: o comando, a pasta, o ambiente e como está a internet. */
export interface ExecucaoDoFluxo {
  /** `['fluxo.py']` para `python fluxo.py`, `['-m', 'unittest']` para os testes. */
  argumentos: string[];
  arquivos: Record<string, string>;
  /** Os arquivos que não são texto — o banco —, que sobrevivem de uma execução para a seguinte. */
  binarios?: Record<string, Uint8Array>;
  ambiente?: Record<string, string>;
  rede?: ModoDaRede;
}

export interface ResultadoDoFluxo {
  saida: string;
  erro: string;
  /** As duas correntes na ordem em que saíram, quando o motor sabe: o R sabe, e o terminal as mostra misturadas. */
  linhas?: { tipo: 'saida' | 'erro'; texto: string }[];
  codigo: number;
  /** Os arquivos de texto da pasta depois de rodar, os do projeto inclusive. */
  arquivos: Record<string, string>;
  binarios: Record<string, Uint8Array>;
}

/** O pedaço do Pyodide que o fluxo usa: o mesmo no worker e nas travas. */
export interface PythonDoFluxo {
  runPython: (codigo: string) => unknown;
  globals: { set: (nome: string, valor: unknown) => void };
  setStdout: (o: { batched: (t: string) => void }) => void;
  setStderr: (o: { batched: (t: string) => void }) => void;
}

/*
  O harness. Python num texto, como o do `sqlite.ts`: o worker e as travas
  executam o mesmo, e o que passa numa passa na outra.
*/
const HARNESS = `
def __trilha_preparar_rede():
    import urllib.request, urllib.error, urllib.response, http.client, io, socket, json
    if getattr(urllib.request, '__trilha', False):
        return
    def urlopen(url, data=None, timeout=None, *args, **kwargs):
        req = url if isinstance(url, urllib.request.Request) else urllib.request.Request(url, data=data)
        if data is not None and req.data is None:
            req.data = data
        corpo = req.data.decode('utf-8') if isinstance(req.data, (bytes, bytearray)) else (req.data or '')
        cabecalhos = list(req.header_items())
        r = json.loads(__trilha_pedir(req.full_url, req.get_method(), json.dumps(cabecalhos), corpo))
        if 'falha' in r:
            if r['codigo'] == 'EAI_AGAIN':
                raise urllib.error.URLError(socket.gaierror(-3, 'Temporary failure in name resolution'))
            if r['codigo'] == 'ECONNREFUSED':
                raise urllib.error.URLError(ConnectionRefusedError(111, 'Connection refused'))
            raise urllib.error.URLError(socket.gaierror(-2, 'Name or service not known'))
        mensagem = http.client.HTTPMessage()
        for k, v in r['cabecalhos']:
            mensagem[k] = v
        fp = io.BytesIO(r['corpo'].encode('utf-8'))
        if not (200 <= r['status'] < 300):
            raise urllib.error.HTTPError(req.full_url, r['status'], r['statusText'], mensagem, fp)
        resposta = urllib.response.addinfourl(fp, mensagem, req.full_url, r['status'])
        resposta.reason = r['statusText']
        resposta.msg = r['statusText']
        return resposta
    urllib.request.urlopen = urlopen
    urllib.request.__trilha = True

def __trilha_rodar(argumentos_json, arquivos_json, binarios_json, ambiente_json):
    import os, sys, json, base64, shutil, runpy, traceback, logging, io
    __trilha_preparar_rede()
    pasta = ${JSON.stringify(PASTA_DO_FLUXO)}
    os.chdir('/')
    shutil.rmtree(pasta, ignore_errors=True)
    os.makedirs(pasta)
    def gravar(nome, conteudo, modo):
        caminho = os.path.join(pasta, nome)
        os.makedirs(os.path.dirname(caminho), exist_ok=True)
        with open(caminho, modo) as f:
            f.write(conteudo)
    for nome, texto in json.loads(arquivos_json).items():
        gravar(nome, texto.encode('utf-8'), 'wb')
    for nome, b64 in json.loads(binarios_json).items():
        gravar(nome, base64.b64decode(b64), 'wb')

    for nome in [m for m, mod in list(sys.modules.items()) if (getattr(mod, '__file__', None) or '').startswith(pasta + '/')]:
        del sys.modules[nome]
    for h in logging.root.handlers[:]:
        h.close()
        logging.root.removeHandler(h)
    logging.root.setLevel(logging.WARNING)
    for lg in list(logging.Logger.manager.loggerDict.values()):
        if isinstance(lg, logging.Logger):
            for h in lg.handlers[:]:
                h.close()
                lg.removeHandler(h)

    # O tracemalloc ligado por uma execução continuaria ligado na seguinte, e
    # deixaria o Python dela mais lento sem ninguém ter pedido: um processo novo
    # nasce sem ele. O lixo da anterior sai junto, senão entra no pico medido.
    import tracemalloc, gc
    tracemalloc.stop()
    gc.collect()

    os.environ.clear()
    os.environ.update({'HOME': '/home/desbravador', 'PATH': '/usr/local/bin:/usr/bin:/bin', 'LANG': 'pt_BR.UTF-8'})
    os.environ.update(json.loads(ambiente_json))
    os.chdir(pasta)
    sys.path = [p for p in sys.path if p not in (pasta, '')]
    sys.path.insert(0, pasta)

    argumentos = json.loads(argumentos_json)
    codigo = 0

    def rastro(e):
        linhas = ['Traceback (most recent call last):\\n']
        for quadro in traceback.extract_tb(e.__traceback__):
            if quadro.filename.startswith(pasta + '/'):
                linhas.extend(traceback.format_list([quadro]))
        linhas.extend(traceback.format_exception_only(type(e), e))
        sys.stderr.write(''.join(linhas))

    def sair(e):
        if e.code is None:
            return 0
        if isinstance(e.code, int):
            return e.code
        sys.stderr.write(str(e.code) + '\\n')
        return 1

    try:
        if argumentos[:2] == ['-m', 'unittest']:
            import unittest
            try:
                programa = unittest.main(module=None, argv=['python -m unittest'] + argumentos[2:], exit=False)
                codigo = 0 if programa.result.wasSuccessful() else 1
            except SystemExit as e:
                codigo = sair(e)
        else:
            sys.argv = list(argumentos)
            try:
                runpy.run_path(os.path.join(pasta, argumentos[0]), run_name='__main__')
            except SystemExit as e:
                codigo = sair(e)
            except BaseException as e:
                rastro(e)
                codigo = 1
    finally:
        sys.stdout.flush()
        sys.stderr.flush()
        logging.shutdown()
        for h in logging.root.handlers[:]:
            h.close()
            logging.root.removeHandler(h)
        os.chdir('/')

    textos, binarios = {}, {}
    for raiz, _, nomes in os.walk(pasta):
        for n in nomes:
            caminho = os.path.join(raiz, n)
            rel = os.path.relpath(caminho, pasta)
            if '__pycache__' in rel.split(os.sep):
                continue
            with open(caminho, 'rb') as f:
                dados = f.read()
            try:
                textos[rel] = dados.decode('utf-8')
            except UnicodeDecodeError:
                binarios[rel] = base64.b64encode(dados).decode('ascii')
    return json.dumps({'codigo': codigo, 'arquivos': textos, 'binarios': binarios})
`;

const instalados = new WeakSet<object>();

const paraBase64 = (b: Uint8Array) => {
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
};
const deBase64 = (t: string) => Uint8Array.from(atob(t), c => c.charCodeAt(0));

/**
 * Roda um comando do fluxo. Síncrono, como o `runPython`: no worker é o
 * worker que espera, e o laço que não termina se resolve encerrando ele.
 */
export function rodarFluxoPython(py: PythonDoFluxo, e: ExecucaoDoFluxo): ResultadoDoFluxo {
  if (!instalados.has(py)) {
    py.runPython(HARNESS);
    instalados.add(py);
  }
  const rede = e.rede ?? 'normal';
  py.globals.set('__trilha_pedir', (url: string, metodo: string, cabecalhosJson: string, corpo: string) => {
    const r = pedirNaRede(url, { metodo, cabecalhos: JSON.parse(cabecalhosJson) as [string, string][], corpo, modo: rede });
    return JSON.stringify(r);
  });
  let saida = '';
  let erro = '';
  py.setStdout({ batched: t => { saida += `${t}\n`; } });
  py.setStderr({ batched: t => { erro += `${t}\n`; } });
  const binarios = Object.fromEntries(Object.entries(e.binarios ?? {}).map(([n, b]) => [n, paraBase64(b)]));
  const chamada = `__trilha_rodar(${[e.argumentos, e.arquivos, binarios, e.ambiente ?? {}].map(x => JSON.stringify(JSON.stringify(x))).join(', ')})`;
  const bruto = py.runPython(chamada) as string;
  const r = JSON.parse(bruto) as { codigo: number; arquivos: Record<string, string>; binarios: Record<string, string> };
  return {
    saida, erro, codigo: r.codigo, arquivos: r.arquivos,
    binarios: Object.fromEntries(Object.entries(r.binarios).map(([n, t]) => [n, deBase64(t)])),
  };
}
