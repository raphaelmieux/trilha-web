import type { InfoDeTipo, MembroInfo, MetodoInfo } from './csharpAnalisador';
import type { Expr } from './csharpSintaxe';
import { type Tipo, DYN, nom, semAnul } from './csharpTipos';
import { Executor, Falha, ExcecaoCs, Objeto, Funcao, Tarefa, Colecao, EnumValor, DataCs, type Valor } from './csharpExecucao';
import type { Nativo } from './csharpNativos';
import { Dec } from './csharpValores';
import { textoDeDecimal } from './jsonDoDotnet';
import { utc } from './csharpObjetos';
import type { BancoSqlJs, Bancos, MotorSqlJs } from './sqliteNoNode';

/**
 * O EF Core 8 com o provedor do SQLite, na parte que a CC-BE002 ensina:
 * o `DbContext` com os `DbSet`, o `EnsureCreated`, as consultas do LINQ e o
 * `SaveChanges`.
 *
 * ── A consulta é SQL, e roda no SQLite ───────────────────────────────────
 * `db.Membros.Where(m => m.Idade > 12).OrderBy(m => m.Nome)` não filtra
 * nada na memória: vira o SQL que o EF Core escreveria, e o SQL roda no
 * SQLite do sql.js. Não é capricho — ordenar no SQLite segue a ordem dele
 * (maiúscula antes de minúscula, acento depois de tudo), e não a do C#; e
 * filtrar com um método do programa (`Util.Dobro(m.Idade)`) não traduz, e
 * o EF Core recusa. Rodar o LINQ na memória daria a lista certa na ordem
 * errada, sem erro nenhum.
 *
 * O SQL sai no terminal como o EF Core o escreve, `Executed DbCommand`, com
 * os parâmetros dele (`@__minimo_0`) e os nomes que ele dá. O que o
 * tradutor daqui não sabe traduzir sai como limite do simulador.
 *
 * ── O rastreamento ───────────────────────────────────────────────────────
 * Cada `DbContext` guarda as entidades que leu e o valor de cada
 * propriedade na hora em que leu. O `SaveChanges` compara, e escreve só o
 * que mudou — e só as colunas que mudaram. Ler duas vezes a mesma linha
 * devolve o mesmo objeto. O que foi acrescentado e não salvo não aparece em
 * consulta nenhuma, porque a consulta é no banco.
 *
 * ── O banco é um arquivo ─────────────────────────────────────────────────
 * `Data Source=clube.db` é um arquivo na pasta do projeto, e sobrevive a
 * parar e subir o servidor. Esquecer o `EnsureCreated` é o "no such table"
 * do SQLite, como no computador do clube.
 */

/* ────────────────────────────────────────────────────────────────────────
   O mapeamento
   ──────────────────────────────────────────────────────────────────────── */

interface Coluna {
  m: MembroInfo;
  nome: string;
  tipo: Tipo;
  sql: 'INTEGER' | 'TEXT' | 'REAL';
  aceitaNulo: boolean;
  chave: boolean;
}

interface Entidade {
  info: InfoDeTipo;
  tabela: string;
  alias: string;
  colunas: Coluna[];
  chave: Coluna;
}

const INTEIROS = new Set(['int', 'long', 'short', 'byte', 'uint', 'ulong', 'sbyte', 'ushort', 'bool']);
const TIPO_DO_PARAMETRO: Record<string, string> = {
  int: 'Int32', long: 'Int64', short: 'Int16', byte: 'Byte', bool: 'Boolean', double: 'Double', float: 'Single',
  decimal: 'Decimal', DateTime: 'DateTime',
};

/* ────────────────────────────────────────────────────────────────────────
   As peças
   ──────────────────────────────────────────────────────────────────────── */

type Estado = 'Unchanged' | 'Added' | 'Modified' | 'Deleted';

interface Entrada {
  e: Objeto;
  ent: Entidade;
  estado: Estado;
  original: Map<string, Valor>;
  ordem: number;
}

class Contexto {
  arquivo: string | null = null;
  configurado = false;
  /**
   * O contexto que veio do `AddDbContext` escreve no log do ASP.NET. O que se
   * cria com `new` usa o registro de log de dentro do EF Core, que não escreve
   * em lugar nenhum: o SQL dele não aparece no terminal.
   */
  registra = false;
  entradas: Entrada[] = [];
  descartado = false;
  contador = 0;
  constructor(public obj: Objeto) {}
}

/** A consulta que ainda não rodou: o `DbSet` e tudo o que se encadeou nele. */
export class Consulta {
  constructor(
    public ctx: Contexto,
    public ent: Entidade,
    public filtros: Funcao[] = [],
    public ordens: { f: Funcao; desc: boolean }[] = [],
    public pular: Valor = undefined,
    public tomar: Valor = undefined,
    public projecao: Funcao | null = null,
    public rastrear = true,
    public elem: Tipo = DYN,
  ) {}

  com(mudanca: Partial<Consulta>): Consulta {
    const c = new Consulta(this.ctx, this.ent, [...this.filtros], [...this.ordens], this.pular, this.tomar, this.projecao, this.rastrear, this.elem);
    Object.assign(c, mudanca);
    return c;
  }
}

/** O que o tradutor não sabe levar para SQL: o EF Core de verdade às vezes traduz, e aqui é limite. */
class SemTraducao extends Error {}

/** O método escrito por quem estuda: o EF Core não tem o que pôr no SQL no lugar dele, e recusa a consulta inteira. */
class MetodoSemTraducao extends SemTraducao {
  constructor(public qualificado: string) { super(`o método ${qualificado}`); }
}

/** A tradução de uma expressão: o SQL e a força com que ele se prende aos vizinhos. */
interface Sql { sql: string; prec: number; tipo?: Tipo; coluna?: Coluna; ehLogico?: boolean }

const PREC = { or: 1, and: 2, not: 3, cmp: 4, concat: 5, soma: 6, mult: 7, prim: 9 };

/* ────────────────────────────────────────────────────────────────────────
   O EF Core
   ──────────────────────────────────────────────────────────────────────── */

export interface AnfitriaoDoEf {
  ex: Executor;
  bancos: Bancos;
  sqlite?: MotorSqlJs;
  log(nivel: 'info' | 'warn' | 'fail', categoria: string, texto: string): void;
  /** O nível que a configuração deixa sair para a categoria. */
  permite(categoria: string, nivel: 'info' | 'warn' | 'fail'): boolean;
  peca(k: string, tipo: string, extra?: Record<string, unknown>): Objeto;
  pecaDe(v: Valor): { k: string; [x: string]: unknown } | undefined;
}

export class EfCore {
  contextos = new WeakMap<Objeto, Contexto>();
  entidades = new Map<InfoDeTipo, Entidade>();
  abertos = new Map<string, BancoSqlJs>();
  emTransacao = false;

  /* Campo com tipo escrito, e não getter: é o que deixa o TypeScript saber que depois de `lancar` nada roda. */
  readonly ex: Executor;

  constructor(public a: AnfitriaoDoEf) {
    this.ex = a.ex;
    a.ex.enumeradores.push(v => (v instanceof Consulta ? this.lista(v, 'ToList') : undefined));
  }

  /* ── O modelo ── */

