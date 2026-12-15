import { ExcecaoJava, LimiteDePassos, Executor } from './javaExecucao';
import type { Classe, Metodo } from './javaTipos';
import type { Analise } from './javaAnalisador';
import { NATIVOS, APOS_INICIAR, aplicar } from './javaNativos';
import { type Valor, Obj, texto } from './javaValores';
import { fecharBancos } from './javaJdbc';
import { hospedarJavalin } from './javalinSimulado';

/**
 * O JUnit 5.12.2 rodado pelo surefire 3.2.5: o que o `mvn test` faz com as
 * classes de `src/test/java`.
 *
 * ── Quem é teste ─────────────────────────────────────────────────────────
 * O surefire só olha as classes cujo nome termina em `Test`, `Tests` ou
 * `TestCase`, ou começa com `Test`; dentro delas, o JUnit roda os métodos com
 * `@Test`, cada um num objeto novo, com o `@BeforeEach` antes e o
 * `@AfterEach` depois.
 *
 * ── A ordem é a do JUnit, e não a do arquivo ─────────────────────────────
 * O padrão do JUnit 5 é "determinístico, mas de propósito não óbvio": os
 * métodos em ordem do `hashCode` do nome. É por isso que o relatório pode
 * listar o terceiro teste do arquivo antes do primeiro. O resumo do fim, esse,
 * vem em ordem alfabética, como o surefire o escreve.
 *
 * ── Falha e erro são coisas diferentes ───────────────────────────────────
 * A asserção que não confere lança `AssertionFailedError` — é *Failure*. Uma
 * exceção qualquer que escapa do teste — o `NullPointerException` — é
 * *Error*. O surefire conta os dois separados, e a lição de testes mostra a
 * diferença.
 */

export interface ResultadoDeUmTeste {
  classe: string;
  metodo: string;
  tipo: 'passou' | 'falhou' | 'erro';
  /** A exceção, como o surefire a escreve na seção do relatório. */
  rastro?: string;
  /** A linha do resumo: `ValidarTest.falha:15 expected: <3> but was: <2>`. */
  resumo?: string;
}

export interface ResultadoDosTestes {
  porClasse: { classe: string; testes: ResultadoDeUmTeste[] }[];
  /** O que os testes escreveram com `System.out`. */
  saida: string;
  limiteDePassos: boolean;
}

const A = 'org.junit.jupiter.api.Assertions';
const reg = (chave: string, f: (ex: Executor, eu: Valor, args: Valor[]) => Valor) => { NATIVOS[chave] = f; };

function falhar(ex: Executor, mensagem: string | null, padrao: string): never {
  const t = mensagem === null ? padrao : `${mensagem} ==> ${padrao}`;
  return ex.lancar('org.opentest4j.AssertionFailedError', t);
}
const msg = (v: Valor | undefined): string | null => (v === undefined || v === null ? null : texto(v as string));
const mostrar = (ex: Executor, v: Valor) => (v === null ? 'null' : ex.paraTexto(v));

