// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { EditorDeDesign } from './editorDeDesign';
import { achatarObjetos, umObjeto, umaPrancha, type Arte, type Caminho, type Forma, type Prancha } from './design';
import { areaPintada } from './vetor';

/*
  As ferramentas da coluna que a HM079 manda demonstrar, pelos gestos.

  Cada uma é levada até produzir o efeito dela, e a janela avisa por `aoUsar`
  — é esse aviso que o laboratório do requisito 8.2 conta. Escolher a
  ferramenta não avisa nada: a trava confere isso também, porque contar o
  clique na coluna daria vinte ferramentas a quem só passou o mouse por elas.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const PRANCHA: Prancha = {
  id: 'p', nome: 'Ícone', largura: 256, altura: 256, fundo: '#FFFFFF',
  objetos: [
    { id: 'a', nome: 'Quadrado A', tipo: 'retangulo', x: 20, y: 20, largura: 100, altura: 100, preenchimento: '#C13516' },
    { id: 'b', nome: 'Quadrado B', tipo: 'retangulo', x: 150, y: 20, largura: 60, altura: 60, preenchimento: '#1B4D3E' },
  ],
};
const ARTE: Arte = { pranchas: [PRANCHA], paleta: { fundo: null, texto: null, destaque: null, apoio: null, neutro: null } };

let container: HTMLDivElement;
let root: Root;
let atual: Arte;
let usadas: string[];
let atalhos: string[];
let recados: string[];

function Banco() {
  const [arte, setArte] = useState(ARTE);
  atual = arte;
  return (
    <EditorDeDesign arte={arte} mudar={setArte} pranchaInicial="p"
      aoUsar={f => usadas.push(f)} aoAtalho={a => atalhos.push(a)} aoAvisar={r => recados.push(r)} />
  );
}

function montar() {
  usadas = []; atalhos = []; recados = [];
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => { root.render(<Banco />); });
}

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

/* Pelo atributo, e não por seletor: a barra invertida da Linha (\\) seria escape dentro dele. */
const porRotulo = (r: string) => [...container.querySelectorAll('[aria-label]')].find(e => e.getAttribute('aria-label') === r) ?? null;
const mesa = () => porRotulo('Mesa de trabalho')!;
const clicar = (alvo: Element | null | undefined, nome = '') => {
  expect(alvo, `não achei ${nome}`).toBeTruthy();
  act(() => { alvo!.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
};
const ponteiro = (alvo: Element | null | undefined, tipo: string, x = 0, y = 0, extra: PointerEventInit = {}) => {
  expect(alvo, `não achei onde ${tipo}`).toBeTruthy();
  act(() => { alvo!.dispatchEvent(new PointerEvent(tipo, { bubbles: true, button: 0, clientX: x, clientY: y, ...extra })); });
};
/** Um arrasto: aperta no primeiro ponto, passa pelos do meio, solta no último. */
const arrastar = (alvo: Element | null | undefined, pts: [number, number][], extra: PointerEventInit = {}) => {
  ponteiro(alvo, 'pointerdown', pts[0][0], pts[0][1], extra);
  for (const [x, y] of pts.slice(1)) ponteiro(mesa(), 'pointermove', x, y, extra);
  const [x, y] = pts[pts.length - 1];
  ponteiro(mesa(), 'pointerup', x, y, extra);
};
const tecla = (key: string, extra: KeyboardEventInit = {}, tipo = 'keydown') =>
  act(() => { mesa().dispatchEvent(new KeyboardEvent(tipo, { key, bubbles: true, ...extra })); });
const camada = (nome: string) =>
  clicar([...container.querySelectorAll('.dz-lista-item')].find(b => b.textContent?.trim() === nome), `a camada ${nome}`);
const gestos = (nome: string) => porRotulo(`Área da ferramenta ${nome}`);
const prancha = () => umaPrancha(atual, 'p')!;
const caminhos = () => achatarObjetos(prancha().objetos).filter((o): o is Caminho => o.tipo === 'caminho');

describe('desenhar à mão', () => {
  it('o lápis risca um caminho de poucos nós, e só avisa quando o risco vira caminho', () => {
    montar();
    tecla('n');
    expect(atalhos).toContain('N');
    expect(usadas).toEqual([]);
    const pts = Array.from({ length: 60 }, (_, i) => [10 + i * 3, 200 + 20 * Math.sin(i / 8)] as [number, number]);
    arrastar(gestos('Lápis'), pts);
    const [c] = caminhos();
    expect(c.nome).toBe('Traço de lápis');
    expect(c.contornos[0].nos.length).toBeLessThan(20);
    expect(c.traco?.extremidade).toBe('redonda');
    expect(usadas).toEqual(['Lápis']);
  });

  it('a suavização alta deixa menos nós, e Simplificar tira os que sobraram', () => {
    montar();
    const tremido = Array.from({ length: 80 }, (_, i) => [10 + i * 3, 200 + (i % 2) * 4] as [number, number]);
    tecla('n');
    const faixa = porRotulo('Suavização do traço') as HTMLInputElement;
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(faixa, '1');
      faixa.dispatchEvent(new Event('input', { bubbles: true }));
    });
    arrastar(gestos('Lápis'), tremido);
    const fiel = caminhos()[0].contornos[0].nos.length;
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(faixa, '10');
      faixa.dispatchEvent(new Event('input', { bubbles: true }));
    });
    arrastar(gestos('Lápis'), tremido.map(([x, y]) => [x, y + 20] as [number, number]));
    expect(caminhos()[1].contornos[0].nos.length).toBeLessThan(fiel);
    tecla('v');
    /* Os dois traços têm o mesmo nome na lista de camadas: escolhe-se o primeiro pela prancha. */
    const primeiro = container.querySelector(`[data-objeto="${caminhos()[0].id}"] path:not([data-toque])`);
    ponteiro(primeiro, 'pointerdown', 40, 200); ponteiro(mesa(), 'pointerup', 40, 200);
    clicar([...container.querySelectorAll('.dz-menu-botao')].find(b => b.textContent === 'Objeto'), 'Objeto');
    clicar([...container.querySelectorAll('.dz-menu-item')].find(b => b.textContent?.startsWith('Simplificar caminho')), 'simplificar');
    expect(caminhos()[0].contornos[0].nos.length).toBeLessThan(fiel);
    expect(usadas).toContain('Simplificar');
  });

  it('o pincel deixa uma pincelada grossa, e a linha com Shift sai deitada', () => {
    montar();
    clicar(porRotulo('Pincel (B)'), 'o pincel');
    arrastar(gestos('Pincel'), [[10, 200], [40, 210], [80, 205], [120, 215]]);
    expect(caminhos()[0].traco?.espessura).toBe(8);
    clicar(porRotulo('Linha (\\)'), 'a linha');
    arrastar(gestos('Linha'), [[10, 230], [100, 236]], { shiftKey: true });
    const linha = caminhos().find(c => c.nome === 'Linha')!;
    expect(linha.contornos[0].nos.map(n => n.y)).toEqual([230, 230]);
    expect(usadas).toEqual(['Pincel', 'Linha']);
  });

  it('a curvatura passa pelos pontos e fecha no primeiro', () => {
    montar();
    tecla('~', { shiftKey: true });
    expect(atalhos).toContain('Shift+~');
    const area = porRotulo('Área da curvatura');
    for (const [x, y] of [[40, 150], [120, 130], [160, 220], [41, 151]]) {
      ponteiro(area, 'pointerdown', x, y); ponteiro(area, 'pointerup', x, y);
    }
    const [c] = caminhos();
    expect(c.contornos[0].fechado).toBe(true);
    expect(c.contornos[0].nos.every(n => n.tipo === 'suave')).toBe(true);
    expect(usadas).toEqual(['Curvatura']);
  });

  it('polígono e estrela nascem pela coluna, como as outras formas', () => {
    montar();
    clicar(porRotulo('Polígono'), 'o polígono');
    ponteiro(porRotulo('Prancha Ícone'), 'pointerdown', 30, 150); ponteiro(mesa(), 'pointerup', 30, 150);
    clicar(porRotulo('Estrela'), 'a estrela');
    ponteiro(porRotulo('Prancha Ícone'), 'pointerdown', 140, 150); ponteiro(mesa(), 'pointerup', 140, 150);
    expect(caminhos().map(c => [c.nome, c.contornos[0].nos.length])).toEqual([['Polígono', 6], ['Estrela', 10]]);
    expect(usadas).toEqual(['Polígono', 'Estrela']);
  });
});

