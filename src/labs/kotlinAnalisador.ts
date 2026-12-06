import type {
  ArquivoKotlin, DeclDeClasse, DeclDeFuncao, DeclDePropriedade, Expr, Instr, TipoEscrito, Arg, Param, Condicao,
} from './kotlinSintaxe';
import {
  type Tipo, type Hierarquia, cls, DYN, INT, LONG, DOUBLE, FLOAT, BOOL, CHAR, STRING, UNIT, ANY, ANY_N, NOTHING, NULO,
  NUMERICOS, ehNumerico, anulavel, ehAnulavel, descrever, curto, cabe, comum, substituir, semVariaveis, contemVar, maiorNumerico, nomeCurto,
} from './kotlinTipos';
import { PACOTES_IMPLICITOS } from './bibliotecasKotlin';
import { PACOTES_DE_ESCOPO } from './bibliotecasAndroid';

/**
 * A conferência de tipos do Kotlin da plataforma.
 *
 * Faz o que o `kotlinc` faz antes de gerar qualquer coisa, no pedaço da
 * linguagem que a vereda ensina, e com as mensagens dele: "initializer type
 * mismatch", "unresolved reference", "'val' cannot be reassigned", "only safe
 * (?.) or non-null asserted (!!.) calls are allowed". Se ela acha erro, nada
 * roda — é o requisito 2.1 da CC-MB001 outra vez.
 *
 * E escreve, para o executor, **o que cada nome e cada chamada quis dizer**
 * (`Resolucoes`): qual sobrecarga, qual receptor implícito, que argumento vai
 * em que parâmetro. O executor não decide de novo; decidir duas vezes é o
 * jeito mais rápido de o programa conferido não ser o programa que roda.
 *
 * Ele só aponta erro quando sabe. O que não consegue tipar vira `dyn`, e
 * `dyn` cabe em tudo — pela regra do simulador de Dart.
 */

export interface Problema { arquivo: string; ini: number; fim: number; mensagem: string }

export interface ParamInfo { nome: string; tipo: Tipo; temPadrao: boolean; vararg: boolean; decl?: Param }

export interface Assinatura {
  nome: string;
  tipoParams: string[];
  limites: (Tipo | undefined)[];
  params: ParamInfo[];
  ret: Tipo;
  receptor?: Tipo;
  decl?: DeclDeFuncao;
  classe?: InfoDeClasse;
  nativo?: string;
  composable: boolean;
  /** `suspend fun`: só se chama de uma corrotina ou de outra função suspensa. */
  suspensa?: boolean;
  construtorDe?: InfoDeClasse;
  /** Índice do construtor secundário; ausente no primário. */
  secundario?: number;
  privada: boolean;
  abstrata: boolean;
  infix: boolean;
  pacote?: string;
  arquivo?: string;
}

export interface PropInfo {
  nome: string;
  tipo: Tipo;
  mutavel: boolean;
  classe?: InfoDeClasse;
  decl?: DeclDePropriedade;
  param?: Param;
  nativo?: string;
  receptor?: Tipo;
  tipoParams: string[];
  privada: boolean;
  setterPrivado: boolean;
  abstrata: boolean;
  pacote?: string;
  arquivo?: string;
}

export interface InfoDeClasse {
  qualificado: string;
  pacote: string;
  decl: DeclDeClasse;
  arquivo: ArquivoKotlin;
  biblioteca: boolean;
  tipoParams: string[];
  covariantes: boolean[];
  maes: Extract<Tipo, { k: 'cls' }>[];
  /** Os argumentos de construtor da mãe que é classe, como escritos. */
  argsDaMae?: Arg[];
  externa?: InfoDeClasse;
  companheiro?: InfoDeClasse;
  aninhadas: Map<string, InfoDeClasse>;
  tipo: DeclDeClasse['tipo'];
  aberta: boolean;
  abstrata: boolean;
  data: boolean;
  props: Map<string, PropInfo>;
  funcs: Map<string, Assinatura[]>;
  construtores: Assinatura[];
  resolvida: boolean;
}

/** Que argumento vai em cada parâmetro de uma chamada. */
export type Entrega =
  | { k: 'arg'; i: number }
  | { k: 'lambda' }
  | { k: 'padrao' }
  | { k: 'vararg'; is: number[]; espalha: boolean[] };

/** `companheiro`: o membro do `companion object` de uma classe do receptor — `MODE_PRIVATE` dentro da atividade. */
export type Via = { k: 'nenhum' } | { k: 'alvo' } | { k: 'implicito'; nivel: number } | { k: 'super' } | { k: 'companheiro'; classe: InfoDeClasse };

export type Resolucao =
  | { k: 'local' }
  | { k: 'prop'; prop: PropInfo; via: Via }
  | { k: 'objeto'; classe: InfoDeClasse }
  | { k: 'enum'; classe: InfoDeClasse; nome: string }
  /** `tipos`: o que cada parâmetro de tipo virou, pelo nome qualificado — `viewModel<T>()` precisa saber que classe criar. */
  | { k: 'funcao'; assin: Assinatura; via: Via; entregas: Entrega[]; tipos?: Record<string, string> }
  | { k: 'funcaoLocal'; assin: Assinatura; entregas: Entrega[] }
  | { k: 'construtor'; classe: InfoDeClasse; assin: Assinatura; entregas: Entrega[] }
  | { k: 'invocar' }
  | { k: 'this'; nivel: number }
  | { k: 'literalLong' }
  /** A função anônima: se ela recebe o receptor (`T.() -> R`) e se tem o `it`. */
  | { k: 'lambda'; comReceptor: boolean; comIt: boolean; suspensa?: boolean }
  | { k: 'refFuncao'; assin: Assinatura };

export interface Analise {
  problemas: Problema[];
  res: Map<object, Resolucao>;
  classes: Map<string, InfoDeClasse>;
  /** As funções de cima, por pacote: o `main` sai daqui. */
  pacotes: Map<string, Pacote>;
  /** As chamadas que podem parar a corrotina no meio: é por elas que o executor sabe onde esperar. */
  suspensoes: Set<object>;
}

interface Pacote {
  classes: Map<string, InfoDeClasse>;
  funcs: Map<string, Assinatura[]>;
  /** Lista por nome: a propriedade de extensão se sobrecarrega pelo receptor (`Int.dp`, `Double.dp`). */
  props: Map<string, PropInfo[]>;
}

interface Variavel { tipo: Tipo; mutavel: boolean; inicializada: boolean; funcao?: Assinatura }

class Escopo {
  vars = new Map<string, Variavel>();
  /** O tipo estreitado por um `if (x != null)` ou `is`: nome → tipo. */
  estreitos = new Map<string, Tipo>();
  constructor(public pai?: Escopo) {}
  achar(nome: string): Variavel | undefined {
    return this.vars.get(nome) ?? this.pai?.achar(nome);
  }
  /* O estreitamento vale até o escopo que declarou o nome: dali para fora é outra variável. */
  estreito(nome: string): Tipo | undefined {
    const t = this.estreitos.get(nome);
    if (t) return t;
    if (this.vars.has(nome)) return undefined;
    return this.pai?.estreito(nome);
  }
}

interface Funcao {
  /** O retorno declarado; `null` quando ele é inferido do corpo (`fun f() = ...`). */
  ret: Tipo | null;
  composable: boolean;
  /** Dentro de função suspensa, ou de função anônima `suspend`: aqui se pode chamar `delay`. */
  suspensa?: boolean;
  /** Função anônima colada no lugar (`forEach`, `let`): o simulador não para no meio dela. */
  emLinha?: boolean;
  /** Os retornos vistos numa função anônima, para inferir o tipo dela. */
  lambda?: boolean;
}

interface Contexto {
  arquivo: ArquivoKotlin;
  escopo: Escopo;
  /** Os receptores implícitos, do mais de fora para o mais de dentro. */
  receptores: Tipo[];
  funcao: Funcao;
  classe?: InfoDeClasse;
  tiposParams: Set<string>;
}

type Narrowing = Map<string, Tipo>;

const ID_NATIVO = 'N';

/**
 * As funções de ordem superior da biblioteca padrão são `inline` no Kotlin:
 * o corpo da função anônima é colado no lugar da chamada, e por isso ela herda
 * o contexto `@Composable` de quem chama — `foto?.let { Image(...) }` e
 * `nomes.forEach { Text(it) }` compilam. O `lazy` é a exceção: ele guarda a
 * função para depois, e chamar um `@Composable` ali não compila.
 */
function emLinha(a: Assinatura): boolean {
  return !!a.nativo && a.nativo !== 'kt.lazy' && /^kotlin(\.|$)/.test(a.pacote ?? '');
}

export function analisarKotlin(arquivos: ArquivoKotlin[], bibliotecas: ArquivoKotlin[]): Analise {
  const a = new Analisador(arquivos, bibliotecas);
  a.rodar();
  return { problemas: a.problemas, res: a.res, classes: a.classes, pacotes: a.pacotes, suspensoes: a.suspensoes };
}

/**
 * Os problemas da própria biblioteca, que a análise normal cala. Existe para
 * a trava que confere que ela não tem nenhum: um erro ali seria da
 * plataforma, e apareceria para quem estuda como um nome que não existe.
 */
export function problemasDaBiblioteca(bibliotecas: ArquivoKotlin[]): Problema[] {
  const a = new Analisador([], bibliotecas);
  a.rodar();
  return a.problemasDaBiblioteca;
}

class Analisador implements Hierarquia {
  problemas: Problema[] = [];
  problemasDaBiblioteca: Problema[] = [];
  res = new Map<object, Resolucao>();
  classes = new Map<string, InfoDeClasse>();
  pacotes = new Map<string, Pacote>();
  suspensoes = new Set<object>();
  /** Enquanto se prova uma sobrecarga, os erros vão para cá, e não para a pessoa. */
  private silencio: Problema[][] = [];
  private arquivoAtual!: ArquivoKotlin;

  constructor(private arquivos: ArquivoKotlin[], private bibliotecas: ArquivoKotlin[]) {}

  /* ── Hierarquia ────────────────────────────────────────────────────── */

  maes(t: Extract<Tipo, { k: 'cls' }>): Extract<Tipo, { k: 'cls' }>[] {
    const c = this.classes.get(t.nome);
    if (!c) return t.nome === 'kotlin.Any' ? [] : [ANY as Extract<Tipo, { k: 'cls' }>];
    this.resolverClasse(c);
    const s = new Map<string, Tipo>();
    c.tipoParams.forEach((p, i) => s.set(p, t.args[i] ?? DYN));
    const r = c.maes.map(m => substituir(m, s) as Extract<Tipo, { k: 'cls' }>);
    if (!r.length && t.nome !== 'kotlin.Any') r.push(ANY as Extract<Tipo, { k: 'cls' }>);
    return r;
  }

  covariante(classe: string, i: number): boolean {
    return this.classes.get(classe)?.covariantes[i] ?? false;
  }

  private cabe(a: Tipo, b: Tipo): boolean { return cabe(a, b, this); }

  /* ── Problemas ─────────────────────────────────────────────────────── */

  private erro(ini: number, fim: number, mensagem: string) {
    const p = { arquivo: this.arquivoAtual.arquivo, ini, fim, mensagem };
    if (this.silencio.length) this.silencio[this.silencio.length - 1].push(p);
    else if (!this.problemas.some(x => x.arquivo === p.arquivo && x.ini === ini && x.mensagem === mensagem)) this.problemas.push(p);
  }

  private emSilencio<T>(f: () => T): { r: T; erros: Problema[] } {
    this.silencio.push([]);
    try {
      const r = f();
      return { r, erros: this.silencio[this.silencio.length - 1] };
    } finally {
      this.silencio.pop();
    }
  }

  /* ── Registro ──────────────────────────────────────────────────────── */

  rodar() {
    for (const arq of this.bibliotecas) this.registrarArquivo(arq, true);
    for (const arq of this.arquivos) this.registrarArquivo(arq, false);
    for (const arq of [...this.bibliotecas, ...this.arquivos]) {
      this.arquivoAtual = arq;
      for (const c of arq.classes) this.resolverClasse(this.classes.get(this.qualificar(arq.pacote, c.nome))!);
    }
    for (const arq of [...this.bibliotecas, ...this.arquivos]) this.assinarTopo(arq);
    /* A biblioteca passa pela análise em silêncio: o que ela tem de expressão — um
       valor padrão `modifier: Modifier = Modifier`, um `const val` — precisa da
       resolução para rodar, e erro ali seria da plataforma, não de quem estuda. */
    for (const arq of this.bibliotecas) {
      this.arquivoAtual = arq;
      const { erros } = this.emSilencio(() => {
        for (const c of arq.classes) this.analisarClasse(this.classes.get(this.qualificar(arq.pacote, c.nome))!);
        for (const f of arq.funcoes) this.analisarFuncao(f, this.contextoDeTopo(arq), undefined);
        for (const p of arq.propriedades) this.analisarPropriedadeDeTopo(p, arq);
      });
      this.problemasDaBiblioteca.push(...erros);
    }
    for (const arq of this.arquivos) {
      this.arquivoAtual = arq;
      this.conferirImportacoes(arq);
      for (const c of arq.classes) this.analisarClasse(this.classes.get(this.qualificar(arq.pacote, c.nome))!);
      for (const f of arq.funcoes) this.analisarFuncao(f, this.contextoDeTopo(arq), undefined);
      for (const p of arq.propriedades) this.analisarPropriedadeDeTopo(p, arq);
    }
  }

  private qualificar(pacote: string | undefined, nome: string) { return pacote ? `${pacote}.${nome}` : nome; }

  private pacote(nome: string): Pacote {
    let p = this.pacotes.get(nome);
    if (!p) { p = { classes: new Map(), funcs: new Map(), props: new Map() }; this.pacotes.set(nome, p); }
    return p;
  }

  private registrarArquivo(arq: ArquivoKotlin, biblioteca: boolean) {
    const pac = this.pacote(arq.pacote ?? '');
    for (const d of arq.classes) {
      const c = this.registrarClasse(d, arq, biblioteca, this.qualificar(arq.pacote, d.nome), arq.pacote ?? '');
      pac.classes.set(d.nome, c);
    }
  }

  private registrarClasse(d: DeclDeClasse, arq: ArquivoKotlin, biblioteca: boolean, qualificado: string, pacote: string, externa?: InfoDeClasse): InfoDeClasse {
    const c: InfoDeClasse = {
      qualificado, pacote, decl: d, arquivo: arq, biblioteca, tipoParams: d.tipoParams, covariantes: d.covariantes,
      maes: [], externa, aninhadas: new Map(), tipo: d.tipo,
      aberta: d.tipo === 'interface' || d.modificadores.includes('open') || d.modificadores.includes('abstract'),
      abstrata: d.tipo === 'interface' || d.modificadores.includes('abstract'),
      data: d.modificadores.includes('data'),
      props: new Map(), funcs: new Map(), construtores: [], resolvida: false,
    };
    this.classes.set(qualificado, c);
    for (const n of d.aninhadas) c.aninhadas.set(n.nome, this.registrarClasse(n, arq, biblioteca, `${qualificado}.${n.nome}`, pacote, c));
    if (d.companheiro) {
      c.companheiro = this.registrarClasse(d.companheiro, arq, biblioteca, `${qualificado}.${d.companheiro.nome}`, pacote, c);
      c.aninhadas.set(d.companheiro.nome, c.companheiro);
    }
    return c;
  }

