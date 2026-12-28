// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { OBRAS_DE_REFERENCIA } from './referenciasDaHm090';

/*
  O caderno das cinco obras da HM090, preenchido pela tela.

  As regras são conferidas em `obrasDeArteDigital.test.ts`. O que só a tela
  pode errar é o caminho: um campo que não chega ao caderno, a escolha da
  origem que não grava, o botão de abrir a fonte ligado com link nenhum, e a
  entrega que não leva as obras junto.
*/

const gravados = vi.hoisted(() => ({ requisitos: [] as string[], eventos: [] as [string, unknown][] }));
vi.mock('../lib/progress', () => ({
  getSpecialtyId: async () => 'esp-1',
  ensureEnrollment: async () => {},
  updateEnrollmentActivity: async () => {},
  registrarConclusaoDeLicao: async () => {},
  getRequirementId: async (c: string) => `req-${c}`,
  upsertRequirementProgress: async (_u: string, id: string) => { gravados.requisitos.push(id.replace(/^req-/, '')); },
  logActivity: async (_u: string, tipo: string, dados: unknown) => { gravados.eventos.push([tipo, dados]); },
}));

const { default: ObrasDeArteDigitalLab } = await import('./ObrasDeArteDigitalLab');

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const desenhar = () => act(() => {
  root.render(
    <MemoryRouter>
      <ObrasDeArteDigitalLab specialtyCode="HM090" lessonCode="HM090.5-L2" lessonTitle="Apresentando cinco obras de arte digital"
        requirementCodes={['HM090-8.1']} userId="teste" />
    </MemoryRouter>,
  );
});

const achar = <T extends Element = HTMLElement>(sel: string): T => {
  const el = container.querySelector<T>(sel);
  expect(el, `não achei ${sel}`).toBeTruthy();
  return el!;
};
const botao = (texto: RegExp) => [...container.querySelectorAll('button')].find(b => texto.test((b.textContent ?? '').trim()));
const clicar = async (b: Element | undefined | null) => {
  expect(b, 'botão não encontrado').toBeTruthy();
  await act(async () => { (b as HTMLElement).click(); });
};
const campo = (rotulo: string, valor: string) => act(() => {
  const el = achar<HTMLInputElement>(`input[aria-label="${rotulo}"]`);
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, valor);
  el.dispatchEvent(new Event('input', { bubbles: true }));
});
const escolher = (rotulo: string, valor: string) => act(() => {
  const el = achar<HTMLSelectElement>(`select[aria-label="${rotulo}"]`);
  Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(el, valor);
  el.dispatchEvent(new Event('change', { bubbles: true }));
});
const texto = (rotulo: string, valor: string) => act(() => {
  const el = achar(`[role="textbox"][aria-label="${rotulo}"]`);
  el.textContent = valor;
  el.dispatchEvent(new Event('input', { bubbles: true }));
});
const faltam = () => botao(/^Faltam \d+$|^Entregar as obras$/)?.textContent?.trim();

function preencher() {
  OBRAS_DE_REFERENCIA.forEach((o, i) => {
    const n = i + 1;
    campo(`Nome da obra ${n}`, o.titulo);
    campo(`Autor da obra ${n}`, o.autor);
    campo(`Ano da obra ${n}`, o.ano);
    escolher(`Tipo da obra ${n}`, o.tipo);
    campo(`Link da fonte da obra ${n}`, o.link);
    escolher(`De onde é a página da obra ${n}`, o.origem);
    texto(`O que faz a obra ${n} ser arte digital`, o.porQue);
  });
}

beforeEach(() => {
  localStorage.clear();
  gravados.requisitos.length = 0;
  gravados.eventos.length = 0;
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe('o caderno das obras, pela tela', () => {
  it('abre com as cinco fichas vazias e todas as tarefas por fazer', () => {
    desenhar();
    expect(container.querySelectorAll('section[aria-label^="Obra "]')).toHaveLength(5);
    expect(faltam()).toBe('Faltam 6');
    /* Sem link, o botão de abrir a fonte não leva a lugar nenhum. */
    expect(container.querySelectorAll('a[href^="https://"]')).toHaveLength(0);
  });

  it('preenchido pela tela, entrega as cinco obras com a lição e o requisito', async () => {
    desenhar();
    preencher();
    expect(faltam()).toBe('Entregar as obras');
    expect(container.querySelectorAll('a[href^="https://"]')).toHaveLength(5);
    await clicar(botao(/^Entregar as obras$/));
    expect(gravados.requisitos).toEqual(['HM090-8.1']);
    expect(gravados.eventos).toHaveLength(1);
    const [tipo, dados] = gravados.eventos[0] as [string, { lessonCode: string; obras: { titulo: string }[] }];
    expect(tipo).toBe('pesquisa_concluida');
    expect(dados.lessonCode).toBe('HM090.5-L2');
    expect(dados.obras.map(o => o.titulo)).toEqual(OBRAS_DE_REFERENCIA.map(o => o.titulo));
  });

  it('a loja no lugar do museu deixa a tarefa da fonte por fazer', () => {
    desenhar();
    preencher();
    escolher('De onde é a página da obra 3', 'loja');
    expect(faltam()).toBe('Faltam 1');
  });

  it('acrescentar uma sexta obra deixa tirar, e com cinco não', async () => {
    desenhar();
    expect(botao(/^Tirar$/)).toBeUndefined();
    await clicar(botao(/Acrescentar outra obra/));
    expect(container.querySelectorAll('section[aria-label^="Obra "]')).toHaveLength(6);
    await clicar(botao(/^Tirar$/));
    expect(container.querySelectorAll('section[aria-label^="Obra "]')).toHaveLength(5);
  });
});
