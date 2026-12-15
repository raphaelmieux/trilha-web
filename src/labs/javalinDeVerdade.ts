import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:net';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { ambiente, normalizar } from './mavenDeVerdade';
import type { PedidoHttp, RespostaHttp } from './servidorSimulado';

/**
 * O Javalin de verdade, subido pelo Maven de verdade, para
 * `javalinSimulado.test.ts` comparar com o simulador.
 *
 * Só existe para os testes, como o `mavenDeVerdade.ts`, e só roda onde ele
 * roda: no CI, com `EXIGE_MAVEN`, ou com `MAVEN_LOCAL`.
 *
 * O servidor sobe numa porta livre, e não na 3000, porque dois arquivos de
 * teste podem subir servidores ao mesmo tempo. Quem compara troca a porta de
 * volta antes de olhar.
 */

async function portaLivre(): Promise<number> {
  return new Promise((resolver, rejeitar) => {
    const s = createServer();
    s.listen(0, '127.0.0.1', () => {
      const a = s.address();
      const p = typeof a === 'object' && a ? a.port : 0;
      s.close(() => resolver(p));
    });
    s.on('error', rejeitar);
  });
}

function pedir(porta: number, p: PedidoHttp): Promise<RespostaHttp> {
  return new Promise((resolver, rejeitar) => {
    const r = request({ host: '127.0.0.1', port: porta, method: p.metodo, path: p.caminho, headers: Object.fromEntries(p.cabecalhos) }, res => {
      const pedacos: Buffer[] = [];
      res.on('data', (b: Buffer) => pedacos.push(b));
      res.on('end', () => {
        const corpo = Buffer.concat(pedacos);
        const cab: [string, string][] = [];
        for (let i = 0; i < res.rawHeaders.length; i += 2) cab.push([res.rawHeaders[i], res.rawHeaders[i + 1]]);
        resolver({ status: res.statusCode ?? 0, mensagem: res.statusMessage ?? '', cabecalhos: cab, corpo: corpo.toString('utf8'), bytes: corpo.length });
      });
    });
    r.on('error', rejeitar);
    if (p.corpo) r.write(p.corpo);
    r.end();
  });
}

export interface ResultadoDoServidorNoMaven {
  terminal: string;
  respostas: RespostaHttp[];
  /** O servidor não chegou a ouvir: o terminal diz por quê. */
  subiu: boolean;
}

/**
 * `mvn -B compile exec:java` na pasta, os pedidos um a um assim que o
 * Javalin diz "Listening on", e o Ctrl+C no fim. `porta` é a que o programa
 * escreve no `app.start(...)`: ela é trocada pela livre nos arquivos.
 */
