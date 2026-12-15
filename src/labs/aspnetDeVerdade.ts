import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, readdirSync, unlinkSync, mkdirSync } from 'node:fs';
import { request } from 'node:http';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { CONFIGURACAO_DO_MODELO } from './aspnetSimulado';

/**
 * Os mesmos servidores no ASP.NET Core de verdade, para as travas compararem.
 *
 * É o `csharpDeVerdade.ts` para o projeto web: o SDK 8.0.134 preso pelo
 * `global.json`, o computador em português, e um projeto só reaproveitado
 * entre os casos. A diferença é que o programa não acaba: ele sobe, ouve
 * numa porta livre, recebe os pedidos do caso um por um, e então leva o
 * Ctrl+C. O que se compara é a resposta e o terminal, normalizados pelas
 * mesmas regras dos dois lados (`normalizarCorpo`, `normalizarTerminal`).
 *
 * Os pedidos levam os cabeçalhos que o cliente de testes da plataforma
 * manda. A página de erro do `Development` os repete no fim, e o Node põe os
 * dele também — então o pedaço depois de `HEADERS` não entra na comparação.
 */

const VERSAO = '8.0.134';

const AMBIENTE = {
  ...process.env,
  LANG: 'pt_BR.UTF-8',
  LC_ALL: 'pt_BR.UTF-8',
  DOTNET_CLI_UI_LANGUAGE: 'pt-BR',
  DOTNET_NOLOGO: '1',
  DOTNET_CLI_TELEMETRY_OPTOUT: '1',
  DOTNET_SKIP_FIRST_TIME_EXPERIENCE: '1',
};

const PROJETO = `<Project Sdk="Microsoft.NET.Sdk.Web">
  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <AssemblyName>Clube</AssemblyName>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="Microsoft.EntityFrameworkCore.Sqlite" Version="8.0.11" />
  </ItemGroup>
</Project>
`;

const GLOBAL_JSON = JSON.stringify({ sdk: { version: VERSAO, rollForward: 'disable' } });

export interface RespostaComparavel {
  status: number;
  tipo: string | null;
  location: string | null;
  allow: string | null;
  corpo: string;
}

export interface ResultadoDoAspNet {
  erros: string[];
  avisos: string[];
  /** A primeira linha da exceção que derrubou o processo, e a linha do programa. */
  queda: string | null;
  respostas: RespostaComparavel[];
  terminal: string;
}

/**
 * O corpo como se compara: a página de erro sem os cabeçalhos repetidos e
 * sem os quadros de dentro do ASP.NET — dos quadros do programa fica só o
 * arquivo e a linha, porque os nomes que o compilador dá às lambdas não são
 * os que o simulador consegue dar.
 */
export function normalizarCorpo(corpo: string): string {
  const h = corpo.indexOf('\n\nHEADERS\n=======\n');
  const antes = h >= 0 ? corpo.slice(0, h) : corpo;
  if (h < 0) return antes;
  return limparPilha(antes);
}

function limparPilha(texto: string): string {
  return texto.split('\n').flatMap(l => {
    if (/^\s*--- End of stack trace from previous location ---$/.test(l)) return [];
    const m = /^(\s*)at .* in .*?([^/\\]+\.cs):line (\d+)$/.exec(l);
    if (m) return [`${m[1]}at ${m[2]}:line ${m[3]}`];
    if (/^\s*at /.test(l)) return [];
    return [l];
  }).join('\n');
}

/** O terminal como se compara: sem a pasta do projeto e sem os quadros de dentro. */
export function normalizarTerminal(texto: string, pasta: string): string {
  return limparPilha(texto.split(pasta).join('<pasta>'))
    .replace(/localhost:\d+/g, 'localhost:<porta>')
    .replace(/Executed DbCommand \(\d+ms\)/g, 'Executed DbCommand (0ms)')
    .replace(/Failed executing DbCommand \(\d+ms\)/g, 'Failed executing DbCommand (0ms)')
    .replace(/\n+$/, '\n');
}

