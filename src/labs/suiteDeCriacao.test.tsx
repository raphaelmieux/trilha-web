// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import {
  FERRAMENTAS_DE_CRIACAO, MENUS_DE_CRIACAO, juntarMenu, passoDaRegua,
  type EntradaDaJanela, type ProgramaDeCriacao,
} from './menusDeCriacao';
import { BarraDeMenusDeCriacao, PaletaDeFerramentas, Regua } from './suiteDeCriacao';
import { SeletorDeFonte } from './seletorDeFonte';
import { fontesProcuradas, linhaDaPrevia } from './listaDeFontes';
import { LISTA_DE_FAMILIAS, type Familia } from './design';

/*
  As peças que os três programas de criação dividem.

  O programa inteiro aparece, e o que o exercício não usa avisa: é a decisão
  do Office em faixasDoOffice.ts, trazida para o design. Esta trava confere
  as duas metades — o item que a janela faz funcionar age no lugar em que o
  programa o põe, e o que ela não tem diz que não faz parte, sem prometer
  atalho nenhum —, e a lista de fontes com cada nome na própria letra.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

function montar(no: React.ReactNode) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => { root.render(no); });
}

afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
});

const clicar = (alvo: Element | null | undefined, nome = '') => {
  expect(alvo, `não achei ${nome}`).toBeTruthy();
  act(() => { alvo!.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
};
const tecla = (alvo: Element | null | undefined, key: string) => {
  expect(alvo, `não achei onde apertar ${key}`).toBeTruthy();
  act(() => { alvo!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); });
};
const itemDoMenu = (comeco: string) => [...container.querySelectorAll('[role^="menuitem"]')]
  .find(e => e.textContent?.startsWith(comeco));

const PROGRAMAS: ProgramaDeCriacao[] = ['design', 'foto', 'diagramacao', 'animacao', 'video'];

describe('o que cada programa traz', () => {
  it.each(PROGRAMAS)('%s tem barra de menus cheia e coluna de ferramentas de verdade', programa => {
    expect(MENUS_DE_CRIACAO[programa].length).toBeGreaterThanOrEqual(8);
    expect(MENUS_DE_CRIACAO[programa].every(m => m.itens.length >= 5)).toBe(true);
    expect(FERRAMENTAS_DE_CRIACAO[programa].flat().length).toBeGreaterThanOrEqual(18);
  });

  it.each(PROGRAMAS)('%s não repete rótulo no mesmo menu, senão o comando cai no item errado', programa => {
    for (const m of MENUS_DE_CRIACAO[programa]) {
      const rotulos = m.itens.flatMap(e => (typeof e === 'object' && 'rotulo' in e ? [e.rotulo] : []));
      expect(new Set(rotulos).size, `menu ${m.nome}`).toBe(rotulos.length);
    }
    const ferramentas = FERRAMENTAS_DE_CRIACAO[programa].flat();
    expect(new Set(ferramentas).size).toBe(ferramentas.length);
  });
});

describe('juntarMenu', () => {
  const programa = [{ rotulo: 'Novo' }, { rotulo: 'Abrir' }, '-' as const, { rotulo: 'Exportar' }, { rotulo: 'Sair' }];
  const acao = () => {};

  it('o comando da janela toma o lugar do item de mesmo rótulo, na ordem do programa', () => {
    const saida = juntarMenu(programa, [{ rotulo: 'Exportar', acao }, { rotulo: 'Novo', acao }]);
    expect(saida.map(x => (x.tipo === 'comando' ? `+${x.c.rotulo}` : x.tipo === 'fora' ? x.item.rotulo : x.tipo)))
      .toEqual(['+Novo', 'Abrir', 'divisoria', '+Exportar', 'Sair']);
  });

  it('o que o programa não lista entra depois do último comando que casou, e nada some', () => {
    const janela: EntradaDaJanela[] = [{ rotulo: 'Exportar', acao }, '-', { secao: 'Abrir SVG' }, { rotulo: 'icone.svg', acao }];
    const rotulos = juntarMenu(programa, janela).map(x => (x.tipo === 'comando' ? x.c.rotulo : x.tipo === 'secao' ? `[${x.rotulo}]` : x.tipo === 'fora' ? x.item.rotulo : '-'));
    expect(rotulos).toEqual(['Novo', 'Abrir', '-', 'Exportar', '-', '[Abrir SVG]', 'icone.svg', 'Sair']);
  });

  it('não desenha divisória na ponta nem duas seguidas', () => {
    const saida = juntarMenu(['-', { rotulo: 'A' }, '-', '-', { rotulo: 'B' }, '-'], []);
    expect(saida.map(x => x.tipo)).toEqual(['fora', 'divisoria', 'fora']);
  });
});

describe('a barra de menus', () => {
  function Barra({ recados, feitos }: { recados: string[]; feitos: string[] }) {
    const [aberto, setAberto] = useState<string | null>(null);
    return (
      <BarraDeMenusDeCriacao programa="design" prefixo="dz" aberto={aberto} aoAbrir={setAberto}
        aoAvisar={t => recados.push(t)}
        comandos={{ editar: [{ rotulo: 'Desfazer', acao: () => feitos.push('desfazer') }] }} />
    );
  }

  it('o item que a janela tem age e mostra o atalho; o que não tem avisa e não promete atalho', () => {
    const recados: string[] = [];
    const feitos: string[] = [];
    montar(<Barra recados={recados} feitos={feitos} />);
    clicar([...container.querySelectorAll('.dz-menu-botao')].find(b => b.textContent === 'Editar'), 'Editar');
    expect(itemDoMenu('Desfazer')?.textContent).toContain('Ctrl+Z');
    clicar(itemDoMenu('Desfazer'), 'Desfazer');
    expect(feitos).toEqual(['desfazer']);

    clicar([...container.querySelectorAll('.dz-menu-botao')].find(b => b.textContent === 'Arquivo'), 'Arquivo');
    expect(itemDoMenu('Novo…')?.textContent).not.toContain('Ctrl+N');
    clicar(itemDoMenu('Novo…'), 'Novo');
    expect(recados).toEqual(['Novo existe no editor de design de verdade, mas não faz parte deste exercício.']);
    expect(container.querySelector('[role="menu"]')).toBeNull();
  });

  it('clicar fora fecha o menu', () => {
    montar(<Barra recados={[]} feitos={[]} />);
    clicar(container.querySelector('.dz-menu-botao'), 'o primeiro menu');
    expect(container.querySelector('[role="menu"]')).toBeTruthy();
    act(() => { document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
    expect(container.querySelector('[role="menu"]')).toBeNull();
  });
});

describe('a coluna de ferramentas', () => {
  it('a ferramenta da janela fica marcada e age; a outra avisa', () => {
    const recados: string[] = [];
    let usada = '';
    montar(
      <PaletaDeFerramentas programa="foto" aoAvisar={t => recados.push(t)}
        ferramentas={{ 'Pincel (B)': { ativo: true, acao: () => { usada = 'pincel'; } } }} />,
    );
    const pincel = container.querySelector('[aria-label="Pincel (B)"]');
    expect(pincel?.getAttribute('aria-pressed')).toBe('true');
    clicar(pincel, 'pincel');
    expect(usada).toBe('pincel');
    clicar(container.querySelector('[aria-label="Laço (L)"]'), 'laço');
    expect(recados[0]).toBe('A ferramenta Laço existe no editor de foto de verdade, mas não faz parte deste exercício.');
  });

  it.each(PROGRAMAS)('%s: toda ferramenta tem o seu desenho, e não o quadrado de reserva', programa => {
    montar(<PaletaDeFerramentas programa={programa} ferramentas={{}} aoAvisar={() => {}} />);
    const quadrados = [...container.querySelectorAll('.cr-ferramenta')]
      .filter(b => b.querySelector('svg')?.classList.contains('lucide-square'))
      .map(b => b.getAttribute('aria-label'));
    /* A guarda contra o vazio: sem a classe do desenho, a conta acima
       aprovaria qualquer coluna. */
    expect(container.querySelector('.cr-ferramenta svg')?.getAttribute('class')).toMatch(/lucide-/);
    expect(quadrados.every(r => /^Retângulo/.test(r ?? ''))).toBe(true);
  });

  it('a ferramenta que a janela tem e a lista não traz entra no fim, e não some', () => {
    montar(<PaletaDeFerramentas programa="design" aoAvisar={() => {}}
      ferramentas={{ 'Ferramenta nova': { ativo: false, acao: () => {} } }} />);
    expect(container.querySelector('[aria-label="Ferramenta nova"]')).toBeTruthy();
  });
});

