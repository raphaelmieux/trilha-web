import { diagnostico, type Trecho, type Rotulo, type Filho, type DiagnosticoRust, type Fonte } from './rustLexico';
import type { Expr, Bloco, Padrao, Condicao, ItemFn, ItemStruct, ItemEnum } from './rustSintaxe';
import type { Programa, InfoFn, Local, Global } from './rustAnalisador';
import { nomeDoTipo, temReferencia, vidasDe, type Tipo } from './rustTipos';

/**
 * O verificador de empréstimo do simulador de Rust da CC-SI004, e os avisos
 * que o rustc escreve na mesma passada: `mut` à toa, variável sem uso e valor
 * atribuído que ninguém lê.
 *
 * Ele faz o que o borrowck do rustc faz na parte que a vereda ensina, sobre
 * um grafo de controle montado da árvore já verificada. Cada nó é uma ação
 * sobre um lugar — ler, mover, emprestar, escrever, sair de cena —, e três
 * análises de fluxo correm sobre ele:
 *
 * - para a frente, o que cada variável pode estar segurando (os
 *   empréstimos), o que pode ter sido movido e o que pode estar sem valor;
 * - para trás, que variável ainda vai ser lida (a vivacidade);
 * - e um empréstimo está vivo num ponto quando alguma variável que ainda vai
 *   ser lida pode estar segurando ele. É isso que o NLL chama de "o
 *   empréstimo acaba no último uso": `let r = &v; println!("{r}"); v.push(1)`
 *   compila, porque depois do `println!` ninguém mais lê `r`.
 *
 * Três decisões erram calado se invertidas:
 *
 * - **o empréstimo de autoref mutável é marcado depois dos argumentos**
 *   (o "two-phase borrow" do rustc). Sem isso `v.push(v.len())` seria
 *   recusado, e ele compila;
 * - **reatribuir uma variável mata os empréstimos feitos através dela**:
 *   `atual = &mut no.proximo` solta o que `atual` emprestava antes. Sem isso
 *   a lista encadeada da lição 5 não passaria, e ela passa no rustc;
 * - **o valor devolvido sai antes de as variáveis saírem de cena**: devolver
 *   `&s` de uma local é o E0515, e não o E0597.
 */

// ---------------- lugares ----------------

type Proj = { k: 'campo'; nome: string } | { k: 'deref'; tipo: 'ref' | 'mut' | 'box' } | { k: 'indice' };

interface Lugar {
  /** A variável em que o lugar começa: um local, ou um temporário (o resultado de `Index::index`). */
  raiz: Local | null;
  temp?: number;
  proj: Proj[];
  tipo: Tipo;
  /** O trecho da expressão que nomeia o lugar. */
  t: Trecho;
  /** O lugar é o `*Index::index(&v, i)` de um Vec, de uma String ou de um HashMap. */
  indiceDe?: Tipo;
}

type Var = number;

type Motivo =
  | { k: 'simples' }
  | { k: 'arg'; fn: InfoFn; i: number }
  | { k: 'para'; t: Trecho }
  | { k: 'metodo'; fn: InfoFn; tChamada: Trecho; tPonto: number }
  | { k: 'fecho'; tCabeca: Trecho; tUso: Trecho; e: Extract<Expr, { k: 'fecho' }> };

type Acao =
  | { k: 'nada'; t?: Trecho }
  | { k: 'ler'; lugar: Lugar; mover: boolean; t: Trecho; dest?: Var; motivo: Motivo; inspecao?: boolean }
  | { k: 'emprestar'; lugar: Lugar; mut: boolean; t: Trecho; tMut: Trecho; emp: number; dest: Var }
  | { k: 'escrever'; lugar: Lugar; t: Trecho; composto: boolean; fontes: Var[] }
  | { k: 'definir'; local: Local; t: Trecho; fontes: Var[]; tValor: Trecho; param?: boolean }
  | { k: 'declarar'; local: Local; t: Trecho }
  | { k: 'usar'; vars: Var[]; t: Trecho }
  | { k: 'fluir'; dest: Var; fontes: Var[]; t: Trecho }
  | { k: 'unir'; dest: Var; fontes: Var[]; t: Trecho }
  | { k: 'morrer'; locais: Local[]; t: Trecho }
  | { k: 'retornar'; fontes: Var[]; t: Trecho; e?: Expr }
  | { k: 'semElse'; tCond: Trecho; tFim: Trecho; atribuidos: Set<Local> };

interface No { id: number; succ: number[]; a: Acao; laco?: Trecho }

interface Emprestimo { id: number; lugar: Lugar; mut: boolean; t: Trecho; no: number; fecho?: { tUso: Trecho; nome: string } }

const ehDeref = (p: Proj) => p.k === 'deref';
/** O trecho do nome amarrado, com o `mut` junto: é o que o rustc sublinha em "declared here". */
const tDoNome = (l: Local): Trecho => (l.tMut ? { arq: l.t.arq, lo: l.tMut.lo, hi: l.t.hi } : l.t);

// ---------------- o grafo ----------------

class Grafo {
  nos: No[] = [];
  atual: number[] = [];
  lacos: { rotulo?: string; inicio: number; saidas: number[]; t: Trecho }[] = [];
  escopos: Local[][] = [];
  saida: number;
  proximoTemp = 1_000_000;
  emprestimos: Emprestimo[] = [];
  /** O local de cada variável: os locais são as próprias variáveis. */
  varDe = new Map<Local, Var>();
  localDe = new Map<Var, Local>();
  /** Os temporários e os locais cujo valor pode segurar um empréstimo. */
  carrega = new Set<Var>();
  /** As referências a uma variável dentro de cada fecho, para "due to use in closure". */
  laco?: Trecho;
  params = new Set<Local>();
  /** Os fechos que mudam o que capturam (FnMut), e os locais que os guardam: chamá-los é emprestar mutável. */
  fnMut = new Set<Var>();
  locaisFnMut = new Set<Local>();

  constructor(public p: Programa, public fn: InfoFn) {
    this.saida = this.novo({ k: 'nada' });
  }

  novo(a: Acao): number { const id = this.nos.length; this.nos.push({ id, succ: [], a }); return id; }

  emitir(a: Acao): number {
    const id = this.novo(a);
    if (this.lacos.length) this.nos[id].laco = this.lacos[this.lacos.length - 1].t;
    for (const x of this.atual) this.nos[x].succ.push(id);
    this.atual = [id];
    return id;
  }

  ligar(de: number[], para: number) { for (const x of de) if (!this.nos[x].succ.includes(para)) this.nos[x].succ.push(para); }

  temp(carrega: boolean): Var { const v = this.proximoTemp++; if (carrega) this.carrega.add(v); return v; }

  var(l: Local): Var {
    let v = this.varDe.get(l);
    if (v === undefined) {
      v = l.id;
      this.varDe.set(l, v);
      this.localDe.set(v, l);
      if (podeCarregar(this.p, l.tipo)) this.carrega.add(v);
    }
    return v;
  }

  tipo(e: Expr): Tipo { return this.p.u.resolver(this.p.anot.tipos.get(e.id) ?? { k: 'erro' }); }

  ehCopy(t: Tipo): boolean { return this.p.tracosDe.ehCopy(this.p.u.resolver(t)); }

  // ---------------- corpo ----------------

  construir(it: ItemFn) {
    this.emitir({ k: 'nada' });
    const ls = this.p.locais.filter(l => l.fn === this.fn && l.eu && l.fecho === undefined);
    for (const p of it.params) ls.push(...this.locaisDoPadrao(p.pat));
    for (const l of ls) this.params.add(l);
    this.escopos.push([]);
    for (const l of ls) {
      this.escopos[0].push(l);
      this.emitir({ k: 'definir', local: l, t: l.t, fontes: [], tValor: l.t, param: true });
      this.var(l);
    }
    this.bloco(it.corpo!, true);
  }

  bloco(b: Bloco, corpoDaFn = false): Var[] {
    this.escopos.push([]);
    for (const s of b.stmts) {
      if (s.k === 'let') this.let(s);
      else if (s.k === 'expr') this.valor(s.e);
    }
    let vs: Var[] = [];
    if (b.fim) vs = this.valor(b.fim);
    const locais = this.escopos.pop()!;
    if (corpoDaFn) {
      if (this.atual.length) {
        this.emitir({ k: 'retornar', fontes: vs, t: b.fim?.t ?? b.t, e: b.fim });
        locais.unshift(...this.escopos.pop()!);
        this.morrer(locais, b);
        this.ligar(this.atual, this.saida);
      }
      this.atual = [];
      return [];
    }
    this.morrer(locais, b);
    return vs;
  }

  morrer(locais: Local[], b: Bloco) {
    if (!this.atual.length || !locais.length) return;
    const t = { arq: b.t.arq, lo: b.t.hi - 1, hi: b.t.hi };
    this.emitir({ k: 'morrer', locais: [...locais].reverse(), t });
  }

  let(s: Extract<Bloco['stmts'][number], { k: 'let' }>) {
    if (!s.init) {
      for (const l of this.locaisDoPadrao(s.pat)) {
        this.escopos[this.escopos.length - 1].push(l);
        this.var(l);
        this.emitir({ k: 'declarar', local: l, t: l.t });
      }
      return;
    }
    const init = s.init;
    if (s.pat.k === 'nome' && !s.pat.sub && !s.pat.ref) {
      const vs = this.valor(init);
      const l = this.p.anot.locais.get(s.pat.id)!;
      if (vs.some(v => this.fnMut.has(v))) this.locaisFnMut.add(l);
      this.escopos[this.escopos.length - 1].push(l);
      this.var(l);
      this.emitir({ k: 'definir', local: l, t: l.t, fontes: vs, tValor: init.t });
      return;
    }
    if (s.senao) {
      const S = this.lugarDoCasamento(init);
      const antes = this.atual;
      this.atual = antes;
      const ls = this.amarrar(s.pat, S, init);
      const depois = this.atual;
      this.atual = antes;
      this.bloco(s.senao);
      this.atual = depois;
      for (const l of ls) this.escopos[this.escopos.length - 1].push(l);
      return;
    }
    const S = this.lugarDoCasamento(init);
    const ls = this.amarrar(s.pat, S, init);
    for (const l of ls) this.escopos[this.escopos.length - 1].push(l);
  }

  locaisDoPadrao(p: Padrao): Local[] {
    const out: Local[] = [];
    const ir = (q: Padrao) => {
      switch (q.k) {
        case 'nome': { const l = this.p.anot.locais.get(q.id); if (l) out.push(l); if (q.sub) ir(q.sub); break; }
        case 'tupla': case 'tuplaEst': case 'fatia': q.itens.forEach(ir); break;
        case 'est': q.campos.forEach(c => ir(c.pat)); break;
        case 'ou': if (q.alts[0]) ir(q.alts[0]); break;
        case 'ref': ir(q.pat); break;
      }
    };
    ir(p);
    return out;
  }

  /** O lugar que o `match` inspeciona: o próprio lugar, ou um temporário com o valor. */
  lugarDoCasamento(e: Expr): Lugar {
    const p = this.ehLugar(e) ? this.lugar(e, 'ler') : undefined;
    if (p) {
      this.emitir({ k: 'ler', lugar: p, mover: false, t: e.t, motivo: { k: 'simples' }, inspecao: true });
      return p;
    }
    const vs = this.valor(e);
    const T = this.temp(vs.some(v => this.carrega.has(v)));
    if (vs.length) this.emitir({ k: 'fluir', dest: T, fontes: vs, t: e.t });
    return { raiz: null, temp: T, proj: [], tipo: this.tipo(e), t: e.t };
  }