  entidade(info: InfoDeTipo, tabela?: string): Entidade {
    const ja = this.entidades.get(info);
    if (ja) return ja;
    const colunas: Coluna[] = [];
    for (const nivel of [...this.ex.cadeia(info)].reverse()) {
      if (nivel.biblioteca) continue;
      for (const m of nivel.membros.values()) {
        if (m.campo || m.estatico || m.acesso !== 'public' || !m.temGet || (!m.temSet && !m.init) || m.calculada) continue;
        const s = semAnul(m.tipo);
        if (s.k !== 'nom') throw new Falha(`a propriedade ${info.nome}.${m.nome} numa tabela do EF Core`);
        const enumInfo = this.ex.analise.tipos.get(s.nome);
        let sql: Coluna['sql'];
        if (INTEIROS.has(s.nome) || enumInfo?.tipo === 'enum') sql = 'INTEGER';
        else if (s.nome === 'double' || s.nome === 'float') sql = 'REAL';
        else if (s.nome === 'string' || s.nome === 'decimal' || s.nome === 'DateTime' || s.nome === 'char') sql = 'TEXT';
        else throw new Falha(`a relação entre entidades (${info.nome}.${m.nome}) no EF Core`);
        const aceitaNulo = m.tipo.k === 'anul';
        colunas.push({ m, nome: m.nome, tipo: m.tipo, sql, aceitaNulo, chave: false });
      }
    }
    const chave = colunas.find(c => c.nome.toLowerCase() === 'id') ?? colunas.find(c => c.nome.toLowerCase() === `${info.nome.toLowerCase()}id`);
    if (!chave) {
      this.ex.lancar('InvalidOperationException', `The entity type '${info.nome}' requires a primary key to be defined. If you intended to use a keyless entity type, call 'HasNoKey' in 'OnModelCreating'. For more information on keyless entity types, see https://go.microsoft.com/fwlink/?linkid=2141943.`);
    }
    chave.chave = true;
    const ent: Entidade = { info, tabela: tabela ?? info.nome, alias: info.nome[0].toLowerCase(), colunas, chave };
    this.entidades.set(info, ent);
    return ent;
  }

  /** Os `DbSet` que o contexto declara, na ordem da classe: são as tabelas do banco. */
  tabelasDo(info: InfoDeTipo): { prop: MembroInfo; ent: Entidade }[] {
    const r: { prop: MembroInfo; ent: Entidade }[] = [];
    for (const nivel of [...this.ex.cadeia(info)].reverse()) {
      if (nivel.biblioteca) continue;
      for (const m of nivel.membros.values()) {
        const s = semAnul(m.tipo);
        if (m.estatico || s.k !== 'nom' || s.nome !== 'DbSet' || !s.args[0]) continue;
        const a = semAnul(s.args[0]);
        const ei = a.k === 'nom' ? this.ex.analise.tipos.get(a.nome) : undefined;
        if (ei) r.push({ prop: m, ent: this.entidade(ei, m.nome) });
      }
    }
    return r;
  }

  /* ── O contexto ── */

  contexto(o: Valor): Contexto {
    if (!(o instanceof Objeto)) this.ex.lancar('NullReferenceException');
    let c = this.contextos.get(o);
    if (!c) { c = new Contexto(o); this.contextos.set(o, c); }
    return c;
  }

  /**
   * O provedor do contexto, escolhido na primeira vez: pelas opções do
   * `AddDbContext` e depois pelo `OnConfiguring`. Sem nenhum, a recusa vem já
   * no `Set<T>()`, que é onde o EF Core monta os serviços do contexto.
   */
  provedor(c: Contexto): string {
    if (c.descartado) {
      this.ex.lancar('ObjectDisposedException', `Cannot access a disposed context instance. A common cause of this error is disposing a context instance that was resolved from dependency injection and then later trying to use the same context instance elsewhere in your application. This may occur if you are calling 'Dispose' on the context instance, or wrapping it in a using statement. If you are using dependency injection, you should let the dependency injection container take care of disposing context instances.\nObject name: '${c.obj.tipo.nome}'.`);
    }
    if (!c.configurado) {
      c.configurado = true;
      const m = this.ex.acharVirtual(c.obj.tipo, 'OnConfiguring', 1);
      if (m && !m.dono?.biblioteca) {
        const construtor = this.a.peca('opcoes', 'DbContextOptionsBuilder', { arquivo: null });
        this.ex.chamarMetodo(m, c.obj, [construtor], c.obj.tipo);
        c.arquivo = (this.a.pecaDe(construtor)?.arquivo as string | null) ?? c.arquivo;
      }
    }
    if (!c.arquivo) {
      this.ex.lancar('InvalidOperationException', "No database provider has been configured for this DbContext. A provider can be configured by overriding the 'DbContext.OnConfiguring' method or by using 'AddDbContext' on the application service provider. If 'AddDbContext' is used, then also ensure that your DbContext type accepts a DbContextOptions<TContext> object in its constructor and passes it to the base constructor for DbContext.");
    }
    return c.arquivo;
  }

  /** O banco do contexto, aberto na primeira vez. */
  banco(c: Contexto): { b: BancoSqlJs; arquivo: string; novo: boolean } {
    this.provedor(c);
    if (!c.arquivo) throw new Falha('o provedor do contexto');
    if (!this.a.sqlite) throw new Falha('o SQLite carregado (o banco ainda não baixou)');
    let b = this.abertos.get(c.arquivo);
    let novo = false;
    if (!b) {
      novo = !(c.arquivo in this.a.bancos);
      b = new this.a.sqlite.Database(this.a.bancos[c.arquivo]);
      this.abertos.set(c.arquivo, b);
      this.guardar(c.arquivo);
    }
    return { b, arquivo: c.arquivo, novo };
  }

  guardar(arquivo: string): void {
    const b = this.abertos.get(arquivo);
    if (b && arquivo !== ':memory:') this.a.bancos[arquivo] = b.export();
  }

  /* ── O log ── */

  parametrosNoLog(ps: { nome: string; v: Valor; t?: Tipo }[]): string {
    return ps.map(p => {
      const s = p.t ? semAnul(p.t) : undefined;
      const nome = s?.k === 'nom' ? s.nome : typeof p.v === 'string' ? 'string' : '';
      const enumInfo = s?.k === 'nom' ? this.ex.analise.tipos.get(s.nome) : undefined;
      let extra = '';
      if (nome === 'string' || typeof p.v === 'string') extra = typeof p.v === 'string' ? ` (Size = ${p.v.length})` : '';
      else if (enumInfo?.tipo === 'enum') extra = ' (DbType = Int32)';
      else if (TIPO_DO_PARAMETRO[nome]) extra = ` (DbType = ${TIPO_DO_PARAMETRO[nome]})`;
      return `${p.nome}='?'${extra}`;
    }).join(', ');
  }

  executar(c: Contexto, sql: string, ps: { nome: string; v: Valor; t?: Tipo }[], ler: boolean): { linhas: Record<string, unknown>[] } {
    const { b, arquivo } = this.banco(c);
    const cabeca = `[Parameters=[${this.parametrosNoLog(ps)}], CommandType='Text', CommandTimeout='30']`;
    const valores: Record<string, unknown> = {};
    for (const p of ps) valores[p.nome] = this.paraSqlite(p.v);
    try {
      const st = b.prepare(sql);
      const linhas: Record<string, unknown>[] = [];
      try {
        st.bind(valores);
        while (st.step()) linhas.push(st.getAsObject());
      } finally {
        st.free();
      }
      if (this.a.permite('Microsoft.EntityFrameworkCore.Database.Command', 'info')) {
        if (c.registra) this.a.log('info', 'Microsoft.EntityFrameworkCore.Database.Command[20101]', `Executed DbCommand (0ms) ${cabeca}\n${sql}`);
      }
      /* O `export` do sql.js encerra a transação aberta: dentro dela, grava-se no fim. */
      if (!ler && !this.emTransacao) this.guardar(arquivo);
      return { linhas };
    } catch (e) {
      if (!(e instanceof Error) || e instanceof ExcecaoCs || e instanceof Falha) throw e;
      if (c.registra && this.a.permite('Microsoft.EntityFrameworkCore.Database.Command', 'fail')) {
        this.a.log('fail', 'Microsoft.EntityFrameworkCore.Database.Command[20102]', `Failed executing DbCommand (0ms) ${cabeca}\n${sql}`);
      }
      const codigo = /constraint failed/i.test(e.message) ? 19 : 1;
      const obj = this.ex.criarExcecao('SqliteException', `SQLite Error ${codigo}: '${e.message}'.`);
      obj.campos.set('SqliteErrorCode', codigo);
      throw this.ex.excecao(obj);
    }
  }

  /* ── Valores ── */

