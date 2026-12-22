/**
 * Os tipos do simulador de Go, e como o `go build` os escreve nas mensagens.
 *
 * Um tipo declarado no pacote main aparece sem o pacote ("Unidade"), e um
 * de outro pacote aparece com ele ("time.Duration"); `byte` e `rune` são
 * apelidos de `uint8` e `int32`, e o compilador escreve o nome com que foram
 * escritos. As constantes sem tipo — o `3` e o `"a"` escritos direto — têm
 * tipo próprio, "untyped int" e "untyped string", e é por eles que a mesma
 * constante cabe num `int` e num `float64`.
 */

export type Basico =
  | 'bool' | 'string'
  | 'int' | 'int8' | 'int16' | 'int32' | 'int64'
  | 'uint' | 'uint8' | 'uint16' | 'uint32' | 'uint64' | 'uintptr'
  | 'float32' | 'float64'
  | 'untyped bool' | 'untyped int' | 'untyped rune' | 'untyped float' | 'untyped string' | 'untyped nil';

export interface MetodoGo {
  nome: string;
  assinatura: TipoFunc;
  /** O receptor é ponteiro: só o ponteiro tem o método no conjunto dele. */
  ponteiro: boolean;
  /** A declaração, para o executor achar o corpo; vazia nos da biblioteca. */
  decl?: unknown;
  nativo?: string;
}

export type Tipo =
  | { k: 'basico'; nome: Basico; apelido?: 'byte' | 'rune' }
  | { k: 'nomeado'; nome: string; pacote: string; sub: Tipo; metodos: Map<string, MetodoGo>; id: number }
  | { k: 'ptr'; el: Tipo }
  | { k: 'slice'; el: Tipo }
  | { k: 'array'; tam: number; el: Tipo }
  | { k: 'map'; chave: Tipo; val: Tipo }
  | { k: 'chan'; dir: 'ambos' | 'envia' | 'recebe'; el: Tipo }
  | TipoFunc
  | { k: 'struct'; campos: { nome: string; tipo: Tipo; embutido: boolean; tag?: string }[] }
  | { k: 'interface'; metodos: Map<string, TipoFunc>; nome?: string }
  | { k: 'tupla'; tipos: Tipo[] }
  /** Os tipos dos pacotes: `fmt` sozinho não é valor, mas é por ele que se chega ao `Println`. */
  | { k: 'pacote'; nome: string }
  /** Um tipo usado como valor: o `int` de `int(x)` e o `[]int` de `make([]int, 3)`. */
  | { k: 'tipo'; t: Tipo }
  /** Uma função da biblioteca que não cabe numa assinatura (len, append, fmt.Println). */
  | { k: 'embutida'; nome: string }
  /** O que já deu erro: não gera um segundo erro em cascata. */
  | { k: 'invalido' };

export interface TipoFunc {
  k: 'func';
  params: Tipo[];
  resultados: Tipo[];
  variadico: boolean;
  nomesParams?: (string | null)[];
}

export const B = (nome: Basico): Tipo => ({ k: 'basico', nome });
export const INT = B('int');
export const FLOAT64 = B('float64');
export const STRING = B('string');
export const BOOL = B('bool');
export const INVALIDO: Tipo = { k: 'invalido' };
export const BYTE: Tipo = { k: 'basico', nome: 'uint8', apelido: 'byte' };
export const RUNE: Tipo = { k: 'basico', nome: 'int32', apelido: 'rune' };
export const NIL = B('untyped nil');

let proximoId = 1;
export function nomeado(nome: string, pacote: string, sub: Tipo): Tipo & { k: 'nomeado' } {
  return { k: 'nomeado', nome, pacote, sub, metodos: new Map(), id: proximoId++ };
}

/** `error` é uma interface do universo, com um método só. */
export const ERROR: Tipo & { k: 'nomeado' } = nomeado('error', '', {
  k: 'interface',
  metodos: new Map([['Error', { k: 'func', params: [], resultados: [STRING], variadico: false }]]),
});
export const ANY: Tipo = { k: 'interface', metodos: new Map(), nome: 'any' };

export function subjacente(t: Tipo): Tipo {
  let x = t;
  while (x.k === 'nomeado') x = x.sub;
  return x;
}

