import { describe, it, expect } from 'vitest';
import {
  ALTURA_DA_ANIMACAO, LARGURA_DA_ANIMACAO, PALETA_DA_ANIMACAO, PAPEL,
  centesimosPorQuadro, codificarGif, comprimirLzw, coresUsadas, folhaDoQuadro, folhaEmBranco, folhasIguais,
  pintarBalde, quadroEmBranco, type Animacao, type Quadro,
} from './animacao';

/*
  O motor do animador da HM090.

  O GIF é escrito à mão, e um GIF errado não estoura em lugar nenhum: o
  navegador mostra o que conseguiu ler, que pode ser o primeiro quadro só, ou
  uma faixa de lixo no pé. Por isso o arquivo é lido de volta aqui com um
  decodificador escrito à parte, pelo texto da especificação, e conferido
  ponto a ponto contra a folha de cada quadro.
*/

const W = LARGURA_DA_ANIMACAO, H = ALTURA_DA_ANIMACAO;

/** O LZW ao contrário, como a especificação o descreve. */
function descomprimirLzw(dados: Uint8Array, tamanhoMinimo: number, total: number): Uint8Array {
  const limpar = 1 << tamanhoMinimo, fim = limpar + 1;
  let tamanho = tamanhoMinimo + 1;
  let tabela: number[][] = [];
  const reiniciar = () => {
    tabela = [];
    for (let k = 0; k < limpar; k++) tabela[k] = [k];
    tabela[limpar] = []; tabela[fim] = [];
    tamanho = tamanhoMinimo + 1;
  };
  reiniciar();
  const saida: number[] = [];
  let bit = 0;
  let anterior: number[] | null = null;
  const ler = () => {
    let v = 0;
    for (let k = 0; k < tamanho; k++, bit++) v |= ((dados[bit >> 3] >> (bit & 7)) & 1) << k;
    return v;
  };
  while (bit + tamanho <= dados.length * 8) {
    const c = ler();
    if (c === limpar) { reiniciar(); anterior = null; continue; }
    if (c === fim) break;
    let entrada: number[];
    if (anterior === null) entrada = tabela[c];
    else {
      entrada = c < tabela.length ? tabela[c] : [...anterior, anterior[0]];
      tabela.push([...anterior, entrada[0]]);
      if (tabela.length === 1 << tamanho && tamanho < 12) tamanho++;
    }
    saida.push(...entrada);
    anterior = entrada;
  }
  expect(saida.length).toBe(total);
  return Uint8Array.from(saida);
}

interface GifLido { largura: number; altura: number; cores: string[]; repete: boolean; atrasos: number[]; quadros: Uint8Array[] }

function lerGif(g: Uint8Array): GifLido {
  const texto = (i: number, n: number) => String.fromCharCode(...g.subarray(i, i + n));
  const curto = (i: number) => g[i] | (g[i + 1] << 8);
  expect(texto(0, 6)).toBe('GIF89a');
  const largura = curto(6), altura = curto(8);
  const tamanhoDaTabela = 2 << (g[10] & 7);
  expect(g[10] & 0x80).toBe(0x80);
  const cores: string[] = [];
  let i = 13;
  for (let k = 0; k < tamanhoDaTabela; k++, i += 3) {
    cores.push(`#${[g[i], g[i + 1], g[i + 2]].map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`);
  }
  let repete = false;
  const atrasos: number[] = [];
  const quadros: Uint8Array[] = [];
  let atraso = 0;
  const blocos = () => {
    const partes: number[] = [];
    while (g[i] !== 0) { partes.push(...g.subarray(i + 1, i + 1 + g[i])); i += 1 + g[i]; }
    i++;
    return Uint8Array.from(partes);
  };
  for (;;) {
    const marca = g[i++];
    if (marca === 0x3b) break;
    if (marca === 0x21) {
      const tipo = g[i++];
      if (tipo === 0xff) {
        const nome = texto(i + 1, 11);
        i += 1 + g[i];
        const dados = blocos();
        if (nome === 'NETSCAPE2.0' && dados[0] === 1 && (dados[1] | (dados[2] << 8)) === 0) repete = true;
      } else if (tipo === 0xf9) {
        atraso = curto(i + 2);
        i += 1 + g[i];
        blocos();
      } else blocos();
      continue;
    }
    expect(marca).toBe(0x2c);
    const w = curto(i + 4), h = curto(i + 6);
    expect(g[i + 8] & 0x80).toBe(0);
    i += 9;
    const minimo = g[i++];
    quadros.push(descomprimirLzw(blocos(), minimo, w * h));
    atrasos.push(atraso);
  }
  expect(i).toBe(g.length);
  return { largura, altura, cores, repete, atrasos, quadros };
}

const traco = (cor: number, espessura: number, ...pontos: number[]) => ({ tipo: 'traco' as const, cor, espessura, pontos });

