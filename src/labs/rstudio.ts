/**
 * As regras do RStudio que não são tela: o que o Ctrl+Enter manda ao console,
 * o arquivo que a "Nova tabela" grava e o nome que um arquivo enviado pode ter.
 *
 * ── O Ctrl+Enter manda a instrução, e não a linha ───────────────────────────
 * No RStudio, Ctrl+Enter com o cursor solto roda a instrução inteira em que
 * ele está, e não só a linha: um ggplot escrito em quatro linhas, cada uma
 * terminando em "+", vai inteiro. Mandar só a linha do cursor deixaria o
 * console esperando o resto com o "+ " — e o desbravador, que escreveu o
 * gráfico certo, veria nada desenhado e o console travado.
 *
 * A instrução continua enquanto há parêntese, colchete ou chave aberto, texto
 * entre aspas sem fechar, ou a linha termina num operador. É a conta que o R
 * faz para decidir se mostra "+ ", feita antes de mandar.
 */

/** A linha termina pedindo mais: num operador, numa vírgula ou num parêntese aberto. */
const PEDE_MAIS = /(?:\+|-|\*|\/|\^|,|\||&|~|=|<|>|!|%[^%\s]*%|\|>|\(|\[|\{)\s*$/;

interface Leitura {
  profundidade: number;
  aspas: string | null;
}

/** Lê uma linha a partir do estado da anterior; devolve o estado e o código sem o comentário. */
function lerLinha(linha: string, antes: Leitura): { depois: Leitura; codigo: string } {
  let { profundidade, aspas } = antes;
  let codigo = '';
  for (let i = 0; i < linha.length; i++) {
    const c = linha[i];
    if (aspas) {
      codigo += c;
      if (c === '\\') { codigo += linha[i + 1] ?? ''; i++; } else if (c === aspas) aspas = null;
      continue;
    }
    if (c === '#') break;
    codigo += c;
    if (c === '"' || c === "'" || c === '`') aspas = c;
    else if (c === '(' || c === '[' || c === '{') profundidade++;
    else if (c === ')' || c === ']' || c === '}') profundidade = Math.max(0, profundidade - 1);
  }
  return { depois: { profundidade, aspas }, codigo };
}

/** As instruções do script, cada uma como o intervalo de linhas [de, ate]. */
export function instrucoes(texto: string): { de: number; ate: number }[] {
  const linhas = texto.split('\n');
  const saida: { de: number; ate: number }[] = [];
  let estado: Leitura = { profundidade: 0, aspas: null };
  let inicio = 0;
  for (let i = 0; i < linhas.length; i++) {
    const { depois, codigo } = lerLinha(linhas[i], estado);
    estado = depois;
    const continua = estado.profundidade > 0 || estado.aspas !== null || PEDE_MAIS.test(codigo);
    if (!continua || i === linhas.length - 1) {
      saida.push({ de: inicio, ate: i });
      inicio = i + 1;
      estado = { profundidade: 0, aspas: null };
    }
  }
  return saida;
}

const linhaDe = (texto: string, posicao: number) => texto.slice(0, posicao).split('\n').length - 1;
const inicioDaLinha = (linhas: string[], n: number) =>
  linhas.slice(0, n).reduce((soma, l) => soma + l.length + 1, 0);

/**
 * O que o Ctrl+Enter manda ao console, e onde o cursor vai parar.
 *
 * Com texto selecionado, vai a seleção, e o cursor fica. Com o cursor solto,
 * vai a instrução em que ele está, e o cursor desce para a primeira linha com
 * código depois dela — é assim que se roda um script inteiro apertando
 * Ctrl+Enter várias vezes.
 */
export function trechoParaRodar(texto: string, de: number, ate: number): { codigo: string; cursor: number } {
  if (ate > de) return { codigo: texto.slice(de, ate), cursor: ate };
  const linhas = texto.split('\n');
  const n = linhaDe(texto, de);
  const instrucao = instrucoes(texto).find(x => x.de <= n && n <= x.ate) ?? { de: n, ate: n };
  const codigo = linhas.slice(instrucao.de, instrucao.ate + 1).join('\n');
  let proxima = instrucao.ate + 1;
  while (proxima < linhas.length && !linhas[proxima].trim()) proxima++;
  const cursor = proxima < linhas.length ? inicioDaLinha(linhas, proxima) : texto.length;
  return { codigo: codigo.trim() ? codigo : '', cursor };
}

/* ── A Nova tabela ─────────────────────────────────────────────────────── */

/**
 * O CSV que a tabela digitada vira, com as aspas do `write.csv`: só o campo
 * que tem vírgula, aspas ou quebra de linha vai entre aspas. Linhas inteiras
 * em branco no fim não entram — a tabela abre com linhas sobrando, e um CSV
 * com dez linhas vazias no fim teria dez observações de NA no R.
 */
export function csvDaTabela(cabecalho: string[], linhas: string[][]): string {
  const campo = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const cheias = [...linhas];
  while (cheias.length && cheias[cheias.length - 1].every(v => !v.trim())) cheias.pop();
  return [cabecalho, ...cheias].map(l => l.map(v => campo(v.trim())).join(',')).join('\n') + '\n';
}

/**
 * O nome de arquivo que se pode gravar na pasta dados/: letras sem acento,
 * números, ponto, hífen e sublinhado, terminando em .csv. O nome vai para o
 * `read.csv()` que a pessoa escreve, e um acento ou um espaço ali é o
 * primeiro erro de caminho que ela teria de achar sozinha.
 */
export function nomeDeArquivoDeDados(nome: string): string {
  const base = nome.trim().replace(/\.csv$/i, '')
    .normalize('NFD').replace(/\p{Diacritic}/gu, '')
    .toLowerCase().replace(/[^a-z0-9._-]+/g, '_').replace(/^[._-]+|[._-]+$/g, '');
  return `${base || 'dados'}.csv`;
}
