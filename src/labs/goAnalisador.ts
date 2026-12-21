import type { ArquivoGo, Bloco, Expr, FuncDecl, Instr, Lugar, TipoSint } from './goSintaxe';
import { textoDe } from './goSintaxe';
import type { DiagnosticoGo } from './goLexico';
import {
  ANY, B, BOOL, ERROR, INVALIDO, INT, NIL, STRING, BYTE, RUNE, FLOAT64, nomeado, identicos, padrao, subjacente,
  ehSemTipo, ehInterface, textoDoTipo, ehBool, ehInteiro, faltaParaImplementar, metodosDe,
  type Tipo, type TipoFunc, type MetodoGo,
} from './goTipos';
import { verificarExpr, atribuivel, converterSemTipo, descreverOperando, type Operando } from './goAnalisadorExpr';

/**
 * A verificação de tipos do simulador de Go, com as mensagens do `go build`.
 *
 * O compilador do Go acha os erros na ordem em que lê, guarda os dez
 * primeiros, ordena por linha e escreve "too many errors" no lugar do décimo
 * primeiro, com a posição do décimo. Variável declarada e nunca lida é erro,
 * e não aviso — é a regra do Go que mais surpreende quem vem do C —, e ela só
 * se acha no fim do corpo da função, depois do resto: é por isso que, numa
 * função cheia de erros, ela pode ficar de fora dos dez.
 *
 * O que a verificação deixa para o executor são anotações: o tipo de cada
 * expressão, o valor de cada constante, a que declaração cada nome se refere
 * e onde um valor entra numa interface — é aí que ele passa a carregar o
 * tipo dinâmico, que o `%T` e o `switch x.(type)` leem.
 */

export type ValorConst =
  | { k: 'int'; v: bigint }
  /** O valor exato, como fração, quando se sabe: é o que faz 0.1 + 0.2 ser 0.3 numa constante. */
  | { k: 'float'; v: number; r?: [bigint, bigint] }
  | { k: 'str'; v: string }
  | { k: 'bool'; v: boolean };

export interface ObjVar { k: 'var'; nome: string; tipo: Tipo; p: Lugar; arq: string; usado: boolean; fn: FuncInfo | null; slot: number; global?: boolean; pacote: string; id: number }
export interface ObjConst { k: 'const'; nome: string; tipo: Tipo; valor: ValorConst | null; p: Lugar; usado: boolean }
export interface ObjTipo { k: 'tipo'; nome: string; tipo: Tipo; p: Lugar }
export interface ObjFunc { k: 'func'; nome: string; tipo: TipoFunc; info: FuncInfo | null; pacote: string; nativo?: string; p: Lugar }
export interface ObjPacote { k: 'pacote'; nome: string; pkg: Pacote; p: Lugar; usado: boolean; caminho: string; alias: string | null; arq: string }
export interface ObjEmbutida { k: 'embutida'; nome: string }
export interface ObjNil { k: 'nil' }
export type Obj = ObjVar | ObjConst | ObjTipo | ObjFunc | ObjPacote | ObjEmbutida | ObjNil;

export interface FuncInfo {
  /** O nome que o runtime escreve na pilha: main.main, main.(*Unidade).Somar, main.main.func1. */
  nomeRuntime: string;
  decl: FuncDecl | (Expr & { k: 'funclit' });
  tipo: TipoFunc;
  nSlots: number;
  params: (ObjVar | null)[];
  resultados: (ObjVar | null)[];
  receptor: ObjVar | null;
  /** As variáveis de fora que a função literal lê: o executor as captura ao criá-la. */
  livres: Set<ObjVar>;
  pai: FuncInfo | null;
  pacote: string;
  arq: string;
  nFilhas: number;
  nativo?: string;
  /** Da biblioteca: o executor não a põe na pilha de quem estuda. */
  biblioteca?: boolean;
}

export interface Pacote {
  nome: string;
  caminho: string;
  escopo: Escopo;
  biblioteca: boolean;
  /** As variáveis do pacote na ordem em que se iniciam, com o valor de cada uma. */
  globais: { objs: (ObjVar | null)[]; valores: Expr[]; p: Lugar; arq: string }[];
  funcs: FuncInfo[];
  init: FuncInfo[];
}

export class Escopo {
  nomes = new Map<string, Obj>();
  constructor(public pai: Escopo | null, public fn: FuncInfo | null = null) {}
  achar(nome: string): Obj | undefined {
    const o = this.nomes.get(nome);
    if (o) return o;
    return this.pai?.achar(nome);
  }
}

export type Selecao =
  | { k: 'campo'; caminho: number[]; ptrs: boolean[] }
  | { k: 'metodo'; metodo: MetodoGo; caminho: number[]; ptrs: boolean[]; receptor: Tipo; iface: boolean; tipoDono: Tipo }
  | { k: 'pacote'; obj: Obj };

export type Chamada =
  | { k: 'conversao'; para: Tipo }
  | { k: 'embutida'; nome: string }
  | { k: 'funcao' }
  | { k: 'metodo' };

export interface Anotacoes {
  tipos: Map<Expr, Tipo>;
  consts: Map<Expr, ValorConst>;
  refs: Map<Expr, Obj>;
  /** O valor entra numa interface aqui: passa a carregar o tipo de onde veio. */
  caixas: Map<Expr, Tipo>;
  selecoes: Map<Expr, Selecao>;
  chamadas: Map<Expr, Chamada>;
  funcs: Map<FuncDecl | Expr, FuncInfo>;
  /** Variáveis que cada instrução declara (curta, var, range, typeswitch por caso). */
  declaradas: Map<Instr | object, (ObjVar | null)[]>;
  /** As expressões que podem esperar: chamada a função do programa, canal, select. */
  bloqueiam: Set<Expr>;
  /** O `x, ok :=` de mapa, de asserção e de canal. */
  virgulaOk: Set<Expr>;
  /** O tipo de cada caso do `switch x.(type)`, quando é um só (é o tipo da variável). */
  tiposDeCaso: Map<object, Tipo | null>;
  /** Todos os tipos de cada caso, para o executor comparar. */
  tiposDosCasos: Map<object, (Tipo | null)[]>;
}

export interface AnaliseGo {
  diags: DiagnosticoGo[];
  ok: boolean;
  pacotes: Pacote[];
  principal: Pacote | null;
  anot: Anotacoes;
}

export function novasAnotacoes(): Anotacoes {
  return {
    tipos: new Map(), consts: new Map(), refs: new Map(), caixas: new Map(), selecoes: new Map(),
    chamadas: new Map(), funcs: new Map(), declaradas: new Map(), bloqueiam: new Set(), virgulaOk: new Set(),
    tiposDeCaso: new Map(), tiposDosCasos: new Map(),
  };
}

let proximoIdDeVar = 1;

