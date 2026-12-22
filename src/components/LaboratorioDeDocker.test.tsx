// @vitest-environment jsdom
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import initSqlJs from 'sql.js';
import LaboratorioDeDocker from './LaboratorioDeDocker';
import type { Vereda } from '../curriculum/veredas';
import { LICOES_DA_CC_IE002, type LicaoDaCcIe002 } from '../labs/metasDaCcIe002';
import { REFERENCIAS_DA_CC_IE002, type PassoDeReferencia } from '../labs/referenciasDaCcIe002';
import { motorDoDockerNaMesmaThread } from '../labs/dockerRuntime';
import { carregarPyodide } from '../labs/pyodideDeTeste';
import type { Contexto } from '../labs/dockerProcessos';
import type { PythonDoContainer } from '../labs/pythonNoContainer';
import type { MotorSqlJs } from '../labs/sqliteNoNode';

/*
  O laboratório da CC-IE002, clicado.

  O motor é conferido em `metasDaCcIe002.test.ts`, e o simulador contra o
  Docker de verdade em `dockerSimulado.test.ts`. O que só a tela pode errar é
  o caminho até lá: a linha digitada chegar ao Docker, o editar abrir o
  arquivo e o Salvar gravar onde o `docker build` lê, o teclado chegar ao
  programa de dentro do contêiner, e o Ctrl+C soltar o terminal preso.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.scrollIntoView ??= function scrollIntoView() {};

const vereda = { id: 'cc-ie002', code: 'CC-IE002', name: 'Docker' } as unknown as Vereda;

let motor: Contexto;
beforeAll(async () => {
  motor = {
    python: await carregarPyodide() as unknown as PythonDoContainer,
    sqlite: (await initSqlJs()) as unknown as MotorSqlJs,
  };
}, 60_000);

let container: HTMLDivElement;
let root: Root;

const desenhar = async (licao: LicaoDaCcIe002, aoVencer = vi.fn()) => {
  await act(async () => {
    root.render(
      <MemoryRouter>
        <LaboratorioDeDocker vereda={vereda} aoVencer={aoVencer} aoSair={() => {}} motor={motorDoDockerNaMesmaThread(motor)}
          licao={{ id: `lab-${licao}`, tipo: 'docker', titulo: `Lição ${licao}`, resumo: '', licao, verificacoes: LICOES_DA_CC_IE002[licao].metas.map(m => m.id) }} />
      </MemoryRouter>,
    );
  });
  return aoVencer;
};

const setar = (campo: HTMLInputElement | HTMLTextAreaElement, valor: string) => act(() => {
  const proto = campo instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(campo, valor);
  campo.dispatchEvent(new Event('input', { bubbles: true }));
});
const linhaDeComando = () => container.querySelector('input[aria-label="Linha de comando"]') as HTMLInputElement | null;
const digitarLinha = async (texto: string) => {
  const campo = linhaDeComando();
  expect(campo, 'a linha de comando sumiu').toBeTruthy();
  setar(campo!, texto);
  await act(async () => { campo!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
};
const botao = (texto: RegExp) => [...container.querySelectorAll('button')].find(b => texto.test((b.textContent ?? '').trim()));
const clicar = async (b: Element | undefined | null) => {
  expect(b, 'botão não encontrado').toBeTruthy();
  await act(async () => { (b as HTMLElement).click(); });
};
const tela = () => container.querySelector('.dk-tela')!.textContent ?? '';
const editar = async (caminho: string, texto: string) => {
  await digitarLinha(`editar ${caminho}`);
  setar(container.querySelector('.dk-lado .dk-campo') as HTMLTextAreaElement, texto);
  await clicar(botao(/^Salvar$/));
};
const teclado = (texto: string) => setar(container.querySelector('#dk-teclado') as HTMLTextAreaElement, texto);

/** A referência pelos gestos da tela: o comando digitado, o arquivo pelo editor, a entrada pela caixa. */
const seguir = async (passos: PassoDeReferencia[]) => {
  for (const p of passos) {
    if ('linha' in p) {
      await digitarLinha(p.linha);
      if (botao(/^Ctrl\+C$/)) await clicar(botao(/^Ctrl\+C$/));
    } else if ('arquivo' in p) await editar(p.arquivo, p.conteudo);
    else if ('entrada' in p) teclado(p.entrada);
    else vi.setSystemTime(Date.now() + p.esperar * 1000);
  }
};

