import type { ArquivoKotlin, DeclDeFuncao, DeclDePropriedade, Expr, Instr, Arg, DeclDeClasse } from './kotlinSintaxe';
import type { Analise, Assinatura, InfoDeClasse, PropInfo, Resolucao, Entrega, Via } from './kotlinAnalisador';
import { linhaEColuna } from './kotlinLexico';
import { PACOTE_JAVA_DA_EXCECAO } from './bibliotecasKotlin';

/**
 * O que roda o Kotlin depois de conferido.
 *
 * Os valores têm a forma que o Kotlin dá a eles, porque é ela que aparece
 * na tela: o `Int` é um número do JavaScript de 32 bits, que transborda como
 * o da JVM (`2147483647 + 1` é `-2147483648`); o `Long` é `bigint`; e
 * `Double`, `Float` e `Char` vão numa caixa, porque o número sozinho não diz
 * se `println` escreve `2` ou `2.0`, e a letra sozinha não diz se `'a' + 1`
 * dá `b` ou `a1`.
 *
 * O executor não decide qual função um nome quis dizer: quem decidiu foi o
 * analisador, e está escrito em `analise.res`. Só a chamada de método é
 * virtual — vai à classe de verdade do objeto, que é como a sobrescrita
 * funciona.
 *
 * Os erros de execução são os da JVM, com o texto dela: `/ by zero`,
 * `Index 5 out of bounds for length 2`, `For input string: "12a"`. É o que o
 * computador do clube vai mostrar.
 */

export class KDouble { constructor(public v: number) {} }
export class KFloat { constructor(public v: number) {} }
export class KChar { constructor(public c: string) {} }

export class KObjeto {
  campos = new Map<string, Valor>();
  /** Os receptores de fora de um `object : ...` anônimo, para os métodos dele enxergarem o que ele enxergava. */
  receptoresDeFora: Valor[] = [];
  enumNome?: string;
  enumOrdem?: number;
  /** Para o que a biblioteca guarda por dentro: o `StringBuilder`, o `Lazy`. */
  interno?: unknown;
  constructor(public classe: InfoDeClasse) {}
}

/** `origem` decide a mensagem do índice fora: `listOf` é um vetor do Java, `mutableListOf` um `ArrayList`. */
export class KLista {
  constructor(public itens: Valor[], public mutavel: boolean, public origem: 'vetor' | 'lista' | 'vazia' | 'array' = 'lista') {}
}
export class KConjunto { constructor(public itens: Valor[], public mutavel: boolean) {} }
export class KMapa {
  chaves: Valor[] = [];
  valores: Valor[] = [];
  private indice = new Map<string, number>();
  constructor(public mutavel: boolean) {}
  achar(k: Valor): number { return this.indice.get(chave(k)) ?? -1; }
  pegar(k: Valor): Valor | undefined { const i = this.achar(k); return i < 0 ? undefined : this.valores[i]; }
  por(k: Valor, v: Valor): Valor {
    const i = this.achar(k);
    if (i >= 0) { const antes = this.valores[i]; this.valores[i] = v; return antes; }
    this.indice.set(chave(k), this.chaves.length);
    this.chaves.push(k);
    this.valores.push(v);
    return null;
  }
  tirar(k: Valor): Valor {
    const i = this.achar(k);
    if (i < 0) return null;
    const v = this.valores[i];
    this.chaves.splice(i, 1);
    this.valores.splice(i, 1);
    this.indice = new Map(this.chaves.map((c, j) => [chave(c), j]));
    return v;
  }
}
export class KEntrada { constructor(public chave: Valor, public valor: Valor) {} }
export class KIntervalo { constructor(public primeiro: number, public ultimo: number, public passo: number, public char = false) {} }
export class KFuncao {
  constructor(public chamar: (args: Valor[]) => Valor, public descricao = 'Function') {}
}
export const UNIT_V = { unit: true } as const;

/**
 * O que uma chamada suspensa devolve ao executor: o valor que ainda não
 * chegou. Nunca chega a quem estuda — a chamada que o produz é um ponto de
 * suspensão, e a corrotina espera por ele antes de seguir.
 */
export class Futuro {
  estado: 'pendente' | 'ok' | 'erro' = 'pendente';
  valor: Valor = null;
  erro: Lancado | null = null;
  ouvintes: (() => void)[] = [];
}

/** O trabalho de uma corrotina: cancelá-lo para a corrotina na próxima retomada, e as filhas junto. */
export class Trabalho {
  cancelado = false;
  filhos: Trabalho[] = [];
  constructor(public pai?: Trabalho) { pai?.filhos.push(this); }
  cancelar() { this.cancelado = true; for (const f of this.filhos) f.cancelar(); }
}

/** Onde a corrotina roda: de qual trabalho ela é, e se está fora da thread principal. */
export interface ContextoDaCorrotina { trabalho: Trabalho | null; io: boolean; atraso: number }

export type Valor =
  | number | bigint | boolean | string | null | typeof UNIT_V
  | KDouble | KFloat | KChar | KObjeto | KLista | KConjunto | KMapa | KEntrada | KIntervalo | KFuncao | Futuro;

/* ── Controle ──────────────────────────────────────────────────────────── */

export class Lancado { constructor(public valor: KObjeto, public ini: number, public arquivo: string) {} }
class Retorno { constructor(public v: Valor, public rotulo?: string) {} }
class Pare {}
class Continue {}
export class SemFim extends Error {}
/** A falha de uma chamada suspensa, guardada até a expressão que a fez rodar. */
class ErroEsperado { constructor(public erro: Lancado) {} }
type Retomada = { ok: boolean; v: Valor | Lancado };
type Gerador<T> = Generator<Futuro, T, Retomada>;

/* ── Igualdade, chave e texto ──────────────────────────────────────────── */

const idsDeObjeto = new WeakMap<object, number>();
let proximoId = 1;
function idDe(o: object): number {
  let i = idsDeObjeto.get(o);
  if (!i) { i = proximoId++; idsDeObjeto.set(o, i); }
  return i;
}

/** A chave de um valor num mapa ou conjunto: dois valores iguais pelo `==` do Kotlin dão a mesma. */
export function chave(v: Valor): string {
  if (v === null) return 'n';
  if (typeof v === 'number') return `i${v}`;
  if (typeof v === 'bigint') return `l${v}`;
  if (typeof v === 'boolean') return `b${v}`;
  if (typeof v === 'string') return `s${v}`;
  if (v instanceof KDouble) return `d${v.v}`;
  if (v instanceof KFloat) return `f${v.v}`;
  if (v instanceof KChar) return `c${v.c}`;
  if (v instanceof KLista || v instanceof KConjunto) return `[${v.itens.map(chave).join(',')}]`;
  if (v instanceof KObjeto && v.classe.data) return `${v.classe.qualificado}(${[...v.campos.values()].map(chave).join(',')})`;
  return `o${idDe(v as object)}`;
}

export function textoDouble(n: number): string {
  if (Number.isNaN(n)) return 'NaN';
  if (n === Infinity) return 'Infinity';
  if (n === -Infinity) return '-Infinity';
  if (n === 0) return Object.is(n, -0) ? '-0.0' : '0.0';
  const a = Math.abs(n);
  if (a >= 1e-3 && a < 1e7) {
    const s = String(n);
    return s.includes('.') || s.includes('e') ? s : `${s}.0`;
  }
  const [m, e] = n.toExponential().split('e');
  return `${m.includes('.') ? m : `${m}.0`}E${e.replace('+', '')}`;
}

/** O `Float` com o menor número de dígitos que volta ao mesmo valor, que é o que a JVM escreve. */
export function textoFloat(n: number): string {
  if (!Number.isFinite(n) || n === 0) return textoDouble(n);
  let curto = String(n);
  for (let p = 1; p <= 9; p++) {
    const s = n.toPrecision(p);
    if (Math.fround(Number(s)) === n) { curto = String(Number(s)); break; }
  }
  return textoDouble(Number(curto));
}

/* ── O executor ────────────────────────────────────────────────────────── */

class Ambiente {
  vars = new Map<string, { v: Valor }>();
  constructor(public pai?: Ambiente) {}
  achar(nome: string): { v: Valor } | undefined {
    return this.vars.get(nome) ?? this.pai?.achar(nome);
  }
}

interface Quadro {
  amb: Ambiente;
  receptores: Valor[];
}

export interface OpcoesDaExecucao {
  entrada?: string[];
  /**
   * Chamado em volta de toda chamada a uma função `@Composable` do programa:
   * é por ele que o Compose sabe **onde** na composição cada chamada mora —
   * o lugar é o que guarda o `remember`.
   */
  aoChamarComposable?: (a: Assinatura, ini: number, fazer: () => Valor) => Valor;
  /** As funções nativas a mais, das bibliotecas do hospedeiro (o Compose, o Android). */
  nativos?: Record<string, Nativo>;
  passos?: number;
}

export interface Chamada {
  receptor: Valor | undefined;
  args: (Valor | undefined)[];
  ex: Executor;
  ini: number;
  /** O que cada parâmetro de tipo da função virou: `viewModel<T>()` precisa saber que classe criar. */
  tipos?: Record<string, string>;
}
export type Nativo = (c: Chamada) => Valor;

export class Executor {
  saida = '';
  entrada: string[];
  private passos = 0;
  private limite: number;
  private nativos: Record<string, Nativo>;
  private aoChamarComposable?: OpcoesDaExecucao['aoChamarComposable'];
  private globais = new Map<PropInfo, { v: Valor }>();
  private objetos = new Map<InfoDeClasse, KObjeto>();
  arquivoAtual = '';

  constructor(public analise: Analise, private arquivos: ArquivoKotlin[], opcoes: OpcoesDaExecucao = {}) {
    this.entrada = [...(opcoes.entrada ?? [])];
    this.limite = opcoes.passos ?? 2_000_000;
    this.nativos = { ...NATIVOS, ...(opcoes.nativos ?? {}) };
    this.aoChamarComposable = opcoes.aoChamarComposable;
  }

  /* ── Erros ── */

  classe(qualificado: string): InfoDeClasse {
    const c = this.analise.classes.get(qualificado);
    if (!c) throw new Error(`classe ${qualificado} não registrada`);
    return c;
  }

  excecao(nome: string, mensagem: string | null, ini = 0): Lancado {
    const curto = nome.split('.').pop()!;
    const c = this.analise.classes.get(`kotlin.${curto}`) ?? this.analise.classes.get(`kotlin.io.${curto}`) ?? this.classe(nome);
    const o = new KObjeto(c);
    o.campos.set('message', mensagem);
    return new Lancado(o, ini, this.arquivoAtual);
  }

  /** A primeira linha que a JVM escreve de uma exceção não tratada. */
  cabecalhoDaExcecao(o: KObjeto): string {
    return `Exception in thread "main" ${this.textoDaExcecao(o)}`;
  }

  textoDaExcecao(o: KObjeto): string {
    const curto = o.classe.qualificado.split('.').pop()!;
    const pacote = o.classe.biblioteca ? (PACOTE_JAVA_DA_EXCECAO[curto] ?? 'kotlin') : '';
    const nome = o.classe.biblioteca ? `${pacote}.${curto}` : o.classe.qualificado;
    const msg = o.campos.get('message');
    return msg === null || msg === undefined ? nome : `${nome}: ${this.texto(msg)}`;
  }

  private contarPasso() {
    if (++this.passos > this.limite) throw new SemFim();
  }

  /* ── Texto e igualdade ── */

  texto(v: Valor): string {
    if (v === null) return 'null';
    if (typeof v === 'string') return v;
    if (typeof v === 'number' || typeof v === 'bigint' || typeof v === 'boolean') return String(v);
    if (v === UNIT_V) return 'kotlin.Unit';
    if (v instanceof KDouble) return textoDouble(v.v);
    if (v instanceof KFloat) return textoFloat(v.v);
    if (v instanceof KChar) return v.c;
    if (v instanceof KLista || v instanceof KConjunto) {
      if (v instanceof KLista && v.origem === 'array') return `[Ljava.lang.Object;@${(idDe(v) * 2654435761 >>> 0).toString(16)}`;
      return `[${v.itens.map(x => this.texto(x)).join(', ')}]`;
    }
    if (v instanceof KMapa) return `{${v.chaves.map((k, i) => `${this.texto(k)}=${this.texto(v.valores[i])}`).join(', ')}}`;
    if (v instanceof KEntrada) return `${this.texto(v.chave)}=${this.texto(v.valor)}`;
    if (v instanceof KIntervalo) {
      const f = (n: number) => v.char ? String.fromCharCode(n) : String(n);
      return v.passo === 1 ? `${f(v.primeiro)}..${f(v.ultimo)}` : v.passo > 0 ? `${f(v.primeiro)}..${f(v.ultimo)} step ${v.passo}` : `${f(v.primeiro)} downTo ${f(v.ultimo)} step ${-v.passo}`;
    }
    if (v instanceof KFuncao) return v.descricao;
    if (v instanceof KObjeto) {
      const ts = this.metodoVirtual(v, 'toString', 0);
      if (ts && !ts.nativo) return this.texto(this.chamarDecl(ts, v, []));
      return this.textoPadrao(v);
    }
    return String(v);
  }

  textoPadrao(v: KObjeto): string {
    if (v.enumNome !== undefined) return v.enumNome;
    if (this.ehExcecao(v)) return this.textoDaExcecao(v);
    if (v.classe.data) {
      const ps = (v.classe.decl.primario ?? []).filter(p => p.prop);
      if (v.classe.qualificado === 'kotlin.Pair' || v.classe.qualificado === 'kotlin.Triple') return `(${ps.map(p => this.texto(v.campos.get(p.nome) ?? null)).join(', ')})`;
      return `${v.classe.decl.nome}(${ps.map(p => `${p.nome}=${this.texto(v.campos.get(p.nome) ?? null)}`).join(', ')})`;
    }
    if (v.classe.qualificado === 'kotlin.text.StringBuilder') return String(v.interno);
    const nome = v.classe.decl.nome ? v.classe.qualificado : `${this.arquivoPrincipal()}$main$1`;
    return `${nome}@${(idDe(v) * 2654435761 >>> 0).toString(16)}`;
  }

  private arquivoPrincipal() {
    const a = this.arquivos[0]?.arquivo ?? 'clube.kt';
    const b = a.replace(/\.kt$/, '').split('/').pop()!;
    return `${b[0].toUpperCase()}${b.slice(1)}Kt`;
  }

  ehExcecao(o: KObjeto): boolean {
    return this.ehDaClasse(o, 'kotlin.Throwable');
  }

  ehDaClasse(o: KObjeto, qualificado: string): boolean {
    const fila = [o.classe];
    const vistos = new Set<InfoDeClasse>();
    while (fila.length) {
      const c = fila.shift()!;
      if (c.qualificado === qualificado) return true;
      if (vistos.has(c)) continue;
      vistos.add(c);
      for (const m of c.maes) {
        const mc = this.analise.classes.get(m.nome);
        if (mc) fila.push(mc);
      }
    }
    return false;
  }

  igual(a: Valor, b: Valor): boolean {
    if (a === b) return true;
    if (a === null || b === null) return false;
    if (a instanceof KDouble && b instanceof KDouble) return a.v === b.v;
    if (a instanceof KFloat && b instanceof KFloat) return a.v === b.v;
    if (a instanceof KChar && b instanceof KChar) return a.c === b.c;
    if ((a instanceof KLista || a instanceof KConjunto) && (b instanceof KLista || b instanceof KConjunto)) {
      if (a instanceof KConjunto !== b instanceof KConjunto) return false;
      if (a.itens.length !== b.itens.length) return false;
      if (a instanceof KConjunto) return a.itens.every(x => b.itens.some(y => this.igual(x, y)));
      return a.itens.every((x, i) => this.igual(x, b.itens[i]));
    }
    if (a instanceof KMapa && b instanceof KMapa) {
      return a.chaves.length === b.chaves.length && a.chaves.every((k, i) => { const v = b.pegar(k); return v !== undefined && this.igual(a.valores[i], v); });
    }
    if (a instanceof KEntrada && b instanceof KEntrada) return this.igual(a.chave, b.chave) && this.igual(a.valor, b.valor);
    if (a instanceof KObjeto && b instanceof KObjeto) {
      const eq = this.metodoVirtual(a, 'equals', 1);
      if (eq && !eq.nativo) return this.chamarDecl(eq, a, [b]) === true;
      if (a.classe.data && a.classe === b.classe) {
        return [...a.campos.keys()].every(k => this.igual(a.campos.get(k)!, b.campos.get(k) ?? null));
      }
      return false;
    }
    if (a instanceof KIntervalo && b instanceof KIntervalo) return a.primeiro === b.primeiro && a.ultimo === b.ultimo && a.passo === b.passo;
    return false;
  }