export const UNIVERSO = (() => {
  const e = new Escopo(null);
  const tipo = (n: string, t: Tipo) => e.nomes.set(n, { k: 'tipo', nome: n, tipo: t, p: { lin: 0, col: 0 } });
  for (const n of ['bool', 'string', 'int', 'int8', 'int16', 'int32', 'int64', 'uint', 'uint8', 'uint16', 'uint32', 'uint64', 'uintptr', 'float32', 'float64'] as const) tipo(n, B(n));
  tipo('byte', BYTE);
  tipo('rune', RUNE);
  tipo('error', ERROR);
  tipo('any', ANY);
  e.nomes.set('true', { k: 'const', nome: 'true', tipo: B('untyped bool'), valor: { k: 'bool', v: true }, p: { lin: 0, col: 0 }, usado: true });
  e.nomes.set('false', { k: 'const', nome: 'false', tipo: B('untyped bool'), valor: { k: 'bool', v: false }, p: { lin: 0, col: 0 }, usado: true });
  e.nomes.set('nil', { k: 'nil' });
  for (const n of ['len', 'cap', 'append', 'make', 'new', 'delete', 'copy', 'panic', 'recover', 'print', 'println', 'close', 'min', 'max', 'clear']) e.nomes.set(n, { k: 'embutida', nome: n });
  return e;
})();

/**
 * O contexto da verificação: o pacote, a função em que se está, os erros já
 * achados e as anotações. As expressões moram em `goAnalisadorExpr.ts`.
 */
export class Verificador {
  diags: DiagnosticoGo[] = [];
  fn: FuncInfo | null = null;
  /** Os resultados da função em que se está, para o `return`. */
  resultados: Tipo[] = [];
  iota: number | null = null;
  pacote!: Pacote;
  arq = '';
  /** Quantas variáveis de outras funções cada função literal captura. */
  constructor(public anot: Anotacoes, public pacotes: Map<string, Pacote>) {}

  erro(p: Lugar, msg: string) {
    this.diags.push({ arq: this.arq, lin: p.lin, col: p.col, msg });
  }

  novaVar(nome: string, tipo: Tipo, p: Lugar, global = false): ObjVar {
    const fn = global ? null : this.fn;
    const o: ObjVar = { k: 'var', nome, tipo, p, arq: this.arq, usado: false, fn, slot: fn ? fn.nSlots++ : -1, global, pacote: this.pacote.nome, id: proximoIdDeVar++ };
    return o;
  }

  declarar(esc: Escopo, nome: string, o: Obj, p: Lugar) {
    if (nome === '_') return;
    const antes = esc.nomes.get(nome);
    if (antes && !(antes.k === 'pacote')) {
      this.erro(p, `${nome} redeclared in this block`);
      return;
    }
    esc.nomes.set(nome, o);
  }

  // ---------- tipos escritos ----------

  tipoDe(ts: TipoSint, esc: Escopo): Tipo {
    switch (ts.k) {
      case 'nome': {
        if (ts.pacote) {
          const po = esc.achar(ts.pacote);
          if (!po) { this.erro(ts.p, `undefined: ${ts.pacote}`); return INVALIDO; }
          if (po.k !== 'pacote') { this.erro(ts.p, `${ts.pacote}.${ts.nome} is not a type`); return INVALIDO; }
          po.usado = true;
          const o = po.pkg.escopo.nomes.get(ts.nome);
          if (!o || !exportado(ts.nome)) { this.erro(ts.p, `undefined: ${ts.pacote}.${ts.nome}`); return INVALIDO; }
          if (o.k !== 'tipo') { this.erro(ts.p, `${ts.pacote}.${ts.nome} is not a type`); return INVALIDO; }
          return o.tipo;
        }
        const o = esc.achar(ts.nome);
        if (!o) { this.erro(ts.p, `undefined: ${ts.nome}`); return INVALIDO; }
        if (o.k !== 'tipo') { this.erro(ts.p, `${ts.nome} is not a type`); return INVALIDO; }
        return o.tipo;
      }
      case 'ptr': return { k: 'ptr', el: this.tipoDe(ts.el, esc) };
      case 'slice': return { k: 'slice', el: this.tipoDe(ts.el, esc) };
      case 'array': {
        let tam = 0;
        if (ts.tam) {
          const op = verificarExpr(this, ts.tam, esc);
          const v = op.val;
          if (!v || v.k !== 'int') this.erro(ts.tam.p, `array length ${textoDe(ts.tam)} (${descreverOperando(this, op, ts.tam).replace(/^.*?\(/, '').replace(/\)$/, '')}) must be constant`);
          else tam = Number(v.v);
        }
        return { k: 'array', tam, el: this.tipoDe(ts.el, esc) };
      }
      case 'map': return { k: 'map', chave: this.tipoDe(ts.chave, esc), val: this.tipoDe(ts.val, esc) };
      case 'chan': return { k: 'chan', dir: ts.dir, el: this.tipoDe(ts.el, esc) };
      case 'func': return this.assinaturaDe(ts, esc);
      case 'struct': {
        const campos = ts.campos.map(c => ({ nome: c.nome, tipo: this.tipoDe(c.tipo, esc), embutido: c.embutido, tag: c.tag }));
        return { k: 'struct', campos };
      }
      case 'interface': {
        const metodos = new Map<string, TipoFunc>();
        for (const e of ts.embutidos) {
          const t = subjacente(this.tipoDe(e, esc));
          if (t.k === 'interface') for (const [n, f] of t.metodos) metodos.set(n, f);
        }
        for (const m of ts.metodos) metodos.set(m.nome, this.assinaturaDe(m.tipo, esc));
        return { k: 'interface', metodos };
      }
    }
  }

  assinaturaDe(ts: TipoSint & { k: 'func' }, esc: Escopo): TipoFunc {
    const params = ts.params.map((p, i) => {
      const t = this.tipoDe(p.tipo, esc);
      return ts.variadico && i === ts.params.length - 1 ? { k: 'slice', el: t } as Tipo : t;
    });
    return {
      k: 'func', params, resultados: ts.resultados.map(r => this.tipoDe(r.tipo, esc)), variadico: ts.variadico,
      nomesParams: ts.params.map(p => p.nome),
    };
  }
}

export function exportado(nome: string): boolean {
  return /^\p{Lu}/u.test(nome);
}

