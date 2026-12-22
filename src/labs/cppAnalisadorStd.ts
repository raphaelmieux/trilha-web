import { ForaDoSimulador } from './cLexico';
import {
  type TipoCpp, VOID, BOOL, INT, LONG, CHAR, DOUBLE, SIZE_T, STRING, ptr, ref, tirarRef, ehInteiro, ehReal, ehAritmetico, mesmoTipo, nomeDoTipo,
} from './cppTipos';
import type { Expr, ArgDoModelo } from './cppSintaxe';
import { Analisador, elementoDe, semConstTopo, semRef, decair, ehTextoC, ehClasseDoPrograma, type Info, type Resolucao } from './cppAnalisadorExpr';
import { ErroSemantico, type ClasseInfo } from './cppAnalisador';

/**
 * A biblioteca padrão, do lado do analisador: o tipo de cada método de
 * `std::string`, `std::vector`, `std::map` e `std::set`, dos ponteiros
 * inteligentes, das funções do `<algorithm>`, do `<chrono>` e do
 * `<iostream>`. Quem os roda é `cppBiblioteca.ts`.
 *
 * É só o pedaço que a vereda ensina. O método que existe na biblioteca e não
 * está aqui não vira erro inventado: vira limite do simulador.
 */

type E = Expr & { tipo?: TipoCpp; cat?: 'l' | 'pr' | 'x'; r?: Resolucao; conv?: TipoCpp };
type Std = Extract<TipoCpp, { k: 'std' }>;

/** O apelido que o g++ escreve para o tamanho de cada contêiner, como em ‘std::vector<int>::size_type’. */
export function tamanhoDe(t: Std): TipoCpp {
  const nome = t.nome === 'string' ? 'std::__cxx11::basic_string<char>' : nomeDoTipo({ ...t, constante: false });
  return { k: 'int', nome: 'unsigned long', apelido: `${nome}::size_type` };
}

const NAO_CONST = new Set(['push_back', 'pop_back', 'emplace_back', 'insert', 'erase', 'clear', 'reserve', 'resize', 'append', 'reset', 'release', 'ignore']);

export class AnalisadorCpp extends Analisador {
  args(e: Extract<Expr, { k: 'call' }>): Info[] {
    return e.args.map(a => (a.k === 'lista' ? { tipo: VOID, cat: 'pr' as const } : this.expr(a as E)));
  }

  quantos(e: Extract<Expr, { k: 'call' }> & E, nome: string, min: number, max = min): void {
    if (e.args.length < min || e.args.length > max) {
      throw new ForaDoSimulador(`O simulador conhece ${nome} com ${min === max ? min : `${min} a ${max}`} argumento${max === 1 ? '' : 's'} (linha ${e.ini.lin}).`);
    }
  }

