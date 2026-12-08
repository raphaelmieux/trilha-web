// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import LaboratorioEmTelaCheia, { FUNDO_DA_PLATAFORMA, FUNDO_DO_PROGRAMA } from './LaboratorioEmTelaCheia';

/*
  O aviso de tela pequena promete três coisas ao desbravador: que aparece, que
  não volta na lição seguinte do mesmo programa, e que volta quando o programa
  é outro. As três se equilibram — um aviso que repete vira estorvo, e estorvo
  é o que ensina a não ler avisos; um aviso que nunca mais volta deixa quem
  dispensou no Explorador entrar no editor de código sem ser avisado.

  A largura em si é do CSS (`md:hidden`), e o jsdom não aplica media query.
  O que se confere aqui é a memória.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const PASSOS = ['Abra o menu Arquivo.', 'Escolha Salvar como.'];

const montar = (
  tarefas = [{ id: 't1', titulo: 'Fazer alguma coisa', feita: false }],
  programa = 'explorador',
) => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root.render(
      <MemoryRouter>
        <LaboratorioEmTelaCheia
          trilha="AP041" voltarPara="/especialidade/AP041"
          titulo="Mexendo em pastas e arquivos"
          programa={programa}
          tarefas={tarefas}
        >
          <p>o programa imitado</p>
        </LaboratorioEmTelaCheia>
      </MemoryRouter>,
    );
  });
};

const rerender = (tarefas: { id: string; titulo: string; feita: boolean; passos?: string[] }[]) => {
  act(() => {
    root.render(
      <MemoryRouter>
        <LaboratorioEmTelaCheia
          trilha="AP041" voltarPara="/especialidade/AP041"
          titulo="Mexendo em pastas e arquivos"
          programa="explorador"
          tarefas={tarefas}
        >
          <p>o programa imitado</p>
        </LaboratorioEmTelaCheia>
      </MemoryRouter>,
    );
  });
};

const desmontar = () => {
  act(() => root.unmount());
  container.remove();
};

beforeEach(() => { localStorage.clear(); });
afterEach(() => { localStorage.clear(); });

const botao = (texto: string) =>
  [...container.querySelectorAll('button')].find(b => b.textContent?.includes(texto));

describe('o aviso de tela pequena', () => {
  it('aparece na primeira vez', () => {
    montar();
    expect(container.textContent).toContain('Melhor numa tela maior');
    desmontar();
  });

  it('some ao ser dispensado, e abre a lista de tarefas no lugar', () => {
    montar();
    act(() => { botao('Entendi')!.click(); });
    expect(container.textContent).not.toContain('Melhor numa tela maior');
    expect(container.textContent, 'a bolha abriu').toContain('Fazer alguma coisa');
    desmontar();
  });

  it('não volta na lição seguinte do mesmo programa', () => {
    montar();
    act(() => { botao('Entendi')!.click(); });
    desmontar();

    montar();
    expect(container.textContent).not.toContain('Melhor numa tela maior');
    desmontar();
  });

  /* Dispensar o aviso do Explorador não é dizer que já se conhece o editor de
     código — e é no editor que escrever pelo celular custa mais caro. */
  it('volta quando o laboratório imita outro programa', () => {
    montar(undefined, 'explorador');
    act(() => { botao('Entendi')!.click(); });
    desmontar();

    montar(undefined, 'editor-de-codigo');
    expect(container.textContent).toContain('Melhor numa tela maior');
    desmontar();
  });

  it('aparece de novo quando o navegador não deixa guardar nada', () => {
    const guardar = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw new Error('modo privado'); };
    try {
      montar();
      act(() => { botao('Entendi')!.click(); });
      desmontar();

      montar();
      expect(container.textContent, 'sem memória, o aviso volta — e não quebra').toContain('Melhor numa tela maior');
      desmontar();
    } finally {
      Storage.prototype.setItem = guardar;
    }
  });
});

/* ── O passo a passo ──────────────────────────────────────────────────────── */

