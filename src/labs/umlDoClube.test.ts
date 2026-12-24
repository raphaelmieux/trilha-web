import { describe, it, expect } from 'vitest';
import {
  ASSOCIACOES, ATORES, ATRIBUTOS, ATRIBUTOS_DA_CLASSE, CASOS, CLASSES, FRONTEIRA, METAS_DA_UML, METODOS,
  METODOS_DA_CLASSE, PROJETO_INICIAL, QUEM_FAZ, TERMOS_DAS_CLASSES, TERMOS_DOS_CASOS,
  contaDoDesenho, dentroDoSistema,
  type Elemento, type Ligacao, type Multiplicidade, type ProjetoUml,
} from './umlDoClube';

/*
  O laboratório de UML da AP049, conferido pelo motor: abre sem nada feito, a
  referência fecha tudo, e cada caminho errado que a lição existe para mostrar
  deixa a sua tarefa vermelha.
*/

const elemento = (id: string, tipo: Elemento['tipo'], nome: string | null, x: number, y: number, extra: Partial<Elemento> = {}): Elemento =>
  ({ id, tipo, nome, x, y, atributos: [], metodos: [], ...extra });
const ligacao = (id: string, de: string, para: string, multDe: Multiplicidade | null = null, multPara: Multiplicidade | null = null): Ligacao =>
  ({ id, de, para, multDe, multPara });

const id = (n: string) => n.normalize('NFD').replace(/[^a-zA-Z]/g, '').toLowerCase();

function referencia(): ProjetoUml {
  const atores = ATORES.map((a, i) => elemento(`a-${id(a)}`, 'ator', a, i === 2 ? 720 : 100, 100 + i * 150));
  const casos = CASOS.map((c, i) => elemento(`c-${id(c)}`, 'caso', c, 410, 90 + i * 80));
  const classes = CLASSES.map((c, i) => elemento(`k-${id(c)}`, 'classe', c, 140 + i * 260, 160, {
    atributos: [...ATRIBUTOS_DA_CLASSE[c]], metodos: [...METODOS_DA_CLASSE[c]],
  }));
  return {
    casos: {
      elementos: [...atores, ...casos],
      ligacoes: QUEM_FAZ.map(([a, c], i) => ligacao(`l${i}`, `a-${id(a)}`, `c-${id(c)}`)),
    },
    classes: {
      elementos: classes,
      ligacoes: ASSOCIACOES.map((x, i) => ligacao(`m${i}`, `k-${id(x.a)}`, `k-${id(x.b)}`, x.multA, x.multB)),
    },
  };
}

const feita = (p: ProjetoUml, meta: string) => METAS_DA_UML.find(m => m.id === meta)!.feita(p);
const meta = (m: string) => METAS_DA_UML.find(x => x.id === m)!;

