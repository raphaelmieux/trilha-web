/*
 * A vereda CC-BE001 Node.
 *
 * ── De onde ela vem ──────────────────────────────────────────────────────
 * O requisito 1 pede duas: a CC005, porque o servidor guarda os dados num
 * banco e as consultas são as de lá, e a CC-FE003, porque o servidor é
 * escrito em JavaScript e roda no mesmo Node do terminal. A vereda não ensina
 * nenhuma das duas de novo. Ensina o que fica entre elas: um programa que não
 * termina, esperando pedidos de outros programas.
 *
 * ── O exemplo é a cantina, e não o clube ─────────────────────────────────
 * Os nove laboratórios constroem a API dos membros do clube. A teoria fala da
 * cantina — lanches, preço, estoque —, pela regra que as outras veredas já
 * seguem: o exemplo nunca é o exercício, senão a lição vira cópia. Cada
 * exemplo de servidor é conferido por `exemplosDeServidor.test.ts`, que sobe
 * o código no simulado e no Express de verdade e compara a troca inteira.
 *
 * ── A ordem ──────────────────────────────────────────────────────────────
 * A do documento, encaixada nos laboratórios: o servidor e o pedido (2.1,
 * 2.2 e 4.1); os métodos, a API REST e as rotas de leitura (2.3, 2.4 e 3); o
 * middleware (2.6); os códigos de status e o erro com mensagem (2.5, 3 e
 * 4.5); validar (4.3); alterar e remover (4.2); o banco (4.4); o ambiente
 * (5); e documentar e testar a API inteira (6 e 7).
 */

import type { ModuloDeVereda, TopicoDeVereda } from './veredas';
import { QUESTOES_DE_NODE } from './questoesDeNode';