describe('a régua', () => {
  it('o passo deixa ao menos 48 pixels entre as marcas grandes', () => {
    expect(passoDaRegua(1)).toBe(50);
    expect(passoDaRegua(0.5)).toBe(100);
    expect(passoDaRegua(8)).toBe(10);
    expect(passoDaRegua(2.6)).toBe(20);
  });

  it('a sangria aparece com número negativo, antes do zero', () => {
    montar(<svg><Regua orientacao="h" inicio={-3} fim={148} escala={2.6} /></svg>);
    const numeros = [...container.querySelectorAll('text')].map(t => Number(t.textContent));
    expect(numeros[0]).toBe(0);
    expect(numeros).toContain(140);
    const svg = container.querySelector('svg.cr-regua')!;
    expect(Number(svg.getAttribute('width'))).toBeCloseTo(151 * 2.6);
  });
});

describe('a lista de fontes', () => {
  it('a procura acha pelo nome e pela classificação', () => {
    expect(fontesProcuradas('ari')).toEqual(['Arial']);
    expect(fontesProcuradas('monoesp')).toEqual(['Courier New', 'Space Mono']);
    expect(fontesProcuradas('')).toHaveLength(LISTA_DE_FAMILIAS.length);
    expect(fontesProcuradas('xyz')).toEqual([]);
  });

  it('a prévia escreve a primeira linha do texto, curta', () => {
    expect(linhaDaPrevia('\nNoite de Talentos\nSábado')).toBe('Noite de Talentos');
    expect(linhaDaPrevia('')).toBe('Acampamento de inverno');
    expect(linhaDaPrevia('x'.repeat(60))).toHaveLength(34);
  });

  function Lista({ inicial }: { inicial?: Familia }) {
    const [f, setF] = useState<Familia | undefined>(inicial);
    return <SeletorDeFonte valor={f} aoEscolher={setF} amostra="Noite de Talentos" />;
  }
  const botao = () => container.querySelector('[aria-label="Família"]');

  it('cada nome sai na própria fonte, agrupado pela classificação', () => {
    montar(<Lista inicial="Arial" />);
    clicar(botao(), 'a lista');
    const georgia = container.querySelector('[data-familia="Georgia"] .dz-fonte-opcao-nome') as HTMLElement;
    expect(georgia.style.fontFamily).toContain('Georgia');
    const grupos = [...container.querySelectorAll('[role="group"]')].map(g => g.getAttribute('aria-label'));
    expect(grupos).toEqual(['Serifada', 'Sem serifa', 'Monoespaçada', 'Decorativa']);
    expect(container.querySelector('[data-familia="Arial"]')?.getAttribute('aria-selected')).toBe('true');
  });

  it('apontar uma fonte mostra o texto nela, sem mudar a escolhida', () => {
    montar(<Lista inicial="Arial" />);
    clicar(botao(), 'a lista');
    act(() => {
      container.querySelector('[data-familia="Impact"]')!.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }));
    });
    const previa = container.querySelector('.dz-fonte-previa') as HTMLElement;
    expect(previa.textContent).toContain('Noite de Talentos');
    expect(previa.textContent).toContain('Impact');
    expect(previa.style.fontFamily).toContain('Impact');
    expect(botao()?.textContent).toBe('Arial');
  });

  it('pelo teclado: abre na seta, procura, escolhe no Enter e devolve o foco', () => {
    montar(<Lista inicial="Arial" />);
    tecla(botao(), 'ArrowDown');
    const procura = container.querySelector('[aria-label="Procurar fonte"]') as HTMLInputElement;
    expect(document.activeElement).toBe(procura);
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(procura, 'deco');
      procura.dispatchEvent(new Event('input', { bubbles: true }));
    });
    tecla(procura, 'ArrowDown');
    tecla(procura, 'Enter');
    expect(botao()?.textContent).toBe('Comic Sans MS');
    expect(container.querySelector('[role="listbox"]')).toBeNull();
    expect(document.activeElement).toBe(botao());
  });

  it('Esc fecha sem escolher', () => {
    montar(<Lista inicial="Georgia" />);
    clicar(botao(), 'a lista');
    tecla(container.querySelector('[aria-label="Procurar fonte"]'), 'ArrowDown');
    tecla(container.querySelector('[aria-label="Procurar fonte"]'), 'Escape');
    expect(botao()?.textContent).toBe('Georgia');
    expect(container.querySelector('[role="listbox"]')).toBeNull();
  });

  it('com textos de famílias diferentes, diz Várias', () => {
    montar(<Lista />);
    expect(botao()?.textContent).toBe('Várias');
  });
});