  /** Amarra os nomes de um padrão aos pedaços de um lugar: por valor, movendo ou copiando, ou por referência. */
  amarrar(p: Padrao, S: Lugar, quem: Expr): Local[] {
    const ls: Local[] = [];
    const ir = (q: Padrao, L: Lugar, modoPai: 'valor' | 'ref' | 'refMut') => {
      const info = this.p.anot.padroes.get(q.id);
      let modo = modoPai;
      let lugar = L;
      for (let i = 0; i < (info?.deref ?? 0); i++) {
        const r = this.p.u.raso(lugar.tipo);
        if (r.k !== 'ref') break;
        lugar = { ...lugar, proj: [...lugar.proj, { k: 'deref', tipo: r.mut ? 'mut' : 'ref' }], tipo: r.alvo };
        modo = r.mut && modo !== 'ref' ? 'refMut' : 'ref';
      }
      switch (q.k) {
        case 'nome': {
          const l = this.p.anot.locais.get(q.id);
          if (!l) return;
          this.var(l);
          ls.push(l);
          const m = q.ref ? (q.refMut ? 'refMut' : 'ref') : l.modo !== 'valor' ? l.modo : modo;
          if (m === 'ref' || m === 'refMut') {
            const T = this.temp(true);
            const emp = this.novoEmprestimo(lugar, m === 'refMut', q.t);
            this.emitir({ k: 'emprestar', lugar, mut: m === 'refMut', t: q.t, tMut: q.t, emp, dest: T });
            this.emitir({ k: 'definir', local: l, t: l.t, fontes: [T], tValor: q.t });
          } else {
            const T = this.temp(podeCarregar(this.p, l.tipo));
            this.emitir({ k: 'ler', lugar, mover: !this.ehCopy(l.tipo), t: q.t, dest: T, motivo: { k: 'simples' } });
            this.emitir({ k: 'definir', local: l, t: l.t, fontes: [T], tValor: quem.t });
          }
          if (q.sub) ir(q.sub, lugar, modo);
          return;
        }
        case 'tupla': q.itens.forEach((x, i) => ir(x, campo(lugar, String(i), this.tipoDoItem(lugar.tipo, i)), modo)); return;
        case 'tuplaEst': {
          const v = info?.variante;
          q.itens.forEach((x, i) => ir(x, campo(lugar, `${v ?? ''}.${i}`, this.tipoDoPadrao(x)), modo));
          return;
        }
        case 'est': {
          const v = info?.variante;
          q.campos.forEach(c => ir(c.pat, campo(lugar, v ? `${v}.${c.nome}` : c.nome, this.tipoDoPadrao(c.pat)), modo));
          return;
        }
        case 'ou': if (q.alts[0]) ir(q.alts[0], lugar, modo); return;
        case 'fatia': {
          const r = this.p.u.raso(lugar.tipo);
          const item = r.k === 'arranjo' ? r.item : ({ k: 'erro' } as Tipo);
          q.itens.forEach(x => ir(x, { ...lugar, proj: [...lugar.proj, { k: 'indice' }], tipo: item, indiceDe: undefined }, modo));
          return;
        }
        case 'ref': {
          const r = this.p.u.raso(lugar.tipo);
          if (r.k === 'ref') ir(q.pat, { ...lugar, proj: [...lugar.proj, { k: 'deref', tipo: r.mut ? 'mut' : 'ref' }], tipo: r.alvo }, 'valor');
          return;
        }
        default: return;
      }
    };
    ir(p, S, 'valor');
    return ls;
  }

  tipoDoItem(t: Tipo, i: number): Tipo { const r = this.p.u.raso(t); return r.k === 'tupla' ? r.itens[i] ?? { k: 'erro' } : { k: 'erro' }; }
  tipoDoPadrao(p: Padrao): Tipo {
    if (p.k === 'nome') { const l = this.p.anot.locais.get(p.id); if (l) return l.modo === 'valor' ? l.tipo : (this.p.u.raso(l.tipo) as { alvo?: Tipo }).alvo ?? l.tipo; }
    return { k: 'erro' };
  }

  novoEmprestimo(lugar: Lugar, mut: boolean, t: Trecho, fecho?: Emprestimo['fecho']): number {
    const id = this.emprestimos.length;
    this.emprestimos.push({ id, lugar, mut, t, no: -1, fecho });
    return id;
  }

  // ---------------- lugares ----------------

  ehLugar(e: Expr): boolean {
    switch (e.k) {
      case 'paren': return this.ehLugar(e.e);
      case 'caminho': return this.p.anot.caminhos.get(e.id)?.k === 'local';
      case 'campo': return true;
      case 'un': return e.op === '*';
      case 'indice': return true;
      default: return false;
    }
  }

  /** Aplica os derefs automáticos de um campo ou de um recebedor; para no deref de String e Vec, que é uma chamada. */
  aplicarDerefs(L: Lugar, n: number): { lugar: Lugar; sobrou: number } {
    let lugar = L;
    for (let i = 0; i < n; i++) {
      const r = this.p.u.raso(lugar.tipo);
      if (r.k === 'ref') lugar = { ...lugar, proj: [...lugar.proj, { k: 'deref', tipo: r.mut ? 'mut' : 'ref' }], tipo: r.alvo };
      else if (r.k === 'adt' && r.nome === 'Box') lugar = { ...lugar, proj: [...lugar.proj, { k: 'deref', tipo: 'box' }], tipo: r.args[0] };
      else return { lugar, sobrou: n - i };
    }
    return { lugar, sobrou: 0 };
  }

  lugar(e: Expr, uso: 'ler' | 'mut'): Lugar | undefined {
    switch (e.k) {
      case 'paren': return this.lugar(e.e, uso);
      case 'caminho': {
        const r = this.p.anot.caminhos.get(e.id);
        if (r?.k !== 'local') return undefined;
        this.var(r.local);
        return { raiz: r.local, proj: [], tipo: r.local.tipo, t: e.t };
      }
      case 'campo': {
        const base = this.lugarOuTemp(e.e, uso);
        const info = this.p.anot.campos.get(e.id);
        const { lugar } = this.aplicarDerefs(base, info?.derefs ?? 0);
        return { ...lugar, proj: [...lugar.proj, { k: 'campo', nome: e.nome }], tipo: this.tipo(e), t: e.t, indiceDe: undefined };
      }
      case 'un': {
        if (e.op !== '*') return undefined;
        const base = this.lugarOuTemp(e.e, uso);
        const r = this.p.u.raso(base.tipo);
        const tipo: Proj = { k: 'deref', tipo: r.k === 'ref' ? (r.mut ? 'mut' : 'ref') : 'box' };
        return { ...base, proj: [...base.proj, tipo], tipo: this.tipo(e), t: e.t, indiceDe: undefined };
      }
      case 'indice': {
        let tb = this.p.u.raso(this.tipo(e.e));
        let derefs = 0;
        while (tb.k === 'ref') { tb = this.p.u.raso(tb.alvo); derefs++; }
        if (tb.k === 'arranjo') {
          const base = this.aplicarDerefs(this.lugarOuTemp(e.e, uso), derefs).lugar;
          this.valor(e.i);
          return { ...base, proj: [...base.proj, { k: 'indice' }], tipo: this.tipo(e), t: e.t, indiceDe: undefined };
        }
        // Vec, String, HashMap: `*Index::index(&v, i)`, e o empréstimo é de `v`
        this.valor(e.i);
        const base = this.aplicarDerefs(this.lugarOuTemp(e.e, uso), derefs).lugar;
        const T = this.temp(true);
        const mut = uso === 'mut';
        const emp = this.novoEmprestimo(base, mut, e.e.t);
        this.emitir({ k: 'emprestar', lugar: base, mut, t: e.e.t, tMut: e.e.t, emp, dest: T });
        return { raiz: null, temp: T, proj: [{ k: 'deref', tipo: mut ? 'mut' : 'ref' }], tipo: this.tipo(e), t: e.t, indiceDe: tb };
      }
      default: return undefined;
    }
  }

  lugarOuTemp(e: Expr, uso: 'ler' | 'mut'): Lugar {
    const l = this.ehLugar(e) ? this.lugar(e, uso) : undefined;
    if (l) return l;
    const vs = this.valor(e);
    const T = this.temp(vs.some(v => this.carrega.has(v)));
    if (vs.length) this.emitir({ k: 'fluir', dest: T, fontes: vs, t: e.t });
    return { raiz: null, temp: T, proj: [], tipo: this.tipo(e), t: e.t };
  }

  // ---------------- valores ----------------

  /** Lê um lugar como valor: copia o que é Copy, move o resto. */
  lerLugar(L: Lugar, t: Trecho, motivo: Motivo = { k: 'simples' }): Var[] {
    const mover = !this.ehCopy(L.tipo);
    const T = this.temp(podeCarregar(this.p, L.tipo));
    this.emitir({ k: 'ler', lugar: L, mover, t, dest: T, motivo });
    return [T];
  }

  emprestarLugar(L: Lugar, mut: boolean, t: Trecho, tMut?: Trecho): Var {
    const T = this.temp(true);
    const emp = this.novoEmprestimo(L, mut, t);
    this.emitir({ k: 'emprestar', lugar: L, mut, t, tMut: tMut ?? t, emp, dest: T });
    return T;
  }

  /** O valor de uma expressão; devolve as variáveis cujos empréstimos ele carrega. */
  valor(e: Expr, motivo: Motivo = { k: 'simples' }): Var[] {
    if (!this.atual.length) return [];
    const vs = this.valor0(e, motivo);
    if (this.p.u.raso(this.tipo(e)).k === 'nunca') this.atual = [];
    return vs;
  }

  valor0(e: Expr, motivo: Motivo): Var[] {
    switch (e.k) {
      case 'lit': return [];
      case 'paren': return this.valor(e.e, motivo);
      case 'caminho': case 'campo': {
        if (e.k === 'caminho' && this.p.anot.caminhos.get(e.id)?.k !== 'local') return [];
        const L = this.lugar(e, 'ler');
        return L ? this.lerLugar(L, e.t, motivo) : [];
      }
      case 'indice': {
        const L = this.lugar(e, 'ler')!;
        return this.lerLugar(L, e.t, motivo);
      }
      case 'un': {
        if (e.op === '*') { const L = this.lugar(e, 'ler')!; return this.lerLugar(L, e.t, motivo); }
        this.valor(e.e);
        return [];
      }
      case 'ref': {
        if (this.ehLugar(e.e)) {
          const L = this.lugar(e.e, e.mut ? 'mut' : 'ler')!;
          return [this.emprestarLugar(L, e.mut, e.t)];
        }
        const vs = this.valor(e.e);
        const T = this.temp(true);
        if (vs.length) this.emitir({ k: 'fluir', dest: T, fontes: vs, t: e.t });
        return [T];
      }
      case 'cast': this.valor(e.e); return [];
      case 'bin': return this.binario(e);
      case 'atrib': return this.atribuir(e);
      case 'chamada': return this.chamada(e);
      case 'metodo': return this.metodo(e);
      case 'bloco': return this.bloco(e.b);
      case 'se': return this.se(e);
      case 'casar': return this.casar(e);
      case 'enquanto': return this.enquanto(e);
      case 'laco': return this.laco0(e);
      case 'para': return this.para(e);
      case 'quebra': {
        const vs = e.valor ? this.valor(e.valor) : [];
        const l = this.acharLaco(e.rotulo);
        if (l) l.saidas.push(...this.atual);
        this.atual = [];
        return vs;
      }
      case 'continua': {
        const l = this.acharLaco(e.rotulo);
        if (l) this.ligar(this.atual, l.inicio);
        this.atual = [];
        return [];
      }
      case 'retorna': {
        const vs = e.valor ? this.valor(e.valor) : [];
        if (this.atual.length) {
          this.emitir({ k: 'retornar', fontes: vs, t: e.valor?.t ?? e.t, e: e.valor });
          this.ligar(this.atual, this.saida);
        }
        this.atual = [];
        return [];
      }
      case 'tentar': {
        const vs = this.valor(e.e);
        const antes = this.atual;
        this.ligar(antes, this.saida);
        this.atual = antes;
        return vs;
      }
      case 'fecho': return this.fecho(e);
      case 'macro': return this.macro(e);
      case 'estrutura': {
        const vs: Var[] = [];
        for (const c of e.campos) vs.push(...this.valor(c.e));
        if (e.base) { const L = this.ehLugar(e.base) ? this.lugar(e.base, 'ler') : undefined; if (L) this.emitir({ k: 'ler', lugar: L, mover: false, t: e.base.t, motivo: { k: 'simples' }, inspecao: true }); else vs.push(...this.valor(e.base)); }
        return this.juntar(vs, e);
      }
      case 'tupla': case 'arranjo': {
        const vs: Var[] = [];
        for (const x of e.itens) vs.push(...this.valor(x));
        return this.juntar(vs, e);
      }
      case 'repeticao': { const vs = this.valor(e.item); this.valor(e.n); return this.juntar(vs, e); }
      case 'intervalo': { if (e.a) this.valor(e.a); if (e.b) this.valor(e.b); return []; }
    }
  }

  juntar(vs: Var[], e: Expr): Var[] {
    const carregando = vs.filter(v => this.carrega.has(v));
    if (!carregando.length) return [];
    const T = this.temp(true);
    this.emitir({ k: 'fluir', dest: T, fontes: carregando, t: e.t });
    return [T];
  }

