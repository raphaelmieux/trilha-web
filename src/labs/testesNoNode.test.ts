import { describe, it, expect } from 'vitest';
import { executarTestesNode } from './rodarTestesNoNode';
import { arquivosDeTeste } from './testesNoNode';
import { executarNode, type Pasta } from './nodeSimulado';
import { rodarNoNode, rodarTestesNoNode } from './nodeDeVerdade';

/*
  O `node --test` simulado, conferido contra o de verdade.

  O teste é o que diz à pessoa que o programa dela funciona, e o que ele
  escreve quando falha é o que ela lê para consertar. Cada caso roda nos dois
  e compara o texto inteiro, menos o que muda de máquina para máquina: as
  durações, e o rastro e as propriedades do erro depois da primeira linha
  "at" — o de verdade cita a pasta temporária e as linhas de dentro do Node.
*/

function normalizar(saida: string): string {
  const fora: string[] = [];
  let pulando = false;
  for (const l of saida.split('\n')) {
    if (/^\s+at /.test(l)) { pulando = true; continue; }
    if (pulando) {
      if (l === '' || /^test at /.test(l)) pulando = false;
      else continue;
    }
    fora.push(l
      .replace(/\((\d+(?:\.\d+)?)ms\)/g, '(Nms)')
      .replace(/^ℹ duration_ms .*/, 'ℹ duration_ms N'));
  }
  return fora.join('\n').replace(/\n+$/, '\n');
}

const CASOS: [string, Pasta][] = [
  ['três testes que passam', {
    'validar.js': "function dataValida(t) { return /^\\d{4}-\\d{2}-\\d{2}$/.test(t) && !Number.isNaN(Date.parse(t)); }\nmodule.exports = { dataValida };\n",
    'validar.test.js': "const test = require('node:test');\nconst assert = require('node:assert');\nconst { dataValida } = require('./validar');\n\ntest('aceita uma data certa', () => {\n  assert.strictEqual(dataValida('2026-04-21'), true);\n});\n\ntest('recusa texto', () => {\n  assert.strictEqual(dataValida('amanhã'), false);\n});\n\ntest('recusa o dia que não existe', () => {\n  assert.ok(!dataValida('2026-13-01'));\n});\n",
  }],
  ['os que falham escrevem por quê', {
    'conta.test.js': "const { test } = require('node:test');\nconst assert = require('node:assert');\n\ntest('soma', () => {\n  assert.strictEqual(1 + 1, 3);\n});\ntest('status', () => {\n  const resposta = { ok: false, status: 503 };\n  assert.ok(resposta.ok);\n});\ntest('o nome', () => {\n  assert.strictEqual('Campori', 'Camping');\n});\ntest('o objeto', () => {\n  assert.deepStrictEqual({ id: 1, vagas: 30 }, { id: 1, vagas: 31 });\n});\ntest('a lista', () => {\n  assert.deepStrictEqual([1, 2, 3], [1, 2]);\n});\ntest('com mensagem', () => {\n  assert.strictEqual(201, 400, 'o código devia ser 400');\n});\n",
  }],
  ['describe, it e os ganchos', {
    'test/api.test.js': "const { describe, it, before, after, beforeEach } = require('node:test');\nconst assert = require('node:assert/strict');\nconst { soma } = require('../conta');\nlet vezes = 0;\n\ndescribe('a conta', () => {\n  before(() => { vezes = 0; });\n  beforeEach(() => { vezes++; });\n  it('soma dois', () => { assert.equal(soma(1, 1), 2); });\n  it('soma negativos', async () => {\n    await new Promise(r => setTimeout(r, 20));\n    assert.equal(soma(-1, -1), -2);\n  });\n  after(() => { assert.equal(vezes, 2); });\n});\n",
    'conta.js': 'exports.soma = (a, b) => a + b;\n',
  }],
  ['lança, e não lança', {
    'erros.test.js': "import test from 'node:test';\nimport assert from 'node:assert';\n\nfunction vagas(n) { if (!Number.isInteger(n) || n < 1) throw new RangeError('vagas inválidas'); return n; }\n\ntest('recusa zero', () => {\n  assert.throws(() => vagas(0), RangeError);\n});\ntest('a mensagem', () => {\n  assert.throws(() => vagas(-1), /inválidas/);\n});\ntest('esperava lançar', () => {\n  assert.throws(() => vagas(3));\n});\n",
  }],
  ['o teste conversa com o servidor e o fecha', {
    'app.js': "const http = require('http');\nmodule.exports = http.createServer((req, res) => {\n  res.writeHead(req.url === '/saidas' ? 200 : 404, { 'content-type': 'application/json' });\n  res.end(req.url === '/saidas' ? '[]' : '{\"erro\":\"não achei\"}');\n});\n",
    'app.test.js': "const { test, before, after } = require('node:test');\nconst assert = require('node:assert');\nconst app = require('./app');\nlet base;\nbefore(() => new Promise(ok => { app.listen(0, () => { base = `http://localhost:${app.address().port}`; ok(); }); }));\nafter(() => { app.close(); });\n\ntest('a lista começa vazia', async () => {\n  const r = await fetch(`${base}/saidas`);\n  assert.strictEqual(r.status, 200);\n  assert.deepStrictEqual(await r.json(), []);\n});\ntest('o que não existe é 404', async () => {\n  const r = await fetch(`${base}/nada`);\n  assert.strictEqual(r.status, 404);\n});\n",
  }],
  ['nenhum arquivo de teste', { 'app.js': "console.log('oi');\n" }],
];

