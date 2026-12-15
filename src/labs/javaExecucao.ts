import type { Expr, Instr, Bloco, ArquivoJava, CasoDeSwitch, DeclTipo, Metodo as MetodoDecl, Construtor as ConstrutorDecl } from './javaSintaxe';
import {
  type Tipo, type Classe, type Metodo, type Campo, type Prim,
  nomeDoTipo, apagar, substituir, substituicaoDe, comoSuper, tipoDaClasse, ehSubclasse, promover, semCaixa, mesmoTipo,
} from './javaTipos';
import type { Analise, InfoChamada } from './javaAnalisador';
import {
  type Valor, type NomeDaCaixa, Obj, Vetor, Caixa, Funcao, ehTexto, texto, novoTexto, encaixar, doubleParaTexto,
  hashDoTexto, hashDoDouble, hashDoLong, ErroDeFormato,
} from './javaValores';
import { NATIVOS, INICIOS_NATIVOS } from './javaNativos';
import type { MotorSqlJs, Bancos } from './sqliteNoNode';

/**
 * O `java` da plataforma: roda o que o analisador aprovou.
 *
 * Ele anda pela árvore com as anotações da análise — o tipo de cada
 * expressão, o método escolhido em cada chamada, a conversão de cada valor —
 * e não decide nada de novo: quem escolheu a sobrecarga foi o compilador, e
 * aqui só se decide o que o Java decide em tempo de execução, que é qual
 * versão de um método sobrescrito roda.
 *
 * A exceção que ninguém trata sai como no terminal: `Exception in thread
 * "main"`, o `toString()` dela e o rastro com as linhas do programa. Os
 * quadros de dentro da biblioteca ficam de fora — o `java` de verdade os
 * mostra, e eles dizem coisas como `java.base/java.util.Objects.checkIndex`,
 * que não ajudam quem está aprendendo a achar o erro no próprio código.
 */

export class ExcecaoJava extends Error {
  constructor(public obj: Obj) { super('exceção do Java'); }
}

export class LimiteDePassos extends Error {}

/** `System.exit`: o programa para ali, com o código que pediu. */
export class Saida extends Error {
  constructor(public codigo: number) { super('System.exit'); }
}

interface Quadro {
  locais: Map<number, Valor>;
  eu: Valor;
  classe: Classe;
  nome: string;
  arquivo: ArquivoJava | null;
  linha: number;
  biblioteca: boolean;
}

export interface LinhaDoRastro { classe: string; metodo: string; arquivo: string; linha: number }

type Sinal =
  | { k: 'break'; rotulo: string | null }
  | { k: 'continue'; rotulo: string | null }
  | { k: 'return'; v: Valor }
  | { k: 'yield'; v: Valor };

export interface OpcoesDoJava {
  entrada?: string[];
  limiteDePassos?: number;
  /** Os arquivos que o programa lê e escreve, pelo caminho. */
  arquivos?: Map<string, string>;
  /** O SQLite do navegador, para o JDBC: quem roda um programa com `java.sql` o carrega antes. */
  sqlite?: MotorSqlJs;
  /** Os bancos do projeto, em bytes, pelo caminho: o `clube.db` sobrevive à execução. */
  bancos?: Bancos;
  /** A pasta de onde o programa roda, como o `java` a veria: entra nas mensagens de caminho. */
  raiz?: string;
  /** As pastas do projeto, para o banco que se abre dentro de uma pasta que não existe. */
  pastas?: string[];
  /** O que chega no `args` do `main`. */
  argumentos?: string[];
  /** As variáveis de ambiente do processo: o `System.getenv` as lê. */
  env?: Record<string, string>;
  /** Como a internet está para o `HttpClient`. */
  rede?: import('./redeExterna').ModoDaRede;
}

/* O limite do Java é bem mais fundo; o daqui é o que a pilha do navegador aguenta com folga. */
const PROFUNDIDADE_MAXIMA = 3000;

/** A pilha do JavaScript acabou antes da do Java: volta-se alguns quadros e lança-se o `StackOverflowError`. */
class PilhaDoJsAcabou extends Error {}

export class Executor {
  saida = '';
  erro = '';
  /** A saída e o erro na ordem em que saíram, para o terminal. */
  terminal: { k: 'out' | 'err'; t: string }[] = [];
  passos = 0;
  limite: number;
  pilha: Quadro[] = [];
  estaticos = new Map<Campo, Valor>();
  iniciadas = new Set<Classe>();
  constantes = new Map<Classe, Obj[]>();
  entrada: string;
  posEntrada = 0;
  arquivos: Map<string, string>;
  private linhasDe = new Map<ArquivoJava, number[]>();
  private implementacoes = new Map<Classe, Map<Metodo, Metodo | null>>();
  private nomesDeLambda = new Map<Expr, string>();
  private contagemDeLambdas = new Map<Classe, number>();
  private campoPorNome = new Map<Classe, Map<string, Campo>>();
  /** O que roda depois dos inicializadores estáticos: o `System.out` da biblioteca nasce aqui. */
  aoIniciar: (c: Classe) => void = () => {};
  /** Quem recebe a exceção que escapou do `main`, no lugar do "Exception in thread": o `exec:java` do Maven a escreve do jeito dele. */
  naoTratada: ((obj: Obj) => void) | null = null;
  /** O programa chamou `System.exit`: dentro do `exec:java` isso derruba o próprio Maven, sem o "BUILD" no fim. */
  aoSair: () => void = () => {};

  constructor(public a: Analise, public opcoes: OpcoesDoJava = {}) {
    this.limite = opcoes.limiteDePassos ?? 3_000_000;
    this.entrada = (opcoes.entrada ?? []).map(l => l + '\n').join('');
    this.arquivos = opcoes.arquivos ?? new Map();
  }

  classe(q: string): Classe {
    const c = this.a.classes.get(q);
    if (!c) throw new Error(`classe ${q} não está na biblioteca`);
    return c;
  }

  escrever(k: 'out' | 'err', t: string) {
    if (!t) return;
    if (k === 'out') this.saida += t;
    else this.erro += t;
    const ult = this.terminal[this.terminal.length - 1];
    if (ult && ult.k === k) ult.t += t;
    else this.terminal.push({ k, t });
  }

  passo() {
    if (++this.passos > this.limite) throw new LimiteDePassos();
  }

  /* ── Linhas ────────────────────────────────────────────────────────── */

  linhaDe(f: ArquivoJava, pos: number): number {
    let l = this.linhasDe.get(f);
    if (!l) {
      l = [0];
      for (let i = 0; i < f.fonte.length; i++) if (f.fonte[i] === '\n') l.push(i + 1);
      this.linhasDe.set(f, l);
    }
    let lo = 0;
    let hi = l.length - 1;
    while (lo < hi) {
      const m = (lo + hi + 1) >> 1;
      if (l[m] <= pos) lo = m;
      else hi = m - 1;
    }
    return lo + 1;
  }

  marcar(pos: number) {
    const q = this.pilha[this.pilha.length - 1];
    if (q?.arquivo) q.linha = this.linhaDe(q.arquivo, pos);
  }

  rastro(): LinhaDoRastro[] {
    const r: LinhaDoRastro[] = [];
    for (let i = this.pilha.length - 1; i >= 0; i--) {
      const q = this.pilha[i];
      if (q.biblioteca || !q.arquivo) continue;
      r.push({ classe: q.classe.binario, metodo: q.nome, arquivo: q.arquivo.nome.slice(q.arquivo.nome.lastIndexOf('/') + 1), linha: q.linha });
    }
    return r;
  }

  /* ── Rodar ─────────────────────────────────────────────────────────── */

  rodarMain(principal: Classe) {
    const main = principal.metodos.find(m => m.nome === 'main' && m.mods.has('static') && m.params.length === 1 && m.params[0].k === 'vetor');
    if (!main) {
      /* O lançador do `java` fala português num computador em pt-BR; a exceção que escapa do `main`, não. */
      this.escrever('err', `Erro: o método main não foi encontrado na classe ${principal.binario}; defina o método main como:\n   public static void main(String[] args)\nou uma classe de aplicativo JavaFX deve expandir javafx.application.Application\n`);
      return 1;
    }
    try {
      this.iniciar(principal);
      this.invocar(main, null, [new Vetor(this.tipoString(), (this.opcoes.argumentos ?? []).map(x => novoTexto(x)))]);
      return 0;
    } catch (e) {
      if (e instanceof Saida) {
        this.aoSair();
        return e.codigo;
      }
      if (e instanceof ExcecaoJava) {
        if (this.naoTratada) this.naoTratada(e.obj);
        else this.escrever('err', `Exception in thread "main" ${this.textoDoRastro(e.obj)}`);
        return 1;
      }
      throw e;
    }
  }

  /**
   * O rastro como o `java` o escreve, ou como o Maven escreve o que o
   * `exec:java` pegou: quatro espaços e um espaço antes do parêntese.
   */
  textoDoRastro(obj: Obj, causaDe: LinhaDoRastro[] | null = null, maven = false): string {
    let s = causaDe ? `Caused by: ${this.paraTexto(obj)}\n` : `${this.paraTexto(obj)}\n`;
    const linhas: LinhaDoRastro[] = obj.nativo?.rastro ?? [];
    let comuns = 0;
    if (causaDe) {
      while (comuns < linhas.length && comuns < causaDe.length) {
        const a = linhas[linhas.length - 1 - comuns];
        const b = causaDe[causaDe.length - 1 - comuns];
        if (a.classe !== b.classe || a.metodo !== b.metodo || a.linha !== b.linha) break;
        comuns++;
      }
    }
    const recuo = maven ? '    ' : '\t';
    for (const l of linhas.slice(0, linhas.length - comuns)) s += maven ? `${recuo}at ${l.classe}.${l.metodo} (${l.arquivo}:${l.linha})\n` : `${recuo}at ${l.classe}.${l.metodo}(${l.arquivo}:${l.linha})\n`;
    if (comuns) s += `${recuo}... ${comuns} more\n`;
    const causa = this.campo(obj, 'java.lang.Throwable', 'cause');
    if (causa instanceof Obj && causa !== obj) s += this.textoDoRastro(causa, linhas, maven);
    return s;
  }

