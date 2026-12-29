import { describe, it, expect } from 'vitest';
import { emLicoesDeTrilha, iniciaisDoNome, vizinhosNoRanking } from './vizinhosNoRanking';
import { XP_POR_VITORIA } from './xp';

/*
  O alto do ranking diz onde a pessoa está e quanto falta para subir. As
  contas são pequenas, e é justamente por isso que erram calado: um "faltam
  0 XP" no empate, um vizinho inventado acima de quem está em primeiro, uma
  posição contada da lista cortada em vez da lista inteira.
*/

const lista = (...xps: number[]) => xps.map((total_xp, i) => ({ id: `p${i + 1}`, total_xp }));

describe('vizinhosNoRanking', () => {
  it('acha a posição, o total e quem está ao lado', () => {
    const v = vizinhosNoRanking(lista(500, 410, 375, 360), 'p3');
    expect(v).toMatchObject({ posicao: 3, total: 4, faltaParaSubir: 35, folga: 15 });
    expect(v?.acima?.id).toBe('p2');
    expect(v?.abaixo?.id).toBe('p4');
  });

  it('quem está em primeiro não tem ninguém acima', () => {
    const v = vizinhosNoRanking(lista(500, 410), 'p1');
    expect(v?.acima).toBeUndefined();
    expect(v?.faltaParaSubir).toBeUndefined();
    expect(v?.folga).toBe(90);
  });

  it('quem está em último não tem ninguém atrás', () => {
    const v = vizinhosNoRanking(lista(500, 410), 'p2');
    expect(v?.abaixo).toBeUndefined();
    expect(v?.folga).toBeUndefined();
  });

  it('o empate é zero, e não um número que mande ganhar o que já se tem', () => {
    expect(vizinhosNoRanking(lista(410, 410, 300), 'p2')).toMatchObject({ faltaParaSubir: 0, folga: 110 });
  });

  it('quem não está na lista, ou não entrou, não tem posição', () => {
    expect(vizinhosNoRanking(lista(500), 'outra')).toBeNull();
    expect(vizinhosNoRanking(lista(500), undefined)).toBeNull();
    expect(vizinhosNoRanking([], 'p1')).toBeNull();
  });

  it('conta da lista inteira, e não só das linhas que a tela desenha', () => {
    const muitos = lista(...Array.from({ length: 80 }, (_, i) => 1000 - i));
    expect(vizinhosNoRanking(muitos, 'p70')).toMatchObject({ posicao: 70, total: 80 });
  });
});

describe('emLicoesDeTrilha', () => {
  const lic = XP_POR_VITORIA.licaoDeTrilha;
  it('arredonda para cima: prometer menos trabalho do que falta seria mentir', () => {
    expect(emLicoesDeTrilha(lic)).toBe('uma lição de trilha');
    expect(emLicoesDeTrilha(lic + 1)).toBe('2 lições de trilha');
    expect(emLicoesDeTrilha(35)).toBe(`${Math.ceil(35 / lic)} lições de trilha`);
  });
  it('nunca diz zero lições', () => {
    expect(emLicoesDeTrilha(0)).toBe('uma lição de trilha');
    expect(emLicoesDeTrilha(1)).toBe('uma lição de trilha');
  });
});

describe('iniciaisDoNome', () => {
  it('as duas primeiras palavras dão as iniciais', () => {
    expect(iniciaisDoNome('Pedro Henrique S.')).toBe('PH');
    expect(iniciaisDoNome('júlia m.')).toBe('JM');
  });
  it('quem escolheu aparecer por iniciais já chega com elas', () => {
    expect(iniciaisDoNome('PHS')).toBe('PH');
    expect(iniciaisDoNome('Ana')).toBe('AN');
  });
  it('nome vazio não vira rosto com letra inventada', () => {
    expect(iniciaisDoNome('   ')).toBe('');
  });
});
