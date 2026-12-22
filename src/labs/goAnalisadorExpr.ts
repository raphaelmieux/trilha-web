import type { Expr, TipoSint } from './goSintaxe';
import { textoDe } from './goSintaxe';
import {
  ANY, B, BOOL, INT, INVALIDO, NIL, RUNE, BYTE, STRING, FLOAT64, identicos, padrao, subjacente, ehSemTipo, ehInterface,
  ehInteiro, ehFlutuante, ehNumerico, ehTexto, ehBool, ehComparavel, textoDoTipo, faltaParaImplementar, metodosDe,
  type Tipo, type TipoFunc, type MetodoGo,
} from './goTipos';
import {
  Escopo, exportado, verificarCorpo, contar, textoDaAmostra, ErroForaGo,
  type Verificador, type ValorConst, type ObjVar, type FuncInfo, type Selecao,
} from './goAnalisador';

/**
 * As expressões do simulador de Go: o tipo de cada uma, o valor das
 * constantes e as mensagens do `go build` quando algo não cabe.
 *
 * O jeito de o Go descrever um operando é parte da mensagem, e ele muda com o
 * que o operando é: `3 (untyped int constant)`, `x (variable of type int)`,
 * `soma(1, 2) (value of type int)`, `err (variable of interface type error)`
 * — um tipo declarado vem com o tipo de baixo escrito antes, `struct type
 * Unidade`. É `descreverOperando` quem escreve isso.
 */

export interface Operando {
  modo: 'valor' | 'variavel' | 'mapa' | 'const' | 'tipo' | 'pacote' | 'embutida' | 'nada';
  tipo: Tipo;
  val?: ValorConst;
  /** O `v, ok :=` de mapa, de asserção e de canal cabe aqui. */
  virgulaOk?: boolean;
  nome?: string;
}

const inv: Operando = { modo: 'valor', tipo: INVALIDO };

/** As funções da biblioteca que podem fazer a rotina esperar. */
const NATIVOS_QUE_ESPERAM = new Set([
  'time.Sleep', 'sync.(*WaitGroup).Wait', 'sync.(*Mutex).Lock', 'sync.(*RWMutex).Lock', 'sync.(*RWMutex).RLock',
  'bufio.(*Scanner).Scan', 'bufio.(*Reader).ReadString', 'fmt.Scan', 'fmt.Scanln', 'fmt.Scanf',
  'http.ListenAndServe', 'http.(*ServeMux).ServeHTTP', 'http.Redirect', 'time.After', 'time.Tick',
  // escrevem num io.Writer qualquer, e o Write dele pode ser um método do programa
  'fmt.Fprint', 'fmt.Fprintln', 'fmt.Fprintf',
]);

export function verificarExpr(v: Verificador, e: Expr, esc: Escopo, esperado?: Tipo, multi = false, comoInstrucao = false): Operando {
  const op = verificarBruto(v, e, esc, esperado, multi, comoInstrucao);
  if (op.tipo.k === 'tupla' && !multi && !comoInstrucao && op.tipo.tipos.length !== 1) {
    // o chamador decide: assignment mismatch, ou multiple-value in single-value context
  }
  v.anot.tipos.set(e, op.tipo);
  if (op.modo === 'const' && op.val) v.anot.consts.set(e, op.val);
  return op;
}

/** A expressão numa posição em que só cabe um valor. */
function umValor(v: Verificador, e: Expr, esc: Escopo, esperado?: Tipo): Operando {
  const op = verificarExpr(v, e, esc, esperado);
  if (op.tipo.k === 'tupla') {
    v.erro(e.p, `multiple-value ${textoDe(e)} (value of type ${textoDoTipo(op.tipo)}) in single-value context`);
    return inv;
  }
  if (op.modo === 'nada') { v.erro(e.p, `${textoDe(e)} (no value) used as value`); return inv; }
  if (op.modo === 'tipo') { v.erro(e.p, `${textoDe(e)} (type) is not an expression`); return inv; }
  if (op.modo === 'pacote') { v.erro(e.p, `use of package ${textoDe(e)} without selector`); return inv; }
  if (op.modo === 'embutida') { v.erro(e.p, `${textoDe(e)} (built-in) must be called`); return inv; }
  return op;
}

function tipoComoTexto(t: Tipo): string {
  const tt = textoDoTipo(t);
  if (t.k === 'nomeado' && t.nome !== 'error') {
    const s = t.sub;
    const tipoDe = s.k === 'basico' ? s.nome : s.k === 'ptr' ? 'pointer' : s.k === 'func' ? 'func' : s.k;
    return `${tipoDe} type ${tt}`;
  }
  if (t.k === 'nomeado' && t.nome === 'error') return `interface type ${tt}`;
  return `type ${tt}`;
}

function textoDaConst(c: ValorConst): string {
  switch (c.k) {
    case 'int': return c.v.toString();
    case 'float': return textoDoFloatConst(c.v);
    case 'str': return JSON.stringify(c.v);
    case 'bool': return String(c.v);
  }
}

function textoDoFloatConst(n: number): string {
  if (Number.isInteger(n) && Math.abs(n) < 1e21) return String(n);
  const s = String(n);
  return s.includes('e') ? s.replace(/e([+-])(\d)$/, 'e$1$2') : s;
}

function ehLiteral(e: Expr): boolean {
  return e.k === 'int' || e.k === 'float' || e.k === 'str' || e.k === 'rune' || (e.k === 'id' && (e.nome === 'true' || e.nome === 'false'));
}

export function descreverOperando(v: Verificador, op: Operando, e: Expr): string {
  const tx = textoDe(e);
  if (op.modo === 'const' && op.tipo.k === 'basico' && op.tipo.nome === 'untyped nil') return 'nil';
  switch (op.modo) {
    case 'const': {
      const sem = ehSemTipo(op.tipo);
      if (sem) {
        if (ehLiteral(e)) return `${tx} (${textoDoTipo(op.tipo)} constant)`;
        return `${tx} (${textoDoTipo(op.tipo)} constant${op.val ? ` ${textoDaConst(op.val)}` : ''})`;
      }
      return `${tx} (constant${op.val ? ` ${textoDaConst(op.val)}` : ''} of ${tipoComoTexto(op.tipo)})`;
    }
    case 'variavel': return `${tx} (variable of ${tipoComoTexto(op.tipo)})`;
    case 'mapa': return `${tx} (map index expression of ${tipoComoTexto(op.tipo)})`;
    case 'tipo': return `${tx} (type)`;
    case 'nada': return `${tx} (no value)`;
    case 'embutida': return `${tx} (built-in)`;
    case 'pacote': return `package ${tx}`;
    default: return `${tx} (value of ${tipoComoTexto(op.tipo)})`;
  }
  void v;
}

// ---------- constantes ----------

function cabeEm(c: ValorConst, t: Tipo): 'ok' | 'overflows' | 'truncated' | 'tipo' {
  const s = subjacente(t);
  if (s.k !== 'basico') return 'tipo';
  if (ehTexto(s)) return c.k === 'str' ? 'ok' : 'tipo';
  if (ehBool(s)) return c.k === 'bool' ? 'ok' : 'tipo';
  if (c.k === 'str' || c.k === 'bool') return 'tipo';
  if (ehInteiro(s)) {
    let n: bigint;
    if (c.k === 'float') {
      if (c.r ? c.r[1] !== 1n : !Number.isInteger(c.v)) return 'truncated';
      n = c.r ? c.r[0] : BigInt(c.v);
    } else n = c.v;
    const faixas: Record<string, [bigint, bigint]> = {
      int8: [-128n, 127n], int16: [-32768n, 32767n], int32: [-(2n ** 31n), 2n ** 31n - 1n], int64: [-(2n ** 63n), 2n ** 63n - 1n],
      int: [-(2n ** 63n), 2n ** 63n - 1n], uint8: [0n, 255n], uint16: [0n, 65535n], uint32: [0n, 2n ** 32n - 1n],
      uint64: [0n, 2n ** 64n - 1n], uint: [0n, 2n ** 64n - 1n], uintptr: [0n, 2n ** 64n - 1n],
      'untyped int': [-(2n ** 512n), 2n ** 512n], 'untyped rune': [-(2n ** 512n), 2n ** 512n],
    };
    const f = faixas[s.nome];
    if (f && (n < f[0] || n > f[1])) return 'overflows';
    return 'ok';
  }
  if (ehFlutuante(s)) {
    if (s.nome === 'float32' && Math.abs(Number(c.v)) > 3.4028234663852886e38) return 'overflows';
    return 'ok';
  }
  return 'tipo';
}

function paraTipo(c: ValorConst, t: Tipo): ValorConst {
  const s = subjacente(t);
  if (ehFlutuante(s) && c.k === 'int') return { k: 'float', v: Number(c.v), r: [c.v, 1n] };
  if (ehInteiro(s) && c.k === 'float') return { k: 'int', v: c.r && c.r[1] === 1n ? c.r[0] : BigInt(Math.trunc(c.v)) };
  return c;
}