  comparar(a: Valor, b: Valor): number {
    const n = (x: Valor) => typeof x === 'number' ? x : x instanceof KDouble || x instanceof KFloat ? x.v : x instanceof KChar ? x.c.charCodeAt(0) : typeof x === 'bigint' ? Number(x) : typeof x === 'boolean' ? (x ? 1 : 0) : NaN;
    if (typeof a === 'bigint' && typeof b === 'bigint') return a < b ? -1 : a > b ? 1 : 0;
    if (typeof a === 'string' && typeof b === 'string') return a < b ? -1 : a > b ? 1 : 0;
    if (a instanceof KObjeto) {
      if (a.enumOrdem !== undefined && b instanceof KObjeto) return a.enumOrdem - (b.enumOrdem ?? 0);
      const c = this.metodoVirtual(a, 'compareTo', 1);
      if (c) return Number(this.chamarDecl(c, a, [b]));
    }
    const x = n(a);
    const y = n(b);
    return x < y ? -1 : x > y ? 1 : 0;
  }

  /* ── Iteração ── */

  itens(v: Valor): Valor[] {
    if (v instanceof KLista || v instanceof KConjunto) return v.itens;
    if (v instanceof KIntervalo) {
      const r: Valor[] = [];
      if (v.passo > 0) for (let i = v.primeiro; i <= v.ultimo; i += v.passo) { r.push(v.char ? new KChar(String.fromCharCode(i)) : i); this.contarPasso(); }
      else for (let i = v.primeiro; i >= v.ultimo; i += v.passo) { r.push(v.char ? new KChar(String.fromCharCode(i)) : i); this.contarPasso(); }
      return r;
    }
    if (typeof v === 'string') return [...v].map(c => new KChar(c));
    if (v instanceof KMapa) return v.chaves.map((k, i) => new KEntrada(k, v.valores[i]));
    if (v instanceof KObjeto && v.interno && Array.isArray(v.interno)) return v.interno as Valor[];
    return [];
  }

  /* ── Funções ── */

  invocar(f: Valor, args: Valor[]): Valor {
    if (!(f instanceof KFuncao)) throw this.excecao('NullPointerException', null);
    return f.chamar(args);
  }

  /** A sobrescrita: o método com este nome e este número de parâmetros, a partir da classe de verdade do objeto. */
  metodoVirtual(o: KObjeto, nome: string, nParams: number): Assinatura | undefined {
    const fila = [o.classe];
    const vistos = new Set<InfoDeClasse>();
    while (fila.length) {
      const c = fila.shift()!;
      if (vistos.has(c)) continue;
      vistos.add(c);
      const a = c.funcs.get(nome)?.find(x => x.params.length === nParams && !x.abstrata && !x.receptor);
      if (a && (a.decl?.corpo || a.nativo)) return a;
      for (const m of c.maes) {
        const mc = this.analise.classes.get(m.nome);
        if (mc) fila.push(mc);
      }
    }
    return undefined;
  }

  /** Chama uma função declarada — do programa ou da biblioteca — com o receptor e os argumentos já na ordem dos parâmetros. */
  chamarDecl(a: Assinatura, receptor: Valor | undefined, args: (Valor | undefined)[], ini = 0, receptoresDeFora: Valor[] = [], tipos?: Record<string, string>): Valor {
    if (a.nativo) {
      const n = this.nativos[a.nativo];
      if (!n) throw new Error(`nativo ${a.nativo} não implementado`);
      const completos = this.completarPadroes(a, args, receptor);
      return n({ receptor, args: completos, ex: this, ini, tipos });
    }
    if (a.composable && this.aoChamarComposable) {
      return this.aoChamarComposable(a, ini, () => this.corpoDe(a, receptor, args, receptoresDeFora));
    }
    if (a.suspensa) return this.iniciar(this.corpoSuspenso(a, receptor, args, receptoresDeFora));
    return this.corpoDe(a, receptor, args, receptoresDeFora);
  }

  private corpoDe(a: Assinatura, receptor: Valor | undefined, args: (Valor | undefined)[], receptoresDeFora: Valor[]): Valor {
    const d = a.decl!;
    const amb = new Ambiente();
    const receptores: Valor[] = [...receptoresDeFora];
    if (receptor !== undefined) receptores.push(receptor);
    const q: Quadro = { amb, receptores };
    a.params.forEach((p, i) => {
      let v = args[i];
      if (v === undefined) v = p.decl?.padrao ? this.expr(p.decl.padrao, q) : null;
      amb.vars.set(p.nome, { v });
    });
    if (!d.corpo) throw new Error('função abstrata chamada');
    this.contarPasso();
    /* O arquivo de onde o código veio: a exceção diz a linha, e a linha é de um arquivo. */
    const antes = this.arquivoAtual;
    this.arquivoAtual = a.arquivo ?? a.classe?.arquivo.arquivo ?? antes;
    try {
      if (d.corpo.k === 'expr') return this.expr(d.corpo.e, q);
      this.bloco(d.corpo.corpo, { amb: new Ambiente(amb), receptores });
      return UNIT_V;
    } catch (e) {
      if (e instanceof Retorno && !e.rotulo) return e.v;
      throw e;
    } finally {
      this.arquivoAtual = antes;
    }
  }

  private completarPadroes(a: Assinatura, args: (Valor | undefined)[], receptor: Valor | undefined): (Valor | undefined)[] {
    if (!a.params.some((p, i) => args[i] === undefined && p.decl?.padrao)) return args;
    const amb = new Ambiente();
    const q: Quadro = { amb, receptores: receptor !== undefined ? [receptor] : [] };
    return a.params.map((p, i) => {
      let v = args[i];
      if (v === undefined && p.decl?.padrao) v = this.expr(p.decl.padrao, q);
      amb.vars.set(p.nome, { v: v ?? null });
      return v;
    });
  }

  /* ── Objetos ── */

  /** O `object`, criado na primeira vez que alguém o usa — como no Kotlin. */
  objeto(c: InfoDeClasse): KObjeto {
    if (c.qualificado === 'kotlin.Unit') return UNIT_V as unknown as KObjeto;
    let o = this.objetos.get(c);
    if (o) return o;
    o = new KObjeto(c);
    this.objetos.set(c, o);
    this.inicializar(o, c, [], undefined);
    return o;
  }

  valorDeEnum(c: InfoDeClasse, nome: string): KObjeto {
    const chaveDoEnum = `<enum>${c.qualificado}`;
    let tabela = (this as unknown as Record<string, Map<string, KObjeto>>)[chaveDoEnum];
    if (!tabela) {
      tabela = new Map();
      (this as unknown as Record<string, Map<string, KObjeto>>)[chaveDoEnum] = tabela;
      c.decl.valores.forEach((v, i) => {
        const o = new KObjeto(c);
        o.enumNome = v.nome;
        o.enumOrdem = i;
        tabela.set(v.nome, o);
        const primario = c.construtores[0];
        const r = this.analise.res.get(v) as Extract<Resolucao, { k: 'construtor' }> | undefined;
        const args = r ? this.argumentos(r.entregas, v.args, undefined, { amb: new Ambiente(), receptores: [] }) : v.args.map(x => this.expr(x.e, { amb: new Ambiente(), receptores: [] }));
        this.inicializar(o, c, args, primario);
      });
    }
    const o = tabela.get(nome);
    if (!o) throw this.excecao('IllegalArgumentException', `No enum constant ${c.qualificado}.${nome}`);
    return o;
  }

  valoresDoEnum(c: InfoDeClasse): KObjeto[] {
    return c.decl.valores.map(v => this.valorDeEnum(c, v.nome));
  }

  construir(c: InfoDeClasse, a: Assinatura, args: (Valor | undefined)[], ini = 0, receptoresDeFora: Valor[] = []): KObjeto {
    const o = new KObjeto(c);
    o.receptoresDeFora = receptoresDeFora;
    this.inicializar(o, c, args, a, ini);
    return o;
  }

  /** O construtor: a mãe primeiro, depois as propriedades do construtor, depois o corpo da classe na ordem do texto. */
  inicializar(o: KObjeto, c: InfoDeClasse, args: (Valor | undefined)[], a: Assinatura | undefined, ini = 0) {
    this.contarPasso();
    const antes = this.arquivoAtual;
    if (!c.biblioteca) this.arquivoAtual = c.arquivo.arquivo;
    try {
      this.inicializarSemArquivo(o, c, args, a, ini);
    } finally {
      this.arquivoAtual = antes;
    }
  }

  private inicializarSemArquivo(o: KObjeto, c: InfoDeClasse, args: (Valor | undefined)[], a: Assinatura | undefined, ini: number) {
    const d = c.decl;
    if (a?.secundario !== undefined) {
      const s = d.secundarios[a.secundario];
      const amb = new Ambiente();
      const q: Quadro = { amb, receptores: [...o.receptoresDeFora, o] };
      a.params.forEach((p, i) => amb.vars.set(p.nome, { v: args[i] ?? (p.decl?.padrao ? this.expr(p.decl.padrao, q) : null) }));
      const r = this.analise.res.get(s) as Extract<Resolucao, { k: 'construtor' }> | undefined;
      if (r) this.inicializar(o, c, this.argumentos(r.entregas, s.delega, undefined, q), r.assin, ini);
      if (s.corpo) this.instrucao(s.corpo, { amb: new Ambiente(amb), receptores: q.receptores });
      return;
    }
    const amb = new Ambiente();
    const q: Quadro = { amb, receptores: [...o.receptoresDeFora, o] };
    (a?.params ?? []).forEach((p, i) => {
      let v = args[i];
      if (v === undefined) v = p.decl?.padrao ? this.expr(p.decl.padrao, q) : null;
      amb.vars.set(p.nome, { v });
    });
    for (const s of d.supertipos) {
      if (!s.args) continue;
      const r = this.analise.res.get(s) as Extract<Resolucao, { k: 'construtor' }> | undefined;
      if (r) { this.inicializar(o, r.classe, this.argumentos(r.entregas, s.args, undefined, q), r.assin, ini); continue; }
      /* A classe da biblioteca não passa pela análise do corpo (`Exception(msg) : Throwable(msg)`):
         a mãe dela recebe os argumentos pela posição, no construtor primário. */
      const mae = c.maes.map(m => this.analise.classes.get(m.nome)).find(x => x && x.tipo === 'class');
      if (mae) this.inicializar(o, mae, s.args.map(a => this.expr(a.e, q)), mae.construtores[0], ini);
    }
    for (const p of d.primario ?? []) if (p.prop) o.campos.set(p.nome, amb.achar(p.nome)!.v);
    for (const ord of d.ordem) {
      if (ord.k === 'prop') {
        const p = d.propriedades[ord.i];
        if (p.init) o.campos.set(p.nome, this.expr(p.init, q));
        else if (p.delegado) o.campos.set(p.nome, this.expr(p.delegado, q));
      } else this.instrucao(d.inits[ord.i], { amb: new Ambiente(amb), receptores: q.receptores });
    }
  }

  /* ── Propriedades ── */

  lerProp(p: PropInfo, receptor: Valor | undefined, ini = 0): Valor {
    if (p.nativo) {
      const n = this.nativos[p.nativo];
      if (!n) throw new Error(`nativo ${p.nativo} não implementado`);
      return n({ receptor, args: [], ex: this, ini });
    }
    const d = p.decl;
    if (!p.classe && !p.receptor) {
      /* Propriedade de cima. */
      let g = this.globais.get(p);
      if (!g) {
        g = { v: null };
        this.globais.set(p, g);
        if (d?.init) g.v = this.expr(d.init, { amb: new Ambiente(), receptores: [] });
        else if (d?.delegado) g.v = this.expr(d.delegado, { amb: new Ambiente(), receptores: [] });
      }
      return d?.delegado ? this.lerDelegado(g.v) : g.v;
    }
    if (d?.getter) {
      const q: Quadro = { amb: new Ambiente(), receptores: receptor instanceof KObjeto ? [...receptor.receptoresDeFora, receptor] : receptor !== undefined ? [receptor] : [] };
      if (receptor instanceof KObjeto && d.init) q.amb.vars.set('field', { v: receptor.campos.get(p.nome) ?? null });
      if (d.getter.k === 'expr') return this.expr(d.getter.e, q);
      try {
        this.bloco(d.getter.corpo, q);
        return UNIT_V;
      } catch (e) {
        if (e instanceof Retorno) return e.v;
        throw e;
      }
    }
    if (!(receptor instanceof KObjeto)) {
      if (receptor === null) throw this.excecao('NullPointerException', null, ini);
      throw new Error(`propriedade ${p.nome} lida de um valor que não é objeto`);
    }
    if (!receptor.campos.has(p.nome) && p.classe?.decl.propriedades.some(x => x.nome === p.nome && x.modificadores.includes('lateinit'))) {
      throw this.excecao('kotlin.UninitializedPropertyAccessException', `lateinit property ${p.nome} has not been initialized`, ini);
    }
    const v = receptor.campos.get(p.nome) ?? null;
    return d?.delegado ? this.lerDelegado(v) : v;
  }

  lerDelegado(d: Valor): Valor {
    if (d instanceof KObjeto) {
      const getValue = this.metodoVirtual(d, 'getValue', 0) ?? this.metodoVirtual(d, '<value>', 0);
      if (getValue) return this.chamarDecl(getValue, d, []);
      const p = [...d.classe.props.values()].find(x => x.nome === 'value');
      if (p) return this.lerProp(p, d);
      const value = this.propValue(d);
      if (value) return this.lerProp(value, d);
    }
    return d;
  }

  private propValue(o: KObjeto): PropInfo | undefined {
    const fila = [o.classe];
    while (fila.length) {
      const c = fila.shift()!;
      const p = c.props.get('value');
      if (p) return p;
      for (const m of c.maes) { const mc = this.analise.classes.get(m.nome); if (mc) fila.push(mc); }
    }
    return undefined;
  }

  gravarProp(p: PropInfo, receptor: Valor | undefined, v: Valor, ini = 0) {
    const d = p.decl;
    if (!p.classe && !p.receptor) {
      if (d?.delegado) { this.gravarDelegado(this.globalDe(p).v, v); return; }
      this.globalDe(p).v = v;
      return;
    }
    if (p.nativo) {
      const n = this.nativos[`${p.nativo}=`];
      if (!n) throw new Error(`nativo ${p.nativo}= não implementado`);
      n({ receptor, args: [v], ex: this, ini });
      return;
    }
    if (!(receptor instanceof KObjeto)) throw this.excecao('NullPointerException', null, ini);
    if (d?.setter) {
      const amb = new Ambiente();
      amb.vars.set(d.setter.param, { v });
      const campo = { v: receptor.campos.get(p.nome) ?? null };
      amb.vars.set('field', campo);
      this.instrucao(d.setter.corpo, { amb, receptores: [...receptor.receptoresDeFora, receptor] });
      receptor.campos.set(p.nome, campo.v);
      return;
    }
    if (d?.delegado) { this.gravarDelegado(receptor.campos.get(p.nome) ?? null, v); return; }
    receptor.campos.set(p.nome, v);
  }

  private globalDe(p: PropInfo) {
    this.lerProp(p, undefined);
    return this.globais.get(p)!;
  }

  gravarDelegado(d: Valor, v: Valor) {
    if (d instanceof KObjeto) {
      const value = this.propValue(d);
      if (value) { this.gravarProp(value, d, v); return; }
    }
  }