  private contextoDeClasse(c: InfoDeClasse): Contexto {
    const tiposParams = new Set<string>();
    for (let x: InfoDeClasse | undefined = c; x; x = x.externa) x.tipoParams.forEach(p => tiposParams.add(p));
    return {
      arquivo: c.arquivo, escopo: new Escopo(), receptores: [], funcao: { ret: null, composable: false }, classe: c, tiposParams,
    };
  }

  private contextoDeTopo(arq: ArquivoKotlin): Contexto {
    return { arquivo: arq, escopo: new Escopo(), receptores: [], funcao: { ret: null, composable: false }, tiposParams: new Set() };
  }

  private nativo(anot: { nome: string; args: Arg[] }[]): string | undefined {
    const n = anot.find(a => a.nome === ID_NATIVO);
    const e = n?.args[0]?.e;
    return e && e.k === 'texto' && typeof e.partes[0] === 'string' ? e.partes[0] : undefined;
  }

  private resolverClasse(c: InfoDeClasse) {
    if (c.resolvida) return;
    c.resolvida = true;
    const anterior = this.arquivoAtual;
    this.arquivoAtual = c.arquivo;
    const ctx = this.contextoDeClasse(c);
    const d = c.decl;
    for (const s of d.supertipos) {
      const t = this.tipo(s.tipo, ctx);
      if (t.k === 'cls') {
        c.maes.push(t);
        if (s.args) c.argsDaMae = s.args;
      }
    }
    if (c.tipo === 'enum') c.maes.push(cls('kotlin.Enum', [cls(c.qualificado)]) as Extract<Tipo, { k: 'cls' }>);
    const privadaDe = (mods: string[]) => mods.includes('private');
    /* O construtor primário e as propriedades que ele declara. */
    if (c.tipo !== 'interface' && c.tipo !== 'object' && c.tipo !== 'companion') {
      const params: ParamInfo[] = (d.primario ?? []).map(p => ({ nome: p.nome, tipo: this.tipo(p.tipo, ctx), temPadrao: !!p.padrao, vararg: p.vararg, decl: p }));
      c.construtores.push({
        nome: nomeCurto(c.qualificado), tipoParams: c.tipoParams, limites: [], params, ret: this.tipoDaClasse(c), construtorDe: c,
        composable: false, privada: false, abstrata: false, infix: false,
      });
      (d.primario ?? []).forEach((p, i) => {
        if (!p.prop) return;
        c.props.set(p.nome, {
          nome: p.nome, tipo: params[i].tipo, mutavel: p.prop === 'var', classe: c, param: p, tipoParams: [],
          privada: privadaDe(p.modificadores), setterPrivado: false, abstrata: false,
        });
      });
      d.secundarios.forEach((s, i) => {
        c.construtores.push({
          nome: nomeCurto(c.qualificado), tipoParams: c.tipoParams, limites: [], secundario: i,
          params: s.params.map(p => ({ nome: p.nome, tipo: this.tipo(p.tipo, ctx), temPadrao: !!p.padrao, vararg: p.vararg, decl: p })),
          ret: this.tipoDaClasse(c), construtorDe: c, composable: false, privada: false, abstrata: false, infix: false,
        });
      });
    }
    for (const p of d.propriedades) {
      const pctx = { ...ctx, tiposParams: new Set([...ctx.tiposParams, ...p.tipoParams]) };
      const tipo = p.tipo ? this.tipo(p.tipo, pctx) : p.init ? this.tipoDeInicializador(p.init, ctx) : DYN;
      c.props.set(p.nome, {
        nome: p.nome, tipo, mutavel: p.mod === 'var', classe: c, decl: p, nativo: this.nativo(p.anotacoes), tipoParams: p.tipoParams,
        receptor: p.receptor ? this.tipo(p.receptor, pctx) : undefined,
        privada: privadaDe(p.modificadores), setterPrivado: !!p.setterPrivado,
        abstrata: p.modificadores.includes('abstract') || (c.tipo === 'interface' && !p.init && !p.getter && !p.modificadores.includes('external')),
      });
    }
    for (const f of d.funcoes) {
      const a = this.assinar(f, ctx);
      a.classe = c;
      if (c.tipo === 'interface' && !f.corpo && !f.modificadores.includes('external')) a.abstrata = true;
      const l = c.funcs.get(f.nome) ?? [];
      l.push(a);
      c.funcs.set(f.nome, l);
    }
    /* `data class`: o `copy` e os `componentN` que o compilador escreve sozinho. */
    if (c.data && d.primario) {
      const props = d.primario.filter(p => p.prop);
      props.forEach((p, i) => {
        const tipo = c.props.get(p.nome)!.tipo;
        c.funcs.set(`component${i + 1}`, [{
          nome: `component${i + 1}`, tipoParams: [], limites: [], params: [], ret: tipo, classe: c, nativo: `data.componente${i + 1}`,
          composable: false, privada: false, abstrata: false, infix: false,
        }]);
      });
      c.funcs.set('copy', [{
        nome: 'copy', tipoParams: [], limites: [], classe: c, nativo: 'data.copy',
        params: props.map(p => ({ nome: p.nome, tipo: c.props.get(p.nome)!.tipo, temPadrao: true, vararg: false })),
        ret: this.tipoDaClasse(c), composable: false, privada: false, abstrata: false, infix: false,
      }]);
    }
    this.arquivoAtual = anterior;
  }

  private tipoDaClasse(c: InfoDeClasse): Tipo {
    return cls(c.qualificado, c.tipoParams.map(p => ({ k: 'var', nome: p, anulavel: false }) as Tipo));
  }

  /* O tipo de uma propriedade sem tipo escrito, olhado só pela forma do valor. */
  private tipoDeInicializador(e: Expr, ctx: Contexto): Tipo {
    const salvo = this.res;
    this.res = new Map();
    try {
      return this.emSilencio(() => this.expr(e, { ...ctx, escopo: new Escopo() })).r;
    } finally {
      this.res = salvo;
    }
  }

  private assinar(f: DeclDeFuncao, ctxDeFora: Contexto): Assinatura {
    const ctx: Contexto = { ...ctxDeFora, tiposParams: new Set([...ctxDeFora.tiposParams, ...f.tipoParams]) };
    const params = f.params.map(p => ({ nome: p.nome, tipo: this.tipo(p.tipo, ctx), temPadrao: !!p.padrao, vararg: p.vararg, decl: p }));
    let ret: Tipo;
    if (f.retorno) ret = this.tipo(f.retorno, ctx);
    else if (f.corpo?.k === 'expr') ret = DYN; /* inferido ao analisar o corpo */
    else ret = UNIT;
    return {
      nome: f.nome, tipoParams: f.tipoParams, limites: f.limites.map(l => l ? this.tipo(l, ctx) : undefined), params, ret,
      receptor: f.receptor ? this.tipo(f.receptor, ctx) : undefined, decl: f, nativo: this.nativo(f.anotacoes),
      composable: f.anotacoes.some(a => a.nome === 'Composable'), suspensa: f.modificadores.includes('suspend'), privada: f.modificadores.includes('private'),
      abstrata: f.modificadores.includes('abstract'), infix: f.modificadores.includes('infix'),
    };
  }

  private assinarTopo(arq: ArquivoKotlin) {
    this.arquivoAtual = arq;
    const pac = this.pacote(arq.pacote ?? '');
    const ctx = this.contextoDeTopo(arq);
    for (const f of arq.funcoes) {
      const a = this.assinar(f, ctx);
      a.pacote = arq.pacote ?? '';
      a.arquivo = arq.arquivo;
      if (!f.retorno && f.corpo?.k === 'expr') a.ret = this.retornoInferido(f, a, ctx);
      const l = pac.funcs.get(f.nome) ?? [];
      l.push(a);
      pac.funcs.set(f.nome, l);
    }
    for (const p of arq.propriedades) {
      const pctx = { ...ctx, tiposParams: new Set(p.tipoParams) };
      const info: PropInfo = {
        nome: p.nome, tipo: p.tipo ? this.tipo(p.tipo, pctx) : p.init ? this.tipoDeInicializador(p.init, ctx) : DYN,
        mutavel: p.mod === 'var', decl: p, nativo: this.nativo(p.anotacoes), receptor: p.receptor ? this.tipo(p.receptor, pctx) : undefined,
        tipoParams: p.tipoParams, privada: p.modificadores.includes('private'), setterPrivado: false, abstrata: false,
        pacote: arq.pacote ?? '', arquivo: arq.arquivo,
      };
      pac.props.set(p.nome, [...(pac.props.get(p.nome) ?? []), info]);
    }
  }

  /* `fun dobro(x: Int) = x * 2`: o retorno é o tipo da expressão. */
  private retornoInferido(f: DeclDeFuncao, a: Assinatura, ctx: Contexto): Tipo {
    if (f.corpo?.k !== 'expr') return UNIT;
    const c = this.contextoDeFuncao(f, a, ctx);
    const salvo = this.res;
    this.res = new Map();
    try {
      return this.emSilencio(() => this.expr((f.corpo as { e: Expr }).e, c)).r;
    } finally {
      this.res = salvo;
    }
  }

  /* ── Tipos escritos ────────────────────────────────────────────────── */

  tipo(t: TipoEscrito, ctx: Contexto): Tipo {
    if (t.funcao) {
      return {
        k: 'fun', params: t.funcao.params.map(p => this.tipo(p, ctx)), ret: this.tipo(t.funcao.retorno, ctx), anulavel: t.anulavel,
        receptor: t.funcao.receptor ? this.tipo(t.funcao.receptor, ctx) : undefined, composable: t.funcao.composable, suspensa: t.funcao.suspensa,
      };
    }
    if (t.nome === '*') return ANY_N;
    if (ctx.tiposParams.has(t.nome)) return { k: 'var', nome: t.nome, anulavel: t.anulavel };
    const c = this.acharClasse(t.nome, ctx);
    if (!c) {
      this.erro(t.ini, t.ini + t.nome.length, `unresolved reference '${t.nome.split('.').pop()}'.`);
      return DYN;
    }
    return cls(c.qualificado, t.args.map(a => this.tipo(a, ctx)), t.anulavel);
  }

  /** A classe por um nome escrito, simples ou com ponto (`Map.Entry`). */
  acharClasse(nome: string, ctx: Pick<Contexto, 'arquivo' | 'classe'>): InfoDeClasse | undefined {
    const partes = nome.split('.');
    let c = this.acharClasseSimples(partes[0], ctx);
    if (!c && partes.length > 1) {
      /* `android.Manifest.permission`: o nome escrito com o pacote inteiro. */
      for (let i = partes.length - 1; i > 0; i--) {
        const q = this.classes.get(partes.slice(0, i + 1).join('.'));
        if (q) { c = q; partes.splice(0, i + 1, q.qualificado); break; }
      }
      if (c) return partes.length === 1 ? c : this.aninhada(c, partes.slice(1));
    }
    if (!c) return undefined;
    return this.aninhada(c, partes.slice(1));
  }

  private aninhada(c: InfoDeClasse, resto: string[]): InfoDeClasse | undefined {
    let x: InfoDeClasse | undefined = c;
    for (const p of resto) {
      x = x.aninhadas.get(p) ?? this.aninhadaHerdada(x, p);
      if (!x) return undefined;
    }
    return x;
  }

  private aninhadaHerdada(c: InfoDeClasse, nome: string): InfoDeClasse | undefined {
    this.resolverClasse(c);
    for (const m of c.maes) {
      const mc = this.classes.get(m.nome);
      const r = mc && (mc.aninhadas.get(nome) ?? this.aninhadaHerdada(mc, nome));
      if (r) return r;
    }
    return undefined;
  }

  private acharClasseSimples(nome: string, ctx: Pick<Contexto, 'arquivo' | 'classe'>): InfoDeClasse | undefined {
    for (let x = ctx.classe; x; x = x.externa) {
      if (nomeCurto(x.qualificado).split('.').pop() === nome) return x;
      const n = x.aninhadas.get(nome) ?? this.aninhadaHerdada(x, nome);
      if (n) return n;
    }
    const arq = ctx.arquivo;
    const pr = this.pacotes.get(arq.pacote ?? '')?.classes.get(nome);
    if (pr) return pr;
    for (const imp of arq.importacoes) {
      if (imp.tudo) continue;
      const ultimo = imp.apelido ?? imp.caminho.split('.').pop();
      if (ultimo === nome) {
        const c = this.classes.get(imp.caminho);
        if (c) return c;
      }
    }
    for (const imp of arq.importacoes) {
      if (!imp.tudo) continue;
      const c = this.pacotes.get(imp.caminho)?.classes.get(nome) ?? this.classes.get(imp.caminho)?.aninhadas.get(nome);
      if (c) return c;
    }
    for (const p of PACOTES_IMPLICITOS) {
      const c = this.pacotes.get(p)?.classes.get(nome);
      if (c) return c;
    }
    if (this.bibliotecas.includes(arq)) {
      for (const p of this.pacotes.values()) {
        const c = p.classes.get(nome);
        if (c?.biblioteca) return c;
      }
    }
    return undefined;
  }

  /** Os pacotes cujas declarações de cima um arquivo enxerga sem qualificar. */
  private pacotesVisiveis(arq: ArquivoKotlin): string[] {
    /* O arquivo da biblioteca não escreve `import`: ele enxerga a biblioteca inteira. */
    if (this.bibliotecas.includes(arq)) return [arq.pacote ?? '', ...this.pacotes.keys()];
    return [arq.pacote ?? '', ...arq.importacoes.filter(i => i.tudo).map(i => i.caminho), ...PACOTES_IMPLICITOS, ...PACOTES_DE_ESCOPO];
  }

  private conferirImportacoes(arq: ArquivoKotlin) {
    for (const imp of arq.importacoes) {
      if (imp.tudo) {
        if (!this.pacotes.has(imp.caminho) && !this.classes.has(imp.caminho)) {
          this.erro(imp.ini + 7, imp.fim, `unresolved reference '${imp.caminho.split('.').pop()}'.`);
        }
        continue;
      }
      const partes = imp.caminho.split('.');
      const nome = partes.pop()!;
      const dono = partes.join('.');
      const ok = this.classes.has(imp.caminho)
        || this.pacotes.get(dono)?.funcs.has(nome) || this.pacotes.get(dono)?.props.has(nome)
        || !!this.classes.get(dono);
      if (!ok) {
        const pos = imp.ini + 7 + imp.caminho.lastIndexOf('.') + 1;
        this.erro(pos, pos + nome.length, `unresolved reference '${nome}'.`);
      }
    }
  }

