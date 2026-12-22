import { sha1 } from './etag';
import { sha256 } from './sha256';

/**
 * As chaves do SSH da CC-IE003: o par que o `ssh-keygen` gera, a impressão
 * digital, o desenho de bispo bêbado e o `known_hosts`.
 *
 * A chave não é uma ed25519 de verdade — os 32 bytes da parte pública saem
 * de um SHA-256 da semente, e não de uma conta de curva —, porque nada aqui
 * assina nada: quem confere é o simulador, comparando a parte pública com o
 * `authorized_keys`. O que é de verdade é tudo o que se lê na tela: o formato
 * da linha pública, o arquivo da privada (que o `ssh-keygen -y` de verdade
 * lê), a impressão SHA256 e o desenho, que `chavesSsh.test.ts` confere
 * contra o OpenSSH 9.6 com uma chave tirada dele.
 */

export type TipoDeChave = 'ssh-ed25519' | 'ssh-rsa' | 'ecdsa-sha2-nistp256';

export interface ChavePublica { tipo: TipoDeChave; blob: Uint8Array; comentario: string }

const enc = new TextEncoder();

const b64 = (b: Uint8Array) => {
  let s = '';
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s);
};
const deB64 = (t: string): Uint8Array | null => {
  try {
    const s = atob(t);
    return Uint8Array.from(s, c => c.charCodeAt(0));
  } catch { return null; }
};

/** O "string" do protocolo SSH: quatro bytes de tamanho e os bytes. */
function cadeia(b: Uint8Array | string): Uint8Array {
  const bytes = typeof b === 'string' ? enc.encode(b) : b;
  const out = new Uint8Array(4 + bytes.length);
  new DataView(out.buffer).setUint32(0, bytes.length);
  out.set(bytes, 4);
  return out;
}

const juntar = (...partes: Uint8Array[]) => {
  const out = new Uint8Array(partes.reduce((n, p) => n + p.length, 0));
  let i = 0;
  for (const p of partes) { out.set(p, i); i += p.length; }
  return out;
};

/** Bytes que parecem sorteados e saem sempre iguais da mesma semente. */
export function bytesDaSemente(semente: string, n: number): Uint8Array {
  const out = new Uint8Array(n);
  let feito = 0;
  for (let i = 0; feito < n; i++) {
    const h = sha256(enc.encode(`${semente}#${i}`));
    out.set(h.slice(0, Math.min(32, n - feito)), feito);
    feito += 32;
  }
  return out;
}

/** O blob público de uma chave: o tipo e os bytes, no formato do protocolo. */
export function blobDe(tipo: TipoDeChave, semente: string): Uint8Array {
  if (tipo === 'ssh-ed25519') return juntar(cadeia(tipo), cadeia(bytesDaSemente(semente, 32)));
  if (tipo === 'ecdsa-sha2-nistp256') {
    const ponto = new Uint8Array(65);
    ponto[0] = 4;
    ponto.set(bytesDaSemente(semente, 64), 1);
    return juntar(cadeia(tipo), cadeia('nistp256'), cadeia(ponto));
  }
  const n = bytesDaSemente(semente, 385);
  n[0] = 0;
  n[1] |= 0x80;
  return juntar(cadeia(tipo), cadeia(Uint8Array.of(1, 0, 1)), cadeia(n));
}

export const linhaPublica = (c: ChavePublica) => `${c.tipo} ${b64(c.blob)}${c.comentario ? ` ${c.comentario}` : ''}`;

/** Uma linha de `authorized_keys` ou de `.pub`: o tipo, o blob e o comentário. Opções na frente não fazem parte. */
export function lerLinhaPublica(linha: string): ChavePublica | null {
  const partes = linha.trim().split(/\s+/);
  const i = partes.findIndex(p => p === 'ssh-ed25519' || p === 'ssh-rsa' || p === 'ecdsa-sha2-nistp256');
  if (i < 0 || !partes[i + 1]) return null;
  const blob = deB64(partes[i + 1]);
  if (!blob || blob.length < 8) return null;
  const tipo = new TextDecoder().decode(blob.slice(4, 4 + new DataView(blob.buffer, blob.byteOffset).getUint32(0)));
  if (tipo !== partes[i]) return null;
  return { tipo: partes[i] as TipoDeChave, blob, comentario: partes.slice(i + 2).join(' ') };
}

