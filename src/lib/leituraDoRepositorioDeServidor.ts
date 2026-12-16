/**
 * O que o repositório de um projeto de servidor diz de si, lido do código.
 *
 * O README da CC-BE006 é cobrado contra o projeto, e não contra uma lista
 * escrita à mão: as rotas que ele descreve são as que o código declara, e as
 * variáveis de ambiente são as que o código lê. É a decisão das permissões do
 * README da CC-MB005 — uma lista à parte divergiria do projeto na primeira
 * rota nova, e o README passaria a ser cobrado por uma rota que não existe.
 *
 * Cinco linguagens, cada uma com o seu jeito de declarar rota e de ler o
 * ambiente; o que se procura é a forma que os projetos da vereda escrevem, e
 * não toda forma que a linguagem permite.
 */

export type LinguagemDoRepositorio = 'node' | 'csharp' | 'java' | 'pandas' | 'r';

/** A linguagem do projeto, pelos arquivos que ele tem. */
export function linguagemDoRepositorio(arquivos: Record<string, string>): LinguagemDoRepositorio | null {
  const nomes = Object.keys(arquivos);
  if (nomes.some(n => n.endsWith('/pom.xml') || n === 'pom.xml')) return 'java';
  if (nomes.some(n => n.endsWith('.cs'))) return 'csharp';
  if (nomes.some(n => n.endsWith('/package.json') || n === 'package.json')) return 'node';
  if (nomes.some(n => n.endsWith('.py'))) return 'pandas';
  if (nomes.some(n => /\.R$/.test(n))) return 'r';
  return null;
}

const DO_CODIGO: Record<LinguagemDoRepositorio, RegExp> = {
  node: /\.(c|m)?js$/,
  csharp: /\.cs$/,
  java: /\.java$/,
  pandas: /\.py$/,
  r: /\.R$/,
};

