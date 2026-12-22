import { diagnostico, nota, ajuda, type Trecho, type Rotulo, type Filho, type Fonte } from './rustLexico';
import type { Expr, Bloco, Padrao, Caminho, Condicao, Braco, ItemFn, TipoAst, Buraco } from './rustSintaxe';
import {
  prim, ref, adt, UNIT, NUNCA, ERRO, STRING, STR, BOOL, USIZE, CHAR, INTEIROS, DECIMAIS, nomeDoTipo, substituir, ehInteiro, ehDecimal, opcao, resultado,
  type Tipo, type Unificador,
} from './rustTipos';
import {
  Global, chaveDoTipo, nomeParecido, tipoDescrito, ErroForaRust,
  type InfoFn, type InfoAdt, type Local, type Anotacoes, type AlvoDoMetodo, type Resolucao, type InfoImpl, type Limite,
} from './rustAnalisador';
import { CAMINHOS_DO_STD } from './rustBiblioteca';
import { MEMBROS_REAIS, cabecaDoTipo } from './rustMembrosReais';

/**
 * A verificação dos tipos dentro das funções.
 *
 * Cada expressão é vista com o tipo que se espera dela, quando se sabe: é o
 * que deixa `let x: u8 = 5` fazer o 5 ser `u8`, e o fecho de `.map(|x| x * 2)`
 * receber `x` com o tipo do item do iterador. A conta que não fecha vira
 * E0308 com os rótulos do lugar em que aconteceu — "expected due to this" no
 * `let`, "arguments to this function are incorrect" na chamada, "expected
 * `u32` because of return type" no fim da função —, que é como o rustc diz
 * onde está a outra metade da discordância.
 *
 * As coerções do Rust valem onde ele as aplica: `&String` vira `&str`,
 * `&Vec<T>` vira `&[T]`, `&mut T` vira `&T`, e `Box<Unidade>` vira
 * `Box<dyn Traco>` quando o tipo implementa o traço.
 */

type Contexto =
  | { k: 'let'; tTipo: Trecho }
  | { k: 'arg'; fn?: InfoFn; i: number; tCallee: Trecho; metodo: boolean }
  | { k: 'ret'; tRet?: Trecho }
  | { k: 'outro' };

interface Laco { rotulo?: string; quebra?: Tipo; ehLoop: boolean; quebrou: boolean }

interface Obrigacao {
  tipo: Tipo; traco: string; t: Trecho; rotulo?: string; formato?: Trecho;
  /** O limite de um genérico numa chamada: o rustc aponta o argumento, a função e o limite. */
  chamada?: { fn: InfoFn; gen: string; tCallee: Trecho; tArg: Trecho };
}

export class Corpo {
  u: Unificador;
  escopos: Map<string, Local>[] = [];
  lacos: Laco[] = [];
  fechos: { id: number; base: number; ret?: Tipo }[] = [];
  retorno: Tipo;
  tRetorno?: Trecho;
  ps = new Map<string, Tipo>();
  manchada = false;
  obrigacoes: Obrigacao[] = [];
  locais: Local[] = [];
  nErros = 0;
  constructor(public g: Global, public fn: InfoFn, public anot: Anotacoes, public proximoLocal: () => number) {
    this.u = g.u;
    this.retorno = fn.ret;
    this.tRetorno = fn.item?.ret?.t;
    for (const gen of fn.genericos) this.ps.set(gen.nome, { k: 'param', nome: gen.nome, limites: gen.limites.map(l => l.traco) });
    if (fn.dono) this.ps.set('Self', fn.dono.tipo);
  }

  // ---------------- diagnósticos ----------------

  /** A posição da função no arquivo: os erros de tipo saem função por função, cada um na ordem do código. */
  ordemDaFn = 0;
  ambiguos: ReturnType<Global['erro']>[] = [];
  exaustividades: { e: Extract<Expr, { k: 'casar' }>; t: Tipo }[] = [];

  erro(codigo: string | undefined, msg: string, rotulos: Rotulo[], filhos: Filho[] = []) {
    this.manchada = true;
    this.nErros++;
    const d = this.g.erro(codigo, msg, rotulos, filhos, 3);
    const p = rotulos.find(r => r.primario) ?? rotulos[0];
    d.ordem = this.ordemDaFn * 1e7 + (p?.trecho.lo ?? 0);
    // "type annotations needed" só sai numa função sem outro erro, como no rustc
    if (codigo === 'E0282' || codigo === 'E0283' || codigo === 'E0284') { this.ambiguos.push(d); this.nErros--; }
    return d;
  }

  desc(t: Tipo) { return tipoDescrito(t, this.u); }
  nome(t: Tipo) { return nomeDoTipo(this.u.resolver(t), this.u); }

  // ---------------- escopos ----------------

  abrir() { this.escopos.push(new Map()); }
  fechar() { this.escopos.pop(); }
  declarar(l: Local) { this.escopos[this.escopos.length - 1].set(l.nome, l); this.locais.push(l); }
  buscar(nome: string): Local | undefined {
    for (let i = this.escopos.length - 1; i >= 0; i--) {
      const l = this.escopos[i].get(nome);
      if (l) return l;
    }
    return undefined;
  }
  novoLocal(nome: string, tipo: Tipo, t: Trecho, mut: boolean, modo: Local['modo'] = 'valor', extra: Partial<Local> = {}): Local {
    return { id: this.proximoLocal(), nome, mut, tipo, t, fn: this.fn, modo, bloco: this.escopos.length, fecho: this.fechos.length ? this.fechos[this.fechos.length - 1].id : undefined, ...extra };
  }

  // ---------------- a função ----------------

  verificar() {
    const it = this.fn.item!;
    this.abrir();
    if (it.eu) {
      const self = this.fn.dono!.tipo;
      const t = it.eu.ref ? ref(self, it.eu.mut) : self;
      this.declarar(this.novoLocal('self', t, it.eu.t, !!it.eu.mutVal, 'valor', { param: true, eu: true }));
    }
    it.params.forEach((p, i) => this.padrao(p.pat, this.fn.params[i], 'valor', true, true));
    const corpo = it.corpo!;
    const tipoDoCorpo = this.bloco(corpo, this.retorno, true);
    this.fimDoCorpo(corpo, tipoDoCorpo);
    this.fechar();
    this.resolverObrigacoes();
    if (this.nErros > 0) for (const d of this.ambiguos) this.g.diags.splice(this.g.diags.indexOf(d), 1);
    // o padrão do Rust: o número sem tipo é i32, o decimal é f64
    for (const [id, t] of this.anot.tipos) this.anot.tipos.set(id, this.u.padronizar(t));
    for (const l of this.locais) l.tipo = this.u.resolver(this.u.padronizar(l.tipo));
  }

  /** O `match` que não cobre tudo: depois dos tipos, com o número já `i32`, como o rustc confere. */
  conferirExaustividade() {
    if (this.manchada) return;
    for (const x of this.exaustividades) {
      const antes = this.g.diags.length;
      this.exaustivo(x.e, x.t);
      for (const d of this.g.diags.slice(antes)) { d.fase = 4; d.ordem = this.ordemDaFn * 1e7 + (d.rotulos.find(r => r.primario)?.trecho.lo ?? 0); }
    }
  }

  fimDoCorpo(corpo: Bloco, t: Tipo) {
    if (corpo.fim) {
      if (!this.coagir(corpo.fim, t, this.retorno)) this.relatarDiferenca(corpo.fim, t, this.retorno, { k: 'ret', tRet: this.tRetorno });
      return;
    }
    if (t.k === 'nunca' || this.u.unificar(this.retorno, UNIT)) return;
    // corpo sem fim: "implicitly returns `()`"
    const ultimo = corpo.stmts[corpo.stmts.length - 1];
    const rotulos: Rotulo[] = [];
    rotulos.push({ trecho: this.tRetorno ?? this.fn.item!.tNome, texto: `expected ${this.desc(this.retorno)}, found \`()\``, primario: true });
    rotulos.push({ trecho: this.fn.item!.tNome, texto: 'implicitly returns `()` as its body has no tail or `return` expression' });
    if (ultimo?.k === 'expr' && ultimo.ponto) {
      const te = this.anot.tipos.get(ultimo.e.id);
      if (te && this.u.unificar(te, this.retorno)) {
        rotulos.push({ trecho: { arq: ultimo.t.arq, lo: ultimo.t.hi - 1, hi: ultimo.t.hi }, texto: 'help: remove this semicolon to return this value' });
      }
    }
    this.erro('E0308', 'mismatched types', rotulos);
  }

  // ---------------- coerções ----------------

  /** Tenta fazer `achado` caber em `esperado`, com as coerções do Rust. */
  coagir(e: Expr | undefined, achado: Tipo, esperado: Tipo): boolean {
    if (this.u.unificar(achado, esperado)) return true;
    const a = this.u.raso(achado), b = this.u.raso(esperado);
    if (a.k === 'nunca') return true;
    if (a.k === 'ref' && b.k === 'ref' && (a.mut || !b.mut)) {
      if (this.u.unificar(a.alvo, b.alvo)) return true;
      // deref: &String -> &str, &Vec<T> -> &[T], &Box<T> -> &T, &&T -> &T
      let x = this.u.raso(a.alvo);
      for (let i = 0; i < 4; i++) {
        const prox = this.derefUmPasso(x);
        if (!prox) break;
        if (this.u.unificar(prox, b.alvo)) { if (e) this.anot.coercoes.set(e.id, 'str'); return true; }
        x = this.u.raso(prox);
      }
      const ba = this.u.raso(b.alvo);
      if (ba.k === 'dyn' && this.implementa(a.alvo, ba.traco)) { if (e) this.anot.coercoes.set(e.id, 'dyn'); return true; }
    }
    if (a.k === 'adt' && a.nome === 'Box' && b.k === 'adt' && b.nome === 'Box') {
      const bb = this.u.raso(b.args[0]);
      if (bb.k === 'dyn' && this.implementa(a.args[0], bb.traco)) { if (e) this.anot.coercoes.set(e.id, 'box-dyn'); return true; }
    }
    if (a.k === 'fn' && b.k === 'fn') return this.u.unificar({ ...a, nome: undefined }, b);
    return false;
  }

  derefUmPasso(t: Tipo): Tipo | undefined {
    t = this.u.raso(t);
    if (t.k === 'ref') return t.alvo;
    if (t.k === 'adt') {
      if (t.nome === 'String') return STR;
      if (t.nome === 'Vec') return { k: 'arranjo', item: t.args[0] };
      if (t.nome === 'Box') return t.args[0];
    }
    if (t.k === 'arranjo' && t.n !== undefined) return { k: 'arranjo', item: t.item };
    return undefined;
  }

  implementa(t: Tipo, traco: string): boolean {
    t = this.u.raso(t);
    const T = this.g.tracosDe;
    switch (traco) {
      case 'Display': return T.ehDisplay(t);
      case 'Debug': return T.ehDebug(t);
      case 'Clone': return T.ehClone(t);
      case 'Copy': return T.ehCopy(t);
      case 'PartialEq': case 'Eq': return T.ehPartialEq(t);
      case 'PartialOrd': case 'Ord': return T.ehOrd(t);
      case 'Default': return T.ehDefault(t);
      case 'ToString': return T.ehDisplay(t);
      case 'Sized': case 'Send': case 'Sync': case 'AsRef': case 'Into': case 'From': case 'IntoIterator': case 'Iterator': case 'Hash': return true;
      case 'Error': return t.k === 'adt' && ['ParseIntError', 'ParseFloatError', 'IoError', 'FmtError'].includes(t.nome) || (t.k === 'adt' && !!this.g.adts.get(t.nome)?.impls.has('Error'));
    }
    if (t.k === 'param') return t.limites.includes(traco);
    if (t.k === 'dyn') return t.traco === traco;
    if (t.k === 'ref') return this.implementa(t.alvo, traco);
    if (t.k === 'var') return true;
    if (t.k === 'adt') return !!this.g.adts.get(t.nome)?.impls.has(traco) || this.g.impls.some(i => i.traco === traco && this.u.raso(i.alvo).k === 'adt' && (this.u.raso(i.alvo) as { nome: string }).nome === t.nome);
    return this.g.impls.some(i => i.traco === traco && chaveDoTipo(i.alvo) === chaveDoTipo(t));
  }

  /** E0308 com os rótulos de onde veio a expectativa. */
  relatarDiferenca(e: Expr, achado: Tipo, esperado: Tipo, ctx: Contexto) {
    if (this.u.raso(achado).k === 'erro' || this.u.raso(esperado).k === 'erro') return;
    const rotulos: Rotulo[] = [{ trecho: e.t, texto: `expected ${this.desc(esperado)}, found ${this.desc(achado)}`, primario: true }];
    const filhos: Filho[] = [];
    if (ctx.k === 'let') rotulos.push({ trecho: ctx.tTipo, texto: 'expected due to this' });
    if (ctx.k === 'ret' && ctx.tRet) rotulos.push({ trecho: ctx.tRet, texto: `expected ${this.desc(esperado)} because of return type` });
    if (ctx.k === 'arg') {
      rotulos.push({ trecho: ctx.tCallee, texto: `arguments to this ${ctx.metodo ? 'method' : 'function'} are incorrect` });
      const it = ctx.fn?.item;
      if (it && !ctx.fn!.std) {
        const p = it.params[ctx.i];
        filhos.push({ nivel: 'note', msg: `${ctx.metodo ? 'method' : 'function'} defined here`, rotulos: [{ trecho: it.tNome, texto: '', primario: true }, ...(p ? [{ trecho: p.t, texto: '' }] : [])] });
      }
    }
    this.sugestoesDeConversao(e, achado, esperado, filhos);
    this.erro('E0308', 'mismatched types', rotulos, filhos);
  }

  sugestoesDeConversao(e: Expr, achado: Tipo, esperado: Tipo, filhos: Filho[]) {
    const a = this.u.resolver(achado), b = this.u.resolver(esperado);
    const fim: Trecho = { arq: e.t.arq, lo: e.t.hi, hi: e.t.hi };
    if (b.k === 'adt' && b.nome === 'String' && (ehInteiro(a) || ehDecimal(a) || (a.k === 'ref' && a.alvo.k === 'prim' && a.alvo.n === 'str') || this.u.raso(achado).k === 'var')) {
      if (a.k === 'ref') filhos.push({ nivel: 'help', msg: 'try using a conversion method', trocas: [{ trecho: fim, por: '.to_string()' }] });
      else filhos.push({ nivel: 'help', msg: 'try using a conversion method', trocas: [{ trecho: fim, por: '.to_string()' }] });
      return;
    }
    if (ehInteiro(a) && ehInteiro(b)) {
      const an = (a as { n: string }).n, bn = (b as { n: string }).n;
      const cabe = cabeSemPerda(an, bn);
      if (cabe) filhos.push({ nivel: 'help', msg: `you can convert ${artigo(an)} \`${an}\` to ${artigo(bn)} \`${bn}\``, trocas: [{ trecho: fim, por: '.into()' }] });
      else filhos.push({ nivel: 'help', msg: `you can convert ${artigo(an)} \`${an}\` to ${artigo(bn)} \`${bn}\` and panic if the converted value doesn't fit`, trocas: [{ trecho: fim, por: '.try_into().unwrap()' }] });
      return;
    }
    if (b.k === 'ref' && this.u.unificar(a, b.alvo) && e.k !== 'lit') {
      filhos.push({ nivel: 'help', msg: 'consider borrowing here', trocas: [{ trecho: { arq: e.t.arq, lo: e.t.lo, hi: e.t.lo }, por: b.mut ? '&mut ' : '&' }] });
      return;
    }
    if (a.k === 'ref' && this.u.unificar(a.alvo, b) && this.g.tracosDe.ehCopy(b)) {
      filhos.push({ nivel: 'help', msg: 'consider dereferencing the borrow', trocas: [{ trecho: { arq: e.t.arq, lo: e.t.lo, hi: e.t.lo }, por: '*' }] });
    }
  }

  exigir(e: Expr, esperado: Tipo, ctx: Contexto = { k: 'outro' }): Tipo {
    const t = this.expr(e, esperado);
    if (!this.coagir(e, t, esperado)) this.relatarDiferenca(e, t, esperado, ctx);
    return t;
  }

  // ---------------- blocos e instruções ----------------

  bloco(b: Bloco, esperado?: Tipo, corpoDaFn = false): Tipo {
    this.abrir();
    let diverge = false;
    for (const s of b.stmts) {
      if (s.k === 'item') {
        throw new ErroForaRust('[simulador] Funções e tipos declarados dentro de uma função não fazem parte deste simulador: declare-os fora.');
      }
      if (s.k === 'let') {
        let t: Tipo;
        if (s.tipo) t = this.g.tipoDeAst(s.tipo, this.ps);
        else t = this.u.nova();
        if (s.init) {
          const ti = this.expr(s.init, t);
          if (!this.coagir(s.init, ti, t)) this.relatarDiferenca(s.init, ti, t, s.tipo ? { k: 'let', tTipo: s.tipo.t } : { k: 'outro' });
          if (this.u.raso(ti).k === 'nunca') diverge = true;
        }
        if (s.senao) {
          const ts = this.bloco(s.senao);
          if (this.u.raso(ts).k !== 'nunca') {
            this.erro('E0308', '`else` clause of `let...else` does not diverge', [{ trecho: s.senao.t, texto: 'expected `!`, found `()`', primario: true }],
              [ajuda('try adding a diverging expression, such as `return` or `panic!(..)`'), ajuda('...or use `match` instead of `let...else`')]);
          }
        }
        this.padrao(s.pat, t, 'valor', !s.senao, true, !s.init);
        continue;
      }
      const t = this.expr(s.e, s.ponto ? undefined : UNIT);
      if (!s.ponto && !this.u.unificar(t, UNIT) && this.u.raso(t).k !== 'nunca' && this.u.raso(t).k !== 'erro') {
        // expressão de bloco sem ponto e vírgula que dá valor
        this.erro('E0308', 'mismatched types', [{ trecho: s.e.t, texto: `expected \`()\`, found ${this.desc(t)}`, primario: true }]);
      }
      if (this.u.raso(t).k === 'nunca') diverge = true;
    }
    let r: Tipo;
    if (b.fim) {
      r = corpoDaFn ? this.expr(b.fim, esperado) : this.expr(b.fim, esperado);
      if (diverge && this.u.raso(r).k !== 'nunca') { /* código depois de return: o rustc avisa, não erra */ }
    } else r = diverge ? NUNCA : UNIT;
    this.fechar();
    this.anot.tipos.set(b.id, r);
    return r;
  }

