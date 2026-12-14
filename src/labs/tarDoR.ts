/**
 * Desempacota os .tgz do repositório do webR, em JavaScript.
 *
 * Cada pacote do repositório é a pasta instalada, num tar comprimido: basta
 * pôr os arquivos na biblioteca. O `untar()` do próprio R faria isso, e no
 * Node faz, mas no navegador o webR fala com o R por mensagens — o GitHub
 * Pages não liga o isolamento de origem que o outro canal pede — e ali o
 * `untar()` não volta. Desempacotar aqui também é mais rápido: o
 * descompressor do navegador é nativo, e o R leria o arquivo byte a byte.
 *
 * O formato é o tar POSIX: cabeçalhos de 512 bytes, o nome em dois pedaços
 * (prefixo e nome), o tamanho em octal, e os nomes longos em um cabeçalho
 * à parte — "L" no do GNU, "x" no do POSIX, que guarda `path=`.
 */

export interface ArquivoDoTar {
  caminho: string;
  pasta: boolean;
  dados: Uint8Array;
}

const decodificar = new TextDecoder();

const texto = (bytes: Uint8Array, inicio: number, tamanho: number) => {
  const pedaco = bytes.subarray(inicio, inicio + tamanho);
  const fim = pedaco.indexOf(0);
  return decodificar.decode(fim < 0 ? pedaco : pedaco.subarray(0, fim));
};

const octal = (bytes: Uint8Array, inicio: number, tamanho: number) => {
  const t = texto(bytes, inicio, tamanho).trim();
  return t ? parseInt(t, 8) : 0;
};

/** Os arquivos de um tar já descomprimido, na ordem em que aparecem. */
export function lerTar(tar: Uint8Array): ArquivoDoTar[] {
  const arquivos: ArquivoDoTar[] = [];
  let pos = 0;
  let nomeLongo: string | null = null;
  while (pos + 512 <= tar.length) {
    const cabecalho = tar.subarray(pos, pos + 512);
    if (cabecalho.every(b => b === 0)) break;
    const tamanho = octal(tar, pos + 124, 12);
    const tipo = String.fromCharCode(tar[pos + 156] || 48);
    const dados = tar.subarray(pos + 512, pos + 512 + tamanho);
    const prefixo = texto(tar, pos + 345, 155);
    const nome = texto(tar, pos, 100);
    pos += 512 + Math.ceil(tamanho / 512) * 512;
    if (tipo === 'L') {
      nomeLongo = decodificar.decode(dados).replace(/\0+$/, '');
      continue;
    }
    if (tipo === 'x' || tipo === 'g') {
      const caminho = /(?:^|\n)\d+ path=([^\n]*)\n/.exec(decodificar.decode(dados));
      if (tipo === 'x' && caminho) nomeLongo = caminho[1];
      continue;
    }
    const caminho = nomeLongo ?? (prefixo ? `${prefixo}/${nome}` : nome);
    nomeLongo = null;
    if (tipo === '5') arquivos.push({ caminho: caminho.replace(/\/$/, ''), pasta: true, dados: new Uint8Array() });
    else if (tipo === '0' || tipo === '\0' || tipo === '7') arquivos.push({ caminho, pasta: false, dados });
    /* Ligações e dispositivos não aparecem em pacote de R. */
  }
  return arquivos;
}

/** Descomprime o gzip com o descompressor do próprio ambiente. */
export async function descomprimir(gz: Uint8Array): Promise<Uint8Array> {
  /* O fluxo é montado à mão, e não por Blob.stream(): nas travas o Blob é o
     do jsdom, que não tem stream(), e o fluxo do navegador é o mesmo. */
  const fluxo = new ReadableStream<Uint8Array>({
    start(c) { c.enqueue(gz); c.close(); },
  }).pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(fluxo).arrayBuffer());
}