/** Lê um pacote inteiro: os arquivos já analisados sintaticamente, e os pacotes importados. */
export function verificarPacote(v: Verificador, nome: string, caminho: string, arquivos: ArquivoGo[], biblioteca: boolean): Pacote {
  const pkg: Pacote = { nome, caminho, escopo: new Escopo(UNIVERSO), biblioteca, globais: [], funcs: [], init: [] };
  v.pacote = pkg;
  const esc = pkg.escopo;
  // Cada arquivo tem o seu escopo de imports, pendurado no escopo do pacote.
  const escDoArq = new Map<ArquivoGo, Escopo>();
  const importsDoArq = new Map<ArquivoGo, ObjPacote[]>();
  for (const a of arquivos) {
    v.arq = a.arq;
    const ea = new Escopo(esc);
    const lista: ObjPacote[] = [];
    for (const im of a.imports) {
      const alvo = v.pacotes.get(im.caminho);
      if (!alvo) {
        v.erro(im.p, `package ${im.caminho} is not in std`);
        continue;
      }
      const n = im.nome ?? alvo.nome;
      const o: ObjPacote = { k: 'pacote', nome: n, pkg: alvo, p: im.p, usado: false, caminho: im.caminho, alias: im.nome, arq: a.arq };
      if (n === '_') continue;
      if (ea.nomes.has(n)) { v.erro(im.p, `${n} redeclared in this block`); continue; }
      ea.nomes.set(n, o);
      lista.push(o);
    }
    escDoArq.set(a, ea);
    importsDoArq.set(a, lista);
  }

  // 1. os nomes de tipo, antes de tudo, para um poder citar o outro
  const tiposPendentes: { s: Instr & { k: 'tipo' }; t: Tipo & { k: 'nomeado' }; a: ArquivoGo }[] = [];
  for (const a of arquivos) {
    v.arq = a.arq;
    for (const d of a.decls) {
      if (d.k !== 'tipo') continue;
      const t = nomeado(d.nome, nome, INVALIDO);
      v.declarar(esc, d.nome, { k: 'tipo', nome: d.nome, tipo: t, p: d.p }, d.p);
      tiposPendentes.push({ s: d, t, a });
    }
  }
  for (const { s, t, a } of tiposPendentes) {
    v.arq = a.arq;
    t.sub = subjacente(v.tipoDe(s.tipo, escDoArq.get(a)!));
    if (s.apelido) esc.nomes.set(s.nome, { k: 'tipo', nome: s.nome, tipo: v.tipoDe(s.tipo, escDoArq.get(a)!), p: s.p });
    else if (s.tipo.k === 'nome' && !s.tipo.pacote) {
      // type Pontos int: o subjacente é o do outro tipo, e os métodos não vêm junto
      const o = escDoArq.get(a)!.achar(s.tipo.nome);
      if (o?.k === 'tipo') t.sub = subjacente(o.tipo);
    }
  }

  // 2. as funções e os métodos, só a assinatura
  const corpos: { info: FuncInfo; f: FuncDecl; a: ArquivoGo; recObj: ObjVar | null }[] = [];
  for (const a of arquivos) {
    v.arq = a.arq;
    const ea = escDoArq.get(a)!;
    for (const f of a.funcs) {
      const tipo = v.assinaturaDe(f.tipo, ea);
      const info: FuncInfo = {
        nomeRuntime: `${nome}.${f.nome}`, decl: f, tipo, nSlots: 0, params: [], resultados: [], receptor: null,
        livres: new Set(), pai: null, pacote: nome, arq: a.arq, nFilhas: 0, biblioteca,
      };
      v.anot.funcs.set(f, info);
      pkg.funcs.push(info);
      if (f.receptor) {
        const rt = f.receptor.tipo;
        const ptr = rt.k === 'ptr';
        const base = ptr ? (rt as { el: TipoSint }).el : rt;
        const bt = base.k === 'nome' ? ea.achar(base.nome) : undefined;
        if (!bt || bt.k !== 'tipo' || bt.tipo.k !== 'nomeado') {
          v.erro(f.receptor.p, `undefined: ${base.k === 'nome' ? base.nome : '?'}`);
          continue;
        }
        const nt = bt.tipo;
        const metodo: MetodoGo = { nome: f.nome, assinatura: tipo, ponteiro: ptr, decl: info };
        if (!f.corpo) metodo.nativo = `${nome}.${ptr ? `(*${nt.nome})` : nt.nome}.${f.nome}`;
        if (nt.metodos.has(f.nome)) v.erro({ lin: f.p.lin, col: f.p.col }, `method ${nt.nome}.${f.nome} already declared`);
        else if (nt.sub.k === 'struct' && nt.sub.campos.some(c => c.nome === f.nome)) v.erro(f.p, `field and method with the same name ${f.nome}`);
        nt.metodos.set(f.nome, metodo);
        info.nomeRuntime = `${nome}.${ptr ? `(*${nt.nome})` : nt.nome}.${f.nome}`;
        if (!f.corpo) info.nativo = metodo.nativo;
        corpos.push({ info, f, a, recObj: null });
        continue;
      }
      if (f.nome === 'init') { pkg.init.push(info); corpos.push({ info, f, a, recObj: null }); continue; }
      if (f.nome === 'main' && nome === 'main' && (f.tipo.params.length || f.tipo.resultados.length)) {
        v.erro(f.p, 'func main must have no arguments and no return values');
      }
      const o: ObjFunc = { k: 'func', nome: f.nome, tipo, info, pacote: nome, p: f.p };
      if (!f.corpo) { o.nativo = `${nome}.${f.nome}`; info.nativo = o.nativo; }
      v.declarar(esc, f.nome, o, { lin: f.p.lin, col: f.p.col + 5 });
      corpos.push({ info, f, a, recObj: null });
    }
  }

  // 3. as constantes e as variáveis do pacote
  for (const a of arquivos) {
    v.arq = a.arq;
    const ea = escDoArq.get(a)!;
    for (const d of a.decls) {
      if (d.k === 'const') declararConst(v, d, ea, esc);
      else if (d.k === 'var') {
        const objs = declararVar(v, d, ea, true, esc);
        pkg.globais.push({ objs, valores: d.valores, p: d.p, arq: a.arq });
      }
    }
  }

  // 4. os corpos
  for (const { info, f, a } of corpos) {
    if (!f.corpo) continue;
    v.arq = a.arq;
    verificarCorpo(v, info, f.tipo, f.corpo, escDoArq.get(a)!, f.receptor ? { nome: f.receptor.nome, tipo: v.tipoDe(f.receptor.tipo, escDoArq.get(a)!), p: f.receptor.p } : null);
  }

  if (!biblioteca) {
    if (nome === 'main' && !esc.nomes.has('main')) {
      v.diags.push({ arq: '', lin: 0, col: 0, msg: 'function main is undeclared in the main package' });
    }
    for (const a of arquivos) {
      v.arq = a.arq;
      for (const o of importsDoArq.get(a)!) {
        if (!o.usado) v.erro(o.p, o.alias ? `"${o.caminho}" imported as ${o.alias} and not used` : `"${o.caminho}" imported and not used`);
      }
    }
  }
  return pkg;
}

