import type { Executor } from './javaExecucao';
import { NATIVOS } from './javaNativos';
import { type Valor, Obj, Vetor, Caixa, ehTexto, texto, novoTexto, encaixar } from './javaValores';
import type { BancoSqlJs, DeclaracaoSqlJs } from './sqliteNoNode';

/**
 * O JDBC do sqlite-jdbc 3.47.1.0, por cima do SQLite do navegador.
 *
 * ── O banco é o SQLite de verdade, e as conversões também ────────────────
 * Quem guarda e consulta é o sql.js, o mesmo SQLite compilado para
 * WebAssembly que a CC-BE001 e a CC-BE002 usam. E as conversões do
 * `ResultSet` passam por ele: `getString` de um número real é o texto que o
 * SQLite escreve (`7.0`, `1.0e+20`), e `getInt` de um texto é o número que o
 * SQLite lê do começo dele (`'12'` dá 12, `'Ana'` dá 0). O driver de verdade
 * chama `sqlite3_column_text` e `sqlite3_column_int`; o `CAST` daqui faz a
 * mesma conta, e uma conversão escrita em TypeScript erraria a primeira casa
 * decimal que o SQLite arredonda diferente.
 *
 * ── As esquisitices do driver ficam ──────────────────────────────────────
 * Elas não são enfeite: são o que o desbravador vai encontrar no computador
 * do clube, e `javaJdbc.test.ts` as confere contra o sqlite-jdbc de verdade.
 * Ler antes do `next()` devolve a primeira linha, porque o driver já deu o
 * primeiro passo no cursor ao executar. Ler depois do fim devolve nulo e zero,
 * sem erro. Executar o mesmo `Statement` de novo reaproveita o mesmo
 * `ResultSet`, e quem guardou o anterior passa a ler o novo. `executeQuery`
 * de um `INSERT` insere e só depois reclama. E a chave estrangeira não vale:
 * o sqlite-jdbc não liga o `PRAGMA foreign_keys`, e o membro de uma unidade
 * que não existe entra calado.
 *
 * ── Um arquivo, um banco ─────────────────────────────────────────────────
 * Duas conexões para o mesmo arquivo dividem o mesmo banco aberto: é o jeito
 * mais comum de escrever o primeiro DAO, com uma conexão nova em cada método,
 * e os dois enxergam o que o outro gravou. O banco volta para os bytes do
 * projeto quando a última conexão fecha, e no fim do programa — e o que
 * estava numa transação sem `commit` volta atrás, que é o que o SQLite faz
 * quando o processo termina.
 */

const SQLITE = 'org.sqlite.jdbc4';
const CON = `${SQLITE}.JDBC4Connection`;
const ST = `${SQLITE}.JDBC4Statement`;
const PS = `${SQLITE}.JDBC4PreparedStatement`;
const RS = `${SQLITE}.JDBC4ResultSet`;

interface ArquivoAberto {
  nome: string | null;
  banco: BancoSqlJs;
  refs: number;
  emTransacao: boolean;
  /** Os cursores que leram o arquivo e ainda têm linha por ler: cada um segura a leitura. */
  leitores: Set<Cursor>;
  /** A conexão com transação aberta que já escreveu: ela segura a escrita até o commit. */
  escritor: Conexao | null;
}

interface Conexao {
  arq: ArquivoAberto;
  fechada: boolean;
  autoCommit: boolean;
}

interface Comando {
  con: Conexao;
  fechado: boolean;
  /** O SQL do `PreparedStatement`; nulo no `Statement`, que recebe o SQL a cada chamada. */
  sql: string | null;
  parametros: Valor[];
  quantosParametros: number;
  rs: Obj | null;
  contagem: number;
  lote: (string | Valor[])[];
}

interface Cursor {
  dono: Comando | null;
  declaracao: DeclaracaoSqlJs | null;
  colunas: string[];
  linha: unknown[] | null;
  /** O primeiro passo já foi dado: o primeiro `next()` só o revela. */
  pendente: boolean;
  fechado: boolean;
  ultimoNulo: boolean;
}

/* ── Estado do programa ──────────────────────────────────────────────── */

const abertos = new WeakMap<Executor, Map<string, ArquivoAberto>>();
const declaracoes = new WeakMap<Executor, Set<DeclaracaoSqlJs>>();

function arquivosDe(ex: Executor) {
  let m = abertos.get(ex);
  if (!m) abertos.set(ex, (m = new Map()));
  return m;
}