  /** As funções de cima com este nome que o arquivo enxerga: do pacote, importadas, implícitas. */
  private funcoesDeTopo(nome: string, arq: ArquivoKotlin): Assinatura[] {
    const r: Assinatura[] = [];
    for (const imp of arq.importacoes) {
      if (imp.tudo) continue;
      const ultimo = imp.apelido ?? imp.caminho.split('.').pop();
      if (ultimo !== nome) continue;
      const partes = imp.caminho.split('.');
      const real = partes.pop()!;
      r.push(...(this.pacotes.get(partes.join('.'))?.funcs.get(real) ?? []));
    }
    for (const p of this.pacotesVisiveis(arq)) r.push(...(this.pacotes.get(p)?.funcs.get(nome) ?? []));
    return [...new Set(r)];
  }

  private propriedadesDeTopo(nome: string, arq: ArquivoKotlin): PropInfo[] {
    const r: PropInfo[] = [];
    for (const imp of arq.importacoes) {
      if (imp.tudo) continue;
      const ultimo = imp.apelido ?? imp.caminho.split('.').pop();
      if (ultimo !== nome) continue;
      const partes = imp.caminho.split('.');
      const real = partes.pop()!;
      r.push(...(this.pacotes.get(partes.join('.'))?.props.get(real) ?? []));
    }
    for (const p of this.pacotesVisiveis(arq)) {
      r.push(...(this.pacotes.get(p)?.props.get(nome) ?? []));
    }
    return r;
  }

  /* ── Membros ───────────────────────────────────────────────────────── */

  /** A propriedade `nome` de um tipo, procurando nas mães, com os argumentos de tipo trocados. */
  private propDe(t: Tipo, nome: string): { prop: PropInfo; tipo: Tipo } | undefined {
    if (t.k !== 'cls') return undefined;
    const vistos = new Set<string>();
    const fila: Extract<Tipo, { k: 'cls' }>[] = [{ ...t, anulavel: false }];
    while (fila.length) {
      const x = fila.shift()!;
      if (vistos.has(x.nome)) continue;
      vistos.add(x.nome);
      const c = this.classes.get(x.nome);
      if (c) {
        this.resolverClasse(c);
        const p = c.props.get(nome);
        if (p && !p.receptor) {
          const s = new Map<string, Tipo>();
          c.tipoParams.forEach((tp, i) => s.set(tp, x.args[i] ?? DYN));
          return { prop: p, tipo: semVariaveis(substituir(p.tipo, s)) };
        }
      }
      fila.push(...this.maes(x));
    }
    return undefined;
  }

  /** As funções-membro `nome` de um tipo, com a classe onde cada uma mora e a substituição dela. */
  private funcsDe(t: Tipo, nome: string): { a: Assinatura; s: Map<string, Tipo> }[] {
    if (t.k === 'fun' && nome === 'invoke') {
      return [{
        a: {
          nome: 'invoke', tipoParams: [], limites: [], params: t.params.map((p, i) => ({ nome: `p${i + 1}`, tipo: p, temPadrao: false, vararg: false })),
          ret: t.ret, composable: !!t.composable, privada: false, abstrata: false, infix: false, nativo: 'fun.invoke',
        }, s: new Map(),
      }];
    }
    if (t.k !== 'cls') return [];
    const r: { a: Assinatura; s: Map<string, Tipo> }[] = [];
    const vistos = new Set<string>();
    const fila: Extract<Tipo, { k: 'cls' }>[] = [{ ...t, anulavel: false }];
    const assinaturasVistas = new Set<string>();
    while (fila.length) {
      const x = fila.shift()!;
      if (vistos.has(x.nome)) continue;
      vistos.add(x.nome);
      const c = this.classes.get(x.nome);
      if (c) {
        this.resolverClasse(c);
        for (const a of c.funcs.get(nome) ?? []) {
          if (a.receptor) continue;
          /* A sobrescrita esconde a da mãe: a mesma lista de parâmetros só conta uma vez. */
          const chave = a.params.map(p => p.nome).join(',');
          if (assinaturasVistas.has(chave)) continue;
          assinaturasVistas.add(chave);
          const s = new Map<string, Tipo>();
          c.tipoParams.forEach((tp, i) => s.set(tp, x.args[i] ?? DYN));
          r.push({ a, s });
        }
      }
      fila.push(...this.maes(x));
    }
    return r;
  }

  /** As extensões `nome` visíveis cujo receptor aceita `t`. */
  private extensoes(t: Tipo, nome: string, arq: ArquivoKotlin, propriedade: boolean): (Assinatura | PropInfo)[] {
    const todas: (Assinatura | PropInfo)[] = propriedade ? this.propriedadesDeTopo(nome, arq) : this.funcoesDeTopo(nome, arq);
    return todas.filter(a => {
      if (!a.receptor) return false;
      const s = new Map<string, Tipo>();
      const rec = a.receptor;
      this.unificar(rec, t, s);
      const esperado = substituir(rec, s);
      return this.cabe(t, contemVar(esperado) ? semVariaveis(esperado) : esperado);
    });
  }

  /* ── Inferência ────────────────────────────────────────────────────── */

  /** Liga os `T` de `p` ao que `a` mostra. */
  private unificar(p: Tipo, a: Tipo, s: Map<string, Tipo>) {
    if (a.k === 'dyn') return;
    if (p.k === 'var') {
      const sem = p.anulavel ? anulavel(a, false) : a;
      if (sem.k === 'cls' && sem.nome === 'kotlin.Nothing') { if (!s.has(p.nome)) return; }
      const antes = s.get(p.nome);
      s.set(p.nome, antes ? comum(antes, sem, this) : sem);
      return;
    }
    if (p.k === 'fun' && a.k === 'fun') {
      p.params.forEach((x, i) => a.params[i] && this.unificar(x, a.params[i], s));
      if (p.receptor && a.receptor) this.unificar(p.receptor, a.receptor, s);
      this.unificar(p.ret, a.ret, s);
      return;
    }
    if (p.k === 'cls' && a.k === 'cls' && p.args.length) {
      const visto = this.comoMae(a, p.nome);
      if (visto) p.args.forEach((x, i) => visto.args[i] && this.unificar(x, visto.args[i], s));
    }
  }

  /** `a` visto como a mãe chamada `nome`: `MutableList<Int>` como `Iterable` é `Iterable<Int>`. */
  private comoMae(a: Extract<Tipo, { k: 'cls' }>, nome: string): Extract<Tipo, { k: 'cls' }> | undefined {
    const vistos = new Set<string>();
    const fila = [a];
    while (fila.length) {
      const x = fila.shift()!;
      if (x.nome === nome) return x;
      if (vistos.has(x.nome)) continue;
      vistos.add(x.nome);
      fila.push(...this.maes(x));
    }
    return undefined;
  }

  /** O tipo dos elementos de um `for`: `List<Int>` dá `Int`, `String` dá `Char`. */
  private elementoDe(t: Tipo): Tipo {
    if (t.k !== 'cls') return DYN;
    if (t.nome === 'kotlin.String' || this.comoMae(t, 'kotlin.CharSequence')) return CHAR;
    const it = this.comoMae(t, 'kotlin.collections.Iterable');
    if (it) return it.args[0] ?? DYN;
    if (t.nome === 'kotlin.Array') return t.args[0] ?? DYN;
    const m = this.comoMae(t, 'kotlin.collections.Map');
    if (m) return cls('kotlin.collections.Map.Entry', [m.args[0] ?? DYN, m.args[1] ?? DYN]);
    if (t.nome === 'kotlin.ranges.CharRange') return CHAR;
    return DYN;
  }

  /* ── Chamadas ──────────────────────────────────────────────────────── */

  /**
   * Prova uma assinatura contra os argumentos escritos: distribui cada um
   * no parâmetro dele, infere os `T` e confere os tipos. Devolve o retorno,
   * com os `T` trocados, e onde cada argumento foi parar.
   */
  private aplicar(
    a: Assinatura, sDaClasse: Map<string, Tipo>, args: Arg[], lambda: Expr | undefined, ctx: Contexto,
    receptor: Tipo | undefined, esperado: Tipo | undefined, posAbre: number, fimDaChamada: number, nomeNaTela: string,
  ): { ret: Tipo; entregas: Entrega[]; tipos: Record<string, string> } {
    const s = new Map(sDaClasse);
    if (receptor && a.receptor) this.unificar(a.receptor, receptor, s);
    const entregas: Entrega[] = a.params.map(() => ({ k: 'padrao' }));
    const preenchidos = new Set<number>();
    const pendentes: { i: number; p: number }[] = [];
    let posicional = 0;
    let nomeado = false;
    args.forEach((arg, i) => {
      if (arg.nome) {
        nomeado = true;
        const p = a.params.findIndex(x => x.nome === arg.nome);
        if (p < 0) {
          this.erro(arg.ini, arg.ini + arg.nome.length, `no parameter with name '${arg.nome}' found.`);
          return;
        }
        preenchidos.add(p);
        if (a.params[p].vararg) entregas[p] = { k: 'vararg', is: [i], espalha: [!!arg.espalha] };
        else entregas[p] = { k: 'arg', i };
        pendentes.push({ i, p });
        return;
      }
      if (nomeado) { this.erro(arg.ini, arg.fim, 'mixing named and positioned arguments is not allowed.'); return; }
      while (posicional < a.params.length && preenchidos.has(posicional) && !a.params[posicional].vararg) posicional++;
      /* A função escrita depois dos parênteses fica com o último parâmetro. */
      const limite = lambda ? a.params.length - 1 : a.params.length;
      if (posicional >= limite) {
        this.erro(arg.ini, arg.fim, `too many arguments for '${this.assinaturaNaTela(a)}'.`);
        return;
      }
      const p = a.params[posicional];
      if (p.vararg) {
        const e = entregas[posicional];
        if (e.k === 'vararg') { e.is.push(i); e.espalha.push(!!arg.espalha); } else entregas[posicional] = { k: 'vararg', is: [i], espalha: [!!arg.espalha] };
        preenchidos.add(posicional);
        pendentes.push({ i, p: posicional });
        return;
      }
      preenchidos.add(posicional);
      entregas[posicional] = { k: 'arg', i };
      pendentes.push({ i, p: posicional });
      posicional++;
    });
    if (lambda) {
      const p = a.params.length - 1;
      if (p < 0 || preenchidos.has(p)) {
        this.erro(lambda.ini, lambda.fim, `too many arguments for '${this.assinaturaNaTela(a)}'.`);
      } else {
        entregas[p] = { k: 'lambda' };
        preenchidos.add(p);
      }
    }
    a.params.forEach((p, i) => {
      if (!preenchidos.has(i) && !p.temPadrao && !p.vararg) {
        this.erro(posAbre, fimDaChamada, `no value passed for parameter '${p.nome}'.`);
      }
      if (!preenchidos.has(i) && p.vararg) entregas[i] = { k: 'vararg', is: [], espalha: [] };
    });
    /* Primeiro os argumentos que não são funções anônimas: são eles que dizem o que é `T`. */
    const ehLambda = (e: Expr) => e.k === 'lambda';
    const tipoDoParam = (p: number, espalha: boolean): Tipo => {
      const x = a.params[p];
      if (x.vararg && espalha) return cls('kotlin.Array', [x.tipo]);
      return x.tipo;
    };
    for (const { i, p } of pendentes) {
      const arg = args[i];
      if (ehLambda(arg.e)) continue;
      const pt = substituir(tipoDoParam(p, !!arg.espalha), s);
      const t = this.expr(arg.e, ctx, contemVar(pt) ? undefined : pt);
      this.unificar(tipoDoParam(p, !!arg.espalha), t, s);
    }
    if (esperado && contemVar(a.ret)) {
      const s2 = new Map<string, Tipo>();
      this.unificar(a.ret, esperado, s2);
      for (const [k, v] of s2) if (!s.has(k)) s.set(k, v);
    }
    const lambdas = pendentes.filter(x => ehLambda(args[x.i].e)).map(x => ({ e: args[x.i].e, p: x.p }));
    if (lambda && a.params.length) lambdas.push({ e: lambda, p: a.params.length - 1 });
    for (const { e, p } of lambdas) {
      const pt = substituir(a.params[p].tipo, s);
      const t = this.funcaoAnonima(e as Extract<Expr, { k: 'lambda' }>, ctx, pt.k === 'fun' ? pt : undefined, emLinha(a));
      this.unificar(a.params[p].tipo, t, s);
    }
    /* Agora, com os `T` resolvidos, a conferência. */
    for (const { i, p } of pendentes) {
      const arg = args[i];
      const pt = semVariaveis(substituir(tipoDoParam(p, !!arg.espalha), s));
      const t = this.tipoVisto.get(arg.e) ?? DYN;
      if (!this.cabe(t, pt)) {
        if (arg.e.k === 'null') this.erro(arg.e.ini, arg.e.fim, `null cannot be a value of a non-null type '${descrever(pt)}'.`);
        else this.erro(arg.e.ini, arg.e.fim, `argument type mismatch: actual type is '${descrever(t)}', but '${descrever(pt)}' was expected.`);
      }
    }
    for (let k = 0; k < a.limites.length; k++) {
      const lim = a.limites[k];
      const v = s.get(a.tipoParams[k]);
      if (lim && v && !this.cabe(v, semVariaveis(substituir(lim, s)))) {
        this.erro(posAbre, fimDaChamada, `type argument is not within its bounds: should be subtype of '${descrever(semVariaveis(substituir(lim, s)))}'.`);
      }
    }
    void nomeNaTela;
    const tipos: Record<string, string> = {};
    for (const tp of a.tipoParams) { const v = s.get(tp); if (v && v.k === 'cls') tipos[tp] = v.nome; }
    return { ret: semVariaveis(substituir(a.ret, s)), entregas, tipos };
  }

  private assinaturaNaTela(a: Assinatura): string {
    /* Na assinatura o `kotlinc` escreve o nome curto: `fun dobro(x: Int): Int`. */
    const params = a.params.map(p => `${p.vararg ? 'vararg ' : ''}${p.nome}: ${curto(p.tipo)}${p.temPadrao ? ' = ...' : ''}`).join(', ');
    if (a.construtorDe) return `constructor(${params}): ${curto(this.tipoDaClasse(a.construtorDe))}`;
    return `fun ${a.receptor ? curto(a.receptor) + '.' : ''}${a.nome}(${params}): ${curto(a.ret)}`;
  }

  /**
   * Escolhe a sobrecarga: a primeira que aceita os argumentos sem erro. Com
   * uma só, os erros dela são os da pessoa; com várias e nenhuma servindo, os
   * da primeira — o `kotlinc` lista todas, o que numa vereda de iniciante
   * esconde o erro no meio de cinco assinaturas que ela não escreveu.
   */
  private escolher(
    cands: { a: Assinatura; s: Map<string, Tipo> }[], args: Arg[], lambda: Expr | undefined, ctx: Contexto,
    receptor: Tipo | undefined, esperado: Tipo | undefined, posAbre: number, fim: number, nome: string,
  ): { a: Assinatura; ret: Tipo; entregas: Entrega[]; tipos: Record<string, string> } | undefined {
    if (!cands.length) return undefined;
    let escolhida = cands[0];
    if (cands.length > 1) {
      const boas = cands.filter(c => {
        const { erros } = this.emSilencio(() => this.aplicar(c.a, c.s, args, lambda, ctx, receptor, esperado, posAbre, fim, nome));
        return !erros.some(e => /mismatch|no value passed|too many arguments|no parameter with name|null cannot be|not within its bounds/.test(e.mensagem));
      });
      if (boas.length) escolhida = boas.find(b => !b.a.params.some(p => p.temPadrao) || boas.length === 1) ?? boas[0];
    }
    const r = this.aplicar(escolhida.a, escolhida.s, args, lambda, ctx, receptor, esperado, posAbre, fim, nome);
    return { a: escolhida.a, ...r };
  }