  /* ── Rodar ── */

  /** Inicializa as propriedades de cima, na ordem do arquivo, e chama `main`. */
  rodarMain(principal: string): void {
    const arq = this.arquivos.find(a => a.arquivo === principal) ?? this.arquivos[0];
    this.arquivoAtual = arq.arquivo;
    const pac = this.analise.pacotes.get(arq.pacote ?? '')!;
    for (const a of this.arquivos) {
      const p = this.analise.pacotes.get(a.pacote ?? '')!;
      for (const d of a.propriedades) { const info = p.props.get(d.nome)?.find(x => x.decl === d); if (info && !info.receptor) this.lerProp(info, undefined); }
    }
    const main = (pac.funcs.get('main') ?? []).find(f => f.arquivo === arq.arquivo);
    if (!main) throw new Error('sem main');
    const r = this.chamarDecl(main, undefined, main.params.map(() => new KLista([], false, 'array')));
    /* `suspend fun main()`: o programa só acaba quando a corrotina dele acaba. */
    if (r instanceof Futuro) {
      this.rodarLaco();
      if (r.estado === 'erro') throw r.erro!;
    }
  }

  /* ── Corrotinas ──
     Uma função `suspend` roda até o primeiro ponto de suspensão na hora da
     chamada, e o resto quando o valor esperado chega. O executor é uma
     árvore de chamadas comuns do JavaScript, e para parar no meio só o corpo
     suspenso é percorrido por um gerador: é a decisão do Swift e do Dart
     simulados. No Kotlin o ponto de suspensão não tem palavra própria — é
     toda chamada a função `suspend`, e quem sabe quais são é a análise.

     O tempo é de mentira: `delay` e a rede marcam um instante no relógio, e
     o laço salta de um ao seguinte. */

  private esperas = new Map<object, Valor | ErroEsperado>();
  private iniciando: object | null = null;
  private microtarefas: (() => void)[] = [];
  private temporizadores: { quando: number; seq: number; fn: () => void }[] = [];
  relogio = 0;
  private seq = 0;
  private comSuspensao = new WeakMap<object, boolean>();
  /** A corrotina que está rodando agora: o trabalho dela, e em que thread. */
  contextoAtual: ContextoDaCorrotina = { trabalho: null, io: false, atraso: 0 };
  /** O host fica sabendo de uma exceção que nenhuma corrotina pegou. */
  aoErroNaoTratado?: (erro: Lancado) => void;

  /** Há um ponto de suspensão aqui dentro? O de uma função anônima é dela, e não de quem a escreve. */
  temSuspensao(n: unknown): boolean {
    if (!n || typeof n !== 'object') return false;
    const o = n as Record<string, unknown>;
    const lembrado = this.comSuspensao.get(o);
    if (lembrado !== undefined) return lembrado;
    let r = false;
    if (this.analise.suspensoes.has(o)) r = true;
    else if (o.k !== 'lambda' && o.k !== 'objeto' && o.k !== 'funcaoLocal') {
      for (const [ch, v] of Object.entries(o)) {
        if (ch === 'ini' || ch === 'fim') continue;
        if (Array.isArray(v) ? v.some(x => this.temSuspensao(x)) : this.temSuspensao(v)) { r = true; break; }
      }
    }
    this.comSuspensao.set(o, r);
    return r;
  }

  /**
   * Os pontos a esperar antes de uma expressão, na ordem em que rodam: os de
   * dentro dos argumentos antes da chamada. O `if`, o `when`, o `try`,
   * o `?:` e o `&&` com suspensão dentro entram inteiros, porque só um
   * dos lados deles roda.
   */
  private pontosEm(n: unknown, saida: object[] = []): object[] {
    if (!n || typeof n !== 'object') return saida;
    const o = n as Record<string, unknown>;
    if (o.k === 'lambda' || o.k === 'objeto') return saida;
    if (!this.temSuspensao(o)) return saida;
    if (!this.analise.suspensoes.has(o) && ['se', 'quando', 'tente', 'elvis', 'logico'].includes(o.k as string)) { saida.push(o); return saida; }
    for (const [ch, v] of Object.entries(o)) {
      if (ch === 'ini' || ch === 'fim') continue;
      if (Array.isArray(v)) v.forEach(x => this.pontosEm(x, saida));
      else this.pontosEm(v, saida);
    }
    if (this.analise.suspensoes.has(o)) saida.push(o);
    return saida;
  }

  private comEsperas<T>(m: Map<object, Valor | ErroEsperado>, fazer: () => T, iniciando: object | null = null): T {
    const antes = this.esperas;
    const antesIni = this.iniciando;
    this.esperas = m;
    this.iniciando = iniciando;
    try { return fazer(); } finally { this.esperas = antes; this.iniciando = antesIni; }
  }

  /** Completa um futuro, e avisa quem espera por ele. */
  completar(f: Futuro, ok: boolean, v: Valor | Lancado) {
    if (f.estado !== 'pendente') return;
    if (ok) { f.estado = 'ok'; f.valor = v as Valor; } else { f.estado = 'erro'; f.erro = v as Lancado; }
    const os = f.ouvintes;
    f.ouvintes = [];
    for (const o of os) this.microtarefas.push(o);
  }

  /** Um futuro que se completa daqui a `ms` do relógio de mentira. */
  depois(ms: number, fazer: () => Valor): Futuro {
    const f = new Futuro();
    this.agendar(ms, () => {
      try { this.completar(f, true, fazer()); } catch (x) { if (x instanceof Lancado) this.completar(f, false, x); else throw x; }
    });
    return f;
  }

  /** Quando um futuro terminar, faça isto — sem rodar na mesma hora, mesmo se ele já terminou. */
  quandoTerminar(f: Futuro, fazer: () => void) {
    if (f.estado === 'pendente') f.ouvintes.push(fazer); else this.microtarefas.push(fazer);
  }

  agendar(ms: number, fn: () => void) {
    this.temporizadores.push({ quando: this.relogio + ms, seq: this.seq++, fn });
  }

  /**
   * Começa um corpo suspenso: roda até o primeiro ponto de suspensão, e o
   * resto quando o valor chega. A corrotina guarda o contexto de onde
   * começou; cancelado o trabalho dela, ela não volta mais.
   */
  iniciar(gen: Gerador<Valor>, contexto: ContextoDaCorrotina = this.contextoAtual): Futuro {
    const f = new Futuro();
    const passo = (entrada: Retomada) => {
      if (contexto.trabalho?.cancelado) return;
      const antes = [this.contextoAtual, this.esperas, this.iniciando] as const;
      this.contextoAtual = contexto;
      this.esperas = new Map();
      this.iniciando = null;
      let r: IteratorResult<Futuro, Valor>;
      try {
        r = gen.next(entrada);
      } catch (x) {
        const erro = this.comoLancado(x);
        if (erro) { this.completar(f, false, erro); return; }
        throw x;
      } finally {
        [this.contextoAtual, this.esperas, this.iniciando] = antes;
      }
      if (r.done) { this.completar(f, true, r.value); return; }
      const esperado = r.value;
      this.quandoTerminar(esperado, () => passo(esperado.estado === 'ok' ? { ok: true, v: esperado.valor } : { ok: false, v: esperado.erro! }));
    };
    passo({ ok: true, v: null });
    return f;
  }

  /** Roda `fazer` como se fosse dentro de outra corrotina: o que ela começar herda este contexto. */
  naCorrotina<T>(contexto: ContextoDaCorrotina, fazer: () => T): T {
    const antes = this.contextoAtual;
    this.contextoAtual = contexto;
    try { return fazer(); } finally { this.contextoAtual = antes; }
  }

  /** Roda as microtarefas; com `ate`, salta o relógio de temporizador em temporizador até lá. */
  rodarLaco(ate = Infinity) {
    for (;;) {
      while (this.microtarefas.length) { this.contarPasso(); this.microtarefas.shift()!(); }
      if (!this.temporizadores.length) break;
      this.temporizadores.sort((a, b) => a.quando - b.quando || a.seq - b.seq);
      const t = this.temporizadores[0];
      if (t.quando > ate) break;
      this.temporizadores.shift();
      this.relogio = Math.max(this.relogio, t.quando);
      t.fn();
    }
    if (ate !== Infinity && this.relogio < ate) this.relogio = ate;
  }

  get ocioso(): boolean { return !this.microtarefas.length && !this.temporizadores.length; }

  /** Quanto falta, no relógio do programa, para o próximo temporizador. */
  get proximoTemporizador(): number | null {
    if (this.microtarefas.length) return 0;
    if (!this.temporizadores.length) return null;
    return Math.max(0, Math.min(...this.temporizadores.map(t => t.quando)) - this.relogio);
  }

  /** Espera os pontos de suspensão de uma expressão, guardando o que cada um devolveu. */
  private *esperarPontos(n: unknown, q: Quadro, m: Map<object, Valor | ErroEsperado>): Gerador<void> {
    for (const p of this.pontosEm(n)) {
      if (!this.analise.suspensoes.has(p)) {
        m.set(p, yield* this.expG(p as Expr, q));
        continue;
      }
      let v: Valor;
      try {
        v = this.comEsperas(m, () => this.expr(p as Expr, q), p);
      } catch (x) {
        const erro = this.comoLancado(x);
        if (!erro) throw x;
        m.set(p, new ErroEsperado(erro));
        continue;
      }
      if (v instanceof Futuro) {
        const r = yield v;
        m.set(p, r.ok ? r.v as Valor : new ErroEsperado(r.v as Lancado));
      } else m.set(p, v);
    }
  }

  *expG(e: Expr, q: Quadro): Gerador<Valor> {
    if (!this.temSuspensao(e)) return this.expr(e, q);
    switch (e.k) {
      case 'se': {
        const c = yield* this.expG(e.c, q);
        if (c === true) return yield* this.ramoG(e.entao, q);
        if (e.senao) return yield* this.ramoG(e.senao, q);
        return UNIT_V;
      }
      case 'elvis': {
        const a = yield* this.expG(e.a, q);
        return a !== null ? a : yield* this.expG(e.b, q);
      }
      case 'logico': {
        const a = yield* this.expG(e.a, q);
        if (e.op === '&&') return a === true ? (yield* this.expG(e.b, q)) === true : false;
        return a === true ? true : (yield* this.expG(e.b, q)) === true;
      }
      case 'tente': {
        try {
          return yield* this.ramoG(e.corpo, q);
        } catch (x) {
          const erro = this.comoLancado(x);
          if (!erro) throw x;
          for (const c of e.capturas) {
            if (this.ehDoTipo(erro.valor, c.tipo.nome, false)) {
              const amb = new Ambiente(q.amb);
              amb.vars.set(c.nome, { v: erro.valor });
              return yield* this.ramoG(c.corpo, { ...q, amb });
            }
          }
          throw x;
        } finally {
          if (e.finalmente) yield* this.instrG(e.finalmente, q);
        }
      }
      case 'quando': {
        let sujeito: Valor | undefined;
        let qq = q;
        if (e.sujeito) {
          sujeito = yield* this.expG(e.sujeito, q);
          if (e.nomeDoSujeito) {
            qq = { ...q, amb: new Ambiente(q.amb) };
            qq.amb.vars.set(e.nomeDoSujeito, { v: sujeito });
          }
        }
        for (const r of e.ramos) {
          if (!r.condicoes) return yield* this.ramoG(r.corpo, qq);
          for (const c of r.condicoes) {
            let ok: boolean;
            if (e.sujeito) {
              if (c.k === 'valor') ok = this.igual(sujeito!, yield* this.expG(c.e, qq));
              else if (c.k === 'em') { const x = this.contem(yield* this.expG(c.e, qq), sujeito!, e); ok = c.negado ? !x : x; }
              else { const x = this.ehDoTipo(sujeito!, c.tipo.nome, c.tipo.anulavel); ok = c.negado ? !x : x; }
            } else ok = c.k === 'valor' && (yield* this.expG(c.e, qq)) === true;
            if (ok) return yield* this.ramoG(r.corpo, qq);
          }
        }
        return UNIT_V;
      }
      default: break;
    }
    const m = new Map<object, Valor | ErroEsperado>();
    yield* this.esperarPontos(e, q, m);
    return this.comEsperas(m, () => this.expr(e, q));
  }

  private *ramoG(i: Instr, q: Quadro): Gerador<Valor> {
    if (i.k === 'bloco') return yield* this.blocoG(i.corpo, { ...q, amb: new Ambiente(q.amb) });
    return yield* this.instrG(i, q);
  }

  *blocoG(corpo: Instr[], q: Quadro): Gerador<Valor> {
    let ultimo: Valor = UNIT_V;
    for (const i of corpo) ultimo = yield* this.instrG(i, q);
    return ultimo;
  }

  *instrG(i: Instr, q: Quadro): Gerador<Valor> {
    if (!this.temSuspensao(i)) return this.instrucao(i, q);
    this.contarPasso();
    switch (i.k) {
      case 'bloco': return yield* this.blocoG(i.corpo, { ...q, amb: new Ambiente(q.amb) });
      case 'expr': return yield* this.expG(i.e, q);
      case 'decl': {
        if (i.decl.delegado || !i.decl.init) break;
        const v = yield* this.expG(i.decl.init, q);
        const m = new Map<object, Valor | ErroEsperado>([[i.decl.init, v]]);
        return this.comEsperas(m, () => this.instrucao(i, q));
      }
      case 'para': {
        const coll = yield* this.expG(i.iteravel, q);
        for (const item of this.itens(coll)) {
          const amb = new Ambiente(q.amb);
          if (i.desestrutura) i.desestrutura.forEach((n, k) => { if (n !== '_') amb.vars.set(n, { v: this.componente(item, k + 1, i.ini) }); });
          else amb.vars.set(i.nome, { v: item });
          try {
            yield* this.instrG(i.corpo, { ...q, amb });
          } catch (e) {
            if (e instanceof Pare) break;
            if (e instanceof Continue) continue;
            throw e;
          }
        }
        return UNIT_V;
      }
      case 'enquanto':
        while ((yield* this.expG(i.c, q)) === true) {
          try {
            yield* this.instrG(i.corpo, { ...q, amb: new Ambiente(q.amb) });
          } catch (e) {
            if (e instanceof Pare) break;
            if (e instanceof Continue) continue;
            throw e;
          }
        }
        return UNIT_V;
      case 'faca': {
        for (;;) {
          const amb = new Ambiente(q.amb);
          try {
            if (i.corpo.k === 'bloco') yield* this.blocoG(i.corpo.corpo, { ...q, amb });
            else yield* this.instrG(i.corpo, { ...q, amb });
          } catch (e) {
            if (e instanceof Pare) break;
            if (!(e instanceof Continue)) throw e;
          }
          if ((yield* this.expG(i.c, { ...q, amb })) !== true) break;
        }
        return UNIT_V;
      }
      default: break;
    }
    const m = new Map<object, Valor | ErroEsperado>();
    yield* this.esperarPontos(i, q, m);
    return this.comEsperas(m, () => this.instrucao(i, q));
  }

  /** O corpo de uma `suspend fun`, como gerador: devolve o valor do `return`. */
  private *corpoSuspenso(a: Assinatura, receptor: Valor | undefined, args: (Valor | undefined)[], receptoresDeFora: Valor[]): Gerador<Valor> {
    const d = a.decl!;
    const amb = new Ambiente();
    const receptores: Valor[] = [...receptoresDeFora];
    if (receptor !== undefined) receptores.push(receptor);
    const q: Quadro = { amb, receptores };
    a.params.forEach((p, i) => {
      let v = args[i];
      if (v === undefined) v = p.decl?.padrao ? this.expr(p.decl.padrao, q) : null;
      amb.vars.set(p.nome, { v });
    });
    if (!d.corpo) throw new Error('função abstrata chamada');
    const arquivo = a.arquivo ?? a.classe?.arquivo.arquivo ?? this.arquivoAtual;
    const antes = this.arquivoAtual;
    this.arquivoAtual = arquivo;
    try {
      if (d.corpo.k === 'expr') return yield* this.expG(d.corpo.e, q);
      yield* this.blocoG(d.corpo.corpo, { amb: new Ambiente(amb), receptores });
      return UNIT_V;
    } catch (e) {
      if (e instanceof Retorno && !e.rotulo) return e.v;
      throw e;
    } finally {
      this.arquivoAtual = antes;
    }
  }

