import type { ExecutorGo, Rotina } from './goExecucao';
import { nativosDaWeb, globalDaWeb, escreverNoWriter, type AjudantesDaWeb } from './goNativosWeb';
import { subjacente, ehInteiro, ehFlutuante, ehTexto, ehInterface, ehSemSinal, identicos, faltaParaImplementar, type Tipo } from './goTipos';
import {
  CUSTOS_DA_BIBLIOTECA_GO, zero, copiar, bytesDe, textoDeBytes, formatarV, nomeDoTipoRuntime, textoDoFloat, iguais, ajustarInteiro, textoDoInteiro,
  type Valor, type Caixa, type Fatia, type Ptr, type Struct, type Funcao, type Canal, type Celula,
} from './goValores';

/**
 * As funções da biblioteca do Go que não estão escritas em Go no simulador:
 * as que o Go escreve em assembly, as que falam com o sistema (a tela, os
 * arquivos, o relógio) e as que mexem no escalonador (o `Wait`, o `Lock`, o
 * `Sleep`). Cada uma é chamada pelo nome que a declaração dela tem em
 * `goBiblioteca.ts`, e as que podem esperar são geradores.
 *
 * As mensagens são as da biblioteca de verdade: `strconv.Atoi: parsing "12a":
 * invalid syntax`, `open dados.txt: no such file or directory`, e o
 * `%!d(string=x)` do `fmt` quando o verbo não serve para o valor.
 */

export type ContextoNativo = ExecutorGo;

type Ger<T> = Generator<'pausa' | 'bloqueia', T, unknown>;
type Nativo = (x: ExecutorGo, args: Valor[], recv?: Valor) => Valor[] | Ger<Valor[]>;

const txt = (v: Valor) => v as string;
const num = (v: Valor) => v as number;

/**
 * Os pedaços que a biblioteca do Go devolve sem copiar: eles apontam para
 * dentro do texto de origem, e guardar um deles guarda o texto inteiro. A
 * medida do heap precisa saber disso (`OrigensDeTexto`, em `goHeap.ts`).
 */
function pedacos(x: ExecutorGo, origem: string, partes: string[]): string[] {
  x.origens.registrar(origem, partes);
  if (partes.length > 1) x.gastar(CUSTOS_DA_BIBLIOTECA_GO.pedido + CUSTOS_DA_BIBLIOTECA_GO.pedaco * partes.length + CUSTOS_DA_BIBLIOTECA_GO.porByteLido * origem.length);
  return partes;
}

function itensDe(v: Valor): Valor[] {
  const f = v as Fatia | null;
  if (!f) return [];
  const r: Valor[] = [];
  for (let i = 0; i < f.len; i++) r.push(f.base[f.ini + i].v);
  return r;
}

function fatiaDe(vs: Valor[]): Fatia {
  return { k: 'fatia', base: vs.map(v => ({ v })), ini: 0, len: vs.length, cap: vs.length };
}

function bytesComoFatia(s: string): Fatia {
  return fatiaDe(Array.from(bytesDe(s)));
}

function textoDaFatiaDeBytes(v: Valor): string {
  return textoDeBytes(itensDe(v) as number[]);
}

function struct(x: ExecutorGo, pacote: string, nome: string, valores: Valor[]): Struct {
  const s = zero(x.tipoDaBiblioteca(pacote, nome)) as Struct;
  valores.forEach((v, i) => { s.c[i].v = v; });
  return s;
}

/** Um erro da biblioteca: o valor dentro da interface `error`, com o tipo dinâmico de verdade. */
function erroDe(x: ExecutorGo, pacote: string, nome: string, valores: Valor[]): Caixa {
  const t = x.tipoDaBiblioteca(pacote, nome);
  return { k: 'caixa', t: { k: 'ptr', el: t }, v: { k: 'ptr', c: { v: struct(x, pacote, nome, valores) } } };
}

export function novoErro(x: ExecutorGo, msg: string): Caixa {
  return erroDe(x, 'errors', 'errorString', [msg]);
}

function textoDoErro(x: ExecutorGo, e: Valor): string {
  const c = e as Caixa;
  return formatarV(x, c, ANY_);
}

const ANY_: Tipo = { k: 'interface', metodos: new Map(), nome: 'any' };

function globalDoPacote(x: ExecutorGo, pacote: string, nome: string): Celula {
  const p = x.pacotes.find(q => q.caminho === pacote)!;
  const o = p.escopo.nomes.get(nome) as Parameters<ExecutorGo['celulaDe']>[0];
  return x.celulaDe(o);
}

// ---------- o fmt ----------

interface Bandeiras { mais: boolean; menos: boolean; zero: boolean; espaco: boolean; cerquilha: boolean; largura: number | null; precisao: number | null }

function preencher(s: string, b: Bandeiras, numero: boolean): string {
  if (b.largura === null) return s;
  const n = Array.from(s).length;
  if (n >= b.largura) return s;
  const falta = b.largura - n;
  if (b.menos) return s + ' '.repeat(falta);
  if (b.zero && numero) {
    const sinal = /^[+-]/.test(s) ? s[0] : '';
    return sinal + '0'.repeat(falta) + s.slice(sinal.length);
  }
  return ' '.repeat(falta) + s;
}

function verboErrado(x: ExecutorGo, verbo: string, a: Caixa | null): string {
  if (a === null) return `%!${verbo}(<nil>)`;
  return `%!${verbo}(${nomeDoTipoRuntime(a.t)}=${formatarV(x, a.v, a.t)})`;
}

function aspas(s: string): string {
  let r = '"';
  for (const ch of s) {
    const c = ch.codePointAt(0)!;
    if (ch === '"') r += '\\"';
    else if (ch === '\\') r += '\\\\';
    else if (ch === '\n') r += '\\n';
    else if (ch === '\t') r += '\\t';
    else if (ch === '\r') r += '\\r';
    else if (c < 0x20 || c === 0x7f) r += `\\x${c.toString(16).padStart(2, '0')}`;
    else r += ch;
  }
  return r + '"';
}

function formatarVerbo(x: ExecutorGo, verbo: string, b: Bandeiras, arg: Caixa | null): string {
  if (verbo === 'v') {
    if (arg === null) return preencher('<nil>', b, false);
    if (b.cerquilha) return preencher(formatarV(x, arg.v, arg.t, true), b, false);
    return preencher(formatarV(x, arg.v, arg.t, b.mais), b, ehNumeroBasico(arg.t));
  }
  if (verbo === 'T') return preencher(arg === null ? '<nil>' : nomeDoTipoRuntime(arg.t), b, false);
  if (arg === null) return `%!${verbo}(<nil>)`;
  return preencher(formatarBasico(x, verbo, b, arg.v, arg.t, arg), b, 'dfeEgGxXobc'.includes(verbo) && ehNumeroBasico(arg.t));
}

function ehNumeroBasico(t: Tipo): boolean {
  return ehInteiro(t) || ehFlutuante(t);
}

