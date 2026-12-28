import { describe, it, expect } from 'vitest';
import { PROJETO_VETORIAL, PRANCHA_DO_PROJETO, assinatura, coladas, comCurva, coresEscolhidas } from './projetoVetorialDaHm090';
import { ARTE_DO_PROJETO, CHAMA, OBJETOS_DO_PROJETO } from './referenciasDoProjetoVetorial';
import type { ContextoDoDesenho } from './desenhosDaHm079';
import type { Arte, Objeto, Prancha } from './design';

/*
  O projeto de desenho vetorial da HM090.

  Cada conta tem o caso que só ela reprova: a foto colada na prancha, que
  faria oito formas de mentira; o desenho só de retângulos, sem curva; o
  cinza com que a forma nasce; e o "Texto" com que a ferramenta cria o
  bloco, que ninguém escreveu.
*/

const com = (objetos: Objeto[]): ContextoDoDesenho => ({
  arte: { ...ARTE_DO_PROJETO, pranchas: [{ ...ARTE_DO_PROJETO.pranchas[0], objetos }] } as Arte,
  usos: [],
});
const prancha = (c: ContextoDoDesenho) => c.arte.pranchas.find(p => p.id === PRANCHA_DO_PROJETO) as Prancha;
const feitas = (c: ContextoDoDesenho) => PROJETO_VETORIAL.metas.filter(m => m.feita(c)).map(m => m.id);

describe('o projeto de desenho vetorial', () => {
  it('abre em branco, com nenhuma meta verde', () => {
    expect(feitas({ arte: PROJETO_VETORIAL.inicial, usos: [] })).toEqual([]);
  });

  it('a fogueira de referência fecha todas', () => {
    expect(feitas(com(OBJETOS_DO_PROJETO))).toEqual(PROJETO_VETORIAL.metas.map(m => m.id));
  });

  it('a foto colada na prancha deixa as formas por fazer, por mais formas que haja', () => {
    const foto: Objeto = {
      id: 'foto', nome: 'Foto', tipo: 'referencia', x: 0, y: 0, largura: 800, altura: 600, opacidade: 0.5,
      contornos: [{ fechado: true, nos: [] }],
    } as Objeto;
    const c = com([...OBJETOS_DO_PROJETO, foto]);
    expect(coladas(prancha(c))).toHaveLength(1);
    expect(feitas(c)).not.toContain('formas');
    expect(PROJETO_VETORIAL.metas[0].andamento!(c)).toMatch(/imagem colada/);
  });

  it('sem nó de curva, a curva fica por fazer', () => {
    const reta = { ...CHAMA, contornos: [{ ...CHAMA.contornos[0], nos: CHAMA.contornos[0].nos.map(n => ({ ...n, entrada: null, saida: null, tipo: 'canto' as const })) }] };
    const c = com(OBJETOS_DO_PROJETO.map(o => (o.id === 'chama' ? reta : o)));
    expect(comCurva(prancha(c))).toHaveLength(0);
    expect(feitas(c)).not.toContain('curva');
  });

  it('o cinza de fábrica não conta como cor escolhida', () => {
    const cinza = OBJETOS_DO_PROJETO.map(o => ('preenchimento' in o && o.preenchimento ? { ...o, preenchimento: '#D9D9D9' } : o)) as Objeto[];
    expect(coresEscolhidas(prancha(com(cinza))).size).toBe(0);
  });

  it('o "Texto" com que a ferramenta cria o bloco não é assinatura', () => {
    const semNome = OBJETOS_DO_PROJETO.map(o => (o.tipo === 'texto' ? { ...o, texto: 'Texto' } : o));
    expect(assinatura(prancha(com(semNome)))).toBeUndefined();
    const iniciais = OBJETOS_DO_PROJETO.map(o => (o.tipo === 'texto' ? { ...o, texto: 'A.S.' } : o));
    expect(assinatura(prancha(com(iniciais)))).toBeTruthy();
  });
});
