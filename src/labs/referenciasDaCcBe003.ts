import {
  MODELO_JVM, PROGRAMA_DO_CLUBE, PROGRAMA_DA_HERANCA, MEMBRO_DA_HERANCA, PROGRAMA_DOS_PONTOS,
  pomDoClube, DEPENDENCIA_DO_SQLITE, APP_DAS_UNIDADES, MEMBRO_DO_APP, APP_DO_CLUBE,
} from './modelosDaCcBe003';

/**
 * As soluções de referência da CC-BE003: o que fecha cada laboratório.
 *
 * Moram fora do teste pela razão das da CC-BE002: duas travas as usam — a
 * que confere o motor e a que clica —, e escritas duas vezes elas
 * divergiriam no primeiro ajuste.
 */

export const REF_JVM = { 'Main.java': MODELO_JVM.replace('Pioneiros!")', 'Pioneiros!");') };

export const REF_CLASSES = {
  'Main.java': PROGRAMA_DO_CLUBE,
  'Membro.java': `public class Membro {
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
}
`,
  'Unidade.java': `import java.util.ArrayList;
import java.util.List;

public class Unidade {
    private final String nome;
    private final List<Membro> membros = new ArrayList<>();

    public Unidade(String nome) {
        this.nome = nome;
    }

    public String getNome() {
        return nome;
    }

    public void adicionar(Membro membro) {
        membros.add(membro);
    }

    public List<Membro> getMembros() {
        return membros;
    }

    public String resumo() {
        List<String> partes = new ArrayList<>();
        for (Membro m : membros) {
            partes.add(m.getNome() + " (" + m.getIdade() + ")");
        }
        return "Unidade " + nome + ": " + String.join(", ", partes);
    }
}
`,
  'Clube.java': `import java.util.ArrayList;
import java.util.List;

public class Clube {
    private final String nome;
    private final List<Unidade> unidades = new ArrayList<>();

    public Clube(String nome) {
        this.nome = nome;
    }

    public void adicionar(Unidade unidade) {
        unidades.add(unidade);
    }

    public List<Unidade> getUnidades() {
        return unidades;
    }

    public String resumo() {
        int membros = 0;
        for (Unidade u : unidades) {
            membros += u.getMembros().size();
        }
        return "Clube " + nome + ": " + unidades.size() + " unidades, " + membros + " membros";
    }
}
`,
  'Atividade.java': `import java.util.ArrayList;
import java.util.List;

public class Atividade {
    private final String nome;
    private final List<Membro> inscritos = new ArrayList<>();

    public Atividade(String nome) {
        this.nome = nome;
    }

    public void inscrever(Membro membro) {
        inscritos.add(membro);
    }

    public String resumo() {
        List<String> nomes = new ArrayList<>();
        for (Membro m : inscritos) {
            nomes.add(m.getNome());
        }
        return nome + ": " + inscritos.size() + " inscritos — " + String.join(", ", nomes);
    }
}
`,
};

export const REF_ENCAPSULAMENTO = {
  'CaixaDaUnidade.java': `public class CaixaDaUnidade {
    private final String unidade;
    private double saldo;

    public CaixaDaUnidade(String unidade) {
        this.unidade = unidade;
    }

    public String getUnidade() {
        return unidade;
    }

    public double getSaldo() {
        return saldo;
    }

    public void depositar(double valor) {
        if (valor <= 0) throw new IllegalArgumentException("O depósito precisa ser maior que zero.");
        saldo += valor;
    }

    public void sacar(double valor) {
        if (valor <= 0) throw new IllegalArgumentException("O saque precisa ser maior que zero.");
        if (valor > saldo) throw new IllegalStateException("Saldo insuficiente.");
        saldo -= valor;
    }
}
`,
  'Main.java': `public class Main {
    public static void main(String[] args) {
        CaixaDaUnidade caixa = new CaixaDaUnidade("Águia");
        caixa.depositar(50);
        try {
            caixa.sacar(80);
        } catch (IllegalStateException e) {
            System.out.println("Não deu para pagar o lanche: " + e.getMessage());
        }
        System.out.println("Saldo da " + caixa.getUnidade() + ": " + caixa.getSaldo());
    }
}
`,
};