  paraSqlite(v: Valor): unknown {
    if (v === null || v === undefined) return null;
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (v instanceof EnumValor) return v.num;
    if (v instanceof Dec) return decimalNoSqlite(v);
    if (v instanceof DataCs) return dataNoSqlite(v);
    if (typeof v === 'number' || typeof v === 'string') return v;
    if (typeof v === 'object' && 'cod' in v) return String.fromCharCode((v as { cod: number }).cod);
    throw new Falha('gravar este valor no SQLite');
  }

  doSqlite(x: unknown, t: Tipo): Valor {
    if (x === null || x === undefined) return null;
    const s = semAnul(t);
    if (s.k !== 'nom') return x as Valor;
    if (s.nome === 'bool') return x !== 0;
    if (s.nome === 'decimal') return Dec.de(String(x).replace(/^(-?)\./, '$10.'));
    if (s.nome === 'DateTime') return lerDataDoSqlite(String(x));
    const info = this.ex.analise.tipos.get(s.nome);
    if (info?.tipo === 'enum') {
      const n = Number(x);
      const i = info.valores.findIndex((nome, k) => this.ex.valorDoEnum(info, nome, k) === n);
      return new EnumValor(info, i >= 0 ? info.valores[i] : String(n), n);
    }
    if (s.nome === 'double' || s.nome === 'float' || INTEIROS.has(s.nome)) return Number(x);
    return x as Valor;
  }

  /** A entidade da linha: a que o contexto já rastreia, ou uma nova, montada e rastreada. */
  materializar(c: Contexto, ent: Entidade, linha: Record<string, unknown>, rastrear: boolean): Objeto {
    const chave = this.doSqlite(linha[ent.chave.nome], ent.chave.tipo);
    if (rastrear) {
      const ja = c.entradas.find(x => x.ent === ent && x.estado !== 'Added' && this.ex.iguais(this.ex.lerMembro(x.e, ent.chave.m), chave));
      if (ja) return ja.e;
    }
    const publicos = ent.info.construtores.filter(k => k.acesso === 'public');
    const vazio = publicos.find(k => k.params.length === 0);
    let o: Objeto;
    if (vazio) {
      o = this.ex.construir(ent.info, [], vazio, []);
      for (const col of ent.colunas) this.ex.escreverMembro(o, col.m, this.doSqlite(linha[col.nome], col.tipo));
    } else {
      const ctor = publicos.find(k => k.params.every(p => ent.colunas.some(col => col.nome.toLowerCase() === p.nome.toLowerCase())));
      if (!ctor) throw new Falha(`montar ${ent.info.nome} sem um construtor que o EF Core saiba usar`);
      const valores = ctor.params.map(p => {
        const col = ent.colunas.find(x => x.nome.toLowerCase() === p.nome.toLowerCase())!;
        return this.doSqlite(linha[col.nome], col.tipo);
      });
      o = this.ex.construir(ent.info, [], ctor, valores);
      for (const col of ent.colunas) {
        if (ctor.params.some(p => p.nome.toLowerCase() === col.nome.toLowerCase())) continue;
        this.ex.escreverMembro(o, col.m, this.doSqlite(linha[col.nome], col.tipo));
      }
    }
    if (rastrear) c.entradas.push({ e: o, ent, estado: 'Unchanged', original: this.foto(o, ent), ordem: c.contador++ });
    return o;
  }

  foto(o: Objeto, ent: Entidade): Map<string, Valor> {
    return new Map(ent.colunas.map(col => [col.nome, this.ex.lerMembro(o, col.m)]));
  }

  /* ── A tradução ── */

  /** Traduz o corpo de uma lambda; `params` são os parâmetros que já foram tirados da consulta. */
  traduzir(f: Funcao, ent: Entidade, params: { nome: string; v: Valor; t?: Tipo }[]): Sql {
    const lam = f.lambda;
    if (!lam || lam.params.length !== 1 || lam.corpo.k === 'bloco') throw new SemTraducao('uma lambda com corpo de bloco');
    return this.expr(lam.corpo, lam.params[0].nome, ent, f, params);
  }

  /** O que não depende da entidade vira parâmetro, com o nome que o EF Core dá: `@__minimo_0`. */
  parametro(e: Expr, f: Funcao, params: { nome: string; v: Valor; t?: Tipo }[]): Sql {
    const v = this.ex.avaliar(e, f.contexto as Parameters<Executor['avaliar']>[1]);
    const t = this.ex.analise.tipoDe.get(e);
    const base = e.k === 'nome' ? e.nome : e.k === 'membro' && e.alvo.k === 'nome' ? `${e.alvo.nome}_${e.nome}` : 'p';
    const nome = `@__${base}_${params.length}`;
    params.push({ nome, v, t });
    return { sql: nome, prec: PREC.prim, tipo: t };
  }

  usaParametro(e: Expr, p: string): boolean {
    let usa = false;
    const ver = (x: unknown): void => {
      if (usa || !x || typeof x !== 'object') return;
      const o = x as { k?: string; nome?: string };
      if (o.k === 'nome' && o.nome === p) { usa = true; return; }
      if (o.k === 'lambda') return;
      for (const v of Object.values(x as Record<string, unknown>)) {
        if (Array.isArray(v)) v.forEach(ver);
        else if (v && typeof v === 'object') ver(v);
      }
    };
    ver(e);
    return usa;
  }

  literal(e: Expr): Sql | null {
    switch (e.k) {
      case 'num': return { sql: e.tipo === 'decimal' ? `'${e.v.replace(/[mM]$/, '')}'` : e.v.replace(/[dDfFmMlLuU]+$/, ''), prec: PREC.prim, tipo: nom(e.tipo) };
      case 'texto': return { sql: `'${e.v.replace(/'/g, "''")}'`, prec: PREC.prim, tipo: nom('string') };
      case 'bool': return { sql: e.v ? '1' : '0', prec: PREC.prim, tipo: nom('bool') };
      default: return null;
    }
  }

