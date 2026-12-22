import { describe, it, expect } from 'vitest';
import { programaDaEtapa, ETAPAS_DO_SISTEMA, type LinguagemDoSistema, type EtapaDoSistema } from './buscaDoSistema';
import { CENARIOS_DO_SISTEMA, DADOS_DO_SISTEMA, perdidoDeVez, type CenarioDoSistema, type ExecucaoDoSistema } from './projetoDeSistema';
import { RODAR_NO_SIMULADOR } from './sistemaNoSimulador';
import { gppDisponivel, rodarComandosNoGpp } from './gppDeVerdade';
import { goDisponivel, rodarNoGo, normalizarGo } from './goDeVerdade';
import { rustDisponivel, rodarNoRust, normalizarRust } from './rustDeVerdade';

/*
 * Cada etapa da busca da CC-SI005, nas três linguagens, no simulador e no
 * compilador de verdade, com cada cenário da conferência: a mesma saída, o
 * mesmo erro e o mesmo código de saída. A medição é a última etapa e tem o
 * mesmo código da de vazamentos, então fica de fora.
 *
 * O que muda de uma execução para outra sai dos dois lados: os
 * microssegundos, a memória do Go (que o goHeap.test.ts confere com folga) e
 * o número da thread no pânico do Rust. Do Valgrind se compara o que ficou
 * perdido de vez, que é o que a tarefa lê.
 */

const ETAPAS: EtapaDoSistema[] = ETAPAS_DO_SISTEMA.filter(e => e !== 'medicao');
const CENARIOS = Object.values(CENARIOS_DO_SISTEMA);

const normalizar = (t: string) => t.replace(/\d+ µs/g, 'N µs').replace(/memória em uso: \d+ KiB/g, 'memória em uso: N KiB');

interface Comparavel { saida: string; erro: string; codigo: number; perdido: number | null }

function comparavel(e: { saida?: string; erro?: string; codigo?: number }, c: CenarioDoSistema, erro: (t: string) => string): Comparavel {
  const valgrind = !!c.ferramenta;
  return {
    saida: normalizar(e.saida ?? ''),
    erro: valgrind ? '' : normalizar(erro(e.erro ?? '')),
    codigo: e.codigo ?? -1,
    perdido: valgrind ? perdidoDeVez(e.erro ?? '') : null,
  };
}

function noSimulador(l: LinguagemDoSistema, etapa: EtapaDoSistema, c: CenarioDoSistema, erro: (t: string) => string): Comparavel {
  const r: ExecucaoDoSistema = RODAR_NO_SIMULADOR[l](programaDaEtapa(l, etapa), c, DADOS_DO_SISTEMA);
  expect(r.compilou, r.compilacao).toBe(true);
  expect(r.foraDoSimulador).toBeUndefined();
  return comparavel(r, c, erro);
}

const semThread = (t: string) => normalizarRust(t).replace(/thread 'main' \(\d+\)/g, "thread 'main' (N)");

describe.runIf(gppDisponivel())('a busca da CC-SI005 em C++, no g++ e no Valgrind de verdade', () => {
  for (const etapa of ETAPAS) {
    it(etapa, () => {
      const programa = programaDaEtapa('cpp', etapa);
      const comandos = CENARIOS.map(c => `${c.ferramenta ? 'valgrind --leak-check=full ' : ''}./busca ${c.args.map(a => `'${a}'`).join(' ')}`);
      const real = rodarComandosNoGpp({ ...programa, ...DADOS_DO_SISTEMA }, 'busca.cpp', 'busca', comandos);
      expect(real.compilacao).toBe('');
      CENARIOS.forEach((c, i) => {
        expect(noSimulador('cpp', etapa, c, t => t), `${etapa} ${c.id}`).toEqual(comparavel(real.resultados[i], c, t => t));
      });
    }, 600000);
  }
});

/*
 * Antes da lição de vazamentos, a rotina do progresso escreve quando o
 * escalonador do Go deixar, e às vezes depois de o programa já ter escrito o
 * resto, ou nem escreve antes do os.Exit: a ordem dessas linhas não é do
 * programa. Elas saem dos dois lados.
 */
const semProgresso = (t: string) => normalizarGo(t).split('\n').filter(l => !/^busca: \d+ linhas lidas$/.test(l)).join('\n');

describe.runIf(goDisponivel())('a busca da CC-SI005 em Go, no Go de verdade', () => {
  for (const etapa of ETAPAS) {
    it(etapa, () => {
      const programa = programaDaEtapa('go', etapa);
      for (const c of CENARIOS.filter(x => !x.ferramenta)) {
        const real = rodarNoGo({ ...programa, ...DADOS_DO_SISTEMA }, { args: c.args, binario: 'busca' });
        expect(real.compilacao).toBe('');
        expect(noSimulador('go', etapa, c, semProgresso), `${etapa} ${c.id}`).toEqual(comparavel(real, c, semProgresso));
      }
    }, 600000);
  }
});

describe.runIf(rustDisponivel())('a busca da CC-SI005 em Rust, no cargo e no Valgrind de verdade', () => {
  for (const etapa of ETAPAS) {
    it(etapa, () => {
      const programa = programaDaEtapa('rust', etapa);
      for (const c of CENARIOS) {
        const real = rodarNoRust(programa, { args: c.args, arquivos: DADOS_DO_SISTEMA, valgrind: c.ferramenta === 'memcheck' ? 'memcheck-full' : c.ferramenta });
        expect(real.saida, real.compilacao).toBeDefined();
        expect(noSimulador('rust', etapa, c, semThread), `${etapa} ${c.id}`).toEqual(comparavel(real, c, semThread));
      }
    }, 900000);
  }
});