  // ---------------- expressões ----------------

  expr(e: Expr, esp?: Tipo): Tipo {
    const t = this.expr0(e, esp);
    this.anot.tipos.set(e.id, t);
    return t;
  }

  expr0(e: Expr, esp?: Tipo): Tipo {
    switch (e.k) {
      case 'lit': return this.literal(e, esp);
      case 'paren': return this.expr(e.e, esp);
      case 'caminho': return this.caminho(e, e.c, esp);
      case 'un': return this.unario(e, esp);
      case 'ref': {
        const espAlvo = esp && this.u.raso(esp).k === 'ref' ? (this.u.raso(esp) as { alvo: Tipo }).alvo : undefined;
        const t = this.expr(e.e, espAlvo && this.u.raso(espAlvo).k !== 'dyn' && !(this.u.raso(espAlvo).k === 'prim' && (this.u.raso(espAlvo) as { n: string }).n === 'str') && this.u.raso(espAlvo).k !== 'arranjo' ? espAlvo : undefined);
        return ref(t, e.mut);
      }
      case 'bin': return this.binario(e, esp);
      case 'atrib': return this.atribuicao(e);
      case 'chamada': return this.chamada(e, esp);
      case 'metodo': return this.metodo(e, esp);
      case 'campo': return this.campo(e);
      case 'indice': return this.indice(e);
      case 'cast': return this.conversao(e);
      case 'bloco': return this.bloco(e.b, esp);
      case 'se': return this.se(e, esp);
      case 'casar': return this.casar(e, esp);
      case 'enquanto': {
        this.condicao(e.cond, () => {
          this.lacos.push({ rotulo: e.rotulo, ehLoop: false, quebrou: false });
          this.bloco(e.corpo, UNIT);
          this.lacos.pop();
        });
        return UNIT;
      }
      case 'laco': {
        const l: Laco = { rotulo: e.rotulo, ehLoop: true, quebrou: false, quebra: esp ?? this.u.nova() };
        this.lacos.push(l);
        this.bloco(e.corpo, UNIT);
        this.lacos.pop();
        return l.quebrou ? l.quebra! : NUNCA;
      }
      case 'para': return this.para(e);
      case 'quebra': {
        const l = e.rotulo ? [...this.lacos].reverse().find(x => x.rotulo === e.rotulo) : this.lacos[this.lacos.length - 1];
        if (!l) {
          this.erro('E0268', '`break` outside of a loop or labeled block', [{ trecho: e.t, texto: 'cannot `break` outside of a loop or labeled block', primario: true }]);
          return NUNCA;
        }
        l.quebrou = true;
        if (e.valor) {
          if (!l.ehLoop) {
            this.expr(e.valor);
            this.erro('E0571', '`break` with value from a `while` loop', [{ trecho: e.t, texto: 'can only break with a value inside `loop` or breakable block', primario: true }]);
          } else this.exigir(e.valor, l.quebra!);
        } else if (l.ehLoop) this.u.unificar(l.quebra!, UNIT);
        return NUNCA;
      }
      case 'continua':
        if (!this.lacos.length) this.erro('E0268', '`continue` outside of a loop', [{ trecho: e.t, texto: 'cannot `continue` outside of a loop', primario: true }]);
        return NUNCA;
      case 'retorna': {
        const ret = this.fechos.length ? (this.fechos[this.fechos.length - 1].ret ??= this.u.nova()) : this.retorno;
        if (e.valor) this.exigir(e.valor, ret, { k: 'ret', tRet: this.fechos.length ? undefined : this.tRetorno });
        else if (!this.u.unificar(ret, UNIT)) {
          this.erro('E0069', '`return;` in a function whose return type is not `()`', [{ trecho: e.t, texto: 'return type is not `()`', primario: true }]);
        }
        return NUNCA;
      }
      case 'fecho': return this.fecho(e, esp);
      case 'macro': return this.macro(e, esp);
      case 'estrutura': return this.literalDeEstrutura(e, esp);
      case 'tupla': {
        const espItens = esp && this.u.raso(esp).k === 'tupla' ? (this.u.raso(esp) as { itens: Tipo[] }).itens : undefined;
        return { k: 'tupla', itens: e.itens.map((x, i) => this.expr(x, espItens?.[i])) };
      }
      case 'arranjo': {
        const espItem = esp && this.u.raso(esp).k === 'arranjo' ? (this.u.raso(esp) as { item: Tipo }).item : undefined;
        const item = espItem ?? this.u.nova();
        for (const x of e.itens) this.exigir(x, item);
        return { k: 'arranjo', item, n: e.itens.length };
      }
      case 'repeticao': {
        const item = this.expr(e.item);
        this.exigir(e.n, USIZE);
        const n = e.n.k === 'lit' ? Number(e.n.valor) : e.n.k === 'caminho' && this.g.consts.get(e.n.c.seg[0].nome)?.e.k === 'lit' ? Number((this.g.consts.get(e.n.c.seg[0].nome)!.e as { valor: bigint }).valor) : undefined;
        return { k: 'arranjo', item, n };
      }
      case 'intervalo': {
        const item = this.u.nova('int');
        if (e.a) this.exigir(e.a, item);
        if (e.b) this.exigir(e.b, item);
        return adt('Range', item);
      }
      case 'tentar': return this.tentar(e);
    }
  }

  literal(e: Extract<Expr, { k: 'lit' }>, esp?: Tipo): Tipo {
    switch (e.tipo) {
      case 'bool': return BOOL;
      case 'char': return CHAR;
      case 'str': return ref(STR);
      case 'int': {
        if (e.sufixo) return prim(e.sufixo);
        const v = this.u.nova('int');
        if (esp) {
          const r = this.u.raso(esp);
          if (r.k === 'prim' && (INTEIROS.includes(r.n))) this.u.unificar(v, r);
          if (r.k === 'var' && this.u.vars.get(r.id)?.especie !== 'float') this.u.unificar(v, r);
        }
        return v;
      }
      case 'float': {
        if (e.sufixo) return prim(e.sufixo);
        const v = this.u.nova('float');
        if (esp) {
          const r = this.u.raso(esp);
          if (r.k === 'prim' && DECIMAIS.includes(r.n)) this.u.unificar(v, r);
        }
        return v;
      }
    }
  }

  // ---------------- nomes ----------------

  /** O que um caminho de expressão é. Não marca nada como usado. */
  resolver(c: Caminho, _t: Trecho, comoValor: boolean): Resolucao {
    const segs = c.seg;
    const g = this.g;
    if (segs.length === 1) {
      const n = segs[0].nome;
      const l = this.buscar(n);
      if (l) return { k: 'local', local: l };
      const f = g.fns.get(n);
      if (f && !f.dono && !f.std) return { k: 'fn', fn: f };
      const k = g.consts.get(n);
      if (k) { k.usado = true; return { k: 'const', nome: n, valor: k.e, tipo: k.tipo }; }
      const a = g.adts.get(n);
      if (a && !a.std && a.tipo === 'struct') return { k: 'estrutura', adt: a, args: a.genericos.map(() => this.u.nova()) };
      const uso = g.usos.get(n);
      if (uso) {
        uso.usado = true;
        const partes = uso.caminho.split('::');
        if (partes.length === 2 && g.adts.get(partes[0])?.tipo === 'enum') {
          const en = g.adts.get(partes[0])!;
          return { k: 'variante', adt: en, variante: partes[1], args: en.genericos.map(() => this.u.nova()) };
        }
        const sf = g.fns.get(uso.caminho);
        if (sf && sf.std) return { k: 'fn', fn: sf };
      }
      if (n === 'Some' || n === 'None') return { k: 'variante', adt: g.adts.get('Option')!, variante: n, args: [this.u.nova()] };
      if (n === 'Ok' || n === 'Err') return { k: 'variante', adt: g.adts.get('Result')!, variante: n, args: [this.u.nova(), this.u.nova()] };
      if (n === 'drop') return { k: 'fn', fn: g.fns.get('drop')! };
      this.naoAchado(n, segs[0].t, comoValor);
      return { k: 'erro' };
    }
    // Tipo::nome e módulo::nome
    const ultimo = segs[segs.length - 1];
    let prefixo = segs.slice(0, -1).map(s => s.nome);
    const uso = g.usos.get(prefixo[0]);
    if (uso && !g.adts.has(prefixo[0])) { uso.usado = true; prefixo = [...uso.caminho.split('::'), ...prefixo.slice(1)]; }
    else if (uso) uso.usado = true;
    if (prefixo[0] === 'std' || prefixo[0] === 'core') prefixo = prefixo.slice(1);
    if (prefixo[0] === 'crate' || prefixo[0] === 'self' && prefixo.length > 1) prefixo = prefixo.slice(1);
    const nomeDoPrefixo = prefixo.join('::');
    // funções de módulos do std: fs::read_to_string, io::stdin, process::exit
    const doModulo = CAMINHO_DE_FUNCAO[`${nomeDoPrefixo}::${ultimo.nome}`];
    if (doModulo) {
      const f = g.fns.get(doModulo);
      if (f) return { k: 'fn', fn: f };
    }
    const adtDoStd = CAMINHOS_DO_STD[`std::${nomeDoPrefixo}::${ultimo.nome}`];
    if (adtDoStd && g.adts.get(adtDoStd)?.tupla) {
      const a = g.adts.get(adtDoStd)!;
      return { k: 'estrutura', adt: a, args: a.genericos.map(() => this.u.nova()) };
    }
    if (['fs', 'io', 'env', 'process', 'cmp', 'mem', 'fmt', 'collections', 'time'].includes(nomeDoPrefixo)) {
      this.erro('E0425', `cannot find function \`${ultimo.nome}\` in module \`${nomeDoPrefixo}\``, [{ trecho: ultimo.t, texto: 'not found in `' + nomeDoPrefixo + '`', primario: true }]);
      return { k: 'erro' };
    }
    // constantes dos números: i32::MAX
    if ((INTEIROS.includes(nomeDoPrefixo) || DECIMAIS.includes(nomeDoPrefixo)) && ['MAX', 'MIN', 'EPSILON', 'INFINITY', 'NAN'].includes(ultimo.nome)) {
      return { k: 'const', nome: `${nomeDoPrefixo}::${ultimo.nome}`, tipo: prim(nomeDoPrefixo), std: `${nomeDoPrefixo}::${ultimo.nome}` };
    }
    if (nomeDoPrefixo === 'f64::consts' || nomeDoPrefixo === 'f32::consts') {
      return { k: 'const', nome: ultimo.nome, tipo: prim(nomeDoPrefixo.slice(0, 3)), std: `${nomeDoPrefixo}::${ultimo.nome}` };
    }
    // o tipo do prefixo
    const tipoSeg = segs[segs.length - 2];
    const tipoAst: TipoAst = { k: 'caminho', c: { seg: segs.slice(0, -1), t: tipoSeg.t }, t: tipoSeg.t };
    let tipo: Tipo;
    if (prefixo.length === 1 && (INTEIROS.includes(prefixo[0]) || DECIMAIS.includes(prefixo[0]) || ['char', 'str', 'bool'].includes(prefixo[0]))) tipo = prim(prefixo[0]);
    else if (prefixo[0] === 'Self' && this.fn.dono) tipo = this.fn.dono.tipo;
    else {
      const a = g.adts.get(prefixo[prefixo.length - 1]);
      if (!a) {
        const tr = g.tracos.get(prefixo[prefixo.length - 1]);
        if (tr) {
          const m = tr.metodos.get(ultimo.nome);
          if (m) return { k: 'fn', fn: m };
        }
        const candidatos = [...g.adts.keys()].filter(n => !g.adts.get(n)!.std || ['String', 'Vec', 'Option', 'Result', 'Box'].includes(n));
        const p = nomeParecido(prefixo[prefixo.length - 1], candidatos);
        this.erro('E0433', `failed to resolve: use of undeclared type \`${prefixo[prefixo.length - 1]}\``, [{ trecho: tipoSeg.t, texto: p ? `use of undeclared type \`${prefixo[prefixo.length - 1]}\`` : `use of undeclared type \`${prefixo[prefixo.length - 1]}\``, primario: true }],
          p ? [{ nivel: 'help', msg: `a struct with a similar name exists`, trocas: [{ trecho: tipoSeg.t, por: p }] }] : sugestaoDeImportacao(prefixo[prefixo.length - 1], c.t.arq));
        return { k: 'erro' };
      }
      tipo = g.tipoDeAst(tipoAst, this.ps);
    }
    const tr = this.u.raso(tipo);
    if (tr.k === 'adt') {
      const a = g.adts.get(tr.nome)!;
      if (a.tipo === 'enum' && a.variantes?.some(v => v.nome === ultimo.nome)) return { k: 'variante', adt: a, variante: ultimo.nome, args: tr.args };
      if (a.tipo === 'enum' && a.item && 'variantes' in a.item && a.item.variantes.some(v => v.nome === ultimo.nome)) return { k: 'variante', adt: a, variante: ultimo.nome, args: tr.args };
    }
    const m = this.associada(tipo, ultimo.nome);
    if (m) return { k: 'fn', fn: m.fn, inst: m.inst };
    // não achou
    const nomeT = this.nome(tipo);
    if (tr.k === 'adt' && g.adts.get(tr.nome)?.tipo === 'enum') {
      const a = g.adts.get(tr.nome)!;
      const p = nomeParecido(ultimo.nome, (a.variantes ?? []).map(v => v.nome));
      this.erro('E0599', `no variant or associated item named \`${ultimo.nome}\` found for enum \`${a.nome}\` in the current scope`, [
        { trecho: ultimo.t, texto: `variant or associated item not found in \`${a.nome}\``, primario: true },
        ...(a.item && !a.std ? [{ trecho: a.item.tNome.lo ? { ...a.item.t, hi: a.item.tNome.hi } : a.item.tNome, texto: `variant or associated item \`${ultimo.nome}\` not found for this enum` }] : []),
      ], p ? [{ nivel: 'help', msg: 'there is a variant with a similar name', trocas: [{ trecho: ultimo.t, por: p }] }] : []);
      return { k: 'erro' };
    }
    this.erro('E0599', `no function or associated item named \`${ultimo.nome}\` found for ${descreverAdt(tr, g)} \`${nomeT}\` in the current scope`, [
      { trecho: ultimo.t, texto: `function or associated item not found in \`${nomeT}\``, primario: true },
      ...(tr.k === 'adt' && g.adts.get(tr.nome)?.item && !g.adts.get(tr.nome)!.std ? [{ trecho: { ...g.adts.get(tr.nome)!.item!.t, hi: g.adts.get(tr.nome)!.item!.tNome.hi }, texto: `function or associated item \`${ultimo.nome}\` not found for this ${g.adts.get(tr.nome)!.tipo}` }] : []),
    ]);
    return { k: 'erro' };
  }

  /** Função associada (`Tipo::nome`): das impls do tipo e dos traços que ele implementa. */
  associada(tipo: Tipo, nome: string): { fn: InfoFn; inst?: Map<string, Tipo> } | undefined {
    for (const im of this.g.impls) {
      const m = im.metodos.get(nome);
      if (!m) continue;
      const inst = this.casarImpl(im, tipo);
      if (inst) return { fn: m, inst };
    }
    // métodos de traço com corpo padrão (Default::default via derive)
    const tr = this.u.raso(tipo);
    if (nome === 'default' && this.implementa(tipo, 'Default')) {
      return { fn: { nome: 'default', chave: `${chaveDoTipo(tr)}::default`, std: true, genericos: [], vidas: [], params: [], ret: tipo, usado: true } };
    }
    for (const tr2 of this.g.tracos.values()) {
      const m = tr2.metodos.get(nome);
      if (m && this.implementa(tipo, tr2.nome) && !tr2.std) return { fn: m, inst: new Map([['Self', tipo]]) };
    }
    return undefined;
  }

  /** Acha os genéricos de uma impl casando o tipo dela com o de verdade. */
  casarImpl(im: InfoImpl, tipo: Tipo): Map<string, Tipo> | undefined {
    const inst = new Map<string, Tipo>();
    for (const g of im.genericos) inst.set(g.nome, this.u.nova());
    const padrao = substituir(im.alvo, inst);
    const alvoR = this.u.raso(padrao);
    const t = this.u.raso(tipo);
    if (chaveDoTipo(alvoR) !== chaveDoTipo(t)) return undefined;
    if (alvoR.k === 'arranjo' && t.k === 'arranjo' && (alvoR.n === undefined) !== (t.n === undefined)) return undefined;
    if (!this.u.unificar(padrao, tipo)) return undefined;
    return inst;
  }

  naoAchado(n: string, t: Trecho, comoValor: boolean) {
    const candidatos: string[] = [];
    for (const esc of this.escopos) for (const k of esc.keys()) candidatos.push(k);
    const locais = new Set(candidatos);
    for (const [k, f] of this.g.fns) if (!f.dono && !f.std) candidatos.push(k);
    const p = nomeParecido(n, candidatos);
    const filhos: Filho[] = [];
    if (p) {
      filhos.push({ nivel: 'help', msg: locais.has(p) ? 'a local variable with a similar name exists' : 'a function with a similar name exists', trocas: [{ trecho: t, por: p }] });
    }
    this.erro('E0425', `cannot find ${comoValor ? 'value' : 'function'} \`${n}\` in this scope`, [{ trecho: t, texto: p ? '' : 'not found in this scope', primario: true }], filhos);
  }

  marcarUsoDeLocal(l: Local) {
    // fecho: guarda o que ele usa de fora
    for (const f of this.fechos) {
      if (l.fecho !== f.id && l.bloco <= f.base) {
        const cap = this.anot.capturas.get(f.id) ?? new Map();
        if (!cap.has(l)) cap.set(l, 'ler');
        this.anot.capturas.set(f.id, cap);
      }
    }
  }

