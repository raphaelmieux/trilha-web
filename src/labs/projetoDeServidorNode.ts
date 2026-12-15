import { comoSobe } from './metasDaCcBe001';
import { lerArquivoDeAmbiente, type Pasta } from './nodeSimulado';
import type { Bancos } from './sqliteNoNode';
import type { ServidorDaTela } from './servidorRuntime';
import { arquivosDeTeste } from './testesNoNode';
import { projetoNodeDaEtapa, variantedosDadosNode, APP_NODE } from './saidasApiNode';
import {
  CENARIOS_DO_SERVICO, CHAVE_DA_CONFERENCIA, METAS_DO_SERVICO, partidaDe, rodarCenarioDoServico,
  type LeituraDaLinguagem, type LicaoDeConstrucao, type MetaDoServico, type ResultadoDoCenarioDoServico,
  type ResultadoDosTestes, type SubirApi,
} from './projetoDeServidor';

/**
 * A API das saídas em Node: como ela sobe para a conferência, como os testes
 * rodam, e o que só o Node sabe dizer do projeto.
 *
 * A conferência sobe o projeto como o `npm start` subiria — o script do
 * package.json, com os `--env-file` dele —, e é por isso que a chave da
 * pessoa é a do `.env` que ela escreveu: esquecer o `--env-file` deixa o
 * servidor sem chave nenhuma, e a tarefa diz isso.
 */

export const LEITURA_NODE: LeituraDaLinguagem = {
  nome: 'Node',
  comandoDeTeste: 'npm test',
  ondeMoraAChave: 'a chave mora no .env, e o npm start precisa do --env-file=.env para lê-lo',
  testesQueUsamOProjeto: arquivos => arquivosDeTeste(Object.keys(arquivos)).filter(n => {
    const testes = new Set(arquivosDeTeste(Object.keys(arquivos)));
    /* O que o arquivo pede com caminho relativo, e que é do projeto e não outro teste. */
    const pedidos = [...arquivos[n].matchAll(/(?:require\(\s*|from\s+)['"](\.{1,2}\/[^'"]+)['"]/g)].map(m => m[1]);
    const dir = n.split('/').slice(0, -1);
    return pedidos.some(p => {
      const partes = [...dir];
      for (const x of p.split('/')) { if (x === '..') partes.pop(); else if (x !== '.' && x) partes.push(x); }
      const base = partes.join('/');
      const achado = [base, `${base}.js`, `${base}.cjs`, `${base}.mjs`].find(c => c in arquivos);
      return !!achado && !testes.has(achado);
    });
  }),
};

/** O que sobrevive a parar e subir: o banco, e os arquivos que o programa escreveu (o log). */
interface Guardado { bancos: Bancos; criados: Pasta }

export function subirApiNoNode(arquivos: Pasta, modulos: Record<string, string>, criar: () => ServidorDaTela): SubirApi {
  return async (o, guardado) => {
    const g = guardado as Guardado | null;
    let pasta: Pasta = { ...arquivos, ...(g?.criados ?? {}) };
    if (o.variante) pasta = { ...pasta, ...variantedosDadosNode() };
    const como = comoSobe(pasta);
    if ('erro' in como) return { erro: como.erro };
    const env: Record<string, string> = {};
    for (const a of como.arquivosDeAmbiente) {
      if (!(a in pasta)) return { erro: `node: ${a}: not found` };
      Object.assign(env, lerArquivoDeAmbiente(pasta[a]));
    }
    let chave = '';
    if (o.chave === 'outra') { env.CHAVE_DA_API = CHAVE_DA_CONFERENCIA; chave = CHAVE_DA_CONFERENCIA; }
    else if (o.chave === 'pessoa') chave = env.CHAVE_DA_API ?? '';
    const s = criar();
    let e = await s.iniciar(pasta, como.principal, { modulos, env, bancos: g?.bancos ?? {}, rede: o.rede });
    const logDe = (p: Pasta) => Object.keys(p).filter(n => /\.log$/.test(n)).sort().map(n => p[n]).join('');
    return {
      chave,
      servidor: {
        pedir: async p => { const r = await s.pedir(p); e = r; return r.resposta; },
        parar: async () => {
          const r = await s.parar();
          if (r) e = r;
          s.encerrar();
          const criados: Pasta = {};
          for (const [n, t] of Object.entries(e.pasta)) if (!(n in arquivos)) criados[n] = t;
          return { bancos: e.bancos, criados } satisfies Guardado;
        },
        estado: () => ({ saida: e.saida, erro: e.erro, vivo: e.vivo, log: logDe(e.pasta) }),
      },
    };
  };
}

export interface ConferenciaNoNode {
  cenarios: Record<string, ResultadoDoCenarioDoServico>;
  testes: ResultadoDosTestes | null;
}

/** Roda os cenários da lição e, se ela pede, os testes. */
export async function conferirNoNode(licao: LicaoDeConstrucao, arquivos: Pasta, modulos: Record<string, string>, criar: () => ServidorDaTela): Promise<ConferenciaNoNode> {
  const subir = subirApiNoNode(arquivos, modulos, criar);
  const cenarios: Record<string, ResultadoDoCenarioDoServico> = {};
  for (const c of CENARIOS_DO_SERVICO[licao]) cenarios[c.id] = await rodarCenarioDoServico(c, subir);
  let testes: ResultadoDosTestes | null = null;
  if (METAS_DO_SERVICO[licao].some(m => m.pedeTestes)) {
    const s = criar();
    const r = await s.testar(arquivos, { modulos, env: {}, bancos: {} });
    s.encerrar();
    testes = { total: r.contagem.tests, passaram: r.contagem.pass, falharam: r.contagem.fail + r.contagem.cancelled, saida: r.saida };
  }
  return { cenarios, testes };
}

/* ── A lição, no formato do laboratório de servidor ── */

export interface DefinicaoDoProjetoNode {
  licao: LicaoDeConstrucao;
  projeto: string;
  arquivos: Pasta;
  modulos: Record<string, string>;
  editaveis: string[];
  criaveis: string[];
  abre: string;
  metas: MetaDoServico[];
}

/** Os arquivos que a pessoa não escreve: os dados do clube, que a conferência troca pelos da variante. */
const SO_DE_LEITURA = new Set(['dados.js']);

export function definicaoNoNode(licao: LicaoDeConstrucao): DefinicaoDoProjetoNode {
  const arquivos = projetoNodeDaEtapa(partidaDe(licao));
  const chegada = projetoNodeDaEtapa(licao);
  const criaveis = Object.keys(chegada).filter(n => !(n in arquivos));
  return {
    licao,
    projeto: 'saidas-api',
    arquivos,
    modulos: { express: '5.1.0' },
    editaveis: [...Object.keys(arquivos), ...criaveis].filter(n => !SO_DE_LEITURA.has(n)),
    criaveis,
    abre: APP_NODE,
    metas: METAS_DO_SERVICO[licao],
  };
}

/** Os arquivos da referência de uma lição. */
export const referenciaNoNode = (licao: LicaoDeConstrucao): Pasta => projetoNodeDaEtapa(licao);
