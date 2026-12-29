/*
 * Traz para `public/` o que o Pyodide e o Scratch pedem em tempo de execução.
 *
 * ── Por que copiar, e não apontar para um CDN ────────────────────────────
 * A plataforma não depende de nenhum servidor de terceiro. O computador do
 * clube costuma estar atrás de um filtro de rede, e CDN bloqueado não dá erro
 * que alguém entenda: dá um laboratório que não abre.
 *
 * ── Por que copiar, e não versionar ──────────────────────────────────────
 * São dezenas de megabytes de binário. Versioná-los engordaria todo clone do
 * repositório para sempre, e a versão já está fixada no package-lock — que é
 * onde versão de dependência se fixa. O `npm ci` do workflow instala, isto
 * copia, e o Pages serve do nosso próprio domínio.
 *
 * `public/pyodide/`, `public/webr/`, `public/scratch/`, `public/react/` e
 * `public/assets/miniaturas/` estão no .gitignore por isso.
 */

import { cp, mkdir, stat, rm, writeFile } from 'node:fs/promises';
import { garantirPacotes } from './pacotesDoPyodide.mjs';
import { garantirPacotesDoR } from './pacotesDoR.mjs';
import { montarRoteador } from './roteadorDoNavegador.mjs';
import { montarMiniaturas } from './miniaturasDaFaixa.mjs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const modulo = (nome) => join(raiz, 'node_modules', nome);
const publico = (nome) => join(raiz, 'public', nome);

const existe = async (caminho) => {
  try { await stat(caminho); return true; } catch { return false; }
};

async function copiar(de, para, itens) {
  if (!await existe(de)) {
    console.error(`dependência ausente em ${de}. Rode \`npm install\`.`);
    process.exit(1);
  }
  await rm(para, { recursive: true, force: true });
  await mkdir(para, { recursive: true });
  for (const item of itens) {
    if (await existe(join(de, item))) {
      await cp(join(de, item), join(para, item), { recursive: true });
    }
  }
}

/*
  Pyodide: só o que o navegador pede rodando.

  O pacote traz também mapas de fonte, tipos e duas páginas de console de
  exemplo. Copiar a pasta inteira levaria centenas de KB que ninguém baixa —
  e, pior, o `console.html`, uma página que executa código arbitrário e
  passaria a existir no nosso domínio.
*/
await copiar(modulo('pyodide'), publico('pyodide'), [
  'pyodide.mjs',
  'pyodide.asm.mjs',
  'pyodide.asm.wasm',
  'python_stdlib.zip',
  'pyodide-lock.json',
]);

/*
  Os pacotes da CC-BE004: pandas, matplotlib e os deles, baixados uma vez para
  o cache e servidos ao lado do Pyodide — o lock resolve cada roda relativo à
  pasta dele. O motivo de baixar na build, e não no navegador, está em
  pacotesDoPyodide.mjs.
*/
const cacheDosPacotes = join(raiz, '.cache', 'pyodide-pacotes');
for (const roda of await garantirPacotes(modulo('pyodide'), cacheDosPacotes)) {
  await cp(join(cacheDosPacotes, roda.arquivo), join(publico('pyodide'), roda.arquivo));
}

/*
  webR: o R da CC-BE005, só o que o worker dele pede rodando.

  O worker carrega o R.wasm, as duas bibliotecas de álgebra linear e a árvore
  `vfs/`, que é a instalação do R inteira: os pacotes que vêm com ele, as
  fontes dos gráficos e os arquivos de tradução. O `repl/` é uma página de
  console que executa R arbitrário e não passa a existir no nosso domínio, e
  `tests/` é do próprio projeto.

  Os pacotes de fora — o ggplot2 da CC-BE005, o jsonlite, o RSQLite e o
  testthat do fluxo de dados da CC-BE006, e os deles — vão em `pacotes/`, um .tgz cada,
  como o repositório do webR os serve; a sessão os desempacota na biblioteca
  quando a lição pede. O motivo de baixar na build está em pacotesDoR.mjs.
*/
await copiar(join(modulo('webr'), 'dist'), publico('webr'), [
  'R.js',
  'R.wasm',
  'libRblas.so',
  'libRlapack.so',
  'webr-worker.js',
  'vfs',
]);
const cacheDoR = join(raiz, '.cache', 'webr-pacotes');
await mkdir(join(publico('webr'), 'pacotes'), { recursive: true });
for (const pacote of await garantirPacotesDoR(cacheDoR)) {
  await cp(join(cacheDoR, pacote.arquivo), join(publico('webr'), 'pacotes', pacote.arquivo));
}

/*
  Scratch: tudo menos o pacote de código.

  `scratch-gui.js` fica de fora porque é o módulo que o Vite empacota — copiá-lo
  serviria a mesma coisa duas vezes, e são 18 MB.

  `static/assets` são 65 MB: a biblioteca de fantasias, cenários e sons. Sem
  ela o editor abre com todo ícone quebrado e a biblioteca vazia — um Scratch
  visivelmente pela metade. `static/blocks-media` são os ícones dentro dos
  próprios blocos, e `libraries/` é o índice que a biblioteca lê.
*/
await copiar(modulo('scratch-gui/dist'), publico('scratch'), [
  'static',
  'libraries',
  'chunks',
  'extension-worker.js',
  '30d09ba32a17082ef820b57d52d60b7b.hex',
]);

/*
  O roteador da CC-FE006: não se copia, monta-se. O pacote deixou de publicar
  o arquivo de navegador que a prévia carrega, e `roteadorDoNavegador.mjs`
  diz por que ele é montado a partir do pacote instalado.
*/
await rm(publico('react'), { recursive: true, force: true });
await mkdir(publico('react'), { recursive: true });
await writeFile(join(publico('react'), 'react-router-dom.js'), await montarRoteador());

/* As miniaturas da Faixa, para o pano da tela de entrar: `miniaturasDaFaixa.mjs`
   diz por que nascem aqui, e não no repositório. */
const miniaturas = await montarMiniaturas(raiz);

console.log(`assets: public/pyodide/, public/webr/, public/scratch/ e public/react/ prontos; ${miniaturas} miniatura(s) refeita(s)`);
