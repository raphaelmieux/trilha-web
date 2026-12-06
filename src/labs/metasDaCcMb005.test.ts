import { describe, it, expect } from 'vitest';
import {
  LICOES_DE_APP, METAS_DA_CC_MB005, projetoDaLicao, referenciaDaLicao, abridor, definicaoNoFlutter,
  type LicaoDeAppDaCcMb005,
} from './metasDaCcMb005';
import { ETAPAS_DO_APP, projetoFlutterDaEtapa, MAIN_FLUTTER } from './saidasDoClubeFlutter';
import { compilarFlutter } from './appFlutter';
import type { PlataformaMobile } from './appDoProjeto';

/*
  As travas dos laboratórios de aplicativo da CC-MB005: nenhuma tarefa abre
  verde, a referência de cada lição fecha todas, e a referência de uma é a
  partida da seguinte. A plataforma entra como parâmetro: as tarefas são as
  mesmas nas três, e o que muda é o simulador que as responde.
*/

const PLATAFORMAS: PlataformaMobile[] = ['flutter', 'android', 'ios'];

describe.each(PLATAFORMAS)('os laboratórios da CC-MB005 em %s', plataforma => {
  it.each(LICOES_DE_APP)('%s: nenhuma tarefa abre verde', licao => {
    const p = projetoDaLicao(plataforma, licao);
    const abrir = abridor(plataforma, p.arquivos, p.variante);
    const verdes = METAS_DA_CC_MB005[licao].filter(m => m.feita(abrir)).map(m => m.id);
    expect(verdes).toEqual([]);
  });

  it.each(LICOES_DE_APP)('%s: a referência fecha todas as tarefas', licao => {
    const p = projetoDaLicao(plataforma, licao);
    const ref = { ...p.arquivos, ...referenciaDaLicao(plataforma, licao) };
    const abrir = abridor(plataforma, ref, p.variante);
    const vermelhas = METAS_DA_CC_MB005[licao].filter(m => !m.feita(abrir)).map(m => `${m.id}: ${m.motivo?.(abrir) ?? ''}`);
    expect(vermelhas).toEqual([]);
  });

  it('toda tarefa tem passo a passo na plataforma', () => {
    for (const licao of LICOES_DE_APP) {
      for (const m of METAS_DA_CC_MB005[licao]) expect(m.passos[plataforma].length, `${licao}/${m.id}`).toBeGreaterThan(0);
    }
  });
});

describe('o aplicativo em Flutter', () => {
  it.each(ETAPAS_DO_APP)('a etapa %s compila', etapa => {
    const c = compilarFlutter(projetoFlutterDaEtapa(etapa));
    expect(c.erro).toBeNull();
  });

  it('a referência de uma lição é a partida da seguinte', () => {
    for (let i = 0; i + 1 < LICOES_DE_APP.length; i++) {
      const a: LicaoDeAppDaCcMb005 = LICOES_DE_APP[i];
      const b: LicaoDeAppDaCcMb005 = LICOES_DE_APP[i + 1];
      if (a === 'telas') continue; /* a anotação na memória é a armadilha que o disco conserta: entra entre as duas */
      expect(projetoDaLicao('flutter', b).arquivos[MAIN_FLUTTER]).toBe(referenciaDaLicao('flutter', a)[MAIN_FLUTTER]);
    }
  });

  it('a lição vem no formato do laboratório de Flutter', () => {
    const d = definicaoNoFlutter('telas');
    expect(d.metas.map(m => m.id)).toEqual(METAS_DA_CC_MB005.telas.map(m => m.id));
    expect(d.editaveis).toContain(MAIN_FLUTTER);
  });
});
