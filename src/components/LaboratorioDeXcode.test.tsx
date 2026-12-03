// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import LaboratorioDeXcode from './LaboratorioDeXcode';
import { VEREDAS, licoesDaVereda, type LicaoDeVereda } from '../curriculum/veredas';
import { type LicaoDaCcMb004 } from '../labs/metasDaCcMb004';
import { contextoDaReferencia } from '../labs/referenciasDaCcMb004';
import { salvarRascunho, limparRascunhos } from '../lib/rascunho';

/*
  O laboratório de Swift, clicado.

  As metas são conferidas pelo motor em `metasDaCcMb004.test.ts`. O que só a
  tela pode errar é o caminho até elas: o Run abrir o app no simulador, o
  toque chegar ao botão do app, o assistente criar o projeto, os botões do
  simulador fazerem o que dizem, e a lista envelhecer quando o código muda.
  Cada lição é vencida aqui pelos botões, com a solução de referência no
  editor.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

type Lab = Extract<LicaoDeVereda, { tipo: 'swift' }>;
const vereda = VEREDAS.find(v => v.id === 'cc-mb004')!;
const labs = licoesDaVereda(vereda).filter(l => l.tipo === 'swift') as Lab[];
const lab = (licao: LicaoDaCcMb004) => labs.find(l => l.licao === licao)!;

let container: HTMLDivElement;
let root: Root;

const desenhar = (l: Lab, aoVencer = vi.fn()) => {
  act(() => {
    root.render(
      <MemoryRouter>
        <LaboratorioDeXcode vereda={vereda} licao={l} userId="teste" aoVencer={aoVencer} aoSair={() => {}} />
      </MemoryRouter>,
    );
  });
  return aoVencer;
};

const botoes = () => [...document.body.querySelectorAll('button')];
const botao = (texto: RegExp) => botoes().find(b => texto.test(b.textContent ?? '') || texto.test(b.getAttribute('aria-label') ?? '') || texto.test(b.title)) as HTMLButtonElement | undefined;
const clicar = (b: HTMLElement | undefined) => { expect(b).toBeTruthy(); act(() => { b!.click(); }); };
const run = () => clicar(container.querySelector('.xc-run') as HTMLButtonElement);
const botaoDeEntregar = () => botoes().find(b => /Entregar|Execute de novo|Execute primeiro|Faltam/.test(b.textContent ?? ''));
const escrever = (el: HTMLInputElement | HTMLTextAreaElement, texto: string) => act(() => {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, texto);
  el.dispatchEvent(new Event('input', { bubbles: true }));
});
const tela = () => container.querySelector('.ios-app')?.textContent ?? '';

beforeEach(() => {
  limparRascunhos();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  limparRascunhos();
});

const comReferencia = (licao: LicaoDaCcMb004) => {
  const ctx = contextoDaReferencia(licao);
  salvarRascunho('teste', `${vereda.code}-${lab(licao).id}`, { arquivos: ctx.arquivos, assistente: ctx.assistente });
};

describe('o laboratório de Swift', () => {
  it('são sete laboratórios', () => {
    expect(labs.length).toBe(7);
  });

  it('antes do Run não há app no simulador, e a lista pede para executar', () => {
    desenhar(lab('interface'));
    expect(container.textContent).toContain('Clique em Run');
    expect(botaoDeEntregar()?.textContent).toContain('Execute primeiro');
  });

  it('o modelo da chamada não compila, e Problemas mostra o erro', () => {
    desenhar(lab('estado'));
    run();
    expect(container.textContent).toContain('Build Failed');
    expect(container.textContent).toContain("cannot assign to property: 'self' is immutable");
    expect(container.querySelector('.ios-app')).toBeNull();
  });

  it('o toque chega ao app, e girar e ir ao início não perdem o estado', () => {
    comReferencia('final');
    desenhar(lab('final'));
    run();
    clicar([...container.querySelectorAll('.ios-app button')].find(b => b.textContent === '+10') as HTMLButtonElement);
    expect(tela()).toContain('10 pontos');
    clicar(botao(/Girar o iPhone/));
    expect(tela()).toContain('10 pontos');
    clicar(botao(/Tela de início/));
    clicar(container.querySelector('.xc-icone-do-app') as HTMLButtonElement);
    expect(tela()).toContain('10 pontos');
    clicar(botao(/Fechar o app/));
    clicar(container.querySelector('.xc-icone-do-app') as HTMLButtonElement);
    expect(tela()).not.toContain('10 pontos');
  });

  it('o print do app sai no console', () => {
    comReferencia('projeto');
    desenhar(lab('projeto'));
    run();
    expect(container.querySelector('[aria-label="Console"]')?.textContent).toContain('O app abriu');
  });

  it('o assistente cria o projeto com o nome e o identificador', () => {
    desenhar(lab('projeto'));
    clicar(botao(/Create New Project/));
    clicar(botao(/^Next$/));
    const [nome, organizacao, pacote] = [...document.body.querySelectorAll('.xc-campo input')] as HTMLInputElement[];
    escrever(nome, 'Clube');
    escrever(organizacao, 'br.clube');
    expect(pacote.value).toBe('br.clube.Clube');
    clicar(botao(/^Create$/));
    expect(container.textContent).toContain('ClubeApp.swift');
    run();
    expect(tela()).toContain('Hello, world!');
  });

  it.each(labs.map(l => [l.licao, l] as const))('%s se vence pelos botões, com a solução no editor', (licao, l) => {
    comReferencia(licao);
    const aoVencer = desenhar(l);
    run();
    expect(botaoDeEntregar()?.textContent).toContain('Entregar');
    act(() => { botaoDeEntregar()!.click(); });
    expect(aoVencer).toHaveBeenCalled();
  });

  it('mudar o código depois do Run pede outra execução', () => {
    comReferencia('estado');
    desenhar(lab('estado'));
    run();
    const editor = container.querySelector('.ide textarea') as HTMLTextAreaElement;
    escrever(editor, `${editor.value}\n// mudou`);
    expect(botaoDeEntregar()?.textContent).toContain('Execute de novo');
  });

  it('o console roda o swiftc com a entrada e mostra a saída', () => {
    comReferencia('opcional');
    desenhar(lab('opcional'));
    run();
    const terminal = container.querySelector('.xc-terminal')?.textContent ?? '';
    expect(terminal).toContain('swiftc main.swift -o clube && ./clube');
    expect(terminal).toContain('Ana (Nana) — 12 anos');
  });

  it('o arquivo de dados abre só para ler, e a tela se escreve', () => {
    desenhar(lab('interface'));
    expect((container.querySelector('.ide textarea') as HTMLTextAreaElement).readOnly).toBe(false);
    clicar(botoes().find(b => b.textContent?.includes('Dados.swift')));
    expect((container.querySelector('.ide textarea') as HTMLTextAreaElement).readOnly).toBe(true);
  });
});
