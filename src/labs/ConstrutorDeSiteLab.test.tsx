// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { rodarPaginaNoJsdom } from './paginaNoJsdom';
import { METAS_DO_CONSTRUTOR } from './construtorDeSite';

/*
  O construtor visual da AP064, clicando.

  `construtorDeSite.test.ts` confere as tarefas pelo motor. Aqui se confere o
  caminho que a pessoa faz: pôr os blocos pela lateral, escrever e escolher no
  painel de propriedades, exportar, abrir no navegador e entregar — e o que só
  a tela pode errar: o Delete que tira o bloco, o Ctrl+Z que o devolve, e a
  página que muda depois de exportada pedindo outra exportação.

  O jsdom não roda o `srcdoc` de um `iframe` com sandbox: a conferência recebe
  o executor do jsdom, com a mesma página montada dentro.
*/

const gravados = vi.hoisted(() => ({ requisitos: [] as string[], eventos: [] as [string, Record<string, unknown>][] }));
vi.mock('../lib/progress', () => ({
  getSpecialtyId: vi.fn(async () => 'spec'),
  ensureEnrollment: vi.fn(async () => {}),
  updateEnrollmentActivity: vi.fn(async () => {}),
  registrarConclusaoDeLicao: vi.fn(async () => {}),
  getRequirementId: vi.fn(async (c: string) => c),
  upsertRequirementProgress: vi.fn(async (_u: string, id: string) => { gravados.requisitos.push(id); }),
  logActivity: vi.fn(async (_u: string, tipo: string, dados: Record<string, unknown>) => { gravados.eventos.push([tipo, dados]); }),
}));

import ConstrutorDeSiteLab from './ConstrutorDeSiteLab';

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  localStorage.clear();
  gravados.requisitos = [];
  gravados.eventos = [];
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root.render(
      <MemoryRouter>
        <ConstrutorDeSiteLab specialtyCode="AP064" lessonCode="AP064.5-L2"
          lessonTitle="Montando a página no construtor visual" requirementCodes={['AP064-5.1']}
          userId="00000000-0000-0000-0000-000000000000" rodarCenario={rodarPaginaNoJsdom} />
      </MemoryRouter>,
    );
  });
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const botao = (padrao: RegExp | string) => [...document.body.querySelectorAll('button')]
  .find(b => (typeof padrao === 'string'
    ? b.getAttribute('aria-label') === padrao || b.getAttribute('title') === padrao || b.textContent?.trim() === padrao
    : padrao.test(b.textContent ?? ''))) as HTMLButtonElement | undefined;
const clicar = (alvo: HTMLElement | null | undefined, nome: string) => {
  expect(alvo, `não achei "${nome}" na tela`).toBeTruthy();
  act(() => { alvo!.click(); });
};
const valor = (el: HTMLInputElement | HTMLTextAreaElement | null, v: string) => {
  expect(el).toBeTruthy();
  act(() => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el!) as object, 'value')!.set!.call(el, v);
    el!.dispatchEvent(new Event('input', { bubbles: true }));
  });
};
const porRotulo = (rotulo: string) => container.querySelector(`[aria-label="${rotulo}"]`) as HTMLInputElement | null;
const campoDe = (texto: string) => {
  const label = [...container.querySelectorAll('label')].find(l => l.textContent?.trim() === texto);
  return (label ? container.querySelector(`#${label.getAttribute('for')}`) : null) as HTMLInputElement | HTMLTextAreaElement | null;
};
const marcar = (texto: string) => {
  const label = [...container.querySelectorAll('label.cs-marcar')].find(l => l.textContent?.includes(texto));
  clicar(label?.querySelector('input') as HTMLInputElement | null, texto);
};
const exportar = async () => {
  await act(async () => { botao(/^\s*Exportar$/)!.click(); });
  for (let i = 0; i < 200 && container.textContent?.includes('Conferindo a página exportada'); i++) {
    await act(async () => { await new Promise(r => setTimeout(r, 20)); });
  }
};
const blocos = () => [...container.querySelectorAll('.cs-bloco')].map(b => b.getAttribute('aria-label'));

