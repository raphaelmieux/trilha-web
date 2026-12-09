// @vitest-environment jsdom
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import initSqlJs from 'sql.js';
import LaboratorioDeDotnet from './LaboratorioDeDotnet';
import type { Vereda, LicaoDeVereda } from '../curriculum/veredas';
import { LICOES_DA_CC_BE002, type LicaoDaCcBe002 } from '../labs/metasDaCcBe002';
import { REFERENCIAS_DA_CC_BE002 } from '../labs/referenciasDaCcBe002';
import type { MotorSqlJs } from '../labs/sqliteNoNode';

/*
  O laboratório da CC-BE002, clicado.

  O motor é conferido em `metasDaCcBe002.test.ts`, e as referências contra o
  .NET de verdade em `referenciasDaCcBe002.test.ts`. O que só a tela pode
  errar é o caminho até lá: o terminal mostrar o erro do compilador e não
  rodar nada, a entrada chegar ao Console.ReadLine(), o servidor ficar de pé
  entre um pedido e outro, o Ctrl+C derrubá-lo, o banco sobreviver a subir de
  novo, e o dotnet test rodar os dois projetos.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let SQL: MotorSqlJs;
beforeAll(async () => { SQL = await initSqlJs(); });

const vereda = { id: 'ccbe002', code: 'CC-BE002', name: '.NET' } as unknown as Vereda;
const licaoDe = (licao: LicaoDaCcBe002): Extract<LicaoDeVereda, { tipo: 'dotnet' }> => ({
  id: `lab-${licao}`, tipo: 'dotnet', titulo: `Lição ${licao}`, resumo: '', licao,
  verificacoes: LICOES_DA_CC_BE002[licao].metas.map(m => m.id),
});

let container: HTMLDivElement;
let root: Root;

const assentar = async (ms = 20) => { await act(async () => { await new Promise(r => setTimeout(r, ms)); }); };
const desenhar = async (licao: LicaoDaCcBe002, aoVencer = vi.fn()) => {
  act(() => {
    root.render(
      <MemoryRouter>
        <LaboratorioDeDotnet vereda={vereda} licao={licaoDe(licao)} userId="teste" aoVencer={aoVencer} aoSair={() => {}}
          carregarSqlite={async () => SQL} />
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
const enviar = async (metodo: string, caminho: string, corpo = '') => {
  const sel = container.querySelector('select[aria-label="Método"]') as HTMLSelectElement;
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(sel, metodo);
    sel.dispatchEvent(new Event('change', { bubbles: true }));
  });
  setar(container.querySelector('input[aria-label="Endereço"]') as HTMLInputElement, `http://localhost:5000${caminho}`);
  await clicar(botao(/^Corpo$/));
  setar(container.querySelector('textarea[aria-label="Corpo do pedido"]') as HTMLTextAreaElement, corpo);
  await act(async () => { (container.querySelector('form.sv-pedido') as HTMLFormElement).requestSubmit(); });
  await assentar();
};
const resposta = () => container.querySelector('[aria-label="Resposta"]')!.textContent ?? '';
// O tempo de resposta é do relógio da máquina: num runner ocupado o mesmo pedido
// leva 1 ms numa vez e 7 na seguinte. Comparar duas respostas inteiras com ele
// dentro reprova por acaso, e é o corpo que a comparação quer.
const respostaSemTempo = () => resposta().replace(/\d+ ms/, '');
const concluir = () => botao(/Concluir a lição|Faltam/);
const comReferencia = (l: LicaoDaCcBe002) => { for (const [n, t] of Object.entries(REFERENCIAS_DA_CC_BE002[l])) escreverArquivo(n, t); };
const vencer = async (aoVencer: ReturnType<typeof vi.fn>) => {
  expect(concluir()?.textContent).toBe('Concluir a lição');
  await clicar(concluir());
  expect(aoVencer).toHaveBeenCalledTimes(1);
};
const pararComCtrlC = async () => {
  await act(async () => {
    container.querySelector('.sv-terminal')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'c', ctrlKey: true, bubbles: true }));
  });
  await assentar();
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

describe('o laboratório do .NET', () => {
  it('não roda linha nenhuma de um programa que não compila, e roda o consertado', async () => {
    const aoVencer = await desenhar('compilar');
    expect(concluir()?.textContent).toBe(`Faltam ${LICOES_DA_CC_BE002.compilar.metas.length}`);

    await clicar(botao(/^dotnet run$/));
    expect(terminal()).toMatch(/error CS\d{4}/);
    expect(terminal()).toContain('Ocorreu uma falha no build');

    comReferencia('compilar');
    await clicar(botao(/^dotnet run$/));
    expect(terminal()).toContain('Ana');
    await vencer(aoVencer);
  });

  it('a entrada do painel chega ao Console.ReadLine(), uma linha por vez', async () => {
    const aoVencer = await desenhar('excecoes');
    setar(container.querySelector('textarea[aria-label="Entrada do programa"]') as HTMLTextAreaElement, 'cem');
    await digitar('dotnet run');
    expect(terminal()).toContain('Unhandled exception. System.FormatException');

    comReferencia('excecoes');
    setar(container.querySelector('textarea[aria-label="Entrada do programa"]') as HTMLTextAreaElement, '30');
    await digitar('dotnet run');
    expect(terminal()).not.toMatch(/Unhandled exception[\s\S]*Unhandled exception/);
    await vencer(aoVencer);
  });

  it.each(['classes', 'heranca'] as const)('%s fecha com a referência escrita na pasta', async l => {
    const aoVencer = await desenhar(l);
    comReferencia(l);
    await vencer(aoVencer);
  });

  it('o servidor fica de pé, responde ao cliente, e o Ctrl+C o derruba', async () => {
    const aoVencer = await desenhar('api');
    expect(container.querySelector('[role="tab"]:nth-of-type(3)')?.textContent).toBe('Cliente');

    await enviar('GET', '/membros');
    expect(resposta()).toContain('ECONNREFUSED');

    comReferencia('api');
    await digitar('dotnet run');
    expect(terminal()).toContain('Now listening on: http://localhost:5000');
    expect(linhaDeComando().disabled).toBe(true);

    await enviar('POST', '/membros', '{"nome":"Caio","unidade":"Tucano"}');
    expect(resposta()).toContain('201');
    await enviar('PUT', '/membros/1', '{"nome":"Ana Clara","unidade":"Águia"}');
    await enviar('DELETE', '/membros/2');
    expect(resposta()).toContain('204');

    await pararComCtrlC();
    expect(linhaDeComando().disabled).toBe(false);
    await enviar('GET', '/membros');
    expect(resposta()).toContain('ECONNREFUSED');
    await vencer(aoVencer);
  });

  it('mudar o código não muda o servidor que está de pé', async () => {
    await desenhar('injecao');
    await digitar('dotnet run');
    await enviar('GET', '/membros');
    const antes = respostaSemTempo();
    comReferencia('injecao');
    await enviar('GET', '/membros');
    expect(respostaSemTempo()).toBe(antes);
  });

  it('o banco sobrevive a parar e subir de novo, e aparece na pasta', async () => {
    const aoVencer = await desenhar('banco');
    comReferencia('banco');
    await clicar(botao(/^dotnet run$/));
    await enviar('POST', '/membros', '{"nome":"Gil","unidade":"Águia"}');
    expect(resposta()).toContain('201');
    expect([...container.querySelectorAll('.ide-arquivo .truncate')].map(x => x.textContent)).toContain('clube.db');

    await clicar(botao(/Parar \(Ctrl\+C\)/));
    await clicar(botao(/^dotnet run$/));
    await enviar('GET', '/membros');
    expect(resposta()).toContain('Gil');
    await vencer(aoVencer);
  });

  it('o dotnet test roda os dois projetos e conta os testes', async () => {
    const aoVencer = await desenhar('testes');
    expect(botao(/^dotnet run$/)).toBeUndefined();
    await clicar(botao(/^dotnet test$/));
    expect(terminal()).toMatch(/error CS0122|Com falha!|Aprovado!/);

    comReferencia('testes');
    await clicar(botao(/^dotnet test$/));
    expect(terminal()).toContain('Aprovado!');
    await vencer(aoVencer);
  });

  it('o rascunho guarda o que foi escrito, e Recomeçar volta ao modelo', async () => {
    await desenhar('classes');
    escreverArquivo('Membro.cs', '// meu rascunho\n');
    await assentar(1200);
    act(() => root.unmount());
    root = createRoot(container);
    await desenhar('classes');
    abrir('Membro.cs');
    expect(editor().value).toBe('// meu rascunho\n');
    expect(container.textContent).toContain('Seu projeto voltou como você deixou.');

    await clicar(botao(/Recomeçar do zero/));
    abrir('Membro.cs');
    expect(editor().value).toBe(LICOES_DA_CC_BE002.classes.arquivos['Membro.cs']);
  });
});
