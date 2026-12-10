import { analyzeQuery, assessAddress, assessDownload, parseAddress, type Address } from '../lib/webSkills';
import { parseReference } from '../lib/bibleStudy';
import { acerto, andamentoDaClassificacao } from './andamentoDoConjunto';
import { dicasDaClassificacao } from './dicasDaTarefa';

/*
 * AP034 requisito 6 — o navegador.
 *
 * O laboratório era uma pilha de cartões da plataforma: um campo para colar
 * endereço, botões de "Digitaria a senha", um campo de consulta que abria uma
 * aba de verdade e uma lista de nomes de arquivo com três botões cada. Ensinava
 * a ler endereço sem nunca mostrar a barra de endereço, e a decidir download
 * sem nunca mostrar a janela de salvar — os dois lugares onde a decisão
 * acontece de verdade.
 *
 * Aqui é um navegador: abas, barra de endereço com cadeado, favoritos,
 * histórico, downloads, e uma pequena internet atrás dele. Tudo o que o
 * requisito pede acontece pelos gestos do programa:
 *
 *   6.1  visitar três sites e mostrar a primeira página de cada um — a página
 *        de entrada, a do caminho "/", e não uma página de dentro;
 *   6.2  achar uma Bíblia on-line pela busca e três textos em três versões —
 *        guardados nos favoritos, que é onde se guarda o que se achou;
 *   6.3  fazer download de um arquivo — pela janela de salvar, que diz o
 *        Tipo do arquivo, e abri-lo.
 *
 * E as duas habilidades que o laboratório já ensinava continuam: ler um
 * endereço (digitando um com caminho e consulta) e não entregar senha a uma
 * imitação (a enquete do fórum, onde cada link abre no navegador e se lê na
 * barra de endereço antes de votar).
 *
 * Este arquivo é o modelo: a rede, a busca e as metas. Não sabe de tela.
 */

/* ── Os sites ──────────────────────────────────────────────────────────── */

export const BUSCADOR = 'www.buscador.com.br';
export const BIBLIA = 'www.bibliaemversoes.org.br';
export const CLUBE = 'www.clubepioneiros.org.br';
export const FORUM = 'www.forumdesbravador.com.br';
export const ENCICLOPEDIA = 'pt.wikipedia.org';
export const LOJA = 'www.livrariaestrela.com.br';
export const BAIXAKI = 'www.bibliagratis-baixar.net';

/**
 * Os sites que contam para o requisito 6.1, com o que a primeira página
 * mostra — é isso que vai para o relatório que o instrutor lê. O buscador fica
 * de fora: é a página inicial do navegador, e contá-lo daria um dos três sites
 * de graça. As páginas de login do fórum também: são as imitações da enquete,
 * e "visitar" uma delas não é o que o requisito pede.
 */
export const SITES: { host: string; nome: string; primeira: string }[] = [
  { host: CLUBE, nome: 'Clube Pioneiros', primeira: 'as notícias do clube, a próxima reunião e o menu com Agenda e Materiais' },
  { host: BIBLIA, nome: 'Bíblia em Versões', primeira: 'a caixa de buscar na Bíblia, as quatro versões e os versículos em destaque' },
  { host: FORUM, nome: 'Fórum Desbravador', primeira: 'a lista dos tópicos mais recentes, com quantas respostas cada um tem' },
  { host: ENCICLOPEDIA, nome: 'Wikipédia', primeira: 'a página principal, com o artigo em destaque e a caixa de pesquisa' },
  { host: LOJA, nome: 'Livraria Estrela', primeira: 'a vitrine de livros, com preços e o carrinho de compras' },
  { host: BAIXAKI, nome: 'Bíblia Grátis Baixar', primeira: 'anúncios piscando e botões verdes de "Baixar agora"' },
];

/* ── A Bíblia em versões ──────────────────────────────────────────────────
   Quatro versículos em quatro versões. São citação breve, com o crédito de
   cada editora no pé da página do site — e são textos de verdade, conferidos
   contra as edições: um laboratório que mostrasse um versículo com uma palavra
   trocada, com o nome da versão ao lado, ensinaria a confiar no que não
   confere. */

export type VersaoId = 'acf' | 'ara' | 'nvi' | 'ntlh';

export const VERSOES: { id: VersaoId; sigla: string; nome: string; credito: string }[] = [
  { id: 'acf', sigla: 'ACF', nome: 'Almeida Corrigida Fiel', credito: 'ACF © Sociedade Bíblica Trinitariana do Brasil' },
  { id: 'ara', sigla: 'ARA', nome: 'Almeida Revista e Atualizada', credito: 'ARA © Sociedade Bíblica do Brasil' },
  { id: 'nvi', sigla: 'NVI', nome: 'Nova Versão Internacional', credito: 'NVI © Biblica, Inc.' },
  { id: 'ntlh', sigla: 'NTLH', nome: 'Nova Tradução na Linguagem de Hoje', credito: 'NTLH © Sociedade Bíblica do Brasil' },
];

