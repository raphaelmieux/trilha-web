import { describe, it, expect } from 'vitest';
import {
  adicionarCena, adicionarLetreiro, adicionarMidia, aparar, cenaNoTempo, cenasAparadas, dividir, duracaoTotal,
  excluirMidia, formatarTempo, instante, lerSegundos, montagemVazia, moverCena, mudarCena, posicoesDasCenas,
  transicaoEfetiva, type Midia, type Montagem,
} from './montagemDeVideo';

/*
  A montagem do vídeo, pelas contas.

  É a mesma conta para o monitor, para o som e para a exportação, e por isso
  é aqui que ela se confere: um dissolver que encurtasse o vídeo na tela e
  não no arquivo, ou uma lâmina que perdesse um décimo no corte, sairiam
  calados em cada um dos três.
*/

const video = (id: string, duracao: number): Midia =>
  ({ id, nome: `${id}.mp4`, tipo: 'video', bytes: duracao * 1000, duracao, largura: 1920, altura: 1080, temAudio: true });
const foto = (id: string): Midia =>
  ({ id, nome: `${id}.jpg`, tipo: 'foto', bytes: 2048, duracao: null, largura: 1200, altura: 900, temAudio: false });

/** Três cenas de 4, 3 e 5 segundos, já aparadas. */
function tresCenas(): Montagem {
  let m = montagemVazia();
  for (const md of [video('a', 10), video('b', 10), video('c', 10)]) m = adicionarMidia(m, md).montagem;
  for (const id of ['a', 'b', 'c']) m = adicionarCena(m, id)!.montagem;
  const [a, b, c] = m.cenas;
  m = aparar(m, a.id, { entrada: 1, saida: 5 });
  m = aparar(m, b.id, { entrada: 0, saida: 3 });
  m = aparar(m, c.id, { entrada: 2, saida: 7 });
  return m;
}

describe('a linha do tempo', () => {
  it('corte seco põe uma cena logo depois da outra', () => {
    const m = tresCenas();
    expect(posicoesDasCenas(m)).toEqual([{ inicio: 0, fim: 4 }, { inicio: 4, fim: 7 }, { inicio: 7, fim: 12 }]);
    expect(duracaoTotal(m)).toBe(12);
  });

  it('o dissolver sobrepõe as duas cenas e encurta o vídeo', () => {
    let m = tresCenas();
    m = mudarCena(m, m.cenas[1].id, { transicao: 'dissolver', duracaoDaTransicao: 1 });
    expect(posicoesDasCenas(m)).toEqual([{ inicio: 0, fim: 4 }, { inicio: 3, fim: 6 }, { inicio: 6, fim: 11 }]);
    const meio = instante(m, 3.5);
    expect(meio.camadas.map(c => c.indice)).toEqual([0, 1]);
    expect(meio.camadas[1].opacidade).toBeCloseTo(0.5);
    expect(meio.camadas[0].ganho).toBeCloseTo(0.5);
    expect(meio.camadas[1].ganho).toBeCloseTo(0.5);
    expect(meio.camadas[0].tempoNoArquivo).toBeCloseTo(4.5);
    expect(meio.camadas[1].tempoNoArquivo).toBeCloseTo(0.5);
  });

  it('a transição não passa da metade da cena mais curta', () => {
    let m = tresCenas();
    m = aparar(m, m.cenas[0].id, { saida: 2 });
    m = mudarCena(m, m.cenas[1].id, { transicao: 'dissolver', duracaoDaTransicao: 2 });
    expect(transicaoEfetiva(m, 1)).toBe(0.5);
  });

  it('a passagem pelo preto escurece as duas pontas e não encurta nada', () => {
    let m = tresCenas();
    m = mudarCena(m, m.cenas[1].id, { transicao: 'preto', duracaoDaTransicao: 1 });
    expect(duracaoTotal(m)).toBe(12);
    expect(instante(m, 3.75).preto).toBeCloseTo(0.5);
    expect(instante(m, 4).preto).toBeCloseTo(1);
    expect(instante(m, 4.25).preto).toBeCloseTo(0.5);
    expect(instante(m, 5).preto).toBe(0);
  });

  it('o som da cena silenciada não sai, e o volume vale', () => {
    let m = tresCenas();
    m = mudarCena(m, m.cenas[0].id, { mudo: true });
    m = mudarCena(m, m.cenas[1].id, { volume: 0.4 });
    expect(instante(m, 1).camadas[0].ganho).toBe(0);
    expect(instante(m, 5).camadas[0].ganho).toBeCloseTo(0.4);
  });

  it('no fim exato fica a última cena, e no limite entre duas fica a de depois', () => {
    const m = tresCenas();
    expect(cenaNoTempo(m, 12)).toBe(2);
    expect(cenaNoTempo(m, 4)).toBe(1);
    expect(cenaNoTempo(m, 13)).toBe(-1);
  });
});

