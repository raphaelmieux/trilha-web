import { describe, it, expect, beforeAll } from 'vitest';
import initSqlJs from 'sql.js';
import type { MotorSqlJs } from './sqliteNoNode';
import { conferirNoJava, definicaoNoJava, referenciaNoJava, subirApiNoJava, ambienteDaEtapaJava, LEITURA_JAVA } from './projetoDeServidorJava';
import {
  CHAVE_DE_EXEMPLO, CHAVE_DA_CONFERENCIA, CENARIOS_DO_SERVICO, LICOES_DE_CONSTRUCAO, METAS_DO_SERVICO, rodarCenarioDoServico,
  type ContextoDoServico, type LicaoDeConstrucao, type Passo,
} from './projetoDeServidor';
import { PROGRAMA_JAVA, TESTE_JAVA, varianteDosDadosJava } from './saidasApiJava';
import { mavenDisponivel } from './mavenDeVerdade';
import { rodadasNoMaven, type PassoNoMaven } from './javalinDeVerdade';
import type { Resposta } from './clienteHttp';

/*
  As seis lições de construção da modalidade Serviço, em Java. As tarefas são
  as mesmas da de Node e da de C# — escritas uma vez, em projetoDeServidor.ts
  —, e o que muda é o jeito de errar do Java com o Javalin: o registro que o
  Jackson monta convertendo "10" em 10, o JsonProcessingException sem
  tratador que sai como 500, a memória no lugar do banco, a chave escrita no
  código, o catch que só conhece a ConnectException e deixa o 503 virar
  JsonParseException.
*/

let SQL: MotorSqlJs;
beforeAll(async () => { SQL = await initSqlJs(); });

async function contexto(licao: LicaoDeConstrucao, arquivos: Record<string, string>, ambiente: Record<string, string>): Promise<ContextoDoServico> {
  const c = await conferirNoJava(licao, arquivos, { ambiente, sqlite: SQL });
  return { arquivos, cenarios: c.cenarios, testes: c.testes, linguagem: LEITURA_JAVA };
}

const feitas = (licao: LicaoDeConstrucao, ctx: ContextoDoServico) =>
  Object.fromEntries(METAS_DO_SERVICO[licao].map(m => [m.id, m.feita(ctx)]));

const motivos = (licao: LicaoDeConstrucao, ctx: ContextoDoServico) =>
  Object.fromEntries(METAS_DO_SERVICO[licao].filter(m => !m.feita(ctx)).map(m => [m.id, m.motivo?.(ctx)]));

describe.each(LICOES_DE_CONSTRUCAO)('a lição %s, em Java', licao => {
  it('abre sem nenhuma tarefa feita', async () => {
    const d = definicaoNoJava(licao);
    const ctx = await contexto(licao, d.arquivos, d.ambiente);
    expect(Object.values(feitas(licao, ctx)).filter(Boolean)).toEqual([]);
  }, 120000);

  it('a referência fecha todas', async () => {
    const r = referenciaNoJava(licao);
    const ctx = await contexto(licao, r.arquivos, r.ambiente);
    expect(motivos(licao, ctx)).toEqual({});
  }, 120000);

  it('o passo a passo de Java existe para toda tarefa', () => {
    for (const m of METAS_DO_SERVICO[licao]) expect(m.passos.java?.length ?? 0, m.id).toBeGreaterThan(0);
  });
});

const trocar = (pasta: Record<string, string>, arquivo: string, de: string | RegExp, para: string) => {
  const novo = pasta[arquivo].replace(de, para);
  if (novo === pasta[arquivo]) throw new Error(`nada trocado em ${arquivo}: ${String(de)}`);
  return { ...pasta, [arquivo]: novo };
};

