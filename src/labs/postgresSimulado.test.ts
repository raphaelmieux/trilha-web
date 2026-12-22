import { describe, it, expect, beforeAll } from 'vitest';
import initSqlJs from 'sql.js';
import { autenticar, FalhaPg, lerCluster, mensagemDoErro, posicaoDoErro, SessaoPg, tabelaDoPsql, type ClusterPg } from './postgresSimulado';
import type { MotorSqlJs } from './sqliteNoNode';

/*
  O Postgres da CC-IE002 por dentro. O que ele escreve na tela é conferido
  contra o Postgres 16 de verdade nos casos de `casosDeDocker.ts`; aqui ficam
  as regras que aqueles casos só tocam de passagem, cada uma com o caminho
  errado que ela existe para mostrar.
*/

let motor: MotorSqlJs;
beforeAll(async () => { motor = (await initSqlJs()) as unknown as MotorSqlJs; });

const cluster = (): ClusterPg => lerCluster(JSON.stringify({ usuario: 'clube', senha: 'segredo', banco: 'almoxarifado' }));
const TABELA = 'CREATE TABLE materiais (id SERIAL PRIMARY KEY, nome TEXT NOT NULL UNIQUE, quantidade INTEGER NOT NULL)';

function erroDe(f: () => unknown) {
  try { f(); } catch (e) { if (e instanceof FalhaPg) return e.erro; throw e; }
  throw new Error('não falhou');
}

describe('o Postgres simulado', () => {
  it('confere a senha antes do banco, como o servidor', () => {
    const c = cluster();
    expect(autenticar(c, 'clube', 'errada', 'almoxarifado')?.codigo).toBe('28P01');
    expect(autenticar(c, 'clube', 'segredo', 'outro')?.mensagem).toBe('database "outro" does not exist');
    expect(autenticar(c, 'clube', 'segredo', 'almoxarifado')).toBeNull();
  });

  it('o SERIAL gasta o número da linha que não entrou', () => {
    const c = cluster();
    const s = new SessaoPg(motor, c, 'almoxarifado', 'clube', { autocommit: true });
    s.executar(TABELA);
    s.executar("INSERT INTO materiais (nome, quantidade) VALUES ('Corda', 3)");
    expect(erroDe(() => s.executar("INSERT INTO materiais (nome, quantidade) VALUES ('Corda', 5)")).codigo).toBe('23505');
    s.executar("INSERT INTO materiais (nome, quantidade) VALUES ('Lona', 2)");
    expect(s.executar('SELECT id, nome FROM materiais ORDER BY id').linhas).toEqual([[1, 'Corda'], [3, 'Lona']]);
  });

  it('o tipo confere o valor, em vez de guardar texto numa coluna de número', () => {
    const s = new SessaoPg(motor, cluster(), 'almoxarifado', 'clube', { autocommit: true });
    s.executar(TABELA);
    const e = erroDe(() => s.executar("INSERT INTO materiais (nome, quantidade) VALUES ('Corda', 'muitas')"));
    expect(e.codigo).toBe('22P02');
    expect(e.mensagem).toBe('invalid input syntax for type integer: "muitas"');
  });

  it('a transação aborta inteira no primeiro erro, até o rollback', () => {
    const s = new SessaoPg(motor, cluster(), 'almoxarifado', 'clube', { autocommit: false });
    s.executar(TABELA);
    s.commit();
    expect(erroDe(() => s.executar('SELECT * FROM nada')).codigo).toBe('42P01');
    expect(erroDe(() => s.executar('SELECT * FROM materiais')).codigo).toBe('25P02');
    s.rollback();
    expect(s.executar('SELECT * FROM materiais').linhas).toEqual([]);
  });

  it('sem commit, o que a conexão fez não fica para a próxima', () => {
    const c = cluster();
    const a = new SessaoPg(motor, c, 'almoxarifado', 'clube', { autocommit: true });
    a.executar(TABELA);
    const b = new SessaoPg(motor, c, 'almoxarifado', 'clube', { autocommit: false });
    b.executar("INSERT INTO materiais (nome, quantidade) VALUES ('Corda', 3)");
    b.rollback();
    expect(a.executar('SELECT * FROM materiais').linhas).toEqual([]);
    b.executar("INSERT INTO materiais (nome, quantidade) VALUES ('Corda', 3)");
    b.commit();
    expect(a.executar('SELECT nome FROM materiais').linhas).toEqual([['Corda']]);
  });

  it('o log do servidor guarda o erro, o detalhe e o comando', () => {
    const s = new SessaoPg(motor, cluster(), 'almoxarifado', 'clube', { autocommit: true });
    s.executar(TABELA);
    s.executar("INSERT INTO materiais (nome, quantidade) VALUES ('Corda', 3)");
    s.log.splice(0);
    erroDe(() => s.executar('INSERT INTO materiais (nome, quantidade) VALUES ($1, $2)', ['Corda', 5]));
    expect(s.log).toEqual([
      'ERROR:  duplicate key value violates unique constraint "materiais_nome_key"',
      'DETAIL:  Key (nome)=(Corda) already exists.',
      'STATEMENT:  INSERT INTO materiais (nome, quantidade) VALUES ($1, $2)',
    ]);
  });

  it('a linha do erro corta como a libpq, e vem antes do DETAIL', () => {
    const sql = 'SELECT * FROM nada';
    expect(posicaoDoErro(sql, 15)).toBe('LINE 1: SELECT * FROM nada\n                      ^\n');
    const longo = `INSERT INTO materiais (nome, quantidade) VALUES ('Corda', 'muitas')`;
    expect(posicaoDoErro(longo, 59).split('\n')[0]).toMatch(/^LINE 1: \.\.\./);
    expect(mensagemDoErro({ severidade: 'ERROR', codigo: 'x', mensagem: 'm', detalhe: 'd', posicao: 1 }, 'SELECT 1')).toBe('m\nLINE 1: SELECT 1\n        ^\nDETAIL:  d');
  });

  it('a tabela do psql não deixa espaço no fim da linha de dados', () => {
    const t = tabelaDoPsql([{ nome: 'id', tipo: 'integer' }, { nome: 'nome', tipo: 'text' }], [[1, 'Corda']]);
    expect(t).toBe(' id | nome  \n----+-------\n  1 | Corda\n(1 row)\n\n');
  });
});
