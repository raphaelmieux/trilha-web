// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import ApresentacaoDeFerramentasLab from './ApresentacaoDeFerramentasLab';
import { CAPTURAS, METAS_DA_APRESENTACAO, type TelaDaCaptura } from './apresentacaoDeFerramentas';

/*
  A apresentação das ferramentas da AP063, montada clicando.

  `apresentacaoDeFerramentas.test.ts` prova que nenhuma tarefa nasce verde e
  que a referência fecha todas. Aqui se confere a ligação entre o botão e a
  apresentação: o slide novo que nasce no lugar certo, a imagem que entra no
  slide da vez, a imagem errada que sai pelo Delete, e a passagem em tela cheia
  que vai do primeiro ao último.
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
        <ApresentacaoDeFerramentasLab
          specialtyCode="AP063" lessonCode="AP063.3-L2"
          lessonTitle="Apresentando as duas ferramentas"
          requirementCodes={['AP063-2.1', 'AP063-2.2']}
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
const porRotulo = (rotulo: string) => container.querySelector(`[aria-label="${rotulo}"]`);
const porTexto = (seletor: string, texto: string) =>
  [...container.querySelectorAll(seletor)].find(e => e.textContent?.trim() === texto);
const guia = (nome: string) => porTexto('.pp-guia', nome);
const itemDeMenu = (texto: string) =>
  [...container.querySelectorAll('.pp-menu-item')].find(e => e.textContent?.trim().startsWith(texto));
const tecla = (key: string) => act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); });

const escreverTitulo = (texto: string) => {
  const campo = [...container.querySelectorAll('.pp-palco [aria-label^="Título do slide"]')].pop() as HTMLElement;
  expect(campo, 'não achei o título do slide').toBeTruthy();
  act(() => { campo.textContent = texto; campo.dispatchEvent(new Event('input', { bubbles: true })); });
};
const escreverCorpo = (texto: string) => {
  const corpo = [...container.querySelectorAll('.pp-palco [aria-label^="Texto do slide"]')].pop() as HTMLElement;
  expect(corpo, 'não achei o corpo do slide').toBeTruthy();
  act(() => { corpo.replaceChildren(document.createTextNode(texto)); });
  act(() => { corpo.dispatchEvent(new Event('input', { bubbles: true })); });
};

const arquivoDa = (tela: TelaDaCaptura) => CAPTURAS.find(c => c.tela === tela)!.arquivo;
const inserirCaptura = (tela: TelaDaCaptura) => {
  clicar(guia('Inserir'), 'guia Inserir');
  clicar(porRotulo('Imagens'), 'Imagens');
  const opcao = [...container.querySelectorAll('[role="option"]')]
    .find(o => o.textContent?.includes(arquivoDa(tela)));
  clicar(opcao, `captura ${tela}`);
  clicar(porTexto('.pp-bt-dialogo', 'Inserir'), 'Inserir');
};

const novoSlide = (titulo: string, corpo: string, tela: TelaDaCaptura) => {
  clicar(guia('Página Inicial'), 'guia Página Inicial');
  clicar(porRotulo('Novo Slide'), 'Novo Slide');
  clicar(itemDeMenu('Título e Conteúdo'), 'Título e Conteúdo');
  escreverTitulo(titulo);
  escreverCorpo(corpo);
  inserirCaptura(tela);
};

const feitas = (): string[] => {
  const verdes: string[] = [];
  for (const m of METAS_DA_APRESENTACAO) {
    const titulo = [...container.querySelectorAll('p')].find(e => e.textContent?.trim() === m.titulo);
    const linha = titulo?.parentElement?.parentElement;
    if (linha?.firstElementChild?.textContent === '✓') verdes.push(m.id);
  }
  return verdes;
};
const placar = () => container.textContent?.match(/(\d+) de (\d+) concluídas/)?.slice(1, 3);

describe('a apresentação das ferramentas se monta clicando', () => {
  it('abre com as tarefas por fazer e um slide só', () => {
    expect(placar()).toEqual(['0', String(METAS_DA_APRESENTACAO.length)]);
    expect(container.querySelectorAll('.pp-tira-item')).toHaveLength(1);
  });

  it('fecha todas seguindo o painel', () => {
    novoSlide('Visual Studio Code', 'No VS Code eu escrevo o HTML e o CSS das páginas do site.', 'vscode');
    novoSlide('Figma', 'No Figma eu desenho as telas do site antes de escrever o código.', 'figma');
    expect(feitas()).toEqual(['slide-do-vscode', 'slide-do-figma', 'telas', 'funcao']);

    tecla('F5');
    expect(container.querySelector('.pp-telao'), 'F5 não abriu a tela cheia').toBeTruthy();
    tecla('ArrowRight');
    tecla('ArrowRight');
    expect(feitas()).toContain('apresentar');
    tecla('Escape');

    expect(placar()).toEqual([String(METAS_DA_APRESENTACAO.length), String(METAS_DA_APRESENTACAO.length)]);
    expect(porTexto('button', 'Entregar a apresentação')).toBeTruthy();
  });

  it('a imagem errada se escolhe no slide e sai pelo Delete', () => {
    novoSlide('Visual Studio Code', 'No VS Code eu escrevo o HTML e o CSS das páginas do site.', 'visual-studio');
    expect(feitas()).not.toContain('telas');
    const img = porRotulo(`Imagem ${arquivoDa('visual-studio')}`) as HTMLElement;
    clicar(img, 'a imagem do slide');
    expect(img.getAttribute('aria-pressed')).toBe('true');
    act(() => { img.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true })); });
    expect(porRotulo(`Imagem ${arquivoDa('visual-studio')}`), 'a imagem continua no slide').toBeNull();
    expect(container.querySelectorAll('.pp-tira-item'), 'o Delete da imagem apagou o slide').toHaveLength(2);
  });

  it('Alterar Imagem troca a escolhida, no mesmo lugar', () => {
    novoSlide('Figma', 'No Figma eu desenho as telas do site antes de escrever o código.', 'bloco-de-notas');
    clicar(porRotulo(`Imagem ${arquivoDa('bloco-de-notas')}`), 'a imagem do slide');
    clicar(guia('Página Inicial'), 'guia Página Inicial');
    clicar(porRotulo('Alterar Imagem'), 'Alterar Imagem');
    const opcao = [...container.querySelectorAll('[role="option"]')].find(o => o.textContent?.includes(arquivoDa('figma')));
    clicar(opcao, 'captura do Figma');
    clicar(porTexto('.pp-bt-dialogo', 'Alterar'), 'Alterar');
    expect(porRotulo(`Imagem ${arquivoDa('figma')}`)).toBeTruthy();
    expect(porRotulo(`Imagem ${arquivoDa('bloco-de-notas')}`)).toBeNull();
  });

  it('apresentar do slide atual não vale pela passagem inteira', () => {
    novoSlide('Visual Studio Code', 'No VS Code eu escrevo o HTML e o CSS das páginas do site.', 'vscode');
    novoSlide('Figma', 'No Figma eu desenho as telas do site antes de escrever o código.', 'figma');
    act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'F5', shiftKey: true, bubbles: true })); });
    tecla('Escape');
    expect(feitas()).not.toContain('apresentar');
  });

  it('mexer depois de apresentar desfaz a tarefa', () => {
    novoSlide('Visual Studio Code', 'No VS Code eu escrevo o HTML e o CSS das páginas do site.', 'vscode');
    novoSlide('Figma', 'No Figma eu desenho as telas do site antes de escrever o código.', 'figma');
    tecla('F5'); tecla('ArrowRight'); tecla('ArrowRight'); tecla('Escape');
    expect(feitas()).toContain('apresentar');
    escreverCorpo('No Figma eu desenho as telas e testo o protótipo antes do código.');
    expect(feitas()).not.toContain('apresentar');
  });
});
