import { describe, it, expect } from 'vitest';
import {
  buscar, fichasParaEntregar, metasDaPesquisa, perguntasDoRecorte, problemaDaFicha,
  type Caderno, type Ficha,
} from './pesquisaEmSites';
import { PESQUISA_DAS_LINGUAGENS as PQ } from './pesquisaDasLinguagens';

/*
  A pesquisa do requisito 1 da AP052.

  A solução de referência fecha todas as metas, e cada atalho que um
  desbravador apressado tentaria deixa vermelha a meta que ele engana. As
  regras que valem para toda pesquisa estão em `pesquisasDasLicoes.test.ts`.
*/

const METAS = metasDaPesquisa(PQ);
const meta = (id: string) => METAS.find(m => m.id === id)!;
const feitas = (c: Caderno) => METAS.filter(m => m.feita(c)).map(m => m.id);

const ficha = (id: string, paragrafoId: string, pergunta: string, anotacao: string, desmente = false): Ficha =>
  ({ id, paragrafoId, pergunta, anotacao, desmente });

function resolvido(): Caderno {
  return {
    recorte: [...perguntasDoRecorte(PQ)],
    buscas: ['história das linguagens de programação'],
    abertas: PQ.paginas.map(p => p.id),
    avaliacoes: Object.fromEntries(PQ.paginas.map(p => [p.id, p.confiavel ? 'confiavel' : 'nao-confiavel'])),
    fichas: [
      ficha('f1', 'museu-1', 'primeiro', 'Ada Lovelace escreveu em 1843 os passos de um cálculo para a máquina de Babbage, que nunca foi construída.'),
      ficha('f2', 'glossario-1', 'alto-nivel', 'Grace Hopper fez um dos primeiros compiladores, o programa que traduz palavras para a linguagem da máquina.'),
      ficha('f3', 'enciclo-3', 'populares', 'Java e JavaScript não são a mesma linguagem: foram feitas por pessoas e empresas diferentes em 1995.', true),
      ficha('f4', 'reportagem-3', 'hoje', 'Nas escolas de hoje se começa pelo Scratch, que é de blocos, e depois se aprende Python.'),
    ],
  };
}

describe('a solução de referência', () => {
  it('fecha todas as metas', () => {
    expect(feitas(resolvido())).toEqual(METAS.map(m => m.id));
  });

  it('toda ficha dela vale', () => {
    for (const f of resolvido().fichas) expect(problemaDaFicha(PQ, f), f.id).toBeNull();
  });
});

describe('o recorte', () => {
  it('são quatro das sete, e marcar as sete não é recortar', () => {
    expect(perguntasDoRecorte(PQ)).toEqual(['primeiro', 'alto-nivel', 'populares', 'hoje']);
    expect(meta('recorte').feita({ ...resolvido(), recorte: PQ.perguntas.map(p => p.id) })).toBe(false);
  });
});

describe('as fontes', () => {
  it('avaliar tudo como confiável não passa', () => {
    const tudo = Object.fromEntries(PQ.paginas.map(p => [p.id, 'confiavel' as const]));
    expect(meta('fontes').feita({ ...resolvido(), avaliacoes: tudo })).toBe(false);
  });

  /* O vídeo tem "autor" — o canal — e data, e mesmo assim não é fonte. Quem
     aprendeu a olhar só se há nome e data erra aqui, e é de propósito. */
  it('o vídeo tem nome e data, e não é confiável', () => {
    const video = PQ.paginas.find(p => p.id === 'video')!;
    expect(video.autor).toBeTruthy();
    expect(video.data).toBeTruthy();
    expect(video.confiavel).toBe(false);
  });
});

describe('a busca', () => {
  it('os operadores do Buscador mudam o resultado', () => {
    const tudo = buscar(PQ, 'história das linguagens de programação').length;
    expect(buscar(PQ, 'linguagens site:enciclotec.org').map(p => p.id)).toEqual(['enciclopedia']);
    expect(buscar(PQ, 'história das linguagens de programação -fórum').length).toBeLessThan(tudo);
    expect(buscar(PQ, '"primeira linguagem de alto nível"').length).toBeGreaterThan(0);
    expect(buscar(PQ, '"linguagem de alto nível primeira"')).toEqual([]);
  });

  it('procurar pelo nome de uma linguagem também acha', () => {
    expect(buscar(PQ, 'javascript').length).toBeGreaterThan(0);
    expect(buscar(PQ, 'fortran').length).toBeGreaterThan(0);
  });
});

describe('o mito', () => {
  it('ficha do blog que afirma o mito não desmente nada, e suja as fichas', () => {
    const c = resolvido();
    const comRuim = { ...c, fichas: [...c.fichas, ficha('f9', 'blog-1', 'populares', 'Um blog diz que o JavaScript é o Java numa versão menor para os sites.', true)] };
    expect(problemaDaFicha(PQ, comRuim.fichas[4])).toMatch(/não é uma fonte/);
    expect(meta('fichas').feita(comRuim)).toBe(false);
  });

  it('marcar "desmente" num trecho que não desmente não desmente', () => {
    const c = resolvido();
    const fichas = c.fichas.map(f => ({ ...f, desmente: f.id === 'f1' }));
    expect(meta('mito').feita({ ...c, fichas })).toBe(false);
  });
});

describe('as fichas', () => {
  it('anotação copiada da página não vale', () => {
    const copiada = ficha('fx', 'museu-3', 'alto-nivel',
      'Foi a primeira linguagem de alto nível usada em larga escala: uma linha passou a valer muitas instruções.');
    expect(problemaDaFicha(PQ, copiada)).toMatch(/suas palavras/);
  });

  it('ficha com a pergunta trocada não cobre a pergunta', () => {
    const c = resolvido();
    const trocada = { ...c.fichas[3], pergunta: 'primeiro' };
    expect(meta('fichas').feita({ ...c, fichas: [c.fichas[0], c.fichas[1], c.fichas[2], trocada] })).toBe(false);
  });

  it('o relatório recebe as fichas com a referência pronta', () => {
    const entregues = fichasParaEntregar(PQ, resolvido());
    expect(entregues.map(f => f.id)).toEqual(['f1', 'f2', 'f3', 'f4']);
    expect(entregues[0].fonte).toMatch(/Acervo Histórico da Computação/);
  });
});
