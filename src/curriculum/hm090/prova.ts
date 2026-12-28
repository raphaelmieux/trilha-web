import type { Question } from '../../types';

/*
 * A prova final da HM090.
 *
 * Mora num arquivo próprio, e não no meio de `finalExams.ts`, pela razão da
 * prova da HM079; o registro das provas a importa.
 *
 * Toda questão declara o requisito que mede, e todo requisito tem pelo menos
 * uma. Os de prática — a pesquisa, as cinco obras e os projetos — são medidos
 * pela decisão que governa o gesto, e nunca por "você fez?": que fonte é
 * confiável, o que se anota de uma obra, o que pode e o que não pode entrar
 * num projeto 100% seu.
 */

export const provaHm090: Question[] = [
  {
    id: 'HM090-F-Q1', type: 'multiple_choice',
    requisitos: ['HM090-1.1'],
    prompt: 'Qual destas obras é arte digital?',
    data: { options: [
      { id: 'a', text: 'Um retrato pintado no tablet com caneta digital.', correct: true },
      { id: 'b', text: 'Um retrato pintado a óleo numa tela de pano.', porque: 'Óleo e pano não passam por aparelho digital nenhum.' },
      { id: 'c', text: 'Um vaso de argila modelado à mão e queimado.', porque: 'É escultura feita à mão, sem aparelho digital.' },
      { id: 'd', text: 'Um desenho a lápis guardado numa pasta.', porque: 'Lápis e papel não são aparelho digital.' },
    ]},
    explanation: 'Feita ou mostrada num aparelho digital.',
  },
  {
    id: 'HM090-F-Q2', type: 'true_false',
    requisitos: ['HM090-1.1'],
    prompt: 'Chama-se a arte digital de arte eletrônica porque ela depende de aparelhos eletrônicos para existir.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', correct: true },
      { id: 'b', text: 'Falso', porque: 'É verdadeiro: sem computador, tela ou projetor, ela não pode ser feita nem vista.' },
    ]},
    explanation: 'Waldemar Cordeiro juntou as duas palavras em arteônica.',
  },
  {
    id: 'HM090-F-Q3', type: 'multiple_choice',
    requisitos: ['HM090-3.1'],
    prompt: 'Qual marca é do perfil do artista digital?',
    data: { options: [
      { id: 'a', text: 'Paciência para fazer, desfazer e refazer.', correct: true },
      { id: 'b', text: 'Usar sempre o mesmo programa, sem mudar.', porque: 'Os programas mudam, e ele aprende os novos.' },
      { id: 'c', text: 'Não dar crédito a quem fez a obra copiada.', porque: 'Ele respeita a autoria e dá o crédito.' },
      { id: 'd', text: 'Trabalhar horas sem pausa para os olhos.', porque: 'Cuidar do corpo também é parte do perfil.' },
    ]},
    explanation: 'Criatividade, curiosidade, paciência, organização e respeito à autoria.',
  },
  {
    id: 'HM090-F-Q4', type: 'matching',
    requisitos: ['HM090-4.1'],
    prompt: 'Ligue cada carreira ao trabalho dela.',
    data: { pairs: [
      { left: 'Ilustrador', right: 'Desenha para livros e revistas' },
      { left: 'Artista de jogos', right: 'Cria personagens e cenários de jogo' },
      { left: 'Editor de vídeo', right: 'Monta as cenas gravadas' },
      { left: 'Artista de efeitos visuais', right: 'Cria o que a câmera não filma' },
    ]},
    explanation: 'Muitas carreiras, a mesma arte.',
  },
  {
    id: 'HM090-F-Q5', type: 'scenario',
    requisitos: ['HM090-5.1'],
    prompt: 'Um jogo do clube precisou de quem desenhasse, de quem programasse e de quem fizesse a música. O que isso mostra sobre a arte digital?',
    data: { scenarios: [
      { id: 'a', text: 'Que ela junta saberes diferentes.', correct: true },
      { id: 'b', text: 'Que ela só se faz com pressa.', porque: 'O tempo não tem a ver com os saberes que ela junta.' },
      { id: 'c', text: 'Que ela dispensa o desenho.', porque: 'O desenho foi um dos três saberes do jogo.' },
      { id: 'd', text: 'Que ela é sempre trabalho solitário.', porque: 'Foram três pessoas, cada uma com um saber.' },
    ]},
    explanation: 'Arte, programação e música: é multidisciplinar.',
  },
  {
    id: 'HM090-F-Q6', type: 'multiple_choice',
    requisitos: ['HM090-7.1'],
    prompt: 'O que deixa a arte digital tão diversificada?',
    data: { options: [
      { id: 'a', text: 'Imagem, som e movimento cabem no mesmo arquivo.', correct: true },
      { id: 'b', text: 'Ela tem uma regra só, que todo artista segue igual.', porque: 'Não há regra única: há centenas de jeitos de fazer.' },
      { id: 'c', text: 'Ela só existe em museus de poucos países.', porque: 'Ela está em toda tela, no mundo inteiro.' },
      { id: 'd', text: 'Ela precisa de um computador muito caro.', porque: 'Para começar, basta um celular.' },
    ]},
    explanation: 'Tudo vira arquivo, e tudo se mistura.',
  },
  {
    id: 'HM090-F-Q7', type: 'multiple_choice',
    requisitos: ['HM090-6.1'],
    prompt: 'O que acontece quando se aproxima a imagem de um fractal?',
    data: { options: [
      { id: 'a', text: 'Aparecem formas parecidas com a do todo.', correct: true },
      { id: 'b', text: 'A imagem vira quadradinhos de uma cor só.', porque: 'Isso é o pixel aparecer, e não a forma se repetir.' },
      { id: 'c', text: 'A imagem para de mudar e fica em branco.', porque: 'No fractal sempre aparecem formas novas.' },
      { id: 'd', text: 'A obra passa a responder ao toque.', porque: 'Responder ao toque é da arte interativa.' },
    ]},
    explanation: 'A forma se repete dentro de si, cada vez menor.',
  },
  {
    id: 'HM090-F-Q8', type: 'true_false',
    requisitos: ['HM090-6.1'],
    prompt: 'No computador, um fractal nasce de uma fórmula de matemática repetida muitas vezes.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', correct: true },
      { id: 'b', text: 'Falso', porque: 'É verdadeiro: a máquina repete a conta, e o artista escolhe cores e recorte.' },
    ]},
    explanation: 'Fórmula repetida, escolhas do artista.',
  },
  {
    id: 'HM090-F-Q9', type: 'scenario',
    requisitos: ['HM090-6.2'],
    prompt: 'Numa parede, a sombra de quem passa vira um passarinho que voa. Sem ninguém na frente, a parede fica parada. Que tipo de arte é?',
    data: { scenarios: [
      { id: 'a', text: 'Interativa.', correct: true },
      { id: 'b', text: 'Digigravura.', porque: 'Digigravura é impressão numerada, que não muda.' },
      { id: 'c', text: 'Pixel art.', porque: 'Pixel art é uma forma de desenhar, e não de responder.' },
      { id: 'd', text: 'Fotografia.', porque: 'Foto não responde a quem passa.' },
    ]},
    explanation: 'Só se completa com alguém participando.',
  },
  {
    id: 'HM090-F-Q10', type: 'multiple_choice',
    requisitos: ['HM090-6.3'],
    prompt: 'Qual destas é arte imersiva?',
    data: { options: [
      { id: 'a', text: 'Uma sala com a obra projetada nas paredes e no chão.', correct: true },
      { id: 'b', text: 'Um desenho pequeno impresso num cartão de aniversário.', porque: 'O cartão se olha de fora, sem entrar nele.' },
      { id: 'c', text: 'Uma foto na tela do celular, segura com a mão.', porque: 'A foto não envolve o corpo de quem olha.' },
      { id: 'd', text: 'Um ícone de aplicativo desenhado em vetor.', porque: 'Ícone é pequeno e plano, e não cerca ninguém.' },
    ]},
    explanation: 'Na imersiva, a pessoa entra na obra.',
  },
  {
    id: 'HM090-F-Q11', type: 'matching',
    requisitos: ['HM090-6.1', 'HM090-6.2', 'HM090-6.3'],
    prompt: 'Ligue cada obra ao tipo que mais a define.',
    data: { pairs: [
      { left: 'Espirais que se repetem a cada aproximação', right: 'Fractal' },
      { left: 'Chão que muda de cor onde se pisa', right: 'Interativa' },
      { left: 'Óculos que põem a pessoa dentro da obra', right: 'Imersiva' },
    ]},
    explanation: 'Forma, resposta e corpo.',
  },
  {
    id: 'HM090-F-Q12', type: 'multiple_choice',
    requisitos: ['HM090-9.1', 'HM090-9.2'],
    prompt: 'Qual é a diferença entre a pintura digital e a digigravura?',
    data: { options: [
      { id: 'a', text: 'A digigravura é a obra impressa em tiragem numerada.', correct: true },
      { id: 'b', text: 'A pintura digital é feita a óleo, sobre uma tela.', porque: 'A pintura digital é feita na tela do computador.' },
      { id: 'c', text: 'A digigravura é sempre um vídeo de poucos segundos.', porque: 'A digigravura é impressão, e não vídeo.' },
      { id: 'd', text: 'Não há diferença: são dois nomes da mesma coisa.', porque: 'Uma é a obra na tela; a outra, a impressão numerada.' },
    ]},
    explanation: 'Pinta-se na tela; imprime-se, numerado, na digigravura.',
  },
  {
    id: 'HM090-F-Q13', type: 'scenario',
    requisitos: ['HM090-9.1'],
    prompt: 'A Júlia pintou o céu numa camada e a árvore em outra. Errou a cor do céu. O que a pintura digital deixa ela fazer?',
    data: { scenarios: [
      { id: 'a', text: 'Mudar só o céu, sem estragar a árvore.', correct: true },
      { id: 'b', text: 'Nada: tem de começar a pintura de novo.', porque: 'As camadas existem justamente para isso.' },
      { id: 'c', text: 'Imprimir e pintar o céu por cima à mão.', porque: 'Dá para corrigir no programa, sem imprimir.' },
      { id: 'd', text: 'Apagar a árvore para chegar até o céu.', porque: 'Em camadas separadas, uma não estraga a outra.' },
    ]},
    explanation: 'Camadas separam o que se pinta.',
  },
  {
    id: 'HM090-F-Q14', type: 'multiple_choice',
    requisitos: ['HM090-9.3'],
    prompt: 'Para que serve um modelo feito em modelagem digital?',
    data: { options: [
      { id: 'a', text: 'Virar personagem de jogo, filme ou peça impressa.', correct: true },
      { id: 'b', text: 'Ser visto só de frente, como uma foto.', porque: 'O modelo 3D se vê de qualquer lado.' },
      { id: 'c', text: 'Tocar uma música no lugar das imagens.', porque: 'O modelo é um objeto, e não um som.' },
      { id: 'd', text: 'Guardar a cor de cada pixel da tela.', porque: 'O modelo guarda uma malha de pontos ligados.' },
    ]},
    explanation: 'O mesmo modelo serve a jogo, filme e impressora 3D.',
  },
  {
    id: 'HM090-F-Q15', type: 'true_false',
    requisitos: ['HM090-9.4'],
    prompt: 'Numa foto de jornal, apagar um objeto no programa sem avisar é só tratamento de imagem.',
    data: { options: [
      { id: 'a', text: 'Falso', correct: true },
      { id: 'b', text: 'Verdadeiro', porque: 'É falso: a foto que mostra o que aconteceu passa a mentir.' },
    ]},
    explanation: 'Tratar a luz, sim; mudar o que aconteceu, não.',
  },
  {
    id: 'HM090-F-Q16', type: 'multiple_choice',
    requisitos: ['HM090-9.5'],
    prompt: 'Quantos quadros por segundo o cinema costuma mostrar?',
    data: { options: [
      { id: 'a', text: '24', correct: true },
      { id: 'b', text: '2', porque: 'Com dois, o olho vê duas fotos, e não movimento.' },
      { id: 'c', text: '1', porque: 'Um quadro por segundo é uma sequência de fotos.' },
      { id: 'd', text: '500', porque: 'É muito mais do que o cinema usa.' },
    ]},
    explanation: 'Vinte e quatro no cinema; muitas vezes doze no desenho.',
  },
  {
    id: 'HM090-F-Q17', type: 'scenario',
    requisitos: ['HM090-9.5', 'HM090-9.6'],
    prompt: 'O Rui desenhou, um por um, quarenta quadros de uma bola quicando. A Eva filmou uma bola de verdade quicando. O que cada um fez?',
    data: { scenarios: [
      { id: 'a', text: 'Ele, uma animação; ela, um vídeo.', correct: true },
      { id: 'b', text: 'Os dois fizeram um vídeo.', porque: 'Ele não gravou: desenhou cada quadro.' },
      { id: 'c', text: 'Os dois fizeram uma animação.', porque: 'Ela não desenhou: gravou o que aconteceu.' },
      { id: 'd', text: 'Ele, um vídeo; ela, uma animação.', porque: 'É o contrário: quem desenha anima, quem grava filma.' },
    ]},
    explanation: 'Criar cada quadro é animar; gravar o que existiu é filmar.',
  },
  {
    id: 'HM090-F-Q18', type: 'multiple_choice',
    requisitos: ['HM090-9.7'],
    prompt: 'Qual destas é ciberart?',
    data: { options: [
      { id: 'a', text: 'Uma obra que pessoas de vários países constroem pela rede.', correct: true },
      { id: 'b', text: 'Um desenho a lápis fotografado e guardado no celular.', porque: 'Guardar no celular não faz a obra viver na rede.' },
      { id: 'c', text: 'Uma impressão numerada e assinada, em papel bom.', porque: 'Isso é digigravura.' },
      { id: 'd', text: 'Um boneco de argila exposto na vitrine de uma loja.', porque: 'Não é digital, e não depende da rede.' },
    ]},
    explanation: 'Ciberart vive no ciberespaço.',
  },
  {
    id: 'HM090-F-Q19', type: 'matching',
    requisitos: ['HM090-9.8', 'HM090-9.9'],
    prompt: 'Ligue cada obra à categoria dela.',
    data: { pairs: [
      { left: 'Personagem que se gira e se vê de costas', right: 'Arte 3D' },
      { left: 'Ilustração plana de um livro', right: 'Arte 2D' },
      { left: 'Cena transformada em imagem pela luz e pela câmera', right: 'Renderização 3D' },
    ]},
    explanation: 'Plana é 2D; com profundidade é 3D.',
  },
  {
    id: 'HM090-F-Q20', type: 'multiple_choice',
    requisitos: ['HM090-9.10'],
    prompt: 'O que distingue a pixel art?',
    data: { options: [
      { id: 'a', text: 'Cada pixel é escolhido de propósito, um a um.', correct: true },
      { id: 'b', text: 'Ela se amplia sem os quadradinhos aparecerem.', porque: 'Na pixel art, o quadradinho aparece, e é o desenho.' },
      { id: 'c', text: 'Ela é sempre feita com milhões de cores.', porque: 'Ela usa poucas cores, de propósito.' },
      { id: 'd', text: 'Ela é guardada como formas e curvas.', porque: 'Formas e curvas são o desenho vetorial.' },
    ]},
    explanation: 'Grade pequena, poucas cores, pixel escolhido.',
  },
  {
    id: 'HM090-F-Q21', type: 'true_false',
    requisitos: ['HM090-9.11'],
    prompt: 'Um logotipo feito em desenho vetorial perde qualidade quando é ampliado para uma faixa.',
    data: { options: [
      { id: 'a', text: 'Falso', correct: true },
      { id: 'b', text: 'Verdadeiro', porque: 'É falso: as formas são redesenhadas em qualquer tamanho.' },
    ]},
    explanation: 'Vetor serve do ícone à faixa.',
  },
  {
    id: 'HM090-F-Q22', type: 'matching',
    requisitos: ['HM090-9.12'],
    prompt: 'Ligue cada forma de arte digital ao que a define.',
    data: { pairs: [
      { left: 'Arte generativa', right: 'A obra nasce de regras num programa' },
      { left: 'Glitch art', right: 'O erro da imagem usado de propósito' },
      { left: 'Projeção mapeada', right: 'Vídeo encaixado nas janelas de um prédio' },
      { left: 'Realidade aumentada', right: 'A obra aparece por cima do mundo, no celular' },
    ]},
    explanation: 'Para explicar uma: o que é, como se faz e um exemplo.',
  },
  {
    id: 'HM090-F-Q23', type: 'scenario',
    requisitos: ['HM090-10.1'],
    prompt: 'A Sara postou um desenho num desafio de "um tema por dia" e recebeu dicas de outros artistas. O que a comunidade virtual fez por ela?',
    data: { scenarios: [
      { id: 'a', text: 'Mostrou a obra e trouxe comentários que ajudam.', correct: true },
      { id: 'b', text: 'Tirou dela a autoria do desenho para sempre.', porque: 'Postar não tira a autoria de ninguém.' },
      { id: 'c', text: 'Vendeu o desenho sem ela ficar sabendo.', porque: 'A comunidade divulgou, e não vendeu nada.' },
      { id: 'd', text: 'Nada: comunidade virtual não ajuda a arte.', porque: 'Ela mostra, ensina e comenta, de graça.' },
    ]},
    explanation: 'Divulgar, comentar, ensinar e desafiar.',
  },
  {
    id: 'HM090-F-Q24', type: 'multiple_choice',
    requisitos: ['HM090-11.1'],
    prompt: 'Qual ideia da arte contemporânea dá lugar à arte digital?',
    data: { options: [
      { id: 'a', text: 'A ideia e o processo valem tanto quanto o objeto.', correct: true },
      { id: 'b', text: 'Só vale como arte o que é pintado em tela de pano.', porque: 'Essa é a ideia antiga, que não caberia a arte digital.' },
      { id: 'c', text: 'O público deve só olhar, de longe e calado.', porque: 'Na arte contemporânea o público participa.' },
      { id: 'd', text: 'Cada obra precisa de um original único guardado.', porque: 'A obra digital nem tem original único, e vale.' },
    ]},
    explanation: 'Obra que é programa, que muda e que pede o público.',
  },
  {
    id: 'HM090-F-Q25', type: 'multiple_choice',
    requisitos: ['HM090-12.1'],
    prompt: 'Que arte nasceu da realidade virtual?',
    data: { options: [
      { id: 'a', text: 'A arte imersiva com óculos.', correct: true },
      { id: 'b', text: 'A digigravura numerada.', porque: 'A digigravura veio da gravura, e não da realidade virtual.' },
      { id: 'c', text: 'A pintura a óleo em tela.', porque: 'A pintura a óleo é bem mais antiga que o computador.' },
      { id: 'd', text: 'A escultura em madeira.', porque: 'Madeira não usa realidade virtual.' },
    ]},
    explanation: 'Cada invenção da ciência abre uma forma nova de arte.',
  },
  {
    id: 'HM090-F-Q26', type: 'scenario',
    requisitos: ['HM090-2.1'],
    prompt: 'Pesquisando a história da arte digital, o Davi acha um blog sem autor e a página de um museu com fontes. As duas dizem coisas diferentes. Em qual ele confia?',
    data: { scenarios: [
      { id: 'a', text: 'Na do museu, que tem autor e fontes.', correct: true },
      { id: 'b', text: 'No blog, porque apareceu primeiro.', porque: 'Aparecer primeiro não diz quem está certo.' },
      { id: 'c', text: 'No blog, porque é mais curto.', porque: 'Ser curto não faz uma página confiável.' },
      { id: 'd', text: 'Em nenhuma: inventa a resposta.', porque: 'Inventar é o contrário de pesquisar.' },
    ]},
    explanation: 'Autor, data e fontes decidem a confiança.',
  },
  {
    id: 'HM090-F-Q27', type: 'multiple_choice',
    requisitos: ['HM090-2.1'],
    prompt: 'Uma frase copiada de um site entra no relatório de pesquisa como?',
    data: { options: [
      { id: 'a', text: 'Entre aspas, com o nome de quem escreveu.', correct: true },
      { id: 'b', text: 'Como se fosse sua, sem dizer de onde veio.', porque: 'Isso é plágio.' },
      { id: 'c', text: 'Escrita em letra maiúscula, para chamar atenção.', porque: 'A letra não dá o crédito a ninguém.' },
      { id: 'd', text: 'Não entra: frase de fora é sempre proibida.', porque: 'Pode entrar, entre aspas e com o crédito.' },
    ]},
    explanation: 'Aspas e o nome do autor.',
  },
  {
    id: 'HM090-F-Q28', type: 'scenario',
    requisitos: ['HM090-8.1'],
    prompt: 'Para apresentar uma obra de arte digital ao instrutor, o que a Lara precisa dizer dela?',
    data: { scenarios: [
      { id: 'a', text: 'O nome da obra e o nome do autor.', correct: true },
      { id: 'b', text: 'Só que a imagem é bonita.', porque: 'Gosto não identifica a obra nem quem a fez.' },
      { id: 'c', text: 'O nome do site onde achou a imagem.', porque: 'O site não é o autor, e nem sempre é a fonte da obra.' },
      { id: 'd', text: 'Quantas curtidas a imagem teve.', porque: 'Curtida não diz de quem é a obra.' },
    ]},
    explanation: 'Obra e autor, e o link da fonte para conferir.',
  },
  {
    id: 'HM090-F-Q29', type: 'multiple_choice',
    requisitos: ['HM090-8.1'],
    prompt: 'Qual é a melhor fonte para conferir o nome e o autor de uma obra digital?',
    data: { options: [
      { id: 'a', text: 'A página do museu ou do próprio artista.', correct: true },
      { id: 'b', text: 'Um perfil anônimo que repostou a imagem.', porque: 'Quem repostou pode ter errado ou tirado o crédito.' },
      { id: 'c', text: 'Uma loja que vende a imagem em camisetas.', porque: 'A loja pode nem ter licença para usar a obra.' },
      { id: 'd', text: 'O nome que você imagina que a obra tem.', porque: 'Imaginar não é conferir.' },
    ]},
    explanation: 'A fonte oficial diz o nome e o autor de verdade.',
  },
  {
    id: 'HM090-F-Q30', type: 'multiple_choice',
    requisitos: ['HM090-13.1', 'HM090-13.2', 'HM090-13.3', 'HM090-13.4'],
    prompt: 'Qual destes projetos é 100% de sua autoria?',
    data: { options: [
      { id: 'a', text: 'Uma animação com quadros que você desenhou.', correct: true },
      { id: 'b', text: 'Um vídeo com a música de um cantor famoso.', porque: 'A música é de outro artista.' },
      { id: 'c', text: 'Uma foto baixada e tratada no programa.', porque: 'A foto baixada é de quem a tirou.' },
      { id: 'd', text: 'Um desenho feito com o clipart do programa.', porque: 'O clipart não foi você que desenhou.' },
    ]},
    explanation: 'Tudo o que aparece na obra foi você que fez.',
  },
  {
    id: 'HM090-F-Q31', type: 'true_false',
    requisitos: ['HM090-13.2'],
    prompt: 'Recortar e acertar a luz de uma foto que você mesmo tirou mantém a foto 100% sua.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', correct: true },
      { id: 'b', text: 'Falso', porque: 'É verdadeiro: o programa é ferramenta, e a foto continua sua.' },
    ]},
    explanation: 'Ferramenta não é autor.',
  },
  {
    id: 'HM090-F-Q32', type: 'scenario',
    requisitos: ['HM090-13.4'],
    prompt: 'Na animação quadro a quadro, o boneco pula de um lado da tela para o outro de repente. O que ajuda o Tiago a desenhar o quadro do meio?',
    data: { scenarios: [
      { id: 'a', text: 'Ligar o papel de cebola e ver o quadro de antes.', correct: true },
      { id: 'b', text: 'Apagar todos os quadros e começar de novo.', porque: 'Basta desenhar o quadro do meio, vendo o de antes.' },
      { id: 'c', text: 'Pôr uma música mais alta por cima.', porque: 'Música não suaviza o movimento.' },
      { id: 'd', text: 'Baixar um quadro pronto da internet.', porque: 'Aí a animação deixa de ser 100% dele.' },
    ]},
    explanation: 'O papel de cebola mostra o de antes, para andar só um pouco.',
  },
  {
    id: 'HM090-F-Q33', type: 'scenario',
    requisitos: ['HM090-13.3'],
    prompt: 'A Mel vai fazer dois projetos e quer filmar a irmã do colega no vídeo. O que ela faz antes de gravar?',
    data: { scenarios: [
      { id: 'a', text: 'Pede licença à menina e aos pais dela.', correct: true },
      { id: 'b', text: 'Grava escondido, para sair natural.', porque: 'Aparecer na obra é escolha de quem aparece.' },
      { id: 'c', text: 'Grava e pede licença depois de publicar.', porque: 'A licença vem antes.' },
      { id: 'd', text: 'Troca o vídeo por um desenho copiado.', porque: 'Copiar tira a autoria do projeto.' },
    ]},
    explanation: 'Licença antes, e dos pais quando é criança.',
  },
];
