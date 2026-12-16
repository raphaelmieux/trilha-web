// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import LaboratorioDeC from './LaboratorioDeC';
import type { Vereda } from '../curriculum/veredas';
import { LICOES_DA_CC_SI001, type LicaoDaCcSi001 } from '../labs/metasDaCcSi001';
import * as R from '../labs/referenciasDaCcSi001';

/*
  O laboratório da CC-SI001, clicado.

  O motor é conferido em `metasDaCcSi001.test.ts`, e o simulador contra o gcc
  e o Valgrind de verdade em `cSimulado.test.ts`. O que só a tela pode errar
  é o caminho até lá: os botões digitarem o comando, o executável aparecer na
  pasta depois do gcc, o ./clube rodar o compilado e não o que está no
  editor, e a entrada chegar ao scanf.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const vereda = { id: 'ccsi001', code: 'CC-SI001', name: 'C' } as unknown as Vereda;

let container: HTMLDivElement;
let root: Root;

const assentar = async (ms = 10) => { await act(async () => { await new Promise(r => setTimeout(r, ms)); }); };
const desenhar = async (licao: LicaoDaCcSi001, aoVencer = vi.fn()) => {
  act(() => {
    root.render(
      <MemoryRouter>
        <LaboratorioDeC vereda={vereda} licao={{ id: `lab-${licao}`, titulo: `Lição ${licao}`, licao }} userId="teste" aoVencer={aoVencer} aoSair={() => {}} />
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

describe('o laboratório de C', () => {
  it('o gcc recusa, depois deixa o executável na pasta, e o ./clube roda o compilado', async () => {
    const aoVencer = await desenhar('compilar');
    expect(concluir()?.textContent).toBe(`Faltam ${LICOES_DA_CC_SI001.compilar.metas.length}`);

    await clicar(botao(/^gcc -Wall -g -o clube clube\.c$/));
    expect(terminal()).toContain('error: expected ‘,’ or ‘;’ before ‘printf’');
    expect(nomesDaPasta()).not.toContain('clube');

    escreverArquivo('clube.c', R.REFERENCIA_COMPILAR);
    await clicar(botao(/^gcc -Wall -g -o clube clube\.c$/));
    expect(nomesDaPasta()).toContain('clube');
    await clicar(botao(/^\.\/clube$/));
    expect(terminal()).toContain('6 por unidade');

    escreverArquivo('clube.c', R.REFERENCIA_COMPILAR.replace('Clube Pioneiros', 'Clube Sentinelas'));
    await digitar('./clube');
    expect(terminal()).not.toContain('Clube Sentinelas');
    await vencer(aoVencer);
  });

  it('a entrada chega ao scanf, e o Valgrind aponta a linha da queda', async () => {
    const aoVencer = await desenhar('segfault');
    await clicar(botao(/^gcc /));
    entrada('Ana\n');
    await clicar(botao(/^\.\/clube$/));
    expect(terminal()).toContain('Ana: unidade Falcao');
    entrada('Zeca\n');
    await clicar(botao(/^\.\/clube$/));
    expect(terminal()).toContain('Segmentation fault (core dumped)');
    await clicar(botao(/^valgrind$/));
    expect(terminal()).toContain('by 0x');
    expect(terminal()).toContain('main (clube.c:43)');
    escreverArquivo('clube.c', R.REFERENCIA_SEGFAULT);
    await vencer(aoVencer);
  });

  it('o botão do gcc põe os dois arquivos na linha, e o cabeçalho se escreve', async () => {
    const aoVencer = await desenhar('arquivos');
    await digitar('gcc -Wall -g -o clube main.c');
    expect(terminal()).toContain("undefined reference to `contar'");
    escreverArquivo('unidade.h', R.REFERENCIA_ARQUIVOS_H);
    await clicar(botao(/^gcc -Wall -g -o clube main\.c unidade\.c$/));
    await clicar(botao(/^\.\/clube$/));
    expect(terminal()).toContain('Falcao: media 12.0 anos');
    await vencer(aoVencer);
  });

  it('o vazamento aparece no Valgrind e some com os free', async () => {
    const aoVencer = await desenhar('vazamento');
    await clicar(botao(/^gcc /));
    await clicar(botao(/^valgrind$/));
    expect(terminal()).toContain('definitely lost');
    escreverArquivo('clube.c', R.REFERENCIA_VAZAMENTO);
    await clicar(botao(/^gcc /));
    await clicar(botao(/^valgrind$/));
    expect(terminal()).toContain('All heap blocks were freed -- no leaks are possible');
    await vencer(aoVencer);
  });

  it.each([
    ['ponteiros', R.REFERENCIA_PONTEIROS], ['vetores', R.REFERENCIA_VETORES], ['memoria', R.REFERENCIA_MEMORIA],
    ['lista', R.REFERENCIA_LISTA], ['examinador', R.REFERENCIA_EXAMINADOR],
  ] as const)('%s fecha com a referência escrita na pasta', async (licao, ref) => {
    const aoVencer = await desenhar(licao);
    escreverArquivo('clube.c', ref);
    await vencer(aoVencer);
  });
});
