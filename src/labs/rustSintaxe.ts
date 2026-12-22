import {
  Fonte, lerPedacos, ErroDeSintaxeRust, ForaDoSimuladorRust, diagnostico, nota, PALAVRAS,
  type Pedaco, type Trecho,
} from './rustLexico';

/**
 * A árvore do simulador de Rust da CC-SI004.
 *
 * Cada expressão tem um número (`id`), e é por ele que o analisador pendura
 * o tipo que achou, o verificador de empréstimo a posse que andou, e o
 * executor o que precisa saber para rodar sem reconferir nada.
 *
 * Duas regras da gramática do Rust erram calado se escritas do jeito
 * óbvio. A expressão de bloco (`if`, `match`, `loop`, `while`, `for`, `{}`)
 * no começo de uma instrução termina a instrução sem ponto e vírgula, e não
 * continua numa conta: `if a { 1 } else { 2 } - 1` é duas instruções. E na
 * condição do `if`, do `while`, do `match` e do `for` não cabe literal de
 * estrutura, senão `if x == Ponto { ... }` leria o bloco como campos.
 */

export type Caminho = { seg: Segmento[]; t: Trecho };
export interface Segmento { nome: string; args?: (TipoAst | { vida: string; t: Trecho })[]; t: Trecho }

export type TipoAst =
  | { k: 'caminho'; c: Caminho; t: Trecho }
  | { k: 'ref'; mut: boolean; vida?: string; alvo: TipoAst; t: Trecho }
  | { k: 'tupla'; itens: TipoAst[]; t: Trecho }
  | { k: 'arranjo'; item: TipoAst; tam?: Expr; t: Trecho }
  | { k: 'dyn'; c: Caminho; t: Trecho }
  | { k: 'impl'; c: Caminho; t: Trecho }
  | { k: 'nunca'; t: Trecho }
  | { k: 'inferir'; t: Trecho }
  | { k: 'fn'; params: TipoAst[]; ret?: TipoAst; t: Trecho };

export interface PartesDoFormato {
  texto: string;
  /** Pedaços fixos e buracos, na ordem. */
  partes: ({ lit: string } | Buraco)[];
  t: Trecho;
}
export interface Buraco {
  /** Posição do argumento, ou o nome capturado do escopo. */
  arg?: number;
  nome?: string;
  /** Onde o nome capturado está escrito dentro do texto. */
  tNome?: Trecho;
  debug: boolean;
  alternado: boolean;
  largura?: number | { arg: number } | { nome: string };
  precisao?: number;
  alinha?: '<' | '>' | '^';
  preenche?: string;
  sinal?: boolean;
  zeros?: boolean;
  hex?: 'x' | 'X';
  t: Trecho;
}

export type Expr = ExprCorpo & { id: number; t: Trecho };
type ExprCorpo =
  | { k: 'lit'; tipo: 'int' | 'float' | 'str' | 'char' | 'bool'; valor: bigint | number | string | boolean; sufixo?: string }
  | { k: 'caminho'; c: Caminho }
  | { k: 'un'; op: '-' | '!' | '*'; e: Expr }
  | { k: 'ref'; mut: boolean; e: Expr }
  | { k: 'bin'; op: string; a: Expr; b: Expr; tOp: Trecho }
  | { k: 'atrib'; op: string; alvo: Expr; valor: Expr; tOp: Trecho }
  | { k: 'chamada'; f: Expr; args: Expr[] }
  | { k: 'metodo'; rec: Expr; nome: string; tNome: Trecho; turbo?: TipoAst[]; args: Expr[] }
  | { k: 'campo'; e: Expr; nome: string; tNome: Trecho }
  | { k: 'indice'; e: Expr; i: Expr }
  | { k: 'cast'; e: Expr; tipo: TipoAst }
  | { k: 'bloco'; b: Bloco; rotulo?: string; inseguro?: boolean }
  | { k: 'se'; cond: Condicao; entao: Bloco; senao?: Expr }
  | { k: 'casar'; e: Expr; bracos: Braco[] }
  | { k: 'enquanto'; cond: Condicao; corpo: Bloco; rotulo?: string }
  | { k: 'laco'; corpo: Bloco; rotulo?: string }
  | { k: 'para'; pat: Padrao; iter: Expr; corpo: Bloco; rotulo?: string }
  | { k: 'quebra'; rotulo?: string; valor?: Expr }
  | { k: 'continua'; rotulo?: string }
  | { k: 'retorna'; valor?: Expr }
  | { k: 'fecho'; params: { pat: Padrao; tipo?: TipoAst }[]; ret?: TipoAst; corpo: Expr; mover: boolean; tCabeca: Trecho }
  | { k: 'macro'; nome: string; args: Expr[]; fmt?: PartesDoFormato; tNome: Trecho; repete?: Expr }
  | { k: 'estrutura'; c: Caminho; campos: { nome: string; e: Expr; tNome: Trecho; abreviado: boolean }[]; base?: Expr }
  | { k: 'tupla'; itens: Expr[] }
  | { k: 'arranjo'; itens: Expr[] }
  | { k: 'repeticao'; item: Expr; n: Expr }
  | { k: 'intervalo'; a?: Expr; b?: Expr; inclusivo: boolean }
  | { k: 'tentar'; e: Expr }
  | { k: 'paren'; e: Expr };

export type Condicao = Expr | { k: 'let'; pat: Padrao; e: Expr; t: Trecho; id: number };
export interface Braco { pat: Padrao; guarda?: Expr; corpo: Expr; t: Trecho }

export interface Bloco { stmts: Stmt[]; fim?: Expr; t: Trecho; id: number }
export type Stmt =
  | { k: 'let'; pat: Padrao; tipo?: TipoAst; init?: Expr; senao?: Bloco; t: Trecho }
  | { k: 'expr'; e: Expr; ponto: boolean; t: Trecho }
  | { k: 'item'; item: Item; t: Trecho };

export type Padrao = PadraoCorpo & { t: Trecho; id: number };
type PadraoCorpo =
  | { k: 'curinga' }
  | { k: 'nome'; nome: string; mut: boolean; ref: boolean; refMut?: boolean; sub?: Padrao }
  | { k: 'lit'; e: Expr }
  | { k: 'intervalo'; a: Expr; b: Expr; inclusivo: boolean }
  | { k: 'tupla'; itens: Padrao[]; resto?: number }
  | { k: 'caminho'; c: Caminho }
  | { k: 'tuplaEst'; c: Caminho; itens: Padrao[]; resto?: number }
  | { k: 'est'; c: Caminho; campos: { nome: string; pat: Padrao; abreviado: boolean }[]; resto: boolean }
  | { k: 'ou'; alts: Padrao[] }
  | { k: 'ref'; mut: boolean; pat: Padrao }
  | { k: 'fatia'; itens: Padrao[]; resto?: number };

export interface Genericos {
  vidas: { nome: string; t: Trecho }[];
  tipos: { nome: string; limites: Caminho[]; t: Trecho }[];
  t?: Trecho;
}

export interface Atributos { derive: { nome: string; t: Trecho }[]; allow: string[]; teste?: boolean }

export interface ItemFn {
  k: 'fn';
  nome: string;
  tNome: Trecho;
  genericos: Genericos;
  eu?: { ref: boolean; mut: boolean; vida?: string; t: Trecho; mutVal?: boolean };
  params: { pat: Padrao; tipo: TipoAst; t: Trecho }[];
  ret?: TipoAst;
  corpo?: Bloco;
  pub: boolean;
  attrs: Atributos;
  t: Trecho;
  /** O fim da assinatura, onde o rustc põe a sugestão de `-> tipo`. */
  tAssinatura: Trecho;
  tParams: Trecho;
}
export interface ItemStruct {
  k: 'struct';
  nome: string;
  tNome: Trecho;
  genericos: Genericos;
  campos?: { nome: string; tipo: TipoAst; pub: boolean; t: Trecho }[];
  tupla?: { tipo: TipoAst; t: Trecho }[];
  attrs: Atributos;
  pub: boolean;
  t: Trecho;
}
export interface Variante { nome: string; t: Trecho; campos?: { nome: string; tipo: TipoAst; t: Trecho }[]; tupla?: { tipo: TipoAst; t: Trecho }[] }
export interface ItemEnum { k: 'enum'; nome: string; tNome: Trecho; genericos: Genericos; variantes: Variante[]; attrs: Atributos; pub: boolean; t: Trecho }
export interface ItemImpl { k: 'impl'; genericos: Genericos; traco?: Caminho; alvo: TipoAst; fns: ItemFn[]; tipos: { nome: string; tipo: TipoAst }[]; t: Trecho; tCabeca: Trecho }
export interface ItemTraco { k: 'trait'; nome: string; tNome: Trecho; fns: ItemFn[]; supers: Caminho[]; pub: boolean; attrs: Atributos; t: Trecho }
export interface ItemUse { k: 'use'; caminhos: { c: string[]; alias?: string; glob?: boolean; t: Trecho }[]; t: Trecho; pub: boolean }
export interface ItemConst { k: 'const'; nome: string; tNome: Trecho; tipo: TipoAst; e: Expr; estatico: boolean; mut: boolean; t: Trecho; attrs: Atributos }
export interface ItemMod { k: 'mod'; nome: string; tNome: Trecho; itens?: Item[]; t: Trecho; pub: boolean; attrs: Atributos }
export type Item = ItemFn | ItemStruct | ItemEnum | ItemImpl | ItemTraco | ItemUse | ItemConst | ItemMod;

