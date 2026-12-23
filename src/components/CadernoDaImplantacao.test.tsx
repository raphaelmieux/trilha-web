// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import LaboratorioDeImplantacao from './LaboratorioDeImplantacao';
import type { Vereda } from '../curriculum/veredas';
import { verificacoesDaImplantacao } from '../labs/metasDaCcIe003';
import { APRESENTACAO_DA_IMPLANTACAO_DE_REFERENCIA, DECISOES, PLANO_DE_REFERENCIA, type LicaoDoCadernoDaCcIe003 } from '../labs/propostaDaImplantacao';

/*
  O plano e a apresentação da CC-IE003, clicados. O motor é conferido em
  `propostaDaImplantacao.test.ts`; aqui se confere que a tela chega lá — que
  cada decisão se marca, que o examinador devolve o que custa, e que o
  plano aprovado antes de implantar fecha a lição.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const vereda = { id: 'cc-ie003', code: 'CC-IE003', name: 'Projeto de Implantação' } as unknown as Vereda;

let container: HTMLDivElement;
let root: Root;
beforeEach(() => { container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container); });
afterEach(() => { act(() => root.unmount()); container.remove(); });

const desenhar = async (licao: LicaoDoCadernoDaCcIe003, aoVencer = vi.fn()) => {
  await act(async () => {
    root.render(
      <MemoryRouter>
        <LaboratorioDeImplantacao vereda={vereda} aoVencer={aoVencer} aoSair={() => {}}
          licao={{ id: `lab-${licao}`, tipo: 'implantacao', titulo: `Lição ${licao}`, resumo: '', licao, verificacoes: verificacoesDaImplantacao(licao) }} />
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
const botao = (texto: RegExp) => [...document.querySelectorAll('button')].find(b => texto.test((b.textContent ?? '').trim()));
const clicar = async (b: Element | undefined | null) => {
  expect(b, 'botão não encontrado').toBeTruthy();
  await act(async () => { (b as HTMLElement).click(); });
};
const grupo = (nome: string) => container.querySelector(`[aria-label="${nome}"]`) as HTMLElement;
const marcar = async (nomeDoGrupo: string, opcao: string) => {
  const label = [...grupo(nomeDoGrupo).querySelectorAll('label')].find(l => (l.textContent ?? '').includes(opcao));
  expect(label, `${nomeDoGrupo}: ${opcao}`).toBeTruthy();
  await clicar(label!.querySelector('input'));
};

describe('o caderno da implantação', () => {
  it('o plano escolhido errado volta com o custo, e o certo, aprovado antes, fecha a lição', async () => {
    const aoVencer = await desenhar('proposta');
    await marcar('O projeto', 'almoxarifado');
    for (const d of DECISOES) {
      const errada = d.opcoes.find(o => o.custo)!;
      await marcar(d.nome, errada.nome);
    }
    await clicar(botao(/^Enviar para aprovação$/));
    expect(container.textContent).toContain('O examinador devolveu o plano');
    expect(container.textContent).toContain(DECISOES[1].opcoes.find(o => o.custo)!.custo!);

    for (const d of DECISOES) await marcar(d.nome, d.opcoes.find(o => o.id === PLANO_DE_REFERENCIA.decisoes[d.id])!.nome);
    setar(container.querySelector('#publico') as HTMLTextAreaElement, PLANO_DE_REFERENCIA.publico);
    await clicar(botao(/^Enviar para aprovação$/));
    expect(container.textContent).toMatch(/Plano aprovado em 03\/01\/2027/);
    await clicar(botao(/^Começar a implantar$/));
    expect(container.textContent).toContain('Implantação liberada');
    await clicar(botao(/^Concluir a lição$/));
    expect(aoVencer).toHaveBeenCalled();
  });

  it('a apresentação fecha com o roteiro que cabe, o servidor destruído e a ordem do manual', async () => {
    const aoVencer = await desenhar('apresentacao');
    expect(botao(/^Concluir a lição$/)).toBeFalsy();
    const r = APRESENTACAO_DA_IMPLANTACAO_DE_REFERENCIA;
    for (const [parte, min] of Object.entries(r.roteiro)) {
      const campo = [...container.querySelectorAll('input[type="number"]')].find(i => i.getAttribute('aria-label')?.startsWith('Minutos:') && (i.closest('label')?.textContent ?? '').length > 0
        && ({ servico: /no ar/, erro: /erro de produção/, derrubar: /Derrubar/, perguntas: /Perguntas/ } as Record<string, RegExp>)[parte].test(i.getAttribute('aria-label') ?? '')) as HTMLInputElement;
      setar(campo, String(min));
    }
    expect(container.textContent).toContain('Total: 15 de 15 minutos.');
    await marcar('Como derrubar o serviço', 'docker compose down');
    expect(botao(/^Concluir a lição$/)).toBeFalsy();
    await marcar('Como derrubar o serviço', 'Destruir o servidor');
    setar(container.querySelector('[aria-label="Os passos da restauração"]') as HTMLTextAreaElement, r.ordem);
    await clicar(botao(/^Concluir a lição$/));
    expect(aoVencer).toHaveBeenCalled();
  });
});
