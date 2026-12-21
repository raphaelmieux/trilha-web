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

/* 8. O projeto — a ferramenta de linha de comando */
export const REF_PROJETO_CLI = `// A ferramenta clube: responde perguntas sobre a lista de membros.
package main

import (
	"bufio"
	"flag"
	"fmt"
	"os"
	"strconv"
	"strings"
)

type Membro struct {
	Nome    string
	Unidade string
	Idade   int
}

// ler devolve os membros do arquivo. A linha com defeito não derruba a
// leitura: o aviso vai para o erro padrão, e as outras seguem.
func ler(caminho string) ([]Membro, error) {
	f, err := os.Open(caminho)
	if err != nil {
		return nil, err
	}
	defer f.Close()
	var membros []Membro
	s := bufio.NewScanner(f)
	linha := 0
	for s.Scan() {
		linha++
		partes := strings.Split(s.Text(), ";")
		if len(partes) != 3 {
			fmt.Fprintf(os.Stderr, "linha %d: esperava 3 campos, veio %d\\n", linha, len(partes))
			continue
		}
		idade, err := strconv.Atoi(partes[2])
		if err != nil {
			fmt.Fprintf(os.Stderr, "linha %d: idade inválida: %q\\n", linha, partes[2])
			continue
		}
		membros = append(membros, Membro{partes[0], partes[1], idade})
	}
	return membros, s.Err()
}

func main() {
	arquivo := flag.String("arquivo", "", "o arquivo dos membros")
	unidade := flag.String("unidade", "", "mostra só os membros desta unidade")
	resumo := flag.Bool("resumo", false, "conta os membros de cada unidade")
	flag.Parse()

	membros, err := ler(*arquivo)
	if err != nil {
		fmt.Fprintln(os.Stderr, "erro:", err)
		os.Exit(1)
	}

	if *resumo {
		contagem := map[string]int{}
		var ordem []string
		for _, m := range membros {
			if contagem[m.Unidade] == 0 {
				ordem = append(ordem, m.Unidade)
			}
			contagem[m.Unidade]++
		}
		for _, u := range ordem {
			fmt.Printf("%s: %d\\n", u, contagem[u])
		}
		return
	}

	total := 0
	for _, m := range membros {
		if *unidade != "" && m.Unidade != *unidade {
			continue
		}
		fmt.Printf("%s (%s, %d anos)\\n", m.Nome, m.Unidade, m.Idade)
		total++
	}
	fmt.Printf("total: %d\\n", total)
}
`;

export const REF_README_CLI = `# clube

A ferramenta que responde perguntas sobre a lista de membros do clube.

## Como usar

Compile uma vez, e rode o binário que fica na pasta:

    go build
    ./clube -arquivo membros.csv

- \`-arquivo membros.csv\` diz de onde ler os membros (uma pessoa por linha: nome;unidade;idade).
- \`-unidade Falcão\` mostra só os membros daquela unidade.
- \`-resumo\` conta quantos membros tem cada unidade.

## Como funciona

O main lê as três opções com o pacote flag e chama a função ler, que abre o
arquivo e devolve os membros. Se o arquivo não existe, ler devolve o erro, e o
main o escreve no erro padrão e termina com o código 1. Uma linha com defeito
não derruba nada: a função avisa qual foi, no erro padrão, e segue para a
próxima. Com -resumo, um mapa conta cada unidade, e uma lista guarda a ordem em
que elas apareceram.
`;

/* 8. O projeto — o serviço HTTP */
export const REF_PROJETO_HTTP = `// O serviço das inscrições do campori.
package main

import (
	"encoding/json"
	"net/http"
	"sync"
)

type Inscricao struct {
	Nome    string \`json:"nome"\`
	Unidade string \`json:"unidade"\`
	Idade   int    \`json:"idade"\`
}

var (
	mu         sync.Mutex
	inscricoes = []Inscricao{}
)

func responder(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}

func acharUnidade(nome string) int {
	for i, u := range unidades {
		if u.Nome == nome {
			return i
		}
	}
	return -1
}

func listarUnidades(w http.ResponseWriter, r *http.Request) {
	mu.Lock()
	defer mu.Unlock()
	responder(w, http.StatusOK, unidades)
}

func umaUnidade(w http.ResponseWriter, r *http.Request) {
	mu.Lock()
	defer mu.Unlock()
	i := acharUnidade(r.PathValue("nome"))
	if i < 0 {
		http.Error(w, "unidade não existe", http.StatusNotFound)
		return
	}
	responder(w, http.StatusOK, unidades[i])
}

func listarInscricoes(w http.ResponseWriter, r *http.Request) {
	mu.Lock()
	defer mu.Unlock()
	responder(w, http.StatusOK, inscricoes)
}

func inscrever(w http.ResponseWriter, r *http.Request) {
	var nova Inscricao
	if err := json.NewDecoder(r.Body).Decode(&nova); err != nil {
		http.Error(w, "o corpo não é JSON: "+err.Error(), http.StatusBadRequest)
		return
	}
	if nova.Nome == "" || nova.Idade < 10 || nova.Idade > 15 {
		http.Error(w, "nome vazio ou idade fora de 10 a 15 anos", http.StatusBadRequest)
		return
	}
	mu.Lock()
	defer mu.Unlock()
	i := acharUnidade(nova.Unidade)
	if i < 0 {
		http.Error(w, "unidade não existe", http.StatusNotFound)
		return
	}
	if unidades[i].Vagas == 0 {
		http.Error(w, "sem vagas", http.StatusConflict)
		return
	}
	unidades[i].Vagas--
	inscricoes = append(inscricoes, nova)
	responder(w, http.StatusCreated, nova)
}

func main() {
	http.HandleFunc("GET /unidades", listarUnidades)
	http.HandleFunc("GET /unidades/{nome}", umaUnidade)
	http.HandleFunc("POST /inscricoes", inscrever)
	http.HandleFunc("GET /inscricoes", listarInscricoes)
	http.ListenAndServe(":8080", nil)
}
`;

export const REF_README_HTTP = `# clube

O serviço das inscrições do campori.

## Como usar

Compile e suba o serviço; ele fica de pé na porta 8080 até o Ctrl+C:

    go build
    ./clube

- GET /unidades — a lista das unidades e das vagas de agora.
- GET /unidades/{nome} — uma unidade; 404 se ela não existe.
- POST /inscricoes — inscreve; corpo {"nome":"Ana","unidade":"Tucano","idade":12}.
- GET /inscricoes — as inscrições feitas até agora.

## Como funciona

O main registra as quatro rotas e sobe o servidor com ListenAndServe. Cada
handler responde em JSON pela função responder, que põe o Content-Type e o
código. A inscrição lê o corpo com o Decoder: se ele não é JSON, se o nome está
vazio ou se a idade fica fora de 10 a 15 anos, volta 400. A unidade que não
existe é 404, e a que não tem vaga é 409. Um mutex protege a lista, porque
cada pedido roda numa rotina própria.
`;