  override chamadaStd(e: Extract<Expr, { k: 'call' }> & E, nome: string, targs?: ArgDoModelo[]): Info {
    const ta = (targs ?? []).map(x => this.argDeTipo(x, e.ini));
    e.r = { k: 'chamadaStd', nome, targs: ta };
    if (nome === 'make_unique' || nome === 'make_shared') {
      this.usaLibstdcxx = true;
      if (!ta.length) throw new ForaDoSimulador(`${nome} precisa do tipo entre os sinais de menor e maior: ${nome}<int>(3).`);
      const t = ta[0];
      if (t.k === 'array') throw new ForaDoSimulador(`O simulador não conhece ${nome} de arranjo: use std::vector.`);
      if (t.k === 'classe') {
        const c = t.def.info as ClasseInfo;
        for (const a of e.args) if (a.k !== 'lista') this.expr(a as E);
        if (this.ehAgregado(c) && e.args.length) {
          const pl = this.planoDeAgregado(c, e.args, e.ini) as { campos: number[] };
          (e as unknown as { agregado: number[] }).agregado = pl.campos;
        } else {
          const f = this.escolherCtor(c, e.args as E[], e.abre, e.ini, false, false);
          (e as unknown as { ctor: unknown }).ctor = f;
        }
      } else if (t.k === 'std') {
        this.argsDeConstrucaoStd(t, e.args as E[], e.ini);
      } else if (e.args.length) {
        const i = this.expr(e.args[0] as E);
        this.converterPara(e.args[0] as E, i, t, 'init');
      }
      return { tipo: { k: 'std', nome: nome === 'make_unique' ? 'unique_ptr' : 'shared_ptr', args: [t] }, cat: 'pr' };
    }
    const is = this.args(e);
    const n = is.length;
    const t0 = is[0]?.tipo;
    switch (nome) {
      case 'move':
        this.quantos(e, 'std::move', 1);
        return { tipo: t0, cat: 'x' };
      case 'swap':
        this.quantos(e, 'std::swap', 2);
        if (is[0].cat !== 'l' || is[1].cat !== 'l' || !mesmoTipo(semConstTopo(t0), semConstTopo(is[1].tipo))) {
          this.erro(e.abre, `no matching function for call to ‘swap(${is.map(i => nomeDoTipo(i.tipo)).join(', ')})’`);
        }
        return { tipo: VOID, cat: 'pr' };
      case 'make_pair':
        this.quantos(e, 'std::make_pair', 2);
        return { tipo: { k: 'std', nome: 'pair', args: [decair(semConstTopo(t0)), decair(semConstTopo(is[1].tipo))].map(x => (ehTextoC(x) ? ptr({ ...CHAR, constante: true }) : x)) }, cat: 'pr' };
      case 'to_string':
        this.quantos(e, 'std::to_string', 1);
        if (!ehAritmetico(t0)) this.erro(e.abre, `no matching function for call to ‘to_string(${nomeDoTipo(t0)})’`);
        return { tipo: STRING, cat: 'pr' };
      case 'stoi': case 'stol': case 'stod':
        this.quantos(e, `std::${nome}`, 1);
        this.converterPara(e.args[0] as E, is[0], ref({ ...STRING, constante: true }), 'arg');
        return { tipo: nome === 'stod' ? DOUBLE : nome === 'stol' ? LONG : INT, cat: 'pr' };
      case 'max': case 'min': {
        if (n === 1 && e.args[0].k === 'lista') throw new ForaDoSimulador('O simulador não conhece std::max com lista entre chaves.');
        this.quantos(e, `std::${nome}`, 2, 3);
        const a = semConstTopo(t0), b = semConstTopo(is[1].tipo);
        if (!mesmoTipo(a, b)) {
          this.diag(e.abre, 'error', `no matching function for call to ‘${nome}(${nomeDoTipo(textoDoArg(is[0]))}, ${nomeDoTipo(textoDoArg(is[1]))})’`, { faixas: [this.faixa(e)] });
          this.diags.push({ arq: e.abre.arq, lin: e.abre.lin, col: e.abre.col, larg: 1, tipo: 'note', msg: '', semLinha: true, contexto: this.contexto(), antes: `[simulador] O g++ explica depois, com várias notas, que std::${nome} pede os dois argumentos do mesmo tipo; elas foram cortadas aqui.\n` });
          throw new ErroSemantico();
        }
        return { tipo: { ...a, constante: true }, cat: is[0].cat === 'l' && is[1].cat === 'l' ? 'l' : 'pr' };
      }
      case 'sort': case 'reverse': case 'fill': case 'iota': {
        this.quantos(e, `std::${nome}`, 2, 3);
        this.iteradores(e, is);
        if (nome === 'sort' && n === 2) this.temMenor(e, this.elementoDoIteradorDe(is[0].tipo));
        if (nome === 'sort' && n === 3) this.comparador(e, is[2], this.elementoDoIteradorDe(is[0].tipo));
        if ((nome === 'fill' || nome === 'iota') && n === 3) this.converterPara(e.args[2] as E, is[2], this.elementoDoIteradorDe(is[0].tipo), 'arg');
        return { tipo: VOID, cat: 'pr' };
      }
      case 'find': case 'lower_bound':
        this.quantos(e, `std::${nome}`, 3);
        this.iteradores(e, is);
        return { tipo: semConstTopo(is[0].tipo), cat: 'pr' };
      case 'max_element': case 'min_element':
        this.quantos(e, `std::${nome}`, 2, 3);
        this.iteradores(e, is);
        if (n === 3) this.comparador(e, is[2], this.elementoDoIteradorDe(is[0].tipo));
        else this.temMenor(e, this.elementoDoIteradorDe(is[0].tipo));
        return { tipo: semConstTopo(is[0].tipo), cat: 'pr' };
      case 'binary_search':
        this.quantos(e, 'std::binary_search', 3);
        this.iteradores(e, is);
        return { tipo: BOOL, cat: 'pr' };
      case 'count': case 'distance':
        this.quantos(e, `std::${nome}`, nome === 'count' ? 3 : 2);
        this.iteradores(e, is);
        return { tipo: { k: 'int', nome: 'long', apelido: 'std::ptrdiff_t' }, cat: 'pr' };
      case 'accumulate':
        this.quantos(e, 'std::accumulate', 3);
        this.iteradores(e, is);
        return { tipo: decair(semConstTopo(is[2].tipo)), cat: 'pr' };
      case 'begin': case 'end':
        this.quantos(e, `std::${nome}`, 1);
        return { tipo: this.iteradorDe(t0), cat: 'pr' };
      case 'size':
        this.quantos(e, 'std::size', 1);
        return { tipo: SIZE_T, cat: 'pr' };
      case 'getline': {
        this.quantos(e, 'std::getline', 2, 3);
        if (!(t0.k === 'std' && t0.nome === 'istream') || !(is[1].tipo.k === 'std' && is[1].tipo.nome === 'string') || is[1].cat !== 'l') {
          this.erro(e.abre, `no matching function for call to ‘getline(${is.map(i => nomeDoTipo(i.tipo)).join(', ')})’`);
        }
        this.marcarEscrita(e.args[1] as E);
        return { tipo: t0, cat: 'l' };
      }
      case 'abs': case 'fabs':
        this.quantos(e, nome, 1);
        if (nome === 'abs' && ehInteiro(t0)) return { tipo: INT, cat: 'pr' };
        (e.args[0] as E).conv = DOUBLE;
        return { tipo: DOUBLE, cat: 'pr' };
      case 'sqrt': case 'floor': case 'ceil': case 'round':
        this.quantos(e, nome, 1);
        if (!ehAritmetico(t0)) this.erro(e.abre, `no matching function for call to ‘${nome}(${nomeDoTipo(t0)})’`);
        (e.args[0] as E).conv = DOUBLE;
        return { tipo: DOUBLE, cat: 'pr' };
      case 'pow':
        this.quantos(e, 'pow', 2);
        (e.args[0] as E).conv = DOUBLE; (e.args[1] as E).conv = DOUBLE;
        return { tipo: DOUBLE, cat: 'pr' };
      case 'rand': this.quantos(e, 'rand', 0); return { tipo: INT, cat: 'pr' };
      case 'srand': this.quantos(e, 'srand', 1); (e.args[0] as E).conv = { k: 'int', nome: 'unsigned int' }; return { tipo: VOID, cat: 'pr' };
      case 'time': this.quantos(e, 'time', 1); return { tipo: { k: 'int', nome: 'long', apelido: 'time_t' }, cat: 'pr' };
      case 'exit': this.quantos(e, 'exit', 1); (e.args[0] as E).conv = INT; return { tipo: VOID, cat: 'pr' };
      case 'tolower': case 'toupper': case 'isdigit': case 'isalpha': case 'isspace':
        this.quantos(e, nome, 1);
        (e.args[0] as E).conv = INT;
        return { tipo: INT, cat: 'pr' };
      case 'setw': case 'setprecision':
        this.quantos(e, `std::${nome}`, 1);
        (e.args[0] as E).conv = INT;
        return { tipo: { k: 'std', nome: 'ostream', args: [], sub: 'manip' } as TipoCpp, cat: 'pr' };
      case 'chrono::steady_clock::now': case 'chrono::high_resolution_clock::now': case 'chrono::system_clock::now':
        this.quantos(e, nome, 0);
        return { tipo: { k: 'std', nome: 'time_point', args: [] }, cat: 'pr' };
      case 'chrono::duration_cast': {
        this.quantos(e, 'std::chrono::duration_cast', 1);
        if (!ta.length || ta[0].k !== 'std' || ta[0].nome !== 'duration') throw new ForaDoSimulador('duration_cast precisa da unidade: duration_cast<std::chrono::milliseconds>(fim - inicio).');
        if (!(t0.k === 'std' && t0.nome === 'duration')) this.erro(e.abre, `no matching function for call to ‘duration_cast<${nomeDoTipo(ta[0])}>(${nomeDoTipo(t0)})’`);
        return { tipo: ta[0], cat: 'pr' };
      }
    }
    throw new ForaDoSimulador(`A função std::${nome} não faz parte do simulador de C++.`);
  }

