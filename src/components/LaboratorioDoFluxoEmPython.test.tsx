// @vitest-environment jsdom
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import initSqlJs from 'sql.js';
import LaboratorioDoFluxoEmPython from './LaboratorioDoFluxoEmPython';
import type { Vereda } from '../curriculum/veredas';
import type { MotorSqlJs } from '../labs/sqliteNoNode';
import { carregarPyodideDaAnalise } from '../labs/pyodideDeTeste';
import type { PythonDoFluxo } from '../labs/fluxoDePython';
import { motorNaMesmaThread, type MotorDoFluxo } from '../labs/fluxoRuntime';
import { definicaoDosDadosNoPython, referenciaDosDadosNoPython } from '../labs/fluxoNoPython';
import { LICOES_DE_DADOS, type LicaoDeDados } from '../labs/projetoDoFluxoDeDados';

/*
  O fluxo de dados da CC-BE006, em Python, clicado.

  As tarefas são conferidas pelo motor em `metasDaCcBe006Dados.test.ts`.
  Aqui se confere o caminho até elas pela tela: o arquivo novo criado pelo
  botão, a referência escrita no editor, o token exportado no terminal, a
  conferência e a lição concluída. E o que só a tela faz: o que o fluxo
  deixou aparecendo na pasta e passando para a execução seguinte, o seletor
  de rede que faz a coleta falhar, e o python -m unittest.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let SQL: MotorSqlJs;
let motor: MotorDoFluxo;
beforeAll(async () => {
  SQL = await initSqlJs() as unknown as MotorSqlJs;
  motor = motorNaMesmaThread(await carregarPyodideDaAnalise() as unknown as PythonDoFluxo);
}, 300000);

const vereda = { id: 'cc-be006', code: 'CC-BE006', name: 'Projeto de Servidor' } as unknown as Vereda;

let container: HTMLDivElement;
let root: Root;

const desenhar = (licao: LicaoDeDados, aoVencer = vi.fn()) => {
  act(() => {
    root.render(
      <MemoryRouter>
        <LaboratorioDoFluxoEmPython vereda={vereda} licao={{ id: `m-${licao}-pandas`, titulo: `Lição ${licao}` }} userId="teste"
          aoVencer={aoVencer} aoSair={() => {}} carregarSqlite={async () => SQL} motor={motor} projeto={definicaoDosDadosNoPython(licao)} />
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
  const def = definicaoDosDadosNoPython(licao);
  const ref = referenciaDosDadosNoPython(licao);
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

describe('o fluxo de dados em Python, pela tela', () => {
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
    abrir('fluxo.py');
    setar(editor(), `${editor().value}\n# mudei\n`);
    expect(concluir()?.textContent).toMatch(/^Faltam \d+$/);
  }, 120000);

  it('o que o fluxo deixou aparece na pasta, só de leitura, e passa para a execução seguinte', async () => {
    desenhar('falha');
    await assentar(50);
    await escreverReferencia('falha');
    await clicar(botao(/^python fluxo\.py$/));
    for (let i = 0; i < 400 && !/relatório publicado/.test(terminal()); i++) await assentar(25);
    expect(terminal()).toContain('46 inscrições no banco, relatório publicado');
    expect(nomesNaPasta()).toEqual(expect.arrayContaining(['relatorio.md', 'logs/fluxo.log', 'dados/inscricoes.csv', 'dados/clube.db']));
    abrir('relatorio.md');
    expect(editor().readOnly).toBe(true);
    expect(editor().value).toMatch(/Total: 46 inscritos/);
    await digitar('cat logs/fluxo.log');
    expect(terminal()).toMatch(/INFO Coleta ok: 47 recebidas, 46 inscrições/);
    setar(container.querySelector('select[aria-label="Como está a internet"]') as HTMLSelectElement, 'sem-internet');
    await digitar('python fluxo.py');
    expect(terminal()).toMatch(/Temporary failure in name resolution/);
    expect(terminal()).not.toMatch(/Traceback/);
    await digitar('cat logs/fluxo.log');
    expect(terminal()).toMatch(/ERROR Coleta falhou: <urlopen error \[Errno -3\] Temporary failure in name resolution>/);
    abrir('relatorio.md');
    expect(editor().value).toMatch(/Total: 46 inscritos/);
  }, 120000);

  it('sem o export o fluxo diz o que falta; o export põe o token e o echo o lê', async () => {
    desenhar('falha');
    await assentar(50);
    await escreverReferencia('falha');
    await digitar('unset ASSOCIACAO_TOKEN');
    await digitar('python fluxo.py');
    expect(terminal()).toContain('Falta o token da associação');
    await digitar('export ASSOCIACAO_TOKEN=sentinelas-41d8b06f');
    await digitar('echo $ASSOCIACAO_TOKEN');
    expect(terminal()).toMatch(/echo \$ASSOCIACAO_TOKEN\s*sentinelas-41d8b06f/);
    await digitar('python fluxo.py');
    expect(terminal()).toContain('31 inscrições no banco, relatório publicado');
  }, 120000);

  it('o python -m unittest roda os testes do projeto', async () => {
    desenhar('testes');
    await assentar(50);
    await escreverReferencia('testes');
    await clicar(botao(/^python -m unittest$/));
    for (let i = 0; i < 400 && !/Ran \d+ tests/.test(terminal()); i++) await assentar(25);
    expect(terminal()).toMatch(/Ran 5 tests in/);
    expect(terminal()).toMatch(/\nOK\n/);
  }, 120000);

  it('python com um arquivo que não existe responde como o python', async () => {
    desenhar('coleta');
    await assentar(50);
    await digitar('python coleta.py');
    expect(terminal()).toContain("python3: can't open file '/home/desbravador/fluxo/coleta.py': [Errno 2] No such file or directory");
  }, 120000);
});
