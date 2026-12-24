import { describe, expect, it } from 'vitest';
import {
  ajusteDaCaixa, apagarComBorracha, areaDoRastro, centroDe, contornoNaCaixa, cortarContorno, encaixar,
  girarObjeto, refletirObjeto, riscoEmContorno, simplificar, simplificarContorno, suavizar,
} from './ferramentasVetoriais';
import { areaPintada, caixaDosContornos, contornoDoRetangulo, type Ponto } from './vetor';
import type { Caminho, Forma, Objeto, Texto } from './design';

const retangulo = (x: number, y: number, l: number, a: number): Forma =>
  ({ id: 'r', nome: 'Retângulo', tipo: 'retangulo', x, y, largura: l, altura: a, preenchimento: '#336699' });

describe('o traço à mão livre', () => {
  it('simplificar tira os pontos de uma reta e guarda as quinas', () => {
    const reta = Array.from({ length: 50 }, (_, i) => ({ x: i, y: 0 }));
    expect(simplificar(reta, 1)).toHaveLength(2);
    const l: Ponto[] = [...Array.from({ length: 20 }, (_, i) => ({ x: i, y: 0 })), ...Array.from({ length: 20 }, (_, i) => ({ x: 19, y: i + 1 }))];
    expect(simplificar(l, 1).map(p => `${p.x},${p.y}`)).toEqual(['0,0', '19,0', '19,20']);
  });

  it('o risco de duzentos pontos vira um caminho de poucos nós, que passa pelas pontas', () => {
    const pts = Array.from({ length: 200 }, (_, i) => ({ x: i, y: 30 * Math.sin(i / 20) }));
    const c = riscoEmContorno(pts, 2, null)!;
    expect(c.nos.length).toBeLessThan(25);
    expect(c.nos.length).toBeGreaterThan(3);
    expect(c.nos[0]).toMatchObject({ x: 0, y: 0, entrada: null });
    expect(c.nos[c.nos.length - 1].saida).toBeNull();
    expect(c.fechado).toBe(false);
  });

  it('fecha quando a ponta volta perto do começo, e não fecha um risco curto', () => {
    const volta = Array.from({ length: 60 }, (_, i) => ({ x: 50 + 40 * Math.cos((i / 60) * 2 * Math.PI), y: 50 + 40 * Math.sin((i / 60) * 2 * Math.PI) }));
    const c = riscoEmContorno(volta, 1, 10)!;
    expect(c.fechado).toBe(true);
    expect(c.nos.every(n => n.entrada && n.saida)).toBe(true);
    expect(riscoEmContorno([{ x: 0, y: 0 }, { x: 0.2, y: 0.2 }], 1, 10)).toBeNull();
  });

  it('a curvatura passa por cada ponto clicado, com alças só por dentro', () => {
    const c = suavizar([{ x: 0, y: 0 }, { x: 50, y: 40 }, { x: 100, y: 0 }], false);
    expect(c.nos.map(n => [n.x, n.y])).toEqual([[0, 0], [50, 40], [100, 0]]);
    expect(c.nos[1].tipo).toBe('suave');
    /* As alças do nó do meio ficam na mesma reta, deitada: é o topo da curva. */
    expect(c.nos[1].entrada!.y).toBe(40);
    expect(c.nos[1].saida!.y).toBe(40);
    expect(c.nos[0].entrada).toBeNull();
  });
});

describe('simplificar um caminho que já existe', () => {
  it('tira os nós sobrando de um traço, e deixa em paz o que não tem sobra', () => {
    const tremido = suavizar(Array.from({ length: 40 }, (_, i) => ({ x: i * 5, y: 50 + (i % 2) * 0.6 })), false);
    const liso = simplificarContorno(tremido, 2);
    expect(liso.nos.length).toBeLessThan(6);
    expect([liso.nos[0].x, liso.nos[liso.nos.length - 1].x]).toEqual([0, 195]);
    const quadrado = contornoDoRetangulo(0, 0, 10, 10);
    expect(simplificarContorno(quadrado, 2)).toBe(quadrado);
  });
});

describe('polígono e estrela', () => {
  it('ocupam a caixa inteira, e não o círculo em que os vértices moram', () => {
    for (const forma of ['triangulo', 'poligono', 'estrela'] as const) {
      const c = contornoNaCaixa(forma, { x: 10, y: 20, largura: 100, altura: 80 });
      const b = caixaDosContornos([c]);
      expect(b).toEqual({ x: 10, y: 20, largura: 100, altura: 80 });
    }
  });

  it('a estrela tem dez nós e o hexágono seis', () => {
    expect(contornoNaCaixa('estrela', { x: 0, y: 0, largura: 10, altura: 10 }).nos).toHaveLength(10);
    expect(contornoNaCaixa('poligono', { x: 0, y: 0, largura: 10, altura: 10 }).nos).toHaveLength(6);
  });
});