function declararConst(v: Verificador, d: Instr & { k: 'const' }, esc: Escopo, alvo: Escopo) {
  const t = d.tipo ? v.tipoDe(d.tipo, esc) : null;
  d.nomes.forEach((n, i) => {
    const e = d.valores[i];
    let tipo: Tipo = INVALIDO;
    let valor: ValorConst | null = null;
    if (!e) {
      v.erro(n.p, 'missing init expr for const declaration');
    } else {
      v.iota = d.iota;
      const op = verificarExpr(v, e, esc);
      v.iota = null;
      if (op.modo !== 'const') {
        if (op.tipo.k !== 'invalido') v.erro(e.p, `${descreverOperando(v, op, e)} is not constant`);
      } else {
        valor = op.val!;
        tipo = op.tipo;
        if (t) {
          if (!atribuivel(v, op, t, e, 'constant declaration')) tipo = INVALIDO;
          else { tipo = t; valor = converterSemTipo(v, op, t, e)?.val ?? valor; }
        }
      }
    }
    const o: ObjConst = { k: 'const', nome: n.nome, tipo, valor, p: n.p, usado: false };
    v.declarar(alvo, n.nome, o, n.p);
  });
}

/** Declara as variáveis de um `var` e confere os valores; devolve os objetos, na ordem. */
export function declararVar(v: Verificador, d: Instr & { k: 'var' }, esc: Escopo, global: boolean, alvo: Escopo = esc): (ObjVar | null)[] {
  const t = d.tipo ? v.tipoDe(d.tipo, esc) : null;
  const tipos: Tipo[] = [];
  if (d.valores.length) {
    if (d.valores.length === 1 && d.nomes.length > 1) {
      const op = verificarExpr(v, d.valores[0], esc, undefined, true);
      const ts = op.tipo.k === 'tupla' ? op.tipo.tipos : op.virgulaOk ? [op.tipo, BOOL] : [op.tipo];
      if (op.virgulaOk && d.nomes.length === 2) v.anot.virgulaOk.add(d.valores[0]);
      if (ts.length !== d.nomes.length && op.tipo.k !== 'invalido') {
        v.erro(d.valores[0].p, mensagemDeContagem(d.nomes.length, d.valores, ts.length, v));
      }
      d.nomes.forEach((_, i) => tipos.push(t ?? padrao(ts[i] ?? INVALIDO)));
    } else {
      if (d.valores.length !== d.nomes.length) {
        v.erro(d.valores[0].p, `assignment mismatch: ${contar(d.nomes.length, 'variable')} but ${contar(d.valores.length, 'value')}`);
      }
      d.nomes.forEach((_, i) => {
        const e = d.valores[i];
        if (!e) { tipos.push(t ?? INVALIDO); return; }
        const op = verificarExpr(v, e, esc, t ?? undefined);
        if (t) {
          atribuivel(v, op, t, e, 'variable declaration');
          tipos.push(t);
        } else {
          if (op.modo === 'const' && op.tipo.k === 'basico' && op.tipo.nome === 'untyped nil') {
            v.erro(e.p, 'use of untyped nil in variable declaration');
            tipos.push(INVALIDO);
            return;
          }
          if (op.tipo.k === 'tupla') {
            v.erro(e.p, `assignment mismatch: 1 variable but ${textoDe(e).replace(/\(.*$/, '')} returns ${op.tipo.tipos.length} values`);
            tipos.push(INVALIDO);
            return;
          }
          if (op.modo === 'nada') { v.erro(e.p, `${textoDe(e)} (no value) used as value`); tipos.push(INVALIDO); return; }
          const pt = padrao(op.tipo);
          converterSemTipo(v, op, pt, e);
          tipos.push(pt);
        }
      });
    }
  } else {
    d.nomes.forEach(() => tipos.push(t!));
  }
  const objs = d.nomes.map((n, i) => {
    if (n.nome === '_') return null;
    const o = v.novaVar(n.nome, tipos[i], n.p, global);
    v.declarar(alvo, n.nome, o, n.p);
    return o;
  });
  v.anot.declaradas.set(d, objs);
  return objs;
}

export function contar(n: number, nome: string): string {
  return `${n} ${nome}${n === 1 ? '' : 's'}`;
}

export function mensagemDeContagem(nVars: number, valores: Expr[], nValores: number, v?: Verificador): string {
  void v;
  const e = valores[0];
  if (valores.length === 1 && e.k === 'chamada') {
    return `assignment mismatch: ${contar(nVars, 'variable')} but ${textoDe(e.f)} returns ${contar(nValores, 'value')}`;
  }
  return `assignment mismatch: ${contar(nVars, 'variable')} but ${contar(nValores, 'value')}`;
}

/** Confere o corpo de uma função (de topo ou literal) e acusa as variáveis sem uso. */
export function verificarCorpo(v: Verificador, info: FuncInfo, ts: TipoSint & { k: 'func' }, corpo: Bloco, escFora: Escopo, receptor: { nome: string | null; tipo: Tipo; p: Lugar } | null) {
  const fnAntes = v.fn;
  const resAntes = v.resultados;
  v.fn = info;
  v.resultados = info.tipo.resultados;
  const esc = new Escopo(escFora, info);
  if (receptor) {
    const o = v.novaVar(receptor.nome ?? '_', receptor.tipo, receptor.p);
    o.usado = true;
    info.receptor = o;
    if (receptor.nome && receptor.nome !== '_') esc.nomes.set(receptor.nome, o);
  }
  ts.params.forEach((p, i) => {
    const o = v.novaVar(p.nome ?? '_', info.tipo.params[i], p.p);
    o.usado = true;
    info.params.push(o);
    if (p.nome && p.nome !== '_') v.declarar(esc, p.nome, o, p.p);
  });
  ts.resultados.forEach((r, i) => {
    if (!r.nome) { info.resultados.push(null); return; }
    const o = v.novaVar(r.nome, info.tipo.resultados[i], r.p);
    o.usado = true;
    info.resultados.push(o);
    if (r.nome !== '_') v.declarar(esc, r.nome, o, r.p);
  });
  const vars: ObjVar[] = [];
  verificarLista(v, corpo.corpo, esc, vars);
  if (info.tipo.resultados.length && !termina(corpo)) v.erro(corpo.fecha, 'missing return');
  for (const o of vars) if (!o.usado) v.erro(o.p, `declared and not used: ${o.nome}`);
  v.fn = fnAntes;
  v.resultados = resAntes;
}

interface Laco { k: 'for' | 'switch' | 'select'; rotulo?: string }

/** As variáveis declaradas no corpo, para acusar as sem uso no fim da função. */
type Vars = ObjVar[];

function verificarLista(v: Verificador, corpo: Instr[], esc: Escopo, vars: Vars, lacos: Laco[] = []) {
  for (const s of corpo) verificarInstr(v, s, esc, vars, lacos);
}

function blocoNovo(v: Verificador, b: Bloco, esc: Escopo, vars: Vars, lacos: Laco[]) {
  verificarLista(v, b.corpo, new Escopo(esc, esc.fn), vars, lacos);
}

function marcarVars(v: Verificador, objs: (ObjVar | null)[], vars: Vars) {
  for (const o of objs) if (o) vars.push(o);
  void v;
}

