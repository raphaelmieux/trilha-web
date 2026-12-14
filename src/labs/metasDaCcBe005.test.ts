import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { LinhaDoConsole, MetricasDoGrafico, SessaoDoR } from './nucleoDoR';
import {
  LICOES_DA_CC_BE005, arquivosDaLicao, caminhoNoProjeto, codigoDoScript, comentariosNovos,
  terminouSemErro, type ContextoDoR, type DefinicaoDaLicaoDeR, type LicaoDaCcBe005, type RegistroDoR,
} from './metasDaCcBe005';
import { REFERENCIAS_DA_CC_BE005 } from './referenciasDaCcBe005';
import { sessaoDoRDeTeste } from './rDeTeste';

/*
  As tarefas da CC-BE005 conferidas contra o R de verdade.

  Para cada lição: nenhuma tarefa abre feita — nem com o script de partida
  rodado inteiro —, a solução de referência fecha todas, e cada caminho errado
  que a lição existe para mostrar deixa a sua tarefa por fazer. Os números que
  as tarefas esperam saem dos arquivos, pela mesma conta que a tela faz.
*/

const PASTA_DOS_DADOS = 'public/assets/dados/ibge/';

let r: SessaoDoR;

beforeAll(async () => {
  r = await sessaoDoRDeTeste(60_000);
  await r.iniciar();
  const dados: Record<string, Uint8Array> = {};
  for (const a of ['municipios.csv', 'censo2022.csv', 'pib_municipios.csv']) {
    dados[caminhoNoProjeto(a)] = readFileSync(PASTA_DOS_DADOS + a);
  }
  await r.gravar(dados);
}, 180_000);

afterAll(() => r?.encerrar());

/** O que aconteceu na tela, juntado como a tela junta. */
class Sessao {
  console: LinhaDoConsole[] = [];
  graficos: MetricasDoGrafico[] = [];
  registro: RegistroDoR = {};
  arquivos: Record<string, string>;

  constructor(readonly d: DefinicaoDaLicaoDeR) {
    this.arquivos = arquivosDaLicao(d);
  }

  private guardar(linhas: LinhaDoConsole[], graficos: { metricas: MetricasDoGrafico | null }[]) {
    this.console.push(...linhas);
    for (const g of graficos) if (g.metricas) this.graficos.push(g.metricas);
  }

  async enviar(texto: string) {
    const resposta = await r.enviar(texto);
    this.guardar(resposta.linhas, resposta.graficos);
    return resposta;
  }

  async source(texto = this.arquivos[this.d.script]) {
    this.arquivos[this.d.script] = texto;
    const resposta = await r.executarArquivo(this.d.script, texto);
    this.guardar(resposta.linhas, resposta.graficos);
    if (terminouSemErro(resposta.linhas)) this.registro.sourceLimpo = texto;
    return resposta;
  }

  async proprios(arquivo: string, conteudo: string) {
    await r.gravar({ [caminhoNoProjeto(arquivo)]: conteudo });
    this.registro.proprios = { arquivo };
  }

  async contexto(): Promise<ContextoDoR> {
    const respostas = await r.perguntar(this.d.perguntas(this.registro));
    const esperados = this.d.esperados ? await r.perguntar(this.d.esperados) : {};
    return {
      arquivos: { ...this.arquivos }, console: [...this.console], graficos: [...this.graficos],
      respostas, esperados, registro: { ...this.registro },
    };
  }

  async feitas() {
    const ctx = await this.contexto();
    return Object.fromEntries(this.d.metas.map(m => [m.id, m.feita(ctx)]));
  }
}

/** Uma lição do zero: sem variáveis, sem gráficos abertos, sem os dados próprios de outra. */
async function comecar(licao: LicaoDaCcBe005) {
  await r.enviar('rm(list = ls()); graphics.off()');
  return new Sessao(LICOES_DA_CC_BE005[licao]);
}

const LICOES = Object.keys(LICOES_DA_CC_BE005) as LicaoDaCcBe005[];

describe('a lista das lições', () => {
  it('toda lição tem a sua referência, e toda tarefa tem passo a passo', () => {
    expect(Object.keys(REFERENCIAS_DA_CC_BE005).sort()).toEqual([...LICOES].sort());
    for (const l of LICOES) {
      const d = LICOES_DA_CC_BE005[l];
      expect(d.metas.length, l).toBeGreaterThanOrEqual(3);
      for (const m of d.metas) expect(m.passos.length, `${l}/${m.id}`).toBeGreaterThan(0);
      expect(new Set(d.metas.map(m => m.id)).size, l).toBe(d.metas.length);
    }
  });

  it('o comentário de partida não conta como comentário da pessoa', () => {
    for (const l of LICOES) {
      const d = LICOES_DA_CC_BE005[l];
      expect(comentariosNovos(d.partida, d.partida), l).toBe('');
    }
  });

  it('o código sem comentários não guarda nada do que vem depois do #, e respeita o # dentro de aspas', () => {
    expect(codigoDoScript('x <- 1 # censo2022.csv\n# municipios.csv')).toBe('x <- 1 \n');
    expect(codigoDoScript('read.csv("a#b.csv")')).toBe('read.csv("a#b.csv")');
  });
});