  /* ── Classes ───────────────────────────────────────────────────────── */

  tipoString(): Tipo {
    return tipoDaClasse(this.classe('java.lang.String'));
  }

  campo(obj: Obj, dono: string, nome: string): Valor {
    const c = this.classe(dono).campos.get(nome);
    return c ? (obj.campos.get(c) ?? null) : null;
  }

  porCampo(obj: Obj, dono: string, nome: string, v: Valor) {
    const c = this.classe(dono).campos.get(nome);
    if (c) obj.campos.set(c, v);
  }

  /** Os inicializadores estáticos: na primeira vez que a classe é usada, com a mãe antes. */
  iniciar(c: Classe) {
    if (this.iniciadas.has(c)) return;
    this.iniciadas.add(c);
    if (c.mae?.k === 'classe') this.iniciar(c.mae.c);
    for (const f of c.campos.values()) if (f.mods.has('static')) this.estaticos.set(f, padrao(f.t));
    const d = c.decl;
    if (!d) return;
    if (c.biblioteca) {
      /* O enum da biblioteca não tem construtor a rodar: cada constante é o nome e a posição dela. */
      if (c.tipo === 'enum' && !this.constantes.has(c)) {
        this.constantes.set(c, d.constantes.map((k, i) => {
          const o = new Obj(c);
          o.nativo = { nome: k.nome, ordinal: i };
          this.estaticos.set(c.campos.get(k.nome)!, o);
          return o;
        }));
      }
      this.inicializadoresEstaticos(c, d);
      this.aoIniciar(c);
      return;
    }
    if (c.tipo === 'enum') {
      const lista: Obj[] = [];
      d.constantes.forEach((k, i) => {
        const o = new Obj(c);
        o.nativo = { nome: k.nome, ordinal: i };
        const expr = (k as { expr?: Expr }).expr;
        this.construir(o, c, expr && expr.k === 'novo' ? expr : null, []);
        this.estaticos.set(c.campos.get(k.nome)!, o);
        lista.push(o);
      });
      this.constantes.set(c, lista);
    }
    this.inicializadoresEstaticos(c, d);
  }

  inicializadoresEstaticos(c: Classe, d: DeclTipo) {
    const quadro = this.quadro(c, '<clinit>', null, false);
    this.pilha.push(quadro);
    try {
      for (const m of d.membros) {
        if (m.k === 'campo' && (m.mods.includes('static') || c.tipo === 'interface')) {
          for (const dc of m.decl) {
            if (!dc.e) continue;
            const f = this.a.campoDe.get(dc)!;
            this.marcar(dc.e.pos);
            this.estaticos.set(f, this.valorConvertido(dc.e, f.t));
          }
        } else if (m.k === 'inicializador' && m.estatico) {
          this.executarBloco(m.corpo);
        }
      }
    } finally {
      this.pilha.pop();
    }
  }

  quadro(c: Classe, nome: string, eu: Valor, _instancia: boolean, locais = new Map<number, Valor>()): Quadro {
    return { locais, eu, classe: c, nome, arquivo: c.biblioteca ? null : c.arquivo, linha: 0, biblioteca: c.biblioteca };
  }

  /** O objeto novo: os campos com o valor padrão, o construtor da mãe, os inicializadores e o corpo. */
  novo(c: Classe, e: Extract<Expr, { k: 'novo' }> | null, args: Valor[], fora: Obj | null, captura: Map<number, Valor> | null): Obj {
    this.iniciar(c);
    const o = new Obj(c);
    o.fora = fora;
    o.captura = captura;
    for (let k: Classe | null = c; k; k = k.mae?.k === 'classe' ? k.mae.c : null) {
      for (const f of k.campos.values()) if (!f.mods.has('static')) o.campos.set(f, padrao(f.t));
    }
    if (this.ehThrowable(c)) o.nativo = { rastro: this.rastro() };
    this.construir(o, c, e, args);
    return o;
  }

  ehThrowable(c: Classe): boolean {
    return ehSubclasse(c, this.classe('java.lang.Throwable'));
  }

  /** Roda o construtor escolhido em `e` (ou o sem argumento) sobre um objeto já criado. */
  construir(o: Obj, c: Classe, e: Extract<Expr, { k: 'novo' }> | null, argsProntos: Valor[]) {
    const info = e ? this.a.chamadas.get(e) : undefined;
    let m: Metodo | undefined = info?.m;
    let args = argsProntos;
    if (e && info) args = this.argumentos(e.args, info);
    if (!m) m = c.construtores.find(k => k.params.length === args.length) ?? c.construtores[0];
    if (!m) return;
    if (c.anonima) {
      /* A anônima repassa os argumentos ao construtor da mãe. */
      const mae = c.mae?.k === 'classe' ? c.mae.c : null;
      if (mae) this.rodarConstrutor(o, mae, info?.m ?? mae.construtores.find(k => k.params.length === args.length)!, args);
      this.inicializadoresDeInstancia(o, c);
      return;
    }
    this.rodarConstrutor(o, c, m, args);
  }

  rodarConstrutor(o: Obj, c: Classe, m: Metodo, args: Valor[]) {
    const d = m.decl as ConstrutorDecl | null;
    const locais = new Map<number, Valor>(o.captura ?? []);
    const quadro = this.quadro(c, '<init>', o, true, locais);
    this.pilha.push(quadro);
    if (this.pilha.length > PROFUNDIDADE_MAXIMA) this.estouroDePilha();
    try {
      if (m.sintetico === 'construtorDoRegistro') {
        const comps = c.decl?.componentes ?? [];
        if (d && d.compacto) {
          comps.forEach((p, i) => locais.set(this.a.locais.get(p)!.id, args[i]));
          quadro.linha = this.linhaDe(c.arquivo!, d.pos);
          this.executarBloco(d.corpo);
          comps.forEach((p, i) => o.campos.set(c.campos.get(p.nome)!, locais.get(this.a.locais.get(p)!.id) ?? args[i]));
        } else comps.forEach((p, i) => o.campos.set(c.campos.get(p.nome)!, args[i]));
        return;
      }
      if (d) this.ligarParametros(m, d.params, args, locais);
      if (c.arquivo && d) quadro.linha = this.linhaDe(c.arquivo, d.pos);
      const corpo = d?.corpo?.corpo ?? [];
      const primeira = corpo[0];
      const encadeada = primeira?.k === 'expr' && primeira.e.k === 'chamada' && (primeira.e.alvo.k === 'this' || primeira.e.alvo.k === 'super') ? primeira.e : null;
      if (encadeada && encadeada.k === 'chamada') {
        this.marcar(encadeada.pos);
        const inf = this.a.chamadas.get(encadeada)!;
        const a = this.argumentos(encadeada.args, inf);
        const alvoC = inf.m.dono;
        this.rodarConstrutor(o, alvoC, inf.m, a);
        if (encadeada.alvo.k === 'super') this.inicializadoresDeInstancia(o, c);
      } else {
        const mae = c.mae?.k === 'classe' ? c.mae.c : null;
        if (mae) {
          const sem = mae.construtores.find(k => k.params.length === 0);
          if (sem) this.rodarConstrutor(o, mae, sem, []);
        }
        this.inicializadoresDeInstancia(o, c);
      }
      const nativo = INICIOS_NATIVOS[`${c.qualificado}.<init>(${m.params.map(p => nomeDoTipo(apagar(p))).join(',')})`];
      if (nativo) nativo(this, o, args);
      if (d) {
        for (const i of corpo) {
          if (i === primeira && encadeada) continue;
          const s = this.instr(i);
          if (s) break;
        }
      }
    } finally {
      this.pilha.pop();
    }
  }

  inicializadoresDeInstancia(o: Obj, c: Classe) {
    const d = c.decl;
    if (!d) return;
    for (const m of d.membros) {
      if (m.k === 'campo' && !m.mods.includes('static') && c.tipo !== 'interface') {
        for (const dc of m.decl) {
          if (!dc.e) continue;
          const f = this.a.campoDe.get(dc)!;
          this.marcar(dc.e.pos);
          o.campos.set(f, this.valorConvertido(dc.e, f.t));
        }
      } else if (m.k === 'inicializador' && !m.estatico) this.executarBloco(m.corpo);
    }
  }

  ligarParametros(m: Metodo, params: { varargs?: boolean }[], args: Valor[], locais: Map<number, Valor>) {
    params.forEach((p, i) => {
      const l = this.a.locais.get(p);
      if (l) locais.set(l.id, args[i]);
    });
    void m;
  }

  estouroDePilha(): never {
    throw new PilhaDoJsAcabou();
  }

  private marcaDoEstouro = 0;
  private rastroDoEstouro: LinhaDoRastro[] = [];

  /** Converte o estouro em `StackOverflowError` quando já há folga de pilha para criar o objeto dele. */
  guardarPilha<T>(f: () => T): T {
    try {
      return f();
    } catch (e) {
      if (e instanceof RangeError || e instanceof PilhaDoJsAcabou) {
        if (!this.marcaDoEstouro) {
          this.marcaDoEstouro = this.pilha.length;
          this.rastroDoEstouro = this.rastro().slice(0, 1024);
        }
        if (this.pilha.length > Math.max(1, this.marcaDoEstouro - 60)) throw e instanceof PilhaDoJsAcabou ? e : new PilhaDoJsAcabou();
        const c = this.classe('java.lang.StackOverflowError');
        const o = new Obj(c);
        for (let k: Classe | null = c; k; k = k.mae?.k === 'classe' ? k.mae.c : null) {
          for (const f2 of k.campos.values()) if (!f2.mods.has('static')) o.campos.set(f2, padrao(f2.t));
        }
        o.nativo = { rastro: this.rastroDoEstouro };
        this.marcaDoEstouro = 0;
        throw new ExcecaoJava(o);
      }
      throw e;
    }
  }

  /* ── Chamadas ──────────────────────────────────────────────────────── */

  argumentos(es: Expr[], info: InfoChamada): Valor[] {
    const vs = es.map(x => this.valorConvertido(x, undefined));
    const m = info.m;
    if (info.varargs) {
      const n = m.params.length - 1;
      const tipoVetor = info.params[n] as Extract<Tipo, { k: 'vetor' }>;
      return [...vs.slice(0, n), new Vetor(tipoVetor.t, vs.slice(n))];
    }
    return vs;
  }

