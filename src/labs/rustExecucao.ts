import type { Expr, Bloco, Padrao, Condicao } from './rustSintaxe';
import type { Programa, InfoFn, Local, Resolucao } from './rustAnalisador';
import { ForaDoSimuladorRust, type Fonte } from './rustLexico';
import { limites, ehInteiro, type Tipo } from './rustTipos';
import {
  Letra, UNIDADE, MOVIDO, lugarDe, ehObj, abrir, abrirTudo, texto, itensDe, formatar, display, debug, igual, comparar, clonar, decimalDisplay,
  type Valor, type Lugar, type Especificacao,
} from './rustValores';

/**
 * O executor do simulador de Rust da CC-SI004: anda pela árvore já
 * verificada e roda o programa.
 *
 * Uma referência é um lugar — a variável, o campo, o item do vetor —, e não
 * uma cópia: `&mut v` deixa a função mudar o `v` de quem chamou, como no
 * Rust. Ler um lugar de tipo `Copy` faz uma cópia; ler um lugar de outro
 * tipo move o valor, e quem estava lá fica marcado como movido. É essa marca
 * que faz o `drop` rodar só no dono de verdade, na hora em que ele sai de
 * cena e na ordem inversa da declaração — que é o que a comparação com o
 * `free` do C da CC-SI001 mostra.
 *
 * O pânico escreve a mensagem do Rust no canal de erro e desenrola: os
 * `drop` dos valores vivos rodam no caminho de volta, e o processo termina
 * com 101. O `process::exit` não desenrola nada.
 */

export interface OpcoesDaExecucaoRust {
  entrada?: string;
  args?: string[];
  arquivos?: Record<string, string>;
  limiteDePassos?: number;
  /** O número da thread que o pânico escreve (`thread 'main' (N)`). */
  idDaThread?: number;
}

export interface ResultadoDaExecucaoRust {
  saida: string;
  erro: string;
  partes: { canal: 'saida' | 'erro'; texto: string }[];
  codigo: number;
  arquivos: Record<string, string>;
  passos: number;
  limite: boolean;
}

export class ForaDoSimuladorRustExec extends ForaDoSimuladorRust {}
class Panico extends Error {}
class Sair extends Error { constructor(public codigo: number) { super('exit'); } }
class LimiteRust extends Error {}
class Quebra { constructor(public rotulo?: string, public valor: Valor = UNIDADE) {} }
class Continua { constructor(public rotulo?: string) {} }
class Retorna { constructor(public valor: Valor) {} }

interface Celula { v: Valor | typeof MOVIDO }
interface Quadro { celulas: Map<Local, Celula>; pai?: Quadro }

const RESERVA = { v: UNIDADE } as Celula;

export class ExecutorRust {
  partes: ResultadoDaExecucaoRust['partes'] = [];
  passos = 0;
  limite: number;
  arquivos: Record<string, string>;
  entrada: string[];
  posEntrada = 0;
  temDrops: boolean;
  fontes: Map<string, Fonte>;
  consts = new Map<string, Valor>();
  idDaThread: number;

  constructor(public p: Programa, fontes: Map<string, Fonte>, public op: OpcoesDaExecucaoRust = {}) {
    this.fontes = fontes;
    this.limite = op.limiteDePassos ?? 3_000_000;
    this.arquivos = { ...(op.arquivos ?? {}) };
    const e = op.entrada ?? '';
    this.entrada = e === '' ? [] : e.split(/(?<=\n)/);
    this.temDrops = p.impls.some(i => i.traco === 'Drop' && !i.std);
    this.idDaThread = op.idDaThread ?? 2741;
  }

  escrever(canal: 'saida' | 'erro', t: string) {
    if (!t) return;
    const ult = this.partes[this.partes.length - 1];
    if (ult && ult.canal === canal) ult.texto += t;
    else this.partes.push({ canal, texto: t });
  }

  passo() { if (++this.passos > this.limite) throw new LimiteRust(); }

  executar(): ResultadoDaExecucaoRust {
    let codigo = 0;
    let limite = false;
    try {
      const main = this.p.fns.get('main')!;
      const r = this.chamarFn(main, []);
      const rr = abrir(r);
      if (ehObj(rr) && rr.k === 'E' && rr.adt === 'Result' && rr.v === 'Err') {
        this.escrever('erro', `Error: ${debug(rr.campos[0], false, this.escritor)}\n`);
        codigo = 1;
      }
    } catch (e) {
      if (e instanceof Panico) codigo = 101;
      else if (e instanceof Sair || e instanceof SairDoNativo) codigo = e.codigo;
      else if (e instanceof LimiteRust) { limite = true; codigo = -1; }
      else throw e;
    }
    const saida = this.partes.filter(x => x.canal === 'saida').map(x => x.texto).join('');
    const erro = this.partes.filter(x => x.canal === 'erro').map(x => x.texto).join('');
    return { saida, erro, partes: this.partes, codigo, arquivos: this.arquivos, passos: this.passos, limite };
  }

  // ---------------- pânico ----------------

  onde(e: Expr | { t: { arq: string; lo: number } }): string {
    const f = this.fontes.get(e.t.arq)!;
    return `${e.t.arq}:${f.linhaDe(e.t.lo)}:${f.colunaDe(e.t.lo)}`;
  }

  /**
   * O índice de um arranjo é conta da linguagem, e o pânico aponta a
   * expressão inteira; o de Vec, String e HashMap é a chamada a `Index`, e
   * aponta o colchete.
   */
  ondeDoIndice(e: Expr): string {
    if (e.k !== 'indice') return this.onde(e);
    let t = this.p.u.raso(this.p.anot.tipos.get(e.e.id) ?? { k: 'erro' });
    while (t.k === 'ref') t = this.p.u.raso(t.alvo);
    if (t.k === 'arranjo' && t.n !== undefined) return this.onde(e);
    return this.onde({ t: { arq: e.t.arq, lo: e.e.t.hi } });
  }

  panico(lugar: string, msg: string): never {
    this.escrever('erro', `\nthread 'main' (${this.idDaThread}) panicked at ${lugar}:\n${msg}\nnote: run with \`RUST_BACKTRACE=1\` environment variable to display a backtrace\n`);
    throw new Panico(msg);
  }

  // ---------------- funções ----------------

  chamarFn(fn: InfoFn, args: Valor[], quem?: Expr): Valor {
    this.passo();
    if (fn.std || !fn.item?.corpo) return this.nativo(fn.chave, args[0], args.slice(1), quem, fn);
    const it = fn.item;
    const q: Quadro = { celulas: new Map() };
    const params: Local[] = [];
    let k = 0;
    if (it.eu) {
      const self = this.localDoSelf(fn);
      q.celulas.set(self, { v: args[k++] });
      params.push(self);
    }
    for (const p of it.params) {
      const ls = this.casar(p.pat, args[k++], undefined, q, 'valor');
      if (ls) params.push(...ls);
    }
    try {
      const r = this.bloco(it.corpo!, q);
      return r;
    } catch (e) {
      if (e instanceof Retorna) return e.valor;
      throw e;
    } finally {
      this.sairDeCena(params, q, true);
    }
  }

