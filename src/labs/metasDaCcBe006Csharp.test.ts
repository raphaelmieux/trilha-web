import { describe, it, expect, beforeAll } from 'vitest';
import initSqlJs from 'sql.js';
import type { PastaCs } from './csharpSimulado';
import type { MotorSqlJs } from './sqliteNoNode';
import type { PedidoHttp } from './servidorSimulado';
import type { Resposta } from './clienteHttp';
import { conferirNoCsharp, definicaoNoCsharp, referenciaNoCsharp, subirApiNoCsharp, arquivosDaApi, LEITURA_CSHARP, ambienteDaEtapa } from './projetoDeServidorCsharp';
import {
  CENARIOS_DO_SERVICO, CHAVE_DA_CONFERENCIA, CHAVE_DE_EXEMPLO, LICOES_DE_CONSTRUCAO, METAS_DO_SERVICO, rodarCenarioDoServico,
  type ContextoDoServico, type LicaoDeConstrucao,
} from './projetoDeServidor';
import { varianteDosDadosCsharp, PROGRAMA_CSHARP } from './saidasApiCsharp';
import { dotnetDisponivel } from './csharpDeVerdade';
import { rodarNoAspNet, REINICIAR, type PedidoDoCaso, type RespostaComparavel } from './aspnetDeVerdade';

/*
  As seis lições de construção da modalidade Serviço, em C#. As tarefas são
  as mesmas da de Node — escritas uma vez, em projetoDeServidor.ts —, e o
  que muda é o jeito de errar de cada linguagem: o "10" que a web lê como 10
  se ninguém a deixar estrita, a exceção do corpo quebrado que só vira JSON
  num middleware, o repositório Scoped que esquece tudo a cada pedido, a
  chave que mora no appsettings.json, o 503 que vira JsonException sem o
  EnsureSuccessStatusCode.
*/

let SQL: MotorSqlJs;
beforeAll(async () => { SQL = await initSqlJs(); });

async function contexto(licao: LicaoDeConstrucao, arquivos: PastaCs, ambiente: Record<string, string>): Promise<ContextoDoServico> {
  const c = await conferirNoCsharp(licao, arquivos, { ambiente, sqlite: SQL });
  return { arquivos, cenarios: c.cenarios, testes: c.testes, linguagem: LEITURA_CSHARP };
}

const feitas = (licao: LicaoDeConstrucao, ctx: ContextoDoServico) =>
  Object.fromEntries(METAS_DO_SERVICO[licao].map(m => [m.id, m.feita(ctx)]));

const motivos = (licao: LicaoDeConstrucao, ctx: ContextoDoServico) =>
  Object.fromEntries(METAS_DO_SERVICO[licao].filter(m => !m.feita(ctx)).map(m => [m.id, m.motivo?.(ctx)]));

const ref = (licao: LicaoDeConstrucao) => referenciaNoCsharp(licao);

describe.each(LICOES_DE_CONSTRUCAO)('a lição %s', licao => {
  it('abre sem nenhuma tarefa feita', async () => {
    const d = definicaoNoCsharp(licao);
    const ctx = await contexto(licao, d.arquivos, d.ambiente);
    expect(Object.values(feitas(licao, ctx)).filter(Boolean)).toEqual([]);
  }, 60000);

  it('a referência fecha todas', async () => {
    const r = ref(licao);
    const ctx = await contexto(licao, r.arquivos, r.ambiente);
    expect(motivos(licao, ctx)).toEqual({});
  }, 60000);

  it('a passo a passo de C# existe para toda tarefa', () => {
    for (const m of METAS_DO_SERVICO[licao]) expect(m.passos.csharp?.length ?? 0, m.id).toBeGreaterThan(0);
  });
});

const trocar = (pasta: PastaCs, arquivo: string, de: string | RegExp, para: string): PastaCs => {
  const novo = pasta[arquivo].replace(de, para);
  if (novo === pasta[arquivo]) throw new Error(`nada trocado em ${arquivo}: ${String(de)}`);
  return { ...pasta, [arquivo]: novo };
};