describe.each(LICOES)('a lição %s', licao => {
  const d = LICOES_DA_CC_BE005[licao];
  const ref = REFERENCIAS_DA_CC_BE005[licao];

  it('não abre com nenhuma tarefa feita, nem com o script de partida rodado', async () => {
    const s = await comecar(licao);
    expect(Object.entries(await s.feitas()).filter(([, f]) => f)).toEqual([]);
    await s.source();
    expect(Object.entries(await s.feitas()).filter(([, f]) => f)).toEqual([]);
  }, 120_000);

  it('a referência fecha todas as tarefas', async () => {
    const s = await comecar(licao);
    if (ref.proprios) await s.proprios(ref.proprios.arquivo, ref.proprios.conteudo);
    Object.assign(s.arquivos, ref.textos ?? {});
    s.arquivos[d.script] = ref.script;
    const rodado = await s.enviar(ref.script);
    expect(terminouSemErro(rodado.linhas), rodado.linhas.map(l => l.texto).join('\n')).toBe(true);
    await s.source(ref.script);
    expect(s.registro.sourceLimpo).toBe(ref.script);
    const feitas = await s.feitas();
    expect(Object.entries(feitas).filter(([, f]) => !f).map(([id]) => id)).toEqual([]);
  }, 180_000);
});

/* ── Os caminhos errados ───────────────────────────────────────────────── */

/** Roda as linhas e diz se a tarefa ficou feita. */
async function depoisDe(licao: LicaoDaCcBe005, codigo: string, meta: string, preparo?: (s: Sessao) => Promise<void>) {
  const s = await comecar(licao);
  await preparo?.(s);
  await s.enviar(codigo);
  const ctx = await s.contexto();
  const m = s.d.metas.find(x => x.id === meta)!;
  return { feita: m.feita(ctx), motivo: m.motivo?.(ctx), s };
}