  localDoSelf(fn: InfoFn): Local {
    const l = this.p.locais.find(x => x.eu && x.fn === fn);
    if (!l) throw new Error('self sem local');
    return l;
  }

  // ---------------- blocos ----------------

  bloco(b: Bloco, q: Quadro): Valor {
    const declarados: Local[] = [];
    let saindoNormal = false;
    try {
      for (const s of b.stmts) {
        this.passo();
        if (s.k === 'let') {
          if (!s.init) {
            const ls = this.declararSemValor(s.pat, q);
            declarados.push(...ls);
            continue;
          }
          const v = this.valor(s.init, q);
          if (s.senao) {
            const ls = this.casar(s.pat, v, this.lugarSeHouver(s.init, q), q, 'valor', true);
            if (!ls) { this.bloco(s.senao, q); throw new Error('let-else que não diverge'); }
            declarados.push(...ls);
            continue;
          }
          const ls = this.casar(s.pat, v, this.lugarSeHouver(s.init, q), q, 'valor');
          if (ls) declarados.push(...ls);
          if (this.temDrops && s.pat.k === 'curinga' && !this.ehLugar(s.init)) this.soltar(v);
          continue;
        }
        if (s.k === 'expr') {
          const v = this.valor(s.e, q);
          if (this.temDrops && !this.ehLugar(s.e)) this.soltar(v);
        }
      }
      const r = b.fim ? this.valor(b.fim, q) : UNIDADE;
      saindoNormal = true;
      return r;
    } finally {
      void saindoNormal;
      this.sairDeCena(declarados, q, false);
    }
  }

  /** Os valores que saem de cena: `drop` na ordem inversa da declaração. */
  sairDeCena(locais: Local[], q: Quadro, saiDoQuadro: boolean) {
    if (!this.temDrops) return;
    if (this.saindo) return;
    for (let i = locais.length - 1; i >= 0; i--) {
      const c = q.celulas.get(locais[i]);
      if (!c || c.v === MOVIDO) continue;
      if (locais[i].modo !== 'valor') continue;
      const v = c.v;
      c.v = MOVIDO;
      this.soltar(v);
    }
    void saiDoQuadro;
  }
  saindo = false;

  /** O `drop` de um valor: o do programa primeiro, depois os campos. */
  soltar(v: Valor | typeof MOVIDO) {
    if (v === MOVIDO || !ehObj(v)) return;
    switch (v.k) {
      case 'T': case 'E': {
        const im = this.p.impls.find(i => i.traco === 'Drop' && !i.std && this.adtDe(i.alvo) === v.adt);
        if (im) {
          const f = im.metodos.get('drop')!;
          const cel = { v: v as Valor };
          this.chamarFn(f, [{ k: 'R', lugar: lugarDe(cel as unknown as Record<string, Valor>, 'v'), mut: true }]);
        }
        for (const c of v.campos) this.soltar(c);
        return;
      }
      case 'V': case 'A': for (const x of v.itens) this.soltar(x); return;
      case 'U': for (const x of v.itens) this.soltar(x); return;
      case 'B': this.soltar(v.v); return;
      case 'M': for (const x of v.chaves) this.soltar(x); for (const x of v.valores) this.soltar(x); return;
    }
  }

  adtDe(t: Tipo): string | undefined { const r = this.p.u.raso(t); return r.k === 'adt' ? r.nome : undefined; }

  declararSemValor(p: Padrao, q: Quadro): Local[] {
    const l = this.p.anot.locais.get(p.id);
    if (!l) return [];
    q.celulas.set(l, { v: MOVIDO });
    return [l];
  }

  // ---------------- lugares ----------------

  ehLugar(e: Expr): boolean {
    if (e.k === 'paren') return this.ehLugar(e.e);
    if (e.k === 'caminho') return this.p.anot.caminhos.get(e.id)?.k === 'local';
    return e.k === 'campo' || e.k === 'indice' || (e.k === 'un' && e.op === '*');
  }

  lugarSeHouver(e: Expr, q: Quadro): Lugar | undefined {
    return this.ehLugar(e) ? this.lugar(e, q) : undefined;
  }

  celula(l: Local, q: Quadro): Celula {
    for (let x: Quadro | undefined = q; x; x = x.pai) {
      const c = x.celulas.get(l);
      if (c) return c;
    }
    return RESERVA;
  }

  lugar(e: Expr, q: Quadro): Lugar {
    switch (e.k) {
      case 'paren': return this.lugar(e.e, q);
      case 'caminho': {
        const r = this.p.anot.caminhos.get(e.id);
        if (r?.k === 'local') {
          const c = this.celula(r.local, q);
          return { ler: () => c.v as Valor, escrever: v => { c.v = v; } };
        }
        const v = this.valor(e, q);
        const cel = { v };
        return lugarDe(cel as unknown as Record<string, Valor>, 'v');
      }
      case 'campo': {
        const base = this.lugarDaBase(e.e, q, this.p.anot.campos.get(e.id)?.derefs ?? 0);
        const info = this.p.anot.campos.get(e.id);
        const obj = abrir(base.ler());
        const i = info?.indice ?? Number(e.nome);
        if (ehObj(obj) && (obj.k === 'T' || obj.k === 'E')) return lugarDe(obj.campos, i);
        if (ehObj(obj) && obj.k === 'U') return lugarDe(obj.itens, i);
        throw new Error(`campo de ${JSON.stringify(obj)}`);
      }
      case 'indice': {
        const base = abrirTudo(this.valorSemMover(e.e, q));
        const i = this.valor(e.i, q);
        if (ehObj(base) && base.k === 'M') {
          const j = base.chaves.findIndex(k => igual(k, i));
          if (j < 0) this.panico(this.ondeDoIndice(e), 'key not found');
          return lugarDe(base.valores, j);
        }
        const { lista, ini, fim } = itensDe(base);
        const n = Number(abrir(i) as bigint);
        if (n < 0 || n >= fim - ini) this.panico(this.ondeDoIndice(e), `index out of bounds: the len is ${fim - ini} but the index is ${n}`);
        return lugarDe(lista, ini + n);
      }
      case 'un': {
        if (e.op === '*') {
          const v = abrir1(this.valorSemMover(e.e, q));
          if (ehObj(v) && v.k === 'R') return v.lugar;
          if (ehObj(v) && v.k === 'B') return lugarDe(v as unknown as Record<string, Valor>, 'v');
          return { ler: () => v, escrever: () => { /* nada */ } };
        }
        break;
      }
    }
    const v = this.valor(e, q);
    const cel = { v };
    return lugarDe(cel as unknown as Record<string, Valor>, 'v');
  }

  /** O lugar de uma base de campo, depois dos derefs automáticos (`self.nome` com `self: &Self`). */
  lugarDaBase(e: Expr, q: Quadro, derefs: number): Lugar {
    let l = this.lugar(e, q);
    for (let i = 0; i < derefs; i++) {
      const v = l.ler();
      if (ehObj(v) && v.k === 'R') l = v.lugar;
      else if (ehObj(v) && v.k === 'B') l = lugarDe(v as unknown as Record<string, Valor>, 'v');
    }
    return l;
  }

