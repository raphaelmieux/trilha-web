import { describe, it, expect } from 'vitest';
import { rodarMaven, projetoNovo, textoDoTerminal, type ProjetoMaven } from './mavenSimulado';
import { mavenDisponivel, rodarNoMaven, type PassoNoTerminal } from './mavenDeVerdade';
import { javaDisponivel } from './javaDeVerdade';
import { VERSAO_DO_JUNIT } from './bibliotecasJavalin';

/**
 * O `mvn test` do simulador contra o de verdade: o surefire 3.2.5 com o
 * JUnit 5.12.2, nos casos que a lição de testes da CC-BE006 mostra — tudo
 * passando, falha e erro misturados, a ordem do JUnit, o teste que não
 * compila e o projeto sem teste nenhum.
 */

const POM = `<?xml version="1.0" encoding="UTF-8"?>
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
    <dependency>
      <groupId>org.junit.jupiter</groupId>
      <artifactId>junit-jupiter</artifactId>
      <version>${VERSAO_DO_JUNIT}</version>
      <scope>test</scope>
    </dependency>
  </dependencies>
</project>
`;

const VALIDAR = `package clube;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;

public class Validar {
    public static boolean vagasCertas(int v) { return v >= 1 && v <= 100; }

    public static boolean dataExiste(String texto) {
        try {
            LocalDate.parse(texto);
            return true;
        } catch (DateTimeParseException e) {
            return false;
        }
    }
}
`;

const PASSAM = `package clube;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.Test;

class ValidarTest {
    @Test
    void aceitaUma() { assertTrue(Validar.vagasCertas(1)); }

    @Test
    void recusaZero() { assertFalse(Validar.vagasCertas(0)); }

    @Test
    void dataQueNaoExiste() {
        assertFalse(Validar.dataExiste("2026-02-30"));
        assertTrue(Validar.dataExiste("2028-02-29"));
    }

    @Test
    void lanca() { assertThrows(NullPointerException.class, () -> { Object o = null; o.toString(); }); }
}
`;

const MISTURADOS = `package clube;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.Test;

class ValidarTest {
    @Test
    void aceitaUma() { assertTrue(Validar.vagasCertas(1)); }

    @Test
    void recusaZero() { assertFalse(Validar.vagasCertas(0)); }

    @Test
    void falha() { assertEquals(3, 1 + 1); }

    @Test
    void estoura() { Object o = null; o.toString(); }

    @Test
    void textos() { assertEquals("Ana", "Bia", "nomes"); }

    @Test
    void nada() { assertThrows(IllegalStateException.class, () -> Validar.vagasCertas(3)); }
}
`;

interface CasoJunit { nome: string; passos: PassoNoTerminal[] }

const arquivos = (teste: string | null): Record<string, string | null> => ({
  'pom.xml': POM, 'src/main/java/clube/Validar.java': VALIDAR, 'src/test/java/clube/ValidarTest.java': teste,
});

export const CASOS_JUNIT: CasoJunit[] = [
  { nome: 'tudo passando, e de novo sem mudar nada', passos: [{ arquivos: arquivos(PASSAM), comando: ['mvn', 'test'] }, { comando: ['mvn', 'test'] }] },
  { nome: 'falha e erro misturados, na ordem do JUnit', passos: [{ arquivos: arquivos(MISTURADOS), comando: ['mvn', 'test'] }] },
  {
    nome: 'o teste que não compila',
    passos: [{ arquivos: arquivos(PASSAM.replace('Validar.vagasCertas(1)', 'Validar.vagasCerta(1)')), comando: ['mvn', 'test'] }],
  },
  {
    nome: 'mudar o código principal recompila os testes',
    passos: [
      { arquivos: arquivos(PASSAM), comando: ['mvn', 'test'] },
      { arquivos: { 'src/main/java/clube/Validar.java': VALIDAR.replace('v <= 100', 'v <= 99') }, comando: ['mvn', 'test'] },
    ],
  },
  { nome: 'sem teste nenhum', passos: [{ arquivos: arquivos(null), comando: ['mvn', 'test'] }] },
];

/** O que muda de uma execução para outra: o tempo de cada teste e os quadros de dentro do JUnit. */
function normalizar(t: string): string {
  return t
    .replace(/Time elapsed: [\d.]+ s/g, 'Time elapsed: N s')
    .split('\n')
    .filter(l => !/^\s+at (org\.junit|org\.opentest4j|java\.base\/)/.test(l) && !/^\[INFO\] Download(ing|ed) from /.test(l))
    .join('\n');
}

function noSimulador(passos: PassoNoTerminal[]): string[] {
  let p: ProjetoMaven = projetoNovo({});
  return passos.map(x => {
    const arquivos = { ...p.arquivos };
    for (const [n, f] of Object.entries(x.arquivos ?? {})) {
      if (f === null) delete arquivos[n];
      else arquivos[n] = f;
    }
    p = { ...p, arquivos };
    const r = rodarMaven(p, ['-B', ...x.comando.slice(1)]);
    p = r.projeto;
    return textoDoTerminal(r.terminal);
  });
}

describe('o mvn test do simulador', () => {
  it('conta falha e erro separados, e o resumo os lista em ordem alfabética', () => {
    const [t] = noSimulador(CASOS_JUNIT[1].passos);
    expect(t).toContain('[ERROR] Tests run: 6, Failures: 3, Errors: 1, Skipped: 0');
    expect(t).toContain('[ERROR]   ValidarTest.estoura:18 NullPointer Cannot invoke "Object.toString()" because "o" is null');
    expect(t.indexOf('ValidarTest.falha:15')).toBeLessThan(t.indexOf('ValidarTest.textos:21'));
    expect(t).toContain('Expected java.lang.IllegalStateException to be thrown, but nothing was thrown.');
  });

  it('roda os testes na ordem do hashCode do nome, e não na do arquivo', () => {
    const [t] = noSimulador(CASOS_JUNIT[1].passos);
    const relatorio = t.slice(0, t.indexOf('Results:'));
    expect(relatorio.indexOf('ValidarTest.estoura')).toBeLessThan(relatorio.indexOf('ValidarTest.falha'));
    expect(relatorio.indexOf('ValidarTest.textos')).toBeLessThan(relatorio.indexOf('ValidarTest.falha'));
  });

  it('sem nada mudado, não compila de novo', () => {
    const [, segunda] = noSimulador(CASOS_JUNIT[0].passos);
    expect(segunda.match(/Nothing to compile/g)).toHaveLength(2);
    expect(segunda).toContain('BUILD SUCCESS');
  });
});

describe.runIf(javaDisponivel() && mavenDisponivel())('o mvn test de verdade escreve o que o simulador escreve', () => {
  it.each(CASOS_JUNIT.map(c => [c.nome, c] as const))('%s', async (_n, c) => {
    const real = await rodarNoMaven(c.passos);
    const sim = noSimulador(c.passos);
    real.forEach((r, i) => expect(normalizar(sim[i]), `passo ${i}`).toBe(normalizar(r.texto)));
  }, 600000);
});