describe('os caminhos errados de C#', () => {
  it('o repositório Scoped esquece a saída criada no pedido seguinte', async () => {
    const r = ref('rotas');
    const errado = trocar(r.arquivos, PROGRAMA_CSHARP, 'AddSingleton<IRepositorio, Memoria>', 'AddScoped<IRepositorio, Memoria>');
    const ctx = await contexto('rotas', errado, {});
    expect(feitas('rotas', ctx).criar).toBe(false);
    expect(motivos('rotas', ctx).criar).toMatch(/não a acha/);
  }, 60000);

  it('sem o JSON estrito, "10" vira 10 e a saída entra', async () => {
    const r = ref('entrada');
    const errado = trocar(r.arquivos, PROGRAMA_CSHARP, /builder\.Services\.ConfigureHttpJsonOptions\([^\n]*\n/, '');
    const ctx = await contexto('entrada', errado, {});
    expect(feitas('entrada', ctx)['recusa-o-errado']).toBe(false);
    expect(motivos('entrada', ctx)['recusa-o-errado']).toMatch(/vagas como texto/);
  }, 60000);

  it('sem o middleware, o corpo quebrado sai na página de exceção, em texto', async () => {
    const r = ref('entrada');
    const errado = trocar(r.arquivos, PROGRAMA_CSHARP, /\napp\.Use\(async[\s\S]*?\n\}\);\n/, '\n');
    const ctx = await contexto('entrada', errado, {});
    expect(feitas('entrada', ctx)['recusa-o-corpo-quebrado']).toBe(false);
    expect(motivos('entrada', ctx)['recusa-o-corpo-quebrado']).toMatch(/não é JSON/);
  }, 60000);

  it('o repositório da memória no lugar do banco perde tudo ao subir de novo', async () => {
    const r = ref('banco');
    const errado = trocar(trocar(r.arquivos, PROGRAMA_CSHARP, 'AddScoped<IRepositorio, Banco>', 'AddSingleton<IRepositorio, Memoria>'), PROGRAMA_CSHARP, /\nusing \(var escopo[\s\S]*?\n\}\n/, '\n');
    const ctx = await contexto('banco', { ...errado, 'Clube/Memoria.cs': definicaoNoCsharp('banco').arquivos['Clube/Memoria.cs'] }, {});
    expect(feitas('banco', ctx).sobrevive).toBe(false);
    expect(motivos('banco', ctx).sobrevive).toMatch(/memória/);
  }, 60000);

  it('sem o export, a API sobe sem chave e recusa até a certa', async () => {
    const r = ref('acesso');
    const ctx = await contexto('acesso', r.arquivos, {});
    expect(feitas('acesso', ctx)['escrever-pede-chave']).toBe(false);
  }, 60000);

  it('a chave escrita no código abre com a chave antiga mesmo com outra no ambiente', async () => {
    const r = ref('acesso');
    const errado = trocar(r.arquivos, PROGRAMA_CSHARP, 'var chave = app.Configuration["CHAVE_DA_API"];', `var chave = "${CHAVE_DE_EXEMPLO}";`);
    const ctx = await contexto('acesso', errado, r.ambiente);
    expect(feitas('acesso', ctx)['chave-do-ambiente']).toBe(false);
    expect(feitas('acesso', ctx)['segredo-fora']).toBe(false);
  }, 60000);

  it('a chave no appsettings.json funciona e vai para o repositório', async () => {
    const r = ref('acesso');
    const errado = { ...r.arquivos, 'Clube/appsettings.json': `{\n  "CHAVE_DA_API": "${CHAVE_DE_EXEMPLO}"\n}\n` };
    const ctx = await contexto('acesso', errado, {});
    expect(feitas('acesso', ctx)['escrever-pede-chave']).toBe(true);
    expect(feitas('acesso', ctx)['segredo-fora']).toBe(false);
    expect(motivos('acesso', ctx)['segredo-fora']).toMatch(/Clube\/appsettings\.json/);
  }, 60000);

  it('sem o EnsureSuccessStatusCode, o 503 vira JsonException e derruba a rota', async () => {
    const r = ref('falha');
    const errado = trocar(r.arquivos, 'Clube/Feriados.cs', /\n\s*resposta\.EnsureSuccessStatusCode\(\);/, '');
    const ctx = await contexto('falha', errado, r.ambiente);
    expect(feitas('falha', ctx)['servico-fora-do-ar']).toBe(false);
    expect(feitas('falha', ctx)['sem-internet']).toBe(true);
  }, 60000);

  it('o teste que não usa nada do projeto passa e não confere nada', async () => {
    const r = ref('testes');
    const errado = { ...r.arquivos, 'Clube.Testes/ValidarTestes.cs': 'namespace Clube.Testes;\n\npublic class ContaTestes\n{\n    [Fact] public void A() => Assert.Equal(2, 1 + 1);\n    [Fact] public void B() => Assert.True(true);\n    [Fact] public void C() => Assert.False(false);\n}\n' };
    const ctx = await contexto('testes', errado, r.ambiente);
    expect(feitas('testes', ctx)['tres-testes']).toBe(true);
    expect(feitas('testes', ctx)['testam-o-projeto']).toBe(false);
  }, 60000);
});

