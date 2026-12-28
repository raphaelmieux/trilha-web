/*
 * O roteador da prévia da CC-FE006, num arquivo só, de navegador.
 *
 * ── Por que montar, e não copiar ─────────────────────────────────────────
 * A prévia carrega o React e o roteador como `<script>` comum, e cada um
 * deixa o seu nome na janela — `React`, `ReactDOM`, `ReactRouterDOM` —,
 * porque o `iframe` dela não tem empacotador. O React 18 ainda publica esse
 * arquivo pronto; o roteador publicava até a versão 6 e deixou de publicar na
 * 7. Montado aqui, a partir do pacote que o package-lock fixa, ele continua
 * sendo o mesmo roteador que constrói a plataforma, e trocar de versão deixa
 * de depender de o pacote seguir publicando um formato que ninguém mais usa.
 *
 * O React e o ReactDOM ficam de fora e são lidos da janela: a prévia já os
 * carregou, e um segundo React dentro do roteador quebraria os ganchos — com
 * dois React na página, o contexto que um cria o outro não enxerga, e todo
 * `useNavigate` reclama de estar fora de um roteador.
 *
 * É o arquivo de desenvolvimento, como o do React ao lado: os avisos do
 * roteador no console são parte do que a lição mostra.
 *
 * Quem chama: `copiar-assets.mjs`, que o grava em `public/react/` antes do
 * servidor e da construção; e as travas, por `bibliotecasNoNode.ts`, que o
 * rodam como programa e leem a saída — o esbuild não roda dentro do jsdom.
 */

import { build } from 'esbuild';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Os pacotes que a página já tem, pelo nome que deixam na janela. */
const DA_JANELA = { react: 'React', 'react-dom': 'ReactDOM', 'react-dom/client': 'ReactDOM' };

const daJanela = {
  name: 'da-janela',
  setup(b) {
    b.onResolve({ filter: /^react(-dom(\/client)?)?$/ }, a => ({ path: a.path, namespace: 'da-janela' }));
    b.onLoad({ filter: /.*/, namespace: 'da-janela' }, a => ({
      contents: `module.exports = window.${DA_JANELA[a.path]};`,
      loader: 'js',
    }));
  },
};

export async function montarRoteador() {
  const r = await build({
    stdin: { contents: "export * from 'react-router-dom';", resolveDir: raiz, loader: 'js' },
    bundle: true,
    write: false,
    format: 'iife',
    globalName: 'ReactRouterDOM',
    platform: 'browser',
    conditions: ['development'],
    target: 'es2020',
    define: { 'process.env.NODE_ENV': '"development"' },
    plugins: [daJanela],
    logLevel: 'silent',
  });
  return r.outputFiles[0].text;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.stdout.write(await montarRoteador());
}
