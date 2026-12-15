import { iniciarAspNet, CONFIGURACAO_DO_MODELO } from './aspnetSimulado';
import type { PastaCs } from './csharpSimulado';
import type { Bancos, MotorSqlJs } from './sqliteNoNode';
import { rodarTestes } from './xunitSimulado';
import { USINGS_DO_MODELO_DE_TESTES } from './modeloDeTestes';
import { projetoCsharpDaEtapa, varianteDosDadosCsharp, PROGRAMA_CSHARP, PROJETO_CSHARP, PROJETO_DE_TESTES_CSHARP, ARQUIVO_DOS_DADOS_CSHARP } from './saidasApiCsharp';
import {
  CENARIOS_DO_SERVICO, CHAVE_DA_CONFERENCIA, CHAVE_DE_EXEMPLO, METAS_DO_SERVICO, partidaDe, rodarCenarioDoServico,
  type LeituraDaLinguagem, type LicaoDeConstrucao, type MetaDoServico, type ResultadoDoCenarioDoServico,
  type ResultadoDosTestes, type SubirApi, type EtapaDoServico,
} from './projetoDeServidor';

/**
 * A API das saídas em C#: como ela sobe para a conferência, como os testes
 * rodam, e o que só o C# sabe dizer do projeto.
 *
 * A conferência sobe o projeto `Clube/` como o `dotnet run` subiria, com as
 * variáveis de ambiente que a pessoa exportou no terminal: é por isso que a
 * chave dela vale, e esquecer o `export` deixa o servidor sem chave nenhuma
 * — o `IConfiguration` lê o ambiente sozinho, e só lê o que existe.
 */

const prefixo = `${PROJETO_CSHARP}/`;

/** Os arquivos do projeto da API, como o `dotnet run` de dentro de `Clube/` os vê. */
export function arquivosDaApi(pasta: PastaCs): PastaCs {
  const r: PastaCs = { ...CONFIGURACAO_DO_MODELO };
  for (const [n, t] of Object.entries(pasta)) if (n.startsWith(prefixo)) r[n.slice(prefixo.length)] = t;
  return r;
}

/** Os tipos que o projeto da API declara: é por eles que se sabe se um teste o usa. */
function tiposDaApi(pasta: PastaCs): string[] {
  const nomes = new Set<string>();
  for (const [n, t] of Object.entries(pasta)) {
    if (!n.startsWith(prefixo) || !n.endsWith('.cs')) continue;
    for (const m of t.matchAll(/\b(?:class|record|interface|struct|enum)\s+([A-Z]\w*)/g)) nomes.add(m[1]);
  }
  return [...nomes];
}

export const LEITURA_CSHARP: LeituraDaLinguagem = {
  nome: 'C#',
  comandoDeTeste: 'dotnet test',
  ondeMoraAChave: 'a chave mora na variável de ambiente CHAVE_DA_API, com export CHAVE_DA_API=... no terminal antes do dotnet run',
  testesQueUsamOProjeto: arquivos => {
    const tipos = tiposDaApi(arquivos);
    return Object.keys(arquivos).filter(n => n.startsWith(`${PROJETO_DE_TESTES_CSHARP}/`) && n.endsWith('.cs')
      && tipos.some(t => new RegExp(`\\b${t}\\b`).test(arquivos[n].replace(/\/\/[^\n]*/g, ''))));
  },
};

/**
 * A chave que a pessoa deixou nos appsettings, quando não exportou nenhuma:
 * a API a usa, e a conferência precisa mandá-la para ver a porta abrir — é
 * a tarefa do segredo que diz que ela está no lugar errado.
 */
function chaveNaConfiguracao(pasta: PastaCs): string {
  let achada = '';
  for (const n of [`${prefixo}appsettings.json`, `${prefixo}appsettings.Development.json`]) {
    try {
      const j = JSON.parse(pasta[n] ?? '{}') as Record<string, unknown>;
      const k = Object.keys(j).find(x => x.toLowerCase() === 'chave_da_api');
      if (k && typeof j[k] === 'string') achada = j[k] as string;
    } catch { /* appsettings que não é JSON: o dotnet run recusa antes, e a chave não importa */ }
  }
  return achada;
}

/** O que sobrevive a parar e subir: o banco e os arquivos que o programa escreveu (o log). */
interface Guardado { bancos: Bancos; disco: Record<string, string> }

export interface OpcoesDoCsharp {
  /** As variáveis que a pessoa exportou no terminal. */
  ambiente: Record<string, string>;
  sqlite?: MotorSqlJs;
}