export interface ArquivoRust { arq: string; fonte: Fonte; itens: Item[]; atributosInternos: string[] }

let proximoId = 1;
export const novoId = () => proximoId++;

const MACROS_DE_FORMATO = new Set(['println', 'print', 'eprintln', 'eprint', 'format', 'panic', 'write', 'writeln', 'unreachable', 'todo', 'unimplemented']);

class Leitor {
  p: Pedaco[];
  i = 0;
  constructor(public fonte: Fonte, public biblioteca = false) { this.p = lerPedacos(fonte); this.dividirFechos(); }

  /** O `>>` de `Vec<Vec<i32>>` são dois fechos: divide-se quando o tipo pede. */
  dividirFechos() { /* feito sob demanda em `fechaAngulo` */ }

  get atual() { return this.p[this.i]; }
  ver(k = 0) { return this.p[this.i + k]; }
  eh(v: string, k = 0) { const p = this.p[this.i + k]; return p && (p.t === 'op' || p.t === 'id') && p.v === v; }
  ehOp(v: string, k = 0) { const p = this.p[this.i + k]; return p && p.t === 'op' && p.v === v; }
  ehPalavra(v: string, k = 0) { const p = this.p[this.i + k]; return p && p.t === 'id' && p.v === v; }
  avancar() { return this.p[this.i++]; }
  trecho(lo: number, hi?: number): Trecho { return { arq: this.fonte.arq, lo, hi: hi ?? this.p[this.i - 1].hi }; }

  erro(msg: string, p: Pedaco = this.atual, rotulo = '', extra: Partial<Parameters<typeof diagnostico>[3]> = {}): never {
    throw new ErroDeSintaxeRust(diagnostico('error', msg, [{ trecho: { arq: this.fonte.arq, lo: p.lo, hi: Math.max(p.hi, p.lo + 1) }, texto: rotulo, primario: true }], extra));
  }

  descrever(p: Pedaco): string {
    if (p.t === 'fim') return '`<eof>`';
    if (p.t === 'str') return `\`${p.v}\``;
    if (p.t === 'id' && PALAVRAS.has(p.v)) return `keyword \`${p.v}\``;
    return `\`${p.v}\``;
  }

  esperar(v: string, contexto?: string): Pedaco {
    if (this.ehOp(v) || (this.atual.t === 'id' && this.atual.v === v)) return this.avancar();
    if (v === ';') {
      const ant = this.p[this.i - 1];
      throw new ErroDeSintaxeRust(diagnostico('error', `expected \`;\`, found ${this.descrever(this.atual)}`, [
        { trecho: { arq: this.fonte.arq, lo: ant.hi, hi: ant.hi + 1 }, texto: 'help: add `;` here', primario: true },
        ...(this.atual.t !== 'fim' ? [{ trecho: { arq: this.fonte.arq, lo: this.atual.lo, hi: this.atual.hi }, texto: 'unexpected token' }] : []),
      ]));
    }
    return this.erro(`expected \`${v}\`, found ${this.descrever(this.atual)}`, this.atual, `expected \`${v}\`${contexto ?? ''}`);
  }

  nome(): Pedaco {
    const p = this.atual;
    if (p.t !== 'id') return this.erro(`expected identifier, found ${this.descrever(p)}`, p, 'expected identifier');
    if (PALAVRAS.has(p.v) && !['self', 'Self', 'crate', 'super'].includes(p.v)) {
      return this.erro(`expected identifier, found keyword \`${p.v}\``, p, 'expected identifier, found keyword');
    }
    return this.avancar();
  }

  /** Consome um `>`, partindo `>>`, `>=` e `>>=` quando o fecho do tipo cai no meio deles. */
  fechaAngulo() {
    const p = this.atual;
    if (p.t === 'op' && p.v === '>') { this.i++; return; }
    if (p.t === 'op' && (p.v === '>>' || p.v === '>=' || p.v === '>>=')) {
      const resto = p.v.slice(1);
      this.p.splice(this.i, 1, { ...p, v: '>', hi: p.lo + 1 }, { ...p, v: resto, lo: p.lo + 1, colado: true });
      this.i++;
      return;
    }
    this.erro(`expected \`>\`, found ${this.descrever(p)}`);
  }

  // ---------------- itens ----------------

  arquivo(): ArquivoRust {
    const internos: string[] = [];
    while (this.ehOp('#') && this.ehOp('!', 1)) {
      this.i += 2;
      this.esperar('[');
      let prof = 1; let txt = '';
      while (prof > 0 && this.atual.t !== 'fim') {
        if (this.ehOp('[')) prof++;
        if (this.ehOp(']')) { prof--; if (prof === 0) break; }
        txt += this.avancar().v;
      }
      this.esperar(']');
      internos.push(txt);
    }
    const itens: Item[] = [];
    while (this.atual.t !== 'fim') itens.push(this.item());
    return { arq: this.fonte.arq, fonte: this.fonte, itens, atributosInternos: internos };
  }

  atributos(): Atributos {
    const a: Atributos = { derive: [], allow: [] };
    while (this.ehOp('#') && !this.ehOp('!', 1)) {
      this.avancar();
      this.esperar('[');
      const nome = this.nome().v;
      if (nome === 'derive' || nome === 'allow') {
        this.esperar('(');
        while (!this.ehOp(')')) {
          const p = this.nome();
          let n = p.v;
          while (this.ehOp('::')) { this.avancar(); n = this.nome().v; }
          if (nome === 'derive') a.derive.push({ nome: n, t: { arq: this.fonte.arq, lo: p.lo, hi: p.hi } });
          else a.allow.push(n);
          if (!this.ehOp(')')) this.esperar(',');
        }
        this.esperar(')');
      } else if (nome === 'test') {
        a.teste = true;
      } else {
        let prof = 0;
        while (!(prof === 0 && this.ehOp(']'))) {
          if (this.ehOp('(') || this.ehOp('[')) prof++;
          if (this.ehOp(')') || this.ehOp(']')) prof--;
          this.avancar();
        }
      }
      this.esperar(']');
    }
    return a;
  }

  item(): Item {
    const attrs = this.atributos();
    const ini = this.atual.lo;
    let pub = false;
    if (this.ehPalavra('pub')) {
      this.avancar(); pub = true;
      if (this.ehOp('(')) { while (!this.ehOp(')')) this.avancar(); this.avancar(); }
    }
    const p = this.atual;
    if (p.t === 'id') {
      switch (p.v) {
        case 'fn': return this.funcao(ini, pub, attrs, this.biblioteca);
        case 'struct': return this.estrutura(ini, pub, attrs);
        case 'enum': return this.enumeracao(ini, pub, attrs);
        case 'impl': return this.impl(ini);
        case 'trait': return this.traco(ini, pub, attrs);
        case 'use': return this.uso(ini, pub);
        case 'const': case 'static': return this.constante(ini, attrs);
        case 'mod': {
          this.avancar();
          const n = this.nome();
          if (this.ehOp(';')) { this.avancar(); return { k: 'mod', nome: n.v, tNome: this.trecho(n.lo, n.hi), t: this.trecho(ini), pub, attrs }; }
          this.esperar('{');
          const itens: Item[] = [];
          while (!this.ehOp('}')) itens.push(this.item());
          this.esperar('}');
          return { k: 'mod', nome: n.v, tNome: this.trecho(n.lo, n.hi), itens, t: this.trecho(ini), pub, attrs };
        }
        case 'type': throw new ForaDoSimuladorRust('[simulador] Apelidos de tipo (type X = ...) não fazem parte deste simulador.');
        case 'unsafe': throw new ForaDoSimuladorRust('[simulador] O código unsafe não faz parte deste simulador.');
        case 'macro_rules': throw new ForaDoSimuladorRust('[simulador] Escrever macros com macro_rules! não faz parte deste simulador.');
        case 'async': throw new ForaDoSimuladorRust('[simulador] As funções async não fazem parte deste simulador.');
      }
    }
    if (p.t === 'id' && this.ehOp('!', 1)) throw new ForaDoSimuladorRust(`[simulador] A macro ${p.v}! fora de uma função não faz parte deste simulador.`);
    return this.erro(`expected item, found ${this.descrever(p)}`, p, 'expected item', { filhos: [nota('for a full list of items that can appear in modules, see <https://doc.rust-lang.org/reference/items.html>')] });
  }

