/**
 * O executor do bash: anda a árvore de `bashSintaxe.ts` sobre o computador de
 * `bashSistema.ts`.
 *
 * ── Como as mensagens começam ───────────────────────────────────────────────
 * O mesmo erro sai com três cabeças, e é o que diz de onde o comando veio:
 * digitado no terminal, `bash: foo: command not found`; num `bash -c`,
 * `bash: line 1: foo: ...`; num script, `./backup.sh: line 7: foo: ...`. O
 * número da linha é o que leva ao defeito, e por isso o contexto o carrega.
 *
 * ── O cano é sequencial ─────────────────────────────────────────────────────
 * No computador os dois lados de um `|` correm juntos. Aqui o da esquerda
 * termina e o da direita lê o que ele escreveu, o que dá a mesma saída para
 * todo programa que termina. Cada lado do cano é um subshell, como no bash:
 * `echo x | read v` não muda o `v` de quem chamou, e o disco, que é um só,
 * guarda o que os dois escreveram.
 *
 * ── O redirecionamento abre antes de o comando rodar ───────────────────────
 * `sort lista > lista` esvazia a lista antes de o sort a ler, e o resultado é
 * um arquivo vazio, sem erro nenhum. É assim no bash porque o `>` trunca na
 * hora de abrir, e aqui também: a saída para arquivo escreve no disco a cada
 * pedaço, e o arquivo foi truncado antes.
 */

import {
  Analisador, ErroDeSintaxe, analisarPalavra, analisarTudo, escapeAnsi,
  type AndOr, type Cmd, type Lista, type Palavra, type Parte, type Pipe, type Redir, type Teste,
} from './bashSintaxe';
import {
  type NoSh, type Sistema, ERRO, absoluto, acharSh, gravar, motivoDaFalta, percorrer, porByte,
} from './bashSistema';
import { casaCuringa, curingaParaRegex, temCuringa, regexPosix, ErroDeRegex } from './bashPadrao';
import { UTILITARIOS } from './bashUtilitarios';

/* ── A entrada e a saída ──────────────────────────────────────────────────── */

export class Entrada {
  pos = 0;
  constructor(public texto: string, readonly ehTerminal = false) {}
  /** Uma linha, sem a quebra, e se a quebra existia. `null` no fim. */
  linha(): { texto: string; completa: boolean } | null {
    if (this.pos >= this.texto.length) return null;
    const fim = this.texto.indexOf('\n', this.pos);
    if (fim < 0) { const t = this.texto.slice(this.pos); this.pos = this.texto.length; return { texto: t, completa: false }; }
    const t = this.texto.slice(this.pos, fim);
    this.pos = fim + 1;
    return { texto: t, completa: true };
  }
  resto(): string { const t = this.texto.slice(this.pos); this.pos = this.texto.length; return t; }
}

export interface Saida { escrever(t: string): void; ehTerminal: boolean; caminho?: string }

/** O que o terminal mostrou, na ordem: é por isso que a saída e o erro saem misturados como no bash. */
export interface Trecho { fd: 1 | 2; texto: string }

export class Terminal {
  trechos: Trecho[] = [];
  readonly saida: Saida;
  readonly erro: Saida;
  constructor(ehTerminal: boolean) {
    this.saida = { escrever: t => this.por(1, t), ehTerminal };
    this.erro = { escrever: t => this.por(2, t), ehTerminal };
  }
  private por(fd: 1 | 2, t: string) {
    if (!t) return;
    const ult = this.trechos[this.trechos.length - 1];
    if (ult && ult.fd === fd) ult.texto += t; else this.trechos.push({ fd, texto: t });
  }
  get textoDaSaida() { return this.trechos.filter(t => t.fd === 1).map(t => t.texto).join(''); }
  get textoDoErro() { return this.trechos.filter(t => t.fd === 2).map(t => t.texto).join(''); }
}

export class Balde implements Saida {
  texto = '';
  ehTerminal = false;
  escrever(t: string) { this.texto += t; }
}

const DESCARTE: Saida = { escrever: () => {}, ehTerminal: false, caminho: '/dev/null' };

export interface Fds { 0: Entrada; 1: Saida; 2: Saida; [fd: number]: Entrada | Saida }

/* ── As interrupções ──────────────────────────────────────────────────────── */

export class Saiu { constructor(readonly codigo: number) {} }
class Voltou { constructor(readonly codigo: number) {} }
class Quebrou { constructor(readonly niveis: number, readonly continuar: boolean) {} }
/** Um erro de expansão: o comando não roda, e o shell não interativo sai. */
class FalhaDeExpansao { constructor(readonly codigo: number) {} }
/**
 * O erro da conta: o bash desiste da linha inteira e segue para a seguinte.
 * Num script a linha de baixo roda; num `-c` de uma linha só, não sobra nada.
 */
class AbortaLinha { constructor(readonly codigo: number) {} }

/** Muito passo é laço sem fim: o terminal desiste e diz isso. */
export class LimiteDePassos extends Error {}

/* ── O shell ──────────────────────────────────────────────────────────────── */

type Valor = string | string[];
interface Var { v: Valor; exportada: boolean; somenteLeitura?: boolean }

export type Modo = 'interativo' | 'c' | 'script';

export interface Opcoes { e: boolean; u: boolean; pipefail: boolean }

export interface Shell {
  sis: Sistema;
  vars: Map<string, Var>;
  /** Uma camada por função chamada, com os `local` dela. */
  locais: Map<string, Var | undefined>[];
  funcoes: Map<string, Cmd>;
  posicionais: string[];
  nome0: string;
  cwd: string;
  status: number;
  opcoes: Opcoes;
  modo: Modo;
  linha: number;
  /** Quantos `if`, `while`, `&&` e `!` envolvem o comando: o `set -e` não vale dentro deles. */
  condicional: number;
  passos: { n: number; max: number };
  /** O `$RANDOM` daqui sorteia sempre a mesma sequência, para a lição dar o mesmo resultado. */
  aleatorio: { s: number };
  profundidade: number;
  /**
   * O `/bin/sh` do Ubuntu é o dash, e é ele que o cron chama: as mensagens
   * dele começam por `/bin/sh: 1:` e dizem só "not found".
   */
  dash?: boolean;
  /**
   * Os programas que o computador tem e o bash não sabe rodar sozinho: o
   * `python` de dentro de um contêiner da CC-IE002. Quem os traz é quem monta
   * o shell, e eles valem para os shells filhos também.
   */
  externos?: Record<string, (args: string[], fds: Fds, sh: Shell) => number>;
}

export function novoShell(sis: Sistema, cwd: string, modo: Modo, nome0 = 'bash', posicionais: string[] = [], env?: Record<string, string>): Shell {
  const vars = new Map<string, Var>();
  const base: Record<string, string> = env ?? {
    HOME: `/home/${sis.usuario}`, USER: sis.usuario, LOGNAME: sis.usuario,
    PATH: '/usr/local/bin:/usr/bin:/bin', SHELL: '/bin/bash', LANG: 'C.UTF-8', TZ: 'America/Sao_Paulo',
  };
  for (const [k, v] of Object.entries(base)) vars.set(k, { v, exportada: true });
  vars.set('PWD', { v: cwd, exportada: true });
  vars.set('IFS', { v: ' \t\n', exportada: false });
  return {
    sis, vars, locais: [], funcoes: new Map(), posicionais, nome0, cwd, status: 0,
    opcoes: { e: false, u: false, pipefail: false }, modo, linha: 1, condicional: 0,
    passos: { n: 0, max: 200_000 }, aleatorio: { s: 12345 }, profundidade: 0,
  };
}

function filho(sh: Shell): Shell {
  return {
    ...sh,
    vars: new Map([...sh.vars].map(([k, v]) => [k, { ...v, v: Array.isArray(v.v) ? [...v.v] : v.v }])),
    locais: sh.locais.map(c => new Map(c)),
    funcoes: new Map(sh.funcoes),
    posicionais: [...sh.posicionais],
    opcoes: { ...sh.opcoes },
  };
}

/** O prefixo das mensagens do próprio shell. */
export function cabeca(sh: Shell): string {
  if (sh.dash) return `${sh.nome0}: ${sh.linha}: `;
  if (sh.modo === 'interativo') return 'bash: ';
  if (sh.modo === 'c') return `bash: line ${sh.linha}: `;
  return `${sh.nome0}: line ${sh.linha}: `;
}

function acharVar(sh: Shell, nome: string): Var | undefined {
  for (let i = sh.locais.length - 1; i >= 0; i--) {
    if (sh.locais[i].has(nome)) return sh.locais[i].get(nome);
  }
  return sh.vars.get(nome);
}

export function lerVar(sh: Shell, nome: string): string | undefined {
  const v = acharVar(sh, nome);
  if (!v) return undefined;
  return Array.isArray(v.v) ? v.v[0] : v.v;
}

export function definirVar(sh: Shell, nome: string, valor: Valor, fds?: Fds) {
  for (let i = sh.locais.length - 1; i >= 0; i--) {
    const camada = sh.locais[i];
    if (camada.has(nome)) {
      const atual = camada.get(nome);
      camada.set(nome, { v: valor, exportada: atual?.exportada ?? false });
      return;
    }
  }
  const atual = sh.vars.get(nome);
  if (atual?.somenteLeitura) {
    fds?.[2].escrever(`${cabeca(sh)}${nome}: readonly variable\n`);
    throw new FalhaDeExpansao(1);
  }
  sh.vars.set(nome, { v: valor, exportada: atual?.exportada ?? false });
  if (nome === 'PWD') sh.cwd = String(valor);
}

function contarPasso(sh: Shell) {
  if (++sh.passos.n > sh.passos.max) throw new LimiteDePassos();
}

/** O ambiente que um programa de fora recebe: só o que foi exportado. */
export function ambiente(sh: Shell): Record<string, string> {
  const r: Record<string, string> = {};
  for (const [k, v] of sh.vars) if (v.exportada) r[k] = Array.isArray(v.v) ? v.v[0] ?? '' : v.v;
  for (const camada of sh.locais) for (const [k, v] of camada) if (v?.exportada) r[k] = Array.isArray(v.v) ? v.v[0] ?? '' : v.v;
  return r;
}

