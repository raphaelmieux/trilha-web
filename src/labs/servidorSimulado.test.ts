import { describe, it, expect, beforeAll } from 'vitest';
import initSqlJs from 'sql.js';
import { iniciarNode, lerArquivoDeAmbiente, type Pasta } from './nodeSimulado';
import { rodarServidorDeVerdade } from './servidorDeVerdade';
import type { PedidoHttp, RespostaHttp } from './servidorSimulado';
import type { MotorSqlJs } from './sqliteNoNode';
import { etagFraco } from './etag';

/*
  O servidor simulado da CC-BE001, contra o Express 5 de verdade.

  Cada caso sobe o mesmo programa nos dois — aqui, e no `node` da máquina
  com o Express instalado como dependência de desenvolvimento — e manda os
  mesmos pedidos. O código, a mensagem, os cabeçalhos e o corpo têm de
  bater, e o terminal também.

  Três coisas ficam de fora da comparação, porque mudam a cada execução e
  não dizem nada sobre o programa: o Date, o Connection e o Keep-Alive; as
  linhas "at ..." das pilhas, cujos caminhos são de dentro do Express; e o
  tamanho da página de erro, que é o tamanho dessas mesmas linhas.
*/

let SQL: MotorSqlJs;
beforeAll(async () => { SQL = await initSqlJs(); });

const MODULOS = { express: '5.1.0' };

const pedido = (metodo: string, caminho: string, corpo = '', tipo = 'application/json', extra: [string, string][] = []): PedidoHttp => ({
  metodo, caminho, porta: 3000, corpo,
  cabecalhos: [['accept', '*/*'], ...(corpo ? [['content-type', tipo], ['content-length', String(new TextEncoder().encode(corpo).length)]] as [string, string][] : []), ...extra],
});

type Normalizada = { status: number; mensagem: string; cabecalhos: string[]; corpo: string } | { falha: string };

const SEM_ORDEM = new Set(['date', 'connection', 'keep-alive']);
function normalizar(r: RespostaHttp | { falha: string }): Normalizada {
  if ('falha' in r) return { falha: r.falha };
  const erroHtml = /<pre>/.test(r.corpo);
  const doDisco = r.cabecalhos.some(([k]) => k.toLowerCase() === 'accept-ranges');
  const cab = r.cabecalhos
    .map(([k, v]) => [k.toLowerCase(), v] as const)
    .filter(([k]) => !SEM_ORDEM.has(k) && !(erroHtml && k === 'content-length') && !(doDisco && (k === 'etag' || k === 'last-modified')))
    .map(([k, v]) => `${k}: ${v}`)
    .sort();
  const corpo = r.corpo.replace(/<br> &nbsp; &nbsp;at [^<]*/g, '');
  return { status: r.status, mensagem: r.mensagem, cabecalhos: cab, corpo };
}

/*
  O bloco de lugar — arquivo e linha, a linha de código e a seta — fica de
  fora: no erro que nasce dentro do Express, o Node de verdade aponta para o
  `node_modules`, e o simulado aponta para a linha do programa que chamou,
  que é onde está o que se conserta. A mensagem embaixo é comparada.
*/
function semBlocoDeLugar(linhas: string[]): string[] {
  const r: string[] = [];
  for (let i = 0; i < linhas.length; i++) {
    if (/^\S+\.(c?js):\d+$/.test(linhas[i]) && /^\s*\^+\s*$/.test(linhas[i + 2] ?? '')) { i += 2; continue; }
    r.push(linhas[i]);
  }
  return r;
}

