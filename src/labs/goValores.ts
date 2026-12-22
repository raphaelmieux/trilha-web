import { ForaDoSimuladorGo } from './goLexico';
import { naoCabeNoNumero } from './inteirosGrandes';
import {
  subjacente, textoDoTipo, ehInterface, metodosDe, ehInteiro, ehSemSinal, tamanhoDe, temPonteiros,
  type Tipo, type MetodoGo,
} from './goTipos';

/**
 * Os valores do simulador de Go, e como o `fmt` os escreve.
 *
 * Toda variável, todo campo de struct e todo elemento de fatia é uma
 * `Celula`: é ela que o `&x` aponta, e é nela que o detector de corrida
 * anota quem leu e quem escreveu por último. Struct e array são valores —
 * atribuir copia —, e é por isso que `copiar` existe; fatia, mapa, canal e
 * ponteiro são referências, e a cópia leva a mesma coisa.
 *
 * O `int` do Go tem 64 bits, e aqui ele mora num número do JavaScript, que
 * guarda 53 com exatidão. A conta que passa disso dá a volta pelos 64 bits
 * em BigInt, como o Go daria, mas o número que volta perde os últimos bits.
 */

export interface InfoDeCorrida {
  escrita?: { g: number; relogio: number; pilha: QuadroDeRelatorio[] };
  leituras?: Map<number, { relogio: number; pilha: QuadroDeRelatorio[] }>;
  endereco?: string;
}

export interface Celula { v: Valor; r?: InfoDeCorrida }

export interface QuadroDeRelatorio { funcao: string; arq: string; lin: number; args?: boolean }

export interface Struct { k: 'struct'; t: Tipo; c: Celula[]; nativo?: unknown }
export interface Arr { k: 'arr'; c: Celula[] }
export interface Fatia { k: 'fatia'; base: Celula[]; ini: number; len: number; cap: number }
export interface Mapa { k: 'mapa'; m: Map<string, { chave: Valor; c: Celula }> }
export interface Ptr { k: 'ptr'; c: Celula }
export interface Funcao { k: 'func'; info: unknown; capt: Map<unknown, Celula>; recv?: Celula; nativo?: string; js?: (args: Valor[]) => Valor[] }
export interface Caixa { k: 'caixa'; t: Tipo; v: Valor }
export interface Canal {
  k: 'canal'; id: number; cap: number; fila: Valor[]; fechado: boolean;
  remetentes: { g: unknown; v: Valor; sel?: unknown }[];
  recebedores: { g: unknown; sel?: unknown; ok?: boolean }[];
  relogio?: Map<number, number>;
}
export type Valor = number | string | boolean | null | Struct | Arr | Fatia | Mapa | Ptr | Funcao | Caixa | Canal;

export function zero(t: Tipo): Valor {
  const s = subjacente(t);
  switch (s.k) {
    case 'basico':
      if (s.nome === 'bool' || s.nome === 'untyped bool') return false;
      if (s.nome === 'string' || s.nome === 'untyped string') return '';
      if (s.nome === 'untyped nil') return null;
      return 0;
    case 'struct': return { k: 'struct', t, c: s.campos.map(c => ({ v: zero(c.tipo) })) };
    case 'array': return { k: 'arr', c: Array.from({ length: s.tam }, () => ({ v: zero(s.el) })) };
    default: return null;
  }
}

/** Struct e array são valores: atribuir faz uma cópia, com células novas. */
export function copiar(v: Valor): Valor {
  if (v && typeof v === 'object') {
    if (v.k === 'struct') return { k: 'struct', t: v.t, c: v.c.map(c => ({ v: copiar(c.v) })), nativo: v.nativo };
    if (v.k === 'arr') return { k: 'arr', c: v.c.map(c => ({ v: copiar(c.v) })) };
  }
  return v;
}

const B64 = 2n ** 64n;

/** Leva o resultado de uma conta inteira ao tamanho do tipo, dando a volta como o Go dá. */
export function ajustarInteiro(n: number, t: Tipo): number {
  const s = subjacente(t);
  if (s.k !== 'basico') return n;
  switch (s.nome) {
    case 'int8': return (n << 24) >> 24;
    case 'int16': return (n << 16) >> 16;
    case 'int32': return n | 0;
    case 'uint8': return n & 0xff;
    case 'uint16': return n & 0xffff;
    case 'uint32': return n >>> 0;
    case 'float32': return Math.fround(n);
    case 'float64': case 'untyped float': return n;
    default:
      if (Number.isSafeInteger(n)) return n;
      if (!Number.isFinite(n)) return n;
      if (/^u/.test(s.nome)) return Number(BigInt.asUintN(64, BigInt(Math.trunc(n))));
      return Number(BigInt.asIntN(64, BigInt(Math.trunc(n))));
  }
}

