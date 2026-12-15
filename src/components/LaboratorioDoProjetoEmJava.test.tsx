// @vitest-environment jsdom
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import initSqlJs from 'sql.js';
import LaboratorioDeJava from './LaboratorioDeJava';
import type { Vereda } from '../curriculum/veredas';
import type { MotorSqlJs } from '../labs/sqliteNoNode';
import { definicaoNoJava, referenciaNoJava } from '../labs/projetoDeServidorJava';
import { LICOES_DE_CONSTRUCAO, type LicaoDeConstrucao } from '../labs/projetoDeServidor';

/*
  O projeto de servidor da CC-BE006, em Java, clicado.

  As tarefas são conferidas pelo motor em `metasDaCcBe006Java.test.ts`.
  Aqui se confere o caminho até elas pela tela: os arquivos novos criados
  pelo botão, a referência escrita no editor, a chave exportada no
  terminal, a conferência e a lição concluída. E o que só a tela faz: o
  mvn exec:java que deixa a API de pé e o terminal sem prompt até o
  Ctrl+C, o mvn test, e o log que a API escreve aparecendo na pasta, só de
  leitura.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let SQL: MotorSqlJs;
beforeAll(async () => { SQL = await initSqlJs(); });

const vereda = { id: 'cc-be006', code: 'CC-BE006', name: 'Projeto de Servidor' } as unknown as Vereda;

let container: HTMLDivElement;
let root: Root;

const desenhar = (licao: LicaoDeConstrucao, aoVencer = vi.fn()) => {
  act(() => {
    root.render(
      <MemoryRouter>
        <LaboratorioDeJava vereda={vereda} licao={{ id: `m-${licao}-java`, titulo: `Lição ${licao}` }} userId="teste"
          aoVencer={aoVencer} aoSair={() => {}} carregarSqlite={async () => SQL} projeto={definicaoNoJava(licao)} />
      </MemoryRouter>,
    );
  });
  return aoVencer;
};

const assentar = async (ms = 20) => { await act(async () => { await new Promise(r => setTimeout(r, ms)); }); };
/**
 * Confere e espera a conferência acabar. Ela sobe a API escondida e manda os
 * pedidos de cada cenário, e numa máquina ocupada isso passa de qualquer
 * espera fixa: o botão diz "Conferindo…" até acabar, e é por ele que se espera.
 */