beforeEach(() => {
  /* Só o Date: o relógio do daemon anda com o tempo entre um comando e outro, e a espera da referência é esse tempo. */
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

const LICOES = Object.keys(LICOES_DA_CC_IE002) as LicaoDaCcIe002[];

describe('o laboratório de Docker', () => {
  for (const licao of LICOES) {
    it(`${licao}: abre com tudo por fazer, e a referência pela tela fecha as tarefas`, async () => {
      const aoVencer = await desenhar(licao);
      expect(botao(/Concluir a lição/)).toBeUndefined();
      await seguir(REFERENCIAS_DA_CC_IE002[licao]);
      await clicar(botao(/Concluir a lição/));
      expect(aoVencer).toHaveBeenCalledOnce();
    }, 120_000);
  }

  it('o servidor sem -d prende o terminal, e o Ctrl+C o solta e para o contêiner', async () => {
    await desenhar('imagem-publica');
    await digitarLinha('docker run --name site -p 8080:80 nginx:1.27-alpine');
    expect(linhaDeComando()).toBeNull();
    expect(tela()).toMatch(/Ctrl\+C para soltar/);
    await clicar(botao(/^Ctrl\+C$/));
    expect(linhaDeComando()).toBeTruthy();
    expect(container.querySelector('.dk-daemon')!.textContent).toMatch(/parado\s*site/);
  }, 60_000);

  it('o arquivo salvo no editor é o que o docker build lê, e o painel mostra a imagem nova', async () => {
    await desenhar('dockerfile');
    await editar('Dockerfile', 'FROM python:3.12-slim\nWORKDIR /app\nCOPY . .\nCMD ["python", "principal.py"]\n');
    await digitarLinha('cat Dockerfile');
    expect(tela()).toMatch(/WORKDIR \/app/);
    await digitarLinha('docker build -t almoxarifado .');
    expect(container.querySelector('.dk-daemon')!.textContent).toMatch(/almoxarifado:latest/);
  }, 60_000);

  it('o que se escreve na caixa do teclado chega ao programa que lê com -i, e sem -i não chega', async () => {
    await desenhar('volume');
    await digitarLinha('docker build -t almoxarifado .');
    teclado('2\n0\n');
    await digitarLinha('docker run --rm almoxarifado');
    expect(tela()).toMatch(/EOFError/);
    await digitarLinha('docker run -i --rm almoxarifado');
    expect(tela()).toMatch(/Nenhum material cadastrado\.[\s\S]*Até logo\./);
  }, 60_000);

  it('editar fora da pasta do projeto avisa, em vez de abrir', async () => {
    await desenhar('imagem-publica');
    await digitarLinha('editar /etc/hosts');
    expect(tela()).toMatch(/pasta do projeto/);
    expect(container.querySelector('.dk-lado .dk-campo')).toBeNull();
  }, 60_000);

  it('o compose up sem -d prende o terminal, e o Ctrl+C para o que subiu', async () => {
    await desenhar('yaml');
    await digitarLinha('docker compose -f compose.json up --build');
    expect(linhaDeComando()).toBeNull();
    await clicar(botao(/^Ctrl\+C$/));
    expect(linhaDeComando()).toBeTruthy();
    expect(tela()).toMatch(/Stopped|Stopping/);
  }, 120_000);

  it('a aba do GitHub mostra cada push com o resultado, e a execução abre no passo que falhou', async () => {
    await desenhar('integracao');
    await seguir(REFERENCIAS_DA_CC_IE002.integracao);
    await clicar(botao(/^GitHub/));
    const painel = () => container.querySelector('.dk-github')!;
    expect(painel().textContent).toContain('Lista sem o COLLATE');
    expect(painel().querySelectorAll('.dk-icone.falha').length).toBeGreaterThan(0);
    expect(painel().querySelectorAll('.dk-icone.sucesso').length).toBeGreaterThan(0);
    await clicar([...painel().querySelectorAll('.dk-execucao')].find(b => /Lista sem o COLLATE/.test(b.textContent ?? '')));
    const aberto = painel().querySelector('details.dk-passo[open]');
    expect(aberto?.textContent).toMatch(/Rodar os testes dentro da imagem[\s\S]*FAILED/);
  }, 120_000);

  it('salvar numa pasta que não existe avisa, e o arquivo continua aberto', async () => {
    await desenhar('integracao');
    await editar('.github/workflows/verificar.yml', 'on: push\n');
    expect(tela()).toContain("Directory '.github/workflows' does not exist");
    expect(container.querySelector('.dk-lado .dk-campo')).toBeTruthy();
  }, 60_000);
});
