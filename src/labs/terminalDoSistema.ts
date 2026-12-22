import { estadoInicialC, interpretarNoCompilador, PASTA_DO_TERMINAL_C, type EstadoDoC } from './terminalDoC';
import { GPP } from './terminalDoCpp';
import { estadoInicialGo, interpretarGo, PASTA_DO_TERMINAL_GO, type EstadoDoGo } from './terminalDoGo';
import { estadoInicialRust, interpretarRust, PASTA_DO_TERMINAL_RUST, type EstadoDoRust } from './terminalDoRust';
import type { LinguagemDoSistema } from './buscaDoSistema';
import { comMedida, fontesDoPrograma, lerCarga, lerConsultas, lerRotinas, type RegistroDoSistema } from './projetoDeSistema';

/**
 * O terminal da CC-SI005: o do g++, o do Go e o do cargo das veredas de
 * antes, cada um como era, atrás de uma porta só. A pessoa reencontra o
 * terminal da vereda que concluiu, com os mesmos comandos e as mesmas
 * mensagens; o que esta porta acrescenta é o registro do que se fez nele —
 * o build que deu certo e o diagnóstico rodado —, que é o que as tarefas que
 * a conferência não refaz leem.
 *
 * O diagnóstico só conta quando o executável é o do código de agora: o
 * Valgrind de um build velho diz de outro programa.
 */

export type EstadoDoTerminalDoSistema =
  | { linguagem: 'cpp'; e: EstadoDoC }
  | { linguagem: 'go'; e: EstadoDoGo }
  | { linguagem: 'rust'; e: EstadoDoRust };

export const estadoInicialDoSistema = (l: LinguagemDoSistema): EstadoDoTerminalDoSistema => {
  switch (l) {
    case 'cpp': return { linguagem: 'cpp', e: estadoInicialC() };
    case 'go': return { linguagem: 'go', e: estadoInicialGo() };
    case 'rust': return { linguagem: 'rust', e: estadoInicialRust() };
  }
};

export const PASTA_DO_TERMINAL: Record<LinguagemDoSistema, string> = { cpp: PASTA_DO_TERMINAL_C, go: PASTA_DO_TERMINAL_GO, rust: PASTA_DO_TERMINAL_RUST };

/** O executável, no nome que se digita. */
export const EXECUTAVEL: Record<LinguagemDoSistema, string> = { cpp: './busca', go: './busca', rust: './target/debug/busca' };

/** Os comandos de compilar, como os botões os digitam. */
export const COMPILAR: Record<LinguagemDoSistema, string> = { cpp: 'g++ -Wall -g -o busca busca.cpp', go: 'go build', rust: 'cargo build' };

export interface AcaoDoSistema {
  terminal: { k: 'out' | 'err'; t: string }[];
  estado: EstadoDoTerminalDoSistema;
  arquivos?: Record<string, string>;
  limpar?: boolean;
  /** O registro depois do comando. */
  registro: RegistroDoSistema;
}

const PASSOS = 5e8;

