import type { Pasta } from './nodeSimulado';
import type { Bancos } from './sqliteNoNode';
import { pedidoDoFormulario, pedidoGet } from './navegadorDoServidor';
import {
  ehResposta, fontesDe,
  type Cenario, type ContextoDoServidor, type DefinicaoDaLicaoDeServidor, type MetaDoServidor, type Resposta,
} from './metasDaCcBe001';

/**
 * A página dinâmica da AP064 (requisito 6.1): o site do clube com cadastro
 * de usuário e formulário de contato.
 *
 * O documento diz "PHP ou uma linguagem de sua preferência", e o dono da
 * plataforma escolheu Node com Express, o mesmo servidor simulado da vereda
 * CC-BE001, com o banco do node:sqlite. A janela é a de lá — o editor, o
 * terminal e, no lugar do cliente de testes, um navegador: a página
 * dinâmica se usa como um visitante a usaria, clicando no link, preenchendo
 * e enviando.
 *
 * ── O que chega pronto, e o que se escreve ──────────────────────────────
 * O servidor chega de pé com o banco aberto num arquivo e as duas tabelas
 * criadas, a função que escreve a página em volta do conteúdo e a página
 * inicial dizendo que o site está em construção. As rotas do cadastro e do
 * contato se escrevem: é o caminho de um formulário que grava, que é o que
 * a teoria do módulo 6 ensina. Abrir o banco e criar a tabela é da vereda
 * de banco de dados, e cobrá-lo aqui mediria outra coisa.
 *
 * ── Como se confere ──────────────────────────────────────────────────────
 * Como na CC-BE001: o servidor de agora sobe escondido e recebe os pedidos
 * de cada cenário, do jeito que o navegador os mandaria — formulário em
 * `application/x-www-form-urlencoded`. A contagem da página inicial se
 * confere com três cadastros, e não com um: o "1" escrito à mão acerta um
 * e erra três. E o que ficou gravado se lê nos **bytes do arquivo do
 * banco** no fim do cenário: a senha digitada não pode estar lá, nem em
 * base64, nem em hex, nem de trás para a frente — e o e-mail precisa estar,
 * senão "não achei a senha" seria verdade num banco vazio.
 */

/* ────────────────────────────────────────────────────────────────────────
   A pasta de partida
   ──────────────────────────────────────────────────────────────────────── */

export const PACOTE_DO_SITE = `{
  "name": "site-do-clube",
  "version": "1.0.0",
  "description": "O site do Clube Pioneiros, com cadastro e contato",
  "main": "servidor.js",
  "scripts": {
    "start": "node servidor.js"
  },
  "license": "ISC",
  "dependencies": {
    "express": "^5.1.0"
  }
}
`;

export const ESTILO_DO_SITE = `body { font-family: system-ui, sans-serif; margin: 0; color: #1F2A24; background: #F6F7F4; }
header { background: #1B4D3E; color: #FFFFFF; padding: 16px 24px; }
header h1 { margin: 0; font-size: 24px; }
header nav a { color: #FFFFFF; margin-right: 16px; }
main { max-width: 640px; margin: 24px auto; padding: 0 24px; }
form { display: grid; gap: 8px; }
label { font-weight: 600; }
input, textarea { font: inherit; padding: 6px 8px; border: 1px solid #9AA59E; border-radius: 4px; }
button { justify-self: start; font: inherit; padding: 6px 16px; background: #1B4D3E; color: #FFFFFF; border: 0; border-radius: 4px; cursor: pointer; }
.erro { color: #A32020; font-weight: 600; }
`;

export const SERVIDOR_DO_SITE = `const express = require('express');
const { DatabaseSync } = require('node:sqlite');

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
  <header><h1>Clube Pioneiros</h1></header>
  <main>\${conteudo}</main>
</body>
</html>\`;
}

app.get('/', (req, res) => {
  res.send(pagina('Início', '<p>O site do clube está em construção.</p>'));
});

app.listen(3000, () => {
  console.log('Site do clube em http://localhost:3000');
});
`;

