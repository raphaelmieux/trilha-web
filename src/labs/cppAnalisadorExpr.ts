import { ForaDoSimulador, type Diagnostico, type Pedaco } from './cLexico';
import {
  type TipoCpp, type DefClasse, VOID, BOOL, INT, LONG, ULONG, CHAR, DOUBLE, FLOAT, NULLPTR, SIZE_T, STRING, AUTO,
  ptr, ref, tamanho, ehInteiro, ehReal, ehAritmetico, ehPonteiro, semSinal, tirarRef, promover, comum, mesmoTipo, nomeDoTipo, nomeComAka, nomeSemApelido, semApelido,
} from './cppTipos';
import type { Expr, Stmt, VarDecl, TipoSint, ParteDoNome, ArgDoModelo, Captura } from './cppSintaxe';
import {
  AnalisadorBase, ErroSemantico, trivDtor, FUNCOES_STD, OBJETOS_STD, clonar,
  type FuncInfo, type ClasseInfo, type Cat, type Local, type CampoInfo,
} from './cppAnalisador';

/**
 * Os comandos e as expressões do analisador de C++.
 *
 * Cada expressão sai daqui com `tipo` (sem a referência de fora: o que é
 * referência vira lugar, `cat: 'l'`) e com a resolução que o executor segue
 * em `r`. A conversão implícita que um lugar pede fica em `conv`, e o
 * executor a aplica depois de calcular o valor.
 */

export interface Info { tipo: TipoCpp; cat: Cat }

type E = Expr & { tipo?: TipoCpp; cat?: Cat; r?: Resolucao; conv?: TipoCpp; parenteses?: boolean };

export type Resolucao =
  | { k: 'local'; slot: number }
  | { k: 'global'; slot: number }
  | { k: 'campo'; indice: number }
  | { k: 'captura'; nome: string }
  | { k: 'func'; f: FuncInfo }
  | { k: 'std'; nome: string }
  | { k: 'fluxo'; qual: 'cout' | 'cerr' | 'cin' }
  | { k: 'manip'; nome: string }
  | { k: 'chamada'; f: FuncInfo; obj?: Expr; seta?: boolean; thisImplicito?: boolean }
  | { k: 'chamadaStd'; nome: string; obj?: Expr; seta?: boolean; targs?: TipoCpp[] }
  | { k: 'chamadaLambda' }
  | { k: 'ctor'; f: FuncInfo }
  | { k: 'agregado'; campos: number[] }
  | { k: 'construirStd' }
  | { k: 'escalar' }
  | { k: 'sobrecarga'; f: FuncInfo; membro: boolean }
  | { k: 'opStd'; op: string }
  | { k: 'par'; qual: 'a' | 'b' }
  | { k: 'lambda'; f: FuncInfo; capturas: { nome: string; ref: boolean; de: Resolucao; tipo: TipoCpp }[] };

/** Como a variável começa a existir: o executor lê isto, e não a sintaxe. */
/**
 * O tipo do elemento como o g++ o escreve nas mensagens: o apelido que a
 * biblioteca declara, com o tipo de verdade no {aka}.
 */
export function elementoDe(t: Extract<TipoCpp, { k: 'std' }>): TipoCpp {
  const el = t.nome === 'string' ? CHAR : t.nome === 'map' ? t.args[1] : t.args[0];
  const ap = t.nome === 'map'
    ? `${nomeSemApelido(semConstTopo(t))}::mapped_type`
    : `__gnu_cxx::__alloc_traits<std::allocator<${nomeSemApelido(el)}>, ${nomeSemApelido(el)}>::value_type`;
  const r = { ...semApelido(el), apelido: ap } as TipoCpp;
  return t.constante && t.nome !== 'map' ? { ...r, constante: true } : r;
}

/**
 * O tipo como foi escrito num `new` ou numa construção. O campo `tipo` do nó
 * é sobrescrito pelo tipo resolvido depois da primeira análise — e um modelo
 * é analisado de novo a cada instância —, então o escrito fica guardado à parte.
 */
function tipoEscrito(e: Extract<Expr, { k: 'new' | 'construir' }>): TipoSint {
  const n = e as typeof e & { tipoSint?: TipoSint };
  if (!n.tipoSint) n.tipoSint = e.tipo;
  return n.tipoSint;
}

/** O tipo no rótulo pendurado embaixo do código: sem aspas, e com o {aka} quando há apelido. */
export function rotuloDoTipo(t: TipoCpp): string {
  const a = nomeDoTipo(t), b = nomeSemApelido(t);
  return a === b ? a : `${a} {aka ${b}}`;
}

export type Plano =
  | { k: 'nada' }
  | { k: 'expr'; e: Expr }
  | { k: 'ctor'; f: FuncInfo; args: Expr[] }
  | { k: 'agregado'; itens: Expr[]; campos: number[] }
  | { k: 'lista'; itens: Expr[] }
  | { k: 'std'; args: Expr[]; forma: 'parenteses' | 'chaves' | 'nada' };

const ARIT = new Set(['+', '-', '*', '/', '%']);
const FUNCOES_DO_C = new Set(['printf', 'puts', 'putchar', 'scanf', 'getchar', 'fgets', 'fprintf', 'sprintf', 'snprintf', 'fopen', 'fclose', 'malloc', 'calloc', 'realloc', 'free']);
const COMP = new Set(['<', '>', '<=', '>=', '==', '!=']);

export class Analisador extends AnalisadorBase {
  /** As capturas de cada lambda em análise, e o escopo de fora dele. */
  lambdaAtual: { f: FuncInfo; fora: { esc: AnalisadorBase['esc']; f: FuncInfo | null }; capturas: Map<string, { nome: string; ref: boolean; de: Resolucao; tipo: TipoCpp }>; explicitas: Captura[] } | null = null;
  retornos: E[] = [];

  // ---------- funções ----------

  blocoDeFuncao(b: Extract<Stmt, { k: 'bloco' }>, f: FuncInfo): void {
    const antes = this.retornos;
    this.retornos = [];
    for (const s of b.corpo) this.comandoSeguro(s);
    this.decidirNrvo(f);
    this.retornos = antes;
    this.fechar();
  }

  /** O g++ põe o local devolvido direto no lugar do resultado quando todo `return` devolve o mesmo. */
  decidirNrvo(f: FuncInfo): void {
    if (!this.retornos.length || (f.ret.k !== 'classe' && f.ret.k !== 'std')) return;
    let slot: number | undefined;
    for (const r of this.retornos) {
      const e = (r as unknown as { e?: E }).e;
      if (!e || e.k !== 'nome' || e.r?.k !== 'local') return;
      const s = e.r.slot;
      if (slot !== undefined && slot !== s) return;
      slot = s;
    }
    if (slot !== undefined && slot >= f.params.length) f.nrvo = slot;
  }

  listaDeInicializacao(f: FuncInfo): void {
    const c = f.classe!;
    const inits = f.def!.inits ?? [];
    const plano: FuncInfo['inits'] = [];
    let ultimoIndice = -1;
    let ultimoNome = '';
    for (const ini of inits) {
      const campo = c.campos.find(x => x.nome === ini.nome && !x.estatico);
      if (!campo) {
        this.diag(ini.p, 'error', `class ‘${c.def.nomeCompleto}’ does not have any field named ‘${ini.nome}’`);
        continue;
      }
      if (campo.indice < ultimoIndice) {
        const anterior = c.campos.find(x => x.nome === ultimoNome)!;
        this.aviso(anterior.p, `‘${c.def.nomeCompleto}::${anterior.nome}’ will be initialized after [-Wreorder]`);
        this.aviso(campo.p, `  ‘${nomeDoTipo(campo.tipo)} ${c.def.nomeCompleto}::${campo.nome}’ [-Wreorder]`, { tipo: 'warning' });
        this.aviso(f.def!.p, `  when initialized here [-Wreorder]`);
      }
      ultimoIndice = Math.max(ultimoIndice, campo.indice);
      ultimoNome = campo.nome;
      try {
        this.iniciarCampo(campo, ini.args, ini.chaves, ini.p);
        plano.push({ campo: campo.indice, args: ini.args, chaves: ini.chaves });
      } catch (e) {
        if (!(e instanceof ErroSemantico)) throw e;
      }
    }
    f.inits = plano;
  }

  iniciarCampo(campo: CampoInfo, args: Expr[], chaves: boolean, p: Pedaco): void {
    const v: VarDecl = { nome: campo.nome, tipo: undefined as unknown as TipoSint, forma: chaves ? 'chaves' : 'parenteses', args, p };
    (v as unknown as { slot: number }).slot = -1;
    this.planejarInicio(v, campo.tipo, p);
    (args as unknown as { plano: Plano }).plano = (v as unknown as { plano: Plano }).plano;
  }

  // ---------- comandos ----------

  comandoSeguro(s: Stmt): void {
    try { this.comando(s); } catch (e) { if (!(e instanceof ErroSemantico)) throw e; }
  }

  comando(s: Stmt): void {
    switch (s.k) {
      case 'bloco':
        this.abrir();
        for (const x of s.corpo) this.comandoSeguro(x);
        this.fechar();
        return;
      case 'decl':
        for (const v of s.vars) {
          try { this.declaracao(v); } catch (e) { if (!(e instanceof ErroSemantico)) throw e; }
        }
        return;
      case 'expr':
        this.expr(s.e as E);
        return;
      case 'if':
        this.condicao(s.c as E);
        this.subcomando(s.entao);
        if (s.senao) this.subcomando(s.senao);
        return;
      case 'while':
        this.condicao(s.c as E);
        this.subcomando(s.corpo);
        return;
      case 'do':
        this.subcomando(s.corpo);
        this.condicao(s.c as E);
        return;
      case 'for':
        this.abrir();
        if (s.ini) this.comandoSeguro(s.ini);
        if (s.c) { try { this.condicao(s.c as E); } catch (e) { if (!(e instanceof ErroSemantico)) throw e; } }
        if (s.passo) { try { this.expr(s.passo as E); } catch (e) { if (!(e instanceof ErroSemantico)) throw e; } }
        this.subcomando(s.corpo);
        this.fechar();
        return;
      case 'rangefor':
        this.paraDeIntervalo(s);
        return;
      case 'switch': {
        const c = this.expr(s.c as E);
        if (!ehInteiro(c.tipo)) this.erro(s.c.ini, `switch quantity not an integer`);
        this.subcomando(s.corpo);
        return;
      }
      case 'case':
        this.expr(s.v as E);
        this.comandoSeguro(s.s);
        return;
      case 'default':
        this.comandoSeguro(s.s);
        return;
      case 'break': case 'continue': case 'vazio':
        return;
      case 'return':
        this.retorno(s);
        return;
      case 'try': {
        this.comando(s.corpo);
        for (const c of s.capturas) {
          this.abrir();
          if (c.v && c.v.nome) {
            const t = this.resolverTipo(c.v.tipo);
            const l = this.declararLocal(c.v.nome, t, c.v.p, c.v);
            l.usado = true;
          } else if (c.v) {
            (c.v as unknown as { tipoCatch: TipoCpp }).tipoCatch = this.resolverTipo(c.v.tipo);
          }
          if (c.v?.nome) (c.v as unknown as { tipoCatch: TipoCpp }).tipoCatch = this.resolverTipo(c.v.tipo);
          for (const x of c.corpo.corpo) this.comandoSeguro(x);
          this.fechar();
        }
        return;
      }
    }
  }

  subcomando(s: Stmt): void {
    if (s.k === 'bloco') { this.comando(s); return; }
    this.abrir();
    this.comandoSeguro(s);
    this.fechar();
  }

  condicao(e: E): void {
    if (e.k === 'atrib' && e.op === '=' && !e.parenteses) {
      this.aviso(e.opP, 'suggest parentheses around assignment used as truth value [-Wparentheses]', { faixas: [this.faixa(e)] });
    }
    const i = this.expr(e);
    this.paraBool(e, i);
  }

  /** O que pode virar `bool` numa condição: número, ponteiro, e os da biblioteca que se convertem de propósito. */
  paraBool(e: E, i: Info): void {
    const t = i.tipo;
    if (ehAritmetico(t) || ehPonteiro(t) || t.k === 'array') return;
    if (t.k === 'std' && (t.nome === 'unique_ptr' || t.nome === 'shared_ptr' || t.nome === 'istream')) return;
    if (t.k === 'classe' && (t.def.info as ClasseInfo).metodos.has('operator bool')) return;
    this.erro(e.ini, `could not convert ‘${textoDe(e)}’ from ‘${nomeDoTipo(t)}’ to ‘bool’`, { faixas: [this.faixa(e)] });
  }

  retorno(s: Extract<Stmt, { k: 'return' }>): void {
    const f = this.f!;
    const ret = this.lambdaAtual?.f === f && f.ret.k === 'auto' ? null : f.ret;
    if (!s.e) {
      if (ret && ret.k !== 'void' && !f.especial) this.diag(s.p, 'error', `return-statement with no value, in function returning ‘${nomeDoTipo(ret)}’ [-fpermissive]`);
      return;
    }
    this.retornos.push(s as unknown as E);
    if (ret === null) {
      const i = this.expr(s.e as E);
      f.ret = semConstTopo(i.tipo);
      return;
    }
    if (ret.k === 'void' || f.especial) {
      this.expr(s.e as E);
      this.diag(s.e.ini, 'error', `return-statement with a value, in function returning ‘void’ [-fpermissive]`, { faixas: [this.faixa(s.e)] });
      return;
    }
    if (s.e.k === 'lista') {
      this.listaPara(s.e as E, ret, s.e.ini);
      return;
    }
    const i = this.expr(s.e as E);
    this.converterPara(s.e as E, i, ret, 'return');
  }

  paraDeIntervalo(s: Extract<Stmt, { k: 'rangefor' }>): void {
    this.abrir();
    try {
      const c = this.expr(s.colecao as E);
      const elem = this.elementoDe(c.tipo, s.colecao);
      const decl = s.v;
      let t = this.resolverTipo(decl.tipo);
      if (decl.ligacoes) {
        const base = t;
        const comRef = base.k === 'ref';
        (decl as unknown as { tipoFinal: TipoCpp }).tipoFinal = elem;
        if (!(elem.k === 'std' && elem.nome === 'pair') || decl.ligacoes.length !== 2) throw new ForaDoSimulador('O simulador desfaz em `auto [a, b]` só os pares, como os de um std::map.');
        const [ta, tb] = elem.args;
        const la = this.declararLocal(decl.ligacoes[0].nome, comRef ? ref(ta) : ta, decl.ligacoes[0].p);
        const lb = this.declararLocal(decl.ligacoes[1].nome, comRef ? ref(tb) : tb, decl.ligacoes[1].p);
        (decl as unknown as { slots: number[] }).slots = [la.slot, lb.slot];
        la.trivial = lb.trivial = false;
      } else {
        if (t.k === 'auto' || (t.k === 'ref' && t.alvo.k === 'auto')) {
          const constante = t.k === 'ref' ? !!t.alvo.constante : !!t.constante;
          const base = semConstTopo(elem);
          const deduzido = constante ? { ...base, constante: true } : base;
          t = t.k === 'ref' ? ref(deduzido, !!t.rv) : deduzido;
        }
        (decl as unknown as { tipoFinal: TipoCpp }).tipoFinal = t;
        const l = this.declararLocal(decl.nome, t, decl.p, decl);
        if (t.k !== 'ref' && !trivDtor(t)) l.trivial = false;
        if (t.k !== 'ref') this.checarCopia(elem, t, decl.p);
      }
      this.subcomando(s.corpo);
    } finally {
      this.fechar();
    }
  }

  /** O tipo de cada elemento de um `for (x : colecao)`. */
  elementoDe(t: TipoCpp, e: Expr): TipoCpp {
    if (t.k === 'std') {
      if (t.nome === 'vector' || t.nome === 'set' || t.nome === 'initializer_list') return t.nome === 'set' ? { ...t.args[0], constante: true } : t.args[0];
      if (t.nome === 'map') return { k: 'std', nome: 'pair', args: [{ ...t.args[0], constante: true }, t.args[1]] };
      if (t.nome === 'string') return CHAR;
    }
    if (t.k === 'array') return t.elem;
    this.erro(e.ini, `‘begin’ was not declared in this scope`);
  }

