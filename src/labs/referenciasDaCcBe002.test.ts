import { describe, it, expect, beforeAll } from 'vitest';
import initSqlJs from 'sql.js';
import { LICOES_DA_CC_BE002, RODADAS_DE_CONSOLE, ROTEIROS_DE_SERVIDOR, rodar, servir, type LicaoDaCcBe002 } from './metasDaCcBe002';
import { REFERENCIAS_DA_CC_BE002 } from './referenciasDaCcBe002';
import { dotnetDisponivel, rodarNoDotnet } from './csharpDeVerdade';
import { normalizarCorpo, rodarNoAspNet } from './aspnetDeVerdade';
import { normalizarTeste, rodarTestesDeVerdade } from './xunitDeVerdade';
import { rodarTestes, parteDoTeste, PASTA_DA_SOLUCAO } from './xunitSimulado';
import { ehResposta } from './clienteHttp';
import type { MotorSqlJs } from './sqliteNoNode';

/*
  As referências da CC-BE002 rodadas no .NET de verdade (no CI), com o que as
  tarefas rodam no simulador: os mesmos programas, as mesmas entradas e os
  mesmos pedidos. Se os dois respondem diferente, a lição aprova um programa
  que no computador do clube faz outra coisa — ou recusa um que lá funciona.
*/

let sqlite: MotorSqlJs;
beforeAll(async () => { sqlite = (await initSqlJs()) as unknown as MotorSqlJs; });

const pastaDa = (l: LicaoDaCcBe002) => ({ ...LICOES_DA_CC_BE002[l].arquivos, ...REFERENCIAS_DA_CC_BE002[l] });

describe('as referências da CC-BE002 no .NET de verdade', () => {
  it.skipIf(!dotnetDisponivel())('os programas de console escrevem o que o simulador escreve', () => {
    const programas = (Object.entries(RODADAS_DE_CONSOLE) as [LicaoDaCcBe002, { programa?: string; entrada: string[] }[]][])
      .flatMap(([l, rodadas]) => rodadas.map(r => ({
        nome: `${l} ${r.programa ? '(outro programa)' : ''} ${JSON.stringify(r.entrada)}`,
        arquivos: { ...pastaDa(l), ...(r.programa ? { 'Program.cs': r.programa } : {}) },
        entrada: r.entrada,
      })));
    const reais = rodarNoDotnet(programas);
    const diferentes = programas.flatMap((p, i) => {
      const s = rodar(p.arquivos, p.entrada);
      const real = reais[i];
      const ok = real.erros.length === 0 && s.problemas.length === 0 && real.saida === s.saida && (real.excecao === null) === !s.caiu;
      return ok ? [] : [`${p.nome}\n  real: ${JSON.stringify(real)}\n  simulador: ${JSON.stringify({ saida: s.saida, erro: s.erro })}`];
    });
    expect(diferentes, diferentes.join('\n')).toEqual([]);
  }, 1_200_000);

  it.skipIf(!dotnetDisponivel())('os servidores respondem o que o simulador responde', async () => {
    const casos = (Object.entries(ROTEIROS_DE_SERVIDOR) as [LicaoDaCcBe002, string[][]][])
      .flatMap(([l, roteiros]) => roteiros.map(pedidos => ({ l, arquivos: pastaDa(l), pedidos })));
    const reais = await rodarNoAspNet(casos.map(c => ({ arquivos: c.arquivos, pedidos: c.pedidos })));
    const diferentes = casos.flatMap((c, i) => {
      const s = servir(c.arquivos, c.pedidos, sqlite).map(r => (r && ehResposta(r) ? { status: r.status, corpo: normalizarCorpo(r.corpo) } : null));
      const real = reais[i].respostas.map(r => ({ status: r.status, corpo: r.corpo }));
      return JSON.stringify(real) === JSON.stringify(s) && !reais[i].erros.length ? [] : [`${c.l} ${c.pedidos.join(' | ')}\n  real: ${JSON.stringify(real)} ${reais[i].erros.join(' ')}\n  simulador: ${JSON.stringify(s)}`];
    });
    expect(diferentes, diferentes.join('\n')).toEqual([]);
  }, 1_200_000);

  it.skipIf(!dotnetDisponivel())('os testes passam lá como passam aqui', async () => {
    const [real] = await rodarTestesDeVerdade([{ arquivos: pastaDa('testes') }]);
    const s = rodarTestes(pastaDa('testes'));
    expect(real.erros).toEqual([]);
    expect(real.terminal).toBe(normalizarTeste(parteDoTeste(s.terminal), PASTA_DA_SOLUCAO));
  }, 1_200_000);
});