const CAPITULOS: { id: string; topicos: TopicoDeVereda[] }[] = [
  {
    id: 'servidor',
    topicos: [
      {
        id: 'o-que-e-servidor',
        titulo: 'Servidor',
        resumo: 'Um programa que não termina: fica esperando pedidos e responde a cada um.',
        explicacao: [
          'Os programas da CC-FE003 rodavam de cima para baixo e acabavam. Um **servidor** é um programa que não acaba: ele abre uma porta no computador e fica esperando. Quando outro programa manda um pedido por essa porta, ele responde e volta a esperar.',
          'Quem pede é o **cliente**. Pode ser o navegador, um aplicativo de celular ou outro programa. A página do clube que mostra a lista de inscritos não guarda a lista: ela pede ao servidor, e o servidor responde.',
          'Aqui o servidor é escrito com o **Express**, a biblioteca de servidor mais usada no Node. `express()` cria o aplicativo, `app.get` diz o que responder a um pedido, e `app.listen` abre a porta. A partir dessa linha o terminal fica ocupado, porque o programa não terminou.',
        ],
        exemplo: `const express = require('express');
const app = express();

app.get('/', (req, res) => {
  res.send('Cantina aberta!');
});

app.listen(3000, () => {
  console.log('Cantina na porta 3000');
});`,
        exemploComo: 'servidor',
        exemploPedidos: ['GET /'],
        exemploSaida: `$ node servidor.js
Cantina na porta 3000

→ GET /
← 200 OK
Cantina aberta!`,
        marcas: ['servidor', 'cliente', 'porta', 'express', 'listen'],
      },
      {
        id: 'requisicao-e-resposta',
        titulo: 'Requisição e resposta',
        resumo: 'O cliente manda um pedido; o servidor devolve uma resposta, sempre uma para cada pedido.',
        explicacao: [
          'A **requisição** é o pedido. Ela tem um **método**, que diz o que se quer fazer (`GET` é ler), um **caminho**, que diz sobre o quê (`/lanches`), cabeçalhos com informações extras, e às vezes um **corpo** com dados.',
          'A **resposta** volta com um **código de status**, que diz como foi (`200` é deu certo), cabeçalhos, e um corpo com o que foi pedido. No Express, a função da rota recebe as duas: `req` é a requisição que chegou, e `res` é a resposta que ela vai montar.',
          'Cada pedido precisa de exatamente uma resposta. Pedido para um caminho que nenhuma rota atende não fica sem resposta: o Express devolve `404` com uma página dizendo `Cannot GET` e o caminho.',
        ],
        exemplo: `const express = require('express');
const app = express();

app.get('/cardapio', (req, res) => {
  res.send(\`Você pediu \${req.method} \${req.path}\`);
});

app.listen(3000);`,
        exemploComo: 'servidor',
        exemploPedidos: ['GET /cardapio', 'GET /bebidas'],
        exemploSaida: `$ node servidor.js

→ GET /cardapio
← 200 OK
Você pediu GET /cardapio

→ GET /bebidas
← 404 Not Found
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Error</title>
</head>
<body>
<pre>Cannot GET /bebidas</pre>
</body>
</html>`,
        marcas: ['requisição', 'resposta', 'req', 'res', '404'],
      },
      {
        id: 'npm-e-express',
        titulo: 'O projeto e o npm',
        resumo: 'O package.json diz o que o projeto usa, e o npm baixa para a node_modules.',
        explicacao: [
          'Um projeto de Node começa com `npm init -y`, que cria o **package.json**: o nome do projeto, o arquivo principal e os comandos que ele sabe rodar.',
          '`npm install express` baixa o Express e tudo de que ele precisa para a pasta **node_modules**, e anota o nome dele em `dependencies` no package.json. Sem instalar, o `require(\'express\')` para na primeira linha com `Cannot find module`.',
          'A pasta node_modules não vai para o git: ela é grande e se refaz com um `npm install`, que lê o package.json. Por isso o `.gitignore` de todo projeto de Node começa com `node_modules`.',
          '`npm start` roda o comando escrito em `scripts.start` — aqui, `node servidor.js`. É o jeito combinado de subir qualquer projeto sem saber o nome do arquivo principal.',
        ],
        atencao: 'O package.json diz quais bibliotecas o projeto usa, mas não as traz. Quem baixa o projeto de outra pessoa precisa rodar npm install antes do npm start.',
        marcas: ['npm', 'package.json', 'node_modules', 'npm install', 'npm start'],
      },
      {
        id: 'terminal-ocupado',
        titulo: 'O servidor de pé',
        resumo: 'O terminal fica ocupado até o Ctrl+C, e mudar o código não muda o servidor que está rodando.',
        explicacao: [
          'Depois do `app.listen`, o terminal não volta ao prompt. Isso não é travamento: é o servidor esperando pedidos. Para parar, aperta-se **Ctrl+C** no terminal.',
          'O servidor que está de pé é o código **de quando ele subiu**. Salvar uma mudança no arquivo não muda nada no programa que já está rodando: é preciso parar e subir de novo para a mudança valer.',
          'É a primeira coisa que confunde quem começa: muda o texto da resposta, manda o pedido de novo, e a resposta continua a antiga. Não há erro em lugar nenhum — o servidor velho está respondendo direitinho.',
        ],
        atencao: 'Duas cópias do servidor na mesma porta não sobem: a segunda para com EADDRINUSE, porque a porta já tem dono. Pare a primeira com Ctrl+C antes de subir de novo.',
        marcas: ['Ctrl+C', 'reiniciar', 'EADDRINUSE'],
      },
    ],
  },
  {
    id: 'rotas',
    topicos: [
      {
        id: 'metodo-http',
        titulo: 'Os métodos HTTP',
        resumo: 'GET lê, POST cria, PUT altera, DELETE remove.',
        explicacao: [
          'O **método HTTP** é a primeira palavra do pedido, e diz o que o cliente quer fazer com o que está no caminho. São quatro os que esta vereda usa.',
          '**GET** lê: pede a lista, ou um item, e não muda nada no servidor. **POST** cria: manda os dados de um item novo no corpo. **PUT** altera: manda os dados novos de um item que já existe. **DELETE** remove o item do caminho.',
          'O mesmo caminho atende métodos diferentes com rotas diferentes: `app.get(\'/lanches\')` e `app.post(\'/lanches\')` são duas rotas. Pedir `POST` num caminho que só tem `GET` dá `404`, como se a rota não existisse.',
        ],
        atencao: 'O GET nunca muda nada. Um link de "apagar" que funciona por GET apaga quando qualquer programa — um buscador, a prévia de um mensageiro — só abre o link para ver o que tem lá.',
        marcas: ['GET', 'POST', 'PUT', 'DELETE', 'método'],
      },
      {
        id: 'api-rest',
        titulo: 'API REST',
        resumo: 'O caminho diz qual coisa, o método diz o que fazer com ela, e a resposta vem em JSON.',
        explicacao: [
          'Uma **API** é o conjunto de pedidos que um servidor sabe atender — o cardápio do servidor. Uma API **REST** organiza esse cardápio de um jeito combinado: cada tipo de coisa é um **recurso**, com um caminho no plural (`/lanches`), e cada item tem o caminho dele (`/lanches/2`).',
          'O caminho tem só substantivos. A ação vem do método: não se escreve `/apagarLanche?id=2`, e sim `DELETE /lanches/2`. Quem conhece uma API REST adivinha a outra.',
          'Os dados vão e voltam em **JSON**. `res.json(lista)` transforma o valor em texto JSON e avisa no cabeçalho que a resposta é JSON — o `res.send` com um texto avisaria que é HTML.',
        ],
        exemplo: `const express = require('express');
const app = express();

const lanches = [
  { id: 1, nome: 'Pão de queijo', preco: 3 },
  { id: 2, nome: 'Suco de caju', preco: 4 },
];

app.get('/lanches', (req, res) => {
  res.json(lanches);
});

app.listen(3000);`,
        exemploComo: 'servidor',
        exemploPedidos: ['GET /lanches'],
        exemploSaida: `$ node servidor.js

→ GET /lanches
← 200 OK
[
  { "id": 1, "nome": "Pão de queijo", "preco": 3 },
  { "id": 2, "nome": "Suco de caju", "preco": 4 }
]`,
        marcas: ['API', 'REST', 'recurso', 'JSON', 'res.json'],
      },
      {
        id: 'parametros',
        titulo: 'Parâmetros de rota e de busca',
        resumo: 'O :id do caminho chega em req.params; o ?preco= chega em req.query — e os dois chegam como texto.',
        explicacao: [
          'Uma rota com `:id` no caminho aceita qualquer valor naquele pedaço, e o valor chega em `req.params.id`. `GET /lanches/2` e `GET /lanches/7` caem na mesma rota.',
          'O que vem depois do `?` é a **busca**, e chega em `req.query`. É para filtros que podem ou não vir: `GET /lanches?ate=3` pede os lanches de até três reais.',
          'Os dois chegam como **texto**. O id do lanche é o número 2, e o que chega é `"2"`; comparar com `===` sem converter não acha ninguém. `Number()` converte antes da comparação — é a conversão da CC-FE003, agora vinda da rede.',
        ],
        exemplo: `const express = require('express');
const app = express();

const lanches = [
  { id: 1, nome: 'Pão de queijo', preco: 3 },
  { id: 2, nome: 'Suco de caju', preco: 4 },
];

app.get('/lanches', (req, res) => {
  const ate = Number(req.query.ate ?? Infinity);
  res.json(lanches.filter(l => l.preco <= ate));
});

app.get('/lanches/:id', (req, res) => {
  const id = Number(req.params.id);
  res.json(lanches.find(l => l.id === id));
});

app.listen(3000);`,
        exemploComo: 'servidor',
        exemploPedidos: ['GET /lanches?ate=3', 'GET /lanches/2'],
        exemploSaida: `$ node servidor.js

→ GET /lanches?ate=3
← 200 OK
[{ "id": 1, "nome": "Pão de queijo", "preco": 3 }]

→ GET /lanches/2
← 200 OK
{ "id": 2, "nome": "Suco de caju", "preco": 4 }`,
        atencao: 'Sem o Number(), lanches.find(l => l.id === "2") não acha nada. O res.json(undefined) responde 200 com o corpo vazio, e o cliente recebe "deu certo" sem lanche nenhum.',
        marcas: ['req.params', 'req.query', ':id', 'Number'],
      },
    ],
  },
  {
    id: 'middleware',
    topicos: [
      {
        id: 'o-que-e-middleware',
        titulo: 'Middleware',
        resumo: 'Uma função que fica no meio do caminho, entre o pedido chegar e a rota responder.',
        explicacao: [
          'O pedido não vai direto para a rota. Ele passa por uma fila de funções, na ordem em que foram registradas, e cada uma pode olhar o pedido, mudar alguma coisa nele, responder ou passar adiante. Essas funções são os **middlewares**.',
          'Um middleware recebe `req`, `res` e `next`. Chamar `next()` passa o pedido para o próximo da fila; não chamar e não responder deixa o cliente esperando para sempre. `app.use(funcao)` registra um middleware para todos os pedidos.',
          'É onde mora o que vale para todas as rotas: escrever no terminal uma linha por pedido, ler o corpo em JSON, conferir uma chave. Escrito uma vez, vale para todas.',
        ],
        exemplo: `const express = require('express');
const app = express();

app.use((req, res, next) => {
  if (req.path === '/fechado') {
    return res.send('A cantina está fechada.');
  }
  next();
});

app.get('/lanches', (req, res) => {
  res.send('Pão de queijo e suco de caju');
});

app.listen(3000);`,
        exemploComo: 'servidor',
        exemploPedidos: ['GET /lanches', 'GET /fechado'],
        exemploSaida: `$ node servidor.js

→ GET /lanches
← 200 OK
Pão de queijo e suco de caju

→ GET /fechado
← 200 OK
A cantina está fechada.`,
        marcas: ['middleware', 'next', 'app.use'],
      },
      {
        id: 'a-ordem',
        titulo: 'A ordem importa',
        resumo: 'Middleware registrado depois da rota só vê o pedido que nenhuma rota respondeu.',
        explicacao: [
          'A fila é a ordem do arquivo. Um `app.use` escrito **depois** de `app.get(\'/lanches\')` nunca vê o pedido de `/lanches`: a rota responde antes, e a resposta encerra a fila.',
          'Por isso o middleware que escreve no terminal, e o que lê o corpo, vêm no começo do arquivo, antes de qualquer rota. Escrito no fim, ele parece funcionar — e só registra os pedidos para caminhos que não existem.',
        ],
        atencao: 'O middleware de registro escrito depois das rotas não dá erro. O terminal fica mudo para tudo o que deu certo, e quem olha conclui que ninguém pediu nada.',
        marcas: ['ordem', 'app.use'],
      },
      {
        id: 'express-json',
        titulo: 'Ler o corpo do pedido',
        resumo: 'O corpo chega como texto; o express.json() o transforma em objeto antes da rota.',
        explicacao: [
          'O corpo de um `POST` chega pela rede como texto. O Express não o lê sozinho: sem nada no meio, `req.body` é `undefined`, e ler `req.body.nome` para o servidor com `TypeError`.',
          '`app.use(express.json())` é um middleware pronto: ele lê o texto, transforma em objeto quando o pedido diz que é JSON, e põe em `req.body`. Vem antes das rotas, pela regra da ordem.',
          'Se o texto não for JSON de verdade — uma chave sem fechar, uma vírgula sobrando —, o `express.json()` não deixa o pedido chegar na rota. Ele passa um erro adiante, e quem responde é o tratamento de erros.',
        ],
        exemplo: `const express = require('express');
const app = express();
app.use(express.json());

app.post('/pedidos', (req, res) => {
  res.send(\`Anotado: \${req.body.quantidade} × \${req.body.lanche}\`);
});

app.listen(3000);`,
        exemploComo: 'servidor',
        exemploPedidos: ['POST /pedidos {"lanche":"pastel","quantidade":2}'],
        exemploSaida: `$ node servidor.js

→ POST /pedidos {"lanche":"pastel","quantidade":2}
← 200 OK
Anotado: 2 × pastel`,
        marcas: ['express.json', 'req.body', 'corpo'],
      },
      {
        id: 'middleware-de-erro',
        titulo: 'O middleware de erro',
        resumo: 'Com quatro parâmetros, a função recebe o erro e decide o que responder.',
        explicacao: [
          'Um middleware com **quatro** parâmetros — `(err, req, res, next)` — é diferente dos outros: ele só é chamado quando alguma coisa deu errado antes dele. Fica no **fim** do arquivo, depois das rotas.',
          'Sem ele, o Express responde o erro com uma página HTML feita para pessoas. Um cliente que esperava JSON recebe HTML e não sabe ler. Com ele, a API responde o erro no mesmo formato de tudo o mais, com um código que diz de quem foi a culpa.',
          'O erro do `express.json()` chega com `err.status` igual a `400`: a culpa foi do pedido. Um erro sem status é culpa do servidor, e é `500`.',
        ],
        exemplo: `const express = require('express');
const app = express();
app.use(express.json());

app.post('/pedidos', (req, res) => {
  res.json(req.body);
});

app.use((err, req, res, next) => {
  const status = err.status ?? 500;
  res.status(status).json({ erro: 'Não entendi o pedido.' });
});

app.listen(3000);`,
        exemploComo: 'servidor',
        exemploPedidos: ['POST /pedidos {"lanche": "pastel"'],
        exemploSaida: `$ node servidor.js

→ POST /pedidos {"lanche": "pastel"
← 400 Bad Request
{ "erro": "Não entendi o pedido." }`,
        marcas: ['middleware de erro', 'err', '400', '500'],
      },
    ],
  },
  {
    id: 'status',
    topicos: [
      {
        id: 'codigo-de-status',
        titulo: 'Código de status',
        resumo: 'Três algarismos que dizem como o pedido terminou, e o primeiro já diz quase tudo.',
        explicacao: [
          'Toda resposta começa com um **código de status**. Ele é para o programa que pediu: o corpo pode estar em qualquer idioma, mas o código é o mesmo em toda API do mundo.',
          'O primeiro algarismo é a família. **2xx** deu certo. **3xx** é "procure em outro lugar". **4xx** é erro de quem pediu — o pedido estava errado, e repetir igual vai dar errado de novo. **5xx** é erro do servidor — o pedido estava certo, e quem precisa consertar é quem escreveu o servidor.',
          'No Express, `res.status(404)` escolhe o código antes de mandar o corpo. Sem ele, a resposta sai `200`, mesmo quando o corpo diz que deu errado.',
        ],
        atencao: 'Responder 200 com { "erro": "não encontrado" } no corpo engana o cliente: o programa do outro lado olha o código, vê sucesso e segue com um corpo que não é o que ele pediu.',
        marcas: ['código de status', '2xx', '4xx', '5xx', 'res.status'],
      },
      {
        id: 'seis-codigos',
        titulo: 'Os códigos que esta vereda usa',
        resumo: '200, 201, 204, 400, 404 e 500 — e o 401 e o 403, que aparecem na porta fechada.',
        explicacao: [
          '**200 OK**: deu certo, e o corpo traz o que foi pedido. **201 Created**: o `POST` criou um item novo, e o corpo traz o item como ficou. **204 No Content**: deu certo e não há nada a devolver — é a resposta de um `DELETE`, e ela não tem corpo nenhum.',
          '**400 Bad Request**: o pedido veio errado, com um dado faltando ou inválido. **404 Not Found**: o que se pediu não existe — o caminho, ou o item daquele id. **500 Internal Server Error**: o servidor quebrou no meio.',
          'Dois outros dizem que a porta é fechada: **401 Unauthorized**, quando o pedido não diz quem é; e **403 Forbidden**, quando diz quem é e essa pessoa não pode.',
        ],
        marcas: ['200', '201', '204', '400', '401', '403', '404', '500'],
      },
      {
        id: 'erro-com-mensagem',
        titulo: 'Erro com código e mensagem',
        resumo: 'O código é para o programa; a mensagem é para a pessoa que lê o erro.',
        explicacao: [
          'Um erro bem devolvido tem as duas coisas. O **código** certo, para o programa do outro lado decidir o que fazer. E uma **mensagem** em JSON, curta, dizendo o que faltou — porque alguém vai ler aquele erro tentando entender por que não funcionou.',
          'O `return` antes do `res.status(...)` encerra a função ali. Sem ele, a função continua e tenta mandar uma segunda resposta para o mesmo pedido, e o servidor reclama no terminal.',
        ],
        exemplo: `const express = require('express');
const app = express();

const lanches = [{ id: 1, nome: 'Pão de queijo', preco: 3 }];

app.get('/lanches/:id', (req, res) => {
  const lanche = lanches.find(l => l.id === Number(req.params.id));
  if (!lanche) {
    return res.status(404).json({ erro: 'Lanche não encontrado.' });
  }
  res.json(lanche);
});

app.delete('/lanches/:id', (req, res) => {
  res.status(204).end();
});

app.listen(3000);`,
        exemploComo: 'servidor',
        exemploPedidos: ['GET /lanches/9', 'GET /lanches/1', 'DELETE /lanches/1'],
        exemploSaida: `$ node servidor.js

→ GET /lanches/9
← 404 Not Found
{ "erro": "Lanche não encontrado." }

→ GET /lanches/1
← 200 OK
{ "id": 1, "nome": "Pão de queijo", "preco": 3 }

→ DELETE /lanches/1
← 204 No Content`,
        marcas: ['404', '204', 'mensagem de erro', 'return'],
      },
    ],
  },
  {
    id: 'validar',
    topicos: [
      {
        id: 'nunca-confie',
        titulo: 'O cliente manda qualquer coisa',
        resumo: 'A página pode conferir o formulário; o servidor confere de novo, sempre.',
        explicacao: [
          'O formulário da página pode exigir o nome e recusar idade negativa. Mesmo assim, o servidor precisa conferir tudo de novo: qualquer pessoa pode mandar um pedido direto para a API, sem passar pela página, com o corpo que quiser.',
          'Sem conferir, entra de tudo: lanche sem nome, preço `"barato"`, preço `-5`. Nada disso dá erro na hora de gravar. O erro aparece depois, longe dali, quando alguém soma os preços e recebe `NaN`.',
        ],
        marcas: ['validar', 'confiar', 'cliente'],
      },
      {
        id: 'conferir-cada-campo',
        titulo: 'Conferir cada campo',
        resumo: 'Tipo, tamanho, faixa e lista do que vale — e 400 com o motivo quando não passa.',
        explicacao: [
          'Cada campo tem a sua conferência. Texto: `typeof nome === \'string\'` e não vazio depois do `trim()`. Número inteiro: `Number.isInteger(estoque)`. Faixa: `preco > 0`. Lista fechada: `TIPOS.includes(tipo)`.',
          'O que não passa volta com `400` e uma mensagem que diz **qual** campo e **por quê**. "Dados inválidos" obriga a pessoa a adivinhar; "o preço precisa ser um número maior que zero" diz o que consertar.',
          'A conferência vem **antes** de mudar qualquer coisa. Um pedido recusado não pode deixar metade gravada.',
        ],
        exemplo: `const express = require('express');
const app = express();
app.use(express.json());

app.post('/lanches', (req, res) => {
  const { nome, preco } = req.body;
  if (typeof nome !== 'string' || nome.trim() === '') {
    return res.status(400).json({ erro: 'Falta o nome do lanche.' });
  }
  if (typeof preco !== 'number' || preco <= 0) {
    return res.status(400).json({ erro: 'O preço precisa ser um número maior que zero.' });
  }
  res.status(201).json({ id: 3, nome: nome.trim(), preco });
});

app.listen(3000);`,
        exemploComo: 'servidor',
        exemploPedidos: ['POST /lanches {"nome":"Pastel","preco":"barato"}', 'POST /lanches {"nome":" Pastel ","preco":5}'],
        exemploSaida: `$ node servidor.js

→ POST /lanches {"nome":"Pastel","preco":"barato"}
← 400 Bad Request
{ "erro": "O preço precisa ser um número maior que zero." }

→ POST /lanches {"nome":" Pastel ","preco":5}
← 201 Created
{ "id": 3, "nome": "Pastel", "preco": 5 }`,
        marcas: ['400', 'typeof', 'trim', 'Number.isInteger', 'includes'],
      },
      {
        id: 'so-o-conferido',
        titulo: 'Gravar só o que foi conferido',
        resumo: 'O id é do servidor, e campo que ninguém conferiu não entra.',
        explicacao: [
          'Gravar o `req.body` inteiro parece economia e é uma porta aberta: o cliente manda `"id": 1` e o lanche novo ganha o id de outro; manda `"gratis": true` e o campo entra no cadastro sem ninguém ter decidido que ele existe.',
          'O item novo se monta campo por campo, com o que foi conferido. O **id é o servidor quem dá** — o próximo número, ou o que o banco devolver —, nunca o cliente.',
        ],
        atencao: 'lanches.push(req.body) passa em todo teste que manda só nome e preço. O defeito só aparece no dia em que alguém manda um campo a mais.',
        marcas: ['req.body', 'id', 'campos conferidos'],
      },
    ],
  },
  {
    id: 'crud',
    topicos: [
      {
        id: 'crud',
        titulo: 'Criar, ler, alterar, remover',
        resumo: 'As quatro operações de todo cadastro, e o método de cada uma.',
        explicacao: [
          'Quase todo sistema é um cadastro de alguma coisa, e todo cadastro faz quatro operações: **criar**, **ler**, **alterar** e **remover**. Em inglês as iniciais formam CRUD, e é por esse nome que se procura.',
          'Numa API REST cada operação é um método no mesmo recurso: `POST /lanches` cria, `GET /lanches` e `GET /lanches/:id` leem, `PUT /lanches/:id` altera, `DELETE /lanches/:id` remove.',
        ],
        marcas: ['CRUD', 'criar', 'ler', 'alterar', 'remover'],
      },
      {
        id: 'put',
        titulo: 'Alterar com PUT',
        resumo: 'Achar o item, conferir os dados como no cadastro, e devolver como ficou.',
        explicacao: [
          'O `PUT` manda os dados novos de um item que já existe. São três passos, nesta ordem: achar o item pelo id, e responder `404` se ele não existe; conferir os dados com as **mesmas** regras do cadastro, e responder `400` se não passam; e só então trocar.',
          'As regras são as mesmas porque o item alterado precisa continuar válido. Um `PUT` que confere menos do que o `POST` é o caminho por onde o preço `"barato"` entra no cadastro.',
          'A resposta é `200` com o item como ficou, para o cliente não precisar pedir de novo.',
        ],
        marcas: ['PUT', 'alterar', '404', '400'],
      },
      {
        id: 'remover',
        titulo: 'Remover com DELETE',
        resumo: 'O findIndex devolve -1 quando não acha, e o splice(-1) apaga o último.',
        explicacao: [
          '`lanches.findIndex(l => l.id === id)` devolve a posição do item, ou `-1` quando não acha. `lanches.splice(posicao, 1)` tira um item daquela posição.',
          'A armadilha é juntar os dois sem conferir: `splice(-1, 1)` não falha, ele apaga o **último** item da lista. Remover um id que não existe acaba apagando quem não tem nada com isso, e a resposta ainda diz que deu certo.',
          'Por isso o `-1` vira `404` antes do `splice`, e o `DELETE` que deu certo responde `204`, sem corpo.',
        ],
        exemplo: `const express = require('express');
const app = express();

const lanches = [
  { id: 1, nome: 'Pão de queijo', preco: 3 },
  { id: 2, nome: 'Suco de caju', preco: 4 },
];

app.delete('/lanches/:id', (req, res) => {
  const i = lanches.findIndex(l => l.id === Number(req.params.id));
  lanches.splice(i, 1);
  res.status(204).end();
});

app.get('/lanches', (req, res) => res.json(lanches));

app.listen(3000);`,
        exemploComo: 'servidor',
        exemploPedidos: ['DELETE /lanches/9', 'GET /lanches'],
        exemploSaida: `$ node servidor.js

→ DELETE /lanches/9
← 204 No Content

→ GET /lanches
← 200 OK
[{ "id": 1, "nome": "Pão de queijo", "preco": 3 }]`,
        atencao: 'Este exemplo está errado de propósito: o DELETE de um id que não existe apagou o suco de caju e respondeu 204. Falta o if (i === -1) com o 404 antes do splice.',
        marcas: ['DELETE', 'findIndex', 'splice', '-1', '204'],
      },
      {
        id: 'get-nao-muda',
        titulo: 'O GET não muda nada',
        resumo: 'Ler pode ser repetido mil vezes; mudar, não.',
        explicacao: [
          'O `GET` é **seguro**: pedir mil vezes dá o mesmo que pedir uma, e nada muda no servidor. Os navegadores, os buscadores e as prévias de link contam com isso e abrem `GET` sozinhos, sem ninguém clicar.',
          'Uma rota `GET /lanches/2/apagar` funciona no teste e apaga o lanche no dia em que alguém manda o link num grupo, e o mensageiro abre para mostrar a prévia. Mudar é `POST`, `PUT` ou `DELETE`, sempre.',
        ],
        marcas: ['GET', 'seguro', 'prévia de link'],
      },
    ],
  },
  {
    id: 'banco',
    topicos: [
      {
        id: 'por-que-banco',
        titulo: 'A lista morre com o servidor',
        resumo: 'O que está numa variável some no Ctrl+C; o que está no banco fica.',
        explicacao: [
          'Até aqui os lanches moravam numa lista dentro do programa. Ela vive enquanto o servidor está de pé: o `Ctrl+C` apaga tudo o que foi cadastrado, e o servidor sobe de novo com a lista de partida.',
          'Para os dados sobreviverem, eles vão para um **banco de dados** — um arquivo que o servidor lê e escreve com as consultas da CC005. O servidor pode parar, o computador pode desligar, e os dados continuam no arquivo.',
        ],
        marcas: ['persistir', 'banco de dados', 'memória'],
      },
      {
        id: 'node-sqlite',
        titulo: 'O SQLite dentro do Node',
        resumo: 'node:sqlite abre o arquivo, e prepare roda a consulta da CC005.',
        explicacao: [
          'O Node traz um SQLite dentro dele, no módulo `node:sqlite`. `new DatabaseSync(\'cantina.db\')` abre o arquivo do banco, e cria se não existir. Como o módulo ainda é novo, o Node escreve um aviso de "experimental" no terminal ao abrir — é só um aviso.',
          '`db.exec` roda comandos que não devolvem nada, como o `CREATE TABLE IF NOT EXISTS` do começo. `db.prepare(sql)` prepara uma consulta, e ela roda de três jeitos: `.all()` devolve todas as linhas, `.get()` devolve a primeira (ou `undefined`), e `.run()` executa um comando que muda — e devolve quantas linhas mudou em `changes` e o id do que inseriu em `lastInsertRowid`.',
          'O `changes` é o que diz se o `DELETE` achou alguém: zero linhas mudadas é `404`.',
        ],
        exemplo: `const express = require('express');
const { DatabaseSync } = require('node:sqlite');

const db = new DatabaseSync(':memory:');
db.exec('CREATE TABLE lanches (id INTEGER PRIMARY KEY, nome TEXT, preco REAL)');
db.exec("INSERT INTO lanches (nome, preco) VALUES ('Pastel', 5)");

const app = express();
app.get('/lanches', (req, res) => {
  res.json(db.prepare('SELECT * FROM lanches').all());
});

app.listen(3000);`,
        exemploComo: 'servidor',
        exemploPedidos: ['GET /lanches'],
        exemploSaida: `$ node servidor.js
(node:4242) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use \`node --trace-warnings ...\` to show where the warning was created)

→ GET /lanches
← 200 OK
[{ "id": 1, "nome": "Pastel", "preco": 5 }]`,
        marcas: ['node:sqlite', 'DatabaseSync', 'prepare', 'all', 'get', 'run', 'changes'],
      },
      {
        id: 'interrogacao',
        titulo: 'O valor vai separado, com ?',
        resumo: 'Colar o que o cliente mandou dentro do comando deixa o cliente escrever SQL.',
        explicacao: [
          'O comando e o valor vão separados: `db.prepare(\'SELECT * FROM lanches WHERE id = ?\').get(id)`. O `?` marca o lugar, e o valor entra depois, como dado — nunca como parte do comando.',
          'Montar o comando colando texto — `"SELECT * FROM lanches WHERE nome = \'" + nome + "\'"` — funciona até o dia em que o nome tem um apóstrofo, como `Pão d\'água`: o comando quebra no meio. E quem manda o pedido de propósito pode escrever um pedaço de SQL no lugar do nome e fazer o banco rodar o que quiser. É a **injeção de SQL**, que a CC005 já mostrou do lado do Python.',
        ],
        atencao: 'Dobrar o apóstrofo à mão parece resolver e só adia o problema. O ? existe para que ninguém precise lembrar disso.',
        marcas: ['?', 'parâmetro', 'injeção de SQL'],
      },
      {
        id: 'semear-uma-vez',
        titulo: 'Os dados de partida, uma vez só',
        resumo: 'Inserir a lista inicial a cada subida duplica tudo a cada Ctrl+C.',
        explicacao: [
          'O servidor do banco começa criando a tabela com `CREATE TABLE IF NOT EXISTS`, que não faz nada se ela já existe. Com os dados de partida não há esse cuidado embutido: um `INSERT` no começo do arquivo roda **a cada** vez que o servidor sobe.',
          'Na primeira vez fica certo. Na segunda, cada lanche aparece duas vezes, e na décima, dez. A conferência vem antes: contar as linhas (`SELECT COUNT(*)`) e só inserir a lista quando a tabela está vazia.',
        ],
        marcas: ['IF NOT EXISTS', 'COUNT', 'semear'],
      },
    ],
  },
  {
    id: 'ambiente',
    topicos: [
      {
        id: 'variavel-de-ambiente',
        titulo: 'Variável de ambiente',
        resumo: 'O valor que muda de um computador para outro fica fora do código, e chega em process.env.',
        explicacao: [
          'Uma **variável de ambiente** é um nome com um valor que o sistema entrega ao programa quando ele começa. O Node as põe em `process.env`: `process.env.PORTA` é o valor da variável `PORTA`, sempre como texto, ou `undefined` se ela não existe.',
          'É onde mora o que muda de um lugar para outro sem o código mudar: a porta, o endereço do banco, e principalmente as **senhas e chaves** — a chave da diretoria que libera apagar um membro, a senha de um serviço de e-mail.',
          'O jeito mais simples de declarar várias é um arquivo `.env`, uma variável por linha (`PORTA=3000`). `node --env-file=.env servidor.js` lê o arquivo antes de começar. Sem o `--env-file`, o arquivo está lá e ninguém o lê.',
        ],
        exemplo: `# .env — uma variável por linha, sem aspas e sem espaço em volta do =
PORTA=3000
CHAVE_DA_CANTINA=troque-esta-chave

# package.json
"scripts": {
  "start": "node --env-file=.env servidor.js"
}`,
        exemploComo: 'texto',
        marcas: ['variável de ambiente', 'process.env', '.env', '--env-file'],
      },
      {
        id: 'por-que-nao-versionar',
        titulo: 'O .env não vai para o git',
        resumo: 'O que entra no histórico fica lá para sempre, mesmo depois de apagado.',
        explicacao: [
          'O código vai para o git, e o git guarda **todas** as versões. Uma chave escrita no código, ou um `.env` que entrou num commit, fica no histórico mesmo que o commit seguinte a apague. Quem clona o repositório — e um repositório público é qualquer pessoa — pode voltar àquela versão e ler a chave.',
          'Por isso o `.env` entra no `.gitignore`, ao lado do `node_modules`. No lugar dele vai um `.env.example`, com os **nomes** das variáveis e valores de mentira, para quem baixar o projeto saber o que precisa preencher.',
          'Chave que já vazou não se conserta apagando: troca-se a chave. A velha está no histórico, e o histórico não esquece.',
        ],
        atencao: 'O ls não mostra o .env, porque arquivo começado por ponto é escondido. Ele está lá: ls -a mostra.',
        marcas: ['.gitignore', '.env.example', 'histórico', 'segredo'],
      },
      {
        id: 'falhar-cedo',
        titulo: 'Sem a chave, o servidor não sobe',
        resumo: 'Conferir no começo e parar com process.exit(1) é melhor do que deixar a porta aberta.',
        explicacao: [
          'Se a chave não chegou — o `.env` ficou para trás, o `--env-file` não está no comando —, `process.env.CHAVE_DA_CANTINA` é `undefined`. Comparar a chave do pedido com `undefined` pode dar certo justamente para quem **não** mandou chave nenhuma.',
          'A conferência vem no começo do arquivo: sem a variável, o servidor escreve no terminal qual falta e para com `process.exit(1)`. Um servidor que não sobe chama atenção na hora; um que sobe com a porta aberta passa meses sem ninguém perceber.',
        ],
        marcas: ['process.exit', 'falhar cedo', 'undefined'],
      },
    ],
  },
  {
    id: 'documentar',
    topicos: [
      {
        id: 'documentar-api',
        titulo: 'Documentar a API',
        resumo: 'Cada rota com o método, o caminho, os parâmetros, o corpo e as respostas que ela dá.',
        explicacao: [
          'Quem vai usar a API não lê o código do servidor. Lê a **documentação**: o cardápio, com o que cada pedido faz e o que volta.',
          'Cada rota precisa de cinco coisas: o **método** e o **caminho**; os **parâmetros** — os do caminho, como `:id`, e os da busca, como `?ate=` —; o **corpo** que ela espera, com os campos e o tipo de cada um; e **cada resposta** que ela pode dar, com o código e um exemplo do corpo. As respostas de erro também: a página de quem usa a API precisa saber que `404` significa "não existe" para mostrar a mensagem certa.',
          'A documentação mora num arquivo `API.md` na raiz do projeto, em Markdown, perto do código — documento longe do código envelhece sem ninguém ver.',
        ],
        exemplo: `## GET /lanches/:id

Devolve um lanche.

Parâmetros: id (no caminho) — o número do lanche.

Respostas:
- 200 — o lanche: { "id": 1, "nome": "Pão de queijo", "preco": 3 }
- 404 — não existe lanche com esse id: { "erro": "Lanche não encontrado." }`,
        exemploComo: 'texto',
        marcas: ['documentação', 'API.md', 'parâmetros', 'respostas'],
      },
      {
        id: 'cliente-de-testes',
        titulo: 'O cliente de testes',
        resumo: 'Um programa para mandar qualquer pedido, com qualquer método e corpo, e ver a resposta inteira.',
        explicacao: [
          'O navegador só manda `GET` pela barra de endereço, e esconde o código de status. Para testar uma API inteira usa-se um **cliente de testes**: um programa em que se escolhe o método, se escreve o caminho, os cabeçalhos e o corpo, e se vê a resposta com o código, os cabeçalhos e o corpo.',
          'Os pedidos ficam guardados numa **coleção**, um para cada rota, com os de erro também. Rodar a coleção inteira depois de cada mudança mostra na hora se alguma rota parou de responder o que a documentação promete.',
        ],
        marcas: ['cliente de testes', 'coleção', 'rodar'],
      },
      {
        id: 'api-completa',
        titulo: 'A API completa',
        resumo: 'Tudo junto: as rotas, as conferências, o banco, o ambiente, a documentação e a coleção.',
        explicacao: [
          'Uma API completa cria, lê, altera e remove; confere o que recebe e responde o erro com o código certo; guarda no banco e sobrevive ao `Ctrl+C`; lê os segredos do ambiente; tem cada rota documentada; e tem uma coleção que prova, pedido por pedido, que a documentação diz a verdade.',
          'A demonstração é rodar a coleção com o servidor de pé, na frente de quem avalia, e mostrar que cada resposta é a que o `API.md` descreve — inclusive as de erro.',
        ],
        marcas: ['API completa', 'demonstração'],
      },
    ],
  },
];

