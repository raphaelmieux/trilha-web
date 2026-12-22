import type { Question } from '../types';

/*
 * As questões das lições de teoria da CC-IE001 Bash.
 *
 * A definição vale uma vez; depois vêm consequência, discriminação e
 * diagnóstico. Nesta vereda o diagnóstico é quase sempre ler uma linha de
 * comando e dizer o que ela faz de verdade — o > que apagou a lista, o
 * cabeçalho que virou unidade, o script que o cron não acha.
 *
 * Toda alternativa errada diz por que está errada, no campo `porque`, e a
 * certa não carrega motivo nenhum. Nada de crase nem de asterisco: a questão
 * vai para o `QuestionRenderer`, que imprime texto puro.
 */

export const QUESTOES_DE_BASH: Record<string, Question[]> = {
  /* ── Módulo 1 — O shell ── */
  'm1-teoria': [
    {
      id: 'IE1-M1-Q1', type: 'multiple_choice',
      prompt: 'O que é o shell?',
      data: { options: [
        { id: 'a', text: 'O programa que atende cada linha digitada.', correct: true },
        { id: 'b', text: 'A janela preta onde o texto aparece.', porque: 'A janela é o terminal. O shell é o programa que roda dentro dela e entende o que você digita.' },
        { id: 'c', text: 'A pasta onde o sistema guarda todos os comandos.', porque: 'Essas pastas estão no PATH. O shell é quem procura nelas.' },
        { id: 'd', text: 'Uma linguagem só para escrever scripts.', porque: 'O shell também roda scripts, mas antes de tudo é quem atende cada linha digitada.' },
      ]},
      explanation: 'O shell, aqui o Bash, mostra o prompt, lê o comando e os argumentos, acha o programa e o roda.',
    },
    {
      id: 'IE1-M1-Q2', type: 'scenario',
      prompt: 'Em "head -n 3 cardapio.txt", o que é o "cardapio.txt"?',
      data: { scenarios: [
        { id: 'a', text: 'Um argumento do comando head.', correct: true },
        { id: 'b', text: 'O nome do comando que vai rodar.', porque: 'O comando é a primeira palavra, o head. O resto são argumentos.' },
        { id: 'c', text: 'Uma opção, como o -n.', porque: 'Opção é o argumento que começa com traço. O cardapio.txt é o arquivo que o head vai ler.' },
        { id: 'd', text: 'O arquivo onde a saída vai ser guardada.', porque: 'Para guardar seria preciso um >. Aqui o head lê o arquivo e mostra o começo na tela.' },
      ]},
      explanation: 'Cada linha é um comando seguido de argumentos separados por espaço. Opções são argumentos que começam com traço.',
    },
    {
      id: 'IE1-M1-Q3', type: 'scenario',
      prompt: 'A lista.txt tinha dez linhas. Depois de "echo fim > lista.txt", o que ela tem?',
      data: { scenarios: [
        { id: 'a', text: 'Uma linha só, com "fim".', correct: true },
        { id: 'b', text: 'As dez linhas e "fim" no final.', porque: 'Isso seria com >>, que acrescenta. O > apaga o que o arquivo tinha.' },
        { id: 'c', text: 'As dez linhas, sem mudança.', porque: 'O > escreve no arquivo, e escrever com ele troca tudo o que havia.' },
        { id: 'd', text: 'Nada, porque o arquivo já existia.', porque: 'O shell não recusa o >. Ele apaga o conteúdo e escreve o novo, sem avisar.' },
      ]},
      explanation: 'O > troca o que o arquivo tinha. Para acrescentar no fim, é >>.',
    },
    {
      id: 'IE1-M1-Q4', type: 'multiple_choice',
      prompt: 'Para que serve o 2> num comando?',
      data: { options: [
        { id: 'a', text: 'Para mandar só o erro a um arquivo.', correct: true },
        { id: 'b', text: 'Para rodar o comando duas vezes.', porque: 'O 2 é o número do caminho do erro, e não uma contagem.' },
        { id: 'c', text: 'Para guardar a saída em dois arquivos.', porque: 'O 2> leva só o erro. A saída continua indo para onde iria.' },
        { id: 'd', text: 'Para esconder o erro e a saída.', porque: 'Só o erro sai da tela. O resultado continua aparecendo.' },
      ]},
      explanation: 'Todo comando tem duas saídas: a saída e o erro. O > leva a primeira e o 2> leva a segunda.',
    },
    {
      id: 'IE1-M1-Q5', type: 'true_false',
      prompt: 'Um código de saída zero quer dizer que o comando falhou.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'É o contrário: zero quer dizer que deu certo, e qualquer outro número quer dizer que algo falhou.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O zero é o sucesso. O echo $? mostra o código do último comando.',
    },
    {
      id: 'IE1-M1-Q6', type: 'scenario',
      prompt: 'O que a linha "ls fichas || echo faltou" escreve quando a pasta fichas existe?',
      data: { scenarios: [
        { id: 'a', text: 'Só o que o ls mostra.', correct: true },
        { id: 'b', text: 'O que o ls mostra e "faltou".', porque: 'O || só roda o segundo comando se o primeiro falhar. Com a pasta lá, o ls dá certo.' },
        { id: 'c', text: 'Só "faltou".', porque: 'O ls roda de qualquer jeito, e é o resultado dele que decide se o echo roda.' },
        { id: 'd', text: 'Um erro de sintaxe.', porque: 'O || é parte do Bash, e a linha está certa.' },
      ]},
      explanation: 'O && roda o seguinte quando o anterior deu certo, e o || quando ele falhou.',
    },
    {
      id: 'IE1-M1-Q7', type: 'multiple_choice',
      prompt: 'Qual destes comandos apaga um arquivo sem passar pela lixeira?',
      data: { options: [
        { id: 'a', text: 'rm', correct: true },
        { id: 'b', text: 'mv', porque: 'O mv move ou muda o nome. O arquivo continua existindo em outro lugar.' },
        { id: 'c', text: 'rmdir', porque: 'O rmdir só apaga pasta vazia, e recusa arquivo.' },
        { id: 'd', text: 'cat', porque: 'O cat mostra o conteúdo e não muda nada.' },
      ]},
      explanation: 'O rm apaga de vez. Por isso vale olhar com ls antes de apagar.',
    },
  ],

  /* ── Módulo 2 — O cano ── */
  'm2-teoria': [
    {
      id: 'IE1-M2-Q1', type: 'multiple_choice',
      prompt: 'O que o | faz entre dois comandos?',
      data: { options: [
        { id: 'a', text: 'Liga a saída do primeiro à entrada do segundo.', correct: true },
        { id: 'b', text: 'Roda o segundo só se o primeiro der certo.', porque: 'Isso é o &&. O cano liga a saída de um à entrada do outro.' },
        { id: 'c', text: 'Guarda a saída do primeiro num arquivo.', porque: 'Isso é o >. O cano passa direto, sem arquivo no meio.' },
        { id: 'd', text: 'Roda os dois ao mesmo tempo, sem ligação nenhuma.', porque: 'Os dois rodam juntos, mas ligados: o segundo lê o que o primeiro escreve.' },
      ]},
      explanation: 'Encadear com o cano é ligar programas pequenos para fazer o que nenhum faria sozinho.',
    },
    {
      id: 'IE1-M2-Q2', type: 'scenario',
      prompt: 'Alguém contou as unidades com "cut -d, -f2 fichas.csv | sort | uniq -c" e apareceu uma unidade chamada "unidade". Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'O cabeçalho entrou na conta.', correct: true },
        { id: 'b', text: 'O uniq inventou uma linha a mais.', porque: 'O uniq só conta o que recebe. A linha "unidade" estava no arquivo.' },
        { id: 'c', text: 'Faltou o -r no sort.', porque: 'O -r muda a ordem, e não tira linha nenhuma.' },
        { id: 'd', text: 'Alguém digitou "unidade" numa ficha.', porque: 'É o nome da coluna, na primeira linha. O tail -n +2 a tira.' },
      ]},
      explanation: 'A primeira linha de um CSV diz o nome das colunas. O tail -n +2 começa da segunda linha.',
    },
    {
      id: 'IE1-M2-Q3', type: 'scenario',
      prompt: 'Sem o sort antes, o "uniq -c" conta errado. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'Ele só junta as iguais vizinhas.', correct: true },
        { id: 'b', text: 'Ele só funciona em arquivo ordenado pelo nome.', porque: 'Ele funciona em qualquer entrada, mas só junta as iguais que ficam lado a lado.' },
        { id: 'c', text: 'O sort é quem conta, e o uniq só mostra.', porque: 'Quem conta é o uniq -c. O sort só põe as iguais vizinhas.' },
        { id: 'd', text: 'Sem sort, o uniq apaga as repetidas.', porque: 'Ele não apaga nada do arquivo, só junta o que lê.' },
      ]},
      explanation: 'O sort deixa as linhas iguais vizinhas, e aí o uniq -c as junta e conta.',
    },
    {
      id: 'IE1-M2-Q4', type: 'scenario',
      prompt: 'Depois de "sort cardapio.txt > cardapio.txt", o cardápio ficou vazio. O que aconteceu?',
      data: { scenarios: [
        { id: 'a', text: 'O > apagou tudo antes da leitura.', correct: true },
        { id: 'b', text: 'O sort não aceita arquivo com acento.', porque: 'O sort ordena qualquer texto. O problema foi a ordem em que o shell abriu o arquivo.' },
        { id: 'c', text: 'O sort apagou as linhas repetidas.', porque: 'Sem o -u, o sort não tira nada. O arquivo foi esvaziado pelo >.' },
        { id: 'd', text: 'O shell recusou e não fez nada.', porque: 'O shell não avisa. Ele abre com > e apaga, e o sort lê um arquivo vazio.' },
      ]},
      explanation: 'O shell abre o > antes de o comando rodar. Escreva em outro arquivo, ou use sort -o.',
    },
    {
      id: 'IE1-M2-Q5', type: 'multiple_choice',
      prompt: 'O que o "cut -d, -f3" faz?',
      data: { options: [
        { id: 'a', text: 'Tira a terceira coluna do CSV.', correct: true },
        { id: 'b', text: 'Apaga a terceira linha do arquivo.', porque: 'O cut trabalha com colunas, e não com linhas.' },
        { id: 'c', text: 'Corta o arquivo em três pedaços.', porque: 'O -f3 diz qual coluna pegar, e o -d, diz que a vírgula separa as colunas.' },
        { id: 'd', text: 'Mostra as três primeiras colunas.', porque: 'Para isso seria -f1-3. O -f3 pega só a terceira.' },
      ]},
      explanation: 'O -d diz o separador e o -f diz qual coluna. Num CSV o separador é a vírgula.',
    },
    {
      id: 'IE1-M2-Q6', type: 'true_false',
      prompt: 'Um cano com quatro programas precisa de três arquivos temporários no meio.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O cano passa o texto direto de um programa para o outro, sem arquivo nenhum.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O cano liga a saída de um à entrada do outro. Arquivo só aparece se alguém usar o >.',
    },
    {
      id: 'IE1-M2-Q7', type: 'scenario',
      prompt: 'Qual cano mostra as unidades da mais cheia para a mais vazia, sem o cabeçalho?',
      data: { scenarios: [
        { id: 'a', text: 'cut -d, -f2 fichas.csv | tail -n +2 | sort | uniq -c | sort -rn', correct: true },
        { id: 'b', text: 'cut -d, -f2 fichas.csv | tail -n +2 | uniq -c | sort -rn | head -n 20', porque: 'Falta o sort antes do uniq, que só junta as iguais vizinhas; e o head corta a lista.' },
        { id: 'c', text: 'cut -d, -f2 fichas.csv | tail -n +2 | sort | uniq -c', porque: 'Conta certo, mas em ordem alfabética. Falta o sort -rn no fim.' },
        { id: 'd', text: 'sort fichas.csv | uniq -c | sort -rn', porque: 'Conta linhas inteiras, e não a coluna da unidade.' },
      ]},
      explanation: 'Tirar a coluna, tirar o cabeçalho, ordenar, contar e ordenar pelo número: cada programa faz uma parte.',
    },
  ],

  /* ── Módulo 3 — Procurar ── */
  'm3-teoria': [
    {
      id: 'IE1-M3-Q1', type: 'multiple_choice',
      prompt: 'O que o "grep ERRO caixa.log" mostra?',
      data: { options: [
        { id: 'a', text: 'As linhas do arquivo que têm ERRO.', correct: true },
        { id: 'b', text: 'Quantas vezes ERRO aparece.', porque: 'Para contar é o grep -c. Sem ele, o grep mostra as linhas.' },
        { id: 'c', text: 'O arquivo inteiro, com ERRO em destaque.', porque: 'O grep mostra só as linhas que casam, e esconde as outras.' },
        { id: 'd', text: 'As linhas que não têm ERRO.', porque: 'Isso é o grep -v, que inverte a busca.' },
      ]},
      explanation: 'O grep filtra: só passam as linhas que têm o texto procurado.',
    },
    {
      id: 'IE1-M3-Q2', type: 'scenario',
      prompt: 'Em "grep ERRO logs/*.log", quem troca o "logs/*.log" pelos nomes dos arquivos?',
      data: { scenarios: [
        { id: 'a', text: 'O shell, antes de o grep rodar.', correct: true },
        { id: 'b', text: 'O próprio grep, ao abrir a pasta.', porque: 'O grep já recebe os nomes prontos. Quem troca o curinga é o shell.' },
        { id: 'c', text: 'Ninguém: o grep procura o texto "*.log".', porque: 'Sem aspas, o shell troca o curinga pelos nomes que casam com ele.' },
        { id: 'd', text: 'O sistema de arquivos, quando o grep pede.', porque: 'A troca acontece no shell, e o echo logs/*.log mostra o resultado dela.' },
      ]},
      explanation: 'O curinga é do shell. O echo logs/*.log mostra os nomes que o grep vai receber.',
    },
    {
      id: 'IE1-M3-Q3', type: 'multiple_choice',
      prompt: 'Com mais de um arquivo, o que o grep acrescenta em cada linha encontrada?',
      data: { options: [
        { id: 'a', text: 'O nome do arquivo de origem.', correct: true },
        { id: 'b', text: 'O número da linha.', porque: 'O número só aparece com -n. O nome do arquivo aparece sozinho quando há mais de um.' },
        { id: 'c', text: 'A data em que o arquivo foi mudado.', porque: 'O grep não mostra data nenhuma. Ele mostra o nome do arquivo e a linha.' },
        { id: 'd', text: 'Nada, as linhas saem iguais.', porque: 'Com vários arquivos, sem o nome não daria para saber de qual veio cada linha.' },
      ]},
      explanation: 'Com mais de um arquivo, cada linha vem com o nome do arquivo e dois-pontos na frente.',
    },
    {
      id: 'IE1-M3-Q4', type: 'scenario',
      prompt: 'Você quer saber quantos ERRO tem cada log da pasta logs, numa linha só. Qual comando?',
      data: { scenarios: [
        { id: 'a', text: 'grep -c ERRO logs/*.log', correct: true },
        { id: 'b', text: 'grep ERRO logs/*.log | wc -l', porque: 'Conta o total de todos os arquivos juntos, e não o de cada um.' },
        { id: 'c', text: 'grep -n ERRO logs/*.log', porque: 'O -n mostra o número de cada linha, e não quantas são.' },
        { id: 'd', text: 'wc -l logs/*.log', porque: 'Conta todas as linhas de cada arquivo, com ERRO ou sem.' },
      ]},
      explanation: 'O -c conta as linhas que casam, arquivo por arquivo.',
    },
    {
      id: 'IE1-M3-Q5', type: 'true_false',
      prompt: 'O padrão de um grep -E deve ir entre aspas simples, para o shell não mexer nele antes.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Sem aspas, o shell pode trocar o * pelos nomes de arquivos e ler o | como um cano.' },
      ]},
      explanation: 'Entre aspas simples, o padrão chega ao grep exatamente como foi escrito.',
    },
    {
      id: 'IE1-M3-Q6', type: 'scenario',
      prompt: 'O que o padrão "2026-11-(14|21) .*ERRO" pega?',
      data: { scenarios: [
        { id: 'a', text: 'As de 14 ou 21 de novembro com ERRO.', correct: true },
        { id: 'b', text: 'As linhas de 14 a 21 de novembro.', porque: 'O (14|21) quer dizer 14 ou 21, e não os dias no meio.' },
        { id: 'c', text: 'Só as linhas com o texto "(14|21)".', porque: 'Com -E, os parênteses e o | são peças do padrão, e não letras.' },
        { id: 'd', text: 'Todas as linhas de novembro com ERRO.', porque: 'Os outros dias não casam com o (14|21).' },
      ]},
      explanation: 'O | escolhe entre as duas opções, e o .* aceita qualquer coisa entre a data e o ERRO.',
    },
    {
      id: 'IE1-M3-Q7', type: 'multiple_choice',
      prompt: 'Como procurar um texto numa pasta inteira, incluindo as pastas de dentro?',
      data: { options: [
        { id: 'a', text: 'Com o grep -r.', correct: true },
        { id: 'b', text: 'Com o grep -v.', porque: 'O -v inverte a busca. Quem entra nas pastas é o -r.' },
        { id: 'c', text: 'Com o grep -i.', porque: 'O -i não liga para maiúsculas. Ele não entra em pasta nenhuma.' },
        { id: 'd', text: 'Com o grep e o nome da pasta, sem opção.', porque: 'Sem o -r o grep diz que é uma pasta e não lê nada dentro dela.' },
      ]},
      explanation: 'O -r percorre a pasta e as de dentro, e procura em cada arquivo.',
    },
  ],

  /* ── Módulo 4 — Expressões regulares ── */
  'm4-teoria': [
    {
      id: 'IE1-M4-Q1', type: 'multiple_choice',
      prompt: 'O que é uma expressão regular?',
      data: { options: [
        { id: 'a', text: 'Um padrão que descreve vários textos.', correct: true },
        { id: 'b', text: 'Uma lista de todas as palavras procuradas.', porque: 'A graça é não precisar listar: o padrão descreve todas de uma vez.' },
        { id: 'c', text: 'Um comando do Bash para apagar texto.', porque: 'Ela não é um comando. Programas como o grep e o sed a usam.' },
        { id: 'd', text: 'Uma frase escrita sem erro de português.', porque: 'O "regular" fala de regra, de padrão. Não tem relação com escrever certo.' },
      ]},
      explanation: 'Em vez de listar os textos, a expressão regular descreve como eles são.',
    },
    {
      id: 'IE1-M4-Q2', type: 'scenario',
      prompt: 'Qual destas linhas casa com o padrão "^suco"?',
      data: { scenarios: [
        { id: 'a', text: 'suco de caju', correct: true },
        { id: 'b', text: 'meio suco', porque: 'O ^ exige que suco esteja no começo da linha.' },
        { id: 'c', text: 'Suco de uva', porque: 'Sem o -i, maiúscula e minúscula são diferentes.' },
        { id: 'd', text: 'pastel e suco', porque: 'Aqui suco está no fim, e o ^ pede o começo.' },
      ]},
      explanation: 'O ^ é o começo da linha, e o $ é o fim.',
    },
    {
      id: 'IE1-M4-Q3', type: 'multiple_choice',
      prompt: 'No grep -E, o que quer dizer [0-9]{4}?',
      data: { options: [
        { id: 'a', text: 'Quatro algarismos seguidos.', correct: true },
        { id: 'b', text: 'O número 4, escrito com algarismo.', porque: 'O {4} diz quantas vezes repetir a peça de antes, e a peça é um algarismo qualquer.' },
        { id: 'c', text: 'Qualquer número de 0 a 4.', porque: 'O [0-9] é um algarismo de 0 a 9, e o {4} é a repetição.' },
        { id: 'd', text: 'Quatro letras ou algarismos.', porque: 'Letra não entra: o [0-9] só aceita algarismos.' },
      ]},
      explanation: 'O [0-9] é uma classe, um algarismo qualquer, e o {4} repete essa classe quatro vezes.',
    },
    {
      id: 'IE1-M4-Q4', type: 'scenario',
      prompt: 'Você quer achar os e-mails errados da lista. Qual caminho é mais seguro?',
      data: { scenarios: [
        { id: 'a', text: 'Descrever o certo e mostrar o que foge dele.', correct: true },
        { id: 'b', text: 'Procurar cada jeito de errar, um de cada vez, até acabar.', porque: 'Sempre sobra um jeito de errar que ninguém pensou. Descrever o certo pega todos.' },
        { id: 'c', text: 'Procurar as linhas sem a palavra "email".', porque: 'A lista não tem essa palavra em lugar nenhum. O que muda é o formato.' },
        { id: 'd', text: 'Contar as linhas com wc -l.', porque: 'Contar diz quantas são, e não quais estão erradas.' },
      ]},
      explanation: 'Filtrar é uma das finalidades da expressão regular: separar o que segue a regra do que foge dela.',
    },
    {
      id: 'IE1-M4-Q5', type: 'multiple_choice',
      prompt: 'No sed -E \'s/^([0-9]{2})([0-9]{8})$/(\\1) \\2/\', o que é o \\1?',
      data: { options: [
        { id: 'a', text: 'O pedaço dos primeiros parênteses.', correct: true },
        { id: 'b', text: 'O número 1 escrito na troca.', porque: 'A barra antes do 1 faz dele uma referência ao pedaço guardado, e não o algarismo.' },
        { id: 'c', text: 'A primeira linha do arquivo que o sed está lendo.', porque: 'O sed troca dentro de cada linha. O \\1 é um pedaço da linha.' },
        { id: 'd', text: 'O primeiro argumento do script.', porque: 'Esse é o $1, do shell. O \\1 é do sed, e vem dos parênteses.' },
      ]},
      explanation: 'Os parênteses guardam pedaços, e o \\1, o \\2 e assim por diante os põem de volta.',
    },
    {
      id: 'IE1-M4-Q6', type: 'true_false',
      prompt: 'Uma expressão regular serve tanto para achar linhas quanto para mudar pedaços delas.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'O grep a usa para filtrar, e o sed a usa para trocar. São duas finalidades diferentes.' },
      ]},
      explanation: 'Filtrar e transformar são duas finalidades da mesma ferramenta.',
    },
    {
      id: 'IE1-M4-Q7', type: 'scenario',
      prompt: 'O padrão "p.p" casa com "pipoca". Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'O ponto vale qualquer caractere.', correct: true },
        { id: 'b', text: 'Porque o ponto quer dizer a letra "o".', porque: 'O ponto não é uma letra fixa: vale qualquer caractere.' },
        { id: 'c', text: 'Porque pipoca tem um ponto no meio.', porque: 'Não tem. Na expressão regular, o ponto é coringa.' },
        { id: 'd', text: 'Não casa: falta o asterisco.', porque: 'O asterisco não é necessário. O "pip" já casa com p, um caractere, p.' },
      ]},
      explanation: 'O ponto é um caractere qualquer. Para procurar um ponto de verdade, escreve-se \\.',
    },
  ],

  /* ── Módulo 5 — O script ── */
  'm5-teoria': [
    {
      id: 'IE1-M5-Q1', type: 'multiple_choice',
      prompt: 'O que é um script de shell?',
      data: { options: [
        { id: 'a', text: 'Um arquivo com comandos, rodados em ordem.', correct: true },
        { id: 'b', text: 'Um programa que precisa ser compilado antes.', porque: 'O shell lê e roda o script linha por linha, sem compilar.' },
        { id: 'c', text: 'Uma lista de comandos que só roda uma vez.', porque: 'A vantagem é justamente rodar de novo sempre que precisar.' },
        { id: 'd', text: 'O histórico do que foi digitado no terminal.', porque: 'O histórico é guardado sozinho. O script é um arquivo que alguém escreveu.' },
      ]},
      explanation: 'O que se repete vira script: os comandos ficam num arquivo, e ninguém precisa lembrar deles.',
    },
    {
      id: 'IE1-M5-Q2', type: 'scenario',
      prompt: 'Com "bash resumo.sh aguia.csv onca.csv", quanto vale o $# dentro do script?',
      data: { scenarios: [
        { id: 'a', text: '2', correct: true },
        { id: 'b', text: '3', porque: 'O nome do script não conta. São dois argumentos.' },
        { id: 'c', text: 'aguia.csv', porque: 'Esse é o $1. O $# é quantos argumentos vieram.' },
        { id: 'd', text: '0', porque: 'Zero seria sem argumento nenhum.' },
      ]},
      explanation: 'O $# conta os argumentos, o $1 é o primeiro e o "$@" é a lista de todos.',
    },
    {
      id: 'IE1-M5-Q3', type: 'scenario',
      prompt: 'O shell respondeu "[$#: command not found". O que está errado em "if [$# -eq 0]"?',
      data: { scenarios: [
        { id: 'a', text: 'Faltam espaços nos colchetes.', correct: true },
        { id: 'b', text: 'O -eq não existe no Bash.', porque: 'O -eq existe e compara números. O problema é o colchete grudado.' },
        { id: 'c', text: 'Falta o "then" na mesma linha.', porque: 'O then pode vir na linha de baixo. O shell nem chegou lá.' },
        { id: 'd', text: 'O $# só funciona fora do if.', porque: 'O $# funciona em qualquer lugar do script.' },
      ]},
      explanation: 'O [ é um comando, e precisa de espaço dos dois lados, como qualquer comando.',
    },
    {
      id: 'IE1-M5-Q4', type: 'multiple_choice',
      prompt: 'Num laço "for f in "$@"", o que o "continue" faz?',
      data: { options: [
        { id: 'a', text: 'Pula para o próximo item.', correct: true },
        { id: 'b', text: 'Para o laço inteiro.', porque: 'Quem para o laço é o break. O continue só pula o resto desta volta.' },
        { id: 'c', text: 'Repete o mesmo item outra vez.', porque: 'O laço segue em frente: o continue vai para o próximo.' },
        { id: 'd', text: 'Sai do script com erro.', porque: 'Quem sai é o exit. O continue fica dentro do laço.' },
      ]},
      explanation: 'O continue pula o resto da volta e passa para o próximo item.',
    },
    {
      id: 'IE1-M5-Q5', type: 'scenario',
      prompt: 'O script não recebeu nenhum arquivo. O que ele deve fazer?',
      data: { scenarios: [
        { id: 'a', text: 'Explicar o uso e sair com exit 1.', correct: true },
        { id: 'b', text: 'Não escrever nada e sair com exit 0.', porque: 'Zero diz que deu certo, e quem chamou acha que o resumo foi feito.' },
        { id: 'c', text: 'Escolher um arquivo qualquer da pasta.', porque: 'Adivinhar o que a pessoa queria faz o script trabalhar sobre o arquivo errado.' },
        { id: 'd', text: 'Repetir até alguém digitar um nome.', porque: 'No cron ninguém digita nada, e o script ficaria parado para sempre.' },
      ]},
      explanation: 'O uso vai no erro, com >&2, e o código diferente de zero avisa quem chamou.',
    },
    {
      id: 'IE1-M5-Q6', type: 'scenario',
      prompt: 'Depois de "PRECO=6", o comando "bash -c \'echo $PRECO\'" escreveu uma linha vazia. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'Faltou o export.', correct: true },
        { id: 'b', text: 'O nome tinha de ser minúsculo.', porque: 'Maiúscula ou minúscula, tanto faz. Faltou o export.' },
        { id: 'c', text: 'O 6 precisava estar entre aspas.', porque: 'Com ou sem aspas, a variável só existe no shell onde foi criada.' },
        { id: 'd', text: 'O bash -c não lê variável nenhuma.', porque: 'Ele lê as variáveis de ambiente. Depois do export, mostra o 6.' },
      ]},
      explanation: 'Uma variável de ambiente é a que passa adiante. O export faz a variável do shell passar.',
    },
    {
      id: 'IE1-M5-Q7', type: 'true_false',
      prompt: 'O PATH é a lista de pastas onde o shell procura os comandos.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'É exatamente isso. Por isso um script fora dessas pastas precisa do caminho.' },
      ]},
      explanation: 'O PATH é uma variável de ambiente. O comando que não está nas pastas dela não é achado pelo nome.',
    },
  ],

  /* ── Módulo 6 — Permissões ── */
  'm6-teoria': [
    {
      id: 'IE1-M6-Q1', type: 'multiple_choice',
      prompt: 'O que quer dizer o "x" de uma permissão?',
      data: { options: [
        { id: 'a', text: 'Que o arquivo pode ser executado.', correct: true },
        { id: 'b', text: 'Que o arquivo foi apagado.', porque: 'Apagado o arquivo nem aparece. O x é a permissão de executar.' },
        { id: 'c', text: 'Que o arquivo está proibido para todos.', porque: 'Proibido é o traço no lugar das letras. O x dá uma permissão.' },
        { id: 'd', text: 'Que o arquivo é uma pasta.', porque: 'Pasta aparece com d no começo da linha do ls -l.' },
      ]},
      explanation: 'O r é ler, o w é escrever e o x é executar.',
    },
    {
      id: 'IE1-M6-Q2', type: 'scenario',
      prompt: 'O ls -l mostra "-rw-r--r--". O que o grupo pode fazer com o arquivo?',
      data: { scenarios: [
        { id: 'a', text: 'Só ler.', correct: true },
        { id: 'b', text: 'Ler e escrever.', porque: 'Ler e escrever é o dono, no primeiro trio. O grupo é o segundo: r--.' },
        { id: 'c', text: 'Nada.', porque: 'O segundo trio tem o r, então o grupo lê.' },
        { id: 'd', text: 'Ler e executar.', porque: 'Não há x em trio nenhum desta linha.' },
      ]},
      explanation: 'Depois do primeiro caractere vêm três trios: o do dono, o do grupo e o do resto.',
    },
    {
      id: 'IE1-M6-Q3', type: 'scenario',
      prompt: '"./resumo.sh" respondeu "Permission denied", e "bash resumo.sh" funciona. O que falta?',
      data: { scenarios: [
        { id: 'a', text: 'O x, com chmod u+x.', correct: true },
        { id: 'b', text: 'A permissão de ler, com chmod u+r.', porque: 'O bash resumo.sh lê o arquivo, então a leitura já existe. Falta o x.' },
        { id: 'c', text: 'Rodar como outro usuário.', porque: 'O dono é você mesmo. Só falta a permissão de executar.' },
        { id: 'd', text: 'Pôr o script dentro do PATH.', porque: 'Com o ./, o shell já sabe onde ele está. A recusa é por falta do x.' },
      ]},
      explanation: 'Para rodar pelo caminho, o arquivo precisa do x. O chmod u+x dá ao dono.',
    },
    {
      id: 'IE1-M6-Q4', type: 'multiple_choice',
      prompt: 'Qual número deixa um arquivo de senhas só para o dono ler e escrever?',
      data: { options: [
        { id: 'b', text: '644', porque: 'O 644 deixa o grupo e o resto lerem as senhas.' },
        { id: 'c', text: '777', porque: 'O 777 deixa qualquer um ler, mudar e executar.' },
        { id: 'd', text: '700', porque: 'Também fecha para os outros, mas dá o x a um arquivo que não é programa.' },
        { id: 'a', text: '600', correct: true },
      ]},
      explanation: 'Ler vale 4 e escrever vale 2: 6 para o dono, e 0 para o grupo e para o resto.',
    },
    {
      id: 'IE1-M6-Q5', type: 'true_false',
      prompt: 'O chmod 777 é um bom jeito de resolver um "Permission denied".',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Resolve a recusa e deixa qualquer pessoa do computador mudar o arquivo.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Dê só a permissão que falta, para quem precisa. Num script, o chmod u+x ou o 755.',
    },
    {
      id: 'IE1-M6-Q6', type: 'scenario',
      prompt: 'O script tem o x, e "resumo.sh", sem o ./, respondeu "command not found". Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'Sem caminho, ele só procura no PATH.', correct: true },
        { id: 'b', text: 'O x foi perdido ao rodar.', porque: 'A permissão continua lá. O problema é onde o shell procurou.' },
        { id: 'c', text: 'O arquivo precisa terminar em .exe.', porque: 'No Linux, o nome não decide nada. Quem decide é a permissão e o caminho.' },
        { id: 'd', text: 'Falta o #!/bin/bash na primeira linha.', porque: 'Sem ele o erro seria outro. Aqui o shell nem achou o arquivo.' },
      ]},
      explanation: 'O ./ diz "aqui nesta pasta". Sem caminho, o shell só procura nas pastas do PATH.',
    },
    {
      id: 'IE1-M6-Q7', type: 'multiple_choice',
      prompt: 'Quanto vale "r-x" em número?',
      data: { options: [
        { id: 'b', text: '3', porque: 'O 3 é escrever e executar, -wx.' },
        { id: 'c', text: '6', porque: 'O 6 é ler e escrever, rw-.' },
        { id: 'd', text: '7', porque: 'O 7 é as três, rwx.' },
        { id: 'a', text: '5', correct: true },
      ]},
      explanation: 'Ler vale 4 e executar vale 1: 4 mais 1 dá 5.',
    },
  ],

  /* ── Módulo 7 — O cron ── */
  'm7-teoria': [
    {
      id: 'IE1-M7-Q1', type: 'multiple_choice',
      prompt: 'O que é uma tarefa agendada?',
      data: { options: [
        { id: 'a', text: 'Um comando que o computador roda sozinho na hora marcada.', correct: true },
        { id: 'b', text: 'Um lembrete que aparece na tela para alguém rodar o comando.', porque: 'Ninguém precisa estar lá: o próprio computador roda o comando.' },
        { id: 'c', text: 'Um comando que só roda quando o computador liga.', porque: 'Ela roda na hora marcada, seja qual for.' },
        { id: 'd', text: 'Um script que roda mais rápido.', porque: 'O cron não muda a velocidade, só a hora em que o comando roda.' },
      ]},
      explanation: 'No Linux, quem roda as tarefas agendadas é o cron, a partir da crontab de cada pessoa.',
    },
    {
      id: 'IE1-M7-Q2', type: 'scenario',
      prompt: 'Qual linha da crontab roda o comando toda segunda-feira às 7h00?',
      data: { scenarios: [
        { id: 'b', text: '7 0 * * 1 comando', porque: 'O primeiro campo é o minuto. Isto é meia-noite e sete.' },
        { id: 'c', text: '0 7 1 * * comando', porque: 'O 1 no terceiro campo é o dia 1º do mês, e não a segunda-feira.' },
        { id: 'd', text: '0 7 * * * comando', porque: 'Com * no dia da semana, roda todo dia.' },
        { id: 'a', text: '0 7 * * 1 comando', correct: true },
      ]},
      explanation: 'Os campos são minuto, hora, dia do mês, mês e dia da semana, e a segunda é o 1.',
    },
    {
      id: 'IE1-M7-Q3', type: 'scenario',
      prompt: 'No terminal o "resumo.sh" funciona; na crontab, a linha "0 7 * * 1 resumo.sh" nunca faz nada. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'Falta o caminho inteiro do script.', correct: true },
        { id: 'b', text: 'O cron só roda programas do sistema.', porque: 'Ele roda qualquer comando, desde que consiga achar.' },
        { id: 'c', text: 'Faltou rodar o crontab -l depois.', porque: 'O -l só mostra a tabela. Ele não muda nada.' },
        { id: 'd', text: 'O cron não roda às segundas.', porque: 'Roda em qualquer dia. O problema é achar o script.' },
      ]},
      explanation: 'O cron tem um PATH curto e não procura onde o seu terminal procura. Use o caminho inteiro.',
    },
    {
      id: 'IE1-M7-Q4', type: 'multiple_choice',
      prompt: 'Onde vai parar o que um comando do cron escreve, quando ninguém redirecionou?',
      data: { options: [
        { id: 'a', text: 'No correio do sistema.', correct: true },
        { id: 'b', text: 'Na tela de quem estiver no computador.', porque: 'O cron não tem tela. A saída vai para o correio do sistema.' },
        { id: 'c', text: 'Num arquivo com o nome do script.', porque: 'Só se alguém escrever o >> na linha. Sem isso, vai para o correio.' },
        { id: 'd', text: 'Em lugar nenhum: o cron apaga.', porque: 'Ela não some: vai para o correio do sistema.' },
      ]},
      explanation: 'Por isso a linha da crontab termina com >> arquivo.log 2>&1.',
    },
    {
      id: 'IE1-M7-Q5', type: 'true_false',
      prompt: 'Na crontab, o símbolo % pode ser usado sem cuidado, como no terminal.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Na crontab o % corta a linha: o date +%F precisa virar date +\\%F.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O % é especial na crontab, e precisa da barra antes.',
    },
    {
      id: 'IE1-M7-Q6', type: 'scenario',
      prompt: 'O que o "2>&1" faz no fim de uma linha da crontab?',
      data: { scenarios: [
        { id: 'a', text: 'Junta o erro à saída.', correct: true },
        { id: 'b', text: 'Roda o comando duas vezes.', porque: 'O 2 é o caminho do erro. Ele não conta nada.' },
        { id: 'c', text: 'Apaga o erro.', porque: 'O erro não some: vai junto com a saída para o arquivo.' },
        { id: 'd', text: 'Manda a saída para o correio.', porque: 'É o contrário: ele tira o erro do correio e o põe no arquivo.' },
      ]},
      explanation: 'O 2>&1 junta o erro à saída. Com o >> antes, os dois vão para o arquivo.',
    },
    {
      id: 'IE1-M7-Q7', type: 'multiple_choice',
      prompt: 'O que quer dizer "30 7 * * 1-5"?',
      data: { options: [
        { id: 'a', text: 'Às 7h30, de segunda a sexta.', correct: true },
        { id: 'b', text: 'Às 30h07, de segunda a sexta.', porque: 'Não existe 30 horas. O primeiro campo é o minuto e o segundo é a hora.' },
        { id: 'c', text: 'Às 7h30, do dia 1º ao 5 do mês.', porque: 'O 1-5 está no quinto campo, que é o dia da semana.' },
        { id: 'd', text: 'De 30 em 30 minutos, a partir das 7h.', porque: 'A cada intervalo se escreve com barra, como */30.' },
      ]},
      explanation: 'O 1-5 é uma faixa: segunda, terça, quarta, quinta e sexta.',
    },
  ],

  /* ── Módulo 8 — A tarefa de verdade ── */
  'm8-teoria': [
    {
      id: 'IE1-M8-Q1', type: 'scenario',
      prompt: 'O backup rodou duas vezes no mesmo dia e apareceu "copia/fichas" dentro de "copia". Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'A pasta já existia, e o cp copiou para dentro.', correct: true },
        { id: 'b', text: 'O cp -r sempre cria uma pasta a mais.', porque: 'Na primeira vez não criou. O que mudou foi a pasta já existir.' },
        { id: 'c', text: 'O cron rodou dois scripts diferentes, um depois do outro.', porque: 'Foi o mesmo script, duas vezes. A segunda achou a pasta lá.' },
        { id: 'd', text: 'Faltou o 2>&1 na linha do cron.', porque: 'O 2>&1 cuida do erro. Ele não muda o que o cp copia.' },
      ]},
      explanation: 'Quando o destino existe, o cp copia para dentro dele. Apague a cópia de hoje antes de copiar.',
    },
    {
      id: 'IE1-M8-Q2', type: 'multiple_choice',
      prompt: 'Por que a data no nome da cópia vai no formato AAAA-MM-DD?',
      data: { options: [
        { id: 'a', text: 'Assim a ordem alfabética é a do tempo.', correct: true },
        { id: 'b', text: 'Porque o Linux não aceita outro formato.', porque: 'Aceita qualquer um. Só que DD-MM-AAAA põe o dia 2 de março antes de 9 de janeiro.' },
        { id: 'c', text: 'Porque é mais curto.', porque: 'Tem o mesmo tamanho dos outros formatos.' },
        { id: 'd', text: 'Porque o date não escreve de outro jeito.', porque: 'O date escreve em vários formatos. Este é escolhido pela ordem.' },
      ]},
      explanation: 'Com o ano primeiro, o ls já põe as cópias da mais velha para a mais nova.',
    },
    {
      id: 'IE1-M8-Q3', type: 'scenario',
      prompt: 'Há dez cópias. O que o "ls backups | head -n -7" mostra?',
      data: { scenarios: [
        { id: 'a', text: 'As três mais velhas.', correct: true },
        { id: 'b', text: 'As sete mais novas.', porque: 'O -7 com sinal de menos mostra tudo menos as sete últimas.' },
        { id: 'c', text: 'As sete mais velhas.', porque: 'Sobram três: são dez, menos as sete últimas.' },
        { id: 'd', text: 'Nenhuma: o -7 é uma opção que não existe.', porque: 'O head -n com número negativo existe, e corta as linhas do fim.' },
      ]},
      explanation: 'O head -n -7 mostra todas as linhas menos as sete últimas, que são as mais novas.',
    },
    {
      id: 'IE1-M8-Q4', type: 'true_false',
      prompt: 'No registro do backup, cada noite deve escrever com >, para o log ficar curto.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Com >, cada noite apaga a anterior, e o log deixa de contar a história.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O log acrescenta, com >>: uma linha por vez, para saber depois quando rodou.',
    },
    {
      id: 'IE1-M8-Q5', type: 'multiple_choice',
      prompt: 'O que o backup.sh --help deve fazer?',
      data: { options: [
        { id: 'a', text: 'Explicar o uso, sem fazer cópia.', correct: true },
        { id: 'b', text: 'Fazer a cópia e mostrar o que fez.', porque: 'Quem pede ajuda quer saber o que o script faz antes de deixá-lo fazer.' },
        { id: 'c', text: 'Mostrar o código do script.', porque: 'A ajuda diz como usar. O código pode ser lido com cat.' },
        { id: 'd', text: 'Abrir o manual do Bash.', porque: 'A ajuda é do script, e diz o que só quem escreveu sabe.' },
      ]},
      explanation: 'A documentação de uso diz o que o script faz, como se chama e onde deixa o resultado.',
    },
    {
      id: 'IE1-M8-Q6', type: 'scenario',
      prompt: 'Qual é o melhor teste de que o backup ficou pronto para o cron?',
      data: { scenarios: [
        { id: 'a', text: 'Rodar várias vezes, em dias diferentes.', correct: true },
        { id: 'b', text: 'Rodar uma vez e ver que não deu erro.', porque: 'Os problemas aparecem na segunda vez e no oitavo dia: a cópia dentro da cópia e a pasta que enche.' },
        { id: 'c', text: 'Ler o script com atenção.', porque: 'Ler ajuda, mas o cp para dentro da pasta só se vê rodando.' },
        { id: 'd', text: 'Instalar no cron e esperar a semana para ver o que acontece.', porque: 'Esperar a semana inteira para descobrir um erro custa caro. Teste antes.' },
      ]},
      explanation: 'O script que roda sozinho precisa dar certo na décima vez, e não só na primeira.',
    },
    {
      id: 'IE1-M8-Q7', type: 'multiple_choice',
      prompt: 'Por que escrever um arquivo de uso junto do script?',
      data: { options: [
        { id: 'a', text: 'Para quem vier depois saber usar.', correct: true },
        { id: 'b', text: 'Porque o script não roda sem ele.', porque: 'O script roda sem. O arquivo é para as pessoas.' },
        { id: 'c', text: 'Para o cron saber a hora de rodar.', porque: 'A hora fica na crontab. O arquivo de uso só a explica.' },
        { id: 'd', text: 'Para deixar o script mais rápido.', porque: 'Documentação não muda a velocidade de nada.' },
      ]},
      explanation: 'A documentação diz o que precisa estar instalado e a linha do cron que agenda o script.',
    },
  ],
};
