/*
  Responde se as mudanças de um PR alcançam o que o job do macOS confere.

  O job `swiftui` passa o SwiftUI da plataforma no compilador do Xcode, e o
  runner de macOS do GitHub falta com frequência: em dezembro de 2026 ele foi
  cancelado sem rodar passo nenhum em quase todo PR, e o merge esperava por
  ele em PRs que não mexiam em Swift. O dono da plataforma decidiu que ele
  roda só quando a mudança alcança o que ele confere.

  O que ele confere sai das importações do próprio teste, e não de uma lista
  escrita à mão: lista à mão envelhece no primeiro arquivo novo, e aí o job
  deixaria de rodar justamente na mudança que ele existia para pegar.

  O registro de veredas é fronteira. O teste o importa só para achar a vereda
  de Swift e ler os exemplos dela, e pelo registro entram cento e tantos
  arquivos de currículo que não mudam nada no Swift; seguido, ele faria toda
  mudança de lição esperar pelo macOS. No lugar dele entra `swift.ts`, que é
  o conteúdo da vereda que o teste lê.

  Uso: git diff --name-only BASE HEAD | node scripts/precisaDoMacos.mjs
  Escreve `macos=true` ou `macos=false`, no formato do GITHUB_OUTPUT.
*/
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

/* O que muda como o job roda, e não o que ele confere. */
export const SEMPRE = ['.github/workflows/ci.yml', 'package.json', 'package-lock.json', 'vite.config.ts'];

const ENTRADAS = ['src/labs/swiftuiDeVerdade.test.ts', 'src/curriculum/swift.ts'];

/** Os arquivos do repositório que o job do macOS lê, a partir das importações. */
export async function arquivosDoMacos() {
  const fronteira = {
    name: 'fronteira',
    setup(b) {
      b.onResolve({ filter: /\/curriculum\/veredas$/ }, a => ({ path: a.path, external: true }));
    },
  };
  const r = await build({
    entryPoints: ENTRADAS, bundle: true, write: false, metafile: true, outdir: 'nao-escreve',
    platform: 'node', format: 'esm', packages: 'external', logLevel: 'silent', plugins: [fronteira],
  });
  return new Set(Object.keys(r.metafile.inputs));
}

/** As mudanças que alcançam o job, das listadas. Vazio quer dizer que ele pode ficar de fora. */
export async function mudancasQueAlcancam(mudados) {
  const lidos = await arquivosDoMacos();
  return mudados.filter(f => SEMPRE.includes(f) || lidos.has(f));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let entrada = '';
  for await (const pedaco of process.stdin) entrada += pedaco;
  const mudados = entrada.split('\n').map(l => l.trim()).filter(Boolean);
  const alcancam = await mudancasQueAlcancam(mudados);
  for (const f of alcancam) console.error(`alcança o macOS: ${f}`);
  if (alcancam.length === 0) console.error('nenhuma mudança alcança o que o job do macOS confere');
  console.log(`macos=${alcancam.length > 0}`);
}
