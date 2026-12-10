import type {
  ArquivoJava, DeclTipo, Expr, Instr, Bloco, TipoEscrito, Metodo as MetodoDecl, Construtor as ConstrutorDecl,
  Declarador, CasoDeSwitch, MembroDeTipo, ParamLambda,
} from './javaSintaxe';
import {
  type Tipo, type Classe, type Campo, type Metodo, type Prim, type Substituicao,
  INT, LONG, DOUBLE, FLOAT, BOOLEAN, CHAR, VOID, NULO, ERRO, prim, ehPrim, ehNumerico, ehInteiro,
  nomeDoTipo, nomeDaClasse, tipoDaClasse, substituir, substituicaoDe, comoSuper, ehSubtipo, mesmoTipo,
  atribuivel, cabeNoParametro, promover, castAceito, semCaixa, caixaDe, primDaCaixa, novaVar,
  registrarObject, registrarCaixas, objeto, apagar, assinaturaFuncional, ehSubclasse, alarga,
} from './javaTipos';
import { analisarFluxo } from './javaFluxo';

/**
 * O `javac` da plataforma: confere os tipos e escreve as mensagens que o
 * compilador de verdade escreve, em inglês — o `javac` não tem tradução
 * para o português.
 *
 * As fases são as dele, e a ordem importa. A conferência de tipos anda
 * classe por classe; a classe que teve erro de tipo **não passa** pela
 * análise de fluxo, então o "missing return statement" e o "unreported
 * exception" dela só aparecem depois que os erros de tipo saem. A análise de
 * fluxo tem três passadas, nesta ordem: o que é alcançável, o que foi
 * atribuído, e as exceções verificadas.
 *
 * Além das mensagens, o analisador deixa anotado o que o executor precisa:
 * o tipo de cada expressão, o símbolo de cada nome, o método escolhido em
 * cada chamada e a conversão que cada valor sofre ao entrar num lugar.
 */

export interface Problema {
  arquivo: string;
  pos: number;
  mensagem: string;
}

export interface Local {
  nome: string;
  t: Tipo;
  final: boolean;
  /** Nasceu com valor: a declaração com `=`, o parâmetro, a variável do `for` e do `catch`. */
  temInicial: boolean;
  pos: number;
  id: number;
  param: boolean;
  /** Onde foi declarado: para a mensagem "already defined in method main(String[])". */
  dono: string;
}

export type Simbolo =
  | { k: 'local'; l: Local }
  | { k: 'campo'; f: Campo; estatico: boolean; externa: Classe | null }
  | { k: 'classe'; c: Classe }
  | { k: 'pacote'; nome: string }
  | { k: 'comprimento' };

export interface InfoChamada {
  m: Metodo;
  /** Os argumentos a mais foram empacotados num vetor. */
  varargs: boolean;
  /** `super.f()`: sem despacho virtual. */
  doSuper: boolean;
  /** Chamada sem alvo escrito, de método de instância: o `this` (ou o da classe de fora). */
  thisDe: Classe | null;
  subst: Substituicao;
  /** Os tipos dos parâmetros já substituídos, para converter os argumentos. */
  params: Tipo[];
  ret: Tipo;
}

export interface InfoLambda {
  alvo: Tipo;
  m: Metodo;
  params: Local[];
  ret: Tipo;
}

export interface InfoRef {
  alvo: Tipo;
  funcional: Metodo;
  params: Tipo[];
  ret: Tipo;
  m: Metodo | null;
  modo: 'estatico' | 'ligado' | 'livre' | 'construtor' | 'vetor' | 'super';
  c: Classe | null;
}

export interface Analise {
  classes: Map<string, Classe>;
  doUsuario: Classe[];
  arquivos: ArquivoJava[];
  tipos: Map<Expr, Tipo>;
  simbolos: Map<Expr, Simbolo>;
  chamadas: Map<Expr, InfoChamada>;
  conversoes: Map<Expr, Tipo>;
  locais: Map<object, Local>;
  lambdas: Map<Expr, InfoLambda>;
  refs: Map<Expr, InfoRef>;
  classeDe: Map<DeclTipo, Classe>;
  metodoDe: Map<MetodoDecl | ConstrutorDecl, Metodo>;
  anonimas: Map<Expr, Classe>;
  /** O `case` de enum escrito só com o nome da constante. */
  constantesDeCase: Map<Expr, Campo>;
  problemas: Problema[];
  /** O "Note: Some messages have been simplified", que vem quando alguma mensagem foi simplificada. */
  simplificada: boolean;
  campoDe: Map<Declarador, Campo>;
  /** Os tipos de cada `catch`, um por alternativa do multi-catch. */
  tiposDoCatch: Map<object, Tipo[]>;
  /** O tipo escrito no `instanceof`, que o `java` confere em tempo de execução. */
  tiposDoInstanceof: Map<Expr, Tipo>;
}

class ErroDeTipo extends Error {}

/* ── Escopo ───────────────────────────────────────────────────────────── */

class Escopo {
  nomes = new Map<string, Local>();
  constructor(public pai: Escopo | null) {}
  achar(n: string): Local | null {
    return this.nomes.get(n) ?? this.pai?.achar(n) ?? null;
  }
}

interface Ctx {
  arquivo: ArquivoJava;
  classe: Classe;
  /** A assinatura do método, para "is already defined in method main(String[])". */
  dono: string;
  metodo: Metodo | null;
  estatico: boolean;
  construtor: boolean;
  escopo: Escopo;
  ret: Tipo | null;
  /** Dentro de lambda de corpo de bloco sem tipo de volta conhecido: os tipos dos `return`. */
  retsDeLambda: Tipo[] | null;
  vars: Map<string, Tipo>;
  lacos: number;
  switches: number;
  /** Dentro de uma expressão `switch`: o `yield` vale. */
  yieldTipos: Tipo[] | null;
  /** Os locais da lambda de fora: os de fora dela precisam ser efetivamente finais. */
  fronteira: Escopo | null;
  /** O que a fronteira separa: a mensagem da captura muda entre lambda e classe interna. */
  capturaEm: 'lambda' | 'classe';
}

let proximoLocal = 1;

/* ── Os pacotes que todo arquivo vê ───────────────────────────────────── */

const JAVA_LANG = 'java.lang';

export function analisarJava(arquivos: ArquivoJava[], bibliotecas: ArquivoJava[]): Analise {
  return new Analisador(arquivos, bibliotecas).rodar();
}

class Analisador {
  a: Analise;
  porPacote = new Map<string, Map<string, Classe>>();
  /** Os erros da conferência, por classe de topo, na ordem em que saem. */
  erros: Problema[] = [];
  classeAtual: Classe | null = null;
  pacotes = new Set<string>();

  constructor(public arquivos: ArquivoJava[], public bibliotecas: ArquivoJava[]) {
    this.a = {
      classes: new Map(), doUsuario: [], arquivos, tipos: new Map(), simbolos: new Map(), chamadas: new Map(),
      conversoes: new Map(), locais: new Map(), lambdas: new Map(), refs: new Map(), classeDe: new Map(),
      metodoDe: new Map(), anonimas: new Map(), constantesDeCase: new Map(), problemas: [], simplificada: false, campoDe: new Map(), tiposDoCatch: new Map(), tiposDoInstanceof: new Map(),
    };
  }

  rodar(): Analise {
    const todos = [...this.bibliotecas, ...this.arquivos];
    for (const f of todos) {
      const pac = f.pacote ?? '';
      for (let p = pac; p; p = p.includes('.') ? p.slice(0, p.lastIndexOf('.')) : '') this.pacotes.add(p);
      for (const d of f.tipos) this.registrar(d, f, null);
    }
    const obj = this.a.classes.get('java.lang.Object');
    if (!obj) throw new Error('biblioteca sem Object');
    registrarObject(obj);
    registrarCaixas(new Map(['Integer', 'Long', 'Double', 'Float', 'Boolean', 'Character', 'Byte', 'Short'].map(n => [n, this.a.classes.get(`java.lang.${n}`)!])));
    const todas = [...this.a.classes.values()];
    for (const c of todas) this.cabecalho(c);
    for (const c of todas) this.membros(c);
    /* A biblioteca é conferida também — um erro nela é defeito do simulador. */
    for (const c of todas.filter(x => x.biblioteca && !x.externa)) this.corpos(c);
    const errosDaBiblioteca = this.erros.splice(0);
    if (errosDaBiblioteca.length) {
      throw new Error(`A biblioteca do simulador de Java tem erro: ${errosDaBiblioteca.map(e => `${e.arquivo}@${e.pos}: ${e.mensagem}`).join(' | ')}`);
    }
    /* Os `import` são conferidos antes de qualquer classe, de todos os arquivos: é a ordem do `javac`. */
    const comImportRuim = new Set<ArquivoJava>();
    for (const f of this.arquivos) {
      const antes = this.a.problemas.length;
      this.conferirImports(f);
      if (this.a.problemas.length > antes) comImportRuim.add(f);
    }
    for (const f of this.arquivos) {
      for (const d of f.tipos) {
        const c = this.a.classeDe.get(d)!;
        this.erros = [];
        this.conferirClasse(c);
        this.corpos(c);
        const attr = this.erros;
        this.a.problemas.push(...attr);
        if (!attr.length && !comImportRuim.has(f)) this.a.problemas.push(...analisarFluxo(this, c));
      }
    }
    return this.a;
  }

  /**
   * O `import` de um pacote que não existe é o erro que a CC-BE003 mostra
   * quando a dependência sai do `pom.xml`: `package org.sqlite does not
   * exist`, apontado no último ponto do nome, como o `javac` aponta.
   */
  conferirImports(f: ArquivoJava) {
    for (const imp of f.imports) {
      if (imp.estatico) continue;
      const ponto = imp.pos + f.fonte.slice(imp.pos, imp.fim).lastIndexOf('.');
      if (imp.todos) {
        if (!this.pacotes.has(imp.nome) && !this.porQualificado(imp.nome)) {
          this.a.problemas.push({ arquivo: f.nome, pos: ponto, mensagem: `package ${imp.nome} does not exist` });
        }
        continue;
      }
      if (this.porQualificado(imp.nome)) continue;
      const pac = imp.nome.slice(0, imp.nome.lastIndexOf('.'));
      const simples = imp.nome.slice(imp.nome.lastIndexOf('.') + 1);
      const mensagem = this.pacotes.has(pac) || this.porQualificado(pac)
        ? `cannot find symbol\n  symbol:   class ${simples}\n  location: ${this.porQualificado(pac) ? 'class' : 'package'} ${pac}`
        : `package ${pac} does not exist`;
      this.a.problemas.push({ arquivo: f.nome, pos: ponto, mensagem });
    }
  }

  erro(c: Classe | null, pos: number, mensagem: string, arquivo?: string) {
    const nome = arquivo ?? c?.arquivo?.nome ?? '';
    if (this.erros.some(e => e.pos === pos && e.mensagem === mensagem && e.arquivo === nome)) return;
    this.erros.push({ arquivo: nome, pos, mensagem });
  }

  /* ── Registro ──────────────────────────────────────────────────────── */

  registrar(d: DeclTipo, f: ArquivoJava, externa: Classe | null): Classe {
    const pacote = f.pacote ?? '';
    const qualificado = externa ? `${externa.qualificado}.${d.nome}` : pacote ? `${pacote}.${d.nome}` : d.nome;
    const c: Classe = {
      nome: d.nome, qualificado, pacote, tipo: d.tipo, genericos: [], mae: null, interfaces: [], campos: new Map(), metodos: [],
      construtores: [], mods: new Set(d.mods), decl: d, arquivo: f, biblioteca: f.biblioteca, externa, internas: new Map(),
      constantes: d.constantes.map(x => x.nome), binario: externa ? `${externa.binario}$${d.nome}` : qualificado,
    };
    /* Os genéricos nascem antes de qualquer cabeçalho: a classe de cima pode citar a de baixo com argumento. */
    c.genericos = d.genericos.map(g => novaVar(g.nome));
    if (d.tipo === 'interface') c.mods.add('abstract');
    if (d.tipo === 'record' || d.tipo === 'enum') c.mods.add('final');
    /* Classe dentro de interface é estática, e o registro e o enum internos também. */
    if (externa && (externa.tipo === 'interface' || d.tipo !== 'class')) c.mods.add('static');
    this.a.classeDe.set(d, c);
    if (!this.a.classes.has(qualificado)) this.a.classes.set(qualificado, c);
    if (!externa) {
      let m = this.porPacote.get(pacote);
      if (!m) this.porPacote.set(pacote, (m = new Map()));
      if (!m.has(d.nome)) m.set(d.nome, c);
      if (!f.biblioteca) this.a.doUsuario.push(c);
    } else externa.internas.set(d.nome, c);
    for (const m of d.membros) if (m.k === 'tipo') this.registrar(m, f, c);
    return c;
  }

  /* ── Tipos escritos ────────────────────────────────────────────────── */

  /** Acha um tipo pelo nome simples, a partir de uma classe e de um arquivo. */
  acharClasse(nome: string, f: ArquivoJava, c: Classe | null): Classe | null {
    for (let k = c; k; k = k.externa) {
      const r = this.internaHerdada(k, nome);
      if (r) return r;
    }
    const pac = f.pacote ?? '';
    for (const imp of f.imports) {
      if (!imp.todos && !imp.estatico && imp.nome.endsWith(`.${nome}`)) {
        const r = this.porQualificado(imp.nome);
        if (r) return r;
      }
    }
    const doPacote = this.porPacote.get(pac)?.get(nome);
    if (doPacote) return doPacote;
    const lang = this.porPacote.get(JAVA_LANG)?.get(nome);
    if (lang) return lang;
    for (const imp of f.imports) {
      if (imp.todos && !imp.estatico) {
        const r = this.porPacote.get(imp.nome)?.get(nome) ?? this.porQualificado(`${imp.nome}.${nome}`);
        if (r) return r;
      }
    }
    return null;
  }

  internaHerdada(c: Classe, nome: string, vistos = new Set<Classe>()): Classe | null {
    if (vistos.has(c)) return null;
    vistos.add(c);
    const r = c.internas.get(nome);
    if (r) return r;
    for (const s of [c.mae, ...c.interfaces]) {
      if (s?.k === 'classe') {
        const x = this.internaHerdada(s.c, nome, vistos);
        if (x) return x;
      }
    }
    return null;
  }

  porQualificado(q: string): Classe | null {
    const c = this.a.classes.get(q);
    if (c) return c;
    /* `java.util.Map.Entry`: a classe interna pelo nome com ponto. */
    const i = q.lastIndexOf('.');
    if (i < 0) return null;
    const fora = this.porQualificado(q.slice(0, i));
    return fora?.internas.get(q.slice(i + 1)) ?? null;
  }

  resolverTipo(te: TipoEscrito, f: ArquivoJava, c: Classe | null, vars: Map<string, Tipo>, reportar = true): Tipo {
    switch (te.k) {
      case 'prim':
        return te.nome === 'void' ? VOID : prim(te.nome as Prim);
      case 'vetor': {
        const t = this.resolverTipo(te.t, f, c, vars, reportar);
        return t.k === 'erro' ? ERRO : { k: 'vetor', t };
      }
      case 'curinga':
        return { k: 'curinga', limite: te.limite ? { sentido: te.limite.sentido, t: this.resolverTipo(te.limite.t, f, c, vars, reportar) } : null };
      case 'nome': {
        const partes = te.nome.split('.');
        let cls: Classe | null = null;
        if (partes.length === 1) {
          const v = vars.get(te.nome);
          if (v) return v;
          for (let k = c; k && !cls; k = k.externa) {
            const g = k.genericos.find(x => x.nome === te.nome);
            if (g) return g;
          }
          cls = this.acharClasse(te.nome, f, c);
        } else {
          /* `Map.Entry` (classe e interna) ou `java.util.List` (pacote e classe). */
          const primeira = this.acharClasse(partes[0], f, c);
          if (primeira) {
            cls = primeira;
            for (const p of partes.slice(1)) {
              cls = cls ? this.internaHerdada(cls, p) : null;
            }
          } else cls = this.porQualificado(te.nome);
        }
        if (!cls) {
          if (reportar) this.erro(c, te.ini, `cannot find symbol\n  symbol:   class ${partes[partes.length - 1]}\n  location: ${this.lugarDaClasse(c, f)}`, f.nome);
          return ERRO;
        }
        if (te.args === null) return tipoDaClasse(cls);
        if (te.args.length === 0) return { k: 'classe', c: cls, args: [] };
        const args = te.args.map(a => this.resolverTipo(a, f, c, vars, reportar));
        for (let k = 0; k < te.args.length; k++) {
          if (args[k].k === 'prim') {
            if (reportar) this.erro(c, te.args[k].ini, `unexpected type\n  required: reference\n  found:    ${nomeDoTipo(args[k])}`, f.nome);
            return ERRO;
          }
        }
        if (args.some(x => x.k === 'erro')) return ERRO;
        if (args.length !== cls.genericos.length) {
          if (reportar) {
            this.erro(c, te.ini + te.nome.length, cls.genericos.length
              ? `wrong number of type arguments; required ${cls.genericos.length}`
              : `type ${nomeDaClasse(cls)} does not take parameters`, f.nome);
          }
          return ERRO;
        }
        return { k: 'classe', c: cls, args };
      }
    }
  }