  caminho(e: Expr, c: Caminho, esp?: Tipo): Tipo {
    const r = this.resolver(c, e.t, true);
    this.anot.caminhos.set(e.id, r);
    switch (r.k) {
      case 'local': this.marcarUsoDeLocal(r.local); return r.local.tipo;
      case 'fn': {
        r.fn.usado = true;
        const { params, ret } = this.instanciar(r.fn, r.inst);
        return { k: 'fn', params, ret, nome: r.fn.chave };
      }
      case 'const': return r.tipo;
      case 'estrutura': {
        if (r.adt.unidade) { r.adt.construida = true; return adt(r.adt.nome, ...r.args); }
        if (r.adt.tupla) {
          r.adt.construida = true;
          const m = new Map(r.adt.genericos.map((g, i) => [g, r.args[i]]));
          return { k: 'fn', params: r.adt.tupla.map(x => substituir(x, m)), ret: adt(r.adt.nome, ...r.args), nome: r.adt.nome };
        }
        this.erro('E0423', `expected value, found struct \`${r.adt.nome}\``, [{ trecho: e.t, texto: `help: use struct literal syntax instead: \`${r.adt.nome} { ${r.adt.campos!.map(cc => `${cc.nome}: val`).join(', ')} }\``, primario: true }]);
        return ERRO;
      }
      case 'variante': {
        const v = r.adt.variantes?.find(x => x.nome === r.variante);
        const tipo = adt(r.adt.nome, ...r.args);
        if (esp) this.u.unificar(tipo, esp);
        if (v) v.construida = true;
        if (v?.tupla) {
          const m = new Map(r.adt.genericos.map((g, i) => [g, r.args[i]]));
          return { k: 'fn', params: v.tupla.map(x => substituir(x, m)), ret: tipo, nome: `${r.adt.nome}::${r.variante}` };
        }
        if (v?.campos) {
          this.erro('E0533', `expected value, found struct variant \`${r.adt.nome}::${r.variante}\``, [{ trecho: e.t, texto: 'not a value', primario: true }]);
          return ERRO;
        }
        return tipo;
      }
      default: return ERRO;
    }
  }

  instanciar(fn: InfoFn, inst?: Map<string, Tipo>): { params: Tipo[]; ret: Tipo; m: Map<string, Tipo> } {
    const m = new Map(inst ?? []);
    for (const gen of fn.genericos) if (!m.has(gen.nome)) m.set(gen.nome, this.u.nova());
    if (fn.dono && !m.has('Self')) m.set('Self', fn.dono.tipo);
    const params = fn.params.map(p => substituir(p, m));
    const ret = substituir(fn.ret, m);
    return { params, ret, m };
  }

  // ---------------- operadores ----------------

  unario(e: Extract<Expr, { k: 'un' }>, esp?: Tipo): Tipo {
    if (e.op === '*') {
      const t = this.expr(e.e);
      const r = this.u.raso(t);
      if (r.k === 'ref') return r.alvo;
      if (r.k === 'adt' && r.nome === 'Box') return r.args[0];
      if (r.k === 'erro') return ERRO;
      this.erro('E0614', `type \`${this.nome(t)}\` cannot be dereferenced`, [{ trecho: e.t, texto: 'can\'t be dereferenced', primario: true }]);
      return ERRO;
    }
    if (e.op === '-') {
      const t = this.expr(e.e, esp);
      const r = this.u.raso(this.derefCopia(t));
      if (r.k === 'prim' && r.n.startsWith('u')) {
        this.erro('E0600', `cannot apply unary operator \`-\` to type \`${r.n}\``, [{ trecho: e.t, texto: 'cannot apply unary operator `-`', primario: true }], [nota('unsigned values cannot be negated')]);
        return ERRO;
      }
      if (r.k === 'var' || ehInteiro(r) || ehDecimal(r) || r.k === 'erro') return this.derefCopia(t);
      this.erro('E0600', `cannot apply unary operator \`-\` to type \`${this.nome(t)}\``, [{ trecho: e.t, texto: 'cannot apply unary operator `-`', primario: true }]);
      return ERRO;
    }
    const t = this.expr(e.e, esp);
    const r = this.u.raso(this.derefCopia(t));
    if (r.k === 'prim' && (r.n === 'bool' || INTEIROS.includes(r.n))) return r;
    if (r.k === 'var' || r.k === 'erro') return this.derefCopia(t);
    this.erro('E0600', `cannot apply unary operator \`!\` to type \`${this.nome(t)}\``, [{ trecho: e.t, texto: 'cannot apply unary operator `!`', primario: true }]);
    return ERRO;
  }

  /** `&i32` entra numa conta como `i32`: os operadores do std estão implementados para as referências também. */
  derefCopia(t: Tipo): Tipo {
    let r = this.u.raso(t);
    while (r.k === 'ref' && this.ehNumerico(r.alvo)) r = this.u.raso(r.alvo);
    return r;
  }

  ehNumerico(t: Tipo): boolean {
    const r = this.u.raso(t);
    if (r.k === 'var') return this.u.vars.get(r.id)!.especie !== 'geral';
    return ehInteiro(r) || ehDecimal(r) || (r.k === 'ref' && this.ehNumerico(r.alvo));
  }

  binario(e: Extract<Expr, { k: 'bin' }>, esp?: Tipo): Tipo {
    const op = e.op;
    if (op === '&&' || op === '||') {
      this.exigir(e.a, BOOL);
      this.exigir(e.b, BOOL);
      return BOOL;
    }
    const ta = this.expr(e.a, ['==', '!=', '<', '>', '<=', '>='].includes(op) ? undefined : esp);
    if (['==', '!=', '<', '>', '<=', '>='].includes(op)) {
      const tb = this.expr(e.b, ta);
      if (this.comparavel(ta, tb)) {
        const traco = op === '==' || op === '!=' ? 'PartialEq' : 'PartialOrd';
        if (!this.implementa(this.u.raso(ta).k === 'ref' ? (this.u.raso(ta) as { alvo: Tipo }).alvo : ta, traco) && this.u.raso(ta).k !== 'erro') {
          this.erroDeOperador(e, ta, tb);
        }
        return BOOL;
      }
      if (this.u.raso(ta).k === 'erro' || this.u.raso(tb).k === 'erro') return BOOL;
      this.relatarDiferenca(e.b, tb, ta, { k: 'outro' });
      return BOOL;
    }
    // String + &str
    const ra = this.u.raso(ta);
    if (op === '+' && ra.k === 'adt' && ra.nome === 'String') {
      const tb = this.expr(e.b, ref(STR));
      if (!this.coagir(e.b, tb, ref(STR))) {
        const rb = this.u.raso(tb);
        const filhos: Filho[] = [];
        if (rb.k === 'adt' && rb.nome === 'String') filhos.push({ nivel: 'help', msg: 'consider borrowing here', trocas: [{ trecho: { arq: e.b.t.arq, lo: e.b.t.lo, hi: e.b.t.lo }, por: '&' }] });
        this.erro('E0308', 'mismatched types', [{ trecho: e.b.t, texto: `expected \`&str\`, found ${this.desc(tb)}`, primario: true }], filhos);
      }
      return STRING;
    }
    const tb = this.expr(e.b, this.ehNumerico(ta) && !['<<', '>>'].includes(op) ? this.derefCopia(ta) : undefined);
    const a = this.derefCopia(ta), b = this.derefCopia(tb);
    if (this.ehNumerico(a) && this.ehNumerico(b)) {
      if (['<<', '>>'].includes(op)) return a;
      if (op === '%' || op === '+' || op === '-' || op === '*' || op === '/' || ((op === '&' || op === '|' || op === '^') && (ehInteiro(this.u.raso(a)) || this.u.raso(a).k === 'var'))) {
        if (this.u.unificar(a, b)) return a;
        this.relatarDiferenca(e.b, b, a, { k: 'outro' });
        this.erro('E0277', `cannot ${VERBO[op] ?? 'apply'} \`${this.nome(b)}\` ${PREPOSICAO[op] ?? 'to'} \`${this.nome(a)}\``, [{ trecho: e.tOp, texto: `no implementation for \`${this.nome(a)} ${op} ${this.nome(b)}\``, primario: true }],
          [ajuda(`the trait \`${TRACO_DO_OP[op] ?? 'Add'}<${this.nome(b)}>\` is not implemented for \`${this.nome(a)}\``)]);
        return a;
      }
    }
    if ((op === '&' || op === '|' || op === '^') && this.u.raso(a).k === 'prim' && (this.u.raso(a) as { n: string }).n === 'bool' && this.u.unificar(b, BOOL)) return BOOL;
    if (this.u.raso(a).k === 'erro' || this.u.raso(b).k === 'erro') return ERRO;
    this.erroDeOperador(e, ta, tb);
    return ERRO;
  }

  comparavel(a: Tipo, b: Tipo): boolean {
    if (this.u.unificar(a, b)) return true;
    const ra = this.u.raso(a), rb = this.u.raso(b);
    const ehStr = (t: Tipo) => { const r = this.u.raso(t); return (r.k === 'adt' && r.nome === 'String') || (r.k === 'ref' && this.u.raso(r.alvo).k === 'prim' && (this.u.raso(r.alvo) as { n: string }).n === 'str') || (r.k === 'prim' && r.n === 'str'); };
    if (ehStr(ra) && ehStr(rb)) return true;
    return false;
  }

  erroDeOperador(e: Extract<Expr, { k: 'bin' }>, ta: Tipo, tb: Tipo) {
    const op = e.op;
    const na = this.nome(ta), nb = this.nome(tb);
    const ra = this.u.resolver(ta);
    if (op === '+' && ra.k === 'ref' && this.u.raso(ra.alvo).k === 'prim' && (this.u.raso(ra.alvo) as { n: string }).n === 'str') {
      this.erro('E0369', `cannot add \`${nb}\` to \`${na}\``, [
        { trecho: e.tOp, texto: '', primario: true },
        { trecho: e.a.t, texto: na },
        { trecho: e.b.t, texto: nb },
        { trecho: e.tOp, texto: '`+` cannot be used to concatenate two `&str` strings' },
      ], [nota('string concatenation requires an owned `String` on the left'),
        { nivel: 'help', msg: 'create an owned `String` from a string reference', trocas: [{ trecho: { arq: e.a.t.arq, lo: e.a.t.hi, hi: e.a.t.hi }, por: '.to_owned()' }] }]);
      return;
    }
    if (['==', '!=', '<', '>', '<=', '>='].includes(op)) {
      this.erro('E0369', `binary operation \`${op}\` cannot be applied to type \`${na}\``, [
        { trecho: e.tOp, texto: '', primario: true },
        { trecho: e.a.t, texto: na },
        { trecho: e.b.t, texto: nb },
      ]);
      return;
    }
    this.erro('E0369', `cannot ${VERBO[op] ?? 'apply'} \`${nb}\` ${PREPOSICAO[op] ?? 'to'} \`${na}\``, [
      { trecho: e.tOp, texto: '', primario: true },
      { trecho: e.a.t, texto: na },
      { trecho: e.b.t, texto: nb },
    ]);
  }

  atribuicao(e: Extract<Expr, { k: 'atrib' }>): Tipo {
    const ta = this.lugar(e.alvo);
    if (e.op === '=') {
      this.exigir(e.valor, ta);
      return UNIT;
    }
    const ra = this.u.raso(ta);
    if (e.op === '+=' && ra.k === 'adt' && ra.nome === 'String') {
      this.exigir(e.valor, ref(STR));
      return UNIT;
    }
    const tb = this.expr(e.valor, this.derefCopia(ta));
    const b = this.derefCopia(tb);
    if (this.ehNumerico(ta) && this.ehNumerico(b)) {
      if (!this.u.unificar(ta, b)) this.relatarDiferenca(e.valor, b, ta, { k: 'outro' });
      return UNIT;
    }
    if (this.u.raso(ta).k === 'erro' || this.u.raso(tb).k === 'erro') return UNIT;
    this.erro('E0368', `binary assignment operation \`${e.op}\` cannot be applied to type \`${this.nome(ta)}\``, [
      { trecho: e.alvo.t, texto: `cannot use \`${e.op}\` on type \`${this.nome(ta)}\``, primario: true },
    ]);
    return UNIT;
  }

  /** O tipo de um lugar que recebe valor: não conta como leitura dos campos. */
  lugar(e: Expr): Tipo {
    if (e.k === 'campo') {
      const t = this.campo(e, true);
      this.anot.tipos.set(e.id, t);
      return t;
    }
    if (e.k === 'paren') return this.lugar(e.e);
    return this.expr(e);
  }

  // ---------------- chamadas ----------------

  temDyn(t: Tipo): boolean {
    const r = this.u.raso(t);
    if (r.k === 'dyn') return true;
    if (r.k === 'adt') return r.args.some(a => this.temDyn(a));
    if (r.k === 'ref') return this.temDyn(r.alvo);
    return false;
  }

  chamada(e: Extract<Expr, { k: 'chamada' }>, esp?: Tipo): Tipo {
    if (e.f.k === 'caminho') {
      const r = this.resolver(e.f.c, e.f.t, false);
      this.anot.caminhos.set(e.f.id, r);
      if (r.k === 'local') this.marcarUsoDeLocal(r.local);
      if (r.k === 'fn') {
        r.fn.usado = true;
        const { params, ret, m } = this.instanciar(r.fn, r.inst);
        this.anot.tipos.set(e.f.id, { k: 'fn', params, ret, nome: r.fn.chave });
        // Box::new(x) onde se espera Box<dyn Traço>: o T é o de x, e a coerção vem depois
        if (esp && r.fn.genericos.length && !this.temDyn(esp)) this.u.unificar(ret, esp);
        this.argumentos(e, r.fn, params, m, e.args, e.f.t, false);
        this.especiaisDeChamada(r.fn, e, m);
        return ret;
      }
      if (r.k === 'variante' || r.k === 'estrutura') {
        const ft = this.caminho(e.f, e.f.c, esp);
        const rf = this.u.raso(ft);
        if (rf.k === 'fn') {
          if (esp) this.u.unificar(rf.ret, esp);
          this.argumentosSimples(e, rf.params, e.args, e.f.t);
          return rf.ret;
        }
        if (rf.k !== 'erro') {
          const nome = r.k === 'variante' ? `${r.adt.nome}::${r.variante}` : r.adt.nome;
          this.erro('E0618', `expected function, found \`${nome}\``, [{ trecho: e.f.t, texto: 'call expression requires function', primario: true }]);
        }
        for (const a of e.args) this.expr(a);
        return ERRO;
      }
      if (r.k === 'erro') { for (const a of e.args) this.expr(a); return ERRO; }
    }
    const tf = this.expr(e.f);
    const rf = this.u.raso(tf);
    if (rf.k === 'fn' || rf.k === 'fecho') {
      this.argumentosSimples(e, rf.params, e.args, e.f.t);
      return rf.ret;
    }
    if (rf.k === 'param') {
      const lim = this.fn.genericos.find(g => g.nome === rf.nome)?.limites.find(l => l.sig);
      if (lim?.sig) { this.argumentosSimples(e, lim.sig.params, e.args, e.f.t); return lim.sig.ret; }
    }
    if (rf.k === 'erro') { for (const a of e.args) this.expr(a); return ERRO; }
    this.erro('E0618', `expected function, found \`${this.nome(tf)}\``, [{ trecho: e.f.t, texto: 'call expression requires function', primario: true }]);
    for (const a of e.args) this.expr(a);
    return ERRO;
  }

  /** Regras do std que a assinatura não diz: `drop(&x)` não faz nada, `exit` não volta. */
  especiaisDeChamada(fn: InfoFn, e: Extract<Expr, { k: 'chamada' }>, m: Map<string, Tipo>) {
    void fn; void e; void m;
  }

  argumentosSimples(e: Expr, params: Tipo[], args: Expr[], tCallee: Trecho) {
    if (params.length !== args.length) {
      this.erroDeAridade(e, undefined, params, args, tCallee, false);
      for (const a of args) this.expr(a);
      return;
    }
    args.forEach((a, i) => this.exigir(a, params[i], { k: 'arg', i, tCallee, metodo: false }));
  }

  argumentos(e: Expr, fn: InfoFn, params: Tipo[], m: Map<string, Tipo>, args: Expr[], tCallee: Trecho, metodo: boolean) {
    if (params.length !== args.length) {
      this.erroDeAridade(e, fn, params, args, tCallee, metodo);
      for (const a of args) this.expr(a);
      return;
    }
    // fechos por último: o tipo do item já está conhecido quando o fecho é visto
    const ordem = args.map((_a, i) => i).sort((x, y) => Number(args[x].k === 'fecho') - Number(args[y].k === 'fecho'));
    for (const i of ordem) {
      const a = args[i];
      const p = params[i];
      const lim = this.limiteDeFecho(fn, p, m);
      if (lim) {
        const ta = this.expr(a, { k: 'fecho', id: -1, params: lim.params, ret: lim.ret });
        const r = this.u.raso(ta);
        if (r.k === 'fecho' || r.k === 'fn') {
          r.params.forEach((x, k) => lim.params[k] && this.u.unificar(x, lim.params[k]));
          this.u.unificar(r.ret, lim.ret);
          this.u.unificar(p, ta);
        }
        continue;
      }
      this.exigir(a, p, { k: 'arg', fn, i, tCallee, metodo });
    }
    // obrigações dos genéricos (T: Display, T: PartialOrd)
    for (const gen of fn.genericos) {
      const t = m.get(gen.nome);
      if (!t) continue;
      // o argumento que traz o genérico: é ele que o rustc sublinha
      const i = fn.item?.params.findIndex(p => nomeia(p.tipo, gen.nome)) ?? -1;
      const tArg = i >= 0 && args[i] ? args[i].t : e.t;
      for (const l of gen.limites) {
        if (l.sig) continue;
        this.obrigacoes.push({ tipo: t, traco: l.traco, t: e.t, chamada: { fn, gen: gen.nome, tCallee, tArg } });
      }
    }
  }

  limiteDeFecho(fn: InfoFn, p: Tipo, m: Map<string, Tipo>): { params: Tipo[]; ret: Tipo } | undefined {
    // o parâmetro é um genérico F: Fn(A) -> B
    for (const gen of fn.genericos) {
      const t = m.get(gen.nome);
      if (!t || this.u.raso(t) !== this.u.raso(p)) continue;
      const lim = gen.limites.find(l => l.sig);
      if (lim?.sig) return { params: lim.sig.params.map(x => substituir(x, m)), ret: substituir(lim.sig.ret, m) };
    }
    return undefined;
  }

