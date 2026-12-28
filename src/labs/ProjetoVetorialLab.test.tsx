// @vitest-environment jsdom
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { salvarRascunho } from '../lib/rascunho';
import { ARTE_DO_PROJETO } from './referenciasDoProjetoVetorial';

/*
  O projeto de desenho vetorial da HM090, na tela dos desenhos da HM079.

  As regras são conferidas em `projetoVetorialDaHm090.test.ts`, e os gestos do
  editor em `DesenhoVetorialLab.test.tsx`. O que só esta tela pode errar é a
  ligação: abrir a prancha em branco do projeto, e não a de um desenho da
  HM079; voltar do rascunho; e entregar o SVG com a lição da HM090.
*/

vi.mock('../lib/supabase', () => ({ supabase: { from: () => ({}) } }));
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

const { default: DesenhoVetorialLab } = await import('./DesenhoVetorialLab');

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const USUARIO = '00000000-0000-0000-0000-000000000000';
const LICAO = 'HM090.6-L2';
let container: HTMLDivElement;
let root: Root;

const montar = () => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root.render(
      <MemoryRouter>
        <DesenhoVetorialLab desenho="projeto_desenho_vetorial" specialtyCode="HM090" lessonCode={LICAO}
          lessonTitle="Criando um desenho vetorial de sua autoria" requirementCodes={['HM090-13.1']} userId={USUARIO} />
      </MemoryRouter>,
    );
  });
};

beforeEach(() => { gravados.requisitos.length = 0; gravados.eventos.length = 0; });
afterEach(() => { act(() => root.unmount()); container.remove(); localStorage.clear(); });

const concluidas = () => {
  const m = (container.textContent ?? '').match(/(\d+) de (\d+) concluídas/);
  return m ? [Number(m[1]), Number(m[2])] : null;
};

describe('o projeto de desenho vetorial, pela tela', () => {
  it('abre a prancha em branco do projeto, com as quatro tarefas por fazer', () => {
    montar();
    expect(concluidas()).toEqual([0, 4]);
    expect(container.textContent).toContain('A prancha está em branco');
    expect(container.textContent).toContain('Projeto de desenho vetorial');
  });

  it('o desenho volta do rascunho, fecha as tarefas e se entrega em SVG com a lição da HM090', async () => {
    salvarRascunho(USUARIO, LICAO, { arte: ARTE_DO_PROJETO, usos: [] });
    montar();
    expect(concluidas()).toEqual([4, 4]);
    const entregar = [...container.querySelectorAll('button')].find(b => /^Entregar/.test(b.textContent?.trim() ?? ''));
    expect(entregar, 'não achei o botão de entregar').toBeTruthy();
    await act(async () => { (entregar as HTMLElement).click(); });
    expect(gravados.requisitos).toEqual(['HM090-13.1']);
    const [tipo, dados] = gravados.eventos[0] as [string, { lessonCode: string; desenho: string; svg: string }];
    expect(tipo).toBe('image_create_completed');
    expect(dados.lessonCode).toBe(LICAO);
    expect(dados.desenho).toBe('projeto_desenho_vetorial');
    expect(dados.svg).toContain('<svg');
  });
});
