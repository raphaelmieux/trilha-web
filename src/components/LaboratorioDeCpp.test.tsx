// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import LaboratorioDeCpp from './LaboratorioDeCpp';
import type { Vereda } from '../curriculum/veredas';
import { LICOES_DA_CC_SI002, type LicaoDaCcSi002 } from '../labs/metasDaCcSi002';
import * as R from '../labs/referenciasDaCcSi002';

/*
  O laboratório da CC-SI002, clicado.

  O motor é conferido em `metasDaCcSi002.test.ts`, e o simulador contra o g++
  e o Valgrind de verdade em `cppSimulado.test.ts` e
  `referenciasDaCcSi002.test.ts`. A tela é a mesma da CC-SI001
  (`LaboratorioDeCompilador`); o que só ela pode errar aqui é o que muda com o
  g++ — o botão digitar g++, o realce de C++ — e o que só esta vereda tem: o
  arquivo de texto ao lado do código, e as tarefas que esperam a pessoa parar
  de digitar.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const vereda = { id: 'cc-si002', code: 'CC-SI002', name: 'C++' } as unknown as Vereda;

let container: HTMLDivElement;
let root: Root;

const assentar = async (ms = 10) => { await act(async () => { await new Promise(r => setTimeout(r, ms)); }); };
const desenhar = async (licao: LicaoDaCcSi002, aoVencer = vi.fn()) => {
  act(() => {
    root.render(
      <MemoryRouter>
        <LaboratorioDeCpp vereda={vereda} licao={{ id: `lab-${licao}`, titulo: `Lição ${licao}`, licao }} userId="teste" aoVencer={aoVencer} aoSair={() => {}} />
      </MemoryRouter>,
    );
  });
  await assentar();
  return aoVencer;
};

const setar = (campo: HTMLInputElement | HTMLTextAreaElement, valor: string) => act(() => {
  const proto = campo instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(campo, valor);
  campo.dispatchEvent(new Event('input', { bubbles: true }));
});
const botao = (texto: RegExp) => [...container.querySelectorAll('button')].find(b => texto.test((b.textContent ?? '').trim()));
const clicar = async (b: Element | undefined | null) => {
  expect(b, 'botão não encontrado').toBeTruthy();
  await act(async () => { (b as HTMLElement).click(); });
  await assentar();
};
const editor = () => container.querySelector('textarea.ide-texto') as HTMLTextAreaElement;
const nomesDaPasta = () => [...container.querySelectorAll('.ide-arquivo .truncate')].map(x => x.textContent);
const abrir = (nome: string) => act(() => {
  const b = [...container.querySelectorAll('.ide-arquivo')].find(x => x.querySelector('.truncate')?.textContent === nome);
  expect(b, `arquivo ${nome} não está na pasta`).toBeTruthy();
  (b as HTMLButtonElement).click();
});
const escreverArquivo = (nome: string, texto: string) => { abrir(nome); setar(editor(), texto); };
const terminal = () => container.querySelector('.sv-saida')!.textContent ?? '';
const linhaDeComando = () => container.querySelector('input[aria-label="Linha de comando"]') as HTMLInputElement;
const digitar = async (comando: string) => {
  setar(linhaDeComando(), comando);
  await act(async () => { linhaDeComando().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
  await assentar();
};
const entrada = (texto: string) => setar(container.querySelector('textarea[aria-label="Entrada do programa"]') as HTMLTextAreaElement, texto);
const concluir = () => botao(/Concluir a lição|Faltam/);
const vencer = async (aoVencer: ReturnType<typeof vi.fn>) => {
  expect(concluir()?.textContent).toBe('Concluir a lição');
  await clicar(concluir());
  expect(aoVencer).toHaveBeenCalledTimes(1);
};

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

describe('o laboratório de C++', () => {
  it('o g++ recusa, depois deixa o executável, e a troca por referência fecha a lição', async () => {
    const aoVencer = await desenhar('compilar');
    expect(concluir()?.textContent).toBe(`Faltam ${LICOES_DA_CC_SI002.compilar.metas.length}`);

    await clicar(botao(/^g\+\+ -Wall -g -o clube main\.cpp$/));
    expect(terminal()).toContain('‘cout’ was not declared in this scope; did you mean ‘std::cout’?');
    expect(nomesDaPasta()).not.toContain('clube');

    escreverArquivo('main.cpp', R.REFERENCIA_COMPILAR);
    await clicar(botao(/^g\+\+ /));
    expect(nomesDaPasta()).toContain('clube');
    await clicar(botao(/^\.\/clube$/));
    expect(terminal()).toContain('Lobo Guara: 10 letras');
    entrada('5 8\nTico e Teco\n');
    await digitar('./clube');
    expect(terminal()).toContain('Tico e Teco: 11 letras');
    expect(container.querySelector('.ide')?.textContent).toContain('C++');
    await vencer(aoVencer);
  });

  it('o Valgrind acha as fichas esquecidas, e o unique_ptr as devolve', async () => {
    const aoVencer = await desenhar('inteligentes');
    await clicar(botao(/^g\+\+ /));
    await clicar(botao(/^valgrind$/));
    expect(terminal()).toContain('definitely lost');
    escreverArquivo('main.cpp', R.REFERENCIA_INTELIGENTES);
    await clicar(botao(/^g\+\+ /));
    await clicar(botao(/^valgrind$/));
    expect(terminal()).toContain('All heap blocks were freed -- no leaks are possible');
    await vencer(aoVencer);
  });

  it('a medição vai para o arquivo de texto, e as tarefas esperam a pessoa parar de digitar', async () => {
    const aoVencer = await desenhar('tempo');
    expect(nomesDaPasta()).toEqual(['main.cpp', 'medicao.txt']);
    escreverArquivo('main.cpp', R.REFERENCIA_TEMPO);
    await clicar(botao(/^g\+\+ /));
    await clicar(botao(/^\.\/clube$/));
    const [lista, conjunto] = [...terminal().matchAll(/em (\d+) us/g)].map(m => m[1]);
    escreverArquivo('medicao.txt', `Na lista: ${lista} us\nNo conjunto: ${conjunto} us\n\nPor que um é mais rápido que o outro:\nA lista compara cada consulta com os inscritos um por um. O conjunto guarda em ordem numa árvore e faz poucas comparações por consulta, mesmo com muita gente.\n`);
    expect(concluir()?.textContent).not.toBe('Concluir a lição');
    await assentar(500);
    await vencer(aoVencer);
  });

  it.each([
    ['classe', R.REFERENCIA_CLASSE], ['conteineres', R.REFERENCIA_CONTEINERES],
    ['sobrecarga', R.REFERENCIA_SOBRECARGA],
  ] as const)('%s fecha com a referência escrita na pasta', async (licao, ref) => {
    const aoVencer = await desenhar(licao);
    escreverArquivo('main.cpp', ref);
    await vencer(aoVencer);
  });
});