export const PASTA_DO_SITE: Pasta = {
  'package.json': PACOTE_DO_SITE,
  'servidor.js': SERVIDOR_DO_SITE,
  'public/estilo.css': ESTILO_DO_SITE,
};

/* ────────────────────────────────────────────────────────────────────────
   Os pedidos da conferência
   ──────────────────────────────────────────────────────────────────────── */

const enviar = (caminho: string, pares: [string, string][]) => pedidoDoFormulario('post', caminho, pares, caminho)!;

export const ANA = { nome: 'Ana Souza', email: 'ana.souza@clube.org.br', senha: 'Pioneiros2026' };
export const CONTATO = { nome: 'Bruno Lima', email: 'bruno.lima@clube.org.br', mensagem: 'Quando é a próxima reunião dos conselheiros?' };
/** Os três da contagem, com senhas diferentes entre si e da Ana. */
const TRES = [
  { nome: 'Caio Mendes', email: 'caio.mendes@clube.org.br', senha: 'Aguia2026!' },
  { nome: 'Duda Reis', email: 'duda.reis@clube.org.br', senha: 'Tucano-77' },
  { nome: 'Edu Prado', email: 'edu.prado@clube.org.br', senha: 'Jatoba#2026' },
];
/** O apóstrofo quebra o SQL colado: é a aspa que fecha o texto antes da hora. */
export const ZE = { nome: "Zé d'Ávila", email: 'ze.davila@clube.org.br', senha: 'Lobo-Guara9' };
const MENSAGEM_COM_APOSTROFO = "Posso levar meu primo? Ele é d'outra igreja.";

const cadastrar = (u: { nome: string; email: string; senha: string }) =>
  enviar('/cadastro', [['nome', u.nome], ['email', u.email], ['senha', u.senha]]);

export const CENARIOS_DO_SITE: Cenario[] = [
  {
    id: 'site',
    pedidos: [
      pedidoGet('/'),
      pedidoGet('/cadastro'),
      cadastrar(ANA),
      pedidoGet('/contato'),
      enviar('/contato', [['nome', CONTATO.nome], ['email', CONTATO.email], ['mensagem', CONTATO.mensagem]]),
      pedidoGet('/'),
    ],
    depoisDeReiniciar: [pedidoGet('/')],
  },
  {
    id: 'contagem',
    pedidos: [pedidoGet('/'), ...TRES.map(cadastrar), pedidoGet('/')],
  },
  {
    id: 'recusa',
    pedidos: [
      cadastrar({ nome: 'Caio Mendes', email: 'caio.mendes.clube.org.br', senha: 'Aguia2026!' }),
      cadastrar({ nome: '', email: 'sem.nome@clube.org.br', senha: 'Tucano-77' }),
      cadastrar(ANA),
      cadastrar({ ...ANA, nome: 'Outra Ana' }),
      pedidoGet('/'),
    ],
  },
  {
    id: 'aspas',
    pedidos: [
      cadastrar(ZE),
      enviar('/contato', [['nome', ZE.nome], ['email', ZE.email], ['mensagem', MENSAGEM_COM_APOSTROFO]]),
      pedidoGet('/'),
    ],
  },
];

/* ────────────────────────────────────────────────────────────────────────
   As leituras
   ──────────────────────────────────────────────────────────────────────── */

const resp = (ctx: ContextoDoServidor, id: string, i: number): Resposta | undefined => ctx.cenarios?.[id]?.respostas[i];
const corpo = (r: Resposta | undefined) => (r && ehResposta(r) ? r.corpo : '');
const ok = (r: Resposta | undefined) => !!r && ehResposta(r) && r.status < 400;
const status = (r: Resposta | undefined) => (r && ehResposta(r) ? r.status : null);

