// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';

/*
  O painel aparece inteiro, ou não aparece.

  ── O defeito que fez esta trava existir ─────────────────────────────────
  Cada parte do painel chegava no seu tempo. As trilhas apareciam logo; o
  "Continue aprendendo", que mora **em cima** delas, chegava bem depois — e
  empurrava para baixo a lista que a pessoa já estava lendo, às vezes no
  instante do clique. Os contadores trocavam de 0 para o número de verdade, e
  a colocação no ranking surgia embaixo do nome.

  Nada estoura: toda parte termina certa e no lugar certo. O que estava errado
  é o caminho até lá, e por isso a trava olha os quadros do meio — enquanto
  qualquer consulta falta, a tela é o esqueleto, e nunca metade do painel.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

/* Cada gancho do painel, com a espera ligável uma a uma. */
const espera = vi.hoisted(() => ({
  progresso: false, certificados: false, insignias: false, posicoes: false,
  ofensiva: false, xp: false, veredas: false, licoes: false, consultas: false,
}));
let liberarConsultas: () => void = () => {};

/* Objetos estáveis, como os do aplicativo: um `profile` novo a cada render
   dispararia de novo o efeito que busca as matrículas, para sempre. */
const fixos = vi.hoisted(() => ({
  profile: { id: 'u1', display_name: 'Ana', public_name_form: 'full' },
  progresso: {},
  vazio: [] as never[],
  licoes: new Set<string>(),
}));
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ profile: fixos.profile }),
}));
vi.mock('../hooks/useRequirementProgress', () => ({
  useRequirementProgress: () => ({ progress: fixos.progresso, loading: espera.progresso, refresh: async () => ({}) }),
}));
vi.mock('../hooks/useCertifications', () => ({
  useCertifications: () => ({
    certifications: fixos.vazio, getByCurriculum: () => undefined, loading: espera.certificados, refresh: async () => {},
  }),
}));
vi.mock('../hooks/useBadges', () => ({ useBadges: () => ({ badges: fixos.vazio, loading: espera.insignias }) }));
vi.mock('../hooks/useMinhasPosicoes', () => ({ useMinhasPosicoes: () => ({ posicoes: fixos.vazio, loading: espera.posicoes }) }));
vi.mock('../hooks/useOfensiva', () => ({ useOfensiva: () => ({ ofensiva: 0, melhor: 0, loading: espera.ofensiva }) }));
vi.mock('../hooks/useXp', () => ({ useXp: () => ({ xp: 0, loading: espera.xp }) }));
vi.mock('../hooks/useVeredas', () => ({
  useVeredas: () => ({
    andamento: fixos.vazio, percursoDe: () => undefined, concluida: () => false,
    carregando: espera.veredas, recarregar: async () => {},
  }),
}));
vi.mock('../hooks/useLicoesConcluidas', () => ({
  useLicoesConcluidas: () => ({ licoesFeitas: fixos.licoes, loading: espera.licoes, refresh: async () => {} }),
}));
/* As três consultas do próprio painel (matrículas, mural e preferências)
   respondem vazio — quando `liberarConsultas` deixa. */
vi.mock('../lib/supabase', () => {
  const resposta = () => new Promise(res => {
    const responder = () => res({ data: null, error: null });
    if (!espera.consultas) responder();
    else {
      const antes = liberarConsultas;
      liberarConsultas = () => { antes(); responder(); };
    }
  });
  const cadeia: Record<string, unknown> = {};
  for (const m of ['select', 'eq', 'not', 'order', 'limit']) cadeia[m] = () => cadeia;
  cadeia.maybeSingle = resposta;
  cadeia.then = (ok: (v: unknown) => unknown, erro: (e: unknown) => unknown) => resposta().then(ok, erro);
  return { supabase: { from: () => cadeia } };
});

const { default: DashboardPage } = await import('./DashboardPage');

let container: HTMLDivElement;
let root: Root;

const desenhar = async () => {
  await act(async () => {
    root.render(<MemoryRouter><DashboardPage /></MemoryRouter>);
  });
};

const esqueleto = () => container.querySelector('[role="status"][aria-busy="true"]');
const temContinue = () => container.textContent?.includes('Continue aprendendo') ?? false;
const temTrilhas = () => container.querySelectorAll('section h2').length > 0;

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  for (const k of Object.keys(espera) as (keyof typeof espera)[]) espera[k] = false;
  liberarConsultas = () => {};
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe('o painel', () => {
  it('com tudo pronto, aparece inteiro, com o "Continue aprendendo" antes das trilhas', async () => {
    await desenhar();
    expect(esqueleto()).toBeNull();
    expect(temContinue()).toBe(true);
    const titulos = [...container.querySelectorAll('h2')].map(h => h.textContent ?? '');
    expect(titulos[0]).toBe('Continue aprendendo');
    expect(titulos.length).toBeGreaterThan(1);
  });

  /* Uma por uma: qualquer consulta que falte segura a página inteira. Basta
     uma esquecida na conta para a seção dela voltar a chegar atrasada. */
  it.each([
    'progresso', 'certificados', 'insignias', 'posicoes', 'ofensiva', 'xp', 'veredas', 'licoes',
  ] as const)('enquanto %s carrega, é o esqueleto — e nem as trilhas aparecem', async (qual) => {
    espera[qual] = true;
    await desenhar();
    expect(esqueleto()).not.toBeNull();
    expect(temTrilhas()).toBe(false);
    expect(temContinue()).toBe(false);
  });

  it('as consultas do próprio painel também seguram a página, e ela entra de uma vez', async () => {
    espera.consultas = true;
    await desenhar();
    expect(esqueleto()).not.toBeNull();
    expect(temTrilhas()).toBe(false);
    /* As três consultas são em fila: soltar a primeira com a espera desligada
       deixa as seguintes responderem na hora. */
    espera.consultas = false;
    await act(async () => { liberarConsultas(); });
    await act(async () => {});
    expect(esqueleto()).toBeNull();
    expect(temTrilhas()).toBe(true);
    expect(temContinue()).toBe(true);
  });
});