  lugarDaClasse(c: Classe | null, f?: ArquivoJava): string {
    if (!c) return `package ${f?.pacote ?? ''}`;
    const k = c.tipo === 'interface' ? 'interface' : c.tipo === 'enum' ? 'enum' : c.tipo === 'record' ? 'class' : 'class';
    return `${k} ${nomeDaClasse(c)}`;
  }

  /* ── Cabeçalho: genéricos, mãe e interfaces ───────────────────────── */

  cabecalho(c: Classe) {
    const d = c.decl!;
    const f = c.arquivo!;
    d.genericos.forEach((g, i) => {
      if (g.limites.length) c.genericos[i].limite = this.resolverTipo(g.limites[0], f, c, new Map());
    });
    if (d.estende) {
      const t = this.resolverTipo(d.estende, f, c, new Map());
      if (t.k === 'classe') {
        if (t.c.tipo === 'interface' && !c.biblioteca) this.erroDepois(c, d.estende.ini, 'no interface expected here');
        else if (t.c.mods.has('final') && !c.biblioteca) this.erroDepois(c, d.estende.ini, `cannot inherit from final ${nomeDaClasse(t.c)}`);
        else c.mae = t;
      }
    } else if (d.tipo === 'enum') {
      const en = this.a.classes.get('java.lang.Enum');
      if (en) c.mae = { k: 'classe', c: en, args: [tipoDaClasse(c)] };
    } else if (d.tipo === 'record') {
      const rec = this.a.classes.get('java.lang.Record');
      if (rec) c.mae = tipoDaClasse(rec);
    } else if (d.tipo === 'class' && c.qualificado !== 'java.lang.Object') {
      c.mae = objeto();
    }
    for (const i of d.implementa) {
      const t = this.resolverTipo(i, f, c, new Map());
      if (t.k === 'classe') {
        if (t.c.tipo !== 'interface' && !c.biblioteca) this.erroDepois(c, i.ini, 'interface expected here');
        else c.interfaces.push(t);
      }
    }
  }

  /** Erros que saem na hora de conferir a classe, e não agora, que ainda é o registro. */
  pendentes = new Map<Classe, Problema[]>();
  erroDepois(c: Classe, pos: number, mensagem: string) {
    const top = this.topo(c);
    let l = this.pendentes.get(top);
    if (!l) this.pendentes.set(top, (l = []));
    l.push({ arquivo: c.arquivo!.nome, pos, mensagem });
  }

  topo(c: Classe): Classe {
    let k = c;
    while (k.externa) k = k.externa;
    return k;
  }

  /* ── Membros ───────────────────────────────────────────────────────── */

  membros(c: Classe) {
    const d = c.decl!;
    const f = c.arquivo!;
    const naoReportar = false;
    void naoReportar;
    const resolver = (te: TipoEscrito, vars: Map<string, Tipo> = new Map()) => {
      const antes = this.erros.length;
      const t = this.resolverTipo(te, f, c, vars);
      /* Os erros de tipo dos membros saem quando a classe é conferida. */
      const novos = this.erros.splice(antes);
      for (const e of novos) this.erroDepois(c, e.pos, e.mensagem);
      return t;
    };
    if (d.componentes) {
      for (const p of d.componentes) {
        const t = resolver(p.t);
        c.campos.set(p.nome, { nome: p.nome, t, mods: new Set(['private', 'final']), dono: c, decl: null, declarador: null, componente: true });
      }
    }
    for (const k of d.constantes) {
      c.campos.set(k.nome, { nome: k.nome, t: tipoDaClasse(c), mods: new Set(['public', 'static', 'final']), dono: c, decl: null, declarador: null, constanteDeEnum: true });
    }
    for (const m of d.membros) {
      if (m.k === 'campo') {
        const mods = new Set(m.mods);
        if (c.tipo === 'interface') { mods.add('public'); mods.add('static'); mods.add('final'); }
        for (const dc of m.decl) {
          let t = resolver(m.t);
          for (let i = 0; i < dc.dims; i++) t = { k: 'vetor', t };
          if (c.campos.has(dc.nome) && !c.biblioteca) {
            this.erroDepois(c, dc.pos, `variable ${dc.nome} is already defined in ${this.lugarDaClasse(c)}`);
            continue;
          }
          const campo: Campo = { nome: dc.nome, t, mods, dono: c, decl: m, declarador: dc };
          c.campos.set(dc.nome, campo);
          this.a.campoDe.set(dc, campo);
        }
      } else if (m.k === 'metodo' || m.k === 'construtor') {
        this.declararMetodo(c, m, resolver);
      }
    }
    if (c.tipo === 'record') {
      const comps = d.componentes ?? [];
      const tiposComps = comps.map(p => c.campos.get(p.nome)!.t);
      const canonico = c.construtores.find(k => k.params.length === comps.length && k.params.every((p, i) => mesmoTipo(p, tiposComps[i])));
      const compacto = d.membros.find((m): m is ConstrutorDecl => m.k === 'construtor' && m.compacto);
      if (!canonico) {
        const mods = new Set(compacto?.mods ?? ['public']);
        const m: Metodo = {
          nome: c.nome, dono: c, params: tiposComps, nomesDosParams: comps.map(p => p.nome), varargs: false, ret: VOID, mods, genericos: [], throws: [],
          decl: compacto ?? null, construtor: true, sintetico: 'construtorDoRegistro',
        };
        c.construtores.push(m);
        if (compacto) this.a.metodoDe.set(compacto, m);
      }
      for (const p of comps) {
        if (c.metodos.some(m => m.nome === p.nome && m.params.length === 0)) continue;
        c.metodos.push({
          nome: p.nome, dono: c, params: [], nomesDosParams: [], varargs: false, ret: c.campos.get(p.nome)!.t, mods: new Set(['public']),
          genericos: [], throws: [], decl: null, construtor: false, sintetico: 'acessor',
        });
      }
    }
    if (c.tipo === 'enum') {
      c.metodos.push({ nome: 'values', dono: c, params: [], nomesDosParams: [], varargs: false, ret: { k: 'vetor', t: tipoDaClasse(c) }, mods: new Set(['public', 'static']), genericos: [], throws: [], decl: null, construtor: false, sintetico: 'values' });
      const str = this.a.classes.get('java.lang.String')!;
      c.metodos.push({ nome: 'valueOf', dono: c, params: [tipoDaClasse(str)], nomesDosParams: ['name'], varargs: false, ret: tipoDaClasse(c), mods: new Set(['public', 'static']), genericos: [], throws: [], decl: null, construtor: false, sintetico: 'valueOf' });
    }
    if (!c.construtores.length && c.tipo !== 'interface') {
      c.construtores.push({
        nome: c.nome, dono: c, params: [], nomesDosParams: [], varargs: false, ret: VOID,
        mods: new Set(c.tipo === 'enum' ? ['private'] : c.mods.has('public') ? ['public'] : []), genericos: [], throws: [], decl: null, construtor: true, sintetico: 'construtorPadrao',
      });
    }
  }

  declararMetodo(c: Classe, m: MetodoDecl | ConstrutorDecl, resolver: (te: TipoEscrito, vars?: Map<string, Tipo>) => Tipo) {
    const vars = new Map<string, Tipo>();
    const genericos = m.k === 'metodo' ? m.genericos.map(g => {
      const v = novaVar(g.nome);
      vars.set(g.nome, v);
      return v;
    }) : [];
    if (m.k === 'metodo') {
      m.genericos.forEach((g, i) => {
        if (g.limites.length) genericos[i].limite = resolver(g.limites[0], vars);
      });
    }
    const mods = new Set(m.mods);
    if (c.tipo === 'interface' && m.k === 'metodo') {
      if (!mods.has('private')) mods.add('public');
      if (!m.corpo && !mods.has('static') && !mods.has('default') && !mods.has('native')) mods.add('abstract');
    }
    if (m.k === 'construtor' && m.compacto) return;
    const params = m.params.map(p => resolver(p.t, vars));
    const ret = m.k === 'metodo' ? resolver(m.ret, vars) : VOID;
    const throws = m.throws.map(t => resolver(t, vars));
    const info: Metodo = {
      nome: m.k === 'metodo' ? m.nome : c.nome, dono: c, params, nomesDosParams: m.params.map(p => p.nome),
      varargs: !!m.params[m.params.length - 1]?.varargs, ret, mods, genericos: genericos as Metodo['genericos'], throws, decl: m,
      construtor: m.k === 'construtor', paramsDecl: m.params,
    };
    const lista = m.k === 'construtor' ? c.construtores : c.metodos;
    if (!c.biblioteca) {
      const repetido = lista.find(x => x.nome === info.nome && x.params.length === params.length && x.params.every((p, i) => mesmoTipo(apagar(p), apagar(params[i]))));
      if (repetido) {
        const assin = `${info.nome}(${params.map(nomeDoTipo).join(',')})`;
        this.erroDepois(c, m.pos, `${m.k === 'construtor' ? 'constructor' : 'method'} ${assin} is already defined in ${this.lugarDaClasse(c)}`);
        return;
      }
    }
    lista.push(info);
    this.a.metodoDe.set(m, info);
  }

  /* ── Conferências da classe ────────────────────────────────────────── */

  conferirClasse(c: Classe) {
    const d = c.decl!;
    const f = c.arquivo!;
    this.erros.push(...(this.pendentes.get(c) ?? []));
    if (!c.externa && d.mods.includes('public')) {
      const esperado = `${d.nome}.java`;
      const base = f.nome.slice(f.nome.lastIndexOf('/') + 1);
      if (base !== esperado) this.erro(c, d.pos, `${d.tipo === 'interface' ? 'interface' : d.tipo === 'enum' ? 'enum' : d.tipo === 'record' ? 'class' : 'class'} ${d.nome} is public, should be declared in a file named ${esperado}`);
    }
    this.conferirHeranca(c);
    for (const m of d.membros) if (m.k === 'tipo') {
      const ci = this.a.classeDe.get(m)!;
      this.erros.push(...(this.pendentes.get(ci) ?? []));
      this.conferirHeranca(ci);
    }
  }

  conferirHeranca(c: Classe) {
    const d = c.decl!;
    /* Os métodos abstratos herdados que ninguém implementou. */
    if (!c.mods.has('abstract') && c.tipo !== 'interface') {
      const falta = this.abstratoNaoImplementado(c);
      if (falta) {
        const nome = c.anonima ? `<anonymous ${nomeDaClasse(this.a.anonimas.size ? c : c)}>` : nomeDaClasse(c);
        this.erro(c, d.pos, `${nome} is not abstract and does not override abstract method ${falta.nome}(${falta.params.map(nomeDoTipo).join(',')}) in ${nomeDaClasse(falta.dono)}`);
      }
    }
    for (const m of d.membros) {
      if (m.k !== 'metodo') continue;
      const info = this.a.metodoDe.get(m);
      if (!info) continue;
      const sobrescrito = this.sobrescreve(c, info);
      if (m.anotacoes.some(a => a.nome === 'Override')) {
        if (!sobrescrito || info.mods.has('static')) {
          const an = m.anotacoes.find(a => a.nome === 'Override')!;
          this.erro(c, an.ini, info.mods.has('static') && sobrescrito ? 'static methods cannot be annotated with @Override' : 'method does not override or implement a method from a supertype');
        }
      }
      if (sobrescrito && !info.mods.has('static')) {
        if (sobrescrito.mods.has('final')) {
          this.erro(c, m.pos, `${info.nome}(${info.params.map(nomeDoTipo).join(',')}) in ${nomeDaClasse(c)} cannot override ${info.nome}(${sobrescrito.params.map(nomeDoTipo).join(',')}) in ${nomeDaClasse(sobrescrito.dono)}\n  overridden method is final`);
        } else if (forcaDoAcesso(info.mods) < forcaDoAcesso(sobrescrito.mods)) {
          const ehInterface = sobrescrito.dono.tipo === 'interface';
          this.erro(c, m.pos, `${info.nome}(${info.params.map(nomeDoTipo).join(',')}) in ${nomeDaClasse(c)} cannot ${ehInterface ? 'implement' : 'override'} ${info.nome}(${sobrescrito.params.map(nomeDoTipo).join(',')}) in ${nomeDaClasse(sobrescrito.dono)}\n  attempting to assign weaker access privileges; was ${nomeDoAcesso(sobrescrito.mods)}`);
        } else {
          const sup = comoSuper(tipoDaClasse(c, c.genericos), sobrescrito.dono);
          const retSup = substituir(sobrescrito.ret, sup ? substituicaoDe(sup) : new Map());
          const ok = info.ret.k === 'prim' || retSup.k === 'prim' || info.ret.k === 'void' || retSup.k === 'void'
            ? mesmoTipo(info.ret, retSup) || (info.ret.k === 'void' && retSup.k === 'void')
            : ehSubtipo(info.ret, retSup) || retSup.k === 'var';
          if (!ok) {
            this.erro(c, m.ret.ini, `${info.nome}(${info.params.map(nomeDoTipo).join(',')}) in ${nomeDaClasse(c)} cannot ${sobrescrito.dono.tipo === 'interface' ? 'implement' : 'override'} ${info.nome}(${sobrescrito.params.map(nomeDoTipo).join(',')}) in ${nomeDaClasse(sobrescrito.dono)}\n  return type ${nomeDoTipo(info.ret)} is not compatible with ${nomeDoTipo(retSup)}`);
          } else {
            /* O método que sobrescreve não pode lançar exceção verificada que o de cima não lança. */
            for (let k = 0; k < info.throws.length; k++) {
              const t = info.throws[k];
              if (!this.verificada(t)) continue;
              const coberta = sobrescrito.throws.some(x => ehSubtipo(t, substituir(x, sup ? substituicaoDe(sup) : new Map())));
              if (!coberta) {
                this.erro(c, m.throws[k].ini, `${info.nome}(${info.params.map(nomeDoTipo).join(',')}) in ${nomeDaClasse(c)} cannot ${sobrescrito.dono.tipo === 'interface' ? 'implement' : 'override'} ${info.nome}(${sobrescrito.params.map(nomeDoTipo).join(',')}) in ${nomeDaClasse(sobrescrito.dono)}\n  overridden method does not throw ${nomeDoTipo(t)}`);
                break;
              }
            }
          }
        }
      }
      if (!m.corpo && !info.mods.has('abstract') && !info.mods.has('native')) {
        this.erro(c, m.pos, 'missing method body, or declare abstract');
      }
      if (m.corpo && info.mods.has('abstract') && c.tipo !== 'interface') {
        this.erro(c, m.pos, 'abstract methods cannot have a body');
      }
      if (info.mods.has('abstract') && !c.mods.has('abstract') && c.tipo !== 'interface' && c.tipo !== 'enum') {
        /* O javac já reclamou da classe; o método abstrato em classe concreta reclama também. */
      }
    }
  }

  /** O método herdado que `m` sobrescreve, se houver. */
  sobrescreve(c: Classe, m: Metodo): Metodo | null {
    const vistos = new Set<Classe>();
    const ir = (t: Tipo | null): Metodo | null => {
      if (!t || t.k !== 'classe' || vistos.has(t.c)) return null;
      vistos.add(t.c);
      const s = substituicaoDe(t);
      for (const x of t.c.metodos) {
        if (x.nome !== m.nome || x.params.length !== m.params.length || x.mods.has('private') || x.mods.has('static')) continue;
        if (x.params.every((p, i) => mesmoTipo(apagar(substituir(p, s)), apagar(m.params[i])) || mesmoTipo(substituir(p, s), m.params[i]))) return x;
      }
      for (const sup of [t.c.mae, ...t.c.interfaces]) {
        const r = ir(sup ? substituir(sup, s) : null);
        if (r) return r;
      }
      if (!t.c.mae && t.c.tipo === 'interface') return ir(objeto());
      return null;
    };
    for (const sup of [c.mae, ...c.interfaces]) {
      const r = ir(sup);
      if (r) return r;
    }
    if (!c.mae) return ir(objeto());
    return null;
  }

