import { ErroDeCompilacao, ForaDoSimulador, type Pedaco } from './cLexico';
import {
  type TipoC, type DefStruct, type NomeInteiro, VOID, INT, DOUBLE, FLOAT, LONG, ULONG, UINT, ptr, fecharStruct, tamanho as tamanhoDe,
} from './cTipos';

/**
 * A árvore de um programa em C, lida dos pedaços que o pré-processador
 * entregou. As mensagens de sintaxe são as do gcc 13: "expected ‘;’ before
 * ‘return’", com a sugestão do ponto e vírgula embaixo quando ele falta no
 * fim da linha.
 *
 * Depois do primeiro erro de sintaxe numa função, o resto dela é pulado. O
 * gcc também se recupera assim na maioria dos casos, e é melhor calar do que
 * inventar um segundo erro que ele não daria.
 */

export type Expr = { ini: Pedaco; fim: Pedaco; tipo?: TipoC } & (
  | { k: 'num'; v: number; t: TipoC }
  | { k: 'real'; v: number; t: TipoC }
  | { k: 'str'; bytes: number[] }
  | { k: 'id'; nome: string }
  | { k: 'bin'; op: string; a: Expr; b: Expr; opP: Pedaco }
  | { k: 'atrib'; op: string; a: Expr; b: Expr; opP: Pedaco }
  | { k: 'un'; op: string; a: Expr; opP: Pedaco }
  | { k: 'pos'; op: string; a: Expr; opP: Pedaco }
  | { k: 'cond'; c: Expr; a: Expr; b: Expr; opP: Pedaco }
  | { k: 'call'; f: Expr; args: Expr[]; abre: Pedaco }
  | { k: 'idx'; a: Expr; i: Expr; abre?: Pedaco }
  | { k: 'membro'; a: Expr; nome: string; seta: boolean; nomeP: Pedaco; opP: Pedaco }
  | { k: 'cast'; para: TipoC; a: Expr }
  | { k: 'sizeof'; deTipo?: TipoC; a?: Expr }
  | { k: 'virgula'; a: Expr; b: Expr }
  | { k: 'lista'; itens: Expr[] }
);

export interface VarDecl { nome: string; tipo: TipoC; init?: Expr; p: Pedaco; estatica?: boolean }

export type Stmt = { p: Pedaco } & (
  | { k: 'decl'; vars: VarDecl[] }
  | { k: 'expr'; e: Expr }
  | { k: 'if'; c: Expr; entao: Stmt; senao?: Stmt }
  | { k: 'while'; c: Expr; corpo: Stmt }
  | { k: 'do'; c: Expr; corpo: Stmt }
  | { k: 'for'; ini?: Stmt; c?: Expr; passo?: Expr; corpo: Stmt }
  | { k: 'switch'; c: Expr; corpo: Stmt }
  | { k: 'case'; v: Expr; s: Stmt }
  | { k: 'default'; s: Stmt }
  | { k: 'break' }
  | { k: 'continue' }
  | { k: 'return'; e?: Expr }
  | { k: 'bloco'; corpo: Stmt[]; fecha: Pedaco }
  | { k: 'vazio' }
);

export interface Funcao {
  nome: string;
  tipo: Extract<TipoC, { k: 'func' }>;
  params: { nome: string; p: Pedaco; ini?: Pedaco; fim?: Pedaco }[];
  corpo: Extract<Stmt, { k: 'bloco' }>;
  p: Pedaco;
  arq: string;
  estatica?: boolean;
}

export interface ParamDecl { nome: string; p: Pedaco; ini?: Pedaco; fim?: Pedaco }

export interface Prototipo { nome: string; tipo: TipoC; p: Pedaco; arq: string; externa?: boolean; estatica?: boolean; params?: ParamDecl[] }

export interface Unidade {
  arq: string;
  funcoes: Funcao[];
  globais: VarDecl[];
  prototipos: Prototipo[];
  erros: ErroDeCompilacao[];
}

const PALAVRAS = new Set(['int', 'char', 'short', 'long', 'unsigned', 'signed', 'float', 'double', 'void', '_Bool', 'struct', 'union', 'enum', 'typedef', 'const', 'static', 'extern', 'volatile', 'register', 'inline', 'auto', 'sizeof', 'return', 'if', 'else', 'while', 'do', 'for', 'switch', 'case', 'default', 'break', 'continue', 'goto']);
const ESPECIFICADORES = new Set(['int', 'char', 'short', 'long', 'unsigned', 'signed', 'float', 'double', 'void', '_Bool', 'struct', 'union', 'enum', 'const', 'static', 'extern', 'volatile', 'register', 'inline', 'auto', 'typedef']);

