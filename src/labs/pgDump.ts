import type { BancoPg, ClusterPg, ColunaPg, TabelaPg } from './postgresSimulado';
import type { MotorSqlJs } from './sqliteNoNode';

/**
 * O `pg_dump` do Postgres 16.16, no formato de texto que se restaura com o
 * `psql`. É a cópia de segurança do requisito 7 da CC-IE003, e o formato
 * importa porque é ele que a pessoa vai ler quando o restauro der errado:
 * os blocos de comentário com o nome de cada objeto, o `COPY` com os dados
 * separados por tabulação e o `\.` no fim, o `setval` que devolve a
 * sequência ao ponto em que estava, e as restrições só no fim, depois dos
 * dados.
 *
 * Três coisas do de verdade erram calado se esquecidas:
 *
 * - **o `setval` guarda o número gasto, e não o maior id.** A linha recusada
 *   gastou um número; restaurar com o maior id faria o próximo cadastro
 *   repetir um número que alguém já viu num recibo;
 * - **as restrições vêm depois dos dados**, e é por isso que restaurar por
 *   cima do banco que o aplicativo acabou de criar diz "already exists" em
 *   quase tudo e ainda assim copia os dados: a tabela vazia aceita o COPY;
 * - **a primeira linha útil é o `\restrict`**, com uma chave sorteada a cada
 *   cópia. Ela trava o psql contra comando escondido no arquivo; quem compara
 *   duas cópias vê essa linha mudar sem nada no banco ter mudado.
 */

const VERSAO = '16.16 (Debian 16.16-1.pgdg13+1)';

const deBase64 = (t: string) => Uint8Array.from(atob(t), ch => ch.charCodeAt(0));

/** O tipo como o catálogo o escreve. */
const tipoNoDump = (c: ColunaPg) => c.tipo;

/** Um valor no formato de texto do COPY: \N para o nulo, a barra e a tabulação escapadas. */
function valorDoCopy(v: unknown, c: ColunaPg): string {
  if (v === null || v === undefined) return '\\N';
  if (c.tipo === 'boolean') return v ? 't' : 'f';
  return String(v).replace(/\\/g, '\\\\').replace(/\t/g, '\\t').replace(/\n/g, '\\n').replace(/\r/g, '\\r');
}

const bloco = (nome: string, tipo: string, dono: string) => `--\n-- ${nome}; Type: ${tipo}; Schema: public; Owner: ${dono}\n--\n\n`;

function linhasDaTabela(motor: MotorSqlJs, banco: BancoPg, t: TabelaPg): string[] {
  if (!banco.sqlite) return [];
  const db = new motor.Database(deBase64(banco.sqlite));
  try {
    const st = db.prepare(`SELECT ${t.colunas.map(c => `"${c.nome}"`).join(', ')} FROM "${t.nome}" ORDER BY rowid`);
    const out: string[] = [];
    while (st.step()) out.push(st.get().map((v, k) => valorDoCopy(v, t.colunas[k])).join('\t'));
    st.free();
    return out;
  } catch {
    return [];
  } finally {
    db.close();
  }
}