describe('transformar a seleção', () => {
  it('girar deita o quadrado em volta do centro, num passo só do Ctrl+Z', () => {
    montar();
    camada('Quadrado B');
    clicar(porRotulo('Girar'), 'girar');
    /* O centro de B é (180, 50): sair da direita e chegar embaixo é um quarto de volta. */
    arrastar(gestos('Girar'), [[230, 50], [220, 80], [180, 100]], { shiftKey: true });
    const b = umObjeto(prancha(), 'b') as Caminho;
    expect(b.tipo).toBe('caminho');
    expect(b.nome).toBe('Quadrado B');
    expect([b.x, b.y]).toEqual([150, 20]);
    expect(usadas).toEqual(['Girar']);
    tecla('z', { ctrlKey: true });
    expect(umObjeto(prancha(), 'b')?.tipo).toBe('retangulo');
    expect(atalhos).toContain('Ctrl+Z');
  });

  it('sem nada selecionado, girar diz o que falta e não faz nada', () => {
    montar();
    clicar(porRotulo('Girar'), 'girar');
    arrastar(gestos('Girar'), [[230, 50], [180, 100]]);
    expect(recados[recados.length - 1]).toMatch(/Selecione o que girar/);
    expect(usadas).toEqual([]);
  });

  it('escala cresce em volta do centro, e refletir troca o lado', () => {
    montar();
    camada('Quadrado B');
    tecla('s');
    arrastar(gestos('Escala'), [[210, 50], [240, 50]]);
    const b = umObjeto(prancha(), 'b') as Forma;
    expect(b.largura).toBe(120);
    expect([b.x + b.largura / 2, b.y + b.altura / 2]).toEqual([180, 50]);
    camada('Quadrado A');
    tecla('o');
    ponteiro(gestos('Refletir'), 'pointerdown', 70, 70);
    expect((umObjeto(prancha(), 'a') as Forma).x).toBe(20);
    expect(usadas).toEqual(['Escala', 'Refletir']);
  });

  it('o conta-gotas leva a cor da peça clicada para a seleção', () => {
    montar();
    camada('Quadrado A');
    tecla('i');
    ponteiro(container.querySelector('[data-objeto="b"]'), 'pointerdown', 170, 40);
    expect((umObjeto(prancha(), 'a') as Forma).preenchimento).toBe('#1B4D3E');
    expect(usadas).toEqual(['Conta-gotas']);
  });
});

