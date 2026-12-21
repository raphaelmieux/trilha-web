import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { TOPICOS_DE_GO } from './go';
import { terminalDoExemploGo, rodarExemploGo, pastaDoExemploGo, ehPedido, lerPedidoGo, PASSOS_PADRAO_GO, MODULO_DO_EXEMPLO_GO } from '../labs/exemploDeGo';
import { goDisponivel, normalizarGo } from '../labs/goDeVerdade';
import { servirNoGo } from '../labs/goHttpDeVerdade';

/*
  Os exemplos da teoria da CC-SI003, rodando — no simulador sempre, e no Go
  1.24.7 de verdade no CI.

  É a trava dos exemplos de C e de C++, pelo motivo escrito lá: escrever de
  cabeça o que um programa escreve erra por pouco e com frequência, e o Go
  escreve coisas que ninguém acerta de memória — a ordem dos dois erros do
  que sobra, o impasse com a pilha, o relatório do detector de corrida.

  Três coisas mudam de uma execução para outra no Go de verdade e saem
  normalizadas dos dois lados: o tempo medido, o relatório inteiro da corrida
  — de que se compara o que ele acusa: as linhas e o código 66; o Go conta
  ora uma corrida, ora duas, a da leitura e a da escrita da mesma linha — e
  o total que a corrida estraga, que às vezes sai certo.
*/

const deGo = TOPICOS_DE_GO.filter(t => t.exemploComo === 'go');
const passosDe = (t: (typeof deGo)[number]) => t.exemploPedidos ?? PASSOS_PADRAO_GO;
const semTempo = (t: string) => t.replace(/\d+(\.\d+)?(ns|µs|ms|s)\b/g, 'D');

/** O que o detector acusa, sem o que muda de uma execução para outra. */
function resumoDaCorrida(t: string): string {
  if (!t.includes('WARNING: DATA RACE')) return t;
  const linhas = [...new Set(t.match(/main\.go:\d+/g) ?? [])].sort().join(',');
  const resto = t.split('\n').filter(l => !/^(=+|WARNING|Read at|Previous|Write at|Goroutine|\s+main\.|\s+\/)/.test(l) && l.trim());
  /* Quantas o detector conta muda de uma execução para outra no Go de verdade: um relatório, ou dois — o da leitura e o da escrita da mesma linha. */
  return `[corrida em ${linhas}]\n${resto.join('\n').replace(/vendas: \d+/, 'vendas: N').replace(/Found \d+ data race/, 'Found N data race')}`;
}

describe('os exemplos de Go da teoria', () => {
  it('existem — a lista vazia aprovaria tudo sem conferir nada', () => {
    expect(deGo.length).toBeGreaterThanOrEqual(18);
    expect(deGo.filter(t => passosDe(t).some(ehPedido)).length).toBeGreaterThanOrEqual(2);
    const semExemplo = TOPICOS_DE_GO.filter(t => !t.exemplo);
    expect(deGo.length + semExemplo.length).toBe(TOPICOS_DE_GO.length);
  });

  it.each(deGo.map(t => [t.id, t] as const))('%s: o terminal é o que a lição mostra', (_, t) => {
    expect(terminalDoExemploGo(t.exemplo!, { entrada: t.exemploEntrada, passos: t.exemploPedidos })).toBe(t.exemploSaida);
  });

  /* Os exemplos de erro existem para mostrar que nada rodou, e os de tempo, a diferença. */
  it('os exemplos mostram o que prometem', () => {
    const saida = (id: string) => deGo.find(x => x.id === id)!.exemploSaida!;
    expect(saida('o-que-sobra')).not.toContain('$ ./cantina');
    expect(saida('o-que-sobra')).toContain('imported and not used');
    expect(saida('rotina')).not.toContain('pastel pronto');
    expect(saida('impasse')).toContain('all goroutines are asleep - deadlock!');
    expect(saida('corrida')).toContain('WARNING: DATA RACE');
    expect(saida('mutex')).not.toContain('WARNING');
    expect(saida('mutex')).toContain('vendas: 2000');
    const tempo = (t: string) => Number(t.replace('µs', ''));
    const [seq, con] = [...saida('sequencial-e-concorrente').matchAll(/em (\d+µs)/g)].map(m => tempo(m[1]));
    expect(seq / con).toBeGreaterThan(2.5);
    const [todos, um] = [...saida('gomaxprocs').matchAll(/em (\d+µs)/g)].map(m => tempo(m[1]));
    expect(um / todos).toBeGreaterThan(2.5);
    expect(saida('codigo-de-status')).toContain('← 400 Bad Request');
  });
});

