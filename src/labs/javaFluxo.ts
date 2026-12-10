import type { Expr, Instr, Bloco, MembroDeTipo, DeclTipo, CasoDeSwitch } from './javaSintaxe';
import { type Tipo, type Classe, type Metodo, nomeDoTipo, substituir, ehSubtipo, tipoDaClasse } from './javaTipos';
import type { Analisador, Problema, Local } from './javaAnalisador';

/**
 * A análise de fluxo do `javac`, que só roda na classe que passou sem erro de
 * tipo. São quatro passadas, nesta ordem, e cada uma sobre a classe inteira:
 *
 * 1. o que é alcançável — "missing return statement" e "unreachable statement";
 * 2. o que foi atribuído — "might not have been initialized";
 * 3. as exceções verificadas — "unreported exception", "never thrown";
 * 4. as capturas — o local de fora usado em lambda que não é efetivamente final.
 *
 * A ordem das mensagens sai daí, e não da linha: um "never thrown" da linha
 * 21 sai antes de um "unreported exception" da linha 13 — a exceção não
 * tratada só é apontada quando o método termina, como no `javac`.
 */
export function analisarFluxo(an: Analisador, c: Classe): Problema[] {
  const arquivo = c.arquivo!.nome;
  const vivos: Problema[] = [];
  const atribuicoes: Problema[] = [];
  const excecoes: Problema[] = [];
  const err = (lista: Problema[], pos: number, mensagem: string) => {
    if (!lista.some(p => p.pos === pos && p.mensagem === mensagem)) lista.push({ arquivo, pos, mensagem });
  };
  const d = c.decl!;
  passadaDeVida(an, d, (pos, m) => err(vivos, pos, m));
  passadaDeAtribuicao(an, d, (pos, m) => err(atribuicoes, pos, m));
  passadaDeExcecoes(an, d, (pos, m) => err(excecoes, pos, m));
  const capturas: Problema[] = [];
  for (const k of an.capturas) {
    if (an.topo(k.classe) !== c || efetivamenteFinal(an, k.l)) continue;
    capturas.push({ arquivo, pos: k.pos, mensagem: mensagemDeCaptura(k.em) });
  }
  for (const k of an.atribs) {
    if (!k.fora || an.topo(k.classe) !== c) continue;
    capturas.push({ arquivo, pos: k.pos, mensagem: mensagemDeCaptura(k.fora) });
  }
  capturas.sort((a, b) => a.pos - b.pos);
  return [...vivos, ...atribuicoes, ...excecoes, ...capturas.filter((p, i, l) => i === 0 || l[i - 1].pos !== p.pos)];
}

const mensagemDeCaptura = (em: 'lambda' | 'classe') =>
  em === 'lambda'
    ? 'local variables referenced from a lambda expression must be final or effectively final'
    : 'local variables referenced from an inner class must be final or effectively final';

/** O local que nunca muda depois do valor que recebeu: o que a lambda pode ler. */
export function efetivamenteFinal(an: Analisador, l: Local): boolean {
  if (l.final) return true;
  const n = an.atribs.filter(a => a.l === l).length;
  return l.temInicial ? n === 0 : n <= 1;
}

/* ── Percorrer: a ordem do javac dentro da classe ─────────────────────── */

/**
 * Os membros na ordem em que o `javac` os visita: os estáticos que não são
 * método, depois os de instância que não são método, e por fim os métodos.
 */
function emOrdem(d: DeclTipo): MembroDeTipo[] {
  const estatico = (m: MembroDeTipo) =>
    (m.k === 'campo' && m.mods.includes('static')) || (m.k === 'inicializador' && m.estatico) || (m.k === 'tipo' && (m.mods.includes('static') || m.tipo !== 'class'));
  const metodo = (m: MembroDeTipo) => m.k === 'metodo' || m.k === 'construtor';
  return [...d.membros.filter(m => !metodo(m) && estatico(m)), ...d.membros.filter(m => !metodo(m) && !estatico(m)), ...d.membros.filter(metodo)];
}

