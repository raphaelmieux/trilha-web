/*
 * A vereda CC-MB005 Projeto Mobile.
 *
 * ── De onde ela vem ──────────────────────────────────────────────────────
 * Da CC-MB002, que o requisito 1 exige, com a CC-MB003 ou a CC-MB004
 * recomendadas. Quem chega já fez um aplicativo; aqui faz um de verdade, que
 * guarda o que se escreve, busca dados de fora, funciona sem internet, usa um
 * recurso do aparelho e cabe no celular e no tablet.
 *
 * ── A plataforma é da pessoa ─────────────────────────────────────────────
 * O dono da plataforma decidiu que cada um faz o projeto em Flutter, em
 * Kotlin ou em Swift. A teoria fala das três ao mesmo tempo: o conceito é um
 * só — guardar no aparelho é guardar no aparelho —, e o nome de cada peça vem
 * ao lado, na plataforma dela. Os laboratórios abrem na plataforma escolhida
 * (`LaboratorioDoProjetoMobile`).
 *
 * ── O aplicativo é um só ─────────────────────────────────────────────────
 * As Saídas do clube: os feriados do ano, para o clube planejar o
 * acampamento de Tiradentes e a caminhada de Corpus Christi. Cada lição parte
 * do aplicativo como a anterior o deixou (`saidasDoClubeFlutter.ts`, e as
 * irmãs de Android e iPhone).
 */

import type { ModuloDeVereda, TopicoDeVereda } from './veredas';
import { QUESTOES_DO_PROJETO_MOBILE } from './questoesDoProjetoMobile';
import type { LicaoDaCcMb005 } from '../labs/metasDaCcMb005';

/*
  As tarefas de cada laboratório, escritas aqui, e não calculadas das metas. As
  metas importam os motores das linguagens, e o registro das veredas é lido por
  toda tela, a de entrar inclusive: calculadas, elas traziam megabytes de
  simulador para o pacote de entrada. A trava de `tarefasDosProjetos.test.ts`
  compara cada lista com o que as metas dão, e reprova a que divergir.
*/
export const TAREFAS_DO_INSTALAVEL = ['gerou-o-instalavel', 'mandou-o-que-abre', 'instalou-sem-ide', 'abre-a-versao-de-agora'];
export const TAREFAS_DAS_VERSOES = ['vinteCommits', 'cincoDias', 'umAssuntoPorCommit', 'mensagensQueDizem', 'arvoreLimpa', 'leiameDoAppInstala', 'leiameDoAppPermissoes', 'leiameDoAppVersionado'];