/** O texto que se lê na página, sem as etiquetas, os scripts e os estilos. */
export function textoDaPagina(html: string): string {
  return html
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

const numerosDe = (html: string) => (textoDaPagina(html).match(/\b\d+\b/g) ?? []).map(Number);

/** Os endereços dos links da página, já resolvidos a partir da raiz. */
export function linksDe(html: string): string[] {
  return [...html.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"']*)["']/gi)].map(m => {
    try { return new URL(m[1], 'http://localhost:3000/').pathname; } catch { return m[1]; }
  });
}

interface Campo { nome: string; tipo: string }
interface Formulario { metodo: string; acao: string; campos: Campo[] }

const atributo = (tag: string, nome: string) => new RegExp(`\\b${nome}\\s*=\\s*["']([^"']*)["']`, 'i').exec(tag)?.[1]
  ?? new RegExp(`\\b${nome}\\s*=\\s*([^\\s>"']+)`, 'i').exec(tag)?.[1];

/** Os formulários da página: o método, o endereço e os campos com nome. */
export function formulariosDe(html: string): Formulario[] {
  return [...html.matchAll(/<form\b([^>]*)>([\s\S]*?)<\/form>/gi)].map(m => ({
    metodo: (atributo(m[1], 'method') ?? 'get').toLowerCase(),
    acao: atributo(m[1], 'action') ?? '',
    campos: [...m[2].matchAll(/<(input|textarea|select)\b([^>]*)>/gi)]
      .map(c => ({ nome: atributo(c[2], 'name') ?? '', tipo: c[1].toLowerCase() === 'input' ? (atributo(c[2], 'type') ?? 'text').toLowerCase() : c[1].toLowerCase() }))
      .filter(c => c.nome !== ''),
  }));
}

/** O formulário que manda por POST para o caminho, com estes campos. */
function formularioCerto(html: string, caminho: string, campos: string[]): Formulario | undefined {
  return formulariosDe(html).find(f => {
    let alvo = caminho;
    try { alvo = new URL(f.acao || caminho, `http://localhost:3000${caminho}`).pathname; } catch { /* fica o caminho */ }
    return f.metodo === 'post' && alvo === caminho && campos.every(n => f.campos.some(c => c.nome === n));
  });
}

const latin = (b: Uint8Array) => Array.from(b, x => String.fromCharCode(x)).join('');
const utf8 = (t: string) => latin(new TextEncoder().encode(t));

/** O texto aparece, em UTF-8, em algum arquivo de banco? */
export function noBanco(bancos: Bancos | undefined, texto: string): boolean {
  if (!bancos) return false;
  const alvo = utf8(texto);
  return Object.values(bancos).some(b => latin(b).includes(alvo));
}

const hex = (t: string) => Array.from(new TextEncoder().encode(t), b => b.toString(16).padStart(2, '0')).join('');
const base64 = (t: string) => btoa(utf8(t));

/** As formas da senha que não a escondem de quem abrir o arquivo. */
export const formasAbertas = (senha: string) => [senha, base64(senha), hex(senha), hex(senha).toUpperCase(), [...senha].reverse().join('')];

