import { describe, it, expect } from 'vitest';
import { goRun, compilarGo, executarGo } from './goSimulado';

/**
 * O escalonador do simulador de Go: o relógio de quatro núcleos, as esperas
 * que se sobrepõem e a corrida que acontece de verdade. Os números absolutos
 * são da máquina do simulador; o que se cobra é a razão entre as versões, que
 * é o que o requisito 5 da CC-SI003 manda comparar.
 */

const MOD = 'module clube\n\ngo 1.24\n';
const pasta = (main: string) => ({ 'go.mod': MOD, 'main.go': main });

const CONTAR = `
func primo(n int) bool {
	if n < 2 {
		return false
	}
	for d := 2; d*d <= n; d++ {
		if n%d == 0 {
			return false
		}
	}
	return true
}

func contar(de, ate int) int {
	c := 0
	for n := de; n < ate; n++ {
		if primo(n) {
			c++
		}
	}
	return c
}
`;

function tempoDe(main: string): number {
  const c = compilarGo(pasta(main));
  expect(c.texto).toBe('');
  const r = executarGo(c.programa!, { limitePassos: 20_000_000 });
  expect(r.codigo).toBe(0);
  return r.tempoNs;
}

describe('o relógio do simulador de Go', () => {
  it('quatro rotinas fazendo conta levam perto de um quarto do tempo de uma', () => {
    const seq = tempoDe(`package main
${CONTAR}
func main() {
	total := 0
	for i := 0; i < 4; i++ {
		total += contar(2000, 6000)
	}
	_ = total
}
`);
    const con = tempoDe(`package main

import "sync"
${CONTAR}
func main() {
	var wg sync.WaitGroup
	for i := 0; i < 4; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			contar(2000, 6000)
		}()
	}
	wg.Wait()
}
`);
    expect(seq / con).toBeGreaterThan(3.2);
    expect(seq / con).toBeLessThan(4.1);
  });

  it('com GOMAXPROCS=1 as rotinas se revezam e o ganho some: concorrência sem paralelismo', () => {
    const programa = (procs: string) => `package main

import (
	"runtime"
	"sync"
)
${CONTAR}
func main() {
	${procs}
	var wg sync.WaitGroup
	for i := 0; i < 4; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			contar(2000, 6000)
		}()
	}
	wg.Wait()
	_ = runtime.NumCPU()
}
`;
    const quatro = tempoDe(programa(''));
    const um = tempoDe(programa('runtime.GOMAXPROCS(1)'));
    expect(um / quatro).toBeGreaterThan(3.2);
    // pela variável de ambiente, como em GOMAXPROCS=1 ./clube
    const c = compilarGo(pasta(programa('')));
    const r = executarGo(c.programa!, { limitePassos: 20_000_000, ambiente: { GOMAXPROCS: '1' } });
    expect(r.tempoNs / quatro).toBeGreaterThan(3.2);
    const r2 = goRun(pasta(`package main

import (
	"fmt"
	"runtime"
)

func main() {
	fmt.Println(runtime.GOMAXPROCS(2), runtime.GOMAXPROCS(0))
}
`));
    expect(r2.terminal).toBe('4 2\n');
  });

  it('com mais rotinas que núcleos, o ganho para em quatro', () => {
    const seq = tempoDe(`package main
${CONTAR}
func main() {
	for i := 0; i < 8; i++ {
		contar(2000, 4000)
	}
}
`);
    const con = tempoDe(`package main

import "sync"
${CONTAR}
func main() {
	var wg sync.WaitGroup
	for i := 0; i < 8; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			contar(2000, 4000)
		}()
	}
	wg.Wait()
}
`);
    expect(seq / con).toBeGreaterThan(3.2);
    expect(seq / con).toBeLessThan(4.1);
  });

  it('esperas em rotinas diferentes se sobrepõem, e em fila se somam', () => {
    const r = goRun(pasta(`package main

import (
	"fmt"
	"sync"
	"time"
)

func main() {
	inicio := time.Now()
	for i := 0; i < 3; i++ {
		time.Sleep(100 * time.Millisecond)
	}
	fmt.Println(time.Since(inicio).Round(time.Millisecond))
	inicio = time.Now()
	var wg sync.WaitGroup
	for i := 0; i < 3; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			time.Sleep(100 * time.Millisecond)
		}()
	}
	wg.Wait()
	fmt.Println(time.Since(inicio).Round(time.Millisecond))
}
`));
    expect(r.saida).toBe('300ms\n100ms\n');
  });
});

describe('a corrida acontece de verdade', () => {
  const contador = (protegido: boolean) => pasta(`package main

import (
	"fmt"
	"sync"
)

func main() {
	total := 0
	var mu sync.Mutex
	var wg sync.WaitGroup
	for i := 0; i < 4; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for j := 0; j < 1000; j++ {
				${protegido ? 'mu.Lock()\n\t\t\t\ttotal++\n\t\t\t\tmu.Unlock()' : 'total++'}
			}
		}()
	}
	wg.Wait()
	fmt.Println(total)
	_ = &mu
}
`);

  it('sem proteção, incrementos somem', () => {
    const r = goRun(contador(false));
    expect(Number(r.saida)).toBeLessThan(4000);
  });

  it('com o mutex, nenhum some', () => {
    expect(goRun(contador(true)).saida).toBe('4000\n');
  });

  it('o -race acusa a corrida e sai com 66; com o mutex, nada', () => {
    const sem = goRun(contador(false), { corrida: true });
    expect(sem.erro).toContain('WARNING: DATA RACE');
    expect(sem.erro).toContain('main.go:17');
    expect(sem.erro).toMatch(/Found 1 data race\(s\)\nexit status 66\n$/);
    const com = goRun(contador(true), { corrida: true });
    expect(com.erro).toBe('');
    expect(com.codigo).toBe(0);
  });
});

describe('o simulador se protege', () => {
  it('o laço sem fim para no limite de passos', () => {
    const r = goRun(pasta(`package main

func main() {
	for {
	}
}
`), { limitePassos: 10000 });
    expect(r.codigo).toBe(-1);
    expect(r.limite).toBe(true);
  });

  it('o go run escreve o exit status do programa que falha', () => {
    const r = goRun(pasta(`package main

import "os"

func main() {
	os.Exit(3)
}
`));
    expect(r.terminal).toBe('exit status 3\n');
  });
});

describe('a conta de 64 bits que o número do JavaScript não guarda', () => {
  const djb2 = (tipo: string) => pasta(`package main

import "fmt"

func dispersao(s string) ${tipo} {
	var h ${tipo} = 5381
	for i := 0; i < len(s); i++ {
		h = h*33 ^ ${tipo}(s[i])
	}
	return h
}

func main() {
	fmt.Println(dispersao("Tiago Castro Moura") % 1024)
}
`);

  it('o djb2 em uint64 para com [simulador], em vez de mandar tudo para o mesmo balde', () => {
    const r = goRun(djb2('uint64'));
    expect(r.terminal).toMatch(/\[simulador\].*2\^53.*uint32/);
  });

  it('em uint32 ele dá a volta como no Go', () => {
    // 2855031821 % 1024, conferido no g++ com o mesmo djb2 em std::uint32_t
    expect(goRun(djb2('uint32')).terminal).toBe('13\n');
  });

  it('a potência de dois grande cabe, e passa', () => {
    expect(goRun(pasta('package main\n\nimport "fmt"\n\nfunc main() {\n\tx := int64(-1) << 63\n\tfmt.Println(x)\n}\n')).terminal).toBe('-9223372036854775808\n');
  });
});
