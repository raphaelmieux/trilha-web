import { describe, it, expect } from 'vitest';
import { rodarMaven, projetoNovo, textoDoTerminal } from './mavenSimulado';
import { mavenDisponivel } from './mavenDeVerdade';
import { javaDisponivel } from './javaDeVerdade';
import { servidorNoMaven, normalizarJavalin } from './javalinDeVerdade';
import type { PedidoHttp, RespostaHttp } from './servidorSimulado';
import { VERSAO_DO_JAVALIN, VERSAO_DO_JACKSON, VERSAO_DO_SLF4J } from './bibliotecasJavalin';

/**
 * O Javalin do simulador contra o Javalin de verdade: o mesmo projeto Maven,
 * os mesmos pedidos, e o que volta — código, tipo do conteúdo, corpo — e o que
 * o terminal escreveu, com o que muda de execução para outra igualado dos
 * dois lados (`normalizarJavalin`).
 */

const DEP = (g: string, a: string, v: string) => `    <dependency>\n      <groupId>${g}</groupId>\n      <artifactId>${a}</artifactId>\n      <version>${v}</version>\n    </dependency>\n`;
const JAVALIN = DEP('io.javalin', 'javalin', VERSAO_DO_JAVALIN);
const SLF4J = DEP('org.slf4j', 'slf4j-simple', VERSAO_DO_SLF4J);
const JACKSON = DEP('com.fasterxml.jackson.core', 'jackson-databind', VERSAO_DO_JACKSON);

export const pomDoJavalin = (deps = JAVALIN + SLF4J + JACKSON) => `<?xml version="1.0" encoding="UTF-8"?>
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

const pedido = (metodo: string, caminho: string, corpo?: unknown, extra: [string, string][] = []): PedidoHttp => {
  const t = corpo === undefined ? '' : typeof corpo === 'string' ? corpo : JSON.stringify(corpo);
  const cab: [string, string][] = [['Host', 'localhost:3000'], ...extra];
  if (t) cab.push(['Content-Type', 'application/json'], ['Content-Length', String(new TextEncoder().encode(t).length)]);
  return { metodo, caminho, porta: 3000, cabecalhos: cab, corpo: t };
};

interface CasoJavalin {
  nome: string;
  pom?: string;
  app: string;
  pedidos: PedidoHttp[];
}

const ROTAS = `package clube;

import io.javalin.Javalin;
import io.javalin.http.NotFoundResponse;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

public class App {
    public record Saida(int id, String titulo, String data, int vagas, String feriado) {}
    public record Pedido(String titulo, String data, Integer vagas) {}

    public static void main(String[] args) {
        List<Saida> saidas = new ArrayList<>(List.of(new Saida(1, "Acampamento", "2026-07-10", 30, null)));
        Javalin app = Javalin.create();
        app.get("/saidas", ctx -> ctx.json(saidas));
        app.get("/saidas/{id}", ctx -> ctx.json(saidas.get(ctx.pathParamAsClass("id", Integer.class).get() - 1)));
        app.post("/pedido", ctx -> ctx.status(201).json(ctx.bodyAsClass(Pedido.class)));
        app.delete("/saidas/{id}", ctx -> ctx.status(204));
        app.get("/nf", ctx -> { throw new NotFoundResponse(); });
        app.get("/s409", ctx -> ctx.status(409).json(Map.of("erro", "Saída lotada")));
        app.get("/s401", ctx -> ctx.status(401));
        app.get("/dbl", ctx -> ctx.json(List.of(2.5, 1.0, 10, true, "x")));
        app.start(3000);
        System.out.println("O main acabou, e o servidor continua.");
    }
}
`;

const ARVORE = `package clube;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import io.javalin.Javalin;
import java.util.Map;