function soltar(ex: Executor, d: DeclaracaoSqlJs | null) {
  if (!d) return;
  declaracoes.get(ex)?.delete(d);
  d.free();
}

function guardarDeclaracao(ex: Executor, d: DeclaracaoSqlJs) {
  let s = declaracoes.get(ex);
  if (!s) declaracoes.set(ex, (s = new Set()));
  s.add(d);
}

/**
 * Fecha o que o programa deixou aberto e grava os bancos nos bytes do
 * projeto. O que estava numa transação sem `commit` volta atrás.
 */
export function fecharBancos(ex: Executor) {
  for (const d of declaracoes.get(ex) ?? []) d.free();
  declaracoes.delete(ex);
  for (const arq of arquivosDe(ex).values()) fecharArquivo(ex, arq);
  abertos.delete(ex);
}

function fecharArquivo(ex: Executor, arq: ArquivoAberto) {
  if (arq.emTransacao) {
    try { arq.banco.exec('ROLLBACK'); } catch { /* já não havia transação */ }
    arq.emTransacao = false;
  }
  if (arq.nome !== null && ex.opcoes.bancos) ex.opcoes.bancos[arq.nome] = arq.banco.export();
  arq.banco.close();
  arquivosDe(ex).delete(arq.nome ?? '');
}

/* ── Exceções ────────────────────────────────────────────────────────── */

const sqlEx = (ex: Executor, msg: string, estado: string | null = null, codigo = 0): never =>
  ex.lancarCom('java.sql.SQLException', [novoTexto(msg), estado === null ? null : novoTexto(estado), codigo]);

/** Os códigos do `SQLiteErrorCode` do driver: o nome e a frase que ele põe antes da mensagem do SQLite. */
const CODIGOS: Record<number, [string, string]> = {
  1: ['SQLITE_ERROR', 'SQL error or missing database'],
  20: ['SQLITE_MISMATCH', 'Data type mismatch'],
  275: ['SQLITE_CONSTRAINT_CHECK', 'A CHECK constraint failed'],
  787: ['SQLITE_CONSTRAINT_FOREIGNKEY', 'A foreign key constraint failed'],
  1299: ['SQLITE_CONSTRAINT_NOTNULL', 'A NOT NULL constraint failed'],
  1555: ['SQLITE_CONSTRAINT_PRIMARYKEY', 'A PRIMARY KEY constraint failed'],
  2067: ['SQLITE_CONSTRAINT_UNIQUE', 'A UNIQUE constraint failed'],
};

/** A chave primária da tabela, pelas colunas: é ela que separa o `UNIQUE` da `PRIMARY KEY` na mesma mensagem. */
function chavePrimaria(banco: BancoSqlJs, tabela: string): string[] {
  try {
    const d = banco.prepare(`PRAGMA table_info("${tabela.replace(/"/g, '""')}")`);
    const pk: [number, string][] = [];
    while (d.step()) {
      const r = d.getAsObject();
      if (Number(r.pk) > 0) pk.push([Number(r.pk), String(r.name)]);
    }
    d.free();
    return pk.sort((a, b) => a[0] - b[0]).map(x => x[1]);
  } catch {
    return [];
  }
}

function codigoDoErro(banco: BancoSqlJs, msg: string): number {
  if (/^NOT NULL constraint failed/.test(msg)) return 1299;
  if (/^FOREIGN KEY constraint failed/.test(msg)) return 787;
  if (/^CHECK constraint failed/.test(msg)) return 275;
  if (/^datatype mismatch/.test(msg)) return 20;
  const u = /^UNIQUE constraint failed: (.+)$/.exec(msg);
  if (u) {
    const cols = u[1].split(', ');
    const tabela = cols[0].slice(0, cols[0].indexOf('.'));
    const pk = chavePrimaria(banco, tabela);
    const nomes = cols.map(c => c.slice(c.indexOf('.') + 1));
    return pk.length === nomes.length && pk.every((c, i) => c === nomes[i]) ? 1555 : 2067;
  }
  return 1;
}

/** O erro do SQLite, como o driver o embrulha: `[SQLITE_ERROR] SQL error or missing database (no such table: x)`. */
function erroDoSqlite(ex: Executor, banco: BancoSqlJs, e: unknown): never {
  const msg = e instanceof Error ? e.message : String(e);
  const cod = codigoDoErro(banco, msg);
  const [nome, frase] = CODIGOS[cod];
  return ex.lancarCom('org.sqlite.SQLiteException', [novoTexto(`[${nome}] ${frase} (${msg})`), cod & 0xff]);
}

