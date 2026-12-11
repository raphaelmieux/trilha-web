/**
 * O código com que cada laboratório da CC-BE003 abre.
 *
 * Cada modelo compila — menos o primeiro, que existe para não compilar — e
 * não faz o que a lição pede: a classe tem o esqueleto dos métodos que o
 * programa chama e devolve vazio, o caixa deixa o saldo ficar negativo, o
 * `pom.xml` não traz o driver. A trava de "nenhuma tarefa abre feita", em
 * `metasDaCcBe003.test.ts`, confere isso.
 */

/* ── 1. Do .java à JVM ───────────────────────────────────────────────── */

export const MODELO_JVM = `public class Main {
    public static void main(String[] args) {
        int membros = 48;
        int unidades = 6;
        System.out.println("Bem-vindo ao Clube Pioneiros!")
        System.out.println("Membros por unidade: " + membros / unidades);
    }
}
`;

/* ── 2. Quatro classes que se conhecem ───────────────────────────────── */

export const PROGRAMA_DO_CLUBE = `public class Main {
    public static void main(String[] args) {
        Clube clube = new Clube("Pioneiros");
        Unidade aguia = new Unidade("Águia");
        Unidade falcao = new Unidade("Falcão");
        clube.adicionar(aguia);
        clube.adicionar(falcao);

        Membro ana = new Membro("Ana", 12);
        Membro beto = new Membro("Beto", 13);
        Membro caio = new Membro("Caio", 11);
        Membro duda = new Membro("Duda", 14);
        aguia.adicionar(ana);
        aguia.adicionar(beto);
        falcao.adicionar(caio);
        falcao.adicionar(duda);

        Atividade trilha = new Atividade("Trilha do cerrado");
        trilha.inscrever(ana);
        trilha.inscrever(caio);

        System.out.println(clube.resumo());
        for (Unidade u : clube.getUnidades()) {
            System.out.println(u.resumo());
        }
        System.out.println(trilha.resumo());
    }
}
`;

export const MODELO_MEMBRO = `public class Membro {
    // Cada membro tem um nome e uma idade: escreva os dois campos aqui.

    public Membro(String nome, int idade) {
    }

    public String getNome() {
        return "";
    }

    public int getIdade() {
        return 0;
    }
}
`;

export const MODELO_UNIDADE = `import java.util.ArrayList;
import java.util.List;

public class Unidade {
    // A unidade tem um nome e a lista dos membros dela.

    public Unidade(String nome) {
    }

    public String getNome() {
        return "";
    }

    public void adicionar(Membro membro) {
    }

    public List<Membro> getMembros() {
        return new ArrayList<>();
    }

    // "Unidade Águia: Ana (12), Beto (13)"
    public String resumo() {
        return "";
    }
}
`;

export const MODELO_CLUBE = `import java.util.ArrayList;
import java.util.List;

public class Clube {
    // O clube tem um nome e a lista das unidades dele.

    public Clube(String nome) {
    }

    public void adicionar(Unidade unidade) {
    }

    public List<Unidade> getUnidades() {
        return new ArrayList<>();
    }

    // "Clube Pioneiros: 2 unidades, 4 membros" — os membros de todas as unidades.
    public String resumo() {
        return "";
    }
}
`;

export const MODELO_ATIVIDADE = `public class Atividade {
    // A atividade tem um nome e a lista de quem se inscreveu.

    public Atividade(String nome) {
    }

    public void inscrever(Membro membro) {
    }

    // "Trilha do cerrado: 2 inscritos — Ana, Caio"
    public String resumo() {
        return "";
    }
}
`;

/* ── 3. O caixa que não fica negativo ────────────────────────────────── */

export const MODELO_CAIXA = `public class CaixaDaUnidade {
    public String unidade;
    public double saldo;

    public CaixaDaUnidade(String unidade) {
        this.unidade = unidade;
    }
}
`;

export const MODELO_PROGRAMA_DO_CAIXA = `public class Main {
    public static void main(String[] args) {
        CaixaDaUnidade caixa = new CaixaDaUnidade("Águia");
        caixa.saldo = caixa.saldo + 50;   // a cota da semana
        caixa.saldo = caixa.saldo - 80;   // o lanche do acampamento
        System.out.println("Saldo da " + caixa.unidade + ": " + caixa.saldo);
    }
}
`;

/* ── 4. Herança: o desbravador e o conselheiro são membros ───────────── */

export const MEMBRO_DA_HERANCA = `public class Membro {
    private final String nome;
    private final int idade;

    public Membro(String nome, int idade) {
        this.nome = nome;
        this.idade = idade;
    }

    public String getNome() {
        return nome;
    }

    public int getIdade() {
        return idade;
    }

    public String descricao() {
        return nome + ", " + idade + " anos";
    }
}
`;

export const PROGRAMA_DA_HERANCA = `import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Membro> membros = List.of(
            new Desbravador("Ana", 12, "Amigo"),
            new Desbravador("Beto", 13, "Companheiro"),
            new Conselheiro("Tia Rute", 34, "Águia"),
            new Membro("Visitante", 11));
        for (Membro m : membros) {
            System.out.println(m.descricao());
        }
    }
}
`;

export const MODELO_DESBRAVADOR = `// O desbravador é um membro que tem uma classe: Amigo, Companheiro, Pesquisador...
public class Desbravador {
}
`;

export const MODELO_CONSELHEIRO = `// O conselheiro é um membro que cuida de uma unidade.
public class Conselheiro {
}
`;

