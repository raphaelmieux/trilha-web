import { describe, it, expect, beforeAll } from 'vitest';
import initSqlJs from 'sql.js';
import type { MotorSqlJs } from './sqliteNoNode';
import { carregarPyodideDaAnalise } from './pyodideDeTeste';
import type { PythonDoFluxo } from './fluxoDePython';
import { conferirNoPython, definicaoDosDadosNoPython, referenciaDosDadosNoPython, LEITURA_PANDAS } from './fluxoNoPython';
import { LICOES_DE_DADOS, METAS_DOS_DADOS, type ContextoDosDados, type LicaoDeDados } from './projetoDoFluxoDeDados';
import { PROGRAMA_PYTHON, TESTE_PYTHON } from './fluxoDoClubePython';

/*
  As seis lições de construção da modalidade Dados, em Python. As tarefas
  leem o que o fluxo deixou na pasta — a coleta crua, a tabela tratada, o
  banco, o relatório, o log — e o que os testes escreveram, e cada caminho
  errado que uma lição existe para mostrar fica vermelho: a primeira página
  só, o append que soma a coleta à de antes, a unidade com title() que perde
  o acento, a idade que falta virando zero, o to_sql que duplica, o token no
  código, o except que só conhece o HTTPError, o banco apagado antes de
  coletar e o teste que confere uma cópia.
*/

let SQL: MotorSqlJs;
let py: PythonDoFluxo;
beforeAll(async () => {
  SQL = await initSqlJs() as unknown as MotorSqlJs;
  py = await carregarPyodideDaAnalise() as unknown as PythonDoFluxo;
}, 300000);

async function contexto(licao: LicaoDeDados, arquivos: Record<string, string>, ambiente: Record<string, string>): Promise<ContextoDosDados> {
  const conferencia = await conferirNoPython(licao, py, arquivos, ambiente);
  return { arquivos, conferencia, linguagem: LEITURA_PANDAS, sqlite: SQL };
}

const feitas = (licao: LicaoDeDados, ctx: ContextoDosDados) =>
  Object.fromEntries(METAS_DOS_DADOS[licao].map(m => [m.id, m.feita(ctx)]));
const motivos = (licao: LicaoDeDados, ctx: ContextoDosDados) =>
  Object.fromEntries(METAS_DOS_DADOS[licao].filter(m => !m.feita(ctx)).map(m => [m.id, m.motivo(ctx)]));

describe.each(LICOES_DE_DADOS)('a lição %s, em Python', licao => {
  it('abre sem nenhuma tarefa feita', async () => {
    const d = definicaoDosDadosNoPython(licao);
    const ctx = await contexto(licao, d.arquivos, d.ambiente);
    expect(Object.entries(feitas(licao, ctx)).filter(([, v]) => v).map(([k]) => k)).toEqual([]);
  }, 120000);

  it('a referência fecha todas', async () => {
    const r = referenciaDosDadosNoPython(licao);
    const ctx = await contexto(licao, r.arquivos, r.ambiente);
    expect(motivos(licao, ctx)).toEqual({});
  }, 120000);

  it('toda tarefa tem passo a passo de Python', () => {
    for (const m of METAS_DOS_DADOS[licao]) expect(m.passos.pandas.length, m.id).toBeGreaterThan(0);
  });
});

const trocar = (pasta: Record<string, string>, arquivo: string, de: string | RegExp, para: string) => {
  const novo = pasta[arquivo].replace(de, para);
  if (novo === pasta[arquivo]) throw new Error(`nada trocado em ${arquivo}: ${String(de)}`);
  return { ...pasta, [arquivo]: novo };
};

async function errado(licao: LicaoDeDados, de: string | RegExp, para: string, arquivo = PROGRAMA_PYTHON) {
  const r = referenciaDosDadosNoPython(licao);
  const ctx = await contexto(licao, trocar(r.arquivos, arquivo, de, para), r.ambiente);
  return { feitas: feitas(licao, ctx), motivos: motivos(licao, ctx) };
}