  acharLaco(rotulo?: string) {
    for (let i = this.lacos.length - 1; i >= 0; i--) if (!rotulo || this.lacos[i].rotulo === rotulo) return this.lacos[i];
    return undefined;
  }

  binario(e: Extract<Expr, { k: 'bin' }>): Var[] {
    if (e.op === '&&' || e.op === '||') {
      this.valor(e.a);
      const antes = this.atual;
      this.valor(e.b);
      this.atual = [...new Set([...antes, ...this.atual])];
      return [];
    }
    if (['==', '!=', '<', '>', '<=', '>='].includes(e.op)) {
      const usados: Var[] = [];
      for (const x of [e.a, e.b]) {
        if (this.ehLugar(x) && !this.ehCopy(this.tipo(x))) usados.push(this.emprestarLugar(this.lugar(x, 'ler')!, false, x.t));
        else usados.push(...this.valor(x));
      }
      if (usados.length) this.emitir({ k: 'usar', vars: usados, t: e.t });
      return [];
    }
    const a = this.valor(e.a);
    const b = this.valor(e.b);
    return this.juntar([...a, ...b], e);
  }

  atribuir(e: Extract<Expr, { k: 'atrib' }>): Var[] {
    const composto = e.op !== '=';
    const ta = this.p.u.raso(this.tipo(e.alvo));
    if (composto && !(ta.k === 'prim')) {
      // String += &str: `AddAssign::add_assign(&mut s, x)`
      const vs = this.valor(e.valor);
      if (this.ehLugar(e.alvo)) {
        const L = this.lugar(e.alvo, 'mut')!;
        const T = this.emprestarLugar(L, true, e.t, e.alvo.t);
        this.emitir({ k: 'usar', vars: [T, ...vs], t: e.t });
      }
      return [];
    }
    const vs = this.valor(e.valor);
    if (!this.ehLugar(e.alvo)) { this.valor(e.alvo); return []; }
    const L = this.lugar(e.alvo, 'mut')!;
    this.emitir({ k: 'escrever', lugar: L, t: e.t, composto, fontes: vs });
    return [];
  }

  chamada(e: Extract<Expr, { k: 'chamada' }>): Var[] {
    const r = e.f.k === 'caminho' ? this.p.anot.caminhos.get(e.f.id) : undefined;
    const usados: Var[] = [];
    const doFecho: Var[] = [];
    if (r?.k === 'local') {
      const L = this.lugar(e.f, 'ler')!;
      const v = this.var(L.raiz!);
      if (this.locaisFnMut.has(r.local)) doFecho.push(this.emprestarLugar(L, true, e.f.t));
      else { this.emitir({ k: 'usar', vars: [v], t: e.f.t }); doFecho.push(v); }
    } else if (!r) doFecho.push(...this.valor(e.f));
    const fn = r?.k === 'fn' ? r.fn : undefined;
    const args: Var[][] = e.args.map((a, i) => this.valor(a, fn && !fn.std ? { k: 'arg', fn, i } : { k: 'simples' }));
    usados.push(...doFecho, ...args.flat());
    if (usados.length) this.emitir({ k: 'usar', vars: usados, t: e.t });
    if (!podeCarregar(this.p, this.tipo(e))) return [];
    // variantes, structs de tupla e fechos: o resultado guarda tudo o que entrou
    if (!fn) return this.juntar(usados, e);
    return this.juntar(this.fontesDoRetorno(fn, undefined, args), e);
  }

  /**
   * O que o valor devolvido pode carregar, pela assinatura: o resultado que
   * não tem referência nenhuma na assinatura carrega só o que vem nos
   * genéricos; com `&self`, a referência devolvida vem do recebedor; e um
   * argumento entra quando divide com o retorno um genérico ou um tempo de
   * vida. É por isso que o fecho do `find` não fica preso ao resultado.
   */
  fontesDoRetorno(fn: InfoFn, rec: { emprestimo?: Var; raiz?: Var; valor?: Var[] } | undefined, args: Var[][]): Var[] {
    const R = fn.ret;
    const genericos = new Set([...fn.genericos.map(g => g.nome), ...(fn.dono?.impl?.genericos ?? []).map(g => g.nome), 'Self']);
    const nomesEm = (t: Tipo, out = new Set<string>()): Set<string> => {
      const x = this.p.u.raso(t);
      if (x.k === 'param') out.add(x.nome);
      else if (x.k === 'ref') nomesEm(x.alvo, out);
      else if (x.k === 'adt') x.args.forEach(a => nomesEm(a, out));
      else if (x.k === 'tupla') x.itens.forEach(a => nomesEm(a, out));
      else if (x.k === 'arranjo') nomesEm(x.item, out);
      return out;
    };
    const vidas = (t: Tipo) => new Set(vidasDe(this.p.u.resolver(t)));
    const comRef = (t: Tipo) => temReferencia(this.p.u.resolver(t)) || (this.p.u.raso(t).k === 'adt' && (this.p.adts.get((this.p.u.raso(t) as { nome: string }).nome)?.vidas.length ?? 0) > 0);
    const gRet = [...nomesEm(R)].filter(n => genericos.has(n));
    const vRet = vidas(R);
    const refRet = comRef(R);
    const out: Var[] = [];
    if (rec) {
      if ((fn.eu === 'ref' || fn.eu === 'mut') && refRet) { if (rec.emprestimo !== undefined) out.push(rec.emprestimo); }
      else if ((fn.eu === 'ref' || fn.eu === 'mut') && gRet.length) { if (rec.raiz !== undefined) out.push(rec.raiz); }
      else if (fn.eu === 'val' && (gRet.length || refRet)) out.push(...(rec.valor ?? []));
    }
    const comSelfRef = fn.eu === 'ref' || fn.eu === 'mut';
    fn.params.forEach((P, i) => {
      const vs = args[i] ?? [];
      if (!vs.length) return;
      const gP = [...nomesEm(P)].filter(n => genericos.has(n));
      if (gP.some(n => gRet.includes(n) && !this.ehFechoGenerico(fn, n))) { out.push(...vs); return; }
      if (vRet.size) { if ([...vidas(P)].some(v => vRet.has(v))) out.push(...vs); return; }
      if (refRet && !comSelfRef && comRef(P)) out.push(...vs);
    });
    return out;
  }

  /** O genérico que é um fecho (`F: Fn...`): o que ele captura não sai no retorno. */
  ehFechoGenerico(fn: InfoFn, nome: string): boolean {
    const g = [...fn.genericos, ...(fn.dono?.impl?.genericos ?? [])].find(x => x.nome === nome);
    return !!g?.limites.some(l => l.traco === 'Fn' || l.traco === 'FnMut' || l.traco === 'FnOnce');
  }

  metodo(e: Extract<Expr, { k: 'metodo' }>): Var[] {
    const alvo = this.p.anot.metodos.get(e.id);
    const tChamada = { arq: e.t.arq, lo: e.tNome.lo, hi: e.t.hi };
    const fn = alvo?.fn;
    const motivoDoArg = (i: number): Motivo => (fn && !fn.std ? { k: 'arg', fn, i } : { k: 'simples' });
    let args: Var[][] = [];
    const rec: { emprestimo?: Var; raiz?: Var; valor?: Var[] } = {};
    let raizMut: Var | undefined;
    if (!alvo) {
      rec.valor = this.valor(e.rec);
      args = e.args.map(a => this.valor(a));
    } else if (alvo.fn.eu === 'val' || !alvo.fn.eu) {
      // self por valor: move o recebedor
      if (this.ehLugar(e.rec)) {
        const base = this.lugar(e.rec, 'ler')!;
        const { lugar } = this.aplicarDerefs(base, alvo.derefs);
        rec.valor = this.lerLugar(lugar, e.rec.t, { k: 'metodo', fn: alvo.fn, tChamada, tPonto: e.tNome.lo - 1 });
      } else rec.valor = this.valor(e.rec);
      args = e.args.map((a, i) => this.valor(a, motivoDoArg(i)));
    } else if (alvo.autoref) {
      const mut = alvo.autoref === 'mut';
      const base = this.ehLugar(e.rec) ? this.lugar(e.rec, mut ? 'mut' : 'ler') : undefined;
      const L = base ? this.aplicarDerefs(base, alvo.derefs).lugar : this.lugarOuTemp(e.rec, 'ler');
      rec.raiz = L.raiz ? this.var(L.raiz) : L.temp;
      if (mut) {
        args = e.args.map((a, i) => this.valor(a, motivoDoArg(i)));
        rec.emprestimo = this.emprestarLugar(L, true, e.t, e.rec.t);
        if (L.raiz && !L.proj.some(ehDeref)) raizMut = this.var(L.raiz);
      } else {
        rec.emprestimo = this.emprestarLugar(L, false, e.rec.t);
        args = e.args.map((a, i) => this.valor(a, motivoDoArg(i)));
      }
    } else {
      rec.valor = this.valor(e.rec);
      rec.emprestimo = rec.valor[0];
      rec.raiz = rec.valor[0];
      args = e.args.map((a, i) => this.valor(a, motivoDoArg(i)));
    }
    const usados = [...(rec.emprestimo !== undefined ? [rec.emprestimo] : []), ...(rec.valor ?? []), ...args.flat()];
    if (usados.length) this.emitir({ k: 'usar', vars: usados, t: e.t });
    // `v.push(x)`: o que x empresta passa a viver dentro de v
    if (raizMut !== undefined && this.carrega.has(raizMut) && fn) {
      const entram = this.fontesParaORecebedor(fn, args);
      if (entram.length) this.emitir({ k: 'unir', dest: raizMut, fontes: entram, t: e.t });
    }
    if (!podeCarregar(this.p, this.tipo(e))) return [];
    if (!fn) return this.juntar(usados, e);
    return this.juntar(this.fontesDoRetorno(fn, rec, args), e);
  }

  /** Os argumentos de um método `&mut self` que ficam guardados no recebedor: os que dividem um genérico com o tipo dele. */
  fontesParaORecebedor(fn: InfoFn, args: Var[][]): Var[] {
    const doDono = new Set((fn.dono?.impl?.genericos ?? []).map(g => g.nome));
    if (!doDono.size) return args.flat();
    const out: Var[] = [];
    fn.params.forEach((P, i) => {
      const nomes = new Set<string>();
      const ir = (t: Tipo) => { const x = this.p.u.raso(t); if (x.k === 'param') nomes.add(x.nome); else if (x.k === 'ref') ir(x.alvo); else if (x.k === 'adt') x.args.forEach(ir); else if (x.k === 'tupla') x.itens.forEach(ir); };
      ir(P);
      if ([...nomes].some(n => doDono.has(n))) out.push(...(args[i] ?? []));
    });
    return out;
  }

  condicao(c: Condicao): Local[] {
    if ('k' in c && c.k === 'let' && 'pat' in c) {
      const S = this.lugarDoCasamento(c.e);
      return this.amarrarDepois(c.pat, S, c.e);
    }
    this.valor(c as Expr);
    return [];
  }

  /** As amarras de um `if let`/`while let` só acontecem no ramo que casou: devolve o ponto de antes delas. */
  pontoDoCasamento: number[] = [];
  amarrarDepois(p: Padrao, S: Lugar, quem: Expr): Local[] {
    this.pontoDoCasamento = this.atual;
    return this.amarrar(p, S, quem);
  }

  se(e: Extract<Expr, { k: 'se' }>): Var[] {
    const ehLet = 'k' in e.cond && e.cond.k === 'let' && 'pat' in e.cond;
    let F: number[];
    let ls: Local[] = [];
    if (ehLet) {
      const c = e.cond as Extract<Condicao, { k: 'let' }>;
      const S = this.lugarDoCasamento(c.e);
      F = this.atual;
      ls = this.amarrar(c.pat, S, c.e);
    } else {
      this.valor(e.cond as Expr);
      F = this.atual;
    }
    this.escopos.push(ls);
    const v1 = this.bloco(e.entao);
    const locais = this.escopos.pop()!;
    this.morrerSemBloco(locais, e.entao);
    const F1 = this.atual;
    this.atual = F;
    let v2: Var[] = [];
    if (e.senao) v2 = this.valor(e.senao);
    else if (F.length) this.emitir({ k: 'semElse', tCond: (e.cond as Expr).t, tFim: { arq: e.entao.t.arq, lo: e.entao.t.hi, hi: e.entao.t.hi }, atribuidos: atribuidosEm(e.entao, this.p) });
    this.atual = [...new Set([...F1, ...this.atual])];
    return this.juntar([...v1, ...v2], e);
  }

