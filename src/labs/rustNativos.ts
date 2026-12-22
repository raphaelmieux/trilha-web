import type { Expr } from './rustSintaxe';
import type { InfoFn } from './rustAnalisador';
import { limites, ehInteiro, ehDecimal, type Tipo } from './rustTipos';
import {
  Letra, UNIDADE, lugarDe, ehObj, abrir, abrirTudo, texto, itensDe, display, debug, igual, comparar, clonar,
  type Valor,
} from './rustValores';
import type { ExecutorRust } from './rustExecucao';

/**
 * Os corpos da biblioteca do simulador de Rust, pelo nome `Tipo::metodo`.
 *
 * Duas regras do std que erram calado se escritas do jeito óbvio. O
 * comprimento de texto é em bytes de UTF-8, e não em letras:
 * `"Falcão".len()` é 7, e o índice de `find` também é em bytes — é o que faz
 * `&s[0..5]` cair no meio do "ã". E o `max` de um iterador devolve o
 * último dos maiores, e o `min` o primeiro dos menores, como o Rust.
 *
 * Os iteradores são preguiçosos: `map` e `filter` não rodam nada até alguém
 * pedir o próximo, e é por isso que o fecho de um `map` sem `collect` nunca
 * executa.
 */

type N = (x: ExecutorRust, rec: Valor, args: Valor[], e: Expr | undefined, fn?: InfoFn) => Valor;

const bytes = (s: string) => new TextEncoder().encode(s).length;
const S = (s: string): Valor => ({ k: 'S', s });
const Some = (v: Valor): Valor => ({ k: 'E', adt: 'Option', v: 'Some', campos: [v] });
const None: Valor = { k: 'E', adt: 'Option', v: 'None', campos: [] };
const Ok = (v: Valor): Valor => ({ k: 'E', adt: 'Result', v: 'Ok', campos: [v] });
const Err = (v: Valor): Valor => ({ k: 'E', adt: 'Result', v: 'Err', campos: [v] });
const opcao = (v: Valor | undefined): Valor => (v === undefined ? None : Some(v));
const iter = (prox: () => Valor | undefined): Valor => ({ k: 'I', prox });
const deLista = (lista: Valor[]): Valor => { let i = 0; return iter(() => (i < lista.length ? lista[i++] : undefined)); };
const ref = (lista: Valor[], i: number, mut = false): Valor => ({ k: 'R', lugar: lugarDe(lista, i), mut });

const sobre = (v: Valor) => abrirTudo(v) as Extract<Valor, { k: 'V' }>;
const mapa = (v: Valor) => abrirTudo(v) as Extract<Valor, { k: 'M' }>;
const enumv = (v: Valor) => abrirTudo(v) as Extract<Valor, { k: 'E' }>;

/** O lugar de um nativo que pede `&self`: o Vec de verdade, e não uma cópia. */
function proxDe(x: ExecutorRust, v: Valor): () => Valor | undefined {
  const r = abrirTudo(v);
  if (ehObj(r) && r.k === 'I') return r.prox;
  return x.iterador(v);
}

function tipoDaChamada(x: ExecutorRust, e: Expr | undefined): Tipo | undefined {
  if (!e) return undefined;
  const t = x.p.anot.tipos.get(e.id);
  return t ? x.p.u.resolver(t) : undefined;
}

function chamarF(x: ExecutorRust, f: Valor, ...args: Valor[]): Valor { return x.chamarValor(f, args); }

function onde(x: ExecutorRust, e: Expr | undefined): string {
  if (!e) return 'src/main.rs:1:1';
  const alvo = e.k === 'metodo' ? { t: e.tNome } : e;
  return x.onde(alvo as Expr);
}

function desembrulhar(x: ExecutorRust, v: Valor, e: Expr | undefined, msg?: string): Valor {
  const o = enumv(v);
  if (o.adt === 'Option') {
    if (o.v === 'Some') return o.campos[0];
    x.panico(onde(x, e), msg ?? 'called `Option::unwrap()` on a `None` value');
  }
  if (o.v === 'Ok') return o.campos[0];
  x.panico(onde(x, e), `${msg ?? 'called `Result::unwrap()` on an `Err` value'}: ${debug(o.campos[0], false, x.escritor)}`);
}

/** O `parse::<T>()`: o T sai do tipo da chamada, e o erro é o do Rust para cada um. */
function analisar(x: ExecutorRust, s: string, e: Expr | undefined): Valor {
  const t = tipoDaChamada(x, e);
  const alvo = t && t.k === 'adt' && t.nome === 'Result' ? x.p.u.resolver(t.args[0]) : undefined;
  const erroInt = (k: string): Valor => Err({ k: 'Erro', tipo: 'ParseInt', tipoDoErro: k });
  if (alvo && ehDecimal(alvo)) {
    const limpo = s;
    if (limpo === '') return Err({ k: 'Erro', tipo: 'ParseFloat', tipoDoErro: 'FloatVazio' });
    if (/^[+-]?(inf|infinity|nan)$/i.test(limpo)) return Ok(/nan/i.test(limpo) ? NaN : limpo.startsWith('-') ? -Infinity : Infinity);
    if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(limpo)) return Err({ k: 'Erro', tipo: 'ParseFloat', tipoDoErro: 'Float' });
    return Ok(Number(limpo));
  }
  if (alvo && alvo.k === 'prim' && alvo.n === 'bool') {
    if (s === 'true') return Ok(true);
    if (s === 'false') return Ok(false);
    return Err({ k: 'Erro', tipo: 'ParseInt', tipoDoErro: 'ParseBool' });
  }
  if (alvo && alvo.k === 'prim' && alvo.n === 'char') {
    const cs = Array.from(s);
    return cs.length === 1 ? Ok(new Letra(cs[0])) : Err({ k: 'Erro', tipo: 'ParseInt', tipoDoErro: 'ParseChar' });
  }
  if (alvo && alvo.k === 'adt' && alvo.nome === 'String') return Ok(S(s));
  const n = alvo && ehInteiro(alvo) ? (alvo as { n: string }).n : 'i32';
  if (s === '') return erroInt('Empty');
  const sinal = s[0] === '+' || s[0] === '-' ? s[0] : '';
  const corpo = sinal ? s.slice(1) : s;
  if (corpo === '' ) return erroInt('InvalidDigit');
  if (sinal === '-' && n.startsWith('u')) return erroInt('InvalidDigit');
  if (!/^\d+$/.test(corpo)) return erroInt('InvalidDigit');
  const v = BigInt(sinal === '-' ? '-' + corpo : corpo);
  const [min, max] = limites(n);
  if (v > max) return erroInt('PosOverflow');
  if (v < min) return erroInt('NegOverflow');
  return Ok(v);
}

/**
 * O bloco de um `collect` em Vec. Da fonte confiável (um vetor, uma faixa, e
 * o `map` deles) o Rust sabe o tamanho e pede o exato; das outras (`split`,
 * `filter`, `lines`) ele pede o maior entre o mínimo do tipo e o que a dica
 * da fonte promete, e cresce dobrando.
 */
function blocoDoColetado(x: ExecutorRust, v: Valor, n: number, item: number, dica?: { inf: number; exato: boolean }) {
  if (dica?.exato) { x.heap.registrar(v as object, 'vetor', n, item); return; }
  if (!n) { x.heap.registrar(v as object, 'vetor', 0, item); return; }
  const minimo = item === 1 ? 8 : item <= 1024 ? 4 : 1;
  const depoisDoPrimeiro = Math.max(0, (dica?.inf ?? 0) - 1);
  x.heap.registrar(v as object, 'vetor', Math.max(minimo, depoisDoPrimeiro + 1), item);
  x.heap.crescerAte(v as object, n);
}

/** O tamanho do item do `Vec<T>` que a chamada devolve. */
function itemDe(x: ExecutorRust, e: Expr | undefined): number {
  const t = tipoDaChamada(x, e);
  return t && t.k === 'adt' && t.args[0] ? x.tamanho(t.args[0]) : 8;
}