  erroDeAridade(e: Expr, fn: InfoFn | undefined, params: Tipo[], args: Expr[], tCallee: Trecho, metodo: boolean) {
    const n = params.length, a = args.length;
    const s = (k: number) => (k === 1 ? '' : 's');
    const oQue = metodo ? 'method' : 'function';
    const filhos: Filho[] = [];
    const tArgs: Trecho = { arq: e.t.arq, lo: tCallee.hi, hi: e.t.hi };
    const it = fn?.item;
    if (a < n) {
      const faltam = params.slice(a);
      const rotulo = faltam.length === 1 ? `argument #${a + 1} of type \`${this.nome(faltam[0])}\` is missing` : `${faltam.length} arguments of type ${faltam.map(x => `\`${this.nome(x)}\``).join(', ').replace(/, ([^,]*)$/, ' and $1')} are missing`;
      if (it && !fn!.std) filhos.push({ nivel: 'note', msg: `${oQue} defined here`, rotulos: [{ trecho: it.tNome, texto: '', primario: true }, ...it.params.slice(a).map(p => ({ trecho: p.t, texto: '' }))] });
      const novos = [...args.map(x => this.g.fontes.get(x.t.arq)!.trecho(x.t)), ...faltam.map(x => `/* ${this.nome(x)} */`)];
      filhos.push({ nivel: 'help', msg: faltam.length === 1 ? 'provide the argument' : 'provide the arguments', trocas: [{ trecho: tArgs, por: `(${novos.join(', ')})` }] });
      this.erro('E0061', `this ${oQue} takes ${n} argument${s(n)} but ${a} argument${s(a)} ${a === 1 ? 'was' : 'were'} supplied`, [
        { trecho: tCallee, texto: '', primario: true },
        { trecho: tArgs, texto: rotulo },
      ], filhos);
      return;
    }
    const extras = args.slice(n);
    const rotulos: Rotulo[] = [{ trecho: tCallee, texto: '', primario: true }];
    for (const [k, x] of extras.entries()) {
      const tx = this.expr(x);
      rotulos.push({ trecho: x.t, texto: `unexpected argument #${n + k + 1} of type ${tipoDescrito(tx, this.u).replace(/^integer$/, '`{integer}`').replace(/^floating-point number$/, '`{float}`')}` });
    }
    if (it && !fn!.std) filhos.push({ nivel: 'note', msg: `${oQue} defined here`, rotulos: [{ trecho: it.tNome, texto: '', primario: true }] });
    const fonte = this.g.fontes.get(e.t.arq)!;
    const primeiroExtra = extras[0];
    const anterior = args[n - 1];
    const tirar: Trecho = anterior ? { arq: e.t.arq, lo: anterior.t.hi, hi: extras[extras.length - 1].t.hi } : { arq: e.t.arq, lo: primeiroExtra.t.lo, hi: extras[extras.length - 1].t.hi };
    void fonte;
    filhos.push({ nivel: 'help', msg: extras.length === 1 ? 'remove the extra argument' : 'remove the extra arguments', trocas: [{ trecho: tirar, por: '' }] });
    this.erro('E0061', `this ${oQue} takes ${n} argument${s(n)} but ${a} argument${s(a)} ${a === 1 ? 'was' : 'were'} supplied`, rotulos, filhos);
  }

  // ---------------- métodos ----------------

  /** Os passos do autoderef: `&&Vec<T>` → `&Vec<T>` → `Vec<T>` → `[T]`. */
  passosDeDeref(t: Tipo): Tipo[] {
    const passos: Tipo[] = [];
    let x: Tipo | undefined = t;
    for (let i = 0; i < 6 && x; i++) {
      passos.push(x);
      x = this.derefUmPasso(x);
    }
    return passos;
  }

  /** Acha o método: nas impls do tipo de cada passo, depois nos traços. */
  acharMetodo(t: Tipo, nome: string): { fn: InfoFn; derefs: number; inst: Map<string, Tipo>; tipo: Tipo; dinamico?: string } | undefined {
    const passos = this.passosDeDeref(t);
    for (let d = 0; d < passos.length; d++) {
      const p = this.u.raso(passos[d]);
      if (p.k === 'ref' && d < passos.length - 1) {
        // método definido para &T? só os de traço implementados para referências — não há no simulador
        continue;
      }
      // inerentes primeiro
      for (const im of this.g.impls) {
        if (im.traco) continue;
        const m = im.metodos.get(nome);
        if (!m) continue;
        const inst = this.casarImpl(im, p);
        if (inst) return { fn: m, derefs: d, inst, tipo: p };
      }
      // traços implementados para o tipo
      for (const im of this.g.impls) {
        if (!im.traco) continue;
        const m = im.metodos.get(nome);
        if (!m) continue;
        const inst = this.casarImpl(im, p);
        if (inst) { const tr = this.g.tracos.get(im.traco); if (tr) tr.usado = true; return { fn: m, derefs: d, inst, tipo: p }; }
      }
      // métodos padrão de traços do programa implementados pelo tipo
      for (const tr of this.g.tracos.values()) {
        if (tr.std) continue;
        const m = tr.metodos.get(nome);
        if (!m) continue;
        if (p.k === 'dyn' && p.traco === tr.nome) return { fn: m, derefs: d, inst: new Map([['Self', p]]), tipo: p, dinamico: tr.nome };
        if (p.k === 'param' && (p.limites.includes(tr.nome) || this.fn.genericos.find(g => g.nome === p.nome)?.limites.some(l => l.traco === tr.nome || this.g.tracos.get(l.traco)?.supers.includes(tr.nome)))) return { fn: m, derefs: d, inst: new Map([['Self', p]]), tipo: p, dinamico: tr.nome };
        if (p.k === 'adt' && this.implementa(p, tr.nome) && m.item?.corpo) return { fn: m, derefs: d, inst: new Map([['Self', p]]), tipo: p };
      }
      // métodos dos traços do std: clone, to_string, eq, cmp, fmt
      const doStd = this.metodoDeTracoDoStd(p, nome);
      if (doStd) return { fn: doStd, derefs: d, inst: new Map([['Self', p]]), tipo: p };
    }
    return undefined;
  }

  metodoDeTracoDoStd(p: Tipo, nome: string): InfoFn | undefined {
    const tracos: Record<string, string> = { clone: 'Clone', to_string: 'ToString', eq: 'PartialEq', ne: 'PartialEq', cmp: 'Ord', partial_cmp: 'PartialOrd', max: 'Ord', min: 'Ord' };
    const traco = tracos[nome];
    if (!traco) return undefined;
    if (p.k === 'ref' && nome !== 'clone') return undefined;
    if (!this.implementa(p, traco)) return undefined;
    if (traco === 'Ord' && (nome === 'max' || nome === 'min') && !(ehInteiro(p) || ehDecimal(p) || p.k === 'var' || (p.k === 'prim' && p.n === 'char'))) {
      if (!this.implementa(p, 'Ord')) return undefined;
    }
    const chave = `${chaveDoTipo(p)}::${nome}`;
    const ret: Tipo = nome === 'clone' ? p : nome === 'to_string' ? STRING : nome === 'cmp' ? adt('Ordering') : nome === 'partial_cmp' ? opcao(adt('Ordering')) : nome === 'max' || nome === 'min' ? p : BOOL;
    const params: Tipo[] = nome === 'eq' || nome === 'ne' || nome === 'cmp' || nome === 'partial_cmp' ? [ref(p)] : nome === 'max' || nome === 'min' ? [p] : [];
    return { nome, chave, std: true, genericos: [], vidas: [], eu: nome === 'max' || nome === 'min' ? 'val' : 'ref', params, ret, usado: true, dono: { tipo: p, traco } };
  }

  metodo(e: Extract<Expr, { k: 'metodo' }>, esp?: Tipo): Tipo {
    const tr = this.expr(e.rec);
    const rr = this.u.raso(tr);
    if (rr.k === 'erro') { for (const a of e.args) this.expr(a); return ERRO; }
    if (rr.k === 'var' && this.u.vars.get(rr.id)!.especie === 'geral') {
      this.erro('E0282', 'type annotations needed', [{ trecho: e.rec.t, texto: 'type must be known at this point', primario: true }]);
      for (const a of e.args) this.expr(a);
      return ERRO;
    }
    // iteradores: sum, collect, cloned e copied têm o resultado pelo que se espera
    const especial = this.metodoEspecial(e, tr, esp);
    if (especial) return especial;
    const achado = this.acharMetodo(tr, e.nome);
    if (!achado) {
      this.metodoNaoAchado(e, tr);
      for (const a of e.args) this.expr(a);
      return ERRO;
    }
    const fn = achado.fn;
    fn.usado = true;
    const { params, ret, m } = this.instanciar(fn, achado.inst);
    // turbofish: parse::<i32>()
    if (e.turbo) {
      const proprios = fn.genericos.filter(g => !(fn.dono?.impl?.genericos ?? []).some(x => x.nome === g.nome) && !g.nome.startsWith('impl#'));
      e.turbo.forEach((t, i) => { const g = proprios[i]; if (g) this.u.unificar(m.get(g.nome)!, this.g.tipoDeAst(t, this.ps)); });
    }
    // o retorno que o std ajusta depois (as_deref, cloned) não se casa com o esperado antes do ajuste
    if (esp && fn.genericos.length && !AJUSTADOS_DEPOIS.has(fn.chave)) this.u.unificar(ret, esp);
    let autoref: 'ref' | 'mut' | undefined;
    const passo = this.passosDeDeref(tr)[achado.derefs];
    const passoR = this.u.raso(passo);
    if (fn.eu === 'ref' || fn.eu === 'mut') {
      if (!(passoR.k === 'ref' && achado.derefs === 0 && (this.u.raso(passoR.alvo) === this.u.raso(achado.tipo)))) autoref = fn.eu;
    }
    // a conta do recebedor: depois dos derefs, com o & que o rustc pôs
    const derefs = achado.derefs;
    if ((fn.eu === 'ref' || fn.eu === 'mut') && passoR.k === 'ref') { autoref = undefined; }
    if (fn.eu === 'val' && passoR.k === 'ref' && !this.g.tracosDe.ehCopy(passoR)) { /* mover de trás de uma referência: o verificador acusa */ }
    const alvo: AlvoDoMetodo = { fn, derefs, autoref, tipoDoRecebedor: achado.tipo, dinamico: achado.dinamico };
    this.anot.metodos.set(e.id, alvo);
    void derefs;
    this.argumentos(e, fn, params, m, e.args, e.tNome, true);
    if (fn.chave === 'str::parse') this.obrigacoes.push({ tipo: ret, traco: 'FromStr', t: e.tNome });
    return this.ajustarRetornoDoStd(fn, ret, m, e);
  }

  /** `parse::<f64>` devolve `ParseFloatError`, e não `ParseIntError`. */
  ajustarRetornoDoStd(fn: InfoFn, ret: Tipo, m: Map<string, Tipo>, e: Expr): Tipo {
    if (fn.chave === 'Option::as_deref') {
      // o alvo do Deref: String vira &str, Vec<T> vira &[T], Box<T> vira &T
      const t = this.u.raso(m.get('T') ?? ERRO);
      if (t.k === 'adt' && t.nome === 'String') return opcao(ref(STR));
      if (t.k === 'adt' && t.nome === 'Vec') return opcao(ref({ k: 'arranjo', item: t.args[0] }));
      if (t.k === 'adt' && t.nome === 'Box') return opcao(ref(t.args[0]));
      return ret;
    }
    if (fn.chave === 'Option::cloned' || fn.chave === 'Option::copied') {
      const t = this.u.raso(m.get('T') ?? ERRO);
      return opcao(t.k === 'ref' ? t.alvo : t);
    }
    if (fn.chave === 'str::parse') {
      const f = m.get('F')!;
      const errTipo = this.u.nova();
      const r = resultado(f, errTipo);
      const lista = (this.anot as unknown as { parses?: { e: Expr; f: Tipo; erro: Tipo }[] });
      (lista.parses ??= []).push({ e, f, erro: errTipo });
      return r;
    }
    return ret;
  }

  /** As conversões `From` do std que a vereda usa: texto para String, e número para um maior que o comporta sem perda. */
  converteCom(de: Tipo, para: Tipo): boolean {
    const d = this.u.raso(de), a = this.u.raso(para);
    const ehStr = (t: Tipo) => t.k === 'ref' && this.u.raso(t.alvo).k === 'prim' && (this.u.raso(t.alvo) as { n: string }).n === 'str';
    if (a.k === 'adt' && a.nome === 'String') return ehStr(d) || (d.k === 'adt' && d.nome === 'String') || (d.k === 'prim' && d.n === 'char') || (d.k === 'ref' && this.u.raso(d.alvo).k === 'adt' && (this.u.raso(d.alvo) as { nome: string }).nome === 'String');
    if (a.k === 'adt' && a.nome === 'Box' && ehStr(d)) return true;
    if (a.k === 'prim' && d.k === 'prim') {
      const bits = (n: string) => (n === 'isize' || n === 'usize' ? 64 : Number(n.slice(1)));
      if (INTEIROS.includes(a.n) && INTEIROS.includes(d.n)) {
        const sa = a.n.startsWith('i'), sd = d.n.startsWith('i');
        if (a.n.endsWith('size') || d.n.endsWith('size')) return a.n === d.n || (d.n === 'u8' && a.n.endsWith('size')) || (d.n === 'u16' && a.n === 'usize') || (d.n === 'i8' && a.n === 'isize') || (d.n === 'i16' && a.n === 'isize');
        if (sa === sd) return bits(a.n) >= bits(d.n);
        return sa && !sd && bits(a.n) > bits(d.n);
      }
      if (DECIMAIS.includes(a.n)) {
        if (a.n === 'f64') return d.n === 'f32' || ['i8', 'i16', 'i32', 'u8', 'u16', 'u32'].includes(d.n);
        return ['i8', 'i16', 'u8', 'u16'].includes(d.n);
      }
      if (a.n === 'u32' && d.n === 'char') return true;
      if (a.n === 'char' && d.n === 'u8') return true;
    }
    return false;
  }

  acharMetodoProprio(tr: Tipo, nome: string): boolean {
    for (const p of this.passosDeDeref(tr)) {
      const r = this.u.raso(p);
      if (r.k === 'adt' && this.g.impls.some(i => !i.std && this.u.raso(i.alvo).k === 'adt' && (this.u.raso(i.alvo) as { nome: string }).nome === r.nome && i.metodos.has(nome))) return true;
    }
    return false;
  }

  metodoEspecial(e: Extract<Expr, { k: 'metodo' }>, tr: Tipo, esp?: Tipo): Tipo | undefined {
    const passos = this.passosDeDeref(tr).map(p => this.u.raso(p));
    const it = passos.find(p => p.k === 'adt' && p.nome === 'Iter') as { args: Tipo[] } | undefined;
    const registrar = (chave: string, ret: Tipo, derefs = 0) => {
      const fn: InfoFn = { nome: e.nome, chave, std: true, genericos: [], vidas: [], eu: 'val', params: [], ret, usado: true };
      this.anot.metodos.set(e.id, { fn, derefs, tipoDoRecebedor: tr });
      for (const a of e.args) this.expr(a);
      return ret;
    };
    // into(): o destino sai do que se espera, como no rustc
    if (e.nome === 'into' && e.args.length === 0 && !this.acharMetodoProprio(tr, 'into')) {
      const origem = passos[0];
      const alvo = esp ? this.u.raso(esp) : undefined;
      if (!alvo || alvo.k === 'var' && this.u.vars.get(alvo.id)!.especie === 'geral') {
        this.erro('E0282', 'type annotations needed', [{ trecho: e.tNome, texto: 'cannot infer type', primario: true }]);
        return registrar('Conv::into', ERRO);
      }
      if (this.converteCom(origem, alvo)) return registrar('Conv::into', alvo);
      this.u.unificar(alvo, origem);
      if (this.u.raso(alvo) === this.u.raso(origem) || nomeDoTipo(alvo, this.u) === nomeDoTipo(origem, this.u)) return registrar('Conv::into', alvo);
      this.erro('E0277', `the trait bound \`${nomeDoTipo(alvo, this.u)}: From<${nomeDoTipo(origem, this.u)}>\` is not satisfied`, [{ trecho: e.tNome, texto: `the trait \`From<${nomeDoTipo(origem, this.u)}>\` is not implemented for \`${nomeDoTipo(alvo, this.u)}\``, primario: true }],
        [{ nivel: 'note', msg: `required for \`${nomeDoTipo(origem, this.u)}\` to implement \`Into<${nomeDoTipo(alvo, this.u)}>\`` }]);
      return registrar('Conv::into', ERRO);
    }
    if (it && (e.nome === 'sum' || e.nome === 'product')) {
      const item = this.u.raso(it.args[0]);
      const base = item.k === 'ref' ? item.alvo : item;
      let s: Tipo = this.u.nova();
      if (e.turbo?.[0]) s = this.g.tipoDeAst(e.turbo[0], this.ps);
      else if (esp) s = esp;
      if (this.ehNumerico(base)) this.u.unificar(s, base);
      const rs = this.u.raso(s);
      if (rs.k === 'var' && this.u.vars.get(rs.id)!.especie === 'geral') {
        this.erro('E0283', 'type annotations needed', [{ trecho: e.tNome, texto: `cannot infer type of the type parameter \`S\` declared on the method \`${e.nome}\``, primario: true }],
          [{ nivel: 'help', msg: 'consider specifying the generic argument', trocas: [{ trecho: { arq: e.tNome.arq, lo: e.tNome.hi, hi: e.tNome.hi }, por: '::<S>' }] }]);
        return registrar(`Iter::${e.nome}`, ERRO);
      }
      return registrar(`Iter::${e.nome}`, s);
    }
    if (it && e.nome === 'collect') {
      let c: Tipo = this.u.nova();
      if (e.turbo?.[0]) c = this.g.tipoDeAst(e.turbo[0], this.ps);
      else if (esp) c = esp;
      const rc = this.u.raso(c);
      const item = this.u.raso(it.args[0]);
      if (rc.k === 'adt') {
        if (rc.nome === 'Vec' || rc.nome === 'HashSet') this.u.unificar(rc.args[0], item);
        else if (rc.nome === 'String') { /* char, &str ou String */ }
        else if ((rc.nome === 'HashMap' || rc.nome === 'BTreeMap') && item.k === 'tupla') { this.u.unificar(rc.args[0], item.itens[0]); this.u.unificar(rc.args[1], item.itens[1]); }
        else if (rc.nome === 'Result' && this.u.raso(item).k === 'adt' && (this.u.raso(item) as { nome: string }).nome === 'Result') {
          const ir = this.u.raso(item) as { args: Tipo[] };
          const dentro = this.u.raso(rc.args[0]);
          if (dentro.k === 'adt' && dentro.nome === 'Vec') this.u.unificar(dentro.args[0], ir.args[0]);
          this.u.unificar(rc.args[1], ir.args[1]);
        }
      } else if (rc.k === 'var') {
        this.erro('E0282', 'type annotations needed', [{ trecho: e.tNome, texto: 'cannot infer type of the type parameter `B` declared on the method `collect`', primario: true }],
          [{ nivel: 'help', msg: 'consider specifying the generic argument', trocas: [{ trecho: { arq: e.tNome.arq, lo: e.tNome.hi, hi: e.tNome.hi }, por: '::<Vec<_>>' }] }]);
        return registrar('Iter::collect', ERRO);
      }
      return registrar('Iter::collect', c);
    }
    if (it && (e.nome === 'cloned' || e.nome === 'copied')) {
      const item = this.u.raso(it.args[0]);
      const base = item.k === 'ref' ? item.alvo : item;
      return registrar(`Iter::${e.nome}`, adt('Iter', base));
    }
    // iterar sobre o que não é iterador: ranges e .iter() de arranjos
    const r0 = passos[0];
    if (r0.k === 'adt' && r0.nome === 'Range' && ITERADOR.has(e.nome)) {
      // range é iterador de verdade
      const trIter = adt('Iter', r0.args[0]);
      const achado = this.acharMetodo(trIter, e.nome);
      if (achado) {
        const { params, ret, m } = this.instanciar(achado.fn, achado.inst);
        if (esp && achado.fn.genericos.length) this.u.unificar(ret, esp);
        this.anot.metodos.set(e.id, { fn: achado.fn, derefs: 0, tipoDoRecebedor: r0 });
        this.argumentos(e, achado.fn, params, m, e.args, e.tNome, true);
        return ret;
      }
      if (e.nome === 'sum' || e.nome === 'collect' || e.nome === 'product') {
        const tmp = { ...e, rec: e.rec } as typeof e;
        void tmp;
        let s: Tipo = this.u.nova();
        if (e.turbo?.[0]) s = this.g.tipoDeAst(e.turbo[0], this.ps); else if (esp) s = esp;
        if (e.nome !== 'collect') this.u.unificar(s, r0.args[0]);
        else { const rs = this.u.raso(s); if (rs.k === 'adt' && rs.nome === 'Vec') this.u.unificar(rs.args[0], r0.args[0]); }
        return registrar(`Iter::${e.nome}`, s);
      }
    }
    return undefined;
  }

  metodoNaoAchado(e: Extract<Expr, { k: 'metodo' }>, tr: Tipo) {
    const t = this.u.resolver(tr);
    const base = (() => { let x = t; while (x.k === 'ref') x = x.alvo; return x; })();
    const nomeT = this.nome(t);
    const tipoDe = descreverAdt(t.k === 'ref' ? t : base, this.g);
    const rotulos: Rotulo[] = [{ trecho: e.tNome, texto: `method not found in \`${nomeT}\``, primario: true }];
    const filhos: Filho[] = [];
    // campo com o mesmo nome
    if (base.k === 'adt') {
      const a = this.g.adts.get(base.nome);
      if (a?.campos?.some(c => c.nome === e.nome)) {
        rotulos[0].texto = 'field, not a method';
      }
      if (a && !a.std && a.item) rotulos.unshift({ trecho: { ...a.item.t, hi: a.item.tNome.hi }, texto: `method \`${e.nome}\` not found for this ${a.tipo}` });
    }
    // o método existe no std e só o simulador não tem: não é erro do programa
    for (const p of this.passosDeDeref(t)) {
      const cab = cabecaDoTipo(this.nome(p));
      if (MEMBROS_REAIS[cab]?.includes(e.nome)) {
        throw new ErroForaRust(`[simulador] O método ${e.nome} de ${cab} existe no Rust, mas não faz parte deste simulador.`);
      }
    }
    // nome parecido
    const nomes = new Set<string>();
    for (const p of this.passosDeDeref(t)) {
      for (const im of this.g.impls) if (this.casarImpl(im, p)) for (const k of im.metodos.keys()) nomes.add(k);
    }
    const parecido = nomeParecido(e.nome, [...nomes]);
    if (parecido) {
      const im = this.acharMetodo(t, parecido);
      const ehAssoc = im && !im.fn.eu;
      if (!ehAssoc) {
        // com a sugestão, o rustc tira o rótulo de "not found" e deixa só o sublinhado
        rotulos[rotulos.length - 1].texto = '';
        filhos.push({ nivel: 'help', msg: `there is a method \`${parecido}\` with a similar name`, trocas: [{ trecho: e.tNome, por: parecido }] });
      }
    } else if (base.k === 'adt') {
      // método de um traço que o tipo não implementa: o rustc nomeia o traço
      const candidatos = [...this.g.tracos.values()].filter(tr => tr.metodos.has(e.nome)).map(tr => tr.nome);
      if (candidatos.length) {
        filhos.push({ nivel: 'help', msg: 'items from traits can only be used if the trait is implemented and in scope' });
        filhos.push({ nivel: 'note', msg: `the following trait defines an item \`${e.nome}\`, perhaps you need to implement it:\n${candidatos.map((c, i) => `candidate #${i + 1}: \`${c}\``).join('\n')}` });
      }
    }
    this.erro('E0599', `no method named \`${e.nome}\` found for ${tipoDe} \`${nomeT}\` in the current scope`, rotulos, filhos);
  }

  // ---------------- campos e índices ----------------

  campo(e: Extract<Expr, { k: 'campo' }>, escrita = false): Tipo {
    const t = this.expr(e.e);
    const passos = this.passosDeDeref(t);
    for (let d = 0; d < passos.length; d++) {
      const p = this.u.raso(passos[d]);
      if (p.k === 'tupla' && /^\d+$/.test(e.nome)) {
        const i = Number(e.nome);
        if (i < p.itens.length) { this.anot.campos.set(e.id, { derefs: d, indice: i }); return p.itens[i]; }
      }
      if (p.k === 'adt') {
        const a = this.g.adts.get(p.nome);
        if (!a || a.std) continue;
        const m = new Map(a.genericos.map((g, i) => [g, p.args[i]]));
        if (a.campos) {
          const i = a.campos.findIndex(c => c.nome === e.nome);
          if (i >= 0) {
            if (!escrita) a.lidos.add(e.nome);
            this.anot.campos.set(e.id, { adt: a, derefs: d, indice: i });
            return substituir(a.campos[i].tipo, m);
          }
        }
        if (a.tupla && /^\d+$/.test(e.nome) && Number(e.nome) < a.tupla.length) {
          if (!escrita) a.lidos.add(e.nome);
          this.anot.campos.set(e.id, { adt: a, derefs: d, indice: Number(e.nome) });
          return substituir(a.tupla[Number(e.nome)], m);
        }
      }
    }
    const r = this.u.raso(t);
    if (r.k === 'erro') return ERRO;
    let base = this.u.resolver(t);
    while (base.k === 'ref') base = base.alvo;
    const nomeT = this.nome(base);
    const a = base.k === 'adt' ? this.g.adts.get(base.nome) : undefined;
    const filhos: Filho[] = [];
    if (a?.campos && !a.std) {
      const p = nomeParecido(e.nome, a.campos.map(c => c.nome));
      if (p) filhos.push({ nivel: 'help', msg: 'a field with a similar name exists', trocas: [{ trecho: e.tNome, por: p }] });
      else filhos.push(nota(`available fields are: ${a.campos.filter(c => c.nome !== e.nome).map(c => `\`${c.nome}\``).join(', ')}`));
    }
    const metodo = this.acharMetodo(t, e.nome);
    if (metodo) {
      this.erro('E0615', `attempted to take value of method \`${e.nome}\` on type \`${this.nome(t)}\``, [{ trecho: e.tNome, texto: 'method, not a field', primario: true }],
        [{ nivel: 'help', msg: 'use parentheses to call the method', trocas: [{ trecho: { arq: e.tNome.arq, lo: e.tNome.hi, hi: e.tNome.hi }, por: '()' }] }]);
      return ERRO;
    }
    this.erro(base.k === 'prim' ? 'E0610' : 'E0609', base.k === 'prim' ? `\`${nomeT}\` is a primitive type and therefore doesn't have fields` : `no field \`${e.nome}\` on type \`${this.nome(t)}\``,
      [{ trecho: e.tNome, texto: base.k === 'prim' ? '' : 'unknown field', primario: true }], filhos);
    return ERRO;
  }

  indice(e: Extract<Expr, { k: 'indice' }>): Tipo {
    const t = this.expr(e.e);
    const ti = this.expr(e.i);
    const ri = this.u.raso(ti);
    const ehRange = ri.k === 'adt' && ri.nome === 'Range';
    for (const p0 of this.passosDeDeref(t)) {
      const p = this.u.raso(p0);
      if ((p.k === 'adt' && p.nome === 'Vec') || p.k === 'arranjo') {
        const item = p.k === 'adt' ? p.args[0] : p.item;
        if (ehRange) { this.u.unificar(ri.args[0], USIZE); return { k: 'arranjo', item }; }
        if (this.u.unificar(ti, USIZE)) return item;
        const nomeT = p.k === 'adt' ? `[${this.nome(item)}]` : this.nome(p);
        this.erro('E0277', `the type \`${nomeT}\` cannot be indexed by \`${this.nome(ti)}\``, [{ trecho: e.i.t, texto: 'slice indices are of type `usize` or ranges of `usize`', primario: true }],
          [ajuda(`the trait \`SliceIndex<[${this.nome(item)}]>\` is not implemented for \`${this.nome(ti)}\``),
            ajuda(`the trait \`SliceIndex<[${this.nome(item)}]>\` is implemented for \`usize\``),
            ajuda(`for that trait implementation, expected \`usize\`, found \`${this.nome(ti)}\``),
            nota(`required for \`${p.k === 'adt' ? `Vec<${this.nome(item)}>` : this.nome(p)}\` to implement \`Index<${this.nome(ti)}>\``)]);
        return item;
      }
      if ((p.k === 'adt' && p.nome === 'String') || (p.k === 'prim' && p.n === 'str')) {
        if (ehRange) { this.u.unificar(ri.args[0], USIZE); return STR; }
        this.erro('E0277', `the type \`str\` cannot be indexed by \`${this.nome(ti)}\``, [{ trecho: e.i.t, texto: 'string indices are ranges of `usize`', primario: true }],
          [ajuda(`the trait \`SliceIndex<str>\` is not implemented for \`${this.nome(ti)}\``), nota('you can use `.chars().nth()` or `.bytes().nth()`\nfor more information, see chapter 8 in The Book: <https://doc.rust-lang.org/book/ch08-02-strings.html#indexing-into-strings>')]);
        return ERRO;
      }
      if (p.k === 'adt' && (p.nome === 'HashMap' || p.nome === 'BTreeMap')) {
        const rk = this.u.raso(ti);
        if (rk.k === 'ref') this.u.unificar(rk.alvo, p.args[0]); else this.coagir(e.i, ti, ref(p.args[0]));
        return p.args[1];
      }
    }
    if (this.u.raso(t).k === 'erro') return ERRO;
    this.erro('E0608', `cannot index into a value of type \`${this.nome(t)}\``, [{ trecho: e.t, texto: '', primario: true }]);
    return ERRO;
  }

  conversao(e: Extract<Expr, { k: 'cast' }>): Tipo {
    const destino = this.g.tipoDeAst(e.tipo, this.ps);
    const t = this.expr(e.e, this.ehNumerico(destino) ? undefined : undefined);
    const o = this.u.raso(this.derefCopia(t));
    const d = this.u.raso(destino);
    const num = (x: Tipo) => ehInteiro(x) || ehDecimal(x) || x.k === 'var';
    if (num(o) && num(d)) return destino;
    if (o.k === 'prim' && (o.n === 'bool' || o.n === 'char') && ehInteiro(d)) return destino;
    if (o.k === 'prim' && o.n === 'u8' && d.k === 'prim' && d.n === 'char') return destino;
    if (o.k === 'erro') return destino;
    this.erro('E0605', `non-primitive cast: \`${this.nome(t)}\` as \`${this.nome(destino)}\``, [{ trecho: e.t, texto: 'an `as` expression can only be used to convert between primitive types or to coerce to a specific trait object', primario: true }]);
    return destino;
  }

  tentar(e: Extract<Expr, { k: 'tentar' }>): Tipo {
    const t = this.expr(e.e);
    const r = this.u.raso(t);
    const ret = this.u.raso(this.fechos.length ? (this.fechos[this.fechos.length - 1].ret ??= this.u.nova()) : this.retorno);
    if (r.k === 'adt' && r.nome === 'Result') {
      if (ret.k === 'adt' && ret.nome === 'Result') {
        const de = this.u.raso(r.args[1]), para = this.u.raso(ret.args[1]);
        if (!this.u.unificar(de, para)) {
          const ehBoxDyn = para.k === 'adt' && para.nome === 'Box' && this.u.raso(para.args[0]).k === 'dyn';
          if (!(ehBoxDyn && this.implementa(de, 'Error'))) {
            this.erro('E0277', `\`?\` couldn't convert the error to \`${this.nome(para)}\``, [{ trecho: { arq: e.t.arq, lo: e.t.hi - 1, hi: e.t.hi }, texto: `the trait \`From<${this.nome(de)}>\` is not implemented for \`${this.nome(para)}\``, primario: true }],
              [nota('the question mark operation (`?`) implicitly performs a conversion on the error value using the `From` trait')]);
          }
        }
        return r.args[0];
      }
      if (ret.k === 'var') { this.u.unificar(ret, resultado(this.u.nova(), r.args[1])); return r.args[0]; }
      this.erroDeTentar(e, t);
      return r.args[0];
    }
    if (r.k === 'adt' && r.nome === 'Option') {
      if (ret.k === 'adt' && ret.nome === 'Option') return r.args[0];
      if (ret.k === 'var') { this.u.unificar(ret, opcao(this.u.nova())); return r.args[0]; }
      this.erroDeTentar(e, t);
      return r.args[0];
    }
    if (r.k === 'erro') return ERRO;
    this.erro('E0277', `the \`?\` operator can only be applied to values that implement \`Try\``, [{ trecho: e.t, texto: `the \`?\` operator cannot be applied to type \`${this.nome(t)}\``, primario: true }],
      [ajuda(`the trait \`Try\` is not implemented for \`${this.nome(t)}\``)]);
    return ERRO;
  }

  erroDeTentar(e: Extract<Expr, { k: 'tentar' }>, t: Tipo) {
    const it = this.fn.item!;
    const r = this.u.raso(t) as { nome: string };
    this.erro('E0277', `the \`?\` operator can only be used in a function that returns \`Result\` or \`Option\` (or another type that implements \`FromResidual\`)`, [
      { trecho: it.corpo ? { arq: it.t.arq, lo: it.t.lo, hi: it.corpo.t.hi } : it.t, texto: 'this function should return `Result` or `Option` to accept `?`' },
      { trecho: { arq: e.t.arq, lo: e.t.hi - 1, hi: e.t.hi }, texto: 'cannot use the `?` operator in a function that returns `()`', primario: true },
    ], [{ nivel: 'help', msg: 'consider adding return type', trocas: [] }]);
    void r;
  }

  // ---------------- controle ----------------

  condicao(c: Condicao, dentro: () => void) {
    if ('k' in c && c.k === 'let' && 'pat' in c) {
      const t = this.expr(c.e);
      this.abrir();
      this.padrao(c.pat, t, 'valor', false, true);
      dentro();
      this.fechar();
      return;
    }
    this.exigir(c as Expr, BOOL);
    dentro();
  }

  se(e: Extract<Expr, { k: 'se' }>, esp?: Tipo): Tipo {
    let te: Tipo = UNIT;
    this.condicao(e.cond, () => { te = this.bloco(e.entao, e.senao ? esp : UNIT); });
    if (!e.senao) {
      if (!this.u.unificar(te, UNIT) && this.u.raso(te).k !== 'nunca' && this.u.raso(te).k !== 'erro') {
        const fim = e.entao.fim;
        this.erro('E0317', '`if` may be missing an `else` clause', [
          { trecho: e.t, texto: `expected ${this.desc(te)}, found \`()\``, primario: true },
          ...(fim ? [{ trecho: fim.t, texto: 'found here' }] : []),
        ], [nota('`if` expressions without `else` evaluate to `()`'), ajuda('consider adding an `else` block that evaluates to the expected type')]);
      }
      return UNIT;
    }
    const ts = this.expr(e.senao, esp ?? te);
    if (this.u.raso(te).k === 'nunca') return ts;
    if (this.u.raso(ts).k === 'nunca') return te;
    if (this.coagir(e.senao, ts, te)) return te;
    if (this.coagir(undefined, te, ts)) return ts;
    const fimElse = e.senao.k === 'bloco' ? e.senao.b.fim ?? e.senao : e.senao;
    const fimThen = e.entao.fim;
    this.erro('E0308', '`if` and `else` have incompatible types', [
      { trecho: fimElse.t, texto: `expected ${this.desc(te)}, found ${this.desc(ts)}`, primario: true },
      ...(fimThen ? [{ trecho: fimThen.t, texto: 'expected because of this' }] : []),
    ]);
    return te;
  }

  casar(e: Extract<Expr, { k: 'casar' }>, esp?: Tipo): Tipo {
    const t = this.expr(e.e);
    let resultado: Tipo | undefined = esp;
    let primeiro: { t: Tipo; e: Expr } | undefined;
    for (const b of e.bracos) {
      this.abrir();
      this.padrao(b.pat, t, 'valor', false, true);
      if (b.guarda) this.exigir(b.guarda, BOOL);
      const tb = this.expr(b.corpo, resultado);
      this.fechar();
      if (this.u.raso(tb).k === 'nunca') continue;
      if (!resultado) { resultado = tb; primeiro = { t: tb, e: b.corpo }; continue; }
      if (!primeiro) { primeiro = { t: tb, e: b.corpo }; if (!this.coagir(b.corpo, tb, resultado)) this.erroDeBracos(e, b, tb, resultado); continue; }
      if (!this.coagir(b.corpo, tb, resultado)) this.erroDeBracos(e, b, tb, resultado, primeiro.e);
    }
    this.exaustividades.push({ e, t });
    return resultado ?? NUNCA;
  }

  erroDeBracos(e: Extract<Expr, { k: 'casar' }>, b: Braco, achado: Tipo, esperado: Tipo, anterior?: Expr) {
    if (this.u.raso(achado).k === 'erro' || this.u.raso(esperado).k === 'erro') return;
    const corpo = b.corpo.k === 'bloco' && b.corpo.b.fim ? b.corpo.b.fim : b.corpo;
    const rotulos: Rotulo[] = [{ trecho: corpo.t, texto: `expected ${this.desc(esperado)}, found ${this.desc(achado)}`, primario: true }];
    if (anterior) {
      const ant = anterior.k === 'bloco' && anterior.b.fim ? anterior.b.fim : anterior;
      rotulos.push({ trecho: ant.t, texto: `this is found to be of type ${this.desc(esperado)}` });
    }
    rotulos.push({ trecho: { arq: e.t.arq, lo: e.t.lo, hi: e.e.t.hi }, texto: '`match` arms have incompatible types' });
    this.erro('E0308', '`match` arms have incompatible types', rotulos);
  }

  para(e: Extract<Expr, { k: 'para' }>): Tipo {
    const t = this.expr(e.iter);
    const item = this.itemDeIterar(t, e.iter);
    this.abrir();
    this.padrao(e.pat, item, 'valor', true, true);
    this.lacos.push({ rotulo: e.rotulo, ehLoop: false, quebrou: false });
    this.bloco(e.corpo, UNIT);
    this.lacos.pop();
    this.fechar();
    return UNIT;
  }

  itemDeIterar(t: Tipo, e: Expr): Tipo {
    const r = this.u.raso(t);
    if (r.k === 'adt') {
      if (r.nome === 'Iter' || r.nome === 'Range') return r.args[0];
      if (r.nome === 'Vec' || r.nome === 'HashSet') return r.args[0];
      if (r.nome === 'HashMap' || r.nome === 'BTreeMap') return { k: 'tupla', itens: [r.args[0], r.args[1]] };
      if (r.nome === 'Option') return r.args[0];
    }
    if (r.k === 'arranjo' && r.n !== undefined) return r.item;
    if (r.k === 'ref') {
      const a = this.u.raso(r.alvo);
      if (a.k === 'adt' && (a.nome === 'Vec' || a.nome === 'HashSet')) return ref(a.args[0], r.mut);
      if (a.k === 'adt' && (a.nome === 'HashMap' || a.nome === 'BTreeMap')) return { k: 'tupla', itens: [ref(a.args[0]), ref(a.args[1], r.mut)] };
      if (a.k === 'arranjo') return ref(a.item, r.mut);
      if (a.k === 'adt' && a.nome === 'Iter') return a.args[0];
    }
    if (r.k === 'erro') return ERRO;
    const nome = this.nome(t);
    const ehTexto = (r.k === 'adt' && r.nome === 'String') || (r.k === 'ref' && this.u.raso(r.alvo).k === 'prim');
    this.erro('E0277', `\`${nome}\` is not an iterator`, [{ trecho: e.t, texto: `\`${nome}\` is not an iterator`, primario: true }],
      ehTexto ? [ajuda(`the trait \`Iterator\` is not implemented for \`${nome === 'String' ? 'String' : 'str'}\``), nota('required for `' + nome + '` to implement `IntoIterator`')]
        : [ajuda(`the trait \`Iterator\` is not implemented for \`${nome}\``), nota(`if you want to iterate between \`start\` until a value \`end\`, use the exclusive range syntax \`start..end\` or the inclusive range syntax \`start..=end\``), nota(`required for \`${nome}\` to implement \`IntoIterator\``)]);
    return ERRO;
  }

  fecho(e: Extract<Expr, { k: 'fecho' }>, esp?: Tipo): Tipo {
    const er = esp ? this.u.raso(esp) : undefined;
    const sig = er && (er.k === 'fecho' || er.k === 'fn') ? er : undefined;
    this.fechos.push({ id: e.id, base: this.escopos.length, ret: sig?.ret });
    this.abrir();
    const params = e.params.map((p, i) => {
      const t = p.tipo ? this.g.tipoDeAst(p.tipo, this.ps) : sig?.params[i] ?? this.u.nova();
      if (p.tipo && sig?.params[i]) this.u.unificar(t, sig.params[i]);
      this.padrao(p.pat, t, 'valor', true, true);
      return t;
    });
    const ret = e.ret ? this.g.tipoDeAst(e.ret, this.ps) : this.fechos[this.fechos.length - 1].ret ?? this.u.nova();
    this.fechos[this.fechos.length - 1].ret = ret;
    const tb = this.expr(e.corpo, ret);
    if (!this.coagir(e.corpo, tb, ret)) this.relatarDiferenca(e.corpo, tb, ret, { k: 'outro' });
    this.fechar();
    this.fechos.pop();
    if (!this.anot.capturas.has(e.id)) this.anot.capturas.set(e.id, new Map());
    return { k: 'fecho', id: e.id, params, ret };
  }

  // ---------------- macros ----------------

  macro(e: Extract<Expr, { k: 'macro' }>, esp?: Tipo): Tipo {
    switch (e.nome) {
      case 'vec': {
        const espItem = esp && this.u.raso(esp).k === 'adt' && (this.u.raso(esp) as { nome: string }).nome === 'Vec' ? (this.u.raso(esp) as { args: Tipo[] }).args[0] : undefined;
        const item = espItem ?? this.u.nova();
        for (const a of e.args) this.exigir(a, item);
        if (e.repete) {
          this.exigir(e.repete, USIZE);
          this.obrigacoes.push({ tipo: item, traco: 'Clone', t: e.args[0].t });
        }
        return adt('Vec', item);
      }
      case 'println': case 'print': case 'eprintln': case 'eprint': this.formato(e); return UNIT;
      case 'format': this.formato(e); return STRING;
      case 'panic': case 'unreachable': case 'todo': case 'unimplemented': if (e.fmt) this.formato(e); else for (const a of e.args) this.expr(a); return NUNCA;
      case 'write': case 'writeln': {
        const f = this.expr(e.args[0]);
        const rf = this.u.raso(f);
        const alvo = rf.k === 'ref' ? this.u.raso(rf.alvo) : rf;
        if (!(alvo.k === 'adt' && (alvo.nome === 'Formatter' || alvo.nome === 'String')) && alvo.k !== 'erro') {
          throw new ErroForaRust('[simulador] O write! funciona aqui só no Formatter de um impl Display (write!(f, ...)).');
        }
        this.formato(e, 1);
        return alvo.k === 'adt' && alvo.nome === 'String' ? resultado(UNIT, adt('FmtError')) : resultado(UNIT, adt('FmtError'));
      }
      case 'assert': {
        this.exigir(e.args[0], BOOL);
        if (e.fmt) this.formato(e, 1);
        return UNIT;
      }
      case 'assert_eq': case 'assert_ne': {
        const ta = this.expr(e.args[0]);
        const tb = this.expr(e.args[1], ta);
        if (!this.comparavel(ta, tb)) this.relatarDiferenca(e.args[1], tb, ta, { k: 'outro' });
        this.obrigacoes.push({ tipo: ta, traco: 'Debug', t: e.args[0].t });
        if (e.fmt) this.formato(e, 2);
        return UNIT;
      }
      case 'dbg': {
        const t = e.args.length === 1 ? this.expr(e.args[0], esp) : { k: 'tupla' as const, itens: e.args.map(a => this.expr(a)) };
        this.obrigacoes.push({ tipo: t, traco: 'Debug', t: e.t });
        return t;
      }
    }
    return ERRO;
  }

  formato(e: Extract<Expr, { k: 'macro' }>, primeiro = 0) {
    const args = e.args.slice(primeiro);
    const tipos = args.map(a => this.expr(a));
    const fmt = e.fmt;
    if (!fmt) return;
    const usados = new Set<number>();
    const buracos = fmt.partes.filter((p): p is Buraco => !('lit' in p));
    const posicionais = buracos.filter(b => b.arg !== undefined);
    const maxArg = Math.max(-1, ...posicionais.map(b => b.arg!));
    for (const b of buracos) {
      const traco = b.debug ? 'Debug' : b.hex ? 'LowerHex' : 'Display';
      if (b.nome !== undefined) {
        const l = this.buscar(b.nome);
        if (!l) {
          this.naoAchado(b.nome, b.tNome!, true);
          continue;
        }
        this.marcarUsoDeLocal(l);
        this.anot.formatos.set(`${b.tNome!.lo}`, l);
        this.obrigacoes.push({ tipo: l.tipo, traco, t: b.tNome!, formato: b.t });
        continue;
      }
      const i = b.arg!;
      if (i >= args.length) continue;
      usados.add(i);
      this.obrigacoes.push({ tipo: tipos[i], traco, t: args[i].t, formato: b.t });
    }
    for (const b of buracos) {
      if (b.largura && typeof b.largura === 'object' && 'arg' in b.largura) usados.add(b.largura.arg);
    }
    if (maxArg >= args.length) {
      const n = posicionais.length;
      const nArgs = args.length;
      if (nArgs === 0) {
        this.erro(undefined, `${n} positional argument${n === 1 ? '' : 's'} in format string, but no arguments were given`, posicionais.map((b, k) => ({ trecho: b.t, texto: '', primario: k === 0 || true })));
      } else {
        this.erro(undefined, `${n} positional argument${n === 1 ? '' : 's'} in format string, but there ${nArgs === 1 ? 'is' : 'are'} ${nArgs} argument${nArgs === 1 ? '' : 's'}`, [
          ...posicionais.map(b => ({ trecho: b.t, texto: '', primario: true })),
          ...args.map(a => ({ trecho: a.t, texto: '' })),
        ]);
      }
      return;
    }
    const sobra = args.map((_a, i) => i).filter(i => !usados.has(i));
    if (sobra.length) {
      const multi = sobra.length > 1;
      this.erro(undefined, multi ? 'multiple unused formatting arguments' : 'argument never used', [
        ...sobra.map(i => ({ trecho: args[i].t, texto: multi ? 'argument never used' : 'argument never used', primario: !multi })),
        { trecho: fmt.t, texto: multi ? 'multiple missing formatting specifiers' : 'formatting specifier missing', primario: multi },
      ]);
    }
  }

  // ---------------- estruturas ----------------

  literalDeEstrutura(e: Extract<Expr, { k: 'estrutura' }>, esp?: Tipo): Tipo {
    const segs = e.c.seg;
    let a: InfoAdt | undefined;
    let variante: string | undefined;
    let args: Tipo[] = [];
    if (segs.length === 1 && segs[0].nome === 'Self' && this.fn.dono) {
      const dt = this.u.raso(this.fn.dono.tipo);
      if (dt.k === 'adt') { a = this.g.adts.get(dt.nome); args = dt.args; }
    } else if (segs.length === 1) {
      a = this.g.adts.get(segs[0].nome);
      const uso = this.g.usos.get(segs[0].nome);
      if (!a && uso) { uso.usado = true; const [en, v] = uso.caminho.split('::'); a = this.g.adts.get(en); variante = v; }
    } else {
      const en = segs[segs.length - 2].nome === 'Self' && this.fn.dono ? (this.u.raso(this.fn.dono.tipo) as { nome: string }).nome : segs[segs.length - 2].nome;
      a = this.g.adts.get(en);
      variante = segs[segs.length - 1].nome;
    }
    if (!a) {
      const nome = segs.map(s => s.nome).join('::');
      const p = nomeParecido(segs[segs.length - 1].nome, [...this.g.adts.keys()].filter(n => !this.g.adts.get(n)!.std));
      this.erro('E0422', `cannot find struct, variant or union type \`${nome}\` in this scope`, [{ trecho: e.c.t, texto: p ? `help: a struct with a similar name exists: \`${p}\`` : 'not found in this scope', primario: true }]);
      for (const c of e.campos) this.expr(c.e);
      return ERRO;
    }
    if (!args.length) args = a.genericos.map(() => this.u.nova());
    const tipo = adt(a.nome, ...args);
    if (esp) this.u.unificar(tipo, esp);
    const m = new Map(a.genericos.map((g, i) => [g, args[i]]));
    let campos: { nome: string; tipo: Tipo }[] | undefined;
    if (variante) {
      const v = a.variantes?.find(x => x.nome === variante);
      if (v) v.construida = true;
      campos = v?.campos;
    } else {
      a.construida = true;
      campos = a.campos;
    }
    if (!campos) {
      this.erro('E0560', `struct \`${a.nome}\` has no field named \`${e.campos[0]?.nome ?? ''}\``, [{ trecho: e.campos[0]?.tNome ?? e.t, texto: 'unknown field', primario: true }]);
      return tipo;
    }
    const vistos = new Set<string>();
    for (const c of e.campos) {
      const def = campos.find(x => x.nome === c.nome);
      if (!def) {
        const p = nomeParecido(c.nome, campos.map(x => x.nome).filter(x => !e.campos.some(y => y.nome === x)));
        this.erro('E0560', `struct \`${variante ? `${a.nome}::${variante}` : a.nome}\` has no field named \`${c.nome}\``, [{ trecho: c.tNome, texto: p ? 'unknown field' : 'unknown field', primario: true }],
          p ? [{ nivel: 'help', msg: 'a field with a similar name exists', trocas: [{ trecho: c.tNome, por: p }] }]
            : [nota(`available fields are: ${campos.filter(x => !e.campos.some(y => y.nome === x.nome)).map(x => `\`${x.nome}\``).join(', ')}`)]);
        this.expr(c.e);
        continue;
      }
      vistos.add(c.nome);
      this.exigir(c.e, substituir(def.tipo, m));
    }
    if (e.base) this.exigir(e.base, tipo);
    else {
      const faltam = campos.filter(c => !vistos.has(c.nome)).map(c => c.nome);
      if (faltam.length) {
        const lista = faltam.length === 1 ? `field \`${faltam[0]}\`` : faltam.length === 2 ? `fields \`${faltam[0]}\` and \`${faltam[1]}\`` : faltam.length === 3 ? `fields \`${faltam[0]}\`, \`${faltam[1]}\` and \`${faltam[2]}\`` : `fields \`${faltam[0]}\`, \`${faltam[1]}\`, \`${faltam[2]}\` and ${faltam.length - 3} other field${faltam.length - 3 === 1 ? '' : 's'}`;
        this.erro('E0063', `missing ${lista} in initializer of \`${variante ? `${a.nome}::${variante}` : a.nome}\``, [{ trecho: e.c.t, texto: `missing ${lista}`, primario: true }]);
      }
    }
    return tipo;
  }

  // ---------------- padrões ----------------

  /**
   * Liga os nomes de um padrão. Fora de um nome, `&T` é desembrulhado
   * sozinho e o modo passa a ser por referência — é a "ergonomia" do
   * `match`: `match &v { Some(x) => ... }` dá `x: &T`.
   */
  padrao(p: Padrao, t: Tipo, modo: Local['modo'], irrefutavel: boolean, declarar: boolean, semValor = false) {
    const desembrulhar = (): Tipo => {
      let r = this.u.raso(t);
      let n = 0;
      while (r.k === 'ref') {
        modo = r.mut && modo !== 'ref' ? 'refMut' : 'ref';
        t = r.alvo;
        r = this.u.raso(t);
        n++;
      }
      if (n) this.anot.padroes.set(p.id, { ...(this.anot.padroes.get(p.id) ?? {}), deref: n });
      return t;
    };
    switch (p.k) {
      case 'curinga': return;
      case 'nome': {
        let tipo = t;
        let m = modo;
        if (p.ref) m = p.refMut ? 'refMut' : 'ref';
        if (m === 'ref') tipo = ref(t);
        if (m === 'refMut') tipo = ref(t, true);
        const tMut = p.mut ? { arq: p.t.arq, lo: p.t.lo, hi: p.t.lo + 4 } : undefined;
        const nomeLo = p.t.hi - Array.from(p.nome).length - (p.sub ? Array.from(this.g.fontes.get(p.t.arq)!.trecho(p.sub.t)).length + 3 : 0);
        const l = this.novoLocal(p.nome, tipo, { arq: p.t.arq, lo: p.sub ? p.t.lo + (p.mut ? 4 : 0) : nomeLo, hi: p.sub ? p.t.lo + (p.mut ? 4 : 0) + Array.from(p.nome).length : p.t.hi }, p.mut, m, { semValor });
        l.tMut = tMut;
        this.anot.locais.set(p.id, l);
        if (declarar) this.declarar(l);
        if (p.sub) this.padrao(p.sub, t, modo, irrefutavel, declarar);
        return;
      }
      case 'lit': {
        t = desembrulhar();
        const tl = this.expr(p.e, t);
        const r = this.u.raso(t);
        if (p.e.k === 'lit' && p.e.tipo === 'str' && r.k === 'prim' && r.n === 'str') return;
        if (!this.coagir(p.e, tl, t) && !this.coagir(p.e, tl, ref(t))) {
          this.erro('E0308', 'mismatched types', [{ trecho: p.t, texto: `expected ${this.desc(t)}, found ${this.desc(tl)}`, primario: true }]);
        }
        return;
      }
      case 'intervalo': {
        t = desembrulhar();
        this.exigir(p.a, t);
        this.exigir(p.b, t);
        return;
      }
      case 'tupla': {
        t = desembrulhar();
        const r = this.u.raso(t);
        const n = p.itens.length;
        if (r.k === 'var') {
          const itens = p.itens.map(() => this.u.nova());
          this.u.unificar(t, { k: 'tupla', itens });
          p.itens.forEach((x, i) => this.padrao(x, itens[i], modo, irrefutavel, declarar, semValor));
          return;
        }
        if (r.k !== 'tupla' || (p.resto === undefined && r.itens.length !== n)) {
          if (r.k !== 'erro') this.erro('E0308', 'mismatched types', [{ trecho: p.t, texto: `expected ${this.desc(t)}, found tuple`, primario: true }]);
          return;
        }
        let j = 0;
        p.itens.forEach((x, i) => {
          if (p.resto !== undefined && i === p.resto) j = r.itens.length - (n - i);
          this.padrao(x, r.itens[j++], modo, irrefutavel, declarar, semValor);
        });
        return;
      }
      case 'ref': {
        const r = this.u.raso(t);
        if (r.k !== 'ref') {
          if (r.k !== 'erro') this.erro('E0308', 'mismatched types', [{ trecho: p.t, texto: `expected ${this.desc(t)}, found \`&_\``, primario: true }]);
          return;
        }
        this.padrao(p.pat, r.alvo, 'valor', irrefutavel, declarar, semValor);
        return;
      }
      case 'ou': {
        for (const alt of p.alts) this.padrao(alt, t, modo, irrefutavel, declarar, semValor);
        return;
      }
      case 'fatia': {
        // `[a, b]` casa com uma fatia ou um arranjo: cada item tem o tipo do elemento
        t = desembrulhar();
        const r = this.u.raso(t);
        if (r.k !== 'arranjo') {
          for (const x of p.itens) this.padrao(x, ERRO, modo, irrefutavel, declarar, semValor);
          if (r.k !== 'erro') this.erro('E0529', `expected an array or slice, found \`${nomeDoTipo(t, this.u)}\``, [{ trecho: p.t, texto: `pattern cannot match with input type \`${nomeDoTipo(t, this.u)}\``, primario: true }]);
          return;
        }
        for (const x of p.itens) this.padrao(x, r.item, modo, irrefutavel, declarar, semValor);
        return;
      }
      case 'caminho': case 'tuplaEst': case 'est': {
        t = desembrulhar();
        this.padraoDeCaminho(p, t, modo, irrefutavel, declarar);
        return;
      }
    }
  }

  padraoDeCaminho(p: Extract<Padrao, { k: 'caminho' | 'tuplaEst' | 'est' }>, t: Tipo, modo: Local['modo'], irr: boolean, declarar: boolean) {
    const c = p.c;
    const r = this.resolverPadrao(c, p.t);
    if (!r) return;
    const tipo = adt(r.adt.nome, ...r.args);
    if (!this.u.unificar(tipo, t)) {
      if (this.u.raso(t).k !== 'erro') {
        this.erro('E0308', 'mismatched types', [
          { trecho: p.t, texto: `expected ${this.desc(t)}, found ${this.desc(tipo)}`, primario: true },
        ], [nota(`expected ${descreverAdtArtigo(this.u.resolver(t), this.g)} \`${this.nome(t)}\`\n   found ${descreverAdtArtigo(tipo, this.g)} \`${this.nome(tipo)}\``)]);
      }
      return;
    }
    this.anot.padroes.set(p.id, { ...(this.anot.padroes.get(p.id) ?? {}), adt: r.adt, variante: r.variante });
    const m = new Map(r.adt.genericos.map((g, i) => [g, r.args[i]]));
    const v = r.variante ? r.adt.variantes?.find(x => x.nome === r.variante) : undefined;
    const tupla = v ? v.tupla : r.adt.tupla;
    const campos = v ? v.campos : r.adt.campos;
    if (p.k === 'tuplaEst') {
      const ts = (tupla ?? []).map(x => substituir(x, m));
      if (!tupla || (p.resto === undefined && ts.length !== p.itens.length)) {
        const nome = r.variante ? `${r.adt.nome}::${r.variante}` : r.adt.nome;
        this.erro('E0023', `this pattern has ${p.itens.length} field${p.itens.length === 1 ? '' : 's'}, but the corresponding tuple variant has ${ts.length} field${ts.length === 1 ? '' : 's'}`, [{ trecho: p.t, texto: `expected ${ts.length} field${ts.length === 1 ? '' : 's'}, found ${p.itens.length}`, primario: true }]);
        void nome;
        return;
      }
      let j = 0;
      p.itens.forEach((x, i) => {
        if (p.resto !== undefined && i === p.resto) j = ts.length - (p.itens.length - i);
        this.padrao(x, ts[j++], modo, irr, declarar);
      });
      if (campos) for (const cc of campos) r.adt.lidos.add(cc.nome);
      return;
    }
    if (p.k === 'est') {
      for (const cp of p.campos) {
        const def = campos?.find(x => x.nome === cp.nome);
        if (!def) {
          this.erro('E0026', `${r.variante ? 'variant' : 'struct'} \`${r.variante ? `${r.adt.nome}::${r.variante}` : r.adt.nome}\` does not have a field named \`${cp.nome}\``, [{ trecho: cp.pat.t, texto: `${r.variante ? 'variant' : 'struct'} \`${r.variante ? `${r.adt.nome}::${r.variante}` : r.adt.nome}\` does not have this field`, primario: true }]);
          continue;
        }
        r.adt.lidos.add(cp.nome);
        this.padrao(cp.pat, substituir(def.tipo, m), modo, irr, declarar);
      }
      return;
    }
    // caminho: variante sem campos
    if (tupla?.length) {
      this.erro('E0532', `expected unit struct, unit variant or constant, found tuple variant \`${r.adt.nome}::${r.variante}\``, [{ trecho: p.t, texto: 'not a unit struct, unit variant or constant', primario: true }]);
    }
  }

  resolverPadrao(c: Caminho, t: Trecho): { adt: InfoAdt; variante?: string; args: Tipo[] } | undefined {
    const segs = c.seg;
    const nova = (a: InfoAdt) => a.genericos.map(() => this.u.nova());
    if (segs.length === 1) {
      const n = segs[0].nome;
      if (n === 'Some' || n === 'None') { const a = this.g.adts.get('Option')!; return { adt: a, variante: n, args: nova(a) }; }
      if (n === 'Ok' || n === 'Err') { const a = this.g.adts.get('Result')!; return { adt: a, variante: n, args: nova(a) }; }
      const uso = this.g.usos.get(n);
      if (uso) {
        uso.usado = true;
        const [en, v] = uso.caminho.split('::');
        const a = this.g.adts.get(en);
        if (a && v) return { adt: a, variante: v, args: nova(a) };
      }
      const a = this.g.adts.get(n);
      if (a && a.tipo === 'struct') return { adt: a, args: nova(a) };
      if (n === 'Self' && this.fn.dono) {
        const dt = this.u.raso(this.fn.dono.tipo);
        if (dt.k === 'adt') { const a2 = this.g.adts.get(dt.nome)!; return { adt: a2, args: dt.args }; }
      }
      this.erro('E0531', `cannot find tuple struct or tuple variant \`${n}\` in this scope`, [{ trecho: t, texto: 'not found in this scope', primario: true }]);
      return undefined;
    }
    let en = segs[segs.length - 2].nome;
    if (en === 'Self' && this.fn.dono) en = (this.u.raso(this.fn.dono.tipo) as { nome: string }).nome;
    const v = segs[segs.length - 1].nome;
    const a = this.g.adts.get(en);
    if (!a) {
      this.erro('E0433', `failed to resolve: use of undeclared type \`${en}\``, [{ trecho: segs[segs.length - 2].t, texto: `use of undeclared type \`${en}\``, primario: true }]);
      return undefined;
    }
    if (a.tipo === 'enum' && !a.variantes?.some(x => x.nome === v) && !(a.item && 'variantes' in a.item && a.item.variantes.some(x => x.nome === v))) {
      const p = nomeParecido(v, (a.variantes ?? []).map(x => x.nome));
      this.erro('E0599', `no variant or associated item named \`${v}\` found for enum \`${a.nome}\` in the current scope`, [
        { trecho: segs[segs.length - 1].t, texto: `variant or associated item not found in \`${a.nome}\``, primario: true },
        ...(a.item && !a.std ? [{ trecho: { ...a.item.t, hi: a.item.tNome.hi }, texto: `variant or associated item \`${v}\` not found for this enum` }] : []),
      ], p ? [{ nivel: 'help', msg: 'there is a variant with a similar name', trocas: [{ trecho: segs[segs.length - 1].t, por: p }] }] : []);
      return undefined;
    }
    return { adt: a, variante: a.tipo === 'enum' ? v : undefined, args: nova(a) };
  }

  // ---------------- exaustividade ----------------

  exaustivo(e: Extract<Expr, { k: 'casar' }>, t: Tipo) {
    const pats = e.bracos.filter(b => !b.guarda).map(b => b.pat);
    const faltam = new Exaustividade(this, this.g).faltam(pats, this.u.resolver(t));
    if (!faltam.length) return;
    const fonte = this.g.fontes.get(e.t.arq)!;
    const lista = faltam.length === 1 ? `\`${faltam[0]}\`` : faltam.length <= 3 ? faltam.slice(0, -1).map(f => `\`${f}\``).join(', ') + ` and \`${faltam[faltam.length - 1]}\`` : `${faltam.slice(0, 3).map(f => `\`${f}\``).join(', ')} and ${faltam.length - 3} more`;
    const rt = this.u.resolver(t);
    const filhos: Filho[] = [];
    const base = rt.k === 'ref' ? rt.alvo : rt;
    if (base.k === 'adt') {
      const a = this.g.adts.get(base.nome);
      if (a && !a.std && a.item && a.tipo === 'enum') {
        const it = a.item as { variantes: { nome: string; t: Trecho }[] };
        filhos.push({ nivel: 'note', msg: `\`${a.nome}\` defined here`, rotulos: [{ trecho: a.item.tNome, texto: '', primario: true }, ...it.variantes.filter(v => faltam.some(f => f === `${a.nome}::${v.nome}` || f.startsWith(`${a.nome}::${v.nome}(`) || f.startsWith(`${a.nome}::${v.nome} {`))).map(v => ({ trecho: { ...v.t, hi: v.t.lo + Array.from(v.nome).length }, texto: 'not covered' }))] });
      } else if (a?.std && (base.nome === 'Option' || base.nome === 'Result')) {
        const linhas = base.nome === 'Option' ? ['597:0', '601:4'] : ['528:0', '536:4'];
        const quem = base.nome === 'Option' ? 'option' : 'result';
        const naoCob = faltam.some(f => f.startsWith('None')) ? linhas[1] : faltam.some(f => f.startsWith('Err')) ? '541:4' : linhas[1];
        filhos.push({ nivel: 'note', msg: `\`${this.nome(base)}\` defined here`, pronto: [
          `note: \`${this.nome(base)}\` defined here`,
          `{calha}--> /rustc/2d8144b7880597b6e6d3dfd63a9a9efae3f533d3/library/core/src/${quem}.rs:${linhas[0]}`,
          `{calha}::: /rustc/2d8144b7880597b6e6d3dfd63a9a9efae3f533d3/library/core/src/${quem}.rs:${naoCob}`,
          `{calha} |`,
          `{calha} = note: not covered`,
        ] });
      }
    }
    filhos.push(nota(`the matched value is of type \`${this.nome(t)}\``));
    // a sugestão: o último braço com vírgula e o braço novo
    const ultimo = e.bracos[e.bracos.length - 1];
    if (ultimo) {
      const lin = fonte.linhaDe(ultimo.t.lo);
      const linFim = fonte.linhaDe(ultimo.t.hi - 1);
      const indent = fonte.linha(lin).match(/^\s*/)![0];
      const textoUlt = fonte.linha(linFim);
      const comVirgula = /,\s*$/.test(textoUlt) || ultimo.corpo.k === 'bloco' ? textoUlt : textoUlt.replace(/\s*$/, ',');
      const novo = faltam.length <= 3 ? `${indent}${faltam.join(' | ')} => todo!(),` : `${indent}_ => todo!(),`;
      const titulo = faltam.length === 1
        ? 'ensure that all possible cases are being handled by adding a match arm with a wildcard pattern or an explicit pattern as shown'
        : faltam.length <= 3 ? 'ensure that all possible cases are being handled by adding a match arm with a wildcard pattern, a match arm with multiple or-patterns as shown, or multiple match arms'
          : 'ensure that all possible cases are being handled by adding a match arm with a wildcard pattern as shown, or multiple match arms';
      filhos.push({ nivel: 'help', msg: titulo, linhas: { trecho: { arq: e.t.arq, lo: fonte.inicios[linFim - 1], hi: fonte.inicios[linFim - 1] }, texto: [comVirgula, novo] } });
    } else {
      filhos.push(ajuda('ensure that all possible cases are being handled by adding a match arm with a wildcard pattern as shown'));
    }
    this.erro('E0004', `non-exhaustive patterns: ${lista} not covered`, [{ trecho: e.e.t, texto: `pattern${faltam.length === 1 ? '' : 's'} ${lista} not covered`, primario: true }], filhos);
  }

  // ---------------- obrigações ----------------

  resolverObrigacoes() {
    const parses = (this.anot as unknown as { parses?: { e: Expr; f: Tipo; erro: Tipo }[] }).parses ?? [];
    for (const p of parses) {
      const f = this.u.raso(this.u.padronizar(p.f));
      if (f.k === 'var') {
        this.erro('E0284', 'type annotations needed', [{ trecho: (p.e as { tNome: Trecho }).tNome, texto: 'cannot infer type of the type parameter `F` declared on the method `parse`', primario: true }],
          [{ nivel: 'help', msg: 'consider specifying the generic argument', trocas: [{ trecho: { arq: p.e.t.arq, lo: (p.e as { tNome: Trecho }).tNome.hi, hi: (p.e as { tNome: Trecho }).tNome.hi }, por: '::<F>' }] }]);
        continue;
      }
      this.u.unificar(p.erro, ehDecimal(f) ? adt('ParseFloatError') : f.k === 'adt' && f.nome === 'String' ? adt('Infallible') : f.k === 'prim' && f.n === 'bool' ? adt('ParseBoolError') : f.k === 'prim' && f.n === 'char' ? adt('ParseCharError') : adt('ParseIntError'));
    }
    for (const o of this.obrigacoes) {
      if (o.traco === 'FromStr') continue;
      const t = this.u.resolver(this.u.padronizar(o.tipo));
      if (t.k === 'erro') continue;
      if (o.traco === 'LowerHex') continue;
      if (this.implementa(t, o.traco)) continue;
      const nomeT = this.nome(t);
      if (o.traco === 'Display' || o.traco === 'Debug') {
        const base = (() => { let x: Tipo = t; while (x.k === 'ref') x = x.alvo; return x; })();
        const a = base.k === 'adt' ? this.g.adts.get(base.nome) : undefined;
        const filhos: Filho[] = [];
        const nomeBase = this.nome(base);
        if (o.traco === 'Display') {
          if (a?.item && !a.std) filhos.push({ nivel: 'help', msg: `the trait \`std::fmt::Display\` is not implemented for \`${nomeBase}\``, rotulos: [{ trecho: { ...a.item.t, hi: a.item.tNome.hi }, texto: '', primario: true }] });
          else filhos.push(ajuda(`the trait \`std::fmt::Display\` is not implemented for \`${nomeBase}\``));
          filhos.push(nota('in format strings you may be able to use `{:?}` (or {:#?} for pretty-print) instead'));
          if (base.k === 'adt' && ['Vec', 'Option', 'Result', 'HashMap'].includes(base.nome)) filhos.splice(0, filhos.length, ajuda(`the trait \`std::fmt::Display\` is not implemented for \`${nomeBase}\``), nota('in format strings you may be able to use `{:?}` (or {:#?} for pretty-print) instead'));
          // a referência a um tipo do programa: o rustc nomeia o tipo, e diz numa nota que o & pede o mesmo impl
          const doPrograma = t.k === 'ref' && !!a?.item && !a.std;
          if (doPrograma) filhos.push(nota(`required for \`${nomeT}\` to implement \`std::fmt::Display\``));
          const nomeDito = doPrograma ? nomeBase : nomeT;
          this.erro('E0277', `\`${nomeDito}\` doesn't implement \`std::fmt::Display\``, [
            ...(o.formato ? [{ trecho: o.formato, texto: 'required by this formatting parameter' }] : []),
            { trecho: o.t, texto: `\`${nomeDito}\` cannot be formatted with the default formatter`, primario: true },
          ], filhos);
        } else {
          if (a?.item && !a.std) {
            filhos.push({ nivel: 'help', msg: `the trait \`Debug\` is not implemented for \`${nomeBase}\``, rotulos: [] });
            filhos.pop();
            filhos.push(ajuda(`the trait \`Debug\` is not implemented for \`${nomeBase}\``));
            filhos.push(nota(`add \`#[derive(Debug)]\` to \`${nomeBase}\` or manually \`impl Debug for ${nomeBase}\``));
            filhos.push({ nivel: 'help', msg: `consider annotating \`${nomeBase}\` with \`#[derive(Debug)]\``, trocas: [{ trecho: { arq: a.item.t.arq, lo: a.item.t.lo, hi: a.item.t.lo }, por: '#[derive(Debug)]\n' }] });
          }
          this.erro('E0277', `\`${nomeT}\` doesn't implement \`Debug\``, [
            ...(o.formato ? [{ trecho: o.formato, texto: 'required by this formatting parameter' }] : []),
            { trecho: o.t, texto: `\`${nomeT}\` cannot be formatted using \`{:?}\` because it doesn't implement \`Debug\``, primario: true },
          ], filhos);
        }
        continue;
      }
      const tr = this.g.tracos.get(o.traco);
      if (o.chamada && tr?.item && !tr.std) {
        this.limiteNaoSatisfeito(o, t, nomeT, tr.item);
        continue;
      }
      this.erro('E0277', `the trait bound \`${nomeT}: ${o.traco}\` is not satisfied`, [{ trecho: o.t, texto: `the trait \`${o.traco}\` is not implemented for \`${nomeT}\``, primario: true }]);
    }
  }

  /**
   * O traço do programa que falta para um genérico, como o rustc 1.97 o
   * escreve: o argumento, a função que pediu, o tipo sem o impl, quem já tem
   * o impl (ou que ninguém tem) e o limite que exigiu.
   */
  limiteNaoSatisfeito(o: Obrigacao, t: Tipo, nomeT: string, traco: { nome: string; t: Trecho; tNome: Trecho }) {
    const c = o.chamada!;
    const base = (() => { let x: Tipo = t; while (x.k === 'ref') x = x.alvo; return x; })();
    const a = base.k === 'adt' ? this.g.adts.get(base.nome) : undefined;
    const filhos: Filho[] = [];
    if (a?.item && !a.std) filhos.push({ nivel: 'help', msg: `the trait \`${o.traco}\` is not implemented for \`${nomeT}\``, rotulos: [{ trecho: { ...a.item.t, hi: a.item.tNome.hi }, texto: '', primario: true }] });
    else filhos.push(ajuda(`the trait \`${o.traco}\` is not implemented for \`${nomeT}\``));
    const impls = this.g.impls.filter(im => im.traco === o.traco && im.item && !im.std);
    if (!impls.length) {
      filhos.push({ nivel: 'help', msg: 'this trait has no implementations, consider adding one', rotulos: [{ trecho: { ...traco.t, hi: traco.tNome.hi }, texto: '', primario: true }] });
    } else if (impls.length === 1) {
      filhos.push({ nivel: 'help', msg: `the trait \`${o.traco}\` is implemented for \`${this.nome(impls[0].alvo)}\``, rotulos: [{ trecho: impls[0].item!.tCabeca, texto: '', primario: true }] });
    } else {
      filhos.push({ nivel: 'help', msg: `the following other types implement trait \`${o.traco}\``, rotulos: impls.map(im => ({ trecho: im.item!.tCabeca, texto: `\`${this.nome(im.alvo)}\``, primario: true })) });
    }
    const gen = c.fn.item?.genericos.tipos.find(g => g.nome === c.gen);
    const limite = gen?.limites.find(l => l.seg[l.seg.length - 1]?.nome === o.traco);
    if (limite) filhos.push({ nivel: 'note', msg: `required by a bound in \`${c.fn.nome}\``, rotulos: [{ trecho: limite.t, texto: `required by this bound in \`${c.fn.nome}\``, primario: true }] });
    this.erro('E0277', `the trait bound \`${nomeT}: ${o.traco}\` is not satisfied`, [
      { trecho: c.tCallee, texto: 'required by a bound introduced by this call' },
      { trecho: c.tArg, texto: 'unsatisfied trait bound', primario: true },
    ], filhos);
  }
}

