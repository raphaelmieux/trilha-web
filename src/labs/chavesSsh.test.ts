import { describe, expect, it } from 'vitest';
import {
  arquivoPrivado, blobDe, conferirNoKnownHosts, desenhoDaChave, impressao, lerArquivoPrivado, lerLinhaPublica,
  linhaEmbaralhada, linhaPublica, tirarDoKnownHosts,
} from './chavesSsh';
import { sha256Hex } from './sha256';

/*
  A chave abaixo foi gerada pelo ssh-keygen do OpenSSH 9.6p1 do Ubuntu 24.04,
  e a impressão e o desenho são os que ele escreveu na hora. O simulador tem
  de chegar aos mesmos a partir da linha pública: é a mesma conta, e o
  desenho é o que a pessoa compara com o que o painel do provedor mostra.
*/
const REAL = 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIIFMX4QdSPv/SaBokIGMaYu9/BUq+Wr0dbgW603l3+YQ desbravador@clube';
const DESENHO_REAL = `+--[ED25519 256]--+
|                 |
|   .             |
|  +              |
|   =             |
|  + +   S        |
| * . = .         |
|=.X + *          |
|.@+@.X *         |
|=*O=E+X+.        |
+----[SHA256]-----+`;

describe('as chaves do SSH', () => {
  it('o SHA-256 é o do FIPS 180-4', () => {
    expect(sha256Hex(new TextEncoder().encode('abc'))).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(sha256Hex(new Uint8Array(0))).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    expect(sha256Hex(new TextEncoder().encode('a'.repeat(1000)))).toBe('41edece42d63e8d9bf515a9ba6932e1c20cbc9f5a5d134645adb5db1b9737ea3');
  });

  it('a impressão e o desenho saem como o ssh-keygen escreve', () => {
    const c = lerLinhaPublica(REAL)!;
    expect(c.tipo).toBe('ssh-ed25519');
    expect(c.comentario).toBe('desbravador@clube');
    expect(impressao(c.blob)).toBe('SHA256:CjzPy8utiyTqltMDtkNFzo62PcYtb9pnjOymsvDDrvc');
    expect(desenhoDaChave(c.tipo, c.blob)).toBe(DESENHO_REAL);
  });

  it('o arquivo privado guarda a parte pública, e colado sem as quebras não se lê', () => {
    const pub = { tipo: 'ssh-ed25519' as const, blob: blobDe('ssh-ed25519', 'x'), comentario: 'deploy@runner' };
    const arq = arquivoPrivado(pub, 'x');
    expect(arq.split('\n').every(l => l.length <= 70)).toBe(true);
    const lida = lerArquivoPrivado(arq);
    expect(lida).not.toBe('invalido');
    if (lida !== 'invalido') {
      expect(linhaPublica({ ...lida })).toBe(linhaPublica(pub));
    }
    expect(lerArquivoPrivado(arq.replace(/\n/g, ' '))).toBe('invalido');
  });

  it('o known_hosts acha o nome embaralhado, nota a chave trocada e sai pelo -R', () => {
    const chave = lerLinhaPublica(REAL)!;
    const outra = { ...chave, blob: blobDe('ssh-ed25519', 'servidor reconstruído') };
    const kh = `${linhaEmbaralhada('203.0.113.10', chave, 's1')}\n`;
    expect(conferirNoKnownHosts(kh, '203.0.113.10', chave)).toEqual({ estado: 'igual', linha: 1 });
    expect(conferirNoKnownHosts(kh, '203.0.113.11', chave)).toEqual({ estado: 'desconhecido' });
    expect(conferirNoKnownHosts(kh, '203.0.113.10', outra)).toEqual({ estado: 'diferente', linha: 1 });
    const r = tirarDoKnownHosts(kh, '203.0.113.10');
    expect(r.tiradas).toEqual([1]);
    expect(conferirNoKnownHosts(r.texto, '203.0.113.10', chave)).toEqual({ estado: 'desconhecido' });
  });
});
