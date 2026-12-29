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
  progresso: {} as Record<string, unknown>,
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
vi.mock('../hooks/useOfensiva', () => ({
  useOfensiva: () => ({ ofensiva: 0, melhor: 0, dias: fixos.vazio, loading: espera.ofensiva }),
}));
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
const { getFamilias } = await import('../curriculum');

let container: HTMLDivElement;
let root: Root;

const desenhar = async () => {
  await act(async () => {
    root.render(<MemoryRouter><DashboardPage /></MemoryRouter>);
  });
};

const esqueleto = () => container.querySelector('[role="status"][aria-busy="true"]');
/* O topo: "Comece por aqui" para quem não começou nada, "Continue de onde
   parou" para quem começou. */
const temContinue = () => /Comece por aqui|Continue de onde parou/.test(container.textContent ?? '');
const temTrilhas = () => container.querySelectorAll('section h2').length > 0;

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  for (const k of Object.keys(espera) as (keyof typeof espera)[]) espera[k] = false;
  for (const k of Object.keys(fixos.progresso)) delete fixos.progresso[k];
  liberarConsultas = () => {};
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe('o painel', () => {
  it('com tudo pronto, aparece inteiro: o próximo passo em cima, e os dois mapas embaixo', async () => {
    await desenhar();
    expect(esqueleto()).toBeNull();
    expect(container.textContent).toContain('Comece por aqui');
    const titulos = [...container.querySelectorAll('h2')].map(h => h.textContent ?? '');
    const indice = (t: string) => titulos.findIndex(x => x.includes(t));
    expect(indice('O mapa das trilhas')).toBeGreaterThan(0);
    expect(indice('O mapa das veredas')).toBeGreaterThan(indice('O mapa das trilhas'));
    /* O destaque é o primeiro título da página, antes dos quadros. */
    expect(container.querySelector('h2')?.id).toBe('ini-destaque-titulo');
    expect(indice('Ofensiva')).toBeGreaterThan(0);
  });

  /* Todo nó do mapa leva a algum lugar e diz o que é: o nome e o estado
     escritos, porque o anel e o cadeado são só desenho. */
  it('cada trilha aberta é um nó do mapa, com o nome e o estado para o leitor de tela', async () => {
    await desenhar();
    const mapa = container.querySelector('[aria-labelledby="ini-mapa-trilhas"]')!;
    const nos = [...mapa.querySelectorAll<HTMLAnchorElement>('a.ini-no')];
    const trilhas = getFamilias().flatMap(f => f.trilhas);
    expect(nos).toHaveLength(trilhas.length);
    for (const n of nos) expect(n.getAttribute('aria-label')).toMatch(/, (concluída|em andamento, \d+%|pode começar|trancada)(\. Você está aqui)?$/);
    /* Ninguém concluiu nada, então a que tem exigência está trancada. */
    const comExigencia = trilhas.find(t => t.preRequisito)!;
    const no = nos.find(n => n.getAttribute('href')?.endsWith(`/especialidade/${comExigencia.code}`))!;
    expect(no.getAttribute('aria-label')).toMatch(/trancada$/);
  });

  /* "Você está aqui" pousa no nó da trilha do destaque, e só nele. */
  it('quem começou uma trilha a vê no destaque e no mapa, marcada onde está', async () => {
    const t = getFamilias().flatMap(f => f.trilhas).find(x => !x.preRequisito && !x.emConstrucao)!;
    fixos.progresso[t.requirements[0].code] = { status: 'completed', mastery_score: 100 };
    await desenhar();
    expect(container.textContent).toContain('Continue de onde parou');
    const aqui = [...container.querySelectorAll('[aria-current="step"]')];
    expect(aqui).toHaveLength(1);
    expect(aqui[0].getAttribute('href')).toContain(`/especialidade/${t.code}`);
    expect(aqui[0].getAttribute('aria-label')).toMatch(/Você está aqui$/);
  });

  it('o mapa das veredas abre um grupo e troca de grupo pelos botões', async () => {
    await desenhar();
    const botoes = [...container.querySelectorAll<HTMLButtonElement>('.ini-abas button')];
    expect(botoes.length).toBeGreaterThan(1);
    expect(botoes.filter(b => b.getAttribute('aria-pressed') === 'true')).toHaveLength(1);
    await act(async () => { botoes[1].click(); });
    expect(botoes[1].getAttribute('aria-pressed')).toBe('true');
    expect(botoes[0].getAttribute('aria-pressed')).toBe('false');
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
