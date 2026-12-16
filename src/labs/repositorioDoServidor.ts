/**
 * O computador da lição das versões da CC-BE006: o repositório do projeto,
 * na linguagem que a pessoa escolheu.
 *
 * ── É o projeto que a pessoa acabou de escrever ──────────────────────────
 * Cada commit da história é uma etapa das seis lições de construção — as
 * rotas ou a coleta, a validação ou o tratamento, o banco, a chave ou o
 * token, a falha de fora e os testes —, com o texto daquela etapa. Um projeto
 * à parte para o terminal ensinaria que versionar acontece num programa de
 * mentira; é a decisão do almoxarifado da CC006, da agenda da CC-FE007 e das
 * Saídas da CC-MB005, pelo motivo escrito lá.
 *
 * ── Um repositório por linguagem, do mesmo tamanho ───────────────────────
 * As cinco histórias têm quinze commits em quatro dias, e cinco mudanças
 * feitas e não guardadas, em cinco arquivos, no quinto. Um commit por mudança
 * chega aos vinte e aos cinco dias ao mesmo tempo; o `git add .` chega aos
 * cinco dias com dezesseis — é a conta da CC-MB005, que separa os dois
 * caminhos sem a trava adivinhar intenção. O fluxo de dados tem menos
 * arquivos que a API, e por isso os cinco testes entram um por commit: é como
 * se escrevem, um por vez, rodando a cada um.
 *
 * ── O segredo nunca esteve na história ───────────────────────────────────
 * As lições de coleta começam com o token escrito no código, e é a lição do
 * segredo que o tira de lá. Na história, as versões de antes trazem um lugar
 * marcado no lugar do token: um commit com o token de verdade o deixaria no
 * repositório para sempre, e a tarefa que confere o segredo nunca fecharia —
 * apagar da versão de hoje não apaga do commit de ontem. O `.env` do Node
 * está no disco, como estaria no computador de quem escreveu, e o
 * `.gitignore` o esconde do `git status`; o `git add -f` o levaria.
 */

import { arquivo, pasta, type Commit, type Maquina, type No } from './terminal';
import { projetoNodeDaEtapa } from './saidasApiNode';
import { projetoCsharpDaEtapa } from './saidasApiCsharp';
import { projetoJavaDaEtapa } from './saidasApiJava';
import { projetoPythonDaEtapa, type EtapaDosDados } from './fluxoDoClubePython';
import { projetoRDaEtapa } from './fluxoDoClubeR';
import { TOKEN_DO_CLUBE } from './associacaoGuardada';
import type { EtapaDoServico } from './projetoDeServidor';

/** As cinco linguagens da vereda: três do Serviço e duas dos Dados. */
export type LinguagemDoProjetoDeServidor = 'node' | 'csharp' | 'java' | 'pandas' | 'r';

export const LINGUAGENS_DO_SERVICO = ['node', 'csharp', 'java'] as const;
export const LINGUAGENS_DOS_DADOS = ['pandas', 'r'] as const;

/**
 * A lição das versões e do README acontece no terminal, no repositório da
 * linguagem escolhida. As contas de versionar são as da agenda da CC-FE007,
 * com os números do requisito 5; as do README são as de quem roda o projeto
 * do zero, com as rotas e as variáveis lidas do próprio código.
 */
export const VERIFICACOES_DO_REPOSITORIO_DE_SERVIDOR = [
  'vinteCommits', 'cincoDias', 'umAssuntoPorCommit', 'mensagensQueDizem', 'arvoreLimpaSemSegredo',
  'leiameDoServidorDoZero', 'leiameDoServidorVariaveis', 'leiameDoServidorRotas', 'leiameDoServidorVersionado',
];

export const ehDoServico = (l: LinguagemDoProjetoDeServidor): l is (typeof LINGUAGENS_DO_SERVICO)[number] =>
  (LINGUAGENS_DO_SERVICO as readonly string[]).includes(l);

export const RAIZ_DO_PROJETO_DE_SERVIDOR: Record<LinguagemDoProjetoDeServidor, string> = {
  node: '/home/desbravador/saidas-api',
  csharp: '/home/desbravador/saidas-api',
  java: '/home/desbravador/saidas-api',
  pandas: '/home/desbravador/fluxo-do-campori',
  r: '/home/desbravador/fluxo-do-campori',
};

/** O dia da lição de versionar: o quinto, depois dos quatro da história. */
export const HOJE_DO_PROJETO_DE_SERVIDOR = '2026-12-13';
const DIAS = ['2026-12-07', '2026-12-08', '2026-12-10', '2026-12-11'] as const;

