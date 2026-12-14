import { ARQUIVOS_DOS_EXEMPLOS } from './exemploDePandas';
import type { MetricasDoGrafico, RespostaDoR } from './nucleoDoR';

/**
 * Os exemplos da teoria da CC-BE005: a cantina do clube, de novo.
 *
 * O exemplo nunca é o exercício. Os laboratórios mexem nos municípios do IBGE;
 * a teoria mexe na cantina. O fim de semana é o mesmo da CC-BE004 — é o que
 * deixa a lição de R e Python fazer a mesma conta nas duas linguagens sobre a
 * mesma tabela —, e o mês é novo: trinta dias, com a temperatura, o suco e o
 * sorvete vendidos e se choveu. Oito linhas não dão correlação, amostra nem
 * regressão; trinta dão, e ainda cabem inteiras num quadro.
 *
 * O mês é inventado para os exemplos, e a regra dele é uma só: o calor vende
 * suco e vende sorvete, cada um com o seu acaso, e nada mais liga os dois. Por
 * isso o suco e o sorvete andam juntos sem que um cause o outro, e entre dias
 * de temperatura parecida a ligação some — é o exemplo de correlação que não é
 * causa, do outro lado do que o laboratório mede nos municípios. A chuva está
 * na tabela e não mexe em nada: é a coluna de texto da moda.
 *
 * A faixa de 22 a 26 graus foi escolhida antes de olhar a correlação dentro
 * dela, e o mês foi sorteado até a ilustração sair limpa. Num exemplo
 * inventado isso é montar a história; com dados de verdade seria escolher a
 * faixa que dá o resultado desejado, que é o erro que o módulo ensina a
 * desconfiar.
 *
 * Cada exemplo roda no R de verdade em `exemplosDeR.test.ts`, com estes
 * arquivos na pasta, e o quadro mostra o console como o RStudio o mostra.
 */

export const ARQUIVOS_DOS_EXEMPLOS_DE_R: Record<string, string> = {
  'cantina.csv': ARQUIVOS_DOS_EXEMPLOS['cantina.csv'],
  'mes.csv': [
    'dia,temperatura,suco,sorvete,chuva',
    '1,24,21,15,nao', '2,24,25,17,nao', '3,24,25,18,nao', '4,24,24,19,nao', '5,26,31,22,sim',
    '6,27,33,17,nao', '7,26,30,15,nao', '8,29,43,20,nao', '9,29,37,26,nao', '10,28,32,22,nao',
    '11,27,32,19,sim', '12,24,29,18,nao', '13,24,32,12,nao', '14,25,32,17,sim', '15,19,16,10,nao',
    '16,18,14,4,nao', '17,17,15,6,nao', '18,19,17,9,nao', '19,17,16,6,nao', '20,15,10,5,sim',
    '21,16,4,0,sim', '22,17,9,2,sim', '23,14,4,0,nao', '24,20,9,6,nao', '25,16,16,6,nao',
    '26,20,20,13,sim', '27,22,20,16,sim', '28,20,16,3,nao', '29,24,25,19,nao', '30,24,33,18,nao',
  ].join('\n') + '\n',
};

const TIPO: Record<string, string> = {
  hist: 'histograma', boxplot: 'diagrama de caixa', barplot: 'colunas', plot: 'pontos', pie: 'pizza',
};

/** O gráfico pelo que se lê nele, como o leitor de tela o diria. */
export function descricaoDoGraficoDoR(m: MetricasDoGrafico | null): string {
  if (!m) return 'gráfico';
  const camadas = m.camadas ?? [];
  const tipo = m.motor === 'ggplot2'
    ? ((m.estatisticas ?? []).includes('StatBin') ? 'histograma'
      : camadas.includes('GeomPoint') && (m.estatisticas ?? []).includes('StatSmooth') ? 'pontos com a reta'
        : camadas.includes('GeomPoint') ? 'pontos'
          : camadas.some(c => c === 'GeomBar' || c === 'GeomCol') ? 'colunas' : 'gráfico')
    : TIPO[m.funcao ?? ''] ?? 'gráfico';
  const partes = [tipo];
  if (m.barras) partes.push(`${m.barras} barras`);
  if (m.pontos && !m.barras) partes.push(`${m.pontos} pontos`);
  if (m.titulo) partes.push(`título "${m.titulo}"`);
  if (m.x) partes.push(`eixo x: ${m.x}`);
  if (m.y) partes.push(`eixo y: ${m.y}`);
  return partes.join('; ');
}

/** O que o console mostrou, com o prompt de cada linha, e cada gráfico no fim. */
export function transcreverR(r: RespostaDoR): string {
  const linhas = r.linhas.map(l => (l.prompt ?? '') + l.texto);
  for (const g of r.graficos) linhas.push(`[Plots: ${descricaoDoGraficoDoR(g.metricas)}]`);
  return linhas.join('\n');
}
