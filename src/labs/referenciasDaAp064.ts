import type { Arquivos } from './paginaViva';
import { SITE_INICIAL, adicionarBloco, mudarBloco, mudarEstilo, type Site } from './construtorDeSite';
import type { ProjetoDoSite } from './projetoDoSite';

/**
 * As soluções de referência dos laboratórios da AP064.
 *
 * Moram aqui, e não no currículo nem no teste: duas travas as usam — a que
 * confere as metas pelo motor e a que clica —, e gabarito no currículo fica a
 * um import de distância da tela.
 */

export const PAGINA_COM_VALIDACAO: Arquivos = {
  'index.html': `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <title>Clube Pioneiros — Contato</title>
  <link rel="stylesheet" href="estilo.css">
  <script src="script.js" defer></script>
</head>
<body>
  <menu>
    <li><a href="#inicio">Início</a></li>
    <li><a href="#contato">Contato</a></li>
  </menu>
  <center>
    <h1>Clube Pioneiros</h1>
    <p>Reuniões aos sábados, às 14h.</p>
  </center>
  <form id="contato">
    <label for="nome">Nome</label>
    <input id="nome" name="nome" required>
    <label for="email">E-mail</label>
    <input type="email" id="email" name="email" required>
    <button type="submit">Enviar</button>
  </form>
  <footer>Rua das Acácias, 120 — Sobradinho, DF</footer>
</body>
</html>
`,
  'estilo.css': `body { font-family: sans-serif; margin: 0; }
menu { display: flex; gap: 16px; padding: 12px; margin: 0; list-style: none; background: #E8F0EC; }
form { max-width: 360px; margin: 16px auto; display: grid; gap: 6px; }
footer { background-color: #1B4D3E; color: #FFFFFF; padding: 12px; text-align: center; }
`,
  'script.js': `const form = document.querySelector('#contato');
form.addEventListener('submit', (evento) => {
  const email = document.querySelector('#email').value.trim();
  const valido = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email);
  if (!valido) {
    evento.preventDefault();
    alert('Confira o e-mail: ele precisa de um @ e de um ponto depois dele.');
    return;
  }
  evento.preventDefault();
  alert('Mensagem enviada. Obrigado!');
});
`,
};

/** Troca um arquivo da referência, para os enganos que as travas conferem. */
export const comArquivo = (base: Arquivos, nome: string, conteudo: string): Arquivos => ({ ...base, [nome]: conteudo });
/* ── O construtor visual ────────────────────────────────────────────────── */

/** A página do requisito 5 montada pelos gestos do construtor: os mesmos que a tela chama. */
export function siteDeReferencia(): Site {
  let s: Site = { ...SITE_INICIAL, titulo: 'Clube Pioneiros — Contato' };
  let id: number;
  [s, id] = adicionarBloco(s, 'menu', null);
  s = mudarBloco(s, id, { itens: [{ texto: 'Início', link: '#inicio' }, { texto: 'Contato', link: '#contato' }] });
  [s, id] = adicionarBloco(s, 'titulo', id);
  s = mudarBloco(s, id, { texto: 'Clube Pioneiros' });
  s = mudarEstilo(s, id, { alinhamento: 'centro' });
  [s, id] = adicionarBloco(s, 'formulario', id);
  s = mudarBloco(s, id, { conferirEmail: true, avisoFinal: 'Mensagem enviada. Obrigado!' });
  [s, id] = adicionarBloco(s, 'rodape', id);
  s = mudarBloco(s, id, { texto: 'Rua das Acácias, 120 — Sobradinho, DF' });
  s = mudarEstilo(s, id, { fundo: '#1B4D3E', texto: '#FFFFFF' });
  return s;
}

/* ── A página dinâmica (6.1) ─────────────────────────────────────────────── */

