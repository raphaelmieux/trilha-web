import { describe, it, expect } from 'vitest';
import {
  CONTEXTO_INICIAL, METAS_DO_PROJETO_DO_SITE, MINIMOS, objetivoVago, palavras, paginasSemCaminho,
  repeticaoDaJustificativa, dataValida, type ContextoDoProjetoDoSite, type ProjetoDoSite,
} from './projetoDoSite';
import { PROJETO_DO_SITE } from './referenciasDaAp064';

/*
  O projeto escrito do site da AP064 (requisito 7), conferido pelo motor.

  A tela é conferida em `ProjetoDoSiteLab.test.tsx`. Aqui fica o que o
  caderno mede sem ler pensamento: o objetivo que repete a justificativa, a
  página que ninguém alcança, o domínio no nome de uma pessoa, o cronograma
  que volta no tempo e o documento revisado antes da última mudança.
*/

const pronto = (p: ProjetoDoSite = PROJETO_DO_SITE): ContextoDoProjetoDoSite => ({ projeto: p, revisado: p });
const meta = (id: string) => METAS_DO_PROJETO_DO_SITE.find(m => m.id === id)!;
const com = (f: (p: ProjetoDoSite) => ProjetoDoSite) => pronto(f(structuredClone(PROJETO_DO_SITE)));
const falha = (id: string, ctx: ContextoDoProjetoDoSite) => {
  expect(meta(id).feita(ctx), `a tarefa ${id} fechou`).toBe(false);
  return meta(id).motivo(ctx) ?? '';
};

