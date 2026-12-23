/*
  AP063 requisito 3 — a página escrita só no bloco de notas e aberta no
  navegador.

  O laboratório é um computador com três programas na barra de tarefas: o
  Bloco de Notas, o Explorador de Arquivos e o navegador. O que se faz nele é
  o que se faz no computador do clube: escrever, salvar com a extensão certa,
  achar o arquivo na pasta Documentos e abri-lo no navegador.

  ── O que se confere é o arquivo salvo ──────────────────────────────────
  O texto que está no editor e ainda não foi salvo não existe para o
  navegador, e por isso não existe para as tarefas. Conferir o rascunho
  ensinaria que basta digitar — e o primeiro "mudei e não mudou nada" no
  computador do clube viria sem explicação.

  ── E o navegador mostra o que leu quando abriu ─────────────────────────
  Salvar de novo não muda a página que já está aberta: é preciso recarregar.
  É o tropeço de toda primeira página escrita à mão, e a tarefa do navegador
  só fica verde quando o que ele mostra é a versão salva por último.

  ── O .txt que o Bloco de Notas acrescenta ──────────────────────────────
  Com "Documentos de texto (*.txt)" no tipo, o nome digitado ganha .txt no fim
  — e a página vira `pagina.html.txt`, que abre no próprio Bloco de Notas em
  vez de no navegador. É o que os guias descrevem, e não é igual em toda versão
  do programa; o gesto que funciona em qualquer uma é escolher "Todos os
  arquivos (*.*)" e escrever o nome com .html, e é ele que a teoria ensina.
  Com as extensões escondidas, que é o padrão do Windows, o arquivo aparece
  como `pagina.html` na pasta, com o tipo "Documento de texto" ao lado.

  Este arquivo é puro: a tela mora em `PaginaNoBlocoDeNotasLab.tsx`, e as
  tarefas se testam aqui, sem navegador nenhum.
*/

export interface ArquivoDoComputador {
  nome: string;
  conteudo: string;
  /** Em milissegundos, como `Date.now()`. */
  salvoEm: number;
}

export { ROTULO_DO_TIPO, nomeAoSalvar, type TipoAoSalvar } from './salvarComo';

export interface ComputadorDaPagina {
  /** A pasta Documentos, que é onde o Bloco de Notas salva e o Explorador abre. */
  documentos: ArquivoDoComputador[];
  /**
   * O que o navegador mostra: o arquivo e o conteúdo dele **na hora em que foi
   * aberto ou recarregado**. Salvar o arquivo de novo não mexe aqui.
   */
  navegador: { nome: string; mostrado: string } | null;
}

/* A data dos arquivos que já estavam na pasta: fixa, para o teste e a tela
   concordarem, e antes de qualquer coisa que a pessoa salve. */
const ANTES = Date.UTC(2026, 2, 14, 13, 5);

export const COMPUTADOR_INICIAL: ComputadorDaPagina = {
  documentos: [
    {
      nome: 'lista de materiais.txt',
      conteudo: [
        'Acampamento da unidade',
        '',
        '- saco de dormir',
        '- lanterna com pilha de reserva',
        '- prato, caneca e talher',
        '- garrafa de água',
      ].join('\n'),
      salvoEm: ANTES,
    },
    {
      nome: 'horario das reunioes.txt',
      conteudo: 'Sábados, das 14h às 17h, no salão da igreja.',
      salvoEm: ANTES,
    },
  ],
  navegador: null,
};

/** A página que o navegador sabe abrir: termina em .html ou .htm. */
export const ehPagina = (nome: string) => /\.html?$/i.test(nome.trim());

/**
 * O nome como o Explorador o mostra.
 *
 * Com as extensões escondidas, que é o padrão do Windows, sai a última — e só
 * ela: `pagina.html.txt` aparece como `pagina.html`, que é exatamente por que
 * ninguém percebe.
 */
export function nomeNaPasta(nome: string, extensoesVisiveis: boolean): string {
  if (extensoesVisiveis) return nome;
  const ponto = nome.lastIndexOf('.');
  return ponto > 0 ? nome.slice(0, ponto) : nome;
}

/** O nome é de arquivo que já existe na pasta? Diferença de maiúscula não conta, como no Windows. */
export const existeNaPasta = (c: ComputadorDaPagina, nome: string) =>
  c.documentos.some(a => a.nome.toLowerCase() === nome.toLowerCase());

/** Salvar: cria o arquivo, ou escreve por cima do que tem o mesmo nome. */
export function salvar(c: ComputadorDaPagina, nome: string, conteudo: string, agora: number): ComputadorDaPagina {
  const outros = c.documentos.filter(a => a.nome.toLowerCase() !== nome.toLowerCase());
  return { ...c, documentos: [...outros, { nome, conteudo, salvoEm: agora }] };
}

