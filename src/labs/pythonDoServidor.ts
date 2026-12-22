/**
 * O que o Python do contêiner da CC-IE002 ganha para ser um servidor: o
 * `psycopg` que fala com o Postgres simulado e o `http.server` que fica de pé
 * esperando pedidos.
 *
 * Os dois são Python, e rodam no mesmo interpretador do programa. O psycopg
 * não abre conexão nenhuma: cada chamada atravessa para o TypeScript pela
 * função `__trilha_pg`, que acha o contêiner do banco pela rede do projeto e
 * roda o comando no Postgres simulado. As exceções têm as classes, os nomes
 * e os módulos do psycopg 3.2.3 — `psycopg.errors.UniqueViolation` é filha de
 * `psycopg.IntegrityError` —, e é isso que faz o `except` do aplicativo pegar
 * o que pegaria no computador do clube.
 *
 * O traceback que o psycopg deixaria tem linhas de dentro dele
 * (`site-packages/psycopg/connection.py`, linha 119): elas vão em
 * `_trilha_quadros`, copiadas do psycopg de verdade, e o traceback do
 * contêiner as escreve depois das do programa.
 *
 * O servidor não abre porta: o `serve_forever` levanta um aviso que o
 * contêiner entende como "ficou de pé", e cada pedido que chega depois é
 * entregue ao handler do programa por um soquete de mentira. O erro dentro do
 * handler sai no bloco do `socketserver` do Python 3.12, com as linhas dele.
 */

