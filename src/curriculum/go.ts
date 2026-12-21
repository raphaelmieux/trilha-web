/*
 * A vereda CC-SI003 Go.
 *
 * ── De onde ela vem ──────────────────────────────────────────────────────
 * O requisito 1 pede a CC-SI001 C. O Go é compilado como o C, vira um
 * executável como o C, e deixa de fora o que no C custava caro: a memória se
 * devolve sozinha, e o erro não se esquece calado — ele volta como valor. O
 * que ele acrescenta é o assunto da vereda: fazer várias coisas ao mesmo
 * tempo sem virar bagunça.
 *
 * ── O exemplo é a cantina, e não o clube ─────────────────────────────────
 * Os oito laboratórios constroem coisas do clube — as unidades, as fichas, os
 * avisos, o placar, as presenças, os primos, o projeto. A teoria fala da
 * cantina, pela regra que as outras veredas seguem: o exemplo nunca é o
 * exercício. Cada exemplo roda no simulador e no Go de verdade
 * (`exemplosDeGo.test.ts`), e o quadro ao lado mostra o terminal.
 *
 * ── A ordem ──────────────────────────────────────────────────────────────
 * A dos laboratórios: compilar num binário só (2.5 e 4.1); o erro como valor
 * de volta (4.2); as rotinas leves (2.2 e 4.3); os canais (2.3 e 4.4); a
 * corrida (2.4 e 4.5); o relógio das duas versões (5); concorrência e
 * paralelismo (2.1 e 3); e o projeto (6).
 */

import type { ModuloDeVereda, TopicoDeVereda } from './veredas';
import { QUESTOES_DE_GO } from './questoesDeGo';