function formatarBasico(x: ExecutorGo, verbo: string, b: Bandeiras, v: Valor, t: Tipo, caixa: Caixa | null): string {
  const s = subjacente(t);
  const errado = () => verboErrado(x, verbo, caixa ?? { k: 'caixa', t, v });
  // erro e Stringer respondem a %s e %q
  if ((verbo === 's' || verbo === 'q') && !ehTexto(s) && !(s.k === 'slice' && s.el.k === 'basico' && s.el.nome === 'uint8')) {
    const temMetodo = formatarV(x, v, t);
    const ms = (t.k === 'nomeado' || t.k === 'ptr');
    if (ms && temMetodo !== formatarV(x, v, t, false, true, 'd')) return verbo === 'q' ? aspas(temMetodo) : temMetodo;
  }
  if (s.k === 'slice' || s.k === 'array') {
    if ((verbo === 's' || verbo === 'q' || verbo === 'x') && s.el.k === 'basico' && s.el.nome === 'uint8') {
      const str = textoDaFatiaDeBytes(s.k === 'array' ? fatiaDe((v as { c: Celula[] }).c.map(c => c.v)) : v);
      return formatarBasico(x, verbo, b, str, { k: 'basico', nome: 'string' }, null);
    }
    const itens = s.k === 'array' ? (v as { c: Celula[] }).c.map(c => c.v) : itensDe(v);
    return `[${itens.map(i => formatarBasico(x, verbo, { ...b, largura: null }, i, s.el, null)).join(' ')}]`;
  }
  if (s.k === 'struct') return `{${s.campos.map((c, i) => formatarBasico(x, verbo, { ...b, largura: null }, (v as Struct).c[i].v, c.tipo, null)).join(' ')}}`;
  if (s.k === 'ptr' && verbo === 'p') return x.enderecoDe((v as Ptr).c);
  if (s.k === 'map') {
    const m = v as { m: Map<string, { chave: Valor; c: Celula }> } | null;
    if (!m) return 'map[]';
    return `map[${[...m.m.values()].map(e => `${formatarBasico(x, verbo, { ...b, largura: null }, e.chave, s.chave, null)}:${formatarBasico(x, verbo, { ...b, largura: null }, e.c.v, s.val, null)}`).join(' ')}]`;
  }
  if (ehInterface(t)) {
    if (v === null) return `%!${verbo}(<nil>)`;
    const c = v as Caixa;
    return formatarBasico(x, verbo, b, c.v, c.t, c);
  }
  if (s.k !== 'basico') return errado();
  const n = s.nome;
  if (n === 'bool') return verbo === 't' ? String(v) : errado();
  if (n === 'string') {
    const str = v as string;
    switch (verbo) {
      case 's': return b.precisao !== null ? Array.from(str).slice(0, b.precisao).join('') : str;
      case 'q': return aspas(str);
      case 'x': return Array.from(bytesDe(str)).map(c => c.toString(16).padStart(2, '0')).join(b.espaco ? ' ' : '');
      case 'X': return Array.from(bytesDe(str)).map(c => c.toString(16).padStart(2, '0').toUpperCase()).join('');
      default: return errado();
    }
  }
  if (ehInteiro(s)) {
    const i = v as number;
    const sinal = (r: string) => (i >= 0 && b.mais ? '+' + r : i >= 0 && b.espaco ? ' ' + r : r);
    switch (verbo) {
      case 'd': return sinal(textoDoInteiro(i));
      case 'x': return sinal((i < 0 ? '-' : '') + (b.cerquilha ? '0x' : '') + Math.abs(i).toString(16));
      case 'X': return sinal((i < 0 ? '-' : '') + (b.cerquilha ? '0X' : '') + Math.abs(i).toString(16).toUpperCase());
      case 'o': return sinal((i < 0 ? '-' : '') + Math.abs(i).toString(8));
      case 'b': return sinal((i < 0 ? '-' : '') + Math.abs(i).toString(2));
      case 'c': return String.fromCodePoint(i);
      case 'q': return `'${String.fromCodePoint(i).replace(/'/g, "\\'")}'`;
      case 'U': return 'U+' + i.toString(16).toUpperCase().padStart(4, '0');
      case 'f': case 'e': case 'g': return errado();
      default: return errado();
    }
  }
  if (ehFlutuante(s)) {
    const f = v as number;
    const bits = n === 'float32' ? 32 : 64;
    let r: string;
    switch (verbo) {
      case 'f': case 'F': r = textoDoFloat(f, bits, 'f', b.precisao ?? 6); break;
      case 'e': case 'E': r = textoDoFloat(f, bits, verbo, b.precisao ?? 6); break;
      case 'g': case 'G': r = textoDoFloat(f, bits, verbo, b.precisao ?? -1); break;
      default: return errado();
    }
    if (f >= 0 && b.mais) r = '+' + r;
    else if (f >= 0 && b.espaco) r = ' ' + r;
    return r;
  }
  return errado();
}

/** O coração do Printf: lê o formato e consome os argumentos. */
export function sprintf(x: ExecutorGo, formato: string, args: Valor[]): string {
  let r = '';
  let a = 0;
  const letras = Array.from(formato);
  for (let i = 0; i < letras.length; i++) {
    const c = letras[i];
    if (c !== '%') { r += c; continue; }
    i++;
    if (i >= letras.length) { r += '%!(NOVERB)'; break; }
    const b: Bandeiras = { mais: false, menos: false, zero: false, espaco: false, cerquilha: false, largura: null, precisao: null };
    for (; i < letras.length; i++) {
      const f = letras[i];
      if (f === '+') b.mais = true;
      else if (f === '-') b.menos = true;
      else if (f === '0') b.zero = true;
      else if (f === ' ') b.espaco = true;
      else if (f === '#') b.cerquilha = true;
      else break;
    }
    if (letras[i] === '*') { b.largura = (args[a++] as Caixa | null)?.v as number ?? 0; i++; }
    else { let w = ''; while (/\d/.test(letras[i] ?? '')) w += letras[i++]; if (w) b.largura = Number(w); }
    if (letras[i] === '.') {
      i++;
      if (letras[i] === '*') { b.precisao = (args[a++] as Caixa | null)?.v as number ?? 0; i++; }
      else { let p = ''; while (/\d/.test(letras[i] ?? '')) p += letras[i++]; b.precisao = p ? Number(p) : 0; }
    }
    const verbo = letras[i];
    if (verbo === undefined) { r += '%!(NOVERB)'; break; }
    if (verbo === '%') { r += '%'; continue; }
    if (a >= args.length) { r += `%!${verbo}(MISSING)`; continue; }
    const arg = args[a++] as Caixa | null;
    r += formatarVerbo(x, verbo === 'w' ? 'v' : verbo, b, arg);
  }
  if (a < args.length) {
    r += `%!(EXTRA ${args.slice(a).map(v => { const c = v as Caixa | null; return c === null ? '<nil>' : `${nomeDoTipoRuntime(c.t)}=${formatarV(x, c.v, c.t)}`; }).join(', ')})`;
  }
  return r;
}

function sprint(x: ExecutorGo, args: Valor[], linha: boolean): string {
  let r = '';
  args.forEach((v, i) => {
    const c = v as Caixa | null;
    if (i > 0) {
      const ehTxt = (k: Caixa | null) => k !== null && ehTexto(k.t) && k.t.k === 'basico';
      if (linha || (!ehTxt(c) && !ehTxt(args[i - 1] as Caixa | null))) r += ' ';
    }
    r += formatarV(x, c, ANY_);
  });
  return linha ? r + '\n' : r;
}

function escreverNoArquivo(x: ExecutorGo, f: Valor, texto: string) {
  const arq = (f as Caixa | null)?.v ?? f;
  const st = (arq as Ptr | null)?.c.v as Struct | undefined;
  const nome = st ? (st.c[0].v as string) : '/dev/stdout';
  if (nome === '/dev/stdout') x.escrever('saida', texto);
  else if (nome === '/dev/stderr') x.escrever('erro', texto);
  else if (st && (arq as Ptr).c.v && (f as Caixa | null)?.t?.k === 'ptr' && ((f as Caixa).t as { el: Tipo }).el.k === 'nomeado' && (((f as Caixa).t as { el: { nome: string } }).el.nome === 'Builder')) {
    // um strings.Builder usado como io.Writer
    st.c[0].v = txt(st.c[0].v) + texto;
  } else x.arquivos[nome] = (x.arquivos[nome] ?? '') + texto;
}

// ---------- strconv ----------

function erroDeNumero(x: ExecutorGo, func: string, s: string, faixa = false): Caixa {
  const errs = globalDoPacote(x, 'strconv', faixa ? 'ErrRange' : 'ErrSyntax').v;
  return erroDe(x, 'strconv', 'NumError', [func, s, errs]);
}

function inteiroDoTexto(s: string, base: number): number | null {
  let t = s;
  let neg = false;
  if (t.startsWith('+') || t.startsWith('-')) { neg = t[0] === '-'; t = t.slice(1); }
  let b = base;
  if (b === 0) {
    if (/^0[xX]/.test(t)) { b = 16; t = t.slice(2); }
    else if (/^0[bB]/.test(t)) { b = 2; t = t.slice(2); }
    else if (/^0[oO]/.test(t)) { b = 8; t = t.slice(2); }
    else if (/^0\d/.test(t)) { b = 8; t = t.slice(1); }
    else b = 10;
    t = t.replace(/_/g, '');
  }
  const digitos = '0123456789abcdefghijklmnopqrstuvwxyz'.slice(0, b);
  if (!t || ![...t.toLowerCase()].every(c => digitos.includes(c))) return null;
  const n = parseInt(t, b);
  return neg ? -n : n;
}