/** O tipo escrito nomeia o genérico: `&[T]`, `Vec<T>`, `T`. */
function nomeia(t: unknown, nome: string): boolean {
  if (!t || typeof t !== 'object') return false;
  const seg = (t as { seg?: { nome: string }[] }).seg;
  if (Array.isArray(seg) && seg.some(s => s.nome === nome)) return true;
  return Object.values(t as Record<string, unknown>).some(v => (Array.isArray(v) ? v.some(x => nomeia(x, nome)) : v && typeof v === 'object' && !('arq' in v) && nomeia(v, nome)));
}

/** Os métodos do std cujo retorno `ajustarRetornoDoStd` troca depois de instanciar. */
const AJUSTADOS_DEPOIS = new Set(['Option::as_deref', 'Option::cloned', 'Option::copied']);

const ITERADOR = new Set(['map', 'filter', 'rev', 'step_by', 'enumerate', 'take', 'skip', 'for_each', 'fold', 'any', 'all', 'count', 'max', 'min', 'find', 'position', 'zip', 'chain', 'last', 'nth', 'filter_map', 'max_by_key', 'min_by_key', 'next', 'sum', 'collect', 'product']);

const VERBO: Record<string, string> = { '+': 'add', '-': 'subtract', '*': 'multiply', '/': 'divide', '%': 'calculate the remainder of' };
const PREPOSICAO: Record<string, string> = { '+': 'to', '-': 'from', '*': 'by', '/': 'by', '%': 'divided by' };
const TRACO_DO_OP: Record<string, string> = { '+': 'Add', '-': 'Sub', '*': 'Mul', '/': 'Div', '%': 'Rem' };