export function verificarInstr(v: Verificador, s: Instr, esc: Escopo, vars: Vars, lacos: Laco[]) {
  switch (s.k) {
    case 'vazia': return;
    case 'decls': for (const d of s.lista) verificarInstr(v, d, esc, vars, lacos); return;
    case 'expr': {
      const op = verificarExpr(v, s.x, esc, undefined, false, true);
      if (op.modo === 'nada' || op.tipo.k === 'invalido') return;
      const x = s.x.k === 'paren' ? s.x.x : s.x;
      if (x.k === 'chamada') {
        const ch = v.anot.chamadas.get(x);
        if (ch?.k === 'conversao' || (ch?.k === 'embutida' && ['len', 'cap', 'append', 'make', 'new', 'min', 'max'].includes(ch.nome))) {
          v.erro(s.x.p, `${descreverOperando(v, op, s.x)} is not used`);
        }
        return;
      }
      if (x.k === 'un' && x.op === '<-') return;
      v.erro(s.x.p, `${descreverOperando(v, op, s.x)} is not used`);
      return;
    }
    case 'var': marcarVars(v, declararVar(v, s, esc, false), vars); return;
    case 'const': declararConst(v, s, esc, esc); return;
    case 'tipo': {
      const t = nomeado(s.nome, v.pacote.nome, INVALIDO);
      v.declarar(esc, s.nome, { k: 'tipo', nome: s.nome, tipo: t, p: s.p }, s.p);
      t.sub = subjacente(v.tipoDe(s.tipo, esc));
      return;
    }
    case 'curta': return verificarCurta(v, s, esc, vars);
    case 'atrib': return verificarAtrib(v, s, esc);
    case 'incdec': {
      const op = verificarExpr(v, s.x, esc);
      if (op.tipo.k === 'invalido') return;
      if (!ehInteiro(op.tipo) && !(subjacente(op.tipo).k === 'basico' && /float/.test((subjacente(op.tipo) as { nome: string }).nome))) {
        v.erro(s.x.p, `invalid operation: ${textoDe(s.x)}${s.op} (non-numeric type ${textoDoTipo(op.tipo)})`);
        return;
      }
      alvoAtribuivel(v, s.x, op);
      return;
    }
    case 'envia': {
      const c = verificarExpr(v, s.canal, esc);
      const sc = subjacente(c.tipo);
      if (c.tipo.k === 'invalido') { verificarExpr(v, s.valor, esc); return; }
      if (sc.k !== 'chan') { v.erro(s.p, `invalid operation: cannot send to non-channel ${descreverOperando(v, c, s.canal)}`); verificarExpr(v, s.valor, esc); return; }
      if (sc.dir === 'recebe') { v.erro(s.p, `invalid operation: cannot send to receive-only channel ${descreverOperando(v, c, s.canal)}`); }
      const val = verificarExpr(v, s.valor, esc, sc.el);
      atribuivel(v, val, sc.el, s.valor, 'send');
      v.anot.bloqueiam.add(s.canal);
      return;
    }
    case 'go': case 'defer': {
      const op = verificarExpr(v, s.chamada, esc, undefined, false, true);
      const ch = v.anot.chamadas.get(s.chamada);
      if (ch?.k === 'conversao' || (ch?.k === 'embutida' && ['len', 'cap', 'append', 'make', 'new', 'min', 'max'].includes(ch.nome))) {
        v.erro(s.chamada.p, `${s.k} discards result of ${textoDe(s.chamada)}`);
      }
      void op;
      return;
    }
    case 'return': return verificarReturn(v, s, esc);
    case 'break': case 'continue': {
      if (s.rotulo) {
        if (!lacos.some(l => l.rotulo === s.rotulo)) v.erro(s.p, `invalid ${s.k} label ${s.rotulo}`);
        return;
      }
      if (s.k === 'continue' && !lacos.some(l => l.k === 'for')) v.erro(s.p, 'continue is not in a loop');
      else if (s.k === 'break' && !lacos.length) v.erro(s.p, 'break is not in a loop, switch, or select');
      return;
    }
    case 'fallthrough': return;
    case 'rotulo': {
      const l = s.instr;
      if (l.k === 'for' || l.k === 'range' || l.k === 'switch' || l.k === 'typeswitch' || l.k === 'select') {
        verificarInstr(v, l, esc, vars, [...lacos, { k: l.k === 'range' ? 'for' : l.k === 'typeswitch' ? 'switch' : l.k as Laco['k'], rotulo: s.nome }].slice(0, -1).concat([{ k: l.k === 'range' ? 'for' : l.k === 'typeswitch' ? 'switch' : l.k as Laco['k'], rotulo: s.nome }]));
      } else verificarInstr(v, l, esc, vars, lacos);
      return;
    }
    case 'bloco': blocoNovo(v, s, esc, vars, lacos); return;
    case 'if': {
      const e2 = new Escopo(esc, esc.fn);
      if (s.init) verificarInstr(v, s.init, e2, vars, lacos);
      const c = verificarExpr(v, s.cond, e2);
      if (c.tipo.k !== 'invalido' && !ehBool(c.tipo)) v.erro(s.cond.p, 'non-boolean condition in if statement');
      blocoNovo(v, s.entao, e2, vars, lacos);
      if (s.senao) verificarInstr(v, s.senao, e2, vars, lacos);
      return;
    }
    case 'for': {
      const e2 = new Escopo(esc, esc.fn);
      if (s.init) verificarInstr(v, s.init, e2, vars, lacos);
      if (s.cond) {
        const c = verificarExpr(v, s.cond, e2);
        if (c.tipo.k !== 'invalido' && !ehBool(c.tipo)) v.erro(s.cond.p, 'non-boolean condition in for statement');
      }
      if (s.post) {
        if (s.post.k === 'curta') v.erro(s.post.p, 'cannot declare in post statement of for loop');
        else verificarInstr(v, s.post, e2, vars, lacos);
      }
      blocoNovo(v, s.corpo, e2, vars, [...lacos, { k: 'for', rotulo: rotuloAtual(lacos) }]);
      return;
    }
    case 'range': return verificarRange(v, s, esc, vars, lacos);
    case 'switch': {
      const e2 = new Escopo(esc, esc.fn);
      if (s.init) verificarInstr(v, s.init, e2, vars, lacos);
      let tag: Operando | null = null;
      if (s.tag) {
        tag = verificarExpr(v, s.tag, e2);
        if (tag.modo === 'const') converterSemTipo(v, tag, padrao(tag.tipo), s.tag);
      }
      let padroes = 0;
      for (const c of s.casos) {
        if (c.exprs === null) {
          if (padroes++) v.erro(c.p, 'multiple defaults in switch');
        } else {
          for (const e of c.exprs) {
            if (tag) {
              const op = verificarExpr(v, e, e2, tag.tipo);
              if (op.tipo.k !== 'invalido' && tag.tipo.k !== 'invalido') {
                if (op.modo === 'const' && ehSemTipo(op.tipo)) {
                  if (!atribuivel(v, op, tag.tipo, e, null)) v.erro(e.p, `invalid case ${textoDe(e)} in switch on ${textoDe(s.tag!)} (mismatched types ${textoDoTipo(op.tipo)} and ${textoDoTipo(tag.tipo)})`);
                } else if (!identicos(op.tipo, tag.tipo) && !atribuivel(v, op, tag.tipo, e, null) ) {
                  v.erro(e.p, `invalid case ${textoDe(e)} in switch on ${textoDe(s.tag!)} (mismatched types ${textoDoTipo(op.tipo)} and ${textoDoTipo(tag.tipo)})`);
                }
              }
            } else {
              const op = verificarExpr(v, e, e2, BOOL);
              if (op.tipo.k !== 'invalido' && !ehBool(op.tipo)) v.erro(e.p, `invalid case ${textoDe(e)} in switch (mismatched types ${textoDoTipo(op.tipo)} and bool)`);
              else if (op.modo === 'const') converterSemTipo(v, op, BOOL, e);
            }
          }
        }
        const e3 = new Escopo(e2, esc.fn);
        verificarLista(v, c.corpo, e3, vars, [...lacos, { k: 'switch', rotulo: rotuloAtual(lacos) }]);
      }
      return;
    }
    case 'typeswitch': {
      const e2 = new Escopo(esc, esc.fn);
      if (s.init) verificarInstr(v, s.init, e2, vars, lacos);
      const x = verificarExpr(v, s.x, e2);
      if (x.tipo.k !== 'invalido' && !ehInterface(x.tipo)) {
        v.erro(s.x.p, `${descreverOperando(v, x, s.x)} is not an interface`);
      }
      const objsDoNome: ObjVar[] = [];
      for (const c of s.casos) {
        const e3 = new Escopo(e2, esc.fn);
        const tipos = (c.tipos ?? []).map(t => (t ? v.tipoDe(t, e2) : null));
        for (const [i, t] of tipos.entries()) {
          if (t && x.tipo.k !== 'invalido' && ehInterface(x.tipo) && !ehInterface(t)) {
            const falta = faltaParaImplementar(t, x.tipo);
            if (falta) v.erro(c.tipos![i]!.p, `impossible type switch case: ${textoDe(s.x)} (${descreverOperando(v, x, s.x).replace(/^.*?\(/, '').replace(/\)$/, '')}) cannot have dynamic type ${textoDoTipo(t)} (missing method ${falta.nome})`);
          }
        }
        if (s.nome) {
          const t = tipos.length === 1 && tipos[0] ? tipos[0] : x.tipo;
          const o = v.novaVar(s.nome.nome, t, s.nome.p);
          e3.nomes.set(s.nome.nome, o);
          objsDoNome.push(o);
          v.anot.declaradas.set(c, [o]);
        }
        v.anot.tiposDeCaso.set(c, tipos.length === 1 ? tipos[0] : null);
        v.anot.tiposDosCasos.set(c, tipos);
        verificarLista(v, c.corpo, e3, vars, [...lacos, { k: 'switch', rotulo: rotuloAtual(lacos) }]);
      }
      if (s.nome && objsDoNome.length && objsDoNome.every(o => !o.usado)) v.erro(s.nome.p, `declared and not used: ${s.nome.nome}`);
      return;
    }
    case 'select': {
      for (const c of s.casos) {
        const e3 = new Escopo(esc, esc.fn);
        if (c.com) {
          const com = c.com;
          const ehRecepcao = (x: Expr) => x.k === 'un' && x.op === '<-';
          if (com.k === 'envia') verificarInstr(v, com, e3, vars, lacos);
          else if (com.k === 'expr' && ehRecepcao(com.x)) verificarInstr(v, { k: 'expr', x: com.x, p: com.p }, e3, vars, lacos);
          else if (com.k === 'curta' && com.valores.length === 1 && ehRecepcao(com.valores[0])) verificarCurta(v, com, e3, vars);
          else if (com.k === 'atrib' && com.valores.length === 1 && ehRecepcao(com.valores[0])) verificarAtrib(v, com, e3);
          else v.erro(com.p, 'select case must be receive, send or assign recv');
        }
        verificarLista(v, c.corpo, e3, vars, [...lacos, { k: 'select', rotulo: rotuloAtual(lacos) }]);
      }
      return;
    }
  }
}