function textoDoFloatFormatado(f: number, verbo: string, prec: number, bits: number): string {
  if (prec < 0 && (verbo === 'f' || verbo === 'e')) {
    // a precisão -1 é a mais curta que volta ao mesmo número
    const curto = bits === 32 ? Number(Math.fround(f).toPrecision(9)) : f;
    if (verbo === 'e') return textoDoFloat(curto, bits, 'e', Math.max(0, curto.toExponential().replace(/e.*$/, '').replace('.', '').length - 1));
    if (Number.isInteger(curto) || !/e/.test(String(curto))) return String(curto).replace(/^-0$/, '0');
    return curto.toFixed(20).replace(/0+$/, '').replace(/\.$/, '');
  }
  return textoDoFloat(f, bits, verbo, prec);
}

// ---------- time ----------

function textoDaDuracao(d: number): string {
  if (d === 0) return '0s';
  const neg = d < 0;
  let u = BigInt(Math.abs(Math.trunc(d)));
  const frac = (v: bigint, prec: number): [string, bigint] => {
    let s = '';
    let imprimiu = false;
    for (let i = 0; i < prec; i++) {
      const digito = v % 10n;
      imprimiu = imprimiu || digito !== 0n;
      if (imprimiu) s = digito.toString() + s;
      v /= 10n;
    }
    if (imprimiu) s = '.' + s;
    return [s, v];
  };
  let r: string;
  if (u < 1000000000n) {
    let prec: number;
    let unidade: string;
    if (u < 1000n) { prec = 0; unidade = 'ns'; }
    else if (u < 1000000n) { prec = 3; unidade = 'µs'; }
    else { prec = 6; unidade = 'ms'; }
    const [f, resto] = frac(u, prec);
    r = resto.toString() + f + unidade;
  } else {
    const [f, segundos] = frac(u, 9);
    u = segundos;
    r = (u % 60n).toString() + f + 's';
    u /= 60n;
    if (u > 0n) {
      r = (u % 60n).toString() + 'm' + r;
      u /= 60n;
      if (u > 0n) r = u.toString() + 'h' + r;
    }
  }
  return neg ? '-' + r : r;
}

// ---------- sync ----------

interface EstadoDoGrupo { n: number; esperando: Rotina[]; vc?: Map<number, number> }
interface EstadoDaTrava { trancada: boolean; fila: Rotina[]; vc?: Map<number, number>; leitores: number }

function estado<T>(recv: Valor, inicial: () => T): T {
  const p = recv as Ptr;
  const s = p.c.v as Struct;
  return (s.nativo ??= inicial()) as T;
}

function* travar(x: ExecutorGo, recv: Valor, motivo: string): Ger<Valor[]> {
  const t = estado<EstadoDaTrava>(recv, () => ({ trancada: false, fila: [], leitores: 0 }));
  if (!t.trancada) {
    t.trancada = true;
    x.sincronizarDe(t.vc);
    return [];
  }
  t.fila.push(x.atual);
  yield* x.esperar(motivo);
  x.sincronizarDe(t.vc);
  return [];
}

function destravar(x: ExecutorGo, recv: Valor): Valor[] {
  const t = estado<EstadoDaTrava>(recv, () => ({ trancada: false, fila: [], leitores: 0 }));
  if (!t.trancada) x.fatal('fatal error: sync: unlock of unlocked mutex\n');
  if (x.corrida) t.vc = x.juntarRelogio(t.vc, x.sincronizarPara());
  const proxima = t.fila.shift();
  if (proxima) x.acordar(proxima);
  else t.trancada = false;
  return [];
}

// ---------- os, bufio, flag ----------

function erroDeCaminho(x: ExecutorGo, op: string, caminho: string): Caixa {
  return erroDe(x, 'io/fs', 'PathError', [op, caminho, novoErro(x, 'no such file or directory')]);
}

/**
 * O Read de quem guarda um texto inteiro (o strings.Reader, o arquivo): copia
 * o que couber na fatia a partir de onde parou, e o io.EOF quando acabou.
 * Da entrada, cada chamada lê uma linha nova.
 */
function lerBytes(x: ExecutorGo, destino: Valor, st: Struct, texto: string, daEntrada: boolean): Valor[] {
  const f = destino as Fatia | null;
  const e = (st.nativo ??= { pos: 0, pendente: [] as number[] }) as { pos: number; pendente: number[] };
  let fonte: number[];
  if (daEntrada) {
    fonte = [...e.pendente, ...bytesDe(texto)];
    if (!fonte.length) return [0, globalDoPacote(x, 'io', 'EOF').v];
  } else {
    const b = bytesDe(texto);
    if (e.pos >= b.length) return [0, globalDoPacote(x, 'io', 'EOF').v];
    fonte = Array.from(b.subarray(e.pos));
  }
  const n = Math.min(f ? f.len : 0, fonte.length);
  for (let i = 0; i < n; i++) f!.base[f!.ini + i].v = fonte[i];
  if (daEntrada) e.pendente = fonte.slice(n); else e.pos += n;
  return [n, null];
}

/** O time.Format com o layout de referência do Go (2006-01-02 15:04:05), no fuso de Brasília. */
export function formatarData(ns: number, layout: string): string {
  const d = new Date(Math.floor(ns / 1e6) - 3 * 3600 * 1000);
  const p = (n: number, w = 2) => String(n).padStart(w, '0');
  const meses = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const dias = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const h = d.getUTCHours();
  const fracao = String(ns % 1e9).padStart(9, '0');
  const fichas: [string, () => string][] = [
    ['2006', () => String(d.getUTCFullYear())], ['January', () => meses[d.getUTCMonth()]], ['Monday', () => dias[d.getUTCDay()]],
    ['Jan', () => meses[d.getUTCMonth()].slice(0, 3)], ['Mon', () => dias[d.getUTCDay()].slice(0, 3)], ['MST', () => '-03'],
    ['Z07:00', () => '-03:00'], ['-07:00', () => '-03:00'], ['-0700', () => '-0300'], ['.000000000', () => `.${fracao}`],
    ['.000000', () => `.${fracao.slice(0, 6)}`], ['.000', () => `.${fracao.slice(0, 3)}`], ['01', () => p(d.getUTCMonth() + 1)],
    ['02', () => p(d.getUTCDate())], ['_2', () => String(d.getUTCDate()).padStart(2, ' ')], ['15', () => p(h)], ['03', () => p(h % 12 || 12)],
    ['04', () => p(d.getUTCMinutes())], ['05', () => p(d.getUTCSeconds())], ['06', () => p(d.getUTCFullYear() % 100)],
    ['PM', () => (h >= 12 ? 'PM' : 'AM')], ['pm', () => (h >= 12 ? 'pm' : 'am')], ['1', () => String(d.getUTCMonth() + 1)],
    ['2', () => String(d.getUTCDate())], ['3', () => String(h % 12 || 12)], ['4', () => String(d.getUTCMinutes())], ['5', () => String(d.getUTCSeconds())],
  ];
  let r = '';
  for (let i = 0; i < layout.length;) {
    const f = fichas.find(([k]) => layout.startsWith(k, i));
    if (f) { r += f[1](); i += f[0].length; } else r += layout[i++];
  }
  return r;
}

function novoArquivo(x: ExecutorGo, nome: string): Ptr {
  return { k: 'ptr', c: { v: struct(x, 'os', 'File', [nome]) } };
}

interface EstadoDoLeitor { linhas?: string[]; texto?: string; atual: string; fim: boolean; vindoDe: 'entrada' | 'texto' }

