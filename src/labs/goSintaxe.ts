import { lerPedacos, ErroDeSintaxeGo, ForaDoSimuladorGo, type Pedaco } from './goLexico';

/**
 * O analisador sintático do simulador de Go da CC-SI003.
 *
 * As mensagens são as do `go build` (o parser do `cmd/compile`): "syntax
 * error: unexpected newline, expected { after if clause", "unexpected
 * keyword else, expected }", "non-declaration statement outside function
 * body". O ponto e vírgula que o Go pôs sozinho aparece nelas como "newline",
 * e o escrito como "semicolon" — é por isso que o léxico guarda a diferença.
 *
 * O Go continua lendo depois de um erro de sintaxe e às vezes acha outro; o
 * simulador para no primeiro. Os casos conferidos contra o compilador de
 * verdade são todos de um erro só.
 */

export interface Lugar { lin: number; col: number }

export type TipoSint =
  | { k: 'nome'; nome: string; pacote?: string; p: Lugar }
  | { k: 'ptr'; el: TipoSint; p: Lugar }
  | { k: 'slice'; el: TipoSint; p: Lugar }
  | { k: 'array'; tam: Expr | null; el: TipoSint; p: Lugar }
  | { k: 'map'; chave: TipoSint; val: TipoSint; p: Lugar }
  | { k: 'chan'; dir: 'ambos' | 'envia' | 'recebe'; el: TipoSint; p: Lugar }
  | { k: 'func'; params: Param[]; resultados: Param[]; variadico: boolean; p: Lugar }
  | { k: 'struct'; campos: Campo[]; p: Lugar }
  | { k: 'interface'; metodos: { nome: string; tipo: TipoSint & { k: 'func' }; p: Lugar }[]; embutidos: TipoSint[]; p: Lugar };

export interface Param { nome: string | null; tipo: TipoSint; p: Lugar }
export interface Campo { nome: string; tipo: TipoSint; embutido: boolean; tag?: string; p: Lugar }

export type Expr =
  | { k: 'id'; nome: string; p: Lugar }
  | { k: 'int'; v: bigint; cru: string; p: Lugar }
  | { k: 'float'; v: number; cru: string; p: Lugar }
  | { k: 'rune'; v: number; cru: string; p: Lugar }
  | { k: 'str'; v: string; cru: string; p: Lugar }
  | { k: 'composto'; tipo: TipoSint | null; elems: { chave: Expr | null; valor: Expr }[]; p: Lugar; fecha: Lugar }
  | { k: 'funclit'; tipo: TipoSint & { k: 'func' }; corpo: Bloco; p: Lugar }
  | { k: 'paren'; x: Expr; p: Lugar }
  | { k: 'sel'; x: Expr; nome: string; p: Lugar; pNome: Lugar }
  | { k: 'indice'; x: Expr; i: Expr; p: Lugar }
  | { k: 'fatia'; x: Expr; ini: Expr | null; fim: Expr | null; p: Lugar }
  | { k: 'assert'; x: Expr; tipo: TipoSint | null; p: Lugar }
  | { k: 'chamada'; f: Expr; args: Expr[]; reticencias: boolean; p: Lugar; abre: Lugar; fecha: Lugar }
  | { k: 'un'; op: string; x: Expr; p: Lugar }
  | { k: 'bin'; op: string; a: Expr; b: Expr; p: Lugar }
  | { k: 'tipo'; tipo: TipoSint; p: Lugar };

export interface Bloco { k: 'bloco'; corpo: Instr[]; p: Lugar; fecha: Lugar }

export interface CasoSwitch { exprs: Expr[] | null; tipos?: (TipoSint | null)[]; corpo: Instr[]; p: Lugar; fallthrough: boolean }
export interface CasoSelect { com: Instr | null; corpo: Instr[]; p: Lugar }

