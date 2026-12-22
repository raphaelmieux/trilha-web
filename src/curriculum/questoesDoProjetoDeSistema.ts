import type { Question } from '../types';

/*
 * As questões das lições de teoria da CC-SI005 Projeto de Sistema.
 *
 * Elas valem para as três linguagens: o que se pergunta é o conceito, e o
 * diagnóstico tem cara de programa de verdade — a busca que não achou
 * ninguém por causa do \r, o Go que deu idade zero, o tempo medido debaixo
 * do Valgrind, a tabela que dizia "nenhuma limitação".
 *
 * Toda alternativa errada diz por que está errada, no campo `porque`, e a
 * certa não carrega motivo nenhum. Nada de crase nem de asterisco: a questão
 * vai para o `QuestionRenderer`, que imprime texto puro.
 */

export const QUESTOES_DO_PROJETO_DE_SISTEMA: Record<string, Question[]> = {
  /* ── Módulo 1 — A proposta ── */
  'm1-teoria': [
    {
      id: 'SI5-M1-Q1', type: 'multiple_choice',
      prompt: 'O que a proposta do requisito 2 precisa dizer?',
      data: { options: [
        { id: 'a', text: 'O problema, e por que ele pede uma linguagem de sistema.', correct: true },
        { id: 'b', text: 'O código da busca, já escrito.', porque: 'Código antes da aprovação é justamente o que o requisito proíbe.' },
        { id: 'c', text: 'Só o nome da linguagem escolhida.', porque: 'A linguagem é sua escolha. O que se aprova é o problema e a razão de ele pedir uma linguagem de sistema.' },
        { id: 'd', text: 'A tabela de tempos contra o Python.', porque: 'A medição vem no fim, com o programa pronto. A proposta vem antes da primeira linha.' },
      ]},
      explanation: 'O requisito 2 pede o problema a resolver e a justificativa de por que ele exige uma linguagem de sistema.',
    },
    {
      id: 'SI5-M1-Q2', type: 'scenario',
      prompt: 'Davi escreveu na justificativa: "escolhi Rust porque é a linguagem que eu sei". O que o examinador responde?',
      data: { scenarios: [
        { id: 'a', text: 'Que falta dizer o que o problema exige.', correct: true },
        { id: 'b', text: 'Que está aprovada: ele concluiu a vereda.', porque: 'Ter concluído a vereda libera a linguagem. A justificativa ainda precisa dizer por que o problema pede uma linguagem de sistema.' },
        { id: 'c', text: 'Que ele precisa trocar para C++.', porque: 'A escolha entre as três é livre. O que falta não é outra linguagem, é a razão do problema.' },
        { id: 'd', text: 'Que Rust não serve para busca.', porque: 'Serve, como as outras duas. O defeito está na justificativa, e não na linguagem.' },
      ]},
      explanation: 'Saber a linguagem responde por que esta das três, e não por que o problema pede uma linguagem de sistema.',
    },
    {
      id: 'SI5-M1-Q3', type: 'multiple_choice',
      prompt: 'Qual destas é uma das quatro razões que o requisito aceita?',
      data: { options: [
        { id: 'a', text: 'O programa precisa caber em pouca memória.', correct: true },
        { id: 'b', text: 'A linguagem é a mais usada hoje.', porque: 'Isso fala da linguagem, e não do problema. As razões são desempenho, memória, concorrência ou hardware.' },
        { id: 'c', text: 'O código fica mais curto.', porque: 'Em geral fica mais comprido que em Python. Essa é a troca que a justificativa precisa pagar.' },
        { id: 'd', text: 'O professor pediu.', porque: 'O pedido não é razão técnica. O requisito quer o que o problema exige.' },
      ]},
      explanation: 'Desempenho, consumo de memória, concorrência ou acesso a hardware.',
    },
    {
      id: 'SI5-M1-Q4', type: 'scenario',
      prompt: 'Lia concluiu a CC-SI003 Go e nenhuma outra vereda de sistema. Em que linguagem ela pode fazer a busca?',
      data: { scenarios: [
        { id: 'a', text: 'Em Go.', correct: true },
        { id: 'b', text: 'Em qualquer uma das três.', porque: 'Cada linguagem pede a vereda dela: o C++ a CC-SI002, o Rust a CC-SI004.' },
        { id: 'c', text: 'Em Python.', porque: 'O Python é a versão de comparação. O programa da vereda é numa linguagem de sistema.' },
        { id: 'd', text: 'Em nenhuma: faltam as outras duas.', porque: 'Basta uma das três veredas. A CC-SI003 libera o Go.' },
      ]},
      explanation: 'O requisito 1 pede ter concluído uma das três, e é a linguagem dela que fica liberada.',
    },
    {
      id: 'SI5-M1-Q5', type: 'multiple_choice',
      prompt: 'Por que aprovar a proposta antes de programar?',
      data: { options: [
        { id: 'a', text: 'Mudar uma frase custa menos que mudar um programa.', correct: true },
        { id: 'b', text: 'Porque o compilador pede.', porque: 'O compilador não sabe de proposta nenhuma. A ordem é do requisito.' },
        { id: 'c', text: 'Para a busca rodar mais depressa.', porque: 'A proposta não muda o tempo da busca. Ela evita escrever o programa errado.' },
        { id: 'd', text: 'Porque depois não dá mais para escrever.', porque: 'Dá, mas o código já escrito pode ir para o lixo se o examinador discordar.' },
      ]},
      explanation: 'Se o examinador achar que o problema não pede linguagem de sistema, muda-se o papel, e não o programa.',
    },
  ],

  /* ── Módulo 2 — O binário e as opções ── */
  'm2-teoria': [
    {
      id: 'SI5-M2-Q1', type: 'multiple_choice',
      prompt: 'O que quer dizer distribuir a busca como binário executável?',
      data: { options: [
        { id: 'a', text: 'Entregar o arquivo que o compilador gerou.', correct: true },
        { id: 'b', text: 'Entregar o código-fonte para a pessoa compilar.', porque: 'Isso pede o compilador instalado do outro lado. O binário roda direto.' },
        { id: 'c', text: 'Mandar o programa em zeros e uns por mensagem.', porque: 'Binário aqui é o executável, o arquivo que o computador roda. Não é um texto de zeros e uns.' },
        { id: 'd', text: 'Rodar o programa dentro do navegador.', porque: 'O binário roda no sistema, sem navegador. Ele é o resultado do g++, do go build ou do cargo.' },
      ]},
      explanation: 'O executável roda no computador de quem recebe, sem compilador e sem o código por perto.',
    },
    {
      id: 'SI5-M2-Q2', type: 'scenario',
      prompt: 'A busca tem "fichas.csv" escrito no código. No campori seguinte, o arquivo se chama inscritos.csv. O que acontece?',
      data: { scenarios: [
        { id: 'a', text: 'A busca procura no arquivo errado.', correct: true },
        { id: 'b', text: 'Ela acha o arquivo novo sozinha.', porque: 'O nome está escrito no código, e o programa abre só esse. Ninguém o avisou do arquivo novo.' },
        { id: 'c', text: 'O compilador avisa do nome errado.', porque: 'O compilador não sabe que arquivos existem na pasta. Ele compila o texto como está.' },
        { id: 'd', text: 'Nada: CSV é sempre igual.', porque: 'O formato pode ser igual, mas o nome não é. É para isso que existe o --arquivo.' },
      ]},
      explanation: 'O arquivo que muda a cada vez chega pela linha de comando, e o programa não muda.',
    },
    {
      id: 'SI5-M2-Q3', type: 'multiple_choice',
      prompt: 'Rodar ./busca sem opção nenhuma deve:',
      data: { options: [
        { id: 'a', text: 'Dizer como se usa e sair com código 2.', correct: true },
        { id: 'b', text: 'Procurar em todas as fichas.', porque: 'Sem o arquivo, não há ficha nenhuma para procurar. O programa explica o que falta.' },
        { id: 'c', text: 'Cair com uma exceção.', porque: 'Cair é o que o requisito 3.5 proíbe. Faltar uma opção é o erro mais previsível que existe.' },
        { id: 'd', text: 'Sair com código zero, sem escrever nada.', porque: 'Zero quer dizer que deu certo, e não deu. E sair calado não ensina ninguém a usar.' },
      ]},
      explanation: 'A mensagem de uso vai para a saída de erro, e o código 2 diz que o programa foi usado errado.',
    },
    {
      id: 'SI5-M2-Q4', type: 'multiple_choice',
      prompt: 'Por que a mensagem de uso vai para a saída de erro, e não para a saída normal?',
      data: { options: [
        { id: 'a', text: 'Para não se misturar com o resultado.', correct: true },
        { id: 'b', text: 'Porque a saída de erro é mais rápida.', porque: 'A diferença não é de velocidade. Quem guarda a saída normal num arquivo não quer a ajuda dentro dele.' },
        { id: 'c', text: 'Porque a saída normal só aceita números.', porque: 'As duas aceitam qualquer texto. Elas existem separadas para separar o resultado do aviso.' },
        { id: 'd', text: 'Para ela aparecer em vermelho.', porque: 'A cor é do terminal, e nem todo terminal pinta. A separação é do programa.' },
      ]},
      explanation: 'Resultado na saída normal, aviso na saída de erro: quem redireciona uma recebe só ela.',
    },
    {
      id: 'SI5-M2-Q5', type: 'scenario',
      prompt: 'Ana compilou a busca no Linux e mandou o executável para um colega com Windows. Ele não abre. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'O binário é de um sistema só.', correct: true },
        { id: 'b', text: 'Faltou mandar o código junto.', porque: 'O código não ajuda quem não tem compilador. O que falta é um executável feito para o Windows.' },
        { id: 'c', text: 'O arquivo corrompeu no caminho.', porque: 'Pode acontecer, mas não é o motivo de sempre. O executável do Linux não roda no Windows, inteiro ou não.' },
        { id: 'd', text: 'O Windows não roda programas compilados.', porque: 'Roda, os do Windows. O executável precisa ser compilado para ele.' },
      ]},
      explanation: 'Cada sistema tem o seu formato de executável. Compila-se uma vez para cada um.',
    },
  ],

  /* ── Módulo 3 — O arquivo de consultas ── */
  'm3-teoria': [
    {
      id: 'SI5-M3-Q1', type: 'multiple_choice',
      prompt: 'Por que as fichas vêm separadas por ponto e vírgula, e não por vírgula?',
      data: { options: [
        { id: 'a', text: 'É o que a planilha em português grava.', correct: true },
        { id: 'b', text: 'Porque o C++ não lê vírgula.', porque: 'Qualquer linguagem lê qualquer caractere. O ponto e vírgula vem da planilha.' },
        { id: 'c', text: 'Para o arquivo ficar menor.', porque: 'Os dois ocupam o mesmo espaço. A vírgula, em português, já é a casa decimal.' },
        { id: 'd', text: 'Porque CSV quer dizer ponto e vírgula.', porque: 'CSV quer dizer valores separados por vírgula. Em português a planilha troca pelo ponto e vírgula, porque a vírgula é a decimal.' },
      ]},
      explanation: 'Em português a vírgula é a casa decimal, e a planilha separa os campos com ponto e vírgula.',
    },
    {
      id: 'SI5-M3-Q2', type: 'scenario',
      prompt: 'A lista do outro campori tem 200 nomes, e a busca diz "198 de 203 nomes encontrados". O que aconteceu?',
      data: { scenarios: [
        { id: 'a', text: 'Linhas em branco viraram consultas.', correct: true },
        { id: 'b', text: 'Três nomes estão repetidos.', porque: 'Repetido contaria duas vezes o mesmo nome, mas o arquivo tem 200 linhas com nome. As três a mais são linhas sem nada.' },
        { id: 'c', text: 'A tabela perdeu fichas.', porque: 'A tabela não muda o número de consultas. O 203 é quantas linhas foram lidas como nome.' },
        { id: 'd', text: 'O arquivo tem fim de linha do Windows.', porque: 'O fim de linha faria nomes não serem achados, e não aumentaria o total. O total cresceu com linhas vazias.' },
      ]},
      explanation: 'Linha em branco não é nome. Procurá-la soma uma consulta que ninguém pediu.',
    },
    {
      id: 'SI5-M3-Q3', type: 'multiple_choice',
      prompt: 'Em qual das três linguagens o fim de linha do Windows atrapalha a busca, se ninguém cuidar dele?',
      data: { options: [
        { id: 'a', text: 'No C++.', correct: true },
        { id: 'b', text: 'No Go.', porque: 'O Scanner do Go tira o \\r sozinho.' },
        { id: 'c', text: 'No Rust.', porque: 'O lines() do Rust tira o \\r sozinho.' },
        { id: 'd', text: 'Nas três.', porque: 'Só o getline do C++ deixa o \\r no fim do texto. As outras duas o tiram.' },
      ]},
      explanation: 'O getline do C++ deixa o \\r, e "Ana Souza" com \\r no fim não é "Ana Souza".',
    },
    {
      id: 'SI5-M3-Q4', type: 'multiple_choice',
      prompt: 'O requisito 3.3 pede que o programa leia dados de onde?',
      data: { options: [
        { id: 'a', text: 'De arquivo, dispositivo ou rede.', correct: true },
        { id: 'b', text: 'Só do teclado.', porque: 'Ler do teclado não está na lista. O requisito quer dados que já existem fora do programa.' },
        { id: 'c', text: 'De uma lista escrita no código.', porque: 'Escrita no código, ela não é lida de lugar nenhum. É o que o requisito quer evitar.' },
        { id: 'd', text: 'De um banco de dados, obrigatoriamente.', porque: 'Banco não é exigido. Arquivo, dispositivo ou rede, qualquer um dos três.' },
      ]},
      explanation: 'A busca lê de arquivo: o fichas.csv e o arquivo de consultas.',
    },
    {
      id: 'SI5-M3-Q5', type: 'scenario',
      prompt: 'O nomes.txt foi digitado à mão e termina com três linhas vazias. O que a busca deve fazer com elas?',
      data: { scenarios: [
        { id: 'a', text: 'Pular.', correct: true },
        { id: 'b', text: 'Procurar e dizer que não achou.', porque: 'Ninguém pediu para procurar o vazio. Contá-lo como não encontrado deixa o total errado.' },
        { id: 'c', text: 'Parar de ler ali.', porque: 'Linha em branco pode vir no meio também. Parar ali perderia os nomes depois dela.' },
        { id: 'd', text: 'Recusar o arquivo inteiro.', porque: 'O arquivo está certo, só tem linhas a mais. Recusar tudo por elas é exagero.' },
      ]},
      explanation: 'A linha em branco não é consulta: pula-se, no meio e no fim.',
    },
  ],

  /* ── Módulo 4 — O erro tratado ── */
  'm4-teoria': [
    {
      id: 'SI5-M4-Q1', type: 'multiple_choice',
      prompt: 'O que é encerramento abrupto?',
      data: { options: [
        { id: 'a', text: 'O programa morrer no meio, sem tratar o erro.', correct: true },
        { id: 'b', text: 'O programa terminar depressa.', porque: 'Terminar depressa é ótimo. Abrupto é terminar por um erro que ninguém tratou.' },
        { id: 'c', text: 'Sair com código 1.', porque: 'Sair com código 1 depois de avisar é tratar o erro. Abrupto é cair sem aviso.' },
        { id: 'd', text: 'Escrever na saída de erro.', porque: 'Escrever o aviso lá é o jeito certo. O abrupto é não chegar a escrever nada útil.' },
      ]},
      explanation: 'O pânico do Go, o unwrap que falha no Rust e a exceção não pega no C++ são encerramentos abruptos.',
    },
    {
      id: 'SI5-M4-Q2', type: 'scenario',
      prompt: 'A busca em C++ recebeu --arquivo sumiu.csv, que não existe, e respondeu "0 fichas carregadas". O que está errado?',
      data: { scenarios: [
        { id: 'a', text: 'O erro passou calado.', correct: true },
        { id: 'b', text: 'Nada: o arquivo tinha zero fichas.', porque: 'O arquivo nem existe. Zero fichas é a resposta para um arquivo vazio, e não para um que não abriu.' },
        { id: 'c', text: 'O programa devia ter caído.', porque: 'Cair também é errado. O certo é avisar que não abriu e sair com código 1.' },
        { id: 'd', text: 'O compilador devia ter avisado.', porque: 'O compilador não sabe que arquivos existem quando o programa roda.' },
      ]},
      explanation: 'Abrir um arquivo que não existe não cai no C++: confere-se se abriu, e avisa-se.',
    },
    {
      id: 'SI5-M4-Q3', type: 'scenario',
      prompt: 'Na busca em Go, uma ficha tem a idade escrita "doze". Ela aparece com idade 0. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'O erro do Atoi foi jogado no _.', correct: true },
        { id: 'b', text: 'O Go converte texto em zero por regra.', porque: 'O Atoi devolve zero e um erro. Quem jogou o erro fora ficou só com o zero.' },
        { id: 'c', text: 'A ficha estava com zero no arquivo.', porque: 'O arquivo diz "doze". O zero apareceu na conversão.' },
        { id: 'd', text: 'O Go não lê números.', porque: 'Lê, quando são números. "doze" é uma palavra, e o Atoi avisou isso no erro.' },
      ]},
      explanation: 'O Atoi devolve dois valores: o número e o erro. Ignorar o erro deixa entrar um zero que ninguém escreveu.',
    },
    {
      id: 'SI5-M4-Q4', type: 'multiple_choice',
      prompt: 'Uma ficha tem um campo faltando. O que a busca deve fazer?',
      data: { options: [
        { id: 'a', text: 'Pular a linha e contar quantas pulou.', correct: true },
        { id: 'b', text: 'Parar o programa.', porque: 'Uma ficha ruim não pode derrubar as outras mil e quatrocentas.' },
        { id: 'c', text: 'Pular a linha calado.', porque: 'Calado, ninguém fica sabendo que há fichas com defeito no arquivo.' },
        { id: 'd', text: 'Preencher o campo com zero.', porque: 'É inventar um dado que ninguém deu, o erro calado de outro jeito.' },
      ]},
      explanation: 'Pula-se a linha com defeito, continua-se com as outras, e diz-se no fim quantas ficaram de fora.',
    },
    {
      id: 'SI5-M4-Q5', type: 'multiple_choice',
      prompt: 'Por que o erro calado é pior do que cair?',
      data: { options: [
        { id: 'a', text: 'O resultado errado parece certo.', correct: true },
        { id: 'b', text: 'Porque ele gasta mais memória.', porque: 'A memória não muda. O problema é ninguém desconfiar do resultado.' },
        { id: 'c', text: 'Porque ele demora mais.', porque: 'O tempo é o mesmo. O que piora é o resultado plausível e errado.' },
        { id: 'd', text: 'Não é pior: pelo menos não caiu.', porque: 'Cair pelo menos avisa. O calado entrega um número errado sem ninguém saber.' },
      ]},
      explanation: 'Quem vê o programa cair sabe que há um erro. Quem recebe o resultado plausível confia nele.',
    },
  ],

  /* ── Módulo 5 — A estrutura própria ── */
  'm5-teoria': [
    {
      id: 'SI5-M5-Q1', type: 'multiple_choice',
      prompt: 'Como a tabela de dispersão acha um nome?',
      data: { options: [
        { id: 'a', text: 'Faz a conta do nome e olha só aquele balde.', correct: true },
        { id: 'b', text: 'Olha ficha por ficha até achar.', porque: 'Isso é a lista. A tabela pula direto para o balde que a conta manda.' },
        { id: 'c', text: 'Põe as fichas em ordem e corta no meio.', porque: 'Isso é a busca binária, que precisa das fichas em ordem. A tabela não ordena nada.' },
        { id: 'd', text: 'Pergunta ao sistema operacional.', porque: 'O sistema não sabe das fichas. A tabela é do programa.' },
      ]},
      explanation: 'A função de dispersão diz o balde, e a busca olha só as fichas dele.',
    },
    {
      id: 'SI5-M5-Q2', type: 'scenario',
      prompt: 'Com a lista, as consultas no arquivo de 4000 fichas levaram 4 vezes o tempo do de 1000. Com a tabela, o que se espera?',
      data: { scenarios: [
        { id: 'a', text: 'Quase o mesmo tempo nos dois.', correct: true },
        { id: 'b', text: 'Quatro vezes, igual à lista.', porque: 'A lista cresce com o arquivo porque olha tudo. A tabela olha um balde, e os baldes têm poucas fichas.' },
        { id: 'c', text: 'Dezesseis vezes.', porque: 'Isso seria pior que a lista. A tabela existe para não crescer.' },
        { id: 'd', text: 'O de 4000 mais rápido.', porque: 'Mais fichas não deixam a busca mais rápida. O máximo é ficar parecido.' },
      ]},
      explanation: 'O que se compara é a razão entre o grande e o pequeno: na lista ela é quatro, na tabela fica perto de um.',
    },
    {
      id: 'SI5-M5-Q3', type: 'multiple_choice',
      prompt: 'O Go tem o map, pronto e melhor. Por que a busca usa uma tabela própria?',
      data: { options: [
        { id: 'a', text: 'O requisito 4 pede uma estrutura própria.', correct: true },
        { id: 'b', text: 'Porque o map é lento.', porque: 'O map é mais rápido que a nossa tabela. A razão é o requisito, e o que se aprende escrevendo.' },
        { id: 'c', text: 'Porque o map vaza memória.', porque: 'Não vaza. A tabela própria é pedida pelo requisito, e não por defeito do map.' },
        { id: 'd', text: 'Porque o map não aceita texto.', porque: 'Aceita. O map de texto para ficha seria a solução pronta.' },
      ]},
      explanation: 'O requisito pede implementar e documentar a razão da escolha em vez da solução pronta.',
    },
    {
      id: 'SI5-M5-Q4', type: 'multiple_choice',
      prompt: 'O que o ESTRUTURA.md precisa dizer?',
      data: { options: [
        { id: 'a', text: 'O que a estrutura guarda, por que ela, e o que se mediu.', correct: true },
        { id: 'b', text: 'Só o nome: tabela de dispersão.', porque: 'O nome não explica a escolha. O requisito pede a razão por escrito.' },
        { id: 'c', text: 'O código da tabela, copiado.', porque: 'O código já está no arquivo do programa. O documento explica por que ele é assim.' },
        { id: 'd', text: 'Que ela é melhor que todas as outras.', porque: 'Não é: a pronta é melhor. O documento diz por que esta serve a este problema.' },
      ]},
      explanation: 'O que ela é, por que ela e não a lista, e os tempos de antes e depois.',
    },
    {
      id: 'SI5-M5-Q5', type: 'scenario',
      prompt: 'A busca tem 1024 baldes que não crescem. Com um milhão de fichas, o que acontece?',
      data: { scenarios: [
        { id: 'a', text: 'Cada balde fica comprido, e a busca fica lenta.', correct: true },
        { id: 'b', text: 'Nada: a tabela é sempre rápida.', porque: 'Ela é rápida enquanto cada balde tem poucas fichas. Com um milhão, cada balde tem quase mil.' },
        { id: 'c', text: 'O programa cai.', porque: 'Não cai: os baldes são listas, e listas crescem. Fica lento, e não quebrado.' },
        { id: 'd', text: 'Os baldes viram 2048 sozinhos.', porque: 'Só se alguém escrever isso. A tabela da busca tem tamanho fixo.' },
      ]},
      explanation: 'É uma limitação conhecida, e por isso vai para o README.',
    },
  ],

  /* ── Módulo 6 — Memória sem vazamento ── */
  'm6-teoria': [
    {
      id: 'SI5-M6-Q1', type: 'multiple_choice',
      prompt: 'O que é um vazamento de memória?',
      data: { options: [
        { id: 'a', text: 'Memória pedida e nunca devolvida.', correct: true },
        { id: 'b', text: 'Memória lida por outro programa.', porque: 'Isso seria um problema de segurança. Vazar é pedir e esquecer de devolver.' },
        { id: 'c', text: 'O programa usar muita memória.', porque: 'Usar muito pode ser necessário. Vazar é não devolver o que já não se usa.' },
        { id: 'd', text: 'A memória do computador acabar.', porque: 'Isso pode ser a consequência. A causa é o pedido sem devolução.' },
      ]},
      explanation: 'O programa vai ocupando mais, até o fim. Num que fica de pé, até a memória acabar.',
    },
    {
      id: 'SI5-M6-Q2', type: 'scenario',
      prompt: 'O Valgrind diz "definitely lost: 48 bytes in 1 blocks" na busca em C++. O que fazer primeiro?',
      data: { scenarios: [
        { id: 'a', text: 'Ver a linha que ele aponta, onde a memória foi pedida.', correct: true },
        { id: 'b', text: 'Ignorar: 48 bytes é pouco.', porque: 'É pouco por execução. Num programa que repete o pedido, vira muito. E o requisito pede zero.' },
        { id: 'c', text: 'Rodar de novo até sumir.', porque: 'O vazamento não é sorte: acontece toda vez. Rodar de novo mostra o mesmo.' },
        { id: 'd', text: 'Trocar o Valgrind por outra ferramenta.', porque: 'A ferramenta está certa. O vazamento está no código.' },
      ]},
      explanation: 'O Valgrind mostra a pilha da alocação: é ali que está o new sem delete.',
    },
    {
      id: 'SI5-M6-Q3', type: 'multiple_choice',
      prompt: 'Como a busca em Go mostra que não deixou rotina presa?',
      data: { options: [
        { id: 'a', text: 'Escrevendo no fim quantas rotinas sobraram.', correct: true },
        { id: 'b', text: 'Com o Valgrind.', porque: 'No Go, a ferramenta é o próprio runtime. O Valgrind serve ao C++ e ao Rust.' },
        { id: 'c', text: 'Ela não precisa: o Go nunca vaza.', porque: 'O coletor recolhe a memória sem dono, mas uma rotina bloqueada para sempre segura a dela.' },
        { id: 'd', text: 'Pelo tempo que ela demora.', porque: 'O tempo não diz se sobrou rotina. A contagem do runtime diz.' },
      ]},
      explanation: '"rotinas: 1" é só a principal. Mais que isso, alguma ficou esperando.',
    },
    {
      id: 'SI5-M6-Q4', type: 'scenario',
      prompt: 'Para calar o verificador de empréstimos, alguém escreveu Box::leak na busca em Rust. O que acontece?',
      data: { scenarios: [
        { id: 'a', text: 'Compila, e a memória nunca é devolvida.', correct: true },
        { id: 'b', text: 'Não compila.', porque: 'Compila: o leak existe justamente para dar uma referência que vive até o fim.' },
        { id: 'c', text: 'O programa cai no fim.', porque: 'Não cai. A memória fica presa até o processo terminar, e o Valgrind a mostra perdida.' },
        { id: 'd', text: 'O Rust devolve no fim do bloco mesmo assim.', porque: 'O leak tira o dono. Sem dono, ninguém devolve.' },
      ]},
      explanation: 'O leak é decisão explícita de não devolver. O conserto é ter um dono que viva o bastante.',
    },
    {
      id: 'SI5-M6-Q5', type: 'multiple_choice',
      prompt: 'Por que rodar o Valgrind com o arquivo do clube, e não com um vazio?',
      data: { options: [
        { id: 'a', text: 'Sem fichas, quase nada é pedido, e quase nada vaza.', correct: true },
        { id: 'b', text: 'Porque o Valgrind não abre arquivo vazio.', porque: 'Abre. O problema é que o teste não exercita o código que pede memória.' },
        { id: 'c', text: 'Para demorar mais.', porque: 'Demorar não é o objetivo. O objetivo é passar pelo código que pede e devolve.' },
        { id: 'd', text: 'Tanto faz o arquivo.', porque: 'Não faz. O vazamento que acontece por ficha só aparece com fichas.' },
      ]},
      explanation: 'A prova precisa passar pelo caminho que pede memória a cada ficha.',
    },
  ],

  /* ── Módulo 7 — A medição ── */
  'm7-teoria': [
    {
      id: 'SI5-M7-Q1', type: 'multiple_choice',
      prompt: 'Com que versão da busca se compara o tempo do Python?',
      data: { options: [
        { id: 'a', text: 'Com a versão otimizada.', correct: true },
        { id: 'b', text: 'Com a de depuração, que compila mais rápido.', porque: 'A de depuração roda devagar de propósito. Compará-la é medir com a mão amarrada.' },
        { id: 'c', text: 'Com a que roda debaixo do Valgrind.', porque: 'O Valgrind deixa o programa muitas vezes mais lento. O tempo dele não vale.' },
        { id: 'd', text: 'Com qualquer uma: o tempo é o mesmo.', porque: 'Não é. A otimizada pode ser várias vezes mais rápida que a de depuração.' },
      ]},
      explanation: 'A otimizada é a que se distribui: g++ -O2, cargo build --release, ou o go build.',
    },
    {
      id: 'SI5-M7-Q2', type: 'scenario',
      prompt: 'Bia mediu o tempo do Python com o --memoria ligado, e a busca em Python saiu muito mais lenta que da outra vez. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'O tracemalloc atrasa o programa.', correct: true },
        { id: 'b', text: 'O computador ficou lento.', porque: 'Pode variar um pouco, mas não tanto. O tracemalloc anota cada pedido de memória, e isso custa.' },
        { id: 'c', text: 'O arquivo mudou.', porque: 'É o mesmo arquivo. O que mudou foi a ferramenta ligada.' },
        { id: 'd', text: 'O Python ficou sem memória.', porque: 'A memória cabe. O tempo cresceu por causa da anotação de cada pedido.' },
      ]},
      explanation: 'Tempo e memória são duas execuções: o tempo sem ferramenta, a memória com ela.',
    },
    {
      id: 'SI5-M7-Q3', type: 'multiple_choice',
      prompt: 'Por que a conclusão diz quantas vezes, e não só os tempos?',
      data: { options: [
        { id: 'a', text: 'A razão se repete em outro computador.', correct: true },
        { id: 'b', text: 'Porque os tempos são segredo.', porque: 'Os tempos vão na tabela, à vista. A razão é o que vale para outro computador.' },
        { id: 'c', text: 'Porque é mais curto.', porque: 'Não é questão de tamanho. O tempo depende da máquina, e a razão bem menos.' },
        { id: 'd', text: 'Porque o requisito proíbe números.', porque: 'O requisito pede a tabela com números. A conclusão resume a comparação.' },
      ]},
      explanation: 'No computador do clube os números mudam, e a razão entre as duas versões fica parecida.',
    },
    {
      id: 'SI5-M7-Q4', type: 'scenario',
      prompt: 'A tabela de Rafa diz 25 µs para procurar os nomes, mas nenhuma das medidas dele deu 25. O que há de errado?',
      data: { scenarios: [
        { id: 'a', text: 'É um número que ninguém mediu.', correct: true },
        { id: 'b', text: 'Nada: 25 é perto do que deu.', porque: 'A tabela é dos números que o terminal mostrou. Arredondar de cabeça é inventar.' },
        { id: 'c', text: 'Ele devia ter escrito em milissegundos.', porque: 'A unidade pode ser qualquer uma, desde que o número seja o medido.' },
        { id: 'd', text: 'A tabela precisa de três casas decimais.', porque: 'O problema não é a casa decimal. É o número não ter saído de medida nenhuma.' },
      ]},
      explanation: 'Os números da tabela são copiados do que o terminal mostrou.',
    },
    {
      id: 'SI5-M7-Q5', type: 'multiple_choice',
      prompt: 'O que quer dizer implementação equivalente em Python?',
      data: { options: [
        { id: 'a', text: 'A mesma busca, com a mesma estrutura e os mesmos arquivos.', correct: true },
        { id: 'b', text: 'Qualquer programa em Python que procure nomes.', porque: 'Um programa diferente mede outra coisa. A comparação só vale entre a mesma busca.' },
        { id: 'c', text: 'Um programa em Python mais curto.', porque: 'O tamanho do código não importa. O que importa é fazer o mesmo trabalho.' },
        { id: 'd', text: 'Uma busca em Python que use o dict pronto.', porque: 'A busca compilada usa a tabela própria. Com o dict, a comparação mede o dict, e não a linguagem.' },
      ]},
      explanation: 'Comparar com uma versão em Python mal escrita é comparar com a mão amarrada.',
    },
  ],

  /* ── Módulo 8 — Versões e README ── */
  'm8-teoria': [
    {
      id: 'SI5-M8-Q1', type: 'scenario',
      prompt: 'O repositório tem quinze commits em quatro dias e cinco mudanças sem commit. Como chegar aos vinte em cinco dias?',
      data: { scenarios: [
        { id: 'a', text: 'Um commit por mudança, mais o do README.', correct: true },
        { id: 'b', text: 'git add . e um commit só.', porque: 'Isso dá dezesseis, e junta cinco assuntos num commit.' },
        { id: 'c', text: 'Cinco commits vazios.', porque: 'Commit vazio não guarda assunto nenhum. O histórico vira barulho.' },
        { id: 'd', text: 'Mudar a data do computador.', porque: 'O requisito pede o projeto feito em dias de verdade, e não um calendário falsificado.' },
      ]},
      explanation: 'Cada mudança é um assunto, e cada assunto pede o seu commit.',
    },
    {
      id: 'SI5-M8-Q2', type: 'multiple_choice',
      prompt: 'Por que o executável fica fora do repositório?',
      data: { options: [
        { id: 'a', text: 'Ele se gera de novo do código.', correct: true },
        { id: 'b', text: 'Porque o Git não aceita binário.', porque: 'Aceita. Só não faz sentido guardar o que o compilador refaz em segundos.' },
        { id: 'c', text: 'Para ninguém conseguir rodar o programa.', porque: 'Quem quiser rodar compila. O executável vai para quem vai usar, e não para o repositório.' },
        { id: 'd', text: 'Porque ele tem o segredo dentro.', porque: 'A busca não tem segredo nenhum. O executável sai porque é gerado.' },
      ]},
      explanation: 'O .gitignore tira o busca, ou o /target do Rust, do que o Git acompanha.',
    },
    {
      id: 'SI5-M8-Q3', type: 'multiple_choice',
      prompt: 'Quais são as três partes do README que o requisito 7 pede?',
      data: { options: [
        { id: 'a', text: 'Compilação, uso e limitações.', correct: true },
        { id: 'b', text: 'Instalação, rotas e variáveis.', porque: 'Isso é o README de um servidor. O de um programa de sistema diz como compilar, como usar e o que ele não faz.' },
        { id: 'c', text: 'História, autores e licença.', porque: 'Podem até estar lá, mas não são o que o requisito pede.' },
        { id: 'd', text: 'Só o comando de rodar.', porque: 'Sem a compilação, ninguém tem o que rodar. E sem as limitações, quem usa descobre do jeito difícil.' },
      ]},
      explanation: 'Instruções de compilação, instruções de uso e limitações conhecidas.',
    },
    {
      id: 'SI5-M8-Q4', type: 'scenario',
      prompt: 'O README da busca diz, em Limitações: "nenhuma". O que há de errado?',
      data: { scenarios: [
        { id: 'a', text: 'Todo programa tem limitações conhecidas.', correct: true },
        { id: 'b', text: 'Nada: o programa funciona.', porque: 'Funcionar não quer dizer não ter limite. A tabela de 1024 baldes é um.' },
        { id: 'c', text: 'A seção devia ser apagada.', porque: 'O requisito pede a seção. Ela precisa dizer o que o programa não faz.' },
        { id: 'd', text: 'Devia estar em inglês.', porque: 'A língua não é o problema. O problema é não dizer nada.' },
      ]},
      explanation: 'Quem escreveu é quem mais sabe onde o programa se sai mal, e é ali que isso fica escrito.',
    },
    {
      id: 'SI5-M8-Q5', type: 'multiple_choice',
      prompt: 'Qual comando a seção de compilação deve trazer, na busca em Rust?',
      data: { options: [
        { id: 'a', text: 'cargo build --release', correct: true },
        { id: 'b', text: 'cargo build', porque: 'Sem o --release sai a versão de depuração, que não é a que se distribui.' },
        { id: 'c', text: 'cargo check', porque: 'O check confere o código e não gera executável.' },
        { id: 'd', text: 'rustc --help', porque: 'Isso só mostra a ajuda do compilador.' },
      ]},
      explanation: 'A versão que se distribui é a otimizada, que sai em target/release.',
    },
  ],

  /* ── Módulo 9 — A apresentação ── */
  'm9-teoria': [
    {
      id: 'SI5-M9-Q1', type: 'multiple_choice',
      prompt: 'O requisito 8 pede executar a medição durante a apresentação. Qual destas cumpre?',
      data: { options: [
        { id: 'a', text: 'Rodar as duas versões na frente do examinador.', correct: true },
        { id: 'b', text: 'Mostrar a tabela do MEDICAO.md.', porque: 'A tabela mostra uma medição que já aconteceu. O requisito pede executar na hora.' },
        { id: 'c', text: 'Mostrar a captura de tela da medição.', porque: 'A captura também é de antes. O examinador quer ver acontecer.' },
        { id: 'd', text: 'Contar os números de cabeça.', porque: 'Isso nem é medir. O requisito pede executar a medição.' },
      ]},
      explanation: 'Na hora, a versão otimizada e o busca.py, com os mesmos arquivos.',
    },
    {
      id: 'SI5-M9-Q2', type: 'scenario',
      prompt: 'Na apresentação, a busca deu 30 µs, e a tabela dizia 22. O que fazer?',
      data: { scenarios: [
        { id: 'a', text: 'Conferir se a razão contra o Python se repetiu.', correct: true },
        { id: 'b', text: 'Pedir para rodar de novo até dar 22.', porque: 'O tempo muda a cada execução. O que tem de se repetir é a razão.' },
        { id: 'c', text: 'Dizer que a tabela está errada.', porque: 'A tabela está certa para quando foi medida. Os dois números são verdadeiros.' },
        { id: 'd', text: 'Esconder o número novo.', porque: 'A medição na hora é o requisito. Esconder é desfazer o que se pediu.' },
      ]},
      explanation: 'O número absoluto muda com o computador e o momento; a razão entre as duas versões fica parecida.',
    },
    {
      id: 'SI5-M9-Q3', type: 'multiple_choice',
      prompt: 'Quantos minutos a medição precisa no roteiro, no mínimo?',
      data: { options: [
        { id: 'a', text: 'Três.', correct: true },
        { id: 'b', text: 'Nenhum: é só mostrar a tabela.', porque: 'A medição roda na hora, e rodar leva tempo.' },
        { id: 'c', text: 'Um: é um comando só.', porque: 'São vários: compilar a versão otimizada, rodar as duas e medir a memória.' },
        { id: 'd', text: 'Quinze.', porque: 'Os quinze são a apresentação inteira. O problema e o programa rodando também precisam de tempo.' },
      ]},
      explanation: 'Compilar, rodar as duas versões e medir a memória não cabem em menos.',
    },
    {
      id: 'SI5-M9-Q4', type: 'scenario',
      prompt: 'O examinador pergunta por que a busca compilada foi mais rápida. Qual resposta explica?',
      data: { scenarios: [
        { id: 'a', text: 'Ela roda instruções da máquina, e o Python interpreta.', correct: true },
        { id: 'b', text: 'Porque Python é uma linguagem ruim.', porque: 'Python não é ruim: é interpretado, e isso custa tempo. A troca é escrever menos.' },
        { id: 'c', text: 'Porque o meu computador é rápido.', porque: 'O Python rodou no mesmo computador. A diferença é da linguagem, e não da máquina.' },
        { id: 'd', text: 'Porque a busca compilada tem menos fichas.', porque: 'As duas rodaram com os mesmos arquivos. É por isso que a comparação vale.' },
      ]},
      explanation: 'O compilado vira instrução da máquina antes de rodar; o Python é lido e executado enquanto roda.',
    },
    {
      id: 'SI5-M9-Q5', type: 'multiple_choice',
      prompt: 'Por que as duas versões rodam com o mesmo --arquivo na apresentação?',
      data: { options: [
        { id: 'a', text: 'Senão a comparação não compara nada.', correct: true },
        { id: 'b', text: 'Porque só existe um arquivo.', porque: 'Existem vários, o pequeno e o grande. Escolhe-se o mesmo para as duas.' },
        { id: 'c', text: 'Para o Python não cair.', porque: 'O Python leria qualquer um. O mesmo arquivo é para a comparação ser justa.' },
        { id: 'd', text: 'Porque o requisito diz o nome do arquivo.', porque: 'O requisito não nomeia arquivo. Ele pede a comparação, e ela pede o mesmo trabalho.' },
      ]},
      explanation: 'Com arquivos diferentes, a diferença de tempo pode ser do arquivo, e não da linguagem.',
    },
  ],
};
