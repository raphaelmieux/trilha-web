// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import LaboratorioDeCaderno from './LaboratorioDeCaderno';
import type { Vereda } from '../curriculum/veredas';
import { LICOES_DA_CC_BE004, type ArquivoDeDados, type LicaoDaCcBe004 } from '../labs/metasDaCcBe004';
import { REFERENCIAS_DA_CC_BE004, RELATORIO_DE_REFERENCIA } from '../labs/referenciasDaCcBe004';
import { carregarPyodideDaAnalise, type PyodideDaAnalise } from '../labs/pyodideDeTeste';
import { NucleoNaMesmaThread } from '../labs/nucleoNaMesmaThread';
import type { ArquivoDoCaderno } from '../labs/nucleoDoCaderno';

/*
  O caderno da CC-BE004, clicado.

  As tarefas são conferidas no pandas de verdade em `metasDaCcBe004.test.ts`.
  O que só a tela pode errar é o caminho até lá: o Shift + Enter rodar e
  descer, a tabela e a figura aparecerem embaixo da célula, a célula de texto
  virar texto, o "Reiniciar e executar tudo" valer, e a proposta da lição 9
  ser aprovada antes do primeiro código. Cada lição é levada até o fim pelas
  teclas que o desbravador daria.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let py: PyodideDaAnalise;
beforeAll(async () => { py = await carregarPyodideDaAnalise(); }, 300_000);

const carregarDado = async (a: ArquivoDeDados): Promise<ArquivoDoCaderno> => {
  const caminho = `public/assets/dados/ibge/${a}`;
  return a.endsWith('.db') ? { base64: readFileSync(caminho).toString('base64') } : readFileSync(caminho, 'utf8');
};

const vereda = { id: 'ccbe004', code: 'CC-BE004', name: 'Pandas' } as unknown as Vereda;

let container: HTMLDivElement;
let root: Root;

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

const desenhar = async (licao: LicaoDaCcBe004, aoVencer = vi.fn()) => {
  act(() => {
    root.render(
      <MemoryRouter>
        <LaboratorioDeCaderno vereda={vereda} licao={{ id: `lab-${licao}`, titulo: `Lição ${licao}`, licao }} userId="teste"
          aoVencer={aoVencer} aoSair={() => {}} criarNucleo={() => new NucleoNaMesmaThread(py)} carregarDado={carregarDado} />
      </MemoryRouter>,
    );
  });
  await assentar(200);
  return aoVencer;
};

const celulas = () => [...container.querySelectorAll<HTMLElement>('.jp-celula')];
const ultimaCelula = () => { const cs = celulas(); return cs[cs.length - 1]; };
const penultimaCelula = () => { const cs = celulas(); return cs[cs.length - 2]; };
const botao = (rotulo: RegExp) => [...container.querySelectorAll('button')]
  .find(b => rotulo.test(b.getAttribute('aria-label') ?? '') || rotulo.test((b.textContent ?? '').trim()));
const clicar = async (b: Element | undefined | null) => {
  expect(b, 'botão não encontrado').toBeTruthy();
  await act(async () => { (b as HTMLElement).click(); });
  await assentar();
};
const setar = (campo: HTMLTextAreaElement, valor: string) => act(() => {
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(campo, valor);
  campo.dispatchEvent(new Event('input', { bubbles: true }));
});
const tecla = async (alvo: HTMLElement, key: string, extra: KeyboardEventInit = {}) => {
  await act(async () => { alvo.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...extra })); });
  await assentar();
};
const concluir = () => botao(/^(Concluir a lição|Faltam \d+)$/) as HTMLButtonElement;

/** Escreve na célula escolhida em edição, ou abre uma nova no fim. */
async function escreverNaUltima(fonte: string, tipo: 'codigo' | 'texto') {
  const ultima = ultimaCelula();
  /* Clicar na célula a escolhe; Enter no modo de comando entra na edição. */
  await act(async () => { ultima.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); ultima.focus(); });
  await tecla(ultima, 'b');
  const nova = ultimaCelula();
  if (tipo === 'texto') await tecla(nova, 'm');
  await tecla(ultimaCelula(), 'Enter');
  const campo = ultimaCelula().querySelector('textarea')!;
  setar(campo, fonte);
  await tecla(campo, 'Enter', { shiftKey: true });
}

/** Roda, com Shift + Enter, cada célula de código que já está no caderno. */
async function rodarTudoDeCima() {
  /* Contadas antes: Shift + Enter na última abre uma célula nova embaixo. */
  const quantas = celulas().length;
  for (let i = 0; i < quantas; i++) {
    const c = celulas()[i];
    if (c.querySelector('.jp-md')) continue;
    await act(async () => { c.focus(); });
    await tecla(c, 'Enter', { shiftKey: true });
  }
}

const LICOES = (Object.keys(LICOES_DA_CC_BE004) as LicaoDaCcBe004[]).filter(l => l !== 'analise');

