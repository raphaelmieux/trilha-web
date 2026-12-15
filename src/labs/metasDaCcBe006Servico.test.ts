import { describe, it, expect, beforeAll } from 'vitest';
import initSqlJs from 'sql.js';
import type { Pasta } from './nodeSimulado';
import type { MotorSqlJs } from './sqliteNoNode';
import { servidorNaMesmaThread } from './servidorNaMesmaThread';
import { conferirNoNode, definicaoNoNode, referenciaNoNode, subirApiNoNode, LEITURA_NODE } from './projetoDeServidorNode';
import {
  CENARIOS_DO_SERVICO, CHAVE_DA_CONFERENCIA, LICOES_DE_CONSTRUCAO, METAS_DO_SERVICO, rodarCenarioDoServico, versionados,
  type ContextoDoServico, type LicaoDeConstrucao,
} from './projetoDeServidor';
import { variantedosDadosNode } from './saidasApiNode';
import { comoSobe } from './metasDaCcBe001';
import { normalizar, rodarServidorDeVerdade } from './servidorDeVerdade';

/*
  As seis lições de construção da modalidade Serviço, em Node, pelo motor.

  Nenhuma tarefa abre feita; a referência fecha todas; e os caminhos errados
  que cada lição existe para mostrar deixam a tarefa deles vermelha — a
  lista escrita na rota, a validação que recusa o certo, as saídas iniciais
  duplicadas, a chave escrita no código, o catch que esquece o 503, o teste
  que não importa nada do projeto.
*/

let SQL: MotorSqlJs;
beforeAll(async () => { SQL = await initSqlJs(); });

async function contexto(licao: LicaoDeConstrucao, arquivos: Pasta): Promise<ContextoDoServico> {
  const def = definicaoNoNode(licao);
  const c = await conferirNoNode(licao, arquivos, def.modulos, () => servidorNaMesmaThread(SQL));
  return { arquivos, cenarios: c.cenarios, testes: c.testes, linguagem: LEITURA_NODE };
}

const feitas = (licao: LicaoDeConstrucao, ctx: ContextoDoServico) =>
  Object.fromEntries(METAS_DO_SERVICO[licao].map(m => [m.id, m.feita(ctx)]));

const motivos = (licao: LicaoDeConstrucao, ctx: ContextoDoServico) =>
  Object.fromEntries(METAS_DO_SERVICO[licao].filter(m => !m.feita(ctx)).map(m => [m.id, m.motivo?.(ctx)]));

describe.each(LICOES_DE_CONSTRUCAO)('a lição %s', licao => {
  it('abre sem nenhuma tarefa feita', async () => {
    const ctx = await contexto(licao, definicaoNoNode(licao).arquivos);
    expect(Object.values(feitas(licao, ctx)).filter(Boolean)).toEqual([]);
  }, 60000);

  it('a referência fecha todas', async () => {
    const ctx = await contexto(licao, referenciaNoNode(licao));
    expect(motivos(licao, ctx)).toEqual({});
  }, 60000);
});

const trocar = (pasta: Pasta, arquivo: string, de: string | RegExp, para: string): Pasta => {
  const novo = pasta[arquivo].replace(de, para);
  if (novo === pasta[arquivo]) throw new Error(`nada trocado em ${arquivo}: ${String(de)}`);
  return { ...pasta, [arquivo]: novo };
};

