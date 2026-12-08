/**
 * As soluções de referência da CC-BE001, uma por lição.
 *
 * Elas moram fora do teste pelo motivo da CC-FE007: a de uma lição é o ponto
 * de partida da seguinte, e quem monta o ponto de partida é o registro das
 * lições, que a tela lê. Escritas só na trava, a tela repetiria o texto e as
 * duas cópias divergiriam no primeiro ajuste.
 *
 * É uma API só, a dos membros do clube, crescendo de lição em lição — a
 * CC006 fez o mesmo com o almoxarifado, pela razão escrita lá: uma API nova
 * por lição ensinaria que cada etapa acontece num programa de mentira.
 */

export const DADOS_DO_CLUBE = `// Os membros do Clube Pioneiros, como a secretaria passou.
// Este arquivo é só de leitura: o servidor lê daqui.

const UNIDADES = ['Águia', 'Onça', 'Tucano', 'Lobo-guará'];

const MEMBROS = [
  { id: 1, nome: 'Ana Clara Ribeiro', unidade: 'Águia', idade: 12 },
  { id: 2, nome: 'Bruno Tavares', unidade: 'Onça', idade: 11 },
  { id: 3, nome: 'Carla Menezes', unidade: 'Tucano', idade: 13 },
  { id: 4, nome: 'Davi Lacerda', unidade: 'Águia', idade: 10 },
  { id: 5, nome: 'Elisa Prado', unidade: 'Lobo-guará', idade: 14 },
  { id: 6, nome: 'Felipe Araújo', unidade: 'Onça', idade: 12 },
];

module.exports = { UNIDADES, MEMBROS };
`;

/** O package.json que o `npm init -y` deixa, com o arquivo principal trocado. */
export const PACOTE_SEM_EXPRESS = `{
  "name": "api-do-clube",
  "version": "1.0.0",
  "description": "",
  "main": "servidor.js",
  "scripts": {
    "start": "node servidor.js"
  },
  "keywords": [],
  "author": "",
  "license": "ISC"
}
`;

export const PACOTE_COM_EXPRESS = `{
  "name": "api-do-clube",
  "version": "1.0.0",
  "description": "",
  "main": "servidor.js",
  "scripts": {
    "start": "node servidor.js"
  },
  "keywords": [],
  "author": "",
  "license": "ISC",
  "dependencies": {
    "express": "^5.1.0"
  }
}
`;

export const IGNORADOS_DO_GIT = `node_modules
`;

/* ── Módulo 1 ─────────────────────────────────────────────────────────── */

export const SERVIDOR_1 = `const express = require('express');

const app = express();

app.get('/', (req, res) => {
  res.send('Olá! Aqui é a API do Clube Pioneiros.');
});

app.listen(3000, () => {
  console.log('Servidor ouvindo em http://localhost:3000');
});
`;

/* ── Módulo 2 ─────────────────────────────────────────────────────────── */

export const SERVIDOR_2 = `const express = require('express');
const { MEMBROS } = require('./dados');

const app = express();

app.get('/', (req, res) => {
  res.send('Olá! Aqui é a API do Clube Pioneiros.');
});

// A lista inteira, ou só os de uma unidade: GET /membros?unidade=Águia
app.get('/membros', (req, res) => {
  const { unidade } = req.query;
  if (unidade) {
    return res.json(MEMBROS.filter(m => m.unidade === unidade));
  }
  res.json(MEMBROS);
});

// Um membro só, pelo id: GET /membros/3
app.get('/membros/:id', (req, res) => {
  const id = Number(req.params.id);
  const membro = MEMBROS.find(m => m.id === id);
  res.json(membro);
});

app.listen(3000, () => {
  console.log('Servidor ouvindo em http://localhost:3000');
});
`;

/* ── Módulo 3 ─────────────────────────────────────────────────────────── */

