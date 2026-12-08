import { describe, it, expect, beforeAll } from 'vitest';
import initSqlJs from 'sql.js';
import { iniciarNode, lerArquivoDeAmbiente, type Pasta } from './nodeSimulado';
import type { MotorSqlJs } from './sqliteNoNode';
import type { PedidoHttp } from './servidorSimulado';
import { normalizar, rodarServidorDeVerdade } from './servidorDeVerdade';
import {
  LICOES_DA_CC_BE001, comandoColado, comoSobe, contextoVazio, fontesDe, pedir, rodarCenario,
  type ContextoDoServidor, type ItemDaColecao, type LicaoDaCcBe001, type PedidoDoCliente, type Subir,
} from './metasDaCcBe001';
import {
  AMBIENTE_8, AMBIENTE_DE_EXEMPLO_8, API_9, IGNORADOS_8, PACOTE_COM_AMBIENTE, PACOTE_COM_EXPRESS,
  SERVIDOR_1, SERVIDOR_2, SERVIDOR_3, SERVIDOR_4, SERVIDOR_5, SERVIDOR_6, SERVIDOR_7, SERVIDOR_8,
} from './referenciasDaCcBe001';

/*
  As nove lições da CC-BE001, pelo motor.

  Nenhuma tarefa abre feita; a referência fecha todas; e os caminhos errados
  que cada lição existe para mostrar — o id comparado como texto, o
  middleware depois das rotas, o splice com -1, o id que vem do corpo, o
  GET que apaga, o comando colado, a chave escrita no código — deixam a
  tarefa deles vermelha.
*/

let SQL: MotorSqlJs;
beforeAll(async () => { SQL = await initSqlJs(); });

const subir: Subir = async (pasta, principal, opcoes) => {
  const p = await iniciarNode(pasta, principal, { ...opcoes, sqlite: SQL });
  return {
    pedir: x => p.pedir(x),
    parar: () => p.parar(),
    estado: () => { const r = p.resultado(); return { saida: r.saida, erro: r.erro, bancos: r.bancos, rotas: r.rotas, vivo: p.vivo() }; },
  };
};

async function conferir(licao: LicaoDaCcBe001, ctx: ContextoDoServidor): Promise<ContextoDoServidor> {
  const cenarios: NonNullable<ContextoDoServidor['cenarios']> = {};
  for (const c of LICOES_DA_CC_BE001[licao].cenarios) {
    cenarios[c.id] = await rodarCenario(c, ctx.arquivos, ctx.modulos, subir, lerArquivoDeAmbiente);
  }
  return { ...ctx, cenarios };
}

const feitas = (licao: LicaoDaCcBe001, ctx: ContextoDoServidor) =>
  LICOES_DA_CC_BE001[licao].metas.filter(m => m.feita(ctx)).map(m => m.id);
const todas = (licao: LicaoDaCcBe001) => LICOES_DA_CC_BE001[licao].metas.map(m => m.id);

/** O que a pessoa faz no cliente: sobe o servidor com estes arquivos e manda estes pedidos. */
let execucoes = 0;
async function noCliente(arquivos: Pasta, pedidos: PedidoHttp[], extra: Partial<PedidoDoCliente> = {}): Promise<PedidoDoCliente[]> {
  const execucao = ++execucoes;
  const env = arquivos['.env'] ? lerArquivoDeAmbiente(arquivos['.env']) : {};
  const p = await iniciarNode(arquivos, 'servidor.js', { modulos: { express: '5.1.0' }, sqlite: SQL, env });
  const r: PedidoDoCliente[] = [];
  for (const pedido of pedidos) r.push({ pedido, resposta: await p.pedir(pedido), execucao, fontes: fontesDe(arquivos), ...extra });
  p.parar();
  return r;
}

const com = (licao: LicaoDaCcBe001, arquivos: Pasta, extra: Partial<ContextoDoServidor> = {}): ContextoDoServidor => {
  const v = contextoVazio(licao);
  return { ...v, ...extra, arquivos: { ...v.arquivos, ...arquivos }, modulos: { express: '5.1.0' } };
};