const CAPITULOS: { id: string; topicos: TopicoDeVereda[] }[] = [
  {
    id: 'proposta',
    topicos: [
      {
        id: 'antes-da-primeira-linha',
        titulo: 'A proposta vem antes do código',
        resumo: 'Por que o examinador aprova primeiro.',
        explicacao: [
          'O requisito 2 pede uma **proposta escrita**, aprovada pelo examinador antes de qualquer código. Ela diz o problema, o público, o mapa de telas e as permissões.',
          'Aprovar antes é mais barato. Se o examinador pedir outra tela, ou cortar uma permissão, muda-se uma frase no papel — e não um arquivo inteiro de código.',
          'O **problema** conta o que acontece hoje e o que muda com o aplicativo. O **público** é gente de verdade: os conselheiros e os desbravadores do clube, e não "todo mundo".',
        ],
        atencao: 'Começar a programar antes da aprovação é o que o requisito proíbe, com todas as letras.',
        marcas: ['proposta', 'problema', 'público-alvo', 'aprovação'],
      },
      {
        id: 'mapa-da-proposta',
        titulo: 'O mapa de telas na proposta',
        resumo: 'Quatro telas, os caminhos, e o que passa entre elas.',
        explicacao: [
          'O aplicativo vai ter pelo menos **quatro telas** — é o requisito 3.1 —, e o mapa diz quais são, o que cada uma mostra e de onde se chega a cada uma.',
          'A primeira tela é a que abre quando se toca no ícone. Toda outra precisa de um caminho a partir dela.',
          'O mapa também diz o que **passa** de uma tela para outra: a tela do feriado recebe o feriado tocado. É a passagem de dados, decidida antes de escrever.',
        ],
        marcas: ['mapa de telas', 'quatro telas', 'passagem de dados'],
      },
      {
        id: 'permissoes-da-proposta',
        titulo: 'As permissões, cada uma com o seu motivo',
        resumo: 'O que o aplicativo vai pedir, onde, e para quê.',
        explicacao: [
          'A proposta relaciona as **permissões** que o aplicativo vai pedir ao sistema. Cada uma vem com a tela em que é usada e o motivo: "Notificações, na tela do feriado, para avisar a unidade do que combinou".',
          'Os dados de fora pedem a permissão de **Internet** no Android. O recurso do aparelho pede a dele: a câmera, a localização, a notificação. O sensor de movimento não pede nenhuma.',
          'O motivo não é só para o examinador. No iPhone, ele vai num arquivo do projeto e aparece na própria caixa de licença; no Android, o app explica antes de pedir. Permissão sem motivo é a que a pessoa nega.',
        ],
        marcas: ['permissões', 'justificativa', 'Internet', 'recurso do aparelho'],
      },
      {
        id: 'escolher-a-plataforma',
        titulo: 'Escolher a plataforma',
        resumo: 'Flutter, Kotlin ou Swift: o que cada escolha dá e custa.',
        explicacao: [
          'O **Flutter** escreve um código só, em Dart, que roda no Android e no iPhone. Os nativos falam a língua de um sistema só: o **Kotlin** com o Android, o **Swift** com o iPhone.',
          'A escolha depende de quem vai usar. Se o clube inteiro tem Android, o Kotlin basta. Se há iPhone também, o Flutter alcança os dois com um esforço.',
          'O iPhone tem um custo a mais: só se programa para ele num Mac, e instalar no aparelho de outra pessoa pede uma conta paga de desenvolvedor, assinada por um adulto.',
        ],
        marcas: ['Flutter', 'Kotlin', 'Swift', 'plataforma'],
      },
    ],
  },
  {
    id: 'telas',
    topicos: [
      {
        id: 'mapa-de-telas',
        titulo: 'Cada tela tem um trabalho',
        resumo: 'O mapa de telas, e o caminho de uma para a outra.',
        explicacao: [
          'Um aplicativo é feito de **telas**, e cada uma tem um trabalho só. Nas Saídas do clube são quatro: a lista dos feriados, a tela de um feriado, as anotações e o Sobre.',
          'O **mapa de telas** diz quais telas existem e de onde se chega a cada uma. Toda tela precisa de um caminho a partir da primeira: tela que ninguém alcança é tela que ninguém usa.',
          'Na lista, tocar num feriado leva à tela dele. Os botões Anotações e Sobre, no alto, levam às outras duas.',
        ],
        marcas: ['tela', 'mapa de telas', 'navegação'],
      },
      {
        id: 'passar-dados',
        titulo: 'Levar o que se tocou',
        resumo: 'A tela do feriado recebe o feriado, em vez de adivinhar.',
        explicacao: [
          'A tela do feriado é uma só, e mostra o feriado que se tocou. Ela não procura nada: **recebe** o feriado de quem a abriu. É a **passagem de dados** entre telas.',
          'No Flutter, o feriado vai no construtor: `Detalhe(feriado: f)`. No Compose, vai como parâmetro da função: `Detalhe(feriado)`. No SwiftUI, como propriedade da estrutura: `Detalhe(feriado: f)`.',
          'Escrever "terça-feira" à mão na tela do feriado acerta Tiradentes e erra todos os outros. Quem mostra o que recebeu acerta todos, inclusive os feriados do ano que vem.',
        ],
        atencao: 'Se a tela mostra sempre a mesma coisa, ela não recebeu nada: só parece que recebeu.',
        marcas: ['passagem de dados', 'parâmetro', 'construtor'],
      },
      {
        id: 'voltar',
        titulo: 'Voltar',
        resumo: 'A pilha de telas, e o botão voltar do sistema.',
        explicacao: [
          'No Flutter e no SwiftUI, as telas formam uma **pilha**: abrir põe uma tela por cima, voltar tira a de cima. O `Navigator` e a `NavigationStack` cuidam disso, com a seta de voltar no alto.',
          'No Compose de uma atividade só, a tela da vez costuma ficar num estado — `tela = "feriado"` —, e o botão voltar do Android fecharia o app inteiro. O `BackHandler` faz o voltar trocar de tela em vez de fechar.',
          'Voltar precisa levar para onde a pessoa estava. Voltar para outro lugar faz ela se perder, e ela fecha o app.',
        ],
        marcas: ['pilha', 'Navigator', 'NavigationStack', 'BackHandler'],
      },
    ],
  },
  {
    id: 'disco',
    topicos: [
      {
        id: 'memoria-e-disco',
        titulo: 'A memória e o disco',
        resumo: 'O que morre quando o app fecha, e o que fica.',
        explicacao: [
          'Tudo o que o app guarda numa variável mora na **memória**. Fechar o app apaga a memória dele: a anotação escrita ali some.',
          'Para sobreviver, a anotação vai para o **disco** do aparelho — o armazenamento local. Fechar o app, desligar o celular, nada disso a apaga. Só desinstalar o app.',
          'O teste é sempre o mesmo: escrever, fechar o app de verdade e abrir de novo. Voltar de uma tela para outra não prova nada, porque a memória continua lá.',
        ],
        marcas: ['memória', 'disco', 'armazenamento local'],
      },
      {
        id: 'chave-e-valor',
        titulo: 'Chave e valor',
        resumo: 'O jeito mais simples de guardar no aparelho.',
        explicacao: [
          'O armazenamento mais simples guarda **pares**: uma chave e um valor. A chave é o nome da gaveta; o valor é o que vai dentro.',
          'No Flutter é o pacote `shared_preferences`. No Android, as `SharedPreferences`. No iPhone, o `UserDefaults`. Os três guardam textos, números e sim ou não, cada um numa chave.',
          'Para uma lista inteira numa chave só, transforma-se a lista em texto — em JSON — e guarda-se o texto.',
        ],
        marcas: ['shared_preferences', 'SharedPreferences', 'UserDefaults', 'chave'],
      },
      {
        id: 'chave-certa',
        titulo: 'A chave certa',
        resumo: 'Por que a data, e não o nome.',
        explicacao: [
          'A chave tem de ser **única**: duas coisas na mesma chave viram uma só. Na lista de 2026 há dois Carnavais, na segunda e na terça.',
          'Guardar a anotação pelo nome mistura os dois: anotar a gincana na segunda faz ela aparecer na terça também. A data é uma só para cada feriado, e por isso é a chave.',
          'Apagar também é uma decisão. Salvar um texto vazio deixa o feriado na lista de anotações, sem nada escrito. Tirar a chave tira o feriado de lá.',
        ],
        atencao: 'Nome é o que se lê; chave é o que identifica. Às vezes os dois coincidem, e é aí que o defeito se esconde.',
        marcas: ['chave única', 'identificador', 'apagar'],
      },
    ],
  },
  {
    id: 'api',
    topicos: [
      {
        id: 'fonte-externa',
        titulo: 'Os dados que vêm de fora',
        resumo: 'Uma API, e por que não escrever a lista à mão.',
        explicacao: [
          'Os feriados mudam todo ano: a Páscoa, o Carnaval e Corpus Christi caem em datas diferentes. Uma lista escrita à mão no código fica velha em janeiro.',
          'Uma **API** é um endereço que responde com dados. A BrasilAPI responde, para `https://brasilapi.com.br/api/feriados/v1/2026`, a lista dos feriados de 2026 em **JSON**: uma lista de objetos com `date`, `name` e `weekday`.',
          'O app lê essa resposta e transforma cada item num feriado dele. Os nomes da API ficam na leitura; o resto do app usa os seus.',
        ],
        marcas: ['API', 'JSON', 'BrasilAPI'],
      },
      {
        id: 'esperar-a-rede',
        titulo: 'A rede demora',
        resumo: 'Buscar sem travar a tela, e mostrar que está carregando.',
        explicacao: [
          'Uma resposta da rede leva um tempo — às vezes menos de um segundo, às vezes muito mais. Se a tela parasse para esperar, o app congelaria.',
          'Por isso a busca é **assíncrona**: ela começa, a tela continua, e quando a resposta chega o app se atualiza. No Flutter, `await http.get(...)`. No Kotlin, uma corrotina com `withContext(Dispatchers.IO)`. No Swift, `try await URLSession.shared.data(from:)`.',
          'Enquanto espera, a tela mostra um **indicador de carregamento**. Sem ele, a pessoa vê uma lista vazia e acha que não há feriado nenhum.',
        ],
        atencao: 'No Android, buscar na rede sem sair da linha da tela derruba o app: é o `NetworkOnMainThreadException`.',
        marcas: ['assíncrono', 'await', 'corrotina', 'carregando'],
      },
      {
        id: 'permissao-de-internet',
        titulo: 'Licença para sair para a rede',
        resumo: 'O que o Android exige antes de qualquer busca.',
        explicacao: [
          'No Android, o app só sai para a internet se o **manifesto** pedir: a linha `android.permission.INTERNET`. Não aparece caixa nenhuma para a pessoa — é uma licença que o app declara.',
          'No Flutter para Android vale a mesma linha, no `AndroidManifest.xml` da pasta `android`. No iPhone, a internet não precisa de declaração.',
        ],
        marcas: ['manifesto', 'INTERNET'],
      },
    ],
  },
  {
    id: 'offline',
    topicos: [
      {
        id: 'sem-internet-acontece',
        titulo: 'Sem internet é normal',
        resumo: 'O acampamento, o ônibus, o porão da igreja.',
        explicacao: [
          'O clube usa o app onde a internet falta: no acampamento, no ônibus, no porão da igreja. Sem conexão não é defeito do celular — é o dia a dia.',
          'Por isso o app precisa de um **comportamento definido** para quando a rede falta: o que ele mostra, o que ele diz, e como a pessoa sai dali.',
          'Os dois comportamentos ruins são os mais comuns: o indicador que gira para sempre, e o app que fecha sozinho.',
        ],
        marcas: ['offline', 'sem conexão'],
      },
      {
        id: 'tratar-o-erro',
        titulo: 'Tratar o erro',
        resumo: 'try e catch, e o erro que some calado.',
        explicacao: [
          'Sem rede, a busca **lança um erro**. Sem quem o trate, cada plataforma faz uma coisa: o Flutter deixa o carregamento sem fim, o Android derruba o app inteiro, e o `try?` do Swift engole o erro calado — o indicador também gira para sempre.',
          'Tratar é pôr a busca dentro de `try` e dizer, no `catch`, o que fazer: parar de carregar e avisar. No Swift é `do`/`catch`; no Kotlin, `catch (e: IOException)`.',
          'O aviso diz o que houve e o que fazer — "Sem conexão. Ligue a internet e tente de novo." — e vem com um botão **Tentar de novo**.',
        ],
        marcas: ['try', 'catch', 'erro', 'Tentar de novo'],
      },
      {
        id: 'lista-salva',
        titulo: 'A última lista que baixou',
        resumo: 'Guardar a resposta para quando a rede faltar.',
        explicacao: [
          'Melhor do que avisar é mostrar alguma coisa útil. Quando a resposta chega, o app a guarda no aparelho — a mesma gaveta das anotações.',
          'Sem rede, o app mostra a lista guardada e **avisa** que ela é a salva. Sem o aviso, a pessoa acharia que está vendo a lista de agora.',
          'Na primeira vez, sem nada guardado, não há o que mostrar: aí vale o aviso com Tentar de novo.',
        ],
        marcas: ['cache', 'lista salva'],
      },
    ],
  },
  {
    id: 'aviso',
    topicos: [
      {
        id: 'recursos-do-aparelho',
        titulo: 'Os recursos do aparelho',
        resumo: 'Câmera, localização, notificação e sensor.',
        explicacao: [
          'O celular tem o que o computador do clube não tem: câmera, localização, notificação, sensores. São os **recursos do aparelho**.',
          'Os que mexem com a privacidade de alguém pedem **licença** à pessoa: a câmera vê, a localização diz onde ela está, a notificação interrompe. O sistema mostra a caixa; o app só pede.',
          'Nas Saídas do clube o recurso é a **notificação**: um aviso no alto da tela com o feriado e o que se combinou para ele.',
        ],
        marcas: ['recurso do aparelho', 'permissão', 'notificação'],
      },
      {
        id: 'pedir-na-hora',
        titulo: 'Pedir na hora certa',
        resumo: 'Quem entende para quê, permite.',
        explicacao: [
          'Pedir licença assim que o app abre, antes de a pessoa saber para quê, é o jeito mais rápido de ouvir não. O pedido vai na **hora do uso**: quando ela toca em Avisar.',
          'O pedido se escreve em cada plataforma: `Permission.notification.request()` no Flutter, `rememberLauncherForActivityResult` no Compose, `requestAuthorization` no Swift.',
          'No Android, a licença também precisa estar no manifesto: `POST_NOTIFICATIONS`. Sem a linha, o pedido volta negado sem a caixa aparecer.',
        ],
        marcas: ['pedido de permissão', 'POST_NOTIFICATIONS', 'requestAuthorization'],
      },
      {
        id: 'quem-nega',
        titulo: 'Quem nega continua usando',
        resumo: 'O app funciona sem o recurso, e diz isso.',
        explicacao: [
          'Negar é um direito da pessoa, e o resto do app continua funcionando: a lista, as anotações, o Sobre. Só o aviso fica de fora — e o app diz por quê.',
          'O sistema não pergunta para sempre. O iPhone pergunta uma vez só; o Android, até duas. Depois, só nos Ajustes do celular — e o app pode dizer isso.',
        ],
        marcas: ['negar', 'Ajustes'],
      },
      {
        id: 'a-notificacao',
        titulo: 'O que a notificação precisa',
        resumo: 'O canal, o ícone, e o app na frente.',
        explicacao: [
          'No Android, toda notificação mora num **canal**, criado uma vez, quando o app abre. Sem canal ela some sem aviso — só uma linha no Logcat diz o que houve. Sem o **ícone pequeno**, o app cai.',
          'No iPhone, com o app na frente, a faixa não aparece: ela chega quando o app vai para o fundo. Para testar, vá para a tela inicial e espere.',
        ],
        atencao: 'Notificação que não aparece raramente dá erro. Quando ela some, procure o canal, a licença e o ícone.',
        marcas: ['canal', 'ícone pequeno', 'faixa'],
      },
    ],
  },
  {
    id: 'adaptar',
    topicos: [
      {
        id: 'tamanhos-de-tela',
        titulo: 'O mesmo app em telas diferentes',
        resumo: 'O celular em pé, deitado, e o tablet.',
        explicacao: [
          'O mesmo app abre num celular em pé, num celular deitado e num tablet. Em pé, uma coluna basta. No tablet, uma coluna só deixa metade da tela vazia.',
          'A decisão sai da **largura**. No Flutter e no Compose, de 600 para cima é tela larga: `MediaQuery.of(context).size.width` e `LocalConfiguration.current.screenWidthDp`. No SwiftUI, quem diz é a **classe de tamanho**: o iPad é regular na largura, e o iPhone deitado é compacto na altura.',
          'Na tela larga, a lista fica à esquerda e o feriado escolhido à direita: tocar troca o feriado do lado, sem trocar de tela.',
        ],
        marcas: ['largura', 'tablet', 'classe de tamanho', 'duas colunas'],
      },
      {
        id: 'girar',
        titulo: 'Girar sem perder nada',
        resumo: 'O que cada plataforma faz quando o celular gira.',
        explicacao: [
          'No Android, girar **destrói** a atividade e cria outra. O que estava num `remember` some: a pessoa volta para a lista no meio da anotação. O que está num `rememberSaveable` atravessa a rotação, e a lista no `ViewModel` também.',
          'No iPhone e no Flutter, girar não recria nada: a tela só se desenha de novo com a outra largura.',
          'E o que se digitou precisa morar acima da troca de arranjo. Se ele mora no painel, e o painel muda de lugar ao girar, ele volta vazio.',
        ],
        atencao: 'O teste de girar é com algo escrito e não salvo. Uma tela vazia sempre sobrevive a girar.',
        marcas: ['girar', 'rememberSaveable', 'ViewModel'],
      },
      {
        id: 'outro-feriado',
        titulo: 'O mesmo painel com outro feriado',
        resumo: 'A identidade que faz o estado começar de novo.',
        explicacao: [
          'No tablet, o painel da direita é sempre o mesmo, com outro feriado. As três plataformas reaproveitam o estado dele: o campo continua com a anotação do feriado de antes.',
          'O conserto é dar ao painel a **identidade** do feriado. No Flutter, uma chave: `ValueKey(escolhido.data)`. No SwiftUI, `.id(f.data)`. No Compose, a anotação mora fora do painel e é lida de novo ao escolher.',
          'Com outra identidade, é outro painel: o estado começa do zero e lê a anotação certa.',
        ],
        marcas: ['chave', 'identidade', 'ValueKey', '.id'],
      },
    ],
  },
  {
    id: 'instalavel',
    topicos: [
      {
        id: 'o-arquivo-instalavel',
        titulo: 'O arquivo que se instala',
        resumo: 'O Run da IDE não é instalar no celular de alguém.',
        explicacao: [
          'O botão de rodar do Android Studio, do Xcode ou o `flutter run` instalam o aplicativo por baixo dos panos, no aparelho ligado ao computador. Quem nunca abriu o projeto não tem esse caminho.',
          'O requisito 5 pede o **arquivo instalável**, instalado no aparelho de **outra pessoa**, sem a IDE. No Android esse arquivo é o **APK**; no iPhone, o caminho é o **TestFlight**.',
          'O arquivo guarda o código de quando foi gerado. Mudou o código depois? O arquivo continua com o de antes, até ser gerado de novo.',
        ],
        atencao: 'Um APK antigo na pasta tem o mesmo nome do novo. Confira a data antes de mandar.',
        marcas: ['APK', 'TestFlight', 'instalável'],
      },
      {
        id: 'apk-e-aab',
        titulo: 'APK ou App Bundle',
        resumo: 'O que a loja pede não é o que o celular instala.',
        explicacao: [
          'O Android Studio oferece dois formatos. O **Android App Bundle** (`.aab`) é o que a Play Store pede: a loja monta, a partir dele, o APK de cada aparelho. O celular não instala um `.aab`.',
          'O **APK** é o que se manda direto para alguém. No Flutter, `flutter build apk` o gera em `build/app/outputs/flutter-apk/`.',
          'Todo APK é **assinado** com uma chave. A senha dessa chave precisa ser guardada: a próxima versão do app precisa ser assinada com a mesma, senão o celular recusa a atualização.',
        ],
        marcas: ['APK', 'App Bundle', 'assinatura', 'chave'],
      },
      {
        id: 'apps-desconhecidos',
        titulo: 'Instalar apps desconhecidos',
        resumo: 'A licença que o Android pede para arquivo de fora da loja.',
        explicacao: [
          'O Android recusa um APK que não veio da loja até a pessoa **permitir instalar apps desconhecidos** — e a licença é por aplicativo de origem: o chat, o navegador ou o gerenciador de arquivos.',
          'O caminho é: tocar no arquivo, tocar em Configurações na caixa que aparece, ligar a opção, voltar e tocar em Instalar.',
          'É uma proteção de verdade: é por ela que app falso não entra sozinho. Por isso se permite só para a fonte em que se confia, e só na hora.',
        ],
        marcas: ['apps desconhecidos', 'fonte', 'segurança'],
      },
      {
        id: 'testflight',
        titulo: 'O TestFlight',
        resumo: 'Archive, enviar, esperar, convidar.',
        explicacao: [
          'No Xcode, **Product › Archive** gera o arquivo do app, e o Organizer o envia ao **App Store Connect** com **Distribute App › TestFlight & App Store**. Isso pede o Apple Developer Program, pago por ano e assinado por um adulto.',
          'O build enviado fica alguns minutos **em processamento**. Só depois ele pode ser instalado.',
          'A pessoa convidada recebe um e-mail, instala o app **TestFlight**, aceita o convite e toca em Instalar. O TestFlight instala o build pronto mais novo: convidar antes de o novo terminar entrega o antigo.',
        ],
        marcas: ['Archive', 'TestFlight', 'convite', 'processamento'],
      },
    ],
  },
  {
    id: 'versoes',
    topicos: [
      {
        id: 'commits-ao-longo-dos-dias',
        titulo: 'Guardar ao longo dos dias',
        resumo: 'Vinte commits em cinco dias, e por que não num dia só.',
        explicacao: [
          'O requisito 6 pede pelo menos **vinte commits** em pelo menos **cinco dias** diferentes. Não é burocracia: é o registro de que o aplicativo foi construído aos poucos, e não copiado de uma vez.',
          'Cada dia de trabalho termina com o que foi feito guardado. A noite em que se programa e não se commita é a que some quando o computador do clube é formatado.',
          'O `git log` mostra a data de cada commit. É por ela que o examinador conta os dias.',
        ],
        marcas: ['commit', 'git log', 'histórico'],
      },
      {
        id: 'um-assunto-por-commit',
        titulo: 'Um assunto por commit',
        resumo: 'O git add de um arquivo, e não de todos.',
        explicacao: [
          'Um commit guarda **uma** mudança: o texto da tela sem rede, a versão nova, o nome do app embaixo do ícone. Juntar cinco num `git add .` dá um commit só, com uma mensagem que não consegue dizer as cinco.',
          'Separado, o histórico se lê: dá para achar quando a versão subiu e desfazer só aquilo, sem levar o resto junto.',
          'O `git status` lista o que mudou, e o `git diff` seguido do nome do arquivo mostra a linha que saiu e a que entrou. É lendo o diff que se escreve a mensagem.',
        ],
        atencao: 'O git add . chega aos cinco dias, mas não aos vinte commits: as cinco mudanças viram uma só.',
        marcas: ['git add', 'git status', 'git diff'],
      },
      {
        id: 'readme-do-app',
        titulo: 'O README de um aplicativo',
        resumo: 'Como instalar no celular de outra pessoa.',
        explicacao: [
          'O README é a primeira coisa que alguém lê no repositório. O de um aplicativo diz, antes de tudo, como **instalá-lo** — e quem lê não tem o Android Studio nem o Xcode.',
          'No Android, o caminho é o arquivo `.apk`. O celular recusa arquivo de fora da loja até a pessoa **permitir instalar apps desconhecidos**, e esse passo precisa estar escrito: é onde quem recebe trava.',
          'No iPhone, o caminho sem o Xcode é o **TestFlight**: instalar o app TestFlight, aceitar o convite e tocar em Instalar.',
          'Passos numerados, um por linha, deixam alguém seguir sem ligar para quem escreveu.',
        ],
        marcas: ['README', 'instalação', 'APK', 'TestFlight'],
      },
      {
        id: 'permissoes-no-readme',
        titulo: 'Cada permissão, e para que ela serve',
        resumo: 'A lista que o manifesto já tem, com o motivo ao lado.',
        explicacao: [
          'O requisito 7 pede as **permissões** utilizadas com **justificativa**. A lista não se inventa: no Android e no Flutter ela está no manifesto, nas linhas `uses-permission`; no iPhone, a notificação é pedida no código.',
          'Cada uma ganha uma linha que diz para que o app a usa: "Internet: para buscar os feriados na BrasilAPI." Uma permissão listada sem motivo é a que faz alguém desconfiar do aplicativo e negar.',
          'O README fica no repositório como os outros arquivos: escrito, ele também ganha o seu commit.',
        ],
        marcas: ['permissões', 'justificativa', 'manifesto'],
      },
    ],
  },
  {
    id: 'teste',
    topicos: [
      {
        id: 'teste-de-uso',
        titulo: 'O teste de uso',
        resumo: 'Entregar o aplicativo a quem não o fez, e só olhar.',
        explicacao: [
          'Quem fez o aplicativo sabe onde fica cada botão, e por isso não enxerga o que confunde. O **teste de uso** entrega o aplicativo a uma pessoa que não participou do desenvolvimento.',
          'Ela recebe uma **tarefa** — "descubra quando é Tiradentes e anote o que a unidade vai levar" — e nenhuma instrução de onde tocar. Quem fez fica em silêncio, olhando e anotando.',
          'Ajudar no meio estraga o teste. A dificuldade que você resolveu por ela é a que o próximo desbravador vai ter sozinho.',
        ],
        atencao: 'O colega que ajudou a escrever o código e o examinador que aprovou a proposta já sabem demais para testar.',
        marcas: ['teste de uso', 'tarefa', 'sem instruções'],
      },
      {
        id: 'anotar-a-dificuldade',
        titulo: 'Anotar a dificuldade',
        resumo: 'Onde, o que a pessoa tentou, e o que aconteceu.',
        explicacao: [
          'Cada **dificuldade** se anota em três partes: a tela em que ela estava, o que ela tentou fazer, e o que aconteceu — onde ela travou, o que ela não achou.',
          'A culpa nunca é de quem testa. "Ela não viu o botão Salvar" é uma anotação sobre o botão, e não sobre ela.',
          'O requisito pede três dificuldades **diferentes**. A mesma, acontecendo três vezes, é uma dificuldade só — e é a mais importante de consertar.',
        ],
        marcas: ['dificuldade', 'observação'],
      },
      {
        id: 'o-que-mudou',
        titulo: 'O que mudou depois',
        resumo: 'O teste só serve se o aplicativo muda por causa dele.',
        explicacao: [
          'Depois do teste, cada dificuldade vira uma mudança: o botão que ninguém achava sobe para o alto, o aviso sem internet ganha o Tentar de novo.',
          'O requisito 9 pede para **relatar** o que mudou depois do teste. É a prova de que o teste foi usado, e não só feito.',
        ],
        marcas: ['mudança', 'relato'],
      },
      {
        id: 'quinze-minutos',
        titulo: 'Quinze minutos com o aparelho na mão',
        resumo: 'O roteiro, o aparelho físico, e cada peça provocada.',
        explicacao: [
          'A apresentação tem até **quinze minutos**, e o aplicativo funcionando no **aparelho físico** é a maior parte. O emulador e um vídeo gravado parecem o aplicativo, e o requisito pede o aparelho.',
          'Cada peça só aparece se alguém a provoca: fechar o aplicativo de verdade e abrir de novo, ligar o modo avião, pedir a licença, girar no meio de uma anotação.',
          'Sem internet na sala não é desastre: é a hora de mostrar a lista salva. O comportamento sem conexão é uma das peças.',
        ],
        marcas: ['apresentação', 'aparelho físico', 'roteiro'],
      },
    ],
  },
];