  morrerSemBloco(locais: Local[], b: Bloco) { this.morrer(locais, b); }

  casar(e: Extract<Expr, { k: 'casar' }>): Var[] {
    const S = this.lugarDoCasamento(e.e);
    const F = this.atual;
    const fins: number[] = [];
    const vs: Var[] = [];
    for (const b of e.bracos) {
      this.atual = F;
      const ls = this.amarrar(b.pat, S, e.e);
      if (b.guarda) this.valor(b.guarda);
      vs.push(...this.valor(b.corpo));
      if (ls.length && this.atual.length) this.emitir({ k: 'morrer', locais: [...ls].reverse(), t: b.corpo.t });
      fins.push(...this.atual);
    }
    this.atual = [...new Set(fins)];
    return this.juntar(vs, e);
  }

  enquanto(e: Extract<Expr, { k: 'enquanto' }>): Var[] {
    const tCab = { arq: e.t.arq, lo: e.t.lo, hi: ('k' in e.cond && e.cond.k === 'let' ? e.cond.t : (e.cond as Expr).t).hi };
    const H = this.emitir({ k: 'nada' });
    const ctx = { rotulo: e.rotulo, inicio: H, saidas: [] as number[], t: tCab };
    this.lacos.push(ctx);
    let ls: Local[] = [];
    let saida: number[];
    if ('k' in e.cond && e.cond.k === 'let' && 'pat' in e.cond) {
      const S = this.lugarDoCasamento(e.cond.e);
      saida = this.atual;
      ls = this.amarrar(e.cond.pat, S, e.cond.e);
    } else {
      this.valor(e.cond as Expr);
      saida = this.atual;
    }
    this.escopos.push(ls);
    this.bloco(e.corpo);
    const locais = this.escopos.pop()!;
    this.morrer(locais, e.corpo);
    this.ligar(this.atual, H);
    this.lacos.pop();
    this.atual = [...new Set([...saida, ...ctx.saidas])];
    return [];
  }

  laco0(e: Extract<Expr, { k: 'laco' }>): Var[] {
    const H = this.emitir({ k: 'nada' });
    const ctx = { rotulo: e.rotulo, inicio: H, saidas: [] as number[], t: { arq: e.t.arq, lo: e.t.lo, hi: e.t.lo + 4 } };
    this.lacos.push(ctx);
    this.bloco(e.corpo);
    this.ligar(this.atual, H);
    this.lacos.pop();
    this.atual = [...new Set(ctx.saidas)];
    return [];
  }

  para(e: Extract<Expr, { k: 'para' }>): Var[] {
    const vs = this.valor(e.iter, { k: 'para', t: e.iter.t });
    const T = this.temp(true);
    if (vs.length) this.emitir({ k: 'fluir', dest: T, fontes: vs, t: e.iter.t });
    const tCab = { arq: e.t.arq, lo: e.t.lo, hi: e.iter.t.hi };
    const ctx = { rotulo: e.rotulo, inicio: -1, saidas: [] as number[], t: tCab };
    this.lacos.push(ctx);
    const H = this.emitir({ k: 'usar', vars: [T], t: e.iter.t });
    ctx.inicio = H;
    const ls = this.locaisDoPadrao(e.pat);
    for (const l of ls) {
      this.var(l);
      this.emitir({ k: 'definir', local: l, t: l.t, fontes: [T], tValor: e.iter.t });
    }
    this.escopos.push(ls);
    this.bloco(e.corpo);
    const locais = this.escopos.pop()!;
    this.morrer(locais, e.corpo);
    this.ligar(this.atual, H);
    this.lacos.pop();
    this.atual = [...new Set([H, ...ctx.saidas])];
    return [];
  }

  fecho(e: Extract<Expr, { k: 'fecho' }>): Var[] {
    const caps = this.p.anot.capturas.get(e.id);
    const T = this.temp(true);
    const vs: Var[] = [];
    const modos = this.modosDaCaptura(e, [...(caps?.keys() ?? [])]);
    let mudaAlgo = false;
    for (const l of caps?.keys() ?? []) {
      const modo = modos.get(l) ?? 'ler';
      if (modo === 'mudar') mudaAlgo = true;
      this.var(l);
      const L: Lugar = { raiz: l, proj: [], tipo: l.tipo, t: e.tCabeca };
      const tUso = usoNoFecho(e.corpo, l, this.p) ?? e.tCabeca;
      if (e.mover || modo === 'mover') {
        vs.push(...this.lerLugar(L, tUso, { k: 'fecho', tCabeca: e.tCabeca, tUso, e }));
      } else {
        const mut = modo === 'mudar';
        const emp = this.novoEmprestimo(L, mut, e.tCabeca, { tUso, nome: l.nome });
        const U = this.temp(true);
        this.emitir({ k: 'emprestar', lugar: L, mut, t: e.tCabeca, tMut: tUso, emp, dest: U });
        vs.push(U);
      }
    }
    if (vs.length) this.emitir({ k: 'fluir', dest: T, fontes: vs, t: e.t });
    if (mudaAlgo) this.fnMut.add(T);
    return [T];
  }

  /**
   * Como o fecho usa cada variável de fora: só lê, muda ou consome. O
   * verificador de tipos só diz que usa; o modo sai do corpo, montado num
   * grafo à parte com as mesmas regras do corpo da função.
   */
  modosDaCaptura(e: Extract<Expr, { k: 'fecho' }>, caps: Local[]): Map<Local, 'ler' | 'mudar' | 'mover'> {
    const g = new Grafo(this.p, this.fn);
    g.emitir({ k: 'nada' });
    g.valor(e.corpo);
    const out = new Map<Local, 'ler' | 'mudar' | 'mover'>();
    const subir = (l: Local, m: 'ler' | 'mudar' | 'mover') => {
      const ordem = { ler: 0, mudar: 1, mover: 2 };
      if (ordem[m] > ordem[out.get(l) ?? 'ler']) out.set(l, m);
      else if (!out.has(l)) out.set(l, m);
    };
    for (const n of g.nos) {
      const a = n.a;
      const L = 'lugar' in a ? a.lugar : undefined;
      if (!L?.raiz || !caps.includes(L.raiz)) continue;
      const atravesDeRef = L.proj.some(p => p.k === 'deref' && p.tipo !== 'box');
      if (a.k === 'ler' && a.mover && !a.inspecao && !atravesDeRef) subir(L.raiz, 'mover');
      else if ((a.k === 'emprestar' && a.mut) || a.k === 'escrever') subir(L.raiz, 'mudar');
      else subir(L.raiz, 'ler');
    }
    return out;
  }

  macro(e: Extract<Expr, { k: 'macro' }>): Var[] {
    const formato = ['println', 'print', 'eprintln', 'eprint', 'format', 'panic', 'write', 'writeln', 'unreachable', 'todo', 'unimplemented', 'assert', 'assert_eq', 'assert_ne'];
    if (formato.includes(e.nome)) {
      const usados: Var[] = [];
      let args = e.args;
      if (e.nome === 'write' || e.nome === 'writeln') {
        const f = e.args[0];
        if (f) {
          if (this.ehLugar(f)) {
            const L = this.lugar(f, 'mut')!;
            const r = this.p.u.raso(L.tipo);
            const D = r.k === 'ref' ? { ...L, proj: [...L.proj, { k: 'deref' as const, tipo: (r.mut ? 'mut' : 'ref') as 'mut' | 'ref' }], tipo: r.alvo } : L;
            usados.push(this.emprestarLugar(D, true, f.t));
          } else usados.push(...this.valor(f));
        }
        args = e.args.slice(1);
      }
      if (e.nome === 'assert') { this.valor(e.args[0]); args = e.args.slice(1); }
      // os nomes capturados no formato (`{nome}`), na ordem em que aparecem
      const nomes = (e.fmt?.partes ?? []).filter(p => !('lit' in p) && p.nome !== undefined) as { tNome?: Trecho }[];
      const pos: { t: Trecho; e?: Expr; l?: Local }[] = [];
      for (const a of args) pos.push({ t: a.t, e: a });
      for (const n of nomes) {
        const l = this.p.anot.formatos.get(`${n.tNome!.lo}`);
        if (l) pos.push({ t: n.tNome!, l });
      }
      pos.sort((a, b) => a.t.lo - b.t.lo);
      for (const p of pos) {
        if (p.l) { this.var(p.l); usados.push(this.emprestarLugar({ raiz: p.l, proj: [], tipo: p.l.tipo, t: p.t }, false, p.t)); continue; }
        const a = p.e!;
        if (this.ehLugar(a)) usados.push(this.emprestarLugar(this.lugar(a, 'ler')!, false, a.t));
        else usados.push(...this.valor(a));
      }
      if (usados.length) this.emitir({ k: 'usar', vars: usados, t: e.t });
      if (['panic', 'unreachable', 'todo', 'unimplemented'].includes(e.nome)) this.atual = [];
      return e.nome === 'format' ? [] : [];
    }
    if (e.nome === 'vec') {
      const vs: Var[] = [];
      for (const a of e.args) vs.push(...this.valor(a));
      if (e.repete) this.valor(e.repete);
      return this.juntar(vs, e);
    }
    if (e.nome === 'dbg') return this.valor(e.args[0]);
    for (const a of e.args) this.valor(a);
    return [];
  }
}

function campo(L: Lugar, nome: string, tipo: Tipo): Lugar { return { ...L, proj: [...L.proj, { k: 'campo', nome }], tipo, indiceDe: undefined }; }

function podeCarregar(p: Programa, t: Tipo): boolean {
  const r = p.u.resolver(t);
  if (r.k === 'fecho' || r.k === 'fn') return true;
  if (r.k === 'adt' && r.nome === 'Iter') return true;
  return temReferencia(r);
}

/** Os locais que um bloco atribui (para "an `else` arm might be missing here"). */
function atribuidosEm(b: Bloco, p: Programa): Set<Local> {
  const out = new Set<Local>();
  const ir = (x: unknown) => {
    if (!x || typeof x !== 'object') return;
    const e = x as Expr;
    if (e.k === 'atrib' && e.alvo.k === 'caminho') {
      const r = p.anot.caminhos.get(e.alvo.id);
      if (r?.k === 'local') out.add(r.local);
    }
    for (const v of Object.values(x as Record<string, unknown>)) {
      if (Array.isArray(v)) v.forEach(ir);
      else if (v && typeof v === 'object' && !('arq' in (v as object))) ir(v);
    }
  };
  ir(b);
  return out;
}

function usoNoFecho(corpo: Expr, l: Local, p: Programa): Trecho | undefined {
  let achou: Trecho | undefined;
  const ir = (x: unknown) => {
    if (achou || !x || typeof x !== 'object') return;
    const e = x as Expr;
    if (e.k === 'caminho') {
      const r = p.anot.caminhos.get(e.id);
      if (r?.k === 'local' && r.local === l) { achou = e.t; return; }
    }
    if (e.k === 'macro' && e.fmt) {
      for (const parte of e.fmt.partes) {
        if ('lit' in parte || parte.nome === undefined) continue;
        if (p.anot.formatos.get(`${parte.tNome!.lo}`) === l) { achou = parte.tNome; return; }
      }
    }
    for (const v of Object.values(x as Record<string, unknown>)) {
      if (Array.isArray(v)) v.forEach(ir);
      else if (v && typeof v === 'object' && !('arq' in (v as object))) ir(v);
    }
  };
  ir(corpo);
  return achou;
}

// ---------------- as análises ----------------

interface Estado {
  contem: Map<Var, Set<number>>;
  /** Lugar (chave) → os nós que podem tê-lo movido. */
  movidos: Map<string, Set<number>>;
  talvezSemValor: Set<Local>;
  certoSemValor: Set<Local>;
  /** Local → os nós em que recebeu valor (para "first assignment"). */
  atribuidos: Map<Local, Set<number>>;
}

const vazio = (): Estado => ({ contem: new Map(), movidos: new Map(), talvezSemValor: new Set(), certoSemValor: new Set(), atribuidos: new Map() });

function copiar(e: Estado): Estado {
  return {
    contem: new Map([...e.contem].map(([k, v]) => [k, new Set(v)])),
    movidos: new Map([...e.movidos].map(([k, v]) => [k, new Set(v)])),
    talvezSemValor: new Set(e.talvezSemValor),
    certoSemValor: new Set(e.certoSemValor),
    atribuidos: new Map([...e.atribuidos].map(([k, v]) => [k, new Set(v)])),
  };
}

