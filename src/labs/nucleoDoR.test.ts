import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { RespostaDoR, SessaoDoR } from './nucleoDoR';
import { pedeGgplot2 } from './nucleoDoR';
import { sessaoDoRDeTeste } from './rDeTeste';

/*
  O console da CC-BE005 é o REPL do R de verdade, e estas travas conferem o
  que a sessão faz em volta dele: a ordem das linhas, os gráficos que saem e
  os que não saem, o painel Environment, o que se pergunta ao R e o que
  acontece quando um comando não termina.
*/

const texto = (r: RespostaDoR) => r.linhas.map(l => (l.prompt ?? '') + l.texto).join('\n');

let r: SessaoDoR;
let boasVindas: string;

beforeAll(async () => {
  r = await sessaoDoRDeTeste(4_000);
  boasVindas = (await r.iniciar()).map(l => l.texto).join('\n');
}, 120_000);

afterAll(() => r?.encerrar());

describe('o console é o do R', () => {
  it('abre com a mensagem de boas-vindas do próprio R', () => {
    expect(boasVindas).toMatch(/^\s*R version 4\.6/);
    expect(boasVindas).toContain("Type 'q()' to quit R.");
  });

  it('cada linha leva o prompt com que o R a leu, e o "+" da linha que continua', async () => {
    const a = await r.enviar('dobro <- function(n) {\n  n * 2\n}\ndobro(21)');
    expect(texto(a)).toBe('> dobro <- function(n) {\n+   n * 2\n+ }\n> dobro(21)\n[1] 42');
    expect(a.prompt).toBe('> ');
  });

  it('a linha que fica aberta deixa o console esperando o resto', async () => {
    const a = await r.enviar('soma <- function(a, b) {');
    expect(a.prompt).toBe('+ ');
    const b = await r.enviar('  a + b\n}\nsoma(2, 3)');
    expect(texto(b)).toBe('+   a + b\n+ }\n> soma(2, 3)\n[1] 5');
  });

  it('o aviso sai depois do comando, e o erro não impede a linha seguinte', async () => {
    const a = await r.enviar('log(-1)\nstop("parou")\n1 + 1');
    expect(a.linhas).toEqual([
      { tipo: 'entrada', prompt: '> ', texto: 'log(-1)' },
      { tipo: 'saida', texto: '[1] NaN' },
      { tipo: 'erro', texto: 'Warning message:' },
      { tipo: 'erro', texto: 'In log(-1) : NaNs produced' },
      { tipo: 'entrada', prompt: '> ', texto: 'stop("parou")' },
      { tipo: 'erro', texto: 'Error: parou' },
      { tipo: 'entrada', prompt: '> ', texto: '1 + 1' },
      { tipo: 'saida', texto: '[1] 2' },
    ]);
  });

  it('o erro de um objeto que não existe é o do R, sem nada da sessão no meio', async () => {
    const a = await r.enviar('hist(nao_existe)');
    expect(texto(a)).toBe("> hist(nao_existe)\nError: object 'nao_existe' not found");
  });

  it('o Source não imprime o que não se manda imprimir, como o source() do R', async () => {
    const a = await r.executarArquivo('script.R', 'x <- 10\nx\nprint(x * 2)\n');
    expect(texto(a)).toBe('> source("script.R")\n[1] 20');
  });
});

