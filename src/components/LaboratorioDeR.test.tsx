// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import LaboratorioDeR from './LaboratorioDeR';
import type { Vereda } from '../curriculum/veredas';
import { LICOES_DA_CC_BE005, type ArquivoDoIbge, type LicaoDaCcBe005 } from '../labs/metasDaCcBe005';
import { REFERENCIAS_DA_CC_BE005 } from '../labs/referenciasDaCcBe005';
import { opcoesDoRDeTeste, sessaoDoRDeTeste } from '../labs/rDeTeste';
import { SessaoDoR } from '../labs/nucleoDoR';

/*
  O RStudio da CC-BE005, clicado.

  As tarefas são conferidas no R de verdade em `metasDaCcBe005.test.ts`. O que
  só a tela pode errar é o caminho até lá: o Ctrl+Enter mandar a instrução
  inteira e descer, o Source valer só para o script de agora, o gráfico ir
  para o Plots e o View() abrir a tabela, o Upload e a Nova tabela gravarem
  na pasta dados/. Cada lição é levada até o fim pelas teclas que o
  desbravador daria.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const criarSessao = () => sessaoDoRDeTeste(30_000);
const carregarDado = async (a: ArquivoDoIbge) => new Uint8Array(readFileSync(`public/assets/dados/ibge/${a}`));
const vereda = { id: 'ccbe005', code: 'CC-BE005', name: 'R' } as unknown as Vereda;

let container: HTMLDivElement;
let root: Root;

/* O jsdom não faz imagem de bytes: o navegador faz, e a tela só precisa de um endereço. */
let imagens = 0;
URL.createObjectURL ??= () => `blob:teste/${++imagens}`;
URL.revokeObjectURL ??= () => {};

beforeEach(() => {
  localStorage.clear();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const assentar = async (ms = 30) => { await act(async () => { await new Promise(r => setTimeout(r, ms)); }); };

/** Espera o R ficar livre: o console volta a ter a linha de digitar. */
async function esperarOcioso(limite = 60_000) {
  const ate = Date.now() + limite;
  for (;;) {
    await assentar(40);
    if (container.querySelector('textarea[aria-label="Console do R"]')) return;
    if (Date.now() > ate) throw new Error('o R não ficou livre');
  }
}

const desenhar = async (licao: LicaoDaCcBe005, aoVencer = vi.fn()) => {
  act(() => {
    root.render(
      <MemoryRouter>
        <LaboratorioDeR vereda={vereda} licao={{ id: `lab-${licao}`, titulo: `Lição ${licao}`, licao }} userId="teste"
          aoVencer={aoVencer} aoSair={() => {}} criarSessao={criarSessao} carregarDado={carregarDado} />
      </MemoryRouter>,
    );
  });
  await esperarOcioso();
  return aoVencer;
};

const botao = (rotulo: RegExp) => [...container.querySelectorAll('button')]
  .find(b => rotulo.test(b.getAttribute('aria-label') ?? '') || rotulo.test((b.textContent ?? '').trim()));
const clicar = async (b: Element | undefined | null) => {
  expect(b, 'botão não encontrado').toBeTruthy();
  await act(async () => { (b as HTMLElement).click(); });
  await assentar();
};
const setar = (campo: HTMLTextAreaElement | HTMLInputElement, valor: string) => act(() => {
  const proto = campo instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(campo, valor);
  campo.dispatchEvent(new Event('input', { bubbles: true }));
});
const tecla = async (alvo: HTMLElement, key: string, extra: KeyboardEventInit = {}) => {
  await act(async () => { alvo.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...extra })); });
  await assentar();
};
const concluir = () => botao(/^(Concluir a lição|Faltam \d+)$/) as HTMLButtonElement;
const editor = () => container.querySelector<HTMLTextAreaElement>('.rs-editor textarea')!;
const consoleTexto = () => container.querySelector('.rs-console')!.textContent ?? '';
const aba = (nome: string) => [...container.querySelectorAll<HTMLElement>('[role="tab"]')].find(a => (a.textContent ?? '').startsWith(nome));