function noBanco<T>(ex: Executor, banco: BancoSqlJs, f: () => T): T {
  try {
    return f();
  } catch (e) {
    /* O sql.js lança `Error` puro; a exceção do Java e o limite de passos são outras classes e passam direto. */
    if (e instanceof Error && e.constructor === Error) return erroDoSqlite(ex, banco, e);
    throw e;
  }
}

/* ── As travas do arquivo ─────────────────────────────────────────────

  Duas conexões para o mesmo arquivo dividem o banco, e o SQLite as separa
  por travas: a leitura que ainda tem linha por ler segura o arquivo, e a
  escrita de outra conexão espera os três segundos do driver e desiste com
  SQLITE_BUSY. É o primeiro DAO de todo mundo — contar as linhas e, com o
  ResultSet ainda aberto, inserir por outra conexão —, e o simulador deixava
  passar. Medido no sqlite-jdbc 3.47.1.0: a leitura esgotada, vazia ou
  fechada solta o arquivo; a da mesma conexão não atrapalha; o SELECT que não
  lê tabela nenhuma (a constante, as chaves geradas) não segura nada; e o
  CREATE TABLE IF NOT EXISTS de uma tabela que já existe não escreve.

  O que lê e o que escreve sai do próprio SQLite, pelo opcode Transaction do
  EXPLAIN — adivinhar pelo texto erraria justamente no IF NOT EXISTS.

  O que não se imita: a conexão que lê durante a transação de outra vê aqui o
  que ainda não teve commit, porque o banco do sql.js é um só.
*/

type Acesso = 'nada' | 'le' | 'escreve';

function acessoDe(banco: BancoSqlJs, sql: string): Acesso {
  let d: DeclaracaoSqlJs | null = null;
  try {
    d = banco.prepare(`EXPLAIN ${sql}`);
    let a: Acesso = 'nada';
    while (d.step()) {
      const linha = d.get();
      if (linha[1] === 'Transaction') {
        if (Number(linha[3]) >= 1) return 'escreve';
        a = 'le';
      }
    }
    return a;
  } catch {
    /* O SQL que não prepara dá o erro dele no caminho de sempre. */
    return 'nada';
  } finally {
    d?.free();
  }
}

const ocupado = (ex: Executor): never =>
  ex.lancarCom('org.sqlite.SQLiteException', [novoTexto('[SQLITE_BUSY] The database file is locked (database is locked)'), 5]);

/** Alguma outra conexão segura o arquivo: uma leitura por terminar, ou (`tambemEscrita`) uma transação que escreveu. */
function travadoPorOutra(con: Conexao, tambemEscrita: boolean): boolean {
  for (const l of con.arq.leitores) if (l.dono && l.dono.con !== con) return true;
  return tambemEscrita && con.arq.escritor !== null && con.arq.escritor !== con;
}

function soltarLeitura(c: Cursor) {
  c.dono?.con.arq.leitores.delete(c);
}

/* ── Conexão ─────────────────────────────────────────────────────────── */

function semDriver(ex: Executor, url: string): never {
  return sqlEx(ex, `No suitable driver found for ${url}`, '08001');
}

function conectar(ex: Executor, urlV: Valor): Obj {
  if (urlV === null) return sqlEx(ex, 'The url cannot be null', '08001');
  const url = texto(urlV as string);
  /* O driver só existe quando a dependência está no classpath: é por ela que `jdbc:sqlite:` acha quem atenda. */
  if (!ex.a.classes.has('org.sqlite.JDBC') || !url.startsWith('jdbc:sqlite:')) semDriver(ex, url);
  const motor = ex.opcoes.sqlite;
  if (!motor) throw new Error('O SQLite do simulador não foi carregado: rode com o motor do sql.js nas opções.');
  let caminho = url.slice('jdbc:sqlite:'.length);
  const memoria = caminho === '' || caminho === ':memory:';
  const raiz = ex.opcoes.raiz ?? '';
  if (!memoria) {
    if (raiz && caminho.startsWith(`${raiz}/`)) caminho = caminho.slice(raiz.length + 1);
    caminho = caminho.replace(/^(\.\/)+/, '');
    const pasta = caminho.includes('/') ? caminho.slice(0, caminho.lastIndexOf('/')) : '';
    if (pasta && !pastaExiste(ex, pasta)) {
      sqlEx(ex, `path to '${caminho}': '${raiz ? `${raiz}/` : ''}${pasta}' does not exist`);
    }
  }
  const chave = memoria ? '' : caminho;
  const mapa = arquivosDe(ex);
  let arq = memoria ? undefined : mapa.get(chave);
  if (!arq) {
    const bytes = memoria ? undefined : ex.opcoes.bancos?.[caminho];
    arq = { nome: memoria ? null : caminho, banco: new motor.Database(bytes), refs: 0, emTransacao: false, leitores: new Set(), escritor: null };
    if (!memoria) mapa.set(chave, arq);
    /* Abrir um arquivo que não existe cria o arquivo vazio, como o SQLite cria. */
    if (!memoria && ex.opcoes.bancos && !(caminho in ex.opcoes.bancos)) ex.opcoes.bancos[caminho] = new Uint8Array();
  }
  arq.refs++;
  const o = new Obj(ex.classe(CON));
  o.nativo = { arq, fechada: false, autoCommit: true } satisfies Conexao;
  return o;
}

