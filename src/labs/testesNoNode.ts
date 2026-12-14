import { formatarLinha, inspecionar } from './inspecionar';

/**
 * O `node:test` do Node simulado, e o `node --test` que roda os arquivos.
 *
 * O requisito 4.4 da CC-BE006 pede três testes automatizados que passem, e o
 * teste de quem escolheu Node é o que o próprio Node traz desde a versão 18:
 * `test`, `describe` e `it` do `node:test`, as asserções do `node:assert`, e
 * o `node --test` (ou o `npm test`) que acha os arquivos e escreve o
 * resultado. Nenhum pacote a instalar, que é a razão de ser este.
 *
 * ── O que se escreve é o do repórter `spec` do Node 22 ───────────────────
 * É o que o terminal mostra quando é um terminal: ✔ e ✖ por teste, ▶ no
 * começo de um `describe`, o resumo com ℹ, e embaixo, de novo, cada teste que
 * falhou com o lugar dele e o erro. `testesNoNode.test.ts` compara com o
 * `node --test --test-reporter=spec` de verdade, linha a linha, tirando o
 * que muda de máquina para máquina: as durações e o rastro de dentro do Node.
 *
 * ── Um processo por arquivo, como no Node ────────────────────────────────
 * Cada arquivo de teste roda num processo do Node simulado só dele, com a
 * mesma pasta: o servidor que um arquivo sobe não existe no seguinte. O
 * processo que não termina — um servidor que o teste subiu e não fechou — no
 * Node de verdade deixa o `node --test` esperando para sempre; aqui o
 * arquivo é encerrado e o terminal diz por quê, com `[simulador]` na frente,
 * porque não foi o Node quem disse.
 */

export interface LugarNoPrograma { arquivo: string; linha: number; coluna: number }

interface No {
  nome: string;
  tipo: 'test' | 'suite';
  fn?: (...a: unknown[]) => unknown;
  filhos: No[];
  antes: (() => unknown)[];
  depois: (() => unknown)[];
  antesDeCada: (() => unknown)[];
  depoisDeCada: (() => unknown)[];
  lugar: LugarNoPrograma | null;
  pulado: boolean;
  /* O resultado, depois de rodar. */
  estado?: 'ok' | 'falhou' | 'cancelado' | 'pulado';
  erro?: unknown;
  ms?: number;
}

const novo = (nome: string, tipo: No['tipo'], lugar: LugarNoPrograma | null, fn?: No['fn'], pulado = false): No => ({
  nome, tipo, fn, filhos: [], antes: [], depois: [], antesDeCada: [], depoisDeCada: [], lugar, pulado,
});

const PENDENTE = 'Promise resolution is still pending but the event loop has already resolved';

