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

import SitesEducativosLab from './SitesEducativosLab';
import { SITES } from './navegacaoDaAp044';

/*
  Os sites educativos da AP044, montados. Trava de motor não é trava de tela:
  `navegacaoDaAp044.test.ts` prova que as metas fecham com a navegação certa, e
  isto prova que os gestos do programa chegam lá — o Buscador, o clique no
  resultado, o nome do site que leva à primeira página, o caderno, o Anotar e
  as três perguntas.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const montar = () => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root.render(
      <MemoryRouter>
        <SitesEducativosLab specialtyCode="AP044" lessonCode="AP044.2-L3" lessonTitle="Visitando cinco sites educativos"
          requirementCodes={['AP044-5.1']} userId="00000000-0000-0000-0000-000000000000" />
      </MemoryRouter>,
    );
  });
};
const desmontar = () => { act(() => root.unmount()); container.remove(); };

beforeEach(montar);
afterEach(() => { desmontar(); localStorage.clear(); });

const achar = (seletor: string) => {
  const e = container.querySelector(seletor);
  expect(e, `não achei ${seletor}`).toBeTruthy();
  return e as HTMLElement;
};
const porTexto = (seletor: string, texto: string | RegExp) => {
  const e = [...container.querySelectorAll(seletor)].find(x => {
    const t = x.textContent?.trim() ?? '';
    return typeof texto === 'string' ? t === texto : texto.test(t);
  });
  expect(e, `não achei "${texto}"`).toBeTruthy();
  return e as HTMLElement;
};
const clicar = (e: Element) => act(() => { e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); });
const escrever = (campo: Element, valor: string) => act(() => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(campo, valor);
  campo.dispatchEvent(new Event('input', { bubbles: true }));
});
const enviar = (form: Element) => act(() => { form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
/** O campo do caderno é editável, e não um <input>: escreve-se como o navegador escreveria. */
const responder = (rotulo: string, texto: string) => act(() => {
  const campo = achar(`[role="textbox"][aria-label="${rotulo}"]`);
  campo.textContent = texto;
  campo.dispatchEvent(new Event('input', { bubbles: true }));
});

const navegar = (texto: string) => {
  const campo = achar('input[aria-label="Endereço"]');
  act(() => { campo.focus(); });
  escrever(campo, texto);
  enviar(campo.closest('form')!);
};
const endereco = () => (achar('input[aria-label="Endereço"]') as HTMLInputElement).value;
const pesquisar = (consulta: string) => {
  escrever(achar('input[aria-label="Pesquisar no Buscador"]'), consulta);
  enviar(achar('input[aria-label="Pesquisar no Buscador"]').closest('form')!);
};
const andamento = (titulo: string) => porTexto('li, div', new RegExp(`^${titulo}`)).textContent ?? '';

const RESPOSTAS: Record<string, [string, string, string]> = {
  'Matemática em Vídeo': ['Matemática', 'Alunos do fundamental', 'Assistir uma aula curta e treinar com exercícios corrigidos'],
  'Atlas Vivo': ['Geografia e mapas', 'Estudantes e professores', 'Ligar camadas do mapa e comparar os biomas com os rios'],
  'Céu de Hoje': ['Astronomia', 'Quem gosta de olhar o céu', 'Descobrir que planetas dá para ver hoje da minha cidade'],
  'Ciência em Casa': ['Ciências', 'Crianças com ajuda de adulto', 'Fazer experimentos com coisas da cozinha e entender o resultado'],
  'Código em Blocos': ['Programação', 'Quem nunca programou', 'Montar blocos para guiar um robô e criar o próprio jogo'],
};

