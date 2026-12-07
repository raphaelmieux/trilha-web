import { describe, it, expect } from 'vitest';
import { andamentoDaClassificacao, andamentoDaEscolha, andamentoDoConjunto } from './andamentoDoConjunto';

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

describe('o andamento de uma classificação', () => {
  it('sem resposta nenhuma diz isso, e não "0 de 4 conferem"', () => {
    expect(andamentoDaClassificacao([undefined, undefined, undefined, undefined])).toBe('nada respondido ainda');
  });

  it('tudo certo confere', () => {
    expect(andamentoDaClassificacao([true, true, true])).toBe('confere');
  });

  it('conta as certas sobre o total, e as que ainda estão sem resposta', () => {
    expect(andamentoDaClassificacao([true, false, true, true])).toBe('3 de 4 conferem');
    expect(andamentoDaClassificacao([true, undefined, false, undefined])).toBe('1 de 4 confere — 2 sem resposta');
    expect(andamentoDaClassificacao([true, true, undefined])).toBe('2 de 3 conferem — 1 sem resposta');
  });

  it('a errada e a sem resposta não se confundem: as duas não conferem, e só uma é contada à parte', () => {
    expect(andamentoDaClassificacao([false, false])).toBe('0 de 2 conferem');
  });
});

describe('o andamento de uma escolha de N entre mais certas', () => {
  it('três certas, de quatro possíveis, conferem — e não "falta 1"', () => {
    expect(andamentoDaEscolha([true, true, true], 3, 'vantagem')).toBe('confere');
  });

  it('conta quantas faltam, sobram e quantas escolhidas não são o que a marca diz', () => {
    expect(andamentoDaEscolha([], 3, 'vantagem')).toBe('nada marcado ainda');
    expect(andamentoDaEscolha([true, false, true], 3, 'vantagem')).toBe('3 de 3 — 1 não é vantagem');
    expect(andamentoDaEscolha([true], 3, 'vantagem')).toBe('1 de 3 — faltam 2');
    expect(andamentoDaEscolha([true, true, false, false], 3, 'mito')).toBe('4 de 3 — 1 a mais e 2 não são mito');
  });
});