/* ── A aritmética ─────────────────────────────────────────────────────────── */

class ErroAritmetico { constructor(readonly texto: string) {} }

/** `$(( ))`, `(( ))` e o `let`: inteiros de 64 bits, como no bash. */
export function aritmetica(sh: Shell, src: string, fds: Fds): bigint {
  const expandido = expandirTexto(sh, analisarPalavra(src, sh.linha, true), fds);
  const toks = expandido.match(/\d+|[A-Za-z_][A-Za-z0-9_]*|\*\*=?|<<=?|>>=?|&&|\|\||[=!<>]=|[-+*/%&|^]=|\+\+|--|[-+*/%()<>!~?:,&|^=]|\S/g) ?? [];
  let i = 0;
  const errar = (t: string): never => { throw new ErroAritmetico(t.startsWith(`${expandido}: `) ? t : `${expandido.trim()}: ${t}`); };
  const valorDe = (nome: string): bigint => {
    const v = lerVar(sh, nome);
    if (v === undefined || v === '') {
      if (sh.opcoes.u && v === undefined) errar(`${nome}: unbound variable`);
      return 0n;
    }
    if (/^-?\d+$/.test(v.trim())) return BigInt(v.trim());
    return aritmetica(sh, v, fds);
  };
  const resto = () => toks.slice(i).join(' ');
  const primario = (): bigint => {
    const t = toks[i];
    if (t === undefined) errar(`${expandido}: syntax error: operand expected (error token is "${expandido.trim() ? toks.slice(-1)[0] ?? '' : ''}")`);
    if (t === '(') { i++; const v = virgula(); if (toks[i] !== ')') errar(`${expandido}: missing \`)' (error token is "${resto()}")`); i++; return v; }
    if (t === '-') { i++; return -unario(); }
    if (t === '+') { i++; return unario(); }
    if (t === '!') { i++; return unario() === 0n ? 1n : 0n; }
    if (t === '~') { i++; return ~unario(); }
    if (t === '++' || t === '--') {
      i++;
      const nome = toks[i++];
      const v = valorDe(nome) + (t === '++' ? 1n : -1n);
      definirVar(sh, nome, String(v), fds);
      return v;
    }
    if (/^\d+$/.test(t)) {
      i++;
      if (t.length > 1 && t.startsWith('0')) {
        if (/[89]/.test(t)) errar(`${t}: value too great for base (error token is "${t}")`);
        return BigInt(`0o${t.slice(1)}`);
      }
      return BigInt(t);
    }
    if (/^[A-Za-z_]/.test(t)) {
      i++;
      const op = toks[i];
      if (op === '++' || op === '--') { i++; const v = valorDe(t); definirVar(sh, t, String(v + (op === '++' ? 1n : -1n)), fds); return v; }
      if (op && /^(=|\*\*=|[-+*/%&|^]=|<<=|>>=)$/.test(op)) {
        i++;
        const dir = atribuicao();
        const base = valorDe(t);
        const conta: Record<string, (a: bigint, b: bigint) => bigint> = {
          '=': (_a, b) => b, '+=': (a, b) => a + b, '-=': (a, b) => a - b, '*=': (a, b) => a * b,
          '/=': (a, b) => { if (b === 0n) errar(`division by 0 (error token is "${resto()}")`); return a / b; },
          '%=': (a, b) => { if (b === 0n) errar(`division by 0 (error token is "${resto()}")`); return a % b; },
        };
        const v = (conta[op] ?? ((_a, b) => b))(base, dir);
        definirVar(sh, t, String(v), fds);
        return v;
      }
      return valorDe(t);
    }
    return errar(`${expandido}: syntax error: operand expected (error token is "${resto()}")`);
  };
  const unario = (): bigint => primario();
  const potencia = (): bigint => {
    const a = unario();
    if (toks[i] === '**') { i++; const b = potencia(); if (b < 0n) errar(`exponent less than 0 (error token is "${resto()}")`); return a ** b; }
    return a;
  };
  const mult = (): bigint => {
    let a = potencia();
    while (['*', '/', '%'].includes(toks[i])) {
      const op = toks[i++];
      const antes = toks.slice(i).join(' ');
      const b = potencia();
      if (op !== '*' && b === 0n) errar(`division by 0 (error token is "${antes}")`);
      a = op === '*' ? a * b : op === '/' ? a / b : a % b;
    }
    return a;
  };
  const soma = (): bigint => {
    let a = mult();
    while (toks[i] === '+' || toks[i] === '-') { const op = toks[i++]; const b = mult(); a = op === '+' ? a + b : a - b; }
    return a;
  };
  const desloc = (): bigint => {
    let a = soma();
    while (toks[i] === '<<' || toks[i] === '>>') { const op = toks[i++]; const b = soma(); a = op === '<<' ? a << b : a >> b; }
    return a;
  };
  const compara = (): bigint => {
    let a = desloc();
    while (['<', '>', '<=', '>='].includes(toks[i])) {
      const op = toks[i++]; const b = desloc();
      a = (op === '<' ? a < b : op === '>' ? a > b : op === '<=' ? a <= b : a >= b) ? 1n : 0n;
    }
    return a;
  };
  const igual = (): bigint => {
    let a = compara();
    while (toks[i] === '==' || toks[i] === '!=') { const op = toks[i++]; const b = compara(); a = (op === '==' ? a === b : a !== b) ? 1n : 0n; }
    return a;
  };
  const bitE = (): bigint => { let a = igual(); while (toks[i] === '&') { i++; a &= igual(); } return a; };
  const bitX = (): bigint => { let a = bitE(); while (toks[i] === '^') { i++; a ^= bitE(); } return a; };
  const bitO = (): bigint => { let a = bitX(); while (toks[i] === '|') { i++; a |= bitX(); } return a; };
  const e = (): bigint => { let a = bitO(); while (toks[i] === '&&') { i++; const b = bitO(); a = a !== 0n && b !== 0n ? 1n : 0n; } return a; };
  const ou = (): bigint => { let a = e(); while (toks[i] === '||') { i++; const b = e(); a = a !== 0n || b !== 0n ? 1n : 0n; } return a; };
  const ternario = (): bigint => {
    const c = ou();
    if (toks[i] === '?') { i++; const a = atribuicao(); if (toks[i] !== ':') errar(`${expandido}: expected \`:' (error token is "${resto()}")`); i++; const b = atribuicao(); return c !== 0n ? a : b; }
    return c;
  };
  const atribuicao = (): bigint => ternario();
  const virgula = (): bigint => { let v = atribuicao(); while (toks[i] === ',') { i++; v = atribuicao(); } return v; };
  if (!toks.length) return 0n;
  const v = virgula();
  if (i < toks.length) errar(`${expandido}: syntax error in expression (error token is "${resto()}")`);
  return BigInt.asIntN(64, v);
}

/* ── A expansão ───────────────────────────────────────────────────────────── */

/** Um pedaço expandido: `q` não divide nem casa, `div` é o que veio de expansão sem aspas e divide. */
interface Pedaco { t: string; q: boolean; div: boolean }
type Campo = Pedaco[];

function posicional(sh: Shell, nome: string): string | undefined {
  if (nome === '0') return sh.nome0;
  const n = Number(nome);
  return n >= 1 ? sh.posicionais[n - 1] : undefined;
}

function valorDoParametro(sh: Shell, nome: string): Valor | undefined {
  if (/^\d+$/.test(nome)) return posicional(sh, nome);
  switch (nome) {
    case '#': return String(sh.posicionais.length);
    case '?': return String(sh.status);
    case '@': case '*': return [...sh.posicionais];
    case '$': return '4242';
    case '!': return '';
    case '-': return `h${sh.opcoes.e ? 'e' : ''}${sh.opcoes.u ? 'u' : ''}B${sh.modo === 'interativo' ? 'i' : ''}`;
    case 'RANDOM': { sh.aleatorio.s = (sh.aleatorio.s * 1103515245 + 12345) % 2147483648; return String(sh.aleatorio.s % 32768); }
    case 'LINENO': return String(sh.linha);
    case 'SECONDS': return '0';
  }
  const idx = /^([A-Za-z_][A-Za-z0-9_]*)\[(.*)\]$/.exec(nome);
  if (idx) {
    const v = acharVar(sh, idx[1]);
    if (!v) return undefined;
    const arr = Array.isArray(v.v) ? v.v : [v.v];
    if (idx[2] === '@' || idx[2] === '*') return arr.filter(x => x !== undefined);
    const n = Number(aritmetica(sh, idx[2], { 0: new Entrada(''), 1: DESCARTE, 2: DESCARTE }));
    return arr[n < 0 ? arr.length + n : n];
  }
  const v = acharVar(sh, nome);
  if (!v) return undefined;
  return v.v;
}

function tirarPadrao(valor: string, padrao: string, literal: boolean[], de: 'inicio' | 'fim', guloso: boolean): string {
  const re = curingaParaRegex(padrao, literal);
  if (de === 'inicio') {
    const tamanhos = [...Array(valor.length + 1).keys()];
    if (guloso) tamanhos.reverse();
    for (const n of tamanhos) if (new RegExp(`^(?:${re})$`, 'u').test(valor.slice(0, n))) return valor.slice(n);
    return valor;
  }
  const comecos = [...Array(valor.length + 1).keys()];
  if (!guloso) comecos.reverse();
  for (const n of comecos) if (new RegExp(`^(?:${re})$`, 'u').test(valor.slice(n))) return valor.slice(0, n);
  return valor;
}

/** O padrão de um argumento de `${x%pat}`: o texto e quais posições vieram entre aspas. */
function padraoDe(sh: Shell, p: Palavra, fds: Fds): { texto: string; literal: boolean[] } {
  let texto = '';
  const literal: boolean[] = [];
  for (const c of expandirCampos(sh, p, fds).flat()) {
    for (const ch of c.t) { texto += ch; literal.push(c.q); }
  }
  return { texto, literal };
}

