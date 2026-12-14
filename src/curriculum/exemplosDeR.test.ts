import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { VEREDAS, type TopicoDeVereda } from './veredas';
import type { SessaoDoR } from '../labs/nucleoDoR';
import { sessaoDoRDeTeste } from '../labs/rDeTeste';
import { ARQUIVOS_DOS_EXEMPLOS_DE_R, transcreverR } from '../labs/exemploDeR';

/*
  O que a teoria da CC-BE005 promete é o que o R mostra.

  Cada exemplo roda no console do R de verdade, num ambiente vazio, com a
  cantina na pasta, e o quadro "E o console mostra" é comparado caractere por
  caractere com o que saiu. Escrever a saída de cabeça erra: o [1], as casas
  que o R escolhe, o espaço que o str() põe. Na primeira passada, seis números
  da prosa estavam errados — a correlação, a inclinação, o R², a previsão —,
  todos plausíveis.

  E a prosa cita números que não estão em quadro nenhum. Eles ficam na tabela
  de baixo, cada um com a conta que o produz: o texto diz "0,93", a conta
  arredonda a correlação a duas casas, e as duas têm de bater.
*/

let r: SessaoDoR;

beforeAll(async () => {
  r = await sessaoDoRDeTeste(60_000);
  await r.iniciar();
  await r.gravar(ARQUIVOS_DOS_EXEMPLOS_DE_R);
}, 180_000);

afterAll(() => r?.encerrar());

const topicos = (): TopicoDeVereda[] => VEREDAS
  .filter(v => v.code === 'CC-BE005')
  .flatMap(v => v.modulos.flatMap(m => m.licoes))
  .flatMap(l => (l.tipo === 'teoria' ? l.topicos : []));

async function rodar(codigo: string) {
  await r.enviar('rm(list = ls()); graphics.off()');
  return r.enviar(codigo);
}

describe('os exemplos de R da teoria', () => {
  it('há exemplos para conferir, e todo exemplo de R declara o que mostra', () => {
    const exemplos = topicos().filter(t => t.exemploComo === 'r');
    expect(exemplos.length).toBeGreaterThanOrEqual(20);
    expect(exemplos.filter(t => !t.exemplo || t.exemploSaida === undefined).map(t => t.id)).toEqual([]);
  });

  it('o quadro é o que o console mostrou', async () => {
    const divergentes: string[] = [];
    for (const t of topicos().filter(x => x.exemploComo === 'r')) {
      const saiu = transcreverR(await rodar(t.exemplo ?? ''));
      if (saiu !== t.exemploSaida) {
        divergentes.push(`${t.id}\n    prometido: ${JSON.stringify(t.exemploSaida)}\n    saiu:      ${JSON.stringify(saiu)}`);
      }
    }
    expect(divergentes).toEqual([]);
  }, 180_000);
});

/** O que a prosa afirma, e a conta em R que tem de dar o mesmo número. */
const AFIRMACOES: { topico: string; trecho: string; conta: string }[] = [
  { topico: 'desvio-padrao', trecho: 'em média 22 copos', conta: 'round(mean(read.csv("mes.csv")$suco))' },
  { topico: 'desvio-padrao', trecho: 'com desvio de 10', conta: 'round(sd(read.csv("mes.csv")$suco))' },
  { topico: 'desvio-padrao', trecho: 'dias de 4 e dias de 43', conta: 'paste(range(read.csv("mes.csv")$suco), collapse = " ")' },
  { topico: 'pearson', trecho: 'dão 0,93', conta: 'with(read.csv("mes.csv"), round(cor(temperatura, suco), 2))' },
  { topico: 'spearman', trecho: 'abaixo de 0,6', conta: 'cor(c(1:9, 10), c(2, 4, 5, 4, 6, 7, 8, 9, 10, 200)) < 0.6' },
  { topico: 'amostra-e-media', trecho: 'deu 28 copos', conta: '{ m <- read.csv("mes.csv"); set.seed(3); round(mean(m[sample(nrow(m), 8), ]$suco)) }' },
  { topico: 'amostra-e-media', trecho: 'dias é 22', conta: 'round(mean(read.csv("mes.csv")$suco))' },
  { topico: 'terceira-variavel', trecho: 'correlação de 0,89', conta: 'with(read.csv("mes.csv"), round(cor(suco, sorvete), 2))' },
  { topico: 'tirar-a-terceira', trecho: 'Nos 12 dias', conta: 'nrow(subset(read.csv("mes.csv"), temperatura >= 22 & temperatura <= 26))' },
  { topico: 'tirar-a-terceira', trecho: 'para 0,03', conta: 'with(subset(read.csv("mes.csv"), temperatura >= 22 & temperatura <= 26), round(cor(suco, sorvete), 2))' },
  { topico: 'lm', trecho: '2,1 copos', conta: 'round(coef(lm(suco ~ temperatura, read.csv("mes.csv")))[[2]], 1)' },
  { topico: 'summary-do-modelo', trecho: 'Aqui, 0,87', conta: 'round(summary(lm(suco ~ temperatura, read.csv("mes.csv")))$r.squared, 2)' },
  { topico: 'reta-e-previsao', trecho: 'uns 39 copos', conta: 'round(predict(lm(suco ~ temperatura, m <- read.csv("mes.csv")), data.frame(temperatura = 30)))[[1]]' },
  { topico: 'reta-e-previsao', trecho: 'de 14 a 29 graus', conta: 'paste(range(read.csv("mes.csv")$temperatura), collapse = " ")' },
  { topico: 'interpretar', trecho: 'correlação de 0,93', conta: 'with(read.csv("mes.csv"), round(cor(temperatura, suco), 2))' },
  { topico: 'interpretar', trecho: 'abaixo de 0,001', conta: 'with(read.csv("mes.csv"), cor.test(temperatura, suco)$p.value < 0.001)' },
];

/** O número do trecho, como o R o escreveria: vírgula vira ponto, "de 4 e dias de 43" vira "4 43". */
function numeroDoTrecho(trecho: string): string {
  const nums = trecho.match(/\d+(?:,\d+)?/g) ?? [];
  return nums.map(n => n.replace(',', '.')).join(' ');
}

describe('os números que a prosa cita', () => {
  it('cada afirmação está no texto do tópico, e a conta dá o mesmo número', async () => {
    const porId = new Map(topicos().map(t => [t.id, t.explicacao.join(' ')]));
    const erradas: string[] = [];
    for (const a of AFIRMACOES) {
      const texto = porId.get(a.topico);
      if (!texto?.includes(a.trecho)) { erradas.push(`${a.topico}: o texto não diz "${a.trecho}"`); continue; }
      const resposta = (await r.perguntar({ v: a.conta })).v;
      const esperado = typeof resposta === 'boolean' ? true : numeroDoTrecho(a.trecho);
      const obtido = typeof resposta === 'boolean' ? resposta : String(resposta);
      if (obtido !== esperado) erradas.push(`${a.topico}: "${a.trecho}", e a conta deu ${JSON.stringify(resposta)}`);
    }
    expect(erradas).toEqual([]);
  }, 120_000);
});