describe('o passo a passo de quem travou', () => {
  const comPassos = (feita = false) => [
    { id: 't1', titulo: 'Salvar em pdf', feita, passos: PASSOS },
    { id: 't2', titulo: 'Imprimir', feita: false, passos: ['Menu Arquivo, Imprimir.'] },
  ];

  beforeEach(() => { vi.useFakeTimers(); localStorage.setItem('trilha:aviso-tela-pequena:explorador', '1'); });
  afterEach(() => { vi.useRealTimers(); });

  const correr = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

  /* Não aparecer de saída é metade do ponto: quem está achando sozinho tem o
     direito de achar sozinho. */
  it('não aparece nos primeiros segundos', () => {
    montar(comPassos());
    correr(30_000);
    expect(container.textContent).not.toContain('Travou?');
    desmontar();
  });

  it('é oferecido depois de um tempo sem ninguém concluir nada', () => {
    montar(comPassos());
    correr(95_000);
    expect(container.textContent).toContain('Travou?');
    expect(container.textContent, 'e é convite, não despejo').not.toContain(PASSOS[0]);
    desmontar();
  });

  it('mostra os passos da tarefa da vez quando aberto', () => {
    montar(comPassos());
    correr(95_000);
    act(() => { botao('Travou?')!.click(); });
    for (const passo of PASSOS) expect(container.textContent).toContain(passo);
    expect(container.textContent, 'e só os dela').not.toContain('Menu Arquivo, Imprimir.');
    desmontar();
  });

  /* Concluir a tarefa reinicia a contagem: a próxima começa do zero, e quem
     está indo bem não recebe ajuda que não pediu. */
  it('recolhe e recomeça a contagem quando a tarefa é concluída', () => {
    montar(comPassos());
    correr(95_000);
    act(() => { botao('Travou?')!.click(); });
    expect(container.textContent).toContain(PASSOS[0]);

    rerender(comPassos(true));
    expect(container.textContent, 'sumiu junto com a tarefa').not.toContain('Travou?');
    correr(95_000);
    expect(container.textContent, 'e volta a ser oferecido para a seguinte').toContain('Travou?');
    desmontar();
  });

  it('o passo a passo de qualquer tarefa por fazer está a um clique desde o começo', () => {
    /*
      O convite era só da primeira tarefa por fazer, e só depois de noventa
      segundos: quem empacava na segunda nunca via ajuda nenhuma. Hoje cada
      uma tem o seu, recolhido — convite, e não despejo.
    */
    montar(comPassos());
    const deImprimir = [...container.querySelectorAll<HTMLButtonElement>('aside [data-tarefa="t2"] button')]
      .find(b => b.textContent?.includes('Como fazer?'));
    expect(deImprimir, 'a segunda tarefa não oferece o passo a passo').toBeTruthy();
    expect(container.textContent, 'abriu sozinho').not.toContain('Menu Arquivo, Imprimir.');
    act(() => { deImprimir!.click(); });
    expect(container.textContent).toContain('Menu Arquivo, Imprimir.');
    desmontar();
  });

  it('a tarefa feita de partes diz quanto já foi feito', () => {
    montar([
      { id: 't1', titulo: 'Analisar três mensagens', feita: false, andamento: '2 de 3 conferem' },
      { id: 't2', titulo: 'Outra', feita: true, andamento: 'não aparece' },
    ] as never);
    expect(container.textContent).toContain('2 de 3 conferem');
    expect(container.textContent, 'tarefa feita não precisa de andamento').not.toContain('não aparece');
    desmontar();
  });

  /*
    A dica pedida, item por item. Uma de cada vez, só a pedido, e só sobre o
    que está errado agora: a do item consertado some, e a do seguinte não
    aparece sem alguém pedir — corrigir enquanto a pessoa ainda pensa seria
    responder por ela.
  */
  describe('a dica pedida', () => {
    const DICA_A = 'O logotipo vai para uma faixa de três metros.';
    const DICA_B = 'Uma fotografia tem milhares de cores.';
    const com = (dicas: string[]) => [{ id: 't1', titulo: 'Classificar os usos', feita: false, dicas }] as never;
    const doPainel = (texto: string) => [...container.querySelectorAll<HTMLButtonElement>('aside button')]
      .find(b => b.textContent?.includes(texto));
    const dicasNoPainel = () => [...container.querySelectorAll('aside [data-dica]')].map(p => p.textContent);

    it('não aparece antes de haver o que corrigir', () => {
      montar(com([]));
      expect(doPainel('Pedir uma dica')).toBeUndefined();
      desmontar();
    });

    it('vem uma de cada vez, e só a pedido', () => {
      montar(com([DICA_A, DICA_B]));
      expect(dicasNoPainel(), 'abriu sozinha').toEqual([]);
      act(() => { doPainel('Pedir uma dica')!.click(); });
      expect(dicasNoPainel()).toEqual([DICA_A]);
      act(() => { doPainel('Pedir outra dica')!.click(); });
      expect(dicasNoPainel()).toEqual([DICA_A, DICA_B]);
      expect(doPainel('Pedir outra dica'), 'acabaram as dicas').toBeUndefined();
      desmontar();
    });

    it('a do item consertado some, e a seguinte espera ser pedida', () => {
      montar(com([DICA_A, DICA_B]));
      act(() => { doPainel('Pedir uma dica')!.click(); });
      rerender(com([DICA_B]));
      expect(dicasNoPainel(), 'a dica seguinte apareceu sem ninguém pedir').toEqual([]);
      expect(doPainel('Pedir uma dica')).toBeTruthy();
      rerender([{ id: 't1', titulo: 'Classificar os usos', feita: true, dicas: [DICA_B] }] as never);
      expect(doPainel('Pedir'), 'tarefa feita não oferece dica').toBeUndefined();
      desmontar();
    });
  });

  it('não oferece nada quando a tarefa não trouxe passos', () => {
    montar([{ id: 't1', titulo: 'Fazer alguma coisa', feita: false }]);
    correr(95_000);
    expect(container.textContent).not.toContain('Travou?');
    expect(container.textContent).not.toContain('Como fazer?');
    desmontar();
  });
});