const cap = (id: string) => CAPITULOS.find(c => c.id === id)!.topicos;

const modulo = (id: string, n: number, titulo: string, resumo: string, teoria: { titulo: string; resumo: string },
  lab: { titulo: string; resumo: string; licao: LicaoDaCcMb005; verificacoes: string[] }): ModuloDeVereda => ({
  id: `m${n}`,
  titulo,
  resumo,
  licoes: [
    { id: `m${n}-teoria`, tipo: 'teoria', questoes: QUESTOES_DO_PROJETO_MOBILE[`m${n}-teoria`], perguntas: 4, titulo: teoria.titulo, resumo: teoria.resumo, topicos: cap(id) },
    { id: `m${n}-lab`, tipo: 'mobile', titulo: lab.titulo, resumo: lab.resumo, licao: lab.licao, verificacoes: lab.verificacoes },
  ],
});

export const MODULOS_DO_PROJETO_MOBILE: ModuloDeVereda[] = [
  modulo('proposta', 1, 'A proposta', 'O problema, o público, o mapa de telas e as permissões, aprovados antes do código.',
    { titulo: 'Propor antes de programar', resumo: 'Por que aprovar antes, o mapa, as permissões e a plataforma.' },
    { titulo: 'A proposta do aplicativo', resumo: 'Escrever, mandar para o examinador e só então começar.', licao: 'proposta', verificacoes: ['problema-e-publico', 'mapa-de-telas', 'passa-dados', 'permissoes', 'aprovada-antes'] }),
  modulo('telas', 2, 'As telas', 'Quatro telas, o caminho entre elas, e o feriado que passa de uma para a outra.',
    { titulo: 'Telas e passagem de dados', resumo: 'O mapa de telas, levar o que se tocou, e voltar.' },
    { titulo: 'As quatro telas das Saídas', resumo: 'A lista, o feriado, as anotações e o Sobre.', licao: 'telas', verificacoes: ['detalhe-recebe', 'anotacoes', 'sobre'] }),
  modulo('disco', 3, 'Guardar no aparelho', 'O que sobrevive a fechar o app.',
    { titulo: 'Armazenamento local', resumo: 'A memória e o disco, a chave e o valor, e a chave certa.' },
    { titulo: 'As anotações de cada feriado', resumo: 'Guardar, cada feriado com a sua, e apagar.', licao: 'disco', verificacoes: ['sobrevive', 'cada-feriado', 'apagar'] }),
  modulo('api', 4, 'Os dados de fora', 'A lista que vem da BrasilAPI.',
    { titulo: 'Consumir uma API', resumo: 'A fonte externa, a espera e a licença de internet.' },
    { titulo: 'Os feriados da BrasilAPI', resumo: 'Buscar, mostrar que carrega, e apagar a lista escrita à mão.', licao: 'api', verificacoes: ['carregando', 'da-rede'] }),
  modulo('offline', 5, 'Sem internet', 'O que o app faz quando a rede falta.',
    { titulo: 'Comportamento sem conexão', resumo: 'Tratar o erro, tentar de novo e mostrar a lista salva.' },
    { titulo: 'As Saídas no acampamento', resumo: 'Avisar, tentar de novo e mostrar a última lista.', licao: 'offline', verificacoes: ['avisa-sem-rede', 'tenta-de-novo', 'lista-salva'] }),
  modulo('aviso', 6, 'O recurso do aparelho', 'A notificação, e a licença para ela.',
    { titulo: 'Recursos do aparelho e permissões', resumo: 'Pedir na hora certa, quem nega, e o que a notificação precisa.' },
    { titulo: 'O aviso do feriado', resumo: 'Pedir licença no toque, aceitar o não, e avisar.', licao: 'aviso', verificacoes: ['pede-na-hora', 'negar', 'permitir'] }),
  modulo('adaptar', 7, 'Telas de todo tamanho', 'O celular em pé, deitado, e o tablet.',
    { titulo: 'Interface que se adapta', resumo: 'Largura, girar sem perder nada, e o painel com outro feriado.' },
    { titulo: 'As Saídas no tablet', resumo: 'Duas colunas, girar com a anotação no meio, e trocar de feriado.', licao: 'adaptar', verificacoes: ['duas-colunas-no-tablet', 'deitado', 'troca-o-feriado'] }),
  modulo('instalavel', 8, 'O instalável', 'O arquivo que se instala no celular de outra pessoa, sem a IDE.',
    { titulo: 'Gerar e instalar fora da IDE', resumo: 'O APK, o App Bundle, os apps desconhecidos e o TestFlight.' },
    { titulo: 'As Saídas no celular da Ana', resumo: 'Gerar o arquivo de agora, mandar o que abre, e ver o app certo abrir.', licao: 'instalavel', verificacoes: TAREFAS_DO_INSTALAVEL }),
  modulo('versoes', 9, 'Versões e README', 'Vinte commits em cinco dias, e o README que instala o app.',
    { titulo: 'Versionar e documentar', resumo: 'Um assunto por commit, a instalação e as permissões.' },
    { titulo: 'O repositório das Saídas', resumo: 'Guardar as cinco mudanças, uma por commit, e escrever o README.', licao: 'versoes', verificacoes: TAREFAS_DAS_VERSOES }),
  modulo('teste', 10, 'O teste e a apresentação', 'Alguém de fora usando o aplicativo, e quinze minutos com o aparelho na mão.',
    { titulo: 'Teste de uso e apresentação', resumo: 'Quem testa, o que anotar, o que mudar, e o roteiro.' },
    { titulo: 'O teste das Saídas', resumo: 'Três dificuldades, o que mudou, e o roteiro da apresentação.', licao: 'teste', verificacoes: ['quem-testa', 'tres-dificuldades', 'o-que-mudou', 'cabe-em-quinze', 'aparelho-fisico'] }),
];