/* As soluções: os arquivos e o que a pessoa fez no cliente. */
const SOLUCOES: Record<LicaoDaCcBe001, () => Promise<ContextoDoServidor>> = {
  primeiro: async () => {
    const arquivos = { 'package.json': PACOTE_COM_EXPRESS, 'servidor.js': SERVIDOR_1 };
    const antes = { ...arquivos, 'servidor.js': SERVIDOR_1.replace('Olá!', 'Oi!') };
    const cliente = [...await noCliente(antes, [pedir('GET', '/')]), ...await noCliente(arquivos, [pedir('GET', '/')])];
    return com('primeiro', arquivos, { cliente });
  },
  rotas: async () => {
    const arquivos = { ...LICOES_DA_CC_BE001.rotas.arquivos, 'servidor.js': SERVIDOR_2 };
    return com('rotas', arquivos, { cliente: await noCliente(arquivos, [pedir('GET', '/membros/2'), pedir('GET', '/membros?unidade=Tucano')]) });
  },
  middleware: async () => {
    const arquivos = { ...LICOES_DA_CC_BE001.middleware.arquivos, 'servidor.js': SERVIDOR_3 };
    return com('middleware', arquivos, { cliente: await noCliente(arquivos, [pedir('POST', '/membros', { nome: 'Lia', unidade: 'Onça', idade: 10 })]) });
  },
  status: async () => {
    const arquivos = { ...LICOES_DA_CC_BE001.status.arquivos, 'servidor.js': SERVIDOR_4 };
    const cliente = await noCliente(arquivos, [
      pedir('GET', '/membros'), pedir('POST', '/membros', { nome: 'Lia', unidade: 'Onça', idade: 10 }),
      pedir('DELETE', '/membros/1'), pedir('GET', '/membros/1'),
    ]);
    return com('status', arquivos, { cliente });
  },
  validar: async () => com('validar', { ...LICOES_DA_CC_BE001.validar.arquivos, 'servidor.js': SERVIDOR_5 }),
  crud: async () => com('crud', { ...LICOES_DA_CC_BE001.crud.arquivos, 'servidor.js': SERVIDOR_6 }),
  banco: async () => com('banco', { ...LICOES_DA_CC_BE001.banco.arquivos, 'servidor.js': SERVIDOR_7 }),
  ambiente: async () => com('ambiente', {
    'servidor.js': SERVIDOR_8, 'package.json': PACOTE_COM_AMBIENTE, '.env': AMBIENTE_8,
    '.env.exemplo': AMBIENTE_DE_EXEMPLO_8, '.gitignore': IGNORADOS_8,
  }),
  documentar: async () => {
    const arquivos = { ...LICOES_DA_CC_BE001.documentar.arquivos, 'API.md': API_9 };
    const colecao: ItemDaColecao[] = [
      ['Saudação', 'GET', '/'], ['Lista', 'GET', '/membros?unidade=Onça'], ['Um membro', 'GET', '/membros/1'],
      ['Membro que não existe', 'GET', '/membros/99'], ['Cadastrar', 'POST', '/membros'], ['Cadastrar sem nome', 'POST', '/membros'],
      ['Alterar', 'PUT', '/membros/1'], ['Remover sem chave', 'DELETE', '/membros/2'], ['Remover', 'DELETE', '/membros/2'],
    ].map(([nome, metodo, caminho], i) => ({
      nome, metodo, url: `http://localhost:3000${caminho}`,
      cabecalhos: nome === 'Remover' ? [['x-chave', 'pinheiro-42']] : [],
      corpo: metodo === 'POST' || metodo === 'PUT' ? JSON.stringify(i === 5 ? { unidade: 'Onça', idade: 11 } : { nome: 'Lia', unidade: 'Onça', idade: 11 }) : '',
    }));
    const cliente = await noCliente(arquivos, colecao.map(i => pedir(i.metodo, new URL(i.url).pathname + new URL(i.url).search, i.corpo || undefined, i.cabecalhos)), { rodada: 1 });
    return com('documentar', arquivos, { colecao, cliente });
  },
};

const LICOES = Object.keys(LICOES_DA_CC_BE001) as LicaoDaCcBe001[];

