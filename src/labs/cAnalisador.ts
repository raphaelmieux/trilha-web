import { ErroDeCompilacao, type Diagnostico, type Pedaco } from './cLexico';
import type { Expr, Stmt, Unidade, Funcao, VarDecl, Escopo, ParamDecl } from './cSintaxe';
import {
  type TipoC, INT, LONG, CHAR, DOUBLE, SIZE_T, VOID, VOID_P, CHAR_P, CONST_CHAR_P, ptr,
  decair, comum, promover, nomeDoTipo, mesmoTipo, ehInteiro, ehReal, ehAritmetico, ehEscalar, tamanho,
} from './cTipos';

/**
 * O que o gcc confere depois de ler: tipos, nomes, chamadas e formatos, com
 * as mensagens do gcc 13 compilando com `-Wall`.
 *
 * Os avisos saem na ordem em que o gcc os dá. Primeiro os da leitura, função
 * por função; no fim de cada função, as variáveis sem uso, da última
 * declarada para a primeira. Depois, numa segunda passada sobre a unidade
 * inteira, os que vêm da otimização mesmo em `-O0`: o valor lido sem ter
 * recebido nenhum, e o fim de função que devolve valor sem `return`.
 *
 * O analisador avisa só quando sabe. O que ele não sabe conferir passa
 * calado, porque um aviso que o gcc não daria ensina a ignorar avisos.
 */

export type Simbolo =
  | { k: 'local'; nome: string; tipo: TipoC; p: Pedaco; id: number; lido?: boolean; escrito?: boolean; endereco?: boolean; param?: boolean; estatica?: boolean; init?: Expr }
  | { k: 'global'; nome: string; tipo: TipoC; p: Pedaco; arq: string }
  | { k: 'func'; nome: string; tipo: Extract<TipoC, { k: 'func' }>; p: Pedaco; params?: ParamDecl[]; implicita?: boolean };

export interface Nativa {
  tipo: Extract<TipoC, { k: 'func' }>;
  cabecalho: string;
  /** O gcc conhece a função mesmo sem o cabeçalho, e sugere qual incluir. */
  embutida?: boolean;
  /** Não volta: `exit` e `abort`. */
  naoVolta?: boolean;
  formato?: 'printf' | 'scanf';
}

const F = (ret: TipoC, params: TipoC[], variadico = false): Extract<TipoC, { k: 'func' }> => ({ k: 'func', ret, params, variadico });
const FILE_P: TipoC = ptr({ k: 'struct', def: { nome: '_IO_FILE', uniao: false, campos: null, tam: 0, alin: 1 }, apelido: 'FILE' });
const CONST_VOID_P = ptr({ ...VOID, constante: true });

export const NATIVAS: Record<string, Nativa> = {
  printf: { tipo: F(INT, [CONST_CHAR_P], true), cabecalho: 'stdio.h', embutida: true, formato: 'printf' },
  scanf: { tipo: F(INT, [CONST_CHAR_P], true), cabecalho: 'stdio.h', embutida: true, formato: 'scanf' },
  puts: { tipo: F(INT, [CONST_CHAR_P]), cabecalho: 'stdio.h', embutida: true },
  putchar: { tipo: F(INT, [INT]), cabecalho: 'stdio.h', embutida: true },
  getchar: { tipo: F(INT, []), cabecalho: 'stdio.h' },
  fgets: { tipo: F(CHAR_P, [CHAR_P, INT, FILE_P]), cabecalho: 'stdio.h' },
  fprintf: { tipo: F(INT, [FILE_P, CONST_CHAR_P], true), cabecalho: 'stdio.h', embutida: true },
  sprintf: { tipo: F(INT, [CHAR_P, CONST_CHAR_P], true), cabecalho: 'stdio.h', embutida: true, formato: 'printf' },
  snprintf: { tipo: F(INT, [CHAR_P, SIZE_T, CONST_CHAR_P], true), cabecalho: 'stdio.h', embutida: true },
  malloc: { tipo: F(VOID_P, [SIZE_T]), cabecalho: 'stdlib.h', embutida: true },
  calloc: { tipo: F(VOID_P, [SIZE_T, SIZE_T]), cabecalho: 'stdlib.h', embutida: true },
  realloc: { tipo: F(VOID_P, [VOID_P, SIZE_T]), cabecalho: 'stdlib.h', embutida: true },
  free: { tipo: F(VOID, [VOID_P]), cabecalho: 'stdlib.h', embutida: true },
  exit: { tipo: F(VOID, [INT]), cabecalho: 'stdlib.h', embutida: true, naoVolta: true },
  abort: { tipo: F(VOID, []), cabecalho: 'stdlib.h', embutida: true, naoVolta: true },
  atoi: { tipo: F(INT, [CONST_CHAR_P]), cabecalho: 'stdlib.h' },
  atof: { tipo: F(DOUBLE, [CONST_CHAR_P]), cabecalho: 'stdlib.h' },
  abs: { tipo: F(INT, [INT]), cabecalho: 'stdlib.h', embutida: true },
  rand: { tipo: F(INT, []), cabecalho: 'stdlib.h' },
  srand: { tipo: F(VOID, [{ k: 'int', nome: 'unsigned int' }]), cabecalho: 'stdlib.h' },
  strlen: { tipo: F(SIZE_T, [CONST_CHAR_P]), cabecalho: 'string.h', embutida: true },
  strcpy: { tipo: F(CHAR_P, [CHAR_P, CONST_CHAR_P]), cabecalho: 'string.h', embutida: true },
  strncpy: { tipo: F(CHAR_P, [CHAR_P, CONST_CHAR_P, SIZE_T]), cabecalho: 'string.h', embutida: true },
  strcat: { tipo: F(CHAR_P, [CHAR_P, CONST_CHAR_P]), cabecalho: 'string.h', embutida: true },
  strcmp: { tipo: F(INT, [CONST_CHAR_P, CONST_CHAR_P]), cabecalho: 'string.h', embutida: true },
  strncmp: { tipo: F(INT, [CONST_CHAR_P, CONST_CHAR_P, SIZE_T]), cabecalho: 'string.h', embutida: true },
  strchr: { tipo: F(CHAR_P, [CONST_CHAR_P, INT]), cabecalho: 'string.h', embutida: true },
  strcspn: { tipo: F(SIZE_T, [CONST_CHAR_P, CONST_CHAR_P]), cabecalho: 'string.h', embutida: true },
  strrchr: { tipo: F(CHAR_P, [CONST_CHAR_P, INT]), cabecalho: 'string.h', embutida: true },
  strstr: { tipo: F(CHAR_P, [CONST_CHAR_P, CONST_CHAR_P]), cabecalho: 'string.h', embutida: true },
  strdup: { tipo: F(CHAR_P, [CONST_CHAR_P]), cabecalho: 'string.h', embutida: true },
  memset: { tipo: F(VOID_P, [VOID_P, INT, SIZE_T]), cabecalho: 'string.h', embutida: true },
  memcpy: { tipo: F(VOID_P, [VOID_P, CONST_VOID_P, SIZE_T]), cabecalho: 'string.h', embutida: true },
  toupper: { tipo: F(INT, [INT]), cabecalho: 'ctype.h', embutida: true },
  tolower: { tipo: F(INT, [INT]), cabecalho: 'ctype.h', embutida: true },
  isdigit: { tipo: F(INT, [INT]), cabecalho: 'ctype.h', embutida: true },
  isalpha: { tipo: F(INT, [INT]), cabecalho: 'ctype.h', embutida: true },
  isspace: { tipo: F(INT, [INT]), cabecalho: 'ctype.h', embutida: true },
  sqrt: { tipo: F(DOUBLE, [DOUBLE]), cabecalho: 'math.h', embutida: true },
  pow: { tipo: F(DOUBLE, [DOUBLE, DOUBLE]), cabecalho: 'math.h', embutida: true },
  fabs: { tipo: F(DOUBLE, [DOUBLE]), cabecalho: 'math.h', embutida: true },
};