/** As subexpressões de uma expressão, sem entrar em lambda nem em classe anônima. */
function filhos(e: Expr): Expr[] {
  switch (e.k) {
    case 'membro': return [e.alvo];
    case 'chamada': return [e.alvo, ...e.args];
    case 'novo': return e.args;
    case 'novoVetor': return [...e.dims, ...(e.itens ?? [])];
    case 'inicVetor': return e.itens;
    case 'indice': return [e.alvo, e.i];
    case 'refMetodo': return e.alvo ? [e.alvo] : [];
    case 'unario': case 'posfixo': case 'paren': case 'cast': case 'instanceof': return [e.e];
    case 'binario': return [e.a, e.b];
    case 'atrib': return [e.alvo, e.e];
    case 'cond': return [e.c, e.a, e.b];
    case 'switch': return [e.e];
    default: return [];
  }
}

/** As lambdas de corpo de bloco, as classes anônimas e os `switch` de expressão dentro de uma expressão. */
function aninhados(e: Expr, f: (x: Expr) => void) {
  f(e);
  if (e.k === 'lambda') return;
  for (const x of filhos(e)) aninhados(x, f);
}

function instrucoesDoCaso(caso: CasoDeSwitch): Instr[] {
  if (!caso.seta) return caso.corpo;
  const s = caso.seta as Expr | Bloco | Instr;
  if ('k' in s && (s.k === 'bloco' || s.k === 'throw')) return [s as Instr];
  return [{ k: 'expr', e: s as Expr, ini: (s as Expr).ini, fim: (s as Expr).fim, pos: (s as Expr).pos }];
}

/* ── 1. O que é alcançável ────────────────────────────────────────────── */

type Vida = boolean | 'recuperado';

