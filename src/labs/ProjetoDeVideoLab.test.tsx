// @vitest-environment jsdom
import { describe, it, expect, afterEach, beforeAll, beforeEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { salvarRascunho } from '../lib/rascunho';
import type { Gravar, MidiaLida } from './midiaDoVideo';

/*
  O projeto de vídeo da HM090, pela tela.

  As regras são conferidas em `projetoDeVideoDaHm090.test.ts`. O que só a
  tela pode errar é o caminho inteiro, com os gestos de quem edita: importar
  os próprios arquivos, pôr na linha do tempo, aparar pelo painel, dividir com
  o indicador, ligar com um dissolver, escrever o título e os créditos,
  exportar e assinar — e a entrega, que leva as medidas e não os arquivos.
  E a montagem que volta do rascunho com a mídia off-line, até a pessoa abrir
  os mesmos arquivos de novo.

  O jsdom não tem vídeo nem canvas: quem lê os arquivos e quem grava o vídeo
  entram de mentira, pelas mesmas portas que o laboratório usa na vida.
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

const { default: ProjetoDeVideoLab } = await import('./ProjetoDeVideoLab');
const { contextoInicial } = await import('./projetoDeVideoDaHm090');

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as HTMLCanvasElement['getContext'];
  HTMLMediaElement.prototype.load = () => {};
  HTMLMediaElement.prototype.pause = () => {};
  HTMLMediaElement.prototype.play = () => Promise.resolve();
  URL.revokeObjectURL = () => {};
});

/** O que o leitor de verdade devolve, sem abrir arquivo nenhum: a duração vem no nome. */
const lerMidia = async (arquivo: File): Promise<MidiaLida> => {
  const duracao = Number(/(\d+)s\./.exec(arquivo.name)?.[1] ?? 0);
  if (arquivo.type.startsWith('video/')) {
    return {
      midia: { nome: arquivo.name, bytes: arquivo.size, tipo: 'video', duracao, largura: 1280, altura: 720, temAudio: true },
      fonte: { tipo: 'video', url: `blob:${arquivo.name}`, miniatura: null },
    };
  }
  return {
    midia: { nome: arquivo.name, bytes: arquivo.size, tipo: 'foto', duracao: null, largura: 1600, altura: 1200, temAudio: false },
    fonte: { tipo: 'foto', imagem: document.createElement('canvas'), largura: 1600, altura: 1200, miniatura: null },
  };
};
const gravar: Gravar = async (_m, _f, { aoProgredir }) => {
  aoProgredir(0.5);
  aoProgredir(1);
  return { blob: new Blob(['vídeo'], { type: 'video/webm' }), extensao: 'webm' };
};

let container: HTMLDivElement;
let root: Root;

function montar() {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root.render(
      <MemoryRouter>
        <ProjetoDeVideoLab specialtyCode="HM090" lessonCode="HM090.6-L4" lessonTitle="Montando um vídeo de sua autoria"
          requirementCodes={['HM090-13.3']} userId="teste" lerMidia={lerMidia} gravar={gravar} />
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
    const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype
      : el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, texto);
    el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
  });
};
/** Um campo de tempo vale quando se aperta Enter, como nos programas. */
const escreverTempo = (rotulo: string, texto: string) => {
  escrever(porRotulo(rotulo), texto, rotulo);
  act(() => { porRotulo(rotulo)!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
};
const tecla = (key: string, extra: KeyboardEventInit = {}) =>
  act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...extra })); });
const menu = (qual: string, comeco: string) => {
  clicar(porTexto('.vd-menu-botao', qual), `o menu ${qual}`);
  clicar(porTexto('.vd-menu-item', comeco), `o item ${comeco}`);
};
const feita = (id: string) => container.querySelector(`[data-tarefa="${id}"]`)?.getAttribute('data-feita') === 'sim';
const faltam = () => [...container.querySelectorAll('button')].map(b => b.textContent?.trim() ?? '')
  .find(t => /^Faltam \d+$|^Entregar o projeto$/.test(t));
const cenas = () => [...container.querySelectorAll('[data-cena]')] as HTMLElement[];