export const GLOBAIS_DA_BIBLIOTECA: Record<string, { tipo: TipoC; cabecalho: string }> = {
  stdin: { tipo: FILE_P, cabecalho: 'stdio.h' },
  stdout: { tipo: FILE_P, cabecalho: 'stdio.h' },
  stderr: { tipo: FILE_P, cabecalho: 'stdio.h' },
};

export interface Analise {
  diags: Diagnostico[];
  /** Os nomes que a unidade usa e não define: o ligador os procura nas outras. */
  externos: Map<string, Pedaco>;
  funcoes: Funcao[];
  globais: VarDecl[];
  erros: number;
}

let proximoId = 1;

const aka = (t: TipoC) => {
  const n = nomeDoTipo(t);
  const semApelido = nomeDoTipo(tirarApelidos(t));
  // o struct sem nome não tem como ser escrito de outro jeito, e o gcc não tenta
  return n === semApelido || semApelido.includes('<anonymous>') ? `‘${n}’` : `‘${n}’ {aka ‘${semApelido}’}`;
};

function tirarApelidos(t: TipoC): TipoC {
  const s = { ...t, apelido: undefined } as TipoC;
  if (s.k === 'ptr') return { ...s, alvo: tirarApelidos(s.alvo) };
  if (s.k === 'array') return { ...s, elem: tirarApelidos(s.elem) };
  return s;
}

export function analisarUnidade(u: Unidade, escopo: Escopo, bibliotecas: Set<string>, pasta: Record<string, string>): Analise {
  return new Analisador(u, escopo, bibliotecas, pasta).rodar();
}

class Analisador {
  diags: Diagnostico[] = [];
  depois: Diagnostico[] = [];
  globais = new Map<string, Simbolo>();
  externos = new Map<string, Pedaco>();
  escopos: Map<string, Simbolo>[] = [];
  locais: Extract<Simbolo, { k: 'local' }>[] = [];
  funcao: Funcao | null = null;
  naoDeclaradosDaFuncao = new Set<string>();
  notaDoNaoDeclarado = false;
  laco = 0;
  /** A expressão que é o comando inteiro: o valor de uma atribuição ali não é usado por ninguém. */
  exprDeComando: Expr | null = null;

  constructor(public u: Unidade, public esc: Escopo, public bib: Set<string>, public pasta: Record<string, string>) {}

  diag(p: Pedaco, tipo: Diagnostico['tipo'], msg: string, extra: Partial<Diagnostico> = {}): Diagnostico {
    const d: Diagnostico = { arq: p.arq, lin: p.lin, col: p.col, larg: p.larg, tipo, msg, funcao: this.funcao?.nome ?? null, ...extra };
    this.diags.push(d);
    return d;
  }

  faixa(e: Expr): number {
    return e.ini.lin === e.fim.lin ? e.fim.col + e.fim.larg - e.ini.col : e.ini.larg;
  }

  rodar(): Analise {
    const dentro = (d: Diagnostico) => this.u.funcoes.some(f => d.arq === f.p.arq && d.lin >= f.p.lin && d.lin <= f.corpo.fecha.lin && d.funcao === f.nome);
    for (const e of this.u.erros) if (!dentro(e.diag)) this.diags.push(e.diag);
    for (const [nome, g] of Object.entries(GLOBAIS_DA_BIBLIOTECA)) {
      if (this.bib.has(g.cabecalho)) this.globais.set(nome, { k: 'global', nome, tipo: g.tipo, p: { t: 'id', v: nome, arq: g.cabecalho, lin: 1, col: 1, larg: nome.length }, arq: g.cabecalho });
    }
    for (const [nome, n] of Object.entries(NATIVAS)) {
      if (this.bib.has(n.cabecalho)) this.globais.set(nome, { k: 'func', nome, tipo: n.tipo, p: { t: 'id', v: nome, arq: n.cabecalho, lin: 1, col: 1, larg: nome.length } });
    }
    // A ordem do arquivo importa: uma função usada antes do protótipo é declaração implícita.
    type Item = { lin: number; arq: string; k: 'proto' | 'func' | 'global'; i: number };
    const itens: Item[] = [
      ...this.u.prototipos.map((p, i) => ({ ...ordem(p.p), k: 'proto' as const, i })),
      ...this.u.funcoes.map((f, i) => ({ ...ordem(f.p), k: 'func' as const, i })),
      ...this.u.globais.map((g, i) => ({ ...ordem(g.p), k: 'global' as const, i })),
    ].sort((a, b) => a.lin - b.lin);
    for (const it of itens) {
      if (it.k === 'proto') {
        const p = this.u.prototipos[it.i];
        if (p.tipo.k === 'func') this.globais.set(p.nome, { k: 'func', nome: p.nome, tipo: p.tipo, p: p.p, params: p.params });
        else this.globais.set(p.nome, { k: 'global', nome: p.nome, tipo: p.tipo, p: p.p, arq: p.arq });
        this.externos.set(p.nome, p.p);
      } else if (it.k === 'global') {
        const g = this.u.globais[it.i];
        if (g.init) this.expr(g.init);
        this.globais.set(g.nome, { k: 'global', nome: g.nome, tipo: g.tipo, p: g.p, arq: this.u.arq });
        this.externos.delete(g.nome);
      } else {
        const f = this.u.funcoes[it.i];
        const antes = this.globais.get(f.nome);
        if (antes?.k === 'func' && antes.implicita && !mesmoTipo(antes.tipo, f.tipo)) {
          this.funcao = null;
          this.diag(f.p, 'error', `conflicting types for ‘${f.nome}’; have ‘${nomeDoTipo(f.tipo)}’`, { funcao: null, larg: f.nome.length });
          this.diag(antes.p, 'note', `previous implicit declaration of ‘${f.nome}’ with type ‘${nomeDoTipo(antes.tipo)}’`, { larg: f.nome.length });
        }
        this.globais.set(f.nome, { k: 'func', nome: f.nome, tipo: f.tipo, p: f.p, params: f.params });
        this.externos.delete(f.nome);
        this.corpo(f);
      }
    }
    for (const f of this.u.funcoes) this.externos.delete(f.nome);
    for (const g of this.u.globais) this.externos.delete(g.nome);
    const diags = [...this.diags, ...this.depois];
    return { diags, externos: this.externos, funcoes: this.u.funcoes, globais: this.u.globais, erros: diags.filter(d => d.tipo === 'error' || d.tipo === 'fatal error').length };
  }

  corpo(f: Funcao): void {
    const inicio = this.diags.length;
    this.funcao = f;
    this.naoDeclaradosDaFuncao = new Set();
    this.locais = [];
    const params = new Map<string, Simbolo>();
    f.params.forEach((pd, i) => {
      if (!pd.nome) return;
      const s: Simbolo = { k: 'local', nome: pd.nome, tipo: f.tipo.params[i], p: pd.p, id: proximoId++, param: true, escrito: true };
      (pd as ParamDecl & { sim?: Simbolo }).sim = s;
      params.set(pd.nome, s);
    });
    this.escopos = [params];
    this.bloco(f.corpo, false);
    this.misturarErrosDaLeitura(f, inicio);
    for (const l of [...this.locais].reverse()) {
      if (l.param || l.estatica) continue;
      if (!l.lido && !l.escrito && !l.endereco) this.diag(l.p, 'warning', `unused variable ‘${l.nome}’ [-Wunused-variable]`);
      else if (!l.lido && !l.endereco) this.diag(l.p, 'warning', `variable ‘${l.nome}’ set but not used [-Wunused-but-set-variable]`);
    }
    this.usoDepoisDoFree(f.corpo);
    this.recursaoInfinita(f);
    if (f.tipo.ret.k !== 'void' && f.nome !== 'main' && !termina(f.corpo)) {
      this.depois.push({ arq: f.corpo.fecha.arq, lin: f.corpo.fecha.lin, col: f.corpo.fecha.col, larg: 1, tipo: 'warning', msg: 'control reaches end of non-void function [-Wreturn-type]', funcao: f.nome });
    }
    this.funcao = null;
  }