/** Como o gcc chama o pedaço que encontrou no lugar do que esperava. */
export function descrever(p: Pedaco): string {
  if (p.t === 'fim') return 'end of input';
  if (p.t === 'num') return 'numeric constant';
  if (p.t === 'str') return 'string constant';
  if (p.t === 'chr') return 'character constant';
  if (p.t === 'id') return `‘${p.v}’`;
  return `‘${p.v}’ token`;
}

/** Os struct e typedef de toda a tradução, que o analisador também consulta. */
export interface Escopo { tipos: Map<string, TipoC>; tags: Map<string, DefStruct>; enums: Map<string, number> }

export function novoEscopo(): Escopo { return { tipos: new Map([['size_t', { k: 'int', nome: 'unsigned long', apelido: 'size_t' }]]), tags: new Map(), enums: new Map() }; }

export function lerUnidade(arq: string, ps: Pedaco[], escopo: Escopo = novoEscopo(), bibliotecas: Set<string> = new Set()): Unidade {
  return new Leitor(arq, ps, escopo, bibliotecas).unidade();
}


class Leitor {
  i = 0;
  erros: ErroDeCompilacao[] = [];
  funcaoAtual: string | null = null;
  constructor(public arq: string, public ps: Pedaco[], public esc: Escopo, public bib: Set<string>) {
    if (bib.has('stdint.h')) {
      for (const [n, t] of [['int32_t', 'int'], ['uint8_t', 'unsigned char'], ['int64_t', 'long'], ['uint32_t', 'unsigned int']] as const) {
        esc.tipos.set(n, { k: 'int', nome: t as NomeInteiro, apelido: n });
      }
    }
  }

  get atual(): Pedaco { return this.ps[this.i]; }
  olhar(k = 1): Pedaco { return this.ps[Math.min(this.i + k, this.ps.length - 1)]; }
  anterior(): Pedaco { return this.ps[Math.max(0, this.i - 1)]; }
  e(v: string): boolean { return this.atual.v === v && this.atual.t === 'op' || (this.atual.t === 'id' && this.atual.v === v); }
  pegar(): Pedaco { const p = this.atual; if (p.t !== 'fim') this.i++; return p; }

  erro(p: Pedaco, msg: string, extra: Partial<ErroDeCompilacao['diag']> = {}): never {
    throw new ErroDeCompilacao({ arq: p.arq, lin: p.lin, col: p.col, larg: Math.max(1, p.larg), tipo: 'error', msg, funcao: this.funcaoAtual, ...extra });
  }

  /** O ponto e vírgula que falta: o gcc aponta o fim do pedaço anterior quando o seguinte está noutra linha. */
  /**
   * Com `recuperavel`, o erro fica anotado e a leitura continua: o gcc pula
   * até o próximo ponto e vírgula e segue lendo o resto da função.
   */
  esperarPontoEVirgula(emDeclaracao = false, recuperavel = false): void {
    if (this.e(';')) { this.pegar(); return; }
    if (recuperavel) {
      try { this.esperarPontoEVirgula(emDeclaracao, false); } catch (e) {
        if (!(e instanceof ErroDeCompilacao)) throw e;
        this.erros.push(e);
        this.pularComando();
      }
      return;
    }
    const prox = this.atual, ant = this.anterior();
    if (emDeclaracao) this.erro(prox, `expected ‘,’ or ‘;’ before ${descrever(prox)}`);
    if (prox.t !== 'fim' && prox.lin !== ant.lin) {
      const col = ant.col + ant.larg;
      throw new ErroDeCompilacao({
        arq: ant.arq, lin: ant.lin, col, larg: 1, tipo: 'error', msg: `expected ‘;’ before ${descrever(prox)}`, funcao: this.funcaoAtual,
        conserto: { col, texto: ';' }, proxima: { lin: prox.lin, col: prox.col, larg: prox.larg },
      });
    }
    this.erro(prox, `expected ‘;’ before ${descrever(prox)}`);
  }

  esperar(v: string): Pedaco {
    if (this.e(v)) return this.pegar();
    this.erro(this.atual, `expected ‘${v}’ before ${descrever(this.atual)}`);
  }

  unidade(): Unidade {
    const u: Unidade = { arq: this.arq, funcoes: [], globais: [], prototipos: [], erros: this.erros };
    while (this.atual.t !== 'fim') {
      const comeco = this.i;
      try {
        this.externa(u);
      } catch (e) {
        if (!(e instanceof ErroDeCompilacao)) throw e;
        this.erros.push(e);
        this.funcaoAtual = null;
        this.pularAte(comeco);
      }
    }
    return u;
  }