export type Instr =
  | { k: 'expr'; x: Expr; p: Lugar }
  | { k: 'curta'; nomes: { nome: string; p: Lugar }[]; valores: Expr[]; p: Lugar; pOp: Lugar }
  | { k: 'atrib'; op: string; alvos: Expr[]; valores: Expr[]; p: Lugar; pOp: Lugar }
  | { k: 'incdec'; op: '++' | '--'; x: Expr; p: Lugar }
  | { k: 'envia'; canal: Expr; valor: Expr; p: Lugar }
  | { k: 'var'; nomes: { nome: string; p: Lugar }[]; tipo: TipoSint | null; valores: Expr[]; p: Lugar }
  | { k: 'const'; nomes: { nome: string; p: Lugar }[]; tipo: TipoSint | null; valores: Expr[]; iota: number; p: Lugar }
  | { k: 'tipo'; nome: string; tipo: TipoSint; apelido: boolean; p: Lugar }
  | { k: 'go'; chamada: Expr; p: Lugar }
  | { k: 'defer'; chamada: Expr; p: Lugar }
  | { k: 'return'; valores: Expr[]; p: Lugar }
  | { k: 'break'; rotulo?: string; p: Lugar }
  | { k: 'continue'; rotulo?: string; p: Lugar }
  | { k: 'fallthrough'; p: Lugar }
  | { k: 'rotulo'; nome: string; instr: Instr; p: Lugar }
  | Bloco
  | { k: 'if'; init: Instr | null; cond: Expr; entao: Bloco; senao: Instr | null; p: Lugar }
  | { k: 'switch'; init: Instr | null; tag: Expr | null; casos: CasoSwitch[]; p: Lugar; fecha: Lugar }
  | { k: 'typeswitch'; init: Instr | null; nome: { nome: string; p: Lugar } | null; x: Expr; casos: CasoSwitch[]; p: Lugar; fecha: Lugar }
  | { k: 'select'; casos: CasoSelect[]; p: Lugar }
  | { k: 'for'; init: Instr | null; cond: Expr | null; post: Instr | null; corpo: Bloco; p: Lugar }
  | { k: 'range'; chave: Expr | null; valor: Expr | null; define: boolean; x: Expr; corpo: Bloco; p: Lugar; pOp: Lugar | null }
  | { k: 'decls'; lista: Instr[]; p: Lugar }
  | { k: 'vazia'; p: Lugar };

export interface FuncDecl {
  nome: string;
  receptor: Param | null;
  tipo: TipoSint & { k: 'func' };
  corpo: Bloco | null;
  p: Lugar;
}

export interface Importacao { caminho: string; nome: string | null; p: Lugar }

export interface ArquivoGo {
  arq: string;
  pacote: string;
  pPacote: Lugar;
  imports: Importacao[];
  funcs: FuncDecl[];
  decls: Instr[];
}

function descrever(t: Pedaco): string {
  if (t.t === 'fim') return 'EOF';
  if (t.t === ';') return t.automatico ? 'newline' : 'semicolon';
  if (t.t === 'id') return `name ${t.v}`;
  if (t.t === 'kw') return `keyword ${t.v}`;
  if (t.t === 'int' || t.t === 'float' || t.t === 'rune' || t.t === 'str') return `literal ${t.v}`;
  if (t.v === ',') return 'comma';
  return t.v;
}

const ATRIBUICOES = new Set(['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=', '&^=']);
const PRECEDENCIA: Record<string, number> = {
  '||': 1, '&&': 2,
  '==': 3, '!=': 3, '<': 3, '<=': 3, '>': 3, '>=': 3,
  '+': 4, '-': 4, '|': 4, '^': 4,
  '*': 5, '/': 5, '%': 5, '<<': 5, '>>': 5, '&': 5, '&^': 5,
};