  /** Os erros de sintaxe da função entram na ordem em que o gcc os acha, que é a do texto. */
  misturarErrosDaLeitura(f: Funcao, inicio: number): void {
    const daLeitura = this.u.erros.map(e => e.diag).filter(d => d.funcao === f.nome && d.arq === f.p.arq && d.lin >= f.p.lin && d.lin <= f.corpo.fecha.lin);
    if (!daLeitura.length) return;
    const grupos: Diagnostico[][] = [];
    for (const d of this.diags.slice(inicio)) {
      if (d.tipo === 'note' && grupos.length) grupos[grupos.length - 1].push(d);
      else grupos.push([d]);
    }
    for (const d of daLeitura) grupos.push([d]);
    const chave = (g: Diagnostico[]) => g[0].lin * 10000 + g[0].col;
    const ordenados = grupos.map((g, i) => ({ g, i })).sort((a, b) => chave(a.g) - chave(b.g) || a.i - b.i);
    this.diags.splice(inicio, this.diags.length - inicio, ...ordenados.flatMap(x => x.g));
  }

  /**
   * O ponteiro usado depois do `free`, que o gcc 13 acha com `-Wall` mesmo sem
   * otimizar: seguir o ponteiro, ou entregá-lo de novo a uma função. Conferido
   * em linha reta, comando depois de comando do mesmo bloco, até alguém dar
   * outro valor ao ponteiro.
   */
  usoDepoisDoFree(b: Extract<Stmt, { k: 'bloco' }>): void {
    const corpo = b.corpo;
    corpo.forEach((st, i) => {
      for (const filho of filhosBloco(st)) this.usoDepoisDoFree(filho);
      if (st.k !== 'expr' || st.e.k !== 'call' || st.e.f.k !== 'id' || st.e.f.nome !== 'free' || st.e.args[0]?.k !== 'id') return;
      const chamada = st.e;
      const alvo = (chamada.args[0] as Expr & { sim?: Simbolo }).sim;
      if (!alvo || alvo.k !== 'local') return;
      for (const depois of corpo.slice(i + 1)) {
        const r = acharUso(depois, alvo);
        if (r === 'reatribuido') return;
        if (r) {
          this.depois.push({ arq: r.p.arq, lin: r.p.lin, col: r.p.col, larg: r.larg, tipo: 'warning', msg: `pointer ‘${alvo.nome}’ used after ‘free’ [-Wuse-after-free]`, funcao: this.funcao?.nome ?? null });
          this.depois.push({ arq: chamada.ini.arq, lin: chamada.ini.lin, col: chamada.ini.col, larg: this.faixa(chamada), tipo: 'note', msg: 'call to ‘free’ here', funcao: this.funcao?.nome ?? null });
          return;
        }
      }
    });
  }

  /** A função que chama a si mesma antes de qualquer saída: o gcc 13 avisa com `-Wall`. */
  recursaoInfinita(f: Funcao): void {
    const chamaASi = (e: Expr | undefined): Extract<Expr, { k: 'call' }> | null => {
      if (!e) return null;
      switch (e.k) {
        case 'call': {
          for (const a of e.args) { const r = chamaASi(a); if (r) return r; }
          return e.f.k === 'id' && e.f.nome === f.nome ? e : null;
        }
        case 'bin': return e.op === '&&' || e.op === '||' ? chamaASi(e.a) : chamaASi(e.a) ?? chamaASi(e.b);
        case 'un': case 'pos': case 'cast': return chamaASi(e.a);
        case 'atrib': return chamaASi(e.b) ?? chamaASi(e.a);
        case 'cond': return chamaASi(e.c);
        case 'virgula': return chamaASi(e.a) ?? chamaASi(e.b);
        default: return null;
      }
    };
    for (const st of f.corpo.corpo) {
      let achou: Extract<Expr, { k: 'call' }> | null = null;
      if (st.k === 'expr' || st.k === 'return') achou = chamaASi(st.e);
      else if (st.k === 'decl') { for (const v of st.vars) if (!achou && v.init && v.init.k !== 'lista') achou = chamaASi(v.init); }
      else if (st.k === 'if' || st.k === 'switch') achou = chamaASi(st.c);
      if (achou) {
        this.depois.push({ arq: f.p.arq, lin: f.p.lin, col: f.p.col, larg: f.nome.length, tipo: 'warning', msg: 'infinite recursion detected [-Winfinite-recursion]', funcao: f.nome });
        this.depois.push({ arq: achou.ini.arq, lin: achou.ini.lin, col: achou.ini.col, larg: this.faixa(achou), tipo: 'note', msg: 'recursive call', funcao: f.nome });
        return;
      }
      if (st.k !== 'expr' && st.k !== 'decl' && st.k !== 'vazio') return;
    }
  }

  procurar(nome: string): Simbolo | undefined {
    for (let i = this.escopos.length - 1; i >= 0; i--) { const s = this.escopos[i].get(nome); if (s) return s; }
    return this.globais.get(nome);
  }

  nomesVisiveis(): string[] {
    return [...this.escopos.flatMap(e => [...e.keys()]), ...[...this.globais.entries()].filter(([, s]) => s.p.arq === this.u.arq || s.p.arq.endsWith('.h') && !s.p.arq.includes('.h') ).map(([n]) => n), ...[...this.globais.entries()].filter(([, s]) => !NATIVAS[s.nome] && !GLOBAIS_DA_BIBLIOTECA[s.nome]).map(([n]) => n)];
  }

  bloco(b: Extract<Stmt, { k: 'bloco' }>, novo = true): void {
    if (novo) this.escopos.push(new Map());
    for (const s of b.corpo) this.comando(s);
    if (novo) this.escopos.pop();
  }

