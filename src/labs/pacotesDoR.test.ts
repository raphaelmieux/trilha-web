import { describe, expect, it } from 'vitest';
import { DA_PASTA, fechoDoR, lerIndice, lerManifesto } from '../../scripts/pacotesDoR.mjs';
import { fechoNaLista } from './fechoDoR';

/*
  A lista dos pacotes de R que a build baixa. Ela é escrita por
  `node scripts/pacotesDoR.mjs --atualizar`, a partir do índice do
  repositório do webR, e estas travas conferem o que se pode conferir sem
  rede: que o ggplot2 e os pacotes do fluxo de dados estão nela com o que eles
  pedem, que cada arquivo tem o MD5 que a build confere, que toda licença é
  das que a AGPL aceita, e que os três pacotes da pasta do R 4.5 vêm de lá.
*/

describe('pacotesDoR.json', () => {
  it('tem o ggplot2 e os pacotes de que ele depende, cada um com o MD5', async () => {
    const lista = await lerManifesto();
    const nomes = lista.map(p => p.nome);
    for (const nome of ['ggplot2', 'rlang', 'scales', 'gtable', 'vctrs', 'cli', 'jsonlite', 'DBI', 'RSQLite', 'testthat']) expect(nomes).toContain(nome);
    for (const p of lista) {
      expect(p.md5, p.nome).toMatch(/^[0-9a-f]{32}$/);
      expect(p.arquivo, p.nome).toBe(`${p.nome}_${p.versao}.tgz`);
    }
  });

  it('toda licença é compatível com a AGPL', async () => {
    for (const p of await lerManifesto()) {
      expect(p.licenca, p.nome).toMatch(/^(MIT|Apache License 2\.0|GPL|LGPL)/);
    }
  });

  it('os pacotes que não carregam da pasta do R 4.6 vêm da do 4.5, e só eles', async () => {
    const lista = await lerManifesto();
    for (const p of lista) expect(p.pasta, p.nome).toBe(DA_PASTA[p.nome]);
    expect(Object.keys(DA_PASTA).sort()).toEqual(['bit', 'bit64', 'RSQLite'].sort());
  });

  it('cada pacote diz de quem depende, e o fecho de um não arrasta o outro', async () => {
    const lista = await lerManifesto();
    const nomes = new Set(lista.map(p => p.nome));
    for (const p of lista) for (const d of p.depende) expect(nomes.has(d), `${p.nome} → ${d}`).toBe(true);
    const doGgplot = fechoNaLista(lista, ['ggplot2']).map(p => p.nome);
    expect(doGgplot).not.toContain('testthat');
    expect(doGgplot).not.toContain('RSQLite');
    const doFluxo = fechoNaLista(lista, ['jsonlite', 'RSQLite', 'testthat']).map(p => p.nome);
    expect(doFluxo).not.toContain('ggplot2');
    expect(doFluxo).toEqual(expect.arrayContaining(['bit64', 'bit', 'DBI', 'blob', 'waldo', 'brio']));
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