public class App {
    public static void main(String[] args) {
        Javalin app = Javalin.create();
        app.exception(JsonProcessingException.class, (e, ctx) -> ctx.status(400).json(Map.of("erro", "O corpo não é um JSON válido")));
        app.before(ctx -> System.out.println("antes " + ctx.method() + " " + ctx.path()));
        app.after(ctx -> System.out.println("depois " + ctx.statusCode()));
        app.post("/saidas", ctx -> {
            JsonNode corpo = ctx.bodyAsClass(JsonNode.class);
            System.out.println(corpo.getClass().getSimpleName() + " " + corpo.path("vagas").isInt() + " " + corpo.path("titulo").isTextual() + " " + corpo.path("nada").isMissingNode() + " " + corpo.path("vagas").asInt());
            for (JsonNode n : corpo) System.out.println("  " + n);
            ctx.status(201).json(corpo);
        });
        app.start(3000);
    }
}
`;

export const CASOS_JAVALIN: CasoJavalin[] = [
  {
    nome: 'rotas, registros e o JSON que o Jackson escreve',
    app: ROTAS,
    pedidos: [
      pedido('GET', '/saidas'), pedido('GET', '/saidas/1'), pedido('GET', '/saidas/9'), pedido('GET', '/saidas/abc'),
      pedido('PUT', '/saidas'), pedido('POST', '/pedido', { titulo: 'X', vagas: '10' }), pedido('POST', '/pedido', { titulo: 42, vagas: 2.5 }),
      pedido('POST', '/pedido', { titulo: 'a', outro: 1 }), pedido('POST', '/pedido', '{"titulo": "Saída", "data": '),
      pedido('DELETE', '/saidas/1'), pedido('GET', '/nf'), pedido('GET', '/nf', undefined, [['Accept', 'application/json']]),
      pedido('GET', '/s409'), pedido('GET', '/s401'), pedido('GET', '/dbl'),
    ],
  },
  {
    nome: 'o corpo lido como árvore, e o tratador de JSON quebrado',
    app: ARVORE,
    pedidos: [
      pedido('POST', '/saidas', { titulo: 'X', vagas: '10' }), pedido('POST', '/saidas', [{ titulo: 'X', vagas: 2.5 }]),
      pedido('POST', '/saidas', '{"titulo": "Saída", "data": '), pedido('POST', '/saidas'), pedido('GET', '/nada'),
    ],
  },
];

/** O que o simulador faz com o caso: compila, sobe, pede, e para. */
function noSimulador(c: CasoJavalin): { terminal: string; respostas: RespostaHttp[]; subiu: boolean } {
  const p = projetoNovo({ 'pom.xml': c.pom ?? pomDoJavalin(), 'src/main/java/clube/App.java': c.app });
  const r = rodarMaven(p, ['-B', 'compile', 'exec:java']);
  const respostas: RespostaHttp[] = [];
  const doPrograma = () => (r.processo ? textoDoTerminal(r.processo.terminal()) : '');
  const naSubida = doPrograma().length;
  if (r.processo) {
    for (const x of c.pedidos) {
      const resposta = r.processo.pedir(x);
      if ('falha' in resposta) throw new Error(resposta.mensagem);
      respostas.push(resposta);
    }
  }
  /* O terminal do Maven até a subida, e depois o que cada pedido escreveu. */
  return { terminal: textoDoTerminal(r.terminal) + doPrograma().slice(naSubida), respostas, subiu: !!r.processo };
}

const resumo = (r: RespostaHttp) => ({
  status: r.status, mensagem: r.mensagem, corpo: r.corpo,
  tipo: r.cabecalhos.find(([k]) => k.toLowerCase() === 'content-type')?.[1] ?? null,
  tamanho: r.cabecalhos.find(([k]) => k.toLowerCase() === 'content-length')?.[1] ?? null,
});

describe('o Javalin do simulador', () => {
  it('o main acaba e o processo continua ouvindo', () => {
    const r = noSimulador(CASOS_JAVALIN[0]);
    expect(r.subiu).toBe(true);
    expect(r.terminal).toContain('O main acabou, e o servidor continua.');
    expect(r.terminal).toContain('Listening on http://localhost:3000/');
    expect(r.terminal).not.toContain('BUILD SUCCESS');
  });

  it('o registro recebe o "10" como 10 e o 2.5 como 2: as coerções do Jackson', () => {
    const r = noSimulador(CASOS_JAVALIN[0]);
    expect(r.respostas[5].corpo).toBe('{"titulo":"X","data":null,"vagas":10}');
    expect(r.respostas[6].corpo).toBe('{"titulo":"42","data":null,"vagas":2}');
  });

  it('a árvore não converte nada: o "10" é texto', () => {
    const r = noSimulador(CASOS_JAVALIN[1]);
    expect(r.terminal).toContain('ObjectNode false true true 10');
    expect(r.respostas.map(x => x.status)).toEqual([201, 201, 400, 400, 404]);
  });

  it('o dependency:tree escreve as transitivas sem repetir', () => {
    const p = projetoNovo({ 'pom.xml': pomDoJavalin(), 'src/main/java/clube/App.java': ROTAS });
    const t = textoDoTerminal(rodarMaven(p, ['-B', 'dependency:tree']).terminal);
    expect(t).toContain('[INFO] +- io.javalin:javalin:jar:6.7.0:compile\n[INFO] |  +- org.slf4j:slf4j-api:jar:2.0.17:compile');
    expect(t).toContain('[INFO] +- org.slf4j:slf4j-simple:jar:2.0.17:compile\n[INFO] \\- com.fasterxml.jackson.core:jackson-databind:jar:2.18.3:compile');
  });
});

describe.runIf(javaDisponivel() && mavenDisponivel())('o Javalin de verdade responde o que o simulador responde', () => {
  it.each(CASOS_JAVALIN.map(c => [c.nome, c] as const))('%s', async (_n, c) => {
    const sim = noSimulador(c);
    const real = await servidorNoMaven({ 'pom.xml': c.pom ?? pomDoJavalin(), 'src/main/java/clube/App.java': c.app }, c.pedidos);
    expect(real.subiu).toBe(sim.subiu);
    expect(real.respostas.map(resumo)).toEqual(sim.respostas.map(resumo));
    expect(normalizarJavalin(real.terminal)).toBe(normalizarJavalin(sim.terminal));
  }, 600000);
});
