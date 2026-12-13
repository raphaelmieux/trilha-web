/*
 * Os pacotes do Pyodide que não vêm no npm: pandas, matplotlib e os deles.
 *
 * ── Por que baixar, e não versionar ──────────────────────────────────────
 * O pacote `pyodide` do npm traz o interpretador e a biblioteca-padrão; as
 * rodas dos pacotes científicos moram só no CDN do projeto. São 17 MB, e
 * versioná-las engordaria todo clone para sempre — a mesma razão de
 * `copiar-assets.mjs` não versionar o próprio Pyodide.
 *
 * ── Por que baixar aqui, e não deixar o navegador buscar ─────────────────
 * O computador do clube costuma estar atrás de filtro, e CDN bloqueado não dá
 * erro que alguém entenda. Quem baixa é a build, uma vez, e o Pages serve do
 * nosso domínio, ao lado do Pyodide.
 *
 * ── E a versão é a do pyodide-lock.json ──────────────────────────────────
 * O arquivo de cada roda e o sha256 dele saem do lock que veio com o pacote do
 * npm, que está fixado no package-lock. Roda que não confere com o sha256 é
 * recusada: um CDN que servisse outra coisa mudaria o que a lição ensina sem
 * nenhum teste perceber.
 *
 * O cache (`.cache/pyodide-pacotes/`) é compartilhado pela build e pelas
 * travas. Cada roda é escrita num arquivo temporário e renomeada no fim, então
 * dois processos baixando a mesma ao mesmo tempo não deixam metade de arquivo.
 */

import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

/** As raízes; as dependências saem do lock. */
export const PACOTES_DA_ANALISE = ['pandas', 'matplotlib'];

/** As raízes mais tudo o que elas pedem, em ordem alfabética. */
export function fechoDosPacotes(lock, raizes = PACOTES_DA_ANALISE) {
  const vistos = new Set();
  const pilha = [...raizes];
  while (pilha.length) {
    const nome = pilha.pop();
    if (vistos.has(nome)) continue;
    const pacote = lock.packages[nome];
    if (!pacote) throw new Error(`o pyodide-lock.json não tem o pacote ${nome}`);
    vistos.add(nome);
    pilha.push(...pacote.depends);
  }
  return [...vistos].sort().map(nome => ({
    nome,
    arquivo: lock.packages[nome].file_name,
    sha256: lock.packages[nome].sha256,
  }));
}

const existe = async (caminho) => {
  try { await stat(caminho); return true; } catch { return false; }
};

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

/**
 * Garante cada roda no cache, baixando a que falta, e devolve a lista.
 * `dirDoPyodide` é a pasta do pacote do npm, de onde se lê o lock e a versão.
 */
export async function garantirPacotes(dirDoPyodide, cache, raizes = PACOTES_DA_ANALISE) {
  const lock = JSON.parse(await readFile(join(dirDoPyodide, 'pyodide-lock.json'), 'utf8'));
  const versao = JSON.parse(await readFile(join(dirDoPyodide, 'package.json'), 'utf8')).version;
  const base = `https://cdn.jsdelivr.net/pyodide/v${versao}/full/`;
  const rodas = fechoDosPacotes(lock, raizes);
  await mkdir(cache, { recursive: true });
  for (const roda of rodas) {
    const destino = join(cache, roda.arquivo);
    if (await existe(destino) && sha256(await readFile(destino)) === roda.sha256) continue;
    const resposta = await fetch(base + roda.arquivo);
    if (!resposta.ok) {
      throw new Error(`não foi possível baixar ${roda.arquivo}: ${resposta.status} ${resposta.statusText}`);
    }
    const bytes = Buffer.from(await resposta.arrayBuffer());
    const recebido = sha256(bytes);
    if (recebido !== roda.sha256) {
      throw new Error(`${roda.arquivo} chegou com sha256 ${recebido}, e o lock diz ${roda.sha256}`);
    }
    const temporario = `${destino}.${randomUUID()}.parcial`;
    await writeFile(temporario, bytes);
    await rename(temporario, destino);
  }
  return rodas;
}
