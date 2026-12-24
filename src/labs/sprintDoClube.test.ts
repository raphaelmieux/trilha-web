import { describe, it, expect } from 'vitest';
import {
  CAPACIDADE, DAILIES, DIAS_DA_SPRINT, HISTORIAS, MELHORIAS, MELHORIAS_CERTAS, METAS_DA_SPRINT, META_CERTA,
  ORDEM_DE_CHEGADA, PRONTAS_CERTAS, QUEM_TIRA_O_OBSTACULO, SAIDAS_DA_REVIEW, SPRINT_CERTA, SPRINT_INICIAL,
  dailyDoDia, diarioDaSprint, planningFechada, pontosDe, regrasQuebradas,
  type Sprint,
} from './sprintDoClube';

/*
  A sprint da AP049, conferida pelo motor: abre sem nada feito, a referência
  fecha tudo, e cada atalho que a lição existe para recusar fica vermelho.
*/

function referencia(): Sprint {
  return {
    backlog: ['cadastrar', 'emprestar', 'devolver', 'atrasados', 'consultar', 'cor'],
    meta: META_CERTA,
    sprintBacklog: [...SPRINT_CERTA],
    dia: DIAS_DA_SPRINT,
    quadro: { cadastrar: 'feito', emprestar: 'feito', devolver: 'fazendo' },
    obstaculo: 'scrum-master',
    review: { devolver: 'product-backlog', mensagem: 'product-backlog' },
    melhorias: [...MELHORIAS_CERTAS],
  };
}
const meta = (id: string) => METAS_DA_SPRINT.find(m => m.id === id)!;

describe('a sprint da AP049', () => {
  it('abre sem nenhuma tarefa feita, e sem dica antes de qualquer tentativa', () => {
    for (const m of METAS_DA_SPRINT) {
      expect(m.feita(SPRINT_INICIAL), m.id).toBe(false);
      expect(m.dicas?.(SPRINT_INICIAL) ?? [], m.id).toEqual([]);
    }
  });

  it('a referência fecha todas', () => {
    const s = referencia();
    for (const m of METAS_DA_SPRINT) {
      expect(m.feita(s), m.id).toBe(true);
      expect(m.dicas?.(s) ?? [], m.id).toEqual([]);
    }
    expect(planningFechada(s)).toBe(true);
  });

  it('o backlog chega fora de ordem, e a ordem certa não é uma só', () => {
    expect(regrasQuebradas(ORDEM_DE_CHEGADA).length).toBeGreaterThan(0);
    expect(regrasQuebradas(['cadastrar', 'emprestar', 'devolver', 'consultar', 'atrasados', 'cor'])).toEqual([]);
  });

  it('devolver antes de emprestar quebra a dependência, e a dica pergunta por ela', () => {
    const quebradas = regrasQuebradas(['cadastrar', 'devolver', 'emprestar', 'atrasados', 'consultar', 'cor']);
    expect(quebradas).toHaveLength(1);
    expect(quebradas[0]).toMatch(/depende/);
  });

  it('a cor no topo vai contra o que a Product Owner disse', () => {
    const s = { ...referencia(), backlog: ['cor', 'cadastrar', 'emprestar', 'devolver', 'atrasados', 'consultar'] };
    expect(meta('ordem').feita(s)).toBe(false);
    expect(meta('ordem').dicas!(s).join(' ')).toMatch(/bilhete/);
  });

  it('a sprint certa cabe na capacidade, e nenhuma outra história cabe junto', () => {
    expect(pontosDe(SPRINT_CERTA)).toBeLessThanOrEqual(CAPACIDADE);
    for (const h of HISTORIAS.filter(x => !SPRINT_CERTA.includes(x.id))) {
      expect(pontosDe([...SPRINT_CERTA, h.id]), h.id).toBeGreaterThan(CAPACIDADE);
    }
  });

  it('puxar os atrasados no lugar do cadastro passa da capacidade e não fecha', () => {
    const s = { ...referencia(), sprintBacklog: ['emprestar', 'devolver', 'atrasados'] };
    expect(meta('sprint-backlog').feita(s)).toBe(false);
    expect(meta('sprint-backlog').andamento!(s)).toContain(`13 de ${CAPACIDADE} pontos`);
  });

  it('a meta errada diz por que não', () => {
    const s = { ...referencia(), meta: 'tudo' };
    expect(meta('meta').feita(s)).toBe(false);
    expect(meta('meta').dicas!(s)[0]).toMatch(/lista/);
  });

  it('a Product Owner tirando o obstáculo não fecha, e a fala do terceiro dia não entrega quem era', () => {
    const s = { ...referencia(), obstaculo: 'po' };
    expect(meta('obstaculo').feita(s)).toBe(false);
    expect(dailyDoDia(3, 'po').map(d => d.fala).join(' ')).not.toMatch(/Marcos/);
    expect(dailyDoDia(3, 'scrum-master').map(d => d.fala).join(' ')).toMatch(/Marcos/);
    for (const o of QUEM_TIRA_O_OBSTACULO.filter(x => x.id !== 'scrum-master')) expect(o.porque).toBeTruthy();
  });

  it('a devolução em Feito é pronto que não foi testado', () => {
    const s = { ...referencia(), quadro: { cadastrar: 'feito', emprestar: 'feito', devolver: 'feito' } as Sprint['quadro'] };
    expect(meta('quadro').feita(s)).toBe(false);
    expect(meta('quadro').dicas!(s)[0]).toMatch(/testada e mostrada/);
  });

  it('o quadro só fecha no fim da sprint', () => {
    const s = { ...referencia(), dia: 7 };
    expect(meta('quadro').feita(s)).toBe(false);
    expect(meta('quadro').andamento!(s)).toMatch(/dia 7 de 10/);
  });

  it('as falas sustentam o que o quadro cobra: só o cadastro e o empréstimo foram testados e mostrados', () => {
    const falas = Object.values(DAILIES).flat().map(d => d.fala);
    const prontas = falas.filter(f => /testado e mostrado/.test(f));
    expect(prontas).toHaveLength(PRONTAS_CERTAS.length);
    expect(falas.some(f => /Ainda não testei/.test(f))).toBe(true);
  });

  it('apagar a devolução ou pôr o pedido novo na sprint que acabou não fecha a review', () => {
    for (const review of [
      { devolver: 'apagar', mensagem: 'product-backlog' },
      { devolver: 'product-backlog', mensagem: 'sprint-atual' },
    ] as Sprint['review'][]) {
      const s = { ...referencia(), review };
      expect(meta('review').feita(s)).toBe(false);
      expect(meta('review').andamento!(s)).toBe('1 de 2 confere');
    }
    expect(SAIDAS_DA_REVIEW.every(x => !/Product Backlog/.test(x.dica))).toBe(true);
  });

  it('a retrospectiva que procura culpado não fecha, e diz por quê', () => {
    const s = { ...referencia(), melhorias: ['testar-cedo', 'culpado'] };
    expect(meta('retro').feita(s)).toBe(false);
    expect(meta('retro').dicas!(s)[0]).toBe(MELHORIAS.find(m => m.id === 'culpado')!.porque);
  });

  it('o diário da sprint conta o que aconteceu, com o que não ficou pronto', () => {
    const d = diarioDaSprint(referencia()).join(' ');
    expect(d).toMatch(/Rute, a diretora como Product Owner/);
    expect(d).toMatch(/Lia, Davi e Caio/);
    expect(d).toMatch(/Não ficou pronto: o registro da devolução/);
    expect(d).toMatch(/Ficou pronto: cadastrar os materiais, registrar o empréstimo/);
  });
});