/** O servidor da página dinâmica, com cadastro, senha embaralhada e contato. */
export const SERVIDOR_DO_SITE_DINAMICO = `const express = require('express');
const { DatabaseSync } = require('node:sqlite');
const { scryptSync, randomBytes } = require('node:crypto');

const app = express();
// Os campos do formulário chegam no corpo do pedido, codificados como num endereço.
app.use(express.urlencoded({ extended: false }));
// A folha de estilo e as imagens moram na pasta public.
app.use(express.static('public'));

// O banco do site é um arquivo: os cadastros continuam lá amanhã.
const banco = new DatabaseSync('clube.db');
banco.exec(\`CREATE TABLE IF NOT EXISTS usuarios (
  id INTEGER PRIMARY KEY,
  nome TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  senha TEXT NOT NULL
)\`);
banco.exec(\`CREATE TABLE IF NOT EXISTS contatos (
  id INTEGER PRIMARY KEY,
  nome TEXT NOT NULL,
  email TEXT NOT NULL,
  mensagem TEXT NOT NULL
)\`);

// O que alguém escreveu vai para a página como texto, e não como etiqueta.
function escapar(texto) {
  return String(texto).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

// Escreve a página inteira em volta do conteúdo de cada rota.
function pagina(titulo, conteudo) {
  return \`<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <title>\${titulo} — Clube Pioneiros</title>
  <link rel="stylesheet" href="/estilo.css">
</head>
<body>
  <header>
    <h1>Clube Pioneiros</h1>
    <nav><a href="/">Início</a> <a href="/cadastro">Cadastre-se</a> <a href="/contato">Fale conosco</a></nav>
  </header>
  <main>\${conteudo}</main>
</body>
</html>\`;
}

const aviso = erro => (erro ? \`<p class="erro">\${escapar(erro)}</p>\` : '');

app.get('/', (req, res) => {
  const { total } = banco.prepare('SELECT COUNT(*) AS total FROM usuarios').get();
  res.send(pagina('Início', \`<p>Bem-vindo ao site do clube!</p>
<p>\${total} desbravadores cadastrados.</p>\`));
});

function formularioDeCadastro(erro) {
  return pagina('Cadastro', \`\${aviso(erro)}
<form action="/cadastro" method="post">
  <label for="nome">Nome</label>
  <input id="nome" name="nome" required>
  <label for="email">E-mail</label>
  <input id="email" name="email" type="email" required>
  <label for="senha">Senha</label>
  <input id="senha" name="senha" type="password" minlength="6" required>
  <button>Cadastrar</button>
</form>\`);
}

app.get('/cadastro', (req, res) => {
  res.send(formularioDeCadastro());
});

app.post('/cadastro', (req, res) => {
  const nome = (req.body.nome ?? '').trim();
  const email = (req.body.email ?? '').trim().toLowerCase();
  const senha = req.body.senha ?? '';
  if (!nome) return res.status(400).send(formularioDeCadastro('Escreva o seu nome.'));
  if (!email.includes('@')) return res.status(400).send(formularioDeCadastro('Confira o e-mail: falta a arroba.'));
  if (senha.length < 6) return res.status(400).send(formularioDeCadastro('A senha precisa de pelo menos 6 letras ou números.'));
  if (banco.prepare('SELECT id FROM usuarios WHERE email = ?').get(email)) {
    return res.status(409).send(formularioDeCadastro('Este e-mail já está cadastrado.'));
  }
  // A senha vai embaralhada, com um sal sorteado para cada pessoa.
  const sal = randomBytes(16).toString('hex');
  const hash = scryptSync(senha, sal, 32).toString('hex');
  banco.prepare('INSERT INTO usuarios (nome, email, senha) VALUES (?, ?, ?)').run(nome, email, sal + ':' + hash);
  res.send(pagina('Bem-vindo', \`<p>Cadastro feito. Bem-vindo, \${escapar(nome)}!</p>
<p><a href="/">Voltar ao início</a></p>\`));
});

function formularioDeContato(erro) {
  return pagina('Contato', \`\${aviso(erro)}
<form action="/contato" method="post">
  <label for="nome">Nome</label>
  <input id="nome" name="nome" required>
  <label for="email">E-mail</label>
  <input id="email" name="email" type="email" required>
  <label for="mensagem">Mensagem</label>
  <textarea id="mensagem" name="mensagem" rows="4" required></textarea>
  <button>Enviar</button>
</form>\`);
}

app.get('/contato', (req, res) => {
  res.send(formularioDeContato());
});

app.post('/contato', (req, res) => {
  const nome = (req.body.nome ?? '').trim();
  const email = (req.body.email ?? '').trim();
  const mensagem = (req.body.mensagem ?? '').trim();
  if (!nome || !email.includes('@') || !mensagem) {
    return res.status(400).send(formularioDeContato('Preencha o nome, um e-mail com arroba e a mensagem.'));
  }
  banco.prepare('INSERT INTO contatos (nome, email, mensagem) VALUES (?, ?, ?)').run(nome, email, mensagem);
  res.send(pagina('Mensagem recebida', '<p>Mensagem recebida. Obrigado! A secretaria responde por e-mail.</p>'));
});

app.listen(3000, () => {
  console.log('Site do clube em http://localhost:3000');
});
`;