  checarCopia(de: TipoCpp, para: TipoCpp, p: Pedaco): void {
    if (para.k === 'std' && para.nome === 'unique_ptr' && de.k === 'std' && de.nome === 'unique_ptr') this.copiaDeletada(para, p);
    if (para.k === 'classe') {
      const c = para.def.info as ClasseInfo;
      if (c.copia?.igual === 'delete') this.erro(p, `use of deleted function ‘${this.assinatura(c.copia)}’`);
    }
  }

  copiaDeletada(t: TipoCpp, p: Pedaco): never {
    const a = (t as { args: TipoCpp[] }).args[0];
    this.diag(p, 'error', `use of deleted function ‘std::unique_ptr<_Tp, _Dp>::unique_ptr(const std::unique_ptr<_Tp, _Dp>&) [with _Tp = ${nomeDoTipo(a)}; _Dp = std::default_delete<${nomeDoTipo(a)}${nomeDoTipo(a).endsWith('>') ? ' ' : ''}>]’`);
    this.diags.push({
      arq: '/usr/include/c++/13/bits/unique_ptr.h', lin: 522, col: 7, larg: 10, tipo: 'note', msg: 'declared here', contexto: this.contexto(),
      antes: `In file included from /usr/include/c++/13/memory:78,\n                 from ${this.deOnde('memory')}:\n`, linhaDoCabecalho: '      unique_ptr(const unique_ptr&) = delete;',
    } as Diagnostico);
    throw new ErroSemantico();
  }

  // ---------- declarações ----------

  declaracao(v: VarDecl): void {
    let tipo = this.resolverTipo(v.tipo);
    if (v.ligacoes) {
      const i = this.expr(v.init as E);
      const t = i.tipo;
      if (!(t.k === 'std' && t.nome === 'pair') || v.ligacoes.length !== 2) throw new ForaDoSimulador('O simulador desfaz em `auto [a, b]` só os pares.');
      const comRef = tipo.k === 'ref';
      const la = this.declararLocal(v.ligacoes[0].nome, comRef ? ref(t.args[0]) : t.args[0], v.ligacoes[0].p);
      const lb = this.declararLocal(v.ligacoes[1].nome, comRef ? ref(t.args[1]) : t.args[1], v.ligacoes[1].p);
      la.trivial = lb.trivial = false;
      (v as unknown as { slots: number[] }).slots = [la.slot, lb.slot];
      return;
    }
    if (v.dims) tipo = this.comDimensoes(tipo, v);
    if (v.estatica) throw new ForaDoSimulador('Variável local `static` não faz parte do simulador de C++.');
    // a variável já existe dentro do próprio inicializador, mas o auto ainda não
    const deduz = tipo.k === 'auto' || (tipo.k === 'ref' && tipo.alvo.k === 'auto');
    let local: Local | null = null;
    if (!deduz) {
      local = this.declararLocal(v.nome, tipo, v.p, v);
      if (tipo.k !== 'ref' && !trivDtor(tipo)) local.trivial = false;
    }
    const final = this.planejarInicio(v, tipo, v.p);
    if (!local) {
      local = this.declararLocal(v.nome, final, v.p, v);
      if (final.k !== 'ref' && !trivDtor(final)) local.trivial = false;
    }
    if (local && final.k === 'classe') local.inicio = this.inicioDaClasse(v, final);
    const plano = (v as unknown as { plano?: Plano }).plano;
    if (local && plano?.k === 'expr') local.alocadoCom = this.ondeFoiAlocado(plano.e);
    (v as unknown as { tipoFinal: TipoCpp }).tipoFinal = final;
  }

  /** O `new` de onde um valor vem: o `]` do arranjo, ou o tipo do objeto, que é onde o g++ aponta a nota. */
  ondeFoiAlocado(e: Expr): { arr: boolean; p: Pedaco } | undefined {
    if (e.k !== 'new') return undefined;
    if (e.n) return { arr: true, p: e.fim };
    const t = tipoEscrito(e as Extract<Expr, { k: 'new' }>);
    return { arr: false, p: { ...t.p, larg: t.fim.col + t.fim.larg - t.p.col } };
  }

  /** Como o g++ conta o começo de uma variável de classe para o aviso de sem uso. */
  inicioDaClasse(v: VarDecl, t: Extract<TipoCpp, { k: 'classe' }>): 'set' | 'nenhum' | undefined {
    const plano = (v as unknown as { plano?: Plano }).plano;
    const c = t.def.info as ClasseInfo;
    if (v.forma === 'nada') return c.ctores.some(f => !f.implicita) ? 'nenhum' : undefined;
    if (v.forma === 'parenteses') return 'nenhum';
    if (!plano || plano.k === 'agregado' || plano.k === 'lista' || plano.k === 'nada') return undefined;
    if (plano.k === 'ctor') return plano.f.implicita ? 'set' : (v.forma === 'igual' ? 'set' : 'nenhum');
    return 'set';
  }

  comDimensoes(t: TipoCpp, v: VarDecl): TipoCpp {
    for (let i = v.dims!.length - 1; i >= 0; i--) {
      const d = v.dims![i];
      let n: number | null = null;
      if (d) {
        const val = this.constante(d as E);
        if (val === null) throw new ForaDoSimulador('Arranjo de tamanho variável não faz parte do simulador de C++: use std::vector.');
        n = val;
      } else if (v.init?.k === 'lista') n = v.init.itens.length;
      else if (v.init?.k === 'str') n = v.init.bytes.length + 1;
      t = { k: 'array', elem: t, n };
    }
    return t;
  }

  iniciarVariavel(v: VarDecl, tipo: TipoCpp, p: Pedaco, global: boolean): TipoCpp {
    void global;
    if (v.dims) tipo = this.comDimensoes(tipo, v);
    const t = this.planejarInicio(v, tipo, p);
    (v as unknown as { tipoFinal: TipoCpp }).tipoFinal = t;
    return t;
  }

  /** Decide como a variável começa, e devolve o tipo dela (o `auto` sai daqui deduzido). */
  planejarInicio(v: VarDecl, tipo: TipoCpp, p: Pedaco): TipoCpp {
    const pl = (x: Plano) => { (v as unknown as { plano: Plano }).plano = x; };
    const alvo = tirarRef(tipo);
    if (tipo.k === 'auto' || (tipo.k === 'ref' && tipo.alvo.k === 'auto')) {
      if (v.forma === 'nada') this.erro(p, `declaration of ‘auto ${v.nome}’ has no initializer`);
      const init = v.forma === 'igual' ? v.init! : v.args?.[0];
      if (!init || (v.args && v.args.length !== 1)) throw new ForaDoSimulador('O simulador deduz o `auto` de um inicializador só.');
      const i = this.expr(init as E);
      let t: TipoCpp;
      if (tipo.k === 'ref') {
        const constante = !!tipo.alvo.constante;
        const sem = semApelido(i.tipo);
        t = ref(constante ? { ...sem, constante: true } : sem, !!tipo.rv);
        if (!tipo.rv && i.cat !== 'l' && !constante) this.erro(init.ini, `cannot bind non-const lvalue reference of type ‘${nomeDoTipo(t)}’ to an rvalue of type ‘${nomeDoTipo(i.tipo)}’`);
      } else {
        t = decair(semConstTopo(semApelido(i.tipo)));
        if (tipo.constante) t = { ...t, constante: true };
        if (i.tipo.k === 'array' && i.tipo.elem.k === 'int' && i.tipo.elem.nome === 'char') t = ptr({ ...CHAR, constante: true });
      }
      if (t.k !== 'ref') this.checarCopiaDeExpr(init as E, i, t);
      pl({ k: 'expr', e: init });
      if (t.k !== 'ref' && (init as E).cat === 'l' && !ehEscalarOuSimples(t)) (init as E).conv = t;
      return t;
    }
    if (tipo.k === 'ref') {
      if (v.forma !== 'igual' && v.forma !== 'parenteses' && v.forma !== 'chaves') this.erro(p, `‘${v.nome}’ declared as reference but not initialized`);
      const init = v.forma === 'igual' ? v.init! : v.args![0];
      const i = this.expr(init as E);
      this.ligarReferencia(init as E, i, tipo, init.ini);
      pl({ k: 'expr', e: init });
      return tipo;
    }
    // classe e biblioteca
    if (alvo.k === 'classe') return this.iniciarClasse(v, tipo, p, pl);
    if (alvo.k === 'std') return this.iniciarStd(v, tipo, p, pl);
    if (alvo.k === 'array') {
      if (v.forma === 'igual' && v.init?.k === 'lista') {
        for (const it of v.init.itens) { const i = this.expr(it as E); this.converterPara(it as E, i, alvo.elem, 'init'); }
        pl({ k: 'lista', itens: v.init.itens });
      } else if (v.forma === 'chaves') {
        for (const it of v.args!) { const i = this.expr(it as E); this.converterPara(it as E, i, alvo.elem, 'init'); }
        pl({ k: 'lista', itens: v.args! });
      } else if (v.forma === 'igual' && v.init?.k === 'str') {
        pl({ k: 'expr', e: v.init });
        this.expr(v.init as E);
      } else pl({ k: 'nada' });
      return tipo;
    }
    // escalar
    if (v.forma === 'nada') { pl({ k: 'nada' }); return tipo; }
    if (v.forma === 'chaves' && v.args!.length === 0) { pl({ k: 'lista', itens: [] }); return tipo; }
    const init = v.forma === 'igual' ? v.init! : v.args![0];
    if (v.forma !== 'igual' && v.args!.length > 1) this.erro(v.args![1].ini, `expression list treated as compound expression in initializer [-fpermissive]`);
    if (init.k === 'lista') {
      if (init.itens.length !== 1) this.erro(init.ini, `scalar object ‘${v.nome}’ requires one element in initializer`);
      const i = this.expr(init.itens[0] as E);
      this.converterPara(init.itens[0] as E, i, tipo, 'init');
      pl({ k: 'expr', e: init.itens[0] });
      return tipo;
    }
    const i = this.expr(init as E);
    if (v.forma === 'chaves') this.estreitamento(init as E, i, tipo);
    this.converterPara(init as E, i, tipo, 'init');
    pl({ k: 'expr', e: init });
    return tipo;
  }

  checarCopiaDeExpr(e: E, i: Info, t: TipoCpp): void {
    if (i.cat === 'l' && t.k === 'std' && t.nome === 'unique_ptr') this.copiaDeletada(t, e.ini);
    if (i.cat === 'l' && t.k === 'classe') this.checarCopia(i.tipo, t, e.ini);
  }

  /** As chaves não deixam perder casas: `int v{d}` com `d` double é estreitamento. */
  estreitamento(e: E, i: Info, para: TipoCpp): void {
    if (ehReal(i.tipo) && ehInteiro(para)) {
      const c = this.constante(e);
      const msg = `narrowing conversion of ‘${textoDe(e)}’ from ‘${nomeDoTipo(i.tipo)}’ to ‘${nomeDoTipo(para)}’ [-Wnarrowing]`;
      if (c !== null) this.erro(e.ini, msg, { faixas: [this.faixa(e)] });
      this.aviso(e.ini, msg, { faixas: [this.faixa(e)] });
    }
  }

  iniciarClasse(v: VarDecl, tipo: TipoCpp, p: Pedaco, pl: (x: Plano) => void): TipoCpp {
    const def = (tirarRef(tipo) as { def: DefClasse }).def;
    const c = def.info as ClasseInfo;
    if (!def.completa) this.erro(p, `aggregate ‘${nomeDoTipo(tipo)} ${v.nome}’ has incomplete type and cannot be defined`);
    if (v.forma === 'igual' && v.init && v.init.k !== 'lista') {
      const i = this.expr(v.init as E);
      if (i.tipo.k === 'classe' && i.tipo.def === def) {
        if (i.cat === 'pr') { pl({ k: 'expr', e: v.init }); return tipo; }
        const f = this.escolherCtor(c, [v.init as E], v.init.ini, p, false, true);
        pl({ k: 'ctor', f, args: [v.init] });
        return tipo;
      }
      // conversão: um construtor de um argumento, sem explicit
      const f = this.escolherCtor(c, [v.init as E], v.init.ini, p, false, true, true);
      pl({ k: 'ctor', f, args: [v.init] });
      return tipo;
    }
    const args = v.forma === 'nada' ? [] : v.forma === 'igual' ? (v.init as Extract<Expr, { k: 'lista' }>).itens : v.args!;
    const chaves = v.forma === 'chaves' || (v.forma === 'igual' && v.init?.k === 'lista');
    if (chaves && this.ehAgregado(c)) {
      // `Ponto c{s}` com `s` da mesma classe é cópia, e não agregado de um campo
      if (args.length === 1 && args[0].k !== 'lista') {
        const i = this.expr(args[0] as E);
        if (i.tipo.k === 'classe' && i.tipo.def === def) {
          const f = this.escolherCtor(c, args as E[], p, p, true, true);
          pl({ k: 'ctor', f, args });
          return tipo;
        }
        pl(this.planoDeAgregado(c, args, p, i));
        return tipo;
      }
      pl(this.planoDeAgregado(c, args, p));
      return tipo;
    }
    for (const a of args) this.expr(a as E);
    // o g++ aponta o `)` do fim quando há parênteses, e o nome quando não há
    const fecha = v.forma === 'parenteses' ? (args.length ? argsFim(args) : p) : p;
    const f = this.escolherCtor(c, args as E[], fecha, p, false, false);
    pl({ k: 'ctor', f, args });
    return tipo;
  }

  ehAgregado(c: ClasseInfo): boolean {
    return c.ctores.every(f => f.implicita) && c.campos.every(x => x.estatico || x.acesso === 'public');
  }

  planoDeAgregado(c: ClasseInfo, args: Expr[], p: Pedaco, jaLido?: Info): Plano {
    const campos = c.campos.filter(x => !x.estatico);
    if (args.length > campos.length) this.erro(args[campos.length].ini, `too many initializers for ‘${c.def.nomeCompleto}’`);
    args.forEach((a, k) => {
      if (a.k === 'lista') { this.listaPara(a as E, campos[k].tipo, a.ini); return; }
      const i = k === 0 && jaLido ? jaLido : this.expr(a as E);
      this.converterPara(a as E, i, campos[k].tipo, 'init');
    });
    void p;
    return { k: 'agregado', itens: args, campos: campos.map(x => x.indice) };
  }

  /** `{...}` posto onde se espera um tipo: o vetor, a classe com construtor, o agregado. */
  listaPara(e: E, t: TipoCpp, p: Pedaco): void {
    const l = e as Extract<Expr, { k: 'lista' }> & E;
    l.tipo = semConstTopo(tirarRef(t));
    l.cat = 'pr';
    const alvo = tirarRef(t);
    if (alvo.k === 'std' && (alvo.nome === 'vector' || alvo.nome === 'set' || alvo.nome === 'initializer_list')) {
      for (const it of l.itens) { if (it.k === 'lista') this.listaPara(it as E, alvo.args[0], it.ini); else { const i = this.expr(it as E); this.converterPara(it as E, i, alvo.args[0], 'init'); } }
      l.r = { k: 'construirStd' };
      return;
    }
    if (alvo.k === 'std' && alvo.nome === 'map') {
      for (const it of l.itens) this.listaPara(it as E, { k: 'std', nome: 'pair', args: alvo.args }, it.ini);
      l.r = { k: 'construirStd' };
      return;
    }
    if (alvo.k === 'std' && alvo.nome === 'pair') {
      if (l.itens.length !== 2) this.erro(p, `could not convert ‘{...}’ to ‘${nomeDoTipo(alvo)}’`);
      l.itens.forEach((it, k) => { const i = this.expr(it as E); this.converterPara(it as E, i, alvo.args[k], 'init'); });
      l.r = { k: 'construirStd' };
      return;
    }
    if (alvo.k === 'std' && alvo.nome === 'string') {
      if (l.itens.length === 0) { l.r = { k: 'construirStd' }; return; }
      if (l.itens.length === 1) { const i = this.expr(l.itens[0] as E); this.converterPara(l.itens[0] as E, i, STRING, 'init'); l.r = { k: 'construirStd' }; return; }
    }
    if (alvo.k === 'classe') {
      const c = alvo.def.info as ClasseInfo;
      if (this.ehAgregado(c)) {
        const pl = this.planoDeAgregado(c, l.itens, p) as Extract<Plano, { k: 'agregado' }>;
        l.r = { k: 'agregado', campos: pl.campos };
        return;
      }
      for (const a of l.itens) this.expr(a as E);
      const f = this.escolherCtor(c, l.itens as E[], p, p, false, false);
      l.r = { k: 'ctor', f };
      return;
    }
    if (ehAritmetico(alvo) || ehPonteiro(alvo)) {
      if (l.itens.length === 0) { l.r = { k: 'escalar' }; return; }
      const i = this.expr(l.itens[0] as E);
      this.converterPara(l.itens[0] as E, i, alvo, 'init');
      l.r = { k: 'escalar' };
      return;
    }
    throw new ForaDoSimulador(`O simulador não sabe montar ${nomeDoTipo(alvo)} a partir de uma lista entre chaves.`);
  }