  comando(s: Stmt): void {
    switch (s.k) {
      case 'decl':
        for (const v of s.vars) {
          const atual = this.escopos[this.escopos.length - 1].get(v.nome);
          if (atual) {
            this.diag(v.p, 'error', `redefinition of ‘${v.nome}’`, { larg: v.nome.length });
            this.diag(atual.p, 'note', `previous definition of ‘${v.nome}’ with type ‘${nomeDoTipo(atual.tipo)}’`, { larg: v.nome.length });
          }
          const sim: Extract<Simbolo, { k: 'local' }> = { k: 'local', nome: v.nome, tipo: v.tipo, p: v.p, id: proximoId++, estatica: v.estatica, init: v.init };
          (v as VarDecl & { sim?: Simbolo }).sim = sim;
          if (v.init) {
            if (v.init.k === 'lista') this.lista(v.init, v.tipo);
            else {
              this.expr(v.init);
              if (v.tipo.k === 'array' && v.init.k === 'str') { /* char s[] = "..." */ }
              else this.conferirConversao(v.tipo, v.init, 'init');
            }
          }
          this.escopos[this.escopos.length - 1].set(v.nome, sim);
          this.locais.push(sim);
        }
        return;
      case 'expr': this.exprDeComando = s.e; this.expr(s.e); return;
      case 'if': this.condicao(s.c); this.comandoEmEscopo(s.entao); if (s.senao) this.comandoEmEscopo(s.senao); return;
      case 'while': this.condicao(s.c); this.laco++; this.comandoEmEscopo(s.corpo); this.laco--; return;
      case 'do': this.laco++; this.comandoEmEscopo(s.corpo); this.laco--; this.condicao(s.c); return;
      case 'for':
        this.escopos.push(new Map());
        if (s.ini) this.comando(s.ini);
        if (s.c) this.condicao(s.c);
        this.laco++;
        if (s.passo) { this.exprDeComando = s.passo; this.expr(s.passo); }
        this.comandoEmEscopo(s.corpo);
        this.laco--;
        this.escopos.pop();
        return;
      case 'switch': this.expr(s.c); this.comandoEmEscopo(s.corpo); return;
      case 'case': this.expr(s.v); this.comando(s.s); return;
      case 'default': this.comando(s.s); return;
      case 'return': {
        const f = this.funcao!;
        if (s.e) {
          this.expr(s.e);
          if (f.tipo.ret.k === 'void') {
            this.diag(s.e.ini, 'warning', '‘return’ with a value, in function returning void [-Wreturn-type]', { larg: this.faixa(s.e) });
            this.diag(f.p, 'note', 'declared here', { larg: f.nome.length });
          } else this.conferirConversao(f.tipo.ret, s.e, 'return');
        } else if (f.tipo.ret.k !== 'void') {
          this.diag(s.p, 'warning', '‘return’ with no value, in function returning non-void [-Wreturn-type]', { larg: 6 });
          this.diag(f.p, 'note', 'declared here', { larg: f.nome.length });
        }
        return;
      }
      case 'bloco': this.bloco(s); return;
      default: return;
    }
  }

  comandoEmEscopo(s: Stmt): void {
    if (s.k === 'bloco') this.bloco(s);
    else { this.escopos.push(new Map()); this.comando(s); this.escopos.pop(); }
  }

  condicao(e: Expr): void {
    this.expr(e);
    if (e.k === 'atrib' && e.op === '=' && !(e as Expr & { entreParenteses?: boolean }).entreParenteses) {
      this.diag(e.ini, 'warning', 'suggest parentheses around assignment used as truth value [-Wparentheses]', { larg: 1 });
    }
  }

  lista(l: Extract<Expr, { k: 'lista' }>, t: TipoC): void {
    l.tipo = t;
    if (t.k === 'array') {
      l.itens.forEach((it, i) => {
        if (t.n !== null && i === t.n) this.diag(it.ini, 'warning', 'excess elements in array initializer', { larg: this.faixa(it) });
        if (it.k === 'lista') this.lista(it, t.elem);
        else { this.expr(it); this.conferirConversao(t.elem, it, 'init'); }
      });
      return;
    }
    if (t.k === 'struct' && t.def.campos) {
      l.itens.forEach((it, i) => {
        const c = t.def.campos![i];
        if (!c) { this.diag(it.ini, 'warning', 'excess elements in struct initializer', { larg: this.faixa(it) }); return; }
        if (it.k === 'lista') this.lista(it, c.tipo);
        else { this.expr(it); if (!(c.tipo.k === 'array' && it.k === 'str')) this.conferirConversao(c.tipo, it, 'init'); }
      });
      return;
    }
    for (const it of l.itens) this.expr(it);
  }

  /** As conversões que o C faz sozinho, e os avisos do gcc quando ela é estranha. */
  conferirConversao(dest: TipoC, e: Expr, ctx: 'init' | 'assign' | 'return' | { arg: number; func: string; param?: ParamDecl; declP?: Pedaco }): void {
    const src = decair(e.tipo ?? INT);
    const zero = ehConstanteZero(e);
    const quem = () => ctx === 'init' ? `initialization of ${aka(dest)} from ${aka(src)}` : ctx === 'assign' ? `assignment to ${aka(dest)} from ${aka(src)}` : ctx === 'return' ? `returning ${aka(src)} from a function with return type ${aka(dest)}` : `passing argument ${ctx.arg} of ‘${ctx.func}’`;
    const nota = () => {
      if (typeof ctx !== 'object' || !ctx.param?.ini) return;
      const p = ctx.param;
      const fim = p.p.col + p.p.larg;
      this.diag(p.p, 'note', `expected ${aka(dest)} but argument is of type ${aka(src)}`, { larg: p.p.larg, faixas: [{ col: p.ini!.col, larg: p.p.col - p.ini!.col }] });
      void fim;
    };
    const lugar: Partial<Diagnostico> = { larg: e.k === 'call' ? this.faixa(e) : e.ini.larg, ...(typeof ctx === 'object' ? { rotulos: [{ col: e.ini.col, texto: nomeDoTipo(src) }] } : {}) };
    if ((e.tipo ?? INT).k === 'void') {
      this.diag(e.ini, 'error', 'void value not ignored as it ought to be', { larg: e.k === 'call' ? this.faixa(e.f) : e.ini.larg });
      return;
    }
    if (dest.k === 'struct' || src.k === 'struct') {
      if (dest.k === 'struct' && src.k === 'struct' && dest.def === src.def) return;
      const verbo = ctx === 'init' ? 'initializing' : ctx === 'assign' ? 'assigning to' : ctx === 'return' ? 'returning' : 'passing';
      if (typeof ctx === 'object') this.diag(e.ini, 'error', `incompatible type for argument ${ctx.arg} of ‘${ctx.func}’`, lugar);
      else this.diag(e.ini, 'error', `incompatible types when ${verbo} type ${aka(dest)} using type ${aka(src)}`, lugar);
      if (typeof ctx === 'object') nota();
      return;
    }
    if (dest.k === 'int' && dest.nome !== '_Bool' && e.k === 'num' && (ctx === 'init' || ctx === 'assign')) {
      const depois = converterConstante(e.v, dest);
      if (depois !== e.v) {
        const de = nomeDoTipo(src), para = nomeDoTipo(dest);
        const msg = semSinalT(dest) ? `unsigned conversion from ‘${de}’ to ‘${para}’ changes value from ‘${e.v}’ to ‘${depois}’` : `overflow in conversion from ‘${de}’ to ‘${para}’ changes value from ‘${e.v}’ to ‘${depois}’`;
        this.diag(e.ini, 'warning', `${msg} [-Woverflow]`, { larg: this.faixa(e) });
      }
      return;
    }
    if (dest.k === 'ptr' && ehInteiro(src) && !zero) {
      this.diag(e.ini, 'warning', `${quem()} makes pointer from integer without a cast [-Wint-conversion]`, lugar);
      nota();
      return;
    }
    if (ehInteiro(dest) && dest.k === 'int' && dest.nome !== '_Bool' && src.k === 'ptr') {
      this.diag(e.ini, 'warning', `${quem()} makes integer from pointer without a cast [-Wint-conversion]`, lugar);
      nota();
      return;
    }
    if (dest.k === 'ptr' && src.k === 'ptr') {
      const a = dest.alvo, b = src.alvo;
      if (a.k === 'void' || b.k === 'void') return;
      if (!mesmoTipo(a, b) && !(ehInteiro(a) && ehInteiro(b) && tamanho(a) === tamanho(b) && a.k === 'int' && b.k === 'int' && a.nome.replace('unsigned ', '') === b.nome.replace('unsigned ', '') && false)) {
        const m = ctx === 'init' ? `initialization of ${aka(dest)} from incompatible pointer type ${aka(src)}` : ctx === 'assign' ? `assignment to ${aka(dest)} from incompatible pointer type ${aka(src)}` : ctx === 'return' ? `returning ${aka(src)} from a function with incompatible return type ${aka(dest)}` : `passing argument ${ctx.arg} of ‘${ctx.func}’ from incompatible pointer type`;
        this.diag(e.ini, 'warning', `${m} [-Wincompatible-pointer-types]`, lugar);
        nota();
        return;
      }
      if (b.constante && !a.constante) {
        const m = ctx === 'init' ? 'initialization' : ctx === 'assign' ? 'assignment' : ctx === 'return' ? 'return' : `passing argument ${ctx.arg} of ‘${ctx.func}’`;
        this.diag(e.ini, 'warning', `${m} discards ‘const’ qualifier from pointer target type [-Wdiscarded-qualifiers]`, lugar);
        nota();
      }
    }
  }