  expr(e: Expr, p: string, ent: Entidade, f: Funcao, params: { nome: string; v: Valor; t?: Tipo }[]): Sql {
    if (e.k === 'paren') return this.expr(e.e, p, ent, f, params);
    if (!this.usaParametro(e, p)) {
      const lit = this.literal(e);
      if (lit) return lit;
      if (e.k === 'null') return { sql: 'NULL', prec: PREC.prim };
      if (e.k === 'unario' && e.op === '-' && e.e.k === 'num') return { sql: `-${this.literal(e.e)!.sql}`, prec: PREC.prim, tipo: nom(e.e.tipo) };
      return this.parametro(e, f, params);
    }
    const a = ent.alias;
    switch (e.k) {
      case 'membro': {
        if (e.alvo.k === 'nome' && e.alvo.nome === p) {
          const col = ent.colunas.find(c => c.nome === e.nome);
          if (!col) throw new SemTraducao(`a propriedade ${e.nome}, que não é coluna`);
          return { sql: `"${a}"."${col.nome}"`, prec: PREC.prim, tipo: col.tipo, coluna: col, ehLogico: semAnul(col.tipo).k === 'nom' && (semAnul(col.tipo) as Tipo & { k: 'nom' }).nome === 'bool' };
        }
        if (e.nome === 'Length') {
          const x = this.expr(e.alvo, p, ent, f, params);
          return { sql: `length(${x.sql})`, prec: PREC.prim, tipo: nom('int') };
        }
        throw new SemTraducao(`o membro ${e.nome}`);
      }
      case 'unario': {
        if (e.op === '!') return this.negar(this.expr(e.e, p, ent, f, params));
        if (e.op === '-') { const x = this.expr(e.e, p, ent, f, params); return { sql: `-${this.envolver(x, PREC.prim)}`, prec: PREC.prim, tipo: x.tipo }; }
        throw new SemTraducao(`o operador ${e.op}`);
      }
      case 'binario': return this.binario(e, p, ent, f, params);
      case 'chamada': {
        if (e.alvo.k !== 'membro') throw new SemTraducao('esta chamada');
        const metodo = e.alvo.nome;
        const resolvida = this.ex.analise.chamadas.get(e);
        if (resolvida?.m.dono && !resolvida.m.dono.biblioteca) throw new MetodoSemTraducao(`${resolvida.m.dono.nome}.${metodo}`);
        const alvo = this.expr(e.alvo.alvo, p, ent, f, params);
        const args = e.args.map(x => x.e);
        const ehTexto = alvo.tipo && semAnul(alvo.tipo).k === 'nom' && (semAnul(alvo.tipo) as Tipo & { k: 'nom' }).nome === 'string';
        if (!ehTexto) throw new SemTraducao(`o método ${metodo}`);
        switch (metodo) {
          case 'ToLower': case 'ToLowerInvariant': return { sql: `lower(${alvo.sql})`, prec: PREC.prim, tipo: nom('string') };
          case 'ToUpper': case 'ToUpperInvariant': return { sql: `upper(${alvo.sql})`, prec: PREC.prim, tipo: nom('string') };
          case 'Trim': if (!args.length) return { sql: `trim(${alvo.sql})`, prec: PREC.prim, tipo: nom('string') }; break;
          case 'Contains': if (args.length === 1) {
            const x = this.expr(args[0], p, ent, f, params);
            return { sql: `instr(${alvo.sql}, ${x.sql}) > 0`, prec: PREC.cmp, tipo: nom('bool'), ehLogico: true };
          } break;
          case 'StartsWith': case 'EndsWith': if (args.length === 1) {
            const comeco = metodo === 'StartsWith';
            const arg = args[0];
            if (arg.k === 'texto' && !/[%_\\]/.test(arg.v)) {
              const padrao = comeco ? `${arg.v}%` : `%${arg.v}`;
              return { sql: `${alvo.sql} LIKE '${padrao.replace(/'/g, "''")}'`, prec: PREC.cmp, tipo: nom('bool'), ehLogico: true };
            }
            if (this.usaParametro(arg, p)) throw new SemTraducao(`o ${metodo} com coluna dos dois lados`);
            const v = this.ex.avaliar(arg, f.contexto as Parameters<Executor['avaliar']>[1]);
            if (typeof v !== 'string') throw new SemTraducao(`o ${metodo} sem texto`);
            const base = arg.k === 'nome' ? arg.nome : 'p';
            const nome = `@__${base}_${params.length}_${comeco ? 'startswith' : 'endswith'}`;
            const escapado = v.replace(/[\\%_]/g, m => `\\${m}`);
            params.push({ nome, v: comeco ? `${escapado}%` : `%${escapado}`, t: nom('string') });
            return { sql: `${alvo.sql} LIKE ${nome} ESCAPE '\\'`, prec: PREC.cmp, tipo: nom('bool'), ehLogico: true };
          } break;
        }
        throw new SemTraducao(`o método ${metodo}`);
      }
      case 'nome':
        if (e.nome === p) throw new SemTraducao('a entidade inteira');
        break;
    }
    throw new SemTraducao('esta expressão');
  }

  envolver(x: Sql, prec: number): string {
    return x.prec < prec ? `(${x.sql})` : x.sql;
  }

  negar(x: Sql): Sql {
    const m = /^(.*) (=|<>|<|<=|>|>=) (.*)$/.exec(x.sql);
    if (x.prec === PREC.cmp && m && !x.sql.includes(' AND ') && !x.sql.includes(' OR ')) {
      const inv: Record<string, string> = { '=': '<>', '<>': '=', '<': '>=', '<=': '>', '>': '<=', '>=': '<' };
      return { sql: `${m[1]} ${inv[m[2]]} ${m[3]}`, prec: PREC.cmp, tipo: nom('bool'), ehLogico: true };
    }
    if (/ IS NULL$/.test(x.sql) && x.prec === PREC.cmp) return { sql: x.sql.replace(/ IS NULL$/, ' IS NOT NULL'), prec: PREC.cmp, tipo: nom('bool'), ehLogico: true };
    if (/ IS NOT NULL$/.test(x.sql) && x.prec === PREC.cmp) return { sql: x.sql.replace(/ IS NOT NULL$/, ' IS NULL'), prec: PREC.cmp, tipo: nom('bool'), ehLogico: true };
    return { sql: `NOT (${x.sql})`, prec: PREC.not, tipo: nom('bool'), ehLogico: true };
  }

  binario(e: Expr & { k: 'binario' }, p: string, ent: Entidade, f: Funcao, params: { nome: string; v: Valor; t?: Tipo }[]): Sql {
    if (e.op === '&&' || e.op === '||') {
      const ehE = e.op === '&&';
      const a = this.expr(e.a, p, ent, f, params);
      const b = this.expr(e.b, p, ent, f, params);
      /* O EF Core põe parênteses num E dentro de um OU, e num OU dentro de um E. */
      const lado = (x: Sql) => (x.prec === (ehE ? PREC.or : PREC.and) || x.prec < PREC.not && x.prec !== (ehE ? PREC.and : PREC.or) ? `(${x.sql})` : x.sql);
      return { sql: `${lado(a)} ${ehE ? 'AND' : 'OR'} ${lado(b)}`, prec: ehE ? PREC.and : PREC.or, tipo: nom('bool'), ehLogico: true };
    }
    const cmp: Record<string, string> = { '==': '=', '!=': '<>', '<': '<', '<=': '<=', '>': '>', '>=': '>=' };
    if (cmp[e.op]) {
      if (e.b.k === 'null' || e.a.k === 'null') {
        const x = this.expr(e.b.k === 'null' ? e.a : e.b, p, ent, f, params);
        return { sql: `${x.sql} ${e.op === '==' ? 'IS NULL' : 'IS NOT NULL'}`, prec: PREC.cmp, tipo: nom('bool'), ehLogico: true };
      }
      const a = this.expr(e.a, p, ent, f, params);
      const b = this.expr(e.b, p, ent, f, params);
      for (const x of [a, b]) {
        if (x.coluna && semAnul(x.coluna.tipo).k === 'nom' && (semAnul(x.coluna.tipo) as Tipo & { k: 'nom' }).nome === 'decimal' && e.op !== '==' && e.op !== '!=') {
          throw new SemTraducao('a comparação de decimal, que o SQLite guarda como texto');
        }
      }
      if ((a.coluna?.aceitaNulo && b.sql.startsWith('@')) || (b.coluna?.aceitaNulo && a.sql.startsWith('@'))) {
        throw new SemTraducao('a comparação de coluna que aceita nulo com uma variável');
      }
      return { sql: `${this.envolver(a, PREC.concat)} ${cmp[e.op]} ${this.envolver(b, PREC.concat)}`, prec: PREC.cmp, tipo: nom('bool'), ehLogico: true };
    }
    const a = this.expr(e.a, p, ent, f, params);
    const b = this.expr(e.b, p, ent, f, params);
    const texto = [a, b].some(x => x.tipo && semAnul(x.tipo).k === 'nom' && (semAnul(x.tipo) as Tipo & { k: 'nom' }).nome === 'string');
    if (e.op === '+' && texto) return { sql: `${this.envolver(a, PREC.concat)} || ${this.envolver(b, PREC.concat + 1)}`, prec: PREC.concat, tipo: nom('string') };
    const ar: Record<string, number> = { '+': PREC.soma, '-': PREC.soma, '*': PREC.mult, '/': PREC.mult, '%': PREC.mult };
    if (ar[e.op]) {
      const pr = ar[e.op];
      return { sql: `${this.envolver(a, pr)} ${e.op} ${this.envolver(b, pr + 1)}`, prec: pr, tipo: a.tipo };
    }
    throw new SemTraducao(`o operador ${e.op}`);
  }

  /** A condição do WHERE: uma coluna lógica sozinha vale como condição. */
  condicao(x: Sql): string { return x.sql; }

  /* ── O SQL de uma consulta ── */

  colunasNaOrdemDoSelect(ent: Entidade): Coluna[] {
    const resto = ent.colunas.filter(c => !c.chave).sort((a, b) => (a.nome < b.nome ? -1 : a.nome > b.nome ? 1 : 0));
    return [ent.chave, ...resto];
  }