  /** Depois de um erro, pula até o fim da declaração ou da função em que ele caiu. */
  pularAte(comeco: number): void {
    if (this.i <= comeco) this.i = comeco + 1;
    let prof = 0;
    for (let k = comeco; k < this.i; k++) {
      if (this.ps[k].v === '{' && this.ps[k].t === 'op') prof++;
      if (this.ps[k].v === '}' && this.ps[k].t === 'op') prof--;
    }
    while (this.atual.t !== 'fim') {
      const p = this.pegar();
      if (p.t !== 'op') continue;
      if (p.v === '{') prof++;
      if (p.v === '}') { prof--; if (prof <= 0) { if (this.e(';')) this.pegar(); return; } }
      if (p.v === ';' && prof <= 0) return;
    }
  }

  ehInicioDeTipo(p: Pedaco = this.atual): boolean {
    return p.t === 'id' && (ESPECIFICADORES.has(p.v) || this.esc.tipos.has(p.v));
  }

  externa(u: Unidade): void {
    const ini = this.atual;
    const esp = this.especificadores();
    if (esp.base.k === 'struct' && this.anterior().v === '}' && this.ehInicioDeTipo() && !this.esc.tipos.has(this.atual.v)) {
      this.erros.push(new ErroDeCompilacao({ arq: this.atual.arq, lin: this.atual.lin, col: this.atual.col, larg: this.atual.larg, tipo: 'error', msg: `expected ‘;’, identifier or ‘(’ before ${descrever(this.atual)}`, funcao: null }));
      return;
    }
    if (this.e(';')) {
      if (esp.tipoDeTypedef === undefined && esp.base.k === 'struct' && this.olhar(-1).v === '}' ) { /* só a definição */ }
      this.pegar();
      return;
    }
    let primeiro = true;
    for (;;) {
      const d = this.declarador(esp.base);
      if (!d.nome) this.erro(this.atual, `expected identifier or ‘(’ before ${descrever(this.atual)}`);
      if (esp.typedef) {
        this.esc.tipos.set(d.nome, { ...d.tipo, apelido: d.nome });
      } else if (d.tipo.k === 'func') {
        if (primeiro && this.e('{')) {
          const f = d.tipo;
          this.funcaoAtual = d.nome;
          const corpo = this.bloco();
          this.funcaoAtual = null;
          u.funcoes.push({ nome: d.nome, tipo: f, params: d.params ?? [], corpo, p: d.p!, arq: this.arq, estatica: esp.estatica });
          return;
        }
        u.prototipos.push({ nome: d.nome, tipo: d.tipo, p: d.p!, arq: this.arq, externa: esp.externa, estatica: esp.estatica, params: d.params });
      } else {
        let init: Expr | undefined;
        if (this.e('=')) { this.pegar(); init = this.inicializador(); }
        if (esp.externa && !init) u.prototipos.push({ nome: d.nome, tipo: d.tipo, p: d.p!, arq: this.arq, externa: true });
        else u.globais.push({ nome: d.nome, tipo: completarArranjo(d.tipo, init), init, p: d.p!, estatica: esp.estatica });
      }
      primeiro = false;
      if (this.e(',')) { this.pegar(); continue; }
      if (this.e(';')) { this.pegar(); return; }
      if (esp.base.k === 'struct' && ini) this.erro(this.atual, `expected ‘,’ or ‘;’ before ${descrever(this.atual)}`);
      this.erro(this.atual, `expected ‘=’, ‘,’, ‘;’, ‘asm’ or ‘__attribute__’ before ${descrever(this.atual)}`);
    }
  }

