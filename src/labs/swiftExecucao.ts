import type { ArquivoSwift, DeclDeFuncao, DeclDeVar, Expr, Instr, Padrao, Condicao, FechoFinal, Arg } from './swiftSintaxe';
import type { Analise, FuncInfo, InfoDeTipo, PropInfo } from './swiftAnalisador';
import { type Tipo, semOpcional } from './swiftTipos';
import { respostaDaBrasilApi } from './brasilApiGuardada';

/**
 * O executor do Swift da plataforma: anda pela árvore e roda.
 *
 * Três coisas do Swift que um executor de Kotlin não tinha de fazer:
 *
 * - **A estrutura é valor.** `var b = a` copia; mudar `b.nome` não muda
 *   `a`. É o requisito 5 inteiro. Aqui o valor é copiado quando é guardado
 *   (numa variável, num campo, num argumento, numa lista) e mudado no lugar
 *   onde está guardado — então `lista[0].nome = "Ana"` muda a lista, e só
 *   ela. A lista e o dicionário também são valor, como no Swift.
 * - **O opcional some quando tem valor.** `String?` com "Ana" é guardado
 *   como "Ana", e o `nil` é um valor à parte. Quem precisa saber se era
 *   opcional — o `print`, que escreve `Optional("Ana")` — pergunta ao
 *   analisador pelo tipo da expressão.
 * - **O `?.` corta a cadeia inteira.** `membro?.apelido?.count` para no
 *   primeiro `nil`, e a cadeia devolve `nil`.
 *
 * O que só o host sabe — as telas do SwiftUI — entra por `nativos`, pela
 * assinatura no formato do `swiftc`: `Text.init(_:)`, `View.padding(_:)`.
 */

export const NIL = Symbol('nil');

export interface Lista { k: 'lista'; itens: Valor[]; /** O que um corpo de tela juntou: as telas, na ordem. */ tela?: boolean }
export interface Dic { k: 'dic'; mapa: Map<string, [Valor, Valor]> }
export interface Conjunto { k: 'conjunto'; mapa: Map<string, Valor> }
export interface Obj { k: 'obj'; tipo: InfoDeTipo; campos: Map<string, Valor>; id: number; dados?: Record<string, unknown> }
export interface Caso { k: 'caso'; tipo: InfoDeTipo; nome: string; assoc: Valor[] }
export interface Tupla { k: 'tupla'; itens: Valor[]; rotulos: (string | null)[] }
export interface Fn { k: 'fn'; nome: string; chamar: (args: Valor[]) => Valor }
export interface Intervalo { k: 'intervalo'; ini: Valor; fim: Valor; fechado: boolean }
export interface Meta { k: 'meta'; tipo: InfoDeTipo }
/** O `@State`: o valor mora fora da estrutura, e o host o guarda entre um desenho e outro. */
export interface Estado { k: 'estado'; v: Valor; dono?: unknown }
/** O `Binding`: ler e escrever num lugar que não é seu. */
export interface Ligacao { k: 'ligacao'; ler: () => Valor; escrever: (v: Valor) => void }

export type Valor =
  | bigint | number | string | boolean | typeof NIL
  | Lista | Dic | Conjunto | Obj | Caso | Tupla | Fn | Intervalo | Meta | Estado | Ligacao;

export type Nativo = (self: Valor | undefined, args: Valor[], ex: Executor) => Valor;

export class Falha extends Error {
  /** O erro fatal do Swift: `main.swift:5: Fatal error: ...`. `arquivo` nulo quando a linha é da biblioteca. */
  constructor(public mensagem: string, public arquivo: string | null, public ini: number) { super(mensagem); }
}
export class SemFim extends Error {}

/** Um erro do Swift atravessando o programa até o \`catch\` que o pega. */
export class Lancado extends Error {
  constructor(public valor: Valor, public arquivo: string | null, public ini: number) { super('erro do Swift'); }
}

/**
 * O que uma função \`async\` devolve enquanto não termina. O \`await\` de
 * quem a chamou espera por ele; o host e o laço de eventos o completam.
 */
export class Futuro {
  estado: 'pendente' | 'ok' | 'erro' = 'pendente';
  valor: Valor = NIL;
  erro: Lancado | null = null;
  ouvintes: (() => void)[] = [];
}

/** O \`await\` que terminou em erro: o erro é lançado quando a expressão em volta for avaliada, para \`try?\` e \`try!\` o verem. */
class ErroEsperado { constructor(public lancado: Lancado) {} }
class Curto { }
const CURTO = new Curto();

type Sinal = undefined | { k: 'ret'; v: Valor } | 'pare' | 'cont';

class Caixa {
  constructor(public v: Valor, public ler?: () => Valor, public escrever?: (v: Valor) => void) {}
  get(): Valor { return this.ler ? this.ler() : this.v; }
  set(v: Valor) { if (this.escrever) this.escrever(v); else this.v = v; }
}

class Ambiente {
  vars = new Map<string, Caixa>();
  constructor(public pai?: Ambiente) {}
  achar(nome: string): Caixa | undefined { return this.vars.get(nome) ?? this.pai?.achar(nome); }
}

interface Quadro {
  self?: Valor;
  tipo?: InfoDeTipo;
  arquivo: string;
}

interface Lugar { get(): Valor; set(v: Valor): void }

let proximoId = 1;

/** A cópia que a atribuição faz: valor copia, referência não. */
export function copiar(v: Valor): Valor {
  if (typeof v !== 'object' || v === null) return v;
  switch (v.k) {
    case 'lista': return { k: 'lista', itens: v.itens.map(copiar) };
    case 'dic': return { k: 'dic', mapa: new Map([...v.mapa].map(([c, [a, b]]) => [c, [a, copiar(b)]])) };
    case 'conjunto': return { k: 'conjunto', mapa: new Map(v.mapa) };
    case 'obj':
      if (v.tipo.tipo !== 'struct') return v;
      return { k: 'obj', tipo: v.tipo, campos: new Map([...v.campos].map(([c, x]) => [c, x !== null && typeof x === 'object' && (x.k === 'estado' || x.k === 'ligacao') ? x : copiar(x)])), id: proximoId++, dados: v.dados };
    case 'caso': return v.assoc.length ? { ...v, assoc: v.assoc.map(copiar) } : v;
    case 'tupla': return { ...v, itens: v.itens.map(copiar) };
    default: return v;
  }
}

/** A chave de dicionário e de conjunto: o mesmo valor dá a mesma chave. */
export function chave(v: Valor): string {
  if (typeof v === 'bigint') return `i${v}`;
  if (typeof v === 'number') return Number.isInteger(v) ? `i${v}` : `d${v}`;
  if (typeof v === 'string') return `s${v}`;
  if (typeof v === 'boolean') return `b${v}`;
  if (v === NIL) return 'n';
  switch (v.k) {
    case 'caso': return `c${v.tipo.nome}.${v.nome}(${v.assoc.map(chave).join(',')})`;
    case 'obj': return v.tipo.tipo === 'class' ? `o${v.id}` : `o${v.tipo.nome}{${[...v.campos].map(([k, x]) => `${k}:${chave(x)}`).join(',')}}`;
    case 'tupla': return `t(${v.itens.map(chave).join(',')})`;
    case 'lista': return `l[${v.itens.map(chave).join(',')}]`;
    default: return `?${proximoId++}`;
  }
}

export function iguaisV(a: Valor, b: Valor): boolean {
  if (typeof a === 'bigint' && typeof b === 'number') return Number(a) === b;
  if (typeof b === 'bigint' && typeof a === 'number') return Number(b) === a;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return a === b;
  if (a.k !== b.k) return false;
  switch (a.k) {
    case 'lista': { const o = b as Lista; return a.itens.length === o.itens.length && a.itens.every((x, i) => iguaisV(x, o.itens[i])); }
    case 'caso': { const o = b as Caso; return a.tipo === o.tipo && a.nome === o.nome && a.assoc.every((x, i) => iguaisV(x, o.assoc[i])); }
    case 'obj': {
      const o = b as Obj;
      if (a.tipo.tipo === 'class') return a === o;
      return a.tipo === o.tipo && [...a.campos].every(([k, x]) => iguaisV(x, o.campos.get(k)!));
    }
    case 'tupla': { const o = b as Tupla; return a.itens.every((x, i) => iguaisV(x, o.itens[i])); }
    case 'dic': { const o = b as Dic; return a.mapa.size === o.mapa.size && [...a.mapa].every(([k, [, v]]) => o.mapa.has(k) && iguaisV(v, o.mapa.get(k)![1])); }
    default: return a === b;
  }
}

/** O `Double` como o Swift o escreve: `3.0`, `0.1`, `1e+16`, `1e-05`. */
export function textoDoDouble(n: number): string {
  if (Number.isNaN(n)) return 'nan';
  if (!Number.isFinite(n)) return n > 0 ? 'inf' : '-inf';
  if (n === 0) return Object.is(n, -0) ? '-0.0' : '0.0';
  const abs = Math.abs(n);
  if (abs >= 1e16 || abs < 1e-4) {
    const [m, e] = n.toExponential().split('e');
    const exp = Number(e);
    const sinal = exp < 0 ? '-' : '+';
    const digitos = String(Math.abs(exp)).padStart(2, '0');
    return `${m}e${sinal}${digitos}`;
  }
  const s = String(n);
  return s.includes('.') ? s : `${s}.0`;
}

const MAX_INT = 2n ** 63n - 1n;
const MIN_INT = -(2n ** 63n);

export class Executor {
  saida = '';
  passos = 0;
  globais = new Ambiente();
  private entrada: string[];
  private limite: number;
  nativos: Record<string, Nativo>;
  /** Os tipos estáticos dos itens do `print` da vez: é por eles que o opcional sai `Optional(...)`. */
  tiposDoPrint?: (Tipo | undefined)[];
  /** O host fica sabendo de toda escrita num `@State` e num objeto `@Observable`. */
  aoMudar?: (o: Estado | Obj) => void;

  /** O nome do módulo: `clube` no console, o nome do produto no aplicativo. */
  modulo: string;

  /** A rede que o host deixa: sem ela, a BrasilAPI guardada responde. */
  semRede = false;
  /** Quanto a resposta da rede leva, no relógio de mentira. */
  demoraDaRede = 900;
  /** O \`UserDefaults\`: o host o guarda entre uma abertura e outra do app. */
  disco = new Map<string, Valor>();
  /** O \`@Environment\` que o host responde: a classe de tamanho da tela de agora. */
  ambiente?: (chave: string) => Valor;
  /** A chamada que está rodando: o \`decode\` lê dela o tipo estático do que decodificar. */
  chamadaAtual?: Expr;

  constructor(public analise: Analise, public arquivos: ArquivoSwift[], opcoes: { entrada?: string[]; nativos?: Record<string, Nativo>; passos?: number; modulo?: string } = {}) {
    this.modulo = opcoes.modulo ?? MODULO;
    this.entrada = [...(opcoes.entrada ?? [])];
    this.limite = opcoes.passos ?? 2_000_000;
    this.nativos = { ...NATIVOS_DA_BIBLIOTECA, ...(opcoes.nativos ?? {}) };
  }

  /* ── o programa ── */

  /** As variáveis globais de todos os arquivos, e o topo do arquivo principal, em ordem. */
  rodarPrograma(principal: string) {
    for (const arq of this.arquivos) {
      if (arq.arquivo === principal) continue;
      for (const v of arq.vars) this.declararGlobal(v, arq);
    }
    const arq = this.arquivos.find(a => a.arquivo === principal);
    if (!arq) return;
    const q: Quadro = { arquivo: arq.arquivo };
    if (arq.topo.some(i => this.temEspera(i))) {
      /* Com \`await\` no topo, o \`main.swift\` inteiro é uma tarefa, e o programa termina quando ela termina. */
      for (const i of arq.topo) if (i.k === 'decl' && !this.temEspera(i)) this.declararGlobal(i.decl, arq);
      const topo = arq.topo.filter(i => !(i.k === 'decl' && !this.temEspera(i)));
      const f = this.iniciar(this.corpoAssincrono(topo, this.globais, q));
      this.rodarLaco();
      if (f.estado === 'erro') throw f.erro!;
      return;
    }
    for (const i of arq.topo) {
      if (i.k === 'decl') { this.declararGlobal(i.decl, arq); continue; }
      const s = this.instr(i, this.globais, q);
      if (s && typeof s === 'object') break;
    }
    this.rodarLaco();
  }

  prepararGlobais() {
    for (const arq of this.arquivos) for (const v of arq.vars) this.declararGlobal(v, arq);
  }

  private declararGlobal(v: DeclDeVar, arq: ArquivoSwift) {
    if (!v.nomes && this.globais.vars.has(v.nome)) return;
    const q: Quadro = { arquivo: arq.arquivo };
    if (v.leitura) {
      const leitura = v.leitura;
      this.globais.vars.set(v.nome, new Caixa(NIL, () => this.corpoComRetorno(leitura, new Ambiente(this.globais), q)));
      return;
    }
    const valor = v.valor ? copiar(this.expr(v.valor, this.globais, q)) : NIL;
    if (v.nomes) { this.ligarDecl(v, valor, this.globais); return; }
    this.globais.vars.set(v.nome, new Caixa(valor));
  }

  /** A declaração liga o nome ao valor, ou cada nome a um item da tupla. */
  private ligarDecl(d: DeclDeVar, v: Valor, amb: Ambiente) {
    if (d.nomes) {
      const itens = typeof v === 'object' && v !== null && v.k === 'tupla' ? v.itens : [];
      d.nomes.forEach((n, k) => { if (n.nome !== '_') amb.vars.set(n.nome, new Caixa(copiar(itens[k] ?? NIL))); });
      return;
    }
    if (d.nome !== '_') amb.vars.set(d.nome, new Caixa(v));
  }

  private passo() {
    if (++this.passos > this.limite) throw new SemFim();
  }

  lerLinha(): Valor {
    return this.entrada.length ? this.entrada.shift()! : NIL;
  }

  escrever(t: string) { this.saida += t; }

  /* ── instruções ── */

  private bloco(is: Instr[], amb: Ambiente, q: Quadro): Sinal {
    for (const i of is) {
      const s = this.instr(i, amb, q);
      if (s) return s;
    }
    return undefined;
  }