describe.each(LICOES)('a lição %s', licao => {
  it('nenhuma tarefa abre feita, nem depois de conferir', async () => {
    const v = contextoVazio(licao);
    expect(feitas(licao, v)).toEqual([]);
    expect(feitas(licao, await conferir(licao, v))).toEqual([]);
  }, 30000);

  it('a referência fecha todas', async () => {
    const ctx = await conferir(licao, await SOLUCOES[licao]());
    const motivos = Object.fromEntries(LICOES_DA_CC_BE001[licao].metas.filter(m => !m.feita(ctx)).map(m => [m.id, m.motivo?.(ctx)]));
    expect(motivos).toEqual({});
    expect(feitas(licao, ctx)).toEqual(todas(licao));
  }, 30000);

  it('toda tarefa tem passo a passo e motivo', () => {
    for (const m of LICOES_DA_CC_BE001[licao].metas) {
      expect(m.passos.length, m.id).toBeGreaterThan(0);
      expect(m.motivo, m.id).toBeDefined();
    }
  });
});

describe('os caminhos errados', () => {
  const feitasCom = async (licao: LicaoDaCcBe001, servidor: string, extra: Pasta = {}) =>
    feitas(licao, await conferir(licao, com(licao, { ...LICOES_DA_CC_BE001[licao].arquivos, ...extra, 'servidor.js': servidor })));

  it('o id comparado como texto não acha ninguém', async () => {
    const v = await feitasCom('rotas', SERVIDOR_2.replace('const id = Number(req.params.id);', 'const id = req.params.id;'));
    expect(v).toContain('lista');
    expect(v).not.toContain('um');
  });

  it('a lista escrita dentro da rota acerta o clube e erra a outra lista', async () => {
    const decorado = SERVIDOR_2.replace('res.json(MEMBROS);\n});', `res.json(${JSON.stringify([
      { id: 1, nome: 'Ana Clara Ribeiro', unidade: 'Águia', idade: 12 }, { id: 2, nome: 'Bruno Tavares', unidade: 'Onça', idade: 11 },
      { id: 3, nome: 'Carla Menezes', unidade: 'Tucano', idade: 13 }, { id: 4, nome: 'Davi Lacerda', unidade: 'Águia', idade: 10 },
      { id: 5, nome: 'Elisa Prado', unidade: 'Lobo-guará', idade: 14 }, { id: 6, nome: 'Felipe Araújo', unidade: 'Onça', idade: 12 },
    ])});\n});`);
    expect(await feitasCom('rotas', decorado)).not.toContain('lista');
  });

  it('o middleware escrito depois das rotas só vê o pedido que ninguém respondeu', async () => {
    const logger = `app.use((req, res, next) => {
  console.log(req.method, req.url);
  next();
});

`;
    const depois = SERVIDOR_3.replace(logger, '').replace('// O erro que chega até aqui', `${logger}// O erro que chega até aqui`);
    const v = await feitasCom('middleware', depois);
    expect(v).toContain('corpo-lido');
    expect(v).not.toContain('registro');
  });

  it('sem express.json, o cadastro cai em 500', async () => {
    expect(await feitasCom('middleware', SERVIDOR_3.replace('app.use(express.json());', ''))).not.toContain('corpo-lido');
  });

  it('o splice com -1 apaga o último', async () => {
    const v = await feitasCom('status', SERVIDOR_4.replace(`  if (i === -1) {
    return res.status(404).json({ erro: 'Membro não encontrado' });
  }
  MEMBROS.splice(i, 1);
  res.sendStatus(204);`, `  MEMBROS.splice(i, 1);
  res.sendStatus(204);`));
    expect(v).toContain('sem-conteudo');
    expect(v).not.toContain('nao-apaga-outro');
  });

  it('o corpo inteiro gravado leva o id e o admin do cliente', async () => {
    const v = await feitasCom('validar', SERVIDOR_5.replace(
      "const novo = { id: proximoId(), nome: corpo.nome.trim(), unidade: corpo.unidade, idade: corpo.idade };",
      'const novo = { id: proximoId(), ...corpo };',
    ));
    expect(v).toEqual(['nome', 'idade', 'unidade']);
  });

  it('as unidades escritas à mão recusam a unidade nova', async () => {
    expect(await feitasCom('validar', SERVIDOR_5.replace('!UNIDADES.includes(corpo.unidade)', "!['Águia', 'Onça', 'Tucano', 'Lobo-guará'].includes(corpo.unidade)")))
      .not.toContain('unidade');
  });

  it('o comando colado é achado, e o com ? não', () => {
    expect(comandoColado(SERVIDOR_7)).toBe(false);
    expect(comandoColado("db.prepare(`SELECT * FROM membros WHERE id = ${id}`).get()")).toBe(true);
    expect(comandoColado("db.exec('DELETE FROM membros WHERE id = ' + id)")).toBe(true);
  });

  it('inserir os membros a cada subida duplica o clube', async () => {
    const v = await feitasCom('banco', SERVIDOR_7.replace("if (total === 0) {", 'if (total >= 0) {').replace(
      "inserir.run(m.id, m.nome, m.unidade, m.idade);", "db.prepare('INSERT INTO membros (nome, unidade, idade) VALUES (?, ?, ?)').run(m.nome, m.unidade, m.idade);",
    ));
    expect(v).toContain('no-banco');
    expect(v).not.toContain('sem-duplicar');
  });

  it('a chave escrita no código passa na porta e não passa na chave', async () => {
    const v = await feitasCom('ambiente', SERVIDOR_8.replace('process.env.CHAVE_DA_DIRETORIA;', "process.env.CHAVE_DA_DIRETORIA ?? 'pinheiro-42';").replace(
      `if (!CHAVE_DA_DIRETORIA) {
  console.error('Falta CHAVE_DA_DIRETORIA no arquivo .env.');
  process.exit(1);
}`, ''), { 'package.json': PACOTE_COM_AMBIENTE, '.env': AMBIENTE_8, '.env.exemplo': AMBIENTE_DE_EXEMPLO_8, '.gitignore': IGNORADOS_8 });
    expect(v).toContain('chave-do-ambiente');
    expect(v).toContain('porta-do-ambiente');
    expect(v).not.toContain('sem-segredo-no-codigo');
  });

  it('sem o process.exit, a falta da chave deixa o DELETE aberto', async () => {
    const v = await feitasCom('ambiente', SERVIDOR_8.replace(`if (!CHAVE_DA_DIRETORIA) {
  console.error('Falta CHAVE_DA_DIRETORIA no arquivo .env.');
  process.exit(1);
}`, ''), { 'package.json': PACOTE_COM_AMBIENTE, '.env': AMBIENTE_8, '.env.exemplo': AMBIENTE_DE_EXEMPLO_8, '.gitignore': IGNORADOS_8 });
    expect(v).toContain('chave-do-ambiente');
    expect(v).not.toContain('sem-chave-fecha');
  });

  it('sem o --env-file, o código lê process.env e a chave não chega', async () => {
    const v = await feitasCom('ambiente', SERVIDOR_8, { '.env': AMBIENTE_8, '.env.exemplo': AMBIENTE_DE_EXEMPLO_8, '.gitignore': IGNORADOS_8 });
    expect(v).not.toContain('chave-do-ambiente');
  });

  it('a rodada feita antes de mudar o código não vale', async () => {
    const ctx = await conferir('documentar', await SOLUCOES.documentar());
    const mudado = { ...ctx, arquivos: { ...ctx.arquivos, 'API.md': `${ctx.arquivos['API.md']}\nMais uma linha.\n` } };
    expect(feitas('documentar', mudado)).not.toContain('colecao-roda');
  });
});

