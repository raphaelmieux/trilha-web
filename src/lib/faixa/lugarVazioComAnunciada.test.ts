import { describe, it, expect, vi } from 'vitest';
import { explicarLugarVazio } from './lugarVazio';
import { gruposDaFaixa } from './catalogoDaFaixa';
import { empacotarFaixa } from './empacotarFaixa';

/*
  O lugar vazio de uma trilha anunciada, e dos laboratórios que ela prevê.

  Com a HM090 aberta, a Faixa de verdade não tem mais anunciada nenhuma, e
  estes testes, que a procuravam lá, achariam nada e não confeririam coisa
  alguma. A regra continua valendo — trilha nova que entrar anunciada passa
  por ela —, então o arquivo recria o dia antes da abertura: a HM090 volta a
  vir `emConstrucao`, e o resto da plataforma lê o registro assim.
*/
vi.mock('../../curriculum/hm090', async importOriginal => {
  const real = await importOriginal<typeof import('../../curriculum/hm090')>();
  return { ...real, hm090: { ...real.hm090, emConstrucao: true } };
});

const faixa = empacotarFaixa(gruposDaFaixa());
const nada = new Set<string>();

describe('o lugar vazio do que ainda está sendo escrito', () => {
  it('a anunciada não leva a lugar nenhum, e diz que está sendo escrita', () => {
    const anunciada = faixa.pecas.find(p => p.material === 'patch' && p.emBreve);
    expect(anunciada?.token, 'a HM090 não veio anunciada: a troca do registro não pegou').toBe('HM090');
    const l = explicarLugarVazio(anunciada!, nada);
    expect(l.emBreve).toBe(true);
    expect(l.caminho).toBeUndefined();
    expect(l.como).toContain('ainda está sendo escrita');
  });

  it('o laboratório previsto diz que a lição ainda está sendo escrita', () => {
    const previstos = faixa.pecas.filter(p => p.id.startsWith('previsto:HM090:'));
    expect(previstos.length, 'a HM090 anunciada reserva os sete laboratórios dela').toBe(7);
    const l = explicarLugarVazio(previstos[0], nada);
    expect(l.emBreve).toBe(true);
    expect(l.caminho).toBeUndefined();
  });
});
