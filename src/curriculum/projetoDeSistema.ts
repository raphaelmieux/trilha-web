/*
 * A vereda CC-SI005 Projeto de Sistema.
 *
 * ── De onde ela vem ──────────────────────────────────────────────────────
 * De uma das três veredas compiladas que o requisito 1 aceita: a CC-SI002
 * C++, a CC-SI003 Go ou a CC-SI004 Rust. Quem chega já escreveu programas
 * que o compilador recusa e que o Valgrind acusa; aqui escreve um que se
 * distribui: que recebe as opções pela linha de comando, lê um arquivo,
 * avisa em vez de cair, tem uma estrutura feita à mão, devolve toda a
 * memória, e é medido contra a mesma coisa em Python.
 *
 * ── A linguagem é da pessoa, e o programa é um só ───────────────────────
 * O dono da plataforma decidiu que as três linguagens valem, e que o
 * programa é fixo: a busca nas fichas do campori, com uma tabela de
 * dispersão própria. A teoria fala das três ao mesmo tempo — conferir o
 * erro é conferir o erro, em qualquer uma —, e o nome de cada peça vem ao
 * lado. Os laboratórios abrem na linguagem escolhida
 * (`LaboratorioDoProjetoDeSistema`), e cada lição parte da busca como a
 * anterior a deixou.
 */

import type { ModuloDeVereda, TopicoDeVereda } from './veredas';
import { QUESTOES_DO_PROJETO_DE_SISTEMA } from './questoesDoProjetoDeSistema';
import type { LicaoDoProjetoDeSistema } from '../labs/metasDaCcSi005';

/*
  As tarefas de cada laboratório, escritas aqui, e não calculadas das metas. As
  metas importam os motores das linguagens, e o registro das veredas é lido por
  toda tela, a de entrar inclusive: calculadas, elas traziam megabytes de
  simulador para o pacote de entrada. A trava de `tarefasDosProjetos.test.ts`
  compara cada lista com o que as metas dão, e reprova a que divergir.
*/
export const TAREFAS_DAS_LICOES: Record<LicaoDoProjetoDeSistema, string[]> = {
  proposta: ['linguagem', 'problema', 'justificativa', 'aprovada-antes'],
  opcoes: ['arquivo-e-nome', 'uso', 'binario'],
  leitura: ['consultas', 'linha-em-branco'],
  erros: ['arquivo-que-falta', 'linhas-ruins'],
  estrutura: ['tabela-propria', 'razao-escrita'],
  vazamentos: ['sem-vazar', 'comprovado'],
  medicao: ['tempo-otimizado', 'memoria', 'python', 'tabela'],
  versoes: ['vinteCommits', 'cincoDias', 'umAssuntoPorCommit', 'mensagensQueDizem', 'arvoreLimpa', 'leiameDoSistemaCompila', 'leiameDoSistemaUso', 'leiameDoSistemaLimitacoes', 'leiameDoSistemaVersionado'],
  apresentacao: ['cabe-em-quinze', 'medicao-ao-vivo', 'leitura-da-medicao'],
};