  /** O primeiro método abstrato que a classe herda e não implementa. */
  abstratoNaoImplementado(c: Classe): Metodo | null {
    const self = tipoDaClasse(c, c.genericos);
    const implementado = (m: Metodo, s: Substituicao): boolean => {
      const params = m.params.map(p => apagar(substituir(p, s)));
      const vistos = new Set<Classe>();
      const procurar = (t: Tipo | null): boolean => {
        if (!t || t.k !== 'classe' || vistos.has(t.c)) return false;
        vistos.add(t.c);
        const ss = substituicaoDe(t);
        for (const x of t.c.metodos) {
          if (x === m || x.nome !== m.nome || x.params.length !== params.length) continue;
          if (x.mods.has('abstract') || x.mods.has('static')) continue;
          if (x.dono.tipo === 'interface' && !x.mods.has('default')) continue;
          if (x.params.every((p, i) => mesmoTipo(apagar(substituir(p, ss)), params[i]))) return true;
        }
        return [t.c.mae ? substituir(t.c.mae, ss) : null, ...t.c.interfaces.map(i => substituir(i, ss))].some(procurar);
      };
      return procurar(self);
    };
    const vistos = new Set<Classe>();
    const ordem: Metodo[] = [];
    const visitar = (t: Tipo | null) => {
      if (!t || t.k !== 'classe' || vistos.has(t.c)) return;
      vistos.add(t.c);
      const s = substituicaoDe(t);
      for (const m of t.c.metodos) {
        if (m.mods.has('abstract') && !implementado(m, s)) ordem.push({ ...m, params: m.params.map(p => substituir(p, s)) });
      }
      if (t.c.mae) visitar(substituir(t.c.mae, s));
      for (const i of t.c.interfaces) visitar(substituir(i, s));
    };
    visitar(self);
    return ordem.find(m => m.dono !== c) ?? null;
  }

  /* ── Corpos ────────────────────────────────────────────────────────── */

  corpos(c: Classe) {
    const d = c.decl!;
    const f = c.arquivo!;
    this.classeAtual = c;
    const novoCtx = (estatico: boolean, dono: string, metodo: Metodo | null, ret: Tipo | null, construtor = false): Ctx => ({
      arquivo: f, classe: c, dono, metodo, estatico, construtor, escopo: new Escopo(null), ret, retsDeLambda: null,
      vars: new Map(metodo?.genericos.map(g => [g.nome, g]) ?? []), lacos: 0, switches: 0, yieldTipos: null, fronteira: null, capturaEm: 'lambda',
    });
    /* As constantes do enum chamam o construtor. */
    for (const k of d.constantes) {
      const ctx = novoCtx(true, '', null, null);
      const fake: Expr = { k: 'novo', t: { k: 'nome', nome: c.nome, args: null, ini: k.ini, fim: k.ini }, args: k.args, corpo: null, ini: k.ini, fim: k.ini, pos: k.ini };
      (k as { expr?: Expr }).expr = fake;
      this.novoObjeto(fake as Extract<Expr, { k: 'novo' }>, ctx, tipoDaClasse(c), true);
    }
    for (const m of d.membros) {
      if (m.k === 'campo') {
        const estatico = m.mods.includes('static') || c.tipo === 'interface';
        for (const dc of m.decl) {
          const campo = this.a.campoDe.get(dc);
          if (!campo || !dc.e) continue;
          const ctx = novoCtx(estatico, '', null, null);
          this.atribuirA(dc.e, ctx, campo.t);
        }
      } else if (m.k === 'inicializador') {
        const ctx = novoCtx(m.estatico, '', null, null);
        this.bloco(m.corpo, ctx);
      } else if (m.k === 'metodo' || m.k === 'construtor') {
        const info = this.a.metodoDe.get(m);
        if (!info) continue;
        const ctx = novoCtx(info.mods.has('static'), assinatura(info), info, info.ret, info.construtor);
        if (m.k === 'construtor' && m.compacto) {
          for (const p of c.decl!.componentes ?? []) {
            this.declararLocal(ctx, p.nome, c.campos.get(p.nome)!.t, p.pos, false, p, true);
          }
        } else {
          m.params.forEach((p, i) => this.declararLocal(ctx, p.nome, info.params[i], p.pos, p.final, p, true));
        }
        if (m.corpo) {
          if (m.k === 'construtor' && !m.compacto) this.conferirChamadaDoConstrutor(c, m, ctx);
          this.bloco(m.corpo, ctx, true);
        }
      } else if (m.k === 'tipo') {
        const ci = this.a.classeDe.get(m)!;
        this.corpos(ci);
        this.classeAtual = c;
      }
    }
    /* A classe sem construtor escrito chama o `super()` sem argumento — e a mãe precisa ter um. */
    if (!d.membros.some(m => m.k === 'construtor') && c.mae?.k === 'classe' && c.tipo === 'class' && !c.anonima) {
      this.superImplicito(c, d.pos, novoCtx(false, c.nome, null, null, true));
    }
  }

  conferirChamadaDoConstrutor(c: Classe, m: ConstrutorDecl, ctx: Ctx) {
    const primeira = m.corpo.corpo[0];
    const ehChamadaDeConstrutor = (i: Instr | undefined) =>
      i?.k === 'expr' && i.e.k === 'chamada' && (i.e.alvo.k === 'this' || i.e.alvo.k === 'super');
    for (const [idx, i] of m.corpo.corpo.entries()) {
      if (idx > 0 && ehChamadaDeConstrutor(i) && i.k === 'expr') {
        const quem = (i.e as Extract<Expr, { k: 'chamada' }>).alvo.k === 'this' ? 'this' : 'super';
        this.erro(c, i.e.pos, `call to ${quem} must be first statement in constructor`);
      }
    }
    if (!ehChamadaDeConstrutor(primeira) && c.mae?.k === 'classe' && c.tipo === 'class') {
      this.superImplicito(c, m.corpo.pos, ctx);
    }
  }

  superImplicito(c: Classe, pos: number, ctx: Ctx) {
    const mae = c.mae;
    if (mae?.k !== 'classe') return;
    const r = this.escolherMetodo(mae.c.construtores, [], [], ctx, mae, undefined);
    if (r.k !== 'ok') {
      this.reportarFalhaDeEscolha(r, mae.c.construtores, [], pos, `constructor ${mae.c.nome} in ${this.lugarDaClasse(mae.c)}`, ctx, mae.c, 'constructor', mae.c.nome);
    }
  }

  declararLocal(ctx: Ctx, nome: string, t: Tipo, pos: number, final: boolean, chave: object, param = false, temInicial = true): Local {
    const existente = ctx.escopo.achar(nome);
    if (existente) {
      this.erro(ctx.classe, pos, `variable ${nome} is already defined in ${ctx.dono ? (ctx.construtor ? `constructor ${ctx.dono}` : `method ${ctx.dono}`) : this.lugarDaClasse(ctx.classe)}`);
    }
    const l: Local = { nome, t, final, temInicial, pos, id: proximoLocal++, param, dono: ctx.dono };
    ctx.escopo.nomes.set(nome, l);
    this.a.locais.set(chave, l);
    return l;
  }

  /* ── Instruções ────────────────────────────────────────────────────── */

  bloco(b: Bloco, ctx: Ctx, mesmoEscopo = false) {
    const antes = ctx.escopo;
    if (!mesmoEscopo) ctx.escopo = new Escopo(antes);
    for (const i of b.corpo) this.instr(i, ctx);
    ctx.escopo = antes;
  }

  emEscopo<T>(ctx: Ctx, f: () => T): T {
    const antes = ctx.escopo;
    ctx.escopo = new Escopo(antes);
    try {
      return f();
    } finally {
      ctx.escopo = antes;
    }
  }

  condicao(e: Expr, ctx: Ctx) {
    this.atribuirA(e, ctx, BOOLEAN);
  }

  instr(i: Instr, ctx: Ctx) {
    switch (i.k) {
      case 'bloco': return this.bloco(i, ctx);
      case 'vazia': return;
      case 'var': {
        let base: Tipo | null = i.t ? this.resolverTipo(i.t, ctx.arquivo, ctx.classe, ctx.vars) : null;
        for (const dc of i.decl) {
          let t: Tipo;
          if (base) {
            t = base;
            for (let k = 0; k < dc.dims; k++) t = { k: 'vetor', t };
            if (dc.e) {
              if (dc.e.k === 'inicVetor' && t.k !== 'vetor') {
                this.erro(ctx.classe, dc.e.pos, `illegal initializer for ${nomeDoTipo(t)}`);
              } else this.atribuirA(dc.e, ctx, t);
            }
          } else {
            /* `var`: o tipo vem do valor. */
            if (!dc.e) {
              this.erro(ctx.classe, dc.pos, "cannot infer type for local variable " + dc.nome + "\n  (cannot use 'var' on variable without initializer)");
              t = ERRO;
            } else if (dc.e.k === 'null') {
              this.erro(ctx.classe, dc.pos, "cannot infer type for local variable " + dc.nome + "\n  (variable initializer is 'null')");
              t = ERRO;
            } else if (dc.e.k === 'lambda') {
              this.erro(ctx.classe, dc.pos, "cannot infer type for local variable " + dc.nome + "\n  (lambda expression needs an explicit target-type)");
              t = ERRO;
            } else if (dc.e.k === 'inicVetor') {
              this.erro(ctx.classe, dc.pos, "cannot infer type for local variable " + dc.nome + "\n  (array initializer needs an explicit target-type)");
              t = ERRO;
            } else {
              t = this.expr(dc.e, ctx);
              if (t.k === 'null' || t.k === 'void') {
                if (t.k === 'void') this.erro(ctx.classe, dc.pos, "cannot infer type for local variable " + dc.nome + "\n  (variable initializer is 'void')");
                t = ERRO;
              }
              this.a.conversoes.set(dc.e, t);
            }
          }
          this.declararLocal(ctx, dc.nome, t, dc.pos, i.final, dc, false, !!dc.e);
        }
        base = null;
        return;
      }
      case 'expr': {
        this.expr(i.e, ctx);
        return;
      }
      case 'if': {
        this.condicao(i.c, ctx);
        this.emEscopo(ctx, () => this.instr(i.entao, ctx));
        if (i.senao) this.emEscopo(ctx, () => this.instr(i.senao!, ctx));
        return;
      }
      case 'while': {
        this.condicao(i.c, ctx);
        ctx.lacos++;
        this.emEscopo(ctx, () => this.instr(i.corpo, ctx));
        ctx.lacos--;
        return;
      }
      case 'do': {
        ctx.lacos++;
        this.emEscopo(ctx, () => this.instr(i.corpo, ctx));
        ctx.lacos--;
        this.condicao(i.c, ctx);
        return;
      }
      case 'for': {
        this.emEscopo(ctx, () => {
          for (const x of i.init) this.instr(x, ctx);
          if (i.c) this.condicao(i.c, ctx);
          for (const p of i.passo) this.expr(p, ctx);
          ctx.lacos++;
          this.emEscopo(ctx, () => this.instr(i.corpo, ctx));
          ctx.lacos--;
        });
        return;
      }
      case 'foreach': {
        const te = this.expr(i.e, ctx);
        let elem: Tipo = ERRO;
        if (te.k === 'vetor') elem = te.t;
        else if (te.k !== 'erro') {
          const it = this.a.classes.get('java.lang.Iterable')!;
          const sup = comoSuper(te, it);
          if (!sup || sup.k !== 'classe') {
            this.erro(ctx.classe, i.e.pos, `for-each not applicable to expression type\n  required: array or java.lang.Iterable\n  found:    ${nomeDoTipo(te)}`);
          } else elem = sup.args[0] ? (sup.args[0].k === 'curinga' ? (sup.args[0].limite?.t ?? objeto()) : sup.args[0]) : objeto();
        }
        this.emEscopo(ctx, () => {
          let t = elem;
          if (i.t) {
            t = this.resolverTipo(i.t, ctx.arquivo, ctx.classe, ctx.vars);
            if (elem.k !== 'erro' && t.k !== 'erro' && !atribuivel(elem, t)) {
              this.erro(ctx.classe, i.e.pos, this.msgIncompativel(elem, t));
            }
          }
          this.declararLocal(ctx, i.nome, t, i.iniNome, i.final, i);
          ctx.lacos++;
          this.instr(i.corpo, ctx);
          ctx.lacos--;
        });
        return;
      }
      case 'switch': {
        this.switchCorpo(i.e, i.casos, i.seta, ctx, false, i.pos);
        return;
      }
      case 'break':
        if (!ctx.lacos && !ctx.switches && !i.rotulo) this.erro(ctx.classe, i.pos, 'break outside switch or loop');
        return;
      case 'continue':
        if (!ctx.lacos && !i.rotulo) this.erro(ctx.classe, i.pos, 'continue outside of loop');
        return;
      case 'yield': {
        if (!ctx.yieldTipos) {
          this.erro(ctx.classe, i.pos, 'yield outside of switch expression');
          this.expr(i.e, ctx);
          return;
        }
        ctx.yieldTipos.push(this.expr(i.e, ctx));
        return;
      }
      case 'return': {
        if (ctx.retsDeLambda) {
          if (i.e) ctx.retsDeLambda.push(this.expr(i.e, ctx));
          else ctx.retsDeLambda.push(VOID);
          return;
        }
        const r = ctx.ret;
        if (r === null) {
          if (i.e) this.expr(i.e, ctx);
          this.erro(ctx.classe, i.pos, 'return outside method');
          return;
        }
        if (r.k === 'void') {
          if (i.e) {
            this.expr(i.e, ctx);
            this.erro(ctx.classe, i.e.pos, ctx.construtor || ctx.metodo?.construtor ? 'incompatible types: unexpected return value' : 'incompatible types: unexpected return value');
          }
          return;
        }
        if (!i.e) {
          this.erro(ctx.classe, i.pos, 'incompatible types: missing return value');
          return;
        }
        this.atribuirA(i.e, ctx, r);
        return;
      }
      case 'throw': {
        const t = this.expr(i.e, ctx);
        const thr = this.a.classes.get('java.lang.Throwable')!;
        if (t.k !== 'erro' && t.k !== 'null' && !ehSubtipo(t, tipoDaClasse(thr))) {
          this.erro(ctx.classe, i.e.pos, this.msgIncompativel(t, tipoDaClasse(thr)));
        }
        return;
      }
      case 'try': {
        this.emEscopo(ctx, () => {
          for (const r of i.recursos) {
            if (r.k === 'var') {
              this.instr(r, ctx);
              const l = this.a.locais.get(r.decl[0]);
              if (l) {
                l.final = true;
                this.conferirFechavel(l.t, r.decl[0].e?.pos ?? r.pos, ctx);
              }
            } else if (r.k === 'expr') {
              const t = this.expr(r.e, ctx);
              this.conferirFechavel(t, r.e.pos, ctx);
            }
          }
          this.bloco(i.corpo, ctx);
        });
        const vistos: Tipo[] = [];
        for (const c of i.catches) {
          const tipos = c.tipos.map(t => this.resolverTipo(t, ctx.arquivo, ctx.classe, ctx.vars));
          this.a.tiposDoCatch.set(c, tipos);
          const thr = tipoDaClasse(this.a.classes.get('java.lang.Throwable')!);
          tipos.forEach((t, k) => {
            if (t.k !== 'erro' && !ehSubtipo(t, thr)) this.erro(ctx.classe, c.tipos[k].ini, this.msgIncompativel(t, thr));
          });
          if (tipos.length > 1) {
            for (let a = 0; a < tipos.length; a++) for (let b = 0; b < tipos.length; b++) {
              if (a !== b && tipos[a].k === 'classe' && tipos[b].k === 'classe' && ehSubtipo(tipos[a], tipos[b])) {
                this.erro(ctx.classe, c.tipos[a].ini, `Alternatives in a multi-catch statement cannot be related by subclassing\n  Alternative ${nomeDoTipo(tipos[a])} is a subclass of alternative ${nomeDoTipo(tipos[b])}`);
              }
            }
          }
          vistos.push(...tipos);
          this.emEscopo(ctx, () => {
            const t = tipos.length === 1 ? tipos[0] : this.lub(tipos);
            const l = this.declararLocal(ctx, c.nome, t, c.iniNome, c.final || tipos.length > 1, c);
            void l;
            this.bloco(c.corpo, ctx);
          });
        }
        if (i.finally) this.bloco(i.finally, ctx);
        return;
      }
      case 'rotulo':
        this.instr(i.corpo, ctx);
        return;
      case 'classeLocal': {
        const ci = this.registrar(i.t, ctx.arquivo, ctx.classe);
        ci.binario = `${ctx.classe.binario}$1${i.t.nome}`;
        this.cabecalho(ci);
        this.membros(ci);
        this.conferirHeranca(ci);
        const salvo = this.classeAtual;
        this.corpos(ci);
        this.classeAtual = salvo;
        ctx.vars.set(i.t.nome, tipoDaClasse(ci));
        return;
      }
    }
  }

  conferirFechavel(t: Tipo, pos: number, ctx: Ctx) {
    const ac = this.a.classes.get('java.lang.AutoCloseable')!;
    if (t.k !== 'erro' && !ehSubtipo(t, tipoDaClasse(ac))) {
      this.erro(ctx.classe, pos, `incompatible types: try-with-resources not applicable to variable type\n    (${nomeDoTipo(t)} cannot be converted to AutoCloseable)`);
    }
  }