describe('o projeto do site', () => {
  it('abre com nada feito', () => {
    for (const m of METAS_DO_PROJETO_DO_SITE) expect(m.feita(CONTEXTO_INICIAL), m.id).toBe(false);
  });

  it('a referência fecha todas as tarefas, com o documento revisado', () => {
    for (const m of METAS_DO_PROJETO_DO_SITE) expect(m.feita(pronto()), m.id).toBe(true);
  });

  it('a referência passa dos mínimos com folga, e não por um fio', () => {
    expect(palavras(PROJETO_DO_SITE.justificativa).length).toBeGreaterThan(MINIMOS.justificativa);
    expect(palavras(PROJETO_DO_SITE.conclusao).length).toBeGreaterThan(MINIMOS.conclusao);
    expect(repeticaoDaJustificativa(PROJETO_DO_SITE.objetivo, PROJETO_DO_SITE.justificativa)).toBeLessThan(0.3);
  });

  it('o objetivo da teoria passa, e "divulgar o clube" não', () => {
    expect(objetivoVago('deixar a autorização a dois cliques da página inicial')).toBe(false);
    expect(objetivoVago('Divulgar o clube')).toBe(true);
    expect(objetivoVago('Divulgar o clube e ter um site bonito')).toBe(true);
    expect(objetivoVago('Mostrar o clube para todo mundo que quiser ver na internet')).toBe(true);
    const m = falha('objetivo', com(p => ({ ...p, objetivo: 'Divulgar o clube para todo mundo que quiser ver na internet' })));
    expect(m).toContain('desejo');
  });

  it('o objetivo que reescreve a justificativa não fecha', () => {
    const m = falha('objetivo', com(p => ({ ...p, objetivo: 'Fazer as famílias pararem de perguntar no grupo do clube a mesma coisa toda semana' })));
    expect(m).toContain('repete');
  });

  it('a página que nenhum link alcança não fecha o mapa, e a alcançada por outra fecha', () => {
    expect(paginasSemCaminho(PROJETO_DO_SITE.paginas)).toEqual([]);
    const solta = com(p => ({ ...p, paginas: p.paginas.map(x => (x.id === 'sobre' ? { ...x, levaA: [] } : x)) }));
    expect(paginasSemCaminho(solta.projeto.paginas).map(x => x.nome)).toEqual(['Agenda']);
    expect(falha('mapa', solta)).toContain('Agenda');
  });

  it('o link para uma página que saiu não conta como caminho', () => {
    const p = structuredClone(PROJETO_DO_SITE);
    p.paginas[0].levaA = ['fantasma', 'cadastro', 'contato'];
    expect(paginasSemCaminho(p.paginas).map(x => x.id).sort()).toEqual(['agenda', 'sobre']);
  });

  it('três páginas não fecham o mapa, por mais ligadas que estejam', () => {
    const m = falha('mapa', com(p => ({ ...p, paginas: p.paginas.slice(0, 3).map(x => ({ ...x, levaA: x.levaA.filter(d => ['inicio', 'sobre', 'agenda'].includes(d)) })) })));
    expect(m).toContain('quatro');
  });

  it('a página sem dono, ou sem conteúdo, não fecha', () => {
    expect(falha('conteudo', com(p => ({ ...p, paginas: p.paginas.map(x => (x.id === 'agenda' ? { ...x, quemEscreve: ' ' } : x)) })))).toContain('Agenda');
    expect(falha('conteudo', com(p => ({ ...p, paginas: p.paginas.map(x => (x.id === 'contato' ? { ...x, conteudo: 'O formulário.' } : x)) })))).toContain('Contato');
  });

  it('o domínio no nome de uma pessoa não fecha, e diz por quê', () => {
    for (const quem of ['quem-programou', 'conselheiro'] as const) {
      const m = falha('como', com(p => ({ ...p, dominio: { ...p.dominio, registradoEm: quem } })));
      expect(m).toContain('nome do clube');
    }
    expect(falha('como', com(p => ({ ...p, dominio: { ...p.dominio, registradoEm: '' } })))).toContain('no nome de quem');
  });

  it('o cronograma que volta no tempo, sem teste ou com data que não existe não fecha', () => {
    const fora = com(p => ({ ...p, cronograma: p.cronograma.map(e => (e.id === 'e4' ? { ...e, data: '2027-02-01' } : e)) }));
    expect(falha('cronograma', fora)).toContain('voltam');
    const semTeste = com(p => ({ ...p, cronograma: p.cronograma.map(e => (e.id === 'e4' ? { ...e, nome: 'Revisar os textos' } : e)) }));
    expect(falha('cronograma', semTeste)).toContain('testar');
    const inventada = com(p => ({ ...p, cronograma: p.cronograma.map(e => (e.id === 'e3' ? { ...e, data: '2027-02-30' } : e)) }));
    expect(falha('cronograma', inventada)).toContain('data que existe');
    expect(dataValida('2027-02-28')).toBe(true);
    expect(dataValida('2027-02-29')).toBe(false);
    expect(dataValida('2028-02-29')).toBe(true);
  });

  it('a capa com data que não existe, ou sem autor, não fecha', () => {
    expect(falha('capa', com(p => ({ ...p, capa: { ...p.capa, data: '2026-13-01' } })))).toContain('data');
    expect(falha('capa', com(p => ({ ...p, capa: { ...p.capa, autor: '' } })))).toContain('quem escreveu');
  });

  it('um grupo só, ou um grupo em branco, não fecha o público', () => {
    expect(falha('publico', com(p => ({ ...p, publico: ['As famílias', '  '] })))).toContain('1 grupo');
  });

  it('a conclusão sem o próximo passo não fecha', () => {
    const m = falha('conclusao', com(p => ({ ...p, conclusao: 'Com o site no ar, as famílias acham sozinhas a agenda e as autorizações, e a secretaria deixa de responder a mesma pergunta toda semana, e todo mundo fica contente.' })));
    expect(m).toContain('próximo passo');
  });

  it('o documento revisado antes da última mudança não vale', () => {
    const mudado = { ...PROJETO_DO_SITE, layout: `${PROJETO_DO_SITE.layout} E o rodapé tem o endereço.` };
    const ctx: ContextoDoProjetoDoSite = { projeto: mudado, revisado: PROJETO_DO_SITE };
    expect(falha('documento', ctx)).toContain('mudou');
    expect(falha('documento', { projeto: PROJETO_DO_SITE, revisado: null })).toContain('Abra');
  });

  it('o documento revisado com uma parte por fazer não vale, e diz quantas faltam', () => {
    const p = { ...PROJETO_DO_SITE, manutencao: '' };
    expect(falha('documento', { projeto: p, revisado: p })).toContain('falta 1');
  });
});
