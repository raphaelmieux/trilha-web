import { SAIDAS_DO_CLUBE, SAIDAS_DA_VARIANTE, type SaidaInicial, type EtapaDoServico } from './projetoDeServidor';
import { VERSAO_DO_JAVALIN, VERSAO_DO_JACKSON, VERSAO_DO_SLF4J, VERSAO_DO_JUNIT } from './bibliotecasJavalin';
import { VERSAO_DO_SQLITE_JDBC } from './mavenSimulado';

/**
 * A API das saídas do clube, em Java, etapa por etapa — a mesma API que
 * `saidasApiNode.ts` e `saidasApiCsharp.ts` escrevem, com as mesmas rotas, os
 * mesmos códigos e os mesmos nomes de campo, porque as tarefas são escritas
 * uma vez e conferidas pelo que a API responde.
 *
 * O jeito é o do Java que a CC-BE003 ensinou, com o Javalin por cima: um
 * projeto Maven, os registros (`record`) para os dados, o repositório atrás
 * de uma interface — a memória vira banco trocando uma linha do `main`, e
 * não as rotas —, o JDBC com o sqlite-jdbc, a chave numa variável de
 * ambiente lida pelo `System.getenv`, e o JUnit em `src/test/java`.
 *
 * ── O corpo vira árvore, e não registro, a partir da entrada ─────────────
 * Lido para um registro, o Jackson converte o `"10"` em 10 sem ninguém pedir,
 * e a validação do registro já montado não tem como recusar o número escrito
 * como texto. Lido como `JsonNode`, nada se converte, e `isInt()` diz a
 * verdade. É a mesma armadilha do C#, onde quem desliga a conversão é o
 * `JsonNumberHandling.Strict`.
 */

const ORDEM: EtapaDoServico[] = ['comeco', 'rotas', 'entrada', 'banco', 'acesso', 'falha', 'testes'];
const ja = (etapa: EtapaDoServico, desde: EtapaDoServico) => ORDEM.indexOf(etapa) >= ORDEM.indexOf(desde);

const FONTES = 'src/main/java/clube';
export const PROGRAMA_JAVA = `${FONTES}/App.java`;
export const ARQUIVO_DOS_DADOS_JAVA = `${FONTES}/Dados.java`;
export const TESTE_JAVA = 'src/test/java/clube/ValidarTest.java';

const aspas = (s: string) => `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;

const dependencia = (g: string, a: string, v: string, escopo?: string) =>
  `    <dependency>\n      <groupId>${g}</groupId>\n      <artifactId>${a}</artifactId>\n      <version>${v}</version>\n${escopo ? `      <scope>${escopo}</scope>\n` : ''}    </dependency>\n`;

function pom(etapa: EtapaDoServico): string {
  let deps = dependencia('io.javalin', 'javalin', VERSAO_DO_JAVALIN)
    + dependencia('org.slf4j', 'slf4j-simple', VERSAO_DO_SLF4J)
    + dependencia('com.fasterxml.jackson.core', 'jackson-databind', VERSAO_DO_JACKSON);
  if (ja(etapa, 'banco')) deps += dependencia('org.xerial', 'sqlite-jdbc', VERSAO_DO_SQLITE_JDBC);
  if (ja(etapa, 'testes')) deps += dependencia('org.junit.jupiter', 'junit-jupiter', VERSAO_DO_JUNIT, 'test');
  return `<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0">
  <modelVersion>4.0.0</modelVersion>
  <groupId>clube</groupId>
  <artifactId>saidas</artifactId>
  <version>1.0</version>
  <properties>
    <maven.compiler.release>21</maven.compiler.release>
    <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
  </properties>
  <dependencies>
${deps}  </dependencies>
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
}

/** Os dados do clube: só de leitura, porque a conferência os troca pelos da variante. */
export function dadosEmJava(saidas: SaidaInicial[]): string {
  const linhas = saidas.map(s => `            new Saida(${s.id}, ${aspas(s.titulo)}, ${aspas(s.data)}, ${s.vagas})`);
  return `package clube;

import java.util.List;

// As saídas que o clube já tem marcadas quando a API sobe pela primeira vez.
public class Dados {
    public static List<Saida> saidas() {
        return List.of(
${linhas.join(',\n')}
        );
    }
}
`;
}