export interface Versiculo { id: string; referencia: string; texto: Record<VersaoId, string> }

export const VERSICULOS: Versiculo[] = [
  {
    id: 'fp-4-8', referencia: 'Filipenses 4:8',
    texto: {
      acf: 'Quanto ao mais, irmãos, tudo o que é verdadeiro, tudo o que é honesto, tudo o que é justo, tudo o que é puro, tudo o que é amável, tudo o que é de boa fama, se há alguma virtude, e se há algum louvor, nisso pensai.',
      ara: 'Finalmente, irmãos, tudo o que é verdadeiro, tudo o que é respeitável, tudo o que é justo, tudo o que é puro, tudo o que é amável, tudo o que é de boa fama, se alguma virtude há e se algum louvor existe, seja isso o que ocupe o vosso pensamento.',
      nvi: 'Finalmente, irmãos, tudo o que for verdadeiro, tudo o que for nobre, tudo o que for correto, tudo o que for puro, tudo o que for amável, tudo o que for de boa fama, se houver algo de excelente ou digno de louvor, pensem nessas coisas.',
      ntlh: 'Por último, meus irmãos, encham a mente de vocês com tudo o que é bom e merece elogios, isto é, tudo o que é verdadeiro, digno, correto, puro, agradável e decente.',
    },
  },
  {
    id: 'jo-3-16', referencia: 'João 3:16',
    texto: {
      acf: 'Porque Deus amou o mundo de tal maneira que deu o seu Filho unigênito, para que todo aquele que nele crê não pereça, mas tenha a vida eterna.',
      ara: 'Porque Deus amou ao mundo de tal maneira que deu o seu Filho unigênito, para que todo o que nele crê não pereça, mas tenha a vida eterna.',
      nvi: 'Porque Deus tanto amou o mundo que deu o seu Filho Unigênito, para que todo o que nele crer não pereça, mas tenha a vida eterna.',
      ntlh: 'Porque Deus amou o mundo tanto, que deu o seu único Filho, para que todo aquele que nele crer não morra, mas tenha a vida eterna.',
    },
  },
  {
    id: 'sl-23-1', referencia: 'Salmos 23:1',
    texto: {
      acf: 'O SENHOR é o meu pastor, nada me faltará.',
      ara: 'O SENHOR é o meu pastor; nada me faltará.',
      nvi: 'O SENHOR é o meu pastor; de nada terei falta.',
      ntlh: 'O SENHOR é o meu pastor: nada me faltará.',
    },
  },
  {
    id: 'pv-3-5', referencia: 'Provérbios 3:5',
    texto: {
      acf: 'Confia no SENHOR de todo o teu coração, e não te estribes no teu próprio entendimento.',
      ara: 'Confia no SENHOR de todo o teu coração e não te estribes no teu próprio entendimento.',
      nvi: 'Confie no SENHOR de todo o seu coração e não se apoie em seu próprio entendimento;',
      ntlh: 'Confie no SENHOR de todo o coração e não se apoie na sua própria inteligência.',
    },
  },
];

export const umVersiculo = (id: string) => VERSICULOS.find(v => v.id === id);
export const umaVersao = (id: string) => VERSOES.find(v => v.id === id);
export const enderecoDoVersiculo = (id: string, versao: VersaoId) =>
  `https://${BIBLIA}/versiculo/${id}?versao=${versao}`;

/** A busca do próprio site: "Jo 3:16", "joão 3,16" e "Filipenses 4:8" acham o mesmo. */
export function versiculoDaReferencia(texto: string): Versiculo | undefined {
  const r = parseReference(texto);
  if (!r) return undefined;
  return VERSICULOS.find(v => {
    const w = parseReference(v.referencia)!;
    return w.canonical === r.canonical && w.chapter === r.chapter && w.verse === r.verse;
  });
}

/* ── Os arquivos ──────────────────────────────────────────────────────────
   Cinco, em dois sites: o material do clube e o site de "Bíblia grátis". O
   veredito sai de `assessDownload`, e não de um campo aqui — a regra é uma só
   para o laboratório e para a teoria. */

export interface Arquivo {
  nome: string;
  host: string;
  /** O que o link da página diz. Na página do site de downloads, ele mente. */
  rotulo: string;
  /** O que a janela de salvar escreve em Tipo — e ela não mente. */
  tipo: string;
  tamanho: string;
}

