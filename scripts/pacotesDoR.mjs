/*
 * Os pacotes de R que não vêm no npm: o ggplot2 e os dele, para a CC-BE005.
 *
 * ── De onde vêm ──────────────────────────────────────────────────────────
 * O pacote `webr` do npm traz o R e os pacotes que vêm com ele (base, stats,
 * graphics, utils...). O ggplot2 compilado para WebAssembly mora só no
 * repositório do projeto webR, que é como um CRAN: um índice (PACKAGES) e um
 * .tgz por pacote, já instalado, que basta desempacotar na biblioteca.
 *
 * ── Por que baixar na build, e não deixar o navegador buscar ─────────────
 * É a razão do Pyodide: o computador do clube costuma estar atrás de filtro,
 * e repositório bloqueado não dá erro que alguém entenda. A build baixa uma
 * vez, e o Pages serve do nosso domínio, em `public/webr/pacotes/`.
 *
 * ── E por que a lista mora num arquivo nosso ─────────────────────────────
 * O repositório do webR guarda a versão mais nova de cada pacote, e não uma
 * versão fixa: o índice muda sozinho quando sai um ggplot2 novo. A lista do
 * que a plataforma usa — nome, versão, arquivo e MD5 — mora em
 * `pacotesDoR.json`, e é ela que a build baixa e confere. Pacote que chega com
 * outro MD5 é recusado: mudaria o que a lição mostra sem teste nenhum
 * perceber.
 *
 * Se um arquivo da lista sumir do repositório (ele não guarda versão antiga
 * para sempre), a build para dizendo qual. Aí se roda
 * `node scripts/pacotesDoR.mjs --atualizar`, que relê o índice, refaz a lista
 * com o fecho das dependências do ggplot2, e as travas dizem se algum
 * resultado mudou.
 */

import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** A versão do R do webR fixado no package-lock, que escolhe a pasta do repositório. */
export const VERSAO_DO_R = '4.6';
export const REPOSITORIO_DO_R = `https://repo.r-wasm.org/bin/emscripten/contrib/${VERSAO_DO_R}/`;

/** As raízes; as dependências saem do índice. */
export const RAIZES_DO_R = ['ggplot2'];

/* Os pacotes que vêm com o R: nunca se baixam. */
const DO_R = new Set([
  'R', 'base', 'compiler', 'datasets', 'graphics', 'grDevices', 'grid', 'methods',
  'parallel', 'splines', 'stats', 'stats4', 'tcltk', 'tools', 'translations', 'utils',
]);

const aqui = dirname(fileURLToPath(import.meta.url));
export const CAMINHO_DO_MANIFESTO = join(aqui, 'pacotesDoR.json');

/** Lê o índice PACKAGES, um registro por pacote. */
export function lerIndice(texto) {
  const registros = {};
  for (const bloco of texto.split(/\n\s*\n/)) {
    const campos = {};
    let chave = null;
    for (const linha of bloco.split('\n')) {
      if (!linha.trim()) continue;
      if (/^\s/.test(linha) && chave) campos[chave] += ' ' + linha.trim();
      else {
        const i = linha.indexOf(':');
        chave = linha.slice(0, i);
        campos[chave] = linha.slice(i + 1).trim();
      }
    }
    if (campos.Package) registros[campos.Package] = campos;
  }
  return registros;
}

const dependencias = (registro) => ['Depends', 'Imports']
  .flatMap(campo => (registro[campo] ?? '').split(','))
  .map(d => d.replace(/\(.*$/, '').trim())
  .filter(d => d && !DO_R.has(d));

/** As raízes mais tudo o que elas pedem, em ordem alfabética. */
export function fechoDoR(indice, raizes = RAIZES_DO_R) {
  const vistos = new Set();
  const pilha = [...raizes];
  while (pilha.length) {
    const nome = pilha.pop();
    if (vistos.has(nome)) continue;
    const registro = indice[nome];
    if (!registro) throw new Error(`o índice do webR não tem o pacote ${nome}`);
    vistos.add(nome);
    pilha.push(...dependencias(registro));
  }
  return [...vistos].sort((a, b) => a.localeCompare(b, 'en')).map(nome => ({
    nome,
    versao: indice[nome].Version,
    arquivo: indice[nome].File ?? `${nome}_${indice[nome].Version}.tgz`,
    md5: indice[nome].MD5sum,
    licenca: indice[nome].License,
  }));
}

const existe = async (caminho) => {
  try { await stat(caminho); return true; } catch { return false; }
};

const md5 = (bytes) => createHash('md5').update(bytes).digest('hex');

export async function lerManifesto() {
  return JSON.parse(await readFile(CAMINHO_DO_MANIFESTO, 'utf8'));
}

/** Garante cada pacote da lista no cache, baixando o que falta, e devolve a lista. */
export async function garantirPacotesDoR(cache) {
  const pacotes = await lerManifesto();
  await mkdir(cache, { recursive: true });
  for (const pacote of pacotes) {
    const destino = join(cache, pacote.arquivo);
    if (await existe(destino) && md5(await readFile(destino)) === pacote.md5) continue;
    const resposta = await fetch(REPOSITORIO_DO_R + pacote.arquivo);
    if (!resposta.ok) {
      throw new Error(
        `não foi possível baixar ${pacote.arquivo} do repositório do webR: ${resposta.status} ${resposta.statusText}. `
        + 'Se a versão saiu do repositório, rode `node scripts/pacotesDoR.mjs --atualizar`.',
      );
    }
    const bytes = Buffer.from(await resposta.arrayBuffer());
    const recebido = md5(bytes);
    if (recebido !== pacote.md5) {
      throw new Error(`${pacote.arquivo} chegou com MD5 ${recebido}, e a lista diz ${pacote.md5}`);
    }
    const temporario = `${destino}.${randomUUID()}.parcial`;
    await writeFile(temporario, bytes);
    await rename(temporario, destino);
  }
  return pacotes;
}

/* Refaz a lista a partir do índice de agora. */
if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv.includes('--atualizar')) {
  const resposta = await fetch(REPOSITORIO_DO_R + 'PACKAGES');
  if (!resposta.ok) throw new Error(`índice do webR: ${resposta.status}`);
  const pacotes = fechoDoR(lerIndice(await resposta.text()));
  await writeFile(CAMINHO_DO_MANIFESTO, JSON.stringify(pacotes, null, 2) + '\n');
  console.log(`pacotesDoR.json: ${pacotes.length} pacotes`);
}
