import type { NomeInteiro } from './cTipos';

/**
 * Os tipos do simulador de C++ da CC-SI002, com os tamanhos do g++ 13 num
 * Linux de 64 bits: `int` de 4 bytes, `long` e ponteiro de 8, e os da
 * biblioteca como a libstdc++ os desenha — `std::string` tem 32 bytes (o
 * ponteiro, o tamanho e os dezesseis do texto curto guardado dentro dele),
 * `std::vector` tem 24 (três ponteiros), `std::map` e `std::set` têm 48, e o
 * `std::unique_ptr` tem o tamanho do ponteiro que ele guarda.
 *
 * O tamanho importa por dois motivos: é o que o `sizeof` da lição mostra, e é
 * o que entra na conta do Valgrind quando o objeto mora no heap.
 *
 * Não há herança nem função virtual: a vereda não as pede, e o tipo de um
 * objeto é sempre o tipo com que ele foi declarado.
 */

export type NomeStd =
  | 'string' | 'vector' | 'map' | 'set' | 'pair' | 'unique_ptr' | 'shared_ptr'
  | 'ostream' | 'istream' | 'iterador' | 'time_point' | 'duration' | 'excecao' | 'initializer_list';

export interface Campo { nome: string; tipo: TipoCpp; desloc: number; init?: unknown; p?: unknown; estatico?: boolean; acesso: Acesso }
export type Acesso = 'public' | 'private' | 'protected';

/** A classe do programa: a definição lida e, nas de modelo, os argumentos com que ela foi instanciada. */
export interface DefClasse {
  nome: string;
  /** `struct` começa pública, `class` começa privada; é o que decide o acesso de quem não escreveu nada. */
  struct: boolean;
  campos: Campo[];
  tam: number;
  alin: number;
  completa: boolean;
  /** O nome com os argumentos, como o g++ o escreve: `Pilha<int>`. */
  nomeCompleto: string;
  argsDoModelo?: TipoCpp[];
  /** Tudo o mais que o analisador e o executor precisam saber da classe. */
  info?: unknown;
}

export type TipoCpp = (
  | { k: 'void' }
  | { k: 'bool' }
  | { k: 'nullptr' }
  | { k: 'int'; nome: NomeInteiro }
  | { k: 'float' }
  | { k: 'double' }
  | { k: 'ptr'; alvo: TipoCpp }
  | { k: 'ref'; alvo: TipoCpp; rv?: boolean }
  | { k: 'array'; elem: TipoCpp; n: number | null }
  | { k: 'classe'; def: DefClasse }
  | { k: 'std'; nome: NomeStd; args: TipoCpp[]; sub?: string }
  | { k: 'func'; ret: TipoCpp; params: TipoCpp[]; variadico?: boolean }
  | { k: 'lambda'; id: number; ret?: TipoCpp; params: TipoCpp[] }
  | { k: 'tparam'; nome: string }
  | { k: 'auto' }
) & { constante?: boolean; apelido?: string };

export const VOID: TipoCpp = { k: 'void' };
export const BOOL: TipoCpp = { k: 'bool' };
export const INT: TipoCpp = { k: 'int', nome: 'int' };
export const UINT: TipoCpp = { k: 'int', nome: 'unsigned int' };
export const LONG: TipoCpp = { k: 'int', nome: 'long' };
export const ULONG: TipoCpp = { k: 'int', nome: 'unsigned long' };
export const LLONG: TipoCpp = { k: 'int', nome: 'long long' };
export const CHAR: TipoCpp = { k: 'int', nome: 'char' };
export const DOUBLE: TipoCpp = { k: 'double' };
export const FLOAT: TipoCpp = { k: 'float' };
export const NULLPTR: TipoCpp = { k: 'nullptr' };
export const SIZE_T: TipoCpp = { k: 'int', nome: 'unsigned long', apelido: 'size_t' };
export const STRING: TipoCpp = { k: 'std', nome: 'string', args: [] };
export const AUTO: TipoCpp = { k: 'auto' };
export const ptr = (alvo: TipoCpp): TipoCpp => ({ k: 'ptr', alvo });
export const ref = (alvo: TipoCpp, rv = false): TipoCpp => (rv ? { k: 'ref', alvo, rv } : { k: 'ref', alvo });
export const constante = (t: TipoCpp): TipoCpp => ({ ...t, constante: true });
export const vetor = (e: TipoCpp): TipoCpp => ({ k: 'std', nome: 'vector', args: [e] });

