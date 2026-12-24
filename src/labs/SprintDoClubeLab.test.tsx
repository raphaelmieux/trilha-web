// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../lib/supabase', () => ({
  supabase: {
    from: () => ({
      select: () => ({ eq: () => ({ eq: () => ({ order: () => ({ limit: async () => ({ data: [], error: null }) }) }) }) }),
    }),
  },
}));

import SprintDoClubeLab from './SprintDoClubeLab';
import { DIAS_DA_SPRINT, MELHORIAS, MELHORIAS_CERTAS, METAS_POSSIVEIS, META_CERTA, SPRINT_CERTA, historia } from './sprintDoClube';

/*
  A sprint da AP049, montada e vencida pelos cliques.

  Trava de motor não é trava de tela: `sprintDoClube.test.ts` prova que as sete
  metas têm um estado que as fecha, e isto prova que as setas do backlog, a
  planning, a daily, as setas do quadro, a review e a retrospectiva chegam lá.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root.render(
      <MemoryRouter>
        <SprintDoClubeLab specialtyCode="AP049" lessonCode="AP049.5-L2" lessonTitle="Planejando a sprint do projeto do clube"
          requirementCodes={['AP049-7.1']} userId="00000000-0000-0000-0000-000000000000" />
      </MemoryRouter>,
    );
  });
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  localStorage.clear();
});

const porRotulo = (rotulo: string) => {
  /* O rótulo cita a história entre aspas, e aspas não cabem num seletor. */
  const e = [...container.querySelectorAll('[aria-label]')].find(x => x.getAttribute('aria-label') === rotulo);
  expect(e, `não achei "${rotulo}"`).toBeTruthy();
  return e as HTMLButtonElement;
};
const porTexto = (seletor: string, texto: string) => {
  const e = [...container.querySelectorAll(seletor)].find(x => x.textContent?.trim().startsWith(texto));
  expect(e, `não achei "${texto}"`).toBeTruthy();
  return e as HTMLElement;
};
const clicar = (e: Element) => act(() => { e.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
const marcar = (rotulo: string) => clicar(porTexto('label', rotulo).querySelector('input')!);
const escolher = (campo: HTMLSelectElement, valor: string) => act(() => {
  Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(campo, valor);
  campo.dispatchEvent(new Event('change', { bubbles: true }));
});
const aba = (nome: string) => clicar(porTexto('[role="tab"]', nome));
const ORDEM = ['cadastrar', 'emprestar', 'devolver', 'atrasados', 'consultar', 'cor'];
const NOMES: Record<string, string> = Object.fromEntries(ORDEM.map(id => [id, historia(id).curto]));
const lugarNoBacklog = (id: string) => [...container.querySelectorAll('.qa-historia')]
  .findIndex(li => li.textContent?.includes(historia(id).texto));

/** Leva a história até a posição pedida, pelas setas do backlog. */
function levarPara(id: string, posicao: number) {
  while (lugarNoBacklog(id) > posicao) clicar(porRotulo(`Subir "${NOMES[id]}"`));
  while (lugarNoBacklog(id) < posicao) clicar(porRotulo(`Descer "${NOMES[id]}"`));
}

describe('a sprint da AP049', () => {
  it('abre no backlog, sem o botão de guardar, e com a review trancada', () => {
    expect(container.textContent).toContain('Bilhete de');
    expect(container.textContent).not.toContain('Guardar o diário da sprint');
    aba('Review');
    expect(container.textContent).toContain('acontece no fim da sprint');
  });

  it('não começa a sprint com a planning por fechar', () => {
    aba('Planning');
    clicar(porTexto('button', 'Começar a sprint'));
    expect(container.textContent).toContain('A planning ainda não fechou');
    expect(container.textContent).toContain('Sprint 1 · não começou');
  });

  it('se vence do backlog à retrospectiva', () => {
    ORDEM.forEach((id, i) => levarPara(id, i));

    aba('Planning');
    marcar(METAS_POSSIVEIS.find(m => m.id === META_CERTA)!.texto);
    for (const id of SPRINT_CERTA) marcar(NOMES[id]);
    clicar(porTexto('button', 'Começar a sprint'));
    expect(container.textContent).toContain(`dia 1 de ${DIAS_DA_SPRINT}`);

    /* As cartas andam conforme a daily: o cadastro e o empréstimo vão até
       Feito; a devolução, que não foi testada, para em Fazendo. */
    clicar(porRotulo(`Avançar "${NOMES.cadastrar}" uma coluna`));
    clicar(porRotulo(`Avançar "${NOMES.emprestar}" uma coluna`));
    clicar(porTexto('button', 'Passar para o dia 2'));
    clicar(porTexto('button', 'Passar para o dia 3'));
    expect(container.textContent).toContain('Escolha quem tira o obstáculo');
    marcar('Marcos, o conselheiro');
    clicar(porTexto('button', 'Passar para o dia 3'));
    for (let d = 3; d < DIAS_DA_SPRINT; d++) clicar(porTexto('button', `Passar para o dia ${d + 1}`));
    clicar(porRotulo(`Avançar "${NOMES.cadastrar}" uma coluna`));
    clicar(porRotulo(`Avançar "${NOMES.emprestar}" uma coluna`));
    clicar(porRotulo(`Avançar "${NOMES.devolver}" uma coluna`));

    clicar(porTexto('button', 'Encerrar a sprint'));
    for (const select of container.querySelectorAll('.qa-saida select')) escolher(select as HTMLSelectElement, 'product-backlog');

    aba('Retrospectiva');
    for (const id of MELHORIAS_CERTAS) marcar(MELHORIAS.find(m => m.id === id)!.texto);

    expect(container.textContent).toContain('Guardar o diário da sprint');
  });

  it('a sprint começada não deixa mexer no backlog nem na planning', () => {
    ORDEM.forEach((id, i) => levarPara(id, i));
    aba('Planning');
    marcar(METAS_POSSIVEIS.find(m => m.id === META_CERTA)!.texto);
    for (const id of SPRINT_CERTA) marcar(NOMES[id]);
    clicar(porTexto('button', 'Começar a sprint'));
    aba('Backlog');
    expect(porRotulo(`Descer "${NOMES.cadastrar}"`).disabled).toBe(true);
    aba('Planning');
    expect((porTexto('label', NOMES.cor).closest('fieldset') as HTMLFieldSetElement).disabled).toBe(true);
  });
});
