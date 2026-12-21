// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import LaboratorioDeGo from './LaboratorioDeGo';
import type { Vereda } from '../curriculum/veredas';
import { LICOES_DA_CC_SI003, type LicaoDoGo } from '../labs/metasDaCcSi003';
import * as R from '../labs/referenciasDaCcSi003';

/*
  O laboratório da CC-SI003, clicado.

  O motor é conferido em `metasDaCcSi003.test.ts`, e o simulador contra o Go
  de verdade em `goSimulado.test.ts` e `referenciasDaCcSi003.test.ts`. O que
  só a tela pode errar é o caminho até lá: os botões da lição digitarem o
  comando, o go.mod e o binário aparecerem na pasta, o ./clube rodar o
  compilado e não o que está no editor, e a entrada chegar ao Scanner.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const vereda = { id: 'cc-si003', code: 'CC-SI003', name: 'Go' } as unknown as Vereda;

let container: HTMLDivElement;
let root: Root;

const assentar = async (ms = 10) => { await act(async () => { await new Promise(r => setTimeout(r, ms)); }); };
const desenhar = async (licao: LicaoDoGo, aoVencer = vi.fn()) => {
  act(() => {
    root.render(
      <MemoryRouter>
        <LaboratorioDeGo vereda={vereda} licao={{ id: `lab-${licao}`, titulo: `Lição ${licao}`, licao }} userId="teste" aoVencer={aoVencer} aoSair={() => {}} />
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

describe('o laboratório de Go', () => {
  it('o go mod init escreve o go.mod, o go build deixa o binário e o ./clube roda o compilado', async () => {
    const aoVencer = await desenhar('compilar');
    expect(concluir()?.textContent).toBe(`Faltam ${LICOES_DA_CC_SI003.compilar.metas.length}`);

    await clicar(botao(/^go build$/));
    expect(terminal()).toContain('go.mod file not found');
    await clicar(botao(/^go mod init clube$/));
    expect(nomesDaPasta()).toContain('go.mod');
    await clicar(botao(/^go build$/));
    expect(terminal()).toContain('"os" imported and not used');
    expect(nomesDaPasta()).not.toContain('clube');

    escreverArquivo('main.go', R.REF_COMPILAR);
    await clicar(botao(/^go build$/));
    expect(nomesDaPasta()).toContain('clube');
    await clicar(botao(/^\.\/clube$/));
    expect(terminal()).toContain('4 unidades');

    escreverArquivo('main.go', R.REF_COMPILAR.replace('Clube Pioneiros', 'Clube Sentinelas'));
    await digitar('./clube');
    expect(terminal()).not.toContain('Clube Sentinelas');
    await clicar(botao(/^GOOS=windows go build$/));
    expect(nomesDaPasta()).toContain('clube.exe');
    await vencer(aoVencer);
  }, 30000);

  it('a entrada chega ao Scanner', async () => {
    const aoVencer = await desenhar('erros');
    await clicar(botao(/^go run \.$/));
    expect(terminal()).toContain('Bruno: 0 anos');
    escreverArquivo('main.go', R.REF_ERROS);
    entrada('Zé,doze\n');
    await clicar(botao(/^go run \.$/));
    expect(terminal()).toContain('linha 1: idade inválida: "doze"');
    await vencer(aoVencer);
  }, 30000);

  it('o go run -race aponta a corrida, e o conserto a cala', async () => {
    const aoVencer = await desenhar('corrida');
    await clicar(botao(/^go run -race \.$/));
    expect(terminal()).toContain('WARNING: DATA RACE');
    expect(terminal()).toContain('exit status 66');
    escreverArquivo('main.go', R.REF_CORRIDA);
    await assentar(700);
    await clicar(botao(/^go run -race \.$/));
    expect(terminal()).toContain('presenças: 40000');
    await vencer(aoVencer);
  }, 30000);

  it('GOMAXPROCS=1 roda com um núcleo, e a explicação se escreve na pasta', async () => {
    const aoVencer = await desenhar('nucleos');
    await clicar(botao(/^go build$/));
    await clicar(botao(/^\.\/clube$/));
    await clicar(botao(/^GOMAXPROCS=1 \.\/clube$/));
    const t = terminal();
    expect(t).toContain('núcleos em uso: 4');
    expect(t).toContain('núcleos em uso: 1');
    const [quatro, um] = [...t.matchAll(/concorrente: \d+ primos em (\S+)/g)].map(m => m[1]);
    escreverArquivo('explicacao.txt', `Com todos os núcleos, a versão concorrente levou: ${quatro}
Com GOMAXPROCS=1, a versão concorrente levou: ${um}

O que mudou entre os dois:
Com um núcleo o programa continua concorrente, as rotinas se revezam, mas não é paralelo: só uma anda de cada vez.

Um exemplo do dia a dia:
Uma pessoa que reveza entre lavar a louça e mexer a panela faz as duas coisas, mas duas pessoas, cada uma na sua, terminam antes.
`);
    await vencer(aoVencer);
  }, 30000);

  it.each([
    ['rotinas', R.REF_ROTINAS], ['canais', R.REF_CANAIS],
  ] as const)('%s fecha com a referência e o gesto do modelo', async (licao, ref) => {
    const aoVencer = await desenhar(licao);
    await clicar(botao(/^go run \.$/));
    escreverArquivo('main.go', ref);
    await vencer(aoVencer);
  }, 30000);
});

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

describe('o projeto da CC-SI003', () => {
  it('pergunta a modalidade, lembra a resposta, e deixa trocar', async () => {
    await desenhar('projeto');
    expect(container.textContent).toContain('O que vai ser o seu projeto?');
    await clicar(botao(/^Ferramenta de linha de comando/));
    expect(nomesDaPasta()).toContain('membros.csv');
    act(() => root.unmount());
    root = createRoot(container);
    await desenhar('projeto');
    expect(nomesDaPasta()).toContain('membros.csv');
    await clicar(botao(/^Trocar/));
    await clicar(botao(/^Serviço HTTP/));
    expect(nomesDaPasta()).toContain('dados.go');
    expect(container.querySelector('[aria-label="Cliente de testes"]')).toBeTruthy();
  }, 30000);

  it('a ferramenta fecha pelos botões do terminal', async () => {
    localStorage.setItem('trilha:cc-si003:projeto:teste', 'cli');
    const aoVencer = await desenhar('projeto');
    expect(container.querySelector('[aria-label="Cliente de testes"]')).toBeNull();
    await clicar(botao(/^go mod init clube$/));
    escreverArquivo('main.go', R.REF_PROJETO_CLI);
    escreverArquivo('README.md', R.REF_README_CLI);
    await clicar(botao(/^go build$/));
    await clicar(botao(/^\.\/clube -arquivo membros\.csv$/));
    expect(terminal()).toContain('Gabriel (Falcão, 15 anos)');
    expect(terminal()).toContain('linha 5: idade inválida: "doze"');
    await assentar(500);
    await vencer(aoVencer);
  }, 30000);

  it('o serviço fica de pé, responde ao cliente, e para no Ctrl+C', async () => {
    localStorage.setItem('trilha:cc-si003:projeto:teste', 'http');
    const aoVencer = await desenhar('projeto');
    await clicar(botao(/^go mod init clube$/));
    escreverArquivo('main.go', R.REF_PROJETO_HTTP);
    escreverArquivo('README.md', R.REF_README_HTTP);
    await clicar(botao(/^go build$/));
    await clicar(botao(/^\.\/clube$/));
    expect(container.textContent).toContain('servidor de pé em localhost:8080');
    expect(linhaDeComando().disabled).toBe(true);
    expect(botao(/^go build$/)?.hasAttribute('disabled')).toBe(true);
    await enviar('GET', 'http://localhost:8080/unidades');
    expect(resposta()).toContain('200');
    expect(resposta()).toContain('Tucano');
    await enviar('POST', 'http://localhost:8080/inscricoes', '{"nome": "Ana", ');
    expect(resposta()).toContain('400');
    await assentar(500);
    await vencer(aoVencer);
  }, 30000);

  it('o Ctrl+C do go run diz signal: interrupt, e depois ninguém responde', async () => {
    localStorage.setItem('trilha:cc-si003:projeto:teste', 'http');
    await desenhar('projeto');
    await digitar('go mod init clube');
    escreverArquivo('main.go', R.REF_PROJETO_HTTP);
    await digitar('go run .');
    expect(linhaDeComando().disabled).toBe(true);
    await clicar(botao(/^Parar \(Ctrl\+C\)$/));
    expect(terminal()).toContain('^C\nsignal: interrupt\n');
    expect(linhaDeComando().disabled).toBe(false);
    await enviar('GET', 'http://localhost:8080/unidades');
    expect(resposta()).toContain('ECONNREFUSED');
  }, 30000);

  it('o log.Fatal num handler derruba o servidor, e o prompt volta', async () => {
    localStorage.setItem('trilha:cc-si003:projeto:teste', 'http');
    await desenhar('projeto');
    await digitar('go mod init clube');
    escreverArquivo('main.go', `package main

import (
	"log"
	"net/http"
)

func main() {
	http.HandleFunc("GET /fim", func(w http.ResponseWriter, r *http.Request) { log.Fatal("acabou") })
	http.ListenAndServe(":8080", nil)
}
`);
    await digitar('go run .');
    await enviar('GET', 'http://localhost:8080/fim');
    expect(terminal()).toMatch(/acabou\nexit status 1\n/);
    expect(linhaDeComando().disabled).toBe(false);
  }, 30000);
});
