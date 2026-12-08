import { describe, it, expect } from 'vitest';
import { rodarTestes, parteDoTeste, PASTA_DA_SOLUCAO } from './xunitSimulado';
import { normalizarTeste, rodarTestesDeVerdade, USINGS_DO_MODELO_DE_TESTES, type ResultadoDoTeste } from './xunitDeVerdade';
import { CONFIGURACAO_DO_MODELO } from './aspnetSimulado';
import { dotnetDisponivel } from './csharpDeVerdade';
import { CASOS_DE_TESTE, type CasoDeTeste } from './casosDoXunit';

/*
  O `dotnet test` da CC-BE002 conferido duas vezes, como o servidor: cada
  caso roda aqui e no .NET 8 de verdade (no CI), e o que sai — os erros de
  compilação e o terminal dos testes — tem de ser o que `casosDoXunit.ts`
  diz. A ordem dos testes fica de fora da comparação, de propósito: a do
  xUnit é a de um hash do nome, e a daqui é a do arquivo.
*/

function pastaDo(c: CasoDeTeste): Record<string, string> {
  const pasta: Record<string, string> = { ...USINGS_DO_MODELO_DE_TESTES };
  for (const [k, v] of Object.entries(CONFIGURACAO_DO_MODELO)) pasta[`Clube/${k}`] = v;
  return { ...pasta, ...c.arquivos };
}

function noSimulador(c: CasoDeTeste): ResultadoDoTeste {
  const r = rodarTestes(pastaDo(c));
  return {
    erros: [...r.erros].sort(), avisos: [...r.avisos].sort(),
    terminal: r.compilou ? normalizarTeste(parteDoTeste(r.terminal), PASTA_DA_SOLUCAO) : '',
  };
}

function esperado(c: CasoDeTeste): ResultadoDoTeste {
  return { erros: c.esperado.erros ?? [], avisos: c.esperado.avisos ?? [], terminal: c.esperado.terminal ?? '' };
}

const fonte = (testes: string) => ({
  ...USINGS_DO_MODELO_DE_TESTES,
  'Clube/Program.cs': 'var app = WebApplication.Create();\napp.Run();\n',
  'Clube/Conta.cs': 'namespace Clube;\n\npublic class Conta\n{\n    public decimal Saldo { get; private set; }\n    public void Depositar(decimal v) => Saldo += v;\n}\n',
  'Clube.Testes/ContaTestes.cs': `using Clube;\n\nnamespace Clube.Testes;\n\npublic class ContaTestes\n{\n${testes}\n}\n`,
});

describe('o dotnet test simulado escreve o que o dotnet test escreve', () => {
  it('tem casos', () => {
    expect(CASOS_DE_TESTE.length).toBeGreaterThanOrEqual(8);
  });

  it.each(CASOS_DE_TESTE.map(c => [c.nome, c] as const))('%s', (_, c) => {
    expect(noSimulador(c)).toEqual(esperado(c));
  });

  it('cada teste roda num objeto novo: o que um muda, o seguinte não vê', () => {
    const r = rodarTestes(fonte('    private readonly Conta _conta = new();\n    [Fact] public void A() { _conta.Depositar(5); Assert.Equal(5, _conta.Saldo); }\n    [Fact] public void B() { _conta.Depositar(5); Assert.Equal(5, _conta.Saldo); }'));
    expect(r.testes.map(t => t.estado)).toEqual(['aprovado', 'aprovado']);
  });

  it('o terminal mostra os testes na ordem do arquivo', () => {
    const r = rodarTestes(fonte('    [Fact] public void Zebra() => Assert.True(false);\n    [Fact] public void Abelha() => Assert.True(false);'));
    expect(r.testes.map(t => t.metodo)).toEqual(['Zebra', 'Abelha']);
    expect(r.terminal.indexOf('ContaTestes.Zebra [FAIL]')).toBeLessThan(r.terminal.indexOf('ContaTestes.Abelha [FAIL]'));
  });

  it('o método sem [Fact] não é teste, e a classe que não é pública não tem testes', () => {
    const r = rodarTestes({
      ...fonte('    public void Ajudante() { }\n    [Fact] public void Vale() { }'),
      'Clube.Testes/Escondida.cs': 'namespace Clube.Testes;\n\nclass Escondida\n{\n    [Fact] public void NaoAparece() { }\n}\n',
    });
    expect(r.testes.map(t => t.metodo)).toEqual(['Vale']);
  });

  it('sem nenhum [Fact] o terminal diz que não achou teste, e não mostra resumo', () => {
    const r = rodarTestes(fonte('    public void NaoEhTeste() { }'));
    expect(r.terminal).toContain('Não há nenhum teste disponível');
    expect(r.terminal).not.toContain('Total:');
  });
});

describe('o dotnet test de verdade escreve o que os casos dizem', () => {
  it.skipIf(!dotnetDisponivel())('em cada caso', async () => {
    const reais = await rodarTestesDeVerdade(CASOS_DE_TESTE);
    const diferentes = CASOS_DE_TESTE.flatMap((c, i) => {
      const r = { ...reais[i], erros: [...reais[i].erros].sort(), avisos: [...reais[i].avisos].sort() };
      return JSON.stringify(r) === JSON.stringify(esperado(c)) ? [] : [`${c.nome}:\n  real: ${JSON.stringify(r)}\n  caso: ${JSON.stringify(esperado(c))}`];
    });
    expect(diferentes, diferentes.join('\n')).toEqual([]);
  }, 1_200_000);
});