const CAPITULOS: { id: string; topicos: TopicoDeVereda[] }[] = [
  {
    id: 'binario',
    topicos: [
      {
        id: 'go-build',
        titulo: 'O Go e o go build',
        resumo: 'Compilado como o C, e numa pasta que é um módulo.',
        explicacao: [
          'O Go é **compilado**, como o C da CC-SI001: o programa inteiro é traduzido antes de rodar, e o que sai é um executável. Nada roda linha por linha.',
          'A pasta do programa é um **módulo**, e quem diz isso é o arquivo `go.mod`, criado uma vez com `go mod init cantina`. Todos os arquivos `.go` da pasta formam um programa só.',
          'O `go build` compila e deixa na pasta um arquivo com o nome do módulo; o `./cantina` roda esse arquivo. Mudou o código, é preciso compilar de novo — o `./cantina` continua rodando a versão de antes.',
        ],
        exemplo: `package main

import "fmt"

func main() {
	fmt.Println("Cantina aberta!")
	fmt.Println("Pastel hoje:", 12, "reais")
}`,
        exemploComo: 'go',
        exemploSaida: `$ go build
$ ./cantina
Cantina aberta!
Pastel hoje: 12 reais`,
        marcas: ['go build', 'go.mod', 'módulo', 'package main', 'fmt.Println'],
      },
      {
        id: 'o-que-sobra',
        titulo: 'O que sobra não compila',
        resumo: 'Import sem uso e variável sem uso são erros, e não avisos.',
        explicacao: [
          'No C, o gcc avisava da variável que ninguém usa, e compilava mesmo assim. No Go isso é **erro**: o `go build` recusa o programa, e nada roda.',
          'O mesmo vale para o `import` que sobra. O motivo é prático: o que sobra num programa costuma ser um engano — a variável que se queria usar e não se usou —, e o Go prefere parar ali.',
          'A mensagem diz o arquivo, a linha e a coluna, como no gcc. A linha `# cantina` em cima é o nome do módulo que estava sendo compilado.',
        ],
        exemplo: `package main

import (
	"fmt"
	"os"
)

func main() {
	preco := 12
	fmt.Println("Cantina aberta!")
}`,
        exemploComo: 'go',
        exemploSaida: `$ go build
# cantina
./main.go:5:2: "os" imported and not used
./main.go:9:2: declared and not used: preco`,
        atencao: 'Comentar a linha que usava uma variável deixa a variável sobrando: o go build passa a recusar o programa inteiro.',
        marcas: ['declared and not used', 'imported and not used', 'erro', 'go build'],
      },
      {
        id: 'variaveis',
        titulo: 'Variáveis e tipos',
        resumo: 'O := cria e dá o tipo; o Printf escreve com formato.',
        explicacao: [
          'O `:=` cria uma variável e já escolhe o tipo pelo valor: `preco := 12` é um `int`, `nome := "pastel"` é uma `string`, `peso := 0.5` é um `float64`. O `var total int` cria com o zero do tipo.',
          'Depois de criada, a variável muda com `=`, e o tipo não muda: pôr um texto onde havia um número é erro de compilação, e não surpresa na hora de rodar.',
          'O `fmt.Printf` escreve com formato, como o `printf` do C: `%d` para inteiro, `%s` para texto, `%.2f` para número com duas casas e `%v` para qualquer coisa.',
        ],
        exemplo: `package main

import "fmt"

func main() {
	nome := "pastel"
	preco := 12
	var vendidos int
	vendidos = vendidos + 3
	fmt.Printf("%s: %d reais, %d vendidos\\n", nome, preco, vendidos)
	fmt.Printf("média por cliente: %.2f\\n", float64(preco*vendidos)/2)
}`,
        exemploComo: 'go',
        exemploSaida: `$ go build
$ ./cantina
pastel: 12 reais, 3 vendidos
média por cliente: 18.00`,
        marcas: [':=', 'var', 'int', 'string', 'Printf'],
      },
      {
        id: 'binario-unico',
        titulo: 'Um binário só',
        resumo: 'O executável leva tudo dentro, e roda onde o Go não está instalado.',
        explicacao: [
          'O arquivo que o `go build` deixa é um **binário único**: o programa, e tudo o que ele usa da biblioteca do Go, num arquivo só. Para rodar em outro computador basta copiar esse arquivo — não é preciso instalar o Go, nem levar bibliotecas junto.',
          'É diferente do Python, que precisa do Python instalado em quem roda, e do Java, que precisa da máquina virtual.',
          'O binário é feito para um sistema. Para gerar o do Windows sem sair do Linux, escreve-se o sistema na frente do comando: `GOOS=windows go build` deixa um `cantina.exe`, que roda lá e não roda aqui.',
        ],
        marcas: ['binário único', 'GOOS', 'go build', '.exe', 'sem instalar'],
      },
    ],
  },
  {
    id: 'erros',
    topicos: [
      {
        id: 'erro-como-valor',
        titulo: 'O erro volta como valor',
        resumo: 'A função devolve o resultado e o erro, e quem chama confere.',
        explicacao: [
          'Em Go o erro não é lançado nem impresso sozinho: ele **volta** da função, como o último de dois valores. O `strconv.Atoi("12")` devolve o número 12 e um erro vazio, o `nil`.',
          'Com um texto que não é número, o `Atoi` devolve 0 e um erro que diz o que aconteceu. Quem chamou recebe os dois, e decide.',
          'É o hábito da vereda: `valor, err := funcao()`, e logo embaixo `if err != nil`.',
        ],
        exemplo: `package main

import (
	"fmt"
	"strconv"
)

func main() {
	for _, texto := range []string{"12", "doze"} {
		preco, err := strconv.Atoi(texto)
		if err != nil {
			fmt.Println("não deu:", err)
			continue
		}
		fmt.Println("preço:", preco)
	}
}`,
        exemploComo: 'go',
        exemploSaida: `$ go build
$ ./cantina
preço: 12
não deu: strconv.Atoi: parsing "doze": invalid syntax`,
        marcas: ['error', 'nil', 'err != nil', 'strconv.Atoi', 'dois valores'],
      },
      {
        id: 'sublinhado',
        titulo: 'O erro jogado fora',
        resumo: 'O _ aceita o erro e o esquece, e o zero passa por número.',
        explicacao: [
          'O Go obriga a receber os dois valores, mas deixa jogar um deles fora com o `_`. Escrito `preco, _ := strconv.Atoi(texto)`, o erro some.',
          'E aí o "doze" vira 0, calado: o programa não cai, não avisa, e soma um pastel de graça no caixa. É o defeito que o erro como valor existe para evitar, desfeito por um caractere.',
          'O `_` serve para o valor que de fato não interessa. O erro quase nunca é um deles.',
        ],
        exemplo: `package main

import (
	"fmt"
	"strconv"
)

func main() {
	total := 0
	for _, texto := range []string{"12", "doze", "5"} {
		preco, _ := strconv.Atoi(texto)
		total += preco
	}
	fmt.Println("caixa:", total)
}`,
        exemploComo: 'go',
        exemploSaida: `$ go build
$ ./cantina
caixa: 17`,
        atencao: 'O caixa sai 17, e não há erro nenhum na tela: o "doze" virou zero.',
        marcas: ['_', 'zero', 'erro ignorado', 'calado'],
      },
      {
        id: 'devolver-erro',
        titulo: 'Escrever a função que devolve erro',
        resumo: 'O último valor é do tipo error, e o fmt.Errorf diz o que houve.',
        explicacao: [
          'Uma função sua devolve erro do mesmo jeito: o tipo `error` vem por último na lista do que ela devolve, `func lerPreco(t string) (int, error)`.',
          'Deu certo, ela devolve o valor e `nil`. Deu errado, devolve o zero e um erro — o `errors.New("texto")` cria um, e o `fmt.Errorf` cria um com formato, como o Printf.',
          'O erro que veio de dentro se embrulha com `%w`: `fmt.Errorf("linha %d: %w", n, err)` acrescenta onde aconteceu sem perder o que aconteceu.',
        ],
        exemplo: `package main

import (
	"errors"
	"fmt"
	"strconv"
)

func lerPreco(texto string) (int, error) {
	preco, err := strconv.Atoi(texto)
	if err != nil {
		return 0, fmt.Errorf("preço inválido: %q", texto)
	}
	if preco <= 0 {
		return 0, errors.New("preço tem de ser maior que zero")
	}
	return preco, nil
}

func main() {
	for _, t := range []string{"7", "sete", "-2"} {
		p, err := lerPreco(t)
		if err != nil {
			fmt.Println("erro:", err)
			continue
		}
		fmt.Println("ok:", p)
	}
}`,
        exemploComo: 'go',
        exemploSaida: `$ go build
$ ./cantina
ok: 7
erro: preço inválido: "sete"
erro: preço tem de ser maior que zero`,
        marcas: ['error', 'errors.New', 'fmt.Errorf', '%w', 'return'],
      },
      {
        id: 'erro-e-saida',
        titulo: 'Onde o erro vai parar',
        resumo: 'No erro padrão, e com um código de saída que diz que deu errado.',
        explicacao: [
          'A mensagem de erro de um programa de terminal vai para o **erro padrão**, e não para a saída: `fmt.Fprintln(os.Stderr, "erro:", err)`. Quem guarda a saída num arquivo não leva o erro junto.',
          'E o programa termina com `os.Exit(1)`. O número é como quem chamou o programa — outro programa, um script — sabe que deu errado: zero é sucesso, o resto é falha.',
          'O `panic` também termina o programa, mas despeja a pilha inteira na tela: é para o que não devia acontecer nunca, e não para o arquivo que alguém digitou errado.',
        ],
        exemplo: `package main

import (
	"fmt"
	"os"
)

func main() {
	dados, err := os.ReadFile("cardapio.txt")
	if err != nil {
		fmt.Fprintln(os.Stderr, "erro:", err)
		os.Exit(1)
	}
	fmt.Print(string(dados))
}`,
        exemploComo: 'go',
        exemploSaida: `$ go build
$ ./cantina
erro: open cardapio.txt: no such file or directory`,
        marcas: ['os.Stderr', 'os.Exit', 'código de saída', 'panic'],
      },
    ],
  },
  {
    id: 'rotinas',
    topicos: [
      {
        id: 'rotina',
        titulo: 'A rotina leve',
        resumo: 'O go na frente da chamada, e a função roda ao mesmo tempo.',
        explicacao: [
          'Uma **rotina leve** — a goroutine — é uma função rodando ao mesmo tempo que o resto do programa. Basta escrever `go` na frente da chamada: `go preparar("pastel")` começa a preparar e segue para a linha de baixo na hora, sem esperar.',
          'É leve porque custa pouco: começa com uns poucos kilobytes de memória, e quem as reveza nos núcleos é o próprio Go, e não o sistema. Um programa com dez mil delas é comum.',
          'E a `main` é uma rotina também. Quando ela termina, o programa acaba — e leva junto as que ainda estavam no meio do caminho.',
        ],
        exemplo: `package main

import (
	"fmt"
	"time"
)

func main() {
	go func() {
		time.Sleep(100 * time.Millisecond)
		fmt.Println("pastel pronto")
	}()
	fmt.Println("cantina fechada")
}`,
        exemploComo: 'go',
        exemploSaida: `$ go build
$ ./cantina
cantina fechada`,
        atencao: 'O "pastel pronto" nunca aparece: a main terminou antes, e o programa acabou com a rotina no meio.',
        marcas: ['goroutine', 'rotina leve', 'go', 'main', 'ao mesmo tempo'],
      },
      {
        id: 'waitgroup',
        titulo: 'Esperar as rotinas',
        resumo: 'O WaitGroup conta quem saiu e espera todo mundo voltar.',
        explicacao: [
          'O `sync.WaitGroup` é um contador: `wg.Add(1)` antes de cada rotina, `wg.Done()` quando ela termina, e `wg.Wait()` na main espera o contador voltar a zero.',
          'Esperar com `time.Sleep` parece funcionar e não funciona: o tempo que se chutou serve hoje e não serve no computador mais lento, ou quando o trabalho cresce.',
          'As rotinas terminam em qualquer ordem. Quando a ordem importa, cada uma guarda o resultado no seu lugar — aqui, a posição dela na lista — e a main escreve depois de esperar.',
        ],
        exemplo: `package main

import (
	"fmt"
	"sync"
)

func main() {
	pedidos := []string{"pastel", "suco", "pipoca"}
	prontos := make([]string, len(pedidos))
	var wg sync.WaitGroup
	for i, p := range pedidos {
		wg.Add(1)
		go func() {
			defer wg.Done()
			prontos[i] = p + " pronto"
		}()
	}
	wg.Wait()
	for _, p := range prontos {
		fmt.Println(p)
	}
}`,
        exemploComo: 'go',
        exemploSaida: `$ go build
$ ./cantina
pastel pronto
suco pronto
pipoca pronto`,
        marcas: ['sync.WaitGroup', 'Add', 'Done', 'Wait', 'defer'],
      },
      {
        id: 'muitas-rotinas',
        titulo: 'Mil rotinas de uma vez',
        resumo: 'Tantas quantas forem as tarefas, porque cada uma custa pouco.',
        explicacao: [
          'Uma rotina por tarefa é o jeito comum de escrever em Go: mil pedidos, mil rotinas. O Go as distribui pelos núcleos que a máquina tem.',
          'Cada rotina aqui escreve só na sua posição da lista, e é isso que deixa as mil trabalharem juntas sem se atrapalhar: ninguém mexe no lugar do outro.',
          'O que custa caro não é criar a rotina — é ela ficar esperando à toa, ou duas mexendo na mesma variável, que é o assunto do módulo da corrida.',
        ],
        exemplo: `package main

import (
	"fmt"
	"sync"
)

func main() {
	const pedidos = 1000
	valores := make([]int, pedidos)
	var wg sync.WaitGroup
	for i := 0; i < pedidos; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			valores[i] = 5
		}()
	}
	wg.Wait()
	total := 0
	for _, v := range valores {
		total += v
	}
	fmt.Println(pedidos, "pedidos, caixa:", total)
}`,
        exemploComo: 'go',
        exemploSaida: `$ go build
$ ./cantina
1000 pedidos, caixa: 5000`,
        marcas: ['milhares', 'leve', 'núcleos', 'posição própria'],
      },
    ],
  },
  {
    id: 'canais',
    topicos: [
      {
        id: 'canal',
        titulo: 'O canal',
        resumo: 'O cano por onde uma rotina entrega um valor à outra.',
        explicacao: [
          'Um **canal** é um cano com um tipo: `pedidos := make(chan string)` leva textos. Uma rotina põe com `pedidos <- "pastel"`, e outra tira com `p := <-pedidos`.',
          'Sem folga, o canal é um encontro: quem põe espera alguém tirar, e quem tira espera alguém pôr. Por isso ele também sincroniza — o valor chega inteiro, e na hora certa.',
          'É a frase que resume o Go: em vez de duas rotinas mexerem na mesma variável, uma **entrega** o valor à outra pelo canal.',
        ],
        exemplo: `package main

import "fmt"

func main() {
	pedidos := make(chan string)
	go func() {
		pedidos <- "pastel"
		pedidos <- "suco"
	}()
	fmt.Println("primeiro:", <-pedidos)
	fmt.Println("segundo:", <-pedidos)
}`,
        exemploComo: 'go',
        exemploSaida: `$ go build
$ ./cantina
primeiro: pastel
segundo: suco`,
        marcas: ['chan', 'make', '<-', 'entregar', 'sincronizar'],
      },
      {
        id: 'fechar',
        titulo: 'Fechar o canal e ler até o fim',
        resumo: 'O close avisa que acabou, e o range lê até lá.',
        explicacao: [
          'Quem põe valores no canal avisa que terminou com `close(pedidos)`. Do outro lado, `for p := range pedidos` tira um por um e para sozinho quando o canal fecha e esvazia.',
          'Só quem põe fecha. Pôr num canal fechado derruba o programa; tirar de um fechado devolve o zero do tipo.',
          'Quando várias rotinas põem no mesmo canal, quem fecha é quem sabe que todas terminaram — normalmente, depois de um `wg.Wait()`.',
        ],
        exemplo: `package main

import "fmt"

func main() {
	precos := make(chan int)
	go func() {
		for _, p := range []int{12, 5, 7} {
			precos <- p
		}
		close(precos)
	}()
	total := 0
	for p := range precos {
		total += p
	}
	fmt.Println("caixa:", total)
}`,
        exemploComo: 'go',
        exemploSaida: `$ go build
$ ./cantina
caixa: 24`,
        marcas: ['close', 'range', 'canal fechado', 'quem põe fecha'],
      },
      {
        id: 'impasse',
        titulo: 'O impasse',
        resumo: 'Todo mundo esperando, ninguém pondo: o Go para e diz onde.',
        explicacao: [
          'Se a main espera um valor que ninguém vai pôr, ela fica parada para sempre. O Go percebe quando **todas** as rotinas estão esperando e nenhuma pode andar, e termina o programa: `all goroutines are asleep - deadlock!`.',
          'Embaixo vem a lista das rotinas e onde cada uma parou — aqui, a 1, que é a main, esperando para receber (`chan receive`) na linha 7.',
          'O impasse mais comum é o `range` num canal que ninguém fecha: os valores acabam, e o laço continua esperando o próximo.',
        ],
        exemplo: `package main

import "fmt"

func main() {
	pedidos := make(chan string)
	p := <-pedidos
	fmt.Println(p)
}`,
        exemploComo: 'go',
        exemploSaida: `$ go build
$ ./cantina
fatal error: all goroutines are asleep - deadlock!

goroutine 1 [chan receive]:
main.main()
	/home/desbravador/projeto/main.go:7`,
        marcas: ['deadlock', 'chan receive', 'impasse', 'all goroutines are asleep'],
      },
      {
        id: 'canal-com-folga',
        titulo: 'O canal com folga',
        resumo: 'Cabe um tanto antes de quem põe precisar esperar.',
        explicacao: [
          '`make(chan string, 3)` cria um canal com **folga** para três: quem põe só espera quando os três lugares estão ocupados.',
          'Com folga, a mesma rotina pode pôr e tirar sem ninguém do outro lado, enquanto couber. Sem folga, isso seria um impasse na primeira linha.',
          'A folga não conserta um programa mal combinado: ela só adia a espera. Quem esquece de tirar continua travando, um pouco mais tarde.',
        ],
        exemplo: `package main

import "fmt"

func main() {
	fila := make(chan string, 3)
	fila <- "pastel"
	fila <- "suco"
	fila <- "pipoca"
	fmt.Println(len(fila), "na fila")
	fmt.Println("sai:", <-fila)
	fmt.Println(len(fila), "na fila")
}`,
        exemploComo: 'go',
        exemploSaida: `$ go build
$ ./cantina
3 na fila
sai: pastel
2 na fila`,
        marcas: ['folga', 'buffer', 'make(chan, n)', 'len'],
      },
    ],
  },
  {
    id: 'corrida',
    topicos: [
      {
        id: 'corrida',
        titulo: 'A condição de corrida',
        resumo: 'Duas rotinas mexendo na mesma variável, e o resultado depende de quem chega antes.',
        explicacao: [
          'Uma **condição de corrida** acontece quando duas rotinas mexem na mesma variável ao mesmo tempo, e pelo menos uma escreve. O `caixa++` parece uma coisa só e são três: ler o caixa, somar um, escrever de volta.',
          'Se duas rotinas leem o mesmo 41 antes de qualquer uma escrever, as duas escrevem 42 — e um pastel some do caixa. Não há erro, e o total é plausível.',
          'O pior é que nem sempre acontece: o programa acerta em algumas execuções e erra em outras, conforme quem chega antes. É um defeito que o teste rodado uma vez não pega.',
        ],
        exemplo: `package main

import (
	"fmt"
	"sync"
)

func main() {
	caixa := 0
	var wg sync.WaitGroup
	for c := 0; c < 2; c++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for i := 0; i < 1000; i++ {
				caixa++
			}
		}()
	}
	wg.Wait()
	fmt.Println("vendas:", caixa)
}`,
        exemploComo: 'go',
        exemploPedidos: ['go run -race .'],
        exemploSaida: `$ go run -race .
==================
WARNING: DATA RACE
Read at 0x00c000012008 by goroutine 8:
  main.main.func1()
      /home/desbravador/projeto/main.go:16

Previous write at 0x00c000012008 by goroutine 7:
  main.main.func1()
      /home/desbravador/projeto/main.go:16

Goroutine 8 (running) created at:
  main.main()
      /home/desbravador/projeto/main.go:13

Goroutine 7 (running) created at:
  main.main()
      /home/desbravador/projeto/main.go:13
==================
vendas: 1002
Found 1 data race(s)
exit status 66`,
        marcas: ['condição de corrida', 'data race', 'ler e escrever', 'imprevisível'],
      },
      {
        id: 'detector',
        titulo: 'O detector de corrida',
        resumo: 'O -race vigia cada leitura e escrita, e aponta as duas linhas.',
        explicacao: [
          'O `go run -race .` — ou `go build -race` — liga o **detector de corrida**: o programa roda vigiado, e cada acesso a uma variável é anotado com quem o fez.',
          'Quando duas rotinas tocam a mesma variável sem nada que ponha uma antes da outra, ele escreve `WARNING: DATA RACE`, com a linha de cada acesso e onde cada rotina foi criada. No fim, diz quantas achou, e o programa termina com o código 66.',
          'Ele acusa a corrida pelo que o programa **pode** fazer, e não só pelo que fez desta vez — mesmo quando o total saiu certo. O preço é o programa vigiado ficar mais lento: liga-se para testar, e não para entregar.',
        ],
        marcas: ['-race', 'WARNING: DATA RACE', 'Found', 'código 66'],
      },
      {
        id: 'mutex',
        titulo: 'O Mutex',
        resumo: 'Um de cada vez na parte que mexe na variável.',
        explicacao: [
          'O `sync.Mutex` é uma tranca: `mu.Lock()` antes de mexer no caixa, `mu.Unlock()` depois. Enquanto uma rotina segura a tranca, a outra espera na porta.',
          'Assim o ler-somar-escrever acontece inteiro antes de a próxima começar, e nenhuma soma se perde. O detector fica calado, porque agora há uma ordem.',
          'O conserto errado é tirar as rotinas: a conta fica certa e o programa deixa de fazer as coisas ao mesmo tempo, que era o motivo de ter rotinas. O outro conserto certo é o canal — uma rotina só mexe no caixa, e as outras entregam a ela.',
        ],
        exemplo: `package main

import (
	"fmt"
	"sync"
)

func main() {
	caixa := 0
	var mu sync.Mutex
	var wg sync.WaitGroup
	for c := 0; c < 2; c++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for i := 0; i < 1000; i++ {
				mu.Lock()
				caixa++
				mu.Unlock()
			}
		}()
	}
	wg.Wait()
	fmt.Println("vendas:", caixa)
}`,
        exemploComo: 'go',
        exemploPedidos: ['go run -race .'],
        exemploSaida: `$ go run -race .
vendas: 2000`,
        marcas: ['sync.Mutex', 'Lock', 'Unlock', 'tranca', 'seção crítica'],
      },
    ],
  },
  {
    id: 'tempo',
    topicos: [
      {
        id: 'medir',
        titulo: 'Medir com o relógio',
        resumo: 'O time.Now antes, o time.Since depois.',
        explicacao: [
          '`inicio := time.Now()` guarda a hora, e `time.Since(inicio)` diz quanto passou desde então. O resultado é uma `time.Duration`, que o Println escreve com a unidade: `1.2ms`, `350µs`.',
          'Mede-se só o trabalho: ler o arquivo e escrever o resultado ficam fora, senão o número mede a tela.',
          'O tempo muda de um computador para outro, e até de uma execução para a outra no mesmo computador. O que vale comparar é a **razão** entre duas versões medidas do mesmo jeito.',
        ],
        exemplo: `package main

import (
	"fmt"
	"time"
)

func main() {
	inicio := time.Now()
	soma := 0
	for i := 1; i <= 20000; i++ {
		soma += i % 7
	}
	fmt.Println("soma:", soma)
	fmt.Println("levou:", time.Since(inicio).Round(time.Microsecond))
}`,
        exemploComo: 'go',
        exemploSaida: `$ go build
$ ./cantina
soma: 59998
levou: 60µs`,
        atencao: 'O tempo do quadro é o do simulador. No computador do clube o número muda; a razão entre duas versões é o que se compara.',
        marcas: ['time.Now', 'time.Since', 'Duration', 'medir'],
      },
      {
        id: 'sequencial-e-concorrente',
        titulo: 'Sequencial e concorrente',
        resumo: 'A mesma conta, de uma vez ou em quatro pedaços ao mesmo tempo.',
        explicacao: [
          'A versão **sequencial** faz a conta inteira numa rotina só. A **concorrente** parte o trabalho em pedaços, dá um pedaço para cada rotina, e junta os resultados pelo canal.',
          'Com a máquina tendo vários núcleos, os pedaços andam de verdade ao mesmo tempo, e o total sai em menos tempo. Com quatro pedaços iguais em quatro núcleos, chega perto de quatro vezes mais rápido — nunca exatamente, porque partir e juntar também custa.',
          'As duas têm de dar o **mesmo resultado**. Uma versão rápida que conta diferente não está mais rápida: está errada.',
        ],
        exemplo: `package main

import (
	"fmt"
	"time"
)

func somar(de, ate int) int {
	s := 0
	for i := de; i < ate; i++ {
		s += i % 7
	}
	return s
}

func main() {
	const n = 40000
	inicio := time.Now()
	seq := somar(0, n)
	fmt.Println("sequencial:", seq, "em", time.Since(inicio).Round(time.Microsecond))

	inicio = time.Now()
	partes := make(chan int)
	for p := 0; p < 4; p++ {
		go func() { partes <- somar(p*n/4, (p+1)*n/4) }()
	}
	con := 0
	for p := 0; p < 4; p++ {
		con += <-partes
	}
	fmt.Println("concorrente:", con, "em", time.Since(inicio).Round(time.Microsecond))
}`,
        exemploComo: 'go',
        exemploSaida: `$ go build
$ ./cantina
sequencial: 119995 em 120µs
concorrente: 119995 em 31µs`,
        marcas: ['sequencial', 'concorrente', 'partir o trabalho', 'mesmo resultado'],
      },
      {
        id: 'comparar-direito',
        titulo: 'Comparar direito',
        resumo: 'A mesma entrada, o mesmo resultado, e mais de uma vez.',
        explicacao: [
          'Comparar duas versões é honesto quando as duas recebem **a mesma entrada**, devolvem **o mesmo resultado**, e são medidas do mesmo jeito, no mesmo computador.',
          'Uma execução só engana: a primeira costuma ser mais lenta, e o computador pode estar ocupado com outra coisa. Rodar algumas vezes e olhar o que se repete é o que se apresenta.',
          'E a comparação diz o porquê: "levou 1,1 ms em vez de 4,2 ms porque os quatro pedaços andaram em quatro núcleos". O número sem o motivo é só um número.',
        ],
        marcas: ['mesma entrada', 'mesmo resultado', 'repetir', 'porquê'],
      },
    ],
  },
  {
    id: 'paralelismo',
    topicos: [
      {
        id: 'concorrencia',
        titulo: 'Concorrência',
        resumo: 'Cuidar de várias coisas no mesmo período, revezando.',
        explicacao: [
          '**Concorrência** é o programa estar no meio de várias tarefas ao mesmo tempo: começou uma, começou outra, e vai revezando entre elas. É um jeito de **organizar** o programa.',
          'Na cantina: uma cozinheira sozinha põe o pastel no óleo, enquanto ele frita bate o suco, volta e vira o pastel. Ela cuida de dois pedidos no mesmo período, mas em cada instante faz uma coisa só.',
          'As rotinas e os canais são as ferramentas da concorrência no Go: dizem o que pode acontecer junto e como as partes conversam.',
        ],
        marcas: ['concorrência', 'revezar', 'organizar', 'mesmo período'],
      },
      {
        id: 'paralelismo',
        titulo: 'Paralelismo',
        resumo: 'Fazer várias coisas no mesmo instante, em mãos diferentes.',
        explicacao: [
          '**Paralelismo** é duas coisas acontecerem **no mesmo instante**, em lugares diferentes. Na cantina: duas cozinheiras, uma fritando o pastel e a outra batendo o suco, as duas trabalhando de verdade ao mesmo tempo.',
          'No computador, as mãos são os **núcleos** do processador. Um programa concorrente numa máquina de quatro núcleos pode ter quatro rotinas andando no mesmo instante.',
          'Concorrência é como o programa está escrito; paralelismo é o que acontece quando ele roda numa máquina com mais de um núcleo. Dá para ter concorrência sem paralelismo — uma cozinheira revezando —, e é o que se vê com um núcleo só.',
        ],
        marcas: ['paralelismo', 'núcleos', 'mesmo instante', 'diferença'],
      },
      {
        id: 'gomaxprocs',
        titulo: 'Um núcleo ou todos',
        resumo: 'O GOMAXPROCS diz quantos núcleos as rotinas podem usar.',
        explicacao: [
          'O Go usa todos os núcleos da máquina, se não disserem o contrário. A variável `GOMAXPROCS` escrita na frente do comando muda isso: `GOMAXPROCS=1 ./cantina` roda com um núcleo só.',
          'Com um núcleo, as rotinas continuam existindo e revezando — o programa continua **concorrente** —, mas só uma anda de cada vez: o **paralelismo** some, e o tempo da versão concorrente volta a ser o da sequencial.',
          'É a diferença entre as duas palavras medida no relógio: o mesmo programa, com e sem núcleos para andar junto.',
        ],
        exemplo: `package main

import (
	"fmt"
	"time"
)

func somar(de, ate int) int {
	s := 0
	for i := de; i < ate; i++ {
		s += i % 7
	}
	return s
}

func main() {
	const n = 40000
	inicio := time.Now()
	partes := make(chan int)
	for p := 0; p < 4; p++ {
		go func() { partes <- somar(p*n/4, (p+1)*n/4) }()
	}
	total := 0
	for p := 0; p < 4; p++ {
		total += <-partes
	}
	fmt.Println("concorrente:", total, "em", time.Since(inicio).Round(time.Microsecond))
}`,
        exemploComo: 'go',
        exemploPedidos: ['go build', './cantina', 'GOMAXPROCS=1 ./cantina'],
        exemploSaida: `$ go build
$ ./cantina
concorrente: 119995 em 31µs
$ GOMAXPROCS=1 ./cantina
concorrente: 119995 em 121µs`,
        marcas: ['GOMAXPROCS', 'um núcleo', 'concorrente sem paralelismo'],
      },
    ],
  },
  {
    id: 'projeto',
    topicos: [
      {
        id: 'flag',
        titulo: 'As opções da linha de comando',
        resumo: 'O pacote flag lê o -item da linha, com valor padrão e ajuda.',
        explicacao: [
          'Uma ferramenta de linha de comando recebe o que fazer pelas **opções**: `./cantina -item suco`. O pacote `flag` as declara — `item := flag.String("item", "pastel", "o que pedir")` — e o `flag.Parse()` as lê.',
          'O que volta é um ponteiro, e o valor se lê com `*item`. Quem não escreve a opção recebe o padrão, o "pastel".',
          'E a ajuda vem de graça: `./cantina -h` lista cada opção com o texto que se escreveu na declaração.',
        ],
        exemplo: `package main

import (
	"flag"
	"fmt"
)

func main() {
	item := flag.String("item", "pastel", "o que pedir")
	quantos := flag.Int("n", 1, "quantos")
	flag.Parse()
	fmt.Printf("%d %s, saindo!\\n", *quantos, *item)
}`,
        exemploComo: 'go',
        exemploPedidos: ['go build', './cantina', './cantina -item suco -n 2'],
        exemploSaida: `$ go build
$ ./cantina
1 pastel, saindo!
$ ./cantina -item suco -n 2
2 suco, saindo!`,
        marcas: ['flag', 'flag.String', 'flag.Parse', 'opção', '*'],
      },
      {
        id: 'servico',
        titulo: 'Um serviço HTTP',
        resumo: 'O net/http registra as rotas e fica de pé esperando pedidos.',
        explicacao: [
          'Um serviço é um programa que não termina: ele fica de pé numa porta, esperando pedidos. O `http.HandleFunc("GET /cardapio", cardapio)` diz que função responde a qual pedido, e o `http.ListenAndServe(":8080", nil)` sobe o serviço.',
          'Cada função recebe o `w`, onde se escreve a resposta, e o `r`, o pedido. O `encoding/json` transforma a lista em JSON, e o cabeçalho `Content-Type` diz que é JSON.',
          'Cada pedido roda numa rotina própria — o serviço é concorrente sem ninguém escrever `go`. Por isso o que várias funções mexem junto, como uma lista de pedidos, precisa da tranca.',
        ],
        exemplo: `package main

import (
	"encoding/json"
	"net/http"
)

type Lanche struct {
	Nome  string \`json:"nome"\`
	Preco int    \`json:"preco"\`
}

var cardapio = []Lanche{{"Pastel", 12}, {"Suco", 5}}

func listar(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(cardapio)
}

func main() {
	http.HandleFunc("GET /cardapio", listar)
	http.ListenAndServe(":8080", nil)
}`,
        exemploComo: 'go',
        exemploPedidos: ['go build', './cantina', 'GET /cardapio', 'GET /bebidas'],
        exemploSaida: `$ go build
$ ./cantina

→ GET /cardapio
← 200 OK
[
  { "nome": "Pastel", "preco": 12 },
  { "nome": "Suco", "preco": 5 }
]

→ GET /bebidas
← 404 Not Found
404 page not found`,
        marcas: ['net/http', 'HandleFunc', 'ListenAndServe', 'JSON', 'porta'],
      },
      {
        id: 'codigo-de-status',
        titulo: 'O pedido errado e o código certo',
        resumo: 'O 400 e o 404 dizem o que deu errado, e o serviço segue de pé.',
        explicacao: [
          'O pedido errado não derruba o serviço: ele volta com o **código** que diz o que houve. O `400` é o pedido mal escrito, o `404` é o que não existe, e o `201` é o que foi criado.',
          'O `http.Error(w, "mensagem", http.StatusBadRequest)` escreve o código e a mensagem. E depois dele vem `return`: sem ele, a função continua e faz o resto como se nada tivesse acontecido.',
          'O corpo que chega se lê com `json.NewDecoder(r.Body).Decode(&novo)`, que devolve erro quando não é JSON — é o erro como valor outra vez, agora virando um 400.',
        ],
        exemplo: `package main

import (
	"encoding/json"
	"net/http"
)

type Pedido struct {
	Lanche string \`json:"lanche"\`
}

func pedir(w http.ResponseWriter, r *http.Request) {
	var p Pedido
	if err := json.NewDecoder(r.Body).Decode(&p); err != nil {
		http.Error(w, "o corpo não é JSON", http.StatusBadRequest)
		return
	}
	if p.Lanche == "" {
		http.Error(w, "falta o lanche", http.StatusBadRequest)
		return
	}
	w.WriteHeader(http.StatusCreated)
	w.Write([]byte(p.Lanche + " anotado\\n"))
}

func main() {
	http.HandleFunc("POST /pedidos", pedir)
	http.ListenAndServe(":8080", nil)
}`,
        exemploComo: 'go',
        exemploPedidos: ['go build', './cantina', 'POST /pedidos {"lanche":"pastel"}', 'POST /pedidos {"lanche":', 'POST /pedidos {}'],
        exemploSaida: `$ go build
$ ./cantina

→ POST /pedidos {"lanche":"pastel"}
← 201 Created
pastel anotado

→ POST /pedidos {"lanche":
← 400 Bad Request
o corpo não é JSON

→ POST /pedidos {}
← 400 Bad Request
falta o lanche`,
        marcas: ['400', '404', '201', 'http.Error', 'return'],
      },
      {
        id: 'apresentar-projeto',
        titulo: 'Apresentar o projeto',
        resumo: 'O programa rodando, e o README dizendo como e por quê.',
        explicacao: [
          'O projeto se apresenta rodando: o binário compilado na frente do examinador, com as opções de verdade, ou o serviço de pé respondendo aos pedidos. Uma tela parada não mostra que funciona.',
          'O **README** é o roteiro: como compilar e rodar, cada opção ou cada rota, e com as suas palavras o que cada parte do código faz. Quem lê o README sabe usar o programa sem perguntar.',
          'E a parte que mais conta é o caminho errado: mostrar o arquivo que não existe, ou o pedido mal escrito, e o programa dizendo o que houve em vez de cair.',
        ],
        marcas: ['apresentar', 'README', 'rodando', 'caminho errado'],
      },
    ],
  },
];