  genericos(): Genericos {
    const g: Genericos = { vidas: [], tipos: [] };
    if (!this.ehOp('<')) return g;
    const ini = this.avancar().lo;
    while (!this.ehOp('>')) {
      if (this.atual.t === 'vida') {
        const v = this.avancar();
        g.vidas.push({ nome: v.v, t: this.trecho(v.lo, v.hi) });
        if (this.ehOp(':')) { this.avancar(); while (this.atual.t === 'vida' || this.ehOp('+')) this.avancar(); }
      } else {
        const n = this.nome();
        const limites: Caminho[] = [];
        if (this.ehOp(':')) {
          this.avancar();
          limites.push(this.caminhoDeTipo());
          while (this.ehOp('+')) { this.avancar(); if (this.ver().t === 'vida') { this.avancar(); continue; } limites.push(this.caminhoDeTipo()); }
        }
        g.tipos.push({ nome: n.v, limites, t: this.trecho(n.lo, n.hi) });
      }
      if (!this.ehOp('>')) this.esperar(',');
    }
    this.fechaAngulo();
    g.t = this.trecho(ini);
    return g;
  }

  ondeClausula(g: Genericos) {
    if (!this.ehPalavra('where')) return;
    this.avancar();
    while (!this.ehOp('{') && !this.ehOp(';')) {
      const n = this.nome().v;
      this.esperar(':');
      const tp = g.tipos.find(x => x.nome === n);
      const ls: Caminho[] = [this.caminhoDeTipo()];
      while (this.ehOp('+')) { this.avancar(); ls.push(this.caminhoDeTipo()); }
      if (tp) tp.limites.push(...ls);
      if (this.ehOp(',')) this.avancar();
    }
  }

  funcao(ini: number, pub: boolean, attrs: Atributos, semCorpo = false): ItemFn {
    this.esperar('fn');
    const n = this.nome();
    const genericos = this.genericos();
    const abre = this.esperar('(');
    const params: ItemFn['params'] = [];
    let eu: ItemFn['eu'];
    // self, &self, &mut self, mut self, &'a self
    const iniSelf = this.atual.lo;
    if (this.ehPalavra('self') || (this.ehOp('&') && (this.ehPalavra('self', 1) || (this.ehPalavra('mut', 1) && this.ehPalavra('self', 2)) || (this.ver(1).t === 'vida'))) || (this.ehPalavra('mut') && this.ehPalavra('self', 1))) {
      let ref = false, mut = false, mutVal = false, vida: string | undefined;
      if (this.ehOp('&')) {
        this.avancar(); ref = true;
        if (this.atual.t === 'vida') vida = this.avancar().v;
        if (this.ehPalavra('mut')) { this.avancar(); mut = true; }
      } else if (this.ehPalavra('mut')) { this.avancar(); mutVal = true; }
      this.esperar('self');
      if (this.ehOp(':')) throw new ForaDoSimuladorRust('[simulador] O self com tipo escrito (self: Box<Self>) não faz parte deste simulador.');
      eu = { ref, mut, vida, t: this.trecho(iniSelf), mutVal };
      if (!this.ehOp(')')) this.esperar(',');
    }
    while (!this.ehOp(')')) {
      const pi = this.atual.lo;
      const pat = this.padrao(true);
      if (!this.ehOp(':')) {
        return this.erro(`expected one of \`:\`, \`@\`, or \`|\`, found ${this.descrever(this.atual)}`, this.atual, 'expected one of `:`, `@`, or `|`');
      }
      this.avancar();
      const tipo = this.tipo();
      params.push({ pat, tipo, t: this.trecho(pi) });
      if (!this.ehOp(')')) this.esperar(',');
    }
    this.esperar(')');
    const tParams: Trecho = { arq: this.fonte.arq, lo: abre.lo, hi: this.p[this.i - 1].hi };
    let ret: TipoAst | undefined;
    if (this.ehOp('->')) { this.avancar(); ret = this.tipo(); }
    const tAssinatura = this.trecho(ini);
    this.ondeClausula(genericos);
    let corpo: Bloco | undefined;
    if (this.ehOp(';') && semCorpo) this.avancar();
    else corpo = this.bloco();
    return { k: 'fn', nome: n.v, tNome: this.trecho(n.lo, n.hi), genericos, eu, params, ret, corpo, pub, attrs, t: this.trecho(ini), tAssinatura, tParams };
  }

  estrutura(ini: number, pub: boolean, attrs: Atributos): ItemStruct {
    this.esperar('struct');
    const n = this.nome();
    const genericos = this.genericos();
    const base: ItemStruct = { k: 'struct', nome: n.v, tNome: this.trecho(n.lo, n.hi), genericos, attrs, pub, t: { arq: this.fonte.arq, lo: ini, hi: ini } };
    if (this.ehOp(';')) { this.avancar(); base.t = this.trecho(ini); return base; }
    if (this.ehOp('(')) {
      this.avancar();
      base.tupla = [];
      while (!this.ehOp(')')) {
        if (this.ehPalavra('pub')) this.avancar();
        const ti = this.atual.lo;
        base.tupla.push({ tipo: this.tipo(), t: this.trecho(ti) });
        if (!this.ehOp(')')) this.esperar(',');
      }
      this.esperar(')');
      this.esperar(';');
      base.t = this.trecho(ini);
      return base;
    }
    this.ondeClausula(genericos);
    this.esperar('{');
    base.campos = [];
    while (!this.ehOp('}')) {
      this.atributos();
      let pc = false;
      if (this.ehPalavra('pub')) { this.avancar(); pc = true; }
      const c = this.nome();
      this.esperar(':');
      const tipo = this.tipo();
      base.campos.push({ nome: c.v, tipo, pub: pc, t: this.trecho(c.lo) });
      if (!this.ehOp('}')) this.esperar(',');
    }
    this.esperar('}');
    base.t = this.trecho(ini);
    return base;
  }

  enumeracao(ini: number, pub: boolean, attrs: Atributos): ItemEnum {
    this.esperar('enum');
    const n = this.nome();
    const genericos = this.genericos();
    this.esperar('{');
    const variantes: Variante[] = [];
    while (!this.ehOp('}')) {
      this.atributos();
      const v = this.nome();
      const vr: Variante = { nome: v.v, t: this.trecho(v.lo, v.hi) };
      if (this.ehOp('(')) {
        this.avancar();
        vr.tupla = [];
        while (!this.ehOp(')')) { const ti = this.atual.lo; vr.tupla.push({ tipo: this.tipo(), t: this.trecho(ti) }); if (!this.ehOp(')')) this.esperar(','); }
        this.esperar(')');
      } else if (this.ehOp('{')) {
        this.avancar();
        vr.campos = [];
        while (!this.ehOp('}')) { const c = this.nome(); this.esperar(':'); vr.campos.push({ nome: c.v, tipo: this.tipo(), t: this.trecho(c.lo) }); if (!this.ehOp('}')) this.esperar(','); }
        this.esperar('}');
      } else if (this.ehOp('=')) {
        throw new ForaDoSimuladorRust('[simulador] Variantes de enum com valor escrito (A = 1) não fazem parte deste simulador.');
      }
      vr.t = this.trecho(v.lo);
      variantes.push(vr);
      if (!this.ehOp('}')) this.esperar(',');
    }
    this.esperar('}');
    return { k: 'enum', nome: n.v, tNome: this.trecho(n.lo, n.hi), genericos, variantes, attrs, pub, t: this.trecho(ini) };
  }

  impl(ini: number): ItemImpl {
    this.esperar('impl');
    const genericos = this.ehOp('<') ? this.genericos() : { vidas: [], tipos: [] };
    const primeiro = this.tipo();
    let traco: Caminho | undefined;
    let alvo = primeiro;
    if (this.ehPalavra('for')) {
      this.avancar();
      if (primeiro.k !== 'caminho') this.erro('expected a trait, found type');
      traco = primeiro.c;
      alvo = this.tipo();
    }
    const tCabeca = this.trecho(ini);
    this.ondeClausula(genericos);
    this.esperar('{');
    const fns: ItemFn[] = [];
    const tipos: ItemImpl['tipos'] = [];
    while (!this.ehOp('}')) {
      const attrs = this.atributos();
      const fi = this.atual.lo;
      let pub = false;
      if (this.ehPalavra('pub')) { this.avancar(); pub = true; }
      if (this.ehPalavra('type')) {
        this.avancar(); const n = this.nome().v; this.esperar('='); tipos.push({ nome: n, tipo: this.tipo() }); this.esperar(';');
        continue;
      }
      if (this.ehPalavra('const')) throw new ForaDoSimuladorRust('[simulador] Constantes associadas não fazem parte deste simulador.');
      fns.push(this.funcao(fi, pub, attrs, true));
    }
    this.esperar('}');
    return { k: 'impl', genericos, traco, alvo, fns, tipos, t: this.trecho(ini), tCabeca };
  }

