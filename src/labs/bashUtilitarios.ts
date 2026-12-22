/**
 * Os programas de `/usr/bin` que o bash chama: coreutils, grep, sed, find.
 *
 * Eles não são do shell. O `cd` é (muda o shell em que você está), o `ls` não
 * é (roda, escreve e acaba). A diferença aparece nas mensagens: o erro de um
 * comando de dentro começa por `bash: line 3: cd:`, e o de um programa começa
 * pelo nome dele, `ls: cannot access`, sem linha nenhuma — porque é outro
 * programa escrevendo, e ele não sabe de script nenhum.
 *
 * Os textos são os do GNU em `C.UTF-8`, que é o que o computador do clube
 * escreve num terminal sem tradução, e as travas os conferem contra os de
 * verdade. Duas coisas não se imitam e as travas sabem: a ordem em que `find`
 * e `grep -r` percorrem uma pasta (no disco de verdade é a ordem em que os
 * nomes caíram na tabela da pasta, e aqui é a alfabética) e a hora do `ls -l`.
 */

import {
  type NoSh, type Sistema, ERRO, MASCARA, absoluto, acharSh, arquivoSh, clonarNo, gravar, motivoDaFalta,
  nomeDoCaminho, paiDoCaminho, pastaSh, percorrer, porByte, porNo, textoDoModo, tirarNo,
} from './bashSistema';
import { casaCuringa, regexPosix, ErroDeRegex } from './bashPadrao';
import type { Fds } from './bashExecucao';

export interface Contexto {
  sis: Sistema;
  cwd: string;
  env: Record<string, string>;
  fds: Fds;
  /** Para o `xargs` e o `find -exec`, que rodam outro comando. */
  executar: (nome: string, args: string[], fds: Fds) => number;
}

export type Utilitario = (args: string[], ctx: Contexto) => number;

const bytes = (t: string) => new TextEncoder().encode(t).length;

/* ── O tempo ──────────────────────────────────────────────────────────────── */

/* São Paulo não tem horário de verão desde 2019, e o simulador só anda depois disso. */
export const FUSO = -3 * 3600;
const DIAS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MESES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function partesDaHora(t: number) {
  const d = new Date((t + FUSO) * 1000);
  return {
    ano: d.getUTCFullYear(), mes: d.getUTCMonth() + 1, dia: d.getUTCDate(),
    hora: d.getUTCHours(), min: d.getUTCMinutes(), seg: d.getUTCSeconds(), semana: d.getUTCDay(),
  };
}

export function horaDe(ano: number, mes: number, dia: number, hora = 0, min = 0, seg = 0): number {
  return Date.UTC(ano, mes - 1, dia, hora, min, seg) / 1000 - FUSO;
}

const p2 = (n: number) => String(n).padStart(2, '0');

export function formatarData(t: number, formato: string): string {
  const h = partesDaHora(t);
  const inicioDoAno = horaDe(h.ano, 1, 1);
  const tabela: Record<string, () => string> = {
    Y: () => String(h.ano), y: () => p2(h.ano % 100), m: () => p2(h.mes), d: () => p2(h.dia),
    e: () => String(h.dia).padStart(2, ' '), H: () => p2(h.hora), M: () => p2(h.min), S: () => p2(h.seg),
    I: () => p2(((h.hora + 11) % 12) + 1), p: () => (h.hora < 12 ? 'AM' : 'PM'), k: () => String(h.hora).padStart(2, ' '),
    F: () => `${h.ano}-${p2(h.mes)}-${p2(h.dia)}`, T: () => `${p2(h.hora)}:${p2(h.min)}:${p2(h.seg)}`,
    R: () => `${p2(h.hora)}:${p2(h.min)}`, D: () => `${p2(h.mes)}/${p2(h.dia)}/${p2(h.ano % 100)}`,
    s: () => String(t), A: () => DIAS[h.semana], a: () => DIAS[h.semana].slice(0, 3),
    B: () => MESES[h.mes - 1], b: () => MESES[h.mes - 1].slice(0, 3), h: () => MESES[h.mes - 1].slice(0, 3),
    j: () => String(Math.floor((t - inicioDoAno) / 86400) + 1).padStart(3, '0'),
    u: () => String(h.semana || 7), w: () => String(h.semana), Z: () => '-03', z: () => '-0300',
    n: () => '\n', t: () => '\t', '%': () => '%',
    c: () => `${DIAS[h.semana].slice(0, 3)} ${MESES[h.mes - 1].slice(0, 3)} ${String(h.dia).padStart(2, ' ')} ${p2(h.hora)}:${p2(h.min)}:${p2(h.seg)} ${h.ano}`,
  };
  return formato.replace(/%([-_0]?)([A-Za-z%])/g, (todo, mod: string, c: string) => {
    const f = tabela[c];
    if (!f) return todo;
    let v = f();
    if (mod === '-') v = v.replace(/^[0 ]+(?=\d)/, '');
    else if (mod === '_') v = v.replace(/^0(?=\d)/, ' ');
    return v;
  });
}

/** O que o `date -d` e o `touch -d` entendem — o pedaço que as lições usam. */
export function lerData(texto: string, agora: number): number | null {
  const t = texto.trim().toLowerCase();
  if (t === '' || t === 'now' || t === 'today') return agora;
  if (/^@-?\d+$/.test(t)) return Number(t.slice(1));
  const hoje = partesDaHora(agora);
  const meiaNoite = horaDe(hoje.ano, hoje.mes, hoje.dia);
  const relativo = (base: number, resto: string): number | null => {
    let r = base;
    const re = /([+-]?\d+)?\s*(seconds?|secs?|minutes?|mins?|hours?|days?|weeks?|months?|years?)(\s+ago)?/g;
    let m: RegExpExecArray | null;
    let usado = '';
    while ((m = re.exec(resto))) {
      usado += m[0];
      let n = Number(m[1] ?? 1);
      if (m[3]) n = -n;
      const u = m[2];
      if (/^sec/.test(u)) r += n;
      else if (/^min/.test(u)) r += n * 60;
      else if (/^hour/.test(u)) r += n * 3600;
      else if (/^day/.test(u)) r += n * 86400;
      else if (/^week/.test(u)) r += n * 7 * 86400;
      else {
        const h = partesDaHora(r);
        const meses = /^month/.test(u) ? n : n * 12;
        const d = new Date(Date.UTC(h.ano, h.mes - 1 + meses, h.dia, h.hora, h.min, h.seg));
        r = d.getTime() / 1000 - FUSO;
      }
    }
    if (resto.replace(/\s+/g, '') !== usado.replace(/\s+/g, '')) return null;
    return r;
  };
  if (t === 'yesterday') return agora - 86400;
  if (t === 'tomorrow') return agora + 86400;
  const abs = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ t](\d{1,2}):(\d{2})(?::(\d{2}))?)?(.*)$/.exec(t);
  if (abs) {
    const [, a, me, d, h, mi, s, resto] = abs;
    if (Number(me) < 1 || Number(me) > 12 || Number(d) < 1 || Number(d) > 31 || Number(h ?? 0) > 23 || Number(mi ?? 0) > 59) return null;
    const base = horaDe(Number(a), Number(me), Number(d), Number(h ?? 0), Number(mi ?? 0), Number(s ?? 0));
    if (partesDaHora(base).dia !== Number(d)) return null;
    return resto.trim() ? relativo(base, resto) : base;
  }
  const soHora = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(t);
  if (soHora) return meiaNoite + Number(soHora[1]) * 3600 + Number(soHora[2]) * 60 + Number(soHora[3] ?? 0);
  if (/\d|seconds?|minutes?|hours?|days?|weeks?|months?|years?/.test(t)) return relativo(agora, t);
  return null;
}

/* ── Entrada dos programas ────────────────────────────────────────────────── */

const ajuda = (prog: string) => `Try '${prog} --help' for more information.\n`;

function erro(ctx: Contexto, texto: string) { ctx.fds[2].escrever(texto); }

/** As opções curtas juntas (`-rn`) e separadas, até o `--`. */
function opcoes(args: string[], comValor: string, longas: Record<string, string> = {}, pararNoPrimeiro = false): { o: Record<string, string | true>; resto: string[]; ruim?: string } {
  const o: Record<string, string | true> = {};
  const resto: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') { resto.push(...args.slice(i + 1)); break; }
    if (a.startsWith('--') && a.length > 2) {
      const [nome, valor] = a.slice(2).split('=');
      if (!(nome in longas)) return { o, resto, ruim: a };
      o[longas[nome]] = valor ?? true;
      continue;
    }
    if (a.startsWith('-') && a.length > 1) {
      for (let k = 1; k < a.length; k++) {
        const c = a[k];
        if (comValor.includes(c)) {
          const v = a.slice(k + 1) || args[++i];
          if (v === undefined) return { o, resto, ruim: `-${c}` };
          o[c] = v;
          break;
        }
        o[c] = true;
      }
      continue;
    }
    if (pararNoPrimeiro) { resto.push(...args.slice(i)); break; }
    resto.push(a);
  }
  return { o, resto };
}