function saida(etapa: EtapaDoServico): string {
  if (!ja(etapa, 'falha')) {
    return `package clube;

// Uma saída do clube. O Jackson escreve os componentes na ordem em que estão aqui.
public record Saida(int id, String titulo, String data, int vagas) {}
`;
  }
  return `package clube;

// Uma saída do clube. O Jackson escreve os componentes na ordem em que estão aqui.
public record Saida(int id, String titulo, String data, int vagas, String feriado) {
    // As saídas de antes do feriado chegam sem ele: é por este construtor que o
    // Dados.java, que não sabe do feriado, continua compilando.
    public Saida(int id, String titulo, String data, int vagas) {
        this(id, titulo, data, vagas, null);
    }
}
`;
}

const INSCRICAO = `package clube;

public record Inscricao(int id, int saidaId, String nome) {}
`;

/** O que chega no corpo antes da lição de entrada: o Jackson monta o registro sozinho. */
const PEDIDOS = `package clube;

// O que chega no corpo do pedido, montado pelo Jackson.
public record SaidaPedido(String titulo, String data, Integer vagas) {}
`;
const PEDIDO_DE_INSCRICAO = `package clube;

public record InscricaoPedido(String nome) {}
`;

function repositorio(etapa: EtapaDoServico): string {
  const feriado = ja(etapa, 'falha') ? ', String feriado' : '';
  return `package clube;

import java.sql.SQLException;
import java.util.List;

// O que as rotas pedem a quem guarda as saídas. A memória e o banco respondem
// às mesmas perguntas: trocar um pelo outro é trocar uma linha do main, e as
// rotas não mudam. O banco pode lançar SQLException; a memória, nunca.
public interface Repositorio {
    List<Saida> listar() throws SQLException;
    Saida buscar(int id) throws SQLException;
    Saida criar(String titulo, String data, int vagas${feriado}) throws SQLException;
    Saida atualizar(int id, String titulo, String data, int vagas${feriado}) throws SQLException;
    boolean apagar(int id) throws SQLException;
    List<Inscricao> inscritos(int saidaId) throws SQLException;
    Inscricao inscrever(int saidaId, String nome) throws SQLException;
}
`;
}

function memoria(etapa: EtapaDoServico): string {
  const f = ja(etapa, 'falha');
  const feriadoParam = f ? ', String feriado' : '';
  const feriadoArg = f ? ', feriado' : '';
  return `package clube;

import java.util.ArrayList;
import java.util.List;

// Por enquanto as saídas moram na memória: parar o servidor apaga o que mudou.
public class Memoria implements Repositorio {
    private final List<Saida> saidas = new ArrayList<>(Dados.saidas());
    private final List<Inscricao> inscricoes = new ArrayList<>();

    public List<Saida> listar() {
        List<Saida> lista = new ArrayList<>(saidas);
        lista.sort((a, b) -> a.data().equals(b.data()) ? Integer.compare(a.id(), b.id()) : a.data().compareTo(b.data()));
        return lista;
    }

    public Saida buscar(int id) {
        for (Saida s : saidas) if (s.id() == id) return s;
        return null;
    }

    public Saida criar(String titulo, String data, int vagas${feriadoParam}) {
        int id = 1;
        for (Saida s : saidas) if (s.id() >= id) id = s.id() + 1;
        Saida nova = new Saida(id, titulo, data, vagas${feriadoArg});
        saidas.add(nova);
        return nova;
    }

    public Saida atualizar(int id, String titulo, String data, int vagas${feriadoParam}) {
        for (int i = 0; i < saidas.size(); i++) {
            if (saidas.get(i).id() == id) {
                Saida nova = new Saida(id, titulo, data, vagas${feriadoArg});
                saidas.set(i, nova);
                return nova;
            }
        }
        return null;
    }

    public boolean apagar(int id) {
        return saidas.removeIf(s -> s.id() == id);
    }

    public List<Inscricao> inscritos(int saidaId) {
        List<Inscricao> lista = new ArrayList<>();
        for (Inscricao i : inscricoes) if (i.saidaId() == saidaId) lista.add(i);
        return lista;
    }

    public Inscricao inscrever(int saidaId, String nome) {
        Inscricao nova = new Inscricao(inscricoes.size() + 1, saidaId, nome);
        inscricoes.add(nova);
        return nova;
    }
}
`;
}