  /** O valor de um lugar sem tirá-lo de lá (para emprestar, comparar, escrever). */
  valorSemMover(e: Expr, q: Quadro): Valor {
    if (this.ehLugar(e)) {
      const v = this.lugar(e, q).ler();
      if (v === (MOVIDO as unknown)) throw new ForaDoSimuladorRustExec('[simulador] Leitura de um valor já movido.');
      return v;
    }
    return this.valor(e, q);
  }

  ehCopy(e: Expr): boolean {
    const t = this.p.anot.tipos.get(e.id);
    return !t || this.p.tracosDe.ehCopy(t);
  }

  // ---------------- expressões ----------------

  valor(e: Expr, q: Quadro): Valor {
    this.passo();
    switch (e.k) {
      case 'lit': return this.literal(e);
      case 'paren': return this.valor(e.e, q);
      case 'caminho': {
        const r = this.p.anot.caminhos.get(e.id);
        if (r?.k === 'local') {
          const c = this.celula(r.local, q);
          const v = c.v;
          if (v === MOVIDO) throw new ForaDoSimuladorRustExec('[simulador] Leitura de um valor já movido.');
          if (this.ehCopy(e)) return ehObj(v) && v.k !== 'R' && v.k !== 'F' ? clonar(v) : v;
          if (this.temDrops) c.v = MOVIDO;
          return v;
        }
        return this.valorDeResolucao(r, e);
      }
      case 'campo': case 'indice': {
        const l = this.lugar(e, q);
        const v = l.ler();
        if (this.ehCopy(e)) return ehObj(v) && v.k !== 'R' && v.k !== 'F' ? clonar(v) : v;
        if (this.temDrops) l.escrever(MOVIDO as unknown as Valor);
        return v;
      }
      case 'un': return this.unario(e, q);
      case 'ref': {
        if (e.e.k === 'indice' && this.p.u.raso(this.p.anot.tipos.get(e.e.id) ?? { k: 'erro' }).k === 'arranjo') {
          return { k: 'R', lugar: this.fatiar(e.e, q), mut: e.mut };
        }
        if (e.e.k === 'indice') {
          const ti = this.p.u.raso(this.p.anot.tipos.get(e.e.id) ?? { k: 'erro' });
          if (ti.k === 'prim' && ti.n === 'str') return this.fatiarTexto(e.e, q);
        }
        if (this.ehLugar(e.e)) return { k: 'R', lugar: this.lugar(e.e, q), mut: e.mut };
        const v = this.valor(e.e, q);
        const cel = { v };
        return { k: 'R', lugar: lugarDe(cel as unknown as Record<string, Valor>, 'v'), mut: e.mut };
      }
      case 'bin': return this.binario(e, q);
      case 'atrib': return this.atribuir(e, q);
      case 'chamada': return this.chamada(e, q);
      case 'metodo': return this.metodo(e, q);
      case 'cast': return this.converter(e, q);
      case 'bloco': {
        if (e.rotulo) {
          try { return this.bloco(e.b, q); } catch (x) { if (x instanceof Quebra && x.rotulo === e.rotulo) return x.valor; throw x; }
        }
        return this.bloco(e.b, q);
      }
      case 'se': {
        const c = this.condicao(e.cond, q);
        if (c.ok) {
          try { return this.bloco(e.entao, c.q); } finally { this.sairDeCena(c.locais, c.q, false); }
        }
        return e.senao ? this.valor(e.senao, q) : UNIDADE;
      }
      case 'casar': return this.casarExpr(e, q);
      case 'enquanto': {
        for (;;) {
          this.passo();
          const c = this.condicao(e.cond, q);
          if (!c.ok) break;
          try { this.bloco(e.corpo, c.q); } catch (x) {
            if (x instanceof Quebra && (!x.rotulo || x.rotulo === e.rotulo)) break;
            if (x instanceof Continua && (!x.rotulo || x.rotulo === e.rotulo)) continue;
            throw x;
          } finally { this.sairDeCena(c.locais, c.q, false); }
        }
        return UNIDADE;
      }
      case 'laco': {
        for (;;) {
          this.passo();
          try { this.bloco(e.corpo, q); } catch (x) {
            if (x instanceof Quebra && (!x.rotulo || x.rotulo === e.rotulo)) return x.valor;
            if (x instanceof Continua && (!x.rotulo || x.rotulo === e.rotulo)) continue;
            throw x;
          }
        }
      }
      case 'para': return this.para(e, q);
      case 'quebra': throw new Quebra(e.rotulo, e.valor ? this.valor(e.valor, q) : UNIDADE);
      case 'continua': throw new Continua(e.rotulo);
      case 'retorna': throw new Retorna(e.valor ? this.valor(e.valor, q) : UNIDADE);
      case 'fecho': return this.criarFecho(e, q);
      case 'macro': return this.macro(e, q);
      case 'estrutura': return this.estrutura(e, q);
      case 'tupla': return e.itens.length ? { k: 'U', itens: e.itens.map(x => this.valor(x, q)) } : UNIDADE;
      case 'arranjo': return { k: 'A', itens: e.itens.map(x => this.valor(x, q)) };
      case 'repeticao': {
        const item = this.valor(e.item, q);
        const n = Number(abrir(this.valor(e.n, q)) as bigint);
        return { k: 'A', itens: Array.from({ length: n }, () => clonar(item)) };
      }
      case 'intervalo': {
        const t = this.p.u.raso(this.p.anot.tipos.get(e.id)!);
        const nt = t.k === 'adt' ? this.p.u.raso(t.args[0]) : t;
        const tipo = nt.k === 'prim' ? nt.n : 'i32';
        return { k: 'Rg', a: e.a ? abrir(this.valor(e.a, q)) as bigint : undefined, b: e.b ? abrir(this.valor(e.b, q)) as bigint : undefined, inclusivo: e.inclusivo, tipo };
      }
      case 'tentar': {
        const v = abrir(this.valor(e.e, q));
        if (!ehObj(v) || v.k !== 'E') throw new Error('? em valor que não é Result nem Option');
        if (v.v === 'Ok' || v.v === 'Some') return v.campos[0];
        if (v.v === 'None') throw new Retorna(v);
        throw new Retorna(this.converterErro(v, e));
      }
    }
  }

  /** `?` converte o erro pelo `From`: num `Box<dyn Error>`, o erro vai na caixa. */
  converterErro(v: Extract<Valor, { k: 'E' }>, e: Expr): Valor {
    void e;
    return v;
  }

  literal(e: Extract<Expr, { k: 'lit' }>): Valor {
    switch (e.tipo) {
      case 'int': {
        const t = this.p.u.raso(this.p.anot.tipos.get(e.id) ?? { k: 'erro' });
        if (t.k === 'prim' && (t.n === 'f64' || t.n === 'f32')) return Number(e.valor);
        return e.valor as bigint;
      }
      case 'float': return e.valor as number;
      case 'str': return e.valor as string;
      case 'char': return new Letra(e.valor as string);
      case 'bool': return e.valor as boolean;
    }
  }