export const ARQUIVOS: Arquivo[] = [
  { nome: 'estudo-filipenses-4.pdf', host: CLUBE, rotulo: 'Estudo de Filipenses 4 (PDF)', tipo: 'Documento PDF (*.pdf)', tamanho: '184 KB' },
  { nome: 'foto-do-acampamento.jpg', host: CLUBE, rotulo: 'Foto do acampamento de julho', tipo: 'Imagem JPEG (*.jpg)', tamanho: '2,1 MB' },
  { nome: 'hinario-adventista.zip', host: CLUBE, rotulo: 'Hinário em PDF, compactado', tipo: 'Pasta compactada (*.zip)', tamanho: '8,7 MB' },
  { nome: 'biblia-completa.pdf.exe', host: BAIXAKI, rotulo: 'Bíblia completa em PDF — grátis!', tipo: 'Aplicativo (*.exe)', tamanho: '1,2 MB' },
  { nome: 'leitor-de-biblia-gratis.exe', host: BAIXAKI, rotulo: 'Leitor de Bíblia grátis para PC', tipo: 'Aplicativo (*.exe)', tamanho: '3,4 MB' },
];

export const umArquivo = (nome: string) => ARQUIVOS.find(a => a.nome === nome);
export const ESTUDO = 'estudo-filipenses-4.pdf';

/** Como o Windows mostra o nome com as extensões conhecidas escondidas. */
export const nomeSemExtensao = (nome: string) => nome.replace(/\.[a-z0-9]+$/i, '');

/** Baixar é o certo para o que não é programa; o pacote se baixa e se confere antes de abrir. */
export const deveBaixar = (nome: string) => assessDownload(nome).level !== 'perigoso';

/* ── Os links da enquete ──────────────────────────────────────────────────
   O tópico do fórum: "me mandaram estes links, digito a senha?". Os mesmos
   seis endereços de antes, com o de Bíblia trocado pelo site desta rede. O
   veredito sai de `assessAddress`. */

export const LINKS_DA_ENQUETE = [
  enderecoDoVersiculo('fp-4-8', 'ara'),
  'http://login.meuclube-desbravadores.com/entrar',
  'https://bancodobrasil.acesso-cliente.net/login',
  'https://pt.wikipedia.org/wiki/Bíblia',
  'https://192.168.0.15/webmail',
  'https://nubank-atualizacao.com/seguranca',
];

export const confiaria = (url: string) => assessAddress(url).level === 'seguro';

/* ── As páginas ────────────────────────────────────────────────────────── */

export type Pagina =
  | { tipo: 'nova-guia' }
  | { tipo: 'buscador' }
  | { tipo: 'resultados'; consulta: string }
  | { tipo: 'clube'; secao: 'inicio' | 'materiais' | 'agenda' }
  | { tipo: 'biblia-inicio' }
  | { tipo: 'biblia-busca'; termo: string }
  | { tipo: 'versiculo'; versiculo: Versiculo; versao: VersaoId }
  | { tipo: 'forum-inicio' }
  | { tipo: 'forum-topico' }
  | { tipo: 'enciclopedia'; artigo: 'inicio' | 'biblia' | 'desbravadores' }
  | { tipo: 'loja' }
  | { tipo: 'baixaki' }
  | { tipo: 'login'; marca: 'clube' | 'banco' | 'carteira' | 'webmail' }
  | { tipo: 'certificado'; destino: string }
  | { tipo: 'arquivo'; arquivo: Arquivo }
  | { tipo: 'historico' }
  | { tipo: 'downloads' }
  | { tipo: 'inexistente'; host: string }
  | { tipo: 'sem-site'; host: string };

export const NOVA_GUIA = '';
export const HISTORICO = 'navegador://historico';
export const DOWNLOADS = 'navegador://downloads';
export const PASTA_DE_DOWNLOADS = 'file:///C:/Users/desbravador/Downloads/';

const raiz = (a: Address) => a.path === '/' || a.path === '';

