import { citar, inspecionar } from './inspecionar';

/**
 * O `node:assert` do Node simulado — o que os testes da CC-BE006 usam.
 *
 * A mensagem de uma asserção que falha é o que a pessoa lê para saber o que
 * consertar, e por isso ela segue a do Node 22, caso a caso, conferida em
 * `testesNoNode.test.ts`: a forma curta `1 !== 2` quando os dois valores
 * cabem em doze caracteres, a forma com `+ actual - expected` quando não
 * cabem, a seta embaixo da primeira letra diferente quando os dois são texto,
 * e a diferença linha a linha quando são objetos.
 *
 * O que fica de fora: as linhas puladas do Node quando a diferença é muito
 * longa, e as asserções que a vereda não usa. Uma que não exista aqui estoura
 * dizendo que não existe, como todo o resto do simulado.
 */

export class AssertionError extends Error {
  code = 'ERR_ASSERTION';
  generatedMessage: boolean;
  actual: unknown;
  expected: unknown;
  operator: string;
  constructor(o: { message: string; actual?: unknown; expected?: unknown; operator: string; generatedMessage?: boolean }) {
    super(o.message);
    this.name = 'AssertionError';
    this.actual = o.actual;
    this.expected = o.expected;
    this.operator = o.operator;
    this.generatedMessage = o.generatedMessage ?? true;
  }
}

/* ── A escrita em várias linhas, que a diferença compara ───────────────── */

const NOME_SIMPLES = /^[a-zA-Z_$][a-zA-Z_$0-9]*$/;

/** Como o Node escreve o valor numa mensagem de diferença: um item por linha, chaves em ordem. */
function emLinhas(v: unknown): string[] {
  if (typeof v === 'string') return [citar(v)];
  if (v === null || typeof v !== 'object') return [inspecionar(v)];
  if (Array.isArray(v)) {
    if (v.length === 0) return ['[]'];
    const partes = v.map(emLinhas);
    return ['[', ...partes.flatMap((p, i) => virgula(p, i < partes.length - 1).map(l => `  ${l}`)), ']'];
  }
  if (v instanceof Date) return [inspecionar(v)];
  const chaves = Object.keys(v).sort();
  if (chaves.length === 0) return ['{}'];
  const partes = chaves.map(k => {
    const filho = emLinhas((v as Record<string, unknown>)[k]);
    const nome = NOME_SIMPLES.test(k) ? k : citar(k);
    return [`${nome}: ${filho[0]}`, ...filho.slice(1)];
  });
  return ['{', ...partes.flatMap((p, i) => virgula(p, i < partes.length - 1).map(l => `  ${l}`)), '}'];
}

const virgula = (linhas: string[], poe: boolean) => (poe ? [...linhas.slice(0, -1), `${linhas[linhas.length - 1]},`] : linhas);

/** A diferença linha a linha: a vírgula do fim não conta, porque o último item não a tem. */
function diferenca(atual: string[], esperado: string[]): string[] {
  const igual = (a: string, b: string) => a.replace(/,$/, '') === b.replace(/,$/, '');
  const n = atual.length, m = esperado.length;
  const t: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      t[i][j] = igual(atual[i], esperado[j]) ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
    }
  }
  const fora: string[] = [];
  let mais: string[] = [], menos: string[] = [];
  /* Cada pedaço que mudou sai inteiro do lado do atual primeiro, e depois o do esperado. */
  const fechar = () => { fora.push(...mais, ...menos); mais = []; menos = []; };
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && igual(atual[i], esperado[j])) { fechar(); fora.push(`  ${atual[i]}`); i++; j++; }
    else if (j >= m || (i < n && t[i + 1][j] >= t[i][j + 1])) mais.push(`+ ${atual[i++]}`);
    else menos.push(`- ${esperado[j++]}`);
  }
  fechar();
  return fora;
}

const CURTO = 12;

