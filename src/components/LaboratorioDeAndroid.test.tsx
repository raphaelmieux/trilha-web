// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import LaboratorioDeAndroid from './LaboratorioDeAndroid';
import { VEREDAS, licoesDaVereda, type LicaoDeVereda } from '../curriculum/veredas';
import { AFIRMACOES, ATIVIDADE, PACOTE, type LicaoDaCcMb003 } from '../labs/metasDaCcMb003';
import { contextoDaReferencia } from '../labs/referenciasDaCcMb003';
import { salvarRascunho, limparRascunhos } from '../lib/rascunho';

/*
  O laboratório de Android, clicado.

  As metas são conferidas pelo motor em `metasDaCcMb003.test.ts`. O que só a
  tela pode errar é o caminho até elas: o Run abrir o app no emulador, o
  toque chegar ao botão do app, o assistente criar o projeto, o gerenciador
  criar o emulador, os botões do emulador fazerem o que dizem, e a lista
  envelhecer quando o código muda. Cada lição é vencida aqui pelos botões,
  com a solução de referência no editor.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

type Lab = Extract<LicaoDeVereda, { tipo: 'android' }>;
const vereda = VEREDAS.find(v => v.id === 'cc-mb003')!;
const labs = licoesDaVereda(vereda).filter(l => l.tipo === 'android') as Lab[];
const lab = (licao: LicaoDaCcMb003) => labs.find(l => l.licao === licao)!;

let container: HTMLDivElement;
let root: Root;

const desenhar = (l: Lab, aoVencer = vi.fn()) => {
  act(() => {
    root.render(
      <MemoryRouter>
        <LaboratorioDeAndroid vereda={vereda} licao={l} userId="teste" aoVencer={aoVencer} aoSair={() => {}} />
      </MemoryRouter>,
    );
  });
  return aoVencer;
};

const botoes = () => [...document.body.querySelectorAll('button')];
const botao = (texto: RegExp) => botoes().find(b => texto.test(b.textContent ?? '') || texto.test(b.getAttribute('aria-label') ?? '') || texto.test(b.title)) as HTMLButtonElement | undefined;
const clicar = (b: HTMLElement | undefined) => { expect(b).toBeTruthy(); act(() => { b!.click(); }); };
const run = () => clicar(container.querySelector('.and-run') as HTMLButtonElement);
const botaoDeEntregar = () => botoes().find(b => /Entregar|Execute de novo|Execute primeiro|Faltam/.test(b.textContent ?? ''));
const escrever = (el: HTMLInputElement | HTMLTextAreaElement, texto: string) => act(() => {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, texto);
  el.dispatchEvent(new Event('input', { bubbles: true }));
});
const tela = () => container.querySelector('.fl-app')?.textContent ?? '';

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

const comReferencia = (licao: LicaoDaCcMb003) => {
  const ctx = contextoDaReferencia(licao);
  salvarRascunho('teste', `${vereda.code}-${lab(licao).id}`, {
    arquivos: ctx.arquivos, assistente: ctx.assistente, emulador: licao === 'projeto' ? null : ctx.emulador, caderno: ctx.caderno,
  });
};

describe('o laboratório de Android', () => {
  it('antes do Run não há app no emulador, e a lista pede para executar', () => {
    desenhar(lab('ciclo'));
    expect(container.textContent).toContain('Clique em Run');
    expect(botaoDeEntregar()?.textContent).toContain('Execute primeiro');
  });

  it('o modelo da câmera cai, e o Logcat mostra a exceção', () => {
    desenhar(lab('permissao'));
    run();
    clicar(botao(/^Tirar foto$/));
    expect(tela()).toContain('Clube parou');
    expect(container.querySelector('.and-logcat')?.textContent).toContain('java.lang.SecurityException');
  });

  it('com erro de compilação nada abre, e a aba Build mostra o erro', () => {
    salvarRascunho('teste', `${vereda.code}-${lab('ciclo').id}`, {
      arquivos: { ...contextoDaReferencia('ciclo').arquivos, [ATIVIDADE]: `package ${PACOTE}\n\nfun x(): Int = "a"\n` },
      assistente: null, emulador: { aparelho: 'Pixel 8', api: 35 }, caderno: {},
    });
    desenhar(lab('ciclo'));
    run();
    expect(container.textContent).toContain('BUILD FAILED');
    expect(container.textContent).toContain('MainActivity.kt:3:16');
  });

  it('os botões do emulador giram, mandam para o início e encerram o processo', () => {
    comReferencia('ciclo');
    desenhar(lab('ciclo'));
    run();
    escrever(container.querySelector('.fl-campo input') as HTMLInputElement, 'Davi');
    clicar(botao(/Girar o aparelho/));
    expect((container.querySelector('.fl-campo input') as HTMLInputElement).value).toBe('Davi');
    expect(botao(/encerra o processo/)?.disabled).toBe(true);
    clicar(botao(/^Início$/));
    clicar(botao(/encerra o processo/));
    clicar(container.querySelector('.fl-icone-do-app') as HTMLButtonElement);
    expect((container.querySelector('.fl-campo input') as HTMLInputElement).value).toBe('Davi');
  });

  it('o assistente cria o projeto com o nome, o pacote e a atividade', () => {
    desenhar(lab('projeto'));
    clicar(botao(/New Project/));
    clicar(botao(/^Next$/));
    const [nome, pacote] = [...document.body.querySelectorAll('.and-campo input')] as HTMLInputElement[];
    escrever(nome, 'Clube');
    expect(pacote.value).toBe('com.example.clube');
    escrever(pacote, PACOTE);
    clicar(botao(/^Finish$/));
    expect(container.textContent).toContain('app/src/main/java/br/clube/app/MainActivity.kt');
    run();
    expect(container.textContent).toContain('No target device found');
    clicar(botao(/Device Manager/));
    clicar(botao(/Create Virtual Device/));
    clicar(botao(/^Finish$/));
    run();
    expect(tela()).toContain('Hello Android!');
  });

  it.each(labs.map(l => [l.licao, l] as const))('%s se vence pelos botões, com a solução no editor', (licao, l) => {
    comReferencia(licao);
    const aoVencer = desenhar(l);
    if (licao === 'comparar') {
      AFIRMACOES.forEach(a => {
        const verdade = contextoDaReferencia('comparar').caderno[a.id];
        if (!verdade) return;
        const rotulo = { vantagem: 'Vantagem', desvantagem: 'Desvantagem', mito: 'Não é verdade' }[verdade];
        const item = [...container.querySelectorAll('li')].find(li => li.textContent?.includes(a.texto))!;
        const b = [...item.querySelectorAll('button')].find(x => x.textContent === rotulo)!;
        if (b.getAttribute('aria-pressed') !== 'true') clicar(b);
      });
    } else if (licao === 'projeto') {
      clicar(botao(/Device Manager/));
      clicar(botao(/Create Virtual Device/));
      clicar(botao(/^Finish$/));
      run();
    } else {
      run();
    }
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

  it('o console roda o kotlinc e mostra a saída', () => {
    comReferencia('kotlin');
    desenhar(lab('kotlin'));
    run();
    expect(container.querySelector('.and-terminal')?.textContent).toContain('Tucano tem 110 pontos');
  });
});
