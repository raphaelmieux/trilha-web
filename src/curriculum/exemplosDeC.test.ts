import { describe, it, expect } from 'vitest';
import { TOPICOS_DE_C } from './c';
import { terminalDoExemploC, ARQUIVO_DO_EXEMPLO } from '../labs/exemploDeC';
import { compilarERodarC } from '../labs/cSimulado';
import { gccDisponivel, rodarNoGcc, normalizarCompilacao, normalizarValgrind } from '../labs/cDeVerdade';

/*
  Os exemplos da teoria da CC-SI001, rodando — no simulador sempre, e no gcc
  e no Valgrind de verdade no CI.

  É a trava dos exemplos de Java e de C#, pelo motivo escrito lá: escrever de
  cabeça o que um programa escreve erra por pouco e com frequência. No C os
  enganos mais prováveis são a coluna do erro — o gcc conta colunas de tela,
  e uma letra acentuada é uma —, o til embaixo do resto da linha, e o
  relatório do Valgrind, que ninguém escreve de memória.

  O quadro da lição é o terminal, com a saída indo para a tela; o gcc de
  verdade roda com ela por cano. A conferência compara os dois do mesmo
  jeito: o simulador também roda por cano, e a compilação, a saída, o código
  de saída e o relatório do Valgrind têm de coincidir.
*/

const DIR = '/home/desbravador/projeto';
const deC = TOPICOS_DE_C.filter(t => t.exemploComo === 'c');
const entradaDe = (linhas?: string[]) => (linhas ?? []).map(l => `${l}\n`).join('');
/** O endereço do %p muda a cada execução no Linux de verdade. */
const semEndereco = (t: string) => t.replace(/0x[0-9a-f]{6,}/g, '0xX');

describe('os exemplos de C da teoria', () => {
  it('existem — a lista vazia aprovaria tudo sem conferir nada', () => {
    expect(deC.length).toBeGreaterThanOrEqual(20);
    expect(deC.filter(t => t.exemploValgrind).length).toBeGreaterThanOrEqual(4);
    const semExemplo = TOPICOS_DE_C.filter(t => !t.exemplo);
    expect(deC.length + semExemplo.length).toBe(TOPICOS_DE_C.length);
  });

  it.each(deC.map(t => [t.id, t] as const))('%s: o terminal é o que a lição mostra', (_, t) => {
    expect(terminalDoExemploC(t.exemplo!, { entrada: t.exemploEntrada, valgrind: t.exemploValgrind })).toBe(t.exemploSaida);
  });

  /* O exemplo do erro existe para mostrar que nada rodou: se a saída aparecer, a lição mente. */
  it('o exemplo do erro de compilação não roda nada', () => {
    const t = deC.find(x => x.id === 'erro-de-compilacao')!;
    expect(t.exemploSaida).not.toContain('$ ./cantina');
    expect(t.exemploSaida).toMatch(/error: expected ‘;’/);
  });

  /* Os tópicos de memória prometem o que o Valgrind acusa. */
  it('os exemplos de memória mostram o que prometem', () => {
    const saida = (id: string) => deC.find(x => x.id === id)!.exemploSaida!;
    expect(saida('bytes')).toContain('Invalid write of size 4');
    expect(saida('valgrind-acha')).toContain('Address 0x0 is not stack\'d');
    expect(saida('valgrind-vazamento')).toContain('definitely lost in loss record');
    expect(saida('ordem')).toContain('16 bytes inside a block of size 20 free\'d');
    expect(saida('falha')).toContain('conferindo o estoque\nSegmentation fault (core dumped)');
  });
});

describe.runIf(gccDisponivel())('os exemplos de C no gcc e no Valgrind de verdade', () => {
  it.each(deC.map(t => [t.id, t] as const))('%s', (_, t) => {
    const pasta = { [ARQUIVO_DO_EXEMPLO]: t.exemplo! };
    const entrada = entradaDe(t.exemploEntrada);
    const g = rodarNoGcc(pasta, [ARQUIVO_DO_EXEMPLO], entrada);
    const base = { entrada, saidaEhTerminal: false, entradaEhTerminal: false, diretorio: DIR };
    const s = compilarERodarC(pasta, [ARQUIVO_DO_EXEMPLO], base);
    expect(normalizarCompilacao(s.compilacao.texto, DIR), 'compilação').toBe(g.compilacao);
    if (g.saida === undefined) { expect(s.execucao).toBeUndefined(); return; }
    expect(semEndereco(s.execucao!.saida), 'saída').toBe(semEndereco(g.saida));
    expect(s.execucao!.erro, 'erro').toBe(g.erro);
    expect(s.execucao!.codigo, 'código').toBe(g.codigo);
    const v = compilarERodarC(pasta, [ARQUIVO_DO_EXEMPLO], { ...base, valgrind: true, leakCheckFull: true });
    expect(normalizarValgrind(v.execucao!.erro), 'Valgrind').toBe(g.valgrind);
  }, 120000);
});