/*
  E a referência de cada lição faz o mesmo no Express de verdade: cada
  cenário roda nos dois, com a variante e o reinício, e as respostas têm de
  bater. Sem isto, uma tarefa poderia fechar por um comportamento que só o
  simulado tem.
*/
describe.each(LICOES)('a referência da lição %s no Express de verdade', licao => {
  it('responde o mesmo que no simulado, em todo cenário', async () => {
    const ctx = await SOLUCOES[licao]();
    for (const c of LICOES_DA_CC_BE001[licao].cenarios) {
      const sim = await rodarCenario(c, ctx.arquivos, ctx.modulos, subir, lerArquivoDeAmbiente);
      const pasta = c.variante ? c.variante(ctx.arquivos) : ctx.arquivos;
      const como = comoSobe(pasta);
      if ('erro' in como) throw new Error(como.erro);
      const args = como.arquivosDeAmbiente.map(a => `--env-file=${a}`);
      const a = await rodarServidorDeVerdade(pasta, como.principal, c.pedidos, { args });
      const b = c.depoisDeReiniciar ? await rodarServidorDeVerdade(pasta, como.principal, c.depoisDeReiniciar, { args, bancos: a.bancos }) : null;
      expect([...sim.respostas, ...sim.reinicio].map(normalizar), c.id).toEqual([...a.respostas, ...(b?.respostas ?? [])].map(normalizar));
    }
  }, 60000);
});
