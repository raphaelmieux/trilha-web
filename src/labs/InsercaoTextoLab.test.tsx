// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import InsercaoTextoLab from './InsercaoTextoLab';
import { porCursor, tecla, folhaEditavel, digitar } from './tecladoDaFolha';
import { instalarCorretor } from './ortografia';

/*
  A trava que clica do laboratório de inserção da AP043.

  As quatro tarefas são levadas até o fim pelos gestos que o desbravador
  faria — a grade de tamanho da tabela, as guias contextuais que só aparecem
  com o cursor dentro dela, o menu de quebra de texto, o modo de cabeçalho e
  rodapé. Trava de motor não é trava de tela: um botão sem `onClick` deixaria
  `metasDaAp043.test.ts` verde e o laboratório impossível de vencer.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root.render(
      <MemoryRouter>
        <InsercaoTextoLab specialtyCode="AP043" lessonCode="AP043.4-L1" lessonTitle="Inserindo no documento"
          requirementCodes={['AP043-4']} userId="00000000-0000-0000-0000-000000000000" />
      </MemoryRouter>,
    );
  });
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const clicar = (el: Element | null | undefined) => {
  if (!el) throw new Error('não achei o que clicar');
  act(() => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
};
const porTitulo = (t: string) => container.querySelector<HTMLElement>(`[title="${t}"]`);
const guia = (nome: string) => [...container.querySelectorAll('[role="tab"]')].find(g => g.textContent === nome);
const item = (texto: string) => [...container.querySelectorAll<HTMLElement>('[role="menuitem"], [role="menuitemradio"]')]
  .find(b => b.textContent?.startsWith(texto));
const tarefaFeita = (id: string) => container.querySelector<HTMLElement>(`[data-tarefa="${id}"]`)?.dataset.feita === 'sim';

/** Escreve num campo controlado pelo React, pelo setter nativo — `value =` não chega a ele. */
function escrever(campo: HTMLInputElement | null, valor: string) {
  if (!campo) throw new Error('não achei o campo');
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
  act(() => {
    setter.call(campo, valor);
    campo.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

describe('as guias contextuais', () => {
  it('Layout da Tabela só existe com a tabela escolhida, e some ao voltar ao texto', () => {
    expect(guia('Layout da Tabela')).toBeUndefined();
    porCursor(container, 'p2', 'fim');
    clicar(porTitulo('Tabela'));
    clicar(container.querySelector('[aria-label="Tabela de 3 colunas por 3 linhas"]'));
    expect(guia('Layout da Tabela')).toBeDefined();
    clicar(container.querySelector('p[data-bloco="p1"]'));
    expect(guia('Layout da Tabela'), 'o cursor saiu da tabela e a guia ficou').toBeUndefined();
  });
});

describe('o cabeçalho tem modo próprio', () => {
  it('fechado é de leitura e apagado; aberto se escreve e apaga o texto', () => {
    clicar(porTitulo('Cabeçalho'));
    expect(container.querySelector('.wd-faixas-abertas')).not.toBeNull();
    expect(container.querySelector('input[aria-label="Cabeçalho"]')).not.toBeNull();
    clicar(porTitulo('Fechar Cabeçalho e Rodapé'));
    expect(container.querySelector('.wd-faixas-abertas')).toBeNull();
    expect(container.querySelector('input[aria-label="Cabeçalho"]'), 'cabeçalho fechado não se escreve').toBeNull();
    expect(container.querySelector('.wd-faixa-fechada')).not.toBeNull();
  });
});

describe('as quatro tarefas, pelos gestos de verdade', () => {
  it('fecham todas', () => {
    /* A tabela: 3 por 3 depois da frase que anuncia as unidades. */
    porCursor(container, 'p2', 'fim');
    clicar(porTitulo('Tabela'));
    clicar(container.querySelector('[aria-label="Tabela de 3 colunas por 3 linhas"]'));
    clicar(container.querySelector('td[data-celula="2-0"]'));
    clicar(porTitulo('Inserir Abaixo'));
    escrever(container.querySelector('input[aria-label="Linha 4, coluna 1"]'), 'Tucano');
    escrever(container.querySelector('input[aria-label="Linha 4, coluna 2"]'), '11');
    clicar(container.querySelector('td[data-celula="0-2"]'));
    clicar(porTitulo('Excluir'));
    clicar(item('Excluir Colunas'));
    clicar(guia('Design da Tabela'));
    clicar(container.querySelector('[aria-label="Tabela de Lista 3"]'));
    expect(tarefaFeita('tabela')).toBe(true);

    /* A foto, ajustada ao texto. */
    porCursor(container, 'p1', 'fim');
    clicar(container.querySelector('p[data-bloco="p1"]'));
    clicar(guia('Inserir'));
    clicar(porTitulo('Imagens'));
    clicar(item('Este Dispositivo'));
    expect(tarefaFeita('imagem')).toBe(false);
    clicar(porTitulo('Quebra de Texto Automática'));
    clicar(item('Quadrada'));
    expect(tarefaFeita('imagem')).toBe(true);

    /* Cabeçalho, rodapé e número de página. */
    clicar(container.querySelector('p[data-bloco="p1"]'));
    clicar(guia('Inserir'));
    clicar(porTitulo('Cabeçalho'));
    escrever(container.querySelector('input[aria-label="Cabeçalho"]'), 'Clube Falcão Peregrino');
    clicar(porTitulo('Rodapé'));
    escrever(container.querySelector('input[aria-label="Rodapé"]'), 'Unidade Falcão');
    expect(tarefaFeita('cabecalho')).toBe(true);
    clicar(porTitulo('Número de Página'));
    expect(tarefaFeita('numeracao')).toBe(true);
    clicar(porTitulo('Fechar Cabeçalho e Rodapé'));

    const numeros = [...container.querySelectorAll('.wd-campo[data-campo="pagina"]')].map(n => n.textContent);
    expect(numeros, 'o número de página não muda sozinho de folha para folha').toEqual(['1', '2']);
    expect([...container.querySelectorAll('button')].some(b => b.textContent === 'Entregar o documento')).toBe(true);
  });
});

describe('a tabela se percorre pelo teclado, como no Word', () => {
  /*
    O Tab saía da tabela e ia parar na faixa, e a última célula não abria
    linha nova: preencher uma tabela pedia o mouse a cada célula, que não é
    como ninguém preenche uma tabela no Word.
  */
  const celula = (l: number, c: number) =>
    container.querySelector<HTMLInputElement>(`input[aria-label="Linha ${l}, coluna ${c}"]`);
  const teclarNa = (el: HTMLElement, key: string, shift = false) => act(() => {
    el.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey: shift, bubbles: true, cancelable: true }));
  });

  it('inserir a tabela põe o cursor na primeira célula', async () => {
    porCursor(container, 'p2', 'fim');
    clicar(porTitulo('Tabela'));
    clicar(container.querySelector('[aria-label="Tabela de 2 colunas por 2 linhas"]'));
    await act(async () => { await new Promise(r => setTimeout(r, 0)); });
    expect(document.activeElement).toBe(celula(1, 1));
  });

  it('Tab anda, Shift+Tab volta, e o Tab da última célula abre uma linha', async () => {
    porCursor(container, 'p2', 'fim');
    clicar(porTitulo('Tabela'));
    clicar(container.querySelector('[aria-label="Tabela de 2 colunas por 2 linhas"]'));
    act(() => celula(1, 1)!.focus());
    teclarNa(celula(1, 1)!, 'Tab');
    expect(document.activeElement).toBe(celula(1, 2));
    teclarNa(celula(1, 2)!, 'Tab');
    expect(document.activeElement, 'o Tab não desceu para a linha seguinte').toBe(celula(2, 1));
    teclarNa(celula(2, 1)!, 'Tab', true);
    expect(document.activeElement).toBe(celula(1, 2));
    teclarNa(celula(1, 2)!, 'ArrowDown');
    expect(document.activeElement).toBe(celula(2, 2));
    expect(celula(3, 1)).toBeNull();
    teclarNa(celula(2, 2)!, 'Tab');
    await act(async () => { await new Promise(r => setTimeout(r, 0)); });
    expect(celula(3, 1), 'o Tab da última célula não abriu linha').not.toBeNull();
    expect(document.activeElement).toBe(celula(3, 1));
  });
});