  iniciarStd(v: VarDecl, tipo: TipoCpp, p: Pedaco, pl: (x: Plano) => void): TipoCpp {
    const t = tirarRef(tipo) as Extract<TipoCpp, { k: 'std' }>;
    if (v.forma === 'nada') { pl({ k: 'std', args: [], forma: 'nada' }); return tipo; }
    if (v.forma === 'igual' && v.init!.k === 'lista') {
      this.listaPara(v.init as E, t, v.init!.ini);
      pl({ k: 'expr', e: v.init! });
      return tipo;
    }
    if (v.forma === 'igual') {
      const i = this.expr(v.init as E);
      this.checarCopiaDeExpr(v.init as E, i, t);
      this.converterPara(v.init as E, i, t, 'init');
      pl({ k: 'expr', e: v.init! });
      return tipo;
    }
    if (v.forma === 'chaves') {
      const l: E = { k: 'lista', itens: v.args!, ini: v.args![0]?.ini ?? p, fim: v.args![v.args!.length - 1]?.fim ?? p };
      this.listaPara(l, t, p);
      pl({ k: 'expr', e: l });
      return tipo;
    }
    const args = v.args!;
    this.argsDeConstrucaoStd(t, args as E[], p);
    pl({ k: 'std', args, forma: 'parenteses' });
    return tipo;
  }

  /** `std::string s(3, 'x')`, `std::vector<int> v(5, 0)`, `std::unique_ptr<int> p(new int(3))`. */
  argsDeConstrucaoStd(t: Extract<TipoCpp, { k: 'std' }>, args: E[], p: Pedaco): void {
    const is = args.map(a => this.expr(a));
    const n = args.length;
    if (n === 1) {
      const i = is[0];
      if (mesmoTipo(semConstTopo(i.tipo), t)) {
        this.checarCopiaDeExpr(args[0], i, t);
        return;
      }
      if (t.nome === 'vector' && ehInteiro(i.tipo)) { this.converterPara(args[0], i, SIZE_T, 'init'); return; }
      if ((t.nome === 'unique_ptr' || t.nome === 'shared_ptr') && (i.tipo.k === 'ptr' || i.tipo.k === 'nullptr')) return;
      if (t.nome === 'string') { this.converterPara(args[0], i, STRING, 'init'); return; }
      // `std::ifstream f(nome)`: o nome vai como texto, string ou `const char*`
      if (t.nome === 'istream' && t.sub === 'ifstream') { if (!ehTextoC(i.tipo)) this.converterPara(args[0], i, STRING, 'init'); return; }
      // `std::runtime_error("mensagem")`: a mensagem é uma string
      // e o texto entre aspas vai pelo construtor de `const char*`, sem string temporária
      if (t.nome === 'excecao' && t.sub !== 'exception') { if (!ehTextoC(i.tipo)) this.converterPara(args[0], i, STRING, 'init'); return; }
    }
    if (n === 2) {
      if (t.nome === 'string' && ehInteiro(is[0].tipo)) { this.converterPara(args[0], is[0], SIZE_T, 'init'); this.converterPara(args[1], is[1], CHAR, 'init'); return; }
      if (t.nome === 'vector' && ehInteiro(is[0].tipo)) { this.converterPara(args[0], is[0], SIZE_T, 'init'); this.converterPara(args[1], is[1], t.args[0], 'init'); return; }
      if (t.nome === 'pair') { this.converterPara(args[0], is[0], t.args[0], 'init'); this.converterPara(args[1], is[1], t.args[1], 'init'); return; }
      if ((t.nome === 'vector' || t.nome === 'set') && is[0].tipo.k === 'std' && is[0].tipo.nome === 'iterador') return;
    }
    if (n === 0) return;
    throw new ForaDoSimulador(`O simulador não conhece essa forma de construir ${nomeDoTipo(t)} (perto da linha ${p.lin}).`);
  }

  /** O construtor que o g++ escolheria, ou o erro dele com a lista de candidatos. */
  escolherCtor(c: ClasseInfo, args: E[], lugar: Pedaco, p: Pedaco, chaves: boolean, copia: boolean, soImplicitos = false): FuncInfo {
    void chaves; void copia;
    const cands = soImplicitos ? c.ctores.filter(f => !f.explicita) : c.ctores;
    const f = this.resolverSobrecarga(cands, args, null, lugar, `${c.def.nomeCompleto}::${c.def.nome}`, p);
    if (f.igual === 'delete') this.erro(lugar, `use of deleted function ‘${this.assinatura(f)}’`);
    this.checarAcesso(f, lugar);
    this.usar(f, lugar);
    return f;
  }

  // ---------- referências e conversões ----------

  ligarReferencia(e: E, i: Info, para: Extract<TipoCpp, { k: 'ref' }>, p: Pedaco): void {
    const alvo = para.alvo;
    if (!para.rv && !alvo.constante) {
      if (i.cat !== 'l') this.erro(p, `cannot bind non-const lvalue reference of type ‘${nomeDoTipo(para)}’ to an rvalue of type ‘${nomeDoTipo(semConstTopo(i.tipo))}’`, { faixas: [this.faixa(e)] });
      if (!mesmoTipo(semConstTopo(i.tipo), semConstTopo(alvo))) {
        this.erro(p, `cannot bind non-const lvalue reference of type ‘${nomeDoTipo(para)}’ to a value of type ‘${nomeDoTipo(i.tipo)}’`, { faixas: [this.faixa(e)] });
      }
      if (i.tipo.constante) this.erro(p, `binding reference of type ‘${nomeDoTipo(para)}’ to ‘${nomeDoTipo(i.tipo)}’ discards qualifiers`, { faixas: [this.faixa(e)] });
      return;
    }
    if (para.rv && i.cat === 'l' && mesmoTipo(semConstTopo(i.tipo), semConstTopo(alvo))) {
      this.erro(p, `cannot bind rvalue reference of type ‘${nomeDoTipo(para)}’ to lvalue of type ‘${nomeDoTipo(i.tipo)}’`, { faixas: [this.faixa(e)] });
    }
    if (!mesmoTipo(semConstTopo(i.tipo), semConstTopo(alvo))) this.converterPara(e, i, semConstTopo(alvo), 'init');
  }

  /**
   * Quanto custa passar `de` para um lugar do tipo `para`: 0 é exato, 1 é
   * promoção, 2 é conversão, 3 passa por um construtor do programa ou da
   * biblioteca. `null` é impossível. É a régua da escolha de sobrecarga.
   */
  custo(de: Info, e: E | null, para: TipoCpp, semUsuario = false): number | null {
    if (para.k === 'ref') {
      const alvo = para.alvo;
      const igual = mesmoTipo(semConstTopo(de.tipo), semConstTopo(alvo)) || (de.tipo.k === 'array' && alvo.k === 'array' && mesmoTipo(de.tipo.elem, alvo.elem));
      if (!para.rv && !alvo.constante) return de.cat === 'l' && igual && (!de.tipo.constante) ? 0 : null;
      if (para.rv && de.cat === 'l') return null;
      if (igual) return 0;
      const c = this.custo({ tipo: de.tipo, cat: de.cat }, e, semConstTopo(alvo), semUsuario);
      return c;
    }
    const d = de.tipo, p = para;
    if (p.k === 'auto' || p.k === 'tparam') return 0;
    if (mesmoTipo(semConstTopo(d), semConstTopo(p))) return 0;
    if (ehAritmetico(d) && ehAritmetico(p)) {
      const pr = promover(d);
      if (mesmoTipo(pr, p) && !mesmoTipo(d, pr)) return 1;
      if (d.k === 'float' && p.k === 'double') return 1;
      return 2;
    }
    if (p.k === 'ptr') {
      if (d.k === 'nullptr') return 2;
      if (e && (e.k === 'null' || (e.k === 'int' && e.v === 0))) return 2;
      if (d.k === 'array' && (mesmoTipo(semConstTopo(d.elem), semConstTopo(p.alvo))) && (!d.elem.constante || p.alvo.constante)) return 0;
      if (d.k === 'ptr') {
        if (mesmoTipo(semConstTopo(d.alvo), semConstTopo(p.alvo)) && (!d.alvo.constante || p.alvo.constante)) return 0;
        if (p.alvo.k === 'void' && (!d.alvo.constante || p.alvo.constante)) return 2;
      }
      return null;
    }
    if (p.k === 'bool' && (d.k === 'ptr' || d.k === 'nullptr')) return 2;
    if (semUsuario && (p.k === 'std' || p.k === 'classe')) return null;
    if (p.k === 'std') {
      if (p.nome === 'string') {
        if (ehTextoC(d)) return 3;
        return null;
      }
      if ((p.nome === 'unique_ptr' || p.nome === 'shared_ptr') && d.k === 'nullptr') return 3;
      if (p.nome === 'shared_ptr' && d.k === 'std' && d.nome === 'unique_ptr' && de.cat !== 'l' && mesmoTipo(d.args[0], p.args[0])) return 3;
      if (d.k === 'std' && d.nome === p.nome && d.nome === 'duration') return 2;
      return null;
    }
    if (p.k === 'classe') {
      const c = p.def.info as ClasseInfo;
      const um = c.ctores.filter(f => !f.explicita && !f.implicita && f.params.length >= 1 && f.params.slice(1).every(x => x.padrao) && f.igual !== 'delete');
      for (const f of um) {
        const k = this.custoSemUsuario(de, e, f.params[0].tipo);
        if (k !== null) return 3;
      }
      return null;
    }
    return null;
  }

  /** O custo sem passar por outro construtor: o C++ só faz uma conversão do programa por vez. */
  custoSemUsuario(de: Info, e: E | null, para: TipoCpp): number | null {
    // o C++ não encadeia duas conversões do programa: `const char*` vira
    // `std::string`, mas não vira, de uma vez, uma classe que recebe string
    return this.custo(de, e, para, true);
  }

  /** Converte para o tipo do lugar, ou escreve o erro do g++. */
  converterPara(e: E, i: Info, para: TipoCpp, onde: 'init' | 'return' | 'arg' | 'atrib', info?: { f: FuncInfo; n: number }): void {
    const alvo = tirarRef(para);
    if (para.k === 'ref') { this.ligarReferencia(e, i, para, e.ini); return; }
    if (alvo.k === 'auto' || alvo.k === 'tparam') return;
    const k = this.custo(i, e, alvo);
    if (k === null) {
      this.erroDeConversao(e, i, alvo, onde, info);
      return;
    }
    if (k > 0 || (!mesmoTipo(i.tipo, alvo) && ehEscalarOuSimples(alvo))) e.conv = semConstTopo(alvo);
    if (k === 3 && alvo.k === 'classe') {
      const c = alvo.def.info as ClasseInfo;
      const f = this.resolverSobrecarga(c.ctores.filter(x => !x.explicita && !x.implicita), [e], null, e.ini, `${c.def.nomeCompleto}::${c.def.nome}`, e.ini, true);
      (e as unknown as { convCtor: FuncInfo }).convCtor = f;
    }
    if (alvo.k === 'std' && alvo.nome === 'unique_ptr' && i.cat === 'l' && i.tipo.k === 'std' && i.tipo.nome === 'unique_ptr') this.copiaDeletada(alvo, e.ini);
  }

  erroDeConversao(e: E, i: Info, para: TipoCpp, onde: string, info?: { f: FuncInfo; n: number }): never {
    const de = decair(semConstTopo(i.tipo));
    const ptrInt = (de.k === 'ptr' && ehInteiro(para)) || (ehInteiro(de) && para.k === 'ptr');
    if (ptrInt) {
      this.diag(this.ponto(e), 'error', `invalid conversion from ${nomeComAka(de)} to ${nomeComAka(para)} [-fpermissive]`, { faixas: [this.faixa(e)], rotulos: [{ col: this.ponto(e).col, texto: rotuloDoTipo(de) }] });
    } else if (para.k === 'classe' || para.k === 'std' || de.k === 'classe' || de.k === 'std') {
      const msg = onde === 'init' && (para.k === 'classe' || para.k === 'std') && (de.k === 'classe' || de.k === 'std' || ehAritmetico(de))
        ? `conversion from ${nomeComAka(i.tipo)} to non-scalar type ${nomeComAka(para)} requested`
        : `cannot convert ${nomeComAka(i.tipo)} to ${nomeComAka(para)}${onde === 'return' ? ' in return' : onde === 'init' ? ' in initialization' : onde === 'atrib' ? ' in assignment' : ''}`;
      this.diag(this.ponto(e), 'error', msg, { faixas: [this.faixa(e)], rotulos: onde === 'arg' || onde === 'return' || onde === 'init' && !(para.k === 'classe' || para.k === 'std') ? [{ col: this.ponto(e).col, texto: rotuloDoTipo(i.tipo) }] : undefined });
    } else {
      this.diag(e.ini, 'error', `cannot convert ‘${nomeDoTipo(i.tipo)}’ to ‘${nomeDoTipo(para)}’${onde === 'return' ? ' in return' : onde === 'init' ? ' in initialization' : ''}`, { faixas: [this.faixa(e)] });
    }
    if (info) {
      const prm = info.f.params[info.n];
      const pd = info.f.def?.params[info.n] ?? info.f.decl.params[info.n];
      this.nota(prm.p, `  initializing argument ${info.n + 1} of ‘${this.assinatura(info.f, true)}’`, { faixas: pd ? [{ col: pd.tipo.p.col, larg: prm.p.col - pd.tipo.p.col }] : undefined });
    }
    throw new ErroSemantico();
  }

  // ---------- escolha de sobrecarga ----------