function pastaExiste(ex: Executor, pasta: string): boolean {
  const pre = `${pasta}/`;
  for (const n of ex.arquivos.keys()) if (n.startsWith(pre)) return true;
  for (const n of Object.keys(ex.opcoes.bancos ?? {})) if (n.startsWith(pre)) return true;
  return (ex.opcoes.pastas ?? []).some(p => p === pasta || p.startsWith(pre));
}

NATIVOS['java.sql.DriverManager.getConnection(String)'] = (ex, _eu, [url]) => conectar(ex, url);
NATIVOS['java.sql.DriverManager.getConnection(String,String,String)'] = (ex, _eu, [url]) => conectar(ex, url);

NATIVOS['java.lang.Class.forName(String)'] = (ex, _eu, [n]) => {
  if (n === null) ex.lancar('java.lang.NullPointerException', null);
  const nome = texto(n as string);
  const c = [...ex.a.classes.values()].find(k => k.binario === nome);
  if (!c) return ex.lancar('java.lang.ClassNotFoundException', nome);
  ex.iniciar(c);
  return ex.objetoDeClasse(c);
};

const conexao = (eu: Valor) => (eu as Obj).nativo as Conexao;

function conexaoAberta(ex: Executor, eu: Valor): Conexao {
  const c = conexao(eu);
  if (c.fechada) sqlEx(ex, 'database connection closed');
  return c;
}

function novoComando(ex: Executor, con: Conexao, q: string, sql: string | null): Obj {
  const o = new Obj(ex.classe(q));
  const quantos = sql === null ? 0 : contarParametros(sql);
  o.nativo = { con, fechado: false, sql, parametros: new Array(quantos).fill(null), quantosParametros: quantos, rs: null, contagem: -1, lote: [] } satisfies Comando;
  return o;
}

/** Os `?` do comando, fora de texto e de comentário. */
function contarParametros(sql: string): number {
  const sem = sql.replace(/'(?:[^']|'')*'|"(?:[^"]|"")*"|--[^\n]*|\/\*[\s\S]*?\*\//g, ' ');
  return (sem.match(/\?/g) ?? []).length;
}

NATIVOS[`${CON}.createStatement()`] = (ex, eu) => novoComando(ex, conexaoAberta(ex, eu), ST, null);
NATIVOS[`${CON}.prepareStatement(String)`] = (ex, eu, [sql]) => preparar(ex, eu, sql);
NATIVOS[`${CON}.prepareStatement(String,int)`] = (ex, eu, [sql]) => preparar(ex, eu, sql);

function preparar(ex: Executor, eu: Valor, sqlV: Valor): Obj {
  const con = conexaoAberta(ex, eu);
  if (sqlV === null) ex.lancar('java.lang.NullPointerException', null);
  const sql = texto(sqlV as string);
  /* O driver prepara na hora: o erro de SQL sai no `prepareStatement`, e não no `execute`. */
  noBanco(ex, con.arq.banco, () => con.arq.banco.prepare(sql).free());
  return novoComando(ex, con, PS, sql);
}

