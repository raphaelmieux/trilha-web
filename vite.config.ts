import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { createReadStream, existsSync } from 'node:fs';
import { join, sep } from 'node:path';

/*
  A instalação do R que o webR monta vem em imagens comprimidas (.data.gz), e
  é o webR quem as descomprime. O servidor de desenvolvimento serve todo .gz
  com "Content-Encoding: gzip", o navegador descomprime antes, e o webR recebe
  bytes que já não são gzip: todo gráfico morria sem mensagem nenhuma, só no
  npm run dev. O GitHub Pages serve o arquivo como ele é, e aqui também.
*/
function gzDoWebRComoArquivo(): Plugin {
  return {
    name: 'gz-do-webr-como-arquivo',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const caminho = (req.url ?? '').split('?')[0];
        const prefixo = '/trilha-web/webr/';
        if (!caminho.startsWith(prefixo) || !caminho.endsWith('.gz')) return next();
        const raiz = join(server.config.publicDir, 'webr');
        const arquivo = join(raiz, decodeURIComponent(caminho.slice(prefixo.length)));
        if (!arquivo.startsWith(raiz + sep) || !existsSync(arquivo)) return next();
        res.setHeader('Content-Type', 'application/octet-stream');
        createReadStream(arquivo).pipe(res);
      });
    },
  };
}

export default defineConfig({
  base: '/trilha-web/',
  plugins: [react(), gzDoWebRComoArquivo()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    allowedHosts: true,
    watch: {
      usePolling: true,
      interval: 1000,
    },
  },
  build: {
    chunkSizeWarningLimit: 1000,
  },
  /*
    Os workers saem como módulo ES, e não no IIFE de fábrica. Todos já são
    criados com { type: 'module' }, e o do compilador da CC-FE005 precisa do
    import sob demanda: o pacote do TypeScript tem nove megabytes, e só quem
    abre aquele laboratório deve baixá-lo. IIFE não divide o pacote, e o
    build recusa o import dinâmico dentro dele.
  */
  worker: {
    format: 'es',
  },
  /*
    O corretor ortográfico acha o próprio .wasm por new URL ao lado do módulo.
    Pré-empacotado pelo servidor de desenvolvimento, o módulo muda de pasta e o
    endereço passa a apontar para uma página de erro — a folha ficava sem
    sublinhado só no npm run dev, e a build funcionava.
  */
  optimizeDeps: {
    exclude: ['hunspell-wasm'],
  },
});
