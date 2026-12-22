import type { Bloco, Sinal } from './cMemoria';
import type { Expr } from './cppSintaxe';
import { type TipoCpp, tamanho, tirarRef, ehInteiro, ehReal, nomeDoTipo, CHAR } from './cppTipos';
import type { ClasseInfo, FuncInfo } from './cppAnalisador';
import type { Resolucao } from './cppAnalisadorExpr';
import {
  type Cel, type Val, type Ptr, type Obj, type Str, type Vec, type Arv, type No, type Par, type Up, type Sp, type Iter, type Tempo, type Excecao, type Lam, type Fluxo, type Arquivo,
  NULO, ehPtr, ehObj, ehStr, ehVec, ehArv,
} from './cppValores';
import type { ProcessoCpp } from './cppExecucao';
import { converterNumero, precisaDestruir, valorVazio, Lancada, tipoDemangled } from './cppExecucao';

/**
 * A biblioteca padrão do lado do executor, com as contas de memória da
 * libstdc++ 13: é por elas que o "total heap usage" do Valgrind sai igual
 * ao do computador do clube.
 *
 * - `std::string` guarda até quinze bytes dentro dela mesma, sem heap. Acima
 *   disso pede `n + 1` ao construir, e ao crescer pede o dobro da capacidade
 *   antiga quando o tamanho novo cabe nele (`_M_create`).
 * - `std::vector` dobra quando enche, começando em um, e o construtor com
 *   lista pede exatamente o tamanho dela.
 * - `std::map` e `std::set` pedem um nó por elemento: 32 bytes de cabeçalho
 *   mais o valor, arredondado para oito.
 * - `make_unique` pede o tamanho do objeto; `make_shared` pede o objeto e o
 *   contador juntos, 16 bytes a mais.
 *
 * As contas foram medidas com o Valgrind de verdade, e as travas de
 * `cppSimulado.test.ts` as conferem contra ele no CI.
 */

type E = Expr & { tipo?: TipoCpp; cat?: 'l' | 'pr' | 'x'; r?: Resolucao; conv?: TipoCpp };
type Std = Extract<TipoCpp, { k: 'std' }>;
interface Man { k: 'man'; nome: string; n?: number }
/** De onde um fluxo de entrada lê, com o estado dele: o teclado ou um arquivo. */
interface Fonte { usar(): void; espiar(): number; lerByte(): number; falhou: boolean; fim: boolean }
type BlocoCpp = Bloco & { conteudo?: Cel[]; str?: Str; tipoDoBloco?: string };

const VG = '(in /usr/libexec/valgrind/vgpreload_memcheck-amd64-linux.so)';
const LIBSTDCXX = '/usr/lib/x86_64-linux-gnu/libstdc++.so.6.0.33';
const SSO = 15;

export class Biblioteca {
  constructor(public p: ProcessoCpp) {}

  get mem() { return this.p.mem; }

  // ---------- heap ----------

  /** Um pedido ao heap pelo `operator new`, com a pilha de agora para o Valgrind. */
  alocar(tam: number, quem: 'new' | 'new[]' | 'lib' = 'lib', extra: string[] = []): number {
    const linha = quem === 'new[]' ? `operator new[](unsigned long) ${VG}` : `operator new(unsigned long) ${VG}`;
    const end = this.mem.malloc(tam, this.p.pilhaDoValgrind(extra), 'malloc');
    this.p.gastar(this.p.custo.pedido);
    const b = this.mem.vivo(end) as BlocoCpp;
    b.tipoDoBloco = quem === 'new[]' ? 'new[]' : 'new';
    (b as BlocoCpp & { linhaDoAlocador?: string }).linhaDoAlocador = linha;
    return end;
  }

  devolver(b: Bloco | undefined, quem: 'delete' | 'delete[]' = 'delete'): void {
    if (!b || b.livre) return;
    const linha = quem === 'delete[]' ? `operator delete[](void*) ${VG}` : `operator delete(void*, unsigned long) ${VG}`;
    this.mem.liberar(b, [linha, ...this.p.pilhaDoValgrind()]);
  }

  bloco(end: number): BlocoCpp | undefined { return this.mem.vivo(end) as BlocoCpp | undefined; }

  // ---------- std::string ----------

  novaString(s: string): Str {
    const r: Str = { k: 's', s: '', cap: SSO };
    this.construirTexto(r, s);
    return r;
  }

  /** O construtor de texto: `_M_create(n, 0)`, que pede exatamente `n + 1`. */
  construirTexto(r: Str, s: string): void {
    r.s = s;
    if (s.length > SSO) { r.cap = s.length; r.bloco = this.mem.vivo(this.alocar(s.length + 1))!; (r.bloco as BlocoCpp).str = r; }
    else { r.cap = SSO; r.bloco = undefined; }
  }

  /** `_M_create(pedido, antiga)`: crescer abaixo do dobro pede o dobro. */
  capacidadeNova(pedido: number, antiga: number): number {
    if (pedido > antiga && pedido < 2 * antiga) return 2 * antiga;
    return pedido;
  }

  reservarTexto(r: Str, n: number): void {
    if (n <= r.cap) return;
    const cap = this.capacidadeNova(n, r.cap);
    const novo = this.mem.vivo(this.alocar(cap + 1))!;
    (novo as BlocoCpp).str = r;
    if (r.bloco) this.devolver(r.bloco);
    r.bloco = novo;
    r.cap = cap;
  }

  acrescentar(r: Str, s: string): void {
    this.p.gastar(this.p.custo.acrescimo);
    this.reservarTexto(r, r.s.length + s.length);
    r.s += s;
    this.p.passo(Math.ceil(s.length / 8));
  }

  /** `a + b`: o resultado reserva o tamanho dos dois de uma vez (`__str_concat`). */
  concatenar(a: string, b: string): Str {
    const r: Str = { k: 's', s: '', cap: SSO };
    this.reservarTexto(r, a.length + b.length);
    r.s = a + b;
    return r;
  }

  atribuirTexto(r: Str, s: string): void {
    if (s.length > r.cap) {
      const cap = this.capacidadeNova(s.length, r.cap);
      const novo = this.mem.vivo(this.alocar(cap + 1))!;
      if (r.bloco) this.devolver(r.bloco);
      r.bloco = novo;
      r.cap = cap;
    }
    r.s = s;
  }

  liberarTexto(r: Str): void {
    if (r.bloco) this.devolver(r.bloco);
    r.bloco = undefined;
  }

  /** O texto de um valor que vira `std::string`: o literal, o `char*`, o próprio string. */
  textoDeValor(v: Val, t: TipoCpp): string {
    if (ehStr(v)) return v.s;
    if (typeof v === 'number' && t.k === 'int' && t.nome === 'char') return String.fromCharCode(v & 255);
    if (ehPtr(v)) return this.textoC(v);
    return '';
  }

  textoC(p: Ptr): string {
    if (!p.arr && !p.cel) throw this.p.sinal('SIGSEGV', p.end);
    const arr = p.arr ?? [p.cel!];
    let s = '';
    for (let i = p.idx ?? 0; i < arr.length; i++) {
      const b = arr[i].v as number;
      if (!b) break;
      s += String.fromCharCode(b & 255);
    }
    return s;
  }

  /** As constantes de texto moram no programa, só de leitura, e cada uma é o mesmo lugar sempre. */
  literais = new WeakMap<Expr, Ptr>();
  literal(e: Extract<Expr, { k: 'str' }>): Val {
    let p = this.literais.get(e);
    if (!p) {
      const end = this.mem.reservarTexto([...e.bytes, 0]);
      const arr = [...e.bytes, 0].map((b, i) => ({ v: b, end: end + i } as Cel));
      p = { k: 'p', cel: arr[0], arr, idx: 0, end };
      this.literais.set(e, p);
    }
    return p;
  }

  arranjoDeTexto(bytes: number[], end: number): Cel[] {
    return [...bytes, 0].map((b, i) => ({ v: b, end: end + i }));
  }

  // ---------- construção, cópia, destruição ----------

  padrao(cel: Cel, t: Std): void {
    switch (t.nome) {
      case 'string': cel.v = { k: 's', s: '', cap: SSO }; return;
      case 'vector': cel.v = { k: 'v', elems: [], cap: 0, tElem: t.args[0], base: 0 }; return;
      case 'map': case 'set': cel.v = { k: 'a', nos: [], tChave: t.args[0], tValor: t.args[1] }; return;
      case 'unique_ptr': cel.v = { k: 'up', alvo: null, arr: false }; return;
      case 'shared_ptr': cel.v = { k: 'sp', alvo: null, ctrl: null }; return;
      case 'pair': {
        const a: Cel = { v: valorVazio(t.args[0]), end: cel.end };
        const b: Cel = { v: valorVazio(t.args[1]), end: cel.end + desloc2(t) };
        this.p.iniciarPadrao(a, t.args[0]); this.p.iniciarPadrao(b, t.args[1]);
        cel.v = { k: 'par', a, b };
        return;
      }
      // `std::exception()` não guarda texto: o what() dele é o nome do tipo
      case 'excecao': cel.v = { k: 'x', tipo: t.sub ?? 'exception', msg: 'std::exception' } as unknown as Val; return;
      case 'duration': cel.v = { k: 't', ns: 0, duracao: true }; return;
      case 'time_point': cel.v = { k: 't', ns: 0, duracao: false }; return;
      case 'istream':
        // o `std::ifstream f;` sem nome nasce fechado, e o open o abre depois
        if (t.sub === 'ifstream') { cel.v = { k: 'fx', qual: 'arquivo', arq: { nome: '', dados: new Uint8Array(0), pos: 0, falhou: false, fim: false, aberto: false, blocos: [] } }; return; }
        cel.v = undefined; return;
      default: cel.v = undefined;
    }
  }

  construirComArgs(cel: Cel, t: Std, args: E[]): void {
    if (!args.length) { this.padrao(cel, t); return; }
    if (args.length === 1) {
      const a = args[0];
      const ta = tirarRef(a.tipo!);
      if (ta.k === 'std' && ta.nome === t.nome) { this.p.inicializarDe(cel, t, a); return; }
      if (t.nome === 'excecao') { this.excecaoDoPrograma(cel, t.sub ?? 'exception', this.textoDeValor(this.p.valor(a), ta)); return; }
      if (t.nome === 'vector') {
        const n = this.p.valor(a) as number;
        this.vetorCom(cel, t, n, null);
        return;
      }
      if (t.nome === 'unique_ptr') { const p = this.p.valor(a) as Ptr; cel.v = { k: 'up', alvo: p && p.end ? p : null, arr: t.args[0].k === 'array' }; return; }
      if (t.nome === 'shared_ptr') {
        const p = this.p.valor(a) as Ptr;
        if (!p || !p.end) { cel.v = { k: 'sp', alvo: null, ctrl: null }; return; }
        const ctrl = this.mem.vivo(this.alocar(24))!;
        cel.v = { k: 'sp', alvo: p, ctrl: { fortes: 1, bloco: ctrl, juntoDoObjeto: false } };
        return;
      }
      if (t.nome === 'string') { cel.v = this.novaString(this.textoDeValor(this.p.valor(a), ta)); return; }
      if (t.nome === 'istream' && t.sub === 'ifstream') { this.abrirArquivo(cel, this.textoDeValor(this.p.valor(a), ta)); return; }
    }
    if (args.length === 2) {
      if (t.nome === 'string') {
        const n = this.p.valor(args[0]) as number, c = this.p.valor(args[1]) as number;
        cel.v = this.novaString(String.fromCharCode(c & 255).repeat(Math.max(0, n)));
        return;
      }
      if (t.nome === 'vector') {
        const ta = tirarRef(args[0].tipo!);
        if (ta.k === 'std' && ta.nome === 'iterador') {
          this.vetorDeCels(cel, t, this.celsEntre(args[0], args[1]), false);
          return;
        }
        const n = this.p.valor(args[0]) as number;
        const modelo = this.p.lugar(args[1]);
        this.vetorCom(cel, t, n, modelo);
        return;
      }
      if (t.nome === 'set') {
        // `std::set<int> s(v.begin(), v.end())`: um nó por valor novo, na ordem do intervalo
        const src = this.celsEntre(args[0], args[1]);
        this.padrao(cel, t);
        for (const c of src) this.inserirNo(cel.v as Arv, c, null, false);
        return;
      }
      if (t.nome === 'pair') {
        const a: Cel = { v: undefined, end: cel.end }, b: Cel = { v: undefined, end: cel.end + desloc2(t) };
        this.p.inicializarDe(a, t.args[0], args[0]);
        this.p.inicializarDe(b, t.args[1], args[1]);
        cel.v = { k: 'par', a, b };
        return;
      }
    }
    throw new Error(`construção de ${nomeDoTipo(t)}`);
  }

  vetorCom(cel: Cel, t: Std, n: number, modelo: Cel | null): void {
    const el = t.args[0];
    const passo = tamanho(el);
    const v: Vec = { k: 'v', elems: [], cap: n, tElem: el, base: 0 };
    if (n > 0) { v.bloco = this.mem.vivo(this.alocar(n * passo))!; v.base = v.bloco.endereco; (v.bloco as BlocoCpp).conteudo = v.elems; }
    for (let i = 0; i < n; i++) {
      const c: Cel = { v: valorVazio(el), end: v.base + i * passo, bloco: v.bloco };
      if (modelo) this.p.construirDe(c, el, modelo, false); else this.p.iniciarPadrao(c, el);
      v.elems.push(c);
    }
    this.p.passo(n);
    cel.v = v;
  }

