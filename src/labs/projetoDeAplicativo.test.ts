import { describe, it, expect } from 'vitest';
import {
  PROPOSTA_DAS_SAIDAS, HOJE_DA_PROPOSTA_DAS_SAIDAS, DIFICULDADE_EM_BRANCO, NO_APARELHO,
  contextoDoCadernoDaCcMb005, enviarProposta, faltasDaProposta, metasDoCadernoDaCcMb005, permissoesNecessarias,
  telasQueRecebem, type ContextoDoCadernoDaCcMb005, type LicaoDoCadernoDaCcMb005,
} from './projetoDeAplicativo';

/*
  O caderno da CC-MB005: a proposta e o teste de uso com a apresentação.
  Nenhuma tarefa abre feita, a referência fecha todas, e cada caminho errado
  — começar antes, a tela que recebe de ninguém, a permissão sem motivo, quem
  ajudou testando, a mesma dificuldade três vezes, o vídeo no lugar do
  aparelho — deixa a tarefa dele vermelha.
*/

const feitas = (licao: LicaoDoCadernoDaCcMb005, c: ContextoDoCadernoDaCcMb005) =>
  metasDoCadernoDaCcMb005(licao).filter(m => m.feita(c)).map(m => m.id);

const aprovada = () => enviarProposta(PROPOSTA_DAS_SAIDAS, HOJE_DA_PROPOSTA_DAS_SAIDAS);

const TESTE_PRONTO: ContextoDoCadernoDaCcMb005 = {
  ...contextoDoCadernoDaCcMb005(),
  testador: 'de-fora',
  conducao: 'tarefa',
  dificuldades: [
    { onde: 'Feriado', tentou: 'guardar a anotação do acampamento de Tiradentes', aconteceu: 'não achou o botão Salvar embaixo do teclado', mudou: 'o botão Salvar subiu para o alto da tela' },
    { onde: 'Feriados', tentou: 'abrir a lista no ônibus sem internet', aconteceu: 'ficou olhando o indicador girando sem saber o que fazer', mudou: 'a tela passou a avisar e mostrar Tentar de novo' },
    { onde: 'Anotações', tentou: 'voltar para o feriado que tinha anotado', aconteceu: 'tocou na anotação e nada aconteceu na tela', mudou: 'tocar na anotação passou a abrir o feriado dela' },
  ],
  roteiro: { problema: 2, aparelho: 8, teste: 3, perguntas: 2 },
  noAparelho: NO_APARELHO.map(x => x.id),
  aparelho: 'fisico',
};