export const ehSemTipo = (t: Tipo) => t.k === 'basico' && t.nome.startsWith('untyped');
export const ehInteiro = (t: Tipo) => {
  const s = subjacente(t);
  return s.k === 'basico' && /^(u?int(8|16|32|64)?|uintptr|untyped (int|rune))$/.test(s.nome);
};
export const ehFlutuante = (t: Tipo) => {
  const s = subjacente(t);
  return s.k === 'basico' && /^(float32|float64|untyped float)$/.test(s.nome);
};
export const ehNumerico = (t: Tipo) => ehInteiro(t) || ehFlutuante(t);
export const ehTexto = (t: Tipo) => {
  const s = subjacente(t);
  return s.k === 'basico' && (s.nome === 'string' || s.nome === 'untyped string');
};
export const ehBool = (t: Tipo) => {
  const s = subjacente(t);
  return s.k === 'basico' && (s.nome === 'bool' || s.nome === 'untyped bool');
};
export const ehInterface = (t: Tipo) => subjacente(t).k === 'interface';
export const ehSemSinal = (t: Tipo) => {
  const s = subjacente(t);
  return s.k === 'basico' && /^uint/.test(s.nome);
};

/** O tipo que a constante sem tipo ganha quando ninguém diz qual: `x := 3` é `int`. */
export function padrao(t: Tipo): Tipo {
  if (t.k !== 'basico') return t;
  switch (t.nome) {
    case 'untyped bool': return BOOL;
    case 'untyped int': return INT;
    case 'untyped rune': return RUNE;
    case 'untyped float': return FLOAT64;
    case 'untyped string': return STRING;
    default: return t;
  }
}

export function textoDoTipo(t: Tipo, pacoteAtual = 'main'): string {
  const tx = (x: Tipo) => textoDoTipo(x, pacoteAtual);
  switch (t.k) {
    case 'basico': return t.apelido ?? t.nome;
    case 'nomeado': return t.pacote && t.pacote !== pacoteAtual ? `${t.pacote}.${t.nome}` : t.nome;
    case 'ptr': return `*${tx(t.el)}`;
    case 'slice': return `[]${tx(t.el)}`;
    case 'array': return `[${t.tam}]${tx(t.el)}`;
    case 'map': return `map[${tx(t.chave)}]${tx(t.val)}`;
    case 'chan': return t.dir === 'envia' ? `chan<- ${tx(t.el)}` : t.dir === 'recebe' ? `<-chan ${tx(t.el)}` : `chan ${tx(t.el)}`;
    case 'func': return `func${textoDaAssinatura(t, pacoteAtual)}`;
    case 'struct': return `struct{${t.campos.map(c => (c.embutido ? tx(c.tipo) : `${c.nome} ${tx(c.tipo)}`)).join('; ')}}`;
    case 'interface':
      if (t.nome) return t.nome;
      return t.metodos.size ? `interface{${[...t.metodos].map(([n, f]) => `${n}${textoDaAssinatura(f, pacoteAtual)}`).join('; ')}}` : 'interface{}';
    case 'tupla': return `(${t.tipos.map(tx).join(', ')})`;
    case 'pacote': return t.nome;
    case 'tipo': return tx(t.t);
    case 'embutida': return t.nome;
    case 'invalido': return 'invalid type';
  }
}

export function textoDaAssinatura(f: TipoFunc, pacoteAtual = 'main'): string {
  const ps = f.params.map((p, i) => {
    const ultimo = i === f.params.length - 1;
    const tt = ultimo && f.variadico && p.k === 'slice' ? `...${textoDoTipo(p.el, pacoteAtual)}` : textoDoTipo(p, pacoteAtual);
    const n = f.nomesParams?.[i];
    return n ? `${n} ${tt}` : tt;
  });
  const rs = f.resultados.map(r => textoDoTipo(r, pacoteAtual));
  return `(${ps.join(', ')})${rs.length === 0 ? '' : rs.length === 1 ? ` ${rs[0]}` : ` (${rs.join(', ')})`}`;
}

/** Tipos idênticos, como o Go os compara: nomeado só é igual a ele mesmo. */
export function identicos(a: Tipo, b: Tipo): boolean {
  if (a === b) return true;
  if (a.k !== b.k) return false;
  switch (a.k) {
    case 'basico': return a.nome === (b as typeof a).nome;
    case 'nomeado': return a.id === (b as typeof a).id;
    case 'ptr': case 'slice': return identicos(a.el, (b as typeof a).el);
    case 'array': return a.tam === (b as typeof a).tam && identicos(a.el, (b as typeof a).el);
    case 'map': return identicos(a.chave, (b as typeof a).chave) && identicos(a.val, (b as typeof a).val);
    case 'chan': return a.dir === (b as typeof a).dir && identicos(a.el, (b as typeof a).el);
    case 'func': {
      const o = b as TipoFunc;
      return a.variadico === o.variadico && a.params.length === o.params.length && a.resultados.length === o.resultados.length
        && a.params.every((p, i) => identicos(p, o.params[i])) && a.resultados.every((r, i) => identicos(r, o.resultados[i]));
    }
    case 'struct': {
      const o = b as typeof a;
      return a.campos.length === o.campos.length && a.campos.every((c, i) => c.nome === o.campos[i].nome && identicos(c.tipo, o.campos[i].tipo));
    }
    case 'interface': {
      const o = b as typeof a;
      return a.metodos.size === o.metodos.size && [...a.metodos].every(([n, f]) => o.metodos.has(n) && identicos(f, o.metodos.get(n)!));
    }
    default: return false;
  }
}