  /** Chama `m` sobre `eu`, com despacho virtual quando `virtual`. */
  invocar(m: Metodo, eu: Valor, args: Valor[], virtual = false): Valor {
    this.passo();
    let alvo = m;
    if (virtual && !m.mods.has('static') && !m.mods.has('private')) {
      if (eu instanceof Funcao) {
        if (this.ehFuncional(m, eu)) return eu.chamar(args);
      } else {
        alvo = this.implementacao(this.classeDe(eu), m) ?? m;
      }
    }
    return this.rodarMetodo(alvo, eu, args);
  }

  ehFuncional(m: Metodo, f: Funcao): boolean {
    return m.nome === f.nomeDoMetodo && m.mods.has('abstract');
  }

  classeDe(v: Valor): Classe {
    if (v instanceof Obj) return v.classe;
    if (ehTexto(v)) return this.classe('java.lang.String');
    if (v instanceof Caixa) return this.classe(`java.lang.${v.tipo}`);
    if (v instanceof Funcao) return v.alvo;
    return this.classe('java.lang.Object');
  }

  /** A versão do método que vale para objetos da classe `c`: a mais de baixo que o sobrescreve. */
  implementacao(c: Classe, m: Metodo): Metodo | null {
    let cache = this.implementacoes.get(c);
    if (!cache) this.implementacoes.set(c, (cache = new Map()));
    if (cache.has(m)) return cache.get(m)!;
    const r = this.procurarImplementacao(c, m);
    cache.set(m, r);
    return r;
  }

  private procurarImplementacao(c: Classe, m: Metodo): Metodo | null {
    const self = tipoDaClasse(c, c.genericos);
    const sup = comoSuper(self, m.dono);
    const s = sup ? substituicaoDe(sup) : new Map();
    const alvo = m.params.map(p => apagar(substituir(p, s)));
    const serve = (x: Metodo, k: Classe) => {
      if (x.nome !== m.nome || x.params.length !== m.params.length || x.mods.has('static')) return false;
      if (x === m) return true;
      const ks = comoSuper(self, k);
      const ss = ks ? substituicaoDe(ks) : new Map();
      return x.params.every((p, i) => mesmoTipo(apagar(substituir(p, ss)), alvo[i]) || mesmoTipo(apagar(p), apagar(m.params[i])));
    };
    for (let k: Classe | null = c; k; k = k.mae?.k === 'classe' ? k.mae.c : null) {
      const x = k.metodos.find(y => serve(y, k!) && !y.mods.has('abstract'));
      if (x) return x;
      if (k.tipo === 'record' && ['toString', 'equals', 'hashCode'].includes(m.nome)) return null;
    }
    /* O método `default` de uma interface. */
    const vistos = new Set<Classe>();
    const nasInterfaces = (k: Classe): Metodo | null => {
      for (const i of k.interfaces) {
        if (i.k !== 'classe' || vistos.has(i.c)) continue;
        vistos.add(i.c);
        const x = i.c.metodos.find(y => serve(y, i.c) && y.mods.has('default'));
        if (x) return x;
        const r = nasInterfaces(i.c);
        if (r) return r;
      }
      return null;
    };
    for (let k: Classe | null = c; k; k = k.mae?.k === 'classe' ? k.mae.c : null) {
      const r = nasInterfaces(k);
      if (r) return r;
    }
    return null;
  }

  rodarMetodo(m: Metodo, eu: Valor, args: Valor[]): Valor {
    return this.guardarPilha(() => this.rodarMetodoSemGuarda(m, eu, args));
  }

  rodarMetodoSemGuarda(m: Metodo, eu: Valor, args: Valor[]): Valor {
    if (m.dono.tipo === 'record' && !m.decl && m.sintetico === 'acessor' && eu instanceof Obj) {
      return eu.campos.get(m.dono.campos.get(m.nome)!) ?? null;
    }
    if (m.sintetico === 'values') {
      this.iniciar(m.dono);
      return new Vetor(tipoDaClasse(m.dono), [...(this.constantes.get(m.dono) ?? [])]);
    }
    if (m.sintetico === 'valueOf') {
      this.iniciar(m.dono);
      const nome = texto(args[0] as string);
      const k = (this.constantes.get(m.dono) ?? []).find(o => o.nativo.nome === nome);
      if (!k) this.lancar('java.lang.IllegalArgumentException', `No enum constant ${m.dono.qualificado.replace(/\$/g, '.')}.${nome}`);
      return k;
    }
    const d = m.decl as MetodoDecl | null;
    const corpo = d && d.k === 'metodo' ? d.corpo : null;
    if (!corpo && eu instanceof Obj && eu.classe.tipo === 'record' && ['toString', 'equals', 'hashCode'].includes(m.nome)) {
      return this.metodoDoRegistro(m.nome, eu, args);
    }
    if (!corpo) {
      const chave = `${m.dono.qualificado}.${m.nome}(${m.params.map(p => nomeDoTipo(apagar(p))).join(',')})`;
      const n = NATIVOS[chave];
      if (n) {
        const quadro = this.quadro(m.dono, m.nome, eu, false);
        this.pilha.push(quadro);
        try {
          return n(this, eu, args);
        } finally {
          this.pilha.pop();
        }
      }
      if (eu instanceof Obj && eu.classe.tipo === 'record' && ['toString', 'equals', 'hashCode'].includes(m.nome)) return this.metodoDoRegistro(m.nome, eu, args);
      if (eu instanceof Obj && eu.nativo?.interface) {
        const nn = NATIVOS[`${eu.nativo.interface}.${m.nome}(${m.params.map(p => nomeDoTipo(apagar(p))).join(',')})`];
        if (nn) return nn(this, eu, args);
      }
      throw new Error(`O simulador de Java não tem ${chave}`);
    }
    if (m.mods.has('static')) this.iniciar(m.dono);
    const locais = new Map<number, Valor>(eu instanceof Obj && eu.captura ? eu.captura : []);
    const quadro = this.quadro(m.dono, m.nome, eu, !m.mods.has('static'), locais);
    this.pilha.push(quadro);
    if (this.pilha.length > PROFUNDIDADE_MAXIMA) this.estouroDePilha();
    try {
      this.ligarParametros(m, d!.params, args, locais);
      const s = this.executarBloco(corpo);
      if (s?.k === 'return') return s.v;
      return null;
    } finally {
      this.pilha.pop();
    }
  }

  metodoDoRegistro(nome: string, eu: Obj, args: Valor[]): Valor {
    const comps = eu.classe.decl?.componentes ?? [];
    const valores = comps.map(p => eu.campos.get(eu.classe.campos.get(p.nome)!) ?? null);
    if (nome === 'toString') {
      return novoTexto(`${eu.classe.nome}[${comps.map((p, i) => `${p.nome}=${this.paraTexto(valores[i], eu.classe.campos.get(p.nome)!.t)}`).join(', ')}]`);
    }
    if (nome === 'hashCode') {
      let h = 0;
      comps.forEach((p, i) => { h = (Math.imul(31, h) + this.hash(this.encaixarSePrim(valores[i], eu.classe.campos.get(p.nome)!.t))) | 0; });
      return h;
    }
    const o = args[0];
    if (!(o instanceof Obj) || o.classe !== eu.classe) return false;
    return comps.every((p, i) => {
      const t = eu.classe.campos.get(p.nome)!.t;
      const a = valores[i];
      const b = o.campos.get(eu.classe.campos.get(p.nome)!) ?? null;
      if (t.k === 'prim') return t.nome === 'double' || t.nome === 'float' ? Object.is(a, b) || a === b : a === b;
      return this.iguais(a, b);
    });
  }

  /* ── Objetos que a biblioteca sabe tratar ──────────────────────────── */

  /** `o.equals(p)`, pelo método que o objeto tem. */
  iguais(a: Valor, b: Valor): boolean {
    if (a === b) return true;
    if (a === null || b === null) return false;
    const m = this.classe('java.lang.Object').metodos.find(x => x.nome === 'equals')!;
    return this.invocar(m, a, [b], true) === true;
  }

  hash(v: Valor): number {
    if (v === null) return 0;
    const m = this.classe('java.lang.Object').metodos.find(x => x.nome === 'hashCode')!;
    return this.invocar(m, v, [], true) as number;
  }

  /** `Comparable.compareTo`, para o `sort` sem comparador e o `TreeMap`. */
  comparar(a: Valor, b: Valor): number {
    if (a === null || b === null) this.lancar('java.lang.NullPointerException', null);
    const comp = this.classe('java.lang.Comparable');
    const cls = this.classeDe(a);
    if (!ehSubclasse(cls, comp)) {
      this.lancar('java.lang.ClassCastException', `class ${this.nomeQualificado(cls)} cannot be cast to class java.lang.Comparable (${this.modulo(cls)}java.lang.Comparable is in module java.base of loader 'bootstrap')`);
    }
    const m = comp.metodos.find(x => x.nome === 'compareTo')!;
    return this.invocar(m, a, [b], true) as number;
  }

  nomeQualificado(c: Classe): string {
    return c.binario;
  }

  modulo(c: Classe): string {
    return c.biblioteca ? `${c.binario} is in module java.base of loader 'bootstrap'; ` : `${c.binario} is in unnamed module of loader 'app'; `;
  }

  /** O valor primitivo dentro de um `Object`, para as coleções. */
  encaixarSePrim(v: Valor, t: Tipo): Valor {
    if (t.k !== 'prim') return v;
    return encaixar(caixaDoPrim(t.nome), v as number | bigint | boolean);
  }