/** A mensagem de `strictEqual` e de `deepStrictEqual` quando os valores divergem. */
function mensagemDeDiferenca(atual: unknown, esperado: unknown, titulo: string): string {
  const a = emLinhas(atual), e = emLinhas(esperado);
  const simples = (x: unknown) => x === null || typeof x !== 'object';
  if (a.length === 1 && e.length === 1 && simples(atual) && simples(esperado) && a[0].length + e[0].length <= CURTO) {
    return `${titulo}\n\n${a[0]} !== ${e[0]}\n`;
  }
  let corpo = diferenca(a, e).join('\n');
  if (typeof atual === 'string' && typeof esperado === 'string' && a.length === 1 && e.length === 1) {
    let k = 0;
    while (k < a[0].length && a[0][k] === e[0][k]) k++;
    corpo += `\n${' '.repeat(k + 2)}^`;
  }
  return `${titulo}\n+ actual - expected\n\n${corpo}\n`;
}

/* ── A igualdade ───────────────────────────────────────────────────────── */

function profundo(a: unknown, b: unknown, estrito: boolean): boolean {
  if (estrito ? Object.is(a, b) : a == b || Object.is(a, b)) return true;  
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (estrito && Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every(k => Object.prototype.hasOwnProperty.call(b, k)
    && profundo((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], estrito));
}

/* ── O módulo ─────────────────────────────────────────────────────────── */

/**
 * O `assert`. `trecho` lê o código da chamada, que é o que o `assert.ok`
 * escreve na mensagem — "The expression evaluated to a falsy value:
 * assert.ok(resposta.ok)" diz qual das asserções falhou.
 */
export function criarAssert(trecho: (pilha: string | undefined) => string | null) {
  const falhar = (o: ConstructorParameters<typeof AssertionError>[0], mensagem?: unknown): never => {
    if (mensagem instanceof Error) throw mensagem;
    if (typeof mensagem === 'string') {
      const sufixo = o.operator === 'strictEqual' || o.operator === 'deepStrictEqual'
        ? o.message.slice(o.message.indexOf('\n')) : '';
      throw new AssertionError({ ...o, message: `${mensagem}${sufixo}`, generatedMessage: false });
    }
    throw new AssertionError(o);
  };

  const ok = (valor: unknown, mensagem?: unknown) => {
    if (valor) return;
    if (mensagem !== undefined) falhar({ message: '', actual: valor, expected: true, operator: '==' }, mensagem);
    const codigo = trecho(new Error().stack) ?? 'assert.ok(...)';
    falhar({ message: `The expression evaluated to a falsy value:\n\n  ${codigo}\n`, actual: valor, expected: true, operator: '==' });
  };

  const assert = Object.assign((v: unknown, m?: unknown) => ok(v, m), {
    ok,
    AssertionError,
    equal: (a: unknown, b: unknown, m?: unknown) => {
       
      if (!(a == b || (Number.isNaN(a) && Number.isNaN(b)))) falhar({ message: `${inspecionar(a)} == ${inspecionar(b)}`, actual: a, expected: b, operator: '==' }, m);
    },
    notEqual: (a: unknown, b: unknown, m?: unknown) => {
       
      if (a == b) falhar({ message: `${inspecionar(a)} != ${inspecionar(b)}`, actual: a, expected: b, operator: '!=' }, m);
    },
    strictEqual: (a: unknown, b: unknown, m?: unknown) => {
      if (Object.is(a, b)) return;
      const mesma = typeof a === 'object' && a !== null && typeof b === 'object' && b !== null && profundo(a, b, true);
      const message = mesma
        ? `Values have same structure but are not reference-equal:\n\n${emLinhas(a).join('\n')}\n`
        : mensagemDeDiferenca(a, b, 'Expected values to be strictly equal:');
      falhar({ message, actual: a, expected: b, operator: 'strictEqual' }, m);
    },
    notStrictEqual: (a: unknown, b: unknown, m?: unknown) => {
      if (Object.is(a, b)) falhar({ message: `Expected "actual" to be strictly unequal to: ${inspecionar(b)}`, actual: a, expected: b, operator: 'notStrictEqual' }, m);
    },
    deepStrictEqual: (a: unknown, b: unknown, m?: unknown) => {
      if (!profundo(a, b, true)) falhar({ message: mensagemDeDiferenca(a, b, 'Expected values to be strictly deep-equal:'), actual: a, expected: b, operator: 'deepStrictEqual' }, m);
    },
    deepEqual: (a: unknown, b: unknown, m?: unknown) => {
      if (!profundo(a, b, false)) {
        falhar({
          message: `Expected values to be loosely deep-equal:\n\n${emLinhas(a).join('\n')}\n\nshould loosely deep-equal\n\n${emLinhas(b).join('\n')}`,
          actual: a, expected: b, operator: 'deepEqual',
        }, m);
      }
    },
    notDeepStrictEqual: (a: unknown, b: unknown, m?: unknown) => {
      if (profundo(a, b, true)) falhar({ message: `Expected "actual" not to be strictly deep-equal to:\n\n${emLinhas(b).join('\n')}\n`, actual: a, expected: b, operator: 'notDeepStrictEqual' }, m);
    },
    match: (s: unknown, re: RegExp, m?: unknown) => {
      if (typeof s !== 'string' || !re.test(s)) {
        falhar({ message: `The input did not match the regular expression ${String(re)}. Input:\n\n${inspecionar(s)}\n`, actual: s, expected: re, operator: 'match' }, m);
      }
    },
    fail: (m?: unknown) => falhar({ message: typeof m === 'string' ? m : 'Failed', operator: 'fail' }, m instanceof Error ? m : undefined),
    throws: (f: () => unknown, esperado?: unknown, m?: unknown) => {
      let lancou = false, erro: unknown;
      try { f(); } catch (e) { lancou = true; erro = e; }
      if (!lancou) falhar({ message: `Missing expected exception${typeof esperado === 'string' ? `: ${esperado}` : '.'}`, operator: 'throws' }, typeof esperado === 'string' ? undefined : m);
      conferirLancado(erro, esperado, m);
    },
    doesNotThrow: (f: () => unknown, m?: unknown) => {
      try { f(); } catch (e) {
        falhar({ message: `Got unwanted exception.\nActual message: "${(e as Error)?.message}"`, actual: e, operator: 'doesNotThrow' }, m);
      }
    },
    rejects: async (p: unknown, esperado?: unknown, m?: unknown) => {
      let rejeitou = false, erro: unknown;
      try { await (typeof p === 'function' ? (p as () => unknown)() : p); } catch (e) { rejeitou = true; erro = e; }
      if (!rejeitou) falhar({ message: 'Missing expected rejection.', operator: 'rejects' }, m);
      conferirLancado(erro, esperado, m);
    },
  });

  function conferirLancado(erro: unknown, esperado: unknown, m?: unknown) {
    if (esperado instanceof RegExp) {
      const texto = String(erro);
      if (!esperado.test(texto)) {
        falhar({ message: `The input did not match the regular expression ${String(esperado)}. Input:\n\n${inspecionar(texto)}\n`, actual: erro, expected: esperado, operator: 'throws' }, m);
      }
    } else if (typeof esperado === 'function' && esperado.prototype !== undefined && erro instanceof (esperado as new () => unknown)) {
      /* A classe certa. */
    } else if (typeof esperado === 'object' && esperado !== null) {
      for (const [k, v] of Object.entries(esperado)) {
        const atual = (erro as Record<string, unknown>)?.[k];
        if (!(v instanceof RegExp ? typeof atual === 'string' && v.test(atual) : profundo(atual, v, true))) {
          falhar({ message: mensagemDeDiferenca(atual, v, 'Expected values to be strictly deep-equal:'), actual: erro, expected: esperado, operator: 'throws' }, m);
        }
      }
    }
  }

  return Object.assign(assert, { strict: assert });
}