/** Conta inteira exata quando o número passa de 2^53: soma e produto pelo BigInt. */
/** O deslocamento à esquerda, pela mesma guarda: `h<<5 + h` é o djb2 escrito do outro jeito. */
export function deslocarAEsquerda(x: number, y: number, t: Tipo): number {
  const s = subjacente(t);
  const bits = s.k === 'basico' && /(8|16|32)$/.test(s.nome) ? Number(s.nome.match(/\d+$/)![0]) : 64;
  const sem = s.k === 'basico' && /^u/.test(s.nome);
  const big = BigInt(Math.trunc(x)) << BigInt(y);
  const v = sem ? BigInt.asUintN(bits, big) : BigInt.asIntN(bits, big);
  if (naoCabeNoNumero(v)) {
    throw new ForaDoSimuladorGo('[simulador] Um deslocamento em inteiro de 64 bits passou de 2^53, e o simulador guarda esse número sem os últimos bits: o resultado sairia diferente do Go. Faça a conta num uint32, que dá a volta igual nos dois.');
  }
  return Number(v);
}

export function contaInteira(op: string, a: number, b: number, t: Tipo): number {
  let r: number;
  switch (op) {
    case '+': r = a + b; break;
    case '-': r = a - b; break;
    case '*': r = a * b; break;
    case '/': r = Math.trunc(a / b); break;
    case '%': r = a % b; break;
    default: r = 0;
  }
  if (Number.isSafeInteger(r) || op === '/' || op === '%') return ajustarInteiro(r, t);
  const x = BigInt(a), y = BigInt(b);
  const big = op === '+' ? x + y : op === '-' ? x - y : x * y;
  const s = subjacente(t);
  const sem = s.k === 'basico' && /^u/.test(s.nome);
  const bits = s.k === 'basico' && /(8|16|32)$/.test(s.nome) ? Number(s.nome.match(/\d+$/)![0]) : 64;
  const v = sem ? BigInt.asUintN(bits, big) : BigInt.asIntN(bits, big);
  // O resultado que não cabe em 53 bits sairia sem os bits de baixo, e são
  // eles que decidem o resto da divisão: a dispersão em 64 bits mandaria tudo
  // para o mesmo balde, sem erro nenhum. O simulador para e diz.
  if (naoCabeNoNumero(v)) {
    throw new ForaDoSimuladorGo('[simulador] Uma conta em inteiro de 64 bits passou de 2^53, e o simulador guarda esse número sem os últimos bits: o resultado sairia diferente do Go. Faça a conta num uint32, que dá a volta igual nos dois.');
  }
  return Number(v);
  void B64;
}

// ---------- textos do Go (UTF-8) ----------

const codificador = new TextEncoder();
const decodificador = new TextDecoder();

export function bytesDe(s: string): Uint8Array {
  return codificador.encode(s);
}

export function textoDeBytes(b: ArrayLike<number>): string {
  return decodificador.decode(Uint8Array.from(b as ArrayLike<number>));
}

export function lenDoTexto(s: string): number {
  // só ASCII: um byte por letra
  // eslint-disable-next-line no-control-regex
  if (/^[\x00-\x7f]*$/.test(s)) return s.length;
  return bytesDe(s).length;
}

// ---------- o fmt ----------

/** O nome que o `%T` escreve: o pacote sempre vem junto, `main.Unidade`. */
export function nomeDoTipoRuntime(t: Tipo): string {
  switch (t.k) {
    case 'nomeado': return t.pacote ? `${t.pacote}.${t.nome}` : t.nome;
    case 'basico': return t.apelido === 'byte' ? 'uint8' : t.apelido === 'rune' ? 'int32' : t.nome.replace('untyped ', '');
    case 'ptr': return `*${nomeDoTipoRuntime(t.el)}`;
    case 'slice': return `[]${nomeDoTipoRuntime(t.el)}`;
    case 'array': return `[${t.tam}]${nomeDoTipoRuntime(t.el)}`;
    case 'map': return `map[${nomeDoTipoRuntime(t.chave)}]${nomeDoTipoRuntime(t.val)}`;
    case 'chan': return t.dir === 'envia' ? `chan<- ${nomeDoTipoRuntime(t.el)}` : t.dir === 'recebe' ? `<-chan ${nomeDoTipoRuntime(t.el)}` : `chan ${nomeDoTipoRuntime(t.el)}`;
    case 'func': return `func(${t.params.map(nomeDoTipoRuntime).join(', ')})${t.resultados.length === 0 ? '' : t.resultados.length === 1 ? ` ${nomeDoTipoRuntime(t.resultados[0])}` : ` (${t.resultados.map(nomeDoTipoRuntime).join(', ')})`}`;
    case 'interface': return t.metodos.size ? textoDoTipo(t) : 'interface {}';
    case 'struct': return `struct { ${t.campos.map(c => `${c.nome} ${nomeDoTipoRuntime(c.tipo)}`).join('; ')} }`.replace('struct {  }', 'struct {}');
    default: return textoDoTipo(t);
  }
}