/** Os caminhos de função do std que se escrevem com o módulo na frente. */
const CAMINHO_DE_FUNCAO: Record<string, string> = {
  'fs::read_to_string': 'read_to_string', 'fs::write': 'write', 'io::stdin': 'stdin', 'io::stdout': 'stdout', 'env::args': 'args',
  'process::exit': 'exit', 'cmp::max': 'max', 'cmp::min': 'min', 'mem::swap': 'swap', 'mem::replace': 'replace', 'mem::take': 'take', 'mem::drop': 'drop', 'mem::forget': 'forget',
};

function cabeSemPerda(de: string, para: string): boolean {
  const bits = (n: string) => (n === 'isize' || n === 'usize' ? 64 : Number(n.slice(1)));
  const ds = de.startsWith('i'), ps = para.startsWith('i');
  if (de === 'usize' || de === 'isize' || para === 'usize' || para === 'isize') {
    if (para === 'usize') return de === 'u8' || de === 'u16';
    if (para === 'isize') return de === 'u8' || de === 'i8' || de === 'i16';
    return false;
  }
  if (ds && !ps) return false;
  if (!ds && ps) return bits(para) > bits(de);
  return bits(para) >= bits(de);
}

const artigo = (n: string) => (n.startsWith('u') ? 'a' : 'an');