function normalizarSaida(s: string): string[] {
  return semBlocoDeLugar(s.replace(/\/tmp\/servidor-de-verdade-[^/]+\//g, '').split('\n'))
    .filter(l => !/^\s+at /.test(l) && !/^Node\.js v/.test(l) && !/^\s*originalPath:/.test(l) && !/^\}$/.test(l) && l.trim() !== '')
    .map(l => l.replace(/ \{$/, ''))
    .sort();
}

interface Caso {
  nome: string;
  arquivos: Pasta;
  principal?: string;
  pedidos: PedidoHttp[];
  env?: string;
  /** Roda duas vezes, com o banco da primeira passando para a segunda: é parar e subir de novo. */
  segundaVez?: PedidoHttp[];
}

async function noSimulado(c: Caso) {
  const env = c.env ? lerArquivoDeAmbiente(c.env) : undefined;
  const rodar = async (pedidos: PedidoHttp[], bancos?: Record<string, Uint8Array>) => {
    const p = await iniciarNode(c.arquivos, c.principal ?? 'servidor.js', { modulos: MODULOS, sqlite: SQL, env, bancos });
    const respostas = [];
    for (const x of pedidos) respostas.push(await p.pedir(x));
    p.parar();
    return { respostas, ...p.resultado() };
  };
  const a = await rodar(c.pedidos);
  const b = c.segundaVez ? await rodar(c.segundaVez, a.bancos) : null;
  return { respostas: [...a.respostas, ...(b?.respostas ?? [])], saida: a.saida + (a.erro ? `${a.erro}\n` : '') + (b ? b.saida + (b.erro ?? '') : '') };
}

async function deVerdade(c: Caso) {
  const args = c.env ? ['--env-file=.env'] : [];
  const arquivos = c.env ? { ...c.arquivos, '.env': c.env } : c.arquivos;
  const a = await rodarServidorDeVerdade(arquivos, c.principal ?? 'servidor.js', c.pedidos, { args });
  const b = c.segundaVez ? await rodarServidorDeVerdade(arquivos, c.principal ?? 'servidor.js', c.segundaVez, { args, bancos: a.bancos }) : null;
  return { respostas: [...a.respostas, ...(b?.respostas ?? [])], saida: a.saida + (b?.saida ?? '') };
}

const CASOS: Caso[] = [
  {
    nome: 'o primeiro servidor, a rota que não existe e o HEAD',
    arquivos: {
      'servidor.js': `const express = require('express');
const app = express();
app.get('/', (req, res) => {
  res.send('Olá, clube!');
});
app.listen(3000, () => {
  console.log('Servidor ouvindo na porta 3000');
});
`,
    },
    pedidos: [pedido('GET', '/'), pedido('GET', '/nada'), pedido('HEAD', '/'), pedido('POST', '/'), pedido('GET', '/a%20b?x=1')],
  },
  {
    nome: 'as rotas de um cadastro, com parâmetros, busca e códigos',
    arquivos: {
      'servidor.js': `const express = require('express');
const app = express();
app.use(express.json());
let proximo = 3;
const membros = [{ id: 1, nome: 'Ana', unidade: 'Águia' }, { id: 2, nome: 'Bia', unidade: 'Onça' }];
app.get('/membros', (req, res) => {
  const { unidade } = req.query;
  res.json(unidade ? membros.filter(m => m.unidade === unidade) : membros);
});
app.get('/membros/:id', (req, res) => {
  const m = membros.find(x => x.id === Number(req.params.id));
  if (!m) return res.status(404).json({ erro: 'Membro não encontrado' });
  res.json(m);
});
app.post('/membros', (req, res) => {
  const { nome, unidade } = req.body ?? {};
  if (!nome) return res.status(400).json({ erro: 'O nome é obrigatório' });
  const novo = { id: proximo++, nome, unidade };
  membros.push(novo);
  res.status(201).location('/membros/' + novo.id).json(novo);
});
app.put('/membros/:id', (req, res) => {
  const m = membros.find(x => x.id === Number(req.params.id));
  if (!m) return res.sendStatus(404);
  Object.assign(m, req.body);
  res.json(m);
});
app.delete('/membros/:id', (req, res) => {
  const i = membros.findIndex(x => x.id === Number(req.params.id));
  if (i < 0) return res.status(404).send('não achei');
  membros.splice(i, 1);
  res.sendStatus(204);
});
app.listen(3000);
`,
    },
    pedidos: [
      pedido('GET', '/membros'),
      pedido('GET', '/membros?unidade=%C3%81guia'),
      pedido('GET', '/MEMBROS/2/'),
      pedido('GET', '/membros/9'),
      pedido('POST', '/membros', '{"nome":"Caio","unidade":"Lobo"}'),
      pedido('POST', '/membros', '{"unidade":"Lobo"}'),
      pedido('POST', '/membros', '{"nome": "Davi"'),
      pedido('POST', '/membros', '"Davi"'),
      pedido('POST', '/membros', 'nome=Davi', 'application/x-www-form-urlencoded'),
      pedido('PUT', '/membros/1', '{"unidade":"Tucano"}'),
      pedido('PUT', '/membros/7', '{"unidade":"Tucano"}'),
      pedido('DELETE', '/membros/2'),
      pedido('DELETE', '/membros/2'),
      pedido('GET', '/membros'),
    ],
  },
  {
    nome: 'o erro que sobe: lançado, rejeitado, com status, e o middleware que trata',
    arquivos: {
      'servidor.js': `const express = require('express');
const app = express();
app.get('/lanca', (req, res) => { throw new Error('quebrou aqui'); });
app.get('/espera', async (req, res) => { await null; throw new TypeError('quebrou depois'); });
app.get('/ruim', (req, res, next) => { const e = new Error('pedido ruim'); e.status = 400; next(e); });
app.get('/status', (req, res) => res.status(999.5).send('x'));
app.get('/tratado', (req, res, next) => next(new Error('eu cuido')));
app.use((err, req, res, next) => {
  if (err.message === 'eu cuido') return res.status(500).json({ erro: err.message });
  next(err);
});
app.listen(3000);
`,
    },
    pedidos: [pedido('GET', '/lanca'), pedido('GET', '/espera'), pedido('GET', '/ruim'), pedido('GET', '/status'), pedido('GET', '/tratado')],
  },
  {
    nome: 'middlewares em ordem, o roteador montado e o next',
    arquivos: {
      'servidor.js': `const express = require('express');
const app = express();
app.use((req, res, next) => {
  console.log(req.method, req.url);
  next();
});
const membros = express.Router();
membros.use((req, res, next) => {
  console.log('roteador', req.baseUrl, req.url, req.originalUrl);
  next();
});
membros.get('/:id', (req, res) => {
  console.log(req.params, req.query);
  res.set('X-Clube', 'Pioneiros').type('text').send('membro ' + req.params.id);
});
app.use('/membros', membros);
app.get('/passa', (req, res, next) => next());
app.get('/passa', (req, res) => res.json(null));
app.get('/arquivos/*caminho', (req, res) => res.json(req.params));
app.get('/talvez{/:x}', (req, res) => res.json(req.params));
app.get('/vai', (req, res) => res.redirect('/membros/1'));
app.listen(3000, () => console.log('pronto'));
`,
    },
    pedidos: [
      pedido('GET', '/membros/5?a=1&a=2&b=x'), pedido('GET', '/membrosx/5'), pedido('GET', '/passa'),
      pedido('GET', '/arquivos/a/b/c.txt'), pedido('GET', '/talvez'), pedido('GET', '/talvez/9'), pedido('GET', '/vai'),
    ],
  },
  {
    nome: 'o servidor sem Express cai com o erro que ninguém tratou',
    arquivos: {
      'servidor.js': `const http = require('node:http');
const servidor = http.createServer((req, res) => {
  if (req.url === '/cai') {
    setTimeout(() => { throw new Error('ninguém tratou'); }, 10);
    return;
  }
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('ok');
});
servidor.listen(3000, () => console.log('ouvindo'));
`,
    },
    pedidos: [pedido('GET', '/'), pedido('GET', '/cai'), pedido('GET', '/')],
  },
  {
    nome: 'a rota escrita na sintaxe do Express 4 derruba o servidor antes de ouvir',
    arquivos: {
      'servidor.js': `const express = require('express');
const app = express();
app.get('/', (req, res) => res.send('oi'));
app.get('*', (req, res) => res.status(404).send('nada'));
app.listen(3000);
`,
    },
    pedidos: [pedido('GET', '/')],
  },
  {
    nome: 'o banco guarda, e guarda de uma execução para a outra',
    arquivos: {
      'servidor.js': `const express = require('express');
const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync('clube.db');
db.exec('CREATE TABLE IF NOT EXISTS membros (id INTEGER PRIMARY KEY, nome TEXT NOT NULL UNIQUE, idade INTEGER)');
const inserir = db.prepare('INSERT INTO membros (nome, idade) VALUES (?, ?)');
const app = express();
app.use(express.json());
app.get('/membros', (req, res) => res.json(db.prepare('SELECT * FROM membros ORDER BY id').all()));
app.get('/membros/:id', (req, res) => {
  const m = db.prepare('SELECT * FROM membros WHERE id = ?').get(req.params.id);
  if (!m) return res.status(404).json({ erro: 'não existe' });
  res.json(m);
});
app.post('/membros', (req, res) => {
  try {
    const r = inserir.run(req.body.nome, req.body.idade ?? null);
    console.log(r);
    res.status(201).json({ id: r.lastInsertRowid });
  } catch (e) {
    console.log(e.code, e.message);
    res.status(409).json({ erro: e.message });
  }
});
app.listen(3000);
`,
    },
    pedidos: [
      pedido('POST', '/membros', '{"nome":"Ana","idade":12}'),
      pedido('POST', '/membros', '{"nome":"Ana","idade":13}'),
      pedido('POST', '/membros', '{"idade":13}'),
      pedido('GET', '/membros/1'),
    ],
    segundaVez: [pedido('GET', '/membros'), pedido('GET', '/membros/7')],
  },
  {
    nome: 'a senha vem do ambiente, e não do código',
    arquivos: {
      'servidor.js': `const express = require('express');
const app = express();
const PORTA = process.env.PORTA;
app.get('/admin', (req, res) => {
  if (req.get('Authorization') !== 'Bearer ' + process.env.SENHA_DO_ADMIN) return res.status(401).json({ erro: 'senha errada' });
  res.json({ ok: true });
});
app.listen(PORTA, () => console.log('porta', PORTA, typeof PORTA));
`,
    },
    env: '# o arquivo que não vai para o git\nPORTA=3000\nSENHA_DO_ADMIN="pinheiro-42"\n',
    pedidos: [pedido('GET', '/admin'), pedido('GET', '/admin', '', 'application/json', [['Authorization', 'Bearer pinheiro-42']])],
  },
  {
    nome: 'com import, e os arquivos servidos de uma pasta',
    arquivos: {
      'servidor.js': `import express from 'express';
const app = express();
app.use(express.static('publico'));
app.get('/api', (req, res) => res.json({ versao: 1 }));
app.listen(3000);
`,
      'publico/index.html': '<h1>Clube</h1>\n',
    },
    pedidos: [pedido('GET', '/'), pedido('GET', '/index.html'), pedido('GET', '/api'), pedido('GET', '/x.css')],
  },
];

describe('o servidor simulado responde o que o Express de verdade responde', () => {
  it.each(CASOS)('$nome', async c => {
    const [sim, real] = await Promise.all([noSimulado(c), deVerdade(c)]);
    expect(sim.respostas.map(normalizar)).toEqual(real.respostas.map(normalizar));
    expect(normalizarSaida(sim.saida)).toEqual(normalizarSaida(real.saida));
  }, 30000);
});

describe('as peças', () => {
  it('o ETag é o do Express', () => {
    expect(etagFraco(new TextEncoder().encode('Olá'))).toBe('W/"4-Uo44UEAWQ3tvIGUGrwVQkQFnGaQ"');
    expect(etagFraco(new TextEncoder().encode('{"a":1}'))).toBe('W/"7-n4nHQM60bXQYySSnisV5QdXpZSA"');
  });

  it('o .env se lê como o Node lê', () => {
    expect(lerArquivoDeAmbiente('# comentário\nA=1\nexport B = dois # nota\nC="três\\nlinhas"\nD=\'x # y\'\n')).toEqual({
      A: '1', B: 'dois', C: 'três\nlinhas', D: 'x # y',
    });
  });

  it('sem servidor ouvindo, o pedido é recusado; depois do Ctrl+C também', async () => {
    const p = await iniciarNode({ 'servidor.js': "require('express')().listen(3000)" }, 'servidor.js', { modulos: MODULOS });
    expect(p.vivo()).toBe(true);
    expect(await p.pedir({ ...pedido('GET', '/'), porta: 4000 })).toEqual({ falha: 'recusado', mensagem: 'connect ECONNREFUSED 127.0.0.1:4000' });
    p.parar();
    expect(p.vivo()).toBe(false);
    expect(await p.pedir(pedido('GET', '/'))).toMatchObject({ falha: 'recusado' });
  });

  it('sem o npm install, o require do express não acha o pacote', async () => {
    const p = await iniciarNode({ 'servidor.js': "require('express')" }, 'servidor.js');
    expect(p.resultado().erro).toContain("Cannot find module 'express'");
  });

  it('a rota que não responde deixa o cliente esperando', async () => {
    const p = await iniciarNode({ 'servidor.js': "const app = require('express')(); app.get('/', (req, res) => {}); app.listen(3000)" }, 'servidor.js', { modulos: MODULOS });
    expect(await p.pedir(pedido('GET', '/'))).toMatchObject({ falha: 'sem-resposta' });
  });
});