/** O número de ponto flutuante como o `%v` do Go: o mais curto, com expoente abaixo de 0.0001 e a partir de 1e+06. */
export function textoDoFloat(x: number, bits = 64, verbo = 'g', prec = -1): string {
  if (Number.isNaN(x)) return 'NaN';
  if (x === Infinity) return '+Inf';
  if (x === -Infinity) return '-Inf';
  if (verbo === 'f' || verbo === 'F') return comSinal(x, Math.abs(x).toFixed(prec < 0 ? 6 : prec));
  if (verbo === 'e' || verbo === 'E') {
    const t = expoente(Math.abs(x).toExponential(prec < 0 ? 6 : prec));
    return comSinal(x, verbo === 'E' ? t.toUpperCase() : t);
  }
  // %g / %v
  let digitos: string;
  let exp: number;
  if (x === 0) { digitos = '0'; exp = 0; }
  else {
    let rep: string;
    if (prec >= 0) rep = Math.abs(x).toExponential(Math.max(0, (prec === 0 ? 1 : prec) - 1));
    else if (bits === 32) rep = maisCurto32(Math.abs(x));
    else rep = Math.abs(x).toExponential();
    const m = rep.match(/^(\d)(?:\.(\d+))?e([+-]\d+)$/)!;
    digitos = (m[1] + (m[2] ?? '')).replace(/0+$/, '') || '0';
    exp = Number(m[3]);
  }
  // a regra do strconv: com a precisão mais curta, o expoente entra a partir de 6 casas
  let eprec = prec < 0 ? 6 : prec === 0 ? 1 : prec;
  if (prec > 0 && eprec > digitos.length && digitos.length >= exp + 1) eprec = digitos.length;
  let corpo: string;
  if (exp < -4 || exp >= eprec) {
    corpo = `${digitos[0]}${digitos.length > 1 ? '.' + digitos.slice(1) : ''}e${exp < 0 ? '-' : '+'}${String(Math.abs(exp)).padStart(2, '0')}`;
  } else if (exp < 0) {
    corpo = `0.${'0'.repeat(-exp - 1)}${digitos}`;
  } else if (digitos.length > exp + 1) {
    corpo = `${digitos.slice(0, exp + 1)}.${digitos.slice(exp + 1)}`;
  } else corpo = digitos + '0'.repeat(exp + 1 - digitos.length);
  if (verbo === 'G') corpo = corpo.toUpperCase();
  return comSinal(x, corpo);
}

function comSinal(x: number, corpo: string): string {
  return x < 0 || Object.is(x, -0) && false ? `-${corpo}` : corpo;
}

function expoente(s: string): string {
  return s.replace(/e([+-])(\d)$/, 'e$10$2');
}

function maisCurto32(x: number): string {
  for (let p = 1; p <= 9; p++) {
    const r = x.toExponential(p - 1);
    if (Math.fround(Number(r)) === x) return r;
  }
  return x.toExponential(8);
}

export interface Formatador {
  /** Chama o método String() ou Error() do programa, quando o tipo dinâmico tem. */
  chamarMetodo(m: MetodoGo, recv: Valor, t: Tipo): string;
  enderecoDe(c: unknown): string;
}

/** O método que o `fmt` procura, se o tipo dinâmico o tem no conjunto de métodos. */
function metodoDeTexto(t: Tipo): MetodoGo | null {
  const ms = metodosDe(t);
  const e = ms.get('Error');
  if (e && e.assinatura.params.length === 0 && e.assinatura.resultados.length === 1) {
    if (!e.ponteiro || t.k === 'ptr') return e;
  }
  const s = ms.get('String');
  if (s && s.assinatura.params.length === 0 && s.assinatura.resultados.length === 1) {
    if (!s.ponteiro || t.k === 'ptr') return s;
  }
  return null;
}