function expandirParametro(sh: Shell, parte: Extract<Parte, { t: 'param' }>, fds: Fds): Valor {
  const { nome, op, arg } = parte;
  if (op === 'ruim') { fds[2].escrever(`${cabeca(sh)}\${${nome}}: bad substitution\n`); throw new FalhaDeExpansao(1); }
  if (op === 'len') {
    const v = valorDoParametro(sh, nome);
    if (Array.isArray(v) && (/\[[@*]\]$/.test(nome) || nome === '@' || nome === '*')) return String(v.length);
    return String([...(Array.isArray(v) ? v[0] ?? '' : v ?? '')].length);
  }
  const bruto = valorDoParametro(sh, nome);
  const valor = Array.isArray(bruto) && !/\[[@*]\]$/.test(nome) && nome !== '@' && nome !== '*' ? bruto[0] : bruto;
  const vazio = valor === undefined || valor === '' || (Array.isArray(valor) && valor.length === 0);
  const indefinido = valor === undefined;
  const texto = (): string => (arg ? expandirTexto(sh, arg, fds) : '');
  switch (op) {
    case ':-': return vazio ? texto() : valor!;
    case '-': return indefinido ? texto() : valor!;
    case ':=': case '=': {
      if (op === ':=' ? vazio : indefinido) { const t = texto(); definirVar(sh, nome, t, fds); return t; }
      return valor!;
    }
    case ':+': return vazio ? '' : texto();
    case '+': return indefinido ? '' : texto();
    case ':?': case '?': {
      if (op === ':?' ? vazio : indefinido) {
        const t = texto();
        fds[2].escrever(`${cabeca(sh)}${nome}: ${t || (op === ':?' ? 'parameter null or not set' : 'parameter not set')}\n`);
        throw new FalhaDeExpansao(1);
      }
      return valor!;
    }
  }
  if (indefinido && sh.opcoes.u && nome !== '@' && nome !== '*') {
    fds[2].escrever(`${cabeca(sh)}${nome}: unbound variable\n`);
    /* Medido no bash 5.2: o -c sai com 127, e o script com 1. */
    throw new FalhaDeExpansao(sh.modo === 'c' ? 127 : 1);
  }
  if (!op) return valor ?? '';
  const aplicar = (v: string): string => {
    const pd = arg ? padraoDe(sh, arg, fds) : { texto: '', literal: [] };
    switch (op) {
      case '#': return tirarPadrao(v, pd.texto, pd.literal, 'inicio', false);
      case '##': return tirarPadrao(v, pd.texto, pd.literal, 'inicio', true);
      case '%': return tirarPadrao(v, pd.texto, pd.literal, 'fim', false);
      case '%%': return tirarPadrao(v, pd.texto, pd.literal, 'fim', true);
      case '^^': return v.toUpperCase();
      case ',,': return v.toLowerCase();
      case '^': return v.charAt(0).toUpperCase() + v.slice(1);
      case ',': return v.charAt(0).toLowerCase() + v.slice(1);
      case ':': {
        const [ini, tam] = (arg?.raw ?? '').split(':');
        const n = Number(aritmetica(sh, ini, fds));
        const comeco = n < 0 ? Math.max(0, v.length + n) : n;
        return tam === undefined ? v.slice(comeco) : v.slice(comeco, comeco + Number(aritmetica(sh, tam, fds)));
      }
      case '/': case '//': case '/#': case '/%': {
        const bruto2 = arg?.raw ?? '';
        let k = 0;
        while (k < bruto2.length && bruto2[k] !== '/') { if (bruto2[k] === '\\') k++; k++; }
        const pd2 = padraoDe(sh, analisarPalavra(bruto2.slice(0, k), sh.linha, parte.q), fds);
        const troca = k < bruto2.length ? expandirTexto(sh, analisarPalavra(bruto2.slice(k + 1), sh.linha, parte.q), fds) : '';
        const re = curingaParaRegex(pd2.texto, pd2.literal);
        if (!pd2.texto) return v;
        if (op === '/#') return v.replace(new RegExp(`^(?:${re})`, 'u'), () => troca);
        if (op === '/%') return v.replace(new RegExp(`(?:${re})$`, 'u'), () => troca);
        return v.replace(new RegExp(re, op === '//' ? 'gu' : 'u'), () => troca);
      }
    }
    return v;
  };
  return Array.isArray(valor) ? valor.map(aplicar) : aplicar(valor ?? '');
}

/** O que `$(...)` escreveu, sem as quebras de linha do fim. */
function substituir(sh: Shell, src: string, fds: Fds, linha: number): string {
  const sub = filho(sh);
  sub.linha = linha;
  const balde = new Balde();
  const codigo = executarTexto(sub, src, { 0: fds[0], 1: balde, 2: fds[2] }, linha);
  sh.status = codigo;
  return balde.texto.replace(/\n+$/, '');
}

/** Os campos de uma palavra, antes da divisão e dos curingas. */
function expandirCampos(sh: Shell, p: Palavra, fds: Fds): Campo[] {
  const campos: Campo[] = [[]];
  const atual = () => campos[campos.length - 1];
  for (const parte of p.partes) {
    switch (parte.t) {
      case 'lit': atual().push({ t: parte.v, q: parte.q, div: false }); break;
      case 'til': {
        const casa = parte.usuario ? `/home/${parte.usuario}` : lerVar(sh, 'HOME') ?? `/home/${sh.sis.usuario}`;
        atual().push({ t: casa, q: true, div: false });
        break;
      }
      case 'arit': {
        try {
          atual().push({ t: String(aritmetica(sh, parte.src, fds)), q: parte.q, div: !parte.q });
        } catch (e) {
          if (e instanceof ErroAritmetico) { fds[2].escrever(`${cabeca(sh)}${e.texto}\n`); throw new AbortaLinha(1); }
          throw e;
        }
        break;
      }
      case 'cmd': atual().push({ t: substituir(sh, parte.src, fds, parte.linha), q: parte.q, div: !parte.q }); break;
      case 'param': {
        const v = expandirParametro(sh, parte, fds);
        if (Array.isArray(v)) {
          const ehArroba = parte.nome === '@' || /\[@\]$/.test(parte.nome);
          if (parte.q && ehArroba) {
            /* "$@" é uma palavra por argumento, e nenhuma quando não há argumento. */
            if (!v.length) { atual().push({ t: '', q: false, div: true }); break; }
            v.forEach((x, k) => {
              if (k > 0) campos.push([]);
              atual().push({ t: x, q: true, div: false });
            });
          } else {
            const sep = parte.q ? (lerVar(sh, 'IFS') ?? ' ').charAt(0) : ' ';
            atual().push({ t: v.join(sep), q: parte.q, div: !parte.q });
          }
        } else atual().push({ t: v, q: parte.q, div: !parte.q });
        break;
      }
    }
  }
  return campos;
}

/** A palavra como um texto só, sem dividir nem casar: atribuição, `case`, alvo de redirecionamento. */
export function expandirTexto(sh: Shell, p: Palavra, fds: Fds): string {
  return expandirCampos(sh, p, fds).map(c => c.map(x => x.t).join('')).join(' ');
}

/* As chaves: `ficha-{1..3}.csv`, `{a,b}`. Antes de tudo, e só no texto sem aspas. */
function expandirChaves(p: Palavra): Palavra[] {
  for (let k = 0; k < p.partes.length; k++) {
    const parte = p.partes[k];
    if (parte.t !== 'lit' || parte.q) continue;
    const v = parte.v;
    for (let a = v.indexOf('{'); a >= 0; a = v.indexOf('{', a + 1)) {
      let prof = 0, b = -1;
      const virgulas: number[] = [];
      for (let j = a; j < v.length; j++) {
        if (v[j] === '{') prof++;
        else if (v[j] === '}') { prof--; if (prof === 0) { b = j; break; } }
        else if (v[j] === ',' && prof === 1) virgulas.push(j);
      }
      if (b < 0) break;
      const dentro = v.slice(a + 1, b);
      let opcoes: string[] | null = null;
      if (virgulas.length) {
        opcoes = [];
        let ini = a + 1;
        for (const c of [...virgulas, b]) { opcoes.push(v.slice(ini, c)); ini = c + 1; }
      } else {
        const m = /^(-?\d+)\.\.(-?\d+)(?:\.\.(-?\d+))?$/.exec(dentro) ?? /^([a-zA-Z])\.\.([a-zA-Z])$/.exec(dentro);
        if (m) {
          opcoes = [];
          const letra = !/\d/.test(m[1]);
          const de = letra ? m[1].charCodeAt(0) : Number(m[1]);
          const ate = letra ? m[2].charCodeAt(0) : Number(m[2]);
          const passo = Math.abs(Number(m[3] ?? 1)) || 1;
          const largura = !letra && (/^-?0\d/.test(m[1]) || /^-?0\d/.test(m[2])) ? Math.max(m[1].length, m[2].length) : 0;
          for (let x = de; de <= ate ? x <= ate : x >= ate; x += de <= ate ? passo : -passo) {
            opcoes.push(letra ? String.fromCharCode(x) : largura ? String(x).padStart(largura, '0') : String(x));
          }
        }
      }
      if (!opcoes) continue;
      return opcoes.flatMap(o => expandirChaves({
        raw: p.raw,
        partes: [...p.partes.slice(0, k), { t: 'lit', v: v.slice(0, a) + o + v.slice(b + 1), q: false }, ...p.partes.slice(k + 1)],
      }));
    }
  }
  return [p];
}