function leitorDe(x: ExecutorGo, r: Valor): EstadoDoLeitor {
  const cx = r as Caixa | null;
  const alvo = cx?.v as Ptr | null;
  const st = alvo?.c.v as Struct | undefined;
  if (st && cx && cx.t.k === 'ptr' && cx.t.el.k === 'nomeado' && cx.t.el.nome === 'Reader' && cx.t.el.pacote === 'strings') {
    return { texto: st.c[0].v as string, atual: '', fim: false, vindoDe: 'texto' };
  }
  // um arquivo aberto com os.Open se lê do que está gravado nele, e não do teclado
  if (st && cx && cx.t.k === 'ptr' && cx.t.el.k === 'nomeado' && cx.t.el.nome === 'File' && cx.t.el.pacote === 'os' && st.c[0].v !== '/dev/stdin') {
    return { texto: x.arquivos[st.c[0].v as string] ?? '', atual: '', fim: false, vindoDe: 'texto' };
  }
  void x;
  return { atual: '', fim: false, vindoDe: 'entrada' };
}

function proximaLinha(x: ExecutorGo, e: EstadoDoLeitor): string | null {
  if (e.vindoDe === 'entrada') return x.lerEntrada();
  if (!e.texto) return null;
  const i = e.texto.indexOf('\n');
  const l = i < 0 ? e.texto : e.texto.slice(0, i + 1);
  e.texto = e.texto.slice(l.length);
  return l;
}

interface Bandeira { nome: string; tipo: 'int' | 'string' | 'bool' | 'float64' | 'duration'; padrao: Valor; uso: string; c: Celula }
interface EstadoDasBandeiras { lista: Bandeira[]; resto: string[]; lidas: boolean }

function bandeiras(x: ExecutorGo): EstadoDasBandeiras {
  const ex = x as unknown as { bandeiras?: EstadoDasBandeiras };
  return (ex.bandeiras ??= { lista: [], resto: [], lidas: false });
}

function novaBandeira(x: ExecutorGo, tipo: Bandeira['tipo'], args: Valor[]): Valor[] {
  const c: Celula = { v: args[1] };
  bandeiras(x).lista.push({ nome: txt(args[0]), tipo, padrao: args[1], uso: txt(args[2]), c });
  return [{ k: 'ptr', c }];
}

function textoDoUso(x: ExecutorGo): string {
  const lista = [...bandeiras(x).lista].sort((a, b) => (a.nome < b.nome ? -1 : 1));
  let s = `Usage of ${x.programa}:\n`;
  for (const f of lista) {
    const nomeTipo = f.tipo === 'bool' ? '' : ` ${f.tipo === 'float64' ? 'float' : f.tipo}`;
    s += `  -${f.nome}${nomeTipo}\n    \t${f.uso}`;
    const zeroDoTipo = f.tipo === 'string' ? '' : f.tipo === 'bool' ? false : 0;
    if (f.padrao !== zeroDoTipo) s += f.tipo === 'string' ? ` (default ${JSON.stringify(f.padrao)})` : ` (default ${f.padrao})`;
    s += '\n';
  }
  return s;
}

function lerBandeiras(x: ExecutorGo): Valor[] {
  const e = bandeiras(x);
  e.lidas = true;
  const args = [...x.args];
  while (args.length) {
    const a = args[0];
    if (a === '--') { args.shift(); break; }
    if (!a.startsWith('-') || a === '-') break;
    args.shift();
    const corpo = a.replace(/^--?/, '');
    const [nome, valorDireto] = corpo.includes('=') ? [corpo.slice(0, corpo.indexOf('=')), corpo.slice(corpo.indexOf('=') + 1)] : [corpo, undefined];
    if (nome === 'h' || nome === 'help') {
      x.escrever('erro', textoDoUso(x));
      x.sair(0);
    }
    const f = e.lista.find(b => b.nome === nome);
    if (!f) {
      x.escrever('erro', `flag provided but not defined: -${nome}\n${textoDoUso(x)}`);
      x.sair(2);
    }
    let valor = valorDireto;
    if (f!.tipo === 'bool') {
      if (valor === undefined) valor = 'true';
    } else if (valor === undefined) {
      if (!args.length) { x.escrever('erro', `flag needs an argument: -${nome}\n${textoDoUso(x)}`); x.sair(2); }
      valor = args.shift();
    }
    const ruim = () => { x.escrever('erro', `invalid value "${valor}" for flag -${nome}: parse error\n${textoDoUso(x)}`); x.sair(2); };
    switch (f!.tipo) {
      case 'int': { const n = inteiroDoTexto(valor!, 0); if (n === null) ruim(); f!.c.v = n; break; }
      case 'float64': { const n = Number(valor); if (!valor || Number.isNaN(n)) ruim(); f!.c.v = n; break; }
      case 'bool': { if (!/^(1|0|t|f|T|F|true|false|TRUE|FALSE|True|False)$/.test(valor!)) ruim(); f!.c.v = /^(1|t|T|true|TRUE|True)$/.test(valor!); break; }
      default: f!.c.v = valor!;
    }
  }
  e.resto = args;
  return [];
}

// ---------- ordenar ----------

function ordenarCelulas(f: Fatia | null, cmp: (a: Valor, b: Valor) => number) {
  if (!f) return;
  const vals = itensDe(f).sort(cmp);
  vals.forEach((v, i) => { f.base[f.ini + i].v = v; });
}

function* ordenarComMenor(x: ExecutorGo, alvo: Valor, menor: Valor): Ger<Valor[]> {
  const f = (alvo as Caixa).v as Fatia | null;
  if (!f) return [];
  const fn = menor as Funcao;
  const n = f.len;
  // inserção: estável, e só compara por índice, que é o que a função de quem estuda recebe
  for (let i = 1; i < n; i++) {
    for (let j = i; j > 0; j--) {
      const r = yield* x.chamar(fn, [j, j - 1]);
      if (!r[0]) break;
      const a = f.base[f.ini + j];
      const b = f.base[f.ini + j - 1];
      const t = a.v; a.v = b.v; b.v = t;
    }
  }
  return [];
}

// ---------- a tabela ----------

const AJUDANTES: AjudantesDaWeb = {
  itensDe, fatiaDe, bytesComoFatia, textoDaFatiaDeBytes, struct, erroDe, novoErro, globalDoPacote,
  sprint: (x, args, linha) => sprint(x, args, linha), sprintf: (x, f, args) => sprintf(x, f, args),
};

