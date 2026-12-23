// @vitest-environment jsdom
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import initSqlJs from 'sql.js';
import { servidorNaMesmaThread } from './servidorNaMesmaThread';
import type { MotorSqlJs } from './sqliteNoNode';
import { SERVIDOR_DO_SITE_DINAMICO } from './referenciasDaAp064';
import { METAS_DO_SITE } from './siteDinamico';
import type { MensagemDoSite } from './navegadorDoServidor';

/*
  A página dinâmica da AP064, clicada.

  O motor é conferido em `siteDinamico.test.ts`, com o Express de verdade ao
  lado. O que só a tela pode errar é o caminho até lá: escrever o servidor,
  subi-lo no terminal, abrir o site no navegador, seguir o link, enviar o
  formulário — e o redirecionamento, a folha de estilo e o servidor velho.

  O jsdom não roda o script de dentro do iframe, então o bastidor da página
  é imitado: a mensagem que ele mandaria chega à janela como chegaria, vinda
  da moldura.
*/

const gravados = vi.hoisted(() => ({ requisitos: [] as string[], eventos: [] as [string, unknown][] }));
vi.mock('../lib/progress', () => ({
  getSpecialtyId: async () => 'esp-1',
  ensureEnrollment: async () => {},
  updateEnrollmentActivity: async () => {},
  registrarConclusaoDeLicao: async () => {},
  getRequirementId: async (c: string) => `req-${c}`,
  upsertRequirementProgress: async (_u: string, id: string) => { gravados.requisitos.push(id.replace(/^req-/, '')); },
  logActivity: async (_u: string, tipo: string, dados: unknown) => { gravados.eventos.push([tipo, dados]); },
}));

const { default: SiteDinamicoLab } = await import('./SiteDinamicoLab');

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let SQL: MotorSqlJs;
beforeAll(async () => { SQL = await initSqlJs(); });

let container: HTMLDivElement;
let root: Root;

const desenhar = () => act(() => {
  root.render(
    <MemoryRouter>
      <SiteDinamicoLab specialtyCode="AP064" lessonCode="AP064.6-L2" lessonTitle="Construindo o site do clube com cadastro e contato"
        requirementCodes={['AP064-6.1']} userId="teste" criarServidor={() => servidorNaMesmaThread(SQL)} />
    </MemoryRouter>,
  );
});

const assentar = async (ms = 30) => { await act(async () => { await new Promise(r => setTimeout(r, ms)); }); };
const setar = (campo: HTMLInputElement | HTMLTextAreaElement, valor: string) => act(() => {
  const proto = campo instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(campo, valor);
  campo.dispatchEvent(new Event('input', { bubbles: true }));
});
const botao = (texto: RegExp) => [...container.querySelectorAll('button')].find(b => texto.test((b.textContent ?? '').trim()));
const clicar = async (b: Element | undefined | null, ms = 30) => {
  expect(b, 'botão não encontrado').toBeTruthy();
  await act(async () => { (b as HTMLElement).click(); });
  await assentar(ms);
};
const editor = () => container.querySelector('textarea.ide-texto') as HTMLTextAreaElement;
const terminal = () => container.querySelector('.sv-saida')!.textContent ?? '';
const moldura = () => container.querySelector('.ns-conteudo iframe') as HTMLIFrameElement | null;
const barra = () => container.querySelector('.ns-endereco input') as HTMLInputElement;
const concluir = () => botao(/Concluir a lição|Faltam/);

/** O que o bastidor da página contaria: a mensagem chega à janela vinda da moldura. */
/* O Omit de uma união precisa passar por cada membro, senão só restam os campos comuns. */
type SemMarca<T> = T extends unknown ? Omit<T, '__navegador'> : never;
const daPagina = async (m: SemMarca<MensagemDoSite>) => {
  const f = moldura();
  expect(f, 'não há página no navegador').toBeTruthy();
  await act(async () => {
    window.dispatchEvent(new MessageEvent('message', { data: { ...m, __navegador: true }, source: f!.contentWindow }));
  });
  await carregou();
};
/* O cadastro embaralha a senha com o scrypt, que leva um tempo de verdade: espera-se a página chegar. */
const carregou = async () => {
  await assentar(20);
  for (let i = 0; i < 100 && container.querySelector('.ns-carregando'); i++) await assentar(50);
};
const irPelaBarra = async (endereco: string) => {
  setar(barra(), endereco);
  await act(async () => { (container.querySelector('form.ns-endereco') as HTMLFormElement).requestSubmit(); });
  await carregou();
};