/** A ordenação estável pede um rascunho do tamanho do vetor acima de 20 itens, e o devolve no fim. */
function rascunhoDaOrdenacao(x: ExecutorRust, n: number, e: Expr | undefined) {
  if (n <= 20 || !e || e.k !== 'metodo') return;
  const t = x.p.anot.tipos.get(e.rec.id);
  let r = t ? x.p.u.raso(t) : undefined;
  while (r && r.k === 'ref') r = x.p.u.raso(r.alvo);
  const item = r && r.k === 'adt' && r.args[0] ? x.tamanho(r.args[0]) : r && r.k === 'arranjo' ? x.tamanho(r.item) : 8;
  x.heap.temporario(n * item);
}

function coletar(x: ExecutorRust, prox: () => Valor | undefined, e: Expr | undefined, dica?: { inf: number; exato: boolean }): Valor {
  const t = tipoDaChamada(x, e);
  const itens: Valor[] = [];
  for (let v = prox(); v !== undefined; v = prox()) { x.passo(); itens.push(v); }
  if (!t || t.k !== 'adt') return { k: 'V', itens };
  if (t.nome === 'Vec') {
    const v: Valor = { k: 'V', itens };
    blocoDoColetado(x, v, itens.length, x.tamanho(t.args[0]), dica);
    return v;
  }
  switch (t.nome) {
    case 'String': return S(itens.map(i => texto(i)).join(''));
    case 'HashMap': case 'BTreeMap': {
      const m: Extract<Valor, { k: 'M' }> = { k: 'M', ordenado: t.nome === 'BTreeMap', chaves: [], valores: [] };
      for (const i of itens) { const u = abrir(i) as Extract<Valor, { k: 'U' }>; inserir(m, u.itens[0], u.itens[1]); }
      return m;
    }
    case 'HashSet': {
      const m: Extract<Valor, { k: 'M' }> = { k: 'M', ordenado: false, conjunto: true, chaves: [], valores: [] };
      for (const i of itens) if (!m.chaves.some(k => igual(k, i))) { m.chaves.push(i); m.valores.push(UNIDADE); }
      return m;
    }
    case 'Result': {
      const ok: Valor[] = [];
      for (const i of itens) { const r = enumv(i); if (r.v === 'Err') return r; ok.push(r.campos[0]); }
      return Ok({ k: 'V', itens: ok });
    }
    case 'Option': {
      const ok: Valor[] = [];
      for (const i of itens) { const r = enumv(i); if (r.v === 'None') return None; ok.push(r.campos[0]); }
      return Some({ k: 'V', itens: ok });
    }
    default: return { k: 'V', itens };
  }
}

function inserir(m: Extract<Valor, { k: 'M' }>, k: Valor, v: Valor): Valor | undefined {
  const i = m.chaves.findIndex(c => igual(c, k));
  if (i >= 0) { const velho = m.valores[i]; m.valores[i] = v; return velho; }
  if (m.ordenado) {
    let j = 0;
    while (j < m.chaves.length && comparar(m.chaves[j], k) < 0) j++;
    m.chaves.splice(j, 0, k); m.valores.splice(j, 0, v);
  } else { m.chaves.push(k); m.valores.push(v); }
  return undefined;
}

function somar(x: ExecutorRust, prox: () => Valor | undefined, e: Expr | undefined, produto: boolean): Valor {
  const t = tipoDaChamada(x, e);
  const flutua = t && ehDecimal(t);
  let acc: bigint | number = flutua ? (produto ? 1 : 0) : (produto ? 1n : 0n);
  const n = t && ehInteiro(t) ? (t as { n: string }).n : undefined;
  for (let v = prox(); v !== undefined; v = prox()) {
    x.passo();
    const a = abrirTudo(v);
    if (typeof acc === 'number') acc = produto ? acc * (a as number) : acc + (a as number);
    else {
      acc = produto ? acc * (a as bigint) : acc + (a as bigint);
      if (n) { const [min, max] = limites(n); if (acc < min || acc > max) x.panico('/rustc/2d8144b7880597b6e6d3dfd63a9a9efae3f533d3/library/core/src/iter/traits/accum.rs:149:1', `attempt to ${produto ? 'multiply' : 'add'} with overflow`); }
    }
  }
  return acc;
}

function padrao(x: ExecutorRust, t: Tipo | undefined): Valor {
  if (!t) return UNIDADE;
  t = x.p.u.resolver(t);
  if (t.k === 'prim') {
    if (t.n === 'bool') return false;
    if (t.n === 'char') return new Letra('\0');
    if (ehDecimal(t)) return 0;
    return 0n;
  }
  if (t.k === 'tupla') return t.itens.length ? { k: 'U', itens: t.itens.map(i => padrao(x, i)) } : UNIDADE;
  if (t.k === 'adt') {
    switch (t.nome) {
      case 'String': return S('');
      case 'Vec': return { k: 'V', itens: [] };
      case 'Option': return None;
      case 'HashMap': return { k: 'M', ordenado: false, chaves: [], valores: [] };
      case 'BTreeMap': return { k: 'M', ordenado: true, chaves: [], valores: [] };
      case 'HashSet': return { k: 'M', ordenado: false, conjunto: true, chaves: [], valores: [] };
    }
    const a = x.p.adts.get(t.nome);
    const im = x.p.impls.find(i => i.traco === 'Default' && !i.std && x.adtDe(i.alvo) === t.nome);
    if (im) return x.chamarFn(im.metodos.get('default')!, []);
    if (a?.campos) {
      const m = new Map(a.genericos.map((g, i) => [g, (t as { args: Tipo[] }).args[i]]));
      void m;
      return { k: 'T', adt: a.nome, campos: a.campos.map(c => padrao(x, c.tipo)), nomes: a.campos.map(c => c.nome) };
    }
  }
  return UNIDADE;
}

function ordenar(x: ExecutorRust, lista: Valor[], ini: number, fim: number, cmp: (a: Valor, b: Valor) => number) {
  const parte = lista.slice(ini, fim);
  const ord = parte.map((v, i) => ({ v, i })).sort((a, b) => cmp(a.v, b.v) || a.i - b.i).map(y => y.v);
  for (let i = 0; i < ord.length; i++) lista[ini + i] = ord[i];
  x.passo();
}

function ordemDe(v: Valor): number {
  const o = enumv(v);
  return o.v === 'Less' ? -1 : o.v === 'Greater' ? 1 : 0;
}
const ORDEM = (c: number): Valor => ({ k: 'E', adt: 'Ordering', v: c < 0 ? 'Less' : c > 0 ? 'Greater' : 'Equal', campos: [] });

const desfazerLinha = (l: string) => l.replace(/\r?\n$/, '');