describe('os caminhos errados', () => {
  it('mode() diz o tipo, e não a moda — e a tarefa diz isso', async () => {
    const { feita, motivo } = await depoisDe('descrever', 'censo <- read.csv("dados/censo2022.csv")\nmode(censo$populacao)', 'moda');
    expect(feita).toBe(false);
    expect(motivo).toMatch(/tipo do objeto/);
  }, 60_000);

  it('a média do PIB no lugar da população não fecha a média', async () => {
    const { feita } = await depoisDe('descrever', 'mean(read.csv("dados/censo2022.csv")$area_km2)', 'media');
    expect(feita).toBe(false);
  }, 60_000);

  it('o histograma da população crua não mostra a forma; com log, mostra; sem rótulos, não é apresentável', async () => {
    const cru = await depoisDe('distribuicao', 'censo <- read.csv("dados/censo2022.csv")\nhist(censo$populacao)', 'forma');
    expect(cru.feita).toBe(false);
    const semRotulo = await depoisDe('distribuicao',
      'library(ggplot2)\ncenso <- read.csv("dados/censo2022.csv")\nggplot(censo, aes(populacao)) + geom_histogram(bins = 30) + scale_x_log10()',
      'apresentavel');
    expect(semRotulo.feita).toBe(false);
    expect(semRotulo.motivo).toMatch(/título/);
    const forma = semRotulo.s.d.metas.find(m => m.id === 'forma')!;
    expect(forma.feita(await semRotulo.s.contexto())).toBe(true);
  }, 120_000);

  it('o ggplot com o rótulo padrão da coluna não conta como eixo escrito', async () => {
    const { feita } = await depoisDe('distribuicao',
      'library(ggplot2)\ncenso <- read.csv("dados/censo2022.csv")\nggplot(censo, aes(populacao)) + geom_histogram(bins = 30) + scale_x_log10() + labs(title = "População")',
      'apresentavel');
    expect(feita).toBe(false);
  }, 60_000);

  it('juntar sem escolher o ano dá três linhas por município, e não fecha a junção', async () => {
    const { feita, s } = await depoisDe('correlacao',
      'juntos <- merge(read.csv("dados/censo2022.csv"), read.csv("dados/pib_municipios.csv"), by = "codigo")\ncor(juntos$populacao, juntos$pib_mil_reais)',
      'juntou');
    expect(feita).toBe(false);
    const pearson = s.d.metas.find(m => m.id === 'pearson')!;
    expect(pearson.feita(await s.contexto())).toBe(false);
  }, 60_000);

  it('o sorteio sem semente não fecha a semente, nem com o set.seed depois do sample', async () => {
    const semSemente = 'amostra <- juntos[sample(nrow(juntos), 30), ]';
    const depois = `${semSemente}\nset.seed(1)`;
    for (const script of [semSemente, depois]) {
      const s = await comecar('amostra');
      s.arquivos['amostra.R'] = LICOES_DA_CC_BE005.amostra.partida + script;
      const ctx = await s.contexto();
      expect(s.d.metas.find(m => m.id === 'semente')!.feita(ctx)).toBe(false);
    }
  }, 60_000);

  it('a amostra de 30 que não saiu dos municípios não conta como amostra', async () => {
    const { feita } = await depoisDe('amostra', 'amostra <- data.frame(codigo = 1:30, populacao = 1:30)', 'amostra');
    expect(feita).toBe(false);
  }, 60_000);

  it('a explicação da causa sem a população, ou curta, não fecha', async () => {
    for (const comentario of [
      '# São duas coisas diferentes que andam juntas por acaso e nada mais, então não dá para concluir nada sobre criar municípios e ficar rico, porque correlação não é causa e isso todo mundo sabe muito bem desde sempre na escola.',
      '# A população explica as duas.',
    ]) {
      const s = await comecar('causalidade');
      s.arquivos['causalidade.R'] = LICOES_DA_CC_BE005.causalidade.partida + comentario;
      const ctx = await s.contexto();
      expect(s.d.metas.find(m => m.id === 'explicou')!.feita(ctx), comentario).toBe(false);
    }
  }, 60_000);

  it('a regressão sem logaritmo não fecha o ajuste, e diz por quê', async () => {
    const { feita, motivo } = await depoisDe('regressao',
      'juntos <- merge(read.csv("dados/censo2022.csv"), subset(read.csv("dados/pib_municipios.csv"), ano == 2023), by = "codigo")\nmodelo <- lm(pib_mil_reais ~ populacao, data = juntos)',
      'ajustou');
    expect(feita).toBe(false);
    expect(motivo).toMatch(/logaritmo/);
  }, 60_000);

  it('a reta sem os pontos, ou os pontos sem a reta, não fecham a tarefa do desenho', async () => {
    const base = 'library(ggplot2)\njuntos <- merge(read.csv("dados/censo2022.csv"), subset(read.csv("dados/pib_municipios.csv"), ano == 2023), by = "codigo")\n';
    const rotulos = ' + scale_x_log10() + scale_y_log10() + labs(title = "a", x = "b", y = "c")';
    for (const camada of ['geom_point()', 'geom_smooth(method = "lm")']) {
      const { feita } = await depoisDe('regressao', `${base}ggplot(juntos, aes(populacao, pib_mil_reais)) + ${camada}${rotulos}`, 'reta');
      expect(feita, camada).toBe(false);
    }
  }, 120_000);

  it('a média por região no lugar da mediana não é a mesma conta', async () => {
    const { feita } = await depoisDe('r-e-python',
      'juntos <- merge(read.csv("dados/municipios.csv"), read.csv("dados/censo2022.csv"), by = "codigo")\naggregate(populacao ~ regiao, data = juntos, FUN = mean)',
      'mesma-conta');
    expect(feita).toBe(false);
  }, 60_000);

  it('os dados do IBGE não são dados próprios, e números com vírgula não são números', async () => {
    const ibge = await depoisDe('analise-propria', '', 'dados', async s => {
      s.registro.proprios = { arquivo: 'censo2022.csv' };
    });
    expect(ibge.feita).toBe(false);
    const virgula = await depoisDe('analise-propria', '', 'dados', async s => {
      const linhas = Array.from({ length: 12 }, (_, i) => `${i + 1};"14${i},5";"3${i},2"`);
      await s.proprios('meus.csv', `mes;altura;massa\n${linhas.join('\n')}\n`);
    });
    expect(virgula.feita).toBe(false);
    expect(virgula.motivo).toMatch(/ponto/);
  }, 60_000);

  it('a interpretação que não cita nenhum número do console não fecha', async () => {
    const ref = REFERENCIAS_DA_CC_BE005['analise-propria'];
    const s = await comecar('analise-propria');
    await s.proprios(ref.proprios!.arquivo, ref.proprios!.conteudo);
    await s.enviar(ref.script);
    s.arquivos['interpretacao.md'] = `# O que os meus dados dizem\n\n${'Os dados mostram que a altura e a massa sobem juntas ao longo do ano. '.repeat(12)}`;
    const ctx = await s.contexto();
    const m = s.d.metas.find(x => x.id === 'interpretou')!;
    expect(m.feita(ctx)).toBe(false);
    expect(m.motivo!(ctx)).toMatch(/número/);
  }, 60_000);

  it('mudar o script depois do Source desfaz o Source limpo', async () => {
    const s = await comecar('carregar');
    await s.source(REFERENCIAS_DA_CC_BE005.carregar.script);
    s.arquivos['municipios.R'] += '\nsummary(censo)\n';
    const ctx = await s.contexto();
    expect(s.d.metas.find(m => m.id === 'reproduzivel')!.feita(ctx)).toBe(false);
  }, 60_000);

  it('o Source que para num erro não conta', async () => {
    const s = await comecar('carregar');
    await s.source(`${REFERENCIAS_DA_CC_BE005.carregar.script}stop("parou")\n`);
    expect(s.registro.sourceLimpo).toBeUndefined();
  }, 60_000);
});
