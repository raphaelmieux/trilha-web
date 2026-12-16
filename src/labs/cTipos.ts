/**
 * Os tipos do simulador de C, com os tamanhos de um Linux de 64 bits (LP64):
 * `int` de 4 bytes, `long` e ponteiro de 8. É a máquina contra a qual o CI
 * confere, e é a que o `sizeof` da lição mostra.
 *
 * O nome que o gcc escreve nas mensagens sai de `nomeDoTipo`: `char *`,
 * `int (*)[3]`, `struct no *`, e o nome do `typedef` quando o tipo veio por
 * ele — o gcc diz `No *`, e não `struct no *`, a quem escreveu `No *`.
 */

export type NomeInteiro =
  | 'char' | 'signed char' | 'unsigned char' | 'short' | 'unsigned short'
  | 'int' | 'unsigned int' | 'long' | 'unsigned long' | 'long long' | 'unsigned long long' | '_Bool';

export interface Campo { nome: string; tipo: TipoC; desloc: number }

export interface DefStruct {
  nome: string | null;
  uniao: boolean;
  campos: Campo[] | null;
  tam: number;
  alin: number;
}

export type TipoC = (
  | { k: 'void' }
  | { k: 'int'; nome: NomeInteiro }
  | { k: 'float' }
  | { k: 'double' }
  | { k: 'ptr'; alvo: TipoC }
  | { k: 'array'; elem: TipoC; n: number | null }
  | { k: 'struct'; def: DefStruct }
  | { k: 'func'; ret: TipoC; params: TipoC[]; variadico: boolean; semProto?: boolean }
) & { constante?: boolean; apelido?: string; enumeracao?: string };

export const VOID: TipoC = { k: 'void' };
export const INT: TipoC = { k: 'int', nome: 'int' };
export const UINT: TipoC = { k: 'int', nome: 'unsigned int' };
export const LONG: TipoC = { k: 'int', nome: 'long' };
export const ULONG: TipoC = { k: 'int', nome: 'unsigned long' };
export const CHAR: TipoC = { k: 'int', nome: 'char' };
export const BOOL: TipoC = { k: 'int', nome: '_Bool' };
export const DOUBLE: TipoC = { k: 'double' };
export const FLOAT: TipoC = { k: 'float' };
export const SIZE_T: TipoC = { k: 'int', nome: 'unsigned long', apelido: 'size_t' };
export const ptr = (alvo: TipoC): TipoC => ({ k: 'ptr', alvo });
export const CHAR_P: TipoC = ptr(CHAR);
export const CONST_CHAR_P: TipoC = ptr({ ...CHAR, constante: true });
export const VOID_P: TipoC = ptr(VOID);

const TAM_INT: Record<NomeInteiro, number> = {
  char: 1, 'signed char': 1, 'unsigned char': 1, short: 2, 'unsigned short': 2, int: 4, 'unsigned int': 4,
  long: 8, 'unsigned long': 8, 'long long': 8, 'unsigned long long': 8, _Bool: 1,
};

export function tamanho(t: TipoC): number {
  switch (t.k) {
    case 'void': return 1;
    case 'int': return TAM_INT[t.nome];
    case 'float': return 4;
    case 'double': return 8;
    case 'ptr': return 8;
    case 'array': return t.n === null ? 0 : t.n * tamanho(t.elem);
    case 'struct': return t.def.tam;
    case 'func': return 1;
  }
}

export function alinhamento(t: TipoC): number {
  if (t.k === 'array') return alinhamento(t.elem);
  if (t.k === 'struct') return t.def.alin;
  return Math.max(1, Math.min(8, tamanho(t)));
}

/** Monta os deslocamentos dos campos com o alinhamento do gcc. */
export function fecharStruct(def: DefStruct, campos: { nome: string; tipo: TipoC }[]): void {
  let desloc = 0, alin = 1;
  def.campos = campos.map(c => {
    const a = alinhamento(c.tipo);
    alin = Math.max(alin, a);
    if (def.uniao) return { ...c, desloc: 0 };
    desloc = Math.ceil(desloc / a) * a;
    const r = { ...c, desloc };
    desloc += tamanho(c.tipo);
    return r;
  });
  const bruto = def.uniao ? Math.max(0, ...def.campos.map(c => tamanho(c.tipo))) : desloc;
  def.tam = Math.ceil(bruto / alin) * alin;
  def.alin = alin;
}

