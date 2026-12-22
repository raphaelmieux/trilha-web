/**
 * O `python` de dentro de um contêiner da CC-IE002: o CPython do Pyodide, com
 * os arquivos do contêiner nos caminhos de verdade.
 *
 * O Python é o de verdade — é o mesmo da CC006, e o programa que a vereda
 * empacota é o almoxarifado de lá. O que se simula é o que o contêiner põe em
 * volta dele:
 *
 * - **Os arquivos ficam onde o contêiner os põe.** O programa abre
 *   `/app/dados/almoxarifado.db`, e o arquivo está em `/app/dados` no sistema
 *   de arquivos do Pyodide também. As pastas do contêiner que o programa pode
 *   tocar — a de trabalho, as montagens, o `/tmp` — são escritas antes e lidas
 *   depois; as do sistema (`/lib`, `/usr`) ficam com o Pyodide, que precisa
 *   delas para existir.
 * - **A entrada fechada é EOF.** Sem `-i`, o `docker run` não liga o teclado
 *   ao contêiner, e o primeiro `input()` do almoxarifado cai com `EOFError`.
 *   É o primeiro tropeço de quem empacota um programa de linha de comando, e
 *   acontece aqui como lá.
 * - **As mensagens da linha de comando são as do CPython.** O arquivo que não
 *   existe sai `python: can't open file '//app.py'`, com as duas barras, e o
 *   código 2: é o caminho de trabalho mais a barra mais o nome, e o caminho de
 *   trabalho de um contêiner sem `WORKDIR` é a raiz.
 *
 * O interpretador vive entre execuções, como o do fluxo da CC-BE006, e três
 * coisas dele viveriam erradas: os módulos importados das pastas do contêiner
 * (o segundo `docker run` rodaria o código do primeiro), as pastas que ele
 * escreveu e o diretório. As três se refazem aqui.
 */

export interface ExecucaoNoContainer {
  /** Os argumentos depois de `python`: `['app.py']`, `['-c', '...']`, `['-m', 'unittest']`. */
  argumentos: string[];
  /** Os arquivos de texto das pastas do contêiner, por caminho absoluto. */
  arquivos: Record<string, string>;
  binarios?: Record<string, Uint8Array>;
  /** As pastas que o programa pode tocar: limpas antes, lidas depois. */
  raizes: string[];
  cwd: string;
  ambiente: Record<string, string>;
  /** O que chega pelo teclado; `null` é a entrada fechada, sem `-i`. */
  entrada: string | null;
  /** O `PYTHON_VERSION` da imagem, para o `python --version`. */
  versao: string;
  /** Os nomes que a rede do contêiner resolve, e o endereço de cada um. */
  hosts?: Record<string, string>;
}

export interface ResultadoNoContainer {
  saida: string;
  erro: string;
  codigo: number;
  /** Os arquivos das raízes depois de rodar, por caminho absoluto. */
  arquivos: Record<string, string>;
  binarios: Record<string, Uint8Array>;
}

/** O pedaço do Pyodide que o contêiner usa: o mesmo no worker e nas travas. */
export interface PythonDoContainer {
  runPython: (codigo: string) => unknown;
  globals: { set: (nome: string, valor: unknown) => void };
  setStdin: (o: { stdin: () => string | null } | { error: true }) => void;
  setStdout: (o: { write: (b: Uint8Array) => number }) => void;
  setStderr: (o: { write: (b: Uint8Array) => number }) => void;
}

/* As pastas que nunca são do contêiner: sem elas o Pyodide não funciona. */
const DO_SISTEMA = ['/lib', '/usr', '/proc', '/dev', '/sys', '/bin', '/etc'];

