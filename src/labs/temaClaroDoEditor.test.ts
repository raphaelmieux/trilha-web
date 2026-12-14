import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CSS_IDE } from './ide';
import { contraste } from '../lib/formaDaInsignia';

/*
  O editor de código mora em programas escuros — o VS Code, o Android Studio —
  e em dois claros: a célula do Jupyter e o script do RStudio. As cores de
  fábrica são do tema escuro, e o caderno da CC-BE004 saiu com o código em
  cinza-claro sobre a célula branca, a 1,4:1. Nada estourava: o texto estava
  lá, e o realce também.
*/

const regra = (seletor: string) => {
  const m = CSS_IDE.match(new RegExp(`${seletor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(?:,[^{]*)?\\{([^}]*)\\}`));
  return m?.[1] ?? '';
};
const cor = (seletor: string) => /color:\s*(#[0-9A-Fa-f]{6})/.exec(regra(seletor))?.[1];

describe('o tema claro do editor', () => {
  const FUNDOS = ['#FFFFFF', '#F7F7F7'];

  it.each(['.ide-claro .ide-realce', '.ide-claro .ide-tag', '.ide-claro .ide-attr', '.ide-claro .ide-val',
    '.ide-claro .ide-com', '.ide-claro .ide-pon', '.ide-claro .ide-num'])('%s se lê no fundo claro', seletor => {
    const c = cor(seletor);
    expect(c, `sem cor para ${seletor}`).toBeTruthy();
    for (const f of FUNDOS) expect(contraste(c!, f), `${seletor} em ${f}`).toBeGreaterThanOrEqual(4.5);
  });

  it('as telas claras vestem o tema claro', () => {
    expect(readFileSync('src/components/LaboratorioDeCaderno.tsx', 'utf8')).toMatch(/jp-entrada ide-claro/);
    expect(readFileSync('src/labs/rstudioJanela.tsx', 'utf8')).toMatch(/ide-claro/);
  });
});
