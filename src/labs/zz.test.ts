import { it } from 'vitest';
import { readFileSync } from 'node:fs';
import { carregarPyodideDaAnalise } from './pyodideDeTeste';
import { NUCLEO_DO_CADERNO, rodarCelula, gravarArquivos } from './nucleoDoCaderno';
it('x', async () => {
  const py = await carregarPyodideDaAnalise();
  py.runPython(NUCLEO_DO_CADERNO);
  const d = 'public/assets/dados/ibge/';
  py.runPython(gravarArquivos({
    'municipios.csv': readFileSync(d + 'municipios.csv', 'utf8'),
    'censo2022.csv': readFileSync(d + 'censo2022.csv', 'utf8'),
    'pib_municipios.csv': readFileSync(d + 'pib_municipios.csv', 'utf8'),
    'ibge.db': { base64: readFileSync(d + 'ibge.db').toString('base64') },
  }));
  const r = (c: string) => { const o = JSON.parse(py.runPython(rodarCelula(c)) as string); for (const s of o.saidas) console.log(s.tipo === 'tabela' ? JSON.stringify(s.tabela.corpo.slice(0,3)) + ' ' + s.tabela.forma : (s.texto ?? s.traceback ?? '')); };
  r(`import pandas as pd, sqlite3
m = pd.read_csv("municipios.csv"); c = pd.read_csv("censo2022.csv"); p = pd.read_csv("pib_municipios.csv")
print(m.shape, c.shape, p.shape); print(m.dtypes); print(c.dtypes); print(m.isna().sum())`);
  r(`print(pd.read_sql_query("SELECT u.sigla, u.regiao, p.pib_mil_reais FROM pib_uf p JOIN uf u ON u.codigo = p.uf WHERE p.ano = 2023 ORDER BY p.pib_mil_reais DESC", sqlite3.connect("ibge.db")).head())`);
  r(`b = m.merge(c, on="codigo", how="left"); print(b.shape, b.isna().sum().to_dict())
print(len(m.merge(c, left_on="nome", right_on="municipio")))
go = b[b["uf"]=="GO"].sort_values("populacao", ascending=False)[["nome","populacao"]]; print(len(go)); print(go.head(3))
print(b.groupby("regiao")["populacao"].agg(["sum","mean","median","count"]))
b["densidade"]=b["populacao"]/b["area_km2"]; print(b.sort_values("populacao").tail(3)[["nome","uf","populacao"]]); print(b["populacao"].describe())
q1,q3=b["populacao"].quantile([.25,.75]); print(q1,q3,(b["populacao"]>q3+1.5*(q3-q1)).sum())
p22=p[p["ano"]==2022]; x=b.merge(p22,on="codigo"); x["pib_pc"]=x["pib_mil_reais"]*1000/x["populacao"]; print(x.groupby("regiao")["pib_pc"].median()); print(x[["populacao","pib_pc"]].corr(method="spearman"))
print(m["nome"].duplicated().sum(), m["codigo"].duplicated().sum())
print(len(b[b["regiao"]=="Centro-Oeste"]), b[b["uf"]=="DF"][["nome","populacao"]])`);
}, 300000);