  vetorDeCels(cel: Cel, t: Std, src: Cel[], mover: boolean): void {
    const el = t.args[0];
    const passo = tamanho(el);
    const v: Vec = { k: 'v', elems: [], cap: src.length, tElem: el, base: 0 };
    if (src.length) { v.bloco = this.mem.vivo(this.alocar(src.length * passo))!; v.base = v.bloco.endereco; (v.bloco as BlocoCpp).conteudo = v.elems; }
    src.forEach((s, i) => {
      const c: Cel = { v: undefined, end: v.base + i * passo, bloco: v.bloco };
      this.p.construirDe(c, el, s, mover);
      v.elems.push(c);
    });
    this.p.passo(src.length);
    cel.v = v;
  }

  /** `{1, 2, 3}`: os itens nascem num arranjo temporário e são copiados — a lista é constante. */
  daLista(cel: Cel, t: Std, itens: E[]): void {
    if (t.nome === 'vector' || t.nome === 'set' || t.nome === 'map' || t.nome === 'initializer_list') {
      const el = t.nome === 'map' ? { k: 'std', nome: 'pair', args: [{ ...t.args[0], constante: true }, t.args[1]] } as TipoCpp : t.args[0];
      const tmp: Cel[] = itens.map(it => {
        const c: Cel = { v: undefined, end: this.p.empilhar(el) };
        this.p.inicializarDe(c, el, it);
        return c;
      });
      if (t.nome === 'vector' || t.nome === 'initializer_list') this.vetorDeCels(cel, { ...t, nome: 'vector' }, tmp, false);
      else {
        this.padrao(cel, t);
        for (const c of tmp) {
          if (t.nome === 'set') this.inserirNo(cel.v as Arv, c, null, false);
          else { const par = c.v as Par; this.inserirNo(cel.v as Arv, par.a, par.b, false); }
        }
      }
      for (let i = tmp.length - 1; i >= 0; i--) if (precisaDestruir(el)) this.p.destruir(tmp[i], el);
      return;
    }
    if (t.nome === 'pair') {
      const a: Cel = { v: undefined, end: cel.end }, b: Cel = { v: undefined, end: cel.end + desloc2(t) };
      this.p.inicializarDe(a, t.args[0], itens[0]);
      this.p.inicializarDe(b, t.args[1], itens[1]);
      cel.v = { k: 'par', a, b };
      return;
    }
    if (t.nome === 'string') {
      if (!itens.length) { this.padrao(cel, t); return; }
      this.p.inicializarDe(cel, t, itens[0]);
      return;
    }
    throw new Error(`lista para ${nomeDoTipo(t)}`);
  }

  construirDe(para: Cel, t: Std, de: Cel, mover: boolean): void {
    const v = de.v;
    switch (t.nome) {
      case 'string': {
        const s = v as Str;
        if (mover) {
          para.v = { k: 's', s: s.s, cap: s.cap, bloco: s.bloco };
          s.s = ''; s.cap = SSO; s.bloco = undefined;
          return;
        }
        para.v = this.novaString(s.s);
        return;
      }
      case 'vector': {
        const s = v as Vec;
        if (mover) { para.v = { ...s }; s.elems = []; s.cap = 0; s.bloco = undefined; s.base = 0; return; }
        this.vetorDeCels(para, t, s.elems, false);
        return;
      }
      case 'map': case 'set': {
        const s = v as Arv;
        if (mover) { para.v = { ...s, nos: s.nos }; s.nos = []; return; }
        const r: Arv = { k: 'a', nos: [], tChave: s.tChave, tValor: s.tValor };
        para.v = r;
        for (const n of s.nos) this.inserirNo(r, n.chave, n.valor ?? null, false, true);
        return;
      }
      case 'unique_ptr': {
        const s = v as Up;
        para.v = { k: 'up', alvo: s.alvo, arr: s.arr };
        s.alvo = null;
        return;
      }
      case 'shared_ptr': {
        const s = v as Sp;
        para.v = { k: 'sp', alvo: s.alvo, ctrl: s.ctrl };
        if (mover) { s.alvo = null; s.ctrl = null; } else if (s.ctrl) s.ctrl.fortes++;
        return;
      }
      case 'pair': {
        const s = v as Par;
        const a: Cel = { v: undefined, end: para.end }, b: Cel = { v: undefined, end: para.end + desloc2(t) };
        this.p.construirDe(a, t.args[0], s.a, mover);
        this.p.construirDe(b, t.args[1], s.b, mover);
        para.v = { k: 'par', a, b };
        return;
      }
      case 'excecao': {
        const s = v as Excecao;
        if (s.cow) s.cow.refs++;
        para.v = { ...s };
        return;
      }
      default:
        para.v = v && typeof v === 'object' ? { ...(v as object) } as Val : v;
    }
  }

  atribuir(para: Cel, t: Std, de: Cel, mover: boolean): void {
    if (para === de) return;
    switch (t.nome) {
      case 'string': {
        const d = para.v as Str, s = de.v as Str;
        if (mover) {
          if (s.bloco) { this.liberarTexto(d); d.s = s.s; d.cap = s.cap; d.bloco = s.bloco; s.s = ''; s.cap = SSO; s.bloco = undefined; }
          else { this.atribuirTexto(d, s.s); s.s = ''; }
          return;
        }
        this.atribuirTexto(d, s.s);
        return;
      }
      case 'vector': {
        const d = para.v as Vec, s = de.v as Vec;
        if (mover) { this.destruir(para, t); para.v = { ...s }; s.elems = []; s.cap = 0; s.bloco = undefined; return; }
        if (s.elems.length > d.cap) {
          const velho = { ...d };
          this.vetorDeCels(para, t, s.elems, false);
          for (const c of velho.elems) this.p.destruir(c, t.args[0]);
          this.devolver(velho.bloco);
          return;
        }
        // reaproveita o espaço
        const el = t.args[0];
        for (let i = 0; i < s.elems.length; i++) {
          if (i < d.elems.length) this.p.atribuir(d.elems[i], el, s.elems[i], false);
          else { const c: Cel = { v: undefined, end: d.base + i * tamanho(el), bloco: d.bloco }; this.p.construirDe(c, el, s.elems[i], false); d.elems.push(c); }
        }
        while (d.elems.length > s.elems.length) this.p.destruir(d.elems.pop()!, el);
        return;
      }
      case 'unique_ptr': {
        const d = para.v as Up, s = de.v as Up;
        const velho = d.alvo;
        d.alvo = s.alvo; s.alvo = null;
        if (velho) this.apagar(velho, t.args[0], d.arr);
        return;
      }
      case 'shared_ptr': {
        const d = para.v as Sp, s = de.v as Sp;
        if (!mover && s.ctrl) s.ctrl.fortes++;
        const velho = { ...d };
        d.alvo = s.alvo; d.ctrl = s.ctrl;
        if (mover) { s.alvo = null; s.ctrl = null; }
        this.soltarShared(velho, t);
        return;
      }
      case 'map': case 'set': {
        this.destruir(para, t);
        this.construirDe(para, t, de, mover);
        return;
      }
      case 'pair': {
        const d = para.v as Par, s = de.v as Par;
        this.p.atribuir(d.a, t.args[0], s.a, mover);
        this.p.atribuir(d.b, t.args[1], s.b, mover);
        return;
      }
      default:
        para.v = de.v && typeof de.v === 'object' ? { ...(de.v as object) } as Val : de.v;
    }
  }

  destruir(cel: Cel, t: Std): void {
    const v = cel.v;
    if (!v || typeof v !== 'object') return;
    switch (t.nome) {
      case 'string': this.liberarTexto(v as Str); return;
      case 'vector': {
        const s = v as Vec;
        for (const c of s.elems) this.p.destruir(c, s.tElem);
        this.devolver(s.bloco);
        s.elems = []; s.bloco = undefined; s.cap = 0;
        return;
      }
      case 'map': case 'set': {
        const s = v as Arv;
        for (let i = s.nos.length - 1; i >= 0; i--) this.apagarNo(s, s.nos[i]);
        s.nos = [];
        return;
      }
      case 'unique_ptr': {
        const s = v as Up;
        if (s.alvo) this.apagar(s.alvo, t.args[0], s.arr);
        s.alvo = null;
        return;
      }
      case 'shared_ptr': this.soltarShared(v as Sp, t); return;
      case 'pair': {
        const s = v as Par;
        this.p.destruir(s.b, t.args[1]);
        this.p.destruir(s.a, t.args[0]);
        return;
      }
      case 'excecao': {
        const s = v as Excecao;
        if (s.cow && --s.cow.refs < 0) this.devolver(s.cow.bloco);
        return;
      }
      case 'istream': this.fecharArquivo((v as Fluxo).arq); return;
    }
  }

  soltarShared(s: Sp, t: Std): void {
    if (!s.ctrl) return;
    if (--s.ctrl.fortes === 0) {
      const alvo = s.alvo;
      if (s.ctrl.juntoDoObjeto) {
        if (alvo?.cel) this.p.destruir(alvo.cel, t.args[0]);
        this.devolver(s.ctrl.bloco);
      } else {
        if (alvo) this.apagar(alvo, t.args[0], false);
        this.devolver(s.ctrl.bloco);
      }
    }
    s.ctrl = null; s.alvo = null;
  }

  /** O `delete`: o destrutor, e o bloco de volta ao heap — ou o erro do Valgrind, se o bloco não é dele. */
  apagar(p: Ptr, t: TipoCpp, arr: boolean): void {
    if (!p || p.end === 0) return;
    const b = this.mem.blocoDe(p.end) as BlocoCpp | undefined;
    const inicio = p.arr ? (p.arr[0]?.bloco as Bloco | undefined)?.endereco ?? p.end : p.end;
    const viva = this.mem.vivo(inicio) ?? this.mem.vivo(p.end);
    if (!viva) {
      if (this.p.op.valgrind) {
        this.erroVg(`Invalid ${arr ? 'free() / delete / delete[] / realloc()' : 'free() / delete / delete[] / realloc()'}`, p.end, arr ? `operator delete[](void*) ${VG}` : `operator delete(void*, unsigned long) ${VG}`);
        return;
      }
      void b;
      this.p.descarregar();
      this.p.escreverErro('free(): double free detected in tcache 2\n');
      throw this.p.sinal('SIGABRT');
    }
    const tipoDoBloco = (viva as BlocoCpp).tipoDoBloco;
    const linhaDoDelete = arr ? `operator delete[](void*) ${VG}` : `operator delete(void*, unsigned long) ${VG}`;
    const conteudo0 = (viva as BlocoCpp).conteudo ?? (p.cel ? [p.cel] : []);
    if (tipoDoBloco === 'new[]' && !arr && t.k === 'classe' && !(t.def.info as ClasseInfo).dtorTrivial || tipoDoBloco === 'new[]' && !arr && t.k === 'std' && precisaDestruir(t)) {
      // `delete` num arranjo de objetos com destrutor: o ponteiro está depois
      // do contador de 8 bytes que o `new[]` guardou, e o free recebe o meio do bloco
      if (conteudo0[0]) this.p.destruir(conteudo0[0], t);
      // o Valgrind conta a chamada entre as liberações, mesmo sem liberar nada
      if (this.p.op.valgrind) { this.erroVg('Invalid free() / delete / delete[] / realloc()', viva.endereco + 8, linhaDoDelete); this.mem.frees++; return; }
      this.p.descarregar();
      // o contador cai onde a glibc procura o tamanho do pedaço; com o bit 2 ligado, ela acha que foi mmap
      this.p.escreverErro(conteudo0.length & 2 ? 'munmap_chunk(): invalid pointer\n' : 'free(): invalid pointer\n');
      throw this.p.sinal('SIGABRT');
    }
    if (this.p.op.valgrind && tipoDoBloco && tipoDoBloco !== (arr ? 'new[]' : 'new')) {
      // o `delete` de um objeto só passa o tamanho dele, e o Valgrind confere com o do bloco
      if (!arr && tamanho(t) !== viva.tamanho) this.erroVg(`Mismatched new/delete size value: ${tamanho(t)}`, viva.endereco, linhaDoDelete);
      this.erroVg('Mismatched free() / delete / delete []', viva.endereco, linhaDoDelete);
    }
    const conteudo = (viva as BlocoCpp).conteudo ?? (p.cel ? [p.cel] : []);
    if (arr) for (let i = conteudo.length - 1; i >= 0; i--) this.p.destruir(conteudo[i], t);
    else if (conteudo[0]) this.p.destruir(conteudo[0], t);
    for (const c of conteudo) c.morta = true;
    this.devolver(viva, arr ? 'delete[]' : 'delete');
  }

  // ---------- vector ----------

  /** Cabe mais um? Senão, `_M_realloc_insert`: o dobro do tamanho, ou um, e os de antes mudam de lugar. */
  crescer(v: Vec, novos = 1): void {
    if (v.elems.length + novos <= v.cap) return;
    const n = v.elems.length;
    const cap = n + Math.max(n, novos);
    this.realocar(v, cap);
  }

  realocar(v: Vec, cap: number): void {
    const el = v.tElem;
    const passo = tamanho(el);
    const velho = v.bloco;
    const bloco = this.mem.vivo(this.alocar(cap * passo))!;
    const base = bloco.endereco;
    const antigos = v.elems;
    const novos: Cel[] = [];
    (bloco as BlocoCpp).conteudo = novos;
    // move quando o movimento não lança; senão copia — é o que a libstdc++ faz
    const mover = moveSemLancar(el);
    antigos.forEach((c, i) => {
      const n: Cel = { v: undefined, end: base + i * passo, bloco };
      this.p.construirDe(n, el, c, mover);
      novos.push(n);
    });
    for (const c of antigos) this.p.destruir(c, el);
    this.devolver(velho);
    v.elems = novos;
    v.cap = cap;
    v.bloco = bloco;
    v.base = base;
    this.p.passo(antigos.length);
  }