function passadaDeVida(an: Analisador, d: DeclTipo, err: (pos: number, m: string) => void) {
  const constante = (e: Expr | null) => (e ? an.valorConstante(e) : true);
  /* Os alvos de break: o laço, o switch e o rótulo, cada um dizendo se alguém saiu por ele. */
  let alvos: { rotulo: string | null; laco: boolean; quebrado: boolean }[] = [];

  const expr = (e: Expr) => aninhados(e, x => {
    if (x.k === 'lambda' && x.corpo.k === 'bloco') {
      const salvo = alvos;
      alvos = [];
      bloco(x.corpo, true);
      alvos = salvo;
    } else if (x.k === 'novo' && x.corpo) {
      classe({ ...d, membros: x.corpo, constantes: [] });
    } else if (x.k === 'switch') {
      switchVida(x.casos, x.seta, true, true);
    }
  });

  const bloco = (b: Bloco, vivo: Vida): Vida => sequencia(b.corpo, vivo);

  const sequencia = (is: Instr[], vivo: Vida): Vida => {
    let v = vivo;
    for (const i of is) {
      if (v === false) {
        err(i.ini, 'unreachable statement');
        v = i.k === 'vazia' ? false : 'recuperado';
      }
      v = instr(i, v);
    }
    return v;
  };

  const comAlvo = (rotulo: string | null, laco: boolean, f: () => Vida): { v: Vida; quebrado: boolean } => {
    const a = { rotulo, laco, quebrado: false };
    alvos.push(a);
    const v = f();
    alvos.pop();
    return { v, quebrado: a.quebrado };
  };

  const ou = (a: Vida, b: Vida): Vida => (a === true || b === true ? true : a === 'recuperado' || b === 'recuperado' ? 'recuperado' : false);

  const switchVida = (casos: CasoDeSwitch[], seta: boolean, expressao: boolean, vivo: Vida): Vida => {
    const r = comAlvo(null, false, () => {
      let fim: Vida = false;
      let anterior: Vida = false;
      for (const c of casos) {
        if (seta) fim = ou(fim, sequencia(instrucoesDoCaso(c), vivo));
        else anterior = sequencia(c.corpo, ou(vivo, anterior));
      }
      return seta ? fim : anterior;
    });
    if (expressao) return vivo;
    const temPadrao = casos.some(c => c.padrao);
    return ou(ou(r.v, r.quebrado), !temPadrao ? vivo : false);
  };

  const instr = (i: Instr, vivo: Vida): Vida => {
    switch (i.k) {
      case 'bloco': return bloco(i, vivo);
      case 'var':
        for (const dc of i.decl) if (dc.e) expr(dc.e);
        return vivo;
      case 'expr':
        expr(i.e);
        return vivo;
      case 'if': {
        expr(i.c);
        const a = instr(i.entao, vivo);
        const b = i.senao ? instr(i.senao, vivo) : vivo;
        return ou(a, b);
      }
      case 'while': {
        expr(i.c);
        const k = constante(i.c);
        const r = comAlvo(null, true, () => instr(i.corpo, k === false ? false : vivo));
        if (k === false) return vivo;
        return k === true ? (r.quebrado ? true : false) : vivo;
      }
      case 'do': {
        const r = comAlvo(null, true, () => instr(i.corpo, vivo));
        expr(i.c);
        const k = constante(i.c);
        return ou(k === true ? false : r.v, r.quebrado);
      }
      case 'for': {
        for (const x of i.init) instr(x, vivo);
        if (i.c) expr(i.c);
        for (const p of i.passo) expr(p);
        const k = constante(i.c);
        const r = comAlvo(null, true, () => instr(i.corpo, k === false ? false : vivo));
        if (k === false) return vivo;
        return k === true ? (r.quebrado ? true : false) : vivo;
      }
      case 'foreach': {
        expr(i.e);
        comAlvo(null, true, () => instr(i.corpo, vivo));
        return vivo;
      }
      case 'switch': {
        expr(i.e);
        return switchVida(i.casos, i.seta, false, vivo);
      }
      case 'rotulo': {
        const r = comAlvo(i.nome, i.corpo.k === 'while' || i.corpo.k === 'do' || i.corpo.k === 'for' || i.corpo.k === 'foreach', () => instr(i.corpo, vivo));
        return ou(r.v, r.quebrado);
      }
      case 'break': {
        const alvo = i.rotulo ? [...alvos].reverse().find(a => a.rotulo === i.rotulo) : [...alvos].reverse().find(a => a.rotulo === null);
        if (alvo && vivo !== false) alvo.quebrado = true;
        return false;
      }
      case 'continue':
        return false;
      case 'return':
        if (i.e) expr(i.e);
        return false;
      case 'throw':
        expr(i.e);
        return false;
      case 'yield':
        expr(i.e);
        return false;
      case 'try': {
        for (const r of i.recursos) instr(r, vivo);
        let v = bloco(i.corpo, vivo);
        for (const c of i.catches) v = ou(v, bloco(c.corpo, vivo));
        if (i.finally) {
          const f = bloco(i.finally, vivo);
          if (f === false) return false;
        }
        return v;
      }
      case 'classeLocal':
        classe(i.t);
        return vivo;
      case 'vazia':
        return vivo;
    }
  };

  const classe = (dt: DeclTipo) => {
    const salvo = alvos;
    for (const m of emOrdem(dt)) {
      alvos = [];
      if (m.k === 'campo') for (const dc of m.decl) { if (dc.e) expr(dc.e); }
      else if (m.k === 'inicializador') bloco(m.corpo, true);
      else if (m.k === 'tipo') classe(m);
      else if (m.corpo) {
        const fim = bloco(m.corpo, true);
        const ret = an.a.metodoDe.get(m)?.ret;
        if (m.k === 'metodo' && fim === true && ret && ret.k !== 'void') err(m.corpo.fecha, 'missing return statement');
      }
    }
    for (const k of dt.constantes) for (const a of k.args) expr(a);
    alvos = salvo;
  };

  classe(d);
}

/* ── 2. O que foi atribuído ───────────────────────────────────────────── */

/** O que certamente recebeu valor; `null` é código que não roda, onde tudo vale. */
type Atribuidos = Set<number> | null;

const inter = (a: Atribuidos, b: Atribuidos): Atribuidos => (a === null ? b && new Set(b) : b === null ? new Set(a) : new Set([...a].filter(x => b.has(x))));
const copia = (a: Atribuidos): Atribuidos => (a === null ? null : new Set(a));

