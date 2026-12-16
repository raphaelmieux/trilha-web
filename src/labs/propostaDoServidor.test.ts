import { describe, it, expect } from 'vitest';
import {
  APRESENTACAO_DE_REFERENCIA, HOJE_DA_PROPOSTA_DO_SERVIDOR, PROPOSTA_DE_REFERENCIA, contextoDoCadernoDaCcBe006,
  enviarProposta, faltasDaProposta, metasDoCadernoDaCcBe006, reacaoExplicada,
  type ContextoDoCadernoDaCcBe006, type LicaoDoCadernoDaCcBe006, type ModalidadeDoServidor,
} from './propostaDoServidor';
import { HOJE_DO_PROJETO_DE_SERVIDOR, commitsDoProjetoDeServidor } from './repositorioDoServidor';

/*
  O caderno da CC-BE006: a proposta e a apresentação.

  Nenhuma tarefa abre verde, a referência fecha todas, e cada caminho errado
  que a lição existe para mostrar fica vermelho — a modalidade cuja vereda
  não foi feita, a planilha digitada como origem, programar antes de aprovar,
  desligar o servidor como "falha", e a reação sem o log.
*/

const feitas = (licao: LicaoDoCadernoDaCcBe006, c: ContextoDoCadernoDaCcBe006) =>
  metasDoCadernoDaCcBe006(licao).filter(m => m.feita(c)).map(m => m.id);
const todas = (licao: LicaoDoCadernoDaCcBe006) => metasDoCadernoDaCcBe006(licao).map(m => m.id);

const aprovada = (modalidade: ModalidadeDoServidor, liberadas: ModalidadeDoServidor[] = [modalidade]) => {
  const c = contextoDoCadernoDaCcBe006(liberadas);
  return { ...c, proposta: enviarProposta(PROPOSTA_DE_REFERENCIA[modalidade], liberadas, HOJE_DA_PROPOSTA_DO_SERVIDOR) };
};

const apresentada = (): ContextoDoCadernoDaCcBe006 => ({ ...contextoDoCadernoDaCcBe006(), ...APRESENTACAO_DE_REFERENCIA });

describe('a proposta', () => {
  it('nenhuma tarefa abre verde', () => {
    expect(feitas('proposta', contextoDoCadernoDaCcBe006())).toEqual([]);
  });

  it.each(['servico', 'dados'] as const)('a referência de %s é aprovada e fecha a lição', m => {
    const c = aprovada(m);
    expect(c.proposta.devolvida).toBeNull();
    expect(c.proposta.aprovadaEm).toBe(HOJE_DA_PROPOSTA_DO_SERVIDOR);
    expect(feitas('proposta', c)).toEqual(todas('proposta'));
  });

  it('a modalidade cuja vereda não foi feita volta, com o nome das veredas que faltam', () => {
    const c = aprovada('servico', ['dados']);
    expect(c.proposta.aprovadaEm).toBeNull();
    expect(c.proposta.devolvida).toContain('CC-BE001');
    expect(feitas('proposta', c)).not.toContain('modalidade');
  });

  it('a planilha digitada à mão não é a origem de nenhuma modalidade', () => {
    for (const m of ['servico', 'dados'] as const) {
      const p = { ...PROPOSTA_DE_REFERENCIA[m], origem: 'digitada' as const };
      expect(faltasDaProposta(p, [m]).join(' ')).toContain('planilha');
      expect(feitas('proposta', { ...contextoDoCadernoDaCcBe006([m]), proposta: p })).not.toContain('origem-dos-dados');
    }
  });

  it('a origem de uma modalidade não serve à outra', () => {
    const p = { ...PROPOSTA_DE_REFERENCIA.dados, origem: 'quem-usa' as const };
    expect(faltasDaProposta(p, ['dados']).length).toBe(1);
    expect(feitas('proposta', { ...contextoDoCadernoDaCcBe006(['dados']), proposta: p })).not.toContain('origem-dos-dados');
  });

  it('"todo mundo" não é quem consome', () => {
    const p = { ...PROPOSTA_DE_REFERENCIA.servico, consumidor: 'todo mundo' };
    expect(feitas('proposta', { ...contextoDoCadernoDaCcBe006(), proposta: p })).not.toContain('problema-e-consumidor');
  });

  it('começar a programar antes da aprovação não se desfaz aprovando depois', () => {
    const c = { ...aprovada('dados'), comecouAntes: true };
    expect(feitas('proposta', c)).not.toContain('aprovada-antes');
  });

  it('a aprovação é véspera do primeiro commit da história, nas cinco linguagens', () => {
    for (const l of ['node', 'csharp', 'java', 'pandas', 'r'] as const) {
      expect(commitsDoProjetoDeServidor(l)[0].data! > HOJE_DA_PROPOSTA_DO_SERVIDOR).toBe(true);
    }
    expect(HOJE_DA_PROPOSTA_DO_SERVIDOR < HOJE_DO_PROJETO_DE_SERVIDOR).toBe(true);
  });
});

describe('a apresentação', () => {
  it('nenhuma tarefa abre verde', () => {
    expect(feitas('apresentacao', contextoDoCadernoDaCcBe006())).toEqual([]);
  });

  it('a referência fecha a lição', () => {
    expect(feitas('apresentacao', apresentada())).toEqual(todas('apresentacao'));
  });

  it('dezesseis minutos não cabem, e sem a falha o roteiro não está completo', () => {
    expect(feitas('apresentacao', { ...apresentada(), roteiro: { problema: 2, demonstracao: 8, falha: 4, perguntas: 2 } })).not.toContain('cabe-em-quinze');
    expect(feitas('apresentacao', { ...apresentada(), roteiro: { problema: 3, demonstracao: 10 } })).not.toContain('cabe-em-quinze');
  });

  it('a falha não pode levar mais tempo que o projeto funcionando', () => {
    expect(feitas('apresentacao', { ...apresentada(), roteiro: { problema: 2, demonstracao: 4, falha: 6 } })).not.toContain('cabe-em-quinze');
  });

  it('desligar o servidor e mostrar um vídeo não são falhas provocadas que o sistema trata', () => {
    for (const falha of ['desligar', 'video'] as const) {
      const v = feitas('apresentacao', { ...apresentada(), falha });
      expect(v).not.toContain('falha-provocada');
      expect(v).not.toContain('reacao-explicada');
    }
  });

  it('a reação sem o log, ou sem o que se viu, não está explicada', () => {
    expect(reacaoExplicada(APRESENTACAO_DE_REFERENCIA.reacao)).toBe(true);
    expect(reacaoExplicada('Quem usava recebeu o código 503 com a mensagem de que o serviço de fora não respondeu, e tudo continuou.')).toBe(false);
    expect(reacaoExplicada('A falha ficou registrada no log com a hora certinha e o nome do serviço que caiu naquele momento ali.')).toBe(false);
  });
});