  corpoComRetorno(is: Instr[], amb: Ambiente, q: Quadro): Valor {
    if (this.analise.corposDeTela.has(is)) return { k: 'lista', itens: this.juntarTelas(is, amb, q), tela: true };
    if (is.length === 1 && is[0].k === 'expr') return this.expr(is[0].e, amb, q);
    const s = this.bloco(is, amb, q);
    if (s && typeof s === 'object') return s.v;
    return { k: 'tupla', itens: [], rotulos: [] };
  }

  /**
   * O corpo de tela: cada expressão solta é uma tela, o `if` escolhe as de
   * um ramo, e a declaração só roda. É o `@ViewBuilder` do SwiftUI.
   */
  private juntarTelas(is: Instr[], amb: Ambiente, q: Quadro): Valor[] {
    const r: Valor[] = [];
    for (const i of is) {
      this.passo();
      switch (i.k) {
        case 'expr': r.push(this.expr(i.e, amb, q)); break;
        case 'se': {
          const a = new Ambiente(amb);
          if (this.condicoes(i.condicoes, a, q)) r.push(...this.juntarTelas(i.entao, a, q));
          else if (i.senao) r.push(...this.juntarTelas(i.senao.k === 'bloco' ? i.senao.corpo : [i.senao], amb, q));
          break;
        }
        case 'escolha': {
          const v = this.expr(i.sujeito, amb, q);
          for (const c of i.casos) {
            const a = new Ambiente(amb);
            if (!(c.padrao || c.padroes.some(p => this.casarPadrao(p, v, a, q)))) continue;
            if (c.onde && !this.expr(c.onde, a, q)) continue;
            r.push(...this.juntarTelas(c.corpo.filter(x => x.k !== 'pare'), a, q));
            break;
          }
          break;
        }
        case 'bloco': r.push(...this.juntarTelas(i.corpo, new Ambiente(amb), q)); break;
        default: this.instr(i, amb, q);
      }
    }
    return r;
  }

  instr(i: Instr, amb: Ambiente, q: Quadro): Sinal {
    this.passo();
    switch (i.k) {
      case 'bloco': return this.bloco(i.corpo, new Ambiente(amb), q);
      case 'decl': {
        const d = i.decl;
        if (d.leitura) {
          const leitura = d.leitura;
          amb.vars.set(d.nome, new Caixa(NIL, () => this.corpoComRetorno(leitura, new Ambiente(amb), q)));
          return undefined;
        }
        const v = d.valor ? copiar(this.expr(d.valor, amb, q)) : NIL;
        this.ligarDecl(d, v, amb);
        return undefined;
      }
      case 'funcaoLocal': {
        const f = i.decl;
        amb.vars.set(f.nome, new Caixa({ k: 'fn', nome: f.nome, chamar: args => this.chamarDecl(f, args, amb, q) }));
        return undefined;
      }
      case 'tipoLocal': return undefined;
      case 'expr': this.expr(i.e, amb, q); return undefined;
      case 'atrib': this.atribuir(i, amb, q); return undefined;
      case 'retorne': return { k: 'ret', v: i.e ? this.expr(i.e, amb, q) : { k: 'tupla', itens: [], rotulos: [] } };
      case 'pare': return 'pare';
      case 'continue': return 'cont';
      case 'se': {
        const a = new Ambiente(amb);
        if (this.condicoes(i.condicoes, a, q)) return this.bloco(i.entao, a, q);
        if (i.senao) return this.instr(i.senao, amb, q);
        return undefined;
      }
      case 'guarda': {
        if (this.condicoes(i.condicoes, amb, q)) return undefined;
        const s = this.bloco(i.senao, new Ambiente(amb), q);
        return s;
      }
      case 'escolha': {
        const v = this.expr(i.sujeito, amb, q);
        for (const c of i.casos) {
          const a = new Ambiente(amb);
          const casa = c.padrao || c.padroes.some(p => this.casarPadrao(p, v, a, q));
          if (!casa) continue;
          if (c.onde && !this.expr(c.onde, a, q)) continue;
          const s = this.bloco(c.corpo, a, q);
          if (s === 'pare') return undefined;
          return s;
        }
        return undefined;
      }
      case 'para': {
        const col = this.expr(i.iteravel, amb, q);
        for (const item of this.iterar(col)) {
          const a = new Ambiente(amb);
          if (i.nomes && typeof item === 'object' && item !== null && item.k === 'tupla') {
            i.nomes.forEach((n, k) => { if (n !== '_') a.vars.set(n, new Caixa(copiar(item.itens[k]))); });
          } else if (i.nome !== '_') a.vars.set(i.nome, new Caixa(copiar(item)));
          if (i.onde && !this.expr(i.onde, a, q)) continue;
          const s = this.bloco(i.corpo, a, q);
          if (s === 'pare') break;
          if (s && typeof s === 'object') return s;
        }
        return undefined;
      }
      case 'enquanto': {
        for (;;) {
          this.passo();
          const a = new Ambiente(amb);
          if (!this.condicoes(i.condicoes, a, q)) break;
          const s = this.bloco(i.corpo, a, q);
          if (s === 'pare') break;
          if (s && typeof s === 'object') return s;
        }
        return undefined;
      }
      case 'repita': {
        for (;;) {
          this.passo();
          const s = this.bloco(i.corpo, new Ambiente(amb), q);
          if (s === 'pare') break;
          if (s && typeof s === 'object') return s;
          if (!this.expr(i.c, amb, q)) break;
        }
        return undefined;
      }
      case 'lance': throw new Lancado(this.expr(i.e, amb, q), q.arquivo, i.ini);
      case 'faca': {
        try {
          return this.bloco(i.corpo, new Ambiente(amb), q);
        } catch (x) {
          if (!(x instanceof Lancado)) throw x;
          const c = this.capturaQuePega(i.capturas, x, amb, q);
          if (!c) throw x;
          return this.bloco(c.corpo, c.amb, q);
        }
      }
    }
  }

  /** O primeiro \`catch\` que casa com o erro, com o ambiente que ele liga. */
  private capturaQuePega(cs: Extract<Instr, { k: 'faca' }>['capturas'], x: Lancado, amb: Ambiente, q: Quadro): { corpo: Instr[]; amb: Ambiente } | null {
    for (const c of cs) {
      const a = new Ambiente(amb);
      const p = c.padrao;
      if (!p) { a.vars.set('error', new Caixa(x.valor)); return { corpo: c.corpo, amb: a }; }
      if (p.k === 'liga') { a.vars.set(p.nome, new Caixa(x.valor)); return { corpo: c.corpo, amb: a }; }
      if (p.k === 'comoTipo') {
        if (!this.ehDoTipo(x.valor, p.tipo.k === 'nome' ? p.tipo.nome : '')) continue;
        a.vars.set(p.nome, new Caixa(x.valor));
        return { corpo: c.corpo, amb: a };
      }
      if (p.k === 'ehTipo') { if (this.ehDoTipo(x.valor, p.tipo.k === 'nome' ? p.tipo.nome : '')) return { corpo: c.corpo, amb: a }; continue; }
      if (this.casarPadrao(p, x.valor, a, q)) return { corpo: c.corpo, amb: a };
    }
    return null;
  }

  condicoes(cs: Condicao[], amb: Ambiente, q: Quadro): boolean {
    for (const c of cs) {
      if (c.k === 'bool') { if (!this.expr(c.e, amb, q)) return false; continue; }
      const v = c.valor ? this.expr(c.valor, amb, q) : this.lerNome(c.nome, amb, q, c.posNome);
      if (v === NIL) return false;
      amb.vars.set(c.nome, new Caixa(copiar(v)));
    }
    return true;
  }

  casarPadrao(p: Padrao, v: Valor, amb: Ambiente, q: Quadro): boolean {
    switch (p.k) {
      case 'curinga': return true;
      case 'liga': amb.vars.set(p.nome, new Caixa(copiar(v))); return true;
      case 'caso': {
        if (v === NIL || typeof v !== 'object' || v.k !== 'caso' || v.nome !== p.nome) return false;
        if (!p.ligacoes) return true;
        return p.ligacoes.every((l, k) => this.casarPadrao(l, v.assoc[k], amb, q));
      }
      case 'valor': {
        const x = this.expr(p.e, amb, q);
        if (typeof x === 'object' && x !== null && x.k === 'intervalo') return this.dentroDoIntervalo(x, v);
        return iguaisV(x, v);
      }
      case 'comoTipo':
        if (!this.ehDoTipo(v, p.tipo.k === 'nome' ? p.tipo.nome : '')) return false;
        amb.vars.set(p.nome, new Caixa(copiar(v)));
        return true;
      case 'ehTipo': return this.ehDoTipo(v, p.tipo.k === 'nome' ? p.tipo.nome : '');
    }
  }

  private dentroDoIntervalo(r: Intervalo, v: Valor): boolean {
    const n = (x: Valor) => (typeof x === 'bigint' ? Number(x) : x as number);
    if (typeof v === 'string') return v >= (r.ini as string) && (r.fechado ? v <= (r.fim as string) : v < (r.fim as string));
    return n(v) >= n(r.ini) && (r.fechado ? n(v) <= n(r.fim) : n(v) < n(r.fim));
  }

  iterar(col: Valor): Valor[] {
    if (typeof col === 'string') return [...col];
    if (typeof col !== 'object' || col === null) return [];
    switch (col.k) {
      case 'lista': return [...col.itens];
      case 'intervalo': {
        const r: Valor[] = [];
        const a = col.ini as bigint;
        const b = col.fim as bigint;
        for (let x = a; col.fechado ? x <= b : x < b; x++) { this.passo(); r.push(x); }
        return r;
      }
      case 'dic': return [...col.mapa.values()].map(([k, v]) => ({ k: 'tupla', itens: [k, v], rotulos: ['key', 'value'] }));
      case 'conjunto': return [...col.mapa.values()];
      default: return [];
    }
  }

  /* ── atribuição ── */

  private atribuir(i: Extract<Instr, { k: 'atrib' }>, amb: Ambiente, q: Quadro) {
    if (i.alvo.k === 'nome' && i.alvo.nome === '_') { this.expr(i.valor, amb, q); return; }
    const l = this.lugar(i.alvo, amb, q);
    const v = this.expr(i.valor, amb, q);
    if (i.op === '=') { l.set(copiar(v)); return; }
    const atual = l.get();
    l.set(this.aritmetica(i.op.slice(0, -1), atual, v, i));
  }

  lugar(e: Expr, amb: Ambiente, q: Quadro): Lugar {
    switch (e.k) {
      case 'nome': {
        const c = amb.achar(e.nome);
        if (c) return { get: () => c.get(), set: v => c.set(v) };
        if (q.self !== undefined && q.tipo) {
          const self = q.self as Obj;
          const p = this.propNoTipo(self.tipo ?? q.tipo, e.nome);
          if (p && !p.estatica) return this.lugarDaProp(self, p, q);
          if (p?.estatica) return this.lugarEstatico(p, q);
        }
        const g = this.globais.achar(e.nome);
        if (g) return { get: () => g.get(), set: v => g.set(v) };
        throw new Error(`lugar: ${e.nome}`);
      }
      case 'membro': {
        if (e.alvo.k === 'self' || e.alvo.k === 'nome' && /^[A-Z]/.test(e.alvo.nome) && !amb.achar(e.alvo.nome)) {
          const base = this.expr(e.alvo, amb, q);
          if (typeof base === 'object' && base !== null && base.k === 'meta') {
            const p = this.propNoTipo(base.tipo, e.nome);
            if (p) return this.lugarEstatico(p, q);
          }
          if (typeof base === 'object' && base !== null && base.k === 'obj') {
            const p = this.propNoTipo(base.tipo, e.nome);
            if (p) return this.lugarDaProp(base, p, q);
          }
        }
        const bl = this.lugar(e.alvo, amb, q);
        return {
          get: () => this.membroDe(bl.get(), e.nome, e, q),
          set: v => {
            const base = bl.get();
            if (base === NIL) throw new Falha('Fatal error: Unexpectedly found nil while unwrapping an Optional value', q.arquivo, e.ini);
            if (typeof base === 'object' && base.k === 'obj') {
              const p = this.propNoTipo(base.tipo, e.nome);
              if (p) { this.lugarDaProp(base, p, q).set(v); return; }
              base.campos.set(e.nome, v);
              return;
            }
            if (typeof base === 'object' && base.k === 'ligacao') {
              const dentro = base.ler();
              if (typeof dentro === 'object' && dentro !== null && dentro.k === 'obj') {
                const p = this.propNoTipo(dentro.tipo, e.nome);
                if (p) { this.lugarDaProp(dentro, p, q).set(v); base.escrever(dentro); }
              }
              return;
            }
            if (typeof base === 'object' && base.k === 'tupla') {
              const k = /^\d+$/.test(e.nome) ? Number(e.nome) : base.rotulos.indexOf(e.nome);
              base.itens[k] = v;
            }
          },
        };
      }
      case 'indice': {
        const bl = this.lugar(e.alvo, amb, q);
        return {
          get: () => this.indice(bl.get(), e, amb, q),
          set: v => {
            const base = bl.get();
            const ix = this.expr(e.args[0].e, amb, q);
            if (typeof base === 'object' && base !== null && base.k === 'lista') {
              const n = Number(ix);
              if (n < 0 || n >= base.itens.length) throw new Falha('Fatal error: Index out of range', null, e.ini);
              base.itens[n] = v;
              return;
            }
            if (typeof base === 'object' && base !== null && base.k === 'dic') {
              if (v === NIL) base.mapa.delete(chave(ix));
              else base.mapa.set(chave(ix), [ix, v]);
            }
          },
        };
      }
      case 'forca': case 'liga': {
        const bl = this.lugar(e.e, amb, q);
        return {
          get: () => {
            const v = bl.get();
            if (v === NIL) {
              if (e.k === 'liga') throw CURTO;
              throw new Falha('Fatal error: Unexpectedly found nil while unwrapping an Optional value', q.arquivo, e.ini);
            }
            return v;
          },
          set: v => bl.set(v),
        };
      }
      case 'cadeia': {
        const bl = this.lugar(e.e, amb, q);
        return { get: () => { try { return bl.get(); } catch (x) { if (x === CURTO) return NIL; throw x; } }, set: v => { try { bl.set(v); } catch (x) { if (x !== CURTO) throw x; } } };
      }
      case 'self': return { get: () => q.self ?? NIL, set: v => { if (q.self && typeof q.self === 'object' && typeof v === 'object' && v !== null && q.self.k === 'obj' && v.k === 'obj') { q.self.campos = new Map(v.campos); } } };
      default: {
        const v = this.expr(e, amb, q);
        return { get: () => v, set: () => undefined };
      }
    }
  }

