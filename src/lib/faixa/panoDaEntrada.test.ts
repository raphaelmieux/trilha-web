import { describe, it, expect } from 'vitest';
import { pecasDaFaixa } from './ultimasDaFaixa';
import {
  ALTURA_UTIL_DO_PANO, FOLGA_NO_PANO, VOLTA_MINIMA, alturaNoPano, colunasDaEmenda, colunasDoPano,
  filaDoPano, larguraDaVolta, miniaturaDe,
} from './panoDaEntrada';

/*
  O pano da tela de entrar: todas as peças, duas de altura no mínimo, os
  materiais espalhados e a volta sem emenda. `PanoDaEntrada` só desenha o que
  estas contas dizem.
*/

const pecas = pecasDaFaixa();
const fila = filaDoPano(pecas);
const colunas = colunasDoPano(fila);

describe('o pano da tela de entrar', () => {
  it('leva todas as peças da Faixa, cada uma uma vez', () => {
    expect(pecas.length).toBeGreaterThan(500);
    const ids = colunas.flatMap(c => c.pecas.map(p => p.id));
    expect(ids).toHaveLength(pecas.length);
    expect(new Set(ids).size).toBe(pecas.length);
  });

  /* O pedido do dono da plataforma: lugar para dois emblemas, um embaixo do
     outro. Os dois maiores da Faixa são dois patches. */
  it('cabe dois patches um embaixo do outro, e qualquer par de peças', () => {
    const maior = Math.max(...pecas.map(alturaNoPano));
    expect(maior).toBe(alturaNoPano({ material: 'patch', h: 0 }));
    expect(2 * maior + FOLGA_NO_PANO).toBeLessThanOrEqual(ALTURA_UTIL_DO_PANO);
  });

  it('nenhuma coluna passa da altura útil, e só a última pode ter uma peça só', () => {
    for (const c of colunas) {
      const altura = c.pecas.reduce((s, p) => s + alturaNoPano(p), 0) + FOLGA_NO_PANO * (c.pecas.length - 1);
      expect(altura).toBeLessThanOrEqual(ALTURA_UTIL_DO_PANO);
    }
    expect(colunas.slice(0, -1).every(c => c.pecas.length >= 2)).toBe(true);
  });

  /* Intercalar por rodadas esgotava os catorze patches cedo, e o fim do pano
     eram minutos só de pins. Espalhado, o maior buraco entre dois patches é
     perto da média. */
  it('espalha cada material pela fila inteira', () => {
    for (const material of ['patch', 'button', 'button-aureo', 'pin-curioso'] as const) {
      const posicoes = fila.flatMap((p, i) => (p.material === material ? [i] : []));
      const media = fila.length / posicoes.length;
      const buracos = posicoes.slice(1).map((x, i) => x - posicoes[i]);
      expect(Math.max(...buracos), material).toBeLessThanOrEqual(Math.ceil(media) + 1);
      expect(posicoes[0], material).toBeLessThan(media);
      expect(fila.length - 1 - posicoes[posicoes.length - 1], material).toBeLessThan(media);
    }
  });

  it('é a mesma fila em toda visita', () => {
    expect(filaDoPano(pecasDaFaixa()).map(p => p.id)).toEqual(fila.map(p => p.id));
  });

  /* A volta anda a largura das colunas com a folga de cada uma, e a emenda
     repete o começo: no fim da volta a primeira coluna da emenda está onde a
     primeira coluna estava no início. */
  it('repete no fim o começo, o bastante para cobrir a tela, sem repetir a fila toda', () => {
    const emenda = colunasDaEmenda(colunas);
    expect(emenda.map(c => c.pecas[0].id)).toEqual(colunas.slice(0, emenda.length).map(c => c.pecas[0].id));
    expect(larguraDaVolta(emenda)).toBeGreaterThanOrEqual(VOLTA_MINIMA);
    expect(emenda.length).toBeLessThan(colunas.length / 3);
    expect(larguraDaVolta(colunas)).toBe(colunas.reduce((s, c) => s + c.largura + FOLGA_NO_PANO, 0));
  });
});

describe('a arte do pano', () => {
  it('é a miniatura, na mesma árvore de pastas', () => {
    expect(miniaturaDe('assets/specialties/AP034.png')).toBe('assets/miniaturas/specialties/AP034.webp');
    expect(miniaturaDe('assets/pins/ada_lovelace.png')).toBe('assets/miniaturas/pins/ada_lovelace.webp');
  });

  it('toda peça com arte troca o PNG pela miniatura', () => {
    const comArte = pecas.filter(p => p.arte);
    expect(comArte.length).toBeGreaterThan(100);
    for (const p of comArte) expect(miniaturaDe(p.arte!), p.id).toMatch(/^assets\/miniaturas\/[^/]+\/.+\.webp$/);
  });
});