function banco(etapa: EtapaDoServico): string {
  const f = ja(etapa, 'falha');
  const coluna = f ? ', feriado TEXT' : '';
  const feriadoParam = f ? ', String feriado' : '';
  const feriadoArg = f ? ', feriado' : '';
  const ler = f ? ', rs.getString("feriado")' : '';
  const insCols = f ? 'titulo, data, vagas, feriado' : 'titulo, data, vagas';
  const insVals = f ? '?, ?, ?, ?' : '?, ?, ?';
  const insFeriado = f ? '\n            ps.setString(4, feriado);' : '';
  const set = f ? 'titulo = ?, data = ?, vagas = ?, feriado = ?' : 'titulo = ?, data = ?, vagas = ?';
  const setFeriado = f ? '\n            ps.setString(4, feriado);\n            ps.setInt(5, id);' : '\n            ps.setInt(4, id);';
  const iniciais = f ? 's.titulo(), s.data(), s.vagas(), s.feriado()' : 's.titulo(), s.data(), s.vagas()';
  return `package clube;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

// O banco mora no arquivo saidas.db: parar e subir de novo não apaga nada.
public class Banco implements Repositorio {
    private static final String URL = "jdbc:sqlite:saidas.db";

    // Cria as tabelas na primeira subida, e põe as saídas iniciais só quando
    // a tabela está vazia: subir de novo não as duplica.
    public Banco() throws SQLException {
        int total;
        try (Connection c = DriverManager.getConnection(URL); Statement st = c.createStatement()) {
            st.executeUpdate("CREATE TABLE IF NOT EXISTS saidas (id INTEGER PRIMARY KEY AUTOINCREMENT, titulo TEXT NOT NULL, data TEXT NOT NULL, vagas INTEGER NOT NULL${coluna})");
            st.executeUpdate("CREATE TABLE IF NOT EXISTS inscricoes (id INTEGER PRIMARY KEY AUTOINCREMENT, saida_id INTEGER NOT NULL, nome TEXT NOT NULL)");
            try (ResultSet rs = st.executeQuery("SELECT COUNT(*) FROM saidas")) {
                total = rs.next() ? rs.getInt(1) : 0;
            }
        }
        // Inserir com a contagem ainda aberta trava: o criar usa outra conexão,
        // e a leitura que não terminou segura o arquivo (SQLITE_BUSY).
        if (total == 0) {
            for (Saida s : Dados.saidas()) criar(${iniciais});
        }
    }

    private static Saida lerSaida(ResultSet rs) throws SQLException {
        return new Saida(rs.getInt("id"), rs.getString("titulo"), rs.getString("data"), rs.getInt("vagas")${ler});
    }

    public List<Saida> listar() throws SQLException {
        List<Saida> lista = new ArrayList<>();
        try (Connection c = DriverManager.getConnection(URL);
             ResultSet rs = c.createStatement().executeQuery("SELECT * FROM saidas ORDER BY data, id")) {
            while (rs.next()) lista.add(lerSaida(rs));
        }
        return lista;
    }

    public Saida buscar(int id) throws SQLException {
        try (Connection c = DriverManager.getConnection(URL);
             PreparedStatement ps = c.prepareStatement("SELECT * FROM saidas WHERE id = ?")) {
            ps.setInt(1, id);
            ResultSet rs = ps.executeQuery();
            return rs.next() ? lerSaida(rs) : null;
        }
    }

    public Saida criar(String titulo, String data, int vagas${feriadoParam}) throws SQLException {
        try (Connection c = DriverManager.getConnection(URL);
             PreparedStatement ps = c.prepareStatement("INSERT INTO saidas (${insCols}) VALUES (${insVals})", Statement.RETURN_GENERATED_KEYS)) {
            ps.setString(1, titulo);
            ps.setString(2, data);
            ps.setInt(3, vagas);${insFeriado}
            ps.executeUpdate();
            ResultSet chaves = ps.getGeneratedKeys();
            chaves.next();
            return new Saida(chaves.getInt(1), titulo, data, vagas${feriadoArg});
        }
    }

    public Saida atualizar(int id, String titulo, String data, int vagas${feriadoParam}) throws SQLException {
        try (Connection c = DriverManager.getConnection(URL);
             PreparedStatement ps = c.prepareStatement("UPDATE saidas SET ${set} WHERE id = ?")) {
            ps.setString(1, titulo);
            ps.setString(2, data);
            ps.setInt(3, vagas);${setFeriado}
            return ps.executeUpdate() == 0 ? null : new Saida(id, titulo, data, vagas${feriadoArg});
        }
    }

    public boolean apagar(int id) throws SQLException {
        try (Connection c = DriverManager.getConnection(URL);
             PreparedStatement ps = c.prepareStatement("DELETE FROM saidas WHERE id = ?")) {
            ps.setInt(1, id);
            return ps.executeUpdate() > 0;
        }
    }

    public List<Inscricao> inscritos(int saidaId) throws SQLException {
        List<Inscricao> lista = new ArrayList<>();
        try (Connection c = DriverManager.getConnection(URL);
             PreparedStatement ps = c.prepareStatement("SELECT * FROM inscricoes WHERE saida_id = ? ORDER BY id")) {
            ps.setInt(1, saidaId);
            ResultSet rs = ps.executeQuery();
            while (rs.next()) lista.add(new Inscricao(rs.getInt("id"), rs.getInt("saida_id"), rs.getString("nome")));
        }
        return lista;
    }

    public Inscricao inscrever(int saidaId, String nome) throws SQLException {
        try (Connection c = DriverManager.getConnection(URL);
             PreparedStatement ps = c.prepareStatement("INSERT INTO inscricoes (saida_id, nome) VALUES (?, ?)", Statement.RETURN_GENERATED_KEYS)) {
            ps.setInt(1, saidaId);
            ps.setString(2, nome);
            ps.executeUpdate();
            ResultSet chaves = ps.getGeneratedKeys();
            chaves.next();
            return new Inscricao(chaves.getInt(1), saidaId, nome);
        }
    }
}
`;
}