  /** O corpo da consulta, sem o SELECT: o FROM, o WHERE e o ORDER BY. */
  montar(q: Consulta, params: { nome: string; v: Valor; t?: Tipo }[]): { from: string; where: string[]; order: string[] } {
    const a = q.ent.alias;
    const where: string[] = [];
    for (const fl of q.filtros) {
      const x = this.traduzir(fl, q.ent, params);
      where.push(x.sql);
    }
    const order = q.ordens.map(o => {
      const x = this.traduzir(o.f, q.ent, params);
      if (x.coluna && semAnul(x.coluna.tipo).k === 'nom' && (semAnul(x.coluna.tipo) as Tipo & { k: 'nom' }).nome === 'decimal') {
        this.ex.lancar('NotSupportedException', "SQLite does not support expressions of type 'decimal' in ORDER BY clauses. Convert the values to a supported type, or use LINQ to Objects to order the results on the client side.");
      }
      return `${x.sql}${o.desc ? ' DESC' : ''}`;
    });
    return { from: `FROM "${q.ent.tabela}" AS "${a}"`, where, order };
  }

  juntarWhere(where: string[]): string {
    if (where.length === 1) return where[0];
    return where.map(w => (w.includes(' OR ') ? `(${w})` : w)).join(' AND ');
  }

  /** Roda a consulta e devolve as entidades, ou o que a projeção escolheu. */
  lista(q: Consulta, operacao: 'ToList' | 'First' | 'Single'): Valor[] {
    const params: { nome: string; v: Valor; t?: Tipo }[] = [];
    try {
      let select: string;
      let projetar: ((linha: Record<string, unknown>) => Valor) | null = null;
      if (q.projecao) {
        const r = this.projecao(q, params);
        select = r.select;
        projetar = r.ler;
      } else {
        select = this.colunasNaOrdemDoSelect(q.ent).map(c => `"${q.ent.alias}"."${c.nome}"`).join(', ');
      }
      const { from, where, order } = this.montar(q, params);
      const linhas = [`SELECT ${select}`, from];
      if (where.length) linhas.push(`WHERE ${this.juntarWhere(where)}`);
      if (order.length) linhas.push(`ORDER BY ${order.join(', ')}`);
      const limite = operacao === 'First' ? '1' : operacao === 'Single' ? '2' : null;
      if (limite) linhas.push(`LIMIT ${limite}`);
      else if (q.tomar !== undefined || q.pular !== undefined) {
        const pnome = (v: Valor) => {
          const ja = params.find(x => x.nome.startsWith('@__p_') && x.v === v);
          if (ja) return ja.nome;
          const nome = `@__p_${params.length}`;
          params.push({ nome, v, t: nom('int') });
          return nome;
        };
        const lim = q.tomar !== undefined ? pnome(q.tomar) : '-1';
        linhas.push(q.pular !== undefined ? `LIMIT ${lim} OFFSET ${pnome(q.pular)}` : `LIMIT ${lim}`);
      }
      const sql = linhas.join('\n');
      const r = this.rodarConsulta(q, sql, params);
      return r.map(linha => (projetar ? projetar(linha) : this.materializar(q.ctx, q.ent, linha, q.rastrear)));
    } catch (e) {
      if (e instanceof SemTraducao) this.naoTraduz(q, e.message, e);
      throw e;
    }
  }

  rodarConsulta(q: Consulta, sql: string, params: { nome: string; v: Valor; t?: Tipo }[]): Record<string, unknown>[] {
    try {
      return this.executar(q.ctx, sql, params, true).linhas;
    } catch (e) {
      if (e instanceof ExcecaoCs && e.obj.tipo.nome === 'SqliteException' && q.ctx.registra && this.a.permite('Microsoft.EntityFrameworkCore.Query', 'fail')) {
        const texto = this.textoNoLog(e.obj);
        this.a.log('fail', 'Microsoft.EntityFrameworkCore.Query[10100]', `An exception occurred while iterating over the results of a query for context type '${q.ctx.obj.tipo.nomeCompleto}'.\n${texto}\n${texto}`);
      }
      throw e;
    }
  }

  /** O `Select`: uma coluna, uma conta de colunas, ou um objeto anônimo de colunas. */
  projecao(q: Consulta, params: { nome: string; v: Valor; t?: Tipo }[]): { select: string; ler: (l: Record<string, unknown>) => Valor } {
    const f = q.projecao!;
    const lam = f.lambda;
    if (!lam || lam.corpo.k === 'bloco') throw new SemTraducao('esta projeção');
    const corpo = lam.corpo;
    if (corpo.k === 'anonimo') {
      const partes = corpo.campos.map(c => ({ nome: c.nome, x: this.expr(c.e, lam.params[0].nome, q.ent, f, params), t: this.ex.analise.tipoDe.get(c.e) ?? DYN }));
      return {
        select: partes.map((x, i) => (x.x.coluna && x.x.coluna.nome === x.nome ? x.x.sql : `${x.x.sql} AS "${x.nome}"`) + (i < 0 ? '' : '')).join(', '),
        ler: l => {
          const o = new Objeto(this.ex.anonimo());
          o.tiposDosCampos = new Map();
          const vals = Object.values(l);
          partes.forEach((x, i) => {
            o.campos.set(x.nome, this.doSqlite(vals[i], x.t));
            o.tiposDosCampos!.set(x.nome, x.t);
          });
          return o;
        },
      };
    }
    const x = this.expr(corpo, lam.params[0].nome, q.ent, f, params);
    const t = this.ex.analise.tipoDe.get(corpo) ?? x.tipo ?? DYN;
    return { select: x.sql, ler: l => this.doSqlite(Object.values(l)[0], t) };
  }

  /** O agregado: `COUNT(*)`, `EXISTS`, `SUM`, `MAX`. */
  escalar(q: Consulta, tipo: 'Count' | 'Any' | 'Sum' | 'Max' | 'Min' | 'Average', seletor: Funcao | null, ret: Tipo): Valor {
    const params: { nome: string; v: Valor; t?: Tipo }[] = [];
    try {
      const { from, where } = this.montar(q, params);
      let sql: string;
      if (tipo === 'Any') {
        const dentro = ['SELECT 1', from, ...(where.length ? [`WHERE ${this.juntarWhere(where)}`] : [])];
        sql = `SELECT EXISTS (\n${dentro.map(l => `    ${l}`).join('\n')})`;
      } else {
        let campo = 'COUNT(*)';
        if (tipo !== 'Count') {
          const x = this.traduzir(seletor!, q.ent, params);
          const tx0 = x.tipo ? semAnul(x.tipo) : null;
          /* O SQLite guarda o decimal como texto, e somar texto não dá o número certo: o EF Core recusa. */
          if (tx0?.k === 'nom' && tx0.nome === 'decimal') {
            this.ex.lancar('NotSupportedException', `SQLite cannot apply aggregate operator '${tipo}' on expressions of type 'decimal'. Convert the values to a supported type, or use LINQ to Objects to aggregate the results on the client side.`);
          }
          const s = semAnul(ret);
          const nome = s.k === 'nom' ? s.nome : '';
          if (tipo === 'Sum') campo = `COALESCE(SUM(${x.sql}), ${nome === 'double' || nome === 'float' ? '0.0' : '0'})`;
          else if (tipo === 'Average') {
            const tx = x.tipo && semAnul(x.tipo).k === 'nom' ? (semAnul(x.tipo) as Tipo & { k: 'nom' }).nome : '';
            campo = INTEIROS.has(tx) ? `AVG(CAST(${x.sql} AS REAL))` : `AVG(${x.sql})`;
          } else campo = `${tipo.toUpperCase()}(${x.sql})`;
        }
        sql = [`SELECT ${campo}`, from, ...(where.length ? [`WHERE ${this.juntarWhere(where)}`] : [])].join('\n');
      }
      const [linha] = this.rodarConsulta(q, sql, params);
      const v = linha ? Object.values(linha)[0] : null;
      if (tipo === 'Any') return v === 1;
      if (tipo === 'Count') return Number(v);
      if (v === null || v === undefined) {
        if (ret.k !== 'anul' && (tipo === 'Max' || tipo === 'Min' || tipo === 'Average')) this.ex.lancar('InvalidOperationException', 'Sequence contains no elements.');
        return null;
      }
      return this.doSqlite(v, ret);
    } catch (e) {
      if (e instanceof SemTraducao) this.naoTraduz(q, e.message, e);
      throw e;
    }
  }

