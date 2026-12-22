import { describe, it, expect } from 'vitest';
import { TOPICOS_DE_BASH } from './bash';
import { arquivosDoExemploBash, sessaoDoExemploBash, terminalDoExemploBash } from '../labs/exemploDeBash';
import { bashDisponivel, normalizarBash, rodarNoBash } from '../labs/bashDeVerdade';

/*
  Os exemplos da teoria da CC-IE001, rodando — no simulador sempre, e no bash
  5.2.21 de verdade no CI.

  É a trava dos exemplos das outras veredas de terminal, pelo motivo escrito
  lá: escrever de cabeça o que um comando escreve erra por pouco e com
  frequência — a largura do `uniq -c`, a ordem do `sort -rn` no empate, as
  aspas da mensagem do `ls`. Nada disso se acerta de memória.

  No bash de verdade a sessão inteira roda num processo só, para o `cd`, o
  `export` e as variáveis valerem de uma linha para a seguinte, como no
  terminal. Lá o erro do próprio bash vem com o número da linha do script
  ("bash: line 12:"), e o terminal interativo não escreve número nenhum: a
  comparação o tira. O dono e a hora do `ls -l` saem dos dois lados, pela
  regra de `normalizarBash`.
*/

const deBash = TOPICOS_DE_BASH.filter(t => t.exemploComo === 'bash');

describe('os exemplos de Bash da teoria', () => {
  it('existem — a lista vazia aprovaria tudo sem conferir nada', () => {
    expect(deBash.length).toBeGreaterThanOrEqual(24);
    const semTerminal = TOPICOS_DE_BASH.filter(t => t.exemploComo !== 'bash');
    /* Só os do cron ficam fora: o cron é um serviço, e esperar a hora dele não cabe num quadro. */
    expect(semTerminal.map(t => t.id)).toEqual(['tarefa-agendada', 'cinco-campos', 'ambiente-do-cron']);
  });

  it.each(deBash.map(t => [t.id, t] as const))('%s: o terminal é o que a lição mostra', (_, t) => {
    expect(terminalDoExemploBash(t.exemplo!, { pedidos: t.exemploPedidos })).toBe(t.exemploSaida);
  });

  /* Os exemplos que existem para mostrar uma armadilha mostram a armadilha acontecendo. */
  it('os exemplos mostram o que prometem', () => {
    const saida = (id: string) => deBash.find(x => x.id === id)!.exemploSaida!;
    expect(saida('cabecalho')).toContain(' produto');
    expect(saida('cortar-e-contar')).not.toContain('produto');
    expect(saida('sort-por-cima')).toContain('0 cardapio.txt');
    expect(saida('redirecionar').split('\n').slice(-1)[0]).toBe('só isto');
    expect(saida('saida-e-erro')).toMatch(/2> erros.txt\ncardapio.txt\n/);
    expect(saida('e-ou')).toContain("não achei");
    expect(saida('executavel')).toContain('Permission denied');
    expect(saida('executavel')).toContain('cantina fechada');
    expect(saida('executavel')).toContain('fechamento.sh: command not found');
    expect(saida('ambiente')).toMatch(/preço: \n[\s\S]*preço: 6/);
    expect(saida('rodar-duas-vezes').split('\n')).toContain('logs');
    expect(saida('filtrar').split('\n').slice(1)).toEqual(['sol.distribuidora.com.br', 'verde@hortifruti']);
    expect(saida('laco')).toContain('não achei bebidas.txt');
  });
});

describe.runIf(bashDisponivel())('os exemplos de Bash da teoria, no bash de verdade', () => {
  it.each(deBash.map(t => [t.id, t] as const))('%s: o bash de verdade escreve o mesmo', (_, t) => {
    const op = { pedidos: t.exemploPedidos };
    const r = rodarNoBash(arquivosDoExemploBash(t.exemplo!, op), sessaoDoExemploBash(t.exemplo!, op));
    const deVerdade = normalizarBash(r.saida).replace(/^bash: line \d+: /gm, 'bash: ').replace(/\n+$/, '');
    expect(normalizarBash(terminalDoExemploBash(t.exemplo!, op))).toBe(deVerdade);
  });
});