  /**
   * A melhor entre as funções com esse nome, pelos custos de cada argumento.
   * Sem nenhuma viável, o erro e a lista de candidatos, cada um com o motivo,
   * como o g++ escreve.
   */
  resolverSobrecarga(cands: FuncInfo[], args: E[], obj: Info | null, lugar: Pedaco, nomeParaErro: string, faixaDe: Pedaco, silencioso = false, faixa?: { col: number; larg: number }): FuncInfo {
    const infos = args.map(a => ({ tipo: a.tipo ?? this.expr(a).tipo, cat: a.cat ?? 'pr' } as Info));
    type Viavel = { f: FuncInfo; custos: number[]; modelo: boolean; refs?: (number | null)[] };
    const viaveis: Viavel[] = [];
    const motivos = new Map<FuncInfo, () => void>();
    for (const f0 of cands) {
      let f = f0;
      if (f.modelo) {
        const d = this.deduzir(f, infos, args);
        if (typeof d === 'string') { motivos.set(f, this.motivoDeDeducao(f, d, lugar, faixa)); continue; }
        f = this.instanciarFuncao(f, d, lugar);
      }
      const minimo = f.params.filter(p => !p.padrao).length;
      if (args.length < minimo || args.length > f.params.length) {
        const n = f.params.length;
        const txt = minimo === n ? `${n}` : args.length > n ? `${n}` : `at least ${minimo}`;
        motivos.set(f0, () => this.nota(this.lugarDoCandidato(f), `  candidate expects ${txt} argument${n === 1 && minimo === n ? '' : 's'}, ${args.length} provided`));
        continue;
      }
      if (obj && f.classe && obj.tipo.constante && !f.metodoConst && !f.estatica && !f.especial) {
        motivos.set(f0, () => this.nota(this.lugarDoCandidato(f), `  passing ‘${nomeDoTipo(obj.tipo)}*’ as ‘this’ argument discards qualifiers`));
        continue;
      }
      const custos: number[] = [];
      const refs: (number | null)[] = [];
      let ok = true;
      for (let k = 0; k < args.length; k++) {
        const c = this.custo(infos[k], args[k], f.params[k].tipo);
        if (c === null) {
          ok = false;
          const prm = f.params[k];
          const pd = f.def?.params[k] ?? f.decl.params[k];
          motivos.set(f0, () => this.nota(f.implicita ? this.lugarDoCandidato(f) : prm.p, `  no known conversion for argument ${k + 1} from ${nomeComAka(infos[k].tipo)} to ${nomeComAka(prm.tipo)}`,
            f.implicita || !pd ? {} : { faixas: [{ col: pd.tipo.p.col, larg: prm.p.col - pd.tipo.p.col }] }));
          break;
        }
        custos.push(c);
        refs.push(rankDaReferencia(infos[k], f.params[k].tipo));
      }
      if (ok) viaveis.push({ f, custos, modelo: !!f0.modelo, refs });
    }
    if (!viaveis.length) {
      if (silencioso) throw new ErroSemantico();
      const tipos = infos.map(i => nomeDoTipo(textoDoArg(i))).join(', ');
      if (cands.length === 1 && !cands[0].modelo && obj && obj.tipo.constante && cands[0].classe && !cands[0].metodoConst) {
        this.diag(lugar, 'error', `passing ‘${nomeDoTipo(obj.tipo)}’ as ‘this’ argument discards qualifiers [-fpermissive]`, { faixas: faixa ? [faixa] : undefined });
        this.nota(cands[0].decl.p, `  in call to ‘${this.assinatura(cands[0], true)}’`);
        throw new ErroSemantico();
      }
      if (cands.length === 1 && !cands[0].modelo && cands[0].params.length === args.length && !cands[0].especial) {
        // um candidato só, com o número certo de argumentos: o erro é a conversão
        const f = cands[0];
        for (let k = 0; k < args.length; k++) {
          if (this.custo(infos[k], args[k], f.params[k].tipo) === null) this.erroDeConversao(args[k], infos[k], tirarRef(f.params[k].tipo), 'arg', { f, n: k });
        }
      }
      this.diag(lugar, 'error', `no matching function for call to ‘${nomeParaErro}(${tipos})’`, { faixas: faixa ? [faixa] : undefined });
      for (const f of cands) {
        const quem = f.modelo ? `template<${f.modelo.decl.modelo!.map(m => `class ${m.nome}`).join(', ')}> ${this.assinaturaDeModeloDeFuncao(f.modelo.decl)}` : this.assinatura(f, true);
        this.nota(this.lugarDoCandidato(f), `candidate: ‘${quem}’`);
        motivos.get(f)?.();
      }
      throw new ErroSemantico();
    }
    // a melhor: nenhuma pior em argumento nenhum e melhor em algum; no empate, a que não é modelo
    let melhor = viaveis[0];
    let empate = false;
    for (const v of viaveis.slice(1)) {
      const cmp = comparar(v, melhor);
      if (cmp < 0) { melhor = v; empate = false; } else if (cmp === 0) empate = true;
    }
    if (empate) {
      const outros = viaveis.filter(v => comparar(v, melhor) === 0);
      if (outros.length > 1) {
        if (silencioso) throw new ErroSemantico();
        const tipos = infos.map(i => nomeDoTipo(textoDoArg(i))).join(', ');
        this.diag(lugar, 'error', `call of overloaded ‘${nomeParaErro}(${tipos})’ is ambiguous`, { faixas: faixa ? [faixa] : undefined });
        for (const v of outros) this.nota(this.lugarDoCandidato(v.f), `candidate: ‘${this.assinatura(v.f, true)}’`);
        throw new ErroSemantico();
      }
    }
    void faixaDe;
    // as conversões de cada argumento ficam penduradas nele
    const f = melhor.f;
    for (let k = 0; k < args.length; k++) this.converterPara(args[k], infos[k], f.params[k].tipo, 'arg', { f, n: k });
    return f;
  }

  lugarDoCandidato(f: FuncInfo): Pedaco {
    if (f.implicita) return f.classe!.decl.p;
    const d = f.decl;
    if (d.especial === 'ctor' && !d.dono) return { ...d.p, larg: d.p.larg };
    return d.p;
  }

  /** A dedução dos parâmetros de modelo a partir dos argumentos: devolve o mapa ou o motivo da falha. */
  deduzir(f: FuncInfo, args: Info[], es: E[]): Map<string, TipoCpp> | string {
    const d = f.modelo!.decl;
    const nomes = d.modelo!.map(m => m.nome);
    const r = new Map<string, TipoCpp>();
    const antes = this.subst;
    this.subst = new Map(nomes.map(n => [n, { k: 'tparam', nome: n } as TipoCpp]));
    try {
      const ps = d.params.map(p => this.resolverTipo(p.tipo));
      if (args.length > ps.length || args.length < d.params.filter(p => !p.padrao).length) return `count:${ps.length}`;
      for (let k = 0; k < args.length; k++) {
        const motivo = unificar(ps[k], { ...args[k], tipo: semApelido(args[k].tipo) }, r, es[k]);
        if (motivo) return motivo;
      }
      for (const n of nomes) if (!r.has(n)) return `couldn't deduce template parameter ‘${n}’`;
      return r;
    } finally {
      this.subst = antes;
    }
  }

  motivoDeDeducao(f: FuncInfo, motivo: string, lugar: Pedaco, faixa?: { col: number; larg: number }): () => void {
    return () => {
      const p = this.lugarDoCandidato(f);
      if (motivo.startsWith('count:')) {
        const n = Number(motivo.slice(6));
        this.nota(p, `  candidate expects ${n} argument${n === 1 ? '' : 's'}, ${'?'} provided`);
        return;
      }
      this.nota(p, `  template argument deduction/substitution failed:`);
      this.nota(lugar, `  ${motivo}`, { faixas: faixa ? [faixa] : undefined });
    };
  }

  checarAcesso(f: FuncInfo, p: Pedaco): void {
    if (f.acesso === 'public' || !f.classe || f.implicita) return;
    if (this.classeAtual === f.classe || (this.f?.amiga && this.f && f.classe.amigas.includes(this.f))) return;
    this.diag(p, 'error', `‘${this.assinatura(f, true)}’ is ${f.acesso} within this context`);
    this.nota(f.decl.p, `declared ${f.acesso} here`);
    throw new ErroSemantico();
  }

  podeAcessar(c: ClasseInfo): boolean {
    if (this.classeAtual === c) return true;
    const f = this.f;
    if (f && f.amiga && c.amigas.some(a => a.decl === f.decl)) return true;
    if (this.lambdaAtual) {
      const fora = this.lambdaAtual.fora.f;
      if (fora?.classe === c) return true;
    }
    return false;
  }

  // ---------- expressões ----------

  expr(e: E, conv?: TipoCpp): Info {
    void conv;
    const i = this.expr0(e);
    this.marcarBiblioteca(i.tipo);
    e.tipo = i.tipo;
    e.cat = i.cat;
    return i;
  }

  expr0(e: E): Info {
    switch (e.k) {
      case 'int': {
        if (e.sufixo.includes('u')) return { tipo: e.sufixo.includes('l') ? ULONG : { k: 'int', nome: 'unsigned int' }, cat: 'pr' };
        if (e.sufixo.includes('l') || e.v > 2147483647) return { tipo: e.sufixo.includes('ll') ? { k: 'int', nome: 'long long' } : LONG, cat: 'pr' };
        return { tipo: INT, cat: 'pr' };
      }
      case 'real': return { tipo: e.float ? FLOAT : DOUBLE, cat: 'pr' };
      case 'str': return { tipo: { k: 'array', elem: { ...CHAR, constante: true }, n: e.bytes.length + 1 }, cat: 'l' };
      case 'chr': return { tipo: CHAR, cat: 'pr' };
      case 'bool': return { tipo: BOOL, cat: 'pr' };
      case 'nullptr': return { tipo: NULLPTR, cat: 'pr' };
      case 'null': return { tipo: LONG, cat: 'pr' };
      case 'this': {
        const c = this.classeDoThis();
        if (!c) this.erro(e.ini, `invalid use of ‘this’ in non-member function`);
        return { tipo: ptr(this.f!.metodoConst ? { k: 'classe', def: c.def, constante: true } : { k: 'classe', def: c.def }), cat: 'pr' };
      }
      case 'nome': return this.nome(e);
      case 'un': return this.unario(e);
      case 'pos': return this.posfixo(e);
      case 'bin': return this.binario(e);
      case 'atrib': return this.atribuicao(e);
      case 'cond': return this.ternario(e);
      case 'call': return this.chamada(e);
      case 'idx': return this.indice(e);
      case 'membro': return this.membro(e);
      case 'construir': return this.construir(e);
      case 'lista': throw new ForaDoSimulador('Uma lista entre chaves solta, sem um tipo que diga o que ela monta, não faz parte do simulador.');
      case 'new': return this.novo(e);
      case 'delete': return this.apagar(e);
      case 'cast': return this.cast(e);
      case 'sizeof': {
        if (e.deTipo) { const t = this.resolverTipo(e.deTipo); (e as unknown as { tam: number }).tam = tamanho(tirarRef(t)); }
        else { const i = this.expr(e.a as E); (e as unknown as { tam: number }).tam = tamanho(i.tipo); }
        return { tipo: SIZE_T, cat: 'pr' };
      }
      case 'lambda': return this.lambda(e);
      case 'virgula': this.expr(e.a as E); return this.expr(e.b as E);
      case 'throw': {
        this.usaLibstdcxx = true;
        if (e.a) {
          const i = this.expr(e.a as E);
          if (i.cat === 'l' && i.tipo.k === 'std') (e.a as E).conv = semConstTopo(i.tipo);
        }
        return { tipo: VOID, cat: 'pr' };
      }
    }
  }

  classeDoThis(): ClasseInfo | null {
    if (this.lambdaAtual) return this.lambdaAtual.fora.f?.classe ?? null;
    return this.f?.classe && !this.f.estatica ? this.f.classe : null;
  }

  nome(e: Extract<Expr, { k: 'nome' }> & E): Info {
    const partes = e.partes;
    const nomes = partes.map(x => x.nome);
    if (nomes.length === 1) {
      const n = nomes[0];
      const l = this.acharLocal(n);
      if (l) {
        l.usado = true;
        e.r = { k: 'local', slot: l.slot };
        return { tipo: semRef(l.tipo), cat: 'l' };
      }
      if (this.lambdaAtual) {
        const cap = this.capturar(n, e);
        if (cap) return cap;
      }
      const c = this.classeDoThisOuEstatica();
      if (c) {
        const campo = c.campos.find(x => x.nome === n);
        if (campo) return this.usarCampo(e, c, campo);
        if (c.metodos.has(n)) { e.r = { k: 'func', f: c.metodos.get(n)![0] }; return { tipo: VOID, cat: 'l' }; }
      }
      const g = this.globaisPorNome.get(n);
      if (g) {
        e.r = { k: 'global', slot: g.slot };
        return { tipo: g.tipo.k === 'ref' ? g.tipo.alvo : g.tipo, cat: 'l' };
      }
      const fs = this.funcoes.get(n);
      if (fs?.length) { e.r = { k: 'func', f: fs[0] }; return { tipo: { k: 'func', ret: fs[0].ret, params: fs[0].params.map(p => p.tipo) }, cat: 'l' }; }
      if (this.usaStd) {
        const r = this.nomeStd(n, e);
        if (r) return r;
      }
      return this.naoDeclarado(e, n);
    }
    // `std::string::npos` e, com `using namespace std`, `string::npos`
    if (nomes.join('::') === 'std::string::npos' || (this.usaStd && nomes.join('::') === 'string::npos')) return this.nomeStd('npos', e)!;
    if (nomes[0] === 'std') {
      const resto = nomes.slice(1).join('::');
      const r = this.nomeStd(resto, e);
      if (r) return r;
      this.erro(partes[1]?.p ?? e.ini, `‘${resto}’ is not a member of ‘std’`);
    }
    // `Unidade::criadas`, `Unidade::criar()`
    if (nomes.length === 2) {
      const c = this.classes.get(nomes[0]);
      if (c) {
        const campo = c.campos.find(x => x.nome === nomes[1]);
        if (campo?.estatico) return this.usarCampo(e, c, campo);
        const m = c.metodos.get(nomes[1]);
        if (m) { e.r = { k: 'func', f: m[0] }; return { tipo: VOID, cat: 'l' }; }
        this.erro(partes[1].p, `‘${nomes[1]}’ is not a member of ‘${nomes[0]}’`);
      }
    }
    if (this.usaStd) {
      const r = this.nomeStd(nomes.join('::'), e);
      if (r) return r;
    }
    this.erro(e.ini, `‘${nomes[0]}’ has not been declared`);
  }

  classeDoThisOuEstatica(): ClasseInfo | null {
    if (this.lambdaAtual) return this.lambdaAtual.fora.f?.classe ?? null;
    return this.f?.classe ?? null;
  }

  usarCampo(e: E, c: ClasseInfo, campo: CampoInfo): Info {
    if (campo.estatico) {
      e.r = { k: 'global', slot: campo.global!.slot };
      return { tipo: campo.tipo, cat: 'l' };
    }
    if (this.f?.estatica && !this.lambdaAtual) this.erro(e.ini, `invalid use of member ‘${c.def.nomeCompleto}::${campo.nome}’ in static member function`);
    if (this.lambdaAtual) this.capturarThis(e);
    e.r = { k: 'campo', indice: campo.indice };
    const constante = this.lambdaAtual ? !!this.lambdaAtual.fora.f?.metodoConst : !!this.f?.metodoConst;
    const t = constante && campo.tipo.k !== 'ref' ? { ...campo.tipo, constante: true } : semRef(campo.tipo);
    return { tipo: t, cat: 'l' };
  }

  /** O nome que a biblioteca declara: o objeto, a função ou o manipulador. */
  nomeStd(n: string, e: E): Info | null {
    if (n === 'cout' || n === 'cerr' || n === 'cin') {
      e.r = { k: 'fluxo', qual: n };
      this.usaLibstdcxx = true;
      return { tipo: { k: 'std', nome: n === 'cin' ? 'istream' : 'ostream', args: [] }, cat: 'l' };
    }
    if (OBJETOS_STD.has(n)) {
      e.r = { k: 'manip', nome: n };
      if (n === 'npos') return { tipo: { ...SIZE_T, constante: true }, cat: 'l' };
      return { tipo: { k: 'std', nome: 'ostream', args: [], sub: 'manip' } as TipoCpp, cat: 'pr' };
    }
    if (FUNCOES_STD.has(n)) {
      e.r = { k: 'std', nome: n };
      return { tipo: VOID, cat: 'l' };
    }
    return null;
  }

  naoDeclarado(e: Extract<Expr, { k: 'nome' }> & E, n: string): never {
    const p = e.ini;
    // o g++ aceita as funções do C, mas o simulador de C++ escreve só pelos fluxos
    if (FUNCOES_DO_C.has(n)) throw new ForaDoSimulador(`As funções de entrada e saída do C (como ${n}) não fazem parte do simulador de C++: escreva com std::cout e leia com std::cin (linha ${p.lin}).`);
    const doStd = OBJETOS_STD.has(n) || FUNCOES_STD.has(n) || n === 'string' || n === 'vector';
    if (doStd && !this.usaStd) {
      const nota = NOTAS_STD[n];
      this.diag(p, 'error', `‘${n}’ was not declared in this scope; did you mean ‘std::${n}’?`, { conserto: { col: p.col, texto: `std::${n}` } });
      if (nota) {
        this.diags.push({ arq: nota.arq, lin: nota.lin, col: nota.col, larg: n.length, tipo: 'note', msg: `‘std::${n}’ declared here`, contexto: this.contexto(), linhaDoCabecalho: nota.linha, antes: nota.antes.replace('$ARQ:1', this.deOnde('iostream')) } as Diagnostico);
      }
      throw new ErroSemantico();
    }
    const sugestao = this.sugerir(n);
    this.erro(p, `‘${n}’ was not declared in this scope${sugestao ? `; did you mean ‘${sugestao}’?` : ''}`, sugestao ? { conserto: { col: p.col, texto: sugestao } } : {});
  }

  /** O g++ sugere o nome visível mais parecido, quando a diferença é pequena. */
  sugerir(n: string): string | null {
    const visiveis: string[] = [];
    for (let e = this.esc; e; e = e.pai) visiveis.push(...e.vars.keys());
    visiveis.push(...this.globaisPorNome.keys(), ...this.funcoes.keys());
    const c = this.classeDoThisOuEstatica();
    if (c) visiveis.push(...c.campos.map(x => x.nome), ...c.metodos.keys());
    let melhor: string | null = null, dist = Infinity;
    for (const v of visiveis) {
      if (v.startsWith('\u0000')) continue;
      const d = distancia(n, v);
      const corte = Math.max(n.length, v.length) / 2;
      if (d <= corte && d < dist) { dist = d; melhor = v; }
    }
    return melhor;
  }