  /** O tipo comum mais específico, simplificado: a primeira classe que todos estendem. */
  lub(ts: Tipo[]): Tipo {
    const reais = ts.filter(t => t.k !== 'null' && t.k !== 'erro');
    if (!reais.length) return ts[0] ?? ERRO;
    const base = reais[0];
    if (reais.every(t => mesmoTipo(t, base))) return base;
    if (reais.every(t => t.k === 'prim' || primDaCaixa(t))) {
      const p = reais.reduce<Tipo | null>((a, t) => (a ? promover(a, t) : semCaixa(t)), null);
      if (p) return p;
    }
    if (base.k !== 'classe' && !primDaCaixa(base)) return objeto();
    const caixa = (t: Tipo) => (t.k === 'prim' ? caixaDe(t.nome) ?? t : t);
    const r = reais.map(caixa);
    for (let c: Tipo | null = r[0]; c && c.k === 'classe'; c = c.c.mae ? substituir(c.c.mae, substituicaoDe(c)) : null) {
      const cc = c;
      if (r.every(t => ehSubtipo(t, cc))) return cc;
    }
    if (r[0].k === 'classe') {
      for (const i of r[0].c.interfaces) if (r.every(t => ehSubtipo(t, i))) return i;
    }
    return objeto();
  }

  switchCorpo(e: Expr, casos: CasoDeSwitch[], seta: boolean, ctx: Ctx, expressao: boolean, pos: number): Tipo {
    const t = this.expr(e, ctx);
    const st = semCaixa(t);
    const ehEnum = t.k === 'classe' && t.c.tipo === 'enum';
    const strC = this.a.classes.get('java.lang.String')!;
    const ehTexto = t.k === 'classe' && t.c === strC;
    if (t.k !== 'erro' && !ehEnum && !ehTexto && !(st.k === 'prim' && ['int', 'char', 'short', 'byte'].includes(st.nome))) {
      if (st.k === 'prim') this.erro(ctx.classe, e.pos, `constant label of type ${nomeDoTipo(st)} is not compatible with switch selector`);
    }
    const resultados: Tipo[] = [];
    const vistos = new Map<string, Expr>();
    let temPadrao = false;
    ctx.switches++;
    const yieldSalvo = ctx.yieldTipos;
    for (const caso of casos) {
      if (caso.padrao) {
        if (temPadrao) this.erro(ctx.classe, caso.pos, 'duplicate default label');
        temPadrao = true;
      }
      for (const r of caso.rotulos) {
        if (ehEnum && r.k === 'nome' && t.k === 'classe') {
          const campo = t.c.campos.get(r.nome);
          if (!campo || !campo.constanteDeEnum) {
            this.erro(ctx.classe, r.pos, `an enum switch case label must be the unqualified name of an enumeration constant`);
          } else {
            this.a.constantesDeCase.set(r, campo);
            this.a.tipos.set(r, t);
          }
          const k = `e:${r.nome}`;
          if (vistos.has(k)) this.erro(ctx.classe, r.pos, 'duplicate case label');
          vistos.set(k, r);
          continue;
        }
        if (r.k === 'null') continue;
        const tr = this.expr(r, ctx);
        if (t.k !== 'erro' && tr.k !== 'erro') {
          if (!atribuivel(tr, st.k === 'prim' ? st : t, this.constanteInt(r))) {
            this.erro(ctx.classe, r.pos, this.msgIncompativel(tr, st.k === 'prim' ? st : t, this.constanteInt(r)));
          } else {
            const v = this.valorConstante(r);
            if (v === undefined) this.erro(ctx.classe, r.pos, 'constant expression required');
            else {
              const k = `v:${String(v)}`;
              if (vistos.has(k)) this.erro(ctx.classe, r.pos, 'duplicate case label');
              vistos.set(k, r);
            }
          }
        }
      }
      this.emEscopo(ctx, () => {
        if (seta) {
          const s = caso.seta;
          if (!s) return;
          if ('k' in s && s.k === 'bloco') {
            if (expressao) ctx.yieldTipos = resultados;
            this.bloco(s, ctx);
          } else if ('k' in s && s.k === 'throw') {
            this.instr(s as Instr, ctx);
          } else {
            const tx = this.expr(s as Expr, ctx);
            if (expressao) resultados.push(tx);
            else if (!['atrib', 'chamada', 'novo', 'posfixo'].includes((s as Expr).k) && !((s as Expr).k === 'unario' && ['++', '--'].includes((s as Extract<Expr, { k: 'unario' }>).op))) {
              this.erro(ctx.classe, (s as Expr).pos, 'not a statement');
            }
          }
        } else {
          if (expressao) ctx.yieldTipos = resultados;
          for (const x of caso.corpo) this.instr(x, ctx);
        }
      });
    }
    ctx.yieldTipos = yieldSalvo;
    ctx.switches--;
    if (expressao) {
      if (!temPadrao) {
        const exaustivo = ehEnum && t.k === 'classe' && t.c.constantes.every(n => vistos.has(`e:${n}`));
        if (!exaustivo) this.erro(ctx.classe, pos, 'the switch expression does not cover all possible input values');
      }
      if (!resultados.length) return ERRO;
      return this.lub(resultados);
    }
    return VOID;
  }

  /* ── Conversões ────────────────────────────────────────────────────── */

  msgIncompativel(de: Tipo, para: Tipo, constanteInt?: number): string {
    void constanteInt;
    const pd = semCaixa(de);
    if (pd.k === 'prim' && para.k === 'prim' && pd.nome !== 'boolean' && para.nome !== 'boolean' && de.k === 'prim') {
      return `incompatible types: possible lossy conversion from ${nomeDoTipo(de)} to ${nomeDoTipo(para)}`;
    }
    return `incompatible types: ${nomeDoTipo(de)} cannot be converted to ${nomeDoTipo(para)}`;
  }

  /** O valor da expressão, se ela é constante — para o `char c = 65;` e o `case`. */
  valorConstante(e: Expr): number | string | boolean | undefined {
    switch (e.k) {
      case 'num': {
        if (e.tipo === 'int') return parseIntJava(e.v) ?? undefined;
        if (e.tipo === 'long') return undefined;
        return Number(e.v.replace(/_/g, ''));
      }
      case 'char': return e.v.charCodeAt(0);
      case 'texto': return e.v;
      case 'bool': return e.v;
      case 'paren': return this.valorConstante(e.e);
      case 'unario': {
        const v = this.valorConstante(e.e);
        if (typeof v !== 'number') return e.op === '!' && typeof v === 'boolean' ? !v : undefined;
        if (e.op === '-') return -v;
        if (e.op === '+') return v;
        if (e.op === '~') return ~v;
        return undefined;
      }
      case 'binario': {
        const a = this.valorConstante(e.a);
        const b = this.valorConstante(e.b);
        if (typeof a === 'number' && typeof b === 'number') {
          const t = this.a.tipos.get(e);
          const inteiro = t && t.k === 'prim' && t.nome === 'int';
          switch (e.op) {
            case '+': return inteiro ? (a + b) | 0 : a + b;
            case '-': return inteiro ? (a - b) | 0 : a - b;
            case '*': return inteiro ? Math.imul(a, b) : a * b;
            case '/': return b === 0 && inteiro ? undefined : inteiro ? Math.trunc(a / b) : a / b;
            case '%': return b === 0 && inteiro ? undefined : a % b;
            default: return undefined;
          }
        }
        if (e.op === '+' && (typeof a === 'string' || typeof b === 'string') && a !== undefined && b !== undefined) return String(a) + String(b);
        return undefined;
      }
      case 'nome': {
        const s = this.a.simbolos.get(e);
        if (s?.k === 'campo' && s.f.mods.has('final') && s.f.mods.has('static') && s.f.declarador?.e) return this.valorConstante(s.f.declarador.e);
        if (s?.k === 'local' && s.l.final) return undefined;
        return undefined;
      }
      case 'membro': {
        const s = this.a.simbolos.get(e);
        if (s?.k === 'campo' && s.f.mods.has('final') && s.f.mods.has('static') && s.f.declarador?.e) return this.valorConstante(s.f.declarador.e);
        return undefined;
      }
      default: return undefined;
    }
  }

  constanteInt(e: Expr): number | undefined {
    const t = this.a.tipos.get(e);
    if (!t || t.k !== 'prim' || !['int', 'char', 'short', 'byte'].includes(t.nome)) return undefined;
    const v = this.valorConstante(e);
    return typeof v === 'number' ? v : undefined;
  }

  /** Confere que o valor cabe no lugar, e anota a conversão. */
  atribuirA(e: Expr, ctx: Ctx, para: Tipo, contexto: 'atrib' | 'arg' = 'atrib'): Tipo {
    if (e.k === 'inicVetor') {
      if (para.k !== 'vetor') {
        if (para.k !== 'erro') this.erro(ctx.classe, e.pos, `illegal initializer for ${nomeDoTipo(para)}`);
        for (const x of e.itens) this.expr(x, ctx);
        return ERRO;
      }
      for (const x of e.itens) this.atribuirA(x, ctx, para.t);
      this.a.tipos.set(e, para);
      return para;
    }
    const t = this.expr(e, ctx, para);
    if (t.k === 'erro' || para.k === 'erro') return t;
    if (e.k === 'lambda' || e.k === 'refMetodo') return t;
    const k = contexto === 'atrib' ? this.constanteInt(e) : undefined;
    if (t.k === 'void') {
      this.erro(ctx.classe, e.pos, `incompatible types: void cannot be converted to ${nomeDoTipo(para)}`);
      return ERRO;
    }
    if (!atribuivel(t, para, k)) {
      this.erro(ctx.classe, e.pos, this.msgIncompativel(t, para, k));
      return ERRO;
    }
    this.a.conversoes.set(e, para);
    return para;
  }

  /* ── Expressões ────────────────────────────────────────────────────── */

  expr(e: Expr, ctx: Ctx, esperado?: Tipo): Tipo {
    let t: Tipo;
    try {
      t = this.exprSemAnotar(e, ctx, esperado);
    } catch (x) {
      if (x instanceof ErroDeTipo) t = ERRO;
      else throw x;
    }
    this.a.tipos.set(e, t);
    return t;
  }

  tipoString(): Tipo {
    return tipoDaClasse(this.a.classes.get('java.lang.String')!);
  }

  exprSemAnotar(e: Expr, ctx: Ctx, esperado?: Tipo): Tipo {
    switch (e.k) {
      case 'num': {
        if (e.tipo === 'int') {
          if (parseIntJava(e.v) === null) {
            this.erro(ctx.classe, e.pos, 'integer number too large');
            return ERRO;
          }
          return INT;
        }
        if (e.tipo === 'long') {
          if (parseLongJava(e.v) === null) {
            this.erro(ctx.classe, e.pos, 'integer number too large');
            return ERRO;
          }
          return LONG;
        }
        return e.tipo === 'float' ? FLOAT : DOUBLE;
      }
      case 'texto': return this.tipoString();
      case 'char': return CHAR;
      case 'bool': return BOOLEAN;
      case 'null': return NULO;
      case 'paren': {
        const t = this.expr(e.e, ctx, esperado);
        return t;
      }
      case 'this': {
        if (ctx.estatico) {
          this.erro(ctx.classe, e.pos, 'non-static variable this cannot be referenced from a static context');
          return ERRO;
        }
        return tipoDaClasse(ctx.classe, ctx.classe.genericos);
      }
      case 'super': {
        this.erro(ctx.classe, e.pos, "'.' expected");
        return ERRO;
      }
      case 'nome': return this.nome(e, ctx);
      case 'membro': return this.membro(e, ctx);
      case 'classe': {
        const t = this.resolverTipo(e.t, ctx.arquivo, ctx.classe, ctx.vars);
        const cl = this.a.classes.get('java.lang.Class')!;
        return { k: 'classe', c: cl, args: [t.k === 'prim' ? (caixaDe(t.nome) ?? t) : t] };
      }
      case 'chamada': return this.chamada(e, ctx, esperado);
      case 'novo': return this.novoObjeto(e, ctx, esperado);
      case 'novoVetor': {
        let base = this.resolverTipo(e.t, ctx.arquivo, ctx.classe, ctx.vars);
        for (const d of e.dims) this.atribuirA(d, ctx, INT);
        if (base.k === 'erro') return ERRO;
        let t: Tipo = base;
        for (let k = 0; k < e.dims.length + e.vazias; k++) t = { k: 'vetor', t };
        if (e.itens) {
          const elem = (t as Extract<Tipo, { k: 'vetor' }>).t;
          for (const x of e.itens) this.atribuirA(x, ctx, elem);
        }
        base = t;
        return base;
      }
      case 'inicVetor': {
        this.erro(ctx.classe, e.pos, 'illegal start of expression');
        return ERRO;
      }
      case 'indice': {
        const t = this.expr(e.alvo, ctx);
        this.atribuirA(e.i, ctx, INT);
        if (t.k === 'erro') return ERRO;
        if (t.k !== 'vetor') {
          this.erro(ctx.classe, e.pos, `array required, but ${nomeDoTipo(t)} found`);
          return ERRO;
        }
        return t.t;
      }
      case 'lambda': return this.lambda(e, ctx, esperado);
      case 'refMetodo': return this.refMetodo(e, ctx, esperado);
      case 'unario': return this.unario(e, ctx);
      case 'posfixo': {
        const t = this.expr(e.e, ctx);
        this.conferirAlvoDeAtribuicao(e.e, ctx);
        const st = semCaixa(t);
        if (t.k !== 'erro' && !ehNumerico(st)) {
          this.erro(ctx.classe, e.pos, `bad operand type ${nomeDoTipo(t)} for unary operator '${e.op}'`);
          return ERRO;
        }
        return t;
      }
      case 'binario': return this.binario(e, ctx);
      case 'atrib': return this.atribuicao(e, ctx);
      case 'cond': {
        this.condicao(e.c, ctx);
        const a = this.expr(e.a, ctx, esperado);
        const b = this.expr(e.b, ctx, esperado);
        if (a.k === 'erro' || b.k === 'erro') return ERRO;
        if (esperado && esperado.k !== 'void' && !(esperado.k === 'prim') && (a.k !== 'prim' || b.k !== 'prim')) {
          /* Condicional de referência num contexto de atribuição: cada lado vai para o tipo esperado. */
          for (const [x, tx] of [[e.a, a], [e.b, b]] as [Expr, Tipo][]) {
            if (!atribuivel(tx, esperado, this.constanteInt(x))) {
              this.erro(ctx.classe, x.pos, this.msgIncompativel(tx, esperado));
              return ERRO;
            }
            this.a.conversoes.set(x, esperado);
          }
          return esperado;
        }
        const r = this.tipoDoCondicional(a, b);
        this.a.conversoes.set(e.a, r);
        this.a.conversoes.set(e.b, r);
        return r;
      }
      case 'instanceof': {
        const t = this.expr(e.e, ctx);
        const alvo = this.resolverTipo(e.t, ctx.arquivo, ctx.classe, ctx.vars);
        this.a.tiposDoInstanceof.set(e, alvo);
        if (t.k !== 'erro' && alvo.k !== 'erro') {
          if (t.k === 'prim') {
            this.erro(ctx.classe, e.e.pos, `unexpected type\n  required: reference\n  found:    ${nomeDoTipo(t)}`);
          } else if (!castAceito(t, alvo)) {
            this.erro(ctx.classe, e.pos, `incompatible types: ${nomeDoTipo(t)} cannot be converted to ${nomeDoTipo(alvo)}`);
          }
        }
        if (e.nome) this.declararLocal(ctx, e.nome, alvo, e.iniNome, false, e);
        return BOOLEAN;
      }
      case 'cast': {
        const alvo = this.resolverTipo(e.t, ctx.arquivo, ctx.classe, ctx.vars);
        const t = this.expr(e.e, ctx, alvo);
        if (t.k !== 'erro' && alvo.k !== 'erro' && !castAceito(t, alvo)) {
          this.erro(ctx.classe, e.pos, `incompatible types: ${nomeDoTipo(t)} cannot be converted to ${nomeDoTipo(alvo)}`);
          return ERRO;
        }
        return alvo;
      }
      case 'switch': return this.switchCorpo(e.e, e.casos, e.seta, ctx, true, e.pos);
    }
  }

  tipoDoCondicional(a: Tipo, b: Tipo): Tipo {
    if (mesmoTipo(a, b)) return a;
    const pa = semCaixa(a);
    const pb = semCaixa(b);
    if (pa.k === 'prim' && pb.k === 'prim') {
      if (pa.nome === 'boolean' && pb.nome === 'boolean') return BOOLEAN;
      if (pa.nome !== 'boolean' && pb.nome !== 'boolean') return promover(pa, pb) ?? ERRO;
    }
    if (a.k === 'null') return b.k === 'prim' ? caixaDe(b.nome) ?? b : b;
    if (b.k === 'null') return a.k === 'prim' ? caixaDe(a.nome) ?? a : a;
    return this.lub([a, b]);
  }

  /* ── Nomes ─────────────────────────────────────────────────────────── */