function portaLivre(): Promise<number> {
  return new Promise((resolve, reject) => {
    const s = createServer();
    s.listen(0, '127.0.0.1', () => {
      const a = s.address();
      const porta = typeof a === 'object' && a ? a.port : 0;
      s.close(() => resolve(porta));
    });
    s.on('error', reject);
  });
}

/** Entre os pedidos de um caso: o Ctrl+C e o `dotnet run` de novo, que é como se confere o que sobrevive. */
export const REINICIAR = 'REINICIAR';

/**
 * O pedido do caso: `POST /membros {"nome":"Ana"}`. Cabeçalhos a mais vêm
 * depois de ` || `, um por pedaço: `DELETE /x || Authorization: Bearer abc`.
 */
export function lerPedido(linha: string): { metodo: string; caminho: string; corpo: string; extras: [string, string][] } {
  const [principal, ...cabecalhos] = linha.split(' || ');
  const [metodo, caminho, ...resto] = principal.split(' ');
  const extras = cabecalhos.map(c => [c.slice(0, c.indexOf(':')).trim(), c.slice(c.indexOf(':') + 1).trim()] as [string, string]);
  return { metodo, caminho, corpo: resto.join(' '), extras };
}

/** Os cabeçalhos que o cliente de testes da plataforma manda. */
export function cabecalhosDoCliente(porta: number, corpo: string): [string, string][] {
  const c: [string, string][] = [['Host', `localhost:${porta}`], ['User-Agent', 'cliente-de-testes/1.0'], ['Accept', '*/*']];
  if (corpo) c.push(['Content-Type', 'application/json'], ['Content-Length', String(Buffer.byteLength(corpo))]);
  return c;
}

function pedir(porta: number, linha: string): Promise<RespostaComparavel | null> {
  const { metodo, caminho, corpo, extras } = lerPedido(linha);
  return new Promise(resolve => {
    const headers: Record<string, string> = {};
    for (const [k, v] of [...cabecalhosDoCliente(porta, corpo), ...extras]) headers[k] = v;
    const req = request({ host: '127.0.0.1', port: porta, method: metodo, path: caminho, headers }, res => {
      const partes: Buffer[] = [];
      res.on('data', (b: Buffer) => partes.push(b));
      res.on('end', () => {
        const h = (n: string) => (res.headers[n] as string | undefined) ?? null;
        resolve({ status: res.statusCode ?? 0, tipo: h('content-type'), location: h('location'), allow: h('allow'), corpo: normalizarCorpo(Buffer.concat(partes).toString('utf8')) });
      });
    });
    req.on('error', () => resolve(null));
    req.setTimeout(15000, () => { req.destroy(); resolve(null); });
    if (corpo) req.write(corpo);
    req.end();
  });
}

function diagnosticos(texto: string, tipo: 'error' | 'warning'): string[] {
  const r: string[] = [];
  for (const l of texto.split('\n')) {
    const m = new RegExp(`([^/\\\\ ]+\\.cs\\(\\d+,\\d+\\): ${tipo} CS\\d+: .*?)( \\[[^\\]]*\\])?$`).exec(l.trim());
    if (m && !r.includes(m[1])) r.push(m[1]);
  }
  return r;
}

/** Um pedido do caso: a linha, ou a linha montada a partir das respostas de antes (o id que o POST devolveu). */
export type PedidoDoCaso = string | ((anteriores: RespostaComparavel[]) => string);

