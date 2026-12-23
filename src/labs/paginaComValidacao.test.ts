import { describe, it, expect } from 'vitest';
import { DEFINICAO_DA_PAGINA_COM_VALIDACAO as DEF } from './paginaComValidacao';
import { rodarNoJsdom } from './paginaNoJsdom';
import type { Arquivos, ResultadoDoCenario } from './paginaViva';
import type { ContextoDoDom } from './metasDaCcFe004';
import { PAGINA_COM_VALIDACAO as CERTA, comArquivo } from './referenciasDaAp064';

/*
  A página com validação da AP064, conferida pelo motor: o modelo abre com a
  lista inteira vermelha, a referência fecha a lista inteira, e cada engano
  que a lição nomeia derruba a tarefa que existe para ele.
*/

async function conferir(arquivos: Arquivos): Promise<ContextoDoDom> {
  const cenarios: Record<string, ResultadoDoCenario> = {};
  for (const c of DEF.cenarios) cenarios[c.id] = await rodarNoJsdom(arquivos, c.passos, { offline: c.offline });
  return { arquivos, cenarios, descobertas: { inspecionados: [], paradas: [] } };
}

const feitas = (ctx: ContextoDoDom) => DEF.metas.filter(m => m.feita(ctx)).map(m => m.id);
const todas = DEF.metas.map(m => m.id);
const vazio = (arquivos: Arquivos): ContextoDoDom => ({ arquivos, cenarios: null, descobertas: { inspecionados: [], paradas: [] } });

const SCRIPT = CERTA['script.js'];

describe('a página com validação da AP064', () => {
  it('toda tarefa tem passo a passo', () => {
    for (const m of DEF.metas) expect(m.passos.length, m.id).toBeGreaterThan(1);
  });

  it('abre com a lista inteira vermelha', async () => {
    expect(feitas(vazio(DEF.arquivos))).toEqual([]);
    expect(feitas(await conferir(DEF.arquivos))).toEqual([]);
  });

  it('a referência fecha a lista inteira', async () => {
    expect(feitas(await conferir(CERTA))).toEqual(todas);
  });

  it('o bastidor anota o alerta do e-mail certo e o do errado', async () => {
    const ctx = await conferir(CERTA);
    expect(ctx.cenarios!.valido.alertas).toEqual(['Mensagem enviada. Obrigado!']);
    expect(ctx.cenarios!.invalido.alertas?.[0]).toMatch(/Confira o e-mail/);
  });

  it('o enunciado escrito em comentário não fecha tarefa nenhuma', async () => {
    const comentado = comArquivo(DEF.arquivos, 'index.html', DEF.arquivos['index.html'].replace(
      '<!-- Aqui em cima', '<!-- <title>Clube</title> <link rel="stylesheet" href="estilo.css"> <body> </body> Aqui em cima'));
    expect(feitas(await conferir(comentado))).toEqual([]);
  });
});

describe('os enganos que a lição nomeia', () => {
  const sem = async (arquivos: Arquivos, meta: string) => {
    const ctx = await conferir(arquivos);
    expect(feitas(ctx), meta).not.toContain(meta);
    return DEF.metas.find(m => m.id === meta)!.motivo?.(ctx) ?? '';
  };

  it('conferir só a arroba deixa "ana@gmail" passar', async () => {
    const soArroba = SCRIPT.replace(/const valido = .*;/, "const valido = email.includes('@');");
    expect(await sem(comArquivo(CERTA, 'script.js', soArroba), 'confere')).toMatch(/mesmo alerta/);
  });

  it('o alerta que sai sempre não confere nada', async () => {
    const sempre = `document.querySelector('#contato').addEventListener('submit', e => { e.preventDefault(); alert('Enviado!'); });\n`;
    const arquivos = comArquivo(CERTA, 'script.js', sempre);
    expect(await sem(arquivos, 'confere')).toMatch(/mesmo alerta/);
    expect(feitas(await conferir(arquivos))).toContain('alerta');
  });

  it('sem preventDefault a página recarrega e o aviso some', async () => {
    const semPrevent = SCRIPT.replace(/ *evento\.preventDefault\(\);\n/g, '');
    const arquivos = comArquivo(CERTA, 'script.js', semPrevent);
    expect(await sem(arquivos, 'confere')).toMatch(/recarregou/);
    expect(await sem(arquivos, 'alerta')).toMatch(/recarregou/);
  });

  it('o script no head sem defer roda antes de o formulário existir', async () => {
    const semDefer = comArquivo(CERTA, 'index.html', CERTA['index.html'].replace(' defer>', '>'));
    expect(await sem(semDefer, 'confere')).toMatch(/sem defer/);
  });

  it('o footer sem cor de fundo não fecha o rodapé', async () => {
    const semFundo = comArquivo(CERTA, 'estilo.css', CERTA['estilo.css'].replace(/footer \{[^}]*\}\n/, ''));
    expect(await sem(semFundo, 'rodape')).toMatch(/cor de fundo/);
  });

  it('o menu com um link só não é menu', async () => {
    const umSo = comArquivo(CERTA, 'index.html', CERTA['index.html'].replace(/ *<li><a href="#inicio">Início<\/a><\/li>\n/, ''));
    expect(await sem(umSo, 'menu')).toMatch(/1 link/);
  });

  it('a folha escrita e não ligada não vale', async () => {
    const semLink = comArquivo(CERTA, 'index.html', CERTA['index.html'].replace(/ *<link rel="stylesheet" href="estilo.css">\n/, ''));
    expect(await sem(semLink, 'ligados')).toMatch(/estilo\.css/);
  });

  it('o title fora do head não conta', async () => {
    const fora = comArquivo(CERTA, 'index.html', CERTA['index.html']
      .replace(/ *<title>[^<]*<\/title>\n/, '')
      .replace('<body>\n', '<body>\n  <title>Clube Pioneiros</title>\n'));
    expect(await sem(fora, 'titulo')).toMatch(/dentro do <head>/);
  });
});
