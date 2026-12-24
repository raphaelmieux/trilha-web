// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { readFileSync } from 'node:fs';
import { parse } from 'opentype.js';

vi.mock('../lib/supabase', () => ({
  supabase: {
    from: () => ({
      select: () => ({ eq: () => ({ eq: () => ({ order: () => ({ limit: async () => ({ data: [], error: null }) }) }) }) }),
    }),
  },
}));

/* A fonte vem do disco, a mesma que a tela baixaria: o jsdom não tem rede. */
vi.mock('./textoEmCurvas', async original => {
  const real = await original<typeof import('./textoEmCurvas')>();
  const b = readFileSync(`public/${real.ARQUIVO_DA_FONTE}`);
  const fonte = parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
  return { ...real, carregarFonte: async () => fonte };
});

import DesenhoVetorialLab from './DesenhoVetorialLab';
import type { TipoDeDesenho } from './desenhosDaHm079';
import type { FotoLida } from './fotoDoRastreio';

/*
  Os laboratórios de desenho da HM079, pelos gestos.

  `desenhosDaHm079.test.ts` prova que as contas pegam o desenho certo e
  reprovam o errado; isto prova que dá para chegar lá pela tela — o lápis, a
  suavização, Simplificar, o traço mudado no painel, a guia puxada da régua —,
  e que o desenho volta depois de recarregar.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const USUARIO = '00000000-0000-0000-0000-000000000000';
const LICAO: Record<TipoDeDesenho, { code: string; title: string; req: string }> = {
  emblema_d1: { code: 'HM079.5-L4', title: 'Construindo o emblema D1 com guias e régua', req: 'HM079-9.1' },
  desenho_a_mao_livre: { code: 'HM079.5-L5', title: 'Desenhando à mão livre', req: 'HM079-9.2' },
  animal_em_detalhe: { code: 'HM079.5-L6', title: 'Desenhando um animal em detalhe', req: 'HM079-9.3' },
  cartaz_do_evento: { code: 'HM079.5-L7', title: 'Criando o cartaz de um evento do clube', req: 'HM079-9.4' },
  rosto_vetorizado: { code: 'HM079.5-L8', title: 'Vetorizando a foto de um rosto', req: 'HM079-9.5' },
  emblema_do_clube: { code: 'HM079.5-L9', title: 'Desenhando o emblema do clube', req: 'HM079-9.6' },
};

let container: HTMLDivElement;
let root: Root;

const montar = (tipo: TipoDeDesenho, lerFoto?: (arquivo: File) => Promise<FotoLida>) => {
  const l = LICAO[tipo];
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root.render(
      <MemoryRouter>
        <DesenhoVetorialLab desenho={tipo} specialtyCode="HM079" lessonCode={l.code} lessonTitle={l.title}
          requirementCodes={[l.req]} userId={USUARIO} lerFoto={lerFoto} />
      </MemoryRouter>,
    );
  });
};
const desmontar = () => { act(() => root.unmount()); container.remove(); };

beforeEach(() => { vi.useFakeTimers({ shouldAdvanceTime: true }); });
afterEach(() => { desmontar(); localStorage.clear(); vi.useRealTimers(); });

const porRotulo = (r: string) => {
  const e = [...container.querySelectorAll('[aria-label]')].find(x => x.getAttribute('aria-label') === r);
  expect(e, `não achei "${r}"`).toBeTruthy();
  return e as Element;
};
const clicar = (e: Element | undefined, nome = '') => {
  expect(e, `não achei ${nome}`).toBeTruthy();
  act(() => { e!.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
};
const mesa = () => porRotulo('Mesa de trabalho');
const ponteiro = (alvo: Element, tipo: string, x: number, y: number) =>
  act(() => { alvo.dispatchEvent(new PointerEvent(tipo, { bubbles: true, button: 0, clientX: x, clientY: y })); });
const arrastar = (alvo: Element, pts: [number, number][]) => {
  ponteiro(alvo, 'pointerdown', pts[0][0], pts[0][1]);
  for (const [x, y] of pts.slice(1)) ponteiro(mesa(), 'pointermove', x, y);
  ponteiro(mesa(), 'pointerup', pts[pts.length - 1][0], pts[pts.length - 1][1]);
};
const tecla = (key: string, extra: KeyboardEventInit = {}) =>
  act(() => { mesa().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...extra })); });
const valor = (el: Element, v: string) => act(() => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, v);
  el.dispatchEvent(new Event('input', { bubbles: true }));
});
const campo = (rotulo: string, v: string) => {
  const el = porRotulo(rotulo);
  valor(el, v);
  act(() => { el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
};
const menu = (qual: string, comeco: string) => {
  clicar([...container.querySelectorAll('.dz-menu-botao')].find(b => b.textContent === qual), qual);
  clicar([...container.querySelectorAll('.dz-menu-item')].find(b => b.textContent?.startsWith(comeco)), comeco);
};
const feita = (id: string) => container.querySelector(`[data-tarefa="${id}"]`)?.getAttribute('data-feita') === 'sim';
const tracos = () => [...container.querySelectorAll('[data-objeto] path:not([data-toque])')];

/** Um risco horizontal tremido, de `x0` a `x1`, na altura `y`. */
const risco = (x0: number, x1: number, y: number): [number, number][] =>
  Array.from({ length: 40 }, (_, i) => [x0 + ((x1 - x0) * i) / 39, y + (i % 2) * 4] as [number, number]);

