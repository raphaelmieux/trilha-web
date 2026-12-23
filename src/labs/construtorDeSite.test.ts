import { describe, it, expect } from 'vitest';
import {
  CENARIOS_DO_CONSTRUTOR, METAS_DO_CONSTRUTOR, SITE_INICIAL, TITULO_PADRAO,
  adicionarBloco, exportarSite, moverBloco, mudarBloco, mudarEstilo, removerBloco,
  type ContextoDoConstrutor, type Site,
} from './construtorDeSite';
import { rodarNoJsdom } from './paginaNoJsdom';
import type { ResultadoDoCenario } from './paginaViva';
import { siteDeReferencia } from './referenciasDaAp064';

/*
  O construtor visual da AP064, pelo motor: o site vazio abre com a lista
  inteira vermelha, o site da referência — montado pelas mesmas operações que
  a tela chama — fecha a lista, e cada caminho errado derruba a tarefa dele.

  O código exportado é conferido pelos mesmos cenários da página escrita à mão,
  e é por isso que a trava roda os dois no jsdom: o veredito tem de ser um só.
*/

async function exportarEConferir(site: Site, abrir = true): Promise<ContextoDoConstrutor> {
  const arquivos = exportarSite(site);
  const cenarios: Record<string, ResultadoDoCenario> = {};
  for (const c of CENARIOS_DO_CONSTRUTOR) cenarios[c.id] = await rodarNoJsdom(arquivos, c.passos);
  return { site, exportado: { site, arquivos }, cenarios, aberto: abrir ? arquivos : null };
}

const feitas = (ctx: ContextoDoConstrutor) => METAS_DO_CONSTRUTOR.filter(m => m.feita(ctx)).map(m => m.id);
const todas = METAS_DO_CONSTRUTOR.map(m => m.id);

