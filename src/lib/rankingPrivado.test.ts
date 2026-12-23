import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getPublicName, FORMAS_DE_NOME, type FormaDeNome } from '../types';

/*
  O ranking aplica no banco a forma de nome que cada um escolheu, e só
  responde a quem entrou.

  A função devolvia o nome inteiro e a forma ao lado, e quem aplicava a forma
  era a tela: o "Anônimo" e as iniciais existiam só no desenho, e o nome
  completo estava na resposta. E ela era concedida a `anon`, então a chave
  publicável, que vai dentro do pacote servido a qualquer visitante, bastava
  para pedir a lista inteira. Nada disso estoura: a tela mostra o nome certo,
  e é por isso que durou.

  A trava lê a última migration que define o `leaderboard`, que é a que o banco
  fica tendo depois do `db push` — a regra de `ofensiva.test.ts` e de
  `xp.test.ts`, pelo motivo escrito lá.
*/
const PASTA = resolve(__dirname, '../../supabase/migrations');
const migrations = readdirSync(PASTA).filter(f => f.endsWith('.sql')).sort();
const doRanking = migrations
  .filter(f => /create or replace function public\.leaderboard\(/.test(readFileSync(join(PASTA, f), 'utf8')));
const ultima = doRanking[doRanking.length - 1] ?? 'nenhuma';
const fonte = readFileSync(join(PASTA, ultima), 'utf8');
/* Sem os comentários: o que conta é o que o Postgres executa. */
const codigo = fonte.replace(/\/\*[\s\S]*?\*\//g, '').replace(/--.*$/gm, '');
const depoisDela = migrations
  .filter(f => f >= ultima)
  .map(f => readFileSync(join(PASTA, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/--.*$/gm, ''))
  .join('\n');

describe('o ranking não entrega mais do que cada um escolheu mostrar', () => {
  /* Se o leitor deixasse de achar a função, as travas abaixo confeririam nada. */
  it('acha a função na última migration que a define', () => {
    expect(doRanking.length).toBeGreaterThan(0);
    expect(codigo).toMatch(/returns table\s*\(/);
  });

  it('não devolve o nome nem a foto crus', () => {
    expect(codigo, 'o nome sai como coluna solta, inteiro').not.toMatch(/^\s*p\.display_name\s*,\s*$/m);
    expect(codigo, 'a foto sai como coluna solta, mesmo de quem é anônimo').not.toMatch(/^\s*p\.avatar_url\s*,\s*$/m);
    expect(codigo, 'a forma sai crua, e a tela aplicaria as iniciais duas vezes').not.toMatch(/^\s*p\.public_name_form\s*,\s*$/m);
  });

  it('aplica cada forma de nome no banco', () => {
    for (const forma of FORMAS_DE_NOME.filter(f => f !== 'anonymous')) {
      expect(codigo, `a forma '${forma}' não aparece na função`).toContain(`when '${forma}'`);
    }
    expect(codigo).toContain(`else 'Anônimo'`);
  });

  /*
    A tela continua passando o nome por `getPublicName`. As iniciais aplicadas
    duas vezes viram uma letra só, então o que volta do banco tem de ser lido
    como veio — e é o que esta conta confere, com a regra da própria tela.
  */
  it('o que volta do banco, passado pela tela, dá o nome que a pessoa escolheu', () => {
    const nome = 'Ana Clara Ribeiro';
    const doBanco: Record<FormaDeNome, string> = { full: nome, first: 'Ana', initials: 'ACR', anonymous: 'Anônimo' };
    expect(codigo).toMatch(/then 'full' else 'anonymous' end/);
    for (const forma of FORMAS_DE_NOME) {
      const volta: FormaDeNome = forma === 'anonymous' ? 'anonymous' : 'full';
      expect(getPublicName({ display_name: doBanco[forma], public_name_form: volta }))
        .toBe(getPublicName({ display_name: nome, public_name_form: forma }));
    }
  });

  it('só quem entrou pode chamar', () => {
    expect(fonte).toMatch(/revoke all on function public\.leaderboard\(text\) from public, anon;/);
    expect(depoisDela, 'o ranking voltou a ser concedido a anon')
      .not.toMatch(/grant execute on function public\.leaderboard\(text\) to [^;]*\banon\b/);
  });
});