function passadaDeAtribuicao(an: Analisador, d: DeclTipo, err: (pos: number, m: string) => void) {
  /** O que pode ter recebido valor: para o `final` que recebe duas vezes. */
  let talvez = new Set<number>();
  let ini: Atribuidos = new Set();
  /* Os campos `final` sem valor na declaração: o construtor precisa dar um a cada um. */
  let camposEmBranco = new Map<string, number>();
  const idsDeCampo = new Map<object, number>();
  let proximo = -1;
  let saidas: { rotulo: string | null; ini: Atribuidos }[] = [];
  let yields: Atribuidos[] | null = null;

  const rastreado = (l: Local) => !l.temInicial;

  const idDoCampo = (e: Expr): { id: number; nome: string } | null => {
    const s = an.a.simbolos.get(e);
    if (s?.k !== 'campo') return null;
    if (e.k === 'membro' && e.alvo.k !== 'this') return null;
    const id = camposEmBranco.get(s.f.nome);
    if (id === undefined || !idsDeCampo.has(s.f)) return null;
    return { id, nome: s.f.nome };
  };

  const usar = (e: Expr) => {
    const s = an.a.simbolos.get(e);
    if (s?.k === 'local' && rastreado(s.l)) {
      if (ini !== null && !ini.has(s.l.id)) {
        err(e.pos, `variable ${s.l.nome} might not have been initialized`);
        ini.add(s.l.id);
      }
      return;
    }
    const f = idDoCampo(e);
    if (f && ini !== null && !ini.has(f.id)) {
      err(e.pos, `variable ${f.nome} might not have been initialized`);
      ini.add(f.id);
    }
  };

  const atribuir = (alvo: Expr) => {
    let x = alvo;
    while (x.k === 'paren') x = x.e;
    const s = an.a.simbolos.get(x);
    if (s?.k === 'local' && rastreado(s.l)) {
      if (s.l.final && talvez.has(s.l.id)) err(x.pos, `variable ${s.l.nome} might already have been assigned`);
      if (ini !== null) ini.add(s.l.id);
      talvez.add(s.l.id);
      return;
    }
    const f = idDoCampo(x);
    if (f) {
      if (talvez.has(f.id)) err(x.pos, `variable ${f.nome} might already have been assigned`);
      if (ini !== null) ini.add(f.id);
      talvez.add(f.id);
    }
  };

  /** A condição, devolvendo o que vale quando ela dá verdadeiro e quando dá falso. */
  const condicao = (e: Expr): { v: Atribuidos; f: Atribuidos } => {
    if (e.k === 'paren') return condicao(e.e);
    if (e.k === 'bool') {
      const r = copia(ini);
      return e.v ? { v: r, f: null } : { v: null, f: r };
    }
    if (e.k === 'unario' && e.op === '!') {
      const r = condicao(e.e);
      return { v: r.f, f: r.v };
    }
    if (e.k === 'binario' && (e.op === '&&' || e.op === '||')) {
      const a = condicao(e.a);
      ini = copia(e.op === '&&' ? a.v : a.f);
      const b = condicao(e.b);
      return e.op === '&&' ? { v: b.v, f: inter(a.f, b.f) } : { v: inter(a.v, b.v), f: b.f };
    }
    expr(e);
    return { v: copia(ini), f: copia(ini) };
  };

  const expr = (e: Expr): void => {
    switch (e.k) {
      case 'nome':
        usar(e);
        return;
      case 'membro':
        expr(e.alvo);
        usar(e);
        return;
      case 'atrib': {
        let alvo = e.alvo;
        while (alvo.k === 'paren') alvo = alvo.e;
        if (alvo.k === 'indice') { expr(alvo.alvo); expr(alvo.i); }
        else if (alvo.k === 'membro' && alvo.alvo.k !== 'this') expr(alvo.alvo);
        if (e.op !== '=') usar(alvo);
        expr(e.e);
        atribuir(alvo);
        return;
      }
      case 'unario':
        if (e.op === '++' || e.op === '--') { expr(e.e); atribuir(e.e); return; }
        if (e.op === '!') { const r = condicao(e); ini = inter(r.v, r.f); return; }
        expr(e.e);
        return;
      case 'posfixo':
        expr(e.e);
        atribuir(e.e);
        return;
      case 'binario':
        if (e.op === '&&' || e.op === '||') { const r = condicao(e); ini = inter(r.v, r.f); return; }
        expr(e.a);
        expr(e.b);
        return;
      case 'cond': {
        const r = condicao(e.c);
        ini = copia(r.v);
        expr(e.a);
        const a = ini;
        ini = copia(r.f);
        expr(e.b);
        ini = inter(a, ini);
        return;
      }
      case 'lambda': {
        const salvoIni = copia(ini);
        const salvoTalvez = new Set(talvez);
        const salvoSaidas = saidas;
        saidas = [];
        if (e.corpo.k === 'bloco') bloco(e.corpo);
        else expr(e.corpo);
        ini = salvoIni;
        talvez = salvoTalvez;
        saidas = salvoSaidas;
        return;
      }
      case 'novo':
        for (const a of e.args) expr(a);
        if (e.corpo) {
          const salvo = copia(ini);
          classe({ ...d, membros: e.corpo, constantes: [], componentes: null }, false);
          ini = salvo;
        }
        return;
      case 'switch': {
        expr(e.e);
        const salvoY = yields;
        yields = [];
        switchAtrib(e.casos, e.seta, true);
        ini = yields.reduce<Atribuidos>((a, b) => inter(a, b), null);
        yields = salvoY;
        return;
      }
      default:
        for (const x of filhos(e)) expr(x);
    }
  };

  const fechaSaidas = (rotulo: string | null | undefined, depois: Atribuidos): Atribuidos => {
    let r = depois;
    saidas = saidas.filter(s => {
      if (s.rotulo === (rotulo ?? null)) {
        r = inter(r, s.ini);
        return false;
      }
      return true;
    });
    return r;
  };

  const switchAtrib = (casos: CasoDeSwitch[], seta: boolean, expressao: boolean) => {
    const inicio = copia(ini);
    let fins: Atribuidos = null;
    let anterior: Atribuidos = null;
    for (const c of casos) {
      if (seta) {
        ini = copia(inicio);
        if (expressao && c.seta && !('k' in c.seta && (c.seta.k === 'bloco' || c.seta.k === 'throw'))) {
          expr(c.seta as Expr);
          yields?.push(copia(ini));
          ini = null;
        } else sequencia(instrucoesDoCaso(c));
        fins = inter(fins, ini);
      } else {
        ini = inter(copia(inicio), anterior);
        if (anterior === null && casos.indexOf(c) === 0) ini = copia(inicio);
        sequencia(c.corpo);
        anterior = copia(ini);
      }
    }
    if (!seta) fins = anterior;
    const padrao = casos.some(c => c.padrao);
    ini = fechaSaidas(null, padrao ? fins : inter(fins, inicio));
  };

  const sequencia = (is: Instr[]) => { for (const i of is) instr(i); };
  const bloco = (b: Bloco) => sequencia(b.corpo);

  const instr = (i: Instr): void => {
    switch (i.k) {
      case 'bloco': return bloco(i);
      case 'var':
        for (const dc of i.decl) {
          if (dc.e) expr(dc.e);
          const l = an.a.locais.get(dc);
          if (l && ini !== null && dc.e) ini.add(l.id);
        }
        return;
      case 'expr': return expr(i.e);
      case 'if': {
        const r = condicao(i.c);
        ini = copia(r.v);
        instr(i.entao);
        const a = ini;
        ini = copia(r.f);
        if (i.senao) instr(i.senao);
        ini = inter(a, ini);
        return;
      }
      case 'while': {
        const r = condicao(i.c);
        ini = copia(r.v);
        instr(i.corpo);
        ini = fechaSaidas(null, r.f);
        return;
      }
      case 'do': {
        instr(i.corpo);
        const r = condicao(i.c);
        ini = fechaSaidas(null, r.f);
        return;
      }
      case 'for': {
        for (const x of i.init) instr(x);
        const r = i.c ? condicao(i.c) : { v: copia(ini), f: null };
        ini = copia(r.v);
        instr(i.corpo);
        for (const p of i.passo) expr(p);
        ini = fechaSaidas(null, r.f);
        return;
      }
      case 'foreach': {
        expr(i.e);
        const antes = copia(ini);
        instr(i.corpo);
        ini = fechaSaidas(null, antes);
        return;
      }
      case 'switch':
        expr(i.e);
        return switchAtrib(i.casos, i.seta, false);
      case 'rotulo': {
        instr(i.corpo);
        ini = fechaSaidas(i.nome, ini);
        return;
      }
      case 'break':
        saidas.push({ rotulo: i.rotulo, ini: copia(ini) });
        ini = null;
        return;
      case 'continue':
        ini = null;
        return;
      case 'yield':
        expr(i.e);
        yields?.push(copia(ini));
        ini = null;
        return;
      case 'return':
        if (i.e) expr(i.e);
        ini = null;
        return;
      case 'throw':
        expr(i.e);
        ini = null;
        return;
      case 'try': {
        const antes = copia(ini);
        for (const r of i.recursos) instr(r);
        bloco(i.corpo);
        let fim = ini;
        for (const c of i.catches) {
          ini = copia(antes);
          bloco(c.corpo);
          fim = inter(fim, ini);
        }
        if (i.finally) {
          ini = copia(antes);
          bloco(i.finally);
          const f = ini;
          ini = fim === null || f === null ? (f === null ? null : fim) : new Set([...fim, ...f]);
        } else ini = fim;
        return;
      }
      case 'classeLocal': {
        const salvo = copia(ini);
        classe(i.t, false);
        ini = salvo;
        return;
      }
      case 'vazia':
        return;
    }
  };

  /** A classe inteira; `topo` diz se os campos em branco dela são conferidos. */
  const classe = (dt: DeclTipo, conferirCampos = true) => {
    const salvoCampos = camposEmBranco;
    camposEmBranco = new Map();
    const c = an.a.classeDe.get(dt);
    if (conferirCampos && c) {
      for (const f of c.campos.values()) {
        if (!f.mods.has('final') || f.mods.has('static') || f.componente || f.constanteDeEnum || f.declarador?.e) continue;
        const id = proximo--;
        camposEmBranco.set(f.nome, id);
        idsDeCampo.set(f, id);
      }
    }
    /* Os inicializadores de instância rodam antes de todo construtor. */
    let depoisDosInicializadores: Atribuidos = new Set();
    const salvoTalvez = talvez;
    talvez = new Set();
    for (const m of emOrdem(dt)) {
      if (m.k === 'metodo' || m.k === 'construtor') continue;
      if (m.k === 'tipo') { classe(m); continue; }
      const estatico = (m.k === 'campo' && m.mods.includes('static')) || (m.k === 'inicializador' && m.estatico);
      ini = estatico ? new Set() : depoisDosInicializadores;
      if (m.k === 'campo') {
        for (const dc of m.decl) if (dc.e) expr(dc.e);
      } else bloco(m.corpo);
      if (!estatico) depoisDosInicializadores = ini ?? new Set();
    }
    const talvezDosInicializadores = talvez;
    for (const m of emOrdem(dt)) {
      if (m.k !== 'metodo' && m.k !== 'construtor') continue;
      if (!m.corpo) continue;
      saidas = [];
      const primeira = m.corpo.corpo[0];
      const chamaThis = m.k === 'construtor' && primeira?.k === 'expr' && primeira.e.k === 'chamada' && primeira.e.alvo.k === 'this';
      if (m.k === 'construtor' && !chamaThis) {
        ini = new Set(depoisDosInicializadores ?? []);
        talvez = new Set(talvezDosInicializadores);
      } else {
        /* O método, e o construtor que chama `this(...)`, já encontram os campos com valor. */
        ini = new Set(camposEmBranco.values());
        talvez = new Set(camposEmBranco.values());
      }
      bloco(m.corpo);
      if (m.k === 'construtor' && !chamaThis && !m.compacto && ini !== null) {
        for (const [nome, id] of camposEmBranco) {
          if (!ini.has(id)) err(m.corpo.fecha, `variable ${nome} might not have been initialized`);
        }
      }
    }
    if (conferirCampos && c && !dt.membros.some(m => m.k === 'construtor') && dt.tipo === 'class') {
      for (const [nome, id] of camposEmBranco) {
        if (!depoisDosInicializadores?.has(id)) {
          const f = c.campos.get(nome)!;
          err(f.declarador!.pos, `variable ${nome} not initialized in the default constructor`);
        }
      }
    }
    for (const k of dt.constantes) for (const a of k.args) { ini = new Set(); expr(a); }
    talvez = salvoTalvez;
    camposEmBranco = salvoCampos;
  };

  classe(d);
}

