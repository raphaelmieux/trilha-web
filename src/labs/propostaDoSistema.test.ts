import { describe, it, expect } from 'vitest';
import {
  APRESENTACAO_DO_SISTEMA_DE_REFERENCIA, HOJE_DA_PROPOSTA_DO_SISTEMA, PROPOSTA_DO_SISTEMA_DE_REFERENCIA,
  comandosDaMedicao, contextoDoCadernoDaCcSi005, enviarPropostaDoSistema, faltasDaPropostaDoSistema, leituraExplicada,
  metasDoCadernoDaCcSi005, type ContextoDoCadernoDaCcSi005, type LicaoDoCadernoDaCcSi005,
} from './propostaDoSistema';
import { HOJE_DO_SISTEMA, commitsDoSistema } from './repositorioDoSistema';
import type { LinguagemDoSistema } from './buscaDoSistema';

/*
  O caderno da CC-SI005: a proposta e a apresentação. Nenhuma tarefa abre
  verde, a referência fecha todas, e cada caminho errado fica vermelho — a
  linguagem cuja vereda não foi feita, "é a linguagem que eu sei" como
  justificativa, programar antes de aprovar, a tabela pronta no lugar da
  medição, e o executável de depuração na apresentação.
*/

const feitas = (licao: LicaoDoCadernoDaCcSi005, c: ContextoDoCadernoDaCcSi005) =>
  metasDoCadernoDaCcSi005(licao).filter(m => m.feita(c)).map(m => m.id);
const todas = (licao: LicaoDoCadernoDaCcSi005) => metasDoCadernoDaCcSi005(licao).map(m => m.id);

const aprovada = (liberadas: LinguagemDoSistema[] = ['go'], p = PROPOSTA_DO_SISTEMA_DE_REFERENCIA) => {
  const c = contextoDoCadernoDaCcSi005(liberadas);
  return { ...c, proposta: enviarPropostaDoSistema(p, liberadas, HOJE_DA_PROPOSTA_DO_SISTEMA) };
};

const apresentada = (): ContextoDoCadernoDaCcSi005 => ({ ...contextoDoCadernoDaCcSi005(), ...APRESENTACAO_DO_SISTEMA_DE_REFERENCIA });

describe('a proposta', () => {
  it('nenhuma tarefa abre verde', () => {
    expect(feitas('proposta', contextoDoCadernoDaCcSi005())).toEqual([]);
  });

  it('a referência é aprovada e fecha a lição', () => {
    const c = aprovada();
    expect(c.proposta.devolvida).toBeNull();
    expect(c.proposta.aprovadaEm).toBe(HOJE_DA_PROPOSTA_DO_SISTEMA);
    expect(feitas('proposta', c)).toEqual(todas('proposta'));
  });

  it('a linguagem cuja vereda não foi feita volta, com o nome da vereda', () => {
    const c = aprovada(['rust']);
    expect(c.proposta.aprovadaEm).toBeNull();
    expect(c.proposta.devolvida).toContain('CC-SI003');
    expect(feitas('proposta', c)).not.toContain('linguagem');
  });

  it('"é a linguagem que eu sei" não justifica uma linguagem de sistema, nem junto de outra razão', () => {
    const p = { ...PROPOSTA_DO_SISTEMA_DE_REFERENCIA, motivos: ['conhecida', 'desempenho'] as const };
    const faltas = faltasDaPropostaDoSistema({ ...p, motivos: [...p.motivos] }, ['go']).join(' ');
    expect(faltas).toMatch(/não por que o problema pede/);
    expect(feitas('proposta', { ...contextoDoCadernoDaCcSi005(['go']), proposta: { ...p, motivos: [...p.motivos] } })).not.toContain('justificativa');
  });

  it('a justificativa que não fala da razão marcada volta', () => {
    const p = { ...PROPOSTA_DO_SISTEMA_DE_REFERENCIA, motivos: ['hardware' as const] };
    expect(faltasDaPropostaDoSistema(p, ['go']).join(' ')).toMatch(/explicar/);
  });

  it('programar antes de aprovar não fecha a aprovação, mesmo aprovando depois', () => {
    const c = { ...contextoDoCadernoDaCcSi005(['go']), comecouAntes: true };
    const depois = { ...c, proposta: enviarPropostaDoSistema(PROPOSTA_DO_SISTEMA_DE_REFERENCIA, ['go'], HOJE_DA_PROPOSTA_DO_SISTEMA) };
    expect(feitas('proposta', depois)).not.toContain('aprovada-antes');
  });

  it('a aprovação é véspera do primeiro commit, e a lição das versões vem depois do último', () => {
    for (const l of ['cpp', 'go', 'rust'] as const) {
      const commits = commitsDoSistema(l);
      expect(HOJE_DA_PROPOSTA_DO_SISTEMA < commits[0].data!).toBe(true);
      expect(commits[commits.length - 1].data! < HOJE_DO_SISTEMA).toBe(true);
    }
  });
});

describe('a apresentação', () => {
  it('nenhuma tarefa abre verde', () => {
    expect(feitas('apresentacao', contextoDoCadernoDaCcSi005())).toEqual([]);
  });

  it('a referência fecha a lição', () => {
    expect(feitas('apresentacao', apresentada())).toEqual(todas('apresentacao'));
  });

  it('um roteiro de dezesseis minutos, ou com a medição espremida, não cabe', () => {
    expect(feitas('apresentacao', { ...apresentada(), roteiro: { problema: 3, demonstracao: 5, medicao: 5, perguntas: 3 } })).not.toContain('cabe-em-quinze');
    expect(feitas('apresentacao', { ...apresentada(), roteiro: { problema: 4, demonstracao: 8, medicao: 1, perguntas: 2 } })).not.toContain('cabe-em-quinze');
  });

  it('a tabela pronta, a captura e a versão de depuração não são a medição rodando', () => {
    for (const x of ['tabela', 'captura', 'depuracao'] as const) {
      expect(feitas('apresentacao', { ...apresentada(), comoMostrar: x }), x).not.toContain('medicao-ao-vivo');
    }
  });

  it('os comandos precisam do otimizado, do Python e do mesmo arquivo', () => {
    expect(comandosDaMedicao('go run .\npython busca.py --arquivo fichas.csv')).toMatch(/otimizada/);
    expect(comandosDaMedicao('cargo build --release\n./target/release/busca --arquivo fichas.csv')).toMatch(/Python/);
    expect(comandosDaMedicao('g++ -Wall -g -O2 -o busca busca.cpp\n./busca --arquivo fichas.csv\npython busca.py --arquivo grande.csv')).toMatch(/mesmo arquivo/);
    expect(comandosDaMedicao(APRESENTACAO_DO_SISTEMA_DE_REFERENCIA.comandos)).toBeNull();
  });

  it('o número sem o porquê não é leitura', () => {
    expect(leituraExplicada('A versão em Go foi vinte vezes mais rápida e ocupou menos memória do que a outra versão da busca.')).toBe(false);
    expect(leituraExplicada(APRESENTACAO_DO_SISTEMA_DE_REFERENCIA.leitura)).toBe(true);
  });
});