export async function rodarNoAspNet(casos: { arquivos: Record<string, string>; pedidos: PedidoDoCaso[]; env?: Record<string, string> }[]): Promise<ResultadoDoAspNet[]> {
  const dir = mkdtempSync(join(tmpdir(), 'aspnet-de-verdade-'));
  spawnSync('dotnet', ['build-server', 'shutdown'], { encoding: 'utf8', timeout: 120000, env: AMBIENTE });
  const resultados: ResultadoDoAspNet[] = [];
  try {
    writeFileSync(join(dir, 'global.json'), GLOBAL_JSON);
    writeFileSync(join(dir, 'Clube.csproj'), PROJETO);
    writeFileSync(join(dir, 'Program.cs'), 'Console.WriteLine();\n');
    const rest = spawnSync('dotnet', ['restore', '-v', 'q'], { cwd: dir, encoding: 'utf8', timeout: 300000, env: AMBIENTE });
    if (rest.status !== 0) throw new Error(`dotnet restore falhou: ${rest.stdout}${rest.stderr}`);
    for (const caso of casos) {
      for (const f of readdirSync(dir)) if (f.endsWith('.cs') || f.startsWith('appsettings') || /\.db(-wal|-shm)?$/.test(f)) unlinkSync(join(dir, f));
      /* O log que um caso escreveu não pode aparecer no seguinte. */
      rmSync(join(dir, 'logs'), { recursive: true, force: true });
      for (const [nome, fonte] of Object.entries({ ...CONFIGURACAO_DO_MODELO, ...caso.arquivos })) {
        mkdirSync(dirname(join(dir, nome)), { recursive: true });
        writeFileSync(join(dir, nome), fonte);
      }
      const b = spawnSync('dotnet', ['build', '--no-restore', '--nologo', '-v', 'q', '-clp:NoSummary'], { cwd: dir, encoding: 'utf8', timeout: 300000, env: AMBIENTE });
      const texto = `${b.stdout}${b.stderr}`;
      const erros = diagnosticos(texto, 'error');
      const avisos = diagnosticos(texto, 'warning');
      if (b.status !== 0) {
        resultados.push({ erros: erros.length ? erros : [`(o build falhou sem linha de erro: ${JSON.stringify(texto.slice(0, 900))})`], avisos, queda: null, respostas: [], terminal: '' });
        continue;
      }
      const porta = await portaLivre();
      let saida = '';
      let erro = '';
      let vivo = false;
      let acabou: Promise<void> = Promise.resolve();
      let proc: ReturnType<typeof spawn> | null = null;
      /* Subir: o mesmo processo que o `dotnet run` deixa de pé, e espera ele dizer que começou. */
      const subir = async () => {
        const p = spawn('dotnet', [join(dir, 'bin/Debug/net8.0/Clube.dll')], {
          cwd: dir, env: { ...AMBIENTE, ...(caso.env ?? {}), ASPNETCORE_ENVIRONMENT: 'Development', ASPNETCORE_URLS: `http://localhost:${porta}` },
        });
        proc = p;
        vivo = true;
        const antes = saida.length;
        p.stdout!.on('data', (d: Buffer) => { saida += d.toString('utf8'); });
        p.stderr!.on('data', (d: Buffer) => { erro += d.toString('utf8'); });
        acabou = new Promise<void>(resolve => p.on('exit', () => resolve()));
        void acabou.then(() => { vivo = false; });
        const inicio = Date.now();
        while (vivo && !saida.slice(antes).includes('Application started.') && Date.now() - inicio < 60000) await new Promise(r => setTimeout(r, 100));
      };
      /* Parar com Ctrl+C, como no terminal, e esperar o processo acabar. */
      const parar = async () => {
        if (vivo) proc!.kill('SIGINT');
        await Promise.race([acabou, new Promise(r => setTimeout(r, 15000))]);
        if (vivo) proc!.kill('SIGKILL');
      };
      await subir();
      const respostas: RespostaComparavel[] = [];
      for (const pedido of caso.pedidos) {
        if (!vivo) break;
        const linha = typeof pedido === 'function' ? pedido(respostas) : pedido;
        if (linha === REINICIAR) {
          await parar();
          await subir();
          continue;
        }
        const r = await pedir(porta, linha);
        respostas.push(r ?? { status: 0, tipo: null, location: null, allow: null, corpo: '(sem resposta)' });
        /* O log do console é escrito por outra thread: espera ele assentar antes do próximo pedido. */
        await new Promise(res => setTimeout(res, 150));
      }
      await parar();
      const linhas = erro.split('\n');
      const primeira = linhas.find(l => l.startsWith('Unhandled exception.'));
      const quadro = linhas.find(l => /^\s+at .* in .*\.cs:line \d+/.test(l));
      const queda = primeira ? `${primeira}${quadro ? ` @ ${/([^/\\]+\.cs:line \d+)/.exec(quadro)![1]}` : ''}` : null;
      resultados.push({ erros: [], avisos, queda, respostas, terminal: normalizarTerminal(saida, dir) });
    }
    return resultados;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