/** O `node:test` de um processo: o que o arquivo registra, e quem roda. */
export function criarNodeTest(dep: {
  /** O lugar do programa que chamou, no rastro de agora. */
  lugar(pilha: string | undefined): LugarNoPrograma | null;
  /** Agenda para a volta seguinte do laço, como o `setImmediate`. */
  depois(fn: () => void): void;
}) {
  const raiz = novo('', 'suite', null);
  let atual = raiz;
  let comecou = false;
  let terminou = false;

  const registrar = (tipo: No['tipo'], pulado: boolean) => (a: unknown, b?: unknown, c?: unknown) => {
    const nome = typeof a === 'string' ? a : typeof a === 'function' ? (a as { name: string }).name || '<anonymous>' : '<anonymous>';
    const fn = [a, b, c].find(x => typeof x === 'function') as No['fn'];
    const opcoes = [b, c].find(x => x && typeof x === 'object') as { skip?: unknown; todo?: unknown } | undefined;
    const n = novo(nome, tipo, dep.lugar(new Error().stack), fn, pulado || !!opcoes?.skip);
    atual.filhos.push(n);
    if (tipo === 'suite' && fn) {
      /* O corpo de um describe roda na hora: é ele que registra os its. */
      const antes = atual;
      atual = n;
      try { fn(); } finally { atual = antes; }
    }
    if (!comecou) {
      comecou = true;
      dep.depois(() => { void rodarTudo(); });
    }
    return Promise.resolve();
  };

  const gancho = (qual: 'antes' | 'depois' | 'antesDeCada' | 'depoisDeCada') => (fn: () => unknown) => { atual[qual].push(fn); };

  async function rodarGanchos(lista: (() => unknown)[]) {
    for (const g of lista) await g();
  }

  async function rodar(n: No, ancestrais: No[]): Promise<void> {
    const t0 = performance.now();
    if (n.pulado) { n.estado = 'pulado'; n.ms = 0; return; }
    if (n.tipo === 'suite') {
      try {
        await rodarGanchos(n.antes);
        for (const f of n.filhos) await rodar(f, [...ancestrais, n]);
        await rodarGanchos(n.depois);
        n.estado = n.filhos.some(f => f.estado === 'falhou' || f.estado === 'cancelado') ? 'falhou' : 'ok';
      } catch (e) {
        n.estado = 'falhou';
        n.erro = e;
      }
      n.ms = performance.now() - t0;
      return;
    }
    const cadeia = [...ancestrais, n];
    try {
      for (const a of cadeia) await rodarGanchos(a.antesDeCada);
      const contexto = {
        name: n.nome,
        test: (a: unknown, b?: unknown, c?: unknown) => {
          const nome = typeof a === 'string' ? a : '<anonymous>';
          const fn = [a, b, c].find(x => typeof x === 'function') as No['fn'];
          const sub = novo(nome, 'test', dep.lugar(new Error().stack), fn);
          n.filhos.push(sub);
          return rodar(sub, cadeia);
        },
        diagnostic: () => {},
        skip: () => {},
        todo: () => {},
        assert: undefined,
      };
      await n.fn?.(contexto);
      for (const a of [...cadeia].reverse()) await rodarGanchos(a.depoisDeCada);
      n.estado = n.filhos.some(f => f.estado === 'falhou') ? 'falhou' : 'ok';
    } catch (e) {
      n.estado = 'falhou';
      n.erro = e;
    }
    n.ms = performance.now() - t0;
  }

  /* Os ganchos do topo do arquivo valem para o arquivo inteiro, como os de um describe. */
  async function rodarTudo() {
    try {
      await rodarGanchos(raiz.antes);
      for (const f of raiz.filhos) await rodar(f, [raiz]);
      await rodarGanchos(raiz.depois);
    } catch (e) {
      for (const f of raiz.filhos) if (!f.estado) { f.estado = 'falhou'; f.erro = e; f.ms = 0; }
    }
    terminou = true;
  }

  /** O que sobrou sem resposta quando o laço de eventos parou: o Node os dá por cancelados. */
  const fecharPendentes = (n: No) => {
    if (!n.estado && n !== raiz) { n.estado = n.tipo === 'suite' ? 'falhou' : 'cancelado'; n.erro = PENDENTE; n.ms = n.ms ?? 0; }
    n.filhos.forEach(fecharPendentes);
  };

  const test = Object.assign(registrar('test', false), {
    skip: registrar('test', true),
    todo: registrar('test', true),
    only: registrar('test', false),
  });
  const describe = Object.assign(registrar('suite', false), { skip: registrar('suite', true), only: registrar('suite', false) });
  const modulo = Object.assign(test, {
    test, it: test, describe, suite: describe,
    before: gancho('antes'), after: gancho('depois'),
    beforeEach: gancho('antesDeCada'), afterEach: gancho('depoisDeCada'),
    default: test,
  });

  return {
    modulo,
    terminou: () => terminou,
    /** A árvore do arquivo, já com o resultado de cada teste. */
    resultado: (): No => { if (!terminou) fecharPendentes(raiz); return raiz; },
  };
}

export type ArvoreDeTestes = ReturnType<ReturnType<typeof criarNodeTest>['resultado']>;

/* ── Os arquivos que o node --test acha ─────────────────────────────────── */

