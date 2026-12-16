/**
 * O `printf` da glibc, na parte que a vereda usa: `%d %i %u %ld %lu %lld %zu
 * %x %X %o %c %s %f %e %g %p %%`, com largura, precisão e as bandeiras
 * `-+ 0#`. O número real sai pelo arredondamento do C, e não pelo do
 * JavaScript: `printf("%.2f", 2.675)` escreve 2.67, porque 2.675 não existe
 * em binário e o que existe fica um pouco abaixo.
 */

export interface Argumento { valor: number; texto?: () => string; }

export interface PedacoDeFormato { espec: string; flags: string; largura: number | null; precisao: number | null; mod: string; conv: string; literal?: string }

export function lerFormato(fmt: string): PedacoDeFormato[] {
  const r: PedacoDeFormato[] = [];
  let lit = '';
  for (let i = 0; i < fmt.length; i++) {
    if (fmt[i] !== '%') { lit += fmt[i]; continue; }
    const ini = i++;
    if (fmt[i] === '%') { lit += '%'; continue; }
    if (lit) { r.push({ espec: '', flags: '', largura: null, precisao: null, mod: '', conv: '', literal: lit }); lit = ''; }
    let flags = '';
    while ('-+ #0'.includes(fmt[i] ?? 'x')) flags += fmt[i++];
    let largura: number | null = null;
    if (fmt[i] === '*') { largura = -1; i++; } else { let w = ''; while (/[0-9]/.test(fmt[i] ?? '')) w += fmt[i++]; if (w) largura = +w; }
    let precisao: number | null = null;
    if (fmt[i] === '.') { i++; if (fmt[i] === '*') { precisao = -1; i++; } else { let p = ''; while (/[0-9]/.test(fmt[i] ?? '')) p += fmt[i++]; precisao = p ? +p : 0; } }
    let mod = '';
    while ('hlLzjt'.includes(fmt[i] ?? 'x')) mod += fmt[i++];
    const conv = fmt[i] ?? '';
    r.push({ espec: fmt.slice(ini, i + 1), flags, largura, precisao, mod, conv });
  }
  if (lit) r.push({ espec: '', flags: '', largura: null, precisao: null, mod: '', conv: '', literal: lit });
  return r;
}

/** O real com `prec` casas, arredondado pelo valor binário exato, como a glibc. */
export function fixo(v: number, prec: number): string {
  if (!isFinite(v)) return isNaN(v) ? 'nan' : v < 0 ? '-inf' : 'inf';
  const neg = v < 0 || Object.is(v, -0);
  const s = exato(Math.abs(v));
  const [ip, fp = ''] = s.split('.');
  let digitos = ip + fp.padEnd(prec + 1, '0').slice(0, prec);
  const resto = fp.slice(prec);
  const primeiro = resto[0] ?? '0';
  const maisAlem = /[1-9]/.test(resto.slice(1));
  const ultimo = +(digitos[digitos.length - 1] ?? '0');
  const sobe = primeiro > '5' || (primeiro === '5' && (maisAlem || ultimo % 2 === 1));
  if (sobe) {
    const arr = digitos.split('').map(Number);
    let k = arr.length - 1;
    while (k >= 0) { if (arr[k] === 9) { arr[k] = 0; k--; } else { arr[k]++; break; } }
    if (k < 0) arr.unshift(1);
    digitos = arr.join('');
  }
  const nInt = digitos.length - prec;
  const inteiro = digitos.slice(0, nInt).replace(/^0+(?=\d)/, '') || '0';
  const frac = digitos.slice(nInt);
  return (neg ? '-' : '') + inteiro + (prec > 0 ? '.' + frac : '');
}

/** Os dígitos decimais exatos de um double: todo double tem expansão decimal finita. */
function exato(v: number): string {
  if (v === 0) return '0';
  const buf = new DataView(new ArrayBuffer(8));
  buf.setFloat64(0, v);
  const bits = buf.getBigUint64(0);
  const exp = Number((bits >> 52n) & 0x7ffn);
  let mant = bits & ((1n << 52n) - 1n);
  let e: number;
  if (exp === 0) e = -1074; else { mant |= 1n << 52n; e = exp - 1075; }
  if (e >= 0) return (mant << BigInt(e)).toString();
  const num = mant * 5n ** BigInt(-e);
  const s = num.toString().padStart(-e + 1, '0');
  const ip = s.slice(0, s.length + e) || '0';
  const fp = s.slice(s.length + e).replace(/0+$/, '');
  return fp ? `${ip}.${fp}` : ip;
}

function exponencial(v: number, prec: number, maiuscula: boolean): string {
  if (!isFinite(v)) return fixo(v, 0);
  if (v === 0) return `${Object.is(v, -0) ? '-' : ''}0${prec ? '.' + '0'.repeat(prec) : ''}${maiuscula ? 'E' : 'e'}+00`;
  let e = Math.floor(Math.log10(Math.abs(v)));
  let m = fixo(v / 10 ** e, prec);
  // a divisão pode errar por um: confere pelo resultado arredondado
  const bate = (mm: string) => { const a = Math.abs(parseFloat(mm)); return a >= 1 && a < 10; };
  if (!bate(m)) {
    if (Math.abs(parseFloat(m)) >= 10) e++; else e--;
    m = fixo(v / 10 ** e, prec);
  }
  m = fixoPorExpoente(v, e, prec) ?? m;
  const se = (e < 0 ? '-' : '+') + String(Math.abs(e)).padStart(2, '0');
  return `${m}${maiuscula ? 'E' : 'e'}${se}`;
}