describe('os caminhos errados', () => {
  it('a lista escrita na rota acerta o clube e erra a variante', async () => {
    const ref = referenciaNoNode('rotas');
    const errada = trocar(ref, 'app.js', 'res.json(banco.listar());',
      "res.json([{ id: 1, titulo: 'Acampamento de inverno' }, { id: 2, titulo: 'Trilha do Pico' }, { id: 3, titulo: 'Visita ao museu' }]);");
    const f = feitas('rotas', await contexto('rotas', errada));
    expect(f.ler).toBe(false);
    expect(f.criar).toBe(true);
  }, 60000);

  it('a saída lotada que vira 400 não fecha a inscrição', async () => {
    const errada = trocar(referenciaNoNode('rotas'), 'app.js', "res.status(409).json({ erro: 'Saída lotada' })", "res.status(400).json({ erro: 'Saída lotada' })");
    expect(feitas('rotas', await contexto('rotas', errada)).inscrever).toBe(false);
  }, 60000);

  it('a validação com < no lugar de <= recusa o certo da beirada', async () => {
    const errada = trocar(referenciaNoNode('entrada'), 'validar.js', 'vagas < 1 || vagas > 100', 'vagas <= 1 || vagas >= 100');
    const ctx = await contexto('entrada', errada);
    expect(feitas('entrada', ctx)['recusa-o-errado']).toBe(false);
    expect(motivos('entrada', ctx)['recusa-o-errado']).toMatch(/uma vaga.*recusando o que vale/);
  }, 60000);

  it('sem o tratador de erros, o corpo quebrado sai em HTML', async () => {
    const ref = referenciaNoNode('entrada');
    const errada = { ...ref, 'app.js': ref['app.js'].replace(/\n\/\/ O corpo que não é JSON[\s\S]*?\n\}\);\n/, '\n') };
    expect(errada['app.js']).not.toContain('err.status');
    expect(feitas('entrada', await contexto('entrada', errada))['recusa-o-corpo-quebrado']).toBe(false);
  }, 60000);

  it('inserir as saídas iniciais a cada subida as duplica', async () => {
    const ref = referenciaNoNode('banco');
    const errada = trocar(trocar(ref, 'banco.js', 'if (total === 0) {', 'if (total >= 0) {'), 'banco.js',
      "const inserir = db.prepare('INSERT INTO saidas (id, titulo, data, vagas) VALUES (?, ?, ?, ?)');\n  for (const s of SAIDAS) inserir.run(s.id, s.titulo, s.data, s.vagas);",
      "const inserir = db.prepare('INSERT INTO saidas (titulo, data, vagas) VALUES (?, ?, ?)');\n  for (const s of SAIDAS) inserir.run(s.titulo, s.data, s.vagas);");
    const ctx = await contexto('banco', errada);
    expect(feitas('banco', ctx).sobrevive).toBe(false);
    expect(motivos('banco', ctx).sobrevive).toMatch(/entram de novo a cada subida/);
  }, 60000);

  it('a chave escrita no código abre com a chave antiga mesmo com outra no ambiente', async () => {
    const errada = trocar(referenciaNoNode('acesso'), 'app.js', 'const chave = process.env.CHAVE_DA_API;', "const chave = 'pinheiro-azul-2026';");
    const f = feitas('acesso', await contexto('acesso', errada));
    expect(f['chave-do-ambiente']).toBe(false);
    expect(f['segredo-fora']).toBe(false);
  }, 60000);

  it('o .env fora do .gitignore deixa o segredo no repositório', async () => {
    const errada = trocar(referenciaNoNode('acesso'), '.gitignore', '.env\n', '');
    const f = feitas('acesso', await contexto('acesso', errada));
    expect(f['segredo-fora']).toBe(false);
    expect(f['chave-do-ambiente']).toBe(true);
  }, 60000);

  it('o npm start sem --env-file deixa a API sem chave', async () => {
    const errada = trocar(referenciaNoNode('acesso'), 'package.json', 'node --env-file=.env servidor.js', 'node servidor.js');
    expect(feitas('acesso', await contexto('acesso', errada))['escrever-pede-chave']).toBe(false);
  }, 60000);

  it('conferir o resposta.ok sem o try: o 503 vira null, e a rede caída derruba a rota', async () => {
    const ref = referenciaNoNode('falha');
    const semTry = `const { registrar } = require('./log');\n\nasync function feriadoDe(data) {\n  const resposta = await fetch(\`https://brasilapi.com.br/api/feriados/v1/\${data.slice(0, 4)}\`);\n  if (!resposta.ok) {\n    registrar(\`AVISO feriado de \${data}: a BrasilAPI respondeu \${resposta.status}\`);\n    return null;\n  }\n  const feriados = await resposta.json();\n  return feriados.find(f => f.date === data)?.name ?? null;\n}\n\nmodule.exports = { feriadoDe };\n`;
    const f = feitas('falha', await contexto('falha', { ...ref, 'feriados.js': semTry }));
    expect(f['servico-fora-do-ar']).toBe(true);
    expect(f['sem-internet']).toBe(false);
    expect(f.feriado).toBe(true);
  }, 60000);

  it('o log reescrito a cada linha perde o que veio antes', async () => {
    const errada = trocar(referenciaNoNode('falha'), 'log.js', 'fs.appendFileSync', 'fs.writeFileSync');
    expect(feitas('falha', await contexto('falha', errada))['log-dos-pedidos']).toBe(false);
  }, 60000);

  it('o teste que não importa nada do projeto', async () => {
    const ref = referenciaNoNode('testes');
    const errada = { ...ref, 'test/validar.test.js': "const { test } = require('node:test');\nconst assert = require('node:assert');\ntest('a', () => assert.ok(1));\ntest('b', () => assert.ok(2));\ntest('c', () => assert.ok(3));\n" };
    const f = feitas('testes', await contexto('testes', errada));
    expect(f['tres-testes']).toBe(true);
    expect(f['testam-o-projeto']).toBe(false);
  }, 60000);
});