const funcoes: Record<string, Nativo> = {
  // errors
  'errors.New': (x, a) => [novoErro(x, txt(a[0]))],
  'errors.(*errorString).Error': (_x, _a, r) => [((r as Ptr).c.v as Struct).c[0].v],
  'errors.Unwrap': (x, a) => [desembrulhar(x, a[0])],
  'errors.Is': (x, a) => {
    for (let e: Valor = a[0]; e !== null; e = desembrulhar(x, e)) if (iguais(e, a[1])) return [true];
    return [a[0] === null && a[1] === null];
  },
  'errors.As': (x, a) => {
    const alvo = a[1] as Caixa;
    const p = alvo.v as Ptr;
    const t = (alvo.t as { el: Tipo }).el;
    for (let e: Valor = a[0]; e !== null; e = desembrulhar(x, e)) {
      const c = e as Caixa;
      if (ehInterface(t) ? !faltaParaImplementar(c.t, t) : identicos(c.t, t)) { p.c.v = ehInterface(t) ? c : copiar(c.v); return [true]; }
    }
    return [false];
  },
  'errors.Join': (x, a) => {
    const errs = itensDe(a[0]).filter(e => e !== null);
    if (!errs.length) return [null];
    return [novoErro(x, errs.map(e => textoDoErro(x, e)).join('\n'))];
  },

  // fmt
  'fmt.Println': (x, a) => { const s = sprint(x, itensDe(a[0]), true); x.escrever('saida', s); x.gastar(400); return [bytesDe(s).length, null]; },
  'fmt.Print': (x, a) => { const s = sprint(x, itensDe(a[0]), false); x.escrever('saida', s); x.gastar(400); return [bytesDe(s).length, null]; },
  'fmt.Printf': (x, a) => { const s = sprintf(x, txt(a[0]), itensDe(a[1])); x.escrever('saida', s); x.gastar(400); return [bytesDe(s).length, null]; },
  'fmt.Sprintf': (x, a) => [sprintf(x, txt(a[0]), itensDe(a[1]))],
  'fmt.Sprint': (x, a) => [sprint(x, itensDe(a[0]), false)],
  'fmt.Sprintln': (x, a) => [sprint(x, itensDe(a[0]), true)],
  'fmt.Fprintln': function* (x, a) { return yield* escreverNoWriter(x, AJUDANTES, a[0], sprint(x, itensDe(a[1]), true), (w, t) => escreverNoArquivo(x, w, t)); },
  'fmt.Fprint': function* (x, a) { return yield* escreverNoWriter(x, AJUDANTES, a[0], sprint(x, itensDe(a[1]), false), (w, t) => escreverNoArquivo(x, w, t)); },
  'fmt.Fprintf': function* (x, a) { return yield* escreverNoWriter(x, AJUDANTES, a[0], sprintf(x, txt(a[1]), itensDe(a[2])), (w, t) => escreverNoArquivo(x, w, t)); },
  'fmt.Errorf': (x, a) => {
    const args = itensDe(a[1]);
    const msg = sprintf(x, txt(a[0]), args);
    const w = txt(a[0]).match(/%w/g);
    if (!w) return [novoErro(x, msg)];
    // o %w guarda o erro de dentro, que é o que errors.Is e errors.Unwrap acham depois
    let idx = 0;
    let achado: Valor = null;
    const re = /%[-+# 0]*(\d+|\*)?(\.(\d+|\*))?([a-zA-Z%])/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(txt(a[0])))) {
      if (m[4] === '%') continue;
      if (m[4] === 'w') { achado = args[idx] ?? null; break; }
      idx++;
    }
    return [erroDe(x, 'fmt', 'wrapError', [msg, achado])];
  },
  'fmt.(*wrapError).Error': (_x, _a, r) => [((r as Ptr).c.v as Struct).c[0].v],
  'fmt.(*wrapError).Unwrap': (_x, _a, r) => [((r as Ptr).c.v as Struct).c[1].v],
  'fmt.Scan': (x, a) => lerParaPonteiros(x, itensDe(a[0]), false),
  'fmt.Scanln': (x, a) => lerParaPonteiros(x, itensDe(a[0]), true),
  'fmt.Sscan': (x, a) => {
    const partes = txt(a[0]).trim().split(/\s+/);
    const alvos = itensDe(a[1]);
    let n = 0;
    for (const alvo of alvos) { const p = partes[n]; if (p === undefined) break; if (!guardarLido(x, alvo, p)) break; n++; }
    return [n, n < alvos.length ? novoErro(x, 'unexpected EOF') : null];
  },
  'fmt.Sscanf': (x, a) => {
    const partes = txt(a[0]).trim().split(/\s+/);
    const alvos = itensDe(a[2]);
    let n = 0;
    for (const alvo of alvos) { const p = partes[n]; if (p === undefined) break; if (!guardarLido(x, alvo, p)) break; n++; }
    return [n, n < alvos.length ? novoErro(x, 'unexpected EOF') : null];
  },

  // io/fs
  'fs.(*PathError).Error': (x, _a, r) => {
    const s = (r as Ptr).c.v as Struct;
    return [`${s.c[0].v} ${s.c[1].v}: ${textoDoErro(x, s.c[2].v)}`];
  },

  // os
  'os.Exit': (x, a) => x.sair(num(a[0])),
  'os.Getenv': (x, a) => [x.ambiente[txt(a[0])] ?? ''],
  'os.Setenv': (x, a) => { x.ambiente[txt(a[0])] = txt(a[1]); return [null]; },
  'os.ReadFile': (x, a) => {
    const n = txt(a[0]);
    if (!(n in x.arquivos)) return [null, erroDeCaminho(x, 'open', n)];
    return [bytesComoFatia(x.arquivos[n]), null];
  },
  'os.WriteFile': (x, a) => { x.arquivos[txt(a[0])] = textoDaFatiaDeBytes(a[1]); return [null]; },
  'os.Open': (x, a) => {
    const n = txt(a[0]);
    if (!(n in x.arquivos)) return [null, erroDeCaminho(x, 'open', n)];
    return [novoArquivo(x, n), null];
  },
  'os.Create': (x, a) => { x.arquivos[txt(a[0])] = ''; return [novoArquivo(x, txt(a[0])), null]; },
  'os.Remove': (x, a) => {
    const n = txt(a[0]);
    if (!(n in x.arquivos)) return [erroDeCaminho(x, 'remove', n)];
    delete x.arquivos[n];
    return [null];
  },
  'os.(*File).Write': (x, a, r) => { const s = textoDaFatiaDeBytes(a[0]); escreverNoArquivo(x, r!, s); return [bytesDe(s).length, null]; },
  'os.(*File).WriteString': (x, a, r) => { escreverNoArquivo(x, r!, txt(a[0])); return [bytesDe(txt(a[0])).length, null]; },
  'os.(*File).Close': () => [null],
  'os.(*File).Name': (_x, _a, r) => [((r as Ptr).c.v as Struct).c[0].v],
  'os.(*File).Read': (x, a, r) => {
    const st = (r as Ptr).c.v as Struct;
    const nome = st.c[0].v as string;
    if (nome === '/dev/stdin') {
      const l = x.lerEntrada();
      return lerBytes(x, a[0], st, l ?? '', true);
    }
    return lerBytes(x, a[0], st, x.arquivos[nome] ?? '', false);
  },

  // strings
  'strings.Contains': (_x, a) => [txt(a[0]).includes(txt(a[1]))],
  'strings.ContainsRune': (_x, a) => [txt(a[0]).includes(String.fromCodePoint(num(a[1])))],
  'strings.HasPrefix': (_x, a) => [txt(a[0]).startsWith(txt(a[1]))],
  'strings.HasSuffix': (_x, a) => [txt(a[0]).endsWith(txt(a[1]))],
  'strings.Index': (_x, a) => { const i = txt(a[0]).indexOf(txt(a[1])); return [i < 0 ? -1 : bytesDe(txt(a[0]).slice(0, i)).length]; },
  'strings.LastIndex': (_x, a) => { const i = txt(a[0]).lastIndexOf(txt(a[1])); return [i < 0 ? -1 : bytesDe(txt(a[0]).slice(0, i)).length]; },
  'strings.Split': (x, a) => {
    const s = txt(a[0]), sep = txt(a[1]);
    return [fatiaDe(pedacos(x, s, sep === '' ? Array.from(s) : s.split(sep)))];
  },
  'strings.SplitN': (x, a) => {
    const s = txt(a[0]), sep = txt(a[1]), n = num(a[2]);
    if (n === 0) return [null];
    const partes = s.split(sep);
    if (n < 0 || partes.length <= n) return [fatiaDe(pedacos(x, s, partes))];
    return [fatiaDe(pedacos(x, s, [...partes.slice(0, n - 1), partes.slice(n - 1).join(sep)]))];
  },
  'strings.Join': (_x, a) => [itensDe(a[0]).join(txt(a[1]))],
  'strings.Fields': (x, a) => { const t = txt(a[0]).trim(); return [t ? fatiaDe(pedacos(x, txt(a[0]), t.split(/\s+/))) : fatiaDe([])]; },
  'strings.ToUpper': (_x, a) => [txt(a[0]).toUpperCase()],
  'strings.ToLower': (_x, a) => [txt(a[0]).toLowerCase()],
  'strings.TrimSpace': (x, a) => pedacos(x, txt(a[0]), [txt(a[0]).trim()]),
  'strings.Trim': (_x, a) => [aparar(txt(a[0]), txt(a[1]), true, true)],
  'strings.TrimLeft': (_x, a) => [aparar(txt(a[0]), txt(a[1]), true, false)],
  'strings.TrimRight': (_x, a) => [aparar(txt(a[0]), txt(a[1]), false, true)],
  'strings.TrimPrefix': (_x, a) => [txt(a[0]).startsWith(txt(a[1])) ? txt(a[0]).slice(txt(a[1]).length) : txt(a[0])],
  'strings.TrimSuffix': (_x, a) => [txt(a[1]) && txt(a[0]).endsWith(txt(a[1])) ? txt(a[0]).slice(0, -txt(a[1]).length) : txt(a[0])],
  'strings.Repeat': (x, a) => {
    if (num(a[1]) < 0) throw x.panicoTexto('strings: negative Repeat count');
    return [txt(a[0]).repeat(num(a[1]))];
  },
  'strings.Replace': (_x, a) => {
    let s = txt(a[0]); const velho = txt(a[1]), novo = txt(a[2]); let n = num(a[3]);
    if (n < 0) return [s.split(velho).join(novo)];
    let r = '';
    while (n-- > 0) { const i = s.indexOf(velho); if (i < 0) break; r += s.slice(0, i) + novo; s = s.slice(i + velho.length); }
    return [r + s];
  },
  'strings.ReplaceAll': (_x, a) => [txt(a[0]).split(txt(a[1])).join(txt(a[2]))],
  'strings.Count': (_x, a) => [txt(a[1]) === '' ? Array.from(txt(a[0])).length + 1 : txt(a[0]).split(txt(a[1])).length - 1],
  'strings.EqualFold': (_x, a) => [txt(a[0]).toLowerCase() === txt(a[1]).toLowerCase()],
  'strings.Title': (_x, a) => [txt(a[0]).replace(/(^|[^\p{L}])(\p{L})/gu, (_m, p, l) => p + l.toUpperCase())],
  'strings.Cut': (x, a) => {
    const i = txt(a[0]).indexOf(txt(a[1]));
    return i < 0 ? [txt(a[0]), '', false] : [...pedacos(x, txt(a[0]), [txt(a[0]).slice(0, i), txt(a[0]).slice(i + txt(a[1]).length)]), true];
  },
  'strings.NewReader': (x, a) => [{ k: 'ptr', c: { v: struct(x, 'strings', 'Reader', [a[0]]) } }],
  'strings.(*Reader).Read': (x, a, r) => {
    const st = (r as Ptr).c.v as Struct;
    return lerBytes(x, a[0], st, st.c[0].v as string, false);
  },
  'strings.(*Builder).WriteString': (_x, a, r) => { const s = (r as Ptr).c.v as Struct; s.c[0].v = txt(s.c[0].v) + txt(a[0]); return [bytesDe(txt(a[0])).length, null]; },
  'strings.(*Builder).Write': (_x, a, r) => { const s = (r as Ptr).c.v as Struct; const t = textoDaFatiaDeBytes(a[0]); s.c[0].v = txt(s.c[0].v) + t; return [bytesDe(t).length, null]; },
  'strings.(*Builder).WriteByte': (_x, a, r) => { const s = (r as Ptr).c.v as Struct; s.c[0].v = txt(s.c[0].v) + String.fromCharCode(num(a[0])); return [null]; },
  'strings.(*Builder).WriteRune': (_x, a, r) => { const s = (r as Ptr).c.v as Struct; const ch = String.fromCodePoint(num(a[0])); s.c[0].v = txt(s.c[0].v) + ch; return [bytesDe(ch).length, null]; },
  'strings.(*Builder).String': (_x, _a, r) => [((r as Ptr).c.v as Struct).c[0].v],
  'strings.(*Builder).Len': (_x, _a, r) => [bytesDe(txt(((r as Ptr).c.v as Struct).c[0].v)).length],
  'strings.(*Builder).Reset': (_x, _a, r) => { ((r as Ptr).c.v as Struct).c[0].v = ''; return []; },

  // strconv
  'strconv.Atoi': (x, a) => {
    x.gastar(CUSTOS_DA_BIBLIOTECA_GO.atoi);
    const s = txt(a[0]);
    const limpo = s;
    if (!/^[+-]?\d+$/.test(limpo)) return [0, erroDeNumero(x, 'Atoi', s)];
    const n = Number(limpo);
    if (Math.abs(n) >= 2 ** 63) return [n < 0 ? -(2 ** 63) : 2 ** 63, erroDeNumero(x, 'Atoi', s, true)];
    return [n, null];
  },
  'strconv.Itoa': (_x, a) => [String(num(a[0]))],
  'strconv.ParseInt': (x, a) => {
    const s = txt(a[0]);
    const n = inteiroDoTexto(s, num(a[1]));
    if (n === null) return [0, erroDeNumero(x, 'ParseInt', s)];
    return [n, null];
  },
  'strconv.ParseFloat': (x, a) => {
    const s = txt(a[0]);
    const t = s.replace(/_/g, '');
    if (/^[+-]?(inf|infinity)$/i.test(t)) return [t.startsWith('-') ? -Infinity : Infinity, null];
    if (/^nan$/i.test(t)) return [NaN, null];
    if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(t)) return [0, erroDeNumero(x, 'ParseFloat', s)];
    const n = num(a[1]) === 32 ? Math.fround(Number(t)) : Number(t);
    if (!Number.isFinite(n)) return [n, erroDeNumero(x, 'ParseFloat', s, true)];
    return [n, null];
  },
  'strconv.ParseBool': (x, a) => {
    const s = txt(a[0]);
    if (/^(1|t|T|TRUE|true|True)$/.test(s)) return [true, null];
    if (/^(0|f|F|FALSE|false|False)$/.test(s)) return [false, null];
    return [false, erroDeNumero(x, 'ParseBool', s)];
  },
  'strconv.FormatInt': (_x, a) => [num(a[0]).toString(num(a[1]))],
  'strconv.FormatFloat': (_x, a) => [textoDoFloatFormatado(num(a[0]), String.fromCharCode(num(a[1])), num(a[2]), num(a[3]))],
  'strconv.Quote': (_x, a) => [aspas(txt(a[0]))],
  'strconv.(*NumError).Error': (x, _a, r) => {
    const s = (r as Ptr).c.v as Struct;
    return [`strconv.${s.c[0].v}: parsing ${aspas(txt(s.c[1].v))}: ${textoDoErro(x, s.c[2].v)}`];
  },

  // time
  'time.Duration.String': (_x, _a, r) => [textoDaDuracao(num(r!))],
  'time.Duration.Seconds': (_x, _a, r) => [num(r!) / 1e9],
  'time.Duration.Minutes': (_x, _a, r) => [num(r!) / 6e10],
  'time.Duration.Milliseconds': (_x, _a, r) => [Math.trunc(num(r!) / 1e6)],
  'time.Duration.Microseconds': (_x, _a, r) => [Math.trunc(num(r!) / 1e3)],
  'time.Duration.Nanoseconds': (_x, _a, r) => [num(r!)],
  'time.Duration.Round': (_x, a, r) => { const m = num(a[0]); return [m <= 0 ? num(r!) : Math.round(num(r!) / m) * m]; },
  'time.Duration.Truncate': (_x, a, r) => { const m = num(a[0]); return [m <= 0 ? num(r!) : Math.trunc(num(r!) / m) * m]; },
  'time.Now': x => [x.agora(x.relogio + x.atual.gasto)],
  'time.Since': (x, a) => [x.relogio + x.atual.gasto + INICIO - num((a[0] as Struct).c[0].v)],
  'time.Time.Sub': (_x, a, r) => [num((r as Struct).c[0].v) - num((a[0] as Struct).c[0].v)],
  'time.Time.Unix': (_x, _a, r) => [Math.floor(num((r as Struct).c[0].v) / 1e9)],
  'time.Time.UnixNano': (_x, _a, r) => [num((r as Struct).c[0].v)],
  'time.Time.Year': (_x, _a, r) => [new Date(num((r as Struct).c[0].v) / 1e6).getUTCFullYear()],
  'time.Time.Add': (x, a, r) => { const s = x.agora(0) as Struct; s.c[0].v = num((r as Struct).c[0].v) + num(a[0]); return [s]; },
  'time.Time.Before': (_x, a, r) => [num((r as Struct).c[0].v) < num((a[0] as Struct).c[0].v)],
  'time.Time.After': (_x, a, r) => [num((r as Struct).c[0].v) > num((a[0] as Struct).c[0].v)],
  'time.Time.Format': (_x, a, r) => [formatarData(num((r as Struct).c[0].v), txt(a[0]))],
  'time.Sleep': function* (x, a) { yield* x.dormir(num(a[0])); return []; },
  'time.After': (x, a) => {
    const c = x.novoCanal(1);
    x.timers.push({ em: x.relogio + x.atual.gasto + num(a[0]), canal: c });
    return [c];
  },
  'time.Tick': (x, a) => {
    const c = x.novoCanal(1);
    x.timers.push({ em: x.relogio + x.atual.gasto + num(a[0]), canal: c, repete: num(a[0]) });
    return [c];
  },

  // sync
  'sync.(*WaitGroup).Add': (x, a, r) => {
    const g = estado<EstadoDoGrupo>(r!, () => ({ n: 0, esperando: [] }));
    g.n += num(a[0]);
    if (num(a[0]) < 0 && x.corrida) g.vc = x.juntarRelogio(g.vc, x.sincronizarPara());
    if (g.n < 0) throw x.panicoTexto('sync: negative WaitGroup counter');
    if (g.n === 0) { for (const w of g.esperando) x.acordar(w); g.esperando = []; }
    return [];
  },
  'sync.(*WaitGroup).Done': (x, _a, r) => funcoes['sync.(*WaitGroup).Add'](x, [-1], r) as Valor[],
  'sync.(*WaitGroup).Wait': function* (x, _a, r) {
    const g = estado<EstadoDoGrupo>(r!, () => ({ n: 0, esperando: [] }));
    if (g.n > 0) {
      g.esperando.push(x.atual);
      yield* x.esperar('sync.WaitGroup.Wait');
    }
    x.sincronizarDe(g.vc);
    return [];
  },
  'sync.(*Mutex).Lock': (x, _a, r) => travar(x, r!, 'sync.Mutex.Lock'),
  'sync.(*Mutex).Unlock': (x, _a, r) => destravar(x, r!),
  'sync.(*Mutex).TryLock': (x, _a, r) => {
    const t = estado<EstadoDaTrava>(r!, () => ({ trancada: false, fila: [], leitores: 0 }));
    if (t.trancada) return [false];
    t.trancada = true;
    x.sincronizarDe(t.vc);
    return [true];
  },
  'sync.(*RWMutex).Lock': (x, _a, r) => travar(x, r!, 'sync.RWMutex.Lock'),
  'sync.(*RWMutex).Unlock': (x, _a, r) => destravar(x, r!),
  'sync.(*RWMutex).RLock': (x, _a, r) => travar(x, r!, 'sync.RWMutex.RLock'),
  'sync.(*RWMutex).RUnlock': (x, _a, r) => destravar(x, r!),
  'sync.(*Once).Do': function* (x, a, r) {
    const o = estado<{ feito: boolean }>(r!, () => ({ feito: false }));
    if (o.feito) return [];
    o.feito = true;
    yield* x.chamar(a[0] as Funcao, []);
    return [];
  },

  // sync/atomic: operação atômica não é corrida, e sincroniza
  'atomic.AddInt64': (_x, a) => { const p = a[0] as Ptr; p.c.v = num(p.c.v) + num(a[1]); return [p.c.v]; },
  'atomic.AddInt32': (_x, a) => { const p = a[0] as Ptr; p.c.v = ajustarInteiro(num(p.c.v) + num(a[1]), { k: 'basico', nome: 'int32' }); return [p.c.v]; },
  'atomic.LoadInt64': (_x, a) => [(a[0] as Ptr).c.v],
  'atomic.StoreInt64': (_x, a) => { (a[0] as Ptr).c.v = a[1]; return []; },
  'atomic.(*Int64).Add': (_x, a, r) => { const s = (r as Ptr).c.v as Struct; s.c[0].v = num(s.c[0].v) + num(a[0]); return [s.c[0].v]; },
  'atomic.(*Int64).Load': (_x, _a, r) => [((r as Ptr).c.v as Struct).c[0].v],
  'atomic.(*Int64).Store': (_x, a, r) => { ((r as Ptr).c.v as Struct).c[0].v = a[0]; return []; },
  'atomic.(*Int32).Add': (_x, a, r) => { const s = (r as Ptr).c.v as Struct; s.c[0].v = num(s.c[0].v) + num(a[0]); return [s.c[0].v]; },
  'atomic.(*Int32).Load': (_x, _a, r) => [((r as Ptr).c.v as Struct).c[0].v],

  // math
  'math.Sqrt': (_x, a) => [Math.sqrt(num(a[0]))],
  'math.Pow': (_x, a) => [Math.pow(num(a[0]), num(a[1]))],
  'math.Abs': (_x, a) => [Math.abs(num(a[0]))],
  'math.Floor': (_x, a) => [Math.floor(num(a[0]))],
  'math.Ceil': (_x, a) => [Math.ceil(num(a[0]))],
  'math.Round': (_x, a) => { const v = num(a[0]); return [v < 0 ? -Math.round(-v) : Math.round(v)]; },
  'math.Trunc': (_x, a) => [Math.trunc(num(a[0]))],
  'math.Max': (_x, a) => [Math.max(num(a[0]), num(a[1]))],
  'math.Min': (_x, a) => [Math.min(num(a[0]), num(a[1]))],
  'math.Mod': (_x, a) => [num(a[0]) % num(a[1])],
  'math.Inf': (_x, a) => [num(a[0]) >= 0 ? Infinity : -Infinity],
  'math.IsNaN': (_x, a) => [Number.isNaN(num(a[0]))],
  'math.IsInf': (_x, a) => { const v = num(a[0]); const s = num(a[1]); return [(s >= 0 && v === Infinity) || (s <= 0 && v === -Infinity)]; },
  'math.NaN': () => [NaN],
  'math.Log': (_x, a) => [Math.log(num(a[0]))],
  'math.Log10': (_x, a) => [Math.log10(num(a[0]))],
  'math.Exp': (_x, a) => [Math.exp(num(a[0]))],
  'math.Sin': (_x, a) => [Math.sin(num(a[0]))],
  'math.Cos': (_x, a) => [Math.cos(num(a[0]))],

  // sort
  'sort.Ints': (x, a) => { ordenarCelulas(a[0] as Fatia | null, (p, q) => num(p) - num(q)); x.gastar(40 * ((a[0] as Fatia | null)?.len ?? 0)); return []; },
  'sort.Float64s': (_x, a) => { ordenarCelulas(a[0] as Fatia | null, (p, q) => num(p) - num(q)); return []; },
  'sort.Strings': (_x, a) => { ordenarCelulas(a[0] as Fatia | null, (p, q) => (txt(p) < txt(q) ? -1 : txt(p) > txt(q) ? 1 : 0)); return []; },
  'sort.Slice': (x, a) => ordenarComMenor(x, a[0], a[1]),
  'sort.SliceStable': (x, a) => ordenarComMenor(x, a[0], a[1]),
  'sort.SearchInts': (_x, a) => { const v = itensDe(a[0]) as number[]; let i = 0; while (i < v.length && v[i] < num(a[1])) i++; return [i]; },
  'sort.IntsAreSorted': (_x, a) => { const v = itensDe(a[0]) as number[]; return [v.every((n, i) => i === 0 || v[i - 1] <= n)]; },

  // bufio
  'bufio.NewScanner': (x, a) => {
    const s = struct(x, 'bufio', 'Scanner', [a[0]]);
    s.nativo = leitorDe(x, a[0]);
    return [{ k: 'ptr', c: { v: s } }];
  },
  'bufio.(*Scanner).Scan': (x, _a, r) => {
    const st = (r as Ptr).c.v as Struct;
    const e = st.nativo as EstadoDoLeitor;
    if (e.fim) return [false];
    const l = proximaLinha(x, e);
    if (l === null) { e.fim = true; e.atual = ''; return [false]; }
    e.atual = l.replace(/\r?\n$/, '');
    x.gastar(CUSTOS_DA_BIBLIOTECA_GO.leitura + CUSTOS_DA_BIBLIOTECA_GO.porByteLido * l.length);
    return [true];
  },
  'bufio.(*Scanner).Text': (x, _a, r) => {
    const t = (((r as Ptr).c.v as Struct).nativo as EstadoDoLeitor).atual;
    x.gastar(CUSTOS_DA_BIBLIOTECA_GO.pedido + CUSTOS_DA_BIBLIOTECA_GO.porByteAlocado * t.length);
    return [t];
  },
  'bufio.(*Scanner).Err': () => [null],
  'bufio.NewReader': (x, a) => {
    const s = struct(x, 'bufio', 'Reader', [a[0]]);
    s.nativo = leitorDe(x, a[0]);
    return [{ k: 'ptr', c: { v: s } }];
  },
  'bufio.(*Reader).ReadString': (x, _a, r) => {
    const e = ((r as Ptr).c.v as Struct).nativo as EstadoDoLeitor;
    const l = proximaLinha(x, e);
    if (l === null) return ['', globalDoPacote(x, 'io', 'EOF').v];
    if (!l.endsWith('\n')) return [l, globalDoPacote(x, 'io', 'EOF').v];
    return [l, null];
  },
  'bufio.NewWriter': (x, a) => [{ k: 'ptr', c: { v: struct(x, 'bufio', 'Writer', [a[0]]) } }],
  'bufio.(*Writer).WriteString': (x, a, r) => { escreverNoArquivo(x, ((r as Ptr).c.v as Struct).c[0].v, txt(a[0])); return [bytesDe(txt(a[0])).length, null]; },
  'bufio.(*Writer).Flush': () => [null],

  // flag
  'flag.Int': (x, a) => novaBandeira(x, 'int', a),
  'flag.String': (x, a) => novaBandeira(x, 'string', a),
  'flag.Bool': (x, a) => novaBandeira(x, 'bool', a),
  'flag.Float64': (x, a) => novaBandeira(x, 'float64', a),
  'flag.Duration': (x, a) => novaBandeira(x, 'duration', a),
  'flag.Parse': x => lerBandeiras(x),
  'flag.Args': x => [fatiaDe(bandeiras(x).resto)],
  'flag.NArg': x => [bandeiras(x).resto.length],
  'flag.Arg': (x, a) => [bandeiras(x).resto[num(a[0])] ?? ''],
  'flag.Parsed': x => [bandeiras(x).lidas],
  'flag.PrintDefaults': x => { x.escrever('erro', textoDoUso(x).split('\n').slice(1).join('\n')); return []; },

  // unicode
  'unicode.IsUpper': (_x, a) => [/\p{Lu}/u.test(String.fromCodePoint(num(a[0])))],
  'unicode.IsLower': (_x, a) => [/\p{Ll}/u.test(String.fromCodePoint(num(a[0])))],
  'unicode.IsLetter': (_x, a) => [/\p{L}/u.test(String.fromCodePoint(num(a[0])))],
  'unicode.IsDigit': (_x, a) => [/\p{Nd}/u.test(String.fromCodePoint(num(a[0])))],
  'unicode.IsSpace': (_x, a) => [/\s/u.test(String.fromCodePoint(num(a[0])))],
  'unicode.ToUpper': (_x, a) => [String.fromCodePoint(num(a[0])).toUpperCase().codePointAt(0)!],
  'unicode.ToLower': (_x, a) => [String.fromCodePoint(num(a[0])).toLowerCase().codePointAt(0)!],

  // math/rand
  'rand.Intn': (x, a) => {
    if (num(a[0]) <= 0) throw x.panicoTexto('invalid argument to Intn');
    return [Math.floor(x.aleatorio() * num(a[0]))];
  },
  'rand.Float64': x => [x.aleatorio()],
  'rand.Shuffle': function* (x, a) {
    for (let i = num(a[0]) - 1; i > 0; i--) {
      const j = Math.floor(x.aleatorio() * (i + 1));
      yield* x.chamar(a[1] as Funcao, [i, j]);
    }
    return [];
  },

  // runtime
  'runtime.NumCPU': () => [4],
  'runtime.GOMAXPROCS': (x, a) => [x.mudarNucleos(Number(a[0]))],
  'runtime.NumGoroutine': x => [x.rotinas.filter(r => r.estado !== 'fim').length],
  'runtime.Gosched': function* (x): Ger<Valor[]> { if (x.concorrente) yield 'pausa'; return []; },
  'runtime.GC': x => { x.gcsForcados++; return []; },
  'runtime.KeepAlive': () => [],
  'runtime.ReadMemStats': (x, a) => {
    const m = (a[0] as Ptr | null);
    if (!m) throw x.panicoRuntime('invalid memory address or nil pointer dereference', 'SIGSEGV');
    const st = m.c.v as Struct;
    const h = x.medirHeap();
    const campos = (subjacente(st.t) as { campos: { nome: string }[] }).campos;
    const escrever = (nome: string, v: number) => { st.c[campos.findIndex(c => c.nome === nome)].v = v; };
    escrever('Alloc', h.bytes);
    escrever('HeapAlloc', h.bytes);
    escrever('HeapObjects', h.objetos);
    escrever('NumForcedGC', x.gcsForcados);
    return [];
  },
};

