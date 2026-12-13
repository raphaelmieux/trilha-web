import { describe, expect, it } from 'vitest';
import { fechoDoR, lerIndice, lerManifesto } from '../../scripts/pacotesDoR.mjs';

/*
  A lista dos pacotes de R que a build baixa. Ela é escrita por
  `node scripts/pacotesDoR.mjs --atualizar`, a partir do índice do
  repositório do webR, e estas travas conferem o que se pode conferir sem
  rede: que o ggplot2 está nela com o que ele pede, que cada arquivo tem o MD5
  que a build confere, e que toda licença é das que a AGPL aceita.
*/

describe('pacotesDoR.json', () => {
  it('tem o ggplot2 e os pacotes de que ele depende, cada um com o MD5', async () => {
    const lista = await lerManifesto();
    const nomes = lista.map(p => p.nome);
    for (const nome of ['ggplot2', 'rlang', 'scales', 'gtable', 'vctrs', 'cli']) expect(nomes).toContain(nome);
    for (const p of lista) {
      expect(p.md5, p.nome).toMatch(/^[0-9a-f]{32}$/);
      expect(p.arquivo, p.nome).toBe(`${p.nome}_${p.versao}.tgz`);
    }
  });

  it('toda licença é compatível com a AGPL', async () => {
    for (const p of await lerManifesto()) {
      expect(p.licenca, p.nome).toMatch(/^(MIT|Apache License 2\.0|GPL)/);
    }
  });

  it('o fecho segue Depends e Imports, e não os pacotes que vêm com o R', () => {
    const indice = lerIndice([
      'Package: a\nVersion: 1\nImports: b (>= 1.0), grid, stats\nMD5sum: x\nFile: a_1.tgz',
      'Package: b\nVersion: 2\nDepends: R (>= 4.0), c\nMD5sum: y',
      'Package: c\nVersion: 3\nMD5sum: z',
      'Package: d\nVersion: 4\nMD5sum: w',
    ].join('\n\n'));
    expect(fechoDoR(indice, ['a']).map(p => p.nome)).toEqual(['a', 'b', 'c']);
    expect(fechoDoR(indice, ['a'])[1].arquivo).toBe('b_2.tgz');
  });
});
