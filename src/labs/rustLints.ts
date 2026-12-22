import { diagnostico, type Trecho, type Rotulo, type Filho, type DiagnosticoRust } from './rustLexico';
import type { ArquivoRust, ItemFn, ItemStruct, ItemEnum, ItemImpl, ItemConst, ItemTraco, ItemUse, Expr, Padrao } from './rustSintaxe';
import type { Programa, Global } from './rustAnalisador';

/**
 * Os avisos que olham o crate inteiro: o `use` que ninguém usa e o código
 * morto — a função que ninguém chama, a struct que ninguém constrói, o campo
 * que ninguém lê.
 *
 * O primeiro sai sempre, e antes de tudo: o rustc o acha na resolução de
 * nomes. O segundo só num programa sem erro, depois de todos os outros.
 *
 * O `Debug` derivado não conta como leitura, e o rustc diz isso numa nota: é
 * o que faz `#[derive(Debug)] struct Ficha { idade: u8 }` impressa com `{:?}`
 * avisar que `idade` nunca é lido.
 */

const lista = (nomes: string[]) => {
  const q = nomes.map(n => `\`${n}\``);
  if (q.length === 1) return q[0];
  if (q.length === 2) return `${q[0]} and ${q[1]}`;
  return `${q.slice(0, -1).join(', ')}, and ${q[q.length - 1]}`;
};

/** O trecho só do nome dentro do trecho de um campo ou variante (`pub nome: T` → `nome`). */
function trechoDoNome(fonte: string[], t: Trecho, nome: string): Trecho {
  const n = Array.from(nome).length;
  for (let i = t.lo; i + n <= t.hi; i++) if (fonte.slice(i, i + n).join('') === nome) return { arq: t.arq, lo: i, hi: i + n };
  return t;
}