/** Os nomes de arquivo que um curinga casa, em ordem, ou nada. */
function casarArquivos(sh: Shell, padrao: string, literal: boolean[]): string[] {
  const absol = padrao.startsWith('/');
  const pedacos: { texto: string; lit: boolean[] }[] = [];
  let atual = { texto: '', lit: [] as boolean[] };
  [...padrao].forEach((c, k) => {
    if (c === '/') { pedacos.push(atual); atual = { texto: '', lit: [] }; return; }
    atual.texto += c; atual.lit.push(literal[k] ?? false);
  });
  pedacos.push(atual);
  let caminhos = [absol ? '' : '.'];
  if (absol) pedacos.shift();
  for (const [n, pd] of pedacos.entries()) {
    const ultimo = n === pedacos.length - 1;
    const novos: string[] = [];
    for (const base of caminhos) {
      const dir = absoluto(sh.cwd, base || '/');
      if (pd.texto === '' ) { novos.push(`${base}/`); continue; }
      if (!temCuringa(pd.texto, pd.lit)) {
        const c = base === '.' ? pd.texto : `${base}/${pd.texto}`;
        if (acharSh(sh.sis.disco, absoluto(sh.cwd, c))) novos.push(c);
        continue;
      }
      const no = acharSh(sh.sis.disco, dir);
      if (no?.tipo !== 'pasta') continue;
      const re = new RegExp(`^${curingaParaRegex(pd.texto, pd.lit)}$`, 'u');
      for (const nome of Object.keys(no.filhos ?? {}).sort(porByte)) {
        if (nome.startsWith('.') && !pd.texto.startsWith('.')) continue;
        if (!re.test(nome)) continue;
        const filhoNo = no.filhos![nome];
        if (!ultimo && filhoNo.tipo !== 'pasta') continue;
        novos.push(base === '.' ? nome : `${base}/${nome}`);
      }
    }
    caminhos = novos;
  }
  return caminhos;
}

/** A palavra virando argumentos: chaves, expansão, divisão e curingas. */
export function expandirPalavra(sh: Shell, p: Palavra, fds: Fds): string[] {
  const saida: string[] = [];
  const ifs = lerVar(sh, 'IFS') ?? ' \t\n';
  for (const pal of expandirChaves(p)) {
    for (const campo of expandirCampos(sh, pal, fds)) {
      /* A divisão: o que veio de expansão sem aspas parte nos caracteres do IFS. */
      const pedacos: Campo[] = [[]];
      let temAlgo = false;
      for (const pd of campo) {
        if (!pd.div) { pedacos[pedacos.length - 1].push(pd); if (pd.q || pd.t) temAlgo = true; continue; }
        let atual = '';
        for (const ch of pd.t) {
          if (ifs.includes(ch)) {
            if (atual) { pedacos[pedacos.length - 1].push({ ...pd, t: atual }); atual = ''; }
            if (pedacos[pedacos.length - 1].length) pedacos.push([]);
            continue;
          }
          atual += ch;
        }
        if (atual) { pedacos[pedacos.length - 1].push({ ...pd, t: atual }); temAlgo = true; }
      }
      for (const pd of pedacos) {
        if (!pd.length) continue;
        if (!pd.some(x => x.q || x.t)) continue;
        let texto = '';
        const literal: boolean[] = [];
        for (const x of pd) for (const ch of x.t) { texto += ch; literal.push(x.q); }
        if (temCuringa(texto, literal)) {
          const achados = casarArquivos(sh, texto, literal);
          if (achados.length) { saida.push(...achados); continue; }
        }
        saida.push(texto);
      }
      void temAlgo;
    }
  }
  return saida;
}

/* ── Os redirecionamentos ─────────────────────────────────────────────────── */

function abrirRedirs(sh: Shell, redirs: Redir[], fds: Fds): Fds | null {
  const novo: Fds = { ...fds };
  for (const r of redirs) {
    const fd = r.fd ?? (['<', '<<', '<<-', '<<<', '<&', '<>'].includes(r.op) ? 0 : 1);
    if (r.op === '<<' || r.op === '<<-') {
      const texto = r.doc ? (r.doc.expandir ? expandirTexto(sh, analisarPalavra(r.doc.texto.replace(/\\\n/g, ''), sh.linha, true), novo) : r.doc.texto) : '';
      novo[fd] = new Entrada(texto);
      continue;
    }
    if (r.op === '<<<') { novo[fd] = new Entrada(`${expandirTexto(sh, r.alvo, novo)}\n`); continue; }
    const alvos = expandirPalavra(sh, r.alvo, novo);
    if (alvos.length !== 1) { fds[2].escrever(`${cabeca(sh)}${r.alvo.raw}: ambiguous redirect\n`); return null; }
    const alvo = alvos[0];
    if (r.op === '>&' || r.op === '<&') {
      if (alvo === '-') { delete novo[fd]; continue; }
      if (/^\d+$/.test(alvo)) {
        const de = novo[Number(alvo)];
        if (!de) { fds[2].escrever(`${cabeca(sh)}${alvo}: Bad file descriptor\n`); return null; }
        novo[fd] = de;
        continue;
      }
      if (r.op === '>&') { const s = abrirSaida(sh, alvo, false, fds); if (!s) return null; novo[1] = s; novo[2] = s; continue; }
    }
    if (r.op === '&>' || r.op === '&>>') {
      const s = abrirSaida(sh, alvo, r.op === '&>>', fds);
      if (!s) return null;
      novo[1] = s; novo[2] = s;
      continue;
    }
    if (r.op === '<' || r.op === '<>') {
      if (alvo === '/dev/null') { novo[fd] = new Entrada(''); continue; }
      const caminho = absoluto(sh.cwd, alvo);
      const no = acharSh(sh.sis.disco, caminho);
      if (!no) { fds[2].escrever(`${cabeca(sh)}${alvo}: ${ERRO[motivoDaFalta(sh.sis.disco, caminho)]}\n`); return null; }
      if (no.tipo === 'pasta') { fds[2].escrever(`${cabeca(sh)}${alvo}: Is a directory\n`); return null; }
      if (!(no.modo & 0o400)) { fds[2].escrever(`${cabeca(sh)}${alvo}: Permission denied\n`); return null; }
      novo[fd] = new Entrada(no.conteudo ?? '');
      continue;
    }
    const s = abrirSaida(sh, alvo, r.op === '>>', fds);
    if (!s) return null;
    novo[fd] = s;
  }
  return novo;
}

function abrirSaida(sh: Shell, alvo: string, acrescentar: boolean, fds: Fds): Saida | null {
  if (alvo === '/dev/null') return DESCARTE;
  if (alvo === '/dev/stdout') return fds[1];
  if (alvo === '/dev/stderr') return fds[2];
  const caminho = absoluto(sh.cwd, alvo);
  const no = acharSh(sh.sis.disco, caminho);
  if (no && no.tipo === 'arquivo' && !(no.modo & 0o200)) { fds[2].escrever(`${cabeca(sh)}${alvo}: Permission denied\n`); return null; }
  const r = gravar(sh.sis, caminho, '', acrescentar);
  if (r !== 'ok') { fds[2].escrever(`${cabeca(sh)}${alvo}: ${ERRO[r]}\n`); return null; }
  return {
    ehTerminal: false,
    caminho,
    escrever: t => { gravar(sh.sis, caminho, t, true); },
  };
}

/* ── Os testes: `[`, `test` e `[[` ────────────────────────────────────────── */

function inteiro(sh: Shell, t: string, quem: string, fds: Fds): bigint | null {
  const s = t.trim();
  if (/^[-+]?\d+$/.test(s)) return BigInt(s);
  fds[2].escrever(`${cabeca(sh)}${quem}${t}: integer expression expected\n`);
  return null;
}

function testeDeArquivo(sh: Shell, op: string, a: string): boolean {
  const caminho = absoluto(sh.cwd, a);
  const no = a === '' ? null : acharSh(sh.sis.disco, caminho);
  switch (op) {
    case '-e': case '-a': return !!no;
    case '-f': return no?.tipo === 'arquivo';
    case '-d': return no?.tipo === 'pasta';
    case '-s': return !!no && no.tipo === 'arquivo' && (no.conteudo ?? '').length > 0;
    case '-r': return !!no && !!(no.modo & 0o400);
    case '-w': return !!no && !!(no.modo & 0o200);
    case '-x': return !!no && !!(no.modo & 0o100);
    case '-L': case '-h': return false;
  }
  return false;
}

const UNARIOS = new Set(['-e', '-a', '-f', '-d', '-s', '-r', '-w', '-x', '-z', '-n', '-L', '-h', '-v']);
const BINARIOS = new Set(['=', '==', '!=', '-eq', '-ne', '-lt', '-le', '-gt', '-ge', '<', '>', '-nt', '-ot']);

/** O `test` e o `[`, pelo número de argumentos, como o POSIX manda. */
function comandoTest(sh: Shell, args: string[], fds: Fds, nome: string): number {
  if (nome === '[') {
    if (args[args.length - 1] !== ']') { fds[2].escrever(`${cabeca(sh)}[: missing \`]'\n`); return 2; }
    args = args.slice(0, -1);
  }
  const q = `${nome}: `;
  let falhou = false;
  const bin = (a: string, op: string, b: string): boolean => {
    switch (op) {
      case '=': case '==': return a === b;
      case '!=': return a !== b;
      case '<': return porByte(a, b) < 0;
      case '>': return porByte(a, b) > 0;
      case '-nt': case '-ot': {
        const x = acharSh(sh.sis.disco, absoluto(sh.cwd, a)), y = acharSh(sh.sis.disco, absoluto(sh.cwd, b));
        if (!x || !y) return op === '-nt' ? !!x : !!y;
        return op === '-nt' ? x.mtime > y.mtime : x.mtime < y.mtime;
      }
    }
    const x = inteiro(sh, a, q, fds); if (x === null) { falhou = true; return false; }
    const y = inteiro(sh, b, q, fds); if (y === null) { falhou = true; return false; }
    return op === '-eq' ? x === y : op === '-ne' ? x !== y : op === '-lt' ? x < y : op === '-le' ? x <= y : op === '-gt' ? x > y : x >= y;
  };
  const un = (op: string, a: string): boolean => {
    if (op === '-z') return a === '';
    if (op === '-n') return a !== '';
    if (op === '-v') return acharVar(sh, a) !== undefined;
    return testeDeArquivo(sh, op, a);
  };
  const avaliar = (a: string[]): boolean | 'erro' => {
    switch (a.length) {
      case 0: return false;
      case 1: return a[0] !== '';
      case 2:
        if (a[0] === '!') return a[1] === '';
        if (UNARIOS.has(a[0])) return un(a[0], a[1]);
        fds[2].escrever(`${cabeca(sh)}${q}${a[0]}: unary operator expected\n`);
        return 'erro';
      case 3:
        if (BINARIOS.has(a[1])) return bin(a[0], a[1], a[2]);
        if (a[1] === '-a') return a[0] !== '' && a[2] !== '';
        if (a[1] === '-o') return a[0] !== '' || a[2] !== '';
        if (a[0] === '!') { const r = avaliar(a.slice(1)); return r === 'erro' ? r : !r; }
        if (a[0] === '(' && a[2] === ')') return a[1] !== '';
        fds[2].escrever(`${cabeca(sh)}${q}${a[1]}: binary operator expected\n`);
        return 'erro';
      case 4:
        if (a[0] === '!') { const r = avaliar(a.slice(1)); return r === 'erro' ? r : !r; }
        if (a[0] === '(' && a[3] === ')') return avaliar(a.slice(1, 3));
    }
    /* Mais que quatro: -a e -o separam, como no bash. */
    const o = a.indexOf('-o');
    if (o > 0) { const x = avaliar(a.slice(0, o)); const y = avaliar(a.slice(o + 1)); return x === 'erro' || y === 'erro' ? 'erro' : x || y; }
    const e = a.indexOf('-a');
    if (e > 0) { const x = avaliar(a.slice(0, e)); const y = avaliar(a.slice(e + 1)); return x === 'erro' || y === 'erro' ? 'erro' : x && y; }
    fds[2].escrever(`${cabeca(sh)}${q}too many arguments\n`);
    return 'erro';
  };
  const r = avaliar(args);
  if (r === 'erro' || falhou) return 2;
  return r ? 0 : 1;
}