export function descreverAdt(t: Tipo, g: Global): string {
  if (t.k === 'ref') return 'reference';
  if (t.k === 'adt') {
    const a = g.adts.get(t.nome);
    if (a?.tipo === 'enum') return 'enum';
    return 'struct';
  }
  if (t.k === 'param') return 'type parameter';
  if (t.k === 'dyn') return 'trait object';
  return 'type';
}

function descreverAdtArtigo(t: Tipo, g: Global): string {
  const d = descreverAdt(t, g);
  return d === 'enum' ? 'enum' : d;
}

function sugestaoDeImportacao(nome: string, arq: string): Filho[] {
  const mapa: Record<string, string> = { HashMap: 'std::collections::HashMap', BTreeMap: 'std::collections::BTreeMap', HashSet: 'std::collections::HashSet' };
  if (mapa[nome]) return [{ nivel: 'help', msg: 'consider importing this struct', trocas: [{ trecho: { arq, lo: 0, hi: 0 }, por: `use ${mapa[nome]};\n` }] }];
  return [];
}

/**
 * A pergunta "o `match` cobre tudo?", pelo algoritmo das linhas úteis de
 * Maranget, que é o do rustc. Cada variante de enum, `true` e `false`, e as
 * faixas de inteiro são construtores; o que falta vira o padrão que se
 * escreve na mensagem (`Cor::Vermelho`, `Some(_)`, `i32::MIN..=0_i32`).
 */
