// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import LaboratorioDeBash from './LaboratorioDeBash';
import type { Vereda } from '../curriculum/veredas';
import { LICOES_DA_CC_IE001, type LicaoDaCcIe001 } from '../labs/metasDaCcIe001';
import { REFERENCIAS_DA_CC_IE001 } from '../labs/referenciasDaCcIe001';

/*
  O laboratório da CC-IE001, clicado.

  O motor é conferido em `metasDaCcIe001.test.ts`, e o simulador contra o
  bash de verdade em `bashSimulado.test.ts`. O que só a tela pode errar é o
  caminho até lá: a linha digitada chegar ao shell e o cd valer na seguinte,
  o editar abrir o arquivo e o Salvar gravar no disco que o shell lê, e o
  relógio passar o tempo com o cron rodando.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.scrollIntoView ??= function scrollIntoView() {};

const vereda = { id: 'cc-ie001', code: 'CC-IE001', name: 'Bash' } as unknown as Vereda;

let container: HTMLDivElement;
let root: Root;

const desenhar = (licao: LicaoDaCcIe001, aoVencer = vi.fn()) => {
  act(() => {
    root.render(
      <MemoryRouter>
        <LaboratorioDeBash vereda={vereda} aoVencer={aoVencer} aoSair={() => {}}
          licao={{ id: `lab-${licao}`, tipo: 'bash', titulo: `Lição ${licao}`, resumo: '', licao, verificacoes: LICOES_DA_CC_IE001[licao].metas.map(m => m.id) }} />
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
const linhaDeComando = () => container.querySelector('input[aria-label="Linha de comando"]') as HTMLInputElement;
const digitarLinha = (texto: string) => {
  setar(linhaDeComando(), texto);
  act(() => { linhaDeComando().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
};
const botao = (texto: RegExp) => [...container.querySelectorAll('button')].find(b => texto.test((b.textContent ?? '').trim()));
const clicar = (b: Element | undefined | null) => {
  expect(b, 'botão não encontrado').toBeTruthy();
  act(() => { (b as HTMLElement).click(); });
};
const tela = () => container.querySelector('.bs-tela')!.textContent ?? '';
const editar = (caminho: string, texto: string) => {
  digitarLinha(`editar ${caminho}`);
  setar(container.querySelector('.bs-campo') as HTMLTextAreaElement, texto);
  clicar(botao(/^Salvar$/));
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

describe('o laboratório de bash', () => {
  it('a linha chega ao shell, o cd vale na seguinte, e o erro sai em vermelho', () => {
    desenhar('redirecionar');
    digitarLinha('cd fichas');
    digitarLinha('pwd');
    expect(tela()).toContain('/home/desbravador/fichas');
    expect(container.querySelector('.bs-titulo')!.textContent).toContain('~/fichas');
    digitarLinha('ls nada');
    const erro = [...container.querySelectorAll('.bs-saida.erro')].map(e => e.textContent);
    expect(erro).toContain("ls: cannot access 'nada': No such file or directory");
  });

  it('a seta para cima traz a linha anterior', () => {
    desenhar('redirecionar');
    digitarLinha('echo um');
    act(() => { linhaDeComando().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true })); });
    expect(linhaDeComando().value).toBe('echo um');
  });

  for (const l of Object.keys(REFERENCIAS_DA_CC_IE001) as LicaoDaCcIe001[]) {
    it(`${l} se vence pelo terminal, pelo editor e pelo relógio`, async () => {
      const aoVencer = desenhar(l);
      expect(botao(/Concluir a lição/)).toBeUndefined();
      for (const p of REFERENCIAS_DA_CC_IE001[l]) {
        if ('linha' in p) digitarLinha(p.linha);
        else if ('editar' in p) editar(p.editar, p.texto);
        else clicar(botao(p.passar === 7 ? /Passar uma semana/ : /Passar um dia/));
      }
      const concluir = botao(/Concluir a lição/);
      expect(concluir, `faltam tarefas: ${[...container.querySelectorAll('[data-tarefa-feita="false"]')].map(x => x.textContent).join(' | ')}`).toBeTruthy();
      await act(async () => { concluir!.click(); });
      expect(aoVencer).toHaveBeenCalled();
    });
  }

  it('o editar abre o script ao lado, e o Salvar grava no disco que o shell lê', () => {
    desenhar('script');
    digitarLinha('editar bin/resumo.sh');
    const campo = container.querySelector('.bs-campo') as HTMLTextAreaElement;
    expect(campo.value).toContain('resumo.sh — quantos inscritos');
    setar(campo, 'echo "oi do script"\n');
    clicar(botao(/^Salvar$/));
    digitarLinha('bash bin/resumo.sh');
    expect(tela()).toContain('oi do script');
    digitarLinha('ls -l bin/resumo.sh');
    expect(tela()).toMatch(/-rw-r--r-- 1 desbravador desbravador/);
  });

  it('o relógio só aparece nas lições de agendar, e o correio mostra o que o cron não redirecionou', () => {
    desenhar('redirecionar');
    expect(botao(/Passar um dia/)).toBeUndefined();
    act(() => root.unmount());
    root = createRoot(container);
    desenhar('cron');
    editar('agenda.txt', '0 7 * * 1 /home/desbravador/bin/resumo.sh /home/desbravador/fichas/aguia.csv\n');
    digitarLinha('crontab agenda.txt');
    clicar(botao(/Passar um dia/));
    expect(tela()).toContain('o cron rodou 1 vez');
    clicar(botao(/Correio \(1\)/));
    expect(container.querySelector('.bs-correio')!.textContent).toContain('aguia.csv: 5 inscritos');
  });
});