export const mesmaChave = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((x, i) => x === b[i]);

/* ── A impressão digital e o desenho ──────────────────────────────────────── */

export const impressao = (blob: Uint8Array) => `SHA256:${b64(sha256(blob)).replace(/=+$/, '')}`;

export const NOME_DO_TIPO: Record<TipoDeChave, string> = { 'ssh-ed25519': 'ED25519', 'ssh-rsa': 'RSA', 'ecdsa-sha2-nistp256': 'ECDSA' };
export const BITS_DO_TIPO: Record<TipoDeChave, number> = { 'ssh-ed25519': 256, 'ssh-rsa': 3072, 'ecdsa-sha2-nistp256': 256 };

/** O "randomart" do OpenSSH: o bispo bêbado anda pelo SHA-256 da chave, dois bits de cada vez. */
export function desenhoDaChave(tipo: TipoDeChave, blob: Uint8Array): string {
  const LARG = 17, ALT = 9;
  const simbolos = ' .o+=*BOX@%&#/^SE';
  const fim = simbolos.length - 1;
  const campo = Array.from({ length: LARG }, () => new Array<number>(ALT).fill(0));
  let x = Math.floor(LARG / 2), y = Math.floor(ALT / 2);
  for (const byte of sha256(blob)) {
    let v = byte;
    for (let b = 0; b < 4; b++) {
      x += v & 1 ? 1 : -1;
      y += v & 2 ? 1 : -1;
      x = Math.min(Math.max(x, 0), LARG - 1);
      y = Math.min(Math.max(y, 0), ALT - 1);
      if (campo[x][y] < fim - 2) campo[x][y]++;
      v >>= 2;
    }
  }
  campo[Math.floor(LARG / 2)][Math.floor(ALT / 2)] = fim - 1;
  campo[x][y] = fim;
  const borda = (titulo: string) => {
    const antes = Math.floor((LARG - titulo.length) / 2);
    return `+${'-'.repeat(antes)}${titulo}${'-'.repeat(LARG - antes - titulo.length)}+`;
  };
  const linhas = [borda(`[${NOME_DO_TIPO[tipo]} ${BITS_DO_TIPO[tipo]}]`)];
  for (let j = 0; j < ALT; j++) linhas.push(`|${campo.map(col => simbolos[Math.min(col[j], fim)]).join('')}|`);
  linhas.push(borda('[SHA256]'));
  return linhas.join('\n');
}

/* ── O arquivo da chave privada ───────────────────────────────────────────── */

/**
 * O arquivo como o OpenSSH o grava: "openssh-key-v1", sem cifra, com a parte
 * pública dentro. É por ela que o `ssh -i` sabe qual chave está oferecendo,
 * e é por isso que colar o arquivo sem as quebras de linha — o erro de quem
 * o põe num segredo do GitHub — o estraga inteiro.
 */
export function arquivoPrivado(pub: ChavePublica, semente: string): string {
  const conferencia = bytesDaSemente(`${semente}:conferencia`, 4);
  const secreta = juntar(bytesDaSemente(`${semente}:secreta`, 32), pub.blob.slice(-32));
  let bloco = juntar(conferencia, conferencia, cadeia(pub.tipo), cadeia(pub.blob.slice(-32)), cadeia(secreta), cadeia(pub.comentario));
  const falta = (8 - (bloco.length % 8)) % 8;
  bloco = juntar(bloco, Uint8Array.from({ length: falta }, (_, i) => i + 1));
  const corpo = juntar(enc.encode('openssh-key-v1\0'), cadeia('none'), cadeia('none'), cadeia(''), Uint8Array.of(0, 0, 0, 1), cadeia(pub.blob), cadeia(bloco));
  const texto = b64(corpo).replace(/(.{70})/g, '$1\n').replace(/\n$/, '');
  return `-----BEGIN OPENSSH PRIVATE KEY-----\n${texto}\n-----END OPENSSH PRIVATE KEY-----\n`;
}

