/*
 * Os dados reais da CC-BE004, tirados da API de dados do IBGE.
 *
 * Roda à mão, quando se quer refazer os arquivos — não roda na build. O que
 * ele escreve fica versionado em `public/assets/dados/ibge/`, porque a lição
 * cita números destes arquivos e as travas os conferem: dados que mudassem
 * sozinhos a cada build mudariam o gabarito sem ninguém saber.
 *
 *   node scripts/dados-do-ibge.mjs
 *
 * Os arquivos são escritos como a API os entrega, com o mínimo de arrumação
 * para virarem CSV. O que a API traz de esquisito — o município que existe na
 * lista e não no Censo, o nome com " - UF" no fim, a microrregião vazia —
 * fica, de propósito: é dado real, e tratar dado real é a matéria da vereda.
 *
 * Fonte: IBGE, API de Serviços de Dados (servicodados.ibge.gov.br) —
 * Localidades; Censo Demográfico 2022, tabela 4714; PIB dos Municípios,
 * tabela 5938. O IBGE permite a reprodução citando a fonte.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const destino = join(raiz, 'public', 'assets', 'dados', 'ibge');
const API = 'https://servicodados.ibge.gov.br/api';

async function buscar(caminho) {
  const r = await fetch(API + caminho);
  if (!r.ok) throw new Error(`${caminho}: ${r.status} ${r.statusText}`);
  return r.json();
}

/* Campo com vírgula ou aspas vai entre aspas, como todo CSV. */
const campo = (v) => {
  if (v === null || v === undefined) return '';
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};
const csv = (cabecalho, linhas) =>
  [cabecalho, ...linhas].map(l => l.map(campo).join(',')).join('\n') + '\n';

const serie = (agregado, variavel) => agregado.find(v => v.id === variavel).resultados[0].series;

const municipios = await buscar('/v1/localidades/municipios');
const censo = await buscar('/v3/agregados/4714/periodos/2022/variaveis/93%7C6318?localidades=N6%5Ball%5D');
const pib = await buscar('/v3/agregados/5938/periodos/2021%7C2022%7C2023/variaveis/37?localidades=N6%5Ball%5D');
const pibUf = await buscar('/v3/agregados/5938/periodos/all/variaveis/37?localidades=N3%5Ball%5D');
const estados = await buscar('/v1/localidades/estados');

/*
  A lista de municípios: a UF e a região saem da região imediata, que todo
  município tem; a microrregião, da divisão antiga, que o município novo não
  tem — e fica vazia, como vem.
*/
const linhasMunicipios = municipios
  .map(m => {
    const uf = m['regiao-imediata']['regiao-intermediaria'].UF;
    return [m.id, m.nome, uf.sigla, uf.regiao.nome, m.microrregiao?.nome ?? ''];
  })
  .sort((a, b) => a[0] - b[0]);

/* O Censo escreve o município como "Nome - UF", e é assim que fica. */
const populacao = serie(censo, '93');
const area = new Map(serie(censo, '6318').map(s => [s.localidade.id, s.serie['2022']]));
const linhasCenso = populacao
  .map(s => [Number(s.localidade.id), s.localidade.nome, Number(s.serie['2022']), area.get(s.localidade.id)])
  .sort((a, b) => a[0] - b[0]);

/* O PIB em formato longo: uma linha por município e ano, em mil reais. */
const linhasPib = serie(pib, '37')
  .flatMap(s => Object.entries(s.serie).map(([ano, v]) => [Number(s.localidade.id), Number(ano), Number(v)]))
  .sort((a, b) => a[0] - b[0] || a[1] - b[1]);

await mkdir(destino, { recursive: true });
await writeFile(join(destino, 'municipios.csv'),
  csv(['codigo', 'nome', 'uf', 'regiao', 'microrregiao'], linhasMunicipios));
await writeFile(join(destino, 'censo2022.csv'),
  csv(['codigo', 'municipio', 'populacao', 'area_km2'], linhasCenso));
await writeFile(join(destino, 'pib_municipios.csv'),
  csv(['codigo', 'ano', 'pib_mil_reais'], linhasPib));

/*
  O banco das UFs, para a lição de carregar de uma consulta SQL: as 27 UFs e
  o PIB de cada uma desde 2002. É do mesmo SQLite das outras veredas, pelo
  sql.js, e sai como arquivo: é um banco que a lição abre, e não um texto que
  ela executa.
*/
const require = createRequire(import.meta.url);
const initSqlJs = require('sql.js');
const SQL = await initSqlJs();
const db = new SQL.Database();
db.run(`CREATE TABLE uf (
  codigo INTEGER PRIMARY KEY, sigla TEXT NOT NULL, nome TEXT NOT NULL, regiao TEXT NOT NULL)`);
db.run(`CREATE TABLE pib_uf (
  uf INTEGER NOT NULL REFERENCES uf(codigo), ano INTEGER NOT NULL, pib_mil_reais INTEGER NOT NULL,
  PRIMARY KEY (uf, ano))`);
for (const e of [...estados].sort((a, b) => a.id - b.id)) {
  db.run('INSERT INTO uf VALUES (?, ?, ?, ?)', [e.id, e.sigla, e.nome, e.regiao.nome]);
}
for (const s of serie(pibUf, '37')) {
  for (const [ano, v] of Object.entries(s.serie)) {
    db.run('INSERT INTO pib_uf VALUES (?, ?, ?)', [Number(s.localidade.id), Number(ano), Number(v)]);
  }
}
await writeFile(join(destino, 'ibge.db'), Buffer.from(db.export()));

console.log(`dados do IBGE em ${destino}: ${linhasMunicipios.length} municípios, `
  + `${linhasCenso.length} no Censo, ${linhasPib.length} linhas de PIB`);
