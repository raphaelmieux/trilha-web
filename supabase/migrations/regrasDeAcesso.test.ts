import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/*
  Regra de acesso calcula a pessoa uma vez por consulta, e não uma por linha.

  `auth.uid()` solto na expressão de uma regra é chamado para cada linha que a
  consulta toca; dentro de um `select`, o Postgres o calcula uma vez e
  reaproveita. O mesmo vale para `is_admin()`. E regra `for all` inclui a
  leitura: na tabela que já tem leitura pública, cada `select` passava a
  avaliar duas regras. A `20261223220000_regras_de_acesso_sem_reavaliar`
  reescreveu as que havia; esta trava olha dela em diante, porque é a regra
  nova que voltaria a escrever do jeito antigo.

  Nada disso estoura: a regra continua dando a mesma resposta, só que mais
  devagar a cada linha a mais, e a tabela que mais cresce é a dos eventos.
*/
const PASTA = resolve(__dirname);
const MARCO = '20261223220000_regras_de_acesso_sem_reavaliar.sql';
const depois = readdirSync(PASTA).filter(f => f.endsWith('.sql') && f >= MARCO).sort();

/* As instruções de regra, sem comentários: o que conta é o que o Postgres lê. */
function regras(arquivo: string): string[] {
  const sql = readFileSync(join(PASTA, arquivo), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/--.*$/gm, '');
  return sql.match(/\b(?:create|alter)\s+policy\b[^;]*;/gi) ?? [];
}

describe('as regras de acesso escritas daqui em diante', () => {
  /* Se o leitor deixasse de achar as regras, as travas abaixo aprovariam nada. */
  it('acha as regras da migration que reescreveu as antigas', () => {
    expect(depois[0]).toBe(MARCO);
    expect(regras(MARCO).length).toBeGreaterThan(40);
  });

  it('chamam auth.uid() e is_admin() dentro de um select', () => {
    for (const arquivo of depois) {
      for (const regra of regras(arquivo)) {
        const sem = regra.replace(/\(\s*select\s+auth\.uid\(\)\s*\)/gi, '').replace(/\(\s*select\s+(?:public\.)?is_admin\(\)\s*\)/gi, '');
        expect(sem, `${arquivo}: ${regra.slice(0, 80)}…`).not.toMatch(/auth\.uid\(\)|is_admin\(\)/i);
      }
    }
  });

  it('não juntam a leitura à escrita numa regra só', () => {
    for (const arquivo of depois) {
      for (const regra of regras(arquivo)) {
        expect(regra, `${arquivo}: ${regra.slice(0, 80)}…`).not.toMatch(/\bfor\s+all\b/i);
      }
    }
  });
});
