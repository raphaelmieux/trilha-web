import type { Imagem } from './rastreadorDeBitmap';

/*
 * A foto do rosto da HM079, lida no navegador.
 *
 * Fica fora da caixa Vetorizar bitmap porque não é tela: é a conta que lê o
 * arquivo, e o laboratório a recebe por parâmetro para a trava que clica
 * entregar uma foto desenhada no teste — o jsdom não tem canvas.
 */

export interface FotoLida {
  /** A foto como aparece na prancha. */
  endereco: string;
  /** A mesma foto, reduzida, que o rastreador lê. */
  imagem: Imagem;
}

/** O lado maior da foto que o rastreador lê: mais que isso só deixa a conta lenta. */
export const LADO_DO_RASTREIO = 160;

/** A foto lida no navegador, por um canvas, sem sair dele. */
export async function lerFotoNoNavegador(arquivo: File): Promise<FotoLida> {
  const bitmap = await createImageBitmap(arquivo);
  const desenhar = (lado: number) => {
    const s = Math.min(1, lado / Math.max(bitmap.width, bitmap.height));
    const tela = document.createElement('canvas');
    tela.width = Math.max(1, Math.round(bitmap.width * s));
    tela.height = Math.max(1, Math.round(bitmap.height * s));
    tela.getContext('2d')!.drawImage(bitmap, 0, 0, tela.width, tela.height);
    return tela;
  };
  const endereco = desenhar(800).toDataURL('image/jpeg', 0.85);
  const pequena = desenhar(LADO_DO_RASTREIO);
  const d = pequena.getContext('2d')!.getImageData(0, 0, pequena.width, pequena.height);
  bitmap.close();
  return { endereco, imagem: { largura: d.width, altura: d.height, dados: d.data } };
}
