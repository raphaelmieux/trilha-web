import { describe, it, expect } from 'vitest';
import { explicarLugarVazio, type ProgressoDaPessoa } from './lugarVazio';
import { getSpecialty } from '../../curriculum';
import { getVereda, licoesDaVereda } from '../../curriculum/veredas';
import { percursoVazio } from '../veredas';
import { contagensDasCuriosidades } from '../curiosidades';
import type { ResumoDoDesbravador } from '../insignias';
import type { ProgressMap } from '../progress';
import { gruposDaFaixa } from './catalogoDaFaixa';
import { empacotarFaixa } from './empacotarFaixa';

/*
  O lugar vazio diz o que falta, e o segredo vazio não diz o que é.

  As duas metades erram calado do lado oposto: um cartão vazio ("ainda não
  conquistada", e mais nada) deixa a pessoa sem saber o que fazer, e o mesmo
  cartão escrevendo o nome do segredo entrega a resposta a quem só clicou.
*/

const faixa = empacotarFaixa(gruposDaFaixa());
const peca = (id: string) => {
  const p = faixa.pecas.find(x => x.id === id);
  if (!p) throw new Error(`a Faixa não tem a peça ${id}`);
  return p;
};
const nada = new Set<string>();

describe('o lugar vazio', () => {
  it('toda peça da Faixa tem o que dizer', () => {
    expect(faixa.pecas.length, 'a Faixa veio vazia').toBeGreaterThan(500);
    for (const p of faixa.pecas) {
      const l = explicarLugarVazio(p, nada);
      expect(l.titulo, p.id).toBeTruthy();
      expect(l.como.length, `${p.id} sem "como se conquista"`).toBeGreaterThan(10);
    }
  });

  /* O nome do segredo é a resposta. Nem o título, nem a linha de baixo, nem
     o "como" podem trazê-lo — e a família também não, que já diz metade. */
  it('o segredo diz só a dica, nunca o nome', () => {
    const segredos = faixa.pecas.filter(p => p.dica);
    expect(segredos.length, 'a trava não achou segredo nenhum').toBeGreaterThan(5);
    for (const p of segredos) {
      const l = explicarLugarVazio(p, nada);
      const tudo = JSON.stringify(l);
      expect(l.titulo).toBe('Segredo');
      expect(l.dica).toBe(p.dica);
      expect(tudo, `o lugar de ${p.id} entrega o nome`).not.toContain(p.nome);
      expect(l.caminho, `o lugar de ${p.id} aponta um caminho`).toBeUndefined();
      expect(l.lista, `o lugar de ${p.id} lista o que o fecha`).toBeUndefined();
    }
  });

  it('a trilha aberta leva a ela', () => {
    const l = explicarLugarVazio(peca('ap034_complete'), nada);
    expect(l.subtitulo).toContain('Trilha');
    expect(l.caminho?.para).toBe('/especialidade/AP034');
  });

  it('a anunciada não leva a lugar nenhum, e diz que está sendo escrita', () => {
    const anunciada = faixa.pecas.find(p => p.material === 'patch' && p.emBreve)!;
    const l = explicarLugarVazio(anunciada, nada);
    expect(l.emBreve).toBe(true);
    expect(l.caminho).toBeUndefined();
  });

  it('a vereda aberta leva a ela', () => {
    const l = explicarLugarVazio(peca('vereda_html'), nada);
    expect(l.subtitulo).toContain('Vereda');
    expect(l.caminho?.para).toBe('/vereda/CC-FE001');
  });

  /* O Mestrado é o único lugar em que "como eu ponho isto aqui?" é uma
     lista, e ela tem de dizer o que já foi feito. */
  it('o Mestrado lista a família e conta o que já foi feito', () => {
    const l = explicarLugarVazio(peca('mestrado_computacao'), new Set(['ap041_complete', 'ap043_complete']));
    expect(l.lista?.itens.map(x => x.nome.slice(0, 5))).toEqual(['AP041', 'AP042', 'AP043', 'AP044', 'AP045']);
    expect(l.lista?.itens.filter(x => x.feito).length).toBe(2);
    expect(l.falta).toMatchObject({ feito: 2, alvo: 5 });
    /* O que falta leva à trilha; o que foi feito não leva a lugar nenhum. */
    expect(l.lista?.itens.find(x => x.nome.startsWith('AP042'))?.para).toBe('/especialidade/AP042');
    expect(l.lista?.itens.find(x => x.nome.startsWith('AP041'))?.para).toBeUndefined();
    expect(l.como).toContain('Você tem 2');
  });

  it('o laboratório leva à trilha dele', () => {
    const lab = faixa.pecas.find(p => p.unidade === 'AP034' && p.material === 'pin' && p.insignia)!;
    const l = explicarLugarVazio(lab, nada);
    expect(l.subtitulo).toContain('Laboratório');
    expect(l.caminho?.para).toBe('/especialidade/AP034');
  });

  it('o laboratório previsto diz que a lição ainda está sendo escrita', () => {
    const previsto = faixa.pecas.find(p => p.id.startsWith('previsto:'))!;
    const l = explicarLugarVazio(previsto, nada);
    expect(l.emBreve).toBe(true);
    expect(l.caminho).toBeUndefined();
  });

  it('o degrau diz a escada e a posição nela', () => {
    const l = explicarLugarVazio(peca('licoes_5'), nada);
    expect(l.subtitulo).toMatch(/Lições, degrau \d de 7/);
  });
});

