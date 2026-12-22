/*
 * A vereda CC-IE001 Bash.
 *
 * ── De onde ela vem ──────────────────────────────────────────────────────
 * O requisito 1 pede a CC003 Terminal e Git, onde o terminal apareceu para
 * andar entre pastas e versionar. Aqui ele vira ferramenta de trabalho: o
 * shell junta programas pequenos com canos, procura com expressão regular,
 * roda scripts e agenda o que ninguém quer repetir à mão.
 *
 * ── O exemplo é a cantina, e não o clube ─────────────────────────────────
 * Os oito laboratórios mexem nas fichas, nos logs e nos contatos do clube. A
 * teoria fala da cantina — as vendas, o cardápio, os logs do caixa e os
 * fornecedores —, pela regra que as outras veredas seguem: o exemplo nunca é
 * o exercício. Cada exemplo roda no simulador e no bash 5.2.21 de verdade
 * (`exemplosDeBash.test.ts`), e o quadro ao lado mostra o terminal.
 *
 * Os do cron são a exceção, e ficam em texto: o cron é um serviço, e esperar
 * a segunda-feira chegar não cabe num quadro nem numa trava.
 *
 * ── A ordem ──────────────────────────────────────────────────────────────
 * A dos laboratórios: o shell, oito comandos e o redirecionamento (2.1, 2.2,
 * 3); o cano (2.3 e 4.1); a busca em vários arquivos (4.2); a expressão
 * regular (5); o script com parâmetro, condição e laço, e a variável de
 * ambiente (2.5 e 4.3); a permissão (2.4 e 4.4); o cron (2.6 e 4.5); e a
 * tarefa repetitiva de verdade, com a documentação de uso (6).
 */

import type { ModuloDeVereda, TopicoDeVereda } from './veredas';
import { QUESTOES_DE_BASH } from './questoesDeBash';