const VALIDAR = `package clube;

import com.fasterxml.jackson.databind.JsonNode;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;

// As regras de cada campo, num lugar só: a rota que cria e a que atualiza
// recusam a mesma coisa, e os testes conferem as duas de uma vez.
//
// O corpo chega como árvore, e não como um registro: o Jackson leria "10"
// como 10 para montar o registro, e o número escrito entre aspas passaria.
public class Validar {
    // A data precisa estar escrita como AAAA-MM-DD e existir no calendário:
    // o LocalDate.parse recusa 2026-02-30 e aceita 2028-02-29.
    public static boolean dataExiste(String texto) {
        try {
            LocalDate.parse(texto);
            return true;
        } catch (DateTimeParseException e) {
            return false;
        }
    }

    public static List<String> saida(JsonNode corpo) {
        List<String> erros = new ArrayList<>();
        if (!corpo.isObject()) {
            erros.add("o corpo precisa ser um objeto JSON");
            return erros;
        }
        JsonNode titulo = corpo.path("titulo");
        if (!titulo.isTextual() || titulo.asText().trim().isEmpty()) erros.add("titulo é obrigatório");
        else if (titulo.asText().trim().length() > 80) erros.add("titulo passa de 80 caracteres");
        JsonNode data = corpo.path("data");
        if (!data.isTextual() || !dataExiste(data.asText())) erros.add("data precisa ser uma data real, no formato AAAA-MM-DD");
        JsonNode vagas = corpo.path("vagas");
        if (!vagas.isInt() || vagas.asInt() < 1 || vagas.asInt() > 100) erros.add("vagas precisa ser um número inteiro de 1 a 100");
        return erros;
    }

    public static List<String> inscricao(JsonNode corpo) {
        List<String> erros = new ArrayList<>();
        JsonNode nome = corpo.path("nome");
        if (!nome.isTextual() || nome.asText().trim().isEmpty()) erros.add("nome é obrigatório");
        else if (nome.asText().trim().length() > 60) erros.add("nome passa de 60 caracteres");
        return erros;
    }
}
`;

