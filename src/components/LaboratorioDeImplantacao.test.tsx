// @vitest-environment jsdom
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import initSqlJs from 'sql.js';
import LaboratorioDeImplantacao from './LaboratorioDeImplantacao';
import type { Vereda } from '../curriculum/veredas';
import { LICOES_DA_CC_IE003, type LicaoDaCcIe003 } from '../labs/metasDaCcIe003';
import { REFERENCIAS_DA_CC_IE003, type PassoDaImplantacao } from '../labs/referenciasDaCcIe003';
import { motorDaImplantacaoNaMesmaThread } from '../labs/implantacaoRuntime';
import { carregarPyodide } from '../labs/pyodideDeTeste';
import type { Contexto } from '../labs/dockerProcessos';
import type { PythonDoContainer } from '../labs/pythonNoContainer';
import type { MotorSqlJs } from '../labs/sqliteNoNode';

/*
  O laboratório da CC-IE003, clicado.

  O motor é conferido em `metasDaCcIe003.test.ts`. O que só a tela pode errar
  é o caminho até lá: a chave copiada do terminal chegar ao painel do
  provedor, a pergunta do ssh ser respondida na linha de baixo, o editor
  salvar na máquina em que o terminal está, e o navegador mostrar o site.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.scrollIntoView ??= function scrollIntoView() {};

const vereda = { id: 'cc-ie003', code: 'CC-IE003', name: 'Projeto de Implantação' } as unknown as Vereda;

let motor: Contexto;
beforeAll(async () => {
  motor = { python: await carregarPyodide() as unknown as PythonDoContainer, sqlite: (await initSqlJs()) as unknown as MotorSqlJs };
}, 60_000);

let container: HTMLDivElement;
let root: Root;

const desenhar = async (licao: LicaoDaCcIe003, aoVencer = vi.fn()) => {
  await act(async () => {
    root.render(
      <MemoryRouter>
        <LaboratorioDeImplantacao vereda={vereda} aoVencer={aoVencer} aoSair={() => {}} motor={motorDaImplantacaoNaMesmaThread(motor)}
          licao={{ id: `lab-${licao}`, tipo: 'implantacao', titulo: `Lição ${licao}`, resumo: '', licao, verificacoes: LICOES_DA_CC_IE003[licao].metas.map(m => m.id) }} />
      </MemoryRouter>,
    );
  });
  return aoVencer;
};

const setar = (campo: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, valor: string) => act(() => {
  const proto = campo instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : campo instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(campo, valor);
  campo.dispatchEvent(new Event(campo instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
});
const campoDoTerminal = () => container.querySelector('.dk-tela input') as HTMLInputElement | null;
const digitarLinha = async (texto: string) => {
  const campo = campoDoTerminal();
  expect(campo, 'a linha de comando sumiu').toBeTruthy();
  setar(campo!, texto);
  await act(async () => { campo!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
};
const botao = (texto: RegExp) => [...container.querySelectorAll('button')].find(b => texto.test((b.textContent ?? '').trim()));
const clicar = async (b: Element | undefined | null) => {
  expect(b, 'botão não encontrado').toBeTruthy();
  await act(async () => { (b as HTMLElement).click(); });
};
const submeter = async (form: Element | null | undefined) => {
  expect(form, 'formulário não encontrado').toBeTruthy();
  await act(async () => { form!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
};
const tela = () => container.querySelector('.dk-tela')!.textContent ?? '';
const aba = (nome: string) => clicar([...container.querySelectorAll('[role="tab"]')].find(b => b.textContent === nome));
const campoRotulado = (rotulo: RegExp) => [...container.querySelectorAll('label')].find(l => rotulo.test(l.textContent ?? ''))!.querySelector('input, textarea, select') as HTMLInputElement;

const editar = async (caminho: string, texto: string) => {
  await digitarLinha(`editar ${caminho}`);
  setar(container.querySelector('.dk-lado .dk-campo') as HTMLTextAreaElement, texto);
  await clicar(botao(/^Salvar$/));
};

/** A referência pelos gestos da tela. */
const seguir = async (passos: PassoDaImplantacao[]) => {
  for (const p of passos) {
    if ('linha' in p) await digitarLinha(p.linha);
    else if ('resposta' in p) await digitarLinha(p.resposta);
    else if ('arquivo' in p) await editar(p.arquivo, p.conteudo);
    else if ('cadastrarChave' in p) {
      await digitarLinha('cat ~/.ssh/id_ed25519.pub');
      const pub = [...container.querySelectorAll('.dk-saida')].map(x => x.textContent ?? '').reverse().find(t => t.startsWith('ssh-ed25519 '))!;
      await aba('Provedor');
      setar(campoRotulado(/^Nome da chave/), p.cadastrarChave);
      setar(campoRotulado(/^Chave pública/), pub);
      await clicar(botao(/^Cadastrar chave$/));
    } else if ('criarServidor' in p) {
      await aba('Provedor');
      setar(campoRotulado(/^Nome do servidor/), p.criarServidor);
      setar(campoRotulado(/^Entrar com a chave/), p.chave);
      await clicar(botao(/^Criar servidor$/));
    } else if ('registro' in p) {
      /* O endereço é o do servidor mais novo, que o painel do provedor lista por último:
       * o do domínio ainda mostra o registro de antes. */
      await aba('Provedor');
      const ips = (container.querySelector('.im-painel')?.textContent ?? '').match(/203\.0\.113\.\d+/g) ?? ['203.0.113.10'];
      const ip = ips[ips.length - 1];
      await aba('Domínio');
      setar(campoRotulado(/^Nome$/), p.registro);
      setar(campoRotulado(/^Endereço IPv4/), ip);
      await clicar(botao(/^Salvar registro$/));
    } else if ('visitar' in p) {
      await aba('Navegador');
      setar(container.querySelector('input[aria-label="Endereço"]') as HTMLInputElement, p.visitar);
      await submeter(container.querySelector('.im-barra'));
    } else if ('segredo' in p || 'segredoDoArquivo' in p) {
      let valor = 'segredo' in p ? p.valor : '';
      if ('segredoDoArquivo' in p) {
        await digitarLinha(`cat ${p.caminho}`);
        valor = [...container.querySelectorAll('.dk-saida')].map(x => x.textContent ?? '').reverse().find(t => t.includes('PRIVATE KEY')) ?? '';
      }
      await aba('GitHub');
      setar(campoRotulado(/^Name/), 'segredo' in p ? p.segredo : p.segredoDoArquivo);
      setar(campoRotulado(/^Secret/), valor);
      await clicar(botao(/^Add secret$/));
    } else if ('destruir' in p) {
      await aba('Provedor');
      vi.spyOn(window, 'confirm').mockReturnValueOnce(true);
      await clicar(botao(/^Destruir$/));
    } else vi.setSystemTime(Date.now() + p.esperar * 1000);
  }
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
});

