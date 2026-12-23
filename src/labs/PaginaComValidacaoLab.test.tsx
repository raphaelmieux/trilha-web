// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { rodarPaginaNoJsdom } from './paginaNoJsdom';
import { PAGINA_COM_VALIDACAO } from './referenciasDaAp064';
import { DEFINICAO_DA_PAGINA_COM_VALIDACAO } from './paginaComValidacao';

/*
  A página com validação da AP064, clicando.

  `paginaComValidacao.test.ts` confere as tarefas pelo motor. Aqui se confere
  o caminho: escrever nos três arquivos, conferir, ver a lista inteira verde e
  entregar — e a entrega gravar os requisitos e o evento com a lição, que é por
  onde a insígnia acha o laboratório.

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

import PaginaComValidacaoLab from './PaginaComValidacaoLab';

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const REQUISITOS = ['AP064-4.1', 'AP064-4.2', 'AP064-4.3', 'AP064-4.4', 'AP064-4.5', 'AP064-4.6'];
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
        <PaginaComValidacaoLab specialtyCode="AP064" lessonCode="AP064.4-L3"
          lessonTitle="Escrevendo a página com validação" requirementCodes={REQUISITOS}
          userId="00000000-0000-0000-0000-000000000000" rodarCenario={rodarPaginaNoJsdom} />
      </MemoryRouter>,
    );
  });
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const editor = () => container.querySelector('textarea') as HTMLTextAreaElement;
const abrir = (nome: string) => act(() => {
  ([...container.querySelectorAll('.ide-arquivo')].find(b => b.textContent?.trim() === nome) as HTMLButtonElement).click();
});
const escrever = (texto: string) => act(() => {
  const campo = editor();
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(campo, texto);
  campo.dispatchEvent(new Event('input', { bubbles: true }));
});
const botao = (padrao: RegExp) => [...document.body.querySelectorAll('button')]
  .find(b => padrao.test(b.textContent ?? '')) as HTMLButtonElement | undefined;
const conferir = async () => {
  await act(async () => { botao(/^\s*Conferir$/)!.click(); });
  for (let i = 0; i < 200 && botao(/Conferindo/); i++) {
    await act(async () => { await new Promise(r => setTimeout(r, 20)); });
  }
};

const escreverTudo = () => {
  for (const nome of ['index.html', 'estilo.css', 'script.js']) {
    abrir(nome);
    escrever(PAGINA_COM_VALIDACAO[nome]);
  }
};

describe('a página com validação, escrita e conferida pela tela', () => {
  it('abre com os três arquivos e nenhuma tarefa feita', async () => {
    const nomes = [...container.querySelectorAll('.ide-arquivo')].map(b => b.textContent?.trim());
    expect(nomes).toEqual(['index.html', 'estilo.css', 'script.js']);
    await conferir();
    expect(botao(/Faltam/)?.textContent).toContain(String(DEFINICAO_DA_PAGINA_COM_VALIDACAO.metas.length));
  });

  it('escrever a referência, conferir e entregar grava os seis requisitos e o evento com a lição', async () => {
    escreverTudo();
    await conferir();
    const entregar = botao(/Concluir a lição/);
    expect(entregar, 'a lista não fechou').toBeTruthy();
    expect(entregar!.disabled).toBe(false);
    await act(async () => { entregar!.click(); });
    expect(gravados.requisitos).toEqual(REQUISITOS);
    expect(gravados.eventos).toEqual([['site_lab_completed', { specialtyCode: 'AP064', lessonCode: 'AP064.4-L3' }]]);
    expect(container.textContent).toContain('vencido');
    expect(botao(/Voltar para a trilha/)).toBeTruthy();
  });

  it('mudar o código depois de conferir pede outra conferência', async () => {
    escreverTudo();
    await conferir();
    abrir('script.js');
    escrever(`${PAGINA_COM_VALIDACAO['script.js']}\n// mudei\n`);
    expect(botao(/Concluir a lição/)).toBeFalsy();
    expect(container.textContent).toContain('Clique em Conferir de novo');
  });
});