/** O que o código lê do ambiente, pelos nomes. Os testes ficam de fora: o README fala de quem roda o projeto. */
export function variaveisLidas(arquivos: Record<string, string>): string[] {
  const l = linguagemDoRepositorio(arquivos);
  if (!l) return [];
  const leituras = [
    /process\.env\.([A-Z][A-Z0-9_]*)/g,
    /process\.env\[['"]([A-Z][A-Z0-9_]*)['"]\]/g,
    /Configuration\[["']([A-Z][A-Z0-9_]*)["']\]/g,
    /GetEnvironmentVariable\(["']([A-Z][A-Z0-9_]*)["']\)/g,
    /getenv\(["']([A-Z][A-Z0-9_]*)["']\)/gi,
    /environ\.get\(['"]([A-Z][A-Z0-9_]*)['"]/g,
    /environ\[['"]([A-Z][A-Z0-9_]*)['"]\]/g,
  ];
  const achadas = new Set<string>();
  for (const [nome, texto] of Object.entries(arquivos)) {
    if (!DO_CODIGO[l].test(nome) || /(^|\/)(test|tests)\/|Testes?\/|_test\.|\.test\.|test_/.test(nome)) continue;
    for (const re of leituras) for (const m of texto.matchAll(re)) achadas.add(m[1]);
  }
  return [...achadas].sort();
}

export interface RotaDeclarada {
  metodo: string;
  /** O caminho com os parâmetros trocados por `{}`, que é como se compara. */
  forma: string;
  /** O caminho como o código o escreve. */
  caminho: string;
}

/** Os parâmetros de rota escritos de qualquer um dos três jeitos — `:id`, `{id}`, `{id:int}` — viram `{}`. */
export const formaDoCaminho = (caminho: string) => caminho.replace(/:[A-Za-z_]\w*|\{[^}]*\}/g, '{}');

/** As rotas que o código declara: Express, Minimal API e Javalin. */
export function rotasDeclaradas(arquivos: Record<string, string>): RotaDeclarada[] {
  const l = linguagemDoRepositorio(arquivos);
  const padroes: RegExp[] = l === 'node'
    ? [/\bapp\.(get|post|put|patch|delete)\(\s*'([^']+)'/g, /\bapp\.(get|post|put|patch|delete)\(\s*"([^"]+)"/g]
    : l === 'csharp'
      ? [/\.Map(Get|Post|Put|Patch|Delete)\(\s*"([^"]+)"/g]
      : l === 'java'
        ? [/\bapp\.(get|post|put|patch|delete)\(\s*"([^"]+)"/g]
        : [];
  const vistas = new Map<string, RotaDeclarada>();
  for (const [nome, texto] of Object.entries(arquivos)) {
    if (!l || !DO_CODIGO[l].test(nome) || /test/i.test(nome)) continue;
    for (const re of padroes) {
      for (const m of texto.matchAll(re)) {
        const metodo = m[1].toUpperCase();
        const forma = formaDoCaminho(m[2]);
        vistas.set(`${metodo} ${forma}`, { metodo, forma, caminho: m[2] });
      }
    }
  }
  return [...vistas.values()];
}

/** A linha do README que descreve a rota: tem o método e o caminho, e mais que eles. */
export function linhaDaRota(readme: string, rota: RotaDeclarada): string | undefined {
  return readme.split('\n').find(linha => {
    const metodo = new RegExp(`\\b${rota.metodo}\\b`).test(linha);
    const caminhos = [...linha.matchAll(/\/[\w/{}:.-]*/g)].map(m => formaDoCaminho(m[0].replace(/[.:]+$/, '')));
    return metodo && caminhos.includes(rota.forma);
  });
}

/** As etapas de um fluxo de dados, na ordem do requisito 3.2, e como cada uma se reconhece numa linha. */
export const ETAPAS_DO_FLUXO: { nome: string; reconhece: RegExp }[] = [
  { nome: 'a coleta', reconhece: /colet/i },
  { nome: 'o tratamento', reconhece: /trat/i },
  { nome: 'o banco', reconhece: /banco|armazen|guarda/i },
  { nome: 'o relatório', reconhece: /relat[oó]rio|publica/i },
];

/** O comando que instala, o que roda e o que testa, em cada linguagem. */
export const COMANDOS_DA_LINGUAGEM: Record<LinguagemDoRepositorio, { instala: RegExp; roda: RegExp; nomeInstala: string; nomeRoda: string }> = {
  node: { instala: /npm install|npm i\b|npm ci\b/, roda: /npm start|node (--env-file=\S+ )?servidor\.js/, nomeInstala: 'npm install', nomeRoda: 'npm start' },
  csharp: { instala: /dotnet (restore|build)/, roda: /dotnet run/, nomeInstala: 'dotnet restore', nomeRoda: 'dotnet run --project Clube' },
  java: { instala: /mvn (compile|install|package)/, roda: /mvn .*exec:java|java -jar/, nomeInstala: 'mvn compile', nomeRoda: 'mvn compile exec:java' },
  pandas: { instala: /pip3? install/, roda: /python3? fluxo\.py/, nomeInstala: 'pip install -r requirements.txt', nomeRoda: 'python fluxo.py' },
  r: { instala: /install\.packages|Rscript instalar\.R/, roda: /Rscript fluxo\.R/, nomeInstala: 'Rscript instalar.R', nomeRoda: 'Rscript fluxo.R' },
};

/** Os arquivos em que segredo de verdade mora: o `.env` e o `.Renviron`, os dois que se ignoram. */
export const ehArquivoDeSegredo = (caminho: string) => /(^|\/)(\.env|\.Renviron)$/.test(caminho);

/** Os valores escritos nos arquivos de segredo: as linhas NOME=valor com valor. */
export function valoresSecretos(arquivos: Record<string, string>): string[] {
  const valores = new Set<string>();
  for (const [nome, texto] of Object.entries(arquivos)) {
    if (!ehArquivoDeSegredo(nome)) continue;
    for (const linha of texto.split('\n')) {
      const m = /^\s*[A-Za-z_]\w*\s*=\s*["']?([^"'\s#]+)/.exec(linha);
      if (m && m[1].length >= 6) valores.add(m[1]);
    }
  }
  return [...valores];
}
