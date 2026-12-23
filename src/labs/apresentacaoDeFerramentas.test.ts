import { describe, it, expect } from 'vitest';
import { slideNovo, imagemInserida, type Apresentacao, type Slide } from './apresentacao';
import {
  APRESENTACAO_INICIAL, CAPTURAS, METAS_DA_APRESENTACAO, PIXELS_DA_CAPTURA,
  impressaoDaApresentacao, slideDa, type ContextoDaApresentacao, type TelaDaCaptura,
} from './apresentacaoDeFerramentas';

/*
  As tarefas da apresentação das ferramentas da AP063, sem tela.

  Nenhuma abre verde; a apresentação de referência fecha todas; e cada caminho
  errado que a lição existe para mostrar fica vermelho — a capa que cita as
  duas, o Visual Studio sem o Code, a tela trocada, o rótulo no lugar da
  função, o mesmo corpo nos dois slides, e a apresentação mexida depois de
  apresentada.
*/

const arquivoDa = (tela: TelaDaCaptura) => CAPTURAS.find(c => c.tela === tela)!.arquivo;
const imagem = (tela: TelaDaCaptura) =>
  imagemInserida(`i-${tela}`, arquivoDa(tela), PIXELS_DA_CAPTURA[0], PIXELS_DA_CAPTURA[1], 70);

const slide = (id: string, titulo: string, topicos: string[], telas: TelaDaCaptura[]): Slide => ({
  ...slideNovo(id, 'titulo-conteudo'), titulo, topicos, imagens: telas.map(imagem),
});

const comSlides = (...slides: Slide[]): Apresentacao => ({
  ...APRESENTACAO_INICIAL, slides: [...APRESENTACAO_INICIAL.slides, ...slides],
});

const VSCODE = slide('vs', 'Visual Studio Code', ['No VS Code eu escrevo o HTML e o CSS das páginas do site.'], ['vscode']);
const FIGMA = slide('fg', 'Figma', ['No Figma eu desenho as telas do site antes de escrever o código.'], ['figma']);
const REFERENCIA = comSlides(VSCODE, FIGMA);

const ctx = (ap: Apresentacao, apresentada: string | null = null): ContextoDaApresentacao => ({ ap, apresentada });
const verdes = (c: ContextoDaApresentacao) => METAS_DA_APRESENTACAO.filter(m => m.feita(c)).map(m => m.id);
const meta = (id: string) => METAS_DA_APRESENTACAO.find(m => m.id === id)!;

describe('a apresentação das ferramentas', () => {
  it('abre com todas as tarefas por fazer', () => {
    expect(verdes(ctx(APRESENTACAO_INICIAL))).toEqual([]);
  });

  it('a referência, apresentada, fecha todas', () => {
    expect(verdes(ctx(REFERENCIA, impressaoDaApresentacao(REFERENCIA)))).toEqual(METAS_DA_APRESENTACAO.map(m => m.id));
  });

  it('a capa, que cita as duas, não é slide de nenhuma', () => {
    expect(slideDa(APRESENTACAO_INICIAL, 'vscode')).toBeUndefined();
    expect(slideDa(APRESENTACAO_INICIAL, 'figma')).toBeUndefined();
  });

  it('Visual Studio sem o Code é outro programa, e o detalhe diz isso', () => {
    const ap = comSlides({ ...VSCODE, titulo: 'Visual Studio' }, FIGMA);
    expect(meta('slide-do-vscode').feita(ctx(ap))).toBe(false);
    expect(meta('slide-do-vscode').detalhe(ctx(ap))).toContain('sem o Code');
  });

  it('VS Code escrito curto também vale', () => {
    expect(meta('slide-do-vscode').feita(ctx(comSlides({ ...VSCODE, titulo: 'O VS Code' }, FIGMA)))).toBe(true);
  });

  it('a tela trocada não fecha, e a do Visual Studio também não serve ao VS Code', () => {
    const trocadas = comSlides({ ...VSCODE, imagens: [imagem('figma')] }, { ...FIGMA, imagens: [imagem('vscode')] });
    expect(meta('telas').feita(ctx(trocadas))).toBe(false);
    expect(meta('telas').andamento!(ctx(trocadas))).toBe('0 de 2 conferem');
    const ide = comSlides({ ...VSCODE, imagens: [imagem('visual-studio')] }, FIGMA);
    expect(meta('telas').feita(ctx(ide))).toBe(false);
    expect(meta('telas').andamento!(ctx(ide))).toBe('1 de 2 confere');
  });

  it('a tela certa com outra junto não fecha', () => {
    const duas = comSlides({ ...VSCODE, imagens: [imagem('vscode'), imagem('bloco-de-notas')] }, FIGMA);
    expect(meta('telas').feita(ctx(duas))).toBe(false);
  });

  it('a dica pergunta pelo que decide, e não diz qual arquivo é', () => {
    const trocadas = comSlides({ ...VSCODE, imagens: [imagem('figma')] }, { ...FIGMA, imagens: [imagem('vscode')] });
    const dicas = meta('telas').dicas!(ctx(trocadas));
    expect(dicas).toHaveLength(2);
    for (const c of CAPTURAS) for (const d of dicas) expect(d).not.toContain(c.arquivo);
    expect(meta('telas').dicas!(ctx(APRESENTACAO_INICIAL)), 'dica antes de qualquer resposta').toEqual([]);
  });

  it('um rótulo não é função', () => {
    const rotulo = comSlides({ ...VSCODE, topicos: ['É um programa legal.'] }, FIGMA);
    expect(meta('funcao').feita(ctx(rotulo))).toBe(false);
    expect(meta('funcao').detalhe(ctx(rotulo))).toContain('rótulo');
  });

  it('a frase do Figma no slide do VS Code não explica o VS Code', () => {
    const trocada = comSlides({ ...VSCODE, topicos: FIGMA.topicos.map(t => t.replace('escrever o código', 'mostrar a ninguém')) }, FIGMA);
    expect(meta('funcao').feita(ctx(trocada))).toBe(false);
  });

  it('o mesmo corpo nos dois slides não conta', () => {
    const corpo = ['No Figma eu desenho as telas, e no VS Code eu escrevo o código delas.'];
    const iguais = comSlides({ ...VSCODE, topicos: corpo }, { ...FIGMA, topicos: corpo });
    expect(meta('funcao').feita(ctx(iguais))).toBe(false);
    expect(meta('funcao').detalhe(ctx(iguais))).toContain('mesmo corpo');
  });

  it('apresentar uma versão e mexer depois desfaz a tarefa', () => {
    const apresentada = impressaoDaApresentacao(REFERENCIA);
    const mexida = comSlides(VSCODE, { ...FIGMA, topicos: [...FIGMA.topicos, 'E testo o protótipo.'] });
    expect(meta('apresentar').feita(ctx(mexida, apresentada))).toBe(false);
    expect(meta('apresentar').detalhe(ctx(mexida, apresentada))).toContain('mudou');
  });

  it('apresentar só a capa não fecha a tarefa', () => {
    expect(meta('apresentar').feita(ctx(APRESENTACAO_INICIAL, impressaoDaApresentacao(APRESENTACAO_INICIAL)))).toBe(false);
  });

  it('o nome do arquivo não diz de que programa é a captura', () => {
    for (const c of CAPTURAS) expect(c.arquivo).toMatch(/^Captura de tela \d{4}-\d{2}-\d{2} \d{6}\.png$/);
    expect(new Set(CAPTURAS.map(c => c.tela)).size).toBe(CAPTURAS.length);
  });
});