  naoTraduz(q: Consulta, oQue: string, erro?: SemTraducao): never {
    const impresso = erro instanceof MetodoSemTraducao ? this.imprimirConsulta(q) : null;
    if (impresso && erro instanceof MetodoSemTraducao) {
      this.ex.lancar('InvalidOperationException', `The LINQ expression '${impresso}' could not be translated. Additional information: Translation of method '${erro.qualificado}' failed. If this method can be mapped to your custom function, see https://go.microsoft.com/fwlink/?linkid=2132413 for more information. Either rewrite the query in a form that can be translated, or switch to client evaluation explicitly by inserting a call to 'AsEnumerable', 'AsAsyncEnumerable', 'ToList', or 'ToListAsync'. See https://go.microsoft.com/fwlink/?linkid=2101038 for more information.`);
    }
    throw new Falha(`a tradução para SQL d${/^[aeo] /.test(oQue) ? '' : 'e '}${oQue} (o EF Core de verdade pode traduzir, ou recusar com "could not be translated")`);
  }

  /**
   * A consulta como o EF Core a escreve na mensagem de recusa. Só a forma de um
   * `Where` sobre o `DbSet`, com literais: com variável capturada, ordenação ou
   * mais de um filtro, o texto do EF Core muda de jeitos que aqui não se imitam,
   * e a recusa fica sendo limite do simulador.
   */
  imprimirConsulta(q: Consulta): string | null {
    if (q.filtros.length !== 1 || q.ordens.length || q.projecao || q.pular !== undefined || q.tomar !== undefined) return null;
    const lam = q.filtros[0].lambda;
    if (!lam || lam.params.length !== 1 || lam.corpo.k === 'bloco') return null;
    const p = lam.params[0].nome;
    const pr = (e: Expr, dentro = false): string | null => {
      switch (e.k) {
        case 'paren': return pr(e.e, dentro);
        case 'num': return e.tipo === 'int' ? e.v : null;
        case 'texto': return JSON.stringify(e.v);
        case 'nome': return e.nome === p || this.ex.analise.tipos.has(e.nome) ? e.nome : null;
        case 'membro': { const a = pr(e.alvo, true); return a === null ? null : `${a}.${e.nome}`; }
        case 'chamada': {
          const a = pr(e.alvo, true);
          const args = e.args.map(x => pr(x.e));
          return a === null || args.some(x => x === null) ? null : `${a}(${args.join(', ')})`;
        }
        case 'binario': {
          if (dentro || e.a.k === 'binario' || e.b.k === 'binario') return null;
          const a = pr(e.a, true); const b = pr(e.b, true);
          return a === null || b === null ? null : `${a} ${e.op} ${b}`;
        }
        default: return null;
      }
    };
    const corpo = pr(lam.corpo);
    if (corpo === null) return null;
    return `DbSet<${q.ent.info.nome}>()\n    .Where(${p} => ${corpo})`;
  }

  /* ── Salvar ── */

  acrescentar(c: Contexto, ent: Entidade, o: Valor): void {
    if (!(o instanceof Objeto)) this.ex.lancar('ArgumentNullException', undefined, { ParamName: 'entity' });
    const ja = c.entradas.find(x => x.e === o);
    if (ja) { if (ja.estado === 'Deleted') ja.estado = 'Modified'; return; }
    c.entradas.push({ e: o, ent, estado: 'Added', original: new Map(), ordem: c.contador++ });
  }

  remover(c: Contexto, ent: Entidade, o: Valor): void {
    if (!(o instanceof Objeto)) this.ex.lancar('ArgumentNullException', undefined, { ParamName: 'entity' });
    const ja = c.entradas.find(x => x.e === o);
    if (ja) {
      if (ja.estado === 'Added') c.entradas.splice(c.entradas.indexOf(ja), 1);
      else ja.estado = 'Deleted';
      return;
    }
    c.entradas.push({ e: o, ent, estado: 'Deleted', original: this.foto(o, ent), ordem: c.contador++ });
  }

  atualizar(c: Contexto, ent: Entidade, o: Valor): void {
    if (!(o instanceof Objeto)) this.ex.lancar('ArgumentNullException', undefined, { ParamName: 'entity' });
    const chave = this.ex.lerMembro(o, ent.chave.m);
    const outro = c.entradas.find(x => x.ent === ent && x.e !== o && x.estado !== 'Added' && this.ex.iguais(this.ex.lerMembro(x.e, ent.chave.m), chave));
    if (outro) {
      this.ex.lancar('InvalidOperationException', `The instance of entity type '${ent.info.nome}' cannot be tracked because another instance with the same key value for {'${ent.chave.nome}'} is already being tracked. When attaching existing entities, ensure that only one entity instance with a given key value is attached. Consider using 'DbContextOptionsBuilder.EnableSensitiveDataLogging' to see the conflicting key values.`);
    }
    const ja = c.entradas.find(x => x.e === o);
    if (ja) { if (ja.estado !== 'Added') ja.estado = 'Modified'; ja.original = new Map(); return; }
    /* O `Update` de uma entidade que o contexto não leu marca todas as colunas. */
    c.entradas.push({ e: o, ent, estado: 'Modified', original: new Map(), ordem: c.contador++ });
  }

  salvar(c: Contexto): number {
    for (const x of c.entradas) {
      if (x.estado !== 'Unchanged') continue;
      if (this.mudadas(x).length) x.estado = 'Modified';
    }
    const peso: Record<Estado, number> = { Deleted: 0, Modified: 1, Added: 2, Unchanged: 3 };
    const fila = c.entradas.filter(x => x.estado !== 'Unchanged').sort((a, b) => {
      if (peso[a.estado] !== peso[b.estado]) return peso[a.estado] - peso[b.estado];
      if (a.estado === 'Added') return a.ordem - b.ordem;
      return this.ex.comparar(this.ex.lerMembro(a.e, a.ent.chave.m), this.ex.lerMembro(b.e, b.ent.chave.m));
    });
    if (!fila.length) return 0;
    const { b } = this.banco(c);
    const transacao = fila.length > 1;
    if (transacao) { b.exec('BEGIN'); this.emTransacao = true; }
    try {
      for (const x of fila) this.comando(c, x);
      if (transacao) b.exec('COMMIT');
    } catch (e) {
      if (transacao) b.exec('ROLLBACK');
      if (e instanceof ExcecaoCs && e.obj.tipo.nome === 'SqliteException') {
        const upd = this.ex.criarExcecao('DbUpdateException', 'An error occurred while saving the entity changes. See the inner exception for details.');
        /* A interna nunca passou pelo código de quem estuda: os quadros dela são todos de dentro do EF Core. */
        e.obj.pilha = [];
        upd.campos.set('InnerException', e.obj);
        this.logSalvar(c, upd);
        throw this.ex.excecao(upd);
      }
      if (e instanceof ExcecaoCs && e.obj.tipo.nome === 'DbUpdateConcurrencyException') this.logSalvar(c, e.obj);
      throw e;
    } finally {
      this.emTransacao = false;
    }
    for (const x of fila) {
      if (x.estado === 'Deleted') c.entradas.splice(c.entradas.indexOf(x), 1);
      else { x.estado = 'Unchanged'; x.original = this.foto(x.e, x.ent); }
    }
    this.guardar(c.arquivo!);
    return fila.length;
  }

  /** A exceção como o EF Core a escreve no log: de dentro dele, antes de ela subir pelo código de quem estuda. */
  textoNoLog(obj: Objeto): string {
    const guardada = obj.pilha;
    obj.pilha = [];
    try { return this.ex.excecaoComoTexto(obj); } finally { obj.pilha = guardada; }
  }

