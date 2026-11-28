// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import LaboratorioDeFlutter from './LaboratorioDeFlutter';
import { VEREDAS, licoesDaVereda, type LicaoDeVereda } from '../curriculum/veredas';
import { LICOES_DA_CC_MB002, type LicaoDaCcMb002 } from '../labs/metasDaCcMb002';
import { SOLUCOES_DE_FLUTTER } from '../labs/referenciasDaCcMb002';
import { salvarRascunho, limparRascunhos } from '../lib/rascunho';

/*
  O laboratório de Flutter, clicado.

  As metas são conferidas pelo motor em `metasDaCcMb002.test.ts`. O que só a
  tela pode errar é o caminho até elas: o Executar abrir o aplicativo no
  aparelho escolhido, o toque chegar ao botão do aplicativo, o inspetor e o
  terminal contarem para a tarefa, e a lista envelhecer quando o código
  muda. Cada lição é vencida aqui pelos botões, com a solução de referência
  no editor.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

type Lab = Extract<LicaoDeVereda, { tipo: 'flutter' }>;
const vereda = VEREDAS.find(v => v.id === 'cc-mb002')!;
const labs = licoesDaVereda(vereda).filter(l => l.tipo === 'flutter') as Lab[];
const lab = (licao: LicaoDaCcMb002) => labs.find(l => l.licao === licao)!;

let container: HTMLDivElement;
let root: Root;

const desenhar = (l: Lab, aoVencer = vi.fn()) => {
  act(() => {
    root.render(
      <MemoryRouter>
        <LaboratorioDeFlutter vereda={vereda} licao={l} userId="teste" aoVencer={aoVencer} aoSair={() => {}} />
      </MemoryRouter>,
    );
  });
  return aoVencer;
};

const botao = (texto: RegExp) => [...container.querySelectorAll('button')].find(b => texto.test(b.textContent ?? '') || texto.test(b.getAttribute('aria-label') ?? '')) as HTMLButtonElement | undefined;
const clicar = (b: HTMLElement | undefined) => act(() => { b!.click(); });
const executar = () => clicar(container.querySelector('.flt-executar') as HTMLButtonElement);
const botaoDeEntregar = () => [...document.body.querySelectorAll('button')]
  .find(b => /Entregar|Execute de novo|Execute primeiro|Faltam/.test(b.textContent ?? '')) as HTMLButtonElement | undefined;
const escolherAparelho = (valor: string) => act(() => {
  const s = container.querySelector('select[aria-label="Aparelho"]') as HTMLSelectElement;
  Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(s, valor);
  s.dispatchEvent(new Event('change', { bubbles: true }));
});
const comando = (texto: string) => act(() => {
  const campo = container.querySelector('.flt-terminal input') as HTMLInputElement;
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(campo, texto);
  campo.dispatchEvent(new Event('input', { bubbles: true }));
  (container.querySelector('.flt-terminal form') as HTMLFormElement).requestSubmit();
});
const editor = () => container.querySelector('.ide textarea') as HTMLTextAreaElement;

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

const comSolucao = (licao: LicaoDaCcMb002) => {
  salvarRascunho('teste', `${vereda.code}-${lab(licao).id}`, { ...LICOES_DA_CC_MB002[licao].arquivos, ...SOLUCOES_DE_FLUTTER[licao] });
};

describe('o laboratório de Flutter', () => {
  it('antes de executar não há celular rodando, e a lista pede para executar', () => {
    desenhar(lab('primeiro'));
    expect(container.textContent).toContain('Clique em Executar');
    expect(botaoDeEntregar()?.textContent).toContain('Execute primeiro');
  });

  it('o toque no botão do aplicativo chega ao programa', () => {
    comSolucao('estado');
    desenhar(lab('estado'));
    executar();
    const mais = container.querySelector('.fl-fab') as HTMLButtonElement;
    clicar(mais);
    clicar(mais);
    expect(container.querySelector('.fl-app')?.textContent).toContain('2');
  });

  it('com erro de compilação nada abre, e o console mostra o erro', () => {
    salvarRascunho('teste', `${vereda.code}-${lab('primeiro').id}`, { ...LICOES_DA_CC_MB002.primeiro.arquivos, 'lib/main.dart': "import 'package:flutter/material.dart';\nvoid main() => runApp(Text(42));\n" });
    desenhar(lab('primeiro'));
    executar();
    expect(container.textContent).toContain('não compilou');
    expect(container.querySelector('.flt-console')?.textContent).toContain("The argument type 'int' can't be assigned to the parameter type 'String'.");
  });

  it.each(labs.map(l => [l.licao, l] as const))('%s se vence pelos botões, com a solução no editor', (licao, l) => {
    comSolucao(licao);
    const aoVencer = desenhar(l);
    executar();
    if (licao === 'primeiro') { escolherAparelho('iphone'); executar(); }
    if (licao === 'arvore') clicar(botao(/Inspetor/));
    if (licao === 'instalavel') {
      clicar(botao(/Terminal/));
      comando('flutter build apk');
      comando('flutter install');
      clicar(container.querySelector('.fl-icone-do-app') as HTMLButtonElement);
    }
    expect(botaoDeEntregar()?.textContent).toContain('Entregar');
    act(() => { botaoDeEntregar()!.click(); });
    expect(aoVencer).toHaveBeenCalled();
  });

  it('mudar o código depois de executar pede outra execução', () => {
    comSolucao('primeiro');
    desenhar(lab('primeiro'));
    executar();
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(editor(), `${editor().value}\n// mudou`);
      editor().dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(botaoDeEntregar()?.textContent).toContain('Execute de novo');
  });

  it('o terminal recusa instalar antes de gerar, e o APK antigo não vale depois de mudar', () => {
    comSolucao('instalavel');
    desenhar(lab('instalavel'));
    executar();
    clicar(botao(/Terminal/));
    comando('flutter install');
    expect(container.querySelector('.flt-terminal')?.textContent).toContain('rode flutter build apk antes');
    comando('flutter build apk');
    expect(container.querySelector('.flt-terminal')?.textContent).toContain('✓ Built build/app/outputs/flutter-apk/app-release.apk');
    comando('flutte install');
    expect(container.querySelector('.flt-terminal')?.textContent).toContain('bash: flutte: command not found');
  });
});