  /* ── Classes e funções ─────────────────────────────────────────────── */

  private analisarClasse(c: InfoDeClasse) {
    this.resolverClasse(c);
    const d = c.decl;
    const ctx = this.contextoDeClasse(c);
    const tipoDoThis = this.tipoDaClasse(c);
    ctx.receptores = [tipoDoThis];
    /* A mãe que é classe recebe os argumentos do construtor; a interface, não. */
    const escopoDoPrimario = new Escopo();
    for (const p of d.primario ?? []) {
      escopoDoPrimario.vars.set(p.nome, { tipo: this.tipo(p.tipo, ctx), mutavel: false, inicializada: true });
    }
    const ctxDoPrimario: Contexto = { ...ctx, escopo: escopoDoPrimario };
    for (const p of d.primario ?? []) if (p.padrao) this.conferirAtribuicao(p.padrao, this.tipo(p.tipo, ctx), ctxDoPrimario, 'init');
    for (const s of d.supertipos) {
      const mae = this.classes.get(this.tipo(s.tipo, ctx).k === 'cls' ? (this.tipo(s.tipo, ctx) as Extract<Tipo, { k: 'cls' }>).nome : '');
      if (!mae) continue;
      if (s.args) {
        if (mae.tipo === 'interface') this.erro(s.ini, s.fim, 'this type does not have a constructor.');
        else {
          this.resolverClasse(mae);
          const sMae = new Map<string, Tipo>();
          const tm = this.tipo(s.tipo, ctx);
          if (tm.k === 'cls') mae.tipoParams.forEach((p, i) => sMae.set(p, tm.args[i] ?? DYN));
          const r = this.escolher(mae.construtores.map(a => ({ a, s: sMae })), s.args, undefined, ctxDoPrimario, undefined, undefined, s.tipo.fim, s.fim, mae.qualificado);
          if (r) this.res.set(s, { k: 'construtor', classe: mae, assin: r.a, entregas: r.entregas });
        }
      } else if (mae.tipo === 'class' && d.primario !== null) {
        this.erro(s.ini, s.fim, 'this type has a constructor, so it must be initialized here.');
      }
      if (mae.tipo === 'class' && !mae.aberta && !mae.biblioteca) {
        this.erro(s.tipo.ini, s.tipo.fim, `this type is final, so it cannot be extended.`);
      }
    }
    /* Propriedades e `init`, na ordem do texto: é a ordem em que rodam. */
    const escopoDaClasse = new Escopo(escopoDoPrimario);
    const ctxDoCorpo: Contexto = { ...ctx, escopo: escopoDaClasse };
    for (const o of d.ordem) {
      if (o.k === 'prop') this.analisarPropriedadeDeClasse(d.propriedades[o.i], c, ctxDoCorpo, ctx);
      else this.instrucao(d.inits[o.i], { ...ctxDoCorpo, escopo: new Escopo(escopoDaClasse) });
    }
    d.secundarios.forEach((s, i) => {
      const e = new Escopo();
      const a = c.construtores.find(x => x.secundario === i)!;
      s.params.forEach((p, k) => e.vars.set(p.nome, { tipo: a.params[k].tipo, mutavel: false, inicializada: true }));
      const cs: Contexto = { ...ctx, escopo: e };
      const r = this.escolher(c.construtores.filter(x => x !== a).map(x => ({ a: x, s: new Map() })), s.delega, undefined, cs, undefined, undefined, s.ini, s.fim, c.qualificado);
      if (r) this.res.set(s, { k: 'construtor', classe: c, assin: r.a, entregas: r.entregas });
      if (s.corpo) this.instrucao(s.corpo, cs);
    });
    for (const f of d.funcoes) {
      const a = c.funcs.get(f.nome)!.find(x => x.decl === f)!;
      this.analisarFuncao(f, ctx, a);
    }
    /* Membro abstrato da mãe que a classe concreta não escreveu. */
    if (!c.abstrata && (c.tipo === 'class' || c.tipo === 'object' || c.tipo === 'enum')) {
      const falta = this.abstratoQueFalta(c);
      if (falta) {
        const quem = c.tipo === 'object' ? (d.nome ? `object '${d.nome}'` : `object`) : `class '${d.nome}'`;
        this.erro(d.ini, d.ini + (c.tipo === 'object' && !d.nome ? 6 : 5), `${quem} is not abstract and does not implement abstract member '${falta}'.`);
      }
    }
    for (const n of c.aninhadas.values()) this.analisarClasse(n);
  }

  private abstratoQueFalta(c: InfoDeClasse): string | undefined {
    const concretos = new Set<string>();
    const abstratos: string[] = [];
    const vistos = new Set<string>();
    const fila: Extract<Tipo, { k: 'cls' }>[] = [cls(c.qualificado) as Extract<Tipo, { k: 'cls' }>];
    while (fila.length) {
      const x = fila.shift()!;
      if (vistos.has(x.nome)) continue;
      vistos.add(x.nome);
      const k = this.classes.get(x.nome);
      if (k) {
        for (const [nome, l] of k.funcs) {
          for (const a of l) {
            if (a.abstrata) abstratos.push(nome);
            else concretos.add(nome);
          }
        }
        for (const [nome, p] of k.props) {
          if (p.abstrata) abstratos.push(nome);
          else concretos.add(nome);
        }
      }
      fila.push(...this.maes(x));
    }
    return abstratos.find(n => !concretos.has(n));
  }

  /**
   * `ctx` é o do inicializador, que enxerga os parâmetros do construtor;
   * `ctxDosMembros`, o do getter e do setter, que não enxerga — lá `saldo` é
   * a propriedade, e não o valor que o construtor recebeu.
   */
  private analisarPropriedadeDeClasse(p: DeclDePropriedade, c: InfoDeClasse, ctx: Contexto, ctxDosMembros: Contexto = ctx) {
    const info = c.props.get(p.nome)!;
    if (p.init) {
      const declarado = p.tipo ? info.tipo : undefined;
      const t = this.conferirAtribuicao(p.init, declarado, ctx, 'init');
      if (!p.tipo) info.tipo = t;
    }
    if (p.delegado) {
      const t = this.tipoDoDelegado(this.expr(p.delegado, ctx));
      if (!p.tipo) info.tipo = t;
    }
    if (p.getter) {
      const g = p.getter;
      const fctx: Contexto = { ...ctxDosMembros, escopo: new Escopo(ctxDosMembros.escopo), funcao: { ret: p.tipo ? info.tipo : null, composable: false } };
      if (g.k === 'expr') {
        const t = this.expr(g.e, fctx, p.tipo ? info.tipo : undefined);
        if (!p.tipo) info.tipo = t;
      } else this.corpo(g.corpo, fctx);
    }
    if (p.setter) {
      const e = new Escopo(ctxDosMembros.escopo);
      e.vars.set(p.setter.param, { tipo: info.tipo, mutavel: false, inicializada: true });
      e.vars.set('field', { tipo: info.tipo, mutavel: true, inicializada: true });
      this.instrucao(p.setter.corpo, { ...ctxDosMembros, escopo: e, funcao: { ret: UNIT, composable: false } });
    }
    if (!p.init && !p.delegado && !p.getter && !p.modificadores.includes('abstract') && !p.modificadores.includes('lateinit')
      && c.tipo !== 'interface' && !p.modificadores.includes('external')) {
      this.erro(p.ini, p.fim, 'property must be initialized or be abstract.');
    }
  }

  private analisarPropriedadeDeTopo(p: DeclDePropriedade, arq: ArquivoKotlin) {
    const info = this.pacotes.get(arq.pacote ?? '')!.props.get(p.nome)!.find(x => x.decl === p)!;
    const ctx = this.contextoDeTopo(arq);
    if (p.init) {
      const t = this.conferirAtribuicao(p.init, p.tipo ? info.tipo : undefined, ctx, 'init');
      if (!p.tipo) info.tipo = t;
    }
    if (p.delegado) info.tipo = this.tipoDoDelegado(this.expr(p.delegado, ctx));
  }

  /** `by lazy { 3 }` é um `Int`; `by remember { mutableStateOf(0) }`, também. */
  private tipoDoDelegado(t: Tipo): Tipo {
    if (t.k !== 'cls') return DYN;
    for (const nome of ['kotlin.Lazy', 'androidx.compose.runtime.State']) {
      const m = this.comoMae(t, nome);
      if (m) return m.args[0] ?? DYN;
    }
    return DYN;
  }

  private contextoDeFuncao(f: DeclDeFuncao, a: Assinatura, ctx: Contexto): Contexto {
    const escopo = new Escopo(ctx.escopo);
    f.params.forEach((p, i) => {
      const t = a.params[i].tipo;
      escopo.vars.set(p.nome, { tipo: p.vararg ? cls('kotlin.Array', [t]) : t, mutavel: false, inicializada: true });
    });
    return {
      ...ctx, escopo, tiposParams: new Set([...ctx.tiposParams, ...f.tipoParams]),
      receptores: a.receptor ? [...ctx.receptores, a.receptor] : ctx.receptores,
      funcao: { ret: f.retorno ? a.ret : f.corpo?.k === 'expr' ? null : UNIT, composable: a.composable, suspensa: !!a.suspensa },
    };
  }

  private analisarFuncao(f: DeclDeFuncao, ctxDeFora: Contexto, a: Assinatura | undefined) {
    if (!a) {
      const pac = this.pacotes.get(ctxDeFora.arquivo.pacote ?? '')!;
      a = pac.funcs.get(f.nome)!.find(x => x.decl === f)!;
    }
    const ctx = this.contextoDeFuncao(f, a, ctxDeFora);
    f.params.forEach((p, i) => { if (p.padrao) this.conferirAtribuicao(p.padrao, a!.params[i].tipo, ctx, 'init'); });
    if (f.modificadores.includes('override') && a.classe) {
      /* As mães pela hierarquia, que põe o `Any` implícito: `toString` sobrescreve o dele. */
      const temNaMae = this.maes(cls(a.classe.qualificado) as Extract<Tipo, { k: 'cls' }>).some(m => this.funcsDe(m, f.nome).length);
      if (!temNaMae) this.erro(f.posNome, f.posNome + f.nome.length, `'${f.nome}' overrides nothing.`);
    } else if (a.classe && !f.modificadores.includes('override') && a.classe.maes.some(m => this.funcsDe(m, f.nome).some(x => x.a.params.length === f.params.length))) {
      this.erro(f.posNome, f.posNome + f.nome.length, `'${f.nome}' hides member of supertype '${nomeCurto(a.classe.maes.find(m => this.funcsDe(m, f.nome).length)!.nome)}' and needs an 'override' modifier.`);
    }
    if (!f.corpo) return;
    if (f.corpo.k === 'expr') {
      const t = this.expr(f.corpo.e, ctx, f.retorno ? a.ret : undefined);
      if (f.retorno) {
        if (!this.cabe(t, a.ret)) this.erroDeRetorno(f.corpo.e, t, a.ret);
      } else a.ret = t;
      return;
    }
    const sai = this.corpo(f.corpo.corpo, ctx);
    const ret = a.ret;
    if (!sai && !(ret.k === 'cls' && (ret.nome === 'kotlin.Unit' || ret.nome === 'kotlin.Nothing') && !ret.anulavel) && ret.k !== 'dyn') {
      this.erro(f.corpo.fim - 1, f.corpo.fim, 'missing return statement.');
    }
  }

  private erroDeRetorno(e: Expr, t: Tipo, esperado: Tipo) {
    if (e.k === 'null') this.erro(e.ini, e.fim, `null cannot be a value of a non-null type '${descrever(esperado)}'.`);
    else this.erro(e.ini, e.fim, `return type mismatch: expected '${descrever(esperado)}', actual '${descrever(t)}'.`);
  }

  /* ── Instruções ────────────────────────────────────────────────────── */

  /** Analisa um corpo; devolve se ele sempre sai antes do fim (retorna ou lança). */
  private corpo(corpo: Instr[], ctx: Contexto): boolean {
    let sai = false;
    for (const i of corpo) {
      if (this.instrucao(i, ctx)) sai = true;
    }
    return sai;
  }

  private instrucao(i: Instr, ctx: Contexto): boolean {
    switch (i.k) {
      case 'bloco': return this.corpo(i.corpo, { ...ctx, escopo: new Escopo(ctx.escopo) });
      case 'decl': this.declaracaoLocal(i.decl, ctx); return !!i.decl.init && this.sempreSai(i.decl.init);
      case 'funcaoLocal': {
        const a = this.assinar(i.decl, ctx);
        ctx.escopo.vars.set(i.decl.nome, { tipo: { k: 'fun', params: a.params.map(p => p.tipo), ret: a.ret, anulavel: false }, mutavel: false, inicializada: true, funcao: a });
        if (!i.decl.retorno && i.decl.corpo?.k === 'expr') a.ret = this.retornoInferido(i.decl, a, ctx);
        this.analisarFuncao(i.decl, ctx, a);
        ctx.escopo.vars.get(i.decl.nome)!.tipo = { k: 'fun', params: a.params.map(p => p.tipo), ret: a.ret, anulavel: false };
        return false;
      }
      case 'expr': {
        const t = this.expr(i.e, ctx, undefined, false);
        /* `if (x == null) return` deixa `x` não nulo pelo resto do bloco. */
        if (i.e.k === 'se' && !i.e.senao && this.sempreSai(i.e.entao)) {
          const { falso } = this.condicao(i.e.c, ctx);
          for (const [k, v] of falso) ctx.escopo.estreitos.set(k, v);
        }
        return t.k === 'cls' && t.nome === 'kotlin.Nothing' && !t.anulavel;
      }
      case 'atrib': this.atribuicao(i, ctx); return false;
      case 'para': {
        const t = this.expr(i.iteravel, ctx);
        const el = this.elementoDe(t);
        const e = new Escopo(ctx.escopo);
        if (i.desestrutura) this.desestruturar(i.desestrutura, el, e, i.iteravel);
        else e.vars.set(i.nome, { tipo: i.tipo ? this.tipo(i.tipo, ctx) : el, mutavel: false, inicializada: true });
        this.instrucao(i.corpo, { ...ctx, escopo: e });
        return false;
      }
      case 'enquanto': {
        this.condicaoBooleana(i.c, ctx);
        const { verdadeiro } = this.condicao(i.c, ctx);
        const e = new Escopo(ctx.escopo);
        for (const [k, v] of verdadeiro) e.estreitos.set(k, v);
        this.instrucao(i.corpo, { ...ctx, escopo: e });
        return false;
      }
      case 'faca': {
        const e = new Escopo(ctx.escopo);
        if (i.corpo.k === 'bloco') this.corpo(i.corpo.corpo, { ...ctx, escopo: e });
        else this.instrucao(i.corpo, { ...ctx, escopo: e });
        this.condicaoBooleana(i.c, { ...ctx, escopo: e });
        return false;
      }
    }
  }

