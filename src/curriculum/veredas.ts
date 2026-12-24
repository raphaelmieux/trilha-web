import { MODULOS_DE_HTML } from './sintaxeHtml';
import { MODULOS_DE_CSS } from './folhaDeEstilo';
import { MODULOS_DE_JAVASCRIPT } from './javascript';
import { MODULOS_DE_NODE } from './node';
import { MODULOS_DE_CSHARP } from './csharp';
import { MODULOS_DE_JAVA } from './java';
import { MODULOS_DE_C } from './c';
import { MODULOS_DE_CPP } from './cpp';
import { MODULOS_DE_GO } from './go';
import { MODULOS_DE_RUST } from './rust';
import { MODULOS_DE_BASH } from './bash';
import { MODULOS_DE_DOCKER } from './docker';
import { MODULOS_DA_IMPLANTACAO } from './implantacao';
import { MODULOS_DE_PANDAS } from './pandas';
import { MODULOS_DE_R } from './linguagemR';
import { MODULOS_DE_DART } from './dart';
import { MODULOS_DE_FLUTTER } from './flutter';
import { MODULOS_DE_KOTLIN } from './kotlin';
import { MODULOS_DE_SWIFT } from './swift';
import { MODULOS_DO_PROJETO_MOBILE } from './projetoMobile';
import { MODULOS_DO_PROJETO_DE_SERVIDOR } from './projetoDeServidor';
import { MODULOS_DO_PROJETO_DE_SISTEMA } from './projetoDeSistema';
import { MODULOS_DE_DOM } from './dom';
import { MODULOS_DE_TYPESCRIPT } from './typescript';
import { MODULOS_DE_REACT } from './react';
import { MODULOS_DO_PROJETO_DE_INTERFACE } from './projetoDeInterface';
import { MODULOS_DE_BLOCOS } from './logicaComBlocos';
import { MODULOS_DE_PYTHON } from './sintaxeDePython';
import { MODULOS_DE_TERMINAL } from './terminalEGit';
import { MODULOS_DO_PROJETO_DE_PROGRAMA } from './projetoDePrograma';
import type { ComputadorDoTerminal } from '../labs/computadores';
import { MODULOS_DE_PYTHON_AVANCADO } from './pythonAvancado';
import { MODULOS_DE_SQL } from './sqlDoClube';
import { MODULOS_DE_ARQUIVOS } from './arquivosEArmazenamento';
import { MODULOS_DO_EDITOR } from './editorDeTexto';
import { MODULOS_DE_PLANILHA } from './planilhas';
import { MODULOS_DE_DOCUMENTOS_PORTATEIS } from './documentosPortateis';
import { MODULOS_DE_CONTAS_E_SEGURANCA } from './contasESeguranca';
import { MODULOS_DO_COMPARTILHADO } from './trabalhoCompartilhado';
import { MODULOS_DA_COMUNICACAO } from './comunicacaoEAgenda';
import { MODULOS_DE_DADOS } from './dadosEFormularios';
import { MODULOS_DA_ANALISE } from './analiseDeDados';
import { MODULOS_DA_ESTATISTICA } from './analiseEstatistica';
import { MODULOS_DAS_APRESENTACOES } from './apresentacoes';
import { MODULOS_DO_PROJETO } from './projetoDocumental';
import { MODULOS_DO_PROJETO_DE_DADOS } from './projetoDeDados';
import { MODULOS_DOS_FUNDAMENTOS } from './fundamentosVisuais';
import { MODULOS_DO_DESENHO_VETORIAL } from './desenhoVetorial';
import { MODULOS_DA_IMAGEM_DIGITAL } from './imagemDigital';
import { MODULOS_DA_IDENTIDADE_VISUAL } from './identidadeVisual';
import { MODULOS_DA_DIAGRAMACAO } from './diagramacaoEImpressao';
import { MODULOS_DO_PROJETO_DE_DESIGN } from './projetoDeDesign';
import type { Question } from '../types';
import type { FalhaPlantada } from '../labs/falhasDePython';
import type { ArquivoDoProjetoPython } from '../labs/projetoDePython';
import type { BancoNaPasta } from '../labs/pythonWorker';
import type { BancoEsperado, RegistroEsperado } from '../lib/pythonValidator';

/*
 * As veredas.
 *
 * ── O que é uma vereda ───────────────────────────────────────────────────
 * Vereda é o caminho estreito que sai da trilha principal. Aqui é o percurso
 * curto que nasce de uma trilha completa e passa a valer sozinho: a sintaxe
 * do HTML saiu da AP035 porque quem escreve HTML precisa dela, tenha ou não
 * feito a especialidade de Internet — presa ali, só quem estivesse naquela
 * trilha a encontraria.
 *
 * Chamava-se "mini-trilha", que dizia o tamanho e não dizia o que a coisa é.
 *
 * ── Tem a forma de uma trilha, e não o peso dela ─────────────────────────
 * Módulos, cada um com uma lição de teoria e um laboratório a vencer, e
 * progresso à vista — porque é assim que o desbravador já sabe percorrer uma
 * coisa nesta plataforma, e inventar uma segunda gramática de percurso só
 * para o material curto seria pedir que ele aprendesse duas.
 *
 * O que não tem é peso de especialidade: não há requisito oficial, não há
 * nota, e nada disto entra no percentual de trilha nenhuma. É bônus — rende
 * insígnia e uma seção própria no relatório.
 *
 * ── Por que não vira uma Specialty ───────────────────────────────────────
 * Uma `Specialty` precisa de linha em `specialties`, `modules`, `lessons` e
 * `requirements` para que o progresso seja gravado, e a partir daí ela entra
 * no percentual, na família do painel, no XP e nas insígnias de trilha. Seria
 * o contrário de bônus. O progresso da vereda sai de eventos de atividade,
 * que é onde as insígnias já procuram tudo, e nenhuma tabela nova é criada.
 *
 * ── Para acrescentar a próxima ───────────────────────────────────────────
 * Escreva os módulos num arquivo como `sintaxeHtml.ts`, acrescente a entrada
 * em VEREDAS com o próximo código VD, e semeie a linha da insígnia numa
 * migration nova — `vereda_<id>`. `insignias.test.ts` cobra.
 */

/* A tela de um passo mora em `types`, porque a lição de trilha também a
   mostra; o nome continua respondendo daqui para quem já o importava. */
import type { TelaDoExemplo } from '../types';
export type { TelaDoExemplo };

export interface TopicoDeVereda {
  id: string;
  titulo: string;
  /** Uma frase: o que se aprende aqui. Aparece na lista de tópicos. */
  resumo: string;
  /** Dois ou três parágrafos curtos. Frase curta, exemplo do dia a dia. */
  explicacao: string[];
  /**
   * O exemplo. Roda de verdade no quadro do resultado, quando a vereda mostra um.
   *
   * Ausente, o tópico não tem exemplo — e é o caso da maior parte das veredas
   * que não escrevem código. Lá o exemplo era um quadro de texto puro desenhado
   * à mão (uma tabela de "com estilo / sem estilo", uma seta entre duas
   * palavras) que repetia a explicação em outro formato e não mostrava operação
   * nenhuma: quem o lia não via nada que o parágrafo de cima já não tivesse
   * dito. O que mostra uma operação de programa são as `telas`; o que só
   * resumia, saiu.
   */
  exemplo?: string;
  /**
   * A operação mostrada no programa, uma tela por passo.
   *
   * Cada imagem é a janela do próprio laboratório — o Word, o Excel, o
   * Explorador que o desbravador vai operar logo depois —, fotografada pela
   * página de bastidor (`exemplos.html`) seguindo um roteiro em
   * `src/exemplos/roteiros.ts`. Não é captura de programa comercial: a licença
   * do repositório não comporta arte de terceiros, e a tela que importa é a que
   * a pessoa vai encontrar no laboratório, com os mesmos botões nos mesmos
   * lugares. E o documento fotografado nunca é o do exercício: mostrar o gesto
   * no arquivo da lição seria entregar o gabarito.
   *
   * `telasDasLicoes.test.ts` cobra que toda imagem exista, que nenhuma sobre, e
   * que o roteiro produza exatamente as telas que o tópico declara.
   */
  telas?: TelaDoExemplo[];
  /**
   * O que o exemplo é, e portanto como ele se desenha.
   *
   * Ausente, `'html'` — como a vereda nasceu. Não se adivinha pelo conteúdo: o
   * que erraria são justamente os casos mistos, um exemplo de CSS que mostra o
   * `<link>` do HTML, um de blocos que compara texto e blocos na mesma caixa.
   * Quem escreveu a lição sabe o que está mostrando.
   *
   * `'blocos'` desenha a pilha do Scratch, com a cor da categoria; `'texto'` é
   * um algoritmo ou uma tabela, e não tem resultado nenhum a mostrar.
   */
  exemploComo?: 'html' | 'css' | 'blocos' | 'texto' | 'python' | 'sql' | 'javascript' | 'dom' | 'typescript' | 'react' | 'dart' | 'flutter' | 'kotlin' | 'android' | 'swift' | 'swiftui' | 'servidor' | 'csharp' | 'aspnet' | 'xunit' | 'java' | 'maven' | 'pandas' | 'r' | 'c' | 'cpp' | 'go' | 'rust' | 'bash' | 'docker';
  /**
   * Só para `'flutter'` e `'android'`: os textos que o aplicativo do exemplo mostra na tela
   * nos três primeiros segundos — ao abrir, ou depois de a resposta chegar. O exemplo roda no celular ao lado do código, e
   * `exemplosDeFlutter.test.ts` confere que a tela mostra isso — a lição não
   * pode descrever uma tela que o código não desenha.
   */
  exemploTela?: string[];
  /**
   * Só para `'css'` e `'dom'`: a marcação a que a folha ou o script se aplica.
   *
   * Sem ela não há resultado — uma regra de CSS sozinha não pinta nada, e era
   * essa a razão de o quadro do navegador mostrar a regra escrita em vez do
   * efeito dela.
   */
  exemploMarcacao?: string;
  /**
   * Só para `'css'`: as larguras de tela em que desenhar o mesmo exemplo.
   *
   * Um quadro só mostra um estado, e há assunto em que o estado único ensina o
   * contrário do que a lição diz: consulta de mídia num quadro de largura fixa
   * parece uma regra que vale sempre. Aqui o mesmo CSS e a mesma marcação são
   * desenhados em duas telas, e o que muda entre elas **é** a lição.
   *
   * As larguras precisam cair dos dois lados do limiar da consulta — duas do
   * mesmo lado desenham o mesmo quadro duas vezes, em silêncio.
   * `exemplosDaTeoria.test.ts` cobra.
   */
  exemploLarguras?: number[];
  /**
   * Só para `'python'`, `'javascript'` e `'dom'`: o que o programa escreve ao
   * rodar — no `'dom'`, o que o console do navegador mostra.
   *
   * Em CSS o resultado é uma página, e o quadro a desenha. Em Python o
   * resultado é o que sai no painel de saída — e é ele que a pessoa vai
   * comparar com o próprio programa depois. Escrever à mão erra em silêncio,
   * então `exemplosDePython.test.ts` roda cada exemplo no Python de verdade e
   * confere linha por linha.
   */
  exemploSaida?: string;
  /**
   * Só para `'servidor'` e `'aspnet'` — e para `'maven'`, onde são os comandos do terminal, e `'go'`, onde são os comandos e os pedidos ao serviço de pé —: os pedidos que o cliente de testes manda ao exemplo,
   * um por linha — o método, o caminho e o corpo em JSON quando houver
   * (`POST /lanches {"nome":"Pipoca"}`). A transcrição do que volta mora em
   * `exemploSaida`, e `exemplosDeServidor.test.ts` a confere no simulado e no
   * Express de verdade.
   */
  exemploPedidos?: string[];
  /**
   * Só para `'maven'`: qual dos dois arquivos do projeto o exemplo é. O outro é
   * o da cantina, de `exemploDeJava.ts`, e os comandos do terminal moram em
   * `exemploPedidos`, um por linha.
   */
  exemploArquivo?: 'pom.xml' | 'App.java' | 'Dockerfile' | '.dockerignore' | 'compose.yaml';
  /**
   * Só para `'c'` e `'cpp'`: o exemplo roda pelo `valgrind --leak-check=full`, e o
   * terminal mostra o relatório de memória — é como os tópicos de memória
   * mostram o que o programa fez com ela, que a saída sozinha não diz.
   */
  exemploValgrind?: boolean;
  /** Só para `'python'`, `'dart'`, `'kotlin'`, `'csharp'`, `'java'`, `'c'` e `'cpp'`: as linhas que o `input()`, o `readLineSync()`, o `readlnOrNull()`, o `Console.ReadLine()`, o `Scanner` ou o `std::cin` do exemplo vão ler. */
  exemploEntrada?: string[];
  /** O engano que este tópico costuma produzir. Aparece em destaque. */
  atencao?: string;
  /** As marcas que o tópico cobre — é por aqui que se procura. */
  marcas: string[];
}

/**
 * Uma lição da vereda: ou se lê, ou se faz.
 *
 * São os dois tipos que uma trilha tem, e por isso são os dois que a vereda
 * tem. Teoria sem laboratório é leitura; laboratório sem teoria é adivinhação.
 */
