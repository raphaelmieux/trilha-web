import { describe, expect, it } from 'vitest';
import { csvDaTabela, instrucoes, nomeDeArquivoDeDados, trechoParaRodar } from './rstudio';

describe('o Ctrl+Enter', () => {
  const script = [
    'library(ggplot2)',                       // 0
    'censo <- read.csv("dados/censo.csv")',   // 1
    '',                                        // 2
    'ggplot(censo, aes(x = populacao)) +',    // 3
    '  geom_histogram(bins = 30) +',          // 4
    '  labs(title = "a",',                    // 5
    '       x = "b")',                         // 6
    '# um comentário (com parêntese',          // 7
    'mean(censo$populacao)',                   // 8
  ].join('\n');
  const posicaoDaLinha = (n: number) => script.split('\n').slice(0, n).join('\n').length + (n ? 1 : 0);

  it('agrupa as linhas que terminam em operador ou deixam parêntese aberto', () => {
    expect(instrucoes(script)).toEqual([
      { de: 0, ate: 0 }, { de: 1, ate: 1 }, { de: 2, ate: 2 }, { de: 3, ate: 6 }, { de: 7, ate: 7 }, { de: 8, ate: 8 },
    ]);
  });

  it('do meio de um ggplot, manda o ggplot inteiro e desce para a linha seguinte', () => {
    const { codigo, cursor } = trechoParaRodar(script, posicaoDaLinha(5) + 3, posicaoDaLinha(5) + 3);
    expect(codigo.split('\n')).toHaveLength(4);
    expect(codigo).toMatch(/^ggplot\(/);
    expect(cursor).toBe(posicaoDaLinha(7));
  });

  it('pula as linhas em branco ao descer', () => {
    expect(trechoParaRodar(script, posicaoDaLinha(1), posicaoDaLinha(1)).cursor).toBe(posicaoDaLinha(3));
  });

  it('com seleção, manda a seleção e não move o cursor', () => {
    const de = script.indexOf('mean');
    expect(trechoParaRodar(script, de, de + 4)).toEqual({ codigo: 'mean', cursor: de + 4 });
  });

  it('a aspa e o parêntese dentro de texto ou comentário não abrem nada', () => {
    expect(instrucoes('x <- "(a"\ny <- 1')).toEqual([{ de: 0, ate: 0 }, { de: 1, ate: 1 }]);
    expect(instrucoes('x <- "uma\nlinha"\ny')).toEqual([{ de: 0, ate: 1 }, { de: 2, ate: 2 }]);
  });

  it('numa linha em branco não manda nada', () => {
    expect(trechoParaRodar(script, posicaoDaLinha(2), posicaoDaLinha(2)).codigo).toBe('');
  });
});

describe('a Nova tabela', () => {
  it('grava o CSV com as aspas do write.csv, sem as linhas vazias do fim', () => {
    expect(csvDaTabela(['nome', 'nota'], [['Ana, a Bia', '7.5'], ['Davi "D"', '8'], ['', ''], ['  ', '']]))
      .toBe('nome,nota\n"Ana, a Bia",7.5\n"Davi ""D""",8\n');
  });

  it('o nome do arquivo sai sem acento nem espaço, e termina em .csv', () => {
    expect(nomeDeArquivoDeDados('Minhas Notas de Março')).toBe('minhas_notas_de_marco.csv');
    expect(nomeDeArquivoDeDados('altura.CSV')).toBe('altura.csv');
    expect(nomeDeArquivoDeDados('../../etc')).toBe('etc.csv');
    expect(nomeDeArquivoDeDados('   ')).toBe('dados.csv');
  });
});
