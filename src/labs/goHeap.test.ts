import { describe, it, expect } from 'vitest';
import { compilarGo, goRun } from './goSimulado';
import { goDisponivel, rodarNoGo } from './goDeVerdade';
import { BUSCA_EM_GO } from './buscaEmGo';
import { fichasDoCampori, csvDasFichas, nomesParaBuscar } from './fichasDoCampori';

/*
 * O heap e o relógio do simulador de Go para a CC-SI005, conferidos contra o
 * Go 1.24.7. Os números fixos abaixo foram medidos nele; com o Go na máquina
 * (o job `c` do CI), a mesma conta roda nos dois e se compara com folga, porque
 * o HeapAlloc do Go varia uns poucos KiB de uma execução para outra — o GC do
 * começo às vezes ainda não recolheu o que a inicialização deixou.
 */

const MOD = 'module medidas\n\ngo 1.24\n';

const MEDIDAS = `package main

import (
	"fmt"
	"runtime"
	"strconv"
	"strings"
)

type Ficha struct {
	ID      int
	Nome    string
	Unidade string
	Idade   int
}

var guarda any

func med() uint64 {
	runtime.GC()
	var m runtime.MemStats
	runtime.ReadMemStats(&m)
	return m.HeapAlloc
}

func main() {
	var fs []Ficha
	c := -1
	for i := 0; i < 4000; i++ {
		fs = append(fs, Ficha{ID: i})
		if cap(fs) != c {
			c = cap(fs)
			fmt.Print(c, " ")
		}
	}
	fmt.Println()
	var is []int
	c = -1
	for i := 0; i < 40000; i++ {
		is = append(is, i)
		if cap(is) != c {
			c = cap(is)
			fmt.Print(c, " ")
		}
	}
	fmt.Println()
	fs, is = nil, nil

	antes := med()
	var pedacos []string
	for i := 0; i < 1000; i++ {
		linha := fmt.Sprintf("%d;Nome Comprido Numero %d;Arara;12", i, i)
		p := strings.Split(linha, ";")
		pedacos = append(pedacos, p[2])
	}
	guarda = pedacos
	fmt.Println("pedacos", med()-antes)
	guarda = nil

	antes = med()
	mi := map[int]int{}
	for i := 0; i < 4000; i++ {
		mi[i] = i
	}
	guarda = mi
	fmt.Println("mapa de int", med()-antes)
	guarda = nil

	antes = med()
	ms := map[string]int{}
	for i := 0; i < 4000; i++ {
		ms[strconv.Itoa(i+1000000)] = i
	}
	guarda = ms
	fmt.Println("mapa de texto", med()-antes)
	guarda = nil
}
`;

/** O que o Go 1.24.7 escreveu para MEDIDAS. */
const NO_GO = {
  fichas: '1 2 4 8 18 37 85 170 341 682 1194 1706 2389 3242 4266',
  inteiros: '1 2 4 8 16 32 64 128 256 512 848 1280 1792 2560 3408 5120 7168 9216 12288 16384 21504 27648 34816 44032',
  pedacos: 64_416,
  mapaDeInt: 147_824,
  mapaDeTexto: 250_480,
};

interface Medidas { fichas: string; inteiros: string; pedacos: number; mapaDeInt: number; mapaDeTexto: number }

function lerMedidas(saida: string): Medidas {
  const l = saida.split('\n');
  const n = (rotulo: string) => Number(l.find(x => x.startsWith(rotulo))!.slice(rotulo.length + 1));
  return { fichas: l[0].trim(), inteiros: l[1].trim(), pedacos: n('pedacos'), mapaDeInt: n('mapa de int'), mapaDeTexto: n('mapa de texto') };
}

const perto = (a: number, b: number, folga: number) => Math.abs(a - b) <= folga * b;

const fichas = fichasDoCampori();
const DADOS = { 'fichas.csv': csvDasFichas(fichas), 'nomes.txt': nomesParaBuscar(fichas) };
const PASTA = { 'go.mod': 'module busca\n\ngo 1.24\n', 'main.go': BUSCA_EM_GO };
const ARGS = ['--arquivo', 'fichas.csv', '--consultas', 'nomes.txt'];

/** A memória em bytes, e não em KiB, para a comparação ter resolução. */
const emBytes = (fonte: string) => fonte.replace('m.HeapAlloc/1024', 'm.HeapAlloc');

function numeros(saida: string): { carga: number; busca: number; memoria: number } {
  return {
    carga: Number(/carregadas em (\d+) µs/.exec(saida)![1]),
    busca: Number(/encontrados em (\d+) µs/.exec(saida)![1]),
    memoria: Number(/memória em uso: (\d+)/.exec(saida)![1]),
  };
}