  nome(e: Extract<Expr, { k: 'nome' }>, ctx: Ctx): Tipo {
    const l = ctx.escopo.achar(e.nome);
    if (l) {
      this.a.simbolos.set(e, { k: 'local', l });
      if (ctx.fronteira && !this.dentroDe(ctx.escopo, ctx.fronteira, e.nome)) this.capturas.push({ l, pos: e.pos, classe: ctx.classe, em: ctx.capturaEm });
      return l.t;
    }
    const c = this.campoVisivel(e.nome, ctx);
    if (c) {
      if (c.erro) return ERRO;
      this.a.simbolos.set(e, { k: 'campo', f: c.f, estatico: c.f.mods.has('static'), externa: c.externa });
      if (!c.f.mods.has('static') && c.estaticoNoCaminho) {
        this.erro(ctx.classe, e.pos, `non-static variable ${e.nome} cannot be referenced from a static context`);
        return ERRO;
      }
      return c.t;
    }
    const cl = this.acharTipoNoContexto(e.nome, ctx);
    if (cl) {
      this.a.simbolos.set(e, { k: 'classe', c: cl });
      return tipoDaClasse(cl);
    }
    if (this.pacotes.has(e.nome)) {
      this.a.simbolos.set(e, { k: 'pacote', nome: e.nome });
      return ERRO;
    }
    this.erro(ctx.classe, e.pos, `cannot find symbol\n  symbol:   variable ${e.nome}\n  location: ${this.lugarDaClasse(ctx.classe)}`);
    throw new ErroDeTipo();
  }

  /**
   * Os locais de fora lidos dentro de lambda ou de classe interna, e as
   * atribuições a locais. Quem confere que a variável capturada é
   * efetivamente final é a análise de fluxo, no fim — como no `javac` —,
   * porque só depois de ler o método inteiro se sabe se ela mudou.
   */
  capturas: { l: Local; pos: number; classe: Classe; em: 'lambda' | 'classe' }[] = [];
  atribs: { l: Local; pos: number; classe: Classe; fora?: 'lambda' | 'classe' }[] = [];

  dentroDe(e: Escopo, fronteira: Escopo, nome: string): boolean {
    for (let k: Escopo | null = e; k; k = k.pai) {
      if (k.nomes.has(nome)) return true;
      if (k === fronteira) return false;
    }
    return false;
  }

  acharTipoNoContexto(nome: string, ctx: Ctx): Classe | null {
    const v = ctx.vars.get(nome);
    if (v && v.k === 'classe') return v.c;
    return this.acharClasse(nome, ctx.arquivo, ctx.classe);
  }

  /** O campo pelo nome simples: na classe, nas mães, e nas classes de fora. */
  campoVisivel(nome: string, ctx: Ctx): { f: Campo; t: Tipo; externa: Classe | null; estaticoNoCaminho: boolean; erro?: boolean } | null {
    let estatico = ctx.estatico;
    for (let c: Classe | null = ctx.classe; c; c = c.externa) {
      const self = tipoDaClasse(c, c.genericos);
      const r = this.campoDoTipo(self, nome);
      if (r) {
        const acesso = this.acessivel(r.f, ctx.classe);
        if (!acesso) {
          this.erro(ctx.classe, -1, '');
        }
        return { f: r.f, t: r.t, externa: c === ctx.classe ? null : c, estaticoNoCaminho: estatico };
      }
      if (c.mods.has('static') || c.tipo !== 'class') estatico = true;
    }
    /* `import static java.lang.Math.*`. */
    for (const imp of ctx.arquivo.imports) {
      if (!imp.estatico) continue;
      const dono = imp.todos ? this.porQualificado(imp.nome) : imp.nome.endsWith(`.${nome}`) ? this.porQualificado(imp.nome.slice(0, imp.nome.lastIndexOf('.'))) : null;
      const f = dono?.campos.get(nome);
      if (f && f.mods.has('static')) return { f, t: f.t, externa: null, estaticoNoCaminho: false };
    }
    return null;
  }

  campoDoTipo(t: Tipo, nome: string): { f: Campo; t: Tipo } | null {
    const vistos = new Set<Classe>();
    const ir = (x: Tipo | null): { f: Campo; t: Tipo } | null => {
      if (!x || x.k !== 'classe' || vistos.has(x.c)) return null;
      vistos.add(x.c);
      const f = x.c.campos.get(nome);
      if (f) return { f, t: substituir(f.t, substituicaoDe(x)) };
      for (const s of supertipos(x)) {
        const r = ir(s);
        if (r) return r;
      }
      return null;
    };
    if (t.k === 'var') return t.limite ? this.campoDoTipo(t.limite, nome) : null;
    return ir(t);
  }

  acessivel(f: { mods: Set<string>; dono: Classe }, de: Classe): boolean {
    if (f.mods.has('public')) return true;
    if (f.mods.has('private')) return this.topo(f.dono) === this.topo(de);
    if (f.dono.pacote === de.pacote) return true;
    if (f.mods.has('protected')) return ehSubclasse(de, f.dono) || (de.externa ? this.acessivel(f, de.externa) : false);
    return false;
  }

  membro(e: Extract<Expr, { k: 'membro' }>, ctx: Ctx): Tipo {
    /* Nome qualificado de pacote: `java.util.List`. */
    if (e.alvo.k === 'super') {
      if (ctx.estatico) {
        this.erro(ctx.classe, e.alvo.pos, 'non-static variable super cannot be referenced from a static context');
        return ERRO;
      }
      const mae = ctx.classe.mae ?? objeto();
      const r = this.campoDoTipo(mae, e.nome);
      if (!r) {
        this.erro(ctx.classe, e.pos, `cannot find symbol\n  symbol: variable ${e.nome}`);
        return ERRO;
      }
      this.a.simbolos.set(e, { k: 'campo', f: r.f, estatico: r.f.mods.has('static'), externa: null });
      return r.t;
    }
    const alvoT = this.alvoDeMembro(e.alvo, ctx);
    if (alvoT === 'pacote') {
      const nomePac = this.nomeDoPacote(e.alvo)!;
      const q = `${nomePac}.${e.nome}`;
      const cl = this.porQualificado(q);
      if (cl) {
        this.a.simbolos.set(e, { k: 'classe', c: cl });
        return tipoDaClasse(cl);
      }
      if (this.pacotes.has(q)) {
        this.a.simbolos.set(e, { k: 'pacote', nome: q });
        return ERRO;
      }
      this.erro(ctx.classe, e.pos, `package ${nomePac} does not exist`);
      throw new ErroDeTipo();
    }
    if (alvoT.k === 'erro') return ERRO;
    const s = this.a.simbolos.get(e.alvo);
    const estatico = s?.k === 'classe';
    if (alvoT.k === 'vetor') {
      if (e.nome === 'length' && !estatico) {
        this.a.simbolos.set(e, { k: 'comprimento' });
        return INT;
      }
      this.erro(ctx.classe, e.pos, `cannot find symbol\n  symbol:   variable ${e.nome}\n  location: ${this.lugarDoAlvo(e.alvo, alvoT)}`);
      throw new ErroDeTipo();
    }
    if (alvoT.k === 'prim') {
      this.erro(ctx.classe, e.pos, `${nomeDoTipo(alvoT)} cannot be dereferenced`);
      throw new ErroDeTipo();
    }
    if (estatico && s?.k === 'classe') {
      const interna = this.internaHerdada(s.c, e.nome);
      const r = this.campoDoTipo(alvoT, e.nome);
      if (!r && interna) {
        this.a.simbolos.set(e, { k: 'classe', c: interna });
        return tipoDaClasse(interna);
      }
    }
    const r = this.campoDoTipo(alvoT, e.nome);
    if (!r) {
      this.erro(ctx.classe, e.pos, `cannot find symbol\n  symbol:   variable ${e.nome}\n  location: ${this.lugarDoAlvo(e.alvo, alvoT)}`);
      throw new ErroDeTipo();
    }
    if (!this.acessivel(r.f, ctx.classe)) {
      this.erro(ctx.classe, e.pos, `${e.nome} has ${r.f.mods.has('private') ? 'private' : r.f.mods.has('protected') ? 'protected' : 'package-private'} access in ${nomeDaClasse(r.f.dono)}`);
      throw new ErroDeTipo();
    }
    if (estatico && !r.f.mods.has('static')) {
      this.erro(ctx.classe, e.pos, `non-static variable ${e.nome} cannot be referenced from a static context`);
      throw new ErroDeTipo();
    }
    this.a.simbolos.set(e, { k: 'campo', f: r.f, estatico: r.f.mods.has('static'), externa: null });
    return r.t;
  }

  nomeDoPacote(e: Expr): string | null {
    const s = this.a.simbolos.get(e);
    return s?.k === 'pacote' ? s.nome : null;
  }

  /** O tipo do alvo de um membro, ou `'pacote'` quando ele é um pedaço do nome de um pacote. */
  alvoDeMembro(alvo: Expr, ctx: Ctx): Tipo | 'pacote' {
    if (alvo.k === 'nome' && !ctx.escopo.achar(alvo.nome) && !this.campoVisivel(alvo.nome, ctx) && !this.acharTipoNoContexto(alvo.nome, ctx)) {
      if (this.pacotes.has(alvo.nome)) {
        this.a.simbolos.set(alvo, { k: 'pacote', nome: alvo.nome });
        return 'pacote';
      }
    }
    const t = this.expr(alvo, ctx);
    if (this.a.simbolos.get(alvo)?.k === 'pacote') return 'pacote';
    return t;
  }

  lugarDoAlvo(alvo: Expr, t: Tipo): string {
    const s = this.a.simbolos.get(alvo);
    if (s?.k === 'classe') return this.lugarDaClasse(s.c);
    if (s?.k === 'local') return `variable ${s.l.nome} of type ${nomeDoTipo(t)}`;
    if (s?.k === 'campo') return `variable ${s.f.nome} of type ${nomeDoTipo(t)}`;
    if (t.k === 'classe') return this.lugarDaClasse(t.c);
    return `class ${nomeDoTipo(t)}`;
  }

  /* ── Operadores ────────────────────────────────────────────────────── */

  unario(e: Extract<Expr, { k: 'unario' }>, ctx: Ctx): Tipo {
    const t = this.expr(e.e, ctx);
    if (t.k === 'erro') return ERRO;
    const st = semCaixa(t);
    const ruim = () => {
      this.erro(ctx.classe, e.pos, `bad operand type ${nomeDoTipo(t)} for unary operator '${e.op}'`);
      return ERRO;
    };
    switch (e.op) {
      case '!':
        if (!ehPrim(st, 'boolean')) return ruim();
        return BOOLEAN;
      case '++':
      case '--':
        this.conferirAlvoDeAtribuicao(e.e, ctx);
        if (!ehNumerico(st)) return ruim();
        return t;
      case '~':
        if (!ehInteiro(st)) return ruim();
        return ehPrim(st, 'long') ? LONG : INT;
      default:
        if (!ehNumerico(st)) return ruim();
        return promover(st, INT) ?? ERRO;
    }
  }

  binario(e: Extract<Expr, { k: 'binario' }>, ctx: Ctx): Tipo {
    const a = this.expr(e.a, ctx);
    const b = this.expr(e.b, ctx);
    if (a.k === 'erro' || b.k === 'erro') return ERRO;
    const str = this.tipoString();
    const ruim = () => {
      this.erro(ctx.classe, e.pos, `bad operand types for binary operator '${e.op}'\n  first type:  ${nomeDoTipo(a)}\n  second type: ${nomeDoTipo(b)}`);
      return ERRO;
    };
    const pa = semCaixa(a);
    const pb = semCaixa(b);
    switch (e.op) {
      case '+':
        if (mesmoTipo(a, str) || mesmoTipo(b, str)) {
          if (a.k === 'void' || b.k === 'void') return ruim();
          return str;
        }
        return promover(a, b) ?? ruim();
      case '-': case '*': case '/': case '%':
        return promover(a, b) ?? ruim();
      case '<<': case '>>': case '>>>':
        if (!ehInteiro(pa) || !ehInteiro(pb)) return ruim();
        return ehPrim(pa, 'long') ? LONG : INT;
      case '<': case '>': case '<=': case '>=':
        if (!promover(a, b)) return ruim();
        return BOOLEAN;
      case '&&': case '||':
        if (!ehPrim(pa, 'boolean') || !ehPrim(pb, 'boolean')) return ruim();
        return BOOLEAN;
      case '&': case '|': case '^':
        if (ehPrim(pa, 'boolean') && ehPrim(pb, 'boolean')) return BOOLEAN;
        if (ehInteiro(pa) && ehInteiro(pb)) return promover(pa, pb) ?? ruim();
        return ruim();
      case '==': case '!=': {
        if (pa.k === 'prim' && pb.k === 'prim' && (a.k === 'prim' || b.k === 'prim')) {
          if ((pa.nome === 'boolean') !== (pb.nome === 'boolean')) return ruim();
          return BOOLEAN;
        }
        if (a.k === 'prim' || b.k === 'prim') {
          if (a.k === 'null' || b.k === 'null') return ruim();
          return ruim();
        }
        if (!castAceito(a, b)) {
          this.erro(ctx.classe, e.pos, `incomparable types: ${nomeDoTipo(a)} and ${nomeDoTipo(b)}`);
          return ERRO;
        }
        return BOOLEAN;
      }
      default:
        return ruim();
    }
  }

  conferirAlvoDeAtribuicao(alvo: Expr, ctx: Ctx) {
    let x = alvo;
    while (x.k === 'paren') x = x.e;
    if (x.k !== 'nome' && x.k !== 'membro' && x.k !== 'indice') {
      this.erro(ctx.classe, alvo.pos, 'unexpected type\n  required: variable\n  found:    value');
      return;
    }
    const s = this.a.simbolos.get(x);
    if (s?.k === 'local') {
      /* O `final` sem valor na declaração pode receber um: quem confere que é um só é o fluxo. */
      if (s.l.final && s.l.temInicial) {
        this.erro(ctx.classe, x.pos, s.l.param ? `final parameter ${s.l.nome} may not be assigned` : `cannot assign a value to final variable ${s.l.nome}`);
      }
      const fora = ctx.fronteira && !this.dentroDe(ctx.escopo, ctx.fronteira, s.l.nome) ? ctx.capturaEm : undefined;
      this.atribs.push({ l: s.l, pos: x.pos, classe: ctx.classe, fora });
    } else if (s?.k === 'campo') {
      if (s.f.mods.has('final')) {
        const noConstrutor = (ctx.construtor && !s.f.mods.has('static') && s.f.dono === ctx.classe && (x.k === 'nome' || (x.k === 'membro' && x.alvo.k === 'this')))
          || (!ctx.metodo && s.f.dono === ctx.classe);
        if (!noConstrutor || s.f.declarador?.e || s.f.componente && !ctx.construtor) {
          this.erro(ctx.classe, x.pos, `cannot assign a value to final variable ${s.f.nome}`);
        }
      }
    } else if (s?.k === 'comprimento') {
      this.erro(ctx.classe, x.pos, 'cannot assign a value to final variable length');
    }
  }

  atribuicao(e: Extract<Expr, { k: 'atrib' }>, ctx: Ctx): Tipo {
    const alvo = this.expr(e.alvo, ctx);
    this.conferirAlvoDeAtribuicao(e.alvo, ctx);
    if (e.op === '=') {
      if (alvo.k === 'erro') {
        this.expr(e.e, ctx);
        return ERRO;
      }
      this.atribuirA(e.e, ctx, alvo);
      return alvo;
    }
    const v = this.expr(e.e, ctx);
    if (alvo.k === 'erro' || v.k === 'erro') return ERRO;
    const op = e.op.slice(0, -1);
    const str = this.tipoString();
    if (op === '+' && mesmoTipo(alvo, str)) return alvo;
    const r = ['<<', '>>'].includes(op) ? (ehInteiro(semCaixa(alvo)) && ehInteiro(semCaixa(v)) ? alvo : null) : promover(alvo, v);
    if (!r || (['&', '|', '^'].includes(op) && !ehInteiro(semCaixa(alvo)) && !ehPrim(semCaixa(alvo), 'boolean'))) {
      this.erro(ctx.classe, e.pos, `bad operand types for binary operator '${op}'\n  first type:  ${nomeDoTipo(alvo)}\n  second type: ${nomeDoTipo(v)}`);
      return ERRO;
    }
    return alvo;
  }

  /* ── Chamadas ──────────────────────────────────────────────────────── */

  /** Os métodos com o nome, na classe e nas mães, com o tipo de onde vieram. */
  metodosDoTipo(t: Tipo, nome: string): { m: Metodo; de: Tipo }[] {
    const r: { m: Metodo; de: Tipo }[] = [];
    const vistos = new Set<Classe>();
    const ir = (x: Tipo | null) => {
      if (!x || x.k !== 'classe' || vistos.has(x.c)) return;
      vistos.add(x.c);
      for (const m of x.c.metodos) {
        if (m.nome !== nome) continue;
        /* O que a classe de baixo já sobrescreveu não entra de novo. */
        const ja = r.some(o => o.m.params.length === m.params.length && o.m.params.every((p, i) => mesmoTipo(apagar(substituir(p, substituicaoDe(o.de))), apagar(substituir(m.params[i], substituicaoDe(x))))));
        if (!ja) r.push({ m, de: x });
      }
      for (const s of supertipos(x)) ir(s);
    };
    if (t.k === 'var') {
      if (t.limite) return this.metodosDoTipo(t.limite, nome);
      return this.metodosDoTipo(objeto(), nome);
    }
    if (t.k === 'vetor') return this.metodosDoTipo(objeto(), nome);
    ir(t);
    if (t.k === 'classe' && t.c.tipo === 'interface') ir(objeto());
    return r;
  }

