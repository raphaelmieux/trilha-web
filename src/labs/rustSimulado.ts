import { cargoBuild, type Compilacao } from './rustCompilador';
import { ExecutorRust, ForaDoSimuladorRustExec, type OpcoesDaExecucaoRust, type ResultadoDaExecucaoRust } from './rustExecucao';
import './rustEmprestimo';

/**
 * O `cargo build` e o `cargo run` da CC-SI004.
 *
 * O cargo escreve as linhas dele no canal de erro — "Compiling",
 * "Finished" e "Running" —, e o programa escreve no de saída. Num
 * terminal os dois aparecem juntos, e é assim que o laboratório os mostra.
 *
 * O tempo do "Finished" muda de máquina para máquina; o simulador escreve
 * um número plausível e a comparação contra o rustc de verdade o troca dos
 * dois lados.
 */

export type PastaRust = Record<string, string>;

export interface ExecucaoDoCargo {
  /** O cargo e o programa, na ordem em que um terminal os mostra. */
  partes: { canal: 'saida' | 'erro'; texto: string }[];
  /** O código de saída do `cargo run`: 101 no erro de compilação e no pânico. */
  codigo: number;
  compilou: boolean;
  compilacao: Compilacao;
  execucao?: ResultadoDaExecucaoRust;
  foraDoSimulador?: string;
}

export function cargoRun(pasta: PastaRust, op: OpcoesDaExecucaoRust & { pacote?: string } = {}): ExecucaoDoCargo {
  const pacote = op.pacote ?? 'clube';
  const b = cargoBuild(pasta, pacote);
  const partes: ExecucaoDoCargo['partes'] = [{ canal: 'erro', texto: b.texto }];
  if (!b.ok) return { partes, codigo: 101, compilou: false, compilacao: b.compilacao, foraDoSimulador: b.compilacao.foraDoSimulador };
  partes[0].texto += `     Running \`target/debug/${pacote}\`\n`;
  const x = new ExecutorRust(b.compilacao.programa!, b.compilacao.fontes, op);
  try {
    const r = x.executar();
    partes.push(...r.partes);
    return { partes, codigo: r.limite ? -1 : r.codigo, compilou: true, compilacao: b.compilacao, execucao: r };
  } catch (e) {
    if (e instanceof ForaDoSimuladorRustExec) {
      partes.push(...x.partes, { canal: 'erro', texto: `${e.message}\n` });
      return { partes, codigo: -1, compilou: true, compilacao: b.compilacao, foraDoSimulador: e.message };
    }
    throw e;
  }
}

/** O terminal inteiro, num texto só, como o `cargo run` aparece na tela. */
export const textoDoTerminal = (r: ExecucaoDoCargo) => r.partes.map(p => p.texto).join('');
