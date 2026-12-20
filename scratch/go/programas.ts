// Os programas dos casos do simulador de Go: rodam no Go de verdade e viram casosDeGo.ts.
export interface ProgramaGoDeCaso { nome: string; pasta: Record<string, string>; args?: string[]; entrada?: string; corrida?: boolean }

const MOD = 'module clube\n\ngo 1.24\n';
const m = (main: string, extra: Record<string, string> = {}) => ({ 'go.mod': MOD, 'main.go': main, ...extra });

export const PROGRAMAS: ProgramaGoDeCaso[] = [
  { nome: 'olá, clube', pasta: m(`package main

import "fmt"

func main() {
	nome := "Pioneiros do Cerrado"
	membros := 42
	fmt.Println("Clube", nome, "tem", membros, "membros")
	fmt.Printf("%s: %d membros, média %.2f\\n", nome, membros, float64(membros)/5)
}
`) },
  { nome: 'variável e import sem uso, tipo errado', pasta: m(`package main

import (
	"fmt"
	"os"
)

func main() {
	x := 3
	var y int = "a"
	fmt.Println(z)
}
`) },
  { nome: 'chave do if na linha de baixo', pasta: m(`package main

import "fmt"

func main() {
	x := 1
	if x > 0
	{
		fmt.Println(x)
	}
}
`) },
  { nome: 'else na linha de baixo', pasta: m(`package main

import "fmt"

func main() {
	x := 1
	if x > 0 {
		fmt.Println(x)
	}
	else {
		fmt.Println(0)
	}
}
`) },
  { nome: 'parêntese que falta', pasta: m(`package main

import "fmt"

func main() {
	fmt.Println("a"
}
`) },
  { nome: 'erros de chamada e de atribuição', pasta: m(`package main

import (
	"fmt"
	"strconv"
)

func soma(a int, b int) int {
	return a + b
}

func main() {
	fmt.Println(soma(1, "2"))
	var s string = soma(1, 2)
	n := soma(1)
	m := strconv.Atoi("3")
	fmt.Println(s, n, m)
}
`) },
  { nome: 'missing return e no new variables', pasta: m(`package main

import "fmt"

func dobro(n int) int {
	if n > 0 {
		return n * 2
	}
}

func main() {
	x := 1
	x := 2
	fmt.Println(dobro(x))
}
`) },
  { nome: 'erro pelo valor de retorno', pasta: m(`package main

import (
	"errors"
	"fmt"
	"strconv"
)

var ErrVazio = errors.New("nome vazio")

func idade(s string) (int, error) {
	n, err := strconv.Atoi(s)
	if err != nil {
		return 0, fmt.Errorf("idade %q: %w", s, err)
	}
	if n < 10 {
		return 0, fmt.Errorf("idade %d: menor que 10", n)
	}
	return n, nil
}

func validar(nome string) error {
	if nome == "" {
		return ErrVazio
	}
	return nil
}

func main() {
	for _, s := range []string{"12", "abc", "8", ""} {
		n, err := idade(s)
		if err != nil {
			fmt.Println("erro:", err)
			continue
		}
		fmt.Println("ok:", n)
	}
	err := validar("")
	fmt.Println(err, errors.Is(err, ErrVazio), err == ErrVazio)
	w := fmt.Errorf("cadastro: %w", err)
	fmt.Println(w, errors.Is(w, ErrVazio), errors.Unwrap(w) == ErrVazio)
	fmt.Printf("%T %T\\n", err, w)
}
`) },
  { nome: 'struct, método e interface', pasta: m(`package main

import "fmt"

type Forma interface {
	Area() float64
	Nome() string
}

type Retangulo struct {
	L, A float64
}

func (r Retangulo) Area() float64 { return r.L * r.A }
func (r Retangulo) Nome() string  { return "retângulo" }

type Circulo struct{ R float64 }

func (c *Circulo) Area() float64 { return 3.14 * c.R * c.R }
func (c *Circulo) Nome() string  { return "círculo" }

type Unidade struct {
	Nome    string
	Membros int
}

func (u *Unidade) Entrar() { u.Membros++ }

func (u Unidade) String() string { return fmt.Sprintf("%s (%d)", u.Nome, u.Membros) }

func main() {
	formas := []Forma{Retangulo{2, 3}, &Circulo{1}}
	total := 0.0
	for _, f := range formas {
		fmt.Printf("%s: %.2f\\n", f.Nome(), f.Area())
		total += f.Area()
	}
	fmt.Println("total", total)
	u := Unidade{"Falcão", 5}
	u.Entrar()
	fmt.Println(u, &u)
	fmt.Printf("%v %+v %T\\n", u, Retangulo{1, 2}, formas[1])
	switch f := formas[0].(type) {
	case Retangulo:
		fmt.Println("é retângulo de lado", f.L)
	case *Circulo:
		fmt.Println("é círculo")
	}
	if c, ok := formas[1].(*Circulo); ok {
		fmt.Println("raio", c.R)
	}
}
`) },
  { nome: 'interface com receptor de ponteiro', pasta: m(`package main

import "fmt"

type Forma interface {
	Area() float64
}

type Quadrado struct{ lado float64 }

func (q *Quadrado) Area() float64 { return q.lado * q.lado }

func main() {
	var f Forma = Quadrado{2}
	q := Quadrado{3}
	fmt.Println(q.lad, f)
}
`) },
  { nome: 'fatias, mapas e append', pasta: m(`package main

import (
	"fmt"
	"sort"
	"strings"
)

func main() {
	var v []int
	for i := 0; i < 10; i++ {
		v = append(v, i*i)
		fmt.Print(len(v), ":", cap(v), " ")
	}
	fmt.Println()
	w := v[2:5]
	w[0] = 99
	fmt.Println(v, w, len(w), cap(w))
	idades := map[string]int{"Ana": 12, "Bia": 11, "Caio": 13}
	idades["Davi"] = 10
	delete(idades, "Bia")
	if _, ok := idades["Bia"]; !ok {
		fmt.Println("Bia saiu")
	}
	nomes := make([]string, 0, len(idades))
	for n := range idades {
		nomes = append(nomes, n)
	}
	sort.Strings(nomes)
	fmt.Println(nomes, idades, len(idades))
	fmt.Println(strings.Join(nomes, ", "), strings.ToUpper("ação"), strings.Fields(" a  b c "), strings.Split("a,b,c", ","))
	s := []string{"pera", "uva", "maçã"}
	sort.Slice(s, func(i, j int) bool { return len(s[i]) < len(s[j]) })
	fmt.Println(s, strings.Repeat("=", 5), strings.Contains("clube", "lu"))
	matriz := [][]int{{1, 2}, {3, 4}}
	matriz[1] = append(matriz[1], 5)
	fmt.Println(matriz, len("ação"), []rune("ação"), []byte("oi"))
}
`) },
  { nome: 'índice fora do alcance', pasta: m(`package main

import "fmt"

func dobro(v []int, i int) int {
	return v[i] * 2
}

func main() {
	fmt.Println(dobro([]int{1, 2}, 1))
	fmt.Println(dobro([]int{1, 2}, 5))
}
`) },
  { nome: 'ponteiro nil e mapa nil', pasta: m(`package main

import (
	"fmt"
	"os"
)

type U struct{ n int }

func main() {
	if len(os.Args) > 1 {
		var m map[string]int
		m["a"] = 1
	}
	var p *U
	fmt.Println(p.n)
}
`) },
  { nome: 'mapa nil', pasta: m(`package main

func main() {
	var m map[string]int
	m["a"] = 1
}
`) },
  { nome: 'divisão por zero e conversão de interface', pasta: m(`package main

import "fmt"

func main() {
	var i interface{} = "a"
	defer func() {
		r := recover()
		fmt.Println("recuperado:", r)
		fmt.Println(i.(int))
	}()
	x := 0
	fmt.Println(10 / x)
}
`) },
  { nome: 'panic com erro e com texto', pasta: m(`package main

import (
	"errors"
	"fmt"
)

func main() {
	defer fmt.Println("defer roda antes de cair")
	err := errors.New("arquivo do clube corrompido")
	if err != nil {
		panic(err)
	}
}
`) },
  { nome: 'defer em ordem e recover', pasta: m(`package main

import "fmt"

func dividir(a, b int) (r int, err error) {
	defer func() {
		if p := recover(); p != nil {
			err = fmt.Errorf("recuperado: %v", p)
		}
	}()
	return a / b, nil
}

func main() {
	for i := 1; i <= 3; i++ {
		defer fmt.Println("defer", i)
	}
	fmt.Println(dividir(10, 2))
	fmt.Println(dividir(1, 0))
}
`) },
  { nome: 'closures e laço do Go 1.22', pasta: m(`package main

import "fmt"

func contador() func() int {
	n := 0
	return func() int {
		n++
		return n
	}
}

func main() {
	c := contador()
	fmt.Println(c(), c(), c())
	var fs []func() int
	for i := 0; i < 3; i++ {
		fs = append(fs, func() int { return i * 10 })
	}
	for _, f := range fs {
		fmt.Print(f(), " ")
	}
	fmt.Println()
	for i := range 3 {
		fmt.Print(i)
	}
	fmt.Println()
}
`) },
  { nome: 'rotinas com WaitGroup e canal', pasta: m(`package main

import (
	"fmt"
	"sync"
)

func quadrado(n int, c chan<- int, wg *sync.WaitGroup) {
	defer wg.Done()
	c <- n * n
}

func main() {
	c := make(chan int, 5)
	var wg sync.WaitGroup
	for i := 1; i <= 5; i++ {
		wg.Add(1)
		go quadrado(i, c, &wg)
	}
	wg.Wait()
	close(c)
	soma := 0
	for v := range c {
		soma += v
	}
	fmt.Println("soma dos quadrados:", soma)
}
`) },
  { nome: 'canal sem buffer entre produtor e consumidor', pasta: m(`package main

import "fmt"

func produzir(c chan<- string) {
	for _, u := range []string{"Falcão", "Águia", "Tucano"} {
		c <- u
	}
	close(c)
}

func main() {
	c := make(chan string)
	go produzir(c)
	for u := range c {
		fmt.Println("recebi", u)
	}
	v, ok := <-c
	fmt.Printf("%q %v\\n", v, ok)
}
`) },
  { nome: 'impasse: todos dormindo', pasta: m(`package main

import "fmt"

func main() {
	c := make(chan int)
	c <- 1
	fmt.Println(<-c)
}
`) },
  { nome: 'impasse com três rotinas', pasta: m(`package main

import "fmt"

func main() {
	c := make(chan int)
	d := make(chan int)
	go func() { <-d }()
	go func() { c <- 1; c <- 2 }()
	fmt.Println(<-c)
	<-d
}
`) },
  { nome: 'impasse no Wait', pasta: m(`package main

import "sync"

func main() {
	var wg sync.WaitGroup
	wg.Add(2)
	go func() { wg.Done() }()
	wg.Wait()
}
`) },
  { nome: 'pânico numa rotina', pasta: m(`package main

import (
	"fmt"
	"time"
)

func main() {
	go func() {
		var v []int
		time.Sleep(10 * time.Millisecond)
		fmt.Println(v[2])
	}()
	time.Sleep(100 * time.Millisecond)
	fmt.Println("não chega aqui")
}
`) },
  { nome: 'main termina sem esperar', pasta: m(`package main

import "fmt"

func main() {
	go fmt.Println("talvez nunca")
	fmt.Println("fim")
}
`) },
  { nome: 'mutex protege o contador', pasta: m(`package main

import (
	"fmt"
	"sync"
)

type Placar struct {
	mu     sync.Mutex
	pontos map[string]int
}

func (p *Placar) Somar(u string, n int) {
	p.mu.Lock()
	defer p.mu.Unlock()
	p.pontos[u] += n
}

func main() {
	p := Placar{pontos: map[string]int{}}
	var wg sync.WaitGroup
	for i := 0; i < 100; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			p.Somar([]string{"Falcão", "Águia"}[i%2], 1)
		}()
	}
	wg.Wait()
	fmt.Println(p.pontos)
}
`) },
  { nome: 'select com tempo esgotado', pasta: m(`package main

import (
	"fmt"
	"time"
)

func main() {
	lento := make(chan string)
	go func() {
		time.Sleep(200 * time.Millisecond)
		lento <- "chegou"
	}()
	select {
	case m := <-lento:
		fmt.Println(m)
	case <-time.After(50 * time.Millisecond):
		fmt.Println("tempo esgotado")
	}
	rapido := make(chan int, 1)
	rapido <- 7
	select {
	case n := <-rapido:
		fmt.Println("rápido", n)
	default:
		fmt.Println("nada")
	}
	fmt.Println(90*time.Second, 1500*time.Millisecond, time.Duration(1234567), 350*time.Microsecond, 2*time.Hour+3*time.Minute)
}
`) },
  { nome: 'trabalhadores num pool', pasta: m(`package main

import (
	"fmt"
	"sync"
)

func trabalhador(id int, tarefas <-chan int, resultados chan<- int, wg *sync.WaitGroup) {
	defer wg.Done()
	for t := range tarefas {
		resultados <- t * 2
	}
	_ = id
}

func main() {
	tarefas := make(chan int, 10)
	resultados := make(chan int, 10)
	var wg sync.WaitGroup
	for w := 1; w <= 3; w++ {
		wg.Add(1)
		go trabalhador(w, tarefas, resultados, &wg)
	}
	for i := 1; i <= 9; i++ {
		tarefas <- i
	}
	close(tarefas)
	wg.Wait()
	close(resultados)
	total := 0
	for r := range resultados {
		total += r
	}
	fmt.Println("total:", total)
}
`) },
  { nome: 'os.Args e os.Exit', pasta: m(`package main

import (
	"fmt"
	"os"
	"strconv"
)

func main() {
	if len(os.Args) < 2 {
		fmt.Fprintln(os.Stderr, "uso: clube <número>")
		os.Exit(1)
	}
	n, err := strconv.Atoi(os.Args[1])
	if err != nil {
		fmt.Fprintln(os.Stderr, "erro:", err)
		os.Exit(2)
	}
	fmt.Println(os.Args[1:], n*2)
}
`), args: ['21'] },
  { nome: 'os.Args sem argumento', pasta: m(`package main

import (
	"fmt"
	"os"
)

func main() {
	if len(os.Args) < 2 {
		fmt.Fprintln(os.Stderr, "uso: clube <número>")
		os.Exit(1)
	}
	fmt.Println(os.Args[1])
}
`) },
  { nome: 'flag', pasta: m(`package main

import (
	"flag"
	"fmt"
	"strings"
)

func main() {
	n := flag.Int("n", 3, "quantas vezes")
	nome := flag.String("nome", "clube", "o nome")
	alto := flag.Bool("alto", false, "em maiúsculas")
	flag.Parse()
	s := *nome
	if *alto {
		s = strings.ToUpper(s)
	}
	for i := 0; i < *n; i++ {
		fmt.Println(s)
	}
	fmt.Println("resto:", flag.Args())
}
`), args: ['-n', '2', '-alto', '-nome=Falcão', 'a', 'b'] },
  { nome: 'flag que não existe', pasta: m(`package main

import (
	"flag"
	"fmt"
)

func main() {
	n := flag.Int("n", 3, "quantas vezes")
	nome := flag.String("nome", "clube", "o nome")
	flag.Parse()
	fmt.Println(*n, *nome)
}
`), args: ['-x'] },
  { nome: 'lendo do teclado com bufio', pasta: m(`package main

import (
	"bufio"
	"fmt"
	"os"
	"strconv"
	"strings"
)

func main() {
	leitor := bufio.NewScanner(os.Stdin)
	soma := 0
	linhas := 0
	for leitor.Scan() {
		t := strings.TrimSpace(leitor.Text())
		n, err := strconv.Atoi(t)
		if err != nil {
			fmt.Println("ignorei:", err)
			continue
		}
		soma += n
		linhas++
	}
	fmt.Printf("%d números, soma %d\\n", linhas, soma)
}
`), entrada: '10\n20\nabc\n12\n' },
  { nome: 'arquivos', pasta: m(`package main

import (
	"fmt"
	"os"
	"strings"
)

func main() {
	err := os.WriteFile("membros.txt", []byte("Ana\\nBia\\nCaio\\n"), 0644)
	if err != nil {
		fmt.Println(err)
		return
	}
	dados, err := os.ReadFile("membros.txt")
	if err != nil {
		fmt.Println(err)
		return
	}
	nomes := strings.Split(strings.TrimSpace(string(dados)), "\\n")
	fmt.Println(len(nomes), nomes)
	_, err = os.ReadFile("nao-existe.txt")
	fmt.Println("erro:", err)
	fmt.Printf("%T\\n", err)
}
`) },
  { nome: 'formatos do fmt', pasta: m(`package main

import (
	"errors"
	"fmt"
)

type U struct {
	Nome  string
	Idade int
	tags  []string
}

type P struct{ X, Y float64 }

func (p P) String() string { return fmt.Sprintf("(%.1f, %.1f)", p.X, p.Y) }

func main() {
	u := U{"Ana", 12, []string{"a", "b"}}
	m := map[string]int{"b": 2, "a": 1}
	var e error
	var ps *U
	fmt.Println(u, &u, m, e, ps, []int(nil), map[string]int(nil), P{1, 2}, &P{3, 4})
	fmt.Printf("%v|%+v|%T|%T|%d|%s|%q|%5d|%-5s|%05.2f|%x|%c|%t|%e|%g\\n", u, u, &u, m, 42, "oi", "oi", 7, "ab", 3.14159, 255, 'A', true, 1234.5678, 0.000012)
	fmt.Println(3.0, 2.5, 1e21, 1e20, 0.0001, 0.00001, 100000000.0, 1.0/3, float32(0.1), 123456.0, 1234567.0)
	fmt.Printf("%d %s\\n", "x", 3)
	fmt.Printf("%d\\n", 1, 2)
	fmt.Printf("%d %d\\n", 1)
	fmt.Print("a", 1, 2, "b", "c", 3.5, "\\n")
	fmt.Println(errors.New("x"))
	var i interface{} = 3
	fmt.Printf("%v %T %v\\n", i, i, []interface{}{1, "a", nil})
	fmt.Println([]string{"a b", "c"}, [3]int{}, struct{}{}, [][]int{{1}, {2, 3}})
	fmt.Printf("%8.3f|%-8.2f|%+d|%3c|%v|%x|%X|%o|%b\\n", 3.14159, 2.5, 5, 'x', 'x', "oi", 255, 8, 5)
	fmt.Printf("%s %v %d %q\\n", []string{"a"}, []byte("hi"), []byte("hi"), 'a')
	s := fmt.Sprint("a", "b", 1, 2, true)
	fmt.Println(s, len(s))
}
`) },
  { nome: 'leitura com Scan', pasta: m(`package main

import "fmt"

func main() {
	var nome string
	var idade int
	fmt.Print("Nome e idade: ")
	n, err := fmt.Scan(&nome, &idade)
	fmt.Println()
	fmt.Println(n, err, nome, idade)
	_, err = fmt.Scan(&idade)
	fmt.Println(err)
}
`), entrada: 'Ana 12\n' },
  { nome: 'constantes, iota e conversões', pasta: m(`package main

import (
	"fmt"
	"math"
)

type Dia int

const (
	Domingo Dia = iota
	Segunda
	Terca
)

const limite = 10

func main() {
	fmt.Println(Domingo, Terca, limite*2, math.Pi, math.Sqrt(2), math.MaxInt64)
	var f float64 = 7
	fmt.Println(int(f/2), float64(7)/2, 7/2, 7%3, -7/2, string(rune(65)), byte('a'))
	var b int8 = 127
	b++
	fmt.Println(b, uint8(300%256), int64(1)<<40)
	x := 0.1 + 0.2
	fmt.Println(x, x == 0.3, math.Round(2.5), math.Floor(-1.5))
}
`) },
  { nome: 'erros de tipo do Go', pasta: m(`package main

import "fmt"

const limite = 10

func f() (int, error) { return 0, nil }

func main() {
	n := 3
	var m map[string]int
	fmt.Println(limite + "x")
	fmt.Println(!n)
	fmt.Println(10 / 0)
	fmt.Println(m["a"] + "b")
	fmt.Println(f() + 1)
	var p *int = nil
	var q int = nil
	fmt.Println(p, q, len(n))
}
`) },
  { nome: 'pacote sem uso e campos de struct', pasta: m(`package main

import (
	"fmt"
	"strconv"
)

type U struct {
	Nome string
	n    int
}

func soma(a, b int) int { return a + b }

func main() {
	fmt.Println(soma(1, 2, 3))
	u := U{"a"}
	w := U{Nome: "b", idade: 3}
	n, err := strconv.Atoi(3)
	var f float64 = 1.5
	var i int = f
	m := map[string]int{"a": 1}
	m.a = 2
	fmt.Println(u, w, n, err, i, len(m, 2))
}
`) },
  { nome: 'dois arquivos no mesmo pacote', pasta: m(`package main

import "fmt"

func main() {
	l := NovaLista()
	l.Pôr("Ana")
	l.Pôr("Bia")
	fmt.Println(l.Tamanho(), l)
}
`, { 'lista.go': `package main

import "strings"

type Lista struct {
	nomes []string
}

func NovaLista() *Lista { return &Lista{} }

func (l *Lista) Pôr(n string) { l.nomes = append(l.nomes, n) }

func (l *Lista) Tamanho() int { return len(l.nomes) }

func (l *Lista) String() string { return strings.Join(l.nomes, "+") }
` }) },
  { nome: 'embutir struct e promover método', pasta: m(`package main

import "fmt"

type Pessoa struct {
	Nome string
}

func (p Pessoa) Ola() string { return "olá, " + p.Nome }

type Conselheiro struct {
	Pessoa
	Unidade string
}

func main() {
	c := Conselheiro{Pessoa{"Tio Rui"}, "Falcão"}
	fmt.Println(c.Ola(), c.Nome, c)
	fmt.Printf("%+v\\n", c)
}
`) },
  { nome: 'atomic e runtime', pasta: m(`package main

import (
	"fmt"
	"runtime"
	"sync"
	"sync/atomic"
)

func main() {
	var total atomic.Int64
	var n int64
	var wg sync.WaitGroup
	for i := 0; i < 50; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			total.Add(2)
			atomic.AddInt64(&n, 1)
		}()
	}
	wg.Wait()
	fmt.Println(total.Load(), atomic.LoadInt64(&n), runtime.NumGoroutine())
}
`) },
  { nome: 'type switch e erros personalizados', pasta: m(`package main

import (
	"errors"
	"fmt"
)

type ErroDeIdade struct {
	Idade int
}

func (e *ErroDeIdade) Error() string { return fmt.Sprintf("idade %d fora da faixa", e.Idade) }

func checar(i int) error {
	if i < 10 || i > 15 {
		return &ErroDeIdade{i}
	}
	return nil
}

func descrever(v any) string {
	switch x := v.(type) {
	case int:
		return fmt.Sprintf("inteiro %d", x)
	case string, bool:
		return fmt.Sprintf("texto ou booleano %v", x)
	case nil:
		return "nada"
	default:
		return fmt.Sprintf("outro %T", x)
	}
}

func main() {
	err := checar(8)
	var ei *ErroDeIdade
	if errors.As(err, &ei) {
		fmt.Println("idade errada:", ei.Idade, err)
	}
	fmt.Println(checar(12) == nil)
	for _, v := range []any{3, "a", true, nil, 2.5} {
		fmt.Println(descrever(v))
	}
}
`) },
];

export const PROGRAMAS_DE_CORRIDA: ProgramaGoDeCaso[] = [
  { nome: 'contador sem proteção', corrida: true, pasta: m(`package main

import (
	"fmt"
	"sync"
)

func main() {
	total := 0
	var wg sync.WaitGroup
	for i := 0; i < 2; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			total++
		}()
	}
	wg.Wait()
	fmt.Println(total > 0)
}
`) },
  { nome: 'contador com mutex não tem corrida', corrida: true, pasta: m(`package main

import (
	"fmt"
	"sync"
)

func main() {
	total := 0
	var mu sync.Mutex
	var wg sync.WaitGroup
	for i := 0; i < 2; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			mu.Lock()
			total++
			mu.Unlock()
		}()
	}
	wg.Wait()
	fmt.Println(total)
}
`) },
  { nome: 'canal também ordena', corrida: true, pasta: m(`package main

import "fmt"

func main() {
	soma := 0
	feito := make(chan bool)
	go func() {
		soma = 10
		feito <- true
	}()
	<-feito
	fmt.Println(soma)
}
`) },
];