  chamada(e: Extract<Expr, { k: 'chamada' }>, ctx: Ctx, esperado?: Tipo): Tipo {
    const alvo = e.alvo;
    /* `this(...)` e `super(...)` no construtor. */
    if (alvo.k === 'this' || alvo.k === 'super') {
      const c = alvo.k === 'this' ? ctx.classe : ctx.classe.mae?.k === 'classe' ? ctx.classe.mae.c : null;
      if (!c) return VOID;
      if (!ctx.construtor) {
        this.erro(ctx.classe, e.pos, `call to ${alvo.k} must be first statement in constructor`);
        return VOID;
      }
      const dono = alvo.k === 'this' ? tipoDaClasse(c, c.genericos) : ctx.classe.mae!;
      return this.invocar(e, c.construtores.map(m => ({ m, de: dono })), dono, ctx, null, `constructor ${c.nome} in ${this.lugarDaClasse(c)}`, alvo.pos, esperado, false, true, 'constructor', c.nome, c);
    }
    let nome: string;
    let posNome: number;
    let tipoAlvo: Tipo | null = null;
    let doSuper = false;
    let estaticoAlvo = false;
    if (alvo.k === 'nome') {
      nome = alvo.nome;
      posNome = alvo.pos;
    } else if (alvo.k === 'membro') {
      nome = alvo.nome;
      posNome = alvo.pos;
      if (alvo.alvo.k === 'super') {
        if (ctx.estatico) {
          this.erro(ctx.classe, alvo.alvo.pos, 'non-static variable super cannot be referenced from a static context');
          for (const a of e.args) this.expr(a, ctx);
          return ERRO;
        }
        doSuper = true;
        tipoAlvo = ctx.classe.mae ?? objeto();
        /* `Interface.super.metodo()` fica de fora. */
      } else {
        const t = this.alvoDeMembro(alvo.alvo, ctx);
        if (t === 'pacote') {
          this.erro(ctx.classe, alvo.alvo.pos, `cannot find symbol\n  symbol:   class ${(alvo.alvo as { nome?: string }).nome ?? ''}`);
          for (const a of e.args) this.expr(a, ctx);
          return ERRO;
        }
        if (t.k === 'erro') {
          for (const a of e.args) this.expr(a, ctx);
          return ERRO;
        }
        if (t.k === 'prim') {
          this.erro(ctx.classe, alvo.pos, `${nomeDoTipo(t)} cannot be dereferenced`);
          for (const a of e.args) this.expr(a, ctx);
          return ERRO;
        }
        tipoAlvo = t;
        estaticoAlvo = this.a.simbolos.get(alvo.alvo)?.k === 'classe';
      }
    } else {
      this.expr(alvo, ctx);
      this.erro(ctx.classe, e.pos, 'not a statement');
      return ERRO;
    }
    if (tipoAlvo) {
      const cands = this.metodosDoTipo(tipoAlvo, nome);
      const lugar = this.lugarDoAlvo(alvo.k === 'membro' ? alvo.alvo : alvo, tipoAlvo);
      return this.invocar(e, cands, tipoAlvo, ctx, estaticoAlvo ? 'estatico' : null, lugar, posNome, esperado, doSuper, false, 'method', nome, null);
    }
    /* Sem alvo: os métodos da classe, das mães e das classes de fora, e os importados estáticos. */
    for (let c: Classe | null = ctx.classe; c; c = c.externa) {
      const self = tipoDaClasse(c, c.genericos);
      const cands = this.metodosDoTipo(self, nome);
      if (cands.length) {
        let estatico = ctx.estatico;
        for (let k: Classe | null = ctx.classe; k && k !== c; k = k.externa) if (k.mods.has('static') || k.tipo !== 'class') estatico = true;
        return this.invocar(e, cands, self, ctx, estatico ? 'contextoEstatico' : null, this.lugarDaClasse(ctx.classe), posNome, esperado, false, false, 'method', nome, null, c === ctx.classe ? null : c);
      }
    }
    for (const imp of ctx.arquivo.imports) {
      if (!imp.estatico) continue;
      const dono = imp.todos ? this.porQualificado(imp.nome) : imp.nome.endsWith(`.${nome}`) ? this.porQualificado(imp.nome.slice(0, imp.nome.lastIndexOf('.'))) : null;
      if (!dono) continue;
      const cands = dono.metodos.filter(m => m.nome === nome && m.mods.has('static')).map(m => ({ m, de: tipoDaClasse(dono) }));
      if (cands.length) return this.invocar(e, cands, tipoDaClasse(dono), ctx, 'estatico', this.lugarDaClasse(dono), posNome, esperado, false, false, 'method', nome, null);
    }
    const tiposArgs = e.args.map(a => (a.k === 'lambda' || a.k === 'refMetodo' ? ERRO : this.expr(a, ctx)));
    this.erro(ctx.classe, posNome, `cannot find symbol\n  symbol:   method ${nome}(${tiposArgs.map(nomeDoTipo).join(',')})\n  location: ${this.lugarDaClasse(ctx.classe)}`);
    return ERRO;
  }

  /**
   * Escolhe o método e confere os argumentos. `estatico` diz de onde veio o
   * alvo: `'estatico'` é `Classe.metodo()`, e só vale método estático;
   * `'contextoEstatico'` é chamar sem alvo de dentro de método estático.
   */
  invocar(
    e: Extract<Expr, { k: 'chamada' }> | Extract<Expr, { k: 'novo' }>,
    cands: { m: Metodo; de: Tipo }[], dono: Tipo, ctx: Ctx, estatico: 'estatico' | 'contextoEstatico' | null, lugar: string,
    pos: number, esperado: Tipo | undefined, doSuper: boolean, construtorEncadeado: boolean, oque: 'method' | 'constructor', nome: string,
    classeDoConstrutor: Classe | null, externa: Classe | null = null,
  ): Tipo {
    const args = e.args;
    /* A lambda, a referência e a chamada genérica que só se resolve pelo parâmetro esperam a escolha do método. */
    const tipos = args.map(a => (a.k === 'lambda' || a.k === 'refMetodo' ? null : this.expr(a, ctx)));
    if (tipos.some(t => t?.k === 'erro')) {
      for (let k = 0; k < args.length; k++) if (tipos[k] === null) this.expr(args[k], ctx);
      return ERRO;
    }
    if (!cands.length) {
      const nomesArgs = tipos.map(t => (t ? nomeDoTipo(t) : '<lambda>'));
      this.erro(ctx.classe, pos, `cannot find symbol\n  symbol:   method ${nome}(${nomesArgs.join(',')})\n  location: ${lugar}`);
      for (let k = 0; k < args.length; k++) if (tipos[k] === null) this.expr(args[k], ctx);
      return ERRO;
    }
    const acessiveis = cands.filter(c => this.acessivel(c.m, ctx.classe));
    const r = this.escolherMetodo(acessiveis.map(c => c.m), args, tipos, ctx, dono, esperado, acessiveis.map(c => c.de));
    if (r.k !== 'ok') {
      if (!acessiveis.length) {
        const m = cands[0].m;
        this.erro(ctx.classe, pos, `${oque === 'constructor' ? `${nome}(${m.params.map(nomeDoTipo).join(',')})` : `${nome}(${m.params.map(nomeDoTipo).join(',')})`} has private access in ${nomeDaClasse(m.dono)}`);
        return ERRO;
      }
      const titulo = oque === 'constructor' ? `constructor ${nome} in ${this.lugarDaClasse(classeDoConstrutor ?? acessiveis[0].m.dono)}` : `method ${nome} in ${this.lugarDaClasse(acessiveis[0].m.dono)}`;
      this.reportarFalhaDeEscolha(r, acessiveis.map(c => c.m), tipos, pos, titulo, ctx, acessiveis[0].m.dono, oque, nome, args, acessiveis.map(c => c.de));
      for (let k = 0; k < args.length; k++) if (tipos[k] === null && args[k].k !== 'lambda' && args[k].k !== 'refMetodo') this.expr(args[k], ctx);
      return ERRO;
    }
    const m = r.m;
    if (estatico === 'estatico' && !m.mods.has('static') && !construtorEncadeado && oque === 'method') {
      this.erro(ctx.classe, pos, `non-static method ${nome}(${m.params.map(nomeDoTipo).join(',')}) cannot be referenced from a static context`);
      return ERRO;
    }
    if (estatico === 'contextoEstatico' && !m.mods.has('static')) {
      this.erro(ctx.classe, pos, `non-static method ${nome}(${m.params.map(nomeDoTipo).join(',')}) cannot be referenced from a static context`);
      return ERRO;
    }
    if (doSuper && m.mods.has('abstract')) {
      this.erro(ctx.classe, pos, `abstract method ${nome}(${m.params.map(nomeDoTipo).join(',')}) in ${nomeDaClasse(m.dono)} cannot be accessed directly`);
      return ERRO;
    }
    const thisDe = !m.mods.has('static') && e.k === 'chamada' && e.alvo.k === 'nome' ? (externa ?? ctx.classe) : null;
    this.a.chamadas.set(e, { m, varargs: r.varargs, doSuper: doSuper || construtorEncadeado, thisDe, subst: r.subst, params: r.params, ret: r.ret });
    /* Os argumentos: converter para o parâmetro, e as lambdas com o tipo dele. */
    for (let k = 0; k < args.length; k++) {
      const p = r.varargs && k >= m.params.length - 1 ? (r.params[m.params.length - 1] as Extract<Tipo, { k: 'vetor' }>).t : r.params[k];
      if (tipos[k] === null) this.expr(args[k], ctx, p);
      else {
        if (ehPoli(args[k]) && !cabeNoParametro(tipos[k]!, p)) this.expr(args[k], ctx, p);
        this.a.conversoes.set(args[k], p);
      }
    }
    if (oque === 'constructor' || construtorEncadeado) return VOID;
    /* `getClass()` devolve `Class<? extends |T|>`. */
    let ret = r.ret;
    if (m.nome === 'getClass' && m.params.length === 0 && ret.k === 'classe') ret = { k: 'classe', c: ret.c, args: [{ k: 'curinga', limite: { sentido: 'extends', t: apagar(dono) } }] };
    return ret;
  }

  /**
   * As três fases do JLS 15.12.2: sem caixa nem vararg, com caixa, com
   * vararg. Na primeira que tem aplicável, o mais específico vence.
   */
  escolherMetodo(cands: Metodo[], args: Expr[], tipos: (Tipo | null)[], ctx: Ctx, dono: Tipo, esperado: Tipo | undefined, donos?: Tipo[]): ResultadoDaEscolha {
    const falhas: Falha[] = [];
    for (const fase of [1, 2, 3] as const) {
      const ok: { m: Metodo; params: Tipo[]; ret: Tipo; subst: Substituicao; varargs: boolean }[] = [];
      falhas.length = 0;
      cands.forEach((m, idx) => {
        const de = donos?.[idx] ?? dono;
        const r = this.aplicavel(m, args, tipos, ctx, de, esperado, fase);
        if (r.ok) ok.push({ m, params: r.params, ret: r.ret, subst: r.subst, varargs: fase === 3 && m.varargs });
        else falhas.push({ m, motivo: r.motivo, arg: r.arg, paramsSubst: r.params });
      });
      if (ok.length) {
        const melhor = ok.filter(a => ok.every(b => a === b || this.maisEspecifico(a.m, b.m, a.params, b.params)));
        if (melhor.length === 1 || (melhor.length > 1 && melhor.every(x => x.m === melhor[0].m))) {
          const x = melhor[0];
          return { k: 'ok', m: x.m, params: x.params, ret: x.ret, subst: x.subst, varargs: x.varargs };
        }
        /* Dois igualmente específicos, um abstrato herdado e outro concreto: fica o concreto. */
        const concretos = melhor.filter(x => !x.m.mods.has('abstract'));
        if (concretos.length === 1) {
          const x = concretos[0];
          return { k: 'ok', m: x.m, params: x.params, ret: x.ret, subst: x.subst, varargs: x.varargs };
        }
        const escolhidos = melhor.length ? melhor : ok;
        if (escolhidos.length > 1 && escolhidos.every(x => x.m.mods.has('abstract'))) {
          const x = escolhidos[0];
          return { k: 'ok', m: x.m, params: x.params, ret: x.ret, subst: x.subst, varargs: x.varargs };
        }
        return { k: 'ambiguo', a: escolhidos[0].m, b: escolhidos[1]?.m ?? escolhidos[0].m };
      }
    }
    return { k: 'nenhum', falhas: [...falhas] };
  }

  maisEspecifico(a: Metodo, b: Metodo, pa: Tipo[], pb: Tipo[]): boolean {
    if (pa.length !== pb.length) return a.params.length >= b.params.length;
    return pa.every((p, i) => {
      const q = pb[i];
      if (p.k === 'prim' && q.k === 'prim') return alarga(p.nome, q.nome);
      return cabeNoParametro(p, q, true) || (p.k === 'prim' && q.k !== 'prim');
    });
  }