describe('cortar e apagar', () => {
  it('a tesoura abre o caminho no nó clicado', () => {
    montar();
    camada('Quadrado A');
    clicar([...container.querySelectorAll('.dz-menu-botao')].find(b => b.textContent === 'Objeto'), 'Objeto');
    clicar([...container.querySelectorAll('.dz-menu-item')].find(b => b.textContent?.startsWith('Converter em curvas')), 'converter');
    tecla('c');
    act(() => { porRotulo('Nó 2')!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })); });
    const a = umObjeto(prancha(), 'a') as Caminho;
    expect(a.contornos[0].fechado).toBe(false);
    expect(usadas).toContain('Tesoura');
  });

  it('a borracha tira um pedaço do quadrado e não mexe no outro', () => {
    montar();
    camada('Quadrado A');
    tecla('E', { shiftKey: true });
    expect(atalhos).toContain('Shift+E');
    arrastar(gestos('Borracha'), [[70, 10], [70, 60], [70, 130]]);
    const a = umObjeto(prancha(), 'a') as Caminho;
    expect(a.tipo).toBe('caminho');
    expect(areaPintada(a.contornos)).toBeLessThan(10000 - 1000);
    expect(umObjeto(prancha(), 'b')?.tipo).toBe('retangulo');
    expect(usadas).toEqual(['Borracha']);
  });
});

