import {
  diagnostico, ajuda, ForaDoSimuladorRust,
  type DiagnosticoRust, type Trecho, type Fonte, type Rotulo, type Filho,
} from './rustLexico';
import type {
  ArquivoRust, Item, ItemFn, ItemImpl, ItemStruct, ItemEnum, ItemTraco, TipoAst, Caminho, Genericos, Expr, Padrao, Bloco,
} from './rustSintaxe';
import {
  Unificador, Tracos, nomeDoTipo, prim, ref, adt, UNIT, NUNCA, ERRO, STRING, STR, BOOL, USIZE, INTEIROS, DECIMAIS,
  type Tipo, type InfoDeAdt,
} from './rustTipos';
import { CAMINHOS_DO_STD, MODULOS_DO_STD, PRELUDIO } from './rustBiblioteca';

/**
 * O analisador do simulador de Rust da CC-SI004: os nomes, os tipos e o que
 * cada chamada chama.
 *
 * O que ele grava em `Anotacoes` é o que o verificador de empréstimo e o
 * executor leem depois sem refazer conta nenhuma: o tipo de cada expressão,
 * a variável que cada nome é, o método que cada `.nome()` chama e com que
 * ajuste o recebedor entra (`&v`, `&mut v`, `*r`), e o modo de cada nome num
 * padrão (por valor ou por referência — é o `match &opcao` que deixa `x` ser
 * `&T` sem ninguém escrever `ref`).
 *
 * Erra só quando sabe. O que ele não consegue tipar vira `{erro}`, e erro não
 * gera outro erro: uma mensagem errada sobre um programa certo é pior do que
 * deixar passar um errado, que estoura ao rodar de qualquer jeito.
 */

export interface Local {
  id: number;
  nome: string;
  mut: boolean;
  tipo: Tipo;
  t: Trecho;
  /** O trecho do `mut`, para a sugestão de tirá-lo. */
  tMut?: Trecho;
  /** O padrão inteiro do `let` (para "binding declared here"). */
  fn: InfoFn;
  param?: boolean;
  /** Por referência: `ref x`, ou o modo que o `match &v` dá. */
  modo: 'valor' | 'ref' | 'refMut';
  /** Nasceu de um `let` sem valor. */
  semValor?: boolean;
  /** O `self` de um método. */
  eu?: boolean;
  /** Profundidade do bloco em que foi declarado (para a ordem de sair de cena). */
  bloco: number;
  /** Local capturado por um fecho e o fecho que o declarou. */
  fecho?: number;
}

export interface InfoFn {
  nome: string;
  /** `main`, `Unidade::nova`, `Vec::push`. É o nome do nativo no executor. */
  chave: string;
  item?: ItemFn;
  std: boolean;
  genericos: { nome: string; limites: Limite[] }[];
  vidas: string[];
  eu?: 'ref' | 'mut' | 'val';
  params: Tipo[];
  ret: Tipo;
  dono?: { tipo: Tipo; impl?: InfoImpl; traco?: string };
  usado: boolean;
  /** Fn declarada num traço: o corpo é o padrão. */
  doTraco?: InfoTraco;
  arq?: string;
}

export interface Limite { traco: string; sig?: { params: Tipo[]; ret: Tipo } }

export interface InfoAdt extends InfoDeAdt {
  std: boolean;
  item?: ItemStruct | ItemEnum;
  vidas: string[];
  campos?: { nome: string; tipo: Tipo; pub: boolean; t: Trecho }[];
  tupla?: Tipo[];
  unidade?: boolean;
  variantes?: { nome: string; campos?: { nome: string; tipo: Tipo; t: Trecho }[]; tupla?: Tipo[]; t: Trecho; construida: boolean }[];
  construida: boolean;
  lidos: Set<string>;
  arq?: string;
}

export interface InfoTraco { nome: string; item?: ItemTraco; std: boolean; metodos: Map<string, InfoFn>; supers: string[]; usado: boolean }
export interface InfoImpl { item?: ItemImpl; genericos: { nome: string; limites: Limite[] }[]; alvo: Tipo; traco?: string; metodos: Map<string, InfoFn>; std: boolean; derivado?: boolean }

export type Resolucao =
  | { k: 'local'; local: Local }
  | { k: 'fn'; fn: InfoFn; inst?: Map<string, Tipo> }
  | { k: 'variante'; adt: InfoAdt; variante: string; args: Tipo[] }
  | { k: 'estrutura'; adt: InfoAdt; args: Tipo[] }
  | { k: 'const'; nome: string; valor?: Expr; tipo: Tipo; std?: string }
  | { k: 'erro' };