const HARNESS = `
def __trilha_container(entrada_json):
    import os, sys, json, base64, shutil, runpy, traceback, io
    e = json.loads(entrada_json)
    os.chdir('/')
    for raiz in e['raizes']:
        shutil.rmtree(raiz, ignore_errors=True)
        os.makedirs(raiz, exist_ok=True)
    def gravar(caminho, dados):
        os.makedirs(os.path.dirname(caminho), exist_ok=True)
        with open(caminho, 'wb') as f:
            f.write(dados)
    for caminho, texto in e['arquivos'].items():
        gravar(caminho, texto.encode('utf-8'))
    for caminho, b64 in e['binarios'].items():
        gravar(caminho, base64.b64decode(b64))

    def das_raizes(arquivo):
        return any(arquivo == r or arquivo.startswith(r.rstrip('/') + '/') for r in e['raizes'])
    for nome in [m for m, mod in list(sys.modules.items()) if das_raizes(getattr(mod, '__file__', None) or '')]:
        del sys.modules[nome]

    os.environ.clear()
    os.environ.update(e['ambiente'])

    # O DNS da rede do contêiner: o nome do serviço vira o endereço do vizinho,
    # e o nome que ninguém tem é o erro da glibc da Debian.
    import socket
    hosts = e.get('hosts') or {}
    def resolver(nome):
        if nome in hosts:
            return hosts[nome]
        try:
            socket.inet_aton(nome)
            return nome
        except (OSError, TypeError):
            raise socket.gaierror(-2, 'Name or service not known') from None
    def por_nome(nome):
        return resolver(nome)
    def enderecos(host, porta, family=0, type=0, proto=0, flags=0):
        ip = '127.0.0.1' if host is None else resolver(host)
        return [(socket.AF_INET, socket.SOCK_STREAM, 6, '', (ip, porta if isinstance(porta, int) else int(porta or 0)))]
    socket.gethostbyname = por_nome
    socket.getaddrinfo = enderecos
    cwd = e['cwd']
    os.makedirs(cwd, exist_ok=True)
    os.chdir(cwd)
    base_path = [p for p in sys.path if p not in ('', '.') and not das_raizes(p)]

    # O Pyodide é Emscripten, e os números de errno dele não são os do Linux:
    # o arquivo que falta seria o 44, e o contêiner de verdade diz 2.
    LINUX = {44: 2, 20: 17, 31: 21, 54: 20, 2: 13, 55: 39, 28: 22, 63: 36}
    def no_linux(exc):
        if isinstance(exc, OSError) and exc.errno in LINUX and getattr(exc, '_trilha', False) is False:
            exc.errno = LINUX[exc.errno]
            exc._trilha = True
            exc.args = (exc.errno,) + tuple(exc.args[1:])
        return exc

    # O Pyodide é o Python 3.14, e a imagem é a 3.12.16: o 3.14 desenha os
    # acentos (^) de outro jeito, e a regra aqui é a do traceback do 3.12 —
    # acento só quando o pedaço não cobre a linha inteira, com as âncoras de
    # operação e de índice e nenhuma de chamada.
    def ancoras(segmento):
        import ast
        try:
            arvore = ast.parse(segmento)
        except SyntaxError:
            return None
        if len(arvore.body) != 1 or not isinstance(arvore.body[0], ast.Expr):
            return None
        expr = arvore.body[0].value
        if isinstance(expr, ast.BinOp):
            ini = expr.left.end_col_offset
            fim_op = expr.right.col_offset
            op = segmento[ini:fim_op]
            desloc = len(op) - len(op.lstrip())
            esq = ini + desloc
            dir_ = esq + 1
            if desloc + 1 < len(op) and not op[desloc + 1].isspace():
                dir_ += 1
            while esq < len(segmento) and (segmento[esq].isspace() or segmento[esq] in ')#'):
                esq += 1
                dir_ += 1
            return esq, dir_
        if isinstance(expr, ast.Subscript):
            esq = expr.value.end_col_offset
            dir_ = expr.slice.end_col_offset + 1
            while esq < len(segmento) and (segmento[esq].isspace() or segmento[esq] != '['):
                esq += 1
            while dir_ < len(segmento) and (segmento[dir_].isspace() or segmento[dir_] != ']'):
                dir_ += 1
            if dir_ < len(segmento):
                dir_ += 1
            return esq, dir_
        return None

    def quadro_312(q):
        linha = '  File "{}", line {}, in {}\\n'.format(q.filename, q.lineno, q.name)
        original = q._original_line if hasattr(q, '_original_line') else q.line
        if not q.line:
            return linha
        enxuta = q.line.strip()
        linha += '    {}\\n'.format(enxuta)
        original = original or ''
        tirados = len(original) - len(original.lstrip())
        if q.colno is None or q.end_colno is None or original is None:
            return linha
        def car(off):
            return len(original.encode('utf-8')[:off].decode('utf-8', 'replace'))
        ini = car(q.colno)
        fim = car(q.end_colno)
        anc = None
        if q.lineno == q.end_lineno:
            try:
                anc = ancoras(original[ini:fim])
            except Exception:
                anc = None
        else:
            fim = tirados + len(enxuta)
        if fim - ini < len(enxuta) or (anc and anc[1] - anc[0] > 0):
            linha += '    ' + ' ' * (ini - tirados)
            if anc:
                linha += '~' * anc[0] + '^' * (anc[1] - anc[0]) + '~' * (fim - ini - anc[1])
            else:
                linha += '^' * (fim - ini)
            linha += '\\n'
        return linha

    def rastro(exc, de_string=False):
        no_linux(exc)
        linhas = ['Traceback (most recent call last):\\n']
        for quadro in traceback.extract_tb(exc.__traceback__):
            if das_raizes(quadro.filename) or (de_string and quadro.filename == '<string>'):
                linhas.append(quadro_312(quadro))
        linhas.extend(traceback.format_exception_only(type(exc), exc))
        sys.stderr.write(''.join(linhas))

    # Fora de um terminal, o input() da imagem escreve a pergunta na saída e
    # lê uma linha; o do Pyodide se acha num terminal, e a pergunta se perdia.
    import builtins
    def ler(pergunta=''):
        if pergunta:
            sys.stdout.write(str(pergunta))
            sys.stdout.flush()
        linha = sys.stdin.readline()
        if not linha:
            raise EOFError('EOF when reading a line')
        return linha[:-1] if linha.endswith('\\n') else linha
    builtins.input = ler

    def sair(exc):
        if exc.code is None:
            return 0
        if isinstance(exc.code, int):
            return exc.code
        sys.stderr.write(str(exc.code) + '\\n')
        return 1

    args = e['argumentos']
    codigo = 0
    try:
        if args and args[0] in ('--version', '-V'):
            sys.stdout.write('Python ' + e['versao'] + '\\n')
        elif args and args[0] == '-c':
            sys.argv = ['-c'] + args[2:]
            sys.path = [''] + base_path
            import types
            principal = types.ModuleType('__main__')
            principal.__dict__['__builtins__'] = __builtins__
            try:
                exec(compile(args[1] if len(args) > 1 else '', '<string>', 'exec'), principal.__dict__)
            except SystemExit as exc:
                codigo = sair(exc)
            except BaseException as exc:
                rastro(exc, True)
                codigo = 1
        elif args and args[0] == '-m':
            sys.argv = list(args[1:])
            sys.path = [cwd] + base_path
            if len(args) < 2:
                sys.stderr.write('Argument expected for the -m option\\n')
                codigo = 2
            else:
                try:
                    runpy.run_module(args[1], run_name='__main__', alter_sys=True)
                except SystemExit as exc:
                    codigo = sair(exc)
                except ImportError as exc:
                    if exc.name == args[1] or (exc.name is None and str(exc) == 'No module named ' + args[1]):
                        sys.stderr.write('/usr/local/bin/python: No module named ' + args[1] + '\\n')
                        codigo = 1
                    else:
                        rastro(exc)
                        codigo = 1
                except BaseException as exc:
                    rastro(exc)
                    codigo = 1
        elif args:
            caminho = args[0] if args[0].startswith('/') else (cwd.rstrip('/') + '/' + args[0])
            if not os.path.isfile(caminho):
                exibido = args[0] if args[0].startswith('/') else (cwd + '/' + args[0])
                sys.stderr.write("python: can't open file " + repr(exibido) + ": [Errno 2] No such file or directory\\n")
                codigo = 2
            else:
                sys.argv = list(args)
                sys.path = [os.path.dirname(caminho)] + base_path
                try:
                    runpy.run_path(caminho, run_name='__main__')
                except SystemExit as exc:
                    codigo = sair(exc)
                except BaseException as exc:
                    rastro(exc)
                    codigo = 1
        else:
            fonte = sys.stdin.read()
            sys.argv = ['']
            sys.path = [''] + base_path
            import types
            principal = types.ModuleType('__main__')
            try:
                exec(compile(fonte, '<stdin>', 'exec'), principal.__dict__)
            except SystemExit as exc:
                codigo = sair(exc)
            except BaseException as exc:
                rastro(exc)
                codigo = 1
    finally:
        sys.stdout.flush()
        sys.stderr.flush()
        os.chdir('/')

    textos, binarios = {}, {}
    for raiz in e['raizes']:
        for pasta, _, nomes in os.walk(raiz):
            if '__pycache__' in pasta.split('/'):
                continue
            for n in nomes:
                caminho = os.path.join(pasta, n)
                with open(caminho, 'rb') as f:
                    dados = f.read()
                try:
                    textos[caminho] = dados.decode('utf-8')
                except UnicodeDecodeError:
                    binarios[caminho] = base64.b64encode(dados).decode('ascii')
        shutil.rmtree(raiz, ignore_errors=True)
    return json.dumps({'codigo': codigo, 'arquivos': textos, 'binarios': binarios})
`;

