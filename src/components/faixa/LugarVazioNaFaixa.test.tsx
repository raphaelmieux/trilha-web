// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import LugarVazioNaFaixa from './LugarVazioNaFaixa';
import type { LugarVazio } from '../../lib/faixa/lugarVazio';

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

/*
  O cartão desenha o que `lugarVazio.ts` calculou. O que se confere aqui é a
  promessa de cada linha: a barra diz o número, o que falta e tem para onde ir
  é link, o que já foi feito não é, e a tranca aparece antes do botão.
*/

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const abrir = (lugar: LugarVazio) =>
  act(() => root.render(<MemoryRouter><LugarVazioNaFaixa lugar={lugar} aoFechar={() => {}} /></MemoryRouter>));

describe('o cartão do lugar vazio', () => {
  it('mostra quanto falta, e só o que falta é link', () => {
    abrir({
      titulo: 'AP034 Internet', subtitulo: 'Trilha', como: 'Concluir a trilha inteira.',
      falta: { feito: 3, alvo: 12, texto: '9 lições faltam.' },
      lista: { rotulo: 'Módulos', itens: [
        { nome: 'Módulo 1 · 4 de 4', feito: true, para: '/licao/a' },
        { nome: 'Módulo 2 · 0 de 4', feito: false, para: '/licao/b' },
      ] },
      caminho: { para: '/licao/b', rotulo: 'Continuar: Lição B' },
    });
    const dialogo = document.body.querySelector('[role="dialog"]')!;
    expect(dialogo.textContent).toContain('3 de 12');
    expect(dialogo.textContent).toContain('9 lições faltam.');
    const links = [...dialogo.querySelectorAll('a')].map(a => a.getAttribute('href'));
    expect(links).toEqual(['/licao/b', '/licao/b']);
    expect(dialogo.textContent).toContain('Continuar: Lição B');
  });

  it('a tranca aparece com o caminho até ela', () => {
    abrir({
      titulo: 'AP035', subtitulo: 'Trilha', como: 'Concluir a trilha inteira.',
      antes: [{ nome: 'AP034 Internet', feito: false, para: '/especialidade/AP034' }],
    });
    const dialogo = document.body.querySelector('[role="dialog"]')!;
    expect(dialogo.textContent).toContain('Antes, conclua');
    expect(dialogo.querySelector('a')?.getAttribute('href')).toBe('/especialidade/AP034');
  });

  it('a janela de calendário diz quando', () => {
    abrir({ titulo: 'Dia do π', subtitulo: 'Curiosidade', como: 'Estudar na semana do Dia do π.', quando: { agora: true, texto: 'A janela está aberta agora.' } });
    const dialogo = document.body.querySelector('[role="dialog"]')!;
    expect(dialogo.textContent).toContain('É agora');
    expect(dialogo.textContent).toContain('A janela está aberta agora.');
  });
});