  private lugarDaProp(self: Obj, p: PropInfo, q: Quadro): Lugar {
    const d = p.decl;
    if (!p.armazenada && d?.leitura) {
      return {
        get: () => this.lerProp(self, p, q),
        set: v => {
          if (!d.escrita) return;
          const a = new Ambiente(this.globais);
          a.vars.set(d.escrita.nome, new Caixa(v));
          this.bloco(d.escrita.corpo, a, { self, tipo: self.tipo, arquivo: this.arquivoDe(p.dono) });
        },
      };
    }
    return {
      get: () => this.lerProp(self, p, q),
      set: v => {
        const atual = self.campos.get(p.nome);
        if (atual !== undefined && typeof atual === 'object' && atual !== null && (atual.k === 'estado' || atual.k === 'ligacao')) {
          if (atual.k === 'estado') { atual.v = v; this.aoMudar?.(atual); } else atual.escrever(v);
          return;
        }
        const obs = d?.observadores;
        const velho = atual;
        if (obs?.antes) {
          const a = new Ambiente(this.globais);
          a.vars.set(obs.antes.nome, new Caixa(v));
          this.bloco(obs.antes.corpo, a, { self, tipo: self.tipo, arquivo: this.arquivoDe(p.dono) });
        }
        self.campos.set(p.nome, v);
        if (obs?.depois) {
          const a = new Ambiente(this.globais);
          a.vars.set(obs.depois.nome, new Caixa(velho ?? NIL));
          this.bloco(obs.depois.corpo, a, { self, tipo: self.tipo, arquivo: this.arquivoDe(p.dono) });
        }
        if (self.tipo.atributos.has('Observable')) this.aoMudar?.(self);
      },
    };
  }

  private estaticos = new Map<PropInfo, Caixa>();

  private lugarEstatico(p: PropInfo, q: Quadro): Lugar {
    let c = this.estaticos.get(p);
    if (!c) {
      const d = p.decl;
      if (d?.leitura) {
        const leitura = d.leitura;
        return { get: () => this.corpoComRetorno(leitura, new Ambiente(this.globais), { tipo: p.dono, self: { k: 'meta', tipo: p.dono }, arquivo: this.arquivoDe(p.dono) }), set: () => undefined };
      }
      if (p.dono.biblioteca) {
        const f = this.nativos[`${p.dono.nome}.${p.nome}`];
        return { get: () => (f ? f(undefined, [], this) : NIL), set: () => undefined };
      }
      if (p.nome === 'allCases' && p.dono.tipo === 'enum') {
        return { get: () => ({ k: 'lista', itens: [...p.dono.casos.keys()].map(n => ({ k: 'caso', tipo: p.dono, nome: n, assoc: [] }) as Valor) }), set: () => undefined };
      }
      c = new Caixa(d?.valor ? copiar(this.expr(d.valor, this.globais, { tipo: p.dono, arquivo: this.arquivoDe(p.dono) })) : NIL);
      this.estaticos.set(p, c);
    }
    const cx = c;
    void q;
    return { get: () => cx.get(), set: v => cx.set(v) };
  }

  arquivoDe(t: InfoDeTipo): string { return t.arquivo; }

  propNoTipo(t: InfoDeTipo, nome: string): PropInfo | undefined {
    for (let c: InfoDeTipo | undefined = t; c; c = c.mae ? this.analise.tipos.get(c.mae) : undefined) {
      const p = c.props.get(nome);
      if (p) return p;
    }
    for (const proto of this.protocolosDe(t)) {
      const p = this.analise.tipos.get(proto)?.props.get(nome);
      if (p) {
        /* A propriedade calculada que o protocolo traz pronta numa extensão. */
        const ext = this.analise.tipos.get(proto)!.extensoes.flatMap(e => e.vars).find(v => v.nome === nome && v.leitura);
        if (ext) return { ...p, armazenada: false, decl: ext };
        return p;
      }
    }
    return undefined;
  }

  private protocolosCache = new Map<InfoDeTipo, string[]>();

  protocolosDe(t: InfoDeTipo): string[] {
    let r = this.protocolosCache.get(t);
    if (r) return r;
    r = [];
    const ver = (ps: Iterable<string>) => {
      for (const p of ps) {
        if (r!.includes(p)) continue;
        r!.push(p);
        const tp = this.analise.tipos.get(p);
        if (tp) ver(tp.protocolos);
      }
    };
    for (let c: InfoDeTipo | undefined = t; c; c = c.mae ? this.analise.tipos.get(c.mae) : undefined) ver(c.protocolos);
    this.protocolosCache.set(t, r);
    return r;
  }

  lerProp(self: Obj, p: PropInfo, q: Quadro): Valor {
    if (p.armazenada || !p.decl?.leitura) {
      const v = self.campos.get(p.nome);
      if (v === undefined) {
        if (p.dono.biblioteca || self.tipo.biblioteca) {
          const f = this.nativos[`${p.dono.nome}.${p.nome}`] ?? this.nativos[`${self.tipo.nome}.${p.nome}`];
          if (f) return f(self, [], this);
        }
        if (p.nome === 'rawValue') return NIL;
        return NIL;
      }
      if (typeof v === 'object' && v !== null && v.k === 'estado') return v.v;
      if (typeof v === 'object' && v !== null && v.k === 'ligacao') return v.ler();
      return v;
    }
    void q;
    return this.corpoComRetorno(p.decl.leitura!, new Ambiente(this.globais), { self, tipo: self.tipo, arquivo: this.arquivoDe(p.dono) });
  }

  /* ── expressões ── */

  expr(e: Expr, amb: Ambiente, q: Quadro): Valor {
    switch (e.k) {
      case 'int': return this.analise.comoDouble.has(e) ? e.v : BigInt(e.v);
      case 'double': return e.v;
      case 'bool': return e.v;
      case 'nil': return NIL;
      case 'texto': return e.partes.map(p => (typeof p === 'string' ? p : this.descrever(this.expr(p, amb, q), this.tipoDaExpr(p)))).join('');
      case 'nome': return this.lerNome(e.nome, amb, q, e.ini);
      case 'self': return q.self ?? NIL;
      case 'super': return q.self ?? NIL;
      case 'membro': {
        const base = this.expr(e.alvo, amb, q);
        return this.membroDe(base, e.nome, e, q);
      }
      case 'implicito': {
        const t = this.analise.tipos.get(this.analise.implicitos.get(e) ?? '');
        if (!t) return NIL;
        return this.membroDe({ k: 'meta', tipo: t }, e.nome, e, q);
      }
      case 'indice': return this.indice(this.expr(e.alvo, amb, q), e, amb, q);
      case 'chamada': return this.chamada(e, amb, q);
      case 'unario': {
        const v = this.expr(e.e, amb, q);
        if (e.op === '!') return !v;
        if (e.op === '-') return typeof v === 'bigint' ? this.inteiro(-v, e) : -(v as number);
        return v;
      }
      case 'forca': {
        const v = this.expr(e.e, amb, q);
        if (v === NIL) throw new Falha('Fatal error: Unexpectedly found nil while unwrapping an Optional value', q.arquivo, e.ini);
        return v;
      }
      case 'liga': {
        const v = this.expr(e.e, amb, q);
        if (v === NIL) throw CURTO;
        return v;
      }
      case 'cadeia': {
        try { return this.expr(e.e, amb, q); } catch (x) { if (x === CURTO) return NIL; throw x; }
      }
      case 'binario': return this.binario(e, amb, q);
      case 'ternario': return this.expr(e.c, amb, q) ? this.expr(e.a, amb, q) : this.expr(e.b, amb, q);
      case 'eh': {
        const v = this.expr(e.e, amb, q);
        return this.ehDoTipo(v, e.tipo.k === 'nome' ? e.tipo.nome : '');
      }
      case 'como': {
        const v = this.expr(e.e, amb, q);
        if (e.modo === '') return v;
        const ok = this.ehDoTipo(v, e.tipo.k === 'nome' ? e.tipo.nome : '');
        if (ok) return v;
        if (e.modo === '?') return NIL;
        throw new Falha(`Fatal error: Could not cast value of type '${this.nomeDoTipo(v)}' to '${e.tipo.k === 'nome' ? e.tipo.nome : '?'}'.`, null, e.ini);
      }
      case 'fecho': return this.fecho(e, amb, q);
      case 'lista': return { k: 'lista', itens: e.itens.map(x => copiar(this.expr(x, amb, q))) };
      case 'dicionario': {
        const mapa = new Map<string, [Valor, Valor]>();
        for (const [c, v] of e.pares) {
          const kc = this.expr(c, amb, q);
          mapa.set(chave(kc), [kc, copiar(this.expr(v, amb, q))]);
        }
        return { k: 'dic', mapa };
      }
      case 'tupla': return { k: 'tupla', itens: e.itens.map(a => copiar(this.expr(a.e, amb, q))), rotulos: e.itens.map(a => a.rotulo ?? null) };
      case 'caminho': return { k: 'fn', nome: 'caminho', chamar: ([v]) => e.partes.reduce((acc, p) => (p === 'self' ? acc : this.membroDe(acc, p, e, q)), v) };
      case 'endereco': return this.expr(e.e, amb, q);
      case 'tipo': {
        const nome = e.tipo.k === 'arr' ? 'Array' : e.tipo.k === 'dic' ? 'Dictionary' : '';
        const t = this.analise.tipos.get(nome);
        return t ? { k: 'meta', tipo: t } : NIL;
      }
      case 'tente': {
        if (e.modo === '') return this.expr(e.e, amb, q);
        try {
          return this.expr(e.e, amb, q);
        } catch (x) {
          if (!(x instanceof Lancado)) throw x;
          if (e.modo === '?') return NIL;
          throw new Falha(`Fatal error: 'try!' expression unexpectedly raised an error: ${this.descrever(x.valor, undefined, true)}`, q.arquivo, e.ini);
        }
      }
      case 'espere': {
        if (!this.esperas.has(e)) return this.expr(e.e, amb, q);
        const r = this.esperas.get(e);
        if (r instanceof ErroEsperado) throw r.lancado;
        return r as Valor;
      }
    }
  }

  /* ── async e await, e o laço de eventos ───────────────────────────────

     Uma função \`async\` roda até o primeiro \`await\` na hora da chamada, e o
     resto quando o valor esperado chega. O executor é uma árvore de chamadas
     comuns do JavaScript, e para parar no meio só o corpo da função \`async\`
     é percorrido por um gerador (\`instrG\` e \`expG\`): é a decisão do Dart
     simulado da CC-MB002, pelo motivo escrito lá. Os \`await\` de uma
     expressão são esperados antes dela, na ordem do texto, e a expressão roda
     depois com os valores que chegaram — o erro de um \`await\` é lançado
     ali, para o \`try?\` e o \`do\`/\`catch\` em volta o pegarem.

     O tempo é de mentira: a rede, o \`Task.sleep\` e a notificação marcam um
     instante no relógio, e o laço salta de um ao seguinte. */

  private esperas = new Map<Expr, Valor | ErroEsperado>();
  private microtarefas: (() => void)[] = [];
  private temporizadores: { quando: number; seq: number; fn: () => void }[] = [];
  relogio = 0;
  private seq = 0;
  private comEspera = new WeakMap<object, boolean>();
  /** O host fica sabendo de um erro que nenhuma tarefa pegou. */
  aoErroNaoTratado?: (texto: string) => void;

  /** Há um \`await\` aqui dentro? O de um fecho de dentro é do fecho. */
  temEspera(n: unknown): boolean {
    if (!n || typeof n !== 'object') return false;
    const o = n as Record<string, unknown>;
    const lembrado = this.comEspera.get(o);
    if (lembrado !== undefined) return lembrado;
    let r = false;
    if (o.k === 'espere') r = true;
    else if (o.k !== 'fecho' && o.k !== 'funcaoLocal') {
      for (const [ch, v] of Object.entries(o)) {
        if (ch === 'ini' || ch === 'fim') continue;
        if (Array.isArray(v) ? v.some(x => this.temEspera(x)) : this.temEspera(v)) { r = true; break; }
      }
    }
    this.comEspera.set(o, r);
    return r;
  }

  private esperasEm(e: unknown, saida: Expr[] = []): Expr[] {
    if (!e || typeof e !== 'object') return saida;
    const o = e as Record<string, unknown>;
    if (o.k === 'fecho') return saida;
    if (o.k === 'espere') { saida.push(e as Expr); return saida; }
    for (const [ch, v] of Object.entries(o)) {
      if (ch === 'ini' || ch === 'fim') continue;
      if (Array.isArray(v)) v.forEach(x => this.esperasEm(x, saida));
      else this.esperasEm(v, saida);
    }
    return saida;
  }

  private comEsperas<T>(m: Map<Expr, Valor | ErroEsperado>, fazer: () => T): T {
    const antes = this.esperas;
    this.esperas = new Map([...antes, ...m]);
    try { return fazer(); } finally { this.esperas = antes; }
  }

  /** Completa um futuro, e avisa quem espera por ele. */
  completar(f: Futuro, ok: boolean, v: Valor | Lancado) {
    if (f.estado !== 'pendente') return;
    if (ok) { f.estado = 'ok'; f.valor = v as Valor; } else { f.estado = 'erro'; f.erro = v as Lancado; }
    const os = f.ouvintes;
    f.ouvintes = [];
    for (const o of os) this.microtarefas.push(o);
  }