function avaliarTesteDuplo(sh: Shell, t: Teste, fds: Fds): boolean {
  switch (t.k) {
    case 'e': return avaliarTesteDuplo(sh, t.a, fds) && avaliarTesteDuplo(sh, t.b, fds);
    case 'ou': return avaliarTesteDuplo(sh, t.a, fds) || avaliarTesteDuplo(sh, t.b, fds);
    case 'nao': return !avaliarTesteDuplo(sh, t.a, fds);
    case 'palavra': return expandirTexto(sh, t.a, fds) !== '';
    case 'un': {
      const a = expandirTexto(sh, t.a, fds);
      if (t.op === '-z') return a === '';
      if (t.op === '-n') return a !== '';
      if (t.op === '-v') return acharVar(sh, a) !== undefined;
      return testeDeArquivo(sh, t.op, a);
    }
    case 'bin': {
      const a = expandirTexto(sh, t.a, fds);
      if (t.op === '==' || t.op === '=' || t.op === '!=') {
        const pd = padraoDe(sh, t.b, fds);
        const casa = casaCuringa(a, pd.texto, pd.literal);
        return t.op === '!=' ? !casa : casa;
      }
      if (t.op === '=~') {
        const pd = padraoDe(sh, t.b, fds);
        /* O que veio entre aspas é letra, e o resto é expressão estendida. */
        let fonte = '';
        [...pd.texto].forEach((c, k) => { fonte += pd.literal[k] && /[\\^$.*+?()[\]{}|]/.test(c) ? `\\${c}` : c; });
        try {
          const m = regexPosix(fonte, true).exec(a);
          definirVar(sh, 'BASH_REMATCH', m ? [...m].map(x => x ?? '') : []);
          return !!m;
        } catch (e) {
          if (e instanceof ErroDeRegex) { sh.status = 2; return false; }
          throw e;
        }
      }
      const b = expandirTexto(sh, t.b, fds);
      if (t.op === '<') return porByte(a, b) < 0;
      if (t.op === '>') return porByte(a, b) > 0;
      const conta = (s: string) => aritmetica(sh, s || '0', fds);
      const x = conta(a), y = conta(b);
      return t.op === '-eq' ? x === y : t.op === '-ne' ? x !== y : t.op === '-lt' ? x < y : t.op === '-le' ? x <= y : t.op === '-gt' ? x > y : x >= y;
    }
  }
}

/* ── Os comandos de dentro ────────────────────────────────────────────────── */

type Embutido = (sh: Shell, args: string[], fds: Fds) => number;

