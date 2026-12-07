// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import LaboratorioDoInstalavel from './LaboratorioDoInstalavel';
import { VEREDAS } from '../curriculum/veredas';
import { EMAIL_DA_ANA } from '../labs/instalavelDoApp';
import type { PlataformaMobile } from '../labs/appDoProjeto';

/*
  O laboratório do instalável, clicado.

  As tarefas são conferidas pelo motor em `instalavelDoApp.test.ts`. O que só
  a tela pode errar é o caminho até elas: o assistente que gera de verdade, o
  chat que manda o arquivo escolhido, cada caixa do celular da Ana levando à
  seguinte, e o app que abre no fim sendo o da etapa instalada.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const vereda = VEREDAS.find(v => v.id === 'cc-mb005')!;
let container: HTMLDivElement;
let root: Root;

const desenhar = (p: PlataformaMobile, aoVencer = vi.fn()) => {
  act(() => {
    root.render(
      <MemoryRouter>
        <LaboratorioDoInstalavel vereda={vereda} titulo="As Saídas no celular da Ana" plataforma={p} aoVencer={aoVencer} aoSair={() => {}} />
      </MemoryRouter>,
    );
  });
  return aoVencer;
};

const botao = (texto: RegExp) => [...document.body.querySelectorAll('button')].find(b => texto.test((b.textContent ?? '').trim()));
const clicar = (b: Element | undefined | null) => { expect(b, 'botão não encontrado').toBeTruthy(); act(() => { (b as HTMLElement).click(); }); };
const escrever = (el: HTMLInputElement, v: string) => act(() => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, v);
  el.dispatchEvent(new Event('input', { bubbles: true }));
});
const porRotulo = (r: string) => {
  const label = [...document.body.querySelectorAll('label')].find(l => l.textContent?.startsWith(r));
  return label!.querySelector('input') as HTMLInputElement;
};
const radio = (texto: RegExp) => [...document.body.querySelectorAll('label')].find(l => texto.test(l.textContent ?? ''))!.querySelector('input')!;
const ana = () => document.body.querySelector('[aria-label="O celular da Ana"]')!;
const naAna = (texto: RegExp) => [...ana().querySelectorAll('button')].find(b => texto.test((b.textContent ?? '').trim() || b.getAttribute('aria-label') || ''));
const concluir = () => botao(/Concluir a lição|Faltam/);

beforeEach(() => {
  vi.useFakeTimers();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
});

/** No Android, a Ana recebe, esbarra na licença, permite, instala e abre. */
function anaInstalaPeloChat() {
  clicar(naAna(/Chat do clube/));
  clicar([...ana().querySelectorAll('button')].find(b => /\.apk/.test(b.textContent ?? '')));
  expect(ana().textContent).toContain('não tem permissão para instalar apps desconhecidos');
  clicar(naAna(/^Configurações$/));
  clicar(ana().querySelector('[role="switch"]'));
  clicar(ana().querySelector('[aria-label="Voltar"]'));
  clicar(naAna(/^Instalar$/));
  clicar(naAna(/^Abrir$/));
}

/** O app abre buscando a BrasilAPI: o relógio da página anda, e a Ana toca em Tiradentes. */
function abrirTiradentes() {
  act(() => { vi.advanceTimersByTime(2000); });
  clicar([...ana().querySelectorAll('button, [role="button"]')].find(b => /^Tiradentes/.test((b.textContent ?? '').trim())));
}