  /** Um futuro que se completa daqui a \`ms\` do relógio de mentira. */
  depois(ms: number, fazer: () => Valor): Futuro {
    const f = new Futuro();
    this.agendar(ms, () => {
      try { this.completar(f, true, fazer()); } catch (x) { if (x instanceof Lancado) this.completar(f, false, x); else throw x; }
    });
    return f;
  }

  /** Uma microtarefa: roda depois do trabalho de agora, antes de o relógio andar. */
  emSeguida(fn: () => void) { this.microtarefas.push(fn); }

  agendar(ms: number, fn: () => void) {
    this.temporizadores.push({ quando: this.relogio + ms, seq: this.seq++, fn });
  }

  /** Começa um corpo \`async\`: roda até o primeiro \`await\`, e o resto quando o valor chega. */
  iniciar(gen: Generator<Futuro, Valor, { ok: boolean; v: Valor | Lancado }>): Futuro {
    const f = new Futuro();
    const passo = (entrada: { ok: boolean; v: Valor | Lancado }) => {
      let r: IteratorResult<Futuro, Valor>;
      try {
        r = gen.next(entrada);
      } catch (x) {
        if (x instanceof Lancado) { this.completar(f, false, x); return; }
        throw x;
      }
      if (r.done) { this.completar(f, true, r.value); return; }
      const esperado = r.value;
      const continuar = () => passo(esperado.estado === 'ok' ? { ok: true, v: esperado.valor } : { ok: false, v: esperado.erro! });
      if (esperado.estado === 'pendente') esperado.ouvintes.push(continuar);
      else this.microtarefas.push(continuar);
    };
    passo({ ok: true, v: NIL });
    return f;
  }

  /** Uma tarefa solta (\`Task { }\`, \`.task { }\`): o erro que ninguém pegou vai para o host. */
  tarefa(f: Futuro) {
    const avisar = () => {
      if (f.estado === 'erro' && this.aoErroNaoTratado) this.aoErroNaoTratado(this.descrever(f.erro!.valor));
    };
    if (f.estado === 'pendente') f.ouvintes.push(avisar); else avisar();
  }

