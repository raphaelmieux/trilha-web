import { describe, it, expect } from 'vitest';
import { disporMapa, estadoNoMapa, grupoQueAbre, noDaTrilha, noDaVereda, rotuloDoNo, type NoDoMapa } from './mapaDoInicio';
import { VEREDAS, veredasPorFamilia } from '../curriculum/veredas';
import { getFamilias } from '../curriculum';

/*
  O mapa da página inicial: o estado de cada nó e onde ele cai.

  Nada aqui estoura quando erra. Um nó trancado pintado de em andamento leva
  a uma porta fechada; uma exigência desenhada para o lado errado diz que a
  CC-ES002 vem antes da CC-ES001. É por isso que cada decisão tem caso.
*/

const no = (id: string, antes: string[] = [], estado: NoDoMapa['estado'] = 'disponivel'): NoDoMapa => ({
  id, code: id, nome: id, antes, estado, pct: 0, rota: `/x/${id}`, rotulo: id,
});

describe('o estado de um nó', () => {
  it('concluída vence tudo, até a exigência que chegou depois', () => {
    expect(estadoNoMapa({ concluida: true, liberada: false, comecou: true })).toBe('feita');
  });

  /* A vereda com lição vencida e exigência nova levaria a uma porta fechada
     se o mapa a pintasse de em andamento. */
  it('trancada vem antes de em andamento', () => {
    expect(estadoNoMapa({ concluida: false, liberada: false, comecou: true })).toBe('trancada');
  });

  it('liberada e começada está em andamento; liberada e intocada é o convite', () => {
    expect(estadoNoMapa({ concluida: false, liberada: true, comecou: true })).toBe('andando');
    expect(estadoNoMapa({ concluida: false, liberada: true, comecou: false })).toBe('disponivel');
  });

  it('o leitor de tela ouve o estado escrito, e o percentual só de quem está andando', () => {
    expect(rotuloDoNo('AP042 Computação 2', 'andando', 58)).toBe('AP042 Computação 2, em andamento, 58%');
    expect(rotuloDoNo('AP042 Computação 2', 'trancada', 0)).toBe('AP042 Computação 2, trancada');
    expect(rotuloDoNo('AP042 Computação 2', 'feita', 100)).toBe('AP042 Computação 2, concluída');
  });

  it('o nó diz o nome completo, e as exigências da vereda incluem as de "uma destas"', () => {
    const v = { id: 'b', code: 'CC-X002', name: 'Bê', preRequisitos: ['a'], umaDestas: ['c', 'd'] };
    const n = noDaVereda(v, { pct: 0, concluida: false, liberada: false, comecou: false });
    expect(n.antes).toEqual(['a', 'c', 'd']);
    expect(n.rota).toBe('/vereda/CC-X002');
    expect(n.rotulo).toBe('CC-X002 Bê, trancada');
    const t = noDaTrilha({ code: 'AP042', name: 'Computação 2', preRequisito: 'AP041' },
      { pct: 50, concluida: false, liberada: true, comecou: true });
    expect(t.antes).toEqual(['AP041']);
    expect(t.rota).toBe('/especialidade/AP042');
  });
});

describe('onde cada nó cai', () => {
  it('a coluna é a profundidade da exigência', () => {
    const d = disporMapa([no('a'), no('b', ['a']), no('c', ['b']), no('x')]);
    expect(d.lugar.get('a')!.coluna).toBe(0);
    expect(d.lugar.get('x')!.coluna).toBe(0);
    expect(d.lugar.get('b')!.coluna).toBe(1);
    expect(d.lugar.get('c')!.coluna).toBe(2);
  });

  /* Quem pede duas fica depois da mais funda das duas. */
  it('quem pede várias fica depois da mais funda', () => {
    const d = disporMapa([no('a'), no('b', ['a']), no('c', ['a', 'b'])]);
    expect(d.lugar.get('c')!.coluna).toBe(2);
  });

  it('exigência de fora do grupo não empurra o nó', () => {
    expect(disporMapa([no('a', ['de-fora'])]).lugar.get('a')!.coluna).toBe(0);
  });

  it('ciclo não prende a conta', () => {
    const d = disporMapa([no('a', ['b']), no('b', ['a'])]);
    expect(d.lugar.size).toBe(2);
  });

  it('a coluna curta é centrada na mais cheia', () => {
    const d = disporMapa([no('a'), no('b'), no('c'), no('d', ['b'])]);
    expect(d.altura).toBe(3);
    expect(d.lugar.get('d')!.linha).toBe(1);
  });

  /* Pela média das linhas de quem vem antes, o filho fica ao lado do pai, e
     as linhas quase não se cruzam. */
  it('o filho fica ao lado de quem ele exige', () => {
    const d = disporMapa([no('a'), no('b'), no('c'), no('filho-de-c', ['c']), no('filho-de-a', ['a'])]);
    expect(d.lugar.get('filho-de-a')!.linha).toBeLessThan(d.lugar.get('filho-de-c')!.linha);
  });

  it('todo nó de todo grupo de veredas tem lugar', () => {
    const grupos = veredasPorFamilia();
    expect(grupos.length).toBeGreaterThan(0);
    for (const g of grupos) {
      const nos = g.veredas.map(v => noDaVereda(v, { pct: 0, concluida: false, liberada: true, comecou: false }));
      const d = disporMapa(nos);
      expect(d.lugar.size, g.nome).toBe(g.veredas.length);
      /* E a exigência nunca aponta para a mesma coluna ou para trás. */
      for (const n of nos) {
        for (const a of n.antes.filter(x => d.lugar.has(x))) {
          expect(d.lugar.get(a)!.coluna, `${a} → ${n.id}`).toBeLessThan(d.lugar.get(n.id)!.coluna);
        }
      }
    }
  });

  /* As fileiras das trilhas desenham a linha entre vizinhos: a exigência de
     cada trilha mora na mesma família, senão a fileira não teria o que ligar. */
  it('a exigência de toda trilha mora na mesma família', () => {
    for (const f of getFamilias()) {
      const codigos = new Set(f.trilhas.map(t => t.code));
      for (const t of f.trilhas) if (t.preRequisito) expect(codigos.has(t.preRequisito), t.code).toBe(true);
    }
  });
});

describe('o grupo de veredas que abre', () => {
  const grupos = [
    { nome: 'Base', nos: [no('a', [], 'feita')] },
    { nome: 'Escritório', nos: [no('b', [], 'disponivel')] },
    { nome: 'Design', nos: [no('c', [], 'andando')] },
  ];

  it('é o da vereda de onde a pessoa está', () => {
    expect(grupoQueAbre(grupos, 'b')).toBe('Escritório');
  });

  it('senão o primeiro com alguma em andamento, e depois o primeiro com alguma para começar', () => {
    expect(grupoQueAbre(grupos)).toBe('Design');
    expect(grupoQueAbre(grupos.slice(0, 2))).toBe('Escritório');
  });

  it('com tudo concluído, o primeiro', () => {
    expect(grupoQueAbre(grupos.slice(0, 1))).toBe('Base');
    expect(grupoQueAbre([])).toBeUndefined();
  });

  it('o id de toda vereda é único, porque é por ele que o "Você está aqui" pousa', () => {
    expect(new Set(VEREDAS.map(v => v.id)).size).toBe(VEREDAS.length);
  });
});