  /** `String.valueOf`: como cada valor aparece num texto. */
  paraTexto(v: Valor, t?: Tipo): string {
    if (v === null) return 'null';
    if (t?.k === 'prim') {
      switch (t.nome) {
        case 'char': return String.fromCharCode(v as number);
        case 'double': return doubleParaTexto(v as number);
        case 'float': return doubleParaTexto(v as number, true);
        case 'boolean': return String(v);
        default: return String(v);
      }
    }
    if (typeof v === 'boolean' || typeof v === 'bigint') return String(v);
    if (typeof v === 'number') return Number.isInteger(v) && !Object.is(v, -0) ? String(v) : doubleParaTexto(v);
    if (ehTexto(v)) return texto(v);
    if (v instanceof Caixa) {
      if (v.tipo === 'Character') return String.fromCharCode(v.v as number);
      if (v.tipo === 'Double') return doubleParaTexto(v.v as number);
      if (v.tipo === 'Float') return doubleParaTexto(v.v as number, true);
      return String(v.v);
    }
    if (v instanceof Vetor) return `${this.nomeDoVetor(v.t)}@${v.id.toString(16)}`;
    const m = this.classe('java.lang.Object').metodos.find(x => x.nome === 'toString')!;
    const r = this.invocar(m, v, [], true);
    return r === null ? 'null' : texto(r as string);
  }

  nomeDoVetor(t: Tipo): string {
    const codigo: Record<string, string> = { int: 'I', long: 'J', double: 'D', float: 'F', boolean: 'Z', char: 'C', byte: 'B', short: 'S' };
    if (t.k === 'prim') return `[${codigo[t.nome]}`;
    if (t.k === 'vetor') return `[${this.nomeDoVetor(t.t)}`;
    if (t.k === 'classe') return `[L${t.c.binario};`;
    return '[Ljava.lang.Object;';
  }

  /* ── Exceções ──────────────────────────────────────────────────────── */

  /** Lança uma exceção da biblioteca, como o `java` a lançaria. */
  lancar(q: string, mensagem: string | null): never {
    this.lancarCom(q, mensagem === null ? [] : [novoTexto(mensagem)]);
  }

  /**
   * Lança uma exceção da biblioteca pelo construtor que recebe estes
   * argumentos: a `SQLException` do driver nasce com o estado e o código, e
   * é por eles que `getSQLState()` e `getErrorCode()` respondem.
   */
  lancarCom(q: string, args: Valor[]): never {
    const c = this.classe(q);
    const str = this.classe('java.lang.String');
    const aceitaTexto = (t: Tipo) => t.k === 'classe' && (t.c === str || t.c.qualificado === 'java.lang.CharSequence' || t.c.qualificado === 'java.lang.Object');
    const serve = (t: Tipo, v: Valor) => (t.k === 'prim' ? typeof v === 'number' || typeof v === 'bigint' : aceitaTexto(t) ? v === null || ehTexto(v) || t.k !== 'classe' || t.c !== str : v === null || !ehTexto(v));
    const ctor = c.construtores.find(k => k.params.length === args.length && k.params.every((t, i) => serve(t, args[i])));
    const o = new Obj(c);
    for (let k: Classe | null = c; k; k = k.mae?.k === 'classe' ? k.mae.c : null) {
      for (const f of k.campos.values()) if (!f.mods.has('static')) o.campos.set(f, padrao(f.t));
    }
    o.nativo = { rastro: this.rastro() };
    if (ctor) this.rodarConstrutor(o, c, ctor, args);
    throw new ExcecaoJava(o);
  }

  /** O "because ..." da `NullPointerException` útil do Java: de onde veio o nulo. */
  descrever(e: Expr): string {
    let x = e;
    while (x.k === 'paren' || x.k === 'cast') x = x.e;
    const s = this.a.simbolos.get(x);
    if (s?.k === 'local') return `"${s.l.nome}"`;
    if (s?.k === 'campo') {
      if (s.f.mods.has('static')) return `"${s.f.dono.binario}.${s.f.nome}"`;
      /* O caminho até o campo: `this.nome`, `p.nome`, ou só o nome quando o objeto não tem nome. */
      if (x.k === 'nome' || (x.k === 'membro' && x.alvo.k === 'this')) return `"this.${s.f.nome}"`;
      if (x.k === 'membro') {
        const base = this.descrever(x.alvo);
        return base.startsWith('"') && base !== '"<unknown>"' ? `"${base.slice(1, -1)}.${s.f.nome}"` : `"${s.f.nome}"`;
      }
      return `"${s.f.nome}"`;
    }
    if (x.k === 'chamada') {
      const info = this.a.chamadas.get(x);
      if (info) return `the return value of "${this.assinaturaParaNpe(info.m)}"`;
    }
    if (x.k === 'indice') {
      return `"${this.descrever(x.alvo).replace(/^"|"$/g, '')}[${this.descreverIndice(x.i)}]"`;
    }
    return '"<unknown>"';
  }

  descreverIndice(e: Expr): string {
    const s = this.a.simbolos.get(e);
    if (s?.k === 'local') return s.l.nome;
    if (e.k === 'num') return e.v;
    return '...';
  }

  assinaturaParaNpe(m: Metodo): string {
    /* O Java encurta só estas duas: `String.length()`, mas `java.lang.Integer.intValue()`. */
    const nome = (c: Classe) => (c.binario === 'java.lang.String' || c.binario === 'java.lang.Object' ? c.nome : c.binario);
    const tipo = (t: Tipo): string => {
      const a = apagar(t);
      if (a.k === 'classe') return nome(a.c);
      if (a.k === 'vetor') return `${tipo(a.t)}[]`;
      return nomeDoTipo(a);
    };
    return `${nome(m.dono)}.${m.nome}(${m.params.map(tipo).join(', ')})`;
  }

  npe(oque: string, e: Expr): never {
    this.lancar('java.lang.NullPointerException', `${oque} because ${this.descrever(e)} is null`);
  }

  /* ── Instruções ────────────────────────────────────────────────────── */

  get q(): Quadro {
    return this.pilha[this.pilha.length - 1];
  }

  executarBloco(b: Bloco): Sinal | undefined {
    for (const i of b.corpo) {
      const s = this.instr(i);
      if (s) return s;
    }
    return undefined;
  }

  instr(i: Instr): Sinal | undefined {
    this.passo();
    if (i.k !== 'bloco') this.marcar(i.ini);
    switch (i.k) {
      case 'bloco': return this.executarBloco(i);
      case 'vazia': case 'classeLocal': return undefined;
      case 'var':
        for (const dc of i.decl) {
          const l = this.a.locais.get(dc)!;
          if (dc.e) {
            this.marcar(dc.e.pos);
            this.q.locais.set(l.id, this.valorConvertido(dc.e, l.t));
          }
        }
        return undefined;
      case 'expr':
        this.valor(i.e);
        return undefined;
      case 'if':
        if (this.valor(i.c) === true) return this.instr(i.entao);
        return i.senao ? this.instr(i.senao) : undefined;
      case 'while':
        while (this.valorBool(i.c)) {
          const s = this.instr(i.corpo);
          if (s) {
            if (s.k === 'break' && !s.rotulo) break;
            if (s.k === 'continue' && !s.rotulo) continue;
            return s;
          }
        }
        return undefined;
      case 'do':
        do {
          const s = this.instr(i.corpo);
          if (s) {
            if (s.k === 'break' && !s.rotulo) break;
            if (s.k === 'continue' && !s.rotulo) continue;
            return s;
          }
        } while (this.valorBool(i.c));
        return undefined;
      case 'for': {
        for (const x of i.init) this.instr(x);
        while (!i.c || this.valorBool(i.c)) {
          const s = this.instr(i.corpo);
          if (s) {
            if (s.k === 'break' && !s.rotulo) break;
            if (!(s.k === 'continue' && !s.rotulo)) return s;
          }
          for (const p of i.passo) this.valor(p);
        }
        return undefined;
      }
      case 'foreach': return this.paraCada(i);
      case 'rotulo': {
        const s = this.instrRotulada(i.corpo, i.nome);
        if (s && (s.k === 'break' || s.k === 'continue') && s.rotulo === i.nome) return undefined;
        return s;
      }
      case 'switch': {
        const s = this.switchInstr(i.e, i.casos, i.seta);
        if (s?.k === 'break' && !s.rotulo) return undefined;
        return s;
      }
      case 'break': return { k: 'break', rotulo: i.rotulo };
      case 'continue': return { k: 'continue', rotulo: i.rotulo };
      case 'return': return { k: 'return', v: i.e ? this.valorConvertido(i.e, undefined) : null };
      case 'yield': return { k: 'yield', v: this.valorConvertido(i.e, undefined) };
      case 'throw': {
        const v = this.valor(i.e);
        this.marcar(i.ini);
        if (v === null) this.lancar('java.lang.NullPointerException', `Cannot throw exception because ${this.descrever(i.e)} is null`);
        throw new ExcecaoJava(v as Obj);
      }
      case 'try': return this.tentar(i);
    }
  }

  /** O laço rotulado: o `continue rotulo` volta ao começo dele, e não do laço de dentro. */
  instrRotulada(i: Instr, rotulo: string): Sinal | undefined {
    if (i.k !== 'while' && i.k !== 'for' && i.k !== 'do' && i.k !== 'foreach') return this.instr(i);
    const corpo = i.corpo;
    const rodarCorpo = (): Sinal | 'parar' | undefined => {
      const s = this.instr(corpo);
      if (!s) return undefined;
      if (s.k === 'break' && (!s.rotulo || s.rotulo === rotulo)) return 'parar';
      if (s.k === 'continue' && (!s.rotulo || s.rotulo === rotulo)) return undefined;
      return s;
    };
    switch (i.k) {
      case 'while':
        while (this.valorBool(i.c)) {
          const s = rodarCorpo();
          if (s === 'parar') break;
          if (s) return s;
        }
        return undefined;
      case 'do':
        do {
          const s = rodarCorpo();
          if (s === 'parar') break;
          if (s) return s;
        } while (this.valorBool(i.c));
        return undefined;
      case 'for':
        for (const x of i.init) this.instr(x);
        while (!i.c || this.valorBool(i.c)) {
          const s = rodarCorpo();
          if (s === 'parar') break;
          if (s) return s;
          for (const p of i.passo) this.valor(p);
        }
        return undefined;
      case 'foreach': {
        const l = this.a.locais.get(i)!;
        for (const v of this.iterar(i.e, i.ini)) {
          this.q.locais.set(l.id, this.converter(v, undefined, l.t, i.e));
          const s = rodarCorpo();
          if (s === 'parar') break;
          if (s) return s;
        }
        return undefined;
      }
    }
  }

