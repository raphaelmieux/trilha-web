// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import LaboratorioDeRust from './LaboratorioDeRust';
import type { Vereda } from '../curriculum/veredas';
import { LICOES_DA_CC_SI004, type LicaoDaCcSi004 } from '../labs/metasDaCcSi004';
import * as R from '../labs/referenciasDaCcSi004';

/*
  O laboratório da CC-SI004, clicado.

  O motor é conferido em `metasDaCcSi004.test.ts`, e o simulador contra o
  Rust de verdade em `rustSimulado.test.ts` e `referenciasDaCcSi004.test.ts`.
  O que só a tela pode errar é o caminho até lá: os botões da lição digitarem
  o comando, o Cargo.toml e o executável aparecerem na pasta, o
  ./target/debug/clube rodar o compilado e não o que está no editor, a entrada
  chegar ao stdin e os arquivos de texto da lição se escreverem.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const vereda = { id: 'cc-si004', code: 'CC-SI004', name: 'Rust' } as unknown as Vereda;

let container: HTMLDivElement;
let root: Root;

const assentar = async (ms = 10) => { await act(async () => { await new Promise(r => setTimeout(r, ms)); }); };
const desenhar = async (licao: LicaoDaCcSi004, aoVencer = vi.fn()) => {
  act(() => {
    root.render(
      <MemoryRouter>
        <LaboratorioDeRust vereda={vereda} licao={{ id: `lab-${licao}`, titulo: `Lição ${licao}`, licao }} userId="teste" aoVencer={aoVencer} aoSair={() => {}} />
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

describe('o laboratório de Rust', () => {
  it('o cargo init escreve o Cargo.toml, o cargo build deixa o executável e o ./target/debug/clube roda o compilado', async () => {
    const aoVencer = await desenhar('cargo');
    expect(concluir()?.textContent).toBe(`Faltam ${LICOES_DA_CC_SI004.cargo.metas.length}`);

    await clicar(botao(/^cargo build$/));
    expect(terminal()).toContain('could not find `Cargo.toml`');
    await clicar(botao(/^cargo init$/));
    expect(nomesDaPasta()).toContain('Cargo.toml');
    await clicar(botao(/^cargo build$/));
    expect(terminal()).toContain('error[E0384]');
    expect(nomesDaPasta()).not.toContain('target/debug/clube');

    escreverArquivo('src/main.rs', R.REF_CARGO);
    await clicar(botao(/^cargo build$/));
    expect(nomesDaPasta()).toContain('target/debug/clube');
    await clicar(botao(/^\.\/target\/debug\/clube$/));
    expect(terminal()).toContain('4 unidades');

    escreverArquivo('src/main.rs', R.REF_CARGO.replace('Clube Pioneiros', 'Clube Sentinelas'));
    await digitar('./target/debug/clube');
    expect(terminal()).not.toContain('Clube Sentinelas');
    await clicar(botao(/^cargo run$/));
    expect(terminal()).toContain('Clube Sentinelas');
    await vencer(aoVencer);
  }, 30000);

  it('a entrada chega ao stdin, e emprestar acaba com o valor movido', async () => {
    const aoVencer = await desenhar('posse');
    await clicar(botao(/^cargo build$/));
    expect(terminal()).toContain('error[E0382]');
    escreverArquivo('src/main.rs', R.REF_POSSE);
    entrada('Zé\nLu\n');
    await clicar(botao(/^cargo run$/));
    expect(terminal()).toContain('Inscrições encerradas com 3 nomes.');
    await vencer(aoVencer);
  }, 30000);

  it('o unwrap cai com o código 101, e o match não cai', async () => {
    const aoVencer = await desenhar('option');
    await clicar(botao(/^cargo run$/));
    expect(terminal()).toContain('called `Option::unwrap()` on a `None` value');
    escreverArquivo('src/main.rs', R.REF_OPTION);
    await clicar(botao(/^cargo run$/));
    expect(terminal()).toContain('Zeca: não é membro');
    await vencer(aoVencer);
  }, 30000);

  it('o Result leva a linha ruim adiante', async () => {
    const aoVencer = await desenhar('result');
    await clicar(botao(/^cargo run$/));
    expect(terminal()).toContain('called `Result::unwrap()` on an `Err` value');
    escreverArquivo('src/main.rs', R.REF_RESULT);
    await clicar(botao(/^cargo run$/));
    expect(terminal()).toContain('3 membros, média 12.33');
    await vencer(aoVencer);
  }, 30000);

  it('o traço sem impl é recusado, e com os impl o mural sai', async () => {
    const aoVencer = await desenhar('traco');
    await clicar(botao(/^cargo build$/));
    expect(terminal()).toContain('the trait bound `Membro: Resumo` is not satisfied');
    escreverArquivo('src/main.rs', R.REF_TRACO);
    await clicar(botao(/^cargo run$/));
    expect(terminal()).toContain('Águia (2)');
    await vencer(aoVencer);
  }, 30000);

  it('o cargo check mostra as três recusas, e a explicação se escreve na pasta', async () => {
    const aoVencer = await desenhar('verificador');
    await clicar(botao(/^cargo check$/));
    for (const c of ['E0382', 'E0502', 'E0597']) expect(terminal()).toContain(`error[${c}]`);
    expect(terminal()).toContain('Checking clube');
    escreverArquivo('src/main.rs', R.REF_VERIFICADOR);
    escreverArquivo('EXPLICACAO.md', R.REF_EXPLICACAO);
    await vencer(aoVencer);
  }, 30000);

  it('a lista libera cada nó na hora, e a comparação se escreve na pasta', async () => {
    const aoVencer = await desenhar('lista');
    escreverArquivo('src/main.rs', R.REF_LISTA);
    await clicar(botao(/^cargo run$/));
    expect(terminal()).toContain('liberado: Bia');
    escreverArquivo('COMPARACAO.md', R.REF_COMPARACAO);
    await vencer(aoVencer);
  }, 30000);

  it('o projeto roda com o arquivo e com a unidade', async () => {
    const aoVencer = await desenhar('projeto');
    expect(nomesDaPasta()).toContain('membros.csv');
    expect(nomesDaPasta()).not.toContain('outro.csv');
    escreverArquivo('src/main.rs', R.REF_PROJETO);
    escreverArquivo('README.md', R.REF_README);
    await clicar(botao(/^cargo run -- membros\.csv$/));
    expect(terminal()).toContain('Águia: 3 membros, média 12.00');
    expect(terminal()).toContain('linha 6 ignorada: idade inválida "treze"');
    await clicar(botao(/^cargo run -- membros\.csv Falcão$/));
    expect(terminal()).toContain('     Running `target/debug/clube membros.csv Falcão`');
    await vencer(aoVencer);
  }, 30000);

  it('o código volta como foi deixado, com o Cargo.toml', async () => {
    await desenhar('cargo');
    await clicar(botao(/^cargo init$/));
    escreverArquivo('src/main.rs', R.REF_CARGO);
    await assentar(1200);
    act(() => root.unmount());
    root = createRoot(container);
    await desenhar('cargo');
    expect(nomesDaPasta()).toContain('Cargo.toml');
    abrir('src/main.rs');
    expect(editor().value).toBe(R.REF_CARGO);
  }, 30000);
});