describe('o botão direito na folha abre o menu do Word', () => {
  it('Recortar e Copiar dependem de haver seleção, e a mini barra formata', () => {
    porCursor(container, 'p1', 0);
    const abrir = () => act(() => {
      folhaEditavel(container).dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 50, clientY: 50 }));
    });
    abrir();
    const menu = () => document.querySelector<HTMLElement>('.wd-contexto');
    expect(menu(), 'o botão direito não abriu menu nenhum').not.toBeNull();
    const itemDoMenu = (nome: string) => [...menu()!.querySelectorAll<HTMLButtonElement>('.wd-contexto-item')]
      .find(b => b.textContent?.includes(nome))!;
    expect(itemDoMenu('Copiar').disabled, 'Copiar sem nada selecionado').toBe(true);
    expect(itemDoMenu('Colar').disabled).toBe(false);
    act(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
    expect(menu(), 'o Esc não fechou o menu').toBeNull();

    porCursor(container, 'p1', 0, { bloco: 'p1', offset: 4 });
    abrir();
    expect(itemDoMenu('Copiar').disabled).toBe(false);
    const negrito = menu()!.querySelector<HTMLElement>('.wd-contexto-mini [title^="Negrito"]')!;
    act(() => negrito.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    const trecho = folhaEditavel(container).querySelector<HTMLElement>('p[data-bloco="p1"] [data-trecho]')!;
    expect(trecho.style.fontWeight, 'a mini barra não aplicou o negrito na seleção').toBe('700');
  });
});