reg(`${A}.assertTrue(boolean)`, (ex, _, [c]) => { if (c !== true) falhar(ex, null, 'expected: <true> but was: <false>'); return null; });
reg(`${A}.assertTrue(boolean,String)`, (ex, _, [c, m]) => { if (c !== true) falhar(ex, msg(m), 'expected: <true> but was: <false>'); return null; });
reg(`${A}.assertFalse(boolean)`, (ex, _, [c]) => { if (c !== false) falhar(ex, null, 'expected: <false> but was: <true>'); return null; });
reg(`${A}.assertFalse(boolean,String)`, (ex, _, [c, m]) => { if (c !== false) falhar(ex, msg(m), 'expected: <false> but was: <true>'); return null; });
const iguaisPrim = (ex: Executor, a: Valor, b: Valor, m: Valor | undefined, escrever: (v: Valor) => string) => {
  if (a !== b && !(typeof a === 'number' && typeof b === 'number' && Number.isNaN(a) && Number.isNaN(b))) {
    falhar(ex, msg(m), `expected: <${escrever(a)}> but was: <${escrever(b)}>`);
  }
  return null;
};
reg(`${A}.assertEquals(int,int)`, (ex, _, [a, b]) => iguaisPrim(ex, a, b, undefined, String));
reg(`${A}.assertEquals(int,int,String)`, (ex, _, [a, b, m]) => iguaisPrim(ex, a, b, m, String));
reg(`${A}.assertEquals(long,long)`, (ex, _, [a, b]) => iguaisPrim(ex, a, b, undefined, String));
reg(`${A}.assertEquals(double,double)`, (ex, _, [a, b]) => iguaisPrim(ex, a, b, undefined, v => ex.paraTexto(v)));
const iguaisObj = (ex: Executor, a: Valor, b: Valor, m: Valor | undefined) => {
  const iguais = a === null ? b === null : b !== null && ex.iguais(a, b);
  if (!iguais) falhar(ex, msg(m), `expected: <${mostrar(ex, a)}> but was: <${mostrar(ex, b)}>`);
  return null;
};
reg(`${A}.assertEquals(Object,Object)`, (ex, _, [a, b]) => iguaisObj(ex, a, b, undefined));
reg(`${A}.assertEquals(Object,Object,String)`, (ex, _, [a, b, m]) => iguaisObj(ex, a, b, m));
reg(`${A}.assertNotEquals(Object,Object)`, (ex, _, [a, b]) => {
  const iguais = a === null ? b === null : b !== null && ex.iguais(a, b);
  if (iguais) falhar(ex, null, `expected: not equal but was: <${mostrar(ex, b)}>`);
  return null;
});
reg(`${A}.assertNull(Object)`, (ex, _, [v]) => { if (v !== null) falhar(ex, null, `expected: <null> but was: <${mostrar(ex, v)}>`); return null; });
reg(`${A}.assertNull(Object,String)`, (ex, _, [v, m]) => { if (v !== null) falhar(ex, msg(m), `expected: <null> but was: <${mostrar(ex, v)}>`); return null; });
reg(`${A}.assertNotNull(Object)`, (ex, _, [v]) => { if (v === null) falhar(ex, null, 'expected: not <null>'); return null; });
reg(`${A}.assertNotNull(Object,String)`, (ex, _, [v, m]) => { if (v === null) falhar(ex, msg(m), 'expected: not <null>'); return null; });
reg(`${A}.fail(String)`, (ex, _, [m]) => ex.lancar('org.opentest4j.AssertionFailedError', msg(m)));
reg(`${A}.assertThrows(Class,Executable)`, (ex, _, [c, f]) => {
  const esperada = (c as Obj).nativo.classe as Classe;
  const pilha = ex.pilha.length;
  try {
    aplicar(ex, f, 'org.junit.jupiter.api.function.Executable', 'execute', []);
  } catch (e) {
    if (!(e instanceof ExcecaoJava)) throw e;
    ex.pilha.length = pilha;
    for (let k: Classe | null = e.obj.classe; k; k = k.mae?.k === 'classe' ? k.mae.c : null) if (k === esperada) return e.obj;
    return falhar(ex, null, `Unexpected exception type thrown, expected: <${esperada.binario}> but was: <${e.obj.classe.binario}>`);
  }
  return falhar(ex, null, `Expected ${esperada.binario} to be thrown, but nothing was thrown.`);
});

/* ── Achar e rodar ───────────────────────────────────────────────────── */

const ehClasseDeTeste = (nome: string) => /^Test|(Test|Tests|TestCase)$/.test(nome);
const anotado = (m: Metodo, nome: string) => !!(m.decl as { anotacoes?: { nome: string }[] } | null)?.anotacoes?.some(a => a.nome === nome || a.nome.endsWith(`.${nome}`));

/** A ordem padrão do JUnit 5: pelo `hashCode` do nome, e o nome por último para desempatar. */
function hashJava(s: string): number {
  let h = 0;
  for (const ch of s) h = (Math.imul(h, 31) + ch.charCodeAt(0)) | 0;
  return h;
}