const INICIO = 1797771600_000_000_000;

function desembrulhar(x: ExecutorGo, e: Valor): Valor {
  const c = e as Caixa | null;
  if (!c) return null;
  const t = c.t;
  if (t.k === 'ptr' && t.el.k === 'nomeado' && t.el.nome === 'wrapError') return ((c.v as Ptr).c.v as Struct).c[1].v;
  const ms = (t.k === 'ptr' ? t.el : t);
  if (ms.k === 'nomeado' && ms.metodos.has('Unwrap')) {
    const m = ms.metodos.get('Unwrap')!;
    if (m.assinatura.resultados.length === 1) return x.sincrono(x.chamarMetodoDinamico(m, c.v, t, []))[0];
  }
  return null;
}

function aparar(s: string, corte: string, esq: boolean, dir: boolean): string {
  const cs = new Set(Array.from(corte));
  const l = Array.from(s);
  let i = 0, j = l.length;
  if (esq) while (i < j && cs.has(l[i])) i++;
  if (dir) while (j > i && cs.has(l[j - 1])) j--;
  return l.slice(i, j).join('');
}

function guardarLido(x: ExecutorGo, alvo: Valor, palavra: string): boolean {
  const cx = alvo as Caixa;
  const p = cx.v as Ptr;
  const t = (cx.t as { el: Tipo }).el;
  if (ehTexto(t)) { p.c.v = palavra; return true; }
  if (ehInteiro(t)) {
    if (!/^[+-]?\d+$/.test(palavra)) return false;
    p.c.v = ehSemSinal(t) ? Math.abs(Number(palavra)) : Number(palavra);
    return true;
  }
  if (ehFlutuante(t)) {
    const n = Number(palavra);
    if (Number.isNaN(n)) return false;
    p.c.v = n;
    return true;
  }
  void x;
  return false;
}

