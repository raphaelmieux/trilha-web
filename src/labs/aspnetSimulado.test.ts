import { describe, it, expect, beforeAll } from 'vitest';
import initSqlJs from 'sql.js';
import { iniciarAspNet, CONFIGURACAO_DO_MODELO } from './aspnetSimulado';
import { normalizarCorpo, normalizarTerminal, lerPedido, cabecalhosDoCliente, rodarNoAspNet, REINICIAR, type ResultadoDoAspNet, type RespostaComparavel } from './aspnetDeVerdade';
import { dotnetDisponivel } from './csharpDeVerdade';
import { CASOS_WEB, type CasoWeb } from './casosDoAspNet';
import { camelCase } from './jsonDoDotnet';
import { lerMolde, casar, compararEspecificidade } from './rotasDoAspNet';

/*
  O servidor da CC-BE002 conferido duas vezes, como o simulador de C#: cada
  caso sobe aqui e no ASP.NET Core 8 de verdade (no CI), recebe os mesmos
  pedidos, e o que volta — o código, o tipo do conteúdo, o `Location`, o
  `Allow`, o corpo e o terminal — tem de ser o que `casosDoAspNet.ts` diz.

  A página de erro do `Development` entra sem os cabeçalhos repetidos e sem
  os quadros de dentro do ASP.NET: dos quadros do programa fica o arquivo e
  a linha, que é o que a lição manda ler.
*/

let SQL: Awaited<ReturnType<typeof initSqlJs>>;
beforeAll(async () => { SQL = await initSqlJs(); });

/** O caso no simulador, com as mesmas regras de normalização do .NET de verdade. */
function rodarNoSimulador(c: CasoWeb): ResultadoDoAspNet {
  /* O disco da pasta do projeto: o banco que um processo grava, o seguinte encontra. */
  const bancos = {};
  const subir = () => iniciarAspNet({ ...CONFIGURACAO_DO_MODELO, ...c.arquivos }, { agora: () => Date.UTC(2026, 11, 8, 9, 0, 0), sqlite: SQL as never, bancos, env: c.env });
  let p = subir();
  const e = p.estado();
  if (!e.compilou) return { erros: (e.erro ?? '').split('\n'), avisos: e.avisos, queda: null, respostas: [], terminal: '' };
  const respostas: RespostaComparavel[] = [];
  let saida = '';
  let caiu = !e.vivo;
  let erro: string | null = null;
  for (const l of c.pedidos) {
    if (caiu) break;
    if (l === REINICIAR) {
      p.parar();
      saida += p.estado().saida;
      p = subir();
      if (!p.estado().vivo) { caiu = true; erro = p.estado().erro ?? null; }
      continue;
    }
    const { metodo, caminho, corpo, extras } = lerPedido(l);
    const r = p.pedir({ metodo, caminho, porta: 5000, cabecalhos: [...cabecalhosDoCliente(5000, corpo), ...extras], corpo });
    if ('falha' in r) { respostas.push({ status: 0, tipo: null, location: null, allow: null, corpo: '(sem resposta)' }); continue; }
    const h = (n: string) => r.cabecalhos.find(([k]) => k.toLowerCase() === n)?.[1] ?? null;
    respostas.push({ status: r.status, tipo: h('content-type'), location: h('location'), allow: h('allow'), corpo: normalizarCorpo(r.corpo) });
  }
  p.parar();
  const f = p.estado();
  saida += f.saida;
  if (caiu && erro === null) erro = f.erro ?? null;
  let queda: string | null = null;
  if (caiu && erro) {
    const linhas = erro.split('\n');
    const q = linhas.find(l => /^\s+at .* in .*\.cs:line \d+/.test(l));
    queda = `${linhas[0]}${q ? ` @ ${/([^/\\]+\.cs:line \d+)/.exec(q)![1]}` : ''}`;
  }
  return { erros: [], avisos: e.avisos, queda, respostas, terminal: normalizarTerminal(saida, '/home/desbravador/Clube') };
}

/** O que o caso espera, com os campos que ele não escreve no valor vazio. */
function esperado(c: CasoWeb): ResultadoDoAspNet {
  return {
    erros: c.esperado.erros ?? [], avisos: c.esperado.avisos ?? [], queda: c.esperado.queda ?? null,
    respostas: c.esperado.respostas ?? [], terminal: c.esperado.terminal ?? '',
  };
}