const TAM_INT: Record<NomeInteiro, number> = {
  char: 1, 'signed char': 1, 'unsigned char': 1, short: 2, 'unsigned short': 2, int: 4, 'unsigned int': 4,
  long: 8, 'unsigned long': 8, 'long long': 8, 'unsigned long long': 8, _Bool: 1,
};

const TAM_STD: Record<NomeStd, number> = {
  string: 32, vector: 24, map: 48, set: 48, pair: 0, unique_ptr: 8, shared_ptr: 16,
  ostream: 272, istream: 280, iterador: 8, time_point: 8, duration: 8, excecao: 16, initializer_list: 16,
};

export function tamanho(t: TipoCpp): number {
  switch (t.k) {
    case 'void': return 1;
    case 'bool': return 1;
    case 'nullptr': return 8;
    case 'int': return TAM_INT[t.nome];
    case 'float': return 4;
    case 'double': return 8;
    case 'ptr': return 8;
    case 'ref': return tamanho(t.alvo);
    case 'array': return t.n === null ? 0 : t.n * tamanho(t.elem);
    case 'classe': return t.def.tam;
    case 'std': {
      if (t.nome === 'pair') {
        const [a, b] = t.args;
        const al = Math.max(alinhamento(a), alinhamento(b));
        const fimA = tamanho(a);
        const iniB = Math.ceil(fimA / alinhamento(b)) * alinhamento(b);
        return Math.ceil((iniB + tamanho(b)) / al) * al;
      }
      if (t.nome === 'unique_ptr' && t.args[0]?.k === 'array') return 8;
      // o std::exception é só o ponteiro da tabela virtual; os outros guardam também o texto
      if (t.nome === 'excecao' && (t.sub ?? 'exception') === 'exception') return 8;
      return TAM_STD[t.nome];
    }
    case 'func': return 1;
    case 'lambda': return 1;
    case 'tparam': return 1;
    case 'auto': return 1;
  }
}

export function alinhamento(t: TipoCpp): number {
  if (t.k === 'array') return alinhamento(t.elem);
  if (t.k === 'classe') return t.def.alin;
  if (t.k === 'ref') return alinhamento(t.alvo);
  if (t.k === 'std') return t.nome === 'pair' ? Math.max(alinhamento(t.args[0]), alinhamento(t.args[1])) : 8;
  return Math.max(1, Math.min(8, tamanho(t)));
}

/** Os deslocamentos dos campos com o alinhamento do g++; campo estático não ocupa lugar no objeto. */
export function fecharClasse(def: DefClasse): void {
  let desloc = 0, alin = 1;
  for (const c of def.campos) {
    if (c.estatico) continue;
    const a = alinhamento(c.tipo);
    alin = Math.max(alin, a);
    desloc = Math.ceil(desloc / a) * a;
    c.desloc = desloc;
    desloc += tamanho(c.tipo);
  }
  def.tam = desloc === 0 ? 1 : Math.ceil(desloc / alin) * alin;
  def.alin = alin;
  def.completa = true;
}

export const ehInteiro = (t: TipoCpp) => t.k === 'int' || t.k === 'bool';
export const ehReal = (t: TipoCpp) => t.k === 'float' || t.k === 'double';
export const ehAritmetico = (t: TipoCpp) => ehInteiro(t) || ehReal(t);
export const ehPonteiro = (t: TipoCpp) => t.k === 'ptr' || t.k === 'nullptr';
export const ehEscalar = (t: TipoCpp) => ehAritmetico(t) || ehPonteiro(t);
export const semSinal = (t: TipoCpp) => (t.k === 'int' && (t.nome.startsWith('unsigned') || t.nome === '_Bool')) || t.k === 'bool';
export const ehClasse = (t: TipoCpp) => t.k === 'classe' || (t.k === 'std' && t.nome !== 'iterador');
export const tirarRef = (t: TipoCpp): TipoCpp => (t.k === 'ref' ? t.alvo : t);
export const ehStd = (t: TipoCpp, nome: NomeStd): boolean => { const u = tirarRef(t); return u.k === 'std' && u.nome === nome; };