function juntarEstados(a: Estado | undefined, b: Estado): Estado {
  if (!a) return copiar(b);
  const r = copiar(a);
  for (const [k, v] of b.contem) { const s = r.contem.get(k) ?? new Set(); for (const x of v) s.add(x); r.contem.set(k, s); }
  for (const [k, v] of b.movidos) { const s = r.movidos.get(k) ?? new Set(); for (const x of v) s.add(x); r.movidos.set(k, s); }
  for (const x of b.talvezSemValor) r.talvezSemValor.add(x);
  r.certoSemValor = new Set([...a.certoSemValor].filter(x => b.certoSemValor.has(x)));
  for (const [k, v] of b.atribuidos) { const s = r.atribuidos.get(k) ?? new Set(); for (const x of v) s.add(x); r.atribuidos.set(k, s); }
  return r;
}

function igualEstado(a: Estado, b: Estado): boolean {
  const mapas = (x: Map<unknown, Set<number>>, y: Map<unknown, Set<number>>) => {
    if (x.size !== y.size) return false;
    for (const [k, v] of x) { const w = y.get(k); if (!w || w.size !== v.size) return false; for (const i of v) if (!w.has(i)) return false; }
    return true;
  };
  const conj = <T>(x: Set<T>, y: Set<T>) => x.size === y.size && [...x].every(i => y.has(i));
  return mapas(a.contem, b.contem) && mapas(a.movidos, b.movidos) && conj(a.talvezSemValor, b.talvezSemValor) && conj(a.certoSemValor, b.certoSemValor) && mapas(a.atribuidos as Map<unknown, Set<number>>, b.atribuidos as Map<unknown, Set<number>>);
}

const chaveDoLugar = (L: Lugar) => `${L.raiz ? L.raiz.id : `t${L.temp}`}${L.proj.map(p => (p.k === 'campo' ? `.${p.nome}` : p.k === 'deref' ? '.*' : '.[]')).join('')}`;

function sobrepoe(a: Lugar, b: Lugar): boolean {
  if (a.raiz !== b.raiz || a.temp !== b.temp) return false;
  const n = Math.min(a.proj.length, b.proj.length);
  for (let i = 0; i < n; i++) {
    const x = a.proj[i], y = b.proj[i];
    if (x.k === 'campo' && y.k === 'campo' && x.nome !== y.nome) {
      // variantes diferentes do mesmo enum não se tocam, campos diferentes também não
      return false;
    }
    if (x.k !== y.k) return true;
  }
  return true;
}

/** O nome que o rustc escreve para um lugar: `v`, `*r`, `m.nome`, `self.n`. */
function nomeDoLugar(L: Lugar): string {
  let s = L.raiz ? L.raiz.nome : '_';
  for (let i = 0; i < L.proj.length; i++) {
    const p = L.proj[i];
    if (p.k === 'campo') s = `${s}.${p.nome.includes('.') ? p.nome.split('.')[1] : p.nome}`;
    else if (p.k === 'deref') { if (L.proj[i + 1]?.k !== 'campo') s = `*${s}`; }
    else s = `${s}[_]`;
  }
  return s;
}

/**
 * De onde vem a mutabilidade de um lugar: do último deref de referência, ou,
 * sem deref nenhum (ou só de Box), da variável em que ele começa.
 */
function mutabilidade(L: Lugar): { k: 'ok' } | { k: 'local'; local: Local } | { k: 'ref'; ate: Lugar } {
  for (let i = L.proj.length - 1; i >= 0; i--) {
    const p = L.proj[i];
    if (p.k === 'deref' && p.tipo === 'mut') return { k: 'ok' };
    if (p.k === 'deref' && p.tipo === 'ref') return { k: 'ref', ate: { ...L, proj: L.proj.slice(0, i) } };
  }
  if (!L.raiz) return { k: 'ok' };
  return L.raiz.mut ? { k: 'ok' } : { k: 'local', local: L.raiz };
}

interface Saidas {
  erros: DiagnosticoRust[];
  avisosMut: DiagnosticoRust[];
  avisosVida: DiagnosticoRust[];
  avisosAtrib: DiagnosticoRust[];
}

class Analise {
  ent: (Estado | undefined)[] = [];
  sai: (Estado | undefined)[] = [];
  vivosDepois: Set<Var>[] = [];
  vivosAntes: Set<Var>[] = [];
  out: Saidas = { erros: [], avisosMut: [], avisosVida: [], avisosAtrib: [] };
  mudados = new Set<Local>();
  lidos = new Set<Local>();
  relatados = new Set<string>();

  constructor(public g: Grafo, public global: Global, public fontes: Map<string, Fonte>) {}

  // ----- transferência para a frente -----

  transferir(n: No, e0: Estado): Estado {
    const e = copiar(e0);
    const a = n.a;
    const definirVar = (v: Var, fontes: Var[], extra?: number) => {
      const s = new Set<number>();
      for (const f of fontes) for (const x of e.contem.get(f) ?? []) s.add(x);
      if (extra !== undefined) s.add(extra);
      if (this.g.carrega.has(v)) e.contem.set(v, s);
    };
    const matarAtraves = (l: Local) => {
      for (const s of e.contem.values()) for (const id of [...s]) { const emp = this.g.emprestimos[id]; if (emp.lugar.raiz === l && emp.lugar.proj.some(ehDeref)) s.delete(id); }
    };
    const iniciar = (l: Local, no: number) => {
      e.talvezSemValor.delete(l);
      e.certoSemValor.delete(l);
      for (const k of [...e.movidos.keys()]) if (k === String(l.id) || k.startsWith(`${l.id}.`)) e.movidos.delete(k);
      e.atribuidos.set(l, new Set([no]));
      matarAtraves(l);
    };
    switch (a.k) {
      case 'ler': {
        const fonte = a.lugar.raiz ? this.g.var(a.lugar.raiz) : a.lugar.temp!;
        if (a.dest !== undefined) definirVar(a.dest, [fonte]);
        if (a.mover && !a.inspecao && a.lugar.raiz && this.podeMover(a.lugar)) {
          const k = chaveDoLugar(a.lugar);
          e.movidos.set(k, new Set([n.id]));
        }
        break;
      }
      case 'emprestar': {
        const fonte = a.lugar.raiz ? this.g.var(a.lugar.raiz) : a.lugar.temp!;
        definirVar(a.dest, [fonte], a.emp);
        this.g.emprestimos[a.emp].no = n.id;
        break;
      }
      case 'escrever': {
        const L = a.lugar;
        if (L.raiz && !L.proj.length) {
          const v = this.g.var(L.raiz);
          if (a.composto) { /* lê e escreve: os empréstimos ficam */ } else definirVar(v, a.fontes);
          const ja = e.atribuidos.get(L.raiz);
          iniciar(L.raiz, n.id);
          if (ja && a.composto) for (const x of ja) e.atribuidos.get(L.raiz)!.add(x);
        } else if (L.raiz) {
          const v = this.g.var(L.raiz);
          if (!L.proj.some(ehDeref)) {
            const s = e.contem.get(v) ?? new Set();
            for (const f of a.fontes) for (const x of e.contem.get(f) ?? []) s.add(x);
            if (this.g.carrega.has(v)) e.contem.set(v, s);
            const k = chaveDoLugar(L);
            for (const kk of [...e.movidos.keys()]) if (kk === k || kk.startsWith(`${k}.`)) e.movidos.delete(kk);
          }
        }
        break;
      }
      case 'definir': {
        definirVar(this.g.var(a.local), a.fontes);
        iniciar(a.local, n.id);
        break;
      }
      case 'declarar': {
        e.talvezSemValor.add(a.local);
        e.certoSemValor.add(a.local);
        e.atribuidos.delete(a.local);
        break;
      }
      case 'fluir': definirVar(a.dest, a.fontes); break;
      case 'unir': {
        const d = e.contem.get(a.dest) ?? new Set<number>();
        for (const f of a.fontes) for (const x of e.contem.get(f) ?? []) d.add(x);
        e.contem.set(a.dest, d);
        break;
      }
      default: break;
    }
    return e;
  }

  podeMover(L: Lugar): boolean {
    return !L.proj.some(p => p.k === 'deref' && p.tipo !== 'box') && !L.proj.some(p => p.k === 'indice');
  }

  paraFrente() {
    const nos = this.g.nos;
    const fila: number[] = [];
    const naFila = new Set<number>();
    const ini = this.g.nos.findIndex((x, i) => i > 0 && x);
    if (ini < 0) return;
    this.ent[ini] = vazio();
    fila.push(ini); naFila.add(ini);
    while (fila.length) {
      fila.sort((a, b) => a - b);
      const id = fila.shift()!;
      naFila.delete(id);
      const n = nos[id];
      const s = this.transferir(n, this.ent[id]!);
      if (this.sai[id] && igualEstado(this.sai[id]!, s)) continue;
      this.sai[id] = s;
      for (const x of n.succ) {
        const novo = juntarEstados(this.ent[x], s);
        if (!this.ent[x] || !igualEstado(this.ent[x]!, novo)) {
          this.ent[x] = novo;
          if (!naFila.has(x)) { fila.push(x); naFila.add(x); }
        }
      }
    }
  }

  // ----- vivacidade -----

  usos(n: No, paraLints = false): Var[] {
    const a = n.a;
    const raiz = (L: Lugar) => (L.raiz ? this.g.var(L.raiz) : L.temp!);
    switch (a.k) {
      case 'ler': return [raiz(a.lugar)];
      case 'emprestar': return [raiz(a.lugar)];
      case 'escrever': {
        const u = [...a.fontes];
        if (a.lugar.proj.length || (a.composto && !paraLints) || (a.composto && paraLints)) u.push(raiz(a.lugar));
        return u;
      }
      case 'definir': return a.fontes;
      case 'usar': return a.vars;
      case 'fluir': return a.fontes;
      case 'unir': return a.fontes;
      case 'retornar': return a.fontes;
      default: return [];
    }
  }

  defs(n: No): Var[] {
    const a = n.a;
    switch (a.k) {
      case 'ler': return a.dest !== undefined ? [a.dest] : [];
      case 'emprestar': return [a.dest];
      case 'escrever': return a.lugar.raiz && !a.lugar.proj.length && !a.composto ? [this.g.var(a.lugar.raiz)] : [];
      case 'definir': return [this.g.var(a.local)];
      case 'fluir': return [a.dest];
      default: return [];
    }
  }

  paraTras() {
    const nos = this.g.nos;
    for (const n of nos) { this.vivosAntes[n.id] = new Set(); this.vivosDepois[n.id] = new Set(); }
    let mudou = true;
    while (mudou) {
      mudou = false;
      for (let i = nos.length - 1; i >= 0; i--) {
        const n = nos[i];
        const depois = new Set<Var>();
        for (const s of n.succ) for (const v of this.vivosAntes[s]) depois.add(v);
        const antes = new Set(depois);
        for (const d of this.defs(n)) antes.delete(d);
        for (const u of this.usos(n)) antes.add(u);
        if (antes.size !== this.vivosAntes[i].size || depois.size !== this.vivosDepois[i].size) mudou = true;
        this.vivosAntes[i] = antes;
        this.vivosDepois[i] = depois;
      }
    }
  }

  /** Os empréstimos vivos logo depois do nó: os que alguma variável que ainda vai ser lida segura. */
  vivos(n: No): Set<number> {
    const s = new Set<number>();
    const e = this.sai[n.id];
    if (!e) return s;
    for (const v of this.vivosDepois[n.id]) for (const x of e.contem.get(v) ?? []) s.add(x);
    return s;
  }

  /** O primeiro uso do empréstimo depois do nó: o "borrow later used here". */
  usoDepois(n: No, emp: number): Trecho | undefined {
    const vistos = new Set<number>([n.id]);
    let fronteira = [...n.succ];
    while (fronteira.length) {
      fronteira.sort((a, b) => a - b);
      const prox: number[] = [];
      for (const id of fronteira) {
        if (vistos.has(id)) continue;
        vistos.add(id);
        const m = this.g.nos[id];
        const e = this.ent[id];
        if (e) for (const v of this.usos(m)) if (e.contem.get(v)?.has(emp)) return this.trechoDoUso(m);
        prox.push(...m.succ);
      }
      fronteira = prox;
    }
    return undefined;
  }