  valorDeResolucao(r: Resolucao | undefined, e: Expr): Valor {
    if (!r) throw new Error('caminho sem resolução');
    switch (r.k) {
      case 'fn': {
        const fn = r.fn;
        return { k: 'F', nome: fn.chave, chamar: args => this.chamarFn(fn, args, e) };
      }
      case 'const': {
        if (r.std) return constanteDoStd(r.std);
        const ja = this.consts.get(r.nome);
        if (ja !== undefined) return clonar(ja);
        const v = this.valor(r.valor!, { celulas: new Map() });
        this.consts.set(r.nome, v);
        return clonar(v);
      }
      case 'variante': {
        const v = r.adt.variantes?.find(x => x.nome === r.variante);
        if (v?.tupla?.length) {
          const adt = r.adt.nome, nome = r.variante;
          return { k: 'F', nome: `${adt}::${nome}`, chamar: args => ({ k: 'E', adt, v: nome, campos: args }) };
        }
        return { k: 'E', adt: r.adt.nome, v: r.variante, campos: [] };
      }
      case 'estrutura': {
        if (r.adt.tupla) { const adt = r.adt.nome; return { k: 'F', nome: adt, chamar: args => ({ k: 'T', adt, campos: args }) }; }
        return { k: 'T', adt: r.adt.nome, campos: [] };
      }
      default: throw new Error('caminho sem valor');
    }
  }

  tipoDe(e: Expr): Tipo | undefined {
    const t = this.p.anot.tipos.get(e.id);
    return t ? this.p.u.resolver(t) : undefined;
  }

  nomeIntDe(e: Expr): string | undefined {
    const t = this.tipoDe(e);
    if (!t) return undefined;
    let r = t;
    while (r.k === 'ref') r = r.alvo;
    return ehInteiro(r) ? (r as { n: string }).n : undefined;
  }

  verificarFaixa(v: bigint, n: string | undefined, e: Expr, oQue: string): bigint {
    if (!n) return v;
    const [min, max] = limites(n);
    if (v < min || v > max) this.panico(this.onde(e), `attempt to ${oQue} with overflow`);
    return v;
  }

  unario(e: Extract<Expr, { k: 'un' }>, q: Quadro): Valor {
    if (e.op === '*') {
      const l = this.lugar(e, q);
      const v = l.ler();
      if (this.ehCopy(e)) return ehObj(v) && v.k !== 'R' && v.k !== 'F' ? clonar(v) : v;
      return v;
    }
    const v = abrirTudo(this.valor(e.e, q));
    if (e.op === '-') {
      if (typeof v === 'bigint') return this.verificarFaixa(-v, this.nomeIntDe(e), e, 'negate');
      return -(v as number);
    }
    if (typeof v === 'boolean') return !v;
    if (typeof v === 'bigint') {
      const n = this.nomeIntDe(e) ?? 'i32';
      if (n.startsWith('u')) { const [, max] = limites(n); return max - v; }
      return -v - 1n;
    }
    return v;
  }

  binario(e: Extract<Expr, { k: 'bin' }>, q: Quadro): Valor {
    const op = e.op;
    if (op === '&&') return (abrirTudo(this.valor(e.a, q)) as boolean) && (abrirTudo(this.valor(e.b, q)) as boolean);
    if (op === '||') return (abrirTudo(this.valor(e.a, q)) as boolean) || (abrirTudo(this.valor(e.b, q)) as boolean);
    if (['==', '!=', '<', '>', '<=', '>='].includes(op)) {
      const a = this.valorSemMover(e.a, q), b = this.valorSemMover(e.b, q);
      if (op === '==') return this.igual(a, b);
      if (op === '!=') return !this.igual(a, b);
      const c = comparar(a, b, this.ordemDaVariante);
      const fa = abrirTudo(a), fb = abrirTudo(b);
      if (typeof fa === 'number' && typeof fb === 'number' && (Number.isNaN(fa) || Number.isNaN(fb))) return false;
      return op === '<' ? c < 0 : op === '>' ? c > 0 : op === '<=' ? c <= 0 : c >= 0;
    }
    const a0 = this.valor(e.a, q);
    const a = abrirTudo(a0);
    if (op === '+' && ehObj(a) && a.k === 'S') {
      const b = texto(this.valor(e.b, q));
      a.s += b;
      return a;
    }
    const b = abrirTudo(this.valor(e.b, q));
    return this.conta(op, a, b, e, this.nomeIntDe(e));
  }

  conta(op: string, a: Valor, b: Valor, e: Expr, n: string | undefined): Valor {
    if (typeof a === 'bigint' && typeof b === 'bigint') {
      switch (op) {
        case '+': return this.verificarFaixa(a + b, n, e, 'add');
        case '-': return this.verificarFaixa(a - b, n, e, 'subtract');
        case '*': return this.verificarFaixa(a * b, n, e, 'multiply');
        case '/':
          if (b === 0n) this.panico(this.onde(e), 'attempt to divide by zero');
          return this.verificarFaixa(a / b, n, e, 'divide');
        case '%':
          if (b === 0n) this.panico(this.onde(e), 'attempt to calculate the remainder with a divisor of zero');
          return a % b;
        case '&': return a & b;
        case '|': return a | b;
        case '^': return a ^ b;
        case '<<': return n ? embrulhar(a << b, n) : a << b;
        case '>>': return a >> b;
      }
    }
    if (typeof a === 'number' && typeof b === 'number') {
      switch (op) {
        case '+': return a + b;
        case '-': return a - b;
        case '*': return a * b;
        case '/': return a / b;
        case '%': return a % b;
      }
    }
    if (typeof a === 'boolean' && typeof b === 'boolean') {
      if (op === '&') return a && b;
      if (op === '|') return a || b;
      if (op === '^') return a !== b;
    }
    throw new Error(`conta ${op} com ${JSON.stringify(a)} e ${JSON.stringify(b)}`);
  }

  igual(a: Valor, b: Valor): boolean {
    const x = abrirTudo(a);
    if (ehObj(x) && (x.k === 'T' || x.k === 'E')) {
      const im = this.p.impls.find(i => i.traco === 'PartialEq' && !i.std && this.adtDe(i.alvo) === x.adt);
      if (im) {
        const f = im.metodos.get('eq')!;
        const cel1 = { v: x }, cel2 = { v: abrirTudo(b) };
        return this.chamarFn(f, [{ k: 'R', lugar: lugarDe(cel1 as unknown as Record<string, Valor>, 'v'), mut: false }, { k: 'R', lugar: lugarDe(cel2 as unknown as Record<string, Valor>, 'v'), mut: false }]) as boolean;
      }
    }
    return igual(a, b);
  }

  ordemDaVariante = (adt: string, v: string): number => {
    const a = this.p.adts.get(adt);
    return a?.variantes?.findIndex(x => x.nome === v) ?? 0;
  };

  atribuir(e: Extract<Expr, { k: 'atrib' }>, q: Quadro): Valor {
    if (e.op === '=') {
      const v = this.valor(e.valor, q);
      const l = this.lugar(e.alvo, q);
      if (this.temDrops) {
        const velho = l.ler();
        if (velho !== (MOVIDO as unknown) && velho !== undefined) {
          l.escrever(v);
          this.soltar(velho);
          return UNIDADE;
        }
      }
      l.escrever(v);
      return UNIDADE;
    }
    const l = this.lugar(e.alvo, q);
    const atual = abrirTudo(l.ler());
    if (e.op === '+=' && ehObj(atual) && atual.k === 'S') {
      atual.s += texto(this.valor(e.valor, q));
      return UNIDADE;
    }
    const b = abrirTudo(this.valor(e.valor, q));
    const op = e.op.slice(0, -1);
    const n = this.nomeIntDe(e.alvo);
    const r = this.conta(op, atual, b, e, n);
    // `x += 1` com x: &mut i32 não existe; o lugar já é o i32
    l.escrever(r);
    return UNIDADE;
  }

