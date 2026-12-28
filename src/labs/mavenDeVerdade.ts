import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { BIN_DO_JDK_21, propriedadeDoSqliteJdbc } from './javaDeVerdade';
import { RAIZ_DO_PROJETO_JAVA, REPOSITORIO_LOCAL, VERSAO_DO_SQLITE_JDBC } from './mavenSimulado';

/**
 * O Maven 3.9.11 de verdade, para `mavenSimulado.test.ts` comparar.
 *
 * Só existe para os testes, como o `javaDeVerdade.ts`. O `ci.yml` baixa
 * exatamente esta versão — as versões dos plugins do ciclo de vida, que
 * aparecem em toda linha `--- compiler:3.13.0:compile`, são as que ela
 * traz — e liga `EXIGE_MAVEN`; com a variável ligada a conferência é
 * obrigatória. Fora do CI ela é pulada, a não ser com `MAVEN_LOCAL`.
 *
 * O Maven roda no JDK 21 e em pt-BR, como o computador do clube: o programa
 * que o `exec:java` roda herda a JVM do próprio Maven, e é dela o `Locale`
 * que faz o `printf` escrever vírgula.
 */

const VERSAO = '3.9.11';

/* `mvn -v` não abre banco nenhum, e é ele que roda em toda coleta de testes:
   pedir a pasta do sqlite-jdbc ali a criaria até onde Java nenhum roda. */
export const ambiente = (comSqlite = true) => ({
  ...process.env,
  LANG: 'C.UTF-8',
  ...(BIN_DO_JDK_21 ? { JAVA_HOME: dirname(BIN_DO_JDK_21) } : {}),
  MAVEN_OPTS: `-Dstdout.encoding=UTF-8 -Dstderr.encoding=UTF-8 -Duser.language=pt -Duser.country=BR${comSqlite ? ` ${propriedadeDoSqliteJdbc()}` : ''}`,
});

export function mavenDisponivel(): boolean {
  const r = spawnSync('mvn', ['-v'], { encoding: 'utf8', timeout: 120000, env: ambiente(false) });
  const saida = `${r.stdout ?? ''}${r.stderr ?? ''}`;
  const ok = !r.error && saida.includes(`Apache Maven ${VERSAO} `) && /Java version: 21\b/.test(saida);
  if (process.env.EXIGE_MAVEN && !ok) {
    throw new Error(`O Maven ${VERSAO} de verdade, rodando no JDK 21, precisa estar no CI: é contra ele que o simulador da CC-BE003 é conferido. Veja o passo "Maven" do ci.yml. (mvn -v: ${saida.trim() || r.error?.message})`);
  }
  return ok && !!(process.env.EXIGE_MAVEN || process.env.MAVEN_LOCAL);
}

export const REPO_REAL = join(homedir(), '.m2', 'repository');

/** O jar do driver no repositório local, baixado pelo próprio Maven quando ainda não está lá. */
export function jarDoSqliteJdbc(): string {
  const jar = join(REPO_REAL, 'org/xerial/sqlite-jdbc', VERSAO_DO_SQLITE_JDBC, `sqlite-jdbc-${VERSAO_DO_SQLITE_JDBC}.jar`);
  if (!existsSync(jar)) {
    spawnSync('mvn', ['-q', '-B', 'dependency:get', `-Dartifact=org.xerial:sqlite-jdbc:${VERSAO_DO_SQLITE_JDBC}`], { encoding: 'utf8', timeout: 300000, env: ambiente() });
  }
  return jar;
}

export interface PassoNoTerminal {
  /** O que muda na pasta antes do comando; `null` apaga o arquivo. */
  arquivos?: Record<string, string | null>;
  comando: string[];
  entrada?: string[];
}

export interface ResultadoNoTerminal { texto: string; codigo: number }

/**
 * Tira o que muda de um computador para outro: os downloads, o tempo, a
 * pasta temporária, e os quadros de rastro de dentro do JDK, do driver e do
 * plugin — o simulador mostra só os do programa.
 */
export function normalizar(texto: string, pasta?: string): string {
  let t = texto;
  if (pasta) t = t.split(pasta).join(RAIZ_DO_PROJETO_JAVA);
  t = t.split(REPO_REAL).join(REPOSITORIO_LOCAL);
  return t.split('\n').filter(l =>
    !l.startsWith('Picked up ')
    && !/^\[INFO\] Download(ing|ed) from /.test(l)
    && !/^\[INFO\] (Total time|Finished at):/.test(l)
    && !/^\s+at (org\.codehaus|org\.apache|org\.sqlite|java\.|jdk\.|sun\.)/.test(l)
    && !/^\s+\.\.\. \d+ more$/.test(l),
  ).join('\n');
}

/*
  Assíncrono, e não spawnSync: um caso de três passos leva mais de um minuto
  no runner, e o worker do vitest parado esse tempo todo não responde ao
  processo principal — a execução sai vermelha por "Timeout calling
  onTaskUpdate", com todos os testes passando.
*/
function executar(args: string[], cwd: string, entrada: string): Promise<{ stdout: string; status: number | null }> {
  return new Promise((resolver, rejeitar) => {
    const filho = spawn('sh', args, { cwd, env: ambiente() });
    let saida = '';
    filho.stdout.setEncoding('utf8');
    filho.stdout.on('data', (pedaco: string) => { saida += pedaco; });
    const prazo = setTimeout(() => filho.kill('SIGKILL'), 300000);
    filho.on('error', erro => { clearTimeout(prazo); rejeitar(erro); });
    filho.on('close', status => { clearTimeout(prazo); resolver({ stdout: saida, status }); });
    filho.stdin.end(entrada);
  });
}

export async function rodarNoMaven(passos: PassoNoTerminal[]): Promise<ResultadoNoTerminal[]> {
  /*
    A versão que não existe deixa marca no repositório local, e a segunda
    tentativa diz "was not found ... during a previous attempt" em vez de
    "Could not find artifact". O computador do clube tentou uma vez só.
  */
  for (const v of ['3.47.1']) rmSync(join(REPO_REAL, 'org/xerial/sqlite-jdbc', v), { recursive: true, force: true });
  const d = mkdtempSync(join(tmpdir(), 'mvn-'));
  try {
    const resultados: ResultadoNoTerminal[] = [];
    for (const p of passos) {
      for (const [nome, fonte] of Object.entries(p.arquivos ?? {})) {
        if (fonte === null) rmSync(join(d, nome), { force: true });
        else {
          mkdirSync(join(d, dirname(nome)), { recursive: true });
          writeFileSync(join(d, nome), fonte);
        }
      }
      const [prog, ...args] = p.comando;
      const comando = prog === 'java' && BIN_DO_JDK_21 ? join(BIN_DO_JDK_21, 'java') : prog;
      const extra = prog === 'mvn' ? ['-B', propriedadeDoSqliteJdbc()] : [propriedadeDoSqliteJdbc(), '-Dstdout.encoding=UTF-8', '-Dstderr.encoding=UTF-8', '-Duser.language=pt', '-Duser.country=BR'];
      const r = await executar(
        ['-c', `exec "$0" "$@" 2>&1`, comando, ...extra, ...args.map(a => a.replace('~/.m2/repository', REPO_REAL))],
        d, (p.entrada ?? []).map(l => `${l}\n`).join(''),
      );
      resultados.push({ texto: normalizar(r.stdout, d), codigo: r.status ?? 1 });
    }
    return resultados;
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
}
