// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';

/* O que a consulta de eventos devolve, trocado por teste. */
let eventos: { metadata: unknown; created_at: string }[] = [];

vi.mock('../lib/supabase', () => {
  const cadeia: Record<string, unknown> = {};
  const devolve = () => cadeia;
  Object.assign(cadeia, {
    select: devolve, eq: devolve, order: devolve, upsert: async () => ({ error: null }),
    limit: async () => ({ data: eventos, error: null }),
    maybeSingle: async () => ({ data: null, error: null }),
    then: (r: (v: { data: unknown; error: null }) => void) => r({ data: [], error: null }),
  });
  return { supabase: { from: () => cadeia } };
});

import EstudoDeCasoLab from './EstudoDeCasoLab';
import { DIAS_DA_SPRINT, MELHORIAS_CERTAS, META_CERTA, SPRINT_CERTA, diarioDaSprint, lerDiario } from './sprintDoClube';

/*
  O estudo de caso da AP049: sem a sprint guardada, leva até ela; com ela, a
  redação guiada abre com o diário ao lado de cada pergunta.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const diario = diarioDaSprint({
  backlog: ['cadastrar', 'emprestar', 'devolver', 'atrasados', 'consultar', 'cor'],
  meta: META_CERTA, sprintBacklog: [...SPRINT_CERTA], dia: DIAS_DA_SPRINT,
  quadro: { cadastrar: 'feito', emprestar: 'feito', devolver: 'fazendo' },
  obstaculo: 'scrum-master', review: { devolver: 'product-backlog', mensagem: 'product-backlog' },
  melhorias: [...MELHORIAS_CERTAS],
});

async function montar() {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(
      <MemoryRouter>
        <EstudoDeCasoLab specialtyCode="AP049" lessonCode="AP049.5-L3" lessonTitle="Escrevendo o estudo de caso da sprint"
          requirementCodes={['AP049-7.1']} userId="00000000-0000-0000-0000-000000000000" />
      </MemoryRouter>,
    );
  });
}

beforeEach(() => { eventos = []; });
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  localStorage.clear();
});

describe('o estudo de caso da AP049', () => {
  it('sem a sprint guardada, diz qual lição falta e leva até ela', async () => {
    await montar();
    expect(container.textContent).toContain('Primeiro, a sprint');
    expect(container.querySelector('a')?.getAttribute('href')).toBe('/licao/AP049/AP049.5/AP049.5-L2');
  });

  it('o evento de outra lição com o mesmo tipo não conta como sprint', async () => {
    eventos = [{ metadata: { lessonCode: 'AP044.6-L1', diario: ['outra coisa'] }, created_at: '2026-12-24T00:00:00Z' }];
    await montar();
    expect(container.textContent).toContain('Primeiro, a sprint');
  });

  it('com a sprint guardada, abre a redação com o diário ao lado', async () => {
    eventos = [{ metadata: { lessonCode: 'AP049.5-L2', diario }, created_at: '2026-12-24T00:00:00Z' }];
    await montar();
    expect(container.textContent).toContain('Diário da sprint');
    expect(container.textContent).toContain('Não ficou pronto: o registro da devolução');
    expect(container.textContent).toContain('Que projeto era esse');
  });

  it('o diário que não é lista de frases é lido como vazio', () => {
    expect(lerDiario({ diario: 'texto solto' })).toEqual([]);
    expect(lerDiario({ diario: ['a', 3, ' '] })).toEqual(['a']);
    expect(lerDiario(null)).toEqual([]);
  });
});