/*
  E a referência de cada lição responde o mesmo no ASP.NET Core de verdade:
  cada cenário roda nos dois, com a variante, a outra chave e o reinício. O
  programa da pessoa ouve na porta 3000, e o de verdade sobe na porta livre
  que o comparador escolhe — o app.Run() perde o endereço só ali. Falha e
  testes ficam de fora, pelo motivo da de Node: a BrasilAPI de verdade não é
  a que a conferência controla.
*/
const linhaDe = (p: PedidoHttp): string => {
  const auth = p.cabecalhos.find(([k]) => k.toLowerCase() === 'authorization');
  return `${p.metodo} ${p.caminho}${p.corpo ? ` ${p.corpo}` : ''}${auth ? ` || Authorization: ${auth[1]}` : ''}`;
};

const comparavel = (status: number, corpo: string) => {
  try { return { status, json: JSON.parse(corpo) as unknown }; } catch { return { status, corpo }; }
};

describe.runIf(dotnetDisponivel())('as referências no ASP.NET Core de verdade', () => {
  it('respondem o mesmo que no simulado, em todo cenário', async () => {
    const casos: { arquivos: Record<string, string>; pedidos: PedidoDoCaso[]; env?: Record<string, string> }[] = [];
    const esperado: { id: string; respostas: ReturnType<typeof comparavel>[] }[] = [];
    for (const licao of ['rotas', 'entrada', 'banco', 'acesso'] as LicaoDeConstrucao[]) {
      const r = ref(licao);
      const subir = subirApiNoCsharp(r.arquivos, { ambiente: r.ambiente, sqlite: SQL });
      for (const c of CENARIOS_DO_SERVICO[licao]) {
        const sim = await rodarCenarioDoServico(c, subir);
        const pasta = c.variante ? { ...r.arquivos, ...varianteDosDadosCsharp() } : r.arquivos;
        const api = arquivosDaApi(pasta);
        api['Program.cs'] = api['Program.cs'].replace('app.Run("http://localhost:3000");', 'app.Run();');
        const env = c.chave === 'outra' ? { CHAVE_DA_API: CHAVE_DA_CONFERENCIA } : { ...ambienteDaEtapa(licao) };
        const passo = (p: PedidoHttp | ((a: Resposta[]) => PedidoHttp)): PedidoDoCaso =>
          (typeof p === 'function' ? (ant: RespostaComparavel[]) => linhaDe(p(ant as unknown as Resposta[])) : linhaDe(p));
        const pedidos: PedidoDoCaso[] = c.pedidos(sim.chave).map(passo);
        if (c.depoisDeReiniciar) pedidos.push(REINICIAR, ...c.depoisDeReiniciar(sim.chave).map(passo));
        casos.push({ arquivos: api, pedidos, env });
        esperado.push({ id: `${licao}/${c.id}`, respostas: [...sim.respostas, ...sim.reinicio].map(x => ('falha' in x ? { status: 0, corpo: x.falha } : comparavel(x.status, x.corpo))) });
      }
    }
    const reais = await rodarNoAspNet(casos);
    reais.forEach((real, i) => {
      expect(real.erros, esperado[i].id).toEqual([]);
      expect(real.respostas.map(x => comparavel(x.status, x.corpo)), esperado[i].id).toEqual(esperado[i].respostas);
    });
  }, 900000);
});