/** O texto de um arquivo para quem lê, ou a mensagem de por que não deu. */
function lerArquivo(ctx: Contexto, nome: string): { texto: string } | { erro: 'ENOENT' | 'EISDIR' | 'EACCES' | 'ENOTDIR' } {
  if (nome === '-') return { texto: ctx.fds[0].resto() };
  if (nome === '/dev/null') return { texto: '' };
  const caminho = absoluto(ctx.cwd, nome);
  const no = acharSh(ctx.sis.disco, caminho);
  if (!no) return { erro: motivoDaFalta(ctx.sis.disco, caminho) };
  if (no.tipo === 'pasta') return { erro: 'EISDIR' };
  if (!(no.modo & 0o400)) return { erro: 'EACCES' };
  return { texto: no.conteudo ?? '' };
}

/** As linhas de um texto, sem a quebra do fim, e se a última tinha quebra. */
function linhas(t: string): string[] {
  if (t === '') return [];
  const l = t.split('\n');
  if (l[l.length - 1] === '') l.pop();
  return l;
}

const comQuebra = (ls: string[]) => ls.map(l => `${l}\n`).join('');

/* ── ls ───────────────────────────────────────────────────────────────────── */

function colunas(nomes: string[], largura = 80): string {
  if (!nomes.length) return '';
  const tam = nomes.map(n => [...n].length);
  for (let cols = Math.min(nomes.length, Math.floor(largura / 3)); cols >= 1; cols--) {
    const linhasN = Math.ceil(nomes.length / cols);
    const larg: number[] = [];
    for (let c = 0; c < cols; c++) {
      let m = 0;
      for (let r = 0; r < linhasN; r++) { const k = c * linhasN + r; if (k < nomes.length) m = Math.max(m, tam[k]); }
      larg.push(m);
    }
    const total = larg.reduce((a, b) => a + b, 0) + (cols - 1) * 2;
    if (total <= largura || cols === 1) {
      const saida: string[] = [];
      for (let r = 0; r < linhasN; r++) {
        let l = '';
        for (let c = 0; c < cols; c++) {
          const k = c * linhasN + r;
          if (k >= nomes.length) continue;
          const prox = (c + 1) * linhasN + r;
          l += prox < nomes.length ? nomes[k] + ' '.repeat(larg[c] - tam[k] + 2) : nomes[k];
        }
        saida.push(l);
      }
      return comQuebra(saida);
    }
  }
  return comQuebra(nomes);
}

const MESES_CURTOS = MESES.map(m => m.slice(0, 3));

function blocos(no: NoSh): number {
  if (no.tipo === 'pasta') return 4;
  const n = bytes(no.conteudo ?? '');
  return Math.ceil(n / 4096) * 4;
}

function linhaLonga(ctx: Contexto, no: NoSh, nome: string, larguras: number[]): string {
  const links = no.tipo === 'pasta' ? 2 + Object.values(no.filhos ?? {}).filter(f => f.tipo === 'pasta').length : 1;
  const tamanho = no.tipo === 'pasta' ? 4096 : bytes(no.conteudo ?? '');
  const h = partesDaHora(no.mtime);
  const recente = ctx.sis.agora - no.mtime < 15778476 && no.mtime <= ctx.sis.agora + 3600;
  const quando = `${MESES_CURTOS[h.mes - 1]} ${String(h.dia).padStart(2, ' ')} ${recente ? `${p2(h.hora)}:${p2(h.min)}` : ` ${h.ano}`}`;
  return `${textoDoModo(no)} ${String(links).padStart(larguras[0])} ${ctx.sis.usuario.padEnd(larguras[1])} ${ctx.sis.usuario.padEnd(larguras[1])} ${String(tamanho).padStart(larguras[2])} ${quando} ${nome}`;
}

const ls: Utilitario = (args, ctx) => {
  const { o, resto, ruim } = opcoes(args, '', { all: 'a', 'almost-all': 'A' });
  if (ruim) { erro(ctx, `ls: unrecognized option '${ruim}'\n${ajuda('ls')}`); return 2; }
  const todos = !!o.a, quaseTodos = !!o.A, longo = !!o.l, umPorLinha = !!o['1'];
  const porHora = !!o.t, reverso = !!o.r, soPasta = !!o.d;
  const alvos = resto.length ? resto : ['.'];
  let codigo = 0;
  const arquivos: { nome: string; no: NoSh }[] = [];
  const pastas: { nome: string; no: NoSh }[] = [];
  for (const a of alvos) {
    const caminho = absoluto(ctx.cwd, a);
    const no = acharSh(ctx.sis.disco, caminho);
    if (!no) { erro(ctx, `ls: cannot access '${a}': ${ERRO[motivoDaFalta(ctx.sis.disco, caminho)]}\n`); codigo = 2; continue; }
    if (no.tipo === 'arquivo' || soPasta) arquivos.push({ nome: a, no });
    else pastas.push({ nome: a, no });
  }
  const ordenar = (xs: { nome: string; no: NoSh }[]) => {
    xs.sort((x, y) => porHora ? (y.no.mtime - x.no.mtime) || porByte(x.nome, y.nome) : porByte(x.nome, y.nome));
    if (reverso) xs.reverse();
    return xs;
  };
  const terminal = ctx.fds[1].ehTerminal;
  const mostrar = (xs: { nome: string; no: NoSh }[], total: boolean): string => {
    if (longo) {
      const larg = [
        Math.max(1, ...xs.map(x => String(x.no.tipo === 'pasta' ? 2 + Object.values(x.no.filhos ?? {}).filter(f => f.tipo === 'pasta').length : 1).length)),
        ctx.sis.usuario.length,
        Math.max(1, ...xs.map(x => String(x.no.tipo === 'pasta' ? 4096 : bytes(x.no.conteudo ?? '')).length)),
      ];
      const ls2 = xs.map(x => linhaLonga(ctx, x.no, x.nome, larg));
      return (total ? `total ${xs.reduce((s, x) => s + blocos(x.no), 0)}\n` : '') + comQuebra(ls2);
    }
    const nomes = xs.map(x => x.nome);
    return terminal && !umPorLinha ? colunas(nomes) : comQuebra(nomes);
  };
  let saida = '';
  if (arquivos.length) saida += mostrar(ordenar(arquivos), false);
  ordenar(pastas);
  pastas.forEach((p, k) => {
    if (arquivos.length || k > 0) saida += '\n';
    if (alvos.length > 1) saida += `${p.nome}:\n`;
    const filhos = Object.entries(p.no.filhos ?? {})
      .filter(([n]) => todos || quaseTodos || !n.startsWith('.'))
      .map(([nome, no]) => ({ nome, no }));
    if (todos) {
      const caminho = absoluto(ctx.cwd, p.nome);
      filhos.push({ nome: '.', no: p.no }, { nome: '..', no: acharSh(ctx.sis.disco, paiDoCaminho(caminho)) ?? p.no });
    }
    saida += mostrar(ordenar(filhos), true);
  });
  ctx.fds[1].escrever(saida);
  return codigo;
};

/* ── cat, head, tail, wc ──────────────────────────────────────────────────── */

const cat: Utilitario = (args, ctx) => {
  const { o, resto } = opcoes(args, '');
  const nomes = resto.length ? resto : ['-'];
  let codigo = 0;
  let n = 0;
  for (const nome of nomes) {
    const r = lerArquivo(ctx, nome);
    if ('erro' in r) { erro(ctx, `cat: ${nome}: ${ERRO[r.erro]}\n`); codigo = 1; continue; }
    if (o.n) {
      const ls2 = r.texto.split('\n');
      const fim = ls2.pop();
      ctx.fds[1].escrever(ls2.map(l => `${String(++n).padStart(6)}\t${l}\n`).join('') + (fim ? `${String(++n).padStart(6)}\t${fim}` : ''));
    } else ctx.fds[1].escrever(r.texto);
  }
  return codigo;
};

function cabecaOuCauda(qual: 'head' | 'tail'): Utilitario {
  return (args, ctx) => {
    const norm = args.map((a, i) => (/^-\d+$/.test(a) && args[i - 1] !== '-n' && args[i - 1] !== '-c' ? `-n${a.slice(1)}` : a));
    const { o, resto } = opcoes(norm, 'nc');
    const nomes = resto.length ? resto : ['-'];
    const nTxt = String(o.n ?? '10');
    const n = Number(nTxt.replace(/^\+/, ''));
    if (!Number.isFinite(n)) { erro(ctx, `${qual}: invalid number of lines: '${nTxt}'\n`); return 1; }
    let codigo = 0;
    nomes.forEach((nome, k) => {
      const r = lerArquivo(ctx, nome);
      if ('erro' in r) { erro(ctx, `${qual}: cannot open '${nome}' for reading: ${ERRO[r.erro]}\n`); codigo = 1; return; }
      if (nomes.length > 1) ctx.fds[1].escrever(`${k > 0 ? '\n' : ''}==> ${nome === '-' ? 'standard input' : nome} <==\n`);
      const partes = r.texto.split('\n');
      const temFim = r.texto.endsWith('\n');
      if (temFim) partes.pop();
      let escolhidas: string[];
      if (qual === 'head') escolhidas = nTxt.startsWith('-') ? partes.slice(0, Math.max(0, partes.length + Number(nTxt))) : partes.slice(0, n);
      else escolhidas = nTxt.startsWith('+') ? partes.slice(Math.max(0, n - 1)) : n === 0 ? [] : partes.slice(-n);
      const ultimaEhUltima = escolhidas.length > 0 && (qual === 'tail' || escolhidas.length === partes.length);
      ctx.fds[1].escrever(escolhidas.map((l, i) => (i === escolhidas.length - 1 && ultimaEhUltima && !temFim ? l : `${l}\n`)).join(''));
    });
    return codigo;
  };
}

