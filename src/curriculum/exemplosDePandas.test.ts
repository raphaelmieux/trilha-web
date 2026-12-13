import { beforeAll, describe, expect, it } from 'vitest';
import { VEREDAS, type TopicoDeVereda } from './veredas';
import { carregarPyodideDaAnalise, type PyodideDaAnalise } from '../labs/pyodideDeTeste';
import {
  gravarArquivos, NUCLEO_DO_CADERNO, REINICIAR_NUCLEO, rodarCelula, type ResultadoDaCelula,
} from '../labs/nucleoDoCaderno';
import { ARQUIVOS_DOS_EXEMPLOS, PREPARO_DO_BANCO, transcreverCelula } from '../labs/exemploDePandas';

/*
  O que a teoria da CC-BE004 promete é o que o pandas mostra.

  Cada exemplo roda no núcleo do caderno, com o pandas e o matplotlib de
  verdade e os arquivos da cantina na pasta, e o quadro "E o caderno mostra" é
  comparado caractere por caractere com a transcrição do que a célula mostrou.
  Uma tabela escrita à mão erra o alinhamento, o NaN e o float que o pandas
  escolhe; um gráfico descrito à mão erra o número de barras. Nada disso
  estoura, e quem confere o próprio caderno contra o exemplo conclui que o
  dele é que está errado.
*/

let py: PyodideDaAnalise;

beforeAll(async () => {
  py = await carregarPyodideDaAnalise();
  py.runPython(NUCLEO_DO_CADERNO);
  py.runPython(gravarArquivos(ARQUIVOS_DOS_EXEMPLOS));
  py.runPython(PREPARO_DO_BANCO);
}, 300_000);

const exemplos = (): [string, TopicoDeVereda][] => VEREDAS
  .flatMap(v => v.modulos.flatMap(m => m.licoes).map(l => [v.code, l] as const))
  .flatMap(([code, l]) => (l.tipo === 'teoria' ? l.topicos.map(t => [code, t] as [string, TopicoDeVereda]) : []))
  .filter(([, t]) => t.exemploComo === 'pandas');

/** Cada exemplo num núcleo vazio, como a pessoa o rodaria numa célula nova. */
function rodar(codigo: string): ResultadoDaCelula {
  py.runPython(REINICIAR_NUCLEO);
  return JSON.parse(py.runPython(rodarCelula(codigo)) as string);
}

describe('os exemplos de pandas da teoria', () => {
  it('há exemplos para conferir', () => {
    expect(exemplos().length).toBeGreaterThanOrEqual(18);
  });

  it('todo exemplo roda sem erro, e declara o que mostra', () => {
    const quebrados = exemplos()
      .map(([code, t]) => [code, t, rodar(t.exemplo ?? '')] as const)
      .filter(([, t, r]) => !r.ok || t.exemploSaida === undefined)
      .map(([code, t, r]) => `${code}/${t.id}: ${r.ok ? 'sem exemploSaida' : transcreverCelula(r)}`);
    expect(quebrados).toEqual([]);
  }, 120_000);

  it('o quadro é o que a célula mostrou', () => {
    const divergentes: string[] = [];
    for (const [code, t] of exemplos()) {
      const saiu = transcreverCelula(rodar(t.exemplo ?? ''));
      if (saiu !== t.exemploSaida) {
        divergentes.push(`${code}/${t.id}\n    prometido: ${JSON.stringify(t.exemploSaida)}\n    saiu:      ${JSON.stringify(saiu)}`);
      }
    }
    expect(divergentes).toEqual([]);
  }, 120_000);
});