function formatarPrintf(formato: string, args: string[], erro: (t: string) => void): string {
  let saida = '';
  let k = 0;
  const umaVez = (): boolean => {
    let usou = false;
    for (let i = 0; i < formato.length; i++) {
      const c = formato[i];
      if (c === '\\') { const [t, n] = escapeAnsi(formato, i); saida += t; i = n - 1; continue; }
      if (c !== '%') { saida += c; continue; }
      if (formato[i + 1] === '%') { saida += '%'; i++; continue; }
      const m = /^%([-+ 0#]*)(\d+|\*)?(?:\.(\d+|\*))?([sdifcxXobqeEgG])/.exec(formato.slice(i));
      if (!m) { saida += c; continue; }
      i += m[0].length - 1;
      usou = true;
      let largura = m[2] === '*' ? Number(args[k++] ?? 0) : m[2] ? Number(m[2]) : 0;
      const precisao = m[3] === '*' ? Number(args[k++] ?? 0) : m[3] !== undefined ? Number(m[3]) : undefined;
      const bandeiras = m[1];
      const arg = args[k++] ?? '';
      let t: string;
      const numero = (): number => {
        if (arg === '') return 0;
        if (/^'./.test(arg) || /^"./.test(arg)) return arg.codePointAt(1)!;
        const n = Number(arg);
        if (!Number.isFinite(n) || (m[4] !== 'f' && !/^[-+]?\d+$/.test(arg.trim()))) {
          erro(`printf: ${arg}: invalid number\n`);
          const p = parseFloat(arg);
          return Number.isFinite(p) ? Math.trunc(p) : 0;
        }
        return n;
      };
      switch (m[4]) {
        case 's': t = precisao !== undefined ? arg.slice(0, precisao) : arg; break;
        case 'q': t = /^[A-Za-z0-9_./-]+$/.test(arg) ? arg : `'${arg.replace(/'/g, "'\\''")}'`; break;
        case 'c': t = arg.charAt(0); break;
        case 'b': t = arg.replace(/\\(.)/g, (_x, y) => escapeAnsi(`\\${y}`, 0)[0]); break;
        case 'd': case 'i': {
          const n = Math.trunc(numero());
          t = String(Math.abs(n));
          if (precisao !== undefined) t = t.padStart(precisao, '0');
          if (n < 0) t = `-${t}`; else if (bandeiras.includes('+')) t = `+${t}`; else if (bandeiras.includes(' ')) t = ` ${t}`;
          if (bandeiras.includes('0') && !bandeiras.includes('-') && precisao === undefined && t.length < largura) {
            const sinal = /^[-+ ]/.test(t) ? t[0] : '';
            t = sinal + t.slice(sinal.length).padStart(largura - sinal.length, '0');
          }
          break;
        }
        case 'x': case 'X': case 'o': {
          const n = Math.trunc(numero());
          t = n.toString(m[4] === 'o' ? 8 : 16);
          if (m[4] === 'X') t = t.toUpperCase();
          if (bandeiras.includes('0') && !bandeiras.includes('-')) t = t.padStart(largura, '0');
          break;
        }
        case 'f': case 'e': case 'E': case 'g': case 'G': {
          const n = numero();
          const p = precisao ?? 6;
          t = m[4] === 'f' ? n.toFixed(p) : m[4].toLowerCase() === 'e' ? n.toExponential(p).replace(/e([+-])(\d)$/, 'e$10$2') : String(Number(n.toPrecision(p || 1)));
          if (m[4] === 'E' || m[4] === 'G') t = t.toUpperCase();
          if (n >= 0 && bandeiras.includes('+')) t = `+${t}`;
          if (bandeiras.includes('0') && !bandeiras.includes('-')) {
            const sinal = /^[-+]/.test(t) ? t[0] : '';
            t = sinal + t.slice(sinal.length).padStart(largura - sinal.length, '0');
          }
          break;
        }
        default: t = arg;
      }
      if (largura < 0) { largura = -largura; t = t.padEnd(largura); }
      saida += bandeiras.includes('-') ? t.padEnd(largura) : t.padStart(largura);
    }
    return usou;
  };
  do {
    const usou = umaVez();
    if (!usou) break;
  } while (k < args.length);
  return saida;
}

function cd(sh: Shell, args: string[], fds: Fds): number {
  const alvos = args.filter(a => a !== '--');
  if (alvos.length > 1) { fds[2].escrever(`${cabeca(sh)}cd: too many arguments\n`); return 1; }
  let destino = alvos[0];
  let mostrar = false;
  if (destino === undefined) destino = lerVar(sh, 'HOME') ?? '/';
  if (destino === '-') {
    destino = lerVar(sh, 'OLDPWD') ?? '';
    if (!destino) { fds[2].escrever(`${cabeca(sh)}cd: OLDPWD not set\n`); return 1; }
    mostrar = true;
  }
  const caminho = absoluto(sh.cwd, destino);
  const no = acharSh(sh.sis.disco, caminho);
  if (!no) {
    if (sh.dash) { fds[2].escrever(`${cabeca(sh)}cd: can't cd to ${destino}\n`); return 2; }
    fds[2].escrever(`${cabeca(sh)}cd: ${destino}: ${ERRO[motivoDaFalta(sh.sis.disco, caminho)]}\n`);
    return 1;
  }
  if (no.tipo !== 'pasta') { fds[2].escrever(`${cabeca(sh)}cd: ${destino}: Not a directory\n`); return 1; }
  if (!(no.modo & 0o100)) { fds[2].escrever(`${cabeca(sh)}cd: ${destino}: Permission denied\n`); return 1; }
  definirVar(sh, 'OLDPWD', sh.cwd);
  sh.cwd = caminho;
  definirVar(sh, 'PWD', caminho);
  if (mostrar) fds[1].escrever(`${caminho}\n`);
  return 0;
}

function lerLinhaDoRead(sh: Shell, args: string[], fds: Fds): number {
  let cru = false;
  let prompt = '';
  let lista: string | null = null;
  const nomes: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-r') cru = true;
    else if (a === '-p') prompt = args[++i] ?? '';
    else if (a === '-a') lista = args[++i] ?? null;
    else if (a.startsWith('-') && a.length > 1) {
      if (a.includes('r')) cru = true;
    } else nomes.push(a);
  }
  if (prompt && fds[0].ehTerminal) fds[2].escrever(prompt);
  const ent = fds[0];
  let texto = '';
  let completa = false;
  let achou = false;
  for (;;) {
    const l = ent.linha();
    if (!l) break;
    achou = true;
    texto += l.texto;
    completa = l.completa;
    if (!cru && texto.endsWith('\\') && l.completa) { texto = texto.slice(0, -1); continue; }
    break;
  }
  if (!cru) texto = texto.replace(/\\(.)/g, '$1');
  const ifs = lerVar(sh, 'IFS') ?? ' \t\n';
  const espacos = [...ifs].filter(c => ' \t\n'.includes(c)).join('');
  const separa = (t: string, n: number): string[] => {
    const partes: string[] = [];
    let resto = t.replace(new RegExp(`^[${espacos.replace(/\\/g, '\\\\')}]+`), '');
    if (!espacos) resto = t;
    while (partes.length < n - 1 && resto !== '') {
      let j = 0;
      while (j < resto.length && !ifs.includes(resto[j])) j++;
      partes.push(resto.slice(0, j));
      resto = resto.slice(j);
      if (resto) {
        resto = resto.slice(1);
        if (espacos) resto = resto.replace(new RegExp(`^[${espacos}]+`), '');
      }
    }
    if (n > 0) {
      const ult = espacos ? resto.replace(new RegExp(`[${espacos}]+$`), '') : resto;
      if (ult !== '' || partes.length < n) partes.push(ult);
    }
    return partes;
  };
  if (lista) {
    const todos = texto.split(new RegExp(`[${ifs.replace(/[\]\\^-]/g, '\\$&')}]+`)).filter(Boolean);
    definirVar(sh, lista, todos);
  } else if (!nomes.length) {
    definirVar(sh, 'REPLY', texto);
  } else {
    const valores = separa(texto, nomes.length);
    nomes.forEach((n, k) => definirVar(sh, n, valores[k] ?? ''));
  }
  return achou && completa ? 0 : 1;
}

const EMBUTIDOS: Record<string, Embutido> = {
  ':': () => 0,
  true: () => 0,
  false: () => 1,
  echo: (_sh, args, fds) => {
    let n = false, e = false;
    let i = 0;
    while (i < args.length && /^-[neE]+$/.test(args[i])) {
      if (args[i].includes('n')) n = true;
      if (args[i].includes('e')) e = true;
      if (args[i].includes('E')) e = false;
      i++;
    }
    let t = args.slice(i).join(' ');
    if (e) {
      let r = '';
      for (let k = 0; k < t.length; k++) {
        if (t[k] === '\\') {
          if (t[k + 1] === 'c') { fds[1].escrever(r); return 0; }
          if (t[k + 1] === '0') { const m = /^[0-7]{0,3}/.exec(t.slice(k + 2))![0]; r += String.fromCharCode(parseInt(m || '0', 8)); k += 1 + m.length; continue; }
          const [x, nk] = escapeAnsi(t, k); r += x; k = nk - 1; continue;
        }
        r += t[k];
      }
      t = r;
    }
    fds[1].escrever(n ? t : `${t}\n`);
    return 0;
  },
  printf: (sh, args, fds) => {
    let v: string | null = null;
    if (args[0] === '-v') { v = args[1]; args = args.slice(2); }
    if (!args.length) { fds[2].escrever(`${cabeca(sh)}printf: usage: printf [-v var] format [arguments]\n`); return 2; }
    let falhou = false;
    const t = formatarPrintf(args[0], args.slice(1), m => { falhou = true; fds[2].escrever(`${cabeca(sh)}${m}`); });
    if (v) definirVar(sh, v, t, fds); else fds[1].escrever(t);
    return falhou ? 1 : 0;
  },
  pwd: (sh, _a, fds) => { fds[1].escrever(`${sh.cwd}\n`); return 0; },
  cd,
  read: lerLinhaDoRead,
  test: (sh, args, fds) => comandoTest(sh, args, fds, 'test'),
  '[': (sh, args, fds) => comandoTest(sh, args, fds, '['),
  export: (sh, args, fds) => {
    if (!args.length || args[0] === '-p') {
      for (const [k, v] of [...sh.vars].sort(([a], [b]) => porByte(a, b))) {
        if (v.exportada) fds[1].escrever(`declare -x ${k}="${String(v.v).replace(/["\\$`]/g, '\\$&')}"\n`);
      }
      return 0;
    }
    let codigo = 0;
    for (const a of args) {
      const m = /^([A-Za-z_][A-Za-z0-9_]*)(?:=(.*))?$/s.exec(a);
      if (!m) { fds[2].escrever(`${cabeca(sh)}export: \`${a}': not a valid identifier\n`); codigo = 1; continue; }
      const atual = acharVar(sh, m[1]);
      const valor = m[2] !== undefined ? m[2] : atual?.v ?? undefined;
      if (valor === undefined) { sh.vars.set(m[1], { v: '', exportada: true }); continue; }
      definirVar(sh, m[1], valor, fds);
      const v = acharVar(sh, m[1]);
      if (v) v.exportada = true;
    }
    return codigo;
  },
  unset: (sh, args) => {
    for (const a of args.filter(x => !x.startsWith('-'))) {
      if (args.includes('-f')) { sh.funcoes.delete(a); continue; }
      let achou = false;
      for (let i = sh.locais.length - 1; i >= 0; i--) if (sh.locais[i].has(a)) { sh.locais[i].delete(a); achou = true; break; }
      if (!achou) sh.vars.delete(a);
    }
    return 0;
  },
  local: (sh, args, fds) => {
    if (!sh.locais.length) { fds[2].escrever(`${cabeca(sh)}local: can only be used in a function\n`); return 1; }
    const camada = sh.locais[sh.locais.length - 1];
    for (const a of args) {
      const m = /^([A-Za-z_][A-Za-z0-9_]*)(?:=(.*))?$/s.exec(a);
      if (!m) { fds[2].escrever(`${cabeca(sh)}local: \`${a}': not a valid identifier\n`); return 1; }
      camada.set(m[1], { v: m[2] ?? '', exportada: false });
    }
    return 0;
  },
  readonly: (sh, args) => {
    for (const a of args) {
      const m = /^([A-Za-z_][A-Za-z0-9_]*)(?:=(.*))?$/s.exec(a);
      if (!m) continue;
      if (m[2] !== undefined) definirVar(sh, m[1], m[2]);
      const v = acharVar(sh, m[1]) ?? { v: '', exportada: false };
      v.somenteLeitura = true;
      sh.vars.set(m[1], v);
    }
    return 0;
  },
  shift: (sh, args, fds) => {
    const n = args[0] ? Number(args[0]) : 1;
    if (!Number.isInteger(n) || n < 0) { fds[2].escrever(`${cabeca(sh)}shift: ${args[0]}: numeric argument required\n`); return 1; }
    if (n > sh.posicionais.length) return 1;
    sh.posicionais = sh.posicionais.slice(n);
    return 0;
  },
  exit: (sh, args, fds) => {
    if (args[0] !== undefined && !/^-?\d+$/.test(args[0])) {
      fds[2].escrever(`${cabeca(sh)}exit: ${args[0]}: numeric argument required\n`);
      throw new Saiu(2);
    }
    if (sh.modo === 'interativo' && sh.profundidade === 0) fds[2].escrever('exit\n');
    throw new Saiu(args[0] === undefined ? sh.status : ((Number(args[0]) % 256) + 256) % 256);
  },
  return: (sh, args, fds) => {
    if (!sh.locais.length && sh.profundidade === 0) {
      fds[2].escrever(`${cabeca(sh)}return: can only \`return' from a function or sourced script\n`);
      return 2;
    }
    throw new Voltou(args[0] === undefined ? sh.status : ((Number(args[0]) % 256) + 256) % 256);
  },
  break: (_sh, args) => { throw new Quebrou(Number(args[0] ?? 1), false); },
  continue: (_sh, args) => { throw new Quebrou(Number(args[0] ?? 1), true); },
  set: (sh, args, fds) => {
    if (!args.length) {
      for (const [k, v] of [...sh.vars].sort(([a], [b]) => porByte(a, b))) fds[1].escrever(`${k}=${Array.isArray(v.v) ? `(${v.v.join(' ')})` : v.v}\n`);
      return 0;
    }
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === '--') { sh.posicionais = args.slice(i + 1); return 0; }
      if (a === '-o' || a === '+o') {
        const nome = args[++i];
        const liga = a === '-o';
        if (nome === 'pipefail') sh.opcoes.pipefail = liga;
        else if (nome === 'errexit') sh.opcoes.e = liga;
        else if (nome === 'nounset') sh.opcoes.u = liga;
        continue;
      }
      if (/^[-+][euxo]+$/.test(a)) {
        const liga = a[0] === '-';
        if (a.includes('e')) sh.opcoes.e = liga;
        if (a.includes('u')) sh.opcoes.u = liga;
        continue;
      }
      sh.posicionais = args.slice(i);
      return 0;
    }
    return 0;
  },
  type: (sh, args, fds) => {
    let codigo = 0;
    for (const a of args) {
      if (sh.funcoes.has(a)) fds[1].escrever(`${a} is a function\n`);
      else if (a in EMBUTIDOS || a === 'source' || a === '.') fds[1].escrever(`${a} is a shell builtin\n`);
      else if (a in UTILITARIOS) fds[1].escrever(`${a} is /usr/bin/${a}\n`);
      else { fds[2].escrever(`${cabeca(sh)}type: ${a}: not found\n`); codigo = 1; }
    }
    return codigo;
  },
  let: (sh, args, fds) => {
    let v = 0n;
    for (const a of args) v = aritmetica(sh, a, fds);
    return v === 0n ? 1 : 0;
  },
  declare: (sh, args, fds) => EMBUTIDOS.local(sh.locais.length ? sh : sh, args.filter(a => !a.startsWith('-')), fds),
  history: () => 0,
  wait: () => 0,
};

