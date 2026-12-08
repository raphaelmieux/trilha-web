import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * Os mesmos programas no .NET de verdade, para as travas compararem.
 *
 * Só existe para os testes, como o `swiftDeVerdade.ts`. O `ci.yml` instala o
 * SDK 8.0.134 oficial e liga `EXIGE_DOTNET`; com a variável ligada a
 * conferência é obrigatória, e `dotnetDisponivel` reprova quando o `dotnet`
 * não está lá. Fora do CI ela é pulada.
 *
 * O computador é o do clube: cultura pt-BR (`LANG`) e compilador em
 * português (`DOTNET_CLI_UI_LANGUAGE`). As duas coisas valem para o servidor
 * de compilação também, que guarda a língua de quando subiu — por isso ele é
 * desligado antes da primeira compilação.
 *
 * Um projeto só, como o que o `dotnet new console` cria, reaproveitado entre
 * os programas: restaurar a cada um custaria minutos.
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

const PROJETO = `<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net8.0</TargetFramework>
    <ImplicitUsings>enable</ImplicitUsings>
    <Nullable>enable</Nullable>
    <AssemblyName>Clube</AssemblyName>
  </PropertyGroup>
</Project>
`;

/* O runner do GitHub já traz SDKs mais novos, e o `dotnet` escolhe o mais
   novo que encontra. O `global.json` prende a versão que os casos citam. */
const GLOBAL_JSON = JSON.stringify({ sdk: { version: VERSAO, rollForward: 'disable' } });

export function dotnetDisponivel(): boolean {
  const r = spawnSync('dotnet', ['--list-sdks'], { encoding: 'utf8', timeout: 60000, env: AMBIENTE });
  const ok = !r.error && r.stdout.split('\n').some(l => l.startsWith(`${VERSAO} `));
  if (process.env.EXIGE_DOTNET && !ok) {
    throw new Error(`O .NET SDK ${VERSAO} de verdade precisa estar no CI: é contra ele que o simulador da CC-BE002 é conferido. Veja o passo ".NET" do ci.yml. (dotnet --list-sdks: ${r.stdout?.trim() || r.error?.message})`);
  }
  return ok && !!process.env.EXIGE_DOTNET;
}

export interface ResultadoDoDotnet {
  /** As linhas `error` do compilador, sem o caminho e sem o projeto: `Program.cs(1,9): error CS0029: ...`. */
  erros: string[];
  avisos: string[];
  saida: string;
  /** A primeira linha da exceção que ninguém tratou. */
  excecao: string | null;
  /** O arquivo e a linha do quadro mais interno do programa: `Program.cs:line 3`. */
  linhaDaExcecao: string | null;
}

/** Os diagnósticos do `dotnet build`, sem repetição e sem o caminho. */
function diagnosticos(texto: string, tipo: 'error' | 'warning'): string[] {
  const r: string[] = [];
  for (const l of texto.split('\n')) {
    const m = new RegExp(`([^/\\\\ ]+\\.cs\\(\\d+,\\d+\\): ${tipo} CS\\d+: .*?)( \\[[^\\]]*\\])?$`).exec(l.trim());
    const csc = new RegExp(`^CSC : ${tipo} (CS\\d+: .*?)( \\[[^\\]]*\\])?$`).exec(l.trim());
    const linha = m ? m[1] : csc ? `CSC : ${tipo} ${csc[1]}` : null;
    if (linha && !r.includes(linha)) r.push(linha);
  }
  return r;
}

export function rodarNoDotnet(programas: { arquivos: Record<string, string>; entrada?: string[] }[]): ResultadoDoDotnet[] {
  const dir = mkdtempSync(join(tmpdir(), 'dotnet-de-verdade-'));
  spawnSync('dotnet', ['build-server', 'shutdown'], { encoding: 'utf8', timeout: 120000, env: AMBIENTE });
  try {
    writeFileSync(join(dir, 'global.json'), GLOBAL_JSON);
    writeFileSync(join(dir, 'Clube.csproj'), PROJETO);
    writeFileSync(join(dir, 'Program.cs'), 'Console.WriteLine();\n');
    const rest = spawnSync('dotnet', ['restore', '-v', 'q'], { cwd: dir, encoding: 'utf8', timeout: 300000, env: AMBIENTE });
    if (rest.status !== 0) throw new Error(`dotnet restore falhou: ${rest.stdout}${rest.stderr}`);
    return programas.map(p => {
      for (const f of readdirSync(dir)) if (f.endsWith('.cs')) unlinkSync(join(dir, f));
      for (const [nome, fonte] of Object.entries(p.arquivos)) writeFileSync(join(dir, nome), fonte);
      const b = spawnSync('dotnet', ['build', '--no-restore', '--nologo', '-v', 'q', '-clp:NoSummary'], { cwd: dir, encoding: 'utf8', timeout: 300000, env: AMBIENTE });
      const texto = `${b.stdout}${b.stderr}`;
      const erros = diagnosticos(texto, 'error');
      const avisos = diagnosticos(texto, 'warning');
      if (b.status !== 0) {
        return { erros: erros.length ? erros : [`(o build falhou sem linha de erro: ${JSON.stringify(texto.slice(0, 900))})`], avisos, saida: '', excecao: null, linhaDaExcecao: null };
      }
      const entrada = (p.entrada ?? []).join('\n') + ((p.entrada ?? []).length ? '\n' : '');
      const r = spawnSync('dotnet', [join(dir, 'bin/Debug/net8.0/Clube.dll')], { cwd: dir, encoding: 'utf8', input: entrada, timeout: 60000, env: AMBIENTE });
      const linhas = `${r.stderr}`.split('\n');
      const excecao = linhas.find(l => l.startsWith('Unhandled exception.')) ?? null;
      const quadro = linhas.find(l => /^\s+at .* in .*\.cs:line \d+/.test(l));
      const linhaDaExcecao = quadro ? /([^/\\]+\.cs:line \d+)/.exec(quadro)![1] : null;
      return { erros: [], avisos, saida: r.stdout, excecao, linhaDaExcecao };
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