export function subirApiNoCsharp(arquivos: PastaCs, opcoes: OpcoesDoCsharp): SubirApi {
  return async (o, guardado) => {
    const g = guardado as Guardado | null;
    let pasta = arquivos;
    if (o.variante) pasta = { ...pasta, ...varianteDosDadosCsharp() };
    const env: Record<string, string> = { ...opcoes.ambiente };
    let chave = '';
    if (o.chave === 'outra') { env.CHAVE_DA_API = CHAVE_DA_CONFERENCIA; chave = CHAVE_DA_CONFERENCIA; }
    else if (o.chave === 'pessoa') chave = env.CHAVE_DA_API ?? chaveNaConfiguracao(pasta);
    const p = iniciarAspNet(arquivosDaApi(pasta), {
      sqlite: opcoes.sqlite, bancos: { ...(g?.bancos ?? {}) }, disco: { ...(g?.disco ?? {}) }, env, rede: o.rede, passos: 600_000,
    });
    const logDe = (d: Record<string, string>) => Object.keys(d).filter(n => /\.log$/.test(n)).sort().map(n => d[n]).join('');
    const estado = () => {
      const e = p.estado();
      return { saida: e.saida, erro: e.erro, vivo: e.vivo, log: logDe(e.disco) };
    };
    return {
      chave,
      servidor: {
        pedir: async pedido => p.pedir(pedido),
        parar: async () => {
          p.parar();
          const e = p.estado();
          return { bancos: e.bancos, disco: e.disco } satisfies Guardado;
        },
        estado,
      },
    };
  };
}

/** O `dotnet test`, rodado na solução, no formato que as tarefas leem. */
export function testesNoCsharp(arquivos: PastaCs): ResultadoDosTestes {
  const r = rodarTestes(arquivos);
  const passaram = r.testes.filter(t => t.estado === 'aprovado').length;
  const falharam = r.testes.filter(t => t.estado === 'falhou').length;
  return { total: r.testes.length, passaram, falharam: r.compilou ? falharam : Math.max(1, falharam), saida: r.terminal };
}

export interface ConferenciaNoCsharp {
  cenarios: Record<string, ResultadoDoCenarioDoServico>;
  testes: ResultadoDosTestes | null;
}

/** Roda os cenários da lição e, se ela pede, os testes. */
export async function conferirNoCsharp(licao: LicaoDeConstrucao, arquivos: PastaCs, opcoes: OpcoesDoCsharp): Promise<ConferenciaNoCsharp> {
  const subir = subirApiNoCsharp(arquivos, opcoes);
  const cenarios: Record<string, ResultadoDoCenarioDoServico> = {};
  for (const c of CENARIOS_DO_SERVICO[licao]) cenarios[c.id] = await rodarCenarioDoServico(c, subir);
  const testes = METAS_DO_SERVICO[licao].some(m => m.pedeTestes) ? testesNoCsharp(arquivos) : null;
  return { cenarios, testes };
}

/* ── A lição, no formato do laboratório de .NET ── */

export interface DefinicaoDoProjetoCsharp {
  licao: LicaoDeConstrucao;
  arquivos: PastaCs;
  editaveis: string[];
  criaveis: string[];
  abre: string;
  /** O que já está exportado no terminal quando a lição abre. */
  ambiente: Record<string, string>;
  metas: MetaDoServico[];
}

/** O ambiente de uma etapa: a partir do acesso, a chave de exemplo já foi exportada. */
export const ambienteDaEtapa = (etapa: EtapaDoServico): Record<string, string> =>
  ['acesso', 'falha', 'testes'].includes(etapa) ? { CHAVE_DA_API: CHAVE_DE_EXEMPLO } : {};

/** Os arquivos que a pessoa não escreve: os dados do clube, que a conferência troca pelos da variante. */
const SO_DE_LEITURA = new Set([ARQUIVO_DOS_DADOS_CSHARP]);

export function definicaoNoCsharp(licao: LicaoDeConstrucao): DefinicaoDoProjetoCsharp {
  const partida = partidaDe(licao);
  /* A lição de testes abre com o projeto de testes já criado pelo
     dotnet new xunit — o GlobalUsings.cs dele —, e o teste é da pessoa. */
  const arquivos = { ...projetoCsharpDaEtapa(partida), ...(licao === 'testes' ? USINGS_DO_MODELO_DE_TESTES : {}) };
  const chegada = projetoCsharpDaEtapa(licao);
  const criaveis = Object.keys(chegada).filter(n => !(n in arquivos));
  return {
    licao,
    arquivos,
    editaveis: [...Object.keys(arquivos), ...criaveis].filter(n => !SO_DE_LEITURA.has(n)),
    criaveis,
    abre: PROGRAMA_CSHARP,
    ambiente: ambienteDaEtapa(partida),
    metas: METAS_DO_SERVICO[licao],
  };
}

/** A referência de uma lição: os arquivos e o ambiente exportado. */
export const referenciaNoCsharp = (licao: LicaoDeConstrucao) => ({ arquivos: projetoCsharpDaEtapa(licao), ambiente: ambienteDaEtapa(licao) });
