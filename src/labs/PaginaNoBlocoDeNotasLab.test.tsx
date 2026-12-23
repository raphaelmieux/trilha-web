// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import PaginaNoBlocoDeNotasLab from './PaginaNoBlocoDeNotasLab';
import { METAS_DA_PAGINA, PAGINA_DE_REFERENCIA } from './paginaNoBlocoDeNotas';

/*
  A página da AP063 escrita no Bloco de Notas e aberta no navegador, clicando.

  `paginaNoBlocoDeNotas.test.ts` confere as tarefas sem tela. Aqui se confere
  o caminho que a pessoa faz: escrever, salvar sem trocar o tipo e cair no
  .html.txt que o Explorador esconde, salvar de novo com "Todos os arquivos",
  achar o arquivo na pasta e abri-lo no navegador.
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
        <PaginaNoBlocoDeNotasLab
          specialtyCode="AP063" lessonCode="AP063.4-L3"
          lessonTitle="Escrevendo a página no bloco de notas"
          requirementCodes={['AP063-3.1']}
          userId="00000000-0000-0000-0000-000000000000" />
      </MemoryRouter>,
    );
  });
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const clicar = (e: Element | null | undefined, nome: string) => {
  expect(e, `não achei "${nome}" na tela`).toBeTruthy();
  act(() => { (e as HTMLElement).click(); });
};
const porTexto = (seletor: string, texto: string) =>
  [...container.querySelectorAll(seletor)].find(e => e.textContent?.trim() === texto);
const programa = (nome: string) => clicar(
  [...container.querySelectorAll('.bn-tarefa')].find(b => b.textContent?.includes(nome)), `programa ${nome}`);

const valor = (el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, v: string) => act(() => {
  const proto = Object.getPrototypeOf(el) as object;
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, v);
  el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
});

const escrever = (texto: string) => {
  const campo = container.querySelector<HTMLTextAreaElement>('textarea.bn-editavel');
  expect(campo, 'o Bloco de Notas não abriu para escrever').toBeTruthy();
  valor(campo!, texto);
  return campo!;
};

const salvarComo = (nome: string, tipo: 'txt' | 'todos') => {
  const campo = container.querySelector<HTMLTextAreaElement>('textarea.bn-editavel')!;
  act(() => { campo.dispatchEvent(new KeyboardEvent('keydown', { key: 'S', ctrlKey: true, shiftKey: true, bubbles: true })); });
  const caixa = container.querySelector('[aria-label="Salvar como"]');
  expect(caixa, 'Ctrl+Shift+S não abriu o Salvar como').toBeTruthy();
  valor(caixa!.querySelector('input')!, nome);
  valor(caixa!.querySelectorAll('select')[0] as HTMLSelectElement, tipo);
  act(() => { (caixa as HTMLFormElement).requestSubmit(); });
  const sim = porTexto('button', 'Sim');
  if (sim) clicar(sim, 'Sim');
};

const linha = (texto: string) =>
  [...container.querySelectorAll('.win-linha')].find(l => l.textContent?.includes(texto));
const abrir = (texto: string) => {
  const l = linha(texto);
  expect(l, `não achei ${texto} na pasta`).toBeTruthy();
  act(() => { l!.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); });
};

const feitas = (): string[] => {
  const verdes: string[] = [];
  for (const m of METAS_DA_PAGINA) {
    const titulo = [...container.querySelectorAll('p')].find(e => e.textContent?.trim() === m.titulo);
    const l = titulo?.parentElement?.parentElement;
    if (l?.firstElementChild?.textContent === '✓') verdes.push(m.id);
  }
  return verdes;
};
const placar = () => container.textContent?.match(/(\d+) de (\d+) concluídas/)?.slice(1, 3);

describe('a página escrita no Bloco de Notas', () => {
  it('abre com todas as tarefas por fazer', () => {
    expect(placar()).toEqual(['0', String(METAS_DA_PAGINA.length)]);
  });

  it('salvar sem trocar o tipo dá .html.txt, que o Explorador esconde e o navegador não abre', () => {
    escrever(PAGINA_DE_REFERENCIA);
    salvarComo('contato.html', 'txt');
    expect(feitas()).not.toContain('extensao');

    programa('Explorador');
    /* Com as extensões escondidas, o arquivo parece a página certa. */
    expect(linha('contato.html')?.textContent).not.toContain('.txt');
    abrir('contato.html');
    expect(container.querySelector('iframe'), 'o .txt abriu no navegador').toBeNull();
  });

  it('com "Todos os arquivos", a página abre no navegador e fecha as tarefas', () => {
    escrever(PAGINA_DE_REFERENCIA);
    salvarComo('contato.html', 'todos');
    expect(feitas()).toContain('extensao');

    programa('Explorador');
    abrir('contato');
    const quadro = container.querySelector('iframe');
    expect(quadro, 'a página não abriu no navegador').toBeTruthy();
    expect(quadro!.getAttribute('srcdoc')).toContain('<footer>');

    const abertas = METAS_DA_PAGINA.map(m => m.id).filter(id => !feitas().includes(id));
    expect(abertas, `${abertas.join(', ')} continuam vermelhas`).toEqual([]);
    expect(porTexto('button', 'Entregar a página')).toBeTruthy();
  });

  it('mudar e salvar não muda o navegador até o F5', () => {
    escrever(PAGINA_DE_REFERENCIA);
    salvarComo('contato.html', 'todos');
    programa('Explorador');
    abrir('contato');
    expect(feitas()).toContain('navegador');

    programa('Bloco de Notas');
    const campo = escrever(PAGINA_DE_REFERENCIA.replace('</footer>', '<p>Novo</p></footer>'));
    act(() => { campo.dispatchEvent(new KeyboardEvent('keydown', { key: 's', ctrlKey: true, bubbles: true })); });
    expect(feitas(), 'o navegador mostrou a mudança sem recarregar').not.toContain('navegador');

    programa('Navegador');
    act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'F5', bubbles: true })); });
    expect(feitas()).toContain('navegador');
  });
});