  private *lambdaSuspensa(
    e: Extract<Expr, { k: 'lambda' }>, r: Extract<Resolucao, { k: 'lambda' }>, args: Valor[], fora: Ambiente, receptoresDeFora: Valor[], arquivo: string,
  ): Gerador<Valor> {
    const amb = new Ambiente(fora);
    let receptores = receptoresDeFora;
    let resto = args;
    if (r.comReceptor) {
      receptores = [...receptoresDeFora, args[0]];
      resto = args.slice(1);
    }
    if (e.params === null) {
      if (r.comIt) amb.vars.set('it', { v: resto[0] ?? null });
    } else {
      e.params.forEach((p, i) => { if (p.nome !== '_') amb.vars.set(p.nome, { v: resto[i] ?? null }); });
    }
    const qq: Quadro = { amb, receptores };
    const antes = this.arquivoAtual;
    this.arquivoAtual = arquivo;
    try {
      let ultimo: Valor = UNIT_V;
      for (const i of e.corpo) ultimo = yield* this.instrG(i, qq);
      const fim = e.corpo[e.corpo.length - 1];
      return fim && fim.k === 'expr' ? ultimo : UNIT_V;
    } catch (x) {
      if (x instanceof Retorno && x.rotulo) return x.v;
      throw x;
    } finally {
      this.arquivoAtual = antes;
    }
  }

  /* ── Instruções ── */

  bloco(corpo: Instr[], q: Quadro): Valor {
    let ultimo: Valor = UNIT_V;
    for (const i of corpo) ultimo = this.instrucao(i, q);
    return ultimo;
  }

  instrucao(i: Instr, q: Quadro): Valor {
    this.contarPasso();
    switch (i.k) {
      case 'bloco': return this.bloco(i.corpo, { ...q, amb: new Ambiente(q.amb) });
      case 'expr': return this.expr(i.e, q);
      case 'decl': {
        const d = i.decl;
        let v: Valor = null;
        if (d.init) v = this.expr(d.init, q);
        else if (d.delegado) v = this.expr(d.delegado, q);
        if (d.desestrutura) {
          d.desestrutura.forEach((x, k) => { if (x.nome !== '_') q.amb.vars.set(x.nome, { v: this.componente(v, k + 1, i.ini) }); });
          return UNIT_V;
        }
        if (d.delegado) {
          const delegado = v;
          const caixa = { v: null as Valor };
          Object.defineProperty(caixa, 'v', {
            get: () => this.lerDelegado(delegado),
            set: (x: Valor) => this.gravarDelegado(delegado, x),
          });
          q.amb.vars.set(d.nome, caixa);
          return UNIT_V;
        }
        q.amb.vars.set(d.nome, { v: d.init ? v : (undefined as unknown as Valor) });
        return UNIT_V;
      }
      case 'funcaoLocal': {
        const decl = i.decl;
        const amb = q.amb;
        const receptores = q.receptores;
        const f = new KFuncao(args => this.chamarLocal(decl, args, amb, receptores));
        amb.vars.set(decl.nome, { v: f });
        return UNIT_V;
      }
      case 'atrib': this.atribuicao(i, q); return UNIT_V;
      case 'para': {
        const coll = this.expr(i.iteravel, q);
        for (const item of this.itens(coll)) {
          const amb = new Ambiente(q.amb);
          if (i.desestrutura) i.desestrutura.forEach((n, k) => { if (n !== '_') amb.vars.set(n, { v: this.componente(item, k + 1, i.ini) }); });
          else amb.vars.set(i.nome, { v: item });
          try {
            this.instrucao(i.corpo, { ...q, amb });
          } catch (e) {
            if (e instanceof Pare) break;
            if (e instanceof Continue) continue;
            throw e;
          }
        }
        return UNIT_V;
      }
      case 'enquanto':
        while (this.expr(i.c, q) === true) {
          try {
            this.instrucao(i.corpo, { ...q, amb: new Ambiente(q.amb) });
          } catch (e) {
            if (e instanceof Pare) break;
            if (e instanceof Continue) continue;
            throw e;
          }
        }
        return UNIT_V;
      case 'faca': {
        for (;;) {
          const amb = new Ambiente(q.amb);
          try {
            if (i.corpo.k === 'bloco') this.bloco(i.corpo.corpo, { ...q, amb });
            else this.instrucao(i.corpo, { ...q, amb });
          } catch (e) {
            if (e instanceof Pare) break;
            if (!(e instanceof Continue)) throw e;
          }
          if (this.expr(i.c, { ...q, amb }) !== true) break;
        }
        return UNIT_V;
      }
    }
  }

  private chamarLocal(d: DeclDeFuncao, args: Valor[], fora: Ambiente, receptores: Valor[]): Valor {
    const amb = new Ambiente(fora);
    const q: Quadro = { amb, receptores };
    d.params.forEach((p, i) => amb.vars.set(p.nome, { v: args[i] !== undefined ? args[i] : p.padrao ? this.expr(p.padrao, q) : null }));
    this.contarPasso();
    try {
      if (d.corpo?.k === 'expr') return this.expr(d.corpo.e, q);
      if (d.corpo) this.bloco(d.corpo.corpo, { amb: new Ambiente(amb), receptores });
      return UNIT_V;
    } catch (e) {
      if (e instanceof Retorno && !e.rotulo) return e.v;
      throw e;
    }
  }

  componente(v: Valor, n: number, ini: number): Valor {
    if (v instanceof KEntrada) return n === 1 ? v.chave : v.valor;
    if (v instanceof KObjeto) {
      if (v.classe.qualificado === 'kotlin.collections.IndexedValue' || v.classe.data) {
        const ps = (v.classe.decl.primario ?? []).filter(p => p.prop);
        const p = ps[n - 1];
        if (p) return v.campos.get(p.nome) ?? null;
      }
      const f = this.metodoVirtual(v, `component${n}`, 0);
      if (f) return this.chamarDecl(f, v, []);
    }
    if (v instanceof KLista) {
      const x = v.itens[n - 1];
      if (x === undefined) throw this.excecao('IndexOutOfBoundsException', `Index ${n - 1} out of bounds for length ${v.itens.length}`, ini);
      return x;
    }
    return null;
  }

  private atribuicao(i: Extract<Instr, { k: 'atrib' }>, q: Quadro) {
    const alvo = i.alvo;
    if (alvo.k === 'indice' && i.op === '=') {
      const r = this.analise.res.get(alvo) as Extract<Resolucao, { k: 'funcao' }> | undefined;
      const rec = this.expr(alvo.alvo, q);
      const args: Arg[] = [...alvo.indices.map(e => ({ e, ini: e.ini, fim: e.fim })), { e: i.valor, ini: i.valor.ini, fim: i.valor.fim }];
      if (!r) throw new Error('índice sem resolução');
      this.chamarDecl(r.assin, rec, this.argumentos(r.entregas, args, undefined, q), alvo.ini);
      return;
    }
    let novo: Valor;
    if (i.op === '=') novo = this.expr(i.valor, q);
    else {
      const atual = this.expr(alvo, q);
      const v = this.expr(i.valor, q);
      if (atual instanceof KLista && atual.mutavel && (i.op === '+=' || i.op === '-=')) {
        if (i.op === '+=') {
          if (v instanceof KLista || v instanceof KConjunto) atual.itens.push(...v.itens);
          else atual.itens.push(v);
        } else {
          const k = atual.itens.findIndex(x => this.igual(x, v));
          if (k >= 0) atual.itens.splice(k, 1);
        }
        return;
      }
      if (atual instanceof KConjunto && atual.mutavel && i.op === '+=') { if (!atual.itens.some(x => this.igual(x, v))) atual.itens.push(v); return; }
      if (atual instanceof KMapa && atual.mutavel && i.op === '+=' && v instanceof KObjeto) {
        atual.por(v.campos.get('first') ?? null, v.campos.get('second') ?? null);
        return;
      }
      novo = this.aritmetica(i.op.slice(0, 1), atual, v, i.posOp);
    }
    this.gravar(alvo, novo, q);
  }

  private gravar(alvo: Expr, v: Valor, q: Quadro) {
    if (alvo.k === 'nome') {
      const r = this.analise.res.get(alvo);
      if (!r || r.k === 'local') {
        const x = q.amb.achar(alvo.nome);
        if (x) { x.v = v; return; }
      }
      if (r?.k === 'prop') {
        this.gravarProp(r.prop, this.receptorDaVia(r.via, q), v, alvo.ini);
        return;
      }
      throw new Error(`não sei gravar ${alvo.nome}`);
    }
    if (alvo.k === 'membro') {
      const r = this.analise.res.get(alvo);
      const rec = this.expr(alvo.alvo, q);
      if (rec === null && alvo.seguro) return;
      if (r?.k === 'prop') { this.gravarProp(r.prop, rec, v, alvo.ini); return; }
      throw new Error(`não sei gravar ${alvo.nome}`);
    }
    if (alvo.k === 'indice') {
      const r = this.analise.res.get(alvo) as Extract<Resolucao, { k: 'funcao' }> | undefined;
      const rec = this.expr(alvo.alvo, q);
      const idx = alvo.indices.map(e => this.expr(e, q));
      if (rec instanceof KMapa) { rec.por(idx[0], v); return; }
      if (rec instanceof KLista) { this.nativos['lista.set']({ receptor: rec, args: [idx[0], v], ex: this, ini: alvo.ini }); return; }
      if (r) this.chamarDecl(r.assin, rec, [...idx, v]);
    }
  }

  /* ── Expressões ── */

  expr(e: Expr, q: Quadro): Valor {
    if (this.esperas.size && this.iniciando !== e) {
      const pronto = this.esperas.get(e);
      if (pronto !== undefined) {
        if (pronto instanceof ErroEsperado) throw pronto.erro;
        return pronto;
      }
    }
    switch (e.k) {
      case 'int': return this.analise.res.get(e)?.k === 'literalLong' ? BigInt(e.v) : e.v;
      case 'long': return e.v;
      case 'double': return new KDouble(e.v);
      case 'float': return new KFloat(e.v);
      case 'char': return new KChar(e.v);
      case 'bool': return e.v;
      case 'null': return null;
      case 'texto': {
        if (e.partes.length === 1 && typeof e.partes[0] === 'string') return e.partes[0];
        return e.partes.map(p => typeof p === 'string' ? p : this.texto(this.expr(p, q))).join('');
      }
      case 'nome': return this.nome(e, q);
      case 'this': {
        const r = this.analise.res.get(e) as Extract<Resolucao, { k: 'this' }> | undefined;
        return q.receptores[r ? r.nivel : q.receptores.length - 1] ?? null;
      }
      case 'super': return q.receptores[q.receptores.length - 1] ?? null;
      case 'membro': return this.membro(e, q);
      case 'indice': {
        const rec = this.expr(e.alvo, q);
        const r = this.analise.res.get(e) as Extract<Resolucao, { k: 'funcao' }> | undefined;
        if (rec === null) throw this.excecao('NullPointerException', null, e.ini);
        if (!r) throw new Error('índice sem resolução');
        return this.chamarDecl(r.assin, rec, this.argumentos(r.entregas, e.indices.map(x => ({ e: x, ini: x.ini, fim: x.fim })), undefined, q), e.ini);
      }
      case 'chamada': return this.chamada(e, q);
      case 'unario': {
        const v = this.expr(e.e, q);
        if (e.op === '!') return v !== true;
        if (e.op === '+') return v;
        if (typeof v === 'number') return (-v) | 0;
        if (typeof v === 'bigint') return BigInt.asIntN(64, -v);
        if (v instanceof KDouble) return new KDouble(-v.v);
        if (v instanceof KFloat) return new KFloat(-v.v);
        return v;
      }
      case 'prefixo': case 'posfixo': {
        if (e.op === '!!') {
          const v = this.expr(e.e, q);
          if (v === null) throw this.excecao('NullPointerException', null, e.ini);
          return v;
        }
        const antes = this.expr(e.e, q);
        const depois = this.aritmetica(e.op === '++' ? '+' : '-', antes, 1, e.ini);
        this.gravar(e.e, depois, q);
        return e.k === 'prefixo' ? depois : antes;
      }
      case 'binario': return this.binario(e, q);
      case 'logico': {
        const a = this.expr(e.a, q);
        if (e.op === '&&') return a === true ? this.expr(e.b, q) === true : false;
        return a === true ? true : this.expr(e.b, q) === true;
      }
      case 'elvis': {
        const a = this.expr(e.a, q);
        return a !== null ? a : this.expr(e.b, q);
      }
      case 'em': {
        const a = this.expr(e.e, q);
        const c = this.expr(e.colecao, q);
        const r = this.contem(c, a, e);
        return e.negado ? !r : r;
      }
      case 'eh': {
        const v = this.expr(e.e, q);
        const r = this.ehDoTipo(v, e.tipo.nome, e.tipo.anulavel);
        return e.negado ? !r : r;
      }
      case 'como': {
        const v = this.expr(e.e, q);
        if (this.ehDoTipo(v, e.tipo.nome, e.tipo.anulavel)) return v;
        if (e.seguro) return null;
        if (v === null) throw this.excecao('NullPointerException', `null cannot be cast to non-null type ${this.nomeDoTipo(e.tipo.nome)}`, e.ini);
        throw this.excecao('ClassCastException', `class ${this.classeJava(v)} cannot be cast to class ${this.nomeDoTipo(e.tipo.nome)}`, e.ini);
      }
      case 'lambda': return this.lambda(e, q);
      case 'se': {
        const c = this.expr(e.c, q);
        if (c === true) return this.ramo(e.entao, q);
        if (e.senao) return this.ramo(e.senao, q);
        return UNIT_V;
      }
      case 'quando': return this.quando(e, q);
      case 'tente': {
        try {
          return this.ramo(e.corpo, q);
        } catch (x) {
          const erro = this.comoLancado(x);
          if (!erro) throw x;
          for (const c of e.capturas) {
            if (this.ehDoTipo(erro.valor, c.tipo.nome, false)) {
              const amb = new Ambiente(q.amb);
              amb.vars.set(c.nome, { v: erro.valor });
              return this.ramo(c.corpo, { ...q, amb });
            }
          }
          throw x;
        } finally {
          if (e.finalmente) this.instrucao(e.finalmente, q);
        }
      }
      case 'lance': {
        const v = this.expr(e.e, q);
        if (!(v instanceof KObjeto)) throw this.excecao('NullPointerException', null, e.ini);
        throw new Lancado(v, e.ini, this.arquivoAtual);
      }
      case 'retorne': throw new Retorno(e.e ? this.expr(e.e, q) : UNIT_V, e.rotulo);
      case 'pare': throw new Pare();
      case 'continue': throw new Continue();
      case 'refClasse': return e.nome;
      case 'refFuncao': {
        const r = this.analise.res.get(e) as Extract<Resolucao, { k: 'refFuncao' }>;
        return new KFuncao(args => this.chamarDecl(r.assin, undefined, args));
      }
      case 'objeto': {
        const r = this.analise.res.get(e) as Extract<Resolucao, { k: 'objeto' }>;
        const o = new KObjeto(r.classe);
        o.receptoresDeFora = q.receptores;
        const amb = new Ambiente(q.amb);
        const qq: Quadro = { amb, receptores: [...q.receptores, o] };
        for (const ord of r.classe.decl.ordem) {
          if (ord.k === 'prop') {
            const p = r.classe.decl.propriedades[ord.i];
            if (p.init) o.campos.set(p.nome, this.expr(p.init, qq));
          } else this.instrucao(r.classe.decl.inits[ord.i], qq);
        }
        (o as KObjeto & { ambiente?: Ambiente }).ambiente = q.amb;
        return o;
      }
    }
  }