  private sempreSai(x: Instr | Expr): boolean {
    switch (x.k) {
      case 'retorne': case 'lance': return true;
      case 'expr': return this.sempreSai(x.e);
      case 'bloco': return x.corpo.some(i => this.sempreSai(i));
      case 'se': return !!x.senao && this.sempreSai(x.entao) && this.sempreSai(x.senao);
      case 'quando': return x.ramos.some(r => !r.condicoes) && x.ramos.every(r => this.sempreSai(r.corpo));
      case 'decl': return !!x.decl.init && this.sempreSai(x.decl.init);
      case 'elvis': return false;
      default: return false;
    }
  }

  private desestruturar(nomes: string[], t: Tipo, e: Escopo, onde: Expr) {
    nomes.forEach((n, k) => {
      const comp = `component${k + 1}`;
      let tipo: Tipo = DYN;
      const f = this.funcsDe(t, comp)[0];
      if (f) tipo = semVariaveis(substituir(f.a.ret, f.s));
      else {
        const ext = this.extensoes(t, comp, this.arquivoAtual, false)[0] as Assinatura | undefined;
        if (ext) {
          const s = new Map<string, Tipo>();
          if (ext.receptor) this.unificar(ext.receptor, t, s);
          tipo = semVariaveis(substituir(ext.ret, s));
        } else if (t.k !== 'dyn') {
          this.erro(onde.ini, onde.fim, `destructuring declaration initializer of type '${descrever(t)}' must have a '${comp}()' function.`);
        }
      }
      if (n !== '_') e.vars.set(n, { tipo, mutavel: false, inicializada: true });
    });
  }

  private declaracaoLocal(d: DeclDePropriedade, ctx: Contexto) {
    const declarado = d.tipo ? this.tipo(d.tipo, ctx) : undefined;
    let tipo: Tipo = declarado ?? DYN;
    if (d.init) {
      const t = this.conferirAtribuicao(d.init, declarado, ctx, 'init');
      if (!declarado) tipo = t;
    } else if (d.delegado) {
      const t = this.tipoDoDelegado(this.expr(d.delegado, ctx));
      if (!declarado) tipo = t;
    }
    if (d.desestrutura) {
      const e = new Escopo();
      this.desestruturar(d.desestrutura.map(x => x.nome), tipo, e, d.init ?? ({ ini: d.ini, fim: d.fim } as Expr));
      for (const [k, v] of e.vars) ctx.escopo.vars.set(k, v);
      return;
    }
    if (ctx.escopo.vars.has(d.nome)) {
      this.erro(d.posNome, d.posNome + d.nome.length, `conflicting declarations: ${d.mod} ${d.nome}: ${descrever(ctx.escopo.vars.get(d.nome)!.tipo)}, ${d.mod} ${d.nome}: ${descrever(tipo)}.`);
    }
    ctx.escopo.vars.set(d.nome, { tipo, mutavel: d.mod === 'var', inicializada: !!(d.init || d.delegado) });
    ctx.escopo.estreitos.delete(d.nome);
  }

  /**
   * Confere `e` contra o tipo esperado, com a mensagem do lugar: `init` é o
   * "initializer type mismatch" da declaração; `atrib`, o "assignment type
   * mismatch" da atribuição — o `kotlinc` diz as duas de jeitos diferentes,
   * e com a ordem dos tipos trocada.
   */
  private conferirAtribuicao(e: Expr, esperado: Tipo | undefined, ctx: Contexto, onde: 'init' | 'atrib'): Tipo {
    const t = this.expr(e, ctx, esperado);
    if (esperado && !this.cabe(t, esperado)) {
      if (e.k === 'null' || (t.k === 'cls' && t.nome === 'kotlin.Nothing' && t.anulavel)) {
        this.erro(e.ini, e.fim, `null cannot be a value of a non-null type '${descrever(esperado)}'.`);
      } else if (onde === 'init') {
        this.erro(e.ini, e.fim, `initializer type mismatch: expected '${descrever(esperado)}', actual '${descrever(t)}'.`);
      } else {
        this.erro(e.ini, e.fim, `assignment type mismatch: actual type is '${descrever(t)}', but '${descrever(esperado)}' was expected.`);
      }
    }
    return t;
  }

  private atribuicao(i: Extract<Instr, { k: 'atrib' }>, ctx: Contexto) {
    const alvo = i.alvo;
    let tipoAlvo: Tipo = DYN;
    if (alvo.k === 'indice') {
      const t = this.expr(alvo.alvo, ctx);
      const args: Arg[] = [...alvo.indices.map(e => ({ e, ini: e.ini, fim: e.fim })), { e: i.valor, ini: i.valor.ini, fim: i.valor.fim }];
      if (i.op === '=') {
        const cands = [...this.funcsDe(t, 'set'), ...this.extensoes(t, 'set', ctx.arquivo, false).map(a => ({ a: a as Assinatura, s: new Map<string, Tipo>() }))];
        if (!cands.length) {
          if (t.k !== 'dyn') this.erro(alvo.ini, alvo.fim, `unresolved reference. None of the following candidates is applicable because of a receiver type mismatch.`);
          for (const a of args) this.expr(a.e, ctx);
          return;
        }
        const r = this.escolher(cands, args, undefined, ctx, t, undefined, alvo.ini, i.fim, 'set');
        if (r) this.res.set(alvo, { k: 'funcao', assin: r.a, via: { k: 'alvo' }, entregas: r.entregas, tipos: r.tipos });
        return;
      }
      tipoAlvo = this.expr(alvo, ctx);
    } else if (alvo.k === 'nome') {
      const v = ctx.escopo.achar(alvo.nome);
      if (v) {
        /* `lista += 4` numa `val` de lista mutável é `add`, e não reatribuição. */
        const mutavelPorDentro = i.op !== '=' && v.tipo.k === 'cls' && !!this.comoMae(v.tipo, 'kotlin.collections.MutableCollection');
        if (!v.mutavel && !mutavelPorDentro) this.erro(alvo.ini, alvo.fim, `'val' cannot be reassigned.`);
        tipoAlvo = v.tipo;
        this.res.set(alvo, { k: 'local' });
        v.inicializada = true;
      } else {
        const p = this.propriedadePorNome(alvo.nome, ctx, alvo);
        if (p) {
          tipoAlvo = p.tipo;
          if (!p.prop.mutavel) this.erro(alvo.ini, alvo.fim, `'val' cannot be reassigned.`);
        } else this.erro(alvo.ini, alvo.fim, `unresolved reference '${alvo.nome}'.`);
      }
    } else if (alvo.k === 'membro') {
      const t = this.expr(alvo.alvo, ctx);
      const p = this.propDe(t, alvo.nome) ?? this.propriedadeDeExtensao(t, alvo.nome, ctx);
      if (p) {
        tipoAlvo = p.tipo;
        this.res.set(alvo, { k: 'prop', prop: p.prop, via: { k: 'alvo' } });
        if (!p.prop.mutavel) this.erro(alvo.posNome, alvo.posNome + alvo.nome.length, `'val' cannot be reassigned.`);
        else if (p.prop.setterPrivado && p.prop.classe !== ctx.classe) {
          this.erro(alvo.posNome, alvo.posNome + alvo.nome.length, `cannot assign to '${alvo.nome}': the setter is private in '${nomeCurto(p.prop.classe!.qualificado)}'.`);
        }
      } else if (t.k !== 'dyn') this.erro(alvo.posNome, alvo.posNome + alvo.nome.length, `unresolved reference '${alvo.nome}'.`);
    } else {
      this.erro(alvo.ini, alvo.fim, 'variable expected.');
    }
    if (i.op === '=') {
      const t = this.conferirAtribuicao(i.valor, tipoAlvo, ctx, 'atrib');
      /* Depois de `nome = "Ana"`, a variável local é `String` até a próxima atribuição — o K2 estreita. */
      if (alvo.k === 'nome' && ctx.escopo.achar(alvo.nome)) {
        if (this.cabe(t, tipoAlvo) && ehAnulavel(tipoAlvo) && !ehAnulavel(t)) ctx.escopo.estreitos.set(alvo.nome, anulavel(tipoAlvo, false));
        else ctx.escopo.estreitos.delete(alvo.nome);
      }
      return;
    }
    /* `+=`: na lista mutável é `add`; no número, a conta e a atribuição. */
    const v = this.expr(i.valor, ctx);
    const lista = tipoAlvo.k === 'cls' ? this.comoMae(tipoAlvo, 'kotlin.collections.MutableCollection') : undefined;
    if (lista && (i.op === '+=' || i.op === '-=')) return;
    const r = this.aritmetica(i.op.slice(0, 1), tipoAlvo, v, i.posOp, i.valor);
    if (!this.cabe(r, tipoAlvo)) {
      this.erro(i.ini, i.fim, `assignment type mismatch: actual type is '${descrever(r)}', but '${descrever(tipoAlvo)}' was expected.`);
    }
  }

  /* ── Condições e estreitamento ─────────────────────────────────────── */

  private condicaoBooleana(c: Expr, ctx: Contexto) {
    const t = this.expr(c, ctx, BOOL);
    if (!this.cabe(t, BOOL)) this.erro(c.ini, c.fim, `condition type mismatch: inferred type is '${descrever(t)}' but 'Boolean' was expected.`);
  }

  /** O que uma condição diz sobre os nomes, quando ela vale e quando não vale. */
  private condicao(c: Expr, ctx: Contexto): { verdadeiro: Narrowing; falso: Narrowing } {
    const vazio = () => ({ verdadeiro: new Map(), falso: new Map() });
    const chave = (e: Expr): string | undefined => {
      if (e.k === 'nome' && ctx.escopo.achar(e.nome)) return e.nome;
      if (e.k === 'nome') {
        const p = this.propriedadePorNome(e.nome, ctx, undefined);
        if (p && !p.prop.mutavel) return e.nome;
      }
      return undefined;
    };
    const tipoAtual = (n: string): Tipo => ctx.escopo.estreito(n) ?? ctx.escopo.achar(n)?.tipo ?? this.propriedadePorNome(n, ctx, undefined)?.tipo ?? DYN;
    if (c.k === 'binario' && (c.op === '!=' || c.op === '==')) {
      const [x, outro] = c.a.k === 'null' ? [c.b, c.a] : [c.a, c.b];
      const n = chave(x);
      if (n && outro.k === 'null') {
        const naoNulo = anulavel(tipoAtual(n), false);
        const r = vazio();
        (c.op === '!=' ? r.verdadeiro : r.falso).set(n, naoNulo);
        return r;
      }
      return vazio();
    }
    if (c.k === 'eh') {
      const n = chave(c.e);
      if (!n) return vazio();
      const t = this.tipo(c.tipo, ctx);
      const r = vazio();
      (c.negado ? r.falso : r.verdadeiro).set(n, t);
      return r;
    }
    if (c.k === 'unario' && c.op === '!') {
      const r = this.condicao(c.e, ctx);
      return { verdadeiro: r.falso, falso: r.verdadeiro };
    }
    if (c.k === 'logico') {
      const a = this.condicao(c.a, ctx);
      const b = this.condicao(c.b, ctx);
      if (c.op === '&&') return { verdadeiro: new Map([...a.verdadeiro, ...b.verdadeiro]), falso: new Map() };
      return { verdadeiro: new Map(), falso: new Map([...a.falso, ...b.falso]) };
    }
    return vazio();
  }

  private comEstreitos(ctx: Contexto, n: Narrowing): Contexto {
    if (!n.size) return { ...ctx, escopo: new Escopo(ctx.escopo) };
    const e = new Escopo(ctx.escopo);
    for (const [k, v] of n) e.estreitos.set(k, v);
    return { ...ctx, escopo: e };
  }

  /* ── Expressões ────────────────────────────────────────────────────── */

  /** O tipo que cada expressão recebeu, para a conferência que vem depois da inferência. */
  private tipoVisto = new WeakMap<Expr, Tipo>();

  private expr(e: Expr, ctx: Contexto, esperado?: Tipo, usado = true): Tipo {
    const t = this.exprSemGuardar(e, ctx, esperado, usado);
    this.tipoVisto.set(e, t);
    return t;
  }