  iteradorDe(t: TipoCpp): TipoCpp {
    const u = tirarRef(t);
    if (u.k === 'std' && (u.nome === 'vector' || u.nome === 'string' || u.nome === 'map' || u.nome === 'set')) {
      return { k: 'std', nome: 'iterador', args: [semConstTopo(u)], sub: u.constante ? 'const_iterator' : 'iterator' };
    }
    if (u.k === 'array') return ptr(u.elem);
    throw new ForaDoSimulador(`O simulador não sabe andar por ${nomeDoTipo(u)} com begin e end.`);
  }

  elementoDoIteradorDe(t: TipoCpp): TipoCpp {
    if (t.k === 'ptr') return t.alvo;
    if (t.k === 'std' && t.nome === 'iterador') return semConstTopo(this.elementoDoIterador(t));
    return INT;
  }

  iteradores(e: Extract<Expr, { k: 'call' }>, is: Info[]): void {
    const a = is[0]?.tipo, b = is[1]?.tipo;
    const ok = (t: TipoCpp | undefined) => !!t && ((t.k === 'std' && t.nome === 'iterador') || t.k === 'ptr' || t.k === 'array');
    if (!ok(a) || !ok(b)) {
      const nome = (e.f as { partes?: { nome: string }[] }).partes?.map(x => x.nome).join('::') ?? '';
      this.erro(e.abre, `no matching function for call to ‘${nome.replace(/^std::/, '')}(${is.map(i => nomeDoTipo(textoDoArg(i))).join(', ')})’`);
    }
  }