const LOG = `package clube;

import java.io.File;
import java.io.FileWriter;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.time.LocalDateTime;

// O log mora num arquivo, e não só no terminal: o terminal some quando o
// servidor para, e o arquivo continua lá para quem precisar consultar.
public class Log {
    public static void registrar(String texto) {
        new File("logs").mkdirs();
        try (FileWriter arquivo = new FileWriter("logs/api.log", true)) {
            arquivo.write(LocalDateTime.now().withNano(0) + " " + texto + "\\n");
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
`;

const FERIADOS = `package clube;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

// Consulta a BrasilAPI para saber se a data da saída cai num feriado
// nacional. Se o serviço falhar — fora do ar, ou sem internet —, a saída é
// criada assim mesmo, sem o feriado, e o log registra o que aconteceu.
public class Feriados {
    private static final HttpClient HTTP = HttpClient.newHttpClient();
    private static final ObjectMapper JSON = new ObjectMapper();

    public static String de(String data) {
        String ano = data.substring(0, 4);
        try {
            HttpRequest pedido = HttpRequest.newBuilder(URI.create("https://brasilapi.com.br/api/feriados/v1/" + ano)).GET().build();
            HttpResponse<String> resposta = HTTP.send(pedido, HttpResponse.BodyHandlers.ofString());
            if (resposta.statusCode() != 200) throw new IOException("a BrasilAPI respondeu " + resposta.statusCode());
            for (JsonNode feriado : JSON.readTree(resposta.body())) {
                if (feriado.path("date").asText().equals(data)) return feriado.path("name").asText();
            }
            return null;
        } catch (IOException | InterruptedException e) {
            Log.registrar("AVISO feriado de " + data + " não consultado: " + e.getMessage());
            return null;
        }
    }
}
`;