describe('o construtor visual da AP064', () => {
  it('toda tarefa tem passo a passo', () => {
    for (const m of METAS_DO_CONSTRUTOR) expect(m.passos.length, m.id).toBeGreaterThan(1);
  });

  it('abre com a lista inteira vermelha, e continua assim exportado vazio', async () => {
    expect(feitas({ site: SITE_INICIAL, exportado: null, cenarios: null, aberto: null })).toEqual([]);
    expect(feitas(await exportarEConferir(SITE_INICIAL))).toEqual(['navegador']);
  });

  it('a referência fecha a lista inteira', async () => {
    expect(feitas(await exportarEConferir(siteDeReferencia()))).toEqual(todas);
  });

  it('o código exportado tem os elementos do requisito 4, a folha e o script', () => {
    const a = exportarSite(siteDeReferencia());
    expect(a['index.html']).toMatch(/<title>Clube Pioneiros — Contato<\/title>/);
    expect(a['index.html']).toMatch(/<menu class="cv-b1">/);
    expect(a['index.html']).toMatch(/<h1 class="cv-b2 cv-centro">/);
    expect(a['estilo.css']).toMatch(/\.cv-centro \{\s*text-align: center;/);
    expect(a['index.html']).toMatch(/<footer class="cv-b4">/);
    expect(a['index.html']).toMatch(/<link rel="stylesheet" href="estilo.css">/);
    expect(a['index.html']).toMatch(/<script src="script.js" defer><\/script>/);
    expect(a['estilo.css']).toMatch(/\.cv-b4 \{[^}]*background-color: #1B4D3E;/);
    expect(a['script.js']).toMatch(/preventDefault/);
  });

  it('sem conferir nem avisar, o construtor não escreve script nenhum', () => {
    const [s] = adicionarBloco(SITE_INICIAL, 'formulario', null);
    expect(exportarSite(s)['script.js']).toBeUndefined();
    expect(exportarSite(s)['index.html']).not.toMatch(/script\.js/);
  });

  it('o menu centralizado centraliza os itens, que numa fileira flex não seguem o text-align', () => {
    const [novo, id] = adicionarBloco(SITE_INICIAL, 'menu', null);
    const s = mudarEstilo(novo, id, { alinhamento: 'centro' });
    expect(exportarSite(s)['estilo.css']).toMatch(/\.cv-b1 \{[^}]*justify-content: center;/);
  });

  it('o texto da pessoa sai escapado no código', () => {
    const [novo, id] = adicionarBloco({ ...SITE_INICIAL, titulo: 'A <b>página</b>' }, 'titulo', null);
    const s = mudarBloco(novo, id, { texto: '<script>alert(1)</script>' });
    const html = exportarSite(s)['index.html'];
    expect(html).not.toMatch(/<script>alert/);
    expect(html).toMatch(/&lt;b&gt;página&lt;\/b&gt;/);
  });

  it('subir, descer e excluir mexem só no bloco escolhido', () => {
    let s = SITE_INICIAL;
    [s] = adicionarBloco(s, 'menu', null);
    [s] = adicionarBloco(s, 'titulo', 1);
    [s] = adicionarBloco(s, 'rodape', 2);
    expect(s.blocos.map(b => b.tipo)).toEqual(['menu', 'titulo', 'rodape']);
    s = moverBloco(s, 3, -1);
    expect(s.blocos.map(b => b.tipo)).toEqual(['menu', 'rodape', 'titulo']);
    expect(moverBloco(s, 1, -1)).toBe(s);
    s = removerBloco(s, 2);
    expect(s.blocos.map(b => b.tipo)).toEqual(['menu', 'rodape']);
  });
});

describe('os caminhos errados', () => {
  const sem = async (site: Site, meta: string, abrir = true) => {
    const ctx = await exportarEConferir(site, abrir);
    expect(feitas(ctx), meta).not.toContain(meta);
    return METAS_DO_CONSTRUTOR.find(m => m.id === meta)!.motivo?.(ctx) ?? '';
  };
  const ref = () => siteDeReferencia();

  it('o título padrão não é nome de página', async () => {
    expect(await sem({ ...ref(), titulo: TITULO_PADRAO }, 'titulo')).toMatch(/Página sem título/);
  });

  it('o menu que chega com um item só', async () => {
    const s = mudarBloco(ref(), 1, { itens: [{ texto: 'Início', link: '#inicio' }] });
    expect(await sem(s, 'menu')).toMatch(/1 link/);
  });

  it('o formulário que não confere o e-mail não avisa do "ana@gmail"', async () => {
    const s = mudarBloco(ref(), 3, { conferirEmail: false });
    expect(await sem(s, 'confere')).toMatch(/Conferir o formato/);
  });

  it('sem o aviso no final, o e-mail certo não dá alerta', async () => {
    const s = mudarBloco(ref(), 3, { avisoFinal: '' });
    expect(await sem(s, 'alerta')).toMatch(/nenhum alerta/);
  });

  it('o rodapé sem cor de fundo', async () => {
    const s = mudarEstilo(ref(), 4, { fundo: '' });
    expect(await sem(s, 'rodape')).toMatch(/sem cor de fundo/);
  });

  it('nada centralizado', async () => {
    const s = mudarEstilo(ref(), 2, { alinhamento: 'esquerda' });
    expect(await sem(s, 'center')).toMatch(/centro/);
  });

  it('exportar e não abrir no navegador', async () => {
    expect(await sem(ref(), 'navegador', false)).toMatch(/ainda não foi aberta/);
  });

  it('mudar depois de exportar envelhece todas as tarefas', async () => {
    const ctx = await exportarEConferir(ref());
    const depois: ContextoDoConstrutor = { ...ctx, site: { ...ctx.site, titulo: 'Outro nome' } };
    expect(feitas(depois)).toEqual([]);
    expect(METAS_DO_CONSTRUTOR[0].motivo!(depois)).toMatch(/Exporte de novo/);
  });
});