  lvalue(e: Expr, comoAtrib: boolean, opP?: Pedaco): boolean {
    const onde = opP ?? e.ini;
    if (e.k === 'id') {
      const s = (e as Expr & { sim?: Simbolo }).sim;
      if (s?.k === 'func') { this.diag(onde, 'error', 'lvalue required as left operand of assignment', { larg: 1 }); return false; }
      if (comoAtrib && e.tipo?.k === 'array') { this.diag(onde, 'error', 'assignment to expression with array type', { larg: 1 }); return false; }
      return true;
    }
    if (e.k === 'un' && e.op === '*') return true;
    if (e.k === 'idx' || e.k === 'membro') {
      if (comoAtrib && e.tipo?.k === 'array') { this.diag(onde, 'error', 'assignment to expression with array type', { larg: 1 }); return false; }
      return true;
    }
    this.diag(e.ini, 'error', comoAtrib ? 'lvalue required as left operand of assignment' : 'lvalue required as increment operand', { larg: 1 });
    return false;
  }

  /** Guardar num elemento ou num campo também é "dar valor" à variável de fora, para o gcc. */
  marcarEscrita(e: Expr): void {
    if (e.k === 'id') {
      const s = (e as Expr & { sim?: Simbolo }).sim;
      if (s?.k === 'local') s.escrito = true;
    } else if (e.k === 'idx' && e.a.tipo?.k === 'array') this.marcarEscrita(e.a);
    else if (e.k === 'membro' && !e.seta) this.marcarEscrita(e.a);
  }

  marcarLeitura(e: Expr): void {
    if (e.k === 'id') { const s = (e as Expr & { sim?: Simbolo }).sim; if (s?.k === 'local') s.lido = true; }
    else if ((e.k === 'idx' && e.a.tipo?.k === 'array') || (e.k === 'membro' && !e.seta)) this.marcarLeitura(e.a);
  }

  expr(e: Expr, leitura = true): TipoC {
    const t = this.tipoDe(e, leitura);
    e.tipo = t;
    return t;
  }

  tipoDe(e: Expr, leitura: boolean): TipoC {
    switch (e.k) {
      case 'num': return e.t;
      case 'real': return e.t;
      case 'str': return { k: 'array', elem: CHAR, n: e.bytes.length + 1 };
      case 'id': {
        const s = this.procurar(e.nome);
        if (!s) {
          if (this.naoDeclaradosDaFuncao.has(e.nome)) return INT;
          this.naoDeclaradosDaFuncao.add(e.nome);
          const sugestao = melhorNome(e.nome, this.candidatos());
          this.diag(e.ini, 'error', `‘${e.nome}’ undeclared ${this.funcao ? '(first use in this function)' : 'here (not in a function)'}${sugestao ? `; did you mean ‘${sugestao}’?` : ''}`, sugestao ? { conserto: { col: e.ini.col, texto: sugestao } } : {});
          if (this.funcao && !this.notaDoNaoDeclarado) {
            this.notaDoNaoDeclarado = true;
            this.diag(e.ini, 'note', 'each undeclared identifier is reported only once for each function it appears in', { semLinha: true });
          }
          return INT;
        }
        (e as Expr & { sim?: Simbolo }).sim = s;
        if (s.k === 'local' && leitura) s.lido = true;
        if (s.k === 'global' && s.p.arq !== this.u.arq && !GLOBAIS_DA_BIBLIOTECA[s.nome]) this.externos.set(s.nome, e.ini);
        return s.tipo;
      }
      case 'bin': {
        const ta = this.expr(e.a), tb = this.expr(e.b);
        const a = decair(ta), b = decair(tb);
        const op = e.op;
        if (op === '&&' || op === '||') return INT;
        /* Dois vetores comparados: o gcc 13 avisa com -Wall, e a nota diz o que
           a comparação de fato faz — comparar os endereços do começo. */
        if (['==', '!=', '<', '>', '<=', '>='].includes(op) && ta.k === 'array' && tb.k === 'array') {
          this.diag(e.opP, 'warning', 'comparison between two arrays [-Warray-compare]');
          if (e.a.k === 'id' && e.b.k === 'id') {
            this.diag(e.opP, 'note', `use ‘&${e.a.nome}[0] ${op} &${e.b.nome}[0]’ to compare the addresses`, { semLinha: true });
          }
          return INT;
        }
        if ((op === '==' || op === '!=') && (e.a.k === 'str' || e.b.k === 'str')) {
          this.diag(e.opP, 'warning', 'comparison with string literal results in unspecified behavior [-Waddress]');
          return INT;
        }
        if (['==', '!=', '<', '>', '<=', '>='].includes(op)) {
          if ((a.k === 'ptr' && ehInteiro(b) && !ehConstanteZero(e.b)) || (b.k === 'ptr' && ehInteiro(a) && !ehConstanteZero(e.a))) {
            this.diag(e.opP, 'warning', 'comparison between pointer and integer', { faixas: [{ col: e.a.ini.col, larg: this.faixa(e.a) }, { col: e.b.ini.col, larg: this.faixa(e.b) }] });
          }
          return INT;
        }
        if (op === '+' || op === '-') {
          if (a.k === 'ptr' && ehInteiro(b)) return a;
          if (op === '+' && b.k === 'ptr' && ehInteiro(a)) return b;
          if (op === '-' && a.k === 'ptr' && b.k === 'ptr') return { ...LONG, apelido: 'ptrdiff_t' };
        }
        if (!ehAritmetico(a) || !ehAritmetico(b) || (['%', '&', '|', '^', '<<', '>>'].includes(op) && (!ehInteiro(a) || !ehInteiro(b)))) {
          this.diag(e.opP, 'error', `invalid operands to binary ${op} (have ${aka(a)} and ${aka(b)})`, { faixas: [{ col: e.a.ini.col, larg: this.faixa(e.a) }, { col: e.b.ini.col, larg: this.faixa(e.b) }] });
          return INT;
        }
        if (op === '<<' || op === '>>') return promover(a);
        if ((op === '/' || op === '%') && ehInteiro(b) && ehConstanteZero(e.b)) {
          this.diag(e.opP, 'warning', 'division by zero [-Wdiv-by-zero]', { faixas: [{ col: e.a.ini.col, larg: this.faixa(e.a) }, { col: e.b.ini.col, larg: this.faixa(e.b) }] });
        }
        return comum(a, b);
      }
      case 'atrib': {
        const usado = e !== this.exprDeComando;
        const ta = this.expr(e.a, e.op !== '=' || usado);
        this.expr(e.b);
        this.marcarEscrita(e.a);
        if (!this.lvalue(e.a, true, e.opP)) return ta;
        if (e.op === '=') this.conferirConversao(ta, e.b, 'assign');
        return ta;
      }
      case 'un': {
        if (e.op === '&') {
          const t = this.expr(e.a, false);
          if (e.a.k === 'id') {
            const s = (e.a as Expr & { sim?: Simbolo }).sim;
            if (s?.k === 'local') { s.endereco = true; s.lido = true; }
          }
          if (e.a.k === 'num' || e.a.k === 'real' || e.a.k === 'bin' || e.a.k === 'call') {
            this.diag(e.opP, 'error', 'lvalue required as unary ‘&’ operand', { larg: 1 });
          }
          return ptr(t);
        }
        if (e.op === '++' || e.op === '--') {
          const t = this.expr(e.a);
          this.lvalue(e.a, false);
          this.marcarEscrita(e.a);
          return t;
        }
        const t = decair(this.expr(e.a));
        if (e.op === '*') {
          if (t.k !== 'ptr') {
            this.diag(e.opP, 'error', `invalid type argument of unary ‘*’ (have ${aka(t)})`, { larg: this.faixa(e) });
            return INT;
          }
          if (t.alvo.k === 'void') {
            this.diag(e.opP, 'warning', 'dereferencing ‘void *’ pointer', { larg: 1 });
          }
          return t.alvo;
        }
        if (e.op === '!') return INT;
        return promover(t);
      }
      case 'pos': {
        const t = this.expr(e.a);
        this.lvalue(e.a, false);
        this.marcarEscrita(e.a);
        return t;
      }
      case 'cond': {
        this.expr(e.c);
        const a = decair(this.expr(e.a)), b = decair(this.expr(e.b));
        if (ehAritmetico(a) && ehAritmetico(b)) return comum(a, b);
        if (a.k === 'ptr') return a;
        return b;
      }
      case 'call': return this.chamada(e);
      case 'idx': {
        const ta = this.expr(e.a, leitura);
        if (!leitura && ta.k !== 'array') this.marcarLeitura(e.a);
        const a = decair(ta);
        const i = decair(this.expr(e.i));
        if (a.k === 'ptr' && ehInteiro(i)) return a.alvo;
        if (i.k === 'ptr' && ehInteiro(a)) return i.alvo;
        this.diag(e.ini, 'error', 'subscripted value is neither array nor pointer nor vector', { col: e.fim.col - this.faixa(e.i) - 1 >= e.ini.col ? e.ini.col : e.ini.col, larg: 1, faixas: [] });
        return INT;
      }
      case 'membro': {
        const t = this.expr(e.a, leitura || e.seta);
        let alvo: TipoC | null = null;
        if (e.seta) {
          const d = decair(t);
          if (d.k === 'ptr' && d.alvo.k === 'struct') alvo = d.alvo;
          else if (t.k === 'struct') {
            this.diag(e.opP, 'error', `invalid type argument of ‘->’ (have ${aka(t)})`, { larg: 2 });
            return INT;
          } else {
            this.diag(e.opP, 'error', `invalid type argument of ‘->’ (have ${aka(d)})`, { larg: 2 });
            return INT;
          }
        } else {
          if (t.k === 'struct') alvo = t;
          else if (t.k === 'ptr' && t.alvo.k === 'struct') {
            const nome = e.a.k === 'id' ? e.a.nome : null;
            this.diag(e.opP, 'error', nome ? `‘${nome}’ is a pointer; did you mean to use ‘->’?` : 'request for member in something not a structure or union', { larg: 1, conserto: { col: e.opP.col, texto: '->' } });
            return INT;
          } else {
            this.diag(e.opP, 'error', `request for member ‘${e.nome}’ in something not a structure or union`, { larg: 1 });
            return INT;
          }
        }
        if (alvo.k !== 'struct') return INT;
        if (!alvo.def.campos) {
          this.diag(e.opP, 'error', `invalid use of undefined type ${aka(alvo)}`, { larg: e.opP.larg });
          return INT;
        }
        const c = alvo.def.campos.find(x => x.nome === e.nome);
        if (!c) {
          const s = melhorNome(e.nome, alvo.def.campos.map(x => x.nome));
          const nomeStruct = aka({ ...alvo, constante: false });
          if (s) this.diag(e.nomeP, 'error', `${nomeStruct} has no member named ‘${e.nome}’; did you mean ‘${s}’?`, { conserto: { col: e.nomeP.col, texto: s } });
          else this.diag(e.opP, 'error', `${nomeStruct} has no member named ‘${e.nome}’`, { larg: e.opP.larg });
          return INT;
        }
        return alvo.constante ? { ...c.tipo, constante: true } : c.tipo;
      }
      case 'cast': this.expr(e.a); return e.para;
      case 'sizeof': if (e.a) this.expr(e.a, false); return SIZE_T;
      case 'virgula': this.expr(e.a); return this.expr(e.b);
      case 'lista': return e.tipo ?? INT;
    }
  }