export function lerArquivoGo(arq: string, texto: string): ArquivoGo {
  const ps = lerPedacos(arq, texto);
  let i = 0;
  /** Num cabeçalho de if, for e switch, `T{` não é literal composto: o `{` é do bloco. */
  let semComposto = 0;
  const atual = () => ps[i];
  const prox = (n = 1) => ps[Math.min(i + n, ps.length - 1)];
  const lugar = (t: Pedaco = atual()): Lugar => ({ lin: t.lin, col: t.col });
  const eh = (v: string, t: Pedaco = atual()) => (t.t === 'op' || t.t === 'kw') && t.v === v;
  const ehPv = (t: Pedaco = atual()) => t.t === ';';
  const erro = (msg: string, t: Pedaco = atual()): never => {
    throw new ErroDeSintaxeGo({ arq, lin: t.lin, col: t.col, msg: `syntax error: ${msg}`, sintaxe: true });
  };
  const inesperado = (resto: string, t: Pedaco = atual()): never => erro(`unexpected ${descrever(t)}${resto}`, t);
  const espera = (v: string, resto?: string) => {
    if (!eh(v)) inesperado(resto ?? `, expected ${v === ',' ? 'comma' : v}`);
    return ps[i++];
  };
  const nome = (resto = ', expected name'): Pedaco => {
    if (atual().t !== 'id') inesperado(resto);
    return ps[i++];
  };
  const fimDeInstrucao = () => {
    if (ehPv()) { i++; return; }
    if (eh(')') || eh('}')) return;
    inesperado(' at end of statement');
  };

  // ---------- package e import ----------
  if (!eh('package')) {
    erro(atual().t === 'fim' ? 'package statement must be first' : 'package statement must be first');
  }
  i++;
  const pPacote = lugar();
  const pacote = nome(', expected name').v;
  fimDeInstrucao();
  const imports: Importacao[] = [];
  while (eh('import')) {
    i++;
    const umImport = () => {
      let alias: string | null = null;
      let pAlias: Lugar | null = null;
      if (atual().t === 'id' || eh('.')) { pAlias = lugar(); alias = ps[i++].v; }
      if (atual().t !== 'str') inesperado(', expected import path');
      const t = ps[i++];
      imports.push({ caminho: String(t.valor), nome: alias, p: pAlias ?? lugar(t) });
    };
    if (eh('(')) {
      i++;
      while (!eh(')')) {
        umImport();
        if (eh(')')) break;
        fimDeInstrucao();
      }
      i++;
    } else umImport();
    fimDeInstrucao();
  }

  // ---------- declarações de topo ----------
  const funcs: FuncDecl[] = [];
  const decls: Instr[] = [];
  while (atual().t !== 'fim') {
    if (ehPv()) { i++; continue; }
    if (eh('func')) funcs.push(funcao());
    else if (eh('var') || eh('const') || eh('type')) decls.push(...declaracao());
    else if (eh('import')) erro('imports must appear before other declarations');
    else erro('non-declaration statement outside function body');
    if (atual().t !== 'fim') {
      if (ehPv()) i++;
      else inesperado(' after top level declaration');
    }
  }
  return { arq, pacote, pPacote, imports, funcs, decls };

  function funcao(): FuncDecl {
    const p = lugar();
    i++;
    let receptor: Param | null = null;
    if (eh('(')) {
      i++;
      const pr = lugar();
      let n: string | null = null;
      if (atual().t === 'id' && (prox().t === 'id' || eh('*', prox()))) n = ps[i++].v;
      receptor = { nome: n, tipo: tipo(), p: pr };
      espera(')');
    }
    const n = nome(eh('(') ? ', expected name' : ', expected name or (');
    const t = assinatura(lugar(n));
    let corpo: Bloco | null = null;
    if (eh('{')) corpo = bloco();
    else if (ehPv() && eh('{', prox())) erro('unexpected semicolon or newline before {', prox());
    return { nome: n.v, receptor, tipo: t, corpo, p };
  }

  function assinatura(p: Lugar): TipoSint & { k: 'func' } {
    const { params, variadico } = listaDeParametros();
    let resultados: Param[] = [];
    if (eh('(')) resultados = listaDeParametros().params;
    else if (comecaTipo()) resultados = [{ nome: null, tipo: tipo(), p: lugar() }];
    return { k: 'func', params, resultados, variadico, p };
  }

  function comecaTipo(): boolean {
    const t = atual();
    return t.t === 'id' || eh('[') || eh('*') || eh('map') || eh('chan') || eh('func') || eh('struct') || eh('interface') || (eh('<-') && eh('chan', prox()));
  }

  function listaDeParametros(): { params: Param[]; variadico: boolean } {
    espera('(');
    // Cada entrada é "nome tipo", "tipo" ou "nome" esperando o tipo do seguinte (a, b int).
    const brutos: { n: Pedaco | null; t: TipoSint | null; p: Lugar; variadico: boolean }[] = [];
    let variadico = false;
    while (!eh(')')) {
      const p = lugar();
      let v = false;
      if (eh('...')) { i++; v = true; }
      if (atual().t === 'id' && !eh('.', prox()) && !eh(',', prox()) && !eh(')', prox())) {
        const n = ps[i++];
        if (eh('...')) { i++; v = true; }
        brutos.push({ n, t: tipo(), p, variadico: v });
      } else if (atual().t === 'id' && (eh(',', prox()) || eh(')', prox())) && !v) {
        brutos.push({ n: ps[i++], t: null, p, variadico: false });
      } else {
        brutos.push({ n: null, t: tipo(), p, variadico: v });
      }
      if (v) variadico = true;
      if (eh(')')) break;
      if (!eh(',')) inesperado(' in parameter list; possibly missing comma or )');
      i++;
    }
    i++;
    const comNome = brutos.some(b => b.n && b.t);
    const params: Param[] = [];
    if (comNome) {
      let pendentes: typeof brutos = [];
      for (const b of brutos) {
        if (b.t === null) { pendentes.push(b); continue; }
        for (const q of pendentes) params.push({ nome: q.n!.v, tipo: b.t, p: q.p });
        pendentes = [];
        params.push({ nome: b.n?.v ?? null, tipo: b.t, p: b.p });
      }
      if (pendentes.length) erro('mixed named and unnamed parameters');
    } else {
      for (const b of brutos) {
        params.push({ nome: null, tipo: b.t ?? { k: 'nome', nome: b.n!.v, p: b.p }, p: b.p });
      }
    }
    return { params, variadico };
  }

  function tipo(): TipoSint {
    const p = lugar();
    const t = atual();
    if (t.t === 'id') {
      i++;
      if (eh('.') && prox().t === 'id') {
        i++;
        const n = ps[i++].v;
        return { k: 'nome', nome: n, pacote: t.v, p };
      }
      return { k: 'nome', nome: t.v, p };
    }
    if (eh('(')) { i++; const x = tipo(); espera(')'); return x; }
    if (eh('*')) { i++; return { k: 'ptr', el: tipo(), p }; }
    if (eh('[')) {
      i++;
      if (eh(']')) { i++; return { k: 'slice', el: tipo(), p }; }
      let tam: Expr | null = null;
      if (eh('...')) i++;
      else tam = expr();
      espera(']');
      return { k: 'array', tam, el: tipo(), p };
    }
    if (eh('map')) {
      i++;
      espera('[');
      const chave = tipo();
      espera(']');
      return { k: 'map', chave, val: tipo(), p };
    }
    if (eh('chan')) {
      i++;
      if (eh('<-')) { i++; return { k: 'chan', dir: 'envia', el: tipo(), p }; }
      return { k: 'chan', dir: 'ambos', el: tipo(), p };
    }
    if (eh('<-')) { i++; espera('chan'); return { k: 'chan', dir: 'recebe', el: tipo(), p }; }
    if (eh('func')) { i++; return assinatura(p); }
    if (eh('struct')) {
      i++;
      espera('{');
      const campos: Campo[] = [];
      while (!eh('}')) {
        if (ehPv()) { i++; continue; }
        const pc = lugar();
        if (atual().t === 'id' && (ehPv(prox()) || eh('}', prox()) || prox().t === 'str' || eh('.', prox()))) {
          const tt = tipo();
          campos.push({ nome: tt.k === 'nome' ? tt.nome : '?', tipo: tt, embutido: true, p: pc });
        } else if (eh('*') && prox().t === 'id') {
          const tt = tipo();
          campos.push({ nome: tt.k === 'ptr' && tt.el.k === 'nome' ? tt.el.nome : '?', tipo: tt, embutido: true, p: pc });
        } else {
          const nomes = [nome(', expected field name or embedded type')];
          while (eh(',')) { i++; nomes.push(nome()); }
          const tt = tipo();
          let tag: string | undefined;
          if (atual().t === 'str') tag = String(ps[i++].valor);
          for (const n of nomes) campos.push({ nome: n.v, tipo: tt, embutido: false, tag, p: lugar(n) });
        }
        if (eh('}')) break;
        if (!ehPv()) inesperado(', expected semicolon, newline, or }');
      }
      i++;
      return { k: 'struct', campos, p };
    }
    if (eh('interface')) {
      i++;
      espera('{');
      const metodos: { nome: string; tipo: TipoSint & { k: 'func' }; p: Lugar }[] = [];
      const embutidos: TipoSint[] = [];
      while (!eh('}')) {
        if (ehPv()) { i++; continue; }
        if (atual().t === 'id' && eh('(', prox())) {
          const n = ps[i++];
          metodos.push({ nome: n.v, tipo: assinatura(lugar(n)), p: lugar(n) });
        } else embutidos.push(tipo());
        if (eh('}')) break;
        if (!ehPv()) inesperado(', expected semicolon, newline, or }');
      }
      i++;
      return { k: 'interface', metodos, embutidos, p };
    }
    return inesperado(', expected type');
  }

  function declaracao(): Instr[] {
    const kw = ps[i++].v as 'var' | 'const' | 'type';
    const saida: Instr[] = [];
    let iota = 0;
    let anterior: { tipo: TipoSint | null; valores: Expr[] } | null = null;
    const uma = () => {
      const p = lugar();
      if (kw === 'type') {
        const n = nome();
        let apelido = false;
        if (eh('=')) { i++; apelido = true; }
        saida.push({ k: 'tipo', nome: n.v, tipo: tipo(), apelido, p: lugar(n) });
        return;
      }
      const nomes = [nome()];
      while (eh(',')) { i++; nomes.push(nome()); }
      let t: TipoSint | null = null;
      if (!eh('=') && !ehPv() && !eh(')')) t = tipo();
      let valores: Expr[] = [];
      if (eh('=')) { i++; valores = listaDeExpr(); }
      if (kw === 'const') {
        // Numa lista de constantes, a linha sem valor repete a de cima: é o que faz o iota contar.
        if (!valores.length && anterior) { t = anterior.tipo; valores = anterior.valores; }
        anterior = { tipo: t, valores };
        saida.push({ k: 'const', nomes: nomes.map(n => ({ nome: n.v, p: lugar(n) })), tipo: t, valores, iota: iota++, p });
      } else {
        if (!t && !valores.length) inesperado(', expected type');
        saida.push({ k: 'var', nomes: nomes.map(n => ({ nome: n.v, p: lugar(n) })), tipo: t, valores, p });
      }
    };
    if (eh('(')) {
      i++;
      while (!eh(')')) {
        if (ehPv()) { i++; continue; }
        uma();
        if (eh(')')) break;
        fimDeInstrucao();
      }
      i++;
    } else uma();
    return saida;
  }

  function bloco(depois?: string): Bloco {
    const p = lugar();
    if (!eh('{')) inesperado(depois ? `, expected { ${depois}` : ', expected {');
    i++;
    const corpo = listaDeInstrucoes();
    const fecha = lugar();
    if (!eh('}')) inesperado(', expected }');
    i++;
    return { k: 'bloco', corpo, p, fecha };
  }

  function listaDeInstrucoes(): Instr[] {
    const corpo: Instr[] = [];
    while (!eh('}') && atual().t !== 'fim' && !eh('case') && !eh('default')) {
      if (ehPv()) { i++; continue; }
      if (!comecaInstrucao()) break;
      corpo.push(instrucao());
      fimDeInstrucao();
    }
    return corpo;
  }

  function comecaInstrucao(): boolean {
    const t = atual();
    if (t.t === 'kw') return !['else', 'case', 'default', 'package', 'import'].includes(t.v);
    if (t.t === 'op') return ['(', '[', '*', '&', '-', '+', '!', '^', '<-', '{'].includes(t.v);
    return true;
  }

  function instrucao(): Instr {
    const p = lugar();
    const t = atual();
    if (t.t === 'kw') {
      switch (t.v) {
        case 'var': case 'const': case 'type': {
          const ds = declaracao();
          return ds.length === 1 ? ds[0] : { k: 'decls', lista: ds, p };
        }
        case 'return': {
          i++;
          return { k: 'return', valores: ehPv() || eh('}') ? [] : listaDeExpr(), p };
        }
        case 'break': case 'continue': {
          i++;
          const rotulo = atual().t === 'id' ? ps[i++].v : undefined;
          return { k: t.v, rotulo, p };
        }
        case 'fallthrough': i++; return { k: 'fallthrough', p };
        case 'go': case 'defer': {
          i++;
          const x = expr();
          if (x.k !== 'chamada') erro(`expression in ${t.v} must be function call`, ps[i - 1]);
          return { k: t.v, chamada: x, p };
        }
        case 'if': return seInstr();
        case 'for': return paraInstr();
        case 'switch': return switchInstr();
        case 'select': return selectInstr();
        case 'func': break;
        case 'goto': throw new ForaDoSimuladorGo('[simulador] O goto existe em Go, mas este simulador não o tem.');
        default: break;
      }
    }
    if (eh('{')) return bloco();
    if (t.t === 'id' && eh(':', prox())) {
      i += 2;
      while (ehPv()) i++;
      return { k: 'rotulo', nome: t.v, instr: eh('}') ? { k: 'vazia', p } : instrucao(), p };
    }
    return simples();
  }

  function simples(): Instr {
    const p = lugar();
    const esquerda = listaDeExpr();
    const op = atual();
    if (eh(':=')) {
      i++;
      for (const e of esquerda) if (e.k !== 'id') erro(`non-name ${textoDe(e)} on left side of :=`, { ...op, lin: e.p.lin, col: e.p.col } as Pedaco);
      if (eh('range')) return range(esquerda, true, lugar(op), p);
      const valores = listaDeExpr();
      return { k: 'curta', nomes: esquerda.map(e => ({ nome: (e as { nome: string }).nome, p: e.p })), valores, p, pOp: lugar(op) };
    }
    if (op.t === 'op' && ATRIBUICOES.has(op.v)) {
      i++;
      if (op.v === '=' && eh('range')) return range(esquerda, false, lugar(op), p);
      const valores = listaDeExpr();
      return { k: 'atrib', op: op.v, alvos: esquerda, valores, p, pOp: lugar(op) };
    }
    if (esquerda.length > 1) inesperado(', expected := or = or comma');
    if (eh('++') || eh('--')) {
      i++;
      return { k: 'incdec', op: op.v as '++' | '--', x: esquerda[0], p };
    }
    if (eh('<-')) {
      i++;
      return { k: 'envia', canal: esquerda[0], valor: expr(), p };
    }
    return { k: 'expr', x: esquerda[0], p };
  }

  function range(esquerda: Expr[], define: boolean, pOp: Lugar | null, p: Lugar): Instr {
    i++;
    const x = expr();
    return { k: 'range', chave: esquerda[0] ?? null, valor: esquerda[1] ?? null, define, x, corpo: null as unknown as Bloco, p, pOp };
  }

  function cabecalho(depois: string): { init: Instr | null; meio: Instr | null } {
    semComposto++;
    try {
      let init: Instr | null = null;
      let meio: Instr | null = null;
      if (!eh('{')) {
        if (!ehPv()) meio = simples();
        if (ehPv() && !eh('{', prox())) {
          if (atual().automatico && depois !== 'for') erro(`unexpected newline, expected { after ${depois} clause`);
          i++;
          init = meio;
          meio = eh('{') ? null : simples();
        } else if (ehPv() && eh('{', prox()) && !atual().automatico) {
          i++;
          init = meio;
          meio = null;
        }
      }
      return { init, meio };
    } finally { semComposto--; }
  }

  function seInstr(): Instr {
    const p = lugar();
    i++;
    if (eh('{')) erro('missing condition in if statement');
    const { init, meio } = cabecalho('if');
    if (!meio) erro('missing condition in if statement');
    if (meio!.k !== 'expr') erro(`cannot use ${textoDeInstr(meio!)} as value`, { lin: meio!.p.lin, col: meio!.p.col } as Pedaco);
    const entao = bloco('after if clause');
    let senao: Instr | null = null;
    if (eh('else')) {
      i++;
      if (eh('if')) senao = seInstr();
      else if (eh('{')) senao = bloco();
      else erro('else must be followed by if or statement block');
    }
    return { k: 'if', init, cond: (meio as { x: Expr }).x, entao, senao, p };
  }

  function paraInstr(): Instr {
    const p = lugar();
    i++;
    semComposto++;
    let init: Instr | null = null;
    let cond: Expr | null = null;
    let post: Instr | null = null;
    let rg: (Instr & { k: 'range' }) | null = null;
    try {
      if (eh('range')) {
        rg = range([], false, null, p) as Instr & { k: 'range' };
      } else if (!eh('{')) {
        const primeiro = ehPv() ? null : simples();
        if (primeiro?.k === 'range') rg = primeiro;
        else if (ehPv() && !(atual().automatico && eh('{', prox()))) {
          i++;
          init = primeiro;
          if (!ehPv()) {
            const c = simples();
            if (c.k !== 'expr') erro('cannot use as value');
            cond = (c as { x: Expr }).x;
          }
          if (!ehPv()) inesperado(', expected semicolon');
          i++;
          if (!eh('{')) post = simples();
        } else if (primeiro) {
          if (primeiro.k !== 'expr') erro(`cannot use ${textoDeInstr(primeiro)} as value`);
          cond = (primeiro as { x: Expr }).x;
        }
      }
    } finally { semComposto--; }
    if (ehPv() && atual().automatico) erro('unexpected newline, expected { after for clause');
    const corpo = bloco('after for clause');
    if (rg) { rg.corpo = corpo; rg.p = p; return rg; }
    return { k: 'for', init, cond, post, corpo, p };
  }

  function switchInstr(): Instr {
    const p = lugar();
    i++;
    const { init, meio } = cabecalho('switch');
    // switch v := x.(type)
    const ehTipo = (e: Expr | undefined) => e?.k === 'assert' && e.tipo === null;
    if (meio && ((meio.k === 'curta' && ehTipo(meio.valores[0])) || (meio.k === 'expr' && ehTipo(meio.x)))) {
      const x = meio.k === 'curta' ? (meio.valores[0] as { x: Expr }).x : (meio as { x: { x: Expr } }).x.x;
      const n = meio.k === 'curta' ? meio.nomes[0] : null;
      espera('{', `, expected { after switch clause`);
      const casos: CasoSwitch[] = [];
      while (!eh('}')) {
        if (ehPv()) { i++; continue; }
        const pc = lugar();
        let tipos: (TipoSint | null)[] | null = null;
        if (eh('case')) {
          i++;
          tipos = [];
          do {
            if (eh(',')) i++;
            if (atual().t === 'id' && atual().v === 'nil') { i++; tipos.push(null); } else tipos.push(tipo());
          } while (eh(','));
        } else if (eh('default')) i++;
        else inesperado(', expected case or default or }');
        espera(':');
        casos.push({ exprs: tipos ? [] : null, tipos: tipos ?? undefined, corpo: listaDeInstrucoes(), p: pc, fallthrough: false });
      }
      const fecha = lugar();
      i++;
      return { k: 'typeswitch', init, nome: n, x, casos, p, fecha };
    }
    if (meio && meio.k !== 'expr') erro(`cannot use ${textoDeInstr(meio)} as value`);
    if (!eh('{')) inesperado(', expected { after switch clause');
    i++;
    const casos: CasoSwitch[] = [];
    while (!eh('}')) {
      if (ehPv()) { i++; continue; }
      const pc = lugar();
      let exprs: Expr[] | null = null;
      if (eh('case')) { i++; exprs = listaDeExpr(); } else if (eh('default')) i++;
      else inesperado(', expected case or default or }');
      espera(':');
      const corpo = listaDeInstrucoes();
      const ultimo = corpo[corpo.length - 1];
      casos.push({ exprs, corpo, p: pc, fallthrough: ultimo?.k === 'fallthrough' });
    }
    const fecha = lugar();
    i++;
    return { k: 'switch', init, tag: meio ? (meio as { x: Expr }).x : null, casos, p, fecha };
  }

  function selectInstr(): Instr {
    const p = lugar();
    i++;
    espera('{');
    const casos: CasoSelect[] = [];
    while (!eh('}')) {
      if (ehPv()) { i++; continue; }
      const pc = lugar();
      let com: Instr | null = null;
      if (eh('case')) { i++; com = simples(); } else if (eh('default')) i++;
      else inesperado(', expected case or default or }');
      espera(':');
      casos.push({ com, corpo: listaDeInstrucoes(), p: pc });
    }
    i++;
    return { k: 'select', casos, p };
  }

  function listaDeExpr(): Expr[] {
    const xs = [expr()];
    while (eh(',')) { i++; xs.push(expr()); }
    return xs;
  }

  function expr(min = 1): Expr {
    let a = unaria();
    for (;;) {
      const t = atual();
      const pr = t.t === 'op' ? PRECEDENCIA[t.v] : undefined;
      if (!pr || pr < min) return a;
      i++;
      const b = expr(pr + 1);
      a = { k: 'bin', op: t.v, a, b, p: a.p };
    }
  }

  function unaria(): Expr {
    const t = atual();
    if (t.t === 'op' && ['-', '+', '!', '^', '&', '*', '<-'].includes(t.v)) {
      i++;
      if (t.v === '<-' && eh('chan')) {
        i++;
        return posfixa({ k: 'tipo', tipo: { k: 'chan', dir: 'recebe', el: tipo(), p: lugar(t) }, p: lugar(t) });
      }
      return { k: 'un', op: t.v, x: unaria(), p: lugar(t) };
    }
    return posfixa(primaria());
  }

  function primaria(): Expr {
    const t = atual();
    const p = lugar();
    if (t.t === 'int') { i++; return { k: 'int', v: t.valor as bigint, cru: t.v, p }; }
    if (t.t === 'float') { i++; return { k: 'float', v: t.valor as number, cru: t.v, p }; }
    if (t.t === 'rune') { i++; return { k: 'rune', v: t.valor as number, cru: t.v, p }; }
    if (t.t === 'str') { i++; return { k: 'str', v: t.valor as string, cru: t.v, p }; }
    if (t.t === 'id') { i++; return { k: 'id', nome: t.v, p }; }
    if (eh('(')) {
      i++;
      semComposto++;
      const anterior = semComposto;
      semComposto = 0;
      try {
        const x = expr();
        espera(')', undefined);
        return { k: 'paren', x, p };
      } finally { semComposto = anterior - 1; }
    }
    if (eh('func')) {
      i++;
      const tp = assinatura(p);
      if (eh('{')) {
        const antes = semComposto;
        semComposto = 0;
        const corpo = bloco();
        semComposto = antes;
        return { k: 'funclit', tipo: tp, corpo, p };
      }
      return { k: 'tipo', tipo: tp, p };
    }
    if (eh('[') || eh('map') || eh('chan') || eh('struct') || eh('interface')) {
      return { k: 'tipo', tipo: tipo(), p };
    }
    if (ehPv() || t.t === 'fim' || eh(')') || eh('}') || eh(']') || eh(',')) return inesperado(', expected expression');
    return inesperado(', expected expression');
  }

  function posfixa(x: Expr): Expr {
    for (;;) {
      if (eh('.')) {
        i++;
        if (eh('(')) {
          i++;
          if (eh('type')) { i++; espera(')'); x = { k: 'assert', x, tipo: null, p: x.p }; continue; }
          const tp = tipo();
          espera(')');
          x = { k: 'assert', x, tipo: tp, p: x.p };
          continue;
        }
        const n = nome(', expected name or (');
        x = { k: 'sel', x, nome: n.v, p: x.p, pNome: lugar(n) };
        continue;
      }
      if (eh('[')) {
        i++;
        const antes = semComposto;
        semComposto = 0;
        let ini: Expr | null = null;
        if (!eh(':')) ini = expr();
        if (eh(':')) {
          i++;
          const fim = eh(']') ? null : expr();
          if (eh(':')) throw new ForaDoSimuladorGo('[simulador] A fatia de três índices (a[i:j:k]) existe em Go, mas este simulador não a tem.');
          if (!eh(']')) inesperado(', expected ]');
          i++;
          semComposto = antes;
          x = { k: 'fatia', x, ini, fim, p: x.p };
          continue;
        }
        if (!eh(']')) inesperado(', expected comma, : or ]');
        i++;
        semComposto = antes;
        x = { k: 'indice', x, i: ini!, p: x.p };
        continue;
      }
      if (eh('(')) {
        const abre = lugar();
        i++;
        const antes = semComposto;
        semComposto = 0;
        const args: Expr[] = [];
        let reticencias = false;
        while (!eh(')')) {
          args.push(argumento());
          if (eh('...')) { i++; reticencias = true; }
          if (eh(')')) break;
          if (!eh(',')) inesperado(' in argument list; possibly missing comma or )');
          i++;
        }
        const fecha = lugar();
        i++;
        semComposto = antes;
        x = { k: 'chamada', f: x, args, reticencias, p: x.p, abre, fecha };
        continue;
      }
      if (eh('{') && podeSerTipoDeComposto(x) && (semComposto === 0 || x.k === 'tipo')) {
        x = composto(exprParaTipo(x), x.p);
        continue;
      }
      return x;
    }
  }

  function argumento(): Expr {
    // make([]int, 3) e new(T): o primeiro argumento pode ser um tipo escrito como tal.
    if (eh('[') || eh('map') || eh('chan') || (eh('*') && false)) return posfixa({ k: 'tipo', tipo: tipo(), p: lugar() });
    return expr();
  }

  function podeSerTipoDeComposto(x: Expr): boolean {
    if (x.k === 'id') return true;
    if (x.k === 'sel' && x.x.k === 'id') return true;
    if (x.k === 'tipo') return ['slice', 'array', 'map', 'struct', 'nome'].includes(x.tipo.k);
    return false;
  }

  function exprParaTipo(x: Expr): TipoSint {
    if (x.k === 'tipo') return x.tipo;
    if (x.k === 'id') return { k: 'nome', nome: x.nome, p: x.p };
    if (x.k === 'sel' && x.x.k === 'id') return { k: 'nome', nome: x.nome, pacote: x.x.nome, p: x.p };
    return erro('invalid composite literal type');
  }

  function composto(tp: TipoSint | null, p: Lugar): Expr {
    i++;
    const antes = semComposto;
    semComposto = 0;
    const elems: { chave: Expr | null; valor: Expr }[] = [];
    while (!eh('}')) {
      const valorOuChave = () => (eh('{') ? composto(null, lugar()) : expr());
      const a = valorOuChave();
      if (eh(':')) {
        i++;
        elems.push({ chave: a, valor: valorOuChave() });
      } else elems.push({ chave: null, valor: a });
      if (eh('}')) break;
      if (!eh(',')) inesperado(' in composite literal; possibly missing comma or }');
      i++;
    }
    const fecha = lugar();
    i++;
    semComposto = antes;
    return { k: 'composto', tipo: tp, elems, p, fecha };
  }
}