const CAPITULOS: { id: string; topicos: TopicoDeVereda[] }[] = [
  {
    id: 'proposta',
    topicos: [
      {
        id: 'aprovada-antes',
        titulo: 'A proposta vem antes do código',
        resumo: 'O problema, e por que ele pede uma linguagem de sistema.',
        explicacao: [
          'O requisito 2 pede uma **proposta escrita**, aprovada pelo examinador antes de qualquer código. Ela diz duas coisas: o problema a resolver, e por que ele exige uma linguagem de sistema.',
          'Aprovar antes é mais barato. Se o examinador achar que o problema não pede C++, Go nem Rust, muda-se uma frase no papel, e não um programa inteiro.',
          'O **problema** conta o que acontece hoje e o que muda com o programa: "no campori, a secretaria procura cada desbravador numa planilha de mil e quinhentas fichas, e a fila da entrada para".',
        ],
        atencao: 'Começar a programar antes da aprovação é o que o requisito proíbe, com todas as letras.',
        marcas: ['proposta', 'problema', 'aprovação'],
      },
      {
        id: 'por-que-sistema',
        titulo: 'Por que uma linguagem de sistema',
        resumo: 'Desempenho, memória, concorrência ou o aparelho.',
        explicacao: [
          'O requisito dá quatro razões, e a justificativa escolhe pelo menos uma. **Desempenho**: o programa precisa responder depressa. **Memória**: ele precisa caber em pouca. **Concorrência**: ele faz várias coisas ao mesmo tempo. **Hardware**: ele fala com um aparelho, uma placa, um sensor.',
          'A justificativa diz a razão com números quando há: "o computador da entrada é velho, e a busca precisa responder em menos de um segundo para centenas de nomes".',
          'Python resolve muito bem a maioria dos problemas. Escolher uma linguagem de sistema é uma troca: escreve-se mais, e ganha-se tempo ou memória. A proposta diz por que a troca vale aqui.',
        ],
        marcas: ['desempenho', 'memória', 'concorrência', 'hardware'],
      },
      {
        id: 'sei-a-linguagem',
        titulo: '"É a linguagem que eu sei" não justifica',
        resumo: 'Ela responde outra pergunta.',
        explicacao: [
          '"É a linguagem que eu sei" responde por que **esta** linguagem das três, e não por que o problema pede uma linguagem de sistema. Quem sabe Python também sabe uma linguagem.',
          '"É a mais usada" tem o mesmo defeito: fala da linguagem, e não do problema.',
          'A escolha entre C++, Go e Rust é sua, e é livre: o requisito 1 pede que você tenha concluído a vereda dela. O que a proposta precisa justificar é o salto do Python para qualquer uma delas.',
        ],
        marcas: ['justificativa', 'escolha da linguagem'],
      },
      {
        id: 'a-busca',
        titulo: 'O programa desta vereda',
        resumo: 'A busca nas fichas do campori.',
        explicacao: [
          'O programa é a **busca**: lê um arquivo com as fichas de inscrição — id, nome, unidade e idade —, e procura por nome, um de cada vez ou uma lista inteira de um arquivo.',
          'É um problema pequeno de propósito. Cabe em um arquivo de código, e mesmo assim toca todos os requisitos: a linha de comando, o arquivo, o erro, a estrutura, a memória e a medição.',
          'As lições constroem a busca aos poucos, e cada uma parte de onde a anterior parou.',
        ],
        marcas: ['busca', 'fichas', 'campori'],
      },
    ],
  },
  {
    id: 'opcoes',
    topicos: [
      {
        id: 'binario',
        titulo: 'Um binário executável',
        resumo: 'O que se distribui é o resultado do compilador.',
        explicacao: [
          'O requisito 3.1 pede que o programa seja distribuído como **binário executável**: um arquivo que o computador roda direto, sem compilador e sem o código-fonte por perto.',
          'O g++, o `go build` e o `cargo build` produzem esse arquivo. Quem recebe a busca não precisa instalar nada: copia o executável e roda.',
          'O binário é de um sistema só. O que se compila no Linux não roda no Windows, e o Go mostrou isso com o `GOOS=windows`.',
        ],
        marcas: ['binário', 'executável', 'distribuir'],
      },
      {
        id: 'linha-de-comando',
        titulo: 'As opções da linha de comando',
        resumo: '--arquivo e --nome, em vez de escrito no código.',
        explicacao: [
          'O requisito 3.2 pede **parâmetros por linha de comando**: `./busca --arquivo fichas.csv --nome "Ana Souza"`. O arquivo e o nome mudam a cada vez, e o programa não.',
          'No C++ e no Rust, as opções chegam numa lista de textos, o `argv`, e o programa procura cada uma pelo nome. No Go, o pacote `flag` faz isso e escreve a ajuda sozinho.',
          'O arquivo escrito no código, `"fichas.csv"`, funciona no clube e quebra no primeiro campori com outro nome de arquivo.',
        ],
        marcas: ['argv', 'flag', '--arquivo', '--nome'],
      },
      {
        id: 'mensagem-de-uso',
        titulo: 'Quando falta uma opção',
        resumo: 'Dizer como se usa, e sair com código 2.',
        explicacao: [
          'Rodar `./busca` sem nada não pode cair nem procurar no vazio. O programa escreve **como se usa** — `uso: busca --arquivo fichas.csv --nome NOME` — e sai.',
          'A mensagem vai para a **saída de erro**, e não para a saída normal: quem guarda a resposta num arquivo não quer a ajuda misturada nela.',
          'E o programa sai com um **código de saída** diferente de zero. Por convenção, 2 quer dizer "você usou errado". Zero é só para quando deu certo.',
        ],
        marcas: ['uso', 'saída de erro', 'código de saída'],
      },
    ],
  },
  {
    id: 'leitura',
    topicos: [
      {
        id: 'arquivo-linha-a-linha',
        titulo: 'Ler o arquivo linha a linha',
        resumo: 'Cada linha é uma ficha, e o ponto e vírgula separa os campos.',
        explicacao: [
          'O requisito 3.3 pede ler dados de **arquivo**, dispositivo ou rede. A busca lê o `fichas.csv`: a primeira linha é o cabeçalho, e cada linha depois dela é uma ficha.',
          'Os campos vêm separados por **ponto e vírgula**: `12;Ana Souza;Arara;12`. Ponto e vírgula, e não vírgula, porque é o que a planilha em português grava.',
          'A leitura é linha a linha: `getline` no C++, o `Scanner` no Go, `lines()` no Rust.',
        ],
        marcas: ['arquivo', 'CSV', 'ponto e vírgula'],
      },
      {
        id: 'consultas',
        titulo: 'Muitos nomes de uma vez',
        resumo: 'O --consultas lê um nome por linha.',
        explicacao: [
          'Procurar um nome por vez serve para a fila da entrada. Para conferir a lista inteira de uma unidade, a busca lê os nomes de um arquivo: `--consultas nomes.txt`, um por linha.',
          'O resultado diz quantos nomes foram achados: `A de B nomes encontrados`.',
          'Arquivo escrito à mão tem **linha em branco**: no meio, depois de um grupo, e no fim. A linha em branco não é um nome, e procurá-la conta como "não encontrado" um nome que ninguém pediu.',
        ],
        atencao: 'A linha em branco no fim do arquivo é a mais comum, e a que ninguém vê.',
        marcas: ['--consultas', 'linha em branco'],
      },
      {
        id: 'quebra-de-linha',
        titulo: 'O fim da linha do Windows',
        resumo: 'O \\r que sobra no C++.',
        explicacao: [
          'O Windows termina cada linha com dois caracteres, `\\r\\n`; o Linux, com um, `\\n`. Um arquivo feito no Windows e lido no Linux traz um `\\r` no fim de cada linha.',
          'O `lines()` do Rust e o `Scanner` do Go tiram o `\\r` sozinhos. O `getline` do C++ não tira, e "Ana Souza\\r" não é "Ana Souza": a busca não acha ninguém.',
          'Quem escreve em C++ tira o `\\r` à mão, se ele estiver lá no fim.',
        ],
        marcas: ['CRLF', 'getline', '\\r'],
      },
    ],
  },
  {
    id: 'erros',
    topicos: [
      {
        id: 'sem-encerrar',
        titulo: 'Tratar o erro sem cair',
        resumo: 'Avisar e sair direito, em vez de encerrar abrupto.',
        explicacao: [
          'O requisito 3.5 pede **tratar erro sem encerramento abrupto**. Encerrar abrupto é o programa morrer no meio: o pânico do Go, o `unwrap` que falha no Rust, a exceção que ninguém pegou no C++.',
          'Tratar é ver o erro chegando e decidir o que fazer: avisar quem usa, na saída de erro, e sair com um código que diga o que aconteceu.',
          'O arquivo que não abre é o caso de todo dia: `busca: não consegui abrir sumiu.csv`, e código 1.',
        ],
        marcas: ['erro', 'pânico', 'unwrap', 'exceção'],
      },
      {
        id: 'erro-calado',
        titulo: 'O erro que passa calado',
        resumo: 'Pior do que cair é seguir com o resultado errado.',
        explicacao: [
          'Cada linguagem tem o seu jeito de esconder um erro. No C++, abrir um arquivo que não existe não cai: o programa lê **zero fichas** e diz que deu certo.',
          'No Go, a idade "doze" no lugar de 12 vira **zero** se o erro do `Atoi` foi jogado no `_`: a ficha entra com idade zero, e ninguém sabe.',
          'Cair pelo menos avisa. O erro calado entrega um resultado plausível e errado, que é o mais difícil de achar.',
        ],
        atencao: 'Toda função que pode falhar devolve o erro por algum caminho. Ignorá-lo é a escolha mais cara.',
        marcas: ['erro calado', 'Atoi', 'zero fichas'],
      },
      {
        id: 'linha-com-defeito',
        titulo: 'A linha com defeito',
        resumo: 'Pular, contar, e continuar com as outras.',
        explicacao: [
          'Uma ficha com campo faltando, ou com a idade por extenso, não deve derrubar as outras mil e quatrocentas. A busca **pula** a linha com defeito e continua.',
          'E **conta** quantas pulou, e diz no fim: `busca: 2 linhas ignoradas`. Pular calado é o erro calado de novo.',
          'O aviso vai para a saída de erro, e a busca continua saindo com código zero: o trabalho foi feito, com o que dava para fazer.',
        ],
        marcas: ['linha com defeito', 'linhas ignoradas'],
      },
    ],
  },
  {
    id: 'estrutura',
    topicos: [
      {
        id: 'tabela-de-dispersao',
        titulo: 'A tabela de dispersão',
        resumo: 'Fazer a conta do nome, e olhar só um balde.',
        explicacao: [
          'O requisito 4 pede ao menos **uma estrutura de dados ou algoritmo próprio**. A busca usa uma **tabela de dispersão**: um vetor de 1024 **baldes**, e cada ficha vai para o balde que a conta do nome dela manda.',
          'A conta é a **função de dispersão**. A da busca é a djb2: começa em 5381 e, para cada letra, multiplica por 33 e mistura a letra com o ou-exclusivo, o `^`. O resto da divisão por 1024 é o balde.',
          'Procurar um nome é fazer a mesma conta e olhar só aquele balde, e não as mil e quinhentas fichas.',
        ],
        marcas: ['tabela de dispersão', 'balde', 'djb2'],
      },
      {
        id: 'por-que-propria',
        titulo: 'Por que própria, e não pronta',
        resumo: 'O requisito pede escrever a razão.',
        explicacao: [
          'O C++ tem o `std::unordered_map`, o Go tem o `map`, o Rust tem o `HashMap`. Os três são tabelas de dispersão prontas, melhores que a nossa.',
          'O requisito pede a estrutura feita à mão, e **documentada por escrito**: o que ela guarda, por que ela e não outra, e o que se ganhou. Escrever a sua é como se entende o que a pronta faz por dentro.',
          'A razão vai num arquivo, o `ESTRUTURA.md`, junto do código, e cita o que se mediu.',
        ],
        marcas: ['estrutura própria', 'ESTRUTURA.md', 'documentação'],
      },
      {
        id: 'medir-o-crescimento',
        titulo: 'Medir como o tempo cresce',
        resumo: 'Quatro vezes mais fichas, quantas vezes mais tempo?',
        explicacao: [
          'Com a **lista**, procurar um nome é olhar ficha por ficha. Com quatro vezes mais fichas, a busca demora quatro vezes mais.',
          'Com a **tabela**, o tempo quase não muda: o balde de um nome tem poucas fichas, tenha o arquivo mil ou quatro mil.',
          'O que se compara é a **razão** entre o arquivo grande e o pequeno, e não o tempo em si. O tempo depende do computador; a razão depende da estrutura.',
        ],
        marcas: ['crescimento', 'lista', 'razão'],
      },
    ],
  },
  {
    id: 'vazamentos',
    topicos: [
      {
        id: 'o-que-e-vazamento',
        titulo: 'O que é um vazamento',
        resumo: 'Memória pedida e nunca devolvida.',
        explicacao: [
          'O requisito 3.4 pede gerenciar memória **sem vazamento, comprovado por ferramenta**. Vazar é pedir memória e nunca devolver: o programa vai ocupando mais, até o fim.',
          'Num programa que roda uma vez e termina, o sistema recolhe tudo no fim. Num que fica de pé o dia inteiro, o vazamento cresce até a memória acabar.',
          'Cada linguagem vaza de um jeito: o `new` sem `delete` no C++, o `leak` no Rust, a rotina que fica esperando para sempre no Go.',
        ],
        marcas: ['vazamento', 'memória', 'new', 'leak'],
      },
      {
        id: 'comprovar',
        titulo: 'Comprovar com a ferramenta',
        resumo: 'O Valgrind no C++ e no Rust, o runtime no Go.',
        explicacao: [
          'No C++ e no Rust, a prova é o **Valgrind**: `valgrind --leak-check=full ./busca ...`. O resumo diz `definitely lost: 0 bytes` quando nada vazou, e aponta a linha que pediu a memória quando vazou.',
          'No Go, a memória é recolhida pelo coletor, e o vazamento comum é outro: a **rotina** que fica bloqueada para sempre. A busca escreve no fim quantas rotinas sobraram: `rotinas: 1` é só a principal.',
          'Dizer "não vaza" sem a ferramenta é afirmação. O requisito pede a comprovação.',
        ],
        atencao: 'Rodar a ferramenta com o arquivo do clube, e não com um arquivo vazio: sem ficha nenhuma, quase nada é pedido, e quase nada vaza.',
        marcas: ['Valgrind', 'definitely lost', 'rotinas'],
      },
      {
        id: 'quem-devolve',
        titulo: 'Quem devolve a memória',
        resumo: 'O dono, quando sai de cena.',
        explicacao: [
          'No C++, quem guarda a ficha num `std::vector` ou num `std::unique_ptr` não precisa de `delete`: o contêiner devolve quando sai de cena.',
          'No Rust, o dono devolve no fim do bloco, sozinho. O `Box::leak` existe para quando se quer o contrário, e quem o escreve para calar o verificador de empréstimos acaba vazando.',
          'No Go, fechar o canal com `close` avisa a rotina que espera por ele que não vem mais nada, e ela termina.',
        ],
        marcas: ['dono', 'unique_ptr', 'close'],
      },
    ],
  },
  {
    id: 'medicao',
    topicos: [
      {
        id: 'contra-python',
        titulo: 'Medir contra o Python',
        resumo: 'A mesma busca, os mesmos arquivos, as duas linguagens.',
        explicacao: [
          'O requisito 5 pede medir o programa e **comparar com uma implementação equivalente** em Python ou JavaScript, numa tabela com tempo e memória.',
          'Equivalente quer dizer a mesma busca: a mesma tabela de dispersão, as mesmas mensagens, os mesmos arquivos. Comparar com uma versão em Python mal escrita é comparar com a mão amarrada.',
          'A lição entrega o `busca.py`, pronto. O que se mede é a comparação, e não a tradução.',
        ],
        marcas: ['comparação', 'Python', 'equivalente'],
      },
      {
        id: 'otimizado',
        titulo: 'Medir o executável otimizado',
        resumo: 'O -O2 e o --release.',
        explicacao: [
          'O compilador gera duas versões. A de **depuração** compila depressa e roda devagar, para o depurador poder parar em cada linha. A **otimizada** é a que se distribui.',
          'No C++, `g++ -O2`. No Rust, `cargo build --release`, e o executável sai em `target/release/`. O `go build` já otimiza.',
          'Medir a versão de depuração contra o Python é medir com a mão amarrada do outro lado.',
        ],
        marcas: ['-O2', '--release', 'otimizado'],
      },
      {
        id: 'tempo-e-memoria',
        titulo: 'Tempo e memória, em execuções separadas',
        resumo: 'A ferramenta que mede a memória atrasa o relógio.',
        explicacao: [
          'O Valgrind mede a memória rodando o programa devagar, instrução por instrução. O tempo medido debaixo dele não vale nada.',
          'No Python, o `tracemalloc` faz o mesmo: anota cada pedido de memória, e deixa a carga das fichas várias vezes mais lenta.',
          'Por isso são duas execuções: uma para o tempo, sem ferramenta nenhuma, e outra para a memória — o DHAT do Valgrind no C++ e no Rust, a linha do runtime no Go, o `--memoria` no Python.',
        ],
        marcas: ['DHAT', 'tracemalloc', 'pico de memória'],
      },
      {
        id: 'a-tabela',
        titulo: 'A tabela e a conclusão',
        resumo: 'Os números que a tela mostrou, e quantas vezes.',
        explicacao: [
          'A tabela tem uma linha para carregar as fichas, uma para procurar os nomes e uma para a memória, e uma coluna para cada linguagem.',
          'Os números são os que o terminal mostrou, copiados. Número arredondado de cabeça, ou de outra execução que ninguém lembra, não vale.',
          'A conclusão diz **quantas vezes** uma é mais rápida que a outra. O tempo muda de um computador para outro; a razão entre as duas fica parecida.',
        ],
        marcas: ['tabela', 'MEDICAO.md', 'razão'],
      },
    ],
  },
  {
    id: 'versoes',
    topicos: [
      {
        id: 'vinte-commits',
        titulo: 'Vinte commits em cinco dias',
        resumo: 'O requisito 6 pede o programa feito aos poucos.',
        explicacao: [
          'O requisito 6 pede **vinte commits** em pelo menos **cinco dias diferentes**. O histórico mostra o programa crescendo: as opções num dia, a estrutura noutro.',
          'Cada commit guarda **um assunto**. O `git add .` com cinco mudanças diferentes junta cinco assuntos num commit só, e o histórico deixa de dizer o que aconteceu quando.',
          'A mensagem diz o que mudou: "Pula a linha com defeito e conta quantas", e não "ajustes".',
        ],
        marcas: ['commit', 'um assunto', 'mensagem'],
      },
      {
        id: 'executavel-fora',
        titulo: 'O executável fica fora do repositório',
        resumo: 'Guarda-se o que o produz.',
        explicacao: [
          'O executável se gera de novo do código, em segundos. Guardá-lo no repositório ocupa espaço, muda a cada compilação, e só roda num sistema.',
          'O `.gitignore` diz o que o Git não acompanha: `busca` no C++ e no Go, `/target` no Rust.',
          'Distribui-se o binário, e versiona-se o código. As duas coisas são o requisito 3.1, vistas de lados diferentes.',
        ],
        marcas: ['.gitignore', 'executável', 'target'],
      },
      {
        id: 'readme',
        titulo: 'Compilação, uso e limitações',
        resumo: 'O README do requisito 7.',
        explicacao: [
          'O requisito 7 pede três partes. **Compilação**: o que instalar e o comando que gera o executável otimizado. **Uso**: cada opção, para que serve, e um exemplo.',
          '**Limitações conhecidas**: o que o programa não faz, ou quando ele se sai mal. A tabela de 1024 baldes que não cresce, o nome que tem de vir escrito igual ao da ficha.',
          '"Nenhuma limitação" não existe. Quem escreveu o programa é quem mais sabe onde ele falha, e o README é onde isso fica escrito para quem usa.',
        ],
        marcas: ['README', 'compilação', 'uso', 'limitações'],
      },
    ],
  },
  {
    id: 'apresentacao',
    topicos: [
      {
        id: 'quinze-minutos',
        titulo: 'Quinze minutos',
        resumo: 'O problema, o programa rodando e a medição.',
        explicacao: [
          'O requisito 8 dá **quinze minutos**. O roteiro divide: o problema e por que ele pede uma linguagem de sistema, o programa rodando, a medição, e as perguntas.',
          'A medição leva pelo menos três: compilar a versão otimizada, rodar as duas versões, e a memória. Ensaiar com relógio é o que mostra isso.',
          'Mostrar o erro tratado — o arquivo que não existe, a ficha com defeito — cabe na parte do programa rodando.',
        ],
        marcas: ['roteiro', 'quinze minutos'],
      },
      {
        id: 'medir-ao-vivo',
        titulo: 'A medição rodando na hora',
        resumo: 'Executar durante a apresentação, e não mostrar a tabela.',
        explicacao: [
          'O requisito diz "**executando a medição** de desempenho durante a apresentação". A tabela do `MEDICAO.md` e a captura de tela mostram uma medição que já aconteceu.',
          'Na hora, roda-se a versão otimizada e o `busca.py`, com os **mesmos arquivos**. O número que sair não vai ser o da tabela, e tudo bem: a razão entre os dois é que tem de se repetir.',
          'Compilar a versão de depuração porque compila mais depressa é comparar com a mão amarrada, na frente do examinador.',
        ],
        marcas: ['medição ao vivo', 'mesmos arquivos'],
      },
      {
        id: 'explicar-o-numero',
        titulo: 'Explicar o número',
        resumo: 'Quantas vezes, e por quê.',
        explicacao: [
          'Depois de medir, explica-se o que o número mostra: **quantas vezes** uma versão procura mais depressa que a outra, e quanta memória cada uma ocupou.',
          'E **por quê**: o compilado roda instruções da máquina, e o Python interpreta; a tabela de dispersão olha um balde só, nas duas.',
          'O examinador pode perguntar o que aconteceria com quatro mil fichas. A resposta está na lição da estrutura.',
        ],
        marcas: ['explicação', 'compilado', 'interpretado'],
      },
    ],
  },
];

