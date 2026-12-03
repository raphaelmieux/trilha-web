import { describe, it, expect } from 'vitest';
import { VEREDAS, licoesDaVereda, type TopicoDeVereda } from './veredas';
import { executarProgramaSwift } from '../labs/swiftSimulado';
import { swiftDisponivel, rodarNoSwift } from '../labs/swiftDeVerdade';
import { contextoDaReferencia } from '../labs/referenciasDaCcMb004';

/*
  Os exemplos de Swift da teoria, conferidos rodando — no simulador sempre, e
  no swiftc de verdade no CI.

  É a trava dos exemplos de Kotlin, pelo motivo escrito lá: escrever de
  cabeça o que um programa escreve erra por pouco e com frequência. No Swift
  o engano mais provável é o Optional(…) que o print escreve, a coluna do
  erro do compilador e a linha do erro fatal.

  As soluções de referência dos três laboratórios de console vão junto: elas
  são a saída que as metas esperam, e o swiftc tem de escrever o mesmo.
*/

const topicos: [string, TopicoDeVereda][] = VEREDAS
  .flatMap(v => licoesDaVereda(v).map(l => [v, l] as const))
  .flatMap(([v, l]) => (l.tipo === 'teoria' ? l.topicos.map(t => [`${v.code} · ${t.id}`, t] as [string, TopicoDeVereda]) : []))
  .filter(([, t]) => t.exemploComo === 'swift');

/** O que o terminal mostra: o primeiro erro de compilação, ou a saída seguida da linha do erro fatal. */
const terminalDoSimulador = (arquivos: Record<string, string>, entrada: string[] = []) => {
  const r = executarProgramaSwift(arquivos, 'main.swift', entrada);
  if (r.problemas.length) return (r.erro ?? '').split('\n')[0];
  const fatal = (r.erro ?? '').split('\n').find(l => /Fatal error/.test(l));
  return `${r.saida}${fatal ?? ''}`.replace(/\n$/, '');
};

const REFERENCIAS: { nome: string; arquivos: Record<string, string>; entrada: string[] }[] = [
  ...[['Ana', 'Nana', '12'], ['Bia', '', '11'], ['Caio', 'Cacá', 'doze'], []].map(entrada => ({
    nome: `crachá com ${JSON.stringify(entrada)}`, arquivos: contextoDaReferencia('opcional').arquivos, entrada,
  })),
  { nome: 'fichas e unidades', arquivos: contextoDaReferencia('estrutura').arquivos, entrada: [] },
  { nome: 'placar da gincana', arquivos: contextoDaReferencia('protocolo').arquivos, entrada: [] },
];

describe('os exemplos de Swift da teoria', () => {
  it('existem — a lista vazia aprovaria tudo sem conferir nada', () => {
    expect(topicos.length).toBeGreaterThanOrEqual(8);
  });

  it.each(topicos)('%s escreve o que a lição diz', (_, t) => {
    expect(t.exemploSaida, 'todo exemplo de Swift declara a saída').toBeDefined();
    expect(terminalDoSimulador({ 'main.swift': t.exemplo ?? '' }, t.exemploEntrada)).toBe(t.exemploSaida);
  });

  it('o swiftc de verdade escreve o mesmo, nos exemplos e nas referências de console', () => {
    if (!swiftDisponivel()) return;
    const programas = [
      ...topicos.map(([n, t]) => ({ nome: n, arquivos: { 'main.swift': t.exemplo ?? '' }, entrada: t.exemploEntrada ?? [] })),
      ...REFERENCIAS,
    ];
    const r = rodarNoSwift(programas.map(p => ({ arquivos: p.arquivos, entrada: p.entrada })));
    const diferencas: string[] = [];
    programas.forEach((p, i) => {
      const obtido = r[i].erros.length ? r[i].erros[0] : `${r[i].saida}${r[i].fatal ?? ''}`.replace(/\n$/, '');
      const esperado = terminalDoSimulador(p.arquivos, p.entrada);
      if (obtido !== esperado) diferencas.push(`${p.nome}: o simulador deu ${JSON.stringify(esperado)}, o swiftc deu ${JSON.stringify(obtido)}`);
    });
    if (diferencas.length) console.log(`::error title=Exemplos de Swift::${diferencas.join('%0A')}`);
    expect(diferencas).toEqual([]);
  }, 900000);
});
