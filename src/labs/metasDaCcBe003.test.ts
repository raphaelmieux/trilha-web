import { describe, it, expect, beforeAll } from 'vitest';
import initSqlJs from 'sql.js';
import type { MotorSqlJs } from './sqliteNoNode';
import { LICOES_DA_CC_BE003, type LicaoDaCcBe003, type ContextoDoJava } from './metasDaCcBe003';
import { interpretarJava, estadoInicial, type ExecucaoDoJava, type EstadoDoJava } from './terminalDoJava';
import * as R from './referenciasDaCcBe003';
import { MODELO_CAIXA, MODELO_PROGRAMA_DA_INSCRICAO, pomDoClube } from './modelosDaCcBe003';

/*
  As tarefas da CC-BE003, conferidas como o laboratório as confere.

  Cada lição é levada pelo terminal, como a pessoa levaria: os comandos
  passam por `interpretarJava`, que é o mesmo que a tela chama, e o registro
  de execuções que sai dali é o que as tarefas leem. Três coisas se cobram:
  nenhuma tarefa abre feita; a solução de referência, com os gestos da lição,
  fecha todas; e o caminho errado que a lição existe para mostrar não fecha.
*/

let SQL: MotorSqlJs;
beforeAll(async () => { SQL = (await initSqlJs()) as unknown as MotorSqlJs; });

interface Passo { arquivos?: Record<string, string>; comando?: string; entrada?: string }

function levar(licao: LicaoDaCcBe003, passos: Passo[]): ContextoDoJava {
  const d = LICOES_DA_CC_BE003[licao];
  let arquivos = { ...d.arquivos };
  let estado: EstadoDoJava = estadoInicial(arquivos);
  const execucoes: ExecucaoDoJava[] = [];
  for (const p of passos) {
    if (p.arquivos) arquivos = { ...arquivos, ...p.arquivos };
    if (!p.comando) continue;
    const r = interpretarJava(p.comando, {
      modo: d.modo, arquivos, estado, sqlite: SQL, entrada: (p.entrada ?? d.entrada ?? '').split('\n'), limiteDePassos: 400_000,
    });
    estado = r.estado;
    if (r.execucao) execucoes.push(r.execucao);
  }
  return { arquivos, execucoes, sqlite: SQL };
}

const abertas = (licao: LicaoDaCcBe003, ctx: ContextoDoJava) => LICOES_DA_CC_BE003[licao].metas.filter(m => !m.feita(ctx)).map(m => m.id);
const feita = (licao: LicaoDaCcBe003, id: string, ctx: ContextoDoJava) => LICOES_DA_CC_BE003[licao].metas.find(m => m.id === id)!.feita(ctx);

const CAMINHOS: Record<LicaoDaCcBe003, Passo[]> = {
  jvm: [
    { comando: 'javac Main.java' },
    { arquivos: R.REF_JVM, comando: 'javac Main.java' },
    { comando: 'java Main' },
    { arquivos: { 'Main.java': R.REF_JVM['Main.java'].replace('Pioneiros', 'Estrela do Sul') }, comando: 'java Main' },
    { comando: 'javac Main.java' },
    { comando: 'java Main' },
  ],
  classes: [{ arquivos: R.REF_CLASSES, comando: 'javac Main.java' }, { comando: 'java Main' }],
  encapsulamento: [
    { arquivos: { 'CaixaDaUnidade.java': MODELO_CAIXA.replace(/public (String|double)/g, 'private $1') }, comando: 'javac Main.java' },
    { arquivos: R.REF_ENCAPSULAMENTO, comando: 'javac Main.java' },
    { comando: 'java Main' },
  ],
  heranca: [{ arquivos: R.REF_HERANCA, comando: 'javac Main.java' }, { comando: 'java Main' }],
  interfaces: [{ arquivos: R.REF_INTERFACES, comando: 'javac Main.java' }, { comando: 'java Main' }],
  excecoes: [
    { comando: 'javac Main.java' },
    { comando: 'java Main', entrada: 'Caio\ndoze' },
    { arquivos: { 'Inscricao.java': R.REF_EXCECOES['Inscricao.java'], 'InscricaoRecusadaException.java': R.REF_EXCECOES['InscricaoRecusadaException.java'] }, comando: 'javac Main.java' },
    { arquivos: R.REF_EXCECOES, comando: 'javac Main.java' },
    { comando: 'java Main', entrada: 'Bia\n8' },
  ],
  maven: [
    { comando: 'mvn compile exec:java' },
    { arquivos: R.REF_MAVEN, comando: 'mvn dependency:tree' },
    { comando: 'mvn compile exec:java' },
    { comando: 'mvn package' },
  ],
  app: [
    { arquivos: R.REF_APP, comando: 'mvn compile exec:java', entrada: 'Ana;12\nBeto;13' },
    { comando: 'mvn compile exec:java', entrada: 'Caio;11' },
  ],
};