describe('o caderno da CC-BE004, levado até o fim pelas teclas', () => {
  it.each(LICOES)('%s', async licao => {
    const aoVencer = await desenhar(licao);
    expect(concluir().disabled).toBe(true);
    await rodarTudoDeCima();
    for (const c of REFERENCIAS_DA_CC_BE004[licao]()) await escreverNaUltima(c.fonte, c.tipo);
    expect(container.querySelector('.jp-erro')?.textContent ?? '').toBe('');
    expect(concluir().textContent).toBe('Concluir a lição');
    await clicar(concluir());
    expect(aoVencer).toHaveBeenCalled();
  }, 120_000);
});

describe('a tela do caderno', () => {
  it('a tabela do pandas e a figura aparecem embaixo da célula, e o Out tem o número', async () => {
    await desenhar('primeiro-olhar');
    await rodarTudoDeCima();
    await escreverNaUltima('municipios = pd.read_csv("dados/municipios.csv")\nmunicipios.head(3)', 'codigo');
    const tabela = container.querySelector('table.jp-tabela')!;
    expect(tabela.getAttribute('aria-label')).toBe('Tabela de 3 linhas e 5 colunas: codigo, nome, uf, regiao, microrregiao');
    expect(container.textContent).toContain('Out[2]:');
    await escreverNaUltima('municipios["uf"].value_counts().head(5).plot.bar(title="UFs", xlabel="uf", ylabel="municípios");', 'codigo');
    const img = container.querySelector('img.jp-figura')!;
    expect(img.getAttribute('alt')).toBe('Gráfico — "UFs"; 5 barras; eixo x: uf; eixo y: municípios');
  }, 120_000);

  it('a saída fica esmaecida quando o código muda, até rodar de novo', async () => {
    await desenhar('primeiro-olhar');
    await escreverNaUltima('1 + 1', 'codigo');
    const celula = penultimaCelula();
    expect(celula.querySelector('.jp-saidas')!.getAttribute('data-velha')).toBe('false');
    setar(celula.querySelector('textarea')!, '1 + 2');
    expect(celula.querySelector('.jp-saidas')!.getAttribute('data-velha')).toBe('true');
  }, 60_000);

  it('reiniciar esquece as variáveis, e a próxima célula diz o NameError', async () => {
    await desenhar('primeiro-olhar');
    await escreverNaUltima('x = 3', 'codigo');
    await clicar(botao(/^Reiniciar o núcleo$/));
    await escreverNaUltima('x', 'codigo');
    expect(container.querySelector('.jp-erro')!.textContent).toContain("NameError: name 'x' is not defined");
  }, 60_000);

  it('o texto da célula de Markdown nunca vira HTML', async () => {
    await desenhar('primeiro-olhar');
    await escreverNaUltima('# Título\n\n<img src=x onerror=alert(1)> **forte**', 'texto');
    const md = penultimaCelula().querySelector('.jp-md')!;
    expect(md.querySelector('h1')!.textContent).toBe('Título');
    expect(md.querySelector('img')).toBeNull();
    expect(md.textContent).toContain('<img src=x onerror=alert(1)>');
    expect(md.querySelector('strong')!.textContent).toBe('forte');
  }, 60_000);

  it('D, D no modo de comando apaga a célula, e M a torna Markdown', async () => {
    await desenhar('primeiro-olhar');
    const antes = celulas().length;
    const ultima = ultimaCelula();
    await act(async () => { ultima.focus(); });
    await tecla(ultima, 'b');
    expect(celulas()).toHaveLength(antes + 1);
    await tecla(ultimaCelula(), 'm');
    expect((container.querySelector('select[aria-label="Tipo da célula"]') as HTMLSelectElement).value).toBe('texto');
    await tecla(ultimaCelula(), 'd');
    await tecla(ultimaCelula(), 'd');
    expect(celulas()).toHaveLength(antes);
  }, 60_000);
});

describe('a análise da lição 9', () => {
  async function escreverSecao(indice: number, fonte: string) {
    const c = celulas()[indice];
    await act(async () => { c.focus(); });
    await act(async () => { c.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); });
    await assentar();
    setar(celulas()[indice].querySelector('textarea')!, fonte);
    await tecla(celulas()[indice].querySelector('textarea')!, 'Enter', { ctrlKey: true });
  }

  it('aprovada antes do código, executada inteira, fecha a lição', async () => {
    const aoVencer = await desenhar('analise');
    const r = RELATORIO_DE_REFERENCIA;
    await escreverSecao(0, '# Pergunta\n\nQual?');
    await clicar(botao(/^Pedir aprovação da proposta$/));
    expect(container.textContent).toContain('O examinador devolveu a proposta');
    await escreverSecao(0, r.pergunta);
    await escreverSecao(1, r.dados);
    await escreverSecao(2, r.metodo);
    await escreverSecao(4, r.conclusao);
    await clicar(botao(/^Pedir aprovação da proposta$/));
    expect(container.textContent).toContain('Proposta aprovada');
    for (const c of REFERENCIAS_DA_CC_BE004.analise()) await escreverNaUltima(c.fonte, c.tipo);
    expect(concluir().textContent).toBe('Faltam 1');
    await clicar(botao(/^Reiniciar e executar tudo$/));
    await assentar(300);
    expect(concluir().textContent).toBe('Concluir a lição');
    await clicar(concluir());
    expect(aoVencer).toHaveBeenCalled();
  }, 180_000);
});