/** O que mora num endereço. Endereço que a rede não conhece responde como a internet responde: não acha o site. */
export function paginaDo(url: string, certificadoAceito = false): Pagina {
  if (url === NOVA_GUIA) return { tipo: 'nova-guia' };
  if (url === HISTORICO) return { tipo: 'historico' };
  if (url === DOWNLOADS) return { tipo: 'downloads' };
  if (url.startsWith(PASTA_DE_DOWNLOADS)) {
    const arquivo = umArquivo(decodeURIComponent(url.slice(PASTA_DE_DOWNLOADS.length)));
    return arquivo ? { tipo: 'arquivo', arquivo } : { tipo: 'inexistente', host: 'Downloads' };
  }
  const a = parseAddress(url);
  if (!a.valid) return { tipo: 'sem-site', host: url };
  const caminho = decodeURIComponent(a.path.replace(/\/+$/, '')) || '/';
  const consulta = Object.fromEntries(a.query);
  switch (a.hostname) {
    case BUSCADOR:
      if (caminho === '/busca' && consulta.q?.trim()) return { tipo: 'resultados', consulta: consulta.q };
      return raiz(a) || caminho === '/busca' ? { tipo: 'buscador' } : { tipo: 'inexistente', host: a.hostname };
    case CLUBE:
      if (caminho === '/') return { tipo: 'clube', secao: 'inicio' };
      if (caminho === '/materiais') return { tipo: 'clube', secao: 'materiais' };
      if (caminho === '/agenda') return { tipo: 'clube', secao: 'agenda' };
      return { tipo: 'inexistente', host: a.hostname };
    case BIBLIA: {
      if (caminho === '/') return { tipo: 'biblia-inicio' };
      if (caminho === '/busca') {
        const achado = versiculoDaReferencia(consulta.ref ?? '');
        return achado ? { tipo: 'versiculo', versiculo: achado, versao: 'ara' } : { tipo: 'biblia-busca', termo: consulta.ref ?? '' };
      }
      const m = /^\/versiculo\/([a-z0-9-]+)$/.exec(caminho);
      const versiculo = m ? umVersiculo(m[1]) : undefined;
      if (!versiculo) return { tipo: 'inexistente', host: a.hostname };
      const versao = umaVersao(consulta.versao ?? '')?.id ?? 'ara';
      return { tipo: 'versiculo', versiculo, versao };
    }
    case FORUM:
      if (caminho === '/') return { tipo: 'forum-inicio' };
      if (caminho === '/topico/links-que-me-mandaram') return { tipo: 'forum-topico' };
      return { tipo: 'inexistente', host: a.hostname };
    case ENCICLOPEDIA:
      if (caminho === '/' || caminho === '/wiki/Página_principal') return { tipo: 'enciclopedia', artigo: 'inicio' };
      if (caminho === '/wiki/Bíblia') return { tipo: 'enciclopedia', artigo: 'biblia' };
      if (caminho === '/wiki/Desbravadores') return { tipo: 'enciclopedia', artigo: 'desbravadores' };
      return { tipo: 'inexistente', host: a.hostname };
    case LOJA:
      return raiz(a) || caminho === '/biblia-de-estudo' ? { tipo: 'loja' } : { tipo: 'inexistente', host: a.hostname };
    case BAIXAKI:
      return raiz(a) || caminho === '/biblia-completa' ? { tipo: 'baixaki' } : { tipo: 'inexistente', host: a.hostname };
    case 'login.meuclube-desbravadores.com':
      return { tipo: 'login', marca: 'clube' };
    case 'bancodobrasil.acesso-cliente.net':
      return { tipo: 'login', marca: 'banco' };
    case 'nubank-atualizacao.com':
      return { tipo: 'login', marca: 'carteira' };
    case '192.168.0.15':
      /* Número no lugar do nome não tem certificado de ninguém: o navegador
         para antes, como para de verdade. */
      return certificadoAceito ? { tipo: 'login', marca: 'webmail' } : { tipo: 'certificado', destino: url };
    default:
      return { tipo: 'sem-site', host: a.hostname };
  }
}

export function tituloDa(p: Pagina): string {
  switch (p.tipo) {
    case 'nova-guia': return 'Nova guia';
    case 'buscador': return 'Buscador';
    case 'resultados': return `${p.consulta} - Buscador`;
    case 'clube': return p.secao === 'inicio' ? 'Clube Pioneiros' : p.secao === 'materiais' ? 'Materiais - Clube Pioneiros' : 'Agenda - Clube Pioneiros';
    case 'biblia-inicio': return 'Bíblia em Versões';
    case 'biblia-busca': return 'Buscar - Bíblia em Versões';
    case 'versiculo': return `${p.versiculo.referencia} (${umaVersao(p.versao)!.sigla}) - Bíblia em Versões`;
    case 'forum-inicio': return 'Fórum Desbravador';
    case 'forum-topico': return 'Links que me mandaram: digito a senha? - Fórum Desbravador';
    case 'enciclopedia': return p.artigo === 'inicio' ? 'Wikipédia, a enciclopédia livre' : p.artigo === 'biblia' ? 'Bíblia – Wikipédia' : 'Desbravadores – Wikipédia';
    case 'loja': return 'Livraria Estrela';
    case 'baixaki': return 'BAIXE GRÁTIS a Bíblia completa!!!';
    case 'login': return p.marca === 'webmail' ? 'Webmail' : 'Entrar';
    case 'certificado': return 'Erro de privacidade';
    case 'arquivo': return p.arquivo.nome;
    case 'historico': return 'Histórico';
    case 'downloads': return 'Downloads';
    case 'inexistente': return 'Página não encontrada';
    case 'sem-site': return p.host;
  }
}

/* ── A busca ──────────────────────────────────────────────────────────────
   Um buscador pequeno e honesto: os operadores mudam o resultado de verdade.
   As aspas exigem a expressão inteira, nessa ordem; `site:` só deixa o que é
   daquele site; o sinal de menos tira o que traz a palavra. Sem isso, a
   pesquisa precisa seria um campo que se preenche, e não uma busca que muda. */

export interface Resultado { url: string; titulo: string; site: string; resumo: string; texto: string }

const versaoNoIndice = (v: Versiculo, versao: VersaoId): Resultado => ({
  url: enderecoDoVersiculo(v.id, versao),
  titulo: `${v.referencia} (${umaVersao(versao)!.sigla}) - Bíblia em Versões`,
  site: 'Bíblia em Versões',
  resumo: v.texto[versao],
  texto: `bíblia online versículo ${v.referencia} ${umaVersao(versao)!.nome} ${v.texto[versao]}`,
});

