// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../lib/progress', () => ({
  logActivity: vi.fn(async () => {}),
  upsertRequirementProgress: vi.fn(async () => {}),
  ensureEnrollment: vi.fn(async () => {}),
  updateEnrollmentActivity: vi.fn(async () => {}),
  getSpecialtyId: vi.fn(async () => null),
  getRequirementId: vi.fn(async () => null),
  registrarConclusaoDeLicao: vi.fn(async () => {}),
}));
/* O PDF do anexo é gerado de verdade no navegador; aqui basta saber que foi
   pedido. */
const exportAttachmentPdf = vi.fn(async () => {});
vi.mock('../lib/pdf', () => ({ exportAttachmentPdf: () => exportAttachmentPdf() }));

import MailLab from './MailLab';

/*
  O correio da AP034, percorrido clicando.

  Ele era uma pilha de cartões da plataforma, e passou a ser a mesma janela de
  correio dos outros três laboratórios. Esta trava confere que as sete
  verificações continuam alcançáveis pelos gestos de um correio de verdade —
  abrir na lista, decidir embaixo da mensagem, escrever na janelinha —, e que
  o golpe denunciado vai para o Spam.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  exportAttachmentPdf.mockClear();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root.render(
      <MemoryRouter>
        <MailLab specialtyCode="AP034" lessonCode="AP034.7-L1" lessonTitle="Mandando e recebendo"
          requirementCodes={['AP034-7.1']} userId="00000000-0000-0000-0000-000000000000" />
      </MemoryRouter>,
    );
  });
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const todos = <T extends Element>(s: string) => [...container.querySelectorAll<T>(s)];
const porRotulo = (r: string) => todos<HTMLElement>('[aria-label]').find(b => b.getAttribute('aria-label') === r);
const porTexto = (t: string) => todos<HTMLButtonElement>('button').find(b => (b.textContent ?? '').includes(t));
const clicar = (e?: Element | null) => {
  expect(e, 'o alvo do clique não existe na tela').toBeTruthy();
  act(() => { (e as HTMLElement).click(); });
};
const escrever = (campo: Element | undefined, texto: string) => {
  expect(campo).toBeTruthy();
  act(() => {
    if ((campo as HTMLElement).hasAttribute('contenteditable')) {
      (campo as HTMLElement).textContent = texto;
      campo!.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    const el = campo as HTMLInputElement;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, texto);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
};

/** O que cada mensagem pede: o veredito e, quando há anexo, a decisão. */
const ROTEIRO: [string, 'golpe' | 'legitima', ('abrir' | 'recusar')?][] = [
  ['Programação do próximo sábado', 'legitima', 'abrir'],
  ['URGENTE: sua conta será bloqueada em 24 horas', 'golpe'],
  ['Fotos do acampamento!', 'legitima'],
  ['Você foi selecionado! Retire seu celular novo', 'golpe'],
  ['Material da especialidade', 'legitima', 'recusar'],
];

describe('o MailLab é um correio', () => {
  it('as sete verificações se fecham clicando', () => {
    expect(porTexto('Concluir o laboratório')).toBeUndefined();
    for (const [assunto, veredito, anexo] of ROTEIRO) {
      clicar(porRotulo(`Abrir: ${assunto}`));
      if (anexo === 'abrir') clicar(porTexto('Baixar e abrir'));
      if (anexo === 'recusar') clicar(porTexto('Não abrir'));
      clicar(porTexto(veredito === 'golpe' ? 'É golpe' : 'É legítima'));
      clicar(porRotulo('Voltar'));
    }
    expect(exportAttachmentPdf).toHaveBeenCalled();

    clicar(porRotulo('Escrever'));
    escrever(porRotulo('Para'), 'conselheiro@clubeolhodetigre.org.br');
    escrever(porRotulo('Assunto'), 'O que aprendi');
    escrever(porRotulo('Corpo da mensagem'), 'Aprendi a olhar o domínio de quem manda antes de clicar.');
    clicar(porRotulo('Enviar'));

    expect(porTexto('Concluir o laboratório'), 'a lição não fecha clicando').toBeDefined();
  });

  /* A regra da caixa do clube da CC-ES005: sem mensagem verdadeira contando
     contra, "é tudo golpe" fecharia a tarefa. E quem errou pede a dica da
     mensagem errada, que pergunta pelo que decide sem dizer o lado. */
  it('denunciar uma verdadeira deixa a tarefa vermelha, com a dica dela a pedido', () => {
    for (const [assunto] of ROTEIRO) {
      clicar(porRotulo(`Abrir: ${assunto}`));
      clicar(porTexto('É golpe'));
      const voltar = porRotulo('Voltar');
      if (voltar) clicar(voltar);
      else clicar(todos('button.co-pasta').find(b => b.textContent?.includes('Caixa de entrada')));
    }
    expect(container.textContent).toContain('2 de 5 conferem');
    expect(container.querySelector('[data-dica]')).toBeNull();
    clicar(porTexto('Pedir uma dica'));
    const dica = container.querySelector('[data-dica]')?.textContent ?? '';
    expect(dica).toContain('Em “Programação do próximo sábado”');
    expect(dica).not.toMatch(/é golpe|é legítima/i);
  });

  it('o golpe denunciado vai para o Spam, e de lá a lista conta a não lida', () => {
    clicar(porRotulo('Abrir: URGENTE: sua conta será bloqueada em 24 horas'));
    clicar(porTexto('É golpe'));
    clicar(porRotulo('Voltar'));
    expect(porRotulo('Abrir: URGENTE: sua conta será bloqueada em 24 horas')).toBeUndefined();
    clicar(todos('button.co-pasta').find(b => b.textContent?.includes('Spam')));
    expect(porRotulo('Abrir: URGENTE: sua conta será bloqueada em 24 horas')).toBeDefined();
  });

  it('a mensagem incompleta não sai, e o correio diz por quê', () => {
    clicar(porRotulo('Escrever'));
    escrever(porRotulo('Para'), 'conselheiro');
    clicar(porRotulo('Enviar'));
    expect(container.querySelector('.co-aviso')?.textContent).toContain('endereço completo');
  });

  it('marcar como não lida de novo não desfaz o "leu as cinco"', () => {
    for (const [assunto] of ROTEIRO) {
      clicar(porRotulo(`Abrir: ${assunto}`));
      clicar(porRotulo('Marcar como não lida'));
    }
    expect(todos('.co-linha[data-lida="false"]')).toHaveLength(ROTEIRO.length);
    /* As cinco voltaram a ser não lidas, e a tarefa de ler continua feita: abrir
       é registrado à parte da marca de lida. */
    expect(container.textContent).toContain('1 de 7 concluídas');
  });
});
