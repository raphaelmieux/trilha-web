import { describe, it, expect, vi, afterEach } from 'vitest';
import { ESCADAS, alcancou } from './escadasDeInsignia';
import { catalogoSemeado } from '../../supabase/migrations/catalogoSemeado';
import { INSIGNIAS, insigniasConquistadas, type ResumoDoDesbravador } from './insignias';
import { nadaAnunciado, TOTAIS } from './totaisDaPlataforma';

/*
  O sétimo degrau das escadas de conteúdo é "tudo", e só vale quando a
  plataforma inteira estiver escrita.

  As duas formas de errar são caladas: o "tudo" valer com o total de hoje dá o
  topo a quem fez só o que estava aberto, e o topo para de dizer "tudo"; e o
  topo de antes, que saiu da escada, ser concedido de novo poria na estante
  uma insígnia de uma escada que não existe mais.

  A regra se confere nos dois estados, e não no do dia. Até a HM090 abrir
  sempre houve alguma coisa anunciada, e a trava lia o registro de verdade;
  com a plataforma toda escrita ela passaria a não conferir nada. Por isso o
  "há anunciada?" é trocado aqui pelos dois valores, um de cada vez.
*/
const estado = vi.hoisted(() => ({ anunciada: null as boolean | null }));
vi.mock('./totaisDaPlataforma', async importOriginal => {
  const real = await importOriginal<typeof import('./totaisDaPlataforma')>();
  return { ...real, nadaAnunciado: () => (estado.anunciada === null ? real.nadaAnunciado() : !estado.anunciada) };
});
afterEach(() => { estado.anunciada = null; });

const enorme = (): ResumoDoDesbravador => ({
  requisitos: 1e9, licoes: 1e9, licoesPerfeitas: 1e9, modulos: 1e9, trilhas: [],
  laboratorios: new Set(Array.from({ length: 1000 }, (_, i) => `l${i}`)) as ResumoDoDesbravador['laboratorios'], provas: 1e9, provasPerfeitas: 1e9, melhorSequencia: 1e9,
  diasAtivos: 1e9, horas: new Set(), diasDaSemana: new Set(), xp: 1e9, certificados: Array.from({ length: 1000 }, (_, i) => `c${i}`),
  veredas: [], laboratoriosDeVereda: [], curiosidades: new Map(),
});

const CHAVES_COM_TUDO = ['requisitos', 'licoes', 'modulos', 'laboratorios', 'semerro', 'tokens', 'xp'] as const;

describe('as escadas fecham no fim', () => {
  it('as sete escadas de conteúdo terminam em "tudo", com o total da plataforma', () => {
    for (const chave of CHAVES_COM_TUDO) {
      const escada = ESCADAS.find(e => e.chave === chave)!;
      const topo = escada.degraus[6];
      expect(topo.todos, chave).toBe(true);
      expect(topo.alvo, chave).toBe(TOTAIS[chave]());
      expect(topo.classe).toBe('lider');
    }
  });

  it('o alvo do "tudo" fica acima do degrau de baixo', () => {
    for (const chave of CHAVES_COM_TUDO) {
      const d = ESCADAS.find(e => e.chave === chave)!.degraus;
      expect(d[6].alvo, chave).toBeGreaterThan(d[5].alvo);
    }
  });

  it('com trilha ou vereda anunciada, ninguém alcança o "tudo"', () => {
    estado.anunciada = true;
    expect(nadaAnunciado()).toBe(false);
    for (const chave of CHAVES_COM_TUDO) {
      const escada = ESCADAS.find(e => e.chave === chave)!;
      expect(alcancou(escada, escada.degraus[6], enorme()), chave).toBe(false);
      expect(alcancou(escada, escada.degraus[5], enorme()), chave).toBe(true);
    }
  });

  /* O "tudo" vale com o total inteiro, e um a menos não é tudo. */
  it('com a plataforma toda escrita, o "tudo" pede o total, e nada menos', () => {
    estado.anunciada = false;
    for (const chave of CHAVES_COM_TUDO) {
      const escada = ESCADAS.find(e => e.chave === chave)!;
      const topo = escada.degraus[6];
      expect(alcancou({ ...escada, medir: () => topo.alvo }, topo, enorme()), chave).toBe(true);
      expect(alcancou({ ...escada, medir: () => topo.alvo - 1 }, topo, enorme()), chave).toBe(false);
    }
  });

  /* Os topos de antes se aposentaram com as conquistas, por decisão do dono
     da plataforma. Nenhum volta: nem ao código, nem às escadas, nem ao banco. */
  it('o topo de antes não existe mais em lugar nenhum', () => {
    const codigos = ['requisitos_192', 'licoes_110', 'modulos_45', 'laboratorios_28', 'semerro_90', 'tokens_40', 'xp_12000'];
    const banco = catalogoSemeado();
    for (const c of codigos) {
      expect(INSIGNIAS.some(i => i.code === c), c).toBe(false);
      expect(ESCADAS.some(e => e.degraus.some(d => d.code === c)), c).toBe(false);
      expect(banco.has(c), c).toBe(false);
    }
    expect(insigniasConquistadas(enorme()).filter(c => codigos.includes(c))).toEqual([]);
  });
});