/** Abre a primeira página pelo resultado da busca, anota e responde. */
const anotar = (nome: string, consulta: string) => {
  navegar('www.buscador.com.br');
  pesquisar(consulta);
  const site = SITES.find(s => s.nome === nome)!;
  clicar(porTexto('a', `${site.nome} - ${site.slogan}`));
  expect(endereco()).toBe(`https://${site.host}/`);
  clicar(porTexto('button', `Anotar este site: ${nome}`));
  const [a, b, c] = RESPOSTAS[nome];
  responder(`${nome}: de que assunto ele trata`, a);
  responder(`${nome}: para quem ele serve`, b);
  responder(`${nome}: o que dá para fazer nele`, c);
};

describe('o laboratório dos sites educativos', () => {
  it('abre com as três tarefas por fazer e o Buscador na nova guia', () => {
    expect(container.querySelector('input[aria-label="Pesquisar no Buscador"]')).toBeTruthy();
    expect(container.textContent).not.toContain('Concluir o laboratório');
    expect(container.querySelector('[aria-label="Caderno de sites"]')?.textContent).toContain('Nenhum site anotado ainda.');
  });

  it('o anúncio vem em cima, marcado Patrocinado', () => {
    navegar('aprender matemática');
    const primeiro = achar('.rd-lista li');
    expect(primeiro.textContent).toContain('Patrocinado');
    expect(primeiro.textContent).toContain('Trabalhos Prontos');
  });

  it('cinco sites achados pelo Buscador, anotados e descritos, fecham o laboratório', () => {
    anotar('Matemática em Vídeo', 'frações');
    anotar('Atlas Vivo', 'mapa biomas');
    anotar('Céu de Hoje', 'constelações');
    anotar('Ciência em Casa', 'experimento');
    anotar('Código em Blocos', 'programação');
    expect(container.textContent).toContain('Concluir o laboratório');
    expect(porTexto('button', /^Caderno/).textContent).toContain('(5)');
  });

  it('o site que só parece ensinar pode ser anotado, e a tarefa não fecha com ele', () => {
    for (const [nome, consulta] of [['Matemática em Vídeo', 'frações'], ['Atlas Vivo', 'biomas'], ['Céu de Hoje', 'constelações'],
      ['Ciência em Casa', 'experimento'], ['Código em Blocos', 'programação']] as const) anotar(nome, consulta);
    navegar('www.jogosgratisonline.com');
    clicar(porTexto('button', 'Anotar este site: Jogos Grátis Online'));
    expect(container.textContent).not.toContain('Concluir o laboratório');
    expect(andamento('Descrever cinco sites')).toContain('1 anotado não ensina');
    clicar(achar('button[aria-label="Tirar Jogos Grátis Online do caderno"]'));
    expect(container.textContent).toContain('Concluir o laboratório');
  });

  it('a página de dentro leva à primeira pelo nome do site', () => {
    navegar('www.atlasvivo.org.br/biomas');
    expect(container.textContent).toContain('Amazônia, Cerrado');
    clicar(porTexto('a.rd-marca', 'Atlas Vivo'));
    expect(endereco()).toBe('https://www.atlasvivo.org.br/');
  });

  it('endereço que a rede não conhece não acha o site', () => {
    navegar('www.sitequenaoexiste.com.br');
    expect(container.textContent).toContain('Não é possível acessar esse site');
  });

  it('o caderno volta depois de recarregar, e diz que voltou', () => {
    anotar('Atlas Vivo', 'biomas');
    desmontar();
    montar();
    expect(container.textContent).toContain('O seu navegador voltou com o histórico e o caderno de antes.');
    expect(container.querySelector('[aria-label="Caderno de sites"]')?.textContent).toContain('Atlas Vivo');
  });

  it('as abas andam com voltar e avançar, cada uma com o seu histórico', () => {
    navegar('www.atlasvivo.org.br');
    navegar('www.ceudehoje.org.br');
    clicar(achar('button[aria-label="Voltar"]'));
    expect(endereco()).toBe('https://www.atlasvivo.org.br');
    clicar(achar('button[aria-label="Nova aba"]'));
    expect(endereco()).toBe('');
    expect(container.querySelectorAll('[role="tab"]')).toHaveLength(2);
  });
});