const CAPITULOS: { id: string; topicos: TopicoDeVereda[] }[] = [
  {
    id: 'shell',
    topicos: [
      {
        id: 'o-shell',
        titulo: 'O shell',
        resumo: 'O programa que lê o que se digita e chama os outros programas.',
        explicacao: [
          'O **shell** é o programa que conversa com você no terminal. Ele mostra o prompt, lê a linha que você digitou, acha o programa com aquele nome e o roda. O shell deste computador se chama **Bash**.',
          'Cada linha é um **comando** seguido de **argumentos**, separados por espaço. Em `ls logs`, o comando é `ls` e o argumento é `logs`. As opções, como o `-l` de `ls -l`, também são argumentos: só começam com um traço.',
          'O shell sabe onde você está. O `pwd` diz a pasta de agora, e todo nome que não começa com `/` é procurado a partir dela.',
        ],
        exemplo: `pwd
ls
ls logs`,
        exemploComo: 'bash',
        exemploSaida: `$ pwd
/home/desbravador/cantina
$ ls
cardapio.txt
fornecedores.txt
logs
vendas.csv
$ ls logs
caixa.log
estoque.log`,
        marcas: ['shell', 'Bash', 'prompt', 'pwd', 'ls', 'argumento'],
      },
      {
        id: 'oito-comandos',
        titulo: 'Oito comandos de todo dia',
        resumo: 'Criar pasta, copiar, ver o começo de um arquivo, contar as linhas.',
        explicacao: [
          'Uns poucos comandos fazem quase todo o trabalho. `mkdir` cria uma pasta, `cp` copia, `mv` move ou muda o nome, `rm` apaga. `cat` mostra um arquivo inteiro, `head` mostra o começo e `tail` mostra o fim. `wc -l` conta as linhas.',
          'O `rm` não manda para a lixeira: o que ele apaga some. Por isso vale olhar com `ls` antes de apagar.',
          'Todo comando tem uma ajuda. `ls --help` mostra as opções do `ls`, e é o primeiro lugar onde olhar quando você esquece uma.',
        ],
        exemplo: `mkdir arquivo
cp cardapio.txt arquivo/
ls arquivo
head -n 3 cardapio.txt
wc -l cardapio.txt`,
        exemploComo: 'bash',
        exemploSaida: `$ mkdir arquivo
$ cp cardapio.txt arquivo/
$ ls arquivo
cardapio.txt
$ head -n 3 cardapio.txt
pastel de queijo
pastel de carne
cachorro-quente
$ wc -l cardapio.txt
7 cardapio.txt`,
        marcas: ['mkdir', 'cp', 'mv', 'rm', 'cat', 'head', 'tail', 'wc', '--help'],
      },
      {
        id: 'redirecionar',
        titulo: 'Mandar a saída para um arquivo',
        resumo: 'O > troca o que o arquivo tinha; o >> acrescenta no fim.',
        explicacao: [
          '**Redirecionar** é mudar para onde vai o que o comando escreve. Sem nada, vai para a tela. Com `> lista.txt`, vai para o arquivo.',
          'O `>` apaga o que o arquivo tinha antes de escrever. O `>>` acrescenta no fim e guarda o resto. Confundir os dois é o jeito mais rápido de perder uma lista.',
          'E o `>` apaga logo que o comando começa, antes de ler qualquer coisa. Mais adiante isso vai fazer diferença.',
        ],
        exemplo: `head -n 2 cardapio.txt > lista.txt
echo 'suco de laranja' >> lista.txt
cat lista.txt
echo 'só isto' > lista.txt
cat lista.txt`,
        exemploComo: 'bash',
        exemploSaida: `$ head -n 2 cardapio.txt > lista.txt
$ echo 'suco de laranja' >> lista.txt
$ cat lista.txt
pastel de queijo
pastel de carne
suco de laranja
$ echo 'só isto' > lista.txt
$ cat lista.txt
só isto`,
        marcas: ['redirecionamento', '>', '>>', 'echo'],
      },
      {
        id: 'saida-e-erro',
        titulo: 'A saída e o erro',
        resumo: 'Todo comando tem duas saídas, e o 2> manda só o erro para um arquivo.',
        explicacao: [
          'O comando escreve por dois caminhos. A **saída** é o resultado; o **erro** é a reclamação. Na tela os dois aparecem misturados, mas são separados.',
          'O `>` só leva a saída. Para levar o erro, é `2>`: o 2 é o número do caminho do erro. No exemplo, o `ls` acha um arquivo e não acha o outro, e a reclamação vai para o arquivo enquanto o resultado fica na tela.',
        ],
        exemplo: `ls cardapio.txt bebidas.txt 2> erros.txt
cat erros.txt`,
        exemploComo: 'bash',
        exemploSaida: `$ ls cardapio.txt bebidas.txt 2> erros.txt
cardapio.txt
$ cat erros.txt
ls: cannot access 'bebidas.txt': No such file or directory`,
        marcas: ['saída', 'erro', '2>'],
      },
      {
        id: 'e-ou',
        titulo: 'Só se der certo, só se der errado',
        resumo: 'O && roda o próximo se o anterior deu certo; o || roda se deu errado.',
        explicacao: [
          'Todo comando termina com um **código de saída**: zero quer dizer que deu certo, e qualquer outro número quer dizer que algo falhou. O `echo $?` mostra o código do último comando.',
          'Com `&&`, o segundo comando só roda se o primeiro deu certo. Com `||`, só roda se o primeiro falhou. O `;` roda os dois de qualquer jeito.',
          'É assim que uma linha diz "faça isto, e se não der, avise".',
        ],
        exemplo: `ls bebidas.txt
echo $?
ls bebidas.txt && echo achei
ls bebidas.txt || echo 'não achei'
ls cardapio.txt && echo achei`,
        exemploComo: 'bash',
        exemploSaida: `$ ls bebidas.txt
ls: cannot access 'bebidas.txt': No such file or directory
$ echo $?
2
$ ls bebidas.txt && echo achei
ls: cannot access 'bebidas.txt': No such file or directory
$ ls bebidas.txt || echo 'não achei'
ls: cannot access 'bebidas.txt': No such file or directory
não achei
$ ls cardapio.txt && echo achei
cardapio.txt
achei`,
        marcas: ['código de saída', '$?', '&&', '||', ';'],
      },
    ],
  },
  {
    id: 'cano',
    topicos: [
      {
        id: 'o-cano',
        titulo: 'O cano',
        resumo: 'O | liga a saída de um programa à entrada do seguinte.',
        explicacao: [
          '**Encadear** é ligar programas. O **cano**, `|`, manda o que um escreve direto para o próximo ler, sem arquivo no meio.',
          'Cada programa faz uma coisa pequena: um corta, outro ordena, outro conta. Ligados, fazem o que nenhum faria sozinho. É a ideia central do terminal.',
        ],
        exemplo: `cat cardapio.txt | wc -l
grep pastel cardapio.txt | wc -l`,
        exemploComo: 'bash',
        exemploSaida: `$ cat cardapio.txt | wc -l
7
$ grep pastel cardapio.txt | wc -l
2`,
        marcas: ['cano', '|', 'encadeamento'],
      },
      {
        id: 'cortar-e-contar',
        titulo: 'Cortar, ordenar e contar',
        resumo: 'O cut tira uma coluna, o sort ordena e o uniq -c conta os repetidos.',
        explicacao: [
          'O `cut -d, -f2` tira a segunda coluna de um arquivo separado por vírgula. O `sort` põe as linhas em ordem. O `uniq -c` junta as linhas iguais **vizinhas** e conta quantas eram.',
          'Por isso o `sort` vem antes do `uniq`: sem ordenar, as iguais não ficam vizinhas e o `uniq` conta errado.',
          'No fim, `sort -rn` ordena pelo número, do maior para o menor. São quatro programas, e cada um só faz a sua parte.',
        ],
        exemplo: `cut -d, -f2 vendas.csv | tail -n +2 | sort | uniq -c | sort -rn`,
        exemploComo: 'bash',
        exemploSaida: `$ cut -d, -f2 vendas.csv | tail -n +2 | sort | uniq -c | sort -rn
      3 suco
      3 pastel
      2 pipoca
      1 cachorro-quente`,
        marcas: ['cut', 'sort', 'uniq -c', 'sort -rn', 'tail -n +2'],
      },
      {
        id: 'cabecalho',
        titulo: 'O cabeçalho entra na conta',
        resumo: 'A primeira linha de um CSV não é dado, e o cano não sabe disso.',
        explicacao: [
          'O `vendas.csv` começa com a linha `data,produto,quantidade,preco`. Ela diz o nome das colunas, e não é uma venda.',
          'O cano não sabe disso: sem o `tail -n +2`, que começa da segunda linha, aparece um produto chamado "produto". O número está certo para o arquivo e errado para a pergunta.',
        ],
        exemplo: `cut -d, -f2 vendas.csv | sort | uniq -c`,
        exemploComo: 'bash',
        exemploSaida: `$ cut -d, -f2 vendas.csv | sort | uniq -c
      1 cachorro-quente
      3 pastel
      2 pipoca
      1 produto
      3 suco`,
        marcas: ['cabeçalho', 'tail -n +2'],
      },
      {
        id: 'sort-por-cima',
        titulo: 'Ordenar por cima do próprio arquivo',
        resumo: 'O > apaga o arquivo antes de o comando ler, e o arquivo fica vazio.',
        explicacao: [
          'Parece natural ordenar o cardápio e guardar no mesmo arquivo. Só que o shell abre o `> cardapio.txt` antes de o `sort` começar, e abrir com `>` apaga. Quando o `sort` vai ler, não há mais nada.',
          'Nenhum erro aparece, e o arquivo fica vazio. O certo é escrever em outro arquivo e depois trocar com `mv`, ou usar `sort -o cardapio.txt cardapio.txt`, que sabe esperar.',
        ],
        exemplo: `sort cardapio.txt > cardapio.txt
wc -l cardapio.txt`,
        exemploComo: 'bash',
        exemploSaida: `$ sort cardapio.txt > cardapio.txt
$ wc -l cardapio.txt
0 cardapio.txt`,
        marcas: ['sort -o', 'mv'],
      },
    ],
  },
  {
    id: 'busca',
    topicos: [
      {
        id: 'grep',
        titulo: 'Procurar com o grep',
        resumo: 'O grep mostra as linhas que têm um texto.',
        explicacao: [
          'O `grep ERRO logs/caixa.log` mostra só as linhas do arquivo que têm "ERRO". O `-n` diz o número de cada linha, e o `-i` não liga para maiúscula e minúscula.',
          'O `-v` faz o contrário: mostra as linhas que **não** têm o texto.',
        ],
        exemplo: `grep ERRO logs/caixa.log
grep -n ERRO logs/caixa.log
grep -v INFO logs/caixa.log`,
        exemploComo: 'bash',
        exemploSaida: `$ grep ERRO logs/caixa.log
2026-11-07 16:40 ERRO troco errado
2026-11-21 18:05 ERRO nota rasgada
$ grep -n ERRO logs/caixa.log
2:2026-11-07 16:40 ERRO troco errado
6:2026-11-21 18:05 ERRO nota rasgada
$ grep -v INFO logs/caixa.log
2026-11-07 16:40 ERRO troco errado
2026-11-14 17:10 AVISO pouco troco
2026-11-21 18:05 ERRO nota rasgada`,
        marcas: ['grep', '-n', '-i', '-v'],
      },
      {
        id: 'varios-arquivos',
        titulo: 'Em vários arquivos de uma vez',
        resumo: 'Com mais de um arquivo, o grep diz de qual veio cada linha.',
        explicacao: [
          'O `*` em `logs/*.log` é do shell, e não do grep: antes de rodar, o shell troca o padrão pelos nomes dos arquivos que casam com ele. O `echo` mostra a troca.',
          'Com mais de um arquivo, o grep põe o nome na frente de cada linha. O `-c` conta quantas linhas casam em cada um, e o `-r` procura numa pasta inteira, com as de dentro.',
        ],
        exemplo: `echo logs/*.log
grep ERRO logs/*.log
grep -c ERRO logs/*.log
grep -r faltou .`,
        exemploComo: 'bash',
        exemploSaida: `$ echo logs/*.log
logs/caixa.log logs/estoque.log
$ grep ERRO logs/*.log
logs/caixa.log:2026-11-07 16:40 ERRO troco errado
logs/caixa.log:2026-11-21 18:05 ERRO nota rasgada
logs/estoque.log:2026-11-14 14:30 ERRO faltou óleo
logs/estoque.log:2026-11-21 19:00 ERRO geladeira desligada
$ grep -c ERRO logs/*.log
logs/caixa.log:2
logs/estoque.log:2
$ grep -r faltou .
./logs/estoque.log:2026-11-14 14:30 ERRO faltou óleo`,
        marcas: ['*', 'grep -c', 'grep -r', 'curinga'],
      },
      {
        id: 'grep-com-padrao',
        titulo: 'Procurar por um padrão',
        resumo: 'O grep -E aceita uma expressão regular, e não só um texto fixo.',
        explicacao: [
          'O grep não procura só um texto fixo. Com `-E`, ele aceita uma **expressão regular**: um padrão que descreve vários textos de uma vez.',
          'Em `2026-11-(14|21) .*ERRO`, o `(14|21)` quer dizer "14 ou 21", e o `.*` quer dizer "qualquer coisa no meio". A linha casa se for de um daqueles dias **e** tiver ERRO depois da data.',
          'O padrão vai entre aspas simples, senão o shell tenta mexer no `*` e no `|` antes do grep ver.',
        ],
        exemplo: `grep -E '2026-11-(14|21) .*ERRO' logs/*.log`,
        exemploComo: 'bash',
        exemploSaida: `$ grep -E '2026-11-(14|21) .*ERRO' logs/*.log
logs/caixa.log:2026-11-21 18:05 ERRO nota rasgada
logs/estoque.log:2026-11-14 14:30 ERRO faltou óleo
logs/estoque.log:2026-11-21 19:00 ERRO geladeira desligada`,
        marcas: ['grep -E', 'expressão regular', '|', '.*', 'aspas simples'],
      },
    ],
  },
  {
    id: 'regex',
    topicos: [
      {
        id: 'o-que-e-regex',
        titulo: 'O que é uma expressão regular',
        resumo: 'Um padrão que descreve textos: começa com, termina com, tem um número.',
        explicacao: [
          'Uma **expressão regular** é um jeito curto de descrever um conjunto de textos. Em vez de listar todos os pastéis do cardápio, você descreve: "linha que começa com pastel".',
          'Algumas peças: `^` é o começo da linha e `$` é o fim. `.` é um caractere qualquer, e `*` quer dizer "o de antes, quantas vezes quiser, até nenhuma".',
          '`^pastel` pega os dois pastéis, porque os dois começam assim. `a$` pega o que termina em "a": a pipoca salgada e o suco de uva, e não a pipoca doce. E `p.p` casa com "pip", porque o ponto vale qualquer letra.',
        ],
        exemplo: `grep '^pastel' cardapio.txt
grep 'a$' cardapio.txt
grep 'p.p' cardapio.txt`,
        exemploComo: 'bash',
        exemploSaida: `$ grep '^pastel' cardapio.txt
pastel de queijo
pastel de carne
$ grep 'a$' cardapio.txt
pipoca salgada
suco de uva
$ grep 'p.p' cardapio.txt
pipoca doce
pipoca salgada`,
        marcas: ['^', '$', '.', '*'],
      },
      {
        id: 'classes',
        titulo: 'Classes e repetições',
        resumo: 'O [0-9] é um algarismo, e o {4} diz quantas vezes.',
        explicacao: [
          'Entre colchetes vai uma **classe**: `[0-9]` é um algarismo qualquer, `[a-z]` é uma letra minúscula. Com `-E`, o `+` quer dizer "uma vez ou mais", e `{4}` quer dizer "exatamente quatro vezes".',
          'Então `[0-9]{4}-[0-9]{4}` descreve um telefone com traço no meio. O exemplo mostra quais fornecedores escreveram o telefone desse jeito.',
          'O `-o` mostra só o pedaço que casou, e não a linha inteira.',
        ],
        exemplo: `grep -E '[0-9]{4}-[0-9]{4}' fornecedores.txt
grep -o -E '[0-9]{4}-[0-9]{4}' fornecedores.txt`,
        exemploComo: 'bash',
        exemploSaida: `$ grep -E '[0-9]{4}-[0-9]{4}' fornecedores.txt
Padaria do Zé;(61) 3333-1020;ze@padaria.com.br
Hortifruti Verde;(61)3333-9090;verde@hortifruti
$ grep -o -E '[0-9]{4}-[0-9]{4}' fornecedores.txt
3333-1020
3333-9090`,
        marcas: ['[0-9]', '[a-z]', '+', '{4}', 'grep -o'],
      },
      {
        id: 'filtrar',
        titulo: 'Para que serve, 1: achar o que está errado',
        resumo: 'Descrever o certo e mostrar o que não casa.',
        explicacao: [
          'Uma finalidade da expressão regular é **filtrar**: separar o que segue uma regra do que não segue. Um e-mail certo tem nome, arroba, domínio e um ponto no domínio.',
          'No exemplo, `cut` tira a coluna do e-mail e `grep -v -E` mostra os que **não** casam com o padrão do certo. Aparecem dois: um sem arroba e um sem ponto depois dela.',
          'Descrever o certo e procurar o que foge é mais seguro do que tentar listar todos os jeitos de errar.',
        ],
        exemplo: `cut -d';' -f3 fornecedores.txt | grep -v -E '^[a-z.]+@[a-z]+(\\.[a-z]+)+$'`,
        exemploComo: 'bash',
        exemploSaida: `$ cut -d';' -f3 fornecedores.txt | grep -v -E '^[a-z.]+@[a-z]+(\\.[a-z]+)+$'
sol.distribuidora.com.br
verde@hortifruti`,
        marcas: ['filtrar', 'grep -v -E', 'validar'],
      },
      {
        id: 'transformar',
        titulo: 'Para que serve, 2: arrumar o que veio torto',
        resumo: 'O sed troca o que casa por outra coisa, e os parênteses guardam pedaços.',
        explicacao: [
          'Outra finalidade é **transformar**. O `sed -E \'s/padrão/troca/\'` troca o pedaço que casa pelo que vem depois.',
          'Os parênteses no padrão guardam pedaços, e `\\1`, `\\2` e `\\3` os põem de volta na troca. Assim os telefones escritos de quatro jeitos viram um só jeito.',
          'No exemplo o `tr -d` tira primeiro os parênteses, os espaços e os traços. Sobram oito algarismos depois do DDD, e o `sed` remonta o telefone.',
        ],
        exemplo: `cut -d';' -f2 fornecedores.txt | tr -d '() -' | sed -E 's/^([0-9]{2})([0-9]{4})([0-9]{4})$/(\\1) \\2-\\3/'`,
        exemploComo: 'bash',
        exemploSaida: `$ cut -d';' -f2 fornecedores.txt | tr -d '() -' | sed -E 's/^([0-9]{2})([0-9]{4})([0-9]{4})$/(\\1) \\2-\\3/'
(61) 3333-1020
(61) 3333-4050
(61) 3333-7080
(61) 3333-9090`,
        marcas: ['transformar', 'sed -E', 's///', '\\1', 'tr -d'],
      },
    ],
  },
  {
    id: 'script',
    topicos: [
      {
        id: 'o-script',
        titulo: 'O script',
        resumo: 'Um arquivo com comandos, que o bash lê de cima para baixo.',
        explicacao: [
          'Um **script** é um arquivo com comandos, um por linha. O `bash fechamento.sh` lê o arquivo e roda cada linha como se você tivesse digitado.',
          'A primeira linha, `#!/bin/bash`, diz qual programa deve ler o arquivo. As linhas com `#` são comentários: o bash pula.',
          'O que se repete toda semana vira script, e aí ninguém precisa lembrar dos comandos.',
        ],
        exemplo: `#!/bin/bash
# fechamento.sh — o resumo da cantina.
echo 'Fechamento da cantina'
echo "Vendas registradas: $(tail -n +2 vendas.csv | wc -l)"
`,
        exemploComo: 'bash',
        exemploSaida: `$ bash fechamento.sh
Fechamento da cantina
Vendas registradas: 9`,
        exemploPedidos: ['bash fechamento.sh'],
        marcas: ['script', '#!/bin/bash', '#', '$( )'],
      },
      {
        id: 'parametros',
        titulo: 'O que o script recebe',
        resumo: 'O $1 é o primeiro argumento, o $# conta quantos vieram.',
        explicacao: [
          'O script recebe argumentos como qualquer comando. Dentro dele, `$1` é o primeiro, `$2` o segundo, e `$#` diz quantos vieram. `"$@"` é a lista de todos.',
          'Assim o mesmo script serve para arquivos diferentes: quem escolhe é quem roda.',
          'As aspas em volta de `"$1"` importam: sem elas, um nome com espaço vira dois argumentos.',
        ],
        exemplo: `#!/bin/bash
echo "Recebi $# arquivo(s)."
echo "O primeiro é $1."
`,
        exemploComo: 'bash',
        exemploSaida: `$ bash fechamento.sh vendas.csv cardapio.txt
Recebi 2 arquivo(s).
O primeiro é vendas.csv.`,
        exemploPedidos: ['bash fechamento.sh vendas.csv cardapio.txt'],
        marcas: ['$1', '$#', '"$@"', 'aspas'],
      },
      {
        id: 'condicao',
        titulo: 'A condição',
        resumo: 'O if decide, e o [ ] testa: arquivo existe, número é zero.',
        explicacao: [
          'O `if` roda um bloco só se a condição der certo. A condição mais comum é o `[ ]`: `[ -f "$1" ]` testa se o arquivo existe, `[ $# -eq 0 ]` testa se nenhum argumento veio.',
          'Os espaços dentro dos colchetes são obrigatórios. `[$# -eq 0]` não é um teste: o shell procura um comando com esse nome.',
          'Quem não recebeu o que precisava diz como se usa, no erro (`>&2`), e sai com `exit 1`. Assim quem chamou o script sabe que ele não fez nada.',
        ],
        exemplo: `#!/bin/bash
if [ $# -eq 0 ]; then
  echo 'uso: fechamento.sh arquivo' >&2
  exit 1
fi
echo "ok: $1"
`,
        exemploComo: 'bash',
        exemploSaida: `$ bash fechamento.sh
uso: fechamento.sh arquivo
$ echo $?
1
$ bash fechamento.sh vendas.csv
ok: vendas.csv`,
        exemploPedidos: ['bash fechamento.sh', 'echo $?', 'bash fechamento.sh vendas.csv'],
        marcas: ['if', '[ ]', '-f', '-eq', '>&2', 'exit 1'],
      },
      {
        id: 'laco',
        titulo: 'O laço',
        resumo: 'O for repete o bloco para cada item da lista.',
        explicacao: [
          'O `for f in "$@"; do ... done` repete o bloco uma vez para cada argumento, com `f` valendo um de cada vez.',
          'Dentro do laço cabe uma condição. No exemplo, o arquivo que não existe é avisado no erro com `continue`, que pula para o próximo, e os outros seguem sendo contados.',
        ],
        exemplo: `#!/bin/bash
for f in "$@"; do
  if [ ! -f "$f" ]; then
    echo "não achei $f" >&2
    continue
  fi
  echo "$f: $(wc -l < "$f") linhas"
done
`,
        exemploComo: 'bash',
        exemploSaida: `$ bash fechamento.sh cardapio.txt bebidas.txt vendas.csv
cardapio.txt: 7 linhas
não achei bebidas.txt
vendas.csv: 10 linhas`,
        exemploPedidos: ['bash fechamento.sh cardapio.txt bebidas.txt vendas.csv'],
        marcas: ['for', 'do', 'done', 'continue', '!'],
      },
      {
        id: 'ambiente',
        titulo: 'A variável de ambiente',
        resumo: 'O export passa a variável para os programas que o shell chamar.',
        explicacao: [
          'Uma variável do shell, como `PRECO=6`, só existe no shell onde foi criada. Um programa chamado por ele não a vê.',
          'Uma **variável de ambiente** é uma variável que passa adiante. O `export PRECO` faz isso: daí em diante, todo programa que o shell chamar recebe o `PRECO`.',
          'O computador já vem com várias: `HOME` é a sua pasta, `USER` é o seu nome, e `PATH` é a lista de pastas onde o shell procura os comandos.',
        ],
        exemplo: `PRECO=6
bash -c 'echo "preço: $PRECO"'
export PRECO
bash -c 'echo "preço: $PRECO"'
echo $HOME`,
        exemploComo: 'bash',
        exemploSaida: `$ PRECO=6
$ bash -c 'echo "preço: $PRECO"'
preço: 
$ export PRECO
$ bash -c 'echo "preço: $PRECO"'
preço: 6
$ echo $HOME
/home/desbravador`,
        marcas: ['variável de ambiente', 'export', 'HOME', 'USER', 'PATH'],
      },
    ],
  },
  {
    id: 'permissao',
    topicos: [
      {
        id: 'rwx',
        titulo: 'Ler, escrever, executar',
        resumo: 'Três permissões para três tipos de gente.',
        explicacao: [
          'Todo arquivo tem **permissões**: `r` é ler, `w` é escrever e `x` é executar. O `ls -l` as mostra no começo da linha.',
          'São três grupos de três. O primeiro é do **dono**, o segundo do **grupo** e o terceiro de **todo o resto**. Em `-rw-r--r--`, o dono lê e escreve; o grupo e o resto só leem.',
          'O traço no lugar de uma letra quer dizer que aquela permissão falta.',
        ],
        exemplo: `ls -l cardapio.txt`,
        exemploComo: 'bash',
        exemploSaida: `$ ls -l cardapio.txt
-rw-r--r-- 1 desbravador desbravador 101 Dec 20 10:00 cardapio.txt`,
        marcas: ['permissão', 'ls -l', 'r', 'w', 'x', 'dono', 'grupo'],
      },
      {
        id: 'executavel',
        titulo: 'Tornar um script executável',
        resumo: 'Sem o x, o ./ recusa; o chmod u+x dá a permissão ao dono.',
        explicacao: [
          'Para rodar o script pelo caminho, `./fechamento.sh`, sem escrever `bash` na frente, ele precisa do `x`. Sem ele, o sistema recusa com "Permission denied".',
          'O `chmod u+x` dá o `x` ao dono (`u`, de *user*). O `+` acrescenta e o `-` tira.',
          'O `./` diz "aqui nesta pasta". Sem ele o shell procura o nome nas pastas do `PATH`, e não acha.',
        ],
        exemplo: `#!/bin/bash
echo 'cantina fechada'
`,
        exemploComo: 'bash',
        exemploSaida: `$ ./fechamento.sh
bash: ./fechamento.sh: Permission denied
$ chmod u+x fechamento.sh
$ ./fechamento.sh
cantina fechada
$ fechamento.sh
bash: fechamento.sh: command not found`,
        exemploPedidos: ['./fechamento.sh', 'chmod u+x fechamento.sh', './fechamento.sh', 'fechamento.sh'],
        marcas: ['chmod', 'u+x', './', 'Permission denied'],
      },
      {
        id: 'numeros',
        titulo: 'As permissões em números',
        resumo: 'Cada grupo vira um algarismo: ler vale 4, escrever 2, executar 1.',
        explicacao: [
          'As permissões também se escrevem com números. Ler vale 4, escrever vale 2, executar vale 1, e cada grupo é a soma. `rw-` é 6, `r-x` é 5, `rwx` é 7.',
          '`chmod 600` deixa só o dono ler e escrever: é o que se usa num arquivo de senhas. `chmod 755` é o script que todo mundo roda e só o dono muda.',
          'O erro comum é o `chmod 777`: resolve a recusa e deixa qualquer um mudar o arquivo.',
        ],
        exemplo: `chmod 600 fornecedores.txt
ls -l fornecedores.txt
chmod 644 fornecedores.txt
ls -l fornecedores.txt`,
        exemploComo: 'bash',
        exemploSaida: `$ chmod 600 fornecedores.txt
$ ls -l fornecedores.txt
-rw------- 1 desbravador desbravador 206 Dec 20 10:00 fornecedores.txt
$ chmod 644 fornecedores.txt
$ ls -l fornecedores.txt
-rw-r--r-- 1 desbravador desbravador 206 Dec 20 10:00 fornecedores.txt`,
        marcas: ['chmod 600', 'chmod 755', 'chmod 644', '777'],
      },
    ],
  },
  {
    id: 'cron',
    topicos: [
      {
        id: 'tarefa-agendada',
        titulo: 'A tarefa agendada',
        resumo: 'O cron roda o comando na hora marcada, sem ninguém olhando.',
        explicacao: [
          'Uma **tarefa agendada** é um comando que o computador roda sozinho, na hora marcada. Quem faz isso no Linux é o **cron**.',
          'Cada pessoa tem uma tabela, a **crontab**. O `crontab -e` abre a tabela para editar e o `crontab -l` mostra o que está nela.',
          'Cada linha é um horário e um comando. O cron confere a tabela todo minuto, e roda o que estiver marcado para aquele minuto.',
        ],
        exemplo: `$ crontab -l
# min hora dia mês dia-da-semana  comando
0 18 * * 6  /home/desbravador/cantina/fechamento.sh >> /home/desbravador/cantina/fechamento.log 2>&1`,
        exemploComo: 'texto',
        marcas: ['tarefa agendada', 'cron', 'crontab -e', 'crontab -l'],
      },
      {
        id: 'cinco-campos',
        titulo: 'Os cinco campos do horário',
        resumo: 'Minuto, hora, dia do mês, mês e dia da semana.',
        explicacao: [
          'Os cinco primeiros campos são o horário: **minuto**, **hora**, **dia do mês**, **mês** e **dia da semana**. O `*` quer dizer "qualquer um".',
          'O dia da semana vai de 0 a 7, com o domingo valendo 0 e também 7. Sábado é 6, segunda é 1.',
          'Então `0 18 * * 6` é "às 18h00, em todo sábado". E `30 7 * * 1-5` é "às 7h30, de segunda a sexta".',
        ],
        exemplo: `0 18 * * 6     todo sábado, às 18h00
30 7 * * 1-5   de segunda a sexta, às 7h30
0 0 1 * *      todo dia 1º, à meia-noite
*/15 * * * *   a cada quinze minutos`,
        exemploComo: 'texto',
        marcas: ['minuto', 'hora', 'dia da semana', '*', '1-5', '*/15'],
      },
      {
        id: 'ambiente-do-cron',
        titulo: 'O cron não é o seu terminal',
        resumo: 'Outro PATH, outra pasta, e a saída vai para um correio que ninguém lê.',
        explicacao: [
          'O comando que funciona no terminal pode falhar no cron. O cron roda pelo `/bin/sh`, a partir da sua casa, e com um `PATH` curto. O script chamado só pelo nome não é achado: use o caminho inteiro.',
          'O que o comando escreve não aparece em tela nenhuma. Sem redirecionar, vai para o correio do sistema, que quase ninguém lê. Por isso a linha termina com `>> arquivo.log 2>&1`, que leva a saída e o erro para um arquivo.',
          'E o `%` é especial na crontab: ele corta a linha. O `date +%F` precisa virar `date +\\%F` ali dentro.',
        ],
        exemplo: `# errado: o cron não acha o script, e o erro vai para o correio
0 18 * * 6  fechamento.sh

# certo: caminho inteiro, e a saída e o erro num arquivo
0 18 * * 6  /home/desbravador/cantina/fechamento.sh >> /home/desbravador/cantina/fechamento.log 2>&1

# o % corta a linha: escreva \\%
0 18 * * 6  cp /home/desbravador/cantina/vendas.csv /home/desbravador/cantina/vendas-$(date +\\%F).csv`,
        exemploComo: 'texto',
        marcas: ['/bin/sh', 'PATH', 'caminho inteiro', '2>&1', 'correio', '%'],
      },
    ],
  },
  {
    id: 'automatizar',
    topicos: [
      {
        id: 'rodar-duas-vezes',
        titulo: 'O que acontece se rodar duas vezes',
        resumo: 'A cópia que já existe vira pasta de destino, e a segunda cópia entra nela.',
        explicacao: [
          'Um script que roda sozinho vai rodar duas vezes no mesmo dia, cedo ou tarde: alguém testa à mão de tarde, e o cron roda de noite.',
          'O `cp -r logs copia` cria a pasta `copia` na primeira vez. Na segunda, `copia` já existe, e o `cp` entende que é para copiar **para dentro** dela: aparece `copia/logs`.',
          'Antes de copiar, apague a cópia de hoje, se já houver uma. O script certo dá o mesmo resultado rodando uma vez ou dez.',
        ],
        exemplo: `cp -r logs copia
cp -r logs copia
ls copia`,
        exemploComo: 'bash',
        exemploSaida: `$ cp -r logs copia
$ cp -r logs copia
$ ls copia
caixa.log
estoque.log
logs`,
        marcas: ['cp -r', 'rodar duas vezes', 'rm -rf'],
      },
      {
        id: 'guardar-as-novas',
        titulo: 'Guardar só as mais novas',
        resumo: 'Com a data no nome, a ordem do ls é a ordem do tempo.',
        explicacao: [
          'Uma cópia por dia enche o disco. O comum é guardar as mais novas e apagar o resto.',
          'Com a data no nome no formato `AAAA-MM-DD`, a ordem alfabética do `ls` é a mesma ordem do tempo. O `head -n -3` mostra todas as linhas **menos as três últimas**: são as que sobram para apagar.',
          'Num laço, `while read`, cada nome dessa lista é apagado. A data em outro formato, como `21-11-2026`, estragaria a ordem.',
        ],
        exemplo: `mkdir copias
mkdir copias/2026-11-0{1..5}
ls copias | head -n -3
ls copias | head -n -3 | while read d; do rm -r "copias/$d"; done
ls copias`,
        exemploComo: 'bash',
        exemploSaida: `$ mkdir copias
$ mkdir copias/2026-11-0{1..5}
$ ls copias | head -n -3
2026-11-01
2026-11-02
$ ls copias | head -n -3 | while read d; do rm -r "copias/$d"; done
$ ls copias
2026-11-03
2026-11-04
2026-11-05`,
        marcas: ['AAAA-MM-DD', 'head -n -3', 'while read', '{1..5}'],
      },
      {
        id: 'o-registro',
        titulo: 'O registro do que foi feito',
        resumo: 'Uma linha com a data a cada vez, para saber depois se rodou.',
        explicacao: [
          'O cron roda quando ninguém está olhando. Para saber, depois, se ele rodou e se deu certo, o script escreve uma linha num **registro**, o log.',
          'A linha começa com a data, que o `date +%F` escreve. Sempre com `>>`, que acrescenta: com `>`, cada noite apagaria a anterior, e o log teria uma linha só.',
        ],
        exemplo: `echo "$(date -d 2026-11-21 +%F) fechamento ok" >> fechamento.log
echo "$(date -d 2026-11-28 +%F) fechamento ok" >> fechamento.log
cat fechamento.log`,
        exemploComo: 'bash',
        exemploSaida: `$ echo "$(date -d 2026-11-21 +%F) fechamento ok" >> fechamento.log
$ echo "$(date -d 2026-11-28 +%F) fechamento ok" >> fechamento.log
$ cat fechamento.log
2026-11-21 fechamento ok
2026-11-28 fechamento ok`,
        marcas: ['log', 'date +%F', '>>'],
      },
      {
        id: 'documentar',
        titulo: 'A documentação de uso',
        resumo: 'O --help diz o que o script faz e como se chama, sem fazer nada.',
        explicacao: [
          'Um script que outra pessoa vai usar precisa dizer **como se usa**. O costume é o `--help`: o script explica o que faz, que argumentos recebe e onde deixa o resultado, e sai sem fazer nada.',
          'Escreva também um arquivo de uso, como um `LEIAME.md`, com o que precisa estar instalado e a linha do cron que o agenda. Quem pega o script daqui a um ano não sabe o que você sabia.',
        ],
        exemplo: `#!/bin/bash
if [ "$1" = '--help' ] || [ "$1" = '-h' ]; then
  echo 'uso: fechamento.sh'
  echo 'Junta as vendas do dia em fechamento.log.'
  echo 'Sem argumentos. Agendado para todo sábado às 18h.'
  exit 0
fi
echo 'fechando...'
`,
        exemploComo: 'bash',
        exemploSaida: `$ bash fechamento.sh --help
uso: fechamento.sh
Junta as vendas do dia em fechamento.log.
Sem argumentos. Agendado para todo sábado às 18h.
$ echo $?
0`,
        exemploPedidos: ['bash fechamento.sh --help', 'echo $?'],
        marcas: ['--help', '-h', 'documentação de uso', 'LEIAME.md'],
      },
    ],
  },
];