  traco(ini: number, pub: boolean, attrs: Atributos): ItemTraco {
    this.esperar('trait');
    const n = this.nome();
    if (this.ehOp('<')) throw new ForaDoSimuladorRust('[simulador] Traços genéricos não fazem parte deste simulador.');
    const supers: Caminho[] = [];
    if (this.ehOp(':')) {
      this.avancar(); supers.push(this.caminhoDeTipo());
      while (this.ehOp('+')) { this.avancar(); supers.push(this.caminhoDeTipo()); }
    }
    this.esperar('{');
    const fns: ItemFn[] = [];
    while (!this.ehOp('}')) {
      const at = this.atributos();
      const fi = this.atual.lo;
      if (this.ehPalavra('type') || this.ehPalavra('const')) throw new ForaDoSimuladorRust('[simulador] Tipos e constantes associados a um traço não fazem parte deste simulador.');
      fns.push(this.funcao(fi, false, at, true));
    }
    this.esperar('}');
    return { k: 'trait', nome: n.v, tNome: this.trecho(n.lo, n.hi), fns, supers, pub, attrs, t: this.trecho(ini) };
  }

  uso(ini: number, pub: boolean): ItemUse {
    this.esperar('use');
    const caminhos: ItemUse['caminhos'] = [];
    const arvore = (prefixo: string[]) => {
      const li = this.atual.lo;
      if (this.ehOp('{')) {
        this.avancar();
        while (!this.ehOp('}')) { arvore(prefixo); if (!this.ehOp('}')) this.esperar(','); }
        this.esperar('}');
        return;
      }
      if (this.ehOp('*')) { this.avancar(); caminhos.push({ c: prefixo, glob: true, t: this.trecho(li) }); return; }
      const c = [...prefixo, this.nome().v];
      if (this.ehOp('::')) { this.avancar(); arvore(c); return; }
      let alias: string | undefined;
      if (this.ehPalavra('as')) { this.avancar(); alias = this.nome().v; }
      caminhos.push({ c, alias, t: this.trecho(li) });
    };
    arvore([]);
    this.esperar(';');
    return { k: 'use', caminhos, t: this.trecho(ini), pub };
  }

  constante(ini: number, attrs: Atributos): ItemConst {
    const estatico = this.avancar().v === 'static';
    let mut = false;
    if (this.ehPalavra('mut')) { this.avancar(); mut = true; }
    const n = this.nome();
    this.esperar(':');
    const tipo = this.tipo();
    this.esperar('=');
    const e = this.expr();
    this.esperar(';');
    return { k: 'const', nome: n.v, tNome: this.trecho(n.lo, n.hi), tipo, e, estatico, mut, t: this.trecho(ini), attrs };
  }

  // ---------------- tipos ----------------

  caminhoDeTipo(): Caminho {
    const ini = this.atual.lo;
    const seg: Segmento[] = [];
    if (this.ehOp('::')) this.avancar();
    for (;;) {
      const n = this.nome();
      const s: Segmento = { nome: n.v, t: this.trecho(n.lo, n.hi) };
      if (this.ehOp('<') || (this.ehOp('::') && this.ehOp('<', 1))) {
        if (this.ehOp('::')) this.avancar();
        this.avancar();
        s.args = [];
        while (!this.ehOp('>') && !this.ehOp('>>') && !this.ehOp('>=') && !this.ehOp('>>=')) {
          if (this.atual.t === 'vida') { const v = this.avancar(); s.args.push({ vida: v.v, t: this.trecho(v.lo, v.hi) }); }
          else {
            if (this.atual.t === 'id' && this.ehOp('=', 1)) throw new ForaDoSimuladorRust('[simulador] Tipos associados escritos no caminho (Iterator<Item = T>) não fazem parte deste simulador.');
            s.args.push(this.tipo());
          }
          if (this.ehOp(',')) this.avancar();
        }
        this.fechaAngulo();
        s.t = this.trecho(n.lo);
      } else if (this.ehOp('(') && (n.v === 'Fn' || n.v === 'FnMut' || n.v === 'FnOnce')) {
        // Fn(i32) -> i32
        this.avancar();
        s.args = [];
        const params: TipoAst[] = [];
        while (!this.ehOp(')')) { params.push(this.tipo()); if (!this.ehOp(')')) this.esperar(','); }
        this.esperar(')');
        let ret: TipoAst = { k: 'tupla', itens: [], t: this.trecho(this.atual.lo, this.atual.lo) };
        if (this.ehOp('->')) { this.avancar(); ret = this.tipo(); }
        s.args.push({ k: 'tupla', itens: params, t: this.trecho(n.lo) }, ret);
        s.t = this.trecho(n.lo);
      }
      seg.push(s);
      if (this.ehOp('::') && this.ver(1).t === 'id') { this.avancar(); continue; }
      break;
    }
    return { seg, t: this.trecho(ini) };
  }

  tipo(): TipoAst {
    const ini = this.atual.lo;
    if (this.ehOp('&') || this.ehOp('&&')) {
      const duplo = this.ehOp('&&');
      this.avancar();
      let vida: string | undefined;
      if (this.atual.t === 'vida') vida = this.avancar().v;
      let mut = false;
      if (this.ehPalavra('mut')) { this.avancar(); mut = true; }
      const alvo = this.tipo();
      const r: TipoAst = { k: 'ref', mut, vida, alvo, t: this.trecho(ini) };
      return duplo ? { k: 'ref', mut: false, alvo: r, t: this.trecho(ini) } : r;
    }
    if (this.ehOp('(')) {
      this.avancar();
      const itens: TipoAst[] = [];
      let virgula = false;
      while (!this.ehOp(')')) { itens.push(this.tipo()); if (!this.ehOp(')')) { this.esperar(','); virgula = true; } }
      this.esperar(')');
      if (itens.length === 1 && !virgula) return itens[0];
      return { k: 'tupla', itens, t: this.trecho(ini) };
    }
    if (this.ehOp('[')) {
      this.avancar();
      const item = this.tipo();
      let tam: Expr | undefined;
      if (this.ehOp(';')) { this.avancar(); tam = this.expr(); }
      this.esperar(']');
      return { k: 'arranjo', item, tam, t: this.trecho(ini) };
    }
    if (this.ehOp('!')) { this.avancar(); return { k: 'nunca', t: this.trecho(ini) }; }
    if (this.ehPalavra('_')) { this.avancar(); return { k: 'inferir', t: this.trecho(ini) }; }
    if (this.ehPalavra('dyn')) { this.avancar(); const c = this.caminhoDeTipo(); return { k: 'dyn', c, t: this.trecho(ini) }; }
    if (this.ehPalavra('impl')) { this.avancar(); const c = this.caminhoDeTipo(); return { k: 'impl', c, t: this.trecho(ini) }; }
    if (this.ehPalavra('fn')) {
      this.avancar(); this.esperar('(');
      const params: TipoAst[] = [];
      while (!this.ehOp(')')) { params.push(this.tipo()); if (!this.ehOp(')')) this.esperar(','); }
      this.esperar(')');
      let ret: TipoAst | undefined;
      if (this.ehOp('->')) { this.avancar(); ret = this.tipo(); }
      return { k: 'fn', params, ret, t: this.trecho(ini) };
    }
    if (this.ehOp('*')) throw new ForaDoSimuladorRust('[simulador] Os ponteiros crus (*const, *mut) não fazem parte deste simulador.');
    if (this.atual.t !== 'id') this.erro(`expected type, found ${this.descrever(this.atual)}`, this.atual, 'expected type');
    const c = this.caminhoDeTipo();
    return { k: 'caminho', c, t: this.trecho(ini) };
  }

  // ---------------- padrões ----------------

  padrao(semOu = false): Padrao {
    const ini = this.atual.lo;
    if (this.ehOp('|')) this.avancar();
    const primeiro = this.padraoSimples();
    if (semOu || !this.ehOp('|')) return primeiro;
    const alts = [primeiro];
    while (this.ehOp('|')) { this.avancar(); alts.push(this.padraoSimples()); }
    return { k: 'ou', alts, t: this.trecho(ini), id: novoId() };
  }

  litDePadrao(): Expr {
    const ini = this.atual.lo;
    if (this.ehOp('-')) {
      this.avancar();
      const n = this.avancar();
      const e: Expr = { k: 'lit', tipo: n.t === 'float' ? 'float' : 'int', valor: n.valor as bigint, sufixo: n.sufixo, id: novoId(), t: this.trecho(n.lo, n.hi) };
      return { k: 'un', op: '-', e, id: novoId(), t: this.trecho(ini) };
    }
    const n = this.avancar();
    if (n.t === 'id') return { k: 'lit', tipo: 'bool', valor: n.v === 'true', id: novoId(), t: this.trecho(n.lo, n.hi) };
    return { k: 'lit', tipo: n.t as 'int', valor: n.valor as bigint, sufixo: n.sufixo, id: novoId(), t: this.trecho(n.lo, n.hi) };
  }