  /** O método serve para estes argumentos nesta fase? */
  aplicavel(m: Metodo, args: Expr[], tipos: (Tipo | null)[], ctx: Ctx, dono: Tipo, esperado: Tipo | undefined, fase: 1 | 2 | 3):
    { ok: true; params: Tipo[]; ret: Tipo; subst: Substituicao } | { ok: false; motivo: 'aridade' | 'argumento'; arg?: number; params: Tipo[] } {
    const sup = dono.k === 'classe' ? comoSuper(dono, m.dono) : null;
    const s0: Substituicao = sup ? substituicaoDe(sup) : new Map();
    /* O construtor com diamante: os genéricos da classe se deduzem como os de um método. */
    const diamante = m.construtor && dono.k === 'classe' && dono.c.genericos.length > 0 && dono.args.length === 0;
    const vars = [...m.genericos, ...(diamante && dono.k === 'classe' ? dono.c.genericos : [])];
    const vararg = fase === 3 && m.varargs;
    const n = m.params.length;
    if (vararg ? args.length < n - 1 : args.length !== n) return { ok: false, motivo: 'aridade', params: m.params.map(p => substituir(p, s0)) };
    const paramDe = (k: number, s: Substituicao): Tipo => {
      if (vararg && k >= n - 1) {
        const v = substituir(m.params[n - 1], s);
        return v.k === 'vetor' ? v.t : v;
      }
      return substituir(m.params[k], s);
    };
    /* Dedução: os genéricos do método saem dos argumentos, e o que sobrar, do tipo esperado. */
    const s: Substituicao = new Map(s0);
    if (vars.length) {
      const limites = new Map<number, Tipo[]>();
      const igualdades = new Map<number, Tipo>();
      const ids = new Set(vars.map(v => v.id));
      const unir = (p: Tipo, a: Tipo, sentido: 'sub' | 'igual' | 'super') => {
        if (p.k === 'var' && ids.has(p.id)) {
          const caixa = a.k === 'prim' ? caixaDe(a.nome) ?? a : a;
          if (caixa.k === 'null' || caixa.k === 'erro') return;
          if (sentido === 'igual') igualdades.set(p.id, caixa);
          else {
            let l = limites.get(p.id);
            if (!l) limites.set(p.id, (l = []));
            l.push(caixa);
          }
          return;
        }
        if (p.k === 'vetor' && a.k === 'vetor') return unir(p.t, a.t, sentido);
        if (p.k === 'curinga') {
          if (p.limite) unir(p.limite.t, a.k === 'curinga' ? (a.limite?.t ?? objeto()) : a, p.limite.sentido === 'extends' ? 'sub' : 'super');
          return;
        }
        if (p.k === 'classe' && (a.k === 'classe' || a.k === 'var')) {
          const asup = sentido === 'super' ? a : comoSuper(a, p.c);
          if (asup && asup.k === 'classe' && asup.c === p.c) {
            p.args.forEach((x, i) => {
              const y = asup.args[i];
              if (y) unir(x, y, x.k === 'curinga' ? 'sub' : 'igual');
            });
          } else if (sentido === 'super' && a.k === 'classe') {
            const psup = comoSuper(p, a.c);
            if (psup && psup.k === 'classe') psup.args.forEach((x, i) => { const y = a.args[i]; if (y) unir(x, y, 'igual'); });
          }
        }
      };
      /*
       * A chamada genérica no argumento entra por último: o tipo dela sem alvo
       * é o do limite (`List<Object>`), e ele não pode passar por cima do que o
       * tipo esperado diz. Só preenche o que ninguém mais preencheu.
       */
      for (let k = 0; k < args.length; k++) {
        const t = tipos[k];
        if (t && !ehPoli(args[k])) unir(paramDe(k, s0), t, 'sub');
      }
      if (esperado && esperado.k !== 'void' && esperado.k !== 'erro') {
        const ret = diamante ? dono : substituir(m.ret, s0);
        const alvoEsp = esperado.k === 'prim' ? caixaDe(esperado.nome) ?? esperado : esperado;
        if (ret.k === 'classe' && alvoEsp.k === 'classe') {
          const sup2 = comoSuper(diamante ? { k: 'classe', c: (dono as Extract<Tipo, { k: 'classe' }>).c, args: (dono as Extract<Tipo, { k: 'classe' }>).c.genericos } : ret, alvoEsp.c);
          if (sup2 && sup2.k === 'classe') {
            sup2.args.forEach((x, i) => {
              const y = alvoEsp.args[i];
              if (!y) return;
              if (y.k === 'curinga') { if (y.limite) unir(x, y.limite.t, y.limite.sentido === 'super' ? 'igual' : 'igual'); }
              else unir(x, y, 'igual');
            });
          }
        } else if (ret.k === 'var' && ids.has(ret.id) && !limites.has(ret.id) && !igualdades.has(ret.id)) {
          unir(ret, alvoEsp, 'super');
        }
      }
      for (let k = 0; k < args.length; k++) {
        const t = tipos[k];
        if (!t || !ehPoli(args[k])) continue;
        const sabidos = new Set([...igualdades.keys(), ...limites.keys()]);
        const salvoI = new Map(igualdades);
        const salvoL = new Map([...limites].map(([a, b]) => [a, [...b]]));
        unir(paramDe(k, s0), t, 'sub');
        for (const id of sabidos) {
          if (salvoI.has(id)) igualdades.set(id, salvoI.get(id)!);
          else igualdades.delete(id);
          if (salvoL.has(id)) limites.set(id, salvoL.get(id)!);
          else limites.delete(id);
        }
      }
      /* Lambdas e referências: os parâmetros que já se sabem permitem conhecer o retorno. */
      for (const v of vars) {
        const ig = igualdades.get(v.id);
        if (ig) s.set(v.id, ig);
        else {
          const l = limites.get(v.id);
          if (l && l.length) s.set(v.id, this.lub(l));
        }
      }
      for (let k = 0; k < args.length; k++) {
        if (tipos[k] !== null) continue;
        const p = paramDe(k, s);
        const sig = assinaturaFuncional(p);
        if (!sig) continue;
        const faltaNoRet = (x: Tipo): boolean => (x.k === 'var' && ids.has(x.id) && !s.has(x.id)) || (x.k === 'classe' && x.args.some(faltaNoRet)) || (x.k === 'curinga' && !!x.limite && faltaNoRet(x.limite.t));
        if (!faltaNoRet(sig.ret) && !sig.params.some(faltaNoRet)) continue;
        let paramsDaFuncao = sig.params;
        if (sig.params.some(faltaNoRet)) {
          /* A referência exata — `String::length`, um método só com esse nome — diz o tipo do primeiro parâmetro. */
          const arg = args[k];
          if (arg.k !== 'refMetodo' || !arg.alvo || !this.ehNomeDeTipo(arg.alvo, ctx)) continue;
          const tr = this.tipoDeNome(arg.alvo, ctx);
          const cs = tr ? this.metodosDoTipo(tr, arg.nome) : [];
          if (!tr || cs.length !== 1 || cs[0].m.mods.has('static') || cs[0].m.params.length !== sig.params.length - 1) continue;
          unir(sig.params[0], tr, 'sub');
          for (const v of vars) {
            if (s.has(v.id)) continue;
            const ig = igualdades.get(v.id);
            const l = limites.get(v.id);
            if (ig) s.set(v.id, ig);
            else if (l && l.length) s.set(v.id, this.lub(l));
          }
          const sig2 = assinaturaFuncional(paramDe(k, s));
          if (!sig2 || sig2.params.some(faltaNoRet)) continue;
          paramsDaFuncao = sig2.params;
        }
        const retLambda = this.tipoDeRetornoFuncional(args[k], paramsDaFuncao, ctx);
        if (retLambda) {
          const antes = new Map(igualdades);
          unir(assinaturaFuncional(paramDe(k, s))?.ret ?? sig.ret, retLambda, 'sub');
          for (const v of vars) {
            if (s.has(v.id)) continue;
            const ig = igualdades.get(v.id) ?? (antes.get(v.id));
            if (ig) s.set(v.id, ig);
            else {
              const l = limites.get(v.id);
              if (l && l.length) s.set(v.id, this.lub(l));
            }
          }
        }
      }
      for (const v of vars) if (!s.has(v.id)) s.set(v.id, v.limite ? substituir(v.limite, s) : objeto());
    }
    const params: Tipo[] = [];
    for (let k = 0; k < args.length; k++) {
      const p = paramDe(k, s);
      params.push(p);
      const t = tipos[k];
      if (t === null) {
        const arg = args[k];
        if (arg.k !== 'lambda' && arg.k !== 'refMetodo') {
          const t2 = this.retipar(arg, ctx, p);
          if (!t2 || !cabeNoParametro(t2, p, fase === 1)) return { ok: false, motivo: 'argumento', arg: k, params: m.params.map(x => substituir(x, s)) };
          continue;
        }
        const sig = assinaturaFuncional(p);
        if (!sig) return { ok: false, motivo: 'argumento', arg: k, params: m.params.map(x => substituir(x, s)) };
        if (arg.k === 'lambda' && arg.params.length !== sig.params.length) return { ok: false, motivo: 'argumento', arg: k, params: m.params.map(x => substituir(x, s)) };
        if (arg.k === 'lambda' && arg.corpo.k !== 'bloco' && sig.ret.k !== 'void' && !this.lambdaDevolveValor(arg)) {
          return { ok: false, motivo: 'argumento', arg: k, params: m.params.map(x => substituir(x, s)) };
        }
        if (arg.k === 'refMetodo' && !this.refServe(arg, sig.params, sig.ret, ctx)) return { ok: false, motivo: 'argumento', arg: k, params: m.params.map(x => substituir(x, s)) };
        continue;
      }
      let serve = fase === 1 ? cabeNoParametro(t, p, true) : cabeNoParametro(t, p);
      if (!serve && ehPoli(args[k])) {
        /* A chamada genérica no argumento se deduz pelo parâmetro: `sort(Comparator.reverseOrder())`. */
        const t2 = this.retipar(args[k], ctx, p);
        if (t2) serve = fase === 1 ? cabeNoParametro(t2, p, true) : cabeNoParametro(t2, p);
      }
      if (!serve) return { ok: false, motivo: 'argumento', arg: k, params: m.params.map(x => substituir(x, s)) };
    }
    const todos = vararg ? m.params.map(x => substituir(x, s)) : params;
    let ret = substituir(m.ret, s);
    if (diamante && dono.k === 'classe') {
      const novo: Tipo = { k: 'classe', c: dono.c, args: dono.c.genericos.map(g => s.get(g.id) ?? objeto()) };
      ret = novo;
    }
    return { ok: true, params: todos, ret, subst: s };
  }

  /** O tipo da expressão com outro tipo esperado, sem deixar erro nem anotação de pé. */
  retipar(e: Expr, ctx: Ctx, esperado?: Tipo): Tipo | null {
    const n = this.erros.length;
    const c = this.capturas.length;
    const at = this.atribs.length;
    const simpl = this.a.simplificada;
    const t = this.expr(e, ctx, esperado);
    const ok = this.erros.length === n && t.k !== 'erro';
    this.erros.length = n;
    this.capturas.length = c;
    this.atribs.length = at;
    this.a.simplificada = simpl;
    return ok ? t : null;
  }

  lambdaDevolveValor(l: Extract<Expr, { k: 'lambda' }>): boolean {
    const c = l.corpo as Expr;
    return c.k !== 'atrib' || true;
  }

  /** O tipo que a lambda ou a referência devolve, com estes parâmetros — para deduzir genéricos. */
  tipoDeRetornoFuncional(arg: Expr, params: Tipo[], ctx: Ctx): Tipo | null {
    if (arg.k === 'refMetodo') {
      const info = this.resolverRef(arg, params, null, ctx, false);
      return info?.ret ?? null;
    }
    if (arg.k !== 'lambda') return null;
    if (arg.params.length !== params.length) return null;
    const errosAntes = this.erros.length;
    const salvoTipos = new Map(this.a.tipos);
    let r: Tipo | null = null;
    this.emEscopo(ctx, () => {
      const fronteira = ctx.fronteira;
      ctx.fronteira = ctx.escopo;
      arg.params.forEach((p, i) => {
        const t = p.t ? this.resolverTipo(p.t, ctx.arquivo, ctx.classe, ctx.vars, false) : params[i];
        ctx.escopo.nomes.set(p.nome, { nome: p.nome, t, final: false, temInicial: true, pos: p.ini, id: proximoLocal++, param: true, dono: ctx.dono });
      });
      if (arg.corpo.k === 'bloco') {
        const salvo = ctx.retsDeLambda;
        ctx.retsDeLambda = [];
        const capt = this.capturas.length;
        const atr = this.atribs.length;
        this.bloco(arg.corpo, ctx, true);
        this.capturas.length = capt;
        this.atribs.length = atr;
        r = ctx.retsDeLambda.length ? this.lub(ctx.retsDeLambda.filter(x => x.k !== 'void')) : VOID;
        ctx.retsDeLambda = salvo;
      } else {
        const capt = this.capturas.length;
        const atr = this.atribs.length;
        r = this.expr(arg.corpo, ctx);
        this.capturas.length = capt;
        this.atribs.length = atr;
      }
      ctx.fronteira = fronteira;
    });
    this.erros.length = errosAntes;
    this.a.tipos = salvoTipos;
    if (r && (r as Tipo).k === 'erro') return null;
    return r;
  }

  reportarFalhaDeEscolha(r: ResultadoDaEscolha, _cands: Metodo[], tipos: (Tipo | null)[], pos: number, titulo: string, ctx: Ctx, dono: Classe, oque: 'method' | 'constructor', nome: string, args: Expr[] = [], donos?: Tipo[]) {
    void dono;
    void donos;
    const nomeArg = (t: Tipo | null, k: number) => {
      if (t) return nomeDoTipo(t);
      const a = args[k];
      if (a?.k === 'refMetodo') return 'method reference';
      return 'lambda';
    };
    const assinaturaArgs = tipos.map(nomeArg).join(',');
    if (r.k === 'ambiguo') {
      this.erro(ctx.classe, pos, `reference to ${nome} is ambiguous\n  both ${oque} ${r.a.nome}(${r.a.params.map(nomeDoTipo).join(',')}) in ${nomeDaClasse(r.a.dono)} and ${oque} ${r.b.nome}(${r.b.params.map(nomeDoTipo).join(',')}) in ${nomeDaClasse(r.b.dono)} match`);
      return;
    }
    if (r.k !== 'nenhum') return;
    const falhas = r.falhas;
    const porArgumento = falhas.filter(f => f.motivo === 'argumento');
    /* A simplificação do javac: um candidato só que falhou por argumento vira "incompatible types" no argumento. */
    const unico = porArgumento.length === 1 ? porArgumento[0] : falhas.length === 1 ? falhas[0] : null;
    if (unico && unico.motivo === 'argumento' && unico.arg !== undefined && tipos[unico.arg]) {
      const t = tipos[unico.arg]!;
      const p = unico.m.varargs && unico.arg >= unico.m.params.length - 1 && !(unico.paramsSubst[unico.arg]?.k === 'vetor' && t.k === 'vetor')
        ? ((unico.paramsSubst[unico.m.params.length - 1] as Extract<Tipo, { k: 'vetor' }>)?.t ?? unico.paramsSubst[unico.arg])
        : unico.paramsSubst[unico.arg];
      this.erro(ctx.classe, args[unico.arg].pos, this.msgIncompativel(t, p));
      this.a.simplificada = true;
      return;
    }
    if (falhas.length === 1) {
      const f = falhas[0];
      const req = f.m.params.length ? f.m.params.map(x => nomeDoTipo(x)).join(',') : 'no arguments';
      const found = tipos.length ? assinaturaArgs : 'no arguments';
      const motivo = f.motivo === 'aridade' ? 'actual and formal argument lists differ in length' : `argument mismatch; ${tipos[f.arg ?? 0] ? this.msgIncompativel(tipos[f.arg!]!, f.paramsSubst[f.arg!]).replace(/^incompatible types: /, '') : 'bad argument'}`;
      const genericos = f.m.genericos.length ? `\n  reason: cannot infer type-variable(s) ${f.m.genericos.map(g => g.nome).join(',')}\n    (${motivo})` : `\n  reason: ${motivo}`;
      this.erro(ctx.classe, pos, `${titulo} cannot be applied to given types;\n  required: ${req}\n  found:    ${found}${genericos}`);
      return;
    }
    const linhas = falhas.map(f => {
      const assin = `${f.m.construtor ? nomeDaClasse(f.m.dono) : `${nomeDaClasse(f.m.dono)}.${f.m.nome}`}(${f.m.params.map(nomeDoTipo).join(',')})`;
      const motivo = f.motivo === 'aridade'
        ? 'actual and formal argument lists differ in length'
        : `argument mismatch; ${tipos[f.arg ?? 0] ? this.msgIncompativel(tipos[f.arg!]!, f.paramsSubst[f.arg!]).replace(/^incompatible types: /, '') : 'bad argument'}`;
      const gen = f.m.genericos.length ? `cannot infer type-variable(s) ${f.m.genericos.map(g => g.nome).join(',')}\n        (${motivo})` : motivo;
      return `    ${oque} ${assin} is not applicable\n      (${gen})`;
    });
    this.erro(ctx.classe, pos, `no suitable ${oque} found for ${oque === 'constructor' ? nome : nome}(${assinaturaArgs})\n${linhas.join('\n')}`);
  }

  /* ── Criação de objetos ────────────────────────────────────────────── */

  novoObjeto(e: Extract<Expr, { k: 'novo' }>, ctx: Ctx, esperado?: Tipo, constanteDeEnum = false): Tipo {
    const t = this.resolverTipo(e.t, ctx.arquivo, ctx.classe, ctx.vars);
    if (t.k === 'erro') {
      for (const a of e.args) if (a.k !== 'lambda') this.expr(a, ctx);
      return ERRO;
    }
    if (t.k !== 'classe') return ERRO;
    const c = t.c;
    if (e.corpo) return this.classeAnonima(e, t, ctx);
    if (c.tipo === 'enum' && !constanteDeEnum) {
      this.erro(ctx.classe, e.pos, 'enum classes may not be instantiated');
      return ERRO;
    }
    if (c.mods.has('abstract')) {
      for (const a of e.args) this.expr(a, ctx);
      this.erro(ctx.classe, e.pos, `${nomeDaClasse(c)} is abstract; cannot be instantiated`);
      return ERRO;
    }
    if (c.externa && !c.mods.has('static') && c.tipo === 'class' && ctx.estatico && !ctx.classe.internas.has(c.nome) && this.topo(c) === this.topo(ctx.classe)) {
      let dentro = false;
      for (let k: Classe | null = ctx.classe; k; k = k.externa) if (k === c.externa && !ctx.estatico) dentro = true;
      if (!dentro) {
        this.erro(ctx.classe, e.pos, `non-static variable this cannot be referenced from a static context`);
        return ERRO;
      }
    }
    if (c.externa && !c.mods.has('static') && c.tipo === 'class' && ctx.estatico) {
      this.erro(ctx.classe, e.pos, `non-static variable this cannot be referenced from a static context`);
      return ERRO;
    }
    const r = this.invocar(e, c.construtores.map(m => ({ m, de: t })), t, ctx, null, '', e.pos, esperado, false, false, 'constructor', c.nome, c);
    if (r.k === 'erro') return ERRO;
    const info = this.a.chamadas.get(e);
    if (info && t.args.length === 0 && c.genericos.length && e.t.k === 'nome' && e.t.args && e.t.args.length === 0) {
      /* O diamante: os genéricos saíram da dedução. */
      return { k: 'classe', c, args: c.genericos.map(g => info.subst.get(g.id) ?? objeto()) };
    }
    return t;
  }

  contadorDeAnonimas = new Map<Classe, number>();

  classeAnonima(e: Extract<Expr, { k: 'novo' }>, t: Extract<Tipo, { k: 'classe' }>, ctx: Ctx): Tipo {
    const top = this.topo(ctx.classe);
    const n = (this.contadorDeAnonimas.get(top) ?? 0) + 1;
    this.contadorDeAnonimas.set(top, n);
    const d: DeclTipo = {
      k: 'tipo', tipo: 'class', nome: '', mods: [], anotacoes: [], genericos: [], estende: null, implementa: [], componentes: null,
      membros: e.corpo as MembroDeTipo[], constantes: [], ini: e.ini, fim: e.fim, pos: e.pos, iniNome: e.pos, fecha: e.fim,
    };
    const c: Classe = {
      nome: '', qualificado: '', pacote: ctx.classe.pacote, tipo: 'class', genericos: [], mae: t.c.tipo === 'interface' ? null : t,
      interfaces: t.c.tipo === 'interface' ? [t] : [], campos: new Map(), metodos: [], construtores: [], mods: new Set(['final']),
      decl: d, arquivo: ctx.arquivo, biblioteca: false, externa: ctx.classe, internas: new Map(), constantes: [], anonima: true,
      binario: `${top.binario}$${n}`,
    };
    this.a.classeDe.set(d, c);
    this.a.anonimas.set(e, c);
    this.membros(c);
    if (t.c.tipo !== 'interface') {
      /* O construtor da anônima repassa os argumentos ao da mãe. */
      c.construtores = [];
      const r = this.invocar(e, t.c.construtores.map(m => ({ m, de: t })), t, ctx, null, '', e.pos, undefined, false, false, 'constructor', t.c.nome, t.c);
      if (r.k === 'erro') return ERRO;
    } else {
      for (const a of e.args) this.expr(a, ctx);
      if (e.args.length) {
        this.erro(ctx.classe, e.pos, 'anonymous class implements interface; cannot have arguments');
        return ERRO;
      }
    }
    const antes = this.erros.length;
    const falta = this.abstratoNaoImplementado(c);
    if (falta) {
      this.erro(ctx.classe, e.t.ini, `<anonymous ${ctx.classe.binario}$${n}> is not abstract and does not override abstract method ${falta.nome}(${falta.params.map(nomeDoTipo).join(',')}) in ${nomeDaClasse(falta.dono)}`);
    }
    void antes;
    const salvo = this.classeAtual;
    /* Os locais de fora que a anônima usa continuam visíveis. */
    this.corposDeAnonima(c, ctx);
    this.classeAtual = salvo;
    return t;
  }

