import type { Question } from '../types';

/*
 * As questões das lições de teoria da CC-BE001 Node.
 *
 * ── O que elas medem ──────────────────────────────────────────────────────
 * A definição vale uma vez; depois vêm consequência, discriminação e
 * diagnóstico. Nesta vereda o diagnóstico mais comum é um servidor que
 * responde, com cara de certo, a coisa errada: o 200 com erro no corpo, o
 * DELETE que apagou o vizinho, a resposta antiga de um servidor que não
 * subiu de novo. As questões partem desses casos.
 *
 * Toda alternativa errada diz por que está errada, no campo `porque`, e a
 * certa não carrega motivo nenhum. Nada de crase nem de asterisco: a questão
 * vai para o `QuestionRenderer`, que imprime texto puro.
 */

export const QUESTOES_DE_NODE: Record<string, Question[]> = {
  /* ── Módulo 1 — O primeiro servidor ── */
  'm1-teoria': [
    {
      id: 'BE1-M1-Q1', type: 'multiple_choice',
      prompt: 'O que faz de um programa um servidor?',
      data: { options: [
        { id: 'a', text: 'Ele fica esperando pedidos e responde a cada um.', correct: true },
        { id: 'b', text: 'Ele roda num computador grande, numa sala refrigerada.', porque: 'O tamanho do computador não decide nada. Um servidor roda no notebook do clube do mesmo jeito.' },
        { id: 'c', text: 'Ele roda de cima para baixo e termina bem rápido.', porque: 'É o contrário: o servidor não termina. Ele abre uma porta e fica esperando.' },
        { id: 'd', text: 'Ele só pode ser escrito em JavaScript.', porque: 'Há servidores em quase toda linguagem. Esta vereda usa o Node porque a CC-FE003 já ensinou a linguagem.' },
      ]},
      explanation: 'Servidor é papel, e não máquina: um programa que espera pedidos de outros programas e responde a cada um.',
    },
    {
      id: 'BE1-M1-Q2', type: 'matching',
      prompt: 'Ligue cada parte à mensagem em que ela viaja.',
      data: { pairs: [
        { left: 'O método, como GET', right: 'Vai no pedido e diz o que fazer' },
        { left: 'O caminho, como /lanches', right: 'Vai no pedido e diz sobre o quê' },
        { left: 'O código de status, como 200', right: 'Volta na resposta e diz como foi' },
        { left: 'O lanche pedido, em JSON', right: 'Volta no corpo da resposta' },
      ]},
      explanation: 'O pedido diz o que se quer e sobre o quê; a resposta diz como foi e traz o que foi pedido.',
    },
    {
      id: 'BE1-M1-Q3', type: 'scenario',
      prompt: 'Com o servidor de pé, a Ana troca o texto da resposta no servidor.js e salva. Manda o pedido de novo, e a resposta continua a antiga. O que falta?',
      data: { scenarios: [
        { id: 'a', text: 'Parar com Ctrl+C e subir o servidor de novo.', correct: true },
        { id: 'b', text: 'Rodar npm install para o Express ver a mudança.', porque: 'O npm install baixa bibliotecas. O código da Ana já está no arquivo; o que falta é o servidor ler o arquivo de novo.' },
        { id: 'c', text: 'Mandar o pedido mais vezes até a resposta mudar.', porque: 'O servidor de pé é o código de quando ele subiu, e vai responder a mesma coisa quantas vezes for pedido.' },
        { id: 'd', text: 'Trocar a porta 3000 por outra no listen.', porque: 'Trocar a porta também é mudar o arquivo, e continua sem valer enquanto o servidor velho estiver rodando.' },
      ]},
      explanation: 'Salvar muda o arquivo, e não o programa que já está rodando. A mudança vale na próxima subida.',
    },
    {
      id: 'BE1-M1-Q4', type: 'scenario',
      prompt: 'O Bruno baixou o projeto de outra pessoa e rodou npm start. O terminal mostrou Cannot find module express. O que aconteceu?',
      data: { scenarios: [
        { id: 'a', text: 'Faltou rodar npm install antes.', correct: true },
        { id: 'b', text: 'O Express não existe no Node de hoje.', porque: 'O Express existe, e é a biblioteca de servidor mais usada no Node. Ele só não foi baixado para este projeto.' },
        { id: 'c', text: 'O package.json está sem o Express.', porque: 'O package.json pode estar certo. Ele diz o que o projeto usa, mas não traz a biblioteca: quem traz é o npm install.' },
        { id: 'd', text: 'O servidor.js tem um erro de digitação.', porque: 'Com o Express instalado, o mesmo arquivo sobe. A mensagem diz que o módulo não foi achado na node_modules.' },
      ]},
      explanation: 'A node_modules não vai para o git. Quem baixa o projeto refaz a pasta com npm install, que lê o package.json.',
    },
    {
      id: 'BE1-M1-Q5', type: 'true_false',
      prompt: 'Um pedido para um caminho que nenhuma rota atende fica sem resposta, esperando para sempre.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O Express responde sozinho: 404, com uma página que diz Cannot GET e o caminho pedido.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Quem fica sem resposta é o pedido que caiu numa rota ou middleware que não respondeu nem chamou next.',
    },
    {
      id: 'BE1-M1-Q6', type: 'true_false',
      prompt: 'Depois do app.listen, o terminal não volta ao prompt porque o servidor continua rodando.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'O terminal fica ocupado de propósito: o programa não terminou, está esperando pedidos. Ctrl+C o encerra.' },
      ]},
      explanation: 'Não é travamento. É o servidor fazendo o que um servidor faz.',
    },
    {
      id: 'BE1-M1-Q7', type: 'ordering',
      prompt: 'Ordene os passos para o primeiro servidor responder.',
      data: { items: [
        { id: 'a', text: 'npm init -y cria o package.json', order: 1 },
        { id: 'b', text: 'npm install express baixa o Express', order: 2 },
        { id: 'c', text: 'O servidor.js ganha a rota e o listen', order: 3 },
        { id: 'd', text: 'npm start sobe o servidor', order: 4 },
        { id: 'e', text: 'O cliente manda GET /', order: 5 },
      ]},
      explanation: 'O pedido só tem resposta com o servidor de pé, e o servidor só sobe com o Express instalado.',
    },
  ],

  /* ── Módulo 2 — Rotas e métodos ── */
  'm2-teoria': [
    {
      id: 'BE1-M2-Q1', type: 'matching',
      prompt: 'Ligue cada método ao que ele faz.',
      data: { pairs: [
        { left: 'GET', right: 'Lê, sem mudar nada' },
        { left: 'POST', right: 'Cria um item novo' },
        { left: 'PUT', right: 'Altera um item que existe' },
        { left: 'DELETE', right: 'Remove o item do caminho' },
      ]},
      explanation: 'São os quatro métodos do cadastro. O caminho diz qual coisa; o método diz o que fazer com ela.',
    },
    {
      id: 'BE1-M2-Q2', type: 'multiple_choice',
      prompt: 'Numa API REST, qual pedido remove o lanche de id 7?',
      data: { options: [
        { id: 'a', text: 'DELETE /lanches/7', correct: true },
        { id: 'b', text: 'GET /apagarLanche?id=7', porque: 'A ação não vai no caminho, e GET não muda nada. Um link assim apaga quando qualquer programa só abre para ver.' },
        { id: 'c', text: 'POST /lanches/7/apagar', porque: 'O caminho de uma API REST tem só substantivos. Apagar é o método DELETE no caminho do item.' },
        { id: 'd', text: 'DELETE /lanches?id=7', porque: 'O item tem um caminho próprio, /lanches/7. A busca depois do ? é para filtrar uma lista.' },
      ]},
      explanation: 'O recurso no plural, o item pelo id no caminho, e a ação no método.',
    },
    {
      id: 'BE1-M2-Q3', type: 'scenario',
      prompt: 'A rota GET /lanches/:id usa lanches.find(l => l.id === req.params.id). O pedido GET /lanches/2 responde 200 com o corpo vazio. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'O id chegou como texto e não é igual ao número 2.', correct: true },
        { id: 'b', text: 'O lanche de id 2 foi apagado da lista.', porque: 'Com o lanche na lista, a mesma rota acha com Number(req.params.id). O problema é a comparação.' },
        { id: 'c', text: 'O find só procura no primeiro item.', porque: 'O find percorre a lista inteira. Ele não achou porque nenhum id é igual ao texto "2".' },
        { id: 'd', text: 'A rota deveria usar req.query no lugar de req.params.', porque: 'O :id do caminho chega em req.params mesmo. O defeito é ele chegar como texto.' },
      ]},
      explanation: 'Tudo o que vem do caminho e da busca chega como texto. Number() converte antes da comparação com ===.',
    },
    {
      id: 'BE1-M2-Q4', type: 'multiple_choice',
      prompt: 'Para filtrar a lista pelos lanches de até 5 reais, onde o valor 5 costuma ir?',
      data: { options: [
        { id: 'a', text: 'Na busca: GET /lanches?ate=5', correct: true },
        { id: 'b', text: 'No caminho: GET /lanches/5', porque: 'Esse é o caminho do lanche de id 5. Filtro que pode vir ou não vai na busca.' },
        { id: 'c', text: 'No corpo de um GET', porque: 'Um GET não leva corpo. Os filtros dele vão depois do ?, e chegam em req.query.' },
        { id: 'd', text: 'No nome da rota: GET /lanchesBaratos', porque: 'Um caminho por filtro multiplicaria as rotas. A busca deixa a mesma rota filtrar por qualquer valor.' },
      ]},
      explanation: 'O caminho identifica; a busca filtra. O valor chega em req.query.ate, como texto.',
    },
    {
      id: 'BE1-M2-Q5', type: 'true_false',
      prompt: 'res.json(lista) avisa no cabeçalho que a resposta é JSON, e res.send com um texto avisa que é HTML.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'O res.json põe content-type application/json, e o res.send com texto põe text/html. O cliente lê o cabeçalho para saber como abrir o corpo.' },
      ]},
      explanation: 'É por isso que uma API REST responde com res.json: o cliente sabe que pode transformar o corpo em objeto.',
    },
    {
      id: 'BE1-M2-Q6', type: 'true_false',
      prompt: 'app.get(\'/lanches\') também atende um POST /lanches, porque o caminho é o mesmo.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'A rota vale para um método só. Um POST num caminho que só tem GET cai no 404.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O mesmo caminho com métodos diferentes são rotas diferentes: app.get e app.post, cada uma com a sua função.',
    },
    {
      id: 'BE1-M2-Q7', type: 'scenario',
      prompt: 'Uma API da cantina tem a rota GET /lanches/:id/apagar. O que pode acontecer?',
      data: { scenarios: [
        { id: 'a', text: 'Um mensageiro abrir o link para a prévia e apagar o lanche.', correct: true },
        { id: 'b', text: 'Nada de mal: só quem clica no link apaga.', porque: 'Buscadores e prévias de mensageiro abrem GET sozinhos, sem ninguém clicar, porque GET deveria ser seguro.' },
        { id: 'c', text: 'O Express recusar a rota por ter um verbo no caminho.', porque: 'O Express aceita qualquer caminho. A regra de não pôr verbo é combinada entre pessoas, e não conferida por ele.' },
        { id: 'd', text: 'O lanche ser apagado só depois de um segundo pedido.', porque: 'O primeiro GET já roda a função da rota, e ela apaga. Não há confirmação nenhuma.' },
      ]},
      explanation: 'GET nunca muda nada. Apagar é DELETE, que nenhum programa manda sem alguém pedir.',
    },
  ],

  /* ── Módulo 3 — Middleware ── */
  'm3-teoria': [
    {
      id: 'BE1-M3-Q1', type: 'multiple_choice',
      prompt: 'O que é um middleware no Express?',
      data: { options: [
        { id: 'a', text: 'Uma função no caminho entre o pedido e a rota.', correct: true },
        { id: 'b', text: 'O programa que fica entre o servidor e o banco.', porque: 'Middleware aqui é do Express: uma função que o pedido atravessa antes de chegar à rota.' },
        { id: 'c', text: 'A rota que responde quando nenhuma outra respondeu.', porque: 'Essa é só uma das coisas que um middleware pode fazer. Ele vale para todos os pedidos que passam por ele.' },
        { id: 'd', text: 'Um arquivo de configuração lido ao subir.', porque: 'Middleware é código que roda a cada pedido, e não um arquivo lido uma vez.' },
      ]},
      explanation: 'Cada middleware pode olhar o pedido, mudar alguma coisa nele, responder, ou passar adiante com next().',
    },
    {
      id: 'BE1-M3-Q2', type: 'scenario',
      prompt: 'O middleware que escreve cada pedido no terminal foi posto no fim do arquivo, depois das rotas. O GET /membros funciona, e o terminal não mostra nada. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'A rota respondeu antes, e o pedido não chegou ao middleware.', correct: true },
        { id: 'b', text: 'O console.log não funciona dentro de um servidor.', porque: 'Funciona: é ele que escreve a linha de quando o servidor sobe. O middleware só não foi chamado.' },
        { id: 'c', text: 'Faltou chamar next() dentro da rota.', porque: 'A rota respondeu, e a resposta encerra a fila. Chamar next depois de responder não é o conserto: é mover o middleware para cima.' },
        { id: 'd', text: 'O terminal só mostra os pedidos que deram erro.', porque: 'O terminal mostra tudo o que o programa escreve. Este middleware só vê os pedidos que nenhuma rota respondeu.' },
      ]},
      explanation: 'A fila é a ordem do arquivo. O que vale para todos os pedidos vem antes das rotas.',
    },
    {
      id: 'BE1-M3-Q3', type: 'scenario',
      prompt: 'Um POST /lanches com corpo JSON derruba a rota com TypeError ao ler req.body.nome. O que falta?',
      data: { scenarios: [
        { id: 'a', text: 'app.use(express.json()) antes das rotas.', correct: true },
        { id: 'b', text: 'Trocar o POST por um GET.', porque: 'Um GET não leva corpo nenhum. O cadastro é POST, e o corpo precisa ser lido por alguém.' },
        { id: 'c', text: 'Mandar o corpo sem as aspas nas chaves.', porque: 'Isso nem seria JSON. O corpo chega como texto, e sem o express.json ninguém o transforma em objeto.' },
        { id: 'd', text: 'Escrever req.corpo no lugar de req.body.', porque: 'O Express chama o campo de body. Ele está undefined porque nenhum middleware leu o corpo.' },
      ]},
      explanation: 'Sem o express.json, req.body é undefined, e ler uma propriedade de undefined para a função com TypeError.',
    },
    {
      id: 'BE1-M3-Q4', type: 'multiple_choice',
      prompt: 'O que distingue o middleware de erro dos outros?',
      data: { options: [
        { id: 'a', text: 'Ele recebe quatro parâmetros, e o primeiro é o erro.', correct: true },
        { id: 'b', text: 'Ele se chama erro, e o Express o acha pelo nome.', porque: 'O Express não olha o nome da função. Ele conta os parâmetros: com quatro, é de erro.' },
        { id: 'c', text: 'Ele vem antes de todas as rotas.', porque: 'Ele vem depois: só é chamado quando algo antes dele deu errado.' },
        { id: 'd', text: 'Ele responde sempre com 500.', porque: 'Quem decide o código é ele. O erro do JSON quebrado chega com status 400, e é esse que se responde.' },
      ]},
      explanation: 'Com (err, req, res, next), a função recebe o erro e responde no formato da API, com o código de quem teve a culpa.',
    },
    {
      id: 'BE1-M3-Q5', type: 'true_false',
      prompt: 'Um middleware que não responde e não chama next deixa o cliente esperando.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Ninguém responde: o pedido não passa adiante e nenhuma resposta sai. O cliente espera até desistir.' },
      ]},
      explanation: 'Todo middleware termina de um de dois jeitos: responde, ou chama next.',
    },
    {
      id: 'BE1-M3-Q6', type: 'true_false',
      prompt: 'Sem middleware de erro, o JSON quebrado volta ao cliente em JSON, no mesmo formato das outras respostas.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Sem ele, o Express responde com uma página HTML feita para pessoas, e o cliente que esperava JSON não sabe ler.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'É o middleware de erro que põe o erro no formato da API.',
    },
    {
      id: 'BE1-M3-Q7', type: 'ordering',
      prompt: 'Ordene o caminho de um POST /lanches com JSON quebrado.',
      data: { items: [
        { id: 'a', text: 'O pedido chega ao servidor', order: 1 },
        { id: 'b', text: 'O express.json tenta ler o corpo e falha', order: 2 },
        { id: 'c', text: 'O erro pula a rota do POST', order: 3 },
        { id: 'd', text: 'O middleware de erro responde 400 em JSON', order: 4 },
      ]},
      explanation: 'O erro não chega à rota: o Express o leva direto ao primeiro middleware de quatro parâmetros.',
    },
  ],

  /* ── Módulo 4 — Códigos de status ── */
  'm4-teoria': [
    {
      id: 'BE1-M4-Q1', type: 'multiple_choice',
      prompt: 'O que um código da família 4xx diz?',
      data: { options: [
        { id: 'a', text: 'O pedido veio errado, e repetir igual não adianta.', correct: true },
        { id: 'b', text: 'O servidor quebrou no meio do pedido.', porque: 'Isso é 5xx. Na família 4xx o pedido é que estava errado.' },
        { id: 'c', text: 'Deu certo, mas a resposta demorou.', porque: 'Demora não tem código. Deu certo é a família 2xx.' },
        { id: 'd', text: 'O que se pediu está em outro endereço.', porque: 'É a família 3xx que manda procurar em outro lugar.' },
      ]},
      explanation: 'O primeiro algarismo é a família: 2xx certo, 3xx outro lugar, 4xx culpa de quem pediu, 5xx culpa do servidor.',
    },
    {
      id: 'BE1-M4-Q2', type: 'matching',
      prompt: 'Ligue cada situação ao código que ela pede.',
      data: { pairs: [
        { left: 'O POST criou o lanche', right: '201' },
        { left: 'O DELETE removeu, e não há o que devolver', right: '204' },
        { left: 'Faltou o nome no cadastro', right: '400' },
        { left: 'Não existe lanche com esse id', right: '404' },
        { left: 'O servidor quebrou no meio', right: '500' },
        { left: 'A lista foi devolvida', right: '200' },
      ]},
      explanation: 'São os seis que esta vereda usa, e cada um diz ao programa do outro lado o que fazer em seguida.',
    },
    {
      id: 'BE1-M4-Q3', type: 'scenario',
      prompt: 'Uma rota responde res.json({ erro: "não encontrado" }) quando o lanche não existe. O que o cliente recebe?',
      data: { scenarios: [
        { id: 'a', text: 'Um 200, que diz que deu certo.', correct: true },
        { id: 'b', text: 'Um 404, porque a palavra erro está no corpo.', porque: 'O Express não lê o corpo para escolher o código. Sem res.status, sai 200.' },
        { id: 'c', text: 'Um 500, porque a rota não achou o lanche.', porque: 'Não achar não quebra nada. O código é o que a rota escolher, e ela não escolheu.' },
        { id: 'd', text: 'Nenhuma resposta, até o servidor desistir.', porque: 'A rota respondeu, com res.json. Só respondeu com o código errado.' },
      ]},
      explanation: 'res.status(404) vem antes do json. Um 200 com erro no corpo engana o programa que olha o código.',
    },
    {
      id: 'BE1-M4-Q4', type: 'multiple_choice',
      prompt: 'Qual é a diferença entre 401 e 403?',
      data: { options: [
        { id: 'a', text: '401: não disse quem é. 403: disse, e não pode.', correct: true },
        { id: 'b', text: '401: o item não existe. 403: existe, e foi apagado.', porque: 'Item que não existe é 404. O 401 e o 403 falam de porta fechada.' },
        { id: 'c', text: 'Os dois são o mesmo código, um mais novo.', porque: 'São códigos diferentes, para duas situações diferentes de acesso negado.' },
        { id: 'd', text: '401: erro do servidor. 403: erro do cliente.', porque: 'Os dois são 4xx, culpa do pedido. Erro do servidor é 5xx.' },
      ]},
      explanation: 'Os dois dizem que a porta está fechada. O 401 pede que o cliente se identifique; o 403 já sabe quem é e recusa.',
    },
    {
      id: 'BE1-M4-Q5', type: 'true_false',
      prompt: 'A resposta 204 No Content traz o item removido no corpo.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O 204 diz justamente que não há conteúdo. Ele vai sem corpo nenhum.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Deu certo, e não há nada a devolver: é a resposta típica de um DELETE.',
    },
    {
      id: 'BE1-M4-Q6', type: 'scenario',
      prompt: 'O terminal reclama que o servidor tentou mandar uma segunda resposta para o mesmo pedido. A rota tem if (!lanche) res.status(404).json(...) e depois res.json(lanche). O que falta?',
      data: { scenarios: [
        { id: 'a', text: 'Um return antes do res.status(404).', correct: true },
        { id: 'b', text: 'Trocar o 404 por 400.', porque: 'O código está certo. O problema é a função continuar depois de responder.' },
        { id: 'c', text: 'Um next() depois do res.json(lanche).', porque: 'Chamar next depois de responder só leva o pedido adiante de novo. O conserto é parar a função no erro.' },
        { id: 'd', text: 'Mandar o 404 como texto, com res.send.', porque: 'O formato não muda nada: qualquer segunda resposta para o mesmo pedido dá o mesmo erro.' },
      ]},
      explanation: 'O return encerra a função ali. Cada pedido tem exatamente uma resposta.',
    },
    {
      id: 'BE1-M4-Q7', type: 'true_false',
      prompt: 'Um erro bem devolvido tem o código certo e uma mensagem que diz o que deu errado.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'São as duas metades: o código é para o programa decidir, e a mensagem é para quem lê o erro entender.' },
      ]},
      explanation: 'O código é igual em toda API; a mensagem é escrita para uma pessoa.',
    },
  ],

  /* ── Módulo 5 — Validar ── */
  'm5-teoria': [
    {
      id: 'BE1-M5-Q1', type: 'scenario',
      prompt: 'O formulário da página já exige o nome e recusa preço negativo. O servidor precisa conferir de novo?',
      data: { scenarios: [
        { id: 'a', text: 'Sim, porque dá para pedir à API sem passar pela página.', correct: true },
        { id: 'b', text: 'Não, porque a página já conferiu.', porque: 'Qualquer programa manda pedidos direto para a API, com o corpo que quiser, e a página não está no caminho.' },
        { id: 'c', text: 'Só no PUT, que muda um item que já existe.', porque: 'O POST recebe o mesmo tipo de dado, da mesma fonte. As duas rotas conferem com as mesmas regras.' },
        { id: 'd', text: 'Não, porque o express.json já confere os campos.', porque: 'O express.json só transforma o texto em objeto. Ele não sabe que campos um lanche precisa ter.' },
      ]},
      explanation: 'A conferência da página é conforto para quem usa a página. A do servidor é a que protege os dados.',
    },
    {
      id: 'BE1-M5-Q2', type: 'multiple_choice',
      prompt: 'Qual conferência recusa o nome feito só de espaços?',
      data: { options: [
        { id: 'a', text: 'nome.trim() === \'\'', correct: true },
        { id: 'b', text: 'typeof nome === \'string\'', porque: 'Três espaços são uma string. Essa conferência aceita e passa adiante.' },
        { id: 'c', text: 'nome !== undefined', porque: 'O nome existe: é um texto de três espaços. Só tirando os espaços se vê que está vazio.' },
        { id: 'd', text: 'Number.isInteger(nome)', porque: 'Essa confere número inteiro, e não serve para texto.' },
      ]},
      explanation: 'O trim tira os espaços das pontas. O que sobra vazio não é um nome.',
    },
    {
      id: 'BE1-M5-Q3', type: 'multiple_choice',
      prompt: 'Qual mensagem de recusa é melhor para um preço "barato"?',
      data: { options: [
        { id: 'a', text: 'O preço precisa ser um número maior que zero.', correct: true },
        { id: 'b', text: 'Dados inválidos.', porque: 'Não diz qual campo nem por quê. Quem recebe precisa adivinhar o que consertar.' },
        { id: 'c', text: 'Erro 400.', porque: 'O código já vai na resposta. A mensagem existe para dizer o que o código não diz.' },
        { id: 'd', text: 'TypeError: preco is not a number.', porque: 'É a voz do programa, e não a de quem vai consertar o pedido. A mensagem é para uma pessoa.' },
      ]},
      explanation: 'A mensagem diz qual campo e por quê. É ela que transforma a recusa num conserto.',
    },
    {
      id: 'BE1-M5-Q4', type: 'scenario',
      prompt: 'A rota faz lanches.push(req.body). Alguém manda { "id": 1, "nome": "Pastel", "preco": 5 }. O que acontece?',
      data: { scenarios: [
        { id: 'a', text: 'O pastel entra com o id de outro lanche.', correct: true },
        { id: 'b', text: 'O Express ignora o id que veio no corpo.', porque: 'O Express não sabe o que é id. Ele entrega o corpo inteiro, e o push grava inteiro.' },
        { id: 'c', text: 'O push recusa porque o id 1 já existe.', porque: 'Uma lista não confere repetição. O pastel entra, e agora há dois itens de id 1.' },
        { id: 'd', text: 'Nada de mal, porque o preço foi conferido.', porque: 'Conferir o preço não impede os outros campos de entrar. Quem grava o corpo inteiro grava tudo.' },
      ]},
      explanation: 'O id é o servidor quem dá. O item novo se monta campo por campo, com o que foi conferido.',
    },
    {
      id: 'BE1-M5-Q5', type: 'true_false',
      prompt: 'A conferência vem antes de mudar qualquer coisa, para um pedido recusado não deixar metade gravada.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Conferir depois de gravar deixa o dado ruim lá dentro, mesmo com o 400 saindo. Primeiro confere, depois muda.' },
      ]},
      explanation: 'Recusado é recusado inteiro: nada muda no servidor.',
    },
    {
      id: 'BE1-M5-Q6', type: 'true_false',
      prompt: 'Number.isInteger("12") é true, porque o texto tem um número inteiro dentro.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Number.isInteger não converte: com um texto, responde false. É o que a faz servir para recusar a idade mandada entre aspas.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'A conferência de tipo não converte nada. "12" é texto, e a idade precisa chegar como número.',
    },
    {
      id: 'BE1-M5-Q7', type: 'multiple_choice',
      prompt: 'Como conferir que a unidade é uma das quatro do clube?',
      data: { options: [
        { id: 'a', text: 'UNIDADES.includes(unidade)', correct: true },
        { id: 'b', text: 'unidade.length > 0', porque: 'Aceita qualquer texto não vazio, inclusive uma unidade que não existe.' },
        { id: 'c', text: 'typeof unidade === \'string\'', porque: 'Toda unidade inventada também é texto. A lista fechada é o que separa as quatro.' },
        { id: 'd', text: 'unidade === UNIDADES', porque: 'Compara um texto com a lista inteira, e nunca é igual. O includes pergunta se o texto está na lista.' },
      ]},
      explanation: 'Lista fechada se confere contra a própria lista. Escrever as quatro à mão na rota esquece a quinta no dia em que ela nascer.',
    },
  ],

  /* ── Módulo 6 — CRUD ── */
  'm6-teoria': [
    {
      id: 'BE1-M6-Q1', type: 'matching',
      prompt: 'Ligue cada operação do CRUD ao pedido da API da cantina.',
      data: { pairs: [
        { left: 'Criar', right: 'POST /lanches' },
        { left: 'Ler', right: 'GET /lanches/3' },
        { left: 'Alterar', right: 'PUT /lanches/3' },
        { left: 'Remover', right: 'DELETE /lanches/3' },
      ]},
      explanation: 'O mesmo recurso, quatro métodos. Criar é na lista; ler, alterar e remover são no item.',
    },
    {
      id: 'BE1-M6-Q2', type: 'scenario',
      prompt: 'O DELETE /lanches/9 responde 204, mas não existe lanche 9. Depois, o suco de caju, o último da lista, sumiu. O que aconteceu?',
      data: { scenarios: [
        { id: 'a', text: 'O findIndex deu -1, e o splice(-1, 1) apagou o último.', correct: true },
        { id: 'b', text: 'O Express apagou o último porque o 9 não existia.', porque: 'O Express não sabe de lista nenhuma. Quem apagou foi o splice, com a posição que o findIndex devolveu.' },
        { id: 'c', text: 'Outra pessoa apagou o suco ao mesmo tempo.', porque: 'Não precisa de outra pessoa. Com -1, o splice tira o último item, todas as vezes.' },
        { id: 'd', text: 'O 204 apaga o último item da lista por padrão.', porque: 'O código só descreve a resposta. Quem mexe na lista é o código da rota.' },
      ]},
      explanation: 'O -1 vira 404 antes do splice. Sem isso, remover quem não existe apaga quem não tem nada com isso.',
    },
    {
      id: 'BE1-M6-Q3', type: 'multiple_choice',
      prompt: 'Qual é a ordem certa dentro da rota de PUT?',
      data: { options: [
        { id: 'a', text: 'Achar o item, conferir os dados, e só então trocar.', correct: true },
        { id: 'b', text: 'Trocar, e depois conferir se ficou válido.', porque: 'Conferir depois de trocar deixa o dado ruim gravado mesmo com o 400 saindo.' },
        { id: 'c', text: 'Conferir os dados e trocar, sem procurar o item.', porque: 'Sem procurar, não há como responder 404 a quem pediu para alterar um item que não existe.' },
        { id: 'd', text: 'Trocar direto, porque o PUT já veio conferido do POST.', porque: 'Cada pedido chega com o corpo dele. O que o POST conferiu antes não diz nada sobre o corpo deste PUT.' },
      ]},
      explanation: 'O 404 primeiro, o 400 depois, e só então a mudança. Recusado é recusado sem mudar nada.',
    },
    {
      id: 'BE1-M6-Q4', type: 'true_false',
      prompt: 'O PUT pode conferir menos do que o POST, porque o item já existia e já era válido.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Os dados novos vêm no corpo do PUT. Conferir menos é o caminho por onde o preço "barato" entra no cadastro.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'As regras são as mesmas, porque o item alterado precisa continuar válido.',
    },
    {
      id: 'BE1-M6-Q5', type: 'true_false',
      prompt: 'Pedir o mesmo GET mil vezes deixa o servidor exatamente como ele estava.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'O GET é seguro: só lê. Navegadores e buscadores contam com isso para abrir links sozinhos.' },
      ]},
      explanation: 'Ler pode ser repetido sem medo. Mudar é POST, PUT ou DELETE.',
    },
    {
      id: 'BE1-M6-Q6', type: 'multiple_choice',
      prompt: 'O que o PUT que deu certo devolve?',
      data: { options: [
        { id: 'a', text: '200, com o item como ficou.', correct: true },
        { id: 'b', text: '201, com o item como ficou.', porque: 'O 201 é de criar. O PUT alterou um item que já existia.' },
        { id: 'c', text: '204, sem corpo.', porque: 'Daria certo, mas obrigaria o cliente a pedir de novo para saber como o item ficou. O combinado aqui é devolver.' },
        { id: 'd', text: '200, com a lista inteira.', porque: 'O pedido foi sobre um item. Devolver a lista manda muito mais do que se pediu.' },
      ]},
      explanation: 'Devolver o item alterado poupa um pedido ao cliente.',
    },
    {
      id: 'BE1-M6-Q7', type: 'ordering',
      prompt: 'Ordene um ciclo completo de testes sobre o mesmo lanche.',
      data: { items: [
        { id: 'a', text: 'POST /lanches cria o pastel', order: 1 },
        { id: 'b', text: 'GET /lanches/3 mostra o pastel', order: 2 },
        { id: 'c', text: 'PUT /lanches/3 muda o preço', order: 3 },
        { id: 'd', text: 'DELETE /lanches/3 remove', order: 4 },
        { id: 'e', text: 'GET /lanches/3 responde 404', order: 5 },
      ]},
      explanation: 'O último GET é a prova de que o DELETE removeu de verdade.',
    },
  ],

  /* ── Módulo 7 — Banco ── */
  'm7-teoria': [
    {
      id: 'BE1-M7-Q1', type: 'scenario',
      prompt: 'Os lanches moram numa lista dentro do servidor.js. A Carla cadastra três lanches, aperta Ctrl+C e sobe o servidor de novo. O que ela vê?',
      data: { scenarios: [
        { id: 'a', text: 'Só os lanches da lista de partida.', correct: true },
        { id: 'b', text: 'Os três lanches novos, junto com os de partida.', porque: 'A lista vivia no programa, e o Ctrl+C encerrou o programa. Ele sobe de novo com a lista do arquivo.' },
        { id: 'c', text: 'Uma lista vazia.', porque: 'A lista de partida está escrita no arquivo, e volta a cada subida. O que se perdeu foi o que veio depois.' },
        { id: 'd', text: 'Um erro dizendo que a lista foi perdida.', porque: 'Nada avisa. O servidor sobe normalmente, e os cadastros somem sem erro nenhum.' },
      ]},
      explanation: 'Variável vive enquanto o programa vive. Para sobreviver ao Ctrl+C, o dado vai para um banco.',
    },
    {
      id: 'BE1-M7-Q2', type: 'matching',
      prompt: 'Ligue cada chamada do node:sqlite ao que ela devolve.',
      data: { pairs: [
        { left: 'prepare(sql).all()', right: 'Todas as linhas' },
        { left: 'prepare(sql).get()', right: 'A primeira linha, ou undefined' },
        { left: 'prepare(sql).run()', right: 'changes e lastInsertRowid' },
        { left: 'exec(sql)', right: 'Nada' },
      ]},
      explanation: 'all para listas, get para um item, run para o que muda, exec para o que só se executa.',
    },
    {
      id: 'BE1-M7-Q3', type: 'multiple_choice',
      prompt: 'Como o DELETE descobre que o id não existia, para responder 404?',
      data: { options: [
        { id: 'a', text: 'O run() devolve changes igual a zero.', correct: true },
        { id: 'b', text: 'O run() lança um erro quando não acha.', porque: 'Apagar zero linhas não é erro para o banco. O comando roda e diz quantas mudou.' },
        { id: 'c', text: 'O lastInsertRowid volta negativo.', porque: 'Esse campo é do id inserido, e um DELETE não insere nada.' },
        { id: 'd', text: 'Não há como saber sem um SELECT antes.', porque: 'Dá para saber pelo changes, que conta as linhas que o comando mudou.' },
      ]},
      explanation: 'Zero linhas mudadas é ninguém achado. É o 404 sem uma consulta a mais.',
    },
    {
      id: 'BE1-M7-Q4', type: 'scenario',
      prompt: 'A rota monta o comando colando o nome: "... WHERE nome = \'" + nome + "\'". O que acontece com Pão d\'água?',
      data: { scenarios: [
        { id: 'a', text: 'O apóstrofo fecha o texto no meio, e o comando quebra.', correct: true },
        { id: 'b', text: 'Funciona, porque o SQLite ignora apóstrofos.', porque: 'No SQL o apóstrofo abre e fecha texto. O do nome fecha antes da hora.' },
        { id: 'c', text: 'O nome é gravado sem o apóstrofo.', porque: 'O comando nem chega a gravar: ele fica mal formado e o banco o recusa.' },
        { id: 'd', text: 'O Express troca o apóstrofo antes de chegar à rota.', porque: 'O Express entrega o texto como veio. Quem precisa separar o valor do comando é o ?.' },
      ]},
      explanation: 'Com ?, o valor entra como dado e nunca como parte do comando. É o que fecha a porta da injeção de SQL.',
    },
    {
      id: 'BE1-M7-Q5', type: 'true_false',
      prompt: 'CREATE TABLE IF NOT EXISTS no começo do servidor não faz nada quando a tabela já existe.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'É para isso que existe o IF NOT EXISTS: a tabela é criada na primeira subida e deixada em paz nas outras.' },
      ]},
      explanation: 'Os dados de partida não têm esse cuidado embutido, e é por isso que o INSERT precisa de conferência própria.',
    },
    {
      id: 'BE1-M7-Q6', type: 'scenario',
      prompt: 'O servidor insere os lanches de partida logo depois do CREATE TABLE. Depois de subir três vezes, como fica a tabela?',
      data: { scenarios: [
        { id: 'a', text: 'Com cada lanche de partida três vezes.', correct: true },
        { id: 'b', text: 'Com os lanches de partida uma vez só.', porque: 'O INSERT roda a cada subida, e nada o impede. Só a conferência de tabela vazia faria isso.' },
        { id: 'c', text: 'Vazia, porque o CREATE TABLE apaga a anterior.', porque: 'Com IF NOT EXISTS, a tabela que existe fica como está, com tudo o que tinha.' },
        { id: 'd', text: 'O servidor não sobe da segunda vez.', porque: 'Com id gerado pelo banco, inserir de novo não dá erro. Os lanches só aparecem repetidos.' },
      ]},
      explanation: 'Conferir antes: SELECT COUNT(*) e só inserir quando a tabela está vazia.',
    },
    {
      id: 'BE1-M7-Q7', type: 'true_false',
      prompt: 'Dobrar o apóstrofo à mão resolve de vez o problema de colar o valor no comando.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Só adia: basta esquecer uma vez, em uma rota, e a porta abre. O ? existe para ninguém precisar lembrar.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O valor separado do comando é a única defesa que não depende de memória.',
    },
  ],

  /* ── Módulo 8 — Ambiente ── */
  'm8-teoria': [
    {
      id: 'BE1-M8-Q1', type: 'multiple_choice',
      prompt: 'O que é uma variável de ambiente?',
      data: { options: [
        { id: 'a', text: 'Um valor que o sistema entrega ao programa quando ele começa.', correct: true },
        { id: 'b', text: 'Uma variável declarada com let no começo do arquivo.', porque: 'Essa é do programa, escrita no código. A de ambiente vem de fora, e chega em process.env.' },
        { id: 'c', text: 'Uma configuração que o Express guarda dentro de si.', porque: 'O Express não guarda nada disso. Quem entrega a variável é o sistema, ao Node.' },
        { id: 'd', text: 'Um arquivo que o git guarda junto com o código.', porque: 'O arquivo .env é um jeito de declarar várias, e justamente não vai para o git.' },
      ]},
      explanation: 'É onde mora o que muda de um computador para outro sem o código mudar: porta, endereço, senha, chave.',
    },
    {
      id: 'BE1-M8-Q2', type: 'scenario',
      prompt: 'Um .env com a chave da diretoria entrou num commit. No commit seguinte, o arquivo foi apagado. A chave está segura?',
      data: { scenarios: [
        { id: 'a', text: 'Não: ela está no histórico, e precisa ser trocada.', correct: true },
        { id: 'b', text: 'Sim, porque o arquivo não existe mais.', porque: 'O git guarda todas as versões. Quem clona o repositório volta àquele commit e lê a chave.' },
        { id: 'c', text: 'Sim, se o repositório for apagado e criado de novo.', porque: 'Qualquer pessoa que já clonou continua com a chave. Chave vazada se troca.' },
        { id: 'd', text: 'Não, mas basta pôr o .env no .gitignore agora.', porque: 'O .gitignore impede os próximos commits de levar o arquivo. Ele não tira o que já entrou no histórico.' },
      ]},
      explanation: 'O histórico não esquece. Chave que vazou não se conserta apagando: troca-se a chave.',
    },
    {
      id: 'BE1-M8-Q3', type: 'scenario',
      prompt: 'O .env está na pasta, certo, e o servidor sobe com npm start. A rota da diretoria diz que a chave é undefined. O que falta?',
      data: { scenarios: [
        { id: 'a', text: 'O --env-file=.env no comando do start.', correct: true },
        { id: 'b', text: 'Pôr aspas em volta do valor no .env.', porque: 'Com ou sem aspas, ninguém leu o arquivo. Sem o --env-file, o Node não abre o .env.' },
        { id: 'c', text: 'Escrever a chave no código como reserva.', porque: 'Isso põe o segredo no repositório, que é o que o .env existe para evitar.' },
        { id: 'd', text: 'Tirar o .env do .gitignore.', porque: 'O .gitignore é do git, e não muda o que o Node lê. O arquivo continua lá; falta alguém lê-lo.' },
      ]},
      explanation: 'O .env não se lê sozinho. node --env-file=.env servidor.js o lê antes de começar.',
    },
    {
      id: 'BE1-M8-Q4', type: 'multiple_choice',
      prompt: 'O que vai no .env.example que se põe no repositório?',
      data: { options: [
        { id: 'a', text: 'Os nomes das variáveis, com valores de mentira.', correct: true },
        { id: 'b', text: 'Uma cópia do .env de verdade.', porque: 'Aí o segredo iria para o repositório pela porta dos fundos.' },
        { id: 'c', text: 'Nada: ele é um arquivo vazio.', porque: 'Vazio não ajuda ninguém. Ele existe para dizer quais variáveis o projeto precisa.' },
        { id: 'd', text: 'O código que lê o process.env.', porque: 'O código já está no servidor.js. O exemplo diz o que preencher no .env.' },
      ]},
      explanation: 'Quem baixa o projeto copia o exemplo para .env e troca os valores pelos de verdade.',
    },
    {
      id: 'BE1-M8-Q5', type: 'true_false',
      prompt: 'Se a chave da diretoria não chegar pelo ambiente, o melhor é o servidor subir assim mesmo e avisar depois.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Subir sem a chave pode deixar a porta aberta justamente para quem não manda chave nenhuma. O servidor para com process.exit(1).' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Um servidor que não sobe chama atenção na hora; um que sobe com a porta aberta passa meses sem ninguém perceber.',
    },
    {
      id: 'BE1-M8-Q6', type: 'true_false',
      prompt: 'O ls do terminal não mostra o .env porque arquivo começado por ponto é escondido.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'O ls esconde todo arquivo que começa com ponto. O ls -a mostra o .env, o .gitignore e os outros.' },
      ]},
      explanation: 'É a primeira vez que muita gente acha que o .env sumiu. Ele está lá.',
    },
    {
      id: 'BE1-M8-Q7', type: 'multiple_choice',
      prompt: 'Qual destes valores mais precisa morar no ambiente, e não no código?',
      data: { options: [
        { id: 'a', text: 'A senha do serviço de e-mail do clube.', correct: true },
        { id: 'b', text: 'A lista das quatro unidades do clube.', porque: 'A lista é igual em todo computador e não é segredo: pode ficar no código.' },
        { id: 'c', text: 'O texto da mensagem de erro do 404.', porque: 'Mensagem de erro é parte do programa, e não muda de um lugar para outro.' },
        { id: 'd', text: 'O nome das rotas da API.', porque: 'As rotas são o programa. Quem usa a API precisa delas iguais em todo lugar.' },
      ]},
      explanation: 'Segredo e o que muda de um lugar para outro vão para o ambiente. O resto é código.',
    },
  ],

  /* ── Módulo 9 — Documentar e demonstrar ── */
  'm9-teoria': [
    {
      id: 'BE1-M9-Q1', type: 'multiple_choice',
      prompt: 'O que a documentação de cada rota precisa dizer?',
      data: { options: [
        { id: 'a', text: 'Método, caminho, parâmetros, corpo e respostas.', correct: true },
        { id: 'b', text: 'Só o método e o caminho.', porque: 'Sem os parâmetros e o corpo, quem usa não sabe o que mandar; sem as respostas, não sabe o que vai voltar.' },
        { id: 'c', text: 'O código da função que atende a rota.', porque: 'Quem usa a API não lê o servidor. A documentação diz o que fazer e o que esperar, sem o código.' },
        { id: 'd', text: 'Só as respostas que dão certo.', porque: 'As de erro também: a página precisa saber que 404 é "não existe" para mostrar a mensagem certa.' },
      ]},
      explanation: 'É o cardápio da API: o que se pede, com o quê, e o que volta — certo e errado.',
    },
    {
      id: 'BE1-M9-Q2', type: 'scenario',
      prompt: 'O Davi quer testar o DELETE /membros/3 pelo navegador, digitando o endereço na barra. O que acontece?',
      data: { scenarios: [
        { id: 'a', text: 'O navegador manda um GET, e não um DELETE.', correct: true },
        { id: 'b', text: 'O membro 3 é removido.', porque: 'A barra de endereço só manda GET. Para escolher o método, usa-se um cliente de testes.' },
        { id: 'c', text: 'O navegador pergunta qual método usar.', porque: 'O navegador não pergunta. Ele manda GET, sempre, pela barra de endereço.' },
        { id: 'd', text: 'O servidor recusa porque o pedido veio de um navegador.', porque: 'O servidor não sabe nem se importa com quem pediu. Ele recebe um GET e responde ao GET.' },
      ]},
      explanation: 'O cliente de testes escolhe o método, escreve o corpo e mostra o código de status, que o navegador esconde.',
    },
    {
      id: 'BE1-M9-Q3', type: 'true_false',
      prompt: 'Uma coleção de testes deve ter só os pedidos que dão certo.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Os de erro provam que a API recusa o que deve recusar, com o código que a documentação promete.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O 400 do nome em branco e o 404 do id que não existe também são comportamento da API, e também se testam.',
    },
    {
      id: 'BE1-M9-Q4', type: 'scenario',
      prompt: 'A Elisa mudou o PUT e quer saber se alguma outra rota parou de funcionar. Qual é o jeito mais rápido?',
      data: { scenarios: [
        { id: 'a', text: 'Subir de novo e rodar a coleção inteira.', correct: true },
        { id: 'b', text: 'Reler o código de todas as rotas.', porque: 'Ler não prova que funciona. Rodar a coleção manda cada pedido e mostra cada resposta.' },
        { id: 'c', text: 'Testar só o PUT, que foi o que mudou.', porque: 'Uma mudança pode quebrar o que está ao lado. A coleção confere tudo de uma vez.' },
        { id: 'd', text: 'Rodar a coleção sem subir o servidor de novo.', porque: 'O servidor de pé é o código antigo. A coleção testaria a versão de antes da mudança.' },
      ]},
      explanation: 'A coleção existe para isso: depois de cada mudança, roda tudo e compara com o que a documentação promete.',
    },
    {
      id: 'BE1-M9-Q5', type: 'true_false',
      prompt: 'O API.md fica na pasta do projeto, perto do código, para não envelhecer sem ninguém ver.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Documento longe do código fica para trás na primeira mudança. Perto, quem muda a rota vê o arquivo ao lado.' },
      ]},
      explanation: 'O mesmo commit que muda a rota muda a documentação dela.',
    },
    {
      id: 'BE1-M9-Q6', type: 'multiple_choice',
      prompt: 'Como se documenta o parâmetro de GET /membros?unidade=Onça?',
      data: { options: [
        { id: 'a', text: 'unidade, na busca, opcional: filtra pela unidade.', correct: true },
        { id: 'b', text: 'Não se documenta, porque é opcional.', porque: 'Opcional é justamente o que ninguém adivinha. Sem documentar, ninguém sabe que o filtro existe.' },
        { id: 'c', text: 'unidade, no corpo do GET.', porque: 'GET não leva corpo. O filtro vai na busca, depois do ?.' },
        { id: 'd', text: 'Onça, no caminho.', porque: 'Onça é só um valor possível. Documenta-se o nome do parâmetro, onde ele vai e o que faz.' },
      ]},
      explanation: 'Nome, onde vai — caminho, busca ou corpo —, se é obrigatório, e o que faz.',
    },
    {
      id: 'BE1-M9-Q7', type: 'ordering',
      prompt: 'Ordene a demonstração da API completa.',
      data: { items: [
        { id: 'a', text: 'Mostrar o API.md com cada rota', order: 1 },
        { id: 'b', text: 'Subir o servidor com npm start', order: 2 },
        { id: 'c', text: 'Rodar a coleção no cliente de testes', order: 3 },
        { id: 'd', text: 'Comparar cada resposta com o que o API.md promete', order: 4 },
      ]},
      explanation: 'A demonstração prova que a documentação diz a verdade, pedido por pedido.',
    },
  ],
};
