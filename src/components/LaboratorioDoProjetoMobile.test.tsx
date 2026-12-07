// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import LaboratorioDoProjetoMobile from './LaboratorioDoProjetoMobile';
import { VEREDAS, licoesDaVereda, type LicaoDeVereda } from '../curriculum/veredas';
import { LICOES_DE_APP, projetoDaLicao, referenciaDaLicao, type LicaoDeAppDaCcMb005, type LicaoDaCcMb005 } from '../labs/metasDaCcMb005';
import type { PlataformaMobile } from '../labs/appDoProjeto';
import { salvarRascunho, limparRascunhos } from '../lib/rascunho';

/*
  O laboratório do projeto da CC-MB005, clicado.

  As tarefas são conferidas pelo motor em `metasDaCcMb005.test.ts`, nas três
  plataformas. O que só a tela pode errar é o caminho até elas: a escolha de
  plataforma abrir o laboratório certo com o projeto da vereda, o rascunho de
  uma plataforma não entrar na outra, e a lição se vencer pelos botões com a
  referência no editor.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
/* O jsdom não rola nada; o terminal pede para rolar até a última linha. */
Element.prototype.scrollIntoView ??= function scrollIntoView() {};

type Lab = Extract<LicaoDeVereda, { tipo: 'mobile' }>;
const vereda = VEREDAS.find(v => v.id === 'cc-mb005')!;
const labs = licoesDaVereda(vereda).filter(l => l.tipo === 'mobile') as Lab[];
const lab = (licao: LicaoDaCcMb005) => labs.find(l => l.licao === licao)!;

let container: HTMLDivElement;
let root: Root;

const desenhar = (l: Lab, aoVencer = vi.fn()) => {
  act(() => {
    root.render(
      <MemoryRouter>
        <LaboratorioDoProjetoMobile vereda={vereda} licao={l} userId="teste" aoVencer={aoVencer} aoSair={() => {}} />
      </MemoryRouter>,
    );
  });
  return aoVencer;
};

const botoes = () => [...document.body.querySelectorAll('button')];
const botao = (texto: RegExp) => botoes().find(b => texto.test(b.textContent ?? ''));
const clicar = (b: HTMLElement | undefined) => act(() => { b!.click(); });
const RUN: Record<PlataformaMobile, string> = { flutter: '.flt-executar', android: '.and-run', ios: '.xc-run' };
const entregar = () => botoes().find(b => /Entregar|Execute de novo|Execute primeiro|Faltam/.test(b.textContent ?? ''));

const comReferencia = (p: PlataformaMobile, licao: LicaoDeAppDaCcMb005) => {
  const arquivos = { ...projetoDaLicao(p, licao).arquivos, ...referenciaDaLicao(p, licao) };
  const chave = `${vereda.code}-${lab(licao).id}-${p}`;
  salvarRascunho('teste', chave, p === 'flutter' ? arquivos : { arquivos, assistente: null });
};

beforeEach(() => {
  limparRascunhos();
  window.localStorage.clear();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  limparRascunhos();
  window.localStorage.clear();
});

