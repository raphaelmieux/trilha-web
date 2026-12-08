import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, readdirSync, unlinkSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { CONFIGURACAO_DO_MODELO } from './aspnetSimulado';

/**
 * Os mesmos testes no `dotnet test` de verdade, para as travas compararem.
 *
 * A pasta tem dois projetos, como a que se monta no computador do clube: o
 * `Clube`, do `dotnet new web`, e o `Clube.Testes`, do `dotnet new xunit`
 * com `dotnet add reference ../Clube`. O SDK é o 8.0.134 preso pelo
 * `global.json`, e o xUnit é o que o modelo desse SDK escolhe — 2.4.2 —,
 * porque é o que o desbravador recebe ao digitar o mesmo comando.
 *
 * O terminal se compara normalizado (`normalizarTeste`), pelas mesmas regras
 * dos dois lados: sem a pasta, sem os tempos, sem os quadros de dentro do
 * .NET, e com os testes em ordem de nome. A ordem em que o xUnit roda os
 * testes de uma classe sai de um hash do nome de cada um, e não da ordem do
 * arquivo; o simulador os roda na ordem do arquivo, e a comparação não olha
 * para ela.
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

export const PROJETO_WEB = `<Project Sdk="Microsoft.NET.Sdk.Web">

  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
  </PropertyGroup>

  <ItemGroup>
    <PackageReference Include="Microsoft.EntityFrameworkCore.Sqlite" Version="8.0.11" />
  </ItemGroup>

</Project>
`;

/** O `Clube.Testes.csproj` como o `dotnet new xunit` e o `dotnet add reference` o deixam. */
export const PROJETO_DE_TESTES = `<Project Sdk="Microsoft.NET.Sdk">

  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <ImplicitUsings>enable</ImplicitUsings>
    <Nullable>enable</Nullable>

    <IsPackable>false</IsPackable>
    <IsTestProject>true</IsTestProject>
  </PropertyGroup>

  <ItemGroup>
    <PackageReference Include="Microsoft.NET.Test.Sdk" Version="17.6.0" />
    <PackageReference Include="xunit" Version="2.4.2" />
    <PackageReference Include="xunit.runner.visualstudio" Version="2.4.5">
      <IncludeAssets>runtime; build; native; contentfiles; analyzers; buildtransitive</IncludeAssets>
      <PrivateAssets>all</PrivateAssets>
    </PackageReference>
    <PackageReference Include="coverlet.collector" Version="6.0.0">
      <IncludeAssets>runtime; build; native; contentfiles; analyzers; buildtransitive</IncludeAssets>
      <PrivateAssets>all</PrivateAssets>
    </PackageReference>
  </ItemGroup>

  <ItemGroup>
    <ProjectReference Include="..\\Clube\\Clube.csproj" />
  </ItemGroup>

</Project>
`;

/** O que o `dotnet new xunit` escreve ao lado do teste. */
export const USINGS_DO_MODELO_DE_TESTES = { 'Clube.Testes/GlobalUsings.cs': 'global using Xunit;' };

export interface ResultadoDoTeste {
  /** As linhas `error` do compilador: `Clube.Testes/ContaTestes.cs(8,21): error CS0122: ...`. */
  erros: string[];
  avisos: string[];
  /** O que o `dotnet test` escreveu, normalizado. Vazio quando o build falhou. */
  terminal: string;
}

/**
 * O terminal do `dotnet test` como se compara. Os blocos de cada teste
 * (`Com falha X`, `Ignorado X`, com a mensagem e a pilha embaixo) e as
 * linhas `[xUnit.net ...]` vão em ordem de nome, porque a do xUnit é a de um
 * hash; os tempos viram zero; dos quadros da pilha fica o do programa.
 */