describe('os caminhos errados de Python', () => {
  it('ler só a primeira página', async () => {
    const r = await errado('coleta', /    for numero in range[^\n]*\n[^\n]*\n/, '');
    expect(r.feitas['todas-as-paginas']).toBe(false);
    expect(r.motivos['todas-as-paginas']).toMatch(/só a primeira página/);
  }, 120000);

  it('acrescentar ao arquivo em vez de escrever de novo', async () => {
    const r = await errado('coleta', `open('dados/inscricoes_brutas.json', 'w'`, `open('dados/inscricoes_brutas.json', 'a'`);
    expect(r.feitas['de-novo']).toBe(false);
    expect(r.feitas['todas-as-paginas']).toBe(true);
  }, 120000);

  it('tirar as repetidas já na coleta', async () => {
    const r = await errado('coleta', `    return inscricoes\n`, `    return list({i['id']: i for i in inscricoes}.values())\n`);
    expect(r.feitas['como-chegou']).toBe(false);
  }, 120000);

  it('a unidade com title() perde o acento', async () => {
    const r = await errado('tratamento', `df['unidade'].map(lambda u: POR_CHAVE[chave_da_unidade(u)])`, `df['unidade'].str.strip().str.title()`);
    expect(r.feitas.unidade).toBe(false);
    expect(r.feitas['uma-por-inscricao']).toBe(true);
  }, 120000);

  it('a idade que falta vira zero', async () => {
    const r = await errado('tratamento', `pd.to_numeric(df['idade']).astype('Int64')`, `pd.to_numeric(df['idade']).fillna(0).astype(int)`);
    expect(r.feitas.idade).toBe(false);
    expect(r.motivos.idade).toMatch(/continua faltando/);
  }, 120000);

  it('a idade sem Int64 sai 12.0, e ainda é o número 12', async () => {
    const r = await errado('tratamento', `pd.to_numeric(df['idade']).astype('Int64')`, `pd.to_numeric(df['idade'])`);
    expect(r.feitas.idade).toBe(true);
  }, 120000);

  it('to_sql com append duplica na segunda execução', async () => {
    const r = await errado('banco', `if_exists='replace'`, `if_exists='append'`);
    expect(r.feitas['banco-de-novo']).toBe(false);
    expect(r.feitas['no-banco']).toBe(true);
  }, 120000);

  it('o relatório escrito à mão erra o outro clube', async () => {
    const r = referenciaDosDadosNoPython('segredo');
    const fixo = trocar(r.arquivos, PROGRAMA_PYTHON, `f'Total: {total} inscritos'`, `'Total: 46 inscritos'`);
    const ctx = await contexto('segredo', fixo, r.ambiente);
    expect(METAS_DOS_DADOS.banco.find(m => m.id === 'relatorio')!.feita(ctx)).toBe(false);
  }, 120000);

  it('o token escrito no código traz o clube errado e vai para o repositório', async () => {
    const r = await errado('segredo', `valor = os.environ.get('ASSOCIACAO_TOKEN')`, `valor = 'pioneiros-7f3a9c2e'`);
    expect(r.feitas['token-do-ambiente']).toBe(false);
    expect(r.motivos['token-do-ambiente']).toMatch(/Clube Pioneiros/);
    expect(r.feitas['token-fora-do-codigo']).toBe(false);
  }, 120000);

  it('os.environ[...] sem o export cai com KeyError', async () => {
    const r = await errado('segredo', /valor = os\.environ\.get\('ASSOCIACAO_TOKEN'\)\n    if not valor:\n[^\n]*\n/, `valor = os.environ['ASSOCIACAO_TOKEN']\n`);
    expect(r.feitas['sem-token']).toBe(false);
    expect(r.motivos['sem-token']).toMatch(/caiu/);
    expect(r.feitas['token-do-ambiente']).toBe(true);
  }, 120000);

  it('tratar só o HTTPError cai sem internet', async () => {
    const r = await errado('falha', 'except urllib.error.URLError as erro:', 'except urllib.error.HTTPError as erro:');
    expect(r.feitas['fora-do-ar']).toBe(true);
    expect(r.feitas['sem-internet']).toBe(false);
  }, 120000);

  it('apagar o banco antes de coletar perde tudo na falha', async () => {
    const r = await errado('falha', `    try:\n        inscricoes = coletar(chave)`,
      `    import sqlite3 as s3\n    os.makedirs('dados', exist_ok=True)\n    with s3.connect('dados/clube.db') as c:\n        c.execute('DROP TABLE IF EXISTS inscricoes')\n    try:\n        inscricoes = coletar(chave)`);
    expect(r.feitas['fora-do-ar']).toBe(false);
    expect(r.motivos['fora-do-ar']).toMatch(/levou o banco junto|deixou a tabela/);
  }, 120000);

  it('o log sem a hora não diz quando falhou', async () => {
    const r = await errado('falha', `format='%(asctime)s %(levelname)s %(message)s'`, `format='%(levelname)s %(message)s'`);
    expect(r.feitas['log-da-falha']).toBe(false);
    expect(r.feitas['log-do-sucesso']).toBe(false);
  }, 120000);

  it('o teste que copia a função não chama o fluxo', async () => {
    const r = await errado('testes', 'from fluxo import chave_da_unidade, data_iso, tratar',
      `import unicodedata\nimport pandas as pd\n\n\ndef data_iso(texto):\n    return texto if '/' not in texto else '-'.join(reversed(texto.split('/')))\n\n\ndef chave_da_unidade(t):\n    return unicodedata.normalize('NFD', t).encode('ascii', 'ignore').decode().strip().lower()\n\n\ndef tratar(i):\n    df = pd.DataFrame(i).drop_duplicates(subset='id')\n    df['unidade'] = 'Falcão'\n    df['idade'] = pd.to_numeric(df['idade']).astype('Int64')\n    return df`, TESTE_PYTHON);
    expect(r.feitas['testes-chamam-o-projeto']).toBe(false);
    expect(r.feitas['tres-testes']).toBe(true);
  }, 120000);

  it('o teste que coleta da associação cai sem internet', async () => {
    const r = await errado('testes', `class TestTratamento(unittest.TestCase):\n`,
      `class TestTratamento(unittest.TestCase):\n    def test_coleta_traz_todas(self):\n        import fluxo, os\n        os.environ['ASSOCIACAO_TOKEN'] = 'pioneiros-7f3a9c2e'\n        self.assertEqual(len(fluxo.coletar('pioneiros-7f3a9c2e')), 47)\n\n`, TESTE_PYTHON);
    expect(r.feitas['tres-testes']).toBe(true);
    expect(r.feitas['testes-sem-internet']).toBe(false);
  }, 120000);
});
