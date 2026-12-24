import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  ATALHOS_PEDIDOS, ATALHOS_QUE_CONTAM, DEMONSTRACAO_VAZIA, FERRAMENTAS_PEDIDAS, FERRAMENTAS_QUE_CONTAM,
  METAS_DA_DEMONSTRACAO, atalhosMostrados, faltasDaEscolha, ferramentasMostradas, type Demonstracao, type Escolha,
} from './ferramentasDoPrograma';

/*
  As regras do laboratório do requisito 8 da HM079.

  A trava que importa aqui é a do vocabulário: o laboratório conta o que o
  editor avisa por `aoUsar` e `aoAtalho`, e as duas pontas são textos. Um
  "Conta-gotas" escrito de um jeito no editor e de outro no catálogo não
  estoura nada — a ferramenta deixa de contar, e quem a usou fica uma abaixo
  das vinte sem saber por quê.
*/

const BOA: Escolha = {
  programa: 'inkscape', criterios: ['custo', 'computador'],
  porque: 'Escolhi o Inkscape porque ele é gratuito e o clube não tem dinheiro para licença. Ele roda no computador do clube, que é Linux, e também no notebook de casa, que é Windows.',
};

const demonstracao = (m: Partial<Demonstracao>): Demonstracao => ({ ...DEMONSTRACAO_VAZIA, ...m });

describe('a escolha do programa', () => {
  it('a justificativa que diz o nome e fala dos critérios marcados passa', () => {
    expect(faltasDaEscolha(BOA)).toEqual([]);
  });

  it('o programa pago chamado de gratuito não passa, e dizer que ele não é gratuito passa', () => {
    const errada = { ...BOA, programa: 'illustrator' as const, porque: BOA.porque.replace('Inkscape', 'Illustrator') };
    expect(faltasDaEscolha(errada).join(' ')).toMatch(/não é gratuito/);
    expect(faltasDaEscolha(errada).join(' ')).toMatch(/não roda no Linux/);
    const certa = {
      programa: 'coreldraw' as const, criterios: ['custo' as const, 'formato' as const],
      porque: 'Escolhi o CorelDRAW mesmo ele não sendo gratuito, porque a gráfica da cidade que imprime a faixa do clube pede o arquivo em CDR, e a escola tem a licença paga no laboratório.',
    };
    expect(faltasDaEscolha(certa)).toEqual([]);
  });

  it('cada critério marcado e não explicado vira uma falta, e o texto curto também', () => {
    const f = faltasDaEscolha({ ...BOA, criterios: ['custo', 'idioma'] });
    expect(f).toHaveLength(1);
    expect(f[0]).toMatch(/Idioma e tutoriais/);
    expect(faltasDaEscolha({ ...BOA, porque: 'Escolhi o Inkscape porque é gratuito.' }).join(' ')).toMatch(/25 palavras/);
    expect(faltasDaEscolha({ ...BOA, criterios: ['custo'] }).join(' ')).toMatch(/dois critérios/);
  });

  it('sem o nome do programa no texto não passa', () => {
    expect(faltasDaEscolha({ ...BOA, porque: BOA.porque.replace('o Inkscape', 'ele') }).join(' ')).toMatch(/nome do programa/);
  });
});

describe('as tarefas', () => {
  it('nenhuma abre verde', () => {
    for (const m of METAS_DA_DEMONSTRACAO) expect(m.feita(DEMONSTRACAO_VAZIA), m.id).toBe(false);
  });

  it('a demonstração inteira fecha as três', () => {
    const d = demonstracao({
      escolha: BOA,
      usos: FERRAMENTAS_QUE_CONTAM.slice(0, FERRAMENTAS_PEDIDAS).map(f => f.usos[0]),
      atalhos: ATALHOS_QUE_CONTAM.slice(0, ATALHOS_PEDIDOS).map(a => a.teclas[0]),
    });
    for (const m of METAS_DA_DEMONSTRACAO) expect(m.feita(d), m.id).toBe(true);
  });

  it('unir, subtrair e intersectar são uma ferramenta só, e as duas teclas de refazer um atalho só', () => {
    expect(ferramentasMostradas(['Unir', 'Subtrair', 'Intersectar'])).toHaveLength(1);
    expect(atalhosMostrados(['Ctrl+Y', 'Ctrl+Shift+Z'])).toHaveLength(1);
    const d = demonstracao({ usos: ['Unir', 'Subtrair', 'Intersectar', 'Retângulo'] });
    expect(METAS_DA_DEMONSTRACAO.find(m => m.id === 'ferramentas')!.andamento(d)).toBe('2 de 20');
  });

  it('o catálogo tem folga sobre as vinte, para a escolha ser da pessoa', () => {
    expect(FERRAMENTAS_QUE_CONTAM.length).toBeGreaterThanOrEqual(FERRAMENTAS_PEDIDAS + 8);
    expect(new Set(FERRAMENTAS_QUE_CONTAM.map(f => f.nome)).size).toBe(FERRAMENTAS_QUE_CONTAM.length);
  });
});

describe('o vocabulário do editor', () => {
  const fonte = readFileSync('src/labs/editorDeDesign.tsx', 'utf8');

  it('todo nome de ferramenta do catálogo é um que o editor avisa', () => {
    const avisados = new Set([
      ...[...fonte.matchAll(/usou\((.*?)\);/g)].flatMap(m => [...m[1].matchAll(/'([^']+)'/g)].map(x => x[1])),
      ...[...fonte.matchAll(/aoUsar\?\.\('([^']+)'\)/g)].map(m => m[1]),
      /* As formas avisam pelo nome da tabela, e as booleanas pelo da delas. */
      ...[...fonte.matchAll(/(?:texto|retangulo|elipse|triangulo|poligono|estrela): '([^']+)'/g)].map(m => m[1]),
      'Unir', 'Subtrair', 'Intersectar',
    ]);
    expect(fonte).toMatch(/usou\(NOME_DA_BOOLEANA\[op\]\)/);
    expect(avisados.size, 'a leitura da fonte não achou nada').toBeGreaterThan(20);
    for (const f of FERRAMENTAS_QUE_CONTAM) {
      for (const u of f.usos) expect(avisados.has(u), `o editor nunca avisa "${u}"`).toBe(true);
    }
  });

  it('todo atalho do catálogo é um que o editor avisa', () => {
    /* Os nomes que aparecem dentro de cada chamada, inclusive os da escolha
       entre dois: atalho(e.shiftKey ? 'Shift+setas' : 'Setas'). */
    const avisados = new Set([...fonte.matchAll(/atalho\((.*?)\);/g)].flatMap(m => [...m[1].matchAll(/'([^']+)'/g)].map(x => x[1])));
    expect(avisados.size, 'a leitura da fonte não achou nada').toBeGreaterThan(10);
    const letras = fonte.slice(fonte.indexOf('const LETRAS'), fonte.indexOf('const teclas'));
    for (const a of ATALHOS_QUE_CONTAM) {
      for (const t of a.teclas) {
        const letra = /^(Shift\+)?.$/.test(t);
        const ok = letra
          ? letras.includes(t.startsWith('Shift+') ? `${t.slice(-1) === '~' ? "'~'" : t.slice(-1)}: '` : (t === '\\' ? "'\\\\'" : `${t.toLowerCase()}: '`))
          : avisados.has(t);
        expect(ok, `o editor nunca avisa "${t}"`).toBe(true);
      }
    }
  });
});