  converter(e: Extract<Expr, { k: 'cast' }>, q: Quadro): Valor {
    const v = abrirTudo(this.valor(e.e, q));
    const t = this.tipoDe(e)!;
    const n = t.k === 'prim' ? t.n : 'i32';
    if (n === 'f64' || n === 'f32') {
      if (typeof v === 'bigint') return Number(v);
      if (typeof v === 'number') return n === 'f32' ? Math.fround(v) : v;
    }
    if (n === 'char') return new Letra(String.fromCodePoint(Number(v as bigint)));
    if (n === 'bool') return v;
    // para inteiro
    if (typeof v === 'number') {
      if (Number.isNaN(v)) return 0n;
      const [min, max] = limites(n);
      const x = BigInt(Math.trunc(Math.max(Math.min(v, Number(max)), Number(min))));
      return x > max ? max : x < min ? min : x;
    }
    if (typeof v === 'boolean') return v ? 1n : 0n;
    if (v instanceof Letra) return embrulhar(BigInt(v.c.codePointAt(0)!), n);
    return embrulhar(v as bigint, n);
  }

  // ---------------- chamadas ----------------

  argumentos(args: Expr[], q: Quadro): Valor[] { return args.map(a => this.valor(a, q)); }

  chamada(e: Extract<Expr, { k: 'chamada' }>, q: Quadro): Valor {
    if (e.f.k === 'caminho') {
      const r = this.p.anot.caminhos.get(e.f.id);
      if (r?.k === 'fn') {
        return this.chamarFn(r.fn, this.argumentos(e.args, q), e);
      }
    }
    const f = abrirTudo(this.valor(e.f, q));
    const args = this.argumentos(e.args, q);
    if (ehObj(f) && f.k === 'F') return f.chamar(args);
    throw new Error('chamada de algo que não é função');
  }

  metodo(e: Extract<Expr, { k: 'metodo' }>, q: Quadro): Valor {
    const alvo = this.p.anot.metodos.get(e.id);
    if (!alvo) throw new Error(`método sem alvo: ${e.nome}`);
    const fn = alvo.fn;
    if (fn.std || !fn.item) {
      const rec = fn.eu === 'val' && !this.ehCopy(e.rec) && this.ehLugar(e.rec) ? this.valor(e.rec, q) : this.valorSemMover(e.rec, q);
      const args = this.argumentos(e.args, q);
      return this.nativo(fn.chave, rec, args, e, fn);
    }
    // método do programa
    let self: Valor;
    if (fn.eu === 'ref' || fn.eu === 'mut') {
      if (alvo.autoref) {
        const l = this.lugarDaBase(e.rec, q, alvo.derefs);
        self = { k: 'R', lugar: l, mut: fn.eu === 'mut' };
      } else {
        self = this.valorSemMover(e.rec, q);
        for (let i = 0; i < alvo.derefs; i++) { const v = abrir1(self); if (ehObj(v) && v.k === 'R') self = v.lugar.ler(); else if (ehObj(v) && v.k === 'B') self = v.v; }
      }
    } else {
      self = this.valor(e.rec, q);
      for (let i = 0; i < alvo.derefs; i++) { const v = abrir1(self); if (ehObj(v) && v.k === 'R') self = clonarSeCopy(v.lugar.ler(), this, e); else if (ehObj(v) && v.k === 'B') self = v.v; }
    }
    const args = this.argumentos(e.args, q);
    const real = this.despachar(fn, self);
    return this.chamarFn(real, [self, ...args], e);
  }

  /** O corpo de verdade de um método de traço: pelo tipo do valor, e não pelo da expressão. */
  despachar(fn: InfoFn, self: Valor): InfoFn {
    const traco = fn.dono?.traco ?? fn.doTraco?.nome;
    if (!traco) return fn;
    const v = abrirTudo(self);
    const adt = ehObj(v) && (v.k === 'T' || v.k === 'E') ? v.adt : undefined;
    if (!adt) return fn;
    const im = this.p.impls.find(i => i.traco === traco && !i.std && this.adtDe(i.alvo) === adt);
    const m = im?.metodos.get(fn.nome);
    if (m) return m;
    const tr = this.p.tracos.get(traco);
    return tr?.metodos.get(fn.nome) ?? fn;
  }

  // ---------------- controle ----------------

  condicao(c: Condicao, q: Quadro): { ok: boolean; q: Quadro; locais: Local[] } {
    if ('pat' in c && c.k === 'let') {
      const v = this.valorSemMoverSeRef(c.e, q);
      const q2: Quadro = { celulas: new Map(), pai: q };
      const ls = this.casar(c.pat, v, this.lugarSeHouver(c.e, q), q2, 'valor', true);
      return { ok: !!ls, q: q2, locais: ls ?? [] };
    }
    return { ok: abrirTudo(this.valor(c as Expr, q)) as boolean, q, locais: [] };
  }

  /** O valor que um `match` examina: lido do lugar, e só tirado de lá pelo nome que liga por valor. */
  valorSemMoverSeRef(e: Expr, q: Quadro): Valor {
    if (this.ehLugar(e)) return this.lugar(e, q).ler();
    return this.valor(e, q);
  }

  casarExpr(e: Extract<Expr, { k: 'casar' }>, q: Quadro): Valor {
    const v = this.valorSemMoverSeRef(e.e, q);
    const l = this.lugarSeHouver(e.e, q);
    for (const b of e.bracos) {
      const q2: Quadro = { celulas: new Map(), pai: q };
      const ls = this.casar(b.pat, v, l, q2, 'valor', true);
      if (!ls) continue;
      try {
        if (b.guarda && !(abrirTudo(this.valor(b.guarda, q2)) as boolean)) continue;
        return this.valor(b.corpo, q2);
      } finally { this.sairDeCena(ls, q2, false); }
    }
    throw new Error('match sem braço que case');
  }

  para(e: Extract<Expr, { k: 'para' }>, q: Quadro): Valor {
    const it = this.iterador(this.valor(e.iter, q), e.iter);
    for (;;) {
      this.passo();
      const x = it();
      if (x === undefined) break;
      const q2: Quadro = { celulas: new Map(), pai: q };
      const ls = this.casar(e.pat, x, undefined, q2, 'valor') ?? [];
      try { this.bloco(e.corpo, q2); } catch (y) {
        if (y instanceof Quebra && (!y.rotulo || y.rotulo === e.rotulo)) break;
        if (y instanceof Continua && (!y.rotulo || y.rotulo === e.rotulo)) continue;
        throw y;
      } finally { this.sairDeCena(ls, q2, false); }
    }
    return UNIDADE;
  }