NATIVOS[`${CON}.setAutoCommit(boolean)`] = (ex, eu, [v]) => {
  const c = conexaoAberta(ex, eu);
  const novo = v as boolean;
  if (c.autoCommit === novo) return null;
  c.autoCommit = novo;
  if (!novo) {
    noBanco(ex, c.arq.banco, () => c.arq.banco.exec('BEGIN'));
    c.arq.emTransacao = true;
  } else {
    if (c.arq.escritor === c && travadoPorOutra(c, false)) {
      c.autoCommit = false;
      ocupado(ex);
    }
    noBanco(ex, c.arq.banco, () => c.arq.banco.exec('COMMIT'));
    c.arq.emTransacao = false;
    if (c.arq.escritor === c) c.arq.escritor = null;
  }
  return null;
};
NATIVOS[`${CON}.getAutoCommit()`] = (ex, eu) => conexaoAberta(ex, eu).autoCommit;
NATIVOS[`${CON}.commit()`] = (ex, eu) => {
  const c = conexaoAberta(ex, eu);
  if (c.autoCommit) sqlEx(ex, 'database in auto-commit mode');
  /* O commit precisa do arquivo inteiro: a leitura de outra conexão o recusa, e a transação continua aberta. */
  if (c.arq.escritor === c && travadoPorOutra(c, false)) ocupado(ex);
  noBanco(ex, c.arq.banco, () => c.arq.banco.exec('COMMIT; BEGIN'));
  if (c.arq.escritor === c) c.arq.escritor = null;
  return null;
};
NATIVOS[`${CON}.rollback()`] = (ex, eu) => {
  const c = conexaoAberta(ex, eu);
  if (c.autoCommit) sqlEx(ex, 'database in auto-commit mode');
  noBanco(ex, c.arq.banco, () => c.arq.banco.exec('ROLLBACK; BEGIN'));
  if (c.arq.escritor === c) c.arq.escritor = null;
  return null;
};
NATIVOS[`${CON}.close()`] = (ex, eu) => {
  const c = conexao(eu);
  if (c.fechada) return null;
  c.fechada = true;
  for (const l of [...c.arq.leitores]) if (l.dono?.con === c) c.arq.leitores.delete(l);
  if (c.arq.escritor === c) c.arq.escritor = null;
  if (!c.autoCommit && c.arq.emTransacao) {
    try { c.arq.banco.exec('ROLLBACK'); } catch { /* nada aberto */ }
    c.arq.emTransacao = false;
  }
  if (--c.arq.refs === 0) {
    for (const d of declaracoes.get(ex) ?? []) d.free();
    declaracoes.get(ex)?.clear();
    fecharArquivo(ex, c.arq);
  }
  return null;
};
NATIVOS[`${CON}.isClosed()`] = (_ex, eu) => conexao(eu).fechada;

/* ── Comandos ────────────────────────────────────────────────────────── */

const comando = (eu: Valor) => (eu as Obj).nativo as Comando;

/*
  O comando fechado continua executando no sqlite-jdbc 3.47.1.0: o `close()`
  solta o cursor e mais nada. Quem guarda isso é o `isClosed()`, que passa a
  dizer `true`; travar aqui ensinaria uma regra que o driver não cobra.
*/
function comandoAberto(ex: Executor, eu: Valor): Comando {
  const c = comando(eu);
  if (c.con.fechada) sqlEx(ex, 'The database has been closed');
  return c;
}

function totalDeMudancas(banco: BancoSqlJs): number {
  const d = banco.prepare('SELECT total_changes()');
  d.step();
  const n = Number(d.get()[0]);
  d.free();
  return n;
}

function fecharCursorDoComando(ex: Executor, c: Comando) {
  if (!c.rs) return;
  const cur = c.rs.nativo as Cursor;
  soltarLeitura(cur);
  soltar(ex, cur.declaracao);
  cur.declaracao = null;
  cur.linha = null;
  cur.pendente = false;
}

function lerLinha(d: DeclaracaoSqlJs): unknown[] {
  return d.get(null, { useBigInt: true });
}

/**
 * Executa a consulta e deixa o cursor no primeiro passo, como o driver
 * deixa. O `ResultSet` é o mesmo objeto a cada execução do comando.
 */
function consultar(ex: Executor, c: Comando, sql: string, valores: Valor[] | null): Obj {
  const banco = c.con.arq.banco;
  fecharCursorDoComando(ex, c);
  const d = noBanco(ex, banco, () => banco.prepare(sql));
  guardarDeclaracao(ex, d);
  const colunas = d.getColumnNames();
  if (valores) noBanco(ex, banco, () => d.bind(valores.map(paraSqlite)));
  if (colunas.length === 0) {
    noBanco(ex, banco, () => { while (d.step()) { /* executa */ } });
    soltar(ex, d);
    sqlEx(ex, 'query does not return ResultSet', 'SQLITE_DONE', 101);
  }
  const tem = noBanco(ex, banco, () => d.step());
  if (!c.rs) c.rs = new Obj(ex.classe(RS));
  const cur: Cursor = { dono: c, declaracao: d, colunas, linha: tem ? lerLinha(d) : null, pendente: tem, fechado: false, ultimoNulo: false };
  c.rs.nativo = cur;
  if (tem && acessoDe(banco, sql) !== 'nada') c.con.arq.leitores.add(cur);
  c.contagem = -1;
  return c.rs;
}