/** Abrir um arquivo da pasta no navegador. Só a página abre; o resto fica como estava. */
export function abrirNoNavegador(c: ComputadorDaPagina, nome: string): ComputadorDaPagina {
  const a = c.documentos.find(x => x.nome === nome);
  if (!a || !ehPagina(a.nome)) return c;
  return { ...c, navegador: { nome: a.nome, mostrado: a.conteudo } };
}

/** Recarregar (F5): o navegador lê o arquivo de novo, do jeito que ele está salvo agora. */
export function recarregar(c: ComputadorDaPagina): ComputadorDaPagina {
  if (!c.navegador) return c;
  const a = c.documentos.find(x => x.nome === c.navegador!.nome);
  /* Apagado ou renomeado desde que abriu: o navegador continua com o que tem,
     como continua de verdade até alguém navegar para outro lugar. */
  if (!a) return c;
  return { ...c, navegador: { nome: a.nome, mostrado: a.conteudo } };
}

/** O endereço que a barra do navegador mostra para um arquivo da pasta Documentos. */
export const enderecoDoArquivo = (nome: string) =>
  `file:///C:/Users/Desbravador/Documents/${encodeURI(nome)}`;

/**
 * A página de que as tarefas falam: a que está aberta no navegador, quando é
 * uma página da pasta; senão, a última página salva.
 *
 * Duas páginas na pasta são possíveis — a de antes de renomear, a cópia de
 * teste —, e a que a pessoa está olhando é a que ela acha que está sendo
 * conferida.
 */
export function paginaEmFoco(c: ComputadorDaPagina): ArquivoDoComputador | null {
  if (c.navegador) {
    const aberta = c.documentos.find(a => a.nome === c.navegador!.nome);
    if (aberta) return aberta;
  }
  const paginas = c.documentos.filter(a => ehPagina(a.nome));
  if (paginas.length === 0) return null;
  return paginas.reduce((m, a) => (a.salvoEm >= m.salvoEm ? a : m));
}

/* ── A leitura da página ─────────────────────────────────────────────────── */

/** Tira os comentários: tag dentro de <!-- --> não é tag. */
const semComentarios = (s: string) => s.replace(/<!--[\s\S]*?-->/g, '');

/**
 * A tag foi escrita no arquivo?
 *
 * Para `body`, a pergunta é sobre o texto, e não sobre o documento lido: o
 * leitor de HTML inventa um body para qualquer arquivo, até o vazio, e aí
 * "tem body" seria verdade para quem não escreveu nada.
 */
const escrita = (fonte: string, tag: string) =>
  new RegExp(`<${tag}(\\s[^>]*)?>`, 'i').test(semComentarios(fonte));

const temTexto = (el: Element | null | undefined) => !!el && (el.textContent ?? '').trim().length > 0;

function ler(fonte: string): Document {
  return new DOMParser().parseFromString(fonte, 'text/html');
}

/** Os quatro campos do formulário de contato, e como cada um se reconhece. */
export const CAMPOS_DO_FORMULARIO: { id: string; nome: string; seletor: string; como: string }[] = [
  { id: 'nome', nome: 'Nome', seletor: 'input[type="text" i][name], input:not([type])[name]', como: 'um <input type="text"> com name' },
  { id: 'email', nome: 'E-mail', seletor: 'input[type="email" i][name]', como: 'um <input type="email"> com name' },
  { id: 'telefone', nome: 'Telefone', seletor: 'input[type="tel" i][name]', como: 'um <input type="tel"> com name' },
  { id: 'mensagem', nome: 'Mensagem', seletor: 'textarea[name]', como: 'um <textarea> com name' },
];

/** Quais dos quatro campos estão dentro de um <form>, com o tipo certo e um name. */
export function camposPresentes(fonte: string): string[] {
  const doc = ler(semComentarios(fonte));
  const forms = [...doc.querySelectorAll('form')];
  return CAMPOS_DO_FORMULARIO
    .filter(c => forms.some(f => f.querySelector(c.seletor)))
    .map(c => c.id);
}

/** Os itens do menu que têm alguma coisa escrita. */
export function itensDoMenu(fonte: string): number {
  const doc = ler(semComentarios(fonte));
  const menus = [...doc.querySelectorAll('menu')];
  return Math.max(0, ...menus.map(m => [...m.querySelectorAll(':scope > li')].filter(temTexto).length));
}

/* ── As tarefas ──────────────────────────────────────────────────────────── */