  especificadores(): { base: TipoC; typedef?: boolean; estatica?: boolean; externa?: boolean; tipoDeTypedef?: string } {
    let constante = false, typedef = false, estatica = false, externa = false;
    let sinal: string | null = null, longos = 0, curto = false;
    let nome: string | null = null;
    let base: TipoC | null = null;
    const ini = this.atual;
    for (;;) {
      const p = this.atual;
      if (p.t !== 'id') break;
      if (p.v === 'const' || p.v === 'volatile') { constante ||= p.v === 'const'; this.pegar(); continue; }
      if (p.v === 'typedef') { typedef = true; this.pegar(); continue; }
      if (p.v === 'static') { estatica = true; this.pegar(); continue; }
      if (p.v === 'extern') { externa = true; this.pegar(); continue; }
      if (p.v === 'register' || p.v === 'inline' || p.v === 'auto') { this.pegar(); continue; }
      if (base && ['unsigned', 'signed', 'long', 'short', 'int', 'char', 'float', 'double', 'void', '_Bool', 'struct', 'union', 'enum'].includes(p.v)) break;
      if (p.v === 'unsigned' || p.v === 'signed') { sinal = p.v; this.pegar(); continue; }
      if (p.v === 'long') { longos++; this.pegar(); continue; }
      if (p.v === 'short') { curto = true; this.pegar(); continue; }
      if (['int', 'char', 'float', 'double', 'void', '_Bool'].includes(p.v)) { nome = p.v; this.pegar(); continue; }
      if (p.v === 'struct' || p.v === 'union') { base = this.struct(); continue; }
      if (p.v === 'enum') { base = this.enumeracao(); continue; }
      if (!base && !nome && !sinal && !longos && !curto && this.esc.tipos.has(p.v)) { base = this.esc.tipos.get(p.v)!; this.pegar(); continue; }
      break;
    }
    if (!base) {
      if (nome === 'void') base = VOID;
      else if (nome === 'float') base = FLOAT;
      else if (nome === 'double') base = longos ? { ...DOUBLE } : DOUBLE;
      else if (nome === '_Bool') base = { k: 'int', nome: '_Bool' };
      else if (nome === 'char') base = { k: 'int', nome: sinal === 'unsigned' ? 'unsigned char' : sinal === 'signed' ? 'signed char' : 'char' };
      else if (curto) base = { k: 'int', nome: sinal === 'unsigned' ? 'unsigned short' : 'short' };
      else if (longos >= 2) base = { k: 'int', nome: sinal === 'unsigned' ? 'unsigned long long' : 'long long' };
      else if (longos === 1) base = sinal === 'unsigned' ? ULONG : LONG;
      else if (nome === 'int' || sinal) base = sinal === 'unsigned' ? UINT : INT;
      else {
        const p = this.atual;
        if (p.t === 'id' && !PALAVRAS.has(p.v) && (this.olhar().t === 'id' || (this.olhar().v === '*' && this.olhar(2).t === 'id'))) {
          this.erro(p, `unknown type name ‘${p.v}’`, { larg: p.larg });
        }
        this.erro(ini, `expected declaration specifiers or ‘...’ before ${descrever(ini)}`);
      }
    }
    if (constante) base = { ...base, constante: true };
    return { base, typedef, estatica, externa };
  }

  struct(): TipoC {
    const kw = this.pegar();
    const uniao = kw.v === 'union';
    let nome: string | null = null;
    if (this.atual.t === 'id' && !this.e('{')) nome = this.pegar().v;
    let def = nome ? this.esc.tags.get(`${kw.v} ${nome}`) : undefined;
    if (!def) {
      def = { nome, uniao, campos: null, tam: 0, alin: 1 };
      if (nome) this.esc.tags.set(`${kw.v} ${nome}`, def);
    }
    if (this.e('{')) {
      this.pegar();
      const campos: { nome: string; tipo: TipoC }[] = [];
      while (!this.e('}')) {
        if (this.atual.t === 'fim') this.erro(this.atual, `expected specifier-qualifier-list before ${descrever(this.atual)}`);
        const esp = this.especificadores();
        for (;;) {
          const d = this.declarador(esp.base);
          campos.push({ nome: d.nome ?? '', tipo: d.tipo });
          if (this.e(',')) { this.pegar(); continue; }
          break;
        }
        this.esperarPontoEVirgula();
      }
      this.pegar();
      fecharStruct(def, campos);
    }
    return { k: 'struct', def };
  }

  enumeracao(): TipoC {
    this.pegar();
    let nome: string | undefined;
    if (this.atual.t === 'id' && !this.e('{')) nome = this.pegar().v;
    if (this.e('{')) {
      this.pegar();
      let v = 0;
      while (!this.e('}')) {
        const n = this.pegar().v;
        if (this.e('=')) { this.pegar(); v = avaliarConstante(this.condicional(), this.esc); }
        this.esc.enums.set(n, v++);
        if (this.e(',')) this.pegar();
      }
      this.pegar();
    }
    return { k: 'int', nome: 'unsigned int', enumeracao: nome ?? '<anonymous>' };
  }

  /** O declarador de C, de dentro para fora: `*p[3]` é arranjo de ponteiros, `(*p)[3]` é ponteiro para arranjo. */
  declarador(base: TipoC, abstrato = false): { nome: string | null; tipo: TipoC; p?: Pedaco; params?: ParamDecl[] } {
    let t = base;
    while (this.e('*')) {
      this.pegar();
      t = ptr(t);
      while (this.e('const') || this.e('volatile')) { if (this.pegar().v === 'const') t = { ...t, constante: true }; }
    }
    let interno: ((x: TipoC) => { nome: string | null; tipo: TipoC; p?: Pedaco; params?: ParamDecl[] }) | null = null;
    let nome: string | null = null, p: Pedaco | undefined;
    if (this.e('(') && this.olhar().v === '*') {
      this.pegar();
      const marca = this.i;
      // lê o de dentro depois, com o tipo de fora já pronto
      let prof = 1;
      while (prof > 0 && this.atual.t !== 'fim') { const v = this.pegar().v; if (v === '(') prof++; if (v === ')') prof--; }
      interno = (x: TipoC) => {
        const volta = this.i;
        this.i = marca;
        const r = this.declarador(x, abstrato);
        this.i = volta;
        return r;
      };
    } else if (this.atual.t === 'id' && !PALAVRAS.has(this.atual.v)) {
      p = this.pegar();
      nome = p.v;
    }
    let params: ParamDecl[] | undefined;
    const sufixos: ((x: TipoC) => TipoC)[] = [];
    for (;;) {
      if (this.e('[')) {
        this.pegar();
        let n: number | null = null;
        if (!this.e(']')) n = avaliarConstante(this.condicional(), this.esc);
        this.esperar(']');
        sufixos.push(x => ({ k: 'array', elem: x, n }));
        continue;
      }
      if (this.e('(')) {
        this.pegar();
        const lista = this.parametros();
        if (!params) params = lista.nomes;
        sufixos.push(x => ({ k: 'func', ret: x, params: lista.tipos, variadico: lista.variadico, semProto: lista.semProto }));
        continue;
      }
      break;
    }
    for (let k = sufixos.length - 1; k >= 0; k--) t = sufixos[k](t);
    if (interno) {
      const r = interno(t);
      return { ...r, params: r.params ?? params };
    }
    return { nome, tipo: t, p, params };
  }

