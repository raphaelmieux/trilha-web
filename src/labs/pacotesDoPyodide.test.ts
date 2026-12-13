import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fechoDosPacotes, PACOTES_DA_ANALISE } from '../../scripts/pacotesDoPyodide.mjs';

/*
  A build baixa as rodas do pandas e do matplotlib pelo lock do Pyodide. Se o
  fecho perdesse uma dependência, o navegador pediria a roda ao nosso domínio,
  não acharia, e o caderno estouraria no primeiro import — só no Pages, porque
  nas travas o Pyodide do Node buscaria a que falta no CDN sem dizer nada.
*/

const require = createRequire(import.meta.url);
const dir = require.resolve('pyodide/package.json').replace(/package\.json$/, '');
const lock = JSON.parse(readFileSync(`${dir}pyodide-lock.json`, 'utf8'));

describe('as rodas da CC-BE004', () => {
  it('o fecho traz cada dependência que o lock declara, e só uma vez', () => {
    const rodas = fechoDosPacotes(lock);
    const nomes = rodas.map(r => r.nome);
    expect(new Set(nomes).size).toBe(nomes.length);
    for (const r of rodas) {
      for (const dep of lock.packages[r.nome].depends) expect(nomes).toContain(dep);
    }
    expect(nomes).toEqual(expect.arrayContaining([...PACOTES_DA_ANALISE, 'numpy', 'pillow', 'python-dateutil']));
  });

  it('cada roda vem com o arquivo e o sha256 do lock', () => {
    for (const r of fechoDosPacotes(lock)) {
      expect(r.arquivo).toMatch(/\.whl$/);
      expect(r.sha256).toMatch(/^[0-9a-f]{64}$/);
    }
  });

  it('pacote que o lock não tem é recusado, e não pulado', () => {
    expect(() => fechoDosPacotes(lock, ['pandaz'])).toThrow('pandaz');
  });
});