  padraoSimples(): Padrao {
    const ini = this.atual.lo;
    const P = (c: PadraoCorpo): Padrao => ({ ...c, t: this.trecho(ini), id: novoId() } as Padrao);
    const a = this.atual;
    if (a.t === 'id' && a.v === '_') { this.avancar(); return P({ k: 'curinga' }); }
    if (this.ehOp('&') || this.ehOp('&&')) {
      // `&&x` é um `&` dentro de outro: o léxico junta os dois num token só
      const duplo = this.avancar().v === '&&';
      let mut = false;
      if (this.ehPalavra('mut')) { this.avancar(); mut = true; }
      const dentro = this.padraoSimples();
      if (!duplo) return P({ k: 'ref', mut, pat: dentro });
      const interno: Padrao = { k: 'ref', mut, pat: dentro, t: this.trecho(ini + 1), id: novoId() };
      return P({ k: 'ref', mut: false, pat: interno });
    }
    if (this.ehOp('(')) {
      this.avancar();
      const itens: Padrao[] = [];
      let resto: number | undefined;
      let virgula = false;
      while (!this.ehOp(')')) {
        if (this.ehOp('..')) { this.avancar(); resto = itens.length; } else itens.push(this.padrao());
        if (!this.ehOp(')')) { this.esperar(','); virgula = true; }
      }
      this.esperar(')');
      if (itens.length === 1 && !virgula && resto === undefined) return itens[0];
      return P({ k: 'tupla', itens, resto });
    }
    if (this.ehOp('[')) {
      this.avancar();
      const itens: Padrao[] = [];
      let resto: number | undefined;
      while (!this.ehOp(']')) {
        if (this.ehOp('..')) { this.avancar(); resto = itens.length; } else itens.push(this.padrao());
        if (!this.ehOp(']')) this.esperar(',');
      }
      this.esperar(']');
      return P({ k: 'fatia', itens, resto });
    }
    if (a.t === 'int' || a.t === 'float' || a.t === 'str' || a.t === 'char' || this.ehOp('-') || (a.t === 'id' && (a.v === 'true' || a.v === 'false'))) {
      const e = this.litDePadrao();
      if (this.ehOp('..=') || this.ehOp('...') || this.ehOp('..')) {
        const inclusivo = !this.ehOp('..');
        this.avancar();
        const b = this.litDePadrao();
        return P({ k: 'intervalo', a: e, b, inclusivo });
      }
      return P({ k: 'lit', e });
    }
    if (a.t === 'id' && (a.v === 'ref' || a.v === 'mut' || (!PALAVRAS.has(a.v) && !/^[A-Z]/.test(a.v) && !this.ehOp('::', 1) && !this.ehOp('(', 1) && !this.ehOp('{', 1)) || a.v === 'self')) {
      let ref = false, mut = false, refMut = false;
      if (this.ehPalavra('ref')) { this.avancar(); ref = true; if (this.ehPalavra('mut')) { this.avancar(); refMut = true; } }
      if (this.ehPalavra('mut')) { this.avancar(); mut = true; }
      const n = this.nome();
      let sub: Padrao | undefined;
      if (this.ehOp('@')) { this.avancar(); sub = this.padraoSimples(); }
      return P({ k: 'nome', nome: n.v, mut, ref, refMut, sub });
    }
    // caminho: Some(x), Cor::Azul, Ponto { x, y }, None, MAX
    const c = this.caminhoDeExpr(false);
    if (this.ehOp('(')) {
      this.avancar();
      const itens: Padrao[] = [];
      let resto: number | undefined;
      while (!this.ehOp(')')) {
        if (this.ehOp('..')) { this.avancar(); resto = itens.length; } else itens.push(this.padrao());
        if (!this.ehOp(')')) this.esperar(',');
      }
      this.esperar(')');
      return P({ k: 'tuplaEst', c, itens, resto });
    }
    if (this.ehOp('{')) {
      this.avancar();
      const campos: { nome: string; pat: Padrao; abreviado: boolean }[] = [];
      let resto = false;
      while (!this.ehOp('}')) {
        if (this.ehOp('..')) { this.avancar(); resto = true; break; }
        const ci = this.atual.lo;
        let ref = false, mut = false;
        if (this.ehPalavra('ref')) { this.avancar(); ref = true; }
        if (this.ehPalavra('mut')) { this.avancar(); mut = true; }
        const n = this.nome();
        if (this.ehOp(':')) { this.avancar(); campos.push({ nome: n.v, pat: this.padrao(), abreviado: false }); }
        else campos.push({ nome: n.v, pat: { k: 'nome', nome: n.v, mut, ref, t: this.trecho(ci), id: novoId() }, abreviado: true });
        if (!this.ehOp('}')) this.esperar(',');
      }
      this.esperar('}');
      return P({ k: 'est', c, campos, resto });
    }
    if (this.ehOp('..=')) {
      this.avancar();
      const b = this.litDePadrao();
      return P({ k: 'intervalo', a: { k: 'caminho', c, id: novoId(), t: c.t }, b, inclusivo: true });
    }
    return P({ k: 'caminho', c });
  }

  // ---------------- blocos e instruções ----------------

  bloco(): Bloco {
    const abre = this.atual;
    if (!this.ehOp('{')) this.erro(`expected \`{\`, found ${this.descrever(this.atual)}`, this.atual, 'expected `{`');
    this.avancar();
    const stmts: Stmt[] = [];
    let fim: Expr | undefined;
    while (!this.ehOp('}')) {
      if (this.atual.t === 'fim') {
        throw new ErroDeSintaxeRust(diagnostico('error', 'this file contains an unclosed delimiter', [
          { trecho: { arq: this.fonte.arq, lo: abre.lo, hi: abre.hi }, texto: 'unclosed delimiter' },
          { trecho: { arq: this.fonte.arq, lo: this.atual.lo, hi: this.atual.lo }, texto: '', primario: true },
        ]));
      }
      const si = this.atual.lo;
      if (this.ehOp(';')) { this.avancar(); continue; }
      if (this.ehPalavra('let')) { stmts.push(this.instrucaoLet()); continue; }
      if (this.ehItem()) { const item = this.item(); stmts.push({ k: 'item', item, t: this.trecho(si) }); continue; }
      const e = this.expr(false, true);
      if (this.ehOp(';')) { this.avancar(); stmts.push({ k: 'expr', e, ponto: true, t: this.trecho(si) }); continue; }
      if (this.ehOp('}')) { fim = e; break; }
      if (ehDeBloco(e)) { stmts.push({ k: 'expr', e, ponto: false, t: this.trecho(si) }); continue; }
      this.esperar(';');
    }
    this.esperar('}');
    return { stmts, fim, t: this.trecho(abre.lo), id: novoId() };
  }

  ehItem(): boolean {
    const a = this.atual;
    if (this.ehOp('#')) return true;
    if (a.t !== 'id') return false;
    if (['fn', 'struct', 'enum', 'impl', 'trait', 'use', 'mod', 'static'].includes(a.v)) return true;
    if (a.v === 'const' && this.ver(1).t === 'id') return true;
    if (a.v === 'pub') return true;
    return false;
  }

  instrucaoLet(): Stmt {
    const ini = this.avancar().lo;
    const pat = this.padrao();
    let tipo: TipoAst | undefined;
    if (this.ehOp(':')) { this.avancar(); tipo = this.tipo(); }
    let init: Expr | undefined;
    let senao: Bloco | undefined;
    if (this.ehOp('=')) {
      this.avancar(); init = this.expr();
      if (this.ehPalavra('else')) { this.avancar(); senao = this.bloco(); }
    }
    if (!this.ehOp(';')) {
      const ant = this.p[this.i - 1];
      if (init && this.atual.t !== 'fim' && !this.ehOp('}')) {
        throw new ErroDeSintaxeRust(diagnostico('error', `expected \`;\`, found ${this.descrever(this.atual)}`, [
          { trecho: { arq: this.fonte.arq, lo: ant.hi, hi: ant.hi + 1 }, texto: 'help: add `;` here', primario: true },
          { trecho: { arq: this.fonte.arq, lo: this.atual.lo, hi: this.atual.hi }, texto: 'unexpected token' },
        ]));
      }
      this.esperar(';');
    }
    this.avancar();
    return { k: 'let', pat, tipo, init, senao, t: this.trecho(ini) };
  }

  // ---------------- expressões ----------------

  E(lo: number, c: ExprCorpo): Expr { return { ...c, id: novoId(), t: this.trecho(lo) } as Expr; }

  expr(semEstrutura = false, instrucao = false): Expr {
    return this.atribuicao(semEstrutura, instrucao);
  }

  atribuicao(se: boolean, instr: boolean): Expr {
    const ini = this.atual.lo;
    const a = this.intervalo(se, instr);
    if (instr && ehDeBloco(a) && !this.ehOp('.') && !this.ehOp('?')) return a;
    const op = this.atual;
    if (op.t === 'op' && ['=', '+=', '-=', '*=', '/=', '%=', '^=', '&=', '|=', '<<=', '>>='].includes(op.v)) {
      this.avancar();
      const b = this.atribuicao(se, false);
      return this.E(ini, { k: 'atrib', op: op.v, alvo: a, valor: b, tOp: this.trecho(op.lo, op.hi) });
    }
    return a;
  }