  /** O que o `for` percorre: pelo valor, por referência ou por referência mutável. */
  iterador(v: Valor, e?: Expr): () => Valor | undefined {
    let ref: { mut: boolean } | undefined;
    let x = v;
    if (ehObj(x) && x.k === 'R') { ref = { mut: x.mut }; x = abrirTudo(x); }
    if (ehObj(x) && x.k === 'B') x = abrirTudo(x);
    if (!ehObj(x)) throw new Error('iterar sobre ' + JSON.stringify(x));
    switch (x.k) {
      case 'I': return x.prox;
      case 'Rg': return iteradorDeFaixa(x);
      case 'V': case 'A': case 'Fat': {
        const { lista, ini, fim } = itensDe(x);
        let i = ini;
        return () => {
          if (i >= fim) return undefined;
          const k = i++;
          return ref ? { k: 'R', lugar: lugarDe(lista, k), mut: ref.mut } : lista[k];
        };
      }
      case 'M': {
        let i = 0;
        const m = x;
        return () => {
          if (i >= m.chaves.length) return undefined;
          const k = i++;
          if (m.conjunto) return ref ? { k: 'R', lugar: lugarDe(m.chaves, k), mut: false } : m.chaves[k];
          return ref ? { k: 'U', itens: [{ k: 'R', lugar: lugarDe(m.chaves, k), mut: false }, { k: 'R', lugar: lugarDe(m.valores, k), mut: ref.mut }] } : { k: 'U', itens: [m.chaves[k], m.valores[k]] };
        };
      }
      case 'E': {
        let feito = false;
        const o = x;
        return () => { if (feito || o.v !== 'Some') return undefined; feito = true; return o.campos[0]; };
      }
    }
    void e;
    throw new Error('iterar sobre ' + x.k);
  }

  criarFecho(e: Extract<Expr, { k: 'fecho' }>, q: Quadro): Valor {
    let ambiente = q;
    if (e.mover) {
      const caps = this.p.anot.capturas.get(e.id);
      const celulas = new Map<Local, Celula>();
      for (const l of caps?.keys() ?? []) {
        const c = this.celula(l, q);
        celulas.set(l, { v: c.v });
      }
      ambiente = { celulas, pai: q };
    }
    return {
      k: 'F',
      chamar: args => {
        const q2: Quadro = { celulas: new Map(), pai: ambiente };
        const ls: Local[] = [];
        e.params.forEach((p, i) => { const r = this.casar(p.pat, args[i], undefined, q2, 'valor'); if (r) ls.push(...r); });
        try { return this.valor(e.corpo, q2); } catch (x) {
          if (x instanceof Retorna) return x.valor;
          throw x;
        } finally { this.sairDeCena(ls, q2, false); }
      },
    };
  }

  estrutura(e: Extract<Expr, { k: 'estrutura' }>, q: Quadro): Valor {
    const t = this.tipoDe(e)!;
    const nome = t.k === 'adt' ? t.nome : '?';
    const a = this.p.adts.get(nome)!;
    const segs = e.c.seg;
    const ehVariante = a.tipo === 'enum';
    const v = ehVariante ? segs[segs.length - 1].nome : undefined;
    const variante = v ? a.variantes!.find(x => x.nome === v) : undefined;
    const nomes = (variante ? variante.campos : a.campos)!.map(c => c.nome);
    const campos: Valor[] = new Array(nomes.length);
    const dados = new Map<string, Valor>();
    for (const c of e.campos) dados.set(c.nome, this.valor(c.e, q));
    let base: Extract<Valor, { k: 'T' }> | undefined;
    if (e.base) base = abrirTudo(this.valor(e.base, q)) as Extract<Valor, { k: 'T' }>;
    nomes.forEach((n, i) => { campos[i] = dados.has(n) ? dados.get(n)! : clonarSeObj(base!.campos[i]); });
    if (ehVariante) return { k: 'E', adt: nome, v: v!, campos, nomes };
    return { k: 'T', adt: nome, campos, nomes };
  }

  // ---------------- padrões ----------------

  /**
   * Casa um padrão com um valor; devolve os locais ligados, ou `undefined`
   * se não casou. `lugar` é de onde o valor veio, para ligar por
   * referência (`match &v`, `ref x`).
   */
  casar(p: Padrao, v: Valor, lugar: Lugar | undefined, q: Quadro, modo: 'valor' | 'ref' | 'refMut', refutavel = false): Local[] | undefined {
    const info = this.p.anot.padroes.get(p.id);
    if (info?.deref) {
      for (let i = 0; i < info.deref; i++) {
        const r = abrir1(v);
        if (ehObj(r) && r.k === 'R') { modo = r.mut && modo !== 'ref' ? 'refMut' : 'ref'; lugar = r.lugar; v = r.lugar.ler(); }
      }
    }
    switch (p.k) {
      case 'curinga': return [];
      case 'nome': {
        const l = this.p.anot.locais.get(p.id)!;
        if (p.sub && !this.casar(p.sub, v, lugar, q, modo, refutavel)) return undefined;
        let valorLigado: Valor;
        const m = p.ref ? (p.refMut ? 'refMut' : 'ref') : modo;
        if (m === 'ref' || m === 'refMut') {
          const lg = lugar ?? lugarDe({ v } as unknown as Record<string, Valor>, 'v');
          valorLigado = { k: 'R', lugar: lg, mut: m === 'refMut' };
        } else {
          valorLigado = this.p.tracosDe.ehCopy(l.tipo) && ehObj(v) && v.k !== 'R' && v.k !== 'F' ? clonar(v) : v;
          if (this.temDrops && lugar && !this.p.tracosDe.ehCopy(l.tipo)) lugar.escrever(MOVIDO as unknown as Valor);
        }
        q.celulas.set(l, { v: valorLigado });
        return [l];
      }
      case 'lit': {
        const x = this.valor(p.e, q);
        return this.igual(abrirTudo(v), x) ? [] : undefined;
      }
      case 'intervalo': {
        const a = this.valor(p.a, q), b = this.valor(p.b, q);
        const c1 = comparar(v, a), c2 = comparar(v, b);
        return c1 >= 0 && (p.inclusivo ? c2 <= 0 : c2 < 0) ? [] : undefined;
      }
      case 'ref': {
        const r = abrir1(v);
        if (ehObj(r) && r.k === 'R') return this.casar(p.pat, r.lugar.ler(), r.lugar, q, 'valor', refutavel);
        return this.casar(p.pat, r, lugar, q, 'valor', refutavel);
      }
      case 'ou': {
        for (const alt of p.alts) { const r = this.casar(alt, v, lugar, q, modo, refutavel); if (r) return r; }
        return undefined;
      }
      case 'tupla': {
        const x = abrir1(v);
        const itens = ehObj(x) && x.k === 'U' ? x.itens : [];
        return this.casarLista(p.itens, itens, p.resto, q, modo, refutavel);
      }
      case 'caminho': case 'tuplaEst': case 'est': {
        const x = abrirTudoParaPadrao(v);
        const variante = info?.variante;
        if (!ehObj(x)) return undefined;
        if (variante !== undefined) {
          if (x.k !== 'E' || x.v !== variante) return undefined;
        } else if (x.k !== 'T' && x.k !== 'E') return undefined;
        const campos = (x as { campos: Valor[] }).campos;
        if (p.k === 'caminho') return [];
        if (p.k === 'tuplaEst') return this.casarLista(p.itens, campos, p.resto, q, modo, refutavel);
        const nomes = (x as { nomes?: string[] }).nomes ?? [];
        const ls: Local[] = [];
        for (const c of p.campos) {
          const i = nomes.indexOf(c.nome);
          const r = this.casar(c.pat, campos[i], lugarDe(campos, i), q, modo, refutavel);
          if (!r) return undefined;
          ls.push(...r);
        }
        return ls;
      }
      case 'fatia': {
        const x = abrirTudoParaPadrao(v);
        const { lista, ini, fim } = itensDe(x);
        const n = fim - ini;
        if (p.resto === undefined ? n !== p.itens.length : n < p.itens.length) return undefined;
        const ls: Local[] = [];
        for (let i = 0; i < p.itens.length; i++) {
          const k = p.resto !== undefined && i >= p.resto ? fim - (p.itens.length - i) : ini + i;
          const r = this.casar(p.itens[i], lista[k], lugarDe(lista, k), q, modo, refutavel);
          if (!r) return undefined;
          ls.push(...r);
        }
        return ls;
      }
    }
  }