/** Ctrl+Enter do começo ao fim do script, uma instrução por vez. */
async function rodarComCtrlEnter() {
  const campo = editor();
  campo.focus();
  campo.setSelectionRange(0, 0);
  for (let vezes = 0; vezes < 60 && campo.selectionStart < campo.value.length; vezes++) {
    await tecla(campo, 'Enter', { ctrlKey: true });
    await esperarOcioso();
  }
}

async function enviarArquivo(nome: string, conteudo: string) {
  const entrada = container.querySelector<HTMLInputElement>('input[type="file"]')!;
  const arquivo = new File([conteudo], nome, { type: 'text/csv' });
  Object.defineProperty(entrada, 'files', { value: [arquivo], configurable: true });
  await act(async () => { entrada.dispatchEvent(new Event('change', { bubbles: true })); });
  for (let i = 0; i < 100 && !/Gravado em|Já existe/.test(container.textContent ?? ''); i++) await assentar(40);
}

const LICOES = Object.keys(LICOES_DA_CC_BE005) as LicaoDaCcBe005[];

describe('o RStudio da CC-BE005, levado até o fim pelas teclas', () => {
  it.each(LICOES)('%s', async licao => {
    const aoVencer = await desenhar(licao);
    const ref = REFERENCIAS_DA_CC_BE005[licao];
    const d = LICOES_DA_CC_BE005[licao];
    expect(concluir().textContent).toMatch(/^Faltam/);
    if (ref.proprios) {
      await clicar(aba('Files'));
      await enviarArquivo(ref.proprios.arquivo, ref.proprios.conteudo);
    }
    for (const [nome, texto] of Object.entries(ref.textos ?? {})) {
      await clicar(aba(nome));
      setar(editor(), texto);
    }
    await clicar(aba(d.script));
    setar(editor(), ref.script);
    await rodarComCtrlEnter();
    expect([...container.querySelectorAll('.rs-linha[data-tipo="erro"]')].map(l => l.textContent).filter(t => /^Error/.test(t ?? ''))).toEqual([]);
    await clicar(botao(/^Source$/));
    await esperarOcioso();
    expect(concluir().textContent).toBe('Concluir a lição');
    await clicar(concluir());
    expect(aoVencer).toHaveBeenCalled();
  }, 180_000);
});

