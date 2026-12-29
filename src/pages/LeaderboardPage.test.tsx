// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';

/*
  O ranking abre na posição de quem lê, e o que essa posição diz depende de
  casos que a lista de exemplo não mostra: quem está em primeiro não tem
  ninguém acima, quem empatou não tem XP a ganhar para empatar, quem não
  pontuou na semana não está fora do ranking, e quem desligou o ranking está.
  Cada um pede uma frase, e a frase errada não estoura — só mente.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const banco = vi.hoisted(() => ({
  rpc: {} as Record<string, unknown[]>,
  participa: true,
}));
const fixos = vi.hoisted(() => ({ profile: { id: 'eu', display_name: 'Ana Souza', public_name_form: 'full' } }));

vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ profile: fixos.profile }) }));
vi.mock('../lib/supabase', () => {
  const cadeia: Record<string, unknown> = {};
  for (const m of ['select', 'eq']) cadeia[m] = () => cadeia;
  cadeia.maybeSingle = async () => ({ data: { show_on_leaderboard: banco.participa }, error: null });
  return {
    supabase: {
      from: () => cadeia,
      rpc: async (_nome: string, args: { p_periodo: string }) => ({ data: banco.rpc[args.p_periodo] ?? [], error: null }),
    },
  };
});

import LeaderboardPage from './LeaderboardPage';

type Linha = { id: string; display_name: string; public_name_form: string; avatar_url: string | null; total_xp: number };
const pessoa = (id: string, total_xp: number, extra: Partial<Linha> = {}): Linha => ({
  id, display_name: `Pessoa ${id}`, public_name_form: 'full', avatar_url: null, total_xp, ...extra,
});
/** Vinte pessoas, a Ana na posição pedida (contada de 1); 0 a deixa de fora. */
function lista(posDaAna: number, n = 20): Linha[] {
  const ls = Array.from({ length: n }, (_, i) => pessoa(`p${i + 1}`, 2000 - i * 50));
  if (posDaAna > 0) ls[posDaAna - 1] = { ...ls[posDaAna - 1], id: 'eu', display_name: 'Ana S.' };
  return ls;
}

let raiz: Root;
let caixa: HTMLDivElement;
async function abrir() {
  caixa = document.createElement('div');
  document.body.appendChild(caixa);
  raiz = createRoot(caixa);
  await act(async () => { raiz.render(<MemoryRouter><LeaderboardPage /></MemoryRouter>); });
  await act(async () => { await new Promise(r => setTimeout(r, 0)); });
}
const texto = (sel: string) => caixa.querySelector(sel)?.textContent ?? '';

beforeEach(() => { banco.rpc = {}; banco.participa = true; });
afterEach(() => { act(() => raiz.unmount()); caixa.remove(); });

