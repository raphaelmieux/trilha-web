// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import QuestionRenderer from './QuestionRenderer';
import { checkAnswer } from '../../lib/checkAnswer';
import type { Question } from '../../types';

/*
  A questão de ligar com respostas que se repetem.

  Quando dois pares levam ao mesmo lado direito, o menu de cada linha listava
  a resposta duas vezes. Quem lia "Download, Upload, Download, Upload" ia
  procurar a diferença entre os dois Upload, que não existe.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const questao: Question = {
  id: 'Q', type: 'matching', prompt: 'Ligue cada ação à direção dela',
  data: {
    pairs: [
      { left: 'Baixar um jogo', right: 'Download' },
      { left: 'Enviar foto por e-mail', right: 'Upload' },
      { left: 'Ouvir música salva no celular', right: 'Download' },
      { left: 'Postar vídeo', right: 'Upload' },
    ],
  },
};

let container: HTMLDivElement;
let root: Root;
let ultimaResposta: unknown = null;

beforeEach(() => {
  ultimaResposta = null;
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root.render(
      <QuestionRenderer question={questao} answer={undefined} showFeedback={false}
        onAnswer={r => { ultimaResposta = r; }} />,
    );
  });
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const menus = () => [...container.querySelectorAll('select')];

describe('ligar com respostas repetidas', () => {
  it('lista cada resposta uma vez só', () => {
    expect(menus()).toHaveLength(4);
    for (const menu of menus()) {
      const opcoes = [...menu.options].map(o => o.value).filter(Boolean).sort();
      expect(opcoes).toEqual(['Download', 'Upload']);
    }
  });

  it('a mesma resposta serve a duas linhas, e a questão fecha certa', () => {
    const escolher = (menu: HTMLSelectElement, valor: string) => act(() => {
      const definir = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!;
      definir.call(menu, valor);
      menu.dispatchEvent(new Event('change', { bubbles: true }));
    });
    const [a, b, c, d] = menus();
    escolher(a, 'Download');
    escolher(b, 'Upload');
    escolher(c, 'Download');
    escolher(d, 'Upload');
    const confirmar = [...container.querySelectorAll('button')].find(x => /confirmar/i.test(x.textContent ?? ''))!;
    act(() => confirmar.click());
    expect(ultimaResposta).not.toBeNull();
    expect(checkAnswer(questao, ultimaResposta as never)).toBe(true);
  });
});
