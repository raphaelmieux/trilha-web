// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../lib/supabase', () => ({
  supabase: {
    from: () => ({
      select: () => ({ eq: () => ({ eq: () => ({ order: () => ({ limit: async () => ({ data: [], error: null }) }) }) }) }),
    }),
  },
}));

import FerramentasDoProgramaLab from './FerramentasDoProgramaLab';

/*
  O laboratório do requisito 8 da HM079, vencido pelos gestos.

  `ferramentasDoPrograma.test.ts` prova que o catálogo e o editor falam a
  mesma língua; isto prova que dá para chegar às vinte ferramentas e aos cinco
  atalhos pela tela, e que a contagem volta depois de recarregar.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const USUARIO = '00000000-0000-0000-0000-000000000000';
let container: HTMLDivElement;
let root: Root;

const montar = () => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root.render(
      <MemoryRouter>
        <FerramentasDoProgramaLab specialtyCode="HM079" lessonCode="HM079.4-L2"
          lessonTitle="Mostrando os atalhos e as ferramentas do programa"
          requirementCodes={['HM079-8.1', 'HM079-8.2']} userId={USUARIO} />
      </MemoryRouter>,
    );
  });
};
const desmontar = () => { act(() => root.unmount()); container.remove(); };

beforeEach(() => { vi.useFakeTimers({ shouldAdvanceTime: true }); montar(); });
afterEach(() => { desmontar(); localStorage.clear(); vi.useRealTimers(); });

const porRotulo = (r: string) => {
  const e = [...container.querySelectorAll('[aria-label]')].find(x => x.getAttribute('aria-label') === r);
  expect(e, `não achei "${r}"`).toBeTruthy();
  return e as Element;
};
const porTexto = (seletor: string, texto: string) => {
  const e = [...container.querySelectorAll(seletor)].find(x => x.textContent?.trim() === texto);
  expect(e, `não achei "${texto}"`).toBeTruthy();
  return e as Element;
};
const clicar = (e: Element, shiftKey = false) => act(() => { e.dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey })); });
const mesa = () => porRotulo('Mesa de trabalho');
const ponteiro = (alvo: Element, tipo: string, x: number, y: number, extra: PointerEventInit = {}) =>
  act(() => { alvo.dispatchEvent(new PointerEvent(tipo, { bubbles: true, button: 0, clientX: x, clientY: y, ...extra })); });
const arrastar = (alvo: Element, pts: [number, number][], extra: PointerEventInit = {}) => {
  ponteiro(alvo, 'pointerdown', pts[0][0], pts[0][1], extra);
  for (const [x, y] of pts.slice(1)) ponteiro(mesa(), 'pointermove', x, y, extra);
  ponteiro(mesa(), 'pointerup', pts[pts.length - 1][0], pts[pts.length - 1][1], extra);
};
const tecla = (key: string, extra: KeyboardEventInit = {}, tipo = 'keydown') =>
  act(() => { mesa().dispatchEvent(new KeyboardEvent(tipo, { key, bubbles: true, ...extra })); });
const camada = (nome: string, somar = false) => clicar(porTexto('.dz-lista-item', nome), somar);
const naPrancha = (x: number, y: number) => {
  ponteiro(porRotulo('Prancha Ensaio'), 'pointerdown', x, y);
  ponteiro(mesa(), 'pointerup', x, y);
};

function escreverPorque(texto: string) {
  const campo = porRotulo('Por que este programa') as HTMLElement;
  act(() => {
    campo.textContent = texto;
    campo.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

function escolherPrograma() {
  const radio = [...container.querySelectorAll('input[name="programa"]')]
    .find(r => r.closest('label')?.textContent?.includes('Inkscape')) as HTMLInputElement;
  clicar(radio);
  for (const nome of ['Quanto custa', 'Em que computador roda']) {
    clicar([...container.querySelectorAll('input[type="checkbox"]')].find(c => c.closest('label')?.textContent?.includes(nome))!);
  }
  escreverPorque('Escolhi o Inkscape porque ele é gratuito e o clube não tem dinheiro para pagar licença. Ele roda no computador do clube, que é Linux, e no notebook de casa.');
}

describe('o programa na mão', () => {
  it('abre no caderno, com as três tarefas por fazer', () => {
    expect(container.textContent).toContain('O programa que você usaria');
    expect(container.textContent).not.toContain('Entregar a demonstração');
  });

  it('a escolha justificada, cinco atalhos e vinte ferramentas destravam a entrega', () => {
    escolherPrograma();
    clicar(porTexto('button', 'Ir para o editor'));

    /* Desenhar: seis formas, três riscos. */
    tecla('r'); naPrancha(400, 30);
    tecla('e'); naPrancha(500, 30);
    clicar(porRotulo('Triângulo')); naPrancha(430, 100);
    clicar(porRotulo('Polígono')); naPrancha(520, 100);
    clicar(porRotulo('Estrela')); naPrancha(580, 100);
    tecla('t'); naPrancha(300, 10);
    tecla('n');
    arrastar(porRotulo('Área da ferramenta Lápis'), Array.from({ length: 30 }, (_, i) => [200 + i * 4, 200 + (i % 5) * 3] as [number, number]));
    tecla('b');
    arrastar(porRotulo('Área da ferramenta Pincel'), [[200, 240], [240, 250], [280, 245]]);
    clicar(porRotulo('Linha (\\)'));
    arrastar(porRotulo('Área da ferramenta Linha'), [[20, 250], [180, 250]]);

    /* Transformar o sol. */
    camada('Sol');
    clicar(porRotulo('Girar'));
    arrastar(porRotulo('Área da ferramenta Girar'), [[170, 115], [115, 170]]);
    camada('Sol');
    tecla('s');
    arrastar(porRotulo('Área da ferramenta Escala'), [[170, 115], [190, 115]]);
    tecla('o');
    ponteiro(porRotulo('Área da ferramenta Refletir'), 'pointerdown', 100, 100);

    /* Escolher, pintar, combinar. */
    tecla('v');
    ponteiro(container.querySelector('[data-objeto="barraca"]')!, 'pointerdown', 340, 200);
    ponteiro(mesa(), 'pointermove', 360, 200);
    ponteiro(mesa(), 'pointerup', 360, 200);
    camada('Barraca');
    tecla('i');
    ponteiro(container.querySelector('[data-objeto="chao"]')!, 'pointerdown', 100, 300);
    tecla('v');
    camada('Retângulo'); camada('Elipse', true);
    clicar(porRotulo('Unir'));
    camada('Sol'); camada('Barraca', true);
    clicar(porRotulo('Alinhar à esquerda'));
    tecla('g', { ctrlKey: true });
    clicar(porRotulo('Trazer para frente'));

    /* Ver: zoom, mão e guia. */
    tecla('z');
    ponteiro(porRotulo('Área da ferramenta Zoom'), 'pointerdown', 50, 50);
    tecla('h');
    arrastar(mesa(), [[100, 100], [60, 60]]);
    const regua = container.querySelector('[data-regua="h"]')!;
    ponteiro(regua, 'pointerdown', 40, -10);
    ponteiro(mesa(), 'pointermove', 40, 120);
    ponteiro(mesa(), 'pointerup', 40, 120);

    clicar(porTexto('button', 'Abrir o caderno'));
    expect(container.textContent).toMatch(/2[01] de 20 ferramentas/);
    expect(container.textContent).toContain('Entregar a demonstração');
  });

  it('a contagem volta depois de recarregar a página', () => {
    escolherPrograma();
    clicar(porTexto('button', 'Ir para o editor'));
    tecla('r'); naPrancha(400, 30);
    tecla('e'); naPrancha(500, 30);
    act(() => { vi.advanceTimersByTime(1000); });
    desmontar();
    montar();
    expect(container.textContent).toContain('voltou de onde parou');
    clicar(porTexto('button', 'Abrir o caderno'));
    expect(container.textContent).toMatch(/2 de 20 ferramentas e 2 de 5 atalhos/);
  });
});
