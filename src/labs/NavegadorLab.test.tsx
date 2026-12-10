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

import NavegadorLab from './NavegadorLab';
import { BIBLIA, CLUBE, FORUM, LINKS_DA_ENQUETE, confiaria } from './navegacaoDaAp034';

/*
  O navegador da AP034, montado. Trava de motor não é trava de tela:
  `navegacaoDaAp034.test.ts` prova que as metas fecham com a navegação certa, e
  isto prova que os gestos do programa chegam lá — a barra de endereço, o
  buscador, a estrela, a escolha de versão, a enquete, a janela de salvar e o
  painel de Downloads.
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
        <NavegadorLab specialtyCode="AP034" lessonCode="AP034.6-L1" lessonTitle="Navegando e pesquisando com cuidado"
          requirementCodes={['AP034-6.1', 'AP034-6.2', 'AP034-6.3']} userId="00000000-0000-0000-0000-000000000000" />
      </MemoryRouter>,
    );
  });
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  localStorage.clear();
});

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
  const proto = campo instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(campo, valor);
  campo.dispatchEvent(new Event(campo instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
});
const enviar = (form: Element) => act(() => { form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
const teclar = (key: string, extra: KeyboardEventInit = {}) =>
  act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...extra })); });

/** Digita na barra de endereço e aperta Enter. */
const navegar = (texto: string) => {
  const campo = achar('input[aria-label="Endereço"]');
  act(() => { campo.focus(); });
  escrever(campo, texto);
  enviar(campo.closest('form')!);
};
const endereco = () => (achar('input[aria-label="Endereço"]') as HTMLInputElement).value;
const pesquisarNaPagina = (consulta: string) => {
  escrever(achar('input[aria-label="Pesquisar no Buscador"]'), consulta);
  enviar(achar('input[aria-label="Pesquisar no Buscador"]').closest('form')!);
};
const tarefaFeita = (titulo: string) => container.textContent?.includes(titulo) ?? false;