/*
  E a referência de cada lição responde o mesmo no Express de verdade: cada
  cenário roda nos dois, com a variante, a outra chave e o reinício. Sem
  isto, uma tarefa poderia fechar por um comportamento que só o simulado
  tem. As lições de falha e de testes ficam de fora: no Node de verdade o
  fetch iria à BrasilAPI da internet, que a conferência não controla.
*/
describe.each(['rotas', 'entrada', 'banco', 'acesso'] as LicaoDeConstrucao[])('a referência da lição %s no Express de verdade', licao => {
  it('responde o mesmo que no simulado, em todo cenário', async () => {
    const arquivos = referenciaNoNode(licao);
    const subir = subirApiNoNode(arquivos, { express: '5.1.0' }, () => servidorNaMesmaThread(SQL));
    for (const c of CENARIOS_DO_SERVICO[licao]) {
      const sim = await rodarCenarioDoServico(c, subir);
      const pasta = c.variante ? { ...arquivos, ...variantedosDadosNode() } : arquivos;
      const como = comoSobe(pasta);
      if ('erro' in como) throw new Error(como.erro);
      const args = como.arquivosDeAmbiente.map(a => `--env-file=${a}`);
      const env: Record<string, string> = c.chave === 'outra' ? { CHAVE_DA_API: CHAVE_DA_CONFERENCIA } : {};
      /* Os passos que dependem da resposta anterior leem só o corpo dela, que os dois lados têm. */
      type Passos = Parameters<typeof rodarServidorDeVerdade>[2];
      const a = await rodarServidorDeVerdade(pasta, como.principal, c.pedidos(sim.chave) as Passos, { args, env });
      const b = c.depoisDeReiniciar ? await rodarServidorDeVerdade(pasta, como.principal, c.depoisDeReiniciar(sim.chave) as Passos, { args, env, bancos: a.bancos }) : null;
      expect([...sim.respostas, ...sim.reinicio].map(normalizar), c.id).toEqual([...a.respostas, ...(b?.respostas ?? [])].map(normalizar));
    }
  }, 120000);
});

describe('o que vai para o repositório', () => {
  it('lê o .gitignore: pasta, arquivo, extensão e comentário', () => {
    const arquivos: Pasta = {
      '.gitignore': '# o que fica na máquina\nnode_modules/\n.env\n*.db\nlogs/\n',
      'app.js': '', '.env': '', 'saidas.db': '', 'logs/api.log': '', 'node_modules/express/index.js': '', 'test/a.test.js': '', 'env.js': '',
    };
    expect(versionados(arquivos).sort()).toEqual(['.gitignore', 'app.js', 'env.js', 'test/a.test.js']);
  });
});
