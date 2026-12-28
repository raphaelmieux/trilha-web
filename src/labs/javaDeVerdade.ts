import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';

/**
 * Os mesmos programas no JDK de verdade, para as travas compararem.
 *
 * Só existe para os testes, como o `csharpDeVerdade.ts`. O `ci.yml` instala o
 * Temurin 21 e liga `EXIGE_JAVA`; com a variável ligada a conferência é
 * obrigatória, e `javaDisponivel` reprova quando o `javac` 21 não está lá.
 * Fora do CI ela é pulada, a não ser com `JAVA_LOCAL`, para quem tem o JDK na
 * máquina.
 *
 * O computador é o do clube: `Locale` pt-BR, que é o que faz o `printf`
 * escrever vírgula e o `Scanner` esperar `3,5`. E `-g`, que é o padrão do
 * Maven: é com ele que a `NullPointerException` diz o nome da variável, e
 * não `<local1>`.
 */

const VERSAO = '21';

/* No CI o JDK padrão é o 17, que o Android pede; o 21 vem pelo caminho que o setup-java exporta. */
const BIN = process.env.JAVA_HOME_21_X64 ? join(process.env.JAVA_HOME_21_X64, 'bin') : '';
const JAVAC = BIN ? join(BIN, 'javac') : 'javac';
const JAVA = BIN ? join(BIN, 'java') : 'java';

/*
  Cada processo de teste dá ao sqlite-jdbc uma pasta só sua para a biblioteca
  nativa. Ao abrir, o driver extrai a biblioteca no temporário e apaga as
  "velhas" que acha lá; com dois Java correndo ao mesmo tempo no CI, um
  apagava a do outro e escrevia "GRAVE: Failed to delete old native lib" no
  meio da saída que o caso compara. A propriedade é só do driver: o resto do
  Java continua com o temporário de sempre. A pasta nasce no primeiro Java de
  verdade, e não ao importar: onde Java nenhum roda, nada fica no temporário.
*/
let pastaDoSqliteJdbc: string | null = null;
export function propriedadeDoSqliteJdbc(): string {
  if (pastaDoSqliteJdbc === null) {
    const pasta = mkdtempSync(join(tmpdir(), 'sqlite-jdbc-'));
    process.once('exit', () => rmSync(pasta, { recursive: true, force: true }));
    pastaDoSqliteJdbc = pasta;
  }
  return `-Dorg.sqlite.tmpdir=${pastaDoSqliteJdbc}`;
}

export function javaDisponivel(): boolean {
  const r = spawnSync(JAVAC, ['-version'], { encoding: 'utf8', timeout: 60000 });
  const saida = `${r.stdout ?? ''}${r.stderr ?? ''}`;
  const ok = !r.error && new RegExp(`javac ${VERSAO}\\b`).test(saida);
  if (process.env.EXIGE_JAVA && !ok) {
    throw new Error(`O JDK ${VERSAO} de verdade precisa estar no CI: é contra ele que o simulador da CC-BE003 é conferido. Veja o passo "Java" do ci.yml. (javac -version: ${saida.trim() || r.error?.message})`);
  }
  return ok && !!(process.env.EXIGE_JAVA || process.env.JAVA_LOCAL);
}

export interface ResultadoDoJdk {
  compilacao: string;
  saida: string;
  erro: string;
  codigo: number;
}

const semAviso = (t: string) => t.split('\n').filter(l => !l.startsWith('Picked up ')).join('\n');

/**
 * O rastro sem os quadros de dentro do JDK: o simulador mostra só os do
 * programa, que são os que ajudam a achar o erro.
 */
export function semQuadrosDoJdk(t: string): string {
  return t.split('\n').filter(l => !/^\tat (java\.base|java\.sql|jdk\.|java\.|org\.sqlite\.)/.test(l) && !/^\t\.\.\. \d+ more$/.test(l)).join('\n');
}

export const JAVA_21 = JAVA;
export const BIN_DO_JDK_21 = BIN;

/**
 * Um programa rodado várias vezes na mesma pasta, com jars no classpath: é
 * assim que se confere que o banco do SQLite sobrevive de uma execução para
 * a seguinte.
 */
export function rodarSequenciaNoJdk(arquivos: Record<string, string>, principal: string, jars: string[], execucoes: { entrada?: string[] }[]): ResultadoDoJdk[] {
  const d = mkdtempSync(join(tmpdir(), 'jdk-'));
  try {
    const nomes = Object.keys(arquivos).filter(n => n.endsWith('.java'));
    for (const [nome, fonte] of Object.entries(arquivos)) {
      mkdirSync(join(d, dirname(nome)), { recursive: true });
      writeFileSync(join(d, nome), fonte);
    }
    const cp = ['out', ...jars].join(':');
    const c = spawnSync(JAVAC, ['-g', '-cp', cp, '-d', 'out', ...nomes], { cwd: d, encoding: 'utf8', timeout: 120000 });
    const compilacao = semAviso(`${c.stdout ?? ''}${c.stderr ?? ''}`);
    if (c.status !== 0) return [{ compilacao, saida: '', erro: '', codigo: 1 }];
    return execucoes.map(e => {
      const r = spawnSync(JAVA, [propriedadeDoSqliteJdbc(), '-Dstdout.encoding=UTF-8', '-Dstderr.encoding=UTF-8', '-Duser.language=pt', '-Duser.country=BR', '-cp', cp, principal], {
        cwd: d, encoding: 'utf8', timeout: 120000, input: (e.entrada ?? []).map(l => `${l}\n`).join(''),
      });
      return { compilacao, saida: r.stdout ?? '', erro: semAviso(r.stderr ?? ''), codigo: r.status ?? 1 };
    });
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
}

export function rodarNoJdk(programas: { arquivos: Record<string, string>; entrada?: string[]; principal?: string }[]): ResultadoDoJdk[] {
  const resultados: ResultadoDoJdk[] = [];
  for (const p of programas) {
    const d = mkdtempSync(join(tmpdir(), 'jdk-'));
    try {
      const nomes = Object.keys(p.arquivos).filter(n => n.endsWith('.java'));
      for (const [nome, fonte] of Object.entries(p.arquivos)) {
        mkdirSync(join(d, dirname(nome)), { recursive: true });
        writeFileSync(join(d, nome), fonte);
      }
      const c = spawnSync(JAVAC, ['-g', '-d', 'out', ...nomes], { cwd: d, encoding: 'utf8', timeout: 120000 });
      const compilacao = semAviso(`${c.stdout ?? ''}${c.stderr ?? ''}`);
      if (c.status !== 0) {
        resultados.push({ compilacao, saida: '', erro: '', codigo: 1 });
        continue;
      }
      const r = spawnSync(JAVA, [propriedadeDoSqliteJdbc(), '-Dstdout.encoding=UTF-8', '-Dstderr.encoding=UTF-8', '-Duser.language=pt', '-Duser.country=BR', '-cp', 'out', p.principal ?? 'Main'], {
        cwd: d, encoding: 'utf8', timeout: 120000, input: (p.entrada ?? []).map(l => `${l}\n`).join(''),
      });
      resultados.push({ compilacao, saida: r.stdout ?? '', erro: semAviso(r.stderr ?? ''), codigo: r.status ?? 1 });
    } finally {
      rmSync(d, { recursive: true, force: true });
    }
  }
  return resultados;
}