/*
  Com o progresso da pessoa, o lugar diz quanto falta.

  As contas vêm de quem já as faz — `continuar.ts`, a `medir` da escada, a
  regra da curiosidade —, então o que se confere aqui é que o cartão as usa e
  leva ao lugar certo: a próxima lição, e não a capa da trilha.
*/
const zerado = (): ResumoDoDesbravador => ({
  requisitos: 0, licoes: 0, licoesPerfeitas: 0, modulos: 0, trilhas: [],
  laboratorios: new Set(), provas: 0, provasPerfeitas: 0, melhorSequencia: 0,
  diasAtivos: 0, horas: new Set(), diasDaSemana: new Set(), xp: 0, certificados: [],
  veredas: [], laboratoriosDeVereda: [], curiosidades: new Map(),
});

const HOJE = '2026-12-04';
const semNada = (mudancas: Partial<ProgressoDaPessoa> = {}): ProgressoDaPessoa => ({
  hoje: HOJE, progress: {}, licoesFeitas: new Set(), percursoDe: () => undefined,
  resumo: zerado(), curiosidades: contagensDasCuriosidades({ eventos: [], tentativas: [], primeiraPalavra: null, trilhasConcluidas: [], veredasConcluidas: [] }, HOJE),
  ...mudancas,
});

const cumprida = (codes: string[]): ProgressMap => Object.fromEntries(codes.map(c => [c, {
  requirement_id: c, status: 'completed', mastery_score: 100, attempts: 1, correct_count: 1, total_questions: 1,
}])) as ProgressMap;

