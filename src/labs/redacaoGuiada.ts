/*
 * O roteiro da redação guiada — a redação montada aos poucos, por perguntas.
 *
 * O laboratório anterior entregava uma caixa de texto vazia e pedia 250
 * palavras sobre a história dos computadores. Para quem tem dez anos isso não é
 * uma tarefa de escrita: é uma parede. O que acontece na prática é copiar da
 * primeira página que a busca devolver.
 *
 * Aqui a mesma redação nasce de oito perguntas curtas. Cada uma pede uma
 * pesquisa pequena e uma resposta de duas ou três frases; ao final, as respostas
 * são unidas num texto único. O desbravador escreve o tempo todo — o que muda é
 * que ele nunca encara a folha em branco.
 *
 * ── Onde moram os fatos ──────────────────────────────────────────────────
 * Este arquivo traz só o que a tela precisa: a pergunta, o que pesquisar e o
 * tamanho mínimo. Os fatos contra os quais a resposta é conferida ficam na Edge
 * Function, e de propósito: se viessem daqui, o navegador poderia mandar fatos
 * inventados junto da resposta e o validador aprovaria qualquer coisa. O
 * servidor conhece as etapas pelo `id`, e recusa validar id que não conheça.
 */

export interface EtapaRedacao {
  id: string;
  /** Rótulo curto, para a trilha de etapas no topo. */
  titulo: string;
  pergunta: string;
  /** O que procurar antes de responder. */
  paraPesquisar: string;
  /** Mostra o formato esperado sem entregar o conteúdo. */
  exemplo: string;
  /**
   * Quanto a etapa pede.
   *
   * A soma dos mínimos precisa alcançar `minPalavrasTotal` — há teste para
   * isso. Enquanto não alcançava, dava para cumprir as oito etapas, ver "8 de 8
   * prontas" na tela e mesmo assim não conseguir montar o texto, sem que nada
   * explicasse o que faltava.
   */
  minPalavras: number;
  /**
   * Etapa de opinião: não há fato a conferir, e o validador só olha se a
   * resposta fala do assunto. Exigir precisão factual de "o que você acha"
   * seria reprovar a pessoa por pensar.
   */
  opiniao?: boolean;
}

export interface RoteiroRedacao {
  titulo: string;
  introducao: string;
  /** O mínimo do documento oficial, contado sobre o que a pessoa escreveu. */
  minPalavrasTotal: number;
  etapas: EtapaRedacao[];
}