  corposDeAnonima(c: Classe, fora: Ctx) {
    const d = c.decl!;
    for (const m of d.membros) {
      if (m.k === 'metodo') {
        const info = this.a.metodoDe.get(m);
        if (!info) continue;
        const escopo = new Escopo(fora.escopo);
        const ctx: Ctx = {
          ...fora, classe: c, dono: assinatura(info), metodo: info, estatico: false, construtor: false, escopo, ret: info.ret,
          retsDeLambda: null, vars: new Map(fora.vars), lacos: 0, switches: 0, yieldTipos: null, fronteira: escopo, capturaEm: 'classe',
        };
        m.params.forEach((p, i) => this.declararLocal(ctx, p.nome, info.params[i], p.pos, p.final, p, true));
        if (m.corpo) this.bloco(m.corpo, ctx, true);
        const sobre = this.sobrescreve(c, info);
        if (m.anotacoes.some(a => a.nome === 'Override') && !sobre) {
          this.erro(fora.classe, m.anotacoes.find(a => a.nome === 'Override')!.ini, 'method does not override or implement a method from a supertype');
        }
      } else if (m.k === 'campo') {
        for (const dc of m.decl) {
          const campo = this.a.campoDe.get(dc);
          if (!campo || !dc.e) continue;
          const escopo = new Escopo(fora.escopo);
          this.atribuirA(dc.e, { ...fora, classe: c, escopo, fronteira: escopo, capturaEm: 'classe' }, campo.t);
        }
      }
    }
  }

  /* ── Lambdas e referências a método ────────────────────────────────── */

  lambda(e: Extract<Expr, { k: 'lambda' }>, ctx: Ctx, esperado?: Tipo): Tipo {
    const alvo = esperado;
    const sig = alvo ? assinaturaFuncional(alvo) : null;
    if (!alvo || !sig) {
      if (alvo && alvo.k !== 'erro') {
        this.erro(ctx.classe, e.pos, `incompatible types: ${nomeDoTipo(alvo)} is not a functional interface`);
      } else if (!alvo) this.erro(ctx.classe, e.pos, 'lambda expression not expected here');
      return ERRO;
    }
    if (sig.params.length !== e.params.length) {
      this.erro(ctx.classe, e.pos, `incompatible types: incompatible parameter types in lambda expression`);
      return ERRO;
    }
    const locais: Local[] = [];
    this.emEscopo(ctx, () => {
      const fronteira = ctx.fronteira;
      const capturaEm = ctx.capturaEm;
      ctx.fronteira = ctx.escopo;
      ctx.capturaEm = 'lambda';
      e.params.forEach((p: ParamLambda, i) => {
        const t = p.t ? this.resolverTipo(p.t, ctx.arquivo, ctx.classe, ctx.vars) : sig.params[i];
        locais.push(this.declararLocal(ctx, p.nome, t, p.ini, false, p, true));
      });
      if (e.corpo.k === 'bloco') {
        const salvoRet = ctx.ret;
        const salvoLacos = ctx.lacos;
        const salvoSw = ctx.switches;
        const salvoRL = ctx.retsDeLambda;
        ctx.ret = sig.ret;
        ctx.retsDeLambda = null;
        ctx.lacos = 0;
        ctx.switches = 0;
        this.bloco(e.corpo, ctx, true);
        ctx.ret = salvoRet;
        ctx.lacos = salvoLacos;
        ctx.switches = salvoSw;
        ctx.retsDeLambda = salvoRL;
      } else if (sig.ret.k === 'void') {
        const corpo = e.corpo;
        this.expr(corpo, ctx);
        if (!['chamada', 'atrib', 'novo', 'posfixo'].includes(corpo.k) && !(corpo.k === 'unario' && ['++', '--'].includes(corpo.op))) {
          this.erro(ctx.classe, corpo.pos, `incompatible types: bad return type in lambda expression\n    ${nomeDoTipo(this.a.tipos.get(corpo) ?? ERRO)} cannot be converted to void`);
        }
      } else {
        const corpo = e.corpo;
        const antes = this.erros.length;
        const t = this.expr(corpo, ctx, sig.ret);
        if (this.erros.length === antes && t.k !== 'erro') {
          if (t.k === 'void') this.erro(ctx.classe, corpo.pos, `incompatible types: bad return type in lambda expression\n    void cannot be converted to ${nomeDoTipo(sig.ret)}`);
          else if (!atribuivel(t, sig.ret)) this.erro(ctx.classe, corpo.pos, `incompatible types: bad return type in lambda expression\n    ${nomeDoTipo(t)} cannot be converted to ${nomeDoTipo(sig.ret)}`);
          else this.a.conversoes.set(corpo, sig.ret);
        }
      }
      ctx.fronteira = fronteira;
      ctx.capturaEm = capturaEm;
    });
    this.a.lambdas.set(e, { alvo, m: sig.m, params: locais, ret: sig.ret });
    return alvo;
  }

  refServe(e: Extract<Expr, { k: 'refMetodo' }>, params: Tipo[], ret: Tipo, ctx: Ctx): boolean {
    const errosAntes = this.erros.length;
    const r = this.resolverRef(e, params, ret, ctx, false);
    this.erros.length = errosAntes;
    return !!r;
  }

  resolverRef(e: Extract<Expr, { k: 'refMetodo' }>, params: Tipo[], ret: Tipo | null, ctx: Ctx, reportar: boolean): Omit<InfoRef, 'alvo' | 'funcional'> | null {
    const salvoTipos = reportar ? null : new Map(this.a.tipos);
    const salvoSimb = reportar ? null : new Map(this.a.simbolos);
    try {
      if (e.tipo || (e.alvo && this.ehNomeDeTipo(e.alvo, ctx))) {
        const t = e.tipo ? this.resolverTipo(e.tipo, ctx.arquivo, ctx.classe, ctx.vars) : this.tipoDeNome(e.alvo!, ctx);
        if (!t || t.k === 'erro') return null;
        if (e.nome === 'new') {
          if (t.k === 'vetor') return { params, ret: t, m: null, modo: 'vetor', c: null };
          if (t.k !== 'classe') return null;
          const tipos = params.map(p => p as Tipo | null);
          const fakeArgs = params.map((_, i) => ({ k: 'null', ini: i, fim: i, pos: i } as Expr));
          const r = this.escolherMetodo(t.c.construtores, fakeArgs, tipos, ctx, t, ret ?? undefined);
          if (r.k !== 'ok') return null;
          const rt: Tipo = t.args.length || !t.c.genericos.length ? t : { k: 'classe', c: t.c, args: t.c.genericos.map(g => r.subst.get(g.id) ?? objeto()) };
          return { params, ret: rt, m: r.m, modo: 'construtor', c: t.c };
        }
        const cands = this.metodosDoTipo(t, e.nome);
        /* Estático com todos os parâmetros, ou de instância com o primeiro como alvo. */
        const est = cands.filter(c => c.m.mods.has('static'));
        if (est.length) {
          const fakeArgs = params.map((_, i) => ({ k: 'null', ini: i, fim: i, pos: i } as Expr));
          const r = this.escolherMetodo(est.map(c => c.m), fakeArgs, params, ctx, t, ret ?? undefined, est.map(c => c.de));
          if (r.k === 'ok') return { params, ret: r.ret, m: r.m, modo: 'estatico', c: null };
        }
        if (params.length >= 1) {
          const inst = cands.filter(c => !c.m.mods.has('static'));
          const receptor = params[0].k === 'prim' ? caixaDe(params[0].nome) ?? params[0] : params[0];
          if (inst.length && (ehSubtipo(receptor, t) || (t.k === 'classe' && !t.args.length && comoSuper(receptor, t.c)))) {
            const recTipo = comoSuper(receptor, (t as Extract<Tipo, { k: 'classe' }>).c) ?? t;
            const resto = params.slice(1);
            const fakeArgs = resto.map((_, i) => ({ k: 'null', ini: i, fim: i, pos: i } as Expr));
            const r = this.escolherMetodo(inst.map(c => c.m), fakeArgs, resto, ctx, recTipo, ret ?? undefined);
            if (r.k === 'ok') return { params, ret: r.ret, m: r.m, modo: 'livre', c: null };
          }
        }
        return null;
      }
      if (!e.alvo) return null;
      const doSuper = e.alvo.k === 'super';
      const t = doSuper ? (ctx.classe.mae ?? objeto()) : this.expr(e.alvo, ctx);
      if (t.k === 'erro' || t.k === 'prim') return null;
      const cands = this.metodosDoTipo(t, e.nome).filter(c => !c.m.mods.has('static'));
      const fakeArgs = params.map((_, i) => ({ k: 'null', ini: i, fim: i, pos: i } as Expr));
      const r = this.escolherMetodo(cands.map(c => c.m), fakeArgs, params, ctx, t, ret ?? undefined, cands.map(c => c.de));
      if (r.k !== 'ok') return null;
      return { params, ret: r.ret, m: r.m, modo: doSuper ? 'super' : 'ligado', c: null };
    } finally {
      if (salvoTipos) this.a.tipos = salvoTipos;
      if (salvoSimb) this.a.simbolos = salvoSimb;
    }
  }

  ehNomeDeTipo(e: Expr, ctx: Ctx): boolean {
    if (e.k === 'nome') return !ctx.escopo.achar(e.nome) && !this.campoVisivel(e.nome, ctx) && !!this.acharTipoNoContexto(e.nome, ctx);
    if (e.k === 'membro') {
      const n = this.nomeQualificadoDe(e);
      return !!n && !!this.porQualificado(n) || (this.ehNomeDeTipo(e.alvo, ctx) && !!this.tipoDeNome(e, ctx));
    }
    return false;
  }

  nomeQualificadoDe(e: Expr): string | null {
    if (e.k === 'nome') return e.nome;
    if (e.k === 'membro') {
      const a = this.nomeQualificadoDe(e.alvo);
      return a ? `${a}.${e.nome}` : null;
    }
    return null;
  }

  tipoDeNome(e: Expr, ctx: Ctx): Tipo | null {
    if (e.k === 'nome') {
      const c = this.acharTipoNoContexto(e.nome, ctx);
      return c ? tipoDaClasse(c) : null;
    }
    if (e.k === 'membro') {
      const q = this.nomeQualificadoDe(e);
      const c = q ? this.porQualificado(q) : null;
      if (c) return tipoDaClasse(c);
      const fora = this.tipoDeNome(e.alvo, ctx);
      if (fora?.k === 'classe') {
        const i = this.internaHerdada(fora.c, e.nome);
        return i ? tipoDaClasse(i) : null;
      }
    }
    return null;
  }

  refMetodo(e: Extract<Expr, { k: 'refMetodo' }>, ctx: Ctx, esperado?: Tipo): Tipo {
    const sig = esperado ? assinaturaFuncional(esperado) : null;
    if (!esperado || !sig) {
      if (esperado && esperado.k !== 'erro') this.erro(ctx.classe, e.pos, `incompatible types: ${nomeDoTipo(esperado)} is not a functional interface`);
      else if (!esperado) this.erro(ctx.classe, e.pos, 'method reference not expected here');
      return ERRO;
    }
    const r = this.resolverRef(e, sig.params, sig.ret, ctx, true);
    if (!r) {
      this.erro(ctx.classe, e.pos, `incompatible types: invalid method reference\n    cannot find symbol\n      symbol:   method ${e.nome}(${sig.params.map(nomeDoTipo).join(',')})`);
      return ERRO;
    }
    if (sig.ret.k !== 'void' && r.ret.k !== 'erro' && !atribuivel(r.ret.k === 'void' ? r.ret : r.ret, sig.ret)) {
      this.erro(ctx.classe, e.pos, `incompatible types: bad return type in method reference\n    ${nomeDoTipo(r.ret)} cannot be converted to ${nomeDoTipo(sig.ret)}`);
      return ERRO;
    }
    if (e.alvo && !e.tipo && r.modo !== 'estatico' && r.modo !== 'livre' && r.modo !== 'construtor') this.expr(e.alvo, ctx);
    this.a.refs.set(e, { ...r, alvo: esperado, funcional: sig.m });
    return esperado;
  }

  verificada(t: Tipo): boolean {
    if (t.k !== 'classe') return false;
    const rt = this.a.classes.get('java.lang.RuntimeException')!;
    const er = this.a.classes.get('java.lang.Error')!;
    return !ehSubclasse(t.c, rt) && !ehSubclasse(t.c, er);
  }
}

type Falha = { m: Metodo; motivo: 'aridade' | 'argumento'; arg?: number; paramsSubst: Tipo[] };
type ResultadoDaEscolha =
  | { k: 'ok'; m: Metodo; params: Tipo[]; ret: Tipo; subst: Substituicao; varargs: boolean }
  | { k: 'nenhum'; falhas: Falha[] }
  | { k: 'ambiguo'; a: Metodo; b: Metodo };

/** A expressão cujo tipo depende do lugar em que ela entra: a chamada genérica, o diamante, o `?:`. */
function ehPoli(e: Expr): boolean {
  if (e.k === 'paren') return ehPoli(e.e);
  return e.k === 'chamada' || e.k === 'cond' || (e.k === 'novo' && e.t.k === 'nome' && !!e.t.args && e.t.args.length === 0);
}

function supertipos(t: Extract<Tipo, { k: 'classe' }>): Tipo[] {
  const s = substituicaoDe(t);
  const r: Tipo[] = [];
  if (t.c.mae) r.push(substituir(t.c.mae, s));
  for (const i of t.c.interfaces) r.push(substituir(i, s));
  return r;
}

function forcaDoAcesso(mods: Set<string>): number {
  if (mods.has('public')) return 3;
  if (mods.has('protected')) return 2;
  if (mods.has('private')) return 0;
  return 1;
}

function nomeDoAcesso(mods: Set<string>): string {
  if (mods.has('public')) return 'public';
  if (mods.has('protected')) return 'protected';
  if (mods.has('private')) return 'private';
  return 'package';
}

/** `main(String[])`, `Pessoa(String)`: como o `javac` escreve o método na mensagem. */
export function assinatura(m: Metodo): string {
  return `${m.nome}(${m.params.map(p => nomeDoTipo(p)).join(',')})`;
}

/** O literal inteiro do Java: decimal, hexadecimal ou binário, com sublinhados. Nulo se não cabe num `int`. */
export function parseIntJava(v: string): number | null {
  const neg = v.startsWith('-');
  const s = (neg ? v.slice(1) : v).replace(/_/g, '');
  let n: bigint;
  try {
    if (/^0[xX]/.test(s)) n = BigInt(s);
    else if (/^0[bB]/.test(s)) n = BigInt(s);
    else if (/^0[0-7]+$/.test(s)) n = BigInt('0o' + s.slice(1));
    else n = BigInt(s);
  } catch {
    return null;
  }
  /* Hexadecimal e binário podem passar do positivo e virar negativo: `0xFFFFFFFF` é -1. */
  if (/^0[xXbB]/.test(s) || /^0[0-7]+$/.test(s)) {
    if (n > 0xFFFFFFFFn) return null;
    const x = Number(BigInt.asIntN(32, n));
    return neg ? (-x) | 0 : x;
  }
  if (neg ? n > 2147483648n : n > 2147483647n) return null;
  return neg ? -Number(n) : Number(n);
}

export function parseLongJava(v: string): bigint | null {
  const neg = v.startsWith('-');
  const s = (neg ? v.slice(1) : v).replace(/_/g, '');
  let n: bigint;
  try {
    n = /^0[0-7]+$/.test(s) ? BigInt('0o' + s.slice(1)) : BigInt(s);
  } catch {
    return null;
  }
  if (/^0[xXbB]/.test(s) || /^0[0-7]+$/.test(s)) {
    if (n > 0xFFFFFFFFFFFFFFFFn) return null;
    const x = BigInt.asIntN(64, n);
    return neg ? -x : x;
  }
  if (neg ? n > 9223372036854775808n : n > 9223372036854775807n) return null;
  return neg ? -n : n;
}

export type { Analisador };
