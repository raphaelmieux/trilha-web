import { describe, it, expect } from 'vitest';
import { LICOES_DA_CC_SI003, type LicaoDaCcSi003, type ContextoDoGo } from './metasDaCcSi003';
import { interpretarGo, estadoInicialGo, type EstadoDoGo, type ExecucaoDoGo } from './terminalDoGo';
import * as R from './referenciasDaCcSi003';
import type { PastaGo } from './goSimulado';

/*
  As tarefas da CC-SI003, conferidas como a pessoa as faria: pelo terminal.

  Nenhuma abre verde, e a solução de referência fecha todas — levada pelos
  mesmos comandos que o passo a passo manda digitar. E cada caminho errado
  que uma lição existe para mostrar tem a sua trava: a main que espera com
  time.Sleep, o placar escrito para quatro unidades, a corrida "consertada"
  tirando as rotinas, o tempo copiado do comentário.
*/

class Sessao {
  arquivos: PastaGo;
  estado: EstadoDoGo = estadoInicialGo();
  execucoes: ExecucaoDoGo[] = [];
  constructor(public licao: LicaoDaCcSi003, public entrada = LICOES_DA_CC_SI003[licao].entrada ?? '') {
    this.arquivos = { ...LICOES_DA_CC_SI003[licao].arquivos };
  }
  digitar(linha: string): string {
    const r = interpretarGo(linha, { arquivos: this.arquivos, estado: this.estado, entrada: this.entrada });
    this.estado = r.estado;
    if (r.arquivos) this.arquivos = r.arquivos;
    if (r.execucao) this.execucoes.push(r.execucao);
    return r.terminal.map(t => t.t).join('');
  }
  escrever(nome: string, texto: string) { this.arquivos = { ...this.arquivos, [nome]: texto }; }
  get ctx(): ContextoDoGo { return { arquivos: this.arquivos, execucoes: this.execucoes }; }
  feitas() { return Object.fromEntries(LICOES_DA_CC_SI003[this.licao].metas.map(m => [m.id, m.feita(this.ctx)])); }
  motivos() { return Object.fromEntries(LICOES_DA_CC_SI003[this.licao].metas.map(m => [m.id, m.motivo?.(this.ctx)])); }
}

const todas = (s: Sessao) => Object.values(s.feitas()).every(Boolean);

describe('as lições da CC-SI003 abrem com tudo por fazer', () => {
  for (const licao of Object.keys(LICOES_DA_CC_SI003) as LicaoDaCcSi003[]) {
    it(licao, () => {
      const s = new Sessao(licao);
      expect(LICOES_DA_CC_SI003[licao].metas.filter(m => m.feita(s.ctx)).map(m => m.id)).toEqual([]);
      for (const m of LICOES_DA_CC_SI003[licao].metas) expect(m.passos.length, m.id).toBeGreaterThan(0);
    });
  }
});

