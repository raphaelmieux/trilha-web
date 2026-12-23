/*
 * A vereda CC-BE006 Projeto de Servidor.
 *
 * ── De onde ela vem ──────────────────────────────────────────────────────
 * Da CC006, que o requisito 1 exige, e de uma das cinco veredas de
 * Back-end: a CC-BE001, a CC-BE002 ou a CC-BE003 para quem faz o Serviço, a
 * CC-BE004 ou a CC-BE005 para quem faz os Dados. Quem chega já escreveu um
 * programa com começo, meio e fim; aqui escreve um que fica de pé — que
 * guarda, que recusa o que está errado, que guarda o segredo fora do código,
 * que aguenta o serviço de fora cair e que tem testes.
 *
 * ── A modalidade e a linguagem são da pessoa ────────────────────────────
 * O dono da plataforma decidiu que as duas modalidades valem, nas cinco
 * linguagens. A teoria fala das duas ao mesmo tempo: o conceito é um só —
 * conferir o que chega é conferir o que chega, venha de um pedido ou de uma
 * coleta —, e o nome de cada peça vem ao lado. Os laboratórios abrem na
 * linguagem escolhida (`LaboratorioDoProjetoDeServidor`).
 *
 * ── Os projetos são dois, e cada um é um só ─────────────────────────────
 * No Serviço, a API das saídas do clube; nos Dados, o fluxo das inscrições
 * do campori. Cada lição parte do projeto como a anterior o deixou.
 */

import type { ModuloDeVereda, TopicoDeVereda } from './veredas';
import { QUESTOES_DO_PROJETO_DE_SERVIDOR } from './questoesDoProjetoDeServidor';
import type { LicaoDaCcBe006 } from '../labs/metasDaCcBe006';

/*
  As tarefas de cada laboratório, escritas aqui, e não calculadas das metas. As
  metas importam os motores das linguagens, e o registro das veredas é lido por
  toda tela, a de entrar inclusive: calculadas, elas traziam megabytes de
  simulador para o pacote de entrada. A trava de `tarefasDosProjetos.test.ts`
  compara cada lista com o que as metas dão, e reprova a que divergir.
*/
export const TAREFAS_DAS_LICOES: Record<LicaoDaCcBe006, string[]> = {
  proposta: ['modalidade', 'problema-e-consumidor', 'origem-dos-dados', 'aprovada-antes'],
  chegada: ['ler', 'criar', 'mudar-e-apagar', 'inscrever', 'todas-as-paginas', 'como-chegou', 'de-novo'],
  conferencia: ['recusa-o-errado', 'recusa-o-corpo-quebrado', 'recusa-inscricao', 'uma-por-inscricao', 'unidade', 'idade', 'data'],
  banco: ['sobrevive', 'no-banco', 'banco-de-novo', 'relatorio'],
  segredo: ['escrever-pede-chave', 'chave-do-ambiente', 'segredo-fora', 'token-do-ambiente', 'sem-token', 'token-fora-do-codigo'],
  falha: ['feriado', 'servico-fora-do-ar', 'sem-internet', 'log-dos-pedidos', 'log-da-falha', 'fora-do-ar', 'log-do-sucesso'],
  testes: ['tres-testes', 'testam-o-projeto', 'testes-chamam-o-projeto', 'testes-sem-internet'],
  versoes: ['vinteCommits', 'cincoDias', 'umAssuntoPorCommit', 'mensagensQueDizem', 'arvoreLimpaSemSegredo', 'leiameDoServidorDoZero', 'leiameDoServidorVariaveis', 'leiameDoServidorRotas', 'leiameDoServidorVersionado'],
  apresentacao: ['cabe-em-quinze', 'falha-provocada', 'reacao-explicada'],
};

