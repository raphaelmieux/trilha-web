import { describe, it, expect } from 'vitest';
import { programaDaEtapa, ETAPAS_DO_SISTEMA, type EtapaDoSistema, type LinguagemDoSistema } from './buscaDoSistema';
import {
  METAS_DO_SISTEMA, LICOES_DE_CONSTRUCAO_DO_SISTEMA, conferirSistema, fontesDoPrograma, REGISTRO_VAZIO, DADOS_DO_SISTEMA,
  CENARIOS_DO_SISTEMA, razaoDoCrescimento, type ContextoDoSistema, type LicaoDoSistema,
} from './projetoDeSistema';
import { RODAR_NO_SIMULADOR } from './sistemaNoSimulador';

/*
 * As tarefas da CC-SI005 nas três linguagens: o programa de onde cada lição
 * parte não fecha nenhuma, e o que ela deixa pronto fecha todas. As duas
 * pontas rodam no simulador; `referenciasDaCcSi005.test.ts` confere que o
 * g++, o Go e o cargo de verdade escrevem o mesmo.
 */

const LINGUAGENS: LinguagemDoSistema[] = ['cpp', 'go', 'rust'];

/** O texto do ESTRUTURA.md da referência: diz o que é, por que, e o que se mediu. */
export const ESTRUTURA_DE_REFERENCIA = `# A estrutura da busca

As fichas ficam numa tabela de dispersão com 1024 baldes. Cada balde guarda as
posições das fichas cujo nome cai nele pela conta da dispersão, a do djb2 em 32
bits. Procurar um nome é fazer a conta uma vez e olhar só o balde dele, e não a
lista inteira.

Escolhi a tabela porque a busca é sempre pelo nome exato: não preciso das fichas
em ordem, só de achar depressa. Antes, com a lista, as 200 consultas no arquivo
grande demoravam 4 vezes mais que no pequeno; com a tabela, quase o mesmo.
`;

const partidaDe = (licao: LicaoDoSistema): EtapaDoSistema => ETAPAS_DO_SISTEMA[ETAPAS_DO_SISTEMA.indexOf(licao) - 1];

function contexto(l: LinguagemDoSistema, etapa: EtapaDoSistema, licao: LicaoDoSistema, comoReferencia: boolean): ContextoDoSistema {
  const arquivos: Record<string, string> = { ...programaDaEtapa(l, etapa) };
  if (comoReferencia && ETAPAS_DO_SISTEMA.indexOf(etapa) >= ETAPAS_DO_SISTEMA.indexOf('estrutura')) arquivos['ESTRUTURA.md'] = ESTRUTURA_DE_REFERENCIA;
  const fontes = fontesDoPrograma(arquivos);
  return {
    linguagem: l,
    arquivos,
    execucoes: conferirSistema(licao, arquivos, RODAR_NO_SIMULADOR[l]),
    registro: comoReferencia ? { construiu: fontes, diagnostico: { fontes, limpo: true } } : REGISTRO_VAZIO,
  };
}

describe.each(LINGUAGENS)('as tarefas da CC-SI005 em %s', l => {
  for (const licao of LICOES_DE_CONSTRUCAO_DO_SISTEMA) {
    describe(licao, () => {
      it('o programa de partida não fecha nenhuma tarefa', () => {
        const ctx = contexto(l, partidaDe(licao), licao, false);
        const feitas = METAS_DO_SISTEMA[licao].filter(m => m.feita(ctx)).map(m => m.id);
        expect(feitas).toEqual([]);
      }, 120000);

      it('a referência fecha todas', () => {
        const ctx = contexto(l, licao, licao, true);
        const faltam = METAS_DO_SISTEMA[licao].filter(m => !m.feita(ctx)).map(m => `${m.id}: ${m.motivo?.(ctx)}`);
        expect(faltam).toEqual([]);
      }, 120000);
    });
  }

  it('toda tarefa tem passo a passo nesta linguagem', () => {
    for (const licao of LICOES_DE_CONSTRUCAO_DO_SISTEMA) for (const m of METAS_DO_SISTEMA[licao]) expect(m.passos[l].length, `${licao}/${m.id}`).toBeGreaterThan(0);
  });
});

describe('as armadilhas acontecem de verdade no simulador', () => {
  it('a lista que olha ficha por ficha demora quatro vezes mais no arquivo grande', () => {
    for (const l of LINGUAGENS) {
      const antes = contexto(l, 'erros', 'estrutura', false);
      const depois = contexto(l, 'estrutura', 'estrutura', true);
      expect(razaoDoCrescimento(antes)!, l).toBeGreaterThan(3);
      expect(razaoDoCrescimento(depois)!, l).toBeLessThan(2);
    }
  }, 300000);

  it('a mesma saída nas três, menos a linha da memória do Go', () => {
    const c = CENARIOS_DO_SISTEMA.consultas;
    const saidas = LINGUAGENS.map(l => RODAR_NO_SIMULADOR[l](programaDaEtapa(l, 'vazamentos'), c, DADOS_DO_SISTEMA).saida
      .split('\n').filter(x => !x.startsWith('memória')).join('\n').replace(/\d+ µs/g, 'N µs'));
    expect(saidas[1]).toBe(saidas[0]);
    expect(saidas[2]).toBe(saidas[0]);
  }, 120000);
});
