import { describe, it, expect, beforeAll } from 'vitest';
import initSqlJs from 'sql.js';
import type { MotorSqlJs } from './sqliteNoNode';
import * as R from './referenciasDaCcBe003';
import {
  OUTRO_PROGRAMA_DO_CLUBE, OUTRO_PROGRAMA_DA_HERANCA, OUTRO_PROGRAMA_DOS_PONTOS, TESTE_DO_CAIXA, TESTE_DA_INSCRICAO,
  TESTE_DO_DAO, rodar, rodarProjeto,
} from './metasDaCcBe003';
import { javaDisponivel, rodarNoJdk } from './javaDeVerdade';
import { mavenDisponivel, rodarNoMaven, normalizar } from './mavenDeVerdade';

/*
  O que as tarefas da CC-BE003 esperam, conferido no Java de verdade.

  As tarefas comparam a saída dos programas com um texto escrito no código.
  Se o simulador e o JDK discordassem nesse texto, a lição aprovaria um
  programa que no computador do clube escreve outra coisa. Aqui rodam, nos
  dois, as soluções de referência, os programas da variante e os testes
  escondidos que a conferência usa.
*/

let SQL: MotorSqlJs;
beforeAll(async () => { SQL = (await initSqlJs()) as unknown as MotorSqlJs; });

const soJava = (p: Record<string, string>) => Object.fromEntries(Object.entries(p).filter(([n]) => n.endsWith('.java')));

interface CasoDeConsole { nome: string; arquivos: Record<string, string>; principal?: string; entrada?: string[] }

const CONSOLE: CasoDeConsole[] = [
  { nome: 'jvm', arquivos: R.REF_JVM },
  { nome: 'classes', arquivos: R.REF_CLASSES },
  { nome: 'classes, variante', arquivos: { ...R.REF_CLASSES, 'Main.java': OUTRO_PROGRAMA_DO_CLUBE } },
  { nome: 'encapsulamento', arquivos: R.REF_ENCAPSULAMENTO },
  { nome: 'encapsulamento, teste do caixa', arquivos: { 'CaixaDaUnidade.java': R.REF_ENCAPSULAMENTO['CaixaDaUnidade.java'], 'TesteDoCaixa.java': TESTE_DO_CAIXA }, principal: 'TesteDoCaixa' },
  { nome: 'herança', arquivos: R.REF_HERANCA },
  { nome: 'herança, variante', arquivos: { ...R.REF_HERANCA, 'Main.java': OUTRO_PROGRAMA_DA_HERANCA } },
  { nome: 'interfaces', arquivos: R.REF_INTERFACES },
  { nome: 'interfaces, variante', arquivos: { ...R.REF_INTERFACES, 'Main.java': OUTRO_PROGRAMA_DOS_PONTOS } },
  { nome: 'exceções, inscrito', arquivos: R.REF_EXCECOES, entrada: ['Ana', '12'] },
  { nome: 'exceções, recusado', arquivos: R.REF_EXCECOES, entrada: ['Bia', '8'] },
  { nome: 'exceções, idade por extenso', arquivos: R.REF_EXCECOES, entrada: ['Caio', 'doze'] },
  { nome: 'exceções, teste da inscrição', arquivos: { ...R.REF_EXCECOES, 'Main.java': R.REF_EXCECOES['Main.java'], 'TesteDaInscricao.java': TESTE_DA_INSCRICAO }, principal: 'TesteDaInscricao' },
];

const PROJETOS = [
  { nome: 'maven', arquivos: R.REF_MAVEN, entradas: [[]] },
  { nome: 'app, duas execuções', arquivos: R.REF_APP, entradas: [['Ana;12', 'Beto;13'], ['Caio;11']] },
  {
    nome: 'app, teste do DAO',
    arquivos: { ...R.REF_APP, 'src/main/java/clube/TesteDoDao.java': TESTE_DO_DAO, 'pom.xml': R.REF_APP['pom.xml'].replace('<mainClass>clube.App</mainClass>', '<mainClass>clube.TesteDoDao</mainClass>') },
    entradas: [[]],
  },
];

describe.runIf(javaDisponivel())('as referências da CC-BE003 no JDK de verdade', () => {
  const reais = rodarNoJdk(CONSOLE.map(c => ({ arquivos: soJava(c.arquivos), entrada: c.entrada, principal: c.principal ?? 'Main' })));
  it.each(CONSOLE.map((c, i) => [c.nome, c, i] as const))('%s', (_n, c, i) => {
    const sim = rodar(c.arquivos, c.entrada ?? [], c.principal ?? 'Main');
    expect(reais[i].compilacao).toBe('');
    expect(sim.compilacao.saida).toBe('');
    expect(sim.saida).toBe(reais[i].saida);
    expect(sim.codigo).toBe(reais[i].codigo);
  }, 180000);
});

describe.runIf(javaDisponivel() && mavenDisponivel())('os projetos Maven da CC-BE003 no Maven de verdade', () => {
  it.each(PROJETOS.map(p => [p.nome, p] as const))('%s', async (_n, p) => {
    const real = await rodarNoMaven(p.entradas.map((e, i) => ({ ...(i === 0 ? { arquivos: p.arquivos } : {}), comando: ['mvn', '-q', 'compile', 'exec:java'], entrada: e })));
    const sim = rodarProjeto(p.arquivos, p.entradas, SQL);
    sim.forEach((s, i) => {
      expect(normalizar(s.texto), `execução ${i}`).toBe(real[i].texto);
      expect(s.codigo, `execução ${i}`).toBe(real[i].codigo);
    });
  }, 600000);
});