/* ── A execução ───────────────────────────────────────────────────────────── */

/** O texto de um script ou de um `-c`, linha a linha, como o bash lê. */
export function executarTexto(sh: Shell, src: string, fds: Fds, linhaInicial = 1): number {
  const a = new Analisador(src);
  a.lx.linha = linhaInicial;
  for (;;) {
    let lista: Lista | null;
    try {
      lista = a.proximaLinha();
    } catch (e) {
      if (e instanceof ErroDeSintaxe) {
        const quem = sh.modo === 'interativo' ? 'bash: ' : sh.modo === 'c' ? `bash: -c: line ${e.linha}: ` : `${sh.nome0}: line ${e.linha}: `;
        fds[2].escrever(`${quem}${e.texto}\n`);
        if (e.mostrarLinha) fds[2].escrever(`${quem}\`${a.textoDaLinha(e.linha)}'\n`);
        if (/unexpected EOF while/.test(e.texto)) fds[2].escrever(`${quem.replace(/line \d+/, `line ${a.linhasDoTexto.length + (src.endsWith('\n') ? 0 : 1)}`)}syntax error: unexpected end of file\n`);
        sh.status = 2;
        if (sh.modo === 'interativo') return 2;
        throw new Saiu(2);
      }
      throw e;
    }
    if (!lista) return sh.status;
    try {
      executarLista(sh, lista, fds);
    } catch (e) {
      if (e instanceof AbortaLinha) { sh.status = e.codigo; continue; }
      throw e;
    }
  }
}

function executarLista(sh: Shell, l: Lista, fds: Fds): number {
  for (const item of l.itens) {
    executarAndOr(sh, item.ao, fds);
  }
  return sh.status;
}

function executarAndOr(sh: Shell, ao: AndOr, fds: Fds): number {
  let codigo = 0;
  for (let i = 0; i < ao.pipes.length; i++) {
    if (i > 0) {
      const op = ao.ops[i - 1];
      if ((op === '&&' && codigo !== 0) || (op === '||' && codigo === 0)) continue;
    }
    const ultimo = i === ao.pipes.length - 1;
    if (!ultimo) sh.condicional++;
    try {
      codigo = executarPipe(sh, ao.pipes[i], fds);
    } finally {
      if (!ultimo) sh.condicional--;
    }
  }
  return codigo;
}

function executarPipe(sh: Shell, p: Pipe, fds: Fds): number {
  if (p.negar) sh.condicional++;
  let codigo: number;
  try {
    if (p.cmds.length === 1) {
      codigo = executarCmd(sh, p.cmds[0], fds);
    } else {
      let entrada = fds[0];
      const codigos: number[] = [];
      p.cmds.forEach((c, k) => {
        const ultimo = k === p.cmds.length - 1;
        const balde = ultimo ? null : new Balde();
        const sub = filho(sh);
        sub.condicional = 0;
        let r: number;
        try {
          r = executarCmd(sub, c, { ...fds, 0: entrada, 1: balde ?? fds[1] });
        } catch (e) {
          if (e instanceof Saiu) r = e.codigo;
          else throw e;
        }
        codigos.push(r);
        if (balde) entrada = new Entrada(balde.texto);
      });
      codigo = sh.opcoes.pipefail ? [...codigos].reverse().find(c => c !== 0) ?? 0 : codigos[codigos.length - 1];
    }
  } finally {
    if (p.negar) sh.condicional--;
  }
  if (p.negar) codigo = codigo === 0 ? 1 : 0;
  sh.status = codigo;
  if (codigo !== 0 && sh.opcoes.e && sh.condicional === 0 && !p.negar) throw new Saiu(codigo);
  return codigo;
}

function comLaco(corpo: () => void): 'quebrar' | 'continuar' | null {
  try {
    corpo();
    return null;
  } catch (e) {
    if (e instanceof Quebrou) {
      if (e.niveis > 1) throw new Quebrou(e.niveis - 1, e.continuar);
      return e.continuar ? 'continuar' : 'quebrar';
    }
    throw e;
  }
}

function executarCmd(sh: Shell, c: Cmd, fdsDeFora: Fds): number {
  contarPasso(sh);
  if (c.k === 'func') { sh.funcoes.set(c.nome, c.corpo); sh.status = 0; return 0; }
  if (c.k === 'simples') return executarSimples(sh, c, fdsDeFora);
  sh.linha = c.linha;
  let fds: Fds | null;
  try {
    fds = abrirRedirs(sh, c.redirs, fdsDeFora);
  } catch (e) {
    if (e instanceof FalhaDeExpansao) return falhaDeExpansao(sh, e);
    throw e;
  }
  if (!fds) { sh.status = 1; return 1; }
  const condicao = (l: Lista) => {
    sh.condicional++;
    try { return executarLista(sh, l, fds!); } finally { sh.condicional--; }
  };
  switch (c.k) {
    case 'if': {
      for (const r of c.ramos) {
        if (condicao(r.cond) === 0) return executarLista(sh, r.corpo, fds);
      }
      if (c.senao) return executarLista(sh, c.senao, fds);
      sh.status = 0;
      return 0;
    }
    case 'while': {
      let ultimo = 0;
      for (;;) {
        contarPasso(sh);
        const ok = condicao(c.cond) === 0;
        if (ok === c.ate) break;
        const r = comLaco(() => { ultimo = executarLista(sh, c.corpo, fds!); });
        if (r === 'quebrar') break;
      }
      sh.status = ultimo;
      return ultimo;
    }
    case 'for': {
      let itens: string[];
      try {
        itens = c.itens ? c.itens.flatMap(p => expandirPalavra(sh, p, fds!)) : [...sh.posicionais];
      } catch (e) {
        if (e instanceof FalhaDeExpansao) return falhaDeExpansao(sh, e);
        throw e;
      }
      let ultimo = 0;
      for (const v of itens) {
        contarPasso(sh);
        definirVar(sh, c.nome, v, fds);
        const r = comLaco(() => { ultimo = executarLista(sh, c.corpo, fds!); });
        if (r === 'quebrar') break;
      }
      sh.status = ultimo;
      return ultimo;
    }
    case 'forArit': {
      let ultimo = 0;
      const conta = (t: string) => aritmeticaComErro(sh, t, fds!);
      if (c.ini && conta(c.ini) === null) return 1;
      for (;;) {
        contarPasso(sh);
        if (c.cond) { const v = conta(c.cond); if (v === null) return 1; if (v === 0n) break; }
        const r = comLaco(() => { ultimo = executarLista(sh, c.corpo, fds!); });
        if (r === 'quebrar') break;
        if (c.passo && conta(c.passo) === null) return 1;
      }
      sh.status = ultimo;
      return ultimo;
    }
    case 'case': {
      const palavra = expandirTexto(sh, c.palavra, fds);
      let caiu = false;
      for (const item of c.itens) {
        const casou = caiu || item.padroes.some(p => { const pd = padraoDe(sh, p, fds!); return casaCuringa(palavra, pd.texto, pd.literal); });
        if (!casou) continue;
        executarLista(sh, item.corpo, fds);
        if (item.fim === ';;') return sh.status;
        caiu = item.fim === ';&';
      }
      if (!caiu) sh.status = 0;
      return sh.status;
    }
    case 'grupo': return executarLista(sh, c.corpo, fds);
    case 'sub': {
      const sub = filho(sh);
      let r: number;
      try { r = executarLista(sub, c.corpo, fds); } catch (e) { if (e instanceof Saiu) r = e.codigo; else throw e; }
      sh.status = r;
      return r;
    }
    case 'teste': {
      let r: number;
      try {
        sh.status = 0;
        r = avaliarTesteDuplo(sh, c.expr, fds) ? 0 : sh.status === 2 ? 2 : 1;
      } catch (e) {
        if (e instanceof ErroAritmetico) { fds[2].escrever(`${cabeca(sh)}${e.texto}\n`); r = 1; }
        else if (e instanceof FalhaDeExpansao) return falhaDeExpansao(sh, e);
        else throw e;
      }
      sh.status = r;
      return r;
    }
    case 'arit': {
      const v = aritmeticaComErro(sh, c.src, fds);
      const r = v === null ? 1 : v === 0n ? 1 : 0;
      sh.status = r;
      return r;
    }
  }
}

function aritmeticaComErro(sh: Shell, src: string, fds: Fds): bigint | null {
  try {
    return aritmetica(sh, src, fds);
  } catch (e) {
    if (e instanceof ErroAritmetico) { fds[2].escrever(`${cabeca(sh)}${e.texto}\n`); sh.status = 1; return null; }
    throw e;
  }
}

function falhaDeExpansao(sh: Shell, e: FalhaDeExpansao): number {
  sh.status = e.codigo;
  /* O shell que não é interativo sai no erro de expansão; o do terminal só desiste do comando. */
  if (sh.modo !== 'interativo') throw new Saiu(e.codigo);
  return e.codigo;
}

