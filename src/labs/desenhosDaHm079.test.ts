import { describe, it, expect } from 'vitest';
import { comCaixaRefeita, type Arte, type Caminho, type Forma, type Grupo, type Objeto, type Prancha } from './design';
import type { No } from './vetor';
import {
  DESENHOS, EMBLEMA, familiaDaCor, simetriaNoEixo, contornosPintados,
  type ContextoDoDesenho, type TipoDeDesenho,
} from './desenhosDaHm079';

/*
  Os desenhos do requisito 9 da HM079, pelas contas.

  Cada desenho abre com tudo por fazer, fecha com uma solução de referência
  montada à mão, e reprova o caminho errado que a tarefa existe para pegar: o
  triângulo fora do eixo, o brilho por baixo do olho, o desenho num canto da
  prancha. A trava que clica mora em `DesenhoVetorialLab.test.tsx`.
*/

const canto = (x: number, y: number): No => ({ x, y, entrada: null, saida: null, tipo: 'canto' });
const caminho = (id: string, pts: [number, number][], preenchimento: string | null, extra: Partial<Caminho> = {}): Caminho =>
  comCaixaRefeita<Caminho>({
    id, nome: id, tipo: 'caminho', x: 0, y: 0, largura: 0, altura: 0, preenchimento, traco: null,
    contornos: [{ fechado: preenchimento !== null, nos: pts.map(([x, y]) => canto(x, y)) }], ...extra,
  });
const ret = (id: string, x: number, y: number, largura: number, altura: number, cor: string): Forma =>
  ({ id, nome: id, tipo: 'retangulo', x, y, largura, altura, preenchimento: cor });
const elipse = (id: string, x: number, y: number, largura: number, altura: number, cor: string): Forma =>
  ({ id, nome: id, tipo: 'elipse', x, y, largura, altura, preenchimento: cor });

const comPrancha = (tipo: TipoDeDesenho, f: (p: Prancha) => Prancha): Arte => {
  const d = DESENHOS[tipo];
  return { ...d.inicial, pranchas: d.inicial.pranchas.map(p => (p.id === d.prancha ? f(p) : p)) };
};
const feitas = (tipo: TipoDeDesenho, c: ContextoDoDesenho) =>
  DESENHOS[tipo].metas.filter(m => m.feita(c)).map(m => m.id);
const meta = (tipo: TipoDeDesenho, id: string) => DESENHOS[tipo].metas.find(m => m.id === id)!;

describe('todo desenho', () => {
  it.each(Object.keys(DESENHOS) as TipoDeDesenho[])('%s abre com tudo por fazer, e toda tarefa tem passo a passo', tipo => {
    const d = DESENHOS[tipo];
    expect(d.metas.length).toBeGreaterThanOrEqual(4);
    expect(feitas(tipo, { arte: d.inicial, usos: [] })).toEqual([]);
    for (const m of d.metas) expect(m.passos.length, m.id).toBeGreaterThan(0);
    expect(d.inicial.pranchas.some(p => p.id === d.prancha)).toBe(true);
  });
});

/* ── O emblema D1 ────────────────────────────────────────────────────────── */

const TRIANGULO = caminho('triangulo', [[80, 60], [400, 60], [240, 420]], '#C8102E');
const ESCUDO = caminho('escudo', [[170, 120], [310, 120], [310, 220], [240, 300], [170, 220]], '#003DA5');
const ESPADA = ret('espada', 232, 100, 16, 220, '#FFFFFF');
const FAIXA = ret('faixa', 140, 180, 200, 30, '#E8B100');

const emblema = (objetos: Objeto[], guias = { x: [80, 240, 400], y: [60, 200, 300, 420] }) =>
  comPrancha('emblema_d1', p => ({ ...p, guias, objetos }));
const noEmblema = (arte: Arte): ContextoDoDesenho => ({ arte, usos: ['Guias', 'Caneta'] });

