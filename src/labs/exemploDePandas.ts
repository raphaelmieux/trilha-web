import { descricaoDaFigura } from './cadernoDeAnalise';
import type { ResultadoDaCelula } from './nucleoDoCaderno';

/**
 * Os exemplos da teoria da CC-BE004: a cantina do clube num fim de semana.
 *
 * O exemplo nunca é o exercício. Os laboratórios mexem nos municípios do IBGE;
 * a teoria mexe nas vendas da cantina — poucas linhas, que cabem inteiras no
 * quadro ao lado do código, e com o que cada tópico precisa mostrar: um valor
 * que falta, um que destoa, uma segunda tabela para juntar e um banco para a
 * consulta SQL.
 *
 * Cada exemplo roda no pandas de verdade em `exemplosDePandas.test.ts`, com
 * estes arquivos na pasta, e o quadro mostra a transcrição do que a célula
 * mostrou: o texto, a tabela como o pandas a escreve, e a figura pela
 * descrição dela.
 */

export const ARQUIVOS_DOS_EXEMPLOS: Record<string, string> = {
  'cantina.csv': [
    'dia,lanche,quantidade,preco',
    'sábado,pastel,30,6.0',
    'sábado,suco,25,4.0',
    'sábado,pipoca,,3.0',
    'sábado,bolo,12,5.0',
    'domingo,pastel,41,6.0',
    'domingo,suco,33,4.0',
    'domingo,pipoca,18,3.0',
    'domingo,bolo,150,5.0',
  ].join('\n') + '\n',
  'lanches.csv': [
    'lanche,tipo',
    'pastel,salgado',
    'suco,bebida',
    'bolo,doce',
    'cachorro-quente,salgado',
  ].join('\n') + '\n',
};

/**
 * O banco da cantina, criado antes dos exemplos que consultam SQL: o estoque de
 * cada lanche. É Python, e não um arquivo versionado, porque são três linhas.
 */
export const PREPARO_DO_BANCO = [
  'import sqlite3 as _s',
  '_c = _s.connect("cantina.db")',
  '_c.execute("DROP TABLE IF EXISTS estoque")',
  '_c.execute("CREATE TABLE estoque (lanche TEXT, unidades INTEGER)")',
  '_c.executemany("INSERT INTO estoque VALUES (?, ?)", [("pastel", 40), ("suco", 60), ("pipoca", 25), ("bolo", 8)])',
  '_c.commit(); _c.close()',
].join('\n');

/** O que a célula mostrou, como texto: é o quadro "E o caderno mostra". */
export function transcreverCelula(r: ResultadoDaCelula): string {
  return r.saidas.map(s => {
    switch (s.tipo) {
      case 'fluxo': return s.texto.replace(/\n$/, '');
      case 'texto': return s.texto;
      case 'tabela': return s.tabela.texto;
      case 'imagem': return `[${descricaoDaFigura(s.titulo, s.eixos)}]`;
      case 'erro': return s.traceback;
    }
  }).join('\n');
}