const cap = (id: string): TopicoDeVereda[] => {
  const c = CAPITULOS.find(x => x.id === id);
  if (!c) throw new Error(`Capítulo da CC-BE001 inexistente: ${id}`);
  return c.topicos;
};

/** Os tópicos de todos os capítulos, para a trava que confere os exemplos. */
export const TOPICOS_DE_NODE: TopicoDeVereda[] = CAPITULOS.flatMap(c => c.topicos);

export const MODULOS_DE_NODE: ModuloDeVereda[] = [
  {
    id: 'm1',
    titulo: 'O primeiro servidor',
    resumo: 'Um programa que não termina, esperando pedidos.',
    licoes: [
      {
        id: 'm1-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_NODE['m1-teoria'], perguntas: 4,
        titulo: 'Servidor, pedido e resposta',
        resumo: 'O que é um servidor, o que vai num pedido e numa resposta, o npm, e o servidor de pé.',
        topicos: cap('servidor'),
      },
      {
        id: 'm1-lab', tipo: 'servidor', licao: 'primeiro',
        titulo: 'Olá, clube',
        resumo: 'Instalar o Express, subir o servidor e mandar o primeiro pedido.',
        verificacoes: ['instalou', 'responde', 'pediu', 'subiu-de-novo'],
      },
    ],
  },
  {
    id: 'm2',
    titulo: 'Rotas e métodos',
    resumo: 'O caminho diz o quê; o método diz o que fazer.',
    licoes: [
      {
        id: 'm2-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_NODE['m2-teoria'], perguntas: 4,
        titulo: 'A API REST',
        resumo: 'GET, POST, PUT e DELETE, recursos no plural, e os parâmetros que chegam como texto.',
        topicos: cap('rotas'),
      },
      {
        id: 'm2-lab', tipo: 'servidor', licao: 'rotas',
        titulo: 'A lista dos membros',
        resumo: 'A lista inteira, um membro pelo id, e os de uma unidade.',
        verificacoes: ['lista', 'um', 'filtro', 'testou'],
      },
    ],
  },
  {
    id: 'm3',
    titulo: 'Middleware',
    resumo: 'O que fica no meio do caminho, entre o pedido e a rota.',
    licoes: [
      {
        id: 'm3-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_NODE['m3-teoria'], perguntas: 4,
        titulo: 'A fila do pedido',
        resumo: 'O que é middleware, a ordem, o express.json e o middleware de erro.',
        topicos: cap('middleware'),
      },
      {
        id: 'm3-lab', tipo: 'servidor', licao: 'middleware',
        titulo: 'O corpo, o registro e o erro',
        resumo: 'Ler o JSON do cadastro, registrar cada pedido no terminal e responder o erro em JSON.',
        verificacoes: ['corpo-lido', 'registro', 'erro-em-json', 'enviou-json'],
      },
    ],
  },
  {
    id: 'm4',
    titulo: 'Códigos de status',
    resumo: 'Três algarismos que dizem como o pedido terminou.',
    licoes: [
      {
        id: 'm4-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_NODE['m4-teoria'], perguntas: 4,
        titulo: 'Como o pedido terminou',
        resumo: 'As famílias de código, os seis que esta vereda usa, e o erro com mensagem.',
        topicos: cap('status'),
      },
      {
        id: 'm4-lab', tipo: 'servidor', licao: 'status',
        titulo: 'O código certo para cada resposta',
        resumo: '404 para quem não existe, 201 para o cadastro, 204 para o que foi removido.',
        verificacoes: ['nao-encontrado', 'criado', 'sem-conteudo', 'nao-apaga-outro', 'viu-os-codigos'],
      },
    ],
  },
  {
    id: 'm5',
    titulo: 'Validar o que chega',
    resumo: 'O servidor confere tudo, mesmo o que a página já conferiu.',
    licoes: [
      {
        id: 'm5-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_NODE['m5-teoria'], perguntas: 4,
        titulo: 'Nunca confie no pedido',
        resumo: 'Por que conferir no servidor, como conferir cada campo, e gravar só o conferido.',
        topicos: cap('validar'),
      },
      {
        id: 'm5-lab', tipo: 'servidor', licao: 'validar',
        titulo: 'O cadastro que recusa',
        resumo: 'Nome, idade e unidade conferidos, com 400 e o motivo de cada recusa.',
        verificacoes: ['nome', 'idade', 'unidade', 'so-o-conferido'],
      },
    ],
  },
  {
    id: 'm6',
    titulo: 'Criar, ler, alterar e remover',
    resumo: 'As quatro operações de todo cadastro.',
    licoes: [
      {
        id: 'm6-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_NODE['m6-teoria'], perguntas: 4,
        titulo: 'O CRUD inteiro',
        resumo: 'O PUT que confere como o cadastro, o DELETE que não apaga o vizinho, e o GET que não muda nada.',
        topicos: cap('crud'),
      },
      {
        id: 'm6-lab', tipo: 'servidor', licao: 'crud',
        titulo: 'Alterar um membro',
        resumo: 'O PUT com as mesmas regras do cadastro, e o ciclo inteiro no mesmo membro.',
        verificacoes: ['alterar', 'alterar-errado', 'get-nao-apaga', 'ciclo'],
      },
    ],
  },
  {
    id: 'm7',
    titulo: 'Guardar no banco',
    resumo: 'Os dados que sobrevivem ao Ctrl+C.',
    licoes: [
      {
        id: 'm7-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_NODE['m7-teoria'], perguntas: 4,
        titulo: 'O banco por trás da API',
        resumo: 'Por que a lista não basta, o node:sqlite, o valor separado com ? e os dados de partida.',
        topicos: cap('banco'),
      },
      {
        id: 'm7-lab', tipo: 'servidor', licao: 'banco',
        titulo: 'Os membros no banco',
        resumo: 'Trocar a lista por um banco SQLite, sem duplicar e sem colar valor no comando.',
        verificacoes: ['no-banco', 'sem-duplicar', 'parametros', 'remover-e-alterar'],
      },
    ],
  },
  {
    id: 'm8',
    titulo: 'Variáveis de ambiente',
    resumo: 'O segredo fora do código, e fora do git.',
    licoes: [
      {
        id: 'm8-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_NODE['m8-teoria'], perguntas: 4,
        titulo: 'O que não vai para o repositório',
        resumo: 'process.env, o .env e o --env-file, por que não versionar, e parar quando falta a chave.',
        topicos: cap('ambiente'),
      },
      {
        id: 'm8-lab', tipo: 'servidor', licao: 'ambiente',
        titulo: 'A chave da diretoria',
        resumo: 'A chave e a porta lidas do ambiente, o .env fora do git e o servidor que não sobe sem chave.',
        verificacoes: ['chave-do-ambiente', 'porta-do-ambiente', 'sem-chave-fecha', 'fora-do-git', 'sem-segredo-no-codigo'],
      },
    ],
  },
  {
    id: 'm9',
    titulo: 'Documentar e demonstrar',
    resumo: 'A API completa, descrita e provada pelo cliente de testes.',
    licoes: [
      {
        id: 'm9-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_NODE['m9-teoria'], perguntas: 4,
        titulo: 'A API que outra pessoa consegue usar',
        resumo: 'O que a documentação de cada rota diz, o cliente de testes e a coleção, e a API completa.',
        topicos: cap('documentar'),
      },
      {
        id: 'm9-lab', tipo: 'servidor', licao: 'documentar',
        titulo: 'O API.md e a coleção',
        resumo: 'Cada rota documentada, e uma coleção que roda inteira contra o servidor de pé.',
        verificacoes: ['cada-rota', 'parametros', 'colecao-cobre', 'colecao-roda'],
      },
    ],
  },
];
