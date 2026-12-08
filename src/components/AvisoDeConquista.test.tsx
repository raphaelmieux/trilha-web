// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import AvisoDeConquista from './AvisoDeConquista';
import { anunciarConquistas, ouvirConquistas, type InsigniaConquistada } from '../lib/conquista';

/*
  O aviso no momento da conquista.

  A insígnia era gravada e o assunto morria ali: `evaluateBadges` devolvia
  `void`, e quem ganhava só descobria navegando até a estante, dias depois.
  Recompensa desligada do feito não recompensa o feito.

  O que pode dar errado aqui é calado dos dois lados. Um aviso que não aparece
  deixa tudo exatamente como estava — ninguém reclama de uma notificação que
  nunca existiu. E um que aparece e não sai fica por cima da tela de quem
  voltou a estudar, que é pior do que não ter.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const insignia = (code: string, name: string, extra: Partial<InsigniaConquistada> = {}): InsigniaConquistada => ({
  id: code, code, name, description: `O feito de ${name}.`,
  icon: 'star', tier: 'pesquisador', ...extra,
});

beforeEach(() => {
  vi.useFakeTimers();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => { root.render(<AvisoDeConquista />); });
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
});

const anunciar = (...is: InsigniaConquistada[]) => act(() => { anunciarConquistas(is); });
const avancar = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
const naTela = () => container.textContent ?? '';

describe('o aviso aparece e sai sozinho', () => {
  it('não desenha nada enquanto ninguém conquista', () => {
    expect(naTela()).toBe('');
  });

  it('aparece no instante do anúncio, com os três elementos e nada mais', () => {
    anunciar(insignia('a', 'Primeiro Passo'));

    expect(naTela()).toContain('Primeiro Passo');
    expect(naTela()).toContain('O feito de Primeiro Passo.');
    /* O desenho da insígnia é o terceiro elemento. */
    expect(container.querySelector('svg[role="img"]')).toBeTruthy();
    /* E nada mais: sem botão, sem link. Aviso que pede uma ação vira tarefa,
       e uma tarefa em cima de quem acabou de concluir outra não comemora. */
    expect(container.querySelectorAll('button')).toHaveLength(0);
    expect(container.querySelectorAll('a')).toHaveLength(0);
  });

  it('sai sozinho depois de alguns segundos', () => {
    anunciar(insignia('a', 'Primeiro Passo'));
    expect(naTela()).toContain('Primeiro Passo');

    avancar(6000);
    expect(naTela(), 'o aviso ficou preso na tela').toBe('');
  });

  /* `status`/`polite`, e não `alert`: a conquista é boa notícia, não urgência,
     e `alert` interrompe o leitor de tela no meio da frase de quem está
     lendo a questão seguinte. */
  it('anuncia com educação a quem usa leitor de tela', () => {
    anunciar(insignia('a', 'Primeiro Passo'));
    const palco = container.querySelector('[role="status"]');
    expect(palco).toBeTruthy();
    expect(palco?.getAttribute('aria-live')).toBe('polite');
  });
});

describe('quando caem várias de uma vez', () => {
  /*
    Fechar um módulo pode fechar o degrau de requisitos, o de lições e o de
    ofensiva no mesmo instante. Três avisos empilhados viram um bloco de texto
    que ninguém lê; três em sequência são três comemorações.
  */
  it('mostra uma de cada vez, em fila', () => {
    anunciar(insignia('a', 'Primeira'), insignia('b', 'Segunda'), insignia('c', 'Terceira'));

    expect(naTela()).toContain('Primeira');
    expect(naTela(), 'duas ao mesmo tempo na tela').not.toContain('Segunda');

    avancar(6000);
    expect(naTela()).toContain('Segunda');
    expect(naTela()).not.toContain('Primeira');

    avancar(6000);
    expect(naTela()).toContain('Terceira');

    avancar(6000);
    expect(naTela(), 'a fila não esvaziou').toBe('');
  });

  /*
    `evaluateBadges` é chamada de dois lugares por ação, e as duas podem
    conceder no mesmo instante. O banco tem UNIQUE para isso; a tela não tem,
    e o aviso repetido seria a única marca visível da corrida.
  */
  it('não enfileira a mesma insígnia duas vezes', () => {
    anunciar(insignia('a', 'Primeira'));
    anunciar(insignia('a', 'Primeira'));

    avancar(6000);
    expect(naTela(), 'a mesma insígnia avisou duas vezes').toBe('');
  });
});

describe('o canal entre a lib e a tela', () => {
  /* Anunciar sem ninguém ouvindo não pode estourar: `evaluateBadges` roda em
     `.catch(() => {})` dentro da lib, e pode conceder antes de qualquer tela
     ter montado. */
  it('aguenta anúncio sem assinante', () => {
    expect(() => anunciarConquistas([insignia('z', 'Sozinha')])).not.toThrow();
  });

  it('lista vazia não acorda ninguém', () => {
    const ouviu = vi.fn();
    const parar = ouvirConquistas(ouviu);
    anunciarConquistas([]);
    expect(ouviu).not.toHaveBeenCalled();
    parar();
  });

  /*
    Um assinante que estoure não pode derrubar quem gravou a conquista: a
    insígnia já está no banco, e falhar ao desenhar o aviso não é motivo para
    a chamada que a concedeu falhar.
  */
  it('um assinante quebrado não derruba o anúncio', () => {
    const erro = vi.spyOn(console, 'error').mockImplementation(() => {});
    const bom = vi.fn();
    const pararRuim = ouvirConquistas(() => { throw new Error('quebrei'); });
    const pararBom = ouvirConquistas(bom);

    expect(() => anunciarConquistas([insignia('q', 'Qualquer')])).not.toThrow();
    expect(bom, 'o assinante seguinte não foi avisado').toHaveBeenCalled();

    pararRuim(); pararBom(); erro.mockRestore();
  });

  it('parar de ouvir para de verdade', () => {
    const ouviu = vi.fn();
    ouvirConquistas(ouviu)();
    anunciarConquistas([insignia('q', 'Qualquer')]);
    expect(ouviu).not.toHaveBeenCalled();
  });
});

