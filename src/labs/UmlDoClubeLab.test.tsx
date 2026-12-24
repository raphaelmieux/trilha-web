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

import UmlDoClubeLab from './UmlDoClubeLab';
import { ASSOCIACOES, ATORES, ATRIBUTOS_DA_CLASSE, CASOS, CLASSES, METODOS_DA_CLASSE, QUEM_FAZ } from './umlDoClube';

/*
  O laboratório de UML da AP049, montado e vencido pelos cliques.

  Trava de motor não é trava de tela: `umlDoClube.test.ts` prova que as sete
  metas têm um estado que as fecha, e isto prova que a paleta, o painel
  Propriedades, a ferramenta Ligar e as duas abas chegam lá.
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
        <UmlDoClubeLab specialtyCode="AP049" lessonCode="AP049.4-L2" lessonTitle="Desenhando os diagramas do sistema do clube"
          requirementCodes={['AP049-6.1']} userId="00000000-0000-0000-0000-000000000000" />
      </MemoryRouter>,
    );
  });
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  localStorage.clear();
});

const porTexto = (seletor: string, texto: string) => {
  const e = [...container.querySelectorAll(seletor)].find(x => x.textContent?.trim() === texto);
  expect(e, `não achei "${texto}"`).toBeTruthy();
  return e as Element;
};
const porRotulo = (rotulo: string) => {
  const e = container.querySelector(`[aria-label="${rotulo}"]`);
  expect(e, `não achei "${rotulo}"`).toBeTruthy();
  return e as Element;
};
const clicar = (e: Element) => act(() => { e.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
const apertar = (e: Element) => act(() => { e.dispatchEvent(new Event('pointerdown', { bubbles: true })); });
const escolher = (campo: Element, valor: string) => act(() => {
  /* O React guarda o último valor que pôs: quem escreve é o setter do protótipo. */
  Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(campo, valor);
  campo.dispatchEvent(new Event('change', { bubbles: true }));
});
const campoDoNome = () => {
  const rotulo = [...container.querySelectorAll('.um-campo')].find(l => l.textContent?.startsWith('Nome'));
  expect(rotulo, 'o painel não mostra o nome').toBeTruthy();
  return rotulo!.querySelector('select')!;
};

const porNaPrancheta = (paleta: string, nome: string) => {
  clicar(porTexto('.um-paleta-item', paleta));
  escolher(campoDoNome(), nome);
};

describe('o laboratório de UML da AP049', () => {
  it('abre sem o botão de entregar, com o pedido à vista', () => {
    expect(container.textContent).not.toContain('Entregar os diagramas');
    expect(container.textContent).toContain('Quem usa o sistema');
    expect(container.textContent).toContain('Sistema de empréstimo do almoxarifado');
  });

  it('não liga dois atores no diagrama de casos de uso', () => {
    porNaPrancheta('Ator', 'Desbravador');
    porNaPrancheta('Ator', 'Diretor');
    clicar(porRotulo('Ligar'));
    apertar(porRotulo('Ator Desbravador'));
    apertar(porRotulo('Ator Diretor'));
    expect(container.textContent).toContain('a linha liga um ator a um caso de uso');
    expect(container.querySelectorAll('.um-linha')).toHaveLength(0);
  });

  it('se vence pela paleta, pelo painel e pela ferramenta Ligar, nas duas abas', () => {
    for (const a of ATORES) porNaPrancheta('Ator', a);
    for (const c of CASOS) porNaPrancheta('Caso de uso', c);
    clicar(porRotulo('Ligar'));
    for (const [a, c] of QUEM_FAZ) {
      apertar(porRotulo(`Ator ${a}`));
      apertar(porRotulo(`Caso de uso ${c}`));
    }
    expect(container.querySelectorAll('.um-linha')).toHaveLength(QUEM_FAZ.length);

    clicar(porTexto('[role="tab"]', 'Classes'));
    clicar(porRotulo('Selecionar'));
    for (const c of CLASSES) {
      porNaPrancheta('Classe', c);
      for (const m of [...ATRIBUTOS_DA_CLASSE[c], ...METODOS_DA_CLASSE[c]]) {
        const caixa = [...container.querySelectorAll('.um-membros label')].find(l => l.textContent?.trim() === m)!;
        clicar(caixa.querySelector('input')!);
      }
    }
    clicar(porRotulo('Ligar'));
    for (const x of ASSOCIACOES) {
      apertar(porRotulo(`Classe ${x.a}`));
      apertar(porRotulo(`Classe ${x.b}`));
      const pontas = [...container.querySelectorAll('.um-props .um-campo')];
      escolher(pontas.find(l => l.textContent?.startsWith(`Perto de ${x.a}`))!.querySelector('select')!, x.multA);
      escolher(pontas.find(l => l.textContent?.startsWith(`Perto de ${x.b}`))!.querySelector('select')!, x.multB);
    }

    expect(container.textContent).toContain('Entregar os diagramas');
  });

  it('o ator posto dentro do sistema pelo teclado deixa a tarefa por fazer', () => {
    for (const a of ATORES) porNaPrancheta('Ator', a);
    const diretor = porRotulo('Ator Diretor');
    /* Nasce fora do retângulo; dez passos para a direita o levam para dentro. */
    for (let i = 0; i < 12; i++) {
      act(() => { diretor.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); });
    }
    expect(container.textContent).toContain('dentro do sistema');
  });
});