describe('a folha de cada quadro', () => {
  it('o quadro novo é papel em branco, e o traço pinta só por onde passou', () => {
    const q = quadroEmBranco();
    expect(folhaEmBranco(folhaDoQuadro(q))).toBe(true);
    const r: Quadro = { id: 'a', gestos: [traco(1, 4, 10, 10, 200, 10)] };
    const px = folhaDoQuadro(r);
    expect(px[10 * W + 100]).toBe(1);
    expect(px[10 * W + 205]).toBe(PAPEL);
    expect(px[40 * W + 100]).toBe(PAPEL);
  });

  it('o traço rápido sai contínuo: nenhum buraco entre dois pontos distantes', () => {
    const px = folhaDoQuadro({ id: 'b', gestos: [traco(3, 2, 0, 100, 479, 100)] });
    for (let x = 0; x < W; x++) expect(px[100 * W + x], `x=${x}`).toBe(3);
  });

  it('o toque sem arrastar deixa um ponto', () => {
    const px = folhaDoQuadro({ id: 'c', gestos: [traco(5, 8, 50, 50)] });
    expect(px[50 * W + 50]).toBe(5);
  });

  it('a borracha é pintar de papel', () => {
    const px = folhaDoQuadro({ id: 'd', gestos: [traco(1, 10, 20, 20, 120, 20), traco(PAPEL, 30, 70, 20)] });
    expect(px[20 * W + 25]).toBe(1);
    expect(px[20 * W + 70]).toBe(PAPEL);
  });

  it('o balde enche o que está fechado e para na linha, sem vazar', () => {
    const quadrado = [traco(1, 2, 100, 100, 200, 100), traco(1, 2, 200, 100, 200, 200), traco(1, 2, 200, 200, 100, 200), traco(1, 2, 100, 200, 100, 100)];
    const px = folhaDoQuadro({ id: 'e', gestos: [...quadrado, { tipo: 'balde', cor: 5, x: 150, y: 150 }] });
    expect(px[150 * W + 150]).toBe(5);
    expect(px[102 * W + 102]).toBe(5);
    expect(px[100 * W + 150]).toBe(1);
    expect(px[50 * W + 50]).toBe(PAPEL);
    expect(px[250 * W + 150]).toBe(PAPEL);
  });

  it('o balde numa folha vazia enche a folha inteira, e na própria cor não faz nada', () => {
    const px = new Uint8Array(W * H);
    pintarBalde(px, { tipo: 'balde', cor: 9, x: 0, y: 0 });
    expect(px.every(v => v === 9)).toBe(true);
    pintarBalde(px, { tipo: 'balde', cor: 9, x: 5, y: 5 });
    expect(px.every(v => v === 9)).toBe(true);
  });

  it('dois quadros com os mesmos gestos dão a mesma folha; um ponto a mais já é outra', () => {
    const a = folhaDoQuadro({ id: 'f', gestos: [traco(1, 4, 10, 10, 90, 90)] });
    const b = folhaDoQuadro({ id: 'g', gestos: [traco(1, 4, 10, 10, 90, 90)] });
    const c = folhaDoQuadro({ id: 'h', gestos: [traco(1, 4, 10, 10, 90, 90), traco(2, 2, 300, 300)] });
    expect(folhasIguais(a, b)).toBe(true);
    expect(folhasIguais(a, c)).toBe(false);
  });

  it('coresUsadas não conta o papel', () => {
    const a: Animacao = { qps: 12, quadros: [{ id: 'i', gestos: [traco(3, 4, 1, 1, 50, 50)] }, { id: 'j', gestos: [traco(7, 4, 1, 1), traco(PAPEL, 4, 9, 9)] }] };
    expect(coresUsadas(a)).toEqual([3, 7]);
  });
});

describe('o GIF', () => {
  it('o LZW volta ao que era, inclusive quando a tabela enche e recomeça', () => {
    let semente = 7;
    const aleatorio = () => { semente = (semente * 1103515245 + 12345) & 0x7fffffff; return semente; };
    const ruido = Uint8Array.from({ length: 60000 }, () => aleatorio() % 16);
    expect(descomprimirLzw(comprimirLzw(ruido, 4), 4, ruido.length)).toEqual(ruido);
    const liso = new Uint8Array(W * H);
    expect(descomprimirLzw(comprimirLzw(liso, 4), 4, liso.length)).toEqual(liso);
  });

  it('o arquivo traz o tamanho, a paleta, o laço e cada quadro ponto a ponto', () => {
    const a: Animacao = {
      qps: 12,
      quadros: [
        { id: 'k', gestos: [traco(1, 6, 40, 180, 140, 180)] },
        { id: 'l', gestos: [traco(1, 6, 140, 180, 240, 180), { tipo: 'balde', cor: 5, x: 400, y: 20 }] },
        { id: 'm', gestos: [traco(10, 20, 240, 180, 340, 120, 440, 180)] },
      ],
    };
    const lido = lerGif(codificarGif(a));
    expect([lido.largura, lido.altura]).toEqual([W, H]);
    expect(lido.cores).toEqual(PALETA_DA_ANIMACAO.map(c => c.hex.toUpperCase()));
    expect(lido.repete).toBe(true);
    expect(lido.atrasos).toEqual([8, 8, 8]);
    expect(lido.quadros.length).toBe(3);
    a.quadros.forEach((q, k) => expect(folhasIguais(lido.quadros[k], folhaDoQuadro(q)), `quadro ${k + 1}`).toBe(true));
  });

  it('o atraso em centésimos sai da velocidade, e nunca abaixo do que os navegadores respeitam', () => {
    expect([6, 8, 12, 24].map(centesimosPorQuadro)).toEqual([17, 13, 8, 4]);
    expect(centesimosPorQuadro(100)).toBe(2);
  });
});