describe('o emblema D1', () => {
  const certo = emblema([TRIANGULO, ESCUDO, ESPADA, FAIXA]);

  it('a construção sobre as guias fecha todas as tarefas', () => {
    expect(feitas('emblema_d1', noEmblema(certo))).toEqual(DESENHOS.emblema_d1.metas.map(m => m.id));
  });

  it('as quatro cores se reconhecem, e o branco do fundo não é peça', () => {
    expect(['#C8102E', '#E8B100', '#003DA5', '#FFFFFF'].map(familiaDaCor)).toEqual(['vermelho', 'dourado', 'azul', 'branco']);
    const semEspadaBranca = emblema([TRIANGULO, ESCUDO, { ...ESPADA, preenchimento: '#003DA5' }, FAIXA]);
    expect(meta('emblema_d1', 'cores').feita(noEmblema(semEspadaBranca))).toBe(false);
    expect(meta('emblema_d1', 'cores').andamento?.(noEmblema(semEspadaBranca))).toBe('3 de 4 cores');
  });

  it('o triângulo fora do eixo não está apoiado nas guias, nem medido', () => {
    const torto = emblema([caminho('triangulo', [[90, 60], [410, 60], [250, 420]], '#C8102E'), ESCUDO, ESPADA, FAIXA]);
    const f = feitas('emblema_d1', noEmblema(torto));
    expect(f).not.toContain('triangulo');
    expect(f).not.toContain('regua');
  });

  it('o topo com outra largura falha só na régua', () => {
    const estreito = emblema([caminho('triangulo', [[90, 60], [390, 60], [240, 420]], '#C8102E'), ESCUDO, ESPADA, FAIXA],
      { x: [90, 240, 390], y: [60, 200, 300, 420] });
    const f = feitas('emblema_d1', noEmblema(estreito));
    expect(f).toContain('triangulo');
    expect(f).not.toContain('regua');
  });

  it('a ponta para cima não é o triângulo do emblema', () => {
    const paraCima = emblema([caminho('triangulo', [[240, 60], [400, 420], [80, 420]], '#C8102E'), ESCUDO, ESPADA, FAIXA]);
    expect(meta('emblema_d1', 'triangulo').feita(noEmblema(paraCima))).toBe(false);
  });

  it('o escudo torto conta como peça, e não como simétrica', () => {
    const torto = caminho('escudo', [[170, 120], [310, 120], [330, 220], [240, 300], [170, 220]], '#003DA5');
    expect(simetriaNoEixo(contornosPintados(ESCUDO), EMBLEMA.eixo)).toBeCloseTo(1, 5);
    expect(simetriaNoEixo(contornosPintados(torto), EMBLEMA.eixo)).toBeLessThan(0.9);
    const c = noEmblema(emblema([TRIANGULO, torto, ESPADA]));
    expect(meta('emblema_d1', 'pecas').feita(c)).toBe(false);
    expect(meta('emblema_d1', 'pecas').andamento?.(c)).toBe('1 de 2 peças simétricas — 1 ainda torta');
  });

  it('a peça por baixo do triângulo não conta: na tela, ela some atrás dele', () => {
    const atras = emblema([ESCUDO, ESPADA, TRIANGULO, FAIXA]);
    expect(meta('emblema_d1', 'pecas').feita(noEmblema(atras))).toBe(false);
  });

  it('duas alturas não bastam, e guias coladas contam como uma', () => {
    const poucas = emblema([TRIANGULO], { x: [240], y: [60, 420] });
    expect(meta('emblema_d1', 'alturas').andamento?.(noEmblema(poucas))).toBe('2 de 3 alturas marcadas');
    const coladas = emblema([TRIANGULO], { x: [240], y: [60, 64, 420] });
    expect(meta('emblema_d1', 'alturas').feita(noEmblema(coladas))).toBe(false);
  });

  it('sem guias no arquivo, o triângulo certo não conta como apoiado nelas', () => {
    const semGuias = emblema([TRIANGULO, ESCUDO, ESPADA, FAIXA], { x: [], y: [] });
    const f = feitas('emblema_d1', noEmblema(semGuias));
    expect(f).not.toContain('eixo');
    expect(f).not.toContain('triangulo');
  });
});

/* ── O desenho à mão livre ───────────────────────────────────────────────── */

const traco = (i: number, pts: [number, number][], extra: Partial<Caminho> = {}) => caminho(`t${i}`, pts, null, {
  nome: 'Traço de lápis', traco: { cor: '#1F2A24', espessura: 2, extremidade: 'redonda' }, ...extra,
});
const TRACOS: Caminho[] = [
  traco(1, [[60, 60], [200, 90], [340, 70]]),
  traco(2, [[80, 300], [260, 380], [420, 330]], { traco: { cor: '#C13516', espessura: 2, extremidade: 'redonda' } }),
  traco(3, [[420, 80], [480, 200], [560, 300]], { traco: { cor: '#1F2A24', espessura: 6, extremidade: 'redonda' } }),
  traco(4, [[100, 150], [150, 200], [120, 260]]),
  traco(5, [[300, 200], [340, 240], [300, 260]]),
  { ...caminho('t6', [[200, 150], [260, 150], [260, 210], [200, 210]], '#8DB36B'), nome: 'Traço de lápis',
    traco: { cor: '#1F2A24', espessura: 2, extremidade: 'redonda' } },
];
const maoLivre = (objetos: Objeto[], usos = ['Lápis', 'Suavização', 'Simplificar']): ContextoDoDesenho =>
  ({ arte: comPrancha('desenho_a_mao_livre', p => ({ ...p, objetos })), usos });