/** O texto de uma expressão como o Go o reescreve nas mensagens: `soma(1, 2)`, `v[0]`. */
export function textoDe(e: Expr): string {
  switch (e.k) {
    case 'id': return e.nome;
    case 'int': case 'float': case 'rune': case 'str': return e.cru;
    case 'paren': return `(${textoDe(e.x)})`;
    case 'sel': return `${textoDe(e.x)}.${e.nome}`;
    case 'indice': return `${textoDe(e.x)}[${textoDe(e.i)}]`;
    case 'fatia': return `${textoDe(e.x)}[${e.ini ? textoDe(e.ini) : ''}:${e.fim ? textoDe(e.fim) : ''}]`;
    case 'assert': return `${textoDe(e.x)}.(${e.tipo ? textoDoTipoSint(e.tipo) : 'type'})`;
    case 'chamada': return `${textoDe(e.f)}(${e.args.map(textoDe).join(', ')}${e.reticencias ? '...' : ''})`;
    case 'un': return `${e.op}${textoDe(e.x)}`;
    case 'bin': return `${textoDe(e.a)} ${e.op} ${textoDe(e.b)}`;
    case 'composto': return `${e.tipo ? textoDoTipoSint(e.tipo) : ''}{…}`;
    case 'funclit': return 'func literal';
    case 'tipo': return textoDoTipoSint(e.tipo);
  }
}