describe('as tarefas da CC-BE003', () => {
  it.each(Object.keys(LICOES_DA_CC_BE003) as LicaoDaCcBe003[])('%s: nenhuma tarefa abre feita', licao => {
    const ctx = levar(licao, []);
    expect(abertas(licao, ctx)).toEqual(LICOES_DA_CC_BE003[licao].metas.map(m => m.id));
  });

  it.each(Object.keys(LICOES_DA_CC_BE003) as LicaoDaCcBe003[])('%s: a referência, com os gestos da lição, fecha todas', licao => {
    expect(abertas(licao, levar(licao, CAMINHOS[licao]))).toEqual([]);
  });

  it('jvm: rodar o .class de antes só vale quando o código mudou depois do javac', () => {
    const ctx = levar('jvm', [{ arquivos: R.REF_JVM, comando: 'javac Main.java' }, { comando: 'java Main' }, { comando: 'java Main' }]);
    expect(feita('jvm', 'classe-antiga', ctx)).toBe(false);
    expect(feita('jvm', 'rodou', ctx)).toBe(true);
  });

  it('jvm: java Main sem javac não acha a classe', () => {
    const ctx = levar('jvm', [{ arquivos: R.REF_JVM, comando: 'java Main' }]);
    expect(ctx.execucoes[0].saida).toContain('Não foi possível localizar nem carregar a classe principal Main');
    expect(feita('jvm', 'rodou', ctx)).toBe(false);
  });

  it('classes: o resumo escrito à mão acerta o clube da lição e erra o da variante', () => {
    const fixo = R.REF_CLASSES['Clube.java'].replace(/public String resumo\(\) \{[\s\S]*?\n {4}\}/, 'public String resumo() {\n        return "Clube Pioneiros: 2 unidades, 4 membros";\n    }');
    expect(fixo).not.toBe(R.REF_CLASSES['Clube.java']);
    const ctx = levar('classes', [{ arquivos: { ...R.REF_CLASSES, 'Clube.java': fixo } }]);
    expect(feita('classes', 'resumo-do-clube', ctx)).toBe(false);
  });

  it('encapsulamento: fechar os campos sem impedir o saldo negativo não basta', () => {
    const solto = R.REF_ENCAPSULAMENTO['CaixaDaUnidade.java'].replace('if (valor > saldo) throw new IllegalStateException("Saldo insuficiente.");', '');
    const ctx = levar('encapsulamento', [{ arquivos: { ...R.REF_ENCAPSULAMENTO, 'CaixaDaUnidade.java': solto } }]);
    expect(feita('encapsulamento', 'privados', ctx)).toBe(true);
    expect(feita('encapsulamento', 'metodos', ctx)).toBe(false);
  });

  it('herança: reescrever a descrição inteira em vez de aproveitar a da mãe não fecha a sobrescrita', () => {
    const copia = R.REF_HERANCA['Desbravador.java'].replace('super.descricao()', 'getNome() + ", " + getIdade() + " anos"');
    const ctx = levar('heranca', [{ arquivos: { ...R.REF_HERANCA, 'Desbravador.java': copia } }]);
    expect(feita('heranca', 'saida', ctx)).toBe(true);
    expect(feita('heranca', 'sobrescreve', ctx)).toBe(false);
  });

  it('exceções: a recusa que estende RuntimeException não é a verificada', () => {
    const errada = R.REF_EXCECOES['InscricaoRecusadaException.java'].replace('extends Exception', 'extends RuntimeException');
    const ctx = levar('excecoes', [{ arquivos: { ...R.REF_EXCECOES, 'InscricaoRecusadaException.java': errada } }]);
    expect(feita('excecoes', 'verificada', ctx)).toBe(false);
  });

  it('exceções: tratar só a recusa deixa a idade por extenso derrubar o programa', () => {
    const main = R.REF_EXCECOES['Main.java'].replace(/\s*\} catch \(NumberFormatException e\) \{\n\s*System\.out\.println\("Idade inválida: " \+ texto\);/, '');
    expect(main).not.toBe(R.REF_EXCECOES['Main.java']);
    const ctx = levar('excecoes', [{ arquivos: { ...R.REF_EXCECOES, 'Main.java': main } }]);
    expect(feita('excecoes', 'trata', ctx)).toBe(false);
    expect(MODELO_PROGRAMA_DA_INSCRICAO).toContain('Integer.parseInt');
  });

  it('maven: a versão sem o último número não é a dependência', () => {
    const ctx = levar('maven', [{ arquivos: { 'pom.xml': R.REF_MAVEN['pom.xml'].replace('3.47.1.0', '3.47.1') }, comando: 'mvn compile exec:java' }]);
    expect(feita('maven', 'dependencia', ctx)).toBe(false);
    expect(ctx.execucoes[0].saida).toContain('Could not find artifact org.xerial:sqlite-jdbc:jar:3.47.1');
  });

  it('maven: o pom do modelo não traz dependência nenhuma', () => {
    expect(LICOES_DA_CC_BE003.maven.arquivos['pom.xml']).toBe(pomDoClube());
  });

  it('app: o nome colado no SQL quebra no apóstrofo e não fecha o DAO', () => {
    const colado = R.REF_APP['src/main/java/clube/MembroDao.java'].replace(
      /try \(Connection c = DriverManager\.getConnection\(url\);\n\s*PreparedStatement p = c\.prepareStatement\("INSERT INTO membro \(nome, idade\) VALUES \(\?, \?\)"\)\) \{\n\s*p\.setString\(1, membro\.getNome\(\)\);\n\s*p\.setInt\(2, membro\.getIdade\(\)\);\n\s*p\.executeUpdate\(\);/,
      'try (Connection c = DriverManager.getConnection(url);\n             Statement s = c.createStatement()) {\n            s.executeUpdate("INSERT INTO membro (nome, idade) VALUES (\'" + membro.getNome() + "\', " + membro.getIdade() + ")");',
    );
    expect(colado).not.toBe(R.REF_APP['src/main/java/clube/MembroDao.java']);
    const ctx = levar('app', [{ arquivos: { ...R.REF_APP, 'src/main/java/clube/MembroDao.java': colado } }]);
    expect(feita('app', 'preparado', ctx)).toBe(false);
    expect(feita('app', 'dao', ctx)).toBe(false);
  });

  it('app: rodar uma vez só não mostra o banco guardando', () => {
    const ctx = levar('app', [{ arquivos: R.REF_APP, comando: 'mvn compile exec:java', entrada: 'Ana;12\nBeto;13' }]);
    expect(feita('app', 'persiste', ctx)).toBe(false);
  });
});