/** Os comandos rodados numa pasta de verdade, cada um com o que o terminal mostraria. */
function rodarNoGoDeVerdade(codigo: string, passos: string[], entrada: string): string[] {
  const d = realpathSync(mkdtempSync(join(tmpdir(), 'goex-')));
  try {
    for (const [nome, fonte] of Object.entries(pastaDoExemploGo(codigo))) writeFileSync(join(d, nome), fonte);
    const env = { ...process.env, LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8', GOFLAGS: '-buildvcs=false', GOTOOLCHAIN: 'local' };
    const textos: string[] = [];
    for (const passo of passos) {
      const r = spawnSync('bash', ['-c', `${passo} 2>&1`], { cwd: d, env: { ...env, CGO_ENABLED: passo.includes('-race') ? '1' : '0' }, input: entrada, encoding: 'utf8', timeout: 180000 });
      textos.push(normalizarGo(r.stdout ?? '', d).replace(/\n+$/, ''));
      if (passo.startsWith('go ') && r.status !== 0 && !passo.startsWith('go run')) break;
    }
    return textos;
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
}

describe.runIf(goDisponivel())('os exemplos de Go no Go de verdade', () => {
  it.each(deGo.map(t => [t.id, t] as const))('%s', async (_, t) => {
    const passos = passosDe(t);
    const sim = rodarExemploGo(t.exemplo!, { entrada: t.exemploEntrada, passos });
    const entrada = (t.exemploEntrada ?? []).map(l => `${l}\n`).join('');
    if (passos.some(ehPedido)) {
      /* O serviço: as respostas que o Go de verdade dá aos mesmos pedidos. */
      const pedidos = passos.filter(ehPedido).map(lerPedidoGo).map(q => ({ ...q, cabecalhos: q.corpo ? [['Content-Type', 'application/json'] as [string, string]] : [] }));
      const go = await servirNoGo(pastaDoExemploGo(t.exemplo!), pedidos);
      expect(go.compilacao).toBe('');
      const doGo = go.respostas.map(r => ('falha' in r ? '✕ sem resposta' : `← ${r.status}\n${r.corpo.replace(/\n+$/, '')}`));
      const doSim = sim.filter(s => ehPedido(s.passo)).map(s => {
        const [, status] = /← (\d+)/.exec(s.texto) ?? [];
        const r = s.texto.split('\n').slice(2).join('\n');
        return status ? `← ${status}\n${r}` : '✕ sem resposta';
      });
      /* O corpo do simulador vem arrumado para o quadro; o do Go, cru. Compara-se o JSON lido dos dois. */
      const lido = (x: string) => { const [st, ...c] = x.split('\n'); const t2 = c.join('\n'); try { return `${st}\n${JSON.stringify(JSON.parse(t2))}`; } catch { return x; } };
      expect(doSim.map(lido)).toEqual(doGo.map(lido));
      return;
    }
    const go = rodarNoGoDeVerdade(t.exemplo!, passos, entrada);
    const doSim = sim.map(s => normalizarGo(s.texto.split('\n').slice(1).join('\n')));
    expect(doSim.map(x => resumoDaCorrida(semTempo(x))), MODULO_DO_EXEMPLO_GO).toEqual(go.map(x => resumoDaCorrida(semTempo(x))));
  }, 300000);
});