/** Os padrões do Node 22, na ordem em que ele os roda: a do nome. */
export function arquivosDeTeste(nomes: string[]): string[] {
  const ext = String.raw`\.(?:c|m)?js$`;
  const padroes = [
    new RegExp(String.raw`(?:^|/)[^/]+\.test${ext}`),
    new RegExp(String.raw`(?:^|/)[^/]+[-_]test${ext}`),
    new RegExp(String.raw`(?:^|/)test-[^/]+${ext}`),
    new RegExp(String.raw`(?:^|/)test${ext}`),
    new RegExp(String.raw`(?:^|/)test/.+${ext}`),
  ];
  return nomes.filter(n => !n.startsWith('node_modules/') && padroes.some(p => p.test(n))).sort();
}

/* ── O que o repórter spec escreve ──────────────────────────────────────── */

export interface Contagem { tests: number; suites: number; pass: number; fail: number; cancelled: number; skipped: number; todo: number }

export const contagemVazia = (): Contagem => ({ tests: 0, suites: 0, pass: 0, fail: 0, cancelled: 0, skipped: 0, todo: 0 });

const dur = (ms: number | undefined) => `(${(ms ?? 0).toFixed(6).replace(/\.?0+$/, '') || '0'}ms)`;

/** Um teste que falhou, para o bloco do fim. */
export interface Falha { lugar: LugarNoPrograma | null; nome: string; ms: number; erro: unknown; arquivo: string }

/** As linhas de uma árvore, e o que ela conta. */
export function escreverArvore(raiz: ArvoreDeTestes, arquivo: string, contagem: Contagem, falhas: Falha[]): string[] {
  const linhas: string[] = [];
  const andar = (n: ArvoreDeTestes, nivel: number) => {
    const recuo = '  '.repeat(nivel);
    if (n.tipo === 'suite') {
      contagem.suites++;
      linhas.push(`${recuo}▶ ${n.nome}`);
      for (const f of n.filhos) andar(f, nivel + 1);
      linhas.push(`${recuo}${n.estado === 'ok' || n.estado === 'pulado' ? '✔' : '✖'} ${n.nome} ${dur(n.ms)}`);
      if (n.erro !== undefined && n.estado === 'falhou' && !n.filhos.some(f => f.estado === 'falhou' || f.estado === 'cancelado')) {
        falhas.push({ lugar: n.lugar, nome: n.nome, ms: n.ms ?? 0, erro: n.erro, arquivo });
      }
      return;
    }
    if (n.filhos.length > 0) {
      linhas.push(`${recuo}▶ ${n.nome}`);
      for (const f of n.filhos) andar(f, nivel + 1);
    }
    contagem.tests++;
    if (n.estado === 'pulado') { contagem.skipped++; linhas.push(`${recuo}﹣ ${n.nome} ${dur(n.ms)} # SKIP`); return; }
    if (n.estado === 'ok') { contagem.pass++; linhas.push(`${recuo}✔ ${n.nome} ${dur(n.ms)}`); return; }
    if (n.estado === 'cancelado') contagem.cancelled++;
    else contagem.fail++;
    linhas.push(`${recuo}✖ ${n.nome} ${dur(n.ms)}`);
    if (n.erro !== undefined && !n.filhos.some(f => f.estado === 'falhou')) falhas.push({ lugar: n.lugar, nome: n.nome, ms: n.ms ?? 0, erro: n.erro, arquivo });
  };
  for (const f of raiz.filhos) andar(f, 0);
  return linhas;
}

/** O erro de um teste, como o repórter o escreve embaixo do nome: recuado em dois. */
export function escreverErro(erro: unknown, pilhaDoPrograma: (e: unknown) => string): string[] {
  if (typeof erro === 'string') return [`  ${inspecionar(erro)}`];
  if (!(erro instanceof Error)) return [`  ${formatarLinha([erro])}`];
  const e = erro as Error & { code?: string };
  const nome = e.code ? `${e.name} [${e.code}]` : e.name;
  const pilha = pilhaDoPrograma(erro).split('\n').slice(1).filter(l => l.trim().startsWith('at '));
  const corpo = `${nome}: ${e.message}`.split('\n');
  return [...corpo, ...pilha.map(l => `    ${l.trim()}`)].map(l => (l ? `  ${l}` : '  '));
}
