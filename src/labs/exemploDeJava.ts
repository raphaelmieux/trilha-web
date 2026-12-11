import { compilarJava, rodarCompilado } from './javaSimulado';
import { projetoNovo, rodarMaven, rodarJavaNoProjeto, textoDoTerminal, type ProjetoMaven } from './mavenSimulado';
import type { MotorSqlJs } from './sqliteNoNode';
import type { ResultadoDoJdk } from './javaDeVerdade';

/**
 * O que o quadro ao lado do exemplo de Java mostra, e como se confere.
 *
 * ── O programa de um arquivo só ──────────────────────────────────────────
 * O terminal dos dois comandos, um depois do outro: `javac Main.java` e
 * `java Main`. É a lição da vereda inteira: com erro de compilação, o
 * segundo comando nem aparece, porque não há `.class` para a JVM rodar. O
 * rastro da exceção fica com os quadros do programa, e os de dentro do JDK
 * saem, pela decisão do simulador.
 *
 * ── O projeto Maven ──────────────────────────────────────────────────────
 * Os comandos do exemplo, cada um com o que escreveu. O exemplo é um dos dois
 * arquivos do projeto — o `pom.xml` ou o `App.java` —, e o outro é o da
 * cantina, daqui. As linhas de download e de tempo saem, porque mudam de um
 * computador para outro; o resto é o que o Maven de verdade escreve.
 *
 * `exemplosDeJava.test.ts` monta isto do simulador e do JDK e do Maven de
 * verdade, e os dois têm de dar o texto que a lição mostra.
 */

export function terminalDoJava(compilacao: string, rodou: boolean, saida: string): string {
  const linhas = ['$ javac Main.java'];
  if (compilacao) linhas.push(compilacao.replace(/\n$/, ''));
  if (rodou) {
    linhas.push('$ java Main');
    const s = saida.replace(/\n$/, '');
    if (s) linhas.push(s);
  }
  return linhas.join('\n');
}

/** O terminal do exemplo, rodado no simulador. */
export function terminalNoSimulador(codigo: string, entrada: string[] = []): string {
  const c = compilarJava({ 'Main.java': codigo });
  if (c.limite) throw new Error(`O simulador não lê o exemplo: ${c.limite}`);
  if (!c.ok) return terminalDoJava(c.saida, false, '');
  const r = rodarCompilado(c, { entrada });
  return terminalDoJava('', true, r.saida + r.erro);
}

/** O mesmo terminal, montado do que o JDK de verdade escreveu. */
export function terminalDoJdk(r: ResultadoDoJdk, semQuadros: (t: string) => string): string {
  if (r.compilacao) return terminalDoJava(r.compilacao, false, '');
  return terminalDoJava('', true, r.saida + semQuadros(r.erro));
}

/* ── O projeto Maven da cantina ──────────────────────────────────────── */

export const CAMINHO_DO_APP = 'src/main/java/cantina/App.java';

export const DEPENDENCIA_DO_SQLITE_NA_CANTINA = `    <dependency>
      <groupId>org.xerial</groupId>
      <artifactId>sqlite-jdbc</artifactId>
      <version>3.47.1.0</version>
    </dependency>
`;

export const pomDaCantina = (dependencias = DEPENDENCIA_DO_SQLITE_NA_CANTINA) => `<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0">
  <modelVersion>4.0.0</modelVersion>
  <groupId>br.cantina</groupId>
  <artifactId>cantina</artifactId>
  <version>1.0</version>

  <properties>
    <maven.compiler.release>21</maven.compiler.release>
    <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
  </properties>
${dependencias ? `\n  <dependencies>\n${dependencias}  </dependencies>\n` : ''}
  <build>
    <plugins>
      <plugin>
        <groupId>org.codehaus.mojo</groupId>
        <artifactId>exec-maven-plugin</artifactId>
        <version>3.5.0</version>
        <configuration>
          <mainClass>cantina.App</mainClass>
        </configuration>
      </plugin>
    </plugins>
  </build>
</project>
`;

/** O App da cantina que acompanha um exemplo de `pom.xml`: ele usa o banco, para a dependência ter o que fazer. */
export const APP_DA_CANTINA = `package cantina;

import java.sql.*;

public class App {
    public static void main(String[] args) throws SQLException {
        try (Connection c = DriverManager.getConnection("jdbc:sqlite:cantina.db")) {
            Statement s = c.createStatement();
            ResultSet r = s.executeQuery("SELECT sqlite_version() AS v");
            r.next();
            System.out.println("Cantina conectada ao banco.");
        }
    }
}
`;

/** Os arquivos do projeto: o exemplo no lugar dele, e o outro da cantina. */
export function projetoDoExemplo(exemplo: string, arquivo: 'pom.xml' | 'App.java'): Record<string, string> {
  return arquivo === 'pom.xml'
    ? { 'pom.xml': exemplo, [CAMINHO_DO_APP]: APP_DA_CANTINA }
    : { 'pom.xml': pomDaCantina(), [CAMINHO_DO_APP]: exemplo };
}

/** Tira o que muda de um computador para outro, dos dois lados: os downloads e o tempo. */
export function semDownloads(t: string): string {
  const linhas = t.split('\n').filter(l => !/^\[INFO\] Download(ing|ed) from /.test(l) && !/^\[INFO\] (Total time|Finished at):/.test(l));
  /* Sem o tempo, os dois traços que o cercavam ficam colados, e um basta. */
  return linhas.filter((l, i) => !(l === linhas[i - 1] && /^\[INFO\] -{20,}$/.test(l))).join('\n');
}

export function transcreverMaven(comandos: string[], textos: string[]): string {
  return comandos.map((c, i) => {
    const t = semDownloads(textos[i] ?? '').replace(/\n$/, '');
    return t ? `$ ${c}\n${t}` : `$ ${c}`;
  }).join('\n');
}

/** Os comandos do exemplo, um depois do outro, na mesma pasta: o que um compila, o seguinte roda. */
export function mavenNoSimulador(arquivos: Record<string, string>, comandos: string[], sqlite: MotorSqlJs): string[] {
  let projeto: ProjetoMaven = projetoNovo(arquivos);
  return comandos.map(linha => {
    const [prog, ...args] = linha.split(' ');
    const r = prog === 'mvn' ? rodarMaven(projeto, args, { sqlite }) : rodarJavaNoProjeto(projeto, args, { sqlite });
    if (r.limite) throw new Error(`O simulador não faz o comando do exemplo: ${r.limite}`);
    projeto = r.projeto;
    return textoDoTerminal(r.terminal);
  });
}
