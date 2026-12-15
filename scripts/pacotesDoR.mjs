/*
 * Os pacotes de R que não vêm no npm: o ggplot2 e os dele, para a CC-BE005, e
 * o jsonlite, o DBI, o RSQLite e o testthat, para o fluxo de dados da CC-BE006.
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
 * com o fecho das dependências das raízes, e as travas dizem se algum
 * resultado mudou.
 *
 * ── Cada pacote diz de quem depende ──────────────────────────────────────
 * A lista guarda as dependências de cada um (`depende`), para o R instalar só
 * o fecho do que a linha pede: o ggplot2 da CC-BE005 não leva o testthat junto,
 * e o fluxo da CC-BE006 não leva o ggplot2.
 *
 * ── Três pacotes vêm da pasta do R 4.5 ───────────────────────────────────
 * O bit, o bit64 e o RSQLite compilados para o R 4.6 não carregam no webR que
 * a plataforma usa: o carregador do webR para em `bit.so` com "Cannot read
 * properties of undefined", e o RSQLite da pasta 4.6 nem é o RSQLite de
 * sempre — leva o número de versão do SQLite (3.53.3) e chama o libcurl. Os da
 * pasta 4.5 carregam e funcionam no R 4.6, e é deles que o fluxo de dados da
 * CC-BE006 guarda o banco. `DA_PASTA` diz quais, e `--atualizar` os lê do
 * índice daquela pasta. Quando o repositório do webR consertar os de 4.6, a
 * exceção sai daqui.
 */

import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** A versão do R do webR fixado no package-lock, que escolhe a pasta do repositório. */
export const VERSAO_DO_R = '4.6';
export const REPOSITORIO_DO_R = `https://repo.r-wasm.org/bin/emscripten/contrib/${VERSAO_DO_R}/`;
const repositorio = (versao) => `https://repo.r-wasm.org/bin/emscripten/contrib/${versao}/`;

/** Os pacotes que vêm de outra pasta do repositório, e não da do R do webR. */
export const DA_PASTA = { bit: '4.5', bit64: '4.5', RSQLite: '4.5' };

/** As raízes; as dependências saem do índice. */
export const RAIZES_DO_R = ['ggplot2', 'jsonlite', 'DBI', 'RSQLite', 'testthat'];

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

/**
 * As raízes mais tudo o que elas pedem, em ordem alfabética. `outras` são os
 * índices das outras pastas, pela versão do R, para os pacotes de `pasta`.
 */
export function fechoDoR(indice, raizes = RAIZES_DO_R, outras = {}, pasta = {}) {
  const registro = (nome) => (pasta[nome] ? outras[pasta[nome]]?.[nome] : indice[nome]);
  const vistos = new Set();
  const pilha = [...raizes];
  while (pilha.length) {
    const nome = pilha.pop();
    if (vistos.has(nome)) continue;
    const r = registro(nome);
    if (!r) throw new Error(`o índice do webR${pasta[nome] ? ` da pasta ${pasta[nome]}` : ''} não tem o pacote ${nome}`);
    vistos.add(nome);
    pilha.push(...dependencias(r));
  }
  return [...vistos].sort((a, b) => a.localeCompare(b, 'en')).map(nome => {
    const r = registro(nome);
    return {
      nome,
      versao: r.Version,
      arquivo: r.File ?? `${nome}_${r.Version}.tgz`,
      md5: r.MD5sum,
      licenca: r.License,
      depende: [...new Set(dependencias(r))].sort((a, b) => a.localeCompare(b, 'en')),
      ...(pasta[nome] ? { pasta: pasta[nome] } : {}),
    };
  });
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
    const resposta = await fetch((pacote.pasta ? repositorio(pacote.pasta) : REPOSITORIO_DO_R) + pacote.arquivo);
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
  const lerDe = async (base) => {
    const resposta = await fetch(base + 'PACKAGES');
    if (!resposta.ok) throw new Error(`índice do webR em ${base}: ${resposta.status}`);
    return lerIndice(await resposta.text());
  };
  const outras = {};
  for (const versao of new Set(Object.values(DA_PASTA))) outras[versao] = await lerDe(repositorio(versao));
  const pacotes = fechoDoR(await lerDe(REPOSITORIO_DO_R), RAIZES_DO_R, outras, DA_PASTA);
  await writeFile(CAMINHO_DO_MANIFESTO, JSON.stringify(pacotes, null, 2) + '\n');
  console.log(`pacotesDoR.json: ${pacotes.length} pacotes`);
}