const arquivos = () => [
  new File(['x'.repeat(800)], 'trilha-8s.mp4', { type: 'video/mp4' }),
  new File(['y'.repeat(300)], 'barraca.jpg', { type: 'image/jpeg' }),
  new File(['z'.repeat(500)], 'fogueira.jpg', { type: 'image/jpeg' }),
];

async function importar(lista: File[]) {
  const campo = porRotulo('Escolher vídeos e fotos') as HTMLInputElement;
  expect(campo, 'não achei o seletor de arquivos').toBeTruthy();
  Object.defineProperty(campo, 'files', { value: lista, configurable: true });
  await act(async () => { campo.dispatchEvent(new Event('change', { bubbles: true })); });
}

/** Um clique na linha do tempo, com o ponteiro: ela começa no zero da tela, a 40 pixels por segundo. */
function apertar(alvo: Element, x: number) {
  const conteudo = container.querySelector('.vd-conteudo') as HTMLElement;
  conteudo.getBoundingClientRect = () => ({ left: 0, top: 0, width: 2000, height: 120, right: 2000, bottom: 120, x: 0, y: 0, toJSON: () => ({}) });
  act(() => { alvo.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, clientX: x, button: 0 })); });
  act(() => { alvo.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, clientX: x, button: 0 })); });
}

async function montarAsTresCenas() {
  await importar(arquivos());
  for (const nome of ['trilha-8s.mp4', 'barraca.jpg', 'fogueira.jpg']) clicar(porRotulo(`Pôr ${nome} na linha do tempo`), nome);
  expect(cenas()).toHaveLength(3);
}

function editarAsCenas() {
  apertar(cenas()[0], 10);
  escreverTempo('Início no arquivo', '1');
  escreverTempo('Fim no arquivo', '7,5');
  apertar(cenas()[1], 300);
  escreverTempo('Duração', '4');
  apertar(cenas()[2], 420);
  escrever(porRotulo('Transição de entrada'), 'dissolver', 'Transição de entrada');
}

function escreverOsLetreiros() {
  apertar(container.querySelector('.vd-regua')!, 0);
  tecla('t', { ctrlKey: true });
  escrever(porRotulo('Texto do letreiro'), 'Nossa trilha', 'Texto do letreiro');
  menu('Gráficos e títulos', 'Novo letreiro no fim');
  escrever(porRotulo('Texto do letreiro'), 'Gravado e editado por Ana', 'Texto do letreiro');
}