/** Roda o SQL e conta o que mudou: `executeUpdate` de dois `INSERT` separados por `;` devolve 2. */
function atualizar(ex: Executor, c: Comando, sql: string, valores: Valor[] | null): number {
  const banco = c.con.arq.banco;
  fecharCursorDoComando(ex, c);
  const escreve = acessoDe(banco, sql) === 'escreve';
  /*
    Dentro de uma transação, escrever só reserva o arquivo, e a leitura da
    outra conexão continua: quem espera por ela é o commit. Fora, cada
    escrita é o próprio commit, e espera já.
  */
  if (escreve && (c.con.autoCommit ? travadoPorOutra(c.con, true) : c.con.arq.escritor !== null && c.con.arq.escritor !== c.con)) ocupado(ex);
  const antes = totalDeMudancas(banco);
  if (valores) {
    const d = noBanco(ex, banco, () => banco.prepare(sql));
    try {
      noBanco(ex, banco, () => { d.bind(valores.map(paraSqlite)); while (d.step()) { /* executa */ } });
    } finally {
      d.free();
    }
  } else {
    noBanco(ex, banco, () => banco.exec(sql));
  }
  c.contagem = totalDeMudancas(banco) - antes;
  if (escreve && !c.con.autoCommit) c.con.arq.escritor = c.con;
  return c.contagem;
}

function paraSqlite(v: Valor): unknown {
  if (v === null) return null;
  if (ehTexto(v)) return texto(v);
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (v instanceof Caixa) return v.tipo === 'Boolean' ? (v.v ? 1 : 0) : v.tipo === 'Character' ? String.fromCharCode(v.v as number) : v.v;
  return v;
}

const sqlDe = (ex: Executor, v: Valor): string => {
  if (v === null) ex.lancar('java.lang.NullPointerException', null);
  return texto(v as string);
};

NATIVOS[`${ST}.executeQuery(String)`] = (ex, eu, [sql]) => consultar(ex, comandoAberto(ex, eu), sqlDe(ex, sql), null);
NATIVOS[`${ST}.executeUpdate(String)`] = (ex, eu, [sql]) => atualizar(ex, comandoAberto(ex, eu), sqlDe(ex, sql), null);
NATIVOS[`${ST}.execute(String)`] = (ex, eu, [sql]) => executar(ex, comandoAberto(ex, eu), sqlDe(ex, sql), null);

function executar(ex: Executor, c: Comando, sql: string, valores: Valor[] | null): boolean {
  const banco = c.con.arq.banco;
  const d = noBanco(ex, banco, () => banco.prepare(sql));
  const consulta = d.getColumnNames().length > 0;
  d.free();
  if (consulta) {
    consultar(ex, c, sql, valores);
    return true;
  }
  atualizar(ex, c, sql, valores);
  return false;
}

NATIVOS[`${ST}.close()`] = (ex, eu) => {
  const c = comando(eu);
  fecharCursorDoComando(ex, c);
  if (c.rs) (c.rs.nativo as Cursor).fechado = true;
  c.fechado = true;
  return null;
};
NATIVOS[`${ST}.isClosed()`] = (_ex, eu) => comando(eu).fechado || comando(eu).con.fechada;
NATIVOS[`${ST}.getResultSet()`] = (ex, eu) => {
  const c = comandoAberto(ex, eu);
  return c.contagem === -1 ? c.rs : null;
};
NATIVOS[`${ST}.getUpdateCount()`] = (ex, eu) => comandoAberto(ex, eu).contagem;
NATIVOS[`${ST}.getConnection()`] = (ex, eu) => {
  const c = comando(eu);
  const o = new Obj(ex.classe(CON));
  o.nativo = c.con;
  return o;
};
NATIVOS[`${ST}.getGeneratedKeys()`] = (ex, eu) => {
  const c = comandoAberto(ex, eu);
  const chaves: Comando = { ...c, rs: null, sql: null, parametros: [], quantosParametros: 0, lote: [] };
  return consultar(ex, chaves, 'SELECT last_insert_rowid()', null);
};
NATIVOS[`${ST}.addBatch(String)`] = (ex, eu, [sql]) => {
  comandoAberto(ex, eu).lote.push(sqlDe(ex, sql));
  return null;
};
NATIVOS[`${ST}.clearBatch()`] = (ex, eu) => {
  comandoAberto(ex, eu).lote = [];
  return null;
};
NATIVOS[`${ST}.executeBatch()`] = (ex, eu) => {
  const c = comandoAberto(ex, eu);
  const lote = c.lote;
  c.lote = [];
  const contagens = lote.map(item => (typeof item === 'string' ? atualizar(ex, c, item, null) : atualizar(ex, c, c.sql!, item)));
  return new Vetor({ k: 'prim', nome: 'int' }, contagens);
};

