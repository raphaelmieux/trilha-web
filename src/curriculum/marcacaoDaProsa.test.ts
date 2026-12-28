import { describe, expect, it } from 'vitest';
import { VEREDAS } from './veredas';
import { getOpenSpecialties } from './index';

/*
  A lição desenha duas marcações, e só duas: crase é código, dois asteriscos é
  ênfase (`TextoDaLicao`). Um asterisco só não é nada — e trinta e um trechos
  o usavam como itálico, à moda do markdown: "o CSV, de *valores separados por
  vírgula*", "um texto que só *parece* um título". A tela imprimia os
  asteriscos, e no arquivo eles parecem certos, que é por que duraram.

  Ênfase se escreve com dois; palavra estrangeira dispensa marca, porque a
  frase em volta já diz "em inglês". E a questão não desenha marcação nenhuma
  (`qualidade.test.ts`), então lá o asterisco sozinho sai cru do mesmo jeito.

  A conta descarta o que está entre crases, que é código e pode ter `*p` ou
  `*.txt` de verdade. O que sobra precisa de asterisco colado à palavra dos
  dois lados, com espaço ou pontuação por fora — é a forma do itálico, e não a
  de uma conta ou de um curinga.
*/

const ITALICO = /(^|[\s(“"—'])\*(?!\*)[^*\n\s`][^*\n`]{0,80}?[^*\s`]\*(?!\*)(?=[\s.,;:!?)”"—']|$)/;

function textos(raiz: unknown, nome: string): { onde: string; texto: string }[] {
  const achados: { onde: string; texto: string }[] = [];
  const vistos = new WeakSet<object>();
  const andar = (v: unknown, onde: string) => {
    if (typeof v === 'string') { achados.push({ onde, texto: v }); return; }
    if (!v || typeof v !== 'object' || vistos.has(v)) return;
    vistos.add(v);
    for (const [k, x] of Object.entries(v)) if (typeof x !== 'function') andar(x, `${onde}.${k}`);
  };
  andar(raiz, nome);
  return achados;
}

const todos = [
  ...VEREDAS.flatMap(v => textos(v, v.code)),
  ...getOpenSpecialties().flatMap(t => textos(t, t.code)),
];

describe('a prosa não traz itálico de um asterisco só', () => {
  it('há texto para conferir', () => {
    expect(todos.length).toBeGreaterThan(5000);
  });

  it('nenhum texto marca palavra com um asterisco de cada lado', () => {
    const crus = todos
      .filter(({ texto }) => ITALICO.test(texto.replace(/`[^`]*`/g, '``')))
      .map(({ onde, texto }) => `${onde}: ${texto.slice(0, 120)}`);
    expect(crus).toEqual([]);
  });

  /* A trava precisa reconhecer o defeito que ela existe para pegar, e deixar
     passar o asterisco que é código de verdade. */
  it('reconhece o itálico e deixa passar o curinga e o ponteiro', () => {
    expect(ITALICO.test('o CSV, de *valores separados por vírgula*: um arquivo')).toBe(true);
    expect(ITALICO.test('um texto que só *parece* um título')).toBe(true);
    expect(ITALICO.test('a ênfase de **dois** asteriscos')).toBe(false);
    expect(ITALICO.test('ls *.txt e depois *.csv')).toBe(false);
    expect(ITALICO.test('3 * 4 * 5')).toBe(false);
  });
});