describe('o terminal do Go', () => {
  it('pede o go.mod, e o go mod init o escreve', () => {
    const s = new Sessao('compilar');
    expect(s.digitar('go build')).toBe("go: go.mod file not found in current directory or any parent directory; see 'go help modules'\n");
    expect(s.digitar('go run')).toBe('go: no go files listed\n');
    expect(s.digitar('go mod init clube')).toBe('go: creating new go.mod: module clube\ngo: to add module requirements and sums:\n\tgo mod tidy\n');
    expect(s.arquivos['go.mod']).toBe('module clube\n\ngo 1.24.7\n');
    expect(s.digitar('go mod init clube')).toBe('go: /home/desbravador/projeto/go.mod already exists\n');
    expect(s.digitar('go foo')).toBe("go foo: unknown command\nRun 'go help' for usage.\n");
    expect(s.digitar('go version')).toBe('go version go1.24.7 linux/amd64\n');
  });

  it('roda o binário que foi compilado, e não o código do editor', () => {
    const s = new Sessao('compilar');
    s.digitar('go mod init clube');
    s.escrever('main.go', R.REF_COMPILAR);
    expect(s.digitar('go build')).toBe('');
    expect(s.digitar('ls')).toBe('clube  go.mod  main.go\n');
    expect(s.digitar('./clube')).toMatch(/^Clube Pioneiros\n/);
    s.escrever('main.go', R.REF_COMPILAR.replace('Clube Pioneiros', 'Clube Sentinelas'));
    expect(s.digitar('./clube')).toMatch(/^Clube Pioneiros\n/);
    expect(s.digitar('go run .')).toMatch(/^Clube Sentinelas\n/);
    expect(s.digitar('clube')).toMatch(/^clube: command not found\n\[simulador\]/);
  });

  it('gera o binário do Windows, que o Linux não roda', () => {
    const s = new Sessao('compilar');
    s.digitar('go mod init clube');
    s.escrever('main.go', R.REF_COMPILAR);
    expect(s.digitar('GOOS=windows go build')).toBe('');
    expect(s.digitar('ls')).toBe('clube.exe  go.mod  main.go\n');
    expect(s.digitar('./clube.exe')).toBe('bash: ./clube.exe: cannot execute binary file: Exec format error\n');
  });

  it('escreve o exit status só no go run', () => {
    const s = new Sessao('canais');
    const t = s.digitar('go run .');
    expect(t).toMatch(/^fatal error: all goroutines are asleep - deadlock!\n/);
    expect(t).toMatch(/exit status 2\n$/);
    s.digitar('go build');
    expect(s.digitar('./clube')).not.toMatch(/exit status/);
  });

  it('cabeçalho do go run com arquivos é command-line-arguments', () => {
    const s = new Sessao('compilar');
    expect(s.digitar('go run main.go')).toMatch(/^# command-line-arguments\n\.\/main\.go:\d+:\d+: "os" imported and not used\n/);
    expect(s.digitar('go run nada.go')).toBe('stat nada.go: no such file or directory\n');
  });
});

describe('a solução de referência fecha cada lição pelo terminal', () => {
  it('compilar', () => {
    const s = new Sessao('compilar');
    s.digitar('go mod init clube');
    s.digitar('go build');
    s.escrever('main.go', R.REF_COMPILAR);
    s.digitar('go build');
    s.digitar('./clube');
    expect(s.feitas()).toMatchObject({ modulo: true, recusou: true, binario: true, windows: false });
    s.digitar('GOOS=windows go build');
    expect(todas(s)).toBe(true);
  });

  it('erros', () => {
    const s = new Sessao('erros');
    s.digitar('go run .');
    expect(s.feitas()).toMatchObject({ zero: true, devolve: false, confere: false });
    s.escrever('main.go', R.REF_ERROS);
    expect(s.feitas()).toEqual({ zero: true, devolve: true, confere: true });
  });

  it('erros: ignorar o erro com o _ não passa, mesmo com a saída certa', () => {
    const s = new Sessao('erros');
    s.escrever('main.go', R.REF_ERROS.replace('n, err := strconv.Atoi(texto)\n\tif err != nil {', 'n, _ := strconv.Atoi(texto)\n\tif n == 0 {'));
    expect(s.feitas().devolve).toBe(false);
  });

  it('rotinas', () => {
    const s = new Sessao('rotinas');
    s.digitar('go run .');
    expect(s.feitas()).toMatchObject({ sumiu: true, espera: false });
    s.escrever('main.go', R.REF_ROTINAS);
    expect(todas(s)).toBe(true);
  });

  it('rotinas: esperar com time.Sleep na main não vale, nem tirar o go', () => {
    const s = new Sessao('rotinas');
    s.escrever('main.go', R.REF_ROTINAS.replace('wg.Wait()', 'time.Sleep(400 * time.Millisecond)'));
    expect(s.feitas().espera).toBe(false);
    expect(s.motivos().espera).toMatch(/time\.Sleep/);
    s.escrever('main.go', R.REF_ROTINAS.replace('go func() {', 'func() {'));
    expect(s.feitas().espera).toBe(false);
  });

  it('canais', () => {
    const s = new Sessao('canais');
    s.digitar('go run .');
    expect(s.feitas()).toMatchObject({ impasse: true, placar: false });
    s.escrever('main.go', R.REF_CANAIS);
    expect(todas(s)).toBe(true);
  });

  it('canais: receber quatro vezes fixas acerta o clube e erra a variante', () => {
    const s = new Sessao('canais');
    s.escrever('main.go', R.REF_CANAIS.replace('for range pontos {', 'for i := 0; i < 4; i++ {'));
    expect(s.feitas().placar).toBe(false);
    expect(s.motivos().placar).toMatch(/cinco unidades/);
  });

  it('corrida', () => {
    const s = new Sessao('corrida');
    expect(s.digitar('go run -race .')).toContain('WARNING: DATA RACE');
    expect(s.feitas()).toMatchObject({ provocou: true, consertou: false, conferiu: false });
    s.escrever('main.go', R.REF_CORRIDA);
    expect(s.feitas()).toMatchObject({ consertou: true, conferiu: false });
    expect(s.digitar('go run -race .')).toBe('presenças: 40000\n');
    expect(todas(s)).toBe(true);
  });

  it('corrida: tirar as rotinas acaba com a corrida e não passa', () => {
    const s = new Sessao('corrida');
    s.escrever('main.go', R.REF_CORRIDA.replace('go func() {', 'func() {'));
    expect(s.feitas().consertou).toBe(false);
    expect(s.motivos().consertou).toMatch(/rotinas sumiram/);
  });

  it('corrida: o atomic também conserta', () => {
    const s = new Sessao('corrida');
    s.escrever('main.go', `package main

import (
	"fmt"
	"sync"
	"sync/atomic"
)

func main() {
	var total atomic.Int64
	var wg sync.WaitGroup
	for u := 0; u < 4; u++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for i := 0; i < 10000; i++ {
				total.Add(1)
			}
		}()
	}
	wg.Wait()
	fmt.Println("presenças:", total.Load())
}
`);
    expect(s.feitas().consertou).toBe(true);
  });

  it('tempo', () => {
    const s = new Sessao('tempo');
    s.escrever('main.go', R.REF_TEMPO);
    expect(s.feitas()).toMatchObject({ duas: true, rapido: true, comparacao: false });
    const t = s.digitar('go run .');
    const [, seq] = t.match(/sequencial, (\S+)\)/)!;
    const [, con] = t.match(/concorrente, (\S+)\)/)!;
    s.escrever('comparacao.txt', `Sequencial: ${seq}\nConcorrente: ${con}\n\nPor que um levou menos que o outro:\nA conta foi dividida em quatro pedaços, cada rotina contou um pedaço e os quatro núcleos trabalharam ao mesmo tempo.\n`);
    expect(todas(s)).toBe(true);
  });

  it('tempo: o tempo copiado do comentário não passa, nem o número escrito à mão', () => {
    const s = new Sessao('tempo');
    s.escrever('main.go', R.REF_TEMPO);
    s.escrever('comparacao.txt', 'Sequencial: 2.83ms\nConcorrente: 771µs\n\nPor que um levou menos que o outro:\nA conta foi dividida em quatro pedaços e os quatro núcleos trabalharam ao mesmo tempo, cada um no seu.\n');
    expect(s.feitas().comparacao).toBe(false);
    // os tempos escritos à mão: o inicio continua usado, para compilar
    let k = 0;
    const fixo = R.REF_TEMPO.replace(/time\.Since\(inicio\)\.Round\(time\.Microsecond\)/g,
      () => `time.Duration(${k++ === 0 ? 327000 : 102000}) + 0*time.Since(inicio)`);
    s.escrever('main.go', fixo);
    expect(s.feitas()).toMatchObject({ duas: true, rapido: false });
  });

  it('nucleos', () => {
    const s = new Sessao('nucleos');
    s.digitar('go build');
    const t4 = s.digitar('./clube');
    expect(s.feitas()).toMatchObject({ todos: true, um: false, explicacao: false });
    const t1 = s.digitar('GOMAXPROCS=1 ./clube');
    expect(t1).toMatch(/^núcleos em uso: 1\n/);
    const con = (t: string) => t.match(/^concorrente: \d+ primos em (\S+)$/m)![1];
    s.escrever('explicacao.txt', `Com todos os núcleos, a versão concorrente levou: ${con(t4)}
Com GOMAXPROCS=1, a versão concorrente levou: ${con(t1)}

O que mudou entre os dois:
Com um núcleo o programa continua concorrente, as quatro rotinas se revezam, mas deixa de ser paralelo: só uma anda de cada vez.

Um exemplo do dia a dia:
Uma pessoa sozinha que lava a louça e mexe a panela revezando entre as duas faz as duas coisas, mas duas pessoas, cada uma numa tarefa, acabam antes.
`);
    expect(todas(s)).toBe(true);
  });
});
