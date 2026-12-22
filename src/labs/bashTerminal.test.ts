import { describe, it, expect } from 'vitest';
import { novoTerminal, digitar } from './bashSimulado';
import { sistemaDoCaso } from './casosDeBash';
import { acharSh } from './bashSistema';

/*
  O terminal que o laboratório abre é o bash interativo, e ele difere do
  `bash -c` que as travas comparam em três pontos: a mensagem começa por
  `bash:` sem número de linha, o lugar e as variáveis duram de uma linha para a
  outra, e o `ls` para a tela sai em colunas.
*/

const CASA = '/home/desbravador';

describe('o terminal interativo', () => {
  it('escreve as mensagens sem número de linha', () => {
    const sh = novoTerminal(sistemaDoCaso({}), CASA);
    expect(digitar(sh, 'foo').erro).toBe('bash: foo: command not found\n');
    expect(digitar(sh, 'cd nada').erro).toBe('bash: cd: nada: No such file or directory\n');
    expect(digitar(sh, 'echo a; fi').erro).toBe("bash: syntax error near unexpected token `fi'\nbash: `echo a; fi'\n");
  });

  it('guarda o lugar, as variáveis e o disco de uma linha para a outra', () => {
    const sh = novoTerminal(sistemaDoCaso({ pastas: ['fichas'] }), CASA);
    digitar(sh, 'cd fichas; total=3');
    expect(digitar(sh, 'pwd; echo $total').saida).toBe(`${CASA}/fichas\n3\n`);
    digitar(sh, 'echo oi > nota.txt');
    expect(acharSh(sh.sis.disco, `${CASA}/fichas/nota.txt`)?.conteudo).toBe('oi\n');
  });

  it('o ls para a tela sai em colunas, e no cano um por linha', () => {
    const sh = novoTerminal(sistemaDoCaso({ arquivos: { 'a.txt': '', 'b.txt': '', 'c.txt': '' } }), CASA);
    expect(digitar(sh, 'ls').saida).toBe('a.txt  b.txt  c.txt\n');
    expect(digitar(sh, 'ls | cat').saida).toBe('a.txt\nb.txt\nc.txt\n');
  });

  it('o laço que não para é interrompido, e o terminal continua', () => {
    const sh = novoTerminal(sistemaDoCaso({}), CASA);
    const r = digitar(sh, 'while true; do :; done', { limiteDePassos: 2000 });
    expect(r.interrompido).toBe(true);
    expect(r.erro).toContain('[simulador]');
    expect(digitar(sh, 'echo ainda').saida).toBe('ainda\n');
  });

  it('o read lê o que se digitar, e o -p só aparece no terminal', () => {
    const sh = novoTerminal(sistemaDoCaso({}), CASA);
    const r = digitar(sh, 'read -p "nome? " n; echo "oi $n"', { entrada: 'Ana\n' });
    expect(r.erro).toBe('nome? ');
    expect(r.saida).toBe('oi Ana\n');
  });
});