  trechoDoUso(m: No): Trecho {
    const a = m.a;
    if (a.k === 'ler' || a.k === 'emprestar') return a.lugar.t;
    if (a.k === 'escrever' || a.k === 'usar' || a.k === 'retornar' || a.k === 'morrer' || a.k === 'definir' || a.k === 'fluir' || a.k === 'unir') return a.t;
    return { arq: '', lo: 0, hi: 0 };
  }

  // ----- conferência -----

  erro(codigo: string, msg: string, rotulos: Rotulo[], filhos: Filho[] = []) {
    const prim = rotulos.find(r => r.primario) ?? rotulos[0];
    const d = diagnostico('error', msg, rotulos, { codigo, filhos, fase: 5 });
    d.ordem = prim.trecho.lo;
    this.out.erros.push(d);
  }

  conferir() {
    for (const n of this.g.nos) {
      const e = this.ent[n.id];
      if (!e) continue;
      const a = n.a;
      switch (a.k) {
        case 'ler': this.conferirLeitura(n, a, e); break;
        case 'emprestar': this.conferirEmprestimo(n, a, e); break;
        case 'escrever': this.conferirEscrita(n, a, e); break;
        case 'morrer': this.conferirMorte(n, a); break;
        case 'retornar': this.conferirRetorno(n, a, e); break;
        default: break;
      }
    }
  }

  marcarLeitura(L: Lugar) { if (L.raiz) this.lidos.add(L.raiz); }

  semValor(n: No, L: Lugar, e: Estado, t: Trecho): boolean {
    const l = L.raiz;
    if (!l || !e.talvezSemValor.has(l)) return false;
    const chave = `E0381:${l.id}`;
    if (this.relatados.has(chave)) return true;
    this.relatados.add(chave);
    if (e.certoSemValor.has(l)) {
      const tipoAst = this.tipoEscritoDoLet(l);
      const filhos: Filho[] = tipoAst ? [{ nivel: 'help', msg: 'consider assigning a value', trocas: [{ trecho: { arq: l.t.arq, lo: tipoAst.hi, hi: tipoAst.hi }, por: ` = ${valorDeExemplo(this.g.p, l.tipo)}` }] }] : [];
      this.erro('E0381', `used binding \`${l.nome}\` isn't initialized`, [
        { trecho: tDoNome(l), texto: 'binding declared here but left uninitialized', primario: false },
        { trecho: t, texto: `\`${l.nome}\` used here but it isn't initialized`, primario: true },
      ], filhos);
      return true;
    }
    const rotulos: Rotulo[] = [{ trecho: tDoNome(l), texto: 'binding declared here but left uninitialized', primario: false }];
    for (const m of this.g.nos) {
      if (m.a.k !== 'semElse' || m.id > n.id || !m.a.atribuidos.has(l)) continue;
      rotulos.push({ trecho: m.a.tCond, texto: `if this \`if\` condition is \`false\`, \`${l.nome}\` is not initialized`, primario: false });
      rotulos.push({ trecho: m.a.tFim, texto: `an \`else\` arm might be missing here, initializing \`${l.nome}\``, primario: false });
      break;
    }
    rotulos.push({ trecho: t, texto: `\`${l.nome}\` used here but it is possibly-uninitialized`, primario: true });
    this.erro('E0381', `used binding \`${l.nome}\` is possibly-uninitialized`, rotulos);
    return true;
  }

  tipoEscritoDoLet(l: Local): Trecho | undefined {
    const f = this.fontes.get(l.t.arq);
    if (!f) return undefined;
    const linha = f.linha(f.linhaDe(l.t.lo));
    const ini = f.inicios[f.linhaDe(l.t.lo) - 1];
    const depois = Array.from(linha).slice(l.t.hi - ini).join('');
    const m = depois.match(/^(\s*:\s*[^;=]+?)\s*;/);
    if (!m) return undefined;
    return { arq: l.t.arq, lo: l.t.hi, hi: l.t.hi + Array.from(m[1]).length };
  }

  movido(n: No, L: Lugar, e: Estado, t: Trecho, emprestimo: boolean): boolean {
    if (!L.raiz) return false;
    const k = chaveDoLugar(L);
    for (const [km, sites] of e.movidos) {
      const prefixo = k === km || k.startsWith(`${km}.`);
      const parcial = km.startsWith(`${k}.`);
      if (!prefixo && !parcial) continue;
      const chave = `E0382:${km}:${[...sites].sort().join(',')}`;
      if (this.relatados.has(chave)) return true;
      this.relatados.add(chave);
      this.erroDeMovido(n, L, km, [...sites].sort((a, b) => a - b), t, emprestimo, parcial && !prefixo);
      return true;
    }
    return false;
  }

  erroDeMovido(n: No, L: Lugar, km: string, sites: number[], t: Trecho, emprestimo: boolean, parcial: boolean) {
    const site = this.g.nos[sites[0]];
    const mv = site.a as Extract<Acao, { k: 'ler' }>;
    const movidoL = mv.lugar;
    const nome = nomeDoLugar(movidoL);
    const tipo = nomeDoTipo(this.g.p.u.resolver(movidoL.tipo), this.g.p.u);
    const verbo = emprestimo ? 'borrow' : 'use';
    const rotulos: Rotulo[] = [];
    const filhos: Filho[] = [];
    const inteiro = movidoL.proj.length === 0;
    if (inteiro) rotulos.push({ trecho: tDoNome(movidoL.raiz!), texto: `move occurs because \`${nome}\` has type \`${tipo}\`, which does not implement the \`Copy\` trait`, primario: false });
    const mesmo = site.id === n.id;
    const depois = site.id > n.id;
    const noLaco = mesmo || depois;
    if (noLaco && n.laco) rotulos.push({ trecho: n.laco, texto: 'inside of this loop', primario: false });
    const m = mv.motivo;
    let textoDoMovimento = noLaco ? 'value moved here, in previous iteration of loop' : 'value moved here';
    let tMov = mv.t;
    if (m.k === 'para') { textoDoMovimento = `\`${nome}\` moved due to this implicit call to \`.into_iter()\``; tMov = m.t; }
    if (m.k === 'metodo') { textoDoMovimento = `\`${nome}\` moved due to this method call${noLaco ? ', in previous iteration of loop' : ''}`; tMov = m.tChamada; }
    if (m.k === 'fecho') {
      rotulos.push({ trecho: m.tCabeca, texto: 'value moved into closure here', primario: false });
      rotulos.push({ trecho: m.tUso, texto: 'variable moved due to use in closure', primario: false });
    } else if (!mesmo) rotulos.push({ trecho: tMov, texto: textoDoMovimento, primario: false });
    rotulos.push({ trecho: t, texto: mesmo ? textoDoMovimento : `value ${emprestimo ? 'borrowed' : 'used'} here after ${parcial ? 'partial ' : ''}move`, primario: true });
    if (!inteiro) filhos.push({ nivel: 'note', msg: `move occurs because \`${nome}\` has type \`${tipo}\`, which does not implement the \`Copy\` trait` });
    if (m.k === 'arg' && m.fn.item) {
      const p = m.fn.item.params[m.i - (m.fn.item.eu ? 0 : 0)];
      if (p && p.tipo.k !== 'ref') {
        const ehMetodo = !!m.fn.dono;
        filhos.push({ nivel: 'note', msg: `consider changing this parameter type in ${ehMetodo ? 'method' : 'function'} \`${m.fn.nome}\` to borrow instead if owning the value isn't necessary`, rotulos: [
          { trecho: m.fn.item.tNome, texto: `in this ${ehMetodo ? 'method' : 'function'}`, primario: false },
          { trecho: p.tipo.t, texto: 'this parameter takes ownership of the value', primario: true },
        ] });
      }
    }
    if (m.k === 'para') {
      filhos.push({ nivel: 'note', msg: `\`into_iter\` takes ownership of the receiver \`self\`, which moves \`${nome}\``, pronto: [`note: \`into_iter\` takes ownership of the receiver \`self\`, which moves \`${nome}\``, `{calha}--> ${STD}/library/core/src/iter/traits/collect.rs:312:17`] });
      filhos.push({ nivel: 'help', msg: `consider iterating over a slice of the \`${tipo}\`'s content to avoid moving into the \`for\` loop`, trocas: [{ trecho: { arq: mv.t.arq, lo: m.t.lo, hi: m.t.lo }, por: '&' }] });
    } else if (m.k === 'metodo') {
      const local = LOCAIS_DO_STD[m.fn.chave];
      const nomeDoMetodo = m.fn.dono ? `${nomeDoDono(m.fn)}::${m.fn.nome}` : m.fn.nome;
      if (local) filhos.push({ nivel: 'note', msg: '', pronto: [`note: \`${nomeDoMetodo}\` takes ownership of the receiver \`self\`, which moves \`${nome}\``, `{calha}--> ${STD}/${local}`] });
      else if (m.fn.item?.eu) filhos.push({ nivel: 'note', msg: `\`${nomeDoMetodo}\` takes ownership of the receiver \`self\`, which moves \`${nome}\``, rotulos: [{ trecho: m.fn.item.eu.t, texto: '', primario: true }] });
      const ponto = { arq: t.arq, lo: m.tPonto, hi: m.tPonto };
      if (m.fn.chave.startsWith('Option::')) {
        filhos.push({ nivel: 'help', msg: "consider calling `.as_ref()` to borrow the value's contents", trocas: [{ trecho: ponto, por: '.as_ref()' }] });
        filhos.push({ nivel: 'help', msg: "consider calling `.as_mut()` to mutably borrow the value's contents", trocas: [{ trecho: ponto, por: '.as_mut()' }] });
      }
      if (this.g.p.tracosDe.ehClone(this.g.p.u.resolver(movidoL.tipo))) filhos.push({ nivel: 'help', msg: 'you can `clone` the value and consume it, but this might not be your desired behavior', trocas: [{ trecho: ponto, por: '.clone()' }] });
    } else if (m.k === 'fecho') {
      const f = this.fontes.get(t.arq)!;
      const lin = f.linhaDe(m.e.t.lo);
      const stmtLinha = f.linha(lin);
      const recuo = stmtLinha.match(/^\s*/)![0];
      const original = movidoL.raiz!.nome;
      const novaLinha = stmtLinha.replace(new RegExp(`\\b${original}\\b`, 'g'), 'value');
      filhos.push({ nivel: 'help', msg: 'consider cloning the value before moving it into the closure', linhas: { trecho: { arq: t.arq, lo: f.inicios[lin - 1], hi: f.inicios[lin - 1] }, texto: [`${recuo}let value = ${original}.clone();`, novaLinha] } });
    } else if (inteiro && this.g.p.tracosDe.ehClone(this.g.p.u.resolver(movidoL.tipo))) {
      filhos.push({ nivel: 'help', msg: 'consider cloning the value if the performance cost is acceptable', trocas: [{ trecho: { arq: mv.t.arq, lo: mv.t.hi, hi: mv.t.hi }, por: '.clone()' }] });
    }
    this.erro('E0382', `${verbo} of ${parcial ? 'partially ' : ''}moved value: \`${parcial ? nomeDoLugar(L) : nome}\``, rotulos, filhos);
    void km;
  }


  conferirLeitura(n: No, a: Extract<Acao, { k: 'ler' }>, e: Estado) {
    this.marcarLeitura(a.lugar);
    if (this.semValor(n, a.lugar, e, a.t)) return;
    if (this.movido(n, a.lugar, e, a.t, false)) return;
    // ler um lugar que está emprestado como mutável
    for (const id of this.vivos(n)) {
      const emp = this.g.emprestimos[id];
      if (!sobrepoe(emp.lugar, a.lugar)) continue;
      if (a.mover && !a.inspecao) { this.erroDeMovimentoEmprestado(n, a, emp); return; }
      if (emp.mut) {
        const nome = nomeDoLugar(a.lugar);
        const uso = this.usoDepois(n, id);
        this.erro('E0503', `cannot use \`${nome}\` because it was mutably borrowed`, [
          { trecho: emp.t, texto: `\`${nomeDoLugar(emp.lugar)}\` is borrowed here`, primario: false },
          { trecho: a.t, texto: `use of borrowed \`${nomeDoLugar(emp.lugar)}\``, primario: true },
          ...(uso ? [{ trecho: uso, texto: 'borrow later used here', primario: false }] : []),
        ]);
        return;
      }
    }
    if (a.mover && !a.inspecao && !this.podeMover(a.lugar)) this.erroDeMoverDeReferencia(a);
  }