describe('o desenho à mão livre', () => {
  it('abre com o recado do lápis e nada feito', () => {
    montar('desenho_a_mao_livre');
    expect(container.textContent).toContain('O que ele precisa mostrar é o lápis');
    expect(container.textContent).not.toContain('Entregar o desenho');
  });

  it('o lápis, a suavização, Simplificar e o traço mudado destravam a entrega', () => {
    montar('desenho_a_mao_livre');
    tecla('n');
    valor(porRotulo('Suavização do traço'), '1');
    const area = () => porRotulo('Área da ferramenta Lápis');
    arrastar(area(), risco(40, 600, 40));
    for (const y of [120, 200, 280, 360]) arrastar(area(), risco(60, 560, y));
    /* Um laço que termina perto de onde começou: fecha. */
    arrastar(area(), Array.from({ length: 24 }, (_, i) => {
      const a = (i / 23) * 2 * Math.PI * 0.97;
      return [320 + 60 * Math.cos(a), 430 + 30 * Math.sin(a)] as [number, number];
    }));
    expect(feita('tracos')).toBe(true);
    expect(feita('suavizacao')).toBe(true);
    expect(feita('fechada')).toBe(true);
    expect(feita('prancha')).toBe(true);

    /* Simplificar usa a suavização do lápis: riscado com 1, alisa-se com 10. */
    valor(porRotulo('Suavização do traço'), '10');
    tecla('v');
    const [primeiro] = tracos();
    ponteiro(primeiro, 'pointerdown', 40, 40); ponteiro(mesa(), 'pointerup', 40, 40);
    menu('Objeto', 'Simplificar caminho');
    expect(feita('simplificar')).toBe(true);

    campo('Cor do traço', '#C13516');
    campo('Espessura do traço', '6');
    expect(feita('vetor')).toBe(true);
    expect(container.textContent).toContain('Entregar o desenho');
  });

  it('o desenho volta depois de recarregar a página', () => {
    montar('desenho_a_mao_livre');
    tecla('n');
    arrastar(porRotulo('Área da ferramenta Lápis'), risco(40, 600, 40));
    arrastar(porRotulo('Área da ferramenta Lápis'), risco(40, 600, 120));
    act(() => { vi.advanceTimersByTime(1000); });
    desmontar();
    montar('desenho_a_mao_livre');
    expect(container.textContent).toContain('voltou de onde parou');
    expect(container.textContent).toContain('2 de 6 traços');
  });
});