  paraCada(i: Extract<Instr, { k: 'foreach' }>): Sinal | undefined {
    const l = this.a.locais.get(i)!;
    const te = this.a.tipos.get(i.e);
    const elem = te?.k === 'vetor' ? te.t : undefined;
    for (const v of this.iterar(i.e, i.ini)) {
      this.q.locais.set(l.id, this.converter(v, elem, l.t, i.e));
      const s = this.instr(i.corpo);
      if (s) {
        if (s.k === 'break' && !s.rotulo) break;
        if (s.k === 'continue' && !s.rotulo) continue;
        return s;
      }
    }
    return undefined;
  }

  /** O que o `for (x : coisa)` percorre: o vetor, ou o `iterator()` do `Iterable`. */
  *iterar(e: Expr, pos: number): Generator<Valor> {
    const v = this.valor(e);
    if (v === null) this.npe('Cannot read the array length', e);
    if (v instanceof Vetor) {
      for (let k = 0; k < v.v.length; k++) yield v.v[k];
      return;
    }
    const it = this.classe('java.lang.Iterable').metodos.find(m => m.nome === 'iterator')!;
    const iterador = this.invocar(it, v, [], true);
    const ic = this.classe('java.util.Iterator');
    const hasNext = ic.metodos.find(m => m.nome === 'hasNext')!;
    const next = ic.metodos.find(m => m.nome === 'next')!;
    /* O `next()` acontece na linha do `for`: é ali que o rastro aponta a lista mexida por dentro. */
    for (;;) {
      this.marcar(pos);
      if (this.invocar(hasNext, iterador, [], true) !== true) return;
      const v = this.invocar(next, iterador, [], true);
      yield v;
    }
  }

  tentar(i: Extract<Instr, { k: 'try' }>): Sinal | undefined {
    const recursos: Valor[] = [];
    let sinal: Sinal | undefined;
    let pendente: unknown = null;
    try {
      /* O erro do corpo vence o do fechamento, que fica guardado nele como suprimido. */
      let doCorpo: unknown = null;
      try {
        for (const r of i.recursos) {
          if (r.k === 'var') {
            const dc = r.decl[0];
            const l = this.a.locais.get(dc)!;
            const v = this.valorConvertido(dc.e!, l.t);
            this.q.locais.set(l.id, v);
            recursos.push(v);
          } else if (r.k === 'expr') recursos.push(this.valor(r.e));
        }
        sinal = this.executarBloco(i.corpo);
      } catch (x) {
        doCorpo = x;
      }
      /* Os recursos fecham na ordem contrária, antes do `catch`. */
      for (const r of recursos.reverse()) {
        if (r === null) continue;
        try {
          const close = this.classe('java.lang.AutoCloseable').metodos.find(m => m.nome === 'close')!;
          this.invocar(close, r, [], true);
        } catch (x) {
          if (!doCorpo) doCorpo = x;
          else if (doCorpo instanceof ExcecaoJava && x instanceof ExcecaoJava) (doCorpo.obj.nativo.suprimidas ??= []).push(x.obj);
        }
      }
      if (doCorpo) throw doCorpo;
    } catch (x) {
      if (!(x instanceof ExcecaoJava)) {
        pendente = x;
      } else {
        const c = i.catches.find(k => (this.a.tiposDoCatch.get(k) ?? []).some(t => t.k === 'classe' && ehSubclasse(x.obj.classe, t.c)));
        if (!c) pendente = x;
        else {
          const l = this.a.locais.get(c)!;
          this.q.locais.set(l.id, x.obj);
          try {
            sinal = this.executarBloco(c.corpo);
          } catch (y) {
            pendente = y;
          }
        }
      }
    }
    if (i.finally) {
      const s = this.executarBloco(i.finally);
      if (s) return s;
    }
    if (pendente) throw pendente;
    return sinal;
  }

  /* ── switch ────────────────────────────────────────────────────────── */

  casa(v: Valor, r: Expr, alvo: Tipo | undefined): boolean {
    const k = this.a.constantesDeCase.get(r);
    if (k) return v instanceof Obj && v.nativo?.nome === k.nome;
    if (r.k === 'null') return v === null;
    const x = this.valorConvertido(r, alvo && alvo.k === 'prim' ? alvo : undefined);
    if (ehTexto(v) && ehTexto(x)) return texto(v) === texto(x);
    if (v instanceof Caixa) return v.v === x;
    return v === x;
  }

  escolherCaso(v: Valor, casos: CasoDeSwitch[], alvo: Tipo | undefined, e: Expr): number {
    if (v === null && !casos.some(c => c.rotulos.some(r => r.k === 'null'))) {
      if (alvo?.k === 'classe' && alvo.c.tipo === 'enum') this.npe(`Cannot invoke "${alvo.c.binario}.ordinal()"`, e);
      this.npe(`Cannot invoke "${alvo?.k === 'classe' ? alvo.c.binario : 'Object'}.hashCode()"`, e);
    }
    const sem = v instanceof Caixa ? v.v : v;
    let i = casos.findIndex(c => c.rotulos.some(r => this.casa(sem as Valor, r, alvo)));
    if (i < 0) i = casos.findIndex(c => c.padrao);
    return i;
  }

  switchInstr(e: Expr, casos: CasoDeSwitch[], seta: boolean): Sinal | undefined {
    const alvo = this.a.tipos.get(e);
    const v = this.valor(e);
    const i = this.escolherCaso(v, casos, alvo && semCaixa(alvo), e);
    if (i < 0) return undefined;
    if (seta) {
      const s = casos[i].seta;
      if (!s) return undefined;
      if ('k' in s && s.k === 'bloco') return this.executarBloco(s);
      if ('k' in s && s.k === 'throw') return this.instr(s as Instr);
      this.valor(s as Expr);
      return undefined;
    }
    for (let k = i; k < casos.length; k++) {
      for (const x of casos[k].corpo) {
        const s = this.instr(x);
        if (s) return s;
      }
    }
    return undefined;
  }

  switchExpr(e: Extract<Expr, { k: 'switch' }>): Valor {
    const alvo = this.a.tipos.get(e.e);
    const v = this.valor(e.e);
    const i = this.escolherCaso(v, e.casos, alvo && semCaixa(alvo), e.e);
    const tipo = this.a.tipos.get(e);
    if (i < 0) {
      if (alvo?.k === 'classe' && alvo.c.tipo === 'enum') this.lancar('java.lang.MatchException', null);
      return null;
    }
    const caso = e.casos[i];
    const sinal = (s: Sinal | undefined): Valor => {
      if (s?.k === 'yield') return s.v;
      if (s) throw new Error('sinal fora de lugar num switch de expressão');
      return null;
    };
    if (e.seta) {
      const s = caso.seta!;
      if ('k' in s && s.k === 'bloco') return sinal(this.executarBloco(s));
      if ('k' in s && s.k === 'throw') return sinal(this.instr(s as Instr));
      return this.valorConvertido(s as Expr, tipo);
    }
    for (let k = i; k < e.casos.length; k++) {
      for (const x of e.casos[k].corpo) {
        const s = this.instr(x);
        if (s) return sinal(s);
      }
    }
    return null;
  }

  /* ── Expressões ────────────────────────────────────────────────────── */

  valorBool(e: Expr): boolean {
    return this.valorConvertido(e, { k: 'prim', nome: 'boolean' }) === true;
  }

  /** O valor da expressão já convertido para o lugar em que ela entra. */
  valorConvertido(e: Expr, para: Tipo | undefined): Valor {
    const v = this.valor(e);
    const alvo = this.a.conversoes.get(e) ?? para;
    if (!alvo) return v;
    return this.converter(v, this.a.tipos.get(e), alvo, e);
  }

  converter(v: Valor, de: Tipo | undefined, para: Tipo, e: Expr): Valor {
    if (para.k === 'prim') {
      if (v === null) {
        const caixa = de && de.k === 'classe' ? de.c.binario : `java.lang.${caixaDoPrim(para.nome)}`;
        const metodo = de && de.k === 'classe' && primDe(de.c.nome) ? `${primDe(de.c.nome)}Value` : `${para.nome}Value`;
        this.npe(`Cannot invoke "${caixa}.${metodo}()"`, e);
      }
      let x = v;
      let origem: Prim | null = de && de.k === 'prim' ? de.nome : null;
      if (x instanceof Caixa) {
        origem = primDe(x.tipo);
        x = x.v;
      }
      return converterPrim(x as number | bigint | boolean, origem ?? para.nome, para.nome);
    }
    if (v === null || v instanceof Obj || v instanceof Vetor || v instanceof Caixa || v instanceof Funcao || ehTexto(v)) return v;
    /* Primitivo entrando num lugar de objeto: a caixa. */
    const p: Prim = de && de.k === 'prim' ? de.nome : typeof v === 'boolean' ? 'boolean' : typeof v === 'bigint' ? 'long' : 'int';
    if (para.k === 'classe') {
      const destino = primDe(para.c.nome);
      if (destino && para.c.pacote === 'java.lang' && destino !== p) {
        return encaixar(caixaDoPrim(destino), converterPrim(v, p, destino) as number | bigint | boolean);
      }
    }
    return encaixar(caixaDoPrim(p), v);
  }