  erroDeMovimentoEmprestado(n: No, a: Extract<Acao, { k: 'ler' }>, emp: Emprestimo) {
    const nome = nomeDoLugar(a.lugar);
    const uso = this.usoDepois(n, emp.id);
    const rotulos: Rotulo[] = [];
    if (a.lugar.raiz && !a.lugar.proj.length) rotulos.push({ trecho: tDoNome(a.lugar.raiz), texto: `binding \`${a.lugar.raiz.nome}\` declared here`, primario: false });
    rotulos.push({ trecho: emp.t, texto: `borrow of \`${nomeDoLugar(emp.lugar)}\` occurs here`, primario: false });
    rotulos.push({ trecho: a.t, texto: `move out of \`${nome}\` occurs here`, primario: true });
    if (uso) rotulos.push({ trecho: uso, texto: 'borrow later used here', primario: false });
    const filhos: Filho[] = [];
    if (this.g.p.tracosDe.ehClone(this.g.p.u.resolver(a.lugar.tipo))) filhos.push({ nivel: 'help', msg: 'consider cloning the value if the performance cost is acceptable', trocas: [{ trecho: { arq: emp.t.arq, lo: emp.lugar.t.hi, hi: emp.lugar.t.hi }, por: '.clone()' }] });
    this.erro('E0505', `cannot move out of \`${nome}\` because it is borrowed`, rotulos, filhos);
  }

  erroDeMoverDeReferencia(a: Extract<Acao, { k: 'ler' }>) {
    const L = a.lugar;
    const tipo = nomeDoTipo(this.g.p.u.resolver(L.tipo), this.g.p.u);
    const ehClone = this.g.p.tracosDe.ehClone(this.g.p.u.resolver(L.tipo));
    const filhos: Filho[] = [];
    const t = a.t;
    if (L.indiceDe) {
      const tb = nomeDoTipo(this.g.p.u.resolver(L.indiceDe), this.g.p.u);
      const r = this.g.p.u.resolver(L.tipo);
      const adt = r.k === 'adt' ? this.g.p.adts.get(r.nome) : undefined;
      if (!ehClone && adt?.item && !adt.std) {
        const it = adt.item as ItemStruct | ItemEnum;
        filhos.push({ nivel: 'note', msg: `if \`${r.k === 'adt' ? r.nome : tipo}\` implemented \`Clone\`, you could clone the value`, rotulos: [
          { trecho: { arq: it.t.arq, lo: it.t.lo, hi: it.tNome.hi }, texto: 'consider implementing `Clone` for this type', primario: true },
          { trecho: t, texto: 'you could clone this value', primario: false },
        ] });
      }
      filhos.push({ nivel: 'help', msg: 'consider borrowing here', trocas: [{ trecho: { arq: t.arq, lo: t.lo, hi: t.lo }, por: '&' }] });
      if (ehClone) filhos.push({ nivel: 'help', msg: 'consider cloning the value if the performance cost is acceptable', trocas: [{ trecho: { arq: t.arq, lo: t.hi, hi: t.hi }, por: '.clone()' }] });
      this.erro('E0507', `cannot move out of index of \`${tb}\``, [{ trecho: t, texto: `move occurs because value has type \`${tipo}\`, which does not implement the \`Copy\` trait`, primario: true }], filhos);
      return;
    }
    const nome = nomeDoLugar(L);
    const ult = [...L.proj].reverse().find(p => p.k === 'deref') as { tipo: string } | undefined;
    const tipoRef = ult?.tipo === 'mut' ? 'mutable' : 'shared';
    filhos.push({ nivel: 'help', msg: 'consider borrowing here', trocas: [{ trecho: { arq: t.arq, lo: t.lo, hi: t.lo }, por: '&' }] });
    if (ehClone) filhos.push({ nivel: 'help', msg: 'consider cloning the value if the performance cost is acceptable', trocas: [{ trecho: { arq: t.arq, lo: t.hi, hi: t.hi }, por: '.clone()' }] });
    this.erro('E0507', `cannot move out of \`${nome}\` which is behind a ${tipoRef} reference`, [{ trecho: t, texto: `move occurs because \`${nome}\` has type \`${tipo}\`, which does not implement the \`Copy\` trait`, primario: true }], filhos);
  }

  conferirEmprestimo(n: No, a: Extract<Acao, { k: 'emprestar' }>, e: Estado) {
    this.marcarLeitura(a.lugar);
    if (this.semValor(n, a.lugar, e, a.t)) return;
    if (this.movido(n, a.lugar, e, a.t, true)) return;
    if (a.mut) {
      const m = mutabilidade(a.lugar);
      if (m.k === 'local') { this.erroDeImutavel(a, m.local); return; }
      if (m.k === 'ref') { this.erroAtrasDeRef(a.lugar, m.ate, a.tMut, 'borrow'); return; }
      this.marcarMudanca(a.lugar);
    }
    for (const id of this.vivos(n)) {
      if (id === a.emp) continue;
      const emp = this.g.emprestimos[id];
      if (emp.no === n.id) continue;
      if (!sobrepoe(emp.lugar, a.lugar)) continue;
      if (!a.mut && !emp.mut) continue;
      const nome = nomeDoLugar(a.lugar);
      const uso = this.usoDepois(n, id);
      const rot: Rotulo[] = [];
      if (a.mut && emp.mut) {
        rot.push({ trecho: emp.t, texto: 'first mutable borrow occurs here', primario: false });
        rot.push({ trecho: a.t, texto: 'second mutable borrow occurs here', primario: true });
        if (uso) rot.push({ trecho: uso, texto: 'first borrow later used here', primario: false });
        if (emp.fecho) rot.push({ trecho: emp.fecho.tUso, texto: `first borrow occurs due to use of \`${emp.fecho.nome}\` in closure`, primario: false });
        this.erro('E0499', `cannot borrow \`${nome}\` as mutable more than once at a time`, rot);
      } else if (a.mut) {
        rot.push({ trecho: emp.t, texto: 'immutable borrow occurs here', primario: false });
        rot.push({ trecho: a.t, texto: 'mutable borrow occurs here', primario: true });
        if (uso) rot.push({ trecho: uso, texto: 'immutable borrow later used here', primario: false });
        this.erro('E0502', `cannot borrow \`${nome}\` as mutable because it is also borrowed as immutable`, rot);
      } else {
        rot.push({ trecho: emp.t, texto: 'mutable borrow occurs here', primario: false });
        if (emp.fecho) rot.push({ trecho: emp.fecho.tUso, texto: `first borrow occurs due to use of \`${emp.fecho.nome}\` in closure`, primario: false });
        rot.push({ trecho: a.t, texto: 'immutable borrow occurs here', primario: true });
        if (uso) rot.push({ trecho: uso, texto: 'mutable borrow later used here', primario: false });
        this.erro('E0502', `cannot borrow \`${nome}\` as immutable because it is also borrowed as mutable`, rot);
      }
      return;
    }
  }

  marcarMudanca(L: Lugar) {
    if (!L.raiz) return;
    if (L.proj.some(p => p.k === 'deref' && p.tipo !== 'box')) return;
    this.mudados.add(L.raiz);
  }

  erroDeImutavel(a: Extract<Acao, { k: 'emprestar' }>, l: Local) {
    const nome = nomeDoLugar(a.lugar);
    this.erro('E0596', `cannot borrow \`${nome}\` as mutable, as it is not declared as mutable`, [{ trecho: a.tMut, texto: 'cannot borrow as mutable', primario: true }],
      [{ nivel: 'help', msg: 'consider changing this to be mutable', trocas: [{ trecho: { arq: l.t.arq, lo: l.t.lo, hi: l.t.lo }, por: 'mut ' }] }]);
  }

  /** Mudar através de uma referência comum: a sugestão é trocar o `&` por `&mut` onde a referência nasceu. */
  erroAtrasDeRef(L: Lugar, ate: Lugar, t: Trecho, como: 'borrow' | 'assign') {
    const nome = nomeDoLugar(L);
    const dono = ate.raiz && !ate.proj.length ? ate.raiz : undefined;
    const quem = dono ? dono.nome : nomeDoLugar(ate);
    const filhos: Filho[] = [];
    const onde = dono ? this.ondeNasceARef(dono) : undefined;
    if (onde !== undefined) filhos.push({ nivel: 'help', msg: 'consider changing this to be a mutable reference', trocas: [{ trecho: { arq: t.arq, lo: onde, hi: onde }, por: 'mut ' }] });
    if (como === 'borrow') this.erro('E0596', `cannot borrow \`${nome}\` as mutable, as it is behind a \`&\` reference`, [{ trecho: t, texto: `\`${quem}\` is a \`&\` reference, so it cannot be borrowed as mutable`, primario: true }], filhos);
    else this.erro('E0594', `cannot assign to \`${nome}\`, which is behind a \`&\` reference`, [{ trecho: t, texto: `\`${quem}\` is a \`&\` reference, so it cannot be written to`, primario: true }], filhos);
  }

  /** Onde o `&` da referência foi escrito: no tipo do parâmetro, no `&self` ou no valor do `let`. */
  ondeNasceARef(l: Local): number | undefined {
    const it = l.fn.item;
    if (l.eu && it?.eu?.ref) return it.eu.t.lo + 1;
    if (this.g.params.has(l) && it) {
      const p = it.params.find(x => x.pat.k === 'nome' && x.pat.nome === l.nome);
      if (p?.tipo.k === 'ref') return p.tipo.t.lo + 1;
      return undefined;
    }
    for (const n of this.g.nos) {
      if (n.a.k === 'definir' && n.a.local === l) {
        const f = this.fontes.get(l.t.arq);
        const t = n.a.tValor;
        if (f && Array.from(f.letras).slice(t.lo, t.lo + 1)[0] === '&') return t.lo + 1;
      }
    }
    return undefined;
  }

  conferirEscrita(n: No, a: Extract<Acao, { k: 'escrever' }>, e: Estado) {
    const L = a.lugar;
    if (a.composto) { this.marcarLeitura(L); if (this.semValor(n, L, e, a.t)) return; }
    if (L.proj.length && L.raiz && L.proj.every(p => p.k !== 'deref' || p.tipo === 'box')) {
      if (this.semValor(n, { ...L, proj: [] }, e, a.t)) return;
    }
    if (L.raiz && L.proj.some(ehDeref)) this.marcarLeitura({ ...L, proj: [] });
    // mutabilidade
    const m = mutabilidade(L);
    if (!L.proj.length && L.raiz) {
      const l = L.raiz;
      const ja = !e.certoSemValor.has(l);
      if (!l.mut && ja) {
        if (this.g.params.has(l)) {
          this.erro('E0384', `cannot assign to immutable argument \`${l.nome}\``, [{ trecho: a.t, texto: 'cannot assign to immutable argument', primario: true }],
            [{ nivel: 'help', msg: 'consider making this binding mutable', trocas: [{ trecho: { arq: l.t.arq, lo: l.t.lo, hi: l.t.lo }, por: 'mut ' }] }]);
        } else {
          const primeiros = [...(e.atribuidos.get(l) ?? [])].sort((x, y) => x - y);
          const p0 = primeiros.length ? this.g.nos[primeiros[0]] : undefined;
          const tPrimeiro = p0 && p0.a.k === 'escrever' ? p0.a.t : l.t;
          this.erro('E0384', `cannot assign twice to immutable variable \`${l.nome}\``, [
            { trecho: tPrimeiro, texto: `first assignment to \`${l.nome}\``, primario: false },
            { trecho: a.t, texto: 'cannot assign twice to immutable variable', primario: true },
          ], [{ nivel: 'help', msg: 'consider making this binding mutable', trocas: [{ trecho: { arq: l.t.arq, lo: l.t.lo, hi: l.t.lo }, por: 'mut ' }] }]);
        }
        return;
      }
      if (ja) this.mudados.add(l);
    } else if (m.k === 'local') {
      this.erro('E0594', `cannot assign to \`${nomeDoLugar(L)}\`, as \`${m.local.nome}\` is not declared as mutable`, [{ trecho: a.t, texto: 'cannot assign', primario: true }],
        [{ nivel: 'help', msg: 'consider changing this to be mutable', trocas: [{ trecho: { arq: m.local.t.arq, lo: m.local.t.lo, hi: m.local.t.lo }, por: 'mut ' }] }]);
      return;
    } else if (m.k === 'ref') {
      this.erroAtrasDeRef(L, m.ate, L.proj[L.proj.length - 1]?.k === 'deref' ? { arq: a.t.arq, lo: a.t.lo, hi: L.t.hi } : a.t, 'assign');
      return;
    } else this.marcarMudanca(L);
    // escrever no que está emprestado
    for (const id of this.vivos(n)) {
      const emp = this.g.emprestimos[id];
      if (!sobrepoe(emp.lugar, L)) continue;
      if (L.proj.some(ehDeref) && emp.lugar.proj.length < L.proj.length) continue;
      const nome = nomeDoLugar(L);
      const uso = this.usoDepois(n, id);
      this.erro('E0506', `cannot assign to \`${nome}\` because it is borrowed`, [
        { trecho: emp.t, texto: `\`${nomeDoLugar(emp.lugar)}\` is borrowed here`, primario: false },
        { trecho: a.t, texto: `\`${nome}\` is assigned to here but it was already borrowed`, primario: true },
        ...(uso ? [{ trecho: uso, texto: 'borrow later used here', primario: false }] : []),
      ]);
      return;
    }
  }

