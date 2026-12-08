import { describe, it, expect } from 'vitest';
import { dicasDaClassificacao, dicasDoConjunto } from './dicasDaTarefa';

describe('as dicas de um conjunto exato', () => {
  const aMais = (x: string) => `${x} não`;
  const falta = (x: string) => `falta ${x}`;

  it('antes de marcar qualquer coisa, nenhuma', () => {
    expect(dicasDoConjunto([], ['a', 'b'], aMais, falta)).toEqual([]);
  });

  it('primeiro a que sobra, depois a que falta', () => {
    expect(dicasDoConjunto(['a', 'c'], ['a', 'b'], aMais, falta)).toEqual(['c não', 'falta b']);
  });

  it('duas dicas iguais viram uma — a moldura as guarda pelo texto', () => {
    expect(dicasDoConjunto(['x'], ['a', 'b'], aMais, () => 'falta alguma')).toEqual(['x não', 'falta alguma']);
  });
});

describe('as dicas de uma classificação', () => {
  it('só dos itens respondidos e errados', () => {
    expect(dicasDaClassificacao([[true, 'a'], [undefined, 'b'], [false, 'c']])).toEqual(['c']);
  });
});
