import { describe, it, expect } from 'vitest';
import { ajustar, girar, novaImagem, recortar, AJUSTE_NEUTRO, type Imagem } from './raster';
import {
  CONTEXTO_INICIAL, METAS_DA_FOTO, diferencaDeCor, enquadrada, inverso, medidasDoProjeto, tratada,
  type ArquivoNaPasta, type ContextoDoProjetoDeFoto,
} from './projetoDeFotoDaHm090';

/*
  O projeto de fotografia da HM090.

  O que só estas contas podem errar: o recorte passando por tratamento, porque
  muda o tamanho e mexe na média das cores; o giro passando por tratamento,
  porque reamostra; e a original apagada por uma exportação com o mesmo nome.
*/

/** Uma foto de mentira, num degradê liso: girar reamostra sem inventar cor. */
function foto(largura = 120, altura = 80): Imagem {
  const img = novaImagem(largura, altura);
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      const k = (y * largura + x) * 4;
      img.px[k] = 40 + Math.round((x / largura) * 160);
      img.px[k + 1] = 60 + Math.round((y / altura) * 120);
      img.px[k + 2] = 120;
      img.px[k + 3] = 255;
    }
  }
  return img;
}

const arquivo = (nome: string, imagem: Imagem, original: boolean): ArquivoNaPasta =>
  ({ nome, formato: 'jpg', qualidade: original ? null : 85, bytes: 1000, imagem, original });

function aberta(atual?: (o: Imagem) => Imagem): ContextoDoProjetoDeFoto {
  const original = foto();
  return {
    ...CONTEXTO_INICIAL, original, nomeOriginal: 'trilha.jpg', atual: atual ? atual(original) : original,
    pasta: [arquivo('trilha.jpg', original, true)],
  };
}

const feitas = (c: ContextoDoProjetoDeFoto) => METAS_DA_FOTO.filter(m => m.feita(c)).map(m => m.id);

describe('o projeto de fotografia', () => {
  it('abre com nenhuma meta verde, e a foto aberta sozinha também não fecha nada', () => {
    expect(feitas(CONTEXTO_INICIAL)).toEqual([]);
    expect(feitas(aberta())).toEqual([]);
  });

  it('a foto é de quem a abriu só com a caixa marcada', () => {
    const c = aberta();
    expect(METAS_DA_FOTO[0].feita(c)).toBe(false);
    expect(METAS_DA_FOTO[0].feita({ ...c, minha: true })).toBe(true);
  });

  it('quem aparece sem licença deixa a tarefa por fazer, com a dica', () => {
    const licenca = METAS_DA_FOTO.find(m => m.id === 'licenca')!;
    expect(licenca.feita({ ...aberta(), quemAparece: 'sem-licenca' })).toBe(false);
    expect(licenca.dicas!({ ...aberta(), quemAparece: 'sem-licenca' })).toHaveLength(1);
    expect(licenca.feita({ ...aberta(), quemAparece: 'com-licenca' })).toBe(true);
    expect(licenca.feita({ ...aberta(), quemAparece: 'ninguem' })).toBe(true);
  });
});

describe('enquadrar e tratar são duas contas', () => {
  it('recortar enquadra, e não trata', () => {
    const c = aberta(o => recortar(o, { x: 20, y: 10, l: 60, a: 40 }));
    expect(enquadrada(c)).toBe(true);
    expect(tratada(c)).toBe(false);
    expect(diferencaDeCor(c.original!, c.atual!)).toBeLessThan(1);
  });

  it('girar enquadra, e o que ele reamostra não conta como tratamento', () => {
    const c = aberta(o => girar(o, 4));
    expect(enquadrada(c)).toBe(true);
    expect(tratada(c)).toBe(false);
  });

  it('mexer na luz trata, mesmo depois de recortar', () => {
    const c = aberta(o => ajustar(recortar(o, { x: 20, y: 10, l: 60, a: 40 }), { ...AJUSTE_NEUTRO, exposicao: 1 }));
    expect(enquadrada(c)).toBe(true);
    expect(tratada(c)).toBe(true);
  });

  it('a foto intocada não está enquadrada nem tratada', () => {
    const c = aberta();
    expect(enquadrada(c)).toBe(false);
    expect(tratada(c)).toBe(false);
  });

  it('o mapa ao contrário desfaz o mapa', () => {
    const m = girar(foto(), 10).mapa;
    const inv = inverso(m)!;
    const [x, y] = [m.a * 7 + m.c * 3 + m.e, m.b * 7 + m.d * 3 + m.f];
    expect(inv.a * x + inv.c * y + inv.e).toBeCloseTo(7, 6);
    expect(inv.b * x + inv.d * y + inv.f).toBeCloseTo(3, 6);
  });
});

describe('exportar sem apagar a original', () => {
  const exportar = METAS_DA_FOTO.find(m => m.id === 'exportar')!;

  it('com outro nome, e a original ainda na pasta, fecha', () => {
    const c = aberta(o => ajustar(o, { ...AJUSTE_NEUTRO, exposicao: 1 }));
    expect(exportar.feita({ ...c, pasta: [...c.pasta, arquivo('trilha-tratada.jpg', c.atual!, false)] })).toBe(true);
  });

  it('com o nome da original, ela é apagada, e a tarefa fica por fazer', () => {
    const c = aberta(o => ajustar(o, { ...AJUSTE_NEUTRO, exposicao: 1 }));
    const porCima = { ...c, pasta: [arquivo('trilha.jpg', c.atual!, false)] };
    expect(exportar.feita(porCima)).toBe(false);
    expect(exportar.dicas!(porCima)).toHaveLength(1);
  });

  it('a entrega leva as medidas, e nunca a foto', () => {
    const c = aberta(o => recortar(o, { x: 0, y: 0, l: 50, a: 50 }));
    const m = medidasDoProjeto({ ...c, titulo: 'Trilha', pasta: [...c.pasta, arquivo('x.jpg', c.atual!, false)] });
    expect(m).toMatchObject({ largura: 50, altura: 50, enquadrada: true, exportadas: ['x.jpg'] });
    expect(JSON.stringify(m)).not.toMatch(/px|data:/);
  });
});
