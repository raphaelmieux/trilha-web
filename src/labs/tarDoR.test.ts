import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { garantirPacotesDoR } from '../../scripts/pacotesDoR.mjs';
import { descomprimir, lerTar } from './tarDoR';

/*
  O desempacotador dos pacotes do ggplot2. Ele substitui o untar() do R, que
  não volta no navegador, e erra calado se errar: um arquivo a menos na
  biblioteca e o library(ggplot2) falha sem dizer por quê.
*/

const cabecalho = (nome: string, tamanho: number, tipo = '0', prefixo = '') => {
  const h = new Uint8Array(512);
  const escrever = (texto: string, pos: number) => h.set(new TextEncoder().encode(texto), pos);
  escrever(nome, 0);
  escrever(tamanho.toString(8).padStart(11, '0') + '\0', 124);
  escrever(tipo, 156);
  escrever('ustar\0', 257);
  if (prefixo) escrever(prefixo, 345);
  return h;
};

const bloco = (dados: Uint8Array) => {
  const b = new Uint8Array(Math.ceil(dados.length / 512) * 512);
  b.set(dados);
  return b;
};

const juntar = (...partes: Uint8Array[]) => {
  const total = new Uint8Array(partes.reduce((n, p) => n + p.length, 0) + 1024);
  let pos = 0;
  for (const p of partes) { total.set(p, pos); pos += p.length; }
  return total;
};

describe('lerTar', () => {
  it('lê pastas, arquivos, o prefixo do ustar e os nomes longos do GNU e do POSIX', () => {
    const um = new TextEncoder().encode('Package: x\n');
    const longo = 'x/' + 'a'.repeat(120) + '.R';
    const pax = new TextEncoder().encode(`${`  path=${longo}\n`.length + 0} path=${longo}\n`);
    const tar = juntar(
      cabecalho('x/', 0, '5'),
      cabecalho('DESCRIPTION', um.length, '0', 'x'), bloco(um),
      cabecalho('././@LongLink', longo.length, 'L'), bloco(new TextEncoder().encode(longo)),
      cabecalho('cortado', 2, '0'), bloco(new TextEncoder().encode('ok')),
      cabecalho('PaxHeader', pax.length, 'x'), bloco(pax),
      cabecalho('cortado2', 2, '0'), bloco(new TextEncoder().encode('pq')),
    );
    const lidos = lerTar(tar);
    expect(lidos.map(a => [a.caminho, a.pasta])).toEqual([
      ['x', true],
      ['x/DESCRIPTION', false],
      [longo, false],
      [longo, false],
    ]);
    expect(new TextDecoder().decode(lidos[1].dados)).toBe('Package: x\n');
    expect(new TextDecoder().decode(lidos[3].dados)).toBe('pq');
  });

  it('desempacota cada pacote da lista com o DESCRIPTION dele dentro', async () => {
    const pacotes = await garantirPacotesDoR(`${process.cwd()}/.cache/webr-pacotes`);
    for (const pacote of pacotes) {
      const gz = new Uint8Array(await readFile(`${process.cwd()}/.cache/webr-pacotes/${pacote.arquivo}`));
      const tar = await descomprimir(gz);
      expect(Buffer.from(tar).equals(gunzipSync(gz)), pacote.nome).toBe(true);
      const caminhos = lerTar(tar).map(a => a.caminho);
      expect(caminhos, pacote.nome).toContain(`${pacote.nome}/DESCRIPTION`);
      expect(caminhos, pacote.nome).toContain(`${pacote.nome}/NAMESPACE`);
    }
  }, 120_000);
});