function rotuloAtual(l: Laco[]): string | undefined {
  void l;
  return undefined;
}

function verificarCurta(v: Verificador, s: Instr & { k: 'curta' }, esc: Escopo, vars: Vars) {
  // os valores são lidos antes de os nomes novos existirem: x := x + 1 lê o x de fora
  const tipos: Tipo[] = [];
  const ops: (Operando | null)[] = [];
  if (s.valores.length === 1 && s.nomes.length > 1) {
    const op = verificarExpr(v, s.valores[0], esc, undefined, true);
    const ts = op.tipo.k === 'tupla' ? op.tipo.tipos : op.virgulaOk ? [op.tipo, BOOL] : [op.tipo];
    if (op.virgulaOk && s.nomes.length === 2) v.anot.virgulaOk.add(s.valores[0]);
    if (ts.length !== s.nomes.length && op.tipo.k !== 'invalido') {
      v.erro(s.valores[0].p, mensagemDeContagem(s.nomes.length, s.valores, ts.length, v));
    }
    s.nomes.forEach((_, i) => tipos.push(padrao(ts[i] ?? INVALIDO)));
    s.nomes.forEach(() => ops.push(null));
  } else {
    if (s.valores.length !== s.nomes.length) {
      v.erro(s.valores[0].p, `assignment mismatch: ${contar(s.nomes.length, 'variable')} but ${contar(s.valores.length, 'value')}`);
    }
    s.nomes.forEach((n, i) => {
      const e = s.valores[i];
      if (!e) { tipos.push(INVALIDO); ops.push(null); return; }
      const antes = esc.nomes.get(n.nome);
      const esperado = antes && antes.k === 'var' ? antes.tipo : undefined;
      const op = verificarExpr(v, e, esc, esperado);
      ops.push(op);
      if (op.tipo.k === 'tupla') {
        v.erro(e.p, `assignment mismatch: ${contar(s.nomes.length, 'variable')} but ${textoDe(e.k === 'chamada' ? e.f : e)} returns ${contar(op.tipo.tipos.length, 'value')}`);
        tipos.push(INVALIDO);
        return;
      }
      if (op.modo === 'nada') { v.erro(e.p, `${textoDe(e)} (no value) used as value`); tipos.push(INVALIDO); return; }
      if (op.modo === 'const' && op.tipo.k === 'basico' && op.tipo.nome === 'untyped nil') {
        v.erro(e.p, 'use of untyped nil in assignment');
        tipos.push(INVALIDO);
        return;
      }
      tipos.push(padrao(op.tipo));
    });
  }
  let novas = 0;
  const objs: (ObjVar | null)[] = [];
  s.nomes.forEach((n, i) => {
    if (n.nome === '_') { objs.push(null); return; }
    const antes = esc.nomes.get(n.nome);
    if (antes && antes.k === 'var') {
      // reaproveita a de antes: é atribuição, e o tipo tem de caber
      const op = ops[i];
      if (op && tipos[i].k !== 'invalido') atribuivel(v, op, antes.tipo, s.valores[i], 'assignment');
      objs.push(antes);
      return;
    }
    novas++;
    const op = ops[i];
    if (op && op.modo === 'const' && s.valores[i]) converterSemTipo(v, op, tipos[i], s.valores[i]);
    const o = v.novaVar(n.nome, tipos[i], n.p);
    esc.nomes.set(n.nome, o);
    vars.push(o);
    objs.push(o);
  });
  if (!novas && !s.nomes.every(n => n.nome === '_' ) ) v.erro(s.pOp, 'no new variables on left side of :=');
  else if (!novas) v.erro(s.pOp, 'no new variables on left side of :=');
  v.anot.declaradas.set(s, objs);
}

