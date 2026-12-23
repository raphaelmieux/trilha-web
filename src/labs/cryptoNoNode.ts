/**
 * O `node:crypto` do Node simulado, no pedaço que um cadastro usa: o hash de
 * uma senha com sal (`scryptSync` e `randomBytes`), a comparação que não
 * vaza tempo (`timingSafeEqual`), o `createHash('sha256')` e o `randomUUID`.
 *
 * As contas são as de verdade, e não uma imitação de formato: o SHA-256 e o
 * scrypt daqui dão os mesmos bytes que o OpenSSL do Node dá, e
 * `nodeSimulado.test.ts` confere contra ele. Uma senha gravada por um
 * servidor simulado é conferida por outro, e um hash de mentira
 * reprovaria quem fez tudo certo no dia em que o laboratório subisse o
 * servidor de novo.
 *
 * Não importa nada do simulador: quem embrulha os bytes num Buffer é ele.
 */

/* ── SHA-256 ─────────────────────────────────────────────────────────────── */

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

export function sha256(dados: Uint8Array): Uint8Array {
  const h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const bits = dados.length * 8;
  const total = ((dados.length + 9 + 63) >> 6) << 6;
  const m = new Uint8Array(total);
  m.set(dados);
  m[dados.length] = 0x80;
  const visao = new DataView(m.buffer);
  visao.setUint32(total - 8, Math.floor(bits / 0x100000000));
  visao.setUint32(total - 4, bits >>> 0);
  const w = new Uint32Array(64);
  for (let o = 0; o < total; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = visao.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (hh + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += hh;
  }
  const saida = new Uint8Array(32);
  const vs = new DataView(saida.buffer);
  for (let i = 0; i < 8; i++) vs.setUint32(i * 4, h[i]);
  return saida;
}

function hmacSha256(chave: Uint8Array, dados: Uint8Array): Uint8Array {
  const k = new Uint8Array(64);
  k.set(chave.length > 64 ? sha256(chave) : chave);
  const dentro = new Uint8Array(64 + dados.length);
  const fora = new Uint8Array(64 + 32);
  for (let i = 0; i < 64; i++) { dentro[i] = k[i] ^ 0x36; fora[i] = k[i] ^ 0x5c; }
  dentro.set(dados, 64);
  fora.set(sha256(dentro), 64);
  return sha256(fora);
}

/** PBKDF2 com HMAC-SHA-256 e uma iteração só, que é o que o scrypt pede. */
function pbkdf2Uma(senha: Uint8Array, sal: Uint8Array, tamanho: number): Uint8Array {
  const saida = new Uint8Array(tamanho);
  const bloco = new Uint8Array(sal.length + 4);
  bloco.set(sal);
  for (let i = 1, feito = 0; feito < tamanho; i++) {
    new DataView(bloco.buffer).setUint32(sal.length, i);
    const t = hmacSha256(senha, bloco);
    saida.set(t.subarray(0, Math.min(32, tamanho - feito)), feito);
    feito += 32;
  }
  return saida;
}

/* ── scrypt (RFC 7914) ───────────────────────────────────────────────────── */

function salsa8(b: Uint32Array, o: number, x: Uint32Array) {
  for (let i = 0; i < 16; i++) x[i] = b[o + i];
  const R = (a: number, n: number) => (a << n) | (a >>> (32 - n));
  for (let i = 0; i < 8; i += 2) {
    x[4] ^= R(x[0] + x[12], 7); x[8] ^= R(x[4] + x[0], 9); x[12] ^= R(x[8] + x[4], 13); x[0] ^= R(x[12] + x[8], 18);
    x[9] ^= R(x[5] + x[1], 7); x[13] ^= R(x[9] + x[5], 9); x[1] ^= R(x[13] + x[9], 13); x[5] ^= R(x[1] + x[13], 18);
    x[14] ^= R(x[10] + x[6], 7); x[2] ^= R(x[14] + x[10], 9); x[6] ^= R(x[2] + x[14], 13); x[10] ^= R(x[6] + x[2], 18);
    x[3] ^= R(x[15] + x[11], 7); x[7] ^= R(x[3] + x[15], 9); x[11] ^= R(x[7] + x[3], 13); x[15] ^= R(x[11] + x[7], 18);
    x[1] ^= R(x[0] + x[3], 7); x[2] ^= R(x[1] + x[0], 9); x[3] ^= R(x[2] + x[1], 13); x[0] ^= R(x[3] + x[2], 18);
    x[6] ^= R(x[5] + x[4], 7); x[7] ^= R(x[6] + x[5], 9); x[4] ^= R(x[7] + x[6], 13); x[5] ^= R(x[4] + x[7], 18);
    x[11] ^= R(x[10] + x[9], 7); x[8] ^= R(x[11] + x[10], 9); x[9] ^= R(x[8] + x[11], 13); x[10] ^= R(x[9] + x[8], 18);
    x[12] ^= R(x[15] + x[14], 7); x[13] ^= R(x[12] + x[15], 9); x[14] ^= R(x[13] + x[12], 13); x[15] ^= R(x[14] + x[13], 18);
  }
  for (let i = 0; i < 16; i++) b[o + i] = (b[o + i] + x[i]) | 0;
}

function blockMix(b: Uint32Array, y: Uint32Array, r: number, x: Uint32Array, t: Uint32Array) {
  const n = 32 * r;
  for (let i = 0; i < 16; i++) t[i] = b[n - 16 + i];
  for (let i = 0; i < 2 * r; i++) {
    for (let j = 0; j < 16; j++) t[j] ^= b[i * 16 + j];
    salsa8(t, 0, x);
    const destino = (i & 1) === 0 ? (i / 2) * 16 : (r + (i - 1) / 2) * 16;
    for (let j = 0; j < 16; j++) y[destino + j] = t[j];
  }
}

function roMix(bloco: Uint8Array, r: number, N: number) {
  const n = 32 * r;
  const xs = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    xs[i] = bloco[o] | (bloco[o + 1] << 8) | (bloco[o + 2] << 16) | (bloco[o + 3] << 24);
  }
  const v = new Uint32Array(N * n);
  const y = new Uint32Array(n);
  const aux = new Uint32Array(16);
  const t = new Uint32Array(16);
  for (let i = 0; i < N; i++) {
    v.set(xs, i * n);
    blockMix(xs, y, r, aux, t);
    xs.set(y);
  }
  for (let i = 0; i < N; i++) {
    const j = xs[n - 16] & (N - 1);
    for (let k = 0; k < n; k++) xs[k] ^= v[j * n + k];
    blockMix(xs, y, r, aux, t);
    xs.set(y);
  }
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    bloco[o] = xs[i]; bloco[o + 1] = xs[i] >>> 8; bloco[o + 2] = xs[i] >>> 16; bloco[o + 3] = xs[i] >>> 24;
  }
}