  candidatos(): string[] {
    const r: string[] = [];
    for (const esc of this.escopos) r.push(...esc.keys());
    for (const [n, s] of this.globais) if (s.p.arq === this.u.arq || this.bib.has(s.p.arq) || s.p.arq.endsWith('.h')) r.push(n);
    return r;
  }

  chamada(e: Extract<Expr, { k: 'call' }>): TipoC {
    let ft: Extract<TipoC, { k: 'func' }> | null = null;
    let nome = '';
    let sim: Simbolo | undefined;
    if (e.f.k === 'id' && !this.procurar(e.f.nome)) {
      nome = e.f.nome;
      const nat = NATIVAS[nome];
      this.diag(e.f.ini, 'warning', `implicit declaration of function ‘${nome}’${(() => { const s = nat ? null : melhorNome(nome, this.candidatos()); return s ? `; did you mean ‘${s}’?` : ''; })()} [-Wimplicit-function-declaration]`);
      if (nat?.embutida) {
        this.diag({ ...e.f.ini, lin: 1, col: 1 }, 'note', `include ‘<${nat.cabecalho}>’ or provide a declaration of ‘${nome}’`, { incluirNoTopo: `#include <${nat.cabecalho}>`, arq: this.u.arq });
        this.diag(e.f.ini, 'warning', `incompatible implicit declaration of built-in function ‘${nome}’ [-Wbuiltin-declaration-mismatch]`);
        this.diag(e.f.ini, 'note', `include ‘<${nat.cabecalho}>’ or provide a declaration of ‘${nome}’`, { semLinha: true });
      }
      ft = nat ? nat.tipo : { k: 'func', ret: INT, params: [], variadico: false, semProto: true };
      sim = { k: 'func', nome, tipo: ft, p: e.f.ini, implicita: true };
      this.globais.set(nome, sim);
      (e.f as Expr & { sim?: Simbolo }).sim = sim;
      e.f.tipo = ft;
      if (!nat) this.externos.set(nome, e.f.ini);
    } else {
      const t = this.expr(e.f);
      sim = (e.f as Expr & { sim?: Simbolo }).sim;
      nome = e.f.k === 'id' ? e.f.nome : '';
      const d = decair(t);
      if (t.k === 'func') ft = t;
      else if (d.k === 'ptr' && d.alvo.k === 'func') ft = d.alvo;
      else {
        this.diag(e.f.ini, 'error', `called object ${nome ? `‘${nome}’ ` : ''}is not a function or function pointer`, { larg: this.faixa(e.f) });
        for (const a of e.args) this.expr(a);
        return INT;
      }
      if (sim?.k === 'func' && sim.p.arq !== this.u.arq && !NATIVAS[sim.nome]) this.externos.set(sim.nome, e.f.ini);
      if (sim?.k === 'func' && !this.u.funcoes.some(f => f.nome === sim!.nome) && !NATIVAS[sim.nome]) this.externos.set(sim.nome, e.f.ini);
    }
    for (const a of e.args) this.expr(a);
    if (!ft.semProto) {
      const declP = sim?.k === 'func' ? sim.p : undefined;
      if (e.args.length < ft.params.length || (!ft.variadico && e.args.length > ft.params.length)) {
        this.diag(e.f.ini, 'error', `too ${e.args.length < ft.params.length ? 'few' : 'many'} arguments to function ‘${nome}’`, { larg: this.faixa(e.f) });
        if (declP && !NATIVAS[nome]) this.diag(declP, 'note', 'declared here', { larg: nome.length });
        return ft.ret;
      }
      ft.params.forEach((pt, i) => {
        const param = sim?.k === 'func' ? sim.params?.[i] : undefined;
        if (NATIVAS[nome] && !sim?.p.arq.endsWith('.c')) {
          this.conferirConversaoNativa(pt, e.args[i], i + 1, nome);
        } else this.conferirConversao(pt, e.args[i], { arg: i + 1, func: nome, param, declP });
      });
    }
    const nat = NATIVAS[nome];
    if (nat?.formato) this.formato(e, nat.formato);
    this.usoSemValor(e);
    return ft.ret;
  }

