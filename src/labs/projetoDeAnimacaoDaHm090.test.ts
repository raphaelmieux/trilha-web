import { describe, it, expect } from 'vitest';
import { PAPEL, type Gesto, type Quadro } from './animacao';
import {
  METAS_DA_ANIMACAO, QUADROS_PEDIDOS, contextoInicial, medidasDaAnimacao, quadrosComCebola, quadrosEmBranco,
  quadrosRepetidos, type ContextoDaAnimacao,
} from './projetoDeAnimacaoDaHm090';

/*
  O projeto de animação da HM090, pelas regras.

  As três que erram calado se invertidas: o quadro duplicado e não mexido não
  conta como movimento; a comparação é da folha pintada, e não da lista de
  gestos; e o GIF exportado antes de a animação mudar deixa de valer.
*/

const meta = (id: string) => METAS_DA_ANIMACAO.find(m => m.id === id)!;
const bola = (x: number): Gesto => ({ tipo: 'traco', cor: 3, espessura: 30, pontos: [x, 180] });
const quadro = (id: string, ...gestos: Gesto[]): Quadro => ({ id, gestos });

/** Uma bola que anda doze passos, desenhada com a casca de cebola nos quadros do meio. */
function animacaoPronta(): ContextoDaAnimacao {
  const quadros = Array.from({ length: QUADROS_PEDIDOS }, (_, k) => quadro(`q${k}`, bola(40 + k * 34)));
  return {
    ...contextoInicial(),
    animacao: { qps: 12, quadros },
    comCebola: ['q1', 'q2', 'q3', 'q4'],
    tocou: true, versao: 30, exportada: 30, nomeDoArquivo: 'bola.gif',
    minha: true, titulo: 'A bola que rola', sobre: 'Uma bola vermelha atravessa a tela da esquerda para a direita, em doze passos iguais a doze quadros por segundo.',
  };
}

describe('o projeto de animação', () => {
  it('abre com tudo por fazer', () => {
    const ctx = contextoInicial();
    expect(METAS_DA_ANIMACAO.filter(m => m.feita(ctx)).map(m => m.id)).toEqual([]);
  });

  it('a solução de referência fecha todas as tarefas', () => {
    const ctx = animacaoPronta();
    expect(METAS_DA_ANIMACAO.filter(m => !m.feita(ctx)).map(m => m.id)).toEqual([]);
  });

  it('o quadro em branco não conta, e a dica diz qual é', () => {
    const ctx = animacaoPronta();
    ctx.animacao.quadros[4] = quadro('q4');
    expect(quadrosEmBranco(ctx.animacao)).toEqual([5]);
    expect(meta('quadros').feita(ctx)).toBe(false);
    expect(meta('quadros').andamento!(ctx)).toBe('11 desenhados — 1 em branco');
    expect(meta('quadros').dicas!(ctx)[0]).toMatch(/quadro 5 está em branco/);
  });

  it('o quadro duplicado e não mexido é um engasgo, e não um passo', () => {
    const ctx = animacaoPronta();
    ctx.animacao.quadros[7] = quadro('copia', ...ctx.animacao.quadros[6].gestos);
    expect(quadrosRepetidos(ctx.animacao)).toEqual([8]);
    expect(meta('muda').feita(ctx)).toBe(false);
    expect(meta('muda').andamento!(ctx)).toBe('1 quadro igual ao anterior');
    expect(meta('muda').dicas!(ctx)).toEqual([expect.stringMatching(/quadro 8 está igual ao 7/)]);
  });

  it('a comparação é da folha: um traço apagado inteiro deixa o quadro igual ao anterior', () => {
    const ctx = animacaoPronta();
    const anterior = ctx.animacao.quadros[2];
    ctx.animacao.quadros[3] = quadro('q3', ...anterior.gestos,
      { tipo: 'traco', cor: 1, espessura: 4, pontos: [400, 40, 440, 40] },
      { tipo: 'traco', cor: PAPEL, espessura: 20, pontos: [395, 40, 445, 40] });
    expect(quadrosRepetidos(ctx.animacao)).toEqual([4]);
  });

  it('a casca de cebola conta os quadros que ainda existem, e não o primeiro', () => {
    const ctx = animacaoPronta();
    ctx.comCebola = ['q0', 'q1', 'sumiu'];
    expect(quadrosComCebola(ctx)).toBe(1);
    expect(meta('cebola').feita(ctx)).toBe(false);
    expect(meta('cebola').andamento!(ctx)).toBe('1 de 3 quadros');
  });

  it('exportar e mexer depois deixa o GIF velho, e a tarefa volta a pedir', () => {
    const ctx = animacaoPronta();
    ctx.versao = 31;
    expect(meta('exportar').feita(ctx)).toBe(false);
    expect(meta('exportar').dicas!(ctx)[0]).toMatch(/depois de exportar/);
  });

  it('exportar uma folha em branco logo ao abrir não vale', () => {
    const ctx = { ...contextoInicial(), exportada: 0 };
    expect(meta('exportar').feita(ctx)).toBe(false);
  });

  it('o caderno diz quanto confere e pede só o que falta', () => {
    const ctx = { ...animacaoPronta(), minha: false, sobre: 'Uma bola.' };
    expect(meta('caderno').andamento!(ctx)).toBe('1 de 3 conferem');
    expect(meta('caderno').dicas!(ctx)).toHaveLength(2);
  });

  it('a entrega leva as medidas, e não os desenhos', () => {
    const m = medidasDaAnimacao(animacaoPronta());
    expect(m).toEqual({ quadros: 12, qps: 12, segundos: 1, comCebola: 4, cores: 1, titulo: 'A bola que rola' });
    expect(JSON.stringify(m)).not.toMatch(/gestos|pontos/);
  });
});