describe('o node --test simulado escreve o que o de verdade escreve', () => {
  it.each(CASOS)('%s', async (_, pasta) => {
    const simulado = await executarTestesNode(pasta);
    const deVerdade = rodarTestesNoNode(pasta);
    expect(normalizar(simulado.saida)).toBe(normalizar(deVerdade.saida));
    expect(simulado.codigo).toBe(deVerdade.codigo);
  }, 60000);
});

describe('o que só o simulado precisa garantir', () => {
  it('acha os arquivos pelos padrões do Node, fora do node_modules', () => {
    expect(arquivosDeTeste([
      'app.js', 'app.test.js', 'saidas-test.js', 'saidas_test.mjs', 'test-validar.js', 'test.js',
      'test/api.js', 'test/sub/b.cjs', 'node_modules/x/a.test.js', 'testes.js', 'contest.js',
    ])).toEqual(['app.test.js', 'saidas-test.js', 'saidas_test.mjs', 'test-validar.js', 'test.js', 'test/api.js', 'test/sub/b.cjs']);
  });

  it('o arquivo que deixa o servidor ouvindo é encerrado, e o terminal diz por quê', async () => {
    const r = await executarTestesNode({
      'a.test.js': "const { test } = require('node:test');\nconst http = require('http');\nhttp.createServer(() => {}).listen(4000);\ntest('sobe', () => {});\n",
    });
    expect(r.saida).toMatch(/\[simulador\] a\.test\.js deixou um servidor ouvindo/);
    expect(r.codigo).toBe(1);
    expect(r.testes).toEqual([{ arquivo: 'a.test.js', nome: 'sobe', estado: 'ok' }]);
  });

  it('o arquivo que cai ao carregar conta como um teste que falhou', async () => {
    const r = await executarTestesNode({ 'a.test.js': "require('./nao-existe');\n" });
    expect(r.contagem).toMatchObject({ tests: 1, fail: 1 });
    expect(r.saida).toMatch(/✖ a\.test\.js/);
    expect(r.saida).toMatch(/Cannot find module '\.\/nao-existe'/);
  });

  it('o log em subpasta: escreve depois do mkdirSync, e recusa antes', async () => {
    const programa = "const fs = require('fs');\ntry { fs.appendFileSync('logs/api.log', 'a\\n'); } catch (e) { console.log(e.code); }\nfs.mkdirSync('logs', { recursive: true });\nfs.appendFileSync('logs/api.log', 'GET /saidas 200\\n');\nconsole.log(fs.existsSync('logs'), fs.readFileSync('logs/api.log', 'utf8'));\n";
    const simulado = await executarNode({ 'programa.js': programa }, 'programa.js');
    const deVerdade = rodarNoNode({ 'programa.js': programa }, 'programa.js');
    expect(simulado.saida).toBe(deVerdade.saida);
    expect(simulado.pasta['logs/api.log']).toBe('GET /saidas 200\n');
  });
});
