// @vitest-environment jsdom
import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import initSqlJs from 'sql.js';
import LaboratorioDoFluxoEmR from './LaboratorioDoFluxoEmR';
import type { Vereda } from '../curriculum/veredas';
import type { MotorSqlJs } from '../labs/sqliteNoNode';
import { rscriptDeTeste } from '../labs/rDeTeste';
import type { MotorDoFluxo } from '../labs/fluxoRuntime';
import { definicaoDosDadosNoR, referenciaDosDadosNoR, motorDoR } from '../labs/fluxoNoR';
import { LICOES_DE_DADOS, type LicaoDeDados } from '../labs/projetoDoFluxoDeDados';

/*
  O fluxo de dados da CC-BE006, em R, clicado.

  As tarefas são conferidas pelo motor em `metasDaCcBe006DadosR.test.ts`.
  Aqui se confere o caminho até elas pela tela: o arquivo novo criado pelo
  botão, a referência escrita no editor, o token exportado no terminal, a
  conferência e a lição concluída. E o que só a tela faz: o que o fluxo
  deixou aparecendo na pasta e passando para a execução seguinte, o seletor
  de rede que faz a coleta falhar, os testes do testthat, e as duas correntes
  do Rscript na ordem em que saíram.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let SQL: MotorSqlJs;
let motor: MotorDoFluxo;
beforeAll(async () => {
  SQL = await initSqlJs() as unknown as MotorSqlJs;
  motor = motorDoR(await rscriptDeTeste(60_000));
}, 300000);
afterAll(() => motor?.encerrar());

const vereda = { id: 'cc-be006', code: 'CC-BE006', name: 'Projeto de Servidor' } as unknown as Vereda;

let container: HTMLDivElement;
let root: Root;

const desenhar = (licao: LicaoDeDados, aoVencer = vi.fn()) => {
  act(() => {
    root.render(
      <MemoryRouter>
        <LaboratorioDoFluxoEmR vereda={vereda} licao={{ id: `m-${licao}-r`, titulo: `Lição ${licao}` }} userId="teste"
          aoVencer={aoVencer} aoSair={() => {}} carregarSqlite={async () => SQL} motor={motor} projeto={definicaoDosDadosNoR(licao)} />
      </MemoryRouter>,
    );
  });
  return aoVencer;
};

const assentar = async (ms = 20) => { await act(async () => { await new Promise(r => setTimeout(r, ms)); }); };
const botao = (texto: RegExp) => [...container.querySelectorAll('button')].find(b => texto.test((b.textContent ?? '').trim()));
const clicar = async (b: Element | undefined | null) => {
  expect(b, 'botão não encontrado').toBeTruthy();
  await act(async () => { (b as HTMLElement).click(); });
  await assentar();
};
/** Espera o botão sair de "Conferindo…": a conferência roda o fluxo várias vezes. */
const conferir = async () => {
  await clicar(botao(/^Conferir$/));
  for (let i = 0; i < 600 && [...container.querySelectorAll('button')].some(b => b.textContent?.trim() === 'Conferindo…'); i++) await assentar(50);
  await assentar(20);
};
const setar = (campo: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, valor: string) => act(() => {
  const proto = campo instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : campo instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(campo, valor);
  campo.dispatchEvent(new Event(campo instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
});
const editor = () => container.querySelector('textarea.ide-texto') as HTMLTextAreaElement;
const nomesNaPasta = () => [...container.querySelectorAll('.ide-arquivo .truncate')].map(b => b.textContent);
const abrir = (nome: string) => act(() => {
  ([...container.querySelectorAll('.ide-arquivo')].find(b => b.querySelector('.truncate')?.textContent === nome) as HTMLButtonElement).click();
});
const terminal = () => container.querySelector('.sv-saida')!.textContent ?? '';
const digitar = async (comando: string) => {
  const campo = container.querySelector('input[aria-label="Linha de comando"]') as HTMLInputElement;
  setar(campo, comando);
  await act(async () => { campo.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
  for (let i = 0; i < 400 && (container.querySelector('input[aria-label="Linha de comando"]') as HTMLInputElement).disabled; i++) await assentar(25);
  await assentar();
};
const concluir = () => botao(/Concluir a lição|Faltam/);

async function escreverReferencia(licao: LicaoDeDados) {
  const def = definicaoDosDadosNoR(licao);
  const ref = referenciaDosDadosNoR(licao);
  for (const [nome, texto] of Object.entries(ref.arquivos)) {
    if (!def.editaveis.includes(nome)) continue;
    if (!nomesNaPasta().includes(nome)) await clicar(botao(new RegExp(`^Novo: ${nome.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`)));
    abrir(nome);
    setar(editor(), texto);
  }
  for (const [k, v] of Object.entries(ref.ambiente)) await digitar(`export ${k}=${v}`);
}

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

describe('o fluxo de dados em R, pela tela', () => {
  it.each(LICOES_DE_DADOS)('a lição %s se vence escrevendo a referência e conferindo', async licao => {
    const aoVencer = desenhar(licao);
    await assentar(50);
    expect(concluir()?.textContent).toMatch(/^Faltam \d+$/);
    await escreverReferencia(licao);
    await conferir();
    expect(concluir()?.textContent).toBe('Concluir a lição');
    await clicar(concluir());
    expect(aoVencer).toHaveBeenCalled();
  }, 120000);

  it('mudar o código depois de conferir deixa a conferência velha', async () => {
    desenhar('coleta');
    await assentar(50);
    await escreverReferencia('coleta');
    await conferir();
    expect(concluir()?.textContent).toBe('Concluir a lição');
    abrir('fluxo.R');
    setar(editor(), `${editor().value}\n# mudei\n`);
    expect(concluir()?.textContent).toMatch(/^Faltam \d+$/);
  }, 120000);

  it('o que o fluxo deixou aparece na pasta, só de leitura, e passa para a execução seguinte', async () => {
    desenhar('falha');
    await assentar(50);
    await escreverReferencia('falha');
    await clicar(botao(/^Rscript fluxo\.R$/));
    for (let i = 0; i < 400 && !/relatório publicado/.test(terminal()); i++) await assentar(25);
    expect(terminal()).toContain('46 inscrições no banco, relatório publicado');
    expect(nomesNaPasta()).toEqual(expect.arrayContaining(['relatorio.md', 'logs/fluxo.log', 'dados/inscricoes.csv', 'dados/clube.db']));
    abrir('relatorio.md');
    expect(editor().readOnly).toBe(true);
    expect(editor().value).toMatch(/Total: 46 inscritos/);
    await digitar('cat logs/fluxo.log');
    expect(terminal()).toMatch(/INFO Coleta ok: 47 recebidas, 46 inscrições/);
    setar(container.querySelector('select[aria-label="Como está a internet"]') as HTMLSelectElement, 'fora-do-ar');
    await digitar('Rscript fluxo.R');
    expect(terminal()).toMatch(/A associação não respondeu \(cannot open URL '[^']+': HTTP status was '503 Service Unavailable'\)/);
    expect(terminal()).not.toMatch(/Execution halted/);
    setar(container.querySelector('select[aria-label="Como está a internet"]') as HTMLSelectElement, 'sem-internet');
    await digitar('Rscript fluxo.R');
    expect(terminal()).toMatch(/status was 'Could not resolve hostname'/);
    await digitar('cat logs/fluxo.log');
    expect(terminal()).toMatch(/ERROR Coleta falhou: cannot open URL '[^']+': HTTP status was '503 Service Unavailable'/);
    expect(terminal()).toMatch(/ERROR Coleta falhou: URL '[^']+': status was 'Could not resolve hostname'/);
    abrir('relatorio.md');
    expect(editor().value).toMatch(/Total: 46 inscritos/);
  }, 120000);

  it('sem o export o fluxo diz o que falta; o export põe o token e o echo o lê', async () => {
    desenhar('falha');
    await assentar(50);
    await escreverReferencia('falha');
    await digitar('unset ASSOCIACAO_TOKEN');
    await digitar('Rscript fluxo.R');
    expect(terminal()).toContain('Falta o token da associação');
    expect(terminal()).not.toMatch(/Execution halted/);
    await digitar('export ASSOCIACAO_TOKEN=sentinelas-41d8b06f');
    await digitar('echo $ASSOCIACAO_TOKEN');
    expect(terminal()).toMatch(/echo \$ASSOCIACAO_TOKEN\s*sentinelas-41d8b06f/);
    await digitar('Rscript fluxo.R');
    expect(terminal()).toContain('31 inscrições no banco, relatório publicado');
  }, 120000);

  it('o botão dos testes digita o test_dir, e o testthat responde', async () => {
    desenhar('testes');
    await assentar(50);
    await escreverReferencia('testes');
    await clicar(botao(/^testthat$/));
    for (let i = 0; i < 400 && !/\[ FAIL \d+/.test(terminal()); i++) await assentar(25);
    expect(terminal()).toContain(`$ Rscript -e 'testthat::test_dir("tests")'`);
    expect(terminal()).toMatch(/\[ FAIL 0 \| WARN 0 \| SKIP 0 \| PASS 7 \]/);
  }, 120000);

  it('o erro sai na ordem do R, entre as linhas de saída', async () => {
    desenhar('coleta');
    await assentar(50);
    abrir('fluxo.R');
    setar(editor(), 'cat("antes\\n")\nstop("parou")\n');
    await digitar('Rscript fluxo.R');
    expect(terminal()).toMatch(/antes\nError: parou\nExecution halted/);
  }, 120000);

  it('Rscript com um arquivo que não existe responde como o Rscript', async () => {
    desenhar('coleta');
    await assentar(50);
    await digitar('Rscript coleta.R');
    expect(terminal()).toContain("Fatal error: cannot open file 'coleta.R': No such file or directory");
  }, 120000);
});