  private exprSemGuardar(e: Expr, ctx: Contexto, esperado: Tipo | undefined, usado: boolean): Tipo {
    switch (e.k) {
      case 'int':
        if (esperado && esperado.k === 'cls' && esperado.nome === 'kotlin.Long') { this.res.set(e, { k: 'literalLong' }); return LONG; }
        return INT;
      case 'long': return LONG;
      case 'double': return DOUBLE;
      case 'float': return FLOAT;
      case 'char': return CHAR;
      case 'bool': return BOOL;
      case 'null': return NULO;
      case 'texto':
        for (const p of e.partes) if (typeof p !== 'string') this.expr(p, ctx);
        return STRING;
      case 'nome': return this.nome(e, ctx);
      case 'this': {
        if (!ctx.receptores.length) { this.erro(e.ini, e.fim, `'this' is not defined in this context.`); return DYN; }
        let nivel = ctx.receptores.length - 1;
        if (e.rotulo) {
          const i = ctx.receptores.findIndex(r => r.k === 'cls' && nomeCurto(r.nome).split('.').pop() === e.rotulo);
          if (i >= 0) nivel = i;
        }
        this.res.set(e, { k: 'this', nivel });
        return ctx.receptores[nivel];
      }
      case 'super': return ctx.classe?.maes[0] ?? DYN;
      case 'membro': return this.membro(e, ctx);
      case 'indice': {
        const t = this.expr(e.alvo, ctx);
        if (ehAnulavel(t)) {
          this.erro(e.ini, e.fim, `only safe (?.) or non-null asserted (!!.) calls are allowed on a nullable receiver of type '${descrever(t)}'.`);
        }
        const tt = anulavel(t, false);
        const args = e.indices.map(x => ({ e: x, ini: x.ini, fim: x.fim }));
        const cands = [...this.funcsDe(tt, 'get'), ...this.extensoes(tt, 'get', ctx.arquivo, false).map(a => ({ a: a as Assinatura, s: new Map<string, Tipo>() }))];
        if (!cands.length) {
          for (const a of args) this.expr(a.e, ctx);
          if (t.k !== 'dyn') this.erro(e.ini, e.fim, `no 'get' operator method providing array access.`);
          return DYN;
        }
        const r = this.escolher(cands, args, undefined, ctx, tt, undefined, e.alvo.fim, e.fim, 'get');
        if (!r) return DYN;
        this.res.set(e, { k: 'funcao', assin: r.a, via: { k: 'alvo' }, entregas: r.entregas, tipos: r.tipos });
        return r.ret;
      }
      case 'chamada': return this.chamada(e, ctx, esperado);
      case 'unario': {
        const t = this.expr(e.e, ctx);
        if (e.op === '!') {
          if (!this.cabe(t, BOOL)) this.erro(e.ini, e.fim, `unresolved reference. None of the following candidates is applicable because of a receiver type mismatch.`);
          return BOOL;
        }
        if (ehAnulavel(t)) this.erro(e.ini, e.ini + 1, `operator call is prohibited on a nullable receiver of type '${descrever(t)}'. Use '?.'-qualified call instead.`);
        return t;
      }
      case 'prefixo': case 'posfixo': {
        if (e.k === 'posfixo' && e.op === '!!') {
          const t = this.expr(e.e, ctx);
          return anulavel(t, false);
        }
        const t = this.expr(e.e, ctx);
        if (e.e.k === 'nome') {
          const v = ctx.escopo.achar(e.e.nome);
          if (v && !v.mutavel) this.erro(e.e.ini, e.e.fim, `'val' cannot be reassigned.`);
          if (!v) {
            const p = this.propriedadePorNome(e.e.nome, ctx, undefined);
            if (p && !p.prop.mutavel) this.erro(e.e.ini, e.e.fim, `'val' cannot be reassigned.`);
          }
        } else if (e.e.k === 'membro') {
          const p = this.res.get(e.e);
          if (p?.k === 'prop' && !p.prop.mutavel) this.erro(e.e.posNome, e.e.posNome + e.e.nome.length, `'val' cannot be reassigned.`);
        }
        if (ehAnulavel(t)) this.erro(e.ini, e.fim, `operator call is prohibited on a nullable receiver of type '${descrever(t)}'. Use '?.'-qualified call instead.`);
        return t;
      }
      case 'binario': return this.binario(e, ctx);
      case 'logico': {
        this.condicaoBooleanaDeOperando(e.a, ctx);
        const { verdadeiro, falso } = this.condicao(e.a, ctx);
        this.condicaoBooleanaDeOperando(e.b, this.comEstreitos(ctx, e.op === '&&' ? verdadeiro : falso));
        return BOOL;
      }
      case 'elvis': {
        const a = this.expr(e.a, ctx, esperado ? anulavel(esperado) : undefined);
        const b = this.expr(e.b, ctx, esperado);
        return comum(anulavel(a, false), b, this);
      }
      case 'em': {
        const a = this.expr(e.e, ctx);
        const c = this.expr(e.colecao, ctx);
        const cands = [...this.funcsDe(c, 'contains'), ...this.extensoes(c, 'contains', ctx.arquivo, false).map(x => ({ a: x as Assinatura, s: new Map<string, Tipo>() }))];
        if (cands.length) {
          const r = this.emSilencio(() => this.escolher(cands, [{ e: e.e, ini: e.e.ini, fim: e.e.fim }], undefined, ctx, c, undefined, e.posOp, e.fim, 'contains')).r;
          if (r) this.res.set(e, { k: 'funcao', assin: r.a, via: { k: 'alvo' }, entregas: r.entregas, tipos: r.tipos });
        } else if (c.k !== 'dyn') {
          this.erro(e.posOp, e.posOp + (e.negado ? 3 : 2), `unresolved reference 'contains'.`);
        }
        void a;
        return BOOL;
      }
      case 'eh': this.expr(e.e, ctx); this.tipo(e.tipo, ctx); return BOOL;
      case 'como': {
        this.expr(e.e, ctx);
        const t = this.tipo(e.tipo, ctx);
        return e.seguro ? anulavel(t) : t;
      }
      case 'lambda': return this.funcaoAnonima(e, ctx, esperado?.k === 'fun' ? esperado : undefined);
      case 'se': return this.se(e, ctx, esperado, usado);
      case 'quando': return this.quando(e, ctx, esperado, usado);
      case 'tente': {
        const t = this.ramo(e.corpo, ctx, esperado, usado);
        let r = t;
        for (const c of e.capturas) {
          const esc = new Escopo(ctx.escopo);
          esc.vars.set(c.nome, { tipo: this.tipo(c.tipo, ctx), mutavel: false, inicializada: true });
          r = comum(r, this.ramo(c.corpo, { ...ctx, escopo: esc }, esperado, usado), this);
        }
        if (e.finalmente) this.instrucao(e.finalmente, ctx);
        return r;
      }
      case 'lance': {
        const t = this.expr(e.e, ctx);
        if (t.k === 'cls' && !this.cabe(t, cls('kotlin.Throwable'))) {
          this.erro(e.e.ini, e.e.fim, `type mismatch: inferred type is '${descrever(t)}', but 'kotlin.Throwable' was expected.`);
        }
        return NOTHING;
      }
      case 'retorne': {
        const f = ctx.funcao;
        if (e.e) {
          const t = this.expr(e.e, ctx, f.ret ?? undefined);
          if (f.ret && !this.cabe(t, f.ret)) this.erroDeRetorno(e.e, t, f.ret);
        } else if (f.ret && f.ret.k !== 'dyn' && !(f.ret.k === 'cls' && f.ret.nome === 'kotlin.Unit')) {
          this.erro(e.ini, e.fim, `this function must return a value of type '${descrever(f.ret)}'.`);
        }
        return NOTHING;
      }
      case 'pare': case 'continue': return NOTHING;
      case 'refClasse': {
        const c = this.acharClasse(e.nome, ctx);
        if (!c) this.erro(e.ini, e.ini + e.nome.length, `unresolved reference '${e.nome}'.`);
        return cls('kotlin.reflect.KClass', [c ? cls(c.qualificado) : DYN]);
      }
      case 'refFuncao': {
        const fs = this.funcoesDeTopo(e.nome, ctx.arquivo);
        if (!fs.length) { this.erro(e.ini + 2, e.fim, `unresolved reference '${e.nome}'.`); return DYN; }
        this.res.set(e, { k: 'refFuncao', assin: fs[0] });
        return { k: 'fun', params: fs[0].params.map(p => p.tipo), ret: fs[0].ret, anulavel: false };
      }
      case 'objeto': {
        const d = e.classe;
        const nome = `<objeto ${d.ini}>`;
        let c = this.classes.get(nome);
        if (!c) {
          c = this.registrarClasse(d, ctx.arquivo, false, nome, ctx.arquivo.pacote ?? '', ctx.classe);
          this.res.set(e, { k: 'objeto', classe: c });
          this.resolverClasse(c);
          const ctxDoObjeto: Contexto = { ...this.contextoDeClasse(c), escopo: new Escopo(ctx.escopo), receptores: [...ctx.receptores, cls(nome)] };
          for (const p of d.propriedades) this.analisarPropriedadeDeClasse(p, c, ctxDoObjeto);
          for (const f of d.funcoes) this.analisarFuncao(f, ctxDoObjeto, c.funcs.get(f.nome)!.find(x => x.decl === f));
          const falta = this.abstratoQueFalta(c);
          if (falta) this.erro(e.ini, e.ini + 6, `object is not abstract and does not implement abstract member '${falta}'.`);
        }
        return c.maes[0] ?? ANY;
      }
    }
  }

  private condicaoBooleanaDeOperando(e: Expr, ctx: Contexto) {
    const t = this.expr(e, ctx, BOOL);
    if (!this.cabe(t, BOOL)) this.erro(e.ini, e.fim, `type mismatch: inferred type is '${descrever(t)}', but 'kotlin.Boolean' was expected.`);
  }

  /** O corpo de um ramo de `if`/`when`/`try` usado como valor: o tipo da última expressão. */
  private ramo(i: Instr, ctx: Contexto, esperado: Tipo | undefined, usado = true): Tipo {
    if (i.k === 'bloco') {
      const e = new Escopo(ctx.escopo);
      const c = { ...ctx, escopo: e };
      i.corpo.slice(0, -1).forEach(x => this.instrucao(x, c));
      const ultima = i.corpo[i.corpo.length - 1];
      if (!ultima) return UNIT;
      if (ultima.k === 'expr') return this.expr(ultima.e, c, esperado, usado);
      this.instrucao(ultima, c);
      return UNIT;
    }
    if (i.k === 'expr') return this.expr(i.e, ctx, esperado, usado);
    this.instrucao(i, ctx);
    return UNIT;
  }

  private se(e: Extract<Expr, { k: 'se' }>, ctx: Contexto, esperado: Tipo | undefined, usado: boolean): Tipo {
    this.condicaoBooleana(e.c, ctx);
    const { verdadeiro, falso } = this.condicao(e.c, ctx);
    const a = this.ramo(e.entao, this.comEstreitos(ctx, verdadeiro), esperado, usado);
    if (!e.senao) {
      if (usado && !(esperado && esperado.k === 'cls' && esperado.nome === 'kotlin.Unit')) {
        this.erro(e.ini, e.ini + 2, `'if' must have both main and 'else' branches if used as an expression.`);
      }
      return UNIT;
    }
    const b = this.ramo(e.senao, this.comEstreitos(ctx, falso), esperado, usado);
    return comum(a, b, this);
  }

  private quando(e: Extract<Expr, { k: 'quando' }>, ctx: Contexto, esperado: Tipo | undefined, usado: boolean): Tipo {
    let tipoDoSujeito: Tipo | undefined;
    let nomeEstreitavel: string | undefined;
    let c = ctx;
    if (e.sujeito) {
      tipoDoSujeito = this.expr(e.sujeito, ctx);
      if (e.nomeDoSujeito) {
        c = { ...ctx, escopo: new Escopo(ctx.escopo) };
        c.escopo.vars.set(e.nomeDoSujeito, { tipo: tipoDoSujeito, mutavel: false, inicializada: true });
        nomeEstreitavel = e.nomeDoSujeito;
      } else if (e.sujeito.k === 'nome' && ctx.escopo.achar(e.sujeito.nome)) nomeEstreitavel = e.sujeito.nome;
    }
    let r: Tipo | undefined;
    const cobertos = new Set<string>();
    let temElse = false;
    for (const ramo of e.ramos) {
      let rc = c;
      if (!ramo.condicoes) temElse = true;
      for (const cond of ramo.condicoes ?? []) {
        this.condicaoDoQuando(cond, c, tipoDoSujeito);
        if (cond.k === 'valor') {
          const v = cond.e;
          if (v.k === 'membro') cobertos.add(v.nome);
          if (v.k === 'nome') cobertos.add(v.nome);
          if (v.k === 'bool') cobertos.add(String(v.v));
        }
        if (cond.k === 'eh' && !cond.negado && nomeEstreitavel && ramo.condicoes!.length === 1) {
          rc = this.comEstreitos(c, new Map([[nomeEstreitavel, this.tipo(cond.tipo, c)]]));
        }
        if (!e.sujeito && cond.k === 'valor') {
          const { verdadeiro } = this.condicao(cond.e, c);
          if (ramo.condicoes!.length === 1) rc = this.comEstreitos(c, verdadeiro);
        }
      }
      const t = this.ramo(ramo.corpo, rc, esperado, usado);
      r = r ? comum(r, t, this) : t;
    }
    if (usado && !temElse && !(esperado && esperado.k === 'cls' && esperado.nome === 'kotlin.Unit')) {
      const faltam = this.faltamNoQuando(tipoDoSujeito, cobertos);
      if (faltam !== null) {
        const msg = faltam.length
          ? `'when' expression must be exhaustive. Add the ${faltam.map(f => `'${f}'`).join(', ')} branch${faltam.length > 1 ? 'es' : ''} or an 'else' branch.`
          : `'when' expression must be exhaustive. Add an 'else' branch.`;
        this.erro(e.ini, e.ini + 4, msg);
      }
    }
    return r ?? UNIT;
  }

  /** O que falta para o `when` cobrir todos os casos; `null` quando já cobre. */
  private faltamNoQuando(t: Tipo | undefined, cobertos: Set<string>): string[] | null {
    if (t && t.k === 'cls') {
      const c = this.classes.get(t.nome);
      if (c?.tipo === 'enum') {
        const faltam = c.decl.valores.map(v => v.nome).filter(n => !cobertos.has(n));
        if (t.anulavel && !cobertos.has('null')) faltam.push('null');
        return faltam.length ? faltam : null;
      }
      if (t.nome === 'kotlin.Boolean') {
        const faltam = ['true', 'false'].filter(n => !cobertos.has(n));
        return faltam.length ? faltam : null;
      }
    }
    return [];
  }

  private condicaoDoQuando(cond: Condicao, ctx: Contexto, sujeito: Tipo | undefined) {
    if (cond.k === 'valor') {
      if (sujeito) this.expr(cond.e, ctx, sujeito);
      else this.condicaoBooleana(cond.e, ctx);
      return;
    }
    if (cond.k === 'em') { this.expr(cond.e, ctx); return; }
    this.tipo(cond.tipo, ctx);
  }

  /** A função anônima, com os parâmetros que o lugar dela diz. */
  private funcaoAnonima(e: Extract<Expr, { k: 'lambda' }>, ctx: Contexto, esperado: Extract<Tipo, { k: 'fun' }> | undefined, emLinha = false): Tipo {
    const escopo = new Escopo(ctx.escopo);
    const params: Tipo[] = [];
    if (e.params === null) {
      if (esperado && esperado.params.length === 1) {
        escopo.vars.set('it', { tipo: esperado.params[0], mutavel: false, inicializada: true });
        params.push(esperado.params[0]);
      }
    } else {
      e.params.forEach((p, i) => {
        const doLugar = esperado?.params[i] ?? DYN;
        const t = p.tipo ? this.tipo(p.tipo, ctx) : doLugar;
        params.push(t);
        if (p.desestrutura) this.desestruturar(p.desestrutura, t, escopo, e);
        else if (p.nome !== '_') escopo.vars.set(p.nome, { tipo: t, mutavel: false, inicializada: true });
      });
    }
    const receptores = esperado?.receptor ? [...ctx.receptores, esperado.receptor] : ctx.receptores;
    const retEsperado = esperado ? (contemVar(esperado.ret) ? undefined : esperado.ret) : undefined;
    const c: Contexto = {
      ...ctx, escopo, receptores,
      funcao: {
        ret: ctx.funcao.ret, composable: !!esperado?.composable || (emLinha && ctx.funcao.composable), lambda: true,
        suspensa: !!esperado?.suspensa || (emLinha && !!ctx.funcao.suspensa), emLinha: emLinha && !esperado?.suspensa,
      },
    };
    /* O `return` sem rótulo, dentro da função anônima, sai da função de fora. */
    let ret: Tipo = UNIT;
    e.corpo.slice(0, -1).forEach(x => this.instrucao(x, c));
    const ultima = e.corpo[e.corpo.length - 1];
    if (ultima) {
      if (ultima.k === 'expr') {
        const usaValor = !(retEsperado && retEsperado.k === 'cls' && retEsperado.nome === 'kotlin.Unit');
        ret = this.expr(ultima.e, c, usaValor ? retEsperado : undefined, usaValor);
        if (usaValor && retEsperado && !this.cabe(ret, retEsperado) && !(ret.k === 'cls' && ret.nome === 'kotlin.Nothing')) {
          this.erro(ultima.e.ini, ultima.e.fim, `return type mismatch: expected '${descrever(retEsperado)}', actual '${descrever(ret)}'.`);
        }
        if (!usaValor) ret = UNIT;
      } else this.instrucao(ultima, c);
    }
    this.res.set(e, { k: 'lambda', comReceptor: !!esperado?.receptor, comIt: e.params === null && !!esperado && esperado.params.length === 1, suspensa: !!esperado?.suspensa });
    return { k: 'fun', params, ret, anulavel: false, receptor: esperado?.receptor, composable: esperado?.composable, suspensa: esperado?.suspensa };
  }