/** O literal decimal como fração exata: "0.1" é 1/10, e não o double mais perto. */
export function racionalDe(cru: string): [bigint, bigint] | null {
  const t = cru.replace(/_/g, '');
  const m = t.match(/^(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/);
  if (!m) return null;
  const inteiro = m[1] || '0';
  const frac = m[2] ?? '';
  let exp = Number(m[3] ?? 0) - frac.length;
  let num = BigInt(inteiro + frac);
  let den = 1n;
  if (exp > 400 || exp < -400) return null;
  if (exp >= 0) num *= 10n ** BigInt(exp);
  else den = 10n ** BigInt(-exp);
  exp = 0;
  return reduzir([num, den]);
}

function mdc(a: bigint, b: bigint): bigint {
  a = a < 0n ? -a : a; b = b < 0n ? -b : b;
  while (b) { [a, b] = [b, a % b]; }
  return a || 1n;
}

function reduzir([n, d]: [bigint, bigint]): [bigint, bigint] {
  if (d < 0n) { n = -n; d = -d; }
  const g = mdc(n, d);
  return [n / g, d / g];
}

/** A fração no double mais perto: 25 algarismos significativos e o Number do JavaScript arredonda. */
export function paraNumero([n, d]: [bigint, bigint]): number {
  if (n === 0n) return 0;
  const neg = n < 0n;
  let a = neg ? -n : n;
  const inteiro = a / d;
  a %= d;
  let s = inteiro.toString();
  let significativos = inteiro === 0n ? 0 : s.length;
  let frac = '';
  while (significativos < 25 && a !== 0n && frac.length < 400) {
    a *= 10n;
    const dig = a / d;
    a %= d;
    frac += dig.toString();
    if (significativos > 0 || dig !== 0n) significativos++;
  }
  s = frac ? `${s}.${frac}` : s;
  return neg ? -Number(s) : Number(s);
}

function exato(c: ValorConst): [bigint, bigint] | null {
  if (c.k === 'int') return [c.v, 1n];
  if (c.k === 'float') return c.r ?? null;
  return null;
}

/**
 * Leva a constante sem tipo ao tipo do lugar em que ela cai: o `3` de
 * `var x float64 = 3` vira 3.0 de float64. Num lugar de interface, ela ganha o
 * tipo padrão (int, float64, string) e entra na caixa com ele.
 */
export function converterSemTipo(v: Verificador, op: Operando, t: Tipo, e: Expr): Operando | null {
  if (t.k === 'invalido') return null;
  if (ehInterface(t)) {
    const dt = op.modo === 'const' && op.tipo === NIL ? NIL : padrao(op.tipo);
    if (op.tipo !== NIL && !ehInterface(op.tipo)) v.anot.caixas.set(e, dt);
    if (op.modo === 'const' && ehSemTipo(op.tipo) && op.tipo !== NIL) {
      const val = op.val ? paraTipo(op.val, dt) : undefined;
      v.anot.tipos.set(e, dt);
      if (val) v.anot.consts.set(e, val);
      return { ...op, tipo: dt, val };
    }
    return op;
  }
  if (op.modo === 'const' && ehSemTipo(op.tipo)) {
    if (op.tipo === NIL) { v.anot.tipos.set(e, t); return { ...op, tipo: t }; }
    const val = op.val ? paraTipo(op.val, t) : undefined;
    v.anot.tipos.set(e, t);
    if (val) v.anot.consts.set(e, val);
    return { ...op, tipo: t, val };
  }
  return op;
}

/** O valor cabe no tipo? Com contexto, escreve o "cannot use … as … value in …". */
export function atribuivel(v: Verificador, op: Operando, t: Tipo, e: Expr, contexto: string | null): boolean {
  if (op.tipo.k === 'invalido' || t.k === 'invalido') return true;
  const falhar = (resto = '') => {
    if (contexto) v.erro(e.p, `cannot use ${descreverOperando(v, op, e)} as ${textoDoTipo(t)} value in ${contexto}${resto}`);
    return false;
  };
  if (op.tipo.k === 'tupla') {
    if (contexto) v.erro(e.p, `multiple-value ${textoDe(e)} (value of type ${textoDoTipo(op.tipo)}) in single-value context`);
    return false;
  }
  if (op.modo === 'const' && op.tipo === NIL) {
    const s = subjacente(t);
    if (['ptr', 'slice', 'map', 'chan', 'func', 'interface'].includes(s.k)) { converterSemTipo(v, op, t, e); return true; }
    return falhar();
  }
  if (op.modo === 'const' && ehSemTipo(op.tipo)) {
    if (ehInterface(t)) {
      if (faltaParaImplementar(padrao(op.tipo), t)) return falhar(motivoDeInterface(padrao(op.tipo), t));
      converterSemTipo(v, op, t, e);
      return true;
    }
    const c = op.val ? cabeEm(op.val, t) : 'ok';
    if (c === 'tipo') {
      // rune e int cabem em qualquer número; o texto só em texto
      return falhar();
    }
    if (c !== 'ok') return falhar(` (${c})`);
    converterSemTipo(v, op, t, e);
    return true;
  }
  if (ehSemTipo(op.tipo) && op.tipo.k === 'basico' && op.tipo.nome === 'untyped bool') {
    if (ehBool(t)) { converterSemTipo(v, op, t, e); return true; }
    if (ehInterface(t)) { converterSemTipo(v, op, t, e); return true; }
    return falhar();
  }
  if (identicos(op.tipo, t)) return true;
  if (ehInterface(t)) {
    const falta = faltaParaImplementar(op.tipo, t);
    if (falta) return falhar(motivoDeInterface(op.tipo, t));
    converterSemTipo(v, op, t, e);
    return true;
  }
  const so = subjacente(op.tipo);
  const st = subjacente(t);
  if ((op.tipo.k !== 'nomeado' || t.k !== 'nomeado') && identicos(so, st) && so.k !== 'basico') return true;
  if (so.k === 'chan' && st.k === 'chan' && so.dir === 'ambos' && identicos(so.el, st.el) && (op.tipo.k !== 'nomeado' || t.k !== 'nomeado')) return true;
  return falhar();
}

function motivoDeInterface(de: Tipo, iface: Tipo): string {
  const falta = faltaParaImplementar(de, iface)!;
  const quem = `${textoDoTipo(de)} does not implement ${textoDoTipo(iface)}`;
  if (falta.ponteiro) return `: ${quem} (method ${falta.nome} has pointer receiver)`;
  if (falta.errado) {
    const want = (subjacente(iface) as { metodos: Map<string, TipoFunc> }).metodos.get(falta.nome)!;
    return `: ${quem} (wrong type for method ${falta.nome})\n\t\thave ${falta.nome}${assin(falta.errado)}\n\t\twant ${falta.nome}${assin(want)}`;
  }
  return `: ${quem} (missing method ${falta.nome})`;
}

function assin(f: TipoFunc): string {
  const ps = f.params.map((p, i) => (f.variadico && i === f.params.length - 1 && p.k === 'slice' ? `...${textoDoTipo(p.el)}` : textoDoTipo(p)));
  const rs = f.resultados.map(r => textoDoTipo(r));
  return `(${ps.join(', ')})${rs.length === 0 ? '' : rs.length === 1 ? ` ${rs[0]}` : ` (${rs.join(', ')})`}`;
}

// ---------- o corpo ----------

function marcarUso(v: Verificador, o: ObjVar) {
  o.usado = true;
  if (o.global || !o.fn || !v.fn || o.fn === v.fn) return;
  // variável de uma função de fora: cada função literal no caminho a captura
  for (let f: FuncInfo | null = v.fn; f && f !== o.fn; f = f.pai) f.livres.add(o);
}

function verificarBruto(v: Verificador, e: Expr, esc: Escopo, esperado: Tipo | undefined, multi: boolean, comoInstrucao: boolean): Operando {
  switch (e.k) {
    case 'int': return { modo: 'const', tipo: B('untyped int'), val: { k: 'int', v: e.v } };
    case 'float': {
      const r = racionalDe(e.cru);
      return { modo: 'const', tipo: B('untyped float'), val: { k: 'float', v: r ? paraNumero(r) : e.v, r: r ?? undefined } };
    }
    case 'rune': return { modo: 'const', tipo: B('untyped rune'), val: { k: 'int', v: BigInt(e.v) } };
    case 'str': return { modo: 'const', tipo: B('untyped string'), val: { k: 'str', v: e.v } };
    case 'paren': {
      const op = verificarExpr(v, e.x, esc, esperado, multi, comoInstrucao);
      return op;
    }
    case 'id': return identificador(v, e, esc);
    case 'funclit': return funcaoLiteral(v, e, esc);
    case 'composto': return composto(v, e, esc, esperado ?? null);
    case 'tipo': return { modo: 'tipo', tipo: v.tipoDe(e.tipo, esc) };
    case 'sel': return selecao(v, e, esc);
    case 'indice': return indice(v, e, esc);
    case 'fatia': return fatia(v, e, esc);
    case 'assert': {
      const x = umValor(v, e.x, esc);
      if (!e.tipo) { v.erro(e.p, 'invalid syntax tree: use of .(type) outside type switch'); return inv; }
      const t = v.tipoDe(e.tipo, esc);
      if (x.tipo.k === 'invalido') return inv;
      if (!ehInterface(x.tipo)) {
        v.erro(e.x.p, `invalid operation: ${textoDe(e.x)} (${descreverOperando(v, x, e.x).replace(/^.*? \(/, '').replace(/\)$/, '')}) is not an interface`);
        return inv;
      }
      if (!ehInterface(t)) {
        const falta = faltaParaImplementar(t, x.tipo);
        if (falta) v.erro(e.p, `impossible type assertion: ${textoDe(e)}\n\t${textoDoTipo(t)} does not implement ${textoDoTipo(x.tipo)} (missing method ${falta.nome})`);
      }
      return { modo: 'valor', tipo: t, virgulaOk: true };
    }
    case 'chamada': return chamada(v, e, esc, multi, comoInstrucao);
    case 'un': return unaria(v, e, esc, esperado);
    case 'bin': return binaria(v, e, esc, esperado);
  }
}

function identificador(v: Verificador, e: Expr & { k: 'id' }, esc: Escopo): Operando {
  if (e.nome === '_') { v.erro(e.p, 'cannot use _ as value'); return inv; }
  if (e.nome === 'iota' && v.iota !== null && !esc.achar('iota')) {
    return { modo: 'const', tipo: B('untyped int'), val: { k: 'int', v: BigInt(v.iota) } };
  }
  const o = esc.achar(e.nome);
  if (!o) { v.erro(e.p, `undefined: ${e.nome}`); return inv; }
  v.anot.refs.set(e, o);
  switch (o.k) {
    case 'var': marcarUso(v, o); return { modo: 'variavel', tipo: o.tipo, nome: o.nome };
    case 'const': o.usado = true; return { modo: 'const', tipo: o.tipo, val: o.valor ?? undefined, nome: o.nome };
    case 'tipo': return { modo: 'tipo', tipo: o.tipo };
    case 'func': return { modo: 'valor', tipo: o.tipo };
    case 'pacote': o.usado = true; return { modo: 'pacote', tipo: { k: 'pacote', nome: o.nome } };
    case 'embutida': return { modo: 'embutida', tipo: { k: 'embutida', nome: o.nome } };
    case 'nil': return { modo: 'const', tipo: NIL };
  }
}

function funcaoLiteral(v: Verificador, e: Expr & { k: 'funclit' }, esc: Escopo): Operando {
  const tipo = v.assinaturaDe(e.tipo, esc);
  const pai = v.fn;
  const raiz = (() => { let f = pai; while (f && f.pai) f = f.pai; return f; })();
  void raiz;
  const n = pai ? ++pai.nFilhas : 1;
  const nome = pai ? (pai.pai ? `${pai.nomeRuntime}.${n}` : `${pai.nomeRuntime}.func${n}`) : `${v.pacote.nome}.glob..func${n}`;
  const info: FuncInfo = {
    nomeRuntime: nome, decl: e, tipo, nSlots: 0, params: [], resultados: [], receptor: null,
    livres: new Set(), pai, pacote: v.pacote.nome, arq: v.arq, nFilhas: 0, biblioteca: pai?.biblioteca,
  };
  v.anot.funcs.set(e, info);
  verificarCorpo(v, info, e.tipo, e.corpo, esc, null);
  return { modo: 'valor', tipo };
}

function composto(v: Verificador, e: Expr & { k: 'composto' }, esc: Escopo, esperado: Tipo | null): Operando {
  let t: Tipo;
  if (e.tipo) {
    if (e.tipo.k === 'array' && !e.tipo.tam) {
      const el = v.tipoDe(e.tipo.el, esc);
      let n = 0;
      let i = 0;
      for (const x of e.elems) {
        if (x.chave) { const c = umValor(v, x.chave, esc); if (c.val?.k === 'int') i = Number(c.val.v); }
        i++;
        n = Math.max(n, i);
      }
      t = { k: 'array', tam: n, el };
    } else t = v.tipoDe(e.tipo, esc);
  } else if (esperado) {
    t = esperado.k === 'ptr' ? esperado.el : esperado;
  } else {
    v.erro(e.p, 'invalid composite literal type: missing type');
    return inv;
  }
  if (t.k === 'invalido') {
    for (const x of e.elems) { if (x.chave && x.chave.k !== 'id') verificarExpr(v, x.chave, esc); verificarExpr(v, x.valor, esc); }
    return inv;
  }
  const s = subjacente(t);
  const elemento = (x: Expr, el: Tipo, ctx: string) => {
    const op = x.k === 'composto' && !x.tipo ? verificarExpr(v, x, esc, el) : umValor(v, x, esc, el);
    atribuivel(v, op, el, x, ctx);
  };
  if (s.k === 'struct') {
    if (!e.elems.length) return { modo: 'valor', tipo: t };
    if (e.elems[0].chave) {
      const vistos = new Set<string>();
      for (const x of e.elems) {
        if (!x.chave || x.chave.k !== 'id') { v.erro(x.valor.p, 'mixture of field:value and value elements in struct literal'); continue; }
        const nomeDoCampo = x.chave.nome;
        const idx = s.campos.findIndex(c => c.nome === nomeDoCampo);
        if (idx < 0) {
          v.erro(x.chave.p, `unknown field ${x.chave.nome} in struct literal of type ${textoDoTipo(t)}`);
          verificarExpr(v, x.valor, esc);
          continue;
        }
        if (vistos.has(x.chave.nome)) v.erro(x.chave.p, `duplicate field name ${x.chave.nome} in struct literal`);
        vistos.add(x.chave.nome);
        if (t.k === 'nomeado' && t.pacote !== v.pacote.nome && !exportado(x.chave.nome)) {
          v.erro(x.chave.p, `cannot refer to unexported field ${x.chave.nome} in struct literal of type ${textoDoTipo(t)}`);
        }
        elemento(x.valor, s.campos[idx].tipo, 'struct literal');
      }
    } else {
      e.elems.forEach((x, i) => {
        if (x.chave) { v.erro(x.chave.p, 'mixture of field:value and value elements in struct literal'); return; }
        if (i >= s.campos.length) { if (i === s.campos.length) v.erro(x.valor.p, `too many values in struct literal of type ${textoDoTipo(t)}`); return; }
        elemento(x.valor, s.campos[i].tipo, 'struct literal');
      });
      if (e.elems.length < s.campos.length) v.erro(e.fecha, `too few values in struct literal of type ${textoDoTipo(t)}`);
    }
    return { modo: 'valor', tipo: t };
  }
  if (s.k === 'slice' || s.k === 'array') {
    let i = 0;
    for (const x of e.elems) {
      if (x.chave) {
        const c = umValor(v, x.chave, esc, INT);
        if (c.val?.k === 'int') i = Number(c.val.v);
        else if (c.tipo.k !== 'invalido') v.erro(x.chave.p, `index ${textoDe(x.chave)} must be integer constant`);
      }
      if (s.k === 'array' && i >= s.tam) v.erro(x.valor.p, `index ${i} is out of bounds (>= ${s.tam})`);
      elemento(x.valor, s.el, 'array or slice literal');
      i++;
    }
    return { modo: 'valor', tipo: t };
  }
  if (s.k === 'map') {
    for (const x of e.elems) {
      if (!x.chave) { v.erro(x.valor.p, 'missing key in map literal'); continue; }
      const kop = x.chave.k === 'composto' && !x.chave.tipo ? verificarExpr(v, x.chave, esc, s.chave) : umValor(v, x.chave, esc, s.chave);
      atribuivel(v, kop, s.chave, x.chave, 'map literal');
      elemento(x.valor, s.val, 'map literal');
    }
    return { modo: 'valor', tipo: t };
  }
  v.erro(e.p, `invalid composite literal type ${textoDoTipo(t)}`);
  return inv;
}

/** Procura o campo ou o método `nome` em `t`, subindo pelos campos embutidos. */
export function procurarMembro(t: Tipo, nome: string): Selecao | null {
  type Item = { t: Tipo; caminho: number[]; ptrs: boolean[] };
  let nivel: Item[] = [{ t, caminho: [], ptrs: [] }];
  const vistos = new Set<Tipo>();
  for (let profundidade = 0; profundidade < 8 && nivel.length; profundidade++) {
    const proximo: Item[] = [];
    for (const it of nivel) {
      let base = it.t;
      const ehPtr = base.k === 'ptr';
      if (ehPtr) base = (base as { el: Tipo }).el;
      if (vistos.has(base)) continue;
      vistos.add(base);
      if (base.k === 'nomeado') {
        const m = base.metodos.get(nome);
        if (m) return { k: 'metodo', metodo: m, caminho: it.caminho, ptrs: it.ptrs, receptor: base, iface: false, tipoDono: base };
      }
      const s = subjacente(base);
      if (s.k === 'interface') {
        const f = s.metodos.get(nome);
        if (f) return { k: 'metodo', metodo: { nome, assinatura: f, ponteiro: false }, caminho: it.caminho, ptrs: it.ptrs, receptor: base, iface: true, tipoDono: base };
      }
      if (s.k === 'struct') {
        const i = s.campos.findIndex(c => c.nome === nome);
        if (i >= 0) return { k: 'campo', caminho: [...it.caminho, i], ptrs: [...it.ptrs, ehPtr] };
        s.campos.forEach((c, j) => {
          if (c.embutido) proximo.push({ t: c.tipo, caminho: [...it.caminho, j], ptrs: [...it.ptrs, ehPtr] });
        });
      }
    }
    nivel = proximo;
  }
  return null;
}

function tipoDoCampo(t: Tipo, caminho: number[]): Tipo {
  let x = t;
  for (const i of caminho) {
    if (x.k === 'ptr') x = x.el;
    const s = subjacente(x) as { campos: { tipo: Tipo }[] };
    x = s.campos[i].tipo;
  }
  return x;
}

function selecao(v: Verificador, e: Expr & { k: 'sel' }, esc: Escopo): Operando {
  if (e.x.k === 'id') {
    const o = esc.achar(e.x.nome);
    if (o?.k === 'pacote') {
      o.usado = true;
      v.anot.refs.set(e.x, o);
      const m = o.pkg.escopo.nomes.get(e.nome);
      if (!m || !exportado(e.nome)) { v.erro(e.x.p, `undefined: ${e.x.nome}.${e.nome}`); return inv; }
      v.anot.selecoes.set(e, { k: 'pacote', obj: m });
      v.anot.refs.set(e, m);
      switch (m.k) {
        case 'var': return { modo: 'variavel', tipo: m.tipo };
        case 'const': return { modo: 'const', tipo: m.tipo, val: m.valor ?? undefined };
        case 'tipo': return { modo: 'tipo', tipo: m.tipo };
        case 'func': return { modo: 'valor', tipo: m.tipo };
        default: return inv;
      }
    }
  }
  const x = verificarExpr(v, e.x, esc);
  if (x.tipo.k === 'invalido') return inv;
  if (x.modo === 'tipo') {
    // expressão de método: Unidade.Mostrar
    const sel = procurarMembro(x.tipo, e.nome);
    if (!sel || sel.k !== 'metodo') { v.erro(e.pNome, `${textoDe(e)} undefined (type ${textoDoTipo(x.tipo)} has no method ${e.nome})`); return inv; }
    v.anot.selecoes.set(e, sel);
    const f = sel.metodo.assinatura;
    return { modo: 'valor', tipo: { k: 'func', params: [x.tipo, ...f.params], resultados: f.resultados, variadico: f.variadico } };
  }
  if (x.modo === 'pacote' || x.modo === 'nada' || x.tipo.k === 'tupla') {
    if (x.tipo.k === 'tupla') v.erro(e.x.p, `multiple-value ${textoDe(e.x)} (value of type ${textoDoTipo(x.tipo)}) in single-value context`);
    return inv;
  }
  const sel = procurarMembro(x.tipo, e.nome);
  if (!sel || sel.k === 'pacote') {
    const t = x.tipo;
    const pt = t.k === 'ptr' && subjacente(t.el).k === 'ptr';
    if (t.k === 'ptr' && ehInterface(t.el)) {
      v.erro(e.pNome, `${textoDe(e)} undefined (type ${textoDoTipo(t)} is pointer to interface, not interface)`);
      return inv;
    }
    const outro = procurarMaiusculaTrocada(x.tipo, e.nome);
    const dica = outro ? `, but does have ${outro.tipo} ${outro.nome}` : '';
    v.erro(e.pNome, `${textoDe(e)} undefined (type ${textoDoTipo(t)} has no field or method ${e.nome}${dica})`);
    void pt;
    return inv;
  }
  if (sel.k === 'campo') {
    const tc = tipoDoCampo(x.tipo, sel.caminho);
    const dono = x.tipo.k === 'ptr' ? x.tipo.el : x.tipo;
    if (dono.k === 'nomeado' && dono.pacote !== v.pacote.nome && !exportado(e.nome)) {
      v.erro(e.pNome, `${textoDe(e)} undefined (cannot refer to unexported field ${e.nome})`);
      return inv;
    }
    if (dono.k === 'nomeado' && dono.pacote === 'runtime' && dono.nome === 'MemStats' && !CAMPOS_MEDIDOS.has(e.nome)) {
      throw new ErroForaGo(`[simulador] O campo ${e.nome} existe no runtime.MemStats do Go, mas este simulador só calcula ${[...CAMPOS_MEDIDOS].join(', ')}.`);
    }
    v.anot.selecoes.set(e, sel);
    const enderecavel = x.modo === 'variavel' || sel.ptrs.some(p => p) || x.tipo.k === 'ptr';
    return { modo: enderecavel ? 'variavel' : 'valor', tipo: tc };
  }
  // método
  const m = sel.metodo;
  const dono = sel.tipoDono;
  if (dono.k === 'nomeado' && dono.pacote !== v.pacote.nome && !exportado(e.nome)) {
    v.erro(e.pNome, `${textoDe(e)} undefined (cannot refer to unexported method ${e.nome})`);
    return inv;
  }
  if (m.ponteiro && !sel.iface) {
    const recebe = sel.caminho.length ? tipoDoCampo(x.tipo, sel.caminho) : x.tipo;
    const ehPonteiro = recebe.k === 'ptr';
    const enderecavel = x.modo === 'variavel' || sel.ptrs.some(p => p);
    if (!ehPonteiro && !enderecavel) {
      v.erro(e.pNome, `cannot call pointer method ${e.nome} on ${textoDoTipo(recebe)}`);
      return inv;
    }
  }
  v.anot.selecoes.set(e, sel);
  return { modo: 'valor', tipo: m.assinatura };
}

function procurarMaiusculaTrocada(t: Tipo, nome: string): { nome: string; tipo: string } | null {
  const outro = nome[0] === nome[0].toUpperCase() ? nome[0].toLowerCase() + nome.slice(1) : nome[0].toUpperCase() + nome.slice(1);
  const s = procurarMembro(t, outro);
  if (!s || s.k === 'pacote') return null;
  return { nome: outro, tipo: s.k === 'campo' ? 'field' : 'method' };
}

function indiceConstante(v: Verificador, e: Expr, op: Operando, limite: number | null): void {
  if (op.val?.k !== 'int') return;
  const n = op.val.v;
  if (n < 0n) { v.erro(e.p, `invalid argument: index ${textoDe(e)} (constant of type int) must not be negative`); return; }
  if (limite !== null && n >= BigInt(limite)) v.erro(e.p, `invalid argument: index ${n} out of bounds [0:${limite}]`);
}

function indice(v: Verificador, e: Expr & { k: 'indice' }, esc: Escopo): Operando {
  const x = umValor(v, e.x, esc);
  if (x.tipo.k === 'invalido') { verificarExpr(v, e.i, esc); return inv; }
  let s = subjacente(x.tipo);
  let viaPtr = false;
  if (s.k === 'ptr' && subjacente(s.el).k === 'array') { s = subjacente(s.el); viaPtr = true; }
  if (s.k === 'map') {
    const k = umValor(v, e.i, esc, s.chave);
    atribuivel(v, k, s.chave, e.i, 'map index');
    return { modo: 'mapa', tipo: s.val, virgulaOk: true };
  }
  const i = umValor(v, e.i, esc, INT);
  if (i.tipo.k !== 'invalido' && !ehInteiro(i.tipo) && !(i.modo === 'const' && i.val?.k === 'float' && Number.isInteger(i.val.v))) {
    v.erro(e.i.p, `invalid argument: index ${descreverOperando(v, i, e.i)} must be integer`);
  } else if (i.modo === 'const') converterSemTipo(v, i, INT, e.i);
  if (s.k === 'slice') { indiceConstante(v, e.i, i, null); return { modo: 'variavel', tipo: s.el }; }
  if (s.k === 'array') { indiceConstante(v, e.i, i, s.tam); return { modo: x.modo === 'variavel' || viaPtr ? 'variavel' : 'valor', tipo: s.el }; }
  if (ehTexto(s)) {
    const lim = x.modo === 'const' && x.val?.k === 'str' ? new TextEncoder().encode(x.val.v).length : null;
    indiceConstante(v, e.i, i, lim);
    if (x.modo === 'const') converterSemTipo(v, x, STRING, e.x);
    return { modo: 'valor', tipo: BYTE };
  }
  v.erro(e.x.p, `invalid operation: cannot index ${descreverOperando(v, x, e.x)}`);
  return inv;
}

/**
 * Os campos do `runtime.MemStats` que o simulador calcula. Os outros existem
 * no Go e são declarados, para o struct ter a forma de verdade, mas lê-los
 * daria zero, que é um número plausível e errado: a leitura é recusada.
 */
const CAMPOS_MEDIDOS = new Set(['Alloc', 'HeapAlloc', 'HeapObjects', 'NumForcedGC']);

function fatia(v: Verificador, e: Expr & { k: 'fatia' }, esc: Escopo): Operando {
  const x = umValor(v, e.x, esc);
  for (const y of [e.ini, e.fim]) {
    if (!y) continue;
    const op = umValor(v, y, esc, INT);
    if (op.tipo.k !== 'invalido' && !ehInteiro(op.tipo)) v.erro(y.p, `invalid argument: index ${descreverOperando(v, op, y)} must be integer`);
    else if (op.modo === 'const') { converterSemTipo(v, op, INT, y); indiceConstante(v, y, op, null); }
  }
  if (x.tipo.k === 'invalido') return inv;
  const s = subjacente(x.tipo);
  if (s.k === 'slice') return { modo: 'valor', tipo: x.tipo };
  if (s.k === 'array') {
    if (x.modo !== 'variavel') { v.erro(e.x.p, `invalid operation: ${textoDe(e.x)} (slice of unaddressable value)`); return inv; }
    return { modo: 'valor', tipo: { k: 'slice', el: s.el } };
  }
  if (s.k === 'ptr' && subjacente(s.el).k === 'array') return { modo: 'valor', tipo: { k: 'slice', el: (subjacente(s.el) as { el: Tipo }).el } };
  if (ehTexto(s)) {
    if (x.modo === 'const') converterSemTipo(v, x, STRING, e.x);
    return { modo: 'valor', tipo: x.modo === 'const' ? STRING : x.tipo };
  }
  v.erro(e.x.p, `cannot slice ${descreverOperando(v, x, e.x)}`);
  return inv;
}

// ---------- operadores ----------

function unaria(v: Verificador, e: Expr & { k: 'un' }, esc: Escopo, esperado?: Tipo): Operando {
  if (e.op === '&') {
    if (e.x.k === 'composto' || (e.x.k === 'paren' && e.x.x.k === 'composto')) {
      const op = verificarExpr(v, e.x, esc, esperado && esperado.k === 'ptr' ? esperado.el : undefined);
      if (op.tipo.k === 'invalido') return inv;
      return { modo: 'valor', tipo: { k: 'ptr', el: op.tipo } };
    }
    const op = umValor(v, e.x, esc);
    if (op.tipo.k === 'invalido') return inv;
    if (op.modo !== 'variavel') {
      v.erro(e.x.p, `invalid operation: cannot take address of ${descreverOperando(v, op, e.x)}`);
      return inv;
    }
    return { modo: 'valor', tipo: { k: 'ptr', el: op.tipo } };
  }
  if (e.op === '<-') {
    const op = umValor(v, e.x, esc);
    if (op.tipo.k === 'invalido') return inv;
    const s = subjacente(op.tipo);
    if (s.k !== 'chan') { v.erro(e.p, `invalid operation: cannot receive from non-channel ${descreverOperando(v, op, e.x)}`); return inv; }
    if (s.dir === 'envia') { v.erro(e.p, `invalid operation: cannot receive from send-only channel ${descreverOperando(v, op, e.x)}`); return inv; }
    v.anot.bloqueiam.add(e);
    return { modo: 'valor', tipo: s.el, virgulaOk: true };
  }
  if (e.op === '*') {
    const op = verificarExpr(v, e.x, esc);
    if (op.tipo.k === 'invalido') return inv;
    if (op.modo === 'tipo') return { modo: 'tipo', tipo: { k: 'ptr', el: op.tipo } };
    if (op.modo === 'const' && op.tipo === NIL) { v.erro(e.p, 'invalid operation: cannot indirect nil'); return inv; }
    const s = subjacente(op.tipo);
    if (s.k !== 'ptr') { v.erro(e.x.p, `invalid operation: cannot indirect ${descreverOperando(v, op, e.x)}`); return inv; }
    return { modo: 'variavel', tipo: s.el };
  }
  const op = umValor(v, e.x, esc, esperado);
  if (op.tipo.k === 'invalido') return inv;
  const ok = e.op === '!' ? ehBool(op.tipo) : e.op === '^' ? ehInteiro(op.tipo) : ehNumerico(op.tipo);
  if (!ok) {
    v.erro(e.x.p, `invalid operation: operator ${e.op} not defined on ${descreverOperando(v, op, e.x)}`);
    return inv;
  }
  if (op.modo === 'const' && op.val) {
    const c = op.val;
    let r: ValorConst = c;
    if (e.op === '-') r = c.k === 'int' ? { k: 'int', v: -c.v } : c.k === 'float' ? { k: 'float', v: -c.v, r: c.r ? [-c.r[0], c.r[1]] : undefined } : c;
    else if (e.op === '!') r = { k: 'bool', v: !(c as { v: boolean }).v };
    else if (e.op === '^') r = { k: 'int', v: ~(c as { v: bigint }).v };
    if (!ehSemTipo(op.tipo)) {
      const cabe = cabeEm(r, op.tipo);
      if (cabe === 'overflows') { v.erro(e.p, `constant ${textoDaConst(r)} overflows ${textoDoTipo(op.tipo)}`); return inv; }
    }
    return { modo: 'const', tipo: op.tipo, val: r };
  }
  return { modo: 'valor', tipo: op.tipo };
}

const COMPARACOES = new Set(['==', '!=', '<', '<=', '>', '>=']);

function binaria(v: Verificador, e: Expr & { k: 'bin' }, esc: Escopo, esperado?: Tipo): Operando {
  if (e.op === '<<' || e.op === '>>') return deslocamento(v, e, esc, esperado);
  const a = umValor(v, e.a, esc, COMPARACOES.has(e.op) ? undefined : esperado);
  const b = umValor(v, e.b, esc, COMPARACOES.has(e.op) ? undefined : esperado);
  if (a.tipo.k === 'invalido' || b.tipo.k === 'invalido') return inv;
  const desc = (o: Operando, x: Expr) => descreverOperando(v, o, x);
  // nil só se compara com o que pode ser nil
  if (COMPARACOES.has(e.op) && (a.tipo === NIL || b.tipo === NIL)) {
    const outro = a.tipo === NIL ? b : a;
    const outroE = a.tipo === NIL ? e.b : e.a;
    if (a.tipo === NIL && b.tipo === NIL) { v.erro(e.a.p, `invalid operation: ${textoDe(e)} (operator ${e.op} not defined on nil)`); return inv; }
    const s = subjacente(outro.tipo);
    if (!['ptr', 'slice', 'map', 'chan', 'func', 'interface'].includes(s.k)) {
      v.erro(e.a.p, `invalid operation: ${textoDe(e)} (mismatched types ${textoDoTipo(a.tipo === NIL ? NIL : a.tipo).replace('untyped nil', 'untyped nil')} and ${textoDoTipo(b.tipo)})`);
      return inv;
    }
    if (e.op !== '==' && e.op !== '!=') { v.erro(e.a.p, `invalid operation: ${textoDe(e)} (operator ${e.op} not defined on nil)`); return inv; }
    converterSemTipo(v, a.tipo === NIL ? a : b, outro.tipo, a.tipo === NIL ? e.a : e.b);
    void outroE;
    return { modo: 'valor', tipo: B('untyped bool') };
  }
  // os tipos têm de ser o mesmo, depois de a constante sem tipo ganhar o do outro lado
  let ta = a.tipo;
  let tb = b.tipo;
  const semA = a.modo === 'const' && ehSemTipo(ta);
  const semB = b.modo === 'const' && ehSemTipo(tb);
  if (semA && semB) {
    // as duas constantes sem tipo: o tipo é o mais "largo" (rune < float)
    const ordem = ['untyped int', 'untyped rune', 'untyped float'];
    const na = (ta as { nome: string }).nome;
    const nb = (tb as { nome: string }).nome;
    if (ordem.includes(na) && ordem.includes(nb)) {
      const t = ordem.indexOf(na) > ordem.indexOf(nb) ? ta : tb;
      ta = t; tb = t;
    } else if (na !== nb) {
      v.erro(e.a.p, `invalid operation: ${textoDe(e)} (mismatched types ${na} and ${nb})`);
      return inv;
    }
  } else if (semA || semB) {
    const [sem, tipado, eSem] = semA ? [a, tb, e.a] : [b, ta, e.b];
    if (ehInterface(tipado) && COMPARACOES.has(e.op)) {
      converterSemTipo(v, sem, tipado, eSem);
    } else {
      const ok = sem.val ? cabeEm(sem.val, tipado) : 'ok';
      if (ok === 'tipo' || (sem.tipo.k === 'basico' && sem.tipo.nome === 'untyped bool' && !ehBool(tipado))) {
        v.erro(e.a.p, `invalid operation: ${textoDe(e)} (mismatched types ${textoDoTipo(ta)} and ${textoDoTipo(tb)})`);
        return inv;
      }
      if (ok !== 'ok') {
        v.erro(eSem.p, `cannot use ${desc(sem, eSem)} as ${textoDoTipo(tipado)} value in ${ok === 'truncated' ? 'operation' : 'operation'} (${ok})`);
        return inv;
      }
      converterSemTipo(v, sem, tipado, eSem);
      if (semA) ta = tipado; else tb = tipado;
    }
  } else if (!identicos(ta, tb)) {
    if (COMPARACOES.has(e.op) && (ehInterface(ta) || ehInterface(tb))) {
      const [i, c, eC] = ehInterface(ta) ? [ta, b, e.b] : [tb, a, e.a];
      if (!faltaParaImplementar(c.tipo, i)) {
        converterSemTipo(v, c, i, eC);
        return { modo: 'valor', tipo: B('untyped bool') };
      }
    }
    v.erro(e.a.p, `invalid operation: ${textoDe(e)} (mismatched types ${textoDoTipo(ta)} and ${textoDoTipo(tb)})`);
    return inv;
  }
  const t = ta;
  // o operador tem de existir para o tipo
  const op = e.op;
  if (op === '&&' || op === '||') {
    if (!ehBool(t)) { v.erro(e.a.p, `invalid operation: operator ${op} not defined on ${desc(a, e.a)}`); return inv; }
  } else if (op === '==' || op === '!=') {
    if (!ehComparavel(t)) {
      const s = subjacente(t);
      const qual = s.k === 'slice' ? 'slice' : s.k === 'map' ? 'map' : s.k === 'func' ? 'func' : 'struct containing uncomparable field';
      v.erro(e.a.p, `invalid operation: ${textoDe(e)} (${qual} can only be compared to nil)`);
      return inv;
    }
  } else if (COMPARACOES.has(op)) {
    if (!ehNumerico(t) && !ehTexto(t)) { v.erro(e.a.p, `invalid operation: ${textoDe(e)} (operator ${op} not defined on ${desc(a, e.a).replace(/ \(.*$/, '')} (${desc(a, e.a).replace(/^.*? \(/, '')})`); return inv; }
  } else if (op === '+') {
    if (!ehNumerico(t) && !ehTexto(t)) { v.erro(e.a.p, `invalid operation: operator + not defined on ${desc(a, e.a)}`); return inv; }
  } else if (op === '%' || op === '&' || op === '|' || op === '^' || op === '&^') {
    if (!ehInteiro(t)) { v.erro(e.a.p, `invalid operation: operator ${op} not defined on ${desc(a, e.a)}`); return inv; }
  } else if (!ehNumerico(t)) {
    v.erro(e.a.p, `invalid operation: operator ${op} not defined on ${desc(a, e.a)}`);
    return inv;
  }
  if ((op === '/' || op === '%') && b.modo === 'const' && b.val && ((b.val.k === 'int' && b.val.v === 0n) || (b.val.k === 'float' && b.val.v === 0)) && (ehInteiro(t) || a.modo === 'const')) {
    v.erro(e.b.p, 'invalid operation: division by zero');
    return inv;
  }
  const resultadoComparacao = COMPARACOES.has(op);
  if (a.modo === 'const' && b.modo === 'const' && a.val && b.val) {
    const r = dobrar(op, a.val, b.val, t);
    if (r) {
      const tr = resultadoComparacao ? B('untyped bool') : t;
      if (!ehSemTipo(tr)) {
        const cabe = cabeEm(r, tr);
        if (cabe === 'overflows') { v.erro(e.a.p, `constant ${textoDaConst(r)} overflows ${textoDoTipo(tr)}`); return inv; }
      }
      return { modo: 'const', tipo: tr, val: r };
    }
  }
  return { modo: 'valor', tipo: resultadoComparacao ? B('untyped bool') : t };
}

function dobrar(op: string, a: ValorConst, b: ValorConst, t: Tipo): ValorConst | null {
  if (a.k === 'str' && b.k === 'str') {
    switch (op) {
      case '+': return { k: 'str', v: a.v + b.v };
      case '==': return { k: 'bool', v: a.v === b.v };
      case '!=': return { k: 'bool', v: a.v !== b.v };
      case '<': return { k: 'bool', v: a.v < b.v };
      case '<=': return { k: 'bool', v: a.v <= b.v };
      case '>': return { k: 'bool', v: a.v > b.v };
      case '>=': return { k: 'bool', v: a.v >= b.v };
    }
    return null;
  }
  if (a.k === 'bool' && b.k === 'bool') {
    switch (op) {
      case '&&': return { k: 'bool', v: a.v && b.v };
      case '||': return { k: 'bool', v: a.v || b.v };
      case '==': return { k: 'bool', v: a.v === b.v };
      case '!=': return { k: 'bool', v: a.v !== b.v };
    }
    return null;
  }
  const inteiro = ehInteiro(t) && a.k !== 'float' && b.k !== 'float';
  if (inteiro || (a.k === 'int' && b.k === 'int' && !ehFlutuante(t))) {
    const x = a.k === 'int' ? a.v : BigInt(a.v as unknown as number);
    const y = b.k === 'int' ? b.v : BigInt(b.v as unknown as number);
    switch (op) {
      case '+': return { k: 'int', v: x + y };
      case '-': return { k: 'int', v: x - y };
      case '*': return { k: 'int', v: x * y };
      case '/': return { k: 'int', v: x / y };
      case '%': return { k: 'int', v: x % y };
      case '&': return { k: 'int', v: x & y };
      case '|': return { k: 'int', v: x | y };
      case '^': return { k: 'int', v: x ^ y };
      case '&^': return { k: 'int', v: x & ~y };
      case '==': return { k: 'bool', v: x === y };
      case '!=': return { k: 'bool', v: x !== y };
      case '<': return { k: 'bool', v: x < y };
      case '<=': return { k: 'bool', v: x <= y };
      case '>': return { k: 'bool', v: x > y };
      case '>=': return { k: 'bool', v: x >= y };
    }
    return null;
  }
  const ra = exato(a);
  const rb = exato(b);
  if (ra && rb) {
    const [an, ad] = ra, [bn, bd] = rb;
    const fr = (r: [bigint, bigint]): ValorConst => { const q = reduzir(r); return { k: 'float', v: paraNumero(q), r: q }; };
    switch (op) {
      case '+': return fr([an * bd + bn * ad, ad * bd]);
      case '-': return fr([an * bd - bn * ad, ad * bd]);
      case '*': return fr([an * bn, ad * bd]);
      case '/': if (bn === 0n) return null; return fr([an * bd, ad * bn]);
      case '==': return { k: 'bool', v: an * bd === bn * ad };
      case '!=': return { k: 'bool', v: an * bd !== bn * ad };
      case '<': return { k: 'bool', v: an * bd < bn * ad };
      case '<=': return { k: 'bool', v: an * bd <= bn * ad };
      case '>': return { k: 'bool', v: an * bd > bn * ad };
      case '>=': return { k: 'bool', v: an * bd >= bn * ad };
    }
  }
  const x = Number(a.v);
  const y = Number(b.v);
  switch (op) {
    case '+': return { k: 'float', v: x + y };
    case '-': return { k: 'float', v: x - y };
    case '*': return { k: 'float', v: x * y };
    case '/': return { k: 'float', v: x / y };
    case '==': return { k: 'bool', v: x === y };
    case '!=': return { k: 'bool', v: x !== y };
    case '<': return { k: 'bool', v: x < y };
    case '<=': return { k: 'bool', v: x <= y };
    case '>': return { k: 'bool', v: x > y };
    case '>=': return { k: 'bool', v: x >= y };
  }
  return null;
}

function deslocamento(v: Verificador, e: Expr & { k: 'bin' }, esc: Escopo, esperado?: Tipo): Operando {
  const a = umValor(v, e.a, esc, esperado);
  const b = umValor(v, e.b, esc);
  if (a.tipo.k === 'invalido' || b.tipo.k === 'invalido') return inv;
  if (!ehInteiro(b.tipo) && !(b.modo === 'const' && b.val?.k === 'int')) { v.erro(e.b.p, `invalid operation: shift count ${descreverOperando(v, b, e.b)} must be integer`); return inv; }
  if (b.modo === 'const') converterSemTipo(v, b, b.tipo.k === 'basico' && ehSemTipo(b.tipo) ? B('uint') : b.tipo, e.b);
  if (!ehInteiro(a.tipo) && !(a.modo === 'const' && a.val?.k === 'float' && Number.isInteger(a.val.v))) { v.erro(e.a.p, `invalid operation: shifted operand ${descreverOperando(v, a, e.a)} must be integer`); return inv; }
  if (a.modo === 'const' && b.modo === 'const' && a.val && b.val) {
    const x = a.val.k === 'int' ? a.val.v : BigInt(a.val.v as number);
    const y = (b.val as { v: bigint }).v;
    return { modo: 'const', tipo: a.tipo.k === 'basico' && (a.tipo as { nome: string }).nome === 'untyped float' ? B('untyped int') : a.tipo, val: { k: 'int', v: e.op === '<<' ? x << y : x >> y } };
  }
  if (a.modo === 'const') {
    const t = esperado && ehInteiro(esperado) ? esperado : INT;
    converterSemTipo(v, a, t, e.a);
    return { modo: 'valor', tipo: t };
  }
  return { modo: 'valor', tipo: a.tipo };
}

// ---------- chamadas ----------

function chamada(v: Verificador, e: Expr & { k: 'chamada' }, esc: Escopo, multi: boolean, comoInstrucao: boolean): Operando {
  const f = verificarExpr(v, e.f, esc);
  if (f.tipo.k === 'invalido') { for (const a of e.args) verificarExpr(v, a, esc); return inv; }
  if (f.modo === 'tipo') return conversao(v, e, f.tipo, esc);
  if (f.modo === 'embutida') return embutida(v, e, (f.tipo as { nome: string }).nome, esc, comoInstrucao);
  const s = subjacente(f.tipo);
  if (s.k !== 'func') {
    v.erro(e.f.p, `invalid operation: cannot call non-function ${descreverOperando(v, f, e.f)}`);
    for (const a of e.args) verificarExpr(v, a, esc);
    return inv;
  }
  const sel = v.anot.selecoes.get(e.f);
  v.anot.chamadas.set(e, { k: sel?.k === 'metodo' ? 'metodo' : 'funcao' });
  const nativo = nativoDe(v, e.f, sel);
  if (!nativo || NATIVOS_QUE_ESPERAM.has(nativo)) v.anot.bloqueiam.add(e);
  argumentos(v, e, s, esc, nomeDaChamada(e.f));
  void multi;
  if (!s.resultados.length) return { modo: 'nada', tipo: { k: 'tupla', tipos: [] } };
  if (s.resultados.length === 1) return { modo: 'valor', tipo: s.resultados[0] };
  return { modo: 'valor', tipo: { k: 'tupla', tipos: s.resultados } };
}

function nativoDe(v: Verificador, f: Expr, sel: Selecao | undefined): string | null {
  if (sel?.k === 'pacote' && sel.obj.k === 'func') return sel.obj.nativo ?? null;
  if (sel?.k === 'metodo') {
    const n = sel.metodo.nativo;
    if (n) return n;
    if (sel.iface) {
      const d = sel.tipoDono;
      if (d.k === 'nomeado' && d.pacote && d.pacote !== 'main' && !sel.metodo.decl) return `${d.pacote}.${d.nome}.${sel.metodo.nome}`;
    }
    return null;
  }
  if (f.k === 'id') {
    const o = v.anot.refs.get(f);
    if (o?.k === 'func') return o.nativo ?? null;
  }
  return null;
}

function nomeDaChamada(f: Expr): string {
  const x = f.k === 'paren' ? f.x : f;
  return textoDe(x);
}

function argumentos(v: Verificador, e: Expr & { k: 'chamada' }, s: TipoFunc, esc: Escopo, nome: string) {
  const ps = s.params;
  // f(g()) com g de vários resultados espalha os resultados
  if (e.args.length === 1 && e.args[0].k === 'chamada' && !e.reticencias) {
    const op = verificarExpr(v, e.args[0], esc, ps[0], true);
    if (op.tipo.k === 'tupla' && op.tipo.tipos.length !== 1) {
      const ts = op.tipo.tipos;
      const quer = s.variadico ? ps.length - 1 : ps.length;
      if (ts.length < quer || (!s.variadico && ts.length > quer)) {
        const have = `(${ts.map(t => textoDoTipo(t)).join(', ')})`;
        v.erro(ts.length < quer ? e.fecha : e.args[0].p, `${ts.length < quer ? 'not enough' : 'too many'} arguments in call to ${nome}\n\thave ${have}\n\twant ${querTexto(s)}`);
        return;
      }
      ts.forEach((t, i) => {
        const alvo = i >= ps.length - 1 && s.variadico ? (ps[ps.length - 1] as { el: Tipo }).el : ps[i];
        if (!atribuivelSimples(t, alvo)) v.erro(e.args[0].p, `cannot use ${textoDe(e.args[0])} (value of type ${textoDoTipo(op.tipo)}) as ${textoDoTipo(alvo)} value in argument to ${nome}`);
        else if (ehInterface(alvo) && !ehInterface(t)) v.anot.caixas.set(e.args[0], t);
      });
      (v.anot as { espalhadas?: Set<Expr> }).espalhadas ??= new Set();
      (v.anot as { espalhadas?: Set<Expr> }).espalhadas!.add(e);
      return;
    }
    // um valor só: segue o caminho comum, sem verificar de novo
    return argumentosComuns(v, e, s, esc, nome, [op]);
  }
  argumentosComuns(v, e, s, esc, nome, null);
}

function atribuivelSimples(de: Tipo, para: Tipo): boolean {
  if (identicos(de, para)) return true;
  if (ehInterface(para)) return !faltaParaImplementar(de, para);
  return false;
}

function querTexto(s: TipoFunc): string {
  return `(${s.params.map((p, i) => (s.variadico && i === s.params.length - 1 && p.k === 'slice' ? `...${textoDoTipo(p.el)}` : textoDoTipo(p))).join(', ')})`;
}

function argumentosComuns(v: Verificador, e: Expr & { k: 'chamada' }, s: TipoFunc, esc: Escopo, nome: string, prontos: Operando[] | null) {
  const ps = s.params;
  const n = e.args.length;
  const fixos = s.variadico ? ps.length - 1 : ps.length;
  const ops: Operando[] = e.args.map((a, i) => {
    if (prontos?.[i]) return prontos[i];
    const alvo = i < fixos ? ps[i] : s.variadico ? (e.reticencias ? ps[ps.length - 1] : (ps[ps.length - 1] as { el: Tipo }).el) : undefined;
    return a.k === 'composto' && !a.tipo ? verificarExpr(v, a, esc, alvo) : umValor(v, a, esc, alvo);
  });
  if (e.reticencias) {
    if (!s.variadico) { v.erro(e.args[n - 1].p, `have (...) in call to non-variadic ${nome}`); return; }
    if (n !== ps.length) {
      v.erro(n < ps.length ? e.fecha : e.args[ps.length].p, `${n < ps.length ? 'not enough' : 'too many'} arguments in call to ${nome}\n\thave (${ops.map(o => textoDaAmostra(o)).join(', ')}...)\n\twant ${querTexto(s)}`);
      return;
    }
  } else if (n < fixos || (!s.variadico && n > fixos)) {
    if (ops.some(o => o.tipo.k === 'invalido')) return;
    const pos = n < fixos ? (n ? e.args[n - 1].p : e.fecha) : e.args[fixos].p;
    const posFinal = n < fixos && n ? fimDe(e.args[n - 1]) : pos;
    v.erro(posFinal, `${n < fixos ? 'not enough' : 'too many'} arguments in call to ${nome}\n\thave (${ops.map(o => textoDaAmostra(o)).join(', ')})\n\twant ${querTexto(s)}`);
    return;
  }
  ops.forEach((op, i) => {
    const a = e.args[i];
    const alvo = i < fixos ? ps[i] : e.reticencias ? ps[ps.length - 1] : (ps[ps.length - 1] as { el: Tipo }).el;
    atribuivel(v, op, alvo, a, `argument to ${nome}`);
  });
}

/** A posição em que o Go aponta o "not enough arguments": o fim do último argumento. */
function fimDe(e: Expr): { lin: number; col: number } {
  if (e.k === 'int' || e.k === 'float' || e.k === 'str' || e.k === 'rune') return { lin: e.p.lin, col: e.p.col + Math.max(0, new TextEncoder().encode(e.cru).length - 1) };
  if (e.k === 'id') return { lin: e.p.lin, col: e.p.col + new TextEncoder().encode(e.nome).length - 1 };
  if (e.k === 'chamada' || e.k === 'composto') return e.fecha;
  return e.p;
}

function conversao(v: Verificador, e: Expr & { k: 'chamada' }, t: Tipo, esc: Escopo): Operando {
  v.anot.chamadas.set(e, { k: 'conversao', para: t });
  if (e.args.length !== 1) {
    v.erro(e.args.length ? e.args[1].p : e.fecha, e.args.length ? `too many arguments in conversion to ${textoDoTipo(t)}` : `missing argument in conversion to ${textoDoTipo(t)}`);
    for (const a of e.args) verificarExpr(v, a, esc);
    return inv;
  }
  const a = e.args[0];
  const op = a.k === 'composto' && !a.tipo ? verificarExpr(v, a, esc, t) : umValor(v, a, esc, t);
  if (op.tipo.k === 'invalido') return inv;
  const de = op.tipo;
  const sd = subjacente(de);
  const st = subjacente(t);
  const ok = (() => {
    if (op.modo === 'const' && de === NIL) return ['ptr', 'slice', 'map', 'chan', 'func', 'interface'].includes(st.k);
    if (op.modo === 'const' && ehSemTipo(de) && op.val) {
      if (ehNumerico(st) && (op.val.k === 'int' || op.val.k === 'float')) return true;
      if (ehTexto(st) && (op.val.k === 'str' || (op.val.k === 'int' && de.k === 'basico' && /rune|int/.test(de.nome)))) return true;
      if (ehBool(st) && op.val.k === 'bool') return true;
      if (st.k === 'slice' && op.val.k === 'str' && st.el.k === 'basico' && (st.el.nome === 'uint8' || st.el.nome === 'int32')) return true;
      return ehInterface(st);
    }
    if (atribuivelSimples(de, t)) return true;
    if (identicos(sd, st)) return true;
    if (ehNumerico(sd) && ehNumerico(st)) return true;
    if (ehTexto(st) && (ehInteiro(sd) || (sd.k === 'slice' && sd.el.k === 'basico' && (sd.el.nome === 'uint8' || sd.el.nome === 'int32')))) return true;
    if (ehTexto(sd) && st.k === 'slice' && st.el.k === 'basico' && (st.el.nome === 'uint8' || st.el.nome === 'int32')) return true;
    if (sd.k === 'ptr' && st.k === 'ptr' && identicos(subjacente(sd.el), subjacente(st.el))) return true;
    return false;
  })();
  if (!ok) {
    v.erro(a.p, `cannot convert ${descreverOperando(v, op, a)} to type ${textoDoTipo(t)}`);
    return inv;
  }
  if (op.modo === 'const' && op.val && !ehInterface(st)) {
    // conversão de constante continua constante, e tem de caber
    if (ehNumerico(st) && (op.val.k === 'int' || op.val.k === 'float')) {
      const c = cabeEm(op.val, t);
      if (c === 'overflows' || (c === 'truncated' && ehInteiro(st))) {
        v.erro(a.p, `cannot convert ${descreverOperando(v, op, a)} to type ${textoDoTipo(t)} (${c})`);
        return inv;
      }
      if (ehSemTipo(de)) converterSemTipo(v, op, ehInteiro(st) ? (op.val.k === 'float' ? FLOAT64 : INT) : FLOAT64, a);
      return { modo: 'const', tipo: t, val: paraTipo(op.val, t) };
    }
    if (ehTexto(st) && op.val.k === 'str') { if (ehSemTipo(de)) converterSemTipo(v, op, STRING, a); return { modo: 'const', tipo: t, val: op.val }; }
    if (ehTexto(st) && op.val.k === 'int') { if (ehSemTipo(de)) converterSemTipo(v, op, RUNE, a); return { modo: 'const', tipo: t, val: { k: 'str', v: String.fromCodePoint(Number(op.val.v)) } }; }
    if (ehBool(st) && op.val.k === 'bool') { if (ehSemTipo(de)) converterSemTipo(v, op, BOOL, a); return { modo: 'const', tipo: t, val: op.val }; }
  }
  if (op.modo === 'const' && ehSemTipo(de)) converterSemTipo(v, op, ehInterface(st) ? t : padrao(de), a);
  else if (ehInterface(st) && !ehInterface(de)) v.anot.caixas.set(a, de);
  return { modo: 'valor', tipo: t };
}

function embutida(v: Verificador, e: Expr & { k: 'chamada' }, nome: string, esc: Escopo, comoInstrucao: boolean): Operando {
  v.anot.chamadas.set(e, { k: 'embutida', nome });
  const args = e.args;
  const quantos = (min: number, max: number): boolean => {
    if (args.length < min) {
      v.erro(e.fecha, `not enough arguments for ${textoDe(e)} (expected ${min}, found ${args.length})`);
      for (const a of args) verificarExpr(v, a, esc);
      return false;
    }
    if (args.length > max) {
      v.erro(e.p, `invalid operation: too many arguments for ${textoDe(e)} (expected ${max}, found ${args.length})`);
      for (const a of args) verificarExpr(v, a, esc);
      return false;
    }
    return true;
  };
  switch (nome) {
    case 'len': case 'cap': {
      if (!quantos(1, 1)) return inv;
      const op = umValor(v, args[0], esc);
      if (op.tipo.k === 'invalido') return inv;
      let s = subjacente(op.tipo);
      if (s.k === 'ptr' && subjacente(s.el).k === 'array') s = subjacente(s.el);
      const ok = nome === 'len' ? (ehTexto(s) || ['slice', 'array', 'map', 'chan'].includes(s.k)) : ['slice', 'array', 'chan'].includes(s.k);
      if (!ok) { v.erro(args[0].p, `invalid argument: ${descreverOperando(v, op, args[0])} for built-in ${nome}`); return inv; }
      if (op.modo === 'const' && op.val?.k === 'str') {
        converterSemTipo(v, op, STRING, args[0]);
        return { modo: 'const', tipo: INT, val: { k: 'int', v: BigInt(new TextEncoder().encode(op.val.v).length) } };
      }
      if (s.k === 'array' && !temChamadaOuCanal(args[0])) return { modo: 'const', tipo: INT, val: { k: 'int', v: BigInt(s.tam) } };
      return { modo: 'valor', tipo: INT };
    }
    case 'append': {
      if (!args.length) { v.erro(e.fecha, 'not enough arguments for append() (expected 1, found 0)'); return inv; }
      const s0 = umValor(v, args[0], esc);
      if (s0.tipo.k === 'invalido') { for (const a of args.slice(1)) verificarExpr(v, a, esc); return inv; }
      const st = s0.modo === 'const' && s0.tipo === NIL ? null : subjacente(s0.tipo);
      if (!st || st.k !== 'slice') {
        v.erro(args[0].p, `invalid argument: ${descreverOperando(v, s0, args[0])} is not a slice`);
        for (const a of args.slice(1)) verificarExpr(v, a, esc);
        return inv;
      }
      if (e.reticencias) {
        if (args.length !== 2) { v.erro(e.p, `can only use ... with final argument in list`); return inv; }
        const o = umValor(v, args[1], esc, s0.tipo);
        if (st.el.k === 'basico' && st.el.nome === 'uint8' && ehTexto(o.tipo)) { if (o.modo === 'const') converterSemTipo(v, o, STRING, args[1]); return { modo: 'valor', tipo: s0.tipo }; }
        atribuivel(v, o, { k: 'slice', el: st.el }, args[1], 'argument to append');
        return { modo: 'valor', tipo: s0.tipo };
      }
      for (const a of args.slice(1)) {
        const o = a.k === 'composto' && !a.tipo ? verificarExpr(v, a, esc, st.el) : umValor(v, a, esc, st.el);
        atribuivel(v, o, st.el, a, 'argument to append');
      }
      return { modo: 'valor', tipo: s0.tipo };
    }
    case 'make': {
      if (!args.length) { v.erro(e.fecha, 'not enough arguments for make() (expected 1, found 0)'); return inv; }
      const t0 = verificarExpr(v, args[0], esc);
      if (t0.tipo.k === 'invalido') return inv;
      if (t0.modo !== 'tipo') { v.erro(args[0].p, `${textoDe(args[0])} is not a type`); return inv; }
      const s = subjacente(t0.tipo);
      if (!['slice', 'map', 'chan'].includes(s.k)) { v.erro(args[0].p, `invalid argument: cannot make ${textoDe(args[0])}; type must be slice, map, or channel`); return inv; }
      if (s.k === 'slice' && args.length < 2) { v.erro(e.p, `invalid operation: ${textoDe(e)} expects 2 or 3 arguments; found 1`); return inv; }
      if (args.length > 3) { v.erro(e.p, `invalid operation: ${textoDe(e)} expects 2 or 3 arguments; found ${args.length}`); return inv; }
      for (const a of args.slice(1)) {
        const o = umValor(v, a, esc, INT);
        if (o.tipo.k !== 'invalido' && !ehInteiro(o.tipo) && !(o.modo === 'const' && o.val?.k === 'float' && Number.isInteger(o.val.v))) {
          v.erro(a.p, `cannot convert ${descreverOperando(v, o, a)} to type int`);
        } else if (o.modo === 'const') {
          if (o.val?.k === 'int' && o.val.v < 0n) v.erro(a.p, `invalid argument: index ${textoDe(a)} (constant of type int) must not be negative`);
          converterSemTipo(v, o, INT, a);
        }
      }
      return { modo: 'valor', tipo: t0.tipo };
    }
    case 'new': {
      if (!quantos(1, 1)) return inv;
      const t0 = verificarExpr(v, args[0], esc);
      if (t0.modo !== 'tipo') { if (t0.tipo.k !== 'invalido') v.erro(args[0].p, `${textoDe(args[0])} is not a type`); return inv; }
      return { modo: 'valor', tipo: { k: 'ptr', el: t0.tipo } };
    }
    case 'delete': {
      if (!quantos(2, 2)) return { modo: 'nada', tipo: { k: 'tupla', tipos: [] } };
      const m = umValor(v, args[0], esc);
      const s = subjacente(m.tipo);
      if (m.tipo.k !== 'invalido' && s.k !== 'map') { v.erro(args[0].p, `invalid argument: ${descreverOperando(v, m, args[0])} is not a map`); verificarExpr(v, args[1], esc); return { modo: 'nada', tipo: { k: 'tupla', tipos: [] } }; }
      const k = umValor(v, args[1], esc, s.k === 'map' ? s.chave : undefined);
      if (s.k === 'map') atribuivel(v, k, s.chave, args[1], 'argument to delete');
      return { modo: 'nada', tipo: { k: 'tupla', tipos: [] } };
    }
    case 'copy': {
      if (!quantos(2, 2)) return inv;
      const a = umValor(v, args[0], esc);
      const b = umValor(v, args[1], esc);
      if (b.modo === 'const') converterSemTipo(v, b, STRING, args[1]);
      void a;
      return { modo: 'valor', tipo: INT };
    }
    case 'panic': {
      if (!quantos(1, 1)) return { modo: 'nada', tipo: { k: 'tupla', tipos: [] } };
      const op = umValor(v, args[0], esc, ANY);
      atribuivel(v, op, ANY, args[0], 'argument to panic');
      return { modo: 'nada', tipo: { k: 'tupla', tipos: [] } };
    }
    case 'recover': {
      if (!quantos(0, 0)) return inv;
      return { modo: 'valor', tipo: ANY };
    }
    case 'print': case 'println': {
      for (const a of args) {
        const op = umValor(v, a, esc);
        if (op.modo === 'const') converterSemTipo(v, op, padrao(op.tipo), a);
      }
      return { modo: 'nada', tipo: { k: 'tupla', tipos: [] } };
    }
    case 'close': {
      if (!quantos(1, 1)) return { modo: 'nada', tipo: { k: 'tupla', tipos: [] } };
      const c = umValor(v, args[0], esc);
      const s = subjacente(c.tipo);
      if (c.tipo.k !== 'invalido' && s.k !== 'chan') v.erro(args[0].p, `invalid operation: non-chan argument ${descreverOperando(v, c, args[0])}`);
      else if (s.k === 'chan' && s.dir === 'recebe') v.erro(args[0].p, `invalid operation: cannot close receive-only channel ${descreverOperando(v, c, args[0])}`);
      return { modo: 'nada', tipo: { k: 'tupla', tipos: [] } };
    }
    case 'min': case 'max': {
      if (!args.length) { v.erro(e.fecha, `not enough arguments for ${nome}() (expected 1, found 0)`); return inv; }
      const ops = args.map(a => umValor(v, a, esc));
      if (ops.some(o => o.tipo.k === 'invalido')) return inv;
      const tipado = ops.find(o => !(o.modo === 'const' && ehSemTipo(o.tipo)));
      const t = tipado ? tipado.tipo : ops.reduce((acc, o) => ((o.tipo as { nome: string }).nome === 'untyped float' ? o.tipo : acc), ops[0].tipo);
      for (const [i, o] of ops.entries()) {
        if (!ehNumerico(o.tipo) && !ehTexto(o.tipo)) { v.erro(args[i].p, `invalid argument: ${descreverOperando(v, o, args[i])} cannot be ordered`); return inv; }
        if (o.modo === 'const' && ehSemTipo(o.tipo)) { if (!ehSemTipo(t)) atribuivel(v, o, t, args[i], `argument to ${nome}`); }
        else if (!identicos(o.tipo, t)) { v.erro(args[i].p, `invalid argument: mismatched types ${textoDoTipo(t)} (previous argument) and ${textoDoTipo(o.tipo)} (type of ${textoDe(args[i])})`); return inv; }
      }
      if (ops.every(o => o.modo === 'const' && o.val)) {
        const vals = ops.map(o => o.val!);
        const num = (c: ValorConst) => (c.k === 'int' ? Number(c.v) : c.k === 'float' ? c.v : 0);
        const melhor = vals.reduce((a, b) => (nome === 'min' ? (num(b) < num(a) ? b : a) : (num(b) > num(a) ? b : a)));
        return { modo: 'const', tipo: t, val: melhor };
      }
      return { modo: 'valor', tipo: t };
    }
    case 'clear': {
      if (!quantos(1, 1)) return { modo: 'nada', tipo: { k: 'tupla', tipos: [] } };
      umValor(v, args[0], esc);
      return { modo: 'nada', tipo: { k: 'tupla', tipos: [] } };
    }
  }
  void comoInstrucao;
  return inv;
}

function temChamadaOuCanal(e: Expr): boolean {
  switch (e.k) {
    case 'chamada': return true;
    case 'un': return e.op === '<-' || temChamadaOuCanal(e.x);
    case 'bin': return temChamadaOuCanal(e.a) || temChamadaOuCanal(e.b);
    case 'paren': return temChamadaOuCanal(e.x);
    case 'sel': return temChamadaOuCanal(e.x);
    case 'indice': return temChamadaOuCanal(e.x) || temChamadaOuCanal(e.i);
    default: return false;
  }
}

export { procurarMaiusculaTrocada, metodosDe, BOOL, STRING, RUNE };
export type { TipoSint, MetodoGo };
export const _escopoNovo = (pai: Escopo) => new Escopo(pai);
export const _contar = contar;