/**
 * O `%v` (e o `%+v`) de qualquer valor, com o tipo dele. `topo` diz se é o
 * operando inteiro: um ponteiro para struct sai `&{...}` no topo e endereço
 * dentro de outro valor, que é o que o `fmt` faz.
 */
export function formatarV(f: Formatador, v: Valor, t: Tipo, mais = false, topo = true, verbo = 'v'): string {
  if (ehInterface(t)) {
    if (v === null) return '<nil>';
    const c = v as Caixa;
    return formatarV(f, c.v, c.t, mais, topo, verbo);
  }
  if (verbo !== 'd') {
    const m = metodoDeTexto(t);
    if (m) {
      if (v === null && t.k === 'ptr') return '<nil>';
      return f.chamarMetodo(m, v, t);
    }
  }
  const s = subjacente(t);
  switch (s.k) {
    case 'basico':
      if (s.nome === 'bool') return String(v);
      if (s.nome === 'string' || s.nome === 'untyped string') return v as string;
      if (s.nome === 'float64' || s.nome === 'untyped float') return textoDoFloat(v as number, 64);
      if (s.nome === 'float32') return textoDoFloat(v as number, 32);
      if (s.nome === 'untyped nil') return '<nil>';
      return textoDoInteiro(v as number);
    case 'slice': {
      if (v === null) return '[]';
      const fa = v as Fatia;
      const itens: string[] = [];
      for (let i = 0; i < fa.len; i++) itens.push(formatarV(f, fa.base[fa.ini + i].v, s.el, mais, false, verbo));
      return `[${itens.join(' ')}]`;
    }
    case 'array': return `[${(v as Arr).c.map(c => formatarV(f, c.v, s.el, mais, false, verbo)).join(' ')}]`;
    case 'map': {
      if (v === null) return 'map[]';
      const entradas = [...(v as Mapa).m.values()].sort((a, b) => compararChaves(a.chave, b.chave));
      return `map[${entradas.map(e => `${formatarV(f, e.chave, s.chave, mais, false, verbo)}:${formatarV(f, e.c.v, s.val, mais, false, verbo)}`).join(' ')}]`;
    }
    case 'struct': {
      const st = v as Struct;
      return `{${s.campos.map((c, i) => `${mais ? `${c.nome}:` : ''}${formatarV(f, st.c[i].v, c.tipo, mais, false, verbo)}`).join(' ')}}`;
    }
    case 'ptr': {
      if (v === null) return '<nil>';
      const p = v as Ptr;
      const el = subjacente(s.el);
      if (topo && (el.k === 'struct' || el.k === 'array' || el.k === 'slice' || el.k === 'map')) return `&${formatarV(f, p.c.v, s.el, mais, false, verbo)}`;
      return f.enderecoDe(p.c);
    }
    case 'chan': case 'func':
      return v === null ? (s.k === 'func' ? '<nil>' : '<nil>') : f.enderecoDe(v);
    default: return String(v);
  }
}

/** O inteiro de 64 bits que o número do JavaScript não guarda exato: o MaxInt64 sai como no Go. */
export function textoDoInteiro(n: number): string {
  if (Number.isSafeInteger(n)) return String(n);
  if (n >= 2 ** 63) return '9223372036854775807';
  if (n <= -(2 ** 63)) return '-9223372036854775808';
  if (n >= 2 ** 64 - 2048) return '18446744073709551615';
  return BigInt(n).toString();
}

export function compararChaves(a: Valor, b: Valor): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'string' && typeof b === 'string') return a < b ? -1 : a > b ? 1 : 0;
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b);
  if (a && typeof a === 'object' && a.k === 'caixa' && b && typeof b === 'object' && b.k === 'caixa') return compararChaves(a.v, b.v);
  return String(a) < String(b) ? -1 : 1;
}

/** A chave de mapa como texto: struct e array viram a lista dos campos. */
export function chaveDe(v: Valor): string {
  if (v === null) return 'n';
  switch (typeof v) {
    case 'number': return `#${Object.is(v, -0) ? 0 : v}`;
    case 'string': return `s${v}`;
    case 'boolean': return v ? 'T' : 'F';
  }
  switch (v.k) {
    case 'struct': case 'arr': return `{${v.c.map(c => chaveDe(c.v)).join(',')}}`;
    case 'caixa': return `${nomeDoTipoRuntime(v.t)}:${chaveDe(v.v)}`;
    case 'ptr': return `p${idDe(v.c)}`;
    case 'canal': return `c${v.id}`;
    default: return `o${idDe(v)}`;
  }
}

