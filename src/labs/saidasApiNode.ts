import type { Pasta } from './nodeSimulado';
import { SAIDAS_DO_CLUBE, SAIDAS_DA_VARIANTE, CHAVE_DE_EXEMPLO, type SaidaInicial, type EtapaDoServico } from './projetoDeServidor';

/**
 * A API das saídas do clube, em Node, etapa por etapa.
 *
 * Cada lição de construção da CC-BE006 parte da etapa em que a anterior
 * chegou, e é desta lista que as duas saem: a partida de uma lição é a
 * chegada da outra, e a referência que fecha as tarefas de uma é o modelo
 * da seguinte. Escrever cada etapa à mão em dois lugares deixaria a lição
 * seguinte partir de um projeto que a anterior nunca produziu.
 *
 * As três linguagens do Serviço escrevem a mesma API — as mesmas rotas, os
 * mesmos códigos, os mesmos nomes de campo —, porque as tarefas são escritas
 * uma vez e conferidas pelo que a API responde. O jeito de cada uma é dela:
 * aqui é o Express da CC-BE001, o `node:sqlite` e o `node:test`.
 */

const ORDEM: EtapaDoServico[] = ['comeco', 'rotas', 'entrada', 'banco', 'acesso', 'falha', 'testes'];
const ja = (etapa: EtapaDoServico, desde: EtapaDoServico) => ORDEM.indexOf(etapa) >= ORDEM.indexOf(desde);

export const ARQUIVO_DOS_DADOS_NODE = 'dados.js';
export const APP_NODE = 'app.js';

export function dadosEmJs(saidas: SaidaInicial[]): string {
  const linhas = saidas.map(s => `  { id: ${s.id}, titulo: '${s.titulo}', data: '${s.data}', vagas: ${s.vagas} },`);
  return `// As saídas que o clube já tem marcadas quando a API sobe pela primeira vez.\nconst SAIDAS = [\n${linhas.join('\n')}\n];\n\nmodule.exports = { SAIDAS };\n`;
}

function pacote(etapa: EtapaDoServico): string {
  const start = ja(etapa, 'acesso') ? 'node --env-file=.env servidor.js' : 'node servidor.js';
  return `${JSON.stringify({
    name: 'saidas-api', version: '1.0.0', private: true,
    scripts: { start, test: 'node --test' },
    dependencies: { express: '^5.1.0' },
  }, null, 2)}\n`;
}

const SERVIDOR = `const app = require('./app');

app.listen(3000, () => {
  console.log('API das saídas ouvindo em http://localhost:3000');
});
`;

const VALIDAR = `// As regras de cada campo, num lugar só: a rota que cria e a que atualiza
// recusam a mesma coisa, e os testes conferem as duas de uma vez.

const FORMATO_DA_DATA = /^\\d{4}-\\d{2}-\\d{2}$/;

/** A data precisa estar escrita como AAAA-MM-DD e existir no calendário. */
function dataExiste(texto) {
  if (typeof texto !== 'string' || !FORMATO_DA_DATA.test(texto)) return false;
  const [ano, mes, dia] = texto.split('-').map(Number);
  const d = new Date(Date.UTC(ano, mes - 1, dia));
  return d.getUTCFullYear() === ano && d.getUTCMonth() === mes - 1 && d.getUTCDate() === dia;
}

function validarSaida(corpo) {
  if (!corpo || typeof corpo !== 'object' || Array.isArray(corpo)) return ['O corpo precisa ser um objeto JSON'];
  const erros = [];
  const { titulo, data, vagas } = corpo;
  if (typeof titulo !== 'string' || titulo.trim() === '') erros.push('titulo é obrigatório');
  else if (titulo.trim().length > 80) erros.push('titulo passa de 80 caracteres');
  if (!dataExiste(data)) erros.push('data precisa ser uma data real, no formato AAAA-MM-DD');
  if (!Number.isInteger(vagas) || vagas < 1 || vagas > 100) erros.push('vagas precisa ser um número inteiro de 1 a 100');
  return erros;
}

function validarInscricao(corpo) {
  if (!corpo || typeof corpo !== 'object' || Array.isArray(corpo)) return ['O corpo precisa ser um objeto JSON'];
  const { nome } = corpo;
  if (typeof nome !== 'string' || nome.trim() === '') return ['nome é obrigatório'];
  if (nome.trim().length > 60) return ['nome passa de 60 caracteres'];
  return [];
}

module.exports = { dataExiste, validarSaida, validarInscricao };
`;