export interface AlvoDoMetodo {
  fn: InfoFn;
  /** Quantos `*` o recebedor leva antes do método (derefs automáticos). */
  derefs: number;
  /** `&` ou `&mut` que o rustc pôs sozinho. */
  autoref?: 'ref' | 'mut';
  /** O tipo em que o método foi achado (depois dos derefs). */
  tipoDoRecebedor: Tipo;
  /** Chamada por um traço: o executor acha o corpo pelo tipo de verdade. */
  dinamico?: string;
}

export interface Anotacoes {
  tipos: Map<number, Tipo>;
  caminhos: Map<number, Resolucao>;
  metodos: Map<number, AlvoDoMetodo>;
  /** Padrão de nome → local. */
  locais: Map<number, Local>;
  /** Padrões de variante e de estrutura → o adt. */
  padroes: Map<number, { adt?: InfoAdt; variante?: string; deref?: number }>;
  /** Fecho → as variáveis de fora que ele usa e como. */
  capturas: Map<number, Map<Local, 'ler' | 'mudar' | 'mover'>>;
  /** Nome capturado num formato (`{nome}`): o buraco → o local. */
  formatos: Map<string, Local>;
  /** Campos: o índice e o adt. */
  campos: Map<number, { adt?: InfoAdt; derefs: number; indice?: number }>;
  /** O tipo de `e?`: de que tipo é o erro que sai, para a conversão. */
  coercoes: Map<number, 'str' | 'slice' | 'dyn' | 'box-dyn'>;
}

export const novasAnotacoes = (): Anotacoes => ({
  tipos: new Map(), caminhos: new Map(), metodos: new Map(), locais: new Map(), padroes: new Map(),
  capturas: new Map(), formatos: new Map(), campos: new Map(), coercoes: new Map(),
});

/** O programa inteiro depois da análise: as funções e as tabelas que o executor lê. */
export interface Programa {
  fns: Map<string, InfoFn>;
  adts: Map<string, InfoAdt>;
  tracos: Map<string, InfoTraco>;
  impls: InfoImpl[];
  anot: Anotacoes;
  u: Unificador;
  tracosDe: Tracos;
  consts: Map<string, { tipo: Tipo; e: Expr }>;
  /** Funções com erro de tipo: o verificador de empréstimo pula, como o rustc. */
  manchadas: Set<InfoFn>;
  locais: Local[];
}

