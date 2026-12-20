import { describe, it, expect } from 'vitest';
import { TOPICOS_DE_CPP } from './cpp';
import { terminalDoExemploCpp, ARQUIVO_DO_EXEMPLO_CPP } from '../labs/exemploDeCpp';
import { compilarERodarCpp } from '../labs/cppSimulado';
import { gppDisponivel, rodarNoGpp } from '../labs/gppDeVerdade';
import { normalizarCompilacao, normalizarValgrind } from '../labs/cDeVerdade';

/*
  Os exemplos da teoria da CC-SI002, rodando — no simulador sempre, e no g++
  e no Valgrind de verdade no CI.

  É a trava dos exemplos de C, pelo motivo escrito lá: escrever de cabeça o
  que um programa escreve erra por pouco e com frequência, e no C++ o g++
  escreve mensagens compridas — a nota que aponta o cabeçalho da biblioteca,
  o "In instantiation of" com o tipo montado — que ninguém acerta de memória.

  O tempo medido é a exceção: o quadro mostra o do relógio do simulador, e a
  comparação com o g++ troca os números por N dos dois lados.
*/

const DIR = '/home/desbravador/projeto';
const deCpp = TOPICOS_DE_CPP.filter(t => t.exemploComo === 'cpp');
const entradaDe = (linhas?: string[]) => (linhas ?? []).map(l => `${l}\n`).join('');
const semTempo = (t: string) => t.replace(/\d+ us/g, 'N us');

describe('os exemplos de C++ da teoria', () => {
  it('existem — a lista vazia aprovaria tudo sem conferir nada', () => {
    expect(deCpp.length).toBeGreaterThanOrEqual(20);
    expect(deCpp.filter(t => t.exemploValgrind).length).toBeGreaterThanOrEqual(2);
    const semExemplo = TOPICOS_DE_CPP.filter(t => !t.exemplo);
    expect(deCpp.length + semExemplo.length).toBe(TOPICOS_DE_CPP.length);
  });

  it.each(deCpp.map(t => [t.id, t] as const))('%s: o terminal é o que a lição mostra', (_, t) => {
    expect(terminalDoExemploCpp(t.exemplo!, { entrada: t.exemploEntrada, valgrind: t.exemploValgrind })).toBe(t.exemploSaida);
  });

  /* Os exemplos de erro existem para mostrar que nada rodou, e os de memória, o que o Valgrind acusa. */
  it('os exemplos mostram o que prometem', () => {
    const saida = (id: string) => deCpp.find(x => x.id === id)!.exemploSaida!;
    expect(saida('esqueceu-std')).not.toContain('$ ./cantina');
    expect(saida('privado')).toContain('is private within this context');
    expect(saida('modelo-recusa')).toContain('In instantiation of');
    expect(saida('new-delete')).toContain('definitely lost in loss record');
    expect(saida('unique-ptr')).toContain('All heap blocks were freed');
    const [lista, conjunto] = [...saida('duas-solucoes').matchAll(/em (\d+) us/g)].map(m => Number(m[1]));
    expect(conjunto).toBeLessThan(lista);
    const tempos = [...saida('laco-dentro-de-laco').matchAll(/em (\d+) us/g)].map(m => Number(m[1]));
    expect(tempos[2] / tempos[1]).toBeGreaterThan(3);
  });
});

describe.runIf(gppDisponivel())('os exemplos de C++ no g++ e no Valgrind de verdade', () => {
  it.each(deCpp.map(t => [t.id, t] as const))('%s', (_, t) => {
    const pasta = { [ARQUIVO_DO_EXEMPLO_CPP]: t.exemplo! };
    const entrada = entradaDe(t.exemploEntrada);
    const g = rodarNoGpp(pasta, [ARQUIVO_DO_EXEMPLO_CPP], entrada);
    const base = { entrada, saidaEhTerminal: false, diretorio: DIR, limiteDePassos: 5_000_000 };
    const s = compilarERodarCpp(pasta, [ARQUIVO_DO_EXEMPLO_CPP], base);
    expect(normalizarCompilacao(s.compilacao.texto, DIR), 'compilação').toBe(g.compilacao);
    if (g.saida === undefined) { expect(s.execucao).toBeUndefined(); return; }
    expect(semTempo(s.execucao!.saida), 'saída').toBe(semTempo(g.saida));
    expect(s.execucao!.erro, 'erro').toBe(g.erro);
    expect(s.execucao!.codigo, 'código').toBe(g.codigo);
    const v = compilarERodarCpp(pasta, [ARQUIVO_DO_EXEMPLO_CPP], { ...base, valgrind: true, leakCheckFull: true });
    expect(normalizarValgrind(v.execucao!.erro), 'Valgrind').toBe(g.valgrind);
  }, 120000);
});
