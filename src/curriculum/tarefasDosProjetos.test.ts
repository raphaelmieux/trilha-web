import { describe, it, expect } from 'vitest';
import { TAREFAS_DAS_LICOES as DA_IMPLANTACAO } from './implantacao';
import { TAREFAS_DAS_LICOES as DO_SERVIDOR } from './projetoDeServidor';
import { TAREFAS_DAS_LICOES as DO_SISTEMA } from './projetoDeSistema';
import { TAREFAS_DO_INSTALAVEL, TAREFAS_DAS_VERSOES } from './projetoMobile';
import { verificacoesDaImplantacao } from '../labs/metasDaCcIe003';
import { verificacoesDaLicao } from '../labs/metasDaCcBe006';
import { verificacoesDoProjetoDeSistema } from '../labs/metasDaCcSi005';
import { VERIFICACOES_DAS_VERSOES } from '../labs/metasDaCcMb005';
import { METAS_DO_INSTALAVEL } from '../labs/instalavelDoApp';
import { VEREDAS } from './veredas';

/*
  As tarefas dos quatro projetos são escritas no currículo, e não calculadas
  das metas: as metas importam os motores das linguagens, e o currículo é lido
  pela tela de entrar. Duas cópias divergem no primeiro ajuste, e aqui a
  divergência é calada dos dois lados — uma tarefa que a lição não lista não
  aparece na tela, e uma que ela lista sem meta nunca fecha. Esta trava é o
  que as mantém iguais.
*/
describe('as tarefas escritas dos projetos', () => {
  it('a CC-IE003 lista o que as metas dela dão', () => {
    for (const [licao, ids] of Object.entries(DA_IMPLANTACAO)) {
      expect(ids, licao).toEqual(verificacoesDaImplantacao(licao as keyof typeof DA_IMPLANTACAO));
    }
  });

  it('a CC-BE006 lista o que as metas dela dão', () => {
    for (const [licao, ids] of Object.entries(DO_SERVIDOR)) {
      expect(ids, licao).toEqual(verificacoesDaLicao(licao as keyof typeof DO_SERVIDOR));
    }
  });

  it('a CC-SI005 lista o que as metas dela dão', () => {
    for (const [licao, ids] of Object.entries(DO_SISTEMA)) {
      expect(ids, licao).toEqual(verificacoesDoProjetoDeSistema(licao as keyof typeof DO_SISTEMA));
    }
  });

  it('a CC-MB005 lista o que o instalável e o repositório dão', () => {
    expect(TAREFAS_DO_INSTALAVEL).toEqual(METAS_DO_INSTALAVEL.map(m => m.id));
    expect(TAREFAS_DAS_VERSOES).toEqual(VERIFICACOES_DAS_VERSOES);
  });

  it('nenhuma lista está vazia, e o registro usa as listas daqui', () => {
    const todas = [...Object.values(DA_IMPLANTACAO), ...Object.values(DO_SERVIDOR), ...Object.values(DO_SISTEMA), TAREFAS_DO_INSTALAVEL, TAREFAS_DAS_VERSOES];
    expect(todas.length).toBeGreaterThanOrEqual(29);
    for (const ids of todas) expect(ids.length).toBeGreaterThan(0);
    const usadas = VEREDAS.flatMap(v => v.modulos.flatMap(m => m.licoes))
      .flatMap(l => ('verificacoes' in l ? [l.verificacoes] : []));
    for (const ids of todas) expect(usadas).toContain(ids);
  });
});