  /** Ordenar sem comparador pede `operator<` no elemento — a classe do programa precisa escrevê-lo. */
  temMenor(e: Extract<Expr, { k: 'call' }>, el: TipoCpp): void {
    if (ehAritmetico(el) || (el.k === 'std' && (el.nome === 'string' || el.nome === 'pair'))) return;
    if (el.k === 'classe') {
      const c = el.def.info as ClasseInfo;
      const temMetodo = (c.metodos.get('operator<') ?? []).length > 0;
      const temLivre = (this.funcoes.get('operator<') ?? []).some(f => f.params.length === 2 && tirarRef(f.params[0].tipo).k === 'classe' && (tirarRef(f.params[0].tipo) as { def: unknown }).def === el.def) || c.amigas.some(f => f.nome === 'operator<');
      if (temMetodo || temLivre) {
        const f = [...(c.metodos.get('operator<') ?? []), ...(this.funcoes.get('operator<') ?? []), ...c.amigas.filter(x => x.nome === 'operator<')][0];
        (e as unknown as { menor: unknown }).menor = f;
        this.usar(f, e.abre);
        return;
      }
    }
    throw new ForaDoSimulador(`Ordenar ${nomeDoTipo(el)} pede um operator< para o tipo, ou um comparador como terceiro argumento: o g++ escreveria aqui dezenas de linhas de dentro da biblioteca.`);
  }

  comparador(e: Extract<Expr, { k: 'call' }>, i: Info, el: TipoCpp): void {
    void e; void el;
    if (i.tipo.k === 'lambda' || i.tipo.k === 'func' || i.tipo.k === 'ptr') return;
    throw new ForaDoSimulador('O comparador de std::sort precisa ser um lambda ou uma função.');
  }