export const SERVIDOR_3 = `const express = require('express');
const { MEMBROS } = require('./dados');

const app = express();

// Toda requisição passa por aqui antes das rotas, e deixa uma linha no terminal.
app.use((req, res, next) => {
  console.log(req.method, req.url);
  next();
});

// Lê o corpo em JSON e o põe em req.body.
app.use(express.json());

const proximoId = () => Math.max(0, ...MEMBROS.map(m => m.id)) + 1;

app.get('/', (req, res) => {
  res.send('Olá! Aqui é a API do Clube Pioneiros.');
});

app.get('/membros', (req, res) => {
  const { unidade } = req.query;
  if (unidade) {
    return res.json(MEMBROS.filter(m => m.unidade === unidade));
  }
  res.json(MEMBROS);
});

app.get('/membros/:id', (req, res) => {
  const id = Number(req.params.id);
  const membro = MEMBROS.find(m => m.id === id);
  res.json(membro);
});

// Cadastra um membro novo. O corpo chega em JSON:
// { "nome": "...", "unidade": "...", "idade": 12 }
app.post('/membros', (req, res) => {
  const { nome, unidade, idade } = req.body;
  const novo = { id: proximoId(), nome, unidade, idade };
  MEMBROS.push(novo);
  res.json(novo);
});

// O erro que chega até aqui vira JSON, e não a página de erro do Express.
app.use((err, req, res, next) => {
  const status = err.status ?? 500;
  res.status(status).json({ erro: err.message });
});

app.listen(3000, () => {
  console.log('Servidor ouvindo em http://localhost:3000');
});
`;

/* ── Módulo 4 ─────────────────────────────────────────────────────────── */

export const SERVIDOR_4 = `const express = require('express');
const { MEMBROS } = require('./dados');

const app = express();

app.use((req, res, next) => {
  console.log(req.method, req.url);
  next();
});

app.use(express.json());

const proximoId = () => Math.max(0, ...MEMBROS.map(m => m.id)) + 1;

app.get('/', (req, res) => {
  res.send('Olá! Aqui é a API do Clube Pioneiros.');
});

app.get('/membros', (req, res) => {
  const { unidade } = req.query;
  if (unidade) {
    return res.json(MEMBROS.filter(m => m.unidade === unidade));
  }
  res.json(MEMBROS);
});

app.get('/membros/:id', (req, res) => {
  const membro = MEMBROS.find(m => m.id === Number(req.params.id));
  if (!membro) {
    return res.status(404).json({ erro: 'Membro não encontrado' });
  }
  res.json(membro);
});

app.post('/membros', (req, res) => {
  const { nome, unidade, idade } = req.body;
  const novo = { id: proximoId(), nome, unidade, idade };
  MEMBROS.push(novo);
  res.status(201).json(novo);
});

app.delete('/membros/:id', (req, res) => {
  const i = MEMBROS.findIndex(m => m.id === Number(req.params.id));
  if (i === -1) {
    return res.status(404).json({ erro: 'Membro não encontrado' });
  }
  MEMBROS.splice(i, 1);
  res.sendStatus(204);
});

app.use((err, req, res, next) => {
  const status = err.status ?? 500;
  res.status(status).json({ erro: err.message });
});

app.listen(3000, () => {
  console.log('Servidor ouvindo em http://localhost:3000');
});
`;

/* ── Módulo 5 ─────────────────────────────────────────────────────────── */

const VALIDAR = `// Devolve a lista do que está errado no corpo. Vazia, o corpo serve.
function validarMembro(corpo) {
  const erros = [];
  if (typeof corpo.nome !== 'string' || corpo.nome.trim() === '') {
    erros.push('O nome é obrigatório.');
  }
  if (!Number.isInteger(corpo.idade) || corpo.idade < 10 || corpo.idade > 15) {
    erros.push('A idade tem de ser um número inteiro de 10 a 15.');
  }
  if (!UNIDADES.includes(corpo.unidade)) {
    erros.push(\`A unidade tem de ser uma destas: \${UNIDADES.join(', ')}.\`);
  }
  return erros;
}
`;