  parametros(): { tipos: TipoC[]; nomes: { nome: string; p: Pedaco; ini: Pedaco; fim: Pedaco }[]; variadico: boolean; semProto: boolean } {
    const tipos: TipoC[] = [], nomes: { nome: string; p: Pedaco; ini: Pedaco; fim: Pedaco }[] = [];
    let variadico = false;
    if (this.e(')')) { this.pegar(); return { tipos, nomes, variadico, semProto: true }; }
    if (this.e('void') && this.olhar().v === ')') { this.pegar(); this.pegar(); return { tipos, nomes, variadico, semProto: false }; }
    for (;;) {
      if (this.e('...')) { this.pegar(); variadico = true; break; }
      const iniP = this.atual;
      const esp = this.especificadores();
      const d = this.declarador(esp.base, true);
      let t = d.tipo;
      if (t.k === 'array') t = ptr(t.elem);
      if (t.k === 'func') t = ptr(t);
      tipos.push(t);
      nomes.push({ nome: d.nome ?? '', p: d.p ?? this.anterior(), ini: iniP, fim: this.anterior() });
      if (this.e(',')) { this.pegar(); continue; }
      break;
    }
    this.esperar(')');
    return { tipos, nomes, variadico, semProto: false };
  }

  nomeDeTipo(): TipoC {
    const esp = this.especificadores();
    return this.declarador(esp.base, true).tipo;
  }

  /** Pula até o fim do comando: o ponto e vírgula, ou a chave que fecha o bloco. */
  pularComando(): void {
    let prof = 0;
    while (this.atual.t !== 'fim') {
      const v = this.atual.t === 'op' ? this.atual.v : '';
      if (prof === 0 && v === '}') return;
      this.pegar();
      if (v === '(' || v === '[' || v === '{') prof++;
      if (v === ')' || v === ']' || v === '}') prof--;
      if (prof <= 0 && v === ';') return;
    }
  }

  bloco(): Extract<Stmt, { k: 'bloco' }> {
    const abre = this.esperar('{');
    const corpo: Stmt[] = [];
    while (!this.e('}')) {
      if (this.atual.t === 'fim') {
        const ult = corpo.length ? corpo[corpo.length - 1].p : abre;
        this.erro(ult, 'expected declaration or statement at end of input');
      }
      try {
        corpo.push(this.comando());
      } catch (e) {
        if (!(e instanceof ErroDeCompilacao) || (this.atual.t as string) === 'fim') throw e;
        this.erros.push(e);
        this.pularComando();
      }
    }
    const fecha = this.pegar();
    return { k: 'bloco', corpo, fecha, p: abre };
  }

