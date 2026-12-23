import type { Arquivos, ResultadoDoCenario } from './paginaViva';
import { CENARIOS_DA_PAGINA, EMAIL_CERTO, EMAIL_SEM_PONTO } from './paginaComValidacao';
import type { Cenario } from './metasDaCcFe004';

/**
 * O construtor visual da AP064, requisito 5: a mesma página do requisito 4,
 * montada sem escrever código, exportada e aberta no navegador.
 *
 * ── Não imita marca ──────────────────────────────────────────────────────
 * O desbravador pode encontrar o Google Sites, o Wix ou o editor de blocos do
 * WordPress, e o que os três têm em comum é o arranjo: os blocos numa lateral,
 * a página no meio, as propriedades do bloco escolhido do outro lado, e um
 * botão que publica ou exporta. É esse arranjo que a janela desenha — a decisão
 * do editor de código e do editor de design.
 *
 * ── O código que sai é o de um construtor, e se confere como o escrito ───
 * `exportarSite` escreve os três arquivos como um construtor escreveria: cada
 * bloco numa marca com classe própria (`cv-b3`), a cor numa regra da folha
 * para aquela classe, e o formulário com o script de conferir o e-mail quando
 * a caixa do bloco manda.
 *
 * O bloco alinhado ao centro ganha a classe `cv-centro`, e a folha diz
 * `text-align: center` para ela — é o que o editor de blocos do WordPress faz
 * com `has-text-align-center`, e é o que a lição do módulo 5 diz que o
 * construtor escreve. O requisito 5 pede os mesmos elementos do 4 "usando o
 * CSS", e o centro pelo CSS é o mesmo centro do `<center>`, escrito do jeito
 * de hoje; a página do requisito 4 é que cobra a marca antiga.
 *
 * E o que sai é conferido pelos mesmos cenários da página escrita à mão
 * (`CENARIOS_DA_PAGINA`): o mesmo "ana@gmail" sem ponto, o mesmo e-mail certo,
 * a mesma leitura do rodapé pintado. Duas réguas para a mesma página dariam
 * dois vereditos.
 *
 * ── O construtor guarda, e o que foi exportado é outro retrato ───────────
 * Mudar a página depois de exportar não muda o arquivo baixado — é a família
 * do PDF que congela, da CC-ES002. As tarefas leem o que foi exportado, e o
 * navegador abre o que foi exportado; o construtor diz quando os dois deixaram
 * de ser a mesma coisa.
 */

export type TipoDeBloco = 'menu' | 'titulo' | 'texto' | 'formulario' | 'rodape';
export type Alinhamento = 'esquerda' | 'centro' | 'direita';
export type Tamanho = 'pequeno' | 'medio' | 'grande';

export interface EstiloDoBloco {
  /** Vazio é sem cor própria: o fundo da página aparece. */
  fundo: string;
  texto: string;
  alinhamento: Alinhamento;
  tamanho: Tamanho;
}

export interface ItemDoMenu { texto: string; link: string }

export type CampoDoFormulario = 'nome' | 'email' | 'telefone' | 'mensagem';

export interface Bloco {
  id: number;
  tipo: TipoDeBloco;
  /** O texto do título, do parágrafo e do rodapé. */
  texto: string;
  itens: ItemDoMenu[];
  campos: CampoDoFormulario[];
  /** A caixa "Conferir o formato do e-mail" do bloco de formulário. */
  conferirEmail: boolean;
  /** O texto do alerta que aparece depois do envio certo; vazio é nenhum. */
  avisoFinal: string;
  estilo: EstiloDoBloco;
}

export interface Site {
  /** O nome da aba, nas configurações da página. */
  titulo: string;
  blocos: Bloco[];
  proximoId: number;
}

export const TITULO_PADRAO = 'Página sem título';

export const NOMES_DOS_BLOCOS: Record<TipoDeBloco, string> = {
  menu: 'Menu',
  titulo: 'Título',
  texto: 'Texto',
  formulario: 'Formulário',
  rodape: 'Rodapé',
};

export const NOMES_DOS_CAMPOS: Record<CampoDoFormulario, string> = {
  nome: 'Nome',
  email: 'E-mail',
  telefone: 'Telefone',
  mensagem: 'Mensagem',
};