describe('os gráficos', () => {
  it('saem um por página, com o que a página mostra', async () => {
    const a = await r.enviar('hist(c(1, 2, 2, 3, 3, 3), main = "Notas", xlab = "nota")\nboxplot(c(1, 5, 9, 30))');
    expect(a.graficos).toHaveLength(2);
    const [h, b] = a.graficos.map(g => g.metricas!);
    expect(h).toMatchObject({ motor: 'base', funcao: 'hist', titulo: 'Notas', x: 'nota', y: 'Frequency', explicitos: ['main', 'xlab'] });
    expect(h.retangulos).toBeGreaterThan(0);
    expect(b).toMatchObject({ motor: 'base', funcao: 'boxplot' });
    for (const g of a.graficos) expect([...g.png.slice(1, 4)].map(c => String.fromCharCode(c)).join('')).toBe('PNG');
  });

  it('o que se desenha por cima no comando seguinte troca a imagem, e não abre outra', async () => {
    const a = await r.enviar('abline(h = 2)');
    expect(a.graficos).toHaveLength(1);
    expect(a.graficos[0].metricas).toMatchObject({ funcao: 'boxplot', continuacao: true });
  });

  it('um comando que não desenha nada não repete o gráfico aberto', async () => {
    const a = await r.enviar('y <- 3');
    expect(a.graficos).toHaveLength(0);
  });

  it('o rótulo padrão não conta como escrito à mão', async () => {
    const a = await r.enviar('plot(cars$speed, cars$dist)');
    expect(a.graficos[0].metricas).toMatchObject({ funcao: 'plot', x: 'cars$speed', explicitos: [] });
  });

  it('o ggplot2 se instala na primeira vez que se pede, e o gráfico diz as camadas', async () => {
    /* Com a semente 12, o sorteio do ggplot2 cai na dica de boas-vindas: a
       sessão a cala, senão o console sairia diferente uma vez em dez. */
    const a = await r.enviar(
      'set.seed(12)\nlibrary(ggplot2)\n'
      + 'ggplot(mtcars, aes(x = mpg)) + geom_histogram(bins = 8) + labs(title = "Consumo", x = "milhas por galão")',
    );
    expect(texto(a)).not.toMatch(/there is no package/);
    expect(texto(a)).not.toMatch(/ggplot2-book|posit|tidyverse/i);
    expect(a.graficos).toHaveLength(1);
    expect(a.graficos[0].metricas).toMatchObject({
      motor: 'ggplot2',
      titulo: 'Consumo',
      x: 'milhas por galão',
      explicitos: ['title', 'x'],
      camadas: ['GeomBar'],
      estatisticas: ['StatBin'],
    });
  }, 60_000);

  it('o ggplot que abre o dispositivo também é lido', async () => {
    /* O ggplot chama grid.newpage() antes de haver dispositivo: o gancho
       anota a página, e só então o R abre o png. Abrir não pode esquecer. */
    const a = await r.enviar('graphics.off()\nggplot(mtcars, aes(wt, mpg)) + geom_point()');
    expect(a.graficos).toHaveLength(1);
    expect(a.graficos[0].metricas).toMatchObject({ motor: 'ggplot2', camadas: ['GeomPoint'], pontos: 32 });
  });

  it('pedeGgplot2 reconhece library, require e o ::', () => {
    expect(pedeGgplot2('library(ggplot2)')).toBe(true);
    expect(pedeGgplot2('require("ggplot2")')).toBe(true);
    expect(pedeGgplot2('ggplot2::ggplot(d)')).toBe(true);
    expect(pedeGgplot2('# ggplot é bonito')).toBe(false);
  });
});

describe('o que a tela lê do R', () => {
  it('o painel Environment mostra o quadro com obs. e variáveis, e o valor como o str()', async () => {
    const a = await r.enviar('clube <- data.frame(nome = c("Ana", "Bia"), idade = c(11, 12))\nidades <- c(11, 12, 13)');
    expect(a.ambiente.find(i => i.nome === 'clube')).toEqual({ nome: 'clube', tipo: 'dados', classe: 'data.frame', resumo: '2 obs. of 2 variables' });
    expect(a.ambiente.find(i => i.nome === 'idades')).toMatchObject({ tipo: 'valor', resumo: 'num [1:3] 11 12 13' });
    expect(a.ambiente.map(i => i.nome)).not.toContain('.estado');
  });

  it('View() abre a tabela na tela, com as colunas como texto', async () => {
    const a = await r.enviar('View(clube)');
    expect(a.visualizar).toEqual([{ nome: 'clube', linhas: 2, colunas: ['nome', 'idade'], dados: [['Ana', 'Bia'], ['11', '12']] }]);
  });

  it('as perguntas das tarefas veem o ambiente global e os gráficos já mostrados', async () => {
    const p = await r.perguntar({
      tem: 'exists("clube") && nrow(clube) == 2',
      hist: 'any(vapply(graficos(), function(g) identical(g$funcao, "hist"), TRUE))',
      quebra: 'stop("x")',
    });
    expect(p).toEqual({ tem: true, hist: true, quebra: false });
  });

  it('a pasta do projeto mostra os arquivos gravados e o script', async () => {
    await r.gravar({ 'dados/municipios.csv': 'codigo,nome\n1,A\n' });
    const pasta = await r.pasta();
    expect(pasta.map(a => a.nome)).toEqual(expect.arrayContaining(['dados/municipios.csv', 'script.R']));
    const a = await r.enviar('nrow(read.csv("dados/municipios.csv"))');
    expect(texto(a)).toContain('[1] 1');
  });
});

describe('o comando que não termina', () => {
  it('é interrompido no prazo, e o console volta a responder', async () => {
    const a = await r.enviar('while (TRUE) {}');
    expect(a.prompt).toBe('> ');
    const b = await r.enviar('1 + 1');
    expect(texto(b)).toContain('[1] 2');
  }, 60_000);

  it('o Restart R esquece as variáveis e mantém a pasta', async () => {
    await r.reiniciar();
    const a = await r.enviar('exists("clube")\nfile.exists("dados/municipios.csv")');
    expect(texto(a)).toBe('> exists("clube")\n[1] FALSE\n> file.exists("dados/municipios.csv")\n[1] TRUE');
  }, 60_000);
});
