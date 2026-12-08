import { describe, it, expect } from 'vitest';
import * as dg001 from './metasDaCcDg001';
import * as dg002 from './metasDaCcDg002';
import * as dg003 from './metasDaCcDg003';
import * as dg005 from './metasDaCcDg005';
import * as dg006 from './metasDaCcDg006';
import * as es005 from './metasDaCcEs005';
import * as es008 from './metasDaCcEs008';
import * as es009 from './metasDaCcEs009';
import * as es010 from './metasDaCcEs010';
import * as es011 from './metasDaCcEs011';
import * as mb003 from './metasDaCcMb003';
import { CLASSIFICACAO } from './baseDoAcampamento';

/*
  Toda tarefa de veredas que só fecha com a escolha inteira certa — o conjunto
  exato, ou a classificação de cada item — diz quanto já confere.

  Vermelha sem dizer nada, ela fez gente desistir: quem tinha acertado nove de
  dez colunas, ou marcado as três certas e uma a mais, relia tudo, achava tudo
  certo e concluía que a lição estava quebrada. Foi a análise das mensagens da
  CC-ES005 que mostrou; as outras tinham o mesmo desenho.

  A lista é escrita à mão porque "é uma escolha exata" não se lê do código: uma
  tarefa de escolha nova entra aqui no mesmo trabalho que a escreve.
*/

type MetaComAndamento = { id: string; andamento?: unknown; dicas?: unknown; feita?: unknown };

/** Toda meta exportada pelo módulo, ache-se ela numa lista, num registro de lições ou num registro de listas. */
function metasDo(mod: Record<string, unknown>): MetaComAndamento[] {
  const achadas = new Map<string, MetaComAndamento>();
  const visitar = (v: unknown, fundo: number): void => {
    if (fundo > 3 || !v || typeof v !== 'object') return;
    if (Array.isArray(v)) { v.forEach(x => visitar(x, fundo + 1)); return; }
    const o = v as Record<string, unknown>;
    if (typeof o.id === 'string' && typeof o.feita === 'function') { achadas.set(o.id, o as MetaComAndamento); return; }
    Object.values(o).forEach(x => visitar(x, fundo + 1));
  };
  Object.values(mod).forEach(v => visitar(v, 0));
  return [...achadas.values()];
}

const ESCOLHAS: Record<string, [Record<string, unknown>, string[]]> = {
  'CC-DG001': [dg001, ['classificou-as-tres', 'analise-de-hierarquia', 'analise-de-contraste', 'analise-de-alinhamento']],
  'CC-DG002': [dg002, ['classificou-os-usos']],
  'CC-DG003': [dg003, ['escolheu-os-formatos', 'classificou-as-imagens', 'indicou-duas-fontes']],
  'CC-DG005': [dg005, ['leu-as-exigencias', 'apontou-as-cores']],
  'CC-DG006': [dg006, ['declarou-as-origens', 'cinco-do-publico', 'leu-cada-um']],
  'CC-ES005': [es005, ['tres-analisadas']],
  'CC-ES008': [es008, ['classificou-os-pessoais', 'tres-cuidados']],
  'CC-ES009': [es009, ['classificacao-certa', 'as-tres-que-nao-agrupam']],
  'CC-ES010': [es010, ['classificacao-certa', 'escolheu-as-tres-providencias', 'as-classificacoes-certas']],
  'CC-ES011': [es011, ['nomeou-os-erros', 'nomeou-os-efeitos']],
  'CC-MB003': [mb003, ['vantagens', 'desvantagens', 'mitos']],
};

describe('as tarefas de escolha exata dizem quanto já confere', () => {
  it.each(Object.entries(ESCOLHAS))('%s', (_, [mod, ids]) => {
    const metas = metasDo(mod);
    /* Guarda contra o vazio: um módulo cujas metas a busca não achasse
       aprovaria a lista inteira sem ter conferido nada. */
    expect(metas.length).toBeGreaterThan(0);
    for (const id of ids) {
      const meta = metas.find(m => m.id === id);
      expect(meta, `${id} não existe mais`).toBeDefined();
      expect(typeof meta?.andamento, `${id} sem andamento`).toBe('function');
    }
  });
});

/*
  E toda uma tem dica pedida, item por item — a da caixa do clube da CC-ES005,
  levada às outras: o que foi marcado a mais ou classificado errado diz por que
  não, o que falta diz onde olhar. A CC-ES005 tem a sua na própria mensagem.
*/
describe('as tarefas de escolha exata dão dica item por item', () => {
  const comDicas = Object.entries(ESCOLHAS).filter(([codigo]) => codigo !== 'CC-ES005');
  it.each(comDicas)('%s', (_, [mod, ids]) => {
    const metas = metasDo(mod);
    expect(metas.length).toBeGreaterThan(0);
    for (const id of ids) {
      expect(typeof metas.find(m => m.id === id)?.dicas, `${id} sem dicas`).toBe('function');
    }
  });
});

type Dicas = (c: never) => string[];
const dicasDe = (mod: Record<string, unknown>, id: string) => metasDo(mod).find(m => m.id === id)!.dicas as Dicas;