  /* ── Nomes ─────────────────────────────────────────────────────────── */

  private nome(e: Extract<Expr, { k: 'nome' }>, ctx: Contexto): Tipo {
    const v = ctx.escopo.achar(e.nome);
    if (v) {
      this.res.set(e, { k: 'local' });
      if (!v.inicializada) this.erro(e.ini, e.fim, `variable '${e.nome}' must be initialized.`);
      return ctx.escopo.estreito(e.nome) ?? v.tipo;
    }
    const p = this.propriedadePorNome(e.nome, ctx, e);
    if (p) return ctx.escopo.estreito(e.nome) ?? p.tipo;
    const c = this.acharClasse(e.nome, ctx);
    if (c) {
      /* O nome de uma classe como valor: o `object`, ou o companheiro dela. */
      if (c.tipo === 'object' || c.tipo === 'companion') { this.res.set(e, { k: 'objeto', classe: c }); return cls(c.qualificado); }
      if (c.companheiro) { this.res.set(e, { k: 'objeto', classe: c.companheiro }); return cls(c.companheiro.qualificado); }
      this.res.set(e, { k: 'objeto', classe: c });
      return cls(`<classe>${c.qualificado}`);
    }
    /* Dentro de uma `enum class`, `entries` é a lista dos valores dela. */
    for (let x = ctx.classe; x; x = x.externa) {
      if (x.tipo === 'enum' && (e.nome === 'entries')) {
        this.res.set(e, { k: 'enum', classe: x, nome: '*' });
        return cls('kotlin.collections.List', [cls(x.qualificado)]);
      }
    }
    this.erro(e.ini, e.fim, `unresolved reference '${e.nome}'.`);
    return DYN;
  }

  /** A propriedade por nome solto: membro de um receptor implícito, ou de cima. */
  private propriedadePorNome(nome: string, ctx: Contexto, e: Expr | undefined): { prop: PropInfo; tipo: Tipo } | undefined {
    for (let n = ctx.receptores.length - 1; n >= 0; n--) {
      const r = ctx.receptores[n];
      const p = this.propDe(r, nome) ?? this.propriedadeDeExtensao(r, nome, ctx);
      if (p) {
        if (e) this.res.set(e, { k: 'prop', prop: p.prop, via: { k: 'implicito', nivel: n } });
        return p;
      }
    }
    /* As constantes do companheiro da classe do receptor e das mães dela: no Kotlin,
       `SENSOR_SERVICE` escrito solto dentro da atividade é o `Context.SENSOR_SERVICE`. */
    for (let n = ctx.receptores.length - 1; n >= 0; n--) {
      const r = ctx.receptores[n];
      if (r.k !== 'cls') continue;
      const vistos = new Set<string>();
      const fila: Extract<Tipo, { k: 'cls' }>[] = [r];
      while (fila.length) {
        const x = fila.shift()!;
        if (vistos.has(x.nome)) continue;
        vistos.add(x.nome);
        const comp = this.classes.get(x.nome)?.companheiro;
        const p = comp && this.propDe(cls(comp.qualificado), nome);
        if (comp && p) {
          if (e) this.res.set(e, { k: 'prop', prop: p.prop, via: { k: 'companheiro', classe: comp } });
          return p;
        }
        fila.push(...this.maes(x));
      }
    }
    const ps = this.propriedadesDeTopo(nome, ctx.arquivo).filter(p => !p.receptor);
    if (ps.length) {
      if (e) this.res.set(e, { k: 'prop', prop: ps[0], via: { k: 'nenhum' } });
      return { prop: ps[0], tipo: ps[0].tipo };
    }
    return undefined;
  }

  private propriedadeDeExtensao(t: Tipo, nome: string, ctx: Contexto): { prop: PropInfo; tipo: Tipo } | undefined {
    const p = this.extensoes(t, nome, ctx.arquivo, true)[0] as PropInfo | undefined;
    if (!p) return undefined;
    const s = new Map<string, Tipo>();
    if (p.receptor) this.unificar(p.receptor, t, s);
    return { prop: p, tipo: semVariaveis(substituir(p.tipo, s)) };
  }

  private privadaFora(p: { privada: boolean; classe?: InfoDeClasse; arquivo?: string }, ctx: Contexto): boolean {
    if (!p.privada) return false;
    if (p.classe) {
      for (let c = ctx.classe; c; c = c.externa) if (c === p.classe) return false;
      return true;
    }
    return p.arquivo !== undefined && p.arquivo !== ctx.arquivo.arquivo;
  }

  private membro(e: Extract<Expr, { k: 'membro' }>, ctx: Contexto): Tipo {
    const t0 = this.expr(e.alvo, ctx);
    if (t0.k === 'dyn') return DYN;
    /* `Unidade.AGUIA`, `Classe.Companheiro.CONSTANTE`, `Map.Entry`. */
    if (t0.k === 'cls' && t0.nome.startsWith('<classe>')) {
      const c = this.classes.get(t0.nome.slice(8))!;
      if (c.tipo === 'enum' && c.decl.valores.some(v => v.nome === e.nome)) {
        this.res.set(e, { k: 'enum', classe: c, nome: e.nome });
        return cls(c.qualificado);
      }
      const n = c.aninhadas.get(e.nome);
      if (n) {
        this.res.set(e, { k: 'objeto', classe: n });
        return n.tipo === 'object' || n.tipo === 'companion' ? cls(n.qualificado) : cls(`<classe>${n.qualificado}`);
      }
      if (c.tipo === 'enum' && (e.nome === 'entries' || e.nome === 'values')) {
        this.res.set(e, { k: 'enum', classe: c, nome: '*' });
        return cls('kotlin.collections.List', [cls(c.qualificado)]);
      }
      this.erro(e.posNome, e.posNome + e.nome.length, `unresolved reference '${e.nome}'.`);
      return DYN;
    }
    /* A classe dentro de um `object`: `ActivityResultContracts.RequestPermission`. */
    if (t0.k === 'cls' && !t0.anulavel) {
      const n = this.classes.get(t0.nome)?.aninhadas.get(e.nome);
      if (n && !this.propDe(t0, e.nome)) {
        this.res.set(e, { k: 'objeto', classe: n });
        return n.tipo === 'object' || n.tipo === 'companion' ? cls(n.qualificado) : cls(`<classe>${n.qualificado}`);
      }
    }
    if (ehAnulavel(t0) && !e.seguro && !(t0.k === 'cls' && t0.nome === 'kotlin.Nothing')) {
      /* A extensão de receptor anulável (`isNullOrEmpty`) aceita sem `?.`. */
      const ext = this.propriedadeDeExtensao(t0, e.nome, ctx);
      if (ext) { this.res.set(e, { k: 'prop', prop: ext.prop, via: { k: 'alvo' } }); return ext.tipo; }
      this.erro(e.posNome - 1, e.posNome + e.nome.length, `only safe (?.) or non-null asserted (!!.) calls are allowed on a nullable receiver of type '${descrever(t0)}'.`);
    }
    const t = anulavel(t0, false);
    const p = this.propDe(t, e.nome) ?? this.propriedadeDeExtensao(t, e.nome, ctx);
    if (!p) {
      this.erro(e.posNome, e.posNome + e.nome.length, `unresolved reference '${e.nome}'.`);
      return DYN;
    }
    if (this.privadaFora(p.prop, ctx)) {
      this.erro(e.posNome, e.posNome + e.nome.length, `cannot access '${p.prop.mutavel ? 'var' : 'val'} ${e.nome}: ${curto(p.prop.tipo)}': it is private in '/${p.prop.classe ? nomeCurto(p.prop.classe.qualificado) : ''}'.`);
    }
    this.res.set(e, { k: 'prop', prop: p.prop, via: { k: 'alvo' } });
    return e.seguro && ehAnulavel(t0) ? anulavel(p.tipo) : p.tipo;
  }

  /* ── Chamadas ──────────────────────────────────────────────────────── */

  private chamada(e: Extract<Expr, { k: 'chamada' }>, ctx: Contexto, esperado: Tipo | undefined): Tipo {
    const alvo = e.alvo;
    const fim = e.fim;
    if (alvo.k === 'nome') return this.chamadaPorNome(e, alvo, ctx, esperado);
    if (alvo.k === 'membro') {
      const t0 = this.expr(alvo.alvo, ctx);
      if (t0.k === 'dyn') { this.argsSemDestino(e, ctx); return DYN; }
      /* `super.onCreate(...)`. */
      if (alvo.alvo.k === 'super') {
        const cands = (ctx.classe?.maes ?? []).flatMap(m => this.funcsDe(m, alvo.nome));
        const r = this.escolher(cands, e.args, e.lambda, ctx, undefined, esperado, e.posAbre, fim, alvo.nome);
        if (!r) { this.erro(alvo.posNome, alvo.posNome + alvo.nome.length, `unresolved reference '${alvo.nome}'.`); return DYN; }
        this.res.set(e, { k: 'funcao', assin: r.a, via: { k: 'super' }, entregas: r.entregas, tipos: r.tipos });
        return r.ret;
      }
      /* `Classe.criar()`, `Unidade.valueOf("A")`: pelo nome da classe. */
      if (t0.k === 'cls' && t0.nome.startsWith('<classe>')) {
        const c = this.classes.get(t0.nome.slice(8))!;
        const n = c.aninhadas.get(alvo.nome);
        if (n) return this.construir(e, n, ctx, esperado, alvo.posNome);
        if (c.tipo === 'enum' && alvo.nome === 'valueOf') {
          for (const a of e.args) this.expr(a.e, ctx, STRING);
          this.res.set(e, { k: 'enum', classe: c, nome: 'valueOf' });
          return cls(c.qualificado);
        }
        if (c.tipo === 'enum' && alvo.nome === 'values') {
          this.res.set(e, { k: 'enum', classe: c, nome: '*' });
          return cls('kotlin.Array', [cls(c.qualificado)]);
        }
        this.erro(alvo.posNome, alvo.posNome + alvo.nome.length, `unresolved reference '${alvo.nome}'.`);
        this.argsSemDestino(e, ctx);
        return DYN;
      }
      const tNaoNulo = anulavel(t0, false);
      if (tNaoNulo.k === 'cls') {
        const info = this.classes.get(tNaoNulo.nome);
        /* `NotificationCompat.Builder(...)`: o nome da classe vale pelo companheiro dela, e a classe de dentro é da de fora. */
        const n = info?.aninhadas.get(alvo.nome) ?? (info?.tipo === 'companion' && alvo.alvo.k === 'nome' ? info.externa?.aninhadas.get(alvo.nome) : undefined);
        if (n && !this.funcsDe(tNaoNulo, alvo.nome).length) return this.construir(e, n, ctx, esperado, alvo.posNome);
      }
      let cands = this.funcsDe(tNaoNulo, alvo.nome);
      const exts = this.extensoes(t0, alvo.nome, ctx.arquivo, false) as Assinatura[];
      const extsNaoNulo = exts.length ? exts : this.extensoes(tNaoNulo, alvo.nome, ctx.arquivo, false) as Assinatura[];
      /* A propriedade que guarda uma função: `onClick()`. */
      const p = !cands.length && !extsNaoNulo.length ? this.propDe(tNaoNulo, alvo.nome) : undefined;
      if (p && p.tipo.k === 'fun') {
        this.res.set(alvo, { k: 'prop', prop: p.prop, via: { k: 'alvo' } });
        return this.invocarValor(e, p.tipo, ctx);
      }
      if (ehAnulavel(t0) && !alvo.seguro && !exts.some(x => x.receptor && ehAnulavel(x.receptor))) {
        if (cands.length || extsNaoNulo.length) {
          this.erro(alvo.posNome - 1, alvo.posNome + alvo.nome.length, `only safe (?.) or non-null asserted (!!.) calls are allowed on a nullable receiver of type '${descrever(t0)}'.`);
        }
      }
      const receptorParaExt = ehAnulavel(t0) && exts.some(x => x.receptor && ehAnulavel(x.receptor)) ? t0 : tNaoNulo;
      cands = [...cands, ...(exts.length ? exts : extsNaoNulo).map(a => ({ a, s: new Map<string, Tipo>() }))];
      if (!cands.length) {
        this.erro(alvo.posNome, alvo.posNome + alvo.nome.length, `unresolved reference '${alvo.nome}'.`);
        this.argsSemDestino(e, ctx);
        return DYN;
      }
      const r = this.escolher(cands.map(c => ({ a: c.a, s: this.comTiposEscritos(c.a, c.s, e, ctx) })), e.args, e.lambda, ctx, receptorParaExt, esperado, e.posAbre, fim, alvo.nome)!;
      if (this.privadaFora(r.a, ctx)) {
        this.erro(alvo.posNome, alvo.posNome + alvo.nome.length, `cannot access '${this.assinaturaNaTela(r.a)}': it is private in '/${r.a.classe ? nomeCurto(r.a.classe.qualificado) : ''}'.`);
      }
      this.conferirComposable(r.a, ctx, alvo.posNome, alvo.posNome + alvo.nome.length);
      this.conferirSuspensa(r.a, ctx, e, alvo.posNome, alvo.posNome + alvo.nome.length);
      this.res.set(e, { k: 'funcao', assin: r.a, via: { k: 'alvo' }, entregas: r.entregas, tipos: r.tipos });
      return alvo.seguro && ehAnulavel(t0) ? anulavel(r.ret) : r.ret;
    }
    /* Qualquer outra coisa chamada: o valor dela precisa ser função. */
    const t = this.expr(alvo, ctx);
    if (t.k === 'fun') return this.invocarValor(e, t, ctx);
    if (t.k !== 'dyn') this.erro(alvo.ini, alvo.fim, `expression '${this.arquivoAtual.fonte.slice(alvo.ini, alvo.fim)}' of type '${descrever(t)}' cannot be invoked as a function. Function 'invoke()' is not found.`);
    this.argsSemDestino(e, ctx);
    return DYN;
  }

  /** `viewModel<Contador>()`: os tipos escritos entre `<>` na chamada valem antes de qualquer inferência. */
  private comTiposEscritos(a: Assinatura, s: Map<string, Tipo>, e: Extract<Expr, { k: 'chamada' }>, ctx: Contexto): Map<string, Tipo> {
    if (!e.tipoArgs?.length || !a.tipoParams.length) return s;
    const r = new Map(s);
    a.tipoParams.forEach((tp, i) => { if (e.tipoArgs![i]) r.set(tp, this.tipo(e.tipoArgs![i], ctx)); });
    return r;
  }