const README_DE_PARTIDA: Record<LinguagemDoProjetoDeServidor, string> = {
  node: '# Saídas do clube — a API\n',
  csharp: '# Saídas do clube — a API\n',
  java: '# Saídas do clube — a API\n',
  pandas: '# Fluxo das inscrições do campori\n',
  r: '# Fluxo das inscrições do campori\n',
};

/* O lugar marcado que a história guarda onde as lições escreviam o token. */
const LUGAR_DO_TOKEN = 'cole-aqui-o-token';

/* Os arquivos que o projeto de verdade tem e que o laboratório não precisa
   ler: o csproj de cada projeto do .NET, a lista do pip e o script que
   instala os pacotes do R. Cada um se commita sozinho. */
const CSPROJ = (versao: string) => `<Project Sdk="Microsoft.NET.Sdk.Web">

  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <Version>${versao}</Version>
  </PropertyGroup>

  <ItemGroup>
    <PackageReference Include="Microsoft.EntityFrameworkCore.Sqlite" Version="8.0.11" />
  </ItemGroup>

</Project>
`;
const CSPROJ_DOS_TESTES = `<Project Sdk="Microsoft.NET.Sdk">

  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <IsPackable>false</IsPackable>
  </PropertyGroup>

  <ItemGroup>
    <PackageReference Include="Microsoft.NET.Test.Sdk" Version="17.6.0" />
    <PackageReference Include="xunit" Version="2.4.2" />
    <PackageReference Include="xunit.runner.visualstudio" Version="2.4.5" />
  </ItemGroup>

  <ItemGroup>
    <ProjectReference Include="..\\Clube\\Clube.csproj" />
  </ItemGroup>

</Project>
`;
const REQUISITOS_PYTHON = 'pandas>=2.2\n';
const INSTALAR_R = 'install.packages(c("jsonlite", "DBI", "RSQLite", "testthat"))\n';

type Mudancas = Record<string, string | null>;
type Passo = [dia: 0 | 1 | 2 | 3, mensagem: string, mudou: Mudancas];

const nodeDe = (e: EtapaDoServico, nome: string) => projetoNodeDaEtapa(e)[nome];
const csDe = (e: EtapaDoServico, nome: string) => projetoCsharpDaEtapa(e)[nome];
const javaDe = (e: EtapaDoServico, nome: string) => projetoJavaDaEtapa(e)[nome];
/** O fluxo de uma etapa, com o lugar marcado onde as lições escreviam o token. */
const semToken = (texto: string) => texto.split(TOKEN_DO_CLUBE).join(LUGAR_DO_TOKEN);
const pyDe = (e: EtapaDosDados, nome: string) => semToken(projetoPythonDaEtapa(e)[nome]);
const rDe = (e: EtapaDosDados, nome: string) => semToken(projetoRDaEtapa(e)[nome]);

const J = 'src/main/java/clube';
const TESTE_PY = 'test_fluxo.py';
const TESTE_R = 'tests/test-fluxo.R';

/**
 * O arquivo de testes com os `n` primeiros testes, para eles entrarem um por
 * commit. O cabeçalho e o que vem depois do último ficam sempre, e com os
 * cinco o texto é o da lição, letra por letra — a trava confere.
 */
function testesAte(texto: string, marca: RegExp, fim: RegExp, n: number): string {
  const corte = fim.exec(texto);
  const corpo = corte ? texto.slice(0, corte.index) : texto;
  const resto = corte ? texto.slice(corte.index) : '';
  const inicios = [...corpo.matchAll(marca)].map(m => m.index!);
  if (n >= inicios.length) return texto;
  return corpo.slice(0, inicios[n]).replace(/\s+$/, '\n') + resto;
}