export function textoDoTipoSint(t: TipoSint): string {
  switch (t.k) {
    case 'nome': return t.pacote ? `${t.pacote}.${t.nome}` : t.nome;
    case 'ptr': return `*${textoDoTipoSint(t.el)}`;
    case 'slice': return `[]${textoDoTipoSint(t.el)}`;
    case 'array': return `[${t.tam ? textoDe(t.tam) : '...'}]${textoDoTipoSint(t.el)}`;
    case 'map': return `map[${textoDoTipoSint(t.chave)}]${textoDoTipoSint(t.val)}`;
    case 'chan': return `${t.dir === 'recebe' ? '<-' : ''}chan${t.dir === 'envia' ? '<-' : ''} ${textoDoTipoSint(t.el)}`;
    case 'func': return 'func(…)';
    case 'struct': return 'struct{…}';
    case 'interface': return t.metodos.length || t.embutidos.length ? 'interface{…}' : 'interface{}';
  }
}

function textoDeInstr(s: Instr): string {
  if (s.k === 'curta') return `${s.nomes.map(n => n.nome).join(', ')} := ${s.valores.map(textoDe).join(', ')}`;
  if (s.k === 'atrib') return `assignment ${s.alvos.map(textoDe).join(', ')} ${s.op} ${s.valores.map(textoDe).join(', ')}`;
  return 'statement';
}