  capturar(n: string, e: E): Info | null {
    const la = this.lambdaAtual!;
    const ja = la.capturas.get(n);
    if (ja) { e.r = { k: 'captura', nome: n }; return { tipo: semRef(ja.tipo), cat: 'l' }; }
    // procura no escopo de fora
    const salvo = { esc: this.esc, f: this.f };
    this.esc = la.fora.esc;
    this.f = la.fora.f;
    let fora: Info | null = null;
    let r: Resolucao | undefined;
    try {
      const l = this.acharLocal(n);
      if (l) { l.usado = true; fora = { tipo: semRef(l.tipo), cat: 'l' }; r = { k: 'local', slot: l.slot }; }
      else if (la.fora.f && this.lambdaDeFora()) {
        // lambda dentro de lambda
        return null;
      }
    } finally {
      this.esc = salvo.esc;
      this.f = salvo.f;
    }
    if (!fora || !r) return null;
    const explicita = la.explicitas.find(c => c.nome === n);
    const padrao = la.explicitas.find(c => c.padrao);
    if (!explicita && !padrao) {
      this.diag(e.ini, 'error', `‘${n}’ is not captured`);
      this.nota(la.f.decl.p, `the lambda has no capture-default`);
      throw new ErroSemantico();
    }
    const porRef = explicita ? explicita.ref : padrao!.padrao === '&';
    const tipo = porRef ? ref(fora.tipo) : { ...fora.tipo, constante: true };
    la.capturas.set(n, { nome: n, ref: porRef, de: r, tipo });
    e.r = { k: 'captura', nome: n };
    return { tipo: semRef(tipo), cat: 'l' };
  }

  lambdaDeFora(): boolean { return false; }

  capturarThis(e: E): void {
    const la = this.lambdaAtual!;
    if (la.capturas.has('this')) return;
    if (!la.explicitas.some(c => c.esteThis || c.padrao)) this.erro(e.ini, `‘this’ was not captured for this lambda function`);
    la.capturas.set('this', { nome: 'this', ref: false, de: { k: 'local', slot: -1 }, tipo: ptr(VOID) });
  }

  // ---------- operadores ----------

  unario(e: Extract<Expr, { k: 'un' }> & E): Info {
    const a = this.expr(e.a as E);
    const t = a.tipo;
    if (ehClasseDoPrograma(t)) {
      const f = this.operadorDoPrograma(e.op === '++' || e.op === '--' ? e.op : e.op, [e.a as E], e.opP, e, true);
      if (f) { e.r = { k: 'sobrecarga', f: f.f, membro: f.membro }; return { tipo: semRef(f.f.ret), cat: catDe(f.f.ret) }; }
    }
    switch (e.op) {
      case '-': case '+': case '~':
        if (!ehAritmetico(t)) this.semOperador(e, [a]);
        return { tipo: promover(t), cat: 'pr' };
      case '!':
        this.paraBool(e.a as E, a);
        return { tipo: BOOL, cat: 'pr' };
      case '*': {
        if (t.k === 'ptr') { if (t.alvo.k === 'void') this.erro(e.opP, `‘void*’ is not a pointer-to-object type`); return { tipo: t.alvo, cat: 'l' }; }
        if (t.k === 'array') return { tipo: t.elem, cat: 'l' };
        if (t.k === 'std' && (t.nome === 'unique_ptr' || t.nome === 'shared_ptr')) { e.r = { k: 'opStd', op: '*' }; return { tipo: t.args[0], cat: 'l' }; }
        if (t.k === 'std' && t.nome === 'iterador') { e.r = { k: 'opStd', op: '*' }; return { tipo: this.elementoDoIterador(t), cat: 'l' }; }
        this.erro(e.opP, `invalid type argument of unary ‘*’ (have ‘${nomeDoTipo(t)}’)`);
      }
      // eslint-disable-next-line no-fallthrough
      case '&': {
        if (a.cat !== 'l') this.erro(e.opP, `lvalue required as unary ‘&’ operand`);
        return { tipo: ptr(t), cat: 'pr' };
      }
      case '++': case '--': {
        if (a.cat !== 'l') this.erro(e.opP, `lvalue required as ${e.op === '++' ? 'increment' : 'decrement'} operand`);
        if (t.constante) this.erro(e.opP, `increment of read-only variable ‘${textoDe(e.a)}’`);
        this.marcarEscrita(e.a as E);
        if (t.k === 'std' && t.nome === 'iterador') e.r = { k: 'opStd', op: e.op };
        return { tipo: t, cat: 'l' };
      }
    }
    throw new ForaDoSimulador(`O operador ${e.op} não faz parte do simulador.`);
  }

  posfixo(e: Extract<Expr, { k: 'pos' }> & E): Info {
    const a = this.expr(e.a as E);
    if (ehClasseDoPrograma(a.tipo)) {
      const f = this.operadorDoPrograma(e.op, [e.a as E, { k: 'int', v: 0, sufixo: '', texto: '0', ini: e.opP, fim: e.opP, tipo: INT, cat: 'pr' } as E], e.opP, e, true);
      if (f) { e.r = { k: 'sobrecarga', f: f.f, membro: f.membro }; return { tipo: semRef(f.f.ret), cat: 'pr' }; }
    }
    if (a.cat !== 'l') this.erro(e.opP, `lvalue required as ${e.op === '++' ? 'increment' : 'decrement'} operand`);
    if (a.tipo.constante) this.erro(e.opP, `${e.op === '++' ? 'increment' : 'decrement'} of read-only variable ‘${textoDe(e.a)}’`);
    this.marcarEscrita(e.a as E, true);
    if (a.tipo.k === 'std' && a.tipo.nome === 'iterador') e.r = { k: 'opStd', op: e.op };
    return { tipo: semConstTopo(a.tipo), cat: 'pr' };
  }

  /** Quem só recebe valor e nunca é lido fica "set but not used". */
  marcarEscrita(e: E, lido = false): void {
    if (e.k === 'nome' && e.r?.k === 'local') {
      const l = this.localPorSlot(e.r.slot);
      if (l) { l.setado = true; if (!lido) l.usado = l.usado && true; }
    }
  }

  localPorSlot(slot: number): Local | undefined {
    for (let e = this.esc; e; e = e.pai) for (const l of e.vars.values()) if (l.slot === slot) return l;
    return undefined;
  }

  binario(e: Extract<Expr, { k: 'bin' }> & E): Info {
    // `cout << a << b`: o lado esquerdo primeiro, como o g++ lê
    let a: Info;
    try { a = this.expr(e.a as E); } catch (x) {
      // o g++ segue lendo o lado direito depois de um erro no esquerdo:
      // `cout << endl` sem `std::` acusa os dois nomes, e não só o primeiro
      if (!(x instanceof ErroSemantico)) throw x;
      try { this.expr(e.b as E); } catch (y) { if (!(y instanceof ErroSemantico)) throw y; }
      throw x;
    }
    if ((e.op === '<<' || e.op === '>>') && a.tipo.k === 'std' && (a.tipo.nome === 'ostream' || a.tipo.nome === 'istream') && a.tipo.sub !== 'manip') return this.fluxo(e, a);
    const b = this.expr(e.b as E);
    const ta = a.tipo, tb = b.tipo;
    if (ehClasseDoPrograma(ta) || ehClasseDoPrograma(tb)) {
      const f = this.operadorDoPrograma(e.op, [e.a as E, e.b as E], e.opP, e);
      if (f) { e.r = { k: 'sobrecarga', f: f.f, membro: f.membro }; return { tipo: semRef(f.f.ret), cat: catDe(f.f.ret) }; }
      this.semOperador(e, [a, b]);
    }
    if (ta.k === 'std' || tb.k === 'std') return this.binarioStd(e, a, b);
    if (e.op === '&&' || e.op === '||') {
      this.paraBool(e.a as E, a);
      this.paraBool(e.b as E, b);
      return { tipo: BOOL, cat: 'pr' };
    }
    const pa = decair(ta), pb = decair(tb);
    if (ARIT.has(e.op) && (pa.k === 'ptr' || pb.k === 'ptr')) {
      if (e.op === '+' && pa.k === 'ptr' && ehInteiro(pb)) return { tipo: pa, cat: 'pr' };
      if (e.op === '+' && pb.k === 'ptr' && ehInteiro(pa)) return { tipo: pb, cat: 'pr' };
      if (e.op === '-' && pa.k === 'ptr' && ehInteiro(pb)) return { tipo: pa, cat: 'pr' };
      if (e.op === '-' && pa.k === 'ptr' && pb.k === 'ptr') return { tipo: { k: 'int', nome: 'long', apelido: 'ptrdiff_t' }, cat: 'pr' };
      this.semOperadorBasico(e, a, b);
    }
    if (COMP.has(e.op)) {
      if ((pa.k === 'ptr' || pa.k === 'nullptr') && (pb.k === 'ptr' || pb.k === 'nullptr' || (e.b.k === 'int' && e.b.v === 0))) return { tipo: BOOL, cat: 'pr' };
      if ((pb.k === 'ptr' || pb.k === 'nullptr') && e.a.k === 'int' && e.a.v === 0) return { tipo: BOOL, cat: 'pr' };
      if (!ehAritmetico(ta) || !ehAritmetico(tb)) this.semOperadorBasico(e, a, b);
      this.sinalDiferente(e, ta, tb);
      (e as unknown as { opTipo: TipoCpp }).opTipo = comum(ta, tb);
      return { tipo: BOOL, cat: 'pr' };
    }
    if (!ehAritmetico(ta) || !ehAritmetico(tb)) this.semOperadorBasico(e, a, b);
    if ((e.op === '%' || e.op === '<<' || e.op === '>>' || e.op === '&' || e.op === '|' || e.op === '^') && (ehReal(ta) || ehReal(tb))) {
      this.erro(e.opP, `invalid operands of types ‘${nomeDoTipo(ta)}’ and ‘${nomeDoTipo(tb)}’ to binary ‘operator${e.op}’`, { faixas: [this.faixa(e.a), this.faixa(e.b)] });
    }
    const t = e.op === '<<' || e.op === '>>' ? promover(ta) : comum(ta, tb);
    (e as unknown as { opTipo: TipoCpp }).opTipo = t;
    return { tipo: t, cat: 'pr' };
  }

  /** `-Wsign-compare`: comparar número com sinal e sem sinal, quando nenhum dos dois é constante. */
  sinalDiferente(e: Extract<Expr, { k: 'bin' }> & E, ta: TipoCpp, tb: TipoCpp): void {
    if (e.op === '==' || e.op === '!=' ? false : false) return;
    if (!ehInteiro(ta) || !ehInteiro(tb) || ta.k === 'bool' || tb.k === 'bool') return;
    const sa = semSinal(promover(ta)), sb = semSinal(promover(tb));
    if (sa === sb) return;
    const tc = comum(ta, tb);
    if (!semSinal(tc)) return;
    const comSinal = sa ? e.b : e.a;
    if (this.constante(comSinal as E) !== null && (this.constante(comSinal as E)! >= 0)) return;
    this.aviso(e.opP, `comparison of integer expressions of different signedness: ${nomeComAka(ta)} and ${nomeComAka(tb)} [-Wsign-compare]`, { faixas: [this.faixa(e)] });
  }

  semOperador(e: E, infos: Info[]): never {
    const op = (e as { op?: string }).op!;
    const lados = e.k === 'bin' || e.k === 'atrib' ? [(e as { a: Expr }).a, (e as { b: Expr }).b] : [(e as { a: Expr }).a];
    const tipos = infos.map(i => nomeComAka(i.tipo)).join(' and ');
    const opP = (e as { opP: Pedaco }).opP;
    if (op === '<<' && infos[0].tipo.k === 'std' && infos[0].tipo.nome === 'ostream') {
      this.diag(opP, 'error', `no match for ‘operator<<’ (operand types are ${tipos})`, { faixas: lados.map(x => this.faixa(x)) });
      this.diags.push({ arq: opP.arq, lin: opP.lin, col: opP.col, larg: 1, tipo: 'note', msg: '', semLinha: true, contexto: this.contexto(), antes: '[simulador] Depois desta linha, o g++ escreve dezenas de notas com cada operador << que ele tentou; elas foram cortadas aqui.\n' } as Diagnostico);
      throw new ErroSemantico();
    }
    // dentro de um modelo os operandos têm o tipo do parâmetro, e o g++
    // sublinha a expressão inteira, sem rótulo embaixo de cada lado
    const noModelo = !!this.f?.instancia;
    // com `v[0]` de um lado, o g++ mostra a linha e não sabe onde pôr o acento
    const semMarca = lados.some(x => this.ehIndiceDaBiblioteca(x));
    this.diag(opP, 'error', `no match for ‘operator${op}’ (operand type${infos.length > 1 ? 's are' : ' is'} ${tipos})`, semMarca ? { semMarca: true } : noModelo ? { faixas: [this.faixa(e)] } : {
      faixas: lados.map(x => this.faixa(x)),
      rotulos: lados.length > 1 ? lados.map((x, k) => ({ col: this.ponto(x).col, texto: rotuloDoTipo(infos[k].tipo) })) : undefined,
    });
    throw new ErroSemantico();
  }

  semOperadorBasico(e: Extract<Expr, { k: 'bin' }> & E, a: Info, b: Info): never {
    this.erro(e.opP, `invalid operands of types ‘${nomeDoTipo(a.tipo)}’ and ‘${nomeDoTipo(b.tipo)}’ to binary ‘operator${e.op}’`, { faixas: [this.faixa(e.a), this.faixa(e.b)] });
  }

  /**
   * O operador escrito pelo programa: o método `operator+` da classe da
   * esquerda, ou a função livre — inclusive a amiga declarada dentro da
   * classe, que o g++ acha pelo tipo dos argumentos.
   */
  operadorDoPrograma(op: string, args: E[], opP: Pedaco, e: E, unario = false): { f: FuncInfo; membro: boolean } | null {
    void unario;
    const nome = `operator${op}`;
    const cands: { f: FuncInfo; membro: boolean }[] = [];
    const ta = tirarRef(args[0].tipo!);
    if (ta.k === 'classe') for (const f of (ta.def.info as ClasseInfo).metodos.get(nome) ?? []) cands.push({ f, membro: true });
    for (const f of this.funcoes.get(nome) ?? []) cands.push({ f, membro: false });
    for (const a of args) {
      const t = tirarRef(a.tipo!);
      if (t.k === 'classe') for (const f of (t.def.info as ClasseInfo).amigas) if (f.nome === nome && !cands.some(c => c.f === f)) cands.push({ f, membro: false });
    }
    if (!cands.length) return null;
    // o método recebe o da esquerda como `this`
    const viaveis: { f: FuncInfo; membro: boolean; custos: number[] }[] = [];
    for (const c of cands) {
      const resto = c.membro ? args.slice(1) : args;
      if (c.f.params.length !== resto.length) continue;
      if (c.membro && ta.constante && !c.f.metodoConst) continue;
      const custos: number[] = [];
      let ok = true;
      for (let k = 0; k < resto.length; k++) {
        const cu = this.custo({ tipo: resto[k].tipo!, cat: resto[k].cat! }, resto[k], c.f.params[k].tipo);
        if (cu === null) { ok = false; break; }
        custos.push(cu);
      }
      if (ok) viaveis.push({ ...c, custos });
    }
    if (!viaveis.length) {
      if (args.every(a => !ehClasseDoPrograma(a.tipo!))) return null;
      this.semOperador(e, args.map(a => ({ tipo: a.tipo!, cat: a.cat! })));
    }
    viaveis.sort((x, y) => x.custos.reduce((s, v) => s + v, 0) - y.custos.reduce((s, v) => s + v, 0));
    const m = viaveis[0];
    const resto = m.membro ? args.slice(1) : args;
    resto.forEach((a, k) => this.converterPara(a, { tipo: a.tipo!, cat: a.cat! }, m.f.params[k].tipo, 'arg', { f: m.f, n: k }));
    this.checarAcesso(m.f, opP);
    this.usar(m.f, opP);
    return m;
  }

