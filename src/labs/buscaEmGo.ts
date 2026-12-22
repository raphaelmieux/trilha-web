/**
 * A busca nas fichas do campori em Go: o programa inteiro da CC-SI005, do
 * jeito que a última lição o deixa — as opções do pacote flag, o arquivo lido
 * pelo Scanner, a tabela de dispersão própria e o tempo de cada metade. É o
 * irmão de buscaEmCpp.ts e de buscaEmRust.ts, e faz o mesmo.
 *
 * A memória sai do runtime.ReadMemStats depois de um runtime.GC(): o que
 * ainda está vivo, que é o que o HeapAlloc diz. A dispersão é em uint32, pelo
 * motivo escrito em buscaEmCpp.ts.
 *
 * É também o programa contra o qual o heap e o relógio do simulador de Go
 * foram medidos (goHeap.test.ts): mudar o que ele guarda muda o que a trava
 * confere.
 */
export const BUSCA_EM_GO = `package main

import (
	"bufio"
	"flag"
	"fmt"
	"os"
	"runtime"
	"strconv"
	"strings"
	"time"
)

type Ficha struct {
	ID      int
	Nome    string
	Unidade string
	Idade   int
}

// A tabela de dispersão: cada balde guarda as posições das fichas cujo
// nome cai nele.
type Tabela struct {
	baldes [][]int
	fichas []Ficha
}

func NovaTabela(n int) *Tabela {
	return &Tabela{baldes: make([][]int, n)}
}

func dispersao(s string) uint32 {
	var h uint32 = 5381
	for i := 0; i < len(s); i++ {
		h = h*33 ^ uint32(s[i])
	}
	return h
}

func (t *Tabela) Inserir(f Ficha) {
	b := int(dispersao(f.Nome) % uint32(len(t.baldes)))
	t.baldes[b] = append(t.baldes[b], len(t.fichas))
	t.fichas = append(t.fichas, f)
}

func (t *Tabela) Buscar(nome string) []*Ficha {
	var achadas []*Ficha
	for _, p := range t.baldes[dispersao(nome)%uint32(len(t.baldes))] {
		if t.fichas[p].Nome == nome {
			achadas = append(achadas, &t.fichas[p])
		}
	}
	return achadas
}

func main() {
	arquivo := flag.String("arquivo", "", "o arquivo das fichas")
	nome := flag.String("nome", "", "o nome a procurar")
	consultas := flag.String("consultas", "", "um arquivo com um nome por linha")
	flag.Parse()
	if *arquivo == "" {
		fmt.Fprintln(os.Stderr, "uso: busca --arquivo fichas.csv (--nome NOME | --consultas nomes.txt)")
		os.Exit(2)
	}
	f, err := os.Open(*arquivo)
	if err != nil {
		fmt.Fprintln(os.Stderr, "busca:", err)
		os.Exit(1)
	}
	defer f.Close()

	inicio := time.Now()
	tabela := NovaTabela(1024)
	ignoradas := 0
	leitor := bufio.NewScanner(f)
	leitor.Scan()
	for leitor.Scan() {
		p := strings.Split(leitor.Text(), ";")
		if len(p) != 4 {
			ignoradas++
			continue
		}
		id, e1 := strconv.Atoi(p[0])
		idade, e2 := strconv.Atoi(p[3])
		if e1 != nil || e2 != nil {
			ignoradas++
			continue
		}
		tabela.Inserir(Ficha{id, p[1], p[2], idade})
	}
	fmt.Printf("%d fichas carregadas em %d µs\\n", len(tabela.fichas), time.Since(inicio).Microseconds())
	if ignoradas > 0 {
		fmt.Fprintf(os.Stderr, "busca: %d linhas ignoradas\\n", ignoradas)
	}

	if *nome != "" {
		achadas := tabela.Buscar(*nome)
		if len(achadas) == 0 {
			fmt.Println("nenhuma ficha com o nome", *nome)
		}
		for _, a := range achadas {
			fmt.Printf("%d | %s | %s | %d anos\\n", a.ID, a.Nome, a.Unidade, a.Idade)
		}
	} else if *consultas != "" {
		lista, err := os.Open(*consultas)
		if err != nil {
			fmt.Fprintln(os.Stderr, "busca:", err)
			os.Exit(1)
		}
		defer lista.Close()
		inicio2 := time.Now()
		total, achados := 0, 0
		lc := bufio.NewScanner(lista)
		for lc.Scan() {
			total++
			if len(tabela.Buscar(lc.Text())) > 0 {
				achados++
			}
		}
		fmt.Printf("%d de %d nomes encontrados em %d µs\\n", achados, total, time.Since(inicio2).Microseconds())
	}

	runtime.GC()
	var m runtime.MemStats
	runtime.ReadMemStats(&m)
	fmt.Printf("memória em uso: %d KiB, rotinas: %d\\n", m.HeapAlloc/1024, runtime.NumGoroutine())
	runtime.KeepAlive(tabela)
}
`;
