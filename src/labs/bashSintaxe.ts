/**
 * A leitura do bash: o texto vira árvore, e a árvore é o que o executor anda.
 *
 * O bash lê uma linha de cada vez e executa o que já fechou antes de ler a
 * seguinte. É por isso que um script com um `if` sem `fi` na linha 4 escreve
 * o que as linhas 1 a 3 mandaram antes de reclamar — e é por isso que o
 * leitor daqui devolve os comandos linha a linha (`proximaLinha`), e não a
 * árvore do arquivo inteiro: lido de uma vez, o erro de sintaxe do fim
 * impediria o começo de rodar, que é o contrário do que o bash faz.
 *
 * Uma linha que fecha um comando composto aberto em linhas anteriores sai
 * junto com ele: o `if` das linhas 3 a 6 é uma "linha" só.
 */

/* ── As palavras ──────────────────────────────────────────────────────────── */

export type Parte =
  /** Texto. `q` diz se veio entre aspas ou escapado: aí não se divide nem vira padrão. */
  | { t: 'lit'; v: string; q: boolean }
  | { t: 'param'; nome: string; op?: string; arg?: Palavra; q: boolean }
  | { t: 'cmd'; src: string; q: boolean; linha: number }
  | { t: 'arit'; src: string; q: boolean }
  /** `~` ou `~usuario` no começo da palavra. */
  | { t: 'til'; usuario: string };

export interface Palavra { partes: Parte[]; raw: string }

export interface Redir {
  fd?: number;
  op: '>' | '>>' | '<' | '>&' | '<&' | '&>' | '&>>' | '<<' | '<<-' | '<<<' | '>|' | '<>';
  alvo: Palavra;
  /** O corpo do documento embutido, e se ele expande (`<<FIM` sim, `<<'FIM'` não). */
  doc?: { texto: string; expandir: boolean };
}

export interface Atrib { nome: string; valor: Palavra; mais: boolean; indice?: Palavra }

export type Cmd =
  | { k: 'simples'; atrib: Atrib[]; palavras: Palavra[]; redirs: Redir[]; linha: number }
  | { k: 'if'; ramos: { cond: Lista; corpo: Lista }[]; senao?: Lista; redirs: Redir[]; linha: number }
  | { k: 'for'; nome: string; itens: Palavra[] | null; corpo: Lista; redirs: Redir[]; linha: number }
  | { k: 'forArit'; ini: string; cond: string; passo: string; corpo: Lista; redirs: Redir[]; linha: number }
  | { k: 'while'; ate: boolean; cond: Lista; corpo: Lista; redirs: Redir[]; linha: number }
  | { k: 'case'; palavra: Palavra; itens: { padroes: Palavra[]; corpo: Lista; fim: ';;' | ';&' | ';;&' }[]; redirs: Redir[]; linha: number }
  | { k: 'grupo'; corpo: Lista; redirs: Redir[]; linha: number }
  | { k: 'sub'; corpo: Lista; redirs: Redir[]; linha: number }
  | { k: 'func'; nome: string; corpo: Cmd; linha: number }
  | { k: 'teste'; expr: Teste; redirs: Redir[]; linha: number }
  | { k: 'arit'; src: string; redirs: Redir[]; linha: number };

export type Teste =
  | { k: 'e' | 'ou'; a: Teste; b: Teste }
  | { k: 'nao'; a: Teste }
  | { k: 'un'; op: string; a: Palavra }
  | { k: 'bin'; op: string; a: Palavra; b: Palavra }
  | { k: 'palavra'; a: Palavra };

export interface Pipe { negar: boolean; cmds: Cmd[]; linha: number }
export interface AndOr { pipes: Pipe[]; ops: ('&&' | '||')[] }
export interface Lista { itens: { ao: AndOr; fundo: boolean }[] }

export class ErroDeSintaxe extends Error {
  constructor(readonly texto: string, readonly linha: number, readonly mostrarLinha: boolean) { super(texto); }
}

/* ── Os pedaços do texto ──────────────────────────────────────────────────── */

type Tok =
  | { k: 'palavra'; raw: string; linha: number; doc?: { texto: string; expandir: boolean } }
  | { k: 'op'; v: string; linha: number; fd?: number }
  | { k: 'arit'; src: string; linha: number }
  | { k: 'nl'; linha: number }
  | { k: 'fim'; linha: number };

const OPS = ['&>>', '<<<', '<<-', ';;&', '&&', '||', ';;', ';&', '<<', '>>', '>&', '<&', '&>', '>|', '<>', '|&', '|', '&', ';', '(', ')', '<', '>'];
const META = new Set([' ', '\t', '\n', ';', '&', '|', '(', ')', '<', '>']);