  comando(): Stmt {
    const p = this.atual;
    if (this.ehInicioDeTipo() && !(this.esc.tipos.has(p.v) && this.olhar().t === 'op' && !['*', '('].includes(this.olhar().v))) {
      return this.declaracaoLocal();
    }
    const tipoDesconhecido = p.t === 'id' && !PALAVRAS.has(p.v) && (
      (this.olhar().t === 'id' && !PALAVRAS.has(this.olhar().v) && [';', '=', ',', '['].includes(this.olhar(2).v)) ||
      (this.olhar().v === '*' && this.olhar(2).t === 'id' && [';', '=', ',', '['].includes(this.olhar(3).v)));
    if (tipoDesconhecido) {
      // o gcc anota e segue lendo a declaração como se o tipo fosse int
      this.erros.push(new ErroDeCompilacao({ arq: p.arq, lin: p.lin, col: p.col, larg: p.larg, tipo: 'error', msg: `unknown type name ‘${p.v}’`, funcao: this.funcaoAtual }));
      this.pegar();
      return this.declaracaoLocal(INT);
    }
    if (p.t === 'id') {
      switch (p.v) {
        case 'if': {
          this.pegar(); this.esperar('(');
          const c = this.expressao(); this.esperar(')');
          const entao = this.comando();
          let senao: Stmt | undefined;
          if (this.e('else')) { this.pegar(); senao = this.comando(); }
          return { k: 'if', c, entao, senao, p };
        }
        case 'while': {
          this.pegar(); this.esperar('(');
          const c = this.expressao(); this.esperar(')');
          return { k: 'while', c, corpo: this.comando(), p };
        }
        case 'do': {
          this.pegar();
          const corpo = this.comando();
          if (!this.e('while')) this.erro(this.atual, `expected ‘while’ before ${descrever(this.atual)}`);
          this.pegar(); this.esperar('(');
          const c = this.expressao(); this.esperar(')');
          this.esperarPontoEVirgula();
          return { k: 'do', c, corpo, p };
        }
        case 'for': {
          this.pegar(); this.esperar('(');
          let ini: Stmt | undefined;
          if (this.e(';')) this.pegar();
          else if (this.ehInicioDeTipo()) ini = this.declaracaoLocal();
          else { const e = this.expressao(); ini = { k: 'expr', e, p: e.ini }; this.esperarPontoEVirgula(); }
          const c = this.e(';') ? undefined : this.expressao();
          this.esperarPontoEVirgula();
          const passo = this.e(')') ? undefined : this.expressao();
          this.esperar(')');
          return { k: 'for', ini, c, passo, corpo: this.comando(), p };
        }
        case 'switch': {
          this.pegar(); this.esperar('(');
          const c = this.expressao(); this.esperar(')');
          return { k: 'switch', c, corpo: this.comando(), p };
        }
        case 'case': {
          this.pegar();
          const v = this.condicional();
          this.esperar(':');
          return { k: 'case', v, s: this.e('}') ? { k: 'vazio', p } : this.comando(), p };
        }
        case 'default': {
          this.pegar(); this.esperar(':');
          return { k: 'default', s: this.e('}') ? { k: 'vazio', p } : this.comando(), p };
        }
        case 'break': this.pegar(); this.esperarPontoEVirgula(false, true); return { k: 'break', p };
        case 'continue': this.pegar(); this.esperarPontoEVirgula(false, true); return { k: 'continue', p };
        case 'return': {
          this.pegar();
          const e = this.e(';') ? undefined : this.expressao();
          this.esperarPontoEVirgula(false, true);
          return { k: 'return', e, p };
        }
        case 'goto': throw new ForaDoSimulador('O goto não faz parte do simulador.');
      }
    }
    if (this.e('{')) return this.bloco();
    if (this.e(';')) { this.pegar(); return { k: 'vazio', p }; }
    const e = this.expressao();
    this.esperarPontoEVirgula(false, true);
    return { k: 'expr', e, p };
  }

  declaracaoLocal(base?: TipoC): Stmt {
    const p = this.anterior().t === 'id' && base ? this.anterior() : this.atual;
    const esp = base ? { base } as ReturnType<Leitor['especificadores']> : this.especificadores();
    if (this.e(';')) { this.pegar(); return { k: 'vazio', p }; }
    const vars: VarDecl[] = [];
    for (;;) {
      const d = this.declarador(esp.base);
      if (!d.nome) this.erro(this.atual, `expected identifier or ‘(’ before ${descrever(this.atual)}`);
      if (esp.typedef) this.esc.tipos.set(d.nome, { ...d.tipo, apelido: d.nome });
      else {
        let init: Expr | undefined;
        if (this.e('=')) { this.pegar(); init = this.inicializador(); }
        vars.push({ nome: d.nome, tipo: completarArranjo(d.tipo, init), init, p: d.p!, estatica: esp.estatica });
      }
      if (this.e(',')) { this.pegar(); continue; }
      break;
    }
    this.esperarPontoEVirgula(true, true);
    return { k: 'decl', vars, p };
  }

  inicializador(): Expr {
    if (this.e('{')) {
      const ini = this.pegar();
      const itens: Expr[] = [];
      while (!this.e('}')) {
        if (this.e('.') || this.e('[')) throw new ForaDoSimulador('O inicializador com nome de campo (.campo = ...) não faz parte do simulador.');
        itens.push(this.inicializador());
        if (this.e(',')) { this.pegar(); continue; }
        if (!this.e('}')) this.erro(this.atual, `expected ‘}’ before ${descrever(this.atual)}`);
      }
      const fim = this.pegar();
      return { k: 'lista', itens, ini, fim };
    }
    return this.atribuicao();
  }

  expressao(): Expr {
    let e = this.atribuicao();
    while (this.e(',')) {
      this.pegar();
      const b = this.atribuicao();
      e = { k: 'virgula', a: e, b, ini: e.ini, fim: b.fim };
    }
    return e;
  }