/** A promoção de inteiros: o que é menor que `int` vira `int` numa conta, e o `bool` também. */
export function promover(t: TipoCpp): TipoCpp {
  if (t.k === 'bool') return INT;
  if (t.k === 'int' && TAM_INT[t.nome] < 4) return INT;
  return t;
}

const POSTO: Record<string, number> = { int: 1, 'unsigned int': 2, long: 3, 'unsigned long': 4, 'long long': 3, 'unsigned long long': 4 };

/** As conversões aritméticas usuais, que dizem o tipo de `a + b`. */
export function comum(a: TipoCpp, b: TipoCpp): TipoCpp {
  if (a.k === 'double' || b.k === 'double') return DOUBLE;
  if (a.k === 'float' || b.k === 'float') return FLOAT;
  const pa = promover(a), pb = promover(b);
  if (pa.k !== 'int' || pb.k !== 'int') return INT;
  const na = pa.nome, nb = pb.nome;
  if (na === nb) return { k: 'int', nome: na };
  return (POSTO[na] ?? 1) >= (POSTO[nb] ?? 1) ? { k: 'int', nome: na } : { k: 'int', nome: nb };
}

/** Tipos iguais para o compilador, sem olhar o `const` de fora nem o apelido. */
export function mesmoTipo(a: TipoCpp, b: TipoCpp): boolean {
  if (a.k !== b.k) return false;
  switch (a.k) {
    case 'int': return a.nome === (b as typeof a).nome;
    case 'ptr': return mesmoTipo(a.alvo, (b as typeof a).alvo) && !!a.alvo.constante === !!(b as typeof a).alvo.constante;
    case 'ref': return mesmoTipo(a.alvo, (b as typeof a).alvo) && !!a.alvo.constante === !!(b as typeof a).alvo.constante && !!a.rv === !!(b as typeof a).rv;
    case 'array': return mesmoTipo(a.elem, (b as typeof a).elem) && a.n === (b as typeof a).n;
    case 'classe': return a.def === (b as typeof a).def;
    case 'std': {
      const o = b as typeof a;
      return a.nome === o.nome && a.sub === o.sub && a.args.length === o.args.length && a.args.every((x, i) => mesmoTipo(x, o.args[i]));
    }
    case 'func': {
      const f = b as typeof a;
      return mesmoTipo(a.ret, f.ret) && a.params.length === f.params.length && a.params.every((p, i) => mesmoTipo(p, f.params[i]));
    }
    case 'lambda': return a.id === (b as typeof a).id;
    case 'tparam': return a.nome === (b as typeof a).nome;
    default: return true;
  }
}

// ---------- os nomes, como o g++ os escreve ----------

const NOME_INT: Partial<Record<NomeInteiro, string>> = {
  short: 'short int', 'unsigned short': 'short unsigned int', long: 'long int', 'unsigned long': 'long unsigned int',
  'long long': 'long long int', 'unsigned long long': 'long long unsigned int', _Bool: 'bool',
};

/**
 * O nome que o g++ escreve entre aspas curvas. O `std::string` aparece pelo
 * apelido; onde o g++ abre o apelido, quem escreve chama `nomeComAka`.
 */
export function nomeDoTipo(t: TipoCpp): string {
  return montar(t, '').trim();
}

/** O nome por inteiro, sem apelido nenhum: o que o g++ escreve depois de "aka". */
export function nomeSemApelido(t: TipoCpp): string {
  return montar(t, '', true).trim();
}

/**
 * O nome com o "{aka …}" que o g++ acrescenta quando o apelido esconde o tipo:
 * ‘std::string’ {aka ‘std::__cxx11::basic_string<char>’}.
 */
export function nomeComAka(t: TipoCpp): string {
  const a = nomeDoTipo(t), b = nomeSemApelido(t);
  return a === b ? `‘${a}’` : `‘${a}’ {aka ‘${b}’}`;
}