/* ── 5. Interface: tudo o que rende pontos ───────────────────────────── */

export const PROGRAMA_DOS_PONTOS = `import java.util.List;

public class Main {
    static int total(List<Pontuavel> feitos) {
        int soma = 0;
        for (Pontuavel p : feitos) {
            soma += p.pontos();
        }
        return soma;
    }

    public static void main(String[] args) {
        List<Pontuavel> feitos = List.of(
            new Especialidade("Nós e Amarras"),
            new Acampamento("Campori", 4),
            new Servico("Mutirão do córrego", 3));
        for (Pontuavel p : feitos) {
            System.out.println(p.descricao() + ": " + p.pontos() + " pontos");
        }
        System.out.println("Total: " + total(feitos) + " pontos");
    }
}
`;

export const MODELO_PONTUAVEL = `// O que tudo que rende pontos sabe responder: quantos pontos e qual a descrição.
public interface Pontuavel {
}
`;

export const MODELO_ESPECIALIDADE = `// Uma especialidade concluída vale 10 pontos.
public class Especialidade {
    private final String nome;

    public Especialidade(String nome) {
        this.nome = nome;
    }
}
`;

export const MODELO_ACAMPAMENTO = `// Um acampamento vale 5 pontos por dia.
public class Acampamento {
    private final String nome;
    private final int dias;

    public Acampamento(String nome, int dias) {
        this.nome = nome;
        this.dias = dias;
    }
}
`;

export const MODELO_SERVICO = `// Um serviço à comunidade vale 2 pontos por hora.
public class Servico {
    private final String nome;
    private final int horas;

    public Servico(String nome, int horas) {
        this.nome = nome;
        this.horas = horas;
    }
}
`;

/* ── 6. Exceções: a recusa que o compilador cobra e a que ele não cobra ─ */

export const MODELO_PROGRAMA_DA_INSCRICAO = `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        System.out.println("Nome:");
        String nome = in.nextLine();
        System.out.println("Idade:");
        int idade = Integer.parseInt(in.nextLine());
        Inscricao.inscrever(nome, idade);
        System.out.println(nome + " está inscrito no acampamento.");
    }
}
`;

export const MODELO_INSCRICAO = `public class Inscricao {
    // O acampamento é para quem tem de 10 a 15 anos.
    public static void inscrever(String nome, int idade) {
    }
}
`;

export const MODELO_EXCECAO_DA_INSCRICAO = `// A recusa da inscrição: uma exceção verificada, que estende Exception.
`;

/* ── 7. Maven: o driver que vem pelo pom.xml ─────────────────────────── */

export const pomDoClube = (dependencias = '') => `<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0">
  <modelVersion>4.0.0</modelVersion>
  <groupId>br.clube</groupId>
  <artifactId>clube</artifactId>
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
          <mainClass>clube.App</mainClass>
        </configuration>
      </plugin>
    </plugins>
  </build>
</project>
`;

export const DEPENDENCIA_DO_SQLITE = `    <dependency>
      <groupId>org.xerial</groupId>
      <artifactId>sqlite-jdbc</artifactId>
      <version>3.47.1.0</version>
    </dependency>
`;

export const APP_DAS_UNIDADES = `package clube;

import java.sql.*;

public class App {
    public static void main(String[] args) throws SQLException {
        try (Connection c = DriverManager.getConnection("jdbc:sqlite:clube.db")) {
            Statement s = c.createStatement();
            s.execute("CREATE TABLE IF NOT EXISTS unidade (nome TEXT PRIMARY KEY)");
            s.execute("INSERT OR IGNORE INTO unidade VALUES ('Águia'), ('Falcão'), ('Tucano')");
            ResultSet r = s.executeQuery("SELECT nome FROM unidade ORDER BY nome");
            while (r.next()) {
                System.out.println("Unidade " + r.getString("nome"));
            }
        }
    }
}
`;

/* ── 8. O app do clube, com banco ────────────────────────────────────── */

export const MEMBRO_DO_APP = `package clube;

public class Membro {
    private final String nome;
    private final int idade;

    public Membro(String nome, int idade) {
        this.nome = nome;
        this.idade = idade;
    }

    public String getNome() {
        return nome;
    }

    public int getIdade() {
        return idade;
    }

    @Override
    public String toString() {
        return nome + " (" + idade + ")";
    }
}
`;

export const APP_DO_CLUBE = `package clube;

import java.sql.SQLException;
import java.util.Scanner;

public class App {
    public static void main(String[] args) throws SQLException {
        MembroDao dao = new MembroDao("jdbc:sqlite:clube.db");
        dao.criarTabela();
        Scanner in = new Scanner(System.in);
        while (in.hasNextLine()) {
            String linha = in.nextLine().trim();
            if (linha.isEmpty()) continue;
            String[] partes = linha.split(";");
            dao.inserir(new Membro(partes[0], Integer.parseInt(partes[1])));
        }
        for (Membro m : dao.listar()) {
            System.out.println(m);
        }
    }
}
`;

export const MODELO_DAO = `package clube;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class MembroDao {
    private final String url;

    public MembroDao(String url) {
        this.url = url;
    }

    // Cria a tabela membro (id, nome, idade), se ela ainda não existir.
    public void criarTabela() throws SQLException {
    }

    // Grava um membro: o nome e a idade vão como parâmetros do comando.
    public void inserir(Membro membro) throws SQLException {
    }

    // Devolve todos os membros, na ordem em que entraram.
    public List<Membro> listar() throws SQLException {
        return new ArrayList<>();
    }
}
`;
