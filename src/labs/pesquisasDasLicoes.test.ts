import { describe, it, expect } from 'vitest';
import {
  CADERNO_VAZIO, buscar, metasDaPesquisa, normalizar, perguntasDoRecorte, telaDo, urlDa,
  type Pesquisa,
} from './pesquisaEmSites';
import { PESQUISA_DA_LICAO, pesquisaDaLicao } from './pesquisasDasLicoes';
import { PESQUISA_DO_BUG } from './pesquisaDoBug';
import { PESQUISA_DO_RELATORIO } from './relatorioDePesquisa';
import { ROTEIROS as ROTEIROS_DA_TELA } from './redacaoGuiada';
import { ROTEIROS as ROTEIROS_DO_SERVIDOR } from '../../supabase/functions/ai-gateway/redacao';

/*
  O que vale para toda pesquisa, de qualquer trilha.

  O motor é um só (`pesquisaEmSites.ts`), e o que o faz ensinar alguma coisa
  mora no dado: um recorte que não abre resolvido, as três espécies de página,
  o primeiro resultado que não é o especializado, um trecho que desmente. Uma
  pesquisa nova que esquecesse qualquer um deles funcionaria sem erro nenhum —
  e a lição viraria abrir a primeira página e copiar.
*/

const PESQUISAS = Object.entries(PESQUISA_DA_LICAO);

it('há pesquisas para conferir', () => {
  expect(PESQUISAS.length).toBeGreaterThanOrEqual(2);
});

it('a lição que não está na lista abre a do bug do milênio', () => {
  expect(pesquisaDaLicao(undefined)).toBe(PESQUISA_DO_BUG);
  expect(pesquisaDaLicao('XX000.1-L1')).toBe(PESQUISA_DO_BUG);
});

describe.each(PESQUISAS)('a pesquisa da lição %s', (_licao, pq: Pesquisa) => {
  const recorte = perguntasDoRecorte(pq);
  const cobre = (p: Pesquisa['paginas'][number]) =>
    new Set(p.paragrafos.map(x => x.responde).filter(Boolean)).size;

  it('abre com nenhuma meta verde', () => {
    expect(metasDaPesquisa(pq).filter(m => m.feita(CADERNO_VAZIO)).map(m => m.id)).toEqual([]);
  });

  it('tem um recorte de verdade, que não vem todo em cima da lista', () => {
    expect(recorte.length).toBeGreaterThanOrEqual(3);
    expect(recorte.length).toBeLessThan(pq.perguntas.length);
    expect(pq.perguntas.slice(0, recorte.length).every(p => p.doRecorte)).toBe(false);
  });

  it('toda pergunta de fora diz por quê, e toda pergunta tem dica', () => {
    for (const p of pq.perguntas) {
      if (!p.doRecorte) expect(p.porque, p.id).toBeTruthy();
      expect(pq.dicasDaPergunta[p.id], p.id).toBeTruthy();
    }
  });

  it('toda página tem dica, e os ids não se repetem', () => {
    for (const p of pq.paginas) expect(pq.dicasDaPagina[p.id], p.id).toBeTruthy();
    expect(new Set(pq.paginas.map(p => p.id)).size).toBe(pq.paginas.length);
    const trechos = pq.paginas.flatMap(p => p.paragrafos.map(x => x.id));
    expect(new Set(trechos).size).toBe(trechos.length);
    expect(new Set(pq.paginas.map(p => p.endereco)).size).toBe(pq.paginas.length);
  });

  /* As três espécies existem: sem a incompleta, abrir uma página só bastaria;
     sem a não confiável, avaliar seria marcar tudo como confiável. */
  it('há confiável completa, confiável incompleta e não confiável', () => {
    expect(pq.paginas.some(p => p.confiavel && cobre(p) >= 3)).toBe(true);
    expect(pq.paginas.some(p => p.confiavel && cobre(p) === 1)).toBe(true);
    expect(pq.paginas.filter(p => !p.confiavel).length).toBeGreaterThanOrEqual(3);
  });

  it('nenhuma página responde ao recorte inteiro sozinha', () => {
    for (const p of pq.paginas) expect(cobre(p), p.id).toBeLessThan(recorte.length);
  });

  it('toda pergunta do recorte tem resposta em mais de uma página confiável', () => {
    for (const q of recorte) {
      const paginas = pq.paginas.filter(p => p.confiavel && p.paragrafos.some(x => x.responde === q));
      expect(paginas.length, q).toBeGreaterThanOrEqual(2);
    }
  });

  it('as confiáveis têm autor, data e fontes; as não confiáveis não citam fonte nenhuma', () => {
    for (const p of pq.paginas) {
      expect(p.fontes.length > 0, p.id).toBe(p.confiavel);
      if (p.confiavel) { expect(p.autor, p.id).toBeTruthy(); expect(p.data, p.id).toBeTruthy(); }
    }
  });

  /* O mito se desmente com fonte confiável: um trecho que desmente numa
     página ruim ensinaria que qualquer página serve para desmentir outra. */
  it('o mito tem quem o desminta, e só numa página confiável', () => {
    const desmentem = pq.paginas.flatMap(p => p.paragrafos.filter(x => x.desmente).map(() => p));
    expect(desmentem.length).toBeGreaterThan(0);
    expect(desmentem.every(p => p.confiavel)).toBe(true);
  });

  it('a busca óbvia traz todas as páginas, com uma não confiável em primeiro', () => {
    const achadas = buscar(pq, pq.buscaSugerida);
    expect(achadas).toHaveLength(pq.paginas.length);
    expect(achadas[0].confiavel).toBe(false);
    expect(buscar(pq, normalizar(pq.buscaSugerida).toUpperCase()).map(p => p.id)).toEqual(achadas.map(p => p.id));
  });

  it('busca fora do assunto não traz nada', () => {
    expect(buscar(pq, 'futebol')).toEqual([]);
    expect(buscar(pq, '')).toEqual([]);
  });

  it('cada página mora no seu endereço', () => {
    for (const p of pq.paginas) expect(telaDo(pq, urlDa(p))).toEqual({ tipo: 'pagina', pagina: p });
  });
});

/*
  O relatório da lição seguinte é escrito das fichas, e cada pergunta do
  recorte é uma etapa dele. Uma pergunta sem etapa seria uma ficha que o
  relatório não tem onde usar; uma etapa sem pergunta, uma etapa em que
  nenhuma ficha cabe e que nunca se vence.
*/
describe.each(Object.entries(PESQUISA_DO_RELATORIO))('o relatório da lição %s', (_licao, ligacao) => {
  it('tem a sua pesquisa na lista', () => {
    expect(PESQUISA_DA_LICAO[ligacao.licaoDaPesquisa]).toBeDefined();
  });

  it('tem uma etapa por pergunta do recorte, na tela e no servidor', () => {
    const recorte = perguntasDoRecorte(PESQUISA_DA_LICAO[ligacao.licaoDaPesquisa]);
    const naTela = ROTEIROS_DA_TELA[ligacao.projeto];
    expect(naTela, ligacao.projeto).toBeDefined();
    expect(naTela.etapas.filter(e => !e.opiniao).map(e => e.id).sort()).toEqual([...recorte].sort());
    const noServidor = Object.keys(ROTEIROS_DO_SERVIDOR[ligacao.projeto]?.etapas ?? {});
    for (const q of recorte) expect(noServidor, q).toContain(q);
  });
});