export const NATIVOS_RUST: Record<string, N> = {
  // ---------- String ----------
  'String::new': () => S(''),
  'String::from': (_x, rec) => S(texto(rec)),
  'String::with_capacity': (x, rec) => { const v = S(''); x.heap.registrar(v as object, 'texto', Number(abrirTudo(rec) as bigint), 1); return v; },
  'String::leak': (x, rec) => { x.heap.vazar(rec); return texto(rec); },
  'String::push_str': (_x, rec, [s]) => { (abrirTudo(rec) as { s: string }).s += texto(s); return UNIDADE; },
  'String::push': (_x, rec, [c]) => { (abrirTudo(rec) as { s: string }).s += (abrirTudo(c) as Letra).c; return UNIDADE; },
  'String::pop': (_x, rec) => { const o = abrirTudo(rec) as { s: string }; const cs = Array.from(o.s); const c = cs.pop(); o.s = cs.join(''); return c === undefined ? None : Some(new Letra(c)); },
  'String::as_str': (_x, rec) => texto(rec),
  'String::clear': (_x, rec) => { (abrirTudo(rec) as { s: string }).s = ''; return UNIDADE; },
  'String::insert': (_x, rec, [i, c]) => { const o = abrirTudo(rec) as { s: string }; const b = new TextEncoder().encode(o.s); const n = Number(abrirTudo(i) as bigint); o.s = new TextDecoder().decode(b.slice(0, n)) + (abrirTudo(c) as Letra).c + new TextDecoder().decode(b.slice(n)); return UNIDADE; },
  'String::insert_str': (_x, rec, [i, s]) => { const o = abrirTudo(rec) as { s: string }; const b = new TextEncoder().encode(o.s); const n = Number(abrirTudo(i) as bigint); o.s = new TextDecoder().decode(b.slice(0, n)) + texto(s) + new TextDecoder().decode(b.slice(n)); return UNIDADE; },
  'String::remove': (_x, rec, [i]) => { const o = abrirTudo(rec) as { s: string }; const b = new TextEncoder().encode(o.s); const n = Number(abrirTudo(i) as bigint); const resto = new TextDecoder().decode(b.slice(n)); const c = Array.from(resto)[0]; o.s = new TextDecoder().decode(b.slice(0, n)) + resto.slice(c.length); return new Letra(c); },
  'String::truncate': (_x, rec, [n]) => { const o = abrirTudo(rec) as { s: string }; const b = new TextEncoder().encode(o.s); o.s = new TextDecoder().decode(b.slice(0, Number(abrirTudo(n) as bigint))); return UNIDADE; },
  'String::capacity': (_x, rec) => BigInt(bytes(texto(rec))),

  // ---------- str ----------
  'str::len': (_x, rec) => BigInt(bytes(texto(rec))),
  'str::is_empty': (_x, rec) => texto(rec) === '',
  'str::trim': (_x, rec) => texto(rec).trim(),
  'str::trim_start': (_x, rec) => texto(rec).trimStart(),
  'str::trim_end': (_x, rec) => texto(rec).trimEnd(),
  'str::to_uppercase': (_x, rec) => S(texto(rec).toUpperCase()),
  'str::to_lowercase': (_x, rec) => S(texto(rec).toLowerCase()),
  'str::to_owned': (_x, rec) => S(texto(rec)),
  'str::contains': (_x, rec, [p]) => texto(rec).includes(padraoDeTexto(p)),
  'str::starts_with': (_x, rec, [p]) => texto(rec).startsWith(padraoDeTexto(p)),
  'str::ends_with': (_x, rec, [p]) => texto(rec).endsWith(padraoDeTexto(p)),
  'str::find': (_x, rec, [p]) => { const s = texto(rec); const i = s.indexOf(padraoDeTexto(p)); return i < 0 ? None : Some(BigInt(bytes(s.slice(0, i)))); },
  // o replace começa com o tamanho do texto de partida e cresce se a troca alongar
  'str::replace': (x, rec, [a, b]) => { const v = S(texto(rec).split(padraoDeTexto(a)).join(texto(b))); x.heap.registrar(v as object, 'texto', bytes(texto(rec)), 1); x.heap.crescerAte(v as object, bytes(texto(v))); return v; },
  'str::split': (_x, rec, [p]) => deLista(texto(rec).split(padraoDeTexto(p))),
  'str::split_whitespace': (_x, rec) => deLista(texto(rec).split(/\s+/).filter(Boolean)),
  'str::lines': (_x, rec) => { const s = texto(rec); const ls = s.split('\n'); if (ls[ls.length - 1] === '') ls.pop(); return deLista(ls.map(l => l.replace(/\r$/, ''))); },
  'str::chars': (_x, rec) => deLista(Array.from(texto(rec)).map(c => new Letra(c))),
  'str::bytes': (_x, rec) => deLista(Array.from(new TextEncoder().encode(texto(rec))).map(b => BigInt(b))),
  'str::repeat': (_x, rec, [n]) => S(texto(rec).repeat(Number(abrirTudo(n) as bigint))),
  'str::parse': (x, rec, _a, e) => analisar(x, texto(rec), e),
  'str::eq_ignore_ascii_case': (_x, rec, [o]) => texto(rec).toLowerCase() === texto(o).toLowerCase(),
  'str::split_once': (_x, rec, [p]) => { const s = texto(rec); const q = padraoDeTexto(p); const i = s.indexOf(q); return i < 0 ? None : Some({ k: 'U', itens: [s.slice(0, i), s.slice(i + q.length)] }); },
  'str::split_at': (x, rec, [n]) => {
    const s = texto(rec);
    const meio = Number(abrirTudo(n) as bigint);
    // o índice é de bytes do UTF-8, e cortar no meio de uma letra é pânico dentro do std
    const total = [...s].reduce((t, c) => t + bytes(c), 0);
    if (meio > total) x.panico('/rustc/2d8144b7880597b6e6d3dfd63a9a9efae3f533d3/library/core/src/str/mod.rs:846:21', `end byte index ${meio} is out of bounds for string of length ${total}`);
    let b = 0;
    for (const c of s) {
      const fim = b + bytes(c);
      if (meio > b && meio < fim) x.panico('/rustc/2d8144b7880597b6e6d3dfd63a9a9efae3f533d3/library/core/src/str/mod.rs:846:21', `end byte index ${meio} is not a char boundary; it is inside '${c}' (bytes ${b}..${fim} of string)`);
      if (b >= meio) break;
      b = fim;
    }
    const u8 = new TextEncoder().encode(s);
    const dec = new TextDecoder();
    return { k: 'U', itens: [dec.decode(u8.slice(0, meio)), dec.decode(u8.slice(meio))] };
  },
  'str::char_indices': (_x, rec) => { const s = texto(rec); const out: Valor[] = []; let b = 0; for (const c of s) { out.push({ k: 'U', itens: [BigInt(b), new Letra(c)] }); b += bytes(c); } return deLista(out); },

  // ---------- Vec e fatias ----------
  'Vec::new': () => ({ k: 'V', itens: [] }),
  'Vec::with_capacity': (x, rec, _a, e) => { const v: Valor = { k: 'V', itens: [] }; x.heap.registrar(v as object, 'vetor', Number(abrirTudo(rec) as bigint), itemDe(x, e)); return v; },
  'Vec::push': (_x, rec, [v]) => { sobre(rec).itens.push(v); return UNIDADE; },
  'Vec::pop': (_x, rec) => opcao(sobre(rec).itens.pop()),
  'Vec::insert': (x, rec, [i, v], e) => { const l = sobre(rec).itens; const n = Number(abrirTudo(i) as bigint); if (n > l.length) x.panico(onde(x, e), `insertion index (is ${n}) should be <= len (is ${l.length})`); l.splice(n, 0, v); return UNIDADE; },
  'Vec::remove': (x, rec, [i], e) => { const l = sobre(rec).itens; const n = Number(abrirTudo(i) as bigint); if (n >= l.length) x.panico(onde(x, e), `removal index (is ${n}) should be < len (is ${l.length})`); return l.splice(n, 1)[0]; },
  'Vec::clear': (x, rec) => { const l = sobre(rec).itens; const velhos = l.splice(0); for (const v of velhos) x.soltar(v); return UNIDADE; },
  'Vec::truncate': (_x, rec, [n]) => { sobre(rec).itens.splice(Number(abrirTudo(n) as bigint)); return UNIDADE; },
  'Vec::extend': (x, rec, [o]) => { const l = sobre(rec).itens; const p = proxDe(x, o); for (let v = p(); v !== undefined; v = p()) l.push(v); return UNIDADE; },
  'Vec::retain': (x, rec, [f]) => { const v = sobre(rec); v.itens = v.itens.filter((_, i) => chamarF(x, f, ref(v.itens, i)) as boolean); return UNIDADE; },
  'Vec::dedup': (_x, rec) => { const v = sobre(rec); v.itens = v.itens.filter((a, i) => i === 0 || !igual(a, v.itens[i - 1])); return UNIDADE; },
  'Vec::capacity': (_x, rec) => BigInt(sobre(rec).itens.length),
  'Vec::into_iter': (_x, rec) => deLista([...sobre(rec).itens]),
  'Vec::drain': (_x, rec) => { const l = sobre(rec).itens; return deLista(l.splice(0)); },
  'Vec::append': (_x, rec, [o]) => { sobre(rec).itens.push(...sobre(o).itens.splice(0)); return UNIDADE; },
  'Vec::clone': (_x, rec) => clonar(abrirTudo(rec)),
  'Vec::as_slice': (_x, rec) => { const v = sobre(rec); return { k: 'Fat', base: v.itens, ini: 0, fim: v.itens.length }; },
  'Vec::as_mut_slice': (_x, rec) => { const v = sobre(rec); return { k: 'Fat', base: v.itens, ini: 0, fim: v.itens.length }; },

  'slice::len': (_x, rec) => { const { ini, fim } = itensDe(rec); return BigInt(fim - ini); },
  'array::len': (_x, rec) => { const { ini, fim } = itensDe(rec); return BigInt(fim - ini); },
  'slice::is_empty': (_x, rec) => { const { ini, fim } = itensDe(rec); return fim === ini; },
  'slice::iter': (_x, rec) => { const { lista, ini, fim } = itensDe(rec); let i = ini; return iter(() => (i < fim ? ref(lista, i++) : undefined)); },
  'slice::iter_mut': (_x, rec) => { const { lista, ini, fim } = itensDe(rec); let i = ini; return iter(() => (i < fim ? ref(lista, i++, true) : undefined)); },
  'slice::get': (_x, rec, [i]) => { const { lista, ini, fim } = itensDe(rec); const n = Number(abrirTudo(i) as bigint); return n >= 0 && n < fim - ini ? Some(ref(lista, ini + n)) : None; },
  'slice::get_mut': (_x, rec, [i]) => { const { lista, ini, fim } = itensDe(rec); const n = Number(abrirTudo(i) as bigint); return n >= 0 && n < fim - ini ? Some(ref(lista, ini + n, true)) : None; },
  'slice::first': (_x, rec) => { const { lista, ini, fim } = itensDe(rec); return fim > ini ? Some(ref(lista, ini)) : None; },
  'slice::last': (_x, rec) => { const { lista, ini, fim } = itensDe(rec); return fim > ini ? Some(ref(lista, fim - 1)) : None; },
  'slice::first_mut': (_x, rec) => { const { lista, ini, fim } = itensDe(rec); return fim > ini ? Some(ref(lista, ini, true)) : None; },
  'slice::last_mut': (_x, rec) => { const { lista, ini, fim } = itensDe(rec); return fim > ini ? Some(ref(lista, fim - 1, true)) : None; },
  'slice::contains': (_x, rec, [v]) => { const { lista, ini, fim } = itensDe(rec); return lista.slice(ini, fim).some(a => igual(a, v)); },
  'slice::sort': (x, rec, _a, e) => { const { lista, ini, fim } = itensDe(rec); rascunhoDaOrdenacao(x, fim - ini, e); ordenar(x, lista, ini, fim, (a, b) => comparar(a, b, x.ordemDaVariante)); return UNIDADE; },
  'slice::sort_unstable': (x, rec) => { const { lista, ini, fim } = itensDe(rec); ordenar(x, lista, ini, fim, (a, b) => comparar(a, b, x.ordemDaVariante)); return UNIDADE; },
  'slice::sort_by_key': (x, rec, [f], e) => { const { lista, ini, fim } = itensDe(rec); rascunhoDaOrdenacao(x, fim - ini, e); ordenar(x, lista, ini, fim, (a, b) => comparar(chamarF(x, f, { k: 'R', lugar: lugarDe({ v: a } as unknown as Record<string, Valor>, 'v'), mut: false }), chamarF(x, f, { k: 'R', lugar: lugarDe({ v: b } as unknown as Record<string, Valor>, 'v'), mut: false }), x.ordemDaVariante)); return UNIDADE; },
  'slice::sort_by': (x, rec, [f], e) => { const { lista, ini, fim } = itensDe(rec); rascunhoDaOrdenacao(x, fim - ini, e); ordenar(x, lista, ini, fim, (a, b) => ordemDe(chamarF(x, f, { k: 'R', lugar: lugarDe({ v: a } as unknown as Record<string, Valor>, 'v'), mut: false }, { k: 'R', lugar: lugarDe({ v: b } as unknown as Record<string, Valor>, 'v'), mut: false }))); return UNIDADE; },
  'slice::reverse': (_x, rec) => { const { lista, ini, fim } = itensDe(rec); const p = lista.slice(ini, fim).reverse(); for (let i = 0; i < p.length; i++) lista[ini + i] = p[i]; return UNIDADE; },
  'slice::swap': (x, rec, [a, b], e) => { const { lista, ini, fim } = itensDe(rec); const i = Number(abrirTudo(a) as bigint), j = Number(abrirTudo(b) as bigint); for (const k of [i, j]) if (k >= fim - ini) x.panico(onde(x, e), `index out of bounds: the len is ${fim - ini} but the index is ${k}`); [lista[ini + i], lista[ini + j]] = [lista[ini + j], lista[ini + i]]; return UNIDADE; },
  'slice::to_vec': (_x, rec) => { const { lista, ini, fim } = itensDe(rec); return { k: 'V', itens: lista.slice(ini, fim).map(clonar) }; },
  'slice::join': (_x, rec, [sep]) => { const { lista, ini, fim } = itensDe(rec); return S(lista.slice(ini, fim).map(v => texto(v)).join(texto(sep))); },
  'slice::concat': (_x, rec) => { const { lista, ini, fim } = itensDe(rec); return S(lista.slice(ini, fim).map(v => texto(v)).join('')); },
  'slice::binary_search': (x, rec, [v]) => { const { lista, ini, fim } = itensDe(rec); let a = ini, b = fim; while (a < b) { const m = (a + b) >> 1; const c = comparar(lista[m], v, x.ordemDaVariante); if (c === 0) return Ok(BigInt(m - ini)); if (c < 0) a = m + 1; else b = m; } return Err(BigInt(a - ini)); },
  'slice::windows': (_x, rec, [n]) => { const { lista, ini, fim } = itensDe(rec); const k = Number(abrirTudo(n) as bigint); const out: Valor[] = []; for (let i = ini; i + k <= fim; i++) out.push({ k: 'Fat', base: lista, ini: i, fim: i + k }); return deLista(out); },
  'slice::chunks': (_x, rec, [n]) => { const { lista, ini, fim } = itensDe(rec); const k = Number(abrirTudo(n) as bigint); const out: Valor[] = []; for (let i = ini; i < fim; i += k) out.push({ k: 'Fat', base: lista, ini: i, fim: Math.min(i + k, fim) }); return deLista(out); },

  // ---------- Option ----------
  'Option::is_some': (_x, rec) => enumv(rec).v === 'Some',
  'Option::is_none': (_x, rec) => enumv(rec).v === 'None',
  'Option::unwrap': (x, rec, _a, e) => desembrulhar(x, rec, e),
  'Option::expect': (x, rec, [m], e) => desembrulhar(x, rec, e, texto(m)),
  'Option::unwrap_or': (_x, rec, [d]) => { const o = enumv(rec); return o.v === 'Some' ? o.campos[0] : d; },
  'Option::unwrap_or_else': (x, rec, [f]) => { const o = enumv(rec); return o.v === 'Some' ? o.campos[0] : chamarF(x, f); },
  'Option::unwrap_or_default': (x, rec, _a, e) => { const o = enumv(rec); return o.v === 'Some' ? o.campos[0] : padrao(x, tipoDaChamada(x, e)); },
  'Option::map': (x, rec, [f]) => { const o = enumv(rec); return o.v === 'Some' ? Some(chamarF(x, f, o.campos[0])) : None; },
  'Option::and_then': (x, rec, [f]) => { const o = enumv(rec); return o.v === 'Some' ? chamarF(x, f, o.campos[0]) : None; },
  'Option::filter': (x, rec, [f]) => { const o = enumv(rec); return o.v === 'Some' && (chamarF(x, f, ref(o.campos, 0)) as boolean) ? o : None; },
  'Option::ok_or': (_x, rec, [er]) => { const o = enumv(rec); return o.v === 'Some' ? Ok(o.campos[0]) : Err(er); },
  'Option::ok_or_else': (x, rec, [f]) => { const o = enumv(rec); return o.v === 'Some' ? Ok(o.campos[0]) : Err(chamarF(x, f)); },
  'Option::as_ref': (_x, rec) => { const o = enumv(rec); return o.v === 'Some' ? Some(ref(o.campos, 0)) : None; },
  'Option::as_mut': (_x, rec) => { const o = enumv(rec); return o.v === 'Some' ? Some(ref(o.campos, 0, true)) : None; },
  'Option::take': (_x, rec) => { const o = enumv(rec); const velho: Valor = { ...o, campos: [...o.campos] }; o.v = 'None'; o.campos = []; return velho; },
  'Option::replace': (_x, rec, [v]) => { const o = enumv(rec); const velho: Valor = { ...o, campos: [...o.campos] }; o.v = 'Some'; o.campos = [v]; return velho; },
  'Option::or': (_x, rec, [b]) => (enumv(rec).v === 'Some' ? rec : b),
  'Option::is_some_and': (x, rec, [f]) => { const o = enumv(rec); return o.v === 'Some' && (chamarF(x, f, o.campos[0]) as boolean); },
  'Option::get_or_insert': (_x, rec, [v]) => { const o = enumv(rec); if (o.v === 'None') { o.v = 'Some'; o.campos = [v]; } return ref(o.campos, 0, true); },
  'Option::iter': (_x, rec) => { const o = enumv(rec); return deLista(o.v === 'Some' ? [ref(o.campos, 0)] : []); },
  'Option::clone': (_x, rec) => clonar(abrirTudo(rec)),
  'Option::as_deref': (_x, rec) => {
    const o = enumv(rec);
    if (o.v !== 'Some') return None;
    const v = abrirTudo(o.campos[0]);
    if (ehObj(v) && v.k === 'S') return Some(v.s);
    // Option<Box<T>> vira Option<&T>: a referência é ao que está dentro da Box, e não à Box.
    // O abrirTudo atravessa a Box também, então ela se procura andando só pelas referências.
    let w = o.campos[0];
    while (ehObj(w) && w.k === 'R') w = w.lugar.ler();
    if (ehObj(w) && w.k === 'B') return Some({ k: 'R', lugar: lugarDe(w as unknown as { [k: string]: unknown }, 'v'), mut: false });
    return Some(ref(o.campos, 0));
  },
  'Option::cloned': (_x, rec) => { const o = enumv(rec); return o.v === 'Some' ? Some(clonar(abrir(o.campos[0]))) : None; },
  'Option::copied': (_x, rec) => { const o = enumv(rec); return o.v === 'Some' ? Some(clonar(abrir(o.campos[0]))) : None; },
  'Ordering::then': (_x, rec, [o]) => (enumv(rec).v === 'Equal' ? o : rec),
  'Ordering::then_with': (x, rec, [f]) => (enumv(rec).v === 'Equal' ? chamarF(x, f) : rec),
  'Ordering::reverse': (_x, rec) => ORDEM(-ordemDe(rec)),
  'Ordering::is_lt': (_x, rec) => enumv(rec).v === 'Less',
  'Ordering::is_gt': (_x, rec) => enumv(rec).v === 'Greater',
  'Ordering::is_eq': (_x, rec) => enumv(rec).v === 'Equal',
  'Iter::partition': (x, rec, [f], e) => {
    const t = tipoDaChamada(x, e);
    const p = proxDe(x, rec);
    const a: Valor[] = [], b: Valor[] = [];
    for (let v = p(); v !== undefined; v = p()) (chamarF(x, f, { k: 'R', lugar: lugarDe({ v } as unknown as Record<string, Valor>, 'v'), mut: false }) as boolean ? a : b).push(v);
    void t;
    return { k: 'U', itens: [{ k: 'V', itens: a }, { k: 'V', itens: b }] };
  },
  'str::trim_matches': (_x, rec, [p]) => { const s = texto(rec), q = padraoDeTexto(p); let i = 0, j = s.length; while (q && s.startsWith(q, i)) i += q.length; while (q && j - q.length >= i && s.slice(j - q.length, j) === q) j -= q.length; return s.slice(i, j); },
  'str::strip_prefix': (_x, rec, [p]) => { const s = texto(rec), q = padraoDeTexto(p); return s.startsWith(q) ? Some(s.slice(q.length)) : None; },
  'str::strip_suffix': (_x, rec, [p]) => { const s = texto(rec), q = padraoDeTexto(p); return s.endsWith(q) ? Some(s.slice(0, s.length - q.length)) : None; },
  'str::splitn': (_x, rec, [n, p]) => { const s = texto(rec), q = padraoDeTexto(p); const k = Number(abrirTudo(n) as bigint); const partes = s.split(q); return deLista(k > 0 && partes.length > k ? [...partes.slice(0, k - 1), partes.slice(k - 1).join(q)] : partes); },

  // ---------- Result ----------
  'Result::is_ok': (_x, rec) => enumv(rec).v === 'Ok',
  'Result::is_err': (_x, rec) => enumv(rec).v === 'Err',
  'Result::unwrap': (x, rec, _a, e) => desembrulhar(x, rec, e),
  'Result::expect': (x, rec, [m], e) => desembrulhar(x, rec, e, texto(m)),
  'Result::unwrap_err': (x, rec, _a, e) => { const o = enumv(rec); if (o.v === 'Err') return o.campos[0]; return x.panico(onde(x, e), `called \`Result::unwrap_err()\` on an \`Ok\` value: ${debug(o.campos[0], false, x.escritor)}`); },
  'Result::expect_err': (x, rec, [m], e) => { const o = enumv(rec); if (o.v === 'Err') return o.campos[0]; return x.panico(onde(x, e), `${texto(m)}: ${debug(o.campos[0], false, x.escritor)}`); },
  'Result::unwrap_or': (_x, rec, [d]) => { const o = enumv(rec); return o.v === 'Ok' ? o.campos[0] : d; },
  'Result::unwrap_or_else': (x, rec, [f]) => { const o = enumv(rec); return o.v === 'Ok' ? o.campos[0] : chamarF(x, f, o.campos[0]); },
  'Result::unwrap_or_default': (x, rec, _a, e) => { const o = enumv(rec); return o.v === 'Ok' ? o.campos[0] : padrao(x, tipoDaChamada(x, e)); },
  'Result::map': (x, rec, [f]) => { const o = enumv(rec); return o.v === 'Ok' ? Ok(chamarF(x, f, o.campos[0])) : o; },
  'Result::map_err': (x, rec, [f]) => { const o = enumv(rec); return o.v === 'Err' ? Err(chamarF(x, f, o.campos[0])) : o; },
  'Result::and_then': (x, rec, [f]) => { const o = enumv(rec); return o.v === 'Ok' ? chamarF(x, f, o.campos[0]) : o; },
  'Result::ok': (_x, rec) => { const o = enumv(rec); return o.v === 'Ok' ? Some(o.campos[0]) : None; },
  'Result::err': (_x, rec) => { const o = enumv(rec); return o.v === 'Err' ? Some(o.campos[0]) : None; },
  'Result::as_ref': (_x, rec) => { const o = enumv(rec); return { ...o, campos: [ref(o.campos, 0)] }; },
  'Result::clone': (_x, rec) => clonar(abrirTudo(rec)),

  'Conv::into': (x, rec, _a, e) => {
    const t = tipoDaChamada(x, e);
    const v = abrirTudo(rec);
    if (t && t.k === 'adt' && t.nome === 'String') return S(texto(v));
    if (t && t.k === 'adt' && t.nome === 'Box') return { k: 'B', v: S(texto(v)) };
    if (t && ehDecimal(t)) return typeof v === 'bigint' ? Number(v) : v;
    if (t && t.k === 'prim' && t.n === 'char') return new Letra(String.fromCodePoint(Number(v as bigint)));
    if (t && ehInteiro(t) && v instanceof Letra) return BigInt(v.c.codePointAt(0)!);
    return v;
  },
  'Box::new': (_x, rec) => ({ k: 'B', v: rec }),
  'Box::leak': (x, rec) => { x.heap.vazar(rec); const b = abrir(rec) as Extract<Valor, { k: 'B' }>; return { k: 'R', lugar: lugarDe(b as unknown as Record<string, Valor>, 'v'), mut: true }; },
  'forget': (x, rec) => { x.heap.vazar(rec); return UNIDADE; },

  // ---------- iteradores ----------
  'Iter::next': (_x, rec) => opcao((abrirTudo(rec) as Extract<Valor, { k: 'I' }>).prox()),
  'Iter::map': (x, rec, [f]) => { const p = proxDe(x, rec); return iter(() => { const v = p(); return v === undefined ? undefined : chamarF(x, f, v); }); },
  'Iter::filter': (x, rec, [f]) => { const p = proxDe(x, rec); return iter(() => { for (let v = p(); v !== undefined; v = p()) { x.passo(); if (chamarF(x, f, { k: 'R', lugar: lugarDe({ v } as unknown as Record<string, Valor>, 'v'), mut: false }) as boolean) return v; } return undefined; }); },
  'Iter::filter_map': (x, rec, [f]) => { const p = proxDe(x, rec); return iter(() => { for (let v = p(); v !== undefined; v = p()) { const r = enumv(chamarF(x, f, v)); if (r.v === 'Some') return r.campos[0]; } return undefined; }); },
  'Iter::enumerate': (x, rec) => { const p = proxDe(x, rec); let i = 0n; return iter(() => { const v = p(); return v === undefined ? undefined : { k: 'U', itens: [i++, v] }; }); },
  'Iter::count': (x, rec) => { const p = proxDe(x, rec); let n = 0n; while (p() !== undefined) { x.passo(); n++; } return n; },
  'Iter::rev': (x, rec) => { const p = proxDe(x, rec); const l: Valor[] = []; for (let v = p(); v !== undefined; v = p()) l.push(v); return deLista(l.reverse()); },
  'Iter::max': (x, rec) => { const p = proxDe(x, rec); let m: Valor | undefined; for (let v = p(); v !== undefined; v = p()) if (m === undefined || comparar(v, m, x.ordemDaVariante) >= 0) m = v; return opcao(m); },
  'Iter::min': (x, rec) => { const p = proxDe(x, rec); let m: Valor | undefined; for (let v = p(); v !== undefined; v = p()) if (m === undefined || comparar(v, m, x.ordemDaVariante) < 0) m = v; return opcao(m); },
  'Iter::max_by_key': (x, rec, [f]) => { const p = proxDe(x, rec); let m: Valor | undefined; let mk: Valor | undefined; for (let v = p(); v !== undefined; v = p()) { const k = chamarF(x, f, { k: 'R', lugar: lugarDe({ v } as unknown as Record<string, Valor>, 'v'), mut: false }); if (mk === undefined || comparar(k, mk, x.ordemDaVariante) >= 0) { m = v; mk = k; } } return opcao(m); },
  'Iter::min_by_key': (x, rec, [f]) => { const p = proxDe(x, rec); let m: Valor | undefined; let mk: Valor | undefined; for (let v = p(); v !== undefined; v = p()) { const k = chamarF(x, f, { k: 'R', lugar: lugarDe({ v } as unknown as Record<string, Valor>, 'v'), mut: false }); if (mk === undefined || comparar(k, mk, x.ordemDaVariante) < 0) { m = v; mk = k; } } return opcao(m); },
  'Iter::last': (x, rec) => { const p = proxDe(x, rec); let m: Valor | undefined; for (let v = p(); v !== undefined; v = p()) m = v; return opcao(m); },
  'Iter::nth': (x, rec, [n]) => { const p = proxDe(x, rec); let k = Number(abrirTudo(n) as bigint); for (let v = p(); v !== undefined; v = p()) { if (k-- === 0) return Some(v); } return None; },
  'Iter::take': (x, rec, [n]) => { const p = proxDe(x, rec); let k = Number(abrirTudo(n) as bigint); return iter(() => (k-- > 0 ? p() : undefined)); },
  'Iter::skip': (x, rec, [n]) => { const p = proxDe(x, rec); let k = Number(abrirTudo(n) as bigint); return iter(() => { while (k > 0) { k--; if (p() === undefined) return undefined; } return p(); }); },
  'Iter::step_by': (x, rec, [n]) => { const p = proxDe(x, rec); const k = Number(abrirTudo(n) as bigint); let primeiro = true; return iter(() => { if (primeiro) { primeiro = false; return p(); } for (let i = 0; i < k - 1; i++) if (p() === undefined) return undefined; return p(); }); },
  'Iter::chain': (x, rec, [o]) => { const p = proxDe(x, rec), q = proxDe(x, o); let primeiro = true; return iter(() => { if (primeiro) { const v = p(); if (v !== undefined) return v; primeiro = false; } return q(); }); },
  'Iter::zip': (x, rec, [o]) => { const p = proxDe(x, rec), q = proxDe(x, o); return iter(() => { const a = p(); if (a === undefined) return undefined; const b = q(); if (b === undefined) return undefined; return { k: 'U', itens: [a, b] }; }); },
  'Iter::any': (x, rec, [f]) => { const p = proxDe(x, rec); for (let v = p(); v !== undefined; v = p()) if (chamarF(x, f, v) as boolean) return true; return false; },
  'Iter::all': (x, rec, [f]) => { const p = proxDe(x, rec); for (let v = p(); v !== undefined; v = p()) if (!(chamarF(x, f, v) as boolean)) return false; return true; },
  'Iter::find': (x, rec, [f]) => { const p = proxDe(x, rec); for (let v = p(); v !== undefined; v = p()) if (chamarF(x, f, { k: 'R', lugar: lugarDe({ v } as unknown as Record<string, Valor>, 'v'), mut: false }) as boolean) return Some(v); return None; },
  'Iter::position': (x, rec, [f]) => { const p = proxDe(x, rec); let i = 0n; for (let v = p(); v !== undefined; v = p()) { if (chamarF(x, f, v) as boolean) return Some(i); i++; } return None; },
  'Iter::fold': (x, rec, [ini, f]) => { const p = proxDe(x, rec); let acc = ini; for (let v = p(); v !== undefined; v = p()) acc = chamarF(x, f, acc, v); return acc; },
  'Iter::for_each': (x, rec, [f]) => { const p = proxDe(x, rec); for (let v = p(); v !== undefined; v = p()) chamarF(x, f, v); return UNIDADE; },
  'Iter::peekable': (_x, rec) => rec,
  'Iter::sum': (x, rec, _a, e) => somar(x, proxDe(x, rec), e, false),
  'Iter::product': (x, rec, _a, e) => somar(x, proxDe(x, rec), e, true),
  'Iter::collect': (x, rec, _a, e) => coletar(x, proxDe(x, rec), e, dicaDe(rec)),
  'Iter::cloned': (x, rec) => { const p = proxDe(x, rec); return iter(() => { const v = p(); return v === undefined ? undefined : clonar(abrir(v)); }); },
  'Iter::copied': (x, rec) => { const p = proxDe(x, rec); return iter(() => { const v = p(); return v === undefined ? undefined : clonar(abrir(v)); }); },

  // ---------- mapas ----------
  'HashMap::new': () => ({ k: 'M', ordenado: false, chaves: [], valores: [] }),
  'BTreeMap::new': () => ({ k: 'M', ordenado: true, chaves: [], valores: [] }),
  'HashSet::new': () => ({ k: 'M', ordenado: false, conjunto: true, chaves: [], valores: [] }),
  '*::insert': (_x, rec, [k, v]) => {
    const m = mapa(rec);
    if (m.conjunto) { if (m.chaves.some(c => igual(c, k))) return false; m.chaves.push(k); m.valores.push(UNIDADE); return true; }
    return opcao(inserir(m, k, v));
  },
  '*::get': (_x, rec, [k]) => { const m = mapa(rec); const i = m.chaves.findIndex(c => igual(c, k)); return i < 0 ? None : Some(ref(m.valores, i)); },
  '*::get_mut': (_x, rec, [k]) => { const m = mapa(rec); const i = m.chaves.findIndex(c => igual(c, k)); return i < 0 ? None : Some(ref(m.valores, i, true)); },
  '*::contains_key': (_x, rec, [k]) => mapa(rec).chaves.some(c => igual(c, k)),
  'HashSet::contains': (_x, rec, [k]) => mapa(rec).chaves.some(c => igual(c, k)),
  '*::remove': (_x, rec, [k]) => {
    const m = mapa(rec);
    const i = m.chaves.findIndex(c => igual(c, k));
    if (m.conjunto) { if (i < 0) return false; m.chaves.splice(i, 1); m.valores.splice(i, 1); return true; }
    if (i < 0) return None;
    m.chaves.splice(i, 1);
    return Some(m.valores.splice(i, 1)[0]);
  },
  '*::len': (_x, rec) => BigInt(mapa(rec).chaves.length),
  '*::is_empty': (_x, rec) => mapa(rec).chaves.length === 0,
  '*::entry': (_x, rec, [k]) => ({ k: 'Entrada', mapa: mapa(rec), chave: k } as Valor),
  '*::keys': (_x, rec) => { const m = mapa(rec); let i = 0; return iter(() => (i < m.chaves.length ? ref(m.chaves, i++) : undefined)); },
  '*::values': (_x, rec) => { const m = mapa(rec); let i = 0; return iter(() => (i < m.valores.length ? ref(m.valores, i++) : undefined)); },
  '*::values_mut': (_x, rec) => { const m = mapa(rec); let i = 0; return iter(() => (i < m.valores.length ? ref(m.valores, i++, true) : undefined)); },
  '*::iter': (x, rec) => { const m = mapa(rec); if (!ehObj(m) || m.k !== 'M') return x.nativo('slice::iter', rec, [], undefined); let i = 0; return iter(() => { if (i >= m.chaves.length) return undefined; const k = i++; return m.conjunto ? ref(m.chaves, k) : { k: 'U', itens: [ref(m.chaves, k), ref(m.valores, k)] }; }); },
  '*::iter_mut': (x, rec) => { const m = mapa(rec); if (!ehObj(m) || m.k !== 'M') return x.nativo('slice::iter_mut', rec, [], undefined); let i = 0; return iter(() => { if (i >= m.chaves.length) return undefined; const k = i++; return { k: 'U', itens: [ref(m.chaves, k), ref(m.valores, k, true)] }; }); },
  '*::into_iter': (_x, rec) => { const m = mapa(rec); return deLista(m.chaves.map((c, i) => ({ k: 'U', itens: [c, m.valores[i]] }) as Valor)); },
  '*::clear': (_x, rec) => { const m = mapa(rec); m.chaves.splice(0); m.valores.splice(0); return UNIDADE; },
  'Entry::or_insert': (_x, rec, [v]) => { const en = abrirTudo(rec) as Extract<Valor, { k: 'Entrada' }>; let i = en.mapa.chaves.findIndex(c => igual(c, en.chave)); if (i < 0) { inserir(en.mapa, en.chave, v); i = en.mapa.chaves.findIndex(c => igual(c, en.chave)); } return ref(en.mapa.valores, i, true); },
  'Entry::or_default': (x, rec, _a, e) => { const en = abrirTudo(rec) as Extract<Valor, { k: 'Entrada' }>; let i = en.mapa.chaves.findIndex(c => igual(c, en.chave)); if (i < 0) { const t = tipoDaChamada(x, e); inserir(en.mapa, en.chave, padrao(x, t && t.k === 'ref' ? t.alvo : t)); i = en.mapa.chaves.findIndex(c => igual(c, en.chave)); } return ref(en.mapa.valores, i, true); },
  'Entry::or_insert_with': (x, rec, [f]) => { const en = abrirTudo(rec) as Extract<Valor, { k: 'Entrada' }>; let i = en.mapa.chaves.findIndex(c => igual(c, en.chave)); if (i < 0) { inserir(en.mapa, en.chave, chamarF(x, f)); i = en.mapa.chaves.findIndex(c => igual(c, en.chave)); } return ref(en.mapa.valores, i, true); },

  // ---------- entrada, saída e sistema ----------
  'stdin': () => ({ k: 'Stdin' }),
  'stdout': () => ({ k: 'Stdout' }),
  'Stdin::read_line': (x, _rec, [buf]) => {
    x.heap.leuDaEntrada();
    const l = x.lerLinha();
    if (l === undefined) return Ok(0n);
    (abrirTudo(buf) as { s: string }).s += l;
    return Ok(BigInt(bytes(l)));
  },
  'Stdin::lines': x => { x.heap.leuDaEntrada(); return iter(() => { const l = x.lerLinha(); return l === undefined ? undefined : Ok(S(desfazerLinha(l))); }); },
  'Stdin::lock': (_x, rec) => rec,
  'StdinLock::read_line': (x, rec, args, e) => NATIVOS_RUST['Stdin::read_line'](x, rec, args, e),
  'StdinLock::lines': (x, rec, args, e) => NATIVOS_RUST['Stdin::lines'](x, rec, args, e),
  'Stdout::flush': () => Ok(UNIDADE),
  'Formatter::write_str': (_x, rec, [s]) => { (abrirTudo(rec) as Extract<Valor, { k: 'Fmt' }>).buf.push(texto(s)); return Ok(UNIDADE); },
  'IoError::kind': (_x, rec) => ({ k: 'E', adt: 'ErrorKind', v: (abrirTudo(rec) as Extract<Valor, { k: 'Erro' }>).tipoDoErro, campos: [] }),
  'drop': (x, rec) => { x.soltar(rec); return UNIDADE; },
  'exit': (_x, rec) => { throw new SairDoNativo(Number(abrirTudo(rec) as bigint)); },
  'read_to_string': (x, rec) => {
    const caminho = texto(rec);
    const c = x.arquivos[caminho];
    if (c === undefined) return Err({ k: 'Erro', tipo: 'Io', tipoDoErro: 'NotFound', msg: 'No such file or directory (os error 2)' } as Valor);
    return Ok(S(c));
  },
  'write': (x, rec, [c]) => { x.arquivos[texto(rec)] = texto(c); return Ok(UNIDADE); },
  'args': x => {
    const l = [x.op.programa ?? 'target/debug/clube', ...(x.op.args ?? [])].map(S);
    // o std clona a lista dos argumentos (um vetor e um texto por argumento) e devolve o vetor quando o iterador acaba
    x.heap.temporario(l.length * 24);
    for (const a of l) x.heap.registrar(a as object, 'texto', bytes((a as { s: string }).s), 1);
    const it = deLista(l) as Extract<Valor, { k: 'I' }>;
    it.dica = { inf: l.length, exato: false };
    return it;
  },
  // o relógio é o dos passos do programa, como o steady_clock do C++ e o
  // time.Now do Go no simulador: o número absoluto é da máquina, e o que se
  // compara é a razão entre dois trechos
  'Instant::now': x => duracao(x.relogioNs(), 'Instant'),
  'Instant::elapsed': (x, rec) => duracao(x.relogioNs() - nsDe(rec)),
  'Instant::duration_since': (_x, rec, [antes]) => { const d = nsDe(rec) - nsDe(antes); return duracao(d < 0n ? 0n : d); },
  'Duration::from_secs': (_x, rec) => duracao((abrirTudo(rec) as bigint) * 1_000_000_000n),
  'Duration::from_millis': (_x, rec) => duracao((abrirTudo(rec) as bigint) * 1_000_000n),
  'Duration::from_micros': (_x, rec) => duracao((abrirTudo(rec) as bigint) * 1000n),
  'Duration::from_nanos': (_x, rec) => duracao(abrirTudo(rec) as bigint),
  'Duration::as_secs': (_x, rec) => nsDe(rec) / 1_000_000_000n,
  'Duration::as_millis': (_x, rec) => nsDe(rec) / 1_000_000n,
  'Duration::as_micros': (_x, rec) => nsDe(rec) / 1000n,
  'Duration::as_nanos': (_x, rec) => nsDe(rec),
  'Duration::as_secs_f64': (_x, rec) => Number(nsDe(rec)) / 1e9,
  'Duration::subsec_millis': (_x, rec) => (nsDe(rec) % 1_000_000_000n) / 1_000_000n,
  'Duration::subsec_micros': (_x, rec) => (nsDe(rec) % 1_000_000_000n) / 1000n,
  'Duration::subsec_nanos': (_x, rec) => nsDe(rec) % 1_000_000_000n,
  'max': (x, rec, [b]) => (comparar(rec, b, x.ordemDaVariante) > 0 ? rec : b),
  'min': (x, rec, [b]) => (comparar(rec, b, x.ordemDaVariante) <= 0 ? rec : b),
  'swap': (_x, rec, [b]) => { const r1 = rec as Extract<Valor, { k: 'R' }>, r2 = b as Extract<Valor, { k: 'R' }>; const t = r1.lugar.ler(); r1.lugar.escrever(r2.lugar.ler()); r2.lugar.escrever(t); return UNIDADE; },
  'replace': (_x, rec, [v]) => { const r = rec as Extract<Valor, { k: 'R' }>; const t = r.lugar.ler(); r.lugar.escrever(v); return t; },
  'take': (x, rec, _a, e) => { const r = rec as Extract<Valor, { k: 'R' }>; const t = r.lugar.ler(); r.lugar.escrever(padrao(x, tipoDaChamada(x, e))); return t; },
};

