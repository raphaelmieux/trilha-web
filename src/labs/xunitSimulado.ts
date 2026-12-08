import { compilarCsharp, ordenarProblemas, problemaNoTerminal, type PastaCs } from './csharpSimulado';
import { Executor, Falha, ExcecaoCs, Objeto, Funcao, Tarefa, Colecao, Dicio, type OpcoesDoExecutor } from './csharpExecucao';
import type { InfoDeTipo, MetodoInfo } from './csharpAnalisador';
import type { Atributo, Expr } from './csharpSintaxe';
import { type Tipo, nom, semAnul, DYN } from './csharpTipos';
import { Dec, Car } from './csharpValores';
import type { Nativo } from './csharpNativos';
import type { Valor } from './csharpObjetos';
import { BIBLIOTECAS_ASPNET, USINGS_IMPLICITOS_DA_WEB } from './bibliotecasAspNet';
import { BIBLIOTECA_XUNIT, USINGS_IMPLICITOS_DE_TESTES } from './bibliotecaXunit';

/**
 * O `dotnet test` da CC-BE002: os dois projetos da pasta compilados juntos,
 * os testes do `Clube.Testes` achados pelos atributos, cada um rodado num
 * objeto novo, e o terminal escrito como o do .NET 8 com o xUnit 2.4.2 que
 * o `dotnet new xunit` instala.
 *
 * ── Dois projetos ────────────────────────────────────────────────────────
 * `Clube/` é a API e `Clube.Testes/` são os testes, cada um com os seus
 * `using` implícitos. O que não é `public` num não se vê no outro, e é o
 * primeiro tropeço de quem escreve o primeiro teste: `class Conta` sem
 * `public` é `internal`, e o teste não compila.
 *
 * ── A ordem ──────────────────────────────────────────────────────────────
 * O xUnit roda os testes de uma classe na ordem de um hash do nome de cada
 * um, e não na do arquivo. Aqui eles rodam na ordem do arquivo, que é o que
 * se lê, e a comparação com o `dotnet test` de verdade não olha para a ordem.
 *
 * ── As mensagens ─────────────────────────────────────────────────────────
 * São as do xUnit 2.4.2, em inglês, porque ele não é traduzido: o
 * `Assert.Equal` de texto aponta a primeira letra diferente com ↓ e ↑, o de
 * lista aponta o primeiro item, e o número sai na cultura do computador —
 * `10,5`, e o `double` com dezessete algarismos, que é como `0,1 + 0,2`
 * aparece `0,30000000000000004`. O que o runner escreve em volta é o do
 * `dotnet test` em português.
 */

export const PASTA_DA_SOLUCAO = '/home/desbravador/Clube';

/** O que fica no terminal antes da execução, e que a comparação com o .NET de verdade não lê. */
const INICIO_DO_TESTE = 'Execução de teste para';

export interface TesteRodado {
  /** Como o xUnit o nomeia: `Clube.Testes.ContaTestes.Soma(a: 2, b: 2, esperado: 5)`. */
  nome: string;
  classe: string;
  metodo: string;
  estado: 'aprovado' | 'falhou' | 'ignorado';
  /** A mensagem e a pilha, como o `dotnet test` as escreve. */
  mensagem?: string;
  pilha?: string[];
}

export interface ResultadoDosTestes {
  compilou: boolean;
  erros: string[];
  avisos: string[];
  testes: TesteRodado[];
  /** O terminal inteiro, como a pessoa o vê. */
  terminal: string;
}

/** A parte do terminal que a comparação com o .NET de verdade lê: da execução em diante. */
export function parteDoTeste(terminal: string): string {
  const i = terminal.indexOf(INICIO_DO_TESTE);
  return i >= 0 ? terminal.slice(i) : terminal;
}

/* ────────────────────────────────────────────────────────────────────────
   O formato dos valores, como o xUnit os escreve
   ──────────────────────────────────────────────────────────────────────── */