/* ── 3. As exceções verificadas ───────────────────────────────────────── */

interface Moldura {
  /** Os tipos de cada `catch` desta tentativa, na ordem. */
  tipos: Tipo[];
  /** As exceções verificadas que o corpo do `try` pode lançar. */
  lancadas: Tipo[];
}

function passadaDeExcecoes(an: Analisador, d: DeclTipo, err: (pos: number, m: string) => void) {
  const thr = an.a.classes.get('java.lang.Throwable')!;
  const exc = an.a.classes.get('java.lang.Exception')!;
  const rt = an.a.classes.get('java.lang.RuntimeException')!;
  let molduras: Moldura[] = [];
  let declaradas: Tipo[] = [];
  /** As exceções que ninguém trata: o `javac` só as aponta quando o método termina. */
  let pendentes: { pos: number; t: Tipo; recurso?: string }[] = [];
  /** O `catch` com o parâmetro efetivamente final relança só o que o `try` lançava. */
  const precisas = new Map<Local, Tipo[]>();

  const lancar = (t: Tipo, pos: number, recurso?: string) => {
    if (t.k !== 'classe') return;
    const verificada = an.verificada(t);
    for (let k = molduras.length - 1; k >= 0; k--) {
      const m = molduras[k];
      if (verificada) m.lancadas.push(t);
      if (m.tipos.some(c => ehSubtipo(t, c))) return;
    }
    if (!verificada) return;
    if (declaradas.some(c => ehSubtipo(t, c))) return;
    pendentes.push({ pos, t, recurso });
  };

  const fecharMetodo = () => {
    for (const p of pendentes) {
      err(p.pos, `unreported exception ${nomeDoTipo(p.t)}; must be caught or declared to be thrown${p.recurso ? `\n  exception thrown from implicit call to close() on resource variable '${p.recurso}'` : ''}`);
    }
    pendentes = [];
  };

  const lancadasPor = (m: Metodo, e: Expr): Tipo[] => {
    const info = an.a.chamadas.get(e);
    return m.throws.map(t => substituir(t, info?.subst ?? new Map()));
  };

  const expr = (e: Expr): void => {
    if (e.k === 'lambda') {
      const info = an.a.lambdas.get(e);
      const salvo = { molduras, declaradas, pendentes };
      molduras = [];
      declaradas = info ? info.m.throws : [];
      pendentes = [];
      if (e.corpo.k === 'bloco') bloco(e.corpo);
      else expr(e.corpo);
      fecharMetodo();
      ({ molduras, declaradas, pendentes } = salvo);
      return;
    }
    for (const x of filhos(e)) expr(x);
    if (e.k === 'chamada' || e.k === 'novo') {
      const info = an.a.chamadas.get(e);
      if (info) for (const t of lancadasPor(info.m, e)) lancar(t, e.pos);
      if (e.k === 'novo' && e.corpo) {
        const salvo = { molduras, declaradas, pendentes };
        molduras = [];
        declaradas = [];
        pendentes = [];
        classe({ ...d, membros: e.corpo, constantes: [], componentes: null });
        ({ molduras, declaradas, pendentes } = salvo);
      }
    }
    if (e.k === 'switch') {
      for (const c of e.casos) sequencia(instrucoesDoCaso(c));
    }
  };

  const sequencia = (is: Instr[]) => { for (const i of is) instr(i); };
  const bloco = (b: Bloco) => sequencia(b.corpo);

  const instr = (i: Instr): void => {
    switch (i.k) {
      case 'bloco': return bloco(i);
      case 'var': for (const dc of i.decl) if (dc.e) expr(dc.e); return;
      case 'expr': return expr(i.e);
      case 'if': expr(i.c); instr(i.entao); if (i.senao) instr(i.senao); return;
      case 'while': expr(i.c); instr(i.corpo); return;
      case 'do': instr(i.corpo); expr(i.c); return;
      case 'for': for (const x of i.init) instr(x); if (i.c) expr(i.c); instr(i.corpo); for (const p of i.passo) expr(p); return;
      case 'foreach': expr(i.e); instr(i.corpo); return;
      case 'switch': expr(i.e); for (const c of i.casos) sequencia(instrucoesDoCaso(c)); return;
      case 'rotulo': return instr(i.corpo);
      case 'return': if (i.e) expr(i.e); return;
      case 'yield': return expr(i.e);
      case 'throw': {
        expr(i.e);
        let x = i.e;
        while (x.k === 'paren') x = x.e;
        const s = x.k === 'nome' ? an.a.simbolos.get(x) : undefined;
        const precisa = s?.k === 'local' ? precisas.get(s.l) : undefined;
        if (precisa && s?.k === 'local' && efetivamenteFinal(an, s.l)) {
          for (const t of precisa) lancar(t, i.pos);
          return;
        }
        const t = an.a.tipos.get(i.e);
        if (t) lancar(t, i.pos);
        return;
      }
      case 'try': {
        const tipos = i.catches.map(c => an.a.tiposDoCatch.get(c) ?? []);
        const m: Moldura = { tipos: tipos.flat(), lancadas: [] };
        molduras.push(m);
        for (const r of i.recursos) {
          instr(r);
          /* Fechar o recurso também lança: o `close()` dele. */
          const nome = r.k === 'var' ? r.decl[0] : null;
          const l = nome ? an.a.locais.get(nome) : undefined;
          const t = l?.t ?? (r.k === 'expr' ? an.a.tipos.get(r.e) : undefined);
          if (t && t.k === 'classe') {
            const close = an.metodosDoTipo(t, 'close').find(x => x.m.params.length === 0);
            if (close) {
              for (const x of close.m.throws) lancar(substituir(x, new Map()), nome?.pos ?? r.pos, nome?.nome ?? undefined);
            }
          }
        }
        bloco(i.corpo);
        molduras.pop();
        const vistos: Tipo[] = [];
        i.catches.forEach((c, k) => {
          for (const t of tipos[k]) {
            if (t.k !== 'classe') continue;
            if (vistos.some(v => ehSubtipo(t, v))) {
              err(c.pos, `exception ${nomeDoTipo(t)} has already been caught`);
            } else if (an.verificada(t) && t.c !== exc && t.c !== thr && !m.lancadas.some(x => ehSubtipo(x, t) || ehSubtipo(t, x))) {
              err(c.pos, `exception ${nomeDoTipo(t)} is never thrown in body of corresponding try statement`);
            }
          }
          vistos.push(...tipos[k]);
          const l = an.a.locais.get(c);
          if (l) {
            const pegas = m.lancadas.filter(x => tipos[k].some(t => ehSubtipo(x, t)));
            const aceitas = [...new Map(pegas.map(x => [nomeDoTipo(x), x])).values()];
            /* Além do que o `try` lança, o parâmetro pode trazer qualquer não verificada. */
            if (tipos[k].some(t => ehSubtipo(tipoDaClasse(rt), t) || ehSubtipo(t, tipoDaClasse(rt)))) precisas.set(l, aceitas);
            else precisas.set(l, [...aceitas, ...tipos[k].filter(t => !an.verificada(t))]);
          }
          bloco(c.corpo);
        });
        if (i.finally) bloco(i.finally);
        return;
      }
      case 'classeLocal': {
        const salvo = { molduras, declaradas, pendentes };
        molduras = [];
        declaradas = [];
        pendentes = [];
        classe(i.t);
        ({ molduras, declaradas, pendentes } = salvo);
        return;
      }
      default:
        return;
    }
  };

  const classe = (dt: DeclTipo) => {
    const c = an.a.classeDe.get(dt);
    for (const m of emOrdem(dt)) {
      molduras = [];
      pendentes = [];
      if (m.k === 'tipo') { classe(m); continue; }
      if (m.k === 'campo') {
        declaradas = [];
        for (const dc of m.decl) if (dc.e) expr(dc.e);
      } else if (m.k === 'inicializador') {
        declaradas = [];
        bloco(m.corpo);
      } else if (m.corpo) {
        const info = an.a.metodoDe.get(m);
        declaradas = info?.throws ?? [];
        bloco(m.corpo);
      }
      fecharMetodo();
    }
    for (const k of dt.constantes) {
      declaradas = [];
      for (const a of k.args) expr(a);
      fecharMetodo();
    }
    void c;
  };

  classe(d);
}