/** A mantissa pelos dígitos exatos, sem dividir em ponto flutuante. */
function fixoPorExpoente(v: number, e: number, prec: number): string | null {
  const s = exato(Math.abs(v)).replace('.', '');
  const sem = s.replace(/^0+/, '');
  if (!sem) return null;
  const dig = sem.split('').map(Number);
  const tot = prec + 1;
  let keep = dig.slice(0, tot);
  while (keep.length < tot) keep.push(0);
  const resto = dig.slice(tot);
  const sobe = (resto[0] ?? 0) > 5 || ((resto[0] ?? 0) === 5 && (resto.slice(1).some(x => x) || keep[keep.length - 1] % 2 === 1));
  if (sobe) {
    let k = keep.length - 1;
    while (k >= 0) { if (keep[k] === 9) { keep[k] = 0; k--; } else { keep[k]++; break; } }
    if (k < 0) { keep = [1, ...keep.slice(0, -1)]; }
  }
  void e;
  const m = `${keep[0]}${prec ? '.' + keep.slice(1).join('') : ''}`;
  return (v < 0 ? '-' : '') + m;
}

function geral(v: number, prec: number, maiuscula: boolean, alternativo: boolean): string {
  if (!isFinite(v)) return fixo(v, 0);
  const p = prec === 0 ? 1 : prec;
  if (v === 0) return Object.is(v, -0) ? '-0' : '0';
  const ex = exponencial(v, p - 1, maiuscula);
  const x = +ex.slice(ex.search(/[eE]/) + 1);
  let s = x < -4 || x >= p ? ex : fixo(v, p - 1 - x);
  if (!alternativo) {
    if (s.includes('e') || s.includes('E')) s = s.replace(/\.?0+(?=[eE])/, '');
    else if (s.includes('.')) s = s.replace(/\.?0+$/, '');
  }
  return s;
}

export function formatar(fmt: string, args: Argumento[]): string {
  let out = '';
  let k = 0;
  const prox = () => args[k++] ?? { valor: 0 };
  for (const p of lerFormato(fmt)) {
    if (p.literal !== undefined) { out += p.literal; continue; }
    let largura = p.largura, precisao = p.precisao;
    let flags = p.flags;
    if (largura === -1) { largura = prox().valor; if (largura < 0) { flags += '-'; largura = -largura; } }
    if (precisao === -1) { const pv = prox().valor; precisao = pv < 0 ? null : pv; }
    const a = p.conv ? prox() : { valor: 0 };
    let s = '';
    let numerico = true;
    const sinal = (neg: boolean) => neg ? '-' : flags.includes('+') ? '+' : flags.includes(' ') ? ' ' : '';
    switch (p.conv) {
      case 'd': case 'i': {
        const v = a.valor;
        let d = Math.abs(v).toString();
        if (precisao !== null) d = precisao === 0 && v === 0 ? '' : d.padStart(precisao, '0');
        s = sinal(v < 0) + d;
        break;
      }
      case 'u': case 'x': case 'X': case 'o': {
        const v = a.valor;
        let d = v.toString(p.conv === 'o' ? 8 : p.conv === 'u' ? 10 : 16);
        if (p.conv === 'X') d = d.toUpperCase();
        if (precisao !== null) d = precisao === 0 && v === 0 ? '' : d.padStart(precisao, '0');
        if (flags.includes('#') && v !== 0) d = (p.conv === 'x' ? '0x' : p.conv === 'X' ? '0X' : p.conv === 'o' ? '0' : '') + d;
        s = d;
        break;
      }
      case 'f': case 'F': s = fixo(a.valor, precisao ?? 6); if (!s.startsWith('-')) s = sinal(false) + s; break;
      case 'e': case 'E': s = exponencial(a.valor, precisao ?? 6, p.conv === 'E'); if (!s.startsWith('-')) s = sinal(false) + s; break;
      case 'g': case 'G': s = geral(a.valor, precisao ?? 6, p.conv === 'G', flags.includes('#')); if (!s.startsWith('-')) s = sinal(false) + s; break;
      case 'c': s = String.fromCharCode(a.valor & 255); numerico = false; break;
      case 's': {
        s = a.texto ? a.texto() : '(null)';
        if (precisao !== null) s = s.slice(0, precisao);
        numerico = false;
        break;
      }
      case 'p': s = a.valor === 0 ? '(nil)' : '0x' + a.valor.toString(16); numerico = false; break;
      default: s = p.espec; numerico = false;
    }
    if (largura !== null && s.length < largura) {
      if (flags.includes('-')) s = s.padEnd(largura, ' ');
      else if (flags.includes('0') && numerico && precisao === null || (flags.includes('0') && 'fFeEgG'.includes(p.conv))) {
        const m = s.match(/^([-+ ]|0[xX])?/)![0];
        s = m + s.slice(m.length).padStart(largura - m.length, '0');
      } else s = s.padStart(largura, ' ');
    }
    out += s;
  }
  return out;
}