/** Os traços que se importam para usar um método: o `use` vale quando o método aparece. */
const METODOS_DO_TRACO: Record<string, RegExp> = {
  Write: /\.(flush|write_all|write_fmt|write)\s*\(|\bwrite(ln)?!\s*\(/,
  BufRead: /\.(lines|read_line|split)\s*\(/,
  Read: /\.(read_to_string|read_to_end|read)\s*\(/,
};

export function lintsDoCrate(p: Programa, g: Global, arquivo: ArquivoRust, semErros: boolean): DiagnosticoRust[] {
  const out: DiagnosticoRust[] = [];
  const letras = Array.from(arquivo.fonte.letras);
  const texto = letras.join('');
  const notas: Set<string> = (g as Global & { notasDeLint?: Set<string> }).notasDeLint ??= new Set();

  // ---------- imports sem uso ----------
  let k = 0;
  for (const it of arquivo.itens) {
    if (it.k !== 'use') continue;
    const u = it as ItemUse;
    const agrupado = u.caminhos.length > 1 || letras.slice(u.t.lo, u.t.hi).includes('{');
    const naoUsados: { nome: string; t: Trecho }[] = [];
    for (const c of u.caminhos) {
      if (c.glob) continue;
      const ultimo = c.c[c.c.length - 1];
      const nome = c.alias ?? (ultimo === 'self' ? c.c[c.c.length - 2] : ultimo);
      const uso = g.usos.get(nome);
      if (!uso || uso.usado) continue;
      const re = METODOS_DO_TRACO[nome];
      if (re && re.test(texto)) continue;
      let t = c.t;
      if (!agrupado) {
        let fim = u.t.hi;
        while (fim > u.t.lo && (letras[fim - 1] === ';' || /\s/.test(letras[fim - 1]))) fim--;
        let ini = u.t.lo + 3;
        while (/\s/.test(letras[ini])) ini++;
        t = { arq: c.t.arq, lo: ini, hi: fim };
      }
      naoUsados.push({ nome: agrupado ? (ultimo === 'self' ? 'self' : ultimo) : c.c.join('::'), t });
    }
    if (!naoUsados.length) continue;
    const filhos: Filho[] = [];
    if (!notas.has('unused_imports')) { notas.add('unused_imports'); filhos.push({ nivel: 'note', msg: '`#[warn(unused_imports)]` (part of `#[warn(unused)]`) on by default' }); }
    const d = diagnostico('warning', `unused import${naoUsados.length > 1 ? 's' : ''}: ${lista(naoUsados.map(x => x.nome))}`, naoUsados.map(x => ({ trecho: x.t, texto: '', primario: true })), { filhos, fase: 2 });
    d.ordem = 1e9 + (k++);
    d.sugestoes = 1;
    out.push(d);
  }

  if (!semErros) return out;

  // ---------- código morto ----------
  const lidosNaVariante = camposLidosEmPadroes(p, arquivo);
  const lidos = camposLidosNoCodigoVivo(p, g, arquivo);
  const tiposVivos = tiposNomeadosNoCodigoVivo(g, arquivo);
  const mortos: DiagnosticoRust[] = [];
  const aviso = (msg: string, rotulos: Rotulo[], filhos: Filho[] = []) => {
    if (!notas.has('dead_code')) { notas.add('dead_code'); filhos.push({ nivel: 'note', msg: '`#[warn(dead_code)]` (part of `#[warn(unused)]`) on by default' }); }
    const d = diagnostico('warning', msg, rotulos, { filhos, fase: 6 });
    d.ordem = mortos.length;
    mortos.push(d);
  };
  const notaDerivada = (nome: string, derive: { nome: string }[]) => {
    const ign = derive.map(d => d.nome).filter(n => n === 'Debug' || n === 'Clone').sort();
    if (!ign.length) return [];
    if (ign.length === 1) return [{ nivel: 'note' as const, msg: `\`${nome}\` has a derived impl for the trait \`${ign[0]}\`, but this is intentionally ignored during dead code analysis` }];
    return [{ nivel: 'note' as const, msg: `\`${nome}\` has derived impls for the traits ${lista(ign)}, but these are intentionally ignored during dead code analysis` }];
  };
  for (const it of arquivo.itens) {
    switch (it.k) {
      case 'fn': {
        const f = it as ItemFn;
        if (f.nome === 'main') break;
        const info = g.fns.get(f.nome);
        if (info && !info.usado) aviso(`function \`${f.nome}\` is never used`, [{ trecho: f.tNome, texto: '', primario: true }]);
        break;
      }
      case 'struct': {
        const s = it as ItemStruct;
        const a = g.adts.get(s.nome);
        if (!a) break;
        if (!a.construida && !tiposVivos.has(s.nome)) { aviso(`struct \`${s.nome}\` is never constructed`, [{ trecho: s.tNome, texto: '', primario: true }]); break; }
        const nao = (s.campos ?? []).filter(c => !lidos.has(`${s.nome}.${c.nome}`) && !c.nome.startsWith('_'));
        if (!nao.length) break;
        aviso(`field${nao.length > 1 ? 's' : ''} ${lista(nao.map(c => c.nome))} ${nao.length > 1 ? 'are' : 'is'} never read`, [
          { trecho: s.tNome, texto: `field${nao.length > 1 ? 's' : ''} in this struct`, primario: false },
          ...nao.map(c => ({ trecho: trechoDoNome(letras, c.t, c.nome), texto: '', primario: true })),
        ], notaDerivada(s.nome, s.attrs.derive));
        break;
      }
      case 'enum': {
        const en = it as ItemEnum;
        const a = g.adts.get(en.nome);
        if (!a) break;
        const variantes = a.variantes ?? [];
        if (!variantes.some(v => v.construida) && !a.construida) {
          aviso(`enum \`${en.nome}\` is never used`, [{ trecho: en.tNome, texto: '', primario: true }]);
          break;
        }
        const nao = en.variantes.filter(v => !variantes.find(x => x.nome === v.nome)?.construida);
        if (nao.length) {
          aviso(`variant${nao.length > 1 ? 's' : ''} ${lista(nao.map(v => v.nome))} ${nao.length > 1 ? 'are' : 'is'} never constructed`, [
            { trecho: en.tNome, texto: `variant${nao.length > 1 ? 's' : ''} in this enum`, primario: false },
            ...nao.map(v => ({ trecho: trechoDoNome(letras, v.t, v.nome), texto: '', primario: true })),
          ], notaDerivada(en.nome, en.attrs.derive));
        }
        for (const v of en.variantes) {
          if (!variantes.find(x => x.nome === v.nome)?.construida || !v.campos) continue;
          const naoLidos = v.campos.filter(c => !lidosNaVariante.has(`${en.nome}::${v.nome}.${c.nome}`));
          if (!naoLidos.length) continue;
          aviso(`field${naoLidos.length > 1 ? 's' : ''} ${lista(naoLidos.map(c => c.nome))} ${naoLidos.length > 1 ? 'are' : 'is'} never read`, [
            { trecho: trechoDoNome(letras, v.t, v.nome), texto: `field${naoLidos.length > 1 ? 's' : ''} in this variant`, primario: false },
            ...naoLidos.map(c => ({ trecho: trechoDoNome(letras, c.t, c.nome), texto: '', primario: true })),
          ], notaDerivada(en.nome, en.attrs.derive));
        }
        break;
      }
      case 'impl': {
        const im = it as ItemImpl;
        if (im.traco) break;
        const info = g.impls.find(x => x.item === im);
        if (!info) break;
        const nao = im.fns.filter(f => !info.metodos.get(f.nome)?.usado);
        if (!nao.length) break;
        const todosMetodos = nao.every(f => f.eu);
        const todasAssoc = nao.every(f => !f.eu);
        const plural = nao.length > 1;
        const tipo = todosMetodos ? (plural ? 'methods' : 'method') : todasAssoc ? (plural ? 'associated functions' : 'associated function') : 'associated items';
        aviso(`${tipo} ${lista(nao.map(f => f.nome))} ${plural ? 'are' : 'is'} never used`, [
          { trecho: im.tCabeca, texto: `${tipo} in this implementation`, primario: false },
          ...nao.map(f => ({ trecho: f.tNome, texto: '', primario: true })),
        ]);
        break;
      }
      case 'const': {
        const c = it as ItemConst;
        const info = g.consts.get(c.nome) as { usado?: boolean } | undefined;
        if (info && !info.usado) aviso(`${c.estatico ? 'static' : 'constant'} \`${c.nome}\` is never used`, [{ trecho: c.tNome, texto: '', primario: true }]);
        break;
      }
      case 'trait': {
        const t = it as ItemTraco;
        const info = g.tracos.get(t.nome);
        if (info && !info.usado) aviso(`trait \`${t.nome}\` is never used`, [{ trecho: t.tNome, texto: '', primario: true }]);
        break;
      }
      default: break;
    }
  }
  out.push(...mortos);
  return out;
}

/**
 * Os campos lidos por código vivo: o rustc acha o código morto por
 * alcance, e um campo que só a função que ninguém chama lê continua nunca
 * lido. As funções vivas são o `main`, as que alguém chama e as dos `impl`
 * de traço.
 */
function camposLidosNoCodigoVivo(p: Programa, g: Global, arquivo: ArquivoRust): Set<string> {
  const out = new Set<string>();
  const alvos = new Set<number>();
  const ir = (x: unknown) => {
    if (!x || typeof x !== 'object') return;
    const e = x as Expr;
    if (e.k === 'atrib' && e.op === '=' && e.alvo.k === 'campo') alvos.add(e.alvo.id);
    if (e.k === 'campo' && !alvos.has(e.id)) {
      const info = p.anot.campos.get(e.id);
      if (info?.adt) out.add(`${info.adt.nome}.${e.nome}`);
    }
    for (const v of Object.values(x as Record<string, unknown>)) {
      if (Array.isArray(v)) v.forEach(ir);
      else if (v && typeof v === 'object' && !('arq' in (v as object))) ir(v);
    }
  };
  for (const it of arquivo.itens) {
    if (it.k === 'fn') { const f = g.fns.get(it.nome); if (it.nome === 'main' || f?.usado) ir(it.corpo); }
    if (it.k === 'impl') {
      const info = g.impls.find(x => x.item === it);
      for (const f of it.fns) if (it.traco || info?.metodos.get(f.nome)?.usado) ir(f.corpo);
    }
  }
  return out;
}

/**
 * Os tipos que o código vivo nomeia. O rustc só diz que uma estrutura "is
 * never constructed" quando nenhum código vivo a nomeia: a que aparece na
 * assinatura de uma função viva, numa anotação dentro dela ou no campo de uma
 * estrutura viva não é acusada — só os campos dela que ninguém lê. Medido no
 * rustc 1.97: `struct No` dentro do `Option<Box<No>>` de uma lista viva não
 * ganha aviso, e a de uma estrutura morta ganha.
 */
function tiposNomeadosNoCodigoVivo(g: Global, arquivo: ArquivoRust): Set<string> {
  const nomes = new Set<string>();
  const ir = (x: unknown) => {
    if (!x || typeof x !== 'object') return;
    const seg = (x as { seg?: unknown }).seg;
    if (Array.isArray(seg)) for (const s of seg) if (s && typeof (s as { nome?: unknown }).nome === 'string') nomes.add((s as { nome: string }).nome);
    for (const v of Object.values(x as Record<string, unknown>)) {
      if (Array.isArray(v)) v.forEach(ir);
      else if (v && typeof v === 'object' && !('arq' in (v as object))) ir(v);
    }
  };
  for (const it of arquivo.itens) {
    if (it.k === 'fn') { const f = g.fns.get(it.nome); if (it.nome === 'main' || f?.usado) ir(it); }
    if (it.k === 'impl') {
      const info = g.impls.find(x => x.item === it);
      for (const f of it.fns) if (it.traco || info?.metodos.get(f.nome)?.usado) ir(f);
    }
  }
  // o campo de uma estrutura viva também nomeia: Lista viva leva o No do Option<Box<No>> junto
  let mudou = true;
  while (mudou) {
    mudou = false;
    for (const it of arquivo.itens) {
      if (it.k !== 'struct') continue;
      const a = g.adts.get(it.nome);
      if (!(a?.construida || nomes.has(it.nome))) continue;
      const antes = nomes.size;
      for (const c of (it as ItemStruct).campos ?? []) ir(c.tipo);
      for (const t of (it as ItemStruct & { tupla?: unknown[] }).tupla ?? []) ir(t);
      if (nomes.size > antes) mudou = true;
    }
  }
  return nomes;
}

/** Os campos de variante que algum padrão lê pelo nome: `Reuniao { dia }` lê, `Reuniao { .. }` não. */
function camposLidosEmPadroes(p: Programa, arquivo: ArquivoRust): Set<string> {
  const out = new Set<string>();
  const ir = (x: unknown) => {
    if (!x || typeof x !== 'object') return;
    const q = x as Padrao;
    if (q.k === 'est' && 'campos' in q && Array.isArray(q.campos) && q.campos.length && 'pat' in (q.campos[0] ?? {})) {
      const info = p.anot.padroes.get(q.id);
      if (info?.adt && info.variante) for (const c of q.campos) if (c.pat.k !== 'curinga') out.add(`${info.adt.nome}::${info.variante}.${c.nome}`);
    }
    for (const v of Object.values(x as Record<string, unknown>)) {
      if (Array.isArray(v)) v.forEach(ir);
      else if (v && typeof v === 'object' && !('arq' in (v as object))) ir(v);
    }
  };
  for (const it of arquivo.itens) ir(it);
  void (null as unknown as Expr);
  return out;
}