const ESTILO_PADRAO: EstiloDoBloco = { fundo: '', texto: '#1F2A24', alinhamento: 'esquerda', tamanho: 'medio' };

/* O que o bloco traz quando entra na página: o texto de exemplo que todo
   construtor põe, para a pessoa trocar. O formulário chega sem conferir o
   e-mail e sem aviso, que é como os construtores o trazem — ligar as duas
   coisas é a tarefa. */
export function blocoNovo(tipo: TipoDeBloco, id: number): Bloco {
  const base: Bloco = {
    id, tipo, texto: '', itens: [], campos: [], conferirEmail: false, avisoFinal: '', estilo: { ...ESTILO_PADRAO },
  };
  switch (tipo) {
    case 'menu': return { ...base, itens: [{ texto: 'Início', link: '#inicio' }] };
    case 'titulo': return { ...base, texto: 'Título da seção', estilo: { ...ESTILO_PADRAO, tamanho: 'grande' } };
    case 'texto': return { ...base, texto: 'Escreva aqui o seu texto.' };
    case 'formulario': return { ...base, campos: ['nome', 'email'] };
    case 'rodape': return { ...base, texto: 'Rodapé da página', estilo: { ...ESTILO_PADRAO, tamanho: 'pequeno' } };
  }
}

export const SITE_INICIAL: Site = { titulo: TITULO_PADRAO, blocos: [], proximoId: 1 };

/* ── As operações ───────────────────────────────────────────────────────── */

/** Põe um bloco novo depois do escolhido, ou no fim. Devolve o site e o id do bloco novo. */
export function adicionarBloco(site: Site, tipo: TipoDeBloco, depoisDe: number | null): [Site, number] {
  const id = site.proximoId;
  const novo = blocoNovo(tipo, id);
  const i = depoisDe === null ? -1 : site.blocos.findIndex(b => b.id === depoisDe);
  const blocos = [...site.blocos];
  blocos.splice(i < 0 ? blocos.length : i + 1, 0, novo);
  return [{ ...site, blocos, proximoId: id + 1 }, id];
}

export const mudarBloco = (site: Site, id: number, mudanca: Partial<Bloco>): Site =>
  ({ ...site, blocos: site.blocos.map(b => (b.id === id ? { ...b, ...mudanca } : b)) });

export const mudarEstilo = (site: Site, id: number, mudanca: Partial<EstiloDoBloco>): Site =>
  ({ ...site, blocos: site.blocos.map(b => (b.id === id ? { ...b, estilo: { ...b.estilo, ...mudanca } } : b)) });

export const removerBloco = (site: Site, id: number): Site => ({ ...site, blocos: site.blocos.filter(b => b.id !== id) });

/** Sobe (-1) ou desce (+1) o bloco uma posição. */
export function moverBloco(site: Site, id: number, para: -1 | 1): Site {
  const i = site.blocos.findIndex(b => b.id === id);
  const j = i + para;
  if (i < 0 || j < 0 || j >= site.blocos.length) return site;
  const blocos = [...site.blocos];
  [blocos[i], blocos[j]] = [blocos[j], blocos[i]];
  return { ...site, blocos };
}

/* ── O código que o construtor escreve ──────────────────────────────────── */

const escapar = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const TAMANHO_EM_PX: Record<Tamanho, number> = { pequeno: 14, medio: 17, grande: 30 };

const classe = (b: Bloco) => `cv-b${b.id}`;

/** O miolo do bloco, sem o alinhamento. */
function miolo(b: Bloco, recuo: string): string {
  switch (b.tipo) {
    case 'menu':
      return b.itens.map(i => `${recuo}<li><a href="${escapar(i.link || '#')}">${escapar(i.texto)}</a></li>`).join('\n');
    case 'titulo': case 'texto': case 'rodape':
      return `${recuo}${escapar(b.texto)}`;
    case 'formulario': {
      const linhas: string[] = [];
      for (const c of b.campos) {
        const id = `cv-${c}-${b.id}`;
        linhas.push(`${recuo}<label for="${id}">${NOMES_DOS_CAMPOS[c]}</label>`);
        if (c === 'mensagem') linhas.push(`${recuo}<textarea id="${id}" name="${c}"></textarea>`);
        else {
          const tipo = c === 'email' ? 'email' : c === 'telefone' ? 'tel' : 'text';
          linhas.push(`${recuo}<input type="${tipo}" id="${id}" name="${c}"${c === 'email' || c === 'nome' ? ' required' : ''}>`);
        }
      }
      linhas.push(`${recuo}<button type="submit">Enviar</button>`);
      return linhas.join('\n');
    }
  }
}