  /** `push_back` e `emplace_back`: o elemento novo nasce no buffer novo antes de os antigos mudarem. */
  acrescentarElemento(v: Vec, construir: (c: Cel) => void): void {
    const el = v.tElem;
    const passo = tamanho(el);
    if (v.elems.length < v.cap) {
      const c: Cel = { v: undefined, end: v.base + v.elems.length * passo, bloco: v.bloco };
      construir(c);
      v.elems.push(c);
      return;
    }
    const n = v.elems.length;
    const cap = n + Math.max(n, 1);
    const velho = v.bloco;
    const bloco = this.mem.vivo(this.alocar(cap * passo))!;
    const base = bloco.endereco;
    const novos: Cel[] = [];
    (bloco as BlocoCpp).conteudo = novos;
    const novo: Cel = { v: undefined, end: base + n * passo, bloco };
    construir(novo);
    const mover = moveSemLancar(el);
    if (el.k === 'classe' || el.k === 'std') this.p.gastar(this.p.custo.objetoMudado * n);
    v.elems.forEach((c, i) => {
      const x: Cel = { v: undefined, end: base + i * passo, bloco };
      this.p.construirDe(x, el, c, mover);
      novos.push(x);
    });
    novos.push(novo);
    for (const c of v.elems) this.p.destruir(c, el);
    this.devolver(velho);
    v.elems = novos; v.cap = cap; v.bloco = bloco; v.base = base;
    this.p.passo(n);
  }

  // ---------- map e set ----------

