import type { EixoDaFigura, SaidaDaCelula } from './nucleoDoCaderno';

/**
 * O caderno da CC-BE004: células de código e de texto, com o que cada uma
 * mostrou da última vez que rodou.
 *
 * É o modelo de um arquivo .ipynb, no que a vereda usa. A saída fica guardada
 * na célula, como no Jupyter: é ela que se lê ao abrir o caderno, e é ela que
 * o examinador lê no relatório. E ela envelhece como lá: mudar o código não
 * apaga a saída de antes, só a próxima execução a troca — o que torna o
 * "Reiniciar e executar tudo" a única prova de que o caderno de agora produz
 * o que mostra.
 */

export type TipoDeCelula = 'codigo' | 'texto';

export interface CelulaDoCaderno {
  id: string;
  tipo: TipoDeCelula;
  fonte: string;
  /** O que a célula mostrou da última vez que rodou; vazio se nunca rodou. */
  saidas: SaidaDaCelula[];
  /** O número do `In [n]`, ou null se a célula nunca rodou neste núcleo. */
  n: number | null;
  /** A fonte de quando rodou: diferente da de agora, a saída é velha. */
  rodouCom?: string;
}

let proximo = 0;
/** Um id novo de célula. Não precisa ser estável: o caderno é da sessão. */
export const idDeCelula = () => `c${Date.now().toString(36)}${(proximo++).toString(36)}`;

export const celula = (tipo: TipoDeCelula, fonte: string, id = idDeCelula()): CelulaDoCaderno =>
  ({ id, tipo, fonte, saidas: [], n: null });

export const codigo = (fonte: string, id?: string) => celula('codigo', fonte, id);
export const texto = (fonte: string, id?: string) => celula('texto', fonte, id);

/** Todo texto que as células de código escreveram ou mostraram. */
export function textoDasSaidas(celulas: CelulaDoCaderno[]): string {
  const partes: string[] = [];
  for (const c of celulas) {
    for (const s of c.saidas) {
      if (s.tipo === 'fluxo' || s.tipo === 'texto') partes.push(s.texto);
      if (s.tipo === 'erro') partes.push(s.traceback);
      if (s.tipo === 'tabela') {
        partes.push(s.tabela.corpo.map(l => [...l.indice, ...l.valores].map(x => x.texto).join(' ')).join('\n'));
      }
    }
  }
  return partes.join('\n');
}

/** As tabelas que alguma célula mostrou. */
export const tabelasMostradas = (celulas: CelulaDoCaderno[]) =>
  celulas.flatMap(c => c.saidas.flatMap(s => (s.tipo === 'tabela' ? [s.tabela] : [])));

/** As figuras que alguma célula desenhou, cada uma com os eixos medidos. */
export const figurasMostradas = (celulas: CelulaDoCaderno[]) =>
  celulas.flatMap(c => c.saidas.flatMap(s => (s.tipo === 'imagem' ? [s] : [])));

/** O código de todas as células, para conferir o que foi escrito. */
export const codigoDoCaderno = (celulas: CelulaDoCaderno[]) =>
  celulas.filter(c => c.tipo === 'codigo').map(c => c.fonte).join('\n');

/**
 * O tipo de gráfico de um eixo, pelo que está desenhado nele.
 *
 * Um histograma é barra para o matplotlib e é barra aqui: o requisito pede
 * tipos diferentes, e um histograma ao lado de um gráfico de colunas é a mesma
 * marca contando outra coisa. A pizza conta como tipo, mas não tem eixo para
 * identificar.
 */
export function tipoDoEixo(e: EixoDaFigura): 'barras' | 'linhas' | 'pontos' | 'fatias' | null {
  if (e.fatias > 0) return 'fatias';
  if (e.pontos > 0) return 'pontos';
  if (e.barras > 0) return 'barras';
  if (e.linhas > 0) return 'linhas';
  return null;
}

/** Um eixo que se lê sozinho: título, e o que está em cada eixo. */
export const eixoIdentificado = (e: EixoDaFigura) =>
  e.titulo.trim() !== '' && e.rotuloX.trim() !== '' && e.rotuloY.trim() !== '';

/** As palavras de um texto, para medir uma justificativa. */
export const palavras = (t: string) => t.split(/\s+/).filter(p => /[\p{L}\d]/u.test(p));

/**
 * O que está escrito nas células de texto, sem a marcação do Markdown.
 * `depois` conta a partir da primeira célula cujo id é esse — o enunciado que
 * chega com o caderno não é justificativa de ninguém.
 */
export function textoEscrito(celulas: CelulaDoCaderno[], partida: CelulaDoCaderno[]): string[] {
  const doEnunciado = new Set(partida.filter(c => c.tipo === 'texto').map(c => c.fonte.trim()));
  return celulas
    .filter(c => c.tipo === 'texto' && !doEnunciado.has(c.fonte.trim()) && c.fonte.trim() !== '')
    .map(c => c.fonte);
}

/** A seção de um relatório em Markdown: o texto sob o título que tem a palavra. */
export function secao(celulas: CelulaDoCaderno[], titulo: RegExp): string | null {
  const textos = celulas.filter(c => c.tipo === 'texto').map(c => c.fonte).join('\n\n');
  const linhas = textos.split('\n');
  const inicio = linhas.findIndex(l => /^#{1,6}\s/.test(l) && titulo.test(l));
  if (inicio < 0) return null;
  const fim = linhas.findIndex((l, i) => i > inicio && /^#{1,6}\s/.test(l));
  return linhas.slice(inicio + 1, fim < 0 ? undefined : fim).join('\n').trim();
}

/** O que a figura diz, para quem não a vê: o título e o que há em cada eixo. */
export function descricaoDaFigura(titulo: string, eixos: EixoDaFigura[]): string {
  const partes = eixos.map(e => {
    const marcas = [
      e.barras && `${e.barras} barras`, e.linhas && `${e.linhas} linha${e.linhas > 1 ? 's' : ''}`,
      e.pontos && `${e.pontos} pontos`, e.fatias && `${e.fatias} fatias`,
    ].filter(Boolean).join(', ');
    return [e.titulo && `"${e.titulo}"`, marcas, e.rotuloX && `eixo x: ${e.rotuloX}`, e.rotuloY && `eixo y: ${e.rotuloY}`]
      .filter(Boolean).join('; ');
  });
  return `Gráfico${titulo ? ` "${titulo}"` : ''}${partes.length ? ` — ${partes.join(' | ')}` : ''}`;
}

/** A saída velha: a fonte mudou depois da execução. */
export const saidaVelha = (c: CelulaDoCaderno) => c.rodouCom !== undefined && c.rodouCom !== c.fonte;