export interface OpcoesDoScrypt { N?: number; r?: number; p?: number; cost?: number; blockSize?: number; parallelization?: number; maxmem?: number }

export function scrypt(senha: Uint8Array, sal: Uint8Array, tamanho: number, opcoes: OpcoesDoScrypt = {}): Uint8Array {
  const N = opcoes.N ?? opcoes.cost ?? 16384;
  const r = opcoes.r ?? opcoes.blockSize ?? 8;
  const p = opcoes.p ?? opcoes.parallelization ?? 1;
  const b = pbkdf2Uma(senha, sal, p * 128 * r);
  for (let i = 0; i < p; i++) {
    const pedaco = b.subarray(i * 128 * r, (i + 1) * 128 * r);
    roMix(pedaco, r, N);
  }
  return pbkdf2Uma(senha, b, tamanho);
}

/* ── O módulo ────────────────────────────────────────────────────────────── */

/** Os bytes de um valor que o Node aceita como dado: texto (em UTF-8) ou Buffer. */
export type Bytes = (v: unknown, codificacao?: string) => Uint8Array | null;

/**
 * Marca o erro que o Node lança de dentro do C++: ele traz o código, mas o
 * cabeçalho não o escreve entre colchetes — "RangeError: Input buffers must
 * have the same byte length", e não "RangeError [ERR_…]". Os lançados do
 * JavaScript do Node escrevem.
 */
