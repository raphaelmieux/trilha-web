import { describe, it, expect } from 'vitest';
import {
  CADERNO_INICIAL, METAS_DAS_OBRAS, problemaDaFonte, problemaDoAno, obraVazia,
  type CadernoDeObras, type Obra,
} from './obrasDeArteDigital';
import { OBRAS_DE_REFERENCIA } from './referenciasDaHm090';

/*
  O caderno das cinco obras da HM090.

  A plataforma não confere se a obra existe — quem abre o link é o instrutor.
  O que ela confere é o que deixa a apresentação de pé, e cada conta tem o
  caso que só ela reprova: o ano de cinco algarismos, o link do buscador de
  imagens, a mesma obra duas vezes, a frase copiada de uma ficha para outra.
*/

const caderno = (obras: Obra[]): CadernoDeObras => ({ obras });
const feitas = (c: CadernoDeObras) => METAS_DAS_OBRAS.filter(m => m.feita(c)).map(m => m.id);
const meta = (id: string) => METAS_DAS_OBRAS.find(m => m.id === id)!;
const comUma = (f: (o: Obra) => Obra, i = 0) => caderno(OBRAS_DE_REFERENCIA.map((o, j) => (j === i ? f(o) : o)));

describe('o caderno das obras', () => {
  it('abre com nenhuma meta verde', () => {
    expect(feitas(CADERNO_INICIAL)).toEqual([]);
  });

  it('a referência fecha todas', () => {
    expect(feitas(caderno(OBRAS_DE_REFERENCIA))).toEqual(METAS_DAS_OBRAS.map(m => m.id));
  });

  it('quatro obras completas não fecham nada: o resto espera a quinta', () => {
    expect(feitas(caderno(OBRAS_DE_REFERENCIA.slice(0, 4)))).toEqual([]);
    expect(meta('cinco').andamento(caderno(OBRAS_DE_REFERENCIA.slice(0, 4)))).toBe('4 de 5 com nome e autor');
  });

  it('obra sem autor não conta, e as outras contas não a olham', () => {
    const c = comUma(o => ({ ...o, autor: '' }));
    expect(meta('cinco').feita(c)).toBe(false);
    expect(meta('ano').feita(c)).toBe(false);
  });
});

describe('o ano', () => {
  const o = obraVazia('x');
  it('tem quatro algarismos, cai depois de 1950 e não passa de hoje', () => {
    expect(problemaDoAno({ ...o, ano: '1965' }, '2026-12-28')).toBeUndefined();
    expect(problemaDoAno({ ...o, ano: '' }, '2026-12-28')).toMatch(/falta/);
    expect(problemaDoAno({ ...o, ano: '65' }, '2026-12-28')).toMatch(/quatro algarismos/);
    expect(problemaDoAno({ ...o, ano: '1503' }, '2026-12-28')).toMatch(/1950/);
    expect(problemaDoAno({ ...o, ano: '2031' }, '2026-12-28')).toMatch(/ainda não chegou/);
  });
});

describe('a fonte', () => {
  const com = (link: string, origem: Obra['origem'] = 'museu') => problemaDaFonte({ ...obraVazia('x'), link, origem });

  it('a página da obra, num museu ou no site do artista, vale', () => {
    expect(com('https://museu-exemplo.org/obras/schotter')).toBeUndefined();
    expect(com('https://artista-exemplo.com/obras/1', 'artista')).toBeUndefined();
  });

  it('a página de um museu no Google Arts & Culture vale, e a pesquisa de imagens não', () => {
    expect(com('https://artsandculture.google.com/asset/obra/abc123')).toBeUndefined();
    expect(com('https://www.google.com/search?q=schotter&tbm=isch')).toMatch(/buscador/);
    expect(com('https://images.google.com/imgres?imgurl=x')).toMatch(/buscador/);
    expect(com('https://www.bing.com/images/search?q=schotter')).toMatch(/buscador/);
  });

  it('o mural de imagens nunca é a fonte da obra', () => {
    expect(com('https://br.pinterest.com/pin/123456/')).toMatch(/buscador|mural/);
    expect(com('https://pinterest.com/pin/123456/')).toMatch(/buscador|mural/);
  });

  it('o link sem a página da obra, ou que não é link, não vale', () => {
    expect(com('')).toMatch(/falta/);
    expect(com('museu da cidade')).toMatch(/https/);
    expect(com('https://museu-exemplo.org/')).toMatch(/página inicial/);
  });

  it('quem repostou, a loja e o buscador não são a fonte oficial', () => {
    for (const origem of ['repostagem', 'loja', 'buscador'] as const) {
      expect(com('https://exemplo.com/obra/1', origem), origem).toMatch(/oficial/);
    }
    expect(com('https://exemplo.com/obra/1', '')).toMatch(/de onde/);
  });

  it('a dica aponta a obra pelo nome e diz o que falta, sem dizer qual página escolher', () => {
    const c = comUma(o => ({ ...o, origem: 'loja' }), 2);
    const dicas = meta('fonte').dicas(c);
    expect(dicas).toHaveLength(1);
    expect(dicas[0]).toContain(OBRAS_DE_REFERENCIA[2].titulo);
    expect(meta('fonte').andamento(c)).toBe('4 de 5 com a fonte oficial');
  });
});

describe('cinco obras diferentes', () => {
  it('a mesma obra duas vezes não conta como duas', () => {
    const c = comUma(() => ({ ...OBRAS_DE_REFERENCIA[1], id: OBRAS_DE_REFERENCIA[0].id }));
    expect(meta('diferentes').feita(c)).toBe(false);
    expect(meta('diferentes').andamento(c)).toBe('2 repetidas');
  });

  it('o mesmo link em duas obras também não', () => {
    const c = comUma(o => ({ ...o, link: OBRAS_DE_REFERENCIA[1].link }));
    expect(meta('diferentes').feita(c)).toBe(false);
  });

  it('o nome com outra caixa ou outro espaço é a mesma obra', () => {
    const c = comUma(() => ({
      ...OBRAS_DE_REFERENCIA[1], id: OBRAS_DE_REFERENCIA[0].id, link: OBRAS_DE_REFERENCIA[0].link,
      titulo: `  ${OBRAS_DE_REFERENCIA[1].titulo.toUpperCase()} `,
    }));
    expect(meta('diferentes').feita(c)).toBe(false);
  });
});

describe('a frase de cada obra', () => {
  it('curta não vale', () => {
    expect(meta('porque').feita(comUma(o => ({ ...o, porQue: 'É digital.' })))).toBe(false);
  });

  it('a mesma frase em duas obras não vale para nenhuma das duas', () => {
    const c = comUma(o => ({ ...o, porQue: OBRAS_DE_REFERENCIA[1].porQue }));
    expect(meta('porque').feita(c)).toBe(false);
    expect(meta('porque').dicas(c)).toHaveLength(2);
  });
});