  /** `cout << x` e `cin >> x`: a biblioteca, com o operador do programa para as classes dele. */
  fluxo(e: Extract<Expr, { k: 'bin' }> & E, a: Info): Info {
    const b = this.expr(e.b as E);
    const saida = a.tipo.k === 'std' && a.tipo.nome === 'ostream';
    if (saida !== (e.op === '<<')) this.semOperador(e, [a, b]);
    const tb = b.tipo;
    if (ehClasseDoPrograma(tb)) {
      const f = this.operadorDoPrograma(e.op, [e.a as E, e.b as E], e.opP, e);
      if (f) { e.r = { k: 'sobrecarga', f: f.f, membro: false }; return { tipo: a.tipo, cat: 'l' }; }
      this.semOperador(e, [a, b]);
    }
    if (saida) {
      const ok = ehAritmetico(tb) || tb.k === 'ptr' || tb.k === 'array' || tb.k === 'nullptr' || (tb.k === 'std' && (tb.nome === 'string' || (tb.nome === 'ostream' && tb.sub === 'manip')));
      if (!ok) this.semOperador(e, [a, b]);
    } else {
      /* O std::ws é o único manipulador de entrada: cin >> std::ws pula os brancos. */
      const r = (e.b as E).r as { k?: string; nome?: string } | undefined;
      if (r?.k === 'manip' && r.nome === 'ws') { e.r = { k: 'opStd', op: e.op }; return { tipo: a.tipo, cat: 'l' }; }
      if (b.cat !== 'l') this.semOperador(e, [a, b]);
      const ok = ehAritmetico(tb) || (tb.k === 'std' && tb.nome === 'string') || (tb.k === 'array' && tb.elem.k === 'int');
      if (!ok) this.semOperador(e, [a, b]);
      this.marcarEscrita(e.b as E);
    }
    e.r = { k: 'opStd', op: e.op };
    return { tipo: a.tipo, cat: 'l' };
  }

  binarioStd(e: Extract<Expr, { k: 'bin' }> & E, a: Info, b: Info): Info {
    const ta = a.tipo, tb = b.tipo;
    const str = (t: TipoCpp) => t.k === 'std' && t.nome === 'string';
    if (str(ta) || str(tb)) {
      const outro = str(ta) ? tb : ta;
      const ok = str(outro) || ehTextoC(outro) || (e.op === '+' && outro.k === 'int' && outro.nome === 'char');
      if (ok && (e.op === '+' || COMP.has(e.op))) {
        e.r = { k: 'opStd', op: e.op };
        return { tipo: e.op === '+' ? STRING : BOOL, cat: 'pr' };
      }
      this.semOperador(e, [a, b]);
    }
    if (ta.k === 'std' && ta.nome === 'iterador') {
      if ((e.op === '+' || e.op === '-') && ehInteiro(tb)) { e.r = { k: 'opStd', op: e.op }; return { tipo: semConstTopo(ta), cat: 'pr' }; }
      if (e.op === '-' && tb.k === 'std' && tb.nome === 'iterador') { e.r = { k: 'opStd', op: e.op }; return { tipo: { k: 'int', nome: 'long', apelido: `__gnu_cxx::__normal_iterator<${nomeDoTipo(ta.args[0])}>::difference_type` }, cat: 'pr' }; }
      if (COMP.has(e.op) && tb.k === 'std' && tb.nome === 'iterador') { e.r = { k: 'opStd', op: e.op }; return { tipo: BOOL, cat: 'pr' }; }
    }
    if (ta.k === 'std' && ta.nome === 'time_point' && e.op === '-' && tb.k === 'std' && tb.nome === 'time_point') {
      e.r = { k: 'opStd', op: '-' };
      return { tipo: { k: 'std', nome: 'duration', args: [], sub: 'std::chrono::duration<long int, std::ratio<1, 1000000000> >' }, cat: 'pr' };
    }
    if (ta.k === 'std' && ta.nome === 'duration' && tb.k === 'std' && tb.nome === 'duration' && (e.op === '+' || e.op === '-' || COMP.has(e.op))) {
      e.r = { k: 'opStd', op: e.op };
      return { tipo: COMP.has(e.op) ? BOOL : ta, cat: 'pr' };
    }
    if ((ta.k === 'std' && (ta.nome === 'unique_ptr' || ta.nome === 'shared_ptr')) && (e.op === '==' || e.op === '!=') && (tb.k === 'nullptr' || tb.k === 'std')) {
      e.r = { k: 'opStd', op: e.op };
      return { tipo: BOOL, cat: 'pr' };
    }
    if (ta.k === 'std' && tb.k === 'std' && ta.nome === tb.nome && (ta.nome === 'vector' || ta.nome === 'pair' || ta.nome === 'set' || ta.nome === 'map') && COMP.has(e.op)) {
      e.r = { k: 'opStd', op: e.op };
      return { tipo: BOOL, cat: 'pr' };
    }
    this.semOperador(e, [a, b]);
  }

  atribuicao(e: Extract<Expr, { k: 'atrib' }> & E): Info {
    // no C++ do g++, só o `=` puro deixa a variável "set but not used":
    // `+=`, `++` e escrever por uma referência contam como uso
    const alvoLocal = e.op === '=' && e.a.k === 'nome' && e.a.partes.length === 1 ? this.acharLocal(e.a.partes[0].nome) : undefined;
    const usadoAntes = alvoLocal?.usado;
    const a = this.expr(e.a as E);
    if (alvoLocal && usadoAntes !== undefined && alvoLocal.tipo.k !== 'ref' && !alvoLocal.tipo.constante) alvoLocal.usado = usadoAntes;
    if (alvoLocal) alvoLocal.alocadoCom = this.ondeFoiAlocado(e.b);
    const ta = a.tipo;
    if (e.b.k === 'lista') {
      this.listaPara(e.b as E, ta, e.b.ini);
      e.r = { k: 'opStd', op: '=' };
      this.marcarEscrita(e.a as E);
      return { tipo: ta, cat: 'l' };
    }
    const b = this.expr(e.b as E);
    if (a.cat !== 'l') this.erro(e.opP, `lvalue required as left operand of assignment`);
    if (ta.constante && ta.k !== 'classe') {
      const campo = e.a.k === 'membro' || (e.a.k === 'nome' && (e.a as E).r?.k === 'campo');
      if (campo) this.erro(e.opP, `assignment of member ‘${e.a.k === 'membro' ? e.a.nome : (e.a as Extract<Expr, { k: 'nome' }>).partes[0].nome}’ in read-only object`, { faixas: [this.faixa(e)] });
      this.erro(e.opP, `assignment of read-only variable ‘${textoDe(e.a)}’`, { faixas: [this.faixa(e)] });
    }
    if (ta.k === 'array') this.erro(e.opP, `invalid array assignment`);
    if (ehClasseDoPrograma(ta)) {
      if (e.op === '=') {
        const c = (ta as { def: DefClasse }).def.info as ClasseInfo;
        if (ta.constante) this.erro(e.opP, `passing ‘${nomeDoTipo(ta)}’ as ‘this’ argument discards qualifiers [-fpermissive]`);
        const cands = c.metodos.get('operator=') ?? [];
        const f = this.resolverSobrecarga(cands, [e.b as E], a, e.opP, `${c.def.nomeCompleto}::operator=`, e.opP);
        if (f.igual === 'delete') this.erro(e.opP, `use of deleted function ‘${this.assinatura(f, true)}’`);
        e.r = { k: 'sobrecarga', f, membro: true };
        this.marcarEscrita(e.a as E);
        return { tipo: ta, cat: 'l' };
      }
      const f = this.operadorDoPrograma(e.op, [e.a as E, e.b as E], e.opP, e);
      if (f) { e.r = { k: 'sobrecarga', f: f.f, membro: f.membro }; return { tipo: semRef(f.f.ret), cat: 'l' }; }
      this.semOperador(e, [a, b]);
    }
    if (ta.k === 'std') {
      this.marcarEscrita(e.a as E);
      if (ta.nome === 'string' && (e.op === '=' || e.op === '+=')) {
        const tb = b.tipo;
        if (ehTextoC(tb) || (tb.k === 'std' && tb.nome === 'string') || (tb.k === 'int' && tb.nome === 'char')) { e.r = { k: 'opStd', op: e.op }; return { tipo: ta, cat: 'l' }; }
        if (ehAritmetico(tb) && e.op === '=') { e.r = { k: 'opStd', op: e.op }; return { tipo: ta, cat: 'l' }; }
        this.semOperador(e, [a, b]);
      }
      if (e.op === '=') {
        if (ta.nome === 'unique_ptr' && b.cat === 'l' && b.tipo.k === 'std' && b.tipo.nome === 'unique_ptr') {
          this.diag(e.opP, 'error', `use of deleted function ‘std::unique_ptr<_Tp, _Dp>& std::unique_ptr<_Tp, _Dp>::operator=(const std::unique_ptr<_Tp, _Dp>&) [with _Tp = ${nomeDoTipo(ta.args[0])}; _Dp = std::default_delete<${nomeDoTipo(ta.args[0])}>]’`, { faixas: [this.faixa(e)] });
          throw new ErroSemantico();
        }
        this.converterPara(e.b as E, b, ta, 'atrib');
        e.r = { k: 'opStd', op: '=' };
        return { tipo: ta, cat: 'l' };
      }
      if ((ta.nome === 'duration') && (e.op === '+=' || e.op === '-=')) { e.r = { k: 'opStd', op: e.op }; return { tipo: ta, cat: 'l' }; }
      if (ta.nome === 'iterador' && (e.op === '+=' || e.op === '-=')) { e.r = { k: 'opStd', op: e.op }; return { tipo: ta, cat: 'l' }; }
      this.semOperador(e, [a, b]);
    }
    if (e.op === '=') {
      this.converterPara(e.b as E, b, ta, 'atrib');
    } else {
      const op = e.op.slice(0, -1);
      if (ta.k === 'ptr' && (op === '+' || op === '-') && ehInteiro(b.tipo)) { /* ponteiro anda */ }
      else if (!ehAritmetico(ta) || !ehAritmetico(b.tipo)) this.erro(e.opP, `invalid operands of types ‘${nomeDoTipo(ta)}’ and ‘${nomeDoTipo(b.tipo)}’ to binary ‘operator${op}’`);
      (e as unknown as { opTipo: TipoCpp }).opTipo = ta.k === 'ptr' ? ta : comum(ta, b.tipo);
    }
    this.marcarEscrita(e.a as E);
    return { tipo: ta, cat: 'l' };
  }

  ternario(e: Extract<Expr, { k: 'cond' }> & E): Info {
    this.condicao(e.c as E);
    const a = this.expr(e.a as E), b = this.expr(e.b as E);
    if (mesmoTipo(semConstTopo(a.tipo), semConstTopo(b.tipo))) return { tipo: a.tipo, cat: a.cat === 'l' && b.cat === 'l' ? 'l' : 'pr' };
    if (ehAritmetico(a.tipo) && ehAritmetico(b.tipo)) {
      const t = comum(a.tipo, b.tipo);
      (e.a as E).conv = t; (e.b as E).conv = t;
      return { tipo: t, cat: 'pr' };
    }
    const sa = a.tipo.k === 'std' && a.tipo.nome === 'string', sb = b.tipo.k === 'std' && b.tipo.nome === 'string';
    if ((sa && ehTextoC(b.tipo)) || (sb && ehTextoC(a.tipo))) {
      (e.a as E).conv = STRING; (e.b as E).conv = STRING;
      return { tipo: STRING, cat: 'pr' };
    }
    if (ehTextoC(a.tipo) && ehTextoC(b.tipo)) return { tipo: ptr({ ...CHAR, constante: true }), cat: 'pr' };
    if ((a.tipo.k === 'ptr' || a.tipo.k === 'nullptr') && (b.tipo.k === 'ptr' || b.tipo.k === 'nullptr')) return { tipo: a.tipo.k === 'ptr' ? a.tipo : b.tipo, cat: 'pr' };
    this.erro(e.opP, `operands to ‘?:’ have different types ‘${nomeDoTipo(a.tipo)}’ and ‘${nomeDoTipo(b.tipo)}’`);
  }

  indice(e: Extract<Expr, { k: 'idx' }> & E): Info {
    const a = this.expr(e.a as E);
    const i = this.expr(e.i as E);
    const t = a.tipo;
    if (t.k === 'array') { this.converterPara(e.i as E, i, LONG, 'arg'); return { tipo: t.elem, cat: 'l' }; }
    if (t.k === 'ptr') return { tipo: t.alvo, cat: 'l' };
    if (t.k === 'std') {
      if (t.nome === 'vector') { e.r = { k: 'opStd', op: '[]' }; this.converterPara(e.i as E, i, SIZE_T, 'arg'); return { tipo: elementoDe(t), cat: 'l' }; }
      if (t.nome === 'string') { e.r = { k: 'opStd', op: '[]' }; this.converterPara(e.i as E, i, SIZE_T, 'arg'); return { tipo: elementoDe(t), cat: 'l' }; }
      if (t.nome === 'map') {
        if (t.constante) this.erro(e.abre, `passing ‘${nomeDoTipo(t)}’ as ‘this’ argument discards qualifiers [-fpermissive]`, { faixas: [this.faixa(e)] });
        e.r = { k: 'opStd', op: '[]' };
        this.converterPara(e.i as E, i, t.args[0], 'arg');
        return { tipo: elementoDe(t), cat: 'l' };
      }
      if (t.nome === 'unique_ptr' && t.args[0].k === 'array') { e.r = { k: 'opStd', op: '[]' }; return { tipo: t.args[0].elem, cat: 'l' }; }
    }
    if (ehClasseDoPrograma(t)) {
      const c = (t as { def: DefClasse }).def.info as ClasseInfo;
      const cands = c.metodos.get('operator[]') ?? [];
      if (cands.length) {
        const f = this.resolverSobrecarga(cands, [e.i as E], a, e.abre, `${c.def.nomeCompleto}::operator[]`, e.abre);
        e.r = { k: 'sobrecarga', f, membro: true };
        return { tipo: semRef(f.ret), cat: catDe(f.ret) };
      }
    }
    this.erro(e.abre, `no match for ‘operator[]’ (operand types are ${nomeComAka(t)} and ${nomeComAka(i.tipo)})`, { faixas: [this.faixa(e)] });
  }

  // ---------- membros ----------

  membro(e: Extract<Expr, { k: 'membro' }> & E): Info {
    const a = this.expr(e.a as E);
    let t = a.tipo;
    if (e.seta) {
      if (t.k === 'ptr') t = t.alvo;
      else if (t.k === 'std' && (t.nome === 'unique_ptr' || t.nome === 'shared_ptr')) { t = t.args[0]; (e as unknown as { viaSmart: boolean }).viaSmart = true; }
      else if (t.k === 'std' && t.nome === 'iterador') { t = this.elementoDoIterador(t); (e as unknown as { viaIter: boolean }).viaIter = true; }
      else if (ehClasseDoPrograma(t)) this.erro(e.opP, `base operand of ‘->’ has non-pointer type ‘${nomeDoTipo(t)}’`);
      else this.erro(e.opP, `base operand of ‘->’ is not a pointer`);
    } else if (t.k === 'ptr' && ehClasseDoPrograma(t.alvo)) {
      this.erro(e.opP, `request for member ‘${e.nome}’ in ‘${textoDe(e.a)}’, which is of pointer type ‘${nomeDoTipo(t)}’ (maybe you meant to use ‘->’ ?)`);
    }
    if (t.k === 'classe') {
      const c = t.def.info as ClasseInfo;
      const campo = c.campos.find(x => x.nome === e.nome);
      if (campo) {
        if (campo.acesso !== 'public' && !this.podeAcessar(c)) {
          this.diag(e.nomeP, 'error', `‘${nomeDoTipo(campo.tipo)} ${c.def.nomeCompleto}::${campo.nome}’ is ${campo.acesso} within this context`);
          this.nota(campo.p, `declared ${campo.acesso} here`);
          throw new ErroSemantico();
        }
        if (campo.estatico) { e.r = { k: 'global', slot: campo.global!.slot }; return { tipo: campo.tipo, cat: 'l' }; }
        e.r = { k: 'campo', indice: campo.indice };
        const ct = t.constante && campo.tipo.k !== 'ref' ? { ...campo.tipo, constante: true } : semRef(campo.tipo);
        return { tipo: ct, cat: a.cat === 'l' || e.seta ? 'l' : 'x' };
      }
      if (c.metodos.has(e.nome)) {
        // o método sem chamada: o g++ reclama do uso
        return { tipo: VOID, cat: 'l', metodo: true } as Info;
      }
      this.semMembro(e, t, c);
    }
    if (t.k === 'std') {
      if (t.nome === 'pair' && (e.nome === 'first' || e.nome === 'second')) {
        e.r = { k: 'par', qual: e.nome === 'first' ? 'a' : 'b' };
        const tp = t.args[e.nome === 'first' ? 0 : 1];
        return { tipo: t.constante ? { ...tp, constante: true } : tp, cat: 'l' };
      }
      return { tipo: VOID, cat: 'l', metodo: true } as Info;
    }
    this.erro(e.nomeP, `request for member ‘${e.nome}’ in ‘${textoDe(e.a)}’, which is of non-class type ‘${nomeDoTipo(t)}’`);
  }