export const SERVIDOR_5 = `const express = require('express');
const { MEMBROS, UNIDADES } = require('./dados');

const app = express();

app.use((req, res, next) => {
  console.log(req.method, req.url);
  next();
});

app.use(express.json());

const proximoId = () => Math.max(0, ...MEMBROS.map(m => m.id)) + 1;

${VALIDAR}
app.get('/', (req, res) => {
  res.send('Olá! Aqui é a API do Clube Pioneiros.');
});

app.get('/membros', (req, res) => {
  const { unidade } = req.query;
  if (unidade) {
    return res.json(MEMBROS.filter(m => m.unidade === unidade));
  }
  res.json(MEMBROS);
});

app.get('/membros/:id', (req, res) => {
  const membro = MEMBROS.find(m => m.id === Number(req.params.id));
  if (!membro) {
    return res.status(404).json({ erro: 'Membro não encontrado' });
  }
  res.json(membro);
});

app.post('/membros', (req, res) => {
  const corpo = req.body ?? {};
  const erros = validarMembro(corpo);
  if (erros.length > 0) {
    return res.status(400).json({ erros });
  }
  // Só o que foi conferido entra: um "id" ou um "admin" no corpo ficam de fora.
  const novo = { id: proximoId(), nome: corpo.nome.trim(), unidade: corpo.unidade, idade: corpo.idade };
  MEMBROS.push(novo);
  res.status(201).json(novo);
});

app.delete('/membros/:id', (req, res) => {
  const i = MEMBROS.findIndex(m => m.id === Number(req.params.id));
  if (i === -1) {
    return res.status(404).json({ erro: 'Membro não encontrado' });
  }
  MEMBROS.splice(i, 1);
  res.sendStatus(204);
});

app.use((err, req, res, next) => {
  const status = err.status ?? 500;
  res.status(status).json({ erro: err.message });
});

app.listen(3000, () => {
  console.log('Servidor ouvindo em http://localhost:3000');
});
`;

/* ── Módulo 6 ─────────────────────────────────────────────────────────── */

export const SERVIDOR_6 = `const express = require('express');
const { MEMBROS, UNIDADES } = require('./dados');

const app = express();

app.use((req, res, next) => {
  console.log(req.method, req.url);
  next();
});

app.use(express.json());

const proximoId = () => Math.max(0, ...MEMBROS.map(m => m.id)) + 1;

${VALIDAR}
app.get('/', (req, res) => {
  res.send('Olá! Aqui é a API do Clube Pioneiros.');
});

// Listar
app.get('/membros', (req, res) => {
  const { unidade } = req.query;
  if (unidade) {
    return res.json(MEMBROS.filter(m => m.unidade === unidade));
  }
  res.json(MEMBROS);
});

// Ler um
app.get('/membros/:id', (req, res) => {
  const membro = MEMBROS.find(m => m.id === Number(req.params.id));
  if (!membro) {
    return res.status(404).json({ erro: 'Membro não encontrado' });
  }
  res.json(membro);
});

// Criar
app.post('/membros', (req, res) => {
  const corpo = req.body ?? {};
  const erros = validarMembro(corpo);
  if (erros.length > 0) {
    return res.status(400).json({ erros });
  }
  const novo = { id: proximoId(), nome: corpo.nome.trim(), unidade: corpo.unidade, idade: corpo.idade };
  MEMBROS.push(novo);
  res.status(201).json(novo);
});

// Alterar
app.put('/membros/:id', (req, res) => {
  const membro = MEMBROS.find(m => m.id === Number(req.params.id));
  if (!membro) {
    return res.status(404).json({ erro: 'Membro não encontrado' });
  }
  const corpo = req.body ?? {};
  const erros = validarMembro(corpo);
  if (erros.length > 0) {
    return res.status(400).json({ erros });
  }
  membro.nome = corpo.nome.trim();
  membro.unidade = corpo.unidade;
  membro.idade = corpo.idade;
  res.json(membro);
});

// Remover
app.delete('/membros/:id', (req, res) => {
  const i = MEMBROS.findIndex(m => m.id === Number(req.params.id));
  if (i === -1) {
    return res.status(404).json({ erro: 'Membro não encontrado' });
  }
  MEMBROS.splice(i, 1);
  res.sendStatus(204);
});

app.use((err, req, res, next) => {
  const status = err.status ?? 500;
  res.status(status).json({ erro: err.message });
});

app.listen(3000, () => {
  console.log('Servidor ouvindo em http://localhost:3000');
});
`;

/* ── Módulo 7 ─────────────────────────────────────────────────────────── */