  logSalvar(c: Contexto, obj: Objeto): void {
    if (!c.registra || !this.a.permite('Microsoft.EntityFrameworkCore.Update', 'fail')) return;
    const texto = this.textoNoLog(obj);
    this.a.log('fail', 'Microsoft.EntityFrameworkCore.Update[10000]', `An exception occurred in the database while saving changes for context type '${c.obj.tipo.nomeCompleto}'.\n${texto}\n${texto}`);
  }

  mudadas(x: Entrada): Coluna[] {
    if (!x.original.size) return x.ent.colunas.filter(c => !c.chave);
    return x.ent.colunas.filter(c => !c.chave && !this.ex.iguais(this.ex.lerMembro(x.e, c.m), x.original.get(c.nome)));
  }

  ordenadas(cs: Coluna[]): Coluna[] {
    return [...cs].sort((a, b) => (a.nome < b.nome ? -1 : a.nome > b.nome ? 1 : 0));
  }

  comando(c: Contexto, x: Entrada): void {
    const t = x.ent.tabela;
    const chaveCol = x.ent.chave;
    const chave = this.ex.lerMembro(x.e, chaveCol.m);
    if (x.estado === 'Added') {
      const gerada = chave === 0 || chave === null || chave === undefined;
      const cols = this.ordenadas(x.ent.colunas.filter(col => !(col.chave && gerada)));
      const ps = cols.map((col, i) => ({ nome: `@p${i}`, v: this.ex.lerMembro(x.e, col.m), t: col.tipo }));
      const sql = `INSERT INTO "${t}" (${cols.map(col => `"${col.nome}"`).join(', ')})\nVALUES (${ps.map(p => p.nome).join(', ')})\nRETURNING "${chaveCol.nome}";`;
      const { linhas } = this.executar(c, sql, ps, false);
      if (gerada && linhas[0]) this.ex.escreverMembro(x.e, chaveCol.m, this.doSqlite(linhas[0][chaveCol.nome], chaveCol.tipo));
      return;
    }
    if (x.estado === 'Modified') {
      const cols = this.ordenadas(this.mudadas(x));
      const ps = cols.map((col, i) => ({ nome: `@p${i}`, v: this.ex.lerMembro(x.e, col.m), t: col.tipo }));
      const pk = { nome: `@p${cols.length}`, v: chave, t: chaveCol.tipo };
      const sql = `UPDATE "${t}" SET ${cols.map((col, i) => `"${col.nome}" = ${ps[i].nome}`).join(', ')}\nWHERE "${chaveCol.nome}" = ${pk.nome}\nRETURNING 1;`;
      const { linhas } = this.executar(c, sql, [pk, ...ps], false);
      if (!linhas.length) this.concorrencia();
      return;
    }
    const pk = { nome: '@p0', v: chave, t: chaveCol.tipo };
    const sql = `DELETE FROM "${t}"\nWHERE "${chaveCol.nome}" = @p0\nRETURNING 1;`;
    const { linhas } = this.executar(c, sql, [pk], false);
    if (!linhas.length) this.concorrencia();
  }

  concorrencia(): never {
    this.ex.lancar('DbUpdateConcurrencyException', 'The database operation was expected to affect 1 row(s), but actually affected 0 row(s); data may have been modified or deleted since entities were loaded. See https://go.microsoft.com/fwlink/?LinkId=527962 for information on understanding and handling optimistic concurrency exceptions.');
  }

  /* ── Criar o banco ── */

  criar(c: Contexto): boolean {
    const { novo } = this.banco(c);
    /* O arquivo que já existe é perguntado se tem tabela; o que acabou de nascer, não. */
    if (!novo) {
      const [linha] = this.executar(c, 'SELECT COUNT(*) FROM "sqlite_master" WHERE "type" = \'table\' AND "rootpage" IS NOT NULL;', [], true).linhas;
      if (Number(Object.values(linha ?? {})[0] ?? 0) > 0) return false;
    }
    if (novo) this.executar(c, "PRAGMA journal_mode = 'wal';", [], false);
    for (const { ent } of this.tabelasDo(c.obj.tipo)) {
      const cols = [ent.chave, ...ent.colunas.filter(col => !col.chave)];
      const linhas = cols.map(col => {
        if (col.chave) return `    "${col.nome}" INTEGER NOT NULL CONSTRAINT "PK_${ent.tabela}" PRIMARY KEY AUTOINCREMENT`;
        return `    "${col.nome}" ${col.sql} ${col.aceitaNulo ? 'NULL' : 'NOT NULL'}`;
      });
      this.executar(c, `CREATE TABLE "${ent.tabela}" (\n${linhas.join(',\n')}\n);`, [], false);
    }
    return true;
  }

  apagar(c: Contexto): boolean {
    const arquivo = c.arquivo ?? (this.banco(c), c.arquivo!);
    const existia = arquivo in this.a.bancos;
    this.abertos.get(arquivo)?.close();
    this.abertos.delete(arquivo);
    delete this.a.bancos[arquivo];
    return existia;
  }

  /* ── Os corpos ── */

  consultaDe(v: Valor): Consulta {
    if (v === null || v === undefined) this.ex.lancar('ArgumentNullException', undefined, { ParamName: 'source' });
    if (!(v instanceof Consulta)) throw new Falha('uma consulta do EF Core que não nasceu de um DbSet');
    return v;
  }