  /** Converte o que escapou de dentro (erro do JavaScript incluído) numa exceção do Kotlin, ou `null` se não é exceção. */
  private comoLancado(x: unknown): Lancado | null {
    if (x instanceof Lancado) return x;
    if (x instanceof RangeError) return this.excecao('kotlin.StackOverflowError', null);
    return null;
  }

  private ramo(i: Instr, q: Quadro): Valor {
    if (i.k === 'bloco') return this.bloco(i.corpo, { ...q, amb: new Ambiente(q.amb) });
    return this.instrucao(i, q);
  }

  private quando(e: Extract<Expr, { k: 'quando' }>, q: Quadro): Valor {
    let sujeito: Valor | undefined;
    let qq = q;
    if (e.sujeito) {
      sujeito = this.expr(e.sujeito, q);
      if (e.nomeDoSujeito) {
        qq = { ...q, amb: new Ambiente(q.amb) };
        qq.amb.vars.set(e.nomeDoSujeito, { v: sujeito });
      }
    }
    for (const r of e.ramos) {
      if (!r.condicoes) return this.ramo(r.corpo, qq);
      for (const c of r.condicoes) {
        let ok: boolean;
        if (e.sujeito) {
          if (c.k === 'valor') ok = this.igual(sujeito!, this.expr(c.e, qq));
          else if (c.k === 'em') { const x = this.contem(this.expr(c.e, qq), sujeito!, e); ok = c.negado ? !x : x; }
          else { const x = this.ehDoTipo(sujeito!, c.tipo.nome, c.tipo.anulavel); ok = c.negado ? !x : x; }
        } else ok = c.k === 'valor' && this.expr(c.e, qq) === true;
        if (ok) return this.ramo(r.corpo, qq);
      }
    }
    return UNIT_V;
  }

  private contem(c: Valor, v: Valor, e: Expr): boolean {
    if (c instanceof KIntervalo) {
      const n = v instanceof KChar ? v.c.charCodeAt(0) : typeof v === 'number' ? v : NaN;
      if (c.passo > 0) return n >= c.primeiro && n <= c.ultimo && (n - c.primeiro) % c.passo === 0;
      return n <= c.primeiro && n >= c.ultimo && (c.primeiro - n) % -c.passo === 0;
    }
    if (typeof c === 'string') return v instanceof KChar ? c.includes(v.c) : c.includes(this.texto(v));
    if (c instanceof KMapa) return c.achar(v) >= 0;
    if (c instanceof KLista || c instanceof KConjunto) return c.itens.some(x => this.igual(x, v));
    const r = this.analise.res.get(e);
    if (r?.k === 'funcao') return this.chamarDecl(r.assin, c, [v]) === true;
    return false;
  }

  nomeDoTipo(nome: string): string {
    const mapa: Record<string, string> = { Int: 'java.lang.Integer', String: 'java.lang.String', Double: 'java.lang.Double', Boolean: 'java.lang.Boolean', Long: 'java.lang.Long' };
    return mapa[nome] ?? nome;
  }

  classeJava(v: Valor): string {
    if (typeof v === 'number') return 'java.lang.Integer';
    if (typeof v === 'string') return 'java.lang.String';
    if (v instanceof KDouble) return 'java.lang.Double';
    if (typeof v === 'boolean') return 'java.lang.Boolean';
    if (v instanceof KObjeto) return v.classe.qualificado;
    return 'java.lang.Object';
  }

  /** `v is Tipo`, pelo nome escrito. */
  ehDoTipo(v: Valor, nome: string, anulavel: boolean): boolean {
    if (v === null) return anulavel;
    const curto = nome.split('.').pop()!;
    switch (curto) {
      case 'Any': return true;
      case 'Int': return typeof v === 'number';
      case 'Long': return typeof v === 'bigint';
      case 'Double': return v instanceof KDouble;
      case 'Float': return v instanceof KFloat;
      case 'Number': return typeof v === 'number' || typeof v === 'bigint' || v instanceof KDouble || v instanceof KFloat;
      case 'String': return typeof v === 'string';
      case 'CharSequence': return typeof v === 'string';
      case 'Char': return v instanceof KChar;
      case 'Boolean': return typeof v === 'boolean';
      case 'List': return v instanceof KLista;
      case 'MutableList': return v instanceof KLista && v.mutavel;
      case 'Collection': case 'Iterable': return v instanceof KLista || v instanceof KConjunto;
      case 'Set': return v instanceof KConjunto;
      case 'Map': return v instanceof KMapa;
      case 'Comparable': return typeof v === 'number' || typeof v === 'string' || v instanceof KDouble || v instanceof KChar;
    }
    if (v instanceof KObjeto) {
      const fila = [v.classe];
      const vistos = new Set<InfoDeClasse>();
      while (fila.length) {
        const c = fila.shift()!;
        if (vistos.has(c)) continue;
        vistos.add(c);
        if (c.qualificado === nome || c.qualificado.split('.').pop() === curto) return true;
        for (const m of c.maes) { const mc = this.analise.classes.get(m.nome); if (mc) fila.push(mc); }
      }
    }
    return false;
  }

  private lambda(e: Extract<Expr, { k: 'lambda' }>, q: Quadro): KFuncao {
    const r = this.analise.res.get(e) as Extract<Resolucao, { k: 'lambda' }> | undefined;
    const fora = q.amb;
    const receptoresDeFora = q.receptores;
    const arquivo = this.arquivoAtual;
    if (r?.suspensa) {
      return new KFuncao(args => this.iniciar(this.lambdaSuspensa(e, r, args, fora, receptoresDeFora, arquivo)), `SuspendFunction${e.params?.length ?? (r.comIt ? 1 : 0)}`);
    }
    return new KFuncao(args => {
      const antes = this.arquivoAtual;
      this.arquivoAtual = arquivo;
      try {
        return this.rodarLambda(e, r, args, fora, receptoresDeFora);
      } finally {
        this.arquivoAtual = antes;
      }
    }, `Function${e.params?.length ?? (r?.comIt ? 1 : 0)}`);
  }

  private rodarLambda(
    e: Extract<Expr, { k: 'lambda' }>, r: Extract<Resolucao, { k: 'lambda' }> | undefined, args: Valor[], fora: Ambiente, receptoresDeFora: Valor[],
  ): Valor {
    {
      const amb = new Ambiente(fora);
      let receptores = receptoresDeFora;
      let resto = args;
      if (r?.comReceptor) {
        receptores = [...receptoresDeFora, args[0]];
        resto = args.slice(1);
      }
      if (e.params === null) {
        if (r?.comIt || (!r && resto.length === 1)) amb.vars.set('it', { v: resto[0] ?? null });
      } else {
        e.params.forEach((p, i) => {
          if (p.desestrutura) p.desestrutura.forEach((n, k) => { if (n !== '_') amb.vars.set(n, { v: this.componente(resto[i] ?? null, k + 1, p.ini) }); });
          else if (p.nome !== '_') amb.vars.set(p.nome, { v: resto[i] ?? null });
        });
      }
      const qq: Quadro = { amb, receptores };
      try {
        let ultimo: Valor = UNIT_V;
        for (const i of e.corpo) ultimo = this.instrucao(i, qq);
        const fim = e.corpo[e.corpo.length - 1];
        return fim && fim.k === 'expr' ? ultimo : UNIT_V;
      } catch (x) {
        if (x instanceof Retorno && x.rotulo) return x.v;
        throw x;
      }
    }
  }

  private nome(e: Extract<Expr, { k: 'nome' }>, q: Quadro): Valor {
    const r = this.analise.res.get(e);
    if (!r || r.k === 'local') {
      const x = q.amb.achar(e.nome);
      if (x) return x.v;
      if (!r) throw new Error(`nome ${e.nome} sem resolução`);
      return null;
    }
    switch (r.k) {
      case 'prop': return this.lerProp(r.prop, this.receptorDaVia(r.via, q), e.ini);
      case 'objeto': return this.objeto(r.classe);
      case 'enum': return new KLista(this.valoresDoEnum(r.classe), false, 'vetor');
      default: throw new Error(`nome ${e.nome} com resolução ${r.k}`);
    }
  }

  private receptorDaVia(via: Via, q: Quadro): Valor | undefined {
    if (via.k === 'implicito') return q.receptores[via.nivel];
    if (via.k === 'companheiro') return this.objeto(via.classe);
    return undefined;
  }

  private membro(e: Extract<Expr, { k: 'membro' }>, q: Quadro): Valor {
    const r = this.analise.res.get(e);
    if (r?.k === 'enum') {
      if (r.nome === '*') return new KLista(this.valoresDoEnum(r.classe), false, 'vetor');
      return this.valorDeEnum(r.classe, r.nome);
    }
    if (r?.k === 'objeto') return this.objeto(r.classe);
    const rec = this.expr(e.alvo, q);
    if (rec === null && e.seguro) return null;
    if (r?.k === 'prop') {
      if (rec === null && !r.prop.receptor) throw this.excecao('NullPointerException', null, e.ini);
      return this.lerProp(r.prop, rec, e.ini);
    }
    throw new Error(`membro ${e.nome} sem resolução`);
  }

  /** Os argumentos de uma chamada, na ordem dos parâmetros; `undefined` é "use o padrão". */
  argumentos(entregas: Entrega[], args: Arg[], lambda: Expr | undefined, q: Quadro): (Valor | undefined)[] {
    /* Os argumentos rodam na ordem em que foram escritos, e não na dos parâmetros. */
    const valores = new Map<number, Valor>();
    args.forEach((a, i) => valores.set(i, this.expr(a.e, q)));
    const lam = lambda ? this.expr(lambda, q) : undefined;
    return entregas.map(en => {
      switch (en.k) {
        case 'arg': return valores.get(en.i)!;
        case 'lambda': return lam;
        case 'padrao': return undefined;
        case 'vararg': {
          const itens: Valor[] = [];
          en.is.forEach((i, k) => {
            const v = valores.get(i)!;
            if (en.espalha[k]) itens.push(...this.itens(v));
            else itens.push(v);
          });
          return new KLista(itens, false, 'array');
        }
      }
    });
  }

  private chamada(e: Extract<Expr, { k: 'chamada' }>, q: Quadro): Valor {
    const r = this.analise.res.get(e);
    if (!r) throw new Error(`chamada sem resolução em ${this.posicao(e.ini)}`);
    switch (r.k) {
      case 'construtor': {
        const args = this.argumentos(r.entregas, e.args, e.lambda, q);
        return this.construir(r.classe, r.assin, args, e.ini);
      }
      case 'funcaoLocal': {
        const f = q.amb.achar(r.assin.nome)!.v as KFuncao;
        const args = this.argumentos(r.entregas, e.args, e.lambda, q);
        return f.chamar(args as Valor[]);
      }
      case 'invocar': {
        const f = this.expr(e.alvo, q);
        const args = e.args.map(a => this.expr(a.e, q));
        if (e.lambda) args.push(this.expr(e.lambda, q));
        if (f === null) throw this.excecao('NullPointerException', null, e.ini);
        return this.invocar(f, args);
      }
      case 'enum': {
        if (r.nome === 'valueOf') return this.valorDeEnum(r.classe, this.texto(this.expr(e.args[0].e, q)));
        return new KLista(this.valoresDoEnum(r.classe), false, 'array');
      }
      case 'funcao': {
        let receptor: Valor | undefined;
        if (r.via.k === 'alvo' && e.alvo.k === 'membro') {
          receptor = this.expr(e.alvo.alvo, q);
          if (receptor === null && e.alvo.seguro) return null;
        } else if (r.via.k === 'implicito') receptor = q.receptores[r.via.nivel];
        else if (r.via.k === 'super') receptor = q.receptores[q.receptores.length - 1];
        const args = this.argumentos(r.entregas, e.args, e.lambda, q);
        return this.chamarResolvida(r.assin, receptor, args, r.via.k === 'super', e.ini, r.tipos);
      }
      default: throw new Error(`chamada com resolução ${r.k}`);
    }
  }

  /** A chamada a uma assinatura resolvida, com a sobrescrita do objeto valendo. */
  chamarResolvida(a: Assinatura, receptor: Valor | undefined, args: (Valor | undefined)[], doSuper: boolean, ini: number, tipos?: Record<string, string>): Valor {
    if (receptor === null && a.classe && !a.receptor) throw this.excecao('NullPointerException', null, ini);
    let alvo = a;
    if (!doSuper && receptor instanceof KObjeto && a.classe && !a.receptor) {
      const v = this.metodoVirtual(receptor, a.nome, a.params.length);
      if (v) alvo = v;
    }
    if (alvo.classe && receptor instanceof KObjeto && !alvo.nativo) return this.chamarDecl(alvo, receptor, args, ini, receptor.receptoresDeFora, tipos);
    return this.chamarDecl(alvo, receptor, args, ini, [], tipos);
  }

  private posicao(ini: number): string {
    const a = this.arquivos.find(x => x.arquivo === this.arquivoAtual) ?? this.arquivos[0];
    const { linha, coluna } = linhaEColuna(a.fonte, ini);
    return `${a.arquivo}:${linha}:${coluna}`;
  }

  /* ── Operadores ── */

  private binario(e: Extract<Expr, { k: 'binario' }>, q: Quadro): Valor {
    const op = e.op;
    if (op === '==' || op === '!=') {
      const r = this.igual(this.expr(e.a, q), this.expr(e.b, q));
      return op === '==' ? r : !r;
    }
    if (op === '===' || op === '!==') {
      const a = this.expr(e.a, q);
      const b = this.expr(e.b, q);
      const r = a === b || (typeof a !== 'object' && this.igual(a, b));
      return op === '===' ? r : !r;
    }
    const res = this.analise.res.get(e);
    if (res?.k === 'funcao') {
      const a = this.expr(e.a, q);
      const b = this.expr(e.b, q);
      return this.chamarResolvida(res.assin, a, [b], false, e.ini);
    }
    if (op === 'and' || op === 'or' || op === 'xor') {
      const a = this.expr(e.a, q);
      const b = this.expr(e.b, q);
      if (typeof a === 'boolean') return op === 'and' ? a && b === true : op === 'or' ? a || b === true : a !== b;
      return op === 'and' ? (a as number) & (b as number) : op === 'or' ? (a as number) | (b as number) : (a as number) ^ (b as number);
    }
    const a = this.expr(e.a, q);
    const b = this.expr(e.b, q);
    if (op === '..' || op === '..<') {
      if (a instanceof KChar && b instanceof KChar) return new KIntervalo(a.c.charCodeAt(0), b.c.charCodeAt(0) - (op === '..<' ? 1 : 0), 1, true);
      return new KIntervalo(a as number, (b as number) - (op === '..<' ? 1 : 0), 1);
    }
    if (op === '<' || op === '>' || op === '<=' || op === '>=') {
      const c = this.comparar(a, b);
      return op === '<' ? c < 0 : op === '>' ? c > 0 : op === '<=' ? c <= 0 : c >= 0;
    }
    return this.aritmetica(op, a, b, e.posOp);
  }