/** A parte pública guardada no arquivo privado, ou o motivo de ele não se ler. */
export function lerArquivoPrivado(texto: string): { blob: Uint8Array; tipo: TipoDeChave; comentario: string } | 'invalido' {
  const m = /-----BEGIN OPENSSH PRIVATE KEY-----\n([A-Za-z0-9+/=\n]+)\n-----END OPENSSH PRIVATE KEY-----/.exec(texto);
  if (!m) return 'invalido';
  const bytes = deB64(m[1].replace(/\n/g, ''));
  if (!bytes) return 'invalido';
  const magica = enc.encode('openssh-key-v1\0');
  if (!mesmaChave(bytes.slice(0, magica.length), magica)) return 'invalido';
  const v = new DataView(bytes.buffer);
  let i = magica.length;
  const ler = () => { const n = v.getUint32(i); const b = bytes.slice(i + 4, i + 4 + n); i += 4 + n; return b; };
  ler(); ler(); ler();
  i += 4;
  const blob = ler();
  const bloco = ler();
  const tipo = new TextDecoder().decode(blob.slice(4, 4 + new DataView(blob.buffer).getUint32(0))) as TipoDeChave;
  const bv = new DataView(bloco.buffer);
  let j = 8;
  const lerB = () => { const n = bv.getUint32(j); const b = bloco.slice(j + 4, j + 4 + n); j += 4 + n; return b; };
  lerB(); lerB(); lerB();
  const comentario = new TextDecoder().decode(lerB());
  return { blob, tipo, comentario };
}

/* ── O known_hosts ────────────────────────────────────────────────────────── */

function hmacSha1(chave: Uint8Array, msg: Uint8Array): Uint8Array {
  const bloco = new Uint8Array(64);
  bloco.set(chave.length > 64 ? sha1(chave) : chave);
  const ipad = bloco.map(b => b ^ 0x36);
  const opad = bloco.map(b => b ^ 0x5c);
  return sha1(juntar(opad, sha1(juntar(ipad, msg))));
}

/** O nome como o known_hosts o guarda: o endereço, ou "[endereço]:porta" fora da 22. */
export const nomeNoKnownHosts = (host: string, porta = 22) => (porta === 22 ? host : `[${host}]:${porta}`);

/** Uma linha "embaralhada", como o Ubuntu grava por padrão (HashKnownHosts yes). */
export function linhaEmbaralhada(nome: string, chave: ChavePublica, semente: string): string {
  const sal = bytesDaSemente(semente, 20);
  return `|1|${b64(sal)}|${b64(hmacSha1(sal, enc.encode(nome)))} ${chave.tipo} ${b64(chave.blob)}`;
}

function linhaCasa(linha: string, nome: string): boolean {
  const campos = linha.trim().split(/\s+/);
  if (!campos[0] || campos[0].startsWith('#')) return false;
  if (campos[0].startsWith('|1|')) {
    const [, , sal, h] = campos[0].split('|');
    const s = deB64(sal);
    return !!s && b64(hmacSha1(s, enc.encode(nome))) === h;
  }
  return campos[0].split(',').includes(nome);
}

/** O que o known_hosts diz desse nome: nada, a mesma chave, ou outra chave — e em que linha. */
export function conferirNoKnownHosts(texto: string, nome: string, chave: ChavePublica): { estado: 'desconhecido' } | { estado: 'igual' | 'diferente'; linha: number } {
  const linhas = texto.split('\n');
  let diferente: number | null = null;
  for (const [k, l] of linhas.entries()) {
    if (!linhaCasa(l, nome)) continue;
    const campos = l.trim().split(/\s+/);
    if (campos[1] !== chave.tipo) continue;
    const blob = deB64(campos[2] ?? '');
    if (blob && mesmaChave(blob, chave.blob)) return { estado: 'igual', linha: k + 1 };
    diferente ??= k + 1;
  }
  return diferente === null ? { estado: 'desconhecido' } : { estado: 'diferente', linha: diferente };
}

/** O `ssh-keygen -R`: as linhas desse nome saem, e as linhas que saíram são devolvidas. */
export function tirarDoKnownHosts(texto: string, nome: string): { texto: string; tiradas: number[] } {
  const tiradas: number[] = [];
  const ficam = texto.split('\n').filter((l, k) => {
    if (linhaCasa(l, nome)) { tiradas.push(k + 1); return false; }
    return true;
  });
  return { texto: ficam.join('\n'), tiradas };
}