  /** A posição da chave, pela ordem do `operator<` do tipo. */
  posicao(a: Arv, chave: Val): { i: number; achou: boolean } {
    let lo = 0, hi = a.nos.length;
    this.p.gastar(this.p.custo.procura);
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      this.p.passo();
      this.p.gastar(this.p.custo.comparacaoNaArvore);
      if (this.menor(a.nos[m].chave.v, chave, a.tChave)) lo = m + 1; else hi = m;
    }
    const achou = lo < a.nos.length && !this.menor(chave, a.nos[lo].chave.v, a.tChave);
    return { i: lo, achou };
  }

  menor(x: Val, y: Val, t: TipoCpp): boolean {
    if (typeof x === 'number' && typeof y === 'number') return x < y;
    if (ehStr(x) && ehStr(y)) return compararBytes(x.s, y.s) < 0;
    if (x && y && typeof x === 'object' && x.k === 'par') {
      const a = x as Par, b = y as Par;
      const tp = t as Std;
      if (this.menor(a.a.v, b.a.v, tp.args[0])) return true;
      if (this.menor(b.a.v, a.a.v, tp.args[0])) return false;
      return this.menor(a.b.v, b.b.v, tp.args[1]);
    }
    if (ehObj(x)) {
      const f = ((x.def.info as ClasseInfo).metodos.get('operator<') ?? [])[0];
      if (f) return !!this.p.chamar(f, [{ v: y, end: 0 }], { v: x, end: 0 }, null)?.v;
    }
    return false;
  }

  tamanhoDoNo(a: Arv): number {
    const tv = a.tValor ? tamanho({ k: 'std', nome: 'pair', args: [a.tChave, a.tValor] }) : tamanho(a.tChave);
    return Math.ceil((32 + tv) / 8) * 8;
  }

  /** Insere se não existe; o nó só é pedido ao heap depois de saber que a chave é nova. */
  inserirNo(a: Arv, chave: Cel, valor: Cel | null, moverChave: boolean, copiaInteira = false): { no: No; novo: boolean } {
    const { i, achou } = this.posicao(a, chave.v);
    if (achou) return { no: a.nos[i], novo: false };
    this.p.gastar(this.p.custo.noNovo);
    const bloco = this.mem.vivo(this.alocar(this.tamanhoDoNo(a)))!;
    const ck: Cel = { v: undefined, end: bloco.endereco + 32, bloco };
    this.p.construirDe(ck, a.tChave, chave, moverChave);
    const no: No = { chave: ck, bloco };
    if (a.tValor) {
      const cv: Cel = { v: undefined, end: bloco.endereco + 32 + desloc2({ k: 'std', nome: 'pair', args: [a.tChave, a.tValor] }), bloco };
      if (valor) this.p.construirDe(cv, a.tValor, valor, false);
      else this.p.iniciarPadrao(cv, a.tValor);
      no.valor = cv;
      no.par = { k: 'par', a: ck, b: cv };
    }
    (bloco as BlocoCpp).conteudo = no.valor ? [ck, no.valor] : [ck];
    a.nos.splice(i, 0, no);
    void copiaInteira;
    return { no, novo: true };
  }

  apagarNo(a: Arv, no: No): void {
    if (no.valor && a.tValor) this.p.destruir(no.valor, a.tValor);
    this.p.destruir(no.chave, a.tChave);
    this.devolver(no.bloco);
  }

  // ---------- iteração ----------

  /** Os elementos de um `for (x : colecao)`, cada um pedido na hora: o laço pode mexer no contêiner. */
  elementos(col: Cel, t: TipoCpp): (() => { cel: Cel; tipo: TipoCpp })[] {
    const v = col.v;
    if (ehVec(v)) return v.elems.map((_, i) => () => ({ cel: v.elems[i], tipo: v.tElem }));
    if (ehArv(v)) {
      const tp = t as Std;
      if (v.tValor) return v.nos.map(n => () => ({ cel: { v: n.par!, end: n.chave.end }, tipo: { k: 'std', nome: 'pair', args: [{ ...tp.args[0], constante: true }, tp.args[1]] } as TipoCpp }));
      return v.nos.map(n => () => ({ cel: n.chave, tipo: tp.args[0] }));
    }
    if (ehStr(v)) return Array.from({ length: v.s.length }, (_, i) => () => ({ cel: celDeChar(v, i), tipo: CHAR }));
    if (Array.isArray(v)) return (v as Cel[]).map(c => () => ({ cel: c, tipo: (t as { elem: TipoCpp }).elem }));
    return [];
  }

  // ---------- conversões e verdade ----------

  paraBool(c: Cel, t: TipoCpp): boolean {
    const v = c.v;
    if (typeof v === 'number') return v !== 0 && !Number.isNaN(v);
    if (ehPtr(v)) return v.end !== 0;
    if (Array.isArray(v)) return true;
    if (v && typeof v === 'object') {
      if (v.k === 'up') return !!(v as Up).alvo;
      if (v.k === 'sp') return !!(v as Sp).alvo;
      if (v.k === 'fx') return !this.fonteDe(c).falhou;
    }
    void t;
    return !!v;
  }

  converterStd(c: Cel, de: TipoCpp, para: Std): Cel {
    if ((para.nome === 'unique_ptr' || para.nome === 'shared_ptr') && (de.k === 'nullptr' || de.k === 'ptr')) {
      return { v: para.nome === 'unique_ptr' ? { k: 'up', alvo: null, arr: false } : { k: 'sp', alvo: null, ctrl: null }, end: 0 };
    }
    if (para.nome === 'shared_ptr' && de.k === 'std' && de.nome === 'unique_ptr') {
      const u = c.v as Up;
      const ctrl = this.mem.vivo(this.alocar(24))!;
      const r: Cel = this.p.temp(this.p.novaCelTemp(para), para);
      r.v = { k: 'sp', alvo: u.alvo, ctrl: u.alvo ? { fortes: 1, bloco: ctrl, juntoDoObjeto: false } : null };
      u.alvo = null;
      return r;
    }
    return c;
  }

  manipulador(nome: string): Val { return nome === 'npos' ? NPOS : { k: 'man', nome } as unknown as Val; }

  // ---------- operadores ----------

  unarioStd(op: string, c: Cel, t: TipoCpp, e: E): Cel {
    const v = c.v;
    if (op === '*') {
      if (v && typeof v === 'object' && v.k === 'up') { const u = v as Up; if (!u.alvo) throw this.p.sinal('SIGSEGV', 0); return this.p.deref(u.alvo, t); }
      if (v && typeof v === 'object' && v.k === 'sp') { const u = v as Sp; if (!u.alvo) throw this.p.sinal('SIGSEGV', 0); return this.p.deref(u.alvo, t); }
      if (v && typeof v === 'object' && v.k === 'it') return this.alvoDoIterador(v as Iter);
    }
    if (op === '++' || op === '--') { const it = v as Iter; it.idx += op === '++' ? 1 : -1; return c; }
    void e;
    throw new Error(`unário ${op}`);
  }

  posfixoStd(op: string, c: Cel, t: TipoCpp): Cel {
    void t;
    const it = c.v as Iter;
    const antes: Iter = { ...it };
    it.idx += op === '++' ? 1 : -1;
    return { v: antes, end: 0 };
  }

  /** As células de um intervalo de iteradores, de onde se copia ao construir outro contêiner. */
  celsEntre(a: E, b: E): Cel[] {
    const i0 = this.p.valor(a) as Iter, i1 = this.p.valor(b) as Iter;
    const r: Cel[] = [];
    for (let k = i0.idx; k < i1.idx; k++) r.push(this.alvoDoIterador({ ...i0, idx: k }));
    return r;
  }

  alvoDoIterador(it: Iter): Cel {
    const c = it.cont;
    if (ehVec(c)) {
      const x = c.elems[it.idx];
      if (!x) { this.acessoFora({ k: 'p', cel: null, end: c.base + it.idx * tamanho(c.tElem) }, c.tElem); return { v: 0, end: 0 }; }
      return x;
    }
    if (ehArv(c)) {
      const n = c.nos[it.idx];
      if (!n) throw this.p.sinal('SIGSEGV', 0);
      return n.par ? { v: n.par, end: n.chave.end } : n.chave;
    }
    if (ehStr(c)) return celDeChar(c, it.idx);
    throw new Error('iterador');
  }

  alvoDaSeta(a: Cel, t: TipoCpp): Cel {
    const v = a.v;
    if (t.k === 'std' && (t.nome === 'unique_ptr' || t.nome === 'shared_ptr')) {
      const alvo = (v as Up | Sp).alvo;
      if (!alvo) throw this.p.sinal('SIGSEGV', 0);
      return this.p.deref(alvo, t.args[0]);
    }
    if (t.k === 'std' && t.nome === 'iterador') return this.alvoDoIterador(v as Iter);
    return this.p.deref(v as Ptr, (t as { alvo: TipoCpp }).alvo ?? t);
  }

  binarioStd(e: Extract<Expr, { k: 'bin' }> & E): Cel {
    const op = e.op;
    const ta = tirarRef((e.a as E).tipo!);
    if ((op === '<<' || op === '>>') && ta.k === 'std' && (ta.nome === 'ostream' || ta.nome === 'istream')) {
      const s = this.p.lugar(e.a as E);
      if (op === '<<') this.escrever(s, e.b as E); else this.ler(s, e.b as E);
      return s;
    }
    const ca = this.p.lugar(e.a as E);
    const cb = this.p.lugar(e.b as E);
    const a = ca.v, b = cb.v;
    const tb = tirarRef((e.b as E).tipo!);
    const str = (t: TipoCpp) => t.k === 'std' && t.nome === 'string';
    if (str(ta) || str(tb)) {
      const x = this.textoDeValor(a, ta), y = this.textoDeValor(b, tb);
      if (op === '+') {
        const res = this.p.temp(this.p.novaCelTemp(e.tipo!), e.tipo!);
        // os temporários da esquerda e da direita são aproveitados, como na libstdc++
        if (str(ta) && this.p.temporarioDe(ca, e.a as E)) {
          const ra = a as Str;
          if (str(tb) && this.p.temporarioDe(cb, e.b as E)) {
            const rb = b as Str;
            const n = ra.s.length + rb.s.length;
            if (n > ra.cap && n <= rb.cap) { rb.s = ra.s + rb.s; this.p.roubar(cb, res); return res; }
          }
          this.acrescentar(ra, y);
          this.p.roubar(ca, res);
          return res;
        }
        if (str(tb) && this.p.temporarioDe(cb, e.b as E)) {
          const rb = b as Str;
          this.reservarTexto(rb, rb.s.length + x.length);
          rb.s = x + rb.s;
          this.p.roubar(cb, res);
          return res;
        }
        res.v = this.concatenar(x, y);
        this.p.passo(Math.ceil((x.length + y.length) / 8));
        return res;
      }
      const c = compararBytes(x, y);
      this.p.passo(Math.ceil(Math.min(x.length, y.length) / 8));
      this.p.gastar(this.p.custo.comparacaoDeTextos);
      return { v: comparacao(op, c) ? 1 : 0, end: 0 };
    }
    if (ta.k === 'std' && ta.nome === 'iterador') {
      const ia = a as Iter;
      if (tb.k === 'std' && tb.nome === 'iterador') {
        const ib = b as Iter;
        if (op === '-') return { v: ia.idx - ib.idx, end: 0 };
        return { v: comparacao(op, ia.idx - ib.idx) ? 1 : 0, end: 0 };
      }
      const n = b as number;
      return { v: { k: 'it', cont: ia.cont, idx: ia.idx + (op === '+' ? n : -n) } as Iter, end: 0 };
    }
    if (ta.k === 'std' && (ta.nome === 'time_point' || ta.nome === 'duration')) {
      const x = (a as Tempo).ns, y = (b as Tempo).ns;
      if (op === '-' || op === '+') return { v: { k: 't', ns: op === '-' ? x - y : x + y, duracao: true, real: (a as Tempo).real } as Tempo, end: 0 };
      return { v: comparacao(op, x - y) ? 1 : 0, end: 0 };
    }
    if (ta.k === 'std' && (ta.nome === 'unique_ptr' || ta.nome === 'shared_ptr')) {
      const x = (a as Up).alvo?.end ?? 0;
      const y = tb.k === 'nullptr' ? 0 : ((b as Up).alvo?.end ?? 0);
      return { v: comparacao(op, x - y) ? 1 : 0, end: 0 };
    }
    if (ta.k === 'std' && (ta.nome === 'vector' || ta.nome === 'pair' || ta.nome === 'set' || ta.nome === 'map')) {
      return { v: comparacao(op, this.compararValores(a, b, ta)) ? 1 : 0, end: 0 };
    }
    throw new Error(`binário ${op} em ${nomeDoTipo(ta)}`);
  }

  compararValores(a: Val, b: Val, t: TipoCpp): number {
    if (typeof a === 'number' && typeof b === 'number') return a - b;
    if (ehStr(a) && ehStr(b)) return compararBytes(a.s, b.s);
    if (ehVec(a) && ehVec(b)) {
      for (let i = 0; i < Math.min(a.elems.length, b.elems.length); i++) {
        const c = this.compararValores(a.elems[i].v, b.elems[i].v, a.tElem);
        if (c) return c;
      }
      return a.elems.length - b.elems.length;
    }
    if (a && b && typeof a === 'object' && a.k === 'par') {
      const tp = t as Std;
      return this.compararValores((a as Par).a.v, (b as Par).a.v, tp.args[0]) || this.compararValores((a as Par).b.v, (b as Par).b.v, tp.args[1]);
    }
    if (ehArv(a) && ehArv(b)) {
      for (let i = 0; i < Math.min(a.nos.length, b.nos.length); i++) {
        const c = this.compararValores(a.nos[i].chave.v, b.nos[i].chave.v, a.tChave) || (a.nos[i].valor ? this.compararValores(a.nos[i].valor!.v, b.nos[i].valor!.v, a.tValor!) : 0);
        if (c) return c;
      }
      return a.nos.length - b.nos.length;
    }
    return 0;
  }

  atribuicaoStd(e: Extract<Expr, { k: 'atrib' }> & E): Cel {
    const ta = tirarRef((e.a as E).tipo!) as Std;
    if (e.b.k === 'lista') {
      const c = this.p.lugar(e.a as E);
      const tmp: Cel = { v: undefined, end: this.p.empilhar(ta) };
      this.p.lista(tmp, ta, e.b as E);
      this.atribuir(c, ta, tmp, true);
      this.destruir(tmp, ta);
      return c;
    }
    const cb = this.p.lugar(e.b as E);
    const c = this.p.lugar(e.a as E);
    const tb = tirarRef((e.b as E).conv ?? (e.b as E).tipo!);
    if (ta.nome === 'string') {
      const r = c.v as Str;
      if (e.op === '+=') { this.acrescentar(r, this.textoDeValor(cb.v, tb)); return c; }
      if (tb.k === 'std' && tb.nome === 'string') { this.atribuir(c, ta, cb, (e.b as E).cat === 'x' || this.p.temporarioDe(cb, e.b as E)); return c; }
      if (typeof cb.v === 'number' && !(tb.k === 'int' && tb.nome === 'char')) { this.atribuirTexto(r, String.fromCharCode((cb.v as number) & 255)); return c; }
      this.atribuirTexto(r, this.textoDeValor(cb.v, tb));
      return c;
    }
    if (ta.nome === 'duration' || ta.nome === 'iterador') {
      if (e.op === '=') { c.v = { ...(cb.v as object) } as Val; return c; }
      if (ta.nome === 'duration') { (c.v as Tempo).ns += (e.op === '+=' ? 1 : -1) * (cb.v as Tempo).ns; return c; }
      (c.v as Iter).idx += (e.op === '+=' ? 1 : -1) * (cb.v as number);
      return c;
    }
    if (tb.k === 'nullptr') { this.destruir(c, ta); this.padrao(c, ta); return c; }
    if (ta.nome === 'time_point') { c.v = { ...(cb.v as Tempo) }; return c; }
    this.atribuir(c, ta, cb, (e.b as E).cat === 'x' || this.p.temporarioDe(cb, e.b as E));
    return c;
  }

  indiceStd(e: Extract<Expr, { k: 'idx' }> & E): Cel {
    const ta = tirarRef((e.a as E).tipo!) as Std;
    const c = this.p.lugar(e.a as E);
    if (ta.nome === 'map') {
      const a = c.v as Arv;
      const kc = this.p.lugar(e.i as E);
      const { no } = this.inserirNo(a, kc, null, this.p.temporarioDe(kc, e.i as E) || (e.i as E).cat === 'x');
      return no.valor!;
    }
    const i = this.p.valor(e.i as E) as number;
    if (ta.nome === 'vector') {
      const v = c.v as Vec;
      const x = v.elems[i];
      if (!x) {
        const p: Ptr = { k: 'p', cel: null, end: v.base + i * tamanho(v.tElem) };
        this.acessoFora(p, v.tElem);
        return { v: 0, end: p.end };
      }
      return x;
    }
    if (ta.nome === 'string') return celDeChar(c.v as Str, i);
    if (ta.nome === 'unique_ptr') return this.p.deref(this.p.andar((c.v as Up).alvo!, i, { k: 'ptr', alvo: (ta.args[0] as { elem: TipoCpp }).elem }), ta);
    throw new Error('índice');
  }

  // ---------- cout e cin ----------

  escrever(s: Cel, e: E): void {
    const fx = s.v as { qual: 'cout' | 'cerr' };
    const t = tirarRef(e.conv ?? e.tipo!);
    const c = this.p.lugar(e);
    const v = c.v;
    const p = this.p;
    if (t.k === 'std' && t.sub === 'manip') {
      const m = v as unknown as Man;
      switch (m.nome) {
        case 'endl': this.saida(fx.qual, [10]); if (fx.qual === 'cout') p.descarregar(); return;
        case 'flush': if (fx.qual === 'cout') p.descarregar(); return;
        case 'fixed': p.fmt.fixo = true; return;
        case 'left': p.fmt.esquerda = true; return;
        case 'right': p.fmt.esquerda = false; return;
        case 'boolalpha': p.fmt.boolalpha = true; return;
        case 'setw': p.fmt.largura = m.n ?? 0; return;
        case 'setprecision': p.fmt.precisao = m.n ?? 6; return;
      }
      return;
    }
    let texto: string;
    if (t.k === 'std' && t.nome === 'string') texto = (v as Str).s;
    else if (t.k === 'int' && (t.nome === 'char' || t.nome === 'signed char' || t.nome === 'unsigned char')) texto = String.fromCharCode((v as number) & 255);
    else if (t.k === 'bool') texto = p.fmt.boolalpha ? (v ? 'true' : 'false') : (v ? '1' : '0');
    else if (ehInteiro(t)) texto = textoDoInteiro(v as number, t);
    else if (ehReal(t)) texto = p.textoDoReal(v as number, t);
    else if ((t.k === 'ptr' || t.k === 'array') && ehTextoDeChar(t)) {
      const ptr = Array.isArray(v) ? { k: 'p', arr: v as Cel[], cel: (v as Cel[])[0], idx: 0, end: c.end } as Ptr : v as Ptr;
      if (!ptr.end) { this.p.cinFalhou = true; return; }
      texto = this.textoC(ptr);
    } else if (t.k === 'ptr' || t.k === 'nullptr') {
      const end = ehPtr(v) ? v.end : 0;
      texto = t.k === 'nullptr' ? 'nullptr' : end ? '0x' + end.toString(16) : '0';
    } else if (t.k === 'array') texto = '0x' + c.end.toString(16);
    else texto = String(v);
    const w = p.fmt.largura;
    if (w && texto.length < w) texto = p.fmt.esquerda ? texto + ' '.repeat(w - texto.length) : ' '.repeat(w - texto.length) + texto;
    p.fmt.largura = 0;
    this.saida(fx.qual, [...texto].map(ch => ch.charCodeAt(0) & 255));
  }

  saida(qual: 'cout' | 'cerr', bytes: number[]): void {
    if (qual === 'cerr') { this.p.descarregar(); this.p.escreverErroBytes(bytes); return; }
    this.p.escreverSaida(bytes);
  }

  pularEspacos(p: Fonte = this.fonteDe()): void {
    for (;;) { const b = p.espiar(); if (b === 32 || b === 10 || b === 9 || b === 13) p.lerByte(); else return; }
  }

  /**
   * De onde um fluxo de entrada lê: o teclado do processo, para o `cin`, ou
   * os bytes do arquivo, para o `std::ifstream`. As duas leituras são a mesma
   * conta — o `>>`, o `getline`, o `fail` —, e é por isso que passam por aqui.
   */
  fonteDe(s?: Cel): Fonte {
    const fx = s?.v as Fluxo | undefined;
    const arq = fx && typeof fx === 'object' && fx.k === 'fx' && fx.qual === 'arquivo' ? fx.arq : undefined;
    if (arq) {
      return {
        usar: () => {},
        espiar: () => (arq.aberto && arq.pos < arq.dados.length ? arq.dados[arq.pos] : -1),
        lerByte: () => (arq.aberto && arq.pos < arq.dados.length ? arq.dados[arq.pos++] : -1),
        get falhou() { return arq.falhou; }, set falhou(x: boolean) { arq.falhou = x; },
        get fim() { return arq.fim; }, set fim(x: boolean) { arq.fim = x; },
      };
    }
    const p = this.p;
    return {
      usar: () => p.usarEntrada(),
      espiar: () => p.espiar(),
      lerByte: () => p.lerByte(),
      get falhou() { return p.cinFalhou; }, set falhou(x: boolean) { p.cinFalhou = x; },
      get fim() { return p.cinFim; }, set fim(x: boolean) { p.cinFim = x; },
    };
  }

  /**
   * Abrir um arquivo: a libstdc++ chama o `fopen`, que pede 472 bytes para o
   * `FILE` mesmo quando falha (e os devolve na hora), e, aberto, pede o buffer
   * de 8 KiB da leitura. Os dois voltam no `close` ou quando o fluxo morre.
   */
  abrirArquivo(cel: Cel, nome: string): void {
    const atual = cel.v as Fluxo | undefined;
    if (atual?.arq?.aberto) { atual.arq.falhou = true; return; }
    const conteudo = this.p.op.arquivos?.[nome.replace(/^\.\//, '')];
    const arq: Arquivo = { nome, dados: new Uint8Array(0), pos: 0, falhou: false, fim: false, aberto: false, blocos: [] };
    const file = this.mem.malloc(472, this.p.pilhaDoValgrind(), 'malloc');
    if (conteudo === undefined) {
      const b = this.mem.vivo(file);
      if (b) this.mem.liberar(b, this.p.pilhaDoValgrind());
      arq.falhou = true;
    } else {
      const buffer = this.mem.malloc(8192, this.p.pilhaDoValgrind(), 'malloc');
      arq.blocos = [file, buffer];
      arq.dados = new TextEncoder().encode(conteudo);
      arq.aberto = true;
    }
    cel.v = { k: 'fx', qual: 'arquivo', arq };
  }

  fecharArquivo(arq: Arquivo | undefined): void {
    if (!arq?.aberto) return;
    for (const end of arq.blocos) { const b = this.mem.vivo(end); if (b) this.mem.liberar(b, this.p.pilhaDoValgrind()); }
    arq.blocos = [];
    arq.aberto = false;
  }

  ler(s: Cel, e: E): void {
    const p = this.fonteDe(s);
    p.usar();
    /* O std::ws pula os brancos e para: é o que come o Enter que o cin >> deixou antes do getline. */
    if ((e.r as { k?: string; nome?: string } | undefined)?.k === 'manip') {
      if (!p.falhou) { this.pularEspacos(p); if (p.espiar() < 0) p.fim = true; }
      return;
    }
    const t = tirarRef(e.tipo!);
    const c = this.p.lugar(e);
    if (p.falhou) { if (ehInteiro(t) || ehReal(t)) c.v = c.v ?? 0; return; }
    this.pularEspacos(p);
    if (p.espiar() < 0) { p.falhou = true; p.fim = true; return; }
    if (t.k === 'std' && t.nome === 'string') {
      let w = '';
      while (p.espiar() >= 0 && ![32, 10, 9, 13].includes(p.espiar())) w += String.fromCharCode(p.lerByte());
      const r = c.v as Str;
      r.s = '';
      this.acrescentar(r, w);
      return;
    }
    if (t.k === 'int' && (t.nome === 'char' || t.nome === 'unsigned char')) { c.v = converterNumero(p.lerByte(), t, t); return; }
    let txt = '';
    if (p.espiar() === 45 || p.espiar() === 43) txt += String.fromCharCode(p.lerByte());
    if (ehReal(t)) {
      while (/[0-9.]/.test(String.fromCharCode(p.espiar()))) txt += String.fromCharCode(p.lerByte());
      if (/[eE]/.test(String.fromCharCode(p.espiar()))) { txt += String.fromCharCode(p.lerByte()); if (/[-+]/.test(String.fromCharCode(p.espiar()))) txt += String.fromCharCode(p.lerByte()); while (/[0-9]/.test(String.fromCharCode(p.espiar()))) txt += String.fromCharCode(p.lerByte()); }
      this.textoDoNumGet(txt.length);
    } else {
      while (/[0-9]/.test(String.fromCharCode(p.espiar()))) txt += String.fromCharCode(p.lerByte());
    }
    const n = Number(txt);
    if (txt === '' || txt === '-' || txt === '+' || Number.isNaN(n)) { p.falhou = true; c.v = 0; return; }
    if (ehInteiro(t)) {
      // o que não cabe no tipo vira o maior (ou o menor) dele, e o cin falha
      const max = t.k === 'int' && (t.nome === 'int') ? 2147483647 : Number.MAX_SAFE_INTEGER;
      if (Math.abs(n) > max) { p.falhou = true; c.v = n < 0 ? -max - 1 : max; return; }
      c.v = converterNumero(n, t, t);
    } else c.v = n;
  }

  /**
   * Ler um double pelo cin pede memória: o num_get da libstdc++ junta os
   * caracteres num texto do ABI antigo, com reserve(32), e o devolve no fim.
   * É um bloco de 57 bytes (o cabeçalho de 24, a capacidade e o zero) a cada
   * leitura que passa da sentinela, e o Valgrind conta cada um. Passando de
   * 32 caracteres, o texto dobra, como todo texto do ABI antigo.
   */
  textoDoNumGet(tamanho: number): void {
    let cap = 32;
    let b = this.mem.vivo(this.alocar(cap + 25));
    while (tamanho > cap) {
      cap *= 2;
      const novo = this.mem.vivo(this.alocar(cap + 25));
      this.devolver(b);
      b = novo;
    }
    this.devolver(b);
  }

  getline(alvo: Cel, p: Fonte = this.fonteDe()): boolean {
    p.usar();
    if (p.falhou) return false;
    if (p.espiar() < 0) { p.falhou = true; p.fim = true; (alvo.v as Str).s = ''; return false; }
    let w = '';
    for (;;) {
      const b = p.lerByte();
      if (b < 0 || b === 10) break;
      w += String.fromCharCode(b);
    }
    this.p.gastar(this.p.custo.getline + this.p.custo.caractereLido * w.length);
    const r = alvo.v as Str;
    r.s = '';
    this.acrescentar(r, w);
    return true;
  }

  // ---------- chamadas da biblioteca ----------

  chamada(e: Extract<Expr, { k: 'call' }> & E, r: Extract<Resolucao, { k: 'chamadaStd' }>): Cel {
    if (r.obj) return this.metodo(e, r);
    const p = this.p;
    const nome = r.nome;
    const args = e.args as E[];
    const val = (k: number) => p.valor(args[k]);
    switch (nome) {
      case 'move': {
        const c = p.lugar(args[0]);
        return c;
      }
      case 'swap': {
        const a = p.lugar(args[0]), b = p.lugar(args[1]);
        const t = tirarRef(args[0].tipo!);
        if (t.k === 'classe' || t.k === 'std') {
          const tmp: Cel = { v: undefined, end: p.empilhar(t) };
          p.construirDe(tmp, t, a, true);
          p.atribuir(a, t, b, true);
          p.atribuir(b, t, tmp, true);
          p.destruir(tmp, t);
        } else { const x = a.v; a.v = b.v; b.v = x; }
        return { v: undefined, end: 0 };
      }
      case 'make_unique': case 'make_shared': return this.fazer(e, r);
      case 'make_pair': {
        const t = e.tipo! as Std;
        const c = p.temp(p.novaCelTemp(t), t);
        this.construirComArgs(c, t, args);
        return c;
      }
      case 'to_string': {
        const t = tirarRef(args[0].tipo!);
        const v = val(0) as number;
        const s = ehReal(t) ? formatarFixo6(v) : String(v);
        const c = p.temp(p.novaCelTemp(e.tipo!), e.tipo!);
        c.v = this.novaString(s);
        return c;
      }
      case 'stoi': case 'stol': case 'stod': {
        const s = (p.lugar(args[0]).v as Str).s;
        p.gastar(p.custo.stoi);
        const m = nome === 'stod' ? /^\s*[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?/.exec(s) : /^\s*[-+]?\d+/.exec(s);
        if (!m) this.lancarStd('invalid_argument', nome);
        const n = Number(m![0]);
        if (nome === 'stoi' && Math.abs(n) > 2147483647) this.lancarStd('out_of_range', nome);
        return { v: n, end: 0 };
      }
      case 'max': case 'min': {
        const a = p.lugar(args[0]), b = p.lugar(args[1]);
        const t = tirarRef(args[0].tipo!);
        const aMenorB = this.compararValores(a.v, b.v, t) < 0;
        if (nome === 'max') return aMenorB ? b : a;
        return this.compararValores(b.v, a.v, t) < 0 ? b : a;
      }
      case 'sort': return this.ordenar(e);
      case 'reverse': {
        const [i0, i1] = this.faixa(args);
        const sub = i0.lista.slice(i0.i, i1.i);
        const vals = sub.map(c => c.v).reverse();
        sub.forEach((c, k) => { c.v = vals[k]; });
        p.passo(sub.length);
        return { v: undefined, end: 0 };
      }
      case 'fill': case 'iota': {
        const [i0, i1] = this.faixa(args);
        const t = this.tipoDoElemento(args[0]);
        let x = val(2);
        for (let k = i0.i; k < i1.i; k++) {
          const c = i0.lista[k];
          if (t.k === 'std') { const tmp: Cel = { v: x, end: 0 }; p.atribuir(c, t, tmp, false); }
          else c.v = typeof x === 'number' ? converterNumero(x, t, t) : x;
          if (nome === 'iota') x = (x as number) + 1;
        }
        p.passo(i1.i - i0.i);
        return { v: undefined, end: 0 };
      }
      case 'find': case 'count': {
        const [i0, i1] = this.faixa(args);
        const alvo = p.lugar(args[2]);
        const t = this.tipoDoElemento(args[0]);
        let n = 0, achou = i1.i;
        for (let k = i0.i; k < i1.i; k++) {
          p.passo();
          if (this.compararValores(i0.lista[k].v, converterSeNumero(alvo.v, tirarRef(args[2].tipo!), t), t) === 0) { n++; if (achou === i1.i) achou = k; if (nome === 'find') break; }
        }
        if (nome === 'count') return { v: n, end: 0 };
        return { v: this.iteradorEm(args[0], achou), end: 0 };
      }
      case 'max_element': case 'min_element': {
        const [i0, i1] = this.faixa(args);
        const t = this.tipoDoElemento(args[0]);
        if (i0.i >= i1.i) return { v: this.iteradorEm(args[0], i1.i), end: 0 };
        let m = i0.i;
        const cmp = args[2] ? p.valor(args[2]) : null;
        /* Sem comparador, o operator< do tipo: o do programa, se ele escreveu um. */
        const menorDoTipo = (e as unknown as { menor?: FuncInfo }).menor;
        const menor = (x: Cel, y: Cel) => {
          if (cmp) return !!p.chamarValor(cmp, [x, y], (args[2] as unknown as { funcao?: FuncInfo }).funcao);
          if (menorDoTipo) return menorDoTipo.classe ? !!p.chamar(menorDoTipo, [y], x, null)?.v : !!p.chamar(menorDoTipo, [x, y], null, null)?.v;
          return this.compararValores(x.v, y.v, t) < 0;
        };
        for (let k = i0.i + 1; k < i1.i; k++) {
          p.passo();
          if (nome === 'max_element' ? menor(i0.lista[m], i0.lista[k]) : menor(i0.lista[k], i0.lista[m])) m = k;
        }
        return { v: this.iteradorEm(args[0], m), end: 0 };
      }
      case 'binary_search': case 'lower_bound': {
        const [i0, i1] = this.faixa(args);
        const t = this.tipoDoElemento(args[0]);
        const alvo = converterSeNumero(p.lugar(args[2]).v, tirarRef(args[2].tipo!), t);
        let lo = i0.i, hi = i1.i;
        while (lo < hi) { const m = (lo + hi) >> 1; p.passo(); if (this.compararValores(i0.lista[m].v, alvo, t) < 0) lo = m + 1; else hi = m; }
        if (nome === 'lower_bound') return { v: this.iteradorEm(args[0], lo), end: 0 };
        return { v: lo < i1.i && this.compararValores(i0.lista[lo].v, alvo, t) === 0 ? 1 : 0, end: 0 };
      }
      case 'accumulate': {
        const [i0, i1] = this.faixa(args);
        const tr = e.tipo!;
        let acc: Val = p.valor(args[2]);
        if (tr.k === 'std' && tr.nome === 'string') {
          const r = p.temp(p.novaCelTemp(tr), tr);
          let s = (acc as Str).s;
          for (let k = i0.i; k < i1.i; k++) s += (i0.lista[k].v as Str).s;
          r.v = this.novaString(s);
          return r;
        }
        const te = this.tipoDoElemento(args[0]);
        for (let k = i0.i; k < i1.i; k++) { p.passo(); acc = converterNumero((acc as number) + (converterNumero(i0.lista[k].v as number, te, tr) as number), tr, tr); }
        return { v: acc, end: 0 };
      }
      case 'distance': {
        const a = val(0) as Iter, b = val(1) as Iter;
        return { v: b.idx - a.idx, end: 0 };
      }
      case 'begin': case 'end': {
        const c = p.lugar(args[0]);
        return { v: { k: 'it', cont: c.v as Vec, idx: nome === 'begin' ? 0 : tamanhoDoCont(c.v) } as Iter, end: 0 };
      }
      case 'size': return { v: tamanhoDoCont(p.lugar(args[0]).v), end: 0 };
      case 'getline': {
        const s = p.lugar(args[0]);
        this.getline(p.lugar(args[1]), this.fonteDe(s));
        return s;
      }
      case 'abs': { const v = val(0) as number; return { v: Math.abs(v), end: 0 }; }
      case 'fabs': return { v: Math.abs(val(0) as number), end: 0 };
      case 'sqrt': return { v: Math.sqrt(val(0) as number), end: 0 };
      case 'floor': return { v: Math.floor(val(0) as number), end: 0 };
      case 'ceil': return { v: Math.ceil(val(0) as number), end: 0 };
      case 'round': { const v = val(0) as number; return { v: Math.sign(v) * Math.round(Math.abs(v)), end: 0 }; }
      case 'pow': return { v: Math.pow(val(0) as number, val(1) as number), end: 0 };
      case 'rand': {
        p.rand = (p.rand * 1103515245 + 12345) & 0x7fffffff;
        return { v: glibcRand(p), end: 0 };
      }
      case 'srand': iniciarRand(p, val(0) as number); return { v: undefined, end: 0 };
      case 'time': return { v: Math.floor(p.agoraNs() / 1e9), end: 0 };
      case 'exit': p.descarregar(); throw new (Object.getPrototypeOf(new Error()).constructor)('exit');
      case 'tolower': { const c = val(0) as number; return { v: c >= 65 && c <= 90 ? c + 32 : c, end: 0 }; }
      case 'toupper': { const c = val(0) as number; return { v: c >= 97 && c <= 122 ? c - 32 : c, end: 0 }; }
      case 'isdigit': { const c = val(0) as number; return { v: c >= 48 && c <= 57 ? 2048 : 0, end: 0 }; }
      case 'isalpha': { const c = val(0) as number; return { v: (c >= 65 && c <= 90) || (c >= 97 && c <= 122) ? 1024 : 0, end: 0 }; }
      case 'isspace': { const c = val(0) as number; return { v: [32, 9, 10, 11, 12, 13].includes(c) ? 8192 : 0, end: 0 }; }
      case 'setw': case 'setprecision': return { v: { k: 'man', nome, n: val(0) as number } as unknown as Val, end: 0 };
      case 'chrono::steady_clock::now': case 'chrono::high_resolution_clock::now': case 'chrono::system_clock::now':
        return { v: { k: 't', ns: p.agoraNs(), duracao: false } as Tempo, end: 0 };
      case 'chrono::duration_cast': {
        const d = val(0) as Tempo;
        const t = r.targs![0] as Std & { unidade?: string };
        return { v: { k: 't', ns: truncarPara(d.ns, t.unidade ?? 'ns'), duracao: true, unidade: (t.unidade ?? 'ns') as Tempo['unidade'] } as Tempo, end: 0 };
      }
    }
    throw new Error(`função std::${nome}`);
  }

  /** `make_unique<T>(...)` e `make_shared<T>(...)`: o objeto no heap, já dentro do ponteiro. */
  fazer(e: Extract<Expr, { k: 'call' }> & E, r: Extract<Resolucao, { k: 'chamadaStd' }>): Cel {
    const p = this.p;
    const t = r.targs![0];
    const shared = r.nome === 'make_shared';
    const tam = tamanho(t);
    const total = shared ? Math.ceil((16 + tam) / 8) * 8 : tam;
    const end = this.alocar(total);
    const bloco = this.mem.vivo(end)!;
    const cel: Cel = { v: valorVazio(t), end: shared ? end + 16 : end, bloco };
    (bloco as BlocoCpp).conteudo = [cel];
    const args = e.args as E[];
    const ctor = (e as unknown as { ctor?: FuncInfo }).ctor;
    const agregado = (e as unknown as { agregado?: number[] }).agregado;
    if (ctor) p.chamar(ctor, p.prepararArgs(ctor, args), cel, null);
    else if (agregado) p.agregado(cel, t, args, agregado);
    else if (t.k === 'std') this.construirComArgs(cel, t, args);
    else if (args.length) cel.v = p.valor(args[0]);
    else cel.v = valorVazio(t);
    const res = p.temp(p.novaCelTemp(e.tipo!), e.tipo!);
    const ptr: Ptr = { k: 'p', cel, end: cel.end };
    res.v = shared ? { k: 'sp', alvo: ptr, ctrl: { fortes: 1, bloco, juntoDoObjeto: true } } : { k: 'up', alvo: ptr, arr: false };
    return res;
  }

  faixa(args: E[]): [{ lista: Cel[]; i: number }, { lista: Cel[]; i: number }] {
    const a = this.p.valor(args[0]), b = this.p.valor(args[1]);
    const conv = (v: Val): { lista: Cel[]; i: number } => {
      if (v && typeof v === 'object' && v.k === 'it') {
        const it = v as Iter;
        if (ehVec(it.cont)) return { lista: it.cont.elems, i: it.idx };
        if (ehStr(it.cont)) { const s = it.cont; return { lista: Array.from({ length: s.s.length }, (_, i) => celDeChar(s, i)), i: it.idx }; }
        if (ehArv(it.cont)) return { lista: it.cont.nos.map(n => n.chave), i: it.idx };
      }
      if (ehPtr(v)) return { lista: v.arr ?? [v.cel!], i: v.idx ?? 0 };
      if (Array.isArray(v)) return { lista: v as Cel[], i: 0 };
      throw new Error('faixa');
    };
    const x = conv(a), y = conv(b);
    if (ehPtr(b) && !b.arr) y.lista = x.lista;
    return [x, y];
  }

  tipoDoElemento(e: E): TipoCpp {
    const t = tirarRef(e.tipo!);
    if (t.k === 'ptr') return t.alvo;
    if (t.k === 'array') return t.elem;
    if (t.k === 'std' && t.nome === 'iterador') {
      const c = t.args[0] as Std;
      if (c.nome === 'string') return CHAR;
      return c.args[0];
    }
    return t;
  }

  iteradorEm(e: E, i: number): Val {
    const v = this.p.valor(e);
    if (v && typeof v === 'object' && v.k === 'it') return { k: 'it', cont: (v as Iter).cont, idx: i } as Iter;
    if (ehPtr(v)) return this.p.andar(v, i - (v.idx ?? 0), tirarRef(e.tipo!));
    return v;
  }

  /**
   * O `std::sort` é introsort na libstdc++. Aqui ele ordena pelo comparador
   * de verdade, chamando o lambda do programa, e o relógio anda pelo número
   * de comparações que o introsort faz, que é o que a vereda mede.
   */
  ordenar(e: Extract<Expr, { k: 'call' }> & E): Cel {
    const p = this.p;
    const args = e.args as E[];
    const [i0, i1] = this.faixa(args);
    const t = this.tipoDoElemento(args[0]);
    const sub = i0.lista.slice(i0.i, i1.i);
    const cmp = args[2] ? p.valor(args[2]) : null;
    const funcao = args[2] ? (args[2] as unknown as { funcao?: FuncInfo }).funcao ?? (p.lugar(args[2]) as Cel & { funcao?: FuncInfo }).funcao : undefined;
    const menorDoTipo = (e as unknown as { menor?: FuncInfo }).menor;
    const menor = (x: Cel, y: Cel): boolean => {
      p.passo(2);
      if (cmp) return !!p.chamarValor(cmp, [x, y], funcao);
      if (menorDoTipo) {
        if (menorDoTipo.classe) return !!p.chamar(menorDoTipo, [y], x, null)?.v;
        return !!p.chamar(menorDoTipo, [x, y], null, null)?.v;
      }
      return this.compararValores(x.v, y.v, t) < 0;
    };
    // ordena cópias dos valores e os põe de volta nos mesmos lugares
    const lugares = sub.slice();
    const ordenados = mergeEstavel(sub, menor);
    const vals = ordenados.map(c => c.v);
    lugares.forEach((c, k) => { c.v = vals[k]; if (ehObj(c.v)) reenderecarObj(c.v, c.end); });
    return { v: undefined, end: 0 };
  }

  metodo(e: Extract<Expr, { k: 'call' }> & E, r: Extract<Resolucao, { k: 'chamadaStd' }>): Cel {
    const p = this.p;
    const [tipoNome, nome] = r.nome.split('.');
    const objE = r.obj as E;
    let obj = p.lugar(objE);
    let tObj = tirarRef(objE.tipo!) as Std;
    if (r.seta) {
      obj = this.alvoDaSeta(obj, tObj);
      tObj = (tObj.k === 'std' ? tObj.args[0] : (tObj as unknown as { alvo: TipoCpp }).alvo) as Std;
      if ((tirarRef(objE.tipo!) as TipoCpp).k === 'ptr') tObj = (tirarRef(objE.tipo!) as unknown as { alvo: Std }).alvo;
    }
    const args = e.args as E[];
    const val = (k: number) => p.valor(args[k]);
    const v = obj.v;
    switch (tipoNome) {
      case 'string': {
        const s = v as Str;
        switch (nome) {
          case 'size': case 'length': return { v: s.s.length, end: 0 };
          case 'capacity': return { v: s.cap, end: 0 };
          // pedir menos do que já tem não encolhe: desde o C++20 o reserve só cresce
          case 'reserve': this.reservarTexto(s, val(0) as number); return { v: undefined, end: 0 };
          case 'empty': return { v: s.s.length === 0 ? 1 : 0, end: 0 };
          case 'substr': {
            const pos = val(0) as number;
            if (pos > s.s.length) this.lancarStd('out_of_range', `basic_string::substr: __pos (which is ${pos}) > this->size() (which is ${s.s.length})`);
            const n = args[1] ? val(1) as number : Infinity;
            const c = p.temp(p.novaCelTemp(e.tipo!), e.tipo!);
            c.v = this.novaString(s.s.substr(pos, n === Infinity ? undefined : n));
            return c;
          }
          case 'find': case 'rfind': {
            const ta = tirarRef(args[0].tipo!);
            const alvo = this.textoDeValor(val(0), ta);
            const desde = args[1] ? val(1) as number : nome === 'find' ? 0 : Infinity;
            const i = nome === 'find' ? s.s.indexOf(alvo, desde) : s.s.lastIndexOf(alvo, desde);
            p.passo(Math.ceil(s.s.length / 8));
            return { v: i < 0 ? NPOS : i, end: 0 };
          }
          case 'append': this.acrescentar(s, this.textoDeValor(val(0), tirarRef(args[0].conv ?? args[0].tipo!))); return obj;
          case 'push_back': this.acrescentar(s, String.fromCharCode((val(0) as number) & 255)); return { v: undefined, end: 0 };
          case 'pop_back': s.s = s.s.slice(0, -1); return { v: undefined, end: 0 };
          case 'clear': s.s = ''; return { v: undefined, end: 0 };
          case 'c_str': case 'data': {
            const end = s.bloco?.endereco ?? obj.end + 16;
            const arr = [...s.s, '\u0000'].map((ch, i) => ({ v: ch.charCodeAt(0), end: end + i } as Cel));
            return { v: { k: 'p', cel: arr[0], arr, idx: 0, end }, end: 0 };
          }
          case 'at': {
            const i = val(0) as number;
            if (i >= s.s.length) this.lancarStd('out_of_range', `basic_string::at: __n (which is ${i}) >= this->size() (which is ${s.s.length})`);
            return celDeChar(s, i);
          }
          case 'back': return celDeChar(s, s.s.length - 1);
          case 'front': return celDeChar(s, 0);
          case 'begin': return { v: { k: 'it', cont: s, idx: 0 }, end: 0 };
          case 'end': return { v: { k: 'it', cont: s, idx: s.s.length }, end: 0 };
        }
        break;
      }
      case 'vector': {
        const vec = v as Vec;
        const el = vec.tElem;
        switch (nome) {
          case 'push_back': {
            const a = args[0];
            const src = p.lugar(a);
            const mover = a.cat === 'x' || p.temporarioDe(src, a);
            p.gastar(p.custo.pushBack);
            this.acrescentarElemento(vec, c => {
              if (el.k === 'classe' || el.k === 'std') {
                if (p.temporarioDe(src, a) && el.k === 'std') p.construirDe(c, el, src, true);
                else p.construirDe(c, el, src, mover);
              } else c.v = src.v;
            });
            return { v: undefined, end: 0 };
          }
          case 'emplace_back': {
            const ctor = (e as unknown as { ctor?: FuncInfo }).ctor;
            this.acrescentarElemento(vec, c => {
              if (ctor) p.chamar(ctor, p.prepararArgs(ctor, args), c, null);
              else if (el.k === 'std') this.construirComArgs(c, el, args);
              else c.v = args.length ? p.valor(args[0]) : valorVazio(el);
            });
            return { v: undefined, end: 0 };
          }
          case 'pop_back': { const c = vec.elems.pop(); if (c) p.destruir(c, el); return { v: undefined, end: 0 }; }
          case 'clear': { for (const c of vec.elems) p.destruir(c, el); vec.elems = []; return { v: undefined, end: 0 }; }
          case 'size': return { v: vec.elems.length, end: 0 };
          case 'capacity': return { v: vec.cap, end: 0 };
          case 'empty': return { v: vec.elems.length ? 0 : 1, end: 0 };
          case 'at': {
            const i = val(0) as number;
            if (i >= vec.elems.length || i < 0) {
              const nv = `std::vector<${tipoDemangled(vec.tElem)}, std::allocator<${tipoDemangled(vec.tElem)}> >`;
              this.lancarStd('out_of_range', `vector::_M_range_check: __n (which is ${i < 0 ? BigInt.asUintN(64, BigInt(i)).toString() : i}) >= this->size() (which is ${vec.elems.length})`, [
                `std::__throw_out_of_range_fmt(char const*, ...) (in ${LIBSTDCXX})`,
                `${nv}::_M_range_check(unsigned long) const (stl_vector.h:1158)`,
                `${nv}::at(unsigned long) (stl_vector.h:1180)`,
              ]);
            }
            return vec.elems[i];
          }
          case 'back': return vec.elems[vec.elems.length - 1] ?? { v: 0, end: 0 };
          case 'front': return vec.elems[0] ?? { v: 0, end: 0 };
          case 'begin': case 'cbegin': return { v: { k: 'it', cont: vec, idx: 0 }, end: 0 };
          case 'end': case 'cend': return { v: { k: 'it', cont: vec, idx: vec.elems.length }, end: 0 };
          case 'reserve': { const n = val(0) as number; if (n > vec.cap) this.realocar(vec, n); return { v: undefined, end: 0 }; }
          case 'resize': {
            const n = val(0) as number;
            const modelo = args[1] ? p.lugar(args[1]) : null;
            if (n < vec.elems.length) { while (vec.elems.length > n) p.destruir(vec.elems.pop()!, el); return { v: undefined, end: 0 }; }
            const faltam = n - vec.elems.length;
            if (n > vec.cap) this.realocar(vec, vec.elems.length + Math.max(vec.elems.length, faltam));
            for (let k = 0; k < faltam; k++) {
              const c: Cel = { v: undefined, end: vec.base + vec.elems.length * tamanho(el), bloco: vec.bloco };
              if (modelo) p.construirDe(c, el, modelo, false); else p.iniciarPadrao(c, el);
              vec.elems.push(c);
            }
            return { v: undefined, end: 0 };
          }
          case 'data': return { v: { k: 'p', cel: vec.elems[0] ?? null, arr: vec.elems, idx: 0, end: vec.base }, end: 0 };
          case 'erase': {
            const it = val(0) as Iter;
            const fim = args[1] ? (val(1) as Iter).idx : it.idx + 1;
            const removidos = fim - it.idx;
            for (let k = it.idx; k + removidos < vec.elems.length; k++) p.atribuir(vec.elems[k], el, vec.elems[k + removidos], true);
            for (let k = 0; k < removidos; k++) p.destruir(vec.elems.pop()!, el);
            p.passo(vec.elems.length - it.idx);
            return { v: { k: 'it', cont: vec, idx: it.idx }, end: 0 };
          }
          case 'insert': {
            const it = val(0) as Iter;
            const src = p.lugar(args[1]);
            const tmp: Cel = { v: undefined, end: p.empilhar(el) };
            p.construirDe(tmp, el, src, false);
            this.acrescentarElemento(vec, c => p.construirDe(c, el, tmp, true));
            for (let k = vec.elems.length - 1; k > it.idx; k--) { const a = vec.elems[k].v; vec.elems[k].v = vec.elems[k - 1].v; vec.elems[k - 1].v = a; }
            p.destruir(tmp, el);
            p.passo(vec.elems.length - it.idx);
            return { v: { k: 'it', cont: vec, idx: it.idx }, end: 0 };
          }
        }
        break;
      }
      case 'map': case 'set': {
        const a = v as Arv;
        switch (nome) {
          case 'size': return { v: a.nos.length, end: 0 };
          case 'empty': return { v: a.nos.length ? 0 : 1, end: 0 };
          case 'clear': { for (let i = a.nos.length - 1; i >= 0; i--) this.apagarNo(a, a.nos[i]); a.nos = []; return { v: undefined, end: 0 }; }
          case 'count': return { v: this.posicao(a, p.lugar(args[0]).v).achou ? 1 : 0, end: 0 };
          case 'find': { const { i, achou } = this.posicao(a, p.lugar(args[0]).v); return { v: { k: 'it', cont: a, idx: achou ? i : a.nos.length }, end: 0 }; }
          case 'begin': return { v: { k: 'it', cont: a, idx: 0 }, end: 0 };
          case 'end': return { v: { k: 'it', cont: a, idx: a.nos.length }, end: 0 };
          case 'at': {
            const { i, achou } = this.posicao(a, p.lugar(args[0]).v);
            if (!achou) this.lancarStd('out_of_range', 'map::at');
            return a.nos[i].valor!;
          }
          case 'erase': {
            const x = val(0);
            if (x && typeof x === 'object' && (x as Iter).k === 'it') { const no = a.nos[(x as Iter).idx]; a.nos.splice((x as Iter).idx, 1); this.apagarNo(a, no); return { v: undefined, end: 0 }; }
            const { i, achou } = this.posicao(a, p.lugar(args[0]).v);
            if (!achou) return { v: 0, end: 0 };
            const no = a.nos[i];
            a.nos.splice(i, 1);
            this.apagarNo(a, no);
            return { v: 1, end: 0 };
          }
          case 'insert': {
            const src = p.lugar(args[0]);
            const mover = p.temporarioDe(src, args[0]) || args[0].cat === 'x';
            const res = tipoNome === 'set' ? this.inserirNo(a, src, null, mover) : this.inserirNo(a, (src.v as Par).a, (src.v as Par).b, mover);
            const t = e.tipo! as Std;
            const c = p.temp(p.novaCelTemp(t), t);
            c.v = { k: 'par', a: { v: { k: 'it', cont: a, idx: a.nos.indexOf(res.no) }, end: c.end }, b: { v: res.novo ? 1 : 0, end: c.end + 8 } };
            return c;
          }
        }
        break;
      }
      case 'unique_ptr': case 'shared_ptr': {
        const u = v as Up;
        const us = v as unknown as Sp;
        switch (nome) {
          case 'get': return { v: u.alvo ?? NULO, end: 0 };
          case 'release': { const a = u.alvo; u.alvo = null; return { v: a ?? NULO, end: 0 }; }
          case 'reset': {
            const novo = args[0] ? (val(0) as Ptr) : null;
            if (tipoNome === 'unique_ptr') {
              const velho = u.alvo;
              u.alvo = novo && novo.end ? novo : null;
              if (velho) this.apagar(velho, tObj.args[0], u.arr);
            } else {
              this.soltarShared(us, tObj);
              if (novo && novo.end) { const ctrl = this.mem.vivo(this.alocar(24))!; us.alvo = novo; us.ctrl = { fortes: 1, bloco: ctrl, juntoDoObjeto: false }; }
            }
            return { v: undefined, end: 0 };
          }
          case 'use_count': return { v: us.ctrl?.fortes ?? 0, end: 0 };
        }
        break;
      }
      case 'duration': {
        if (nome === 'count') {
          const d = v as Tempo;
          const t = tObj as Std & { unidade?: string };
          const u = t.unidade ?? d.unidade ?? 'ns';
          const div = { ns: 1, us: 1e3, ms: 1e6, s: 1e9 }[u as 'ns'];
          if (t.args[0]?.k === 'double') return { v: d.ns / div, end: 0 };
          return { v: Math.trunc(d.ns / div), end: 0 };
        }
        break;
      }
      case 'excecao':
        if (nome === 'what') {
          const x = v as Excecao;
          const end = x.cow?.bloco.endereco ?? 0;
          const arr = [...paraBytesStr(x.msg), 0].map((b, i) => ({ v: b, end: end + 24 + i } as Cel));
          return { v: { k: 'p', cel: arr[0], arr, idx: 0, end: end + 24 }, end: 0 };
        }
        break;
      case 'istream':
        switch (nome) {
          case 'ignore': {
            const f = this.fonteDe(obj);
            f.usar();
            const n = args[0] ? val(0) as number : 1;
            const delim = args[1] ? val(1) as number : -1;
            for (let k = 0; k < n; k++) { const b = f.lerByte(); if (b < 0 || b === delim) break; }
            return obj;
          }
          case 'fail': return { v: this.fonteDe(obj).falhou ? 1 : 0, end: 0 };
          case 'eof': return { v: this.fonteDe(obj).fim ? 1 : 0, end: 0 };
          case 'good': { const f = this.fonteDe(obj); return { v: !f.falhou && !f.fim ? 1 : 0, end: 0 }; }
          case 'clear': { const f = this.fonteDe(obj); f.falhou = false; f.fim = false; return { v: undefined, end: 0 }; }
          case 'is_open': return { v: (obj.v as Fluxo).arq?.aberto ? 1 : 0, end: 0 };
          case 'close': {
            const arq = (obj.v as Fluxo).arq;
            if (arq && !arq.aberto) arq.falhou = true;
            this.fecharArquivo(arq);
            return { v: undefined, end: 0 };
          }
          case 'open': this.abrirArquivo(obj, this.textoDeValor(val(0), tirarRef((args[0] as E).tipo!))); return { v: undefined, end: 0 };
        }
        break;
      case 'ostream':
        if (nome === 'flush') { p.descarregar(); return obj; }
        break;
    }
    throw new Error(`método ${r.nome}`);
  }

  // ---------- exceções ----------

  /** A exceção da biblioteca: o objeto no heap das exceções e a mensagem num texto com contagem de referências. */
  lancarStd(tipo: string, msg: string, quadros: string[] = []): never {
    const t: TipoCpp = { k: 'std', nome: 'excecao', args: [], sub: tipo };
    const bloco = this.blocoDaExcecao(t, quadros);
    const cow = this.mem.vivo(this.alocar(msg.length + 25))!;
    const cel: Cel = { v: { k: 'x', tipo, msg, cow: { bloco: cow, refs: 0 } } as unknown as Val, end: 0 };
    return this.p.lancarOuTerminar(new Lancada(cel, t, bloco), quadros);
  }

  /** A exceção que chegou ao terminate: o objeto dela é "possibly lost", e a mensagem, alcançável. */
  excecaoNoTerminate?: Lancada;

  blocoDaExcecao(t: TipoCpp, quadros: string[] = []): Bloco {
    const tam = 128 + Math.max(tamanho(t), 1);
    const end = this.mem.malloc(tam, this.p.pilhaDoValgrind([`__cxa_allocate_exception (in ${LIBSTDCXX})`, ...quadros]), 'malloc');
    return this.mem.vivo(end)!;
  }

  liberarExcecao(x: Lancada): void {
    this.p.destruir(x.valor, x.tipo);
    if (x.bloco && !x.bloco.livre) this.mem.liberar(x.bloco, []);
  }

  /** A exceção montada pelo programa: `throw std::runtime_error("...")`. */
  excecaoDoPrograma(cel: Cel, sub: string, msg: string): void {
    const cow = this.mem.vivo(this.alocar(msg.length + 25))!;
    cel.v = { k: 'x', tipo: sub, msg, cow: { bloco: cow, refs: 0 } } as unknown as Val;
  }

  // ---------- Valgrind ----------

  acessoFora(p: Ptr, t: TipoCpp): void {
    if (!this.p.op.valgrind) return;
    const tam = Math.min(8, Math.max(1, tamanho(t)));
    this.erroDeAcesso(p.end, tam, false);
  }

  acessoMorto(c: Cel, t: TipoCpp): void {
    if (!this.p.op.valgrind) return;
    this.erroDeAcesso(c.end, Math.min(8, Math.max(1, tamanho(t))), false);
  }

  erroDeAcesso(end: number, tam: number, escrita: boolean): void {
    const P = `==${this.p.pid}==`;
    const pilha = this.p.pilhaDoValgrind();
    const texto = `${P} Invalid ${escrita ? 'write' : 'read'} of size ${tam}\n` + this.linhasDaPilha(pilha) + this.descreverEndereco(end) + `${P} \n`;
    this.registrarVg(`acesso|${escrita}|${tam}|${pilha.join('|')}`, texto);
  }

  erroVg(titulo: string, end: number, linha: string): void {
    const P = `==${this.p.pid}==`;
    const pilha = [linha, ...this.p.pilhaDoValgrind()];
    const texto = `${P} ${titulo}\n` + this.linhasDaPilha(pilha) + this.descreverEndereco(end) + `${P} \n`;
    this.registrarVg(`${titulo}|${pilha.join('|')}`, texto);
  }

  registrarVg(chave: string, texto: string): void {
    const n = this.p.errosVg.get(chave) ?? 0;
    this.p.errosVg.set(chave, n + 1);
    if (n === 0) this.p.escreverErro(texto);
  }

  enderecoFalso(linha: string): string {
    if (linha.startsWith('operator new(')) return '0x4846FA3';
    if (linha.startsWith('operator new[](')) return '0x48485C3';
    if (linha.startsWith('operator delete(')) return '0x484A61D';
    if (linha.startsWith('operator delete[](')) return '0x484AB3F';
    let h = 0;
    for (const c of linha) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return '0x' + (0x109000 + (h % 0xfff)).toString(16).toUpperCase();
  }

  linhasDaPilha(pilha: string[]): string {
    return pilha.map((l, i) => `==${this.p.pid}==    ${i ? 'by' : 'at'} ${this.enderecoFalso(l)}: ${l}\n`).join('');
  }

  descreverEndereco(end: number): string {
    const P = `==${this.p.pid}==`;
    const b = this.mem.blocoDe(end) ?? this.blocoVizinho(end);
    if (!b) {
      const r = this.mem.regiao(end, 1);
      if (r?.nome === 'pilha') return `${P}  Address 0x${end.toString(16)} is on thread 1's stack\n`;
      return `${P}  Address 0x${end.toString(16)} is not stack'd, malloc'd or (recently) free'd\n`;
    }
    const hex = `0x${end.toString(16)}`;
    let rel: string;
    if (end < b.endereco) rel = `${b.endereco - end} bytes before`;
    else if (end >= b.endereco + b.tamanho) rel = `${end - (b.endereco + b.tamanho)} bytes after`;
    else rel = `${end - b.endereco} bytes inside`;
    const aloc = (b as BlocoCpp & { linhaDoAlocador?: string }).linhaDoAlocador ?? `malloc ${VG}`;
    if (b.livre) {
      return `${P}  Address ${hex} is ${rel} a block of size ${b.tamanho} free'd\n` + this.linhasDaPilha(b.pilhaDoFree ?? []) + `${P}  Block was alloc'd at\n` + this.linhasDaPilha([aloc, ...b.pilhaDoMalloc]);
    }
    return `${P}  Address ${hex} is ${rel} a block of size ${b.tamanho} alloc'd\n` + this.linhasDaPilha([aloc, ...b.pilhaDoMalloc]);
  }

  blocoVizinho(end: number): Bloco | undefined {
    let melhor: Bloco | undefined, dist = Infinity;
    for (const b of this.mem.blocos) {
      if (b.interno) continue;
      const d = end < b.endereco ? b.endereco - end : end - (b.endereco + b.tamanho) + 1;
      if (d >= 0 && d <= 32 && d < dist) { dist = d; melhor = b; }
    }
    return melhor;
  }

  morteNoValgrind(s: Sinal): void {
    const P = `==${this.p.pid}==`;
    const num = { SIGSEGV: 11, SIGABRT: 6, SIGFPE: 8 }[s.nome];
    let t = `${P} \n${P} Process terminating with default action of signal ${num} (${s.nome})\n`;
    if (s.nome === 'SIGSEGV') {
      t += `${P}  ${s.mensagem || 'Access not within mapped region'} at address 0x${s.endereco.toString(16).toUpperCase()}\n`;
      t += this.linhasDaPilha(s.pilha);
      if (!s.mensagem) t += `${P}  If you believe this happened as a result of a stack\n${P}  overflow in your program's main thread (unlikely but\n${P}  possible), you can try to increase the size of the\n${P}  main thread stack using the --main-stacksize= flag.\n${P}  The main thread stack size used in this run was 8388608.\n`;
    } else {
      t += this.linhasDaPilha(s.pilha);
    }
    this.p.escreverErro(t);
  }

  /**
   * O fim de um `valgrind --tool=dhat`: o total pedido, o pico (`t-gmax`) e
   * o que sobrou. As leituras e as escritas no heap o simulador não conta, e
   * diz isso no lugar das duas linhas, como o simulador de Rust.
   */
  resumoDoDhat(pasta: string): void {
    const P = `==${this.p.pid}==`;
    const { pico, vivos } = this.mem;
    this.p.escreverErro(`${P} \n${P} Total:     ${milhar(this.mem.bytesAlocados)} bytes in ${milhar(this.mem.allocs)} blocks\n${P} At t-gmax: ${milhar(pico.bytes)} bytes in ${milhar(pico.blocos)} blocks\n${P} At t-end:  ${milhar(vivos.bytes)} bytes in ${milhar(vivos.blocos)} blocks\n${P} [simulador] As leituras e as escritas no heap (Reads, Writes) não são contadas aqui.\n${P} \n${P} To view the resulting profile, open\n${P}   file:///usr/libexec/valgrind/dh_view.html\n${P} in a web browser, click on "Load...", and then select the file\n${P}   ${pasta}/dhat.out.${this.p.pid}\n${P} The text at the bottom explains the abbreviations used in the output.\n`);
  }

  /** Os bytes que o memcheck chamaria de "definitely lost" agora, para as tarefas lerem sem analisar o texto. */
  bytesPerdidosDeVez(): number {
    const vivos = this.mem.blocos.filter(b => !b.livre);
    const cls = this.classificar(vivos);
    return vivos.filter(b => cls.get(b) === 'definitely').reduce((s, b) => s + b.tamanho, 0);
  }

  resumoDoValgrind(): void {
    const P = `==${this.p.pid}==`;
    const vivos = this.mem.blocos.filter(b => !b.livre);
    const bytesVivos = vivos.reduce((s, b) => s + b.tamanho, 0);
    let t = `${P} \n${P} HEAP SUMMARY:\n${P}     in use at exit: ${milhar(bytesVivos)} bytes in ${milhar(vivos.length)} blocks\n${P}   total heap usage: ${milhar(this.mem.allocs)} allocs, ${milhar(this.mem.frees)} frees, ${milhar(this.mem.bytesAlocados)} bytes allocated\n${P} \n`;
    if (!vivos.length) t += `${P} All heap blocks were freed -- no leaks are possible\n${P} \n`;
    else {
      const cls = this.classificar(vivos);
      if (this.p.op.leakCheckFull) {
        type Reg = { tipo: string; pilha: string[]; blocos: Bloco[]; indiretos: number };
        const regs = new Map<string, Reg>();
        for (const b of vivos) {
          const tipo = cls.get(b)!;
          const pilha = [(b as BlocoCpp & { linhaDoAlocador?: string }).linhaDoAlocador ?? `malloc ${VG}`, ...b.pilhaDoMalloc];
          const k = tipo + '|' + pilha.join('|');
          const r = regs.get(k) ?? { tipo, pilha, blocos: [], indiretos: 0 };
          r.blocos.push(b);
          if (tipo === 'definitely') r.indiretos += this.indiretosDe(b, cls);
          regs.set(k, r);
        }
        const sz = (r: Reg) => r.blocos.reduce((s, b) => s + b.tamanho, 0) + r.indiretos;
        const lista = [...regs.values()].sort((a, b) => (sz(a) - sz(b)) || (a.blocos.length - b.blocos.length));
        lista.forEach((r, i) => {
          if (r.tipo !== 'definitely' && r.tipo !== 'possibly') return;
          const diretos = r.blocos.reduce((s, b) => s + b.tamanho, 0);
          const tam = r.indiretos ? `${milhar(diretos + r.indiretos)} (${milhar(diretos)} direct, ${milhar(r.indiretos)} indirect) bytes` : `${milhar(diretos)} bytes`;
          t += `${P} ${tam} in ${milhar(r.blocos.length)} blocks are ${r.tipo === 'definitely' ? 'definitely lost' : 'possibly lost'} in loss record ${i + 1} of ${lista.length}\n` + this.linhasDaPilha(r.pilha) + `${P} \n`;
          this.p.errosVg.set('vazamento|' + i, 1);
        });
      }
      const soma = (k: string) => { const bs = vivos.filter(b => cls.get(b) === k); return `${milhar(bs.reduce((s, b) => s + b.tamanho, 0))} bytes in ${milhar(bs.length)} blocks`; };
      t += `${P} LEAK SUMMARY:\n${P}    definitely lost: ${soma('definitely')}\n${P}    indirectly lost: ${soma('indirectly')}\n${P}      possibly lost: ${soma('possibly')}\n${P}    still reachable: ${soma('still')}\n`;
      const heur = vivos.filter(b => this.heuristica.has(b));
      if (heur.length) t += `${P}                       of which reachable via heuristic:\n${P}                         stdstring          : ${milhar(heur.reduce((s, b) => s + b.tamanho, 0))} bytes in ${milhar(heur.length)} blocks\n`;
      t += `${P}         suppressed: 0 bytes in 0 blocks\n`;
      if (vivos.some(b => cls.get(b) === 'still')) t += `${P} Reachable blocks (those to which a pointer was found) are not shown.\n${P} To see them, rerun with: --leak-check=full --show-leak-kinds=all\n`;
      if (!this.p.op.leakCheckFull) t += `${P} Rerun with --leak-check=full to see details of leaked memory\n`;
      t += `${P} \n`;
    }
    let erros = 0;
    for (const v of this.p.errosVg.values()) erros += v;
    t += `${P} For lists of detected and suppressed errors, rerun with: -s\n${P} ERROR SUMMARY: ${milhar(erros)} errors from ${milhar(this.p.errosVg.size)} contexts (suppressed: 0 from 0)\n`;
    this.p.escreverErro(t);
  }

  /** Os blocos que cada valor alcança: o que o Valgrind acharia lendo a memória. */
  apontados(v: Val, r: Set<Bloco>, visto = new Set<object>()): void {
    if (!v || typeof v !== 'object') return;
    if (visto.has(v as object)) return;
    visto.add(v as object);
    const blocoDe = (end: number) => { const b = this.mem.blocoDe(end); if (b && !b.livre) r.add(b); };
    switch (v.k) {
      case 'p': if (v.end) blocoDe(v.arr ? ((v.arr[0]?.bloco as Bloco | undefined)?.endereco ?? v.end) : v.end); return;
      case 's': if (v.bloco) r.add(v.bloco); return;
      case 'v': if (v.bloco) r.add(v.bloco); return;
      case 'a': for (const n of v.nos) r.add(n.bloco); return;
      case 'up': if (v.alvo) this.apontados(v.alvo, r, visto); return;
      case 'sp': if (v.ctrl) r.add(v.ctrl.bloco); if (v.alvo) this.apontados(v.alvo, r, visto); return;
      case 'o': for (const c of v.campos) if (c) this.apontados(c.v, r, visto); return;
      case 'par': this.apontados(v.a.v, r, visto); this.apontados(v.b.v, r, visto); return;
    }
  }

  conteudoDe(b: Bloco): Val[] {
    const c = (b as BlocoCpp).conteudo;
    return c ? c.map(x => x.v) : [];
  }

  /** Os blocos achados só pela heurística de std::string, que o resumo conta à parte. */
  heuristica = new Set<Bloco>();

  classificar(vivos: Bloco[]): Map<Bloco, string> {
    const r = new Map<Bloco, string>();
    const alcancados = new Set<Bloco>();
    const fila: Bloco[] = [];
    const marcar = (bs: Set<Bloco>) => { for (const b of bs) if (!alcancados.has(b)) { alcancados.add(b); fila.push(b); } };
    const raizes = new Set<Bloco>();
    for (const g of this.p.globais) if (g) this.apontados(g.v, raizes);
    // numa queda, a pilha ainda existe e o Valgrind a lê
    for (const q of this.p.pilha) for (const c of q.locais) if (c) this.apontados(c.v, raizes);
    marcar(raizes);
    while (fila.length) {
      const b = fila.shift()!;
      const out = new Set<Bloco>();
      for (const v of this.conteudoDe(b)) this.apontados(v, out);
      marcar(out);
    }
    // a exceção que chegou ao terminate: o ponteiro que o runtime guarda
    // aponta para o meio do bloco (depois do cabeçalho de 128 bytes), e o
    // Valgrind chama isso de "possibly"; a mensagem dentro dela é achada pela
    // heurística de std::string
    const x = this.excecaoNoTerminate;
    if (x?.bloco && !x.bloco.livre) {
      r.set(x.bloco, 'possibly');
      const cow = (x.valor.v as Excecao | undefined)?.cow?.bloco;
      if (cow && !cow.livre && !alcancados.has(cow)) { r.set(cow, 'still'); this.heuristica.add(cow); }
    }
    for (const b of vivos) {
      if (r.has(b)) continue;
      if (b.interno || alcancados.has(b)) { r.set(b, 'still'); continue; }
    }
    const perdidos = vivos.filter(b => !r.has(b));
    const apontadoPorPerdido = new Set<Bloco>();
    for (const b of perdidos) {
      const out = new Set<Bloco>();
      for (const v of this.conteudoDe(b)) this.apontados(v, out);
      for (const x of out) if (x !== b) apontadoPorPerdido.add(x);
    }
    for (const b of perdidos) r.set(b, apontadoPorPerdido.has(b) ? 'indirectly' : 'definitely');
    return r;
  }

  indiretosDe(raiz: Bloco, cls: Map<Bloco, string>): number {
    const visto = new Set<Bloco>([raiz]);
    const fila = [raiz];
    let soma = 0;
    while (fila.length) {
      const b = fila.shift()!;
      const out = new Set<Bloco>();
      for (const v of this.conteudoDe(b)) this.apontados(v, out);
      for (const x of out) if (!visto.has(x) && cls.get(x) === 'indirectly') { visto.add(x); soma += x.tamanho; fila.push(x); }
    }
    return soma;
  }
}

// ---------- utilidades ----------

/**
 * O `std::string::npos`, o maior size_t. O inteiro de 64 bits sem sinal mora
 * num número do JavaScript, que guarda 53 bits: perto de 2^64 os valores
 * colapsam no mesmo, e é como -1 que ele aparece na prática (o `find` que não
 * acha, o `size() - 1` de um vector vazio). Escrito, sai como o g++ escreve.
 */
const NPOS = 2 ** 64;

function textoDoInteiro(v: number, t: TipoCpp): string {
  if (v >= NPOS && t.k === 'int' && /unsigned long/.test(t.nome)) return '18446744073709551615';
  return String(v);
}

function desloc2(t: Std): number {
  const [a, b] = t.args;
  const al = Math.max(1, Math.min(8, b.k === 'std' || b.k === 'classe' ? 8 : tamanho(b)));
  return Math.ceil(tamanho(a) / al) * al;
}

function celDeChar(s: Str, i: number): Cel {
  const cel = {
    end: (s.bloco?.endereco ?? 0) + i,
    get v(): Val { return s.s.charCodeAt(i); },
    set v(x: Val) { const n = (x as number) & 255; s.s = s.s.slice(0, i) + String.fromCharCode(n) + s.s.slice(i + 1); },
  };
  return cel as Cel;
}

function compararBytes(a: string, b: string): number {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    const d = (a.charCodeAt(i) & 255) - (b.charCodeAt(i) & 255);
    if (d) return d;
  }
  return a.length - b.length;
}

function comparacao(op: string, c: number): boolean {
  switch (op) {
    case '==': return c === 0;
    case '!=': return c !== 0;
    case '<': return c < 0;
    case '>': return c > 0;
    case '<=': return c <= 0;
    case '>=': return c >= 0;
  }
  return false;
}

function tamanhoDoCont(v: Val): number {
  if (ehVec(v)) return v.elems.length;
  if (ehStr(v)) return v.s.length;
  if (ehArv(v)) return v.nos.length;
  if (Array.isArray(v)) return (v as Cel[]).length;
  return 0;
}

function ehTextoDeChar(t: TipoCpp): boolean {
  const el = t.k === 'array' ? t.elem : t.k === 'ptr' ? t.alvo : null;
  return !!el && el.k === 'int' && (el.nome === 'char' || el.nome === 'signed char' || el.nome === 'unsigned char');
}

function converterSeNumero(v: Val, de: TipoCpp, para: TipoCpp): Val {
  return typeof v === 'number' ? converterNumero(v, de, para) : v;
}

/** O movimento que não lança, que é o que deixa o vetor mover em vez de copiar ao crescer. */
function moveSemLancar(t: TipoCpp): boolean {
  if (t.k === 'std') return true;
  if (t.k === 'classe') {
    const c = t.def.info as ClasseInfo;
    if (!c.movimento || c.movimento.igual === 'delete') return false;
    if (c.movimento.implicita) return c.campos.every(x => x.estatico || moveSemLancar(x.tipo));
    return !!(c.movimento.decl as { noexcept?: boolean }).noexcept;
  }
  return true;
}

function mergeEstavel(xs: Cel[], menor: (a: Cel, b: Cel) => boolean): Cel[] {
  if (xs.length <= 1) return xs.slice();
  const m = xs.length >> 1;
  const a = mergeEstavel(xs.slice(0, m), menor), b = mergeEstavel(xs.slice(m), menor);
  const r: Cel[] = [];
  let i = 0, j = 0;
  while (i < a.length && j < b.length) r.push(menor(b[j], a[i]) ? b[j++] : a[i++]);
  while (i < a.length) r.push(a[i++]);
  while (j < b.length) r.push(b[j++]);
  return r;
}

function reenderecarObj(o: Obj, base: number): void {
  for (const [i, campo] of o.def.campos.entries()) {
    const c = o.campos[i];
    if (!c || campo.estatico) continue;
    c.end = base + campo.desloc;
  }
}

function truncarPara(ns: number, u: string): number {
  const div = { ns: 1, us: 1e3, ms: 1e6, s: 1e9 }[u as 'ns'] ?? 1;
  return Math.trunc(ns / div) * div;
}

function formatarFixo6(v: number): string {
  const s = v.toFixed(6);
  return s === '-0.000000' ? '-0.000000' : s;
}

function milhar(n: number): string {
  return n.toLocaleString('en-US');
}

function paraBytesStr(s: string): number[] {
  return [...s].map(c => c.charCodeAt(0) & 255);
}

/** O `rand()` da glibc, com o gerador aditivo de 31 posições, para a mesma semente dar a mesma sequência. */
function iniciarRand(p: ProcessoCpp, semente: number): void {
  const r: number[] = new Array(344);
  r[0] = semente >>> 0 || 1;
  for (let i = 1; i < 31; i++) {
    const hi = Math.floor(r[i - 1] / 127773), lo = r[i - 1] % 127773;
    let w = 16807 * lo - 2836 * hi;
    if (w < 0) w += 2147483647;
    r[i] = w;
  }
  for (let i = 31; i < 34; i++) r[i] = r[i - 31];
  for (let i = 34; i < 344; i++) r[i] = (r[i - 31] + r[i - 3]) >>> 0;
  (p as unknown as { glibc: { r: number[]; i: number } }).glibc = { r, i: 344 };
}

function glibcRand(p: ProcessoCpp): number {
  const pp = p as unknown as { glibc?: { r: number[]; i: number } };
  if (!pp.glibc) iniciarRand(p, 1);
  const g = pp.glibc!;
  const v = (g.r[g.i - 31] + g.r[g.i - 3]) >>> 0;
  g.r.push(v);
  g.i++;
  return v >>> 1;
}

export type { Lam };