  override metodoStd(e: Extract<Expr, { k: 'call' }> & E, m: Extract<Expr, { k: 'membro' }> & E, t: Std, a: Info): Info {
    const nome = m.nome;
    e.r = { k: 'chamadaStd', nome: `${t.nome}.${nome}`, obj: m.a, seta: m.seta };
    if (t.constante && NAO_CONST.has(nome)) {
      this.erro(e.abre, `passing ‘${nomeDoTipo(t)}’ as ‘this’ argument discards qualifiers [-fpermissive]`, { faixas: [this.faixa(e)] });
    }
    const viaSmart = (m as unknown as { viaSmart?: boolean }).viaSmart;
    void viaSmart;
    void a;
    const is = this.args(e);
    const n = is.length;
    const el = t.args[0];
    const conv = (k: number, para: TipoCpp) => this.converterPara(e.args[k] as E, is[k], para, 'arg');
    const fora = (): never => { throw new ForaDoSimulador(`O método ${nome} de ${nomeDoTipo(semConstTopo(t))} não faz parte do simulador.`); };
    switch (t.nome) {
      case 'string':
        switch (nome) {
          case 'size': case 'length': case 'capacity': this.quantos(e, nome, 0); return { tipo: tamanhoDe(t), cat: 'pr' };
          case 'reserve': this.quantos(e, nome, 1); conv(0, SIZE_T); return { tipo: VOID, cat: 'pr' };
          case 'empty': this.quantos(e, nome, 0); return { tipo: BOOL, cat: 'pr' };
          case 'substr': this.quantos(e, nome, 1, 2); conv(0, SIZE_T); if (n > 1) conv(1, SIZE_T); return { tipo: STRING, cat: 'pr' };
          case 'find': case 'rfind':
            this.quantos(e, nome, 1, 2);
            if (!(ehTextoC(is[0].tipo) || (is[0].tipo.k === 'std' && is[0].tipo.nome === 'string') || (is[0].tipo.k === 'int' && is[0].tipo.nome === 'char'))) fora();
            if (n > 1) conv(1, SIZE_T);
            return { tipo: tamanhoDe(t), cat: 'pr' };
          case 'append': this.quantos(e, nome, 1); conv(0, STRING); return { tipo: semConstTopo(t), cat: 'l' };
          case 'push_back': this.quantos(e, nome, 1); conv(0, CHAR); return { tipo: VOID, cat: 'pr' };
          case 'pop_back': case 'clear': this.quantos(e, nome, 0); return { tipo: VOID, cat: 'pr' };
          case 'c_str': case 'data': this.quantos(e, nome, 0); return { tipo: ptr({ ...CHAR, constante: true }), cat: 'pr' };
          case 'at': this.quantos(e, nome, 1); conv(0, SIZE_T); return { tipo: elementoDe(t), cat: 'l' };
          case 'back': case 'front': this.quantos(e, nome, 0); return { tipo: elementoDe(t), cat: 'l' };
          case 'begin': case 'end': this.quantos(e, nome, 0); return { tipo: this.iteradorDe(t), cat: 'pr' };
        }
        return fora();
      case 'vector':
        switch (nome) {
          case 'push_back': this.quantos(e, nome, 1); if (e.args[0].k === 'lista') this.listaPara(e.args[0] as E, el, e.args[0].ini); else conv(0, el); return { tipo: VOID, cat: 'pr' };
          case 'emplace_back': {
            if (el.k === 'classe') {
              const c = el.def.info as ClasseInfo;
              (e as unknown as { ctor: unknown }).ctor = this.escolherCtor(c, e.args as E[], e.abre, e.ini, false, false);
            } else if (el.k === 'std') this.argsDeConstrucaoStd(el, e.args as E[], e.ini);
            else if (n === 1) conv(0, el);
            return { tipo: VOID, cat: 'pr' };
          }
          case 'pop_back': case 'clear': this.quantos(e, nome, 0); return { tipo: VOID, cat: 'pr' };
          case 'size': case 'capacity': this.quantos(e, nome, 0); return { tipo: tamanhoDe(t), cat: 'pr' };
          case 'empty': this.quantos(e, nome, 0); return { tipo: BOOL, cat: 'pr' };
          case 'at': this.quantos(e, nome, 1); conv(0, SIZE_T); return { tipo: elementoDe(t), cat: 'l' };
          case 'back': case 'front': this.quantos(e, nome, 0); return { tipo: elementoDe(t), cat: 'l' };
          case 'begin': case 'end': case 'cbegin': case 'cend': this.quantos(e, nome, 0); return { tipo: this.iteradorDe(nome.startsWith('c') ? { ...t, constante: true } : t), cat: 'pr' };
          case 'reserve': this.quantos(e, nome, 1); conv(0, SIZE_T); return { tipo: VOID, cat: 'pr' };
          case 'resize': this.quantos(e, nome, 1, 2); conv(0, SIZE_T); if (n > 1) conv(1, el); return { tipo: VOID, cat: 'pr' };
          case 'data': this.quantos(e, nome, 0); return { tipo: ptr(t.constante ? { ...el, constante: true } : el), cat: 'pr' };
          case 'erase': {
            this.quantos(e, nome, 1, 2);
            if (!(is[0].tipo.k === 'std' && is[0].tipo.nome === 'iterador')) fora();
            return { tipo: semConstTopo(is[0].tipo), cat: 'pr' };
          }
          case 'insert': {
            this.quantos(e, nome, 2);
            if (!(is[0].tipo.k === 'std' && is[0].tipo.nome === 'iterador')) fora();
            conv(1, el);
            return { tipo: semConstTopo(is[0].tipo), cat: 'pr' };
          }
        }
        return fora();
      case 'map': case 'set': {
        const chave = t.args[0];
        switch (nome) {
          case 'size': this.quantos(e, nome, 0); return { tipo: tamanhoDe(t), cat: 'pr' };
          case 'empty': this.quantos(e, nome, 0); return { tipo: BOOL, cat: 'pr' };
          case 'clear': this.quantos(e, nome, 0); return { tipo: VOID, cat: 'pr' };
          case 'count': this.quantos(e, nome, 1); conv(0, chave); return { tipo: tamanhoDe(t), cat: 'pr' };
          case 'find': this.quantos(e, nome, 1); conv(0, chave); return { tipo: this.iteradorDe(t), cat: 'pr' };
          case 'erase': this.quantos(e, nome, 1); if (is[0].tipo.k === 'std' && is[0].tipo.nome === 'iterador') return { tipo: VOID, cat: 'pr' }; conv(0, chave); return { tipo: tamanhoDe(t), cat: 'pr' };
          case 'begin': case 'end': this.quantos(e, nome, 0); return { tipo: this.iteradorDe(t), cat: 'pr' };
          case 'at':
            if (t.nome !== 'map') return fora();
            this.quantos(e, nome, 1); conv(0, chave); return { tipo: elementoDe(t), cat: 'l' };
          case 'insert': {
            this.quantos(e, nome, 1);
            if (t.nome === 'set') conv(0, chave);
            else if (e.args[0].k === 'lista') this.listaPara(e.args[0] as E, { k: 'std', nome: 'pair', args: t.args }, e.args[0].ini);
            else if (!(is[0].tipo.k === 'std' && is[0].tipo.nome === 'pair')) fora();
            return { tipo: { k: 'std', nome: 'pair', args: [this.iteradorDe(t), BOOL] }, cat: 'pr' };
          }
        }
        return fora();
      }
      case 'unique_ptr': case 'shared_ptr':
        switch (nome) {
          case 'get': this.quantos(e, nome, 0); return { tipo: ptr(el), cat: 'pr' };
          case 'release':
            if (t.nome !== 'unique_ptr') return fora();
            this.quantos(e, nome, 0); return { tipo: ptr(el), cat: 'pr' };
          case 'reset': this.quantos(e, nome, 0, 1); if (n && !(is[0].tipo.k === 'ptr' || is[0].tipo.k === 'nullptr')) fora(); return { tipo: VOID, cat: 'pr' };
          case 'use_count':
            if (t.nome !== 'shared_ptr') return fora();
            this.quantos(e, nome, 0); return { tipo: LONG, cat: 'pr' };
        }
        return fora();
      case 'duration':
        if (nome === 'count') { this.quantos(e, nome, 0); return { tipo: t.args[0]?.k === 'double' ? DOUBLE : LONG, cat: 'pr' }; }
        return fora();
      case 'excecao':
        if (nome === 'what') { this.quantos(e, nome, 0); return { tipo: ptr({ ...CHAR, constante: true }), cat: 'pr' }; }
        return fora();
      case 'istream':
        switch (nome) {
          case 'ignore': this.quantos(e, nome, 0, 2); if (n) conv(0, LONG); if (n > 1) conv(1, INT); return { tipo: t, cat: 'l' };
          case 'fail': case 'eof': case 'good': this.quantos(e, nome, 0); return { tipo: BOOL, cat: 'pr' };
          case 'clear': this.quantos(e, nome, 0); return { tipo: VOID, cat: 'pr' };
        }
        if (t.sub === 'ifstream') switch (nome) {
          case 'is_open': this.quantos(e, nome, 0); return { tipo: BOOL, cat: 'pr' };
          case 'close': this.quantos(e, nome, 0); return { tipo: VOID, cat: 'pr' };
          case 'open': this.quantos(e, nome, 1); if (!ehTextoC((e.args[0] as E).tipo!)) conv(0, STRING); return { tipo: VOID, cat: 'pr' };
        }
        return fora();
      case 'ostream':
        if (nome === 'flush') { this.quantos(e, nome, 0); return { tipo: t, cat: 'l' }; }
        return fora();
    }
    return fora();
  }
}

function textoDoArg(i: Info): TipoCpp {
  if (i.tipo.k === 'array') return i.tipo;
  return i.cat === 'l' ? i.tipo : semConstTopo(i.tipo);
}

export { semRef, ehClasseDoPrograma, ehReal };
