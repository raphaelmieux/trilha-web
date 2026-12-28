import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  GRUPOS_DE_ESCOLHA, osQueContam, grupoCumprido, licaoDispensavel, todosCumpridos, grupoDoRequisito,
} from './gruposDeEscolha';
import { getProgressPercent, getModuleStatus, contagemDeLicoes, contagemDeRequisitos, type ProgressMap } from './progress';
import { getAllSpecialties } from '../curriculum';

/*
  O grupo de escolha: a HM079 pede três dos seis desenhos do requisito 9.

  Sem ele, toda conta de progresso exigiria os seis, e a trilha pediria o dobro
  do que a ficha pede — uma barra parada em 81% para quem fez exatamente o
  combinado, e o certificado recusado no servidor.
*/

const feito = (codes: string[]): ProgressMap => Object.fromEntries(codes.map(c => [c, {
  requirement_id: c, status: 'completed' as const, mastery_score: 100, attempts: 1,
  correct_count: 1, total_questions: 1, retention_passed: true, checkpoint_passed: true,
}]));

const DESENHOS = ['HM079-9.1', 'HM079-9.2', 'HM079-9.3', 'HM079-9.4', 'HM079-9.5', 'HM079-9.6'];

describe('a conta com grupo de escolha', () => {
  it('três dos seis desenhos fecham o módulo e valem 100%', () => {
    const p = feito(DESENHOS.slice(0, 3));
    expect(getProgressPercent(DESENHOS, p)).toBe(100);
    expect(getModuleStatus(DESENHOS, p)).toBe('completed');
  });

  it('dois dos seis valem dois de três, e não dois de seis', () => {
    expect(getProgressPercent(DESENHOS, feito(DESENHOS.slice(0, 2)))).toBe(67);
  });

  it('um quarto desenho não passa de 100%', () => {
    expect(getProgressPercent(DESENHOS, feito(DESENHOS.slice(0, 4)))).toBe(100);
  });

  it('uma lição que cita um desenho só vale um, e não três', () => {
    expect(osQueContam(['HM079-9.2'], () => 0)).toEqual(['HM079-9.2']);
  });

  it('fora de grupo a conta continua a de sempre, repetidos inclusive', () => {
    expect(osQueContam(['AP034-1.1', 'AP034-1.1', 'AP034-2.1'], () => 0)).toEqual(['AP034-1.1', 'AP034-1.1', 'AP034-2.1']);
    expect(getProgressPercent(['AP034-1.1', 'AP034-2.1'], feito(['AP034-1.1']))).toBe(50);
  });

  it('a trilha conta 13 requisitos, e não 16', () => {
    const t = getAllSpecialties().find(s => s.code === 'HM079')!;
    const codes = t.requirements.map(r => r.code);
    expect(codes).toHaveLength(16);
    expect(contagemDeRequisitos(codes, {}).total).toBe(13);
    const tudo = feito([...codes.filter(c => !c.startsWith('HM079-9.')), ...DESENHOS.slice(3)]);
    expect(contagemDeRequisitos(codes, tudo)).toEqual({ feitos: 13, total: 13 });
    expect(todosCumpridos(codes, c => tudo[c]?.status === 'completed')).toBe(true);
  });

  /* A HM090 pede dois dos quatro projetos do requisito 13, pelo mesmo arranjo. */
  it('a HM090 conta 27 requisitos, e não 29', () => {
    const t = getAllSpecialties().find(s => s.code === 'HM090')!;
    const codes = t.requirements.map(r => r.code);
    expect(codes).toHaveLength(29);
    expect(contagemDeRequisitos(codes, {}).total).toBe(27);
    const doisProjetos = feito([...codes.filter(c => !c.startsWith('HM090-13.')), 'HM090-13.2', 'HM090-13.4']);
    expect(contagemDeRequisitos(codes, doisProjetos)).toEqual({ feitos: 27, total: 27 });
    const umProjeto = feito([...codes.filter(c => !c.startsWith('HM090-13.')), 'HM090-13.3']);
    expect(todosCumpridos(codes, c => umProjeto[c]?.status === 'completed')).toBe(false);
  });

  it('o grupo só fecha com o mínimo', () => {
    const g = grupoDoRequisito('HM079-9.4')!;
    expect(grupoCumprido(g, c => ['HM079-9.1', 'HM079-9.2'].includes(c))).toBe(false);
    expect(grupoCumprido(g, c => ['HM079-9.1', 'HM079-9.2', 'HM079-9.6'].includes(c))).toBe(true);
  });
});