  aritmetica(op: string, a: Valor, b: Valor, ini: number): Valor {
    if (typeof a === 'string') {
      if (op === '+') return a + this.texto(b);
    }
    if (a instanceof KChar && typeof b === 'number') {
      const c = a.c.charCodeAt(0);
      return new KChar(String.fromCharCode(op === '+' ? c + b : c - b));
    }
    if (a instanceof KChar && b instanceof KChar && op === '-') return a.c.charCodeAt(0) - b.c.charCodeAt(0);
    if ((a instanceof KLista || a instanceof KConjunto) && (op === '+' || op === '-')) {
      if (op === '+') return new KLista([...a.itens, ...(b instanceof KLista || b instanceof KConjunto ? b.itens : [b])], false);
      const k = a.itens.findIndex(x => this.igual(x, b));
      return new KLista(a.itens.filter((_, i) => i !== k), false);
    }
    const tipo = (x: Valor) => typeof x === 'number' ? 0 : typeof x === 'bigint' ? 1 : x instanceof KFloat ? 2 : x instanceof KDouble ? 3 : -1;
    const ta = tipo(a);
    const tb = tipo(b);
    const t = Math.max(ta, tb);
    if (t === 0) {
      const x = a as number;
      const y = b as number;
      switch (op) {
        case '+': return (x + y) | 0;
        case '-': return (x - y) | 0;
        case '*': return Math.imul(x, y);
        case '/': if (y === 0) throw this.excecao('ArithmeticException', '/ by zero', ini); return (x / y) | 0;
        case '%': if (y === 0) throw this.excecao('ArithmeticException', '/ by zero', ini); return (x % y) | 0;
      }
    }
    if (t === 1) {
      const x = typeof a === 'bigint' ? a : BigInt(a as number);
      const y = typeof b === 'bigint' ? b : BigInt(b as number);
      switch (op) {
        case '+': return BigInt.asIntN(64, x + y);
        case '-': return BigInt.asIntN(64, x - y);
        case '*': return BigInt.asIntN(64, x * y);
        case '/': if (y === 0n) throw this.excecao('ArithmeticException', '/ by zero', ini); return x / y;
        case '%': if (y === 0n) throw this.excecao('ArithmeticException', '/ by zero', ini); return x % y;
      }
    }
    const n = (x: Valor) => typeof x === 'number' ? x : typeof x === 'bigint' ? Number(x) : (x as KDouble).v;
    const x = n(a);
    const y = n(b);
    let r: number;
    switch (op) {
      case '+': r = x + y; break;
      case '-': r = x - y; break;
      case '*': r = x * y; break;
      case '/': r = x / y; break;
      default: r = x % y;
    }
    return t === 2 ? new KFloat(Math.fround(r)) : new KDouble(r);
  }
}

/* ── A biblioteca nativa ─────────────────────────────────────────────── */

function numero(v: Valor | undefined): number {
  if (typeof v === 'number') return v;
  if (typeof v === 'bigint') return Number(v);
  if (v instanceof KDouble || v instanceof KFloat) return v.v;
  if (v instanceof KChar) return v.c.charCodeAt(0);
  return 0;
}

function comoMesmoTipo(modelo: Valor, n: number): Valor {
  if (typeof modelo === 'number') return n | 0;
  if (modelo instanceof KDouble) return new KDouble(n);
  if (modelo instanceof KFloat) return new KFloat(Math.fround(n));
  if (typeof modelo === 'bigint') return BigInt(Math.trunc(n));
  return n;
}

const lista = (c: Chamada) => c.receptor as KLista;
const itensDe = (c: Chamada) => c.ex.itens(c.receptor ?? null);
const f1 = (c: Chamada, i = 0) => (x: Valor) => c.ex.invocar(c.args[i] ?? null, [x]);
const nova = (itens: Valor[]) => new KLista(itens, false);

function indiceFora(c: Chamada, l: KLista, i: number): Lancado {
  if (l.origem === 'vazia' || (l.origem === 'vetor' && l.itens.length === 0 && false)) {
    return c.ex.excecao('IndexOutOfBoundsException', `Empty list doesn't contain element at index ${i}.`, c.ini);
  }
  if (l.origem === 'vetor' || l.origem === 'array') return c.ex.excecao('java.lang.ArrayIndexOutOfBoundsException', `Index ${i} out of bounds for length ${l.itens.length}`, c.ini);
  return c.ex.excecao('IndexOutOfBoundsException', `Index ${i} out of bounds for length ${l.itens.length}`, c.ini);
}

function ordenarPor(c: Chamada, itens: Valor[], chaveDe: (v: Valor) => Valor, desc: boolean): Valor[] {
  const pares = itens.map(v => ({ v, k: chaveDe(v) }));
  pares.sort((a, b) => {
    if (a.k === null && b.k === null) return 0;
    if (a.k === null) return desc ? 1 : -1;
    if (b.k === null) return desc ? -1 : 1;
    const r = c.ex.comparar(a.k, b.k);
    return desc ? -r : r;
  });
  return pares.map(p => p.v);
}

function semRepetir(c: Chamada, itens: Valor[]): Valor[] {
  const r: Valor[] = [];
  const vistos = new Set<string>();
  for (const v of itens) {
    const k = chave(v);
    if (!vistos.has(k)) { vistos.add(k); r.push(v); }
  }
  void c;
  return r;
}

function formatar(c: Chamada, modelo: string, args: Valor[]): string {
  let k = 0;
  return modelo.replace(/%(-?)(0?)(\d*)(?:\.(\d+))?([sdfx%n])/g, (_m, menos, zero, larg, casas, tipo) => {
    if (tipo === '%') return '%';
    if (tipo === 'n') return '\n';
    const v = args[k++] ?? null;
    let s: string;
    if (tipo === 'd') s = typeof v === 'bigint' ? v.toString() : String(Math.trunc(numero(v)));
    else if (tipo === 'f') s = numero(v).toFixed(casas ? Number(casas) : 6);
    else if (tipo === 'x') s = Math.trunc(numero(v)).toString(16);
    else s = c.ex.texto(v);
    const w = Number(larg || 0);
    if (s.length < w) s = menos ? s.padEnd(w) : zero ? s.padStart(w, '0') : s.padStart(w);
    return s;
  });
}

function intervaloDe(v: Valor): KIntervalo {
  return v as KIntervalo;
}