const MARCA: Record<TipoDeBloco, string> = { menu: 'menu', titulo: 'h1', texto: 'p', formulario: 'form', rodape: 'footer' };

function htmlDoBloco(b: Bloco): string {
  const marca = MARCA[b.tipo];
  const id = b.tipo === 'formulario' ? ` id="cv-form-${b.id}"` : '';
  const classes = b.estilo.alinhamento === 'centro' ? `${classe(b)} cv-centro` : classe(b);
  return `  <${marca} class="${classes}"${id}>\n${miolo(b, '    ')}\n  </${marca}>`;
}

function cssDoBloco(b: Bloco): string {
  const regras = [`font-size: ${TAMANHO_EM_PX[b.estilo.tamanho]}px;`, `color: ${b.estilo.texto};`];
  if (b.estilo.fundo) regras.push(`background-color: ${b.estilo.fundo};`);
  if (b.estilo.alinhamento === 'direita') regras.push('text-align: right;');
  if (b.tipo === 'menu' && b.estilo.alinhamento !== 'esquerda') {
    regras.push(`justify-content: ${b.estilo.alinhamento === 'centro' ? 'center' : 'flex-end'};`);
  }
  regras.push('padding: 12px 16px;', 'margin: 0;');
  if (b.tipo === 'menu') regras.push('display: flex;', 'gap: 16px;', 'list-style: none;');
  if (b.tipo === 'formulario') regras.push('display: grid;', 'gap: 6px;', 'max-width: 420px;');
  return `.${classe(b)} {\n${regras.map(r => `  ${r}`).join('\n')}\n}`;
}

const ERRO_DO_EMAIL = 'Confira o e-mail: ele precisa de um @ e de um ponto depois dele.';

function scriptDoFormulario(b: Bloco): string {
  const conferir = b.conferirEmail
    ? `  const email = document.querySelector('#cv-email-${b.id}').value.trim();
  if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) {
    alert(${JSON.stringify(ERRO_DO_EMAIL)});
    return;
  }
`
    : '';
  const aviso = b.avisoFinal.trim() ? `  alert(${JSON.stringify(b.avisoFinal.trim())});\n` : '';
  return `document.querySelector('#cv-form-${b.id}').addEventListener('submit', function (evento) {
  evento.preventDefault();
${conferir}${aviso}});`;
}

/**
 * Os três arquivos que o construtor exporta.
 *
 * O script só existe quando algum formulário confere o e-mail ou avisa no fim:
 * sem nenhum dos dois, o construtor não tem o que escrever nele, e um arquivo
 * vazio ligado à página só confundiria quem for ler o código.
 */
