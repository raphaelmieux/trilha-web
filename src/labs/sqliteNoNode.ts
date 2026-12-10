/**
 * O `node:sqlite` do Node 22, por cima do SQLite compilado para WebAssembly.
 *
 * ── Por que o sql.js, e não o SQLite do Pyodide ──────────────────────────
 * A CC005 usa o SQLite que vem dentro do Pyodide, e por um motivo escrito
 * lá: a consulta do editor e a do programa Python precisavam ser lidas pelo
 * mesmo motor. Aqui quem pergunta é JavaScript, e o `DatabaseSync` é
 * **síncrono** — `db.prepare(...).all()` devolve na mesma linha. Doze
 * megabytes de Pyodide para responder a um JavaScript seria pagar o motor
 * inteiro de outra linguagem pelo SQLite que vem dentro dele. O sql.js é o
 * mesmo SQLite, em um megabyte, chamado de forma síncrona — e as mensagens de
 * erro são as do SQLite, iguais às que o Node repassa.
 *
 * ── O arquivo do banco sobrevive à execução ──────────────────────────────
 * É o requisito 4.4 inteiro: parar o servidor, subir de novo, e os membros
 * continuarem lá. O banco aberto por nome é guardado como bytes em `bancos`,
 * fora da pasta de texto, e volta na execução seguinte. `:memory:` não é
 * guardado em lugar nenhum — que é a diferença que a lição mostra.
 *
 * ── O que o Node faz e este também ───────────────────────────────────────
 * As linhas voltam como objeto sem protótipo — `[Object: null prototype]` no
 * `console.log` —, chaves estrangeiras vêm ligadas, e `undefined` não se liga
 * a parâmetro nenhum: é o `req.body.nome` que não veio, e o Node recusa com
 * "Provided value cannot be bound to SQLite parameter 1." em vez de gravar
 * nulo calado. `sqliteNoNode.test.ts` confere contra o `node:sqlite` de
 * verdade.
 */

/* O pedaço do sql.js que se usa. */
export interface DeclaracaoSqlJs {
  bind(valores: unknown): boolean;
  step(): boolean;
  getAsObject(): Record<string, unknown>;
  get(params?: unknown, config?: { useBigInt?: boolean }): unknown[];
  getColumnNames(): string[];
  free(): boolean;
}
export interface BancoSqlJs {
  exec(sql: string): unknown;
  prepare(sql: string): DeclaracaoSqlJs;
  getRowsModified(): number;
  export(): Uint8Array;
  close(): void;
}
export interface MotorSqlJs {
  Database: new (bytes?: Uint8Array) => BancoSqlJs;
}

export type Bancos = Record<string, Uint8Array>;

const CODIGOS: [RegExp, number][] = [
  [/^UNIQUE constraint failed/, 2067],
  [/^NOT NULL constraint failed/, 1299],
  [/^FOREIGN KEY constraint failed/, 787],
  [/^CHECK constraint failed/, 275],
  [/^PRIMARY KEY must be unique|^UNIQUE/, 1555],
];

function erroDoSqlite(e: unknown): Error {
  const msg = e instanceof Error ? e.message : String(e);
  const n = new Error(msg) as Error & Record<string, unknown>;
  const cod = CODIGOS.find(([re]) => re.test(msg))?.[1] ?? 1;
  n.code = 'ERR_SQLITE_ERROR';
  n.errcode = cod;
  n.errstr = cod === 1 ? 'SQL logic error' : 'constraint failed';
  return n;
}

function erroDeLigacao(i: number): TypeError {
  const e = new TypeError(`Provided value cannot be bound to SQLite parameter ${i}.`) as TypeError & { code: string };
  e.code = 'ERR_INVALID_ARG_TYPE';
  return e;
}

/** Os nomes dos parâmetros nomeados do comando, com o prefixo — `:nome`, `@nome`, `$nome`. */
function nomesDosParametros(sql: string): string[] {
  const nomes: string[] = [];
  const sem = sql.replace(/'(?:[^']|'')*'|"(?:[^"]|"")*"|--[^\n]*|\/\*[\s\S]*?\*\//g, ' ');
  for (const m of sem.matchAll(/[:@$]([A-Za-z_][A-Za-z0-9_]*)/g)) if (!nomes.includes(m[0])) nomes.push(m[0]);
  return nomes;
}

const ligavel = (v: unknown) =>
  v === null || typeof v === 'number' || typeof v === 'bigint' || typeof v === 'string' || ArrayBuffer.isView(v);

function semProtototipo(o: Record<string, unknown>) {
  const r: Record<string, unknown> = Object.create(null);
  for (const [k, v] of Object.entries(o)) r[k] = typeof v === 'bigint' ? Number(v) : v;
  return r;
}