function alvoAtribuivel(v: Verificador, e: Expr, op: Operando): boolean {
  if (op.tipo.k === 'invalido') return false;
  if (op.modo === 'variavel' || op.modo === 'mapa') return true;
  if (op.modo === 'const') { v.erro(e.p, `cannot assign to ${textoDe(e)} (neither addressable nor a map index expression)`); return false; }
  if (e.k === 'indice' && ehTextoTipo(v, e.x)) {
    v.erro(e.p, `cannot assign to ${textoDe(e)} (neither addressable nor a map index expression)`);
    return false;
  }
  v.erro(e.p, `cannot assign to ${textoDe(e)} (neither addressable nor a map index expression)`);
  return false;
}

function ehTextoTipo(v: Verificador, e: Expr): boolean {
  const t = v.anot.tipos.get(e);
  return !!t && subjacente(t).k === 'basico' && (subjacente(t) as { nome: string }).nome === 'string';
}

function verificarAtrib(v: Verificador, s: Instr & { k: 'atrib' }, esc: Escopo) {
  if (s.op !== '=') {
    // x += y é x = x + y, e o x conta como lido
    const alvo = verificarExpr(v, s.alvos[0], esc);
    const bin: Expr = { k: 'bin', op: s.op.slice(0, -1), a: s.alvos[0], b: s.valores[0], p: s.alvos[0].p };
    const r = verificarExpr(v, bin, esc);
    if (alvo.tipo.k !== 'invalido' && r.tipo.k !== 'invalido') {
      alvoAtribuivel(v, s.alvos[0], alvo);
      if (r.modo === 'const') converterSemTipo(v, r, alvo.tipo, bin);
    }
    v.anot.tipos.set(s.valores[0], v.anot.tipos.get(s.valores[0]) ?? INVALIDO);
    (s as { bin?: Expr }).bin = bin;
    return;
  }
  const alvos = s.alvos.map(a => {
    if (a.k === 'id' && a.nome === '_') return null;
    // atribuir não é ler: a variável continua "sem uso"
    const o = a.k === 'id' ? esc.achar(a.nome) : undefined;
    const usadoAntes = o?.k === 'var' ? o.usado : true;
    const op = verificarExpr(v, a, esc);
    if (o?.k === 'var') o.usado = usadoAntes;
    return op;
  });
  if (s.valores.length === 1 && s.alvos.length > 1) {
    const op = verificarExpr(v, s.valores[0], esc, undefined, true);
    const ts = op.tipo.k === 'tupla' ? op.tipo.tipos : op.virgulaOk ? [op.tipo, BOOL] : [op.tipo];
    if (op.virgulaOk && s.alvos.length === 2) v.anot.virgulaOk.add(s.valores[0]);
    if (ts.length !== s.alvos.length && op.tipo.k !== 'invalido') {
      v.erro(s.valores[0].p, mensagemDeContagem(s.alvos.length, s.valores, ts.length, v));
      return;
    }
    s.alvos.forEach((a, i) => {
      const al = alvos[i];
      if (!al || al.tipo.k === 'invalido') return;
      if (!alvoAtribuivel(v, a, al)) return;
      const fonte: Operando = { modo: 'valor', tipo: ts[i] };
      if (!atribuivelTipo(v, fonte.tipo, al.tipo)) v.erro(s.valores[0].p, `cannot use ${textoDe(s.valores[0])} (value of type ${textoDoTipo(ts[i])}) as ${textoDoTipo(al.tipo)} value in assignment`);
    });
    return;
  }
  if (s.valores.length !== s.alvos.length) {
    v.erro(s.valores[0].p, `assignment mismatch: ${contar(s.alvos.length, 'variable')} but ${contar(s.valores.length, 'value')}`);
    return;
  }
  s.alvos.forEach((a, i) => {
    const al = alvos[i];
    const e = s.valores[i];
    const op = verificarExpr(v, e, esc, al?.tipo);
    if (op.tipo.k === 'tupla') {
      v.erro(e.p, `assignment mismatch: 1 variable but ${textoDe(e.k === 'chamada' ? e.f : e)} returns ${contar(op.tipo.tipos.length, 'value')}`);
      return;
    }
    if (!al) { if (op.modo === 'const') converterSemTipo(v, op, padrao(op.tipo), e); return; }
    if (al.tipo.k === 'invalido') return;
    if (!alvoAtribuivel(v, a, al)) return;
    atribuivel(v, op, al.tipo, e, 'assignment');
  });
}

function atribuivelTipo(_v: Verificador, de: Tipo, para: Tipo): boolean {
  if (identicos(de, para)) return true;
  if (ehInterface(para) && !faltaParaImplementar(de, para)) return true;
  const sd = subjacente(de);
  const sp = subjacente(para);
  if ((de.k !== 'nomeado' || para.k !== 'nomeado') && identicos(sd, sp)) return true;
  if (de === NIL) return ['ptr', 'slice', 'map', 'chan', 'func', 'interface'].includes(sp.k);
  return false;
}

function verificarReturn(v: Verificador, s: Instr & { k: 'return' }, esc: Escopo) {
  const rs = v.resultados;
  if (!s.valores.length) {
    if (rs.length && !(v.fn?.resultados.every(r => r))) {
      v.erro(s.p, `not enough return values\n\thave ()\n\twant (${rs.map(r => textoDoTipo(r)).join(', ')})`);
    }
    return;
  }
  if (s.valores.length === 1 && rs.length > 1) {
    const op = verificarExpr(v, s.valores[0], esc);
    if (op.tipo.k === 'tupla') {
      if (op.tipo.tipos.length !== rs.length || !op.tipo.tipos.every((t, i) => atribuivelTipo(v, t, rs[i]))) {
        v.erro(s.valores[0].p, `${op.tipo.tipos.length < rs.length ? 'not enough' : 'too many'} return values\n\thave (${op.tipo.tipos.map(t => textoDoTipo(t)).join(', ')})\n\twant (${rs.map(r => textoDoTipo(r)).join(', ')})`);
      }
      return;
    }
  }
  const ops = s.valores.map((e, i) => verificarExpr(v, e, esc, rs[i]));
  if (ops.length !== rs.length) {
    if (ops.some(o => o.tipo.k === 'invalido')) return;
    v.erro(s.valores[0].p, `${ops.length < rs.length ? 'not enough' : 'too many'} return values\n\thave (${ops.map(o => textoDaAmostra(o)).join(', ')})\n\twant (${rs.map(r => textoDoTipo(r)).join(', ')})`);
    return;
  }
  ops.forEach((op, i) => atribuivel(v, op, rs[i], s.valores[i], 'return statement'));
}