describe('a proposta do aplicativo', () => {
  it('nenhuma tarefa abre feita', () => {
    expect(feitas('proposta', contextoDoCadernoDaCcMb005())).toEqual([]);
  });

  it('a proposta das Saídas volta aprovada, e com ela toda tarefa fecha', () => {
    expect(faltasDaProposta(PROPOSTA_DAS_SAIDAS)).toEqual([]);
    const c = { ...contextoDoCadernoDaCcMb005(), proposta: aprovada() };
    expect(feitas('proposta', c)).toEqual(metasDoCadernoDaCcMb005('proposta').map(m => m.id));
  });

  it('começar a programar antes da aprovação deixa a última tarefa vermelha', () => {
    const c = { ...contextoDoCadernoDaCcMb005(), proposta: aprovada(), comecouAntes: true };
    expect(feitas('proposta', c)).not.toContain('aprovada-antes');
  });

  it('a tela que diz receber, mas a que nenhuma seta chega, recebe de ninguém', () => {
    const telas = PROPOSTA_DAS_SAIDAS.telas.map(t => (t.id === 't1' ? { ...t, leva: ['t3', 't4'] } : t));
    expect(telasQueRecebem({ ...PROPOSTA_DAS_SAIDAS, telas })).toEqual([]);
  });

  it('o recurso e os dados de fora dizem quais permissões faltam, e a do sensor é nenhuma', () => {
    expect(permissoesNecessarias(PROPOSTA_DAS_SAIDAS)).toEqual(['internet', 'notificacao']);
    expect(permissoesNecessarias({ ...PROPOSTA_DAS_SAIDAS, recurso: 'sensor' })).toEqual(['internet']);
    const semInternet = { ...PROPOSTA_DAS_SAIDAS, permissoes: PROPOSTA_DAS_SAIDAS.permissoes.filter(p => p.id !== 'internet') };
    expect(faltasDaProposta(semInternet).join(' ')).toMatch(/Faltam permissões na relação: Internet/);
  });

  it('a permissão sem motivo, ou sem tela, devolve a proposta', () => {
    const semMotivo = { ...PROPOSTA_DAS_SAIDAS, permissoes: [...PROPOSTA_DAS_SAIDAS.permissoes, { id: 'camera' as const, tela: 't2', justificativa: 'foto' }] };
    expect(enviarProposta(semMotivo, HOJE_DA_PROPOSTA_DAS_SAIDAS).aprovadaEm).toBeNull();
    const semTela = { ...PROPOSTA_DAS_SAIDAS, permissoes: PROPOSTA_DAS_SAIDAS.permissoes.map(p => ({ ...p, tela: 'nenhuma' })) };
    expect(faltasDaProposta(semTela).join(' ')).toMatch(/em que tela/);
  });

  it('três telas não bastam: o requisito 3.1 pede quatro', () => {
    const tres = { ...PROPOSTA_DAS_SAIDAS, telas: PROPOSTA_DAS_SAIDAS.telas.slice(0, 3) };
    expect(faltasDaProposta(tres).join(' ')).toMatch(/pelo menos 4 telas/);
  });
});

describe('o teste de uso e a apresentação', () => {
  it('nenhuma tarefa abre feita', () => {
    expect(feitas('teste', contextoDoCadernoDaCcMb005())).toEqual([]);
  });

  it('o teste bem feito fecha toda tarefa', () => {
    expect(feitas('teste', TESTE_PRONTO)).toEqual(metasDoCadernoDaCcMb005('teste').map(m => m.id));
  });

  it('quem ajudou a programar, ou quem vai dizendo onde tocar, não fecha a primeira tarefa', () => {
    expect(feitas('teste', { ...TESTE_PRONTO, testador: 'colega' })).not.toContain('quem-testa');
    expect(feitas('teste', { ...TESTE_PRONTO, conducao: 'ajudar' })).not.toContain('quem-testa');
  });

  it('a mesma dificuldade três vezes conta uma', () => {
    const d = TESTE_PRONTO.dificuldades[0];
    expect(feitas('teste', { ...TESTE_PRONTO, dificuldades: [d, d, d] })).not.toContain('tres-dificuldades');
  });

  it('dificuldade anotada sem o que mudou deixa a mudança vermelha', () => {
    const ds = TESTE_PRONTO.dificuldades.map((d, i) => (i === 2 ? { ...d, mudou: '' } : d));
    expect(feitas('teste', { ...TESTE_PRONTO, dificuldades: ds })).not.toContain('o-que-mudou');
    expect(feitas('teste', { ...TESTE_PRONTO, dificuldades: [DIFICULDADE_EM_BRANCO, DIFICULDADE_EM_BRANCO, DIFICULDADE_EM_BRANCO] })).not.toContain('o-que-mudou');
  });

  it('o vídeo no lugar do aparelho, ou dezesseis minutos, não fecham a apresentação', () => {
    expect(feitas('teste', { ...TESTE_PRONTO, aparelho: 'video' })).not.toContain('aparelho-fisico');
    expect(feitas('teste', { ...TESTE_PRONTO, roteiro: { ...TESTE_PRONTO.roteiro, perguntas: 3 } })).not.toContain('cabe-em-quinze');
    expect(feitas('teste', { ...TESTE_PRONTO, roteiro: { problema: 2, aparelho: 3, teste: 8 } })).not.toContain('cabe-em-quinze');
  });
});