const testesPy = (n: number) => testesAte(projetoPythonDaEtapa('testes')[TESTE_PY], /\n {4}def test_/g, /\n\n\nif __name__/, n);
const testesR = (n: number) => testesAte(projetoRDaEtapa('testes')[TESTE_R], /\ntest_that\(/g, /$^/, n);

const README = 'Começa o README com o nome do projeto';
const FERIADO = 'Busca o feriado na BrasilAPI e responde 503 quando ela cai';

function passos(l: LinguagemDoProjetoDeServidor): Passo[] {
  switch (l) {
    case 'node': return [
      [0, 'Cria o projeto da API das Saídas', {
        'package.json': nodeDe('comeco', 'package.json'), 'servidor.js': nodeDe('comeco', 'servidor.js'),
        'app.js': nodeDe('comeco', 'app.js'), '.gitignore': nodeDe('comeco', '.gitignore'),
      }],
      [0, 'Acrescenta as saídas que o clube já tem marcadas', { 'dados.js': nodeDe('comeco', 'dados.js') }],
      [0, 'Guarda as saídas na memória do servidor', { 'memoria.js': nodeDe('comeco', 'memoria.js') }],
      [0, README, { 'README.md': README_DE_PARTIDA.node }],
      [1, 'Abre as rotas das saídas e das inscrições', { 'app.js': nodeDe('rotas', 'app.js') }],
      [1, 'Escreve as regras de cada campo num lugar só', { 'validar.js': nodeDe('entrada', 'validar.js') }],
      [1, 'Recusa com 400 a entrada que não passa nas regras', { 'app.js': nodeDe('entrada', 'app.js') }],
      [1, 'Guarda as saídas e as inscrições num banco SQLite', { 'banco.js': nodeDe('banco', 'banco.js') }],
      [2, 'Troca a memória pelo banco nas rotas', { 'app.js': nodeDe('banco', 'app.js'), 'memoria.js': null }],
      [2, 'Ignora o .env, onde mora a chave', { '.gitignore': nodeDe('acesso', '.gitignore') }],
      [2, 'Lê a chave do .env ao subir o servidor', { 'package.json': nodeDe('acesso', 'package.json') }],
      [2, 'Exige a chave nas rotas que escrevem', { 'app.js': nodeDe('acesso', 'app.js') }],
      [3, 'Registra cada pedido num arquivo de log', { 'log.js': nodeDe('falha', 'log.js') }],
      [3, FERIADO, {
        'feriados.js': nodeDe('falha', 'feriados.js'), 'banco.js': nodeDe('falha', 'banco.js'), 'app.js': nodeDe('falha', 'app.js'),
      }],
      [3, 'Escreve os testes da validação', { 'test/validar.test.js': nodeDe('testes', 'test/validar.test.js') }],
    ];
    case 'csharp': return [
      [0, 'Cria a API das Saídas com o dotnet new web', {
        'Clube/Program.cs': csDe('comeco', 'Clube/Program.cs'), 'Clube/Clube.csproj': CSPROJ('1.0.0'), '.gitignore': csDe('comeco', '.gitignore'),
      }],
      [0, 'Descreve a saída e a inscrição', { 'Clube/Modelos.cs': csDe('comeco', 'Clube/Modelos.cs') }],
      [0, 'Acrescenta as saídas que o clube já tem marcadas', { 'Clube/Dados.cs': csDe('comeco', 'Clube/Dados.cs') }],
      [0, 'Guarda as saídas na memória, atrás de IRepositorio', {
        'Clube/Repositorio.cs': csDe('comeco', 'Clube/Repositorio.cs'), 'Clube/Memoria.cs': csDe('comeco', 'Clube/Memoria.cs'),
      }],
      [0, README, { 'README.md': README_DE_PARTIDA.csharp }],
      [1, 'Abre as rotas das saídas e das inscrições', { 'Clube/Program.cs': csDe('rotas', 'Clube/Program.cs') }],
      [1, 'Escreve as regras de cada campo num lugar só', { 'Clube/Validar.cs': csDe('entrada', 'Clube/Validar.cs') }],
      [1, 'Recusa com 400 a entrada que não passa nas regras', { 'Clube/Program.cs': csDe('entrada', 'Clube/Program.cs') }],
      [2, 'Guarda as saídas e as inscrições num banco SQLite', {
        'Clube/Banco.cs': csDe('banco', 'Clube/Banco.cs'), '.gitignore': csDe('banco', '.gitignore'),
      }],
      [2, 'Troca a memória pelo banco no contêiner', { 'Clube/Program.cs': csDe('banco', 'Clube/Program.cs'), 'Clube/Memoria.cs': null }],
      [2, 'Exige a chave nas rotas que escrevem', { 'Clube/Program.cs': csDe('acesso', 'Clube/Program.cs') }],
      [3, 'Registra cada pedido num arquivo de log', { 'Clube/Log.cs': csDe('falha', 'Clube/Log.cs') }],
      [3, FERIADO, {
        'Clube/Feriados.cs': csDe('falha', 'Clube/Feriados.cs'), 'Clube/Modelos.cs': csDe('falha', 'Clube/Modelos.cs'),
        'Clube/Banco.cs': csDe('falha', 'Clube/Banco.cs'), 'Clube/Program.cs': csDe('falha', 'Clube/Program.cs'),
      }],
      [3, 'Cria o projeto de testes com o xUnit', {
        'Clube.Testes/Clube.Testes.csproj': CSPROJ_DOS_TESTES, 'Clube.Testes/GlobalUsings.cs': csDe('testes', 'Clube.Testes/GlobalUsings.cs'),
      }],
      [3, 'Escreve os testes da validação', { 'Clube.Testes/ValidarTestes.cs': csDe('testes', 'Clube.Testes/ValidarTestes.cs') }],
    ];
    case 'java': return [
      [0, 'Cria o projeto Maven da API das Saídas', {
        'pom.xml': javaDe('comeco', 'pom.xml'), '.gitignore': javaDe('comeco', '.gitignore'), [`${J}/App.java`]: javaDe('comeco', `${J}/App.java`),
      }],
      [0, 'Descreve a saída e a inscrição', {
        [`${J}/Saida.java`]: javaDe('comeco', `${J}/Saida.java`), [`${J}/Inscricao.java`]: javaDe('comeco', `${J}/Inscricao.java`),
      }],
      [0, 'Acrescenta as saídas que o clube já tem marcadas', { [`${J}/Dados.java`]: javaDe('comeco', `${J}/Dados.java`) }],
      [0, 'Guarda as saídas na memória, atrás de Repositorio', {
        [`${J}/Repositorio.java`]: javaDe('comeco', `${J}/Repositorio.java`), [`${J}/Memoria.java`]: javaDe('comeco', `${J}/Memoria.java`),
        [`${J}/SaidaPedido.java`]: javaDe('comeco', `${J}/SaidaPedido.java`), [`${J}/InscricaoPedido.java`]: javaDe('comeco', `${J}/InscricaoPedido.java`),
      }],
      [0, README, { 'README.md': README_DE_PARTIDA.java }],
      [1, 'Abre as rotas das saídas e das inscrições', { [`${J}/App.java`]: javaDe('rotas', `${J}/App.java`) }],
      [1, 'Lê o corpo como árvore e confere cada campo', {
        [`${J}/Validar.java`]: javaDe('entrada', `${J}/Validar.java`), [`${J}/SaidaPedido.java`]: null, [`${J}/InscricaoPedido.java`]: null,
      }],
      [1, 'Recusa com 400 a entrada que não passa nas regras', { [`${J}/App.java`]: javaDe('entrada', `${J}/App.java`) }],
      [2, 'Guarda as saídas e as inscrições num banco SQLite', {
        [`${J}/Banco.java`]: javaDe('banco', `${J}/Banco.java`), 'pom.xml': javaDe('banco', 'pom.xml'), '.gitignore': javaDe('banco', '.gitignore'),
      }],
      [2, 'Troca a memória pelo banco', { [`${J}/App.java`]: javaDe('banco', `${J}/App.java`), [`${J}/Memoria.java`]: null }],
      [2, 'Exige a chave nas rotas que escrevem', { [`${J}/App.java`]: javaDe('acesso', `${J}/App.java`) }],
      [3, 'Registra cada pedido num arquivo de log', { [`${J}/Log.java`]: javaDe('falha', `${J}/Log.java`) }],
      [3, FERIADO, {
        [`${J}/Feriados.java`]: javaDe('falha', `${J}/Feriados.java`), [`${J}/Saida.java`]: javaDe('falha', `${J}/Saida.java`),
        [`${J}/Repositorio.java`]: javaDe('falha', `${J}/Repositorio.java`), [`${J}/Banco.java`]: javaDe('falha', `${J}/Banco.java`),
        [`${J}/App.java`]: javaDe('falha', `${J}/App.java`),
      }],
      [3, 'Acrescenta o JUnit ao pom.xml', { 'pom.xml': javaDe('testes', 'pom.xml') }],
      [3, 'Escreve os testes da validação', { 'src/test/java/clube/ValidarTest.java': javaDe('testes', 'src/test/java/clube/ValidarTest.java') }],
    ];
    case 'pandas': return [
      [0, 'Cria o fluxo das inscrições do campori', { 'fluxo.py': pyDe('comeco', 'fluxo.py') }],
      [0, 'Ignora o cache do Python', { '.gitignore': pyDe('comeco', '.gitignore') }],
      [0, 'Lista o pandas no requirements.txt', { 'requirements.txt': REQUISITOS_PYTHON }],
      [0, README, { 'README.md': README_DE_PARTIDA.pandas }],
      [1, 'Coleta todas as páginas da associação', { 'fluxo.py': pyDe('coleta', 'fluxo.py') }],
      [1, 'Trata a unidade, a idade, a data e as repetidas', { 'fluxo.py': pyDe('tratamento', 'fluxo.py') }],
      [1, 'Guarda as inscrições tratadas no SQLite e publica o relatório', { 'fluxo.py': pyDe('banco', 'fluxo.py') }],
      [2, 'Ignora as pastas dados e logs', { '.gitignore': pyDe('segredo', '.gitignore') }],
      [2, 'Lê o token da associação do ambiente', { 'fluxo.py': pyDe('segredo', 'fluxo.py') }],
      [2, 'Trata a associação fora do ar e a falta de internet', { 'fluxo.py': pyDe('falha', 'fluxo.py') }],
      [3, 'Testa a data brasileira virando ISO', { [TESTE_PY]: testesPy(1) }],
      [3, 'Testa a data ISO que fica como está', { [TESTE_PY]: testesPy(2) }],
      [3, 'Testa a unidade escrita de outro jeito', { [TESTE_PY]: testesPy(3) }],
      [3, 'Testa a inscrição repetida contando uma vez', { [TESTE_PY]: testesPy(4) }],
      [3, 'Testa a idade que falta continuando a faltar', { [TESTE_PY]: testesPy(5) }],
    ];
    case 'r': return [
      [0, 'Cria o fluxo das inscrições do campori', { 'fluxo.R': rDe('comeco', 'fluxo.R') }],
      [0, 'Ignora o histórico e a área de trabalho do R', { '.gitignore': rDe('comeco', '.gitignore') }],
      [0, 'Escreve o instalar.R com os pacotes do fluxo', { 'instalar.R': INSTALAR_R }],
      [0, README, { 'README.md': README_DE_PARTIDA.r }],
      [1, 'Coleta todas as páginas da associação', { 'fluxo.R': rDe('coleta', 'fluxo.R') }],
      [1, 'Trata a unidade, a idade, a data e as repetidas', { 'fluxo.R': rDe('tratamento', 'fluxo.R') }],
      [1, 'Guarda as inscrições tratadas no SQLite e publica o relatório', { 'fluxo.R': rDe('banco', 'fluxo.R') }],
      [2, 'Ignora as pastas dados e logs', { '.gitignore': rDe('segredo', '.gitignore') }],
      [2, 'Lê o token da associação do ambiente', { 'fluxo.R': rDe('segredo', 'fluxo.R') }],
      [2, 'Trata a associação fora do ar e a falta de internet', { 'fluxo.R': rDe('falha', 'fluxo.R') }],
      [3, 'Testa a data brasileira virando ISO', { [TESTE_R]: testesR(1) }],
      [3, 'Testa a data ISO que fica como está', { [TESTE_R]: testesR(2) }],
      [3, 'Testa a unidade escrita de outro jeito', { [TESTE_R]: testesR(3) }],
      [3, 'Testa a inscrição repetida contando uma vez', { [TESTE_R]: testesR(4) }],
      [3, 'Testa a idade que falta continuando a faltar', { [TESTE_R]: testesR(5) }],
    ];
    default: {
      const nada: never = l;
      return nada;
    }
  }
}

type Arquivos = Record<string, string>;

/** Os quinze commits dos quatro dias de trabalho, do mais velho ao mais novo. */
export function commitsDoProjetoDeServidor(l: LinguagemDoProjetoDeServidor): Commit[] {
  const raiz = RAIZ_DO_PROJETO_DE_SERVIDOR[l];
  const commits: Commit[] = [];
  let arvore: Arquivos = {};
  passos(l).forEach(([dia, mensagem, mudou], i) => {
    arvore = { ...arvore };
    for (const [nome, texto] of Object.entries(mudou)) {
      if (texto === null) delete arvore[`${raiz}/${nome}`];
      else arvore[`${raiz}/${nome}`] = texto;
    }
    commits.push({ id: `p${i + 1}`, mensagem, arvore, pai: i === 0 ? null : `p${i}`, ramo: 'main', data: DIAS[dia] });
  });
  return commits;
}

/* ── As cinco mudanças da noite em que ninguém commitou ────────────────────── */

/** Troca um trecho que tem de existir: se o texto da etapa mudar, a mudança some calada. */
function trocar(texto: string, de: string, para: string): string {
  if (!texto.includes(de)) throw new Error(`O trecho "${de}" não está mais no arquivo.`);
  return texto.replace(de, para);
}

/** Põe o texto antes do último `}` do arquivo: é onde o teste novo entra numa classe. */
function antesDoUltimoFecha(texto: string, novo: string): string {
  const i = texto.lastIndexOf('}');
  if (i < 0) throw new Error('O arquivo não tem chave para fechar.');
  return texto.slice(0, i) + novo + texto.slice(i);
}

export interface MudancaPendente {
  arquivo: string;
  /** A mensagem que a solução de referência usa. */
  mensagem: string;
  texto: string;
}

const OBRIGATORIO = 'titulo é obrigatório';
const OBRIGATORIO_NOVO = 'titulo é obrigatório e não pode ficar em branco';

/**
 * Cinco, em cinco arquivos, e cada uma é um assunto só. É por isso que cada
 * uma pede o seu commit.
 */
export function mudancasPendentesDoServidor(l: LinguagemDoProjetoDeServidor): MudancaPendente[] {
  const commits = commitsDoProjetoDeServidor(l);
  const ultimo = relativos(l, commits[commits.length - 1].arvore);
  switch (l) {
    case 'node': return [
      { arquivo: 'validar.js', mensagem: 'Diz na recusa que o título não pode ficar em branco', texto: trocar(ultimo['validar.js'], OBRIGATORIO, OBRIGATORIO_NOVO) },
      { arquivo: 'test/validar.test.js', mensagem: 'Testa a recusa do título com mais de 80 caracteres', texto: `${ultimo['test/validar.test.js']}
test('recusa o título com mais de 80 caracteres', () => {
  assert.strictEqual(validarSaida({ ...valida, titulo: 'a'.repeat(81) }).length, 1);
});
` },
      { arquivo: 'log.js', mensagem: 'Explica por que a pasta logs fica fora do repositório', texto: trocar(ultimo['log.js'], "fs.mkdirSync('logs'", "// A pasta logs/ está no .gitignore: o log é de cada máquina, e não do projeto.\nfs.mkdirSync('logs'") },
      { arquivo: '.gitignore', mensagem: 'Tira do repositório a pasta de cobertura dos testes', texto: `${ultimo['.gitignore']}coverage/\n` },
      { arquivo: 'package.json', mensagem: 'Sobe a versão da API para 1.0.1', texto: trocar(ultimo['package.json'], '"version": "1.0.0"', '"version": "1.0.1"') },
    ];
    case 'csharp': return [
      { arquivo: 'Clube/Validar.cs', mensagem: 'Diz na recusa que o título não pode ficar em branco', texto: trocar(ultimo['Clube/Validar.cs'], OBRIGATORIO, OBRIGATORIO_NOVO) },
      { arquivo: 'Clube.Testes/ValidarTestes.cs', mensagem: 'Testa a recusa do título com mais de 80 caracteres', texto: antesDoUltimoFecha(ultimo['Clube.Testes/ValidarTestes.cs'], `
    [Fact]
    public void RecusaOTituloComprido()
    {
        Assert.Equal(1, Validar.Saida(Valida with { Titulo = new string('a', 81) }).Count);
    }
`) },
      { arquivo: 'Clube/Log.cs', mensagem: 'Explica por que a pasta logs fica fora do repositório', texto: trocar(ultimo['Clube/Log.cs'], 'public static class Log', '// A pasta logs/ está no .gitignore: o log é de cada máquina, e não do projeto.\npublic static class Log') },
      { arquivo: '.gitignore', mensagem: 'Tira do repositório as preferências de cada editor', texto: `${ultimo['.gitignore']}*.user\n.vs/\n` },
      { arquivo: 'Clube/Clube.csproj', mensagem: 'Sobe a versão da API para 1.0.1', texto: trocar(ultimo['Clube/Clube.csproj'], '<Version>1.0.0</Version>', '<Version>1.0.1</Version>') },
    ];
    case 'java': return [
      { arquivo: `${J}/Validar.java`, mensagem: 'Diz na recusa que o título não pode ficar em branco', texto: trocar(ultimo[`${J}/Validar.java`], OBRIGATORIO, OBRIGATORIO_NOVO) },
      { arquivo: 'src/test/java/clube/ValidarTest.java', mensagem: 'Testa a recusa do título com mais de 80 caracteres', texto: antesDoUltimoFecha(ultimo['src/test/java/clube/ValidarTest.java'], `
    @Test
    void recusaOTituloComprido() throws Exception {
        String titulo = "a".repeat(81);
        assertEquals(1, Validar.saida(corpo("{\\"titulo\\": \\"" + titulo + "\\", \\"data\\": \\"2026-07-10\\", \\"vagas\\": 10}")).size());
    }
`) },
      { arquivo: `${J}/Log.java`, mensagem: 'Explica por que a pasta logs fica fora do repositório', texto: trocar(ultimo[`${J}/Log.java`], '// O log mora num arquivo', '// A pasta logs/ está no .gitignore: o log é de cada máquina, e não do projeto.\n// O log mora num arquivo') },
      { arquivo: '.gitignore', mensagem: 'Tira do repositório as preferências do IntelliJ', texto: `${ultimo['.gitignore']}.idea/\n` },
      { arquivo: 'pom.xml', mensagem: 'Sobe a versão da API para 1.0.1', texto: trocar(ultimo['pom.xml'], '<version>1.0</version>', '<version>1.0.1</version>') },
    ];
    case 'pandas': return [
      { arquivo: 'fluxo.py', mensagem: 'Diz a quem pedir o token quando ele falta', texto: trocar(ultimo['fluxo.py'], 'antes do python fluxo.py.', 'antes do python fluxo.py. O token se pede à secretaria da associação.') },
      { arquivo: TESTE_PY, mensagem: 'Testa a unidade em maiúsculas e com acento', texto: trocar(ultimo[TESTE_PY], '\n\n\nif __name__', `

    def test_unidade_em_maiusculas_e_com_acento(self):
        self.assertEqual(chave_da_unidade('ÁGUIA'), chave_da_unidade('aguia'))


if __name__`) },
      { arquivo: '.gitignore', mensagem: 'Tira do repositório o ambiente virtual do Python', texto: `${ultimo['.gitignore']}.venv/\n` },
      { arquivo: 'requirements.txt', mensagem: 'Fixa a versão do pandas que o fluxo usa', texto: 'pandas==3.0.2\n' },
      { arquivo: '.env.example', mensagem: 'Lista no .env.example as variáveis que o fluxo lê, sem valor', texto: '# Copie as linhas para o seu terminal com export, e ponha o valor de verdade.\nASSOCIACAO_TOKEN=\n' },
    ];
    case 'r': return [
      { arquivo: 'fluxo.R', mensagem: 'Diz a quem pedir o token quando ele falta', texto: trocar(ultimo['fluxo.R'], 'antes do Rscript fluxo.R.")', 'antes do Rscript fluxo.R. O token se pede à secretaria da associação.")') },
      { arquivo: TESTE_R, mensagem: 'Testa a unidade em maiúsculas e com acento', texto: `${ultimo[TESTE_R]}
test_that("a unidade em maiúsculas e com acento vira a mesma chave", {
  expect_equal(chave_da_unidade("ÁGUIA"), chave_da_unidade("aguia"))
})
` },
      { arquivo: '.gitignore', mensagem: 'Ignora o .Renviron, onde o token mora', texto: `${ultimo['.gitignore']}.Renviron\n` },
      { arquivo: 'instalar.R', mensagem: 'Diz de qual repositório o instalar.R baixa os pacotes', texto: 'install.packages(c("jsonlite", "DBI", "RSQLite", "testthat"), repos = "https://cloud.r-project.org")\n' },
      { arquivo: '.Renviron.example', mensagem: 'Lista no .Renviron.example as variáveis que o fluxo lê, sem valor', texto: '# Copie para .Renviron, na pasta do projeto, e ponha o valor de verdade.\nASSOCIACAO_TOKEN=\n' },
    ];
    default: {
      const nada: never = l;
      return nada;
    }
  }
}

/* ── O disco ───────────────────────────────────────────────────────────────── */

const relativos = (l: LinguagemDoProjetoDeServidor, arvore: Arquivos): Arquivos => {
  const raiz = RAIZ_DO_PROJETO_DE_SERVIDOR[l];
  return Object.fromEntries(Object.entries(arvore).map(([c, t]) => [c.slice(raiz.length + 1), t]));
};

/** A pasta, com as subpastas que os caminhos pedem. */
function discoCom(raiz: string, arquivos: Arquivos): No {
  const arvore: Record<string, unknown> = {};
  for (const [caminho, texto] of Object.entries(arquivos)) {
    const partes = caminho.split('/');
    let atual = arvore;
    partes.slice(0, -1).forEach(p => { atual = (atual[p] ??= {}) as Record<string, unknown>; });
    atual[partes[partes.length - 1]] = texto;
  }
  const montar = (o: Record<string, unknown>): No => pasta(Object.fromEntries(Object.entries(o)
    .map(([n, v]) => [n, typeof v === 'string' ? arquivo(v) : montar(v as Record<string, unknown>)])));
  const nome = raiz.split('/').pop()!;
  return pasta({ home: pasta({ desbravador: pasta({ [nome]: montar(arvore) }) }) });
}

/**
 * O que está no disco e fora do repositório: o `.env` do Node, que o
 * `.gitignore` esconde. É o que o computador de quem escreveu tem, e o que a
 * tarefa confere que nunca entra num commit.
 */
export function segredosNoDisco(l: LinguagemDoProjetoDeServidor): Arquivos {
  return l === 'node' ? { '.env': projetoNodeDaEtapa('testes')['.env'] } : {};
}

/** O computador da lição, na linguagem da pessoa: quinze commits em quatro dias, e cinco mudanças por guardar. */
export function computadorDoProjetoDeServidor(l: LinguagemDoProjetoDeServidor): Maquina {
  const raiz = RAIZ_DO_PROJETO_DE_SERVIDOR[l];
  const commits = commitsDoProjetoDeServidor(l);
  const disco = {
    ...relativos(l, commits[commits.length - 1].arvore),
    ...Object.fromEntries(mudancasPendentesDoServidor(l).map(m => [m.arquivo, m.texto])),
    ...segredosNoDisco(l),
  };
  return {
    disco: discoCom(raiz, disco),
    cwd: raiz,
    repo: {
      raiz,
      commits,
      ramos: { main: commits[commits.length - 1].id },
      ramoAtual: 'main',
      preparados: [],
      remoto: null,
      publicado: {},
      aguardando: [],
    },
    historico: [],
    instalados: [],
    hoje: HOJE_DO_PROJETO_DE_SERVIDOR,
  };
}

/* ── O README, que é o requisito 6 ─────────────────────────────────────────── */

const ROTAS = `## Rotas

- \`GET /saidas\`: lista as saídas do clube, com as vagas e o feriado de cada uma.
- \`GET /saidas/{id}\`: devolve uma saída pelo número dela, ou 404 se ela não existe.
- \`POST /saidas\`: cria uma saída nova; pede a chave e devolve 201 com a saída criada.
- \`PUT /saidas/{id}\`: troca os dados de uma saída; pede a chave e responde 400 se algum campo não passa.
- \`DELETE /saidas/{id}\`: apaga uma saída; pede a chave e responde 204.
- \`GET /saidas/{id}/inscricoes\`: lista quem já se inscreveu numa saída.
- \`POST /saidas/{id}/inscricoes\`: inscreve alguém numa saída, e responde 409 quando as vagas acabaram.
`;

const ETAPAS = `## Etapas do fluxo

1. **Coleta**: busca todas as páginas de inscrições na API da associação e guarda a resposta crua em dados/.
2. **Tratamento**: padroniza a unidade, a idade e a data, e tira as inscrições repetidas.
3. **Banco**: guarda as inscrições tratadas na tabela inscricoes do arquivo dados/campori.db.
4. **Relatório**: publica em dados/relatorio.md quantas inscrições há por unidade e quantas faltam pagar.
`;

/** O README como a solução de referência o escreve, em cada linguagem. */
export function readmeDoProjetoDeServidor(l: LinguagemDoProjetoDeServidor): string {
  const titulo = README_DE_PARTIDA[l];
  if (ehDoServico(l)) {
    const instalar: Record<typeof l, string> = {
      node: '1. Instale o Node.js 22 ou mais novo.\n2. Na pasta do projeto, rode npm install.',
      csharp: '1. Instale o .NET 8 SDK.\n2. Na pasta do projeto, rode dotnet restore.',
      java: '1. Instale o JDK 21 e o Maven.\n2. Na pasta do projeto, rode mvn compile.',
    };
    const variavel: Record<typeof l, string> = {
      node: 'Crie um arquivo .env na pasta do projeto com a linha CHAVE_DA_API=, seguida da chave que você escolher. O .env não vai para o repositório.',
      csharp: 'Antes de subir, exporte a chave no terminal: export CHAVE_DA_API=, seguida da chave que você escolher.',
      java: 'Antes de subir, exporte a chave no terminal: export CHAVE_DA_API=, seguida da chave que você escolher.',
    };
    const rodar: Record<typeof l, string> = {
      node: 'Rode npm start. A API responde em http://localhost:3000.\n\nOs testes rodam com npm test.',
      csharp: 'Rode dotnet run --project Clube. A API responde em http://localhost:3000.\n\nOs testes rodam com dotnet test.',
      java: 'Rode mvn compile exec:java. A API responde em http://localhost:3000.\n\nOs testes rodam com mvn test.',
    };
    return `${titulo}
## Descrição

A API das saídas do clube guarda as saídas e as inscrições num banco SQLite. As rotas que escrevem pedem uma chave, e cada pedido fica registrado em logs/api.log.

## Instalação

${instalar[l]}

## Variáveis de ambiente

- **CHAVE_DA_API**: a chave que as rotas que escrevem pedem no cabeçalho Authorization. ${variavel[l]}

## Uso

${rodar[l]}

${ROTAS}`;
  }
  const instalar = l === 'pandas'
    ? '1. Instale o Python 3.12 ou mais novo.\n2. Na pasta do projeto, rode pip install -r requirements.txt.'
    : '1. Instale o R 4.4 ou mais novo.\n2. Na pasta do projeto, rode Rscript instalar.R.';
  const rodar = l === 'pandas'
    ? 'Rode python fluxo.py. O log fica em logs/fluxo.log.\n\nOs testes rodam com python -m unittest.'
    : 'Rode Rscript fluxo.R. O log fica em logs/fluxo.log.\n\nOs testes rodam com Rscript -e \'testthat::test_dir("tests")\'.';
  const variavel = l === 'pandas'
    ? 'Antes de rodar, exporte o token no terminal: export ASSOCIACAO_TOKEN=, seguido do token que a associação deu ao clube.'
    : 'Antes de rodar, ponha o token no .Renviron da pasta do projeto: ASSOCIACAO_TOKEN=, seguido do token que a associação deu ao clube. O .Renviron não vai para o repositório.';
  return `${titulo}
## Descrição

O fluxo coleta as inscrições do campori na API da associação, trata o que veio escrito de jeitos diferentes, guarda no banco e publica o relatório para a secretaria do clube.

## Instalação

${instalar}

## Variáveis de ambiente

- **ASSOCIACAO_TOKEN**: o token que a associação deu ao clube para ler as inscrições. ${variavel}

## Uso

${rodar}

${ETAPAS}`;
}