  valor(e: Expr): Valor {
    switch (e.k) {
      case 'num': {
        if (e.tipo === 'int') return numeroInt(e.v);
        if (e.tipo === 'long') return numeroLong(e.v);
        const n = Number(e.v.replace(/_/g, '').replace(/[dDfF]$/, ''));
        return e.tipo === 'float' ? Math.fround(n) : n;
      }
      case 'texto': return e.v;
      case 'char': return e.v.charCodeAt(0);
      case 'bool': return e.v;
      case 'null': return null;
      case 'paren': return this.valor(e.e);
      case 'this': return this.q.eu;
      case 'nome': return this.lerNome(e);
      case 'membro': return this.lerMembro(e);
      case 'classe': {
        const t = this.a.tipos.get(e);
        const arg = t?.k === 'classe' ? t.args[0] : undefined;
        return this.objetoDeClasse(arg?.k === 'classe' ? arg.c : this.classe('java.lang.Object'));
      }
      case 'chamada': return this.chamar(e);
      case 'novo': return this.criar(e);
      case 'novoVetor': {
        const t = this.a.tipos.get(e)! as Extract<Tipo, { k: 'vetor' }>;
        if (e.itens) return new Vetor(t.t, e.itens.map(x => this.valorConvertido(x, t.t)));
        const dims = e.dims.map(d => this.valorConvertido(d, { k: 'prim', nome: 'int' }) as number);
        for (const d of dims) if (d < 0) this.lancar('java.lang.NegativeArraySizeException', String(d));
        const fazer = (t: Extract<Tipo, { k: 'vetor' }>, k: number): Vetor => {
          const n = dims[k];
          const v = new Vetor(t.t, []);
          for (let i = 0; i < n; i++) v.v.push(k + 1 < dims.length ? fazer(t.t as Extract<Tipo, { k: 'vetor' }>, k + 1) : padrao(t.t));
          return v;
        };
        return fazer(t, 0);
      }
      case 'inicVetor': {
        const t = this.a.tipos.get(e)! as Extract<Tipo, { k: 'vetor' }>;
        return new Vetor(t.t, e.itens.map(x => this.valorConvertido(x, t.t)));
      }
      case 'indice': {
        const alvo = this.valor(e.alvo);
        const i = this.valorConvertido(e.i, { k: 'prim', nome: 'int' }) as number;
        if (alvo === null) this.npe(`Cannot load from ${this.cargaDoVetor(e)} array`, e.alvo);
        const v = alvo as Vetor;
        if (i < 0 || i >= v.v.length) this.lancar('java.lang.ArrayIndexOutOfBoundsException', `Index ${i} out of bounds for length ${v.v.length}`);
        return v.v[i];
      }
      case 'lambda': return this.lambda(e);
      case 'refMetodo': return this.referencia(e);
      case 'unario': return this.unario(e);
      case 'posfixo': {
        const antes = this.valor(e.e);
        const t = this.a.tipos.get(e.e)!;
        this.escreverEm(e.e, this.somarUm(antes, t, e.op === '++' ? 1 : -1, e.e));
        return antes;
      }
      case 'binario': return this.binario(e);
      case 'atrib': return this.atribuir(e);
      case 'cond': return this.valorBool(e.c) ? this.valorConvertido(e.a, undefined) : this.valorConvertido(e.b, undefined);
      case 'instanceof': {
        const v = this.valor(e.e);
        const alvo = this.a.tipos.get(e.e);
        void alvo;
        const t = this.tipoDoInstanceof(e);
        const r = v !== null && this.ehInstancia(v, t);
        if (r && e.nome) this.q.locais.set(this.a.locais.get(e)!.id, v);
        return r;
      }
      case 'cast': {
        const de = this.a.tipos.get(e.e);
        const para = this.a.tipos.get(e)!;
        const v = this.valor(e.e);
        if (para.k === 'prim') {
          if (v instanceof Caixa) return converterPrim(v.v, primDe(v.tipo)!, para.nome);
          return converterPrim(v as number | bigint | boolean, de?.k === 'prim' ? de.nome : para.nome, para.nome);
        }
        if (v === null) return null;
        if (de?.k === 'prim') return this.converter(v, de, para, e);
        if (!this.ehInstancia(v, para)) {
          const c = this.classeDe(v);
          const p = apagar(para);
          const pc = p.k === 'classe' ? p.c : this.classe('java.lang.Object');
          const vetor = v instanceof Vetor ? this.nomeDoVetor(v.t) : c.binario;
          const desc = c.biblioteca === pc.biblioteca && !c.biblioteca
            ? `(${vetor} and ${pc.binario} are in unnamed module of loader 'app')`
            : `(${vetor} ${c.biblioteca ? "is in module java.base of loader 'bootstrap'" : "is in unnamed module of loader 'app'"}; ${pc.binario} ${pc.biblioteca ? "is in module java.base of loader 'bootstrap'" : "is in unnamed module of loader 'app'"})`;
          const descIgual = c.biblioteca && pc.biblioteca ? `(${vetor} and ${pc.binario} are in module java.base of loader 'bootstrap')` : desc;
          this.lancar('java.lang.ClassCastException', `class ${vetor} cannot be cast to class ${pc.binario} ${descIgual}`);
        }
        return v;
      }
      case 'switch': return this.switchExpr(e);
      case 'super': return this.q.eu;
    }
  }

