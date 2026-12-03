// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

/*
  A espera vale para a pergunta que foi feita.

  O painel descobre se a pessoa participa do ranking **depois** de montar. Com
  um `loading` solto, no quadro em que `participando` virava verdadeiro ele
  ainda era o `false` da pergunta anterior — "não participa, nada a buscar" —,
  e o painel, que espera tudo para se desenhar inteiro, se desenhava sem a
  colocação e voltava ao esqueleto no quadro seguinte.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const rede = vi.hoisted(() => ({ soltar: [] as (() => void)[] }));
vi.mock('../lib/supabase', () => ({
  supabase: {
    rpc: () => new Promise(res => { rede.soltar.push(() => res({ data: [{ id: 'u1' }] })); }),
  },
}));

const { useMinhasPosicoes } = await import('./useMinhasPosicoes');

let container: HTMLDivElement;
let root: Root;
const quadros: boolean[] = [];

function Sonda({ participando }: { participando: boolean }) {
  const { loading } = useMinhasPosicoes('u1', participando);
  quadros.push(loading);
  return null;
}

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  quadros.length = 0;
  rede.soltar = [];
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe('useMinhasPosicoes', () => {
  it('quem não participa termina de esperar sem buscar nada', () => {
    act(() => root.render(<Sonda participando={false} />));
    expect(quadros[quadros.length - 1]).toBe(false);
    expect(rede.soltar).toHaveLength(0);
  });

  it('ao passar a participar, nenhum quadro diz "pronto" antes de a resposta chegar', async () => {
    act(() => root.render(<Sonda participando={false} />));
    quadros.length = 0;
    act(() => root.render(<Sonda participando />));
    expect(quadros.length).toBeGreaterThan(0);
    expect(quadros.every(q => q)).toBe(true);
    await act(async () => { rede.soltar.forEach(s => s()); });
    expect(quadros[quadros.length - 1]).toBe(false);
  });
});