describe('o aviso não cobre o menu', () => {
  /*
    A barra de navegação é fixa no alto, e o aviso também era: preso em
    `top: 0`, ele tampava Trilhas, Faixa e o nome da pessoa enquanto durava —
    e com três insígnias em fila são quase quinze segundos sem menu.
  */
  const plantarMenu = (fim: number) => {
    const nav = document.createElement('nav');
    nav.className = 'app-nav';
    nav.getBoundingClientRect = () => ({ bottom: fim } as DOMRect);
    document.body.prepend(nav);
    return nav;
  };
  const palco = () => container.querySelector<HTMLElement>('.conquista-palco');

  it('pousa logo abaixo da barra de navegação', () => {
    const nav = plantarMenu(61);
    anunciar(insignia('a', 'Primeira'));
    expect(palco()?.style.top, 'o aviso ficou por cima do menu').toBe('61px');
    nav.remove();
  });

  it('continua abaixo do menu na conquista seguinte da fila', () => {
    const nav = plantarMenu(61);
    anunciar(insignia('a', 'Primeira'), insignia('b', 'Segunda'));
    avancar(6000);
    expect(naTela()).toContain('Segunda');
    expect(palco()?.style.top).toBe('61px');
    nav.remove();
  });

  it('acompanha o menu que muda de altura', () => {
    const nav = plantarMenu(61);
    anunciar(insignia('a', 'Primeira'));
    nav.getBoundingClientRect = () => ({ bottom: 240 } as DOMRect);
    act(() => { window.dispatchEvent(new Event('resize')); });
    expect(palco()?.style.top).toBe('240px');
    nav.remove();
  });

  it('sem barra de navegação, volta ao alto da janela', () => {
    anunciar(insignia('a', 'Primeira'));
    expect(palco()?.style.top).toBe('0px');
  });
});

describe('no laboratório em tela cheia, o aviso vai para o pé', () => {
  /*
    Dentro da moldura o alto é a barra de título e a faixa de opções do
    programa imitado — a matéria, que a moldura não deixa ninguém cobrir. O pé
    é da plataforma, e o aviso pousa logo acima das peças dela, sem tapar o
    caminho de volta nem o botão de entregar.
  */
  const retangulo = (r: Partial<DOMRect>) => () => ({ left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0, ...r } as DOMRect);

  const plantarMoldura = (pecas: Partial<DOMRect>[], coluna: Partial<DOMRect>) => {
    const moldura = document.createElement('div');
    moldura.setAttribute('data-moldura-do-laboratorio', '');
    const programa = document.createElement('div');
    programa.setAttribute('data-programa-da-moldura', '');
    programa.getBoundingClientRect = retangulo(coluna);
    moldura.appendChild(programa);
    for (const p of pecas) {
      const peca = document.createElement('div');
      peca.setAttribute('data-plataforma-no-pe', '');
      peca.getBoundingClientRect = retangulo(p);
      moldura.appendChild(peca);
    }
    document.body.appendChild(moldura);
    return moldura;
  };
  const palco = () => container.querySelector<HTMLElement>('.conquista-palco');

  beforeEach(() => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 720 });
  });

  it('pousa acima da peça mais alta da plataforma, e não no alto', () => {
    /* A cápsula do computador, e uma peça escondida (a bolha do celular,
       `display: none` nessa largura), que mede zero e não conta. */
    const moldura = plantarMoldura(
      [{ top: 640, bottom: 676, width: 400, height: 36 }, { top: 0, height: 0, width: 0 }],
      { left: 0, right: 994, width: 994, height: 720 },
    );
    anunciar(insignia('a', 'Primeira'));
    const p = palco();
    expect(p?.style.bottom, 'o aviso não subiu acima das peças da moldura').toBe('80px');
    expect(p?.style.top, 'o aviso continua no alto, sobre a faixa de opções').toBe('auto');
    expect(p?.className).toContain('conquista-palco-embaixo');
    moldura.remove();
  });

  it('centra na coluna do programa, sem cair sobre o painel de tarefas', () => {
    const moldura = plantarMoldura(
      [{ top: 640, bottom: 676, width: 400, height: 36 }],
      { left: 0, right: 994, width: 994, height: 720 },
    );
    anunciar(insignia('a', 'Primeira'));
    expect(palco()?.style.left).toBe('0px');
    expect(palco()?.style.right, 'o aviso cobre o painel de tarefas').toBe('286px');
    moldura.remove();
  });

  it('a moldura vence a barra de navegação que ela cobre', () => {
    const nav = document.createElement('nav');
    nav.className = 'app-nav';
    nav.getBoundingClientRect = retangulo({ bottom: 61, height: 61, width: 1280 });
    document.body.prepend(nav);
    const moldura = plantarMoldura(
      [{ top: 500, bottom: 700, width: 320, height: 200 }],
      { left: 0, right: 1280, width: 1280, height: 720 },
    );
    anunciar(insignia('a', 'Primeira'));
    expect(palco()?.style.bottom).toBe('220px');
    moldura.remove();
    nav.remove();
  });
});