export const REF_HERANCA = {
  'Main.java': PROGRAMA_DA_HERANCA,
  'Membro.java': MEMBRO_DA_HERANCA,
  'Desbravador.java': `public class Desbravador extends Membro {
    private final String classe;

    public Desbravador(String nome, int idade, String classe) {
        super(nome, idade);
        this.classe = classe;
    }

    @Override
    public String descricao() {
        return super.descricao() + " — desbravador, classe " + classe;
    }
}
`,
  'Conselheiro.java': `public class Conselheiro extends Membro {
    private final String unidade;

    public Conselheiro(String nome, int idade, String unidade) {
        super(nome, idade);
        this.unidade = unidade;
    }

    @Override
    public String descricao() {
        return super.descricao() + " — conselheiro da unidade " + unidade;
    }
}
`,
};

export const REF_INTERFACES = {
  'Main.java': PROGRAMA_DOS_PONTOS,
  'Pontuavel.java': `public interface Pontuavel {
    int pontos();
    String descricao();
}
`,
  'Especialidade.java': `public class Especialidade implements Pontuavel {
    private final String nome;

    public Especialidade(String nome) {
        this.nome = nome;
    }

    @Override
    public int pontos() {
        return 10;
    }

    @Override
    public String descricao() {
        return "Especialidade " + nome;
    }
}
`,
  'Acampamento.java': `public class Acampamento implements Pontuavel {
    private final String nome;
    private final int dias;

    public Acampamento(String nome, int dias) {
        this.nome = nome;
        this.dias = dias;
    }

    @Override
    public int pontos() {
        return dias * 5;
    }

    @Override
    public String descricao() {
        return "Acampamento " + nome + " (" + dias + " dias)";
    }
}
`,
  'Servico.java': `public class Servico implements Pontuavel {
    private final String nome;
    private final int horas;

    public Servico(String nome, int horas) {
        this.nome = nome;
        this.horas = horas;
    }

    @Override
    public int pontos() {
        return horas * 2;
    }

    @Override
    public String descricao() {
        return "Serviço " + nome + " (" + horas + " h)";
    }
}
`,
};

export const REF_EXCECOES = {
  'InscricaoRecusadaException.java': `public class InscricaoRecusadaException extends Exception {
    public InscricaoRecusadaException(String mensagem) {
        super(mensagem);
    }
}
`,
  'Inscricao.java': `public class Inscricao {
    public static void inscrever(String nome, int idade) throws InscricaoRecusadaException {
        if (idade < 10 || idade > 15) {
            throw new InscricaoRecusadaException("o acampamento é para quem tem de 10 a 15 anos");
        }
    }
}
`,
  'Main.java': `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        System.out.println("Nome:");
        String nome = in.nextLine();
        System.out.println("Idade:");
        String texto = in.nextLine();
        try {
            int idade = Integer.parseInt(texto);
            Inscricao.inscrever(nome, idade);
            System.out.println(nome + " está inscrito no acampamento.");
        } catch (NumberFormatException e) {
            System.out.println("Idade inválida: " + texto);
        } catch (InscricaoRecusadaException e) {
            System.out.println("Inscrição recusada: " + e.getMessage());
        }
    }
}
`,
};

export const REF_MAVEN = {
  'pom.xml': pomDoClube(DEPENDENCIA_DO_SQLITE),
  'src/main/java/clube/App.java': APP_DAS_UNIDADES,
};

export const REF_APP = {
  'pom.xml': pomDoClube(DEPENDENCIA_DO_SQLITE),
  'src/main/java/clube/App.java': APP_DO_CLUBE,
  'src/main/java/clube/Membro.java': MEMBRO_DO_APP,
  'src/main/java/clube/MembroDao.java': `package clube;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class MembroDao {
    private final String url;

    public MembroDao(String url) {
        this.url = url;
    }

    public void criarTabela() throws SQLException {
        try (Connection c = DriverManager.getConnection(url);
             Statement s = c.createStatement()) {
            s.execute("CREATE TABLE IF NOT EXISTS membro (id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, idade INTEGER NOT NULL)");
        }
    }

    public void inserir(Membro membro) throws SQLException {
        try (Connection c = DriverManager.getConnection(url);
             PreparedStatement p = c.prepareStatement("INSERT INTO membro (nome, idade) VALUES (?, ?)")) {
            p.setString(1, membro.getNome());
            p.setInt(2, membro.getIdade());
            p.executeUpdate();
        }
    }

    public List<Membro> listar() throws SQLException {
        List<Membro> membros = new ArrayList<>();
        try (Connection c = DriverManager.getConnection(url);
             Statement s = c.createStatement();
             ResultSet r = s.executeQuery("SELECT nome, idade FROM membro ORDER BY id")) {
            while (r.next()) {
                membros.add(new Membro(r.getString("nome"), r.getInt("idade")));
            }
        }
        return membros;
    }
}
`,
};