const instalados = new WeakSet<object>();

const paraBase64 = (b: Uint8Array) => {
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
};
const deBase64 = (t: string) => Uint8Array.from(atob(t), c => c.charCodeAt(0));

/** As raízes que o Python pode tocar: as pastas do sistema ficam com o Pyodide. */
export function raizValida(caminho: string): boolean {
  return caminho !== '/' && !DO_SISTEMA.some(s => caminho === s || caminho.startsWith(`${s}/`));
}

/** Roda o `python` do contêiner. Síncrono, como o `runPython`: no worker é o worker que espera. */
export function rodarPythonNoContainer(py: PythonDoContainer, e: ExecucaoNoContainer): ResultadoNoContainer {
  if (!instalados.has(py)) {
    py.runPython(HARNESS);
    instalados.add(py);
  }
  /*
    Em bytes, e não em linhas: o modo de linhas do Pyodide só entrega a linha
    que acabou, e a pergunta do input() — "Material: ", sem quebra — se perdia
    quando o programa caía logo depois dela.
  */
  let saida = '';
  let erro = '';
  const dec1 = new TextDecoder();
  const dec2 = new TextDecoder();
  py.setStdout({ write: b => { saida += dec1.decode(b, { stream: true }); return b.length; } });
  py.setStderr({ write: b => { erro += dec2.decode(b, { stream: true }); return b.length; } });
  if (e.entrada === null) py.setStdin({ stdin: () => null });
  else {
    let entregue = false;
    const texto = e.entrada;
    py.setStdin({ stdin: () => { if (entregue) return null; entregue = true; return texto; } });
  }
  const pedido = {
    argumentos: e.argumentos,
    arquivos: e.arquivos,
    binarios: Object.fromEntries(Object.entries(e.binarios ?? {}).map(([n, b]) => [n, paraBase64(b)])),
    raizes: e.raizes.filter(raizValida),
    hosts: e.hosts ?? {},
    cwd: e.cwd,
    ambiente: e.ambiente,
    versao: e.versao,
  };
  py.globals.set('__trilha_pedido', JSON.stringify(pedido));
  const bruto = py.runPython('__trilha_container(__trilha_pedido)') as string;
  const r = JSON.parse(bruto) as { codigo: number; arquivos: Record<string, string>; binarios: Record<string, string> };
  return {
    saida, erro, codigo: r.codigo, arquivos: r.arquivos,
    binarios: Object.fromEntries(Object.entries(r.binarios).map(([n, t]) => [n, deBase64(t)])),
  };
}
