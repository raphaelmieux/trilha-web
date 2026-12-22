/**
 * O ETag fraco que o Express põe em toda resposta com corpo:
 * `W/"<tamanho em hexadecimal>-<SHA-1 em base64, 27 caracteres>"`.
 *
 * Ele aparece no cliente de testes ao lado dos outros cabeçalhos, e um ETag
 * inventado seria um cabeçalho que o servidor de verdade nunca mandaria. O
 * navegador só calcula SHA-1 por `crypto.subtle`, que é assíncrono, e a
 * resposta do Express é montada de uma vez — então a conta é feita aqui.
 */

export function sha1(bytes: Uint8Array): Uint8Array {
  const ml = bytes.length * 8;
  const tamanho = (((bytes.length + 8) >> 6) + 1) * 64;
  const m = new Uint8Array(tamanho);
  m.set(bytes);
  m[bytes.length] = 0x80;
  const dv = new DataView(m.buffer);
  dv.setUint32(tamanho - 4, ml >>> 0);
  dv.setUint32(tamanho - 8, Math.floor(ml / 2 ** 32));
  let h0 = 0x67452301, h1 = 0xefcdab89, h2 = 0x98badcfe, h3 = 0x10325476, h4 = 0xc3d2e1f0;
  const w = new Uint32Array(80);
  for (let o = 0; o < tamanho; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
    for (let i = 16; i < 80; i++) { const x = w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16]; w[i] = (x << 1) | (x >>> 31); }
    let a = h0, b = h1, c = h2, d = h3, e = h4;
    for (let i = 0; i < 80; i++) {
      const [f, k] = i < 20 ? [(b & c) | (~b & d), 0x5a827999]
        : i < 40 ? [b ^ c ^ d, 0x6ed9eba1]
          : i < 60 ? [(b & c) | (b & d) | (c & d), 0x8f1bbcdc]
            : [b ^ c ^ d, 0xca62c1d6];
      const t = (((a << 5) | (a >>> 27)) + f + e + k + w[i]) >>> 0;
      e = d; d = c; c = (b << 30) | (b >>> 2); b = a; a = t;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0; h4 = (h4 + e) >>> 0;
  }
  const r = new Uint8Array(20);
  const rv = new DataView(r.buffer);
  [h0, h1, h2, h3, h4].forEach((h, i) => rv.setUint32(i * 4, h));
  return r;
}

function base64(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

export function etagFraco(corpo: Uint8Array): string {
  if (corpo.length === 0) return 'W/"0-2jmj7l5rSw0yVb/vlWAYkK/YBwk"';
  return `W/"${corpo.length.toString(16)}-${base64(sha1(corpo)).slice(0, 27)}"`;
}