describe('a vista e a prancha', () => {
  it('Espaço põe a mão sem trocar de ferramenta, e soltar volta', () => {
    montar();
    clicar(porRotulo('Retângulo (R)'), 'o retângulo');
    tecla(' ');
    expect(mesa().getAttribute('data-ferramenta')).toBe('mao');
    arrastar(mesa(), [[100, 100], [60, 60]]);
    tecla(' ', {}, 'keyup');
    expect(mesa().getAttribute('data-ferramenta')).toBe('retangulo');
    expect(usadas).toEqual(['Mão']);
    expect(atalhos).toContain('Espaço+arraste');
  });

  it('o zoom aproxima no clique e afasta com Alt', () => {
    montar();
    tecla('z');
    ponteiro(gestos('Zoom'), 'pointerdown', 50, 50);
    expect(porRotulo('Prancha Ícone')?.getAttribute('style')).toMatch(/width: 512px/);
    ponteiro(gestos('Zoom'), 'pointerdown', 50, 50, { altKey: true });
    expect(porRotulo('Prancha Ícone')?.getAttribute('style')).toMatch(/width: 256px/);
    expect(atalhos).toContain('Alt+clique');
    tecla('+', { ctrlKey: true });
    expect(atalhos).toContain('Ctrl++');
  });

  it('a prancheta muda o tamanho pelo canto', () => {
    montar();
    tecla('O', { shiftKey: true });
    arrastar(gestos('Prancheta'), [[256, 256], [300, 200]]);
    expect([prancha().largura, prancha().altura]).toEqual([300, 200]);
    expect(usadas).toEqual(['Prancheta']);
  });
});

describe('as guias', () => {
  it('se puxam da régua, e a forma arrastada encosta nelas', () => {
    montar();
    const regua = container.querySelector('[data-regua="h"]');
    ponteiro(regua, 'pointerdown', 40, -10);
    ponteiro(mesa(), 'pointermove', 40, 60);
    ponteiro(mesa(), 'pointerup', 40, 60);
    expect(prancha().guias).toEqual({ x: [], y: [60] });
    expect(usadas).toEqual(['Guias']);
    /* B tem o topo em 20; arrastado 37 para baixo, chegaria a 57 e encosta em 60. */
    ponteiro(container.querySelector('[data-objeto="b"]'), 'pointerdown', 170, 40);
    ponteiro(mesa(), 'pointermove', 170, 77);
    ponteiro(mesa(), 'pointerup', 170, 77);
    expect((umObjeto(prancha(), 'b') as Forma).y).toBe(60);
  });

  it('soltar a guia de volta na régua tira, e o painel põe pelo número', () => {
    montar();
    act(() => {
      const el = porRotulo('Guia vertical em x') as HTMLInputElement;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, '128');
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    act(() => { porRotulo('Guia vertical em x')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
    expect(prancha().guias?.x).toEqual([128]);
    ponteiro(container.querySelector('[data-guia="x:128"]'), 'pointerdown', 128, 50);
    ponteiro(mesa(), 'pointermove', -20, 50);
    ponteiro(mesa(), 'pointerup', -20, 50);
    expect(prancha().guias?.x).toEqual([]);
  });
});

describe('os atalhos', () => {
  it('só contam quando agiram', () => {
    montar();
    tecla('c', { ctrlKey: true });
    tecla('z', { ctrlKey: true });
    expect(atalhos).toEqual([]);
    camada('Quadrado A');
    tecla('c', { ctrlKey: true });
    tecla('v', { ctrlKey: true });
    tecla('ArrowRight', { shiftKey: true });
    tecla('z', { ctrlKey: true });
    tecla('Delete');
    expect(atalhos).toEqual(['Ctrl+C', 'Ctrl+V', 'Shift+setas', 'Ctrl+Z', 'Delete']);
  });
});
