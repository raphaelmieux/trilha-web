// @vitest-environment jsdom
import { describe, it, expect, afterEach, beforeAll, beforeEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { novaImagem, type Imagem } from './raster';

/*
  O projeto de fotografia da HM090, pela tela.

  As regras são conferidas em `projetoDeFotoDaHm090.test.ts`. O que só a tela
  pode errar é o caminho: abrir a foto do aparelho, recortar, ajustar e
  exportar no editor, declarar a autoria no caderno — e a entrega, que leva as
  medidas e nunca a foto.

  O jsdom não tem canvas: a foto chega desenhada pelo teste, e o desenho na
  tela é desligado, como no teste da CC-DG003.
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

const { default: ProjetoDeFotoLab } = await import('./ProjetoDeFotoLab');

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as HTMLCanvasElement['getContext'];
});

function fotoDeTeste(): Imagem {
  const img = novaImagem(200, 150);
  for (let y = 0; y < 150; y++) {
    for (let x = 0; x < 200; x++) {
      const k = (y * 200 + x) * 4;
      img.px[k] = 50 + Math.round(x / 2); img.px[k + 1] = 70 + Math.round(y / 2); img.px[k + 2] = 110; img.px[k + 3] = 255;
    }
  }
  return img;
}

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  gravados.requisitos.length = 0;
  gravados.eventos.length = 0;
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root.render(
      <MemoryRouter>
        <ProjetoDeFotoLab specialtyCode="HM090" lessonCode="HM090.6-L3" lessonTitle="Tratando uma fotografia de sua autoria"
          requirementCodes={['HM090-13.2']} userId="teste" lerFoto={async () => fotoDeTeste()} />
      </MemoryRouter>,
    );
  });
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
const campo = (rotulo: string, valor: string | number) => escrever(porRotulo(rotulo), String(valor), rotulo);
const menu = (qual: string, comeco: string) => {
  clicar(porTexto('.ft-menu-botao', qual), `o menu ${qual}`);
  clicar(porTexto('.ft-menu-item', comeco), `o item ${comeco}`);
};
const faltam = () => [...container.querySelectorAll('button')].map(b => b.textContent?.trim() ?? '')
  .find(t => /^Faltam \d+$|^Entregar o projeto$/.test(t));

async function abrirAFoto() {
  const entrada = porRotulo('Escolher a foto') as HTMLInputElement;
  expect(entrada, 'não achei a escolha da foto').toBeTruthy();
  Object.defineProperty(entrada, 'files', { value: [new File(['x'], 'trilha.jpg', { type: 'image/jpeg' })], configurable: true });
  await act(async () => { entrada.dispatchEvent(new Event('change', { bubbles: true })); });
}
const exportarComo = (nome: string) => {
  menu('Arquivo', 'Exportar como');
  campo('Nome do arquivo', nome);
  clicar([...container.querySelectorAll('[role="dialog"] button')].find(b => /^(Exportar|Substituir)$/.test(b.textContent ?? '')), 'exportar');
};
function tratarPelaTela() {
  clicar(porRotulo('Recortar (C)'), 'Recortar');
  campo('X do recorte', 20); campo('Y do recorte', 10);
  campo('Largura do recorte', 150); campo('Altura do recorte', 120);
  clicar(botao('Aplicar recorte'), 'aplicar recorte');
  campo('Exposição', 0.8);
  clicar(botao('Aplicar ajustes'), 'aplicar ajustes');
}
function declararNoCaderno() {
  clicar(botao('Abrir o caderno'), 'abrir o caderno');
  clicar([...container.querySelectorAll('label')].find(l => l.textContent?.includes('Fui eu que tirei'))?.querySelector('input'), 'a autoria');
  clicar([...container.querySelectorAll('label')].find(l => l.textContent?.includes('Ninguém aparece'))?.querySelector('input'), 'quem aparece');
  campo('Nome da foto', 'Fim de tarde na trilha');
  act(() => {
    const el = container.querySelector('[role="textbox"][aria-label="O que você fotografou, o que mudou e por quê"]')!;
    el.textContent = 'Fotografei a trilha do acampamento no fim da tarde, recortei o céu vazio e clareei a foto, que estava escura.';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  clicar(botao('Voltar ao editor'), 'voltar ao editor');
}

describe('o projeto de fotografia, pela tela', () => {
  it('abre pedindo a foto, com todas as tarefas por fazer e o aviso de que a foto não sai do aparelho', () => {
    expect(porRotulo('Escolher a foto')).toBeTruthy();
    expect(faltam()).toBe('Faltam 6');
    expect(container.textContent).toContain('não sai do seu aparelho');
  });

  it('a foto aberta, tratada, exportada e declarada se entrega com as medidas, e sem a foto', async () => {
    await abrirAFoto();
    tratarPelaTela();
    exportarComo('trilha-tratada');
    declararNoCaderno();
    expect(faltam()).toBe('Entregar o projeto');
    await act(async () => { (botao('Entregar o projeto') as HTMLElement).click(); });
    expect(gravados.requisitos).toEqual(['HM090-13.2']);
    const [tipo, dados] = gravados.eventos[0] as [string, { lessonCode: string; medidas: { enquadrada: boolean } }];
    expect(tipo).toBe('image_create_completed');
    expect(dados.lessonCode).toBe('HM090.6-L3');
    expect(dados.medidas.enquadrada).toBe(true);
    expect(JSON.stringify(dados)).not.toMatch(/"px"|data:image/);
  });

  it('exportar com o nome da original a apaga, e a tarefa de exportar fica por fazer', async () => {
    await abrirAFoto();
    tratarPelaTela();
    exportarComo('trilha.jpg');
    declararNoCaderno();
    expect(faltam()).toBe('Faltam 1');
  });
});
