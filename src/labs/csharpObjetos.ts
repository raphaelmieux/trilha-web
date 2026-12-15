import type { InfoDeTipo } from './csharpAnalisador';
import type { Expr } from './csharpSintaxe';
import { type Tipo, DYN } from './csharpTipos';
import type { Car, Dec } from './csharpValores';

/**
 * Os valores do C# em tempo de execução que não são número nem texto: o
 * objeto, as coleções, o delegado, a tarefa. Moram fora do executor e dos
 * nativos porque os dois os usam — e um importando o outro fecharia o laço
 * de ESM que devolve `undefined` calado.
 */

export class Objeto {
  campos = new Map<string, Valor>();
  /** Os quadros da pilha de quando a exceção foi lançada. */
  pilha?: string[];
  /** O tipo de cada campo do objeto anônimo, que o valor sozinho não diz: `3.0` e `3` são o mesmo número aqui. */
  tiposDosCampos?: Map<string, Tipo>;
  constructor(public tipo: InfoDeTipo, public args: Tipo[] = []) {}
}

export class Colecao {
  versao = 0;
  constructor(public tipo: 'List' | 'HashSet' | 'Queue' | 'Stack' | 'Array', public itens: Valor[], public elem: Tipo) {}
}

export class Dicio {
  mapa = new Map<string, { k: Valor; v: Valor }>();
  versao = 0;
  constructor(public tk: Tipo, public tv: Tipo) {}
}

/** O resultado preguiçoso do LINQ: refeito a cada vez que se percorre, como no .NET. */
export class Sequencia {
  constructor(public gerar: () => Valor[], public nomeDotnet: string, public elem: Tipo, public ordenada?: { chaves: { f: (v: Valor) => Valor; desc: boolean }[]; fonte: () => Valor[] }) {}
}

export class Funcao {
  /** A lambda escrita, quando o delegado nasceu de uma: o servidor lê dela o nome de cada parâmetro. */
  lambda?: Expr & { k: 'lambda' };
  /** Onde a lambda nasceu: o EF Core avalia ali o que ela captura (`minimo`, em `m => m.Idade > minimo`). */
  contexto?: unknown;
  constructor(public chamar: (args: Valor[]) => Valor, public tipo: Tipo = DYN) {}
}

export class TuplaCs {
  constructor(public itens: Valor[], public nomes: (string | null)[] = []) {}
}

export class Tarefa {
  constructor(public valor: Valor, public erro: ExcecaoCs | null = null, public tipo: Tipo = DYN) {}
}

export class EnumValor {
  constructor(public tipo: InfoDeTipo, public nome: string, public num: number) {}
}

export class Par {
  constructor(public chave: Valor, public valor: Valor, public tk: Tipo = DYN, public tv: Tipo = DYN) {}
}

/** `DateTime`: os milissegundos do relógio de parede, guardados como se fossem UTC. */
export class DataCs {
  /** `soData`: um `DateOnly`, que guarda o dia e não tem hora. */
  constructor(public ms: number, public soData = false) {}
}

export class Grupo {
  constructor(public chave: Valor, public itens: Valor[], public tk: Tipo, public te: Tipo) {}
}

export class Construtor$ {
  constructor(public texto = '') {}
}

/** `^1`: o índice contado do fim. */
export class DoFim {
  constructor(public n: number) {}
}

export class Ref {
  constructor(public ler: () => Valor, public escrever: (v: Valor) => void) {}
}

export type Valor = null | undefined | boolean | number | string | Car | Dec | Objeto | Colecao | Dicio | Sequencia | Funcao
  | TuplaCs | Tarefa | EnumValor | Par | DataCs | Grupo | Construtor$ | Ref | object;

/** Uma exceção do C# lançada e ainda não capturada. */
export class ExcecaoCs extends Error {
  constructor(public obj: Objeto) { super('ExcecaoCs'); }
}


/** `Date.UTC` lê os anos de 0 a 99 como 1900 a 1999; o `DateTime` começa no ano 1, e o padrão dele é 01/01/0001. */
export function utc(ano: number, mes: number, dia = 1, h = 0, mi = 0, s = 0, ms = 0): number {
  const d = new Date(0);
  d.setUTCFullYear(ano, mes, dia);
  return d.getTime() + Date.UTC(1970, 0, 1, h, mi, s, ms);
}