export interface OpcoesDosTestes {
  /** As classes que vieram de `src/test/java`, pelo nome binário. */
  classesDeTeste: string[];
  arquivos?: Map<string, string>;
  bancos?: Record<string, Uint8Array>;
  pastas?: string[];
  env?: Record<string, string>;
  limiteDePassos?: number;
  raiz?: string;
}

export function rodarTestesJUnit(analise: Analise, opcoes: OpcoesDosTestes): ResultadoDosTestes {
  const ex = new Executor(analise, { arquivos: opcoes.arquivos, bancos: opcoes.bancos, pastas: opcoes.pastas, env: opcoes.env, raiz: opcoes.raiz, limiteDePassos: opcoes.limiteDePassos });
  ex.aoIniciar = c => APOS_INICIAR[c.qualificado]?.(ex);
  hospedarJavalin(ex, { threadPrincipal: 'main', slf4j: true, jackson: true, agora: () => Date.now() });
  const porClasse: ResultadoDosTestes['porClasse'] = [];
  let limiteDePassos = false;
  const classes = analise.doUsuario
    .filter(c => opcoes.classesDeTeste.includes(c.binario) && ehClasseDeTeste(c.nome) && c.metodos.some(m => anotado(m, 'Test')))
    .sort((a, b) => (a.binario < b.binario ? -1 : 1));
  try {
    for (const c of classes) {
      const testes = c.metodos.filter(m => anotado(m, 'Test') && !m.mods.has('static'))
        .sort((a, b) => (hashJava(a.nome) - hashJava(b.nome)) || (a.nome < b.nome ? -1 : 1));
      const antes = c.metodos.filter(m => anotado(m, 'BeforeEach'));
      const depois = c.metodos.filter(m => anotado(m, 'AfterEach'));
      const resultados: ResultadoDeUmTeste[] = [];
      for (const t of testes) {
        const pilha = ex.pilha.length;
        ex.passos = 0;
        try {
          ex.iniciar(c);
          const o = ex.novo(c, null, [], null, null);
          for (const b of antes) ex.invocar(b, o, []);
          ex.invocar(t, o, []);
          for (const d of depois) ex.invocar(d, o, []);
          resultados.push({ classe: c.binario, metodo: t.nome, tipo: 'passou' });
        } catch (e) {
          ex.pilha.length = pilha;
          if (!(e instanceof ExcecaoJava)) throw e;
          resultados.push(relatar(ex, c, t, e.obj));
        }
      }
      porClasse.push({ classe: c.binario, testes: resultados });
    }
  } catch (e) {
    if (e instanceof LimiteDePassos) limiteDePassos = true;
    else throw e;
  } finally {
    fecharBancos(ex);
  }
  return { porClasse, saida: ex.saida + ex.erro, limiteDePassos };
}

function relatar(ex: Executor, c: Classe, t: Metodo, obj: Obj): ResultadoDeUmTeste {
  let ehFalha = false;
  for (let k: Classe | null = obj.classe; k; k = k.mae?.k === 'classe' ? k.mae.c : null) if (k.qualificado === 'java.lang.AssertionError') ehFalha = true;
  const rastro = ex.textoDoRastro(obj);
  const linhas: { classe: string; metodo: string; linha: number }[] = obj.nativo?.rastro ?? [];
  const daqui = linhas.find(l => l.classe === c.binario && l.metodo === t.nome);
  const m = ex.campo(obj, 'java.lang.Throwable', 'detailMessage');
  const mensagem = m === null ? '' : ex.paraTexto(m);
  const nomeCurto = `${c.nome}.${t.nome}${daqui ? `:${daqui.linha}` : ''}`;
  const resumo = ehFalha ? `${nomeCurto} ${mensagem}` : `${nomeCurto} ${obj.classe.nome.replace(/Exception$/, '')}${mensagem ? ` ${mensagem}` : ''}`;
  return { classe: c.binario, metodo: t.nome, tipo: ehFalha ? 'falhou' : 'erro', rastro, resumo };
}