const conferir = async () => {
  await clicar(botao(/^Conferir$/));
  for (let i = 0; i < 600 && [...container.querySelectorAll('button')].some(b => b.textContent?.trim() === 'Conferindo…'); i++) await assentar(50);
  await assentar(20);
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
const nomesNaPasta = () => [...container.querySelectorAll('.ide-arquivo .truncate')].map(b => b.textContent);
const abrir = (nome: string) => act(() => {
  ([...container.querySelectorAll('.ide-arquivo')].find(b => b.querySelector('.truncate')?.textContent === nome) as HTMLButtonElement).click();
});
const terminal = () => container.querySelector('.sv-saida')!.textContent ?? '';
const digitar = async (comando: string, ms = 20) => {
  const campo = container.querySelector('input[aria-label="Linha de comando"]') as HTMLInputElement;
  setar(campo, comando);
  await act(async () => { campo.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
  await assentar(ms);
};
const concluir = () => botao(/Concluir a lição|Faltam/);

/** Escreve a referência pela tela: cria o que falta pelo botão, escreve cada arquivo e exporta a chave. */
async function escreverReferencia(licao: LicaoDeConstrucao) {
  const def = definicaoNoJava(licao);
  const ref = referenciaNoJava(licao);
  for (const [nome, texto] of Object.entries(ref.arquivos)) {
    if (!def.editaveis.includes(nome)) continue;
    if (!nomesNaPasta().includes(nome)) await clicar(botao(new RegExp(`^Novo: ${nome.split('/').pop()!.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`)));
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

describe('o projeto de servidor em Java, pela tela', () => {
  it.each(LICOES_DE_CONSTRUCAO)('a lição %s se vence escrevendo a referência e conferindo', async licao => {
    const aoVencer = desenhar(licao);
    await assentar(50);
    expect(concluir()?.textContent).toMatch(/^Faltam \d+$/);
    await escreverReferencia(licao);
    await conferir();
    expect(concluir()?.textContent).toBe('Concluir a lição');
    await clicar(concluir());
    expect(aoVencer).toHaveBeenCalled();
  }, 60000);

  it('mudar o código depois de conferir deixa a conferência velha', async () => {
    desenhar('rotas');
    await assentar(50);
    await escreverReferencia('rotas');
    await conferir();
    expect(concluir()?.textContent).toBe('Concluir a lição');
    abrir('src/main/java/clube/App.java');
    setar(editor(), `${editor().value}\n// mudei\n`);
    expect(concluir()?.textContent).toMatch(/^Faltam \d+$/);
  }, 60000);

  it('o mvn exec:java deixa a API de pé, sem prompt, até o Ctrl+C', async () => {
    desenhar('rotas');
    await assentar(50);
    await clicar(botao(/^mvn compile exec:java$/));
    expect(terminal()).toContain('~/clube$ mvn compile exec:java');
    expect(terminal()).toContain('Listening on http://localhost:3000/');
    expect(terminal()).not.toContain('BUILD SUCCESS');
    const campo = container.querySelector('input[aria-label="Linha de comando"]') as HTMLInputElement;
    expect(campo.disabled).toBe(true);
    await clicar(botao(/Parar \(Ctrl\+C\)/));
    expect(terminal()).toContain('^C');
    expect(campo.disabled).toBe(false);
  }, 60000);

  it('o export põe a chave no ambiente, e o echo a lê', async () => {
    desenhar('acesso');
    await assentar(50);
    await digitar('export CHAVE_DA_API=abacaxi');
    await digitar('echo $CHAVE_DA_API');
    expect(terminal()).toMatch(/echo \$CHAVE_DA_API\s*abacaxi/);
    await digitar('unset CHAVE_DA_API');
    await digitar('echo "[$CHAVE_DA_API]"');
    expect(terminal()).toContain('"[]"');
  }, 60000);

  it('a chave exportada chega ao System.getenv da API', async () => {
    desenhar('acesso');
    await assentar(50);
    await escreverReferencia('acesso');
    await digitar('export CHAVE_DA_API=abacaxi');
    await clicar(botao(/^mvn compile exec:java$/));
    const apagar = async (chave: string) => {
      const sel = container.querySelector('select[aria-label="Método"]') as HTMLSelectElement;
      act(() => {
        Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(sel, 'DELETE');
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      });
      setar(container.querySelector('input[aria-label="Endereço"]') as HTMLInputElement, 'http://localhost:3000/saidas/1');
      await clicar(botao(/^Cabeçalhos/));
      setar(container.querySelector('input[aria-label="Nome do cabeçalho 1"]') as HTMLInputElement, 'Authorization');
      setar(container.querySelector('input[aria-label="Valor do cabeçalho 1"]') as HTMLInputElement, `Bearer ${chave}`);
      await act(async () => { (container.querySelector('form.sv-pedido') as HTMLFormElement).requestSubmit(); });
      await assentar(50);
      return container.querySelector('.sv-status strong')?.textContent ?? '';
    };
    /* A chave do exemplo, que a lição trouxe exportada, deixou de valer: quem vale é a de agora. */
    expect(await apagar('pinheiro-azul-2026')).toMatch(/^401/);
    expect(await apagar('abacaxi')).toMatch(/^204/);
  }, 60000);

  it('o mvn test roda os testes do projeto', async () => {
    desenhar('testes');
    await assentar(50);
    await escreverReferencia('testes');
    await digitar('mvn test', 50);
    expect(terminal()).toMatch(/Tests run: \d+, Failures: 0, Errors: 0/);
    expect(terminal()).toContain('BUILD SUCCESS');
  }, 60000);

  it('o log que a API escreve aparece na pasta, só de leitura, e o cat o lê', async () => {
    desenhar('testes');
    await assentar(50);
    await escreverReferencia('testes');
    await clicar(botao(/^mvn compile exec:java$/));
    const sel = container.querySelector('select[aria-label="Método"]') as HTMLSelectElement;
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(sel, 'GET');
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    });
    setar(container.querySelector('input[aria-label="Endereço"]') as HTMLInputElement, 'http://localhost:3000/saidas');
    await act(async () => { (container.querySelector('form.sv-pedido') as HTMLFormElement).requestSubmit(); });
    await assentar(50);
    expect(nomesNaPasta()).toContain('logs/api.log');
    abrir('logs/api.log');
    expect(editor().readOnly).toBe(true);
    expect(editor().value).toMatch(/GET \/saidas 200/);
    await clicar(botao(/Parar \(Ctrl\+C\)/));
    expect(nomesNaPasta()).toContain('saidas.db');
    await digitar('cat logs/api.log');
    expect(terminal()).toMatch(/GET \/saidas 200/);
  }, 60000);
});