function programa(etapa: EtapaDoServico): string {
  const valida = ja(etapa, 'entrada');
  const noBanco = ja(etapa, 'banco');
  const chave = ja(etapa, 'acesso');
  const falha = ja(etapa, 'falha');
  const imports = ['io.javalin.Javalin', 'io.javalin.http.Context', 'java.util.Map'];
  if (valida) imports.push('com.fasterxml.jackson.core.JsonProcessingException', 'com.fasterxml.jackson.databind.JsonNode', 'java.util.List');
  imports.sort();
  const repo = noBanco ? 'new Banco()' : 'new Memoria()';
  const lancar = noBanco ? ' throws Exception' : '';
  const exige = chave ? '\n            if (!temChave(ctx, chave)) {\n                ctx.status(401);\n                return;\n            }' : '';
  const corpo = (tipo: 'saida' | 'inscricao') => (valida
    ? `\n            JsonNode corpo = ctx.bodyAsClass(JsonNode.class);\n            List<String> erros = Validar.${tipo}(corpo);\n            if (!erros.isEmpty()) {\n                ctx.status(400).json(Map.of("erros", erros));\n                return;\n            }`
    : `\n            ${tipo === 'saida' ? 'SaidaPedido' : 'InscricaoPedido'} corpo = ctx.bodyAsClass(${tipo === 'saida' ? 'SaidaPedido' : 'InscricaoPedido'}.class);`);
  const titulo = valida ? 'corpo.path("titulo").asText().trim()' : 'corpo.titulo()';
  const data = valida ? 'corpo.path("data").asText()' : 'corpo.data()';
  const vagas = valida ? 'corpo.path("vagas").asInt()' : 'corpo.vagas()';
  const nome = valida ? 'corpo.path("nome").asText().trim()' : 'corpo.nome()';
  const feriado = falha ? `, Feriados.de(${data})` : '';
  const p: string[] = [`package clube;

${imports.map(i => `import ${i};`).join('\n')}

public class App {`];
  if (chave) {
    p.push(`    // Quem muda as saídas precisa da chave. Ela vem da variável de ambiente
    // CHAVE_DA_API, exportada no terminal: nada dela mora no código.
    static boolean temChave(Context ctx, String chave) {
        return chave != null && !chave.isEmpty() && ("Bearer " + chave).equals(ctx.header("Authorization"));
    }
`);
  }
  p.push(`    static void naoAchou(Context ctx) {
        ctx.status(404).json(Map.of("erro", "Saída não encontrada"));
    }

    public static void main(String[] args)${lancar} {
        Repositorio repo = ${repo};${chave ? '\n        String chave = System.getenv("CHAVE_DA_API");' : ''}
        Javalin app = Javalin.create();`);
  if (valida) {
    p.push(`
        // O corpo que não é JSON faz o Jackson lançar antes de a rota ler
        // qualquer coisa: é erro de quem pediu, e a resposta sai em JSON.
        app.exception(JsonProcessingException.class, (e, ctx) -> ctx.status(400).json(Map.of("erro", "O corpo não é um JSON válido")));`);
  }
  if (falha) {
    p.push(`
        // Cada pedido vira uma linha no log quando a resposta sai.
        app.after(ctx -> Log.registrar(ctx.method() + " " + ctx.path() + " " + ctx.statusCode()));`);
  }
  p.push(`
        app.get("/saidas", ctx -> ctx.json(repo.listar()));

        app.get("/saidas/{id}", ctx -> {
            Saida s = repo.buscar(ctx.pathParamAsClass("id", Integer.class).get());
            if (s == null) naoAchou(ctx);
            else ctx.json(s);
        });

        app.post("/saidas", ctx -> {${exige}${corpo('saida')}
            Saida nova = repo.criar(${titulo}, ${data}, ${vagas}${feriado});
            ctx.header("Location", "/saidas/" + nova.id());
            ctx.status(201).json(nova);
        });

        app.put("/saidas/{id}", ctx -> {${exige}
            int id = ctx.pathParamAsClass("id", Integer.class).get();
            if (repo.buscar(id) == null) {
                naoAchou(ctx);
                return;
            }${corpo('saida')}
            ctx.json(repo.atualizar(id, ${titulo}, ${data}, ${vagas}${feriado}));
        });

        app.delete("/saidas/{id}", ctx -> {${exige}
            if (repo.apagar(ctx.pathParamAsClass("id", Integer.class).get())) ctx.status(204);
            else naoAchou(ctx);
        });

        app.get("/saidas/{id}/inscricoes", ctx -> {
            int id = ctx.pathParamAsClass("id", Integer.class).get();
            if (repo.buscar(id) == null) naoAchou(ctx);
            else ctx.json(repo.inscritos(id));
        });

        // Inscrever-se é de quem vai: não pede a chave. Saída cheia é 409,
        // conflito com o estado dela, e não erro de quem pediu.
        app.post("/saidas/{id}/inscricoes", ctx -> {
            int id = ctx.pathParamAsClass("id", Integer.class).get();
            Saida saida = repo.buscar(id);
            if (saida == null) {
                naoAchou(ctx);
                return;
            }${corpo('inscricao')}
            if (repo.inscritos(id).size() >= saida.vagas()) {
                ctx.status(409).json(Map.of("erro", "Saída lotada"));
                return;
            }
            Inscricao nova = repo.inscrever(id, ${nome});
            ctx.header("Location", "/saidas/" + id + "/inscricoes/" + nova.id());
            ctx.status(201).json(nova);
        });

        app.start(3000);
    }
}
`);
  return p.join('\n');
}