function lerParaPonteiros(x: ExecutorGo, alvos: Valor[], linha: boolean): Valor[] {
  let n = 0;
  for (const alvo of alvos) {
    const p = x.lerPalavra();
    if (p === null) return [n, n ? novoErro(x, 'unexpected newline') : globalDoPacote(x, 'io', 'EOF').v];
    if (!guardarLido(x, alvo, p)) {
      const t = ((alvo as Caixa).t as { el: Tipo }).el;
      return [n, novoErro(x, ehInteiro(t) ? 'expected integer' : 'strconv.ParseFloat: parsing ' + aspas(p) + ': invalid syntax')];
    }
    n++;
  }
  if (linha) x.lerEntrada();
  return [n, null];
}

Object.assign(funcoes, nativosDaWeb(AJUDANTES));

export const NATIVOS_GO: {
  funcoes: Record<string, Nativo>;
  global?: (x: ExecutorGo, pacote: string, nome: string) => Valor;
  ajudantes: AjudantesDaWeb;
} = {
  funcoes,
  ajudantes: AJUDANTES,
  global(x, pacote, nome) {
    const daWeb = globalDaWeb(x, AJUDANTES, pacote, nome);
    if (daWeb !== undefined) return daWeb;
    switch (`${pacote}.${nome}`) {
      case 'os.Args': return fatiaDe([x.programa, ...x.args]);
      case 'os.Stdin': return novoArquivo(x, '/dev/stdin');
      case 'os.Stdout': return novoArquivo(x, '/dev/stdout');
      case 'os.Stderr': return novoArquivo(x, '/dev/stderr');
      case 'io.EOF': return novoErro(x, 'EOF');
      case 'strconv.ErrSyntax': return novoErro(x, 'invalid syntax');
      case 'strconv.ErrRange': return novoErro(x, 'value out of range');
      case 'io/fs.ErrNotExist': case 'os.ErrNotExist': return novoErro(x, 'file does not exist');
      default: return null;
    }
  },
};

export type { Canal };
