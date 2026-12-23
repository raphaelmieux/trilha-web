import type { Arquivos } from './paginaViva';
import {
  scriptAntesDoCorpo, type Cenario, type ContextoDoDom, type DefinicaoDaLicaoDeDom, type MetaDoDom,
} from './metasDaCcFe004';

/**
 * O laboratório do requisito 4 da AP064: a página escrita com HTML, CSS e
 * JavaScript, com title, body, menu, center e footer, e um formulário que
 * confere o e-mail e avisa com um alerta no final.
 *
 * É o editor de três arquivos da CC-FE004, com o navegador ao lado
 * (`LaboratorioDaPaginaViva`): "apresentar de forma escrita" é escrever o
 * código, e a página roda enquanto se escreve.
 *
 * ── Abre com o esqueleto e mais nada ─────────────────────────────────────
 * O `index.html` chega com o doctype, o `<head>` e o charset, e dois
 * comentários dizendo onde cada coisa entra. Não chega com `<body>`, nem com
 * `<title>`, nem com os links para a folha e o script: são quatro das sete
 * tarefas, e quem escreveu a página da Web Designer sabe escrevê-las. Os
 * comentários não contam — toda conta lê o código sem eles —, senão o
 * enunciado fecharia a tarefa que ele descreve.
 *
 * ── O e-mail errado da conferência tem arroba ────────────────────────────
 * "ana@gmail" passa pelo `type="email"` do navegador, que só pede alguma coisa
 * dos dois lados da arroba, e não passa pela expressão que a lição ensina, que
 * pede o ponto. É o caso que separa a validação do script da do navegador: com
 * um e-mail sem arroba, o navegador recusaria sozinho, o script nunca seria
 * chamado, e a tarefa aprovaria uma página sem script nenhum. E é também o caso
 * que derruba o `includes('@')`, que é a primeira conferência de todo mundo.
 *
 * ── O alerta é anotado pelo bastidor ─────────────────────────────────────
 * A conferência roda em páginas escondidas sem caixinha nenhuma; o bastidor
 * anota o texto de cada `alert()` (`ResultadoDoCenario.alertas`), e é ele que
 * as tarefas leem. Na prévia a caixinha abre de verdade.
 */

export const INDEX_INICIAL = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <!-- Aqui em cima entram o nome da aba, a folha de estilo e o script. -->
</head>
<!-- O corpo da página entra aqui: o menu, o center com o nome do clube,
     o formulário de contato com o e-mail e o footer. -->