  intervalo(se: boolean, instr: boolean): Expr {
    const ini = this.atual.lo;
    if (this.ehOp('..') || this.ehOp('..=')) {
      const inclusivo = this.avancar().v === '..=';
      const fim = this.podeComecarExpr() ? this.binario(0, se, false) : undefined;
      return this.E(ini, { k: 'intervalo', b: fim, inclusivo });
    }
    const a = this.binario(0, se, instr);
    if (instr && ehDeBloco(a)) return a;
    if (this.ehOp('..') || this.ehOp('..=')) {
      const inclusivo = this.avancar().v === '..=';
      const b = this.podeComecarExpr() && !(se && this.ehOp('{')) ? this.binario(0, se, false) : undefined;
      return this.E(ini, { k: 'intervalo', a, b, inclusivo });
    }
    return a;
  }

  podeComecarExpr(): boolean {
    const a = this.atual;
    if (a.t === 'fim') return false;
    if (a.t === 'op') return ['(', '[', '-', '!', '*', '&', '&&', '|', '||'].includes(a.v);
    return true;
  }

  binario(minPrec: number, se: boolean, instr: boolean): Expr {
    const ini = this.atual.lo;
    let a = this.unario(se, instr);
    if (instr && ehDeBloco(a) && !this.ehOp('.') && !this.ehOp('?')) return a;
    for (;;) {
      const op = this.atual;
      if (op.t === 'id' && op.v === 'as') {
        if (PREC.as < minPrec) break;
        this.avancar();
        const tipo = this.tipo();
        a = this.E(ini, { k: 'cast', e: a, tipo });
        continue;
      }
      const p = op.t === 'op' ? PREC[op.v] : undefined;
      if (p === undefined || p < minPrec) break;
      this.avancar();
      const b = this.binario(p + 1, se, false);
      a = this.E(ini, { k: 'bin', op: op.v, a, b, tOp: this.trecho(op.lo, op.hi) });
    }
    return a;
  }

  unario(se: boolean, instr: boolean): Expr {
    const ini = this.atual.lo;
    if (this.ehOp('-') || this.ehOp('!') || this.ehOp('*')) {
      const op = this.avancar().v as '-' | '!' | '*';
      const e = this.unario(se, false);
      return this.E(ini, { k: 'un', op, e });
    }
    if (this.ehOp('&') || this.ehOp('&&')) {
      const duplo = this.avancar().v === '&&';
      let mut = false;
      if (this.ehPalavra('mut')) { this.avancar(); mut = true; }
      const e = this.unario(se, false);
      const r = this.E(ini, { k: 'ref', mut, e });
      return duplo ? this.E(ini, { k: 'ref', mut: false, e: r }) : r;
    }
    return this.posfixo(se, instr);
  }

  argumentos(fecho = ')'): Expr[] {
    const args: Expr[] = [];
    while (!this.ehOp(fecho)) {
      if (this.atual.t === 'fim') this.erro('this file contains an unclosed delimiter');
      args.push(this.expr());
      if (!this.ehOp(fecho)) {
        if (!this.ehOp(',')) this.erro(`expected one of \`,\`, \`.\`, \`?\`, \`${fecho}\`, or an operator, found ${this.descrever(this.atual)}`, this.atual, `expected one of \`,\`, \`.\`, \`?\`, \`${fecho}\`, or an operator`);
        this.avancar();
      }
    }
    this.esperar(fecho);
    return args;
  }

  posfixo(se: boolean, instr: boolean): Expr {
    const ini = this.atual.lo;
    let e = this.primario(se);
    if (instr && ehDeBloco(e) && !this.ehOp('.') && !this.ehOp('?')) return e;
    for (;;) {
      if (this.ehOp('?')) { this.avancar(); e = this.E(ini, { k: 'tentar', e }); continue; }
      if (this.ehOp('(') ) {
        this.avancar();
        const args = this.argumentos();
        e = this.E(ini, { k: 'chamada', f: e, args });
        continue;
      }
      if (this.ehOp('[')) {
        this.avancar();
        const i = this.expr();
        this.esperar(']');
        e = this.E(ini, { k: 'indice', e, i });
        continue;
      }
      if (this.ehOp('.')) {
        this.avancar();
        const n = this.atual;
        if (n.t === 'int') {
          this.avancar();
          e = this.E(ini, { k: 'campo', e, nome: n.v, tNome: this.trecho(n.lo, n.hi) });
          continue;
        }
        if (n.t === 'float') {
          // t.0.1: o léxico leu "0.1" como número
          this.avancar();
          const [x, y] = n.v.split('.');
          const e1 = this.E(ini, { k: 'campo', e, nome: x, tNome: this.trecho(n.lo, n.lo + x.length) });
          e = this.E(ini, { k: 'campo', e: e1, nome: y, tNome: this.trecho(n.lo + x.length + 1, n.hi) });
          continue;
        }
        if (n.t === 'id' && n.v === 'await') throw new ForaDoSimuladorRust('[simulador] O .await não faz parte deste simulador.');
        const nome = this.nome();
        let turbo: TipoAst[] | undefined;
        if (this.ehOp('::')) {
          this.avancar(); this.esperar('<');
          turbo = [];
          while (!this.ehOp('>') && !this.ehOp('>>')) { turbo.push(this.tipo()); if (this.ehOp(',')) this.avancar(); }
          this.fechaAngulo();
        }
        if (this.ehOp('(')) {
          this.avancar();
          const args = this.argumentos();
          e = this.E(ini, { k: 'metodo', rec: e, nome: nome.v, tNome: this.trecho(nome.lo, nome.hi), turbo, args });
        } else {
          e = this.E(ini, { k: 'campo', e, nome: nome.v, tNome: this.trecho(nome.lo, nome.hi) });
        }
        continue;
      }
      break;
    }
    return e;
  }

  caminhoDeExpr(expressao = true): Caminho {
    const ini = this.atual.lo;
    const seg: Segmento[] = [];
    if (this.ehOp('::')) this.avancar();
    for (;;) {
      if (this.ehOp('<') && seg.length === 0) {
        throw new ForaDoSimuladorRust('[simulador] O caminho qualificado (<T as Traco>::f) não faz parte deste simulador.');
      }
      const n = this.nome();
      const s: Segmento = { nome: n.v, t: this.trecho(n.lo, n.hi) };
      seg.push(s);
      if (this.ehOp('::')) {
        if (this.ehOp('<', 1)) {
          this.avancar(); this.avancar();
          s.args = [];
          while (!this.ehOp('>') && !this.ehOp('>>')) { s.args.push(this.tipo()); if (this.ehOp(',')) this.avancar(); }
          this.fechaAngulo();
          s.t = this.trecho(n.lo);
          if (this.ehOp('::') && this.ver(1).t === 'id') { this.avancar(); continue; }
          break;
        }
        if (this.ver(1).t === 'id') { this.avancar(); continue; }
      }
      if (!expressao && this.ehOp('<')) {
        this.avancar();
        s.args = [];
        while (!this.ehOp('>') && !this.ehOp('>>')) { s.args.push(this.tipo()); if (this.ehOp(',')) this.avancar(); }
        this.fechaAngulo();
      }
      break;
    }
    return { seg, t: this.trecho(ini) };
  }

  rotulo(): string | undefined {
    if (this.atual.t === 'vida' && this.ehOp(':', 1)) { const v = this.avancar().v; this.avancar(); return v; }
    return undefined;
  }

  condicao(): Condicao {
    if (this.ehPalavra('let')) {
      const ini = this.avancar().lo;
      const pat = this.padrao();
      this.esperar('=');
      const e = this.binario(PREC['&&'] + 1, true, false);
      if (this.ehOp('&&')) throw new ForaDoSimuladorRust('[simulador] As cadeias de let no if (if let ... && ...) não fazem parte deste simulador.');
      return { k: 'let', pat, e, t: this.trecho(ini), id: novoId() };
    }
    return this.expr(true);
  }