/** Como o Go escreve um operando no "have (...)": constante sem tipo numérica é "number". */
export function textoDaAmostra(o: Operando): string {
  if (o.modo === 'const' && o.tipo.k === 'basico') {
    if (/untyped (int|float|rune)/.test(o.tipo.nome)) return 'number';
    if (o.tipo.nome === 'untyped string') return 'string';
    if (o.tipo.nome === 'untyped bool') return 'bool';
    if (o.tipo.nome === 'untyped nil') return 'nil';
  }
  return textoDoTipo(o.tipo);
}

function verificarRange(v: Verificador, s: Instr & { k: 'range' }, esc: Escopo, vars: Vars, lacos: Laco[]) {
  const e2 = new Escopo(esc, esc.fn);
  const x = verificarExpr(v, s.x, esc);
  const sx = subjacente(x.tipo.k === 'ptr' && subjacente(x.tipo.el).k === 'array' ? subjacente(x.tipo.el) : x.tipo);
  let tk: Tipo = INVALIDO;
  let tv: Tipo | null = INVALIDO;
  if (x.tipo.k !== 'invalido') {
    if (sx.k === 'slice' || sx.k === 'array') { tk = INT; tv = sx.el; }
    else if (sx.k === 'basico' && (sx.nome === 'string' || sx.nome === 'untyped string')) { tk = INT; tv = RUNE; }
    else if (sx.k === 'map') { tk = sx.chave; tv = sx.val; }
    else if (sx.k === 'chan') { tk = sx.el; tv = null; v.anot.bloqueiam.add(s.x); }
    else if (ehInteiro(x.tipo)) {
      tk = x.modo === 'const' && ehSemTipo(x.tipo) ? INT : x.tipo;
      tv = null;
      if (x.modo === 'const') converterSemTipo(v, x, tk, s.x);
    } else if (sx.k === 'func') {
      throw new ErroForaGo('[simulador] Percorrer uma função com range (iteradores do Go 1.23) existe, mas este simulador não tem.');
    } else {
      v.erro(s.x.p, `cannot range over ${descreverOperando(v, x, s.x)}`);
    }
    if (s.valor && tv === null) {
      v.erro(s.valor.p, `range over ${descreverOperando(v, x, s.x)} permits only one iteration variable`);
    }
  }
  if (s.define) {
    const objs: (ObjVar | null)[] = [];
    const nomes = [s.chave, s.valor];
    nomes.forEach((n, i) => {
      if (!n) return;
      const nome = (n as { nome: string }).nome;
      if (nome === '_') { objs.push(null); return; }
      const o = v.novaVar(nome, i === 0 ? tk : (tv ?? INVALIDO), n.p);
      e2.nomes.set(nome, o);
      vars.push(o);
      objs.push(o);
    });
    v.anot.declaradas.set(s, objs);
  } else {
    for (const [i, n] of [s.chave, s.valor].entries()) {
      if (!n || (n.k === 'id' && n.nome === '_')) continue;
      const o = n.k === 'id' ? esc.achar(n.nome) : undefined;
      const usado = o?.k === 'var' ? o.usado : true;
      const op = verificarExpr(v, n, esc);
      if (o?.k === 'var') o.usado = usado;
      if (alvoAtribuivel(v, n, op)) {
        const t = i === 0 ? tk : (tv ?? INVALIDO);
        if (t.k !== 'invalido' && !atribuivelTipo(v, t, op.tipo)) v.erro(n.p, `cannot assign ${textoDoTipo(t)} to ${textoDe(n)} (variable of type ${textoDoTipo(op.tipo)}) in range`);
      }
    }
  }
  blocoNovo(v, s.corpo, e2, vars, [...lacos, { k: 'for' }]);
}

export class ErroForaGo extends Error {}

/** A instrução termina a função: o "missing return" sai quando a última não termina. */
export function termina(s: Instr | Bloco | undefined): boolean {
  if (!s) return false;
  switch (s.k) {
    case 'return': return true;
    case 'bloco': return termina(s.corpo[s.corpo.length - 1]);
    case 'expr': return s.x.k === 'chamada' && s.x.f.k === 'id' && s.x.f.nome === 'panic'
      || (s.x.k === 'chamada' && s.x.f.k === 'sel' && s.x.f.x.k === 'id' && s.x.f.x.nome === 'os' && s.x.f.nome === 'Exit' && false);
    case 'if': return !!s.senao && termina(s.entao) && termina(s.senao);
    case 'for': return !s.cond && !temBreak(s.corpo.corpo);
    case 'switch': case 'typeswitch':
      return s.casos.some(c => c.exprs === null) && s.casos.every(c => !temBreak(c.corpo) && (termina(c.corpo[c.corpo.length - 1]) || c.fallthrough));
    case 'select': return s.casos.every(c => !temBreak(c.corpo) && termina(c.corpo[c.corpo.length - 1]));
    case 'rotulo': return termina(s.instr);
    default: return false;
  }
}

function temBreak(corpo: Instr[]): boolean {
  for (const s of corpo) {
    if (s.k === 'break' && !s.rotulo) return true;
    if (s.k === 'bloco' && temBreak(s.corpo)) return true;
    if (s.k === 'if' && (temBreak(s.entao.corpo) || (s.senao && temBreak([s.senao])))) return true;
  }
  return false;
}

/** Ordena como o `go build`: os dez primeiros achados, por posição, e o "too many errors". */
export function ordenarDiagnosticos(diags: DiagnosticoGo[]): DiagnosticoGo[] {
  const primeiros = diags.slice(0, 10);
  const ordem = [...primeiros].sort((a, b) => a.arq.localeCompare(b.arq) || a.lin - b.lin || a.col - b.col);
  const unicos = ordem.filter((d, i) => i === 0 || !(d.arq === ordem[i - 1].arq && d.lin === ordem[i - 1].lin && d.col === ordem[i - 1].col && d.msg === ordem[i - 1].msg));
  if (diags.length > 10) {
    const u = primeiros[9];
    unicos.push({ arq: u.arq, lin: u.lin, col: u.col, msg: 'too many errors' });
  }
  return unicos;
}

export { metodosDe, FLOAT64, STRING, NIL };