describe('o heap do simulador de Go', () => {
  const r = goRun({ 'go.mod': MOD, 'main.go': MEDIDAS });
  const sim = lerMedidas(r.saida ?? '');

  it('a fatia cresce como no Go, com o cabeçalho de 8 bytes do objeto com ponteiros', () => {
    expect(sim.fichas).toBe(NO_GO.fichas);
    expect(sim.inteiros).toBe(NO_GO.inteiros);
  });

  it('o pedaço do Split guarda a linha inteira', () => {
    expect(perto(sim.pedacos, NO_GO.pedacos, 0.01)).toBe(true);
  });

  it('os mapas medem o que a tabela suíça do Go 1.24 ocupa', () => {
    expect(perto(sim.mapaDeInt, NO_GO.mapaDeInt, 0.02)).toBe(true);
    expect(perto(sim.mapaDeTexto, NO_GO.mapaDeTexto, 0.02)).toBe(true);
  });

  it('o campo do MemStats que o simulador não calcula é recusado, e não lido como zero', () => {
    const c = compilarGo({
      'go.mod': MOD,
      'main.go': 'package main\n\nimport (\n\t"fmt"\n\t"runtime"\n)\n\nfunc main() {\n\tvar m runtime.MemStats\n\truntime.ReadMemStats(&m)\n\tfmt.Println(m.TotalAlloc)\n}\n',
    });
    expect(c.ok).toBe(false);
    expect(c.texto).toMatch(/\[simulador\] O campo TotalAlloc existe no runtime\.MemStats/);
  });

  it('a busca do campori ocupa e demora o que ocupa e demora no Go', () => {
    // Medido no Go 1.24.7, mediana de quinze execuções: 1208 µs para carregar,
    // 452 µs para as 2000 consultas, e 528.776 bytes vivos no fim.
    const n = numeros(goRun({ ...PASTA, 'main.go': emBytes(BUSCA_EM_GO) }, { arquivos: DADOS, args: ARGS }).saida ?? '');
    expect(perto(n.memoria, 528_776, 0.02)).toBe(true);
    expect(n.carga).toBeGreaterThan(900);
    expect(n.carga).toBeLessThan(1600);
    expect(n.busca).toBeGreaterThan(300);
    expect(n.busca).toBeLessThan(650);
  });
});

describe.runIf(goDisponivel())('o heap do simulador de Go contra o Go de verdade', () => {
  it('as mesmas medidas, nos dois', () => {
    // O Go às vezes ainda não devolveu, na hora da medida, uns 5 KiB que o
    // runtime pede sozinho — e às vezes dois desses: o mapa de inteiros sai
    // 147.080, 152.296 ou 157.576 conforme a execução. O degrau só soma, então
    // a medida do Go é a menor de quatro execuções, e a folga é um degrau mais
    // 1%. Uma execução só deixou o CI de main vermelho com o simulador certo.
    const execucoes = Array.from({ length: 4 }, () => lerMedidas(rodarNoGo({ 'go.mod': MOD, 'main.go': MEDIDAS }).saida ?? ''));
    const menor = (campo: 'pedacos' | 'mapaDeInt' | 'mapaDeTexto') => Math.min(...execucoes.map(e => e[campo]));
    const real = { ...execucoes[0], pedacos: menor('pedacos'), mapaDeInt: menor('mapaDeInt'), mapaDeTexto: menor('mapaDeTexto') };
    expect(real.fichas).toBe(NO_GO.fichas);
    expect(real.inteiros).toBe(NO_GO.inteiros);
    const sim = lerMedidas(goRun({ 'go.mod': MOD, 'main.go': MEDIDAS }).saida ?? '');
    const folga = (a: number, b: number) => Math.abs(a - b) <= 6 * 1024 + 0.01 * b;
    expect(folga(sim.pedacos, real.pedacos), `${sim.pedacos} e ${real.pedacos}`).toBe(true);
    expect(folga(sim.mapaDeInt, real.mapaDeInt), `${sim.mapaDeInt} e ${real.mapaDeInt}`).toBe(true);
    expect(folga(sim.mapaDeTexto, real.mapaDeTexto), `${sim.mapaDeTexto} e ${real.mapaDeTexto}`).toBe(true);
  }, 120000);

  it('a memória viva da busca do campori, nos dois', () => {
    const pasta = { ...PASTA, 'main.go': emBytes(BUSCA_EM_GO), ...DADOS };
    // A memória do Go é a menor de sete execuções, pelo degrau de cima. O tempo
    // também: a máquina ocupada só acrescenta tempo, nunca tira, e o job que
    // roda isto corre ao lado de outros compiladores. Com a primeira execução
    // só, o CI de main ficou vermelho com o Go levando 2,6 ms onde a mediana é
    // 1,2 — o simulador certo, e a régua torta. Com três, um PR do Docker ficou
    // vermelho com a menor delas passando de 3 ms: o runner ficou ocupado nas
    // três. Sete execuções custam menos de um segundo.
    const execucoes = Array.from({ length: 7 }, () => numeros(rodarNoGo(pasta, { args: ARGS }).saida ?? ''));
    const real = {
      ...execucoes[0],
      memoria: Math.min(...execucoes.map(e => e.memoria)),
      carga: Math.min(...execucoes.map(e => e.carga)),
    };
    const sim = numeros(goRun({ ...PASTA, 'main.go': emBytes(BUSCA_EM_GO) }, { arquivos: DADOS, args: ARGS }).saida ?? '');
    expect(perto(sim.memoria, real.memoria, 0.03)).toBe(true);
    expect(sim.carga).toBeGreaterThan(real.carga / 2);
    expect(sim.carga).toBeLessThan(real.carga * 2);
  }, 120000);
});