</html>
`;

export const ESTILO_INICIAL = `/* A folha de estilo da página do clube. */
`;

export const SCRIPT_INICIAL = `// O script que confere o e-mail do formulário de contato.
`;

/* O campo do e-mail, como quer que a pessoa o tenha escrito: pelo tipo, ou pelo
   nome e pelo id que dizem "mail". */
const CAMPO_DO_EMAIL = [
  'form input[type="email"]', 'form input[name*="mail"]', 'form input[id*="mail"]',
  'form input[name*="Mail"]', 'form input[id*="Mail"]',
].join(', ');

export const EMAIL_SEM_PONTO = 'ana@gmail';
export const EMAIL_CERTO = 'ana.souza@clube.org.br';

const enviarCom = (email: string): Cenario['passos'] => [
  { acao: 'ler', chave: 'antes', seletor: 'body', como: 'texto' },
  { acao: 'preencher', seletor: 'form' },
  { acao: 'limpar', seletor: CAMPO_DO_EMAIL },
  { acao: 'digitar', seletor: CAMPO_DO_EMAIL, texto: email },
  { acao: 'enviar', seletor: 'form' },
  { acao: 'ler', chave: 'depois', seletor: 'body', como: 'texto' },
];

export const CENARIOS_DA_PAGINA: Cenario[] = [
  {
    id: 'pagina',
    passos: [
      { acao: 'ler', chave: 'titulo', seletor: 'head', como: 'titulo' },
      { acao: 'ler', chave: 'links', seletor: 'menu li a[href]', como: 'contagem' },
      { acao: 'ler', chave: 'center', seletor: 'center', como: 'texto' },
      { acao: 'ler', chave: 'rodape', seletor: 'footer', como: 'texto' },
      { acao: 'ler', chave: 'fundoDoRodape', seletor: 'footer', como: 'estilo', propriedade: 'background-color' },
      { acao: 'ler', chave: 'corpo', seletor: 'body', como: 'texto' },
      { acao: 'ler', chave: 'formulario', seletor: 'form', como: 'existe' },
      { acao: 'ler', chave: 'email', seletor: CAMPO_DO_EMAIL, como: 'existe' },
    ],
  },
  { id: 'invalido', passos: enviarCom(EMAIL_SEM_PONTO) },
  { id: 'valido', passos: enviarCom(EMAIL_CERTO) },
];

/* ── As contas ──────────────────────────────────────────────────────────── */

/** O código sem comentários: o enunciado escrito em comentário não fecha tarefa nenhuma. */
export const semComentariosDeHtml = (html: string) => html.replace(/<!--[\s\S]*?-->/g, '');
const semComentariosDeCss = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const semComentariosDeJs = (js: string) => js.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

const html = (ctx: ContextoDoDom) => semComentariosDeHtml(ctx.arquivos['index.html'] ?? '');
const leitura = (ctx: ContextoDoDom, cenario: string, chave: string) => ctx.cenarios?.[cenario]?.leituras[chave];
const resultado = (ctx: ContextoDoDom, cenario: string) => ctx.cenarios?.[cenario];
const textoDe = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** O fundo de verdade: a cor que o navegador devolve para "nenhum" não conta. */
const temFundo = (cor: unknown) => {
  const c = textoDe(cor).replace(/\s+/g, '').toLowerCase();
  return c !== '' && c !== 'transparent' && c !== 'rgba(0,0,0,0)' && c !== 'initial' && c !== 'inherit';
};

const ligaFolha = (h: string) => [...h.matchAll(/<link\b([^>]*)>/gi)].some(m =>
  /\brel\s*=\s*["']?stylesheet/i.test(m[1])
  && /\bhref\s*=\s*["']?([^"'\s>]+)/i.exec(m[1])?.[1]?.replace(/^\.\//, '') === 'estilo.css');

const ligaScript = (h: string) => [...h.matchAll(/<script\b([^>]*)>/gi)].some(m =>
  /\bsrc\s*=\s*["']?([^"'\s>]+)/i.exec(m[1])?.[1]?.replace(/^\.\//, '') === 'script.js');

/** A folha tem pelo menos uma regra com uma declaração dentro. */
const temRegra = (css: string) => /[^{}\s][^{}]*\{[^{}]*[\w-]+\s*:\s*[^;{}\s][^{}]*\}/.test(semComentariosDeCss(css));

const temScript = (js: string) => semComentariosDeJs(js).trim().length > 0;

/* O motivo que vem antes de todos, nas tarefas que leem a página rodando. */
function motivoDaPagina(ctx: ContextoDoDom, ...cenarios: string[]): string | undefined {
  if (!ctx.cenarios) return 'Clique em Conferir para a página rodar com os testes.';
  if (scriptAntesDoCorpo(ctx.arquivos['index.html'] ?? '')) {
    return 'O script está no head sem defer: ele roda antes de o formulário existir e não acha nada.';
  }
  const erro = cenarios.flatMap(c => resultado(ctx, c)?.erros ?? [])[0];
  if (erro) return `A página parou num erro${erro.linha ? ` na linha ${erro.linha}` : ''}: ${erro.texto}`;
  if (cenarios.some(c => resultado(ctx, c)?.recarregou)) {
    return 'A página recarregou ao enviar o formulário, e o aviso sumiu junto. Falta o preventDefault().';
  }
  if (!leitura(ctx, 'pagina', 'formulario') || !leitura(ctx, 'pagina', 'email')) {
    return 'Não achei um formulário com um campo de e-mail na página.';
  }
  return undefined;
}

const rodouLimpo = (ctx: ContextoDoDom, ...cenarios: string[]) =>
  !!ctx.cenarios && !scriptAntesDoCorpo(ctx.arquivos['index.html'] ?? '')
  && cenarios.every(c => {
    const r = resultado(ctx, c);
    return !!r && !r.recarregou && r.erros.length === 0 && r.falhas.length === 0;
  });

/** O que a página fez quando o e-mail estava errado: um alerta, ou um texto novo na tela. */
function avisouDoErro(ctx: ContextoDoDom): boolean {
  const r = resultado(ctx, 'invalido');
  if (!r) return false;
  const alertas = r.alertas ?? [];
  const sucesso = resultado(ctx, 'valido')?.alertas ?? [];
  /* O mesmo alerta nos dois casos é o alerta que sai sempre: ninguém conferiu nada. */
  if (alertas.some(a => sucesso.includes(a))) return false;
  if (alertas.some(a => a.trim() !== '')) return true;
  return textoDe(r.leituras.depois) !== textoDe(r.leituras.antes);
}

/* ── As tarefas ─────────────────────────────────────────────────────────── */

export const METAS_DA_PAGINA_COM_VALIDACAO: MetaDoDom[] = [
  {
    id: 'titulo',
    titulo: 'Dar um nome à aba com o <title>',
    passos: [
      'Abra o index.html na lateral.',
      'Dentro do <head>, depois do <meta charset>, escreva <title>Clube Pioneiros — Contato</title>, com o nome do seu clube.',
      'Clique em Conferir: o nome aparece na aba do navegador.',
    ],
    feita: ctx => /<head\b[\s\S]*<title\b[^>]*>[^<]*\S[^<]*<\/title>[\s\S]*<\/head>/i.test(html(ctx))
      && textoDe(leitura(ctx, 'pagina', 'titulo')) !== '',
    motivo: ctx => (!/<title\b/i.test(html(ctx))
      ? 'Ainda não há <title> no index.html.'
      : !/<head\b[\s\S]*<title\b[\s\S]*<\/head>/i.test(html(ctx))
        ? 'O <title> precisa morar dentro do <head>.'
        : !ctx.cenarios ? 'Clique em Conferir.' : 'O <title> está vazio.'),
  },
  {
    id: 'corpo',
    titulo: 'Escrever a página dentro do <body>',
    passos: [
      'No index.html, onde o comentário diz que o corpo entra, escreva <body> e, mais abaixo, </body>.',
      'Tudo o que aparece na página fica entre os dois: o menu, o center, o formulário e o footer.',
      'Clique em Conferir.',
    ],
    feita: ctx => /<body\b[^>]*>[\s\S]*<\/body>/i.test(html(ctx)) && textoDe(leitura(ctx, 'pagina', 'corpo')).length >= 20,
    motivo: ctx => (!/<body\b/i.test(html(ctx)) || !/<\/body>/i.test(html(ctx))
      ? 'Falta escrever o <body> e o </body> no index.html.'
      : !ctx.cenarios ? 'Clique em Conferir.' : 'O <body> está quase vazio: a página ainda não mostra nada.'),
  },
  {
    id: 'menu',
    titulo: 'Montar o <menu> com links',
    passos: [
      'Dentro do <body>, escreva <menu> e </menu>.',
      'Entre os dois, um <li> para cada opção, com um link dentro: <li><a href="#contato">Contato</a></li>.',
      'Ponha pelo menos duas opções, como Início e Contato.',
      'Clique em Conferir.',
    ],
    feita: ctx => Number(leitura(ctx, 'pagina', 'links') ?? 0) >= 2,
    motivo: ctx => (!ctx.cenarios ? 'Clique em Conferir.'
      : `O menu tem ${Number(leitura(ctx, 'pagina', 'links') ?? 0)} link(s) dentro de <li>; faltam pelo menos dois.`),
  },
  {
    id: 'center',
    titulo: 'Centralizar o nome do clube com o <center>',
    passos: [
      'Dentro do <body>, escreva <center> e </center>.',
      'Entre os dois, o nome do clube num <h1> e o horário da reunião num <p>.',
      'Clique em Conferir: os dois aparecem no meio da página.',
    ],
    feita: ctx => textoDe(leitura(ctx, 'pagina', 'center')) !== '',
    motivo: ctx => (!ctx.cenarios ? 'Clique em Conferir.' : 'Não achei um <center> com texto dentro.'),
  },
  {
    id: 'rodape',
    titulo: 'Fechar a página com um <footer> que o CSS pinta',
    passos: [
      'No fim do <body>, escreva <footer> com o endereço da sede ou o contato do clube.',
      'No estilo.css, escreva uma regra para ele: footer { background-color: #1B4D3E; color: #FFFFFF; padding: 12px; }.',
      'Clique em Conferir: o rodapé ganha a cor de fundo.',
    ],
    feita: ctx => textoDe(leitura(ctx, 'pagina', 'rodape')) !== '' && temFundo(leitura(ctx, 'pagina', 'fundoDoRodape')),
    motivo: ctx => (!ctx.cenarios ? 'Clique em Conferir.'
      : textoDe(leitura(ctx, 'pagina', 'rodape')) === '' ? 'Não achei um <footer> com texto dentro.'
        : 'O <footer> existe, mas a folha de estilo ainda não dá a ele uma cor de fundo.'),
  },
  {
    id: 'ligados',
    titulo: 'Ligar a folha de estilo e o script à página',
    passos: [
      'No <head>, escreva <link rel="stylesheet" href="estilo.css"> para chamar a folha.',
      'Logo abaixo, escreva <script src="script.js" defer></script> para chamar o script. O defer faz ele esperar a página carregar.',
      'O estilo.css precisa de pelo menos uma regra, e o script.js de código, e não só do comentário.',
    ],
    feita: ctx => ligaFolha(html(ctx)) && ligaScript(html(ctx))
      && temRegra(ctx.arquivos['estilo.css'] ?? '') && temScript(ctx.arquivos['script.js'] ?? ''),
    motivo: ctx => (!ligaFolha(html(ctx)) ? 'O index.html ainda não chama o estilo.css por um <link rel="stylesheet">.'
      : !ligaScript(html(ctx)) ? 'O index.html ainda não chama o script.js por um <script src>.'
        : !temRegra(ctx.arquivos['estilo.css'] ?? '') ? 'O estilo.css ainda não tem nenhuma regra.'
          : 'O script.js ainda só tem o comentário.'),
  },
  {
    id: 'confere',
    titulo: 'Conferir o e-mail no script, antes de enviar',
    passos: [
      'No formulário, ponha um campo de e-mail com id: <input type="email" id="email">, e um botão <button type="submit">Enviar</button>.',
      'No script.js, pegue o formulário com document.querySelector e espere o envio com addEventListener(\'submit\', ...).',
      'Dentro, leia o e-mail com .value.trim() e confira o formato com a expressão da lição, que pede a arroba e o ponto depois dela.',
      'Se estiver errado, chame evento.preventDefault() e avise com alert(\'Confira o e-mail...\').',
      `A conferência tenta "${EMAIL_SEM_PONTO}": tem arroba e falta o ponto. O navegador deixa passar; o seu script, não.`,
    ],
    feita: ctx => rodouLimpo(ctx, 'invalido', 'valido') && avisouDoErro(ctx),
    motivo: ctx => {
      const comum = motivoDaPagina(ctx, 'invalido');
      if (comum) return comum;
      const sucesso = resultado(ctx, 'valido')?.alertas ?? [];
      if ((resultado(ctx, 'invalido')?.alertas ?? []).some(a => sucesso.includes(a))) {
        return `Com "${EMAIL_SEM_PONTO}" apareceu o mesmo alerta do e-mail certo: o script avisa sem conferir.`;
      }
      return `Com "${EMAIL_SEM_PONTO}" a página não avisou nada. Ele tem arroba e falta o ponto depois dela.`;
    },
  },
  {
    id: 'alerta',
    titulo: 'Avisar com um alerta no final',
    passos: [
      'No script, depois da conferência, quando o e-mail estiver certo: evento.preventDefault() e alert(\'Mensagem enviada. Obrigado!\').',
      'O preventDefault segura o envio: sem ele a página recarrega e o aviso some.',
      `Clique em Conferir: com "${EMAIL_CERTO}", o alerta aparece.`,
    ],
    feita: ctx => rodouLimpo(ctx, 'valido') && (resultado(ctx, 'valido')?.alertas ?? []).some(a => a.trim() !== ''),
    motivo: ctx => motivoDaPagina(ctx, 'valido') ?? `Com "${EMAIL_CERTO}", nenhum alerta apareceu no fim.`,
  },
];

export const DEFINICAO_DA_PAGINA_COM_VALIDACAO: DefinicaoDaLicaoDeDom = {
  projeto: 'site-do-clube',
  abre: 'index.html',
  editaveis: ['index.html', 'estilo.css', 'script.js'],
  arquivos: { 'index.html': INDEX_INICIAL, 'estilo.css': ESTILO_INICIAL, 'script.js': SCRIPT_INICIAL } satisfies Arquivos,
  cenarios: CENARIOS_DA_PAGINA,
  metas: METAS_DA_PAGINA_COM_VALIDACAO,
};
