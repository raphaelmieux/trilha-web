import { describe, it, expect } from 'vitest';
import { pecasDaFaixa, ultimasDaFaixa } from './ultimasDaFaixa';

/* O "Na faixa" da página inicial: as últimas peças que a pessoa ganhou. */

describe('as últimas peças da Faixa', () => {
  const pecas = pecasDaFaixa();

  it('toda peça solta tem insígnia, e nenhuma insígnia tem duas peças', () => {
    expect(pecas.length).toBeGreaterThan(100);
    const codigos = pecas.map(p => p.insignia);
    expect(codigos.every(Boolean)).toBe(true);
    expect(new Set(codigos).size).toBe(codigos.length);
  });

  it('vêm da mais recente para a mais antiga, no limite pedido', () => {
    const [a, b, c] = pecas;
    const r = ultimasDaFaixa([
      { code: a.insignia!, conquistadaEm: '2026-12-01T10:00:00Z' },
      { code: b.insignia!, conquistadaEm: '2026-12-20T10:00:00Z' },
      { code: c.insignia!, conquistadaEm: '2026-12-10T10:00:00Z' },
    ], 2, pecas);
    expect(r.map(p => p.id)).toEqual([b.id, c.id]);
  });

  /* Pôr no começo a que não tem data afirmaria que ela foi a última. */
  it('a sem data vai para o fim, e a insígnia sem peça é pulada sem buraco', () => {
    const [a, b] = pecas;
    const r = ultimasDaFaixa([
      { code: a.insignia! },
      { code: 'nao_existe' },
      { code: b.insignia!, conquistadaEm: '2026-12-20T10:00:00Z' },
    ], 4, pecas);
    expect(r.map(p => p.id)).toEqual([b.id, a.id]);
  });
});