export const ROTEIROS: Record<string, RoteiroRedacao> = {
  AP034: {
    titulo: 'História da Internet',
    introducao:
      'Você vai montar seu relatório respondendo oito perguntas. Pesquise cada uma antes de responder, '
      + 'escreva com suas palavras, e no fim o texto todo é montado a partir do que você escreveu.',
    /* O documento oficial pede de 250 a 300 palavras. O portão fica no piso
       dele; os mínimos das etapas somam 310, então quem cumpre as oito passa
       do topo da faixa sem precisar contar nada. */
    minPalavrasTotal: 250,
    etapas: [
      {
        id: 'por-que',
        titulo: 'Por que a rede nasceu',
        pergunta: 'Por que se quis ligar computadores em rede? Diga qual problema isso resolvia.',
        paraPesquisar: 'Procure por "ARPANET" e "compartilhar computadores". Veja quem pagou a pesquisa e o que se queria resolver.',
        exemplo: 'Nos anos ... , computadores eram ... . Ligá-los em rede permitiria ... , e por isso ...',
        minPalavras: 35,
      },
      {
        id: 'arpanet',
        titulo: 'A primeira rede',
        pergunta: 'Qual foi a primeira rede a funcionar, em que ano, e o que aconteceu na primeira mensagem enviada?',
        paraPesquisar: 'Procure por "ARPANET 1969", "primeira mensagem" e "UCLA Stanford". Anote o ano e o que deu errado na primeira tentativa.',
        exemplo: 'A ... entrou no ar em ... . A primeira mensagem seria ... , mas ...',
        minPalavras: 40,
      },
      {
        id: 'lingua-comum',
        titulo: 'A língua comum',
        pergunta: 'O que é o TCP/IP e por que ele foi tão importante? Cite quem o criou.',
        paraPesquisar: 'Procure por "TCP/IP", "Vinton Cerf" e "Robert Kahn". Veja por que redes diferentes não conseguiam conversar antes dele.',
        exemplo: 'O ... é ... , criado por ... e ... . Antes dele, cada rede ... , e por isso ...',
        minPalavras: 40,
      },
      {
        id: 'web',
        titulo: 'A Web, que não é a internet',
        pergunta: 'Quem inventou a World Wide Web, quando, e o que ela acrescentou à internet que já existia?',
        paraPesquisar: 'Procure por "Tim Berners-Lee", "CERN" e "primeiro site". Veja a diferença entre a internet e a Web.',
        exemplo: 'Em ... , ... criou a Web no ... . A internet já existia, mas a Web trouxe ...',
        minPalavras: 40,
      },
      {
        id: 'navegador',
        titulo: 'A janela para a Web',
        pergunta: 'O que é um navegador, e qual foi um dos primeiros a deixar a Web fácil de usar?',
        paraPesquisar: 'Procure por "Mosaic", "Netscape" e "navegador". Veja o que mudou quando as páginas passaram a mostrar imagens.',
        exemplo: 'Um navegador serve para ... . O ... , de ... , foi um dos primeiros a ...',
        minPalavras: 35,
      },
      {
        id: 'brasil',
        titulo: 'A internet chega ao Brasil',
        pergunta: 'Quando a internet chegou ao Brasil e quando ela passou a ser aberta ao público em geral?',
        paraPesquisar: 'Procure por "internet no Brasil", "RNP" e "1995". Veja a diferença entre o uso nas universidades e a abertura comercial.',
        exemplo: 'No Brasil, a internet começou em ... , usada por ... . Em ... ela foi aberta para ...',
        minPalavras: 40,
      },
      {
        id: 'hoje',
        titulo: 'A internet hoje',
        pergunta: 'Como usamos a internet hoje? Fale do celular e de pelo menos duas coisas que se fazem por ela.',
        paraPesquisar: 'Pense em mensagens, vídeo, escola e banco. Procure quantas pessoas no mundo estão conectadas hoje.',
        exemplo: 'Hoje a maior parte das pessoas acessa por ... . Dá para ... e também ...',
        minPalavras: 40,
      },
      {
        id: 'mudou',
        titulo: 'O que mudou para nós',
        pergunta: 'O que a internet mudou na vida das pessoas? Escreva o que você pensa sobre isso.',
        paraPesquisar: 'Aqui não precisa pesquisar: pense na sua escola, na sua casa e no seu clube, e escreva a sua opinião.',
        exemplo: 'Para mim, o que mais mudou foi ... , porque ... . No meu clube, por exemplo, ...',
        minPalavras: 40,
        opiniao: true,
      },
    ],
  },
  AP041: {
    titulo: 'História dos computadores',
    introducao:
      'Você vai montar seu relatório respondendo oito perguntas. Pesquise cada uma antes de responder, '
      + 'escreva com suas palavras, e no fim o texto todo é montado a partir do que você escreveu.',
    minPalavrasTotal: 250,
    etapas: [
      {
        id: 'antes',
        titulo: 'Antes do computador',
        pergunta: 'Como as pessoas faziam contas antes de existir computador? Cite pelo menos um instrumento antigo e diga para que servia.',
        paraPesquisar: 'Procure por "ábaco", "quipu" e "régua de cálculo". Veja de quando eles são e quem os usava.',
        exemplo: 'Antes dos computadores, as pessoas usavam o ... , que servia para ... . Ele era usado por ...',
        minPalavras: 30,
      },
      {
        id: 'primeiras-maquinas',
        titulo: 'As primeiras máquinas',
        pergunta: 'Qual foi uma das primeiras máquinas de calcular, quem a inventou e em que ano?',
        paraPesquisar: 'Procure por "Pascalina", "Blaise Pascal" e "Leibniz". Anote o ano e o que a máquina conseguia fazer.',
        exemplo: 'Em ... , ... inventou a ... , uma máquina que conseguia ...',
        minPalavras: 30,
      },
      {
        id: 'programavel',
        titulo: 'A máquina programável',
        pergunta: 'Quem teve a ideia de uma máquina que seguisse instruções, e quem escreveu o primeiro programa da história?',
        paraPesquisar: 'Procure por "Charles Babbage", "máquina analítica" e "Ada Lovelace". Veja por que ela é chamada de primeira programadora.',
        exemplo: '... imaginou uma máquina que ... . Já ... escreveu ... , e por isso é considerada ...',
        minPalavras: 30,
      },
      {
        id: 'gigantes',
        titulo: 'Os computadores gigantes',
        pergunta: 'Como eram os primeiros computadores eletrônicos? Cite um deles e conte o tamanho ou o peso que tinha.',
        paraPesquisar: 'Procure por "ENIAC" e "Colossus". Anote o ano, o peso, e o que eram as válvulas que eles usavam.',
        exemplo: 'O ... , de ... , pesava ... e ocupava ... . Ele funcionava com ... , que ...',
        minPalavras: 35,
      },
      {
        id: 'encolheu',
        titulo: 'O que fez tudo encolher',
        pergunta: 'O que foi inventado que permitiu aos computadores ficarem menores e mais baratos?',
        paraPesquisar: 'Procure por "transistor", "circuito integrado" e "microprocessador". Veja o ano de cada um.',
        exemplo: 'Em ... foi inventado o ... , que substituiu ... . Depois veio o ... , que permitiu ...',
        minPalavras: 30,
      },
      {
        id: 'pessoal',
        titulo: 'O computador em casa',
        pergunta: 'Como o computador saiu das empresas e chegou à casa das pessoas? Cite pelo menos um computador pessoal famoso.',
        paraPesquisar: 'Procure por "Apple II", "IBM PC" e "computador pessoal". Veja o ano e por que eles mudaram tudo.',
        exemplo: 'O ... , lançado em ... , foi um dos primeiros a ... . A partir dali, as famílias puderam ...',
        minPalavras: 35,
      },
      {
        id: 'hoje',
        titulo: 'O computador hoje',
        pergunta: 'Como são os computadores hoje em dia? Fale dos aparelhos que usamos agora.',
        paraPesquisar: 'Pense em notebook, tablet e celular. Procure comparar a potência de um celular de hoje com a do ENIAC.',
        exemplo: 'Hoje os computadores são ... . Um celular comum consegue ... , muito mais do que ...',
        minPalavras: 30,
      },
      {
        id: 'mudou',
        titulo: 'O que mudou para nós',
        pergunta: 'O que os computadores mudaram na vida das pessoas? Escreva o que você pensa sobre isso.',
        paraPesquisar: 'Aqui não precisa pesquisar: pense na sua escola, na sua casa e no seu clube, e escreva a sua opinião.',
        exemplo: 'Para mim, o que mais mudou foi ... , porque ... . Na minha escola, por exemplo, ...',
        minPalavras: 40,
        opiniao: true,
      },
    ],
  },
  /*
    AP045 — a mesma forma do relatório da AP041, com um assunto em quatro
    partes em vez de uma linha do tempo só. Os oito ids são os mesmos do
    servidor (supabase/functions/ai-gateway/redacao.ts); redacaoGuiada.test.ts
    reprova a divergência.

    Os mínimos somam 355, acima das 350 que o documento pede: quem cumprir as
    oito etapas passa do piso sem precisar contar palavra nenhuma.
  */
  AP045: {
    titulo: 'A evolução da computação',
    introducao:
      'Você vai montar seu relatório respondendo oito perguntas sobre quatro áreas: inteligência artificial, '
      + 'mundo virtual, internet e intranets. Pesquise cada uma antes de responder, escreva com suas palavras, '
      + 'e no fim o texto todo é montado a partir do que você escreveu.',
    minPalavrasTotal: 350,
    etapas: [
      {
        id: 'ia-o-que-e',
        titulo: 'O nascimento da IA',
        pergunta: 'O que é inteligência artificial, e qual foi uma aplicação antiga que ficou famosa por vencer um humano num jogo?',
        paraPesquisar: 'Procure por "inteligência artificial Dartmouth 1956" e por "Deep Blue Kasparov". Veja o ano de cada um e como a IA daquela época funcionava.',
        exemplo: 'Inteligência artificial é ... . O termo nasceu em ... , numa conferência em ... . Em ... , o programa ... venceu ...',
        minPalavras: 45,
      },
      {
        id: 'ia-hoje',
        titulo: 'A IA que cria coisas novas',
        pergunta: 'O que mudou na inteligência artificial nos últimos anos, e o que é uma IA generativa?',
        paraPesquisar: 'Procure por "aprendizado de máquina", "IA generativa" e "ChatGPT 2022". Veja a diferença entre reconhecer um padrão e criar algo novo.',
        exemplo: 'A partir de ... , a IA passou a ... . Em ... , o ... popularizou a IA generativa, que é capaz de ...',
        minPalavras: 45,
      },
      {
        id: 'mundo-virtual-o-que-e',
        titulo: 'O nascimento do mundo virtual',
        pergunta: 'O que é um mundo virtual (realidade virtual), e qual foi um dos primeiros aparelhos a tentar essa experiência?',
        paraPesquisar: 'Procure por "Sensorama 1962" e por "Oculus Rift 2012". Veja o que cada aparelho tentava simular.',
        exemplo: 'Um mundo virtual é ... . Um dos primeiros aparelhos foi o ... , de ... , que simulava ...',
        minPalavras: 45,
      },
      {
        id: 'mundo-virtual-hoje',
        titulo: 'Para que serve hoje',
        pergunta: 'Para que os mundos virtuais são usados hoje, além dos jogos? Cite pelo menos um exemplo.',
        paraPesquisar: 'Procure por "realidade virtual treinamento" e por "metaverso". Pense em áreas como educação, saúde ou reuniões de trabalho.',
        exemplo: 'Além dos jogos, mundos virtuais são usados em ... , como no caso de ... . O termo "metaverso" nomeia ...',
        minPalavras: 45,
      },
      {
        id: 'internet-evolucao',
        titulo: 'Da linha telefônica ao celular',
        pergunta: 'Como a internet mudou desde que surgiu até hoje, em termos de velocidade e forma de acesso?',
        paraPesquisar: 'Procure por "internet discada", "banda larga no Brasil" e "acesso à internet por celular CGI.br". Veja o que mudou de velocidade e de aparelho.',
        exemplo: 'No começo, a internet era ... e chegava a ... . Depois vieram ... , e hoje a maior parte das pessoas acessa por ...',
        minPalavras: 45,
      },
      {
        id: 'internet-uso',
        titulo: 'O que mudou no uso',
        pergunta: 'O que mudou na forma como as pessoas usam a internet no dia a dia, desde os primeiros anos até hoje?',
        paraPesquisar: 'Procure por "redes sociais" e "streaming". Pense em como as pessoas usavam a internet antes, e o que fazem com ela agora.',
        exemplo: 'Antes, a internet servia principalmente para ... . Hoje ela também serve para ... , por causa de ...',
        minPalavras: 45,
      },
      {
        id: 'intranet',
        titulo: 'A rede de portas fechadas',
        pergunta: 'O que é uma intranet, e em que ela se parece e se diferencia da internet?',
        paraPesquisar: 'Procure por "intranet definição" e "extranet". Veja quem pode acessar uma intranet, e para que uma empresa usa isso.',
        exemplo: 'Uma intranet é ... , parecida com a internet porque ... , mas diferente porque ...',
        minPalavras: 45,
      },
      {
        id: 'opiniao',
        titulo: 'O que você acha',
        pergunta: 'Na sua opinião, qual dessas quatro áreas vai mudar mais a vida das pessoas nos próximos anos? Explique por quê.',
        paraPesquisar: 'Aqui não precisa pesquisar: releia o que você escreveu nas etapas anteriores e escreva a sua opinião.',
        exemplo: 'Na minha opinião, a área que mais vai mudar é ... , porque ... . Um exemplo do meu dia a dia é ...',
        minPalavras: 40,
        opiniao: true,
      },
    ],
  },
  /*
    A CC001 é a primeira vereda a usar a redação guiada.

    Os oito ids são os mesmos do servidor, e têm de ser: uma etapa que a tela
    mostra e o servidor não conhece é recusada na hora de conferir, e a pessoa
    leva "Etapa desconhecida" depois de já ter escrito. `redacao.test.ts`
    percorre todos os roteiros e reprova a divergência.

    Os mínimos somam 300, acima das 250 que o documento pede: quem cumprir as
    oito etapas passa do piso sem precisar contar palavra nenhuma.
  */
  CC001: {
    titulo: 'De onde vieram os blocos',
    introducao:
      'Você vai montar seu relatório respondendo oito perguntas. Pesquise cada uma antes de responder, '
      + 'escreva com suas palavras, e no fim o texto todo é montado a partir do que você escreveu.',
    minPalavrasTotal: 250,
    etapas: [
      {
        id: 'o-que-e-algoritmo',
        titulo: 'O que é um algoritmo',
        pergunta: 'O que é um algoritmo? Explique com suas palavras.',
        paraPesquisar: 'Procure por "algoritmo definição" e por "al-Khwarizmi". Veja de onde vem a palavra e o que todo algoritmo precisa ter.',
        exemplo: 'Um algoritmo é ... . Ele precisa ter ... , e a palavra vem de ...',
        minPalavras: 35,
      },
      {
        id: 'no-dia-a-dia',
        titulo: 'Dois algoritmos sem computador',
        pergunta: 'Cite dois exemplos de algoritmo no seu dia a dia que não envolvam computador, e diga os passos de cada um.',
        paraPesquisar: 'Não precisa pesquisar: olhe para a sua rotina. Pense em coisas que você faz numa ordem que não dá para trocar.',
        exemplo: 'O primeiro é ... : primeiro eu ... , depois ... , e por fim ... . O segundo é ...',
        minPalavras: 35,
      },
      {
        id: 'antes-dos-blocos',
        titulo: 'Antes dos blocos',
        pergunta: 'Quem teve a ideia de ensinar crianças a programar, e qual foi a primeira linguagem feita para isso?',
        paraPesquisar: 'Procure por "linguagem Logo", "Seymour Papert" e "tartaruga do Logo". Veja o ano e o que a tartaruga fazia.',
        exemplo: 'A linguagem ... foi criada em ... por ... . Ela ficou conhecida por ... , que ...',
        minPalavras: 40,
      },
      {
        id: 'por-que-blocos',
        titulo: 'Por que blocos, e não texto',
        pergunta: 'Qual é a vantagem de programar arrastando blocos em vez de digitar o código?',
        paraPesquisar: 'Procure por "erro de sintaxe" e veja o que acontece quando falta um ponto e vírgula numa linguagem digitada.',
        exemplo: 'Com blocos, ... não pode acontecer, porque ... . Isso ajuda quem está começando porque ...',
        minPalavras: 40,
      },
      {
        id: 'scratch',
        titulo: 'O Scratch',
        pergunta: 'Quem criou o Scratch, quando, e para quem ele foi feito?',
        paraPesquisar: 'Procure por "Scratch MIT Media Lab", "Lifelong Kindergarten" e "Mitchel Resnick". Veja também de onde vem o nome.',
        exemplo: 'O Scratch foi criado por ... , em ... . O nome vem de ... , e ele foi feito para ...',
        minPalavras: 40,
      },
      {
        id: 'depois-do-scratch',
        titulo: 'O que veio depois',
        pergunta: 'Cite outro lugar onde a programação em blocos é usada hoje, além do Scratch.',
        paraPesquisar: 'Procure por "ScratchJr", "Blockly", "Hora do Código" e "micro:bit". Escolha um e veja para quem ele serve.',
        exemplo: 'Além do Scratch existe o ... , que serve para ... . Ele foi feito por ... e é usado em ...',
        minPalavras: 35,
      },
      {
        id: 'uma-vez-ou-esperando',
        titulo: 'Correr até o fim, ou ficar esperando',
        pergunta: 'Qual é a diferença entre um programa que executa uma vez do início ao fim e um programa que fica esperando a ação do usuário?',
        paraPesquisar: 'Procure por "programa orientado a eventos". Pense num jogo e num programa que só imprime um resultado e fecha.',
        exemplo: 'O primeiro tipo ... e então termina. O segundo ... , e só reage quando ... . Um exemplo de cada é ...',
        minPalavras: 45,
      },
      {
        id: 'o-que-voce-acha',
        titulo: 'O que você achou',
        pergunta: 'O que mais te surpreendeu no que você pesquisou, e o que você quer construir com o que aprender?',
        paraPesquisar: 'Aqui não há resposta certa: é a sua opinião. Releia o que você escreveu nas etapas anteriores antes de responder.',
        exemplo: 'O que mais me surpreendeu foi ... , porque eu achava que ... . Eu quero construir ...',
        minPalavras: 30,
        opiniao: true,
      },
    ],
  },
  /*
    O segundo texto da AP045, e o primeiro roteiro cuja chave é um projeto, e
    não uma trilha: `AP045` já é o relatório da evolução da computação.

    As quatro primeiras etapas são as quatro perguntas do recorte da pesquisa
    (`pesquisaDoBug.ts`), com os mesmos ids — é assim que a tela sabe quais
    fichas sugerir em cada uma. A última é a opinião, que não cita ficha.

    O documento oficial não pede tamanho nenhum; as 200 palavras são escolha
    nossa, e os mínimos das etapas somam 210.
  */
  'AP045-bug-do-milenio': {
    titulo: 'O bug do milênio',
    introducao:
      'Você vai escrever o relatório a partir das fichas que fez na pesquisa. Em cada etapa, marque as fichas '
      + 'em que a resposta se apoia e escreva com as suas palavras. No fim, as referências entram sozinhas.',
    minPalavrasTotal: 200,
    etapas: [
      {
        id: 'causa',
        titulo: 'Por que ele existia',
        pergunta: 'O que era o bug do milênio, e por que ele existia?',
        paraPesquisar: 'Use as suas fichas da pergunta "Por que o bug existia?". Explique a economia de memória e o que acontecia com o ano 2000.',
        exemplo: 'O bug do milênio era ... . Ele existia porque ... , e por isso o ano 2000 ...',
        minPalavras: 45,
      },
      {
        id: 'temor',
        titulo: 'O que se temia',
        pergunta: 'O que as pessoas temiam que acontecesse na virada de 1999 para 2000?',
        paraPesquisar: 'Use as fichas da pergunta "O que as pessoas temiam?". Diga que sistemas poderiam falhar e o que as pessoas fizeram por precaução.',
        exemplo: 'Na virada do ano, as pessoas tinham medo de que ... . Por isso, muitas ...',
        minPalavras: 45,
      },
      {
        id: 'correcao',
        titulo: 'O que foi feito',
        pergunta: 'O que governos e empresas fizeram para evitar o problema?',
        paraPesquisar: 'Use as fichas da pergunta "O que foi feito para evitar o problema?". Fale da correção dos programas, dos testes e do custo.',
        exemplo: 'Para evitar o problema, ... . Isso custou ... , e os sistemas foram testados ...',
        minPalavras: 45,
      },
      {
        id: 'resultado',
        titulo: 'O que aconteceu',
        pergunta: 'O que aconteceu de fato em 1º de janeiro de 2000? Diga também se é verdade que aviões caíram.',
        paraPesquisar: 'Use as fichas da pergunta "O que aconteceu de fato?", e a ficha que desmente a história dos aviões.',
        exemplo: 'Em 1º de janeiro de 2000, ... . Uma página dizia que ... , mas ...',
        minPalavras: 45,
      },
      {
        id: 'licao',
        titulo: 'O que essa história ensina',
        pergunta: 'O que o bug do milênio ensina sobre as decisões que se tomam ao criar um programa? Escreva o que você pensa.',
        paraPesquisar: 'Aqui não há ficha: é a sua opinião. Pense na economia de memória de 1970 e em quem pagou a conta em 1999.',
        exemplo: 'Para mim, o bug do milênio mostra que ... , porque ... .',
        minPalavras: 30,
        opiniao: true,
      },
    ],
  },
  /*
    O relatório da AP052, escrito das fichas da pesquisa da lição anterior
    (`pesquisaDasLinguagens.ts`). É o arranjo do bug do milênio: as quatro
    primeiras etapas são as quatro perguntas do recorte, com os mesmos ids, e a
    última é a opinião, que não cita ficha.

    O documento oficial também não pede tamanho aqui; as 200 palavras e os
    mínimos das etapas, que somam 210, são os mesmos da AP045.
  */
  /*
    O estudo de caso da AP049, escrito da sprint que a pessoa fez no
    laboratório anterior. As cinco partes são as da teoria do módulo 5, na
    ordem dela, e o diário da sprint fica ao lado de cada pergunta
    (`EstudoDeCasoLab`): o estudo conta um projeto que aconteceu, e é ali que
    ele aconteceu. A última parte é a única de opinião — o que a pessoa faria
    diferente.
  */
  AP049: {
    titulo: 'Estudo de caso: uma sprint em Scrum',
    introducao:
      'Você vai contar a sprint que planejou no laboratório anterior, em cinco partes. O diário da sprint fica '
      + 'ao lado de cada pergunta: escreva com as suas palavras, e no fim o estudo de caso é montado a partir delas.',
    minPalavrasTotal: 200,
    etapas: [
      {
        id: 'contexto',
        titulo: 'O contexto',
        pergunta: 'Que projeto era esse, para quem ele servia, e quem estava na equipe, com o papel de cada um?',
        paraPesquisar: 'No diário da sprint, ao lado: o projeto, as pessoas que usam o sistema e os três papéis do Scrum.',
        exemplo: 'O projeto era ... , para ... . Na equipe, ... era a Product Owner, ... ',
        minPalavras: 45,
      },
      {
        id: 'tecnica',
        titulo: 'A técnica, e por quê',
        pergunta: 'Que técnica ágil a equipe usou, e por que ela serve a esse tipo de projeto?',
        paraPesquisar: 'Releia, na teoria do módulo, em que tipo de trabalho o Scrum se aplica melhor, e compare com este projeto.',
        exemplo: 'A equipe usou o ... , porque o projeto era ... e ... ',
        minPalavras: 40,
      },
      {
        id: 'aplicacao',
        titulo: 'Como foi aplicada',
        pergunta: 'Como o Scrum foi aplicado? Conte o que se fez no backlog, na planning e na daily, com os nomes certos.',
        paraPesquisar: 'No diário: a meta, o Sprint Backlog com os pontos, a capacidade da equipe e o que apareceu na daily do segundo dia.',
        exemplo: 'O Product Backlog foi ordenado ... . Na planning, a meta foi ... . Na daily ... ',
        minPalavras: 50,
      },
      {
        id: 'resultado',
        titulo: 'O resultado',
        pergunta: 'O que ficou pronto no fim da sprint, o que não ficou, e por quê? O que aconteceu na review?',
        paraPesquisar: 'No diário: o que ficou pronto, o que não ficou, e o pedido da diretora na review.',
        exemplo: 'Ficaram prontos ... . Não ficou pronto ... , porque ... . Na review ... ',
        minPalavras: 40,
      },
      {
        id: 'aprendizado',
        titulo: 'O que se aprendeu',
        pergunta: 'O que a equipe decidiu mudar na retrospectiva, e o que você faria diferente na próxima sprint?',
        paraPesquisar: 'No diário: as duas mudanças da retrospectiva. Depois, pense no que você mesmo mudaria.',
        exemplo: 'Na retrospectiva, a equipe decidiu ... . Eu ... ',
        minPalavras: 35,
        opiniao: true,
      },
    ],
  },
  'AP052-historia-das-linguagens': {
    titulo: 'A história das linguagens de programação',
    introducao:
      'Você vai escrever o relatório a partir das fichas que fez na pesquisa. Em cada etapa, marque as fichas '
      + 'em que a resposta se apoia e escreva com as suas palavras. No fim, as referências entram sozinhas.',
    minPalavrasTotal: 200,
    etapas: [
      {
        id: 'primeiro',
        titulo: 'O primeiro programa',
        pergunta: 'Quem escreveu o primeiro programa, e para que máquina?',
        paraPesquisar: 'Use as suas fichas da pergunta "Quem escreveu o primeiro programa?". Diga quem escreveu, quando, e o que aconteceu com a máquina.',
        exemplo: 'O primeiro programa foi escrito por ... , em ... , para ... . A máquina ...',
        minPalavras: 45,
      },
      {
        id: 'alto-nivel',
        titulo: 'Dos zeros e uns às palavras',
        pergunta: 'Como os programadores deixaram de escrever em zeros e uns?',
        paraPesquisar: 'Use as fichas da pergunta "Como deixaram de escrever em zeros e uns?". Fale do código de máquina, do compilador e da primeira linguagem de alto nível.',
        exemplo: 'Os primeiros computadores eram programados em ... . Depois, ... criou ... , e em ... surgiu ...',
        minPalavras: 45,
      },
      {
        id: 'populares',
        titulo: 'Os computadores de casa e a internet',
        pergunta: 'Que linguagens chegaram com os computadores pessoais e a internet? Diga também se Java e JavaScript são a mesma linguagem.',
        paraPesquisar: 'Use as fichas da pergunta "Que linguagens chegaram com os computadores pessoais e a internet?", e a ficha que desmente a história do Java e do JavaScript.',
        exemplo: 'Nos computadores de casa, muita gente aprendeu ... . Com a internet, vieram ... . Uma página dizia que ... , mas ...',
        minPalavras: 45,
      },
      {
        id: 'hoje',
        titulo: 'As linguagens de hoje',
        pergunta: 'Que linguagens se usam hoje, e para quê?',
        paraPesquisar: 'Use as fichas da pergunta "Que linguagens se usam hoje?". Diga pelo menos duas linguagens e para que cada uma serve.',
        exemplo: 'Hoje, ... é usada para ... , e ... serve para ... . Quem está começando ...',
        minPalavras: 45,
      },
      {
        id: 'por-que-tantas',
        titulo: 'Por que existem tantas',
        pergunta: 'Por que você acha que existem tantas linguagens de programação, e não uma só? Escreva o que você pensa.',
        paraPesquisar: 'Aqui não há ficha: é a sua opinião. Pense em para que cada linguagem da sua pesquisa foi criada.',
        exemplo: 'Para mim, existem tantas linguagens porque ... , e por isso ... .',
        minPalavras: 30,
        opiniao: true,
      },
    ],
  },
  /*
    O relatório da HM090, escrito das fichas da pesquisa da lição anterior
    (`pesquisaDaArteDigital.ts`). É o arranjo do bug do milênio e da história
    das linguagens: as quatro primeiras etapas são as quatro perguntas do
    recorte, com os mesmos ids, e a última é a opinião, que não cita ficha.

    A folha oficial também não pede tamanho; as 200 palavras e os mínimos das
    etapas, que somam 210, são os mesmos da AP045 e da AP052.
  */
  'HM090-historia-da-arte-digital': {
    titulo: 'A história da arte digital',
    introducao:
      'Você vai escrever o relatório a partir das fichas que fez na pesquisa. Em cada etapa, marque as fichas '
      + 'em que a resposta se apoia e escreva com as suas palavras. No fim, as referências entram sozinhas.',
    minPalavrasTotal: 200,
    etapas: [
      {
        id: 'pioneiros',
        titulo: 'As primeiras obras',
        pergunta: 'Quem fez as primeiras obras com máquinas eletrônicas?',
        paraPesquisar: 'Use as suas fichas da pergunta "Quem fez as primeiras obras com máquinas eletrônicas?". Diga quem foi, com que máquina, e o que ele fez.',
        exemplo: 'Uma das primeiras obras feitas com máquina foi ... , de ... , que ... . Em ... , ... criou ...',
        minPalavras: 45,
      },
      {
        id: 'exposicoes',
        titulo: 'As primeiras exposições',
        pergunta: 'Quando a arte feita por computador começou a ser exposta? Diga também se ela nasceu com a internet.',
        paraPesquisar: 'Use as fichas da pergunta "Quando a arte feita por computador começou a ser exposta?", e a ficha que desmente que ela nasceu com a internet.',
        exemplo: 'As primeiras exposições foram em ... , em ... . Em ... , ... . Uma página dizia que ... , mas ...',
        minPalavras: 45,
      },
      {
        id: 'brasil',
        titulo: 'A arte digital no Brasil',
        pergunta: 'Quem foram os pioneiros da arte digital no Brasil?',
        paraPesquisar: 'Use as fichas da pergunta "Quem foram os pioneiros da arte digital no Brasil?". Diga quem foi, onde trabalhava e que exposição organizou.',
        exemplo: 'No Brasil, ... começou a fazer arte com o computador ... . Em ... , ele organizou ...',
        minPalavras: 45,
      },
      {
        id: 'popular',
        titulo: 'A arte digital para todo mundo',
        pergunta: 'Como o computador pessoal e a internet mudaram a arte digital?',
        paraPesquisar: 'Use as fichas da pergunta "Como o computador pessoal e a internet mudaram a arte digital?". Fale dos computadores de casa e do que veio depois.',
        exemplo: 'Nos anos ... , o computador chegou às casas e ... . Depois, ... , e com a internet ...',
        minPalavras: 45,
      },
      {
        id: 'o-que-faria',
        titulo: 'A sua arte digital',
        pergunta: 'Que tipo de arte digital você gostaria de fazer, e por quê? Escreva o que você pensa.',
        paraPesquisar: 'Aqui não há ficha: é a sua opinião. Pense nas obras da sua pesquisa e no que você faria com um computador.',
        exemplo: 'Eu gostaria de fazer ... , porque ... .',
        minPalavras: 30,
        opiniao: true,
      },
    ],
  },
};