/** O programa chama uma função de hash do node:crypto. */
export function usaHash(fonte: string): boolean {
  const semComentario = fonte.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  return /require\(\s*['"](node:)?crypto['"]\s*\)|from\s+['"](node:)?crypto['"]/.test(semComentario)
    && /\b(scryptSync|scrypt|createHash|pbkdf2Sync|pbkdf2|createHmac)\s*\(/.test(semComentario);
}

/* ────────────────────────────────────────────────────────────────────────
   O motivo comum
   ──────────────────────────────────────────────────────────────────────── */

function motivoComum(ctx: ContextoDoServidor, cenarios: string[]): string | undefined {
  if (!ctx.modulos.express) return 'O Express não está instalado: rode npm install no terminal.';
  if (!ctx.cenarios) return 'Clique em Conferir: o servidor sobe escondido e recebe os pedidos que um visitante mandaria.';
  for (const id of cenarios) {
    const r = ctx.cenarios[id];
    if (!r) return 'Clique em Conferir de novo.';
    if (!r.subiu) {
      const e = r.erro?.split('\n').filter(Boolean).pop();
      return e ? `O servidor não subiu: ${e}` : 'O servidor terminou sem ficar ouvindo na porta 3000: falta o app.listen.';
    }
    const caiu = [...r.respostas, ...r.reinicio].find(x => !ehResposta(x) && x.falha === 'caiu');
    if (caiu) {
      const e = r.erro?.split('\n').filter(Boolean).pop();
      return `O servidor caiu durante a conferência${e ? `: ${e}` : '.'}`;
    }
    const sem = [...r.respostas, ...r.reinicio].find(x => !ehResposta(x));
    if (sem) return 'Um pedido ficou sem resposta: alguma rota termina sem res.send ou res.redirect.';
  }
  return undefined;
}

/* Sem arquivo de banco nenhum, o servidor abriu o banco na memória: ele grava e esquece ao parar. */
const MEMORIA = 'O servidor não deixou arquivo de banco: ele abre o banco na memória, que some quando ele para. Abra com new DatabaseSync(\'clube.db\').';
const semArquivo = (b: Bancos | undefined) => !b || Object.keys(b).length === 0;

const descrever = (r: Resposta | undefined) => (!r ? 'nada' : ehResposta(r) ? `${r.status} ${r.mensagem}` : r.mensagem);

/* ────────────────────────────────────────────────────────────────────────
   As tarefas
   ──────────────────────────────────────────────────────────────────────── */

export const METAS_DO_SITE: MetaDoServidor[] = [
  {
    id: 'inicio',
    titulo: 'Na página inicial, os links e quantos já se cadastraram',
    passos: [
      'Na rota de GET /, troque o "em construção" por um menu com dois links: <a href="/cadastro">Cadastre-se</a> e <a href="/contato">Fale conosco</a>.',
      'Conte os cadastrados no banco: banco.prepare(\'SELECT COUNT(*) AS total FROM usuarios\').get().total.',
      'Escreva o número na página, como "3 desbravadores cadastrados".',
      'Clique em Conferir. Suba o servidor de novo (Ctrl+C e npm start) e veja no navegador: a página mudou porque o banco mudou.',
    ],
    feita: ctx => {
      if (motivoComum(ctx, ['site', 'contagem'])) return false;
      const links = linksDe(corpo(resp(ctx, 'site', 0)));
      if (!links.includes('/cadastro') || !links.includes('/contato')) return false;
      const antes = numerosDe(corpo(resp(ctx, 'contagem', 0)));
      const depois = numerosDe(corpo(resp(ctx, 'contagem', 4)));
      const zero = antes.includes(0) || /\bnenhum/i.test(textoDaPagina(corpo(resp(ctx, 'contagem', 0))));
      return zero && depois.includes(3) && !antes.includes(3);
    },
    motivo: ctx => {
      const comum = motivoComum(ctx, ['site', 'contagem']);
      if (comum) return comum;
      const links = linksDe(corpo(resp(ctx, 'site', 0)));
      if (!links.includes('/cadastro')) return 'A página inicial não tem link para /cadastro.';
      if (!links.includes('/contato')) return 'A página inicial não tem link para /contato.';
      return 'Com o banco vazio a página inicial devia dizer 0, e depois de três cadastros, 3. O número precisa sair do banco, com um COUNT.';
    },
  },
  {
    id: 'formulario',
    titulo: 'Mostrar o formulário de cadastro em /cadastro',
    passos: [
      "Escreva app.get('/cadastro', ...) respondendo com pagina('Cadastro', ...).",
      'Dentro, um <form action="/cadastro" method="post">, com campos de name="nome", name="email" (type="email") e name="senha" (type="password"), cada um com o seu <label>.',
      'Feche com um <button>Cadastrar</button>. O name de cada campo é o nome com que ele chega ao servidor.',
    ],
    feita: ctx => {
      if (motivoComum(ctx, ['site'])) return false;
      const f = formularioCerto(corpo(resp(ctx, 'site', 1)), '/cadastro', ['nome', 'email', 'senha']);
      return !!f && f.campos.some(c => c.nome === 'senha' && c.tipo === 'password');
    },
    motivo: ctx => {
      const comum = motivoComum(ctx, ['site']);
      if (comum) return comum;
      const r = resp(ctx, 'site', 1);
      if (!ok(r)) return `GET /cadastro respondeu ${descrever(r)}.`;
      const fs = formulariosDe(corpo(r));
      if (fs.length === 0) return 'A página de /cadastro não tem <form>.';
      const f = formularioCerto(corpo(r), '/cadastro', ['nome', 'email', 'senha']);
      if (!f) return 'O formulário precisa de method="post", action="/cadastro" e campos com name="nome", name="email" e name="senha".';
      return 'O campo da senha precisa de type="password": o que se digita nele não aparece na tela.';
    },
  },
  {
    id: 'cadastra',
    titulo: 'Gravar o cadastro, e ele continuar lá depois de reiniciar',
    passos: [
      "Escreva app.post('/cadastro', ...). Os campos chegam em req.body: const { nome, email, senha } = req.body.",
      "Grave com os pontos de interrogação: banco.prepare('INSERT INTO usuarios (nome, email, senha) VALUES (?, ?, ?)').run(nome, email, senhaGuardada).",
      "Responda com uma página de boas-vindas, ou com res.redirect('/').",
      'A conferência cadastra, para o servidor e sobe de novo: a página inicial ainda conta o cadastro, porque o banco é o arquivo clube.db.',
    ],
    feita: ctx => {
      if (motivoComum(ctx, ['site'])) return false;
      const r = ctx.cenarios!.site;
      return ok(resp(ctx, 'site', 2)) && noBanco(r.bancos, ANA.email)
        && numerosDe(corpo(r.reinicio[0])).includes(1);
    },
    motivo: ctx => {
      const comum = motivoComum(ctx, ['site']);
      if (comum) return comum;
      const r = resp(ctx, 'site', 2);
      if (!ok(r)) return `POST /cadastro respondeu ${descrever(r)}.`;
      if (semArquivo(ctx.cenarios!.site.bancos)) return MEMORIA;
      if (!noBanco(ctx.cenarios!.site.bancos, ANA.email)) return 'O cadastro respondeu, mas o e-mail não está no banco: falta o INSERT.';
      return 'Depois de subir de novo, a página inicial não contou o cadastro. Conte os usuários com um COUNT no banco.';
    },
  },
  {
    id: 'senha',
    titulo: 'Guardar a senha embaralhada, e não como foi digitada',
    passos: [
      "No alto do servidor: const { scryptSync, randomBytes } = require('node:crypto').",
      "No cadastro, sorteie um sal e embaralhe: const sal = randomBytes(16).toString('hex'); const hash = scryptSync(senha, sal, 32).toString('hex').",
      'Grave o sal junto: senhaGuardada = sal + \':\' + hash. Para conferir um login depois, embaralha-se a senha digitada com o mesmo sal e se compara.',
    ],
    feita: ctx => {
      if (motivoComum(ctx, ['site', 'contagem'])) return false;
      const bancos = [ctx.cenarios!.site.bancos, ctx.cenarios!.contagem.bancos];
      const senhas = [ANA.senha, ...TRES.map(t => t.senha)];
      return noBanco(bancos[0], ANA.email) && usaHash(Object.values(ctx.arquivos).join('\n'))
        && senhas.every(s => formasAbertas(s).every(f => !bancos.some(b => noBanco(b, f))));
    },
    motivo: ctx => {
      const comum = motivoComum(ctx, ['site', 'contagem']);
      if (comum) return comum;
      if (semArquivo(ctx.cenarios!.site.bancos)) return MEMORIA;
      if (!noBanco(ctx.cenarios!.site.bancos, ANA.email)) return 'Primeiro grave o cadastro: sem nada no banco, não há senha para conferir.';
      if (noBanco(ctx.cenarios!.site.bancos, ANA.senha)) return `A senha "${ANA.senha}" está no arquivo do banco do jeito que foi digitada: quem abrir o arquivo a lê.`;
      if (!usaHash(Object.values(ctx.arquivos).join('\n'))) return 'A senha não está aberta, mas o servidor não usa uma função de hash do node:crypto: base64 e de trás para a frente se desfazem.';
      return 'Uma das senhas da conferência está no banco numa forma que se desfaz. Use o scryptSync do node:crypto.';
    },
  },
  {
    id: 'confere',
    titulo: 'Recusar o cadastro errado, sem gravar nada',
    passos: [
      'Antes do INSERT, confira de novo: o nome não está vazio e o e-mail tem arroba. Se não, responda com res.status(400) e uma página explicando.',
      "O e-mail é UNIQUE na tabela: cadastrar o mesmo duas vezes faz o banco recusar, e sem tratar isso o servidor responde 500. Procure antes: banco.prepare('SELECT id FROM usuarios WHERE email = ?').get(email).",
      'Já cadastrado, responda com 400 (ou 409) e uma mensagem que diga o que fazer.',
    ],
    feita: ctx => {
      if (motivoComum(ctx, ['recusa'])) return false;
      const s = [0, 1, 3].map(i => status(resp(ctx, 'recusa', i)));
      return s.every(x => x !== null && x >= 400 && x < 500) && ok(resp(ctx, 'recusa', 2))
        && numerosDe(corpo(resp(ctx, 'recusa', 4))).includes(1);
    },
    motivo: ctx => {
      const comum = motivoComum(ctx, ['recusa']);
      if (comum) return comum;
      const nomes = ['o e-mail sem arroba', 'o nome vazio', '', 'o e-mail repetido'];
      for (const i of [0, 1, 3]) {
        const x = status(resp(ctx, 'recusa', i));
        if (x === 500) return `Com ${nomes[i]} o servidor respondeu 500: o banco recusou e ninguém tratou. Confira antes de gravar e responda 400.`;
        if (x === null || x < 400 || x >= 500) return `Com ${nomes[i]} o servidor respondeu ${descrever(resp(ctx, 'recusa', i))}. Devia recusar com 400.`;
      }
      if (!ok(resp(ctx, 'recusa', 2))) return `O cadastro certo, depois dos errados, respondeu ${descrever(resp(ctx, 'recusa', 2))}.`;
      return 'Depois de três tentativas erradas e uma certa, a página inicial devia contar 1: algum cadastro errado foi gravado.';
    },
  },
  {
    id: 'contato',
    titulo: 'O formulário de contato, que guarda a mensagem para a secretaria',
    passos: [
      'GET /contato mostra um <form action="/contato" method="post"> com name="nome", name="email" e uma <textarea name="mensagem">.',
      "POST /contato grava na tabela contatos, com os pontos de interrogação, e responde \"Mensagem recebida\".",
      'A mensagem é para a secretaria: ela não aparece em nenhuma página pública do site.',
    ],
    feita: ctx => {
      if (motivoComum(ctx, ['site'])) return false;
      const r = ctx.cenarios!.site;
      return !!formularioCerto(corpo(resp(ctx, 'site', 3)), '/contato', ['nome', 'email', 'mensagem'])
        && ok(resp(ctx, 'site', 4)) && noBanco(r.bancos, CONTATO.mensagem)
        && !textoDaPagina(corpo(resp(ctx, 'site', 5))).includes(CONTATO.mensagem);
    },
    motivo: ctx => {
      const comum = motivoComum(ctx, ['site']);
      if (comum) return comum;
      if (!formularioCerto(corpo(resp(ctx, 'site', 3)), '/contato', ['nome', 'email', 'mensagem'])) {
        return 'GET /contato precisa de um formulário com method="post", action="/contato" e campos nome, email e mensagem.';
      }
      if (!ok(resp(ctx, 'site', 4))) return `POST /contato respondeu ${descrever(resp(ctx, 'site', 4))}.`;
      if (semArquivo(ctx.cenarios!.site.bancos)) return MEMORIA;
      if (!noBanco(ctx.cenarios!.site.bancos, CONTATO.mensagem)) return 'O contato respondeu, mas a mensagem não está no banco: falta o INSERT em contatos.';
      return 'A mensagem do contato apareceu na página inicial. Ela é para a secretaria, e não para quem visita o site.';
    },
  },
  {
    id: 'aspas',
    titulo: 'Gravar o nome com apóstrofo, como o do Zé d\'Ávila',
    passos: [
      `A conferência cadastra "${ZE.nome}" e manda uma mensagem com apóstrofo.`,
      `Com o SQL colado, "... VALUES ('" + nome + "')", o apóstrofo do nome fecha o texto antes da hora e o banco recusa: é a porta da injeção de SQL.`,
      'Com os pontos de interrogação, o nome vai separado do comando e passa inteiro.',
    ],
    feita: ctx => {
      if (motivoComum(ctx, ['aspas'])) return false;
      const r = ctx.cenarios!.aspas;
      return ok(resp(ctx, 'aspas', 0)) && ok(resp(ctx, 'aspas', 1))
        && noBanco(r.bancos, ZE.nome) && noBanco(r.bancos, MENSAGEM_COM_APOSTROFO);
    },
    motivo: ctx => {
      const comum = motivoComum(ctx, ['aspas']);
      if (comum) return comum;
      if (!ok(resp(ctx, 'aspas', 0))) return `O cadastro de "${ZE.nome}" respondeu ${descrever(resp(ctx, 'aspas', 0))}: o apóstrofo quebrou o SQL. Use os pontos de interrogação.`;
      if (!ok(resp(ctx, 'aspas', 1))) return `A mensagem com apóstrofo respondeu ${descrever(resp(ctx, 'aspas', 1))}. Use os pontos de interrogação no contato também.`;
      return 'O nome ou a mensagem com apóstrofo não chegou inteiro ao banco.';
    },
  },
  {
    id: 'navegador',
    titulo: 'Cadastrar-se pelo navegador, como um visitante',
    passos: [
      'No terminal, suba o servidor com npm start.',
      'No navegador, abra http://localhost:3000, clique no link do cadastro, preencha e envie.',
      'Se mudar o código, pare o servidor (Ctrl+C) e suba de novo: o navegador fala com o servidor que está de pé, e não com o código do editor.',
    ],
    feita: ctx => {
      const agora = fontesDe(ctx.arquivos);
      return ctx.cliente.some(p => p.fontes === agora && p.pedido.metodo === 'POST'
        && p.pedido.caminho.split('?')[0] === '/cadastro'
        && p.pedido.cabecalhos.some(([k, v]) => k === 'user-agent' && v.includes('navegador do laboratório'))
        && ok(p.resposta));
    },
    motivo: ctx => {
      const agora = fontesDe(ctx.arquivos);
      const doNavegador = ctx.cliente.filter(p => p.pedido.cabecalhos.some(([k, v]) => k === 'user-agent' && v.includes('navegador do laboratório')));
      if (doNavegador.length === 0) return 'O navegador ainda não abriu o site.';
      if (!doNavegador.some(p => p.fontes === agora)) return 'O código mudou depois que o servidor subiu: pare (Ctrl+C), suba de novo e cadastre-se outra vez.';
      return 'Envie o formulário de cadastro pelo navegador, com dados que o servidor aceite.';
    },
  },
];

export const DEFINICAO_DO_SITE_DINAMICO: DefinicaoDaLicaoDeServidor = {
  projeto: 'site-do-clube',
  arquivos: PASTA_DO_SITE,
  modulos: { express: '5.1.0' },
  editaveis: ['servidor.js', 'public/estilo.css'],
  abre: 'servidor.js',
  cenarios: CENARIOS_DO_SITE,
  metas: METAS_DO_SITE,
};
