// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import LaboratorioDoProjetoDeServidor from './LaboratorioDoProjetoDeServidor';
import { VEREDAS, licoesDaVereda, type LicaoDeVereda } from '../curriculum/veredas';
import { LUGARES_DE_CONSTRUCAO, type LicaoDaCcBe006 } from '../labs/metasDaCcBe006';
import type { LinguagemDoProjetoDeServidor } from '../labs/repositorioDoServidor';
import { limparRascunhos } from '../lib/rascunho';

/*
  O laboratório do projeto da CC-BE006, clicado.

  As tarefas são conferidas pelo motor nos testes de cada linguagem
  (`metasDaCcBe006Servico`, `Csharp`, `Java`, `Dados`, `DadosR`), e cada
  laboratório tem o seu teste de tela. O que só esta tela pode errar é o
  caminho até eles: oferecer só as linguagens das veredas concluídas, abrir a
  da escolha com a lição certa, a proposta aceitar só a modalidade liberada,
  e as versões abrirem o terminal no repositório da linguagem.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.scrollIntoView ??= function scrollIntoView() {};

type Lab = Extract<LicaoDeVereda, { tipo: 'servidor-projeto' }>;
const vereda = VEREDAS.find(v => v.id === 'cc-be006')!;
const labs = licoesDaVereda(vereda).filter(l => l.tipo === 'servidor-projeto') as Lab[];
const lab = (licao: LicaoDaCcBe006) => labs.find(l => l.licao === licao)!;

let container: HTMLDivElement;
let root: Root;

const desenhar = (l: Lab, liberadas: LinguagemDoProjetoDeServidor[], aoVencer = vi.fn()) => {
  act(() => {
    root.render(
      <MemoryRouter>
        <LaboratorioDoProjetoDeServidor vereda={vereda} licao={l} userId="teste" liberadas={liberadas}
          aoVencer={aoVencer} aoSair={() => {}} />
      </MemoryRouter>,
    );
  });
  return aoVencer;
};

const botoes = () => [...document.body.querySelectorAll('button')];
const botao = (texto: RegExp) => botoes().find(b => texto.test(b.textContent ?? ''));
const clicar = (b: HTMLElement | undefined) => act(() => { b!.click(); });
const campo = (rotulo: string) => (document.body.querySelector(`[aria-label="${rotulo}"]`) ?? document.getElementById(rotulo)) as HTMLInputElement | HTMLTextAreaElement;
const escrever = (el: HTMLInputElement | HTMLTextAreaElement, v: string) => act(() => {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, v);
  el.dispatchEvent(new Event('input', { bubbles: true }));
});
const marcar = (grupo: string, rotulo: RegExp) => {
  const g = document.body.querySelector(`[aria-label="${grupo}"]`)!;
  clicar([...g.querySelectorAll('label')].find(l => rotulo.test(l.textContent ?? ''))!.querySelector('input')!);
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

describe('o laboratório do projeto de servidor', () => {
  it('são nove: a proposta, os seis lugares de construção, as versões e a apresentação', () => {
    expect(labs.map(l => l.licao)).toEqual(['proposta', ...LUGARES_DE_CONSTRUCAO, 'versoes', 'apresentacao']);
  });

  it('só oferece a linguagem cuja vereda foi concluída, e diz qual vereda abre as outras', () => {
    desenhar(lab('chegada'), ['pandas']);
    expect(container.textContent).toContain('Em que linguagem');
    const pandas = botao(/^Pandas/)!;
    const node = botao(/^Node/)!;
    expect(pandas.disabled).toBe(false);
    expect(node.disabled).toBe(true);
    expect(node.textContent).toContain('CC-BE001');
  });

  it('a escolha abre o laboratório da linguagem, e a troca volta à pergunta', () => {
    desenhar(lab('chegada'), ['node', 'r']);
    clicar(botao(/^Node/));
    expect(container.textContent).not.toContain('Em que linguagem');
    expect(botao(/Trocar de linguagem \(Node\)/)).toBeDefined();
    clicar(botao(/Trocar de linguagem/));
    expect(container.textContent).toContain('Em que linguagem');
  });

  it('a escolha guardada de uma linguagem que não está mais liberada volta à pergunta', () => {
    window.localStorage.setItem('trilha:cc-be006:linguagem:teste', 'java');
    desenhar(lab('banco'), ['csharp']);
    expect(container.textContent).toContain('Em que linguagem');
  });

  it('as versões abrem o terminal no repositório da linguagem escolhida', () => {
    window.localStorage.setItem('trilha:cc-be006:linguagem:teste', 'r');
    desenhar(lab('versoes'), ['r']);
    expect(container.textContent).toContain('fluxo-do-campori');
    expect(botao(/Trocar de linguagem \(R\)/)).toBeDefined();
  });

  it('a proposta não pergunta a linguagem, recusa a modalidade trancada e se conclui pelo caderno', () => {
    const aoVencer = desenhar(lab('proposta'), ['node']);
    expect(container.textContent).not.toContain('Em que linguagem');
    marcar('A modalidade', /^Dados/);
    escrever(campo('problema'), 'A secretaria copia as inscrições do campori à mão, da página da associação para uma planilha, e erra a unidade.');
    escrever(campo('Quem consome o resultado'), 'A secretaria e os conselheiros do clube');
    marcar('De onde vêm os dados', /outra organização/);
    escrever(campo('O nome da origem dos dados'), 'A API de inscrições do campori da associação');
    clicar(botao(/Enviar para aprovação/));
    expect(container.textContent).toContain('devolveu');
    expect(container.textContent).toContain('CC-BE004');

    marcar('A modalidade', /^Serviço/);
    marcar('De onde vêm os dados', /pelas rotas/);
    escrever(campo('O nome da origem dos dados'), 'O site do clube, quando alguém se inscreve numa saída');
    clicar(botao(/Enviar para aprovação/));
    expect(container.textContent).toContain('Proposta aprovada');
    clicar(botao(/Começar a programar/));
    clicar(botao(/Concluir a lição/));
    expect(aoVencer).toHaveBeenCalled();
  });

  it('a apresentação se conclui com a falha que o sistema trata e a reação explicada', () => {
    const aoVencer = desenhar(lab('apresentacao'), ['csharp']);
    for (const [parte, min] of [['O problema e quem consome o resultado', '2'], ['O projeto funcionando', '7'], ['A falha provocada e como o sistema reagiu', '4']]) {
      escrever(campo(`Minutos: ${parte}`), min);
    }
    marcar('A falha provocada', /Desligar o servidor/);
    escrever(campo('Como provocar a falha'), 'No meio da demonstração, ligo o modo sem internet e peço a lista.');
    escrever(campo('Como o sistema reagiu'), 'Quem usava recebeu o código 503 com a mensagem de que o serviço de fora caiu, e a linha da falha ficou no log com a hora.');
    expect(botao(/Concluir a lição/)).toBeUndefined();
    marcar('A falha provocada', /Tirar a internet/);
    clicar(botao(/Concluir a lição/));
    expect(aoVencer).toHaveBeenCalled();
  });
});
