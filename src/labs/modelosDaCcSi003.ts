/**
 * Os programas com que cada lição de fazer da CC-SI003 abre.
 *
 * Cada um traz o defeito da lição — o import que sobra, o erro ignorado, a
 * main que não espera ninguém, o canal que nunca fecha, o total que perde
 * somas — e o enunciado num comentário no topo, que é onde ele fica à vista
 * enquanto se escreve. As soluções moram em `referenciasDaCcSi003.ts`, longe
 * da tela.
 */

export const GO_MOD = 'module clube\n\ngo 1.24.7\n';

/* 1. Compilar num binário só */
export const MODELO_COMPILAR = `// As unidades do Clube Pioneiros.
//
// 1. Esta pasta ainda não é um módulo: crie o go.mod com
//      go mod init clube
// 2. Compile com go build. O Go recusa o programa por duas linhas que
//    estão sobrando. Conserte as duas.
// 3. Rode o binário que o go build deixou: ./clube
//    A saída tem de ser:
//      Clube Pioneiros
//      1. Águia
//      2. Falcão
//      3. Gavião
//      4. Tucano
//      4 unidades
// 4. O computador da secretaria é Windows. Gere o binário dele daqui:
//      GOOS=windows go build
package main

import (
	"fmt"
	"os"
)

func main() {
	unidades := []string{"Águia", "Falcão", "Gavião", "Tucano"}
	total := 0
	fmt.Println("Clube Pioneiros")
	for i, u := range unidades {
		fmt.Printf("%d. %s\\n", i+1, u)
	}
	fmt.Println(len(unidades), "unidades")
}
`;

/* 2. Erros como valor de volta */
export const MODELO_ERROS = `// As idades da ficha de inscrição chegam pelo teclado, uma pessoa por
// linha: nome,idade. Este programa joga fora o erro do strconv.Atoi com o _,
// e uma idade escrita por extenso vira 0, calada.
//
// Em Go o erro não é lançado: ele volta como o último valor da função.
// 1. Escreva a função
//      func lerIdade(texto string) (int, error)
//    que devolve um erro quando o texto não é um número e quando a idade
//    fica fora de 6 a 99 anos.
// 2. No main, confira o erro de cada linha. Com erro, escreva no lugar da
//    pessoa:
//      linha 2: idade inválida: "doze"
//      linha 5: idade fora do intervalo: 130
//    (o texto entre aspas sai com %q, e o erro inteiro com %v)
// 3. No fim, escreva quantas linhas tiveram erro:
//      3 de 5 linhas com erro
package main

import (
	"bufio"
	"fmt"
	"os"
	"strconv"
	"strings"
)

func main() {
	leitor := bufio.NewScanner(os.Stdin)
	for leitor.Scan() {
		partes := strings.Split(leitor.Text(), ",")
		idade, _ := strconv.Atoi(partes[1])
		fmt.Printf("%s: %d anos\\n", partes[0], idade)
	}
}
`;

export const ENTRADA_ERROS = 'Ana,12\nBruno,doze\nCarla,15\nDavi,\nElisa,130\n';

/* 3. Rotinas leves */
export const MODELO_ROTINAS = `// O aviso do acampamento vai para as quatro unidades. Entregar um aviso
// leva 300 milissegundos — o time.Sleep faz o papel da internet.
//
// O go na frente da chamada põe cada aviso numa rotina leve, e as quatro
// andam ao mesmo tempo. Mas rode: o programa termina antes de qualquer aviso
// chegar. Quando a main acaba, o programa acaba, e leva as rotinas junto.
//
// 1. Rode como está e veja o que sai (e o que não sai).
// 2. Faça a main esperar as quatro rotinas com um sync.WaitGroup:
//    Add antes do go, Done quando o aviso termina, Wait antes de escrever
//    o total. Esperar com time.Sleep na main não vale: é chutar quanto
//    tempo as rotinas vão levar.
// 3. Os quatro avisos têm de aparecer, em qualquer ordem, e depois:
//      todos avisados em 300ms
//    Em fila, um depois do outro, seriam 1.2s.
package main

import (
	"fmt"
	"time"
)

func avisar(unidade string) {
	time.Sleep(300 * time.Millisecond) // o tempo de o aviso chegar
	fmt.Println("aviso entregue:", unidade)
}

func main() {
	inicio := time.Now()
	unidades := []string{"Águia", "Falcão", "Gavião", "Tucano"}
	for _, u := range unidades {
		go avisar(u)
	}
	fmt.Println("todos avisados em", time.Since(inicio).Round(10*time.Millisecond))
}
`;

/* 4. Canais */
export const DADOS_CANAIS = `package main

// Os pontos de cada unidade na gincana, prova por prova.
var pontos = map[string][]int{
	"Águia":  {12, 8, 15, 10},
	"Falcão": {9, 14, 11, 13},
	"Gavião": {15, 7, 9, 12},
	"Tucano": {10, 10, 13, 8},
}
`;

export const DADOS_CANAIS_VARIANTE = `package main

var pontos = map[string][]int{
	"Coruja":  {7, 7, 8},
	"Lobo":    {10, 2, 9},
	"Onça":    {3, 15, 5},
	"Tatu":    {6, 6, 6},
	"Raposa":  {1, 1, 30},
}
`;