function executarSimples(sh: Shell, c: Extract<Cmd, { k: 'simples' }>, fdsDeFora: Fds): number {
  sh.linha = c.linha;
  let args: string[];
  let fds: Fds | null;
  try {
    args = c.palavras.flatMap(p => expandirPalavra(sh, p, fdsDeFora));
  } catch (e) {
    if (e instanceof FalhaDeExpansao) return falhaDeExpansao(sh, e);
    throw e;
  }
  const atribuir = (alvo: Shell, exportar: boolean) => {
    for (const a of c.atrib) {
      let valor: Valor;
      if (a.valor.raw.startsWith('(') && a.valor.raw.endsWith(')')) {
        const dentro = analisarTudo(`x ${a.valor.raw.slice(1, -1)}`).itens[0]?.ao.pipes[0].cmds[0];
        const palavras = dentro && dentro.k === 'simples' ? dentro.palavras.slice(1) : [];
        valor = palavras.flatMap(p => expandirPalavra(sh, p, fdsDeFora));
        if (a.mais) { const antes = acharVar(alvo, a.nome)?.v; valor = [...(Array.isArray(antes) ? antes : antes ? [antes] : []), ...valor]; }
      } else {
        const t = expandirTexto(sh, a.valor, fdsDeFora);
        if (a.indice) {
          const atual = acharVar(alvo, a.nome)?.v;
          const arr = Array.isArray(atual) ? [...atual] : atual !== undefined ? [atual] : [];
          arr[Number(aritmetica(sh, a.indice.raw, fdsDeFora))] = t;
          valor = arr;
        } else if (a.mais) {
          const antes = acharVar(alvo, a.nome)?.v;
          valor = Array.isArray(antes) ? [...antes, t] : (antes ?? '') + t;
        } else valor = t;
      }
      definirVar(alvo, a.nome, valor, fdsDeFora);
      if (exportar) { const v = acharVar(alvo, a.nome); if (v) v.exportada = true; }
    }
  };
  if (!args.length) {
    try {
      atribuir(sh, false);
    } catch (e) {
      if (e instanceof FalhaDeExpansao) return falhaDeExpansao(sh, e);
      throw e;
    }
    const f = abrirRedirs(sh, c.redirs, fdsDeFora);
    const codigo = f ? (c.palavras.some(p => p.partes.some(x => x.t === 'cmd')) || c.atrib.some(a => a.valor.partes.some(x => x.t === 'cmd')) ? sh.status : 0) : 1;
    sh.status = codigo;
    return codigo;
  }
  try {
    fds = abrirRedirs(sh, c.redirs, fdsDeFora);
  } catch (e) {
    if (e instanceof FalhaDeExpansao) return falhaDeExpansao(sh, e);
    throw e;
  }
  if (!fds) { sh.status = 1; return 1; }
  const [nome, ...resto] = args;
  /* A atribuição na frente do comando vale só para ele. Num programa de fora, ela vai
     no ambiente dele; num comando de dentro ou numa função, ela vale no shell enquanto
     ele roda e volta ao que era depois — senão o read de `IFS=, read a b` gravaria as
     variáveis num shell que já não existe. */
  if (!c.atrib.length) {
    const codigo = chamar(sh, nome, resto, fds);
    sh.status = codigo;
    return codigo;
  }
  const deDentro = sh.funcoes.has(nome) || nome in EMBUTIDOS || nome === 'source' || nome === '.';
  if (!deDentro) {
    const alvo = filho(sh);
    atribuir(alvo, true);
    const codigo = chamar(alvo, nome, resto, fds);
    sh.status = codigo;
    return codigo;
  }
  const antes = c.atrib.map(a => [a.nome, sh.vars.get(a.nome)] as const);
  atribuir(sh, false);
  try {
    const codigo = chamar(sh, nome, resto, fds);
    sh.status = codigo;
    return codigo;
  } finally {
    for (const [n, v] of antes) {
      if (v) sh.vars.set(n, v); else sh.vars.delete(n);
    }
  }
}

/** Roda um nome: função, comando de dentro, script ou utilitário. */
export function chamar(sh: Shell, nome: string, args: string[], fds: Fds): number {
  const f = sh.funcoes.get(nome);
  if (f && !nome.includes('/')) {
    const posAntes = sh.posicionais;
    sh.posicionais = args;
    sh.locais.push(new Map());
    sh.profundidade++;
    try {
      return executarCmd(sh, f, fds);
    } catch (e) {
      if (e instanceof Voltou) { sh.status = e.codigo; return e.codigo; }
      throw e;
    } finally {
      sh.locais.pop();
      sh.posicionais = posAntes;
      sh.profundidade--;
    }
  }
  if (nome === 'source' || nome === '.') {
    if (!args.length) { fds[2].escrever(`${cabeca(sh)}${nome}: filename argument required\n${nome}: usage: ${nome} filename [arguments]\n`); return 2; }
    const caminho = absoluto(sh.cwd, args[0]);
    const no = acharSh(sh.sis.disco, caminho);
    if (!no || no.tipo !== 'arquivo') { fds[2].escrever(`${cabeca(sh)}${args[0]}: No such file or directory\n`); return 1; }
    sh.profundidade++;
    try { return executarTexto(sh, no.conteudo ?? '', fds); }
    catch (e) { if (e instanceof Voltou) return e.codigo; throw e; }
    finally { sh.profundidade--; }
  }
  if (nome in EMBUTIDOS && !nome.includes('/')) {
    try {
      return EMBUTIDOS[nome](sh, args, fds);
    } catch (e) {
      if (e instanceof ErroAritmetico) { fds[2].escrever(`${cabeca(sh)}${e.texto}\n`); return 1; }
      throw e;
    }
  }
  if (nome.includes('/')) return rodarArquivo(sh, nome, args, fds);
  if (nome === 'bash' || nome === 'sh') return rodarBashFilho(sh, nome, args, fds);
  const ext = sh.externos?.[nome];
  if (ext) return ext(args, fds, sh);
  const u = UTILITARIOS[nome];
  if (u) {
    const ctx = { sis: sh.sis, cwd: sh.cwd, env: ambiente(sh), fds, executar: (n: string, a: string[], f: Fds) => chamar(filho(sh), n, a, f) };
    return u(args, ctx);
  }
  fds[2].escrever(`${cabeca(sh)}${nome}: ${sh.dash ? 'not found' : 'command not found'}\n`);
  return 127;
}

/** `bash script.sh` e `bash -c '...'`: um shell novo, que só herda o que foi exportado. */
function rodarBashFilho(sh: Shell, nome: string, args: string[], fds: Fds): number {
  if (args[0] === '-c') {
    const novo = novoShell(sh.sis, sh.cwd, 'c', args[2] ?? nome, args.slice(3), ambiente(sh));
    novo.passos = sh.passos;
    novo.externos = sh.externos;
    if (nome === 'sh' && sh.externos) novo.dash = true;
    return rodarProtegido(novo, args[1] ?? '', fds);
  }
  let i = 0;
  const opc: Partial<Opcoes> = {};
  while (args[i]?.startsWith('-')) { if (args[i].includes('e')) opc.e = true; if (args[i].includes('u')) opc.u = true; i++; }
  if (args[i] === undefined) { fds[2].escrever(`${cabeca(sh)}${nome}: [simulador] o bash interativo dentro do terminal não faz parte deste laboratório\n`); return 1; }
  const caminho = absoluto(sh.cwd, args[i]);
  const no = acharSh(sh.sis.disco, caminho);
  if (!no) { fds[2].escrever(`${nome}: ${args[i]}: No such file or directory\n`); return 127; }
  if (no.tipo === 'pasta') { fds[2].escrever(`${nome}: ${args[i]}: Is a directory\n`); return 126; }
  const novo = novoShell(sh.sis, sh.cwd, 'script', args[i], args.slice(i + 1), ambiente(sh));
  Object.assign(novo.opcoes, opc);
  novo.passos = sh.passos;
  novo.externos = sh.externos;
  return rodarProtegido(novo, no.conteudo ?? '', fds);
}

/** `./backup.sh`: precisa existir, precisa do bit de execução, e a primeira linha diz quem roda. */
function rodarArquivo(sh: Shell, nome: string, args: string[], fds: Fds): number {
  const caminho = absoluto(sh.cwd, nome);
  const no = acharSh(sh.sis.disco, caminho);
  if (!no) { fds[2].escrever(`${cabeca(sh)}${nome}: ${sh.dash ? 'not found' : ERRO[motivoDaFalta(sh.sis.disco, caminho)]}\n`); return 127; }
  if (no.tipo === 'pasta') { fds[2].escrever(`${cabeca(sh)}${nome}: Is a directory\n`); return 126; }
  if (!(no.modo & 0o100)) { fds[2].escrever(`${cabeca(sh)}${nome}: Permission denied\n`); return 126; }
  const texto = no.conteudo ?? '';
  const prim = texto.startsWith('#!') ? texto.slice(2, texto.indexOf('\n') < 0 ? undefined : texto.indexOf('\n')) : null;
  if (prim !== null) {
    const [interp, ...extra] = prim.replace(/^[ \t]+/, '').split(/[ \t]+/);
    /* A quebra de linha do Windows fica grudada no nome do interpretador, e ele não existe:
       o bash 5.2 diz só que o arquivo de que o script precisa não foi achado. */
    if (/\r/.test(interp) || extra.some(x => /\r/.test(x))) {
      fds[2].escrever(`${cabeca(sh)}${nome}: cannot execute: required file not found\n`);
      return 127;
    }
    const ehBash = ['/bin/bash', '/usr/bin/bash', '/bin/sh', '/usr/bin/sh'].includes(interp) || (interp === '/usr/bin/env' && ['bash', 'sh'].includes(extra[0]));
    if (!ehBash) {
      if (!['/usr/bin/env', '/usr/bin/python3', '/bin/python3'].includes(interp)) {
        fds[2].escrever(`${cabeca(sh)}${nome}: ${interp}: bad interpreter: No such file or directory\n`);
        return 126;
      }
      fds[2].escrever(`${cabeca(sh)}${nome}: [simulador] este laboratório só roda scripts de bash\n`);
      return 126;
    }
  }
  const novo = novoShell(sh.sis, sh.cwd, 'script', nome, args, ambiente(sh));
  novo.externos = sh.externos;
  novo.passos = sh.passos;
  return rodarProtegido(novo, texto, fds);
}

function rodarProtegido(sh: Shell, texto: string, fds: Fds): number {
  try {
    return executarTexto(sh, texto, fds);
  } catch (e) {
    if (e instanceof Saiu) return e.codigo;
    if (e instanceof Voltou) return e.codigo;
    if (e instanceof Quebrou) return 0;
    throw e;
  }
}

export { rodarProtegido, filho, padraoDe, regexPosix };
export type { NoSh };
export { percorrer };