describe('a tela do RStudio', () => {
  it('o Ctrl+Enter no meio de um ggplot manda o gráfico inteiro, e ele vai para o Plots', async () => {
    await desenhar('distribuicao');
    setar(editor(), 'library(ggplot2)\nd <- data.frame(x = 1:50)\nggplot(d, aes(x)) +\n  geom_histogram(bins = 10)\n');
    await rodarComCtrlEnter();
    expect(consoleTexto()).toContain('+   geom_histogram(bins = 10)');
    expect(container.querySelector('.rs-grafico img')).toBeTruthy();
    expect(aba('Plots')!.getAttribute('aria-selected')).toBe('true');
  }, 60_000);

  it('o que se desenha por cima troca a imagem, e não acrescenta outra', async () => {
    await desenhar('distribuicao');
    setar(editor(), 'plot(1:10)\nabline(h = 5)\n');
    await rodarComCtrlEnter();
    expect(container.querySelector('.rs-grafico')!.closest('section')!.textContent).toContain('1 / 1');
  }, 60_000);

  it('o botão do Environment manda View() e abre a tabela ao lado do script', async () => {
    await desenhar('carregar');
    const console = container.querySelector<HTMLTextAreaElement>('textarea[aria-label="Console do R"]')!;
    setar(console, 'censo <- read.csv("dados/censo2022.csv")');
    await tecla(console, 'Enter');
    await esperarOcioso();
    expect(container.textContent).toContain('5570 obs. of 4 variables');
    await clicar(botao(/^Ver censo como tabela$/));
    await esperarOcioso();
    expect(consoleTexto()).toContain('View(censo)');
    expect(aba('censo')!.getAttribute('aria-selected')).toBe('true');
    expect(container.textContent).toContain('of 5570 entries, 4 total columns');
  }, 60_000);

  it('a seta para cima no console traz de volta o último comando', async () => {
    await desenhar('carregar');
    const console = () => container.querySelector<HTMLTextAreaElement>('textarea[aria-label="Console do R"]')!;
    setar(console(), '2 + 2');
    await tecla(console(), 'Enter');
    await esperarOcioso();
    expect(consoleTexto()).toContain('[1] 4');
    await tecla(console(), 'ArrowUp');
    expect(console().value).toBe('2 + 2');
  }, 60_000);

  it('mexer no script depois do Source desfaz o Source limpo', async () => {
    await desenhar('carregar');
    setar(editor(), REFERENCIAS_DA_CC_BE005.carregar.script);
    await clicar(botao(/^Source$/));
    await esperarOcioso();
    const feita = () => container.querySelector('[data-tarefa="reproduzivel"]')!.getAttribute('data-feita');
    expect(feita()).toBe('sim');
    setar(editor(), `${REFERENCIAS_DA_CC_BE005.carregar.script}# mais uma linha\n`);
    await assentar();
    expect(feita()).toBe('nao');
  }, 60_000);

  it('o Upload recusa o nome de um arquivo da lição', async () => {
    await desenhar('analise-propria');
    await clicar(aba('Files'));
    await enviarArquivo('censo2022.csv', 'a,b\n1,2\n');
    expect(container.textContent).toContain('Já existe censo2022.csv na pasta dados/');
  }, 60_000);

  it('a Nova tabela grava um CSV que o read.csv lê', async () => {
    await desenhar('analise-propria');
    await clicar(aba('Files'));
    await clicar(botao(/^Nova tabela$/));
    const dialogo = container.querySelector('[role="dialog"]')!;
    setar(dialogo.querySelector<HTMLInputElement>('input')!, 'Minhas notas');
    setar(dialogo.querySelector<HTMLInputElement>('input[aria-label="Nome da coluna 1"]')!, 'prova');
    setar(dialogo.querySelector<HTMLInputElement>('input[aria-label="Nome da coluna 2"]')!, 'nota');
    setar(dialogo.querySelector<HTMLInputElement>('input[aria-label="Linha 1, prova"]')!, '1');
    setar(dialogo.querySelector<HTMLInputElement>('input[aria-label="Linha 1, nota"]')!, '7,5');
    expect(dialogo.textContent).toContain('vai ler essa coluna como texto');
    setar(dialogo.querySelector<HTMLInputElement>('input[aria-label="Linha 1, nota"]')!, '7.5');
    await clicar(botao(/^Gravar$/));
    for (let i = 0; i < 100 && !(container.textContent ?? '').includes('Gravado em'); i++) await assentar(40);
    expect(container.textContent).toContain('dados/minhas_notas.csv');
    const console = container.querySelector<HTMLTextAreaElement>('textarea[aria-label="Console do R"]')!;
    setar(console, 'read.csv("dados/minhas_notas.csv")$nota');
    await tecla(console, 'Enter');
    await esperarOcioso();
    expect(consoleTexto()).toContain('[1] 7.5');
  }, 60_000);

  it('o pacote que não baixa devolve o console, com o motivo escrito', async () => {
    const semRede = async () => new SessaoDoR({
      ...(await opcoesDoRDeTeste()), prazoMs: 30_000,
      lerPacote: async () => { throw new Error('pacote ggplot2: 404'); },
    });
    act(() => {
      root.render(
        <MemoryRouter>
          <LaboratorioDeR vereda={vereda} licao={{ id: 'lab-distribuicao', titulo: 'Distribuição', licao: 'distribuicao' }}
            userId="teste" aoVencer={() => {}} aoSair={() => {}} criarSessao={semRede} carregarDado={carregarDado} />
        </MemoryRouter>,
      );
    });
    await esperarOcioso();
    const console = container.querySelector<HTMLTextAreaElement>('textarea[aria-label="Console do R"]')!;
    setar(console, 'library(ggplot2)');
    await tecla(console, 'Enter');
    await esperarOcioso();
    expect(consoleTexto()).toContain('[plataforma] O comando não chegou ao R: pacote ggplot2: 404');
  }, 60_000);

  it('os menus que o exercício não usa avisam, e não ficam mudos', async () => {
    await desenhar('carregar');
    await clicar(botao(/^Build$/));
    expect(container.textContent).toContain('O menu Build existe no RStudio de verdade');
  }, 60_000);
});