describe('o navegador da AP034', () => {
  it('abre na nova guia, sem o botão de concluir', () => {
    expect(container.textContent).toContain('Buscador');
    expect(container.textContent).not.toContain('Concluir o laboratório');
    expect(tarefaFeita('Abrir uma página digitando o endereço inteiro')).toBe(true);
  });

  it('se vence pelos gestos do navegador', () => {
    /* O endereço inteiro, e duas primeiras páginas digitadas. */
    navegar(`https://${BIBLIA}/versiculo/jo-3-16?versao=nvi`);
    expect(container.textContent).toContain('Porque Deus tanto amou o mundo');
    navegar(CLUBE);
    expect(endereco()).toBe(`https://${CLUBE}`);
    navegar(FORUM);

    /* A pesquisa solta, e o site de Bíblia achado por ela. */
    clicar(achar('[aria-label="Página inicial"]'));
    pesquisarNaPagina('bíblia online');
    clicar(porTexto('.rd-titulo-resultado', 'Bíblia em Versões - leia a Bíblia online'));
    expect(endereco()).toBe(`https://${BIBLIA}/`);

    /* A pesquisa precisa, pela própria barra. */
    navegar('"tudo o que é verdadeiro" site:bibliaemversoes.org.br -venda');
    expect(container.textContent).toMatch(/Cerca de \d+ resultado/);

    /* Três textos em três versões, pela estrela. */
    for (const [ref, versao] of [['Filipenses 4:8', 'ara'], ['João 3:16', 'nvi'], ['Salmos 23:1', 'ntlh']] as const) {
      navegar(`https://${BIBLIA}/`);
      clicar(porTexto('.rd-destaques a', ref));
      escrever(achar('select[aria-label="Versão"]'), versao);
      clicar(achar('[aria-label="Adicionar aos favoritos"]'));
    }
    expect(achar('[aria-label="Barra de favoritos"]').textContent).toContain('João 3:16 (NVI)');

    /* A enquete do fórum. */
    navegar(`https://${FORUM}/`);
    clicar(porTexto('a', 'Links que me mandaram: digito a senha?'));
    for (const u of LINKS_DA_ENQUETE) {
      const grupo = achar(`[aria-label="Voto para ${u}"]`);
      clicar(porTextoEm(grupo, confiaria(u) ? 'Digitaria a senha' : 'Não digitaria'));
    }
    expect(container.textContent).toContain('Os seis votos conferem');

    /* Os cinco arquivos, pela janela de salvar. */
    navegar(`${CLUBE}/materiais`);
    for (const rotulo of ['Estudo de Filipenses 4 (PDF)', 'Foto do acampamento de julho', 'Hinário em PDF, compactado']) {
      clicar(porTexto('button', rotulo));
      clicar(porTexto('[role="dialog"] button', 'Salvar'));
    }
    navegar('www.bibliagratis-baixar.net');
    for (const rotulo of [/Bíblia completa em PDF/, /Leitor de Bíblia grátis/]) {
      clicar(porTexto('button', rotulo));
      clicar(porTexto('[role="dialog"] button', 'Cancelar'));
    }

    /* E o estudo aberto pelo painel de Downloads. */
    teclar('j', { ctrlKey: true });
    clicar(achar('[aria-label="Abrir estudo-filipenses-4.pdf"]'));
    expect(container.textContent).toContain('Estudo de Filipenses 4');

    expect(container.textContent).toContain('Concluir o laboratório');
  });

  it('a janela de salvar diz o Tipo que o link esconde', () => {
    navegar('www.bibliagratis-baixar.net');
    clicar(porTexto('button', /Bíblia completa em PDF/));
    expect((achar('input[aria-label="Nome do arquivo"]') as HTMLInputElement).value).toBe('biblia-completa.pdf');
    expect((achar('input[aria-label="Tipo"]') as HTMLInputElement).value).toMatch(/Aplicativo/);
  });

  it('o programa salvo por engano não abre, e se exclui pelo painel', () => {
    navegar('www.bibliagratis-baixar.net');
    clicar(porTexto('button', /Leitor de Bíblia grátis/));
    clicar(porTexto('[role="dialog"] button', 'Salvar'));
    clicar(achar('[aria-label="Abrir leitor-de-biblia-gratis.exe"]'));
    expect(container.textContent).toContain('impediu que um aplicativo não reconhecido fosse iniciado');
    clicar(porTexto('[role="alertdialog"] button', 'OK'));
    clicar(achar('[aria-label="Excluir leitor-de-biblia-gratis.exe"]'));
    expect(container.querySelector('[aria-label="Abrir leitor-de-biblia-gratis.exe"]')).toBeNull();
  });

  it('a página sem https diz "Não seguro", e o número para no aviso de certificado', () => {
    navegar('http://login.meuclube-desbravadores.com/entrar');
    expect(achar('.nav-cadeado').textContent).toContain('Não seguro');
    navegar('https://192.168.0.15/webmail');
    expect(container.textContent).toContain('Sua conexão não é particular');
    clicar(porTexto('button', 'Avançado'));
    clicar(porTexto('button', 'Continuar para 192.168.0.15 (não seguro)'));
    expect(container.textContent).toContain('Webmail');
  });

  it('endereço que não existe responde como a internet responde', () => {
    navegar('www.site-que-nao-existe.com.br');
    expect(container.textContent).toContain('Não é possível acessar esse site');
  });

  it('Ctrl+T abre aba, Ctrl+W fecha, e voltar e avançar andam no histórico da aba', () => {
    navegar(CLUBE);
    teclar('t', { ctrlKey: true });
    expect(container.querySelectorAll('.nav-aba')).toHaveLength(2);
    teclar('w', { ctrlKey: true });
    expect(container.querySelectorAll('.nav-aba')).toHaveLength(1);
    navegar(`${CLUBE}/agenda`);
    clicar(achar('[aria-label="Voltar"]'));
    expect(endereco()).toBe(`https://${CLUBE}`);
    clicar(achar('[aria-label="Avançar"]'));
    expect(endereco()).toBe(`https://${CLUBE}/agenda`);
  });
});

function porTextoEm(dentro: Element, texto: string) {
  const e = [...dentro.querySelectorAll('button')].find(x => x.textContent?.trim() === texto);
  expect(e, `não achei "${texto}"`).toBeTruthy();
  return e as HTMLElement;
}