/** A versão de partida: só a rota que lista, e a memória. */
const PROGRAMA_DO_COMECO = `package clube;

import io.javalin.Javalin;

public class App {
    public static void main(String[] args) {
        Repositorio repo = new Memoria();
        Javalin app = Javalin.create();

        app.get("/saidas", ctx -> ctx.json(repo.listar()));

        // Faltam as rotas de buscar uma saída, criar, atualizar, apagar e inscrever.

        app.start(3000);
    }
}
`;

const TESTES = `package clube;

import static org.junit.jupiter.api.Assertions.*;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

class ValidarTest {
    private final ObjectMapper json = new ObjectMapper();

    private JsonNode corpo(String texto) throws Exception {
        return json.readTree(texto);
    }

    @Test
    void aceitaUmaSaidaCerta() throws Exception {
        assertTrue(Validar.saida(corpo("{\\"titulo\\": \\"Acampamento de inverno\\", \\"data\\": \\"2026-07-10\\", \\"vagas\\": 30}")).isEmpty());
    }

    @Test
    void recusaADataQueNaoExiste() {
        assertFalse(Validar.dataExiste("2026-02-30"));
        assertTrue(Validar.dataExiste("2028-02-29"));
    }

    @Test
    void recusaVagasForaDoLimite() throws Exception {
        assertEquals(1, Validar.saida(corpo("{\\"titulo\\": \\"Trilha\\", \\"data\\": \\"2026-07-10\\", \\"vagas\\": 0}")).size());
        assertEquals(1, Validar.saida(corpo("{\\"titulo\\": \\"Trilha\\", \\"data\\": \\"2026-07-10\\", \\"vagas\\": 101}")).size());
    }

    @Test
    void recusaVagasEscritasComoTexto() throws Exception {
        assertEquals(1, Validar.saida(corpo("{\\"titulo\\": \\"Trilha\\", \\"data\\": \\"2026-07-10\\", \\"vagas\\": \\"10\\"}")).size());
    }

    @Test
    void recusaAInscricaoSemNome() throws Exception {
        assertEquals(1, Validar.inscricao(corpo("{\\"nome\\": \\"   \\"}")).size());
    }
}
`;

/** O projeto Maven numa etapa. */
export function projetoJavaDaEtapa(etapa: EtapaDoServico, saidas: SaidaInicial[] = SAIDAS_DO_CLUBE): Record<string, string> {
  const c = (n: string) => `${FONTES}/${n}`;
  const pasta: Record<string, string> = {
    '.gitignore': ja(etapa, 'banco') ? 'target/\nsaidas.db\nlogs/\n' : 'target/\n',
    'pom.xml': pom(etapa),
    [PROGRAMA_JAVA]: etapa === 'comeco' ? PROGRAMA_DO_COMECO : programa(etapa),
    [c('Saida.java')]: saida(etapa),
    [c('Inscricao.java')]: INSCRICAO,
    [ARQUIVO_DOS_DADOS_JAVA]: dadosEmJava(saidas),
    [c('Repositorio.java')]: repositorio(etapa),
  };
  if (ja(etapa, 'banco')) pasta[c('Banco.java')] = banco(etapa);
  else pasta[c('Memoria.java')] = memoria(etapa);
  if (!ja(etapa, 'entrada')) { pasta[c('SaidaPedido.java')] = PEDIDOS; pasta[c('InscricaoPedido.java')] = PEDIDO_DE_INSCRICAO; }
  if (ja(etapa, 'entrada')) pasta[c('Validar.java')] = VALIDAR;
  if (ja(etapa, 'falha')) { pasta[c('Log.java')] = LOG; pasta[c('Feriados.java')] = FERIADOS; }
  if (ja(etapa, 'testes')) pasta[TESTE_JAVA] = TESTES;
  return pasta;
}

/**
 * Os dados da variante. Valem em qualquer etapa: depois do feriado, o
 * registro `Saida` guarda o construtor de quatro valores que o `Dados.java`
 * usa, e é por isso que ele pode continuar só de leitura.
 */
export function varianteDosDadosJava(): Record<string, string> {
  return { [ARQUIVO_DOS_DADOS_JAVA]: dadosEmJava(SAIDAS_DA_VARIANTE) };
}
