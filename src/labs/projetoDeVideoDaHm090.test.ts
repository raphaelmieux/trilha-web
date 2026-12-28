import { describe, it, expect } from 'vitest';
import {
  adicionarCena, adicionarLetreiro, adicionarMidia, aparar, duracaoTotal, mudarCena, mudarLetreiro, montagemVazia,
  type Midia, type Montagem,
} from './montagemDeVideo';
import {
  METAS_DO_VIDEO, contextoInicial, creditos, medidasDoVideo, titulo, type ContextoDoVideo,
} from './projetoDeVideoDaHm090';

/*
  O projeto de vídeo da HM090, pelas regras.

  As que erram calado se invertidas: o crédito que ficou para trás quando o
  vídeo cresceu deixa de ser crédito, e a dica diz até onde esticar; o vídeo
  exportado antes da última mudança deixa de valer; e a entrega leva as
  medidas, nunca o nome dos arquivos de quem gravou.
*/

const meta = (id: string) => METAS_DO_VIDEO.find(m => m.id === id)!;
const video = (id: string, nome: string, duracao: number): Midia =>
  ({ id, nome, tipo: 'video', bytes: duracao * 1000, duracao, largura: 1280, altura: 720, temAudio: true });
const foto = (id: string, nome: string): Midia =>
  ({ id, nome, tipo: 'foto', bytes: 900, duracao: null, largura: 1600, altura: 1200, temAudio: false });

/** Três cenas aparadas — duas gravações e uma foto —, um dissolver, título e créditos. */
function montagemPronta(): Montagem {
  let m = montagemVazia();
  for (const x of [video('m1', 'trilha.mp4', 9), foto('m2', 'acampamento.jpg'), video('m3', 'fogueira.mp4', 12)]) {
    m = adicionarMidia(m, x).montagem;
    m = adicionarCena(m, x.id)!.montagem;
  }
  const [a, b, c] = m.cenas;
  m = aparar(m, a.id, { entrada: 1.5, saida: 7 });
  m = aparar(m, b.id, { saida: 4 });
  m = aparar(m, c.id, { entrada: 2, saida: 9 });
  m = mudarCena(m, c.id, { transicao: 'dissolver' });
  const t = adicionarLetreiro(m, 0, 'Nossa trilha');
  m = t.montagem;
  const fim = duracaoTotal(m);
  const cr = adicionarLetreiro(m, fim - 3, 'Gravado e editado por Ana');
  return mudarLetreiro(cr.montagem, cr.id, { duracao: 3 });
}

function videoPronto(): ContextoDoVideo {
  return {
    ...contextoInicial(),
    montagem: montagemPronta(), versao: 40, exportada: 40, nomeDoArquivo: 'nossa-trilha.webm',
    minha: true, quemAparece: 'ninguem', titulo: 'Nossa trilha',
    sobre: 'A caminhada do clube até a cachoeira, do começo da trilha até a fogueira da noite, na ordem em que aconteceu.',
  };
}

describe('o projeto de vídeo', () => {
  it('abre com tudo por fazer', () => {
    const ctx = contextoInicial();
    expect(METAS_DO_VIDEO.filter(m => m.feita(ctx)).map(m => m.id)).toEqual([]);
  });

  it('a solução de referência fecha todas as tarefas', () => {
    const ctx = videoPronto();
    expect(duracaoTotal(ctx.montagem)).toBeGreaterThanOrEqual(10);
    expect(METAS_DO_VIDEO.filter(m => !m.feita(ctx)).map(m => m.id)).toEqual([]);
  });

  it('a cena posta e não aparada não conta como aparada', () => {
    let m = montagemVazia();
    for (const x of [video('m1', 'a.mp4', 5), video('m2', 'b.mp4', 6), foto('m3', 'c.jpg')]) {
      m = adicionarMidia(m, x).montagem;
      m = adicionarCena(m, x.id)!.montagem;
    }
    const ctx = { ...contextoInicial(), montagem: m };
    expect(meta('cenas').feita(ctx)).toBe(true);
    expect(meta('aparar').feita(ctx)).toBe(false);
    expect(meta('aparar').andamento!(ctx)).toBe('0 de 2 cenas aparadas');
    ctx.montagem = aparar(m, m.cenas[0].id, { saida: 4 });
    expect(meta('aparar').andamento!(ctx)).toBe('1 de 2 cenas aparadas');
  });

  it('o título que entra tarde não é título, e a dica diz onde ele está', () => {
    const ctx = videoPronto();
    const t = titulo(ctx.montagem)!;
    ctx.montagem = mudarLetreiro(ctx.montagem, t.id, { inicio: 2 });
    expect(meta('letreiros').feita(ctx)).toBe(false);
    expect(meta('letreiros').andamento!(ctx)).toBe('1 de 2');
    expect(meta('letreiros').dicas!(ctx)[0]).toMatch(/só entra em 0:02,0/);
  });

  it('o crédito que ficou para trás quando o vídeo cresceu deixa de valer, e a dica diz até onde esticar', () => {
    const ctx = videoPronto();
    expect(creditos(ctx.montagem)).toBeTruthy();
    const ultima = ctx.montagem.cenas[2];
    ctx.montagem = aparar(ctx.montagem, ultima.id, { saida: 12 });
    expect(creditos(ctx.montagem)).toBeUndefined();
    expect(meta('letreiros').feita(ctx)).toBe(false);
    expect(meta('letreiros').dicas!(ctx)).toEqual([
      expect.stringMatching(/"Gravado e editado por Ana" termina em .* e o vídeo vai até .*Estique-o até o fim/),
    ]);
  });

  it('a duração fora do intervalo não fecha a tarefa', () => {
    const ctx = videoPronto();
    ctx.montagem = { ...ctx.montagem, cenas: ctx.montagem.cenas.slice(0, 1) };
    expect(duracaoTotal(ctx.montagem)).toBeLessThan(10);
    expect(meta('duracao').feita(ctx)).toBe(false);
    expect(meta('duracao').andamento!(ctx)).toBe('0:05,5 agora');
  });

  it('o vídeo exportado antes da última mudança não é o da versão final, e a dica diz por quê', () => {
    const ctx = videoPronto();
    ctx.versao = 41;
    expect(meta('exportar').feita(ctx)).toBe(false);
    expect(meta('exportar').dicas!(ctx)[0]).toMatch(/mexeu na montagem depois de exportar/);
  });

  it('o caderno confere as quatro partes, e quem aparece sem licença não fecha', () => {
    const ctx = videoPronto();
    ctx.quemAparece = 'sem-licenca';
    ctx.sobre = 'Uma trilha.';
    expect(meta('caderno').feita(ctx)).toBe(false);
    expect(meta('caderno').andamento!(ctx)).toBe('2 de 4 conferem');
    expect(meta('caderno').dicas!(ctx)).toEqual([
      expect.stringMatching(/Peça licença antes de entregar/),
      expect.stringMatching(/pelo menos 12 palavras/),
    ]);
  });

  it('a entrega leva as medidas, e não o nome dos arquivos', () => {
    const medidas = medidasDoVideo(videoPronto());
    expect(medidas).toMatchObject({ cenas: 3, aparadas: 3, transicoes: 1, letreiros: 2, videos: 2, fotos: 1, formato: 'horizontal' });
    expect(JSON.stringify(medidas)).not.toMatch(/\.mp4|\.jpg/);
  });
});