/**
 * O projeto escrito do site do clube (requisito 7), com todas as partes
 * feitas. A Agenda se alcança pelo Sobre, e não pelo Início: o mapa pede
 * caminho, e não link direto.
 */
export const PROJETO_DO_SITE: ProjetoDoSite = {
  capa: { titulo: 'Site do Clube Pioneiros', clube: 'Clube Pioneiros', autor: 'Ana Clara Ribeiro', cidade: 'Sobradinho', data: '2026-12-20' },
  justificativa: 'Toda semana as famílias perguntam no grupo do clube a mesma coisa: que horas começa a reunião, onde fica a autorização do acampamento e quanto custa a camiseta. A secretaria responde uma por uma, e a resposta some no meio das mensagens. Quem chega novo não acha nada.',
  objetivo: 'Reunir em um só lugar a agenda do semestre, as autorizações para imprimir e o contato da secretaria.',
  publico: ['As famílias dos desbravadores', 'Quem procura um clube para o filho'],
  paginas: [
    { id: 'inicio', nome: 'Início', levaA: ['sobre', 'cadastro', 'contato'], conteudo: 'O emblema, o próximo encontro e os atalhos para as outras páginas.', quemEscreve: 'A secretaria' },
    { id: 'sobre', nome: 'Sobre o clube', levaA: ['agenda'], conteudo: 'A história do clube, as unidades e quem são os conselheiros.', quemEscreve: 'O diretor' },
    { id: 'agenda', nome: 'Agenda', levaA: ['inicio'], conteudo: 'As reuniões do semestre, o acampamento e as autorizações para imprimir.', quemEscreve: 'A secretaria' },
    { id: 'cadastro', nome: 'Cadastro', levaA: ['inicio'], conteudo: 'O formulário para a família receber os avisos por e-mail.', quemEscreve: 'O conselheiro de comunicação' },
    { id: 'contato', nome: 'Contato', levaA: ['inicio'], conteudo: 'O formulário de mensagem, o endereço da igreja e o horário das reuniões.', quemEscreve: 'A secretaria' },
  ],
  layout: 'O verde e o amarelo do clube, o emblema no alto de toda página, letra grande, e no celular o menu vira uma lista embaixo do emblema.',
  tecnologia: 'HTML, CSS e JavaScript, com um servidor em Node para o cadastro e o contato.',
  dominio: { endereco: 'clubepioneiros.org.br', registradoEm: 'clube', hospedagem: 'Um serviço de hospedagem com Node, pago pela tesouraria' },
  cronograma: [
    { id: 'e1', nome: 'Aprovar o projeto com a diretoria', data: '2027-01-10' },
    { id: 'e2', nome: 'Desenhar o rascunho das telas', data: '2027-01-24' },
    { id: 'e3', nome: 'Fazer as páginas', data: '2027-02-21' },
    { id: 'e4', nome: 'Testar com algumas famílias', data: '2027-03-07' },
    { id: 'e5', nome: 'Publicar o site', data: '2027-03-14' },
  ],
  manutencao: 'A secretaria atualiza a agenda toda semana, e o conselheiro de comunicação põe as fotos depois de cada evento.',
  conclusao: 'Com o site no ar, as famílias acham sozinhas a agenda e as autorizações, e a secretaria deixa de responder a mesma pergunta toda semana. O próximo passo é apresentar o projeto à diretoria na reunião de janeiro.',
};