/* ── Estado de cada resposta ──────────────────────────────────────────────── */

export type Veredito = 'ok' | 'impreciso' | 'fora_do_tema';

/*
  `type` e não `interface`, aqui e em RespostaEtapa, de propósito.

  As duas viajam inteiras para a coluna `etapas` de `text_projects`, que é
  jsonb — e o tipo gerado do banco recebe jsonb como `Json`. Uma `interface`
  não é atribuível a `Json`: o TypeScript só dá index signature implícita a
  apelido de tipo, então a mesma forma passa como `type` e é recusada como
  `interface`. Voltar para `interface` quebra a gravação do rascunho.
*/
export type ConferenciaEtapa = {
  veredito: Veredito;
  /** O que dizer ao desbravador, em português e sem jargão. */
  observacao: string;
  /** Preenchido só quando há um fato a corrigir. */
  correcao?: string;
};

export type RespostaEtapa = {
  texto: string;
  /** Ausente enquanto a resposta não passou pela conferência. */
  conferencia?: ConferenciaEtapa;
  /** O texto que estava no campo quando a conferência rodou. */
  conferidoEm?: string;
  /**
   * As fichas em que a resposta se apoia, quando o relatório nasce de uma
   * pesquisa (`relatorioDePesquisa.ts`). Ausente na redação de sempre.
   */
  fichas?: string[];
};