export interface MetaDaPagina {
  id: string;
  titulo: string;
  detalhe: (c: ComputadorDaPagina) => string;
  onde: string;
  passos: string[];
  feita: (c: ComputadorDaPagina) => boolean;
  andamento?: (c: ComputadorDaPagina) => string | undefined;
}

/** A conferência de uma tag dentro da página salva, com a frase de quando falta. */
function naPagina(c: ComputadorDaPagina, testa: (doc: Document, fonte: string) => boolean): boolean {
  const p = paginaEmFoco(c);
  if (!p) return false;
  return testa(ler(semComentarios(p.conteudo)), p.conteudo);
}

const SEM_PAGINA = 'Ainda não há página salva na pasta Documentos. O que se confere é o arquivo salvo, e não o que está na tela do Bloco de Notas.';

const detalheDe = (frase: string) => (c: ComputadorDaPagina) => (paginaEmFoco(c) ? frase : SEM_PAGINA);

export const METAS_DA_PAGINA: MetaDaPagina[] = [
  {
    id: 'extensao',
    titulo: 'Salvar a página com a extensão .html',
    detalhe: c => {
      const disfarcada = c.documentos.find(a => /\.html?\.txt$/i.test(a.nome));
      if (disfarcada) {
        return `A pasta tem ${disfarcada.nome}: com "Documentos de texto (*.txt)" no tipo, o Bloco de Notas acrescentou .txt no fim, e o arquivo continua sendo texto. Salve de novo escolhendo "Todos os arquivos (*.*)".`;
      }
      return 'Salve o que você escreveu na pasta Documentos, com um nome que termine em .html.';
    },
    onde: 'Bloco de Notas › Arquivo › Salvar como',
    passos: [
      'No Bloco de Notas, abra o menu Arquivo e escolha Salvar como.',
      'Em Tipo, troque "Documentos de texto (*.txt)" por "Todos os arquivos (*.*)".',
      'Em Nome do arquivo, escreva o nome com .html no fim — por exemplo, contato.html.',
      'Clique em Salvar.',
      'Para conferir: no Explorador, ligue Exibir › Extensões de nomes de arquivos e veja o nome inteiro.',
    ],
    feita: c => c.documentos.some(a => ehPagina(a.nome)),
  },
  {
    id: 'navegador',
    titulo: 'Abrir a página no navegador, na versão salva por último',
    detalhe: c => {
      const p = paginaEmFoco(c);
      if (!p) return SEM_PAGINA;
      if (!c.navegador) return `Abra ${p.nome} no navegador: no Explorador, dois cliques no arquivo.`;
      if (c.navegador.mostrado !== p.conteudo) {
        return 'O navegador está mostrando a versão de antes da última vez que você salvou. Aperte F5, ou o botão de recarregar, para ele ler o arquivo de novo.';
      }
      return '';
    },
    onde: 'Explorador › Documentos, e o navegador',
    passos: [
      'Clique em Explorador de Arquivos, na barra de tarefas.',
      'Na pasta Documentos, dê dois cliques no arquivo .html.',
      'Ele abre no navegador. Se você mudar e salvar de novo no Bloco de Notas, volte ao navegador e aperte F5.',
    ],
    feita: c => {
      const p = paginaEmFoco(c);
      return !!p && ehPagina(p.nome) && !!c.navegador && c.navegador.nome === p.nome && c.navegador.mostrado === p.conteudo;
    },
  },
  {
    id: 'title',
    titulo: 'Dar um <title> à página',
    detalhe: detalheDe('No arquivo salvo, falta um <title> com texto dentro do <head>. É ele que dá nome à aba do navegador.'),
    onde: 'Bloco de Notas, dentro do <head>',
    passos: [
      'Escreva <head> logo depois de <html>, e feche com </head>.',
      'Dentro do head, escreva <title>, o nome da página e </title> — por exemplo, Clube Pioneiros — Contato.',
      'Salve (Ctrl+S) e recarregue o navegador: o nome aparece na aba.',
    ],
    feita: c => naPagina(c, doc => temTexto(doc.querySelector('head > title'))),
  },
  {
    id: 'body',
    titulo: 'Pôr o conteúdo dentro do <body>',
    detalhe: detalheDe('No arquivo salvo, falta a tag <body>. Tudo o que aparece na janela vai dentro dela.'),
    onde: 'Bloco de Notas, depois do </head>',
    passos: [
      'Depois do </head>, escreva <body>.',
      'Escreva o conteúdo da página entre <body> e </body>.',
      'Feche com </body> antes do </html>, salve e recarregue.',
    ],
    feita: c => naPagina(c, (_doc, fonte) => escrita(fonte, 'body')),
  },
  {
    id: 'header',
    titulo: 'Escrever o cabeçalho, com <header>',
    detalhe: detalheDe('No arquivo salvo, falta um <header> com alguma coisa escrita — o nome do clube, por exemplo.'),
    onde: 'Bloco de Notas, no começo do <body>',
    passos: [
      'Logo depois de <body>, escreva <header>.',
      'Dentro dele, o nome do clube num título: <h1>Clube Pioneiros</h1>.',
      'Feche com </header>, salve e recarregue.',
    ],
    feita: c => naPagina(c, (doc, fonte) => escrita(fonte, 'header') && temTexto(doc.querySelector('header'))),
  },
  {
    id: 'menu',
    titulo: 'Escrever o menu, com <menu> e pelo menos dois itens',
    detalhe: detalheDe('No arquivo salvo, falta um <menu> com pelo menos dois itens <li> escritos.'),
    onde: 'Bloco de Notas, depois do </header>',
    passos: [
      'Depois do </header>, escreva <menu>.',
      'Dentro dele, um item por linha: <li>Início</li>, <li>Unidades</li>, <li>Contato</li>. Os itens podem levar links: <li><a href="index.html">Início</a></li>.',
      'Feche com </menu>, salve e recarregue.',
    ],
    feita: c => naPagina(c, (_doc, fonte) => itensDoMenu(fonte) >= 2),
    andamento: c => {
      const p = paginaEmFoco(c);
      if (!p) return undefined;
      const n = itensDoMenu(p.conteudo);
      return n === 1 ? '1 de 2 itens' : undefined;
    },
  },
  {
    id: 'footer',
    titulo: 'Escrever o rodapé, com <footer>',
    detalhe: detalheDe('No arquivo salvo, falta um <footer> com alguma coisa escrita — o endereço ou o horário das reuniões.'),
    onde: 'Bloco de Notas, no fim do <body>',
    passos: [
      'Antes do </body>, escreva <footer>.',
      'Dentro dele, o horário das reuniões ou o endereço da sede, num <p>.',
      'Feche com </footer>, salve e recarregue.',
    ],
    feita: c => naPagina(c, (doc, fonte) => escrita(fonte, 'footer') && temTexto(doc.querySelector('footer'))),
  },
  {
    id: 'formulario',
    titulo: 'Escrever o formulário de contato com os quatro campos',
    detalhe: c => {
      const p = paginaEmFoco(c);
      if (!p) return SEM_PAGINA;
      const tem = new Set(camposPresentes(p.conteudo));
      const faltam = CAMPOS_DO_FORMULARIO.filter(x => !tem.has(x.id));
      if (faltam.length === 0) return '';
      return `Dentro do <form>, falta: ${faltam.map(x => `${x.nome} (${x.como})`).join('; ')}.`;
    },
    onde: 'Bloco de Notas, antes do <footer>',
    passos: [
      'Antes do <footer>, escreva <form> e, no fim, </form>.',
      'Dentro do form, para cada campo, um rótulo e o campo: <label for="nome">Nome</label> e <input type="text" id="nome" name="nome">.',
      'O e-mail é <input type="email" ...>, e o telefone é <input type="tel" ...>, cada um com o seu name.',
      'A mensagem é <textarea id="mensagem" name="mensagem"></textarea>.',
      'Por último, <button type="submit">Enviar</button>. Salve e recarregue.',
    ],
    feita: c => naPagina(c, (_doc, fonte) => camposPresentes(fonte).length === CAMPOS_DO_FORMULARIO.length),
    andamento: c => {
      const p = paginaEmFoco(c);
      if (!p) return undefined;
      const n = camposPresentes(p.conteudo).length;
      return n > 0 && n < CAMPOS_DO_FORMULARIO.length ? `${n} de ${CAMPOS_DO_FORMULARIO.length} campos` : undefined;
    },
  },
];

/** A página de referência que a trava usa para provar que toda tarefa se vence. */
export const PAGINA_DE_REFERENCIA = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>Clube Pioneiros — Contato</title>
</head>
<body>
<header>
<h1>Clube Pioneiros</h1>
</header>
<menu>
<li><a href="index.html">Início</a></li>
<li><a href="contato.html">Contato</a></li>
</menu>
<form>
<label for="nome">Nome</label>
<input type="text" id="nome" name="nome">
<label for="email">E-mail</label>
<input type="email" id="email" name="email">
<label for="telefone">Telefone</label>
<input type="tel" id="telefone" name="telefone">
<label for="mensagem">Mensagem</label>
<textarea id="mensagem" name="mensagem"></textarea>
<button type="submit">Enviar</button>
</form>
<footer>
<p>Sábados, das 14h às 17h, no salão da igreja.</p>
</footer>
</body>
</html>
`;