export const MODELO_CANAIS = `// Cada rotina soma os pontos de uma unidade e manda o resultado pelo canal.
// A main recebe os resultados, ordena e escreve o placar:
//      1. Falcão: 47 pontos
//      2. Águia: 45 pontos
//      3. Gavião: 43 pontos
//      4. Tucano: 41 pontos
// Os pontos moram em dados.go.
//
// 1. Rode como está: o programa trava. O for ... range num canal só termina
//    quando o canal é fechado, e ninguém fecha este. O Go percebe que todo
//    mundo está esperando e encerra com "deadlock".
// 2. Conserte. Há dois jeitos: receber exatamente uma vez por unidade, ou
//    fechar o canal quando as rotinas terminarem (um WaitGroup e uma rotina
//    que espera e chama close). Os resultados passam pelo canal, e não por
//    uma variável que as rotinas escrevem.
package main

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
	for r := range saida {
		lista = append(lista, r)
	}

	sort.Slice(lista, func(i, j int) bool { return lista[i].total > lista[j].total })
	for i, r := range lista {
		fmt.Printf("%d. %s: %d pontos\\n", i+1, r.unidade, r.total)
	}
}
`;

/* 5. Condição de corrida */
export const MODELO_CORRIDA = `// As presenças do mês chegam das quatro unidades ao mesmo tempo, e cada
// rotina soma as da sua unidade no total do clube. São 10000 por unidade: o
// total tem de ser 40000.
//
// O total++ parece uma coisa só, mas são três: ler o total, somar 1 e
// escrever de volta. Duas rotinas que leem o mesmo número escrevem o mesmo
// número, e uma das somas some.
//
// 1. Rode com o detector de corrida ligado:
//      go run -race .
//    Ele aponta as duas linhas que mexem no total sem combinar a vez.
// 2. Conserte sem tirar as rotinas: um sync.Mutex em volta do total++, um
//    contador do sync/atomic, ou um canal.
// 3. Rode de novo com -race: nenhum aviso, e
//      presenças: 40000
package main

import (
	"fmt"
	"sync"
)

func main() {
	total := 0
	var wg sync.WaitGroup
	for u := 0; u < 4; u++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for i := 0; i < 10000; i++ {
				total++
			}
		}()
	}
	wg.Wait()
	fmt.Println("presenças:", total)
}
`;

/* 6. Sequencial contra concorrente */
export const DADOS_TEMPO = `package main

// Até onde procurar primos. Mude e rode de novo: os dois tempos mudam juntos.
const limite = 8000
`;

export const DADOS_TEMPO_VARIANTE = `package main

const limite = 12000
`;

export const COMPARACAO_INICIAL = `Sequencial:
Concorrente:

Por que um levou menos que o outro:
`;

export const MODELO_TEMPO = `// Contar os primos até o limite de dados.go é trabalho de conta pura: sem
// espera, sem internet. A versão sequencial já está escrita.
//
// 1. Escreva contarConcorrente: divida o intervalo de 2 até o limite em
//    quatro pedaços, conte cada pedaço numa rotina e junte as quatro
//    contagens — por um canal, ou por um WaitGroup com um Mutex.
// 2. Meça as duas versões com time.Now e time.Since, e escreva:
//      primos até 8000: 1007 (sequencial, 2.83ms)
//      primos até 8000: 1007 (concorrente, 771µs)
//    Os tempos saem do relógio: o seu número é o que o programa medir.
//    Arredonde com .Round(time.Microsecond).
// 3. Em comparacao.txt, escreva os dois tempos que o programa mediu e por
//    que a versão concorrente levou menos.
package main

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

func main() {
	inicio := time.Now()
	n := contarSequencial()
	fmt.Printf("primos até %d: %d (sequencial, %v)\\n", limite, n, time.Since(inicio).Round(time.Microsecond))
}
`;

/* 7. Concorrência não é paralelismo */
export const MODELO_NUCLEOS = `// O mesmo trabalho da lição anterior, contado de dois jeitos. Este programa
// já está pronto: a lição é rodar e explicar.
//
// O Go usa tantos núcleos do processador quantos o GOMAXPROCS mandar — por
// padrão, todos. Com GOMAXPROCS=1 as rotinas continuam existindo e se
// revezando (concorrência), mas só uma anda de cada vez (sem paralelismo).
//
// 1. Compile com go build e rode ./clube.
// 2. Rode de novo com um núcleo só:
//      GOMAXPROCS=1 ./clube
// 3. Em explicacao.txt, escreva os tempos da versão concorrente nos dois
//    casos, o que mudou entre eles, e um exemplo do dia a dia que mostre a
//    diferença entre fazer várias coisas ao mesmo tempo e revezar entre
//    elas.
package main

import (
	"fmt"
	"runtime"
	"sync"
	"time"
)

const limite = 8000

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

func contarConcorrente() int {
	const partes = 4
	pedaco := limite / partes
	contagens := make(chan int)
	var wg sync.WaitGroup
	for p := 0; p < partes; p++ {
		de, ate := 2+p*pedaco, 2+(p+1)*pedaco
		if p == partes-1 {
			ate = limite + 1
		}
		wg.Add(1)
		go func() {
			defer wg.Done()
			contagens <- contar(de, ate)
		}()
	}
	go func() {
		wg.Wait()
		close(contagens)
	}()
	total := 0
	for c := range contagens {
		total += c
	}
	return total
}

func main() {
	fmt.Println("núcleos em uso:", runtime.GOMAXPROCS(0))

	inicio := time.Now()
	n := contar(2, limite+1)
	fmt.Printf("sequencial: %d primos em %v\\n", n, time.Since(inicio).Round(time.Microsecond))

	inicio = time.Now()
	n = contarConcorrente()
	fmt.Printf("concorrente: %d primos em %v\\n", n, time.Since(inicio).Round(time.Microsecond))
}
`;

export const EXPLICACAO_INICIAL = `Com todos os núcleos, a versão concorrente levou:
Com GOMAXPROCS=1, a versão concorrente levou:

O que mudou entre os dois:

Um exemplo do dia a dia:
`;