const cap = (id: string): TopicoDeVereda[] => CAPITULOS.find(c => c.id === id)!.topicos;

/** Todos os tópicos, para as travas dos exemplos. */
export const TOPICOS_DE_BASH: TopicoDeVereda[] = CAPITULOS.flatMap(c => c.topicos);

export const MODULOS_DE_BASH: ModuloDeVereda[] = [
  {
    id: 'm1',
    titulo: 'O shell',
    resumo: 'O que é o shell, oito comandos de todo dia e a saída mandada para um arquivo.',
    licoes: [
      {
        id: 'm1-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_BASH['m1-teoria'], perguntas: 4,
        titulo: 'Quem lê o que se digita',
        resumo: 'O comando e os argumentos, o redirecionamento e o código de saída.',
        topicos: cap('shell'),
      },
      {
        id: 'm1-lab', tipo: 'bash', licao: 'redirecionar',
        titulo: 'O relatório das fichas',
        resumo: 'Oito comandos, a lista num arquivo, o erro em outro e o && e o ||.',
        verificacoes: ['ie1-oito-comandos', 'ie1-redirecionar', 'ie1-acrescentar', 'ie1-erro', 'ie1-encadear'],
      },
    ],
  },
  {
    id: 'm2',
    titulo: 'O cano',
    resumo: 'Programas pequenos ligados um no outro.',
    licoes: [
      {
        id: 'm2-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_BASH['m2-teoria'], perguntas: 4,
        titulo: 'Um programa por vez',
        resumo: 'O |, o cut, o sort e o uniq, o cabeçalho e o arquivo que fica vazio.',
        topicos: cap('cano'),
      },
      {
        id: 'm2-lab', tipo: 'bash', licao: 'cano',
        titulo: 'Quantos de cada unidade',
        resumo: 'A contagem das unidades num cano só, que serve também para outra lista.',
        verificacoes: ['ie2-contagem', 'ie2-um-cano'],
      },
    ],
  },
  {
    id: 'm3',
    titulo: 'Procurar',
    resumo: 'O grep em vários arquivos de uma vez.',
    licoes: [
      {
        id: 'm3-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_BASH['m3-teoria'], perguntas: 4,
        titulo: 'A linha que tem',
        resumo: 'O grep, o curinga do shell e a busca por padrão.',
        topicos: cap('busca'),
      },
      {
        id: 'm3-lab', tipo: 'bash', licao: 'grep',
        titulo: 'Os erros da semana',
        resumo: 'Os ERRO de três dias em todos os logs, com uma expressão regular.',
        verificacoes: ['ie3-semana', 'ie3-expressao', 'ie3-contar'],
      },
    ],
  },
  {
    id: 'm4',
    titulo: 'Expressões regulares',
    resumo: 'Padrões que descrevem textos, para filtrar e para transformar.',
    licoes: [
      {
        id: 'm4-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_BASH['m4-teoria'], perguntas: 4,
        titulo: 'Descrever em vez de listar',
        resumo: 'As peças do padrão, as classes, e duas finalidades: filtrar e transformar.',
        topicos: cap('regex'),
      },
      {
        id: 'm4-lab', tipo: 'bash', licao: 'regex',
        titulo: 'Os contatos do clube',
        resumo: 'Os e-mails que não servem achados, e todo telefone arrumado.',
        verificacoes: ['ie4-filtrar', 'ie4-transformar', 'ie4-outra-lista'],
      },
    ],
  },
  {
    id: 'm5',
    titulo: 'O script',
    resumo: 'Comandos num arquivo, com parâmetro, condição e laço.',
    licoes: [
      {
        id: 'm5-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_BASH['m5-teoria'], perguntas: 4,
        titulo: 'O que se repete vira arquivo',
        resumo: 'O $1 e o $#, o if e o [ ], o for e a variável de ambiente.',
        topicos: cap('script'),
      },
      {
        id: 'm5-lab', tipo: 'bash', licao: 'script',
        titulo: 'O resumo das fichas',
        resumo: 'Um script que conta cada arquivo que recebe, e avisa o que faltou.',
        verificacoes: ['ie5-conta', 'ie5-sem-nada', 'ie5-falta', 'ie5-estrutura'],
      },
    ],
  },
  {
    id: 'm6',
    titulo: 'Permissões',
    resumo: 'Quem pode ler, escrever e executar cada arquivo.',
    licoes: [
      {
        id: 'm6-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_BASH['m6-teoria'], perguntas: 4,
        titulo: 'Ler, escrever, executar',
        resumo: 'Os três grupos, o chmod com letras e com números, e o ./.',
        topicos: cap('permissao'),
      },
      {
        id: 'm6-lab', tipo: 'bash', licao: 'permissao',
        titulo: 'O script que não rodava',
        resumo: 'A recusa vista, o x dado ao dono, e o arquivo de senhas fechado.',
        verificacoes: ['ie6-negado', 'ie6-executavel', 'ie6-rodou', 'ie6-senhas'],
      },
    ],
  },
  {
    id: 'm7',
    titulo: 'O cron',
    resumo: 'O comando que roda sozinho, na hora marcada.',
    licoes: [
      {
        id: 'm7-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_BASH['m7-teoria'], perguntas: 4,
        titulo: 'Sem ninguém olhando',
        resumo: 'A crontab, os cinco campos e o que muda quando quem roda é o cron.',
        topicos: cap('cron'),
      },
      {
        id: 'm7-lab', tipo: 'bash', licao: 'cron',
        titulo: 'O resumo de segunda-feira',
        resumo: 'O resumo agendado para segunda às 7h, rodado pelo cron e guardado num arquivo.',
        verificacoes: ['ie7-instalado', 'ie7-segunda', 'ie7-rodou', 'ie7-arquivo'],
      },
    ],
  },
  {
    id: 'm8',
    titulo: 'A tarefa de verdade',
    resumo: 'Uma tarefa repetitiva do clube automatizada, com a documentação de uso.',
    licoes: [
      {
        id: 'm8-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_BASH['m8-teoria'], perguntas: 4,
        titulo: 'Um script que roda toda noite',
        resumo: 'Rodar duas vezes, guardar só as novas, o registro e o --help.',
        topicos: cap('automatizar'),
      },
      {
        id: 'm8-lab', tipo: 'bash', licao: 'backup',
        titulo: 'A cópia de segurança das fichas',
        resumo: 'Uma cópia por dia, as sete mais novas, o registro, o --help e o cron.',
        verificacoes: ['ie8-copia', 'ie8-mesmo-dia', 'ie8-sete', 'ie8-log', 'ie8-ajuda', 'ie8-agendado'],
      },
    ],
  },
];