const ids = new WeakMap<object, number>();
let proximoIdDeObjeto = 1;
export function idDe(o: object): number {
  let n = ids.get(o);
  if (!n) { n = proximoIdDeObjeto++; ids.set(o, n); }
  return n;
}

/** Igualdade do `==` do Go, por valor para struct e array. */
export function iguais(a: Valor, b: Valor): boolean {
  if (a === b) return true;
  if (a === null || b === null) return false;
  if (typeof a !== 'object' || typeof b !== 'object') return a === b;
  if (a.k === 'struct' && b.k === 'struct') return a.c.every((c, i) => iguais(c.v, b.c[i].v));
  if (a.k === 'arr' && b.k === 'arr') return a.c.every((c, i) => iguais(c.v, b.c[i].v));
  if (a.k === 'ptr' && b.k === 'ptr') return a.c === b.c;
  if (a.k === 'caixa' && b.k === 'caixa') return nomeDoTipoRuntime(a.t) === nomeDoTipoRuntime(b.t) && iguais(a.v, b.v);
  return false;
}

/**
 * A capacidade nova de uma fatia que cresceu, pela conta do `growslice` do
 * Go 1.20 em diante: dobra até 256 elementos, depois cresce um quarto mais
 * 192, e arredonda para a classe de tamanho do alocador.
 */
export function capacidadeNova(antiga: number, precisa: number, el: Tipo): number {
  let nova = antiga;
  const dobro = antiga + antiga;
  if (precisa > dobro) nova = precisa;
  else if (antiga < 256) nova = dobro;
  else {
    while (nova < precisa) nova += (nova + 3 * 256) >> 2;
  }
  const tam = Math.max(1, tamanhoDe(el));
  const bytes = tamanhoAlocado(nova * tam, temPonteiros(el));
  return Math.floor(bytes / tam);
}

/**
 * Quanto do pedido de n bytes o programa pode usar, pelo `roundupsize` do Go
 * 1.22 em diante: a classe de tamanho, menos o cabeçalho de 8 bytes que o
 * objeto com ponteiros acima de 512 bytes carrega. É ele que faz uma fatia de
 * structs de 48 bytes crescer para 18 depois de 8, e não para 16.
 */
export function tamanhoAlocado(n: number, comPonteiros: boolean): number {
  const cabecalho = comPonteiros && n > 512 && n <= 32768 - 8 ? 8 : 0;
  return arredondarClasse(n + cabecalho) - cabecalho;
}

const CLASSES = [
  0, 8, 16, 24, 32, 48, 64, 80, 96, 112, 128, 144, 160, 176, 192, 208, 224, 240, 256, 288, 320, 352, 384, 416, 448, 480,
  512, 576, 640, 704, 768, 896, 1024, 1152, 1280, 1408, 1536, 1792, 2048, 2304, 2688, 3072, 3200, 3456, 4096, 4864, 5376,
  6144, 6528, 6784, 6912, 8192, 9472, 9728, 10240, 10880, 12288, 13568, 14336, 16384, 18432, 19072, 20480, 21760, 24576,
  27264, 28672, 32768,
];

/** O tamanho que o alocador do Go dá a um pedido de n bytes: a classe de tamanho, ou páginas de 8 KiB acima de 32 KiB. */
export function arredondarClasse(n: number): number {
  if (n <= 32768) {
    for (const c of CLASSES) if (c >= n) return c;
  }
  return Math.ceil(n / 8192) * 8192;
}

/**
 * O que a biblioteca e o alocador custam por dentro, que a conta de
 * instruções não vê: medido no Go 1.24.7, fase por fase, lendo as quatro mil
 * fichas do campori (o Scan, o Split, o Atoi, o append das fichas e o dos
 * baldes). Sem eles, carregar as fichas saía três vezes mais rápido que o Go,
 * e a comparação com o Python da CC-SI005 diria a razão errada.
 */
export const CUSTOS_DA_BIBLIOTECA_GO = {
  /** Um pedido pequeno ao alocador, o `mallocgc`. */
  pedido: 25,
  /** Cada byte de memória nova: zerar a página e, no append que cresce, copiar o que havia. */
  porByteAlocado: 0.2,
  /** Uma linha do `Scanner.Scan`, mais cada byte que ele percorre procurando o fim dela. */
  leitura: 15,
  porByteLido: 0.5,
  /** Cada pedaço que o `strings.Split` devolve. */
  pedaco: 15,
  atoi: 6,
  /** Comparar dois textos com `==`: o `memequal` só olha os bytes quando os tamanhos batem. */
  comparacao: 4,
  porByteComparado: 1,
};

export { ehInteiro, ehSemSinal };
