/**
 * O que o repositório da busca da CC-SI005 diz de si, lido do código.
 *
 * O README é cobrado contra o projeto, e não contra uma lista escrita à mão:
 * as opções que ele explica são as que o programa lê da linha de comando, e o
 * comando de compilar é o da linguagem que está na pasta. É a decisão das
 * rotas da CC-BE006 e das permissões da CC-MB005 — uma lista à parte
 * divergiria do programa na primeira opção nova, e o README passaria a ser
 * cobrado por uma opção que não existe.
 *
 * Fica fora de `leituraDoRepositorioDeServidor.ts` porque a pasta da busca
 * também tem o busca.py, o gêmeo da medição: lida por lá, ela seria um fluxo
 * de dados em Python.
 */

export type LinguagemDoRepositorioDoSistema = 'cpp' | 'go' | 'rust';

/** A linguagem da busca, pelo arquivo do programa. */
export function linguagemDoSistemaNoRepositorio(arquivos: Record<string, string>): LinguagemDoRepositorioDoSistema | null {
  const nomes = Object.keys(arquivos);
  if (nomes.some(n => n === 'Cargo.toml' || n.endsWith('/Cargo.toml'))) return 'rust';
  if (nomes.some(n => n === 'go.mod' || n.endsWith('/go.mod'))) return 'go';
  if (nomes.some(n => n.endsWith('.cpp'))) return 'cpp';
  return null;
}

const PROGRAMA: Record<LinguagemDoRepositorioDoSistema, RegExp> = {
  cpp: /\.cpp$/,
  go: /\.go$/,
  rust: /\.rs$/,
};

/** Tira os comentários antes de procurar: a opção citada num comentário não é lida. */
const semComentarios = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

/**
 * As opções que o programa lê. O C++ e o Rust da vereda passam o nome por uma
 * função `opcao`, com os dois traços; o Go declara pelo pacote `flag`, sem
 * eles — e na linha de comando são os mesmos dois traços.
 */
export function opcoesDeclaradas(arquivos: Record<string, string>): string[] {
  const l = linguagemDoSistemaNoRepositorio(arquivos);
  if (!l) return [];
  const achadas = new Set<string>();
  for (const [nome, texto] of Object.entries(arquivos)) {
    if (!PROGRAMA[l].test(nome)) continue;
    const t = semComentarios(texto);
    const re = l === 'go' ? /flag\.\w+\(\s*"([\w-]+)"/g : /opcao\([^)]*?"--([\w-]+)"\s*\)/g;
    for (const m of t.matchAll(re)) achadas.add(`--${m[1]}`);
  }
  return [...achadas];
}

/**
 * O comando que compila a versão que se distribui, e o que roda o executável
 * dela. O de depuração não serve ao README: quem baixa o programa para usar
 * quer o otimizado, e é o que a medição da vereda mediu.
 */
export const COMANDOS_DO_SISTEMA: Record<LinguagemDoRepositorioDoSistema, { compila: RegExp; nomeCompila: string; roda: RegExp; nomeRoda: string }> = {
  cpp: { compila: /g\+\+[^\n]*-O2/, nomeCompila: 'g++ -Wall -g -O2 -o busca busca.cpp', roda: /\.\/busca\b/, nomeRoda: './busca' },
  go: { compila: /\bgo build\b/, nomeCompila: 'go build', roda: /\.\/busca\b/, nomeRoda: './busca' },
  rust: { compila: /cargo build[^\n]*--release/, nomeCompila: 'cargo build --release', roda: /target\/release\/busca\b|cargo run[^\n]*--release/, nomeRoda: './target/release/busca' },
};