describe('o fundo atrás do conteúdo', () => {
  /* Os cartões da plataforma são translúcidos e o texto deles é quase
     branco: sobre a mesa clara de um programa eles somem. A cor é a base do
     moiré, que é contra o que a escala de texto foi medida. */
  const fundo = (imitaPrograma: boolean) => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => {
      root.render(
        <MemoryRouter>
          <LaboratorioEmTelaCheia trilha="CC-ES009" voltarPara="/vereda/CC-ES009" titulo="Caderno"
            programa="caderno" imitaPrograma={imitaPrograma} tarefas={[{ id: 't1', titulo: 'Escrever', feita: false }]}>
            <p>conteúdo</p>
          </LaboratorioEmTelaCheia>
        </MemoryRouter>,
      );
    });
    const cor = (container.querySelector('.fixed.inset-0') as HTMLElement).style.background;
    desmontar();
    return cor;
  };

  it('tela da plataforma vai sobre a base escura, e programa sobre a mesa clara', () => {
    expect(fundo(false)).toBe(FUNDO_DA_PLATAFORMA);
    expect(fundo(true)).toBe('rgb(230, 230, 230)');
    expect(FUNDO_DO_PROGRAMA.toLowerCase()).toBe('#e6e6e6');
  });

  it('a base escura é a do moiré da folha', () => {
    const folha = readFileSync(resolve(__dirname, '../index.css'), 'utf8');
    expect(folha).toContain(`background: ${FUNDO_DA_PLATAFORMA};`);
  });
});

describe('o toque longo é o botão direito, na moldura inteira', () => {
  /*
    O detector mora aqui, e não em cada menu, para que menu novo funcione no
    celular no dia em que nasce. Se a moldura deixar de instalá-lo, todo menu
    de contexto volta a ser inalcançável no celular, sem nada reprovar no
    computador.
  */
  it('segurar o dedo num elemento do programa dispara o onContextMenu dele', () => {
    vi.useFakeTimers();
    let abriu = 0;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => {
      root.render(
        <MemoryRouter>
          <LaboratorioEmTelaCheia trilha="AP041" voltarPara="/" titulo="t" programa="explorador" tarefas={[]}>
            <div data-alvo onContextMenu={e => { e.preventDefault(); abriu++; }}>linha</div>
          </LaboratorioEmTelaCheia>
        </MemoryRouter>,
      );
    });
    const alvo = container.querySelector('[data-alvo]')!;
    act(() => {
      alvo.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', clientX: 5, clientY: 5 }));
      vi.advanceTimersByTime(600);
    });
    expect(abriu).toBe(1);
    vi.useRealTimers();
    desmontar();
  });
});