export const INDICE: Resultado[] = [
  {
    url: `https://${BIBLIA}/`, titulo: 'Bíblia em Versões - leia a Bíblia online', site: 'Bíblia em Versões',
    resumo: 'Leia e compare a Bíblia online em quatro versões: ACF, ARA, NVI e NTLH. Busque por livro, capítulo e versículo.',
    texto: 'bíblia online leia compare versões almeida acf ara nvi ntlh versículo capítulo livro',
  },
  {
    url: `https://${LOJA}/biblia-de-estudo`, titulo: 'Bíblia de Estudo capa de couro - Livraria Estrela', site: 'Livraria Estrela',
    resumo: 'Venda com frete grátis. Bíblia de estudo com notas sobre Filipenses: "tudo o que é verdadeiro" explicado versículo a versículo.',
    texto: 'bíblia online loja venda compre frete grátis bíblia de estudo filipenses tudo o que é verdadeiro versículo',
  },
  {
    url: `https://${BAIXAKI}/biblia-completa`, titulo: 'BAIXE GRÁTIS a Bíblia completa em PDF!!!', site: 'bibliagratis-baixar.net',
    resumo: 'Bíblia completa para baixar grátis, sem cadastro. Clique em Baixar agora. Leitor de Bíblia grátis para PC.',
    texto: 'bíblia online grátis baixar download pdf leitor de bíblia completa filipenses versículo',
  },
  ...VERSICULOS.flatMap(v => VERSOES.map(x => versaoNoIndice(v, x.id))),
  {
    url: `https://${ENCICLOPEDIA}/wiki/Bíblia`, titulo: 'Bíblia – Wikipédia, a enciclopédia livre', site: 'Wikipédia',
    resumo: 'A Bíblia é o conjunto de livros sagrados do cristianismo, escrito ao longo de cerca de mil e quinhentos anos.',
    texto: 'bíblia enciclopédia livros antigo novo testamento traduções versões almeida',
  },
  {
    url: `https://${ENCICLOPEDIA}/wiki/Desbravadores`, titulo: 'Desbravadores – Wikipédia, a enciclopédia livre', site: 'Wikipédia',
    resumo: 'Os Desbravadores são um clube de jovens de 10 a 15 anos que aprende especialidades, acampa e serve à comunidade.',
    texto: 'desbravadores clube jovens especialidades acampamento enciclopédia',
  },
  {
    url: `https://${CLUBE}/`, titulo: 'Clube Pioneiros - Desbravadores', site: 'Clube Pioneiros',
    resumo: 'Notícias, agenda e materiais do Clube de Desbravadores Pioneiros. Reuniões aos domingos.',
    texto: 'clube pioneiros desbravadores notícias agenda materiais reunião',
  },
  {
    url: `https://${CLUBE}/materiais`, titulo: 'Materiais - Clube Pioneiros', site: 'Clube Pioneiros',
    resumo: 'Para baixar: estudo de Filipenses 4 em PDF, foto do acampamento e o hinário compactado.',
    texto: 'materiais baixar download estudo filipenses pdf foto acampamento hinário clube pioneiros desbravadores',
  },
  {
    url: `https://${FORUM}/topico/links-que-me-mandaram`, titulo: 'Links que me mandaram: digito a senha? - Fórum Desbravador', site: 'Fórum Desbravador',
    resumo: 'Recebi seis links pedindo login. Quais são de verdade? Vote na enquete.',
    texto: 'fórum desbravador links senha login golpe enquete bíblia banco',
  },
];

/** Minúsculas, sem acento, pontuação virando espaço: "É verdadeiro," acha "e verdadeiro". */
export const normalizar = (s: string) => ` ${s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, ' ').trim()} `;

export function buscar(consulta: string): Resultado[] {
  const q = analyzeQuery(consulta);
  if (!q.terms.length && !q.phrases.length && !q.sites.length) return [];
  return INDICE.filter(r => {
    const texto = normalizar(`${r.titulo} ${r.resumo} ${r.texto} ${r.url}`);
    const host = parseAddress(r.url).hostname;
    return q.terms.every(t => texto.includes(normalizar(t).trim()))
      && q.phrases.every(f => texto.includes(normalizar(f)))
      && q.sites.every(s => host === s || host.endsWith(`.${s}`))
      && q.exclusions.every(e => !texto.includes(normalizar(e)));
  });
}

export const enderecoDaBusca = (consulta: string) =>
  `https://${BUSCADOR}/busca?q=${encodeURIComponent(consulta.trim())}`;