const duracao = (ns: bigint, adt = 'Duration'): Valor => ({ k: 'T', adt, campos: [ns] });
const nsDe = (v: Valor) => (abrirTudo(v) as Extract<Valor, { k: 'T' }>).campos[0] as bigint;

/** A dica de tamanho de um iterador (o `size_hint` do Rust): quantos itens no mínimo, e se é exato e confiável. */
export function dicaDe(v: Valor): { inf: number; exato: boolean } | undefined {
  const r = abrirTudo(v);
  if (!ehObj(r)) return undefined;
  if (r.k === 'I') return r.dica;
  if (r.k === 'V' || r.k === 'A') return { inf: r.itens.length, exato: true };
  if (r.k === 'Fat') return { inf: r.fim - r.ini, exato: true };
  if (r.k === 'Rg' && r.a !== undefined && r.b !== undefined) { const n = Number(r.b - r.a) + (r.inclusivo ? 1 : 0); return { inf: Math.max(0, n), exato: true }; }
  if (r.k === 'M') return { inf: r.chaves.length, exato: false };
  return undefined;
}

/** A dica do iterador que um nativo acabou de devolver: os que guardam o tamanho da fonte, os que o perdem. */
export function dicaDoIterador(chave: string, rec: Valor, args: Valor[]): { inf: number; exato: boolean } | undefined {
  const nome = chave.replace(/^[^:]+::/, '');
  const fonte = dicaDe(rec);
  switch (nome) {
    case 'iter': case 'iter_mut': case 'into_iter': case 'map': case 'enumerate': case 'rev': case 'cloned': case 'copied': case 'keys': case 'values': case 'values_mut':
      return fonte;
    case 'skip': { if (!fonte) return undefined; const n = Number(abrirTudo(args[0]) as bigint); return { inf: Math.max(0, fonte.inf - n), exato: fonte.exato }; }
    case 'take': { if (!fonte) return undefined; const n = Number(abrirTudo(args[0]) as bigint); return { inf: Math.min(fonte.inf, n), exato: fonte.exato }; }
    case 'zip': { const o = dicaDe(args[0]); if (!fonte || !o) return undefined; return { inf: Math.min(fonte.inf, o.inf), exato: fonte.exato && o.exato }; }
    case 'chars': return { inf: Math.ceil(bytes(texto(rec)) / 4), exato: false };
    case 'args': return undefined;
    default: return { inf: 0, exato: false };
  }
}

