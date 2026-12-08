// @vitest-environment jsdom
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import initSqlJs from 'sql.js';
import LaboratorioDeServidor from './LaboratorioDeServidor';
import type { Vereda, LicaoDeVereda } from '../curriculum/veredas';
import { LICOES_DA_CC_BE001, type LicaoDaCcBe001 } from '../labs/metasDaCcBe001';
import { servidorNaMesmaThread } from '../labs/servidorNaMesmaThread';
import type { MotorSqlJs } from '../labs/sqliteNoNode';
import { API_9, SERVIDOR_1 } from '../labs/referenciasDaCcBe001';

/*
  O laboratório da CC-BE001, clicado.

  O motor é conferido em `metasDaCcBe001.test.ts`, com o Express de verdade
  ao lado. O que só a tela pode errar é o caminho até lá: o terminal
  instalar e subir, o servidor ficar de pé entre um pedido e outro, o Ctrl+C
  derrubá-lo, o cliente montar o pedido do formulário, e a coleção rodar.

  O worker não existe no jsdom: a tela recebe o mesmo `iniciarNode`, na
  mesma thread.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let SQL: MotorSqlJs;
beforeAll(async () => { SQL = await initSqlJs(); });

const vereda = { id: 'cc-be001', code: 'CC-BE001', name: 'Node' } as unknown as Vereda;
const licaoDe = (licao: LicaoDaCcBe001): Extract<LicaoDeVereda, { tipo: 'servidor' }> => ({
  id: `lab-${licao}`, tipo: 'servidor', titulo: `Lição ${licao}`, resumo: '', licao,
  verificacoes: LICOES_DA_CC_BE001[licao].metas.map(m => m.id),
});

let container: HTMLDivElement;
let root: Root;

const desenhar = (licao: LicaoDaCcBe001, aoVencer = vi.fn()) => {
  act(() => {
    root.render(
      <MemoryRouter>
        <LaboratorioDeServidor vereda={vereda} licao={licaoDe(licao)} userId="teste" aoVencer={aoVencer} aoSair={() => {}}
          criarServidor={() => servidorNaMesmaThread(SQL)} />
      </MemoryRouter>,
    );
  });
  return aoVencer;
};

const assentar = async (ms = 20) => { await act(async () => { await new Promise(r => setTimeout(r, ms)); }); };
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
  ([...container.querySelectorAll('.ide-arquivo')].find(b => b.querySelector('.truncate')?.textContent === nome) as HTMLButtonElement).click();
});
const terminal = () => container.querySelector('.sv-saida')!.textContent ?? '';
const digitar = async (comando: string) => {
  const campo = container.querySelector('input[aria-label="Linha de comando"]') as HTMLInputElement;
  setar(campo, comando);
  await act(async () => { campo.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
  await assentar();
};
const enviar = async (metodo: string, url: string, corpo = '') => {
  const sel = container.querySelector('select[aria-label="Método"]') as HTMLSelectElement;
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(sel, metodo);
    sel.dispatchEvent(new Event('change', { bubbles: true }));
  });
  setar(container.querySelector('input[aria-label="Endereço"]') as HTMLInputElement, url);
  await clicar(botao(/^Corpo$/));
  setar(container.querySelector('textarea[aria-label="Corpo do pedido"]') as HTMLTextAreaElement, corpo);
  await act(async () => { (container.querySelector('form.sv-pedido') as HTMLFormElement).requestSubmit(); });
  await assentar();
};
const resposta = () => container.querySelector('[aria-label="Resposta"]')!.textContent ?? '';
const concluir = () => botao(/Concluir a lição|Faltam/);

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

describe('o laboratório do servidor', () => {
  it('instala, sobe, responde, e só muda a resposta depois de subir de novo', async () => {
    const aoVencer = desenhar('primeiro');
    expect(concluir()?.textContent).toBe('Faltam 4');

    /* Só de comentário, o programa roda e termina: o terminal volta ao prompt. */
    await digitar('node servidor.js');
    expect((container.querySelector('input[aria-label="Linha de comando"]') as HTMLInputElement).disabled).toBe(false);
    await enviar('GET', 'http://localhost:3000/');
    expect(resposta()).toContain('ECONNREFUSED');

    await digitar('npm install express');
    expect(terminal()).toContain('added 66 packages');
    abrir('package.json');
    expect(editor().value).toContain('"express": "^5.1.0"');

    abrir('servidor.js');
    setar(editor(), SERVIDOR_1.replace('Olá!', 'Oi!'));
    await digitar('node servidor.js');
    expect(terminal()).toContain('Servidor ouvindo em http://localhost:3000');
    expect((container.querySelector('input[aria-label="Linha de comando"]') as HTMLInputElement).disabled).toBe(true);

    await enviar('GET', 'http://localhost:3000/');
    expect(resposta()).toContain('200 OK');
    expect(resposta()).toContain('Oi! Aqui é a API');

    /* O código muda, e o servidor de pé continua respondendo o antigo. */
    setar(editor(), SERVIDOR_1);
    await enviar('GET', 'http://localhost:3000/');
    expect(resposta()).toContain('Oi! Aqui é a API');

    await clicar(botao(/Parar \(Ctrl\+C\)/));
    expect(terminal()).toContain('^C');
    await digitar('node servidor.js');
    await enviar('GET', 'http://localhost:3000/');
    expect(resposta()).toContain('Olá! Aqui é a API');

    await clicar(botao(/^Conferir$/));
    await assentar(50);
    expect(concluir()?.textContent).toBe('Concluir a lição');
    await clicar(concluir());
    expect(aoVencer).toHaveBeenCalled();
  });

  it('o servidor que cai leva a porta junto, e o pedido seguinte é recusado', async () => {
    desenhar('rotas');
    setar(editor(), `const express = require('express');
const app = express();
app.get('/', (req, res) => { setTimeout(() => { throw new Error('caiu de vez'); }, 5); });
app.listen(3000, () => console.log('de pé'));
`);
    await digitar('npm start');
    expect(terminal()).toContain('> api-do-clube@1.0.0 start');
    expect(terminal()).toContain('de pé');
    await enviar('GET', 'http://localhost:3000/');
    expect(resposta()).toContain('socket hang up');
    expect(terminal()).toContain('Error: caiu de vez');
    expect((container.querySelector('input[aria-label="Linha de comando"]') as HTMLInputElement).disabled).toBe(false);
    await enviar('GET', 'http://localhost:3000/');
    expect(resposta()).toContain('ECONNREFUSED');
  });

  it('o ls esconde o .env, e o ls -a o mostra', async () => {
    desenhar('ambiente');
    await clicar(botao(/Novo: \.env$/));
    setar(editor(), 'CHAVE_DA_DIRETORIA=pinheiro-42\n');
    await digitar('ls');
    expect(terminal()).not.toMatch(/\.env/);
    await digitar('ls -a');
    expect(terminal()).toContain('.env');
    await digitar('npm start');
    expect(terminal()).toContain('Servidor ouvindo');
  });

  it('a coleção roda inteira contra o servidor de pé', async () => {
    desenhar('documentar');
    abrir('API.md');
    setar(editor(), API_9);
    await digitar('npm start');
    const salvar = async (nome: string, metodo: string, url: string, corpo = '', chave = '') => {
      const sel = container.querySelector('select[aria-label="Método"]') as HTMLSelectElement;
      act(() => {
        Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(sel, metodo);
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      });
      setar(container.querySelector('input[aria-label="Endereço"]') as HTMLInputElement, url);
      await clicar(botao(/^Corpo$/));
      setar(container.querySelector('textarea[aria-label="Corpo do pedido"]') as HTMLTextAreaElement, corpo);
      await clicar(botao(/^Cabeçalhos/));
      setar(container.querySelector('input[aria-label="Nome do cabeçalho 1"]') as HTMLInputElement, chave ? 'x-chave' : '');
      setar(container.querySelector('input[aria-label="Valor do cabeçalho 1"]') as HTMLInputElement, chave);
      await clicar(botao(/^Coleção/));
      setar(container.querySelector('input[aria-label="Nome do pedido"]') as HTMLInputElement, nome);
      await clicar(botao(/^Salvar na coleção$/));
    };
    await salvar('Saudação', 'GET', 'http://localhost:3000/');
    await salvar('Lista', 'GET', 'http://localhost:3000/membros?unidade=Onça');
    await salvar('Um', 'GET', 'http://localhost:3000/membros/99');
    await salvar('Cadastrar', 'POST', 'http://localhost:3000/membros', '{"nome":"Lia","unidade":"Onça","idade":11}');
    await salvar('Alterar', 'PUT', 'http://localhost:3000/membros/1', '{"nome":"Ana","unidade":"Onça","idade":11}');
    await salvar('Remover', 'DELETE', 'http://localhost:3000/membros/2', '', 'pinheiro-42');
    await clicar(botao(/Rodar a coleção/));
    await assentar(50);
    const rodada = container.querySelector('[aria-label="Resultado da rodada"]')!.textContent ?? '';
    expect(rodada).toContain('404 Um');
    expect(rodada).toContain('204 Remover');
    await clicar(botao(/^Conferir$/));
    await assentar(50);
    expect(concluir()?.textContent).toBe('Concluir a lição');
  });
});