describe('o alto do ranking', () => {
  it('diz a posição, de quantos, e quem está ao lado', async () => {
    banco.rpc.tudo = lista(9);
    await abrir();
    expect(texto('.rk-grande')).toContain('9º');
    expect(texto('.rk-grande')).toContain('de 20 no ranking geral');
    const vizinhos = [...caixa.querySelectorAll('.rk-viz')].map(v => v.textContent);
    expect(vizinhos).toHaveLength(3);
    expect(vizinhos[0]).toContain('8º');
    expect(vizinhos[1]).toContain('Você');
    expect(vizinhos[2]).toContain('10º');
    expect(texto('.rk-escada')).toContain('Faltam 50 XP para subir: 4 lições de trilha.');
    expect(texto('.rk-escada')).toContain('50 XP à frente de quem vem logo atrás.');
  });

  it('em primeiro, não inventa ninguém acima', async () => {
    banco.rpc.tudo = lista(1);
    await abrir();
    expect(caixa.querySelectorAll('.rk-viz')).toHaveLength(2);
    expect(texto('.rk-escada')).toContain('você está em primeiro lugar');
    expect(texto('.rk-escada')).not.toContain('Faltam');
  });

  it('no empate, não manda ganhar XP que já se tem', async () => {
    const ls = lista(9);
    ls[8] = { ...ls[8], total_xp: ls[7].total_xp };
    banco.rpc.tudo = ls;
    await abrir();
    expect(texto('.rk-escada')).toContain('Mesmo XP de quem está logo acima');
    expect(texto('.rk-escada')).not.toContain('Faltam 0');
  });

  it('conta a posição da lista inteira, mesmo quando a subida para antes', async () => {
    banco.rpc.tudo = lista(70, 80);
    await abrir();
    expect(texto('.rk-grande')).toContain('70º');
    expect(texto('.rk-grande')).toContain('de 80');
    expect(caixa.querySelector('.rk-subida [aria-current]')).toBeNull();
  });

  it('quem desligou o ranking lê que está fora, e onde se liga', async () => {
    banco.rpc.tudo = lista(0);
    banco.participa = false;
    await abrir();
    expect(caixa.querySelector('.rk-voce')).toBeNull();
    expect(caixa.textContent).toContain('Você está fora do ranking');
    expect(caixa.textContent).not.toContain('Você aparece aqui porque');
  });

  it('quem não pontuou na semana não lê que está fora do ranking', async () => {
    banco.rpc.tudo = lista(9);
    banco.rpc.semana = lista(0, 8);
    await abrir();
    const aba = [...caixa.querySelectorAll('[role="tab"]')].find(b => b.textContent === 'Semanal') as HTMLButtonElement;
    await act(async () => { aba.click(); });
    await act(async () => { await new Promise(r => setTimeout(r, 0)); });
    expect(caixa.textContent).toContain('Você ainda não pontuou nesta semana');
    expect(caixa.textContent).not.toContain('fora do ranking');
  });
});

describe('o pódio e a subida', () => {
  it('o pódio leva os três primeiros, na ordem de leitura, e a subida começa no quarto', async () => {
    banco.rpc.tudo = lista(9);
    await abrir();
    const lugares = [...caixa.querySelectorAll('.rk-lugar')];
    expect(lugares.map(l => l.getAttribute('data-lugar'))).toEqual(['1', '2', '3']);
    expect(lugares[0].textContent).toContain('Pessoa p1');
    const subida = caixa.querySelectorAll('.rk-subida > li');
    expect(subida).toHaveLength(17);
    expect(subida[0].textContent).toContain('4º lugar');
  });

  it('com duas pessoas, o pódio tem dois degraus e não há subida', async () => {
    banco.rpc.tudo = lista(2, 2);
    await abrir();
    expect(caixa.querySelectorAll('.rk-lugar')).toHaveLength(2);
    expect(caixa.querySelector('.rk-subida')).toBeNull();
    expect(caixa.textContent).toContain('O pódio');
  });

  it('a linha pintada vai do pódio até quem lê, e a placa dela é a atual', async () => {
    banco.rpc.tudo = lista(9);
    await abrir();
    const placas = [...caixa.querySelectorAll('.rk-subida > li')];
    expect(placas.filter(p => p.classList.contains('andado'))).toHaveLength(5);  // 4º a 8º
    const atual = placas.findIndex(p => p.classList.contains('atual'));
    expect(atual).toBe(5);
    expect(placas[atual].getAttribute('aria-current')).toBe('true');
    expect(placas[atual].textContent).toContain('Você está aqui');
  });

  it('o anônimo é silhueta, a foto é foto, e o resto ganha as iniciais', async () => {
    const ls = lista(9);
    ls[3] = { ...ls[3], display_name: 'Anônimo', public_name_form: 'anonymous' };
    ls[4] = { ...ls[4], avatar_url: 'https://exemplo.invalid/f.png' };
    banco.rpc.tudo = ls;
    await abrir();
    const rostos = [...caixa.querySelectorAll('.rk-subida .rk-rosto')];
    expect(rostos[0].querySelector('svg')).not.toBeNull();
    expect(rostos[0].textContent).toBe('');
    expect(rostos[1].querySelector('img')?.getAttribute('alt')).toBe('');
    expect(rostos[2].textContent).toBe('PP');
  });
});