export function interpretarNoSistema(linha: string, arquivos: Record<string, string>, estado: EstadoDoTerminalDoSistema, registro: RegistroDoSistema): AcaoDoSistema {
  const fontes = fontesDoPrograma(arquivos);
  switch (estado.linguagem) {
    case 'cpp': {
      const r = interpretarNoCompilador(linha, { arquivos, estado: estado.e, limiteDePassos: PASSOS }, GPP);
      let novo = registro;
      const x = r.execucao;
      if (x?.comando === 'gcc' && x.compilou) novo = { ...novo, construiu: fontes };
      if (x?.comando === 'valgrind' && x.rodou === x.fontes && x.heap?.ferramenta.startsWith('memcheck') && !x.limite) {
        novo = { ...novo, diagnostico: { fontes, limpo: x.heap.perdidoDeVez === 0 && x.codigo === 0 } };
      }
      if (x && x.rodou === x.fontes && !x.limite && x.codigo === 0) novo = medir(novo, linha, fontes, x.saidaDoPrograma, !!x.otimizado, x.heap);
      return { terminal: r.terminal, estado: { linguagem: 'cpp', e: r.estado }, limpar: r.limpar, registro: novo };
    }
    case 'go': {
      const r = interpretarGo(linha, { arquivos, estado: estado.e, limiteDePassos: PASSOS });
      let novo = registro;
      const x = r.execucao;
      if (x?.comando === 'build' && x.compilou) novo = { ...novo, construiu: fontes };
      if ((x?.comando === 'rodar' || x?.comando === 'run') && x.rodou === x.fontes && !x.limite) {
        const rotinas = lerRotinas(x.saidaDoPrograma);
        if (rotinas !== null) novo = { ...novo, diagnostico: { fontes, limpo: rotinas === 1 } };
      }
      if (x?.comando === 'rodar' && x.rodou === x.fontes && !x.limite && x.codigo === 0) {
        const kib = /^memória em uso: (\d+) KiB/m.exec(x.saidaDoPrograma);
        novo = medir(novo, linha, fontes, x.saidaDoPrograma, true, kib ? { ferramenta: 'go', picoBytes: Number(kib[1]) * 1024 } : undefined);
      }
      return { terminal: r.terminal, estado: { linguagem: 'go', e: r.estado }, arquivos: r.arquivos, limpar: r.limpar, registro: novo };
    }
    case 'rust': {
      const r = interpretarRust(linha, { arquivos, estado: estado.e, limiteDePassos: PASSOS });
      let novo = registro;
      const x = r.execucao;
      if (x?.comando === 'build' && x.compilou) novo = { ...novo, construiu: fontes };
      if (x?.comando === 'valgrind' && x.rodou === x.fontes && x.heap?.ferramenta.startsWith('memcheck') && !x.limite) {
        novo = { ...novo, diagnostico: { fontes, limpo: x.heap.perdidoDeVez === 0 && x.codigo === 0 } };
      }
      if ((x?.comando === 'rodar' || x?.comando === 'valgrind') && x.rodou === x.fontes && !x.limite && x.codigo === 0) {
        novo = medir(novo, linha, fontes, x.saidaDoPrograma, !!x.executavel?.startsWith('target/release/'), x.heap);
      }
      return { terminal: r.terminal, estado: { linguagem: 'rust', e: r.estado }, arquivos: r.arquivos, limpar: r.limpar, registro: novo };
    }
  }
}

/** Os argumentos que o programa recebeu, lidos da linha: o que vem depois do executável. */
export function argumentosDaLinha(linha: string): string[] {
  const partes = [...linha.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map(m => m[1] ?? m[2] ?? m[3]);
  const i = partes.findIndex(p => /(^|\/)busca(\.py)?$/.test(p));
  return i < 0 ? [] : partes.slice(i + 1);
}

/**
 * Anota a medida que a execução deixou. O tempo vale de uma execução sem o
 * Valgrind, que no computador de verdade deixa o programa dezenas de vezes
 * mais lento; a memória vale do DHAT, que mede o pico, e da linha que o Go
 * escreve. Debaixo do memcheck não se anota nada: ele mede vazamento.
 */
function medir(r: RegistroDoSistema, linha: string, fontes: Record<string, string>, saida: string, otimizado: boolean,
  heap?: { ferramenta: string; picoBytes: number }): RegistroDoSistema {
  const args = argumentosDaLinha(linha);
  const ehValgrind = /^\s*valgrind\b/.test(linha);
  let novo = r;
  const carga = lerCarga(saida);
  const consultas = lerConsultas(saida);
  if (!ehValgrind && carga && consultas) novo = comMedida(novo, 'tempos', { args, cargaUs: carga.us, consultasUs: consultas.us, fontes, otimizado });
  if (heap && (heap.ferramenta === 'dhat' || heap.ferramenta === 'go') && consultas) novo = comMedida(novo, 'memorias', { args, bytes: heap.picoBytes, fontes });
  return novo;
}

/** Os executáveis que o build deixou na pasta, para a lateral mostrar. */
export function executaveisDe(estado: EstadoDoTerminalDoSistema): string[] {
  return Object.keys(estado.e.executaveis);
}