  /** Roda as microtarefas; com \`avancar\`, salta o relógio de temporizador em temporizador até \`ate\`. */
  rodarLaco(ate = Infinity) {
    for (;;) {
      while (this.microtarefas.length) { this.passo(); this.microtarefas.shift()!(); }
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

  /** Quanto falta, no relógio do programa, para o próximo temporizador: é por ele que o laboratório sabe quando acordar. */
  get proximoTemporizador(): number | null {
    if (this.microtarefas.length) return 0;
    if (!this.temporizadores.length) return null;
    return Math.max(0, Math.min(...this.temporizadores.map(t => t.quando)) - this.relogio);
  }

  private *esperarEm(e: Expr, amb: Ambiente, q: Quadro, m: Map<Expr, Valor | ErroEsperado>): Generator<Futuro, void, { ok: boolean; v: Valor | Lancado }> {
    for (const w of this.esperasEm(e)) {
      const operando = yield* this.expG((w as Extract<Expr, { k: 'espere' }>).e, amb, q);
      if (operando instanceof Futuro) {
        const r = yield operando;
        m.set(w, r.ok ? r.v as Valor : new ErroEsperado(r.v as Lancado));
      } else {
        m.set(w, operando);
      }
    }
  }

  *expG(e: Expr, amb: Ambiente, q: Quadro): Generator<Futuro, Valor, { ok: boolean; v: Valor | Lancado }> {
    if (!this.temEspera(e)) return this.expr(e, amb, q);
    const m = new Map<Expr, Valor | ErroEsperado>();
    yield* this.esperarEm(e, amb, q, m);
    return this.comEsperas(m, () => this.expr(e, amb, q));
  }

  /** O que uma instrução espera nas expressões de cabeça — condição, valor, sujeito —, antes de rodá-la. */
  private *cabeca(es: (Expr | null | undefined)[], amb: Ambiente, q: Quadro): Generator<Futuro, Map<Expr, Valor | ErroEsperado>, { ok: boolean; v: Valor | Lancado }> {
    const m = new Map<Expr, Valor | ErroEsperado>();
    for (const e of es) if (e) yield* this.esperarEm(e, amb, q, m);
    return m;
  }

  *blocoG(is: Instr[], amb: Ambiente, q: Quadro): Generator<Futuro, Sinal, { ok: boolean; v: Valor | Lancado }> {
    for (const i of is) {
      const s = yield* this.instrG(i, amb, q);
      if (s) return s;
    }
    return undefined;
  }

  *instrG(i: Instr, amb: Ambiente, q: Quadro): Generator<Futuro, Sinal, { ok: boolean; v: Valor | Lancado }> {
    if (!this.temEspera(i)) return this.instr(i, amb, q);
    this.passo();
    const exprsDe = (cs: Condicao[]) => cs.map(c => (c.k === 'bool' ? c.e : c.valor));
    switch (i.k) {
      case 'bloco': return yield* this.blocoG(i.corpo, new Ambiente(amb), q);
      case 'decl': {
        const d = i.decl;
        const v = d.valor ? copiar(yield* this.expG(d.valor, amb, q)) : NIL;
        this.ligarDecl(d, v, amb);
        return undefined;
      }
      case 'expr': yield* this.expG(i.e, amb, q); return undefined;
      case 'atrib': {
        const m = yield* this.cabeca([i.alvo, i.valor], amb, q);
        this.comEsperas(m, () => this.atribuir(i, amb, q));
        return undefined;
      }
      case 'retorne': return { k: 'ret', v: i.e ? yield* this.expG(i.e, amb, q) : { k: 'tupla', itens: [], rotulos: [] } };
      case 'lance': throw new Lancado(yield* this.expG(i.e, amb, q), q.arquivo, i.ini);
      case 'se': {
        const a = new Ambiente(amb);
        const m = yield* this.cabeca(exprsDe(i.condicoes), amb, q);
        if (this.comEsperas(m, () => this.condicoes(i.condicoes, a, q))) return yield* this.blocoG(i.entao, a, q);
        if (i.senao) return yield* this.instrG(i.senao, amb, q);
        return undefined;
      }
      case 'guarda': {
        const m = yield* this.cabeca(exprsDe(i.condicoes), amb, q);
        if (this.comEsperas(m, () => this.condicoes(i.condicoes, amb, q))) return undefined;
        return yield* this.blocoG(i.senao, new Ambiente(amb), q);
      }
      case 'escolha': {
        const v = yield* this.expG(i.sujeito, amb, q);
        for (const c of i.casos) {
          const a = new Ambiente(amb);
          if (!(c.padrao || c.padroes.some(p => this.casarPadrao(p, v, a, q)))) continue;
          if (c.onde && !this.expr(c.onde, a, q)) continue;
          const s = yield* this.blocoG(c.corpo, a, q);
          if (s === 'pare') return undefined;
          return s;
        }
        return undefined;
      }
      case 'para': {
        const col = yield* this.expG(i.iteravel, amb, q);
        for (const item of this.iterar(col)) {
          const a = new Ambiente(amb);
          if (i.nomes && typeof item === 'object' && item !== null && item.k === 'tupla') {
            i.nomes.forEach((n, k) => { if (n !== '_') a.vars.set(n, new Caixa(copiar(item.itens[k]))); });
          } else if (i.nome !== '_') a.vars.set(i.nome, new Caixa(copiar(item)));
          if (i.onde && !this.expr(i.onde, a, q)) continue;
          const s = yield* this.blocoG(i.corpo, a, q);
          if (s === 'pare') break;
          if (s && typeof s === 'object') return s;
        }
        return undefined;
      }
      case 'enquanto': {
        for (;;) {
          this.passo();
          const a = new Ambiente(amb);
          const m = yield* this.cabeca(exprsDe(i.condicoes), amb, q);
          if (!this.comEsperas(m, () => this.condicoes(i.condicoes, a, q))) break;
          const s = yield* this.blocoG(i.corpo, a, q);
          if (s === 'pare') break;
          if (s && typeof s === 'object') return s;
        }
        return undefined;
      }
      case 'faca': {
        try {
          return yield* this.blocoG(i.corpo, new Ambiente(amb), q);
        } catch (x) {
          if (!(x instanceof Lancado)) throw x;
          const c = this.capturaQuePega(i.capturas, x, amb, q);
          if (!c) throw x;
          return yield* this.blocoG(c.corpo, c.amb, q);
        }
      }
      default: return this.instr(i, amb, q);
    }
  }

  /** O corpo de uma função \`async\`, como gerador: devolve o valor do \`return\`. */
  private *corpoAssincrono(is: Instr[], amb: Ambiente, q: Quadro): Generator<Futuro, Valor, { ok: boolean; v: Valor | Lancado }> {
    if (is.length === 1 && is[0].k === 'expr') return yield* this.expG(is[0].e, amb, q);
    const s = yield* this.blocoG(is, amb, q);
    if (s && typeof s === 'object') return s.v;
    return { k: 'tupla', itens: [], rotulos: [] };
  }

  /** Roda um corpo como \`async\` e devolve o futuro dele. */
  rodarAssincrono(is: Instr[], amb: Ambiente, q: Quadro): Futuro {
    return this.iniciar(this.corpoAssincrono(is, amb, q));
  }

  tipoDaExpr(e: Expr): Tipo | undefined { return this.analise.tipoDe.get(e); }

  private ehDoTipo(v: Valor, nome: string): boolean {
    if (v === NIL) return false;
    const atual = this.nomeDoTipo(v);
    if (atual === nome) return true;
    if (typeof v === 'object' && (v.k === 'obj' || v.k === 'caso')) {
      for (let c: InfoDeTipo | undefined = v.tipo; c; c = c.mae ? this.analise.tipos.get(c.mae) : undefined) if (c.nome === nome) return true;
      return this.protocolosDe(v.tipo).includes(nome);
    }
    return false;
  }

  nomeDoTipo(v: Valor): string {
    if (typeof v === 'bigint') return 'Int';
    if (typeof v === 'number') return 'Double';
    if (typeof v === 'string') return 'String';
    if (typeof v === 'boolean') return 'Bool';
    if (v === NIL) return 'Optional';
    switch (v.k) {
      case 'obj': case 'caso': return v.tipo.nome;
      case 'lista': return 'Array';
      case 'dic': return 'Dictionary';
      case 'conjunto': return 'Set';
      case 'intervalo': return v.fechado ? 'ClosedRange' : 'Range';
      default: return v.k;
    }
  }

  lerNome(nome: string, amb: Ambiente, q: Quadro, pos: number): Valor {
    if (/^[-+*/%<>=!]+$/.test(nome)) {
      /* `reduce(0, +)`: o operador passado como função. */
      return { k: 'fn', nome, chamar: ([a, b]) => (['<', '>', '<=', '>=', '==', '!='].includes(nome) ? this.binarioDeValores(nome, a, b, pos, q) : this.aritmetica(nome, a, b, { ini: pos })) };
    }
    const c = amb.achar(nome);
    if (c) return c.get();
    if (nome.startsWith('$') && q.self && typeof q.self === 'object' && q.self.k === 'obj') {
      const campo = q.self.campos.get(nome.slice(1));
      if (campo && typeof campo === 'object' && campo !== null) {
        if (campo.k === 'ligacao') return campo;
        if (campo.k === 'estado') {
          const est = campo;
          return { k: 'ligacao', ler: () => est.v, escrever: v => { est.v = v; this.aoMudar?.(est); } };
        }
      }
      const p = this.propNoTipo(q.self.tipo, nome.slice(1));
      if (p) {
        const l = this.lugarDaProp(q.self, p, q);
        return { k: 'ligacao', ler: () => l.get(), escrever: v => l.set(v) };
      }
    }
    if (q.self !== undefined && q.tipo) {
      const self = q.self;
      if (typeof self === 'object' && self !== null && self.k === 'obj') {
        const p = this.propNoTipo(self.tipo, nome);
        if (p && !p.estatica) return this.lerProp(self, p, q);
        if (p?.estatica) return this.lugarEstatico(p, q).get();
        const m = this.metodo(self.tipo, nome);
        if (m) return { k: 'fn', nome, chamar: args => this.chamarFuncInfo(m, self, args, q) };
      }
      const tipoSelf = typeof self === 'object' && self !== null && (self.k === 'meta' || self.k === 'caso') ? self.tipo : q.tipo;
      const p = this.propNoTipo(tipoSelf, nome);
      if (p?.estatica) return this.lugarEstatico(p, q).get();
      if (p && typeof self === 'object' && self !== null && self.k === 'caso' && p.decl?.leitura) {
        return this.corpoComRetorno(p.decl.leitura, new Ambiente(this.globais), { self, tipo: self.tipo, arquivo: this.arquivoDe(p.dono) });
      }
    }
    const g = this.globais.achar(nome);
    if (g) return g.get();
    const fs = this.analise.globais.get(nome);
    if (fs?.length) {
      const f = fs[0];
      return { k: 'fn', nome, chamar: args => this.chamarFuncInfo(f, undefined, args, q) };
    }
    const t = this.analise.tipos.get(q.tipo ? `${q.tipo.nome}.${nome}` : nome) ?? this.analise.tipos.get(nome);
    if (t) return { k: 'meta', tipo: t };
    throw new Falha(`O simulador não achou '${nome}'.`, q.arquivo, pos);
  }

  /** O método com o mesmo nome e os mesmos rótulos, procurado a partir do tipo do objeto. */
  metodoComRotulos(t: InfoDeTipo, f: FuncInfo): FuncInfo | undefined {
    const igual = (g: FuncInfo) => g.params.length === f.params.length && g.params.every((p, i) => p.rotulo === f.params[i].rotulo);
    for (let c: InfoDeTipo | undefined = t; c; c = c.mae ? this.analise.tipos.get(c.mae) : undefined) {
      const m = (c.metodos.get(f.nome) ?? []).find(g => igual(g) && g.decl?.corpo);
      if (m) return m;
    }
    for (const p of this.protocolosDe(t)) {
      const m = (this.analise.tipos.get(p)?.metodos.get(f.nome) ?? []).find(g => igual(g) && g.decl?.corpo);
      if (m) return m;
    }
    return undefined;
  }

  private metodo(t: InfoDeTipo, nome: string): FuncInfo | undefined {
    for (let c: InfoDeTipo | undefined = t; c; c = c.mae ? this.analise.tipos.get(c.mae) : undefined) {
      const m = c.metodos.get(nome)?.[0];
      if (m) return m;
    }
    for (const p of this.protocolosDe(t)) {
      const m = this.analise.tipos.get(p)?.metodos.get(nome)?.find(f => f.decl?.corpo);
      if (m) return m;
    }
    return undefined;
  }

  membroDe(base: Valor, nome: string, e: Expr, q: Quadro): Valor {
    if (base === NIL) throw new Falha('Fatal error: Unexpectedly found nil while unwrapping an Optional value', q.arquivo, e.ini);
    if (typeof base === 'object') {
      switch (base.k) {
        case 'meta': {
          const t = base.tipo;
          if (t.casos.has(nome)) {
            const c = t.casos.get(nome)!;
            if (c.associados.length) return { k: 'fn', nome, chamar: args => ({ k: 'caso', tipo: t, nome, assoc: args.map(copiar) }) };
            return { k: 'caso', tipo: t, nome, assoc: [] };
          }
          const p = this.propNoTipo(t, nome);
          if (p?.estatica) return this.lugarEstatico(p, q).get();
          if (nome === 'self') return base;
          const nat = this.nativos[`${t.nome}.${nome}`];
          if (nat) return nat(base, [], this);
          return NIL;
        }
        case 'obj': {
          const p = this.propNoTipo(base.tipo, nome);
          if (p && !p.estatica) return this.lerProp(base, p, q);
          const nat = this.nativos[`${base.tipo.nome}.${nome}`];
          if (nat) return nat(base, [], this);
          const m = this.metodo(base.tipo, nome);
          if (m) return { k: 'fn', nome, chamar: args => this.chamarFuncInfo(m, base, args, q) };
          return NIL;
        }
        case 'caso': {
          if (nome === 'rawValue') return this.valorBruto(base);
          const p = this.propNoTipo(base.tipo, nome);
          if (p?.decl?.leitura) return this.corpoComRetorno(p.decl.leitura, new Ambiente(this.globais), { self: base, tipo: base.tipo, arquivo: this.arquivoDe(base.tipo) });
          return NIL;
        }
        case 'tupla': {
          const k = /^\d+$/.test(nome) ? Number(nome) : base.rotulos.indexOf(nome);
          return base.itens[k] ?? NIL;
        }
        case 'ligacao': {
          if (nome === 'wrappedValue') return base.ler();
          const lig = base;
          return {
            k: 'ligacao',
            ler: () => this.membroDe(lig.ler(), nome, e, q),
            escrever: v => {
              const dentro = lig.ler();
              if (typeof dentro === 'object' && dentro !== null && dentro.k === 'obj') {
                const p = this.propNoTipo(dentro.tipo, nome);
                if (p) this.lugarDaProp(dentro, p, q).set(v);
                if (dentro.tipo.tipo === 'struct') lig.escrever(dentro);
              }
            },
          };
        }
        default: break;
      }
    }
    const tipo = this.nomeDoTipo(base);
    const nat = this.nativos[`${tipo}.${nome}`];
    if (nat) return nat(base, [], this);
    return NIL;
  }

  valorBruto(c: Caso): Valor {
    const info = c.tipo.casos.get(c.nome);
    if (info?.bruto) return this.expr(info.bruto, this.globais, { arquivo: c.tipo.arquivo });
    const lista = [...c.tipo.casos.values()];
    if (c.tipo.brutoDo?.k === 'nom' && c.tipo.brutoDo.nome === 'Int') {
      let n = -1n;
      for (const x of lista) {
        n = x.bruto ? (this.expr(x.bruto, this.globais, { arquivo: c.tipo.arquivo }) as bigint) : n + 1n;
        if (x.nome === c.nome) return n;
      }
    }
    return c.nome;
  }

  private indice(base: Valor, e: Extract<Expr, { k: 'indice' }>, amb: Ambiente, q: Quadro): Valor {
    if (base === NIL) throw new Falha('Fatal error: Unexpectedly found nil while unwrapping an Optional value', q.arquivo, e.ini);
    const ix = this.expr(e.args[0].e, amb, q);
    if (typeof base === 'object' && base.k === 'ligacao') {
      const lig = base;
      const n = Number(ix);
      return {
        k: 'ligacao',
        ler: () => { const l = lig.ler() as Lista; if (n < 0 || n >= l.itens.length) throw new Falha('Fatal error: Index out of range', null, e.ini); return l.itens[n]; },
        escrever: v => { const l = copiar(lig.ler()) as Lista; l.itens[n] = copiar(v); lig.escrever(l); },
      };
    }
    if (typeof base === 'object' && base.k === 'lista') {
      if (typeof ix === 'object' && ix !== null && ix.k === 'intervalo') {
        const a = Number(ix.ini);
        const b = Number(ix.fim) + (ix.fechado ? 1 : 0);
        if (a < 0 || b > base.itens.length) throw new Falha('Fatal error: Array index is out of range', null, e.ini);
        return { k: 'lista', itens: base.itens.slice(a, b) };
      }
      const n = Number(ix);
      if (n < 0 || n >= base.itens.length) throw new Falha('Fatal error: Index out of range', null, e.ini);
      return base.itens[n];
    }
    if (typeof base === 'object' && base.k === 'dic') {
      const v = base.mapa.get(chave(ix));
      if (v) return v[1];
      if (e.args[1]?.rotulo === 'default') return this.expr(e.args[1].e, amb, q);
      return NIL;
    }
    return NIL;
  }

  private inteiro(n: bigint, e: { ini: number }): bigint {
    if (n > MAX_INT || n < MIN_INT) throw new Falha('Fatal error: arithmetic overflow', null, e.ini);
    return n;
  }

  private binarioDeValores(op: string, a: Valor, b: Valor, pos: number, q: Quadro): Valor {
    const e = { ini: pos } as Expr;
    switch (op) {
      case '==': return this.igual(a, b);
      case '!=': return !this.igual(a, b);
      case '<': return this.compara(a, b, e, q) < 0;
      case '>': return this.compara(a, b, e, q) > 0;
      case '<=': return this.compara(a, b, e, q) <= 0;
      case '>=': return this.compara(a, b, e, q) >= 0;
    }
    return NIL;
  }

  private binario(e: Extract<Expr, { k: 'binario' }>, amb: Ambiente, q: Quadro): Valor {
    const op = e.op;
    if (op === '&&') return !!this.expr(e.a, amb, q) && !!this.expr(e.b, amb, q);
    if (op === '||') return !!this.expr(e.a, amb, q) || !!this.expr(e.b, amb, q);
    if (op === '??') {
      const a = this.expr(e.a, amb, q);
      return a === NIL ? this.expr(e.b, amb, q) : a;
    }
    const a = this.expr(e.a, amb, q);
    const b = this.expr(e.b, amb, q);
    switch (op) {
      case '...': case '..<': {
        if (op === '...' && typeof a === 'bigint' && typeof b === 'bigint' && b < a) throw new Falha('Fatal error: Range requires lowerBound <= upperBound', null, e.ini);
        return { k: 'intervalo', ini: a, fim: b, fechado: op === '...' };
      }
      case '==': return this.igual(a, b);
      case '!=': return !this.igual(a, b);
      case '===': return a === b;
      case '!==': return a !== b;
      case '<': return this.compara(a, b, e, q) < 0;
      case '>': return this.compara(a, b, e, q) > 0;
      case '<=': return this.compara(a, b, e, q) <= 0;
      case '>=': return this.compara(a, b, e, q) >= 0;
    }
    return this.aritmetica(op, a, b, e);
  }

  private igual(a: Valor, b: Valor): boolean {
    if (typeof a === 'object' && a !== null && a.k === 'obj') {
      const m = this.metodo(a.tipo, '==');
      if (m && m.decl?.corpo) return !!this.chamarFuncInfo(m, { k: 'meta', tipo: a.tipo }, [a, b], { arquivo: a.tipo.arquivo });
    }
    return iguaisV(a, b);
  }

  private compara(a: Valor, b: Valor, e: Expr, q: Quadro): number {
    if (typeof a === 'object' && a !== null && (a.k === 'obj' || a.k === 'caso')) {
      const m = this.metodo(a.tipo, '<');
      if (m && m.decl?.corpo) {
        if (this.chamarFuncInfo(m, { k: 'meta', tipo: a.tipo }, [a, b], q)) return -1;
        if (this.chamarFuncInfo(m, { k: 'meta', tipo: a.tipo }, [b, a], q)) return 1;
        return 0;
      }
      if (a.k === 'caso' && b !== NIL && typeof b === 'object' && b.k === 'caso') {
        const ordem = [...a.tipo.casos.keys()];
        return ordem.indexOf(a.nome) - ordem.indexOf(b.nome);
      }
    }
    void e;
    return comparar(a, b);
  }

  aritmetica(op: string, a: Valor, b: Valor, e: { ini: number }): Valor {
    if (typeof a === 'bigint' && typeof b === 'bigint') {
      switch (op) {
        case '+': return this.inteiro(a + b, e);
        case '-': return this.inteiro(a - b, e);
        case '*': return this.inteiro(a * b, e);
        case '/': if (b === 0n) throw new Falha('Fatal error: Division by zero', null, e.ini); return a / b;
        case '%': if (b === 0n) throw new Falha('Fatal error: Division by zero in remainder operation', null, e.ini); return a % b;
      }
    }
    if (typeof a === 'string' && typeof b === 'string' && op === '+') return a + b;
    if (typeof a === 'object' && a !== null && a.k === 'lista' && typeof b === 'object' && b !== null && b.k === 'lista' && op === '+') {
      return { k: 'lista', itens: [...a.itens, ...b.itens.map(copiar)] };
    }
    const x = typeof a === 'bigint' ? Number(a) : a as number;
    const y = typeof b === 'bigint' ? Number(b) : b as number;
    switch (op) {
      case '+': return x + y;
      case '-': return x - y;
      case '*': return x * y;
      case '/': return x / y;
      case '%': return x % y;
    }
    return NIL;
  }

  /* ── funções ── */

  private fecho(e: Extract<Expr, { k: 'fecho' }>, amb: Ambiente, q: Quadro): Fn {
    return {
      k: 'fn', nome: 'closure',
      chamar: args => {
        const a = new Ambiente(amb);
        if (e.params) e.params.forEach((p, k) => { if (p.nome !== '_') a.vars.set(p.nome, new Caixa(copiar(args[k] ?? NIL))); });
        else args.forEach((v, k) => a.vars.set(`$${k}`, new Caixa(v)));
        if (e.corpo.some(i => this.temEspera(i))) return this.rodarAssincrono(e.corpo, a, q) as unknown as Valor;
        return this.corpoComRetorno(e.corpo, a, q);
      },
    };
  }

  /** Chama uma função escrita no programa, com os argumentos já na ordem dos parâmetros. */
  chamarDecl(f: DeclDeFuncao, args: Valor[], fora: Ambiente, q: Quadro, refs?: (Lugar | undefined)[]): Valor {
    this.passo();
    const a = new Ambiente(fora);
    f.params.forEach((p, k) => {
      const r = refs?.[k];
      if (p.inout && r) a.vars.set(p.nome, new Caixa(NIL, () => r.get(), v => r.set(v)));
      else a.vars.set(p.nome, new Caixa(copiar(args[k] ?? NIL)));
    });
    if (!f.corpo) return NIL;
    if (f.assincrona) return this.rodarAssincrono(f.corpo, a, q) as unknown as Valor;
    return this.corpoComRetorno(f.corpo, a, q);
  }

  /**
   * Chama pela informação do analisador: o corpo, se foi escrito no
   * programa; o nativo, se é da biblioteca. `args` vem na ordem dos
   * parâmetros, com os valores padrão já preenchidos.
   */
  chamarFuncInfo(f: FuncInfo, self: Valor | undefined, args: Valor[], q: Quadro, refs?: (Lugar | undefined)[]): Valor {
    /* O método de verdade é o do objeto, e não o do tipo que a variável declara: `Gato` sobrescreve `Animal`. */
    if (self && typeof self === 'object' && (self.k === 'obj' || self.k === 'caso') && !f.estatico && f.nome !== 'init' && f.dono && self.tipo !== f.dono) {
      const real = this.metodoComRotulos(self.tipo, f);
      if (real && real !== f) f = real;
    }
    if (f.decl?.corpo) {
      const dono = f.dono;
      const quadro: Quadro = { self, tipo: dono ?? (self && typeof self === 'object' && 'tipo' in self ? (self as Obj).tipo : undefined), arquivo: f.arquivo ?? q.arquivo };
      if (self && typeof self === 'object' && self.k === 'obj') quadro.tipo = self.tipo;
      if (self && typeof self === 'object' && self.k === 'caso') quadro.tipo = self.tipo;
      return this.chamarDecl(f.decl, args, this.globais, quadro, refs);
    }
    const chaveNat = assinaturaDe(f);
    const nat = this.nativos[chaveNat] ?? this.nativos[`${f.dono?.nome ?? ''}.${f.nome}`] ?? this.nativos[f.nome];
    if (!nat) throw new Falha(`O simulador de Swift não tem '${chaveNat}'.`, null, 0);
    return nat(self, args, this);
  }

  private chamada(e: Extract<Expr, { k: 'chamada' }>, amb: Ambiente, q: Quadro): Valor {
    this.passo();
    const r = this.analise.chamadas.get(e);
    const alvo = e.alvo;
    if (r) {
      /* O receptor: o objeto da chamada de método, o tipo da chamada estática. */
      let self: Valor | undefined;
      let lugarDoSelf: Lugar | undefined;
      if (r.f.nome === 'init' || r.f.caso) {
        self = undefined;
      } else if (alvo.k === 'membro') {
        if (r.f.mutating) {
          lugarDoSelf = this.lugar(alvo.alvo, amb, q);
          self = lugarDoSelf.get();
        } else self = this.expr(alvo.alvo, amb, q);
        if (self === NIL) throw new Falha('Fatal error: Unexpectedly found nil while unwrapping an Optional value', q.arquivo, alvo.ini);
      } else if (alvo.k === 'nome' && r.f.dono && !r.f.estatico && q.self !== undefined) {
        self = q.self;
      } else if (r.f.estatico && r.f.dono) {
        self = { k: 'meta', tipo: r.f.dono };
      }
      const refs: (Lugar | undefined)[] = [];
      const args = r.f.params.map((p, k) => {
        const a = r.args[k];
        if (a === undefined) {
          /* O inicializador por membros deixa de fora o que tem valor inicial: fica o da declaração. */
          if (!p.padrao && r.f.sintetizado === 'membros') return undefined as unknown as Valor;
          return p.padrao ? this.expr(p.padrao, this.globais, { arquivo: r.f.arquivo ?? q.arquivo, self, tipo: r.f.dono }) : (p.variadico ? { k: 'lista', itens: [] } as Lista : NIL);
        }
        if (Array.isArray(a)) return { k: 'lista', itens: a.map(x => this.expr(x, amb, q)) } as Lista;
        if (p.inout && a.k === 'endereco') {
          const l = this.lugar(a.e, amb, q);
          refs[k] = l;
          return l.get();
        }
        return this.expr(a, amb, q);
      });
      if (r.f.caso) return { k: 'caso', tipo: r.f.dono!, nome: r.f.caso, assoc: args.map(copiar) };
      if (r.f.nome === 'init' && alvo.k === 'membro' && (alvo.alvo.k === 'self' || alvo.alvo.k === 'super')) {
        /* `super.init(nome:)` e `self.init(...)`: o mesmo objeto, outro inicializador. */
        if (r.f.decl) this.chamarDecl(r.f.decl, args, this.globais, { self: q.self, tipo: r.f.dono, arquivo: r.f.arquivo ?? q.arquivo });
        else if (r.f.sintetizado === 'membros' && q.self && typeof q.self === 'object' && q.self.k === 'obj') {
          const obj = q.self;
          r.f.params.forEach((p, k) => obj.campos.set(p.nome, copiar(args[k])));
        }
        return { k: 'tupla', itens: [], rotulos: [] };
      }
      if (r.f.nome === 'init') return this.construir(r.f, args, q, e);
      if (alvo.k === 'nome' && amb.achar(alvo.nome)) return this.invocar(amb.achar(alvo.nome)!.get(), args, refs);
      if (r.f.nome === '' ) {
        const fn = this.expr(alvo, amb, q);
        return this.invocar(fn, args, refs);
      }
      const sig = assinaturaDe(r.f);
      if (sig === 'print(_:separator:terminator:)') {
        const a0 = r.args[0];
        this.tiposDoPrint = Array.isArray(a0) ? a0.map(x => (x.k === 'como' && x.modo === '' ? this.tipoDaExpr(x.e) : this.tipoDaExpr(x))) : [];
      }
      const mutante = MUTANTES_PRIMITIVOS[sig];
      if (mutante && lugarDoSelf) { lugarDoSelf.set(mutante(self!, args)); return { k: 'tupla', itens: [], rotulos: [] }; }
      const chamadaAntes = this.chamadaAtual;
      this.chamadaAtual = e;
      try {
        return this.chamarFuncInfo(r.f, self, args, q, refs);
      } catch (x) {
        /* O erro fatal de `fatalError` e `precondition` aponta a linha de quem chamou. */
        if (x instanceof Falha && x.arquivo === '?') throw new Falha(x.mensagem, q.arquivo, e.ini);
        throw x;
      } finally {
        this.tiposDoPrint = undefined;
        this.chamadaAtual = chamadaAntes;
      }
    }
    /* Sem resolução: o analisador não soube o tipo, então se procura rodando. */
    const valores = [...e.args.map(a => this.expr(a.e, amb, q)), ...e.fechos.map((f: FechoFinal) => this.expr(f.e, amb, q))];
    if (alvo.k === 'membro') {
      const base = this.expr(alvo.alvo, amb, q);
      return this.chamarDinamico(base, alvo.nome, valores, [...e.args, ...e.fechos.map(f => ({ rotulo: f.rotulo }) as Arg)], q, e);
    }
    const fn = this.expr(alvo, amb, q);
    return this.invocar(fn, valores);
  }

  invocar(fn: Valor, args: Valor[], refs?: (Lugar | undefined)[]): Valor {
    void refs;
    if (typeof fn === 'object' && fn !== null && fn.k === 'fn') return fn.chamar(args);
    if (typeof fn === 'object' && fn !== null && fn.k === 'meta') {
      const f = fn.tipo.inits[0];
      if (f) return this.construir(f, args, { arquivo: fn.tipo.arquivo }, undefined);
    }
    return NIL;
  }

  private chamarDinamico(base: Valor, nome: string, args: Valor[], rotulos: { rotulo?: string }[], q: Quadro, e: Expr): Valor {
    if (base === NIL) throw new Falha('Fatal error: Unexpectedly found nil while unwrapping an Optional value', q.arquivo, e.ini);
    const tipoNome = this.nomeDoTipo(base);
    const assinatura = `${tipoNome}.${nome}(${rotulos.map(r => `${r.rotulo ?? '_'}:`).join('')})`;
    const nat = this.nativos[assinatura] ?? this.nativos[`${tipoNome}.${nome}`];
    if (nat) return nat(base, args, this);
    if (typeof base === 'object' && (base.k === 'obj' || base.k === 'caso')) {
      const m = this.metodo(base.tipo, nome);
      if (m) return this.chamarFuncInfo(m, base, args, q);
    }
    const v = this.membroDe(base, nome, e, q);
    return this.invocar(v, args);
  }

  /** Constrói: o inicializador escrito, o que o Swift escreve sozinho, ou o nativo da biblioteca. */
  construir(f: FuncInfo, args: Valor[], q: Quadro, e: Expr | undefined): Valor {
    const t = f.dono!;
    if (t.biblioteca && !f.decl?.corpo) {
      const nat = this.nativos[assinaturaDe(f)] ?? this.nativos[`${t.nome}.init`];
      if (nat) return nat(undefined, args, this);
      return this.novoObjeto(t);
    }
    if (f.sintetizado === 'bruto') {
      const procurado = args[0];
      for (const nome of t.casos.keys()) {
        const c: Caso = { k: 'caso', tipo: t, nome, assoc: [] };
        if (iguaisV(this.valorBruto(c), procurado)) return c;
      }
      return NIL;
    }
    const obj = this.novoObjeto(t, q);
    if (f.sintetizado === 'membros') {
      f.params.forEach((p, k) => {
        const prop = this.propNoTipo(t, p.nome);
        const v = args[k];
        if (v === undefined) return;
        if (prop?.envoltorio === 'State') obj.campos.set(p.nome, { k: 'estado', v: copiar(v) });
        else if (prop?.envoltorio === 'Binding') obj.campos.set(p.nome, v);
        else obj.campos.set(p.nome, copiar(v));
      });
      return obj;
    }
    if (f.sintetizado === 'vazio' || !f.decl) return obj;
    const quadro: Quadro = { self: obj, tipo: t, arquivo: f.arquivo ?? q.arquivo };
    const r = this.chamarDecl(f.decl, args, this.globais, quadro);
    /* `init?` que devolve `nil`: o objeto não chega a existir. */
    if (f.falhavel && r === NIL) return NIL;
    void e;
    return quadro.self ?? obj;
  }

  retornaNil(i: Instr): boolean {
    if (i.k === 'retorne' && i.e?.k === 'nil') return true;
    if (i.k === 'guarda') return i.senao.some(x => this.retornaNil(x));
    if (i.k === 'se') return i.entao.some(x => this.retornaNil(x)) || (!!i.senao && this.retornaNil(i.senao));
    if (i.k === 'bloco') return i.corpo.some(x => this.retornaNil(x));
    return false;
  }

  novoObjeto(t: InfoDeTipo, q?: Quadro): Obj {
    const obj: Obj = { k: 'obj', tipo: t, campos: new Map(), id: proximoId++ };
    const cadeia: InfoDeTipo[] = [];
    for (let c: InfoDeTipo | undefined = t; c; c = c.mae ? this.analise.tipos.get(c.mae) : undefined) cadeia.unshift(c);
    for (const c of cadeia) {
      for (const p of c.props.values()) {
        if (!p.armazenada || p.estatica) continue;
        const d = p.decl;
        let v: Valor = NIL;
        if (d?.valor) v = copiar(this.expr(d.valor, this.globais, { arquivo: c.arquivo, self: obj, tipo: c }));
        if (p.envoltorio === 'State') obj.campos.set(p.nome, { k: 'estado', v });
        else if (p.envoltorio === 'AppStorage') obj.campos.set(p.nome, this.ligacaoDoDisco(d!, c, v));
        else if (p.envoltorio === 'Environment') {
          const arg = d?.atributos.find(x => x.nome === 'Environment')?.args[0]?.e;
          const parte = arg?.k === 'caminho' ? arg.partes[arg.partes.length - 1] : '';
          obj.campos.set(p.nome, this.ambiente ? { k: 'ligacao', ler: () => this.ambiente!(parte), escrever: () => {} } : v);
        }
        else if (p.envoltorio !== 'Binding' || d?.valor) obj.campos.set(p.nome, v);
      }
    }
    void q;
    return obj;
  }

  /**
   * \`@AppStorage("chave")\`: a propriedade lê e escreve no \`UserDefaults\`,
   * e escrever nela redesenha a tela, como um \`@State\` que sobrevive a
   * fechar o app. O valor da declaração é o que vale enquanto nada foi gravado.
   */
  private ligacaoDoDisco(d: DeclDeVar, c: InfoDeTipo, padrao: Valor): Ligacao {
    const a = d.atributos.find(x => x.nome === 'AppStorage');
    const chaveDoDisco = a?.args[0] ? String(this.expr(a.args[0].e, this.globais, { arquivo: c.arquivo })) : d.nome;
    return {
      k: 'ligacao',
      ler: () => (this.disco.has(chaveDoDisco) ? this.disco.get(chaveDoDisco)! : padrao),
      escrever: x => {
        this.disco.set(chaveDoDisco, copiar(x));
        this.aoMudar?.({ k: 'estado', v: x });
      },
    };
  }

  /* ── o texto ── */

  /**
   * O texto de um valor, como o `print` e a interpolação o escrevem. O tipo
   * estático, quando o analisador o sabe, diz se era opcional:
   * `Optional("Ana")` só se escreve assim porque alguém declarou `String?`.
   */
  descrever(v: Valor, t?: Tipo, dentro = false): string {
    if (t?.k === 'opc') {
      if (v === NIL) return 'nil';
      return `Optional(${this.descrever(v, t.t, true)})`;
    }
    if (v === NIL) return 'nil';
    if (typeof v === 'bigint') return v.toString();
    if (typeof v === 'number') {
      if (t?.k === 'nom' && t.nome === 'Int') return String(Math.trunc(v));
      return textoDoDouble(v);
    }
    if (typeof v === 'string') return dentro ? JSON.stringify(v) : v;
    if (typeof v === 'boolean') return String(v);
    const el = (k = 0): Tipo | undefined => (t?.k === 'nom' ? t.args[k] : undefined);
    switch (v.k) {
      case 'lista': return `[${v.itens.map(x => this.descrever(x, el(0), true)).join(', ')}]`;
      case 'conjunto': return `Set([${[...v.mapa.values()].map(x => this.descrever(x, el(0), true)).join(', ')}])`;
      case 'dic': return v.mapa.size ? `[${[...v.mapa.values()].map(([a, b]) => `${this.descrever(a, el(0), true)}: ${this.descrever(b, el(1), true)}`).join(', ')}]` : '[:]';
      case 'tupla': return `(${v.itens.map((x, i) => (v.rotulos[i] ? `${v.rotulos[i]}: ` : '') + this.descrever(x, t?.k === 'tupla' ? t.itens[i] : undefined, true)).join(', ')})`;
      case 'intervalo': return `${this.descrever(v.ini)}${v.fechado ? '...' : '..<'}${this.descrever(v.fim)}`;
      case 'fn': return '(Function)';
      case 'meta': return v.tipo.nome;
      case 'estado': return this.descrever(v.v, t, dentro);
      case 'ligacao': return `Binding<${t?.k === 'nom' ? 'T' : 'T'}>`;
      case 'caso': {
        const desc = this.descricaoPropria(v);
        if (desc !== null) return desc;
        const nome = dentro ? `${this.modulo}.${v.tipo.nome}.${v.nome}` : v.nome;
        if (!v.assoc.length) return nome;
        const c = v.tipo.casos.get(v.nome);
        return `${nome}(${v.assoc.map((x, i) => (c?.associados[i]?.rotulo ? `${c.associados[i].rotulo}: ` : '') + this.descrever(x, c?.associados[i]?.tipo, true)).join(', ')})`;
      }
      case 'obj': {
        const desc = this.descricaoPropria(v);
        if (desc !== null) return desc;
        if (v.tipo.biblioteca) {
          const nat = this.nativos[`${v.tipo.nome}.description`];
          if (nat) return String(nat(v, [], this));
        }
        if (v.tipo.tipo === 'class') return `${this.modulo}.${v.tipo.nome}`;
        const campos = [...v.tipo.props.values()].filter(p => p.armazenada && !p.estatica);
        const corpo = campos.map(p => {
          const x = v.campos.get(p.nome);
          if (x !== undefined && typeof x === 'object' && x !== null && x.k === 'estado') return `_${p.nome}: SwiftUI.State<${p.tipo.k === 'nom' ? p.tipo.nome : '?'}>(...)`;
          return `${p.nome}: ${this.descrever(x ?? NIL, p.tipo, true)}`;
        }).join(', ');
        return `${dentro ? `${this.modulo}.` : ''}${v.tipo.nome}(${corpo})`;
      }
    }
  }

  /** O `description` que o tipo escreveu, por `CustomStringConvertible`. */
  private descricaoPropria(v: Obj | Caso): string | null {
    if (!this.protocolosDe(v.tipo).includes('CustomStringConvertible') || v.tipo.biblioteca) return null;
    const p = this.propNoTipo(v.tipo, 'description');
    if (!p?.decl?.leitura) return null;
    return String(this.corpoComRetorno(p.decl.leitura, new Ambiente(this.globais), { self: v, tipo: v.tipo, arquivo: this.arquivoDe(v.tipo) }));
  }
}

/** O nome do módulo: `swiftc main.swift -o clube` chama o módulo de `clube`. */
export const MODULO = 'clube';

export function assinaturaDe(f: FuncInfo): string {
  const rotulos = f.params.map(p => `${p.rotulo ?? '_'}:`).join('');
  const dono = f.dono ? `${f.dono.nome}.` : '';
  return `${dono}${f.nome}(${rotulos})`;
}

export function comparar(a: Valor, b: Valor): number {
  if (typeof a === 'string' && typeof b === 'string') return a < b ? -1 : a > b ? 1 : 0;
  if (typeof a === 'boolean' || typeof b === 'boolean') return 0;
  const x = typeof a === 'bigint' ? Number(a) : a as number;
  const y = typeof b === 'bigint' ? Number(b) : b as number;
  return x < y ? -1 : x > y ? 1 : 0;
}

/* ── a biblioteca, rodando ── */

const lista = (itens: Valor[]): Lista => ({ k: 'lista', itens });
const L = (v: Valor | undefined) => v as Lista;
const F = (v: Valor) => v as Fn;
const vazio = (): Tupla => ({ k: 'tupla', itens: [], rotulos: [] });

function ordenar(ex: Executor, itens: Valor[], antes?: Fn): Valor[] {
  const r = [...itens];
  r.sort((a, b) => {
    if (antes) return antes.chamar([a, b]) ? -1 : antes.chamar([b, a]) ? 1 : 0;
    return comparar(a, b);
  });
  void ex;
  return r;
}

function numero(v: Valor): number { return typeof v === 'bigint' ? Number(v) : v as number; }

/* ── Foundation: dados, JSON, rede e disco ── */

const objetoDe = (ex: Executor, tipo: string, dados: Record<string, unknown>): Obj => {
  const o = ex.novoObjeto(ex.analise.tipos.get(tipo)!);
  o.dados = dados;
  return o;
};
const dadosDe = (texto: string, ex: Executor) => objetoDe(ex, 'Data', { texto });
const textoDosDados = (v: Valor) => String((v as Obj).dados?.texto ?? '');

/** O erro de decodificação, com a frase que o \`localizedDescription\` do Foundation escreve. */
const erroDeDecodificacao = (ex: Executor, faltou: boolean, detalhe: string) =>
  new Lancado(objetoDe(ex, 'DecodingError', {
    descricao: detalhe,
    frase: faltou ? 'The data couldn’t be read because it is missing.' : 'The data couldn’t be read because it isn’t in the correct format.',
  }), null, 0);

/** O JSON lido para o tipo pedido: o \`Decodable\` que o Swift escreve sozinho, pelo nome de cada propriedade. */
function deJson(j: unknown, t: Tipo, ex: Executor, caminho: string): Valor {
  if (t.k === 'opc') return j === null || j === undefined ? NIL : deJson(j, t.t, ex, caminho);
  if (j === undefined) throw erroDeDecodificacao(ex, true, `keyNotFound: ${caminho}`);
  if (j === null) throw erroDeDecodificacao(ex, true, `valueNotFound: ${caminho}`);
  if (t.k === 'dyn') return typeof j === 'string' || typeof j === 'boolean' ? j : typeof j === 'number' ? j : NIL;
  if (t.k === 'nom') {
    switch (t.nome) {
      case 'Int': if (typeof j === 'number' && Number.isInteger(j)) return BigInt(j); break;
      case 'Double': if (typeof j === 'number') return j; break;
      case 'String': if (typeof j === 'string') return j; break;
      case 'Bool': if (typeof j === 'boolean') return j; break;
      case 'Array': if (Array.isArray(j)) return lista(j.map((x, i) => deJson(x, t.args[0] ?? DYN_T, ex, `${caminho}[${i}]`))); break;
      default: {
        const info = ex.analise.tipos.get(t.nome);
        if (!info || typeof j !== 'object' || Array.isArray(j)) break;
        const o = ex.novoObjeto(info);
        for (const p of info.props.values()) {
          if (!p.armazenada || p.estatica) continue;
          o.campos.set(p.nome, deJson((j as Record<string, unknown>)[p.nome], p.tipo, ex, p.nome));
        }
        return o;
      }
    }
    throw erroDeDecodificacao(ex, false, `typeMismatch: ${caminho}`);
  }
  throw erroDeDecodificacao(ex, false, `typeMismatch: ${caminho}`);
}
const DYN_T: Tipo = { k: 'dyn' };

function paraJson(v: Valor): unknown {
  if (v === NIL) return null;
  if (typeof v === 'bigint') return Number(v);
  if (typeof v !== 'object' || v === null) return v;
  if (v.k === 'lista') return v.itens.map(paraJson);
  if (v.k === 'obj') return Object.fromEntries([...v.campos].map(([c, x]) => [c, paraJson(x)]));
  if (v.k === 'dic') return Object.fromEntries([...v.mapa.values()].map(([c, x]) => [String(c), paraJson(x)]));
  return null;
}

const NATIVOS_DO_FOUNDATION: Record<string, Nativo> = {
  'Data.count': s => BigInt(new TextEncoder().encode(textoDosDados(s!)).length),
  'Data.isEmpty': s => textoDosDados(s!).length === 0,
  'Data.description': s => `${new TextEncoder().encode(textoDosDados(s!)).length} bytes`,
  'String.init(data:encoding:)': (_s, [d]) => textoDosDados(d),
  'String.data(using:)': (s, _a, ex) => dadosDe(s as string, ex),
  'URL.init(string:)': (_s, [t], ex) => {
    const texto = t as string;
    if (!texto || /\s/.test(texto)) return NIL;
    return objetoDe(ex, 'URL', { texto });
  },
  'URL.absoluteString': s => String((s as Obj).dados?.texto ?? ''),
  'URL.description': s => String((s as Obj).dados?.texto ?? ''),
  'URLSession.shared': (_s, _a, ex) => objetoDe(ex, 'URLSession', {}),
  'URLSession.data(from:)': (_s, [u], ex) => {
    const endereco = String((u as Obj).dados?.texto ?? '');
    return ex.depois(ex.demoraDaRede, () => {
      if (ex.semRede) throw new Lancado(objetoDe(ex, 'URLError', { codigo: 'notConnectedToInternet' }), null, 0);
      const r = respostaDaBrasilApi(endereco);
      if (!r) throw new Lancado(objetoDe(ex, 'URLError', { codigo: 'cannotFindHost' }), null, 0);
      const resposta = objetoDe(ex, 'HTTPURLResponse', { status: r.status });
      return { k: 'tupla', itens: [dadosDe(typeof r.corpo === 'string' ? r.corpo : JSON.stringify(r.corpo), ex), resposta], rotulos: [null, null] };
    }) as unknown as Valor;
  },
  'HTTPURLResponse.statusCode': s => BigInt(Number((s as Obj).dados?.status ?? 200)),
  'URLError.code': (s, _a, ex) => {
    const t = ex.analise.tipos.get('URLError.Code')!;
    return { k: 'caso', tipo: t, nome: String((s as Obj).dados?.codigo), assoc: [] };
  },
  'URLError.description': s => `URLError(${String((s as Obj).dados?.codigo)})`,
  'Error.localizedDescription': (s, _a, ex) => {
    if (s && typeof s === 'object' && s.k === 'obj') {
      const d = s.dados ?? {};
      if (s.tipo.nome === 'URLError') {
        return ({
          notConnectedToInternet: 'The Internet connection appears to be offline.',
          timedOut: 'The request timed out.',
          cannotFindHost: 'A server with the specified hostname could not be found.',
          badServerResponse: 'The server returned a bad response.',
        } as Record<string, string>)[String(d.codigo)] ?? 'The operation couldn’t be completed.';
      }
      if (s.tipo.nome === 'DecodingError') return String(d.frase);
    }
    if (s && typeof s === 'object' && s.k === 'caso') {
      const i = [...s.tipo.casos.keys()].indexOf(s.nome);
      return `The operation couldn’t be completed. (${ex.modulo}.${s.tipo.nome} error ${i}.)`;
    }
    return 'The operation couldn’t be completed.';
  },
  'DecodingError.description': s => String((s as Obj).dados?.descricao ?? ''),
  'JSONDecoder.init()': (_s, _a, ex) => objetoDe(ex, 'JSONDecoder', {}),
  'JSONEncoder.init()': (_s, _a, ex) => objetoDe(ex, 'JSONEncoder', {}),
  'JSONDecoder.decode(_:from:)': (_s, [, d], ex) => {
    const c = ex.chamadaAtual ? ex.analise.chamadas.get(ex.chamadaAtual as Extract<Expr, { k: 'chamada' }>) : undefined;
    const arg = c?.args[0];
    const meta = arg && !Array.isArray(arg) ? ex.tipoDaExpr(arg) : undefined;
    const alvo: Tipo = meta?.k === 'meta' ? meta.t : DYN_T;
    let j: unknown;
    try { j = JSON.parse(textoDosDados(d)); } catch { throw erroDeDecodificacao(ex, false, 'dataCorrupted'); }
    return deJson(j, alvo, ex, '');
  },
  'JSONEncoder.encode(_:)': (_s, [v], ex) => dadosDe(JSON.stringify(paraJson(v)), ex),
  'UserDefaults.standard': (_s, _a, ex) => objetoDe(ex, 'UserDefaults', {}),
  'UserDefaults.set(_:forKey:)': (_s, [v, k], ex) => {
    if (v === NIL) ex.disco.delete(k as string); else ex.disco.set(k as string, copiar(v));
    return vazio();
  },
  'UserDefaults.string(forKey:)': (_s, [k], ex) => { const v = ex.disco.get(k as string); return typeof v === 'string' ? v : NIL; },
  'UserDefaults.integer(forKey:)': (_s, [k], ex) => { const v = ex.disco.get(k as string); return typeof v === 'bigint' ? v : 0n; },
  'UserDefaults.bool(forKey:)': (_s, [k], ex) => ex.disco.get(k as string) === true,
  'UserDefaults.double(forKey:)': (_s, [k], ex) => { const v = ex.disco.get(k as string); return typeof v === 'number' ? v : typeof v === 'bigint' ? Number(v) : 0; },
  'UserDefaults.stringArray(forKey:)': (_s, [k], ex) => {
    const v = ex.disco.get(k as string);
    return v && typeof v === 'object' && v.k === 'lista' && v.itens.every(x => typeof x === 'string') ? copiar(v) : NIL;
  },
  'UserDefaults.data(forKey:)': (_s, [k], ex) => { const v = ex.disco.get(k as string); return v && typeof v === 'object' && v.k === 'obj' && v.tipo.nome === 'Data' ? v : NIL; },
  'UserDefaults.removeObject(forKey:)': (_s, [k], ex) => { ex.disco.delete(k as string); return vazio(); },
  'Task.init(operation:)': (_s, [op], ex) => {
    ex.emSeguida(() => {
      const r = F(op).chamar([]);
      if (r instanceof Futuro) ex.tarefa(r);
    });
    return objetoDe(ex, 'Task', {});
  },
  'Task.cancel()': () => vazio(),
  'Task.sleep(nanoseconds:)': (_s, [n], ex) => ex.depois(Number(n as bigint) / 1e6, () => vazio()) as unknown as Valor,
  'Task.sleep(for:)': (_s, [d], ex) => ex.depois(Number(d), () => vazio()) as unknown as Valor,
  'Duration.seconds(_:)': (_s, [n]) => Number(n as bigint) * 1000,
  'Duration.milliseconds(_:)': (_s, [n]) => Number(n as bigint),
};

const NATIVOS_DA_BIBLIOTECA: Record<string, Nativo> = {
  ...NATIVOS_DO_FOUNDATION,
  /* globais */
  'print(_:separator:terminator:)': (_s, [itens, sep, fim], ex) => {
    const tipos = ex.tiposDoPrint ?? [];
    ex.escrever(L(itens).itens.map((v, i) => ex.descrever(v, tipos[i])).join(sep as string) + (fim as string));
    return vazio();
  },
  'readLine()': (_s, _a, ex) => ex.lerLinha(),
  'max(_:_:)': (_s, [a, b]) => (comparar(a!, b!) >= 0 ? a! : b!),
  'min(_:_:)': (_s, [a, b]) => (comparar(a!, b!) <= 0 ? a! : b!),
  'abs(_:)': (_s, [a]) => (typeof a === 'bigint' ? (a < 0n ? -a : a) : Math.abs(a as number)),
  'fatalError(_:)': (_s, [m]) => { throw new Falha(`Fatal error${m ? `: ${String(m)}` : ''}`, '?', 0); },
  'precondition(_:_:)': (_s, [c, m]) => { if (!c) throw new Falha(`Precondition failed${m ? `: ${String(m)}` : ''}`, '?', 0); return vazio(); },
  'assert(_:_:)': (_s, [c, m]) => { if (!c) throw new Falha(`Assertion failed${m ? `: ${String(m)}` : ''}`, '?', 0); return vazio(); },

  /* Int */
  'Int.init(_:)': (_s, [v]) => {
    if (typeof v === 'string') return /^[+-]?\d+$/.test(v) ? BigInt(v) : NIL;
    if (typeof v === 'number') {
      if (!Number.isFinite(v)) throw new Falha('Fatal error: Double value cannot be converted to Int because it is either infinite or NaN', null, 0);
      return BigInt(Math.trunc(v));
    }
    return v;
  },
  'Int.description': s => String(s),
  'Int.isMultiple(of:)': (s, [o]) => (o === 0n ? s === 0n : (s as bigint) % (o as bigint) === 0n),
  'Int.max': () => MAX_INT,
  'Int.min': () => MIN_INT,
  'Int.random(in:)': (_s, [r]) => {
    const i = r as Intervalo;
    const a = Number(i.ini);
    const b = Number(i.fim) - (i.fechado ? 0 : 1);
    return BigInt(a + Math.floor(Math.random() * (b - a + 1)));
  },

  /* Double */
  'Double.init(_:)': (_s, [v]) => {
    if (typeof v === 'string') return /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(v) ? Number(v) : NIL;
    return numero(v);
  },
  'Double.description': s => textoDoDouble(s as number),
  'Double.rounded()': s => { const n = s as number; return n < 0 ? -Math.round(-n) : Math.round(n); },
  'Double.pi': () => Math.PI,
  'Double.infinity': () => Infinity,
  'Double.random(in:)': (_s, [r]) => { const i = r as Intervalo; return numero(i.ini) + Math.random() * (numero(i.fim) - numero(i.ini)); },

  /* Bool */
  'Bool.init(_:)': (_s, [v]) => v,
  'Bool.description': s => String(s),
  'Bool.toggle()': () => vazio(),
  'Bool.random()': () => Math.random() < 0.5,

  /* Character */
  'Character.init(_:)': (_s, [v]) => v,
  'Character.description': s => s as string,
  'Character.isLetter': s => /\p{L}/u.test(s as string),
  'Character.isNumber': s => /\p{N}/u.test(s as string),
  'Character.isUppercase': s => /\p{Lu}/u.test(s as string),
  'Character.uppercased()': s => (s as string).toUpperCase(),
  'Character.lowercased()': s => (s as string).toLowerCase(),

  /* String */
  'String.init()': () => '',
  'String.init(_:)': (_s, [v], ex) => ex.descrever(v),
  'String.init(describing:)': (_s, [v], ex) => ex.descrever(v),
  'String.init(repeating:count:)': (_s, [t, n]) => (t as string).repeat(Number(n)),
  'String.count': s => BigInt([...(s as string)].length),
  'String.isEmpty': s => (s as string).length === 0,
  'String.description': s => s as string,
  'String.first': s => [...(s as string)][0] ?? NIL,
  'String.last': s => { const l = [...(s as string)]; return l.length ? l[l.length - 1] : NIL; },
  'String.uppercased()': s => (s as string).toUpperCase(),
  'String.lowercased()': s => (s as string).toLowerCase(),
  'String.hasPrefix(_:)': (s, [p]) => (s as string).startsWith(p as string),
  'String.hasSuffix(_:)': (s, [p]) => (s as string).endsWith(p as string),
  'String.contains(_:)': (s, [p]) => (s as string).includes(p as string),
  'String.reversed()': s => lista([...(s as string)].reverse()),
  'String.split(separator:)': (s, [c]) => lista((s as string).split(c as string).filter(x => x.length)),
  'String.append(_:)': () => vazio(),

  /* Array */
  'Array.init()': () => lista([]),
  'Array.init(repeating:count:)': (_s, [v, n]) => lista(Array.from({ length: Number(n) }, () => copiar(v))),
  'Array.count': s => BigInt(L(s).itens.length),
  'Array.isEmpty': s => L(s).itens.length === 0,
  'Array.first': s => L(s).itens[0] ?? NIL,
  'Array.last': s => { const l = L(s).itens; return l.length ? l[l.length - 1] : NIL; },
  'Array.indices': s => ({ k: 'intervalo', ini: 0n, fim: BigInt(L(s).itens.length), fechado: false }),
  'Array.description': (s, _a, ex) => ex.descrever(s!),
  'Array.append(_:)': (s, [v]) => { L(s).itens.push(copiar(v)); return vazio(); },
  'Array.append(contentsOf:)': (s, [v]) => { L(s).itens.push(...L(v).itens.map(copiar)); return vazio(); },
  'Array.insert(_:at:)': (s, [v, i]) => {
    const n = Number(i);
    if (n < 0 || n > L(s).itens.length) throw new Falha('Fatal error: Array index is out of range', null, 0);
    L(s).itens.splice(n, 0, copiar(v));
    return vazio();
  },
  'Array.remove(at:)': (s, [i]) => {
    const n = Number(i);
    if (n < 0 || n >= L(s).itens.length) throw new Falha('Fatal error: Index out of range', null, 0);
    return L(s).itens.splice(n, 1)[0];
  },
  'Array.removeFirst()': s => { if (!L(s).itens.length) throw new Falha("Can't remove first element from an empty collection", null, 0); return L(s).itens.shift()!; },
  'Array.removeLast()': s => { if (!L(s).itens.length) throw new Falha("Can't remove last element from an empty collection", null, 0); return L(s).itens.pop()!; },
  'Array.removeAll()': s => { L(s).itens.length = 0; return vazio(); },
  'Array.removeAll(where:)': (s, [f]) => { L(s).itens = L(s).itens.filter(x => !F(f).chamar([x])); return vazio(); },
  'Array.sort()': (s, _a, ex) => { L(s).itens = ordenar(ex, L(s).itens); return vazio(); },
  'Array.sort(by:)': (s, [f], ex) => { L(s).itens = ordenar(ex, L(s).itens, F(f)); return vazio(); },
  'Array.contains(_:)': (s, [v]) => L(s).itens.some(x => iguaisV(x, v)),
  'Array.contains(where:)': (s, [f]) => L(s).itens.some(x => !!F(f).chamar([x])),
  'Array.allSatisfy(_:)': (s, [f]) => L(s).itens.every(x => !!F(f).chamar([x])),
  'Array.first(where:)': (s, [f]) => L(s).itens.find(x => !!F(f).chamar([x])) ?? NIL,
  'Array.firstIndex(of:)': (s, [v]) => { const i = L(s).itens.findIndex(x => iguaisV(x, v)); return i < 0 ? NIL : BigInt(i); },
  'Array.firstIndex(where:)': (s, [f]) => { const i = L(s).itens.findIndex(x => !!F(f).chamar([x])); return i < 0 ? NIL : BigInt(i); },
  'Array.map(_:)': (s, [f]) => lista(L(s).itens.map(x => copiar(F(f).chamar([x])))),
  'Array.compactMap(_:)': (s, [f]) => lista(L(s).itens.map(x => F(f).chamar([x])).filter(x => x !== NIL)),
  'Array.filter(_:)': (s, [f]) => lista(L(s).itens.filter(x => !!F(f).chamar([x])).map(copiar)),
  'Array.reduce(_:_:)': (s, [ini, f]) => L(s).itens.reduce((acc, x) => F(f!).chamar([acc, x]), ini!),
  'Array.forEach(_:)': (s, [f]) => { for (const x of [...L(s).itens]) F(f).chamar([x]); return vazio(); },
  'Array.sorted()': (s, _a, ex) => lista(ordenar(ex, L(s).itens).map(copiar)),
  'Array.sorted(by:)': (s, [f], ex) => lista(ordenar(ex, L(s).itens, F(f)).map(copiar)),
  'Array.reversed()': s => lista([...L(s).itens].reverse().map(copiar)),
  'Array.max()': s => L(s).itens.reduce<Valor>((m, x) => (m === NIL || comparar(x, m) > 0 ? x : m), NIL),
  'Array.max(by:)': (s, [f]) => L(s).itens.reduce<Valor>((m, x) => (m === NIL || F(f!).chamar([m, x]) ? x : m), NIL),
  'Array.min(by:)': (s, [f]) => L(s).itens.reduce<Valor>((m, x) => (m === NIL || F(f!).chamar([x, m]) ? x : m), NIL),
  'Array.min()': s => L(s).itens.reduce<Valor>((m, x) => (m === NIL || comparar(x, m) < 0 ? x : m), NIL),
  'Array.enumerated()': s => lista(L(s).itens.map((x, i) => ({ k: 'tupla', itens: [BigInt(i), x], rotulos: ['offset', 'element'] }) as Tupla)),
  'Array.joined(separator:)': (s, [sep]) => L(s).itens.join(sep as string),
  'Array.prefix(_:)': (s, [n]) => lista(L(s).itens.slice(0, Number(n)).map(copiar)),
  'Array.shuffled()': s => lista([...L(s).itens].sort(() => Math.random() - 0.5)),
  'Array.randomElement()': s => (L(s).itens.length ? L(s).itens[Math.floor(Math.random() * L(s).itens.length)] : NIL),

  /* Dictionary */
  'Dictionary.init()': () => ({ k: 'dic', mapa: new Map() }),
  'Dictionary.count': s => BigInt((s as Dic).mapa.size),
  'Dictionary.isEmpty': s => (s as Dic).mapa.size === 0,
  'Dictionary.keys': s => lista([...(s as Dic).mapa.values()].map(([k]) => k)),
  'Dictionary.values': s => lista([...(s as Dic).mapa.values()].map(([, v]) => v)),
  'Dictionary.description': (s, _a, ex) => ex.descrever(s!),
  'Dictionary.removeValue(forKey:)': (s, [c]) => { const v = (s as Dic).mapa.get(chave(c)); (s as Dic).mapa.delete(chave(c)); return v ? v[1] : NIL; },
  'Dictionary.updateValue(_:forKey:)': (s, [v, c]) => { const velho = (s as Dic).mapa.get(chave(c)); (s as Dic).mapa.set(chave(c), [c, copiar(v)]); return velho ? velho[1] : NIL; },
  'Dictionary.removeAll()': s => { (s as Dic).mapa.clear(); return vazio(); },
  'Dictionary.sorted(by:)': (s, [f], ex) => lista(ordenar(ex, [...(s as Dic).mapa.values()].map(([k, v]) => ({ k: 'tupla', itens: [k, v], rotulos: ['key', 'value'] }) as Tupla), F(f))),
  'Dictionary.mapValues(_:)': (s, [f]) => ({ k: 'dic', mapa: new Map([...(s as Dic).mapa].map(([c, [k, v]]) => [c, [k, F(f).chamar([v])]])) }),
  'Dictionary.filter(_:)': (s, [f]) => ({ k: 'dic', mapa: new Map([...(s as Dic).mapa].filter(([, [k, v]]) => !!F(f).chamar([{ k: 'tupla', itens: [k, v], rotulos: ['key', 'value'] }]))) }),

  /* Set */
  'Set.init()': () => ({ k: 'conjunto', mapa: new Map() }),
  'Set.init(_:)': (_s, [l]) => ({ k: 'conjunto', mapa: new Map(L(l).itens.map(x => [chave(x), x])) }),
  'Set.count': s => BigInt((s as Conjunto).mapa.size),
  'Set.isEmpty': s => (s as Conjunto).mapa.size === 0,
  'Set.insert(_:)': (s, [v]) => { const tinha = (s as Conjunto).mapa.has(chave(v)); (s as Conjunto).mapa.set(chave(v), v); return { k: 'tupla', itens: [!tinha, v], rotulos: ['inserted', 'memberAfterInsert'] }; },
  'Set.remove(_:)': (s, [v]) => { const tinha = (s as Conjunto).mapa.get(chave(v)); (s as Conjunto).mapa.delete(chave(v)); return tinha ?? NIL; },
  'Set.contains(_:)': (s, [v]) => (s as Conjunto).mapa.has(chave(v)),
  'Set.sorted()': (s, _a, ex) => lista(ordenar(ex, [...(s as Conjunto).mapa.values()])),

  /* intervalos */
  'ClosedRange.lowerBound': s => (s as Intervalo).ini,
  'ClosedRange.upperBound': s => (s as Intervalo).fim,
  'ClosedRange.count': s => BigInt(Number((s as Intervalo).fim) - Number((s as Intervalo).ini) + 1),
  'ClosedRange.contains(_:)': (s, [v]) => numero(v) >= numero((s as Intervalo).ini) && numero(v) <= numero((s as Intervalo).fim),
  'ClosedRange.map(_:)': (s, [f], ex) => lista(ex.iterar(s!).map(x => F(f).chamar([x]))),
  'ClosedRange.reversed()': (s, _a, ex) => lista(ex.iterar(s!).reverse()),
  'Range.lowerBound': s => (s as Intervalo).ini,
  'Range.upperBound': s => (s as Intervalo).fim,
  'Range.count': s => BigInt(Math.max(0, Number((s as Intervalo).fim) - Number((s as Intervalo).ini))),
  'Range.contains(_:)': (s, [v]) => numero(v) >= numero((s as Intervalo).ini) && numero(v) < numero((s as Intervalo).fim),
  'Range.map(_:)': (s, [f], ex) => lista(ex.iterar(s!).map(x => F(f).chamar([x]))),
  'Range.reversed()': (s, _a, ex) => lista(ex.iterar(s!).reverse()),

  'ClosedRange.filter(_:)': (s, [f], ex) => lista(ex.iterar(s!).filter(x => !!F(f!).chamar([x]))),
  'ClosedRange.max(by:)': (s, [f], ex) => ex.iterar(s!).reduce<Valor>((m, x) => (m === NIL || F(f!).chamar([m, x]) ? x : m), NIL),
  'ClosedRange.min(by:)': (s, [f], ex) => ex.iterar(s!).reduce<Valor>((m, x) => (m === NIL || F(f!).chamar([x, m]) ? x : m), NIL),
  'Range.filter(_:)': (s, [f], ex) => lista(ex.iterar(s!).filter(x => !!F(f!).chamar([x]))),
  'Range.max(by:)': (s, [f], ex) => ex.iterar(s!).reduce<Valor>((m, x) => (m === NIL || F(f!).chamar([m, x]) ? x : m), NIL),
  'Range.min(by:)': (s, [f], ex) => ex.iterar(s!).reduce<Valor>((m, x) => (m === NIL || F(f!).chamar([x, m]) ? x : m), NIL),
  'UUID.init()': (_s, _a, ex) => {
    const t = ex.analise.tipos.get('UUID')!;
    const o = ex.novoObjeto(t);
    o.dados = { uuid: 'E621E1F8-C36C-495A-93FC-0C247A3E6E5F'.replace(/.$/, String(proximoId++ % 10)) };
    return o;
  },
  'UUID.uuidString': s => String((s as Obj).dados?.uuid ?? ''),
  'UUID.description': s => String((s as Obj).dados?.uuid ?? ''),
};

/*
  Os mutantes de tipos-valor primitivos (`toggle`, `append` de `String`) não
  mudam no lugar — um `bigint` e uma `string` não têm lugar. O executor os
  trata na chamada, pelo lugar do receptor.
*/
export const MUTANTES_PRIMITIVOS: Record<string, (v: Valor, args: Valor[]) => Valor> = {
  'Bool.toggle()': v => !v,
  'String.append(_:)': (v, [o]) => (v as string) + (o as string),
};

export { semOpcional };
