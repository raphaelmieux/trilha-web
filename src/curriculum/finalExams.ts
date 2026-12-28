import type { Question } from '../types';
import { provaHm079 } from './hm079/prova';
import { provaHm090 } from './hm090/prova';
import { sortearCobrindo, quantasPerguntar } from '../lib/questoes';

/*
  A prova da AP034.

  Quarenta questões, das quais vinte e uma são sorteadas. É a primeira trilha, e
  a única cuja prova pergunta sobre **todos** os trinta e cinco requisitos —
  nenhum deles é cumprido pelo bloqueio, porque não há trilha antes desta.

  ── Como se cobra um requisito de prática numa alternativa ───────────────
  Onze requisitos ficaram sem pergunta até tarde, e são os de fazer: as
  cláusulas do pacto, visitar três sites, achar o versículo em três versões,
  baixar um arquivo, abrir a mensagem e o anexo. A prova não mede o gesto — quem
  mede é o laboratório, que observa cada um acontecer.

  O que a prova mede é o que governa o gesto. Não "você assinou o pacto", e sim
  o que cada cláusula evita; não "você baixou um arquivo", e sim o que um nome
  terminado em .pdf.exe está tentando fazer com quem lê só o começo. É o mesmo
  caminho que a prova da AP041 já seguia ao perguntar o que copiar e mover
  deixam no fim, em vez de pedir que alguém copiasse uma pasta.
*/
const rawAp034Final: Question[] = [
  {
    id: 'AP034-F-Q1', type: 'multiple_choice',
    requisitos: ['AP034-1.1'],
    prompt: 'A Internet é melhor definida como:',
    data: { options: [
      { id: 'a', text: 'Uma rede global de computadores interconectados que trocam dados por protocolos padronizados.', correct: true },
      { id: 'b', text: 'Um programa de navegação instalado no computador, usado para abrir sites, vídeos e mensagens de correio.', porque: 'Isso é o navegador. Ele é a janela; a Internet é a rede que existe do outro lado dela.' },
      { id: 'c', text: 'Um site de busca que reúne e organiza todo o conteúdo publicado no mundo.', porque: 'Isso é o buscador. Ele encontra o que está na Internet, mas não é a Internet.' },
      { id: 'd', text: 'Um único cabo submarino que liga os continentes e por onde passam todos os dados.', porque: 'Os cabos são o meio físico, e são muitos. A Internet é o que acontece sobre eles: máquinas conversando por regras comuns.' },
    ]},
    explanation: 'A Internet é uma rede de redes, interconectada globalmente por protocolos como TCP/IP.',
  },
  {
    id: 'AP034-F-Q2', type: 'multiple_choice',
    requisitos: ['AP034-1.2'],
    prompt: 'A World Wide Web (WWW) é:',
    data: { options: [
      { id: 'a', text: 'Um serviço que funciona sobre a Internet, permitindo acessar páginas por navegadores.', correct: true },
      { id: 'b', text: 'O mesmo que a Internet, apenas com outro nome, já que as duas nasceram juntas.', porque: 'E-mail e streaming usam a Internet sem passar pela Web — sinal de que são camadas diferentes.' },
      { id: 'c', text: 'Um protocolo de e-mail que entrega mensagens entre os servidores de correio.', porque: 'Isso descreve o SMTP. A Web é o serviço das páginas, e o e-mail é outro serviço, ao lado dela.' },
      { id: 'd', text: 'Um antivírus que acompanha o navegador e examina cada página desconhecida antes de exibi-la.', porque: 'Antivírus é proteção. A Web é o conjunto de páginas ligadas entre si e o meio de acessá-las.' },
    ]},
    explanation: 'A WWW é um dos serviços da Internet, como e-mail e FTP. Não é sinônimo de Internet.',
  },
  {
    id: 'AP034-F-Q3', type: 'multiple_choice',
    requisitos: ['AP034-1.3'],
    prompt: 'Fazer um "download" significa:',
    data: { options: [
      { id: 'a', text: 'Transferir um arquivo de um servidor remoto para o seu computador.', correct: true },
      { id: 'b', text: 'Enviar um arquivo guardado no seu computador para um servidor na Internet.', porque: 'Isso é upload, o caminho contrário. Baixar é trazer para o seu computador.' },
      { id: 'c', text: 'Apagar um arquivo do computador em definitivo, sem passar pela lixeira.', porque: 'Apagar não transfere nada. Download é receber.' },
      { id: 'd', text: 'Comprimir um arquivo para que ele ocupe menos espaço no disco do computador.', porque: 'Comprimir muda o tamanho do arquivo onde ele já está. Download é movê-lo de outra máquina até a sua.' },
    ]},
    explanation: 'Download = baixar/receber. Upload = enviar.',
  },
  {
    id: 'AP034-F-Q4', type: 'true_false',
    requisitos: ['AP034-1.6'],
    prompt: 'O e-mail é um sistema de troca de mensagens digitais que funciona sobre a Internet.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', correct: true },
      { id: 'b', text: 'Falso', porque: 'É verdadeiro. O e-mail é um dos serviços mais antigos da Internet — anterior à própria Web.' },
    ]},
    explanation: 'E-mail (correio eletrônico) é um dos serviços mais antigos da Internet.',
  },
  {
    id: 'AP034-F-Q5', type: 'multiple_choice',
    requisitos: ['AP034-1.7'],
    prompt: 'Vírus de computador e malware são:',
    data: { options: [
      { id: 'a', text: 'Vírus é um tipo de malware; malware é o termo genérico para qualquer software malicioso.', correct: true },
      { id: 'b', text: 'Termos sinônimos, sem qualquer distinção técnica ou prática entre um e outro.', porque: 'Não são: todo vírus é malware, mas worm e ransomware também são, e não são vírus.' },
      { id: 'c', text: 'Malware é o programa que protege a máquina, e vírus é o que tenta invadi-la.', porque: 'Está invertido. Malware é o que ataca; quem protege é o antivírus.' },
      { id: 'd', text: 'Vírus atinge apenas mensagens de e-mail, enquanto malware atinge apenas os sites que a pessoa visita.', porque: 'Nenhum dos dois se limita a um canal. Chegam por anexo, download, pendrive ou site.' },
    ]},
    explanation: 'Malware é o guarda-chuva: vírus, worms, trojans, spyware e ransomware são todos malware.',
  },
  {
    id: 'AP034-F-Q6', type: 'multiple_choice',
    requisitos: ['AP034-2.1'],
    prompt: 'Qual protocolo baixa e-mails removendo-os do servidor?',
    data: { options: [
      { id: 'a', text: 'POP3', correct: true },
      { id: 'b', text: 'IMAP', porque: 'IMAP deixa as mensagens no servidor, para que todos os aparelhos vejam as mesmas. A pergunta é por quem as remove.' },
      { id: 'c', text: 'SMTP', porque: 'SMTP é o caminho de saída: envia mensagens, não as busca no servidor.' },
      { id: 'd', text: 'HTTP', porque: 'HTTP é o protocolo das páginas web, não do correio eletrônico.' },
    ]},
    explanation: 'POP3 baixa e remove. IMAP sincroniza. SMTP envia. HTTP é web.',
  },
  {
    id: 'AP034-F-Q7', type: 'multiple_choice',
    requisitos: ['AP034-2.1'],
    prompt: 'Qual é a principal vantagem do IMAP sobre o POP3?',
    data: { options: [
      { id: 'a', text: 'Mantém as mesmas mensagens e pastas sincronizadas em todos os dispositivos usados.', correct: true },
      { id: 'b', text: 'É mais rápido para enviar mensagens, porque abre uma conexão direta com o aparelho de quem recebe.', porque: 'Nenhum dos dois envia — quem envia é o SMTP. IMAP e POP3 servem para receber.' },
      { id: 'c', text: 'Dispensa a senha, porque a autenticação fica guardada no próprio servidor.', porque: 'IMAP exige senha como qualquer outro. Guardá-la no aparelho é comodidade do programa, não do protocolo.' },
      { id: 'd', text: 'Compacta os anexos automaticamente, reduzindo o espaço da caixa de entrada.', porque: 'Nenhum dos dois mexe no tamanho dos anexos. A vantagem do IMAP é a sincronização.' },
    ]},
    explanation: 'IMAP mantém as mensagens no servidor, permitindo sincronização entre dispositivos.',
  },
  {
    id: 'AP034-F-Q8', type: 'multiple_choice',
    requisitos: ['AP034-2.3'],
    prompt: 'O que é streaming de mídia?',
    data: { options: [
      { id: 'a', text: 'Transmissão contínua de áudio/vídeo pela Internet, permitindo assistir enquanto carrega.', correct: true },
      { id: 'b', text: 'Baixar o arquivo inteiro no aparelho antes de começar a assistir ou ouvir.', porque: 'Isso é download comum, e é o oposto de streaming: no streaming se assiste enquanto o vídeo ainda chega.' },
      { id: 'c', text: 'Um tipo de vírus que se instala junto com os arquivos de música e de vídeo baixados da rede.', porque: 'Streaming é forma de entrega, não ameaça. Netflix e YouTube funcionam assim.' },
      { id: 'd', text: 'Um formato de compactação de vídeo que encolhe o arquivo antes do envio.', porque: 'Compactação encolhe o arquivo. Streaming é sobre como ele chega: aos poucos, enquanto toca.' },
    ]},
    explanation: 'Streaming entrega conteúdo em tempo real, sem precisar baixar o arquivo inteiro.',
  },
  {
    id: 'AP034-F-Q9', type: 'ordering',
    requisitos: ['AP034-4.1', 'AP034-4.3', 'AP034-4.4'],
    prompt: 'Ordene as fases da infecção por vírus de computador, da entrada à consequência.',
    data: {
      items: [
        { id: 'a', text: 'O usuário abre um anexo infectado ou visita um site malicioso', order: 1 },
        { id: 'b', text: 'O vírus é executado no computador', order: 2 },
        { id: 'c', text: 'O vírus se replica e se espalha', order: 3 },
        { id: 'd', text: 'O sistema sofre lentidão, perda de dados ou roubo de informações', order: 4 },
      ],
    },
    explanation: 'A sequência é: entrada → execução → replicação → dano.',
  },
  {
    id: 'AP034-F-Q9b', type: 'ordering',
    requisitos: ['AP034-7.1'],
    prompt: 'Ordene os passos para enviar um e-mail com anexo.',
    data: {
      items: [
        { id: 'a', text: 'Abrir o cliente de e-mail e clicar em "Escrever"', order: 1 },
        { id: 'b', text: 'Digitar o endereço do destinatário', order: 2 },
        { id: 'c', text: 'Escrever o assunto e a mensagem', order: 3 },
        { id: 'd', text: 'Anexar o arquivo desejado', order: 4 },
        { id: 'e', text: 'Clicar em "Enviar"', order: 5 },
      ],
    },
    explanation: 'Abrir → Digitar destinatário → Escrever mensagem → Anexar arquivo → Enviar.',
  },
  {
    id: 'AP034-F-Q10', type: 'matching',
    requisitos: ['AP034-1.1', 'AP034-1.2', 'AP034-1.3', 'AP034-1.4', 'AP034-1.6', 'AP034-1.7', 'AP034-2.5'],
    prompt: 'Associe cada termo à sua definição correta.',
    data: {
      pairs: [
        { left: 'Internet', right: 'Rede global de computadores interconectados' },
        { left: 'WWW', right: 'Serviço de páginas web acessadas por navegador' },
        { left: 'Download', right: 'Transferir arquivo do servidor para o computador' },
        { left: 'Upload', right: 'Transferir arquivo do computador para o servidor' },
        { left: 'Vírus', right: 'Programa malicioso que se replica e causa danos' },
        { left: 'Antivírus', right: 'Programa que detecta e remove ameaças' },
        { left: 'E-mail', right: 'Sistema de troca de mensagens digitais' },
      ],
    },
    explanation: 'Cada termo tem uma função específica no ecossistema da Internet.',
  },
  {
    id: 'AP034-F-Q11', type: 'fill_blank',
    requisitos: ['AP034-1.3', 'AP034-2.5', 'AP034-4.1'],
    /* O enunciado era o mesmo da Q19, palavra por palavra. As lacunas sempre
       foram outras; quem fazia a prova é que via a mesma pergunta duas vezes. */
    prompt: 'Complete as lacunas sobre as ameaças e a defesa.',
    data: {
      blanks: [
        { id: 'b1', answer: 'antivírus', hint: 'Programa que protege contra software malicioso' },
        { id: 'b2', answer: 'download', hint: 'Ação de baixar um arquivo da Internet' },
        { id: 'b3', answer: 'phishing', hint: 'Golpe que tenta enganar o usuário por e-mail ou site falso' },
      ],
    },
    explanation: 'Antivírus protege, download é baixar arquivos, phishing é enganar o usuário para roubar dados.',
  },
  {
    id: 'AP034-F-Q11b', type: 'fill_blank',
    requisitos: ['AP034-2.1'],
    prompt: 'Complete as lacunas sobre protocolos de e-mail.',
    data: {
      blanks: [
        { id: 'b1', answer: 'POP3', hint: 'Protocolo que baixa e-mails removendo do servidor' },
        { id: 'b2', answer: 'IMAP', hint: 'Protocolo que sincroniza e-mails entre dispositivos' },
        { id: 'b3', answer: 'SMTP', hint: 'Protocolo usado para enviar e-mails' },
      ],
    },
    explanation: 'POP3 baixa e remove, IMAP sincroniza, SMTP envia mensagens.',
  },
  {
    id: 'AP034-F-Q12', type: 'scenario',
    requisitos: ['AP034-4.1', 'AP034-7.4'],
    prompt: 'Você recebe um e-mail de um remetente desconhecido com o assunto "URGENTE: Sua conta será bloqueada!" e um link para clicar. O que você deve fazer?',
    data: {
      scenarios: [
        { id: 'a', text: 'Não clicar no link, não responder, excluir o e-mail e avisar um responsável.', correct: true },
        { id: 'b', text: 'Clicar no link para conferir se a conta está mesmo bloqueada antes de decidir.', porque: 'É o clique que o golpe quer. Se houver dúvida sobre a conta, procure o serviço pelo caminho de sempre, não por esse link.' },
        { id: 'c', text: 'Responder ao remetente pedindo mais informações sobre o suposto bloqueio.', porque: 'Responder confirma que o endereço existe e é lido, o que costuma render mais mensagens do mesmo tipo.' },
        { id: 'd', text: 'Encaminhar a mensagem para todos os amigos, para avisá-los do mesmo risco.', porque: 'Espalha o link do golpe. Se quiser avisar, conte o que houve sem repassar a mensagem.' },
      ],
    },
    explanation: 'E-mails com urgência e links suspeitos são clássicos de phishing. Nunca clique; avise um adulto.',
  },
  {
    id: 'AP034-F-Q13', type: 'scenario',
    requisitos: ['AP034-5.1', 'AP034-5.2'],
    prompt: 'Um amigo virtual pede seu endereço e telefone para te enviar um presente. O que você faz?',
    data: {
      scenarios: [
        { id: 'a', text: 'Não revelar informações pessoais e conversar com um responsável sobre o pedido.', correct: true },
        { id: 'b', text: 'Enviar o endereço completo, já que a pessoa foi gentil e se ofereceu para mandar um presente.', porque: 'Gentileza é justamente o que se usa para ganhar confiança. Presente prometido é um pedido de dados disfarçado.' },
        { id: 'c', text: 'Enviar apenas o telefone, que revela menos sobre você do que o endereço.', porque: 'O telefone já identifica você e permite chegar ao resto. Não é uma versão segura de entregar o endereço.' },
        { id: 'd', text: 'Marcar um encontro em lugar movimentado para receber o presente em mãos.', porque: 'Lugar movimentado ajuda, mas encontrar sozinho quem se conheceu pela Internet não é decisão para tomar por conta própria.' },
      ],
    },
    explanation: 'O Pacto de Uso Consciente diz: nunca revelar informações pessoais desnecessárias. Pessoas online podem não ser quem afirmam ser.',
  },
  {
    id: 'AP034-F-Q13b', type: 'scenario',
    requisitos: ['AP034-4.1'],
    prompt: 'Você está navegando na Internet e um pop-up aparece dizendo que seu computador está infectado e você precisa baixar um "antivírus" urgente. O que você faz?',
    data: {
      scenarios: [
        { id: 'a', text: 'Fechar o pop-up, não baixar nada e verificar com o antivírus já instalado no computador.', correct: true },
        { id: 'b', text: 'Baixar na hora o antivírus indicado no aviso, para proteger o computador.', porque: 'O aviso é a própria ameaça: quem baixa instala o problema que o aviso dizia existir.' },
        { id: 'c', text: 'Clicar no aviso para ver mais informações sobre a infecção detectada.', porque: 'Qualquer clique no aviso já pode iniciar a instalação. Ele não é uma janela de informação.' },
        { id: 'd', text: 'Compartilhar o link do aviso com os amigos, para que todos possam se proteger da mesma ameaça.', porque: 'Repassar o link leva o golpe adiante, com a sua recomendação junto.' },
      ],
    },
    explanation: 'Pop-ups de "antivírus" são frequentemente malware disfarçado. Use apenas antivírus confiável e instalado pelo responsável.',
  },
  {
    id: 'AP034-F-Q14', type: 'multiple_choice',
    requisitos: ['AP034-8.1'],
    prompt: 'Segundo Filipenses 4:8, devemos pensar em tudo o que é:',
    data: { options: [
      { id: 'a', text: 'Verdadeiro, honesto, justo, puro, amável e de boa fama.', correct: true },
      { id: 'b', text: 'Em tudo o que for rápido, barato de obter e sempre moderno.', porque: 'Rapidez e preço não estão na lista. O texto trata do caráter daquilo em que se pensa.' },
      { id: 'c', text: 'Em tudo o que for popular, famoso e capaz de render lucro.', porque: 'Filipenses 4:8 não fala em fama nem lucro. A lista é sobre o que é verdadeiro, honesto, justo, puro e amável.' },
      { id: 'd', text: 'Em tudo o que for secreto, reservado e conhecido por poucos.', porque: 'O texto aponta o contrário: aquilo que é de boa fama, que suporta ser conhecido.' },
    ]},
    explanation: 'Filipenses 4:8 orienta a mente para o que é verdadeiro, puro e amável — aplicável ao uso da Internet.',
  },
  {
    id: 'AP034-F-Q15', type: 'multiple_choice',
    requisitos: ['AP034-4.2'],
    prompt: 'Por que é importante atualizar o antivírus regularmente?',
    data: { options: [
      { id: 'a', text: 'Novos vírus surgem diariamente; sem atualização, o antivírus não os reconhece.', correct: true },
      { id: 'b', text: 'Para acelerar a conexão de Internet, que fica mais lenta com o tempo.', porque: 'Antivírus não mexe na velocidade da conexão. O que a atualização traz é reconhecer o que é novo.' },
      { id: 'c', text: 'Para liberar espaço no disco, já que a base antiga de ameaças ocupa bastante memória.', porque: 'A base de ameaças cresce a cada atualização, não encolhe.' },
      { id: 'd', text: 'Para traduzir automaticamente as páginas escritas em outros idiomas.', porque: 'Tradução é recurso do navegador, sem relação com antivírus.' },
    ]},
    explanation: 'A base de assinaturas de ameaças precisa estar atualizada para detectar vírus novos.',
  },
  {
    id: 'AP034-F-Q16', type: 'multiple_choice',
    requisitos: ['AP034-2.1'],
    prompt: 'Qual protocolo é usado para enviar e-mails?',
    data: { options: [
      { id: 'a', text: 'SMTP', correct: true },
      { id: 'b', text: 'POP3', porque: 'POP3 é de recebimento: traz as mensagens do servidor para o aparelho.' },
      { id: 'c', text: 'HTTP', porque: 'HTTP é o protocolo das páginas web, não do correio.' },
      { id: 'd', text: 'FTP', porque: 'FTP transfere arquivos entre computadores e não tem relação com e-mail.' },
    ]},
    explanation: 'SMTP (Simple Mail Transfer Protocol) é o protocolo de envio. POP3 e IMAP são de recebimento.',
  },
  {
    id: 'AP034-F-Q17', type: 'true_false',
    requisitos: ['AP034-2.1'],
    prompt: 'O webmail permite acessar e-mails pelo navegador sem instalar nenhum programa.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', correct: true },
      { id: 'b', text: 'Falso', porque: 'Permite sim: o webmail roda dentro do navegador, e é por isso que dá para ler e-mail em qualquer computador.' },
    ]},
    explanation: 'Webmail (Gmail, Outlook.com) é acessado pelo navegador. As mensagens ficam no servidor.',
  },
  {
    id: 'AP034-F-Q18', type: 'scenario',
    requisitos: ['AP034-4.1'],
    prompt: 'Você está navegando e um pop-up aparece dizendo: "Seu computador está infectado! Baixe este antivírus agora!" O que você faz?',
    data: { scenarios: [
      { id: 'a', text: 'Fechar o pop-up, não baixar nada e verificar com o antivírus já instalado.', correct: true },
      { id: 'b', text: 'Baixar imediatamente o antivírus indicado no aviso, antes que a infecção se espalhe.', porque: 'O programa oferecido é a ameaça. A urgência existe para você agir antes de pensar.' },
      { id: 'c', text: 'Clicar no pop-up para ver mais informações.', porque: 'O clique já pode iniciar a instalação. O aviso não é uma janela informativa: é a isca.' },
      { id: 'd', text: 'Compartilhar o link com os amigos para que eles verifiquem também.', porque: 'Repassar leva o golpe adiante com a sua recomendação junto.' },
    ]},
    explanation: 'Pop-ups de "antivírus" são frequentemente malware disfarçado.',
  },
  {
    id: 'AP034-F-Q19', type: 'fill_blank',
    requisitos: ['AP034-2.2'],
    prompt: 'Complete as lacunas sobre o que mostra que a conexão é segura.',
    data: {
      blanks: [
        { id: 'b1', answer: 'HTTPS', hint: 'Protocolo seguro (sigla)' },
        { id: 'b2', answer: 'cadeado', hint: 'Ícone que indica conexão segura' },
      ],
    },
    explanation: 'HTTPS e o cadeado na barra de endereço indicam conexão criptografada.',
  },
  {
    id: 'AP034-F-Q20', type: 'matching',
    requisitos: ['AP034-3.1'],
    prompt: 'Associe cada figura histórica à sua contribuição.',
    data: {
      pairs: [
        { left: 'Tim Berners-Lee', right: 'Criou a WWW' },
        { left: 'Vint Cerf e Bob Kahn', right: 'Criaram o TCP/IP' },
        { left: 'ARPANET', right: 'Primeira rede de larga escala (1969)' },
        { left: 'Marc Andreessen', right: 'Criou o navegador Mosaic' },
      ],
    },
    explanation: 'Cada figura teve um papel crucial na história da Internet.',
  },
  {
    id: 'AP034-F-Q21', type: 'multiple_choice',
    requisitos: ['AP034-5.8'],
    prompt: 'Segundo o Pacto de Uso Consciente, quantas redes sociais devemos selecionar no máximo?',
    data: { options: [
      { id: 'a', text: 'Duas', correct: true },
      { id: 'b', text: 'Cinco', porque: 'O número combinado no pacto é menor. A ideia é caber na sua atenção, não na sua curiosidade.' },
      { id: 'c', text: 'Quantas quiser', porque: 'O pacto propõe escolher poucas e cuidar delas. Estar em todas dispersa a atenção e amplia a exposição.' },
      { id: 'd', text: 'Nenhuma', porque: 'O pacto não proíbe redes sociais. Ele propõe usá-las com escolha e limite.' },
    ]},
    explanation: 'O Pacto recomenda no máximo duas redes sociais para reduzir riscos.',
  },
  {
    id: 'AP034-F-Q22', type: 'true_false',
    requisitos: ['AP034-1.7'],
    prompt: 'Um worm se espalha pela rede sem precisar de um arquivo hospedeiro, ao contrário do vírus.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', correct: true },
      { id: 'b', text: 'Falso', porque: 'É verdadeiro, e é a diferença entre os dois: o vírus precisa se alojar num arquivo, o worm caminha sozinho pela rede.' },
    ]},
    explanation: 'Worms se replicam automaticamente pela rede. Vírus precisam de um arquivo hospedeiro.',
  },
  {
    id: 'AP034-F-Q23', type: 'multiple_choice',
    requisitos: ['AP034-1.5'],
    prompt: 'O clube trocou a empresa que hospeda o site, e o endereço continuou o mesmo. O que mudou?',
    data: { options: [
      { id: 'a', text: 'O servidor onde as páginas ficam guardadas.', correct: true },
      { id: 'b', text: 'O site inteiro, porque cada empresa hospeda um site diferente.', porque: 'Os arquivos são os mesmos, copiados para outra máquina. Um site não deixa de ser ele por mudar de casa.' },
      { id: 'c', text: 'O endereço, que passou a apontar para outro lugar da web.', porque: 'O endereço continuou o mesmo. O que mudou foi a máquina para a qual ele aponta.' },
      { id: 'd', text: 'Nada: hospedagem é outro nome para o endereço do site.', porque: 'São coisas separadas. O endereço é o nome; a hospedagem é a máquina que guarda as páginas e as entrega.' },
    ]},
    explanation: 'O site é o conjunto de páginas; o servidor é a máquina que as guarda. Trocar de servidor sem trocar de endereço é como mudar de casa sem mudar de nome.',
  },
  {
    id: 'AP034-F-Q24', type: 'multiple_choice',
    requisitos: ['AP034-2.4'],
    prompt: 'Um site saiu do ar ontem e o buscador ainda o mostra na lista de resultados. Por quê?',
    data: { options: [
      { id: 'a', text: 'O buscador responde pelo índice que montou antes.', correct: true },
      { id: 'b', text: 'O buscador visita cada site no instante em que alguém pesquisa.', porque: 'A resposta levaria minutos se fosse assim. Ele consulta um índice já pronto, montado com antecedência.' },
      { id: 'c', text: 'O navegador guardou a página e a mostra no lugar do buscador.', porque: 'O navegador guarda o que você já visitou. A lista de resultados veio do buscador, e não dele.' },
      { id: 'd', text: 'O site continua no ar, e quem está sem acesso é quem pesquisou.', porque: 'O enunciado diz que ele saiu do ar. O resultado que sobrou é do índice, e não do site.' },
    ]},
    explanation: 'O buscador não procura na hora: ele responde a partir do que indexou antes. É por isso que um resultado pode levar a uma página que já não existe.',
  },
  {
    id: 'AP034-F-Q25', type: 'multiple_choice',
    requisitos: ['AP034-5.0'],
    prompt: 'Entre os recursos que uma família pode ligar, qual protege sem olhar o conteúdo de nada?',
    data: { options: [
      { id: 'a', text: 'O limite de horário, que desliga a internet na hora combinada.', correct: true },
      { id: 'b', text: 'A busca segura, que esconde os resultados impróprios.', porque: 'Ela decide pelo conteúdo de cada resultado — e é justamente por isso que erra nos dois sentidos.' },
      { id: 'c', text: 'O bloqueio de páginas adultas, ligado no roteador da casa.', porque: 'Ele examina o endereço e a categoria de cada página. É conteúdo que ele está olhando.' },
      { id: 'd', text: 'O controle da loja, que barra a instalação de aplicativos.', porque: 'Ele olha a classificação do aplicativo, que também é conteúdo. O que ele não olha é o relógio.' },
    ]},
    explanation: 'O filtro por horário é o mais simples e um dos mais eficazes justamente por não depender de julgar nada: ele conta o tempo, e tempo não tem como ser interpretado errado.',
  },
  {
    id: 'AP034-F-Q26', type: 'matching',
    requisitos: ['AP034-5.3', 'AP034-5.4', 'AP034-5.5', 'AP034-5.6', 'AP034-5.7', 'AP034-5.9'],
    prompt: 'Ligue cada combinado do pacto ao que ele evita.',
    data: {
      pairs: [
        { left: 'Não encontrar sozinho quem conheci na internet', right: 'Que alguém que mentiu sobre quem é te encontre a sós' },
        { left: 'Não responder a contato suspeito', right: 'Que a conversa siga e o golpe tenha por onde crescer' },
        { left: 'Parar e chamar um adulto ao estranhar algo', right: 'Ter de resolver sozinho o que não é do seu tamanho' },
        { left: 'Combinar o tempo de uso da semana', right: 'Que os dias passem sem ninguém notar quanto foi' },
        { left: 'Combinar quais sites valem e quais não', right: 'Ter de decidir isso na hora da curiosidade' },
        { left: 'Combinar o limite diário nas redes sociais', right: 'Que a rolagem sem fim decida quando você para' },
      ],
    },
    explanation: 'Cada cláusula do pacto existe porque alguém já se machucou naquele ponto. Combinar antes é decidir com a cabeça fria o que seria decidido no susto.',
  },
  {
    id: 'AP034-F-Q27', type: 'matching',
    requisitos: ['AP034-6.1', 'AP034-6.2', 'AP034-6.3'],
    prompt: 'Ligue cada tarefa de navegação ao que ela produz no fim.',
    data: {
      pairs: [
        { left: 'Visitar três sites e registrar', right: 'O endereço da primeira página de cada um deles' },
        { left: 'Procurar um texto bíblico', right: 'O mesmo versículo em três traduções diferentes' },
        { left: 'Fazer o download de um arquivo', right: 'Um documento guardado na pasta de downloads' },
      ],
    },
    explanation: 'As três tarefas do requisito 6 terminam em coisas diferentes: um endereço anotado, um texto comparado e um arquivo no disco.',
  },
  {
    id: 'AP034-F-Q28', type: 'multiple_choice',
    requisitos: ['AP034-6.1'],
    prompt: 'O que é a "primeira página" de um site?',
    data: { options: [
      { id: 'a', text: 'A que abre ao entrar no endereço, sem pedir página nenhuma.', correct: true },
      { id: 'b', text: 'A primeira que você visitou naquele site, seja qual for.', porque: 'Essa é a sua primeira visita, e muda de pessoa para pessoa. A do site é sempre a mesma.' },
      { id: 'c', text: 'A que aparece em primeiro lugar na lista do buscador.', porque: 'O buscador pode levar direto a uma página interna. A inicial é a que responde ao endereço puro.' },
      { id: 'd', text: 'A primeira que foi escrita, quando o site nasceu.', porque: 'A ordem de criação não decide nada: a página inicial pode ter sido refeita ontem.' },
    ]},
    explanation: 'É a porta de entrada — o que o servidor entrega quando alguém digita só o domínio. Registrar a de três sites é o que o requisito 6 pede.',
  },
  {
    id: 'AP034-F-Q29', type: 'scenario',
    requisitos: ['AP034-6.2'],
    prompt: 'Você achou Filipenses 4:8 num site de Bíblia e precisa do mesmo versículo em outras duas traduções. O que faz?',
    data: { scenarios: [
      { id: 'a', text: 'Troca a versão no próprio site, no seletor de tradução.', correct: true },
      { id: 'b', text: 'Procura no buscador por "Filipenses 4:8 versão diferente".', porque: 'Levaria a páginas soltas. O site de Bíblia já traz as traduções lado a lado, e é para isso que ele serve.' },
      { id: 'c', text: 'Copia o texto e reescreve com outras palavras.', porque: 'Isso seria inventar uma tradução. As versões são trabalhos de tradutores, e o requisito pede comparar as deles.' },
      { id: 'd', text: 'Procura o mesmo versículo em três sites diferentes.', porque: 'Sites diferentes podem usar a mesma versão. O que muda o texto é a tradução escolhida, e não o endereço.' },
    ]},
    explanation: 'Comparar traduções é o ponto do requisito: ver as escolhas de palavra que cada uma fez no mesmo versículo.',
  },
  {
    id: 'AP034-F-Q30', type: 'scenario',
    requisitos: ['AP034-6.3', 'AP034-4.1'],
    prompt: 'Você procurou uma Bíblia para baixar e a lista traz "biblia-completa.pdf.exe". O que esse nome indica?',
    data: { scenarios: [
      { id: 'a', text: 'Que é um programa disfarçado de documento.', correct: true },
      { id: 'b', text: 'Que é um pdf que abre num programa próprio de leitura.', porque: 'O que vale é a última extensão, e ela diz programa. O ".pdf" ali é parte do nome, posto para enganar.' },
      { id: 'c', text: 'Que é um pdf compactado, e por isso tem dois finais.', porque: 'Arquivo compactado termina em .zip ou .rar. Esse termina em .exe, que é programa executável.' },
      { id: 'd', text: 'Que é a versão completa, e a simples seria só .pdf.', porque: 'A palavra "completa" é do nome escolhido por quem publicou. Quem diz o que o arquivo é são as letras do fim.' },
    ]},
    explanation: 'A extensão que conta é a última. Dois finais empilhados é um dos disfarces mais antigos que existem, e ele mira justamente quem lê só o começo do nome.',
  },
  {
    id: 'AP034-F-Q31', type: 'multiple_choice',
    requisitos: ['AP034-7.2', 'AP034-7.3'],
    prompt: 'Chegou um e-mail do seu conselheiro com a ficha de inscrição anexada. O que precisa acontecer para você ler a ficha?',
    data: { options: [
      { id: 'a', text: 'Abrir a mensagem e depois baixar ou abrir o anexo.', correct: true },
      { id: 'b', text: 'Nada: o anexo já veio aberto junto com a mensagem.', porque: 'A lista mostra que existe um anexo e o nome dele. Ver o conteúdo é um segundo passo.' },
      { id: 'c', text: 'Responder a mensagem pedindo que ele reenvie o arquivo.', porque: 'O arquivo já chegou. Reenviar não muda nada além de dar trabalho aos dois.' },
      { id: 'd', text: 'Encaminhar a mensagem para você mesmo, para o anexo soltar.', porque: 'Encaminhar leva o anexo junto e não o abre. O anexo se abre onde ele já está.' },
    ]},
    explanation: 'São dois gestos, e o segundo é o que o requisito 7 cobra: a mensagem se lê na caixa de entrada, e o anexo é um arquivo à parte que precisa ser aberto ou baixado.',
  },
  {
    id: 'AP034-F-Q32', type: 'true_false',
    requisitos: ['AP034-7.2'],
    prompt: 'Numa caixa de entrada, a mensagem que aparece em negrito é a que ainda não foi aberta.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', correct: true },
      { id: 'b', text: 'Falso', porque: 'É o que o negrito marca em qualquer webmail: não lida. Ao abrir, ela perde o destaque.' },
    ]},
    explanation: 'É a marca de "ainda não li" — e é por isso que dá para marcar uma mensagem como não lida de novo, quando se quer voltar a ela depois.',
  },
  {
    id: 'AP034-F-Q33', type: 'multiple_choice',
    requisitos: ['AP034-2.3'],
    prompt: 'Por que um vídeo em streaming começa a tocar antes de ter chegado inteiro?',
    data: { options: [
      { id: 'a', text: 'Porque ele é entregue em pedaços, e o primeiro já basta.', correct: true },
      { id: 'b', text: 'Porque o aparelho adivinha o resto enquanto mostra o começo.', porque: 'Nada é adivinhado: cada pedaço chega de verdade, um pouco antes da hora de aparecer.' },
      { id: 'c', text: 'Porque o vídeo foi baixado antes, enquanto você escolhia.', porque: 'Se tivesse sido baixado inteiro, ele ocuparia espaço no aparelho — e não ocupa.' },
      { id: 'd', text: 'Porque a qualidade é reduzida até o arquivo caber de uma vez.', porque: 'A qualidade até se ajusta à conexão, e o vídeo continua chegando aos poucos, do começo ao fim.' },
    ]},
    explanation: 'É a diferença entre streaming e download: um entrega aos pedaços para você assistir agora, o outro entrega tudo para você guardar.',
  },
  {
    id: 'AP034-F-Q34', type: 'scenario',
    requisitos: ['AP034-2.4'],
    prompt: 'Você pesquisou "acampamento" e vieram milhões de resultados, quase nenhum sobre desbravadores. O que melhora a busca?',
    data: { scenarios: [
      { id: 'a', text: 'Acrescentar palavras que estreitem: "acampamento desbravadores".', correct: true },
      { id: 'b', text: 'Repetir a palavra várias vezes para o buscador dar mais peso a ela.', porque: 'Repetir não muda o resultado. O que estreita é acrescentar palavra nova, e não a mesma de novo.' },
      { id: 'c', text: 'Escrever a palavra em maiúsculas, para o buscador dar prioridade.', porque: 'Buscadores ignoram maiúsculas. "ACAMPAMENTO" e "acampamento" dão a mesma lista.' },
      { id: 'd', text: 'Trocar de buscador, porque cada um cobre uma parte da web.', porque: 'Os grandes indexam quase a mesma web. Com a mesma pergunta larga, a resposta continua larga.' },
    ]},
    explanation: 'O buscador devolve o que a pergunta pediu. Pergunta larga, resposta larga — e a palavra a mais é o que separa o seu assunto de todos os outros.',
  },
  {
    id: 'AP034-F-Q35', type: 'true_false',
    requisitos: ['AP034-4.2'],
    prompt: 'Um antivírus que nunca é atualizado continua reconhecendo as ameaças que surgiram depois dele.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', porque: 'Ele reconhece o que está na lista que tem. Ameaça criada depois não está lá, e passa sem ser notada.' },
      { id: 'b', text: 'Falso', correct: true },
    ]},
    explanation: 'Novos vírus surgem todo dia. A atualização é o que renova a lista do que ele sabe reconhecer — sem ela, ele fica preso ao ano em que parou.',
  },
  {
    id: 'AP034-F-Q36', type: 'multiple_choice',
    requisitos: ['AP034-5.8'],
    prompt: 'Por que o pacto pede escolher no máximo duas redes sociais, em vez de deixar livre?',
    data: { options: [
      { id: 'a', text: 'Porque cada rede a mais é mais tempo e mais gente para acompanhar.', correct: true },
      { id: 'b', text: 'Porque as outras redes são perigosas, e essas duas não são.', porque: 'Nenhuma é segura por natureza. O limite é sobre quantas, e não sobre quais serem boas.' },
      { id: 'c', text: 'Porque duas contas é o máximo que um aparelho consegue manter.', porque: 'O aparelho aguenta muitas. Quem não aguenta é o dia.' },
      { id: 'd', text: 'Porque é preciso pagar a partir da terceira rede social.', porque: 'Elas são gratuitas. O preço que se paga é em atenção, e é esse que o pacto administra.' },
    ]},
    explanation: 'O combinado não julga as redes: administra o quanto elas cabem na semana de alguém que também estuda, treina e vai ao clube.',
  },
  {
    id: 'AP034-F-Q37', type: 'scenario',
    requisitos: ['AP034-8.1'],
    prompt: 'Filipenses 4:8 lista o que merece o nosso pensamento. Como esse texto ajuda a decidir o que ver na internet?',
    data: { scenarios: [
      { id: 'a', text: 'Dá um critério para escolher: é verdadeiro, honesto, puro, de boa fama?', correct: true },
      { id: 'b', text: 'Proíbe o uso da internet, que não existia quando foi escrito.', porque: 'Ele não fala de meio nenhum: fala do que se põe na cabeça, seja por onde for.' },
      { id: 'c', text: 'Manda ver só conteúdo religioso, e nada além disso.', porque: 'A lista é de qualidades — verdadeiro, justo, amável —, e elas cabem em muito além do religioso.' },
      { id: 'd', text: 'Serve para o mundo antigo, e não para escolhas de hoje.', porque: 'A pergunta que ele faz continua funcionando: vale a pena pôr isto na cabeça?' },
    ]},
    explanation: 'É um filtro que anda com a pessoa, e não um bloqueio no roteador: funciona no computador do clube, na casa do amigo e no celular emprestado.',
  },
];

/*
  A prova da AP035.

  Trinta e duas questões, das quais dezoito são sorteadas. Cobre todos os
  requisitos da trilha menos o primeiro, cumprido pelo bloqueio: quem chega aqui
  já concluiu a AP034.

  Os treze que faltavam eram de prática, e quase todos do requisito 3 — as
  marcas escritas à mão, uma por requisito. Uma questão de associar as cobre de
  uma vez, pelo que cada uma produz na página, que é o que separa copiar um
  exemplo de escrever a própria. As de laboratório seguem a mesma regra do resto
  da plataforma: a prova pergunta o que decide o resultado, e não se a pessoa
  fez — o pedido montado peça por peça, a foto de câmera que precisa encolher
  antes de qualquer compressão, o nome do arquivo que bate letra por letra no
  servidor e não batia no computador de casa.
*/
const rawAp035Final: Question[] = [
  {
    id: 'AP035-F-Q1', type: 'multiple_choice',
    requisitos: ['AP035-2.1'],
    prompt: 'Qual é a função do protocolo HTTP?',
    data: { options: [
      { id: 'a', text: 'Transferir dados entre cliente e servidor na World Wide Web.', correct: true },
      { id: 'b', text: 'Enviar mensagens de e-mail entre os servidores de correio da rede.', porque: 'Isso é o SMTP. O HTTP carrega páginas; o correio tem protocolos próprios.' },
      { id: 'c', text: 'Compactar arquivos para que o download fique mais rápido.', porque: 'Compressão existe na web, mas é recurso opcional dentro do HTTP — não a função dele.' },
      { id: 'd', text: 'Proteger o computador contra vírus enquanto se navega na web.', porque: 'O HTTP não protege nada por si. Quem cifra a conversa é o HTTPS; quem examina arquivos é o antivírus.' },
    ]},
    explanation: 'HTTP é o protocolo fundamental da comunicação web.',
  },
  {
    id: 'AP035-F-Q2', type: 'multiple_choice',
    requisitos: ['AP035-2.1', 'AP035-2.4'],
    prompt: 'O que o HTTPS adiciona ao HTTP?',
    data: { options: [
      { id: 'a', text: 'Criptografia TLS/SSL para proteger os dados em trânsito.', correct: true },
      { id: 'b', text: 'Maior velocidade de carregamento, por usar conexão dedicada.', porque: 'Não é sobre velocidade. O S acrescenta sigilo: embaralha os dados para quem estiver no caminho.' },
      { id: 'c', text: 'Compressão das imagens da página, para carregar mais rápido.', porque: 'Compressão é outra coisa e independe do S. O que o HTTPS acrescenta é proteção do que trafega.' },
      { id: 'd', text: 'Tradução automática das páginas para o idioma do visitante.', porque: 'Tradução é recurso do navegador. O HTTPS não olha o conteúdo — existe justamente para que ninguém olhe.' },
    ]},
    explanation: 'HTTPS = HTTP + TLS/SSL. O cadeado no navegador indica conexão segura.',
  },
  {
    id: 'AP035-F-Q3', type: 'multiple_choice',
    requisitos: ['AP035-2.3'],
    prompt: 'Qual é a diferença entre HTML e PHP?',
    data: { options: [
      { id: 'a', text: 'HTML é marcação executada no cliente; PHP é programação executada no servidor.', correct: true },
      { id: 'b', text: 'HTML é mais moderno e veio para substituir o PHP nos sites atuais, por rodar no navegador.', porque: 'O HTML é mais antigo que o PHP, e um não substitui o outro: trabalham em lugares diferentes.' },
      { id: 'c', text: 'PHP cuida do design da página e HTML cuida da lógica do programa.', porque: 'Está invertido. Quem descreve a aparência é o HTML, com o CSS; o PHP calcula, no servidor.' },
      { id: 'd', text: 'São a mesma linguagem, com dois nomes por razões históricas.', porque: 'São distintas, e rodam em máquinas distintas: o HTML no navegador, o PHP no servidor.' },
    ]},
    explanation: 'HTML estrutura a página no navegador; PHP gera conteúdo dinamicamente no servidor.',
  },
  {
    id: 'AP035-F-Q4', type: 'multiple_choice',
    requisitos: ['AP035-2.4'],
    prompt: 'Qual é o formato hexadecimal da cor preta?',
    data: { options: [
      { id: 'a', text: '#000000', correct: true },
      { id: 'b', text: '#FFFFFF', porque: 'Isso é branco: os três canais no máximo. Preto é a ausência dos três.' },
      { id: 'c', text: '#FF0000', porque: 'Isso é vermelho puro. Preto é #000000, sem nenhuma cor acesa.' },
      { id: 'd', text: '#00FF00', porque: 'Isso é verde puro. Preto não tem canal algum aceso.' },
    ]},
    explanation: '#000000 = ausência de vermelho, verde e azul = preto.',
  },
  {
    id: 'AP035-F-Q5', type: 'multiple_choice',
    requisitos: ['AP035-2.6'],
    prompt: 'Qual é a diferença entre GIF e PNG?',
    data: { options: [
      { id: 'a', text: 'GIF suporta animação e 256 cores; PNG suporta transparência e mais cores, sem animação.', correct: true },
      { id: 'b', text: 'PNG aceita animação e GIF não, por isso PNG substituiu o GIF.', porque: 'Também invertido: quem anima é o GIF. O PNG comum guarda imagem parada.' },
      { id: 'c', text: 'GIF é o formato indicado para fotografias, e PNG serve melhor para textos e desenhos simples.', porque: 'Invertido: o GIF tem só 256 cores, o que arruína uma foto. Ele serve para desenhos e animações curtas.' },
      { id: 'd', text: 'Não há diferença prática: os dois guardam a imagem do mesmo jeito.', porque: 'Há, e ela decide a escolha: animação de um lado, transparência e milhões de cores do outro.' },
    ]},
    explanation: 'GIF: 256 cores + animação. PNG: milhões de cores + transparência, sem animação.',
  },
  {
    id: 'AP035-F-Q6', type: 'ordering',
    requisitos: ['AP035-2.1', 'AP035-2.5'],
    prompt: 'Ordene as etapas de carregamento de uma página web.',
    data: {
      items: [
        { id: 'a', text: 'O usuário digita a URL no navegador', order: 1 },
        { id: 'b', text: 'O navegador resolve o domínio via DNS', order: 2 },
        { id: 'c', text: 'O navegador envia requisição HTTP ao servidor', order: 3 },
        { id: 'd', text: 'O servidor responde com HTML e recursos', order: 4 },
        { id: 'e', text: 'O navegador renderiza a página para o usuário', order: 5 },
      ],
    },
    explanation: 'URL → DNS → HTTP → Resposta → Renderização.',
  },
  {
    id: 'AP035-F-Q7', type: 'matching',
    requisitos: ['AP035-3.1', 'AP035-3.2', 'AP035-3.3', 'AP035-3.6', 'AP035-3.9', 'AP035-3.11'],
    prompt: 'Associe cada elemento HTML à sua função.',
    data: {
      pairs: [
        { left: '<html>', right: 'Elemento raiz da página' },
        { left: '<head>', right: 'Metadados e título da página' },
        { left: '<body>', right: 'Conteúdo visível da página' },
        { left: '<a href>', right: 'Cria um hyperlink' },
        { left: '<img>', right: 'Exibe uma imagem' },
        { left: '<table>', right: 'Cria uma tabela' },
      ],
    },
    explanation: 'Cada elemento HTML tem uma função semântica específica na estrutura da página.',
  },
  {
    id: 'AP035-F-Q8', type: 'fill_blank',
    requisitos: ['AP035-2.5'],
    prompt: 'Complete as lacunas sobre estrutura de URL.',
    data: {
      blanks: [
        { id: 'b1', answer: 'https', hint: 'Protocolo seguro' },
        { id: 'b2', answer: 'domínio', hint: 'exemplo.com' },
        { id: 'b3', answer: 'caminho', hint: '/pagina/sobre' },
      ],
    },
    explanation: 'URL: protocolo://domínio/caminho. Ex: https://exemplo.com/pagina',
  },
  {
    id: 'AP035-F-Q9', type: 'multiple_choice',
    requisitos: ['AP035-2.7'],
    prompt: 'Qual é a principal característica do JPEG?',
    data: { options: [
      { id: 'a', text: 'Compressão com perda, ideal para fotografias.', correct: true },
      { id: 'b', text: 'Guarda transparência e animação, como fazem o PNG e o GIF.', porque: 'Isso descreve PNG e GIF. O JPEG não faz nem uma coisa nem outra.' },
      { id: 'c', text: 'Não usa compressão, e por isso gera arquivos grandes.', porque: 'O JPEG comprime bastante — é por isso que uma foto cabe em poucos KB. O preço é perder detalhe.' },
      { id: 'd', text: 'Trabalha com apenas 256 cores, o que limita fotografias.', porque: 'Isso é o GIF. O JPEG lida com milhões de cores, que é o que uma fotografia exige.' },
    ]},
    explanation: 'JPEG usa compressão com perda, reduzindo o tamanho de fotos.',
  },
  {
    id: 'AP035-F-Q10', type: 'multiple_choice',
    requisitos: ['AP035-7.1'],
    prompt: 'O que é Inteligência Artificial generativa?',
    data: { options: [
      { id: 'a', text: 'Sistemas que criam novo conteúdo (texto, imagem, código) a partir de instruções.', correct: true },
      { id: 'b', text: 'Um antivírus que encontra e remove ameaças sozinho, sem que ninguém precise autorizar.', porque: 'Antivírus compara com uma lista de ameaças conhecidas. Generativa é a IA que cria algo novo.' },
      { id: 'c', text: 'Um cabo de rede de alta velocidade usado entre servidores.', porque: 'Cabo é equipamento. IA generativa é software que produz texto, imagem ou código.' },
      { id: 'd', text: 'Um formato de imagem que guarda mais cores que o JPEG.', porque: 'Formato é um jeito de guardar figura pronta. A IA generativa cria a figura que ainda não existia.' },
    ]},
    explanation: 'IA generativa produz conteúdo original, como ChatGPT para texto ou DALL-E para imagens.',
  },
  {
    id: 'AP035-F-Q11', type: 'scenario',
    requisitos: ['AP035-6.1'],
    prompt: 'Você precisa criar um site com 4 páginas interligadas. Qual é a melhor abordagem?',
    data: {
      scenarios: [
        { id: 'a', text: 'Criar 4 arquivos HTML separados, cada um com links <a href> apontando para as outras páginas.', correct: true },
        { id: 'b', text: 'Reunir todo o conteúdo numa única página bem longa, sem nenhum link interno entre as partes.', porque: 'Aí não são quatro páginas: é uma só, muito longa, e o visitante perde a noção de onde está.' },
        { id: 'c', text: 'Criar quatro páginas separadas e informar os endereços de cada uma.', porque: 'Sem link, quem chega numa página não tem como ir às outras. Interligar é justamente o que se pediu.' },
        { id: 'd', text: 'Montar tudo com imagens, sem escrever HTML, e publicar as imagens.', porque: 'A página vira um bloco: o texto não pode ser copiado nem lido por leitor de tela, e a busca não o encontra.' },
      ],
    },
    explanation: 'Um site multi-página usa arquivos HTML separados com hyperlinks <a href> conectando-os.',
  },
  {
    id: 'AP035-F-Q12', type: 'multiple_choice',
    requisitos: ['AP035-3.9'],
    prompt: 'Como você exibe uma imagem em HTML?',
    data: { options: [
      { id: 'a', text: '<img src="foto.jpg" alt="descrição">', correct: true },
      { id: 'b', text: '<image src="foto.jpg" descricao="foto">', porque: 'A tag chama-se img, e não image. Parece razoável, mas o navegador não a reconhece.' },
      { id: 'c', text: '<img href="foto.jpg">', porque: 'A tag está certa, o atributo não: href aponta destino de link. A origem da imagem é o src.' },
      { id: 'd', text: '<picture="foto.jpg">', porque: 'Não existe atributo solto assim. Toda tag tem nome e depois os atributos, no formato nome="valor".' },
    ]},
    explanation: 'O elemento <img> usa o atributo src para o caminho e alt para a descrição.',
  },
  {
    id: 'AP035-F-Q13', type: 'multiple_choice',
    requisitos: ['AP035-2.3'],
    prompt: 'Qual é a diferença entre cliente e servidor?',
    data: { options: [
      { id: 'a', text: 'Cliente é o navegador do usuário; servidor é o computador que hospeda e processa o site.', correct: true },
      { id: 'b', text: 'Cliente e servidor são a mesma coisa, com nomes trocados conforme a empresa.', porque: 'São papéis opostos numa mesma conversa: um pede, o outro responde.' },
      { id: 'c', text: 'Cliente é a parte física da máquina, e servidor é o nome do programa que roda dentro dela.', porque: 'Nada a ver com físico e lógico. Cliente é quem pede a página; servidor é quem a entrega.' },
      { id: 'd', text: 'Servidor é a pessoa que acessa a página e cliente é a empresa que a publicou.', porque: 'Está invertido: quem acessa é o cliente. Servidor é a máquina que hospeda o site.' },
    ]},
    explanation: 'Cliente (navegador) faz requisições; servidor processa e responde com HTML.',
  },
  {
    id: 'AP035-F-Q14', type: 'true_false',
    requisitos: ['AP035-2.3'],
    prompt: 'O PHP é executado no navegador do usuário.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', porque: 'É falso. O PHP roda no servidor e o navegador recebe apenas o HTML que ele produziu — nunca o código.' },
      { id: 'b', text: 'Falso', correct: true },
    ]},
    explanation: 'PHP é executado no SERVIDOR. O usuário recebe apenas o HTML resultante.',
  },
  {
    id: 'AP035-F-Q15', type: 'scenario',
    requisitos: ['AP035-2.6', 'AP035-5.1'],
    prompt: 'Você quer criar um logo com fundo transparente para um site. Qual formato de imagem escolher?',
    data: { scenarios: [
      { id: 'a', text: 'PNG — suporta transparência e mantém qualidade sem perda.', correct: true },
      { id: 'b', text: 'JPEG — não suporta transparência.', porque: 'O JPEG não guarda transparência: o fundo do logo sairia branco, como um retângulo sobre a página.' },
      { id: 'c', text: 'GIF, porque guarda transparência, ainda que limitado a 256 cores.', porque: 'Guarda, mas com 256 cores e bordas duras. Um logo com degradê fica serrilhado.' },
      { id: 'd', text: 'BMP — formato não web.', porque: 'O BMP praticamente não é usado na web: gera arquivos enormes por não comprimir.' },
    ]},
    explanation: 'PNG é ideal para logos: transparência + milhões de cores + sem perda.',
  },
  {
    id: 'AP035-F-Q16', type: 'fill_blank',
    requisitos: ['AP035-2.4'],
    prompt: 'Complete: Na cor #FF0000, FF é vermelho _____, 00 é verde _____, e 00 é azul _____.',
    data: {
      blanks: [
        { id: 'b1', answer: 'máximo', hint: 'FF = valor máximo' },
        { id: 'b2', answer: 'nenhum', hint: '00 = ausência' },
        { id: 'b3', answer: 'nenhum', hint: '00 = ausência' },
      ],
    },
    explanation: '#FF0000 = vermelho máximo, sem verde nem azul = vermelho puro.',
  },
  {
    id: 'AP035-F-Q17', type: 'matching',
    requisitos: ['AP035-2.6', 'AP035-2.7'],
    prompt: 'Associe cada formato de imagem à sua característica.',
    data: {
      pairs: [
        { left: 'JPEG', right: 'Compressão com perda, ideal para fotos' },
        { left: 'PNG', right: 'Transparência e compressão sem perda' },
        { left: 'GIF', right: 'Animação e apenas 256 cores' },
      ],
    },
    explanation: 'Cada formato é otimizado para um tipo de conteúdo visual.',
  },
  {
    /* Era a definição de IA generativa outra vez, com as mesmas alternativas
       da Q10 e a mesma explicação — a prova cobrava duas vezes a mesma coisa.
       A definição vale uma vez; esta agora mede o entendimento dela, no
       engano que mais custa caro: achar que o assistente procura a resposta
       em algum lugar, em vez de montá-la. */
    id: 'AP035-F-Q18', type: 'multiple_choice',
    requisitos: ['AP035-7.1'],
    prompt: 'Você faz a mesma pergunta duas vezes ao assistente de IA e recebe duas respostas diferentes. Por quê?',
    data: { options: [
      { id: 'a', text: 'Ele monta a resposta pedaço por pedaço, escolhendo entre continuações prováveis, em vez de buscar uma resposta guardada.', correct: true },
      { id: 'b', text: 'Porque entre uma pergunta e outra a Internet mudou, e ele leu uma página nova sobre o assunto.', porque: 'Ele não sai lendo a Internet a cada pergunta. A diferença vem de como a resposta é montada, e não de o mundo ter mudado em dez segundos.' },
      { id: 'c', text: 'Porque a primeira resposta estava errada e ele percebeu sozinho, corrigindo na segunda vez.', porque: 'Ele não sabe qual das duas está certa: as duas saíram do mesmo jeito. Conferir continua sendo trabalho de quem perguntou.' },
      { id: 'd', text: 'Porque cada resposta vem de um site diferente, e ele mostra o que achou em cada um deles.', porque: 'Resposta de IA generativa não é recorte de site. Ela é escrita na hora, e é por isso que ela pode inventar o que nenhum site diz.' },
    ]},
    explanation: 'O modelo escreve a resposta na hora, escolhendo a cada passo entre continuações prováveis. Por isso a mesma pergunta rende textos diferentes — e por isso o que ele diz precisa ser conferido.',
  },
  {
    id: 'AP035-F-Q19', type: 'true_false',
    requisitos: ['AP035-7.1'],
    prompt: 'A IA pode produzir informações incorretas, conhecidas como alucinações.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', correct: true },
      { id: 'b', text: 'Falso', porque: 'É verdadeiro. A IA pode afirmar com segurança algo que não existe — por isso se confere antes de usar.' },
    ]},
    explanation: 'Modelos de IA podem gerar respostas plausíveis, mas factualmente incorretas.',
  },
  {
    id: 'AP035-F-Q20', type: 'ordering',
    requisitos: ['AP035-7.1'],
    prompt: 'Ordene as etapas de aprendizado de um modelo de IA.',
    data: {
      items: [
        { id: 'a', text: 'O modelo analisa milhões de exemplos (treinamento)', order: 1 },
        { id: 'b', text: 'O modelo identifica padrões nos dados', order: 2 },
        { id: 'c', text: 'O modelo usa os padrões para responder ou criar', order: 3 },
      ],
    },
    explanation: 'Treinamento → Padrões → Previsão/Geração.',
  },
  {
    id: 'AP035-F-Q21', type: 'scenario',
    requisitos: ['AP035-8.1'],
    prompt: 'Você usa IA para gerar um texto para um trabalho. O que deve fazer antes de entregar?',
    data: { scenarios: [
      { id: 'a', text: 'Revisar todo o conteúdo, verificar as informações e adicionar sua própria análise.', correct: true },
      { id: 'b', text: 'Entregar exatamente como a ferramenta gerou, sem ler nem revisar antes.', porque: 'O texto pode trazer erro ou invenção. Entregar sem ler transfere a você a responsabilidade por algo que não conferiu.' },
      { id: 'c', text: 'Não usar inteligência artificial em etapa alguma do trabalho, por simples precaução.', porque: 'Usar não é o problema — usar sem revisar é. A ferramenta ajuda a começar; a checagem continua sua.' },
      { id: 'd', text: 'Esconder que usou a ferramenta, mesmo se alguém perguntar diretamente.', porque: 'Omitir quando perguntam é mentir sobre como o trabalho foi feito. Dizer que usou não tira o mérito de quem revisou.' },
    ]},
    explanation: 'A IA é uma ferramenta. O conteúdo deve ser revisado com pensamento crítico.',
  },
  {
    id: 'AP035-F-Q22', type: 'multiple_choice',
    requisitos: ['AP035-2.2', 'AP035-3.6'],
    prompt: 'Qual elemento HTML cria um hyperlink?',
    data: { options: [
      { id: 'a', text: '<a href="url">texto</a>', correct: true },
      { id: 'b', text: '<link>texto</link>', porque: 'A tag link existe, mas serve para ligar a página a arquivos como o CSS — e não aparece na tela.' },
      { id: 'c', text: '<href="url">texto</href>', porque: 'href é atributo, não tag. Ele precisa estar dentro de <a>, que é quem cria o link.' },
      { id: 'd', text: '<url>texto</url>', porque: 'Não existe tag url em HTML. O endereço vai num atributo, não no nome da tag.' },
    ]},
    explanation: 'A tag <a> com atributo href cria links entre páginas.',
  },
  {
    id: 'AP035-F-Q23', type: 'matching',
    requisitos: ['AP035-3.4', 'AP035-3.5', 'AP035-3.7', 'AP035-3.8', 'AP035-3.9', 'AP035-3.10', 'AP035-3.12', 'AP035-3.13'],
    prompt: 'Associe cada marca ao que ela produz na página.',
    data: {
      pairs: [
        { left: '<p>', right: 'Um parágrafo inteiro de texto' },
        { left: '<b>', right: 'O trecho em negrito' },
        { left: '<i>', right: 'O trecho em itálico' },
        { left: '<img>', right: 'Uma imagem trazida de um arquivo' },
        { left: '<br>', right: 'A quebra de linha ali mesmo' },
        { left: '<hr>', right: 'Uma linha separando duas partes' },
        { left: '<tr>', right: 'Uma linha da tabela' },
        { left: '<td>', right: 'Uma célula dentro da linha' },
      ],
    },
    explanation: 'São as marcas que o requisito 3 pede escritas à mão. Reconhecer o que cada uma faz é o que separa copiar um exemplo de escrever a página.',
  },
  {
    id: 'AP035-F-Q24', type: 'multiple_choice',
    requisitos: ['AP035-4.1', 'AP035-3.11'],
    prompt: 'O que uma tabela precisa ter para estar completa, e não só existir?',
    data: { options: [
      { id: 'a', text: 'Linhas, células e a primeira linha nomeando as colunas.', correct: true },
      { id: 'b', text: 'A marca de abrir e a de fechar a tabela, e nada mais.', porque: 'Uma tabela vazia é válida e não mostra nada. Ela precisa das linhas e do que vai dentro delas.' },
      { id: 'c', text: 'Uma borda declarada, para que as divisões apareçam.', porque: 'A borda é aparência, e se resolve com estilo. A tabela existe e funciona sem ela.' },
      { id: 'd', text: 'O mesmo número de linhas e de colunas, para ficar quadrada.', porque: 'Tabela não precisa ser quadrada. O que precisa bater é o número de células em cada linha.' },
    ]},
    explanation: 'Sem a linha de cabeçalho, quem lê — e quem ouve a página num leitor de tela — recebe uma grade de números sem saber o que cada coluna significa.',
  },
  {
    id: 'AP035-F-Q25', type: 'fill_blank',
    requisitos: ['AP035-3.1', 'AP035-3.2', 'AP035-3.3'],
    prompt: 'Complete o esqueleto: a marca que envolve o documento inteiro é _____, a que guarda o título e as informações da página é _____, e a que guarda o que aparece na tela é _____.',
    data: {
      blanks: [
        { id: 'b1', answer: 'html', aceitas: ['<html>', 'html>'], hint: 'Envolve tudo, do começo ao fim do arquivo' },
        { id: 'b2', answer: 'head', aceitas: ['<head>', 'head>'], hint: 'Fica no alto e não desenha nada na página' },
        { id: 'b3', answer: 'body', aceitas: ['<body>', 'body>'], hint: 'É onde vai tudo o que a pessoa vê' },
      ],
    },
    explanation: 'É o mesmo esqueleto em toda página de todo site, e escrever texto fora do corpo é o motivo mais comum de uma página abrir em branco.',
  },
  {
    id: 'AP035-F-Q26', type: 'scenario',
    requisitos: ['AP035-5.2'],
    prompt: 'Você desenhou os cinco botões do menu e cada um saiu de um tamanho e de uma cor. O que isso custa à página?',
    data: { scenarios: [
      { id: 'a', text: 'Eles deixam de parecer um conjunto, e o menu vira cinco coisas soltas.', correct: true },
      { id: 'b', text: 'Nada: a variedade deixa o menu mais bonito e mais fácil de ver.', porque: 'Variedade sem regra vira ruído. Num menu, é a repetição que diz que aqueles cinco pertencem ao mesmo grupo.' },
      { id: 'c', text: 'A página fica mais pesada, porque cores diferentes ocupam mais espaço.', porque: 'A cor não muda o tamanho do arquivo desse jeito. O prejuízo aqui é de leitura, e não de peso.' },
      { id: 'd', text: 'Os botões param de funcionar como links, por não serem iguais.', porque: 'A aparência não interfere no link. O que se perde é a pessoa reconhecer o menu de relance.' },
    ]},
    explanation: 'Botão de navegação é peça de um conjunto: mesmo tamanho, mesma cor e mesma letra nos cinco é o que faz o olho entender que ali é o menu.',
  },
  {
    id: 'AP035-F-Q27', type: 'multiple_choice',
    requisitos: ['AP035-6.2', 'AP035-6.3'],
    prompt: 'No site de quatro páginas, o que a galeria e a página de contato precisam ter, cada uma?',
    data: { options: [
      { id: 'a', text: 'A galeria, ao menos uma imagem; o contato, um formulário.', correct: true },
      { id: 'b', text: 'As duas precisam de uma tabela organizando o conteúdo.', porque: 'Tabela é para dado em linha e coluna. Foto e formulário não são isso.' },
      { id: 'c', text: 'A galeria, um formulário de envio; o contato, uma imagem.', porque: 'Está trocado: quem recebe o que a pessoa escreve é o contato, e quem mostra fotos é a galeria.' },
      { id: 'd', text: 'As duas precisam apenas do menu, como as outras páginas.', porque: 'O menu todas têm. O que faz cada uma existir é o conteúdo próprio dela.' },
    ]},
    explanation: 'Cada página do site tem um trabalho. A imagem precisa do src e do alt; o formulário, de um campo e de um botão — sem os dois, ele não recebe nada.',
  },
  {
    id: 'AP035-F-Q28', type: 'multiple_choice',
    requisitos: ['AP035-8.2', 'AP035-8.3'],
    prompt: 'Ao pedir uma imagem e um logotipo à IA, o que faz o pedido render mais?',
    data: { options: [
      { id: 'a', text: 'Dizer as partes: cena, hora e estilo; forma, símbolo e cores.', correct: true },
      { id: 'b', text: 'Escrever o pedido mais curto possível, para não confundir.', porque: 'Pedido curto devolve o lugar-comum: ela preenche sozinha o que você não disse.' },
      { id: 'c', text: 'Pedir a mesma coisa várias vezes até vir o resultado certo.', porque: 'Repetir sem mudar o pedido devolve variações do mesmo. Quem muda o resultado é o que se acrescenta.' },
      { id: 'd', text: 'Pedir em inglês, língua em que essas ferramentas funcionam.', porque: 'Elas entendem português. O que decide o resultado é o quanto o pedido descreve.' },
    ]},
    explanation: 'O pedido é montado peça por peça, e cada peça que falta é uma escolha que a ferramenta faz por você — quase sempre a mais óbvia.',
  },
  {
    id: 'AP035-F-Q29', type: 'multiple_choice',
    requisitos: ['AP035-8.1'],
    prompt: 'A IA escreveu o texto do seu site sobre o clube. Por que ele não pode ir para a página do jeito que veio?',
    data: { options: [
      { id: 'a', text: 'Porque ela não conhece o seu clube: os fatos precisam ser conferidos.', correct: true },
      { id: 'b', text: 'Porque texto de IA não pode ser publicado em site nenhum.', porque: 'Pode, e muita gente publica. O que não se pode é publicar sem ler e sem conferir.' },
      { id: 'c', text: 'Porque ele vem sempre com erros de português a corrigir.', porque: 'O português costuma vir certo, e é isso que engana: o texto soa bem e pode dizer o que não é.' },
      { id: 'd', text: 'Porque o texto dela é grande demais para caber numa página.', porque: 'O tamanho se pede junto. O problema é o conteúdo, e não a quantidade de linhas.' },
    ]},
    explanation: 'Ela monta a continuação mais provável a partir do que já leu. O nome do seu clube, o horário da reunião e o que a unidade fez no ano ela não tem como saber.',
  },
  {
    id: 'AP035-F-Q30', type: 'multiple_choice',
    requisitos: ['AP035-2.2'],
    prompt: 'Além do endereço de destino, o que todo link precisa ter para servir a quem lê?',
    data: { options: [
      { id: 'a', text: 'Um texto que diga para onde ele vai.', correct: true },
      { id: 'b', text: 'Uma cor diferente do resto do texto da página.', porque: 'O navegador já pinta e sublinha por padrão. O que ele não inventa é o texto.' },
      { id: 'c', text: 'A palavra "aqui", que é o que a pessoa procura para clicar.', porque: 'É o pior texto possível: quem ouve a lista de links da página escuta "aqui" e não sabe o destino de nenhum.' },
      { id: 'd', text: 'Uma imagem ao lado, indicando que aquilo é clicável.', porque: 'Imagem ajuda em alguns casos e não é obrigatória. O que não pode faltar é o texto do próprio link.' },
    ]},
    explanation: 'Link sem endereço não leva a lugar nenhum; link sem texto ninguém encontra para clicar. As duas metades são obrigatórias.',
  },
  {
    id: 'AP035-F-Q31', type: 'scenario',
    requisitos: ['AP035-5.1'],
    prompt: 'A página do clube demora a aparecer no celular. Ela tem oito fotos de acampamento, cada uma direto da câmera. Por onde começar?',
    data: { scenarios: [
      { id: 'a', text: 'Reduzir cada foto para o tamanho em que ela aparece na tela.', correct: true },
      { id: 'b', text: 'Trocar as oito fotos por uma só, para carregar menos coisa.', porque: 'Resolve tirando o conteúdo. As oito podem ficar, desde que pesem o que precisam pesar.' },
      { id: 'c', text: 'Publicar as fotos em outro site e ligar para lá.', porque: 'Elas continuariam sendo baixadas do mesmo jeito, agora de outro endereço.' },
      { id: 'd', text: 'Passar as oito para PNG, que comprime sem perder nada.', porque: 'Para fotografia o PNG costuma sair maior que o JPEG. E os pixels de sobra continuariam lá.' },
    ]},
    explanation: 'Foto de câmera chega com milhares de pixels de largura. Reduzir para o tamanho de exibição costuma cortar mais de 90% antes de qualquer compressão.',
  },
  {
    id: 'AP035-F-Q32', type: 'scenario',
    requisitos: ['AP035-6.1'],
    prompt: 'Você terminou as quatro páginas e o menu de cada uma. Ao clicar em Galeria, o navegador diz que a página não foi encontrada. O que conferir primeiro?',
    data: { scenarios: [
      { id: 'a', text: 'Se o nome no link bate letra por letra com o do arquivo.', correct: true },
      { id: 'b', text: 'Se a página da galeria tem conteúdo suficiente para abrir.', porque: 'Página vazia abre normalmente, em branco. Esse aviso é de arquivo não encontrado.' },
      { id: 'c', text: 'Se o site foi publicado num servidor que aceita quatro páginas.', porque: 'Não existe limite de páginas. O aviso aponta para um endereço que não achou arquivo.' },
      { id: 'd', text: 'Se as quatro páginas estão em pastas separadas, uma para cada.', porque: 'Elas ficam na mesma pasta, e é isso que faz o nome do arquivo bastar no link.' },
    ]},
    explanation: 'No servidor, maiúscula e minúscula são letras diferentes: galeria.html e Galeria.html são dois arquivos. É o erro que funciona no seu computador e quebra depois de publicado.',
  },
];

/*
  A prova final da AP041.

  Quarenta e três questões, das quais vinte e três são sorteadas. Cobre os cinco
  blocos do documento oficial na proporção em que eles pesam na trilha:
  história, as sete definições, os cuidados, as nove peças e o trabalho com
  pastas. Nada aqui pede data decorada — o requisito 1 pede pesquisar e
  escrever, e isso é avaliado na redação guiada, não numa alternativa.

  ── E é a única que pergunta sobre todos os requisitos ───────────────────
  Eram vinte e sete questões, e três operações de pasta — criar e renomear,
  mover e criar atalho — não tinham pergunta nenhuma: elas se demonstram no
  laboratório, e a prova nunca as tinha cobrado. Uma questão de ligar resolve as
  cinco de uma vez, pelo que cada operação deixa no fim, que é justamente onde
  copiar e mover se separam.

  As dezesseis novas também desfazem a pouca variedade que a prova tinha: eram
  duzentos e setenta e dois conjuntos distintos em quinhentos sorteios, e agora
  são quinhentos em quinhentos. Duas delas medem cinco requisitos cada — as
  operações de pasta e o sentido em que a informação anda em cada periférico —,
  e é por isso que o piso do sorteio caiu de dezoito para catorze enquanto a
  cobertura passou de vinte e três requisitos para os vinte e seis.
*/
const rawAp041Final: Question[] = [
  {
    id: 'AP041-F-Q1', type: 'multiple_choice',
    requisitos: ['AP041-1.1'],
    prompt: 'O ábaco serve para:',
    data: { options: [
      { id: 'a', text: 'Ajudar a pessoa a guardar números enquanto ela mesma calcula.', correct: true },
      { id: 'b', text: 'Fazer a conta sozinho, sem ninguém precisar acompanhar nada.',
        porque: 'Quem calcula no ábaco é a pessoa. Máquina que calcula sozinha só veio com a Pascalina.' },
      { id: 'c', text: 'Guardar arquivos e textos escritos, como um caderno de anotações.',
        porque: 'Ele não guarda texto: representa números, com contas que deslizam em varetas.' },
      { id: 'd', text: 'Medir o tempo que uma tarefa demora, parecido com um relógio.',
        porque: 'Ábaco não mede tempo. O que ele representa é quantidade.' },
    ]},
    explanation: 'O ábaco é um apoio para a memória de quem calcula, e não uma máquina de calcular.',
  },
  {
    id: 'AP041-F-Q2', type: 'multiple_choice',
    requisitos: ['AP041-1.1'],
    prompt: 'A máquina analítica de Charles Babbage é importante porque:',
    data: { options: [
      { id: 'a', text: 'Foi o primeiro computador a ser vendido para o público em geral, nas lojas.',
        porque: 'Ela nunca chegou a ser construída. Vender ao público aconteceu mais de um século depois.' },
      { id: 'b', text: 'Seria a primeira máquina a seguir instruções, e não uma conta só.', correct: true },
      { id: 'c', text: 'Substituiu o ábaco nas escolas e nos comércios daquela época.',
        porque: 'Ela não saiu do papel, então não substituiu coisa alguma.' },
      { id: 'd', text: 'Foi construída por Ada Lovelace, que também a programou depois.',
        porque: 'Ada Lovelace escreveu o programa; o projeto era de Babbage, e ninguém a construiu.' },
    ]},
    explanation: 'É a ideia de computador: uma máquina que faz a conta que mandarem, e não uma só.',
  },
  {
    id: 'AP041-F-Q3', type: 'ordering',
    requisitos: ['AP041-1.1'],
    prompt: 'Ordene as invenções, da mais antiga para a mais nova.',
    data: {
      items: [
        { id: 'a', text: 'O ábaco ajuda a contar, com contas que deslizam em varetas', order: 1 },
        { id: 'b', text: 'A Pascalina soma e subtrai por meio de engrenagens', order: 2 },
        { id: 'c', text: 'O ENIAC funciona com válvulas e ocupa uma sala inteira', order: 3 },
        { id: 'd', text: 'O transistor toma o lugar da válvula e encolhe as máquinas', order: 4 },
        { id: 'e', text: 'O computador pessoal chega à casa das famílias', order: 5 },
      ],
    },
    explanation: 'Primeiro a pessoa calculava, depois a máquina calculou, depois ela seguiu instruções — e então encolheu.',
  },
  {
    id: 'AP041-F-Q4', type: 'multiple_choice',
    requisitos: ['AP041-2.1'],
    prompt: 'Hardware é:',
    data: { options: [
      { id: 'a', text: 'A parte física do computador, que dá para pegar com a mão.', correct: true },
      { id: 'b', text: 'O conjunto dos programas instalados na máquina pelo usuário.',
        porque: 'Isso é software. Hardware ocupa lugar no mundo: teclado, tela, cabos.' },
      { id: 'c', text: 'A parte mais difícil de aprender a usar num computador novo.',
        porque: '"Hard" aqui é duro no sentido de físico, e não de difícil.' },
      { id: 'd', text: 'A memória onde ficam guardados os arquivos quando desligado.',
        porque: 'Isso é o HD ou o SSD, que são só uma peça. Hardware é o conjunto delas.' },
    ]},
    explanation: 'Se cai no seu pé e dói, é hardware.',
  },
  {
    id: 'AP041-F-Q5', type: 'multiple_choice',
    requisitos: ['AP041-2.2'],
    prompt: 'Software é:',
    data: { options: [
      { id: 'a', text: 'As peças de dentro do gabinete, escondidas atrás da tampa.',
        porque: 'Isso é hardware. Software não tem peça: são instruções.' },
      { id: 'b', text: 'Os programas: as instruções que dizem à máquina o que fazer.', correct: true },
      { id: 'c', text: 'Os arquivos que a pessoa cria, como fotos e trabalhos da escola.',
        porque: 'Arquivo é o que o programa abre ou produz. O programa em si é o software.' },
      { id: 'd', text: 'A parte macia do computador, feita para não machucar quem usa.',
        porque: '"Soft" quer dizer que muda fácil: instala, apaga e atualiza sem trocar peça.' },
    ]},
    explanation: 'Se você apaga e instala de novo sem trocar peça nenhuma, é software.',
  },
  {
    id: 'AP041-F-Q6', type: 'multiple_choice',
    requisitos: ['AP041-2.3'],
    prompt: 'O sistema operacional é:',
    data: { options: [
      { id: 'a', text: 'O programa principal, que organiza memória, arquivos e peças.', correct: true },
      { id: 'b', text: 'O programa que abre páginas da internet e guarda os favoritos.',
        porque: 'Isso é o navegador, e ele roda dentro do sistema operacional.' },
      { id: 'c', text: 'A peça que faz as contas e comanda as outras peças da máquina.',
        porque: 'Isso é a CPU, que é hardware. O sistema operacional é software.' },
      { id: 'd', text: 'O antivírus que fica ligado protegendo a máquina o tempo todo.',
        porque: 'Antivírus é um programa entre muitos, e também roda dentro do sistema.' },
    ]},
    explanation: 'Windows, Linux, macOS e Android são sistemas operacionais — e o celular também tem o seu.',
  },
  {
    id: 'AP041-F-Q7', type: 'multiple_choice',
    requisitos: ['AP041-2.4'],
    prompt: 'Para que serve um driver?',
    data: { options: [
      { id: 'a', text: 'Para deixar a máquina mais rápida, liberando memória parada.',
        porque: 'Driver não acelera nada: ele traduz. Quem cuida da memória é o sistema.' },
      { id: 'b', text: 'Para ensinar o sistema a conversar com um modelo de peça.', correct: true },
      { id: 'c', text: 'Para guardar cópia dos arquivos toda vez que algo é salvo.',
        porque: 'Isso é cópia de segurança. Driver não guarda arquivo nenhum.' },
      { id: 'd', text: 'Para dirigir o computador de longe, de outro lugar da casa.',
        porque: 'Apesar do nome, driver não tem relação com dirigir à distância.' },
    ]},
    explanation: 'Existem milhares de modelos de impressora; o driver é o tradutor de cada um.',
  },
  {
    id: 'AP041-F-Q8', type: 'fill_blank',
    requisitos: ['AP041-2.6', 'AP041-2.7'],
    prompt: 'Complete: a memória que esvazia ao desligar é a _____, e a que já vem gravada de fábrica com as instruções para ligar é a _____.',
    data: {
      blanks: [
        { id: 'b1', answer: 'RAM', aceitas: ['ram', 'memória RAM', 'memoria RAM'], hint: 'A mesa de trabalho' },
        { id: 'b2', answer: 'ROM', aceitas: ['rom', 'memória ROM', 'memoria ROM'], hint: 'O bilhete colado na porta' },
      ],
    },
    explanation: 'RAM é a mesa, que esvazia quando a luz apaga. ROM é o bilhete colado, gravado de fábrica.',
  },
  {
    id: 'AP041-F-Q9', type: 'multiple_choice',
    requisitos: ['AP041-2.5'],
    prompt: 'A principal diferença entre o HD e o SSD é que:',
    data: { options: [
      { id: 'a', text: 'O HD tem discos que giram, e o SSD não tem peça que se mexa.', correct: true },
      { id: 'b', text: 'O HD guarda arquivos e o SSD guarda apenas os programas do sistema.',
        porque: 'Os dois guardam de tudo. A diferença está em como gravam.' },
      { id: 'c', text: 'O SSD perde tudo ao desligar, e só o HD mantém os arquivos.',
        porque: 'Os dois mantêm. Quem perde tudo ao desligar é a RAM.' },
      { id: 'd', text: 'O HD é mais novo e veio para substituir o SSD nas máquinas atuais.',
        porque: 'É o contrário: o HD é mais antigo, e os computadores novos vêm com SSD.' },
    ]},
    explanation: 'Sem peça girando, o SSD é mais rápido, mais silencioso e aguenta melhor um tranco.',
  },
  {
    id: 'AP041-F-Q10', type: 'true_false',
    requisitos: ['AP041-2.6'],
    prompt: 'Tudo o que está na memória RAM continua guardado depois de o computador ser desligado.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro',
        porque: 'A RAM só se mantém com energia. Salvar é justamente passar o que está nela para o disco.' },
      { id: 'b', text: 'Falso', correct: true },
    ]},
    explanation: 'É por isso que um trabalho não salvo se perde quando falta luz.',
  },
  {
    id: 'AP041-F-Q11', type: 'matching',
    requisitos: ['AP041-2.5', 'AP041-2.6', 'AP041-2.7'],
    prompt: 'Ligue cada memória ao que ela guarda.',
    data: { pairs: [
      { left: 'HD ou SSD', right: 'Seus arquivos e programas, mesmo desligado' },
      { left: 'RAM', right: 'O que está aberto agora, e esvazia ao desligar' },
      { left: 'ROM', right: 'As instruções de fábrica para a máquina ligar' },
    ]},
    explanation: 'Armário, mesa de trabalho e bilhete colado na porta.',
  },
  {
    id: 'AP041-F-Q12', type: 'multiple_choice',
    requisitos: ['AP041-4.1', 'AP041-4.2', 'AP041-4.5'],
    prompt: 'Teclado, mouse e scanner têm em comum que:',
    data: { options: [
      { id: 'a', text: 'Levam informação de fora para dentro do computador.', correct: true },
      { id: 'b', text: 'Mostram para a pessoa o resultado do que a máquina fez.',
        porque: 'Isso é saída, e é trabalho do monitor e da impressora.' },
      { id: 'c', text: 'Guardam os dados enquanto a máquina estiver desligada.',
        porque: 'Guardar é do HD ou do SSD. Nenhum dos três retém nada.' },
      { id: 'd', text: 'Fazem as contas que os programas abertos vão precisar.',
        porque: 'Quem calcula é a CPU. Os três apenas levam informação para dentro.' },
    ]},
    explanation: 'Digitar, clicar e digitalizar são três jeitos de a informação entrar.',
  },
  {
    id: 'AP041-F-Q13', type: 'multiple_choice',
    requisitos: ['AP041-4.4', 'AP041-4.5'],
    prompt: 'A impressora e o scanner:',
    data: { options: [
      { id: 'a', text: 'Fazem o mesmo trabalho, apenas com nomes diferentes.',
        porque: 'Trabalham em sentidos opostos, e por isso não se substituem.' },
      { id: 'b', text: 'Vão em sentidos opostos: um leva ao papel, o outro traz dele.', correct: true },
      { id: 'c', text: 'São os dois aparelhos de entrada, que trazem coisas de fora.',
        porque: 'O scanner é de entrada; a impressora é de saída.' },
      { id: 'd', text: 'Precisam estar sempre ligados um no outro para funcionarem bem.',
        porque: 'São independentes. Só na multifuncional vêm dentro da mesma caixa.' },
    ]},
    explanation: 'O scanner vai do papel para o arquivo; a impressora, do arquivo para o papel.',
  },
  {
    id: 'AP041-F-Q14', type: 'multiple_choice',
    requisitos: ['AP041-4.6'],
    prompt: 'A CPU é responsável por:',
    data: { options: [
      { id: 'a', text: 'Guardar de forma permanente os arquivos e os programas.',
        porque: 'Guardar é do HD ou do SSD. A CPU trabalha com a informação, mas não fica com ela.' },
      { id: 'b', text: 'Fazer as contas e comandar o que cada peça deve fazer.', correct: true },
      { id: 'c', text: 'Mostrar na tela o resultado das operações para o usuário.',
        porque: 'Mostrar é do monitor. A CPU calcula, e outra peça exibe.' },
      { id: 'd', text: 'Repartir a internet entre os aparelhos ligados na casa.',
        porque: 'Isso é o roteador. A CPU trabalha dentro da máquina.' },
    ]},
    explanation: 'CPU quer dizer unidade central de processamento: é o cérebro, e tudo passa por ela.',
  },
  {
    id: 'AP041-F-Q15', type: 'scenario',
    requisitos: ['AP041-4.8'],
    prompt: 'A internet caiu em casa. O técnico diz que o aparelho que traz o sinal da rua queimou. O que precisa ser trocado?',
    data: { scenarios: [
      { id: 'a', text: 'O roteador, que é quem busca o sinal lá na rua e o traz para dentro.',
        porque: 'O roteador fica depois: ele reparte o sinal que já chegou, e não vai buscá-lo.' },
      { id: 'b', text: 'O modem, que recebe o sinal da operadora e o entrega à casa.', correct: true },
      { id: 'c', text: 'A CPU, já que é ela que comanda tudo o que a máquina faz.',
        porque: 'A CPU trabalha dentro do computador. A internet cai igual com a CPU perfeita.' },
      { id: 'd', text: 'O monitor, porque sem ele não dá para ver as páginas abrindo.',
        porque: 'Sem monitor você não enxerga, mas o sinal continua chegando.' },
    ]},
    explanation: 'Quem faz a ponte com a rua é o modem. O roteador só trabalha com o que já entrou.',
  },
  {
    id: 'AP041-F-Q16', type: 'multiple_choice',
    requisitos: ['AP041-3.2'],
    prompt: 'Manutenção preventiva quer dizer:',
    data: { options: [
      { id: 'a', text: 'Cuidar da máquina antes que ela apresente problema.', correct: true },
      { id: 'b', text: 'Consertar a máquina assim que ela parar de funcionar.',
        porque: 'Isso é corretiva. Preventiva acontece enquanto ainda está tudo bem.' },
      { id: 'c', text: 'Trocar todas as peças por peças novas uma vez por ano.',
        porque: 'Trocar peça boa é desperdício. Prevenir é limpar, atualizar e copiar.' },
      { id: 'd', text: 'Deixar o computador desligado o máximo de tempo possível.',
        porque: 'Não usar não é cuidar. Máquina parada também junta poeira.' },
    ]},
    explanation: 'É a mesma ideia de escovar os dentes: escova-se para não doer, e não porque já dói.',
  },
  {
    id: 'AP041-F-Q17', type: 'true_false',
    requisitos: ['AP041-3.1'],
    prompt: 'Antes de limpar o computador, ele deve estar desligado.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', correct: true },
      { id: 'b', text: 'Falso',
        porque: 'É verdadeiro. Limpar ligado arrisca choque, curto-circuito e apertar teclas sem querer.' },
    ]},
    explanation: 'E o produto de limpeza vai no pano, nunca direto na tela.',
  },
  {
    id: 'AP041-F-Q18', type: 'scenario',
    requisitos: ['AP041-5.6'],
    prompt: 'A Bia baixou trinta fotos do acampamento e elas estão todas soltas na área de trabalho. O que resolve melhor?',
    data: { scenarios: [
      { id: 'a', text: 'Criar uma pasta chamada Acampamento e mover as fotos para dentro.', correct: true },
      { id: 'b', text: 'Renomear as trinta fotos, uma por uma, com o nome do acampamento.',
        porque: 'Renomear ajuda a achar, mas elas continuam espalhadas pela área de trabalho.' },
      { id: 'c', text: 'Apagar as que não ficaram boas e deixar o resto onde já estava.',
        porque: 'Apagar diminui a bagunça, mas não organiza o que sobrou.' },
      { id: 'd', text: 'Deixar como está e usar a busca do sistema toda vez que precisar.',
        porque: 'A busca acha uma foto por vez. Uma pasta mantém as trinta juntas.' },
    ]},
    explanation: 'Pasta é o que mantém junto o que pertence junto — e é o que o requisito 5 pede na prática.',
  },
  {
    id: 'AP041-F-Q19', type: 'fill_blank',
    requisitos: ['AP041-2.1', 'AP041-2.2'],
    prompt: 'Complete: o que dá para pegar com a mão é o _____; os programas, que não se pegam, são o _____.',
    data: {
      blanks: [
        { id: 'b1', answer: 'hardware', aceitas: ['Hardware'], hint: 'A parte física' },
        { id: 'b2', answer: 'software', aceitas: ['Software'], hint: 'As instruções' },
      ],
    },
    explanation: 'Um precisa do outro: computador sem software é violão que ninguém toca.',
  },
  {
    id: 'AP041-F-Q20', type: 'multiple_choice',
    requisitos: ['AP041-4.3'],
    prompt: 'Qual é a função do monitor?',
    data: { options: [
      { id: 'a', text: 'Mostrar o que o computador está fazendo naquele momento.', correct: true },
      { id: 'b', text: 'Guardar as imagens e os textos que foram abertos nele.', porque: 'O monitor não guarda nada: apagou a tela, não sobrou imagem. Quem guarda é o disco.' },
      { id: 'c', text: 'Enviar para o computador o que a pessoa desenha nele.', porque: 'Isso seria entrada. O monitor comum só exibe o que já foi calculado.' },
      { id: 'd', text: 'Fazer as contas necessárias para desenhar cada figura.', porque: 'As contas são da CPU e da placa de vídeo. O monitor recebe pronto e acende os pontos.' },
    ]},
    explanation: 'Monitor é saída: ele entrega aos olhos o que a máquina já resolveu por dentro.',
  },
  {
    id: 'AP041-F-Q21', type: 'multiple_choice',
    requisitos: ['AP041-4.7'],
    prompt: 'Para que servem os cabos de um computador?',
    data: { options: [
      { id: 'a', text: 'Levar energia e também sinal de uma peça até a outra.', correct: true },
      { id: 'b', text: 'Levar apenas energia elétrica da tomada até o aparelho.', porque: 'Muitos levam informação: o cabo do monitor carrega a imagem, e o de rede carrega os dados.' },
      { id: 'c', text: 'Segurar as peças no lugar para elas não se soltarem.', porque: 'Quem prende peça é parafuso e encaixe. O cabo serve para ligar, não para sustentar.' },
      { id: 'd', text: 'Guardar os arquivos enquanto eles passam de uma peça a outra.', porque: 'Nada fica guardado num cabo: ele é caminho de passagem, e não depósito.' },
    ]},
    explanation: 'Há cabo de força e cabo de sinal. Um leva energia; o outro leva conversa entre as peças.',
  },
  {
    id: 'AP041-F-Q22', type: 'multiple_choice',
    requisitos: ['AP041-4.9'],
    prompt: 'O que faz o roteador?',
    data: { options: [
      { id: 'a', text: 'Reparte a internet entre os aparelhos da casa.', correct: true },
      { id: 'b', text: 'Traz o sinal da operadora da rua para dentro.', porque: 'Esse é o modem. O roteador trabalha com o sinal que já entrou na casa.' },
      { id: 'c', text: 'Aumenta a velocidade que foi contratada na operadora.', porque: 'A velocidade é a contratada. O roteador divide o que existe, sem criar mais.' },
      { id: 'd', text: 'Guarda as páginas visitadas por quem usa a rede.', porque: 'O roteador encaminha e não arquiva. O histórico fica no navegador de cada um.' },
    ]},
    explanation: 'Modem é a porta da rua; roteador é o corredor que leva a cada quarto.',
  },
  {
    id: 'AP041-F-Q23', type: 'ordering',
    requisitos: ['AP041-3.3'],
    prompt: 'Ordene os passos de desligar o computador do jeito certo.',
    data: {
      items: [
        { id: 'a', text: 'Salvar o trabalho e fechar os programas abertos', order: 1 },
        { id: 'b', text: 'Abrir o menu do sistema e escolher Desligar', order: 2 },
        { id: 'c', text: 'Esperar a tela apagar sozinha, sem apertar nada', order: 3 },
        { id: 'd', text: 'Só então, se for preciso, tirar da tomada', order: 4 },
      ],
    },
    explanation: 'Cada passo dá tempo ao seguinte. Pular um é pedir que o sistema pare no meio de uma gravação.',
  },
  {
    id: 'AP041-F-Q24', type: 'multiple_choice',
    requisitos: ['AP041-3.3'],
    prompt: 'Por que se desliga o computador pelo menu, e não segurando o botão?',
    data: { options: [
      { id: 'a', text: 'Para o sistema fechar os arquivos e gravar o que faltava.', correct: true },
      { id: 'b', text: 'Para o botão de ligar não estragar de tanto ser apertado.', porque: 'O botão aguenta bem. Quem sofre é o que estava sendo gravado quando a energia sumiu.' },
      { id: 'c', text: 'Para a máquina não fazer barulho ao apagar de uma vez só.', porque: 'Barulho não é o problema. O risco é o arquivo aberto ficar corrompido.' },
      { id: 'd', text: 'Para gastar menos energia elétrica ao desligar o aparelho.', porque: 'O consumo é o mesmo. O que muda é a máquina ter ou não tempo de se despedir.' },
    ]},
    explanation: 'Segurar o botão corta a energia na força — é recurso de emergência, para quando a máquina travou de vez.',
  },
  {
    id: 'AP041-F-Q25', type: 'scenario',
    requisitos: ['AP041-3.1'],
    prompt: 'O Davi usa o notebook em cima do edredom e reclama que ele esquenta. Qual é o motivo?',
    data: { scenarios: [
      { id: 'a', text: 'As saídas de ar ficam embaixo, e o tecido tapa todas elas.', correct: true },
      { id: 'b', text: 'A bateria esquenta sempre que o aparelho sai da tomada.', porque: 'A bateria esquenta um pouco, e esquentaria igual na mesa. O tecido é que muda tudo.' },
      { id: 'c', text: 'O quarto costuma ser mais quente do que a sala da casa.', porque: 'A temperatura ajuda pouco. O que prende o calor é o ar que não consegue sair.' },
      { id: 'd', text: 'Notebook esquenta assim mesmo, e não há o que se fazer.', porque: 'Há: numa superfície dura e plana o ar circula, e a máquina trabalha bem mais fria.' },
    ]},
    explanation: 'Mesa, chão de madeira, uma tábua — qualquer superfície dura resolve. O que não pode é tecido tapando a saída do ar.',
  },
  {
    id: 'AP041-F-Q26', type: 'scenario',
    requisitos: ['AP041-5.2'],
    prompt: 'O Téo quer a mesma pasta em dois lugares: na área de trabalho e no pen drive. O que ele faz?',
    data: { scenarios: [
      { id: 'a', text: 'Copia a pasta, porque copiar deixa uma em cada lugar.', correct: true },
      { id: 'b', text: 'Move a pasta, porque mover leva ela para os dois lugares.', porque: 'Mover tira de onde estava. Ele ficaria com uma só, agora no pen drive.' },
      { id: 'c', text: 'Renomeia a pasta, porque o nome novo cria outra igual.', porque: 'Renomear só troca o nome. Continua sendo a mesma pasta, num lugar só.' },
      { id: 'd', text: 'Cria um atalho, porque o atalho é uma segunda cópia.', porque: 'Atalho é só um caminho até a pasta. Sem o original, ele não abre nada.' },
    ]},
    explanation: 'Copiar duplica; mover transporta; o atalho aponta. Três coisas parecidas na tela e bem diferentes no resultado.',
  },
  {
    id: 'AP041-F-Q27', type: 'true_false',
    requisitos: ['AP041-5.5'],
    prompt: 'Esvaziar a lixeira apaga os arquivos de vez, e depois não dá mais para arrastá-los de volta.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', correct: true },
      { id: 'b', text: 'Falso', porque: 'É verdadeiro. Enquanto está na lixeira dá para restaurar; depois de esvaziada, não.' },
    ]},
    explanation: 'A lixeira é a última chance de mudar de ideia. Por isso vale conferir o que há nela antes de esvaziar.',
  },
  {
    id: 'AP041-F-Q28', type: 'matching',
    requisitos: ['AP041-5.1', 'AP041-5.2', 'AP041-5.3', 'AP041-5.4', 'AP041-5.5'],
    prompt: 'Ligue cada operação ao que ela deixa no fim.',
    data: { pairs: [
      { left: 'Criar e renomear', right: 'Uma pasta nova, com o nome que você escolheu' },
      { left: 'Copiar', right: 'A pasta existindo nos dois lugares ao mesmo tempo' },
      { left: 'Mover', right: 'A pasta só no lugar novo, e não mais no antigo' },
      { left: 'Criar atalho', right: 'Um apontador, com a pasta continuando onde estava' },
      { left: 'Excluir e esvaziar a lixeira', right: 'Nada: o arquivo sai da lixeira e não volta' },
    ]},
    explanation: 'As cinco terminam com o arquivo aparecendo em algum lugar novo. O que as separa é o que sobra no lugar de origem.',
  },
  {
    id: 'AP041-F-Q29', type: 'scenario',
    requisitos: ['AP041-5.4'],
    prompt: 'Você quer abrir a pasta do acampamento com um clique na área de trabalho, mas ela precisa continuar guardada em Documentos. O que resolve?',
    data: { scenarios: [
      { id: 'a', text: 'Criar um atalho para ela na área de trabalho.', correct: true },
      { id: 'b', text: 'Copiar a pasta para a área de trabalho.', porque: 'Ficariam duas pastas de verdade, e o que você salvasse numa não apareceria na outra.' },
      { id: 'c', text: 'Mover a pasta para a área de trabalho.', porque: 'Ela sairia de Documentos, que é justamente onde o enunciado pede que ela fique.' },
      { id: 'd', text: 'Renomear a pasta com um nome mais curto.', porque: 'O nome não muda o lugar. A pasta continuaria só em Documentos.' },
    ]},
    explanation: 'O atalho é um apontador de poucos bytes: ele leva você até lá sem tirar nada do lugar, e apagá-lo não apaga a pasta.',
  },
  {
    id: 'AP041-F-Q30', type: 'scenario',
    requisitos: ['AP041-5.3'],
    prompt: 'A pasta das fotos apareceu no pen drive e sumiu do computador. Que operação foi feita?',
    data: { scenarios: [
      { id: 'a', text: 'Mover, que leva a pasta de um lugar para o outro.', correct: true },
      { id: 'b', text: 'Copiar, que é a operação usada para pen drive.', porque: 'Copiar deixaria as duas: uma no computador e outra no pen drive.' },
      { id: 'c', text: 'Criar atalho, que aponta para o lugar novo.', porque: 'O atalho não tira nada do lugar, e o original continuaria visível no computador.' },
      { id: 'd', text: 'Excluir, e o pen drive guardou uma cópia de segurança.', porque: 'Excluir manda para a lixeira e não escreve nada em pen drive nenhum.' },
    ]},
    explanation: 'Copiar e mover terminam do mesmo jeito no destino. A diferença aparece no lugar de origem, e é ela que decide qual das duas usar.',
  },
  {
    id: 'AP041-F-Q31', type: 'multiple_choice',
    requisitos: ['AP041-5.1'],
    prompt: 'A pasta que você acabou de criar nasceu chamada "Nova pasta". Como se troca esse nome?',
    data: { options: [
      { id: 'a', text: 'Pelo menu do botão direito, na opção Renomear.', correct: true },
      { id: 'b', text: 'Apagando a pasta e criando outra já com o nome certo.', porque: 'Funciona numa pasta vazia e joga fora o que estiver dentro. Renomear existe justamente para não precisar disso.' },
      { id: 'c', text: 'Não dá: o nome é escolhido só no momento da criação.', porque: 'Dá a qualquer momento, e é uma das seis operações que o requisito pede.' },
      { id: 'd', text: 'Movendo a pasta para outro lugar, o que pede um nome novo.', porque: 'Mover não pergunta nome nenhum: a pasta chega no destino com o nome que já tinha.' },
    ]},
    explanation: 'Dar nome que diga o que tem dentro é o que faz a pasta servir para alguma coisa três meses depois.',
  },
  {
    id: 'AP041-F-Q32', type: 'multiple_choice',
    requisitos: ['AP041-5.6'],
    prompt: 'Numa janela de arquivos, o que acontece ao clicar no cabeçalho da coluna Tamanho?',
    data: { options: [
      { id: 'a', text: 'A lista se reordena pelo tamanho dos arquivos.', correct: true },
      { id: 'b', text: 'A coluna fica mais larga, para caber o número inteiro.', porque: 'Alargar coluna é arrastar a divisória entre dois cabeçalhos, e não clicar nele.' },
      { id: 'c', text: 'Os arquivos maiores são selecionados de uma vez.', porque: 'Clicar no cabeçalho não seleciona arquivo nenhum: ele ordena a lista.' },
      { id: 'd', text: 'O tamanho passa a aparecer em bytes, e não em KB.', porque: 'A unidade não muda com o clique. O tamanho exato em bytes está nas propriedades.' },
    ]},
    explanation: 'Clicar de novo inverte a ordem. É assim que se acha o arquivo mais pesado de uma pasta cheia, sem abrir nenhum.',
  },
  {
    id: 'AP041-F-Q33', type: 'true_false',
    requisitos: ['AP041-5.5'],
    prompt: 'Arrastar um arquivo para a lixeira já o apaga do disco.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', porque: 'Ele fica na lixeira, ocupando o mesmo espaço, e dá para arrastá-lo de volta. Some de vez só quando a lixeira é esvaziada.' },
      { id: 'b', text: 'Falso', correct: true },
    ]},
    explanation: 'A lixeira é a última chance de mudar de ideia. Por isso vale conferir o que há nela antes de esvaziar.',
  },
  {
    id: 'AP041-F-Q34', type: 'multiple_choice',
    requisitos: ['AP041-1.1'],
    prompt: 'Por que Ada Lovelace é chamada de primeira programadora?',
    data: { options: [
      { id: 'a', text: 'Escreveu as instruções de uma máquina que ainda não existia.', correct: true },
      { id: 'b', text: 'Construiu o primeiro computador que chegou a funcionar.', porque: 'A máquina analítica nunca foi construída. O que ela fez foi escrever o que a máquina seguiria.' },
      { id: 'c', text: 'Inventou a primeira máquina de somar com engrenagens.', porque: 'Isso foi Pascal, em 1642, quase duzentos anos antes dela.' },
      { id: 'd', text: 'Foi a primeira pessoa a usar um computador pessoal em casa.', porque: 'Computador em casa é dos anos 1970. Ela viveu no século XIX.' },
    ]},
    explanation: 'Programar é escrever o que a máquina vai seguir, e isso ela fez em 1843 — para uma máquina que Babbage morreu sem conseguir construir.',
  },
  {
    id: 'AP041-F-Q35', type: 'multiple_choice',
    requisitos: ['AP041-2.3'],
    prompt: 'Um computador com todas as peças no lugar, mas sem sistema operacional, consegue fazer o quê?',
    data: { options: [
      { id: 'a', text: 'Quase nada: falta quem organize as peças e abra os programas.', correct: true },
      { id: 'b', text: 'Tudo, desde que os programas estejam instalados nele.', porque: 'Programa nenhum abre sozinho: quem os põe para rodar é o sistema operacional.' },
      { id: 'c', text: 'Tudo, mas devagar, porque falta a parte que acelera.', porque: 'Não é questão de velocidade. Sem sistema, não há quem entregue memória e arquivo a cada programa.' },
      { id: 'd', text: 'Só acessar a internet, que não depende de sistema.', porque: 'O navegador é um programa como outro qualquer, e precisa de alguém para abri-lo.' },
    ]},
    explanation: 'Ele é o programa principal: organiza memória, arquivos e peças, e é sobre ele que todos os outros rodam.',
  },
  {
    id: 'AP041-F-Q36', type: 'scenario',
    requisitos: ['AP041-2.4'],
    prompt: 'A impressora nova está ligada, o cabo está firme, e o computador não a reconhece. O que costuma faltar?',
    data: { scenarios: [
      { id: 'a', text: 'O driver daquele modelo de impressora.', correct: true },
      { id: 'b', text: 'Mais memória RAM para o computador dar conta dela.', porque: 'Reconhecer uma impressora não pesa na memória. O que falta é o sistema saber conversar com aquele modelo.' },
      { id: 'c', text: 'Um cabo mais novo, porque os antigos não são reconhecidos.', porque: 'O enunciado diz que o cabo está firme. Cabo transporta; quem apresenta a peça ao sistema é outro.' },
      { id: 'd', text: 'Trocar o sistema operacional por um mais recente.', porque: 'Seria trocar a casa por causa de uma tomada. O programinha daquele modelo resolve.' },
    ]},
    explanation: 'Driver é o programa que ensina o sistema a conversar com um modelo de peça. Sem ele, os dois funcionam e não se falam.',
  },
  {
    id: 'AP041-F-Q37', type: 'multiple_choice',
    requisitos: ['AP041-2.5'],
    prompt: 'Onde ficam guardados os seus arquivos e o próprio sistema operacional?',
    data: { options: [
      { id: 'a', text: 'No HD ou no SSD.', correct: true },
      { id: 'b', text: 'Na memória RAM, que é onde o computador trabalha.', porque: 'A RAM esvazia ao desligar. O que fosse guardado ali não estaria lá no dia seguinte.' },
      { id: 'c', text: 'Na memória ROM, que já vem gravada de fábrica.', porque: 'A ROM guarda as instruções de ligar, e não se escreve nela no dia a dia.' },
      { id: 'd', text: 'Na CPU, que é o cérebro e guarda tudo o que decide.', porque: 'A CPU calcula e decide; ela não guarda arquivo nenhum de um dia para o outro.' },
    ]},
    explanation: 'É o armário: o que está ali continua ali com a máquina desligada. A RAM é a mesa de trabalho, e ela é esvaziada toda vez que a luz apaga.',
  },
  {
    id: 'AP041-F-Q38', type: 'matching',
    requisitos: ['AP041-4.1', 'AP041-4.2', 'AP041-4.3', 'AP041-4.4', 'AP041-4.5'],
    prompt: 'Ligue cada peça ao sentido em que a informação anda.',
    data: { pairs: [
      { left: 'Teclado', right: 'Entra: leva para dentro o que você digitou' },
      { left: 'Mouse', right: 'Entra: leva para dentro o movimento da mão' },
      { left: 'Scanner', right: 'Entra: traz para dentro o que estava no papel' },
      { left: 'Monitor', right: 'Sai: mostra o que o computador está fazendo' },
      { left: 'Impressora', right: 'Sai: leva para o papel o que estava na tela' },
    ]},
    explanation: 'Entrada e saída se contam sempre do ponto de vista do computador — e o par impressora e scanner é o mesmo caminho, nos dois sentidos.',
  },
  {
    id: 'AP041-F-Q39', type: 'multiple_choice',
    requisitos: ['AP041-4.6'],
    prompt: 'Muita gente chama de CPU a caixa inteira do computador. Onde está a CPU de verdade?',
    data: { options: [
      { id: 'a', text: 'Numa pastilha do tamanho de um selo, encaixada na placa.', correct: true },
      { id: 'b', text: 'É a caixa inteira mesmo, com tudo o que há dentro dela.', porque: 'A caixa se chama gabinete, e guarda muitas peças. A CPU é uma delas.' },
      { id: 'c', text: 'Na fonte, que é a peça maior lá dentro.', porque: 'A fonte cuida da energia. Quem faz as contas é outra peça, bem menor.' },
      { id: 'd', text: 'Espalhada por todas as peças, um pedaço em cada.', porque: 'Ela é uma peça só, e é justamente por isso que tudo passa por ela.' },
    ]},
    explanation: 'É ela que faz as contas e decide o que vem em seguida, bilhões de vezes por segundo — e cabe embaixo do dedo.',
  },
  {
    id: 'AP041-F-Q40', type: 'scenario',
    requisitos: ['AP041-4.7'],
    prompt: 'O monitor apagou de repente e o computador continua ligado, com a luz acesa. Qual é a primeira coisa a conferir?',
    data: { scenarios: [
      { id: 'a', text: 'Se o cabo entre os dois está solto.', correct: true },
      { id: 'b', text: 'Se o sistema operacional precisa ser reinstalado.', porque: 'Reinstalar o sistema é a última coisa a tentar, e nem apagaria a tela desse jeito.' },
      { id: 'c', text: 'Se falta memória RAM para desenhar a imagem.', porque: 'Pouca memória deixa a máquina lenta e travada, com a imagem na tela.' },
      { id: 'd', text: 'Se o monitor precisa de um driver que não foi instalado.', porque: 'Sem driver a imagem sai com qualidade pior, e não apaga de uma vez com tudo ligado.' },
    ]},
    explanation: 'Quando alguma coisa para sem motivo aparente, o cabo solto é a primeira suspeita — e a mais fácil de resolver.',
  },
  {
    id: 'AP041-F-Q41', type: 'multiple_choice',
    requisitos: ['AP041-4.8', 'AP041-4.9'],
    prompt: 'Qual é a diferença entre o que o modem faz e o que o roteador faz?',
    data: { options: [
      { id: 'a', text: 'O modem traz a internet da rua; o roteador a reparte na casa.', correct: true },
      { id: 'b', text: 'O modem é sem fio, e o roteador funciona só por cabo.', porque: 'É quase o contrário: quem cria a rede Wi-Fi é o roteador.' },
      { id: 'c', text: 'O modem é o aparelho novo que substituiu o roteador.', porque: 'Os dois existem ao mesmo tempo, e muitas vezes vêm dentro da mesma caixinha.' },
      { id: 'd', text: 'O roteador aumenta a velocidade que o modem recebeu.', porque: 'Repartir não é multiplicar: a velocidade continua sendo a contratada.' },
    ]},
    explanation: 'Sem modem, o cabo da rua chega à parede e para ali. Sem roteador, só um aparelho usaria o que entrou.',
  },
  {
    id: 'AP041-F-Q42', type: 'true_false',
    requisitos: ['AP041-4.9'],
    prompt: 'O roteador é o aparelho que traz a internet da rua até dentro da casa.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', porque: 'Quem faz isso é o modem. O roteador entra depois, repartindo entre os aparelhos o sinal que já chegou.' },
      { id: 'b', text: 'Falso', correct: true },
    ]},
    explanation: 'Os dois costumam vir na mesma caixinha, e é por isso que se confundem. Os trabalhos, porém, são diferentes: um recebe, o outro distribui.',
  },
  {
    id: 'AP041-F-Q43', type: 'multiple_choice',
    requisitos: ['AP041-3.2'],
    prompt: 'Qual destes é um exemplo de manutenção preventiva?',
    data: { options: [
      { id: 'a', text: 'Limpar a poeira antes de a máquina começar a desligar sozinha.', correct: true },
      { id: 'b', text: 'Levar o computador ao técnico depois que ele parou de ligar.', porque: 'Aí o problema já aconteceu. Isso é conserto, que é o contrário de prevenir.' },
      { id: 'c', text: 'Trocar a peça queimada assim que se descobre qual é.', porque: 'Continua sendo conserto: a peça já queimou.' },
      { id: 'd', text: 'Formatar o computador quando ele fica lento demais.', porque: 'Também é reação a um problema que já apareceu, e das mais drásticas.' },
    ]},
    explanation: 'Preventiva é o cuidado que se faz enquanto está tudo bem — e é o único tipo de manutenção que evita o prejuízo em vez de remediá-lo.',
  },
];

/*
  A prova da AP042.

  Trinta e seis questões, das quais quinze são sorteadas. Ela cobre todos os
  requisitos da trilha menos o primeiro, que é cumprido pelo bloqueio e não tem
  o que perguntar.

  Metade delas não pergunta a definição: pergunta a consequência. "O que é um
  estabilizador" mede memória; "a luz pisca quando ligam o chuveiro, o que
  resolve" mede se a pessoa sabe usar o que aprendeu. A trilha inteira foi
  escrita assim, e a prova que a fecha não podia ser mais fácil que as lições.

  ── Por que ela cresceu ──────────────────────────────────────────────────
  Eram dezenove questões para dezenove requisitos, e o sorteio pedia quinze:
  quase toda vaga estava comprometida com a cobertura, e duas tentativas
  voltavam quase iguais — trinta e um conjuntos distintos em quinhentos
  sorteios. Com dezessete questões novas são quinhentos em quinhentos.

  Quatro requisitos não tinham pergunta nenhuma: a folha (margens, papel e
  orientação), o tamanho da fonte, o espaçamento do parágrafo e compactar. Duas
  das novas resolvem os quatro de uma vez — uma liga cada ajuste ao que ele
  muda no documento, a outra liga cada tarefa do último módulo ao programa onde
  ela acontece, que é o que aquele laboratório de fato ensina. Questão que mede
  vários requisitos cobre mais gastando uma vaga só: é por isso que o piso do
  sorteio caiu de treze para onze enquanto a prova passou a cobrar mais.
*/
const rawAp042Final: Question[] = [
  {
    id: 'AP042-F-Q1', type: 'multiple_choice',
    requisitos: ['AP042-2.1', 'AP042-2.2'],
    prompt: 'Qual é a diferença que mais importa entre um netbook e um notebook?',
    data: { options: [
      { id: 'a', text: 'O netbook tem menos potência e foi feito para tarefas leves.', correct: true },
      { id: 'b', text: 'O netbook não tem teclado próprio: ele usa um teclado que aparece na tela.', porque: 'Isso descreve o tablet. Os dois têm teclado preso e fecham como caderno.' },
      { id: 'c', text: 'O netbook não se liga à internet, e é por isso que ele custa bem mais barato.', porque: 'É o contrário do nome dele: "net" é rede, e ficar na internet é para o que ele nasceu.' },
      { id: 'd', text: 'O netbook só funciona ligado na tomada, porque não tem bateria instalada de fábrica.', porque: 'Ele tem bateria, e costuma durar mais que a de um notebook comum.' },
    ]},
    explanation: 'Os dois fecham e têm teclado. O que separa é a potência: netbook é para navegar, escrever e assistir.',
  },
  {
    id: 'AP042-F-Q2', type: 'multiple_choice',
    requisitos: ['AP042-2.6'],
    prompt: 'O que faz de um computador um servidor?',
    data: { options: [
      { id: 'a', text: 'Ele fica ligado atendendo pedidos de outras máquinas pela rede.', correct: true },
      { id: 'b', text: 'Ele tem a maior quantidade de memória e o processador mais caro do escritório.', porque: 'Servidor não se define por ficha técnica, e sim por para quem ele trabalha.' },
      { id: 'c', text: 'Ele guarda os arquivos de quem trabalha ali, funcionando como um armário digital.', porque: 'Guardar arquivo é uma das tarefas possíveis, mas não é o que define um servidor.' },
      { id: 'd', text: 'Ele fica trancado numa sala refrigerada, longe de quem possa mexer nele sem permissão.', porque: 'A sala refrigerada é consequência de ele ficar sempre ligado, não a definição dele.' },
    ]},
    explanation: 'A pergunta que resolve é sempre a mesma: para quem esta máquina trabalha?',
  },
  {
    id: 'AP042-F-Q3', type: 'matching',
    requisitos: ['AP042-2.3', 'AP042-2.4', 'AP042-2.5', 'AP042-2.6'],
    prompt: 'Ligue cada aparelho à descrição que cabe nele.',
    data: { pairs: [
      { left: 'Microcomputador', right: 'Computador de mesa, com gabinete separado' },
      { left: 'Tablet', right: 'Tela de tocar, sem teclado preso' },
      { left: 'Smartphone', right: 'Cabe na mão e tem chip de telefone' },
      { left: 'Servidor', right: 'Fica ligado atendendo outras máquinas' },
    ]},
    explanation: 'Todos são computadores. O que muda é o tamanho, a potência e para que cada um foi feito.',
  },
  {
    id: 'AP042-F-Q4', type: 'true_false',
    requisitos: ['AP042-2.3'],
    prompt: 'O "micro" de microcomputador quer dizer que ele é do tamanho de uma caixa de fósforos.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', porque: 'É falso. O "micro" compara com os computadores que ocupavam salas inteiras.' },
      { id: 'b', text: 'Falso', correct: true },
    ]},
    explanation: 'Quando ele apareceu, um computador que cabia numa escrivaninha era espantosamente pequeno.',
  },
  {
    id: 'AP042-F-Q5', type: 'multiple_choice',
    requisitos: ['AP042-3.5'],
    prompt: 'Você selecionou um parágrafo e apertou o botão de justificar. O que acontece com ele?',
    data: { options: [
      { id: 'a', text: 'As linhas passam a encostar nos dois lados da margem.', correct: true },
      { id: 'b', text: 'O parágrafo vai para o meio da folha, com espaço igual dos dois lados.', porque: 'Isso é centralizar. Justificado encosta nas bordas, e não fica no meio.' },
      { id: 'c', text: 'A letra aumenta até a linha ficar completa de uma margem à outra.', porque: 'A letra não muda de tamanho: o que o programa estica é o espaço entre as palavras.' },
      { id: 'd', text: 'As linhas ficam com o mesmo número de palavras, uma embaixo da outra.', porque: 'O número de palavras por linha continua variando. O que fica reto é a borda direita.' },
    ]},
    explanation: 'Para encostar nos dois lados, o programa estica os espaços entre as palavras.',
  },
  {
    id: 'AP042-F-Q6', type: 'multiple_choice',
    requisitos: ['AP042-3.4'],
    prompt: 'Você apertou o botão de negrito e o texto não mudou. Qual é a primeira coisa a conferir?',
    data: { options: [
      { id: 'a', text: 'Se havia algum trecho selecionado na hora do clique.', correct: true },
      { id: 'b', text: 'Se o documento foi salvo depois da última alteração feita no texto.', porque: 'Salvar guarda o que já mudou. Não é o que impede a mudança de acontecer.' },
      { id: 'c', text: 'Se a impressora está ligada, porque sem ela o programa bloqueia a formatação.', porque: 'Impressora não tem relação nenhuma com formatar texto na tela.' },
      { id: 'd', text: 'Se o computador tem memória suficiente para aplicar o efeito no documento.', porque: 'Negrito não pesa. Se a máquina liga e abre o texto, ela dá conta disso.' },
    ]},
    explanation: 'Formatação sem seleção é ordem sem endereço: o programa não sabe onde aplicar.',
  },
  {
    id: 'AP042-F-Q7', type: 'ordering',
    requisitos: ['AP042-3.2'],
    prompt: 'Ponha na ordem os passos para levar um trecho para outro lugar do documento, mantendo o original onde está.',
    data: { items: [
      { id: 'i1', text: 'Selecionar o trecho', order: 1 },
      { id: 'i2', text: 'Apertar Copiar', order: 2 },
      { id: 'i3', text: 'Clicar no lugar de destino', order: 3 },
      { id: 'i4', text: 'Apertar Colar', order: 4 },
    ]},
    explanation: 'Quem quer levar embora, em vez de duplicar, troca copiar por recortar. O resto é igual.',
  },
  {
    id: 'AP042-F-Q8', type: 'fill_blank',
    requisitos: ['AP042-3.7'],
    prompt: 'Numa lista em que a ordem dos itens importa, como um passo a passo, usam-se ___ em vez de marcadores.',
    data: { blanks: [
      { id: 'b1', answer: 'números', hint: 'É o outro botão de lista, ao lado do de bolinhas.', aceitas: ['numeração', 'numeros', 'numeracao', 'lista numerada'] },
    ]},
    explanation: 'Bolinha numa receita esconde que o passo 3 vem depois do 2.',
  },
  {
    id: 'AP042-F-Q9', type: 'multiple_choice',
    requisitos: ['AP042-4.1'],
    prompt: 'Um computador trava quando muitos programas ficam abertos ao mesmo tempo. O que precisa aumentar?',
    data: { options: [
      { id: 'a', text: 'A memória RAM.', correct: true },
      { id: 'b', text: 'O espaço de armazenamento, comprando um disco maior para caber mais coisa.', porque: 'Disco maior guarda mais arquivos. Não muda quanto cabe aberto ao mesmo tempo.' },
      { id: 'c', text: 'A velocidade da internet, para as páginas terminarem de carregar mais rápido.', porque: 'Internet lenta demora a carregar, mas não trava a máquina inteira.' },
      { id: 'd', text: 'A resolução do monitor, que com mais pontos consegue mostrar mais janelas juntas.', porque: 'A tela muda o que você enxerga, não o que a máquina consegue manter aberto.' },
    ]},
    explanation: 'Quando a RAM enche, o computador passa a usar o disco como apoio — e o disco é muito mais lento.',
  },
  {
    id: 'AP042-F-Q10', type: 'true_false',
    requisitos: ['AP042-4.2'],
    prompt: 'Trocar um HD por um SSD costuma mudar mais o dia a dia do que dobrar a capacidade do disco.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', correct: true },
      { id: 'b', text: 'Falso', porque: 'É verdadeiro. Com SSD a máquina liga em segundos; espaço a mais só serve se ele estiver faltando.' },
    ]},
    explanation: 'O SSD não tem peça em movimento, e é isso que dá a diferença de velocidade que se sente ao ligar.',
  },
  {
    id: 'AP042-F-Q11', type: 'multiple_choice',
    requisitos: ['AP042-4.3', 'AP042-4.4'],
    prompt: 'Num anúncio aparece só "Intel Core i5". Que informação importante está faltando?',
    data: { options: [
      { id: 'a', text: 'A geração do processador.', correct: true },
      { id: 'b', text: 'O nome do fabricante do computador em que esse processador foi instalado.', porque: 'A marca da máquina muda pouco o desempenho. A geração do chip muda muito.' },
      { id: 'c', text: 'A quantidade de memória RAM, que é a peça que faz as contas na máquina.', porque: 'RAM realmente falta no anúncio, mas quem faz as contas é o processador, não ela.' },
      { id: 'd', text: 'O sistema operacional que vem instalado de fábrica junto com a máquina.', porque: 'É bom saber, mas não é o que está faltando para avaliar o processador.' },
    ]},
    explanation: 'Um i5 de geração nova é muito mais rápido que um i5 antigo. Anúncio que esconde a geração costuma esconder idade.',
  },
  {
    id: 'AP042-F-Q12', type: 'scenario',
    requisitos: ['AP042-4.1', 'AP042-4.2'],
    prompt: 'A Ana vai comprar um notebook para estudar e assistir aula. Dois modelos custam igual: um tem 4 GB de RAM com SSD, o outro tem 16 GB de RAM com HD. Qual é o problema de olhar só o número maior?',
    data: { scenarios: [
      { id: 'a', text: 'Os 4 GB vão apertar, mas o HD deixa a máquina lenta o tempo todo.', correct: true },
      { id: 'b', text: 'Não há problema nenhum: 16 GB é mais que 4 GB, e mais memória é sempre melhor.', porque: 'Os dois números falam de coisas diferentes. Aqui um deles vem junto com um disco lento.' },
      { id: 'c', text: 'O de 4 GB não vai conseguir abrir o navegador, porque hoje nenhum site abre com tão pouco.', porque: 'Abre, sim — vai apertar com muitas abas, que é diferente de não funcionar.' },
      { id: 'd', text: 'O de 16 GB é melhor de qualquer jeito, já que dá para trocar o HD por um SSD depois.', porque: 'Dá para trocar, e isso é gasto novo. A pergunta é qual leva mais longe pelo mesmo dinheiro hoje.' },
    ]},
    explanation: 'Avaliar é olhar o conjunto: memória, tipo de disco, processador e tela, comparados com o uso pretendido.',
  },
  {
    id: 'AP042-F-Q13', type: 'multiple_choice',
    requisitos: ['AP042-5.1'],
    prompt: 'A energia da casa oscila e a lâmpada pisca sempre que ligam o chuveiro. O que resolve isso para o computador?',
    data: { options: [
      { id: 'a', text: 'Um estabilizador, que entrega energia constante à máquina.', correct: true },
      { id: 'b', text: 'Um filtro de linha com várias tomadas, para dividir melhor a energia da casa.', porque: 'Filtro comum só aumenta o número de tomadas: a piscada continuaria igual.' },
      { id: 'c', text: 'Uma extensão mais longa, ligando o computador numa tomada de outro cômodo.', porque: 'A oscilação é da instalação inteira. Mudar de tomada não muda a energia que chega.' },
      { id: 'd', text: 'Trocar a fonte do computador por uma de potência maior, que aguente mais carga.', porque: 'Fonte maior recebe a mesma energia irregular. Ela não conserta o que chega.' },
    ]},
    explanation: 'A piscada é queda de energia, e corrigir queda é exatamente o trabalho do estabilizador.',
  },
  {
    id: 'AP042-F-Q14', type: 'multiple_choice',
    requisitos: ['AP042-5.1'],
    prompt: 'O que um nobreak faz e um estabilizador não faz?',
    data: { options: [
      { id: 'a', text: 'Mantém a máquina ligada por alguns minutos quando a energia acaba.', correct: true },
      { id: 'b', text: 'Deixa o computador mais rápido, porque entrega energia limpa e sem interrupção.', porque: 'Energia estável protege a máquina, mas não acelera nada.' },
      { id: 'c', text: 'Protege contra raio, cortando a energia assim que a descarga chega pela fiação.', porque: 'Contra raio o que funciona é tirar da tomada. Nenhum dos dois dá conta.' },
      { id: 'd', text: 'Aumenta o número de tomadas disponíveis, funcionando como uma régua de energia.', porque: 'Isso é o filtro de linha. O nobreak tem tomadas, mas não é para isso que ele existe.' },
    ]},
    explanation: 'A bateria é a diferença — e ela existe para você salvar o arquivo e desligar direito, não para continuar trabalhando.',
  },
  {
    id: 'AP042-F-Q15', type: 'true_false',
    requisitos: ['AP042-5.1'],
    prompt: 'Durante uma tempestade com raios, desligar o computador no botão já basta para protegê-lo.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', porque: 'É falso. Espetado na tomada ele continua ligado à fiação, que é por onde o raio chega.' },
      { id: 'b', text: 'Falso', correct: true },
    ]},
    explanation: 'Tire da tomada o cabo de força e também o de internet: o raio entra pelos dois.',
  },
  {
    id: 'AP042-F-Q16', type: 'multiple_choice',
    requisitos: ['AP042-6.3'],
    prompt: 'Qual é o jeito certo de tirar um programa do computador?',
    data: { options: [
      { id: 'a', text: 'Abrir as configurações do sistema e mandar desinstalar o programa.', correct: true },
      { id: 'b', text: 'Arrastar o atalho da área de trabalho para a lixeira e depois esvaziá-la.', porque: 'Isso apaga o atalho. O programa continua instalado, ocupando o mesmo espaço.' },
      { id: 'c', text: 'Apagar a pasta do programa dentro da pasta de Arquivos de Programas do sistema.', porque: 'Tira os arquivos principais e deixa registros, atalhos e configurações espalhados.' },
      { id: 'd', text: 'Instalar por cima uma versão mais nova, que substitui a antiga e libera o espaço.', porque: 'Isso atualiza o programa. Ele continua na máquina, e era justamente o que se queria tirar.' },
    ]},
    explanation: 'O desinstalador desfaz o que a instalação fez. Qualquer outro caminho deixa sobra pelo sistema.',
  },
  {
    id: 'AP042-F-Q17', type: 'multiple_choice',
    requisitos: ['AP042-6.2'],
    prompt: 'Por que exportar um relatório em pdf antes de mandar para outra pessoa?',
    data: { options: [
      { id: 'a', text: 'Porque ele chega com a formatação que você deixou, em qualquer computador.', correct: true },
      { id: 'b', text: 'Porque o pdf ocupa sempre menos espaço do que qualquer documento de texto.', porque: 'Nem sempre: pdf com muita imagem pode ficar maior que o documento original.' },
      { id: 'c', text: 'Porque só o pdf pode ser enviado como anexo em mensagem de correio eletrônico.', porque: 'Qualquer arquivo vai como anexo. O motivo do pdf é outro.' },
      { id: 'd', text: 'Porque o pdf corrige sozinho os erros de digitação antes de gerar o arquivo final.', porque: 'Nenhum formato corrige texto. Exportar só congela o documento como ele está.' },
    ]},
    explanation: 'Margem, fonte e quebra de página ficam travadas — e ninguém muda o texto sem querer.',
  },
  {
    id: 'AP042-F-Q18', type: 'scenario',
    requisitos: ['AP042-6.4'],
    prompt: 'Você vai imprimir 3 cópias de um relatório de 4 páginas para entregar a três pessoas. Esqueceu de marcar "agrupado". O que sai da impressora?',
    data: { scenarios: [
      { id: 'a', text: 'As três páginas 1 juntas, depois as três páginas 2, e assim por diante.', correct: true },
      { id: 'b', text: 'Apenas uma cópia, porque sem o agrupamento a impressora ignora a quantidade pedida.', porque: 'A quantidade é obedecida. O que muda é a ordem em que as folhas saem.' },
      { id: 'c', text: 'As três cópias completas e em ordem, porque agrupar serve só para grampear no fim.', porque: 'É justamente o contrário: agrupado é o que faz cada cópia sair inteira e em ordem.' },
      { id: 'd', text: 'Uma cópia em ordem e as outras duas embaralhadas, misturando as páginas de cada uma.', porque: 'Não é aleatório: sem agrupar, a impressora vai página por página, do começo ao fim.' },
    ]},
    explanation: 'Dá o mesmo papel e a mesma tinta — mas alguém vai separar tudo à mão depois.',
  },
  {
    id: 'AP042-F-Q19', type: 'multiple_choice',
    requisitos: ['AP042-4.5'],
    prompt: 'Três desbravadores vão assistir a um vídeo no mesmo monitor, sentados lado a lado. Que característica da tela mais pesa aqui?',
    data: { options: [
      { id: 'a', text: 'O tipo de painel, porque de lado o IPS mantém a cor.', correct: true },
      { id: 'b', text: 'O tamanho em polegadas, para que todos enxerguem de longe.', porque: 'Ajuda a enxergar, e não resolve o ângulo: numa tela TN grande as cores continuam desbotando para quem está de lado.' },
      { id: 'c', text: 'A resolução, que define quantos pontos formam a imagem.', porque: 'Ela decide o detalhe da imagem, e é a mesma vista de qualquer ângulo.' },
      { id: 'd', text: 'O brilho, medido em nits, que vence a luz da sala.', porque: 'O brilho resolve o reflexo da janela. Quem falha ao se olhar de lado é o painel.' },
    ]},
    explanation: 'Tamanho, resolução e painel são três coisas diferentes, e o painel é a que quase ninguém olha — até assistir a algo em três pessoas.',
  },
  {
    id: 'AP042-F-Q20', type: 'matching',
    requisitos: ['AP042-3.1', 'AP042-3.3', 'AP042-3.5', 'AP042-3.6'],
    prompt: 'Ligue cada ajuste ao que ele muda no documento.',
    data: { pairs: [
      { left: 'Margens', right: 'A faixa em branco na volta do texto' },
      { left: 'Orientação', right: 'A folha em pé, ou deitada para caber tabela larga' },
      { left: 'Tamanho da fonte', right: 'A altura da letra, contada em pontos' },
      { left: 'Alinhamento', right: 'O lado em que as linhas do parágrafo encostam' },
      { left: 'Espaçamento', right: 'O ar entre uma linha e a de baixo' },
    ]},
    explanation: 'São cinco botões da mesma barra, e cada um mexe numa coisa diferente: a folha, a letra e o parágrafo.',
  },
  {
    id: 'AP042-F-Q21', type: 'matching',
    requisitos: ['AP042-6.1', 'AP042-6.2', 'AP042-6.3', 'AP042-6.4'],
    prompt: 'Ligue cada tarefa ao lugar do Windows onde ela acontece.',
    data: { pairs: [
      { left: 'Compactar uma pasta', right: 'No Explorador, pelo botão direito em cima dela' },
      { left: 'Transformar o relatório em pdf', right: 'No próprio editor de texto, em Salvar como' },
      { left: 'Tirar um programa do computador', right: 'Nas Configurações do Windows' },
      { left: 'Escolher quantas cópias sairão', right: 'Na caixa de impressão, antes de mandar imprimir' },
    ]},
    explanation: 'Boa parte do que há para aprender nestas quatro é justamente em qual programa cada uma mora — nenhuma delas está onde a intuição procura primeiro.',
  },
  {
    id: 'AP042-F-Q22', type: 'scenario',
    requisitos: ['AP042-6.1'],
    prompt: 'Você compactou a pasta com as fotos do acampamento e o arquivo novo apareceu do lado. O que aconteceu com a pasta original?',
    data: { scenarios: [
      { id: 'a', text: 'Continua onde estava, inteira.', correct: true },
      { id: 'b', text: 'Foi apagada, que é o objetivo de compactar.', porque: 'Apagar é escolha à parte, e a caixinha que faz isso vem desmarcada.' },
      { id: 'c', text: 'Foi movida para dentro do arquivo compactado.', porque: 'O conteúdo foi copiado para dentro dele. A pasta de origem não saiu do lugar.' },
      { id: 'd', text: 'Encolheu pela metade, junto com o arquivo novo.', porque: 'Quem encolhe é o arquivo novo. A pasta continua ocupando o que ocupava.' },
    ]},
    explanation: 'Compactar não é apagar: no fim existem os dois. Liberar espaço é um segundo passo, e é decisão de quem compactou.',
  },
  {
    id: 'AP042-F-Q23', type: 'scenario',
    requisitos: ['AP042-2.1'],
    prompt: 'Sua tia quer um aparelho só para escrever e-mail e navegar, e pede o mais barato que preste. O que cabe melhor?',
    data: { scenarios: [
      { id: 'a', text: 'Um netbook, feito para esse tipo de tarefa.', correct: true },
      { id: 'b', text: 'Um notebook potente, que dura mais tempo sem ficar velho.', porque: 'Ele dá conta, e ela pagaria por uma potência que as tarefas dela nunca vão pedir.' },
      { id: 'c', text: 'Um microcomputador de mesa, que custa menos que os portáteis.', porque: 'Pode custar menos, mas fica preso a uma mesa — e ela não pediu isso.' },
      { id: 'd', text: 'Um servidor usado, que costuma sair barato de segunda mão.', porque: 'Servidor é feito para atender outras máquinas, e nem tela costuma ter.' },
    ]},
    explanation: 'Escolher aparelho é casar a tarefa com a máquina. Potência que não se usa é dinheiro parado.',
  },
  {
    id: 'AP042-F-Q24', type: 'multiple_choice',
    requisitos: ['AP042-2.2'],
    prompt: 'O que um notebook traz junto que um microcomputador de mesa não traz?',
    data: { options: [
      { id: 'a', text: 'Tela, teclado e bateria no mesmo corpo.', correct: true },
      { id: 'b', text: 'A capacidade de rodar programas de escritório.', porque: 'Os dois rodam os mesmos programas. O que muda é o formato, e não o que cabe dentro.' },
      { id: 'c', text: 'Acesso à internet sem fio, que o de mesa não tem.', porque: 'Computador de mesa também se liga ao Wi-Fi, e muitos já vêm preparados de fábrica.' },
      { id: 'd', text: 'Um processador de família diferente da dos de mesa.', porque: 'As famílias são as mesmas: Core e Ryzen aparecem nos dois.' },
    ]},
    explanation: 'É a mesma máquina numa embalagem que anda junto — e é a bateria que a faz funcionar longe da tomada.',
  },
  {
    id: 'AP042-F-Q25', type: 'true_false',
    requisitos: ['AP042-2.4'],
    prompt: 'Um tablet é um computador, mesmo não tendo teclado preso a ele.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', correct: true },
      { id: 'b', text: 'Falso', porque: 'Ele calcula, guarda arquivo e roda programa como os outros. O teclado é acessório, e não a definição.' },
    ]},
    explanation: 'Todos os aparelhos deste requisito são computadores. O que muda entre eles é o tamanho, a potência e para que cada um foi feito.',
  },
  {
    id: 'AP042-F-Q26', type: 'multiple_choice',
    requisitos: ['AP042-2.5'],
    prompt: 'O que separa um smartphone de um tablet pequeno?',
    data: { options: [
      { id: 'a', text: 'O chip, que o liga à rede da operadora.', correct: true },
      { id: 'b', text: 'O tamanho da tela, que no smartphone é sempre menor.', porque: 'Há celular maior que tablet pequeno. O tamanho não separa os dois com segurança.' },
      { id: 'c', text: 'A tela de tocar, que só o smartphone tem.', porque: 'Os dois são de tocar. Foi essa tela que aproximou as duas categorias.' },
      { id: 'd', text: 'A capacidade de instalar aplicativos da loja.', porque: 'Tablet instala aplicativo da mesma loja, e muitas vezes o mesmo aplicativo.' },
    ]},
    explanation: 'Cabe na mão e tem chip de telefone: é isso que faz dele um smartphone, e não a tela nem os aplicativos.',
  },
  {
    id: 'AP042-F-Q27', type: 'fill_blank',
    requisitos: ['AP042-3.2'],
    prompt: 'Complete os atalhos, escrevendo só a letra de cada um: copiar é Ctrl+___, colar é Ctrl+___, e o que leva o trecho embora do lugar de origem é Ctrl+___.',
    data: {
      blanks: [
        { id: 'b1', answer: 'C', hint: 'Deixa o original onde está e guarda uma cópia' },
        { id: 'b2', answer: 'V', hint: 'Põe no lugar novo o que foi guardado' },
        { id: 'b3', answer: 'X', hint: 'Recortar — o trecho sai de onde estava' },
      ],
    },
    explanation: 'Copiar e recortar terminam do mesmo jeito na tela: o trecho aparece no lugar novo. A diferença está em ele continuar, ou não, no lugar antigo.',
  },
  {
    id: 'AP042-F-Q28', type: 'multiple_choice',
    requisitos: ['AP042-3.4'],
    prompt: 'Por que se recomenda usar pouco o sublinhado num texto que vai ser lido na tela?',
    data: { options: [
      { id: 'a', text: 'Porque texto sublinhado parece link, e a pessoa tenta clicar.', correct: true },
      { id: 'b', text: 'Porque ele deixa o arquivo mais pesado que o negrito.', porque: 'Nenhum dos três muda o tamanho do arquivo de forma perceptível.' },
      { id: 'c', text: 'Porque alguns programas não conseguem mostrar sublinhado.', porque: 'Todos mostram. O problema não é técnico: é o que o leitor entende ao ver.' },
      { id: 'd', text: 'Porque ele só funciona quando o texto é impresso.', porque: 'Ele aparece na tela igual. É justamente ali que ele se confunde com link.' },
    ]},
    explanation: 'Negrito para o que precisa ser visto de longe, itálico para ênfase leve, e sublinhado com parcimônia — na tela ele carrega um significado que você não pediu.',
  },
  {
    id: 'AP042-F-Q29', type: 'multiple_choice',
    requisitos: ['AP042-3.5'],
    prompt: 'Numa carta, que alinhamento se costuma dar à data e à assinatura?',
    data: { options: [
      { id: 'a', text: 'À direita.', correct: true },
      { id: 'b', text: 'Justificado, como o corpo da carta.', porque: 'Justificar estica os espaços de uma linha cheia. Numa linha curta o resultado fica esquisito.' },
      { id: 'c', text: 'Centralizado, para que fiquem em destaque.', porque: 'Centralizado é de título e de capa. Data e assinatura têm lugar próprio, na direita.' },
      { id: 'd', text: 'À esquerda, que é o alinhamento normal do texto.', porque: 'É o normal do corpo do texto, e é justamente por isso que a data se destaca do outro lado.' },
    ]},
    explanation: 'Cada alinhamento tem o seu uso, e o da direita quase só aparece nesses dois lugares.',
  },
  {
    id: 'AP042-F-Q30', type: 'true_false',
    requisitos: ['AP042-3.7'],
    prompt: 'Pôr bolinhas numa receita, em vez de números, esconde que o passo 3 vem depois do 2.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', correct: true },
      { id: 'b', text: 'Falso', porque: 'A bolinha diz que a ordem não importa. Numa receita ela importa, e é o número que informa isso.' },
    ]},
    explanation: 'Escolher marcador ou numeração não é enfeite: é dizer ao leitor se a ordem faz parte do conteúdo.',
  },
  {
    id: 'AP042-F-Q31', type: 'multiple_choice',
    requisitos: ['AP042-4.3'],
    prompt: 'Entre um Core i3 e um Core i7 da mesma geração, o que o número maior indica?',
    data: { options: [
      { id: 'a', text: 'Um processador mais forte, para trabalho mais pesado.', correct: true },
      { id: 'b', text: 'Um processador mais novo, lançado depois do outro.', porque: 'Quem diz a idade é a geração, e não o número da família: existe i3 novo e i7 antigo.' },
      { id: 'c', text: 'Uma quantidade maior de memória vindo junto com ele.', porque: 'Memória é outra peça, comprada à parte. O nome do processador não fala dela.' },
      { id: 'd', text: 'Um consumo de energia menor, por ser mais eficiente.', porque: 'Costuma ser o contrário: mais potência costuma pedir mais energia.' },
    ]},
    explanation: 'A família diz a força: i3 e Ryzen 3 dão conta de escrever e navegar; i7 e Ryzen 7 são para edição e jogo pesado.',
  },
  {
    id: 'AP042-F-Q32', type: 'multiple_choice',
    requisitos: ['AP042-4.4'],
    prompt: 'Por que comparar dois computadores só pelos gigahertz leva à escolha errada?',
    data: { options: [
      { id: 'a', text: 'Porque os núcleos e a geração também mudam o resultado.', correct: true },
      { id: 'b', text: 'Porque o número de gigahertz muda conforme o programa aberto.', porque: 'Ele varia um pouco na prática, mas o anunciado é fixo. O que engana é ele não contar a história toda.' },
      { id: 'c', text: 'Porque os fabricantes não medem os gigahertz do mesmo jeito.', porque: 'A medida é a mesma para todos. O que difere é quanto trabalho cada chip faz em cada ciclo.' },
      { id: 'd', text: 'Porque gigahertz mede a memória, e não o processador.', porque: 'Mede o processador: são bilhões de operações por segundo. Memória se mede em gigabytes.' },
    ]},
    explanation: 'Um chip novo de 2,5 GHz pode ser mais rápido que um antigo de 3,5 GHz — e quatro núcleos são quatro pessoas trabalhando em vez de uma.',
  },
  {
    id: 'AP042-F-Q33', type: 'multiple_choice',
    requisitos: ['AP042-4.5'],
    prompt: 'Duas telas custam o mesmo: uma de 27 polegadas em HD e uma de 24 em Full HD. Qual mostra mais coisa de uma vez?',
    data: { options: [
      { id: 'a', text: 'A de 24 polegadas, que tem mais pontos.', correct: true },
      { id: 'b', text: 'A de 27 polegadas, porque tela maior cabe mais.', porque: 'Tela maior com menos pontos mostra a mesma coisa, só que maior e mais borrada.' },
      { id: 'c', text: 'As duas mostram o mesmo, mudando só o tamanho.', porque: 'O que cabe na tela é decidido pelos pontos, e uma tem mais que a outra.' },
      { id: 'd', text: 'Depende do tipo de painel de cada uma delas.', porque: 'O painel decide a cor e o ângulo de visão. Quanto cabe é a resolução.' },
    ]},
    explanation: 'Tamanho e resolução são dois números diferentes. Aumentar a tela sem aumentar os pontos só deixa a mesma imagem maior.',
  },
  {
    id: 'AP042-F-Q34', type: 'scenario',
    requisitos: ['AP042-6.3'],
    prompt: 'Alguém arrastou o atalho do programa para a lixeira e disse que desinstalou. O que aconteceu de verdade?',
    data: { scenarios: [
      { id: 'a', text: 'O programa continua instalado, e só o atalho sumiu.', correct: true },
      { id: 'b', text: 'O programa foi removido, e a lixeira guarda a cópia dele.', porque: 'A lixeira guardou um apontador de poucos bytes. O programa nunca esteve ali.' },
      { id: 'c', text: 'O programa saiu do menu Iniciar, mas os arquivos ficaram.', porque: 'O menu Iniciar continua com ele. Nada além daquele ícone foi tocado.' },
      { id: 'd', text: 'Nada: a lixeira recusa atalhos de programas instalados.', porque: 'Ela aceita, e é isso que faz o engano parecer que funcionou.' },
    ]},
    explanation: 'Atalho é um apontador, e apagá-lo apaga o apontador. É o engano que mais entope máquina de clube — o programa fica, ocupando disco, sem ninguém achar.',
  },
  {
    id: 'AP042-F-Q35', type: 'multiple_choice',
    requisitos: ['AP042-6.2'],
    prompt: 'Você terminou o relatório e apertou Salvar. Ele virou pdf?',
    data: { options: [
      { id: 'a', text: 'Não: Salvar guarda no formato em que ele já estava.', correct: true },
      { id: 'b', text: 'Sim, porque hoje os editores salvam em pdf por padrão.', porque: 'O padrão continua sendo o formato do próprio editor. Pdf é uma escolha, e ela se faz na hora de salvar.' },
      { id: 'c', text: 'Sim, desde que o arquivo nunca tenha sido salvo antes.', porque: 'A primeira vez pergunta o nome e o lugar, e não troca o formato sozinha.' },
      { id: 'd', text: 'Não, e para virar pdf é preciso um programa à parte.', porque: 'O próprio editor faz: é uma opção de formato em Salvar como, ou em Exportar.' },
    ]},
    explanation: 'Vira pdf quem troca o formato. Apertar Salvar depois de escrever mantém tudo como estava — e é o que faz muita gente jurar que exportou.',
  },
  {
    id: 'AP042-F-Q36', type: 'multiple_choice',
    requisitos: ['AP042-6.4'],
    prompt: 'Na caixa de impressão você marcou duas páginas por folha. O que sai da impressora?',
    data: { options: [
      { id: 'a', text: 'Cada folha com duas páginas do documento, lado a lado.', correct: true },
      { id: 'b', text: 'Somente as duas primeiras páginas do documento.', porque: 'Escolher quais páginas sair é outro campo. Este só muda quantas cabem em cada folha.' },
      { id: 'c', text: 'Duas cópias do documento inteiro, uma após a outra.', porque: 'Quantidade de cópias é outro campo, ao lado do botão de imprimir.' },
      { id: 'd', text: 'O documento impresso dos dois lados de cada folha.', porque: 'Isso é frente e verso, e é uma opção diferente — dá para usar as duas juntas.' },
    ]},
    explanation: 'É o ajuste que mais economiza papel, e o que mais confunde: ele não escolhe páginas nem cópias, só reparte a folha.',
  },
];

/*
  A prova da AP043.

  Trinta e quatro questões, das quais dezesseis são sorteadas. Ela não repete
  os enunciados das lições de propósito: quem só decorou a pergunta da lição
  não reconhece a mesma matéria vestida de outro jeito, e é justamente essa
  diferença que a prova precisa medir.

  As definições do requisito 2 aparecem aqui pela consequência, e não pela
  definição: a lição já perguntou o que é a fonte de alimentação, e a prova
  pergunta qual peça o raio encontra primeiro.

  ── Por que ela era o dobro do tamanho que precisava ─────────────────────
  Eram vinte questões para dezenove requisitos, e o sorteio pedia dezesseis: a
  cobertura consumia quase todas as vagas, e as poucas sobras eram os únicos
  lugares onde duas tentativas podiam diferir. Na prática, quem refizesse a
  prova reencontrava quase a mesma. Catorze questões novas resolvem isso pelo
  lado certo — mais lugares de onde escolher, e não menos matéria cobrada: hoje
  são quase quinhentos conjuntos distintos em quinhentos sorteios.

  Três delas cobrem, de uma vez, o que a prova nunca tinha perguntado: largura
  de coluna, alinhamento na célula e estilo de tabela numa; inserir coluna e o
  intervalo da fórmula noutra; e as quatro perguntas do sistema — memória,
  detalhes do arquivo, print da tela e relógio — na terceira. Questão que mede
  vários requisitos cobre mais gastando uma vaga só, e é por isso que o piso do
  sorteio caiu mesmo com a prova cobrindo mais coisa.
*/
const rawAp043Final: Question[] = [
  {
    id: 'AP043-F-Q1', type: 'multiple_choice',
    requisitos: ['AP043-2.1'],
    prompt: 'Um técnico diz que o computador do clube "não dá para atualizar". Qual peça costuma estar por trás dessa limitação?',
    data: { options: [
      { id: 'a', text: 'A placa mãe, cujos soquetes e fendas decidem o que encaixa.', correct: true },
      { id: 'b', text: 'A fonte de alimentação, que não consegue converter energia para peças novas.', porque: 'Fonte fraca se troca por outra. O que trava a atualização é o que sequer encaixa.' },
      { id: 'c', text: 'O monitor, que precisa ser trocado junto com qualquer peça interna.', porque: 'Monitor é aparelho à parte, e não limita o que entra dentro do gabinete.' },
      { id: 'd', text: 'O sistema operacional, que impede a instalação de peças mais recentes.', porque: 'Sistema não impede encaixe. Ele pode faltar driver, e isso é outro problema.' },
    ]},
    explanation: 'É ela que decide o que cabe: processador novo não entra em soquete antigo.',
  },
  {
    id: 'AP043-F-Q2', type: 'multiple_choice',
    requisitos: ['AP043-2.2'],
    prompt: 'Um computador de escritório mostra imagem no monitor e não tem nenhuma placa de vídeo avulsa dentro dele. O que se conclui?',
    data: { options: [
      { id: 'a', text: 'Que o vídeo dele é integrado à placa mãe ou ao processador.', correct: true },
      { id: 'b', text: 'Que o monitor está gerando a imagem por conta própria.', porque: 'Monitor só mostra o que recebe pronto. Quem calcula a imagem é sempre o computador.' },
      { id: 'c', text: 'Que alguém retirou a placa e o computador ficou incompleto.', porque: 'Sem nada gerando imagem não haveria imagem. Se ela aparece, alguma coisa faz esse trabalho.' },
      { id: 'd', text: 'Que aquele modelo só funciona ligado a uma televisão pela porta HDMI.', porque: 'A porta de vídeo sai da placa mãe e serve monitor e televisão igualmente.' },
    ]},
    explanation: 'Vídeo integrado é o normal. A placa avulsa existe para quem pede mais da imagem.',
  },
  {
    id: 'AP043-F-Q3', type: 'multiple_choice',
    requisitos: ['AP043-2.3', 'AP043-2.4'],
    prompt: 'Você liga o computador na televisão por um cabo VGA e a imagem aparece, mas não sai som nenhum. Qual é a explicação?',
    data: { options: [
      { id: 'a', text: 'A VGA leva só imagem: som pede outro cabo, ou a HDMI.', correct: true },
      { id: 'b', text: 'O cabo VGA está com defeito e precisa ser trocado por outro igual.', porque: 'Um cabo bom faria o mesmo: a VGA não transporta áudio em nenhuma circunstância.' },
      { id: 'c', text: 'A televisão precisa ser configurada para aceitar som vindo do computador.', porque: 'Não há som chegando para ser aceito. Nenhuma configuração cria o que o cabo não leva.' },
      { id: 'd', text: 'A placa de som do computador está desligada e precisa ser ativada.', porque: 'Ela está funcionando: o som sairia normalmente por um fone ou caixa ligados ao computador.' },
    ]},
    explanation: 'Não é defeito de ninguém — é o que essa porta faz desde sempre.',
  },
  {
    id: 'AP043-F-Q4', type: 'true_false',
    requisitos: ['AP043-2.5'],
    prompt: 'A porta USB serve a aparelhos de tipos muito diferentes usando o mesmo formato de conector.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', correct: true },
      { id: 'b', text: 'Falso', porque: 'É verdadeiro. Pen drive, mouse, teclado, impressora e carregador usam a mesma porta — daí o nome universal.' },
    ]},
    explanation: 'Antes dela, cada aparelho tinha uma porta própria. Era esse o problema que ela resolveu.',
  },
  {
    id: 'AP043-F-Q5', type: 'multiple_choice',
    requisitos: ['AP043-2.6'],
    prompt: 'Depois de um raio, o computador não liga mais. Qual peça recebeu o tranco antes de todas as outras?',
    data: { options: [
      { id: 'a', text: 'A fonte de alimentação.', correct: true },
      { id: 'b', text: 'A placa de vídeo, por ser a peça que mais consome energia da máquina.', porque: 'Consumo não decide a ordem. Decide por onde a energia da rua entra — e ela entra pela fonte.' },
      { id: 'c', text: 'O processador, por ser a peça mais cara e mais sensível do computador.', porque: 'Ele recebe energia já convertida. O tranco chega na fonte primeiro.' },
      { id: 'd', text: 'O disco de armazenamento, onde ficam guardados todos os arquivos.', porque: 'O disco também recebe energia já convertida pela fonte.' },
    ]},
    explanation: 'É ela que está na porta de entrada. Estabilizador e nobreak existem para chegar antes dela.',
  },
  {
    id: 'AP043-F-Q6', type: 'multiple_choice',
    requisitos: ['AP043-2.7'],
    prompt: 'Duas pessoas precisam registrar informação no mesmo lugar, ao mesmo tempo, sem que uma apague o trabalho da outra. Que recurso foi feito para isso?',
    data: { options: [
      { id: 'a', text: 'Um banco de dados.', correct: true },
      { id: 'b', text: 'Uma pasta compartilhada na rede, com o arquivo dentro dela.', porque: 'A pasta não coordena nada: cada um salva o arquivo inteiro, e o último salva por cima.' },
      { id: 'c', text: 'Um pen drive passado de uma pessoa para a outra.', porque: 'Isso resolve o revezamento, e não o "ao mesmo tempo" que a pergunta descreve.' },
      { id: 'd', text: 'Uma impressora de rede que registra tudo o que passa por ela.', porque: 'Impressora imprime. Ela não guarda nem organiza informação para consulta.' },
    ]},
    explanation: 'Controlar quem escreve o quê, e em que ordem, é exatamente o que ele existe para fazer.',
  },
  {
    id: 'AP043-F-Q7', type: 'multiple_choice',
    requisitos: ['AP043-3.1'],
    prompt: 'Qual destas situações é a única que conta como backup de verdade?',
    data: { options: [
      { id: 'a', text: 'O trabalho copiado para um pen drive guardado na gaveta.', correct: true },
      { id: 'b', text: 'O trabalho salvo numa segunda pasta dentro do mesmo computador.', porque: 'Se o computador se perde, as duas cópias vão junto. O que protege é estar fora dele.' },
      { id: 'c', text: 'O trabalho salvo duas vezes com nomes diferentes, na mesma pasta.', porque: 'São dois arquivos correndo exatamente o mesmo risco, lado a lado.' },
      { id: 'd', text: 'O trabalho aberto no computador e deixado sem fechar, para não se perder.', porque: 'Arquivo aberto não é cópia nenhuma — e some igual se a máquina desligar.' },
    ]},
    explanation: 'A pergunta que decide: se este computador sumisse agora, a cópia sumiria junto?',
  },
  {
    id: 'AP043-F-Q8', type: 'ordering',
    requisitos: ['AP043-3.1'],
    prompt: 'Ponha as mídias de backup na ordem em que se tornaram comuns, da mais antiga para a mais recente.',
    data: { items: [
      { id: 'i1', text: 'Disquete', order: 1 },
      { id: 'i2', text: 'CD gravável', order: 2 },
      { id: 'i3', text: 'Pen drive', order: 3 },
      { id: 'i4', text: 'Nuvem', order: 4 },
    ]},
    explanation: 'A ideia é a mesma desde o começo: pôr a cópia em outro lugar. O que mudou foi o lugar.',
  },
  {
    id: 'AP043-F-Q9', type: 'true_false',
    requisitos: ['AP043-3.1'],
    prompt: 'A maior vantagem do backup de hoje sobre o de antigamente é poder acontecer sozinho, sem depender de alguém lembrar.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', correct: true },
      { id: 'b', text: 'Falso', porque: 'É verdadeiro. Backup dava trabalho e por isso quase ninguém fazia; a cópia automática mudou isso.' },
    ]},
    explanation: 'Quando deixou de pedir memória humana, ele passou a acontecer.',
  },
  {
    id: 'AP043-F-Q10', type: 'multiple_choice',
    requisitos: ['AP043-4.1'],
    prompt: 'Você inseriu uma tabela no documento e agora precisa acrescentar uma coluna. Onde procurar esse comando?',
    data: { options: [
      { id: 'a', text: 'Numa guia que só aparece quando o cursor está dentro da tabela.', correct: true },
      { id: 'b', text: 'No mesmo botão da guia Inserir que criou a tabela.', porque: 'Aquele botão cria tabela nova. Cuidar da existente é papel das guias contextuais.' },
      { id: 'c', text: 'Na guia Layout, junto das margens e da orientação do papel.', porque: 'Ali fica o layout da folha inteira, e não o da tabela.' },
      { id: 'd', text: 'Em lugar nenhum: é preciso refazer a tabela com o tamanho certo.', porque: 'Acrescentar coluna é comando comum, e existe justamente para evitar isso.' },
    ]},
    explanation: 'Guia contextual: aparece com o contexto e some quando o cursor sai.',
  },
  {
    id: 'AP043-F-Q11', type: 'multiple_choice',
    requisitos: ['AP043-4.2'],
    prompt: 'A foto que você inseriu ocupou a linha inteira e empurrou o parágrafo para baixo. Qual ajuste faz o texto contorná-la?',
    data: { options: [
      { id: 'a', text: 'Trocar a quebra de texto para quadrada.', correct: true },
      { id: 'b', text: 'Reduzir a foto até ela caber ao lado do parágrafo.', porque: 'Menor, ela continuaria alinhada com o texto e ocupando a própria linha.' },
      { id: 'c', text: 'Centralizar o parágrafo para ele se ajustar ao redor da imagem.', porque: 'Alinhar move o texto dentro da linha dele; a imagem continua tomando a linha toda.' },
      { id: 'd', text: 'Recortar a foto num programa de imagem antes de inseri-la de novo.', porque: 'O comportamento é da inserção, e não do arquivo: ela entraria igual.' },
    ]},
    explanation: 'Ela entra como se fosse uma letra gigante — a quebra de texto é o que muda isso.',
  },
  {
    id: 'AP043-F-Q12', type: 'true_false',
    requisitos: ['AP043-4.3', 'AP043-4.4'],
    prompt: 'Digitar o número 1 no rodapé produz o mesmo resultado que inserir a numeração de páginas.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', porque: 'É falso. O rodapé se repete igual: a segunda página também mostraria 1.' },
      { id: 'b', text: 'Falso', correct: true },
    ]},
    explanation: 'Numeração é campo, e campo se recalcula. Número digitado fica onde foi posto.',
  },
  {
    id: 'AP043-F-Q13', type: 'multiple_choice',
    requisitos: ['AP043-5.6'],
    prompt: 'Na planilha do clube, a coluna Total foi preenchida com números digitados à mão. Um desbravador desiste e o número de inscritos cai. O que acontece?',
    data: { options: [
      { id: 'a', text: 'O total continua o mesmo, errado, e nada avisa.', correct: true },
      { id: 'b', text: 'A planilha marca a célula de vermelho, indicando que o valor ficou desatualizado.', porque: 'Ela não tem como saber que o número era um total: para ela é só um número.' },
      { id: 'c', text: 'O total é recalculado, porque a planilha refaz todas as contas ao salvar.', porque: 'Ela refaz fórmulas. Número digitado não é fórmula, e não há conta guardada ali.' },
      { id: 'd', text: 'A planilha pede confirmação antes de aceitar a mudança na coluna de inscritos.', porque: 'Nenhuma confirmação é pedida: mudar um número é a coisa mais comum que se faz numa planilha.' },
    ]},
    explanation: 'É a pior espécie de erro: continua parecendo certo. A fórmula é o que evita isso.',
  },
  {
    id: 'AP043-F-Q14', type: 'multiple_choice',
    requisitos: ['AP043-5.6'],
    prompt: 'O que a escrita B3:B7 significa dentro de uma fórmula?',
    data: { options: [
      { id: 'a', text: 'Todas as células de B3 até B7.', correct: true },
      { id: 'b', text: 'As duas células B3 e B7, e nenhuma outra.', porque: 'Para somar só duas, escreve-se =B3+B7. Dois pontos querem dizer "até".' },
      { id: 'c', text: 'A célula B3 dividida pelo valor guardado em B7.', porque: 'Divisão se escreve com barra. Os dois pontos formam intervalo.' },
      { id: 'd', text: 'A coluna B inteira, da primeira à última linha da planilha.', porque: 'Os números limitam: só entra o que está entre as linhas 3 e 7.' },
    ]},
    explanation: 'É o intervalo. Sem ele seria preciso escrever célula por célula.',
  },
  {
    id: 'AP043-F-Q15', type: 'multiple_choice',
    requisitos: ['AP043-5.3'],
    prompt: 'Você mesclou quatro células que tinham texto em todas elas. Depois desfez a mesclagem. O que encontra?',
    data: { options: [
      { id: 'a', text: 'As quatro células de volta, com só o primeiro texto preenchido.', correct: true },
      { id: 'b', text: 'As quatro células com os textos originais de cada uma.', porque: 'O que foi apagado na mesclagem não volta ao desfazer: só a primeira sobreviveu.' },
      { id: 'c', text: 'Uma única célula, porque desfazer mesclagem não é possível.', porque: 'É possível, e é comando próprio. O que não volta é o conteúdo descartado.' },
      { id: 'd', text: 'As quatro células todas vazias, porque a mesclagem apagou tudo.', porque: 'A primeira sempre sobrevive — é justamente a única que a mesclagem mantém.' },
    ]},
    explanation: 'O aviso que aparece antes de mesclar é a única chance de voltar atrás.',
  },
  {
    id: 'AP043-F-Q16', type: 'multiple_choice',
    requisitos: ['AP043-6.1'],
    prompt: 'Você mandou um documento para a secretaria do clube e ele chegou com a formatação toda embaralhada. Qual é a causa mais provável?',
    data: { options: [
      { id: 'a', text: 'O programa de lá é de uma versão mais antiga que a sua.', correct: true },
      { id: 'b', text: 'O arquivo se corrompeu durante o envio pelo e-mail.', porque: 'Arquivo corrompido normalmente não abre, em vez de abrir desarrumado.' },
      { id: 'c', text: 'O computador de lá tem menos memória do que o seu.', porque: 'Memória afeta velocidade, e não como o documento é interpretado.' },
      { id: 'd', text: 'A impressora de lá não é compatível com o tipo de papel do documento.', porque: 'A formatação já sai errada na tela, antes de qualquer impressão.' },
    ]},
    explanation: 'Programa novo abre arquivo velho; o caminho inverso é o que costuma falhar. Em pdf, o problema não existe.',
  },
  {
    id: 'AP043-F-Q17', type: 'matching',
    requisitos: ['AP043-7.1'],
    prompt: 'Ligue cada tipo de rede ao alcance que ele cobre.',
    data: { pairs: [
      { left: 'PAN', right: 'Alguns metros, em volta de uma pessoa' },
      { left: 'LAN', right: 'Um prédio ou uma casa' },
      { left: 'MAN', right: 'Uma cidade' },
      { left: 'WAN', right: 'Cidades, estados e países' },
    ]},
    explanation: 'Todas as siglas dizem a mesma coisa: o tamanho da área. A internet é a maior WAN.',
  },
  {
    id: 'AP043-F-Q18', type: 'multiple_choice',
    requisitos: ['AP043-7.1'],
    prompt: 'Num escritório com rede a cabo, qual aparelho recebe o cabo de cada máquina e encaminha o que chega para o destino certo?',
    data: { options: [
      { id: 'a', text: 'O switch.', correct: true },
      { id: 'b', text: 'O servidor, que centraliza tudo o que passa pela rede.', porque: 'Servidor guarda arquivos e responde pedidos. Quem encaminha o tráfego é outro aparelho.' },
      { id: 'c', text: 'O roteador sem fio, que distribui o sinal pelos andares.', porque: 'Ele cuida da parte sem fio. Na rede a cabo, quem faz esse papel é outro.' },
      { id: 'd', text: 'A fonte de alimentação de cada computador.', porque: 'Ela cuida de energia, e não de informação: não sabe nada sobre a rede.' },
    ]},
    explanation: 'Todo cabo chega nele, e é ele que sabe para onde mandar cada coisa.',
  },
  {
    id: 'AP043-F-Q19', type: 'multiple_choice',
    requisitos: ['AP043-8.1'],
    prompt: 'Alguém pergunta quanta memória o computador do clube tem. Onde está essa resposta?',
    data: { options: [
      { id: 'a', text: 'Em Configurações, na página Sistema › Sobre.', correct: true },
      { id: 'b', text: 'No Explorador, na tela que mostra o espaço livre dos discos.', porque: 'Ali aparece armazenamento. Memória e processador não estão nessa tela.' },
      { id: 'c', text: 'Nas propriedades de qualquer arquivo guardado na máquina.', porque: 'Propriedades falam do arquivo — tamanho, local, datas —, e não das peças do computador.' },
      { id: 'd', text: 'Na Ferramenta de Captura, junto das informações do sistema.', porque: 'Ela serve para capturar a tela, e não informa nada sobre a máquina.' },
    ]},
    explanation: 'É a tela que responde "esse computador aguenta?" — e ela não fica no Explorador.',
  },
  {
    id: 'AP043-F-Q20', type: 'multiple_choice',
    requisitos: ['AP043-8.3'],
    prompt: 'Você arrasta um documento da pasta compartilhada do clube para a área de trabalho. Qual é a consequência?',
    data: { options: [
      { id: 'a', text: 'O documento sai da pasta e some para quem a usa.', correct: true },
      { id: 'b', text: 'Um atalho é criado, e o documento permanece na pasta.', porque: 'Atalho vem de Enviar para › Área de Trabalho (criar atalho). Arrastar não cria atalho.' },
      { id: 'c', text: 'Uma cópia é feita, ficando um documento em cada lugar.', porque: 'Copiar acontece entre discos diferentes. Dentro do mesmo disco, arrastar move.' },
      { id: 'd', text: 'Nada muda, porque a área de trabalho recusa documentos de outras pastas.', porque: 'Ela aceita qualquer arquivo — e é por isso que o engano passa despercebido.' },
    ]},
    explanation: 'Numa pasta compartilhada, mover é fazer o documento sumir para todo mundo.',
  },
  {
    id: 'AP043-F-Q21', type: 'matching',
    requisitos: ['AP043-5.1', 'AP043-5.2', 'AP043-5.3', 'AP043-5.5'],
    prompt: 'Ligue cada acabamento da planilha ao que ele resolve.',
    data: { pairs: [
      { left: 'Largura da coluna', right: 'O texto que aparecia cortado passa a caber' },
      { left: 'Alinhamento na célula', right: 'O conteúdo se posiciona no lado e na altura escolhidos' },
      { left: 'Mesclar células', right: 'Várias viram uma, para o título ficar por cima de todas' },
      { left: 'Estilo de tabela pronto', right: 'Cores e bordas de uma vez, sem formatar célula por célula' },
    ]},
    explanation: 'Acabamento se faz depois que os números estão certos — formatar antes é enfeitar uma conta que ainda vai mudar.',
  },
  {
    id: 'AP043-F-Q22', type: 'scenario',
    requisitos: ['AP043-5.4', 'AP043-5.6'],
    prompt: 'A célula B9 da sua planilha soma B3:B7. Você insere uma coluna nova à esquerda de B, e os dados que estavam ali passam para C. O que acontece com a fórmula?',
    data: { scenarios: [
      { id: 'a', text: 'Ela se ajusta sozinha e continua somando as mesmas células.', correct: true },
      { id: 'b', text: 'Ela continua escrita B3:B7, e passa a somar a coluna nova.', porque: 'O programa acompanha o deslocamento: quem foi empurrado leva a fórmula junto, e o intervalo é reescrito.' },
      { id: 'c', text: 'Ela quebra, e a célula passa a mostrar um aviso de erro.', porque: 'Inserir coluna não quebra fórmula nenhuma. Erro apareceria se as células somadas fossem apagadas.' },
      { id: 'd', text: 'Ela some, e é preciso escrevê-la de novo do zero.', porque: 'A fórmula continua onde estava. O que muda é o endereço a que ela se refere.' },
    ]},
    explanation: 'A fórmula guarda a conta, e não o resultado — e o endereço dentro dela acompanha as células quando elas mudam de lugar.',
  },
  {
    id: 'AP043-F-Q23', type: 'matching',
    requisitos: ['AP043-8.1', 'AP043-8.2', 'AP043-8.4', 'AP043-8.5'],
    prompt: 'Ligue cada pergunta ao lugar onde o Windows guarda a resposta.',
    data: { pairs: [
      { left: 'Quanta memória a máquina tem', right: 'Configurações, em Sistema e depois Sobre' },
      { left: 'O tamanho exato do arquivo em bytes', right: 'Propriedades, pelo botão direito no próprio arquivo' },
      { left: 'A hora do computador está errada', right: 'Configurações, em Hora e idioma' },
      { left: 'Capturar o que está aparecendo na tela', right: 'A tecla Print Screen, ou a Ferramenta de Captura' },
    ]},
    explanation: 'São lugares diferentes para perguntas parecidas: o que é da máquina, o que é do arquivo, o que é do relógio e o que é da tela. E capturar não é salvar — a imagem fica na memória até alguém colá-la em algum lugar.',
  },
  {
    id: 'AP043-F-Q24', type: 'scenario',
    requisitos: ['AP043-2.1', 'AP043-6.1'],
    prompt: 'Você comprou um pente de memória e ele não entra na fenda da placa, por mais que empurre. O que isso indica?',
    data: { scenarios: [
      { id: 'a', text: 'Que o pente é de um tipo que aquela placa mãe não aceita.', correct: true },
      { id: 'b', text: 'Que a fenda está suja e precisa de uma limpeza antes.', porque: 'Sujeira atrapalha o contato, e não o encaixe. Pente do tipo certo entra mesmo numa fenda empoeirada.' },
      { id: 'c', text: 'Que falta instalar o driver do pente antes de encaixá-lo.', porque: 'Memória não tem driver, e nenhum programa muda o formato de um encaixe.' },
      { id: 'd', text: 'Que o pente veio queimado, e por isso não entra.', porque: 'Peça queimada encaixa igual. Ela só deixa de funcionar depois de a máquina ser ligada.' },
    ]},
    explanation: 'Compatibilidade tem dois lados, e o primeiro é o encaixe físico. Quem decide o que cabe na máquina é a placa mãe, e nenhuma força resolve um soquete que não é aquele.',
  },
  {
    id: 'AP043-F-Q25', type: 'multiple_choice',
    requisitos: ['AP043-2.2'],
    prompt: 'Para que serve a placa de vídeo dedicada, aquela grande e com ventoinhas?',
    data: { options: [
      { id: 'a', text: 'Para quem pede mais da imagem: jogo pesado, edição, três dimensões.', correct: true },
      { id: 'b', text: 'Para que o computador consiga mostrar qualquer imagem no monitor.', porque: 'A integrada já faz isso, e é o que a maioria das máquinas de hoje tem.' },
      { id: 'c', text: 'Para ligar mais de um monitor, coisa que a integrada não permite.', porque: 'Muitas integradas ligam dois monitores. O que a dedicada dá é potência, e não quantidade de saídas.' },
      { id: 'd', text: 'Para substituir a placa mãe nos computadores mais antigos.', porque: 'Nada substitui a placa mãe: é nela que a própria placa de vídeo se encaixa.' },
    ]},
    explanation: 'Abrir um computador comum e não achar placa de vídeo não é falta de peça: é sinal de que aquela máquina não precisava de uma.',
  },
  {
    id: 'AP043-F-Q26', type: 'multiple_choice',
    requisitos: ['AP043-2.3'],
    prompt: 'As entradas redondas coloridas, a verde do fone e a rosa do microfone, são de que peça?',
    data: { options: [
      { id: 'a', text: 'Da placa de som.', correct: true },
      { id: 'b', text: 'Da placa mãe, já que hoje o som costuma vir integrado nela.', porque: 'Integrada é onde ela mora, e não o que ela é: a função continua sendo da placa de som.' },
      { id: 'c', text: 'Da placa de vídeo, que leva imagem e som para a tela.', porque: 'Quando a imagem leva som junto, é pela HDMI. Entrada redonda de fone é outra coisa.' },
      { id: 'd', text: 'Da fonte de alimentação, que é onde ficam os conectores.', porque: 'A fonte só lida com energia. Nada do que se ouve passa por ela.' },
    ]},
    explanation: 'Integrada ou separada, a função não muda: quem transforma o sinal do computador em som é a placa de som.',
  },
  {
    id: 'AP043-F-Q27', type: 'fill_blank',
    requisitos: ['AP043-2.4'],
    prompt: 'Complete as lacunas sobre as duas portas que levam a imagem até a tela.',
    data: {
      blanks: [
        { id: 'b1', answer: 'VGA', hint: 'Conector azul e trapezoidal, com dois parafusinhos — leva só imagem' },
        { id: 'b2', answer: 'HDMI', hint: 'Conector chato e sem parafuso — leva imagem e som pelo mesmo cabo' },
      ],
    },
    explanation: 'A diferença entre as duas é a idade, e é ela que explica o som: a VGA é analógica e nunca carregou áudio.',
  },
  {
    id: 'AP043-F-Q28', type: 'multiple_choice',
    requisitos: ['AP043-2.5'],
    prompt: 'Por que um celular carrega quando está ligado ao computador por um cabo USB?',
    data: { options: [
      { id: 'a', text: 'Porque a USB leva energia junto com a informação.', correct: true },
      { id: 'b', text: 'Porque o computador reconhece o celular e então libera a corrente.', porque: 'A energia sai da porta reconhecendo ou não o aparelho: um ventilador de USB gira sem ser reconhecido por nada.' },
      { id: 'c', text: 'Porque o cabo do celular tem uma bateria pequena por dentro.', porque: 'O cabo apenas conduz. Quem fornece a energia é a porta do computador.' },
      { id: 'd', text: 'Porque isso é coisa da USB-C, e as outras USB não fazem.', porque: 'Toda USB leva energia. A USB-C leva mais, e é essa a diferença entre elas.' },
    ]},
    explanation: 'Trocar informação e levar energia ao mesmo tempo é o que faz a USB servir ao pen drive, ao mouse e ao carregador com um formato só.',
  },
  {
    id: 'AP043-F-Q29', type: 'fill_blank',
    requisitos: ['AP043-2.6'],
    prompt: 'Complete: a tomada da parede entrega corrente _____, e a fonte a converte em corrente _____, de baixa voltagem.',
    data: {
      blanks: [
        { id: 'b1', answer: 'alternada', aceitas: ['alternada (AC)', 'AC'], hint: 'O tipo de corrente que vem da rua, em 127 ou 220 volts' },
        { id: 'b2', answer: 'contínua', aceitas: ['continua', 'contínua (DC)', 'DC'], hint: 'O tipo que as peças usam, em 12, 5 e 3,3 volts' },
      ],
    },
    explanation: 'Nenhuma peça do computador aguenta a voltagem da tomada. A fonte é a tradutora entre as duas, e a única peça que toca a energia da rua.',
  },
  {
    id: 'AP043-F-Q30', type: 'true_false',
    requisitos: ['AP043-2.7'],
    prompt: 'Uma planilha guardada numa pasta compartilhada já é um banco de dados.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', porque: 'Ela é um arquivo: quem abre primeiro trava, e duas pessoas escrevendo ao mesmo tempo uma apaga a outra. O banco de dados existe justamente para isso não acontecer.' },
      { id: 'b', text: 'Falso', correct: true },
    ]},
    explanation: 'Compartilhar o arquivo resolve onde ele fica. Escrever ao mesmo tempo, sem uma pessoa atropelar a outra, é outro problema — e é o que o banco de dados resolve.',
  },
  {
    id: 'AP043-F-Q31', type: 'scenario',
    requisitos: ['AP043-4.1'],
    prompt: 'Você vai pôr a escala dos sábados no relatório, em linhas e colunas. Por onde se começa?',
    data: { scenarios: [
      { id: 'a', text: 'Pela guia Inserir, onde nasce tudo o que não é parágrafo.', correct: true },
      { id: 'b', text: 'Pela guia Layout da Tabela, que reúne os comandos de tabela.', porque: 'Ela só aparece depois que a tabela existe, e só com o cursor dentro dela.' },
      { id: 'c', text: 'Digitando os dados e alinhando as colunas com a tecla Tab.', porque: 'Isso desalinha no primeiro texto mais comprido. Linha e coluna de verdade pedem uma tabela.' },
      { id: 'd', text: 'Pela guia Página Inicial, onde ficam os comandos de formatar.', porque: 'Ali se muda a aparência do que já existe. Acrescentar uma peça nova é sempre em Inserir.' },
    ]},
    explanation: 'Tabela, imagem, cabeçalho e número de página são peças que não são parágrafo, e todas moram na mesma guia.',
  },
  {
    id: 'AP043-F-Q32', type: 'true_false',
    requisitos: ['AP043-4.2'],
    prompt: 'Ao ser inserida, a foto entra alinhada com o texto, como se fosse uma letra gigante.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', correct: true },
      { id: 'b', text: 'Falso', porque: 'É o padrão, e não defeito: por isso ela empurra o parágrafo para baixo até alguém trocar a quebra de texto.' },
    ]},
    explanation: 'O programa a trata como um caractere do parágrafo. Fazer o texto contornar a foto é escolher outra quebra de texto.',
  },
  {
    id: 'AP043-F-Q33', type: 'multiple_choice',
    requisitos: ['AP043-4.3', 'AP043-4.4'],
    prompt: 'Você escreveu o nome do clube no cabeçalho da primeira página do relatório. Em quantas páginas ele vai aparecer?',
    data: { options: [
      { id: 'a', text: 'Em todas, sem ninguém repetir nada.', correct: true },
      { id: 'b', text: 'Só na primeira, que é onde ele chegou a ser digitado.', porque: 'O cabeçalho não pertence à página: pertence ao documento, e é por isso que se repete.' },
      { id: 'c', text: 'Em todas, desde que o documento tenha numeração de páginas.', porque: 'Uma coisa não depende da outra: cabeçalho e numeração se inserem separados.' },
      { id: 'd', text: 'Em nenhuma, enquanto o documento não for impresso.', porque: 'Ele aparece na tela também, na área própria, no alto de cada página.' },
    ]},
    explanation: 'Escrever uma vez e valer para o documento inteiro é o que o cabeçalho e o rodapé oferecem — e a numeração se apoia nisso, contando as páginas sozinha.',
  },
  {
    id: 'AP043-F-Q34', type: 'multiple_choice',
    requisitos: ['AP043-8.3'],
    prompt: 'Na área de trabalho, como se reconhece que um ícone é atalho, e não o arquivo em si?',
    data: { options: [
      { id: 'a', text: 'Pela setinha no canto inferior esquerdo do ícone.', correct: true },
      { id: 'b', text: 'Pelo nome, que sempre termina com a palavra Atalho.', porque: 'O sistema sugere esse nome, e qualquer pessoa pode renomear. A setinha continua lá.' },
      { id: 'c', text: 'Pelo tamanho: o ícone de atalho é menor que os outros.', porque: 'O tamanho é o mesmo. O que muda é a setinha desenhada por cima dele.' },
      { id: 'd', text: 'Não dá para saber sem abrir as propriedades do ícone.', porque: 'Dá, e é para isso que a setinha existe: para se reconhecer de longe.' },
    ]},
    explanation: 'Apagar um atalho não apaga o arquivo. Confundir os dois é o que faz alguém achar que perdeu o trabalho — ou que não perdeu, quando perdeu.',
  },
];

/*
  Qual prova vai para qual trilha.

  Era um ternário: a AP034 recebia a dela, e *qualquer outro código* recebia a
  da AP035 — inclusive uma trilha que ainda não tivesse prova nenhuma. A AP041
  teria estreado aplicando a prova de Internet, Avançado aos desbravadores dela,
  e nada no sistema de tipos denunciaria isso. O mapa explícito não tem esse
  ramo calado: código sem prova devolve vazio, e há teste exigindo que toda
  trilha com módulo final tenha a sua.
*/
/*
  A prova da AP044.

  ── O que ela mede, e o que o laboratório já mediu ───────────────────────
  Onze dos treze itens da trilha são de prática, e quem mede o gesto é o
  laboratório, que observa cada um acontecer. A prova mede a **decisão que está
  por trás dele** — não "você usou o Cco", e sim de quem é o endereço que se
  está prestes a mostrar; não "você inseriu um vídeo", e sim o que o quadro
  preto no computador do clube quer dizer.

  Escrever a pergunta como autodeclaração — "você fez?" — seria devolver à prova
  exatamente o que a plataforma inteira evita.

  ── As questões que medem vários requisitos ──────────────────────────────
  Cinquenta e seis requisitos com matéria, e é uma questão de associar que os
  mantém numa prova curta: a dos programas por função liga seis de uma vez, a
  das unidades de medida liga cinco, a dos recursos do editor liga cinco.
  Questão que cobre mais gastando uma vaga só é o que faz o piso do sorteio
  caber.
*/
const rawAp044Final: Question[] = [
  {
    id: 'AP044-F-Q1', type: 'matching',
    requisitos: ['AP044-2.1', 'AP044-2.2', 'AP044-2.3', 'AP044-2.4', 'AP044-2.5'],
    prompt: 'Ligue cada unidade a uma coisa que costuma ter esse tamanho.',
    data: { pairs: [
      { left: 'Bit', right: 'Uma resposta de sim ou não' },
      { left: 'Kilobyte', right: 'Uma página de texto simples' },
      { left: 'Megabyte', right: 'Uma foto do celular' },
      { left: 'Gigabyte', right: 'Um filme inteiro' },
      { left: 'Terabyte', right: 'O disco de um computador novo' },
    ]},
    explanation: 'Cada degrau da escala multiplica o anterior por cerca de mil.',
  },
  {
    id: 'AP044-F-Q2', type: 'multiple_choice',
    requisitos: ['AP044-2.3', 'AP044-2.5'],
    prompt: 'A internet do clube é de 40 megabits por segundo. Um arquivo de 40 megabytes leva quanto tempo, mais ou menos?',
    data: { options: [
      { id: 'a', text: 'Uns oito segundos, porque um byte tem oito bits.', correct: true },
      { id: 'b', text: 'Um segundo, porque os dois números são iguais.',
        porque: 'Os nomes se parecem e as unidades não são as mesmas: megabit não é megabyte.' },
      { id: 'c', text: 'Uns quarenta segundos, um por megabyte do arquivo.',
        porque: 'Isso seria um megabyte por segundo, que é bem menos do que 40 Mb/s entrega.' },
      { id: 'd', text: 'Menos de um segundo, porque a velocidade é maior que o arquivo.',
        porque: 'Só pareceria maior se as duas unidades fossem a mesma — e não são.' },
    ]},
    explanation: 'Divida por oito para passar de megabits para megabytes: 40 Mb/s são 5 MB por segundo.',
  },
  {
    id: 'AP044-F-Q3', type: 'multiple_choice',
    requisitos: ['AP044-3.1'],
    prompt: 'O antivírus do computador do clube está atualizado, e mesmo assim o sistema pede uma atualização. Por que ela também importa?',
    data: { options: [
      { id: 'a', text: 'Porque ela fecha a falha por onde o programa entraria.', correct: true },
      { id: 'b', text: 'Porque sem ela o antivírus para de funcionar depois de um tempo.',
        porque: 'O antivírus continua funcionando. O que ele não faz é consertar falha do sistema.' },
      { id: 'c', text: 'Porque a atualização do sistema serve para deixar as telas mais bonitas.',
        porque: 'Boa parte de cada atualização é justamente conserto de falha de segurança.' },
      { id: 'd', text: 'Porque ela apaga os vírus que o antivírus não conseguiu remover.',
        porque: 'Remover é trabalho do antivírus. A atualização fecha a porta, e não limpa a casa.' },
    ]},
    explanation: 'Uma fecha a porta, a outra reconhece quem bateu. Faltando qualquer uma, sobra caminho.',
  },
  {
    id: 'AP044-F-Q4', type: 'ordering',
    requisitos: ['AP044-4.1'],
    prompt: 'Ordene o que acontece quando você abre uma página da internet.',
    data: { items: [
      { id: 'a', text: 'Seu aparelho pergunta o endereço a um computador da rede', order: 1 },
      { id: 'b', text: 'O pedido viaja por cabos até o computador onde a página está guardada', order: 2 },
      { id: 'c', text: 'Esse computador devolve os arquivos da página', order: 3 },
      { id: 'd', text: 'O navegador monta a página com o que chegou', order: 4 },
    ]},
    explanation: 'Nada paira no ar: o arquivo está num computador de alguém, num prédio que existe.',
  },
  {
    id: 'AP044-F-Q5', type: 'multiple_choice',
    requisitos: ['AP044-4.1'],
    prompt: 'Por que dizer que a foto publicada "fica na nuvem" atrapalha quem está aprendendo?',
    data: { options: [
      { id: 'a', text: 'Porque ela está guardada num computador de alguém, e isso muda o que se espera.', correct: true },
      { id: 'b', text: 'Porque a palavra nuvem é usada só por empresas grandes, e confunde os pequenos.',
        porque: 'Não é quem usa a palavra: é a ideia de que o arquivo não está em lugar nenhum.' },
      { id: 'c', text: 'Porque a foto na verdade continua apenas no aparelho de quem publicou.',
        porque: 'Ao publicar, ela é copiada para o servidor — passa a existir também lá.' },
      { id: 'd', text: 'Porque nuvem é um termo técnico que quer dizer outra coisa bem diferente.',
        porque: 'O termo existe e é usado assim; o que engana é a imagem de algo pairando no ar.' },
    ]},
    explanation: 'Se está num computador de alguém, apagar do seu aparelho não apaga de lá.',
  },
  {
    id: 'AP044-F-Q6', type: 'matching',
    requisitos: ['AP044-10.1', 'AP044-10.2', 'AP044-10.3', 'AP044-10.4', 'AP044-10.5', 'AP044-10.6'],
    prompt: 'Ligue cada tarefa ao tipo de programa que a resolve.',
    data: { pairs: [
      { left: 'Escrever o relatório do acampamento', right: 'Editor de texto' },
      { left: 'Somar as diárias por unidade', right: 'Planilha eletrônica' },
      { left: 'Guardar 25 fichas com estrutura', right: 'Banco de dados' },
      { left: 'Dar instruções ao computador', right: 'Linguagem de programação' },
      { left: 'Tirar o fundo de uma foto', right: 'Editor de imagens' },
      { left: 'Cortar e montar as filmagens', right: 'Editor de vídeo' },
    ]},
    explanation: 'A categoria é o que se aprende; o nome de cada época se procura por ela.',
  },
  {
    id: 'AP044-F-Q7', type: 'multiple_choice',
    requisitos: ['AP044-10.4', 'AP044-10.1'],
    prompt: 'Alguém diz que "usa VS Code para programar" e outra pessoa que "usa Python". As duas falam da mesma categoria de coisa?',
    data: { options: [
      { id: 'a', text: 'Não: uma é o editor onde se digita, a outra é a linguagem.', correct: true },
      { id: 'b', text: 'Sim: os dois são linguagens de programação atuais.',
        porque: 'O VS Code não é linguagem nenhuma — é onde se escreve.' },
      { id: 'c', text: 'Sim: os dois são editores, e Python é o mais novo dos dois.',
        porque: 'Python é a linguagem. Dá para escrevê-la até no Bloco de Notas.' },
      { id: 'd', text: 'Não: uma serve para a internet e a outra para programas de computador.',
        porque: 'Os dois servem aos dois. A diferença é de categoria, e não de destino.' },
    ]},
    explanation: 'O editor sozinho não executa nada, e a linguagem não precisa daquele editor.',
  },
  {
    id: 'AP044-F-Q8', type: 'scenario',
    requisitos: ['AP044-12.1'],
    prompt: 'Você precisa avisar as sessenta famílias do clube sobre o acampamento e já tem a lista de endereços. O que faz?',
    data: { scenarios: [
      { id: 'a', text: 'Ponho a lista no Cco, porque as famílias não combinaram trocar endereço.', correct: true },
      { id: 'b', text: 'Ponho a lista no Para: é a elas que a mensagem se destina.',
        porque: 'No Para, cada família recebe o endereço das outras cinquenta e nove — e não há como desfazer.' },
      { id: 'c', text: 'Ponho a lista no Cc, que é o campo próprio para muita gente.',
        porque: 'O Cc também mostra a lista a todos. Quem esconde é o Cco.' },
      { id: 'd', text: 'Divido entre Para e Cc para a lista não ficar comprida demais.',
        porque: 'O tamanho não é o problema: é a lista ficar visível, e nos dois campos fica.' },
    ]},
    explanation: 'Endereço dos outros não é seu para mostrar. A pergunta é sempre: estas pessoas combinaram trocar endereço?',
  },
  {
    id: 'AP044-F-Q9', type: 'true_false',
    requisitos: ['AP044-12.1'],
    prompt: 'Mandar a senha do Wi-Fi do clube por e-mail é seguro, desde que só para uma pessoa.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', porque: 'É falso: a mensagem fica guardada nos dois lados, por tempo indefinido, em texto que qualquer um que abra a conta lê.' },
      { id: 'b', text: 'Falso', correct: true },
    ]},
    explanation: 'Senha não anda por e-mail. O que sai não volta, e fica guardado.',
  },
  {
    id: 'AP044-F-Q10', type: 'multiple_choice',
    requisitos: ['AP044-5.1'],
    prompt: 'Você achou um site que explica o assunto da escola. O que mais ajuda a decidir se dá para confiar nele?',
    data: { options: [
      { id: 'a', text: 'Saber quem o escreveu e de quando é o texto.', correct: true },
      { id: 'b', text: 'Ele aparecer na primeira posição da busca.',
        porque: 'A posição fala de popularidade e de anúncio, e não de quem respondeu por aquilo.' },
      { id: 'c', text: 'Ter muitas imagens e um desenho bonito de página.',
        porque: 'Aparência se contrata. O que sustenta o conteúdo é a autoria.' },
      { id: 'd', text: 'Não pedir nenhum cadastro para ler o conteúdo.',
        porque: 'Site bom e site ruim podem ser abertos do mesmo jeito.' },
    ]},
    explanation: 'Autoria e data são o que separa uma fonte de um texto solto na internet.',
  },
  {
    id: 'AP044-F-Q11', type: 'multiple_choice',
    requisitos: ['AP044-6.1'],
    prompt: 'Na agenda do clube, uma pessoa digitou o telefone na coluna do endereço. O que acontece?',
    data: { options: [
      { id: 'a', text: 'Nada dá erro, e a busca por telefone deixa de encontrar aquela pessoa.', correct: true },
      { id: 'b', text: 'O programa avisa na hora que o dado está na coluna errada.',
        porque: 'Ele não sabe o que é um telefone: só sabe em que coluna foi escrito.' },
      { id: 'c', text: 'A linha inteira é recusada e some da tabela até ser corrigida.',
        porque: 'A linha continua lá, com a informação no lugar errado — e é isso que a torna perigosa.' },
      { id: 'd', text: 'O telefone é movido sozinho para a coluna certa pelo programa.',
        porque: 'Nenhum programa adivinha intenção: ele guarda o que foi escrito onde foi escrito.' },
    ]},
    explanation: 'Erro que não estoura é o pior tipo: a agenda parece certa e responde errado.',
  },
  {
    id: 'AP044-F-Q12', type: 'fill_blank',
    requisitos: ['AP044-6.1'],
    prompt: 'Complete as lacunas sobre a estrutura de um banco de dados.',
    data: { blanks: [
      { id: 'b1', answer: 'campo', hint: 'O tipo de informação — vira uma coluna da tabela' },
      { id: 'b2', answer: 'registro', hint: 'Uma pessoa inteira — vira uma linha da tabela' },
      { id: 'b3', answer: 'validação', hint: 'A regra que recusa o e-mail sem arroba na digitação' },
    ]},
    explanation: 'Coluna é campo, linha é registro, e a regra de validação confere antes de aceitar.',
  },
  {
    id: 'AP044-F-Q13', type: 'matching',
    requisitos: ['AP044-7.1', 'AP044-7.4', 'AP044-7.5', 'AP044-7.7', 'AP044-7.8'],
    prompt: 'Ligue cada recurso do editor de texto ao que ele produz.',
    data: { pairs: [
      { left: 'Estilo "Título 1"', right: 'Parágrafo que o sumário enxerga' },
      { left: 'Sobrescrito', right: 'O 2 pequeno e no alto de m²' },
      { left: 'Realce', right: 'Cor pintada atrás do texto' },
      { left: 'Colunas', right: 'A lista repartida em duas faixas' },
      { left: 'Nota de rodapé', right: 'Explicação numerada no pé da página' },
    ]},
    explanation: 'Só o estilo diz ao programa o que aquele parágrafo é. Os outros mudam a aparência.',
  },
  {
    id: 'AP044-F-Q14', type: 'multiple_choice',
    requisitos: ['AP044-7.2', 'AP044-7.3'],
    prompt: 'Você copia um trecho de um site e cola no documento. Ele chega com fundo cinza e outra fonte. O que aconteceu?',
    data: { options: [
      { id: 'a', text: 'A colagem manteve a formatação de origem, que era a escolha padrão.', correct: true },
      { id: 'b', text: 'O editor de texto se confundiu e vai estragar o resto do documento.',
        porque: 'Ele fez o que se pediu: trouxe tudo. Nada mais no documento foi tocado.' },
      { id: 'c', text: 'O site protegeu o texto para que ninguém o use em outro lugar.',
        porque: 'Não há proteção nenhuma aí: o que veio junto foi a aparência.' },
      { id: 'd', text: 'O trecho colado virou imagem, e por isso não segue a fonte do documento.',
        porque: 'Continua sendo texto: dá para editar letra por letra.' },
    ]},
    explanation: 'A outra opção estava no mesmo menu: colar mantendo somente o texto usa a formatação do destino.',
  },
  {
    id: 'AP044-F-Q15', type: 'multiple_choice',
    requisitos: ['AP044-7.6'],
    prompt: 'Um título inteiro foi digitado com o Caps Lock ligado. Qual é o jeito certo de consertar?',
    data: { options: [
      { id: 'a', text: 'Usar o botão de alternar maiúsculas e minúsculas.', correct: true },
      { id: 'b', text: 'Apagar e digitar de novo, com atenção nas maiúsculas.',
        porque: 'Funciona e é o caminho longo — num documento com dezoito títulos, custa a tarde.' },
      { id: 'c', text: 'Diminuir o tamanho da letra até as maiúsculas ficarem discretas.',
        porque: 'O texto guardado continua em caixa alta: só a aparência mudaria.' },
      { id: 'd', text: 'Aplicar um estilo de título, que arruma a caixa junto.',
        porque: 'O estilo muda tamanho, cor e peso — o texto continua em maiúsculas.' },
    ]},
    explanation: 'O botão troca o texto guardado, e não a aparência dele.',
  },
  {
    id: 'AP044-F-Q16', type: 'multiple_choice',
    requisitos: ['AP044-7.9', 'AP044-7.1'],
    prompt: 'Você mandou gerar o sumário e ele saiu vazio. Qual é a causa?',
    data: { options: [
      { id: 'a', text: 'Nenhum parágrafo foi marcado com estilo de título.', correct: true },
      { id: 'b', text: 'O documento é curto demais para o recurso funcionar.',
        porque: 'Não há tamanho mínimo: com um título marcado, o sumário já lista um.' },
      { id: 'c', text: 'O sumário precisa ser digitado antes, para o programa saber o que listar.',
        porque: 'Digitar à mão é justamente o que o recurso existe para evitar.' },
      { id: 'd', text: 'Faltou numerar as páginas antes de mandar gerar.',
        porque: 'A numeração é outra coisa, e o sumário sai mesmo sem ela.' },
    ]},
    explanation: 'Ele lista o que está marcado como título. Negrito 16 não diz nada ao programa.',
  },
  {
    id: 'AP044-F-Q17', type: 'multiple_choice',
    requisitos: ['AP044-8.1'],
    prompt: 'Com um filtro aplicado, a célula do total mostra um número maior do que a soma do que está na tela. Por quê?',
    data: { options: [
      { id: 'a', text: 'Porque a soma continua contando as linhas escondidas pelo filtro.', correct: true },
      { id: 'b', text: 'Porque a fórmula ficou errada e precisa ser reescrita a cada filtro.',
        porque: 'A fórmula está certa: soma o intervalo que lhe foi dado, filtro ou não.' },
      { id: 'c', text: 'Porque o programa arredonda o total quando há filtro aplicado.',
        porque: 'Não há arredondamento: a diferença é exatamente o que está escondido.' },
      { id: 'd', text: 'Porque as linhas escondidas passam a valer o dobro no cálculo.',
        porque: 'Elas valem o que valiam. O que muda é apenas o que se vê.' },
    ]},
    explanation: 'É a armadilha do filtro: o que se vê e o que se soma podem ser conjuntos diferentes.',
  },
  {
    id: 'AP044-F-Q18', type: 'true_false',
    requisitos: ['AP044-8.2'],
    prompt: 'Congelar a primeira linha da planilha impede que alguém altere o conteúdo do cabeçalho.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', porque: 'É falso: congelar é coisa de tela. Quem trava a célula contra edição é a proteção, que é outro recurso.' },
      { id: 'b', text: 'Falso', correct: true },
    ]},
    explanation: 'Congelar só decide o que fica parado enquanto o resto rola.',
  },
  {
    id: 'AP044-F-Q19', type: 'multiple_choice',
    requisitos: ['AP044-8.3'],
    prompt: 'Você quer mostrar como a inscrição do acampamento cresceu de janeiro a junho. Que gráfico usar?',
    data: { options: [
      { id: 'a', text: 'Linhas, porque o eixo tem ordem no tempo.', correct: true },
      { id: 'b', text: 'Pizza, porque cada mês é uma parte do total do semestre.',
        porque: 'Pizza responde composição. Ela não mostra que março veio depois de fevereiro.' },
      { id: 'c', text: 'Colunas, porque servem para qualquer tipo de dado numérico.',
        porque: 'Colunas comparam bem, mas não mostram a subida entre um mês e o seguinte.' },
      { id: 'd', text: 'Dispersão, porque há dois valores relacionados em cada ponto.',
        porque: 'Dispersão relaciona duas medidas, e não uma série no tempo.' },
    ]},
    explanation: 'Composição, comparação ou evolução: a pergunta escolhe o tipo.',
  },
  {
    id: 'AP044-F-Q20', type: 'matching',
    requisitos: ['AP044-9.1', 'AP044-9.2', 'AP044-9.3', 'AP044-9.4'],
    prompt: 'Ligue cada recurso da apresentação ao que ele decide.',
    data: { pairs: [
      { left: 'Modelo', right: 'A aparência de todos os slides' },
      { left: 'Layout', right: 'Onde ficam as caixas de um slide' },
      { left: 'Duplicar slide', right: 'Uma cópia com conteúdo e formato' },
      { left: 'Alinhar imagens', right: 'Fotos na mesma altura, por comando' },
    ]},
    explanation: 'Modelo é para todos, layout é para um, e alinhar é comando, não olho.',
  },
  {
    id: 'AP044-F-Q21', type: 'scenario',
    requisitos: ['AP044-9.5', 'AP044-9.6'],
    prompt: 'Você inseriu vídeo e áudio, levou a apresentação no pen drive, e no computador do clube o quadro do vídeo está preto. O que houve?',
    data: { scenarios: [
      { id: 'a', text: 'O vídeo foi vinculado, e só o endereço dele viajou no arquivo.', correct: true },
      { id: 'b', text: 'O pen drive corrompeu o vídeo ao copiar a apresentação.',
        porque: 'Cópia com defeito costuma impedir o arquivo inteiro de abrir, e não só o vídeo.' },
      { id: 'c', text: 'Vídeo em apresentação só toca no computador em que foi inserido.',
        porque: 'Toca em qualquer um — desde que o arquivo esteja incorporado.' },
      { id: 'd', text: 'O computador do clube precisaria estar conectado à internet.',
        porque: 'Vídeo incorporado toca sem internet nenhuma.' },
    ]},
    explanation: 'Incorporar põe o arquivo dentro; vincular guarda um caminho que não existe na outra máquina.',
  },
  {
    id: 'AP044-F-Q22', type: 'multiple_choice',
    requisitos: ['AP044-9.7'],
    prompt: 'Por que não basta levar o PDF da apresentação no dia de apresentar?',
    data: { options: [
      { id: 'a', text: 'Porque nele o vídeo não toca, o áudio não toca e a transição não acontece.', correct: true },
      { id: 'b', text: 'Porque o PDF muda as letras quando abre em outro computador.',
        porque: 'É justamente o contrário: ele congela a aparência, e as letras vão junto.' },
      { id: 'c', text: 'Porque o PDF não pode ser exibido em tela cheia num projetor.',
        porque: 'Qualquer leitor de PDF abre em tela cheia.' },
      { id: 'd', text: 'Porque o PDF só abre em computador que tenha o programa instalado.',
        porque: 'Ele abre em quase todo aparelho, mesmo sem o programa da apresentação.' },
    ]},
    explanation: 'O PDF é o que se entrega. Para apresentar, leve a apresentação.',
  },
  {
    id: 'AP044-F-Q23', type: 'matching',
    requisitos: ['AP044-11.1', 'AP044-11.2', 'AP044-11.3', 'AP044-11.7'],
    prompt: 'Ligue cada situação ao campo ou gesto certo do correio.',
    data: { pairs: [
      { left: 'Quem precisa tomar a providência', right: 'Para' },
      { left: 'O diretor, que só acompanha', right: 'Cc' },
      { left: 'Sessenta famílias que não se conhecem', right: 'Cco' },
      { left: 'Mensagem resolvida, e sem lixo', right: 'Arquivar' },
    ]},
    explanation: 'Cada campo diz um papel. Errar o campo é dizer a coisa errada sobre quem está ali.',
  },
  {
    id: 'AP044-F-Q24', type: 'multiple_choice',
    requisitos: ['AP044-11.4', 'AP044-11.5'],
    prompt: 'Qual é a diferença entre o anexo e a assinatura numa mensagem?',
    data: { options: [
      { id: 'a', text: 'O anexo é um arquivo que viaja junto; a assinatura é texto que entra sozinho.', correct: true },
      { id: 'b', text: 'O anexo aparece no fim da mensagem e a assinatura aparece no começo.',
        porque: 'Posição não é a diferença: um é arquivo, o outro é texto que o programa repete.' },
      { id: 'c', text: 'A assinatura comprova quem escreveu, e o anexo não comprova nada.',
        porque: 'Comprovar é assinatura digital, que é outra coisa: qualquer um digita o mesmo texto.' },
      { id: 'd', text: 'O anexo só pode ser imagem, e a assinatura só pode ser nome e telefone.',
        porque: 'Anexa-se qualquer arquivo, e a assinatura leva o que se quiser escrever.' },
    ]},
    explanation: 'Um é conteúdo que se carrega; o outro é digitação que o programa faz por você.',
  },
  {
    id: 'AP044-F-Q25', type: 'multiple_choice',
    requisitos: ['AP044-11.8', 'AP044-11.9'],
    prompt: 'Por que encaminhar uma conversa longa exige mais cuidado do que responder?',
    data: { options: [
      { id: 'a', text: 'Porque vai junto tudo o que está embaixo, para alguém que não estava ali.', correct: true },
      { id: 'b', text: 'Porque encaminhar avisa o autor original de que a mensagem foi repassada.',
        porque: 'Ninguém é avisado, e é por isso que o descuido não aparece.' },
      { id: 'c', text: 'Porque a mensagem encaminhada perde os anexos que vieram com ela.',
        porque: 'Os anexos costumam seguir junto — e às vezes esse é o problema.' },
      { id: 'd', text: 'Porque só se pode encaminhar para uma pessoa de cada vez.',
        porque: 'Dá para encaminhar para quantas quiser, o que aumenta o risco.' },
    ]},
    explanation: 'Responder volta para quem escreveu; encaminhar leva a história inteira para gente nova.',
  },
  {
    id: 'AP044-F-Q26', type: 'multiple_choice',
    requisitos: ['AP044-11.6'],
    prompt: 'O que se confere antes de clicar em Enviar?',
    data: { options: [
      { id: 'a', text: 'Os campos, o que vai embaixo do encaminhado e qual arquivo foi anexado.', correct: true },
      { id: 'b', text: 'Se o destinatário está com o computador ligado naquele momento.',
        porque: 'A mensagem espera na caixa dele. Não é preciso que ele esteja online.' },
      { id: 'c', text: 'Se a mensagem tem menos de mil caracteres, que é o limite comum.',
        porque: 'Não há esse limite: o que existe é limite de tamanho para anexo.' },
      { id: 'd', text: 'Se o assunto começa com uma letra maiúscula, senão ela é recusada.',
        porque: 'Nenhum correio recusa por causa disso.' },
    ]},
    explanation: 'Reler antes de enviar é a única correção que existe: o que sai não volta.',
  },
  {
    id: 'AP044-F-Q27', type: 'matching',
    requisitos: ['AP044-13.2', 'AP044-13.3', 'AP044-13.4', 'AP044-13.5'],
    prompt: 'Ligue cada ajuste do sistema ao que ele muda.',
    data: { pairs: [
      { left: 'Abrir com', right: 'Aquele arquivo, só desta vez' },
      { left: 'Definir programa padrão', right: 'Todos os arquivos daquele tipo' },
      { left: 'Definir impressora padrão', right: 'A que já vem escolhida ao imprimir' },
      { left: 'Criar um usuário', right: 'Área de trabalho e arquivos próprios' },
    ]},
    explanation: 'Um vale para a vez; o outro muda a regra da máquina daí em diante.',
  },
  {
    id: 'AP044-F-Q28', type: 'multiple_choice',
    requisitos: ['AP044-13.1'],
    prompt: 'A janela de otimizar unidades mostra "Unidade de estado sólido" na coluna do tipo de mídia. O que isso muda?',
    data: { options: [
      { id: 'a', text: 'Não há prato girando, então desfragmentar não acelera nada ali.', correct: true },
      { id: 'b', text: 'Que aquela unidade não pode ser limpa, só a de disco rígido pode.',
        porque: 'Limpeza de disco vale nos dois tipos: ela apaga temporário, e não reorganiza nada.' },
      { id: 'c', text: 'Que a unidade está com defeito e precisa ser trocada em breve.',
        porque: 'É só o tipo de mídia. Nada ali diz que a unidade tem problema.' },
      { id: 'd', text: 'Que o Windows vai desfragmentar aquela unidade com mais frequência.',
        porque: 'Ele faz o contrário: no SSD o botão passa a se chamar Otimizar.' },
    ]},
    explanation: 'A ferramenta é a mesma; o disco é que responde por si.',
  },
  {
    id: 'AP044-F-Q29', type: 'ordering',
    requisitos: ['AP044-7.9'],
    prompt: 'Ordene os passos de montar um relatório com sumário automático.',
    data: { items: [
      { id: 'a', text: 'Escrever o texto do relatório', order: 1 },
      { id: 'b', text: 'Aplicar estilo de título nos capítulos e nas seções', order: 2 },
      { id: 'c', text: 'Mandar gerar o sumário', order: 3 },
      { id: 'd', text: 'Atualizar o sumário depois de mexer nos títulos', order: 4 },
    ]},
    explanation: 'O sumário é a consequência dos estilos, e não um recurso à parte.',
  },
  {
    id: 'AP044-F-Q30', type: 'multiple_choice',
    requisitos: ['AP044-6.1', 'AP044-10.3'],
    prompt: 'Uma lista de vinte e cinco nomes digitada no editor de texto não é um banco de dados. O que falta nela?',
    data: { options: [
      { id: 'a', text: 'A estrutura: cada informação sempre na mesma coluna.', correct: true },
      { id: 'b', text: 'A quantidade: acima de cinquenta nomes ela passaria a ser.',
        porque: 'Quantidade não muda nada: dez registros bem estruturados já são um banco.' },
      { id: 'c', text: 'A ordem alfabética, que é o que define um banco de dados.',
        porque: 'Ordenar é consequência da estrutura, e não a estrutura.' },
      { id: 'd', text: 'O programa certo: no editor de texto isso é impossível.',
        porque: 'Dá para montar banco de dados numa planilha. O que decide é a estrutura.' },
    ]},
    explanation: 'É a estrutura que permite ordenar, buscar e gerar relatório sem redigitar nada.',
  },
  {
    id: 'AP044-F-Q31', type: 'multiple_choice',
    requisitos: ['AP044-3.1', 'AP044-10.5'],
    prompt: 'O computador do clube não tem o editor de imagens pago, e é preciso tratar uma foto. Qual é o caminho certo?',
    data: { options: [
      { id: 'a', text: 'Usar um programa gratuito da mesma categoria.', correct: true },
      { id: 'b', text: 'Baixar uma cópia ativada num site que ofereça o download.',
        porque: 'É de onde vem boa parte dos vírus: o instalador pirata é o disfarce mais antigo que existe.' },
      { id: 'c', text: 'Esperar até ter acesso a um computador com o programa pago.',
        porque: 'Há programa equivalente disponível agora, e de graça.' },
      { id: 'd', text: 'Tratar a foto no editor de texto, que também abre imagens.',
        porque: 'Ele insere a imagem na página; tratar a foto é outra coisa.' },
    ]},
    explanation: 'Quem conhece a categoria acha o equivalente; quem só conhece a marca acha que não dá.',
  },
  {
    id: 'AP044-F-Q32', type: 'multiple_choice',
    requisitos: ['AP044-9.2', 'AP044-9.3'],
    prompt: 'Numa apresentação de vinte slides, os títulos foram desenhados à mão em caixas de texto. O que se percebe ao apresentar?',
    data: { options: [
      { id: 'a', text: 'O título pula de lugar a cada troca de slide.', correct: true },
      { id: 'b', text: 'O programa recusa a exibição em tela cheia até que se use um layout.',
        porque: 'Ele apresenta normalmente, e nada denuncia o problema na tela de edição.' },
      { id: 'c', text: 'Os títulos somem quando o arquivo é aberto em outro computador.',
        porque: 'Caixa de texto é conteúdo do slide e viaja com ele.' },
      { id: 'd', text: 'Nada muda: a diferença entre os dois caminhos é só de trabalho.',
        porque: 'A diferença aparece na sequência — cada slide parece certo, e o conjunto não fica.' },
    ]},
    explanation: 'É um defeito invisível de dentro: só existe quando os slides passam em sequência.',
  },
  /*
    As oito de baixo não trazem matéria nova: elas dão ao sorteio **onde
    escolher**.

    Era o defeito que a AP043 já teve — o conjunto que cobre consumia quase
    todas as vagas, e as poucas sobras eram os únicos lugares onde duas
    tentativas podiam diferir. Na prática, quem refizesse a prova reencontrava
    quase a mesma. Com dois caminhos para cada requisito que só tinha um, o
    sorteio passa a escolher de verdade.
  */
  {
    id: 'AP044-F-Q33', type: 'multiple_choice',
    requisitos: ['AP044-5.1'],
    prompt: 'Dois sites explicam o mesmo assunto e discordam entre si. O que fazer antes de usar um deles no trabalho?',
    data: { options: [
      { id: 'a', text: 'Procurar uma terceira fonte que confirme uma das duas.', correct: true },
      { id: 'b', text: 'Ficar com o que apareceu primeiro na busca.',
        porque: 'A posição fala de popularidade e de anúncio, e não de quem está certo.' },
      { id: 'c', text: 'Ficar com o que tem o texto mais longo sobre o assunto.',
        porque: 'Tamanho não é sinal de acerto — e às vezes é sinal de enrolação.' },
      { id: 'd', text: 'Escrever os dois no trabalho, sem dizer qual é qual.',
        porque: 'Entregar informação contraditória sem avisar deixa o problema para quem lê.' },
    ]},
    explanation: 'Duas fontes que discordam pedem uma terceira, e não uma escolha por aparência.',
  },
  {
    id: 'AP044-F-Q34', type: 'multiple_choice',
    requisitos: ['AP044-7.2', 'AP044-7.3'],
    prompt: 'Você quer que o trecho copiado do site fique com a letra do seu documento. Qual opção de colagem usar?',
    data: { options: [
      { id: 'a', text: 'Manter somente o texto.', correct: true },
      { id: 'b', text: 'Manter a formatação original.',
        porque: 'É a que traz a letra, o tamanho e a cor do site — o contrário do pedido.' },
      { id: 'c', text: 'Colar como imagem, para o texto não mudar de forma.',
        porque: 'Vira figura: não dá para editar, corrigir nem buscar dentro dele.' },
      { id: 'd', text: 'Colar e depois apagar o fundo colorido à mão.',
        porque: 'Resolve o fundo e deixa a fonte e o tamanho errados — e é trabalho repetido.' },
    ]},
    explanation: 'As duas opções estão no mesmo menu, e a diferença é de onde vem a aparência.',
  },
  {
    id: 'AP044-F-Q35', type: 'true_false',
    requisitos: ['AP044-7.6'],
    prompt: 'O botão de alternar maiúsculas e minúsculas muda o texto guardado, e não apenas a aparência dele.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', correct: true },
      { id: 'b', text: 'Falso', porque: 'É verdadeiro: o texto passa a estar escrito assim no arquivo — por isso ele conserta o Caps Lock sem redigitar nada.' },
    ]},
    explanation: 'Ele reescreve, e é isso que o separa de um efeito de aparência.',
  },
  {
    id: 'AP044-F-Q36', type: 'multiple_choice',
    requisitos: ['AP044-8.1', 'AP044-8.2'],
    prompt: 'Você filtrou a planilha e mandou o arquivo por e-mail. Quem recebeu diz que há cento e vinte linhas. Como isso é possível?',
    data: { options: [
      { id: 'a', text: 'O filtro esconde, e não apaga: elas foram junto.', correct: true },
      { id: 'b', text: 'O e-mail desfez o filtro ao anexar a planilha.',
        porque: 'O anexo vai como está. O filtro nem precisa ser desfeito para as linhas existirem.' },
      { id: 'c', text: 'A pessoa abriu uma versão antiga do arquivo.',
        porque: 'Mesmo na versão nova as linhas estão lá — escondidas, e não removidas.' },
      { id: 'd', text: 'O congelamento de painéis restaurou as linhas escondidas.',
        porque: 'Congelar é coisa de tela e não mexe em filtro nenhum.' },
    ]},
    explanation: 'Para mandar só uma parte, copia-se o que está à vista para outra planilha.',
  },
  {
    id: 'AP044-F-Q37', type: 'multiple_choice',
    requisitos: ['AP044-8.3'],
    prompt: 'Por que uma pizza com quinze fatias é um gráfico ruim?',
    data: { options: [
      { id: 'a', text: 'Porque não se distingue o tamanho de uma fatia para a outra.', correct: true },
      { id: 'b', text: 'Porque o programa não desenha mais de dez fatias por vez.',
        porque: 'Ele desenha quantas houver. O limite é do olho de quem lê.' },
      { id: 'c', text: 'Porque pizza só vale quando os valores somam exatamente cem.',
        porque: 'O programa calcula a proporção sozinho, qualquer que seja o total.' },
      { id: 'd', text: 'Porque quinze cores deixam o arquivo pesado demais.',
        porque: 'Peso não tem nada a ver: o problema é a leitura ficar impossível.' },
    ]},
    explanation: 'Pizza serve para poucas partes. Com quinze, colunas mostram melhor.',
  },
  {
    id: 'AP044-F-Q38', type: 'multiple_choice',
    requisitos: ['AP044-9.7', 'AP044-9.1'],
    prompt: 'Para que serve levar também o PDF no dia da apresentação?',
    data: { options: [
      { id: 'a', text: 'Para deixar com quem pediu, já que ele abre em qualquer aparelho.', correct: true },
      { id: 'b', text: 'Para apresentar, caso o computador não tenha o programa.',
        porque: 'No PDF o vídeo não toca e a transição não acontece: dá para mostrar, não para apresentar.' },
      { id: 'c', text: 'Para que o modelo escolhido continue valendo em outra máquina.',
        porque: 'O modelo já viaja dentro do arquivo da apresentação.' },
      { id: 'd', text: 'Para poder editar os slides num computador sem o programa.',
        porque: 'PDF é justamente o formato que não se edita com facilidade.' },
    ]},
    explanation: 'A apresentação é para apresentar; o PDF é para entregar.',
  },
  {
    id: 'AP044-F-Q39', type: 'multiple_choice',
    requisitos: ['AP044-11.6', 'AP044-11.4'],
    prompt: 'Você percebeu, um minuto depois de enviar, que anexou o arquivo errado. O que dá para fazer?',
    data: { options: [
      { id: 'a', text: 'Enviar outra mensagem avisando e com o arquivo certo.', correct: true },
      { id: 'b', text: 'Apagar a mensagem em Enviados, e ela some da caixa de quem recebeu.',
        porque: 'Apagar a sua cópia não alcança a cópia que já chegou do outro lado.' },
      { id: 'c', text: 'Trocar o anexo na mensagem já enviada, pela pasta de Enviados.',
        porque: 'A mensagem enviada não se edita: ela já saiu do seu computador.' },
      { id: 'd', text: 'Esperar: mensagens com anexo errado voltam sozinhas em 24 horas.',
        porque: 'Nada disso acontece. O que volta é mensagem que não pôde ser entregue.' },
    ]},
    explanation: 'O que sai não volta. Reler antes de enviar é a única correção que existe.',
  },
  {
    id: 'AP044-F-Q40', type: 'multiple_choice',
    requisitos: ['AP044-13.1'],
    prompt: 'A limpeza de disco liberou 12 GB. O que foi apagado?',
    data: { options: [
      { id: 'a', text: 'Arquivos temporários, lixeira e restos de atualização.', correct: true },
      { id: 'b', text: 'Os programas que não eram abertos havia mais de um ano.',
        porque: 'Ela não desinstala nada: programa sai pela desinstalação, e só se você mandar.' },
      { id: 'c', text: 'Os arquivos pessoais mais antigos das pastas do usuário.',
        porque: 'Documento e foto seus não são tocados — seria o que ninguém quer.' },
      { id: 'd', text: 'As partes duplicadas de arquivos espalhados pelo disco.',
        porque: 'Isso descreve a desfragmentação, que reorganiza e não apaga.' },
    ]},
    explanation: 'Limpeza devolve espaço tirando o que o computador guardou e não precisa mais.',
  },
];

/*
  A prova da AP045.

  A trilha mais curta da família Computação — dez requisitos, uma página no
  documento oficial — e a prova segue o tamanho dela: sem margem declarada em
  O requisito 1 é pelo bloqueio da trilha, e fica de fora. O requisito 2 (o
  relatório) é de prática, e por isso também fica de fora da obrigação de
  cobertura — mas ganha uma questão aqui mesmo assim, pela mesma razão da
  AP041-1.1: entender as quatro áreas ajuda a escrever sobre elas.

  Vinte e duas questões, dezessete requisitos com matéria — nenhuma questão
  aqui mede mais de um requisito por vez, ao contrário das provas mais
  antigas, então o piso de cobertura fica perto do total: dezoito. Sorteiam-se
  dezenove, o mínimo que a margem de três (a regra do x+3) permite acima
  desse piso.
*/
const rawAp045Final: Question[] = [
  {
    id: 'AP045-F-Q1', type: 'multiple_choice',
    requisitos: ['AP045-2.1'],
    prompt: 'O relatório do requisito 2 pede a evolução da computação em quatro áreas. Quais são elas?',
    data: { options: [
      { id: 'a', text: 'Inteligência artificial, mundo virtual, internet e intranets.', correct: true },
      { id: 'b', text: 'Hardware, software, sistema operacional e driver.',
        porque: 'Esses quatro termos são de Computação 1, não das quatro áreas que este relatório pede.' },
      { id: 'c', text: 'Impressoras, periféricos, sistemas operacionais e redes sociais.',
        porque: 'Impressoras e periféricos são de outros requisitos desta trilha, mas não são as quatro áreas do relatório.' },
      { id: 'd', text: 'Usuário, programador, analista de sistemas e help desk.',
        porque: 'Esses são os quatro papéis do requisito 3, não as quatro áreas de evolução da computação do requisito 2.' },
    ]},
    explanation: 'As quatro áreas do relatório são inteligência artificial, mundo virtual, internet e intranets.',
  },
  {
    id: 'AP045-F-Q2', type: 'multiple_choice',
    requisitos: ['AP045-3.1'],
    prompt: 'O que define um usuário de um sistema?',
    data: { options: [
      { id: 'a', text: 'Opera o sistema sem precisar saber como ele foi construído por dentro.', correct: true },
      { id: 'b', text: 'Escreve o código que faz o sistema funcionar.',
        porque: 'Isso é o programador. O usuário opera o que já está pronto.' },
      { id: 'c', text: 'Planeja a solução antes de qualquer código ser escrito.',
        porque: 'Isso é o analista de sistemas, que trabalha antes de o sistema existir.' },
      { id: 'd', text: 'Atende quem liga com um problema técnico no sistema.',
        porque: 'Isso é o help desk. O usuário é quem usa o sistema no dia a dia.' },
    ]},
    explanation: 'Usar sem precisar entender o código por dentro é o que caracteriza o usuário.',
  },
  {
    id: 'AP045-F-Q3', type: 'multiple_choice',
    requisitos: ['AP045-3.2'],
    prompt: 'Qual é o trabalho do programador?',
    data: { options: [
      { id: 'a', text: 'Escrever o código que faz um sistema funcionar.', correct: true },
      { id: 'b', text: 'Planejar como o sistema deve funcionar, antes de o código existir.',
        porque: 'Planejar antes de codificar é o trabalho do analista de sistemas.' },
      { id: 'c', text: 'Usar o sistema já pronto, sem escrever nenhuma linha de código.',
        porque: 'Usar sem escrever código é o papel do usuário, e não do programador.' },
      { id: 'd', text: 'Atender chamados de suporte técnico de quem usa o sistema.',
        porque: 'Atender chamados é o trabalho do help desk.' },
    ]},
    explanation: 'O programador constrói, em código, o que o usuário depois vai usar.',
  },
  {
    id: 'AP045-F-Q4', type: 'multiple_choice',
    requisitos: ['AP045-3.3'],
    prompt: 'Antes de um programador escrever a primeira linha de código de um sistema novo, de quem costuma ser o trabalho de entender o problema e desenhar a solução?',
    data: { options: [
      { id: 'a', text: 'Do analista de sistemas.', correct: true },
      { id: 'b', text: 'Do usuário, que só entra depois que o sistema fica pronto.',
        porque: 'O usuário opera o sistema depois de pronto; ele não desenha a solução antes de o código existir.' },
      { id: 'c', text: 'Do help desk, que atua quando algo já dá errado.',
        porque: 'O help desk resolve problema de sistema já em funcionamento, não planeja o que ainda vai ser construído.' },
      { id: 'd', text: 'Do hacker, que testa a segurança do sistema depois de pronto.',
        porque: 'Testar segurança acontece depois que o sistema existe; o planejamento inicial não é papel do hacker.' },
    ]},
    explanation: 'Entender o problema e desenhar a solução antes de programar é o trabalho do analista de sistemas.',
  },
  {
    id: 'AP045-F-Q5', type: 'true_false',
    requisitos: ['AP045-3.4'],
    prompt: 'Help desk é o serviço que ajuda quem tem um problema técnico, como uma senha que não funciona ou uma impressora que não liga.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', correct: true },
      { id: 'b', text: 'Falso', porque: 'É verdadeiro: help desk é justamente o serviço de suporte para esse tipo de problema.' },
    ]},
    explanation: 'Quem já ligou para o suporte de um aplicativo já falou com um help desk.',
  },
  {
    id: 'AP045-F-Q6', type: 'multiple_choice',
    requisitos: ['AP045-3.5'],
    prompt: 'Qual é o sentido original da palavra "hacker"?',
    data: { options: [
      { id: 'a', text: 'Quem entende tão profundamente um sistema que encontra usos para ele que ninguém previu.', correct: true },
      { id: 'b', text: 'Quem invade sistemas sem autorização, sempre com intenção de prejudicar.',
        porque: 'Essa descrição é mais próxima de "cracker". O hacker, no sentido original, pode usar o conhecimento para o bem.' },
      { id: 'c', text: 'Quem trabalha atendendo chamados de suporte técnico.',
        porque: 'Isso descreve o help desk, um papel diferente do hacker.' },
      { id: 'd', text: 'Quem projeta a interface visual de um site ou aplicativo.',
        porque: 'Projetar interface é um trabalho de design, sem relação com o sentido original de "hacker".' },
    ]},
    explanation: 'O termo é sobre conhecimento profundo, e não sobre crime — daí os termos "hacker ético" e "cracker".',
  },
  {
    id: 'AP045-F-Q7', type: 'multiple_choice',
    requisitos: ['AP045-3.6'],
    prompt: 'O que é um hiperlink?',
    data: { options: [
      { id: 'a', text: 'Um texto ou imagem clicável que leva a outra página ou a outro trecho de conteúdo.', correct: true },
      { id: 'b', text: 'O nome técnico do cabo que conecta o computador à internet.',
        porque: 'Isso descreve um cabo de rede, e não o que liga uma página a outra dentro do conteúdo.' },
      { id: 'c', text: 'O programa usado para abrir páginas da internet.',
        porque: 'Isso é o navegador. O hiperlink existe dentro de uma página; o navegador segue quando alguém clica nele.' },
      { id: 'd', text: 'A senha que protege o acesso a uma página restrita.',
        porque: 'Isso descreve autenticação, sem relação com o que é um hiperlink.' },
    ]},
    explanation: 'É o hiperlink que costura páginas separadas numa rede, dando à internet sua forma de teia.',
  },
  {
    id: 'AP045-F-Q8', type: 'true_false',
    requisitos: ['AP045-3.7'],
    prompt: '"Internet" e "World Wide Web" (WWW) significam exatamente a mesma coisa.',
    data: { options: [
      { id: 'a', text: 'Falso', correct: true },
      { id: 'b', text: 'Verdadeiro', porque: 'São coisas diferentes: a internet é a rede de computadores; a Web é um dos serviços que rodam sobre ela, como o e-mail é outro.' },
    ]},
    explanation: 'E-mail e Web usam a mesma internet, mas são serviços diferentes — sinal de que não são sinônimos.',
  },
  {
    id: 'AP045-F-Q9', type: 'multiple_choice',
    requisitos: ['AP045-4.1'],
    prompt: 'Por que a impressora matricial ainda é usada para notas fiscais e boletos com segunda via em papel-carbono?',
    data: { options: [
      { id: 'a', text: 'Porque ela bate fisicamente no papel, o que atravessa o papel-carbono e gera várias vias de uma vez.', correct: true },
      { id: 'b', text: 'Porque ela é a que imprime com a melhor qualidade de cor entre as quatro.',
        porque: 'A matricial imprime só em preto ou na cor da fita; qualidade de cor é o forte da jato de tinta.' },
      { id: 'c', text: 'Porque ela é a mais silenciosa entre as quatro impressoras.',
        porque: 'É o oposto: a matricial é a mais barulhenta, por bater a agulha contra a fita.' },
      { id: 'd', text: 'Porque ela imprime em folhas do tamanho de uma planta baixa.',
        porque: 'Imprimir em tamanho grande é o forte da plotter, não da matricial.' },
    ]},
    explanation: 'É o impacto físico da agulha que atravessa o papel-carbono, permitindo várias cópias numa só impressão.',
  },
  {
    id: 'AP045-F-Q10', type: 'multiple_choice',
    requisitos: ['AP045-4.2'],
    prompt: 'Por que um escritório que imprime centenas de páginas de texto por dia costuma preferir a impressora laser?',
    data: { options: [
      { id: 'a', text: 'Porque ela é mais rápida e tem custo mais baixo por página em grande volume.', correct: true },
      { id: 'b', text: 'Porque é a única das quatro capaz de imprimir mais de uma folha por vez.',
        porque: 'Todas as quatro impressoras imprimem folha por folha; a vantagem da laser é velocidade e custo por página.' },
      { id: 'c', text: 'Porque é a mais barata de comprar entre as quatro impressoras.',
        porque: 'A laser costuma ser mais cara de comprar do que a jato de tinta — a vantagem dela aparece no volume, não no preço inicial.' },
      { id: 'd', text: 'Porque ela imprime em papel-carbono, gerando cópias automáticas.',
        porque: 'Imprimir em papel-carbono é o diferencial da impressora matricial, não da laser.' },
    ]},
    explanation: 'Velocidade e custo por página em grande volume são o forte da impressora laser.',
  },
  {
    id: 'AP045-F-Q11', type: 'multiple_choice',
    requisitos: ['AP045-4.3'],
    prompt: 'Um escritório de arquitetura precisa imprimir a planta de uma casa em tamanho grande. Qual impressora resolve isso?',
    data: { options: [
      { id: 'a', text: 'A plotter.', correct: true },
      { id: 'b', text: 'A matricial.',
        porque: 'A matricial se destaca por bater no papel-carbono, sem relação com imprimir em tamanho grande.' },
      { id: 'c', text: 'A jato de tinta comum de casa.',
        porque: 'Uma jato de tinta comum imprime folhas do tamanho de A4, não do tamanho de uma planta baixa.' },
      { id: 'd', text: 'A laser comum de escritório.',
        porque: 'A vantagem da laser é velocidade em texto, e ela também imprime em folhas do tamanho de A4.' },
    ]},
    explanation: 'A plotter é definida pelo tamanho grande do papel que consegue imprimir de uma vez.',
  },
  {
    id: 'AP045-F-Q12', type: 'multiple_choice',
    requisitos: ['AP045-4.4'],
    prompt: 'Por que a impressora jato de tinta costuma ser a escolha mais comum para imprimir fotos em casa?',
    data: { options: [
      { id: 'a', text: 'Porque a tinta líquida que ela usa reproduz cores e gradientes com boa qualidade.', correct: true },
      { id: 'b', text: 'Porque ela é a mais barulhenta e por isso imprime mais rápido que as outras três.',
        porque: 'A impressora mais barulhenta é a matricial, e o barulho não tem relação com qualidade de foto.' },
      { id: 'c', text: 'Porque ela é a única capaz de imprimir mais de uma cor de uma vez.',
        porque: 'A laser também imprime em cores; a diferença está na qualidade da reprodução de cor, não em imprimir cor ou não.' },
      { id: 'd', text: 'Porque ela imprime em tamanho grande, como cartazes e banners.',
        porque: 'Imprimir em tamanho grande é o forte da plotter, e não da jato de tinta comum de casa.' },
    ]},
    explanation: 'A tinta líquida da jato de tinta é reconhecida pela qualidade de cor, especialmente em foto.',
  },
  {
    id: 'AP045-F-Q13', type: 'ordering',
    requisitos: ['AP045-5.1'],
    prompt: 'Ordene os passos do caminho de uma tecla apertada até a letra aparecer na tela.',
    data: { items: [
      { id: 'a', text: 'O teclado converte o toque da tecla num código binário', order: 1 },
      { id: 'b', text: 'O código viaja até a CPU, que o interpreta', order: 2 },
      { id: 'c', text: 'A CPU manda a instrução para a placa de vídeo', order: 3 },
      { id: 'd', text: 'O monitor acende os pixels certos para mostrar a letra', order: 4 },
    ]},
    explanation: 'Entrada, processamento e saída — com código binário passando por cada etapa.',
  },
  {
    id: 'AP045-F-Q14', type: 'multiple_choice',
    requisitos: ['AP045-5.1'],
    prompt: 'Por que o computador representa a informação em código binário, com apenas 1 e 0?',
    data: { options: [
      { id: 'a', text: 'Porque um circuito eletrônico distingue com facilidade só dois estados: tem corrente, ou não tem.', correct: true },
      { id: 'b', text: 'Porque o teclado só consegue enviar um número de cada vez para a CPU.',
        porque: 'Não é sobre quantos números o teclado envia — é sobre como o circuito elétrico representa informação de forma confiável.' },
      { id: 'c', text: 'Porque a memória RAM só entende números pares.',
        porque: 'A memória RAM não distingue números pares de ímpares — a escolha do binário vem da natureza do circuito elétrico.' },
      { id: 'd', text: 'Porque o monitor só consegue acender pixels em dois tons de cor.',
        porque: 'Monitores modernos acendem muitas cores; a razão do binário está no circuito, não na tela.' },
    ]},
    explanation: 'Distinguir "tem corrente" de "não tem corrente" é mais confiável do que distinguir vários níveis de voltagem.',
  },
  {
    id: 'AP045-F-Q15', type: 'multiple_choice',
    requisitos: ['AP045-6.1'],
    prompt: 'Por que guardar o ano com apenas dois dígitos criava um problema na virada para o ano 2000?',
    data: { options: [
      { id: 'a', text: 'Porque "00" podia ser confundido com 1900 em vez de 2000, bagunçando cálculos que dependiam de data.', correct: true },
      { id: 'b', text: 'Porque os computadores da época não conseguiam ligar depois do ano 2000.',
        porque: 'O problema não era ligar o computador: era o cálculo de datas dar resultado errado dentro dos programas.' },
      { id: 'c', text: 'Porque a internet ainda não existia e os sistemas não sabiam a data certa.',
        porque: 'O problema era interno ao próprio sistema — como ele guardava e calculava a data —, e não dependia da internet.' },
      { id: 'd', text: 'Porque dois dígitos ocupavam mais espaço de memória do que quatro dígitos.',
        porque: 'É o contrário: dois dígitos ocupavam menos espaço — foi por isso que a prática surgiu.' },
    ]},
    explanation: '"00" menos "87" dá um número negativo, e um sistema podia entender "00" como 1900, quebrando cálculos de data.',
  },
  {
    id: 'AP045-F-Q16', type: 'true_false',
    requisitos: ['AP045-6.1'],
    prompt: 'Os desastres graves previstos para o bug do milênio não aconteceram porque o problema nunca foi real, e sim um boato.',
    data: { options: [
      { id: 'a', text: 'Falso', correct: true },
      { id: 'b', text: 'Verdadeiro', porque: 'É falso: o problema era real, e os desastres não aconteceram porque bilhões de dólares foram gastos corrigindo sistemas antes da virada do ano.' },
    ]},
    explanation: 'O resultado — nada de grave acontecer — foi fruto de anos de trabalho de correção, e não de o problema ser falso.',
  },
  {
    id: 'AP045-F-Q17', type: 'multiple_choice',
    requisitos: ['AP045-7.1'],
    prompt: 'Qual é a diferença entre update e upgrade?',
    data: { options: [
      { id: 'a', text: 'Update deixa em dia o que você já tem; upgrade troca por algo diferente e superior.', correct: true },
      { id: 'b', text: 'Update é sempre pago; upgrade é sempre gratuito.',
        porque: 'O preço não define os termos: um update também pode ser pago, e um upgrade às vezes é gratuito.' },
      { id: 'c', text: 'Update é sobre hardware; upgrade é sobre software.',
        porque: 'É o contrário do que costuma acontecer: update mexe no software existente, e upgrade pode incluir troca de hardware.' },
      { id: 'd', text: 'Update e upgrade são exatamente a mesma coisa, com nomes diferentes.',
        porque: 'São conceitos diferentes: um deixa em dia o que já existe, o outro troca por algo superior.' },
    ]},
    explanation: 'Update é a mesma coisa numa versão mais nova; upgrade é trocar por algo diferente e mais capaz.',
  },
  {
    id: 'AP045-F-Q18', type: 'scenario',
    requisitos: ['AP045-7.1'],
    prompt: 'Um desbravador troca a memória RAM do computador por uma maior, para rodar programas mais pesados. Como chamar essa troca?',
    data: { scenarios: [
      { id: 'a', text: 'Upgrade, porque ele trocou uma peça por outra diferente e superior.', correct: true },
      { id: 'b', text: 'Update, porque o computador continua sendo usado para o mesmo tipo de tarefa.',
        porque: 'Update seria baixar uma versão mais nova de um programa que ele já tem — aqui houve troca física de peça.' },
      { id: 'c', text: 'Download, porque ele instalou algo novo no computador.',
        porque: 'Download é baixar um arquivo pela internet; trocar uma peça física não é download.' },
      { id: 'd', text: 'Backup, porque ele guardou uma cópia dos arquivos antes de trocar a peça.',
        porque: 'Guardar cópia de arquivos é backup, mas a troca da peça em si é o upgrade.' },
    ]},
    explanation: 'Trocar por uma peça diferente e mais capaz é a marca do upgrade.',
  },
  {
    id: 'AP045-F-Q19', type: 'multiple_choice',
    requisitos: ['AP045-8.1'],
    prompt: 'Qual é uma diferença marcante entre o Linux e os sistemas Windows e macOS?',
    data: { options: [
      { id: 'a', text: 'O Linux é gratuito e de código aberto, e existe em várias distribuições diferentes, como Ubuntu e Fedora.', correct: true },
      { id: 'b', text: 'O Linux é o único dos três que tem interface gráfica com janelas e ícones.',
        porque: 'Os três têm interface gráfica — isso não é exclusividade do Linux.' },
      { id: 'c', text: 'O Linux só roda oficialmente em computadores fabricados pela própria empresa que o criou.',
        porque: 'Essa característica descreve o macOS, exclusivo do hardware da Apple, e não o Linux.' },
      { id: 'd', text: 'O Linux não pode ser usado em computadores pessoais, só em servidores.',
        porque: 'Existem distribuições de Linux feitas justamente para uso pessoal, como o Ubuntu Desktop.' },
    ]},
    explanation: 'Ser gratuito, de código aberto e existir em várias distribuições é a marca mais distintiva do Linux.',
  },
  {
    id: 'AP045-F-Q20', type: 'multiple_choice',
    requisitos: ['AP045-9.1'],
    prompt: 'O que é catfishing?',
    data: { options: [
      { id: 'a', text: 'A criação de um perfil falso, com fotos e informações que não são reais, para enganar quem conversa com ele.', correct: true },
      { id: 'b', text: 'Um programa que rouba a senha de contas de redes sociais sem a pessoa perceber.',
        porque: 'Isso descreve outro tipo de ataque, ligado a roubo de senha, e não uma identidade falsa numa conversa.' },
      { id: 'c', text: 'Um vírus que se espalha por mensagens de aplicativos de conversa.',
        porque: 'Catfishing não é um programa nem um vírus — é o uso de uma identidade falsa por uma pessoa.' },
      { id: 'd', text: 'O nome dado a qualquer perfil que usa apelido em vez do nome real.',
        porque: 'Usar apelido não é, por si só, catfishing — o que caracteriza é fingir ser outra pessoa, com fotos e histórias falsas.' },
    ]},
    explanation: 'O nome vem de um documentário sobre esse tipo de engano, e passou a nomear a prática inteira.',
  },
  {
    id: 'AP045-F-Q21', type: 'scenario',
    requisitos: ['AP045-9.1'],
    prompt: 'Uma pessoa que você conhece só pela internet, há poucas semanas, pede que você envie dinheiro para uma emergência. O que fazer?',
    data: { scenarios: [
      { id: 'a', text: 'Não enviar dinheiro, e conversar com alguém de confiança sobre a situação antes de decidir.', correct: true },
      { id: 'b', text: 'Enviar o dinheiro rapidamente, já que uma emergência não pode esperar.',
        porque: 'Esse tipo de urgência costuma preceder um golpe — nunca enviar dinheiro a quem só se conhece pela internet é a orientação de segurança.' },
      { id: 'c', text: 'Pedir a senha da rede social da pessoa para confirmar que ela é real.',
        porque: 'Pedir senha não confirma identidade nenhuma, e ensina a pedir informação sensível, o oposto de se proteger.' },
      { id: 'd', text: 'Ignorar totalmente a mensagem e nunca mais falar com a pessoa, sem checar nada.',
        porque: 'Não é preciso cortar contato sem investigar: dá para pedir uma chamada de vídeo antes de decidir qualquer coisa.' },
    ]},
    explanation: 'Pedido de dinheiro somado a urgência é um padrão clássico de golpe — pausar e buscar uma segunda opinião é a defesa mais simples.',
  },
  {
    id: 'AP045-F-Q22', type: 'multiple_choice',
    requisitos: ['AP045-10.1'],
    prompt: 'Por que tentar ensinar todos os requisitos de Computação 1 e 2 numa única aula costuma dar errado?',
    data: { options: [
      { id: 'a', text: 'Porque quantidade demais numa aula só é a forma mais comum de o grupo não reter nada.', correct: true },
      { id: 'b', text: 'Porque o documento oficial proíbe explicitamente ensinar mais de um requisito por vez.',
        porque: 'Não há essa proibição — o problema é pedagógico: cobrir tudo de uma vez costuma fazer nada ficar.' },
      { id: 'c', text: 'Porque só quem tem a especialidade de Computação 5 pode ensinar mais de um requisito.',
        porque: 'Não existe essa exigência formal — qualquer desbravador que domine a matéria pode ensiná-la.' },
      { id: 'd', text: 'Porque cada requisito de Computação 1 e 2 exige uma sala de aula diferente.',
        porque: 'Não há essa exigência de espaço físico — a questão é de foco pedagógico, não de sala.' },
    ]},
    explanation: 'Escolher dois ou três pontos e aprofundar neles costuma render mais aprendizado do que cobrir tudo superficialmente.',
  },
];

/*
  A prova da AP063.

  O requisito 1 são dez definições, e cada uma tem a sua questão; o 2 pede a
  função de duas ferramentas, e a prova cobra a decisão por trás da
  apresentação: qual ferramenta entra em que momento do trabalho. O 3 é a
  página escrita no Bloco de Notas, e quem mede o gesto é o laboratório — a
  prova mede o que governa cada parte dela: onde o title aparece, o que vai no
  rodapé, que campo pede que tipo, e por que o arquivo salvo com .txt abre
  como texto.

  Vinte e duas questões. As cinco partes da página cabem numa questão de
  ligar, e os quatro campos do formulário numa de cenário, então o piso de
  cobertura fica em quinze. Sorteiam-se dezoito, a margem de três abaixo do
  total.
*/
const rawAp063Final: Question[] = [
  {
    id: 'AP063-F-Q1', type: 'multiple_choice',
    requisitos: ['AP063-1.10'],
    prompt: 'Qual frase descreve a World Wide Web, e não a internet?',
    data: { options: [
      { id: 'a', text: 'As páginas ligadas por links, abertas no navegador.', correct: true },
      { id: 'b', text: 'A rede de cabos, fibras e antenas que liga os computadores.',
        porque: 'Isso é a internet, a estrada. A web é um dos serviços que andam por ela.' },
      { id: 'c', text: 'O programa que mostra as páginas na tela do computador.',
        porque: 'Esse é o navegador. Ele abre a web, mas não é a web.' },
      { id: 'd', text: 'O aplicativo de correio que recebe as mensagens do clube.',
        porque: 'O e-mail anda pela internet e não faz parte da web, que são as páginas.' },
    ]},
    explanation: 'A internet é a rede; a web é o conjunto de páginas que corre em cima dela.',
  },
  {
    id: 'AP063-F-Q2', type: 'true_false',
    requisitos: ['AP063-1.10'],
    prompt: 'Um site só funciona se o endereço dele começar com "www.".',
    data: { options: [
      { id: 'a', text: 'Falso', correct: true },
      { id: 'b', text: 'Verdadeiro', porque: 'O "www." vem do nome World Wide Web e é um costume: muito site funciona sem ele.' },
    ]},
    explanation: 'W3 e WWW são apelidos da World Wide Web, e o "www." no endereço é tradição, não regra.',
  },
  {
    id: 'AP063-F-Q3', type: 'multiple_choice',
    requisitos: ['AP063-1.9'],
    prompt: 'O que é um link?',
    data: { options: [
      { id: 'a', text: 'Um texto ou imagem que leva a outro lugar no clique.', correct: true },
      { id: 'b', text: 'O nome da página que aparece escrito na aba do navegador.',
        porque: 'Esse é o title da página, e não leva a lugar nenhum.' },
      { id: 'c', text: 'O arquivo que guarda a página no computador de quem visita.',
        porque: 'O link não guarda a página: ele aponta para um endereço.' },
      { id: 'd', text: 'A senha que libera uma página fechada para os membros.',
        porque: 'Link não tem nada de senha: qualquer um que clica é levado ao endereço.' },
    ]},
    explanation: 'O link é o fio da teia: um pedaço da página que leva a outra página, a outro site ou a um arquivo.',
  },
  {
    id: 'AP063-F-Q4', type: 'scenario',
    requisitos: ['AP063-1.9'],
    prompt: 'No site do clube, alguém clica no link da ficha do campori do ano passado e cai numa página de erro. O que aconteceu?',
    data: { scenarios: [
      { id: 'a', text: 'O link está quebrado: o endereço que ele guarda não existe mais.', correct: true },
      { id: 'b', text: 'O navegador da pessoa não sabe abrir arquivos em PDF.',
        porque: 'Se o navegador não abrisse PDF, ele baixaria o arquivo; a página de erro diz que o endereço não foi achado.' },
      { id: 'c', text: 'A página do clube é dinâmica, e o link só vale para quem fez login.',
        porque: 'Ser dinâmica não quebra link. O erro vem de um endereço que deixou de existir.' },
      { id: 'd', text: 'O link foi escrito sem o "www." no começo do endereço.',
        porque: 'O "www." é costume, e não regra: tirar ele não leva a uma página de erro.' },
    ]},
    explanation: 'Link quebrado é o fio que leva a lugar nenhum, e quem cuida do site confere os links de tempos em tempos.',
  },
  {
    id: 'AP063-F-Q5', type: 'multiple_choice',
    requisitos: ['AP063-1.7'],
    prompt: 'O que define uma página estática?',
    data: { options: [
      { id: 'a', text: 'O arquivo que chega é o mesmo para todo visitante.', correct: true },
      { id: 'b', text: 'Ela não tem imagem, animação nem botão nenhum.',
        porque: 'Estática não quer dizer parada: ela pode ter imagem e animação, e o que a define é o arquivo ser sempre o mesmo.' },
      { id: 'c', text: 'Ela só pode ser aberta no computador de quem a escreveu.',
        porque: 'A página estática fica num servidor e qualquer um a abre; o que não muda é o conteúdo do arquivo.' },
      { id: 'd', text: 'Ela é montada por um programa a cada visita.',
        porque: 'Essa é a página dinâmica. A estática foi escrita antes e espera pronta no servidor.' },
    ]},
    explanation: 'O que está numa página estática só muda quando alguém edita o arquivo e salva de novo.',
  },
  {
    id: 'AP063-F-Q6', type: 'scenario',
    requisitos: ['AP063-1.8'],
    prompt: 'Qual destas páginas do clube precisa ser dinâmica?',
    data: { scenarios: [
      { id: 'a', text: 'A lista de inscritos, que cresce a cada inscrição.', correct: true },
      { id: 'b', text: 'A história do clube, desde a fundação até hoje.',
        porque: 'A história muda pouco, e um arquivo escrito uma vez dá conta dela.' },
      { id: 'c', text: 'O endereço da sede e o horário das reuniões.',
        porque: 'É o mesmo para todo mundo e muda raramente: cabe numa página estática.' },
      { id: 'd', text: 'A foto da diretoria, com o nome e o cargo de cada um.',
        porque: 'A foto é a mesma para quem abrir; muda só quando alguém troca o arquivo.' },
    ]},
    explanation: 'Quando o conteúdo muda a cada visita ou depende de quem pede, a página precisa ser montada na hora.',
  },
  {
    id: 'AP063-F-Q7', type: 'true_false',
    requisitos: ['AP063-1.8'],
    prompt: 'Duas pessoas que abrem ao mesmo tempo o mesmo endereço de uma página dinâmica podem receber páginas diferentes.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', correct: true },
      { id: 'b', text: 'Falso', porque: 'É verdadeiro: a página dinâmica é montada para cada pedido, como o painel que mostra o nome e o progresso de quem entrou.' },
    ]},
    explanation: 'É esse o teste que separa as duas: o mesmo arquivo para todo mundo é estática; montada na hora é dinâmica.',
  },
  {
    id: 'AP063-F-Q8', type: 'multiple_choice',
    requisitos: ['AP063-1.2'],
    prompt: 'O que o HTML faz numa página?',
    data: { options: [
      { id: 'a', text: 'Marca o que cada pedaço do conteúdo é.', correct: true },
      { id: 'b', text: 'Escolhe a cor e a fonte de cada título.',
        porque: 'Cor e fonte são trabalho do CSS. O HTML diz que aquilo é um título.' },
      { id: 'c', text: 'Calcula as contas que a página precisa fazer.',
        porque: 'O HTML não calcula nada: é uma linguagem de marcação, e quem programa é o JavaScript.' },
      { id: 'd', text: 'Guarda os dados dos visitantes num banco.',
        porque: 'Guardar dados é trabalho de um programa no servidor, e não do HTML.' },
    ]},
    explanation: 'HTML é linguagem de marcação: isto é um título, isto é um parágrafo, isto é um link.',
  },
  {
    id: 'AP063-F-Q9', type: 'fill_blank',
    requisitos: ['AP063-1.5'],
    prompt: 'Complete as lacunas sobre as tags.',
    data: {
      blanks: [
        { id: 'b1', answer: '</p>', hint: 'A tag que fecha um parágrafo aberto com <p>' },
        { id: 'b2', answer: 'href', hint: 'O atributo da tag <a> que diz para onde o link leva' },
        { id: 'b3', answer: '<br>', hint: 'A tag sem par que quebra a linha' },
      ],
    },
    explanation: 'A tag de fechamento repete o nome com uma barra; o href guarda o endereço; o <br> não tem conteúdo e por isso não tem par.',
  },
  {
    id: 'AP063-F-Q10', type: 'multiple_choice',
    requisitos: ['AP063-1.5'],
    prompt: 'Em <h1>Clube Pioneiros</h1>, o que é "Clube Pioneiros"?',
    data: { options: [
      { id: 'a', text: 'O conteúdo marcado pelo par de tags.', correct: true },
      { id: 'b', text: 'Um atributo da tag de abertura.',
        porque: 'Atributo fica dentro da tag, como o href de <a href="...">; aqui o texto está entre as duas.' },
      { id: 'c', text: 'O nome que aparece na aba do navegador.',
        porque: 'Quem vai na aba é o <title>. O <h1> é o título dentro da página.' },
      { id: 'd', text: 'Uma tag sem par, como o <br>.',
        porque: 'Ele é texto, e não tag: está entre a abertura <h1> e o fechamento </h1>.' },
    ]},
    explanation: 'A maioria das tags vem em par, e o que fica entre a abertura e o fechamento é o conteúdo marcado.',
  },
  {
    id: 'AP063-F-Q11', type: 'multiple_choice',
    requisitos: ['AP063-1.6'],
    prompt: 'O que fica dentro do <body>?',
    data: { options: [
      { id: 'a', text: 'Tudo o que aparece na página.', correct: true },
      { id: 'b', text: 'Só o nome da página, que aparece na aba do navegador.',
        porque: 'O nome da aba é o <title>, e ele mora no <head>, e não no <body>.' },
      { id: 'c', text: 'Só as regras de cor e de fonte da página.',
        porque: 'As regras de aparência são CSS; o <body> guarda o conteúdo que se vê.' },
      { id: 'd', text: 'As informações para o navegador, que não aparecem na tela.',
        porque: 'Isso é o <head>. O <body> é o corpo, com o que se vê.' },
    ]},
    explanation: 'O <head> fala com o navegador; o <body> guarda o que a pessoa vê.',
  },
  {
    id: 'AP063-F-Q12', type: 'matching',
    requisitos: ['AP063-1.1', 'AP063-1.3', 'AP063-1.4'],
    prompt: 'Ligue cada palavra ao que ela cuida numa página.',
    data: { pairs: [
      { left: 'Layout', right: 'A arrumação dos elementos na tela' },
      { left: 'CSS', right: 'A cor, a fonte e o espaço de cada elemento' },
      { left: 'JavaScript', right: 'O que a página faz quando alguém clica' },
      { left: 'HTML', right: 'O que cada pedaço do conteúdo é' },
    ]},
    explanation: 'O layout é o desenho; o HTML diz o que cada coisa é, o CSS como ela aparece e o JavaScript o que ela faz.',
  },
  {
    id: 'AP063-F-Q13', type: 'scenario',
    requisitos: ['AP063-1.1'],
    prompt: 'A unidade vai fazer o site dela. Qual é o melhor primeiro passo?',
    data: { scenarios: [
      { id: 'a', text: 'Desenhar o layout da página.', correct: true },
      { id: 'b', text: 'Escrever todo o HTML e decidir a arrumação no fim.',
        porque: 'Escrever primeiro e arrumar depois dá trabalho dobrado, como montar a barraca sem olhar as estacas.' },
      { id: 'c', text: 'Escolher a cor dos títulos no CSS.',
        porque: 'A cor vem depois de saber onde cada coisa fica, e é o layout que diz isso.' },
      { id: 'd', text: 'Pôr o JavaScript que confere o formulário.',
        porque: 'O comportamento é a última camada; sem o desenho, nem se sabe onde fica o formulário.' },
    ]},
    explanation: 'Quem trabalha com sites desenha o layout antes de escrever o código.',
  },
  {
    id: 'AP063-F-Q14', type: 'multiple_choice',
    requisitos: ['AP063-1.3'],
    prompt: 'Uma folha de estilo serve às dez páginas do site do clube. O que acontece quando a regra h1 { color: darkgreen; } muda para navy?',
    data: { options: [
      { id: 'a', text: 'O h1 das dez páginas fica azul-marinho.', correct: true },
      { id: 'b', text: 'Só a primeira página do site muda de cor.',
        porque: 'A mesma folha serve às dez, e por isso a regra vale em todas.' },
      { id: 'c', text: 'Os títulos são trocados pela palavra "navy".',
        porque: 'O CSS muda a aparência do que o HTML marcou; ele não troca o texto.' },
      { id: 'd', text: 'O fundo de todas as páginas fica azul.',
        porque: 'A regra começa com h1, e por isso vale só para os títulos h1.' },
    ]},
    explanation: 'É por isso que o CSS mora numa folha à parte: mudar a cor do título no site inteiro é mudar uma linha.',
  },
  {
    id: 'AP063-F-Q15', type: 'true_false',
    requisitos: ['AP063-1.4'],
    prompt: 'O JavaScript é uma linguagem de programação que o navegador executa.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', correct: true },
      { id: 'b', text: 'Falso', porque: 'É verdadeiro: é ele que responde ao clique, abre o menu e confere o e-mail antes de enviar.' },
    ]},
    explanation: 'O HTML marca e o CSS pinta; quem programa o comportamento da página é o JavaScript.',
  },
  {
    id: 'AP063-F-Q16', type: 'multiple_choice',
    requisitos: ['AP063-2.2'],
    prompt: 'Para que serve o Figma no trabalho de fazer um site?',
    data: { options: [
      { id: 'a', text: 'Para desenhar as telas antes do código.', correct: true },
      { id: 'b', text: 'Para escrever o HTML e o CSS das páginas.',
        porque: 'Código se escreve no editor, como o VS Code. No Figma se desenha.' },
      { id: 'c', text: 'Para guardar as páginas no servidor.',
        porque: 'O Figma não publica site nenhum: o que sai dele é o layout aprovado.' },
      { id: 'd', text: 'Para abrir as páginas como um navegador.',
        porque: 'Quem abre as páginas é o navegador. O Figma é uma ferramenta de design.' },
    ]},
    explanation: 'No Figma se desenham as pranchas, os componentes e o protótipo; o que sai dele é o layout que quem programa segue.',
  },
  {
    id: 'AP063-F-Q17', type: 'multiple_choice',
    requisitos: ['AP063-2.1'],
    prompt: 'Para que serve o Visual Studio Code no trabalho de fazer um site?',
    data: { options: [
      { id: 'a', text: 'Para escrever o HTML, o CSS e o JavaScript.', correct: true },
      { id: 'b', text: 'Para desenhar as telas e testar o protótipo.',
        porque: 'Desenhar telas e ligar o protótipo é o trabalho do Figma.' },
      { id: 'c', text: 'Para editar as fotos do site.',
        porque: 'Foto se trata num editor de imagens; o VS Code é editor de código.' },
      { id: 'd', text: 'Para mandar o site por e-mail para a diretoria.',
        porque: 'O VS Code não envia mensagens: ele é onde o código é escrito.' },
    ]},
    explanation: 'Cores no código, autocompletar e a pasta do projeto inteira à vista: o VS Code é o editor onde o site vira código.',
  },
  {
    id: 'AP063-F-Q18', type: 'ordering',
    requisitos: ['AP063-2.1', 'AP063-2.2'],
    prompt: 'Ordene o caminho de um site, do começo ao fim.',
    data: { items: [
      { id: 'a', text: 'O layout é desenhado no Figma', order: 1 },
      { id: 'b', text: 'Quem pediu o site aprova o desenho', order: 2 },
      { id: 'c', text: 'O código é escrito no VS Code', order: 3 },
      { id: 'd', text: 'A página é aberta no navegador para conferir', order: 4 },
    ]},
    explanation: 'O desenho entra antes e o código depois, e o navegador mostra se o código ficou como o desenho.',
  },
  {
    id: 'AP063-F-Q19', type: 'matching',
    requisitos: ['AP063-3.1', 'AP063-3.2', 'AP063-3.3', 'AP063-3.4', 'AP063-3.5'],
    prompt: 'Ligue cada elemento ao lugar dele na página do clube.',
    data: { pairs: [
      { left: '<title>', right: 'O nome escrito na aba do navegador' },
      { left: '<header>', right: 'A faixa do alto, com o nome do clube' },
      { left: '<menu>', right: 'A lista de itens li com os links' },
      { left: '<footer>', right: 'O rodapé, com o endereço da sede' },
      { left: '<body>', right: 'O corpo, onde moram os outros três' },
    ]},
    explanation: 'O title vai na aba; header, menu e footer moram dentro do body, na ordem em que aparecem.',
  },
  {
    id: 'AP063-F-Q20', type: 'multiple_choice',
    requisitos: ['AP063-3.1'],
    prompt: 'A página foi escrita no Bloco de Notas e salva sem trocar o tipo. Ela abriu no navegador mostrando as tags como texto. O que aconteceu?',
    data: { options: [
      { id: 'a', text: 'O arquivo ficou como .html.txt.', correct: true },
      { id: 'b', text: 'Faltou a linha do <title> no começo da página.',
        porque: 'Sem title a página abre normalmente, só sem nome na aba. Quem mostra as tags como texto é a extensão errada.' },
      { id: 'c', text: 'O Bloco de Notas não consegue gravar páginas.',
        porque: 'Ele grava, desde que se escolha "Todos os arquivos" no tipo e o nome termine em .html.' },
      { id: 'd', text: 'O navegador precisa de internet para abrir a página.',
        porque: 'Um arquivo do próprio computador abre sem internet nenhuma.' },
    ]},
    explanation: 'Com o tipo "Documentos de texto", o Bloco de Notas acrescenta .txt ao nome; para salvar a página, escolhe-se "Todos os arquivos".',
  },
  {
    id: 'AP063-F-Q21', type: 'true_false',
    requisitos: ['AP063-3.1'],
    prompt: 'Depois de mudar a página no Bloco de Notas e salvar, o navegador que já estava com ela aberta mostra a mudança sozinho.',
    data: { options: [
      { id: 'a', text: 'Falso', correct: true },
      { id: 'b', text: 'Verdadeiro', porque: 'O navegador mostra o arquivo como ele estava quando foi aberto; para ver a mudança, recarrega-se com F5.' },
    ]},
    explanation: 'Salvar muda o arquivo, e recarregar faz o navegador ler o arquivo de novo.',
  },
  {
    id: 'AP063-F-Q22', type: 'scenario',
    requisitos: ['AP063-3.6.1', 'AP063-3.6.2', 'AP063-3.6.3', 'AP063-3.6.4'],
    prompt: 'O formulário de contato tem nome, e-mail, telefone e mensagem. Qual escolha de tags é a certa?',
    data: { scenarios: [
      { id: 'a', text: 'text, email e tel, e textarea para a mensagem.', correct: true },
      { id: 'b', text: 'Um input type="text" para os quatro campos.',
        porque: 'Funciona, mas perde o que cada tipo dá: o email recusa o envio sem arroba e o tel abre o teclado de números.' },
      { id: 'c', text: 'textarea para os quatro, que aceita qualquer coisa.',
        porque: 'O textarea é para texto de várias linhas; nome, e-mail e telefone cabem numa e ganham com o tipo certo.' },
      { id: 'd', text: 'text, email e tel para os três, e input type="text" para a mensagem.',
        porque: 'A mensagem pode ter várias linhas, e o input só tem uma: por isso ela é um textarea.' },
    ]},
    explanation: 'Cada campo pede o tipo do dado que espera, e a mensagem de várias linhas é um textarea.',
  },
];

/*
  A prova da AP064.

  O requisito 2 são quinze definições, e as que se confundem entre si vão em
  questões de ligar: os três formatos de imagem, e o nome, o envio e o link. O
  3, criar e registrar um domínio, tem a ordem dos passos e quem registra. Os
  de fazer — a página com validação, a mesma página na ferramenta gráfica, o
  site dinâmico e o projeto escrito — os laboratórios medem pelo gesto, e a
  prova mede a decisão por trás de cada um: por que o center saiu do HTML, por
  que o servidor confere de novo o que o navegador já conferiu, por que a senha
  não se guarda como foi digitada, e o que separa a justificativa do objetivo.
  O requisito 1 é o bloqueio da trilha e não tem questão.

  Vinte e seis questões. As três de ligar cobrem onze requisitos, e o piso de
  cobertura fica em dezoito. Sorteiam-se vinte e duas.
*/
const rawAp064Final: Question[] = [
  {
    id: 'AP064-F-Q1', type: 'multiple_choice',
    requisitos: ['AP064-2.1'],
    prompt: 'O que é uma imagem bitmap?',
    data: { options: [
      { id: 'a', text: 'Uma imagem guardada ponto por ponto.', correct: true },
      { id: 'b', text: 'Uma imagem guardada como formas, que se redesenha em qualquer tamanho sem perder qualidade.',
        porque: 'Essa é a vetorial. O bitmap guarda a cor de cada pixel, e por isso serrilha quando se amplia.' },
      { id: 'c', text: 'Qualquer imagem em preto e branco.',
        porque: 'Bitmap pode ter milhões de cores. O que o define é ser feito de pontos.' },
      { id: 'd', text: 'O arquivo que guarda só a animação.',
        porque: 'Animação é outra coisa. Uma foto parada é bitmap.' },
    ]},
    explanation: 'Foto do celular e print de tela são bitmaps; logotipo costuma ser vetorial.',
  },
  {
    id: 'AP064-F-Q2', type: 'scenario',
    requisitos: ['AP064-2.14'],
    prompt: 'A foto do campori tem 4000 pontos de largura e vai aparecer com 800 na página do clube. O que fazer antes de publicar?',
    data: { scenarios: [
      { id: 'a', text: 'Reduzir a foto para 800 de largura.', correct: true },
      { id: 'b', text: 'Publicar como está, porque mais pontos sempre deixam a página mais bonita para quem visita.',
        porque: 'O visitante baixaria cinco vezes mais do que vê. No celular, a página demora e às vezes não abre.' },
      { id: 'c', text: 'Trocar o formato para GIF.',
        porque: 'O GIF tem só 256 cores e estraga foto. O problema é a resolução, e não o formato.' },
      { id: 'd', text: 'Aumentar para 8000.',
        porque: 'Aumentar só deixa mais pesada. A resolução certa é a do lugar onde ela aparece.' },
    ]},
    explanation: 'Toda imagem entra na página do tamanho em que vai aparecer.',
  },
  {
    id: 'AP064-F-Q3', type: 'matching',
    requisitos: ['AP064-2.12', 'AP064-2.13', 'AP064-2.15'],
    prompt: 'Ligue cada imagem do site do clube ao formato que ela pede.',
    data: { pairs: [
      { left: 'A foto da unidade no acampamento', right: 'JPEG' },
      { left: 'O emblema do clube sobre a faixa verde do topo', right: 'PNG' },
      { left: 'A bandeirinha que balança sem parar', right: 'GIF' },
    ]},
    explanation: 'Foto em JPEG, logotipo com fundo transparente em PNG, animação curta em GIF.',
  },
  {
    id: 'AP064-F-Q4', type: 'multiple_choice',
    requisitos: ['AP064-2.13'],
    prompt: 'O emblema salvo em JPEG aparece num quadrado branco em cima do topo verde. Por quê?',
    data: { options: [
      { id: 'a', text: 'O JPEG não tem fundo transparente.', correct: true },
      { id: 'b', text: 'Porque o navegador sempre pinta de branco o fundo de qualquer imagem que entra na página.',
        porque: 'O navegador respeita a transparência quando ela existe, como no PNG.' },
      { id: 'c', text: 'Porque a resolução está baixa.',
        porque: 'Resolução baixa serrilha, mas não cria fundo branco.' },
      { id: 'd', text: 'Porque falta o center.',
        porque: 'O center só centraliza. O quadrado branco é o formato.' },
    ]},
    explanation: 'Logotipo que vai em cima de uma cor vai em PNG.',
  },
  {
    id: 'AP064-F-Q5', type: 'multiple_choice',
    requisitos: ['AP064-2.2'],
    prompt: 'O que é uma animação, numa página?',
    data: { options: [
      { id: 'a', text: 'Imagens ou mudanças que se sucedem e dão movimento.', correct: true },
      { id: 'b', text: 'Qualquer foto colorida que aparece no alto da página, logo embaixo do título principal.',
        porque: 'Foto parada não tem movimento. Animação é mudança ao longo do tempo.' },
      { id: 'c', text: 'O vídeo que só toca em tela cheia.',
        porque: 'Vídeo é uma forma, mas há animação de GIF e de CSS também.' },
      { id: 'd', text: 'O menu que abre ao passar o mouse.',
        porque: 'Esse é o drop-down. Ele pode até abrir animado, mas é outra coisa.' },
    ]},
    explanation: 'Quadros que se sucedem, num GIF, ou propriedades que mudam aos poucos, no CSS.',
  },
  {
    id: 'AP064-F-Q6', type: 'multiple_choice',
    requisitos: ['AP064-2.3'],
    prompt: 'O que o DNS faz quando alguém digita o endereço do site do clube?',
    data: { options: [
      { id: 'a', text: 'Traduz o nome no endereço do servidor.', correct: true },
      { id: 'b', text: 'Envia os arquivos do site do computador de quem o fez para o servidor da hospedagem.',
        porque: 'Isso é o FTP, ou o SFTP. O DNS só diz onde o nome mora.' },
      { id: 'c', text: 'Desenha a página na tela.',
        porque: 'Quem desenha é o navegador. O DNS diz aonde ele deve ir buscar.' },
      { id: 'd', text: 'Guarda as senhas do site.',
        porque: 'Senha não tem nada com o DNS, que é a lista telefônica da internet.' },
    ]},
    explanation: 'O computador fala com números; o DNS é quem diz que número tem cada nome.',
  },
  {
    id: 'AP064-F-Q7', type: 'matching',
    requisitos: ['AP064-2.3', 'AP064-2.10', 'AP064-2.11'],
    prompt: 'Ligue cada termo ao que ele faz.',
    data: { pairs: [
      { left: 'DNS', right: 'Diz em que servidor um nome mora' },
      { left: 'FTP', right: 'Leva os arquivos do site até o servidor' },
      { left: 'Hyperlink', right: 'Leva quem clica a outro endereço' },
    ]},
    explanation: 'O nome, o envio e o link: três pedaços diferentes do caminho de um site.',
  },
  {
    id: 'AP064-F-Q8', type: 'multiple_choice',
    requisitos: ['AP064-2.10'],
    prompt: 'Por que se prefere o SFTP ao FTP comum para enviar o site?',
    data: { options: [
      { id: 'a', text: 'O SFTP protege a senha no caminho.', correct: true },
      { id: 'b', text: 'Porque o SFTP envia os arquivos sem precisar de servidor nenhum do outro lado.',
        porque: 'Os dois precisam de servidor. A diferença é que o FTP comum manda a senha sem proteção.' },
      { id: 'c', text: 'Porque o FTP só envia imagens.',
        porque: 'O FTP envia qualquer arquivo. O problema dele é a falta de proteção.' },
      { id: 'd', text: 'Porque o SFTP é o DNS.',
        porque: 'São coisas diferentes: o SFTP envia arquivos, o DNS traduz nomes.' },
    ]},
    explanation: 'No FTP comum, quem estiver no meio do caminho pode ler a senha.',
  },
  {
    id: 'AP064-F-Q9', type: 'ordering',
    requisitos: ['AP064-3.1'],
    prompt: 'Ordene os passos para o domínio do clube funcionar na rede.',
    data: { items: [
      { id: 'a', text: 'Escolher o nome e ver se está livre', order: 1 },
      { id: 'b', text: 'Registrar e pagar a anuidade', order: 2 },
      { id: 'c', text: 'Contratar a hospedagem', order: 3 },
      { id: 'd', text: 'Apontar o DNS para a hospedagem', order: 4 },
      { id: 'e', text: 'Esperar a propagação e enviar o site', order: 5 },
    ]},
    explanation: 'O nome primeiro, a casa depois, e o DNS liga os dois.',
  },
  {
    id: 'AP064-F-Q10', type: 'multiple_choice',
    requisitos: ['AP064-3.1'],
    prompt: 'O domínio do clube foi registrado no CPF de um conselheiro que se mudou de cidade, e ninguém consegue renovar. Como evitar isso?',
    data: { options: [
      { id: 'a', text: 'Registrar no nome da associação.', correct: true },
      { id: 'b', text: 'Registrar sempre no nome do desbravador mais novo, que vai ficar mais tempo no clube.',
        porque: 'O registro pede um adulto responsável ou um CNPJ, e o desbravador também sai um dia.' },
      { id: 'c', text: 'Não registrar.',
        porque: 'Sem registro não há domínio. O certo é registrar no nome de quem fica.' },
      { id: 'd', text: 'Trocar de nome todo ano.',
        porque: 'Trocar o nome perde quem já conhecia o endereço. O problema é o titular.' },
    ]},
    explanation: 'No nome da associação, e com a renovação anotada na agenda da secretaria.',
  },
  {
    id: 'AP064-F-Q11', type: 'multiple_choice',
    requisitos: ['AP064-2.6'],
    prompt: 'O que faz o webmaster do site do clube?',
    data: { options: [
      { id: 'a', text: 'Cuida do site depois que ele está no ar.', correct: true },
      { id: 'b', text: 'Escreve as regras que dizem o que cada tag do HTML significa para todos os navegadores.',
        porque: 'Quem escreve as regras é o W3C. O webmaster cuida de um site.' },
      { id: 'c', text: 'Só desenha o emblema.',
        porque: 'Desenhar é outro trabalho. O webmaster publica, confere links e renova o domínio.' },
      { id: 'd', text: 'Vende domínios.',
        porque: 'Quem vende é o registro. O webmaster cuida do site.' },
    ]},
    explanation: 'Sem webmaster, o calendário mostra o campori do ano passado.',
  },
  {
    id: 'AP064-F-Q12', type: 'multiple_choice',
    requisitos: ['AP064-2.7'],
    prompt: 'O que é o W3C?',
    data: { options: [
      { id: 'a', text: 'A organização que escreve os padrões da web.', correct: true },
      { id: 'b', text: 'A empresa que aprova cada site antes de ele poder ser publicado na internet.',
        porque: 'O W3C não aprova sites nem dá licença. Ele publica as regras.' },
      { id: 'c', text: 'Um navegador.',
        porque: 'Navegador segue as regras do W3C, mas não é o W3C.' },
      { id: 'd', text: 'Outro nome para a internet.',
        porque: 'W3 é apelido da World Wide Web; o W3C é o consórcio que escreve as regras dela.' },
    ]},
    explanation: 'Por seguir as regras do W3C, a página abre igual em navegadores diferentes.',
  },
  {
    id: 'AP064-F-Q13', type: 'scenario',
    requisitos: ['AP064-2.8'],
    prompt: 'O site novo ficou lindo, e as famílias não acham o botão de inscrição, escondido no fim da página. O que está ruim?',
    data: { scenarios: [
      { id: 'a', text: 'A UX.', correct: true },
      { id: 'b', text: 'A UI, porque um site em que as famílias não acham o botão nunca pode ser bonito.',
        porque: 'A UI é o que se vê, e ela está bonita. Quem trava a pessoa é a experiência de usar.' },
      { id: 'c', text: 'O DNS.',
        porque: 'O site abriu: o DNS fez a parte dele. O problema é usar a página.' },
      { id: 'd', text: 'O formato das imagens.',
        porque: 'As imagens não escondem o botão. É a experiência de quem usa.' },
    ]},
    explanation: 'UI bonita com UX ruim: tudo lindo, e o que se procura escondido.',
  },
  {
    id: 'AP064-F-Q14', type: 'multiple_choice',
    requisitos: ['AP064-2.4'],
    prompt: 'O que não deve morar dentro de um menu suspenso?',
    data: { options: [
      { id: 'a', text: 'O horário e o contato.', correct: true },
      { id: 'b', text: 'A lista das unidades do clube, porque são muitas e não cabem no menu de jeito nenhum.',
        porque: 'Lista longa é justamente o que o drop-down guarda bem. O que todo mundo procura fica à vista.' },
      { id: 'c', text: 'Qualquer link.',
        porque: 'Menu suspenso existe para guardar links. Só o mais procurado fica fora.' },
      { id: 'd', text: 'Opções com acento.',
        porque: 'O acento não tem nada com isso.' },
    ]},
    explanation: 'O drop-down economiza espaço e esconde; o que todo mundo procura não pode estar escondido.',
  },
  {
    id: 'AP064-F-Q15', type: 'multiple_choice',
    requisitos: ['AP064-2.5'],
    prompt: 'O que é o MySQL?',
    data: { options: [
      { id: 'a', text: 'Um sistema de banco de dados.', correct: true },
      { id: 'b', text: 'Uma linguagem que deixa a página mais bonita, com cores, letras e espaços entre os blocos.',
        porque: 'Isso é o CSS. O MySQL guarda dados em tabelas, no servidor.' },
      { id: 'c', text: 'Um construtor visual.',
        porque: 'Construtor monta páginas. O MySQL guarda os dados que elas mostram.' },
      { id: 'd', text: 'Um formato de imagem.',
        porque: 'Formatos são JPEG, PNG e GIF. O MySQL é banco de dados.' },
    ]},
    explanation: 'Os cadastros, as mensagens e as notícias de um site dinâmico moram num banco como ele.',
  },
  {
    id: 'AP064-F-Q16', type: 'multiple_choice',
    requisitos: ['AP064-2.9'],
    prompt: 'Para que serve um CMS, como o WordPress?',
    data: { options: [
      { id: 'a', text: 'Publicar conteúdo sem mexer no código.', correct: true },
      { id: 'b', text: 'Registrar o domínio do clube no Registro.br sem precisar de CPF nem de CNPJ de ninguém.',
        porque: 'O registro sempre pede um titular. O CMS cuida do conteúdo do site.' },
      { id: 'c', text: 'Traduzir nomes em endereços.',
        porque: 'Isso é o DNS. O CMS gerencia o conteúdo.' },
      { id: 'd', text: 'Proteger a senha no envio.',
        porque: 'Isso é o SFTP. O CMS deixa a secretaria publicar a notícia num painel.' },
    ]},
    explanation: 'Content Management System: o painel em que se escreve a notícia e ela aparece no site.',
  },
  {
    id: 'AP064-F-Q17', type: 'matching',
    requisitos: ['AP064-4.1', 'AP064-4.2', 'AP064-4.3', 'AP064-4.4', 'AP064-4.5'],
    prompt: 'Ligue cada elemento da página ao que ele faz.',
    data: { pairs: [
      { left: '<title>', right: 'O nome na aba do navegador' },
      { left: '<body>', right: 'Guarda tudo o que aparece na página' },
      { left: '<menu>', right: 'A lista das opções de navegação' },
      { left: '<center>', right: 'Centraliza o que está dentro dele' },
      { left: '<footer>', right: 'O rodapé, com endereço e contato' },
    ]},
    explanation: 'Os cinco elementos que a página do requisito 4 pede.',
  },
  {
    id: 'AP064-F-Q18', type: 'multiple_choice',
    requisitos: ['AP064-4.4'],
    prompt: 'Por que hoje se centraliza com CSS, e não com <center>?',
    data: { options: [
      { id: 'a', text: 'O HTML diz o que é, e o CSS como aparece.', correct: true },
      { id: 'b', text: 'Porque os navegadores de hoje apagam da página tudo o que estiver dentro de um center.',
        porque: 'Os navegadores ainda desenham o center, para não quebrar páginas antigas. Ele saiu das regras do HTML, e não da tela.' },
      { id: 'c', text: 'Porque o CSS é mais rápido de digitar.',
        porque: 'O motivo é separar o conteúdo da aparência, que deixa mudar o site inteiro numa linha.' },
      { id: 'd', text: 'Porque o center só centraliza imagens.',
        porque: 'Ele centraliza qualquer coisa. O problema é misturar aparência com conteúdo.' },
    ]},
    explanation: 'Com CSS, mudar o alinhamento dos títulos do site inteiro é trocar uma linha.',
  },
  {
    id: 'AP064-F-Q19', type: 'scenario',
    requisitos: ['AP064-4.6'],
    prompt: 'O formulário do clube foi enviado com o e-mail "ana.gmail.com", e o alerta de sucesso apareceu. O que falta no script?',
    data: { scenarios: [
      { id: 'a', text: 'Conferir o formato do e-mail antes do alerta.', correct: true },
      { id: 'b', text: 'Nada, porque o alerta só aparece quando o navegador já conferiu tudo o que a pessoa escreveu.',
        porque: 'O alerta aparece quando o script mandar. Se ninguém conferir o e-mail, ele aparece com qualquer coisa.' },
      { id: 'c', text: 'Um center em volta do formulário.',
        porque: 'Centralizar não confere nada. Falta a validação.' },
      { id: 'd', text: 'Trocar o alerta por uma cor.',
        porque: 'O requisito pede o alerta. O que falta é conferir antes de mostrá-lo.' },
    ]},
    explanation: 'Primeiro confere, e só então avisa: o alerta vem no final.',
  },
  {
    id: 'AP064-F-Q20', type: 'multiple_choice',
    requisitos: ['AP064-4.6'],
    prompt: 'No script que confere o e-mail, para que serve o preventDefault()?',
    data: { options: [
      { id: 'a', text: 'Segura o envio para o script conferir.', correct: true },
      { id: 'b', text: 'Apaga tudo o que a pessoa escreveu no formulário, para ela começar a preencher de novo.',
        porque: 'Ele não apaga nada: impede o envio padrão, que recarregaria a página antes de o script terminar.' },
      { id: 'c', text: 'Mostra o alerta.',
        porque: 'Quem mostra o alerta é o alert(). O preventDefault segura o envio.' },
      { id: 'd', text: 'Centraliza o botão.',
        porque: 'Centralizar é CSS. O preventDefault impede o envio padrão.' },
    ]},
    explanation: 'Sem ele, a página recarrega no envio e o alerta nem chega a aparecer.',
  },
  {
    id: 'AP064-F-Q21', type: 'multiple_choice',
    requisitos: ['AP064-5.1'],
    prompt: 'A página foi montada num construtor visual. O que o navegador recebe?',
    data: { options: [
      { id: 'a', text: 'HTML e CSS escritos pela ferramenta.', correct: true },
      { id: 'b', text: 'Os blocos arrastados, que o navegador entende sem precisar de código nenhum por trás.',
        porque: 'O navegador só entende HTML, CSS e JavaScript. A ferramenta escreve o código por você.' },
      { id: 'c', text: 'Uma imagem da página.',
        porque: 'A página exportada é código de verdade, com texto que se seleciona e links que se clicam.' },
      { id: 'd', text: 'Nada: a página só existe dentro da ferramenta.',
        porque: 'A ferramenta exporta ou publica os arquivos, e o navegador os abre.' },
    ]},
    explanation: 'Cada bloco vira uma tag, e cada cor escolhida vira uma regra de CSS.',
  },
  {
    id: 'AP064-F-Q22', type: 'multiple_choice',
    requisitos: ['AP064-6.1'],
    prompt: 'O formulário de cadastro já confere o e-mail no navegador. Por que o servidor confere de novo?',
    data: { options: [
      { id: 'a', text: 'O que chega ao servidor pode não ter passado pela página.', correct: true },
      { id: 'b', text: 'Porque o servidor sempre esquece o que o navegador conferiu, e precisa ver tudo outra vez.',
        porque: 'Não é esquecimento: qualquer um pode mandar um pedido direto ao servidor, sem passar pelo script.' },
      { id: 'c', text: 'Para a página carregar mais rápido.',
        porque: 'Conferir de novo não acelera nada. É segurança.' },
      { id: 'd', text: 'Porque o JavaScript não funciona em celular.',
        porque: 'Funciona. O motivo é que o pedido pode vir de fora da página.' },
    ]},
    explanation: 'A validação do navegador ajuda quem preenche; a do servidor protege o banco.',
  },
  {
    id: 'AP064-F-Q23', type: 'true_false',
    requisitos: ['AP064-6.1'],
    prompt: 'No cadastro de usuário do site do clube, a senha deve ser guardada embaralhada, num hash que não se desfaz.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', correct: true },
      { id: 'b', text: 'Falso', porque: 'Guardada como foi digitada, quem pegar o banco lê a senha de todos — e muita gente usa a mesma senha em vários lugares.' },
    ]},
    explanation: 'Quem esquece a senha cria uma nova; ninguém precisa ler a antiga.',
  },
  {
    id: 'AP064-F-Q24', type: 'multiple_choice',
    requisitos: ['AP064-7.1'],
    prompt: 'No projeto do site do clube, o que separa a justificativa do objetivo?',
    data: { options: [
      { id: 'a', text: 'Uma diz por que; a outra, o quê.', correct: true },
      { id: 'b', text: 'Nada: as duas partes dizem a mesma coisa, e por isso se escreve a mesma frase nas duas.',
        porque: 'A justificativa é o problema; o objetivo é aonde se quer chegar. Repetidas, falta a meta.' },
      { id: 'c', text: 'O tamanho.',
        porque: 'Não é o tamanho, é a pergunta que cada uma responde.' },
      { id: 'd', text: 'A justificativa vai na capa.',
        porque: 'A capa traz o nome e quem escreveu. A justificativa vem depois.' },
    ]},
    explanation: 'Justificativa: as famílias não acham a autorização. Objetivo: deixá-la a dois cliques da página inicial.',
  },
  {
    id: 'AP064-F-Q25', type: 'multiple_choice',
    requisitos: ['AP064-8.1'],
    prompt: 'Como um site ajuda na pregação do evangelho?',
    data: { options: [
      { id: 'a', text: 'Leva a mensagem aonde a pessoa já procura.', correct: true },
      { id: 'b', text: 'Substitui a igreja, porque quem lê um site não precisa mais visitar nem conversar com ninguém.',
        porque: 'O site abre a porta; a conversa e a visita continuam sendo o caminho.' },
      { id: 'c', text: 'Só quando tem animação.',
        porque: 'Animação é enfeite. O que prega é o conteúdo e o testemunho.' },
      { id: 'd', text: 'Não ajuda.',
        porque: 'Ajuda: a Bíblia, o estudo e o endereço da igreja chegam a quem procura de madrugada.' },
    ]},
    explanation: 'Exemplos que existem: bible.com, novotempo.com, adventistas.org e adventist.org.',
  },
  {
    id: 'AP064-F-Q26', type: 'scenario',
    requisitos: ['AP064-8.1'],
    prompt: 'O site do clube vai mostrar o mutirão que os desbravadores fizeram no bairro. Qual cuidado vem antes de publicar as fotos?',
    data: { scenarios: [
      { id: 'a', text: 'A autorização dos responsáveis.', correct: true },
      { id: 'b', text: 'Nenhum, porque o mutirão foi na rua e qualquer foto tirada na rua pode ir para a internet.',
        porque: 'Foto e nome de criança só com o consentimento dos responsáveis, onde quer que a foto tenha sido tirada.' },
      { id: 'c', text: 'Trocar o formato para GIF.',
        porque: 'O formato não protege ninguém. O cuidado é a autorização.' },
      { id: 'd', text: 'Pôr o center em volta.',
        porque: 'Centralizar não é cuidado com quem aparece.' },
    ]},
    explanation: 'O site fala em nome da igreja, e protege quem aparece nele.',
  },
];

/*
  A prova da AP052.

  Os requisitos 2 e 3 são dezenove definições, e a prova cobra cada uma pela
  consequência, e não pela frase decorada: o que acontece ao rodar um programa
  com erro na linha 30, o que se entrega a quem vai usar, por que "12" + "3"
  não dá 15. O 1 e o 4 são de fazer — a pesquisa e o programa —, e quem mede o
  gesto é o laboratório; a prova mede a decisão por trás dele: de onde se tira
  uma data para o relatório, e qual problema do clube vale um programa.

  Vinte e oito questões. Os dois tradutores e as linguagens que saem deles
  cabem numa questão de ligar, e os três níveis noutra, então o piso de
  cobertura fica bem abaixo do número de requisitos. Sorteiam-se vinte e duas.
*/
const rawAp052Final: Question[] = [
  {
    id: 'AP052-F-Q1', type: 'multiple_choice',
    requisitos: ['AP052-2.1'],
    prompt: 'Por que vale pensar a lógica do programa antes de escrever o código?',
    data: { options: [
      { id: 'a', text: 'Porque a lógica decide os passos, e o código só os escreve.', correct: true },
      { id: 'b', text: 'Porque sem a lógica o computador não liga.',
        porque: 'O computador liga sem lógica nenhuma. O que falta sem ela é saber que passos o programa deve seguir.' },
      { id: 'c', text: 'Porque a lógica escolhe sozinha a linguagem em que o programa vai ser escrito.',
        porque: 'A lógica não depende de linguagem: os mesmos passos podem ser escritos em qualquer uma.' },
      { id: 'd', text: 'Porque é obrigatório escrever a lógica em inglês.',
        porque: 'Pode ser rascunhada em português, em pseudocódigo ou num fluxograma.' },
    ]},
    explanation: 'Primeiro os passos, na ordem e sem ambiguidade; depois a linguagem em que eles se escrevem.',
  },
  {
    id: 'AP052-F-Q2', type: 'scenario',
    requisitos: ['AP052-2.1'],
    prompt: 'O algoritmo do Caio para a receita do bolo tem o passo "ponha açúcar até ficar bom". O que há de errado?',
    data: { scenarios: [
      { id: 'a', text: 'O passo deixa a decisão para quem executa: não diz quanto.', correct: true },
      { id: 'b', text: 'Nada: quem segue a receita sabe quando está bom.',
        porque: 'Uma máquina não sabe. Algoritmo não deixa passo para ser decidido na hora.' },
      { id: 'c', text: 'Faltou escrever o passo em inglês.',
        porque: 'A língua não é o problema. O problema é o passo vago.' },
      { id: 'd', text: 'Algoritmo não pode falar de comida.',
        porque: 'Receita é o exemplo clássico de algoritmo. O defeito é a ambiguidade.' },
    ]},
    explanation: '"Duas xícaras" é um passo; "até ficar bom" é uma decisão sem regra.',
  },
  {
    id: 'AP052-F-Q3', type: 'multiple_choice',
    requisitos: ['AP052-3.1'],
    prompt: 'O programa do clube tem um erro. Onde a correção é feita?',
    data: { options: [
      { id: 'a', text: 'No código fonte, o texto que a pessoa escreveu.', correct: true },
      { id: 'b', text: 'No código de máquina, trocando os zeros e uns à mão.',
        porque: 'Quase ninguém mexe no código de máquina. Corrige-se o código fonte e traduz-se de novo.' },
      { id: 'c', text: 'No processador.',
        porque: 'O processador só executa. O erro está no texto que mandou ele fazer a coisa errada.' },
      { id: 'd', text: 'Na tela do computador.',
        porque: 'A tela só mostra o resultado. O que se corrige é o código fonte.' },
    ]},
    explanation: 'O código fonte é a forma legível do programa: é ele que se corrige, melhora e mostra.',
  },
  {
    id: 'AP052-F-Q4', type: 'scenario',
    requisitos: ['AP052-3.18'],
    prompt: 'A Lara escreveu "if idade > 10" sem os dois-pontos que o Python exige no fim. O que é isso?',
    data: { scenarios: [
      { id: 'a', text: 'Um erro de sintaxe: uma regra de escrita da linguagem foi quebrada.', correct: true },
      { id: 'b', text: 'Um erro de lógica: o programa vai contar errado.',
        porque: 'O programa nem chega a rodar. Regra de escrita quebrada é sintaxe.' },
      { id: 'c', text: 'Nada, porque os dois-pontos são opcionais no Python e servem só de enfeite.',
        porque: 'No Python eles são obrigatórios depois do if. Sem eles, o texto não é aceito.' },
      { id: 'd', text: 'Um defeito do processador.',
        porque: 'O processador nem chegou a ver o programa. Quem recusou foi o tradutor.' },
    ]},
    explanation: 'Sintaxe são as regras de escrita: onde vão os parênteses, as aspas e os dois-pontos.',
  },
  {
    id: 'AP052-F-Q5', type: 'true_false',
    requisitos: ['AP052-3.2'],
    prompt: 'O processador executa o código Python diretamente, sem tradução.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', porque: 'É falso: o processador só executa código de máquina, e o Python passa por um tradutor antes.' },
      { id: 'b', text: 'Falso', correct: true },
    ]},
    explanation: 'Entre o código fonte e o processador existe sempre um tradutor.',
  },
  {
    id: 'AP052-F-Q6', type: 'matching',
    requisitos: ['AP052-3.3', 'AP052-3.4', 'AP052-3.14', 'AP052-3.16'],
    prompt: 'Ligue cada termo à descrição dele.',
    data: { pairs: [
      { left: 'Compilador', right: 'Traduz tudo antes e gera um executável' },
      { left: 'Interpretador', right: 'Traduz e executa aos poucos, a cada execução' },
      { left: 'Linguagem compilada', right: 'Entrega-se o executável a quem vai usar' },
      { left: 'Linguagem interpretada', right: 'Entrega-se o código fonte, e quem usa precisa do interpretador' },
    ]},
    explanation: 'O tradutor decide o que se entrega: o executável pronto, ou o código fonte e o interpretador.',
  },
  {
    id: 'AP052-F-Q7', type: 'scenario',
    requisitos: ['AP052-3.3'],
    prompt: 'O programa do Pedro tem um erro de sintaxe na última linha. Ele usa um compilador. O que acontece?',
    data: { scenarios: [
      { id: 'a', text: 'O compilador avisa antes e nenhum executável sai.', correct: true },
      { id: 'b', text: 'As outras linhas rodam e o erro aparece no fim.',
        porque: 'Isso é o que faz um interpretador. O compilador confere tudo antes de gerar o executável.' },
      { id: 'c', text: 'O executável sai normalmente, porque a última linha não importa.',
        porque: 'Com erro de sintaxe em qualquer linha, o compilador não gera o executável.' },
      { id: 'd', text: 'O compilador corrige a linha sozinho.',
        porque: 'O compilador acha o erro, mas quem corrige é a pessoa.' },
    ]},
    explanation: 'O compilador lê o programa inteiro antes: erro de sintaxe em qualquer lugar impede o executável.',
  },
  {
    id: 'AP052-F-Q8', type: 'multiple_choice',
    requisitos: ['AP052-3.4'],
    prompt: 'Por que um interpretador mostra o resultado assim que se manda rodar?',
    data: { options: [
      { id: 'a', text: 'Porque executa enquanto traduz, sem gerar arquivo antes.', correct: true },
      { id: 'b', text: 'Porque não precisa traduzir nada.',
        porque: 'Ele traduz, sim, mas aos poucos, enquanto executa.' },
      { id: 'c', text: 'Porque o programa já foi compilado de manhã, quando o computador foi ligado.',
        porque: 'Interpretador não depende de compilação anterior: traduz e executa a cada vez.' },
      { id: 'd', text: 'Porque roda na internet.',
        porque: 'O interpretador roda no próprio computador. A rapidez vem de não esperar a tradução inteira.' },
    ]},
    explanation: 'Escreveu, mandou rodar, viu: o interpretador traduz e executa ao mesmo tempo.',
  },
  {
    id: 'AP052-F-Q9', type: 'multiple_choice',
    requisitos: ['AP052-3.14'],
    prompt: 'O programa em C do clube foi compilado para Windows. O que é preciso para ele rodar num celular?',
    data: { options: [
      { id: 'a', text: 'Compilar o código fonte de novo, para o celular.', correct: true },
      { id: 'b', text: 'Nada: o mesmo executável roda em qualquer aparelho.',
        porque: 'O executável é código de máquina de um tipo de computador. Para outro, compila-se de novo.' },
      { id: 'c', text: 'Instalar o interpretador do C no celular.',
        porque: 'Linguagem compilada entrega executável. O caminho é compilar para o celular.' },
      { id: 'd', text: 'Mandar o arquivo .exe por mensagem e abrir no celular.',
        porque: 'O celular não executa o código de máquina feito para o Windows.' },
    ]},
    explanation: 'Linguagem compilada precisa ser compilada para cada tipo de computador.',
  },
  {
    id: 'AP052-F-Q10', type: 'scenario',
    requisitos: ['AP052-3.16'],
    prompt: 'O Davi mandou o arquivo programa.py para a secretária, que tentou abrir e nada aconteceu. O que falta no computador dela?',
    data: { scenarios: [
      { id: 'a', text: 'O interpretador do Python.', correct: true },
      { id: 'b', text: 'Um compilador de C.',
        porque: 'O arquivo é Python, e Python roda pelo interpretador dele.' },
      { id: 'c', text: 'Uma tela maior.',
        porque: 'O tamanho da tela não impede o programa de rodar.' },
      { id: 'd', text: 'Nada: arquivo de Python roda em qualquer computador sem instalar coisa alguma.',
        porque: 'Linguagem interpretada precisa do interpretador instalado em quem roda.' },
    ]},
    explanation: 'Na linguagem interpretada vai o código fonte, e quem roda precisa do interpretador.',
  },
  {
    id: 'AP052-F-Q11', type: 'multiple_choice',
    requisitos: ['AP052-3.15'],
    prompt: 'Qual destes é um uso típico de uma linguagem de script?',
    data: { options: [
      { id: 'a', text: 'Copiar as fichas do clube para o backup toda noite.', correct: true },
      { id: 'b', text: 'Escrever o código de máquina de um processador novo.',
        porque: 'Isso é baixo nível. Script automatiza tarefas e comanda outros programas.' },
      { id: 'c', text: 'Projetar o desenho de um processador, transistor por transistor, numa folha.',
        porque: 'Projetar processador não é escrever roteiro de tarefas.' },
      { id: 'd', text: 'Trocar a tela quebrada do celular.',
        porque: 'Conserto de aparelho não é programação. Script é roteiro de tarefas para o computador.' },
    ]},
    explanation: 'Script é o roteiro de uma tarefa repetida, que o computador faz sempre que for preciso.',
  },
  {
    id: 'AP052-F-Q12', type: 'matching',
    requisitos: ['AP052-3.10', 'AP052-3.11', 'AP052-3.12'],
    prompt: 'Ligue cada nível de programação à descrição dele.',
    data: { pairs: [
      { left: 'Baixo nível', right: 'Cada movimento do processador escrito à mão' },
      { left: 'Médio nível', right: 'Estruturas legíveis e acesso direto à memória' },
      { left: 'Alto nível', right: 'Palavras parecidas com as de uma língua, detalhes com o tradutor' },
    ]},
    explanation: 'O nível é a distância da máquina: Assembly embaixo, C no meio, Python em cima.',
  },
  {
    id: 'AP052-F-Q13', type: 'multiple_choice',
    requisitos: ['AP052-3.12'],
    prompt: 'Se é tão difícil, por que a programação de baixo nível ainda é usada?',
    data: { options: [
      { id: 'a', text: 'Para pedaços que precisam controlar o hardware diretamente.', correct: true },
      { id: 'b', text: 'Porque é a mais fácil de aprender para quem está começando.',
        porque: 'É a mais difícil. Usa-se onde o controle da máquina é indispensável.' },
      { id: 'c', text: 'Porque os programas nela rodam em qualquer processador.',
        porque: 'É o contrário: o baixo nível fica preso a um tipo de processador.' },
      { id: 'd', text: 'Porque as linguagens de alto nível foram proibidas.',
        porque: 'Nada foi proibido. O baixo nível fica onde o alto não alcança.' },
    ]},
    explanation: 'A parte do sistema que fala com o hardware e o chip do controle remoto ainda pedem baixo nível.',
  },
  {
    id: 'AP052-F-Q14', type: 'scenario',
    requisitos: ['AP052-3.10'],
    prompt: 'O programa de presenças do clube, escrito em Python, precisa rodar no computador da secretaria e no notebook do diretor, que são diferentes. O que garante isso?',
    data: { scenarios: [
      { id: 'a', text: 'Ser de alto nível: o tradutor de cada máquina cuida da diferença.', correct: true },
      { id: 'b', text: 'Escrever o programa duas vezes, uma em código de máquina para cada computador.',
        porque: 'Esse é justamente o trabalho que o alto nível poupa.' },
      { id: 'c', text: 'Nada garante: programa só roda no computador em que foi escrito.',
        porque: 'Programas de alto nível rodam em computadores diferentes, com o tradutor de cada um.' },
      { id: 'd', text: 'Trocar o Python por Assembly.',
        porque: 'Assembly prende o programa a um tipo de processador. É o contrário do que se quer.' },
    ]},
    explanation: 'Quem escreve em alto nível não fala com um processador específico.',
  },
  {
    id: 'AP052-F-Q15', type: 'ordering',
    requisitos: ['AP052-3.13'],
    prompt: 'Ordene as gerações das linguagens, da primeira à quinta.',
    data: { items: [
      { id: 'a', text: 'Zeros e uns do processador', order: 1 },
      { id: 'b', text: 'Palavrinhas que o montador traduz', order: 2 },
      { id: 'c', text: 'Linhas que valem muitas instruções, em qualquer máquina', order: 3 },
      { id: 'd', text: 'Pedir o resultado sem dizer como', order: 4 },
      { id: 'e', text: 'Fatos e regras, com a resposta procurada pelo computador', order: 5 },
    ]},
    explanation: 'Linguagem de máquina, Assembly, alto nível, quarta e quinta geração.',
  },
  {
    id: 'AP052-F-Q16', type: 'multiple_choice',
    requisitos: ['AP052-3.13'],
    prompt: 'Em que geração costuma ser colocado o SQL, que consulta bancos de dados?',
    data: { options: [
      { id: 'a', text: 'Quarta.', correct: true },
      { id: 'b', text: 'Primeira.',
        porque: 'A primeira é o código de máquina. No SQL se pede o resultado em palavras.' },
      { id: 'c', text: 'Segunda.',
        porque: 'A segunda é o Assembly, uma instrução por movimento do processador.' },
      { id: 'd', text: 'Quinta.',
        porque: 'A quinta é a das regras e restrições, como o Prolog.' },
    ]},
    explanation: 'No SQL se diz o que se quer, e o banco descobre como entregar: é a quarta geração.',
  },
  {
    id: 'AP052-F-Q17', type: 'matching',
    requisitos: ['AP052-3.9'],
    prompt: 'Ligue cada dado do cadastro do clube ao tipo em que ele deve ser guardado.',
    data: { pairs: [
      { left: 'Quantidade de barracas', right: 'Inteiro' },
      { left: 'Valor da mensalidade', right: 'Real' },
      { left: 'Telefone do responsável', right: 'Texto' },
      { left: 'Entregou a autorização', right: 'Lógico' },
    ]},
    explanation: 'O telefone é texto porque ninguém soma telefones e o zero da frente não pode sumir.',
  },
  {
    id: 'AP052-F-Q18', type: 'scenario',
    requisitos: ['AP052-3.9'],
    prompt: 'O programa leu a idade como texto e somou mais um ano. Saiu "121" no lugar de 13. O que aconteceu?',
    data: { scenarios: [
      { id: 'a', text: 'Com o tipo texto, o + emendou em vez de somar.', correct: true },
      { id: 'b', text: 'O computador errou a conta.',
        porque: 'O computador fez o que o tipo manda: com texto, o + emenda.' },
      { id: 'c', text: 'A idade era grande demais para caber na variável.',
        porque: 'Não é tamanho: é tipo. "12" + "1" emendado dá "121".' },
      { id: 'd', text: 'Faltou um ponto e vírgula no fim da linha.',
        porque: 'Isso seria sintaxe, e o programa nem rodaria. Aqui ele rodou, com o tipo errado.' },
    ]},
    explanation: 'O tipo decide a conta: idade que vai entrar em soma precisa ser número.',
  },
  {
    id: 'AP052-F-Q19', type: 'multiple_choice',
    requisitos: ['AP052-3.17'],
    prompt: 'O mesmo programa de presenças pode ser escrito como uma fila de passos ou como objetos que guardam os próprios dados. O que muda entre os dois?',
    data: { options: [
      { id: 'a', text: 'O paradigma: o jeito de organizar o programa.', correct: true },
      { id: 'b', text: 'O resultado: um dos dois sempre conta as presenças errado.',
        porque: 'Os dois podem contar certo. O que muda é como o programa é organizado.' },
      { id: 'c', text: 'O processador do computador que vai rodar o programa.',
        porque: 'O processador é o mesmo. A diferença está na organização do código.' },
      { id: 'd', text: 'O nome do arquivo.',
        porque: 'O nome não muda nada. Paradigma é o modelo que se segue.' },
    ]},
    explanation: 'Paradigma é o modelo de organização, e o mesmo problema cabe em vários.',
  },
  {
    id: 'AP052-F-Q20', type: 'multiple_choice',
    requisitos: ['AP052-3.5'],
    prompt: 'O que fazia o GOTO na programação linear?',
    data: { options: [
      { id: 'a', text: 'Mandava o programa pular para outra linha.', correct: true },
      { id: 'b', text: 'Dividia o programa em módulos com nome.',
        porque: 'Isso é programação modular. O GOTO saltava de uma linha para outra.' },
      { id: 'c', text: 'Criava um objeto novo a partir de uma classe.',
        porque: 'Isso é orientação a objetos. O GOTO era um salto.' },
      { id: 'd', text: 'Encerrava o programa e desligava o computador.',
        porque: 'Ele não desligava nada: mudava o próximo passo a executar.' },
    ]},
    explanation: '"Vá para a linha 100": saltos assim, cruzados, viravam código espaguete.',
  },
  {
    id: 'AP052-F-Q21', type: 'multiple_choice',
    requisitos: ['AP052-3.7'],
    prompt: 'O que a programação estruturada proíbe?',
    data: { options: [
      { id: 'a', text: 'Saltar para o meio de outro bloco.', correct: true },
      { id: 'b', text: 'Usar decisões com "se".',
        porque: 'A decisão é uma das três peças da estruturada.' },
      { id: 'c', text: 'Repetir um passo mais de uma vez.',
        porque: 'A repetição também é peça da estruturada.' },
      { id: 'd', text: 'Escrever programas com mais de cem linhas, que precisam ser divididos em vários arquivos.',
        porque: 'Não há limite de linhas. A regra é cada bloco ter uma entrada e uma saída.' },
    ]},
    explanation: 'Sequência, decisão e repetição, em blocos de uma entrada e uma saída: nada de GOTO.',
  },
  {
    id: 'AP052-F-Q22', type: 'scenario',
    requisitos: ['AP052-3.6'],
    prompt: 'Três pessoas vão escrever juntas o programa do clube. Como a programação modular ajuda?',
    data: { scenarios: [
      { id: 'a', text: 'Cada uma cuida de um módulo ao mesmo tempo.', correct: true },
      { id: 'b', text: 'As três escrevem no mesmo bloco, ao mesmo tempo.',
        porque: 'É o que a divisão em módulos evita: três pessoas mexendo no mesmo lugar.' },
      { id: 'c', text: 'Uma escreve, e as outras duas esperam ela terminar tudo.',
        porque: 'Com módulos separados, ninguém precisa esperar.' },
      { id: 'd', text: 'Não ajuda: modular é só para quem programa sozinho.',
        porque: 'Trabalho em equipe é justamente um dos ganhos de dividir.' },
    ]},
    explanation: 'Inscrições com uma, presenças com outra, mensalidades com a terceira.',
  },
  {
    id: 'AP052-F-Q23', type: 'matching',
    requisitos: ['AP052-3.8'],
    prompt: 'No programa do almoxarifado, ligue cada palavra da orientação a objetos ao exemplo dela.',
    data: { pairs: [
      { left: 'Classe', right: 'Material, o molde de todo item' },
      { left: 'Objeto', right: 'A lona azul, guardada na prateleira 3' },
      { left: 'Atributo', right: 'A quantidade em estoque' },
      { left: 'Método', right: 'Emprestar para uma unidade' },
    ]},
    explanation: 'Molde, cada coisa feita dele, um dado e uma ação.',
  },
  {
    id: 'AP052-F-Q24', type: 'true_false',
    requisitos: ['AP052-3.8'],
    prompt: 'Na herança, uma classe nova recebe o que a outra tem e pode acrescentar o que é só dela.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', correct: true },
      { id: 'b', text: 'Falso', porque: 'É verdadeiro: Desbravador e Conselheiro herdam de Membro e acrescentam o que é só de cada um.' },
    ]},
    explanation: 'A herança evita escrever duas vezes o que todo membro tem.',
  },
  {
    id: 'AP052-F-Q25', type: 'multiple_choice',
    requisitos: ['AP052-1.1'],
    prompt: 'Que linguagem a equipe de John Backus, na IBM, lançou como uma das primeiras de alto nível usadas em larga escala?',
    data: { options: [
      { id: 'a', text: 'Fortran', correct: true },
      { id: 'b', text: 'JavaScript',
        porque: 'O JavaScript veio décadas depois, para as páginas da web.' },
      { id: 'c', text: 'Scratch',
        porque: 'O Scratch é do MIT e é muito mais recente.' },
      { id: 'd', text: 'Python',
        porque: 'O Python é de Guido van Rossum, lançado em 1991.' },
    ]},
    explanation: 'O Fortran nasceu para cálculos de ciência e engenharia.',
  },
  {
    id: 'AP052-F-Q26', type: 'scenario',
    requisitos: ['AP052-1.1'],
    prompt: 'Para o relatório da história das linguagens, a Bia achou duas datas diferentes para o lançamento de uma linguagem. O que ela faz?',
    data: { scenarios: [
      { id: 'a', text: 'Usa a da página que diz quem escreveu e de onde tirou a data.', correct: true },
      { id: 'b', text: 'Faz a média das duas datas.',
        porque: 'Média de datas não é fato nenhum. Fica a que tem fonte confiável.' },
      { id: 'c', text: 'Usa a do primeiro resultado da busca, porque ele é sempre o mais confiável.',
        porque: 'O primeiro resultado costuma ser o que foi escrito para ser clicado, e não o mais confiável.' },
      { id: 'd', text: 'Inventa uma data intermediária.',
        porque: 'Relatório não inventa. Fica a data da fonte que se pode conferir.' },
    ]},
    explanation: 'Data e nome se conferem em fonte com autor, data e referência.',
  },
  {
    id: 'AP052-F-Q27', type: 'multiple_choice',
    requisitos: ['AP052-4.1'],
    prompt: 'No programa que controla as mensalidades, o que é a saída?',
    data: { options: [
      { id: 'a', text: 'A lista de quem ainda não pagou e quanto falta receber.', correct: true },
      { id: 'b', text: 'Os valores pagos por cada membro, digitados pela tesoureira.',
        porque: 'Isso é a entrada: o que o programa recebe.' },
      { id: 'c', text: 'Somar o que entrou e comparar com o que devia entrar.',
        porque: 'Isso é o processamento: o que o programa faz com os dados.' },
      { id: 'd', text: 'O botão de sair do programa.',
        porque: 'Saída aqui é o que o programa entrega, e não o botão de fechar.' },
    ]},
    explanation: 'Entrada é o que se dá ao programa, processamento o que ele faz, saída o que ele entrega.',
  },
  {
    id: 'AP052-F-Q28', type: 'scenario',
    requisitos: ['AP052-4.1'],
    prompt: 'Qual destes problemas é o melhor para um primeiro programa útil do clube?',
    data: { scenarios: [
      { id: 'a', text: 'Sortear as tarefas do acampamento sem repetir ninguém.', correct: true },
      { id: 'b', text: 'Um aplicativo que faça tudo o que a secretaria, a tesouraria e a diretoria fazem.',
        porque: 'Grande demais para um primeiro programa. O bom é pequeno, com começo e fim claros.' },
      { id: 'c', text: 'Um programa que ninguém do clube vai usar, só para treinar.',
        porque: 'O requisito pede algo útil, e útil é para alguém.' },
      { id: 'd', text: 'Um programa sem entrada nem saída definidas.',
        porque: 'Sem saber o que recebe e o que entrega, não há como saber se ele resolve alguma coisa.' },
    ]},
    explanation: 'Pequeno, com dono e com entrada, processamento e saída claros.',
  },
];

/*
  A prova da AP049.

  Dezesseis requisitos, e quase todos são de definir. A prova os cobra pela
  consequência, como a da AP052: o que acontece com as linhas de cima quando a
  última não compila, por que a variável some fora da função, que diagrama se
  mostra a quem não programa. O 6 e o 7 têm metade de fazer — os diagramas, a
  sprint e o estudo de caso —, que mede o laboratório; a prova mede a escolha:
  que diagrama responde a que pergunta, e que técnica serve a que trabalho. O
  8 tem duas metades, e as duas estão aqui: em que projeto o RUP cabe, e quais
  são as fases.

  Vinte e oito questões. Os quatro estudos de programação cabem numa questão de
  ligar, e quatro dos termos do requisito 4 noutra, então o piso de cobertura
  fica bem abaixo do número de requisitos. Sorteiam-se vinte e duas.
*/
const rawAp049Final: Question[] = [
  {
    id: 'AP049-F-Q1', type: 'scenario',
    requisitos: ['AP049-1.1'],
    prompt: 'A tesouraria do clube anota as mensalidades num caderno, e quer passar para um programa. O que o programa faz que o caderno não faz?',
    data: { scenarios: [
      { id: 'a', text: 'Calcula sozinho quem está devendo e lista os nomes.', correct: true },
      { id: 'b', text: 'Guarda os valores.', porque: 'O caderno também guarda. O que muda é processar o dado guardado sem ninguém fazer a conta.' },
      { id: 'c', text: 'Deixa as mensalidades mais baratas.', porque: 'O valor é decisão da diretoria. O programa só controla a informação.' },
      { id: 'd', text: 'Nada: os dois são iguais.', porque: 'O caderno não soma nem cruza dados. O programa processa e mostra o resultado.' },
    ]},
    explanation: 'Software recebe, guarda, processa, mostra e protege a informação; o caderno só guarda.',
  },
  {
    id: 'AP049-F-Q2', type: 'multiple_choice',
    requisitos: ['AP049-1.1'],
    prompt: 'Qual destas é software?',
    data: { options: [
      { id: 'a', text: 'O aplicativo de mensagens do celular.', correct: true },
      { id: 'b', text: 'A tela do celular.', porque: 'A tela se pega com a mão: é hardware.' },
      { id: 'c', text: 'O carregador.', porque: 'O carregador é uma peça física.' },
      { id: 'd', text: 'A bateria.', porque: 'A bateria é hardware: guarda energia, e não diz nada a ninguém.' },
    ]},
    explanation: 'Software é o que diz ao hardware o que fazer, e não se pega com a mão.',
  },
  {
    id: 'AP049-F-Q3', type: 'multiple_choice',
    requisitos: ['AP049-2.1'],
    prompt: 'O que uma linguagem de programação dá a quem programa?',
    data: { options: [
      { id: 'a', text: 'Palavras e regras para escrever as instruções.', correct: true },
      { id: 'b', text: 'A resposta pronta do problema.', porque: 'A linguagem é a forma de escrever. A resposta é quem programa que decide.' },
      { id: 'c', text: 'Um computador novo.', porque: 'Linguagem é software, e não uma máquina.' },
      { id: 'd', text: 'Os dados do clube.', porque: 'Os dados ficam na base de dados. A linguagem escreve o programa que os usa.' },
    ]},
    explanation: 'Sintaxe e semântica: como se escreve e o que aquilo faz.',
  },
  {
    id: 'AP049-F-Q4', type: 'scenario',
    requisitos: ['AP049-2.1'],
    prompt: 'O mesmo programa precisa rodar no computador da secretaria e no celular do tesoureiro, que têm processadores diferentes. Em que nível ele deve ser escrito?',
    data: { scenarios: [
      { id: 'a', text: 'Alto nível.', correct: true },
      { id: 'b', text: 'Baixo nível, em Assembly.', porque: 'O Assembly fala as instruções de um processador: teria de ser escrito duas vezes.' },
      { id: 'c', text: 'Em código de máquina.', porque: 'O código de máquina é o mais preso ao processador de todos.' },
      { id: 'd', text: 'Tanto faz.', porque: 'Não faz: o baixo nível depende do processador, e os dois são diferentes.' },
    ]},
    explanation: 'O alto nível fica longe da máquina, e por isso o mesmo programa roda em máquinas diferentes.',
  },
  {
    id: 'AP049-F-Q5', type: 'multiple_choice',
    requisitos: ['AP049-3.1'],
    prompt: 'Por que um programa estruturado se lê de cima para baixo?',
    data: { options: [
      { id: 'a', text: 'Cada bloco tem uma entrada e uma saída.', correct: true },
      { id: 'b', text: 'Porque não tem decisões.', porque: 'Tem: a decisão é uma das três estruturas. Ela também entra por cima e sai por baixo.' },
      { id: 'c', text: 'Porque não tem repetições.', porque: 'Tem: a repetição é uma das três estruturas.' },
      { id: 'd', text: 'Porque usa goto em todo lugar.', porque: 'É o contrário: ela nasceu para abandonar o goto.' },
    ]},
    explanation: 'Sequência, decisão e repetição encaixadas: nada pula de um lugar qualquer para outro.',
  },
  {
    id: 'AP049-F-Q6', type: 'scenario',
    requisitos: ['AP049-3.2'],
    prompt: 'A função calcularIdade devolve sempre a mesma idade para a mesma data, e não mexe em mais nada. O que se ganha com isso?',
    data: { scenarios: [
      { id: 'a', text: 'Dá para testá-la sozinha, sem o resto do programa.', correct: true },
      { id: 'b', text: 'O programa fica com menos linhas.', porque: 'O ganho não é tamanho: é a função não depender de nada fora dela.' },
      { id: 'c', text: 'Ela passa a guardar os dados.', porque: 'Ela só calcula e devolve. Guardar seria mexer fora dela.' },
      { id: 'd', text: 'Nada: é só um jeito de escrever.', porque: 'Função pura é previsível, e o que é previsível se testa sozinho.' },
    ]},
    explanation: 'É a função pura da programação funcional: mesma entrada, mesma saída, nada mudado no caminho.',
  },
  {
    id: 'AP049-F-Q7', type: 'multiple_choice',
    requisitos: ['AP049-3.3'],
    prompt: 'Na orientação a objetos, o que o encapsulamento esconde?',
    data: { options: [
      { id: 'a', text: 'Como o objeto faz as coisas por dentro.', correct: true },
      { id: 'b', text: 'O nome da classe.', porque: 'O nome da classe é público: é por ele que se criam os objetos.' },
      { id: 'c', text: 'Os métodos, que ninguém pode chamar.', porque: 'Os métodos são chamados por quem usa o objeto. Escondido é o como.' },
      { id: 'd', text: 'Os dados da base, de todo mundo.', porque: 'A base não é do objeto. O encapsulamento esconde o funcionamento interno dele.' },
    ]},
    explanation: 'Quem usa o objeto chama o método; como o método trabalha fica lá dentro.',
  },
  {
    id: 'AP049-F-Q8', type: 'scenario',
    requisitos: ['AP049-3.4'],
    prompt: 'O aplicativo de chamada fica aberto sem fazer nada, e só marca um nome quando alguém toca nele. Que estudo de programação é esse?',
    data: { scenarios: [
      { id: 'a', text: 'Orientada a eventos.', correct: true },
      { id: 'b', text: 'Funcional.', porque: 'A funcional organiza o programa em funções puras. O que se descreve aqui é esperar um toque.' },
      { id: 'c', text: 'Estruturada.', porque: 'A estruturada fala de sequência, decisão e repetição. Esperar o toque é evento.' },
      { id: 'd', text: 'Nenhum: o aplicativo está travado.', porque: 'Não está travado: está esperando. É assim que o programa por eventos funciona.' },
    ]},
    explanation: 'Esperar o acontecimento e rodar o tratador dele: programação orientada a eventos.',
  },
  {
    id: 'AP049-F-Q9', type: 'matching',
    requisitos: ['AP049-3.1', 'AP049-3.2', 'AP049-3.3', 'AP049-3.4'],
    prompt: 'Ligue cada estudo de programação ao jeito de organizar o programa.',
    data: { pairs: [
      { left: 'Estruturada', right: 'Só sequência, decisão e repetição, sem pular' },
      { left: 'Funcional', right: 'Funções puras, que recebem e devolvem sem mudar nada' },
      { left: 'Orientada a objetos', right: 'Objetos que juntam dados e o que sabem fazer' },
      { left: 'Orientada a eventos', right: 'Respostas a cliques, teclas e mensagens' },
    ]},
    explanation: 'Os quatro não se excluem: um aplicativo de verdade usa um pouco de cada.',
  },
  {
    id: 'AP049-F-Q10', type: 'multiple_choice',
    requisitos: ['AP049-4.1'],
    prompt: 'Quantos valores diferentes cabem num único bit?',
    data: { options: [
      { id: 'a', text: 'Dois: 0 ou 1.', correct: true },
      { id: 'b', text: 'Dez, de 0 a 9.', porque: 'Isso é um algarismo da base 10. O bit é da base 2.' },
      { id: 'c', text: 'Oito.', porque: 'Oito é o número de bits de um byte, e não os valores de um bit.' },
      { id: 'd', text: 'Infinitos.', porque: 'O circuito só distingue dois estados: passa corrente ou não passa.' },
    ]},
    explanation: 'O bit é o menor pedaço do código binário: 0 ou 1.',
  },
  {
    id: 'AP049-F-Q11', type: 'scenario',
    requisitos: ['AP049-4.2'],
    prompt: 'As funções somarPontos e somarPresencas têm, cada uma, uma variável local chamada total. Uma estraga a outra?',
    data: { scenarios: [
      { id: 'a', text: 'Não: cada total só existe dentro da sua função.', correct: true },
      { id: 'b', text: 'Sim: duas variáveis não podem ter o mesmo nome.', porque: 'Podem, desde que em escopos diferentes. Cada uma vive na sua função.' },
      { id: 'c', text: 'Sim: a segunda apaga a primeira.', porque: 'Não apaga: elas nem existem ao mesmo tempo no mesmo lugar.' },
      { id: 'd', text: 'Só se as duas forem chamadas no mesmo dia.', porque: 'O dia não importa. O escopo separa as duas sempre.' },
    ]},
    explanation: 'Escopo é a parte do programa em que o nome existe, e o local de uma função não vaza para a outra.',
  },
  {
    id: 'AP049-F-Q12', type: 'scenario',
    requisitos: ['AP049-4.3'],
    prompt: 'No fluxograma do pagamento, o passo "a taxa foi paga?" tem duas setas saindo. Que forma ele tem?',
    data: { scenarios: [
      { id: 'a', text: 'Losango.', correct: true },
      { id: 'b', text: 'Retângulo.', porque: 'O retângulo faz alguma coisa e tem uma saída só. Pergunta com duas saídas é losango.' },
      { id: 'c', text: 'Oval.', porque: 'O oval é o começo e o fim.' },
      { id: 'd', text: 'Paralelogramo.', porque: 'O paralelogramo lê ou mostra um dado.' },
    ]},
    explanation: 'Pergunta de sim ou não, uma seta para cada resposta: losango.',
  },
  {
    id: 'AP049-F-Q13', type: 'true_false',
    requisitos: ['AP049-4.4'],
    prompt: 'Programar inclui testar o que se escreveu até funcionar.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', correct: true },
      { id: 'b', text: 'Falso', porque: 'É verdadeiro: programar vai do problema às instruções que funcionam, e só se sabe que funcionam testando.' },
    ]},
    explanation: 'Digitar é uma parte; entender o problema, decidir os passos e testar também são programar.',
  },
  {
    id: 'AP049-F-Q14', type: 'scenario',
    requisitos: ['AP049-4.5'],
    prompt: 'O clube quer saber, em segundos, quem faz aniversário em março. O que torna isso possível?',
    data: { scenarios: [
      { id: 'a', text: 'Os dados estarem numa base organizada em tabelas.', correct: true },
      { id: 'b', text: 'Ter muitas fichas de papel.', porque: 'Fichas de papel guardam dados, mas nenhum programa as consulta em segundos.' },
      { id: 'c', text: 'Ter um computador rápido.', porque: 'Sem os dados organizados, a máquina rápida não tem o que consultar.' },
      { id: 'd', text: 'Ter a internet ligada.', porque: 'A consulta acontece na base de dados, com internet ou sem.' },
    ]},
    explanation: 'Base de dados é a informação organizada para um programa encontrar e cruzar.',
  },
  {
    id: 'AP049-F-Q15', type: 'scenario',
    requisitos: ['AP049-4.6'],
    prompt: 'O programa em C da gincana tem um erro de sintaxe na linha 40, de 40. O que acontece ao compilar?',
    data: { scenarios: [
      { id: 'a', text: 'O compilador recusa o arquivo, e nenhuma linha roda.', correct: true },
      { id: 'b', text: 'As 39 primeiras rodam e o programa para.', porque: 'Isso seria interpretar. O compilador confere tudo antes de gerar o executável.' },
      { id: 'c', text: 'O compilador pula a linha 40.', porque: 'Ele não pula nada: aponta o erro e não gera o executável.' },
      { id: 'd', text: 'O programa roda normalmente.', porque: 'Com erro de sintaxe não há executável, e sem ele nada roda.' },
    ]},
    explanation: 'Compilar é traduzir o arquivo inteiro antes de rodar, e um erro em qualquer linha impede a tradução.',
  },
  {
    id: 'AP049-F-Q16', type: 'matching',
    requisitos: ['AP049-4.1', 'AP049-4.3', 'AP049-4.5', 'AP049-4.6'],
    prompt: 'Ligue cada termo ao que ele é.',
    data: { pairs: [
      { left: 'Código binário', right: 'Tudo escrito com 0 e 1' },
      { left: 'Fluxograma', right: 'O desenho dos passos com formas e setas' },
      { left: 'Base de dados', right: 'Os dados guardados de forma organizada' },
      { left: 'Compilação', right: 'A tradução do programa inteiro antes de rodar' },
    ]},
    explanation: 'Quatro termos do requisito 4, cada um com o seu papel no caminho do problema ao programa.',
  },
  {
    id: 'AP049-F-Q17', type: 'ordering',
    requisitos: ['AP049-5.1'],
    prompt: 'Ordene os passos para criar o software de inscrição do acampamento.',
    data: { items: [
      { id: 'a', text: 'Perguntar à diretoria o que a inscrição precisa ter', order: 1 },
      { id: 'b', text: 'Desenhar as telas e os dados', order: 2 },
      { id: 'c', text: 'Escrever o código', order: 3 },
      { id: 'd', text: 'Testar com inscrições certas e erradas', order: 4 },
      { id: 'e', text: 'Instalar e ensinar a secretaria', order: 5 },
      { id: 'f', text: 'Corrigir o que aparecer com o uso', order: 6 },
    ]},
    explanation: 'Requisitos, projeto, implementação, testes, implantação e manutenção.',
  },
  {
    id: 'AP049-F-Q18', type: 'scenario',
    requisitos: ['AP049-5.1'],
    prompt: 'O programador começou a escrever o código no primeiro dia, sem conversar com ninguém. Qual é o risco?',
    data: { scenarios: [
      { id: 'a', text: 'Fazer um programa que não é o que o clube precisa.', correct: true },
      { id: 'b', text: 'Nenhum: começar cedo é sempre melhor.', porque: 'Começar sem os requisitos é arriscar refazer tudo quando alguém disser o que queria.' },
      { id: 'c', text: 'O compilador não aceitar o código.', porque: 'O compilador aceita código bem escrito. O problema é o programa resolver a coisa errada.' },
      { id: 'd', text: 'O programa ficar rápido demais.', porque: 'Velocidade não é o risco. O risco é fazer o que ninguém pediu.' },
    ]},
    explanation: 'Sem o levantamento de requisitos, o primeiro passo é adivinhar.',
  },
  {
    id: 'AP049-F-Q19', type: 'scenario',
    requisitos: ['AP049-6.1'],
    prompt: 'No levantamento de requisitos da inscrição, que diagrama da UML se desenha?',
    data: { scenarios: [
      { id: 'a', text: 'O de casos de uso.', correct: true },
      { id: 'b', text: 'O de implantação.', porque: 'Ele mostra as máquinas, e só faz sentido quando o sistema já existe para ser instalado.' },
      { id: 'c', text: 'O de componentes.', porque: 'Componentes são as peças do código, da implementação.' },
      { id: 'd', text: 'Nenhum: a UML só serve depois do código.', porque: 'A UML desenha o software antes e durante a construção, e começa pelos requisitos.' },
    ]},
    explanation: 'Na fase de requisitos a pergunta é quem usa e para quê: casos de uso.',
  },
  {
    id: 'AP049-F-Q20', type: 'multiple_choice',
    requisitos: ['AP049-6.1'],
    prompt: 'No diagrama de classes, o que vai dentro do retângulo de uma classe?',
    data: { options: [
      { id: 'a', text: 'O nome, os atributos e os métodos.', correct: true },
      { id: 'b', text: 'Os atores e os casos de uso.', porque: 'Esses são do diagrama de casos de uso.' },
      { id: 'c', text: 'As máquinas em que o sistema roda.', porque: 'Isso é do diagrama de implantação.' },
      { id: 'd', text: 'As mensagens na ordem do tempo.', porque: 'Isso é do diagrama de sequência.' },
    ]},
    explanation: 'Três partes: o nome em cima, os atributos no meio, os métodos embaixo.',
  },
  {
    id: 'AP049-F-Q21', type: 'scenario',
    requisitos: ['AP049-6.1'],
    prompt: 'A equipe quer mostrar em que ordem o celular, o servidor e o banco de dados trocam mensagens quando alguém se inscreve. Que diagrama ela desenha?',
    data: { scenarios: [
      { id: 'a', text: 'O de sequência.', correct: true },
      { id: 'b', text: 'O de classes.', porque: 'O de classes mostra o que se guarda, e não a ordem das mensagens.' },
      { id: 'c', text: 'O de casos de uso.', porque: 'Ele mostra quem faz o quê, sem a ordem das trocas.' },
      { id: 'd', text: 'O de estados.', porque: 'Ele mostra as situações de uma coisa, como a inscrição paga ou cancelada.' },
    ]},
    explanation: 'Mensagens trocadas na ordem do tempo, de cima para baixo: diagrama de sequência.',
  },
  {
    id: 'AP049-F-Q22', type: 'multiple_choice',
    requisitos: ['AP049-7.1'],
    prompt: 'Que ideia junta todas as técnicas do desenvolvimento ágil?',
    data: { options: [
      { id: 'a', text: 'Entregar pouco e cedo, e ajustar com o que se ouve.', correct: true },
      { id: 'b', text: 'Planejar tudo antes e não mudar mais.', porque: 'É o contrário: o manifesto põe responder a mudanças na frente de seguir o plano.' },
      { id: 'c', text: 'Não testar, para ir mais rápido.', porque: 'O XP, que é ágil, escreve o teste antes do código.' },
      { id: 'd', text: 'Trabalhar sempre sozinho.', porque: 'O manifesto põe pessoas e conversas na frente de processos e ferramentas.' },
    ]},
    explanation: 'Mostrar cedo a quem vai usar é o que deixa ajustar antes que o erro cresça.',
  },
  {
    id: 'AP049-F-Q23', type: 'scenario',
    requisitos: ['AP049-7.1'],
    prompt: 'O site do campori é novo, a equipe é fixa e a diretoria muda os pedidos toda semana. Que técnica se aplica melhor?',
    data: { scenarios: [
      { id: 'a', text: 'Scrum.', correct: true },
      { id: 'b', text: 'Kanban.', porque: 'O Kanban serve ao fluxo que não para. Aqui há um produto novo, que ganha ritmo com sprints e review.' },
      { id: 'c', text: 'RUP.', porque: 'O RUP é pesado para uma equipe pequena com pedidos mudando toda semana.' },
      { id: 'd', text: 'Nenhuma: pedido que muda não se organiza.', porque: 'Organiza: é para isso que o backlog existe.' },
    ]},
    explanation: 'Produto novo, equipe fixa e pedidos que mudam: a sprint dá ritmo e a review traz a opinião.',
  },
  {
    id: 'AP049-F-Q24', type: 'multiple_choice',
    requisitos: ['AP049-7.1'],
    prompt: 'No Scrum, o que é o Sprint Backlog?',
    data: { options: [
      { id: 'a', text: 'O pedaço do backlog escolhido para a sprint.', correct: true },
      { id: 'b', text: 'A lista de tudo o que o produto vai ter.', porque: 'Essa é o Product Backlog. O Sprint Backlog é só o que cabe nesta sprint.' },
      { id: 'c', text: 'A reunião de todo dia.', porque: 'A reunião de todo dia é a daily.' },
      { id: 'd', text: 'O que ficou pronto no fim.', porque: 'O que ficou pronto é o incremento.' },
    ]},
    explanation: 'A planning escolhe, do Product Backlog, o que vai para o Sprint Backlog.',
  },
  {
    id: 'AP049-F-Q25', type: 'scenario',
    requisitos: ['AP049-7.1'],
    prompt: 'O estudo de caso da sprint conta o que foi feito, mas não diz por que a equipe escolheu o Scrum. O que falta?',
    data: { scenarios: [
      { id: 'a', text: 'A justificativa da técnica.', correct: true },
      { id: 'b', text: 'Nada: o que foi feito basta.', porque: 'Sem o porquê, o leitor não sabe se a técnica serviria ao projeto dele.' },
      { id: 'c', text: 'O código fonte inteiro.', porque: 'O estudo de caso conta a técnica, e não precisa do código.' },
      { id: 'd', text: 'A lista de todos os membros do clube.', porque: 'O contexto diz que equipe trabalhou, e não o clube inteiro.' },
    ]},
    explanation: 'Contexto, técnica e porquê, como foi aplicada, resultado e o que se aprendeu.',
  },
  {
    id: 'AP049-F-Q26', type: 'ordering',
    requisitos: ['AP049-8.1'],
    prompt: 'Ordene as fases do RUP no projeto do sistema de um banco.',
    data: { items: [
      { id: 'a', text: 'Decidir se o projeto vale a pena e qual o escopo', order: 1 },
      { id: 'b', text: 'Desenhar a arquitetura e atacar os maiores riscos', order: 2 },
      { id: 'c', text: 'Programar e testar até o sistema estar completo', order: 3 },
      { id: 'd', text: 'Entregar aos usuários e treiná-los', order: 4 },
    ]},
    explanation: 'Concepção, elaboração, construção e transição.',
  },
  {
    id: 'AP049-F-Q27', type: 'scenario',
    requisitos: ['AP049-8.1'],
    prompt: 'Em qual destes projetos o RUP faz mais sentido?',
    data: { scenarios: [
      { id: 'a', text: 'O sistema de prontuários de uma rede de hospitais, com regras a cumprir.', correct: true },
      { id: 'b', text: 'A lista de presença feita por uma pessoa num fim de semana.', porque: 'É pequeno e curto: o peso do RUP passaria do próprio programa.' },
      { id: 'c', text: 'O site do acampamento, feito por duas pessoas em um mês.', porque: 'Projeto pequeno e rápido cabe melhor num método ágil.' },
      { id: 'd', text: 'Uma calculadora para treinar.', porque: 'Não tem equipe, nem prazo longo, nem regra a cumprir.' },
    ]},
    explanation: 'Grande, longo, com regras e risco alto: é onde o peso do RUP compensa.',
  },
  {
    id: 'AP049-F-Q28', type: 'true_false',
    requisitos: ['AP049-8.1'],
    prompt: 'No RUP, a programação só começa depois que todas as fases de planejamento terminaram.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', porque: 'É falso: o RUP é iterativo, e as disciplinas atravessam as fases — já se programa um pouco na elaboração.' },
      { id: 'b', text: 'Falso', correct: true },
    ]},
    explanation: 'As fases dizem a ênfase; dentro delas o trabalho se repete em ciclos.',
  },
];

const PROVAS: Record<string, Question[]> = {
  AP034: rawAp034Final,
  AP035: rawAp035Final,
  AP041: rawAp041Final,
  AP042: rawAp042Final,
  AP043: rawAp043Final,
  AP044: rawAp044Final,
  AP045: rawAp045Final,
  AP063: rawAp063Final,
  AP064: rawAp064Final,
  AP052: rawAp052Final,
  AP049: rawAp049Final,
  HM079: provaHm079,
  HM090: provaHm090,
};

/*
  Quantas questões cada prova final sorteia do reservatório dela.

  Fora daqui, a prova pergunta tudo o que está escrito — que é o que ela sempre
  fez. Entra uma linha aqui quando a prova ganha as extras, e a partir daí duas
  pessoas deixam de ver a mesma prova.
*/
const PERGUNTAS_POR_PROVA: Record<string, number | undefined> = {
  AP034: 21,   /* de 25 */
  AP035: 18,   /* de 22 */
  AP041: 23,   /* de 27 */
  AP042: 15,   /* de 18 */
  AP043: 16,   /* de 20 */
  AP044: 24,   /* de 40 */
  AP045: 19,   /* de 22 */
  AP063: 18,   /* de 22 */
  AP064: 22,   /* de 26 */
  AP052: 22,   /* de 28 */
  AP049: 22,   /* de 28 */
  HM079: 20,   /* de 26 */
  HM090: 24,   /* de 33 */
};

/*
  A margem já foi pequena por precaução, e não é mais.

  Enquanto nenhuma questão dizia que requisito media, sortear pouco era abrir
  buraco às cegas: alguns requisitos têm uma questão só, e a prova podia sair
  sem tocar neles. A defesa possível era deixar pouco de fora.

  Agora cada questão declara os seus em `requisitos`, e `sortearCobrindo` monta
  primeiro o conjunto que cobre tudo, depois completa ao acaso. O piso deixou
  de ser um palpite e passou a ser um número: `minimoParaCobrir` diz quantas
  questões a prova precisa perguntar, e `qualidade.test.ts` reprova quem
  sortear menos que isso.

  Os números abaixo continuam onde estavam, com a folga que cada um tem sobre
  esse piso — AP034 6, AP035 8, AP041 5, AP042 2, AP043 nenhuma. Encolhê-los é
  decisão de quem cuida da trilha, e não consequência automática desta
  mudança: menos questões é cada acerto valendo mais, e o limiar de 75% mede
  outra coisa numa prova de doze e numa de vinte e uma.

  A AP043 é o caso a olhar primeiro: ela tem vinte questões para dezenove
  requisitos, então as dezesseis que ela sorteia já estão todas comprometidas
  com a cobertura, e duas tentativas só diferem onde há mais de uma questão
  para o mesmo requisito. Quem quiser variedade ali escreve questão nova, e
  não mexe neste número.
*/

export function getFinalExamQuestions(specialtyCode: string): Question[] {
  return sortearCobrindo(PROVAS[specialtyCode] ?? [], PERGUNTAS_POR_PROVA[specialtyCode]);
}

/*
  O reservatório inteiro, sem sorteio — para os testes, e só para eles.

  `qualidade.test.ts` procura enunciado repetido e resposta certa repetida
  dentro da mesma prova. Lendo pelo sorteio, ele passaria a examinar um
  subconjunto diferente a cada execução: duas questões iguais escapariam
  enquanto o sorteio não trouxesse as duas juntas, e a build ficaria vermelha
  num dia qualquer, sem ninguém ter mexido em nada. Trava que reprova por sorte
  não é trava.
*/
export function todasAsQuestoesDaProva(specialtyCode: string): Question[] {
  return PROVAS[specialtyCode] ?? [];
}

/** Quantas questões a prova sorteia — o reservatório inteiro, quando não há linha. */
export function quantasAProvaPergunta(specialtyCode: string): number {
  return quantasPerguntar(PROVAS[specialtyCode] ?? [], PERGUNTAS_POR_PROVA[specialtyCode]);
}
