import { describe, it, expect } from 'vitest';
import { VEREDAS, licoesDaVereda, type TopicoDeVereda } from './veredas';
import { executarProgramaKotlin } from '../labs/kotlinSimulado';
import { kotlinDisponivel, rodarNoKotlin } from '../labs/kotlinDeVerdade';
import { CONSOLE_DE_REFERENCIA } from '../labs/referenciasDaCcMb003';

/*
  Os exemplos de Kotlin da teoria, conferidos rodando — no simulador sempre,
  e no kotlinc de verdade no CI.

  É a trava dos exemplos de Dart, pelo motivo escrito lá: escrever de cabeça
  o que um programa escreve erra por pouco e com frequência. No Kotlin o
  engano mais provável é o toString de uma data class e a mensagem do
  compilador, que muda de uma versão para outra.

  A solução de referência do laboratório de console vai junto: ela é a saída
  que as metas esperam, e o kotlinc tem de escrever o mesmo.
*/

const topicos: [string, TopicoDeVereda][] = VEREDAS
  .flatMap(v => licoesDaVereda(v).map(l => [v, l] as const))
  .flatMap(([v, l]) => (l.tipo === 'teoria' ? l.topicos.map(t => [`${v.code} · ${t.id}`, t] as [string, TopicoDeVereda]) : []))
  .filter(([, t]) => t.exemploComo === 'kotlin');

const terminalDoSimulador = (fonte: string, entrada: string[] = []) => {
  const r = executarProgramaKotlin({ 'clube.kt': fonte }, 'clube.kt', entrada);
  return r.problemas.length ? (r.erro ?? '').split('\n')[0] : `${r.saida}${r.erro ?? ''}`.replace(/\n$/, '');
};

const ENTRADAS_DA_REFERENCIA = [['Tucano'], ['Falcão'], ['Arara'], []];

describe('os exemplos de Kotlin da teoria', () => {
  it('existem — a lista vazia aprovaria tudo sem conferir nada', () => {
    expect(topicos.length).toBeGreaterThanOrEqual(5);
  });

  it.each(topicos)('%s escreve o que a lição diz', (_, t) => {
    expect(t.exemploSaida, 'todo exemplo de Kotlin declara a saída').toBeDefined();
    expect(terminalDoSimulador(t.exemplo ?? '', t.exemploEntrada)).toBe(t.exemploSaida);
  });

  it('o kotlinc de verdade escreve o mesmo, nos exemplos e na referência do console', () => {
    if (!kotlinDisponivel()) return;
    const programas = [
      ...topicos.map(([, t]) => ({ fonte: t.exemplo ?? '', entrada: t.exemploEntrada })),
      ...ENTRADAS_DA_REFERENCIA.map(entrada => ({ fonte: CONSOLE_DE_REFERENCIA, entrada })),
    ];
    const nomes = [...topicos.map(([n]) => n), ...ENTRADAS_DA_REFERENCIA.map(e => `referência do console com ${JSON.stringify(e)}`)];
    const r = rodarNoKotlin(programas);
    const diferencas: string[] = [];
    programas.forEach((p, i) => {
      const obtido = r[i].erros.length ? r[i].erros[0] : `${r[i].saida}`.replace(/\n$/, '');
      const esperado = terminalDoSimulador(p.fonte, p.entrada);
      if (obtido !== esperado) diferencas.push(`${nomes[i]}: o simulador deu ${JSON.stringify(esperado)}, o kotlinc deu ${JSON.stringify(obtido)}`);
    });
    if (diferencas.length) console.log(`::error title=Exemplos de Kotlin::${diferencas.join('%0A')}`);
    expect(diferencas).toEqual([]);
  }, 600000);
});
