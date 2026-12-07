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

const CAPITULOS: { id: string; topicos: TopicoDeVereda[] }[] = [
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
];