describe('o laboratório de UML da AP049', () => {
  it('abre sem nenhuma tarefa feita, e sem dica antes de qualquer tentativa', () => {
    for (const m of METAS_DA_UML) {
      expect(m.feita(PROJETO_INICIAL), m.id).toBe(false);
      expect(m.dicas(PROJETO_INICIAL), m.id).toEqual([]);
    }
  });

  it('a referência fecha todas', () => {
    const p = referencia();
    for (const m of METAS_DA_UML) {
      expect(m.feita(p), m.id).toBe(true);
      expect(m.andamento(p), m.id).toBe('confere');
      expect(m.dicas(p), m.id).toEqual([]);
    }
  });

  it('a lista de termos não agrupa por tipo, e tem os certos e os que enganam', () => {
    for (const [termos, certos] of [[TERMOS_DOS_CASOS, [...ATORES, ...CASOS]], [TERMOS_DAS_CLASSES, CLASSES]] as const) {
      expect([...termos]).toEqual([...termos].sort((a, b) => a.localeCompare(b, 'pt-BR')));
      for (const c of certos) expect(termos).toContain(c);
      expect(termos.length).toBeGreaterThan(certos.length);
    }
    expect(ATRIBUTOS).toEqual([...new Set(Object.values(ATRIBUTOS_DA_CLASSE).flat())].sort((a, b) => a.localeCompare(b, 'pt-BR')));
    expect(METODOS).toEqual(Object.values(METODOS_DA_CLASSE).flat().sort((a, b) => a.localeCompare(b, 'pt-BR')));
  });

  it('o ator dentro da fronteira, ou a elipse fora dela, deixa a tarefa vermelha', () => {
    const p = referencia();
    p.casos.elementos = p.casos.elementos.map(e => (e.nome === 'Diretor' ? { ...e, x: 400 } : e));
    expect(dentroDoSistema({ x: 400, y: 400 })).toBe(true);
    expect(feita(p, 'atores')).toBe(false);
    expect(meta('atores').andamento(p)).toBe('confere; 1 dentro do sistema');
    expect(meta('atores').dicas(p).join(' ')).toMatch(/dentro do retângulo/);

    const q = referencia();
    q.casos.elementos = q.casos.elementos.map(e => (e.nome === 'Pedir material' ? { ...e, x: FRONTEIRA.x - 40 } : e));
    expect(feita(q, 'casos')).toBe(false);
  });

  it('a barraca como ator, ou o empréstimo como caso de uso, é o erro que a lista deixa cometer', () => {
    const p = referencia();
    p.casos.elementos.push(elemento('a-barraca', 'ator', 'Barraca', 100, 450));
    expect(feita(p, 'atores')).toBe(false);
    expect(meta('atores').andamento(p)).toBe('3 de 3 conferem — 1 a mais');
    expect(meta('atores').dicas(p)[0]).toMatch(/empresta/);

    const q = referencia();
    q.casos.elementos.push(elemento('c-emp', 'caso', 'Empréstimo', 410, 470));
    expect(feita(q, 'casos')).toBe(false);
    expect(meta('casos').dicas(q)[0]).toMatch(/verbo/);
  });

  it('o mesmo ator duas vezes não confere, e a conta diz que sobra um', () => {
    const p = referencia();
    p.casos.elementos.push(elemento('a-dup', 'ator', 'Desbravador', 720, 450));
    expect(feita(p, 'atores')).toBe(false);
    expect(meta('atores').andamento(p)).not.toBe('confere');
    expect(meta('atores').dicas(p).join(' ')).toMatch(/mais de uma vez/);
    expect(contaDoDesenho(['A', 'A', 'B'], ['A', 'B'], 'nada')).toBe('2 de 2 conferem — 1 a mais');
  });

  it('ligar todo ator a todo caso de uso não passa: o pedido diz quem faz o quê', () => {
    const p = referencia();
    const atores = p.casos.elementos.filter(e => e.tipo === 'ator');
    const casos = p.casos.elementos.filter(e => e.tipo === 'caso');
    p.casos.ligacoes = atores.flatMap(a => casos.map(c => ligacao(`${a.id}-${c.id}`, a.id, c.id)));
    expect(feita(p, 'quem-faz')).toBe(false);
    expect(meta('quem-faz').andamento(p)).toBe('5 de 5 conferem — 10 a mais');
  });

  it('a lanterna como classe é um objeto posto no lugar do molde', () => {
    const p = referencia();
    p.classes.elementos.push(elemento('k-lan', 'classe', 'Lanterna', 400, 420));
    expect(feita(p, 'classes')).toBe(false);
    expect(meta('classes').dicas(p)[0]).toMatch(/molde/);
  });

  it('a data de devolução no material, ou o nome só no desbravador, não confere', () => {
    const p = referencia();
    p.classes.elementos = p.classes.elementos.map(e => (e.nome === 'Material'
      ? { ...e, atributos: ['quantidade', 'dataDeDevolucao'] } : e));
    expect(feita(p, 'membros')).toBe(false);
    expect(meta('membros').andamento(p)).toBe('9 de 10 conferem — 1 a mais');
    const dicas = meta('membros').dicas(p).join(' ');
    expect(dicas).toMatch(/dataDeDevolucao está em Material/);
    expect(dicas).toMatch(/Falta alguma coisa em Material/);
  });

  it('ligar desbravador direto ao material é o desenho que não tem onde pôr a data', () => {
    const p = referencia();
    const [d, m] = ['Desbravador', 'Material'].map(n => p.classes.elementos.find(e => e.nome === n)!.id);
    p.classes.ligacoes = [ligacao('x', d, m, '*', '*')];
    expect(feita(p, 'associacoes')).toBe(false);
    expect(meta('associacoes').dicas(p)[0]).toMatch(/data de saída/);
  });

  it('1..* do lado do empréstimo diz que ninguém entra no clube sem pegar alguma coisa', () => {
    const p = referencia();
    p.classes.ligacoes = p.classes.ligacoes.map((l, i) => (i === 0 ? { ...l, multPara: '1..*' } : l));
    expect(feita(p, 'multiplicidade')).toBe(false);
    expect(meta('multiplicidade').andamento(p)).toBe('3 de 4 conferem');
    const [dica] = meta('multiplicidade').dicas(p);
    expect(dica).toMatch(/acabou de entrar/);
  });

  it('a multiplicidade vale pela ponta, e não pela ordem em que a linha foi puxada', () => {
    const p = referencia();
    p.classes.ligacoes = p.classes.ligacoes.map(l => ({ ...l, de: l.para, para: l.de, multDe: l.multPara, multPara: l.multDe }));
    expect(feita(p, 'multiplicidade')).toBe(true);
  });

  it('a dica da multiplicidade pergunta, e nunca escreve o número', () => {
    const p = referencia();
    p.classes.ligacoes = p.classes.ligacoes.map(l => ({ ...l, multDe: '0..1', multPara: '1' }));
    const dicas = meta('multiplicidade').dicas(p);
    expect(dicas).toHaveLength(4);
    for (const d of dicas) expect(d).not.toMatch(/\d|\*/);
  });
});