  conferirMorte(n: No, a: Extract<Acao, { k: 'morrer' }>) {
    const vivos = this.vivos(n);
    for (const l of a.locais) {
      for (const id of vivos) {
        const emp = this.g.emprestimos[id];
        if (emp.lugar.raiz !== l || emp.lugar.proj.some(p => p.k === 'deref' && p.tipo !== 'box')) continue;
        const uso = this.usoDepois(n, id);
        const chave = `E0597:${id}`;
        if (this.relatados.has(chave)) continue;
        this.relatados.add(chave);
        this.erro('E0597', `\`${l.nome}\` does not live long enough`, [
          { trecho: tDoNome(l), texto: `binding \`${l.nome}\` declared here`, primario: false },
          { trecho: emp.lugar.indiceDe ? emp.t : emp.t, texto: 'borrowed value does not live long enough', primario: true },
          { trecho: a.t, texto: `\`${l.nome}\` dropped here while still borrowed`, primario: false },
          ...(uso ? [{ trecho: uso, texto: 'borrow later used here', primario: false }] : []),
        ]);
      }
    }
  }

  conferirRetorno(_n: No, a: Extract<Acao, { k: 'retornar' }>, e: Estado) {
    const emps = new Set<number>();
    for (const v of a.fontes) for (const x of e.contem.get(v) ?? []) emps.add(x);
    for (const id of emps) {
      const emp = this.g.emprestimos[id];
      const l = emp.lugar.raiz;
      if (!l || l.fn !== this.g.fn) continue;
      if (emp.lugar.proj.some(p => p.k === 'deref' && p.tipo !== 'box')) continue;
      const ret = a.e;
      const direto = ret && ret.k === 'ref' && ret.e.k === 'caminho';
      if (direto) {
        this.erro('E0515', `cannot return reference to local variable \`${l.nome}\``, [{ trecho: a.t, texto: 'returns a reference to data owned by the current function', primario: true }]);
      } else {
        this.erro('E0515', `cannot return value referencing ${this.g.params.has(l) ? 'function parameter' : 'local variable'} \`${l.nome}\``, [
          { trecho: a.t, texto: 'returns a value referencing data owned by the current function', primario: true },
          { trecho: emp.t, texto: `\`${l.nome}\` is borrowed here`, primario: false },
        ]);
      }
      return;
    }
  }

  // ----- avisos -----

  avisosDeMut(notas: Set<string>) {
    const locais = this.g.p.locais.filter(l => l.fn === this.g.fn && l.fecho === undefined && l.tMut && !l.eu);
    locais.sort((a, b) => a.t.lo - b.t.lo);
    for (const l of locais) {
      if (this.mudados.has(l)) continue;
      const filhos: Filho[] = [];
      if (!notas.has('unused_mut')) { notas.add('unused_mut'); filhos.push({ nivel: 'note', msg: '`#[warn(unused_mut)]` (part of `#[warn(unused)]`) on by default' }); }
      const d = diagnostico('warning', 'variable does not need to be mutable', [
        { trecho: { arq: l.t.arq, lo: l.tMut!.lo, hi: l.t.lo }, texto: 'help: remove this `mut`', primario: false },
        { trecho: tDoNome(l), texto: '', primario: true },
      ], { filhos, fase: 5 });
      d.ordem = l.t.lo;
      d.sugestoes = 1;
      this.out.avisosMut.push(d);
    }
  }

  avisosDeVida(notas: Set<string>) {
    const locais = this.g.p.locais.filter(l => l.fn === this.g.fn && l.fecho === undefined && !l.eu && !l.nome.startsWith('_'));
    locais.sort((a, b) => a.t.lo - b.t.lo);
    const lidosDeVerdade = new Set<Local>();
    const escritos = new Set<Local>();
    for (const n of this.g.nos) {
      if (!this.ent[n.id]) continue;
      const a = n.a;
      const raiz = (L: Lugar) => L.raiz;
      if (a.k === 'ler' || a.k === 'emprestar') { const r = raiz(a.lugar); if (r) lidosDeVerdade.add(r); }
      if (a.k === 'escrever' && a.lugar.raiz) {
        if (a.lugar.proj.some(ehDeref)) lidosDeVerdade.add(a.lugar.raiz);
        else if (a.lugar.proj.length) lidosDeVerdade.add(a.lugar.raiz);
        else escritos.add(a.lugar.raiz);
      }
      if (a.k === 'usar') for (const v of a.vars) { const l = this.g.localDe.get(v); if (l) lidosDeVerdade.add(l); }
    }
    const semUso: Local[] = [];
    for (const l of locais) {
      if (lidosDeVerdade.has(l)) continue;
      semUso.push(l);
      const filhos: Filho[] = [];
      const nota = () => { if (!notas.has('unused_variables')) { notas.add('unused_variables'); filhos.push({ nivel: 'note', msg: '`#[warn(unused_variables)]` (part of `#[warn(unused)]`) on by default' }); } };
      let d: DiagnosticoRust;
      if (escritos.has(l)) {
        filhos.push({ nivel: 'note', msg: `consider using \`_${l.nome}\` instead` });
        nota();
        d = diagnostico('warning', `variable \`${l.nome}\` is assigned to, but never used`, [{ trecho: l.tMut ? { arq: l.t.arq, lo: l.tMut.lo, hi: l.t.hi } : l.t, texto: '', primario: true }], { filhos, fase: 5 });
      } else {
        nota();
        d = diagnostico('warning', `unused variable: \`${l.nome}\``, [{ trecho: l.t, texto: `help: if this is intentional, prefix it with an underscore: \`_${l.nome}\``, primario: true }], { filhos, fase: 5 });
        d.sugestoes = 1;
      }
      d.ordem = l.t.lo;
      this.out.avisosVida.push(d);
    }
    // valores atribuídos que ninguém lê
    const atribuicoes: DiagnosticoRust[] = [];
    for (const n of this.g.nos) {
      if (!this.ent[n.id]) continue;
      const a = n.a;
      let l: Local | undefined;
      let tPrim: Trecho | undefined;
      if (a.k === 'definir' && !a.param && a.tValor !== a.local.t) { l = a.local; tPrim = a.tValor; }
      if (a.k === 'escrever' && a.lugar.raiz && !a.lugar.proj.length) { l = a.lugar.raiz; tPrim = a.t; }
      if (!l || !tPrim || l.nome.startsWith('_') || l.eu || l.fecho !== undefined) continue;
      if (semUso.includes(l) && !escritos.has(l)) continue;
      if (semUso.includes(l) && a.k === 'definir') {
        // a primeira atribuição de quem nunca é lido: o "assigned to, but never used" já fala dela
        if (!this.lidoDepois(n, l)) continue;
      }
      const v = this.g.var(l);
      if (this.vivosDepois[n.id].has(v) || this.lidoDepois(n, l)) continue;
      const sobrescrita = this.sobrescritaDepois(n, l);
      const filhos: Filho[] = [];
      const rot: Rotulo[] = [];
      if (sobrescrita) {
        rot.push({ trecho: tPrim, texto: 'this value is reassigned later and never used', primario: true });
        rot.push({ trecho: sobrescrita, texto: `\`${l.nome}\` is overwritten here before the previous value is read`, primario: false });
      } else {
        rot.push({ trecho: tPrim, texto: '', primario: true });
        filhos.push({ nivel: 'help', msg: 'maybe it is overwritten before being read?' });
      }
      if (!notas.has('unused_assignments')) { notas.add('unused_assignments'); filhos.unshift({ nivel: 'note', msg: '`#[warn(unused_assignments)]` (part of `#[warn(unused)]`) on by default' }); }
      const d = diagnostico('warning', `value assigned to \`${l.nome}\` is never read`, rot, { filhos, fase: 5 });
      d.ordem = tPrim.lo;
      atribuicoes.push(d);
    }
    this.out.avisosAtrib.push(...atribuicoes);
  }

  /** Alguém lê o local depois deste nó, antes de ele ser escrito de novo? */
  lidoDepois(n: No, l: Local): boolean {
    const v = this.g.var(l);
    const vistos = new Set<number>();
    const fila = [...n.succ];
    while (fila.length) {
      const id = fila.shift()!;
      if (vistos.has(id)) continue;
      vistos.add(id);
      const m = this.g.nos[id];
      if (this.usos(m, true).includes(v)) return true;
      if (this.defs(m).includes(v)) continue;
      fila.push(...m.succ);
    }
    return false;
  }

  sobrescritaDepois(n: No, l: Local): Trecho | undefined {
    const v = this.g.var(l);
    const vistos = new Set<number>();
    const fila = [...n.succ];
    while (fila.length) {
      const id = fila.shift()!;
      if (vistos.has(id)) continue;
      vistos.add(id);
      const m = this.g.nos[id];
      if (m.a.k === 'escrever' && m.a.lugar.raiz === l && !m.a.lugar.proj.length) return m.a.t;
      if (this.defs(m).includes(v)) continue;
      fila.push(...m.succ);
    }
    return undefined;
  }
}

const STD = '/rustc/2d8144b7880597b6e6d3dfd63a9a9efae3f533d3';
/** Onde o std declara o `self` por valor de cada método que a vereda usa (rustc 1.97.0). */
const LOCAIS_DO_STD: Record<string, string> = {
  'Option::unwrap': 'library/core/src/option.rs:1010:24',
};

function nomeDoDono(fn: InfoFn): string {
  const nome = fn.chave.split('::')[0];
  if (nome === 'Option' || nome === 'Result' || nome === 'Vec') return `${nome}::<T>`;
  return nome;
}

function valorDeExemplo(p: Programa, t: Tipo): string {
  const r = p.u.resolver(t);
  if (r.k === 'prim') {
    if (r.n === 'bool') return 'false';
    if (r.n === 'f64' || r.n === 'f32') return '3.14';
    if (r.n === 'char') return "'x'";
    return '42';
  }
  if (r.k === 'adt' && r.nome === 'String') return 'String::new()';
  if (r.k === 'adt' && r.nome === 'Vec') return 'vec![]';
  return 'value';
}

// ---------------- a entrada ----------------

export interface ResultadoDoEmprestimo { erros: DiagnosticoRust[]; avisos: DiagnosticoRust[] }

/** Roda o verificador nas funções sem erro de tipo, na ordem do arquivo, e devolve os diagnósticos já na ordem do rustc. */
export function verificarEmprestimos(p: Programa, fns: InfoFn[], g: Global): DiagnosticoRust[] {
  const notas: Set<string> = (g as Global & { notasDeLint?: Set<string> }).notasDeLint ??= new Set();
  const saida: DiagnosticoRust[] = [];
  const ordenadas = [...fns].filter(f => f.item?.corpo).sort((a, b) => a.item!.t.lo - b.item!.t.lo);
  ordenadas.forEach((fn, i) => {
    const grafo = new Grafo(p, fn);
    grafo.construir(fn.item!);
    const an = new Analise(grafo, g, g.fontes);
    an.paraFrente();
    an.paraTras();
    an.conferir();
    an.avisosDeMut(notas);
    an.avisosDeVida(notas);
    const base = (i + 1) * 1e8;
    const ordem = (ds: DiagnosticoRust[], k: number) => { ds.sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0)); ds.forEach((d, j) => { d.ordem = base + k * 1e7 + j; }); };
    ordem(an.out.avisosMut, 0);
    ordem(an.out.erros, 1);
    ordem(an.out.avisosVida, 2);
    ordem(an.out.avisosAtrib, 3);
    saida.push(...an.out.avisosMut, ...an.out.erros, ...an.out.avisosVida, ...an.out.avisosAtrib);
  });
  return saida;
}

export { nomeDoLugar };