const ROTAS_DO_BANCO = `app.get('/', (req, res) => {
  res.send('Olá! Aqui é a API do Clube Pioneiros.');
});

app.get('/membros', (req, res) => {
  const { unidade } = req.query;
  if (unidade) {
    return res.json(db.prepare('SELECT * FROM membros WHERE unidade = ? ORDER BY id').all(unidade));
  }
  res.json(db.prepare('SELECT * FROM membros ORDER BY id').all());
});

const buscar = id => db.prepare('SELECT * FROM membros WHERE id = ?').get(id);

app.get('/membros/:id', (req, res) => {
  const membro = buscar(Number(req.params.id));
  if (!membro) {
    return res.status(404).json({ erro: 'Membro não encontrado' });
  }
  res.json(membro);
});

app.post('/membros', (req, res) => {
  const corpo = req.body ?? {};
  const erros = validarMembro(corpo);
  if (erros.length > 0) {
    return res.status(400).json({ erros });
  }
  // Os valores vão separados, nos pontos de interrogação — nunca colados no texto do comando.
  const r = db.prepare('INSERT INTO membros (nome, unidade, idade) VALUES (?, ?, ?)')
    .run(corpo.nome.trim(), corpo.unidade, corpo.idade);
  res.status(201).json(buscar(r.lastInsertRowid));
});

app.put('/membros/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!buscar(id)) {
    return res.status(404).json({ erro: 'Membro não encontrado' });
  }
  const corpo = req.body ?? {};
  const erros = validarMembro(corpo);
  if (erros.length > 0) {
    return res.status(400).json({ erros });
  }
  db.prepare('UPDATE membros SET nome = ?, unidade = ?, idade = ? WHERE id = ?')
    .run(corpo.nome.trim(), corpo.unidade, corpo.idade, id);
  res.json(buscar(id));
});
`;

const BANCO = `// O banco mora no arquivo clube.db, ao lado do servidor: parar e subir de novo não apaga nada.
const db = new DatabaseSync('clube.db');
db.exec(\`
  CREATE TABLE IF NOT EXISTS membros (
    id INTEGER PRIMARY KEY,
    nome TEXT NOT NULL,
    unidade TEXT NOT NULL,
    idade INTEGER NOT NULL
  )
\`);

// Na primeira vez a tabela nasce vazia, e recebe os membros da secretaria.
const { total } = db.prepare('SELECT count(*) AS total FROM membros').get();
if (total === 0) {
  const inserir = db.prepare('INSERT INTO membros (id, nome, unidade, idade) VALUES (?, ?, ?, ?)');
  for (const m of MEMBROS) {
    inserir.run(m.id, m.nome, m.unidade, m.idade);
  }
}
`;

const ERRO_EM_JSON = `app.use((err, req, res, next) => {
  const status = err.status ?? 500;
  res.status(status).json({ erro: err.message });
});
`;

export const SERVIDOR_7 = `const express = require('express');
const { DatabaseSync } = require('node:sqlite');
const { MEMBROS, UNIDADES } = require('./dados');

${BANCO}
const app = express();

app.use((req, res, next) => {
  console.log(req.method, req.url);
  next();
});

app.use(express.json());

${VALIDAR}
${ROTAS_DO_BANCO}
app.delete('/membros/:id', (req, res) => {
  const r = db.prepare('DELETE FROM membros WHERE id = ?').run(Number(req.params.id));
  if (r.changes === 0) {
    return res.status(404).json({ erro: 'Membro não encontrado' });
  }
  res.sendStatus(204);
});

${ERRO_EM_JSON}
app.listen(3000, () => {
  console.log('Servidor ouvindo em http://localhost:3000');
});
`;

/* ── Módulo 8 ─────────────────────────────────────────────────────────── */

/** O ponto de partida do módulo 8: a chave e a porta escritas no código. */
export const SERVIDOR_8_PARTIDA = `const express = require('express');
const { DatabaseSync } = require('node:sqlite');
const { MEMBROS, UNIDADES } = require('./dados');

const PORTA = 3000;
const CHAVE_DA_DIRETORIA = 'pinheiro-42';

${BANCO}
const app = express();

app.use((req, res, next) => {
  console.log(req.method, req.url);
  next();
});

app.use(express.json());

// Só a diretoria apaga membro: o pedido precisa trazer a chave no cabeçalho x-chave.
function soDiretoria(req, res, next) {
  if (req.get('x-chave') !== CHAVE_DA_DIRETORIA) {
    return res.status(401).json({ erro: 'Chave da diretoria ausente ou errada' });
  }
  next();
}

${VALIDAR}
${ROTAS_DO_BANCO}
app.delete('/membros/:id', soDiretoria, (req, res) => {
  const r = db.prepare('DELETE FROM membros WHERE id = ?').run(Number(req.params.id));
  if (r.changes === 0) {
    return res.status(404).json({ erro: 'Membro não encontrado' });
  }
  res.sendStatus(204);
});

${ERRO_EM_JSON}
app.listen(PORTA, () => {
  console.log(\`Servidor ouvindo em http://localhost:\${PORTA}\`);
});
`;

