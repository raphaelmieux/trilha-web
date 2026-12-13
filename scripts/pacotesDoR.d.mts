export interface PacoteDoR {
  nome: string;
  versao: string;
  arquivo: string;
  md5: string;
  licenca: string;
}
export const VERSAO_DO_R: string;
export const REPOSITORIO_DO_R: string;
export const RAIZES_DO_R: string[];
export const CAMINHO_DO_MANIFESTO: string;
export function lerIndice(texto: string): Record<string, Record<string, string>>;
export function fechoDoR(indice: Record<string, Record<string, string>>, raizes?: string[]): PacoteDoR[];
export function lerManifesto(): Promise<PacoteDoR[]>;
export function garantirPacotesDoR(cache: string): Promise<PacoteDoR[]>;