  nativos(): Record<string, Nativo> {
    const q = (v: Valor) => this.consultaDe(v);
    const tarefa = (v: Valor) => new Tarefa(v);
    const primeiro = (a: Valor[], ou: boolean, unico: boolean): Valor => {
      let c = q(a[0]);
      if (a[1]) c = c.com({ filtros: [...c.filtros, a[1] as Funcao] });
      const r = this.lista(c, unico ? 'Single' : 'First');
      if (unico && r.length > 1) this.ex.lancar('InvalidOperationException', 'Sequence contains more than one element.');
      if (!r.length) {
        if (ou) return null;
        this.ex.lancar('InvalidOperationException', 'Sequence contains no elements.');
      }
      return r[0];
    };
    const comFiltro = (a: Valor[]) => (a[1] ? q(a[0]).com({ filtros: [...q(a[0]).filtros, a[1] as Funcao] }) : q(a[0]));
    return {
      'DbContext..ctor': (_ex, este, a) => {
        const c = this.contexto(este);
        const op = a[0] ? this.a.pecaDe(a[0]) : undefined;
        if (op) { c.arquivo = (op.arquivo as string | null) ?? null; c.registra = op.daInjecao === true; }
        /* O EF Core preenche as propriedades `DbSet` de quem herda dele. */
        for (const { prop, ent } of this.tabelasDo((este as Objeto).tipo)) {
          if (!prop.calculada) (este as Objeto).campos.set(prop.nome, new Consulta(c, ent, [], [], undefined, undefined, null, true, nom(ent.info.nome)));
        }
        return undefined;
      },
      'DbContext.Set': (_ex, este, _a, info) => {
        const t = semAnul(info.genericos?.get('TEntity') ?? DYN);
        const ei = t.k === 'nom' ? this.ex.analise.tipos.get(t.nome) : undefined;
        if (!ei) throw new Falha('o Set<T> deste tipo');
        const tabela = this.tabelasDo((este as Objeto).tipo).find(x => x.ent.info === ei)?.ent.tabela;
        this.provedor(this.contexto(este));
        return new Consulta(this.contexto(este), this.entidade(ei, tabela), [], [], undefined, undefined, null, true, t);
      },
      'DbContext.Database.get': (_ex, este) => this.a.peca('banco', 'DatabaseFacade', { contexto: este }),
      'DbContext.SaveChanges': (_ex, este) => this.salvar(this.contexto(este)),
      'DbContext.SaveChangesAsync': (_ex, este) => tarefa(this.salvar(this.contexto(este))),
      'DbContext.OnConfiguring': () => undefined,
      'DbContext.Dispose': (_ex, este) => { this.contexto(este).descartado = true; return undefined; },
      'DatabaseFacade.EnsureCreated': (_ex, este) => this.criar(this.contexto(this.a.pecaDe(este)!.contexto as Valor)),
      'DatabaseFacade.EnsureDeleted': (_ex, este) => this.apagar(this.contexto(this.a.pecaDe(este)!.contexto as Valor)),
      'SqliteDbContextOptionsBuilderExtensions.UseSqlite': (_ex, _e, a) => {
        const p = this.a.pecaDe(a[0]);
        const m = /(?:^|;)\s*(?:data\s*source|datasource|filename)\s*=\s*([^;]+)/i.exec(String(a[1] ?? ''));
        if (p) p.arquivo = m ? m[1].trim() : null;
        return a[0];
      },
      'DbSet.Add': (_ex, este, a) => { this.acrescentar(q(este).ctx, q(este).ent, a[0]); return undefined; },
      'DbSet.Find': (_ex, este, a) => this.achar(q(este), a[0]),
      'DbSet.FindAsync': (_ex, este, a) => tarefa(this.achar(q(este), a[0])),
      'DbSet.Remove': (_ex, este, a) => { this.remover(q(este).ctx, q(este).ent, a[0]); return undefined; },
      'DbSet.Update': (_ex, este, a) => { this.atualizar(q(este).ctx, q(este).ent, a[0]); return undefined; },
      'DbSet.AddRange': (_ex, este, a) => { for (const x of this.ex.enumerar(a[0])) this.acrescentar(q(este).ctx, q(este).ent, x); return undefined; },
      'Queryable.Where': (_ex, _e, a) => q(a[0]).com({ filtros: [...q(a[0]).filtros, a[1] as Funcao] }),
      'Queryable.Select': (_ex, _e, a, info) => {
        if (q(a[0]).projecao) throw new Falha('um Select depois de outro numa consulta do EF Core');
        const r = info.ret ? semAnul(info.ret) : DYN;
        return q(a[0]).com({ projecao: a[1] as Funcao, elem: r.k === 'nom' ? r.args[0] ?? DYN : DYN });
      },
      'Queryable.OrderBy': (_ex, _e, a) => q(a[0]).com({ ordens: [{ f: a[1] as Funcao, desc: false }] }),
      'Queryable.OrderByDescending': (_ex, _e, a) => q(a[0]).com({ ordens: [{ f: a[1] as Funcao, desc: true }] }),
      'Queryable.ThenBy': (_ex, _e, a) => q(a[0]).com({ ordens: [...q(a[0]).ordens, { f: a[1] as Funcao, desc: false }] }),
      'Queryable.ThenByDescending': (_ex, _e, a) => q(a[0]).com({ ordens: [...q(a[0]).ordens, { f: a[1] as Funcao, desc: true }] }),
      'Queryable.Skip': (_ex, _e, a) => q(a[0]).com({ pular: a[1] }),
      'Queryable.Take': (_ex, _e, a) => q(a[0]).com({ tomar: a[1] }),
      'Queryable.First': (_ex, _e, a) => primeiro(a, false, false),
      'Queryable.FirstOrDefault': (_ex, _e, a) => primeiro(a, true, false),
      'Queryable.Single': (_ex, _e, a) => primeiro(a, false, true),
      'Queryable.SingleOrDefault': (_ex, _e, a) => primeiro(a, true, true),
      'Queryable.Any': (_ex, _e, a) => this.escalar(comFiltro(a), 'Any', null, nom('bool')),
      'Queryable.Count': (_ex, _e, a) => this.escalar(comFiltro(a), 'Count', null, nom('int')),
      'Queryable.Sum': (_ex, _e, a, info) => this.escalar(q(a[0]), 'Sum', a[1] as Funcao, info.ret ?? nom('int')),
      'Queryable.Average': (_ex, _e, a, info) => this.escalar(q(a[0]), 'Average', a[1] as Funcao, info.ret ?? nom('double')),
      'Queryable.Max': (_ex, _e, a, info) => this.escalar(q(a[0]), 'Max', a[1] as Funcao, info.ret ?? DYN),
      'Queryable.Min': (_ex, _e, a, info) => this.escalar(q(a[0]), 'Min', a[1] as Funcao, info.ret ?? DYN),
      'Queryable.All': () => { throw new Falha('o All numa consulta do EF Core'); },
      'EntityFrameworkQueryableExtensions.AsNoTracking': (_ex, _e, a) => q(a[0]).com({ rastrear: false }),
      'EntityFrameworkQueryableExtensions.ToListAsync': (_ex, _e, a) => tarefa(new Colecao('List', this.lista(q(a[0]), 'ToList'), q(a[0]).elem)),
      'EntityFrameworkQueryableExtensions.ToArrayAsync': (_ex, _e, a) => tarefa(new Colecao('Array', this.lista(q(a[0]), 'ToList'), q(a[0]).elem)),
      'EntityFrameworkQueryableExtensions.FirstOrDefaultAsync': (_ex, _e, a) => tarefa(primeiro(a, true, false)),
      'EntityFrameworkQueryableExtensions.SingleOrDefaultAsync': (_ex, _e, a) => tarefa(primeiro(a, true, true)),
      'EntityFrameworkQueryableExtensions.AnyAsync': (_ex, _e, a) => tarefa(this.escalar(comFiltro(a), 'Any', null, nom('bool'))),
      'EntityFrameworkQueryableExtensions.CountAsync': (_ex, _e, a) => tarefa(this.escalar(comFiltro(a), 'Count', null, nom('int'))),
      'SqliteException.SqliteErrorCode.get': (_ex, este) => (este as Objeto).campos.get('SqliteErrorCode') ?? 0,
    };
  }

  /** `Find`: o que o contexto já rastreia, sem ir ao banco; senão, a consulta pela chave. */
  achar(q: Consulta, chave: Valor): Valor {
    const k = chave instanceof Colecao ? chave.itens[0] : chave;
    const ja = q.ctx.entradas.find(x => x.ent === q.ent && x.estado !== 'Deleted' && this.ex.iguais(this.ex.lerMembro(x.e, q.ent.chave.m), k));
    if (ja) return ja.e;
    const params = [{ nome: '@__p_0', v: k, t: q.ent.chave.tipo }];
    const a = q.ent.alias;
    const select = this.colunasNaOrdemDoSelect(q.ent).map(c => `"${a}"."${c.nome}"`).join(', ');
    const sql = `SELECT ${select}\nFROM "${q.ent.tabela}" AS "${a}"\nWHERE "${a}"."${q.ent.chave.nome}" = @__p_0\nLIMIT 1`;
    const [linha] = this.rodarConsulta(q, sql, params);
    return linha ? this.materializar(q.ctx, q.ent, linha, true) : null;
  }
}

/** O decimal como o provedor do SQLite o grava: texto, com pelo menos uma casa (`0.0`, `10.5`). */
export function decimalNoSqlite(d: Dec): string {
  let s = textoDeDecimal(d);
  if (s.includes('.')) s = s.replace(/0+$/, '');
  if (s.endsWith('.')) s += '0';
  if (!s.includes('.')) s += '.0';
  return s;
}

function dataNoSqlite(d: DataCs): string {
  const x = new Date(d.ms);
  const p = (n: number, k = 2) => String(n).padStart(k, '0');
  let s = `${p(x.getUTCFullYear(), 4)}-${p(x.getUTCMonth() + 1)}-${p(x.getUTCDate())} ${p(x.getUTCHours())}:${p(x.getUTCMinutes())}:${p(x.getUTCSeconds())}`;
  const ms = x.getUTCMilliseconds();
  if (ms) s += `.${p(ms, 3).replace(/0+$/, '')}`;
  return s;
}

function lerDataDoSqlite(s: string): DataCs {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?/.exec(s);
  if (!m) return new DataCs(0);
  return new DataCs(utc(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6], Math.floor(Number(`0.${m[7] ?? '0'}`) * 1000)));
}

export type { MetodoInfo };
