import { describe, it, expect } from 'vitest';
import { bashC } from './bashSimulado';
import { arquivosDoDisco } from './bashSistema';
import { bashDisponivel, rodarNoBash, CASA, normalizarBash } from './bashDeVerdade';
import { CASOS_BASH, AGORA_DOS_CASOS, sistemaDoCaso, type CasoDeBash } from './casosDeBash';

/*
  O simulador de bash, conferido duas vezes — pela razão do de C, do de Go e
  dos outros.

  Cada caso diz o que o bash 5.2.21 escreve: a saída, o erro, o código e o que
  ficou no disco. O simulador tem de escrever o mesmo — e o bash de verdade
  também, rodando os mesmos comandos no CI. Se discordam, a lição ensina a
  reconhecer uma mensagem que o computador do clube não vai mostrar.
*/

const ordenadas = (t: string, ordenar?: boolean) => (ordenar ? t.split('\n').sort().join('\n') : t);

/* A hora de verdade não é a do simulador: os arquivos vão para lá com a mesma distância até agora. */
function arquivosDeVerdade(c: CasoDeBash) {
  const agora = Math.round(Date.now() / 1000);
  return Object.fromEntries(Object.entries(c.arquivos ?? {}).map(([k, v]) =>
    [k, typeof v === 'string' ? v : { ...v, mtime: v.mtime !== undefined ? agora - (AGORA_DOS_CASOS - v.mtime) : undefined }]));
}

describe('o simulador de bash escreve o que o bash escreve', () => {
  it('tem casos de cano, de script, de permissão e de erro', () => {
    expect(CASOS_BASH.length).toBeGreaterThanOrEqual(50);
    expect(CASOS_BASH.some(c => c.codigo === 127)).toBe(true);
    expect(CASOS_BASH.some(c => c.erro.includes('Permission denied'))).toBe(true);
    expect(CASOS_BASH.some(c => c.erro.includes('syntax error'))).toBe(true);
  });

  for (const c of CASOS_BASH) {
    it(c.nome, () => {
      const r = bashC(sistemaDoCaso(c), CASA, c.comando, { entrada: c.entrada });
      expect(ordenadas(normalizarBash(r.saida), c.ordenar)).toBe(ordenadas(c.saida, c.ordenar));
      expect(normalizarBash(r.erro)).toBe(c.erro);
      expect(r.codigo).toBe(c.codigo);
      expect(arquivosDoDisco(r.sistema.disco, CASA)).toEqual(c.depois);
    });
  }
});

describe.runIf(bashDisponivel())('o bash de verdade escreve o que os casos dizem', () => {
  for (const c of CASOS_BASH) {
    it(c.nome, () => {
      const r = rodarNoBash(arquivosDeVerdade(c), c.comando, c.entrada ?? '', c.pastas ?? []);
      expect(ordenadas(r.saida, c.ordenar)).toBe(ordenadas(c.saida, c.ordenar));
      expect(r.erro).toBe(c.erro);
      expect(r.codigo).toBe(c.codigo);
      expect(r.depois).toEqual(c.depois);
    }, 30_000);
  }
});
