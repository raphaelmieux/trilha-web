// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../lib/supabase', () => ({ supabase: { from: () => { throw new Error('a trava não fala com o banco'); } } }));

import BancaDeProfissionaisLab from './BancaDeProfissionaisLab';
import { comCaixaRefeita, type Caminho, type Forma, type Objeto, type Prancha, type Texto } from './design';
import { DESENHOS, type TipoDeDesenho } from './desenhosDaHm079';
import { svgDaPrancha } from './svg';
import { comentariosDoDesenho, type Entrega } from './bancaDaHm079';
import type { No } from './vetor';

/*
  A banca da HM079, pelos gestos.

  `bancaDaHm079.test.ts` prova que os comentários saem do desenho e que as
  respostas se conferem; isto prova que dá para chegar lá pela tela — levar os
  três, classificar, abrir o programa, consertar a letra apagada e a faixa
  cortada, voltar, decidir e escrever ao instrutor.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const canto = (x: number, y: number): No => ({ x, y, entrada: null, saida: null, tipo: 'canto' });
const caminho = (id: string, pts: [number, number][], preenchimento: string, extra: Partial<Caminho> = {}): Caminho =>
  comCaixaRefeita<Caminho>({
    id, nome: id, tipo: 'caminho', x: 0, y: 0, largura: 0, altura: 0, preenchimento, traco: null,
    contornos: [{ fechado: true, nos: pts.map(([x, y]) => canto(x, y)) }], ...extra,
  });
const ret = (id: string, x: number, y: number, largura: number, altura: number, cor: string): Forma =>
  ({ id, nome: id, tipo: 'retangulo', x, y, largura, altura, preenchimento: cor });
const texto = (id: string, conteudo: string, x: number, y: number, cor: string): Texto => ({
  id, nome: id, tipo: 'texto', texto: conteudo, x, y, largura: 300, familia: 'Arial', peso: 700, corpo: 32,
  entrelinha: 1.2, cor, alinhamento: 'esquerda',
});
const entrega = (tipo: TipoDeDesenho, objetos: Objeto[]): Entrega => {
  const d = DESENHOS[tipo];
  const p: Prancha = { ...d.inicial.pranchas.find(x => x.id === d.prancha)!, fundo: '#FFFFFF', objetos };
  return { tipo, svg: svgDaPrancha(p) };
};

const CARTAZ = entrega('cartaz_do_evento', [
  texto('titulo', 'Feijoada do clube', 40, 40, '#F2C94C'),
  ret('faixa', 300, 500, 200, 40, '#2F6B4F'),
]);
const traco = (espessura: number) => ({ cor: '#1F2A24', espessura, extremidade: 'redonda' as const });
const ANIMAL = entrega('animal_em_detalhe', [
  caminho('corpo', [[120, 100], [520, 100], [520, 300], [120, 300]], '#C9A227', { traco: traco(3) }),
  caminho('cauda', [[60, 140], [120, 200], [60, 260]], '#C9A227', { traco: traco(3) }),
  caminho('olho', [[440, 150], [470, 150], [470, 180], [440, 180]], '#1F2A24', { traco: traco(1) }),
  caminho('barbatana', [[260, 60], [340, 100], [260, 100]], '#A88620'),
  caminho('listra1', [[220, 120], [240, 120], [240, 280], [220, 280]], '#A88620'),
  caminho('listra2', [[300, 120], [320, 120], [320, 280], [300, 280]], '#A88620'),
]);
const ROSTO: Entrega = { tipo: 'rosto_vetorizado', medidas: { cores: 3, caminhos: 18 } };

const USUARIO = '00000000-0000-0000-0000-000000000000';
let container: HTMLDivElement;
let root: Root;

const montar = async (entregas: Partial<Record<TipoDeDesenho, Entrega>>) => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(
      <MemoryRouter>
        <BancaDeProfissionaisLab specialtyCode="HM079" lessonCode="HM079.6-L2"
          lessonTitle="Submetendo os desenhos à banca de profissionais" requirementCodes={['HM079-10.1']}
          userId={USUARIO} carregarEntregas={async () => entregas} />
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
  return e as HTMLElement;
};
const clicar = (e: Element | undefined, nome = '') => {
  expect(e, `não achei ${nome}`).toBeTruthy();
  act(() => { e!.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
};
const botao = (texto: string) => [...container.querySelectorAll('button')].find(b => b.textContent?.includes(texto));
const escolher = (el: HTMLElement, v: string) => act(() => {
  Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(el, v);
  el.dispatchEvent(new Event('change', { bubbles: true }));
});
const escrever = (el: HTMLElement, v: string) => act(() => {
  el.textContent = v;
  el.dispatchEvent(new Event('input', { bubbles: true }));
});
const feita = (id: string) => container.querySelector(`[data-tarefa="${id}"]`)?.getAttribute('data-feita') === 'sim';
const mesa = () => porRotulo('Mesa de trabalho');
const tecla = (key: string) => act(() => { mesa().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); });
const camada = (nome: string) =>
  clicar([...container.querySelectorAll('.dz-lista-item')].find(b => b.textContent?.trim() === nome), `a camada ${nome}`);

const SOBRE = {
  ilustrador: 'Ilustradora sobre', designer: 'Designer gráfico sobre', grafica: 'Gráfica sobre',
} as const;
const MOTIVO = 'o verde é a cor da unidade e fica assim';
const FRASE = 'mudei o título para o verde escuro porque o designer disse que o amarelo não se lia de longe';

describe('a banca de profissionais', () => {
  it('sem três desenhos entregues, diz quais faltam e leva até a lição', async () => {
    await montar({ cartaz_do_evento: CARTAZ });
    expect(container.textContent).toContain('você entregou 1');
    expect((porRotulo('Levar: O animal em detalhe') as HTMLInputElement).disabled).toBe(true);
    const link = [...container.querySelectorAll('a')].find(a => a.getAttribute('href') === '/licao/HM079/HM079.5/HM079.5-L6');
    expect(link).toBeTruthy();
    expect(container.querySelectorAll('[data-feita="sim"]').length).toBe(0);
  });

  it('levar, classificar, consertar no programa, decidir e apresentar fecham tudo', async () => {
    await montar({ cartaz_do_evento: CARTAZ, animal_em_detalhe: ANIMAL, rosto_vetorizado: ROSTO });
    for (const n of ['O cartaz do evento', 'O animal em detalhe', 'O rosto vetorizado']) clicar(porRotulo(`Levar: ${n}`), n);
    expect(feita('levar')).toBe(true);
    expect(container.querySelectorAll('[data-comentario]').length).toBe(9);
    expect(feita('classificar')).toBe(false);

    const comentarios = [CARTAZ, ANIMAL, ROSTO].flatMap(comentariosDoDesenho);
    for (const k of comentarios) {
      const desenho = { cartaz_do_evento: 'o cartaz do evento', animal_em_detalhe: 'o animal em detalhe', rosto_vetorizado: 'o rosto vetorizado' }[k.desenho as 'cartaz_do_evento'];
      escolher(porRotulo(`Tipo: ${SOBRE[k.profissional]} ${desenho}`), k.tipo);
      const segue = k.tipo === 'problema' || (k.tipo === 'sugestao' && k.desenho === 'animal_em_detalhe');
      escolher(porRotulo(`Decisão: ${SOBRE[k.profissional]} ${desenho}`), segue ? 'sim' : 'nao');
      escrever(porRotulo(`Por quê: ${SOBRE[k.profissional]} ${desenho}`), MOTIVO);
    }
    expect(feita('classificar')).toBe(true);
    expect(feita('responder')).toBe(false);
    expect(container.textContent).toContain('A mudança ainda não aparece no desenho.');

    /* No programa: o título escurece, a faixa sai, e o animal perde uma cor. */
    clicar(botao('Abrir os desenhos no programa'), 'abrir o programa');
    camada('titulo');
    const cor = porRotulo('Cor do texto');
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(cor, '#1F2A24');
      cor.dispatchEvent(new Event('input', { bubbles: true }));
      cor.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    camada('faixa');
    tecla('Delete');
    camada('O animal em detalhe');
    for (const nome of ['barbatana', 'listra1', 'listra2']) {
      camada(nome);
      const p = porRotulo('Preenchimento');
      act(() => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(p, '#C9A227');
        p.dispatchEvent(new Event('input', { bubbles: true }));
        p.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      });
    }
    clicar(botao('Voltar ao caderno da banca'), 'voltar');
    expect(feita('responder')).toBe(true);
    expect(feita('mudar')).toBe(true);

    expect(feita('apresentar')).toBe(false);
    for (const n of ['O cartaz do evento', 'O animal em detalhe', 'O rosto vetorizado']) escrever(porRotulo(`O que mudou: ${n}`), FRASE);
    expect(feita('apresentar')).toBe(true);
    expect(botao('Concluir a banca')).toBeTruthy();
  });

  it('o problema recusado com motivo continua sem resposta, e a banca volta depois de recarregar', async () => {
    await montar({ cartaz_do_evento: CARTAZ, animal_em_detalhe: ANIMAL, rosto_vetorizado: ROSTO });
    for (const n of ['O cartaz do evento', 'O animal em detalhe', 'O rosto vetorizado']) clicar(porRotulo(`Levar: ${n}`), n);
    escolher(porRotulo('Decisão: Designer gráfico sobre o cartaz do evento'), 'nao');
    escrever(porRotulo('Por quê: Designer gráfico sobre o cartaz do evento'), MOTIVO);
    expect(container.querySelector('[data-tarefa="responder"]')?.textContent).toContain('0 de 9 respondidos');
    act(() => { vi.advanceTimersByTime(1500); });
    desmontar();
    await montar({ cartaz_do_evento: CARTAZ, animal_em_detalhe: ANIMAL, rosto_vetorizado: ROSTO });
    expect(container.textContent).toContain('voltou de onde parou');
    expect((porRotulo('Levar: O cartaz do evento') as HTMLInputElement).checked).toBe(true);
  });
});