export type RespostasRedacao = Record<string, RespostaEtapa>;

/* ── Funções puras ────────────────────────────────────────────────────────── */

export function contarPalavras(texto: string): number {
  const limpo = texto.trim();
  return limpo ? limpo.split(/\s+/).length : 0;
}

export function totalDePalavras(respostas: RespostasRedacao): number {
  return Object.values(respostas).reduce((s, r) => s + contarPalavras(r.texto), 0);
}

/**
 * Uma etapa está pronta quando tem tamanho e passou pela conferência sem ficar
 * fora do tema.
 *
 * `impreciso` não trava: o desbravador vê a observação e decide se corrige. O
 * que não pode acontecer é a imprecisão entrar no texto final — quem cuida
 * disso é `respostasParaUniao`, que só manda adiante o que está em ordem.
 */
export function etapaPronta(etapa: EtapaRedacao, resposta?: RespostaEtapa): boolean {
  if (!resposta) return false;
  if (contarPalavras(resposta.texto) < etapa.minPalavras) return false;
  if (!resposta.conferencia) return false;
  /* Conferência de um texto que já mudou não vale para o texto de agora. */
  if (resposta.conferidoEm !== undefined && resposta.conferidoEm !== resposta.texto) return false;
  return resposta.conferencia.veredito !== 'fora_do_tema';
}