function exportar() {
  menu('Arquivo', 'Exportar vídeo');
  return act(async () => {
    [...container.querySelectorAll('[role="dialog"] button')].find(b => b.textContent === 'Exportar')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
}

function assinarNoCaderno() {
  clicar(botao('Abrir o caderno'), 'abrir o caderno');
  clicar([...container.querySelectorAll('label')].find(l => l.textContent?.includes('Fui eu que gravei'))?.querySelector('input'), 'a autoria');
  clicar([...container.querySelectorAll('label')].find(l => l.textContent?.includes('Ninguém aparece'))?.querySelector('input'), 'quem aparece');
  escrever(porRotulo('Nome do vídeo'), 'Nossa trilha', 'Nome do vídeo');
  act(() => {
    const el = container.querySelector('[role="textbox"][aria-label="O que o vídeo mostra, e por que as cenas estão nessa ordem"]')!;
    el.textContent = 'A caminhada do clube até o acampamento, da trilha até a fogueira, na ordem em que aconteceu.';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  clicar(botao('Voltar ao editor'), 'voltar ao editor');
}

describe('o projeto de vídeo, pela tela', () => {
  it('abre sem mídia e com todas as tarefas por fazer', () => {
    montar();
    expect(faltam()).toBe('Faltam 7');
    expect(cenas()).toHaveLength(0);
    expect(container.textContent).toContain('Importe os vídeos e as fotos que você gravou');
  });

  it('três cenas aparadas, ligadas, com título, créditos, exportadas e assinadas se entregam com as medidas', async () => {
    montar();
    await montarAsTresCenas();
    expect(feita('cenas')).toBe(true);
    expect(container.querySelector('[data-tarefa="aparar"]')?.textContent).toContain('0 de 2 cenas aparadas');

    editarAsCenas();
    expect(feita('aparar')).toBe(true);
    expect(feita('transicao')).toBe(true);
    expect(feita('duracao')).toBe(true);

    escreverOsLetreiros();
    expect(feita('letreiros')).toBe(true);

    await exportar();
    expect(gravados.baixados).toEqual(['meu-video.webm']);
    expect(feita('exportar')).toBe(true);

    assinarNoCaderno();
    expect(faltam()).toBe('Entregar o projeto');
    await act(async () => { (botao('Entregar o projeto') as HTMLElement).click(); });
    expect(gravados.requisitos).toEqual(['HM090-13.3']);
    const [tipo, dados] = gravados.eventos[0] as [string, { lessonCode: string; medidas: Record<string, unknown> }];
    expect(tipo).toBe('image_create_completed');
    expect(dados.lessonCode).toBe('HM090.6-L4');
    expect(dados.medidas).toMatchObject({ cenas: 3, aparadas: 2, transicoes: 1, letreiros: 2, videos: 1, fotos: 2, segundos: 12.5 });
    expect(JSON.stringify(dados)).not.toMatch(/\.mp4|\.jpg|blob:/);
  });

  it('o indicador e o Ctrl+K dividem a cena, e o Ctrl+Z junta de novo', async () => {
    montar();
    await importar(arquivos().slice(0, 1));
    clicar(porRotulo('Pôr trilha-8s.mp4 na linha do tempo'), 'pôr o vídeo');
    apertar(container.querySelector('.vd-regua')!, 120);
    tecla('k', { ctrlKey: true });
    expect(cenas()).toHaveLength(2);
    expect(cenas().map(c => c.getAttribute('aria-label'))).toEqual([
      'Cena 1: trilha-8s.mp4, 0:03,0', 'Cena 2: trilha-8s.mp4, 0:05,0',
    ]);
    tecla('z', { ctrlKey: true });
    expect(cenas()).toHaveLength(1);
  });

  it('mexer depois de exportar pede outra exportação, e a dica diz por quê', async () => {
    montar();
    await montarAsTresCenas();
    await exportar();
    expect(feita('exportar')).toBe(true);
    apertar(cenas()[1], 300);
    escreverTempo('Duração', '5');
    expect(feita('exportar')).toBe(false);
    const cartao = container.querySelector('[data-tarefa="exportar"]')!;
    clicar([...cartao.querySelectorAll('button')].find(b => b.textContent?.includes('Pedir uma dica')), 'pedir uma dica');
    expect(cartao.textContent).toContain('Você mexeu na montagem depois de exportar');
  });

  it('a montagem volta do rascunho com a mídia off-line, e abrir o mesmo arquivo a traz de volta', async () => {
    const ctx = contextoInicial();
    ctx.montagem = {
      formato: 'horizontal',
      midias: [{ id: 'm1', nome: 'barraca.jpg', bytes: 300, tipo: 'foto', duracao: null, largura: 1600, altura: 1200, temAudio: false }],
      cenas: [{ id: 'c1', midia: 'm1', entrada: 0, saida: 4, volume: 1, mudo: false, enquadramento: 'ajustar', transicao: 'corte', duracaoDaTransicao: 1 }],
      letreiros: [],
    };
    salvarRascunho('teste', 'HM090.6-L4', ctx);
    montar();
    expect(container.textContent).toContain('A sua montagem voltou de onde você parou');
    expect(cenas()).toHaveLength(1);
    expect(container.querySelector('.vd-midia')?.getAttribute('data-offline')).toBe('sim');
    expect(container.textContent).toContain('Mídia off-line: 1');

    menu('Arquivo', 'Exportar vídeo');
    const exportarNoDialogo = [...container.querySelectorAll('[role="dialog"] button')].find(b => b.textContent === 'Exportar') as HTMLButtonElement;
    expect(exportarNoDialogo.disabled).toBe(true);
    expect(container.querySelector('[role="dialog"]')?.textContent).toContain('Há mídia off-line: barraca.jpg');
    clicar([...container.querySelectorAll('[role="dialog"] button')].find(b => b.textContent === 'Cancelar'), 'cancelar');

    await importar([arquivos()[1]]);
    expect(container.querySelector('.vd-midia')?.getAttribute('data-offline')).toBe('nao');
    expect(container.querySelectorAll('.vd-midia')).toHaveLength(1);
    expect(container.textContent).not.toContain('Mídia off-line');
  });
});
