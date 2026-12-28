// @vitest-environment jsdom
import { describe, it, expect, afterEach, beforeAll, beforeEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { salvarRascunho } from '../lib/rascunho';

/*
  O projeto de animação da HM090, pela tela.

  As regras são conferidas em `projetoDeAnimacaoDaHm090.test.ts`. O que só a
  tela pode errar é o caminho inteiro, feito com os gestos de quem anima:
  desenhar no palco, duplicar o quadro, ligar a casca de cebola, tocar,
  exportar o GIF e assinar no caderno — e a entrega, que leva as medidas e
  não os desenhos. E a animação de uma tarde, que volta do rascunho.

  O jsdom não tem canvas: o desenho na tela é desligado, e o que se confere é
  a folha que o motor pinta, que é a mesma que vai para o GIF.
*/

const gravados = vi.hoisted(() => ({ requisitos: [] as string[], eventos: [] as [string, unknown][], baixados: [] as string[] }));
vi.mock('../lib/progress', () => ({
  getSpecialtyId: async () => 'esp-1',
  ensureEnrollment: async () => {},
  updateEnrollmentActivity: async () => {},
  registrarConclusaoDeLicao: async () => {},
  getRequirementId: async (c: string) => `req-${c}`,
  upsertRequirementProgress: async (_u: string, id: string) => { gravados.requisitos.push(id.replace(/^req-/, '')); },
  logActivity: async (_u: string, tipo: string, dados: unknown) => { gravados.eventos.push([tipo, dados]); },
}));
vi.mock('../lib/imageTools', async original => ({
  ...(await original<typeof import('../lib/imageTools')>()),
  downloadBlob: (_b: Blob, nome: string) => { gravados.baixados.push(nome); },
}));

const { default: ProjetoDeAnimacaoLab } = await import('./ProjetoDeAnimacaoLab');
const { contextoInicial } = await import('./projetoDeAnimacaoDaHm090');

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as HTMLCanvasElement['getContext'];
});

let container: HTMLDivElement;
let root: Root;

function montar() {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root.render(
      <MemoryRouter>
        <ProjetoDeAnimacaoLab specialtyCode="HM090" lessonCode="HM090.6-L5" lessonTitle="Animando quadro a quadro"
          requirementCodes={['HM090-13.4']} userId="teste" />
      </MemoryRouter>,
    );
  });
}