const CAPITULOS: { id: string; topicos: TopicoDeVereda[] }[] = [
  {
    id: 'proposta',
    topicos: [
      {
        id: 'aprovada-antes',
        titulo: 'A proposta vem antes do código',
        resumo: 'O que ela diz, e por que o examinador aprova primeiro.',
        explicacao: [
          'O requisito 2 pede uma **proposta escrita**, aprovada pelo examinador antes de qualquer código. Ela diz quatro coisas: a modalidade, o problema, de onde vêm os dados e quem vai usar o resultado.',
          'Aprovar antes é mais barato. Se o examinador trocar a origem dos dados, muda-se uma frase no papel — e não um projeto inteiro.',
          'O **problema** conta o que acontece hoje e o que muda com o projeto: "as saídas são combinadas por mensagem, e ninguém sabe quantas vagas sobram".',
        ],
        atencao: 'Começar a programar antes da aprovação é o que o requisito proíbe, com todas as letras.',
        marcas: ['proposta', 'problema', 'aprovação'],
      },
      {
        id: 'duas-modalidades',
        titulo: 'Serviço ou Dados',
        resumo: 'O que cada modalidade constrói, e que vereda cada uma pede.',
        explicacao: [
          'O **Serviço** é uma API: ela espera pedidos, guarda o que chega num banco e responde com o código de status certo. É o caminho de quem fez a CC-BE001, a CC-BE002 ou a CC-BE003.',
          'Os **Dados** são um fluxo: ele busca dados numa fonte de fora, arruma o que veio torto, guarda num banco e publica um relatório. É o caminho de quem fez a CC-BE004 ou a CC-BE005.',
          'As duas têm as mesmas exigências do requisito 4: o segredo fora do código, o log, a falha de fora tratada e três testes. A diferença é quem começa a conversa: na API, é quem pede; no fluxo, é o próprio programa.',
        ],
        marcas: ['Serviço', 'Dados', 'API', 'fluxo'],
      },
      {
        id: 'origem-dos-dados',
        titulo: 'De onde vêm os dados',
        resumo: 'Quem manda pelas rotas, ou a fonte de fora que se busca.',
        explicacao: [
          'Numa API, os dados **chegam**: o site do clube manda uma saída nova pela rota, e a API guarda. A origem é quem usa o sistema.',
          'Num fluxo, os dados são **buscados**: o programa pede as inscrições à API da associação, página por página. A origem é um serviço de outra organização.',
          'Uma planilha que alguém do clube digita não é nenhuma das duas. Ela não chega por rota, e não é uma fonte de fora: é o trabalho à mão que o projeto existe para tirar de alguém.',
        ],
        marcas: ['origem dos dados', 'rota', 'fonte externa'],
      },
      {
        id: 'quem-consome',
        titulo: 'Quem consome o resultado',
        resumo: 'Gente ou sistema de verdade, com nome.',
        explicacao: [
          'O resultado de uma API é consumido por outro programa: o site do clube, o aplicativo da unidade. O de um fluxo, quase sempre por gente: a secretaria lê o relatório.',
          'Dizer quem consome decide o formato. Quem lê o relatório quer o total e os pendentes; o site que chama a API quer JSON e o código de status.',
          '"Todo mundo" não é quem consome. Um projeto para todo mundo não serve bem a ninguém, e o examinador devolve a proposta.',
        ],
        marcas: ['consumidor', 'público', 'formato'],
      },
    ],
  },
  {
    id: 'chegada',
    topicos: [
      {
        id: 'seis-rotas',
        titulo: 'As rotas de uma API',
        resumo: 'O método, o caminho, e o código de status de cada resposta.',
        explicacao: [
          'Uma **rota** é um método e um caminho: `GET /saidas` lista, `POST /saidas` cria, `PUT /saidas/2` muda, `DELETE /saidas/2` apaga. O requisito 3.1 pede pelo menos seis.',
          'Cada resposta tem um **código de status**: 200 quando deu certo, 201 quando algo foi criado, 404 quando o que se pediu não existe, 409 quando o pedido bate de frente com o que já está lá — a inscrição numa saída lotada.',
          'O código é o que o programa do outro lado lê primeiro. Responder 200 com "não achei" escrito no corpo engana quem chama: para ele, deu certo.',
        ],
        marcas: ['rota', 'método', 'código de status', '201', '404', '409'],
      },
      {
        id: 'todas-as-paginas',
        titulo: 'A coleta pega todas as páginas',
        resumo: 'A fonte de fora entrega aos pedaços.',
        explicacao: [
          'Uma API grande não manda tudo de uma vez: ela manda **páginas**, de vinte em vinte, e diz se há uma próxima. A coleta pede a primeira, depois a segunda, até a fonte dizer que acabou.',
          'Pegar só a primeira página é o erro mais comum, e não dá erro nenhum: o fluxo roda, o relatório sai, e faltam as inscrições das outras páginas.',
          'A coleta guarda o que veio **como chegou**, num arquivo à parte. Se o tratamento errar depois, dá para tratar de novo sem pedir tudo outra vez.',
        ],
        marcas: ['coleta', 'paginação', 'dado bruto'],
      },
      {
        id: 'rodar-de-novo',
        titulo: 'Rodar de novo troca, e não soma',
        resumo: 'O fluxo roda todo dia, e o resultado não pode dobrar.',
        explicacao: [
          'Um fluxo automatizado roda muitas vezes: todo dia, toda hora. Cada vez, ele busca de novo o que a fonte tem agora.',
          'Se a coleta **acrescentar** ao arquivo de ontem, o segundo dia tem as inscrições em dobro. O certo é **trocar**: o arquivo de hoje substitui o de ontem.',
          'A API tem a mesma regra do outro lado: criar duas vezes a mesma saída são duas saídas, e é por isso que a rota de criar devolve o número da que criou.',
        ],
        marcas: ['idempotência', 'trocar', 'duplicar'],
      },
    ],
  },
  {
    id: 'conferencia',
    topicos: [
      {
        id: 'validar-toda-entrada',
        titulo: 'Validar toda entrada',
        resumo: 'O que chega pela rota é conferido antes de ser guardado.',
        explicacao: [
          'A API recebe o que qualquer um manda. O requisito 3.1 pede **validar toda entrada**: o título que veio vazio, a data que não existe, a vaga escrita como texto.',
          'O que não passa é recusado com **400**, e **nada** é guardado. Guardar meia saída — o título certo e a data errada — é pior do que não guardar nenhuma.',
          'E o corpo que nem é JSON — uma chave sem fechar — também volta 400. Uma API que cai com um corpo quebrado cai com qualquer pessoa que digitou errado.',
        ],
        atencao: 'Validar no site do clube não basta: qualquer um pode mandar o pedido sem passar pelo site.',
        marcas: ['validação', '400', 'corpo'],
      },
      {
        id: 'tratar-inconsistencias',
        titulo: 'Tratar o que veio torto',
        resumo: 'A mesma coisa escrita de jeitos diferentes vira uma só.',
        explicacao: [
          'A fonte de fora escreve como quer: "FALCAO", " falcão ", "Falcão". O requisito 3.2 pede **tratar inconsistências**: as três viram a unidade do cadastro.',
          'A data vem em dois formatos, `05/03/2027` e `2027-03-05`: o tratamento escolhe um só. A mesma inscrição repetida no fim de uma página e no começo da outra conta uma vez.',
          'A idade que **falta** continua faltando. Trocá-la por zero, ou pela média, é inventar um dado que ninguém deu.',
        ],
        marcas: ['tratamento', 'inconsistência', 'repetida', 'dado faltando'],
      },
      {
        id: 'recusar-ou-tratar',
        titulo: 'Recusar ou tratar',
        resumo: 'A API recusa; o fluxo arruma. Por quê.',
        explicacao: [
          'A API **recusa**, porque quem mandou está do outro lado esperando a resposta: ele lê o 400 e corrige.',
          'O fluxo **trata**, porque a fonte de fora não vai corrigir nada: a associação escreve como escreve, e o fluxo precisa conviver com isso.',
          'Nos dois casos, o banco recebe o dado limpo. A diferença é quem conserta: quem mandou, ou o programa.',
        ],
        marcas: ['recusar', 'tratar', 'dado limpo'],
      },
    ],
  },
  {
    id: 'banco',
    topicos: [
      {
        id: 'sobreviver',
        titulo: 'O banco sobrevive a parar',
        resumo: 'O que está na memória some quando o programa para.',
        explicacao: [
          'Uma lista na memória funciona enquanto o servidor está de pé. Parou — para atualizar, porque o computador desligou —, a lista some.',
          'O **banco de dados** guarda num arquivo, e o que está nele continua lá quando o programa sobe de novo. É o requisito 3.1 e o 3.2: persistência em banco.',
          'O SQLite guarda o banco num arquivo só, como `saidas.db`. O arquivo é de cada máquina, e por isso fica no `.gitignore`.',
        ],
        marcas: ['banco de dados', 'persistência', 'SQLite'],
      },
      {
        id: 'nao-duplicar',
        titulo: 'Guardar sem duplicar',
        resumo: 'Rodar duas vezes deixa o banco igual.',
        explicacao: [
          'O fluxo que acrescenta as inscrições ao banco a cada execução dobra a tabela no segundo dia. O certo é **substituir** a tabela, ou guardar por uma chave que não se repete.',
          'A API que insere as saídas iniciais toda vez que sobe tem o mesmo defeito: na terceira subida, o clube tem três acampamentos de inverno.',
          'A pergunta que se faz é sempre a mesma: se rodar de novo agora, o banco fica igual?',
        ],
        marcas: ['duplicar', 'substituir', 'chave'],
      },
      {
        id: 'publicar',
        titulo: 'Publicar o resultado',
        resumo: 'Uma rota ou um relatório: alguém precisa chegar ao dado.',
        explicacao: [
          'O banco guardado ninguém lê direto. A API publica pelas **rotas**: `GET /saidas` devolve o que está no banco.',
          'O fluxo publica num **relatório**: o total de inscrições, quantas faltam pagar, e quantas há em cada unidade. É o que a secretaria abre.',
          'O relatório é escrito a partir do banco, e não da coleta crua: é o banco que tem o dado tratado.',
        ],
        marcas: ['publicar', 'relatório', 'rota'],
      },
    ],
  },
  {
    id: 'segredo',
    topicos: [
      {
        id: 'variavel-de-ambiente',
        titulo: 'O segredo mora no ambiente',
        resumo: 'A chave fica fora do código, numa variável de ambiente.',
        explicacao: [
          'A chave da API e o token da associação são **segredos**: quem os tem entra como se fosse o clube. O requisito 4.1 pede mantê-los fora do repositório.',
          'Eles moram numa **variável de ambiente**: `export CHAVE_DA_API=...` no terminal, ou uma linha no `.env`, que o Node lê com `--env-file`. O código só tem o nome: `process.env.CHAVE_DA_API`, `Sys.getenv("ASSOCIACAO_TOKEN")`.',
          'Trocar a chave passa a ser mudar o ambiente, sem mexer em linha nenhuma de código.',
        ],
        marcas: ['segredo', 'variável de ambiente', '.env'],
      },
      {
        id: 'gitignore',
        titulo: 'O .gitignore esconde o arquivo do segredo',
        resumo: 'O .env fica na máquina, e não vai para o repositório.',
        explicacao: [
          'O `.env` está na pasta do projeto, e o `git add .` o levaria junto. O **.gitignore** diz ao Git o que não versionar: uma linha `.env`, e o `git status` deixa de mostrá-lo.',
          'O que já entrou num commit continua na história, mesmo depois de apagado. Por isso o `.env` entra no `.gitignore` **antes** do primeiro commit.',
          'Segredo que entrou num commit vazou: apagar não adianta, e o certo é **trocar** o segredo.',
        ],
        atencao: 'O git add -f força a entrada de um arquivo ignorado. Com o arquivo do segredo, é o vazamento feito de propósito.',
        marcas: ['.gitignore', 'git status', 'vazamento'],
      },
      {
        id: 'controle-de-acesso',
        titulo: 'Quem pode escrever',
        resumo: 'As rotas que mudam o banco pedem a chave.',
        explicacao: [
          'Ler a lista de saídas pode ser aberto. Criar, mudar e apagar, não: o requisito 3.1 pede **controle de acesso**.',
          'O pedido traz a chave no cabeçalho `Authorization`. Sem ela, ou com a errada, a API responde **401** e não mexe em nada.',
          'No fluxo de dados, o controle é do outro lado: é a associação que pede o token, e o fluxo que sem token **para e explica**, em vez de cair com um erro de rede.',
        ],
        marcas: ['controle de acesso', '401', 'Authorization'],
      },
    ],
  },
  {
    id: 'falha',
    topicos: [
      {
        id: 'duas-falhas',
        titulo: 'O serviço de fora cai, e de dois jeitos',
        resumo: 'Fora do ar não é o mesmo que sem internet.',
        explicacao: [
          'O projeto depende de alguém de fora: a API consulta os feriados na BrasilAPI, e o fluxo busca as inscrições na associação. Um dia, eles não respondem.',
          'São duas falhas diferentes. **Fora do ar**: a resposta chega, com o código 503. **Sem internet**: nenhuma resposta chega, e o pedido termina com um erro de rede.',
          'Tratar uma e esquecer a outra é o erro comum: o `if (!resposta.ok)` pega o 503 e não pega a falta de rede; o `except HTTPError` pega o 503 e deixa a falta de rede derrubar tudo.',
        ],
        marcas: ['falha externa', '503', 'erro de rede'],
      },
      {
        id: 'sem-interromper',
        titulo: 'Tratar sem interromper',
        resumo: 'A falha de fora não derruba o que não depende dela.',
        explicacao: [
          'O requisito 4.3 pede tratar a falha **sem interromper a aplicação**. A API continua criando saídas sem o feriado; só a informação do feriado fica de fora.',
          'O fluxo que não conseguiu coletar não apaga o banco de ontem: o relatório anterior continua valendo, e a próxima execução tenta de novo.',
          'Apagar o banco antes de coletar é o erro que transforma uma falha de cinco minutos num relatório vazio.',
        ],
        marcas: ['tratamento de erro', 'continuar', 'último resultado'],
      },
      {
        id: 'log',
        titulo: 'O log consultável',
        resumo: 'Um arquivo com a hora de cada coisa que aconteceu.',
        explicacao: [
          'O requisito 4.2 pede um **log consultável**: um arquivo, como `logs/api.log`, com uma linha por acontecimento e a hora de cada uma.',
          'O terminal some quando o servidor para; o arquivo fica. É nele que se descobre, no dia seguinte, a que horas a associação caiu.',
          'O log registra o que deu errado **e** o que deu certo. Sem a linha do sucesso, não dá para saber se o fluxo rodou ontem.',
        ],
        marcas: ['log', 'arquivo', 'hora'],
      },
    ],
  },
  {
    id: 'testes',
    topicos: [
      {
        id: 'o-que-e-um-teste',
        titulo: 'Um teste automatizado',
        resumo: 'Um pedaço de código que confere outro pedaço de código.',
        explicacao: [
          'Um **teste automatizado** chama uma função do projeto com uma entrada conhecida e confere a saída: a data que não existe tem de ser recusada; " FALCAO " tem de virar "Falcão".',
          'Ele roda com um comando só — `npm test`, `dotnet test`, `mvn test`, `python -m unittest`, `testthat` — e diz quantos passaram. O requisito 4.4 pede pelo menos três, todos passando.',
          'O teste é o que deixa mudar o código sem medo: se a mudança quebrou a validação, ele avisa antes do examinador.',
        ],
        marcas: ['teste automatizado', 'asserção', 'passar'],
      },
      {
        id: 'testar-o-projeto',
        titulo: 'O teste chama o projeto, e não uma cópia',
        resumo: 'O teste que copia a função testa a cópia.',
        explicacao: [
          'O teste **importa** a função do projeto: `require("../validar")`, `source("../fluxo.R")`. É assim que ele confere o código que vai rodar.',
          'Copiar a função para dentro do teste parece igual, e não é: o projeto muda, a cópia fica, e o teste continua passando sobre um código que ninguém mais usa.',
          'Teste que passa sem conferir nada — um `assert true` — conta como teste e não protege coisa nenhuma.',
        ],
        marcas: ['importar', 'cópia', 'teste vazio'],
      },
      {
        id: 'testes-sem-internet',
        titulo: 'Testes que não dependem da internet',
        resumo: 'O teste que precisa da rede falha quando a rede falta.',
        explicacao: [
          'O teste que chama a API da associação de verdade passa hoje e falha amanhã, quando ela cai — e não foi o código que mudou.',
          'Por isso os testes do fluxo testam o **tratamento**, que é uma função que recebe a lista e devolve a lista arrumada, sem rede nenhuma.',
          'Separar o que busca do que trata não é só para testar: é o mesmo corte que deixa tratar de novo a coleta guardada.',
        ],
        marcas: ['teste isolado', 'rede', 'função pura'],
      },
    ],
  },
  {
    id: 'versoes',
    topicos: [
      {
        id: 'vinte-commits',
        titulo: 'Vinte commits em cinco dias',
        resumo: 'O requisito 5 pede o projeto feito aos poucos.',
        explicacao: [
          'O requisito 5 pede **vinte commits** em pelo menos **cinco dias diferentes**. Não é para encher o histórico: é para o projeto ser feito ao longo de dias, e o histórico mostrar isso.',
          'Cada commit guarda **um assunto**: a validação da data num, a versão nova noutro. O `git add .` com cinco mudanças diferentes junta cinco assuntos num commit só.',
          'A mensagem diz o que mudou: "Recusa a data que não existe", e não "ajustes".',
        ],
        marcas: ['commit', 'um assunto', 'mensagem'],
      },
      {
        id: 'readme-do-zero',
        titulo: 'O README que roda o projeto do zero',
        resumo: 'O que instalar, o que pôr no ambiente, e como subir.',
        explicacao: [
          'O requisito 6 pede documentação para **outra pessoa** rodar o projeto do zero. O README diz o que instalar e o comando que baixa as dependências, e o comando que sobe o projeto.',
          'Diz também cada **variável de ambiente** que o código lê, para que serve e onde pôr o valor — e nunca o valor, porque o README vai para o repositório.',
          'Quem segue o README num computador limpo e trava num passo achou o buraco da documentação.',
        ],
        marcas: ['README', 'instalação', 'variáveis de ambiente'],
      },
      {
        id: 'cada-rota',
        titulo: 'Cada rota, ou cada etapa',
        resumo: 'O README descreve o que o projeto faz, peça por peça.',
        explicacao: [
          'Numa API, o README tem uma linha por **rota**: o método, o caminho e o que ela faz. "GET /saidas: lista as saídas do clube."',
          'Num fluxo, uma linha por **etapa**: a coleta, o tratamento, o banco e o relatório.',
          'Rota nova sem linha no README é rota que só quem escreveu sabe que existe.',
        ],
        marcas: ['rotas', 'etapas', 'documentação'],
      },
    ],
  },
  {
    id: 'apresentacao',
    topicos: [
      {
        id: 'quinze-minutos',
        titulo: 'Quinze minutos',
        resumo: 'O problema, o projeto funcionando e a falha provocada.',
        explicacao: [
          'O requisito 7 dá **quinze minutos**. O roteiro divide: o problema e quem consome, o projeto funcionando, a falha provocada, e as perguntas.',
          'O projeto funcionando leva a maior fatia. A falha só ensina alguma coisa depois de se ver o que ela interrompe.',
          'Ensaiar com relógio é o que revela que a demonstração leva o dobro do que se pensava.',
        ],
        marcas: ['roteiro', 'quinze minutos', 'demonstração'],
      },
      {
        id: 'provocar-a-falha',
        titulo: 'Provocar a falha de propósito',
        resumo: 'Tirar a internet no meio, ou mandar o dado errado.',
        explicacao: [
          'O requisito pede **provocar deliberadamente** uma falha durante a demonstração. Tirar a internet, ou o serviço de fora, é a falha que o requisito 4.3 trata; mandar a data que não existe é a que a validação trata.',
          'Desligar o servidor não é falha que o sistema trata: ele só some, e não há reação para explicar.',
          'Um vídeo gravado antes não é provocado durante a demonstração. O examinador quer ver acontecer.',
        ],
        marcas: ['falha provocada', 'demonstração ao vivo'],
      },
      {
        id: 'explicar-a-reacao',
        titulo: 'Explicar como o sistema reagiu',
        resumo: 'O que quem usava viu, e o que ficou no log.',
        explicacao: [
          'Depois da falha, explica-se a reação em duas partes: o que **quem usava viu** — o 503, a mensagem, o relatório anterior que continuou valendo — e **onde ficou registrado** — a linha no log, com a hora.',
          'Abrir o arquivo de log na frente do examinador é a prova de que ele existe e é consultável.',
          'É por isso que o log e o tratamento da falha vêm antes da apresentação: ela mostra os dois funcionando juntos.',
        ],
        marcas: ['reação', 'log', 'explicação'],
      },
    ],
  },
];