const LICOES = Object.keys(LICOES_DA_CC_IE003) as LicaoDaCcIe003[];

describe('o laboratório de implantação', () => {
  for (const licao of LICOES) {
    it(`${licao}: abre com tudo por fazer, e a referência pela tela fecha as tarefas`, async () => {
      const aoVencer = await desenhar(licao);
      expect(botao(/Concluir a lição/)).toBeUndefined();
      await seguir(REFERENCIAS_DA_CC_IE003[licao]);
      await clicar(botao(/Concluir a lição/));
      expect(aoVencer).toHaveBeenCalledOnce();
    }, 120_000);
  }

  it('a pergunta do ssh se responde na linha de baixo, e o Ctrl+C desiste dela', async () => {
    await desenhar('servidor');
    await seguir(REFERENCIAS_DA_CC_IE003.servidor.slice(0, 3));
    await digitarLinha('ssh deploy@203.0.113.10');
    expect(tela()).toContain('Are you sure you want to continue connecting');
    expect(container.querySelector('input[aria-label="Resposta à pergunta"]')).toBeTruthy();
    await clicar(botao(/^Ctrl\+C$/));
    expect(container.querySelector('input[aria-label="Linha de comando"]')).toBeTruthy();
    await digitarLinha('ssh deploy@203.0.113.10');
    await digitarLinha('yes');
    expect(container.querySelector('.im-selo')?.textContent).toBe('no servidor');
    expect(tela()).toContain('deploy@vps-pioneiros');
  }, 120_000);

  it('o painel recusa a chave privada colada, e diz o que colar', async () => {
    await desenhar('servidor');
    await digitarLinha('ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519 -N ""');
    await aba('Provedor');
    setar(campoRotulado(/^Nome da chave/), 'notebook');
    setar(campoRotulado(/^Chave pública/), '-----BEGIN OPENSSH PRIVATE KEY-----\nabc\n-----END OPENSSH PRIVATE KEY-----\n');
    await clicar(botao(/^Cadastrar chave$/));
    expect(container.querySelector('[role="alert"]')?.textContent).toMatch(/termina em \.pub/);
  }, 120_000);

  it('o navegador mostra o nome sem registro como o navegador mostra', async () => {
    await desenhar('servidor');
    await aba('Navegador');
    await submeter(container.querySelector('.im-barra'));
    expect(container.querySelector('.im-pagina')?.textContent).toMatch(/não tem registro no DNS/);
  }, 120_000);

  it('o relógio da lição de cópia anda até a madrugada pelos botões', async () => {
    await desenhar('backup');
    const relogio = () => container.querySelector('[aria-label="Hora do mundo"]')?.textContent ?? '';
    const antes = relogio();
    await clicar(botao(/^Até as 3h10$/));
    expect(relogio()).not.toBe(antes);
    expect(relogio()).toMatch(/03:10/);
    expect(tela()).toContain('O relógio andou');
  }, 120_000);

  it('no exercício de recuperação a seta para cima não devolve o comando de antes', async () => {
    await desenhar('recuperacao');
    await digitarLinha('ls');
    await act(async () => { campoDoTerminal()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true })); });
    expect(campoDoTerminal()!.value).toBe('');
    expect(container.querySelector('[aria-label="Cronômetro da recuperação"]')).toBeNull();
  }, 120_000);
});