/* ── PreparedStatement ───────────────────────────────────────────────── */

function ligar(ex: Executor, eu: Valor, i: number, v: Valor) {
  const c = comandoAberto(ex, eu);
  /* O driver guarda os valores num vetor do tamanho exato: o índice errado é o do Java, contado do zero. */
  if (i < 1 || i > c.quantosParametros) ex.lancar('java.lang.ArrayIndexOutOfBoundsException', `Index ${i - 1} out of bounds for length ${c.quantosParametros}`);
  c.parametros[i - 1] = v;
  return null;
}

NATIVOS[`${PS}.setNull(int,int)`] = (ex, eu, [i]) => ligar(ex, eu, i as number, null);
NATIVOS[`${PS}.setBoolean(int,boolean)`] = (ex, eu, [i, v]) => ligar(ex, eu, i as number, v ? 1 : 0);
NATIVOS[`${PS}.setInt(int,int)`] = (ex, eu, [i, v]) => ligar(ex, eu, i as number, v);
NATIVOS[`${PS}.setLong(int,long)`] = (ex, eu, [i, v]) => ligar(ex, eu, i as number, v);
NATIVOS[`${PS}.setDouble(int,double)`] = (ex, eu, [i, v]) => ligar(ex, eu, i as number, v);
NATIVOS[`${PS}.setString(int,String)`] = (ex, eu, [i, v]) => ligar(ex, eu, i as number, v === null ? null : texto(v as string));
NATIVOS[`${PS}.setObject(int,Object)`] = (ex, eu, [i, v]) => ligar(ex, eu, i as number, v);
NATIVOS[`${PS}.clearParameters()`] = (ex, eu) => {
  const c = comandoAberto(ex, eu);
  c.parametros.fill(null);
  return null;
};
NATIVOS[`${PS}.executeQuery()`] = (ex, eu) => {
  const c = comandoAberto(ex, eu);
  return consultar(ex, c, c.sql!, c.parametros);
};
NATIVOS[`${PS}.executeUpdate()`] = (ex, eu) => {
  const c = comandoAberto(ex, eu);
  return atualizar(ex, c, c.sql!, c.parametros);
};
NATIVOS[`${PS}.execute()`] = (ex, eu) => {
  const c = comandoAberto(ex, eu);
  return executar(ex, c, c.sql!, c.parametros);
};
NATIVOS[`${PS}.addBatch()`] = (ex, eu) => {
  const c = comandoAberto(ex, eu);
  c.lote.push([...c.parametros]);
  return null;
};

/* ── ResultSet ───────────────────────────────────────────────────────── */

const cursor = (eu: Valor) => (eu as Obj).nativo as Cursor;

function cursorAberto(ex: Executor, eu: Valor): Cursor {
  const c = cursor(eu);
  if (c.fechado) sqlEx(ex, 'ResultSet closed');
  return c;
}

NATIVOS[`${RS}.next()`] = (ex, eu) => {
  const c = cursor(eu);
  if (c.fechado || !c.declaracao) return false;
  if (c.pendente) {
    c.pendente = false;
    return true;
  }
  if (c.linha === null) return false;
  const banco = c.dono!.con.arq.banco;
  const d = c.declaracao;
  const tem = noBanco(ex, banco, () => d.step());
  c.linha = tem ? lerLinha(d) : null;
  if (!tem) soltarLeitura(c);
  return tem;
};
NATIVOS[`${RS}.close()`] = (ex, eu) => {
  const c = cursor(eu);
  soltarLeitura(c);
  soltar(ex, c.declaracao);
  c.declaracao = null;
  c.fechado = true;
  return null;
};
NATIVOS[`${RS}.isClosed()`] = (_ex, eu) => cursor(eu).fechado;
NATIVOS[`${RS}.wasNull()`] = (ex, eu) => cursorAberto(ex, eu).ultimoNulo;