const wc: Utilitario = (args, ctx) => {
  const { o, resto } = opcoes(args, '');
  const quais = (['l', 'w', 'c', 'm'] as const).filter(k => o[k]);
  const campos = quais.length ? quais : (['l', 'w', 'c'] as const);
  const nomes = resto.length ? resto : ['-'];
  const contas: { nome: string; v: number[] }[] = [];
  let codigo = 0;
  let todosRegulares = true;
  let tamanhoTotal = 0;
  for (const nome of nomes) {
    const r = lerArquivo(ctx, nome);
    if ('erro' in r) {
      erro(ctx, `wc: ${nome}: ${ERRO[r.erro]}\n`);
      codigo = 1;
      if (r.erro === 'EISDIR') contas.push({ nome, v: campos.map(() => 0) });
      continue;
    }
    if (nome === '-') todosRegulares = false; else tamanhoTotal += bytes(r.texto);
    const t = r.texto;
    const valor = (k: string) => k === 'l' ? (t.match(/\n/g) ?? []).length : k === 'w' ? (t.match(/\S+/g) ?? []).length : k === 'm' ? [...t].length : bytes(t);
    contas.push({ nome, v: campos.map(valor) });
  }
  if (contas.length > 1) contas.push({ nome: 'total', v: campos.map((_c, i) => contas.reduce((s, c) => s + c.v[i], 0)) });
  /* A largura é a do número de bytes de tudo, como o GNU calcula; com a entrada padrão, sete. */
  let largura = todosRegulares ? String(tamanhoTotal).length : 7;
  if (campos.length === 1 && contas.length === 1) largura = 1;
  const linhasSaida = contas.map(c => `${c.v.map(x => String(x).padStart(largura)).join(' ')}${c.nome === '-' ? '' : ` ${c.nome}`}`);
  ctx.fds[1].escrever(comQuebra(linhasSaida));
  return codigo;
};

/* ── grep ─────────────────────────────────────────────────────────────────── */