beforeEach(() => {
  localStorage.clear();
  gravados.requisitos.length = 0;
  gravados.eventos.length = 0;
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe('a página dinâmica, pela tela', () => {
  it('abre com o servidor do esqueleto, o navegador numa guia nova, e nenhuma tarefa feita', () => {
    desenhar();
    expect(concluir()?.textContent).toBe(`Faltam ${METAS_DO_SITE.length}`);
    expect(editor().value).toContain("new DatabaseSync('clube.db')");
    expect(container.textContent).toContain('Nova guia');
    expect(container.querySelector('.sv-cliente'), 'o navegador fica no lugar do cliente').toBeNull();
  });

  it('com o servidor parado, o navegador diz que a conexão foi recusada', async () => {
    desenhar();
    await irPelaBarra('localhost:3000');
    expect(container.textContent).toContain('ERR_CONNECTION_REFUSED');
  });

  it('escrever, subir, navegar, cadastrar pelo navegador, conferir e entregar', async () => {
    desenhar();
    setar(editor(), SERVIDOR_DO_SITE_DINAMICO);
    await clicar(botao(/npm start/), 80);
    expect(terminal()).toContain('Site do clube em http://localhost:3000');

    await irPelaBarra('http://localhost:3000/');
    expect(moldura()!.title).toBe('Início — Clube Pioneiros');
    /* A folha do site vai para dentro da página: o iframe não alcança o servidor. */
    expect(moldura()!.getAttribute('srcdoc')).toContain('background: #1B4D3E');
    expect(moldura()!.getAttribute('srcdoc')).toContain('0 desbravadores cadastrados');

    await daPagina({ tipo: 'ir', endereco: '/cadastro' });
    expect(barra().value).toBe('http://localhost:3000/cadastro');
    expect(moldura()!.getAttribute('srcdoc')).toContain('type="password"');

    await daPagina({ tipo: 'enviar', metodo: 'post', endereco: '/cadastro', pares: [['nome', 'Lia Campos'], ['email', 'lia.campos@clube.org.br'], ['senha', 'Ipe-roxo-2026']] });
    expect(moldura()!.title).toBe('Bem-vindo — Clube Pioneiros');
    expect(moldura()!.getAttribute('srcdoc')).toContain('Bem-vindo, Lia Campos!');

    /* Voltar mostra a página guardada; recarregar o início pede de novo, e a contagem andou. */
    await clicar(container.querySelector('button[aria-label="Voltar"]'));
    expect(barra().value).toBe('http://localhost:3000/cadastro');
    await irPelaBarra('/');
    expect(moldura()!.getAttribute('srcdoc')).toContain('1 desbravadores cadastrados');

    await clicar(botao(/^Conferir$/), 20);
    for (let i = 0; i < 100 && botao(/Conferindo/); i++) await assentar(100);
    expect(concluir()?.textContent).toBe('Concluir a lição');

    await clicar(concluir());
    expect(gravados.requisitos).toEqual(['AP064-6.1']);
    expect(gravados.eventos).toEqual([['site_lab_completed', { specialtyCode: 'AP064', lessonCode: 'AP064.6-L2' }]]);
    expect(container.textContent).toContain('vencido');
  }, 60000);

  it('o navegador fala com o servidor que está de pé, e não com o código do editor', async () => {
    desenhar();
    await clicar(botao(/npm start/), 80);
    setar(editor(), SERVIDOR_DO_SITE_DINAMICO);
    await irPelaBarra('/cadastro');
    /* O esqueleto não tem /cadastro: quem respondeu foi o servidor de antes da mudança. */
    expect(container.querySelector('.ns-texto, iframe')).toBeTruthy();
    const pagina = moldura()?.getAttribute('srcdoc') ?? container.querySelector('.ns-texto')?.textContent ?? '';
    expect(pagina).toContain('Cannot GET /cadastro');
  });

  it('o link para fora do site diz que o laboratório não tem internet', async () => {
    desenhar();
    setar(editor(), SERVIDOR_DO_SITE_DINAMICO);
    await clicar(botao(/npm start/), 80);
    await irPelaBarra('/');
    await daPagina({ tipo: 'fora', endereco: 'https://www.adventistas.org/' });
    expect(container.textContent).toContain('Sem internet neste laboratório');
  });
});
