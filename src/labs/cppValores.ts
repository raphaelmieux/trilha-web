import type { Bloco } from './cMemoria';
import type { DefClasse, TipoCpp } from './cppTipos';

/**
 * Os valores do processo de C++ rodando.
 *
 * O simulador de C guarda tudo em bytes, e é o que faz o ponteiro de C
 * existir. Aqui a vereda é outra: o que importa é quando um objeto nasce,
 * quando é copiado e quando morre, e a memória dos contêineres da
 * biblioteca — e reescrever a libstdc++ sobre bytes não ensinaria nada a
 * mais. Então cada lugar é uma célula com o valor dentro e o endereço que o
 * objeto teria no computador do clube, e o que vai para o heap passa pelo
 * mesmo `malloc` do simulador de C, com os tamanhos que a libstdc++ pede:
 * é isso que deixa o "total heap usage" do Valgrind igual ao de verdade.
 */

export interface Cel { v: Val; end: number; morta?: boolean; bloco?: Bloco }

export type Val =
  | number
  | Ptr
  | Obj
  | Str
  | Vec
  | Arv
  | Par
  | Up
  | Sp
  | Iter
  | Lam
  | Fluxo
  | Tempo
  | Excecao
  | Lista
  | undefined;

/** Ponteiro: a célula para onde aponta, ou o arranjo e a posição quando dá para andar com ele. */
export interface Ptr { k: 'p'; cel: Cel | null; arr?: Cel[]; idx?: number; end: number; tipo?: TipoCpp }
export interface Obj { k: 'o'; def: DefClasse; campos: Cel[] }
/** O texto da `std::string`, um byte por caractere, e a capacidade que a libstdc++ reservou. */
export interface Str { k: 's'; s: string; cap: number; bloco?: Bloco }
export interface Vec { k: 'v'; elems: Cel[]; cap: number; bloco?: Bloco; tElem: TipoCpp; base: number }
/** `std::map` e `std::set`: os nós em ordem, cada um com o bloco que a libstdc++ pediu para ele. */
export interface Arv { k: 'a'; nos: No[]; tChave: TipoCpp; tValor?: TipoCpp }
export interface No { chave: Cel; valor?: Cel; bloco: Bloco; par?: Par }
export interface Par { k: 'par'; a: Cel; b: Cel }
export interface Up { k: 'up'; alvo: Ptr | null; arr: boolean }
export interface Sp { k: 'sp'; alvo: Ptr | null; ctrl: Controle | null }
export interface Controle { fortes: number; bloco: Bloco; juntoDoObjeto: boolean }
export interface Iter { k: 'it'; cont: Vec | Arv | Str; idx: number }
export interface Lam { k: 'l'; id: number; capturas: Map<string, Cel>; esteThis?: Ptr }
/** O que um `std::ifstream` guarda: os bytes do arquivo, onde está a leitura e os dois blocos que a libstdc++ pediu ao abrir. */
export interface Arquivo { nome: string; dados: Uint8Array; pos: number; falhou: boolean; fim: boolean; aberto: boolean; blocos: number[] }
export interface Fluxo { k: 'fx'; qual: 'cout' | 'cerr' | 'cin' | 'arquivo'; arq?: Arquivo }
/** O relógio do simulador, em nanossegundos: o ponto no tempo e a duração entre dois. */
export interface Tempo { k: 't'; ns: number; duracao: boolean; unidade?: 'ns' | 'us' | 'ms' | 's'; real?: number }
/** A exceção da biblioteca: a mensagem mora num texto com contagem de referências, no heap. */
export interface Excecao { k: 'x'; tipo: string; msg: string; valor?: Val; tipoDoValor?: TipoCpp; cow?: { bloco: Bloco; refs: number } }
export interface Lista { k: 'li'; itens: Cel[] }

export const ehPtr = (v: Val): v is Ptr => typeof v === 'object' && v !== null && v.k === 'p';
export const ehObj = (v: Val): v is Obj => typeof v === 'object' && v !== null && v.k === 'o';
export const ehStr = (v: Val): v is Str => typeof v === 'object' && v !== null && v.k === 's';
export const ehVec = (v: Val): v is Vec => typeof v === 'object' && v !== null && v.k === 'v';
export const ehArv = (v: Val): v is Arv => typeof v === 'object' && v !== null && v.k === 'a';

export const NULO: Ptr = { k: 'p', cel: null, end: 0 };

export function novaCel(v: Val, end = 0): Cel { return { v, end }; }

/** O texto em bytes de um caractere, como a `std::string` guarda: "ã" são dois. */
export function paraBytes(s: string): string {
  return String.fromCharCode(...new TextEncoder().encode(s));
}

export function deBytes(s: string): string {
  const b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255;
  return new TextDecoder().decode(b);
}