  semMembro(e: Extract<Expr, { k: 'membro' }> & E, t: TipoCpp, c: ClasseInfo): never {
    const nomes = [...c.campos.map(x => x.nome), ...c.metodos.keys()];
    let melhor: string | null = null, dist = Infinity;
    for (const n of nomes) {
      const d = distancia(e.nome, n);
      if (d <= Math.max(e.nome.length, n.length) / 2 && d < dist) { dist = d; melhor = n; }
    }
    const tc = (t as { def: DefClasse }).def;
    const classe = `‘${tc.struct ? 'struct' : 'class'} ${tc.nomeCompleto}’`;
    if (melhor) {
      const campo = c.campos.find(x => x.nome === melhor);
      const inacessivel = campo && campo.acesso !== 'public' && !this.podeAcessar(c);
      if (campo && inacessivel) {
        this.diag(e.nomeP, 'error', `${classe} has no member named ‘${e.nome}’; did you mean ‘${nomeDoTipo(campo.tipo)} ${tc.nomeCompleto}::${campo.nome}’? (not accessible from this context)`);
        this.nota(campo.p, `declared ${campo.acesso} here`);
        throw new ErroSemantico();
      }
      this.erro(e.nomeP, `${classe} has no member named ‘${e.nome}’; did you mean ‘${melhor}’?`, { conserto: { col: e.nomeP.col, texto: melhor } });
    }
    this.erro(e.nomeP, `${classe} has no member named ‘${e.nome}’`);
  }

  elementoDoIterador(t: Extract<TipoCpp, { k: 'std' }>): TipoCpp {
    const cont = t.args[0];
    if (cont.k === 'std') {
      const el = this.elementoDe(cont, { ini: undefined as unknown as Pedaco } as Expr);
      return t.sub === 'const_iterator' || cont.constante ? { ...el, constante: true } : el;
    }
    return INT;
  }

  // ---------- chamadas ----------

  chamada(e: Extract<Expr, { k: 'call' }> & E): Info {
    const fx = e.f as E;
    const faixa = { col: e.f.k === 'membro' ? e.f.ini.col : e.ini.col, larg: e.fecha.col + 1 - (e.f.k === 'membro' ? e.f.ini.col : e.ini.col) };
    if (fx.k === 'membro') return this.chamadaDeMetodo(e, fx as Extract<Expr, { k: 'membro' }> & E);
    if (fx.k === 'nome') {
      const partes = fx.partes;
      const nomes = partes.map(x => x.nome);
      const ultimo = partes[partes.length - 1];
      const l = nomes.length === 1 ? this.acharLocal(nomes[0]) : undefined;
      if (l) {
        l.usado = true;
        fx.r = { k: 'local', slot: l.slot };
        fx.tipo = semRef(l.tipo); fx.cat = 'l';
        return this.chamarValor(e, { tipo: semRef(l.tipo), cat: 'l' });
      }
      if (nomes.length === 1 && this.lambdaAtual) {
        const cap = this.capturar(nomes[0], fx);
        if (cap) { fx.tipo = cap.tipo; fx.cat = 'l'; return this.chamarValor(e, cap); }
      }
      // método da própria classe, chamado sem objeto
      const c = this.classeDoThisOuEstatica();
      if (c && nomes.length === 1 && c.metodos.has(nomes[0])) {
        for (const a of e.args) if (a.k !== 'lista') this.expr(a as E);
        const objInfo: Info | null = this.f?.estatica ? null : { tipo: (this.lambdaAtual ? this.lambdaAtual.fora.f : this.f)?.metodoConst ? { k: 'classe', def: c.def, constante: true } : { k: 'classe', def: c.def }, cat: 'l' };
        const f = this.resolverSobrecarga(c.metodos.get(nomes[0])!, e.args as E[], objInfo, e.abre, `${c.def.nomeCompleto}::${nomes[0]}`, e.abre, false, faixa);
        if (this.lambdaAtual && !f.estatica) this.capturarThis(fx);
        this.usar(f, e.abre);
        e.r = { k: 'chamada', f, thisImplicito: !f.estatica };
        return { tipo: semRef(f.ret), cat: catDe(f.ret) };
      }
      if (nomes.length === 2 && this.classes.has(nomes[0]) && this.classes.get(nomes[0])!.metodos.has(nomes[1])) {
        const cc = this.classes.get(nomes[0])!;
        for (const a of e.args) if (a.k !== 'lista') this.expr(a as E);
        const f = this.resolverSobrecarga(cc.metodos.get(nomes[1])!, e.args as E[], null, e.abre, `${cc.def.nomeCompleto}::${nomes[1]}`, e.abre, false, faixa);
        if (!f.estatica) this.erro(e.abre, `cannot call member function ‘${this.assinatura(f, true)}’ without object`, { faixas: [faixa] });
        this.checarAcesso(f, e.abre);
        e.r = { k: 'chamada', f };
        return { tipo: semRef(f.ret), cat: catDe(f.ret) };
      }
      const g = nomes.length === 1 ? this.globaisPorNome.get(nomes[0]) : undefined;
      if (g) {
        fx.r = { k: 'global', slot: g.slot };
        fx.tipo = g.tipo; fx.cat = 'l';
        return this.chamarValor(e, { tipo: g.tipo, cat: 'l' });
      }
      const fs = nomes.length === 1 ? this.funcoes.get(nomes[0]) : undefined;
      if (fs?.length) {
        for (const a of e.args) if (a.k !== 'lista') this.expr(a as E);
        let cands = fs;
        if (ultimo.args) {
          // `maior<double>(3, 4)`: os argumentos escritos valem no lugar dos deduzidos
          const explicitos = ultimo.args.map(x => this.argDeTipo(x, ultimo.p));
          cands = fs.filter(f => f.modelo).map(f => this.instanciarFuncao(f, new Map(f.modelo!.decl.modelo!.map((m, k) => [m.nome, explicitos[k]])), e.abre));
        }
        // a amiga declarada dentro de uma classe também conta
        const f = this.resolverSobrecarga(cands, e.args as E[], null, e.abre, nomes[0], e.abre, false, faixa);
        this.usar(f, e.abre);
        if (!f.def && !f.modelo && !f.instancia) this.externos.push({ f, p: e.abre, funcao: this.f });
        e.r = { k: 'chamada', f };
        return { tipo: semRef(f.ret), cat: catDe(f.ret) };
      }
      // a biblioteca
      const doStd = nomes[0] === 'std' ? nomes.slice(1).join('::') : this.usaStd ? nomes.join('::') : null;
      if (doStd && FUNCOES_STD.has(doStd)) return this.chamadaStd(e, doStd, ultimo.args);
      if (nomes.length === 1 && !this.usaStd && FUNCOES_STD.has(nomes[0]) && !['abs', 'sqrt', 'pow', 'rand', 'srand', 'exit', 'floor', 'ceil', 'round', 'time', 'tolower', 'toupper', 'isdigit', 'isalpha', 'isspace', 'fabs'].includes(nomes[0])) {
        return this.naoDeclarado(fx as Extract<Expr, { k: 'nome' }> & E, nomes[0]);
      }
      if (nomes.length === 1 && FUNCOES_STD.has(nomes[0])) return this.chamadaStd(e, nomes[0], ultimo.args);
      if (nomes[0] === 'std') this.erro(partes[1]?.p ?? e.ini, `‘${nomes.slice(1).join('::')}’ is not a member of ‘std’`);
      for (const a of e.args) if (a.k !== 'lista') try { this.expr(a as E); } catch (er) { if (!(er instanceof ErroSemantico)) throw er; }
      return this.naoDeclarado(fx as Extract<Expr, { k: 'nome' }> & E, nomes[0]);
    }
    const i = this.expr(fx);
    return this.chamarValor(e, i);
  }

  /** Chamar uma variável: o lambda guardado, ou o objeto com `operator()`. */
  chamarValor(e: Extract<Expr, { k: 'call' }> & E, i: Info): Info {
    const t = i.tipo;
    for (const a of e.args) if (a.k !== 'lista') this.expr(a as E);
    if (t.k === 'lambda') {
      const f = this.lambdas.get(t.id)!;
      if (f.params.length !== e.args.length) this.erro(e.abre, `no match for call to ‘(${nomeDoTipo(t)}) (${e.args.map(a => nomeDoTipo((a as E).tipo!)).join(', ')})’`);
      e.args.forEach((a, k) => this.converterPara(a as E, { tipo: (a as E).tipo!, cat: (a as E).cat! }, f.params[k].tipo, 'arg', { f, n: k }));
      e.r = { k: 'chamadaLambda' };
      return { tipo: semRef(f.ret), cat: catDe(f.ret) };
    }
    if (ehClasseDoPrograma(t)) {
      const c = (t as { def: DefClasse }).def.info as ClasseInfo;
      const cands = c.metodos.get('operator()') ?? [];
      if (cands.length) {
        const f = this.resolverSobrecarga(cands, e.args as E[], i, e.abre, `${c.def.nomeCompleto}::operator()`, e.abre);
        e.r = { k: 'sobrecarga', f, membro: true };
        return { tipo: semRef(f.ret), cat: catDe(f.ret) };
      }
    }
    this.erro(e.abre, `‘${textoDe(e.f)}’ cannot be used as a function`, { faixas: [this.faixa(e)] });
  }

  chamadaDeMetodo(e: Extract<Expr, { k: 'call' }> & E, m: Extract<Expr, { k: 'membro' }> & E): Info {
    const a = this.expr(m.a as E);
    let t = a.tipo;
    let viaPtr = false;
    if (m.seta) {
      if (t.k === 'ptr') { t = t.alvo; viaPtr = true; }
      else if (t.k === 'std' && (t.nome === 'unique_ptr' || t.nome === 'shared_ptr')) { t = t.args[0]; (m as unknown as { viaSmart: boolean }).viaSmart = true; }
      else if (t.k === 'std' && t.nome === 'iterador') { t = this.elementoDoIterador(t); (m as unknown as { viaIter: boolean }).viaIter = true; }
      else this.erro(m.opP, `base operand of ‘->’ has non-pointer type ‘${nomeDoTipo(t)}’`);
    } else if (t.k === 'ptr' && ehClasseDoPrograma(t.alvo)) {
      this.erro(m.opP, `request for member ‘${m.nome}’ in ‘${textoDe(m.a)}’, which is of pointer type ‘${nomeDoTipo(t)}’ (maybe you meant to use ‘->’ ?)`);
    }
    void viaPtr;
    const faixa = { col: e.ini.col, larg: e.fecha.col + 1 - e.ini.col };
    if (t.k === 'classe') {
      const c = t.def.info as ClasseInfo;
      const cands = c.metodos.get(m.nome);
      if (!cands) {
        if (c.campos.some(x => x.nome === m.nome)) {
          const campo = c.campos.find(x => x.nome === m.nome)!;
          if (campo.tipo.k === 'lambda' || ehClasseDoPrograma(campo.tipo)) return this.chamarValor(e, this.membro(m));
          this.erro(e.abre, `expression cannot be used as a function`, { faixas: [faixa] });
        }
        this.semMembro(m, t, c);
      }
      for (const x of e.args) if (x.k !== 'lista') this.expr(x as E);
      const f = this.resolverSobrecarga(cands, e.args as E[], { tipo: t, cat: 'l' }, e.abre, `${c.def.nomeCompleto}::${m.nome}`, e.abre, false, faixa);
      this.checarAcesso(f, m.nomeP);
      this.usar(f, e.abre);
      e.r = { k: 'chamada', f, obj: m.a, seta: m.seta };
      return { tipo: semRef(f.ret), cat: catDe(f.ret) };
    }
    if (t.k === 'std') return this.metodoStd(e, m, t, a);
    this.erro(m.nomeP, `request for member ‘${m.nome}’ in ‘${textoDe(m.a)}’, which is of non-class type ‘${nomeDoTipo(t)}’`);
  }

  // As partes da biblioteca — os métodos de string, vector, map, set, os
  // ponteiros inteligentes e as funções do <algorithm> — estão em
  // cppAnalisadorStd.ts, que estende esta classe.
  chamadaStd(e: Extract<Expr, { k: 'call' }> & E, nome: string, targs?: ArgDoModelo[]): Info {
    void e; void nome; void targs;
    throw new ForaDoSimulador('A biblioteca do simulador de C++ ainda não foi carregada.');
  }

  metodoStd(e: Extract<Expr, { k: 'call' }> & E, m: Extract<Expr, { k: 'membro' }> & E, t: Extract<TipoCpp, { k: 'std' }>, a: Info): Info {
    void e; void m; void t; void a;
    throw new ForaDoSimulador('A biblioteca do simulador de C++ ainda não foi carregada.');
  }

  // ---------- construção, new e delete ----------

  construir(e: Extract<Expr, { k: 'construir' }> & E): Info {
    const t = this.resolverTipo(tipoEscrito(e));
    if (t.k === 'classe') {
      const c = t.def.info as ClasseInfo;
      if (e.chaves && this.ehAgregado(c)) {
        const pl = this.planoDeAgregado(c, e.args, e.ini) as Extract<Plano, { k: 'agregado' }>;
        e.r = { k: 'agregado', campos: pl.campos };
        return { tipo: t, cat: 'pr' };
      }
      for (const a of e.args) if (a.k !== 'lista') this.expr(a as E);
      const fecha = e.args.length ? e.fim : e.fim;
      const f = this.escolherCtor(c, e.args as E[], fecha, e.ini, e.chaves, false);
      e.r = { k: 'ctor', f };
      return { tipo: t, cat: 'pr' };
    }
    if (t.k === 'std') {
      if (e.chaves) {
        const l: E = { k: 'lista', itens: e.args, ini: e.abre, fim: e.fim };
        this.listaPara(l, t, e.ini);
        (e as unknown as { lista: Expr }).lista = l;
      } else this.argsDeConstrucaoStd(t, e.args as E[], e.ini);
      e.r = { k: 'construirStd' };
      return { tipo: t, cat: 'pr' };
    }
    // `double(x)`, `int{}`
    if (e.args.length === 0) { e.r = { k: 'escalar' }; return { tipo: t, cat: 'pr' }; }
    if (e.args.length > 1) this.erro(e.abre, `expression list treated as compound expression in functional cast [-fpermissive]`);
    const i = this.expr(e.args[0] as E);
    if (e.chaves) this.estreitamento(e.args[0] as E, i, t);
    (e.args[0] as E).conv = t;
    if (!ehAritmetico(i.tipo) && !ehPonteiro(i.tipo) && !(ehAritmetico(t))) this.erro(e.ini, `invalid cast from type ‘${nomeDoTipo(i.tipo)}’ to type ‘${nomeDoTipo(t)}’`);
    e.r = { k: 'escalar' };
    return { tipo: t, cat: 'pr' };
  }

  novo(e: Extract<Expr, { k: 'new' }> & E): Info {
    this.usaLibstdcxx = true;
    const t = this.resolverTipo(tipoEscrito(e));
    if (e.n) {
      const n = this.expr(e.n as E);
      this.converterPara(e.n as E, n, SIZE_T, 'arg');
      if (t.k === 'classe') {
        const c = t.def.info as ClasseInfo;
        const f = this.escolherCtor(c, [], e.fim, e.ini, false, false);
        e.r = { k: 'ctor', f };
      }
      return { tipo: ptr(t), cat: 'pr' };
    }
    if (t.k === 'classe') {
      const c = t.def.info as ClasseInfo;
      const args = e.args ?? [];
      if (e.chaves && this.ehAgregado(c)) {
        const pl = this.planoDeAgregado(c, args, e.ini) as Extract<Plano, { k: 'agregado' }>;
        e.r = { k: 'agregado', campos: pl.campos };
        return { tipo: ptr(t), cat: 'pr' };
      }
      for (const a of args) if (a.k !== 'lista') this.expr(a as E);
      const f = this.escolherCtor(c, args as E[], e.fim, e.ini, !!e.chaves, false);
      e.r = { k: 'ctor', f };
      return { tipo: ptr(t), cat: 'pr' };
    }
    if (t.k === 'std') {
      if (e.args) this.argsDeConstrucaoStd(t, e.args as E[], e.ini);
      e.r = { k: 'construirStd' };
      return { tipo: ptr(t), cat: 'pr' };
    }
    if (e.args && e.args.length) {
      const i = this.expr(e.args[0] as E);
      this.converterPara(e.args[0] as E, i, t, 'init');
    }
    e.r = { k: 'escalar' };
    return { tipo: ptr(t), cat: 'pr' };
  }