describe('o emblema D1', () => {
  it('a guia puxada da régua da esquerda até o meio marca o eixo', () => {
    montar('emblema_d1');
    expect(container.textContent).toContain('não traz a arte oficial');
    expect(feita('eixo')).toBe(false);
    const esquerda = container.querySelector('[data-regua="v"]')!;
    ponteiro(esquerda, 'pointerdown', -10, 200);
    ponteiro(mesa(), 'pointermove', 240, 200);
    ponteiro(mesa(), 'pointerup', 240, 200);
    expect(feita('eixo')).toBe(true);
  });

  it('as alturas e o triângulo apoiado nelas, pela caneta que gruda nas guias', () => {
    montar('emblema_d1');
    for (const v of ['80', '240', '400']) campo('Guia vertical em x', v);
    for (const v of ['60', '200', '420']) campo('Guia horizontal em y', v);
    expect(feita('alturas')).toBe(true);
    tecla('p');
    const area = porRotulo('Área da caneta');
    /* Cliques um pouco fora do lugar: é a guia que os põe certo. */
    for (const [x, y] of [[82, 58], [398, 61], [241, 418], [82, 58]] as [number, number][]) {
      ponteiro(area, 'pointerdown', x, y); ponteiro(mesa(), 'pointerup', x, y);
    }
    expect(feita('triangulo')).toBe(true);
    expect(feita('regua')).toBe(true);
  });
});

describe('o animal em detalhe', () => {
  it('abre com a silhueta do tucunaré, e o grupo sem as partes não fecha nada', () => {
    montar('animal_em_detalhe');
    expect(container.textContent).toContain('O tucunaré chegou só com a silhueta');
    tecla('a', { ctrlKey: true });
    tecla('g', { ctrlKey: true });
    expect(feita('agrupar')).toBe(false);
    expect(container.querySelectorAll('[data-feita="sim"]').length).toBe(0);
  });
});

describe('o cartaz do evento', () => {
  it('abre com o rascunho da feijoada, e o parágrafo comprido diz quantas palavras tem', () => {
    montar('cartaz_do_evento');
    expect(container.textContent).toContain('O rascunho do cartaz da feijoada');
    expect(container.querySelectorAll('[data-feita="sim"]').length).toBe(0);
    expect(container.textContent).toMatch(/\d+ palavras/);
  });
});

describe('o emblema do clube', () => {
  it('o nome escrito continua contando depois de virar curvas, e o tamanho do crachá se confere no Exibir', async () => {
    montar('emblema_do_clube');
    clicar([...container.querySelectorAll('.dz-lista-item')].find(b => b.textContent?.trim() === 'nome'), 'a camada do nome');
    const conteudo = porRotulo('Conteúdo do texto') as HTMLTextAreaElement;
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(conteudo, 'Unidade Ipê');
      conteudo.dispatchEvent(new Event('input', { bubbles: true }));
    });
    act(() => { conteudo.dispatchEvent(new FocusEvent('focusout', { bubbles: true })); });
    expect(feita('nome')).toBe(true);
    expect(feita('curvas')).toBe(false);

    clicar([...container.querySelectorAll('.dz-menu-botao')].find(b => b.textContent === 'Objeto'), 'Objeto');
    const converter = [...container.querySelectorAll('.dz-menu-item')].find(b => b.textContent?.startsWith('Converter em curvas'));
    await act(async () => {
      converter!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await new Promise(r => setTimeout(r, 0));
    });
    expect(feita('nome')).toBe(true);
    expect(feita('curvas')).toBe(true);

    menu('Exibir', 'Ver em 64, 32 e 16 px');
    expect(feita('pequeno')).toBe(true);
  });
});

/**
 * Um rosto de mentira, 80 por 100: fundo em degradê, cabeça, olhos e pontos
 * soltos de um pixel, que são a sujeira que o controle das manchas descarta.
 */
function rostoSintetico(): FotoLida {
  const [largura, altura] = [80, 100];
  const dados = new Uint8ClampedArray(largura * altura * 4);
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      let v = 120 + Math.round((y / altura) * 120);
      if ((x - 40) ** 2 / 26 ** 2 + (y - 50) ** 2 / 34 ** 2 <= 1) v = 90 - Math.round((x / largura) * 40);
      if ((x - 30) ** 2 + (y - 42) ** 2 <= 9 || (x - 50) ** 2 + (y - 42) ** 2 <= 9) v = 10;
      if ((x === 8 && y === 8) || (x === 70 && y === 90)) v = 10;
      const i = (y * largura + x) * 4;
      dados.set([v, v, v, 255], i);
    }
  }
  return { endereco: 'data:image/png;base64,AAAA', imagem: { largura, altura, dados } };
}

