// @vitest-environment jsdom
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import LaboratorioDoProjetoDeSistema from './LaboratorioDoProjetoDeSistema';
import type { Vereda } from '../curriculum/veredas';
import { programaDaEtapa, ARQUIVO_DO_PROGRAMA, type LinguagemDoSistema } from '../labs/buscaDoSistema';
import { COMPILAR } from '../labs/terminalDoSistema';
import { MEDIR, PYTHON_MEMORIA, PYTHON_TEMPO } from '../labs/medicaoDoSistema';
import type { LicaoDoProjetoDeSistema } from '../labs/metasDaCcSi005';
import { motorNaMesmaThread } from '../labs/fluxoRuntime';
import { carregarPyodide } from '../labs/pyodideDeTeste';
import type { PythonDoFluxo } from '../labs/fluxoDePython';

/*
  O laboratório da CC-SI005, clicado.

  As tarefas são conferidas em `metasDaCcSi005.test.ts` e
  `medicaoDoSistema.test.ts`, e o simulador contra as ferramentas de verdade
  em `referenciasDaCcSi005.test.ts`. O que só a tela pode errar é o caminho:
  a escolha da linguagem respeitar o requisito 1 e ser lembrada, os botões
  digitarem o comando, o Conferir rodar o código de agora e envelhecer quando
  ele muda, e o python do terminal chegar ao CPython.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
/* O terminal da lição das versões rola até a última linha, e o jsdom não rola nada. */
Element.prototype.scrollIntoView ??= function scrollIntoView() {};

const vereda = { id: 'cc-si005', code: 'CC-SI005', name: 'Projeto de Sistema' } as unknown as Vereda;

let py: PythonDoFluxo;
beforeAll(async () => { py = await carregarPyodide() as unknown as PythonDoFluxo; }, 300_000);

let container: HTMLDivElement;
let root: Root;

const assentar = async (ms = 10) => { await act(async () => { await new Promise(r => setTimeout(r, ms)); }); };
const desenhar = async (licao: LicaoDoProjetoDeSistema, liberadas: LinguagemDoSistema[], aoVencer = vi.fn()) => {
  act(() => {
    root.render(
      <MemoryRouter>
        <LaboratorioDoProjetoDeSistema vereda={vereda} licao={{ id: `lab-${licao}`, titulo: `Lição ${licao}`, licao }} userId="teste"
          liberadas={liberadas} aoVencer={aoVencer} aoSair={() => {}} motorDoPython={() => motorNaMesmaThread(py)} />
      </MemoryRouter>,
    );
  });
  await assentar();
  return aoVencer;
};

const setar = (campo: HTMLInputElement | HTMLTextAreaElement, valor: string) => act(() => {
  const proto = campo instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(campo, valor);
  campo.dispatchEvent(new Event('input', { bubbles: true }));
});
const botoes = () => [...container.querySelectorAll('button')];
const botao = (texto: RegExp) => botoes().find(b => texto.test((b.textContent ?? '').trim()));
const clicar = async (b: Element | undefined | null, ms = 10) => {
  expect(b, 'botão não encontrado').toBeTruthy();
  await act(async () => { (b as HTMLElement).click(); });
  await assentar(ms);
};
const comando = (c: string) => botoes().find(b => b.title === `Digita: ${c}`);
const editor = () => container.querySelector('textarea.ide-texto') as HTMLTextAreaElement;
const nomesDaPasta = () => [...container.querySelectorAll('.ide-arquivo .truncate')].map(x => x.textContent);
const abrir = (nome: string) => act(() => {
  const b = [...container.querySelectorAll('.ide-arquivo')].find(x => x.querySelector('.truncate')?.textContent === nome);
  expect(b, `arquivo ${nome} não está na pasta`).toBeTruthy();
  (b as HTMLButtonElement).click();
});
const escreverArquivo = (nome: string, texto: string) => { abrir(nome); setar(editor(), texto); };
const terminal = () => container.querySelector('.sv-saida')!.textContent ?? '';
const faltam = () => botao(/^Faltam \d+$|^Concluir a lição$/)!.textContent!;

/** Espera o Conferir terminar: ele roda o simulador num quadro seguinte. */
const conferir = async () => {
  await clicar(botao(/^Conferir$/), 50);
  for (let i = 0; i < 200 && botao(/^Conferindo…$/); i++) await assentar(50);
};