  primario(se: boolean): Expr {
    const ini = this.atual.lo;
    const a = this.atual;
    if (a.t === 'int') { this.avancar(); return this.E(ini, { k: 'lit', tipo: 'int', valor: a.valor as bigint, sufixo: a.sufixo }); }
    if (a.t === 'float') { this.avancar(); return this.E(ini, { k: 'lit', tipo: 'float', valor: a.valor as number, sufixo: a.sufixo }); }
    if (a.t === 'str') { this.avancar(); return this.E(ini, { k: 'lit', tipo: 'str', valor: a.valor as string }); }
    if (a.t === 'char') { this.avancar(); return this.E(ini, { k: 'lit', tipo: 'char', valor: a.valor as string }); }
    if (a.t === 'vida') {
      const rot = this.rotulo();
      if (this.ehPalavra('loop')) { this.avancar(); const corpo = this.bloco(); return this.E(ini, { k: 'laco', corpo, rotulo: rot }); }
      if (this.ehPalavra('while')) { this.avancar(); const cond = this.condicao(); const corpo = this.bloco(); return this.E(ini, { k: 'enquanto', cond, corpo, rotulo: rot }); }
      if (this.ehPalavra('for')) return this.para(ini, rot);
      if (this.ehOp('{')) { const b = this.bloco(); return this.E(ini, { k: 'bloco', b, rotulo: rot }); }
      this.erro('expected `while`, `for`, `loop` or `{` after a label');
    }
    if (this.ehOp('(')) {
      this.avancar();
      const itens: Expr[] = [];
      let virgula = false;
      while (!this.ehOp(')')) {
        itens.push(this.expr());
        if (!this.ehOp(')')) {
          if (!this.ehOp(',')) this.erro(`expected one of \`)\`, \`,\`, \`.\`, \`?\`, or an operator, found ${this.descrever(this.atual)}`, this.atual, 'expected one of `)`, `,`, `.`, `?`, or an operator');
          this.avancar(); virgula = true;
        }
      }
      this.esperar(')');
      if (itens.length === 1 && !virgula) return this.E(ini, { k: 'paren', e: itens[0] });
      return this.E(ini, { k: 'tupla', itens });
    }
    if (this.ehOp('[')) {
      this.avancar();
      if (this.ehOp(']')) { this.avancar(); return this.E(ini, { k: 'arranjo', itens: [] }); }
      const primeiro = this.expr();
      if (this.ehOp(';')) { this.avancar(); const n = this.expr(); this.esperar(']'); return this.E(ini, { k: 'repeticao', item: primeiro, n }); }
      const itens = [primeiro];
      while (this.ehOp(',')) { this.avancar(); if (this.ehOp(']')) break; itens.push(this.expr()); }
      this.esperar(']');
      return this.E(ini, { k: 'arranjo', itens });
    }
    if (this.ehOp('{')) { const b = this.bloco(); return this.E(ini, { k: 'bloco', b }); }
    if (this.ehOp('|') || this.ehOp('||') || this.ehPalavra('move')) return this.fecho(ini);
    if (a.t === 'id') {
      switch (a.v) {
        case 'true': case 'false': this.avancar(); return this.E(ini, { k: 'lit', tipo: 'bool', valor: a.v === 'true' });
        case 'if': return this.se(ini);
        case 'match': {
          this.avancar();
          const e = this.expr(true);
          this.esperar('{');
          const bracos: Braco[] = [];
          while (!this.ehOp('}')) {
            const bi = this.atual.lo;
            const pat = this.padrao();
            let guarda: Expr | undefined;
            if (this.ehPalavra('if')) { this.avancar(); guarda = this.expr(); }
            this.esperar('=>');
            const corpo = this.expr(false, true);
            const blocoCru = ehDeBloco(corpo) && corpo.k === 'bloco';
            if (this.ehOp(',')) this.avancar();
            else if (!this.ehOp('}') && !blocoCru && !ehDeBloco(corpo)) {
              this.erro(`expected one of \`,\`, \`.\`, \`?\`, \`}\`, or an operator, found ${this.descrever(this.atual)}`, this.atual, 'expected one of `,`, `.`, `?`, `}`, or an operator');
            }
            bracos.push({ pat, guarda, corpo, t: this.trecho(bi) });
          }
          this.esperar('}');
          return this.E(ini, { k: 'casar', e, bracos });
        }
        case 'loop': { this.avancar(); const corpo = this.bloco(); return this.E(ini, { k: 'laco', corpo }); }
        case 'while': { this.avancar(); const cond = this.condicao(); const corpo = this.bloco(); return this.E(ini, { k: 'enquanto', cond, corpo }); }
        case 'for': return this.para(ini);
        case 'unsafe': throw new ForaDoSimuladorRust('[simulador] O código unsafe não faz parte deste simulador.');
        case 'break': {
          this.avancar();
          let rotulo: string | undefined;
          if (this.atual.t === 'vida') rotulo = this.avancar().v;
          const valor = this.podeComecarExpr() && !this.ehOp('}') && !this.ehOp(';') && !this.ehOp(',') && !this.ehOp(')') ? this.expr(se) : undefined;
          return this.E(ini, { k: 'quebra', rotulo, valor });
        }
        case 'continue': {
          this.avancar();
          let rotulo: string | undefined;
          if (this.atual.t === 'vida') rotulo = this.avancar().v;
          return this.E(ini, { k: 'continua', rotulo });
        }
        case 'return': {
          this.avancar();
          const valor = this.podeComecarExpr() && !this.ehOp('}') && !this.ehOp(';') && !this.ehOp(',') ? this.expr() : undefined;
          return this.E(ini, { k: 'retorna', valor });
        }
      }
      // macro!
      if (this.ehOp('!', 1) && !PALAVRAS.has(a.v)) return this.macro(ini);
      const c = this.caminhoDeExpr();
      const ultimo = c.seg[c.seg.length - 1].nome;
      if (!se && this.ehOp('{') && /^[A-Z]/.test(ultimo) && this.pareceEstrutura()) {
        this.avancar();
        const campos: { nome: string; e: Expr; tNome: Trecho; abreviado: boolean }[] = [];
        let base: Expr | undefined;
        while (!this.ehOp('}')) {
          if (this.ehOp('..')) { this.avancar(); base = this.expr(); break; }
          const n = this.atual.t === 'int' ? this.avancar() : this.nome();
          const tNome = this.trecho(n.lo, n.hi);
          if (this.ehOp(':')) { this.avancar(); campos.push({ nome: n.v, e: this.expr(), tNome, abreviado: false }); }
          else campos.push({ nome: n.v, e: { k: 'caminho', c: { seg: [{ nome: n.v, t: tNome }], t: tNome }, id: novoId(), t: tNome }, tNome, abreviado: true });
          if (!this.ehOp('}')) {
            if (!this.ehOp(',')) this.erro(`expected one of \`,\`, \`.\`, \`?\`, \`}\`, or an operator, found ${this.descrever(this.atual)}`, this.atual, 'expected one of `,`, `.`, `?`, `}`, or an operator');
            this.avancar();
          }
        }
        this.esperar('}');
        return this.E(ini, { k: 'estrutura', c, campos, base });
      }
      return this.E(ini, { k: 'caminho', c });
    }
    if (a.t === 'op' && a.v === '}') return this.erro(`expected expression, found \`}\``, a, 'expected expression');
    return this.erro(`expected expression, found ${this.descrever(a)}`, a, 'expected expression');
  }

  /** `Nome {` é literal de estrutura quando o que vem é `}`, `campo:` ou `campo,` / `campo }`. */
  pareceEstrutura(): boolean {
    const a = this.ver(1), b = this.ver(2);
    if (a.t === 'op' && a.v === '}') return true;
    if (a.t === 'op' && a.v === '..') return true;
    if ((a.t === 'id' || a.t === 'int') && b.t === 'op' && (b.v === ':' || b.v === ',' || b.v === '}')) return true;
    return false;
  }

  para(ini: number, rotulo?: string): Expr {
    this.esperar('for');
    const pat = this.padrao();
    this.esperar('in');
    const iter = this.expr(true);
    const corpo = this.bloco();
    return this.E(ini, { k: 'para', pat, iter, corpo, rotulo });
  }

  se(ini: number): Expr {
    this.esperar('if');
    const cond = this.condicao();
    if (!this.ehOp('{')) {
      this.erro(`expected \`{\`, found ${this.descrever(this.atual)}`, this.atual, 'expected `{`');
    }
    const entao = this.bloco();
    let senao: Expr | undefined;
    if (this.ehPalavra('else')) {
      const ei = this.avancar().lo;
      if (this.ehPalavra('if')) senao = this.se(this.atual.lo);
      else { const b = this.bloco(); senao = this.E(ei, { k: 'bloco', b }); }
    }
    return this.E(ini, { k: 'se', cond, entao, senao });
  }

  fecho(ini: number): Expr {
    let mover = false;
    if (this.ehPalavra('move')) { this.avancar(); mover = true; }
    const params: { pat: Padrao; tipo?: TipoAst }[] = [];
    if (this.ehOp('||')) this.avancar();
    else {
      this.esperar('|');
      while (!this.ehOp('|')) {
        const pat = this.padrao(true);
        let tipo: TipoAst | undefined;
        if (this.ehOp(':')) { this.avancar(); tipo = this.tipo(); }
        params.push({ pat, tipo });
        if (!this.ehOp('|')) this.esperar(',');
      }
      this.esperar('|');
    }
    const tCabeca = this.trecho(ini);
    let ret: TipoAst | undefined;
    if (this.ehOp('->')) { this.avancar(); ret = this.tipo(); }
    const corpo = ret ? this.E(this.atual.lo, { k: 'bloco', b: this.bloco() }) : this.expr();
    return this.E(ini, { k: 'fecho', params, ret, corpo, mover, tCabeca });
  }