function banco(etapa: EtapaDoServico): string {
  const feriado = ja(etapa, 'falha');
  return `const { DatabaseSync } = require('node:sqlite');
const { SAIDAS } = require('./dados');

// O banco mora no arquivo saidas.db: parar e subir de novo não apaga nada.
const db = new DatabaseSync('saidas.db');
db.exec(\`
  CREATE TABLE IF NOT EXISTS saidas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    titulo TEXT NOT NULL,
    data TEXT NOT NULL,
    vagas INTEGER NOT NULL${feriado ? ',\n    feriado TEXT' : ''}
  );
  CREATE TABLE IF NOT EXISTS inscricoes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    saidaId INTEGER NOT NULL REFERENCES saidas(id) ON DELETE CASCADE,
    nome TEXT NOT NULL
  );
\`);
db.exec('PRAGMA foreign_keys = ON');

// As saídas iniciais entram só na primeira vez: subir de novo não as duplica.
const { total } = db.prepare('SELECT count(*) AS total FROM saidas').get();
if (total === 0) {
  const inserir = db.prepare('INSERT INTO saidas (id, titulo, data, vagas) VALUES (?, ?, ?, ?)');
  for (const s of SAIDAS) inserir.run(s.id, s.titulo, s.data, s.vagas);
}

const listar = () => db.prepare('SELECT * FROM saidas ORDER BY data, id').all();
const buscar = id => db.prepare('SELECT * FROM saidas WHERE id = ?').get(id);

function criar({ titulo, data, vagas${feriado ? ', feriado' : ''} }) {
  const r = db.prepare('INSERT INTO saidas (titulo, data, vagas${feriado ? ', feriado' : ''}) VALUES (?, ?, ?${feriado ? ', ?' : ''})')
    .run(titulo, data, vagas${feriado ? ', feriado' : ''});
  return buscar(r.lastInsertRowid);
}

function atualizar(id, { titulo, data, vagas${feriado ? ', feriado' : ''} }) {
  const r = db.prepare('UPDATE saidas SET titulo = ?, data = ?, vagas = ?${feriado ? ', feriado = ?' : ''} WHERE id = ?')
    .run(titulo, data, vagas, ${feriado ? 'feriado, ' : ''}id);
  return r.changes === 0 ? null : buscar(id);
}

const apagar = id => db.prepare('DELETE FROM saidas WHERE id = ?').run(id).changes > 0;

const inscritos = saidaId => db.prepare('SELECT * FROM inscricoes WHERE saidaId = ? ORDER BY id').all(saidaId);

function inscrever(saidaId, nome) {
  const r = db.prepare('INSERT INTO inscricoes (saidaId, nome) VALUES (?, ?)').run(saidaId, nome);
  return db.prepare('SELECT * FROM inscricoes WHERE id = ?').get(r.lastInsertRowid);
}

module.exports = { listar, buscar, criar, atualizar, apagar, inscritos, inscrever };
`;
}

/** A versão em memória, de antes do banco: some ao parar o servidor. */
const MEMORIA = `const { SAIDAS } = require('./dados');

// Por enquanto as saídas moram na memória: parar o servidor apaga o que mudou.
const saidas = SAIDAS.map(s => ({ ...s }));
const inscricoes = [];
let proximaSaida = Math.max(0, ...saidas.map(s => s.id)) + 1;
let proximaInscricao = 1;

const listar = () => [...saidas].sort((a, b) => a.data.localeCompare(b.data) || a.id - b.id);
const buscar = id => saidas.find(s => s.id === id);

function criar({ titulo, data, vagas }) {
  const nova = { id: proximaSaida++, titulo, data, vagas };
  saidas.push(nova);
  return nova;
}

function atualizar(id, { titulo, data, vagas }) {
  const s = buscar(id);
  if (!s) return null;
  Object.assign(s, { titulo, data, vagas });
  return s;
}

function apagar(id) {
  const i = saidas.findIndex(s => s.id === id);
  if (i < 0) return false;
  saidas.splice(i, 1);
  return true;
}

const inscritos = saidaId => inscricoes.filter(x => x.saidaId === saidaId);

function inscrever(saidaId, nome) {
  const nova = { id: proximaInscricao++, saidaId, nome };
  inscricoes.push(nova);
  return nova;
}

module.exports = { listar, buscar, criar, atualizar, apagar, inscritos, inscrever };
`;

