/**
 * As soluções de referência das lições de fazer da CC-SI003.
 *
 * Moram aqui, e não no currículo: gabarito no currículo fica a um import da
 * tela. Duas travas as leem — a do motor (`metasDaCcSi003.test.ts`) e a que
 * roda no Go de verdade (`referenciasDaCcSi003.test.ts`) —, e escritas duas
 * vezes elas divergiriam no primeiro ajuste.
 */

export const REF_COMPILAR = `package main

import "fmt"

func main() {
	unidades := []string{"Águia", "Falcão", "Gavião", "Tucano"}
	fmt.Println("Clube Pioneiros")
	for i, u := range unidades {
		fmt.Printf("%d. %s\\n", i+1, u)
	}
	fmt.Println(len(unidades), "unidades")
}
`;

export const REF_ERROS = `package main

import (
	"bufio"
	"fmt"
	"os"
	"strconv"
	"strings"
)

func lerIdade(texto string) (int, error) {
	n, err := strconv.Atoi(texto)
	if err != nil {
		return 0, fmt.Errorf("idade inválida: %q", texto)
	}
	if n < 6 || n > 99 {
		return 0, fmt.Errorf("idade fora do intervalo: %d", n)
	}
	return n, nil
}

func main() {
	leitor := bufio.NewScanner(os.Stdin)
	linha, erros := 0, 0
	for leitor.Scan() {
		linha++
		partes := strings.Split(leitor.Text(), ",")
		idade, err := lerIdade(partes[1])
		if err != nil {
			erros++
			fmt.Printf("linha %d: %v\\n", linha, err)
			continue
		}
		fmt.Printf("%s: %d anos\\n", partes[0], idade)
	}
	fmt.Printf("%d de %d linhas com erro\\n", erros, linha)
}
`;

export const REF_ROTINAS = `package main

import (
	"fmt"
	"sync"
	"time"
)

func avisar(unidade string) {
	time.Sleep(300 * time.Millisecond)
	fmt.Println("aviso entregue:", unidade)
}

func main() {
	inicio := time.Now()
	unidades := []string{"Águia", "Falcão", "Gavião", "Tucano"}
	var wg sync.WaitGroup
	for _, u := range unidades {
		wg.Add(1)
		go func() {
			defer wg.Done()
			avisar(u)
		}()
	}
	wg.Wait()
	fmt.Println("todos avisados em", time.Since(inicio).Round(10*time.Millisecond))
}
`;

export const REF_CANAIS = `package main

import (
	"fmt"
	"sort"
)

type resultado struct {
	unidade string
	total   int
}

func somar(unidade string, provas []int, saida chan<- resultado) {
	t := 0
	for _, p := range provas {
		t += p
	}
	saida <- resultado{unidade, t}
}

func main() {
	saida := make(chan resultado)
	for u, provas := range pontos {
		go somar(u, provas, saida)
	}

	var lista []resultado
	for range pontos {
		lista = append(lista, <-saida)
	}

	sort.Slice(lista, func(i, j int) bool { return lista[i].total > lista[j].total })
	for i, r := range lista {
		fmt.Printf("%d. %s: %d pontos\\n", i+1, r.unidade, r.total)
	}
}
`;

export const REF_CORRIDA = `package main

import (
	"fmt"
	"sync"
)

func main() {
	total := 0
	var mu sync.Mutex
	var wg sync.WaitGroup
	for u := 0; u < 4; u++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for i := 0; i < 10000; i++ {
				mu.Lock()
				total++
				mu.Unlock()
			}
		}()
	}
	wg.Wait()
	fmt.Println("presenças:", total)
}
`;

export const REF_TEMPO = `package main

import (
	"fmt"
	"time"
)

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

func contarSequencial() int {
	return contar(2, limite+1)
}

func contarConcorrente() int {
	const partes = 4
	pedaco := limite / partes
	contagens := make(chan int)
	for p := 0; p < partes; p++ {
		de, ate := 2+p*pedaco, 2+(p+1)*pedaco
		if p == partes-1 {
			ate = limite + 1
		}
		go func() {
			contagens <- contar(de, ate)
		}()
	}
	total := 0
	for p := 0; p < partes; p++ {
		total += <-contagens
	}
	return total
}

func main() {
	inicio := time.Now()
	n := contarSequencial()
	fmt.Printf("primos até %d: %d (sequencial, %v)\\n", limite, n, time.Since(inicio).Round(time.Microsecond))

	inicio = time.Now()
	n = contarConcorrente()
	fmt.Printf("primos até %d: %d (concorrente, %v)\\n", limite, n, time.Since(inicio).Round(time.Microsecond))
}
`;
