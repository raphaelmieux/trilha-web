import { describe, it, expect } from 'vitest';
import { andamentoDoConjunto } from './andamentoDoConjunto';

/*
  O andamento das tarefas de marcar um conjunto exato. Ele conta, e nunca
  nomeia: dizer qual sobra seria a resposta, e não dizer nada era o que fazia
  quem tinha marcado quatro certas e uma a mais desistir da lição.
*/

describe('o andamento de um conjunto exato', () => {
  const certos = ['a', 'b', 'c'];

  it('nada marcado diz que nada foi marcado, e não "faltam 3"', () => {
    expect(andamentoDoConjunto([], certos)).toBe('nada marcado ainda');
  });

  it('o conjunto certo confere', () => {
    expect(andamentoDoConjunto(['c', 'a', 'b'], certos)).toBe('confere');
  });

  it('diz quantas sobram e quantas faltam, nos dois sentidos', () => {
    expect(andamentoDoConjunto(['a', 'x'], certos)).toBe('2 marcadas — 1 marcada a mais e faltam 2');
    expect(andamentoDoConjunto(['a', 'b'], certos)).toBe('2 marcadas — falta 1');
    expect(andamentoDoConjunto(['a', 'b', 'c', 'x', 'y'], certos)).toBe('5 marcadas — 2 marcadas a mais');
  });

  it('e não nomeia nenhuma delas', () => {
    const texto = andamentoDoConjunto(['sangria', 'rgb'], ['sangria', 'cmyk', 'pdf']);
    for (const nome of ['sangria', 'rgb', 'cmyk', 'pdf']) {
      expect(texto, nome).not.toContain(nome);
    }
  });
});