export function normalizarTeste(texto: string, pasta: string): string {
  const xunit: string[] = [];
  const linhas = texto.split(pasta).join('<pasta>').replace(/\r/g, '').split('\n')
    .filter(l => !/VSTEST_ARTIFACTS_DIRECTORY/.test(l))
    .filter(l => !/^\s*at (System|Xunit|Microsoft)\./.test(l))
    .filter(l => !/^\s*--- End of stack trace from previous location ---$/.test(l))
    .filter(l => {
      if (!/^\[xUnit\.net /.test(l)) return true;
      xunit.push(l.replace(/\[xUnit\.net \d\d:\d\d:\d\d\.\d\d\]/, '[xUnit.net 00:00:00.00]'));
      return false;
    })
    .map(l => l
      /* Do quadro fica o arquivo e a linha: o nome que o compilador dá a uma lambda não é o que o simulador dá. */
      .replace(/^\s*at .* in (\S+):line (\d+)$/, '   at $1:line $2')
      .replace(/\[(< )?\d+ m?s\]$/, '[0 ms]')
      .replace(/Duração: [\d,.]+ m?s/, 'Duração: 0 ms'));
  /* Os blocos: cada um começa numa linha de dois espaços e o resultado do teste. */
  const saida: string[] = [];
  let i = 0;
  const comeco = /^ {2}(Aprovado|Com falha|Ignorado) /;
  while (i < linhas.length) {
    if (comeco.test(linhas[i])) {
      const blocos: string[][] = [];
      while (i < linhas.length && comeco.test(linhas[i])) {
        const b = [linhas[i++]];
        while (i < linhas.length && !comeco.test(linhas[i]) && linhas[i] !== '') b.push(linhas[i++]);
        blocos.push(b);
      }
      const nomeDe = (b: string[]) => b[0].replace(comeco, '');
      blocos.sort((a, b) => (nomeDe(a) < nomeDe(b) ? -1 : nomeDe(a) > nomeDe(b) ? 1 : 0));
      for (const b of blocos) saida.push(...b);
      continue;
    }
    saida.push(linhas[i++]);
  }
  return `${saida.join('\n').replace(/\n+$/, '')}\n${xunit.sort().join('\n')}`.replace(/\n+$/, '\n');
}

function diagnosticos(texto: string, tipo: 'error' | 'warning', dir: string): string[] {
  const r: string[] = [];
  for (const l of texto.split('\n')) {
    const m = new RegExp(`(\\S+\\.cs\\(\\d+,\\d+\\): ${tipo} CS\\d+: .*?)( \\[[^\\]]*\\])?$`).exec(l.trim());
    if (!m) continue;
    const linha = m[1].split(`${dir}/`).join('');
    if (!r.includes(linha)) r.push(linha);
  }
  return r;
}

export async function rodarTestesDeVerdade(casos: { arquivos: Record<string, string> }[]): Promise<ResultadoDoTeste[]> {
  const dir = mkdtempSync(join(tmpdir(), 'xunit-de-verdade-'));
  spawnSync('dotnet', ['build-server', 'shutdown'], { encoding: 'utf8', timeout: 120000, env: AMBIENTE });
  const resultados: ResultadoDoTeste[] = [];
  const limpar = (pasta: string) => {
    for (const f of readdirSync(pasta)) if (f.endsWith('.cs') || f.startsWith('appsettings')) unlinkSync(join(pasta, f));
  };
  try {
    mkdirSync(join(dir, 'Clube'));
    mkdirSync(join(dir, 'Clube.Testes'));
    writeFileSync(join(dir, 'global.json'), JSON.stringify({ sdk: { version: VERSAO, rollForward: 'disable' } }));
    writeFileSync(join(dir, 'Clube/Clube.csproj'), PROJETO_WEB);
    writeFileSync(join(dir, 'Clube.Testes/Clube.Testes.csproj'), PROJETO_DE_TESTES);
    writeFileSync(join(dir, 'Clube/Program.cs'), 'Console.WriteLine();\n');
    writeFileSync(join(dir, 'Clube.Testes/GlobalUsings.cs'), 'global using Xunit;');
    const rest = spawnSync('dotnet', ['restore', '-v', 'q'], { cwd: join(dir, 'Clube.Testes'), encoding: 'utf8', timeout: 300000, env: AMBIENTE });
    if (rest.status !== 0) throw new Error(`dotnet restore falhou: ${rest.stdout}${rest.stderr}`);
    for (const caso of casos) {
      limpar(join(dir, 'Clube'));
      limpar(join(dir, 'Clube.Testes'));
      const arquivos: Record<string, string> = { ...USINGS_DO_MODELO_DE_TESTES };
      for (const [nome, fonte] of Object.entries(CONFIGURACAO_DO_MODELO)) arquivos[`Clube/${nome}`] = fonte;
      Object.assign(arquivos, caso.arquivos);
      for (const [nome, fonte] of Object.entries(arquivos)) {
        mkdirSync(dirname(join(dir, nome)), { recursive: true });
        writeFileSync(join(dir, nome), fonte);
      }
      const t = spawnSync('dotnet', ['test', '--no-restore'], { cwd: join(dir, 'Clube.Testes'), encoding: 'utf8', timeout: 300000, env: AMBIENTE });
      const texto = `${t.stdout}${t.stderr}`;
      const erros = diagnosticos(texto, 'error', dir);
      const avisos = diagnosticos(texto, 'warning', dir);
      if (erros.length) {
        resultados.push({ erros, avisos, terminal: '' });
        continue;
      }
      /* O que o build escreve antes de testar fica de fora: o caminho do .dll, e nada que o teste decida. */
      const inicio = texto.indexOf('Execução de teste para');
      resultados.push({ erros, avisos, terminal: normalizarTeste(inicio >= 0 ? texto.slice(inicio) : texto, dir) });
    }
    return resultados;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
