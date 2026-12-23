// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { PROJETO_DO_SITE } from './referenciasDaAp064';
import { ONDE_O_REGISTRO } from './projetoDoSite';

/*
  O projeto escrito do site da AP064, preenchido pela tela.

  O motor é conferido em `projetoDoSite.test.ts`. O que só a tela pode errar
  é o caminho até lá: acrescentar as páginas e ligá-las, escolher onde o
  domínio fica, montar o cronograma, abrir o documento — e o documento que
  envelhece quando alguém mexe depois de revisar.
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

const { default: ProjetoDoSiteLab } = await import('./ProjetoDoSiteLab');

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const desenhar = () => act(() => {
  root.render(
    <MemoryRouter>
      <ProjetoDoSiteLab specialtyCode="AP064" lessonCode="AP064.7-L2" lessonTitle="Escrevendo o projeto do site do clube"
        requirementCodes={['AP064-7.1']} userId="teste" />
    </MemoryRouter>,
  );
});

const achar = <T extends Element = HTMLElement>(sel: string, dentro: ParentNode = container): T => {
  const el = dentro.querySelector<T>(sel);
  expect(el, `não achei ${sel}`).toBeTruthy();
  return el!;
};
const botao = (texto: RegExp, dentro: ParentNode = container) =>
  [...dentro.querySelectorAll('button')].find(b => texto.test((b.textContent ?? '').trim()));
const clicar = async (b: Element | undefined | null) => {
  expect(b, 'botão não encontrado').toBeTruthy();
  await act(async () => { (b as HTMLElement).click(); });
};
const escrever = (campo: Element, valor: string) => act(() => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(campo, valor);
  campo.dispatchEvent(new Event('input', { bubbles: true }));
});
const campo = (rotulo: string, valor: string) => escrever(achar(`input[aria-label="${rotulo}"]`), valor);
/** O campo de texto corrido é editável, e não um <textarea>: escreve-se como o navegador escreveria. */
const texto = (rotulo: string, valor: string) => act(() => {
  const el = achar(`[role="textbox"][aria-label="${rotulo}"]`);
  el.textContent = valor;
  el.dispatchEvent(new Event('input', { bubbles: true }));
});
const marcar = async (dentro: ParentNode, rotulo: string) => {
  const label = [...dentro.querySelectorAll('label')].find(l => (l.textContent ?? '').trim() === rotulo);
  expect(label, `não achei a caixa ${rotulo}`).toBeTruthy();
  await clicar(label!.querySelector('input'));
};
const faltam = () => botao(/^Faltam \d+$|^Entregar o projeto$/)?.textContent?.trim();