export const NATIVOS: Record<string, Nativo> = {
  'any.equals': c => c.ex.igual(c.receptor ?? null, c.args[0] ?? null),
  'any.hashCode': c => { const s = chave(c.receptor ?? null); let h = 0; for (const ch of s) h = Math.imul(31, h) + ch.charCodeAt(0) | 0; return h; },
  'any.toString': c => c.receptor instanceof KObjeto ? c.ex.textoPadrao(c.receptor) : c.ex.texto(c.receptor ?? null),
  'kt.toString': c => c.ex.texto(c.receptor ?? null),
  'num.toString': c => c.ex.texto(c.receptor ?? null),
  'num.toInt': c => {
    const v = c.receptor ?? null;
    if (typeof v === 'number') return v;
    if (typeof v === 'bigint') return Number(BigInt.asIntN(32, v));
    const n = numero(v);
    if (Number.isNaN(n)) return 0;
    if (n >= 2147483647) return 2147483647;
    if (n <= -2147483648) return -2147483648;
    return Math.trunc(n);
  },
  'num.toLong': c => typeof c.receptor === 'bigint' ? c.receptor : BigInt(Math.trunc(numero(c.receptor ?? null))),
  'num.toDouble': c => new KDouble(numero(c.receptor ?? null)),
  'num.toFloat': c => new KFloat(Math.fround(numero(c.receptor ?? null))),
  'num.compareTo': c => c.ex.comparar(c.receptor ?? null, c.args[0] ?? null),
  'int.toChar': c => new KChar(String.fromCharCode(numero(c.receptor ?? null))),
  'int.rem': c => c.ex.aritmetica('%', c.receptor ?? null, c.args[0] ?? null, c.ini),
  'int.max': () => 2147483647,
  'int.min': () => -2147483648,
  'long.max': () => 9223372036854775807n,
  'double.isNaN': c => Number.isNaN(numero(c.receptor ?? null)),
  'bool.not': c => c.receptor !== true,
  'char.code': c => (c.receptor as KChar).c.charCodeAt(0),
  'char.isDigit': c => /\p{Nd}/u.test((c.receptor as KChar).c),
  'char.isLetter': c => /\p{L}/u.test((c.receptor as KChar).c),
  'char.isLetterOrDigit': c => /[\p{L}\p{Nd}]/u.test((c.receptor as KChar).c),
  'char.isWhitespace': c => /\s/.test((c.receptor as KChar).c),
  'char.isUpperCase': c => { const x = (c.receptor as KChar).c; return x !== x.toLowerCase(); },
  'char.isLowerCase': c => { const x = (c.receptor as KChar).c; return x !== x.toUpperCase(); },
  'char.uppercase': c => (c.receptor as KChar).c.toUpperCase(),
  'char.lowercase': c => (c.receptor as KChar).c.toLowerCase(),
  'char.uppercaseChar': c => new KChar((c.receptor as KChar).c.toUpperCase()[0]),
  'char.lowercaseChar': c => new KChar((c.receptor as KChar).c.toLowerCase()[0]),
  'char.digitToInt': c => {
    const x = (c.receptor as KChar).c;
    if (!/[0-9]/.test(x)) throw c.ex.excecao('IllegalArgumentException', `Char ${x} is not a decimal digit`, c.ini);
    return Number(x);
  },
  'enum.name': c => (c.receptor as KObjeto).enumNome ?? '',
  'enum.ordinal': c => (c.receptor as KObjeto).enumOrdem ?? 0,
  'enum.compareTo': c => ((c.receptor as KObjeto).enumOrdem ?? 0) - ((c.args[0] as KObjeto).enumOrdem ?? 0),
  'erro.toString': c => c.ex.textoDaExcecao(c.receptor as KObjeto),
  'par.toString': c => c.ex.textoPadrao(c.receptor as KObjeto),
  'data.componente1': c => c.ex.componente(c.receptor ?? null, 1, c.ini),
  'data.componente2': c => c.ex.componente(c.receptor ?? null, 2, c.ini),
  'data.componente3': c => c.ex.componente(c.receptor ?? null, 3, c.ini),
  'data.componente4': c => c.ex.componente(c.receptor ?? null, 4, c.ini),
  'data.componente5': c => c.ex.componente(c.receptor ?? null, 5, c.ini),
  'data.copy': c => {
    const o = c.receptor as KObjeto;
    const n = new KObjeto(o.classe);
    for (const [k, v] of o.campos) n.campos.set(k, v);
    (o.classe.decl.primario ?? []).filter(p => p.prop).forEach((p, i) => { if (c.args[i] !== undefined) n.campos.set(p.nome, c.args[i]!); });
    return n;
  },
  'fun.invoke': c => c.ex.invocar(c.receptor ?? null, c.args.map(a => a ?? null)),

  /* io */
  'io.println': c => { c.ex.saida += c.ex.texto(c.args[0] ?? null) + '\n'; return UNIT_V; },
  'io.println0': c => { c.ex.saida += '\n'; return UNIT_V; },
  'io.print': c => { c.ex.saida += c.ex.texto(c.args[0] ?? null); return UNIT_V; },
  'io.readln': c => {
    const l = c.ex.entrada.shift();
    if (l === undefined) throw c.ex.excecao('kotlin.io.ReadAfterEOFException', 'EOF has already been reached', c.ini);
    return l;
  },
  'io.readlnOrNull': c => c.ex.entrada.shift() ?? null,

  /* kotlin */
  'kt.error': c => { throw c.ex.excecao('IllegalStateException', c.ex.texto(c.args[0] ?? null), c.ini); },
  'kt.TODO': c => { throw c.ex.excecao('NotImplementedError', c.args[0] !== undefined ? `An operation is not implemented: ${c.ex.texto(c.args[0])}` : 'An operation is not implemented.', c.ini); },
  'kt.require': c => { if (c.args[0] !== true) throw c.ex.excecao('IllegalArgumentException', 'Failed requirement.', c.ini); return UNIT_V; },
  'kt.requireMsg': c => { if (c.args[0] !== true) throw c.ex.excecao('IllegalArgumentException', c.ex.texto(c.ex.invocar(c.args[1] ?? null, [])), c.ini); return UNIT_V; },
  'kt.check': c => { if (c.args[0] !== true) throw c.ex.excecao('IllegalStateException', 'Check failed.', c.ini); return UNIT_V; },
  'kt.checkMsg': c => { if (c.args[0] !== true) throw c.ex.excecao('IllegalStateException', c.ex.texto(c.ex.invocar(c.args[1] ?? null, [])), c.ini); return UNIT_V; },
  'kt.requireNotNull': c => { if (c.args[0] === null) throw c.ex.excecao('IllegalArgumentException', 'Required value was null.', c.ini); return c.args[0]!; },
  'kt.lazy': c => {
    const o = new KObjeto(c.ex.classe('kotlin.Lazy'));
    o.interno = { feito: false, valor: null as Valor, f: c.args[0] };
    return o;
  },
  'lazy.value': c => {
    const i = (c.receptor as KObjeto).interno as { feito: boolean; valor: Valor; f: Valor };
    if (!i.feito) { i.valor = c.ex.invocar(i.f, []); i.feito = true; }
    return i.valor;
  },
  'kt.repeat': c => { const n = numero(c.args[0] ?? null); for (let i = 0; i < n; i++) c.ex.invocar(c.args[1] ?? null, [i]); return UNIT_V; },
  'kt.to': c => {
    const o = new KObjeto(c.ex.classe('kotlin.Pair'));
    o.campos.set('first', c.receptor ?? null);
    o.campos.set('second', c.args[0] ?? null);
    return o;
  },
  'kt.let': c => c.ex.invocar(c.args[0] ?? null, [c.receptor ?? null]),
  'kt.also': c => { c.ex.invocar(c.args[0] ?? null, [c.receptor ?? null]); return c.receptor ?? null; },
  'kt.apply': c => { c.ex.invocar(c.args[0] ?? null, [c.receptor ?? null]); return c.receptor ?? null; },
  'kt.run': c => c.ex.invocar(c.args[0] ?? null, [c.receptor ?? null]),
  'kt.runSolto': c => c.ex.invocar(c.args[0] ?? null, []),
  'kt.with': c => c.ex.invocar(c.args[1] ?? null, [c.args[0] ?? null]),
  'kt.takeIf': c => c.ex.invocar(c.args[0] ?? null, [c.receptor ?? null]) === true ? c.receptor ?? null : null,
  'kt.takeUnless': c => c.ex.invocar(c.args[0] ?? null, [c.receptor ?? null]) === true ? null : c.receptor ?? null,
  'kt.arrayOf': c => new KLista([...(c.args[0] as KLista).itens], true, 'array'),

  /* texto */
  'texto.tamanho': c => typeof c.receptor === 'string' ? c.receptor.length : (c.receptor as KObjeto).interno ? String((c.receptor as KObjeto).interno).length : 0,
  'texto.get': c => {
    const s = c.receptor as string;
    const i = numero(c.args[0] ?? null);
    if (i < 0 || i >= s.length) throw c.ex.excecao('java.lang.StringIndexOutOfBoundsException', `Index ${i} out of bounds for length ${s.length}`, c.ini);
    return new KChar(s[i]);
  },
  'texto.plus': c => (c.receptor as string) + c.ex.texto(c.args[0] ?? null),
  'texto.compareTo': c => c.ex.comparar(c.receptor ?? null, c.args[0] ?? null),
  'texto.uppercase': c => (c.receptor as string).toUpperCase(),
  'texto.lowercase': c => (c.receptor as string).toLowerCase(),
  'texto.trim': c => (c.receptor as string).trim(),
  'texto.isEmpty': c => (c.receptor as string).length === 0,
  'texto.isNotEmpty': c => (c.receptor as string).length > 0,
  'texto.isBlank': c => (c.receptor as string).trim().length === 0,
  'texto.isNotBlank': c => (c.receptor as string).trim().length > 0,
  'texto.isNullOrEmpty': c => c.receptor === null || (c.receptor as string).length === 0,
  'texto.isNullOrBlank': c => c.receptor === null || (c.receptor as string).trim().length === 0,
  'texto.orEmpty': c => (c.receptor as string | null) ?? '',
  'texto.contains': c => {
    const s = c.receptor as string;
    const o = c.ex.texto(c.args[0] ?? null);
    return c.args[1] === true ? s.toLowerCase().includes(o.toLowerCase()) : s.includes(o);
  },
  'texto.containsChar': c => {
    const s = c.receptor as string;
    const o = (c.args[0] as KChar).c;
    return c.args[1] === true ? s.toLowerCase().includes(o.toLowerCase()) : s.includes(o);
  },
  'texto.startsWith': c => c.args[1] === true ? (c.receptor as string).toLowerCase().startsWith((c.args[0] as string).toLowerCase()) : (c.receptor as string).startsWith(c.args[0] as string),
  'texto.endsWith': c => c.args[1] === true ? (c.receptor as string).toLowerCase().endsWith((c.args[0] as string).toLowerCase()) : (c.receptor as string).endsWith(c.args[0] as string),
  'texto.equals': c => {
    const a = c.receptor as string | null;
    const b = c.args[0] as string | null;
    if (a === null || b === null) return a === b;
    return c.args[1] === true ? a.toLowerCase() === b.toLowerCase() : a === b;
  },
  'texto.split': c => {
    const s = c.receptor as string;
    const ds = (c.args[0] as KLista).itens.map(x => x as string);
    if (!ds.length) return nova([s]);
    const re = new RegExp(ds.map(d => d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), c.args[1] === true ? 'i' : '');
    return nova(s.split(re));
  },
  'texto.lines': c => nova((c.receptor as string).split(/\r?\n/)),
  'texto.replace': c => {
    const s = c.receptor as string;
    const a = c.args[0] as string;
    const b = c.args[1] as string;
    if (c.args[2] === true) return s.replace(new RegExp(a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), () => b);
    return s.split(a).join(b);
  },
  'texto.substring': c => {
    const s = c.receptor as string;
    const i = numero(c.args[0] ?? null);
    if (i < 0 || i > s.length) throw c.ex.excecao('java.lang.StringIndexOutOfBoundsException', `begin ${i}, end ${s.length}, length ${s.length}`, c.ini);
    return s.substring(i);
  },
  'texto.substring2': c => {
    const s = c.receptor as string;
    const i = numero(c.args[0] ?? null);
    const f = numero(c.args[1] ?? null);
    if (i < 0 || f > s.length || i > f) throw c.ex.excecao('java.lang.StringIndexOutOfBoundsException', `begin ${i}, end ${f}, length ${s.length}`, c.ini);
    return s.substring(i, f);
  },
  'texto.take': c => (c.receptor as string).slice(0, numero(c.args[0] ?? null)),
  'texto.drop': c => (c.receptor as string).slice(numero(c.args[0] ?? null)),
  'texto.repeat': c => (c.receptor as string).repeat(Math.max(0, numero(c.args[0] ?? null))),
  'texto.reversed': c => [...(c.receptor as string)].reverse().join(''),
  'texto.padStart': c => (c.receptor as string).padStart(numero(c.args[0] ?? null), c.args[1] instanceof KChar ? c.args[1].c : ' '),
  'texto.padEnd': c => (c.receptor as string).padEnd(numero(c.args[0] ?? null), c.args[1] instanceof KChar ? c.args[1].c : ' '),
  'texto.indexOf': c => c.args[2] === true ? (c.receptor as string).toLowerCase().indexOf((c.args[0] as string).toLowerCase(), numero(c.args[1] ?? 0)) : (c.receptor as string).indexOf(c.args[0] as string, numero(c.args[1] ?? 0)),
  'texto.first': c => {
    const s = c.receptor as string;
    if (!s.length) throw c.ex.excecao('NoSuchElementException', 'Char sequence is empty.', c.ini);
    return new KChar(s[0]);
  },
  'texto.last': c => {
    const s = c.receptor as string;
    if (!s.length) throw c.ex.excecao('NoSuchElementException', 'Char sequence is empty.', c.ini);
    return new KChar(s[s.length - 1]);
  },
  'texto.toInt': c => {
    const s = c.receptor as string;
    if (!/^[+-]?\d+$/.test(s) || Math.abs(Number(s)) > 2147483648 || Number(s) > 2147483647) throw c.ex.excecao('NumberFormatException', `For input string: "${s}"`, c.ini);
    return Number(s);
  },
  'texto.toIntOrNull': c => {
    const s = c.receptor as string;
    if (!/^[+-]?\d+$/.test(s) || Number(s) > 2147483647 || Number(s) < -2147483648) return null;
    return Number(s);
  },
  'texto.toLong': c => {
    const s = c.receptor as string;
    if (!/^[+-]?\d+$/.test(s)) throw c.ex.excecao('NumberFormatException', `For input string: "${s}"`, c.ini);
    return BigInt(s);
  },
  'texto.toDouble': c => {
    const s = (c.receptor as string).trim();
    if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?[dDfF]?$/.test(s) && !/^[+-]?(NaN|Infinity)$/.test(s)) {
      throw c.ex.excecao('NumberFormatException', (c.receptor as string).length ? `For input string: "${c.receptor}"` : 'empty String', c.ini);
    }
    return new KDouble(Number(s.replace(/[dDfF]$/, '')));
  },
  'texto.toDoubleOrNull': c => {
    const s = c.receptor as string;
    if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(s)) return null;
    return new KDouble(Number(s));
  },
  'texto.toCharArray': c => nova([...(c.receptor as string)].map(x => new KChar(x))),
  'texto.format': c => formatar(c, c.receptor as string, (c.args[0] as KLista).itens),
  'texto.capitalizar': c => {
    const s = c.receptor as string;
    if (!s) return s;
    return c.ex.texto(c.ex.invocar(c.args[0] ?? null, [new KChar(s[0])])) + s.slice(1);
  },
  'texto.count': c => [...(c.receptor as string)].filter(x => c.ex.invocar(c.args[0] ?? null, [new KChar(x)]) === true).length,
  'texto.filter': c => [...(c.receptor as string)].filter(x => c.ex.invocar(c.args[0] ?? null, [new KChar(x)]) === true).join(''),
  'texto.all': c => [...(c.receptor as string)].every(x => c.ex.invocar(c.args[0] ?? null, [new KChar(x)]) === true),
  'texto.any': c => [...(c.receptor as string)].some(x => c.ex.invocar(c.args[0] ?? null, [new KChar(x)]) === true),
  'texto.forEach': c => { for (const x of c.receptor as string) c.ex.invocar(c.args[0] ?? null, [new KChar(x)]); return UNIT_V; },
  'texto.indices': c => new KIntervalo(0, (c.receptor as string).length - 1, 1),
  'texto.ultimoIndice': c => (c.receptor as string).length - 1,
  'texto.iterator': c => { const o = new KObjeto(c.ex.classe('kotlin.collections.Iterator')); o.interno = [...(c.receptor as string)].map(x => new KChar(x)); return o; },
  'texto.trimIndent': c => {
    const linhas = (c.receptor as string).split('\n');
    while (linhas.length && !linhas[0].trim()) linhas.shift();
    while (linhas.length && !linhas[linhas.length - 1].trim()) linhas.pop();
    const recuo = Math.min(...linhas.filter(l => l.trim()).map(l => l.length - l.trimStart().length));
    return linhas.map(l => l.slice(Number.isFinite(recuo) ? recuo : 0)).join('\n');
  },
  'sb.novo': c => {
    const o = new KObjeto(c.ex.classe('kotlin.text.StringBuilder'));
    o.interno = '';
    c.ex.invocar(c.args[0] ?? null, [o]);
    return String(o.interno);
  },
  'sb.append': c => { const o = c.receptor as KObjeto; o.interno = String(o.interno ?? '') + c.ex.texto(c.args[0] ?? null); return o; },
  'sb.toString': c => String((c.receptor as KObjeto).interno ?? ''),

  /* coleções */
  'lista.de': c => {
    const itens = c.args[0] ? [...(c.args[0] as KLista).itens] : [];
    return new KLista(itens, false, itens.length ? (itens.length === 1 ? 'lista' : 'vetor') : 'vazia');
  },
  'lista.deNaoNulos': c => nova((c.args[0] as KLista).itens.filter(x => x !== null)),
  'lista.mutavel': c => new KLista(c.args[0] ? [...(c.args[0] as KLista).itens] : [], true),
  'lista.gerada': c => { const n = numero(c.args[0] ?? null); const r: Valor[] = []; for (let i = 0; i < n; i++) r.push(c.ex.invocar(c.args[1] ?? null, [i])); return nova(r); },
  'lista.geradaMutavel': c => { const n = numero(c.args[0] ?? null); const r: Valor[] = []; for (let i = 0; i < n; i++) r.push(c.ex.invocar(c.args[1] ?? null, [i])); return new KLista(r, true); },
  'lista.tamanho': c => (c.receptor instanceof KMapa ? c.receptor.chaves.length : (c.receptor as KLista).itens.length),
  'lista.isEmpty': c => itensDe(c).length === 0,
  'lista.contains': c => itensDe(c).some(x => c.ex.igual(x, c.args[0] ?? null)),
  'lista.get': c => {
    const l = lista(c);
    const i = numero(c.args[0] ?? null);
    if (i < 0 || i >= l.itens.length) throw indiceFora(c, l, i);
    return l.itens[i];
  },
  'lista.set': c => {
    const l = lista(c);
    const i = numero(c.args[0] ?? null);
    if (i < 0 || i >= l.itens.length) throw indiceFora(c, l, i);
    const antes = l.itens[i];
    l.itens[i] = c.args[1] ?? null;
    return l.origem === 'array' ? UNIT_V : antes;
  },
  'lista.indexOf': c => itensDe(c).findIndex(x => c.ex.igual(x, c.args[0] ?? null)),
  'lista.subList': c => nova(lista(c).itens.slice(numero(c.args[0] ?? null), numero(c.args[1] ?? null))),
  'lista.add': c => {
    if (c.receptor instanceof KConjunto) {
      if (c.receptor.itens.some(x => c.ex.igual(x, c.args[0] ?? null))) return false;
      c.receptor.itens.push(c.args[0] ?? null);
      return true;
    }
    lista(c).itens.push(c.args[0] ?? null);
    return true;
  },
  'lista.addEm': c => {
    const l = lista(c);
    const i = numero(c.args[0] ?? null);
    if (i < 0 || i > l.itens.length) throw c.ex.excecao('IndexOutOfBoundsException', `Index: ${i}, Size: ${l.itens.length}`, c.ini);
    l.itens.splice(i, 0, c.args[1] ?? null);
    return UNIT_V;
  },
  'lista.remove': c => {
    const l = c.receptor as KLista | KConjunto;
    const i = l.itens.findIndex(x => c.ex.igual(x, c.args[0] ?? null));
    if (i < 0) return false;
    l.itens.splice(i, 1);
    return true;
  },
  'lista.removeAt': c => {
    const l = lista(c);
    const i = numero(c.args[0] ?? null);
    if (i < 0 || i >= l.itens.length) throw indiceFora(c, l, i);
    return l.itens.splice(i, 1)[0];
  },
  'lista.addAll': c => {
    const novos = c.ex.itens(c.args[0] ?? null);
    if (c.receptor instanceof KConjunto) { for (const x of novos) if (!c.receptor.itens.some(y => c.ex.igual(x, y))) c.receptor.itens.push(x); return true; }
    lista(c).itens.push(...novos);
    return novos.length > 0;
  },
  'lista.clear': c => { (c.receptor as KLista).itens.length = 0; return UNIT_V; },
  'conjunto.de': c => new KConjunto(semRepetir(c, c.args[0] ? (c.args[0] as KLista).itens : []), false),
  'conjunto.mutavel': c => new KConjunto(semRepetir(c, c.args[0] ? (c.args[0] as KLista).itens : []), true),
  'iter.iterator': c => { const o = new KObjeto(c.ex.classe('kotlin.collections.Iterator')); o.interno = [...itensDe(c)]; return o; },
  'iter.next': c => {
    const fila = (c.receptor as KObjeto).interno as Valor[];
    if (!fila.length) throw c.ex.excecao('NoSuchElementException', null, c.ini);
    return fila.shift()!;
  },
  'iter.hasNext': c => ((c.receptor as KObjeto).interno as Valor[]).length > 0,

  'col.indices': c => new KIntervalo(0, itensDe(c).length - 1, 1),
  'col.lastIndex': c => itensDe(c).length - 1,
  'col.isNotEmpty': c => itensDe(c).length > 0,
  'col.isNullOrEmpty': c => c.receptor === null || itensDe(c).length === 0,
  'col.orEmpty': c => c.receptor ?? nova([]),
  'col.getOrNull': c => { const i = numero(c.args[0] ?? null); return itensDe(c)[i] ?? null; },
  'col.getOrElse': c => { const i = numero(c.args[0] ?? null); const it = itensDe(c); return i >= 0 && i < it.length ? it[i] : c.ex.invocar(c.args[1] ?? null, [i]); },
  'col.first': c => { const it = itensDe(c); if (!it.length) throw c.ex.excecao('NoSuchElementException', 'List is empty.', c.ini); return it[0]; },
  'col.last': c => { const it = itensDe(c); if (!it.length) throw c.ex.excecao('NoSuchElementException', 'List is empty.', c.ini); return it[it.length - 1]; },
  'col.firstOrNull': c => itensDe(c)[0] ?? null,
  'col.lastOrNull': c => { const it = itensDe(c); return it[it.length - 1] ?? null; },
  'col.firstPred': c => {
    const x = itensDe(c).find(v => c.ex.invocar(c.args[0] ?? null, [v]) === true);
    if (x === undefined) throw c.ex.excecao('NoSuchElementException', 'Collection contains no element matching the predicate.', c.ini);
    return x;
  },
  'col.lastPred': c => {
    const x = [...itensDe(c)].reverse().find(v => c.ex.invocar(c.args[0] ?? null, [v]) === true);
    if (x === undefined) throw c.ex.excecao('NoSuchElementException', 'List contains no element matching the predicate.', c.ini);
    return x;
  },
  'col.firstOrNullPred': c => itensDe(c).find(v => c.ex.invocar(c.args[0] ?? null, [v]) === true) ?? null,
  'col.forEach': c => { for (const v of [...itensDe(c)]) c.ex.invocar(c.args[0] ?? null, [v]); return UNIT_V; },
  'col.forEachIndexed': c => { [...itensDe(c)].forEach((v, i) => c.ex.invocar(c.args[0] ?? null, [i, v])); return UNIT_V; },
  'col.map': c => nova(itensDe(c).map(f1(c))),
  'col.mapIndexed': c => nova(itensDe(c).map((v, i) => c.ex.invocar(c.args[0] ?? null, [i, v]))),
  'col.mapNotNull': c => nova(itensDe(c).map(f1(c)).filter(v => v !== null)),
  'col.flatMap': c => nova(itensDe(c).flatMap(v => c.ex.itens(c.ex.invocar(c.args[0] ?? null, [v])))),
  'col.filter': c => nova(itensDe(c).filter(v => f1(c)(v) === true)),
  'col.filterNot': c => nova(itensDe(c).filter(v => f1(c)(v) !== true)),
  'col.filterIndexed': c => nova(itensDe(c).filter((v, i) => c.ex.invocar(c.args[0] ?? null, [i, v]) === true)),
  'col.filterNotNull': c => nova(itensDe(c).filter(v => v !== null)),
  'col.any0': c => itensDe(c).length > 0,
  'col.any': c => itensDe(c).some(v => f1(c)(v) === true),
  'col.all': c => itensDe(c).every(v => f1(c)(v) === true),
  'col.none0': c => itensDe(c).length === 0,
  'col.none': c => !itensDe(c).some(v => f1(c)(v) === true),
  'col.count0': c => itensDe(c).length,
  'col.count': c => itensDe(c).filter(v => f1(c)(v) === true).length,
  'col.somaInt': c => itensDe(c).reduce<number>((a, v) => (a + numero(v)) | 0, 0),
  'col.somaDouble': c => new KDouble(itensDe(c).reduce<number>((a, v) => a + numero(v), 0)),
  'col.somaDeInt': c => itensDe(c).reduce<number>((a, v) => (a + numero(f1(c)(v))) | 0, 0),
  'col.somaDeDouble': c => new KDouble(itensDe(c).reduce<number>((a, v) => a + numero(f1(c)(v)), 0)),
  'col.media': c => { const it = itensDe(c); return new KDouble(it.length ? it.reduce<number>((a, v) => a + numero(v), 0) / it.length : NaN); },
  'col.max': c => { const it = itensDe(c); if (!it.length) throw c.ex.excecao('NoSuchElementException', null, c.ini); return it.reduce((a, v) => c.ex.comparar(v, a) > 0 ? v : a); },
  'col.min': c => { const it = itensDe(c); if (!it.length) throw c.ex.excecao('NoSuchElementException', null, c.ini); return it.reduce((a, v) => c.ex.comparar(v, a) < 0 ? v : a); },
  'col.maxOrNull': c => { const it = itensDe(c); return it.length ? it.reduce((a, v) => c.ex.comparar(v, a) > 0 ? v : a) : null; },
  'col.minOrNull': c => { const it = itensDe(c); return it.length ? it.reduce((a, v) => c.ex.comparar(v, a) < 0 ? v : a) : null; },
  'col.maxBy': c => { const it = itensDe(c); if (!it.length) throw c.ex.excecao('NoSuchElementException', null, c.ini); const ks = it.map(f1(c)); let m = 0; ks.forEach((k, i) => { if (c.ex.comparar(k, ks[m]) > 0) m = i; }); return it[m]; },
  'col.minBy': c => { const it = itensDe(c); if (!it.length) throw c.ex.excecao('NoSuchElementException', null, c.ini); const ks = it.map(f1(c)); let m = 0; ks.forEach((k, i) => { if (c.ex.comparar(k, ks[m]) < 0) m = i; }); return it[m]; },
  'col.maxByOrNull': c => { const it = itensDe(c); if (!it.length) return null; const ks = it.map(f1(c)); let m = 0; ks.forEach((k, i) => { if (c.ex.comparar(k, ks[m]) > 0) m = i; }); return it[m]; },
  'col.minByOrNull': c => { const it = itensDe(c); if (!it.length) return null; const ks = it.map(f1(c)); let m = 0; ks.forEach((k, i) => { if (c.ex.comparar(k, ks[m]) < 0) m = i; }); return it[m]; },
  'col.sorted': c => nova(ordenarPor(c, itensDe(c), v => v, false)),
  'col.sortedDescending': c => nova(ordenarPor(c, itensDe(c), v => v, true)),
  'col.sortedBy': c => nova(ordenarPor(c, itensDe(c), f1(c), false)),
  'col.sortedByDescending': c => nova(ordenarPor(c, itensDe(c), f1(c), true)),
  'col.reversed': c => nova([...itensDe(c)].reverse()),
  'col.distinct': c => nova(semRepetir(c, itensDe(c))),
  'col.take': c => nova(itensDe(c).slice(0, numero(c.args[0] ?? null))),
  'col.drop': c => nova(itensDe(c).slice(numero(c.args[0] ?? null))),
  'col.chunked': c => { const it = itensDe(c); const n = numero(c.args[0] ?? null); const r: Valor[] = []; for (let i = 0; i < it.length; i += n) r.push(nova(it.slice(i, i + n))); return nova(r); },
  'col.toList': c => nova([...itensDe(c)]),
  'col.toMutableList': c => new KLista([...itensDe(c)], true),
  'col.toSet': c => new KConjunto(semRepetir(c, itensDe(c)), false),
  'col.toMutableSet': c => new KConjunto(semRepetir(c, itensDe(c)), true),
  'col.withIndex': c => nova(itensDe(c).map((v, i) => {
    const o = new KObjeto(c.ex.classe('kotlin.collections.IndexedValue'));
    o.campos.set('index', i);
    o.campos.set('value', v);
    return o;
  })),
  'col.zip': c => {
    const a = itensDe(c);
    const b = c.ex.itens(c.args[0] ?? null);
    return nova(a.slice(0, Math.min(a.length, b.length)).map((x, i) => {
      const o = new KObjeto(c.ex.classe('kotlin.Pair'));
      o.campos.set('first', x);
      o.campos.set('second', b[i]);
      return o;
    }));
  },
  'col.groupBy': c => {
    const m = new KMapa(false);
    for (const v of itensDe(c)) {
      const k = f1(c)(v);
      const l = m.pegar(k) as KLista | undefined;
      if (l) l.itens.push(v); else m.por(k, new KLista([v], false));
    }
    return m;
  },
  'col.associateBy': c => { const m = new KMapa(false); for (const v of itensDe(c)) m.por(f1(c)(v), v); return m; },
  'col.associateWith': c => { const m = new KMapa(false); for (const v of itensDe(c)) m.por(v, f1(c)(v)); return m; },
  'col.associate': c => {
    const m = new KMapa(false);
    for (const v of itensDe(c)) { const p = f1(c)(v) as KObjeto; m.por(p.campos.get('first') ?? null, p.campos.get('second') ?? null); }
    return m;
  },
  'col.partition': c => {
    const sim: Valor[] = [];
    const nao: Valor[] = [];
    for (const v of itensDe(c)) (f1(c)(v) === true ? sim : nao).push(v);
    const o = new KObjeto(c.ex.classe('kotlin.Pair'));
    o.campos.set('first', nova(sim));
    o.campos.set('second', nova(nao));
    return o;
  },
  'col.joinToString': c => {
    const sep = c.args[0] === undefined ? ', ' : c.ex.texto(c.args[0]);
    const pre = c.args[1] === undefined ? '' : c.ex.texto(c.args[1]);
    const pos = c.args[2] === undefined ? '' : c.ex.texto(c.args[2]);
    const t = c.args[3];
    return pre + itensDe(c).map(v => c.ex.texto(t ? c.ex.invocar(t, [v]) : v)).join(sep) + pos;
  },
  'col.plus': c => nova([...itensDe(c), c.args[0] ?? null]),
  'col.plusAll': c => nova([...itensDe(c), ...c.ex.itens(c.args[0] ?? null)]),
  'col.minus': c => { const it = [...itensDe(c)]; const k = it.findIndex(x => c.ex.igual(x, c.args[0] ?? null)); if (k >= 0) it.splice(k, 1); return nova(it); },
  'col.contains': c => itensDe(c).some(x => c.ex.igual(x, c.args[0] ?? null)),
  'col.indexOfFirst': c => itensDe(c).findIndex(v => f1(c)(v) === true),
  'col.removeAll': c => { const l = lista(c); const antes = l.itens.length; l.itens = l.itens.filter(v => f1(c)(v) !== true); return l.itens.length !== antes; },
  'col.removeLast': c => { const l = lista(c); if (!l.itens.length) throw c.ex.excecao('NoSuchElementException', 'List is empty.', c.ini); return l.itens.pop()!; },
  'col.sort': c => { const l = lista(c); l.itens = ordenarPor(c, l.itens, v => v, false); return UNIT_V; },
  'col.sortBy': c => { const l = lista(c); l.itens = ordenarPor(c, l.itens, f1(c), false); return UNIT_V; },
  'col.toMap': c => { const m = new KMapa(false); for (const p of itensDe(c)) m.por((p as KObjeto).campos.get('first') ?? null, (p as KObjeto).campos.get('second') ?? null); return m; },

  'mapa.de': c => {
    const m = new KMapa(false);
    for (const p of c.args[0] ? (c.args[0] as KLista).itens : []) m.por((p as KObjeto).campos.get('first') ?? null, (p as KObjeto).campos.get('second') ?? null);
    return m;
  },
  'mapa.mutavel': c => {
    const m = new KMapa(true);
    for (const p of c.args[0] ? (c.args[0] as KLista).itens : []) m.por((p as KObjeto).campos.get('first') ?? null, (p as KObjeto).campos.get('second') ?? null);
    return m;
  },
  'mapa.tamanho': c => (c.receptor as KMapa).chaves.length,
  'mapa.keys': c => new KConjunto([...(c.receptor as KMapa).chaves], false),
  'mapa.values': c => nova([...(c.receptor as KMapa).valores]),
  'mapa.entries': c => new KConjunto(c.ex.itens(c.receptor ?? null), false),
  'mapa.get': c => (c.receptor as KMapa).pegar(c.args[0] ?? null) ?? null,
  'mapa.containsKey': c => (c.receptor as KMapa).achar(c.args[0] ?? null) >= 0,
  'mapa.containsValue': c => (c.receptor as KMapa).valores.some(v => c.ex.igual(v, c.args[0] ?? null)),
  'mapa.isEmpty': c => (c.receptor as KMapa).chaves.length === 0,
  'mapa.isNotEmpty': c => (c.receptor as KMapa).chaves.length > 0,
  'mapa.getOrDefault': c => (c.receptor as KMapa).pegar(c.args[0] ?? null) ?? c.args[1] ?? null,
  'mapa.put': c => (c.receptor as KMapa).por(c.args[0] ?? null, c.args[1] ?? null),
  'mapa.set': c => { (c.receptor as KMapa).por(c.args[0] ?? null, c.args[1] ?? null); return UNIT_V; },
  'mapa.remove': c => (c.receptor as KMapa).tirar(c.args[0] ?? null),
  'mapa.clear': c => { const m = c.receptor as KMapa; m.chaves.length = 0; m.valores.length = 0; for (const k of [...m.chaves]) m.tirar(k); return UNIT_V; },
  'mapa.forEach': c => { for (const e of c.ex.itens(c.receptor ?? null)) c.ex.invocar(c.args[0] ?? null, [e]); return UNIT_V; },
  'mapa.map': c => nova(c.ex.itens(c.receptor ?? null).map(e => c.ex.invocar(c.args[0] ?? null, [e]))),
  'mapa.filter': c => {
    const m = new KMapa(false);
    for (const e of c.ex.itens(c.receptor ?? null) as KEntrada[]) if (c.ex.invocar(c.args[0] ?? null, [e]) === true) m.por(e.chave, e.valor);
    return m;
  },
  'mapa.getValue': c => {
    const v = (c.receptor as KMapa).pegar(c.args[0] ?? null);
    if (v === undefined) throw c.ex.excecao('NoSuchElementException', `Key ${c.ex.texto(c.args[0] ?? null)} is missing in the map.`, c.ini);
    return v;
  },
  'mapa.getOrElse': c => (c.receptor as KMapa).pegar(c.args[0] ?? null) ?? c.ex.invocar(c.args[1] ?? null, []),
  'mapa.getOrPut': c => {
    const m = c.receptor as KMapa;
    const v = m.pegar(c.args[0] ?? null);
    if (v !== undefined) return v;
    const n = c.ex.invocar(c.args[1] ?? null, []);
    m.por(c.args[0] ?? null, n);
    return n;
  },
  'mapa.toList': c => nova((c.ex.itens(c.receptor ?? null) as KEntrada[]).map(e => {
    const o = new KObjeto(c.ex.classe('kotlin.Pair'));
    o.campos.set('first', e.chave);
    o.campos.set('second', e.valor);
    return o;
  })),
  'mapa.contains': c => (c.receptor as KMapa).achar(c.args[0] ?? null) >= 0,
  'entrada.key': c => (c.receptor as KEntrada).chave,
  'entrada.value': c => (c.receptor as KEntrada).valor,
  'entrada.componente1': c => (c.receptor as KEntrada).chave,
  'entrada.componente2': c => (c.receptor as KEntrada).valor,

  /* intervalos */
  'intervalo.first': c => intervaloDe(c.receptor ?? null).primeiro,
  'intervalo.last': c => {
    const r = intervaloDe(c.receptor ?? null);
    if (r.passo === 1 || r.passo === -1) return r.ultimo;
    const n = Math.floor((r.ultimo - r.primeiro) / r.passo);
    return r.primeiro + n * r.passo;
  },
  'intervalo.passo': c => intervaloDe(c.receptor ?? null).passo,
  'intervalo.contains': c => {
    const r = intervaloDe(c.receptor ?? null);
    const n = numero(c.args[0] ?? null);
    return r.passo > 0 ? n >= r.primeiro && n <= r.ultimo : n <= r.primeiro && n >= r.ultimo;
  },
  'intervalo.ate': c => new KIntervalo(numero(c.receptor ?? null), numero(c.args[0] ?? null), 1),
  'intervalo.ateExclusivo': c => new KIntervalo(numero(c.receptor ?? null), numero(c.args[0] ?? null) - 1, 1),
  'intervalo.charAte': c => new KIntervalo(numero(c.receptor ?? null), numero(c.args[0] ?? null), 1, true),
  'intervalo.until': c => new KIntervalo(numero(c.receptor ?? null), numero(c.args[0] ?? null) - 1, 1),
  'intervalo.downTo': c => new KIntervalo(numero(c.receptor ?? null), numero(c.args[0] ?? null), -1),
  'intervalo.step': c => {
    const r = intervaloDe(c.receptor ?? null);
    const p = numero(c.args[0] ?? null);
    if (p <= 0) throw c.ex.excecao('IllegalArgumentException', `Step must be positive, was: ${p}.`, c.ini);
    return new KIntervalo(r.primeiro, r.ultimo, r.passo > 0 ? p : -p, r.char);
  },
  'intervalo.reversed': c => { const r = intervaloDe(c.receptor ?? null); return new KIntervalo(r.ultimo, r.primeiro, -r.passo, r.char); },
  'num.coerceIn': c => {
    const v = c.receptor ?? null;
    const lo = c.args[0] ?? null;
    const hi = c.args[1] ?? null;
    if (c.ex.comparar(lo, hi) > 0) throw c.ex.excecao('IllegalArgumentException', `Cannot coerce value to an empty range: maximum ${c.ex.texto(hi)} is less than minimum ${c.ex.texto(lo)}.`, c.ini);
    return c.ex.comparar(v, lo) < 0 ? lo : c.ex.comparar(v, hi) > 0 ? hi : v;
  },
  'num.coerceAtLeast': c => c.ex.comparar(c.receptor ?? null, c.args[0] ?? null) < 0 ? c.args[0] ?? null : c.receptor ?? null,
  'num.coerceAtMost': c => c.ex.comparar(c.receptor ?? null, c.args[0] ?? null) > 0 ? c.args[0] ?? null : c.receptor ?? null,

  /* comparações */
  'cmp.maxOf': c => c.ex.comparar(c.args[0] ?? null, c.args[1] ?? null) >= 0 ? c.args[0] ?? null : c.args[1] ?? null,
  'cmp.minOf': c => c.ex.comparar(c.args[0] ?? null, c.args[1] ?? null) <= 0 ? c.args[0] ?? null : c.args[1] ?? null,
  'cmp.maxOf3': c => [c.args[1], c.args[2]].reduce<Valor>((a, v) => c.ex.comparar(v ?? null, a) > 0 ? v ?? null : a, c.args[0] ?? null),
  'cmp.minOf3': c => [c.args[1], c.args[2]].reduce<Valor>((a, v) => c.ex.comparar(v ?? null, a) < 0 ? v ?? null : a, c.args[0] ?? null),

  /* matemática */
  'mat.PI': () => new KDouble(Math.PI),
  'mat.E': () => new KDouble(Math.E),
  'mat.sqrt': c => new KDouble(Math.sqrt(numero(c.args[0] ?? null))),
  'mat.abs': c => comoMesmoTipo(c.args[0] ?? null, Math.abs(numero(c.args[0] ?? null))),
  /* `round` do Kotlin arredonda o meio para o par, como o `Math.rint` do Java. */
  'mat.round': c => { const x = numero(c.args[0] ?? null); const r = Math.round(x); return new KDouble(Math.abs(x % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r); },
  'mat.floor': c => new KDouble(Math.floor(numero(c.args[0] ?? null))),
  'mat.ceil': c => new KDouble(Math.ceil(numero(c.args[0] ?? null))),
  'mat.max': c => comoMesmoTipo(c.args[0] ?? null, Math.max(numero(c.args[0] ?? null), numero(c.args[1] ?? null))),
  'mat.min': c => comoMesmoTipo(c.args[0] ?? null, Math.min(numero(c.args[0] ?? null), numero(c.args[1] ?? null))),
  'mat.pow': c => new KDouble(Math.pow(numero(c.receptor ?? null), numero(c.args[0] ?? null))),
  'mat.powInt': c => new KDouble(Math.pow(numero(c.receptor ?? null), numero(c.args[0] ?? null))),
  /* `roundToInt` arredonda o meio para cima, como o `Math.round` do Java. */
  'mat.roundToInt': c => {
    const x = numero(c.receptor ?? null);
    if (Number.isNaN(x)) throw c.ex.excecao('IllegalArgumentException', 'Cannot round NaN value.', c.ini);
    return Math.max(-2147483648, Math.min(2147483647, Math.floor(x + 0.5)));
  },
  'mat.absoluteValue': c => comoMesmoTipo(c.receptor ?? null, Math.abs(numero(c.receptor ?? null))),
};

export type { DeclDePropriedade, DeclDeClasse };