function base(t: TipoCpp, cru: boolean): string {
  const c = t.constante ? 'const ' : '';
  if (t.apelido && !cru) return c + t.apelido;
  switch (t.k) {
    case 'void': return c + 'void';
    case 'bool': return c + 'bool';
    case 'nullptr': return c + 'std::nullptr_t';
    case 'int': return c + (NOME_INT[t.nome] ?? t.nome);
    case 'float': return c + 'float';
    case 'double': return c + 'double';
    case 'classe': return c + t.def.nomeCompleto;
    case 'std': return c + nomeStd(t, cru);
    case 'tparam': return c + t.nome;
    case 'auto': return c + 'auto';
    case 'lambda': return c + `main()::<lambda(${t.params.map(p => nomeDoTipo(p)).join(', ')})>`;
    default: return '';
  }
}

function nomeStd(t: Extract<TipoCpp, { k: 'std' }>, cru: boolean): string {
  const a = t.args.map(x => (cru ? nomeSemApelido(x) : nomeDoTipo(x)));
  const fecha = (s: string) => (s.endsWith('>') ? s + ' ' : s);
  switch (t.nome) {
    case 'string': return cru ? 'std::__cxx11::basic_string<char>' : 'std::string';
    case 'vector': return `std::vector<${fecha(a[0])}>`;
    case 'set': return `std::set<${fecha(a[0])}>`;
    case 'map': return `std::map<${a[0]}, ${fecha(a[1])}>`;
    case 'pair': return `std::pair<${a[0]}, ${fecha(a[1])}>`;
    case 'unique_ptr': return `std::unique_ptr<${fecha(a[0])}>`;
    case 'shared_ptr': return `std::shared_ptr<${fecha(a[0])}>`;
    case 'ostream': return cru ? 'std::basic_ostream<char>' : 'std::ostream';
    case 'istream': return t.sub === 'ifstream' ? (cru ? 'std::basic_ifstream<char>' : 'std::ifstream') : cru ? 'std::basic_istream<char>' : 'std::istream';
    case 'iterador': return `${a[0] ?? ''}::${t.sub ?? 'iterator'}`;
    case 'time_point': return 'std::chrono::_V2::steady_clock::time_point';
    case 'duration': return t.sub ?? 'std::chrono::nanoseconds';
    case 'excecao': return `std::${t.sub ?? 'exception'}`;
    case 'initializer_list': return `std::initializer_list<${fecha(a[0])}>`;
  }
}

function montar(t: TipoCpp, dentro: string, cru = false): string {
  if (t.apelido && !cru) return `${base(t, cru)}${dentro ? ' ' + dentro : ''}`;
  switch (t.k) {
    case 'ptr': {
      const c = t.constante ? ' const' : '';
      const alvo = t.alvo;
      if (alvo.k === 'array' || alvo.k === 'func') return montar(alvo, `(*${c}${dentro})`, cru);
      return montar(alvo, `*${c}${dentro}`, cru);
    }
    case 'ref': return montar(t.alvo, `${t.rv ? '&&' : '&'}${dentro}`, cru);
    case 'array': return montar(t.elem, `${dentro}[${t.n ?? ''}]`, cru);
    case 'func': return montar(t.ret, `${dentro}(${t.params.map(p => (cru ? nomeSemApelido(p) : nomeDoTipo(p))).join(', ')})`, cru);
    default: {
      const b = base(t, cru);
      if (!dentro) return b;
      // Em C++ o g++ cola o asterisco e o e-comercial no tipo: `char*`, `const Unidade&`.
      return /^[*&]/.test(dentro) ? `${b}${dentro}` : `${b} ${dentro}`;
    }
  }
}

/**
 * O tipo sem o apelido da biblioteca. A dedução do `auto` e a dos modelos
 * ficam com o tipo de verdade: `auto e = v[0]` é ‘P’, e não o `value_type`.
 */
export function semApelido(t: TipoCpp): TipoCpp {
  if (t.apelido) { const { apelido: _a, ...resto } = t as TipoCpp & { apelido?: string }; void _a; return semApelido(resto as TipoCpp); }
  if (t.k === 'ptr') return { ...t, alvo: semApelido(t.alvo) };
  if (t.k === 'ref') return { ...t, alvo: semApelido(t.alvo) };
  return t;
}