/** Monta a página do requisito pelos gestos da tela. */
function montar() {
  clicar(botao(/Configurações da página/), 'Configurações da página');
  valor(campoDe('Título da página') as HTMLInputElement, 'Clube Pioneiros — Contato');

  clicar(botao('Adicionar Menu'), 'Adicionar Menu');
  clicar(botao(/Adicionar item/), 'Adicionar item');
  valor(porRotulo('Texto do item 2'), 'Contato');
  valor(porRotulo('Link do item 2'), '#contato');

  clicar(botao('Adicionar Título'), 'Adicionar Título');
  valor(campoDe('Texto') as HTMLTextAreaElement, 'Clube Pioneiros');
  clicar(botao('Centro'), 'Centro');

  clicar(botao('Adicionar Formulário'), 'Adicionar Formulário');
  marcar('Conferir o formato do e-mail');
  valor(campoDe('Aviso depois do envio') as HTMLInputElement, 'Mensagem enviada. Obrigado!');

  clicar(botao('Adicionar Rodapé'), 'Adicionar Rodapé');
  valor(campoDe('Texto') as HTMLTextAreaElement, 'Rua das Acácias, 120 — Sobradinho, DF');
  clicar(botao('Fundo #1B4D3E'), 'Fundo #1B4D3E');
}

describe('o construtor visual, montado e exportado pela tela', () => {
  it('abre com a página vazia e nenhuma tarefa feita', () => {
    expect(container.textContent).toContain('A página está vazia');
    expect(botao(/Entregar a página/)).toBeFalsy();
  });

  it('montar, exportar, abrir no navegador e entregar grava o requisito e o evento com a lição', async () => {
    montar();
    expect(blocos()).toEqual(['Bloco Menu', 'Bloco Título', 'Bloco Formulário', 'Bloco Rodapé']);
    await exportar();
    expect(container.textContent).toContain('A página exportada foi conferida.');
    clicar(botao(/Abrir no navegador/), 'Abrir no navegador');
    expect(container.querySelector('iframe[title="A página exportada"]')).toBeTruthy();
    const entregar = botao(/Entregar a página/);
    expect(entregar, 'a lista não fechou').toBeTruthy();
    await act(async () => { entregar!.click(); });
    expect(gravados.requisitos).toEqual(['AP064-5.1']);
    expect(gravados.eventos).toEqual([['site_lab_completed', { specialtyCode: 'AP064', lessonCode: 'AP064.5-L2' }]]);
    expect(container.textContent).toContain('vencido');
  });

  it('mudar a página depois de exportar pede outra exportação, e o navegador continua com a antiga', async () => {
    montar();
    await exportar();
    clicar(botao(/Abrir no navegador/), 'Abrir no navegador');
    clicar(botao(/Construtor de sites/), 'aba do construtor');
    clicar(container.querySelector('[aria-label="Bloco Rodapé"]') as HTMLElement, 'o rodapé');
    clicar(botao('Sem cor de fundo'), 'Sem cor de fundo');
    expect(botao(/Entregar a página/)).toBeFalsy();
    expect(container.textContent).toContain('Exporte de novo');
    expect(container.textContent).toContain('Mudou desde a exportação');
  });

  it('o Delete tira o bloco escolhido e o Ctrl+Z o devolve', () => {
    clicar(botao('Adicionar Menu'), 'Adicionar Menu');
    clicar(botao('Adicionar Rodapé'), 'Adicionar Rodapé');
    clicar(container.querySelector('[aria-label="Bloco Menu"]') as HTMLElement, 'o menu');
    act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true })); });
    expect(blocos()).toEqual(['Bloco Rodapé']);
    act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true })); });
    expect(blocos()).toEqual(['Bloco Menu', 'Bloco Rodapé']);
  });

  it('Ver código mostra o que o construtor escreveu, sem deixar escrever', () => {
    clicar(botao('Adicionar Rodapé'), 'Adicionar Rodapé');
    clicar(botao(/Ver código/), 'Ver código');
    const editor = container.querySelector('textarea') as HTMLTextAreaElement | null;
    expect(editor?.value).toContain('<footer class="cv-b1">');
    expect(editor?.readOnly).toBe(true);
  });

  it('cada tarefa da tela é uma do motor', () => {
    const titulos = [...container.querySelectorAll('[data-tarefa], li')].map(l => l.textContent ?? '').join('\n');
    for (const m of METAS_DO_CONSTRUTOR) expect(titulos, m.id).toContain(m.titulo);
  });
});