describe('o desenho à mão livre', () => {
  it('seis traços, um fechado, um de outra cor e outro mais grosso, ocupando a prancha, fecham tudo', () => {
    expect(feitas('desenho_a_mao_livre', maoLivre(TRACOS))).toEqual(DESENHOS.desenho_a_mao_livre.metas.map(m => m.id));
  });

  it('o desenho num canto da prancha não a ocupa', () => {
    const pequeno = TRACOS.map(t => ({
      ...t, contornos: t.contornos.map(c => ({ ...c, nos: c.nos.map(n => ({ ...n, x: n.x / 4, y: n.y / 4 })) })),
    }));
    expect(meta('desenho_a_mao_livre', 'prancha').feita(maoLivre(pequeno.map(t => comCaixaRefeita(t))))).toBe(false);
  });

  it('caminhos da caneta não contam como traços à mão', () => {
    const daCaneta = TRACOS.map(t => ({ ...t, nome: 'Caminho' }));
    expect(feitas('desenho_a_mao_livre', maoLivre(daCaneta))).toEqual(['simplificar']);
  });

  it('a suavização só conta com algum traço desenhado, e a cor sem a espessura diz o que falta', () => {
    expect(meta('desenho_a_mao_livre', 'suavizacao').feita(maoLivre([]))).toBe(false);
    const soCor = TRACOS.filter(t => t.id !== 't3');
    expect(meta('desenho_a_mao_livre', 'vetor').andamento?.(maoLivre(soCor))).toBe('A cor mudou; falta a espessura');
    expect(meta('desenho_a_mao_livre', 'tracos').andamento?.(maoLivre(soCor))).toBe('5 de 6 traços');
  });
});

/* ── O animal em detalhe ─────────────────────────────────────────────────── */

const corpoDe = () => DESENHOS.animal_em_detalhe.inicial.pranchas[0].objetos[0];
const OLHO = elipse('olho', 440, 170, 24, 24, '#111111');
const BRILHO = elipse('brilho', 448, 174, 6, 6, '#FFFFFF');
const SOMBRA = caminho('sombra', [[200, 240], [400, 240], [320, 270]], '#9C7B14');
const LUZ = caminho('luz', [[220, 140], [400, 140], [320, 160]], '#E3C45A');
const escama = (i: number) => elipse(`escama${i}`, 240 + i * 30, 190, 20, 14, '#B8921F');
const PARTES = [OLHO, BRILHO, SOMBRA, LUZ, escama(0), escama(1), escama(2)];
const agrupado = (filhos: Objeto[]): Grupo => comCaixaRefeita<Grupo>({
  id: 'peixe', nome: 'Tucunaré', tipo: 'grupo', x: 0, y: 0, largura: 0, altura: 0, filhos,
});
const animal = (objetos: Objeto[]): ContextoDoDesenho =>
  ({ arte: comPrancha('animal_em_detalhe', p => ({ ...p, objetos })), usos: [] });

describe('o animal em detalhe', () => {
  it('olho com brilho, sombra e luz, escamas duplicadas e tudo agrupado fecham as tarefas', () => {
    const c = animal([agrupado([corpoDe(), ...PARTES])]);
    expect(feitas('animal_em_detalhe', c)).toEqual(DESENHOS.animal_em_detalhe.metas.map(m => m.id));
  });

  it('a água que cobre a prancha não vira o corpo do animal', () => {
    const agua = ret('agua', 0, 0, 640, 400, '#4FA3C7');
    const c = animal([agua, agrupado([corpoDe(), ...PARTES])]);
    expect(feitas('animal_em_detalhe', c)).toEqual(DESENHOS.animal_em_detalhe.metas.map(m => m.id));
  });

  it('o brilho por baixo do olho não aparece, e não conta', () => {
    const c = animal([corpoDe(), BRILHO, OLHO, SOMBRA, LUZ, escama(0), escama(1), escama(2)]);
    expect(meta('animal_em_detalhe', 'olho').feita(c)).toBe(false);
  });

  it('o ponto da mesma cor do olho não é brilho', () => {
    const c = animal([corpoDe(), OLHO, { ...BRILHO, preenchimento: '#333333' }, SOMBRA, LUZ]);
    expect(meta('animal_em_detalhe', 'olho').feita(c)).toBe(false);
  });

  it('as partes por baixo do corpo não são detalhe', () => {
    const c = animal([...PARTES, corpoDe()]);
    expect(feitas('animal_em_detalhe', c)).toEqual([]);
  });

  it('sombra de outra cor não é sombra do corpo', () => {
    const c = animal([corpoDe(), { ...SOMBRA, preenchimento: '#1B4D3E' }, LUZ]);
    expect(meta('animal_em_detalhe', 'volume').andamento?.(c)).toBe('A luz está lá; falta a sombra');
  });

  it('a escama esticada não é cópia das outras', () => {
    const c = animal([corpoDe(), escama(0), escama(1), { ...escama(2), largura: 26 }]);
    expect(meta('animal_em_detalhe', 'repetir').feita(c)).toBe(false);
    expect(meta('animal_em_detalhe', 'repetir').andamento?.(c)).toBe('2 de 3 peças iguais');
  });

  it('o grupo sem o corpo não é o animal agrupado', () => {
    const c = animal([corpoDe(), agrupado(PARTES)]);
    expect(meta('animal_em_detalhe', 'agrupar').feita(c)).toBe(false);
  });
});