beforeEach(() => {
  window.localStorage.clear();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe('a escolha da linguagem', () => {
  it('só a linguagem da vereda concluída fica liberada, e a escolha é lembrada', async () => {
    await desenhar('opcoes', ['go']);
    expect(botao(/^C\+\+/)!.hasAttribute('disabled')).toBe(true);
    expect(botao(/^Rust/)!.hasAttribute('disabled')).toBe(true);
    expect(container.textContent).toMatch(/Conclua .*CC-SI002/);
    await clicar(botao(/^Go/));
    expect(nomesDaPasta()).toEqual(expect.arrayContaining(['main.go', 'go.mod', 'fichas.csv', 'nomes.txt']));
    act(() => root.unmount());
    root = createRoot(container);
    await desenhar('opcoes', ['go']);
    expect(nomesDaPasta()).toContain('main.go');
  });

  it('a escolha guardada de uma linguagem trancada volta à pergunta', async () => {
    window.localStorage.setItem('trilha:cc-si005:linguagem:teste', 'rust');
    await desenhar('opcoes', ['cpp']);
    expect(container.textContent).toMatch(/Em que linguagem/);
  });
});

describe.each(['cpp', 'go', 'rust'] as const)('a lição das opções em %s, clicada', l => {
  it('compilar e conferir fecham as tarefas, e mexer no código envelhece a conferência', async () => {
    window.localStorage.setItem('trilha:cc-si005:linguagem:teste', l);
    const aoVencer = await desenhar('opcoes', [l]);
    expect(faltam()).toBe('Faltam 3');
    const ref = programaDaEtapa(l, 'opcoes');
    escreverArquivo(ARQUIVO_DO_PROGRAMA[l], ref[ARQUIVO_DO_PROGRAMA[l]]);
    await clicar(comando(COMPILAR[l]));
    await conferir();
    expect(faltam()).toBe('Concluir a lição');
    setar(editor(), `${ref[ARQUIVO_DO_PROGRAMA[l]]}\n`);
    await assentar();
    expect(faltam()).toBe('Faltam 3');
    setar(editor(), ref[ARQUIVO_DO_PROGRAMA[l]]);
    await assentar();
    await clicar(botao(/^Concluir a lição$/));
    expect(aoVencer).toHaveBeenCalled();
  }, 120_000);
});

describe('o que só se faz no terminal', () => {
  it('o diagnóstico do Valgrind vale para o código de agora', async () => {
    window.localStorage.setItem('trilha:cc-si005:linguagem:teste', 'cpp');
    await desenhar('vazamentos', ['cpp']);
    const ref = programaDaEtapa('cpp', 'vazamentos')['busca.cpp'];
    escreverArquivo('busca.cpp', ref);
    await clicar(comando(COMPILAR.cpp));
    await clicar(comando('valgrind --leak-check=full ./busca --arquivo fichas.csv --consultas nomes.txt'));
    expect(terminal()).toMatch(/All heap blocks were freed/);
    await conferir();
    expect(faltam()).toBe('Concluir a lição');
  }, 120_000);

  it('a medição roda o busca.py no Python, e a tabela fecha com os números do terminal', async () => {
    window.localStorage.setItem('trilha:cc-si005:linguagem:teste', 'go');
    await desenhar('medicao', ['go']);
    expect(botao(/^Conferir$/)).toBeUndefined();
    expect(nomesDaPasta()).toEqual(expect.arrayContaining(['busca.py', 'MEDICAO.md']));
    await clicar(comando(MEDIR.go.compilar));
    await clicar(comando(MEDIR.go.tempo));
    const goT = Number(/(\d+) de \d+ nomes encontrados em (\d+) µs/.exec(terminal())![2]);
    const goM = Number(/memória em uso: (\d+) KiB/.exec(terminal())![1]);
    await clicar(comando(PYTHON_TEMPO), 50);
    await clicar(comando(PYTHON_MEMORIA), 50);
    const pyT = Number([...terminal().matchAll(/nomes encontrados em (\d+) µs/g)][1][1]);
    const pyM = Number(/pico de memória: (\d+) KiB/.exec(terminal())![1]);
    expect(faltam()).toBe('Faltam 1');
    escreverArquivo('MEDICAO.md', `# Medição

| Medida | Go | Python |
|---|---|---|
| Procurar os nomes (µs) | ${goT} | ${pyT} |
| Memória (KiB) | ${goM} | ${pyM} |

Conclusão: o Go procura ${(pyT / goT).toFixed(1).replace('.', ',')} vezes mais depressa.
`);
    await assentar();
    expect(faltam()).toBe('Concluir a lição');
  }, 120_000);

  it('o python sem o arquivo responde como o Python responde', async () => {
    window.localStorage.setItem('trilha:cc-si005:linguagem:teste', 'rust');
    await desenhar('opcoes', ['rust']);
    const linha = container.querySelector('input[aria-label="Linha de comando"]') as HTMLInputElement;
    setar(linha, 'python busca.py --arquivo fichas.csv');
    await act(async () => { linha.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
    await assentar();
    expect(terminal()).toMatch(/can't open file 'busca\.py'/);
  });

  /* As três lições que não são do editor: o caderno duas vezes e o terminal da CC003. */
  const campo = (rotulo: string) => (container.querySelector(`[aria-label="${rotulo}"]`) ?? document.getElementById(rotulo)) as HTMLInputElement | HTMLTextAreaElement;
  const marcar = async (grupo: string, rotulo: RegExp) => {
    const g = container.querySelector(`[aria-label="${grupo}"]`)!;
    await clicar([...g.querySelectorAll('label')].find(l => rotulo.test(l.textContent ?? ''))!.querySelector('input'));
  };

  it('as versões abrem o terminal no repositório da busca na linguagem escolhida', async () => {
    window.localStorage.setItem('trilha:cc-si005:linguagem:teste', 'rust');
    await desenhar('versoes', ['rust']);
    expect(container.textContent).toContain('~/busca');
    expect(botao(/Trocar de linguagem \(Rust\)/)).toBeDefined();
  });

  it('a proposta não pergunta a linguagem, devolve "a linguagem que eu sei" e se conclui pelo caderno', async () => {
    const aoVencer = await desenhar('proposta', ['go']);
    expect(container.textContent).not.toContain('Em que linguagem');
    await marcar('A linguagem', /^Go/);
    setar(campo('problema'), 'No campori, a secretaria procura cada desbravador numa planilha de mil e quinhentas fichas, e a fila para.');
    await marcar('O que o problema exige', /que eu já sei/);
    setar(campo('A justificativa'), 'A busca roda no computador velho da entrada e precisa responder depressa, em menos de um segundo, para centenas de nomes.');
    await clicar(botao(/Enviar para aprovação/));
    expect(container.textContent).toContain('devolveu');
    await marcar('O que o problema exige', /que eu já sei/);
    await marcar('O que o problema exige', /^Desempenho/);
    await clicar(botao(/Enviar para aprovação/));
    expect(container.textContent).toContain('Proposta aprovada');
    await clicar(botao(/Começar a programar/));
    await clicar(botao(/Concluir a lição/));
    expect(aoVencer).toHaveBeenCalled();
  });

  it('a apresentação não se conclui com a tabela pronta, e se conclui com a medição na hora', async () => {
    const aoVencer = await desenhar('apresentacao', ['cpp']);
    for (const [parte, min] of [['O problema, e por que ele pede uma linguagem de sistema', '2'], ['O programa rodando: as opções, o arquivo e o erro tratado', '5'], ['A medição, rodada na hora, contra a versão em Python', '5']]) {
      setar(campo(`Minutos: ${parte}`), min);
    }
    await marcar('Como mostrar a medição', /tabela do MEDICAO/);
    setar(campo('Os comandos da medição'), 'g++ -Wall -g -O2 -o busca busca.cpp\n./busca --arquivo fichas.csv --consultas nomes.txt\npython busca.py --arquivo fichas.csv --consultas nomes.txt');
    setar(campo('O que o número mostra'), 'A busca em C++ procura setenta vezes mais depressa e ocupa menos memória, porque é compilada e a tabela olha um balde só.');
    await assentar();
    expect(botao(/Concluir a lição/)).toBeUndefined();
    await marcar('Como mostrar a medição', /na frente do examinador/);
    await clicar(botao(/Concluir a lição/));
    expect(aoVencer).toHaveBeenCalled();
  });
});
