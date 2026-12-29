// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import LoginPage from './LoginPage';
import PanoDaEntrada from '../components/entrada/PanoDaEntrada';
import { pecasDaFaixa } from '../lib/faixa/ultimasDaFaixa';
import { colunasDaEmenda, colunasDoPano, filaDoPano } from '../lib/faixa/panoDaEntrada';

/*
  O pano da Faixa atrás do cartão de entrar.

  Ele é enfeite, e as três promessas que fazem dele só enfeite são as que se
  perdem caladas: lido em voz alta, seriam setecentas peças antes do campo de
  e-mail; desenhado dentro da página, ficaria preso no retângulo de qualquer
  ancestral com filtro; e servido a quem pediu para economizar dados, seriam
  cento e tantas imagens que não ensinam nada.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let alvo: HTMLDivElement;
let raiz: Root;
beforeEach(() => {
  alvo = document.createElement('div');
  document.body.appendChild(alvo);
  raiz = createRoot(alvo);
});
afterEach(() => {
  act(() => raiz.unmount());
  alvo.remove();
  Reflect.deleteProperty(navigator, 'connection');
});

/* O lazy() resolve numa volta da fila de tarefas, e não na hora. */
async function esperarOPano() {
  for (let i = 0; i < 50 && !document.querySelector('[data-pano-da-entrada]'); i++) {
    await act(async () => { await new Promise(r => setTimeout(r, 20)); });
  }
}

describe('o pano da tela de entrar', () => {
  it('se desenha no body, calado, com todas as peças e a emenda', () => {
    act(() => raiz.render(<PanoDaEntrada />));
    const pano = document.querySelector('[data-pano-da-entrada]');
    expect(pano?.parentElement).toBe(document.body);
    expect(alvo.contains(pano)).toBe(false);
    expect(pano?.getAttribute('aria-hidden')).toBe('true');
    const colunas = colunasDoPano(filaDoPano(pecasDaFaixa()));
    const emenda = colunasDaEmenda(colunas);
    const esperadas = [...colunas, ...emenda].reduce((s, c) => s + c.pecas.length, 0);
    expect(pano?.querySelectorAll('.fx-peca')).toHaveLength(esperadas);
    // Nada no pano recebe foco: peça da Faixa é botão na Faixa, e aqui não.
    expect(pano?.querySelector('button, a, [tabindex]:not([tabindex="-1"])')).toBeNull();
  });

  it('chega na tela de entrar, e o celular reserva o lugar dele desde o primeiro quadro', async () => {
    act(() => raiz.render(<MemoryRouter><LoginPage /></MemoryRouter>));
    expect(alvo.firstElementChild?.className).toContain('max-sm:pt-');
    await esperarOPano();
    expect(document.querySelector('[data-pano-da-entrada]')).not.toBeNull();
  });

  it('não chega para quem pediu para economizar dados, e o lugar dele não fica vazio', async () => {
    Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true });
    act(() => raiz.render(<MemoryRouter><LoginPage /></MemoryRouter>));
    await act(async () => { await new Promise(r => setTimeout(r, 200)); });
    expect(document.querySelector('[data-pano-da-entrada]')).toBeNull();
    expect(alvo.firstElementChild?.className).not.toContain('max-sm:pt-');
    expect(alvo.textContent).toContain('Entrar');
  });
});