describe('o laboratório do projeto mobile', () => {
  it('as seis lições de aplicativo estão na vereda, entre a proposta e o teste', () => {
    expect(labs.map(l => l.licao).filter(l => (LICOES_DE_APP as string[]).includes(l))).toEqual(LICOES_DE_APP);
    expect(labs[0].licao).toBe('proposta');
    expect(labs[labs.length - 1].licao).toBe('teste');
  });

  it('a proposta não pergunta a plataforma, e se conclui pelo caderno', () => {
    const aoVencer = desenhar(lab('proposta'));
    expect(container.textContent).not.toContain('Em que plataforma');
    const campo = (rotulo: string) => document.body.querySelector(`[aria-label="${rotulo}"], #${rotulo}`) as HTMLInputElement | HTMLTextAreaElement;
    const escrever = (el: HTMLInputElement | HTMLTextAreaElement, v: string) => act(() => {
      const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, v);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    escrever(campo('problema'), 'O clube decide a saída de cada feriado na última hora, e ninguém lembra o que foi combinado.');
    escrever(campo('O público-alvo'), 'Os conselheiros e os desbravadores do clube');
    for (const [nome, mostra] of [['Feriados', 'A lista dos feriados do ano'], ['Feriado', 'O dia e a data do feriado'], ['Anotações', 'Os feriados que têm anotação'], ['Sobre', 'De onde vêm os feriados']]) {
      escrever(campo('Nome da nova tela'), nome);
      clicar(botao(/Acrescentar tela/));
      escrever(campo(`O que a tela ${nome} mostra`), mostra);
    }
    const marcar = (grupo: string, rotulo: string) => {
      const g = document.body.querySelector(`[aria-label="${grupo}"]`)!;
      const caixa = [...g.querySelectorAll('label')].find(l => l.textContent?.trim() === rotulo)!.querySelector('input')!;
      clicar(caixa);
    };
    for (const t of ['Feriado', 'Anotações', 'Sobre']) marcar('Telas a que Feriados leva', t);
    escrever(campo('O que a tela Feriado recebe'), 'o feriado tocado');
    escrever(campo('De onde vêm os dados de fora'), 'A lista de feriados da BrasilAPI');
    clicar([...document.body.querySelectorAll('[aria-label="O recurso do aparelho"] label')].find(l => /Notificação/.test(l.textContent ?? ''))!.querySelector('input')!);
    for (const [perm, tela, motivo] of [['Internet', 't1', 'Para buscar a lista de feriados na BrasilAPI.'], ['Notificações', 't2', 'Para avisar a unidade do que combinou para o feriado.']]) {
      clicar([...document.body.querySelectorAll('.mb5-permissao label')].find(l => l.textContent?.trim() === perm)!.querySelector('input')!);
      const sel = campo(`Tela da permissão ${perm}`) as unknown as HTMLSelectElement;
      act(() => {
        Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(sel, tela);
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      });
      escrever(campo(`Para que a permissão ${perm}`), motivo);
    }
    clicar(botao(/Enviar para aprovação/));
    expect(container.textContent).toContain('Proposta aprovada');
    clicar(botao(/Começar a programar/));
    clicar(botao(/Concluir a lição/));
    expect(aoVencer).toHaveBeenCalled();
  });

  it('pergunta a plataforma, e lembra dela na lição seguinte', () => {
    desenhar(lab('telas'));
    expect(container.textContent).toContain('Em que plataforma vai ser o seu aplicativo?');
    clicar(botao(/Android, em Kotlin/));
    expect(container.querySelector('.and-run')).not.toBeNull();
    act(() => root.unmount());
    root = createRoot(container);
    desenhar(lab('disco'));
    expect(container.querySelector('.and-run')).not.toBeNull();
  });

  it('trocar de plataforma volta à escolha, e não leva o código de uma para a outra', () => {
    comReferencia('flutter', 'telas');
    desenhar(lab('telas'));
    clicar(botao(/^Flutter/));
    expect((container.querySelector('.ide textarea') as HTMLTextAreaElement).value).toContain('Detalhe(feriado: f)');
    clicar(botao(/Trocar de plataforma/));
    clicar(botao(/iPhone, em Swift/));
    expect(container.querySelector('.xc-run')).not.toBeNull();
    expect((container.querySelector('.ide textarea') as HTMLTextAreaElement).value).toContain('Aqui vai o feriado tocado.');
  });

  it.each([
    ['flutter', 'telas'], ['android', 'disco'], ['ios', 'aviso'],
  ] as [PlataformaMobile, LicaoDeAppDaCcMb005][])('em %s, a lição %s se vence pelos botões com a referência no editor', (p, licao) => {
    window.localStorage.setItem('trilha:cc-mb005:plataforma:teste', p);
    comReferencia(p, licao);
    desenhar(lab(licao));
    expect(entregar()?.textContent).toMatch(/Execute primeiro/);
    clicar(container.querySelector(RUN[p]) as HTMLButtonElement);
    expect(entregar()?.textContent).toBe('Entregar');
  });

  it('as versões abrem o terminal no repositório da plataforma escolhida', () => {
    window.localStorage.setItem('trilha:cc-mb005:plataforma:teste', 'android');
    desenhar(lab('versoes'));
    expect(container.textContent).toContain('desbravador@clube: ~/saidas');
    expect(container.textContent).toContain('Trocar de plataforma (Android, em Kotlin)');
    const campo = container.querySelector('[aria-label="Linha de comando"]') as HTMLInputElement;
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(campo, 'git status');
      campo.dispatchEvent(new Event('input', { bubbles: true }));
    });
    act(() => { campo.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
    expect(container.textContent).toContain('build.gradle.kts');
  });

  it('com o modelo de partida, nenhuma tarefa fecha', () => {
    window.localStorage.setItem('trilha:cc-mb005:plataforma:teste', 'flutter');
    desenhar(lab('offline'));
    clicar(container.querySelector(RUN.flutter) as HTMLButtonElement);
    expect(entregar()?.textContent).toBe(`Faltam ${lab('offline').verificacoes.length}`);
  });
});