export const PYTHON_DO_SERVIDOR = `
def __trilha_instalar_servidor():
    import sys, types, json, socketserver, http.server, email.utils, time, io, base64

    SITE = '/usr/local/lib/python3.12/site-packages/psycopg'

    def modulo(nome, arquivo):
        m = types.ModuleType(nome)
        m.__file__ = arquivo
        return m

    pg = modulo('psycopg', SITE + '/__init__.py')
    erros = modulo('psycopg.errors', SITE + '/errors.py')
    pg.errors = erros

    def classe(nome, base, mod='psycopg'):
        c = type(nome, (base,), {})
        c.__module__ = mod
        return c

    Error = classe('Error', Exception)
    Warning_ = classe('Warning', Exception)
    InterfaceError = classe('InterfaceError', Error)
    DatabaseError = classe('DatabaseError', Error)
    DataError = classe('DataError', DatabaseError)
    OperationalError = classe('OperationalError', DatabaseError)
    IntegrityError = classe('IntegrityError', DatabaseError)
    InternalError = classe('InternalError', DatabaseError)
    ProgrammingError = classe('ProgrammingError', DatabaseError)
    NotSupportedError = classe('NotSupportedError', DatabaseError)
    for c in (Error, InterfaceError, DatabaseError, DataError, OperationalError, IntegrityError, InternalError, ProgrammingError, NotSupportedError):
        setattr(pg, c.__name__, c)
        setattr(erros, c.__name__, c)
    pg.Warning = Warning_
    POR_CODIGO = {}
    for nome, base, cod in [
        ('UniqueViolation', IntegrityError, '23505'), ('NotNullViolation', IntegrityError, '23502'),
        ('ForeignKeyViolation', IntegrityError, '23503'), ('CheckViolation', IntegrityError, '23514'),
        ('UndefinedTable', ProgrammingError, '42P01'), ('UndefinedColumn', ProgrammingError, '42703'),
        ('SyntaxError', ProgrammingError, '42601'), ('DuplicateTable', ProgrammingError, '42P07'),
        ('DatatypeMismatch', ProgrammingError, '42804'), ('UndefinedObject', ProgrammingError, '42704'),
        ('InvalidTextRepresentation', DataError, '22P02'), ('InFailedSqlTransaction', InternalError, '25P02'),
        ('NumericValueOutOfRange', DataError, '22003'),
    ]:
        c = classe(nome, base, 'psycopg.errors')
        setattr(erros, nome, c)
        POR_CODIGO[cod] = c

    LIB = SITE

    def levantar(r, quadros):
        cls = POR_CODIGO.get(r.get('codigo'), DatabaseError if r.get('codigo') else OperationalError)
        e = cls(r['mensagem'])
        e.sqlstate = r.get('codigo')
        e._trilha_quadros = quadros
        raise e

    def chamar(pedido):
        return json.loads(__trilha_pg(json.dumps(pedido)))

    def em_dolar(query, params):
        if params is None:
            return query, []
        if isinstance(params, dict):
            nomes = []
            def troca(m):
                n = m.group(1)
                if n not in nomes:
                    nomes.append(n)
                return '$' + str(nomes.index(n) + 1)
            import re
            q = re.sub(r'%\\(([A-Za-z_][A-Za-z0-9_]*)\\)s', troca, query).replace('%%', '%')
            return q, [params[n] for n in nomes]
        partes = query.split('%%')
        n = 0
        saida = []
        for p in partes:
            pedacos = p.split('%s')
            for i, x in enumerate(pedacos):
                saida.append(x)
                if i < len(pedacos) - 1:
                    n += 1
                    saida.append('$' + str(n))
            saida.append('%')
        return ''.join(saida)[:-1], list(params)

    def valor(v):
        import decimal, datetime
        if v is None or isinstance(v, (bool, int, float, str)):
            return v
        if isinstance(v, (decimal.Decimal, datetime.date)):
            return str(v)
        return str(v)

    class Cursor:
        def __init__(self, con):
            self.connection = con
            self._linhas = []
            self.rowcount = -1
            self.description = None
            self.closed = False

        def _executar(self, query, params, quadros):
            q, ps = em_dolar(query, params)
            r = chamar({'op': 'execute', 'sid': self.connection._sid, 'sql': q, 'params': [valor(p) for p in ps], 'autocommit': self.connection.autocommit})
            if 'erro' in r:
                levantar(r['erro'], quadros)
            self._linhas = [tuple(l) for l in r.get('linhas') or []]
            self.description = [(c, None, None, None, None, None, None) for c in r['colunas']] if r.get('colunas') else None
            self.rowcount = r.get('rowcount', -1)
            return self

        def execute(self, query, params=None, *, prepare=None, binary=None):
            return self._executar(query, params, [(LIB + '/cursor.py', 97, 'execute', 'raise ex.with_traceback(None)')])

        def fetchone(self):
            return self._linhas.pop(0) if self._linhas else None

        def fetchall(self):
            r, self._linhas = self._linhas, []
            return r

        def fetchmany(self, size=1):
            r, self._linhas = self._linhas[:size], self._linhas[size:]
            return r

        def __iter__(self):
            while self._linhas:
                yield self._linhas.pop(0)

        def close(self):
            self.closed = True

        def __enter__(self):
            return self

        def __exit__(self, *a):
            self.close()

    class Connection:
        def __init__(self, sid):
            self._sid = sid
            self.autocommit = False
            self.closed = False

        def cursor(self):
            return Cursor(self)

        def execute(self, query, params=None, *, prepare=None, binary=False):
            return Cursor(self)._executar(query, params, [(LIB + '/connection.py', 251, 'execute', 'raise ex.with_traceback(None)')])

        def commit(self):
            chamar({'op': 'commit', 'sid': self._sid})

        def rollback(self):
            chamar({'op': 'rollback', 'sid': self._sid})

        def close(self):
            if not self.closed:
                chamar({'op': 'close', 'sid': self._sid})
                self.closed = True

        def __enter__(self):
            return self

        def __exit__(self, tipo, valor_, tb):
            if not self.closed:
                if tipo is None:
                    self.commit()
                else:
                    self.rollback()
                self.close()

    def conninfo(texto):
        r = {}
        if texto.startswith(('postgresql://', 'postgres://')):
            from urllib.parse import urlparse, unquote
            u = urlparse(texto)
            if u.hostname: r['host'] = u.hostname
            if u.port: r['port'] = u.port
            if u.username: r['user'] = unquote(u.username)
            if u.password: r['password'] = unquote(u.password)
            if u.path and u.path != '/': r['dbname'] = u.path[1:]
            return r
        for parte in texto.split():
            if '=' in parte:
                k, v = parte.split('=', 1)
                r[k] = v
        return r

    def connect(conninfo_='', *, autocommit=False, **kwargs):
        p = conninfo(conninfo_)
        p.update(kwargs)
        r = chamar({'op': 'connect', 'host': p.get('host'), 'port': int(p.get('port', 5432)), 'user': p.get('user'), 'password': p.get('password'), 'dbname': p.get('dbname')})
        if 'erro' in r:
            if r['erro'].get('dns'):
                levantar(r['erro'], [
                    (LIB + '/connection.py', 98, 'connect', 'attempts = conninfo_attempts(params)', (11, 36)),
                    (LIB + '/_conninfo_attempts.py', 50, 'conninfo_attempts', 'raise e.OperationalError(str(last_exc))'),
                ])
            levantar(r['erro'], [(LIB + '/connection.py', 119, 'connect', 'raise last_ex.with_traceback(None)')])
        con = Connection(r['sid'])
        con.autocommit = autocommit
        return con

    pg.connect = connect
    pg.Connection = Connection
    pg.Cursor = Cursor
    pg.__version__ = '3.2.3'

    # ── O servidor ──────────────────────────────────────────────────────────
    class Servindo(BaseException):
        def __init__(self, servidor):
            self.servidor = servidor

    def iniciar(self, server_address, RequestHandlerClass, bind_and_activate=True):
        self.server_address = server_address
        self.RequestHandlerClass = RequestHandlerClass
        self.socket = None
        self.server_name = 'localhost'
        self.server_port = server_address[1]

    def para_sempre(self, poll_interval=0.5):
        raise Servindo(self)

    socketserver.TCPServer.__init__ = iniciar
    socketserver.BaseServer.serve_forever = para_sempre
    socketserver.TCPServer.server_close = lambda self: None
    http.server.BaseHTTPRequestHandler.sys_version = 'Python/3.12.16'

    estado = {'agora': 0}
    def data(self, timestamp=None):
        return email.utils.formatdate(estado['agora'] if timestamp is None else timestamp, usegmt=True)
    def data_do_log(self):
        a, m, d, hh, mm, ss, *_ = time.gmtime(estado['agora'])
        return '%02d/%3s/%04d %02d:%02d:%02d' % (d, self.monthname[m], a, hh, mm, ss)
    http.server.BaseHTTPRequestHandler.date_time_string = data
    http.server.BaseHTTPRequestHandler.log_date_time_string = data_do_log

    class Soquete:
        def __init__(self, pedido):
            self.entrada = io.BytesIO(pedido)
            self.saida = bytearray()
        def makefile(self, modo, *a, **k):
            if 'r' in modo:
                return self.entrada
            soquete = self
            class Escreve(io.RawIOBase):
                def writable(self):
                    return True
                def write(self, b):
                    soquete.saida.extend(b)
                    return len(b)
            return io.BufferedWriter(Escreve())
        def sendall(self, b):
            self.saida.extend(b)
        def settimeout(self, t):
            pass
        def setsockopt(self, *a):
            pass
        def getsockname(self):
            return ('0.0.0.0', 0)
        def shutdown(self, *a):
            pass
        def close(self):
            pass

    # ── O tabulate ───────────────────────────────────────────────────────────
    # O formato "simple" do tabulate 0.9.0, que é o que a lição usa: número à
    # direita e texto à esquerda, duas colunas de folga no cabeçalho, e sem
    # cabeçalho a linha de traços em cima e embaixo.
    tab = modulo('tabulate', '/usr/local/lib/python3.12/site-packages/tabulate/__init__.py')
    def eh_numero(v):
        if isinstance(v, bool):
            return False
        if isinstance(v, (int, float)):
            return True
        if isinstance(v, str):
            try:
                float(v)
                return True
            except ValueError:
                return False
        return False
    def tabulate(dados, headers=(), tablefmt='simple', **kw):
        if tablefmt != 'simple':
            raise NotImplementedError('[simulador] o tabulate deste laboratório escreve só o formato "simple"')
        linhas = [list(l) for l in dados]
        cab = list(headers)
        n = max([len(cab)] + [len(l) for l in linhas]) if (linhas or cab) else 0
        for l in linhas:
            l.extend([None] * (n - len(l)))
        cab = cab + [''] * (n - len(cab))
        textos = [['' if v is None else str(v) for v in l] for l in linhas]
        direita = [bool(linhas) and all(eh_numero(l[k]) for l in linhas if l[k] is not None) and any(l[k] is not None for l in linhas) for k in range(n)]
        # A coluna de números com casa decimal se alinha pela vírgula: o 2 fica embaixo do 5 de 5.5.
        for k in range(n):
            if not direita[k] or not any('.' in t[k] for t in textos):
                continue
            inteiro = max(len(t[k].split('.')[0]) for t in textos if t[k])
            fracao = max(len(t[k]) - len(t[k].split('.')[0]) for t in textos if t[k])
            for t in textos:
                if t[k]:
                    parte = t[k].split('.')[0]
                    t[k] = parte.rjust(inteiro) + t[k][len(parte):].ljust(fracao)
        larg = [max([len(cab[k]) + (2 if headers else 0)] + [len(t[k]) for t in textos]) for k in range(n)]
        def alinhar(t, k):
            return t.rjust(larg[k]) if direita[k] else t.ljust(larg[k])
        def juntar(celulas):
            return '  '.join(celulas).rstrip()
        traco = '  '.join('-' * w for w in larg)
        saida = []
        if headers:
            saida.append(juntar([alinhar(cab[k], k) for k in range(n)]))
            saida.append(traco)
        else:
            saida.append(traco)
        for t in textos:
            saida.append(juntar([alinhar(t[k], k) for k in range(n)]))
        if not headers:
            saida.append(traco)
        return '\\n'.join(saida)
    tab.tabulate = tabulate
    tab.__version__ = '0.9.0'

    return {'psycopg': pg, 'erros': erros, 'Servindo': Servindo, 'Soquete': Soquete, 'estado': estado, 'tabulate': tab}
`;

/** As linhas do socketserver do Python 3.12.16 entre o laço do servidor e o método do handler. */
export const QUADROS_DO_HANDLER = [
  ['/usr/local/lib/python3.12/socketserver.py', 318, '_handle_request_noblock', 'self.process_request(request, client_address)'],
  ['/usr/local/lib/python3.12/socketserver.py', 349, 'process_request', 'self.finish_request(request, client_address)'],
  ['/usr/local/lib/python3.12/socketserver.py', 362, 'finish_request', 'self.RequestHandlerClass(request, client_address, self)'],
  ['/usr/local/lib/python3.12/socketserver.py', 766, '__init__', 'self.handle()'],
  ['/usr/local/lib/python3.12/http/server.py', 440, 'handle', 'self.handle_one_request()'],
  ['/usr/local/lib/python3.12/http/server.py', 428, 'handle_one_request', 'method()'],
] as const;