export type LicaoDeVereda =
  | {
    id: string;
    tipo: 'teoria';
    titulo: string;
    resumo: string;
    topicos: TopicoDeVereda[];
    /**
     * As questões que fecham a lição.
     *
     * Lição de teoria da plataforma não se conclui sem responder, e não havia
     * razão para a vereda ser a exceção: abrir os tópicos media rolagem, e não
     * entendimento.
     */
    questoes: Question[];
    /* Quantas do reservatório acima a tentativa sorteia. Sem isto, pergunta
       todas — como sempre foi, e como continua sendo enquanto a lição não
       ganha as extras. */
    perguntas?: number;
  }
  | {
    id: string;
    tipo: 'laboratorio';
    titulo: string;
    resumo: string;
    /** De onde a pessoa parte. Abre reprovando em tudo, como todo modelo aqui. */
    modelo: string;
    /** Os ids de verificação que este laboratório cobra, no validador da linguagem. */
    verificacoes: string[];
    /** O nome do arquivo e o da pasta, na lateral do editor. */
    arquivo: string;
    projeto: string;
    /**
     * A linguagem do arquivo. Ausente, `'html'` — como a vereda nasceu.
     *
     * O que muda com ela é o validador e a prévia. CSS não se vê sozinho: uma
     * folha de estilo sem página é texto, e o resultado só existe quando ela
     * encontra a marcação.
     */
    linguagem?: 'html' | 'css' | 'blocos' | 'python' | 'scratch' | 'javascript' | 'dart';
    /**
     * Só para `'blocos'`: o projeto de onde a pessoa parte.
     *
     * A vereda de lógica não escreve texto — ela monta uma árvore —, então o
     * modelo dela não é uma string. `modelo` continua existindo por causa do
     * tipo, e não é lido neste caminho. O nome é `projetoDeBlocos` e não
     * `projeto` porque `projeto` já é a pasta que o editor de código mostra na
     * lateral, e dois campos com o mesmo nome e significados diferentes é o
     * tipo de coisa que ninguém percebe até ler o arquivo errado.
     */
    projetoDeBlocos?: import('../labs/blocos').Projeto;
    /**
     * Só para `'css'`: a página a que a folha se aplica.
     *
     * Fixa e só de leitura, e é assim que se trabalha CSS na vida — a
     * marcação vem dada, e o que se escreve é o estilo. Ela fica visível na
     * lateral do editor, porque sem ler o `class=` e o `id=` não há como
     * escrever seletor que acerte alguém.
     */
    marcacao?: string;
    /**
     * Só para `'python'`: as linhas que `input()` vai consumir.
     *
     * `input()` é síncrono e um worker não consegue esperar digitação na página
     * sem SharedArrayBuffer, que exige cabeçalhos que o GitHub Pages não deixa
     * definir. Então a entrada é decidida antes de executar — que é como todo
     * juiz de código online funciona, e como se testa um programa de verdade.
     *
     * A lição dá o valor inicial do campo; a pessoa pode mudá-lo.
     */
    /**
     * Só para `'scratch'`: o projeto de onde a pessoa parte, em sb3.
     *
     * É o mesmo formato que o Scratch salva e abre, então o modelo pode ser
     * feito no próprio Scratch e colado aqui. `vm.loadProject` o semeia, e
     * `vm.toJSON` devolve o que a pessoa montou para o validador ler — as duas
     * pontas de que o laboratório precisa.
     */
    projetoDeScratch?: string;
    entradaPadrao?: string[];
    /**
     * Só para `'python'`: a saída que o programa deve produzir.
     *
     * Usada pela verificação `saidaEsperada`, que é o que dá dente ao
     * laboratório de consertar programa quebrado: sem ela, "roda sem erro"
     * aprovaria um programa que roda e responde errado.
     */
    saidaEsperada?: string;
    /**
     * Só para `'python'`: o que mais existe na pasta do programa.
     *
     * Dois usos, e a mesma peça. O requisito 5 pede ler um arquivo, um CSV e um
     * JSON — e quem lê precisa de algo gravado para ler; mandar a pessoa gravar
     * primeiro para ler depois mediria gravar duas vezes, e o que existe na
     * vida é o arquivo que a secretaria do clube já exportou. O requisito 8
     * pede duas fontes, e o `import` entre elas só acha a segunda se ela
     * existir em disco.
     *
     * `editavel` separa os dois: o dado chega só de leitura na lateral, como a
     * `marcacao` faz no CSS; o segundo arquivo-fonte chega editável, porque
     * escrevê-lo é o exercício.
     */
    arquivosDoProjeto?: ArquivoDoProjetoPython[];
    /**
     * Só para `'python'`: as falhas plantadas no modelo, para classificar.
     *
     * Elas ficam no currículo, e não no validador, porque são conteúdo: cada
     * laboratório de consertar tem as suas. O sintoma é escrito como quem vê a
     * tela veria — dizer a linha e a correção seria pôr o gabarito na lição, e
     * o painel abriria resolvido.
     */
    falhas?: FalhaPlantada[];
    /**
     * Só para `'python'`: o banco que mora na pasta do programa.
     *
     * O requisito 7 da CC005 pede um programa conectado a um banco, e quem se
     * conecta precisa de um arquivo para abrir. Ele é gravado a partir da
     * semente antes de cada execução, como o resto da pasta, e lido de volta
     * depois por uma conexão nova — é essa leitura que diz se a inserção ficou.
     */
    banco?: BancoNaPasta;
    /** Só para o laboratório com banco: o registro que tem de ficar gravado. */
    registroEsperado?: RegistroEsperado;
    /** Só para o laboratório com banco: o que a saída tem de trazer — os nomes da consulta, ou os avisos de erro combinados. */
    saidaContem?: string[];
    /** Só para o laboratório com banco: como as tabelas têm de ficar no fim. */
    bancoEsperado?: BancoEsperado[];
    /**
     * Só para `'python'`: o passo a passo desta lição, por verificação.
     *
     * O geral de `passosDePython.ts` serve a quem fez a CC002 e fala de menus e
     * de banco de dados; a AP052 chega com gente que nunca escreveu um `try`.
     * O que a lição traz aqui vale no lugar do geral, e só para aquela
     * verificação.
     */
    passos?: Partial<Record<string, string[]>>;
    /**
     * Só para `'javascript'`: o arquivo JSON que o programa deixa gravado.
     *
     * O requisito 6 da CC-FE003 pede ler **e gravar**, e gravar só se confere
     * olhando a pasta depois — o programa que monta o objeto e o imprime na
     * tela fez metade, e o arquivo continua como estava.
     */
    jsonEsperado?: import('../lib/javascriptValidator').JsonEsperado;
  }
  | {
    /*
      O computador simulado, e por que ele é um quarto tipo.

      O requisito 4 da CC002 pede *demonstrar*: instalar o Python e executar um
      programa a partir de arquivo. Isso tem verificação e tem modelo que não
      pode abrir resolvido — até aí é laboratório. O que não tem é `modelo`
      string nem `linguagem`: não há arquivo para validar, e o que se confere é
      o estado de um computador. Enfiá-lo em `laboratorio` obrigaria a inventar
      um `modelo: ''` e uma linguagem falsa, e a trava dos modelos passaria a
      conferir uma string vazia com o validador de HTML — verde sem ter olhado
      nada, que é a forma que o defeito silencioso toma aqui.

      O ponto de partida não vem do currículo: é sempre o mesmo computador, sem
      nada baixado e sem nada instalado, e ele mora em `estadoInicial()`. Um
      currículo que pudesse descrever o computador poderia descrevê-lo já com o
      Python instalado, que é justamente o laboratório que abre resolvido.

      Para o progresso conta como lição de fazer: grava `vereda_laboratorio`.
    */
    id: string;
    tipo: 'ambiente';
    titulo: string;
    resumo: string;
    /** Os ids de verificação, no validador do ambiente. */
    verificacoes: string[];
  }
  | {
    /*
      O terminal, e por que ele é mais um tipo.

      A CC003 não escreve um arquivo para um validador ler: ela digita comandos
      e o que se confere é o **estado do computador** depois deles — onde a
      pessoa está, o que existe em disco, o que ficou no histórico do
      repositório. Não há linguagem para realçar nem modelo para abrir.

      É a mesma conta que fez `ambiente` virar um tipo próprio, e ela está
      escrita lá: enfiá-lo em `laboratorio` obrigaria a inventar um `modelo: ''`
      e uma linguagem falsa, e a trava dos modelos passaria a conferir uma
      string vazia com o validador de HTML — verde sem ter olhado nada.

      O disco de partida não vem do currículo: é sempre o mesmo computador, e
      ele mora em `maquinaInicial()`. Um currículo que pudesse descrever o disco
      poderia descrevê-lo com o repositório já iniciado, que é justamente o
      laboratório que abre resolvido.

      Para o progresso conta como lição de fazer: grava `vereda_laboratorio`.
    */
    id: string;
    tipo: 'terminal';
    titulo: string;
    resumo: string;
    /*
      Qual computador, e não o que há nele. A CC006 versiona o projeto que a
      própria vereda escreveu, e esse disco não é o do clube: tem histórico de
      onze commits em três dias. O nome escolhe numa tabela do laboratório —
      a mesma razão de `maquinaInicial()` não vir do currículo continua de pé.
    */
    computador?: ComputadorDoTerminal;
    /** Os ids de verificação, no validador do terminal. */
    verificacoes: string[];
  }
  | {
    /*
      O Explorador de Arquivos, e por que ele é mais um tipo.

      Vale a conta já escrita em `ambiente` e em `terminal`: não há `modelo`
      string nem linguagem. O que se confere é o **disco** depois dos gestos —
      que pastas existem, o que está dentro delas, o que foi para a Lixeira e
      voltou, o que chegou inteiro no pen drive. Enfiá-lo em `laboratorio`
      obrigaria a inventar um `modelo: ''` e uma linguagem falsa, e a trava dos
      modelos passaria a conferir uma string vazia com o validador de HTML —
      verde sem ter olhado nada.

      O disco de partida não vem do currículo: é sempre o mesmo computador do
      clube, e ele mora em `discoDoClube()`. Um currículo que pudesse descrever
      o disco poderia descrevê-lo com a hierarquia já montada e o pacote já
      feito, que é justamente o laboratório que abre resolvido.

      Para o progresso conta como lição de fazer: grava `vereda_laboratorio`.
    */
    id: string;
    tipo: 'explorador';
    titulo: string;
    resumo: string;
    /** Os ids de verificação, no validador do Explorador. */
    verificacoes: string[];
  }
  | {
    /*
      O editor de texto, e por que ele é mais um tipo.

      Vale a conta já escrita em `ambiente`, em `terminal` e em `explorador`:
      não há `modelo` string nem linguagem. O que se confere é o **documento**
      depois dos gestos — que estilo cada parágrafo carrega, se sobrou
      formatação direta por cima, o que a definição de um estilo passou a dizer,
      e se o sumário está em dia com os títulos. Enfiá-lo em `laboratorio`
      obrigaria a inventar um `modelo: ''` e uma linguagem falsa, e a trava dos
      modelos passaria a conferir uma string vazia com o validador de HTML —
      verde sem ter olhado nada.

      O documento de partida não vem do currículo: é sempre o mesmo relatório
      mal formatado, e ele mora em `OFICIO_INICIAL`. Um currículo que pudesse
      descrever o documento poderia descrevê-lo com os estilos já aplicados,
      que é justamente o laboratório que abre resolvido.

      Para o progresso conta como lição de fazer: grava `vereda_laboratorio`.
    */
    id: string;
    tipo: 'word';
    titulo: string;
    resumo: string;
    /**
     * De qual documento a lição parte, e com qual lista de metas.
     *
     * O tipo sozinho não basta: dois módulos da CC-ES002 abrem o Word e partem
     * de documentos diferentes — um relatório formatado à mão e uma circular
     * com Enter usado como régua. Sem este campo, `tipo: 'word'` implicaria
     * **um** documento, e o segundo laboratório abriria o do primeiro.
     *
     * É ele também que diz à trava de "abre sem nada consertado" qual par
     * documento/metas conferir: sem ele ela olharia sempre para o mesmo, e a
     * lição nova escaparia da conferência sem nada acusar.
     */
    documento: 'oficio' | 'circular' | 'relatorio' | 'anual' | 'revisao' | 'entrega';
    /** Os ids das metas, na lista do documento acima. */
    verificacoes: string[];
  }
  | {
    /*
      A planilha, e por que ela é mais um tipo.

      Vale a conta já escrita em `ambiente`, em `terminal`, em `explorador` e
      em `word`: não há `modelo` string nem linguagem. O que se confere é a
      **pasta de trabalho** depois dos gestos — que fórmula foi escrita em que
      célula, o que a regra de formatação condicional acendeu, se a linha
      inteira viajou junto na ordenação, se o total se refaz quando um dado
      muda. Enfiá-la em `laboratorio` obrigaria a inventar um `modelo: ''` e
      uma linguagem falsa, e a trava dos modelos passaria a conferir uma string
      vazia com o validador de HTML — verde sem ter olhado nada.

      Para o progresso conta como lição de fazer: grava `vereda_laboratorio`.
    */
    id: string;
    tipo: 'planilha';
    titulo: string;
    resumo: string;
    /**
     * De que estado da pasta de trabalho a lição parte, e com qual lista de
     * metas.
     *
     * O tipo sozinho não basta, pela mesma razão do `documento` da CC-ES002:
     * as sete lições abrem a mesma pasta e partem de estados diferentes dela —
     * o módulo 1 recebe a aba de inscrições bagunçada e o módulo 2 recebe a
     * mesma aba já arrumada. Sem este campo, `tipo: 'planilha'` implicaria
     * **uma** planilha, e a segunda lição abriria a do primeiro.
     */
    caderno: import('../labs/cadernosDaCcEs003').CadernoDaLicao;
    /** Os ids das metas, na lista daquele caderno. */
    verificacoes: string[];
  }
  | {
    /*
      O leitor de PDF, e por que ele é mais um tipo.

      Vale a conta já escrita em `ambiente`, em `terminal`, em `explorador`, em
      `word` e em `planilha`: não há `modelo` string nem linguagem. O que se
      confere é a **pasta do clube** depois dos gestos — que PDFs existem, se o
      texto foi reconhecido antes ou depois de reduzir, que campos do formulário
      foram preenchidos, o que a assinatura respondeu. Enfiá-lo em `laboratorio`
      obrigaria a inventar um `modelo: ''` e uma linguagem falsa, e a trava dos
      modelos passaria a conferir uma string vazia com o validador de HTML —
      verde sem ter olhado nada.

      Para o progresso conta como lição de fazer: grava `vereda_laboratorio`.
    */
    id: string;
    tipo: 'pdf';
    titulo: string;
    resumo: string;
    /**
     * De que estado da pasta do clube a lição parte, e com qual lista de metas.
     *
     * O tipo sozinho não basta, pela mesma razão do `documento` da CC-ES002 e
     * do `caderno` da CC-ES003: as sete lições abrem a mesma pasta e partem de
     * estados diferentes dela — o módulo 2 recebe os três PDFs que o módulo 1
     * gerou. Sem este campo, `tipo: 'pdf'` implicaria **uma** pasta, e a
     * segunda lição abriria a do módulo 1.
     */
    pasta: import('../labs/metasDaCcEs004').LicaoDaCcEs004;
    /** Os ids das metas, na lista daquela pasta. */
    verificacoes: string[];
  }
  | {
    /*
      As contas e a segurança, e por que elas são mais um tipo.

      A CC-ES005 é a primeira vereda com **três** programas em vez de um: o
      cofre de senhas, a página de configurações da conta e o correio. Um tipo
      por programa daria três tipos quase iguais, e o que muda entre eles não é
      o que a lição é — é em qual janela ela acontece, e isso já está escrito
      em `LICOES_DA_CC_ES005`.

      Então o campo é `licao`, e é ele que diz as duas coisas de uma vez: de
      que estado se parte e qual programa abre. O componente faz um `switch`
      exaustivo sobre o programa, com `never` no `default` — a nona lição não
      compila até dizer em qual dos três ela acontece.

      Para o progresso conta como lição de fazer: grava `vereda_laboratorio`.
    */
    id: string;
    tipo: 'contas';
    titulo: string;
    resumo: string;
    /** Qual das oito lições é esta. Dela saem o programa, o estado e as metas. */
    licao: import('../labs/metasDaCcEs005').LicaoDaCcEs005;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      O trabalho compartilhado, e por que ele é um tipo e não dois.

      A CC-ES006 abre **um** programa — o serviço de nuvem —, e a lista de
      arquivos e o editor de documento são duas telas dele, do jeito que a
      tela inicial e o documento são duas telas do leitor de PDF. Dois tipos
      diriam que são dois programas, e a lição passaria a ter de escolher
      entre eles: só que quase toda uma começa numa tela e termina na outra.

      O campo é `licao` pela razão escrita em `contas`: é ele que diz de que
      estado se parte e qual arquivo abre, e um `Record` sobre a união faz a
      décima não compilar até alguém responder as duas coisas.

      Para o progresso conta como lição de fazer: grava `vereda_laboratorio`.
    */
    id: string;
    tipo: 'nuvem';
    titulo: string;
    resumo: string;
    /** Qual das nove lições é esta. Dela saem o estado inicial e as metas. */
    licao: import('../labs/metasDaCcEs006').LicaoDaCcEs006;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      A comunicação e a agenda, e por que ela é um tipo só para três programas.

      A CC-ES007 abre **três** — o correio, o calendário e a sala de reunião —,
      e mesmo assim o campo é um: o que muda entre as lições não é o que elas
      **são**, é em qual janela abrem, e isso já está escrito em
      `LICOES_DA_CC_ES007`. Três tipos quase iguais em `veredas.ts` seriam três
      formas para a mesma coisa, e todo leitor teria de lembrar qual veio.

      É a decisão de `contas`, da CC-ES005, e pelo motivo escrito lá: um
      `Record` sobre a união faz a décima terceira não compilar até alguém
      dizer de que estado ela parte e qual programa ela abre.

      Para o progresso conta como lição de fazer: grava `vereda_laboratorio`.
    */
    id: string;
    tipo: 'comunicacao';
    titulo: string;
    resumo: string;
    /** Qual das doze lições é esta. Dela saem o estado inicial e as metas. */
    licao: import('../labs/metasDaCcEs007').LicaoDaCcEs007;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      A CC-ES008, que abre quatro telas e começa em uma delas.

      Construtor de formulários, planilha, editor de texto simples e a tela da
      plataforma do módulo 8. `licao` diz de que estado se parte **e** em qual
      delas a lição começa — que não é a mesma coisa que onde ela termina: o
      módulo 6 começa na planilha, exporta o CSV e acaba no editor. Um `tipo`
      por tela daria quatro variantes quase iguais aqui, e o que muda entre
      elas não é o que a lição é.
    */
    id: string;
    tipo: 'dados';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcEs008').LicaoDaCcEs008;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      A CC-ES009, que abre a planilha e a tela da plataforma.

      Sete das dez lições acontecem na mesma pasta de trabalho — a base numa
      aba, os cálculos na outra — e três não acontecem em programa nenhum:
      classificar uma variável, escrever a conclusão e responder ao examinador
      não são gestos que o Excel tenha, e inventá-los dentro da janela seria
      pôr coisa nossa dentro do programa imitado.

      `licao` diz de que estado da pasta se parte **e** em qual das duas telas
      a lição abre, que é o campo `licao` da CC-ES005 e da CC-ES006 pelo motivo
      escrito nas duas: um `tipo` por tela daria duas variantes quase iguais, e
      o que muda entre elas não é o que a lição **é**.
    */
    id: string;
    tipo: 'analise';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcEs009').LicaoDaCcEs009;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      A CC-ES010, que abre a mesma planilha e o mesmo caderno.

      Sete das dez lições acontecem na pasta de trabalho; três não acontecem
      em programa nenhum — classificar uma coleta, embaralhar quem é de qual
      unidade e declarar um grau de confiança. A do embaralho tem uma razão a
      mais: fazê-lo numa planilha é ordenar **só** a coluna da chave, que é o
      gesto que a CC-ES003 existe para proibir. A lição teria de ensinar o
      errado para mostrar o certo.

      É um `tipo` próprio e não um `licao` a mais dentro de `'analise'`: as
      duas veredas são vizinhas e compartilham as peças — a janela do Excel, o
      caderno, o motor de fórmula —, mas as metas, o contexto e o registro de
      lições são outros. Uma união dos dois obrigaria cada leitor a lembrar de
      qual vereda aquela lição é.
    */
    id: string;
    tipo: 'estatistica';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcEs010').LicaoDaCcEs010;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      A CC-ES011, que abre o PowerPoint — e, numa lição, a planilha ao lado.

      Dez lições, uma apresentação. `licao` diz de que estado dela se parte, que
      é o campo `documento` da CC-ES002 e o `caderno` da CC-ES003: quem abre o
      módulo 6 reencontra os slides que o módulo 2 arrumou.

      Três lições abrem também o caderno da plataforma — classificar os três
      erros, justificar cada corte e escrever a abertura da fala não são gestos
      que o PowerPoint tenha, e inventá-los dentro da faixa seria pôr coisa
      nossa dentro do programa imitado. É a decisão do caderno da CC-ES009.
    */
    id: string;
    tipo: 'apresentacao';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcEs011').LicaoDaCcEs011;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      O conjunto documental da CC-ES012, e por que ele é um tipo e não seis.

      Ela é a única vereda que abre **seis** programas: o Word, o Excel, o
      construtor de formulários, o PowerPoint, o leitor de PDF e a nuvem. Um
      tipo por programa daria seis variantes quase iguais aqui, e o que muda
      entre elas não é o que a lição **é** — é em qual janela ela abre, e isso
      já está escrito em `LICOES_DA_CC_ES012`. É a decisão do `licao` da
      CC-ES005, que foi a primeira vereda com três programas.

      Dez lições, um conjunto. `licao` diz de que estado dele se parte, que é o
      campo `documento` da CC-ES002 e o `caderno` da CC-ES003: quem abre o
      módulo 6 reencontra a planilha que o módulo 5 passou a alimentar.
    */
    id: string;
    tipo: 'projeto';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcEs012').LicaoDaCcEs012;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      O projeto de dados da CC-ES013, e por que ele não é o `projeto` da
      CC-ES012.

      As duas são veredas de integração, e as duas partem de uma proposta
      aprovada; o que elas guardam é outra coisa. A CC-ES012 guarda cinco peças
      de cinco programas e o vínculo entre elas; esta guarda uma base — bruta e
      tratada —, o diário de limpeza, as contas e a conclusão. Um tipo só com as
      duas dentro faria cada leitor perguntar de qual projeto se trata, e é a
      união de duas formas para coisas diferentes que a exigência de vereda em
      lista já recusou.
    */
    id: string;
    tipo: 'projeto-de-dados';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcEs013').LicaoDaCcEs013;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      O editor de design da CC-DG001, e por que ele é um tipo e não cinco.

      É o arranjo da CC-ES005: o que muda de uma lição para outra não é o que
      ela **é**, é de que prancha ela parte e o que cobra — e isso já está
      escrito em `LICOES_DA_CC_DG001`. A família de Design inteira vai abrir a
      mesma janela; cada vereda dela ganha o seu `licao`, e não um `tipo` por
      exercício.
    */
    id: string;
    tipo: 'design';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcDg001').LicaoDaCcDg001;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      O editor de design da CC-DG002, com as ferramentas de vetor.

      É a mesma janela da CC-DG001 — e por isso podia ser o mesmo tipo —, mas o
      que viaja com a lição é outro: a pasta de arquivos exportados, que o
      editor de texto abre, e o caderno dos usos. Um tipo só com os dois
      contextos dentro faria cada leitor perguntar de qual vereda se trata, que
      é a união de duas formas que a exigência de vereda em lista já recusou.
    */
    id: string;
    tipo: 'vetorial';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcDg002').LicaoDaCcDg002;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      O editor de foto da CC-DG003. É outro programa — pontos, e não formas —,
      e o que viaja com a lição é um documento com camadas e a pasta do que se
      exportou; um tipo próprio pelo motivo escrito no 'vetorial'.
    */
    id: string;
    tipo: 'foto';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcDg003').LicaoDaCcDg003;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      A identidade visual da CC-DG004: o editor de design e o caderno de
      projeto, com o estado da marca que viaja de uma lição para a seguinte.
      Um tipo próprio pelo motivo escrito no 'vetorial' — o contexto é outro.
    */
    id: string;
    tipo: 'identidade';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcDg004').LicaoDaCcDg004;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      A diagramação da CC-DG005: o programa de diagramação e o caderno, com o
      boletim do clube que viaja de uma lição para a seguinte. Um tipo próprio
      pelo motivo escrito no 'vetorial' — o documento é outro.
    */
    id: string;
    tipo: 'diagramacao';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcDg005').LicaoDaCcDg005;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      O projeto da CC-DG006: as janelas das veredas de Design abertas sobre o
      mesmo projeto, mais o caderno e a nuvem. Um tipo próprio pelo motivo
      escrito no 'vetorial' — o estado é outro, e é do projeto inteiro.
    */
    id: string;
    tipo: 'projeto-de-design';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcDg006').LicaoDaCcDg006;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      A proposta, o diário de bordo e a apresentação da CC006. Um tipo próprio
      porque não há programa: é o caderno do projeto, tela da plataforma. As
      outras seis lições da vereda são `laboratorio` de Python e `terminal`,
      os mesmos laboratórios da CC004 e da CC003.
    */
    id: string;
    tipo: 'projeto-de-programa';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCc006').LicaoDaCc006;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      A proposta e o roteiro da apresentação da CC-FE007: o caderno do
      projeto, como na CC006, com o mapa de telas e o rascunho no lugar das
      funcionalidades. Um tipo próprio porque as metas são outras, e as de
      `projeto-de-programa` falam do almoxarifado.
    */
    id: string;
    tipo: 'projeto-de-interface';
    titulo: string;
    resumo: string;
    licao: import('../labs/projetoDeInterface').LicaoDoCadernoDaCcFe007;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      O banco de dados da CC005, e por que ele é mais um tipo.

      Vale a conta de \`ambiente\`, \`terminal\` e dos programas de escritório: o
      que se confere não é um texto com um validador de linguagem, é o que o
      arquivo .sql **fez** — o que cada consulta devolveu e como o banco ficou
      no fim. Enfiá-lo em \`laboratorio\` com \`linguagem: 'sql'\` faria a escada
      de validadores daquele tipo conferir o modelo com o de HTML, verde sem ter
      olhado nada. E o módulo 6 nem tem arquivo: é um diagrama.

      O módulo 9 fica de fora de propósito: ele é um programa Python, e é
      \`laboratorio\` com \`linguagem: 'python'\` e o banco na pasta.
    */
    id: string;
    tipo: 'banco';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCc005').LicaoDaCc005;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      A página viva da CC-FE004: três arquivos, a prévia que roda o script e
      as ferramentas do navegador. Mais um tipo pela conta de \`banco\`: o que
      se confere não é o texto de um arquivo com um validador de linguagem, é
      o que a página **faz** quando alguém clica, digita, envia ou derruba a
      rede — e isso sai de cenários rodados na página, em
      \`LICOES_DA_CC_FE004\`. Enfiá-la em \`laboratorio\` com uma linguagem
      nova faria a escada de validadores daquele tipo conferir o modelo com o
      de HTML, verde sem ter olhado o script.
    */
    id: string;
    tipo: 'dom';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcFe004').LicaoDaCcFe004;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      O laboratório de TypeScript da CC-FE005, e por que é um tipo próprio.

      Ele tem pasta com vários arquivos, terminal com `tsc` e `node`, e o
      painel de Problemas do compilador — nada disso cabe em `laboratorio`,
      cujo validador lê um arquivo só. Como na CC-FE004, a lição diz qual das
      oito é, e o registro em `metasDaCcFe005.ts` diz a pasta de partida e o
      que se cobra.
    */
    id: string;
    tipo: 'typescript';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcFe005').LicaoDaCcFe005;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      O laboratório de React da CC-FE006: um projeto do Vite, com o
      compilador sublinhando e a página rodando ao lado. Não é `dom`, porque a
      página só existe depois de compilar o projeto inteiro; não é
      `typescript`, porque o que se confere é a página, e não o terminal. O
      registro em `metasDaCcFe006.ts` diz o projeto de partida e o que se cobra.
    */
    id: string;
    tipo: 'react';
    titulo: string;
    resumo: string;
    licao: import('../labs/licoesDeReact').LicaoDeReact;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      O laboratório de Flutter da CC-MB002: o projeto do `flutter create`, o
      celular ao lado e o console. Não é \`laboratorio\` com \`linguagem:
      'dart'\`, porque o que se confere não é a saída de um programa: é o
      aplicativo quando alguém toca, digita, gira o aparelho, desliga a rede
      ou fecha e abre de novo. O registro em \`metasDaCcMb002.ts\` diz o
      projeto de partida e o que se cobra.
    */
    id: string;
    tipo: 'flutter';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcMb002').LicaoDaCcMb002;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      O laboratório de Android da CC-MB003: o Android Studio com o projeto, o
      emulador ao lado e o Logcat. Não é \`flutter\`, porque o que muda não é
      só a linguagem: há manifesto, ciclo de vida da atividade, permissão e
      sensor, e os botões do emulador são do Android. O registro em
      \`metasDaCcMb003.ts\` diz o projeto de partida e o que se cobra — e,
      em três lições, que a tela é outra: o console do Kotlin, o assistente
      de projeto novo e o caderno de nativo e multiplataforma.
    */
    id: string;
    tipo: 'android';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcMb003').LicaoDaCcMb003;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      O laboratório de Swift da CC-MB004: o terminal com o \`swiftc\` nas três
      lições da linguagem, e o Xcode com o simulador de iPhone nas quatro do
      aplicativo. Não é \`android\`: o que o iPhone faz ao girar, ao ir para o
      início e ao fechar o app é outra coisa, e é a lição de estado. O
      registro em \`metasDaCcMb004.ts\` diz o projeto de partida e o que se
      cobra.
    */
    id: string;
    tipo: 'swift';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcMb004').LicaoDaCcMb004;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      O laboratório do projeto da CC-MB005. Nas seis lições de aplicativo a
      pessoa escolhe a plataforma — Flutter, Android ou iPhone — e abre o
      laboratório daquela plataforma com o projeto da vereda: as tarefas são
      as mesmas nas três (\`metasDaCcMb005.ts\`), e o passo a passo é o de cada
      uma.
    */
    id: string;
    tipo: 'mobile';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcMb005').LicaoDaCcMb005;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      O laboratório do projeto da CC-BE006. Nos seis lugares de construção a
      pessoa escolhe a linguagem — Node, C# ou Java no Serviço, pandas ou R
      nos Dados — e abre o laboratório dela com a lição daquela modalidade
      (`metasDaCcBe006.ts`); a proposta e a apresentação são caderno, e as
      versões são o terminal no repositório da linguagem.
    */
    id: string;
    tipo: 'servidor-projeto';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcBe006').LicaoDaCcBe006;
    /** Os ids das metas das duas modalidades, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      O laboratório do projeto da CC-SI005. Nas seis lições de construção a
      pessoa escolhe a linguagem — C++, Go ou Rust — e abre o laboratório dela
      com a busca na etapa daquela lição (`metasDaCcSi005.ts`); a proposta e
      a apresentação são caderno, e as versões são o terminal no repositório
      da linguagem.
    */
    id: string;
    tipo: 'sistema-projeto';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcSi005').LicaoDoProjetoDeSistema;
    /** Os ids das metas, os mesmos nas três linguagens. */
    verificacoes: string[];
  }
  | {
    /*
      A publicação da CC-FE007: o site do repositório e o site publicado. É
      uma lição só, e não um programa com variantes — por isso não tem
      `licao`; as metas são as de `hospedagem.ts`.
    */
    id: string;
    tipo: 'hospedagem';
    titulo: string;
    resumo: string;
    /** Os ids das metas. */
    verificacoes: string[];
  }
  | {
    /*
      O servidor da CC-BE001: o editor com a pasta do projeto, o terminal com
      npm e node, e o cliente de testes ao lado. O que se confere não é a
      saída de um programa que termina: é o servidor de pé, respondendo a
      pedidos — por isso não é \`laboratorio\` com \`linguagem: 'javascript'\`.
      \`licao\` diz de onde se parte e o que se cobra, pelo motivo do campo da
      CC-ES005.
    */
    id: string;
    tipo: 'servidor';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcBe001').LicaoDaCcBe001;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      O .NET da CC-BE002: o editor com a pasta do projeto e o terminal do
      \`dotnet\`. A mesma lição pode ser um programa de console (com a
      entrada do teclado), um servidor de pé (com o cliente de testes) ou
      dois projetos com o \`dotnet test\` — e quem diz qual é \`licao\`, que
      também diz de onde se parte e o que se cobra.
    */
    id: string;
    tipo: 'dotnet';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcBe002').LicaoDaCcBe002;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      O JDK da CC-BE003: o editor com a pasta e o terminal do \`javac\` e do
      \`java\` — ou, nas lições de Maven, do \`mvn\`. Quem diz qual é
      \`licao\`, que também diz de onde se parte e o que se cobra.
    */
    id: string;
    tipo: 'java';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcBe003').LicaoDaCcBe003;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      O Linux da CC-SI001: o editor com a pasta e o terminal do gcc, do
      ./clube e do Valgrind. Quem diz de que programa se parte e o que se
      cobra é \`licao\`.
    */
    id: string;
    tipo: 'c';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcSi001').LicaoDaCcSi001;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      O mesmo Linux para a CC-SI002, com o g++ no lugar do gcc: a tela é a
      da CC-SI001 (LaboratorioDeCompilador), e quem diz de que programa se
      parte e o que se cobra é \`licao\`.
    */
    id: string;
    tipo: 'cpp';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcSi002').LicaoDaCcSi002;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      O Linux da CC-SI003, com o Go no lugar do gcc: o editor com a pasta e o
      terminal do go mod init, do go build, do go run e do ./clube. Quem diz
      de que programa se parte, que botões a barra tem e o que se cobra é
      \`licao\`.
    */
    id: string;
    tipo: 'go';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcSi003').LicaoDoGo;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      O Linux da CC-SI004, com o Rust e o cargo: o editor com a pasta e o
      terminal do cargo init, do cargo check, do cargo build, do cargo run e
      do ./target/debug/clube. Quem diz de que programa se parte, que botões
      a barra tem e o que se cobra é \`licao\`.
    */
    id: string;
    tipo: 'rust';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcSi004').LicaoDaCcSi004;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      O Linux da CC-IE001, com o bash: o terminal sobre o computador do
      clube, um editor para os scripts e, nas lições de agendar, o relógio
      que faz o cron rodar. Quem diz de que estado do computador se parte e
      o que se cobra é \`licao\`.
    */
    id: string;
    tipo: 'bash';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcIe001').LicaoDaCcIe001;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      O computador da CC-IE002: o terminal do bash com o Docker instalado, a
      pasta do projeto ao lado e o que o daemon tem. Quem diz de que pasta se
      parte e o que se cobra é \`licao\`.
    */
    id: string;
    tipo: 'docker';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcIe002').LicaoDaCcIe002;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      O mundo da CC-IE003: o terminal do computador de casa, que entra no
      servidor pelo ssh, e os painéis do provedor, do domínio e do GitHub, com
      um navegador para ver o site como o clube o vê. Quem diz de que ponto da
      implantação se parte e o que se cobra é \`licao\`.
    */
    id: string;
    tipo: 'implantacao';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcIe003').LicaoDaImplantacao;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      O caderno da CC-BE004: um Jupyter com o pandas e o matplotlib de
      verdade, sobre os dados do IBGE. Quem diz de que caderno se parte, que
      arquivos ficam na pasta e o que se cobra é \`licao\`.
    */
    id: string;
    tipo: 'caderno';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcBe004').LicaoDaCcBe004;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      O RStudio da CC-BE005: o script, o console do R de verdade, o
      Environment e os gráficos, sobre os dados do IBGE. Quem diz de que
      script se parte, que arquivos ficam na pasta e o que se cobra é \`licao\`.
    */
    id: string;
    tipo: 'rstudio';
    titulo: string;
    resumo: string;
    licao: import('../labs/metasDaCcBe005').LicaoDaCcBe005;
    /** Os ids das metas, na lista daquela lição. */
    verificacoes: string[];
  }
  | {
    /*
      A redação guiada, e por que ela é um terceiro tipo.

      O requisito 1 da CC001 pede um relatório escrito. Isso não é teoria — não
      se lê, se produz — e não é laboratório: não há validador, não há modelo
      que possa abrir resolvido, e não há verificação com passo a passo. Enfiá-la
      em `laboratorio` com `verificacoes: []` faria duas travas passarem sem
      conferir nada, que é a forma que o defeito silencioso costuma tomar aqui.

      Para o progresso ela conta como lição de fazer: grava `vereda_laboratorio`,
      porque é trabalho e não leitura, e é assim que `registrarLicaoVencida` já
      trata tudo o que não é teoria.
    */
    id: string;
    tipo: 'redacao';
    titulo: string;
    resumo: string;
    /** A chave do roteiro em `ROTEIROS`, no cliente e no servidor. */
    roteiro: string;
  };

export interface ModuloDeVereda {
  id: string;
  titulo: string;
  resumo: string;
  licoes: LicaoDeVereda[];
}

export interface Vereda {
  /**
   * A chave interna, e ela nunca muda.
   *
   * É por ela que a insígnia se chama e que os eventos de percurso são
   * gravados. O código na tela pode ser renomeado — o da vereda de HTML já
   * foi, de VD01 para CC-FE001 — e nada do que alguém percorreu se perde,
   * porque nada disso depende dele.
   */
  id: string;
  /*
    Daqui para baixo, os mesmos nomes de campo de uma `Specialty`.

    Não é preguiça de traduzir: é o que faz o cartão da vereda e o da trilha
    serem o mesmo cartão, `nomeCompleto` servir aos dois, e a próxima pessoa
    que mexer nisto não precisar aprender duas gramáticas para a mesma ideia.
  */
  /** 'CC-FE001'. Nomeia o emblema, o certificado e a rota. */
  code: string;
  /** 'HTML'. O nome sozinho; `nomeCompleto` junta com o código. */
  name: string;
  /** O conjunto a que ela pertence — é por aqui que o painel agrupa. */
  familia: string;
  description: string;
  /**
   * Anunciada, mas ainda não aberta.
   *
   * O painel mostra o cartão acinzentado, sem link, para que o clube saiba o
   * que vem — em vez de a vereda aparecer só no dia em que ficar pronta, ou
   * pior, aparecer aberta e vazia. É a mesma regra das trilhas.
   */
  emConstrucao?: boolean;
  /** A trilha completa de onde ela saiu, quando saiu de uma. */
  origem?: string;
  /**
   * A vereda que precisa estar concluída antes desta, pelo **id**.
   *
   * Pelo id, e não pelo código: o código da tela pode ser renomeado — o da
   * vereda de HTML já foi, de `VD01` para `CC-FE001` —, e um pré-requisito
   * escrito em código travaria a vereda seguinte no dia da renomeação, sem que
   * ninguém percebesse. O id é interno e nunca muda; é também por ele que o
   * progresso é gravado, que é o que a trava consulta.
   *
   * `origem` é outra coisa: ela diz de onde a vereda nasceu, e é só texto na
   * tela. Uma vereda pode sair de outra sem exigi-la.
   *
   * ── Por que é uma lista, mesmo quando é uma só ──────────────────────────
   * Era um campo único, e dava conta enquanto toda vereda dependia de no
   * máximo uma. As veredas de escritório e de design não são assim: a de
   * Trabalho Compartilhado pede Editor de Texto **e** Contas e Segurança, e a
   * de Projeto Documental pede três. Guardar só a primeira e cobrar só ela
   * abriria a vereda para quem não fez as outras — e o documento oficial
   * exige as três.
   *
   * Lista sempre, e não "ou um ou vários": união de escalar e lista dá duas
   * formas para a mesma coisa, e todo leitor precisa lembrar qual delas veio.
   */
  preRequisitos?: string[];
  /**
   * Veredas das quais basta uma, além das de `preRequisitos`.
   *
   * O requisito 1 da CC-BE006 pede a CC006 **e**, conforme a modalidade,
   * uma de cinco: a CC-BE001, a CC-BE002 ou a CC-BE003 para o Serviço, a
   * CC-BE004 ou a CC-BE005 para os Dados. Pôr as cinco em `preRequisitos`
   * exigiria as cinco; pôr só a CC006 abriria a vereda para quem não fez
   * nenhuma. É um campo à parte, e não uma lista de listas em
   * `preRequisitos`, pela razão escrita ali: duas formas para a mesma coisa
   * fazem todo leitor lembrar qual veio. Qual das cinco vale para qual
   * modalidade quem decide é o laboratório, que só oferece a linguagem cuja
   * vereda está concluída.
   */
  umaDestas?: string[];
  /**
   * A vereda mostra, ao lado do código, o que ele produz?
   *
   * O que aparece ali depende do assunto: em HTML e em CSS é a página, dentro
   * de um quadro; em Python é o painel de saída, com o que o programa escreve.
   * Desligado, fica só o código — que é o certo para uma vereda cujos exemplos
   * não produzam nada visível, em vez de fingir que executa.
   */
  mostraResultado: boolean;
  modulos: ModuloDeVereda[];
}

/*
 * As veredas anunciadas — só o cartão, sem lições, para o clube saber o que
 * vinha — eram feitas por um ajudante que morava aqui. A CC-IE003 foi a
 * última, e com ela o ajudante saiu. Vereda nova que se anuncie antes de ter
 * conteúdo volta a ter `emConstrucao: true` e `modulos: []`, escritos na
 * entrada dela.
 */

export const VEREDAS: Vereda[] = [
  /* ── Base ── */
  {
    id: 'cc001',
    code: 'CC001',
    name: 'Lógica com Scratch',
    familia: 'Base',
    description: 'Montar um programa arrastando blocos: sequência, repetição e condição, sem digitar uma linha.',
    /*
      Sem `origem`: esta é a primeira vereda de todas, e não sai de trilha
      nenhuma. As outras nascem de uma trilha completa e se soltam dela — a
      sintaxe do HTML saiu da AP035 —, e esta vem antes de qualquer uma.
    */
    mostraResultado: true,
    modulos: MODULOS_DE_BLOCOS,
  },
  {
    id: 'cc002',
    code: 'CC002',
    name: 'Python',
    familia: 'Base',
    description: 'A primeira linguagem escrita: variável, condição, laço e função, resolvendo problemas pequenos.',
    /*
      Sai da CC001, e não de uma trilha: é a continuação direta dela. Quem
      percorreu os blocos já sabe o que são sequência, repetição, condição,
      variável e evento — aqui as mesmas cinco ideias voltam escritas, e a
      teoria se apoia nisso o tempo todo.
    */
    origem: 'CC001',
    /*
      E exige a CC001 concluída, e não só a cita.

      A teoria daqui se apoia nos blocos em toda página — "o sempre é o while",
      "a boca do bloco é o recuo" —, e quem chega sem ter percorrido a CC001 lê
      comparações com uma coisa que não viu. É a mesma trava que a AP035 tem
      sobre a AP034, e mora no mesmo lugar: na plataforma, e não num módulo
      dentro da vereda pedindo que a pessoa se lembre de fazer a outra antes.
    */
    preRequisitos: ['cc001'],
    mostraResultado: true,
    modulos: MODULOS_DE_PYTHON,
  },
  {
    id: 'cc003',
    code: 'CC003',
    name: 'Terminal e Git',
    familia: 'Base',
    description: 'Conversar com o computador por texto, e guardar o histórico do que se escreveu.',
    /*
      Sai da CC002, e não de uma trilha. Quem escreveu programas já tem o que
      versionar, e já sentiu a falta: `lista_v2_final_agora.py` é a forma
      caseira do controle de versão, e é o problema que esta vereda resolve.
    */
    origem: 'CC002',
    /*
      E exige a CC002 concluída. O documento oficial abre com isso — o
      requisito 1 é "ter concluído a vereda CC002 Python" —, e a trava mora
      aqui, e não num módulo pedindo que a pessoa se lembre de fazer a outra
      antes. Por `id`, e nunca por `code`: nenhum percurso é gravado com o
      código, e a vereda ficaria trancada para sempre.
    */
    preRequisitos: ['cc002'],
    mostraResultado: true,
    modulos: MODULOS_DE_TERMINAL,
  },
  {
    id: 'cc004',
    code: 'CC004',
    name: 'Python, Avançado',
    familia: 'Base',
    description: 'Listas, dicionários, arquivos e erros — o que separa um exercício de um programa que se usa.',
    /*
      Sai da CC002, e não de uma trilha. Lá o programa é um arquivo que se lê
      de cima para baixo, e isso resolve exercício — para de resolver na hora
      em que o programa cresce, e é aí que esta começa.
    */
    origem: 'CC002',
    /*
      E exige só a CC002, que é o que o requisito 1 do documento oficial pede.

      O requisito 8 fala em versionar com Git, que é a CC003, e mesmo assim ela
      não entra aqui: acrescentar uma tranca que o documento não pediu é
      decidir por ele. A lição do módulo 7 diz onde o Git mora, e quem já
      percorreu a CC003 segue direto.
    */
    preRequisitos: ['cc002'],
    mostraResultado: true,
    modulos: MODULOS_DE_PYTHON_AVANCADO,
  },
  {
    id: 'cc005',
    code: 'CC005',
    name: 'SQL',
    familia: 'Base',
    description: 'Guardar e procurar informação numa base de dados, que é onde quase todo programa a guarda.',
    /*
      Sai da CC004, e não de uma trilha. Lá o programa aprende a guardar em
      arquivo, e isso basta enquanto quem lê é o próprio programa que escreveu;
      sessenta e dois membros, seis unidades e duas pessoas mexendo ao mesmo
      tempo pedem um banco.
    */
    origem: 'CC004',
    /* E exige a CC004 concluída, que é o requisito 1 do documento oficial. */
    preRequisitos: ['cc004'],
    mostraResultado: true,
    modulos: MODULOS_DE_SQL,
  },
  {
    id: 'cc006',
    code: 'CC006',
    name: 'Projeto de Programa',
    familia: 'Base',
    description: 'Juntar tudo num programa que resolve uma coisa do clube, do começo ao fim.',
    /*
      Sai da CC005, e não de uma trilha: é lá que o programa ganha um banco, e
      um programa com banco é o primeiro que alguém usa de verdade.
    */
    origem: 'CC005',
    /* As três que o requisito 1 do documento oficial pede, e nenhuma a mais. */
    preRequisitos: ['cc003', 'cc004', 'cc005'],
    mostraResultado: true,
    modulos: MODULOS_DO_PROJETO_DE_PROGRAMA,
  },

  /* ── Escritório ──────────────────────────────────────────────────────────
     Treze veredas, e a família com o grafo mais fechado que existe aqui: o
     documento oficial de cada uma abre dizendo quais outras exigem antes. É
     por isso que `preRequisitos` virou lista — três delas pedem duas veredas,
     e a de Projeto Documental pede três.

     O assunto é o computador do clube: onde ficam os arquivos, quem tem acesso
     a quê, e como sai de lá um documento que alguém vai arquivar. A AP043 já
     ensina Word e Excel como programas; aqui a pergunta é outra — o que se faz
     com eles quando o trabalho é de verdade e é de mais de uma pessoa. */
  {
    id: 'cc-es001',
    code: 'CC-ES001',
    name: 'Arquivos e Armazenamento',
    familia: 'Escritório',
    description: 'Onde cada coisa fica, com que nome, e como voltar atrás quando some.',
    /*
      Sai da AP043, e não de outra vereda: é lá que o desbravador vê o
      Explorador pela primeira vez, como programa. Aqui a pergunta muda —
      não é como copiar um arquivo, é por que ele está onde está.

      Sem `preRequisitos`: ela é a raiz da família de Escritório, e o
      documento oficial dela não exige nada antes. Oito das outras doze
      exigem esta, direta ou indiretamente.
    */
    origem: 'AP043',
    mostraResultado: true,
    modulos: MODULOS_DE_ARQUIVOS,
  },
  {
    id: 'cc-es002',
    code: 'CC-ES002',
    name: 'Editor de Texto',
    familia: 'Escritório',
    description: 'Estilo em vez de negrito à mão: mudar um e o documento inteiro muda junto.',
    /*
      Sai da AP044, e não da AP042: as duas ensinam o Word, e é a AP044 que
      chega nos estilos, no sumário e na nota de rodapé. Aqui a pergunta muda —
      não é onde fica o botão, é por que o documento está formatado assim e o
      que acontece quando ele precisa mudar.

      `preRequisitos` é a CC-ES001, e está escrito no requisito 1 do documento
      oficial. A razão é a de sempre: quem escreve um ofício e não sabe achá-lo
      no sábado seguinte escreve o ofício duas vezes — e o requisito 7 pede a
      entrega em dois formatos, que é conversa de quem já sabe o que é
      extensão.
    */
    origem: 'AP044',
    preRequisitos: ['cc-es001'],
    mostraResultado: true,
    modulos: MODULOS_DO_EDITOR,
  },
  {
    id: 'cc-es003',
    code: 'CC-ES003',
    name: 'Planilhas',
    familia: 'Escritório',
    description: 'Fórmula que calcula sozinha, e a diferença entre dado, conta e apresentação.',
    /*
      Sai da AP043, e não da AP044: é lá que o desbravador vê a planilha pela
      primeira vez, como programa. Aqui a pergunta muda — não é onde fica o
      botão de somar, é por que a planilha está montada do jeito que está e o
      que acontece com ela quando os dados mudam.

      `preRequisitos` é a CC-ES001, e está escrito no requisito 1 do documento
      oficial. A razão é a de sempre: a planilha do acampamento é um arquivo
      que vai ser aberto de novo no ano que vem, e quem não sabe onde ele está
      monta outro.
    */
    origem: 'AP043',
    preRequisitos: ['cc-es001'],
    mostraResultado: true,
    modulos: MODULOS_DE_PLANILHA,
  },
  {
    id: 'cc-es004',
    code: 'CC-ES004',
    name: 'Documentos Portáteis',
    familia: 'Escritório',
    description: 'PDF de verdade: juntar, dividir, digitalizar, assinar e achar palavra dentro.',
    /*
      Sai da CC-ES002, e está escrito no requisito 1 do documento oficial. A
      razão é direta: o requisito 4.1 manda gerar PDF a partir de um documento
      de texto, e quem não sabe montar o documento não tem o que exportar.

      O que carrega esta vereda é o que **não se vê**. Um PDF pesquisável e um
      em imagem abrem iguais; uma assinatura colada e uma verificável desenham
      o mesmo rabisco; protegido por senha e seguro têm o mesmo cadeado. Nos
      três, o que a pessoa vê não responde à pergunta que ela precisa fazer — e
      é por isso que o requisito 5 pede prova, e não olhada.
    */
    origem: 'CC-ES002',
    preRequisitos: ['cc-es002'],
    mostraResultado: true,
    modulos: MODULOS_DE_DOCUMENTOS_PORTATEIS,
  },
  {
    id: 'cc-es005',
    code: 'CC-ES005',
    name: 'Contas e Segurança Digital',
    familia: 'Escritório',
    description: 'Senha, duas etapas e o plano de contas do clube — inclusive na troca de diretoria.',
    /*
      Sai da CC-ES001, e está escrito no requisito 1 do documento oficial.

      O que carrega esta vereda é o que **não avisa**. As duas etapas dizem
      "ativada" enquanto os códigos de reserva foram embora; o aplicativo
      autorizado há dois anos continua lendo tudo; a consulta de vazamento
      responde "nada encontrado" e isso não é atestado; e trocar a senha da
      conta invadida resolve um terço do problema, com a tela ficando com cara
      de resolvida. É a mesma família da CC-ES004, com outro assunto.

      E ela é a primeira vereda com **três** programas em vez de um: o cofre de
      senhas, a página de configurações da conta e o correio.
    */
    origem: 'CC-ES001',
    preRequisitos: ['cc-es001'],
    mostraResultado: true,
    modulos: MODULOS_DE_CONTAS_E_SEGURANCA,
  },
  {
    id: 'cc-es006',
    code: 'CC-ES006',
    name: 'Trabalho Compartilhado',
    familia: 'Escritório',
    description: 'Um arquivo só, várias pessoas: permissão, sugestão, histórico e conflito.',
    /*
      A primeira vereda com **duas** exigências, e está escrito no requisito 1.

      A CC-ES002 porque o documento daqui é o documento de lá — os mesmos
      trechos, os mesmos comentários, as mesmas marcas de revisão; o modo de
      sugestão do editor de navegador é a marca de revisão do Word vista de
      outro ângulo. E a CC-ES005 porque compartilhar é decidir quem entra, e
      quem não sabe o que é uma conta não tem o que decidir.

      O que carrega esta vereda é o que **parece resolvido**. Dar permissão de
      editar parece dar a conta, e não dá: quando o dono sai, os arquivos vão
      com ele. Marcar um arquivo como restrito dentro de uma pasta
      compartilhada parece restringi-lo, e não restringe. Mandar o anexo parece
      a mesma coisa que mandar o vínculo, e é — no dia em que se manda. E
      restaurar uma versão antiga parece apagar as novas, e é por medo disso
      que ninguém restaura.

      Nenhuma das quatro dá erro em lugar nenhum: a pasta abre, os arquivos
      abrem, e todo mundo acha o que procura.

      `origem` é a CC-ES002 porque é de lá que o documento vem. As duas
      exigências ficam em `preRequisitos`, que é lista justamente para casos
      assim: guardar só a primeira abriria a vereda para quem não fez a outra.
    */
    origem: 'CC-ES002',
    preRequisitos: ['cc-es002', 'cc-es005'],
    mostraResultado: true,
    modulos: MODULOS_DO_COMPARTILHADO,
  },
  {
    id: 'cc-es007',
    code: 'CC-ES007',
    name: 'Comunicação e Agenda',
    familia: 'Escritório',
    description: 'Mensagem que se entende, cópia oculta que protege, e um calendário que o clube usa.',
    /*
      A exigência é uma só, e está escrita no requisito 1: a CC-ES005.

      A razão é a resposta automática de ausência, do requisito 4.5. Ela é a
      única mensagem que alguém escreve para **quem quer que escreva** — o
      clube, as famílias, e quem atirou o endereço no escuro. Quem não sabe o
      que é uma conta e o que se conta a desconhecidos escreve nela que a casa
      está vazia e por quanto tempo.

      `origem` é a AP044 porque é de lá que o correio vem: aquela trilha tem um
      laboratório que ensina a **enviar** — pôr a lista grande no Cco, anexar,
      assinar. Esta vereda mede a **decisão**, que é o que os requisitos 3 e
      4.2 pedem com todas as letras: "explicar quando se deve usar",
      "justificando a escolha".

      O que carrega esta vereda é o que **não dá erro**. Cinquenta endereços
      entregues a cinquenta pessoas: a mensagem chegou. Um convite num endereço
      errado: a lista diz "aguardando", igual a quem não decidiu. Um evento
      criado no fuso de Brasília para quem combinou no do Acre: as duas agendas
      concordam. Uma resposta automática sem data de fim: ela responde em
      março, correta e velha. Uma lista de unidade que ninguém revisa: ela
      entrega, certinha, para as pessoas de antes.
    */
    origem: 'AP044',
    preRequisitos: ['cc-es005'],
    mostraResultado: true,
    modulos: MODULOS_DA_COMUNICACAO,
  },
  {
    id: 'cc-es008',
    code: 'CC-ES008',
    name: 'Dados e Formulários',
    familia: 'Escritório',
    description: 'Formulário que coleta, planilha que guarda, e por que as duas não são a mesma coisa.',
    /*
      As duas exigências estão escritas no requisito 1, e nenhuma delas é
      decoração.

      A CC-ES003 porque tudo aqui acontece numa planilha: a fórmula, a tabela
      declarada, a classificação que leva a linha inteira e a formatação são de
      lá. E a CC-ES006 porque um formulário coleta dado **de outras pessoas** —
      quem não sabe o que uma pasta compartilhada abre não sabe quem está lendo
      a ficha que ele acabou de montar.

      `origem` é a CC-ES003, que é de onde a planilha vem. O que muda aqui é o
      que se pede dela: lá a planilha é a ferramenta, e aqui ela é o depósito —
      a base que guarda e o relatório que mostra são duas coisas, e misturá-las
      é o requisito 3 inteiro.

      O que carrega esta vereda é o que **não dá erro**. Telefone guardado como
      número continua sendo um número válido, sem o zero da frente. A soma pula
      duas células e devolve um total plausível e menor. O resumo relata dez
      unidades onde há seis, com o total de respostas certo. E ele continua
      relatando o erro depois de consertado, porque guarda o que leu.
    */
    origem: 'CC-ES003',
    preRequisitos: ['cc-es003', 'cc-es006'],
    mostraResultado: true,
    modulos: MODULOS_DE_DADOS,
  },
  {
    id: 'cc-es009',
    code: 'CC-ES009',
    name: 'Análise de Dados',
    familia: 'Escritório',
    description: 'O que os números dizem, o que não dizem, e como um gráfico engana sem mentir.',
    /*
      Em construção, e **com conteúdo** — que é legítimo e está escrito na
      regra: vereda leva vários dias para ficar pronta, e as travas olham para
      `veredasComConteudo()` justamente para que laboratório que abre resolvido
      e questão repetida reprovem enquanto se escreve, e não no dia de abrir.

      O que falta é o módulo 9, dos três gráficos enganosos **reais** do
      requisito 7. Ele não se escreve de cabeça: analisar um gráfico que
      alguém publicou exige ter visto o gráfico, e inventar três casos daria
      uma lição sobre exemplos que não existem — numa vereda cuja matéria é
      desconfiar do que lhe mostram.

      A exigência é uma só, e está no requisito 1: a CC-ES008. O requisito 8
      diz por quê — a base a analisar é **a base coletada lá**. Quem não a
      coletou não sabe de onde vem cada coluna, nem por que o telefone é
      texto, nem que a unidade saiu de uma lista para não chegar escrita de
      quatro jeitos.

      O que carrega esta vereda é o número plausível. A média dos acampamentos
      é 2,85 e descreve um clube que não existe: vinte e nove dos quarenta e
      oito fizeram dois ou menos. A moda da altura é 1,58 m e descreve duas
      pessoas em quarenta e oito. O Falcão é a unidade que mais deixou gente
      de fora **e** a que mobilizou melhor, e as duas contas estão certas. A
      pizza das médias por unidade soma 17,1 e mostra fatias perfeitamente
      plausíveis de um todo que não existe. Nenhuma dessas telas dá erro.
    */
    origem: 'CC-ES008',
    preRequisitos: ['cc-es008'],
    /*
      Sem quadro de resultado: os exemplos desta vereda são tabelas de números
      e desenhos de gráfico em texto, e não há o que executar. Ligá-lo
      desenharia uma caixa de resultado vazia ao lado de cada exemplo, que é
      fingir que executa.
    */
    mostraResultado: false,
    modulos: MODULOS_DA_ANALISE,
  },
  {
    id: 'cc-es010',
    code: 'CC-ES010',
    name: 'Análise Estatística',
    familia: 'Escritório',
    description: 'Correlação não é causa: amostra, tendência e o tamanho da própria incerteza.',
    /*
      Em construção, e **com conteúdo** — que é legítimo e está escrito na
      regra: vereda leva vários dias para ficar pronta, e as travas olham para
      `veredasComConteudo()` justamente para que laboratório que abre resolvido
      e questão repetida reprovem enquanto se escreve, e não no dia de abrir.

      E ela não poderia abrir hoje mesmo pronta: a exigência dela é a CC-ES009,
      que também está em construção, e `veredas.test.ts` reprova vereda aberta
      cuja chave está numa que ainda não abriu — com razão, porque a pessoa
      encontraria o cartão cinza dizendo "conclua" uma coisa que não existe.

      ── O que carrega esta vereda é o número confiante ──────────────────
      A da CC-ES009 era o número plausível. Aqui a `PREVISÃO` responde 2,58 m
      para alguém de 25 anos sem hesitar; o r² sobe de 0,83 para 0,94 quando se
      exclui um desbravador, e o que subiu foi a aparência de certeza; e a
      diferença de 2,59 acampamentos entre a Arara e a Águia aparece sozinha,
      por sorteio, uma vez em sete. Nenhuma dessas telas dá erro, e nenhuma
      delas hesita.
    */
    origem: 'CC-ES009',
    preRequisitos: ['cc-es009'],
    /* Sem quadro de resultado, como na CC-ES009: os exemplos são tabelas de
       números e nuvens desenhadas em texto, e não há o que executar. */
    mostraResultado: false,
    modulos: MODULOS_DA_ESTATISTICA,
  },
  {
    id: 'cc-es011',
    code: 'CC-ES011',
    name: 'Apresentações',
    familia: 'Escritório',
    description: 'Slide mestre, hierarquia e cinco minutos: menos slide e mais gente entendendo.',
    /*
      ── O que carrega esta vereda é o defeito que desenha bonito ─────────
      O mestre em que se mexe e nada muda na tela, porque a formatação à mão
      continua lá ganhando. O ouro do emblema a 2,42:1, escolhido pelo emblema
      e não pela leitura. O logo de 320 pixels esticado em metade do slide, que
      no monitor fica bom. Os custos digitados antes de a planilha mudar. O
      título que pula três milímetros e só se vê passando os slides. Nenhuma
      dessas telas dá erro, e cada uma delas é uma apresentação inteira
      entregue assim.

      ── E por que ela exige a CC-ES002 ──────────────────────────────────
      Está no requisito 1, e o motivo é o requisito 4.1: o slide mestre é o
      estilo visto de outro ângulo, e a formatação direta vence os dois do
      mesmo jeito. Quem já trocou direta por estilo num documento reconhece o
      problema na primeira tentativa de mexer no mestre e nada mudar.
    */
    origem: 'CC-ES002',
    preRequisitos: ['cc-es002'],
    /* Sem quadro de resultado: os exemplos são slides desenhados em texto e
       medidas de contraste, e não há o que executar. */
    mostraResultado: false,
    modulos: MODULOS_DAS_APRESENTACOES,
  },
  {
    id: 'cc-es012',
    code: 'CC-ES012',
    name: 'Projeto Documental',
    familia: 'Escritório',
    description: 'O conjunto inteiro de uma atividade real, e um dado que se propaga por todas as peças.',
    /*
      ── A vereda de integração, e a única que não ensina programa ─────────
      As cinco peças que o requisito 3 pede já foram ensinadas, cada uma na
      vereda que o requisito 1 exige antes desta. O que esta ensina é o que
      nenhuma delas podia ensinar sozinha: que as cinco são um conjunto, e que
      um conjunto tem **uma** fonte da verdade.

      ── O que carrega esta vereda é o conjunto que funciona ───────────────
      Cinco arquivos soltos na mesma pasta abrem bonitos e imprimem certo. O
      total digitado está certo no dia em que foi escrito. O gráfico colado
      mostra o número de quando foi colado. O dossiê gerado antes da mudança
      imprime perfeitamente. A pasta com o acesso que sobrou de março não
      acusa nada. Nenhuma dessas telas dá erro, e o conjunto inteiro conta
      dois números para a mesma feira.

      ── E por que ela exige três veredas ─────────────────────────────────
      Está no requisito 1, e cada uma responde por uma peça: a CC-ES004 pelo
      dossiê pesquisável, a CC-ES007 pela comunicação que o conjunto serve, e
      a CC-ES011 pela apresentação de divulgação — que é onde a diferença
      entre figura colada e gráfico vinculado foi ensinada pela primeira vez,
      e aqui recebe a leitura que a torna decisiva.

      A lista é de três porque é o que o requisito pede, e `veredasQueFaltamAntes`
      nomeia as que faltam: com três exigências, dizer "conclua a anterior"
      manda a pessoa concluir uma e voltar para descobrir que falta outra.
    */
    preRequisitos: ['cc-es004', 'cc-es007', 'cc-es011'],
    /* Sem quadro de resultado: os exemplos são tabelas de comparação e
       caminhos de pasta, e não há o que executar. */
    mostraResultado: false,
    modulos: MODULOS_DO_PROJETO,
  },
  {
    id: 'cc-es013',
    code: 'CC-ES013',
    name: 'Projeto de Dados',
    familia: 'Escritório',
    description: 'Uma pergunta, uma base, uma resposta — apresentada a quem vai decidir com ela.',
    /*
      ── A vereda de integração do lado dos números ───────────────────────
      As contas já foram ensinadas: as medidas e os grupos na CC-ES009, a
      dispersão e a reta na CC-ES010, a fala de dez minutos na CC-ES011. O que
      esta ensina é a costura: uma pergunta feita antes de olhar o dado, uma
      base que chega suja e é limpa sem deixar de existir como chegou, e uma
      resposta que vai para quem decide.

      ── E por que ela exige duas ──────────────────────────────────────────
      Está no requisito 1. A CC-ES010 responde pela relação entre duas
      variáveis do requisito 5.3 — e pela correlação que não é causa, que é o
      que muda a recomendação aqui. A CC-ES011 responde pela apresentação de
      dez minutos do requisito 8. A CC-ES009 vem junto, porque a CC-ES010 a
      exige; nomeá-la aqui seria uma segunda fonte para a mesma corrente.
    */
    preRequisitos: ['cc-es010', 'cc-es011'],
    /* Sem quadro de resultado: os exemplos são trechos de base, contas e
       roteiros, e não há o que executar. */
    mostraResultado: false,
    modulos: MODULOS_DO_PROJETO_DE_DADOS,
  },

  /* ── Design ──────────────────────────────────────────────────────────────
     Seis veredas, e quatro delas pedem um editor vetorial, um editor de imagem
     por pontos e uma tela de diagramação. O editor de design nasceu na
     CC-DG001, em `editorDeDesign.tsx`, e é a janela que as seguintes vão
     estender — e não copiar.

     Nasce das duas especialidades de Artes e Habilidades Manuais que chegaram
     junto, HM079 e HM090, e é o caminho preparatório delas: quem percorre
     Fundamentos Visuais e Desenho Vetorial chega na ficha oficial sabendo o
     que ela cobra. */
  {
    id: 'cc-dg001',
    code: 'CC-DG001',
    name: 'Fundamentos Visuais',
    familia: 'Design',
    description: 'Hierarquia, contraste, alinhamento, cor e tipografia — e a régua para medir cada um.',
    /*
      ── O que carrega esta vereda é a peça que funciona e não se lê ───────
      O cartaz com toda a informação certa e nenhuma ordem. A linha a sete
      pixels das outras. O cinza que parece igual ao vizinho e não passa no
      medidor. A escala em que só a cor diz quem vem, e que vira um borrão
      marrom para uma em cada doze pessoas com cromossomo XY. Nenhuma dessas
      peças dá erro, e é por isso que cada princípio virou uma conta em
      `design.ts` — a lição que manda criar e a que manda julgar usam a mesma.

      ── E por que ela não exige nada ────────────────────────────────────
      É a porta da família, e o requisito oficial não pede vereda antes dela.
      Sem `origem` também: ela prepara a ficha da HM079, e não sai dela.
    */
    /* Sem quadro de resultado: os exemplos são peças descritas e medidas de
       contraste, e não há o que executar. */
    mostraResultado: false,
    modulos: MODULOS_DOS_FUNDAMENTOS,
  },
  {
    id: 'cc-dg002',
    code: 'CC-DG002',
    name: 'Desenho Vetorial',
    familia: 'Design',
    description: 'Nó, alça e curva de Bézier: desenho que não perde qualidade em tamanho nenhum.',
    preRequisitos: ['cc-dg001'],
    /*
      ── O que carrega esta vereda é o desenho que se refaz ─────────────────
      Um vetor é uma receita, e a vereda inteira mostra a receita: a lua que
      é um círculo menos outro, a curva que são quatro pontos, o nome do clube
      que vira caminho para não depender da fonte de ninguém, e por fim o SVG
      aberto no editor de texto, onde um número mudado à mão move o chão do
      ícone. Os nove laboratórios abrem o mesmo editor da CC-DG001, com as
      ferramentas de vetor que esta vereda trouxe para ele.

      ── E por que ela exige a CC-DG001 ──────────────────────────────────
      É o requisito 1, e não só formalidade: alinhar e distribuir, contraste
      e legibilidade em tamanho pequeno são princípios que esta vereda usa sem
      ensinar de novo.
    */
    mostraResultado: false,
    modulos: MODULOS_DO_DESENHO_VETORIAL,
  },
  {
    id: 'cc-dg003',
    code: 'CC-DG003',
    name: 'Imagem Digital',
    familia: 'Design',
    description: 'Pixel, resolução e camada: tratar foto e saber o que cada formato joga fora.',
    preRequisitos: ['cc-dg001'],
    /*
      ── O que carrega esta vereda é a foto que se conserta ────────────────
      A do acampamento chega como o celular a tirou — torta, escura,
      acinzentada, azulada e com uma garrafa no chão —, e cada lição conserta
      uma coisa a partir do conserto da anterior. Nove lições abrem o editor
      de foto, que é outro programa: pontos, e não formas. A décima é o
      caderno, porque de quem é uma imagem se decide antes de baixar.

      ── E por que ela exige a CC-DG001 ──────────────────────────────────
      É o requisito 1: contraste, enquadramento e o que o olho lê primeiro
      são princípios que esta vereda usa sem ensinar de novo.
    */
    mostraResultado: false,
    modulos: MODULOS_DA_IMAGEM_DIGITAL,
  },
  {
    id: 'cc-dg004',
    code: 'CC-DG004',
    name: 'Identidade Visual',
    familia: 'Design',
    description: 'Uma marca que funciona numa cor só e do tamanho de uma unha, com manual escrito.',
    preRequisitos: ['cc-dg002', 'cc-dg003'],
    /*
      ── O que carrega esta vereda é uma marca só ─────────────────────────
      A da unidade Ipê, do conceito ao manual: os rascunhos, o símbolo em
      vetor, as três versões, a paleta, a área de proteção, as aplicações e
      os usos incorretos são da mesma marca, cada lição partindo de onde a
      anterior chegou. Seis lições abrem o editor de design; o conceito, os
      rascunhos e a defesa são tela da plataforma, porque nenhum programa de
      desenho tem onde guardá-los.

      ── E por que ela exige duas veredas ────────────────────────────────
      É o requisito 1: o símbolo é vetor, e as peças misturam foto. Sem a
      CC-DG002 não há símbolo que escale; sem a CC-DG003, o post sobre a foto
      do acampamento não tem como ser entendido.
    */
    mostraResultado: false,
    modulos: MODULOS_DA_IDENTIDADE_VISUAL,
  },
  {
    id: 'cc-dg005',
    code: 'CC-DG005',
    name: 'Diagramação e Impressão',
    familia: 'Design',
    description: 'Malha, sangria e marca de corte: o que a gráfica exige e o que a tela não mostra.',
    preRequisitos: ['cc-dg004'],
    /*
      ── O que carrega esta vereda é um boletim só ────────────────────────
      O boletim de inverno do clube, quatro páginas A5, montado da malha ao
      PDF que a gráfica aceita: cada lição parte de onde a anterior chegou.
      Cinco lições abrem o programa de diagramação; a gráfica é tela da
      plataforma, porque a tabela de serviços é de outro site, e o caderno
      guarda o que o programa não tem onde guardar.

      ── O que fica fora ─────────────────────────────────────────────────
      Imprimir, consultar uma gráfica de verdade e apresentar a peça
      impressa ao examinador. A plataforma prepara os três.
    */
    mostraResultado: false,
    modulos: MODULOS_DA_DIAGRAMACAO,
  },
  {
    id: 'cc-dg006',
    code: 'CC-DG006',
    name: 'Projeto de Design',
    familia: 'Design',
    description: 'Uma demanda real do clube, no papel e na tela, com o retorno de cinco pessoas do público.',
    preRequisitos: ['cc-dg005'],
    /*
      ── O que carrega esta vereda é um projeto só ────────────────────────
      O convite do Acampamento das Famílias, da proposta à apresentação:
      cada lição parte de onde a anterior chegou. Nenhum programa novo — o
      símbolo e o post no editor de design, a foto no editor de pontos, o
      convite no programa de diagramação, e a entrega na nuvem. A proposta,
      o processo, o retorno e a apresentação são tela da plataforma, porque
      nenhum programa de design tem onde guardá-los.

      ── O que fica fora ─────────────────────────────────────────────────
      Escolher a demanda de verdade, desenhar os rascunhos no papel, mostrar
      a peça a cinco pessoas e apresentar com ela impressa na mão. A
      plataforma percorre o caminho sobre um exemplo, para que o projeto de
      cada um não seja a primeira vez de nada.
    */
    mostraResultado: false,
    modulos: MODULOS_DO_PROJETO_DE_DESIGN,
  },

  /* ── Front-end ── */
  {
    id: 'html',
    code: 'CC-FE001',
    name: 'HTML',
    familia: 'Front-end',
    description: 'Do que é uma tag até o menu de um site. Sete módulos, cada um com teoria e um laboratório.',
    origem: 'AP035',
    mostraResultado: true,
    modulos: MODULOS_DE_HTML,
  },
  {
    id: 'css',
    code: 'CC-FE002',
    name: 'CSS',
    familia: 'Front-end',
    description: 'Dizer como a página se parece: cor, espaço, tamanho e o que muda quando a tela encolhe.',
    origem: 'CC-FE001',
    mostraResultado: true,
    modulos: MODULOS_DE_CSS,
  },
  {
    id: 'cc-fe003',
    code: 'CC-FE003',
    name: 'JavaScript',
    familia: 'Front-end',
    description: 'A linguagem dos navegadores, rodando no terminal: variáveis, funções, objetos, promessas e JSON.',
    /*
      Sai da CC004, e não da CC-FE002. O requisito 1 do documento oficial é
      "ter concluído a vereda CC004", e a vereda inteira é a ponte entre o
      Python que a pessoa já escreve e a linguagem que as veredas seguintes de
      Front-end vão usar na página. O id é o que o cartão anunciado já tinha:
      nada foi gravado com ele, e mudá-lo agora só desalinharia a família.
    */
    origem: 'CC004',
    preRequisitos: ['cc004'],
    mostraResultado: true,
    modulos: MODULOS_DE_JAVASCRIPT,
  },
  {
    id: 'cc-fe004',
    code: 'CC-FE004',
    name: 'DOM',
    familia: 'Front-end',
    description: 'Mexer na página depois que ela abriu — achar um elemento, trocar o texto, criar outro.',
    /*
      O requisito 1 pede as duas anteriores, a CC-FE002 e a CC-FE003, e é
      a primeira vereda de Front-end que se apoia em duas: o CSS que ela pinta
      pela classe e o JavaScript que ela leva de volta para a página. A origem
      é a de JavaScript, porque é dela que a vereda continua — o terminal vira
      a página. O id é o que o cartão anunciado já tinha.
    */
    origem: 'CC-FE003',
    preRequisitos: ['css', 'cc-fe003'],
    mostraResultado: true,
    modulos: MODULOS_DE_DOM,
  },
  {
    id: 'cc-fe005',
    code: 'CC-FE005',
    name: 'TypeScript',
    familia: 'Front-end',
    description: 'Dizer de que tipo é cada coisa, e descobrir o erro antes de ele chegar na tela de alguém.',
    /*
      O requisito 1 pede só a CC-FE003: TypeScript é JavaScript com tipos, e a
      vereda continua no terminal, onde o compilador roda. O id é o que o
      cartão anunciado já tinha.
    */
    origem: 'CC-FE003',
    preRequisitos: ['cc-fe003'],
    mostraResultado: true,
    modulos: MODULOS_DE_TYPESCRIPT,
  },
  {
    id: 'cc-fe006',
    code: 'CC-FE006',
    name: 'React',
    familia: 'Front-end',
    description: 'Montar a tela em pedaços que se repetem, cada um cuidando do próprio estado.',
    /*
      O requisito 1 pede as duas anteriores: a CC-FE004, porque React é outra
      maneira de mudar a página depois que ela abriu, e a CC-FE005, porque o
      projeto é em TypeScript. A origem é a de DOM, de onde a vereda continua.
      O id é o que o cartão anunciado já tinha.
    */
    origem: 'CC-FE004',
    preRequisitos: ['cc-fe004', 'cc-fe005'],
    mostraResultado: true,
    modulos: MODULOS_DE_REACT,
  },
  {
    id: 'cc-fe007',
    code: 'CC-FE007',
    name: 'Projeto de Interface',
    familia: 'Front-end',
    description: 'Uma tela inteira do começo ao fim, com o que as veredas anteriores ensinaram.',
    /*
      O requisito 1 pede só a CC-FE006, e a origem é ela: a agenda é uma
      aplicação React, e o resto — TypeScript, CSS, Git — chega pelas
      exigências dela. O id é o que o cartão anunciado já tinha.
    */
    origem: 'CC-FE006',
    preRequisitos: ['cc-fe006'],
    mostraResultado: true,
    modulos: MODULOS_DO_PROJETO_DE_INTERFACE,
  },

  /* ── Mobile ── */
  {
    id: 'cc-mb001',
    code: 'CC-MB001',
    name: 'Dart',
    familia: 'Mobile',
    description: 'A linguagem do Flutter: o suficiente dela para escrever um aplicativo.',
    /*
      O requisito 1 pede a CC004, e só recomenda a CC-FE005: a vereda se apoia
      no Python com classes e arquivos, e os tipos ela mesma ensina. A origem é
      a CC004, de onde ela continua. O id é o que o cartão anunciado já tinha.
    */
    origem: 'CC004',
    preRequisitos: ['cc004'],
    mostraResultado: true,
    modulos: MODULOS_DE_DART,
  },
  {
    id: 'cc-mb002',
    code: 'CC-MB002',
    name: 'Flutter',
    familia: 'Mobile',
    description: 'Um aplicativo que roda no Android e no iPhone a partir do mesmo código.',
    /* O requisito 1 pede a CC-MB001, e é dela que a vereda continua: todo
       widget é uma classe Dart. O id é o que o cartão anunciado já tinha. */
    origem: 'CC-MB001',
    preRequisitos: ['cc-mb001'],
    mostraResultado: true,
    modulos: MODULOS_DE_FLUTTER,
  },
  {
    id: 'cc-mb003',
    code: 'CC-MB003',
    name: 'Kotlin',
    familia: 'Mobile',
    description: 'A linguagem com que se escreve para Android sem camada nenhuma no meio.',
    /* O requisito 1 pede a CC-MB002: comparar nativo e multiplataforma, no
       requisito 3, só se faz depois de ter feito os dois. O id é o que o
       cartão anunciado já tinha. */
    origem: 'CC-MB002',
    preRequisitos: ['cc-mb002'],
    mostraResultado: true,
    modulos: MODULOS_DE_KOTLIN,
  },
  {
    id: 'cc-mb004',
    code: 'CC-MB004',
    name: 'Swift',
    familia: 'Mobile',
    description: 'A linguagem com que se escreve para iPhone sem camada nenhuma no meio.',
    /* O requisito 1 pede a CC-MB002: quem chega já fez um app que roda no
       iPhone, e aqui faz o mesmo caminho na língua dele. O id é o que o
       cartão anunciado já tinha. */
    origem: 'CC-MB002',
    preRequisitos: ['cc-mb002'],
    mostraResultado: true,
    modulos: MODULOS_DE_SWIFT,
  },
  {
    id: 'cc-mb005',
    code: 'CC-MB005',
    name: 'Projeto Mobile',
    familia: 'Mobile',
    description: 'Um aplicativo de verdade, instalado no telefone e usado por alguém do clube.',
    /* O requisito 1 pede a CC-MB002, e recomenda a CC-MB003 ou a CC-MB004: a
       pessoa escolhe a plataforma do projeto, e a CC-MB002 é a que todas as
       escolhas pressupõem. O id é o que o cartão anunciado já tinha. */
    origem: 'CC-MB002',
    preRequisitos: ['cc-mb002'],
    mostraResultado: true,
    modulos: MODULOS_DO_PROJETO_MOBILE,
  },

  /* ── Back-end ── */
  {
    id: 'cc-be001',
    code: 'CC-BE001',
    name: 'Node',
    familia: 'Back-end',
    description: 'JavaScript fora do navegador: um servidor que responde ao que a página pede.',
    /*
      O requisito 1 pede duas: a CC005, porque os dados vão para um banco e as
      consultas são as de lá, e a CC-FE003, porque o servidor é JavaScript no
      mesmo Node do terminal. A origem é a de JavaScript, de onde a vereda
      continua — o programa que terminava passa a esperar pedidos. O id é o
      que o cartão anunciado já tinha.
    */
    origem: 'CC-FE003',
    preRequisitos: ['cc005', 'cc-fe003'],
    mostraResultado: true,
    modulos: MODULOS_DE_NODE,
  },
  {
    id: 'cc-be002',
    code: 'CC-BE002',
    name: 'C#',
    familia: 'Back-end',
    description: 'A linguagem da plataforma .NET, e o que se constrói com ela do lado do servidor.',
    /*
      O requisito 1 pede duas: a CC004, porque o C# é comparado o tempo todo
      com o Python que a pessoa já escreve — é dali que vem a diferença entre
      tipagem estática e dinâmica —, e a CC005, porque o servidor do fim
      guarda os dados num banco. A origem é a de Python, de onde a vereda
      continua. O id é o que o cartão anunciado já tinha.
    */
    origem: 'CC004',
    preRequisitos: ['cc004', 'cc005'],
    mostraResultado: true,
    modulos: MODULOS_DE_CSHARP,
  },
  {
    id: 'cc-be003',
    code: 'CC-BE003',
    name: 'Java',
    familia: 'Back-end',
    description: 'A linguagem que sustenta boa parte dos sistemas grandes que existem hoje.',
    /*
      O requisito 1 pede duas: a CC004, porque o Java é comparado o tempo todo
      com o Python que a pessoa já escreve — o compilador que lê tudo antes, a
      classe que o Python deixava opcional —, e a CC005, porque o aplicativo
      do fim guarda os dados num banco. A origem é a de Python, de onde a
      vereda continua. O id é o que o cartão anunciado já tinha.
    */
    origem: 'CC004',
    preRequisitos: ['cc004', 'cc005'],
    mostraResultado: true,
    modulos: MODULOS_DE_JAVA,
  },
  {
    id: 'cc-be004',
    code: 'CC-BE004',
    name: 'Pandas',
    familia: 'Back-end',
    description: 'Ler uma planilha por programa e fazer perguntas a ela que o Excel não responde sozinho.',
    /*
      O requisito 1 pede duas: a CC004, porque o pandas é Python e a vereda
      não ensina Python de novo, e a CC005, porque o dado que chega por
      consulta SQL é o SQL de lá. A origem é a de Python, de onde a vereda
      continua. O id é o que o cartão anunciado já tinha.
    */
    origem: 'CC004',
    preRequisitos: ['cc004', 'cc005'],
    mostraResultado: true,
    modulos: MODULOS_DE_PANDAS,
  },
  {
    id: 'cc-be005',
    code: 'CC-BE005',
    name: 'R',
    familia: 'Back-end',
    description: 'Estatística e gráfico feitos por código, do jeito que a pesquisa faz.',
    /*
      O requisito 1 pede a CC-BE004: a análise de dados já foi feita uma vez,
      no pandas, e a vereda ensina a estatística que ela deixou de fora. A
      origem é a de Pandas, de onde a vereda continua. O id é o que o cartão
      anunciado já tinha.
    */
    origem: 'CC-BE004',
    preRequisitos: ['cc-be004'],
    mostraResultado: true,
    modulos: MODULOS_DE_R,
  },
  {
    id: 'cc-be006',
    code: 'CC-BE006',
    name: 'Projeto de Servidor',
    familia: 'Back-end',
    description: 'Um serviço que guarda dados e responde a pedidos, publicado e funcionando.',
    /*
      O requisito 1 pede a CC006 e, conforme a modalidade, uma das cinco
      veredas de Back-end: a CC-BE001, a CC-BE002 ou a CC-BE003 para o
      Serviço, a CC-BE004 ou a CC-BE005 para os Dados. A CC006 vai em
      `preRequisitos`; as cinco, em `umaDestas`. A origem é a CC006, que é a
      única exigida de todo mundo. O id é o que o cartão anunciado já tinha.
    */
    origem: 'CC006',
    preRequisitos: ['cc006'],
    umaDestas: ['cc-be001', 'cc-be002', 'cc-be003', 'cc-be004', 'cc-be005'],
    mostraResultado: false,
    modulos: MODULOS_DO_PROJETO_DE_SERVIDOR,
  },

  /* ── Sistemas ── */
  {
    id: 'cc-si001',
    code: 'CC-SI001',
    name: 'C',
    familia: 'Sistemas',
    description: 'A linguagem que fala perto da máquina: memória, ponteiro e o que o computador faz de fato.',
    /*
      O requisito 1 pede a CC004 Python Avançado: o C é comparado o tempo todo
      com o Python que a pessoa já escreve — o compilador que lê tudo antes, a
      lista que por dentro é um bloco de endereços, o coletor de lixo que o C
      não tem. A origem é a de Python, de onde a vereda continua. O id é o
      que o cartão anunciado já tinha.
    */
    origem: 'CC004',
    preRequisitos: ['cc004'],
    mostraResultado: true,
    modulos: MODULOS_DE_C,
  },
  {
    id: 'cc-si002',
    code: 'CC-SI002',
    name: 'C++',
    familia: 'Sistemas',
    description: 'Programa rápido e organizado ao mesmo tempo — é com ela que se fazem jogos e motores.',
    /*
      O requisito 1 pede a CC-SI001 C: cada novidade do C++ é apresentada
      como a resposta a um defeito que a pessoa viu lá — o campo aberto, o
      vetor de tamanho chutado, o free esquecido. A origem é a de C, de onde
      a vereda continua. O id é o que o cartão anunciado já tinha.
    */
    origem: 'CC-SI001',
    preRequisitos: ['cc-si001'],
    mostraResultado: true,
    modulos: MODULOS_DE_CPP,
  },
  {
    id: 'cc-si003',
    code: 'CC-SI003',
    name: 'Go',
    familia: 'Sistemas',
    description: 'Escrever programas que fazem várias coisas ao mesmo tempo sem virar bagunça.',
    /*
      O requisito 1 pede a CC-SI001 C: o Go é compilado e vira um executável
      como o C, e a vereda apresenta o que ele deixa de fora — o free
      esquecido, o erro que se perde calado — antes do que ele acrescenta, as
      rotinas e os canais. A origem é a de C. O id é o que o cartão anunciado
      já tinha.
    */
    origem: 'CC-SI001',
    preRequisitos: ['cc-si001'],
    mostraResultado: true,
    modulos: MODULOS_DE_GO,
  },
  {
    id: 'cc-si004',
    code: 'CC-SI004',
    name: 'Rust',
    familia: 'Sistemas',
    description: 'A linguagem que recusa compilar o erro de memória, em vez de deixá-lo para o usuário achar.',
    /*
      O requisito 1 pede a CC-SI001 C, e o requisito 5 reescreve em Rust a
      lista de chamada do módulo 8 de lá: a vereda inteira é sobre o que o
      Valgrind achava rodando e o rustc recusa antes. A origem é a de C. O id
      é o que o cartão anunciado já tinha.
    */
    origem: 'CC-SI001',
    preRequisitos: ['cc-si001'],
    mostraResultado: true,
    modulos: MODULOS_DE_RUST,
  },
  {
    id: 'cc-si005',
    code: 'CC-SI005',
    name: 'Projeto de Sistema',
    familia: 'Sistemas',
    description: 'Um programa que roda perto da máquina e resolve algo real, medido e ajustado.',
    /*
      O requisito 1 pede uma das três veredas compiladas — a CC-SI002 C++, a
      CC-SI003 Go ou a CC-SI004 Rust —, e a linguagem do projeto é a da que a
      pessoa concluiu. As três vão em `umaDestas`, e nenhuma é obrigatória de
      todo mundo, então a origem é a CC-SI001 C, de onde as três saem. O id é
      o que o cartão anunciado já tinha.
    */
    origem: 'CC-SI001',
    umaDestas: ['cc-si002', 'cc-si003', 'cc-si004'],
    mostraResultado: false,
    modulos: MODULOS_DO_PROJETO_DE_SISTEMA,
  },

  /* ── Infraestrutura ── */
  {
    id: 'cc-ie001',
    code: 'CC-IE001',
    name: 'Bash',
    familia: 'Infraestrutura',
    description: 'Automatizar no terminal o que ninguém quer repetir à mão todo dia.',
    /*
      O requisito 1 pede a CC003 Terminal e Git, onde o terminal apareceu
      para andar entre pastas e versionar. Aqui ele vira ferramenta: o cano,
      a expressão regular, o script e o cron. O id é o que o cartão
      anunciado já tinha.
    */
    origem: 'CC003',
    preRequisitos: ['cc003'],
    mostraResultado: true,
    modulos: MODULOS_DE_BASH,
  },
  {
    id: 'cc-ie002',
    code: 'CC-IE002',
    name: 'Docker',
    familia: 'Infraestrutura',
    description: 'Empacotar o programa com tudo de que ele precisa, para rodar igual em qualquer lugar.',
    /*
      O requisito 1 pede a CC006, onde se escreveu o almoxarifado, e a
      CC-IE001, onde o terminal virou ferramenta. Aqui o almoxarifado vai numa
      imagem, ganha um banco ao lado, é conferido a cada push e chega a outra
      pessoa que só tem o Docker. O id é o que o cartão anunciado já tinha.
    */
    origem: 'CC-IE001',
    preRequisitos: ['cc006', 'cc-ie001'],
    mostraResultado: true,
    modulos: MODULOS_DE_DOCKER,
  },
  {
    id: 'cc-ie003',
    code: 'CC-IE003',
    name: 'Projeto de Implantação',
    familia: 'Infraestrutura',
    description: 'Pôr no ar o que foi construído, e mantê-lo no ar quando alguém usar.',
    /*
      O requisito 1 pede a CC-IE002, onde o almoxarifado foi numa imagem com o
      banco ao lado. Aqui ele vai para um servidor público, com nome, cadeado,
      esteira, cópia de madrugada e um manual que o devolve quando o servidor
      some. O id é o que o cartão anunciado já tinha.
    */
    origem: 'CC-IE002',
    preRequisitos: ['cc-ie002'],
    mostraResultado: true,
    modulos: MODULOS_DA_IMPLANTACAO,
  },
];

/**
 * A ordem em que as famílias aparecem no painel.
 *
 * Escrita aqui, e não deduzida da lista: as famílias têm um percurso entre
 * elas — Base primeiro, projeto por último dentro de cada uma —, e ordem
 * alfabética poria Infraestrutura antes de Base.
 */
export const FAMILIAS_DE_VEREDA = [
  'Base', 'Escritório', 'Design',
  'Front-end', 'Mobile', 'Back-end', 'Sistemas', 'Infraestrutura',
];

/** As veredas agrupadas, na ordem das famílias. */
/**
 * De onde a vereda saiu, com a palavra certa.
 *
 * `origem` guarda um código, e nem todo código é de trilha: a de CSS sai da de
 * HTML, e a de Python sai da de blocos. A tela dizia "saiu da trilha CC-FE001"
 * de uma vereda — e chamar de trilha o que não é ensina errado justamente sobre
 * a distinção que a plataforma passou meses estabelecendo.
 */
export const textoDaOrigem = (origem: string): string =>
  (VEREDAS.some(v => v.code === origem) ? `da vereda ${origem}` : `da trilha ${origem}`);

/**
 * A vereda exigida antes desta já foi concluída?
 *
 * Sem pré-requisito, está sempre liberada. É esta função — e não um módulo
 * dentro da vereda pedindo que a pessoa faça a outra antes — que cumpre a
 * exigência: a plataforma já sabe a resposta. É a irmã de `preRequisitoCumprido`
 * das trilhas, e a única diferença é que aqui se pergunta por id.
 */
export function preRequisitoDaVeredaCumprido(
  vereda: Vereda,
  concluida: (id: string) => boolean,
): boolean {
  return veredasQueFaltamAntes(vereda, concluida).length === 0 && alternativasQueFaltam(vereda, concluida).length === 0;
}

/**
 * As veredas de `umaDestas`, quando nenhuma delas foi concluída — e nada
 * quando uma foi. A tela as nomeia todas, ligadas por "ou": dizer só que
 * falta uma mandaria a pessoa adivinhar quais servem.
 */
export function alternativasQueFaltam(
  vereda: Vereda,
  concluida: (id: string) => boolean,
): Vereda[] {
  const ids = vereda.umaDestas ?? [];
  if (ids.length === 0 || ids.some(id => concluida(id))) return [];
  return ids.map(id => VEREDAS.find(v => v.id === id)).filter((v): v is Vereda => v !== undefined);
}

/**
 * Quais das exigidas ainda não foram concluídas.
 *
 * A tela precisa disto, e não de um sim ou não: o cartão bloqueado diz **qual**
 * é a chave, e com três exigências dizer "conclua a anterior" seria mandar
 * alguém procurar qual das três falta.
 */
export function veredasQueFaltamAntes(
  vereda: Vereda,
  concluida: (id: string) => boolean,
): Vereda[] {
  return (vereda.preRequisitos ?? [])
    .filter(id => !concluida(id))
    /* Pelo id, que é o que nunca muda — e o que não existir some da lista em
       vez de virar um cartão sem nome. `veredas.test.ts` cobra que toda
       exigência aponte para vereda de verdade, então some é hipótese. */
    .map(id => VEREDAS.find(v => v.id === id))
    .filter((v): v is Vereda => v !== undefined);
}

export function veredasPorFamilia() {
  return FAMILIAS_DE_VEREDA
    .map(nome => ({ nome, veredas: VEREDAS.filter(v => v.familia === nome) }))
    .filter(f => f.veredas.length > 0);
}

/** As que já se pode percorrer. É delas que se cobra insígnia. */
export function veredasAbertas(): Vereda[] {
  return VEREDAS.filter(v => !v.emConstrucao);
}

/**
 * As que têm conteúdo escrito, publicadas ou não.
 *
 * É contra esta lista que a qualidade é conferida, e não contra as abertas.
 * O conteúdo entra por partes — uma vereda de sete módulos leva vários dias —,
 * e enquanto ela está `emConstrucao` nenhuma trava a olhava: laboratório
 * abrindo resolvido, verificação sem passo a passo e questão repetida só
 * seriam reprovados no dia em que ela abrisse, com tudo já escrito.
 *
 * Insígnia e certificado continuam saindo de `veredasAbertas()`: prometer
 * prêmio por percurso que ninguém pode percorrer é outra coisa.
 */
export function veredasComConteudo(): Vereda[] {
  return VEREDAS.filter(v => licoesDaVereda(v).length > 0);
}

/**
 * Acha a vereda pelo código da tela ou pela chave interna.
 *
 * A rota usa o código — `/vereda/CC-FE001` —, que é o que a pessoa vê e
 * compartilha. A chave interna continua servindo a quem guardou um link antigo.
 */
export function getVereda(qual: string | undefined): Vereda | undefined {
  if (!qual) return undefined;
  const procurado = qual.toLowerCase();
  return VEREDAS.find(v => v.code.toLowerCase() === procurado || v.id === procurado);
}

/** Todas as lições, na ordem em que se percorre, sabendo de que módulo são. */
export function licoesDaVereda(vereda: Vereda) {
  return vereda.modulos.flatMap(m =>
    m.licoes.map(l => ({ ...l, modulo: m.titulo, moduloId: m.id })));
}

export function getLicaoDaVereda(vereda: Vereda, licaoId: string | undefined) {
  return licoesDaVereda(vereda).find(l => l.id === licaoId);
}

/** As questões de uma vereda, para as travas de qualidade. */
export function questoesDaVereda(vereda: Vereda): Question[] {
  return licoesDaVereda(vereda).flatMap(l => (l.tipo === 'teoria' ? l.questoes : []));
}

/** Só os tópicos, na ordem — é o que o leitor desenha. */
export function topicosDaVereda(vereda: Vereda) {
  return licoesDaVereda(vereda).flatMap(l =>
    l.tipo === 'teoria'
      ? l.topicos.map(t => ({ ...t, licao: l.titulo, licaoId: l.id, modulo: l.modulo }))
      : []);
}

/**
 * A insígnia de cada vereda.
 *
 * Como a das trilhas completas: o código sai do id, e a próxima vereda entra
 * sozinha. O que continua sendo à mão é semear a linha na tabela — insígnia
 * que não existe lá é ignorada sem erro e sem prêmio.
 */
export function codigoDaInsigniaDaVereda(id: string): string {
  /* Só letras e números: o código da insígnia é `[a-z0-9_]`, e um id como
     `cc-fe002` traria um hífen que a tabela não aceita. */
  return `vereda_${id.replace(/[^a-z0-9]/g, '')}`;
}

/** O começo do código de toda insígnia de laboratório de vereda. */
export const PREFIXO_DA_INSIGNIA_DE_LABORATORIO_DE_VEREDA = 'lab_vereda_';

/**
 * A insígnia de cada laboratório de vereda.
 *
 * Todo laboratório concluído rende uma conquista, e o de vereda não é exceção:
 * a insígnia da vereda inteira só cai quando tudo está vencido, e quem fez
 * sete laboratórios de doze ficava sem nada na estante dizendo isso. O código
 * sai do **id** da vereda e do **id** da lição, que nunca mudam — o `code` da
 * tela pode ser renomeado sem que ninguém perca a insígnia, pela mesma razão
 * escrita em `codigoDaInsigniaDaVereda`.
 *
 * O prefixo não é o `lab_` sozinho dos laboratórios de trilha: aqueles
 * nascem de um `LabType`, e a trava que cobra que todo `lab_<tipo>` tenha
 * laboratório no currículo das trilhas acusaria estes de órfãos.
 */
export function codigoDaInsigniaDoLaboratorioDeVereda(veredaId: string, licaoId: string): string {
  const limpo = (s: string) => s.replace(/[^a-z0-9]/g, '');
  return `${PREFIXO_DA_INSIGNIA_DE_LABORATORIO_DE_VEREDA}${limpo(veredaId)}_${limpo(licaoId)}`;
}

/** É insígnia de laboratório de vereda? */
export function ehInsigniaDeLaboratorioDeVereda(code: string): boolean {
  return code.startsWith(PREFIXO_DA_INSIGNIA_DE_LABORATORIO_DE_VEREDA);
}