describe('o rosto vetorizado', () => {
  const caixa = () => [...container.querySelectorAll('[role="dialog"]')].find(d => d.getAttribute('aria-label') === 'Vetorizar bitmap');
  const botao = (texto: string) => [...container.querySelectorAll('button')].find(b => b.textContent === texto);

  it('a foto só se escolhe depois da permissão, e o rastreio, as cores, as manchas e a caneta fecham tudo', async () => {
    const lerFoto = vi.fn(async () => rostoSintetico());
    montar('rosto_vetorizado', lerFoto);
    expect(container.textContent).toContain('não vai para o servidor');
    expect(container.querySelectorAll('[data-feita="sim"]').length).toBe(0);

    menu('Objeto', 'Vetorizar bitmap');
    expect(caixa()).toBeTruthy();
    const arquivo = porRotulo('Escolher foto') as HTMLInputElement;
    expect(arquivo.disabled).toBe(true);
    clicar(container.querySelector('[role="dialog"] input[type="checkbox"]')!, 'a caixa da permissão');
    expect(feita('permissao')).toBe(true);
    expect(arquivo.disabled).toBe(false);

    Object.defineProperty(arquivo, 'files', { value: [new File(['x'], 'rosto.png', { type: 'image/png' })], configurable: true });
    await act(async () => { arquivo.dispatchEvent(new Event('change', { bubbles: true })); await Promise.resolve(); });
    expect(lerFoto).toHaveBeenCalledTimes(1);
    expect(feita('foto')).toBe(true);
    expect(feita('transparencia')).toBe(false);
    valor(porRotulo('Opacidade da foto'), '40');
    expect(feita('transparencia')).toBe(true);

    /* Com as oito cores de fábrica, o rastreio sai certo e com cores demais. */
    clicar(botao('Rastrear'), 'Rastrear');
    expect(feita('rastrear')).toBe(true);
    expect(feita('cores')).toBe(false);
    expect(feita('manchas')).toBe(false);
    valor(porRotulo('Cores'), '4');
    valor(porRotulo('Manchas'), '20');
    clicar(botao('Rastrear'), 'Rastrear');
    expect(feita('cores')).toBe(true);
    expect(feita('manchas')).toBe(true);
    expect(feita('caneta')).toBe(false);

    clicar(botao('Fechar'), 'Fechar');
    expect(caixa()).toBeFalsy();
    tecla('p');
    const area = porRotulo('Área da caneta');
    for (const [x, y] of [[200, 250], [260, 250], [260, 300], [200, 250]] as [number, number][]) {
      ponteiro(area, 'pointerdown', x, y); ponteiro(mesa(), 'pointerup', x, y);
    }
    expect(feita('caneta')).toBe(true);
    expect(container.textContent).toContain('Entregar o desenho');
  });

  it('não guarda rascunho: a foto não fica no navegador depois de sair', async () => {
    montar('rosto_vetorizado', async () => rostoSintetico());
    menu('Objeto', 'Vetorizar bitmap');
    clicar(container.querySelector('[role="dialog"] input[type="checkbox"]')!, 'a caixa da permissão');
    const arquivo = porRotulo('Escolher foto') as HTMLInputElement;
    Object.defineProperty(arquivo, 'files', { value: [new File(['x'], 'rosto.png', { type: 'image/png' })], configurable: true });
    await act(async () => { arquivo.dispatchEvent(new Event('change', { bubbles: true })); await Promise.resolve(); });
    act(() => { vi.advanceTimersByTime(2000); });
    expect(JSON.stringify({ ...localStorage })).not.toContain('data:image');
    desmontar();
    montar('rosto_vetorizado', async () => rostoSintetico());
    expect(feita('foto')).toBe(false);
    expect(container.textContent).not.toContain('voltou de onde parou');
  });

  it('a foto que não abre diz o que fazer, e a lição continua', async () => {
    montar('rosto_vetorizado', async () => { throw new Error('não é imagem'); });
    menu('Objeto', 'Vetorizar bitmap');
    clicar(container.querySelector('[role="dialog"] input[type="checkbox"]')!, 'a caixa da permissão');
    const arquivo = porRotulo('Escolher foto') as HTMLInputElement;
    Object.defineProperty(arquivo, 'files', { value: [new File(['x'], 'nota.txt', { type: 'text/plain' })], configurable: true });
    await act(async () => { arquivo.dispatchEvent(new Event('change', { bubbles: true })); await Promise.resolve(); });
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('JPG ou PNG');
    expect(feita('foto')).toBe(false);
  });
});