describe('o laboratório do instalável', () => {
  it('no Flutter, o terminal gera o APK de hoje, e a Ana abre o app com o aviso', () => {
    const aoVencer = desenhar('flutter');
    expect(concluir()?.textContent).toBe('Faltam 4');
    const linha = document.body.querySelector('[aria-label="Linha de comando"]') as HTMLInputElement;
    escrever(linha, 'flutter build apk');
    act(() => { linha.form!.requestSubmit(); });
    expect(container.textContent).toContain('✓ Built build/app/outputs/flutter-apk/app-release.apk');
    clicar(radio(/app-release\.apk/));
    clicar(botao(/^Mandar$/));
    expect(container.textContent).toContain('Mandado: app-release.apk de 14/11.');
    anaInstalaPeloChat();
    abrirTiradentes();
    expect(ana().textContent).toContain('Avisar');
    expect(concluir()?.textContent).toBe('Concluir a lição');
    clicar(concluir());
    expect(aoVencer).toHaveBeenCalled();
  });

  it('no Flutter, o APK da semana passada abre o app sem o aviso, e a última tarefa fica vermelha', () => {
    desenhar('flutter');
    clicar(botao(/^Mandar$/));
    expect(container.textContent).toContain('Mandado: app-release.apk de 09/11.');
    anaInstalaPeloChat();
    abrirTiradentes();
    expect(ana().textContent).not.toContain('Avisar');
    expect(concluir()?.textContent).toBe('Faltam 3');
  });

  it('no Android, o assistente propõe o App Bundle, e o .aab não abre no celular da Ana', () => {
    desenhar('android');
    clicar(botao(/^Build$/));
    clicar(botao(/Generate Signed App Bundle or APK/));
    expect((radio(/Android App Bundle/) as HTMLInputElement).checked).toBe(true);
    clicar(botao(/^Next$/));
    escrever(porRotulo('Key store path'), '/home/desbravador/chaves/saidas.jks');
    escrever(porRotulo('Password'), 'pioneiros');
    escrever(porRotulo('Key alias'), 'saidas');
    clicar(botao(/^Next$/));
    clicar(botao(/^Create$/));
    clicar(radio(/app-release\.aab/));
    clicar(botao(/^Mandar$/));
    clicar(naAna(/Chat do clube/));
    clicar([...ana().querySelectorAll('button')].find(b => /\.aab/.test(b.textContent ?? '')));
    expect(ana().textContent).toContain('Não foi possível abrir o arquivo.');
  });

  it('no Android, o APK assinado de hoje fecha a lição', () => {
    desenhar('android');
    clicar(botao(/^Build$/));
    clicar(botao(/Generate Signed App Bundle or APK/));
    clicar(radio(/^APK/));
    clicar(botao(/^Next$/));
    escrever(porRotulo('Key store path'), '/home/desbravador/chaves/saidas.jks');
    escrever(porRotulo('Key alias'), 'saidas');
    escrever(porRotulo('Password'), '123');
    expect(container.textContent).toContain('pelo menos 6 caracteres');
    escrever(porRotulo('Password'), 'pioneiros');
    clicar(botao(/^Next$/));
    clicar(botao(/^Create$/));
    expect(container.textContent).toContain('gerado em app/release/app-release.apk');
    clicar(radio(/14\/11/));
    clicar(botao(/^Mandar$/));
    anaInstalaPeloChat();
    expect(concluir()?.textContent).toBe('Concluir a lição');
  });

  it('no iPhone, o convite antes do processamento instala o build 1, e Atualizar resolve', () => {
    desenhar('ios');
    clicar(botao(/Product › Archive/));
    clicar(botao(/^Distribute$/));
    expect(container.textContent).toContain('Build 2 — Processando…');
    const email = porRotulo('E-mail do testador');
    escrever(email, EMAIL_DA_ANA);
    act(() => { email.form!.requestSubmit(); });
    clicar(naAna(/App Store/));
    clicar(naAna(/^Obter$/));
    clicar(naAna(/E-mail/));
    clicar(naAna(/Ver no TestFlight/));
    expect(ana().textContent).toContain('Build 1');
    clicar(naAna(/^Instalar$/));
    clicar(naAna(/^Abrir$/));
    abrirTiradentes();
    expect(ana().textContent).not.toContain('Avisar');
    expect(concluir()?.textContent).toBe('Faltam 2');

    clicar(botao(/^Atualizar$/));
    clicar(ana().querySelector('[aria-label="Tela inicial"]'));
    clicar(naAna(/TestFlight/));
    expect(ana().textContent).toContain('Build 2');
    clicar(naAna(/^Atualizar$/));
    clicar(naAna(/^Abrir$/));
    abrirTiradentes();
    expect(ana().textContent).toContain('Avisar');
    expect(concluir()?.textContent).toBe('Concluir a lição');
  });
});
