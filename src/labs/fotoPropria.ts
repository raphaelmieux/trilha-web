import { MAPA_IDENTIDADE, type Imagem } from './raster';

/*
 * A foto da própria pessoa, lida e devolvida no navegador.
 *
 * Fica fora da tela pela razão de `fotoDoRastreio.ts`: o jsdom não tem
 * canvas, e a trava que clica entrega ao laboratório uma foto desenhada no
 * teste. Nada aqui sai do aparelho: a foto é lida por um canvas e devolvida
 * por outro.
 */

/**
 * O lado maior da foto no editor. O motor de foto trabalha ponto a ponto, e
 * uma foto de celular inteira (4000 pontos) deixaria cada ajuste lento; mil e
 * duzentos dão para ver o que se faz, e o arquivo exportado continua sendo
 * uma foto de verdade.
 */
export const LADO_DA_FOTO = 1200;

/** A foto do aparelho, reduzida até o lado maior caber, como imagem do motor. */
export async function lerFotoPropria(arquivo: File): Promise<Imagem> {
  const bitmap = await createImageBitmap(arquivo);
  const s = Math.min(1, LADO_DA_FOTO / Math.max(bitmap.width, bitmap.height));
  const tela = document.createElement('canvas');
  tela.width = Math.max(1, Math.round(bitmap.width * s));
  tela.height = Math.max(1, Math.round(bitmap.height * s));
  const ctx = tela.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0, tela.width, tela.height);
  bitmap.close();
  const d = ctx.getImageData(0, 0, tela.width, tela.height);
  return { largura: d.width, altura: d.height, px: new Uint8ClampedArray(d.data), ppi: 72, mapa: MAPA_IDENTIDADE };
}

/** A imagem do motor como arquivo JPG, para baixar no aparelho. */
export function imagemComoJpg(img: Imagem): Promise<Blob | null> {
  const tela = document.createElement('canvas');
  tela.width = img.largura;
  tela.height = img.altura;
  const ctx = tela.getContext('2d');
  if (!ctx) return Promise.resolve(null);
  ctx.putImageData(new ImageData(new Uint8ClampedArray(img.px), img.largura, img.altura), 0, 0);
  return new Promise(resolve => tela.toBlob(resolve, 'image/jpeg', 0.9));
}