/** Os métodos que o tipo tem, e se cada um exige ponteiro no receptor. */
export function metodosDe(t: Tipo): Map<string, MetodoGo> {
  const saida = new Map<string, MetodoGo>();
  const base = t.k === 'ptr' ? t.el : t;
  if (base.k === 'nomeado') {
    for (const [n, m] of base.metodos) saida.set(n, m);
    const s = base.sub;
    if (s.k === 'struct') {
      for (const c of s.campos) {
        if (!c.embutido) continue;
        for (const [n, m] of metodosDe(c.tipo)) if (!saida.has(n)) saida.set(n, m);
      }
    }
  }
  return saida;
}

/**
 * O método que falta para `t` implementar a interface, e se ele existe com
 * receptor de ponteiro: é o "(method Mostrar has pointer receiver)" que o Go
 * acrescenta quando quem tem o método é o `*T`, e não o `T`.
 */
export function faltaParaImplementar(t: Tipo, iface: Tipo): { nome: string; ponteiro?: boolean; errado?: TipoFunc } | null {
  const i = subjacente(iface);
  if (i.k !== 'interface') return null;
  if (ehInterface(t)) {
    const outro = subjacente(t) as { k: 'interface'; metodos: Map<string, TipoFunc> };
    for (const [n, f] of i.metodos) {
      const m = outro.metodos.get(n);
      if (!m) return { nome: n };
      if (!identicos(m, f)) return { nome: n, errado: m };
    }
    return null;
  }
  const ms = metodosDe(t);
  const ehPtr = t.k === 'ptr';
  for (const [n, f] of i.metodos) {
    const m = ms.get(n);
    if (!m) return { nome: n };
    if (!identicos(m.assinatura, f)) return { nome: n, errado: m.assinatura };
    if (m.ponteiro && !ehPtr) return { nome: n, ponteiro: true };
  }
  return null;
}

export function ehComparavel(t: Tipo): boolean {
  const s = subjacente(t);
  if (s.k === 'slice' || s.k === 'map' || s.k === 'func') return false;
  if (s.k === 'struct') return s.campos.every(c => ehComparavel(c.tipo));
  if (s.k === 'array') return ehComparavel(s.el);
  return true;
}

/**
 * Se o tipo guarda ponteiro: o alocador separa os objetos que o GC precisa
 * percorrer dos que não precisa, e desde o Go 1.22 os primeiros, acima de
 * 512 bytes, levam um cabeçalho de 8 bytes que muda a classe de tamanho.
 */
export function temPonteiros(t: Tipo): boolean {
  const s = subjacente(t);
  switch (s.k) {
    case 'basico': return s.nome === 'string';
    case 'array': return s.tam > 0 && temPonteiros(s.el);
    case 'struct': return s.campos.some(c => temPonteiros(c.tipo));
    default: return true;
  }
}

/** O tamanho em bytes de cada elemento, que é o que decide a capacidade nova do append. */
export function tamanhoDe(t: Tipo): number {
  const s = subjacente(t);
  switch (s.k) {
    case 'basico':
      if (/8$/.test(s.nome) || s.nome === 'bool') return 1;
      if (/16$/.test(s.nome)) return 2;
      if (/32$/.test(s.nome)) return 4;
      if (s.nome === 'string') return 16;
      return 8;
    case 'slice': return 24;
    case 'interface': return 16;
    case 'array': return s.tam * tamanhoDe(s.el);
    case 'struct': {
      let n = 0;
      let alinha = 1;
      for (const c of s.campos) {
        const tc = tamanhoDe(c.tipo);
        const a = Math.min(8, tc >= 8 ? 8 : tc >= 4 ? 4 : tc >= 2 ? 2 : 1);
        alinha = Math.max(alinha, a);
        n = Math.ceil(n / a) * a + tc;
      }
      return Math.ceil(n / alinha) * alinha;
    }
    default: return 8;
  }
}
