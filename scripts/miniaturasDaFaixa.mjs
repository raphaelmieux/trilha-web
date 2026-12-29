/*
 * As miniaturas das artes da Faixa, para o pano que atravessa a tela de entrar.
 *
 * ── Por que miniatura ────────────────────────────────────────────────────
 * O pano mostra todas as peças da Faixa, e as que têm arte são cento e trinta
 * e tantas: os emblemas das trilhas e das veredas, os Mestrados e os pins de
 * curiosidade. Os PNG originais somam perto de dez megabytes, desenhados para
 * o certificado e a tela da trilha, e a tela de entrar é a primeira que o
 * computador do clube e o celular abrem. Na faixa cada peça tem uns noventa
 * pixels de altura, então o arquivo precisa de pouco mais do que isso.
 *
 * ── Por que no build, e não versionadas ──────────────────────────────────
 * A arte mora em três pastas, e a regra delas é que arte nova não pede código
 * nenhum: basta o arquivo estar lá com o nome do percurso. Miniatura versionada
 * quebraria isso em silêncio — a arte nova chegaria sem ela, e o pano mostraria
 * um buraco onde a peça devia estar. Gerada aqui, a miniatura nasce de toda
 * arte que estiver na pasta, no mesmo `npm run build` que publica.
 *
 * `public/assets/miniaturas/` está no .gitignore por isso. O trabalho é
 * incremental: refaz só a miniatura mais velha que a arte, e apaga a que ficou
 * sem arte, para que arte retirada não continue sendo servida.
 *
 * O `sharp` é Apache-2.0; o libvips que ele traz é LGPL-3.0, e roda só aqui,
 * no build — nada dele vai para o site.
 */

import { mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

/*
  As pastas de arte que a Faixa usa, com a altura máxima da miniatura de cada
  uma: o dobro da altura em que a peça mais alta daquela pasta aparece no pano,
  para a tela de densidade dupla. Os emblemas viram patch e button, os
  Mestrados o button áureo e o patch, e os pins de curiosidade são os menores
  do pano.
  `miniaturas.test.ts` confere as pastas contra o catálogo, e as alturas contra
  as do pano.
*/
export const ALTURA_DA_MINIATURA = { specialties: 192, mestrados: 192, pins: 112 };
export const PASTAS_DE_ARTE = Object.keys(ALTURA_DA_MINIATURA);

const mtime = async (caminho) => {
  try { return (await stat(caminho)).mtimeMs; } catch { return -1; }
};

export async function montarMiniaturas(raiz) {
  /* A data só diz se a arte mudou. Se o que mudou foi a altura pedida, toda
     miniatura continua mais nova que a arte e nenhuma se refaria: as alturas
     ficam gravadas ao lado, e quando divergem a pasta recomeça do zero. */
  const base = join(raiz, 'public', 'assets', 'miniaturas');
  const receita = JSON.stringify(ALTURA_DA_MINIATURA);
  const gravada = await readFile(join(base, 'alturas.json'), 'utf8').catch(() => '');
  if (gravada !== receita) await rm(base, { recursive: true, force: true });
  await mkdir(base, { recursive: true });

  let feitas = 0;
  for (const pasta of PASTAS_DE_ARTE) {
    const altura = ALTURA_DA_MINIATURA[pasta];
    const de = join(raiz, 'public', 'assets', pasta);
    const para = join(base, pasta);
    await mkdir(para, { recursive: true });
    const artes = (await readdir(de)).filter(n => n.toLowerCase().endsWith('.png'));
    const esperadas = new Set(artes.map(n => n.replace(/\.png$/i, '.webp')));

    for (const nome of await readdir(para)) {
      if (!esperadas.has(nome)) await rm(join(para, nome), { force: true });
    }

    for (const nome of artes) {
      const origem = join(de, nome);
      const destino = join(para, nome.replace(/\.png$/i, '.webp'));
      if (await mtime(destino) >= await mtime(origem)) continue;
      await sharp(origem)
        .resize({ height: altura, width: altura * 2, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 76, alphaQuality: 90, effort: 5 })
        .toFile(destino);
      feitas++;
    }
  }
  await writeFile(join(base, 'alturas.json'), receita);
  return feitas;
}