const cap = (id: string) => CAPITULOS.find(c => c.id === id)!.topicos;

const modulo = (id: string, n: number, titulo: string, resumo: string, teoria: { titulo: string; resumo: string },
  lab: { titulo: string; resumo: string; licao: LicaoDaCcBe006 }): ModuloDeVereda => ({
  id: `m${n}`,
  titulo,
  resumo,
  licoes: [
    { id: `m${n}-teoria`, tipo: 'teoria', questoes: QUESTOES_DO_PROJETO_DE_SERVIDOR[`m${n}-teoria`], titulo: teoria.titulo, resumo: teoria.resumo, topicos: cap(id) },
    { id: `m${n}-lab`, tipo: 'servidor-projeto', titulo: lab.titulo, resumo: lab.resumo, licao: lab.licao, verificacoes: TAREFAS_DAS_LICOES[lab.licao] },
  ],
});

export const MODULOS_DO_PROJETO_DE_SERVIDOR: ModuloDeVereda[] = [
  modulo('proposta', 1, 'A proposta', 'A modalidade, o problema, a origem dos dados e quem consome, aprovados antes do código.',
    { titulo: 'Propor antes de construir', resumo: 'As duas modalidades, a origem dos dados e quem consome.' },
    { titulo: 'A proposta do projeto', resumo: 'Escrever, mandar para o examinador e só então começar.', licao: 'proposta' }),
  modulo('chegada', 2, 'Os dados chegando', 'As rotas de uma API, ou a coleta de um fluxo.',
    { titulo: 'Rotas e coleta', resumo: 'Método, caminho e código de status; todas as páginas; trocar e não somar.' },
    { titulo: 'As rotas, ou a coleta', resumo: 'Na linguagem que você escolheu, o primeiro pedaço do projeto.', licao: 'chegada' }),
  modulo('conferencia', 3, 'Conferir o que chega', 'Validar cada pedido, ou tratar o que veio torto.',
    { titulo: 'Validação e tratamento', resumo: 'Recusar com 400, arrumar o que a fonte escreveu de vários jeitos.' },
    { titulo: 'Validar, ou tratar', resumo: 'Nada errado entra no projeto, venha de onde vier.', licao: 'conferencia' }),
  modulo('banco', 4, 'O banco', 'Guardar num banco, sem duplicar, e publicar o resultado.',
    { titulo: 'Persistência e publicação', resumo: 'O que sobrevive a parar, rodar de novo e a rota ou o relatório.' },
    { titulo: 'O banco e o que ele publica', resumo: 'Parar, subir de novo e encontrar tudo onde estava.', licao: 'banco' }),
  modulo('segredo', 5, 'O segredo', 'A chave fora do código, e quem pode escrever.',
    { titulo: 'Segredos e controle de acesso', resumo: 'A variável de ambiente, o .gitignore e o 401.' },
    { titulo: 'A chave fora do código', resumo: 'Ler do ambiente, e deixar o arquivo do segredo fora do repositório.', licao: 'segredo' }),
  modulo('falha', 6, 'A falha de fora', 'O serviço de fora caindo, sem derrubar o projeto, e o log.',
    { titulo: 'Falha externa e log', resumo: 'Fora do ar e sem internet, continuar, e registrar com a hora.' },
    { titulo: 'A falha de fora e o log', resumo: 'Desligar o serviço de fora e ver o projeto continuar.', licao: 'falha' }),
  modulo('testes', 7, 'Os testes', 'Três testes automatizados que conferem o projeto.',
    { titulo: 'Testes automatizados', resumo: 'O que um teste confere, testar o projeto e não uma cópia, e sem internet.' },
    { titulo: 'Três testes que passam', resumo: 'Escrever, rodar e ver passar.', licao: 'testes' }),
  modulo('versoes', 8, 'Versões e README', 'Vinte commits em cinco dias, e o README que roda o projeto do zero.',
    { titulo: 'Versionar e documentar', resumo: 'Um assunto por commit, o README, as variáveis e cada rota ou etapa.' },
    { titulo: 'O repositório do projeto', resumo: 'Guardar as cinco mudanças, uma por commit, e escrever o README.', licao: 'versoes' }),
  modulo('apresentacao', 9, 'A apresentação', 'Quinze minutos, com uma falha provocada no meio.',
    { titulo: 'Apresentar e provocar a falha', resumo: 'O roteiro, a falha de propósito e a reação explicada.' },
    { titulo: 'A apresentação ao examinador', resumo: 'O roteiro, a falha escolhida e como o sistema reagiu.', licao: 'apresentacao' }),
];