describe('os caminhos errados de Java', () => {
  it('validar o registro deixa o "10" entrar: o Jackson já converteu', async () => {
    const r = referenciaNoJava('entrada');
    const todos = (t: string, de: string, para: string) => {
      if (!t.includes(de)) throw new Error(`nada trocado: ${de}`);
      return t.split(de).join(para);
    };
    let app = r.arquivos[PROGRAMA_JAVA];
    app = todos(app, 'JsonNode corpo = ctx.bodyAsClass(JsonNode.class);\n            List<String> erros = Validar.saida(corpo);',
      'SaidaPedido corpo = ctx.bodyAsClass(SaidaPedido.class);\n            List<String> erros = Validar.registro(corpo);');
    app = todos(app, 'corpo.path("titulo").asText().trim(), corpo.path("data").asText(), corpo.path("vagas").asInt()', 'corpo.titulo().trim(), corpo.data(), corpo.vagas()');
    const validar = todos(r.arquivos['src/main/java/clube/Validar.java'], '    public static List<String> inscricao(', `    public static List<String> registro(SaidaPedido p) {
        List<String> erros = new ArrayList<>();
        if (p.titulo() == null || p.titulo().trim().isEmpty()) erros.add("titulo é obrigatório");
        else if (p.titulo().trim().length() > 80) erros.add("titulo passa de 80 caracteres");
        if (p.data() == null || !dataExiste(p.data())) erros.add("data inválida");
        if (p.vagas() == null || p.vagas() < 1 || p.vagas() > 100) erros.add("vagas de 1 a 100");
        return erros;
    }

    public static List<String> inscricao(`);
    const errado = {
      ...r.arquivos, [PROGRAMA_JAVA]: app, 'src/main/java/clube/Validar.java': validar,
      'src/main/java/clube/SaidaPedido.java': 'package clube;\n\npublic record SaidaPedido(String titulo, String data, Integer vagas) {}\n',
    };
    const ctx = await contexto('entrada', errado, {});
    expect(feitas('entrada', ctx)['recusa-o-errado']).toBe(false);
    expect(motivos('entrada', ctx)['recusa-o-errado']).toMatch(/vagas com vírgula|vagas como texto/);
  }, 120000);

  it('sem o tratador do JsonProcessingException, o corpo quebrado sai como 500', async () => {
    const r = referenciaNoJava('entrada');
    const errado = trocar(r.arquivos, PROGRAMA_JAVA, /\n\s*app\.exception\(JsonProcessingException\.class[^\n]*\n/, '\n');
    const ctx = await contexto('entrada', errado, {});
    expect(feitas('entrada', ctx)['recusa-o-corpo-quebrado']).toBe(false);
  }, 120000);

  it('a memória no lugar do banco perde tudo ao subir de novo', async () => {
    const r = referenciaNoJava('banco');
    const errado = { ...trocar(r.arquivos, PROGRAMA_JAVA, 'new Banco()', 'new Memoria()'), 'src/main/java/clube/Memoria.java': definicaoNoJava('banco').arquivos['src/main/java/clube/Memoria.java'] };
    const ctx = await contexto('banco', errado, {});
    expect(feitas('banco', ctx).sobrevive).toBe(false);
  }, 120000);

  it('sem o export, a API sobe sem chave e recusa até a certa', async () => {
    const r = referenciaNoJava('acesso');
    const ctx = await contexto('acesso', r.arquivos, {});
    expect(feitas('acesso', ctx)['escrever-pede-chave']).toBe(false);
  }, 120000);

  it('a chave escrita no código abre com a chave antiga mesmo com outra no ambiente', async () => {
    const r = referenciaNoJava('acesso');
    const errado = trocar(r.arquivos, PROGRAMA_JAVA, 'String chave = System.getenv("CHAVE_DA_API");', `String chave = "${CHAVE_DE_EXEMPLO}";`);
    const ctx = await contexto('acesso', errado, r.ambiente);
    expect(feitas('acesso', ctx)['chave-do-ambiente']).toBe(false);
    expect(feitas('acesso', ctx)['segredo-fora']).toBe(false);
  }, 120000);

  it('o catch só da ConnectException deixa o 503 derrubar a rota', async () => {
    const r = referenciaNoJava('falha');
    let errado = trocar(r.arquivos, 'src/main/java/clube/Feriados.java', /\n\s*if \(resposta\.statusCode\(\) != 200\)[^\n]*/, '');
    errado = trocar(errado, 'src/main/java/clube/Feriados.java', 'catch (IOException | InterruptedException e)', 'catch (java.net.ConnectException e)');
    errado = trocar(errado, 'src/main/java/clube/Feriados.java', 'public static String de(String data) {', 'public static String de(String data) throws IOException, InterruptedException {');
    const ctx = await contexto('falha', errado, r.ambiente);
    expect(feitas('falha', ctx)['servico-fora-do-ar']).toBe(false);
    expect(feitas('falha', ctx)['sem-internet']).toBe(true);
  }, 120000);

  it('o teste que não usa nada do projeto passa e não confere nada', async () => {
    const r = referenciaNoJava('testes');
    const errado = { ...r.arquivos, [TESTE_JAVA]: 'package clube;\n\nimport static org.junit.jupiter.api.Assertions.*;\n\nimport org.junit.jupiter.api.Test;\n\nclass ValidarTest {\n    @Test void a() { assertEquals(2, 1 + 1); }\n    @Test void b() { assertTrue(true); }\n    @Test void c() { assertFalse(false); }\n}\n' };
    const ctx = await contexto('testes', errado, r.ambiente);
    expect(feitas('testes', ctx)['tres-testes']).toBe(true);
    expect(feitas('testes', ctx)['testam-o-projeto']).toBe(false);
  }, 120000);
});

const comparavel = (status: number, corpo: string) => {
  try { return { status, json: JSON.parse(corpo) as unknown }; } catch { return { status, corpo }; }
};

/*
  As referências no Javalin de verdade, cenário por cenário: o que a API
  respondeu no simulado é o que o Javalin 6.7.0, o Jackson e o sqlite-jdbc
  respondem. As lições da falha e dos testes ficam de fora, como no C#: a
  primeira fala com a BrasilAPI, e a segunda é conferida pelo mvn test em
  junitSimulado.test.ts.
*/
describe.runIf(mavenDisponivel())('as referências no Javalin de verdade', () => {
  it.each(['rotas', 'entrada', 'banco', 'acesso'] as LicaoDeConstrucao[])('a lição %s responde o mesmo que no simulado, em todo cenário', async licao => {
    const r = referenciaNoJava(licao);
    const subir = subirApiNoJava(r.arquivos, { ambiente: r.ambiente, sqlite: SQL });
    for (const c of CENARIOS_DO_SERVICO[licao]) {
      const sim = await rodarCenarioDoServico(c, subir);
      const pasta = c.variante ? { ...r.arquivos, ...varianteDosDadosJava() } : r.arquivos;
      const env = c.chave === 'outra' ? { CHAVE_DA_API: CHAVE_DA_CONFERENCIA } : { ...ambienteDaEtapaJava(licao) };
      const passo = (p: Passo): PassoNoMaven => (typeof p === 'function' ? ant => p(ant as unknown as Resposta[]) : p);
      const rodadas = [c.pedidos(sim.chave).map(passo)];
      if (c.depoisDeReiniciar) rodadas.push(c.depoisDeReiniciar(sim.chave).map(passo));
      const real = await rodadasNoMaven(pasta, rodadas, env);
      expect(real.subiu, `${licao}/${c.id}\n${real.terminal.slice(-1500)}`).toBe(true);
      const esperado = [...sim.respostas, ...sim.reinicio].map(x => ('falha' in x ? { status: 0, corpo: String(x.falha) } : comparavel(x.status, x.corpo)));
      expect(real.respostas.flat().map(x => comparavel(x.status, x.corpo)), `${licao}/${c.id}`).toEqual(esperado);
    }
  }, 900000);
});