export const DO_NUCLEO = Symbol('erro lançado pelo núcleo em C++');

interface ErroDoNode extends Error { code?: string; [DO_NUCLEO]?: boolean }
const erro = (Tipo: ErrorConstructor, mensagem: string, codigo: string, doNucleo = false) => {
  const e = new Tipo(mensagem) as ErroDoNode;
  e.code = codigo;
  if (doNucleo) e[DO_NUCLEO] = true;
  return e;
};

/** Escreve os bytes numa codificação do Node, ou devolve o Buffer sem codificação. */
export type Embrulhar = (b: Uint8Array) => unknown;
export type Codificar = (b: Uint8Array, codificacao: string) => string;

/**
 * Monta o `node:crypto`. `bytes` lê um dado em bytes (ou devolve `null`
 * quando não é dado nenhum), `embrulhar` faz o Buffer, e `codificar`
 * escreve em hex, base64 e as outras do `digest`.
 */
export function criarCrypto(bytes: Bytes, embrulhar: Embrulhar, codificar: Codificar, sortear: (n: number) => Uint8Array) {
  /* O update do hash não lista o ArrayBuffer na mensagem; o scrypt lista. */
  const dado = (v: unknown, nome: string, codificacao?: string): Uint8Array => {
    const b = bytes(v, codificacao);
    if (b) return b;
    const recebido = v === undefined ? 'Received undefined' : v === null ? 'Received null' : `Received type ${typeof v} (${String(v)})`;
    const tipos = nome === 'data' ? 'Buffer, TypedArray, or DataView' : 'ArrayBuffer, Buffer, TypedArray, or DataView';
    throw erro(TypeError, `The "${nome}" argument must be of type string or an instance of ${tipos}. ${recebido}`, 'ERR_INVALID_ARG_TYPE');
  };

  function createHash(algoritmo: unknown) {
    const nome = String(algoritmo).toLowerCase();
    if (nome !== 'sha256') {
      if (['md5', 'sha1', 'sha512', 'sha384', 'sha224'].includes(nome)) {
        throw new Error(`[simulador] o createHash daqui só tem o sha256; o ${nome} existe no Node de verdade.`);
      }
      throw new Error('Digest method not supported');
    }
    const partes: Uint8Array[] = [];
    let feito = false;
    const objeto = {
      update(v: unknown, codificacao?: unknown) {
        if (feito) throw erro(Error, 'Digest already called', 'ERR_CRYPTO_HASH_FINALIZED');
        partes.push(dado(v, 'data', typeof codificacao === 'string' ? codificacao : undefined));
        return objeto;
      },
      digest(codificacao?: unknown) {
        if (feito) throw erro(Error, 'Digest already called', 'ERR_CRYPTO_HASH_FINALIZED');
        feito = true;
        const tudo = new Uint8Array(partes.reduce((s, p) => s + p.length, 0));
        let o = 0;
        for (const p of partes) { tudo.set(p, o); o += p.length; }
        const h = sha256(tudo);
        return typeof codificacao === 'string' ? codificar(h, codificacao) : embrulhar(h);
      },
    };
    return objeto;
  }

  function randomBytes(n: unknown, chamada?: unknown) {
    if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n > 2 ** 31 - 1) {
      throw erro(RangeError, `The value of "size" is out of range. It must be >= 0 && <= 2147483647. Received ${String(n)}`, 'ERR_OUT_OF_RANGE');
    }
    if (typeof chamada === 'function') throw new Error('[simulador] o randomBytes daqui é só o síncrono: chame sem a função.');
    return embrulhar(sortear(n));
  }

  function scryptSync(senha: unknown, sal: unknown, tamanho: unknown, opcoes?: unknown) {
    const s = dado(senha, 'password');
    const l = dado(sal, 'salt');
    if (typeof tamanho !== 'number' || !Number.isInteger(tamanho) || tamanho < 0) {
      throw erro(RangeError, `The value of "keylen" is out of range. It must be >= 0 && <= 2147483647. Received ${String(tamanho)}`, 'ERR_OUT_OF_RANGE');
    }
    const o = (opcoes && typeof opcoes === 'object' ? opcoes : {}) as OpcoesDoScrypt;
    const N = o.N ?? o.cost ?? 16384;
    if (N < 2 || (N & (N - 1)) !== 0) throw erro(RangeError, 'Invalid scrypt params', 'ERR_CRYPTO_INVALID_SCRYPT_PARAMS', true);
    return embrulhar(scrypt(s, l, tamanho, o));
  }

  function timingSafeEqual(a: unknown, b: unknown) {
    const x = bytes(a);
    const y = bytes(b);
    if (!x || typeof a === 'string') throw erro(TypeError, 'The "buf1" argument must be an instance of ArrayBuffer, Buffer, TypedArray, or DataView.', 'ERR_INVALID_ARG_TYPE', true);
    if (!y || typeof b === 'string') throw erro(TypeError, 'The "buf2" argument must be an instance of ArrayBuffer, Buffer, TypedArray, or DataView.', 'ERR_INVALID_ARG_TYPE', true);
    if (x.length !== y.length) throw erro(RangeError, 'Input buffers must have the same byte length', 'ERR_CRYPTO_TIMING_SAFE_EQUAL_LENGTH', true);
    let dif = 0;
    for (let i = 0; i < x.length; i++) dif |= x[i] ^ y[i];
    return dif === 0;
  }

  function randomUUID() {
    const b = sortear(16);
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    const h = Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }

  return { createHash, randomBytes, scryptSync, timingSafeEqual, randomUUID };
}