describe('o desenho que sobra depois de três', () => {
  const cumprido = (c: string) => ['HM079-9.1', 'HM079-9.2', 'HM079-9.3'].includes(c);

  it('é dispensável, e o feito não', () => {
    expect(licaoDispensavel(['HM079-9.5'], cumprido)).toBe(true);
    expect(licaoDispensavel(['HM079-9.1'], cumprido)).toBe(false);
  });

  it('antes de três, nenhum é dispensável', () => {
    expect(licaoDispensavel(['HM079-9.5'], c => c === 'HM079-9.1')).toBe(false);
  });

  it('lição com requisito fora de grupo nunca é dispensável', () => {
    expect(licaoDispensavel(['HM079-9.5', 'HM079-10.1'], cumprido)).toBe(false);
    expect(licaoDispensavel([], cumprido)).toBe(false);
  });

  it('a contagem de lições cobra três dos seis e marca o resto', () => {
    const lab = (n: number) => ({ code: `L${n}`, type: 'lab', requirementCodes: [DESENHOS[n]] });
    const licoes = [{ code: 'T', type: 'theory', requirementCodes: [] }, ...DESENHOS.map((_, i) => lab(i))];
    const status = { T: 'completed', L0: 'completed', L1: 'completed', L2: 'completed' } as const;
    const c = contagemDeLicoes(licoes, status, feito(DESENHOS.slice(0, 3)));
    expect(c).toEqual({ vencidas: 4, total: 4, dispensadas: new Set(['L3', 'L4', 'L5']) });
  });
});

describe('o grupo no currículo', () => {
  const requisitos = new Map(getAllSpecialties().flatMap(s => s.requirements.map(r => [r.code, s.code] as const)));
  const licoes = getAllSpecialties().flatMap(s => s.modules.flatMap(m => m.lessons));

  it('há grupo para conferir', () => {
    expect(GRUPOS_DE_ESCOLHA.length).toBeGreaterThan(0);
  });

  it.each(GRUPOS_DE_ESCOLHA.map(g => [g.id, g] as const))('%s: as alternativas existem, são de uma trilha só, e o mínimo cabe', (_id, g) => {
    for (const c of g.codigos) expect(requisitos.has(c), `${c} não é requisito do currículo`).toBe(true);
    expect(new Set(g.codigos.map(c => requisitos.get(c))).size).toBe(1);
    expect(g.minimo).toBeGreaterThan(0);
    expect(g.minimo).toBeLessThan(g.codigos.length);
  });

  /*
    Passar num questionário grava "concluído" em todo requisito que a lição
    cita. Uma teoria que citasse as alternativas de um grupo as daria por
    cumpridas sem o laboratório, e o grupo por tabela.
  */
  it('nenhuma lição de teoria cita alternativa de grupo de escolha', () => {
    const erradas = licoes.filter(l => l.type === 'theory' && l.requirementCodes.some(c => grupoDoRequisito(c)));
    expect(erradas.map(l => l.code)).toEqual([]);
  });
});

/*
  A emissão do certificado confere os requisitos no servidor e tem a sua cópia
  da lista. As duas divergindo, a trilha fecha na tela e o certificado é
  recusado, ou o contrário.
*/
describe('o grupo nos dois lados', () => {
  const fonte = readFileSync('supabase/functions/issue-certification/index.ts', 'utf8');
  const bloco = fonte.slice(fonte.indexOf('const GRUPOS_DE_ESCOLHA'), fonte.indexOf('\n];', fonte.indexOf('const GRUPOS_DE_ESCOLHA')));
  const naFuncao = [...bloco.matchAll(/id: "([^"]+)",\s*codigos: \[([^\]]*)\],\s*minimo: (\d+)/g)]
    .map(m => ({ id: m[1], codigos: [...m[2].matchAll(/"([^"]+)"/g)].map(x => x[1]), minimo: Number(m[3]) }));

  it('a trava acha a lista na função', () => {
    expect(naFuncao.length).toBeGreaterThan(0);
  });

  it('a função tem os mesmos grupos, com as mesmas alternativas e o mesmo mínimo', () => {
    expect(naFuncao).toEqual(GRUPOS_DE_ESCOLHA.map(g => ({ id: g.id, codigos: [...g.codigos], minimo: g.minimo })));
  });
});
