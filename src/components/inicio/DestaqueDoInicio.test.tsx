// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { getOpenSpecialties } from '../../curriculum';
import { veredasAbertas, licoesDaVereda } from '../../curriculum/veredas';
import { continueAprendendo, type ParaContinuar } from '../../lib/continuar';
import { percursoVazio, type PercursoDeVereda } from '../../lib/veredas';
import { Destaque, TambemEmAndamento, ParaComecar } from './DestaqueDoInicio';

/*
  O topo da página inicial, desenhado.

  A conta de quem entra na fila mora em `lib/continuar.ts` e tem as travas
  dela. Aqui fica o que só a tela pode errar: o botão grande levar a outro
  lugar que não a próxima lição, o rótulo dizer "continue" a quem nunca
  começou, e os cartões pequenos e os emblemas de começar apontarem para a
  página da trilha em vez da lição.

  Os dados saem de `continueAprendendo` com o currículo de verdade, e não de
  um objeto escrito à mão: um objeto à mão concordaria com a tela mesmo que a
  conta mudasse a forma da rota.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const trilha = getOpenSpecialties()[0];
const vereda = veredasAbertas().find(v => licoesDaVereda(v).length > 1)!;
const [primeira, segunda] = licoesDaVereda(vereda);

function fila(percurso: Record<string, PercursoDeVereda> = {}) {
  return continueAprendendo({
    trilhas: [{ nome: 'Trilhas', trilhas: [trilha] }],
    veredas: [{ nome: 'Veredas', veredas: [vereda] }],
    progress: {},
    feitas: new Set<string>(),
    ultimaAtividade: {},
    percursoDe: id => percurso[id],
    trilhaLiberada: () => true,
    veredaLiberada: () => true,
  });
}

const pelaMetade = () => fila({ [vereda.id]: { ...percursoVazio(), licoes: new Set([primeira.id]) } });

let container: HTMLDivElement;
let root: Root;

const desenhar = (no: React.ReactNode) => {
  act(() => { root.render(<MemoryRouter>{no}</MemoryRouter>); });
};

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const links = () => [...container.querySelectorAll('a')];
const linkCom = (texto: string) => links().find(a => a.textContent?.includes(texto));

describe('o próximo passo, no alto da página inicial', () => {
  it('leva a vereda pela metade direto à próxima lição, com o nome dela no título', () => {
    const [c] = pelaMetade().emAndamento;
    desenhar(<Destaque c={c} estreita={false} />);
    expect(container.textContent).toContain('Continue de onde parou');
    expect(container.querySelector('h2')?.textContent).toBe(segunda.titulo);
    expect(linkCom('Continuar a lição')?.getAttribute('href'))
      .toBe(`/vereda/${vereda.code}?licao=${encodeURIComponent(segunda.id)}`);
    expect(linkCom('Ver a vereda')?.getAttribute('href')).toBe(`/vereda/${vereda.code}`);
  });

  /* "Continue de onde parou" para quem nunca começou diz que a pessoa já
     esteve ali, e ela procura o que fez e não acha. */
  it('a quem nunca começou, diz "Comece por aqui" e leva à primeira lição', () => {
    const [c] = fila().paraComecar;
    desenhar(<Destaque c={c} estreita={false} />);
    expect(container.textContent).toContain('Comece por aqui');
    expect(container.textContent).not.toContain('Continue de onde parou');
    expect(linkCom('Começar a lição')?.getAttribute('href')).toMatch(new RegExp(`^/licao/${trilha.code}/`));
  });

  it('escreve o marco da lição, e desenha um losango por marco', () => {
    const [c] = pelaMetade().emAndamento;
    desenhar(<Destaque c={c} estreita={false} />);
    const { n, de, titulo } = c.proxima.marco;
    expect(container.textContent).toContain(`Marco ${n} de ${de}: ${titulo}`);
    expect(container.querySelectorAll('.ini-marcos i')).toHaveLength(de);
    expect(container.querySelectorAll('.ini-marcos i.atual')).toHaveLength(1);
  });

  it('chama a avaliação final pelo nome, e não pelo título de lição que ela não tem', () => {
    const [c] = pelaMetade().emAndamento;
    const final: ParaContinuar = { ...c, proxima: { ...c.proxima, tipo: 'final' } };
    desenhar(<Destaque c={final} estreita={false} />);
    expect(container.querySelector('h2')?.textContent).toBe('A avaliação final');
  });
});

describe('o resto do que está pela metade, e o que dá para começar', () => {
  it('cada cartão pequeno leva à próxima lição, e não à página da vereda', () => {
    const lista = pelaMetade().emAndamento;
    desenhar(<TambemEmAndamento lista={lista} />);
    expect(links().map(a => a.getAttribute('href')))
      .toEqual([`/vereda/${vereda.code}?licao=${encodeURIComponent(segunda.id)}`]);
  });

  /* Mais de três cartões fariam a parede que a página antiga tinha; o que
     sobra está no mapa, e a frase diz quantos. */
  it('mostra três, e diz quantos mais estão no mapa', () => {
    const [c] = pelaMetade().emAndamento;
    const lista = Array.from({ length: 5 }, (_, i) => ({ ...c, code: `${c.code}-${i}` }));
    desenhar(<TambemEmAndamento lista={lista} />);
    expect(links()).toHaveLength(3);
    expect(container.textContent).toContain('Mais 2 estão pela metade no mapa abaixo');
  });

  it('não desenha nada quando não há o que mostrar', () => {
    desenhar(<><TambemEmAndamento lista={[]} /><ParaComecar lista={[]} /></>);
    expect(container.innerHTML).toBe('');
  });

  /* O emblema não tem texto além do código: quem ouve a tela precisa do
     verbo, do nome e do grupo para saber o que o toque faz. */
  it('cada emblema de começar leva à primeira lição, e diz em voz alta o que abre', () => {
    const lista = fila().paraComecar;
    desenhar(<ParaComecar lista={lista} />);
    const [daTrilha, daVereda] = links();
    expect(daTrilha.getAttribute('href')).toMatch(new RegExp(`^/licao/${trilha.code}/`));
    expect(daTrilha.getAttribute('aria-label')).toBe(`Começar ${lista[0].nome}, trilha de ${lista[0].grupo}`);
    expect(daVereda.getAttribute('href')).toBe(`/vereda/${vereda.code}?licao=${encodeURIComponent(primeira.id)}`);
  });
});