  macro(ini: number): Expr {
    const n = this.avancar();
    const tNome = this.trecho(n.lo, this.atual.hi);
    this.avancar(); // !
    const abre = this.atual;
    const fecho = abre.v === '(' ? ')' : abre.v === '[' ? ']' : abre.v === '{' ? '}' : '';
    if (!fecho) this.erro(`expected one of \`(\`, \`[\`, or \`{\`, found ${this.descrever(abre)}`);
    this.avancar();
    const nome = n.v;
    if (nome === 'vec') {
      if (this.ehOp(fecho)) { this.avancar(); return this.E(ini, { k: 'macro', nome, args: [], tNome }); }
      const primeiro = this.expr();
      if (this.ehOp(';')) {
        this.avancar();
        const qtd = this.expr();
        this.esperar(fecho);
        return this.E(ini, { k: 'macro', nome, args: [primeiro], repete: qtd, tNome });
      }
      const args = [primeiro];
      while (this.ehOp(',')) { this.avancar(); if (this.ehOp(fecho)) break; args.push(this.expr()); }
      this.esperar(fecho);
      return this.E(ini, { k: 'macro', nome, args, tNome });
    }
    if (MACROS_DE_FORMATO.has(nome)) {
      const args: Expr[] = [];
      let fmt: PartesDoFormato | undefined;
      if (nome === 'write' || nome === 'writeln') {
        args.push(this.expr());
        if (this.ehOp(',')) this.avancar();
      }
      if (this.atual.t === 'str') {
        const s = this.avancar();
        fmt = lerFormato(this.fonte, s);
      } else if (!this.ehOp(fecho) && (nome === 'panic' || nome === 'unreachable' || nome === 'todo' || nome === 'unimplemented')) {
        this.erro('format argument must be a string literal', this.atual, '');
      } else if (!this.ehOp(fecho)) {
        this.erro('format argument must be a string literal', this.atual, '');
      }
      while (this.ehOp(',')) {
        this.avancar();
        if (this.ehOp(fecho)) break;
        if (this.atual.t === 'id' && this.ehOp('=', 1)) throw new ForaDoSimuladorRust('[simulador] Os argumentos com nome no formato (nome = valor) não fazem parte deste simulador; escreva {nome} com a variável no escopo.');
        args.push(this.expr());
      }
      this.esperar(fecho);
      return this.E(ini, { k: 'macro', nome, args, fmt, tNome });
    }
    if (['assert', 'assert_eq', 'assert_ne', 'dbg', 'matches'].includes(nome)) {
      if (nome === 'matches') throw new ForaDoSimuladorRust('[simulador] A macro matches! não faz parte deste simulador.');
      const args: Expr[] = [];
      while (!this.ehOp(fecho)) {
        if (this.atual.t === 'str' && args.length >= (nome === 'assert' ? 1 : 2)) {
          const s = this.avancar();
          const fmt = lerFormato(this.fonte, s);
          const extras: Expr[] = [];
          while (this.ehOp(',')) { this.avancar(); if (this.ehOp(fecho)) break; extras.push(this.expr()); }
          this.esperar(fecho);
          return this.E(ini, { k: 'macro', nome, args: [...args, ...extras], fmt, tNome });
        }
        args.push(this.expr());
        if (!this.ehOp(fecho)) this.esperar(',');
      }
      this.esperar(fecho);
      return this.E(ini, { k: 'macro', nome, args, tNome });
    }
    throw new ForaDoSimuladorRust(`[simulador] A macro ${nome}! não faz parte deste simulador.`);
  }
}

const PREC: Record<string, number> = {
  '||': 1, '&&': 2,
  '==': 3, '!=': 3, '<': 3, '>': 3, '<=': 3, '>=': 3,
  '|': 4, '^': 5, '&': 6, '<<': 7, '>>': 7, '+': 8, '-': 8, '*': 9, '/': 9, '%': 9, as: 10,
};

export function ehDeBloco(e: Expr): boolean {
  return e.k === 'se' || e.k === 'casar' || e.k === 'laco' || e.k === 'enquanto' || e.k === 'para' || e.k === 'bloco';
}

/** Lê o texto de um `println!`: os buracos `{}`, `{:?}`, `{nome}`, `{0}`, `{:.2}`, `{:>5}`, e o `{{`. */
export function lerFormato(fonte: Fonte, s: Pedaco): PartesDoFormato {
  const texto = s.valor as string;
  const partes: PartesDoFormato['partes'] = [];
  // posições das letras do valor dentro do código (para os nomes capturados)
  const cru = fonte.letras.slice(s.lo, s.hi);
  const mapa: number[] = [];
  {
    let j = 1;
    while (j < cru.length - 1) {
      if (cru[j] === '\\') {
        const c = cru[j + 1];
        if (c === 'u') { const fim = cru.indexOf('}', j); mapa.push(s.lo + j); j = fim + 1; continue; }
        if (c === 'x') { mapa.push(s.lo + j); j += 4; continue; }
        if (c === '\n') { j += 2; while (j < cru.length - 1 && /\s/.test(cru[j])) j++; continue; }
        mapa.push(s.lo + j); j += 2; continue;
      }
      mapa.push(s.lo + j); j++;
    }
    mapa.push(s.lo + cru.length - 1);
  }
  const letras = Array.from(texto);
  let lit = '';
  let posicional = 0;
  const t = (a: number, b: number): Trecho => ({ arq: fonte.arq, lo: mapa[a] ?? s.lo, hi: mapa[b] ?? s.hi });
  for (let i = 0; i < letras.length; i++) {
    const c = letras[i];
    if (c === '{' && letras[i + 1] === '{') { lit += '{'; i++; continue; }
    if (c === '}' && letras[i + 1] === '}') { lit += '}'; i++; continue; }
    if (c === '}') {
      throw new ErroDeSintaxeRust(diagnostico('error', 'invalid format string: unmatched `}` found', [{ trecho: t(i, i + 1), texto: 'unmatched `}` in format string', primario: true }],
        { filhos: [nota('if you intended to print `}`, you can escape it using `}}`')] }));
    }
    if (c !== '{') { lit += c; continue; }
    if (lit) { partes.push({ lit }); lit = ''; }
    const ini = i;
    let j = i + 1;
    let dentro = '';
    while (j < letras.length && letras[j] !== '}') dentro += letras[j++];
    if (j >= letras.length) {
      throw new ErroDeSintaxeRust(diagnostico('error', 'invalid format string: expected `}` but string was terminated', [{ trecho: t(letras.length, letras.length + 1), texto: 'expected `}` in format string', primario: true }],
        { filhos: [nota('if you intended to print `{`, you can escape it using `{{`')] }));
    }
    const [arg, spec = ''] = dentro.includes(':') ? [dentro.slice(0, dentro.indexOf(':')), dentro.slice(dentro.indexOf(':') + 1)] : [dentro, ''];
    const b: Buraco = { debug: false, alternado: false, t: t(ini, j + 1) };
    if (arg === '') b.arg = posicional++;
    else if (/^\d+$/.test(arg)) b.arg = Number(arg);
    else {
      b.nome = arg.trim();
      const off = dentro.indexOf(b.nome);
      b.tNome = t(ini + 1 + off, ini + 1 + off + Array.from(b.nome).length);
    }
    // [[preenche]alinha][+][#][0][largura][.precisão][tipo], a gramática do std::fmt
    const ls = Array.from(spec);
    let sp = spec;
    if (ls.length >= 2 && /[<>^]/.test(ls[1])) { b.preenche = ls[0]; b.alinha = ls[1] as '<'; sp = ls.slice(2).join(''); }
    else if (ls.length >= 1 && /[<>^]/.test(ls[0])) { b.alinha = ls[0] as '<'; sp = ls.slice(1).join(''); }
    if (sp.startsWith('+')) { b.sinal = true; sp = sp.slice(1); }
    if (sp.startsWith('#')) { b.alternado = true; sp = sp.slice(1); }
    if (sp.startsWith('0') && /^0\d/.test(sp)) { b.zeros = true; sp = sp.slice(1); }
    const lg = sp.match(/^(\d+)(\$)?/);
    if (lg) {
      b.largura = lg[2] ? { arg: Number(lg[1]) } : Number(lg[1]);
      sp = sp.slice(lg[0].length);
    } else {
      const ln = sp.match(/^([A-Za-z_]\w*)\$/);
      if (ln) { b.largura = { nome: ln[1] }; sp = sp.slice(ln[0].length); }
    }
    const pr = sp.match(/^\.(\d+)/);
    if (pr) { b.precisao = Number(pr[1]); sp = sp.slice(pr[0].length); }
    if (sp === '?') b.debug = true;
    else if (sp === 'x' || sp === 'X') b.hex = sp;
    else if (sp !== '') throw new ForaDoSimuladorRust(`[simulador] O formato {:${spec}} não faz parte deste simulador.`);
    partes.push(b);
    i = j;
  }
  if (lit) partes.push({ lit });
  return { texto, partes, t: { arq: fonte.arq, lo: s.lo, hi: s.hi } };
}

export function lerArquivoRust(arq: string, texto: string, biblioteca = false): ArquivoRust {
  const f = new Fonte(arq, texto);
  return new Leitor(f, biblioteca).arquivo();
}

export { Fonte, ErroDeSintaxeRust, ForaDoSimuladorRust };