function padraoDeTexto(p: Valor): string {
  const v = abrirTudo(p);
  if (v instanceof Letra) return v.c;
  return texto(v);
}

/** O `process::exit`: não desenrola nada, e o executor o pega pelo código. */
export class SairDoNativo extends Error { constructor(public codigo: number) { super('exit'); } }

/** Os métodos dos traços do std, que valem para todo tipo que os implementa. */
export function nativoDeTraco(x: ExecutorRust, chave: string, rec: Valor, args: Valor[]): Valor | undefined {
  const nome = chave.slice(chave.lastIndexOf('::') + 2);
  switch (nome) {
    case 'clone': {
      const v = abrir(rec);
      const a = abrirTudo(v);
      if (ehObj(a) && (a.k === 'T' || a.k === 'E')) {
        const im = x.p.impls.find(i => i.traco === 'Clone' && !i.std && x.adtDe(i.alvo) === a.adt);
        if (im) return x.chamarFn(im.metodos.get('clone')!, [{ k: 'R', lugar: lugarDe({ v: a } as unknown as Record<string, Valor>, 'v'), mut: false }]);
      }
      return clonar(v);
    }
    case 'to_string': return S(display(rec, x.escritor));
    case 'eq': return x.igual(rec, args[0]);
    case 'ne': return !x.igual(rec, args[0]);
    case 'cmp': return ORDEM(comparar(rec, args[0], x.ordemDaVariante));
    case 'partial_cmp': return Some(ORDEM(comparar(rec, args[0], x.ordemDaVariante)));
    case 'max': return comparar(rec, args[0], x.ordemDaVariante) > 0 ? rec : args[0];
    case 'min': return comparar(rec, args[0], x.ordemDaVariante) <= 0 ? rec : args[0];
    case 'default': return undefined;
  }
  return undefined;
}