beforeEach(() => {
  localStorage.clear();
  gravados.requisitos.length = 0;
  gravados.eventos.length = 0;
  gravados.baixados.length = 0;
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const porRotulo = (r: string) => container.querySelector(`[aria-label="${r}"]`);
const porTexto = (seletor: string, comeco: string) =>
  [...container.querySelectorAll(seletor)].find(e => e.textContent?.trim().startsWith(comeco));
const botao = (comeco: string) => porTexto('button', comeco);
const clicar = (alvo: Element | null | undefined, nome = '') => {
  expect(alvo, `não achei ${nome || 'o alvo'} na tela`).toBeTruthy();
  act(() => { alvo!.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
};
const escrever = (campo: Element | null | undefined, texto: string, nome: string) => {
  expect(campo, `não achei o campo "${nome}"`).toBeTruthy();
  act(() => {
    const el = campo as HTMLInputElement;
    const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, texto);
    el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
  });
};
const menu = (qual: string, comeco: string) => {
  clicar(porTexto('.an-menu-botao', qual), `o menu ${qual}`);
  clicar(porTexto('.an-menu-item', comeco), `o item ${comeco}`);
};
const feita = (id: string) => container.querySelector(`[data-tarefa="${id}"]`)?.getAttribute('data-feita') === 'sim';
const faltam = () => [...container.querySelectorAll('button')].map(b => b.textContent?.trim() ?? '')
  .find(t => /^Faltam \d+$|^Entregar o projeto$/.test(t));

/** Um traço no palco, com o ponteiro: o palco ocupa 480 por 360 na tela do teste. */
function desenhar(x0: number, y0: number, x1: number, y1: number) {
  const palco = container.querySelector('.an-palco') as HTMLElement;
  expect(palco, 'não achei o palco').toBeTruthy();
  palco.getBoundingClientRect = () => ({ left: 0, top: 0, width: 480, height: 360, right: 480, bottom: 360, x: 0, y: 0, toJSON: () => ({}) });
  const evento = (tipo: string, x: number, y: number) =>
    act(() => { palco.dispatchEvent(new MouseEvent(tipo, { bubbles: true, clientX: x, clientY: y, button: 0 })); });
  evento('pointerdown', x0, y0);
  evento('pointermove', x1, y1);
  evento('pointerup', x1, y1);
}

function animarDozeQuadros() {
  desenhar(30, 180, 50, 180);
  clicar(porTexto('.an-transporte button', 'Casca de cebola'), 'a casca de cebola');
  for (let k = 1; k < 12; k++) {
    clicar(botao('Duplicar'), 'duplicar');
    desenhar(30 + k * 34, 180, 50 + k * 34, 180);
  }
}

function assinarNoCaderno() {
  clicar(botao('Abrir o caderno'), 'abrir o caderno');
  clicar([...container.querySelectorAll('label')].find(l => l.textContent?.includes('Fui eu que desenhei'))?.querySelector('input'), 'a autoria');
  escrever(porRotulo('Nome da animação'), 'A bola que rola', 'Nome da animação');
  act(() => {
    const el = container.querySelector('[role="textbox"][aria-label="O que se move, e por que essa velocidade"]')!;
    el.textContent = 'Uma bola vermelha atravessa a tela, e escolhi a velocidade mais rápida para ela parecer que rola.';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  clicar(botao('Voltar ao animador'), 'voltar ao animador');
}

describe('o projeto de animação, pela tela', () => {
  it('abre com um quadro em branco e todas as tarefas por fazer', () => {
    montar();
    expect(faltam()).toBe('Faltam 6');
    expect(container.querySelectorAll('.an-miniatura')).toHaveLength(1);
    expect(porRotulo('Quadro 1 de 1')).toBeTruthy();
  });

  it('doze quadros desenhados com a casca de cebola, tocados, exportados e assinados se entregam com as medidas', async () => {
    montar();
    animarDozeQuadros();
    expect(container.querySelectorAll('.an-miniatura')).toHaveLength(12);
    escrever(porRotulo('Velocidade'), '24', 'Velocidade');
    clicar(porRotulo('Reproduzir'), 'reproduzir');
    await act(async () => { await new Promise(r => setTimeout(r, 650)); });
    clicar(porRotulo('Parar'), 'parar');

    menu('Arquivo', 'Exportar GIF animado');
    escrever(porRotulo('Nome do arquivo'), 'A bola que rola', 'Nome do arquivo');
    clicar([...container.querySelectorAll('[role="dialog"] button')].find(b => b.textContent === 'Exportar'), 'exportar');
    expect(gravados.baixados).toEqual(['a-bola-que-rola.gif']);

    assinarNoCaderno();
    expect(faltam()).toBe('Entregar o projeto');
    await act(async () => { (botao('Entregar o projeto') as HTMLElement).click(); });
    expect(gravados.requisitos).toEqual(['HM090-13.4']);
    const [tipo, dados] = gravados.eventos[0] as [string, { lessonCode: string; medidas: Record<string, unknown> }];
    expect(tipo).toBe('image_create_completed');
    expect(dados.lessonCode).toBe('HM090.6-L5');
    expect(dados.medidas).toMatchObject({ quadros: 12, qps: 24, comCebola: 11 });
    expect(JSON.stringify(dados)).not.toMatch(/gestos|pontos/);
  });

  it('mexer depois de exportar pede outra exportação, e a dica diz por quê', () => {
    montar();
    animarDozeQuadros();
    menu('Arquivo', 'Exportar GIF animado');
    clicar([...container.querySelectorAll('[role="dialog"] button')].find(b => b.textContent === 'Exportar'), 'exportar');
    expect(feita('exportar')).toBe(true);
    desenhar(400, 40, 420, 40);
    expect(feita('exportar')).toBe(false);
    const cartao = container.querySelector('[data-tarefa="exportar"]')!;
    clicar([...cartao.querySelectorAll('button')].find(b => b.textContent?.includes('Pedir uma dica')), 'pedir uma dica');
    expect(cartao.textContent).toContain('Você mexeu na animação depois de exportar');
  });

  it('desfazer volta o traço, e Ctrl+Z faz o mesmo', () => {
    montar();
    desenhar(30, 180, 50, 180);
    expect(feita('quadros')).toBe(false);
    expect(container.querySelector('[data-tarefa="quadros"]')?.textContent).toContain('1 de 12 desenhados');
    act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true })); });
    expect(container.querySelector('[data-tarefa="quadros"]')?.textContent).toContain('0 desenhados — 1 em branco');
  });

  it('a animação volta do rascunho, e a tela diz que voltou', () => {
    const ctx = contextoInicial();
    ctx.animacao.quadros.push({ id: 'b', gestos: [{ tipo: 'traco', cor: 1, espessura: 6, pontos: [10, 10, 90, 90] }] });
    salvarRascunho('teste', 'HM090.6-L5', ctx);
    montar();
    expect(container.querySelectorAll('.an-miniatura')).toHaveLength(2);
    expect(container.textContent).toContain('A sua animação voltou de onde você parou');
  });
});