export function exportarSite(site: Site): Arquivos {
  const formularios = site.blocos.filter(b => b.tipo === 'formulario' && (b.conferirEmail || b.avisoFinal.trim()));
  const comScript = formularios.length > 0;
  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="generator" content="Construtor de sites">
  <title>${escapar(site.titulo)}</title>
  <link rel="stylesheet" href="estilo.css">${comScript ? '\n  <script src="script.js" defer></script>' : ''}
</head>
<body>
${site.blocos.map(htmlDoBloco).join('\n')}
</body>
</html>
`;
  const css = `/* Escrito pelo construtor de sites. */
body {
  font-family: Arial, sans-serif;
  margin: 0;
}

.cv-centro {
  text-align: center;
}

form button {
  justify-self: start;
}

${site.blocos.map(cssDoBloco).join('\n\n')}
`;
  const arquivos: Arquivos = { 'index.html': html, 'estilo.css': css };
  if (comScript) arquivos['script.js'] = `/* Escrito pelo construtor de sites. */\n${formularios.map(scriptDoFormulario).join('\n\n')}\n`;
  return arquivos;
}

/* ── O que a lição confere ──────────────────────────────────────────────── */

export interface ContextoDoConstrutor {
  site: Site;
  /** O último retrato exportado, com o site de quando foi exportado. */
  exportado: { site: Site; arquivos: Arquivos } | null;
  /** O resultado dos cenários sobre o que foi exportado. */
  cenarios: Record<string, ResultadoDoCenario> | null;
  /** O retrato que o navegador abriu, se abriu. */
  aberto: Arquivos | null;
}

export interface MetaDoConstrutor {
  id: string;
  titulo: string;
  passos: string[];
  feita: (ctx: ContextoDoConstrutor) => boolean;
  motivo?: (ctx: ContextoDoConstrutor) => string | undefined;
}

/* Os cenários da página escrita à mão, com o centro lido pela classe que o
   construtor escreve e pelo alinhamento que a folha dá a ela, no lugar do
   `<center>`. */
export const CENARIOS_DO_CONSTRUTOR: Cenario[] = CENARIOS_DA_PAGINA.map(c => (c.id !== 'pagina' ? c : {
  ...c,
  passos: [
    ...c.passos.filter(p => !(p.acao === 'ler' && p.chave === 'center')),
    { acao: 'ler', chave: 'center', seletor: '.cv-centro', como: 'texto' },
    { acao: 'ler', chave: 'alinhamentoDoCentro', seletor: '.cv-centro', como: 'estilo', propriedade: 'text-align' },
  ],
}));

const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** O que foi exportado ainda é a página do construtor? */
export const exportadoEmDia = (ctx: ContextoDoConstrutor) => !!ctx.exportado && igual(ctx.exportado.site, ctx.site);

const lido = (ctx: ContextoDoConstrutor, cenario: string, chave: string) => ctx.cenarios?.[cenario]?.leituras[chave];
const texto = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const temFundo = (cor: unknown) => {
  const c = texto(cor).replace(/\s+/g, '').toLowerCase();
  return c !== '' && c !== 'transparent' && c !== 'rgba(0,0,0,0)';
};

/* As tarefas leem o retrato exportado e em dia: exportar uma página e mudar
   a do construtor deixa o arquivo baixado para trás. */
function precisaExportar(ctx: ContextoDoConstrutor): string | undefined {
  if (!ctx.exportado) return 'Exporte a página para o construtor escrever o código e a conferência rodar.';
  if (!exportadoEmDia(ctx)) return 'A página mudou depois da última exportação. Exporte de novo.';
  if (!ctx.cenarios) return 'A conferência ainda está rodando.';
  return undefined;
}

const comExportacao = (conta: (ctx: ContextoDoConstrutor) => boolean) =>
  (ctx: ContextoDoConstrutor) => exportadoEmDia(ctx) && !!ctx.cenarios && conta(ctx);

const limpo = (ctx: ContextoDoConstrutor, c: string) => {
  const r = ctx.cenarios?.[c];
  return !!r && !r.recarregou && r.erros.length === 0 && r.falhas.length === 0;
};

export const METAS_DO_CONSTRUTOR: MetaDoConstrutor[] = [
  {
    id: 'titulo',
    titulo: 'Dar um nome à aba nas configurações da página',
    passos: [
      'Na barra de cima do construtor, clique em Configurações da página.',
      `Troque "${TITULO_PADRAO}" pelo nome da página, como Clube Pioneiros — Contato.`,
      'Exporte: o construtor escreve esse nome no <title>.',
    ],
    feita: comExportacao(ctx => {
      const t = texto(lido(ctx, 'pagina', 'titulo'));
      return t !== '' && t !== TITULO_PADRAO;
    }),
    motivo: ctx => precisaExportar(ctx) ?? `A aba ainda diz "${texto(lido(ctx, 'pagina', 'titulo')) || 'nada'}".`,
  },
  {
    id: 'menu',
    titulo: 'Pôr um menu com pelo menos dois links',
    passos: [
      'Na lateral de blocos, clique em Menu: ele entra na página com um item.',
      'No painel de propriedades, à direita, clique em Adicionar item e escreva o texto e o link de cada um.',
      'Exporte.',
    ],
    feita: comExportacao(ctx => Number(lido(ctx, 'pagina', 'links') ?? 0) >= 2),
    motivo: ctx => precisaExportar(ctx) ?? `O menu exportado tem ${Number(lido(ctx, 'pagina', 'links') ?? 0)} link(s); faltam pelo menos dois.`,
  },
  {
    id: 'center',
    titulo: 'Centralizar o nome do clube',
    passos: [
      'Clique em Título na lateral e escreva o nome do clube no painel de propriedades.',
      'Em Alinhamento, escolha Centro.',
      'Exporte e clique em Ver código: o bloco ganhou a classe cv-centro, e o estilo.css diz text-align: center para ela.',
    ],
    feita: comExportacao(ctx => texto(lido(ctx, 'pagina', 'center')) !== '' && texto(lido(ctx, 'pagina', 'alinhamentoDoCentro')) === 'center'),
    motivo: ctx => precisaExportar(ctx) ?? 'Nenhum bloco com texto está alinhado ao centro.',
  },
  {
    id: 'rodape',
    titulo: 'Fechar com um rodapé que tem cor de fundo',
    passos: [
      'Clique em Rodapé na lateral, e escreva o endereço da sede ou o contato.',
      'No painel de propriedades, escolha uma Cor de fundo: o construtor a escreve no estilo.css.',
      'Exporte.',
    ],
    feita: comExportacao(ctx => texto(lido(ctx, 'pagina', 'rodape')) !== '' && temFundo(lido(ctx, 'pagina', 'fundoDoRodape'))),
    motivo: ctx => precisaExportar(ctx)
      ?? (texto(lido(ctx, 'pagina', 'rodape')) === '' ? 'Ainda não há rodapé com texto na página.' : 'O rodapé está sem cor de fundo.'),
  },
  {
    id: 'confere',
    titulo: 'Ligar a conferência do e-mail no formulário',
    passos: [
      'Clique em Formulário na lateral: ele entra com Nome e E-mail.',
      'No painel de propriedades, marque Conferir o formato do e-mail.',
      `Exporte. A conferência tenta "${EMAIL_SEM_PONTO}", que tem arroba e não tem o ponto.`,
    ],
    feita: comExportacao(ctx => {
      if (!limpo(ctx, 'invalido') || !limpo(ctx, 'valido')) return false;
      const erro = ctx.cenarios!.invalido.alertas ?? [];
      const certo = ctx.cenarios!.valido.alertas ?? [];
      return erro.some(a => a.trim() !== '') && !erro.some(a => certo.includes(a));
    }),
    motivo: ctx => precisaExportar(ctx)
      ?? (!lido(ctx, 'pagina', 'formulario') ? 'Ainda não há formulário na página.'
        : `Com "${EMAIL_SEM_PONTO}" a página não avisou nada. Marque Conferir o formato do e-mail.`),
  },
  {
    id: 'alerta',
    titulo: 'Escrever o aviso que aparece no final',
    passos: [
      'Com o formulário escolhido, escreva no painel o Aviso depois do envio: Mensagem enviada. Obrigado!',
      `Exporte. Com "${EMAIL_CERTO}", o alerta aparece.`,
    ],
    feita: comExportacao(ctx => limpo(ctx, 'valido') && (ctx.cenarios!.valido.alertas ?? []).some(a => a.trim() !== '')),
    motivo: ctx => precisaExportar(ctx) ?? `Com "${EMAIL_CERTO}" nenhum alerta apareceu.`,
  },
  {
    id: 'navegador',
    titulo: 'Abrir no navegador a página exportada',
    passos: [
      'Depois de exportar, clique em Abrir no navegador, na janela da exportação.',
      'A página abre fora do construtor, como o arquivo baixado abre no computador do clube.',
      'Se mudar alguma coisa no construtor, exporte e abra de novo: o navegador mostra o arquivo, e não o construtor.',
    ],
    feita: ctx => exportadoEmDia(ctx) && !!ctx.aberto && igual(ctx.aberto, ctx.exportado!.arquivos),
    motivo: ctx => (!ctx.exportado ? 'Exporte primeiro.'
      : !exportadoEmDia(ctx) ? 'A página mudou depois da exportação. Exporte de novo e abra no navegador.'
        : !ctx.aberto ? 'A página exportada ainda não foi aberta no navegador.'
          : 'O navegador abriu uma exportação antiga. Abra a de agora.'),
  },
];