  cargaDoVetor(e: Extract<Expr, { k: 'indice' }>): string {
    const t = this.a.tipos.get(e);
    if (t?.k === 'prim') return `"${t.nome}"`.replace(/"/g, '') + '';
    return 'object';
  }

  tipoDoInstanceof(e: Extract<Expr, { k: 'instanceof' }>): Tipo {
    return this.a.tiposDoInstanceof.get(e) ?? { k: 'erro' };
  }

  ehInstancia(v: Valor, t: Tipo): boolean {
    const a = apagar(t);
    if (a.k === 'vetor') return v instanceof Vetor;
    if (a.k !== 'classe') return true;
    if (a.c.qualificado === 'java.lang.Object') return true;
    if (v instanceof Vetor) return false;
    return ehSubclasse(this.classeDe(v), a.c);
  }

  objetoDeClasse(c: Classe): Obj {
    const o = new Obj(this.classe('java.lang.Class'));
    o.nativo = { classe: c };
    return o;
  }

  /* ── Nomes e campos ────────────────────────────────────────────────── */

  lerNome(e: Extract<Expr, { k: 'nome' }>): Valor {
    const s = this.a.simbolos.get(e);
    if (!s) throw new Error(`nome sem símbolo: ${e.nome}`);
    if (s.k === 'local') {
      if (this.q.locais.has(s.l.id)) return this.q.locais.get(s.l.id)!;
      return this.capturado(s.l.id);
    }
    if (s.k === 'campo') {
      if (s.f.mods.has('static')) {
        this.iniciar(s.f.dono);
        return this.estaticos.get(s.f) ?? null;
      }
      const dono = this.instanciaDe(s.f.dono);
      return dono.campos.get(s.f) ?? null;
    }
    return null;
  }

  capturado(id: number): Valor {
    for (let o = this.q.eu; o instanceof Obj; o = o.fora) {
      if (o.captura?.has(id)) return o.captura.get(id)!;
    }
    throw new Error('local sem valor');
  }

  /** O `this` que tem o campo: o próprio, ou o da classe de fora, para a classe interna. */
  instanciaDe(c: Classe): Obj {
    let o = this.q.eu as Obj | null;
    while (o && !ehSubclasse(o.classe, c)) o = o.fora;
    if (!o) throw new Error(`sem instância de ${c.nome}`);
    return o;
  }

  lerMembro(e: Extract<Expr, { k: 'membro' }>): Valor {
    const s = this.a.simbolos.get(e);
    if (s?.k === 'campo' && s.f.mods.has('static')) {
      if (this.a.simbolos.get(e.alvo)?.k !== 'classe' && e.alvo.k !== 'nome') this.valor(e.alvo);
      this.iniciar(s.f.dono);
      return this.estaticos.get(s.f) ?? null;
    }
    if (s?.k === 'classe' || s?.k === 'pacote') return null;
    const alvo = this.valor(e.alvo);
    if (s?.k === 'comprimento') {
      if (alvo === null) this.npe('Cannot read the array length', e.alvo);
      return (alvo as Vetor).v.length;
    }
    if (s?.k === 'campo') {
      if (alvo === null) this.npe(`Cannot read field "${s.f.nome}"`, e.alvo);
      return (alvo as Obj).campos.get(s.f) ?? null;
    }
    throw new Error(`membro sem símbolo: ${e.nome}`);
  }

  escreverEm(alvo: Expr, v: Valor) {
    let x = alvo;
    while (x.k === 'paren') x = x.e;
    if (x.k === 'indice') {
      const vet = this.valor(x.alvo);
      const i = this.valorConvertido(x.i, { k: 'prim', nome: 'int' }) as number;
      this.guardarNoVetor(vet, i, v, x);
      return;
    }
    const s = this.a.simbolos.get(x);
    if (s?.k === 'local') {
      this.q.locais.set(s.l.id, v);
      return;
    }
    if (s?.k === 'campo') {
      if (s.f.mods.has('static')) {
        this.iniciar(s.f.dono);
        this.estaticos.set(s.f, v);
        return;
      }
      if (x.k === 'membro') {
        const o = this.valor(x.alvo);
        if (o === null) this.npe(`Cannot assign field "${s.f.nome}"`, x.alvo);
        (o as Obj).campos.set(s.f, v);
        return;
      }
      this.instanciaDe(s.f.dono).campos.set(s.f, v);
    }
  }

  guardarNoVetor(vet: Valor, i: number, v: Valor, x: Extract<Expr, { k: 'indice' }>) {
    if (vet === null) this.npe(`Cannot store to ${this.cargaDoVetor(x)} array`, x.alvo);
    const a = vet as Vetor;
    if (i < 0 || i >= a.v.length) this.lancar('java.lang.ArrayIndexOutOfBoundsException', `Index ${i} out of bounds for length ${a.v.length}`);
    a.v[i] = v;
  }

  atribuir(e: Extract<Expr, { k: 'atrib' }>): Valor {
    const tAlvo = this.a.tipos.get(e.alvo)!;
    let alvo = e.alvo;
    while (alvo.k === 'paren') alvo = alvo.e;
    if (e.op === '=') {
      /* O vetor e o índice se avaliam antes do valor, como no Java. */
      if (alvo.k === 'indice') {
        const vet = this.valor(alvo.alvo);
        const i = this.valorConvertido(alvo.i, { k: 'prim', nome: 'int' }) as number;
        const v = this.valorConvertido(e.e, tAlvo);
        this.guardarNoVetor(vet, i, v, alvo);
        return v;
      }
      if (alvo.k === 'membro') {
        const s = this.a.simbolos.get(alvo);
        if (s?.k === 'campo' && !s.f.mods.has('static')) {
          const o = this.valor(alvo.alvo);
          const v = this.valorConvertido(e.e, tAlvo);
          if (o === null) this.npe(`Cannot assign field "${s.f.nome}"`, alvo.alvo);
          (o as Obj).campos.set(s.f, v);
          return v;
        }
      }
      const v = this.valorConvertido(e.e, tAlvo);
      this.escreverEm(alvo, v);
      return v;
    }
    const op = e.op.slice(0, -1);
    const antes = this.valor(alvo);
    const depois = this.operar(op, antes, this.valor(e.e), tAlvo, this.a.tipos.get(e.e)!, e, true);
    this.escreverEm(alvo, depois);
    return depois;
  }

  somarUm(v: Valor, t: Tipo, d: number, e: Expr): Valor {
    const p = semCaixa(t);
    if (p.k !== 'prim') return v;
    let x: Valor = v;
    if (x instanceof Caixa) x = x.v;
    if (x === null) this.npe(`Cannot invoke "${(t as Extract<Tipo, { k: 'classe' }>).c?.binario}.intValue()"`, e);
    let r: number | bigint;
    if (p.nome === 'long') r = BigInt.asIntN(64, (x as bigint) + BigInt(d));
    else r = converterPrim((x as number) + d, 'double', p.nome) as number;
    if (p.nome === 'double') r = (x as number) + d;
    if (p.nome === 'float') r = Math.fround((x as number) + d);
    return t.k === 'prim' ? r : encaixar(caixaDoPrim(p.nome), r);
  }

  unario(e: Extract<Expr, { k: 'unario' }>): Valor {
    const t = this.a.tipos.get(e)!;
    if (e.op === '++' || e.op === '--') {
      const v = this.somarUm(this.valor(e.e), this.a.tipos.get(e.e)!, e.op === '++' ? 1 : -1, e.e);
      this.escreverEm(e.e, v);
      return v;
    }
    if (e.op === '!') return !this.valorBool(e.e);
    const v = this.valorConvertido(e.e, t);
    if (t.k !== 'prim') return v;
    switch (e.op) {
      case '-':
        if (t.nome === 'long') return BigInt.asIntN(64, -(v as bigint));
        if (t.nome === 'int') return (-(v as number)) | 0;
        return -(v as number);
      case '~':
        if (t.nome === 'long') return ~(v as bigint);
        return ~(v as number);
      default: return v;
    }
  }

  binario(e: Extract<Expr, { k: 'binario' }>): Valor {
    if (e.op === '&&') return this.valorBool(e.a) && this.valorBool(e.b);
    if (e.op === '||') return this.valorBool(e.a) || this.valorBool(e.b);
    const ta = this.a.tipos.get(e.a)!;
    const tb = this.a.tipos.get(e.b)!;
    const a = this.valor(e.a);
    const b = this.valor(e.b);
    return this.operar(e.op, a, b, ta, tb, e, false);
  }

  /** Uma conta do Java. `atribuicao` é o `+=`: o resultado volta ao tipo da variável, com estreitamento. */
  operar(op: string, a: Valor, b: Valor, ta: Tipo, tb: Tipo, e: Expr, atribuicao: boolean): Valor {
    const str = this.classe('java.lang.String');
    const ehStr = (t: Tipo) => t.k === 'classe' && t.c === str;
    if (op === '+' && (ehStr(ta) || ehStr(tb))) {
      const s = this.paraTexto(a, ta) + this.paraTexto(b, tb);
      return this.constante(e) ? s : novoTexto(s);
    }
    if (op === '==' || op === '!=') {
      const pa = semCaixa(ta);
      const pb = semCaixa(tb);
      let igual: boolean;
      if ((ta.k === 'prim' || tb.k === 'prim') && pa.k === 'prim' && pb.k === 'prim') {
        const t = pa.nome === 'boolean' ? pa : promover(pa, pb)!;
        const x = this.converter(a, ta, t, e);
        const y = this.converter(b, tb, t, e);
        igual = x === y;
      } else igual = a === b;
      return op === '==' ? igual : !igual;
    }
    const pa = semCaixa(ta);
    const pb = semCaixa(tb);
    if (pa.k === 'prim' && pb.k === 'prim' && pa.nome === 'boolean') {
      const x = this.converter(a, ta, pa, e) as boolean;
      const y = this.converter(b, tb, pb, e) as boolean;
      if (op === '&') return x && y;
      if (op === '|') return x || y;
      if (op === '^') return x !== y;
    }
    if (op === '<<' || op === '>>' || op === '>>>') {
      const t = semCaixa(ta) as Extract<Tipo, { k: 'prim' }>;
      const tr: Prim = t.nome === 'long' ? 'long' : 'int';
      const x = this.converter(a, ta, { k: 'prim', nome: tr }, e);
      const yraw = this.converter(b, tb, semCaixa(tb), e);
      const n = typeof yraw === 'bigint' ? Number(BigInt.asIntN(32, yraw)) : (yraw as number);
      let r: number | bigint;
      if (tr === 'long') {
        const s = BigInt(n & 63);
        r = op === '<<' ? BigInt.asIntN(64, (x as bigint) << s) : op === '>>' ? (x as bigint) >> s : BigInt.asIntN(64, BigInt.asUintN(64, x as bigint) >> s);
      } else {
        const s = n & 31;
        r = op === '<<' ? (x as number) << s : op === '>>' ? (x as number) >> s : ((x as number) >>> s) | 0;
      }
      return atribuicao ? this.estreitar(r, tr, ta) : r;
    }
    const t = promover(ta, tb) as Extract<Tipo, { k: 'prim' }>;
    const x = this.converter(a, ta, t, e);
    const y = this.converter(b, tb, t, e);
    let r: Valor;
    if (['<', '>', '<=', '>='].includes(op)) {
      switch (op) {
        case '<': return (x as number) < (y as number);
        case '>': return (x as number) > (y as number);
        case '<=': return (x as number) <= (y as number);
        default: return (x as number) >= (y as number);
      }
    }
    if (t.nome === 'long') {
      const p = x as bigint;
      const q = y as bigint;
      switch (op) {
        case '+': r = BigInt.asIntN(64, p + q); break;
        case '-': r = BigInt.asIntN(64, p - q); break;
        case '*': r = BigInt.asIntN(64, p * q); break;
        case '/': if (q === 0n) this.lancar('java.lang.ArithmeticException', '/ by zero'); r = BigInt.asIntN(64, p / q); break;
        case '%': if (q === 0n) this.lancar('java.lang.ArithmeticException', '/ by zero'); r = p % q; break;
        case '&': r = p & q; break;
        case '|': r = p | q; break;
        default: r = p ^ q;
      }
    } else if (t.nome === 'int') {
      const p = x as number;
      const q = y as number;
      switch (op) {
        case '+': r = (p + q) | 0; break;
        case '-': r = (p - q) | 0; break;
        case '*': r = Math.imul(p, q); break;
        case '/': if (q === 0) this.lancar('java.lang.ArithmeticException', '/ by zero'); r = (p / q) | 0; break;
        case '%': if (q === 0) this.lancar('java.lang.ArithmeticException', '/ by zero'); r = (p % q) | 0; break;
        case '&': r = p & q; break;
        case '|': r = p | q; break;
        default: r = p ^ q;
      }
    } else {
      const p = x as number;
      const q = y as number;
      switch (op) {
        case '+': r = p + q; break;
        case '-': r = p - q; break;
        case '*': r = p * q; break;
        case '/': r = p / q; break;
        default: r = p % q;
      }
      if (t.nome === 'float') r = Math.fround(r);
    }
    return atribuicao ? this.estreitar(r, t.nome, ta) : r;
  }

  /** O `+=` estreita sem pedir licença: `byte b += 300` dá certo, e dá 44. */
  estreitar(r: Valor, de: Prim, para: Tipo): Valor {
    const p = semCaixa(para);
    if (p.k !== 'prim') return r;
    const v = converterPrim(r as number | bigint | boolean, de, p.nome);
    return para.k === 'prim' ? v : encaixar(caixaDoPrim(p.nome), v as number | bigint | boolean);
  }

  /** A expressão constante, que o compilador já junta: `"a" + "b"` é o mesmo texto que `"ab"`. */
  constante(e: Expr): boolean {
    switch (e.k) {
      case 'texto': case 'num': case 'char': case 'bool': return true;
      case 'paren': return this.constante(e.e);
      case 'binario': return this.constante(e.a) && this.constante(e.b);
      case 'nome': case 'membro': {
        const s = this.a.simbolos.get(e);
        return s?.k === 'campo' && s.f.mods.has('static') && s.f.mods.has('final') && !!s.f.declarador?.e && this.constante(s.f.declarador.e);
      }
      default: return false;
    }
  }

  /* ── Chamadas e criação ────────────────────────────────────────────── */

  chamar(e: Extract<Expr, { k: 'chamada' }>): Valor {
    const info = this.a.chamadas.get(e);
    if (!info) throw new Error('chamada sem método escolhido');
    const m = info.m;
    let eu: Valor = null;
    let virtual = true;
    const alvo = e.alvo;
    if (alvo.k === 'membro') {
      const sa = this.a.simbolos.get(alvo.alvo);
      if (alvo.alvo.k === 'super') {
        eu = this.q.eu;
        virtual = false;
      } else if (sa?.k === 'classe' || m.mods.has('static')) {
        if (sa?.k !== 'classe' && sa?.k !== 'pacote') this.valor(alvo.alvo);
      } else {
        eu = this.valor(alvo.alvo);
        if (eu === null) {
          const args0 = this.argumentos(e.args, info);
          void args0;
          this.marcar(e.pos);
          this.npe(`Cannot invoke "${this.assinaturaParaNpe(m)}"`, alvo.alvo);
        }
      }
    } else if (!m.mods.has('static')) {
      /* No método `default` de uma interface funcional, o `this` é a própria lambda. */
      eu = info.thisDe && this.q.eu instanceof Obj ? this.instanciaDe(info.thisDe) : this.q.eu;
    }
    const args = this.argumentos(e.args, info);
    this.marcar(e.pos);
    if (m.mods.has('static')) this.iniciar(m.dono);
    try {
      return this.invocar(m, eu, args, virtual);
    } catch (x) {
      if (x instanceof ErroDeFormato) this.lancar(x.classe, x.message);
      throw x;
    } finally {
      this.marcar(e.pos);
    }
  }

  criar(e: Extract<Expr, { k: 'novo' }>): Valor {
    const t = this.a.tipos.get(e);
    const anonima = this.a.anonimas.get(e);
    const c = anonima ?? (t?.k === 'classe' ? t.c : null);
    if (!c) throw new Error('new sem classe');
    this.marcar(e.pos);
    let fora: Obj | null = null;
    if (anonima || (c.externa && !c.mods.has('static') && c.tipo === 'class')) {
      fora = this.q.eu instanceof Obj ? this.q.eu : null;
    }
    if (c.qualificado === 'java.lang.String') {
      const info = this.a.chamadas.get(e);
      const args = info ? this.argumentos(e.args, info) : [];
      const a0 = args[0];
      if (a0 instanceof Vetor) return novoTexto(String.fromCharCode(...(a0.v as number[])));
      return novoTexto(a0 === undefined || a0 === null ? '' : texto(a0 as string));
    }
    const captura = c.externa ? new Map(this.q.locais) : null;
    return this.novo(c, e, [], fora, captura && captura.size ? captura : null);
  }

  nomeDaLambda(e: Expr): string {
    let n = this.nomesDeLambda.get(e);
    if (!n) {
      const q = this.q;
      const c = q.classe;
      const k = this.contagemDeLambdas.get(c) ?? 0;
      this.contagemDeLambdas.set(c, k + 1);
      const metodo = q.nome === '<init>' ? 'new' : q.nome === '<clinit>' ? 'static' : q.nome.replace(/^lambda\$(.*)\$\d+$/, '$1');
      n = `lambda$${metodo}$${k}`;
      this.nomesDeLambda.set(e, n);
    }
    return n;
  }

  lambda(e: Extract<Expr, { k: 'lambda' }>): Valor {
    const info = this.a.lambdas.get(e)!;
    const captura = new Map(this.q.locais);
    const eu = this.q.eu;
    const classe = this.q.classe;
    const nome = this.nomeDaLambda(e);
    const alvo = info.alvo.k === 'classe' ? info.alvo.c : this.classe('java.lang.Object');
    return new Funcao(alvo, info.m.nome, args => {
      const locais = new Map(captura);
      info.params.forEach((l, i) => locais.set(l.id, args[i]));
      const quadro = this.quadro(classe, nome, eu, false, locais);
      this.pilha.push(quadro);
      if (this.pilha.length > PROFUNDIDADE_MAXIMA) this.estouroDePilha();
      try {
        if (e.corpo.k === 'bloco') {
          const s = this.executarBloco(e.corpo);
          return s?.k === 'return' ? s.v : null;
        }
        this.marcar(e.corpo.pos);
        if (info.ret.k === 'void') {
          this.valor(e.corpo);
          return null;
        }
        return this.valorConvertido(e.corpo, info.ret);
      } finally {
        this.pilha.pop();
      }
    }, `${classe.binario}$$Lambda`);
  }

  referencia(e: Extract<Expr, { k: 'refMetodo' }>): Valor {
    const info = this.a.refs.get(e)!;
    const alvo = info.alvo.k === 'classe' ? info.alvo.c : this.classe('java.lang.Object');
    const params = info.params;
    let receptor: Valor = null;
    if (info.modo === 'ligado') {
      receptor = this.valor(e.alvo!);
      if (receptor === null) this.npe('Cannot invoke "Object.getClass()"', e.alvo!);
    }
    if (info.modo === 'super') receptor = this.q.eu;
    const m = info.m;
    const conv = (v: Valor, de: Tipo, para: Tipo) => this.converter(v, de, para, e);
    const chamarRef = (args: Valor[]): Valor => {
      switch (info.modo) {
        case 'estatico': return this.invocar(m!, null, args.map((a, i) => conv(a, params[i], m!.params[Math.min(i, m!.params.length - 1)])));
        case 'ligado': return this.invocar(m!, receptor, args.map((a, i) => conv(a, params[i], m!.params[i] ?? params[i])), true);
        case 'super': return this.invocar(m!, receptor, args, false);
        case 'livre': {
          const [r, ...resto] = args;
          if (r === null) this.lancar('java.lang.NullPointerException', null);
          return this.invocar(m!, r, resto.map((a, i) => conv(a, params[i + 1], m!.params[i] ?? params[i + 1])), true);
        }
        case 'construtor': return this.novo(info.c!, null, args, null, null);
        case 'vetor': {
          const t = info.ret as Extract<Tipo, { k: 'vetor' }>;
          return new Vetor(t.t, Array.from({ length: args[0] as number }, () => padrao(t.t)));
        }
      }
    };
    /* O que o método devolve entra no que a interface devolve: `String::length` é `int`, e o `Function` quer `Integer`. */
    const fr = info.funcional.ret;
    return new Funcao(alvo, info.funcional.nome, args => {
      const r = chamarRef(args);
      if (fr.k === 'void') return null;
      if (fr.k !== 'prim' && info.ret.k === 'prim') return encaixar(caixaDoPrim(info.ret.nome), r as number | bigint | boolean);
      if (fr.k === 'prim' && r instanceof Caixa) return converterPrim(r.v, primDe(r.tipo)!, fr.nome);
      if (fr.k === 'prim' && info.ret.k === 'prim' && fr.nome !== info.ret.nome) return converterPrim(r as number | bigint | boolean, info.ret.nome, fr.nome);
      return r;
    }, `${this.q.classe.binario}$$Lambda`);
  }

  campoDoNome(c: Classe, nome: string): Campo | undefined {
    let m = this.campoPorNome.get(c);
    if (!m) {
      m = new Map();
      for (let k: Classe | null = c; k; k = k.mae?.k === 'classe' ? k.mae.c : null) for (const f of k.campos.values()) if (!m.has(f.nome)) m.set(f.nome, f);
      this.campoPorNome.set(c, m);
    }
    return m.get(nome);
  }

  /** Para os nativos: o hash de um valor qualquer, pelo `hashCode` do Java. */
  hashDe(v: Valor): number {
    if (v === null) return 0;
    if (ehTexto(v)) return hashDoTexto(texto(v));
    if (v instanceof Caixa) {
      if (v.tipo === 'Double' || v.tipo === 'Float') return hashDoDouble(v.v as number);
      if (v.tipo === 'Long') return hashDoLong(v.v as bigint);
      if (v.tipo === 'Boolean') return v.v ? 1231 : 1237;
      return v.v as number;
    }
    return this.hash(v);
  }
}

/* ── Conversões entre primitivos ──────────────────────────────────────── */

export function caixaDoPrim(p: Prim): NomeDaCaixa {
  return ({ int: 'Integer', long: 'Long', double: 'Double', float: 'Float', boolean: 'Boolean', char: 'Character', byte: 'Byte', short: 'Short' } as const)[p];
}

export function primDe(nome: string): Prim | null {
  return ({ Integer: 'int', Long: 'long', Double: 'double', Float: 'float', Boolean: 'boolean', Character: 'char', Byte: 'byte', Short: 'short' } as Record<string, Prim>)[nome] ?? null;
}

/** De um primitivo para outro, como o Java converte: o `(int) 3.9` é 3, e o `(int)` de um `double` enorme satura. */
export function converterPrim(v: number | bigint | boolean, de: Prim, para: Prim): number | bigint | boolean {
  if (para === 'boolean' || de === 'boolean') return v;
  let n: number | bigint = v as number | bigint;
  if (para === 'long') {
    if (typeof n === 'bigint') return n;
    if (de === 'double' || de === 'float') {
      if (Number.isNaN(n)) return 0n;
      if (n >= 9.223372036854776e18) return 9223372036854775807n;
      if (n <= -9.223372036854776e18) return -9223372036854775808n;
      return BigInt(Math.trunc(n));
    }
    return BigInt(n);
  }
  if (typeof n === 'bigint') {
    if (para === 'double') return Number(n);
    if (para === 'float') return Math.fround(Number(n));
    n = Number(BigInt.asIntN(32, n));
    de = 'int';
  }
  const x = n as number;
  switch (para) {
    case 'double': return x;
    case 'float': return Math.fround(x);
    case 'int':
      if (de === 'double' || de === 'float') {
        if (Number.isNaN(x)) return 0;
        if (x >= 2147483647) return 2147483647;
        if (x <= -2147483648) return -2147483648;
        return Math.trunc(x) | 0;
      }
      return x | 0;
    case 'char': {
      const i = de === 'double' || de === 'float' ? (converterPrim(x, de, 'int') as number) : x;
      return i & 0xffff;
    }
    case 'short': {
      const i = de === 'double' || de === 'float' ? (converterPrim(x, de, 'int') as number) : x;
      return (i << 16) >> 16;
    }
    case 'byte': {
      const i = de === 'double' || de === 'float' ? (converterPrim(x, de, 'int') as number) : x;
      return (i << 24) >> 24;
    }
  }
  return x;
}

export function padrao(t: Tipo): Valor {
  if (t.k !== 'prim') return null;
  if (t.nome === 'boolean') return false;
  if (t.nome === 'long') return 0n;
  return 0;
}

function numeroInt(v: string): number {
  const s = v.replace(/_/g, '');
  const neg = s.startsWith('-');
  const c = neg ? s.slice(1) : s;
  let n: bigint;
  if (/^0[xXbB]/.test(c)) n = BigInt(c);
  else if (/^0[0-7]+$/.test(c)) n = BigInt('0o' + c.slice(1));
  else n = BigInt(c);
  const x = Number(BigInt.asIntN(32, n));
  return neg ? (-x) | 0 : x;
}

function numeroLong(v: string): bigint {
  const s = v.replace(/_/g, '').replace(/[lL]$/, '');
  const neg = s.startsWith('-');
  const c = neg ? s.slice(1) : s;
  let n: bigint;
  if (/^0[xXbB]/.test(c)) n = BigInt(c);
  else if (/^0[0-7]+$/.test(c)) n = BigInt('0o' + c.slice(1));
  else n = BigInt(c);
  const x = BigInt.asIntN(64, n);
  return neg ? BigInt.asIntN(64, -x) : x;
}

export type { DeclTipo };