describe('girar, refletir', () => {
  it('girar 90 graus deita o retângulo em pé, em volta do centro', () => {
    const r = retangulo(0, 0, 100, 20);
    const g = girarObjeto(r, centroDe([r]), 90) as Caminho;
    expect(g.tipo).toBe('caminho');
    expect(g.nome).toBe('Retângulo');
    expect([g.x, g.y, g.largura, g.altura]).toEqual([40, -40, 20, 100]);
  });

  it('girar 360 não muda nada, e texto não gira', () => {
    const r = retangulo(0, 0, 100, 20);
    expect(girarObjeto(r, { x: 0, y: 0 }, 360)).toBe(r);
    const t: Texto = {
      id: 't', nome: 'T', tipo: 'texto', texto: 'Oi', x: 0, y: 0, largura: 50,
      familia: 'Arial', peso: 400, corpo: 16, entrelinha: 1.4, cor: '#000000', alinhamento: 'esquerda',
    };
    expect(girarObjeto(t, { x: 0, y: 0 }, 30)).toBeNull();
    expect(refletirObjeto(t, { x: 0, y: 0 }, 'vertical')).toBeNull();
  });

  it('refletir na vertical leva a forma para o outro lado do eixo', () => {
    const tri: Caminho = {
      id: 'c', nome: 'Triângulo', tipo: 'caminho', x: 0, y: 0, largura: 10, altura: 10,
      contornos: [contornoNaCaixa('triangulo', { x: 0, y: 0, largura: 10, altura: 10 })], preenchimento: '#000000', traco: null,
    };
    const ref = refletirObjeto(tri, { x: 20, y: 0 }, 'vertical') as Caminho;
    expect([ref.x, ref.largura]).toEqual([30, 10]);
    const r = refletirObjeto(retangulo(0, 0, 10, 4), { x: 20, y: 0 }, 'vertical') as Forma;
    expect(r.x).toBe(30);
  });
});

describe('a tesoura', () => {
  const quadrado = contornoDoRetangulo(0, 0, 10, 10);

  it('corta o fechado e deixa as duas pontas no mesmo lugar', () => {
    const [aberto] = cortarContorno(quadrado, 2);
    expect(aberto.fechado).toBe(false);
    expect(aberto.nos).toHaveLength(5);
    expect([aberto.nos[0].x, aberto.nos[0].y]).toEqual([aberto.nos[4].x, aberto.nos[4].y]);
  });

  it('parte o aberto em dois, e na ponta não corta nada', () => {
    const [aberto] = cortarContorno(quadrado, 0);
    const pedacos = cortarContorno(aberto, 2);
    expect(pedacos.map(p => p.nos.length)).toEqual([3, 3]);
    expect(cortarContorno(aberto, 0)).toEqual([aberto]);
    expect(cortarContorno(aberto, 4)).toEqual([aberto]);
  });
});

describe('a borracha', () => {
  it('tira o pedaço por onde passou, e o resto continua', () => {
    const r = retangulo(0, 0, 100, 40);
    const area = areaDoRastro([{ x: 50, y: -10 }, { x: 50, y: 50 }], 8);
    const r2 = apagarComBorracha(r, area) as Caminho;
    expect(r2.tipo).toBe('caminho');
    const sobra = areaPintada(r2.contornos);
    expect(sobra).toBeLessThan(4000 - 500);
    expect(sobra).toBeGreaterThan(4000 - 800);
  });

  it('o rastro fora da forma não muda nada, e o que cobre tudo some', () => {
    const r = retangulo(0, 0, 10, 10);
    expect(apagarComBorracha(r, areaDoRastro([{ x: 100, y: 100 }, { x: 120, y: 100 }], 5))).toBeNull();
    expect(apagarComBorracha(r, areaDoRastro([{ x: 5, y: 5 }], 20))).toBe('sumiu');
  });

  it('o caminho aberto, sem área, não apaga', () => {
    const linha: Objeto = {
      id: 'l', nome: 'Linha', tipo: 'caminho', x: 0, y: 0, largura: 10, altura: 0, preenchimento: null,
      contornos: [{ fechado: false, nos: [{ x: 0, y: 0, entrada: null, saida: null, tipo: 'canto' }, { x: 10, y: 0, entrada: null, saida: null, tipo: 'canto' }] }],
      traco: { cor: '#000000', espessura: 2, extremidade: 'reta' },
    };
    expect(apagarComBorracha(linha, areaDoRastro([{ x: 5, y: 0 }], 5))).toBeNull();
  });
});

describe('as guias', () => {
  it('encaixa só a menos da tolerância, e na mais perto', () => {
    expect(encaixar(103, [100, 200], 5)).toBe(100);
    expect(encaixar(110, [100, 200], 5)).toBe(110);
    expect(encaixar(104, [100, 106], 5)).toBe(106);
  });

  it('a borda, o meio ou a outra borda da caixa encostam na guia', () => {
    const c = { x: 98, y: 0, largura: 50, altura: 50 };
    expect(ajusteDaCaixa(c, { x: [100], y: [] }, 4)).toEqual({ dx: 2, dy: 0 });
    expect(ajusteDaCaixa(c, { x: [124], y: [] }, 4)).toEqual({ dx: 1, dy: 0 });
    expect(ajusteDaCaixa(c, { x: [], y: [] }, 4)).toEqual({ dx: 0, dy: 0 });
  });
});