/* ── As codificações do Buffer ───────────────────────────────────────────── */

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function paraBase64(b: Uint8Array, url = false): string {
  let s = '';
  for (let i = 0; i < b.length; i += 3) {
    const n = (b[i] << 16) | ((b[i + 1] ?? 0) << 8) | (b[i + 2] ?? 0);
    s += B64[(n >> 18) & 63] + B64[(n >> 12) & 63];
    s += i + 1 < b.length ? B64[(n >> 6) & 63] : '=';
    s += i + 2 < b.length ? B64[n & 63] : '=';
  }
  return url ? s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : s;
}

export function deBase64(texto: string): Uint8Array {
  const limpo = texto.replace(/-/g, '+').replace(/_/g, '/').replace(/[^A-Za-z0-9+/]/g, '');
  const saida: number[] = [];
  let acc = 0;
  let bits = 0;
  for (const c of limpo) {
    acc = (acc << 6) | B64.indexOf(c);
    bits += 6;
    if (bits >= 8) { bits -= 8; saida.push((acc >> bits) & 255); }
  }
  return Uint8Array.from(saida);
}

/** O hex do Node para de ler no primeiro par que não é hex, e ignora o meio par do fim. */
export function deHex(texto: string): Uint8Array {
  const saida: number[] = [];
  for (let i = 0; i + 1 < texto.length; i += 2) {
    const par = texto.slice(i, i + 2);
    if (!/^[0-9a-fA-F]{2}$/.test(par)) break;
    saida.push(parseInt(par, 16));
  }
  return Uint8Array.from(saida);
}

export const paraHex = (b: Uint8Array) => Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