  apagar(e: Extract<Expr, { k: 'delete' }> & E): Info {
    this.usaLibstdcxx = true;
    const i = this.expr(e.a as E);
    if (i.tipo.k !== 'ptr') this.erro(e.ini, `type ‘${nomeDoTipo(i.tipo)}’ argument given to ‘delete’, expected pointer`, { faixas: [this.faixa(e)] });
    const alvo = i.tipo.alvo;
    if (alvo.k === 'classe') {
      const c = alvo.def.info as ClasseInfo;
      if (c.dtor) this.usar(c.dtor, e.ini);
    }
    // o g++ segue o valor até o `new` de onde ele veio, e avisa do par trocado
    // numa passada mais tarde, depois de todas as funções
    const l = e.a.k === 'nome' && e.a.partes.length === 1 ? this.acharLocal(e.a.partes[0].nome) : undefined;
    if (l?.alocadoCom && l.alocadoCom.arr !== e.arr) {
      const p = e.a.ini, n = l.alocadoCom;
      // sem cabeçalho nenhum do C++, o `operator new` é o declarado pelo próprio compilador, com o tipo sem apelido
      const sz = this.temNew ? 'std::size_t' : 'long unsigned int';
      const quem = e.arr ? '‘void operator delete [](void*)’' : `‘void operator delete(void*, ${sz})’`;
      this.tardios.push({ arq: p.arq, lin: p.lin, col: p.col, larg: 1, tipo: 'warning', msg: `${quem} called on pointer returned from a mismatched allocation function [-Wmismatched-new-delete]`, contexto: this.contexto(), ...this.requerida() });
      this.tardios.push({ arq: n.p.arq, lin: n.p.lin, col: n.p.col, larg: Math.max(1, n.p.larg), tipo: 'note', msg: `returned from ${n.arr ? `‘void* operator new [](${sz})’` : `‘void* operator new(${sz})’`}`, contexto: this.contexto(), ...this.requerida() });
    }
    return { tipo: VOID, cat: 'pr' };
  }

  cast(e: Extract<Expr, { k: 'cast' }> & E): Info {
    const t = this.resolverTipo(e.para);
    const i = this.expr(e.a as E);
    const de = i.tipo;
    const ok = (ehAritmetico(t) && ehAritmetico(de)) || (t.k === 'ptr' && (de.k === 'ptr' || de.k === 'nullptr')) || (e.qual === 'c' && (ehPonteiro(t) || ehPonteiro(de))) || mesmoTipo(semConstTopo(t), semConstTopo(de)) || t.k === 'void';
    if (!ok) {
      if (e.qual === 'static') this.erro(e.ini, `invalid ‘static_cast’ from type ‘${nomeDoTipo(de)}’ to type ‘${nomeDoTipo(t)}’`, { faixas: [this.faixa(e)] });
      this.erro(e.ini, `invalid cast from type ‘${nomeDoTipo(de)}’ to type ‘${nomeDoTipo(t)}’`, { faixas: [this.faixa(e)] });
    }
    (e.a as E).conv = t;
    return { tipo: t, cat: t.k === 'ref' ? 'l' : 'pr' };
  }

  // ---------- lambdas ----------

  lambda(e: Extract<Expr, { k: 'lambda' }> & E): Info {
    const params = e.params.map((p, k) => ({ nome: p.nome, tipo: this.resolverTipo(p.tipo), p: p.p, slot: k }));
    if (params.some(p => p.tipo.k === 'auto' || (p.tipo.k === 'ref' && p.tipo.alvo.k === 'auto'))) throw new ForaDoSimulador('Lambda com parâmetro `auto` não faz parte do simulador: escreva o tipo de cada parâmetro.');
    const f: FuncInfo = {
      id: e.id, nome: '<lambda>', decl: { k: 'funcao', nome: '<lambda>', ret: e.ret ?? null, params: e.params, metodoConst: true, p: e.ini, arq: e.ini.arq, corpo: e.corpo, fechaParams: e.ini },
      def: { k: 'funcao', nome: '<lambda>', ret: e.ret ?? null, params: e.params, metodoConst: true, p: e.ini, arq: e.ini.arq, corpo: e.corpo, fechaParams: e.ini },
      ret: e.ret ? this.resolverTipo(e.ret) : AUTO, params, metodoConst: true, acesso: 'public', nLocais: params.length, arq: e.ini.arq, analisada: true,
    };
    this.lambdas.set(e.id, f);
    const antes = { la: this.lambdaAtual, f: this.f, esc: this.esc, ret: this.retornos, pend: this.pendentes };
    this.lambdaAtual = { f, fora: { esc: this.esc, f: this.f }, capturas: new Map(), explicitas: e.capturas };
    // as capturas escritas existem desde o começo
    for (const c of e.capturas) {
      if (c.padrao || c.esteThis) { if (c.esteThis) this.lambdaAtual.capturas.set('this', { nome: 'this', ref: false, de: { k: 'local', slot: -1 }, tipo: ptr(VOID) }); continue; }
      const l = this.acharLocal(c.nome);
      if (!l) { this.diag(c.p, 'error', `‘${c.nome}’ was not declared in this scope`); continue; }
      l.usado = true;
      this.lambdaAtual.capturas.set(c.nome, { nome: c.nome, ref: c.ref, de: { k: 'local', slot: l.slot }, tipo: c.ref ? ref(semRef(l.tipo)) : { ...semRef(l.tipo), constante: true } });
    }
    this.f = f;
    this.esc = { vars: new Map(), pai: null, ordem: [] };
    this.retornos = [];
    this.pendentes = [];
    try {
      for (const p of params) if (p.nome) this.esc.vars.set(p.nome, { nome: p.nome, tipo: p.tipo, p: p.p, slot: p.slot, usado: false, setado: false, param: true, trivial: true, ehRef: p.tipo.k === 'ref' });
      for (const s of e.corpo.corpo) this.comandoSeguro(s);
      if (f.ret.k === 'auto') f.ret = VOID;
      this.fechar();
    } finally {
      const caps = [...this.lambdaAtual.capturas.values()];
      this.diags.push(...this.pendentes);
      this.lambdaAtual = antes.la;
      this.f = antes.f;
      this.esc = antes.esc;
      this.retornos = antes.ret;
      this.pendentes = antes.pend;
      e.r = { k: 'lambda', f, capturas: caps };
    }
    return { tipo: { k: 'lambda', id: e.id, ret: f.ret, params: params.map(p => p.tipo) }, cat: 'pr' };
  }

  // ---------- constantes ----------

  /** O valor de uma expressão constante, para tamanho de arranjo e para os avisos que dependem dele. */
  constante(e: E): number | null {
    switch (e.k) {
      case 'int': return e.v;
      case 'chr': return e.v;
      case 'bool': return e.v ? 1 : 0;
      case 'un': { const a = this.constante(e.a as E); if (a === null) return null; return e.op === '-' ? -a : e.op === '+' ? a : e.op === '!' ? (a ? 0 : 1) : e.op === '~' ? ~a : null; }
      case 'bin': {
        const a = this.constante(e.a as E), b = this.constante(e.b as E);
        if (a === null || b === null) return null;
        switch (e.op) { case '+': return a + b; case '-': return a - b; case '*': return a * b; case '/': return b ? Math.trunc(a / b) : null; case '%': return b ? a % b : null; default: return null; }
      }
      case 'nome': {
        if (e.partes.length !== 1) return null;
        const l = this.acharLocal(e.partes[0].nome);
        const g = this.globaisPorNome.get(e.partes[0].nome);
        const v = l ? null : g?.v;
        if (l) {
          const d = this.declDoLocal(l);
          if (d && l.tipo.constante && ehInteiro(l.tipo) && d.forma === 'igual' && d.init) return this.constante(d.init as E);
          return null;
        }
        if (v && g!.tipo.constante && ehInteiro(g!.tipo) && v.forma === 'igual' && v.init) return this.constante(v.init as E);
        return null;
      }
      default: return null;
    }
  }

  declaracoes = new Map<number, VarDecl>();
  declDoLocal(l: Local): VarDecl | undefined { return this.declaracoes.get(l.slot + (this.f?.id ?? 0) * 100000); }

  declararLocal(nome: string, tipo: TipoCpp, p: Pedaco, decl?: VarDecl): Local {
    const l = super.declararLocal(nome, tipo, p, decl);
    if (decl) this.declaracoes.set(l.slot + (this.f?.id ?? 0) * 100000, decl);
    return l;
  }
}

// ---------- utilidades ----------

/** As notas do g++ que apontam a linha do cabeçalho onde a biblioteca declara o nome. */
const NOTAS_STD: Record<string, { arq: string; lin: number; col: number; linha: string; antes: string }> = {
  cout: { arq: '/usr/include/c++/13/iostream', lin: 63, col: 18, linha: '  extern ostream cout;          ///< Linked to standard output', antes: 'In file included from $ARQ:1:\n' },
  cin: { arq: '/usr/include/c++/13/iostream', lin: 62, col: 18, linha: '  extern istream cin;           ///< Linked to standard input', antes: 'In file included from $ARQ:1:\n' },
  cerr: { arq: '/usr/include/c++/13/iostream', lin: 64, col: 18, linha: '  extern ostream cerr;          ///< Linked to standard error (unbuffered)', antes: 'In file included from $ARQ:1:\n' },
  endl: { arq: '/usr/include/c++/13/ostream', lin: 735, col: 5, linha: '    endl(basic_ostream<_CharT, _Traits>& __os)', antes: 'In file included from /usr/include/c++/13/iostream:41:\n' },
};

/** A categoria do resultado de uma chamada: a referência é lugar, a `&&` é o lugar que pode ser roubado. */
export function catDe(t: TipoCpp): Cat { return t.k === 'ref' ? (t.rv ? 'x' : 'l') : 'pr'; }

export function semRef(t: TipoCpp): TipoCpp { return t.k === 'ref' ? t.alvo : t; }
export function semConstTopo(t: TipoCpp): TipoCpp { if (!t.constante) return t; const { constante: _c, ...r } = t as TipoCpp & { constante?: boolean }; void _c; return r as TipoCpp; }
export function decair(t: TipoCpp): TipoCpp { return t.k === 'array' ? ptr(t.elem) : t; }
export const ehTextoC = (t: TipoCpp) => (t.k === 'array' || t.k === 'ptr') && ((t.k === 'array' ? t.elem : t.alvo) as TipoCpp).k === 'int' && ((t.k === 'array' ? t.elem : t.alvo) as { nome: string }).nome === 'char';
export const ehClasseDoPrograma = (t: TipoCpp) => tirarRef(t).k === 'classe';
const ehEscalarOuSimples = (t: TipoCpp) => ehAritmetico(t) || ehPonteiro(t) || (t.k === 'std' && (t.nome === 'string' || t.nome === 'duration'));

function textoDoArg(i: Info): TipoCpp {
  if (i.tipo.k === 'array') return i.tipo;
  return i.cat === 'l' && i.tipo.k !== 'func' ? i.tipo : semConstTopo(i.tipo);
}

/** O texto de uma expressão como o g++ a reescreve nas mensagens. */
export function textoDe(e: Expr): string {
  switch (e.k) {
    case 'nome': return e.partes.map(x => x.nome).join('::');
    case 'int': return e.texto;
    case 'membro': return `${textoDe(e.a)}${e.seta ? '->' : '.'}${e.nome}`;
    case 'call': return `${textoDe(e.f)}(${e.args.map(textoDe).join(', ')})`;
    case 'un': return `${e.op}${textoDe(e.a)}`;
    case 'bin': return `(${textoDe(e.a)} ${e.op} ${textoDe(e.b)})`;
    case 'this': return 'this';
    case 'idx': return `${textoDe(e.a)}[${textoDe(e.i)}]`;
    default: return '...';
  }
}

function argsFim(args: Expr[]): Pedaco {
  const f = args[args.length - 1].fim;
  return { ...f, col: f.col + f.larg, larg: 1 };
}

/**
 * O desempate entre duas ligações de referência ao mesmo tipo: a `&&` ligada a
 * um temporário ganha da `const&`, e a `&` ligada a um lugar não constante
 * ganha da `const&`. É por ela que `total = total + v` escolhe a atribuição
 * por movimento, e não fica ambígua. Parâmetro por valor não entra: `f(T)` e
 * `f(const T&)` continuam empatados, como no C++.
 */
function rankDaReferencia(de: Info, para: TipoCpp): number | null {
  if (para.k !== 'ref') return null;
  if (para.rv) return 0;
  if (!para.alvo.constante) return 0;
  return de.cat === 'l' && !de.tipo.constante ? 1 : de.cat !== 'l' ? 1 : 0;
}

function comparar(a: { custos: number[]; modelo: boolean; refs?: (number | null)[] }, b: { custos: number[]; modelo: boolean; refs?: (number | null)[] }): number {
  let melhor = false, pior = false;
  for (let k = 0; k < a.custos.length; k++) {
    if (a.custos[k] < b.custos[k]) melhor = true;
    if (a.custos[k] > b.custos[k]) pior = true;
    const ra = a.refs?.[k], rb = b.refs?.[k];
    if (a.custos[k] === b.custos[k] && ra != null && rb != null) {
      if (ra < rb) melhor = true;
      if (ra > rb) pior = true;
    }
  }
  if (melhor && !pior) return -1;
  if (pior && !melhor) return 1;
  if (!melhor && !pior) {
    if (!a.modelo && b.modelo) return -1;
    if (a.modelo && !b.modelo) return 1;
  }
  return 0;
}

/** Casa o tipo do parâmetro (com os `T` do modelo) com o tipo do argumento, anotando o que cada `T` vale. */
function unificar(p: TipoCpp, a: Info, r: Map<string, TipoCpp>, e: Expr): string | null {
  void e;
  let alvo = p;
  let arg = a.tipo;
  if (alvo.k === 'ref') {
    alvo = alvo.alvo;
    if (alvo.constante) arg = semConstTopo(arg);
  } else {
    arg = decair(semConstTopo(arg));
    if (arg.k === 'ptr' && a.tipo.k === 'array') arg = ptr(a.tipo.elem);
  }
  return casar(semConstTopo(alvo), arg, r);
}

function casar(p: TipoCpp, a: TipoCpp, r: Map<string, TipoCpp>): string | null {
  if (p.k === 'tparam') {
    const ja = r.get(p.nome);
    if (ja && !mesmoTipo(ja, a)) return `deduced conflicting types for parameter ‘${p.nome}’ (‘${nomeDoTipo(ja)}’ and ‘${nomeDoTipo(a)}’)`;
    r.set(p.nome, semConstTopo(a));
    return null;
  }
  if (p.k === 'ptr' && a.k === 'ptr') return casar(semConstTopo(p.alvo), semConstTopo(a.alvo), r);
  if (p.k === 'std' && a.k === 'std' && p.nome === a.nome && p.args.length === a.args.length) {
    for (let k = 0; k < p.args.length; k++) { const m = casar(p.args[k], a.args[k], r); if (m) return m; }
    return null;
  }
  if (contemParam(p)) return `mismatched types ‘${nomeDoTipo(p)}’ and ‘${nomeDoTipo(a)}’`;
  return null;
}

function contemParam(t: TipoCpp): boolean {
  if (t.k === 'tparam') return true;
  if (t.k === 'ptr' || t.k === 'ref') return contemParam(t.alvo);
  if (t.k === 'std') return t.args.some(contemParam);
  return false;
}

/** A distância de edição, que é o que o g++ usa para sugerir um nome parecido. */
export function distancia(a: string, b: string): number {
  const m = a.length, n = b.length;
  const d: number[] = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = d[0];
    d[0] = i;
    for (let j = 1; j <= n; j++) {
      const t = d[j];
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = t;
    }
  }
  return d[n];
}

export { clonar };
export type { ParteDoNome };