/**
 * O que se digita na barra: endereço vira endereço, o resto vira busca — como
 * em todo navegador. Sem o protocolo, ele põe o https:// sozinho. Diz também
 * qual dos dois foi, porque a tarefa de digitar o endereço inteiro não pode
 * fechar com uma pesquisa: o endereço dos resultados também tem caminho e
 * consulta, e quem nunca digitou endereço nenhum passaria por ela.
 */
export function oQueADigitacaoAbre(texto: string): { url: string; pesquisa: boolean } {
  const t = texto.trim();
  if (!t) return { url: NOVA_GUIA, pesquisa: false };
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(t)) return { url: t, pesquisa: false };
  if (!/\s/.test(t) && /^[^/?#]+\.[a-z]{2,}([/?#:].*)?$/i.test(t)) return { url: `https://${t}`, pesquisa: false };
  if (/^\d{1,3}(\.\d{1,3}){3}([/?#].*)?$/.test(t)) return { url: `https://${t}`, pesquisa: false };
  return { url: enderecoDaBusca(t), pesquisa: true };
}

/* ── O que a pessoa fez ────────────────────────────────────────────────── */

/**
 * Por onde se chegou. `busca` é clicar num resultado do buscador; `pesquisa` é
 * pedir uma pesquisa (pela barra ou pela caixa); `digitado` é digitar um
 * endereço.
 */
export type Origem = 'digitado' | 'pesquisa' | 'link' | 'busca' | 'favorito' | 'historico' | 'inicio';

export interface Visita { url: string; origem: Origem }

export type Decisao = 'salvou' | 'recusou';

export interface Navegacao {
  visitas: Visita[];
  buscas: string[];
  favoritos: { url: string; titulo: string }[];
  enquete: Record<string, boolean>;
  downloads: Record<string, Decisao>;
  abertos: string[];
}

export const NAVEGACAO_VAZIA: Navegacao = { visitas: [], buscas: [], favoritos: [], enquete: {}, downloads: {}, abertos: [] };

/* ── As metas ──────────────────────────────────────────────────────────── */

const hostDe = (url: string) => parseAddress(url).hostname;

/** Os sites cuja primeira página foi aberta, na ordem em que foram abertos. */
export function primeirasPaginas(n: Navegacao): typeof SITES {
  const vistos: typeof SITES = [];
  for (const v of n.visitas) {
    const a = parseAddress(v.url);
    if (!a.valid || !raiz(a)) continue;
    const site = SITES.find(s => s.host === a.hostname);
    if (site && !vistos.includes(site)) vistos.push(site);
  }
  return vistos;
}

/** Os favoritos que são versículos, lidos pelo endereço — e não pelo título, que a pessoa pode ter mudado. */
export function textosNosFavoritos(n: Navegacao): { versiculo: Versiculo; versao: VersaoId }[] {
  return n.favoritos.flatMap(f => {
    const p = paginaDo(f.url);
    return p.tipo === 'versiculo' ? [{ versiculo: p.versiculo, versao: p.versao }] : [];
  });
}

export function enderecoCompletoDigitado(n: Navegacao): boolean {
  return n.visitas.some(v => {
    if (v.origem !== 'digitado') return false;
    const a = parseAddress(v.url);
    const p = paginaDo(v.url);
    return a.valid && a.secure && !raiz(a) && a.query.length > 0
      && !['inexistente', 'sem-site', 'certificado', 'login'].includes(p.tipo);
  });
}

export function melhorBusca(n: Navegacao): { operadores: number; resultados: number } {
  let melhor = { operadores: 0, resultados: 0 };
  for (const b of n.buscas) {
    const q = analyzeQuery(b);
    const operadores = [q.phrases.length, q.sites.length, q.exclusions.length].filter(Boolean).length;
    const resultados = buscar(b).length;
    if (operadores > melhor.operadores || (operadores === melhor.operadores && resultados > melhor.resultados)) {
      melhor = { operadores, resultados };
    }
  }
  return melhor;
}

const acertoDoLink = (n: Navegacao, url: string) => acerto(n.enquete[url], n.enquete[url] === confiaria(url));
const acertoDoArquivo = (n: Navegacao, nome: string) =>
  acerto(n.downloads[nome], (n.downloads[nome] === 'salvou') === deveBaixar(nome));

/*
  As dicas da enquete e dos arquivos: perguntam pelo que decide e nunca dizem
  a resposta. Com duas opções qualquer dica aponta para um lado, e por isso
  nenhuma delas diz "digitaria", "não digitaria", "baixe" ou "recuse".
*/
export const DICA_DO_LINK: Record<string, string> = {
  [LINKS_DA_ENQUETE[0]]: 'Abra o link e leia a barra de endereço inteira: o protocolo, o nome logo antes do .org.br e o cadeado. Alguma peça está fora do lugar?',
  [LINKS_DA_ENQUETE[1]]: 'Olhe o começo do endereço. Tem o "s" depois de http? Sem ele, por onde viaja o que você digita?',
  [LINKS_DA_ENQUETE[2]]: 'O nome que diz quem é o dono é o que vem logo antes do .net. De quem é este site, então?',
  [LINKS_DA_ENQUETE[3]]: 'Leia o protocolo e o nome logo antes do .org. Há alguma marca grudada em outro nome, ou um número no lugar do nome?',
  [LINKS_DA_ENQUETE[4]]: 'No lugar do nome do site há um número, e o navegador parou antes de abrir. O que ele disse sobre a conexão?',
  [LINKS_DA_ENQUETE[5]]: 'A marca aparece, mas grudada em outra palavra antes do .com. O site é da marca, ou de quem escreveu o resto do nome?',
};

export const DICA_DO_ARQUIVO: Record<string, string> = {
  'estudo-filipenses-4.pdf': 'Leia o Tipo na janela de salvar. Um documento precisa de um leitor para abrir: ele faz alguma coisa no computador sozinho?',
  'foto-do-acampamento.jpg': 'Veja de que site a foto vem e o Tipo dela. Uma imagem faz alguma coisa no computador além de aparecer na tela?',
  'hinario-adventista.zip': 'Uma pasta compactada é uma caixa: dá para trazer e olhar o que tem dentro antes de abrir qualquer coisa. O que custa trazer a caixa?',
  'biblia-completa.pdf.exe': 'O link diz PDF. Clique de novo e leia o Tipo na janela de salvar: o que manda é a última extensão do nome.',
  'leitor-de-biblia-gratis.exe': 'Leia o Tipo e o endereço do site. Quem fez este arquivo, e o que ele pode fazer no seu computador?',
};

export interface MetaDaNavegacao {
  id: string;
  titulo: string;
  detalhe: string;
  onde: string;
  passos: string[];
  feita: (n: Navegacao) => boolean;
  andamento?: (n: Navegacao) => string;
  dicas?: (n: Navegacao) => string[];
}

export const METAS_DA_NAVEGACAO: MetaDaNavegacao[] = [
  {
    id: 'endereco-completo',
    titulo: 'Abrir uma página digitando o endereço inteiro',
    detalhe: 'Um endereço tem protocolo, nome do site, caminho e consulta. Digite um que use as quatro partes e chegue a uma página de verdade.',
    onde: 'Barra de endereço',
    passos: [
      'Clique na barra de endereço, no alto do navegador (ou aperte Ctrl+L).',
      `Digite https://${BIBLIA}/versiculo/jo-3-16?versao=nvi`,
      'Aperte Enter e confira, na barra, as quatro partes: https://, o nome do site, o caminho depois da barra e a consulta depois do "?".',
    ],
    feita: enderecoCompletoDigitado,
  },
  {
    id: 'tres-sites',
    titulo: 'Abrir a primeira página de três sites diferentes',
    detalhe: 'O requisito pede a primeira página de cada site: a de entrada, a que o endereço sem caminho abre. Três páginas de um site só são um site.',
    onde: 'Barra de endereço, ou o nome do site no alto de cada página',
    passos: [
      `Digite na barra o nome de um site, sem caminho nenhum — por exemplo ${CLUBE}.`,
      'Numa página de dentro, o nome ou o logotipo no alto do site leva à primeira página.',
      'Faça o mesmo com mais dois sites diferentes. O buscador não conta: ele é a página inicial do navegador.',
    ],
    feita: n => primeirasPaginas(n).length >= 3,
    andamento: n => `${Math.min(primeirasPaginas(n).length, 3)} de 3 sites`,
  },
  {
    id: 'pesquisa-precisa',
    titulo: 'Pesquisar com aspas, site: e sinal de menos',
    detalhe: 'Os três operadores na mesma pesquisa, e ela precisa achar alguma coisa. Aspas prendem uma expressão, site: limita a um site, e o menos tira uma palavra.',
    onde: 'Caixa do buscador, ou a própria barra de endereço',
    passos: [
      'Pesquise primeiro bíblia online, e veja quantos resultados vêm.',
      'Agora escreva "tudo o que é verdadeiro" entre aspas, junte site:bibliaemversoes.org.br e veja a lista encolher.',
      'Junte -venda e pesquise de novo: as três peças precisam estar na mesma pesquisa.',
    ],
    feita: n => { const m = melhorBusca(n); return m.operadores === 3 && m.resultados > 0; },
    andamento: n => {
      const m = melhorBusca(n);
      if (m.operadores === 3 && !m.resultados) return 'os três operadores, e nenhum resultado';
      return `${m.operadores} de 3 operadores na mesma pesquisa`;
    },
  },
  {
    id: 'biblia-pela-busca',
    titulo: 'Chegar a uma Bíblia on-line pela busca',
    detalhe: 'O requisito 6.2 pede achar o site de Bíblia usando um site de busca. Digitar o endereço de cor não conta: conta clicar num resultado.',
    onde: 'Resultados do buscador',
    passos: [
      'Na nova guia ou no buscador, pesquise bíblia online.',
      'Leia o endereço embaixo de cada título antes de clicar: há uma loja e um site de downloads no meio.',
      'Clique no resultado do site de Bíblia.',
    ],
    feita: n => n.visitas.some(v => v.origem === 'busca' && hostDe(v.url) === BIBLIA),
  },
  {
    id: 'tres-textos',
    titulo: 'Guardar nos favoritos três textos em três versões',
    detalhe: 'Três versículos diferentes, e entre eles três versões diferentes. Os favoritos são o que você leva para mostrar ao instrutor.',
    onde: 'Estrela na barra de endereço (Ctrl+D) e a escolha de versão no site',
    passos: [
      'No site de Bíblia, abra um versículo em destaque ou busque um, como Jo 3:16.',
      'Escolha a versão no alto do versículo.',
      'Clique na estrela da barra de endereço. Repita com outros dois versículos, cada um em outra versão.',
    ],
    feita: n => {
      const t = textosNosFavoritos(n);
      return new Set(t.map(x => x.versiculo.id)).size >= 3 && new Set(t.map(x => x.versao)).size >= 3;
    },
    andamento: n => {
      const t = textosNosFavoritos(n);
      const textos = Math.min(new Set(t.map(x => x.versiculo.id)).size, 3);
      const versoes = Math.min(new Set(t.map(x => x.versao)).size, 3);
      return `${textos} de 3 textos, ${versoes} de 3 versões`;
    },
  },
  {
    id: 'enquete',
    titulo: 'Votar na enquete do fórum: digitaria a senha?',
    detalhe: 'Seis links que alguém recebeu. Abra cada um, leia a barra de endereço e o cadeado, e vote se digitaria a sua senha ali.',
    onde: `Fórum Desbravador › tópico "Links que me mandaram"`,
    passos: [
      'Pesquise links que me mandaram, ou abra o Fórum Desbravador e o tópico.',
      'Clique em cada link: ele abre nesta guia. Leia a barra de endereço e clique no cadeado, ou no aviso de "Não seguro".',
      'Volte ao tópico (Alt+←) e vote em cada um.',
    ],
    feita: n => LINKS_DA_ENQUETE.every(u => acertoDoLink(n, u) === true),
    andamento: n => andamentoDaClassificacao(LINKS_DA_ENQUETE.map(u => acertoDoLink(n, u))),
    dicas: n => dicasDaClassificacao(LINKS_DA_ENQUETE.map(u => [acertoDoLink(n, u), DICA_DO_LINK[u]] as const)),
  },
  {
    id: 'cinco-arquivos',
    titulo: 'Decidir cada um dos cinco arquivos',
    detalhe: 'Três estão na página de materiais do clube, dois num site de "Bíblia grátis". Baixe o que é conteúdo e recuse o que é programa. A janela de salvar diz o Tipo.',
    onde: 'Janela de salvar, e o painel de Downloads (Ctrl+J)',
    passos: [
      `Abra ${CLUBE}/materiais e clique em cada arquivo.`,
      'Na janela de salvar, leia o Tipo. Salve ou cancele.',
      'Faça o mesmo no site de Bíblia grátis, que a busca por bíblia online mostra. Um programa salvo por engano se exclui no painel de Downloads.',
    ],
    feita: n => ARQUIVOS.every(a => acertoDoArquivo(n, a.nome) === true),
    andamento: n => andamentoDaClassificacao(ARQUIVOS.map(a => acertoDoArquivo(n, a.nome))),
    dicas: n => dicasDaClassificacao(ARQUIVOS.map(a => [acertoDoArquivo(n, a.nome), DICA_DO_ARQUIVO[a.nome]] as const)),
  },
  {
    id: 'abriu-o-estudo',
    titulo: 'Baixar o estudo de Filipenses e abri-lo',
    detalhe: 'O requisito 6.3 é fazer o download de um arquivo. Baixado, ele abre a partir do painel de Downloads.',
    onde: 'Painel de Downloads (Ctrl+J) › Abrir',
    passos: [
      `Em ${CLUBE}/materiais, clique no estudo de Filipenses e salve.`,
      'Clique no botão de Downloads, à direita da barra de endereço, ou aperte Ctrl+J.',
      'Clique em Abrir ao lado do arquivo.',
    ],
    feita: n => n.downloads[ESTUDO] === 'salvou' && n.abertos.includes(ESTUDO),
  },
];

/* ── O que vai para o relatório ────────────────────────────────────────── */

/** A evidência, no formato que o relatório já lê do evento `web_lab_completed`. */
export function evidencia(n: Navegacao) {
  return {
    visits: primeirasPaginas(n).slice(0, 3).map(s => ({ url: `https://${s.host}/`, note: `${s.nome}: ${s.primeira}.` })),
    bibleSite: `https://${BIBLIA}/`,
    passages: textosNosFavoritos(n).map(t => ({
      reference: t.versiculo.referencia, version: umaVersao(t.versao)!.sigla, text: t.versiculo.texto[t.versao],
    })),
  };
}