function indice(ex: Executor, c: Cursor, col: Valor): number {
  if (typeof col === 'number') {
    if (col < 1 || col > c.colunas.length) sqlEx(ex, `column ${col} out of bounds [1,${c.colunas.length}]`);
    return col - 1;
  }
  if (col === null) sqlEx(ex, "no such column: 'null'");
  const nome = texto(col as string);
  const i = c.colunas.findIndex(x => x.toLowerCase() === nome.toLowerCase());
  if (i < 0) sqlEx(ex, `no such column: '${nome}'`);
  return i;
}

function valorBruto(ex: Executor, eu: Valor, col: Valor): unknown {
  const c = cursorAberto(ex, eu);
  const i = indice(ex, c, col);
  const v = c.linha ? c.linha[i] : null;
  c.ultimoNulo = v === null || v === undefined;
  return v ?? null;
}

/** Converte pelo próprio SQLite: `CAST`, que faz a conta do `sqlite3_column_*` que o driver chama. */
function converter(eu: Valor, v: unknown, para: 'TEXT' | 'INTEGER' | 'REAL'): unknown {
  const banco = cursor(eu).dono!.con.arq.banco;
  /* `+ 0.0` mantém o real como real: o sql.js liga 7.0 como o inteiro 7, e o texto sairia "7" em vez de "7.0". */
  const expr = typeof v === 'number' ? '(?1 + 0.0)' : '?1';
  const d = banco.prepare(`SELECT CAST(${expr} AS ${para})`);
  d.bind([v as number | string | bigint]);
  d.step();
  const r = lerLinha(d)[0];
  d.free();
  return r;
}

const comoTexto = (eu: Valor, v: unknown): string | null =>
  v === null ? null : typeof v === 'string' ? v : typeof v === 'bigint' ? v.toString() : String(converter(eu, v, 'TEXT'));

function comoLongo(eu: Valor, v: unknown): bigint {
  if (v === null) return 0n;
  if (typeof v === 'bigint') return v;
  const r = converter(eu, v, 'INTEGER');
  return typeof r === 'bigint' ? r : BigInt(Math.trunc(Number(r)));
}

function comoReal(eu: Valor, v: unknown): number {
  if (v === null) return 0;
  if (typeof v === 'number') return v;
  if (typeof v === 'bigint') return Number(v);
  return Number(converter(eu, v, 'REAL'));
}

const getters: [string, (ex: Executor, eu: Valor, v: unknown) => Valor][] = [
  ['getString', (_ex, eu, v) => { const s = comoTexto(eu, v); return s === null ? null : novoTexto(s); }],
  ['getInt', (_ex, eu, v) => Number(BigInt.asIntN(32, comoLongo(eu, v)))],
  ['getLong', (_ex, eu, v) => comoLongo(eu, v)],
  ['getDouble', (_ex, eu, v) => comoReal(eu, v)],
  ['getBoolean', (_ex, eu, v) => BigInt.asIntN(32, comoLongo(eu, v)) !== 0n],
  ['getObject', (_ex, _eu, v) => {
    if (v === null) return null;
    if (typeof v === 'bigint') return v >= -2147483648n && v <= 2147483647n ? encaixar('Integer', Number(v)) : encaixar('Long', v);
    if (typeof v === 'number') return encaixar('Double', v);
    if (typeof v === 'string') return novoTexto(v);
    return null;
  }],
];
for (const [nome, f] of getters) {
  for (const p of ['int', 'String']) {
    NATIVOS[`${RS}.${nome}(${p})`] = (ex, eu, [col]) => f(ex, eu, valorBruto(ex, eu, col));
  }
}

NATIVOS[`${RS}.findColumn(String)`] = (ex, eu, [col]) => indice(ex, cursorAberto(ex, eu), col) + 1;
NATIVOS[`${RS}.getMetaData()`] = (ex, eu) => {
  cursorAberto(ex, eu);
  return eu;
};
NATIVOS[`${RS}.getColumnCount()`] = (ex, eu) => cursorAberto(ex, eu).colunas.length;
NATIVOS[`${RS}.getColumnLabel(int)`] = (ex, eu, [i]) => novoTexto(cursorAberto(ex, eu).colunas[indice(ex, cursor(eu), i)]);
NATIVOS[`${RS}.getColumnName(int)`] = (ex, eu, [i]) => novoTexto(cursorAberto(ex, eu).colunas[indice(ex, cursor(eu), i)]);