/*
  O que a dica não pode fazer é dizer a resposta. Cada uma destas conferências
  marca tudo errado e procura, nas dicas, a palavra da classe certa de cada
  item.
*/
describe('a dica diz onde olhar, e não a resposta', () => {
  it('nada respondido, nenhuma dica', () => {
    const usos = Object.fromEntries(dg002.USOS.map(u => [u.id, null]));
    expect(dicasDe(dg002, 'classificou-os-usos')({ caderno: { ...dg002.CADERNO_VAZIO, usos } } as never)).toEqual([]);
  });

  it('CC-DG002: uma por uso errado, sem o nome do tipo certo', () => {
    const usos = Object.fromEntries(dg002.USOS.map(u => [u.id, u.certo === 'vetor' ? 'pontos' : 'vetor']));
    const dicas = dicasDe(dg002, 'classificou-os-usos')({ caderno: { ...dg002.CADERNO_VAZIO, usos } } as never);
    expect(dicas).toHaveLength(dg002.USOS.length);
    dg002.USOS.forEach(u => expect(dg002.DICA_DO_USO[u.id]).not.toMatch(new RegExp(`\\b${u.certo}\\b`, 'i')));
  });

  it('CC-ES009: uma por coluna errada, sem a natureza nem a escala certas', () => {
    const marcacoes = Object.fromEntries(Object.entries(CLASSIFICACAO).map(([id, certo]) => [id, {
      natureza: certo.natureza === 'qualitativa' ? 'quantitativa' : 'qualitativa', escala: certo.escala,
    }]));
    const dicas = dicasDe(es009, 'classificacao-certa')({ ...es009.contextoInicial(), marcacoes } as never);
    expect(dicas).toHaveLength(Object.keys(CLASSIFICACAO).length);
    for (const d of dicas) expect(d).not.toMatch(/qualitativa|quantitativa|nominal|ordinal|discreta|cont[ií]nua/i);

    const soEscala = Object.fromEntries(Object.entries(CLASSIFICACAO).map(([id, certo]) => [id, {
      natureza: certo.natureza, escala: certo.escala === 'nominal' ? 'ordinal' : 'nominal',
    }]));
    for (const d of dicasDe(es009, 'classificacao-certa')({ ...es009.contextoInicial(), marcacoes: soEscala } as never)) {
      expect(d).toContain('a natureza confere');
      expect(d).not.toMatch(/nominal|ordinal|discreta|cont[ií]nua/i);
    }
  });

  it('CC-ES011: a escolha de outro slide não é corrigida para a certa', () => {
    const [a, b, c] = es011.ERROS_FREQUENTES;
    const erros = { [a.id]: { erro: b.erro, efeito: c.efeito }, [b.id]: { erro: c.erro, efeito: a.efeito }, [c.id]: { erro: a.erro, efeito: b.efeito } };
    const ctx = { caderno: { erros, emVezDisso: {} } } as never;
    const dicas = [...dicasDe(es011, 'nomeou-os-erros')(ctx), ...dicasDe(es011, 'nomeou-os-efeitos')(ctx)];
    expect(dicas).toHaveLength(6);
    for (const d of dicas) for (const e of es011.ERROS_FREQUENTES) {
      expect(d).not.toContain(e.erro);
      expect(d).not.toContain(e.efeito);
    }
  });

  it('CC-ES011: a opção que não responde diz por que não', () => {
    const [a] = es011.ERROS_FREQUENTES;
    const distrator = es011.OPCOES_DE_ERRO.find(o => o.porque)!;
    const ctx = { caderno: { erros: { [a.id]: { erro: distrator.diz } }, emVezDisso: {} } } as never;
    expect(dicasDe(es011, 'nomeou-os-erros')(ctx)[0]).toContain(distrator.porque);
  });

  it('CC-MB003: o mito posto como vantagem diz por que não é verdade', () => {
    const meta = mb003.LICOES_DA_CC_MB003.comparar.metas.find(m => m.id === 'vantagens')!;
    const vantagens = mb003.AFIRMACOES.filter(x => x.verdade === 'vantagem').map(x => x.id);
    const mito = mb003.AFIRMACOES.find(x => x.verdade === 'mito')!;
    const caderno = Object.fromEntries([...vantagens.slice(2), mito.id].map(id => [id, 'vantagem' as const]));
    const dicas = meta.dicas!({ ...mb003.contextoInicial('comparar'), caderno });
    expect(dicas[0]).toContain(mito.porque);
    expect(dicas.some(d => d.startsWith('Falta vantagem'))).toBe(true);
  });
});

/*
  O caderno da CC-MB003 não é conjunto exato: são quatro vantagens verdadeiras
  e a tarefa pede três. Com a conta do conjunto exato, quem escolheu três certas
  leria "falta 1" ao lado de uma tarefa verde.
*/
describe('o caderno de nativo e multiplataforma', () => {
  const meta = (id: string) => mb003.LICOES_DA_CC_MB003.comparar.metas.find(m => m.id === id)!;
  const com = (caderno: Record<string, mb003.Classificacao>) => ({ ...mb003.contextoInicial('comparar'), caderno });
  const vantagens = mb003.AFIRMACOES.filter(a => a.verdade === 'vantagem').map(a => a.id);
  const mito = mb003.AFIRMACOES.find(a => a.verdade === 'mito')!.id;

  it('três vantagens certas conferem, qualquer das quatro que fique de fora', () => {
    const c = com(Object.fromEntries(vantagens.slice(1).map(id => [id, 'vantagem'])));
    expect(meta('vantagens').feita(c)).toBe(true);
    expect(meta('vantagens').andamento?.(c)).toBe('confere');
  });

  it('um mito posto como vantagem é contado, e não nomeado', () => {
    const c = com(Object.fromEntries([...vantagens.slice(2), mito].map(id => [id, 'vantagem'])));
    expect(meta('vantagens').feita(c)).toBe(false);
    expect(meta('vantagens').andamento?.(c)).toBe('3 de 3 — 1 não é vantagem');
  });
});