/** A cópia inteira do banco, como o `pg_dump -U dono banco` a escreve na saída. */
export function despejo(motor: MotorSqlJs, cluster: ClusterPg, nomeDoBanco: string, chave: string): string {
  const banco = cluster.bancos[nomeDoBanco];
  const tabelas = [...banco.tabelas].sort((a, b) => a.nome.localeCompare(b.nome));
  const partes: string[] = [
    '--\n-- PostgreSQL database dump\n--\n\n',
    `\\restrict ${chave}\n\n`,
    `-- Dumped from database version ${VERSAO}\n-- Dumped by pg_dump version ${VERSAO}\n\n`,
    "SET statement_timeout = 0;\nSET lock_timeout = 0;\nSET idle_in_transaction_session_timeout = 0;\nSET client_encoding = 'UTF8';\nSET standard_conforming_strings = on;\nSELECT pg_catalog.set_config('search_path', '', false);\nSET check_function_bodies = false;\nSET xmloption = content;\nSET client_min_messages = warning;\nSET row_security = off;\n\n",
  ];
  if (tabelas.length) partes.push("SET default_tablespace = '';\n\nSET default_table_access_method = heap;\n\n");
  const sequenciasDe = (t: TabelaPg) => t.colunas.filter(c => c.serial).map(c => ({ col: c, seq: `${t.nome}_${c.nome}_seq` }));

  for (const t of tabelas) {
    const cols = t.colunas.map(c => {
      const padrao = c.padrao !== undefined && !c.serial ? ` DEFAULT ${c.padrao}` : '';
      return `    ${c.nome} ${tipoNoDump(c)}${padrao}${c.naoNulo ? ' NOT NULL' : ''}`;
    });
    partes.push(bloco(`Name: ${t.nome}`, 'TABLE', t.dono), `CREATE TABLE public.${t.nome} (\n${cols.join(',\n')}\n);\n\n\n`, `ALTER TABLE public.${t.nome} OWNER TO ${t.dono};\n\n`);
    for (const { col, seq } of sequenciasDe(t)) {
      partes.push(
        bloco(`Name: ${seq}`, 'SEQUENCE', t.dono),
        `CREATE SEQUENCE public.${seq}\n    AS ${col.tipo}\n    START WITH 1\n    INCREMENT BY 1\n    NO MINVALUE\n    NO MAXVALUE\n    CACHE 1;\n\n\n`,
        `ALTER SEQUENCE public.${seq} OWNER TO ${t.dono};\n\n`,
        bloco(`Name: ${seq}`, 'SEQUENCE OWNED BY', t.dono),
        `ALTER SEQUENCE public.${seq} OWNED BY public.${t.nome}.${col.nome};\n\n\n`,
      );
    }
  }
  for (const t of tabelas) {
    for (const { col, seq } of sequenciasDe(t)) {
      partes.push(bloco(`Name: ${t.nome} ${col.nome}`, 'DEFAULT', t.dono), `ALTER TABLE ONLY public.${t.nome} ALTER COLUMN ${col.nome} SET DEFAULT nextval('public.${seq}'::regclass);\n\n\n`);
    }
  }
  for (const t of tabelas) {
    const linhas = linhasDaTabela(motor, banco, t);
    partes.push(
      bloco(`Data for Name: ${t.nome}`, 'TABLE DATA', t.dono),
      `COPY public.${t.nome} (${t.colunas.map(c => c.nome).join(', ')}) FROM stdin;\n${linhas.map(l => `${l}\n`).join('')}\\.\n\n\n`,
    );
  }
  for (const t of tabelas) {
    for (const { seq } of sequenciasDe(t)) {
      const v = banco.sequencias[seq] ?? 0;
      partes.push(bloco(`Name: ${seq}`, 'SEQUENCE SET', t.dono), `SELECT pg_catalog.setval('public.${seq}', ${v > 0 ? v : 1}, ${v > 0 ? 'true' : 'false'});\n\n\n`);
    }
  }
  const restricoes = tabelas.flatMap(t => t.colunas.flatMap(c => (c.chave
    ? [{ t, nome: `${t.nome}_pkey`, def: `PRIMARY KEY (${c.nome})` }]
    : c.unica ? [{ t, nome: `${t.nome}_${c.nome}_key`, def: `UNIQUE (${c.nome})` }] : [])))
    .sort((a, b) => `${a.t.nome} ${a.nome}`.localeCompare(`${b.t.nome} ${b.nome}`));
  for (const r of restricoes) {
    partes.push(bloco(`Name: ${r.t.nome} ${r.nome}`, 'CONSTRAINT', r.t.dono), `ALTER TABLE ONLY public.${r.t.nome}\n    ADD CONSTRAINT ${r.nome} ${r.def};\n\n\n`);
  }
  partes.push('--\n-- PostgreSQL database dump complete\n--\n\n', `\\unrestrict ${chave}\n\n`);
  return partes.join('');
}

/** A chave do `\restrict`: 63 letras e algarismos, sorteados a cada cópia. */
export function chaveDoRestrict(semente: number): string {
  const alfabeto = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let x = semente >>> 0 || 1;
  let r = '';
  for (let i = 0; i < 63; i++) {
    x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0;
    r += alfabeto[x % alfabeto.length];
  }
  return r;
}

export type Passo = { sql: string } | { copia: string; dados: string[] } | { meta: string };

/**
 * Um script de psql lido pela entrada, como o `psql < backup.sql` lê: os
 * comentários saem, a linha que começa com barra é um comando do psql, e o
 * COPY leva as linhas que vêm depois dele até o `\.`.
 */
export function roteiroDoPsql(texto: string): Passo[] {
  const passos: Passo[] = [];
  const linhas = texto.split('\n');
  let atual = '';
  let aspas = false;
  for (let i = 0; i < linhas.length; i++) {
    const l = linhas[i];
    if (!atual.trim() && !aspas) {
      if (!l.trim() || l.trim().startsWith('--')) continue;
      if (l.trim().startsWith('\\')) { passos.push({ meta: l.trim() }); continue; }
    }
    const semComentario = aspas ? l : l.replace(/--.*$/, '');
    for (const ch of semComentario) if (ch === "'") aspas = !aspas;
    atual += `${atual ? '\n' : ''}${semComentario}`;
    if (aspas || !/;\s*$/.test(atual)) continue;
    for (const sql of partirNoPontoEVirgula(atual)) {
      if (/^COPY\s[\s\S]*\sFROM\s+stdin$/i.test(sql)) {
        const dados: string[] = [];
        while (++i < linhas.length && linhas[i] !== '\\.') dados.push(linhas[i]);
        passos.push({ copia: sql, dados });
      } else passos.push({ sql });
    }
    atual = '';
  }
  if (atual.trim()) passos.push({ sql: atual.trim() });
  return passos;
}

function partirNoPontoEVirgula(texto: string): string[] {
  const r: string[] = [];
  let atual = '';
  let aspas = false;
  for (const ch of texto) {
    if (ch === "'") aspas = !aspas;
    if (ch === ';' && !aspas) { if (atual.trim()) r.push(atual.trim()); atual = ''; continue; }
    atual += ch;
  }
  if (atual.trim()) r.push(atual.trim());
  return r;
}