export function criarSqlite(motor: MotorSqlJs, bancos: Bancos) {
  const abertos = new Set<{ nome: string | null; banco: BancoSqlJs; chaves: boolean }>();

  /** Grava em `bancos` o que os bancos abertos por nome têm agora. */
  const guardar = () => {
    for (const a of abertos) {
      if (a.nome === null) continue;
      bancos[a.nome] = a.banco.export();
      /* Exportar fecha e reabre o banco por dentro, e com isso o pragma
         volta ao padrão do SQLite: sem a linha abaixo, a chave estrangeira
         deixaria de valer depois do primeiro pedido. */
      if (a.chaves) a.banco.exec('PRAGMA foreign_keys = ON');
    }
  };

  class StatementSync {
    #sql: string;
    #dono: { banco: BancoSqlJs } | null;
    #nomes: string[];
    constructor(sql: string, dono: { banco: BancoSqlJs }) {
      this.#sql = sql;
      this.#dono = dono;
      this.#nomes = nomesDosParametros(sql);
    }
    get sourceSQL() { return this.#sql; }
    #executar<T>(args: unknown[], cada: (d: DeclaracaoSqlJs) => T): T {
      if (!this.#dono) throw new Error('statement has been finalized');
      let d: DeclaracaoSqlJs;
      try { d = this.#dono.banco.prepare(this.#sql); } catch (e) { throw erroDoSqlite(e); }
      try {
        const primeiro = args[0];
        const nomeado = primeiro !== null && typeof primeiro === 'object' && !Array.isArray(primeiro) && !ArrayBuffer.isView(primeiro);
        if (nomeado) {
          const valores: Record<string, unknown> = {};
          for (const [k, v] of Object.entries(primeiro as Record<string, unknown>)) {
            const alvo = /^[:@$]/.test(k) ? k : this.#nomes.find(n => n.slice(1) === k);
            if (!alvo || !this.#nomes.includes(alvo)) {
              const e = new Error(`Unknown named parameter '${k}'`) as Error & { code: string };
              e.code = 'ERR_INVALID_STATE';
              throw e;
            }
            if (!ligavel(v)) throw erroDeLigacao(this.#nomes.indexOf(alvo) + 1);
            valores[alvo] = v;
          }
          d.bind(valores);
        } else if (args.length > 0) {
          args.forEach((v, i) => { if (!ligavel(v)) throw erroDeLigacao(i + 1); });
          try { d.bind(args); } catch (e) { throw erroDoSqlite(e); }
        }
        try { return cada(d); } catch (e) { throw erroDoSqlite(e); }
      } finally {
        d.free();
      }
    }
    run(...args: unknown[]) {
      const dono = this.#dono;
      return this.#executar(args, d => {
        while (d.step()) { /* consome */ }
        const changes = dono!.banco.getRowsModified();
        const r = dono!.banco.prepare('SELECT last_insert_rowid() AS id');
        r.step();
        const lastInsertRowid = Number(r.getAsObject().id);
        r.free();
        return { lastInsertRowid, changes };
      });
    }
    get(...args: unknown[]) {
      return this.#executar(args, d => (d.step() ? semProtototipo(d.getAsObject()) : undefined));
    }
    all(...args: unknown[]) {
      return this.#executar(args, d => {
        const linhas: Record<string, unknown>[] = [];
        while (d.step()) linhas.push(semProtototipo(d.getAsObject()));
        return linhas;
      });
    }
    *iterate(...args: unknown[]) {
      yield* this.all(...args);
    }
    setReadBigInts() { return undefined; }
    setAllowBareNamedParameters() { return undefined; }
  }

  class DatabaseSync {
    #aberto: { nome: string | null; banco: BancoSqlJs; chaves: boolean } | null = null;
    #caminho: string;
    #opcoes: Record<string, unknown>;
    constructor(caminho: unknown, opcoes: Record<string, unknown> = {}) {
      if (typeof caminho !== 'string') {
        const e = new TypeError('The "path" argument must be a string, Uint8Array, or URL without null bytes.') as TypeError & { code: string };
        e.code = 'ERR_INVALID_ARG_TYPE';
        throw e;
      }
      this.#caminho = caminho;
      this.#opcoes = opcoes;
      if (opcoes.open !== false) this.open();
    }
    get isOpen() { return this.#aberto !== null; }
    open() {
      if (this.#aberto) {
        const e = new Error('database is already open') as Error & { code: string };
        e.code = 'ERR_INVALID_STATE';
        throw e;
      }
      const nome = this.#caminho === ':memory:' || this.#caminho === '' ? null
        : this.#caminho.replace(/^\/projeto\//, '').replace(/^\.\//, '');
      const banco = new motor.Database(nome !== null ? bancos[nome] : undefined);
      const chaves = this.#opcoes.enableForeignKeyConstraints !== false;
      if (chaves) banco.exec('PRAGMA foreign_keys = ON');
      this.#aberto = { nome, banco, chaves };
      abertos.add(this.#aberto);
      if (nome !== null && !(nome in bancos)) bancos[nome] = banco.export();
    }
    #exigir() {
      if (!this.#aberto) {
        const e = new Error('database is not open') as Error & { code: string };
        e.code = 'ERR_INVALID_STATE';
        throw e;
      }
      return this.#aberto;
    }
    exec(sql: unknown) {
      const a = this.#exigir();
      try { a.banco.exec(String(sql)); } catch (e) { throw erroDoSqlite(e); }
    }
    prepare(sql: unknown) {
      const a = this.#exigir();
      try { a.banco.prepare(String(sql)).free(); } catch (e) { throw erroDoSqlite(e); }
      return new StatementSync(String(sql), a);
    }
    close() {
      const a = this.#exigir();
      if (a.nome !== null) bancos[a.nome] = a.banco.export();
      a.banco.close();
      abertos.delete(a);
      this.#aberto = null;
    }
  }

  return { modulo: { DatabaseSync, StatementSync }, guardar };
}
