import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * Os mesmos programas no Kotlin de verdade, para as travas compararem.
 *
 * Só existe para os testes, como o `dartDeVerdade.ts`. No CI o `ci.yml`
 * instala o `kotlinc` numa versão fixa e liga `EXIGE_KOTLIN`, e aí a
 * conferência é obrigatória: `kotlinDisponivel` reprova quando a variável
 * está ligada e o compilador não está. Fora do CI ele usa o `kotlinc` do
 * PATH, ou o compilador que vem dentro do Gradle, se houver um na máquina —
 * o mesmo 2.0.21.
 *
 * O `kotlinc` leva quatro segundos para acordar, e são dezenas de casos.
 * Então todos compilam **numa chamada só**, cada um no seu pacote: o
 * `package casoN;` vai na primeira linha, colado ao que já estava nela, para
 * os números de linha das mensagens continuarem os do caso. A coluna da
 * primeira linha e o nome do pacote nas mensagens são desfeitos depois.
 */

const VERSAO = '2.0.21';

type Comando = { java: true; cp: string } | { java: false };
let comando: Comando | null | undefined;

function acharCompilador(): Comando | null {
  if (comando !== undefined) return comando;
  /* `kotlinc -version` escreve a versão e sai com 2 mesmo assim: confere-se o que ele escreveu. */
  const r = spawnSync('kotlinc', ['-version'], { encoding: 'utf8', timeout: 60000 });
  if (!r.error && `${r.stdout}${r.stderr}`.includes(`kotlinc-jvm ${VERSAO}`)) {
    comando = { java: false };
    return comando;
  }
  const dirs = ['/opt'].flatMap(d => existsSync(d) ? readdirSync(d).filter(x => x.startsWith('gradle')).map(x => join(d, x, 'lib')) : []);
  for (const lib of dirs) {
    const jar = (n: string) => readdirSync(lib).find(f => f.startsWith(n) && f.endsWith('.jar'));
    const comp = jar(`kotlin-compiler-embeddable-${VERSAO}`);
    if (!comp) continue;
    const nomes = [comp, `kotlin-stdlib-${VERSAO}.jar`, `kotlin-script-runtime-${VERSAO}.jar`, `kotlin-reflect-${VERSAO}.jar`,
      jar('trove4j'), jar('annotations-'), `kotlin-daemon-embeddable-${VERSAO}.jar`, jar('kotlinx-coroutines-core-jvm')];
    if (nomes.some(n => !n || !existsSync(join(lib, n)))) continue;
    comando = { java: true, cp: nomes.map(n => join(lib, n!)).join(':') };
    return comando;
  }
  comando = null;
  return comando;
}

export function kotlinDisponivel(): boolean {
  const c = acharCompilador();
  if (!c && process.env.EXIGE_KOTLIN) {
    throw new Error('O Kotlin de verdade precisa estar instalado no CI: é contra ele que o simulador da CC-MB003 é conferido. Veja o passo "Kotlin" do ci.yml.');
  }
  return !!c;
}

function stdlib(): string {
  const c = acharCompilador()!;
  if (c.java) return c.cp.split(':').find(p => p.includes('kotlin-stdlib-'))!;
  const home = execFileSync('bash', ['-c', 'dirname $(dirname $(readlink -f $(which kotlinc)))'], { encoding: 'utf8' }).trim();
  return join(home, 'lib', 'kotlin-stdlib.jar');
}

function compilar(dir: string, saida: string): string {
  const c = acharCompilador()!;
  const fontes = readdirSync(dir).filter(f => f.endsWith('.kt')).map(f => join(dir, f));
  const args = ['-nowarn', '-no-reflect', '-d', saida, ...fontes];
  try {
    if (c.java) {
      execFileSync('java', ['-cp', c.cp, 'org.jetbrains.kotlin.cli.jvm.K2JVMCompiler', '-no-stdlib', '-cp', stdlib(), ...args], { stdio: ['ignore', 'pipe', 'pipe'], timeout: 600000, encoding: 'utf8' });
    } else {
      execFileSync('kotlinc', args, { stdio: ['ignore', 'pipe', 'pipe'], timeout: 600000, encoding: 'utf8' });
    }
    return '';
  } catch (e) {
    const x = e as { stdout?: string; stderr?: string };
    return `${x.stdout ?? ''}${x.stderr ?? ''}`;
  }
}

export interface ResultadoDoKotlinDeVerdade {
  /** As linhas `error:` do compilador, com o nome do caso e a coluna desfeitos. */
  erros: string[];
  saida: string;
  /** A primeira linha da exceção não tratada, quando houve. */
  excecao: string;
}

/**
 * Compila e roda cada programa. `programas` é uma lista de fontes de um
 * arquivo só, que viram `clube.kt` nas mensagens.
 */
export function rodarNoKotlin(programas: { fonte: string; entrada?: string[] }[]): ResultadoDoKotlinDeVerdade[] {
  const dir = mkdtempSync(join(tmpdir(), 'kotlin-de-verdade-'));
  const fontes = join(dir, 'src');
  const classes = join(dir, 'classes');
  mkdirSync(fontes);
  try {
    const prefixo = (i: number) => `package caso${i}; `;
    programas.forEach((p, i) => writeFileSync(join(fontes, `caso${i}.kt`), prefixo(i) + p.fonte));
    const texto = compilar(fontes, classes);
    const r: ResultadoDoKotlinDeVerdade[] = programas.map(() => ({ erros: [], saida: '', excecao: '' }));
    for (const linha of texto.split('\n')) {
      const m = /caso(\d+)\.kt:(\d+):(\d+): error: (.*)$/.exec(linha);
      if (!m) continue;
      const i = Number(m[1]);
      const l = Number(m[2]);
      const col = l === 1 ? Number(m[3]) - prefixo(i).length : Number(m[3]);
      r[i].erros.push(`clube.kt:${l}:${col}: error: ${m[4].split(`caso${i}.`).join('').split(`caso${i}/`).join('/')}`);
    }
    /* Com erro em qualquer caso, o `kotlinc` não gera nada: os que rodam compilam de novo, sozinhos. */
    const algumErro = r.some(x => x.erros.length);
    let pastaDasClasses = classes;
    if (algumErro) {
      const limpos = join(dir, 'limpos');
      mkdirSync(limpos);
      programas.forEach((p, i) => { if (!r[i].erros.length) writeFileSync(join(limpos, `caso${i}.kt`), prefixo(i) + p.fonte); });
      pastaDasClasses = join(dir, 'classes2');
      if (r.some(x => !x.erros.length)) compilar(limpos, pastaDasClasses);
    }
    programas.forEach((p, i) => {
      if (r[i].erros.length) return;
      try {
        r[i].saida = execFileSync('java', ['-Dstdout.encoding=UTF-8', '-Dstderr.encoding=UTF-8', '-Dfile.encoding=UTF-8', '-cp', `${pastaDasClasses}:${stdlib()}`, `caso${i}.Caso${i}Kt`], {
          input: p.entrada?.length ? `${p.entrada.join('\n')}\n` : '', encoding: 'utf8', timeout: 60000, stdio: ['pipe', 'pipe', 'pipe'],
        });
      } catch (e) {
        const x = e as { stdout?: string; stderr?: string };
        r[i].saida = x.stdout ?? '';
        r[i].excecao = ((x.stderr ?? '').split('\n').find(l => l.startsWith('Exception in thread')) ?? '').split(`caso${i}.`).join('');
      }
    });
    return r;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