describe('Ctrl+] e Ctrl+[ mudam o tamanho de um em um ponto', () => {
  it('como no Word, e não pela escada de tamanhos', () => {
    porCursor(container, 'p1', 0, { bloco: 'p1', offset: 4 });
    const tamanho = () => folhaEditavel(container).querySelector<HTMLElement>('p[data-bloco="p1"] [data-trecho]')!.style.fontSize;
    const antes = tamanho();
    tecla(container, ']', { ctrl: true, code: 'BracketRight' });
    const depois = tamanho();
    expect(depois, 'o Ctrl+] não mudou nada').not.toBe(antes);
    tecla(container, '[', { ctrl: true, code: 'BracketLeft' });
    expect(tamanho(), 'o Ctrl+[ não voltou ao tamanho de antes').toBe(antes);
  });
});

/*
  As sugestões de ortografia no botão direito. O dicionário de verdade é o
  Hunspell em WebAssembly, que o jsdom não serve; aqui entra um corretor que
  só não conhece "acampamneto", e o que se confere é o que a folha faz com a
  resposta — o dicionário tem trava própria em ortografia.test.ts.
*/
describe('em cima de uma palavra sublinhada, o botão direito sugere a certa', () => {
  const acrescentadas: string[] = [];
  beforeAll(() => instalarCorretor({
    confere: w => w !== 'acampamneto' || acrescentadas.includes(w),
    sugere: () => ['acampamento', 'acampam neto'],
    acrescentar: w => { acrescentadas.push(w); },
  }));
  afterAll(() => instalarCorretor(null));

  const abrir = () => act(() => {
    folhaEditavel(container).dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 50, clientY: 50 }));
  });
  const menu = () => document.querySelector<HTMLElement>('.wd-contexto');
  const sugestoes = () => [...(menu()?.querySelectorAll<HTMLButtonElement>('.wd-contexto-sugestao') ?? [])].map(b => b.textContent);
  const itemDoMenu = (nome: string) => [...menu()!.querySelectorAll<HTMLButtonElement>('.wd-contexto-item')]
    .find(b => b.textContent?.includes(nome))!;
  const textoDe = (bloco: string) => folhaEditavel(container).querySelector(`p[data-bloco="${bloco}"]`)?.textContent ?? '';

  it('a sugestão escolhida troca a palavra inteira, e o Ctrl+Z a devolve', () => {
    porCursor(container, 'p1', 'fim');
    digitar(container, ' acampamneto');
    porCursor(container, 'p1', textoDe('p1').length - 3);
    abrir();
    expect(sugestoes(), 'o menu não abriu pelas sugestões').toEqual(['acampamento', 'acampam neto']);
    act(() => menu()!.querySelector<HTMLButtonElement>('.wd-contexto-sugestao')!.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    expect(textoDe('p1')).toMatch(/ acampamento$/);
    expect(textoDe('p1')).not.toContain('acampamneto');
    tecla(container, 'z', { ctrl: true });
    expect(textoDe('p1'), 'o Ctrl+Z não devolveu a palavra de antes').toMatch(/ acampamneto$/);
  });

  it('palavra que o dicionário conhece não abre sugestão nenhuma', () => {
    porCursor(container, 'p1', 1);
    abrir();
    expect(menu()).not.toBeNull();
    expect(sugestoes()).toEqual([]);
    expect(menu()!.textContent).not.toContain('Ignorar Tudo');
  });

  it('Ignorar Tudo cala a palavra no documento inteiro, sem mexer no dicionário', () => {
    porCursor(container, 'p1', 'fim');
    digitar(container, ' acampamneto');
    porCursor(container, 'p1', textoDe('p1').length - 3);
    abrir();
    act(() => itemDoMenu('Ignorar Tudo').dispatchEvent(new MouseEvent('click', { bubbles: true })));
    porCursor(container, 'p1', textoDe('p1').length - 3);
    abrir();
    expect(sugestoes(), 'a palavra ignorada voltou a pedir correção').toEqual([]);
    act(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));

    porCursor(container, 'p2', 'fim');
    digitar(container, ' acampamneto');
    porCursor(container, 'p2', textoDe('p2').length - 3);
    abrir();
    expect(sugestoes(), 'Ignorar Tudo deveria valer para o documento inteiro').toEqual([]);
    expect(acrescentadas, 'ignorar não é adicionar ao dicionário').toEqual([]);
  });

  /*
    No celular o botão direito não existe — o Safari nunca dispara
    `contextmenu`, e o do Android em texto é parado para o sistema selecionar —,
    e as sugestões ficavam sem caminho. Como no Word do celular, tocar a palavra
    sublinhada abre o menu por elas.
  */
  describe('no celular', () => {
    const ponteiro = (tipo: string, t: number, pointerType = 'touch') => {
      const ev = new MouseEvent(tipo, { bubbles: true, cancelable: true, clientX: 50, clientY: 50 });
      Object.defineProperty(ev, 'pointerType', { value: pointerType });
      Object.defineProperty(ev, 'timeStamp', { value: t });
      return ev;
    };
    const tocarEm = (palavra: string, duracao = 80, pointerType = 'touch') => {
      const folha = folhaEditavel(container);
      const andar = document.createTreeWalker(folha, NodeFilter.SHOW_TEXT);
      let no: Text | null = null;
      for (let n = andar.nextNode(); n; n = andar.nextNode()) if ((n as Text).data.includes(palavra)) no = n as Text;
      Object.defineProperty(document, 'caretPositionFromPoint', {
        configurable: true, value: () => ({ offsetNode: no, offset: no!.data.indexOf(palavra) + 3 }),
      });
      try {
        act(() => {
          folha.dispatchEvent(ponteiro('pointerdown', 1000, pointerType));
          folha.dispatchEvent(ponteiro('pointerup', 1000 + duracao, pointerType));
        });
      } finally {
        Reflect.deleteProperty(document, 'caretPositionFromPoint');
      }
    };

    it('tocar a palavra sublinhada abre o menu pelas sugestões, e o resto do toque não o fecha', () => {
      porCursor(container, 'p1', 'fim');
      digitar(container, ' acampamneto');
      porCursor(container, 'p1', 1);
      tocarEm('acampamneto');
      expect(sugestoes(), 'o toque na palavra sublinhada não abriu as sugestões').toEqual(['acampamento', 'acampam neto']);
      act(() => folhaEditavel(container).dispatchEvent(new MouseEvent('mousedown', { bubbles: true })));
      expect(menu(), 'o mousedown do próprio toque fechou o menu').not.toBeNull();
    });

    it('tocar uma palavra certa, segurar o dedo ou clicar com o mouse não abrem menu', () => {
      porCursor(container, 'p1', 'fim');
      digitar(container, ' acampamneto');
      tocarEm(textoDe('p1').split(' ')[0]);
      expect(menu(), 'a palavra certa abriu menu').toBeNull();
      tocarEm('acampamneto', 700);
      expect(menu(), 'o toque longo é do sistema, que seleciona').toBeNull();
      tocarEm('acampamneto', 80, 'mouse');
      expect(menu(), 'o clique do mouse só põe o cursor').toBeNull();
    });
  });

  it('Adicionar ao Dicionário ensina a palavra ao corretor', () => {
    porCursor(container, 'p1', 'fim');
    digitar(container, ' acampamneto');
    porCursor(container, 'p1', textoDe('p1').length - 3);
    abrir();
    act(() => itemDoMenu('Adicionar ao Dicionário').dispatchEvent(new MouseEvent('click', { bubbles: true })));
    expect(acrescentadas).toEqual(['acampamneto']);
    porCursor(container, 'p1', textoDe('p1').length - 3);
    abrir();
    expect(sugestoes()).toEqual([]);
  });
});