describe('o que falta', () => {
  it('a trilha nunca começada conta do zero e leva à primeira lição', () => {
    const t = getSpecialty('AP034')!;
    const l = explicarLugarVazio(peca('ap034_complete'), nada, semNada());
    expect(l.falta?.feito).toBe(0);
    expect(l.falta?.alvo).toBe(t.modules.flatMap(m => m.lessons).filter(x => x.type !== 'final').length);
    const primeira = t.modules[0];
    expect(l.caminho?.para).toBe(`/licao/AP034/${primeira.code}/${primeira.lessons[0].code}`);
    expect(l.caminho?.rotulo).toMatch(/^Começar: /);
    expect(l.lista?.itens.length).toBe(t.modules.filter(m => m.lessons.some(x => x.type !== 'final')).length);
    expect(l.lista?.itens.every(x => !x.feito)).toBe(true);
  });

  it('a trilha pela metade conta o que foi e leva à primeira lição que falta', () => {
    const t = getSpecialty('AP034')!;
    const primeira = t.modules[0].lessons[0];
    const l = explicarLugarVazio(peca('ap034_complete'), nada, semNada({
      progress: cumprida(primeira.requirementCodes), licoesFeitas: new Set([primeira.code]),
    }));
    expect(l.falta?.feito).toBeGreaterThanOrEqual(1);
    expect(l.caminho?.rotulo).toMatch(/^Continuar: /);
    expect(l.caminho?.para).not.toBe(`/licao/AP034/${t.modules[0].code}/${primeira.code}`);
  });

  /* Com tranca, o botão não leva à lição: ela abriria fechada. */
  it('a trilha trancada diz o que vem antes, e o caminho é até a tranca', () => {
    const l = explicarLugarVazio(peca('ap035_complete'), nada, semNada());
    expect(l.antes?.map(x => x.nome.slice(0, 5))).toContain('AP034');
    expect(l.antes?.find(x => x.nome.startsWith('AP034'))?.para).toBe('/especialidade/AP034');
    expect(l.caminho).toBeUndefined();
  });

  it('a vereda conta as lições vencidas e leva à seguinte', () => {
    const v = getVereda('html')!;
    const licoes = licoesDaVereda(v);
    const feito = percursoVazio();
    feito.licoes.add(licoes[0].id);
    const l = explicarLugarVazio(peca('vereda_html'), nada, semNada({ percursoDe: id => (id === 'html' ? feito : undefined) }));
    expect(l.falta).toMatchObject({ feito: 1, alvo: licoes.length });
    expect(l.caminho?.para).toBe(`/vereda/${v.code}?licao=${encodeURIComponent(licoes[1].id)}`);
  });

  it('a vereda que exige outra diz qual', () => {
    const exigente = faixa.pecas.find(p => p.material === 'button' && !p.emBreve && getVereda(p.token)?.preRequisitos?.length)!;
    const l = explicarLugarVazio(exigente, nada, semNada());
    expect(l.antes?.length).toBeGreaterThan(0);
    expect(l.caminho).toBeUndefined();
  });

  it('o laboratório de trilha leva à lição dele', () => {
    const t = getSpecialty('AP034')!;
    const lab = faixa.pecas.find(p => p.unidade === 'AP034' && p.material === 'pin' && p.insignia?.startsWith('lab_'))!;
    const tipo = lab.insignia!.replace(/^lab_/, '');
    const m = t.modules.find(x => x.lessons.some(y => y.labType === tipo))!;
    const licao = m.lessons.find(y => y.labType === tipo)!;
    const l = explicarLugarVazio(lab, nada, semNada());
    expect(l.caminho?.para).toBe(`/licao/AP034/${m.code}/${licao.code}`);
    expect(l.lista?.itens[0].feito).toBe(false);
  });

  it('o laboratório de vereda leva à lição dele', () => {
    const lab = faixa.pecas.find(p => p.insignia?.startsWith('lab_vereda_html_'))!;
    const l = explicarLugarVazio(lab, nada, semNada());
    expect(l.caminho?.para).toMatch(/^\/vereda\/CC-FE001\?licao=/);
  });

  it('o degrau diz quanto falta pela conta da escada', () => {
    const l = explicarLugarVazio(peca('licoes_5'), nada, semNada({ resumo: { ...zerado(), licoes: 3 } }));
    expect(l.falta).toMatchObject({ feito: 3, alvo: 5 });
    expect(l.falta?.texto).toContain('faltam 2');
  });

  it('a curiosidade de calendário diz a próxima janela', () => {
    const pi = explicarLugarVazio(peca('dia_do_pi'), nada, semNada());
    expect(pi.quando?.agora).toBe(false);
    expect(pi.quando?.texto).toContain('vai de 11 a 17 de março de 2027');
    const virada = explicarLugarVazio(peca('virada_sem_bug'), nada, semNada());
    expect(virada.quando?.texto).toContain('de 29 de dezembro a 4 de janeiro de 2027');
    const bissexto = explicarLugarVazio(peca('dia_que_quase_nao_existe'), nada, semNada());
    expect(bissexto.quando?.texto).toContain('29 de fevereiro de 2028');
    const agora = explicarLugarVazio(peca('seguranca_da_informacao'), nada, semNada({ hoje: '2026-12-01' }));
    expect(agora.quando?.agora).toBe(true);
    expect(agora.quando?.texto).toContain('até 3 de dezembro');
  });

  it('a curiosidade de contagem lista o que já veio', () => {
    const domingo = { event_type: 'lesson_completed', created_at: '2026-11-29T15:00:00Z', metadata: {} };
    const curiosidades = contagensDasCuriosidades({ eventos: [domingo], tentativas: [], primeiraPalavra: null, trilhasConcluidas: [], veredasConcluidas: [] }, HOJE);
    const l = explicarLugarVazio(peca('semana_inteira'), nada, semNada({ curiosidades }));
    expect(l.falta).toMatchObject({ feito: 1, alvo: 7 });
    expect(l.falta?.texto).toBe('Faltam 6 dias da semana.');
    expect(l.lista?.itens.filter(x => x.feito).map(x => x.nome)).toEqual(['domingo']);
  });

  it('o segredo continua sem número nenhum, com progresso ou sem', () => {
    for (const p of faixa.pecas.filter(x => x.dica)) {
      const l = explicarLugarVazio(p, nada, semNada());
      expect(l.falta, p.id).toBeUndefined();
      expect(l.quando, p.id).toBeUndefined();
      expect(l.caminho, p.id).toBeUndefined();
    }
  });

  /* Sem progresso, nenhum número inventado. */
  it('sem o progresso, nenhum lugar diz quanto falta', () => {
    for (const p of faixa.pecas) {
      const l = explicarLugarVazio(p, nada, { hoje: HOJE });
      if (p.insignia && /^(mestrado_)/.test(p.insignia)) continue;
      expect(l.falta, p.id).toBeUndefined();
    }
  });
});