  /**
   * Nas funções da biblioteca a nota do gcc aponta a linha do cabeçalho do
   * sistema (`/usr/include/string.h:407`), que o simulador não tem: sai só o
   * aviso.
   */
  conferirConversaoNativa(pt: TipoC, arg: Expr, n: number, nome: string): void {
    this.conferirConversao(pt, arg, { arg: n, func: nome });
  }

  /** O valor que nunca recebeu nada, passado numa chamada: o gcc avisa mesmo em `-O0`. */
  usoSemValor(e: Extract<Expr, { k: 'call' }>): void {
    if (this.laco > 0) return;
    for (const a of e.args) {
      if (a.k !== 'id') continue;
      const s = (a as Expr & { sim?: Simbolo }).sim;
      if (s?.k !== 'local' || s.param || s.estatica || s.init || s.endereco || !ehEscalar(s.tipo)) continue;
      if (s.escrito) continue;
      if (this.depois.some(d => d.msg.startsWith(`‘${s.nome}’ is used`))) continue;
      this.depois.push({ arq: e.ini.arq, lin: e.ini.lin, col: e.ini.col, larg: this.faixa(e), tipo: 'warning', msg: `‘${s.nome}’ is used uninitialized [-Wuninitialized]`, funcao: this.funcao?.nome ?? null });
      this.depois.push({ arq: s.p.arq, lin: s.p.lin, col: s.p.col, larg: s.p.larg, tipo: 'note', msg: `‘${s.nome}’ was declared here`, funcao: this.funcao?.nome ?? null });
    }
  }

  formato(e: Extract<Expr, { k: 'call' }>, tipo: 'printf' | 'scanf'): void {
    const idxFmt = e.f.k === 'id' && e.f.nome === 'sprintf' ? 1 : 0;
    const f = e.args[idxFmt];
    if (!f || f.k !== 'str' || f.ini !== f.fim) return;
    const texto = f.ini.v.slice(1, -1);
    let argN = idxFmt + 1;
    // As colunas contam o texto escrito, com a barra das sequências de escape.
    for (let i = 0; i < texto.length; i++) {
      if (texto[i] === '\\') { i++; continue; }
      if (texto[i] !== '%') continue;
      const ini = i;
      i++;
      if (texto[i] === '%') continue;
      while ('-+ #0'.includes(texto[i] ?? 'x')) i++;
      while (/[0-9*]/.test(texto[i] ?? '')) i++;
      if (texto[i] === '.') { i++; while (/[0-9*]/.test(texto[i] ?? '')) i++; }
      /* O conserto do gcc troca só o modificador e a conversão: as flags, a
         largura e a precisão ficam — o %.1f de um int vira %.1d. */
      const meio = texto.slice(ini + 1, i);
      let mod = '';
      while ('hlLzjt'.includes(texto[i] ?? 'x')) mod += texto[i++];
      const conv = texto[i];
      if (!conv) return;
      const espec = '%' + mod + conv;
      const esperado = tipoDoFormato(mod, conv, tipo);
      const colConv = f.ini.col + 1 + i, colPct = f.ini.col + 1 + ini;
      const larguraEspec = i - ini;
      const arg = e.args[argN];
      if (!esperado) { argN++; continue; }
      if (!arg) {
        this.diag({ ...f.ini, col: colConv, larg: 1 }, 'warning', `format ‘${espec}’ expects a matching ${aka(esperado)} argument [-Wformat=]`, {
          faixas: [{ col: colPct, larg: larguraEspec }], rotulos: [{ col: colConv, texto: nomeDoTipo(esperado) }],
        });
        argN++;
        continue;
      }
      const at = promoverArgumento(decair(arg.tipo ?? INT));
      if (!formatoAceita(esperado, at, tipo)) {
        const novo = tipo === 'printf' ? especParaTipo(at, mod, conv) : null;
        const conserto = novo ? `%${meio}${novo.slice(1)}` : null;
        this.diag({ ...f.ini, col: colConv, larg: 1 }, 'warning', `format ‘${espec}’ expects argument of type ${aka(esperado)}, but argument ${argN + 1} has type ${aka(at)} [-Wformat=]`, {
          faixas: [{ col: colPct, larg: larguraEspec }, { col: arg.ini.col, larg: this.faixa(arg) }],
          rotulos: [{ col: colConv, texto: nomeDoTipo(esperado) }, { col: arg.ini.col, texto: nomeDoTipo(at) }],
          ...(conserto ? { conserto: { col: colPct, texto: conserto } } : {}),
        });
      }
      argN++;
    }
    if (tipo === 'printf' && e.args.length > argN) {
      this.diag(f.ini, 'warning', 'too many arguments for format [-Wformat-extra-args]', { larg: this.faixa(f) });
    }
  }
}

function filhosBloco(s: Stmt): Extract<Stmt, { k: 'bloco' }>[] {
  const r: Extract<Stmt, { k: 'bloco' }>[] = [];
  const ver = (x?: Stmt) => { if (!x) return; if (x.k === 'bloco') r.push(x); else if (x.k === 'if') { ver(x.entao); ver(x.senao); } else if (x.k === 'while' || x.k === 'do' || x.k === 'for' || x.k === 'switch') ver(x.corpo); };
  ver(s);
  return r;
}

type Uso = { p: Pedaco; larg: number } | 'reatribuido' | null;

/** O primeiro uso do ponteiro liberado num comando: seguir, passar adiante, ou receber valor novo. */
function acharUso(s: Stmt, alvo: Simbolo): Uso {
  const eh = (e: Expr) => e.k === 'id' && (e as Expr & { sim?: Simbolo }).sim === alvo;
  const larg = (e: Expr) => e.ini.lin === e.fim.lin ? e.fim.col + e.fim.larg - e.ini.col : e.ini.larg;
  const expr = (e: Expr | undefined): Uso => {
    if (!e) return null;
    switch (e.k) {
      case 'atrib': {
        const b = expr(e.b);
        if (b) return b;
        if (eh(e.a) && e.op === '=') return 'reatribuido';
        return expr(e.a);
      }
      case 'idx': if (eh(e.a) || eh(e.i)) return { p: e.abre ?? e.ini, larg: 1 }; return expr(e.a) ?? expr(e.i);
      case 'un': if (e.op === '*' && eh(e.a)) return { p: e.opP, larg: 1 }; return expr(e.a);
      case 'membro': if (e.seta && eh(e.a)) return { p: e.opP, larg: e.opP.larg }; return expr(e.a);
      case 'call': {
        /* O p[0] passado direto a uma função não tem lugar próprio: o índice
           zero some na tradução, e o gcc aponta a chamada inteira. */
        if (e.args.some(x => x.k === 'idx' && eh(x.a) && x.i.k === 'num' && x.i.v === 0)) return { p: e.ini, larg: larg(e) };
        for (let i = e.args.length - 1; i >= 0; i--) { const r = expr(e.args[i]); if (r) return r; }
        if (e.args.some(eh)) return { p: e.ini, larg: larg(e) };
        return null;
      }
      case 'bin': return expr(e.a) ?? expr(e.b);
      case 'pos': return expr(e.a);
      case 'cond': return expr(e.c) ?? expr(e.a) ?? expr(e.b);
      case 'cast': return expr(e.a);
      case 'virgula': return expr(e.a) ?? expr(e.b);
      default: return null;
    }
  };
  switch (s.k) {
    case 'expr': return expr(s.e);
    case 'return': return expr(s.e);
    case 'decl': for (const v of s.vars) { const r = v.init && v.init.k !== 'lista' ? expr(v.init) : null; if (r) return r; } return null;
    case 'if': return expr(s.c);
    default: return null;
  }
}