class Leitor {
  i = 0;
  linha = 1;
  private pendentes: { delim: string; tirarTab: boolean; expandir: boolean; alvo: { texto: string; expandir: boolean } }[] = [];
  private espera: Tok | null = null;
  /** Depois de `<<`, a próxima palavra é o delimitador. */
  private proximaEhDelim: { tirarTab: boolean } | null = null;

  constructor(readonly src: string) {}

  fimDoTexto() { return this.i >= this.src.length; }

  espiar(): Tok { if (!this.espera) this.espera = this.ler(); return this.espera; }
  tomar(): Tok { const t = this.espiar(); this.espera = null; return t; }

  private ler(): Tok {
    const s = this.src;
    for (;;) {
      while (this.i < s.length && (s[this.i] === ' ' || s[this.i] === '\t')) this.i++;
      if (s[this.i] === '\\' && s[this.i + 1] === '\n') { this.i += 2; this.linha++; continue; }
      if (s[this.i] === '#') { while (this.i < s.length && s[this.i] !== '\n') this.i++; }
      break;
    }
    if (this.i >= s.length) {
      if (this.pendentes.length) this.lerDocumentos();
      return { k: 'fim', linha: this.linha };
    }
    const c = s[this.i];
    if (c === '\n') {
      const linha = this.linha;
      this.i++;
      this.linha++;
      if (this.pendentes.length) this.lerDocumentos();
      return { k: 'nl', linha };
    }
    if (c === '(' && s[this.i + 1] === '(') {
      const linha = this.linha;
      const fim = this.fecharArit(this.i + 2);
      if (fim > 0) {
        const src = s.slice(this.i + 2, fim);
        this.contarLinhas(this.i, fim + 2);
        this.i = fim + 2;
        return { k: 'arit', src, linha };
      }
    }
    /* O número colado no < e no > é o descritor: 2> é a saída de erro. */
    const num = /^(\d+)(?=[<>])/.exec(s.slice(this.i));
    if (num) {
      const linha = this.linha;
      this.i += num[1].length;
      const op = OPS.find(o => s.startsWith(o, this.i))!;
      this.i += op.length;
      this.marcarDoc(op);
      return { k: 'op', v: op, fd: Number(num[1]), linha };
    }
    for (const op of OPS) {
      if (s.startsWith(op, this.i)) {
        this.i += op.length;
        this.marcarDoc(op);
        return { k: 'op', v: op, linha: this.linha };
      }
    }
    return this.lerPalavra();
  }

  private marcarDoc(op: string) {
    if (op === '<<' || op === '<<-') this.proximaEhDelim = { tirarTab: op === '<<-' };
  }

  private contarLinhas(de: number, ate: number) {
    for (let j = de; j < ate; j++) if (this.src[j] === '\n') this.linha++;
  }

  /** O fim de um `((`, ou -1 quando o par de fecha-parênteses não é o que fecha. */
  private fecharArit(de: number): number {
    let prof = 0;
    for (let j = de; j < this.src.length; j++) {
      const c = this.src[j];
      if (c === '(') prof++;
      else if (c === ')') {
        if (prof === 0) return this.src[j + 1] === ')' ? j : -1;
        prof--;
      }
    }
    return -1;
  }

  /** O índice logo depois do fecha que casa com o abre em `de - 1`. */
  fecharParen(de: number, abre = '(', fecha = ')'): number {
    const s = this.src;
    let prof = 1;
    let j = de;
    while (j < s.length) {
      const c = s[j];
      if (c === '\\') { j += 2; continue; }
      if (c === "'" && abre === '(') { const k = s.indexOf("'", j + 1); if (k < 0) return -1; j = k + 1; continue; }
      if (c === '"') { j = this.fecharAspas(j + 1); if (j < 0) return -1; continue; }
      if (c === '`') { const k = this.fecharCrase(j + 1); if (k < 0) return -1; j = k; continue; }
      if (c === '$' && s[j + 1] === '(') { j = this.fecharParen(j + 2); if (j < 0) return -1; continue; }
      if (c === '$' && s[j + 1] === '{') { j = this.fecharParen(j + 2, '{', '}'); if (j < 0) return -1; continue; }
      if (c === abre) prof++;
      else if (c === fecha) { prof--; if (prof === 0) return j + 1; }
      j++;
    }
    return -1;
  }