function comparavel(r: ResultadoDoAspNet): ResultadoDoAspNet {
  return { ...r, erros: [...r.erros].sort(), avisos: [...r.avisos].sort() };
}

describe('o simulador do ASP.NET Core responde o que o ASP.NET Core responde', () => {
  it('tem casos', () => {
    expect(CASOS_WEB.length).toBeGreaterThan(15);
  });

  it.each(CASOS_WEB.map(c => [c.nome, c] as const))('%s', (_, c) => {
    expect(comparavel(rodarNoSimulador(c))).toEqual(comparavel(esperado(c)));
  });

  it('o servidor guarda o estado entre um pedido e o seguinte, e o perde ao subir de novo', () => {
    const fonte = 'var builder = WebApplication.CreateBuilder(args);\nvar app = builder.Build();\nvar n = 0;\napp.MapPost("/", () => ++n);\napp.Run();\n';
    const pedir = (p: ReturnType<typeof iniciarAspNet>) => {
      const r = p.pedir({ metodo: 'POST', caminho: '/', porta: 5000, cabecalhos: cabecalhosDoCliente(5000, ''), corpo: '' });
      return 'falha' in r ? r.falha : r.corpo;
    };
    const um = iniciarAspNet({ 'Program.cs': fonte });
    expect([pedir(um), pedir(um)]).toEqual(['1', '2']);
    um.parar();
    expect(pedir(um)).toBe('recusado');
    expect(pedir(iniciarAspNet({ 'Program.cs': fonte }))).toBe('1');
  });

  it('com erro de compilação, nada sobe', () => {
    const p = iniciarAspNet({ 'Program.cs': 'var app = WebApplication.Create();\nint x = "a";\napp.Run();\n' });
    expect(p.estado().compilou).toBe(false);
    expect(p.estado().vivo).toBe(false);
    expect(p.estado().erro).toContain('CS0029');
  });

  it('o laço sem fim numa rota derruba o pedido como limite, e não trava', () => {
    const p = iniciarAspNet({ 'Program.cs': 'var app = WebApplication.Create();\napp.MapGet("/", () => { while (true) { } });\napp.Run();\n' }, { passos: 20000 });
    const r = p.pedir({ metodo: 'GET', caminho: '/', porta: 5000, cabecalhos: cabecalhosDoCliente(5000, ''), corpo: '' });
    expect('falha' in r).toBe(true);
    expect(p.estado().semFim).toBe(true);
  });
});

describe('as peças do servidor', () => {
  it('o camelCase do .NET desce a sigla inteira do começo', () => {
    expect(['Nome', 'ID', 'URLBase', 'IOStream', 'nomeCompleto', 'X', 'Id'].map(camelCase))
      .toEqual(['nome', 'id', 'urlBase', 'ioStream', 'nomeCompleto', 'x', 'id']);
  });

  it('o pedaço escrito vence o parâmetro com restrição, que vence o sem restrição', () => {
    const [ativos, numero, livre] = ['/membros/ativos', '/membros/{id:int}', '/membros/{id}'].map(lerMolde);
    expect(compararEspecificidade(ativos, numero)).toBeLessThan(0);
    expect(compararEspecificidade(numero, livre)).toBeLessThan(0);
    expect(casar(numero, '/membros/abc')).toBeNull();
    expect(casar(livre, '/MEMBROS/abc/')).toEqual({ id: 'abc' });
  });
});

describe('o ASP.NET Core de verdade responde o que os casos dizem', () => {
  it.runIf(dotnetDisponivel())('em cada caso', async () => {
    const reais = await rodarNoAspNet(CASOS_WEB);
    const divergencias: string[] = [];
    CASOS_WEB.forEach((c, i) => {
      const r = comparavel(reais[i]);
      if (JSON.stringify(r) !== JSON.stringify(comparavel(esperado(c)))) divergencias.push(`${c.nome}: ${JSON.stringify(r)}`);
    });
    /* Uma linha só, que a API de Checks devolve inteira. */
    expect(divergencias.join(' || ')).toBe('');
  }, 1_200_000);
});
