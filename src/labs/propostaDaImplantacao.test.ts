import { describe, it, expect } from 'vitest';
import {
  APRESENTACAO_DA_IMPLANTACAO_DE_REFERENCIA, DECISOES, HOJE_DA_PROPOSTA_DA_IMPLANTACAO, PLANO_DE_REFERENCIA,
  contextoDoCadernoDaCcIe003, enviarPlano, faltasDoPlano, metasDoCadernoDaCcIe003, problemaDaOrdem,
  type ContextoDoCadernoDaCcIe003, type LicaoDoCadernoDaCcIe003,
} from './propostaDaImplantacao';
import { AGORA_DA_CC_IE003 } from './computadorDaCcIe003';

/*
  O caderno da CC-IE003: o plano e a apresentação. Nenhuma tarefa abre
  verde, a referência fecha todas, e cada caminho errado fica vermelho — o
  banco junto do aplicativo, a senha no compose, o IP no lugar do nome, a
  cópia que fica no servidor, implantar antes de aprovar, parar os
  contêineres no lugar de derrubar, e a cópia devolvida antes de o banco
  subir.
*/

const feitas = (licao: LicaoDoCadernoDaCcIe003, c: ContextoDoCadernoDaCcIe003) =>
  metasDoCadernoDaCcIe003(licao).filter(m => m.feita(c)).map(m => m.id);
const todas = (licao: LicaoDoCadernoDaCcIe003) => metasDoCadernoDaCcIe003(licao).map(m => m.id);

const aprovado = (p = PLANO_DE_REFERENCIA): ContextoDoCadernoDaCcIe003 =>
  ({ ...contextoDoCadernoDaCcIe003(), plano: enviarPlano(p, HOJE_DA_PROPOSTA_DA_IMPLANTACAO) });

const apresentada = (): ContextoDoCadernoDaCcIe003 => ({ ...contextoDoCadernoDaCcIe003(), ...APRESENTACAO_DA_IMPLANTACAO_DE_REFERENCIA });

describe('o plano', () => {
  it('nenhuma tarefa abre verde', () => {
    expect(feitas('proposta', contextoDoCadernoDaCcIe003())).toEqual([]);
  });

  it('a referência é aprovada e fecha a lição', () => {
    const c = aprovado();
    expect(c.plano.devolvida).toBeNull();
    expect(c.plano.aprovadaEm).toBe(HOJE_DA_PROPOSTA_DA_IMPLANTACAO);
    expect(feitas('proposta', c)).toEqual(todas('proposta'));
  });

  it('toda decisão tem uma opção certa só, e as outras dizem o que custam', () => {
    for (const d of DECISOES) {
      expect(d.opcoes.filter(o => o.custo === null), d.id).toHaveLength(1);
      expect(d.opcoes.length, d.id).toBeGreaterThan(1);
    }
  });

  it('cada opção errada volta com o custo dela, e não fecha as decisões', () => {
    for (const d of DECISOES) {
      for (const o of d.opcoes.filter(x => x.custo !== null)) {
        const p = { ...PLANO_DE_REFERENCIA, decisoes: { ...PLANO_DE_REFERENCIA.decisoes, [d.id]: o.id } };
        const c = aprovado(p);
        expect(c.plano.aprovadaEm, `${d.id}:${o.id}`).toBeNull();
        expect(c.plano.devolvida, `${d.id}:${o.id}`).toContain(o.custo!);
        expect(feitas('proposta', c), `${d.id}:${o.id}`).not.toContain('decisoes');
      }
    }
  });

  it('a decisão que falta é nomeada', () => {
    const resto = { ...PLANO_DE_REFERENCIA.decisoes };
    delete resto.copia;
    expect(faltasDoPlano({ ...PLANO_DE_REFERENCIA, decisoes: resto }).join(' ')).toMatch(/a cópia dos dados/);
  });

  it('implantar antes de aprovar não fecha a aprovação, mesmo aprovando depois', () => {
    const c = { ...contextoDoCadernoDaCcIe003(), comecouAntes: true };
    const depois = { ...c, plano: enviarPlano(PLANO_DE_REFERENCIA, HOJE_DA_PROPOSTA_DA_IMPLANTACAO) };
    expect(feitas('proposta', depois)).not.toContain('aprovado-antes');
  });

  it('a aprovação vem antes de o mundo da implantação começar', () => {
    const inicio = new Date(AGORA_DA_CC_IE003 * 1000).toISOString().slice(0, 10);
    expect(HOJE_DA_PROPOSTA_DA_IMPLANTACAO < inicio).toBe(true);
  });
});

describe('a apresentação', () => {
  it('nenhuma tarefa abre verde', () => {
    expect(feitas('apresentacao', contextoDoCadernoDaCcIe003())).toEqual([]);
  });

  it('a referência fecha a lição', () => {
    expect(feitas('apresentacao', apresentada())).toEqual(todas('apresentacao'));
  });

  it('um roteiro de dezesseis minutos, ou com a restauração espremida, não cabe', () => {
    expect(feitas('apresentacao', { ...apresentada(), roteiro: { servico: 4, erro: 2, derrubar: 8, perguntas: 2 } })).not.toContain('cabe-em-quinze');
    expect(feitas('apresentacao', { ...apresentada(), roteiro: { servico: 5, erro: 4, derrubar: 4, perguntas: 2 } })).not.toContain('cabe-em-quinze');
  });

  it('parar os contêineres, o servidor reserva e o vídeo não derrubam o serviço', () => {
    for (const x of ['parar', 'reserva', 'video'] as const) {
      expect(feitas('apresentacao', { ...apresentada(), comoDerrubar: x }), x).not.toContain('derruba-de-verdade');
    }
  });

  it('a restauração fora de ordem diz o que está fora de lugar', () => {
    expect(problemaDaOrdem(APRESENTACAO_DA_IMPLANTACAO_DE_REFERENCIA.ordem)).toBeNull();
    const linhas = APRESENTACAO_DA_IMPLANTACAO_DE_REFERENCIA.ordem.split('\n');
    const trocar = (a: number, b: number) => { const l = [...linhas]; [l[a], l[b]] = [l[b], l[a]]; return l.join('\n'); };
    expect(problemaDaOrdem(trocar(3, 4))).toMatch(/\.env vem antes/);
    expect(problemaDaOrdem(trocar(4, 5))).toMatch(/banco estar de pé/);
    expect(problemaDaOrdem(linhas.filter((_, i) => i !== 6).join('\n'))).toMatch(/chave da esteira/);
    expect(feitas('apresentacao', { ...apresentada(), ordem: trocar(3, 4) })).not.toContain('ordem-da-restauracao');
  });
});