export async function servidorNoMaven(arquivos: Record<string, string>, pedidos: PedidoHttp[], porta = 3000): Promise<ResultadoDoServidorNoMaven> {
  const livre = await portaLivre();
  const d = mkdtempSync(join(tmpdir(), 'javalin-'));
  try {
    for (const [nome, fonte] of Object.entries(arquivos)) {
      mkdirSync(join(d, dirname(nome)), { recursive: true });
      writeFileSync(join(d, nome), nome.endsWith('.java') ? fonte.split(`start(${porta})`).join(`start(${livre})`) : fonte);
    }
    const filho = spawn('sh', ['-c', 'exec mvn -B compile exec:java 2>&1'], { cwd: d, env: ambiente() });
    let saida = '';
    filho.stdout.setEncoding('utf8');
    const ouvindo = new Promise<boolean>(resolver => {
      const prazo = setTimeout(() => resolver(false), 240000);
      filho.stdout.on('data', (t: string) => {
        saida += t;
        if (saida.includes('Listening on http://localhost:')) { clearTimeout(prazo); resolver(true); }
      });
      filho.on('close', () => { clearTimeout(prazo); resolver(false); });
    });
    const subiu = await ouvindo;
    const respostas: RespostaHttp[] = [];
    if (subiu) {
      for (const p of pedidos) {
        respostas.push(await pedir(livre, p));
        /* O log do pedido sai na thread do Jetty, às vezes depois da resposta: espera-se ele chegar. */
        await new Promise(r => setTimeout(r, 150));
      }
    }
    const fim = new Promise<void>(r => filho.on('close', () => r()));
    filho.kill('SIGTERM');
    await Promise.race([fim, new Promise(r => setTimeout(r, 10000))]);
    const texto = normalizar(saida, d).split(String(livre)).join(String(porta));
    return { terminal: texto, respostas, subiu };
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
}

/**
 * Tira o que muda de uma execução para outra no log do Javalin: os hashes dos
 * objetos do Jetty, os milissegundos, a versão da JVM, o número da thread do
 * Jetty, os dias de idade da versão, e o que o Maven escreve depois do Ctrl+C
 * — que depende de quando o sinal chegou.
 */
export function normalizarJavalin(t: string): string {
  return t
    .replace(/@[0-9a-f]{6,8}\{/g, '@x{')
    .replace(/ @\d+ms/g, ' @Nms')
    .replace(/started in \d+ms/g, 'started in Nms')
    .replace(/; jvm [^\n]+/g, '; jvm X')
    .replace(/JettyServerThreadPool-\d+/g, 'JettyServerThreadPool-N')
    .replace(/version is \d+ days old/g, 'version is N days old')
    /* A mensagem do Jackson traz a localização no texto lido; a classe é o que se confere. */
    .replace(/^(com\.fasterxml\.jackson\.[\w.]+): .*$/gm, '$1')
    .split('\n')
    .filter(l => !/^ at \[Source: /.test(l) && !/^\[INFO\] Download(ing|ed) from /.test(l))
    .filter(l => !/^\[INFO\] (Total time|Finished at)/.test(l) && !/^\s+at (io\.javalin|org\.eclipse|kotlin\.|jakarta\.|java\.|jdk\.|com\.fasterxml)/.test(l) && !/^\s+\.\.\. \d+ more$/.test(l))
    .join('\n');
}

/** Um passo de uma rodada: o pedido, ou como montá-lo a partir das respostas de antes. */
export type PassoNoMaven = PedidoHttp | ((anteriores: RespostaHttp[]) => PedidoHttp);

/**
 * Várias subidas na mesma pasta: cada rodada é um `mvn -B compile exec:java`
 * com os seus pedidos, e o Ctrl+C no fim. É o parar e subir de novo da lição
 * do banco — o `saidas.db` e o log ficam na pasta de uma rodada para a outra.
 * `env` é o que a pessoa exportou no terminal.
 */
export async function rodadasNoMaven(arquivos: Record<string, string>, rodadas: PassoNoMaven[][], env: Record<string, string> = {}, porta = 3000): Promise<{ respostas: RespostaHttp[][]; subiu: boolean; terminal: string }> {
  const livre = await portaLivre();
  const d = mkdtempSync(join(tmpdir(), 'javalin-'));
  const respostas: RespostaHttp[][] = [];
  let terminal = '';
  try {
    for (const [nome, fonte] of Object.entries(arquivos)) {
      mkdirSync(join(d, dirname(nome)), { recursive: true });
      writeFileSync(join(d, nome), nome.endsWith('.java') ? fonte.split(`start(${porta})`).join(`start(${livre})`) : fonte);
    }
    for (const passos of rodadas) {
      const filho = spawn('sh', ['-c', 'exec mvn -B compile exec:java 2>&1'], { cwd: d, env: { ...ambiente(), ...env } });
      let saida = '';
      filho.stdout.setEncoding('utf8');
      const subiu = await new Promise<boolean>(resolver => {
        const prazo = setTimeout(() => resolver(false), 240000);
        filho.stdout.on('data', (t: string) => {
          saida += t;
          if (saida.includes('Listening on http://localhost:')) { clearTimeout(prazo); resolver(true); }
        });
        filho.on('close', () => { clearTimeout(prazo); resolver(false); });
      });
      const desta: RespostaHttp[] = [];
      if (subiu) for (const p of passos) desta.push(await pedir(livre, typeof p === 'function' ? p(desta) : p));
      respostas.push(desta);
      const fim = new Promise<void>(r => filho.on('close', () => r()));
      filho.kill('SIGTERM');
      await Promise.race([fim, new Promise(r => setTimeout(r, 10000))]);
      terminal += saida;
      if (!subiu) return { respostas, subiu: false, terminal: normalizar(terminal, d) };
    }
    return { respostas, subiu: true, terminal: normalizar(terminal, d) };
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
}
