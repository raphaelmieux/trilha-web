export interface PacoteDoR {
  nome: string;
  versao: string;
  arquivo: string;
  md5: string;
  licenca: string;
  /** Os pacotes da lista de que este depende (Depends e Imports, sem os que vêm com o R). */
  depende: string[];
  /** A pasta do repositório, pela versão do R, quando não é a do R do webR. */
  pasta?: string;
}
export const VERSAO_DO_R: string;
export const REPOSITORIO_DO_R: string;
export const RAIZES_DO_R: string[];
export const CAMINHO_DO_MANIFESTO: string;
export function lerIndice(texto: string): Record<string, Record<string, string>>;
export const DA_PASTA: Record<string, string>;
export function fechoDoR(
  indice: Record<string, Record<string, string>>,
  raizes?: string[],
  outras?: Record<string, Record<string, Record<string, string>>>,
  pasta?: Record<string, string>,
): PacoteDoR[];
export function lerManifesto(): Promise<PacoteDoR[]>;
export function garantirPacotesDoR(cache: string): Promise<PacoteDoR[]>;