export const ehInteiro = (t: TipoC) => t.k === 'int';
export const ehReal = (t: TipoC) => t.k === 'float' || t.k === 'double';
export const ehAritmetico = (t: TipoC) => ehInteiro(t) || ehReal(t);
export const ehPonteiro = (t: TipoC) => t.k === 'ptr';
export const ehEscalar = (t: TipoC) => ehAritmetico(t) || ehPonteiro(t);
export const semSinal = (t: TipoC) => t.k === 'int' && (t.nome.startsWith('unsigned') || t.nome === '_Bool');

/** O arranjo vira ponteiro para o primeiro, e a função, ponteiro para ela. */
export function decair(t: TipoC): TipoC {
  if (t.k === 'array') return ptr(t.elem);
  if (t.k === 'func') return ptr(t);
  return t;
}

/** A promoção de inteiros: o que é menor que `int` vira `int` numa conta. */
export function promover(t: TipoC): TipoC {
  if (t.k === 'int' && TAM_INT[t.nome] < 4) return INT;
  if (t.k === 'int' && t.enumeracao) return INT;
  return t;
}

const POSTO: Record<string, number> = { int: 1, 'unsigned int': 2, long: 3, 'unsigned long': 4, 'long long': 3, 'unsigned long long': 4 };

/** As conversões aritméticas usuais, que dizem o tipo de `a + b`. */
export function comum(a: TipoC, b: TipoC): TipoC {
  if (a.k === 'double' || b.k === 'double') return DOUBLE;
  if (a.k === 'float' || b.k === 'float') return FLOAT;
  const pa = promover(a), pb = promover(b);
  if (pa.k !== 'int' || pb.k !== 'int') return INT;
  return (POSTO[pa.nome] ?? 1) >= (POSTO[pb.nome] ?? 1) ? { k: 'int', nome: pa.nome } : { k: 'int', nome: pb.nome };
}

/** O nome que o gcc escreve entre aspas curvas. */
export function nomeDoTipo(t: TipoC): string {
  return montar(t, '').trim();
}

function base(t: TipoC): string {
  const c = t.constante ? 'const ' : '';
  if (t.apelido) return c + t.apelido;
  switch (t.k) {
    case 'void': return c + 'void';
    case 'int': return c + (t.enumeracao ? `enum ${t.enumeracao}` : t.nome === 'short' ? 'short int' : t.nome === 'unsigned short' ? 'short unsigned int' : t.nome === 'long' ? 'long int' : t.nome === 'unsigned long' ? 'long unsigned int' : t.nome === 'long long' ? 'long long int' : t.nome === 'unsigned long long' ? 'long long unsigned int' : t.nome);
    case 'float': return c + 'float';
    case 'double': return c + 'double';
    case 'struct': return c + `${t.def.uniao ? 'union' : 'struct'} ${t.def.nome ?? '<anonymous>'}`;
    default: return '';
  }
}

function montar(t: TipoC, dentro: string): string {
  if (t.apelido) return `${base(t)}${dentro ? ' ' + dentro : ''}`;
  switch (t.k) {
    case 'ptr': {
      const c = t.constante ? ' const' : '';
      const alvo = t.alvo;
      if (alvo.k === 'array' || alvo.k === 'func') return montar(alvo, `(*${c}${dentro})`);
      return montar(alvo, `*${c}${dentro}`);
    }
    case 'array': return montar(t.elem, `${dentro}[${t.n ?? ''}]`);
    case 'func': return montar(t.ret, `${dentro}(${t.params.length ? t.params.map(nomeDoTipo).join(', ') + (t.variadico ? ', ...' : '') : t.semProto ? '' : 'void'})`);
    default: {
      const b = base(t);
      if (!dentro) return b;
      return dentro.startsWith('*') || dentro.startsWith('(') ? `${b} ${dentro}` : `${b} ${dentro}`;
    }
  }
}

/** Tipos iguais para o compilador, sem olhar o `const` de fora nem o apelido. */
export function mesmoTipo(a: TipoC, b: TipoC): boolean {
  if (a.k !== b.k) return false;
  switch (a.k) {
    case 'int': return a.nome === (b as typeof a).nome;
    case 'ptr': return mesmoTipo(a.alvo, (b as typeof a).alvo);
    case 'array': return mesmoTipo(a.elem, (b as typeof a).elem) && (a.n === null || (b as typeof a).n === null || a.n === (b as typeof a).n);
    case 'struct': return a.def === (b as typeof a).def;
    case 'func': {
      const f = b as typeof a;
      return mesmoTipo(a.ret, f.ret) && (a.semProto || f.semProto || (a.params.length === f.params.length && a.params.every((p, i) => mesmoTipo(p, f.params[i]))));
    }
    default: return true;
  }
}