const grep: Utilitario = (args, ctx) => {
  const { o, resto, ruim } = opcoes(args, 'emABC', { 'ignore-case': 'i', recursive: 'r', 'line-number': 'n', count: 'c', 'invert-match': 'v', 'only-matching': 'o' });
  if (ruim) { erro(ctx, `grep: unrecognized option '${ruim}'\nUsage: grep [OPTION]... PATTERNS [FILE]...\n${ajuda('grep')}`); return 2; }
  const padroes: string[] = o.e !== undefined ? [String(o.e)] : [];
  if (!padroes.length) {
    const p = resto.shift();
    if (p === undefined) { erro(ctx, `Usage: grep [OPTION]... PATTERNS [FILE]...\n${ajuda('grep')}`); return 2; }
    padroes.push(...p.split('\n'));
  }
  const estendida = !!o.E;
  if (estendida && padroes.some(p => p.startsWith('*'))) erro(ctx, 'grep: warning: * at start of expression\n');
  let re: RegExp;
  try {
    const fontes = padroes.map(p => {
      let f = o.F ? p.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&') : (o.P ? p : posixParaGrep(p, estendida));
      if (o.w) f = `(?<![A-Za-z0-9_])(?:${f})(?![A-Za-z0-9_])`;
      if (o.x) f = `^(?:${f})$`;
      return f;
    });
    re = new RegExp(fontes.join('|'), `u${o.i ? 'i' : ''}${o.o ? 'g' : ''}`);
  } catch (e) {
    if (e instanceof ErroDeRegex) { erro(ctx, `grep: ${e.message}\n`); return 2; }
    erro(ctx, 'grep: Invalid regular expression\n');
    return 2;
  }
  const recursivo = !!(o.r || o.R);
  const nomes = resto.length ? resto : [recursivo ? '.' : '-'];
  const comNome = o.H ? true : o.h ? false : nomes.length > 1 || recursivo;
  let achou = false;
  let codigo = 0;
  const max = o.m !== undefined ? Number(o.m) : Infinity;
  /* Com contexto, o "--" separa também um arquivo do anterior. */
  let saiuContexto = false;
  const procurar = (texto: string, rotulo: string) => {
    const ls2 = linhas(texto);
    let n = 0;
    const saida: string[] = [];
    ls2.forEach((l, k) => {
      if (n >= max) return;
      re.lastIndex = 0;
      const casa = re.test(l);
      if (casa === !!o.v) return;
      n++;
      if (o.c || o.l || o.L || o.q) return;
      const pref = (comNome ? `${rotulo}:` : '') + (o.n ? `${k + 1}:` : '');
      if (o.o && !o.v) {
        re.lastIndex = 0;
        for (const m of l.matchAll(new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`))) if (m[0]) saida.push(pref + m[0]);
      } else saida.push(pref + l);
    });
    if (n) achou = true;
    if (o.q) return;
    /* O contexto do -A, do -B e do -C: as linhas vizinhas saem com "-" no lugar
       do ":", e um grupo que não encosta no anterior é separado por "--". */
    const depois = Number(o.A ?? o.C ?? 0);
    const antes = Number(o.B ?? o.C ?? 0);
    if ((depois || antes) && !o.c && !o.l && !o.L && !o.o) {
      const casadas: number[] = [];
      ls2.forEach((l, k) => {
        if (casadas.length >= max) return;
        re.lastIndex = 0;
        if (re.test(l) !== !!o.v) casadas.push(k);
      });
      const marca = new Map<number, boolean>();
      for (const k of casadas) {
        for (let j = Math.max(0, k - antes); j <= Math.min(ls2.length - 1, k + depois); j++) if (!marca.has(j)) marca.set(j, false);
        marca.set(k, true);
      }
      const saidaCtx: string[] = [];
      let anterior = -2;
      for (const k of [...marca.keys()].sort((a, b) => a - b)) {
        if ((anterior >= 0 && k !== anterior + 1) || (anterior < 0 && saiuContexto)) saidaCtx.push('--');
        const sep = marca.get(k) ? ':' : '-';
        saidaCtx.push((comNome ? `${rotulo}${sep}` : '') + (o.n ? `${k + 1}${sep}` : '') + ls2[k]);
        anterior = k;
      }
      if (saidaCtx.length) saiuContexto = true;
      ctx.fds[1].escrever(comQuebra(saidaCtx));
      return;
    }
    if (o.c) ctx.fds[1].escrever(`${comNome ? `${rotulo}:` : ''}${n}\n`);
    else if (o.l) { if (n) ctx.fds[1].escrever(`${rotulo}\n`); }
    else if (o.L) { if (!n) ctx.fds[1].escrever(`${rotulo}\n`); }
    else ctx.fds[1].escrever(comQuebra(saida));
  };
  for (const nome of nomes) {
    if (nome === '-') { procurar(ctx.fds[0].resto(), '(standard input)'); continue; }
    if (nome === '/dev/null') { procurar('', nome); continue; }
    const caminho = absoluto(ctx.cwd, nome);
    const no = acharSh(ctx.sis.disco, caminho);
    if (!no) { if (!o.s) erro(ctx, `grep: ${nome}: ${ERRO[motivoDaFalta(ctx.sis.disco, caminho)]}\n`); codigo = 2; continue; }
    if (no.tipo === 'pasta') {
      if (!recursivo) { if (!o.s) erro(ctx, `grep: ${nome}: Is a directory\n`); codigo = 2; continue; }
      percorrer(ctx.sis.disco, caminho, (c, n) => {
        if (n.tipo !== 'arquivo') return;
        const rel = nome === '.' && !resto.length ? c.slice(caminho.length + 1) : `${nome.replace(/\/$/, '')}${c.slice(caminho.length)}`;
        const base = nomeDoCaminho(c);
        if (ctx.env.__INCLUDE && !casaCuringa(base, ctx.env.__INCLUDE)) return;
        procurar(n.conteudo ?? '', rel);
      });
      continue;
    }
    if (!(no.modo & 0o400)) { erro(ctx, `grep: ${nome}: Permission denied\n`); codigo = 2; continue; }
    procurar(no.conteudo ?? '', nome);
  }
  if (codigo) return o.q && achou ? 0 : 2;
  return achou ? 0 : 1;
};

/* O --include= do grep chega aqui como opção longa: as opções curtas não o conhecem. */
const grepComInclude: Utilitario = (args, ctx) => {
  const include = args.find(a => a.startsWith('--include='));
  const sem = args.filter(a => !a.startsWith('--include='));
  if (!include) return grep(sem, ctx);
  const padrao = include.slice('--include='.length);
  return grep([...sem.filter(a => a.startsWith('-')), ...sem.filter(a => !a.startsWith('-'))], { ...ctx, env: { ...ctx.env, __INCLUDE: padrao } });
};

function posixParaGrep(p: string, estendida: boolean): string {
  return regexPosix(p, estendida).source;
}

/* ── sort, uniq, cut, tr ──────────────────────────────────────────────────── */

const sort: Utilitario = (args, ctx) => {
  const { o, resto } = opcoes(args, 'ktTo', { reverse: 'r', numeric: 'n', unique: 'u' });
  const nomes = resto.length ? resto : ['-'];
  let todas: string[] = [];
  for (const nome of nomes) {
    const r = lerArquivo(ctx, nome);
    if ('erro' in r) { erro(ctx, `sort: cannot read: ${nome}: ${ERRO[r.erro]}\n`); return 2; }
    todas.push(...linhas(r.texto));
  }
  const sep = o.t !== undefined ? String(o.t) : null;
  const chave = (l: string): string => {
    if (o.k === undefined) return l;
    const [ini, fim] = String(o.k).split(',');
    const campo = (spec: string) => Number(spec.replace(/[a-z]/g, '').split('.')[0]);
    const a = campo(ini), b = fim ? campo(fim) : Infinity;
    if (sep !== null) return l.split(sep).slice(a - 1, b).join(sep);
    /* Sem -t, o campo começa no espaço que vem antes dele: é o que faz -k2 incluir o espaço. */
    const partes = l.match(/\s*\S+|\s+$/g) ?? [];
    return partes.slice(a - 1, b === Infinity ? undefined : b).join('');
  };
  const numerica = !!(o.n || String(o.k ?? '').includes('n'));
  const reversa = !!(o.r || /\dr/.test(String(o.k ?? '')));
  const numero = (t: string) => { const m = /^\s*(-?\d+(?:\.\d+)?)/.exec(t); return m ? Number(m[1]) : 0; };
  const comparar = (x: string, y: string): number => {
    const cx = chave(x), cy = chave(y);
    let d = numerica ? numero(cx) - numero(cy) : porByte(o.f ? cx.toUpperCase() : cx, o.f ? cy.toUpperCase() : cy);
    if (d === 0 && !o.s && !o.u) d = porByte(x, y);
    return reversa ? -d : d;
  };
  todas.sort(comparar);
  if (o.u) todas = todas.filter((l, i) => i === 0 || comparar(todas[i - 1], l) !== 0);
  const texto = comQuebra(todas);
  if (o.o !== undefined) { gravar(ctx.sis, absoluto(ctx.cwd, String(o.o)), texto); return 0; }
  ctx.fds[1].escrever(texto);
  return 0;
};

const uniq: Utilitario = (args, ctx) => {
  const { o, resto } = opcoes(args, '');
  const r = lerArquivo(ctx, resto[0] ?? '-');
  if ('erro' in r) { erro(ctx, `uniq: ${resto[0]}: ${ERRO[r.erro]}\n`); return 1; }
  const ls2 = linhas(r.texto);
  const grupos: { l: string; n: number }[] = [];
  for (const l of ls2) {
    const ult = grupos[grupos.length - 1];
    if (ult && (o.i ? ult.l.toLowerCase() === l.toLowerCase() : ult.l === l)) ult.n++;
    else grupos.push({ l, n: 1 });
  }
  const escolhidos = grupos.filter(g => (o.d ? g.n > 1 : o.u ? g.n === 1 : true));
  ctx.fds[1].escrever(comQuebra(escolhidos.map(g => (o.c ? `${String(g.n).padStart(7)} ${g.l}` : g.l))));
  return 0;
};

function lerLista(spec: string): ((n: number) => boolean) | null {
  const faixas = spec.split(',').map(p => {
    const m = /^(\d*)(-?)(\d*)$/.exec(p);
    if (!m || (!m[1] && !m[3])) return null;
    const a = m[1] ? Number(m[1]) : 1;
    const b = m[2] ? (m[3] ? Number(m[3]) : Infinity) : a;
    return [a, b] as const;
  });
  if (faixas.some(f => !f || f[0] < 1)) return null;
  return n => faixas.some(f => n >= f![0] && n <= f![1]);
}

const cut: Utilitario = (args, ctx) => {
  const { o, resto } = opcoes(args, 'dfc');
  if (o.f === undefined && o.c === undefined) { erro(ctx, `cut: you must specify a list of bytes, characters, or fields\n${ajuda('cut')}`); return 1; }
  const lista = lerLista(String(o.f ?? o.c));
  if (!lista) { erro(ctx, `cut: invalid field range\n${ajuda('cut')}`); return 1; }
  const sep = o.d !== undefined ? String(o.d) : '\t';
  if (o.d !== undefined && [...sep].length !== 1) { erro(ctx, `cut: the delimiter must be a single character\n${ajuda('cut')}`); return 1; }
  const nomes = resto.length ? resto : ['-'];
  let codigo = 0;
  for (const nome of nomes) {
    const r = lerArquivo(ctx, nome);
    if ('erro' in r) { erro(ctx, `cut: ${nome}: ${ERRO[r.erro]}\n`); codigo = 1; continue; }
    const saida = linhas(r.texto).flatMap(l => {
      if (o.c !== undefined) return [[...l].filter((_c, i) => lista(i + 1)).join('')];
      if (!l.includes(sep)) return o.s ? [] : [l];
      return [l.split(sep).filter((_c, i) => lista(i + 1)).join(sep)];
    });
    ctx.fds[1].escrever(comQuebra(saida));
  }
  return codigo;
};

function conjunto(spec: string): string[] {
  const r: string[] = [];
  /* As barras do tr: \n, \t, \r, \f, \v, \a, \b, \\ e o octal \NNN, como o GNU entende. */
  const ESC: Record<string, string> = { n: '\n', t: '\t', r: '\r', f: '\f', v: '\v', a: '\x07', b: '\b', '\\': '\\' };
  const t = spec.replace(/\\([0-7]{1,3}|.)/g, (_m, x: string) => (/^[0-7]+$/.test(x) ? String.fromCharCode(parseInt(x, 8)) : ESC[x] ?? x));
  const classes: Record<string, string> = {
    '[:lower:]': 'abcdefghijklmnopqrstuvwxyz', '[:upper:]': 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', '[:digit:]': '0123456789',
    '[:space:]': ' \t\n\r\f\v', '[:blank:]': ' \t', '[:alpha:]': 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',
    '[:alnum:]': '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', '[:punct:]': '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~',
  };
  const cs = [...t];
  for (let i = 0; i < cs.length; i++) {
    const resto = cs.slice(i).join('');
    const cl = Object.keys(classes).find(k => resto.startsWith(k));
    if (cl) { r.push(...classes[cl]); i += cl.length - 1; continue; }
    if (cs[i + 1] === '-' && cs[i + 2] !== undefined) {
      for (let c = cs[i].codePointAt(0)!; c <= cs[i + 2].codePointAt(0)!; c++) r.push(String.fromCodePoint(c));
      i += 2;
      continue;
    }
    r.push(cs[i]);
  }
  return r;
}

const tr: Utilitario = (args, ctx) => {
  const { o, resto } = opcoes(args, '');
  const texto = ctx.fds[0].resto();
  if (!resto.length) { erro(ctx, `tr: missing operand\n${ajuda('tr')}`); return 1; }
  let um = conjunto(resto[0]);
  if (o.c) {
    const fora = new Set(um);
    um = [...new Set([...texto])].filter(c => !fora.has(c));
  }
  if (o.d) {
    const tirar = new Set(um);
    let r = [...texto].filter(c => !tirar.has(c)).join('');
    if (o.s && resto[1]) { const s = new Set(conjunto(resto[1])); r = [...r].filter((c, i, a) => !(i > 0 && a[i - 1] === c && s.has(c))).join(''); }
    ctx.fds[1].escrever(r);
    return 0;
  }
  if (resto.length < 2 && !o.s) { erro(ctx, `tr: missing operand after '${resto[0]}'\nTwo strings must be given when translating.\n${ajuda('tr')}`); return 1; }
  const dois = resto[1] !== undefined ? conjunto(resto[1]) : [];
  const mapa = new Map<string, string>();
  um.forEach((c, i) => { if (dois.length) mapa.set(c, dois[Math.min(i, dois.length - 1)]); });
  let r = [...texto].map(c => mapa.get(c) ?? c);
  if (o.s) {
    const s = new Set(dois.length ? dois : um);
    r = r.filter((c, i) => !(i > 0 && r[i - 1] === c && s.has(c)));
  }
  ctx.fds[1].escrever(r.join(''));
  return 0;
};

/* ── sed ──────────────────────────────────────────────────────────────────── */

type Endereco = { k: 'n'; n: number } | { k: 'fim' } | { k: 're'; re: RegExp };
interface ComandoSed { de?: Endereco; ate?: Endereco; negar: boolean; c: string; re?: RegExp; troca?: string; global?: boolean; vez?: number; imprimir?: boolean; texto?: string }

class ErroDoSed extends Error {}

function lerScriptSed(script: string, n: number, estendida: boolean): ComandoSed[] {
  const cmds: ComandoSed[] = [];
  let i = 0;
  const falhar = (m: string): never => { throw new ErroDoSed(`sed: -e expression #${n}, char ${i}: ${m}`); };
  const lerAte = (sep: string): string => {
    let t = '';
    while (i < script.length && script[i] !== sep) {
      if (script[i] === '\\' && script[i + 1] === sep) { t += sep === '/' ? '\\/' : sep; i += 2; continue; }
      if (script[i] === '\\') { t += script[i] + (script[i + 1] ?? ''); i += 2; continue; }
      t += script[i++];
    }
    return t;
  };
  const lerEndereco = (): Endereco | undefined => {
    if (/\d/.test(script[i] ?? '')) { const m = /^\d+/.exec(script.slice(i))!; i += m[0].length; return { k: 'n', n: Number(m[0]) }; }
    if (script[i] === '$') { i++; return { k: 'fim' }; }
    if (script[i] === '/') {
      i++;
      const fonte = lerAte('/');
      if (script[i] !== '/') falhar('unterminated address regex');
      i++;
      try { return { k: 're', re: regexPosix(fonte.replace(/\\\//g, '/'), estendida) }; }
      catch (e) { if (e instanceof ErroDeRegex) falhar(e.message); throw e; }
    }
    return undefined;
  };
  while (i < script.length) {
    while (/[\s;]/.test(script[i] ?? '')) i++;
    if (i >= script.length) break;
    const c: ComandoSed = { negar: false, c: '' };
    c.de = lerEndereco();
    if (c.de && script[i] === ',') { i++; c.ate = lerEndereco(); if (!c.ate) falhar('unexpected `,\''); }
    while (script[i] === ' ') i++;
    if (script[i] === '!') { c.negar = true; i++; }
    c.c = script[i++] ?? '';
    if (c.c === 's') {
      const sep = script[i++];
      if (!sep || sep === '\n' || sep === '\\') falhar("unterminated `s' command");
      const fonte = lerAte(sep);
      if (script[i] !== sep) { i = script.length; falhar("unterminated `s' command"); }
      i++;
      const troca = lerAte(sep);
      if (script[i] !== sep) { i = script.length; falhar("unterminated `s' command"); }
      i++;
      let flags = '';
      while (i < script.length && /[gpiI0-9]/.test(script[i])) flags += script[i++];
      if (i < script.length && !/[\s;}]/.test(script[i])) { i++; falhar("unknown option to `s'"); }
      try { c.re = regexPosix(sep === '/' ? fonte.replace(/\\\//g, '/') : fonte, estendida, `${/[iI]/.test(flags) ? 'i' : ''}g`); }
      catch (e) { if (e instanceof ErroDeRegex) falhar(e.message); throw e; }
      c.troca = troca;
      c.global = flags.includes('g');
      c.vez = Number(/\d+/.exec(flags)?.[0] ?? 0) || undefined;
      c.imprimir = flags.includes('p');
    } else if (c.c === 'a' || c.c === 'i' || c.c === 'c') {
      if (script[i] === '\\') i++;
      while (script[i] === ' ') i++;
      const fim = script.indexOf('\n', i);
      c.texto = script.slice(i, fim < 0 ? undefined : fim);
      i = fim < 0 ? script.length : fim;
    } else if (!['d', 'p', 'q', '=', 'n'].includes(c.c)) {
      falhar(`unknown command: \`${c.c}'`);
    }
    cmds.push(c);
  }
  return cmds;
}

function trocaDoSed(m: RegExpExecArray, troca: string): string {
  let r = '';
  for (let k = 0; k < troca.length; k++) {
    const ch = troca[k];
    if (ch === '&') { r += m[0]; continue; }
    if (ch === '\\') {
      const n = troca[k + 1];
      k++;
      if (/\d/.test(n)) r += m[Number(n)] ?? '';
      else if (n === 'n') r += '\n';
      else if (n === 't') r += '\t';
      else r += n ?? '';
      continue;
    }
    r += ch;
  }
  return r;
}

const sed: Utilitario = (args, ctx) => {
  const scripts: string[] = [];
  const arquivos: string[] = [];
  let silencio = false, estendida = false, noLugar = false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-n') silencio = true;
    else if (a === '-E' || a === '-r') estendida = true;
    else if (a === '-i') noLugar = true;
    else if (a === '-e') scripts.push(args[++i] ?? '');
    else if (/^-[nErie]+$/.test(a)) {
      if (a.includes('n')) silencio = true;
      if (a.includes('E') || a.includes('r')) estendida = true;
      if (a.includes('i')) noLugar = true;
      if (a.endsWith('e')) scripts.push(args[++i] ?? '');
    } else if (!scripts.length && !a.startsWith('-')) scripts.push(a);
    else arquivos.push(a);
  }
  if (!scripts.length) { erro(ctx, `Usage: sed [OPTION]... {script-only-if-no-other-script} [input-file]...\n`); return 1; }
  let cmds: ComandoSed[];
  try { cmds = scripts.flatMap((s, k) => lerScriptSed(s, k + 1, estendida)); }
  catch (e) { if (e instanceof ErroDoSed) { erro(ctx, `${e.message}\n`); return 1; } throw e; }
  const processar = (texto: string): string => {
    const ls2 = texto.split('\n');
    const temFim = texto.endsWith('\n');
    if (temFim) ls2.pop();
    let saida = '';
    const faixa = new Map<ComandoSed, boolean>();
    const casa = (e: Endereco, l: string, n: number) => e.k === 'n' ? e.n === n : e.k === 'fim' ? n === ls2.length : (e.re.lastIndex = 0, e.re.test(l));
    for (let k = 0; k < ls2.length; k++) {
      let l = ls2[k];
      const n = k + 1;
      let apagou = false;
      let sair = false;
      const depois: string[] = [];
      for (const c of cmds) {
        let vale = true;
        if (c.de && !c.ate) vale = casa(c.de, l, n);
        else if (c.de && c.ate) {
          const dentro = faixa.get(c) ?? false;
          if (!dentro) { vale = casa(c.de, l, n); if (vale && !(c.ate.k === 'n' && c.ate.n <= n)) faixa.set(c, true); }
          else { vale = true; if (casa(c.ate, l, n)) faixa.set(c, false); }
        }
        if (c.negar) vale = !vale;
        if (!vale) continue;
        if (c.c === 'd') { apagou = true; break; }
        if (c.c === 'p') saida += `${l}\n`;
        if (c.c === '=') saida += `${n}\n`;
        if (c.c === 'q') { sair = true; break; }
        if (c.c === 'i') saida += `${c.texto}\n`;
        if (c.c === 'a') depois.push(c.texto!);
        if (c.c === 'c') { saida += `${c.texto}\n`; apagou = true; break; }
        if (c.c === 's') {
          let vez = 0;
          let trocou = false;
          c.re!.lastIndex = 0;
          l = l.replace(c.re!, (...m) => {
            vez++;
            const grupos = m.slice(0, -2) as string[];
            const ok = c.vez ? vez === c.vez || (c.global && vez > c.vez) : c.global || vez === 1;
            if (!ok) return grupos[0];
            trocou = true;
            const arr = Object.assign([...grupos], { index: 0, input: l }) as unknown as RegExpExecArray;
            return trocaDoSed(arr, c.troca!);
          });
          if (trocou && c.imprimir) saida += `${l}\n`;
        }
      }
      if (!apagou && !silencio) saida += k === ls2.length - 1 && !temFim ? l : `${l}\n`;
      for (const d of depois) saida += `${d}\n`;
      if (sair) break;
    }
    return saida;
  };
  if (noLugar) {
    for (const nome of arquivos) {
      const r = lerArquivo(ctx, nome);
      if ('erro' in r) { erro(ctx, `sed: can't read ${nome}: ${ERRO[r.erro]}\n`); return 2; }
      gravar(ctx.sis, absoluto(ctx.cwd, nome), processar(r.texto));
    }
    return 0;
  }
  let codigo = 0;
  let texto = '';
  for (const nome of arquivos.length ? arquivos : ['-']) {
    const r = lerArquivo(ctx, nome);
    if ('erro' in r) { erro(ctx, `sed: can't read ${nome}: ${ERRO[r.erro]}\n`); codigo = 2; continue; }
    texto += r.texto;
  }
  ctx.fds[1].escrever(processar(texto));
  return codigo;
};

/* ── Arquivos e pastas ────────────────────────────────────────────────────── */

const mkdir: Utilitario = (args, ctx) => {
  const { o, resto } = opcoes(args, 'm', { parents: 'p' });
  if (!resto.length) { erro(ctx, `mkdir: missing operand\n${ajuda('mkdir')}`); return 1; }
  let codigo = 0;
  for (const nome of resto) {
    const caminho = absoluto(ctx.cwd, nome);
    if (o.p) {
      let atual = '';
      for (const p of caminho.split('/').filter(Boolean)) {
        atual += `/${p}`;
        const no = acharSh(ctx.sis.disco, atual);
        if (no?.tipo === 'arquivo') { erro(ctx, `mkdir: cannot create directory ‘${nome}’: Not a directory\n`); codigo = 1; break; }
        if (!no) porNo(ctx.sis, atual, pastaSh({}, ctx.sis.agora));
      }
      continue;
    }
    if (acharSh(ctx.sis.disco, caminho)) { erro(ctx, `mkdir: cannot create directory ‘${nome}’: File exists\n`); codigo = 1; continue; }
    const mae = acharSh(ctx.sis.disco, paiDoCaminho(caminho));
    if (!mae || mae.tipo !== 'pasta') { erro(ctx, `mkdir: cannot create directory ‘${nome}’: ${ERRO[mae ? 'ENOTDIR' : motivoDaFalta(ctx.sis.disco, paiDoCaminho(caminho))]}\n`); codigo = 1; continue; }
    porNo(ctx.sis, caminho, pastaSh({}, ctx.sis.agora));
  }
  return codigo;
};

const rm: Utilitario = (args, ctx) => {
  const { o, resto } = opcoes(args, '', { recursive: 'r', force: 'f' });
  const recursivo = !!(o.r || o.R);
  if (!resto.length) { if (o.f) return 0; erro(ctx, `rm: missing operand\n${ajuda('rm')}`); return 1; }
  let codigo = 0;
  for (const nome of resto) {
    const caminho = absoluto(ctx.cwd, nome);
    const no = acharSh(ctx.sis.disco, caminho);
    if (!no) { if (!o.f) { erro(ctx, `rm: cannot remove '${nome}': ${ERRO[motivoDaFalta(ctx.sis.disco, caminho)]}\n`); codigo = 1; } continue; }
    if (no.tipo === 'pasta' && !recursivo) {
      if (o.d && !Object.keys(no.filhos ?? {}).length) { tirarNo(ctx.sis, caminho); continue; }
      erro(ctx, `rm: cannot remove '${nome}': Is a directory\n`); codigo = 1; continue;
    }
    if (caminho === '/' ) { erro(ctx, "rm: it is dangerous to operate recursively on '/'\nrm: use --no-preserve-root to override this failsafe\n"); codigo = 1; continue; }
    tirarNo(ctx.sis, caminho);
  }
  return codigo;
};

const rmdir: Utilitario = (args, ctx) => {
  let codigo = 0;
  for (const nome of args) {
    const caminho = absoluto(ctx.cwd, nome);
    const no = acharSh(ctx.sis.disco, caminho);
    if (!no) { erro(ctx, `rmdir: failed to remove '${nome}': No such file or directory\n`); codigo = 1; continue; }
    if (no.tipo !== 'pasta') { erro(ctx, `rmdir: failed to remove '${nome}': Not a directory\n`); codigo = 1; continue; }
    if (Object.keys(no.filhos ?? {}).length) { erro(ctx, `rmdir: failed to remove '${nome}': Directory not empty\n`); codigo = 1; continue; }
    tirarNo(ctx.sis, caminho);
  }
  return codigo;
};

function copiarOuMover(qual: 'cp' | 'mv'): Utilitario {
  return (args, ctx) => {
    const { o, resto } = opcoes(args, '', { recursive: 'r' });
    const recursivo = !!(o.r || o.R || o.a);
    if (!resto.length) { erro(ctx, `${qual}: missing file operand\n${ajuda(qual)}`); return 1; }
    if (resto.length === 1) { erro(ctx, `${qual}: missing destination file operand after '${resto[0]}'\n${ajuda(qual)}`); return 1; }
    const destino = resto[resto.length - 1];
    const origens = resto.slice(0, -1);
    const caminhoDest = absoluto(ctx.cwd, destino);
    const noDest = acharSh(ctx.sis.disco, caminhoDest);
    if (origens.length > 1 && noDest?.tipo !== 'pasta') { erro(ctx, `${qual}: target '${destino}' is not a directory\n`); return 1; }
    let codigo = 0;
    for (const nome of origens) {
      const caminho = absoluto(ctx.cwd, nome);
      const no = acharSh(ctx.sis.disco, caminho);
      if (!no) { erro(ctx, `${qual}: cannot stat '${nome}': ${ERRO[motivoDaFalta(ctx.sis.disco, caminho)]}\n`); codigo = 1; continue; }
      if (qual === 'cp' && no.tipo === 'pasta' && !recursivo) { erro(ctx, `cp: -r not specified; omitting directory '${nome}'\n`); codigo = 1; continue; }
      /* `pasta/.` é o conteúdo da pasta, e não ela: o cp põe o que há dentro direto no destino. */
      const soConteudo = qual === 'cp' && no.tipo === 'pasta' && /(^|\/)\.\/?$/.test(nome);
      const alvo = noDest?.tipo === 'pasta' && !soConteudo ? `${caminhoDest === '/' ? '' : caminhoDest}/${nomeDoCaminho(caminho)}` : caminhoDest;
      if ((alvo === caminho && !soConteudo) || alvo.startsWith(`${caminho}/`)) {
        /* O GNU copia o que a pasta tinha antes de descobrir que entrou nela mesma. */
        if (qual === 'cp' && alvo !== caminho && !acharSh(ctx.sis.disco, alvo)) {
          const copia = clonarNo(no);
          const carimbar = (n: NoSh) => { n.mtime = ctx.sis.agora; Object.values(n.filhos ?? {}).forEach(carimbar); };
          carimbar(copia);
          porNo(ctx.sis, alvo, copia);
        }
        erro(ctx, alvo === caminho ? `${qual}: '${nome}' and '${destino}' are the same file\n` : qual === 'cp' ? `cp: cannot copy a directory, '${nome}', into itself, '${noDest?.tipo === 'pasta' ? `${destino.replace(/\/$/, '')}/${nomeDoCaminho(caminho)}` : destino}'\n` : `mv: cannot move '${nome}' to a subdirectory of itself, '${destino}/${nomeDoCaminho(caminho)}'\n`);
        codigo = 1;
        continue;
      }
      const mae = acharSh(ctx.sis.disco, paiDoCaminho(alvo));
      if (!mae || mae.tipo !== 'pasta') {
        erro(ctx, qual === 'cp' ? `cp: cannot create regular file '${destino}': No such file or directory\n` : `mv: cannot move '${nome}' to '${destino}': No such file or directory\n`);
        codigo = 1;
        continue;
      }
      const existente = acharSh(ctx.sis.disco, alvo);
      if (existente?.tipo === 'pasta' && no.tipo === 'arquivo') { erro(ctx, `${qual}: cannot overwrite directory '${alvo.slice(ctx.cwd.length + 1) || destino}' with non-directory\n`); codigo = 1; continue; }
      if (qual === 'cp') {
        const copia = clonarNo(no);
        const carimbar = (n: NoSh) => { if (!o.p && !o.a) n.mtime = ctx.sis.agora; Object.values(n.filhos ?? {}).forEach(carimbar); };
        carimbar(copia);
        if (existente?.tipo === 'arquivo' && no.tipo === 'arquivo') { existente.conteudo = no.conteudo; existente.mtime = copia.mtime; }
        else if (existente?.tipo === 'pasta' && no.tipo === 'pasta') {
          for (const [k, v] of Object.entries(copia.filhos ?? {})) existente.filhos![k] = v;
        } else porNo(ctx.sis, alvo, copia);
      } else {
        tirarNo(ctx.sis, caminho);
        porNo(ctx.sis, alvo, no);
      }
    }
    return codigo;
  };
}

const touch: Utilitario = (args, ctx) => {
  const { o, resto } = opcoes(args, 'dtr', { date: 'd' });
  if (!resto.length) { erro(ctx, `touch: missing file operand\n${ajuda('touch')}`); return 1; }
  let hora = ctx.sis.agora;
  if (o.d !== undefined) {
    const h = lerData(String(o.d), ctx.sis.agora);
    if (h === null) { erro(ctx, `touch: invalid date format ‘${o.d}’\n`); return 1; }
    hora = h;
  }
  if (o.r !== undefined) {
    const ref = acharSh(ctx.sis.disco, absoluto(ctx.cwd, String(o.r)));
    if (!ref) { erro(ctx, `touch: failed to get attributes of '${o.r}': No such file or directory\n`); return 1; }
    hora = ref.mtime;
  }
  let codigo = 0;
  for (const nome of resto) {
    const caminho = absoluto(ctx.cwd, nome);
    const no = acharSh(ctx.sis.disco, caminho);
    if (no) { no.mtime = hora; continue; }
    if (o.c) continue;
    const mae = acharSh(ctx.sis.disco, paiDoCaminho(caminho));
    if (!mae || mae.tipo !== 'pasta') { erro(ctx, `touch: cannot touch '${nome}': ${ERRO[mae ? 'ENOTDIR' : 'ENOENT']}\n`); codigo = 1; continue; }
    porNo(ctx.sis, caminho, arquivoSh('', hora, 0o666 & ~MASCARA));
    acharSh(ctx.sis.disco, paiDoCaminho(caminho))!.mtime = ctx.sis.agora;
  }
  return codigo;
};

/** `chmod 755`, `chmod u+x`, `chmod go-w,a+r`: o modo novo, ou `null` se o texto não é um modo. */
export function novoModo(modo: number, texto: string, ehPasta: boolean): number | null {
  if (/^[0-7]{1,4}$/.test(texto)) return parseInt(texto, 8) & 0o777;
  let m = modo;
  for (const clausula of texto.split(',')) {
    const c = /^([ugoa]*)([-+=])([rwxX]*)$/.exec(clausula);
    if (!c) return null;
    const quem = c[1] || '';
    const bits = (b: string) => {
      let v = 0;
      if (b.includes('r')) v |= 4;
      if (b.includes('w')) v |= 2;
      if (b.includes('x') || (b.includes('X') && (ehPasta || modo & 0o111))) v |= 1;
      return v;
    };
    const v = bits(c[3]);
    let alvo = 0;
    if (!quem || quem.includes('a')) alvo = (v << 6) | (v << 3) | v;
    else {
      if (quem.includes('u')) alvo |= v << 6;
      if (quem.includes('g')) alvo |= v << 3;
      if (quem.includes('o')) alvo |= v;
    }
    /* Sem dizer quem, a máscara vale: `chmod +w` não dá escrita ao grupo nem aos outros. */
    if (!quem) alvo &= ~MASCARA;
    if (c[2] === '+') m |= alvo;
    else if (c[2] === '-') m &= ~alvo;
    else {
      let limpar = 0;
      if (!quem || quem.includes('a')) limpar = 0o777;
      else { if (quem.includes('u')) limpar |= 0o700; if (quem.includes('g')) limpar |= 0o070; if (quem.includes('o')) limpar |= 0o007; }
      m = (m & ~limpar) | alvo;
    }
  }
  return m;
}

const chmod: Utilitario = (args, ctx) => {
  const recursivo = args.includes('-R');
  const resto = args.filter(a => a !== '-R' && a !== '-v');
  if (!resto.length) { erro(ctx, `chmod: missing operand\n${ajuda('chmod')}`); return 1; }
  if (resto.length === 1) { erro(ctx, `chmod: missing operand after '${resto[0]}'\n${ajuda('chmod')}`); return 1; }
  const [modo, ...nomes] = resto;
  if (novoModo(0o644, modo, false) === null) { erro(ctx, `chmod: invalid mode: ‘${modo}’\n${ajuda('chmod')}`); return 1; }
  let codigo = 0;
  for (const nome of nomes) {
    const caminho = absoluto(ctx.cwd, nome);
    const no = acharSh(ctx.sis.disco, caminho);
    if (!no) { erro(ctx, `chmod: cannot access '${nome}': ${ERRO[motivoDaFalta(ctx.sis.disco, caminho)]}\n`); codigo = 1; continue; }
    const aplicar = (n: NoSh) => { n.modo = novoModo(n.modo, modo, n.tipo === 'pasta')!; if (recursivo) Object.values(n.filhos ?? {}).forEach(aplicar); };
    aplicar(no);
  }
  return codigo;
};

/* ── find ─────────────────────────────────────────────────────────────────── */

type Pred = (caminho: string, no: NoSh, rotulo: string) => boolean;

const find: Utilitario = (args, ctx) => {
  let i = 0;
  const raizes: string[] = [];
  while (i < args.length && !args[i].startsWith('-') && args[i] !== '!' && args[i] !== '(') raizes.push(args[i++]);
  if (!raizes.length) raizes.push('.');
  let maxProf = Infinity, minProf = 0;
  let temAcao = false;
  const acoes: string[][] = [];
  const toks = args.slice(i);
  let k = 0;
  let errou: string | null = null;
  const prim = (): Pred => {
    const t = toks[k++];
    const arg = () => { const v = toks[k++]; if (v === undefined) errou = `find: missing argument to \`${t}'`; return v ?? ''; };
    switch (t) {
      case '(': { const p = ou(); k++; return p; }
      case '!': case '-not': { const p = prim(); return (c, n, r) => !p(c, n, r); }
      case '-name': { const pd = arg(); return c => casaCuringa(nomeDoCaminho(c), pd); }
      case '-iname': { const pd = arg().toLowerCase(); return c => casaCuringa(nomeDoCaminho(c).toLowerCase(), pd); }
      case '-path': { const pd = arg(); return (_c, _n, r) => casaCuringa(r, pd); }
      case '-type': { const ty = arg(); return (_c, n) => (ty === 'f' ? n.tipo === 'arquivo' : ty === 'd' ? n.tipo === 'pasta' : false); }
      case '-empty': return (_c, n) => (n.tipo === 'arquivo' ? !(n.conteudo ?? '') : !Object.keys(n.filhos ?? {}).length);
      case '-mtime': case '-mmin': {
        const v = arg();
        const unidade = t === '-mtime' ? 86400 : 60;
        const n = Number(v.replace(/^[+-]/, ''));
        return (_c, no) => {
          const idade = Math.floor((ctx.sis.agora - no.mtime) / unidade);
          return v.startsWith('+') ? idade > n : v.startsWith('-') ? (t === '-mmin' ? (ctx.sis.agora - no.mtime) / 60 < n : idade < n) : idade === n;
        };
      }
      case '-newer': {
        const ref = acharSh(ctx.sis.disco, absoluto(ctx.cwd, arg()));
        return (_c, n) => !!ref && n.mtime > ref.mtime;
      }
      case '-maxdepth': maxProf = Number(arg()); return () => true;
      case '-mindepth': minProf = Number(arg()); return () => true;
      case '-print': temAcao = true; return (_c, _n, r) => { ctx.fds[1].escrever(`${r}\n`); return true; };
      case '-delete': temAcao = true; return c => { tirarNo(ctx.sis, c); return true; };
      case '-exec': {
        temAcao = true;
        const cmd: string[] = [];
        while (k < toks.length && toks[k] !== ';' && toks[k] !== '+') cmd.push(toks[k++]);
        const fim = toks[k++];
        if (fim === undefined) { errou = "find: missing argument to `-exec'"; return () => false; }
        if (fim === '+') { acoes.push(cmd); return (_c, _n, r) => { (acoes[acoes.length - 1] as string[] & { lista?: string[] }).lista = [...((acoes[acoes.length - 1] as string[] & { lista?: string[] }).lista ?? []), r]; return true; }; }
        return (_c, _n, r) => ctx.executar(cmd[0], cmd.slice(1).map(x => x.replace(/\{\}/g, r)), ctx.fds) === 0;
      }
    }
    errou = t === undefined ? 'find: invalid expression' : `find: unknown predicate \`${t}'`;
    return () => false;
  };
  const e = (): Pred => {
    let a = prim();
    while (k < toks.length && toks[k] !== '-o' && toks[k] !== '-or' && toks[k] !== ')') {
      if (toks[k] === '-a' || toks[k] === '-and') k++;
      const b = prim();
      const x = a;
      a = (c, n, r) => x(c, n, r) && b(c, n, r);
    }
    return a;
  };
  const ou = (): Pred => {
    let a = e();
    while (toks[k] === '-o' || toks[k] === '-or') { k++; const b = e(); const x = a; a = (c, n, r) => x(c, n, r) || b(c, n, r); }
    return a;
  };
  const pred: Pred = toks.length ? ou() : () => true;
  if (errou) { erro(ctx, `${errou}\n`); return 1; }
  let codigo = 0;
  for (const raiz of raizes) {
    const caminho = absoluto(ctx.cwd, raiz);
    if (!acharSh(ctx.sis.disco, caminho)) { erro(ctx, `find: ‘${raiz}’: No such file or directory\n`); codigo = 1; continue; }
    const visitas: [string, NoSh, number][] = [];
    percorrer(ctx.sis.disco, caminho, (c, n, prof) => { visitas.push([c, n, prof]); });
    for (const [c, n, prof] of visitas) {
      if (prof > maxProf || prof < minProf) continue;
      if (!acharSh(ctx.sis.disco, c)) continue;
      const rotulo = raiz.replace(/\/$/, '') + c.slice(caminho.length) || raiz;
      const r = pred(c, n, rotulo);
      if (r && !temAcao) ctx.fds[1].escrever(`${rotulo}\n`);
    }
  }
  for (const a of acoes as (string[] & { lista?: string[] })[]) {
    if (a.lista?.length) {
      const pos = a.indexOf('{}');
      const cmd = [...a.slice(0, pos), ...a.lista, ...a.slice(pos + 1)];
      ctx.executar(cmd[0], cmd.slice(1), ctx.fds);
    }
  }
  return codigo;
};

/* ── O resto ──────────────────────────────────────────────────────────────── */

const date: Utilitario = (args, ctx) => {
  let quando = ctx.sis.agora;
  let formato = '%a %b %e %H:%M:%S %Z %Y';
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-d' || a.startsWith('--date=')) {
      const v = a === '-d' ? args[++i] ?? '' : a.slice(7);
      const h = lerData(v, ctx.sis.agora);
      if (h === null) { erro(ctx, `date: invalid date ‘${v}’\n`); return 1; }
      quando = h;
    } else if (a === '-r') {
      const nome = args[++i] ?? '';
      const no = acharSh(ctx.sis.disco, absoluto(ctx.cwd, nome));
      if (!no) { erro(ctx, `date: ${nome}: No such file or directory\n`); return 1; }
      quando = no.mtime;
    } else if (a === '-I') formato = '%Y-%m-%d';
    else if (a.startsWith('+')) formato = a.slice(1);
    else if (a === '-u' || a === '-R') { /* aceito e ignorado */ }
    else { erro(ctx, `date: invalid date ‘${a}’\n`); return 1; }
  }
  ctx.fds[1].escrever(`${formatarData(quando, formato)}\n`);
  return 0;
};

const seq: Utilitario = (args, ctx) => {
  const { o, resto } = opcoes(args, 's', { separator: 's' });
  const nums = resto.map(Number);
  if (!resto.length || nums.some(n => !Number.isFinite(n))) {
    erro(ctx, resto.length ? `seq: invalid floating point argument: ‘${resto.find(r => !Number.isFinite(Number(r)))}’\n${ajuda('seq')}` : `seq: missing operand\n${ajuda('seq')}`);
    return 1;
  }
  const [a, passo, b] = nums.length === 1 ? [1, 1, nums[0]] : nums.length === 2 ? [nums[0], 1, nums[1]] : nums;
  const r: string[] = [];
  const largura = o.w ? Math.max(String(a).length, String(b).length) : 0;
  for (let x = a; passo > 0 ? x <= b : x >= b; x += passo) r.push(largura ? String(x).padStart(largura, '0') : String(x));
  ctx.fds[1].escrever(r.length ? `${r.join(o.s !== undefined ? String(o.s) : '\n')}\n` : '');
  return 0;
};

const tee: Utilitario = (args, ctx) => {
  const { o, resto } = opcoes(args, '');
  const texto = ctx.fds[0].resto();
  let codigo = 0;
  for (const nome of resto) {
    const r = gravar(ctx.sis, absoluto(ctx.cwd, nome), texto, !!o.a);
    if (r !== 'ok') { erro(ctx, `tee: ${nome}: ${ERRO[r]}\n`); codigo = 1; }
  }
  ctx.fds[1].escrever(texto);
  return codigo;
};

const xargs: Utilitario = (args, ctx) => {
  const { o, resto } = opcoes(args, 'nI', {}, true);
  const cmd = resto.length ? resto : ['echo'];
  const texto = ctx.fds[0].resto();
  const itens = o.I !== undefined ? linhas(texto) : texto.split(/\s+/).filter(Boolean);
  if (o.I !== undefined) {
    let codigo = 0;
    for (const it of itens) {
      const r = ctx.executar(cmd[0], cmd.slice(1).map(x => x.split(String(o.I)).join(it)), { ...ctx.fds, 0: ctx.fds[0] });
      if (r) codigo = 123;
    }
    return codigo;
  }
  const n = o.n !== undefined ? Number(o.n) : Infinity;
  let codigo = 0;
  if (!itens.length) { ctx.executar(cmd[0], cmd.slice(1), ctx.fds); return 0; }
  for (let k = 0; k < itens.length; k += n === Infinity ? itens.length : n) {
    const r = ctx.executar(cmd[0], [...cmd.slice(1), ...itens.slice(k, n === Infinity ? undefined : k + n)], ctx.fds);
    if (r) codigo = 123;
  }
  return codigo;
};

/* ── O cron ───────────────────────────────────────────────────────────────── */

/**
 * Confere o crontab como o `crontab` do Ubuntu confere antes de instalar.
 *
 * As mensagens e os números de linha foram medidos no cron 3.0pl1 do Ubuntu
 * 24.04, e o número é estranho de propósito: ele conta as quebras de linha que
 * já passaram, então o erro achado no meio da linha 1 sai como linha 0, e o
 * campo que falta — achado quando a quebra chega — sai como linha 1. Linha sem
 * comando é aceita: o cron de verdade instala, e não roda nada.
 */
export function erroDoCrontab(texto: string): { linha: number; motivo: string } | null {
  const ls2 = texto.split('\n');
  for (let k = 0; k < ls2.length; k++) {
    const l = ls2[k].trim();
    if (!l || l.startsWith('#')) continue;
    if (/^[A-Za-z_][A-Za-z0-9_]*\s*=/.test(l)) continue;
    if (/^@(reboot|yearly|annually|monthly|weekly|daily|midnight|hourly)(\s|$)/.test(l)) continue;
    const campos = l.split(/\s+/);
    const nomes = ['minute', 'hour', 'day-of-month', 'month', 'day-of-week'];
    for (let c = 0; c < 5; c++) {
      if (campos[c] === undefined) return { linha: k + 1, motivo: `bad ${nomes[c]}` };
      if (!campoDoCronValido(normalizarCampo(campos[c], c), LIMITES_DO_CRON[c])) return { linha: k, motivo: `bad ${nomes[c]}` };
    }
  }
  return null;
}

const LIMITES_DO_CRON: [number, number][] = [[0, 59], [0, 23], [1, 31], [1, 12], [0, 7]];
const NOMES_DO_CRON: Record<number, string[]> = {
  3: ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'],
  4: ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
};

/** Os nomes do mês e do dia viram número: `mon` é 1, `jan` é 1. */
export function normalizarCampo(campo: string, posicao: number): string {
  const nomes = NOMES_DO_CRON[posicao];
  if (!nomes) return campo;
  return campo.toLowerCase().replace(/[a-z]{3}/g, n => {
    const k = nomes.indexOf(n);
    return k < 0 ? n : String(posicao === 3 ? k + 1 : k);
  });
}

function campoDoCronValido(campo: string, [min, max]: [number, number]): boolean {
  return campo.split(',').every(p => {
    const m = /^(\*|(\d+)(?:-(\d+))?)(?:\/(\d+))?$/.exec(p);
    if (!m) return false;
    const a = m[2] !== undefined ? Number(m[2]) : min;
    const b = m[3] !== undefined ? Number(m[3]) : m[2] !== undefined && !m[4] ? a : max;
    return a >= min && b <= max && a <= b && (m[4] === undefined || Number(m[4]) > 0);
  });
}

export function campoCasa(campo: string, valor: number, [min, max]: [number, number]): boolean {
  return campo.split(',').some(p => {
    const m = /^(\*|(\d+)(?:-(\d+))?)(?:\/(\d+))?$/.exec(p);
    if (!m) return false;
    const a = m[2] !== undefined ? Number(m[2]) : min;
    const b = m[3] !== undefined ? Number(m[3]) : m[2] !== undefined && !m[4] ? a : max;
    const passo = Number(m[4] ?? 1);
    return valor >= a && valor <= b && (valor - a) % passo === 0;
  });
}

const crontab: Utilitario = (args, ctx) => {
  const u = ctx.sis.usuario;
  if (args[0] === '-l') {
    if (ctx.sis.crontab === null) { erro(ctx, `no crontab for ${u}\n`); return 1; }
    ctx.fds[1].escrever(ctx.sis.crontab);
    return 0;
  }
  if (args[0] === '-r') {
    if (ctx.sis.crontab === null) { erro(ctx, `no crontab for ${u}\n`); return 1; }
    ctx.sis.crontab = null;
    return 0;
  }
  if (args[0] === '-e') {
    erro(ctx, '[simulador] o editor do crontab não abre aqui: escreva as linhas num arquivo e instale com  crontab arquivo\n');
    return 1;
  }
  const nome = args[0] ?? '-';
  const r = lerArquivo(ctx, nome);
  if ('erro' in r) { erro(ctx, `${nome}: ${ERRO[r.erro]}\n`); return 1; }
  const problema = erroDoCrontab(r.texto);
  if (problema) {
    erro(ctx, `"${nome === '-' ? '-' : nome}":${problema.linha}: ${problema.motivo}\nerrors in crontab file, can't install.\n`);
    return 1;
  }
  if (r.texto && !r.texto.endsWith('\n')) {
    erro(ctx, `new crontab file is missing newline before EOF, can't install.\n`);
    return 1;
  }
  ctx.sis.crontab = r.texto;
  return 0;
};

export const UTILITARIOS: Record<string, Utilitario> = {
  ls, cat, head: cabecaOuCauda('head'), tail: cabecaOuCauda('tail'), wc, grep: grepComInclude,
  egrep: (a, c) => grepComInclude(['-E', ...a], c),
  sort, uniq, cut, tr, sed, mkdir, rm, rmdir, cp: copiarOuMover('cp'), mv: copiarOuMover('mv'), touch, chmod, find, date, seq, tee, xargs, crontab,
  basename: (args, ctx) => {
    if (!args.length) { erro(ctx, `basename: missing operand\n${ajuda('basename')}`); return 1; }
    let b = nomeDoCaminho(args[0].replace(/\/+$/, '') || '/');
    if (args[1] && b !== args[1] && b.endsWith(args[1])) b = b.slice(0, -args[1].length);
    ctx.fds[1].escrever(`${b}\n`);
    return 0;
  },
  dirname: (args, ctx) => {
    if (!args.length) { erro(ctx, `dirname: missing operand\n${ajuda('dirname')}`); return 1; }
    const t = args[0].replace(/\/+$/, '');
    const k = t.lastIndexOf('/');
    ctx.fds[1].escrever(`${k < 0 ? '.' : k === 0 ? '/' : t.slice(0, k)}\n`);
    return 0;
  },
  sleep: (args, ctx) => {
    const n = Number(String(args[0] ?? '').replace(/s$/, ''));
    if (!args.length || !Number.isFinite(n)) { erro(ctx, args.length ? `sleep: invalid time interval ‘${args[0]}’\n${ajuda('sleep')}` : `sleep: missing operand\n${ajuda('sleep')}`); return 1; }
    ctx.sis.agora += Math.round(n);
    return 0;
  },
  whoami: (_a, ctx) => { ctx.fds[1].escrever(`${ctx.sis.usuario}\n`); return 0; },
  env: (args, ctx) => {
    if (args.length) return ctx.executar(args[0], args.slice(1), ctx.fds);
    ctx.fds[1].escrever(Object.entries(ctx.env).map(([k, v]) => `${k}=${v}\n`).join(''));
    return 0;
  },
  which: (args, ctx) => {
    let codigo = 0;
    for (const a of args) { if (a in UTILITARIOS) ctx.fds[1].escrever(`/usr/bin/${a}\n`); else codigo = 1; }
    return codigo;
  },
  clear: (_a, ctx) => { ctx.fds[1].escrever('\x00limpar'); return 0; },
};

export { linhas };