/** A distância de edição que o rustc usa para sugerir um nome parecido. */
export function distancia(a: string, b: string): number {
  const x = Array.from(a), y = Array.from(b);
  const d = Array.from({ length: x.length + 1 }, (_, i) => [i, ...Array(y.length).fill(0)]);
  for (let j = 1; j <= y.length; j++) d[0][j] = j;
  for (let i = 1; i <= x.length; i++) {
    for (let j = 1; j <= y.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && x[i - 1] === y[j - 2] && x[i - 2] === y[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[x.length][y.length];
}

/** O `edit_distance_with_substrings` do rustc: quem contém o outro fica mais perto,
 * e é por isso que `lenght` acha `len`, a três letras de distância. */
function distanciaComPedacos(a: string, b: string): number {
  const n = Array.from(a).length, m = Array.from(b).length;
  const grande = n * 2 < m || m * 2 < n;
  const dif = Math.abs(m - n);
  const pontos = distancia(a, b) - dif;
  if (pontos === 0 && dif > 0 && !grande) return 1;
  return grande ? pontos + dif : pontos + Math.floor((dif + 1) / 2);
}

/** O `find_best_match_for_name` do rustc: o mesmo nome com outra caixa, ou o mais perto dentro do limite. */
export function nomeParecido(nome: string, candidatos: string[]): string | undefined {
  const igualCaixa = candidatos.find(c => c.toLowerCase() === nome.toLowerCase() && c !== nome);
  if (igualCaixa) return igualCaixa;
  const limite = Math.max(1, Math.floor(Array.from(nome).length / 3));
  let melhor: string | undefined;
  let md = Infinity;
  for (const c of candidatos) {
    if (c === nome) continue;
    const d = distanciaComPedacos(nome, c);
    if (d <= limite && d < md) { md = d; melhor = c; }
  }
  if (melhor) return melhor;
  const ordenado = (s: string) => [...s].sort().join('');
  return candidatos.find(c => c.length === nome.length && ordenado(c) === ordenado(nome) && c !== nome);
}

export class ErroForaRust extends ForaDoSimuladorRust {}

export const tipoDescrito = (t: Tipo, u: Unificador): string => {
  const r = u.raso(t);
  if (r.k === 'var') {
    const v = u.vars.get(r.id);
    if (v?.especie === 'int') return 'integer';
    if (v?.especie === 'float') return 'floating-point number';
  }
  return `\`${nomeDoTipo(u.resolver(t), u)}\``;
};

/** O que o analisador sabe dos nomes de fora de uma função. */
export class Global {
  u = new Unificador();
  adts = new Map<string, InfoAdt>();
  tracos = new Map<string, InfoTraco>();
  fns = new Map<string, InfoFn>();
  impls: InfoImpl[] = [];
  consts = new Map<string, { tipo: Tipo; e: Expr; t: Trecho; usado: boolean }>();
  usos = new Map<string, { caminho: string; t: Trecho; usado: boolean; texto: string }>();
  tracosDe: Tracos;
  diags: DiagnosticoRust[] = [];
  fontes = new Map<string, Fonte>();
  constructor() { this.tracosDe = new Tracos(this.adts, this.u); }

  erro(codigo: string | undefined, msg: string, rotulos: Rotulo[], filhos: Filho[] = [], fase = 3): DiagnosticoRust {
    const d = diagnostico('error', msg, rotulos, { codigo, filhos, fase });
    this.diags.push(d);
    return d;
  }

  aviso(msg: string, rotulos: Rotulo[], filhos: Filho[] = [], fase = 9): DiagnosticoRust {
    const d = diagnostico('warning', msg, rotulos, { filhos, fase });
    this.diags.push(d);
    return d;
  }

  // ------------- coleta -------------

  coletar(a: ArquivoRust, std: boolean) {
    this.fontes.set(a.arq, a.fonte);
    // primeiro os nomes dos tipos e traços, depois o que depende deles
    for (const it of a.itens) {
      if (it.k === 'struct' || it.k === 'enum') {
        const g = it.genericos;
        const info: InfoAdt = {
          nome: it.nome, tipo: it.k, derive: new Set(it.attrs.derive.map(d => d.nome)), impls: new Set(), genericos: g.tipos.map(x => x.nome),
          std, item: it, vidas: g.vidas.map(v => v.nome), construida: false, lidos: new Set(), arq: a.arq,
        };
        if (this.adts.has(it.nome) && !std) {
          this.erro('E0428', `the name \`${it.nome}\` is defined multiple times`, [{ trecho: it.tNome, texto: `\`${it.nome}\` redefined here`, primario: true }], [], 2);
          continue;
        }
        this.adts.set(it.nome, info);
      }
      if (it.k === 'trait') this.tracos.set(it.nome, { nome: it.nome, item: it, std, metodos: new Map(), supers: it.supers.map(s => s.seg[s.seg.length - 1].nome), usado: false });
    }
    for (const it of a.itens) {
      if (it.k === 'use' && !std) this.coletarUso(it.caminhos, it.t);
    }
    for (const it of a.itens) {
      if (it.k === 'struct' || it.k === 'enum') this.completarAdt(it);
    }
    for (const it of a.itens) {
      switch (it.k) {
        case 'fn': {
          const f = this.infoDeFn(it, std, undefined, a.arq);
          if (this.fns.has(it.nome) && !std) {
            this.erro('E0428', `the name \`${it.nome}\` is defined multiple times`, [{ trecho: it.tNome, texto: `\`${it.nome}\` redefined here`, primario: true }], [], 2);
            break;
          }
          this.fns.set(it.nome, f);
          break;
        }
        case 'trait': {
          const tr = this.tracos.get(it.nome)!;
          for (const f of it.fns) {
            const info = this.infoDeFn(f, std, { tipo: { k: 'param', nome: 'Self', limites: [it.nome] }, traco: it.nome }, a.arq);
            info.doTraco = tr;
            tr.metodos.set(f.nome, info);
          }
          break;
        }
        case 'impl': this.coletarImpl(it, std, a.arq); break;
        case 'const': this.consts.set(it.nome, { tipo: this.tipoDeAst(it.tipo, new Map()), e: it.e, t: it.tNome, usado: false }); break;
        case 'mod': throw new ErroForaRust('[simulador] Os módulos (mod) não fazem parte deste simulador: escreva tudo em src/main.rs.');
      }
    }
    // derive: Clone, Debug, PartialEq... viram traços implementados
    for (const it of a.itens) {
      if ((it.k === 'struct' || it.k === 'enum') && !std) {
        for (const d of it.attrs.derive) {
          if (!['Debug', 'Clone', 'Copy', 'PartialEq', 'Eq', 'PartialOrd', 'Ord', 'Hash', 'Default'].includes(d.nome)) {
            this.erro(undefined, `cannot find derive macro \`${d.nome}\` in this scope`, [{ trecho: d.t, texto: '', primario: true }], [], 2);
          }
          if (d.nome === 'Copy' && !it.attrs.derive.some(x => x.nome === 'Clone')) {
            this.erro('E0277', `the trait bound \`${it.nome}: Clone\` is not satisfied`, [{ trecho: d.t, texto: `the trait \`Clone\` is not implemented for \`${it.nome}\``, primario: true }], [], 3);
          }
        }
      }
    }
  }

  coletarUso(caminhos: { c: string[]; alias?: string; glob?: boolean; t: Trecho }[], tUso: Trecho) {
    for (const c of caminhos) {
      const completo = c.c.join('::');
      if (c.glob) {
        // use Cor::*; use std::io::*;
        const ultimo = c.c[c.c.length - 1];
        const adt = this.adts.get(ultimo);
        if (adt?.tipo === 'enum') {
          for (const v of (adt.item as ItemEnum).variantes) this.usos.set(v.nome, { caminho: `${ultimo}::${v.nome}`, t: c.t, usado: true, texto: completo + '::*' });
        }
        continue;
      }
      const nome = c.alias ?? c.c[c.c.length - 1];
      if (c.c[0] === 'std' || c.c[0] === 'core') {
        const dest = CAMINHOS_DO_STD[completo.replace(/^core::/, 'std::')];
        if (dest || MODULOS_DO_STD.has(completo)) {
          this.usos.set(nome, { caminho: dest ?? completo, t: c.t, usado: false, texto: completo });
          continue;
        }
        if (completo === 'std::fmt::self' || completo === 'std::io::self') {
          this.usos.set(completo.split('::')[1], { caminho: completo.replace('::self', ''), t: c.t, usado: false, texto: completo.replace('::self', '') });
          continue;
        }
        throw new ErroForaRust(`[simulador] O caminho ${completo} da biblioteca padrão não faz parte deste simulador.`);
      }
      if (c.c[0] === 'crate' || c.c[0] === 'self') {
        this.usos.set(nome, { caminho: c.c.slice(1).join('::'), t: c.t, usado: true, texto: completo });
        continue;
      }
      // use Cor::Azul;
      if (this.adts.has(c.c[0])) {
        this.usos.set(nome, { caminho: completo, t: c.t, usado: false, texto: completo });
        continue;
      }
      this.erro('E0432', `unresolved import \`${c.c[0]}\``, [{ trecho: c.t, texto: `use of unresolved module or unlinked crate \`${c.c[0]}\``, primario: true }],
        [ajuda(`you might be missing a crate named \`${c.c[0]}\`, add it to your project and import it in your code`)], 2);
      void tUso;
    }
  }

  completarAdt(it: ItemStruct | ItemEnum) {
    const info = this.adts.get(it.nome)!;
    const ps = new Map(it.genericos.tipos.map(g => [g.nome, { k: 'param', nome: g.nome, limites: g.limites.map(l => l.seg[l.seg.length - 1].nome) } as Tipo]));
    const vidasPermitidas = new Set(it.genericos.vidas.map(v => v.nome));
    if (it.k === 'struct') {
      if (it.campos) info.campos = it.campos.map(c => ({ nome: c.nome, tipo: this.tipoDeAst(c.tipo, ps, vidasPermitidas, true), pub: c.pub, t: c.t }));
      else if (it.tupla) info.tupla = it.tupla.map(c => this.tipoDeAst(c.tipo, ps, vidasPermitidas, true));
      else info.unidade = true;
      (info as InfoAdt & { camposTipos?: Tipo[] }).camposTipos = [...(info.campos?.map(c => c.tipo) ?? []), ...(info.tupla ?? [])];
    } else {
      info.variantes = it.variantes.map(v => ({
        nome: v.nome, t: v.t, construida: false,
        campos: v.campos?.map(c => ({ nome: c.nome, tipo: this.tipoDeAst(c.tipo, ps, vidasPermitidas, true), t: c.t })),
        tupla: v.tupla?.map(c => this.tipoDeAst(c.tipo, ps, vidasPermitidas, true)),
      }));
    }
    // para o temDrop: o que a estrutura guarda dentro
    Object.assign(info, { camposDeDrop: [...(info.campos?.map(c => c.tipo) ?? []), ...(info.tupla ?? []), ...(info.variantes?.flatMap(v => [...(v.campos?.map(c => c.tipo) ?? []), ...(v.tupla ?? [])]) ?? [])] });
  }

  limitesDe(g: Genericos, ps: Map<string, Tipo>, vidas: Set<string>): { nome: string; limites: Limite[] }[] {
    return g.tipos.map(x => ({
      nome: x.nome,
      limites: x.limites.map(l => {
        const s = l.seg[l.seg.length - 1];
        if (['Fn', 'FnMut', 'FnOnce'].includes(s.nome) && s.args && s.args.length === 2) {
          const [pa, re] = s.args as TipoAst[];
          const params = pa.k === 'tupla' ? pa.itens.map(t => this.tipoDeAst(t, ps, vidas)) : [this.tipoDeAst(pa, ps, vidas)];
          return { traco: s.nome, sig: { params, ret: this.tipoDeAst(re, ps, vidas) } };
        }
        if (!this.tracos.has(s.nome) && !['Sized', 'Send', 'Sync', 'AsRef', 'Into', 'From', 'IntoIterator', 'Iterator', 'Fn', 'FnMut', 'FnOnce'].includes(s.nome)) {
          this.erro('E0405', `cannot find trait \`${s.nome}\` in this scope`, [{ trecho: s.t, texto: 'not found in this scope', primario: true }], [], 2);
        }
        const tr = this.tracos.get(s.nome);
        if (tr) tr.usado = true;
        return { traco: s.nome };
      }),
    }));
  }

  infoDeFn(it: ItemFn, std: boolean, dono: InfoFn['dono'], arq: string, implGen: { nome: string; limites: Limite[] }[] = []): InfoFn {
    const ps = new Map<string, Tipo>();
    for (const g of implGen) ps.set(g.nome, { k: 'param', nome: g.nome, limites: g.limites.map(l => l.traco) });
    for (const g of it.genericos.tipos) ps.set(g.nome, { k: 'param', nome: g.nome, limites: g.limites.map(l => l.seg[l.seg.length - 1].nome) });
    if (dono) ps.set('Self', dono.tipo);
    const vidas = new Set([...it.genericos.vidas.map(v => v.nome), ...((dono?.impl?.item?.genericos.vidas ?? []).map(v => v.nome))]);
    const gens = [...implGen, ...this.limitesDe(it.genericos, ps, vidas)];
    // impl Trait nos parâmetros: um genérico sem nome
    const params = it.params.map((p, i) => {
      if (p.tipo.k === 'impl' || (p.tipo.k === 'ref' && p.tipo.alvo.k === 'impl')) {
        const imp = (p.tipo.k === 'impl' ? p.tipo : (p.tipo as { alvo: TipoAst }).alvo) as { k: 'impl'; c: Caminho };
        const nome = `impl#${i}`;
        const s = imp.c.seg[imp.c.seg.length - 1];
        const lim: Limite = ['Fn', 'FnMut', 'FnOnce'].includes(s.nome) && s.args?.length === 2
          ? { traco: s.nome, sig: { params: ((s.args[0] as TipoAst) as { itens: TipoAst[] }).itens.map(t => this.tipoDeAst(t, ps, vidas)), ret: this.tipoDeAst(s.args[1] as TipoAst, ps, vidas) } }
          : { traco: s.nome };
        gens.push({ nome, limites: [lim] });
        const tp: Tipo = { k: 'param', nome, limites: [lim.traco] };
        ps.set(nome, tp);
        return p.tipo.k === 'impl' ? tp : ref(tp, p.tipo.mut);
      }
      return this.tipoDeAst(p.tipo, ps, vidas);
    });
    if (!std && it.ret) this.conferirElisao(it);
    let ret = it.ret ? this.tipoDeAst(it.ret, ps, vidas) : UNIT;
    if (it.ret?.k === 'impl') ret = this.tipoDeAst(it.ret, ps, vidas);
    const chave = dono ? `${chaveDoTipo(dono.tipo)}::${it.nome}` : it.nome;
    return {
      nome: it.nome, chave, item: it, std, genericos: gens, vidas: [...vidas], eu: it.eu ? (it.eu.ref ? (it.eu.mut ? 'mut' : 'ref') : 'val') : undefined,
      params, ret, dono, usado: false, arq,
    };
  }

  /**
   * A regra de elisão do rustc: a referência devolvida sem tempo de vida vem
   * do `&self`, ou do único tempo de vida que entra. Com dois, o compilador
   * não sabe de qual dos dois ela sai — é o E0106 que a lição de tempo de vida
   * existe para mostrar.
   */
  conferirElisao(it: ItemFn) {
    const semVida: TipoAst[] = [];
    const refsDe = (t: TipoAst, out: TipoAst[]) => {
      if (t.k === 'ref') { out.push(t); refsDe(t.alvo, out); }
      else if (t.k === 'tupla') t.itens.forEach(x => refsDe(x, out));
      else if (t.k === 'arranjo') refsDe(t.item, out);
      else if (t.k === 'caminho') for (const s of t.c.seg) for (const a of s.args ?? []) if ('k' in a) refsDe(a as TipoAst, out);
    };
    const doRet: TipoAst[] = [];
    refsDe(it.ret!, doRet);
    for (const r of doRet) if (r.k === 'ref' && !r.vida) semVida.push(r);
    if (!semVida.length) return;
    if (it.eu?.ref) return;
    const entram = new Set<string>();
    const comRef: { nome: string; t: TipoAst; refs: TipoAst[] }[] = [];
    it.params.forEach((p, i) => {
      const rs: TipoAst[] = [];
      refsDe(p.tipo, rs);
      if (!rs.length) return;
      for (const r of rs) entram.add(r.k === 'ref' && r.vida ? r.vida : `#${i}:${r.t.lo}`);
      comRef.push({ nome: p.pat.k === 'nome' ? p.pat.nome : '_', t: p.tipo, refs: rs });
    });
    if (entram.size === 1) return;
    const prim = semVida[0];
    const rotulos = [
      ...comRef.map(c => ({ trecho: c.t.t, texto: '', primario: false })),
      { trecho: { ...prim.t, hi: prim.t.lo + 1 }, texto: 'expected named lifetime parameter', primario: true },
    ];
    const fonte = this.fontes.get(prim.t.arq);
    const lin = fonte ? fonte.linhaDe(prim.t.lo) : 1;
    if (!comRef.length) {
      const alvo = (prim as { alvo: TipoAst }).alvo;
      const linha = fonte?.linha(lin) ?? '';
      const ini = fonte ? fonte.inicios[lin - 1] : 0;
      const letras = Array.from(linha);
      const sem = letras.slice(0, prim.t.lo - ini).join('') + letras.slice(alvo.t.lo - ini).join('');
      this.erro('E0106', 'missing lifetime specifier', rotulos, [
        { nivel: 'help', msg: "this function's return type contains a borrowed value, but there is no value for it to be borrowed from" },
        { nivel: 'help', msg: "consider using the `'static` lifetime, but this is uncommon unless you're returning a borrowed value from a `const` or a `static`", trocas: semVida.map(r => ({ trecho: { arq: r.t.arq, lo: r.t.lo + 1, hi: r.t.lo + 1 }, por: "'static " })) },
        { nivel: 'help', msg: 'instead, you are more likely to want to return an owned value', pronto: ['help: instead, you are more likely to want to return an owned value', '{calha} |', `{n:${lin}} - ${linha}`, `{n:${lin}} + ${sem}`, '{calha} |'] },
      ], 2);
      return;
    }
    const nomes = comRef.map(c => `\`${c.nome}\``);
    const lista = nomes.length === 2 ? `${nomes[0]} or ${nomes[1]}` : `${nomes.slice(0, -1).join(', ')}, or ${nomes[nomes.length - 1]}`;
    const trocas = [
      it.genericos.t ? { trecho: { arq: it.tNome.arq, lo: it.genericos.t.lo + 1, hi: it.genericos.t.lo + 1 }, por: "'a, " } : { trecho: { arq: it.tNome.arq, lo: it.tNome.hi, hi: it.tNome.hi }, por: "<'a>" },
      ...comRef.flatMap(c => c.refs.filter(r => r.k === 'ref' && !r.vida).map(r => ({ trecho: { arq: r.t.arq, lo: r.t.lo + 1, hi: r.t.lo + 1 }, por: "'a " }))),
      ...semVida.map(r => ({ trecho: { arq: r.t.arq, lo: r.t.lo + 1, hi: r.t.lo + 1 }, por: "'a " })),
    ];
    this.erro('E0106', 'missing lifetime specifier', rotulos, [
      { nivel: 'help', msg: `this function's return type contains a borrowed value, but the signature does not say whether it is borrowed from ${lista}` },
      { nivel: 'help', msg: "consider introducing a named lifetime parameter", trocas },
    ], 2);
  }

  coletarImpl(it: ItemImpl, std: boolean, arq: string) {
    const ps = new Map<string, Tipo>();
    const vidas = new Set(it.genericos.vidas.map(v => v.nome));
    for (const g of it.genericos.tipos) ps.set(g.nome, { k: 'param', nome: g.nome, limites: g.limites.map(l => l.seg[l.seg.length - 1].nome) });
    const alvo = this.tipoDeAst(it.alvo, ps, vidas, true);
    const gens = this.limitesDe(it.genericos, ps, vidas);
    const tracoNome = it.traco ? it.traco.seg[it.traco.seg.length - 1].nome : undefined;
    const info: InfoImpl = { item: it, genericos: gens, alvo, traco: tracoNome, metodos: new Map(), std };
    if (tracoNome) {
      const tr = this.tracos.get(tracoNome);
      if (!tr) {
        this.erro('E0405', `cannot find trait \`${tracoNome}\` in this scope`, [{ trecho: it.traco!.t, texto: 'not found in this scope', primario: true }], [], 2);
        return;
      }
      tr.usado = true;
      if (alvo.k === 'adt') this.adts.get(alvo.nome)?.impls.add(tracoNome);
    }
    for (const f of it.fns) {
      const fi = this.infoDeFn(f, std, { tipo: alvo, impl: info, traco: tracoNome }, arq, gens);
      info.metodos.set(f.nome, fi);
      if (!std) this.fns.set(fi.chave + (tracoNome ? `#${tracoNome}` : ''), fi);
    }
    this.impls.push(info);
    if (tracoNome && !std) {
      const tr = this.tracos.get(tracoNome)!;
      if (tr.item) {
        const faltam = tr.item.fns.filter(f => !f.corpo && !info.metodos.has(f.nome)).map(f => f.nome);
        if (faltam.length && !tr.std) {
          const lista = faltam.map(n => `\`${n}\``).join(', ');
          this.erro('E0046', `not all trait items implemented, missing: ${lista}`, [
            { trecho: it.tCabeca, texto: `missing ${lista} in implementation`, primario: true },
            ...tr.item.fns.filter(f => faltam.includes(f.nome)).map(f => ({ trecho: f.tAssinatura, texto: `\`${f.nome}\` from trait` })),
          ]);
        }
        for (const f of it.fns) {
          if (!tr.item.fns.some(g => g.nome === f.nome)) {
            this.erro('E0407', `method \`${f.nome}\` is not a member of trait \`${tracoNome}\``, [{ trecho: f.t, texto: `not a member of trait \`${tracoNome}\``, primario: true }], [], 2);
          }
        }
      } else if (tr.std) {
        const esperados: Record<string, string[]> = { Display: ['fmt'], Debug: ['fmt'], Clone: ['clone'], Drop: ['drop'], PartialEq: ['eq'], Default: ['default'] };
        const faltam = (esperados[tracoNome] ?? []).filter(n => !info.metodos.has(n));
        if (faltam.length) {
          this.erro('E0046', `not all trait items implemented, missing: ${faltam.map(n => `\`${n}\``).join(', ')}`, [{ trecho: it.tCabeca, texto: `missing ${faltam.map(n => `\`${n}\``).join(', ')} in implementation`, primario: true }],
            [ajuda(`implement the missing item: \`fn ${faltam[0]}(&self, _: &mut Formatter<'_>) -> Result<(), std::fmt::Error> { todo!() }\``)]);
        }
      }
    }
  }

  // ------------- tipos escritos -------------

  tipoDeAst(t: TipoAst, ps: Map<string, Tipo>, vidas: Set<string> = new Set(), campo = false): Tipo {
    switch (t.k) {
      case 'ref': {
        if (t.vida && t.vida !== "'static" && t.vida !== "'_" && !vidas.has(t.vida)) {
          this.erro('E0261', `use of undeclared lifetime name \`${t.vida}\``, [{ trecho: { ...t.t, lo: t.t.lo + 1, hi: t.t.lo + 1 + Array.from(t.vida).length }, texto: `undeclared lifetime`, primario: true }], [], 2);
        }
        if (campo && !t.vida) {
          this.erro('E0106', 'missing lifetime specifier', [{ trecho: { ...t.t, hi: t.t.lo + 1 }, texto: 'expected named lifetime parameter', primario: true }], [], 2);
        }
        return { k: 'ref', mut: t.mut, alvo: this.tipoDeAst(t.alvo, ps, vidas, false), vida: t.vida };
      }
      case 'tupla': return { k: 'tupla', itens: t.itens.map(x => this.tipoDeAst(x, ps, vidas, campo)) };
      case 'arranjo': {
        let n: number | undefined;
        if (t.tam) {
          if (t.tam.k === 'lit' && t.tam.tipo === 'int') n = Number(t.tam.valor);
          else if (t.tam.k === 'caminho' && this.consts.has(t.tam.c.seg[0].nome)) {
            const c = this.consts.get(t.tam.c.seg[0].nome)!;
            c.usado = true;
            if (c.e.k === 'lit') n = Number(c.e.valor);
          } else throw new ErroForaRust('[simulador] O tamanho de um arranjo tem de ser um número ou uma constante.');
        }
        return { k: 'arranjo', item: this.tipoDeAst(t.item, ps, vidas, campo), n };
      }
      case 'nunca': return NUNCA;
      case 'inferir': return this.u.nova();
      case 'dyn': return { k: 'dyn', traco: this.nomeDoTraco(t.c) };
      case 'impl': {
        const nome = this.nomeDoTraco(t.c);
        return { k: 'param', nome: `impl ${nome}`, limites: [nome] };
      }
      case 'fn': return { k: 'fn', params: t.params.map(x => this.tipoDeAst(x, ps, vidas)), ret: t.ret ? this.tipoDeAst(t.ret, ps, vidas) : UNIT };
      case 'caminho': return this.tipoDeCaminho(t.c, ps, vidas, campo);
    }
  }

  nomeDoTraco(c: Caminho): string {
    const n = c.seg[c.seg.length - 1].nome;
    const uso = this.usos.get(c.seg[0].nome);
    if (uso) uso.usado = true;
    if (!this.tracos.has(n) && !['Fn', 'FnMut', 'FnOnce', 'Iterator'].includes(n)) {
      this.erro('E0405', `cannot find trait \`${n}\` in this scope`, [{ trecho: c.seg[c.seg.length - 1].t, texto: 'not found in this scope', primario: true }], [], 2);
    }
    const tr = this.tracos.get(n);
    if (tr) tr.usado = true;
    return n;
  }

  tipoDeCaminho(c: Caminho, ps: Map<string, Tipo>, vidas: Set<string>, campo: boolean): Tipo {
    const segs = c.seg;
    const ultimo = segs[segs.length - 1];
    const args = (ultimo.args ?? []).filter((a): a is TipoAst => 'k' in a).map(a => this.tipoDeAst(a, ps, vidas, campo));
    const vidasArgs = (ultimo.args ?? []).filter((a): a is { vida: string; t: Trecho } => !('k' in a)).map(a => a.vida);
    let nome = segs.map(s => s.nome).join('::');
    if (segs.length === 1) {
      const p = ps.get(nome);
      if (p) return p;
      const uso = this.usos.get(nome);
      if (uso && !this.adts.has(nome)) { uso.usado = true; nome = uso.caminho; }
      else if (uso) uso.usado = true;
    } else {
      // fmt::Result, io::Result<T>, std::collections::HashMap<K, V>
      const uso = this.usos.get(segs[0].nome);
      if (uso) { uso.usado = true; nome = `${uso.caminho.replace(/^std::/, '')}::${segs.slice(1).map(s => s.nome).join('::')}`; }
      const completo = CAMINHOS_DO_STD[nome] ?? CAMINHOS_DO_STD[`std::${nome}`];
      if (completo) nome = completo;
      if (nome.startsWith('std::')) nome = nome.split('::').pop()!;
    }
    if (nome === 'fmt::Result') return adt('Result', UNIT, adt('FmtError'));
    if (nome === 'io::Result') return adt('Result', args[0] ?? UNIT, adt('IoError'));
    if (nome === 'Self') {
      const s = ps.get('Self');
      if (s) return s;
      this.erro('E0411', 'cannot find type `Self` in this scope', [{ trecho: ultimo.t, texto: '`Self` is only available in impls, traits, and type definitions', primario: true }], [], 2);
      return ERRO;
    }
    if (INTEIROS.includes(nome) || DECIMAIS.includes(nome) || ['bool', 'char', 'str'].includes(nome)) return prim(nome);
    const info = this.adts.get(nome);
    if (info) {
      if (info.genericos.length !== args.length && !(info.std && args.length === 0)) {
        if (args.length === 0 && info.genericos.length) {
          return adt(nome, ...info.genericos.map(() => this.u.nova()));
        }
        this.erro('E0107', `${info.tipo} takes ${info.genericos.length} generic argument${info.genericos.length === 1 ? '' : 's'} but ${args.length} generic argument${args.length === 1 ? ' was' : 's were'} supplied`, [{ trecho: ultimo.t, texto: `expected ${info.genericos.length} generic argument${info.genericos.length === 1 ? '' : 's'}`, primario: true }], [], 2);
        return ERRO;
      }
      if (campo && info.vidas.length && !vidasArgs.length) {
        this.erro('E0106', 'missing lifetime specifier', [{ trecho: ultimo.t, texto: 'expected named lifetime parameter', primario: true }], [], 2);
      }
      const r: Tipo = { k: 'adt', nome, args: args.length ? args : info.genericos.map(() => this.u.nova()) };
      if (vidasArgs.length && info.vidas.length) (r as { vidas?: string[] }).vidas = vidasArgs;
      return r;
    }
    const candidatos = [...this.adts.keys()].filter(n => !this.adts.get(n)!.std || PRELUDIO.has(n));
    const parecido = nomeParecido(nome, [...candidatos, ...ps.keys()]);
    const sugestaoStd: Record<string, string> = { HashMap: 'std::collections::HashMap', BTreeMap: 'std::collections::BTreeMap', HashSet: 'std::collections::HashSet' };
    const filhos: Filho[] = [];
    if (sugestaoStd[nome]) {
      filhos.push({ nivel: 'help', msg: 'consider importing this struct', trocas: [{ trecho: { arq: c.t.arq, lo: 0, hi: 0 }, por: `use ${sugestaoStd[nome]};\n` }] });
    }
    this.erro('E0412', `cannot find type \`${nome}\` in this scope`, [{ trecho: ultimo.t, texto: parecido ? `help: a struct with a similar name exists: \`${parecido}\`` : 'not found in this scope', primario: true }], filhos, 2);
    return ERRO;
  }
}

/** A chave de busca de métodos de um tipo: o nome do adt, o primitivo, `slice`. */
export function chaveDoTipo(t: Tipo): string {
  switch (t.k) {
    case 'adt': return t.nome;
    case 'prim': return t.n;
    case 'arranjo': return t.n === undefined ? 'slice' : 'array';
    case 'ref': return chaveDoTipo(t.alvo);
    case 'param': return t.nome;
    case 'dyn': return `dyn ${t.traco}`;
    default: return '?';
  }
}

export const tipoUnit = UNIT;
export { STRING, STR, BOOL, USIZE, NUNCA, ERRO };
export type { Bloco, Padrao, Item };