  casarLista(pats: Padrao[], itens: Valor[], resto: number | undefined, q: Quadro, modo: 'valor' | 'ref' | 'refMut', refutavel: boolean): Local[] | undefined {
    const ls: Local[] = [];
    let j = 0;
    for (let i = 0; i < pats.length; i++) {
      if (resto !== undefined && i === resto) j = itens.length - (pats.length - i);
      const r = this.casar(pats[i], itens[j], lugarDe(itens, j), q, modo, refutavel);
      j++;
      if (!r) return undefined;
      ls.push(...r);
    }
    return ls;
  }

  // ---------------- macros ----------------

  escritor = (v: Valor, traco: 'Display' | 'Debug', alternado: boolean): string | undefined => {
    if (!ehObj(v) || (v.k !== 'T' && v.k !== 'E')) return undefined;
    const im = this.p.impls.find(i => i.traco === traco && !i.std && this.adtDe(i.alvo) === v.adt);
    if (!im) return undefined;
    const f = im.metodos.get('fmt')!;
    const fmt: Valor = { k: 'Fmt', buf: [], alternado };
    const cel = { v };
    const r = this.chamarFn(f, [{ k: 'R', lugar: lugarDe(cel as unknown as Record<string, Valor>, 'v'), mut: false }, { k: 'R', lugar: lugarDe({ v: fmt } as unknown as Record<string, Valor>, 'v'), mut: true }]);
    void r;
    return (fmt as { buf: string[] }).buf.join('');
  };

  formatarTexto(e: Extract<Expr, { k: 'macro' }>, q: Quadro, primeiro = 0): string {
    const fmt = e.fmt;
    if (!fmt) return '';
    const args = e.args.slice(primeiro).map(a => this.valorSemMover(a, q));
    let s = '';
    for (const parte of fmt.partes) {
      if ('lit' in parte) { s += parte.lit; continue; }
      let v: Valor;
      if (parte.nome !== undefined) {
        const l = this.p.anot.formatos.get(`${parte.tNome!.lo}`)!;
        v = this.celula(l, q).v as Valor;
      } else v = args[parte.arg!];
      let largura: number | undefined;
      if (typeof parte.largura === 'number') largura = parte.largura;
      else if (parte.largura && 'arg' in parte.largura) largura = Number(abrirTudo(args[parte.largura.arg]) as bigint);
      else if (parte.largura && 'nome' in parte.largura) {
        const nome = parte.largura.nome;
        const l = this.p.locais.find(x => x.nome === nome);
        largura = l ? Number(abrirTudo(this.celula(l, q).v as Valor) as bigint) : undefined;
      }
      const esp: Especificacao = { debug: parte.debug, alternado: parte.alternado, largura, precisao: parte.precisao, alinha: parte.alinha, preenche: parte.preenche, sinal: parte.sinal, zeros: parte.zeros, hex: parte.hex };
      const bruto = abrirTudo(v);
      if (ehObj(bruto) && (bruto.k === 'T' || bruto.k === 'E') && this.p.impls.some(i => i.traco === (esp.debug ? 'Debug' : 'Display') && !i.std && this.adtDe(i.alvo) === bruto.adt)) {
        s += this.escritor(bruto, esp.debug ? 'Debug' : 'Display', esp.alternado)!;
        continue;
      }
      s += formatar(v, esp, this.escritor);
    }
    return s;
  }

  macro(e: Extract<Expr, { k: 'macro' }>, q: Quadro): Valor {
    switch (e.nome) {
      case 'println': this.escrever('saida', this.formatarTexto(e, q) + '\n'); return UNIDADE;
      case 'print': this.escrever('saida', this.formatarTexto(e, q)); return UNIDADE;
      case 'eprintln': this.escrever('erro', this.formatarTexto(e, q) + '\n'); return UNIDADE;
      case 'eprint': this.escrever('erro', this.formatarTexto(e, q)); return UNIDADE;
      case 'format': return { k: 'S', s: this.formatarTexto(e, q) };
      case 'panic': return this.panico(this.onde(e), e.fmt ? this.formatarTexto(e, q) : 'explicit panic');
      case 'unreachable': return this.panico(this.onde(e), e.fmt ? `internal error: entered unreachable code: ${this.formatarTexto(e, q)}` : 'internal error: entered unreachable code');
      case 'todo': return this.panico(this.onde(e), e.fmt ? `not yet implemented: ${this.formatarTexto(e, q)}` : 'not yet implemented');
      case 'unimplemented': return this.panico(this.onde(e), e.fmt ? `not implemented: ${this.formatarTexto(e, q)}` : 'not implemented');
      case 'vec': {
        if (e.repete) {
          const item = this.valor(e.args[0], q);
          const n = Number(abrirTudo(this.valor(e.repete, q)) as bigint);
          return { k: 'V', itens: Array.from({ length: n }, (_, i) => (i === n - 1 ? item : clonar(item))) };
        }
        return { k: 'V', itens: e.args.map(a => this.valor(a, q)) };
      }
      case 'write': case 'writeln': {
        const f = abrirTudo(this.valorSemMover(e.args[0], q));
        const s = this.formatarTexto(e, q, 1) + (e.nome === 'writeln' ? '\n' : '');
        if (ehObj(f) && f.k === 'Fmt') f.buf.push(s);
        else if (ehObj(f) && f.k === 'S') f.s += s;
        return { k: 'E', adt: 'Result', v: 'Ok', campos: [UNIDADE] };
      }
      case 'assert': {
        const ok = abrirTudo(this.valor(e.args[0], q)) as boolean;
        if (!ok) {
          const f = this.fontes.get(e.t.arq)!;
          const texto0 = f.trecho(e.args[0].t);
          this.panico(this.onde(e), e.fmt ? this.formatarTexto(e, q, 1) : `assertion failed: ${texto0}`);
        }
        return UNIDADE;
      }
      case 'assert_eq': case 'assert_ne': {
        const a = this.valorSemMover(e.args[0], q), b = this.valorSemMover(e.args[1], q);
        const iguais = this.igual(a, b);
        if (iguais !== (e.nome === 'assert_eq')) {
          const msg = `assertion \`left ${e.nome === 'assert_eq' ? '==' : '!='} right\` failed${e.fmt ? `: ${this.formatarTexto(e, q, 2)}` : ''}\n  left: ${debug(a, false, this.escritor)}\n right: ${debug(b, false, this.escritor)}`;
          this.panico(this.onde(e), msg);
        }
        return UNIDADE;
      }
      case 'dbg': {
        const f = this.fontes.get(e.t.arq)!;
        const v = this.valor(e.args[0], q);
        this.escrever('erro', `[${this.onde(e)}] ${f.trecho(e.args[0].t)} = ${debug(v, true, this.escritor)}\n`);
        return v;
      }
    }
    throw new ForaDoSimuladorRustExec(`[simulador] A macro ${e.nome}! não faz parte deste simulador.`);
  }