  atribuicao(): Expr {
    const a = this.condicional();
    if (this.atual.t === 'op' && ['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>='].includes(this.atual.v)) {
      const opP = this.pegar();
      const b = this.atribuicao();
      return { k: 'atrib', op: opP.v, a, b, opP, ini: a.ini, fim: b.fim };
    }
    return a;
  }

  condicional(): Expr {
    const c = this.binario(0);
    if (this.e('?')) {
      const opP = this.pegar();
      const a = this.expressao();
      this.esperar(':');
      const b = this.condicional();
      return { k: 'cond', c, a, b, opP, ini: c.ini, fim: b.fim };
    }
    return c;
  }

  binario(nivel: number): Expr {
    const NIVEIS = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%']];
    if (nivel >= NIVEIS.length) return this.unario();
    let a = this.binario(nivel + 1);
    while (this.atual.t === 'op' && NIVEIS[nivel].includes(this.atual.v)) {
      const opP = this.pegar();
      const b = this.binario(nivel + 1);
      a = { k: 'bin', op: opP.v, a, b, opP, ini: a.ini, fim: b.fim };
    }
    return a;
  }

  unario(): Expr {
    const p = this.atual;
    if (p.t === 'op' && ['-', '+', '!', '~', '*', '&'].includes(p.v)) {
      this.pegar();
      const a = this.unario();
      return { k: 'un', op: p.v, a, opP: p, ini: p, fim: a.fim };
    }
    if (p.t === 'op' && (p.v === '++' || p.v === '--')) {
      this.pegar();
      const a = this.unario();
      return { k: 'un', op: p.v, a, opP: p, ini: p, fim: a.fim };
    }
    if (p.t === 'id' && p.v === 'sizeof') {
      this.pegar();
      if (this.e('(') && this.ehInicioDeTipo(this.olhar())) {
        this.pegar();
        const t = this.nomeDeTipo();
        const fim = this.esperar(')');
        return { k: 'sizeof', deTipo: t, ini: p, fim };
      }
      const a = this.unario();
      return { k: 'sizeof', a, ini: p, fim: a.fim };
    }
    if (p.t === 'op' && p.v === '(' && this.ehInicioDeTipo(this.olhar())) {
      this.pegar();
      const t = this.nomeDeTipo();
      this.esperar(')');
      if (this.e('{')) throw new ForaDoSimulador('O literal composto ((tipo){ ... }) não faz parte do simulador.');
      const a = this.unario();
      return { k: 'cast', para: t, a, ini: p, fim: a.fim };
    }
    return this.posfixo();
  }

  posfixo(): Expr {
    let e = this.primario();
    for (;;) {
      if (this.e('(')) {
        const abre = this.pegar();
        const args: Expr[] = [];
        if (!this.e(')')) {
          for (;;) {
            args.push(this.atribuicao());
            if (this.e(',')) { this.pegar(); continue; }
            break;
          }
        }
        const fim = this.esperar(')');
        e = { k: 'call', f: e, args, abre, ini: e.ini, fim };
        continue;
      }
      if (this.e('[')) {
        const abre = this.pegar();
        const i = this.expressao();
        const fim = this.esperar(']');
        e = { k: 'idx', a: e, i, abre, ini: e.ini, fim };
        continue;
      }
      if (this.e('.') || this.e('->')) {
        const opP = this.pegar();
        const nomeP = this.atual;
        if (nomeP.t !== 'id') this.erro(nomeP, `expected identifier before ${descrever(nomeP)}`);
        this.pegar();
        e = { k: 'membro', a: e, nome: nomeP.v, seta: opP.v === '->', nomeP, opP, ini: e.ini, fim: nomeP };
        continue;
      }
      if (this.e('++') || this.e('--')) {
        const opP = this.pegar();
        e = { k: 'pos', op: opP.v, a: e, opP, ini: e.ini, fim: opP };
        continue;
      }
      return e;
    }
  }

  primario(): Expr {
    const p = this.atual;
    if (p.t === 'num') {
      this.pegar();
      return { ...lerNumero(p), ini: p, fim: p };
    }
    if (p.t === 'chr') {
      this.pegar();
      const bytes = escapar(p.v.slice(1, -1));
      return { k: 'num', v: bytes[0] ?? 0, t: INT, ini: p, fim: p };
    }
    if (p.t === 'str') {
      const bytes: number[] = [];
      let fim = p;
      while (this.atual.t === 'str') { fim = this.pegar(); bytes.push(...escapar(fim.v.slice(1, -1))); }
      return { k: 'str', bytes, ini: p, fim };
    }
    if (p.t === 'id' && !PALAVRAS.has(p.v)) {
      this.pegar();
      if (this.esc.enums.has(p.v)) return { k: 'num', v: this.esc.enums.get(p.v)!, t: INT, ini: p, fim: p };
      return { k: 'id', nome: p.v, ini: p, fim: p };
    }
    if (p.t === 'op' && p.v === '(') {
      this.pegar();
      const e = this.expressao();
      const fim = this.esperar(')');
      return { ...e, ini: p, fim };
    }
    this.erro(p, `expected expression before ${descrever(p)}`);
  }
}