const cap = (id: string): TopicoDeVereda[] => CAPITULOS.find(c => c.id === id)!.topicos;

/** Todos os tópicos, na ordem dos módulos — é por aqui que as travas os percorrem. */
export const TOPICOS_DE_GO: TopicoDeVereda[] = CAPITULOS.flatMap(c => c.topicos);

export const MODULOS_DE_GO: ModuloDeVereda[] = [
  {
    id: 'm1',
    titulo: 'Um binário só',
    resumo: 'O go.mod, o go build, o que sobra e o executável que leva tudo dentro.',
    licoes: [
      {
        id: 'm1-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_GO['m1-teoria'], perguntas: 4,
        titulo: 'Compilado como o C',
        resumo: 'O go build, o que sobra e não compila, as variáveis e o binário único.',
        topicos: cap('binario'),
      },
      {
        id: 'm1-lab', tipo: 'go', licao: 'compilar',
        titulo: 'O binário das unidades',
        resumo: 'O módulo criado, as duas linhas que sobram, o binário rodado e o do Windows.',
        verificacoes: ['modulo', 'recusou', 'binario', 'windows'],
      },
    ],
  },
  {
    id: 'm2',
    titulo: 'O erro como valor',
    resumo: 'A função que devolve o erro, e quem chama conferindo.',
    licoes: [
      {
        id: 'm2-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_GO['m2-teoria'], perguntas: 4,
        titulo: 'O erro que volta',
        resumo: 'O err != nil, o erro jogado fora, a função que devolve erro e onde ele vai parar.',
        topicos: cap('erros'),
      },
      {
        id: 'm2-lab', tipo: 'go', licao: 'erros',
        titulo: 'As idades da ficha',
        resumo: 'A idade escrita por extenso que virava zero, e cada linha conferida.',
        verificacoes: ['zero', 'devolve', 'confere'],
      },
    ],
  },
  {
    id: 'm3',
    titulo: 'Rotinas leves',
    resumo: 'O go na frente da chamada, e o WaitGroup que espera todo mundo.',
    licoes: [
      {
        id: 'm3-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_GO['m3-teoria'], perguntas: 4,
        titulo: 'Várias coisas ao mesmo tempo',
        resumo: 'A rotina leve, esperar com o WaitGroup e mil rotinas de uma vez.',
        topicos: cap('rotinas'),
      },
      {
        id: 'm3-lab', tipo: 'go', licao: 'rotinas',
        titulo: 'Os avisos às unidades',
        resumo: 'A main que acabava antes das rotinas, e os quatro avisos entregues juntos.',
        verificacoes: ['sumiu', 'espera'],
      },
    ],
  },
  {
    id: 'm4',
    titulo: 'Canais',
    resumo: 'O cano por onde uma rotina entrega o valor à outra.',
    licoes: [
      {
        id: 'm4-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_GO['m4-teoria'], perguntas: 4,
        titulo: 'Entregar em vez de dividir',
        resumo: 'O canal, fechar e ler até o fim, o impasse e o canal com folga.',
        topicos: cap('canais'),
      },
      {
        id: 'm4-lab', tipo: 'go', licao: 'canais',
        titulo: 'O placar pelo canal',
        resumo: 'O canal que ninguém fechava, e o placar escrito com o que chegou.',
        verificacoes: ['impasse', 'placar'],
      },
    ],
  },
  {
    id: 'm5',
    titulo: 'A condição de corrida',
    resumo: 'Duas rotinas na mesma variável, o detector e a tranca.',
    licoes: [
      {
        id: 'm5-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_GO['m5-teoria'], perguntas: 4,
        titulo: 'Quem chega antes',
        resumo: 'A corrida, o detector de corrida e o Mutex.',
        topicos: cap('corrida'),
      },
      {
        id: 'm5-lab', tipo: 'go', licao: 'corrida',
        titulo: 'As presenças que somem',
        resumo: 'O total que perde somas, o detector apontando e o conserto sem tirar as rotinas.',
        verificacoes: ['provocou', 'consertou', 'conferiu'],
      },
    ],
  },
  {
    id: 'm6',
    titulo: 'O relógio das duas versões',
    resumo: 'A mesma conta, sequencial e concorrente, medida.',
    licoes: [
      {
        id: 'm6-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_GO['m6-teoria'], perguntas: 4,
        titulo: 'Medir antes de dizer que é rápido',
        resumo: 'O time.Since, as duas versões e comparar direito.',
        topicos: cap('tempo'),
      },
      {
        id: 'm6-lab', tipo: 'go', licao: 'tempo',
        titulo: 'Os primos das duas maneiras',
        resumo: 'Os primos contados de uma vez e em pedaços, e a comparação com os números medidos.',
        verificacoes: ['duas', 'rapido', 'comparacao'],
      },
    ],
  },
  {
    id: 'm7',
    titulo: 'Concorrência e paralelismo',
    resumo: 'Revezar não é fazer junto, e o relógio mostra a diferença.',
    licoes: [
      {
        id: 'm7-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_GO['m7-teoria'], perguntas: 4,
        titulo: 'Uma cozinheira ou duas',
        resumo: 'Concorrência, paralelismo e o GOMAXPROCS.',
        topicos: cap('paralelismo'),
      },
      {
        id: 'm7-lab', tipo: 'go', licao: 'nucleos',
        titulo: 'Um núcleo ou quatro',
        resumo: 'O mesmo programa com todos os núcleos e com um, e a diferença explicada.',
        verificacoes: ['todos', 'um', 'explicacao'],
      },
    ],
  },
  {
    id: 'm8',
    titulo: 'O projeto',
    resumo: 'Uma ferramenta de linha de comando ou um serviço, à escolha, apresentado rodando.',
    licoes: [
      {
        id: 'm8-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_GO['m8-teoria'], perguntas: 4,
        titulo: 'Um programa que alguém usa',
        resumo: 'As opções da linha de comando, o serviço HTTP, o código certo para o pedido errado e a apresentação.',
        topicos: cap('projeto'),
      },
      {
        id: 'm8-lab', tipo: 'go', licao: 'projeto',
        titulo: 'O projeto: ferramenta ou serviço',
        resumo: 'A ferramenta que lê os membros, ou o serviço das inscrições — e o README que o apresenta.',
        verificacoes: [
          'cli-binario', 'cli-lista', 'cli-filtro', 'cli-resumo', 'cli-sem-arquivo', 'cli-defeito', 'cli-readme',
          'http-de-pe', 'http-lista', 'http-uma', 'http-inscreve', 'http-recusa', 'http-vagas', 'http-readme',
        ],
      },
    ],
  },
];
