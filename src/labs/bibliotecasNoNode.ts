import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import type { Biblioteca } from './paginaDeReact';

/**
 * As mesmas bibliotecas de `bibliotecasDoReact.ts`, lidas do disco e
 * postas dentro da página — o jsdom das travas não tem servidor de onde
 * baixá-las. Só as travas importam este arquivo.
 *
 * O roteador sai do mesmo programa que o grava em `public/react/`, rodado à
 * parte: o esbuild que o monta não roda dentro do jsdom, que é onde a maior
 * parte das travas do React mora.
 */
const exigir = createRequire(import.meta.url);
const raiz = exigir.resolve('typescript/package.json').replace(/typescript\/package\.json$/, '');
const ARQUIVOS: [string, string][] = [
  ['react.development.js', 'react/umd/react.development.js'],
  ['react-dom.development.js', 'react-dom/umd/react-dom.development.js'],
];
const ROTEADOR = `${raiz}../scripts/roteadorDoNavegador.mjs`;

let cache: Biblioteca[] | null = null;
export function bibliotecasNoNode(): Biblioteca[] {
  cache ??= [
    ...ARQUIVOS.map(([nome, caminho]) => ({ nome, codigo: readFileSync(`${raiz}${caminho}`, 'utf8') })),
    { nome: 'react-router-dom.js', codigo: execFileSync(process.execPath, [ROTEADOR], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }) },
  ];
  return cache;
}