describe('aparar', () => {
  it('mexer numa ponta não arrasta a outra, e a cena fica com meio segundo pelo menos', () => {
    let m = tresCenas();
    const id = m.cenas[0].id;
    m = aparar(m, id, { entrada: 9 });
    expect(m.cenas[0]).toMatchObject({ entrada: 4.5, saida: 5 });
    m = aparar(m, id, { saida: 50 });
    expect(m.cenas[0]).toMatchObject({ entrada: 4.5, saida: 10 });
    m = aparar(m, id, { entrada: -3 });
    expect(m.cenas[0]).toMatchObject({ entrada: 0, saida: 10 });
  });

  it('na foto, aparar é escolher quanto tempo ela fica na tela', () => {
    let m = adicionarMidia(montagemVazia(), foto('f')).montagem;
    m = adicionarCena(m, 'f')!.montagem;
    expect(cenasAparadas(m)).toHaveLength(0);
    m = aparar(m, m.cenas[0].id, { saida: 5 });
    expect(m.cenas[0]).toMatchObject({ entrada: 0, saida: 5 });
    expect(cenasAparadas(m)).toHaveLength(1);
  });

  it('o vídeo inteiro não conta como aparado', () => {
    let m = adicionarMidia(montagemVazia(), video('v', 8)).montagem;
    m = adicionarCena(m, 'v')!.montagem;
    expect(cenasAparadas(m)).toHaveLength(0);
    m = aparar(m, m.cenas[0].id, { saida: 7.5 });
    expect(cenasAparadas(m)).toHaveLength(1);
  });
});

describe('a lâmina', () => {
  it('divide a cena debaixo do indicador sem perder nem repetir um décimo', () => {
    const m = tresCenas();
    const r = dividir(m, 5.5)!;
    expect(r.montagem.cenas).toHaveLength(4);
    const [, b1, b2] = r.montagem.cenas;
    expect(b1).toMatchObject({ entrada: 0, saida: 1.5 });
    expect(b2).toMatchObject({ entrada: 1.5, saida: 3, transicao: 'corte' });
    expect(b2.id).toBe(r.id);
    expect(duracaoTotal(r.montagem)).toBe(12);
    expect(cenasAparadas(r.montagem).length).toBe(4);
  });

  it('na foto, as duas metades somam o tempo de antes', () => {
    let m = adicionarMidia(montagemVazia(), foto('f')).montagem;
    m = adicionarCena(m, 'f')!.montagem;
    const r = dividir(m, 1)!;
    expect(r.montagem.cenas.map(c => c.saida)).toEqual([1, 2]);
  });

  it('em cima da borda não há o que dividir', () => {
    const m = tresCenas();
    expect(dividir(m, 4.05)).toBeNull();
    expect(dividir(m, 20)).toBeNull();
  });

  it('no meio de um dissolver, divide a cena que está aparecendo', () => {
    let m = tresCenas();
    m = mudarCena(m, m.cenas[1].id, { transicao: 'dissolver', duracaoDaTransicao: 1 });
    const r = dividir(m, 3.5)!;
    expect(r.montagem.cenas[1]).toMatchObject({ midia: 'b', saida: 0.5 });
  });
});

describe('a ordem e o projeto', () => {
  it('mover leva a cena para a posição pedida, e as outras se acomodam', () => {
    const m = tresCenas();
    const ultima = m.cenas[2].id;
    expect(moverCena(m, ultima, 0).cenas.map(c => c.midia)).toEqual(['c', 'a', 'b']);
    expect(moverCena(m, ultima, 9).cenas.map(c => c.midia)).toEqual(['a', 'b', 'c']);
  });

  it('o mesmo arquivo aberto duas vezes é uma mídia só', () => {
    const m = adicionarMidia(montagemVazia(), video('v', 8)).montagem;
    const r = adicionarMidia(m, { ...video('v', 8), id: 'outro' });
    expect(r.repetida).toBe(true);
    expect(r.id).toBe('v');
    expect(r.montagem.midias).toHaveLength(1);
  });

  it('tirar a mídia do projeto leva as cenas dela, e não os letreiros', () => {
    let m = tresCenas();
    m = adicionarLetreiro(m, 0, 'Acampamento').montagem;
    m = excluirMidia(m, 'b');
    expect(m.cenas.map(c => c.midia)).toEqual(['a', 'c']);
    expect(m.letreiros).toHaveLength(1);
  });

  it('o letreiro aparece no tempo dele, e o vazio não aparece', () => {
    let m = tresCenas();
    const r = adicionarLetreiro(m, 1, 'Acampamento');
    m = adicionarLetreiro(r.montagem, 0, '   ').montagem;
    expect(instante(m, 0.5).letreiros).toEqual([]);
    expect(instante(m, 2).letreiros.map(l => l.texto)).toEqual(['Acampamento']);
    expect(instante(m, 4).letreiros).toEqual([]);
  });
});

describe('o tempo escrito', () => {
  it('escreve como os programas de edição', () => {
    expect(formatarTempo(0)).toBe('0:00,0');
    expect(formatarTempo(65.25)).toBe('1:05,3');
  });

  it('lê vírgula, ponto e minutos', () => {
    expect(lerSegundos('2,5')).toBe(2.5);
    expect(lerSegundos('2.5')).toBe(2.5);
    expect(lerSegundos('1:05,5')).toBe(65.5);
    expect(lerSegundos('dois')).toBeNull();
    expect(lerSegundos('')).toBeNull();
  });
});