/** O `double` em "G17", na cultura do computador: o xUnit mostra todos os algarismos. */
function g17(x: number, float = false): string {
  if (Number.isNaN(x)) return 'NaN';
  if (!Number.isFinite(x)) return x > 0 ? '∞' : '-∞';
  if (x === 0) return '0';
  const prec = float ? 9 : 17;
  const [mant, e] = Math.abs(x).toExponential(prec - 1).split('e');
  const exp = Number(e);
  const digitos = mant.replace('.', '').replace(/0+$/, '') || '0';
  let s: string;
  if (exp >= prec || exp < -5) {
    s = `${digitos[0]}${digitos.length > 1 ? `,${digitos.slice(1)}` : ''}E${exp < 0 ? '-' : '+'}${String(Math.abs(exp)).padStart(2, '0')}`;
  } else if (exp >= 0) {
    s = digitos.length <= exp + 1 ? digitos.padEnd(exp + 1, '0') : `${digitos.slice(0, exp + 1)},${digitos.slice(exp + 1)}`;
  } else {
    s = `0,${'0'.repeat(-exp - 1)}${digitos}`;
  }
  return (x < 0 ? '-' : '') + s;
}

class Formatador {
  constructor(private ex: Executor) {}

  nomeCurto(t: Tipo): string {
    const s = semAnul(t);
    if (s.k === 'vetor') return `${this.nomeCurto(s.t)}[]`;
    if (s.k !== 'nom') return 'Object';
    const longo = this.ex.nomeDotnet(nom(s.nome));
    const base = longo.slice(longo.lastIndexOf('.') + 1).replace(/`\d+$/, '');
    return s.args.length ? `${base}<${s.args.map(a => this.nomeCurto(a)).join(', ')}>` : base;
  }

  tipoDaColecao(v: Colecao): string {
    if (v.tipo === 'Array') return `${this.nomeCurto(v.elem)}[]`;
    return `${v.tipo}<${this.nomeCurto(v.elem)}>`;
  }

  /** Um número, como o xUnit o escreve: o `double` em G17, o resto pelo `ToString()`. */
  numero(v: Valor, t?: Tipo): string {
    const s = t ? semAnul(t) : undefined;
    const nome = s?.k === 'nom' ? s.nome : '';
    if (typeof v === 'number' && (nome === 'double' || nome === 'float')) return g17(v, nome === 'float');
    return this.ex.texto(v, t);
  }

  /** O `ArgumentFormatter` do xUnit: texto entre aspas, lista entre colchetes, nada como `(null)`. */
  formatar(v: Valor, t?: Tipo, profundidade = 0): string {
    if (v === null || v === undefined) return '(null)';
    if (typeof v === 'string') return `"${v}"`;
    if (v instanceof Car) return `'${v.toString()}'`;
    if (typeof v === 'number' || v instanceof Dec) return this.numero(v, t);
    if (typeof v === 'boolean') return v ? 'True' : 'False';
    if (v instanceof Colecao || v instanceof Dicio) return this.lista(v, profundidade);
    if (v instanceof Objeto && profundidade < 3) {
      const m = this.ex.acharVirtual(v.tipo, 'ToString', 0);
      if ((m && !m.dono?.biblioteca) || v.tipo.tipo === 'record' || v.tipo.tipo === 'record struct') return this.ex.texto(v);
      if (this.ex.ehExcecao(v.tipo)) return this.ex.texto(v);
      const props = [...v.tipo.membros.values()].filter(x => x.acesso === 'public' && !x.estatico).sort((a, b) => (a.nome < b.nome ? -1 : 1));
      if (!props.length) return `${v.tipo.nome} { }`;
      return `${v.tipo.nome} { ${props.map(p => `${p.nome} = ${this.formatar(this.ex.lerMembro(v, p), p.tipo, profundidade + 1)}`).join(', ')} }`;
    }
    return this.ex.texto(v, t);
  }

  itens(v: Valor): Valor[] {
    return this.ex.enumerar(v);
  }

  elemDe(v: Valor): Tipo | undefined {
    return v instanceof Colecao ? v.elem : undefined;
  }

  /** `[1, 2, 3]`, e depois do quinto, `···`. */
  lista(v: Valor, profundidade = 0): string {
    const itens = this.itens(v);
    const el = this.elemDe(v);
    const partes = itens.slice(0, 5).map(x => this.formatar(x, el, profundidade + 1));
    if (itens.length > 5) partes.push('···');
    return `[${partes.join(', ')}]`;
  }
}

/* ────────────────────────────────────────────────────────────────────────
   As falhas do Assert
   ──────────────────────────────────────────────────────────────────────── */

/**
 * Aponta a posição: o `ShortenAndEncode` do xUnit 2.4.2, vinte letras antes
 * e quarenta depois, com `···` onde cortou e as quebras escritas como `\n`.
 */
function encurtar(valor: string, posicao: number, ponteiro: string): [string, string] {
  const inicio = Math.max(posicao - 20, 0);
  const fim = Math.min(posicao + 41, valor.length);
  let texto = '';
  let marca = '';
  if (inicio > 0) { texto += '···'; marca += '   '; }
  const escapes: Record<string, string> = { '\r': '\\r', '\n': '\\n', '\t': '\\t', '\0': '\\0' };
  for (let i = inicio; i < fim; i++) {
    const c = valor[i];
    const escrito = escapes[c] ?? c;
    if (i === posicao) marca += `${ponteiro} (pos ${posicao})`;
    else marca += ' '.repeat(escrito.length);
    texto += escrito;
  }
  if (valor.length === posicao) marca += `${ponteiro} (pos ${posicao})`;
  if (fim < valor.length) texto += '···';
  return [texto, marca.trimEnd()];
}

function diferencaDeTexto(esperado: string, atual: string): string {
  let i = 0;
  while (i < esperado.length && i < atual.length && esperado[i] === atual[i]) i++;
  const [e, me] = encurtar(esperado, i, '↓');
  const [a, ma] = encurtar(atual, i, '↑');
  return `Assert.Equal() Failure\n          ${me}\nExpected: ${e}\nActual:   ${a}\n          ${ma}`;
}

/* ────────────────────────────────────────────────────────────────────────
   O runner
   ──────────────────────────────────────────────────────────────────────── */

/** Os `using` de cada projeto: o `Clube` é web, o `Clube.Testes` é de console mais o `GlobalUsings.cs`. */
function usingsDoArquivo(arquivo: string): string[] {
  return arquivo.startsWith('Clube.Testes/') ? USINGS_IMPLICITOS_DE_TESTES : USINGS_IMPLICITOS_DA_WEB;
}

interface Achado { info: InfoDeTipo; m: MetodoInfo; casos: (Expr[] | null)[]; pular: string | null }

export class Testes {
  ex: Executor;
  fmt: Formatador;
  constructor(ex: Executor) {
    this.ex = ex;
    this.fmt = new Formatador(ex);
  }

  /** A falha do xUnit: um `XunitException` com a mensagem pronta, e sem o tipo na frente. */
  falha(mensagem: string): never {
    const obj = this.ex.criarExcecao('XunitException', mensagem);
    obj.campos.set('$xunit', true);
    throw this.ex.excecao(obj);
  }

  /** Roda o código do `Assert.Throws`, e devolve a exceção com a pilha cortada onde o xUnit a pegou. */
  pegar(f: Funcao): Objeto | null {
    const fundo = this.ex.pilha.length;
    /*
     * A lambda é um método que o compilador escreve, e ela aparece na pilha:
     * `<ExcecaoErrada>b__0()`, na linha em que foi escrita. O executor não
     * empilha lambda nenhuma; aqui ela entra, para a pilha do xUnit ter a
     * linha do teste.
     */
    const lam = f.lambda;
    const topo = this.ex.pilha[fundo - 1];
    if (lam && topo) {
      const metodo = /\.([^.(]+)\(/.exec(topo.nome)?.[1] ?? 'Teste';
      const classe = topo.nome.slice(0, topo.nome.lastIndexOf(`.${metodo}(`));
      this.ex.pilha.push({ nome: `${classe}.<>c__DisplayClass0_0.<${metodo}>b__0()`, arquivo: topo.arquivo, ini: lam.ini });
    }
    try {
      const r = f.chamar([]);
      if (r instanceof Tarefa && r.erro) throw r.erro;
      return null;
    } catch (e) {
      if (!(e instanceof ExcecaoCs)) throw e;
      if (e.obj.pilha) e.obj.pilha = e.obj.pilha.slice(0, Math.max(0, e.obj.pilha.length - fundo));
      return e.obj;
    } finally {
      this.ex.pilha.length = fundo;
    }
  }

  lancados(tipo: InfoDeTipo, obj: Objeto | null): Objeto {
    if (!obj) this.falha(`Assert.Throws() Failure\nExpected: typeof(${tipo.nomeCompleto})\nActual:   (No exception was thrown)`);
    if (obj.tipo !== tipo) {
      const msg = `Assert.Throws() Failure\nExpected: typeof(${tipo.nomeCompleto})\nActual:   typeof(${obj.tipo.nomeCompleto}): ${this.ex.mensagemDe(obj)}`;
      const falha = this.ex.criarExcecao('XunitException', msg);
      falha.campos.set('$xunit', true);
      falha.campos.set('InnerException', obj);
      /* O xUnit escreve a pilha da exceção de dentro, e de novo depois do "Inner Stack Trace". */
      falha.pilha = [...(obj.pilha ?? []), '----- Inner Stack Trace -----', ...(obj.pilha ?? [])];
      throw new ExcecaoCs(falha);
    }
    return obj;
  }

  igual(e: Valor, a: Valor, t?: Tipo): boolean {
    if ((e instanceof Colecao || e instanceof Dicio) && (a instanceof Colecao || a instanceof Dicio)) {
      const xs = this.fmt.itens(e);
      const ys = this.fmt.itens(a);
      return xs.length === ys.length && xs.every((x, i) => this.igual(x, ys[i]));
    }
    void t;
    return this.ex.iguais(e, a);
  }

  nativos(): Record<string, Nativo> {
    const fmt = this.fmt;
    const tipoDoArg = (info: { tipos: (Tipo | undefined)[] }, i: number) => info.tipos[i];
    return {
      'XunitException..ctor': () => undefined,
      'Assert.Equal': (_ex, _e, a, info) => {
        const [esperado, atual] = a;
        if (a.length === 3) {
          const casas = a[2] as number;
          const arred = (v: Valor) => (v instanceof Dec ? v.arredondado(casas, 'par') : Number((v as number).toFixed(casas)));
          const re = arred(esperado);
          const ra = arred(atual);
          if (this.ex.iguais(re, ra)) return undefined;
          const t = tipoDoArg(info, 0);
          this.falha(`Assert.Equal() Failure\nExpected: ${fmt.numero(re, t)} (rounded from ${fmt.numero(esperado, t)})\nActual:   ${fmt.numero(ra, t)} (rounded from ${fmt.numero(atual, t)})`);
        }
        /* O texto vai para a sobrecarga dele mesmo quando um dos lados é `null`, como no C#. */
        const ehTexto = (v: Valor) => typeof v === 'string' || v === null || v === undefined;
        const tDoTexto = info.m && info.m.genericos.length === 0 && !info.m.params.some(p => p.nome === 'precision');
        if (tDoTexto || (ehTexto(esperado) && ehTexto(atual) && (typeof esperado === 'string' || typeof atual === 'string'))) {
          if (esperado === atual) return undefined;
          if (esperado === null || atual === null || esperado === undefined || atual === undefined) {
            this.falha(`Assert.Equal() Failure\nExpected: ${esperado ?? '(null)'}\nActual:   ${atual ?? '(null)'}`);
          }
          this.falha(diferencaDeTexto(esperado as string, atual as string));
        }
        const t = info.genericos?.get('T');
        if (this.igual(esperado, atual, t)) return undefined;
        if ((esperado instanceof Colecao || esperado instanceof Dicio) && (atual instanceof Colecao || atual instanceof Dicio)) {
          const xs = fmt.itens(esperado);
          const ys = fmt.itens(atual);
          let i = 0;
          while (i < xs.length && i < ys.length && this.igual(xs[i], ys[i])) i++;
          const pos = (lista: Valor[], el: Tipo | undefined) => {
            let c = 1;
            for (let k = 0; k < i && k < 5; k++) c += fmt.formatar(lista[k], el).length + 2;
            return c;
          };
          const fe = fmt.lista(esperado);
          const fa = fmt.lista(atual);
          const me = `${' '.repeat(pos(xs, fmt.elemDe(esperado)))}↓ (pos ${i})`;
          const ma = `${' '.repeat(pos(ys, fmt.elemDe(atual)))}↑ (pos ${i})`;
          this.falha(`Assert.Equal() Failure\n          ${me}\nExpected: ${fe}\nActual:   ${fa}\n          ${ma}`);
        }
        this.falha(`Assert.Equal() Failure\nExpected: ${fmt.formatar(esperado, t)}\nActual:   ${fmt.formatar(atual, t)}`);
      },
      'Assert.NotEqual': (_ex, _e, a, info) => {
        const t = info.genericos?.get('T');
        if (!this.igual(a[0], a[1], t)) return undefined;
        this.falha(`Assert.NotEqual() Failure\nExpected: Not ${fmt.formatar(a[0], t)}\nActual:   ${fmt.formatar(a[1], t)}`);
      },
      'Assert.True': (_ex, _e, a) => {
        if (a[0] === true) return undefined;
        this.falha(`${(a[1] as string | null | undefined) ?? 'Assert.True() Failure'}\nExpected: True\nActual:   ${a[0] === null ? '(null)' : 'False'}`);
      },
      'Assert.False': (_ex, _e, a) => {
        if (a[0] === false) return undefined;
        this.falha(`${(a[1] as string | null | undefined) ?? 'Assert.False() Failure'}\nExpected: False\nActual:   ${a[0] === null ? '(null)' : 'True'}`);
      },
      'Assert.Null': (_ex, _e, a) => {
        if (a[0] === null || a[0] === undefined) return undefined;
        this.falha(`Assert.Null() Failure\nExpected: (null)\nActual:   ${this.ex.texto(a[0])}`);
      },
      'Assert.NotNull': (_ex, _e, a) => {
        if (a[0] !== null && a[0] !== undefined) return undefined;
        this.falha('Assert.NotNull() Failure');
      },
      'Assert.Empty': (_ex, _e, a) => {
        if (!fmt.itens(a[0]).length) return undefined;
        this.falha(`Assert.Empty() Failure\nExpected: <empty>\nActual:   ${fmt.lista(a[0])}`);
      },
      'Assert.NotEmpty': (_ex, _e, a) => {
        if (fmt.itens(a[0]).length) return undefined;
        this.falha('Assert.NotEmpty() Failure');
      },
      'Assert.Contains': (_ex, _e, a, info) => {
        if (typeof a[1] === 'string' || (a[1] === null && typeof a[0] === 'string')) {
          if (typeof a[1] === 'string' && a[1].includes(a[0] as string)) return undefined;
          this.falha(`Assert.Contains() Failure\nNot found: ${a[0]}\nIn value:  ${a[1] ?? '(null)'}`);
        }
        const t = info.genericos?.get('T');
        if (fmt.itens(a[1]).some(x => this.igual(x, a[0], t))) return undefined;
        const v = a[1];
        const tipo = v instanceof Colecao ? `${fmt.tipoDaColecao(v)} ` : '';
        this.falha(`Assert.Contains() Failure\nNot found: ${fmt.formatar(a[0], t)}\nIn value:  ${tipo}${fmt.lista(v)}`);
      },
      'Assert.DoesNotContain': (_ex, _e, a, info) => {
        if (typeof a[1] === 'string' || (a[1] === null && typeof a[0] === 'string')) {
          if (typeof a[1] !== 'string' || !a[1].includes(a[0] as string)) return undefined;
          this.falha(`Assert.DoesNotContain() Failure\nFound:    ${a[0]}\nIn value: ${a[1]}`);
        }
        const t = info.genericos?.get('T');
        if (!fmt.itens(a[1]).some(x => this.igual(x, a[0], t))) return undefined;
        const v = a[1];
        const tipo = v instanceof Colecao ? `${fmt.tipoDaColecao(v)} ` : '';
        this.falha(`Assert.DoesNotContain() Failure\nFound:    ${fmt.formatar(a[0], t)}\nIn value: ${tipo}${fmt.lista(v)}`);
      },
      'Assert.Single': (_ex, _e, a) => {
        const itens = fmt.itens(a[0]);
        if (itens.length === 1) return itens[0];
        if (!itens.length) this.falha('The collection was expected to contain a single element, but it was empty.');
        this.falha(`The collection was expected to contain a single element, but it contained ${itens.length} elements.`);
      },
      'Assert.IsType': (_ex, _e, a, info) => {
        const t = info.genericos?.get('T') ?? DYN;
        const esperado = this.ex.nomeDotnet(t);
        if (a[0] === null || a[0] === undefined) this.falha(`Assert.IsType() Failure\nExpected: ${esperado}\nActual:   (null)`);
        const atual = this.ex.nomeEmTempoDeExecucao(a[0]);
        if (atual === esperado) return a[0];
        this.falha(`Assert.IsType() Failure\nExpected: ${esperado}\nActual:   ${atual}`);
      },
      'Assert.InRange': (_ex, _e, a, info) => {
        const t = info.genericos?.get('T');
        const c = (x: Valor, y: Valor) => this.ex.comparar(x, y);
        if (c(a[0], a[1]) >= 0 && c(a[0], a[2]) <= 0) return undefined;
        this.falha(`Assert.InRange() Failure\nRange:  (${fmt.formatar(a[1], t)} - ${fmt.formatar(a[2], t)})\nActual: ${fmt.formatar(a[0], t)}`);
      },
      'Assert.Same': (_ex, _e, a) => {
        if (a[0] === a[1]) return undefined;
        this.falha(`Assert.Same() Failure\nExpected: ${fmt.formatar(a[0])}\nActual:   ${fmt.formatar(a[1])}`);
      },
      'Assert.Throws': (_ex, _e, a, info) => {
        const t = semAnul(info.genericos?.get('T') ?? DYN);
        const tipo = t.k === 'nom' ? this.ex.analise.tipos.get(t.nome) : undefined;
        if (!tipo) throw new Falha('o Assert.Throws deste tipo');
        return this.lancados(tipo, this.pegar(a[0] as Funcao));
      },
      'Assert.ThrowsAsync': (_ex, _e, a, info) => {
        const t = semAnul(info.genericos?.get('T') ?? DYN);
        const tipo = t.k === 'nom' ? this.ex.analise.tipos.get(t.nome) : undefined;
        if (!tipo) throw new Falha('o Assert.ThrowsAsync deste tipo');
        try {
          return new Tarefa(this.lancados(tipo, this.pegar(a[0] as Funcao)), null, info.ret ?? DYN);
        } catch (e) {
          if (e instanceof ExcecaoCs) return new Tarefa(null, e, info.ret ?? DYN);
          throw e;
        }
      },
    };
  }

  /* ── Achar e rodar ── */

  atributo(lista: Atributo[], nomes: string[]): Atributo | undefined {
    return lista.find(a => nomes.includes(a.nome.replace(/^Xunit\./, '').replace(/Attribute$/, '')));
  }

  /** O valor de um argumento com nome no atributo: `[Fact(Skip = "ainda não")]`. */
  nomeado(a: Atributo | undefined, nome: string): string | null {
    for (const arg of a?.args ?? []) {
      const e = arg.e;
      if (e.k === 'atrib' && e.alvo.k === 'nome' && e.alvo.nome === nome && e.e.k === 'texto') return e.e.v;
    }
    return null;
  }

  achar(arquivos: string[]): Achado[] {
    const achados: Achado[] = [];
    for (const info of this.ex.analise.tipos.values()) {
      if (info.biblioteca || !info.decl || !arquivos.includes(info.arquivo)) continue;
      if (info.tipo !== 'class' || info.abstrato) continue;
      /* O xUnit só acha o teste de classe pública. */
      if (!info.decl.mods.includes('public')) continue;
      for (const ms of info.metodos.values()) {
        for (const m of ms) {
          if (!m.decl || m.acesso !== 'public') continue;
          const fato = this.atributo(m.decl.atributos, ['Fact']);
          const teoria = this.atributo(m.decl.atributos, ['Theory']);
          if (!fato && !teoria) continue;
          const pular = this.nomeado(fato ?? teoria, 'Skip');
          const casos: (Expr[] | null)[] = [];
          if (teoria) {
            for (const d of m.decl.atributos) if (d.nome.replace(/Attribute$/, '') === 'InlineData') casos.push(d.args.map(x => x.e));
          } else casos.push(null);
          achados.push({ info, m, casos, pular });
        }
      }
    }
    /* A ordem do arquivo: a classe pela posição dela, o método pela dele. */
    achados.sort((a, b) => a.info.arquivo.localeCompare(b.info.arquivo) || (a.info.decl!.ini - b.info.decl!.ini) || (a.m.decl!.ini - b.m.decl!.ini));
    return achados;
  }

  /** O valor do `InlineData` convertido para o parâmetro: o `10` que vai para um `decimal`. */
  converter(v: Valor, t: Tipo): Valor {
    const s = semAnul(t);
    if (s.k === 'nom' && s.nome === 'decimal' && typeof v === 'number') return Dec.de(v);
    if (s.k === 'nom' && (s.nome === 'double' || s.nome === 'float') && v instanceof Dec) return v.numero;
    return v;
  }

  nomeDoCaso(a: Achado, args: Valor[] | null): string {
    const base = `${a.info.nomeCompleto}.${a.m.nome}`;
    if (!args) return base;
    return `${base}(${a.m.params.map((p, i) => `${p.nome}: ${this.fmt.formatar(args[i], p.tipo)}`).join(', ')})`;
  }

  rodar(a: Achado, args: Valor[]): { ok: true } | { ok: false; obj: Objeto } {
    const ctor = a.info.construtores.find(c => c.params.length === 0);
    try {
      let este: Valor = null;
      if (!a.m.estatico) {
        if (!ctor && a.info.construtores.length) throw new Falha('a classe de teste com construtor que recebe argumentos');
        este = this.ex.construir(a.info, [], ctor ?? a.info.construtores[0], []);
      }
      const r = this.ex.chamarMetodo(a.m, este, args, a.info);
      if (r instanceof Tarefa && r.erro) throw r.erro;
      return { ok: true };
    } catch (e) {
      if (e instanceof ExcecaoCs) return { ok: false, obj: e.obj };
      throw e;
    }
  }

  /** A mensagem da falha como o `dotnet test` a escreve: a do xUnit sozinha, a de outra exceção com o tipo na frente. */
  mensagemDaFalha(obj: Objeto): string {
    if (obj.campos.get('$xunit') === true) {
      const inner = obj.campos.get('InnerException');
      const msg = this.ex.mensagemDe(obj);
      return inner instanceof Objeto ? `${msg}\n---- ${inner.tipo.nomeCompleto} : ${this.ex.mensagemDe(inner)}` : msg;
    }
    let s = `${obj.tipo.nomeCompleto} : ${this.ex.mensagemDe(obj)}`;
    let inner = obj.campos.get('InnerException');
    while (inner instanceof Objeto) {
      s += `\n---- ${inner.tipo.nomeCompleto} : ${this.ex.mensagemDe(inner)}`;
      inner = inner.campos.get('InnerException');
    }
    return s;
  }
}

export interface OpcoesDosTestes {
  agora?: OpcoesDoExecutor['agora'];
  passos?: number;
}

/** O `dotnet test`, rodado no `Clube.Testes`. */
export function rodarTestes(pasta: PastaCs, opcoes: OpcoesDosTestes = {}): ResultadoDosTestes {
  const leitura = compilarCsharp(pasta, {
    bibliotecas: { ...BIBLIOTECAS_ASPNET, ...BIBLIOTECA_XUNIT }, usings: usingsDoArquivo, principal: 'Clube/Program.cs',
  });
  const avisos = ordenarProblemas(leitura.avisos).map(p => problemaNoTerminal(p, pasta, 'warning'));
  const restaurar = '  Determining projects to restore...\n  All projects are up-to-date for restore.\n';
  if (leitura.problemas.length || !leitura.analise) {
    const erros = ordenarProblemas(leitura.problemas).map(p => problemaNoTerminal(p, pasta));
    return { compilou: false, erros, avisos, testes: [], terminal: `${restaurar}${[...avisos, ...erros].join('\n')}\n` };
  }
  const nativos: Record<string, Nativo> = {};
  const ex = new Executor(leitura.analise, leitura.arquivos, { agora: opcoes.agora, pasta: PASTA_DA_SOLUCAO, passos: opcoes.passos ?? 2_000_000, nativos });
  const t = new Testes(ex);
  Object.assign(nativos, t.nativos());
  const arquivosDeTeste = Object.keys(pasta).filter(k => k.startsWith('Clube.Testes/') && k.endsWith('.cs'));
  const dll = `${PASTA_DA_SOLUCAO}/Clube.Testes/bin/Debug/net8.0/Clube.Testes.dll`;
  const linhas: string[] = [
    `${restaurar.trimEnd()}`,
    ...avisos,
    `  Clube -> ${PASTA_DA_SOLUCAO}/Clube/bin/Debug/net8.0/Clube.dll`,
    `  Clube.Testes -> ${dll}`,
    `${INICIO_DO_TESTE} ${dll} (.NETCoreApp,Version=v8.0)`,
    'Ferramenta de Linha de Comando de Execução de Teste da Microsoft (R) Versão 17.8.1 (x64)',
    'Copyright (c) Microsoft Corporation. Todos os direitos reservados.',
    '',
    'Iniciando execução de teste, espere...',
    '1 arquivos de teste no total corresponderam ao padrão especificado.',
  ];
  const achados = t.achar(arquivosDeTeste);
  const testes: TesteRodado[] = [];
  for (const a of achados) {
    const base = { classe: a.info.nomeCompleto, metodo: a.m.nome };
    if (a.pular !== null) {
      testes.push({ ...base, nome: `${a.info.nomeCompleto}.${a.m.nome}`, estado: 'ignorado' });
      continue;
    }
    for (const caso of a.casos) {
      let args: Valor[] | null = null;
      if (caso) {
        args = caso.map((e, i) => t.converter(ex.avaliarSolto(e, a.m.arquivo), a.m.params[i]?.tipo ?? DYN));
      }
      const nome = t.nomeDoCaso(a, args);
      ex.pilha.length = 0;
      const r = t.rodar(a, args ?? []);
      if (r.ok) testes.push({ ...base, nome, estado: 'aprovado' });
      else testes.push({ ...base, nome, estado: 'falhou', mensagem: t.mensagemDaFalha(r.obj), pilha: r.obj.pilha ?? [] });
    }
  }
  if (!testes.length) {
    linhas.push(`Não há nenhum teste disponível em ${dll}. Verifique se o detector e os executores de teste estão registrados e se as configurações de versão da estrutura da plataforma & são apropriadas e tente novamente.`);
    return { compilou: true, erros: [], avisos, testes, terminal: `${linhas.join('\n')}\n` };
  }
  for (const x of testes) {
    if (x.estado === 'falhou') linhas.push(`[xUnit.net 00:00:00.41]     ${x.nome} [FAIL]`);
    if (x.estado === 'ignorado') linhas.push(`[xUnit.net 00:00:00.41]     ${x.nome} [SKIP]`);
  }
  for (const x of testes) {
    if (x.estado === 'ignorado') { linhas.push(`  Ignorado ${x.nome} [< 1 ms]`); continue; }
    if (x.estado !== 'falhou') continue;
    linhas.push(`  Com falha ${x.nome} [< 1 ms]`, '  Mensagem de erro:', `   ${x.mensagem}`);
    if (x.pilha?.length) {
      linhas.push('  Rastreamento de pilha:');
      x.pilha.forEach((q, i) => linhas.push(i === 0 ? `  ${q}` : q.startsWith('   at ') || q.startsWith('-----') ? q : `   ${q}`));
    }
  }
  const falhas = testes.filter(x => x.estado === 'falhou').length;
  const aprovados = testes.filter(x => x.estado === 'aprovado').length;
  const ignorados = testes.filter(x => x.estado === 'ignorado').length;
  const n = (v: number) => String(v).padStart(5);
  linhas.push('', `${falhas ? 'Com falha!' : 'Aprovado! '} – Com falha: ${n(falhas)}, Aprovado: ${n(aprovados)}, Ignorado: ${n(ignorados)}, Total: ${n(testes.length)}, Duração: 12 ms - Clube.Testes.dll (net8.0)`);
  return { compilou: true, erros: [], avisos, testes, terminal: `${linhas.join('\n')}\n` };
}