  private argsSemDestino(e: Extract<Expr, { k: 'chamada' }>, ctx: Contexto) {
    for (const a of e.args) this.expr(a.e, ctx);
    if (e.lambda) this.funcaoAnonima(e.lambda as Extract<Expr, { k: 'lambda' }>, ctx, undefined);
  }

  private invocarValor(e: Extract<Expr, { k: 'chamada' }>, t: Extract<Tipo, { k: 'fun' }>, ctx: Contexto): Tipo {
    if (ehAnulavel(t)) {
      this.erro(e.alvo.ini, e.alvo.fim, `reference has a nullable type '${descrever(t)}', use explicit '?.invoke()' to make a function-like call instead.`);
    }
    const [{ a }] = this.funcsDe(anulavel(t, false), 'invoke');
    const r = this.aplicar(a, new Map(), e.args, e.lambda, ctx, undefined, undefined, e.posAbre, e.fim, 'invoke');
    if (t.composable) this.conferirComposable({ ...a, composable: true }, ctx, e.alvo.ini, e.alvo.fim);
    if (t.suspensa) this.conferirSuspensa({ ...a, suspensa: true }, ctx, e, e.alvo.ini, e.alvo.fim);
    this.res.set(e, { k: 'invocar' });
    return r.ret;
  }

  private chamadaPorNome(e: Extract<Expr, { k: 'chamada' }>, alvo: Extract<Expr, { k: 'nome' }>, ctx: Contexto, esperado: Tipo | undefined): Tipo {
    const nome = alvo.nome;
    /* Uma variável local que guarda uma função, ou uma função local. */
    const v = ctx.escopo.achar(nome);
    if (v) {
      if (v.funcao) {
        const r = this.aplicar(v.funcao, new Map(), e.args, e.lambda, ctx, undefined, esperado, e.posAbre, e.fim, nome);
        this.res.set(e, { k: 'funcaoLocal', assin: v.funcao, entregas: r.entregas });
        return r.ret;
      }
      const t = ctx.escopo.estreito(nome) ?? v.tipo;
      this.res.set(alvo, { k: 'local' });
      if (t.k === 'fun') return this.invocarValor(e, t, ctx);
      if (t.k !== 'dyn') this.erro(alvo.ini, alvo.fim, `expression '${nome}' of type '${descrever(t)}' cannot be invoked as a function. Function 'invoke()' is not found.`);
      this.argsSemDestino(e, ctx);
      return DYN;
    }
    /* Membro de um receptor implícito: o método da própria classe, `padding` dentro de `Modifier`. */
    for (let n = ctx.receptores.length - 1; n >= 0; n--) {
      const r = ctx.receptores[n];
      const membros = this.funcsDe(r, nome);
      const exts = (this.extensoes(r, nome, ctx.arquivo, false) as Assinatura[]).map(a => ({ a, s: new Map<string, Tipo>() }));
      const cands = [...membros, ...exts];
      if (cands.length) {
        const x = this.escolher(cands.map(c => ({ a: c.a, s: this.comTiposEscritos(c.a, c.s, e, ctx) })), e.args, e.lambda, ctx, r, esperado, e.posAbre, e.fim, nome)!;
        this.conferirComposable(x.a, ctx, alvo.ini, alvo.fim);
        this.conferirSuspensa(x.a, ctx, e, alvo.ini, alvo.fim);
        this.res.set(e, { k: 'funcao', assin: x.a, via: { k: 'implicito', nivel: n }, entregas: x.entregas, tipos: x.tipos });
        return x.ret;
      }
      const p = this.propDe(r, nome);
      if (p && p.tipo.k === 'fun') {
        this.res.set(alvo, { k: 'prop', prop: p.prop, via: { k: 'implicito', nivel: n } });
        return this.invocarValor(e, p.tipo, ctx);
      }
    }
    const tops = this.funcoesDeTopo(nome, ctx.arquivo).filter(a => !a.receptor);
    const c = this.acharClasse(nome, ctx);
    if (tops.length && !(c && !tops.length)) {
      const r = this.escolher(tops.map(a => ({ a, s: this.comTiposEscritos(a, new Map<string, Tipo>(), e, ctx) })), e.args, e.lambda, ctx, undefined, esperado, e.posAbre, e.fim, nome)!;
      if (this.privadaFora(r.a, ctx)) {
        this.erro(alvo.ini, alvo.fim, `cannot access '${this.assinaturaNaTela(r.a)}': it is private in file.`);
      }
      this.conferirComposable(r.a, ctx, alvo.ini, alvo.fim);
      this.conferirSuspensa(r.a, ctx, e, alvo.ini, alvo.fim);
      this.res.set(e, { k: 'funcao', assin: r.a, via: { k: 'nenhum' }, entregas: r.entregas, tipos: r.tipos });
      return r.ret;
    }
    if (c) return this.construir(e, c, ctx, esperado, alvo.ini);
    const p = this.propriedadePorNome(nome, ctx, alvo);
    if (p) {
      if (p.tipo.k === 'fun') return this.invocarValor(e, p.tipo, ctx);
      this.erro(alvo.ini, alvo.fim, `expression '${nome}' of type '${descrever(p.tipo)}' cannot be invoked as a function. Function 'invoke()' is not found.`);
      this.argsSemDestino(e, ctx);
      return DYN;
    }
    this.erro(alvo.ini, alvo.fim, `unresolved reference '${nome}'.`);
    this.argsSemDestino(e, ctx);
    return DYN;
  }

  private construir(e: Extract<Expr, { k: 'chamada' }>, c: InfoDeClasse, ctx: Contexto, esperado: Tipo | undefined, pos: number): Tipo {
    this.resolverClasse(c);
    if (c.abstrata) {
      this.erro(e.alvo.ini, e.fim, c.tipo === 'interface' ? `interface '${nomeCurto(c.qualificado)}' does not have constructors.` : 'cannot create an instance of an abstract class.');
      this.argsSemDestino(e, ctx);
      return cls(c.qualificado);
    }
    if (c.tipo === 'object' || c.tipo === 'enum' || !c.construtores.length) {
      this.erro(pos, e.alvo.fim, `expression '${nomeCurto(c.qualificado)}' of type '${descrever(cls(c.qualificado))}' cannot be invoked as a function. Function 'invoke()' is not found.`);
      this.argsSemDestino(e, ctx);
      return DYN;
    }
    const s = new Map<string, Tipo>();
    if (e.tipoArgs) c.tipoParams.forEach((p, i) => e.tipoArgs![i] && s.set(p, this.tipo(e.tipoArgs![i], ctx)));
    const r = this.escolher(c.construtores.map(a => ({ a, s })), e.args, e.lambda, ctx, undefined, esperado, e.posAbre, e.fim, nomeCurto(c.qualificado))!;
    this.res.set(e, { k: 'construtor', classe: c, assin: r.a, entregas: r.entregas });
    return r.ret;
  }

  /**
   * A regra do Compose: função `@Composable` só se chama de dentro de outra.
   * O `onClick` de um botão não é `@Composable`, e um `Text(...)` escrito
   * dentro dele não aparece na tela — o compilador recusa antes.
   */
  /**
   * A regra das corrotinas: função `suspend` só se chama de outra, ou de
   * dentro de uma corrotina (`launch`, `LaunchedEffect`). O `onClick`
   * de um botão não é corrotina — é por isso que existe o `scope.launch`.
   */
  private conferirSuspensa(a: Assinatura, ctx: Contexto, e: Expr, ini: number, fim: number) {
    if (!a.suspensa) return;
    this.suspensoes.add(e);
    if (!ctx.funcao.suspensa) {
      this.erro(ini, fim, `suspend function '${a.nome === 'invoke' ? 'invoke' : 'suspend ' + this.assinaturaNaTela(a)}' should be called only from a coroutine or another suspend function.`);
    } else if (ctx.funcao.emLinha) {
      this.erro(ini, fim, 'O simulador de Kotlin não pausa uma corrotina dentro de forEach, let ou de outra função anônima colada no lugar. Escreva com um for, ou chame antes, fora dela.');
    }
  }

  private conferirComposable(a: Assinatura, ctx: Contexto, ini: number, fim: number) {
    if (a.composable && !ctx.funcao.composable) {
      this.erro(ini, fim, '@Composable invocations can only happen from the context of a @Composable function');
    }
  }

  /* ── Operadores ────────────────────────────────────────────────────── */

  private binario(e: Extract<Expr, { k: 'binario' }>, ctx: Contexto): Tipo {
    const op = e.op;
    if (op === '==' || op === '!=' || op === '===' || op === '!==') {
      const a = this.expr(e.a, ctx);
      const b = this.expr(e.b, ctx);
      if (a.k === 'cls' && b.k === 'cls' && !this.cabe(a, anulavel(b)) && !this.cabe(b, anulavel(a)) && !a.nome.startsWith('<')
        && !(a.nome === 'kotlin.Nothing' || b.nome === 'kotlin.Nothing')) {
        const ia = this.classes.get(a.nome);
        const ib = this.classes.get(b.nome);
        if (ia && ib && ia.tipo !== 'interface' && ib.tipo !== 'interface') {
          this.erro(e.ini, e.fim, `operator '${op}' cannot be applied to '${descrever(a)}' and '${descrever(b)}'.`);
        }
      }
      return BOOL;
    }
    if (['to', 'until', 'downTo', 'step', 'and', 'or', 'xor', 'shl', 'shr', 'ushr', 'zip'].includes(op) || /^[a-z]/.test(op)) {
      if (['and', 'or', 'xor'].includes(op)) {
        const a = this.expr(e.a, ctx);
        this.expr(e.b, ctx);
        return a.k === 'cls' && a.nome === 'kotlin.Boolean' ? BOOL : INT;
      }
      return this.infixa(e, ctx);
    }
    const a = this.expr(e.a, ctx);
    const b = this.expr(e.b, ctx);
    if (op === '..' || op === '..<') {
      if (a.k === 'cls' && a.nome === 'kotlin.Char') return cls('kotlin.ranges.CharRange');
      if (a.k === 'cls' && a.nome === 'kotlin.Long') return cls('kotlin.ranges.LongRange');
      return cls('kotlin.ranges.IntRange');
    }
    if (op === '<' || op === '>' || op === '<=' || op === '>=') {
      if (ehAnulavel(a)) this.erro(e.posOp, e.posOp + op.length, `operator call is prohibited on a nullable receiver of type '${descrever(a)}'. Use '?.'-qualified call instead.`);
      else if (ehNumerico(a) && ehNumerico(b)) return BOOL;
      else if (a.k === 'cls' && b.k === 'cls' && a.nome !== b.nome && !(ehNumerico(a) && ehNumerico(b))) {
        const cmp = this.comoMae(a, 'kotlin.Comparable');
        if (cmp && !this.cabe(b, cmp.args[0] ?? DYN)) {
          this.erro(e.b.ini, e.b.fim, `argument type mismatch: actual type is '${descrever(b)}', but '${descrever(cmp.args[0] ?? DYN)}' was expected.`);
        }
      }
      return BOOL;
    }
    return this.aritmetica(op, a, b, e.posOp, e.b);
  }

  private aritmetica(op: string, a: Tipo, b: Tipo, posOp: number, eb: Expr): Tipo {
    if (a.k === 'dyn' || b.k === 'dyn') return a.k === 'cls' && a.nome === 'kotlin.String' ? STRING : DYN;
    if (ehAnulavel(a)) {
      this.erro(posOp, posOp + op.length, `operator call is prohibited on a nullable receiver of type '${descrever(a)}'. Use '?.'-qualified call instead.`);
      return DYN;
    }
    if (a.k === 'cls' && a.nome === 'kotlin.String' && op === '+') return STRING;
    if (a.k === 'cls' && a.nome === 'kotlin.Char') {
      if (op === '+' && b.k === 'cls' && b.nome === 'kotlin.Int') return CHAR;
      if (op === '-' && b.k === 'cls' && b.nome === 'kotlin.Int') return CHAR;
      if (op === '-' && b.k === 'cls' && b.nome === 'kotlin.Char') return INT;
    }
    if (ehNumerico(a) && ehNumerico(b) && a.k === 'cls' && b.k === 'cls') return cls(maiorNumerico(a.nome, b.nome));
    if (a.k === 'cls' && (op === '+' || op === '-')) {
      const col = this.comoMae(a, 'kotlin.collections.Collection') ?? this.comoMae(a, 'kotlin.collections.Iterable');
      if (col) return cls('kotlin.collections.List', [col.args[0] ?? DYN]);
    }
    if (ehNumerico(a) && b.k === 'cls') {
      const nomes: Record<string, string> = { '+': 'plus', '-': 'minus', '*': 'times', '/': 'div', '%': 'rem' };
      const alt = a.k === 'cls' && a.nome === 'kotlin.Int'
        ? ['fun plus(other: Int): Int', 'fun plus(other: Byte): Int', 'fun plus(other: Double): Double', 'fun plus(other: Float): Float', 'fun plus(other: Long): Long', 'fun plus(other: Short): Int']
        : [];
      void alt;
      this.erro(posOp, eb.fim, `none of the following candidates is applicable:\n${this.candidatosNumericos(nomes[op] ?? op, a)}`);
      return DYN;
    }
    if (a.k === 'cls') {
      this.erro(posOp, posOp + op.length, `unresolved reference. None of the following candidates is applicable because of a receiver type mismatch.`);
    }
    return DYN;
  }

  private candidatosNumericos(op: string, a: Tipo): string {
    const r = (x: string) => (a.k === 'cls' && a.nome === 'kotlin.Double') ? 'Double' : (a.k === 'cls' && a.nome === 'kotlin.Float' && x !== 'Double') ? 'Float' : (a.k === 'cls' && a.nome === 'kotlin.Long' && ['Int', 'Byte', 'Short', 'Long'].includes(x)) ? 'Long' : x === 'Byte' || x === 'Short' ? 'Int' : x;
    return ['Int', 'Byte', 'Double', 'Float', 'Long', 'Short'].map(x => `fun ${op}(other: ${x}): ${r(x)}`).join('\n');
  }

  /** `a to b`, `1 until 10`: a chamada infixa é uma chamada de extensão. */
  private infixa(e: Extract<Expr, { k: 'binario' }>, ctx: Contexto): Tipo {
    const a = this.expr(e.a, ctx);
    const cands = [...this.funcsDe(anulavel(a, false), e.op), ...(this.extensoes(a, e.op, ctx.arquivo, false) as Assinatura[]).map(x => ({ a: x, s: new Map<string, Tipo>() }))];
    if (!cands.length) {
      this.expr(e.b, ctx);
      if (a.k !== 'dyn') this.erro(e.posOp, e.posOp + e.op.length, `unresolved reference '${e.op}'.`);
      return DYN;
    }
    const r = this.escolher(cands, [{ e: e.b, ini: e.b.ini, fim: e.b.fim }], undefined, ctx, a, undefined, e.posOp, e.fim, e.op)!;
    this.res.set(e, { k: 'funcao', assin: r.a, via: { k: 'alvo' }, entregas: r.entregas, tipos: r.tipos });
    return r.ret;
  }
}

export { NUMERICOS, ANY_N };