const LOG = `const fs = require('node:fs');

// O log mora num arquivo, e não só no terminal: o terminal some quando o
// servidor para, e o arquivo continua lá para quem precisar consultar.
fs.mkdirSync('logs', { recursive: true });

function registrar(texto) {
  fs.appendFileSync('logs/api.log', \`\${new Date().toISOString()} \${texto}\\n\`);
}

module.exports = { registrar };
`;

const FERIADOS = `const { registrar } = require('./log');

// Consulta a BrasilAPI para saber se a data da saída cai num feriado
// nacional. Se o serviço falhar — fora do ar, ou sem internet —, a saída é
// criada assim mesmo, sem o feriado, e o log registra o que aconteceu.
async function feriadoDe(data) {
  const ano = data.slice(0, 4);
  try {
    const resposta = await fetch(\`https://brasilapi.com.br/api/feriados/v1/\${ano}\`);
    if (!resposta.ok) throw new Error(\`a BrasilAPI respondeu \${resposta.status}\`);
    const feriados = await resposta.json();
    return feriados.find(f => f.date === data)?.name ?? null;
  } catch (e) {
    registrar(\`AVISO feriado de \${data} não consultado: \${e.message}\`);
    return null;
  }
}

module.exports = { feriadoDe };
`;

function app(etapa: EtapaDoServico): string {
  const valida = ja(etapa, 'entrada');
  const chave = ja(etapa, 'acesso');
  const falha = ja(etapa, 'falha');
  const p: string[] = [];
  p.push(`const express = require('express');`);
  p.push(`const banco = require('./${ja(etapa, 'banco') ? 'banco' : 'memoria'}');`);
  if (valida) p.push(`const { validarSaida, validarInscricao } = require('./validar');`);
  if (falha) p.push(`const { feriadoDe } = require('./feriados');\nconst { registrar } = require('./log');`);
  p.push('');
  p.push('const app = express();\napp.use(express.json());');
  if (falha) {
    p.push(`
// Cada pedido vira uma linha no log quando a resposta sai: método, caminho e código.
app.use((req, res, next) => {
  res.on('finish', () => registrar(\`\${req.method} \${req.originalUrl} \${res.statusCode}\`));
  next();
});`);
  }
  if (chave) {
    p.push(`
// Quem muda as saídas precisa da chave. Ela vem do ambiente, e não do
// código: o .env fica fora do repositório.
function exigirChave(req, res, next) {
  const chave = process.env.CHAVE_DA_API;
  if (!chave || req.get('authorization') !== \`Bearer \${chave}\`) {
    return res.status(401).json({ erro: 'Chave de acesso ausente ou errada' });
  }
  next();
}`);
  }
  const protegida = chave ? 'exigirChave, ' : '';
  const assincrona = falha ? 'async ' : '';
  const campos = falha
    ? `const { titulo, data, vagas } = req.body;\n  const feriado = await feriadoDe(data);\n  `
    : 'const { titulo, data, vagas } = req.body;\n  ';
  const objeto = falha ? '{ titulo: titulo.trim(), data, vagas, feriado }' : valida ? '{ titulo: titulo.trim(), data, vagas }' : '{ titulo, data, vagas }';
  const checarSaida = valida ? `const erros = validarSaida(req.body);\n  if (erros.length > 0) return res.status(400).json({ erros });\n  ` : '';
  const checarInscricao = valida ? `const erros = validarInscricao(req.body);\n  if (erros.length > 0) return res.status(400).json({ erros });\n  ` : '';
  const nome = valida ? 'req.body.nome.trim()' : 'req.body.nome';
  p.push(`
const idDe = req => Number(req.params.id);
const naoAchou = res => res.status(404).json({ erro: 'Saída não encontrada' });

app.get('/saidas', (req, res) => {
  res.json(banco.listar());
});

app.get('/saidas/:id', (req, res) => {
  const saida = banco.buscar(idDe(req));
  if (!saida) return naoAchou(res);
  res.json(saida);
});

app.post('/saidas', ${protegida}${assincrona}(req, res) => {
  ${checarSaida}${campos}const nova = banco.criar(${objeto});
  res.status(201).location(\`/saidas/\${nova.id}\`).json(nova);
});

app.put('/saidas/:id', ${protegida}${assincrona}(req, res) => {
  if (!banco.buscar(idDe(req))) return naoAchou(res);
  ${checarSaida}${campos}res.json(banco.atualizar(idDe(req), ${objeto}));
});

app.delete('/saidas/:id', ${protegida}(req, res) => {
  if (!banco.apagar(idDe(req))) return naoAchou(res);
  res.status(204).end();
});

app.get('/saidas/:id/inscricoes', (req, res) => {
  if (!banco.buscar(idDe(req))) return naoAchou(res);
  res.json(banco.inscritos(idDe(req)));
});

// Inscrever-se é de quem vai: não pede a chave. Saída cheia é 409, conflito
// com o estado dela, e não erro de quem pediu.
app.post('/saidas/:id/inscricoes', (req, res) => {
  const saida = banco.buscar(idDe(req));
  if (!saida) return naoAchou(res);
  ${checarInscricao}if (banco.inscritos(saida.id).length >= saida.vagas) {
    return res.status(409).json({ erro: 'Saída lotada' });
  }
  res.status(201).json(banco.inscrever(saida.id, ${nome}));
});`);
  if (valida) {
    p.push(`
// O corpo que não é JSON chega aqui, vindo do express.json: é erro de quem
// pediu, e não do servidor.
app.use((err, req, res, next) => {
  const status = err.status ?? 500;
  res.status(status).json({ erro: status === 400 ? 'O corpo não é um JSON válido' : 'Erro no servidor' });
});`);
  }
  p.push('\nmodule.exports = app;\n');
  return p.join('\n');
}