function completarArranjo(t: TipoC, init?: Expr): TipoC {
  if (t.k !== 'array' || t.n !== null || !init) return t;
  if (init.k === 'str') return { ...t, n: init.bytes.length + 1 };
  if (init.k === 'lista') return { ...t, n: init.itens.length };
  return t;
}

/** Os bytes de um texto em C, com as sequências de escape e o UTF-8 de cada letra acentuada. */
export function escapar(s: string): number[] {
  const r: number[] = [];
  const enc = new TextEncoder();
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c !== '\\') { r.push(...enc.encode(c)); continue; }
    const d = s[++i];
    const mapa: Record<string, number> = { n: 10, t: 9, r: 13, '0': 0, '\\': 92, '\'': 39, '"': 34, a: 7, b: 8, f: 12, v: 11, '?': 63 };
    if (d === 'x') { let h = ''; while (/[0-9a-fA-F]/.test(s[i + 1] ?? '')) h += s[++i]; r.push(parseInt(h, 16) & 255); continue; }
    if (/[0-7]/.test(d) && d !== '0' || (d === '0' && /[0-7]/.test(s[i + 1] ?? ''))) {
      let o = d; while (o.length < 3 && /[0-7]/.test(s[i + 1] ?? '')) o += s[++i];
      r.push(parseInt(o, 8) & 255); continue;
    }
    r.push(mapa[d] ?? d.charCodeAt(0));
  }
  return r;
}

function lerNumero(p: Pedaco): { k: 'num'; v: number; t: TipoC } | { k: 'real'; v: number; t: TipoC } {
  const s = p.v;
  if (/[.eE]/.test(s) && !/^0[xX]/.test(s)) {
    const flutuante = /[fF]$/.test(s);
    return { k: 'real', v: parseFloat(s), t: flutuante ? FLOAT : DOUBLE };
  }
  const sufixo = (s.match(/[uUlL]+$/) ?? [''])[0].toLowerCase();
  const corpo = s.slice(0, s.length - sufixo.length);
  const v = /^0[xX]/.test(corpo) ? parseInt(corpo.slice(2), 16) : /^0[0-7]+$/.test(corpo) ? parseInt(corpo, 8) : parseInt(corpo, 10);
  // O tipo da constante é o primeiro da lista que a comporta (C11 6.4.4.1):
  // decimal sem sufixo pula o unsigned, hexadecimal e octal não pulam.
  const u = sufixo.includes('u'), l = sufixo.includes('l');
  const decimal = !/^0[xX0-7]/.test(corpo) || corpo === '0';
  const lista: TipoC[] = u ? (l ? [ULONG] : [UINT, ULONG]) : l ? (decimal ? [LONG] : [LONG, ULONG]) : decimal ? [INT, LONG] : [INT, UINT, LONG, ULONG];
  const cabe = (t: TipoC) => t === INT ? v <= 2147483647 : t === UINT ? v <= 4294967295 : t === LONG ? v < 2 ** 63 : true;
  return { k: 'num', v, t: lista.find(cabe) ?? ULONG };
}

/** O valor de uma expressão constante, como o tamanho de um arranjo. */
export function avaliarConstante(e: Expr, esc: Escopo): number {
  switch (e.k) {
    case 'num': return e.v;
    case 'id': if (esc.enums.has(e.nome)) return esc.enums.get(e.nome)!; break;
    case 'un': { const a = avaliarConstante(e.a, esc); if (e.op === '-') return -a; if (e.op === '+') return a; if (e.op === '!') return a ? 0 : 1; if (e.op === '~') return ~a; break; }
    case 'bin': {
      const a = avaliarConstante(e.a, esc), b = avaliarConstante(e.b, esc);
      switch (e.op) {
        case '+': return a + b; case '-': return a - b; case '*': return a * b;
        case '/': return Math.trunc(a / b); case '%': return a % b;
        case '<<': return a << b; case '>>': return a >> b;
      }
      break;
    }
    case 'sizeof': if (e.deTipo) return tamanhoDe(e.deTipo); break;
    case 'cast': return avaliarConstante(e.a, esc);
  }
  throw new ErroDeCompilacao({ arq: e.ini.arq, lin: e.ini.lin, col: e.ini.col, larg: e.ini.larg, tipo: 'error', msg: 'expression must have a constant value' });
}