  /** Logo depois do `"` que fecha. */
  fecharAspas(de: number): number {
    const s = this.src;
    let j = de;
    while (j < s.length) {
      const c = s[j];
      if (c === '\\') { j += 2; continue; }
      if (c === '"') return j + 1;
      if (c === '`') { const k = this.fecharCrase(j + 1); if (k < 0) return -1; j = k; continue; }
      if (c === '$' && s[j + 1] === '(') { j = this.fecharParen(j + 2); if (j < 0) return -1; continue; }
      if (c === '$' && s[j + 1] === '{') { j = this.fecharParen(j + 2, '{', '}'); if (j < 0) return -1; continue; }
      j++;
    }
    return -1;
  }

  fecharCrase(de: number): number {
    const s = this.src;
    let j = de;
    while (j < s.length) {
      if (s[j] === '\\') { j += 2; continue; }
      if (s[j] === '`') return j + 1;
      j++;
    }
    return -1;
  }

  private faltou(aspa: string): never {
    throw new ErroDeSintaxe(`unexpected EOF while looking for matching \`${aspa}'`, this.linha, false);
  }

  private lerPalavra(): Tok {
    const s = this.src;
    const inicio = this.i;
    const linha = this.linha;
    let j = this.i;
    while (j < s.length && !META.has(s[j])) {
      const c = s[j];
      if (c === '\\') { j += 2; continue; }
      if (c === "'") { const k = s.indexOf("'", j + 1); if (k < 0) this.faltou("'"); j = k + 1; continue; }
      if (c === '"') { const k = this.fecharAspas(j + 1); if (k < 0) this.faltou('"'); j = k; continue; }
      if (c === '`') { const k = this.fecharCrase(j + 1); if (k < 0) this.faltou('`'); j = k; continue; }
      if (c === '$' && s[j + 1] === '(') { const k = this.fecharParen(j + 2); if (k < 0) this.faltou(')'); j = k; continue; }
      if (c === '$' && s[j + 1] === '{') { const k = this.fecharParen(j + 2, '{', '}'); if (k < 0) this.faltou('}'); j = k; continue; }
      /* `a=(1 2 3)` é uma lista atribuída: o parêntese faz parte da palavra. */
      if (c === '=' && s[j + 1] === '(' && /^[A-Za-z_][A-Za-z0-9_]*\+?$/.test(s.slice(inicio, j))) {
        const k = this.fecharParen(j + 2); if (k < 0) this.faltou(')'); j = k; continue;
      }
      j++;
    }
    const raw = s.slice(inicio, j);
    this.contarLinhas(inicio, j);
    this.i = j;
    const tok: Tok = { k: 'palavra', raw, linha };
    if (this.proximaEhDelim) {
      const expandir = !/['"\\]/.test(raw);
      const alvo = { texto: '', expandir };
      this.pendentes.push({ delim: raw.replace(/['"\\]/g, ''), tirarTab: this.proximaEhDelim.tirarTab, expandir, alvo });
      tok.doc = alvo;
      this.proximaEhDelim = null;
    }
    return tok;
  }

  /** Lê o corpo dos documentos embutidos que esperam a quebra de linha. */
  private lerDocumentos() {
    for (const p of this.pendentes) {
      const linhas: string[] = [];
      for (;;) {
        if (this.i >= this.src.length) break;
        const fim = this.src.indexOf('\n', this.i);
        let l = fim < 0 ? this.src.slice(this.i) : this.src.slice(this.i, fim);
        this.i = fim < 0 ? this.src.length : fim + 1;
        this.linha++;
        if (p.tirarTab) l = l.replace(/^\t+/, '');
        if (l === p.delim) break;
        linhas.push(l);
      }
      p.alvo.texto = linhas.map(l => `${l}\n`).join('');
    }
    this.pendentes = [];
  }

  /** Depois de `=~`, a expressão regular vai até o espaço — parênteses e barras inclusos. */
  lerRegex(): Tok {
    this.espera = null;
    const s = this.src;
    while (s[this.i] === ' ' || s[this.i] === '\t') this.i++;
    const inicio = this.i;
    let j = this.i;
    let prof = 0;
    while (j < s.length) {
      const c = s[j];
      if (c === '\\') { j += 2; continue; }
      if (c === "'") { const k = s.indexOf("'", j + 1); j = k < 0 ? s.length : k + 1; continue; }
      if (c === '"') { const k = this.fecharAspas(j + 1); j = k < 0 ? s.length : k; continue; }
      if (c === '(') prof++;
      else if (c === ')') { if (prof === 0) break; prof--; }
      else if ((c === ' ' || c === '\t' || c === '\n') && prof === 0) break;
      j++;
    }
    this.i = j;
    return { k: 'palavra', raw: s.slice(inicio, j), linha: this.linha };
  }
}

/* ── A palavra por dentro ─────────────────────────────────────────────────── */

const NOME = /^[A-Za-z_][A-Za-z0-9_]*/;

/** Reparte o texto cru de uma palavra nas partes que a expansão anda. */
export function analisarPalavra(raw: string, linha = 1, aspasAbertas = false): Palavra {
  const partes: Parte[] = [];
  const lit = (v: string, q: boolean) => {
    const ult = partes[partes.length - 1];
    if (ult?.t === 'lit' && ult.q === q) ult.v += v;
    else partes.push({ t: 'lit', v, q });
  };
  const leitor = new Leitor(raw);
  const lerDolar = (j: number, q: boolean): number => {
    const r = raw;
    const c = r[j + 1];
    if (c === '(' && r[j + 2] === '(') {
      const fim = leitor.fecharParen(j + 3);
      if (fim > 0 && r[fim] === ')') { partes.push({ t: 'arit', src: r.slice(j + 3, fim - 1), q }); return fim + 1; }
    }
    if (c === '(') {
      const fim = leitor.fecharParen(j + 2);
      partes.push({ t: 'cmd', src: r.slice(j + 2, fim - 1), q, linha });
      return fim;
    }
    if (c === '{') {
      const fim = leitor.fecharParen(j + 2, '{', '}');
      partes.push(analisarChaves(r.slice(j + 2, fim - 1), q, linha));
      return fim;
    }
    if (c === "'" && !q) {
      let k = j + 2, v = '';
      while (k < r.length && r[k] !== "'") {
        if (r[k] === '\\') { const [t, n] = escapeAnsi(r, k); v += t; k = n; continue; }
        v += r[k++];
      }
      lit(v, true);
      return k + 1;
    }
    if (c === '"' && !q) return j + 1;
    const nome = NOME.exec(r.slice(j + 1));
    if (nome) { partes.push({ t: 'param', nome: nome[0], q }); return j + 1 + nome[0].length; }
    if (c !== undefined && /[0-9#?@*$!-]/.test(c)) { partes.push({ t: 'param', nome: c, q }); return j + 2; }
    lit('$', q);
    return j + 1;
  };
  let j = 0;
  let dentroDeAspas = aspasAbertas;
  if (!aspasAbertas && raw.startsWith('~')) {
    const m = /^~([A-Za-z0-9_.-]*)(?=\/|$)/.exec(raw);
    if (m) { partes.push({ t: 'til', usuario: m[1] }); j = m[0].length; }
  }
  while (j < raw.length) {
    const c = raw[j];
    if (dentroDeAspas) {
      if (c === '"' && !aspasAbertas) { dentroDeAspas = false; j++; continue; }
      if (c === '\\' && j + 1 < raw.length && '$`"\\\n'.includes(raw[j + 1])) {
        if (raw[j + 1] !== '\n') lit(raw[j + 1], true);
        j += 2; continue;
      }
      if (c === '$') { j = lerDolar(j, true); continue; }
      if (c === '`') { const fim = leitor.fecharCrase(j + 1); partes.push({ t: 'cmd', src: tirarEscapeDaCrase(raw.slice(j + 1, fim - 1)), q: true, linha }); j = fim; continue; }
      lit(c, true); j++; continue;
    }
    if (c === "'") { const k = raw.indexOf("'", j + 1); lit(raw.slice(j + 1, k), true); j = k + 1; continue; }
    if (c === '"') {
      dentroDeAspas = true; j++;
      /* "" vazio ainda é uma palavra: sem esta parte ela sumiria na divisão. */
      if (raw[j] === '"') lit('', true);
      continue;
    }
    if (c === '\\') { if (raw[j + 1] !== '\n' && j + 1 < raw.length) lit(raw[j + 1], true); j += 2; continue; }
    if (c === '$') { j = lerDolar(j, false); continue; }
    if (c === '`') { const fim = leitor.fecharCrase(j + 1); partes.push({ t: 'cmd', src: tirarEscapeDaCrase(raw.slice(j + 1, fim - 1)), q: false, linha }); j = fim; continue; }
    lit(c, false); j++;
  }
  return { partes, raw };
}

function tirarEscapeDaCrase(t: string): string {
  return t.replace(/\\([$`\\])/g, '$1');
}

/** Os escapes de `$'...'` e do `echo -e`. */
export function escapeAnsi(r: string, k: number): [string, number] {
  const c = r[k + 1];
  const mapa: Record<string, string> = { n: '\n', t: '\t', r: '\r', a: '\x07', b: '\b', e: '\x1b', E: '\x1b', f: '\f', v: '\v', '\\': '\\', "'": "'", '"': '"' };
  if (c in mapa) return [mapa[c], k + 2];
  if (c === 'x') { const m = /^[0-9a-fA-F]{1,2}/.exec(r.slice(k + 2)); if (m) return [String.fromCharCode(parseInt(m[0], 16)), k + 2 + m[0].length]; }
  if (/[0-7]/.test(c ?? '')) { const m = /^[0-7]{1,3}/.exec(r.slice(k + 1))!; return [String.fromCharCode(parseInt(m[0], 8)), k + 1 + m[0].length]; }
  return ['\\' + (c ?? ''), k + 2];
}

/** O que mora entre `${` e `}`. */
function analisarChaves(dentro: string, q: boolean, linha: number): Parte {
  if (dentro.startsWith('#') && dentro.length > 1) return { t: 'param', nome: dentro.slice(1), op: 'len', q };
  const m = /^([A-Za-z_][A-Za-z0-9_]*|[0-9]+|[#?@*$!-])(\[[^\]]*\])?/.exec(dentro);
  if (!m) return { t: 'param', nome: dentro, op: 'ruim', q };
  const nome = m[1] + (m[2] ?? '');
  const resto = dentro.slice(m[0].length);
  if (!resto) return { t: 'param', nome, q };
  const op = /^(:-|:=|:\+|:\?|-|=|\+|\?|%%|%|##|#|\/\/|\/#|\/%|\/|\^\^|\^|,,|,|:)/.exec(resto)?.[0];
  if (!op) return { t: 'param', nome: dentro, op: 'ruim', q };
  const arg = resto.slice(op.length);
  /* Dentro de aspas, o argumento é lido como se as aspas continuassem abertas. */
  return { t: 'param', nome, op, arg: analisarPalavra(arg, linha, q), q };
}

/* ── A gramática ──────────────────────────────────────────────────────────── */

const RESERVADAS = new Set(['if', 'then', 'elif', 'else', 'fi', 'for', 'in', 'do', 'done', 'while', 'until', 'case', 'esac', 'function', '{', '}', '!', '[[', ']]', 'select', 'time']);

export class Analisador {
  readonly lx: Leitor;
  readonly linhasDoTexto: string[];

  constructor(readonly src: string) {
    this.lx = new Leitor(src);
    this.linhasDoTexto = src.split('\n');
  }

  private erroToken(t: Tok): never {
    if (t.k === 'fim') throw new ErroDeSintaxe('syntax error: unexpected end of file', t.linha, false);
    const v = t.k === 'nl' ? 'newline' : t.k === 'op' ? t.v : t.k === 'arit' ? `((${t.src}))` : t.raw;
    throw new ErroDeSintaxe(`syntax error near unexpected token \`${v}'`, t.linha, true);
  }

  private ehPalavra(t: Tok, v: string) { return t.k === 'palavra' && t.raw === v; }

  private pularNl() { while (this.lx.espiar().k === 'nl') this.lx.tomar(); }

  /**
   * A próxima linha completa, ou `null` no fim do texto. Lança
   * `ErroDeSintaxe` quando ela não fecha.
   */
  proximaLinha(): Lista | null {
    this.pularNl();
    if (this.lx.espiar().k === 'fim') return null;
    const itens: Lista['itens'] = [];
    for (;;) {
      const t = this.lx.espiar();
      if (t.k === 'nl' || t.k === 'fim') { this.lx.tomar(); break; }
      const ao = this.lerAndOr();
      const sep = this.lx.espiar();
      if (sep.k === 'op' && (sep.v === ';' || sep.v === '&')) {
        this.lx.tomar();
        itens.push({ ao, fundo: sep.v === '&' });
        continue;
      }
      itens.push({ ao, fundo: false });
      if (sep.k !== 'nl' && sep.k !== 'fim') this.erroToken(sep);
    }
    return { itens };
  }

  /** Uma lista que termina numa das palavras reservadas de `fim`. */
  private lerListaAte(fim: string[]): Lista {
    const itens: Lista['itens'] = [];
    for (;;) {
      this.pularNl();
      const t = this.lx.espiar();
      if (t.k === 'palavra' && fim.includes(t.raw)) break;
      if (t.k === 'op' && fim.includes(t.v)) break;
      if (t.k === 'fim') this.erroToken(t);
      const ao = this.lerAndOr();
      const sep = this.lx.espiar();
      if (sep.k === 'op' && (sep.v === ';' || sep.v === '&')) {
        this.lx.tomar();
        itens.push({ ao, fundo: sep.v === '&' });
        continue;
      }
      itens.push({ ao, fundo: false });
      if (sep.k === 'nl') continue;
      if (sep.k === 'op' && fim.includes(sep.v)) continue;
      if (sep.k === 'palavra' && fim.includes(sep.raw)) continue;
      this.erroToken(sep);
    }
    if (!itens.length) this.erroToken(this.lx.espiar());
    return { itens };
  }

  private esperar(v: string) {
    const t = this.lx.tomar();
    if (!(t.k === 'palavra' && t.raw === v) && !(t.k === 'op' && t.v === v)) this.erroToken(t);
  }

  private lerAndOr(): AndOr {
    const pipes = [this.lerPipe()];
    const ops: AndOr['ops'] = [];
    for (;;) {
      const t = this.lx.espiar();
      if (t.k === 'op' && (t.v === '&&' || t.v === '||')) {
        this.lx.tomar();
        this.pularNl();
        ops.push(t.v);
        pipes.push(this.lerPipe());
        continue;
      }
      return { pipes, ops };
    }
  }

  private lerPipe(): Pipe {
    let negar = false;
    let t = this.lx.espiar();
    const linha = t.linha;
    if (this.ehPalavra(t, '!')) { this.lx.tomar(); negar = true; }
    const cmds = [this.lerComando()];
    for (;;) {
      t = this.lx.espiar();
      if (t.k === 'op' && (t.v === '|' || t.v === '|&')) {
        this.lx.tomar();
        this.pularNl();
        if (t.v === '|&') {
          const ult = cmds[cmds.length - 1];
          if ('redirs' in ult) ult.redirs.push({ fd: 2, op: '>&', alvo: analisarPalavra('1') });
        }
        cmds.push(this.lerComando());
        continue;
      }
      return { negar, cmds, linha };
    }
  }

  private lerRedirs(redirs: Redir[]) {
    for (;;) {
      const t = this.lx.espiar();
      if (t.k !== 'op' || !['>', '>>', '<', '>&', '<&', '&>', '&>>', '<<', '<<-', '<<<', '>|', '<>'].includes(t.v)) return;
      this.lx.tomar();
      const alvo = this.lx.tomar();
      if (alvo.k !== 'palavra') this.erroToken(alvo);
      redirs.push({ fd: t.fd, op: t.v as Redir['op'], alvo: analisarPalavra(alvo.raw, alvo.linha), doc: alvo.doc });
    }
  }

  private lerComando(): Cmd {
    const t = this.lx.espiar();
    const linha = t.linha;
    if (t.k === 'arit') {
      this.lx.tomar();
      const c: Cmd = { k: 'arit', src: t.src, redirs: [], linha };
      this.lerRedirs(c.redirs);
      return c;
    }
    if (t.k === 'op' && t.v === '(') {
      this.lx.tomar();
      const corpo = this.lerListaAte([')']);
      this.esperar(')');
      const c: Cmd = { k: 'sub', corpo, redirs: [], linha };
      this.lerRedirs(c.redirs);
      return c;
    }
    if (t.k === 'palavra') {
      switch (t.raw) {
        case 'if': return this.comRedirs(this.lerIf());
        case 'for': return this.comRedirs(this.lerFor());
        case 'while': case 'until': return this.comRedirs(this.lerWhile());
        case 'case': return this.comRedirs(this.lerCase());
        case '{': {
          this.lx.tomar();
          const corpo = this.lerListaAte(['}']);
          this.esperar('}');
          return this.comRedirs({ k: 'grupo', corpo, redirs: [], linha });
        }
        case '[[': return this.comRedirs(this.lerTeste());
        case 'function': {
          this.lx.tomar();
          const nome = this.lx.tomar();
          if (nome.k !== 'palavra') this.erroToken(nome);
          const a = this.lx.espiar();
          if (a.k === 'op' && a.v === '(') { this.lx.tomar(); this.esperar(')'); }
          this.pularNl();
          return { k: 'func', nome: nome.raw, corpo: this.lerComando(), linha };
        }
        case 'then': case 'elif': case 'else': case 'fi': case 'do': case 'done': case 'esac': case '}': case 'in':
          this.erroToken(t);
      }
    }
    if (t.k !== 'palavra' && !(t.k === 'op' && ['>', '>>', '<', '>&', '<&', '&>', '&>>', '<<', '<<-', '<<<', '>|', '<>'].includes(t.v))) this.erroToken(t);
    return this.lerSimples();
  }

  private comRedirs(c: Cmd): Cmd {
    if ('redirs' in c) this.lerRedirs(c.redirs);
    return c;
  }

  private lerSimples(): Cmd {
    const linha = this.lx.espiar().linha;
    const c: Extract<Cmd, { k: 'simples' }> = { k: 'simples', atrib: [], palavras: [], redirs: [], linha };
    for (;;) {
      this.lerRedirs(c.redirs);
      const t = this.lx.espiar();
      if (t.k !== 'palavra') break;
      if (c.palavras.length === 0) {
        const m = /^([A-Za-z_][A-Za-z0-9_]*)(\[[^\]]*\])?(\+?)=/.exec(t.raw);
        if (m) {
          this.lx.tomar();
          c.atrib.push({ nome: m[1], indice: m[2] ? analisarPalavra(m[2].slice(1, -1), t.linha) : undefined, mais: m[3] === '+', valor: analisarPalavra(t.raw.slice(m[0].length), t.linha) });
          continue;
        }
      }
      this.lx.tomar();
      c.palavras.push(analisarPalavra(t.raw, t.linha));
      /* nome() { ...; } — a definição de função sem a palavra function. */
      if (c.palavras.length === 1 && !c.atrib.length && /^[A-Za-z_][A-Za-z0-9_.:-]*$/.test(t.raw)) {
        const a = this.lx.espiar();
        if (a.k === 'op' && a.v === '(') {
          this.lx.tomar();
          this.esperar(')');
          this.pularNl();
          return { k: 'func', nome: t.raw, corpo: this.lerComando(), linha };
        }
      }
    }
    if (!c.palavras.length && !c.atrib.length && !c.redirs.length) this.erroToken(this.lx.espiar());
    return c;
  }

  private lerIf(): Cmd {
    const linha = this.lx.tomar().linha;
    const ramos: { cond: Lista; corpo: Lista }[] = [];
    let senao: Lista | undefined;
    const cond = this.lerListaAte(['then']);
    this.esperar('then');
    ramos.push({ cond, corpo: this.lerListaAte(['elif', 'else', 'fi']) });
    for (;;) {
      const t = this.lx.tomar();
      if (this.ehPalavra(t, 'fi')) break;
      if (this.ehPalavra(t, 'elif')) {
        const c = this.lerListaAte(['then']);
        this.esperar('then');
        ramos.push({ cond: c, corpo: this.lerListaAte(['elif', 'else', 'fi']) });
        continue;
      }
      if (this.ehPalavra(t, 'else')) {
        senao = this.lerListaAte(['fi']);
        this.esperar('fi');
        break;
      }
      this.erroToken(t);
    }
    return { k: 'if', ramos, senao, redirs: [], linha };
  }

  private lerCorpoDo(): Lista {
    this.pularNl();
    this.esperar('do');
    const corpo = this.lerListaAte(['done']);
    this.esperar('done');
    return corpo;
  }

  private lerFor(): Cmd {
    const linha = this.lx.tomar().linha;
    const t = this.lx.tomar();
    if (t.k === 'arit') {
      const [ini, cond, passo] = t.src.split(';').map(s => s.trim());
      const a = this.lx.espiar();
      if (a.k === 'op' && a.v === ';') this.lx.tomar();
      return { k: 'forArit', ini: ini ?? '', cond: cond ?? '', passo: passo ?? '', corpo: this.lerCorpoDo(), redirs: [], linha };
    }
    if (t.k !== 'palavra' || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(t.raw)) this.erroToken(t);
    let itens: Palavra[] | null = null;
    let a = this.lx.espiar();
    if (a.k === 'nl') { this.pularNl(); a = this.lx.espiar(); }
    if (this.ehPalavra(a, 'in')) {
      this.lx.tomar();
      itens = [];
      for (;;) {
        const w = this.lx.espiar();
        if (w.k !== 'palavra') break;
        this.lx.tomar();
        itens.push(analisarPalavra(w.raw, w.linha));
      }
      const sep = this.lx.tomar();
      if (!(sep.k === 'op' && sep.v === ';') && sep.k !== 'nl') this.erroToken(sep);
    } else if (a.k === 'op' && a.v === ';') {
      this.lx.tomar();
    }
    return { k: 'for', nome: t.raw, itens, corpo: this.lerCorpoDo(), redirs: [], linha };
  }

  private lerWhile(): Cmd {
    const t = this.lx.tomar();
    const cond = this.lerListaAte(['do']);
    return { k: 'while', ate: (t as { raw: string }).raw === 'until', cond, corpo: this.lerCorpoDo(), redirs: [], linha: t.linha };
  }

  private lerCase(): Cmd {
    const linha = this.lx.tomar().linha;
    const w = this.lx.tomar();
    if (w.k !== 'palavra') this.erroToken(w);
    this.pularNl();
    this.esperar('in');
    const itens: Extract<Cmd, { k: 'case' }>['itens'] = [];
    for (;;) {
      this.pularNl();
      let t = this.lx.espiar();
      if (this.ehPalavra(t, 'esac')) { this.lx.tomar(); break; }
      if (t.k === 'op' && t.v === '(') { this.lx.tomar(); t = this.lx.espiar(); }
      const padroes: Palavra[] = [];
      for (;;) {
        const p = this.lx.tomar();
        if (p.k !== 'palavra') this.erroToken(p);
        padroes.push(analisarPalavra(p.raw, p.linha));
        const s = this.lx.tomar();
        if (s.k === 'op' && s.v === '|') continue;
        if (s.k === 'op' && s.v === ')') break;
        this.erroToken(s);
      }
      this.pularNl();
      let corpo: Lista = { itens: [] };
      const prox = this.lx.espiar();
      if (!(prox.k === 'op' && [';;', ';&', ';;&'].includes(prox.v)) && !this.ehPalavra(prox, 'esac')) {
        corpo = this.lerListaAte([';;', ';&', ';;&', 'esac']);
      }
      const fim = this.lx.espiar();
      let term: ';;' | ';&' | ';;&' = ';;';
      if (fim.k === 'op' && [';;', ';&', ';;&'].includes(fim.v)) { this.lx.tomar(); term = fim.v as typeof term; }
      itens.push({ padroes, corpo, fim: term });
    }
    return { k: 'case', palavra: analisarPalavra(w.raw, w.linha), itens, redirs: [], linha };
  }

  private lerTeste(): Cmd {
    const linha = this.lx.tomar().linha;
    const expr = this.testeOu();
    const t = this.lx.tomar();
    if (!this.ehPalavra(t, ']]')) this.erroToken(t);
    return { k: 'teste', expr, redirs: [], linha };
  }

  private testeOu(): Teste {
    let a = this.testeE();
    for (;;) {
      const t = this.lx.espiar();
      if (t.k === 'op' && t.v === '||') { this.lx.tomar(); this.pularNl(); a = { k: 'ou', a, b: this.testeE() }; continue; }
      return a;
    }
  }

  private testeE(): Teste {
    let a = this.testeNao();
    for (;;) {
      const t = this.lx.espiar();
      if (t.k === 'op' && t.v === '&&') { this.lx.tomar(); this.pularNl(); a = { k: 'e', a, b: this.testeNao() }; continue; }
      return a;
    }
  }

  private testeNao(): Teste {
    const t = this.lx.espiar();
    if (this.ehPalavra(t, '!')) { this.lx.tomar(); return { k: 'nao', a: this.testeNao() }; }
    if (t.k === 'op' && t.v === '(') {
      this.lx.tomar();
      const dentro = this.testeOu();
      this.esperar(')');
      return dentro;
    }
    return this.testePrimario();
  }

  private palavraDoTeste(): Palavra {
    const t = this.lx.tomar();
    if (t.k === 'palavra') {
      if (t.raw === ']]') this.erroToken(t);
      return analisarPalavra(t.raw, t.linha);
    }
    if (t.k === 'op' && (t.v === '<' || t.v === '>')) return analisarPalavra(t.v);
    this.erroToken(t);
  }

  private testePrimario(): Teste {
    const t = this.lx.espiar();
    if (t.k === 'palavra' && /^-[a-zA-Z]$/.test(t.raw)) {
      this.lx.tomar();
      const p = this.lx.espiar();
      if (p.k === 'palavra' && p.raw !== ']]') return { k: 'un', op: t.raw, a: this.palavraDoTeste() };
      return { k: 'palavra', a: analisarPalavra(t.raw) };
    }
    const a = this.palavraDoTeste();
    const op = this.lx.espiar();
    const opTxt = op.k === 'palavra' ? op.raw : op.k === 'op' ? op.v : '';
    if (['==', '=', '!=', '<', '>', '-eq', '-ne', '-lt', '-le', '-gt', '-ge', '-nt', '-ot', '-ef'].includes(opTxt)) {
      this.lx.tomar();
      return { k: 'bin', op: opTxt, a, b: this.palavraDoTeste() };
    }
    if (opTxt === '=~') {
      this.lx.tomar();
      const r = this.lx.lerRegex();
      return { k: 'bin', op: '=~', a, b: analisarPalavra((r as { raw: string }).raw) };
    }
    return { k: 'palavra', a };
  }

  /** A linha do texto, para a segunda mensagem do erro de sintaxe. */
  textoDaLinha(n: number) { return this.linhasDoTexto[n - 1] ?? ''; }
}

export const reservada = (p: string) => RESERVADAS.has(p);

/** Lê um texto inteiro, para quem só quer a árvore: `$(...)` e as travas. */
export function analisarTudo(src: string): Lista {
  const a = new Analisador(src);
  const itens: Lista['itens'] = [];
  for (let l = a.proximaLinha(); l; l = a.proximaLinha()) itens.push(...l.itens);
  return { itens };
}
