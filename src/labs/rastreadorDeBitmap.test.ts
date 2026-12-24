import { describe, it, expect } from 'vitest';
import { areaPintada } from './vetor';
import { contornosDaMascara, quantizar, rastrear, semManchas, type Imagem } from './rastreadorDeBitmap';

/*
  O rastreador de bitmap da HM079, sobre imagens desenhadas aqui.

  Um disco escuro num fundo claro tem de sair como duas manchas, com a área
  do disco; um anel tem de sair com o furo; e cada um dos três controles tem
  de mudar o resultado do jeito que a lição diz — menos cores, menos
  camadas; mais manchas, menos sujeira; suavização, curva em vez de escadinha.
*/

const imagem = (largura: number, altura: number, cor: (x: number, y: number) => [number, number, number]): Imagem => {
  const dados = new Uint8ClampedArray(largura * altura * 4);
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      const [r, g, b] = cor(x, y);
      dados.set([r, g, b, 255], (y * largura + x) * 4);
    }
  }
  return { largura, altura, dados };
};
const CLARO: [number, number, number] = [240, 232, 220];
const ESCURO: [number, number, number] = [40, 30, 30];
const MEIO: [number, number, number] = [180, 110, 80];
const disco = (cx: number, cy: number, r: number) => (x: number, y: number) => Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= r;

describe('o rastreador de bitmap', () => {
  const discoEscuro = imagem(40, 40, (x, y) => (disco(20, 20, 12)(x, y) ? ESCURO : CLARO));

  it('um disco escuro sai como a mancha clara do fundo e a escura do disco, com a área dele', () => {
    const camadas = rastrear(discoEscuro, { cores: 2, suavizacao: 0, manchas: 0 });
    expect(camadas.map(c => c.cor)).toEqual(['#F0E8DC', '#281E1E']);
    expect(areaPintada(camadas[0].contornos)).toBeCloseTo(1600, 0);
    expect(areaPintada(camadas[1].contornos)).toBeCloseTo(Math.PI * 144, -1);
  });

  it('a suavização troca a escadinha por curvas, e quanto mais alta, menos nós', () => {
    const nos = (suavizacao: number) => rastrear(discoEscuro, { cores: 2, suavizacao, manchas: 0 })[1].contornos[0].nos;
    expect(nos(0).every(n => n.entrada === null)).toBe(true);
    expect(nos(2).every(n => n.entrada !== null)).toBe(true);
    expect(nos(2).length).toBeLessThan(nos(0).length);
    expect(nos(6).length).toBeLessThan(nos(2).length);
    /* Com pouca suavização o disco liso tem a área do círculo de verdade. */
    const [, liso] = rastrear(discoEscuro, { cores: 2, suavizacao: 2, manchas: 0 });
    expect(Math.abs(areaPintada(liso.contornos) - Math.PI * 144) / (Math.PI * 144)).toBeLessThan(0.02);
  });

  it('o anel sai com o furo, e o furo não se pinta', () => {
    const anel = imagem(40, 40, (x, y) => (disco(20, 20, 14)(x, y) && !disco(20, 20, 6)(x, y) ? ESCURO : CLARO));
    const [, escura] = rastrear(anel, { cores: 2, suavizacao: 0, manchas: 0 });
    expect(escura.contornos).toHaveLength(2);
    expect(areaPintada(escura.contornos)).toBeCloseTo(Math.PI * (196 - 36), -1);
  });

  it('duas regiões que se tocam só pela quina saem separadas', () => {
    const quina = new Uint8Array([1, 0, 0, 1]);
    expect(contornosDaMascara(quina, 2, 2)).toHaveLength(2);
  });

  it('menos cores, menos camadas: a foto de três tons vira dois', () => {
    const tres = imagem(30, 10, x => (x < 10 ? CLARO : x < 20 ? MEIO : ESCURO));
    expect(rastrear(tres, { cores: 3, suavizacao: 0, manchas: 0 })).toHaveLength(3);
    expect(rastrear(tres, { cores: 2, suavizacao: 0, manchas: 0 })).toHaveLength(2);
    expect(quantizar(tres, 3).paleta.map(c => c.map(Math.round))).toEqual([CLARO, MEIO, ESCURO]);
  });

  it('a mesma foto com os mesmos controles dá sempre o mesmo desenho', () => {
    const a = rastrear(discoEscuro, { cores: 4, suavizacao: 2, manchas: 3 });
    const b = rastrear(discoEscuro, { cores: 4, suavizacao: 2, manchas: 3 });
    expect(a).toEqual(b);
  });

  it('as manchas pequenas somem, e o furo pequeno se tapa', () => {
    const sujeira = imagem(40, 40, (x, y) => (disco(20, 20, 12)(x, y) ? (x === 20 && y === 20 ? CLARO : ESCURO)
      : x === 3 && y === 3 ? ESCURO : CLARO));
    const [, comSujeira] = rastrear(sujeira, { cores: 2, suavizacao: 0, manchas: 0 });
    expect(comSujeira.contornos).toHaveLength(3);
    const [, limpa] = rastrear(sujeira, { cores: 2, suavizacao: 0, manchas: 4 });
    expect(limpa.contornos).toHaveLength(1);
  });

  it('o vazio que toca a borda é fundo, e não furo a tapar', () => {
    const m = new Uint8Array([1, 1, 1, 0, 1, 1, 1, 1, 1]);
    expect([...semManchas(m, 3, 3, 4)]).toEqual([1, 1, 1, 0, 1, 1, 1, 1, 1]);
    const furo = new Uint8Array([1, 1, 1, 1, 0, 1, 1, 1, 1]);
    expect([...semManchas(furo, 3, 3, 4)]).toEqual([1, 1, 1, 1, 1, 1, 1, 1, 1]);
  });

  it('o transparente vira o papel branco de trás', () => {
    const vazio: Imagem = { largura: 2, altura: 1, dados: new Uint8ClampedArray([0, 0, 0, 0, 0, 0, 0, 255]) };
    expect(rastrear(vazio, { cores: 2, suavizacao: 0, manchas: 0 }).map(c => c.cor)).toEqual(['#FFFFFF', '#000000']);
  });
});