/** Os métodos dos números, das letras e dos decimais. */
export function nativoDePrimitivo(x: ExecutorRust, chave: string, rec: Valor, args: Valor[], e: Expr | undefined): Valor | undefined {
  const [tipo, nome] = [chave.slice(0, chave.lastIndexOf('::')), chave.slice(chave.lastIndexOf('::') + 2)];
  const v = abrirTudo(rec);
  const a = args.map(abrirTudo);
  if (typeof v === 'bigint') {
    const [min, max] = limites(tipo === '?' ? 'i32' : tipo);
    const dentro = (r: bigint, oQue: string) => { if (r < min || r > max) x.panico(onde(x, e), `attempt to ${oQue} with overflow`); return r; };
    switch (nome) {
      case 'abs': return dentro(v < 0n ? -v : v, 'negate');
      case 'pow': return dentro(v ** (a[0] as bigint), 'multiply');
      case 'checked_add': { const r = v + (a[0] as bigint); return r < min || r > max ? None : Some(r); }
      case 'checked_sub': { const r = v - (a[0] as bigint); return r < min || r > max ? None : Some(r); }
      case 'checked_mul': { const r = v * (a[0] as bigint); return r < min || r > max ? None : Some(r); }
      case 'checked_div': return a[0] === 0n ? None : Some(v / (a[0] as bigint));
      case 'saturating_sub': { const r = v - (a[0] as bigint); return r < min ? min : r > max ? max : r; }
      case 'saturating_add': { const r = v + (a[0] as bigint); return r < min ? min : r > max ? max : r; }
      case 'wrapping_add': case 'wrapping_sub': case 'wrapping_mul': {
        const o = a[0] as bigint;
        const bruto = nome === 'wrapping_add' ? v + o : nome === 'wrapping_sub' ? v - o : v * o;
        const m = max - min + 1n; let r = (bruto - min) % m; if (r < 0n) r += m; return r + min;
      }
      case 'is_positive': return v > 0n;
      case 'is_negative': return v < 0n;
      case 'signum': return v > 0n ? 1n : v < 0n ? -1n : 0n;
      case 'rem_euclid': { const m = a[0] as bigint; return ((v % m) + m) % m; }
      case 'min': return v < (a[0] as bigint) ? v : a[0];
      case 'max': return v > (a[0] as bigint) ? v : a[0];
      case 'clamp': return v < (a[0] as bigint) ? a[0] : v > (a[1] as bigint) ? a[1] : v;
    }
  }
  if (typeof v === 'number') {
    switch (nome) {
      case 'sqrt': return Math.sqrt(v);
      case 'abs': return Math.abs(v);
      case 'powi': return v ** Number(a[0] as bigint);
      case 'powf': return v ** (a[0] as number);
      case 'round': return Math.sign(v) * Math.round(Math.abs(v));
      case 'floor': return Math.floor(v);
      case 'ceil': return Math.ceil(v);
      case 'trunc': return Math.trunc(v);
      case 'max': return Math.max(v, a[0] as number);
      case 'min': return Math.min(v, a[0] as number);
      case 'is_nan': return Number.isNaN(v);
      case 'sin': return Math.sin(v);
      case 'cos': return Math.cos(v);
      case 'ln': return Math.log(v);
      case 'log10': return Math.log10(v);
      case 'exp': return Math.exp(v);
      case 'clamp': return Math.min(Math.max(v, a[0] as number), a[1] as number);
    }
  }
  if (v instanceof Letra) {
    const c = v.c;
    switch (nome) {
      case 'is_alphabetic': return /\p{L}/u.test(c);
      case 'is_numeric': return /\p{N}/u.test(c);
      case 'is_alphanumeric': return /[\p{L}\p{N}]/u.test(c);
      case 'is_ascii_digit': return /[0-9]/.test(c);
      case 'is_ascii_alphabetic': return /[A-Za-z]/.test(c);
      case 'is_whitespace': return /\s/.test(c);
      case 'is_uppercase': return c !== c.toLowerCase();
      case 'is_lowercase': return c !== c.toUpperCase();
      case 'to_ascii_uppercase': return new Letra(/[a-z]/.test(c) ? c.toUpperCase() : c);
      case 'to_ascii_lowercase': return new Letra(/[A-Z]/.test(c) ? c.toLowerCase() : c);
      case 'to_digit': { const r = parseInt(c, Number(a[0] as bigint)); return Number.isNaN(r) ? None : Some(BigInt(r)); }
      case 'len_utf8': return BigInt(bytes(c));
      case 'to_uppercase': return deLista(Array.from(c.toUpperCase()).map(y => new Letra(y)));
      case 'to_lowercase': return deLista(Array.from(c.toLowerCase()).map(y => new Letra(y)));
    }
  }
  void tipo;
  return undefined;
}