export const SERVIDOR_8 = SERVIDOR_8_PARTIDA
  .replace(`const PORTA = 3000;
const CHAVE_DA_DIRETORIA = 'pinheiro-42';
`, `// Os dois vêm do arquivo .env, que o npm start carrega e o git ignora.
const PORTA = process.env.PORTA ?? 3000;
const CHAVE_DA_DIRETORIA = process.env.CHAVE_DA_DIRETORIA;

// Sem a chave, o servidor não sobe: subir assim deixaria a porta da diretoria aberta.
if (!CHAVE_DA_DIRETORIA) {
  console.error('Falta CHAVE_DA_DIRETORIA no arquivo .env.');
  process.exit(1);
}
`);

export const PACOTE_COM_AMBIENTE = PACOTE_COM_EXPRESS.replace('"start": "node servidor.js"', '"start": "node --env-file=.env servidor.js"');

export const AMBIENTE_8 = `PORTA=3000
CHAVE_DA_DIRETORIA=pinheiro-42
`;

export const AMBIENTE_DE_EXEMPLO_8 = `# Copie este arquivo para .env e troque os valores.
PORTA=3000
CHAVE_DA_DIRETORIA=troque-por-uma-chave-secreta
`;

export const IGNORADOS_8 = `node_modules
.env
clube.db
`;

/* ── Módulo 9 ─────────────────────────────────────────────────────────── */

export const API_PARTIDA = `# API do Clube Pioneiros

Para cada rota: o método e o caminho, os parâmetros que ela recebe e as
respostas que ela pode dar.

## GET /

Responde com uma saudação, em texto.

- **200**: o texto de boas-vindas.

<!-- Documente aqui as outras rotas, do mesmo jeito. -->
`;

export const API_9 = `# API do Clube Pioneiros

Para cada rota: o método e o caminho, os parâmetros que ela recebe e as
respostas que ela pode dar. Todas as respostas, menos a da raiz, são JSON.

Um membro tem esta forma:

\`\`\`json
{ "id": 1, "nome": "Ana Clara Ribeiro", "unidade": "Águia", "idade": 12 }
\`\`\`

## GET /

Responde com uma saudação, em texto.

- **200**: o texto de boas-vindas.

## GET /membros

Lista os membros.

Parâmetros na busca:
- \`unidade\` (opcional): só os membros desta unidade. Exemplo: \`/membros?unidade=Águia\`.

- **200**: a lista, que pode vir vazia.

## GET /membros/:id

Um membro só.

Parâmetros no caminho:
- \`id\`: o número do membro.

- **200**: o membro.
- **404**: \`{ "erro": "Membro não encontrado" }\`.

## POST /membros

Cadastra um membro. O corpo é JSON, com \`nome\` (texto), \`unidade\` (Águia,
Onça, Tucano ou Lobo-guará) e \`idade\` (inteiro de 10 a 15).

- **201**: o membro criado, com o id que ele recebeu.
- **400**: \`{ "erros": [...] }\`, com o que está errado no corpo.

## PUT /membros/:id

Troca os dados de um membro. O corpo é o mesmo do POST.

Parâmetros no caminho:
- \`id\`: o número do membro.

- **200**: o membro como ficou.
- **400**: \`{ "erros": [...] }\`.
- **404**: \`{ "erro": "Membro não encontrado" }\`.

## DELETE /membros/:id

Remove um membro. Só a diretoria: o pedido precisa do cabeçalho \`x-chave\`
com a chave da diretoria.

Parâmetros no caminho:
- \`id\`: o número do membro.

Cabeçalhos:
- \`x-chave\`: a chave da diretoria.

- **204**: removido, sem corpo.
- **401**: \`{ "erro": "Chave da diretoria ausente ou errada" }\`.
- **404**: \`{ "erro": "Membro não encontrado" }\`.
`;