/** As etapas que ainda faltam, na ordem do roteiro. */
export function etapasPendentes(roteiro: RoteiroRedacao, respostas: RespostasRedacao): EtapaRedacao[] {
  return roteiro.etapas.filter(e => !etapaPronta(e, respostas[e.id]));
}

/**
 * Só entra no texto final o que foi conferido e está em ordem.
 *
 * O requisito pede um relatório sobre a história dos computadores; um relatório
 * com data errada não cumpre o requisito, cumpre a aparência dele. Uma resposta
 * marcada como imprecisa e não corrigida fica de fora da união em vez de ser
 * costurada com o resto.
 */
export function respostasParaUniao(
  roteiro: RoteiroRedacao,
  respostas: RespostasRedacao,
): { etapaId: string; texto: string }[] {
  return roteiro.etapas
    .filter(e => {
      const r = respostas[e.id];
      return etapaPronta(e, r) && r!.conferencia!.veredito === 'ok';
    })
    .map(e => ({ etapaId: e.id, texto: respostas[e.id].texto.trim() }));
}

export function podeUnir(roteiro: RoteiroRedacao, respostas: RespostasRedacao): boolean {
  return respostasParaUniao(roteiro, respostas).length === roteiro.etapas.length
    && totalDePalavras(respostas) >= roteiro.minPalavrasTotal;
}

/**
 * A união local, para quando a IA não está disponível.
 *
 * Um clube sem chave do Gemini configurada não pode ficar impedido de cumprir um
 * requisito oficial. Sem a IA o texto sai mais seco — os parágrafos são as
 * respostas emendadas, sem costura — mas sai, é do desbravador e conta as mesmas
 * palavras. Os grupos abaixo existem só para o texto ter parágrafos em vez de
 * um bloco único.
 */
const GRUPOS: string[][] = [
  ['antes', 'primeiras-maquinas'],
  ['programavel', 'gigantes'],
  ['encolheu', 'pessoal'],
  ['hoje', 'mudou'],
];

export function unirLocalmente(
  roteiro: RoteiroRedacao,
  respostas: RespostasRedacao,
): string {
  const prontas = new Map(respostasParaUniao(roteiro, respostas).map(r => [r.etapaId, r.texto]));

  const grupos = GRUPOS.some(g => g.some(id => prontas.has(id)))
    ? GRUPOS
    : [roteiro.etapas.map(e => e.id)];

  return grupos
    .map(grupo => grupo.map(id => prontas.get(id)).filter(Boolean).join(' '))
    .filter(p => p.length > 0)
    .join('\n\n');
}