function semSinalT(t: TipoC): boolean { return t.k === 'int' && t.nome.startsWith('unsigned'); }

function converterConstante(v: number, t: TipoC): number {
  if (t.k !== 'int') return v;
  const bits = tamanho(t) * 8;
  if (bits >= 53) return v;
  const m = 2 ** bits;
  let x = ((v % m) + m) % m;
  if (!semSinalT(t) && t.nome !== '_Bool' && x >= m / 2) x -= m;
  return x;
}

function ordem(p: Pedaco): { lin: number; arq: string } {
  return { lin: p.lin + (p.arq.endsWith('.h') ? -1e6 : 0), arq: p.arq };
}

function ehConstanteZero(e: Expr): boolean {
  if (e.k === 'num') return e.v === 0;
  if (e.k === 'cast') return ehConstanteZero(e.a) && (e.para.k === 'ptr' || ehInteiro(e.para));
  return false;
}

function promoverArgumento(t: TipoC): TipoC {
  if (t.k === 'float') return DOUBLE;
  if (t.k === 'int') return promover(t);
  return t;
}

function tipoDoFormato(mod: string, conv: string, tipo: 'printf' | 'scanf'): TipoC | null {
  let t: TipoC | null = null;
  if ('di'.includes(conv)) t = mod === 'l' ? LONG : mod === 'll' ? { k: 'int', nome: 'long long' } : mod === 'z' ? { k: 'int', nome: 'long' } : mod === 'hh' ? { k: 'int', nome: 'signed char' } : INT;
  else if ('uxXo'.includes(conv)) t = mod === 'l' ? { k: 'int', nome: 'unsigned long' } : mod === 'z' ? SIZE_T : mod === 'll' ? { k: 'int', nome: 'unsigned long long' } : { k: 'int', nome: 'unsigned int' };
  else if ('feEgG'.includes(conv)) t = tipo === 'scanf' ? (mod === 'l' ? DOUBLE : { k: 'float' }) : DOUBLE;
  else if (conv === 'c') t = tipo === 'scanf' ? CHAR : INT;
  else if (conv === 's') t = tipo === 'scanf' ? CHAR : CHAR_P;
  else if (conv === 'p') t = VOID_P;
  if (!t) return null;
  if (tipo === 'scanf') return conv === 's' || conv === 'c' ? ptr(CHAR) : ptr(t);
  return t;
}

function formatoAceita(esperado: TipoC, at: TipoC, tipo: 'printf' | 'scanf'): boolean {
  if (esperado.k === 'ptr' && at.k === 'ptr') {
    if (esperado.alvo.k === 'void') return true;
    if (tipo === 'printf' && esperado.alvo.k === 'int' && esperado.alvo.nome === 'char') return at.alvo.k === 'int' && tamanho(at.alvo) === 1;
    return mesmoTipo({ ...esperado.alvo, constante: false } as TipoC, { ...at.alvo, constante: false } as TipoC) || (esperado.alvo.k === 'int' && at.alvo.k === 'int' && tamanho(esperado.alvo) === tamanho(at.alvo) && esperado.alvo.nome.replace('unsigned ', '') === at.alvo.nome.replace('unsigned ', ''));
  }
  if (esperado.k === 'int' && at.k === 'int') return tamanho(esperado) === tamanho(at) && (esperado.nome === at.nome || esperado.nome.replace('unsigned ', '').replace('long long', 'long') === at.nome.replace('unsigned ', '').replace('long long', 'long'));
  if (ehReal(esperado) && ehReal(at)) return true;
  return false;
}

function especParaTipo(at: TipoC, mod: string, conv: string): string | null {
  void mod; void conv;
  if (at.k === 'ptr' && at.alvo.k === 'int' && tamanho(at.alvo) === 1) return '%s';
  if (at.k === 'ptr') return '%p';
  if (at.k === 'double') return '%f';
  if (at.k === 'int') {
    if (at.apelido === 'size_t') return '%zu';
    if (at.nome === 'long') return '%ld';
    if (at.nome === 'unsigned long') return '%lu';
    if (at.nome === 'unsigned int') return '%u';
    if (at.nome === 'int') return '%d';
  }
  return null;
}

/** Se o fim da função só é alcançado sem `return`. */
function termina(s: Stmt): boolean {
  switch (s.k) {
    case 'return': return true;
    case 'bloco': return s.corpo.some(termina);
    case 'if': return !!s.senao && termina(s.entao) && termina(s.senao);
    case 'while': case 'for': {
      const c = s.k === 'while' ? s.c : s.c;
      const sempre = !c || (c.k === 'num' && c.v !== 0);
      return sempre && !temBreak(s.corpo);
    }
    case 'do': return (s.c.k === 'num' && s.c.v !== 0 && !temBreak(s.corpo)) || termina(s.corpo);
    case 'expr': return s.e.k === 'call' && s.e.f.k === 'id' && !!NATIVAS[s.e.f.nome]?.naoVolta;
    default: return false;
  }
}

function temBreak(s: Stmt): boolean {
  switch (s.k) {
    case 'break': return true;
    case 'bloco': return s.corpo.some(temBreak);
    case 'if': return temBreak(s.entao) || (!!s.senao && temBreak(s.senao));
    case 'case': case 'default': return temBreak(s.s);
    default: return false;
  }
}

/** A distância de edição do gcc: a troca de vizinhas conta uma, e só maiúscula conta meia. */
function distancia(a: string, b: string): number {
  const m = a.length, n = b.length;
  const d: number[][] = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0) * 2));
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) {
    const custo = a[i - 1] === b[j - 1] ? 0 : a[i - 1].toLowerCase() === b[j - 1].toLowerCase() ? 1 : 2;
    d[i][j] = Math.min(d[i - 1][j] + 2, d[i][j - 1] + 2, d[i - 1][j - 1] + custo);
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 2);
  }
  return d[m][n];
}

export function melhorNome(alvo: string, candidatos: string[]): string | null {
  let melhor: string | null = null, md = Infinity;
  for (const c of new Set(candidatos)) {
    if (c === alvo || !c) continue;
    const maior = Math.max(alvo.length, c.length), menor = Math.min(alvo.length, c.length);
    if (maior <= 1) continue;
    const corte = (maior - menor <= 1 ? Math.max(Math.floor(maior / 3), 1) : Math.floor((maior + 2) / 3)) * 2;
    const dd = distancia(alvo, c);
    if (dd <= corte && dd < md) { md = dd; melhor = c; }
  }
  return melhor;
}

export { ErroDeCompilacao };