  // ---------------- fatias ----------------

  faixaDoIndice(i: Valor, n: number, e: Expr, texto0?: string): [number, number] {
    const r = abrirTudo(i) as Extract<Valor, { k: 'Rg' }>;
    const a = r.a !== undefined ? Number(r.a) : 0;
    let b = r.b !== undefined ? Number(r.b) : n;
    if (r.inclusivo && r.b !== undefined) b += 1;
    if (a > b) this.panico(this.ondeDoIndice(e), texto0 !== undefined ? `begin <= end (${a} <= ${b}) when slicing \`${texto0}\`` : `slice index starts at ${a} but ends at ${b}`);
    if (b > n) this.panico(this.ondeDoIndice(e), texto0 !== undefined ? `byte index ${b} is out of bounds of \`${texto0}\`` : `range end index ${b} out of range for slice of length ${n}`);
    return [a, b];
  }

  fatiar(e: Extract<Expr, { k: 'indice' }>, q: Quadro): Lugar {
    const base = abrirTudo(this.valorSemMover(e.e, q));
    const i = this.valor(e.i, q);
    const { lista, ini, fim } = itensDe(base);
    const [a, b] = this.faixaDoIndice(i, fim - ini, e);
    const fat: Valor = { k: 'Fat', base: lista, ini: ini + a, fim: ini + b };
    return { ler: () => fat, escrever: () => { /* nada */ } };
  }

  fatiarTexto(e: Extract<Expr, { k: 'indice' }>, q: Quadro): Valor {
    const s = texto(this.valorSemMover(e.e, q));
    const bytes = new TextEncoder().encode(s);
    const i = this.valor(e.i, q);
    const [a, b] = this.faixaDoIndice(i, bytes.length, e, s);
    for (const k of [a, b]) {
      if (k > 0 && k < bytes.length && (bytes[k] & 0xc0) === 0x80) {
        let ini = k; while (ini > 0 && (bytes[ini] & 0xc0) === 0x80) ini--;
        let fimC = ini + 1; while (fimC < bytes.length && (bytes[fimC] & 0xc0) === 0x80) fimC++;
        const c = new TextDecoder().decode(bytes.slice(ini, fimC));
        this.panico(this.ondeDoIndice(e), `${k === a ? 'start' : 'end'} byte index ${k} is not a char boundary; it is inside '${c}' (bytes ${ini}..${fimC} of string)`);
      }
    }
    return new TextDecoder().decode(bytes.slice(a, b));
  }

  // ---------------- nativos ----------------

  nativo(chave: string, rec: Valor, args: Valor[], e: Expr | undefined, fn?: InfoFn): Valor {
    const f = NATIVOS[chave] ?? NATIVOS[chave.replace(/^[^:]+::/, '*::')];
    if (!f) {
      const t = nativoDeTraco(this, chave, rec, args) ?? nativoDePrimitivo(this, chave, rec, args, e);
      if (t !== undefined) return t;
    }
    if (!f) throw new ForaDoSimuladorRustExec(`[simulador] ${chave.replace('slice::', '[T]::')} não faz parte deste simulador.`);
    return f(this, rec, args, e, fn);
  }

  lerLinha(): string | undefined {
    if (this.posEntrada >= this.entrada.length) return undefined;
    return this.entrada[this.posEntrada++];
  }

  chamarValor(f: Valor, args: Valor[]): Valor {
    const x = abrirTudo(f);
    if (ehObj(x) && x.k === 'F') return x.chamar(args);
    throw new Error('não é função');
  }
}

// ---------------- auxiliares ----------------

function abrir1(v: Valor): Valor { return v; }
function abrirTudoParaPadrao(v: Valor): Valor { return abrirTudo(v); }
function clonarSeObj(v: Valor): Valor { return clonar(v); }
function clonarSeCopy(v: Valor, x: ExecutorRust, e: Expr): Valor { return x.ehCopy(e) ? clonar(v) : v; }

export function embrulhar(v: bigint, n: string): bigint {
  const bits = BigInt(n === 'isize' || n === 'usize' ? 64 : Number(n.slice(1)));
  const m = 1n << bits;
  let r = ((v % m) + m) % m;
  if (n.startsWith('i') && r >= m / 2n) r -= m;
  return r;
}

function constanteDoStd(nome: string): Valor {
  const [t, c] = [nome.slice(0, nome.lastIndexOf('::')), nome.slice(nome.lastIndexOf('::') + 2)];
  if (t.endsWith('consts')) {
    const v: Record<string, number> = { PI: Math.PI, E: Math.E, TAU: 2 * Math.PI, SQRT_2: Math.SQRT2, LN_2: Math.LN2, LN_10: Math.LN10 };
    return v[c] ?? NaN;
  }
  if (t === 'f64' || t === 'f32') {
    const v: Record<string, number> = { MAX: t === 'f64' ? Number.MAX_VALUE : 3.4028234663852886e38, MIN: t === 'f64' ? -Number.MAX_VALUE : -3.4028234663852886e38, EPSILON: t === 'f64' ? Number.EPSILON : 1.1920929e-7, INFINITY: Infinity, NEG_INFINITY: -Infinity, NAN: NaN };
    return v[c];
  }
  const [min, max] = limites(t);
  return c === 'MAX' ? max : min;
}

function iteradorDeFaixa(r: Extract<Valor, { k: 'Rg' }>): () => Valor | undefined {
  let i = r.a ?? 0n;
  const fim = r.b;
  let acabou = false;
  return () => {
    if (acabou) return undefined;
    if (fim !== undefined && (r.inclusivo ? i > fim : i >= fim)) { acabou = true; return undefined; }
    const v = i;
    if (r.inclusivo && fim !== undefined && i === fim) acabou = true;
    i += 1n;
    return v;
  };
}

export { iteradorDeFaixa, display, decimalDisplay };

type Nativo = (x: ExecutorRust, rec: Valor, args: Valor[], e: Expr | undefined, fn?: InfoFn) => Valor;
import { NATIVOS_RUST, SairDoNativo, nativoDeTraco, nativoDePrimitivo } from './rustNativos';
const NATIVOS: Record<string, Nativo> = NATIVOS_RUST as unknown as Record<string, Nativo>;
export type { Nativo };