type P = { k: 'curinga' } | { k: 'ctor'; c: string; args: P[] } | { k: 'faixa'; a: bigint; b: bigint } | { k: 'lit' } | { k: 'ou'; alts: P[] };

class Exaustividade {
  constructor(public c: Corpo, public g: Global) {}

  simplificar(p: Padrao, t: Tipo): P {
    const u = this.c.u;
    const r = u.resolver(t);
    switch (p.k) {
      case 'curinga': return { k: 'curinga' };
      case 'fatia': return p.resto === 0 && p.itens.length === 0 ? { k: 'curinga' } : { k: 'lit' };
      case 'nome': return p.sub ? this.simplificar(p.sub, t) : { k: 'curinga' };
      case 'ref': return { k: 'ctor', c: '&', args: [this.simplificar(p.pat, r.k === 'ref' ? r.alvo : ERRO)] };
      case 'ou': return { k: 'ou', alts: p.alts.map(a => this.simplificar(a, t)) };
      case 'lit': {
        const base = this.semRef(r);
        if (p.e.k === 'lit' && p.e.tipo === 'bool') return this.envolver(r, { k: 'ctor', c: String(p.e.valor), args: [] });
        const v = valorDeLit(p.e);
        if (v !== undefined && (ehInteiro(base) || (base.k === 'prim' && base.n === 'char'))) return this.envolver(r, { k: 'faixa', a: v, b: v });
        return this.envolver(r, { k: 'lit' });
      }
      case 'intervalo': {
        const a = valorDeLit(p.a), b = valorDeLit(p.b);
        if (a === undefined || b === undefined) return { k: 'lit' };
        return this.envolver(r, { k: 'faixa', a, b: p.inclusivo ? b : b - 1n });
      }
      case 'tupla': {
        const base = this.semRef(r) as { k: 'tupla'; itens: Tipo[] };
        if (base.k !== 'tupla') return { k: 'curinga' };
        const itens: P[] = [];
        let j = 0;
        for (let i = 0; i < base.itens.length; i++) {
          if (p.resto !== undefined && i >= p.resto && i < p.resto + base.itens.length - p.itens.length) { itens.push({ k: 'curinga' }); continue; }
          itens.push(this.simplificar(p.itens[j++], base.itens[i]));
        }
        return this.envolver(r, { k: 'ctor', c: 'tupla', args: itens });
      }
      case 'caminho': case 'tuplaEst': case 'est': {
        const info = this.c.anot.padroes.get(p.id);
        const base = this.semRef(r);
        if (!info?.adt || base.k !== 'adt') return { k: 'curinga' };
        const a = info.adt;
        const m = new Map(a.genericos.map((g, i) => [g, base.args[i]]));
        const v = info.variante ? a.variantes?.find(x => x.nome === info.variante) : undefined;
        const tiposCampos = v ? [...(v.tupla ?? []), ...(v.campos?.map(x => x.tipo) ?? [])] : [...(a.tupla ?? []), ...(a.campos?.map(x => x.tipo) ?? [])];
        const nomesCampos = v ? v.campos?.map(x => x.nome) : a.campos?.map(x => x.nome);
        const args: P[] = tiposCampos.map(() => ({ k: 'curinga' }));
        if (p.k === 'tuplaEst') {
          let j = 0;
          for (let i = 0; i < tiposCampos.length; i++) {
            if (p.resto !== undefined && i >= p.resto && i < p.resto + tiposCampos.length - p.itens.length) continue;
            const sub = p.itens[j++];
            if (sub) args[i] = this.simplificar(sub, substituir(tiposCampos[i], m));
          }
        } else if (p.k === 'est') {
          for (const cp of p.campos) {
            const i = nomesCampos?.indexOf(cp.nome) ?? -1;
            if (i >= 0) args[i] = this.simplificar(cp.pat, substituir(tiposCampos[i], m));
          }
        }
        return this.envolver(r, { k: 'ctor', c: info.variante ?? a.nome, args });
      }
      default: return { k: 'curinga' };
    }
  }

  semRef(t: Tipo): Tipo { let x = t; while (x.k === 'ref') x = this.c.u.resolver(x.alvo); return x; }
  envolver(t: Tipo, p: P): P {
    let x = t;
    const camadas: number[] = [];
    while (x.k === 'ref') { camadas.push(1); x = this.c.u.resolver(x.alvo); }
    for (const _ of camadas) { void _; p = { k: 'ctor', c: '&', args: [p] }; }
    return p;
  }

  /** Os construtores de um tipo e os tipos dos campos de cada um. */
  construtores(t: Tipo): { c: string; tipos: Tipo[]; nomes?: string[]; nomeVisivel: string; struct?: boolean }[] | 'infinito' | { faixa: [bigint, bigint]; n: string } {
    const u = this.c.u;
    const r = u.resolver(t);
    if (r.k === 'prim' && r.n === 'bool') return [{ c: 'true', tipos: [], nomeVisivel: 'true' }, { c: 'false', tipos: [], nomeVisivel: 'false' }];
    if (r.k === 'ref') return [{ c: '&', tipos: [r.alvo], nomeVisivel: '&' }];
    if (r.k === 'tupla') return [{ c: 'tupla', tipos: r.itens, nomeVisivel: '' }];
    if (ehInteiro(r)) {
      const n = (r as { n: string }).n;
      const bits = n === 'isize' || n === 'usize' ? 64 : Number(n.slice(1));
      const faixa: [bigint, bigint] = n.startsWith('u') ? [0n, (1n << BigInt(bits)) - 1n] : [-(1n << BigInt(bits - 1)), (1n << BigInt(bits - 1)) - 1n];
      return { faixa, n };
    }
    if (r.k === 'prim' && r.n === 'char') return { faixa: [0n, 0x10FFFFn], n: 'char' };
    if (r.k === 'adt') {
      const a = this.g.adts.get(r.nome);
      if (!a) return 'infinito';
      const m = new Map(a.genericos.map((g, i) => [g, r.args[i]]));
      if (a.tipo === 'enum') {
        const prefixo = a.std ? '' : `${a.nome}::`;
        return (a.variantes ?? []).map(v => ({
          c: v.nome, tipos: [...(v.tupla ?? []), ...(v.campos?.map(x => x.tipo) ?? [])].map(x => substituir(x, m)), nomes: v.campos?.map(x => x.nome),
          nomeVisivel: `${prefixo}${v.nome}`,
        }));
      }
      if (a.std) return 'infinito';
      return [{ c: a.nome, tipos: [...(a.tupla ?? []), ...(a.campos?.map(x => x.tipo) ?? [])].map(x => substituir(x, m)), nomes: a.campos?.map(x => x.nome), nomeVisivel: a.nome, struct: true }];
    }
    return 'infinito';
  }

  faltam(pats: Padrao[], t: Tipo): string[] {
    const linhas = pats.map(p => [this.simplificar(p, t)]);
    const faltas = this.inuteis(linhas, [t]);
    return faltas.map(f => f[0]);
  }

  /** Devolve os padrões (como texto) de valores que nenhuma linha cobre. */
  inuteis(linhas: P[][], tipos: Tipo[], prof = 0): string[][] {
    if (!tipos.length) return linhas.length ? [] : [[]];
    if (prof > 12) return [];
    // expandir os "ou"
    const exp: P[][] = [];
    for (const l of linhas) {
      if (l[0].k === 'ou') for (const a of l[0].alts) exp.push([a, ...l.slice(1)]);
      else exp.push(l);
    }
    const t = tipos[0];
    const ctors = this.construtores(t);
    const resto = tipos.slice(1);
    if (ctors === 'infinito') {
      const curingas = exp.filter(l => l[0].k === 'curinga').map(l => l.slice(1));
      if (exp.some(l => l[0].k !== 'curinga') && !curingas.length) return [['_', ...resto.map(() => '_')]];
      return this.inuteis(curingas, resto, prof + 1).map(f => ['_', ...f]);
    }
    if (!Array.isArray(ctors)) {
      // faixas de inteiro e de char
      const cobertas: [bigint, bigint][] = [];
      for (const l of exp) if (l[0].k === 'faixa') cobertas.push([l[0].a, l[0].b]);
      const temCuringa = exp.some(l => l[0].k === 'curinga');
      const buracos = buracosDe(ctors.faixa, cobertas);
      const saida: string[][] = [];
      if (!temCuringa) {
        if (buracos.length) {
          const restoCur = this.inuteis([], resto, prof + 1);
          for (const b of buracos) for (const f of (restoCur.length ? restoCur : [[]])) saida.push([textoDaFaixa(b, ctors), ...f]);
          void restoCur;
          if (!resto.length) return buracos.map(b => [textoDaFaixa(b, ctors)]);
          return saida;
        }
      } else {
        const curingas = exp.filter(l => l[0].k === 'curinga').map(l => l.slice(1));
        if (buracos.length) {
          const f = this.inuteis(curingas, resto, prof + 1);
          return f.map(x => [buracos.length ? textoDaFaixa(buracos[0], ctors) : '_', ...x]);
        }
      }
      // cada faixa coberta: o resto das colunas
      for (const [a, b] of cobertas) {
        const sub = exp.filter(l => l[0].k === 'curinga' || (l[0].k === 'faixa' && l[0].a <= a && l[0].b >= b)).map(l => l.slice(1));
        for (const f of this.inuteis(sub, resto, prof + 1)) saida.push([a === b ? textoDoNumero(a, ctors.n) : textoDaFaixa([a, b], ctors), ...f]);
      }
      return saida;
    }
    const saida: string[][] = [];
    const usados = new Set(exp.filter(l => l[0].k === 'ctor').map(l => (l[0] as { c: string }).c));
    const haCuringa = exp.some(l => l[0].k === 'curinga');
    const faltando = ctors.filter(c => !usados.has(c.c));
    if (faltando.length && haCuringa && usados.size === 0) {
      // só curingas na coluna
      const sub = exp.filter(l => l[0].k === 'curinga').map(l => l.slice(1));
      return this.inuteis(sub, resto, prof + 1).map(f => ['_', ...f]);
    }
    for (const c of ctors) {
      const sub: P[][] = [];
      for (const l of exp) {
        const h = l[0];
        if (h.k === 'curinga') sub.push([...c.tipos.map((): P => ({ k: 'curinga' })), ...l.slice(1)]);
        else if (h.k === 'ctor' && h.c === c.c) sub.push([...h.args, ...l.slice(1)]);
      }
      if (!sub.length) {
        const curingas = this.inuteis([], resto, prof + 1);
        for (const f of curingas.length ? curingas : [[]]) saida.push([this.textoDoCtor(c, c.tipos.map(() => '_')), ...f]);
        if (!resto.length && !curingas.length) saida.push([this.textoDoCtor(c, c.tipos.map(() => '_'))]);
        continue;
      }
      for (const f of this.inuteis(sub, [...c.tipos, ...resto], prof + 1)) {
        saida.push([this.textoDoCtor(c, f.slice(0, c.tipos.length)), ...f.slice(c.tipos.length)]);
      }
    }
    // dedupe
    const vistos = new Set<string>();
    return saida.filter(s => { const k = s.join('\u0000'); if (vistos.has(k)) return false; vistos.add(k); return true; });
  }

  textoDoCtor(c: { c: string; nomeVisivel: string; tipos: Tipo[]; nomes?: string[]; struct?: boolean }, args: string[]): string {
    if (c.c === '&') return `&${args[0]}`;
    if (c.c === 'tupla') return `(${args.join(', ')})`;
    if (c.c === 'true' || c.c === 'false') return c.c;
    if (!c.tipos.length) return c.nomeVisivel;
    if (c.nomes) {
      const usados = c.nomes.map((n, i) => (args[i] === '_' ? '' : `${n}: ${args[i]}`)).filter(Boolean);
      return usados.length ? `${c.nomeVisivel} { ${usados.join(', ')}, .. }` : `${c.nomeVisivel} { .. }`;
    }
    return `${c.nomeVisivel}(${args.join(', ')})`;
  }
}

function valorDeLit(e: Expr): bigint | undefined {
  if (e.k === 'lit' && e.tipo === 'int') return e.valor as bigint;
  if (e.k === 'lit' && e.tipo === 'char') return BigInt((e.valor as string).codePointAt(0)!);
  if (e.k === 'un' && e.op === '-' && e.e.k === 'lit' && e.e.tipo === 'int') return -(e.e.valor as bigint);
  return undefined;
}

function buracosDe(total: [bigint, bigint], cobertas: [bigint, bigint][]): [bigint, bigint][] {
  const ord = [...cobertas].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  const saida: [bigint, bigint][] = [];
  let cur = total[0];
  for (const [a, b] of ord) {
    if (a > cur) saida.push([cur, a - 1n]);
    if (b + 1n > cur) cur = b + 1n;
  }
  if (cur <= total[1]) saida.push([cur, total[1]]);
  return saida;
}

function textoDoNumero(v: bigint, n: string): string {
  if (n === 'char') return `'${String.fromCodePoint(Number(v))}'`;
  return `${v}_${n}`;
}

function textoDaFaixa([a, b]: [bigint, bigint], c: { faixa: [bigint, bigint]; n: string }): string {
  const n = c.n;
  const fmt = (v: bigint) => {
    if (n === 'char') {
      if (v === 0n) return "'\\0'";
      if (v === 0x10FFFFn) return "'\\u{10ffff}'";
      return `'${String.fromCodePoint(Number(v))}'`;
    }
    if (v === c.faixa[0] && !n.startsWith('u')) return `${n}::MIN`;
    if (v === c.faixa[1]) return `${n}::MAX`;
    return `${v}_${n}`;
  };
  if (a === b) return fmt(a);
  return `${fmt(a)}..=${fmt(b)}`;
}

export type { Fonte, ItemFn, Limite };
export { diagnostico };