const cap = (id: string) => CAPITULOS.find(c => c.id === id)!.topicos;

const modulo = (id: string, n: number, titulo: string, resumo: string, teoria: { titulo: string; resumo: string },
  lab: { titulo: string; resumo: string; licao: LicaoDoProjetoDeSistema }): ModuloDeVereda => ({
  id: `m${n}`,
  titulo,
  resumo,
  licoes: [
    { id: `m${n}-teoria`, tipo: 'teoria', questoes: QUESTOES_DO_PROJETO_DE_SISTEMA[`m${n}-teoria`], titulo: teoria.titulo, resumo: teoria.resumo, topicos: cap(id) },
    { id: `m${n}-lab`, tipo: 'sistema-projeto', titulo: lab.titulo, resumo: lab.resumo, licao: lab.licao, verificacoes: TAREFAS_DAS_LICOES[lab.licao] },
  ],
});

export const MODULOS_DO_PROJETO_DE_SISTEMA: ModuloDeVereda[] = [
  modulo('proposta', 1, 'A proposta', 'O problema e por que ele pede uma linguagem de sistema, aprovados antes do código.',
    { titulo: 'Propor antes de programar', resumo: 'As quatro razões, a escolha da linguagem e o programa da vereda.' },
    { titulo: 'A proposta da busca', resumo: 'Escrever, mandar para o examinador e só então começar.', licao: 'proposta' }),
  modulo('opcoes', 2, 'O binário e as opções', 'Um executável que recebe o arquivo e o nome pela linha de comando.',
    { titulo: 'Binário e linha de comando', resumo: 'O que se distribui, o argv e o flag, e a mensagem de uso.' },
    { titulo: 'As opções da busca', resumo: 'Tirar o arquivo e o nome do código.', licao: 'opcoes' }),
  modulo('leitura', 3, 'O arquivo de consultas', 'Ler as fichas e uma lista de nomes, linha a linha.',
    { titulo: 'Ler arquivos', resumo: 'O ponto e vírgula, a linha em branco e o fim de linha do Windows.' },
    { titulo: 'Muitos nomes de uma vez', resumo: 'O --consultas, com a lista do outro campori.', licao: 'leitura' }),
  modulo('erros', 4, 'O erro tratado', 'Avisar e sair direito, em vez de cair ou seguir calado.',
    { titulo: 'Tratar o erro', resumo: 'Encerrar abrupto, o erro calado e a linha com defeito.' },
    { titulo: 'A busca que não cai', resumo: 'O arquivo que falta e a ficha com defeito.', licao: 'erros' }),
  modulo('estrutura', 5, 'A estrutura própria', 'Uma tabela de dispersão feita à mão, e a razão escrita.',
    { titulo: 'A tabela de dispersão', resumo: 'Baldes, a djb2, e por que própria.' },
    { titulo: 'A tabela no lugar da lista', resumo: 'Trocar, medir o crescimento e escrever o ESTRUTURA.md.', licao: 'estrutura' }),
  modulo('vazamentos', 6, 'Memória sem vazamento', 'Devolver tudo o que se pede, e provar com a ferramenta.',
    { titulo: 'Vazamentos', resumo: 'O que é, quem devolve, e a prova do Valgrind ou do runtime.' },
    { titulo: 'O vazamento da busca', resumo: 'Achar, consertar e comprovar.', licao: 'vazamentos' }),
  modulo('medicao', 7, 'A medição', 'Tempo e memória, contra a mesma busca em Python.',
    { titulo: 'Medir e comparar', resumo: 'O executável otimizado, as duas execuções e a tabela.' },
    { titulo: 'A tabela da medição', resumo: 'Medir as duas versões e escrever o MEDICAO.md.', licao: 'medicao' }),
  modulo('versoes', 8, 'Versões e README', 'Vinte commits em cinco dias, e a compilação, o uso e as limitações.',
    { titulo: 'Versionar e documentar', resumo: 'Um assunto por commit, o executável fora, e o README.' },
    { titulo: 'O repositório da busca', resumo: 'Guardar as cinco mudanças, uma por commit, e escrever o README.', licao: 'versoes' }),
  modulo('apresentacao', 9, 'A apresentação', 'Quinze minutos, com a medição rodando na hora.',
    { titulo: 'Apresentar e medir ao vivo', resumo: 'O roteiro, a medição na frente do examinador e o número explicado.' },
    { titulo: 'A apresentação ao examinador', resumo: 'O roteiro, os comandos da medição e o que o número mostra.', licao: 'apresentacao' }),
];