/** Escreve a referência inteira pela tela, como a pessoa escreveria. */
async function preencher() {
  const p = PROJETO_DO_SITE;
  campo('Nome do projeto', p.capa.titulo);
  campo('Clube', p.capa.clube);
  campo('Quem escreveu', p.capa.autor);
  campo('Cidade', p.capa.cidade);
  campo('Data', p.capa.data);
  texto('Justificativa', p.justificativa);
  texto('Objetivo', p.objetivo);
  for (const g of p.publico) {
    campo('Novo grupo do público', g);
    await act(async () => { achar('input[aria-label="Novo grupo do público"]').closest('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
  }
  for (let i = 1; i < p.paginas.length; i++) {
    await clicar(botao(/Acrescentar página/));
    campo(`Nome da página ${i + 1}`, p.paginas[i].nome);
  }
  for (const pg of p.paginas) {
    const grupo = achar(`[role="group"][aria-label="Página ${pg.nome}"]`);
    for (const destino of pg.levaA) await marcar(grupo, p.paginas.find(x => x.id === destino)!.nome);
    texto(`O que vai na página ${pg.nome}`, pg.conteudo);
    campo(`Quem escreve a página ${pg.nome}`, pg.quemEscreve);
  }
  texto('Layout', p.layout);
  texto('Tecnologia', p.tecnologia);
  campo('Endereço do site', p.dominio.endereco);
  campo('Hospedagem', p.dominio.hospedagem);
  await marcar(container, ONDE_O_REGISTRO.find(o => o.id === p.dominio.registradoEm)!.rotulo);
  for (let i = 0; i < p.cronograma.length; i++) {
    await clicar(botao(/Acrescentar etapa/));
    campo(`Etapa ${i + 1}`, p.cronograma[i].nome);
    campo(`Data da etapa ${i + 1}`, p.cronograma[i].data);
  }
  texto('Quem cuida do site', p.manutencao);
  texto('Conclusão', p.conclusao);
}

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

describe('o projeto do site, pela tela', () => {
  it('abre com todas as tarefas por fazer e o mapa só com o Início', () => {
    desenhar();
    expect(faltam()).toBe('Faltam 11');
    expect(container.querySelectorAll('[role="group"][aria-label^="Página"]')).toHaveLength(1);
    expect(achar<HTMLInputElement>('input[aria-label="Nome da página 1"]').disabled).toBe(true);
  });

  it('preenchido pela tela, falta só revisar; o documento fecha, e a entrega grava', async () => {
    desenhar();
    await preencher();
    expect(faltam()).toBe('Faltam 1');

    await clicar(botao(/Ver o documento/));
    const doc = achar('article[aria-label="O projeto como documento"]');
    const titulos = [...doc.querySelectorAll('h3')].map(h => h.textContent);
    expect(titulos[0]).toBe('Justificativa');
    expect(titulos[titulos.length - 1]).toBe('Conclusão');
    expect(doc.textContent).toContain('Sobre o clube — leva a Agenda');
    expect(doc.textContent).toContain('No nome do clube');
    expect(faltam()).toBe('Entregar o projeto');

    await clicar(botao(/^Entregar o projeto$/));
    await act(async () => { await new Promise(r => setTimeout(r, 0)); });
    expect(gravados.requisitos).toEqual(['AP064-7.1']);
    expect(gravados.eventos).toEqual([['site_lab_completed', { specialtyCode: 'AP064', lessonCode: 'AP064.7-L2' }]]);
    expect(container.textContent).toContain('vencido');
  });

  it('o documento abre na capa, e não na rolagem do caderno', async () => {
    desenhar();
    await preencher();
    const rolagem = achar('header').closest('.overflow-auto') as HTMLElement;
    rolagem.scrollTop = 1600;
    await clicar(botao(/Ver o documento/));
    expect(rolagem.scrollTop).toBe(0);
  });

  it('mexer depois de revisar envelhece o documento', async () => {
    desenhar();
    await preencher();
    await clicar(botao(/Ver o documento/));
    expect(faltam()).toBe('Entregar o projeto');
    await clicar(botao(/Voltar a escrever/));
    texto('Layout', `${PROJETO_DO_SITE.layout} E o rodapé tem o endereço.`);
    expect(faltam()).toBe('Faltam 1');
  });

  it('tirar uma página tira também os links que levavam a ela', async () => {
    desenhar();
    await preencher();
    await clicar(botao(/^Tirar a página Sobre o clube$/) ?? container.querySelector('[aria-label="Tirar a página Sobre o clube"]'));
    expect(container.querySelector('[role="group"][aria-label="Página Sobre o clube"]')).toBeNull();
    const inicio = achar('[role="group"][aria-label="Página Início"]');
    expect([...inicio.querySelectorAll('label')].map(l => l.textContent?.trim())).not.toContain('Sobre o clube');
  });

  it('o rascunho volta depois de recarregar, e Recomeçar o apaga', async () => {
    desenhar();
    campo('Nome do projeto', 'Site do Clube Pioneiros');
    await act(async () => { await new Promise(r => setTimeout(r, 1200)); });
    act(() => root.unmount());
    root = createRoot(container);
    desenhar();
    expect(achar<HTMLInputElement>('input[aria-label="Nome do projeto"]').value).toBe('Site do Clube Pioneiros');
    await clicar(botao(/Recomeçar do zero/));
    expect(achar<HTMLInputElement>('input[aria-label="Nome do projeto"]').value).toBe('');
  });
});