/** A versão de partida: só a rota que lista, e a memória. */
const APP_DO_COMECO = `const express = require('express');
const banco = require('./memoria');

const app = express();
app.use(express.json());

app.get('/saidas', (req, res) => {
  res.json(banco.listar());
});

// Faltam as rotas de buscar uma saída, criar, atualizar, apagar e inscrever.

module.exports = app;
`;

const TESTES = `const { test } = require('node:test');
const assert = require('node:assert');
const { dataExiste, validarSaida, validarInscricao } = require('../validar');

const valida = { titulo: 'Acampamento de inverno', data: '2026-07-10', vagas: 30 };

test('aceita uma saída certa', () => {
  assert.deepStrictEqual(validarSaida(valida), []);
});

test('recusa a data que não existe no calendário', () => {
  assert.strictEqual(dataExiste('2026-02-30'), false);
  assert.strictEqual(dataExiste('2028-02-29'), true);
});

test('recusa vagas fora de 1 a 100', () => {
  assert.strictEqual(validarSaida({ ...valida, vagas: 0 }).length, 1);
  assert.strictEqual(validarSaida({ ...valida, vagas: '10' }).length, 1);
});

test('recusa a inscrição sem nome', () => {
  assert.strictEqual(validarInscricao({ nome: '   ' }).length, 1);
});
`;

/** A pasta do projeto numa etapa. */
export function projetoNodeDaEtapa(etapa: EtapaDoServico, saidas: SaidaInicial[] = SAIDAS_DO_CLUBE): Pasta {
  const pasta: Pasta = {
    'package.json': pacote(etapa),
    'servidor.js': SERVIDOR,
    [APP_NODE]: etapa === 'comeco' ? APP_DO_COMECO : app(etapa),
    [ARQUIVO_DOS_DADOS_NODE]: dadosEmJs(saidas),
    '.gitignore': ja(etapa, 'acesso') ? 'node_modules/\n.env\nsaidas.db\nlogs/\n' : 'node_modules/\nsaidas.db\n',
  };
  if (ja(etapa, 'banco')) pasta['banco.js'] = banco(etapa);
  else pasta['memoria.js'] = MEMORIA;
  if (ja(etapa, 'entrada')) pasta['validar.js'] = VALIDAR;
  if (ja(etapa, 'acesso')) pasta['.env'] = `CHAVE_DA_API=${CHAVE_DE_EXEMPLO}\n`;
  if (ja(etapa, 'falha')) { pasta['log.js'] = LOG; pasta['feriados.js'] = FERIADOS; }
  if (ja(etapa, 'testes')) pasta['test/validar.test.js'] = TESTES;
  return pasta;
}

export const variantedosDadosNode = () => ({ [ARQUIVO_DOS_DADOS_NODE]: dadosEmJs(SAIDAS_DA_VARIANTE) });
