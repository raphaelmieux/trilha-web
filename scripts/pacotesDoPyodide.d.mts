export interface RodaDoPyodide { nome: string; arquivo: string; sha256: string }

export const PACOTES_DA_ANALISE: string[];

export function fechoDosPacotes(
  lock: { packages: Record<string, { file_name: string; sha256: string; depends: string[] }> },
  raizes?: string[],
): RodaDoPyodide[];

export function garantirPacotes(
  dirDoPyodide: string, cache: string, raizes?: string[],
): Promise<RodaDoPyodide[]>;
