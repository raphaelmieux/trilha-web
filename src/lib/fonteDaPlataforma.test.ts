import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import postcss, { type Root } from 'postcss';
import { ORCAMENTO_DA_FOLHA, folhaPublicada } from './folhaPublicada';

/*
  A letra da plataforma é a Archivo, e o título de tela é a Archivo Black em
  caixa alta. Quatro coisas desfazem isso em silêncio, e cada uma tem conta
  aqui:

  - o arquivo trocado. São os recortes latinos que o Google Fonts serve, e
    recortar é modificar: a OFL só deixa a versão modificada usar o nome
    quando o autor não reservou nome nenhum. A Archivo e a Archivo Black não
    reservam — a Cascadia Code reserva, e por isso ela vai inteira. Trocar o
    arquivo por outro, ou a licença por uma que reserve o nome, tem de passar
    por aqui;
  - o programa imitado mudando de letra junto. O laboratório que imita o
    Windows diz Segoe UI, mas o que não diz nada herdava a Helvetica do corpo,
    e sem a regra da moldura herdaria a Archivo;
  - o título do programa imitado virando placa: o "Título 1" do Word em
    Archivo Black maiúscula deixa de ser o que o desbravador vai reconhecer;
  - a marca em caixa alta dentro de um título: "TOKEN.WEB()" não é o nome.
*/

const RAIZ = resolve(__dirname, '../..');

/* O recorte latino de cada uma, como o Google Fonts o serve, sem alteração. */
const ARQUIVOS: Record<string, { impressao: string; licenca: string; familia: string }> = {
  'archivo-latin.woff2': {
    impressao: '8f704806dbedeaaeca334b11ec348bc3ac3a439d6431544b3afb54f534ee4967',
    licenca: 'OFL-Archivo.txt',
    familia: 'Archivo',
  },
  'archivo-black-latin.woff2': {
    impressao: '25f33e61cf995abd6be62931cf03bf427286259177b43618cc410ee0157cfd30',
    licenca: 'OFL-ArchivoBlack.txt',
    familia: 'Archivo Black',
  },
};

let css: Root;
beforeAll(async () => {
  css = postcss.parse(await folhaPublicada());
}, ORCAMENTO_DA_FOLHA);

/** As declarações de toda regra cujo seletor é exatamente este. */
function declaracoes(seletor: string): Record<string, string> {
  const saida: Record<string, string> = {};
  css.walkRules(regra => {
    if (regra.selector.replace(/\s+/g, ' ').trim() !== seletor) return;
    regra.walkDecls(d => { saida[d.prop] = d.value; });
  });
  return saida;
}

function token(nome: string): string {
  let valor = '';
  css.walkDecls(nome, d => { valor = d.value; });
  return valor;
}

describe('a letra da plataforma', () => {
  it('é declarada na folha com os arquivos que viajam com ela', () => {
    const folha = readFileSync(resolve(RAIZ, 'src/index.css'), 'utf8');
    for (const [nome, { impressao }] of Object.entries(ARQUIVOS)) {
      expect(folha, `a folha não declara ${nome}`).toContain(`/assets/fonts/${nome}`);
      const bytes = readFileSync(resolve(RAIZ, 'public/assets/fonts', nome));
      const calculada = createHash('sha256').update(bytes).digest('hex');
      expect(calculada, `${nome} não é o arquivo conferido — troque a impressão só depois de ler a licença dele`)
        .toBe(impressao);
    }
  });

  it('viaja com uma licença que deixa recortar sem trocar o nome', () => {
    for (const [nome, { licenca, familia }] of Object.entries(ARQUIVOS)) {
      const texto = readFileSync(resolve(RAIZ, 'public/assets/fonts', licenca), 'utf8');
      expect(texto, `${licenca} não é a OFL 1.1`).toContain('SIL OPEN FONT LICENSE Version 1.1');
      expect(texto, `${licenca} não diz de quem é a ${familia}`).toContain(`The ${familia} Project Authors`);
      expect(texto,
        `${licenca} reserva um nome: ${nome} é um recorte e não pode mais se chamar ${familia}`)
        .not.toMatch(/with Reserved Font Name/i);
    }
  });

  it('o corpo e o título usam as duas, com a letra de antes por trás', () => {
    const corpo = token('--fonte-da-plataforma');
    const titulo = token('--fonte-de-titulo');
    expect(corpo.startsWith("'Archivo',")).toBe(true);
    expect(titulo.startsWith("'Archivo Black',")).toBe(true);
    // Enquanto a letra não chega, e onde ela não chegar, o texto sai na Helvetica.
    expect(corpo).toMatch(/Helvetica.*sans-serif$/);
    expect(declaracoes('body')['font-family']).toBe('var(--fonte-da-plataforma)');
  });

  it('o título de tela é placa, e o do programa imitado e o do relatório não', () => {
    let achado: { seletor: string; decl: Record<string, string> } | null = null;
    css.walkRules(regra => {
      if (/font-family:\s*var\(--fonte-de-titulo\)/.test(regra.toString()) && /h1/.test(regra.selector)) {
        const decl: Record<string, string> = {};
        regra.walkDecls(d => { decl[d.prop] = d.value; });
        achado = { seletor: regra.selector, decl };
      }
    });
    expect(achado, 'nenhuma regra põe a Archivo Black nos títulos').not.toBeNull();
    const { seletor, decl } = achado!;
    expect(seletor).toContain('[data-programa-da-moldura] *');
    expect(seletor).toContain('.report-doc *');
    expect(decl['text-transform']).toBe('uppercase');
    // A Black tem um peso só: pedir 700 sem isto engrossa a letra à mão.
    expect(decl['font-synthesis']).toBe('none');
  });

  it('o programa imitado continua com a letra de antes', () => {
    const programa = declaracoes('[data-programa-da-moldura]')['font-family'] ?? '';
    expect(programa, 'a moldura não devolve a letra de antes ao programa imitado').toMatch(/^"?'?Helvetica Neue/);
    expect(programa).not.toMatch(/Archivo/);
  });

  it('a marca não muda de caixa dentro de um título', () => {
    expect(declaracoes('.marca')['text-transform']).toBe('none');
    expect(declaracoes('.marca-inline')['text-transform']).toBe('none');
  });
});
