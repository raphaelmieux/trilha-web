import type { Module } from '../../types';

/*
 * AP064 módulo 1 — as seis definições do requisito 2 que falam de imagem:
 * Bitmap Image (2.1), Resolution (2.14), JPEG (2.12), PNG (2.13), GIF (2.15)
 * e Animation (2.2).
 *
 * O documento oficial escreve os termos em inglês, e a lição os ensina como
 * eles aparecem nos programas: o nome em inglês, explicado em português. A
 * ordem é a do caminho de quem monta uma página: primeiro o que uma imagem é
 * (pontos), depois quantos pontos ela tem, depois em que formato guardá-la, e
 * por fim a imagem que se mexe.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">Toda foto da tela é feita de pontos</h2>
<p class="mb-3">Chegue bem perto da tela, ou amplie muito uma foto, e ela vira
um quadriculado de quadradinhos, cada um de uma cor só. Cada quadradinho é um
<strong>pixel</strong>, e a imagem guardada assim, ponto por ponto, se chama
<strong>bitmap</strong> — "mapa de bits", em inglês. A foto do celular, o
print da tela e o desenho feito num programa de pintura são bitmaps.</p>
<p class="mb-3">O bitmap guarda a cor de cada ponto e mais nada. Por isso ele
não cresce bem: ampliado, cada ponto vira um quadrado maior, e a borda das
letras e dos desenhos fica em degraus — o <strong>serrilhado</strong>. O
contrário dele é a imagem <strong>vetorial</strong>, que guarda formas (um
círculo aqui, uma linha ali) e se redesenha em qualquer tamanho. Logotipo e
ícone costumam ser vetoriais; foto é sempre bitmap.</p>

<h3 class="font-bold mt-4 mb-2">Resolution: quantos pontos a imagem tem</h3>
<p class="mb-3"><strong>Resolução</strong> é a quantidade de pontos de uma
imagem, escrita como largura por altura: uma foto de 1920 × 1080 tem 1920
pontos de lado e 1080 de altura. Mais pontos guardam mais detalhe — e pesam
mais.</p>
<p class="mb-3">Numa página, a resolução certa é a do lugar onde a imagem vai
aparecer. Uma foto de celular tem uns 4000 pontos de largura; posta numa
página em que ela aparece com 800, o visitante baixa cinco vezes mais do que
vê. No celular dele, com o plano de dados acabando, a página demora e às vezes
nem abre.</p>
<p class="mb-3">Para impressão a conta é outra, e usa os pontos por polegada
(ppi ou dpi): uma foto bonita na tela pode sair borrada no papel, porque o
papel pede muito mais pontos no mesmo tamanho.</p>

<h3 class="font-bold mt-4 mb-2">Os três formatos da web</h3>
<p class="mb-3">O formato é o jeito de guardar os pontos num arquivo, e cada um
escolhe o que jogar fora para o arquivo ficar leve.</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>JPEG</strong> (ou JPG) é o formato das <strong>fotos</strong>. Ele
compacta jogando fora detalhes que o olho mal percebe, e com isso a foto fica
muito leve. O preço: cada vez que se salva de novo, perde mais um pouco, e não
tem fundo transparente. Em letra e desenho de traço limpo ele borra as
bordas.</li>
<li><strong>PNG</strong> guarda <strong>sem perder nada</strong> e aceita
<strong>fundo transparente</strong>. É o formato do logotipo que vai em cima
de uma cor, do print de tela e do desenho com letra. Em foto ele fica pesado,
porque guarda cada ponto exatamente.</li>
<li><strong>GIF</strong> tem só <strong>256 cores</strong>, o que serve para
desenho simples e estraga foto. O que o mantém vivo é outra coisa: ele guarda
vários quadros num arquivo só, e por isso é o formato das
<strong>animações curtas</strong> que se repetem.</li>
</ul>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> foto vai em JPEG; logotipo,
ícone e print vão em PNG; a animaçãozinha que se repete vai em GIF. E toda
imagem entra na página do tamanho em que vai aparecer.</p>
</div>
`;

const conteudo_L2 = `
<h2 class="text-xl font-bold mb-3">Animação é uma sequência de quadros</h2>
<p class="mb-3">Um desenho animado é feito de muitos desenhos parados, um
pouco diferentes um do outro, mostrados tão depressa que o olho vê movimento.
Na web, <strong>animação</strong> é isso: qualquer coisa que muda na tela com o
tempo sem ninguém mudar a página — um ícone que gira enquanto carrega, um botão
que cresce quando o mouse passa, um menu que desliza.</p>

<h3 class="font-bold mt-4 mb-2">Quatro jeitos de animar uma página</h3>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>GIF animado</strong>: os quadros vêm prontos dentro de uma imagem,
e o navegador os mostra em sequência, em laço. É o mais simples, e o mais
pesado: cada quadro é uma imagem inteira.</li>
<li><strong>CSS</strong>: a folha de estilo diz que uma cor, um tamanho ou uma
posição muda de um valor para outro em tantos segundos. É leve, porque quem
desenha os quadros é o próprio navegador.</li>
<li><strong>JavaScript</strong>: o programa da página muda o que aparece a cada
instante. É o caminho quando a animação depende do que a pessoa faz — um jogo,
um gráfico que cresce conforme se rola a página.</li>
<li><strong>Vídeo</strong>: para movimento longo e de verdade, como a
gravação do acampamento, o formato é vídeo, e não animação de página.</li>
</ul>

<h3 class="font-bold mt-4 mb-2">Animação boa é a que ajuda</h3>
<p class="mb-3">A animação existe para dizer alguma coisa: "isto está
carregando", "isto é clicável", "o menu abriu daqui". Quando ela só enfeita,
atrapalha: o olho é puxado para o que se mexe, e quem queria ler o horário da
reunião fica olhando o logotipo girar.</p>
<p class="mb-3">E há quem passe mal com movimento na tela — tontura, dor de
cabeça. Os sistemas têm uma opção para pedir menos movimento, e a página bem
feita obedece: no CSS, a regra <code>prefers-reduced-motion</code> desliga as
animações para quem pediu.</p>
<p class="mb-3">Nada pisca mais de três vezes por segundo. Luz piscando nesse
ritmo pode provocar convulsão em quem tem epilepsia, e é uma das poucas regras
de acessibilidade que protege a saúde de alguém, e não só o conforto.</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> animação é mudança com o
tempo; GIF traz os quadros prontos, CSS e JavaScript deixam o navegador
desenhar. Use para explicar, nunca para piscar.</p>
</div>
`;

export const modulo1: Module = {
  code: 'AP064.1',
  title: 'Imagens e movimento na web',
  description: 'Bitmap, resolução, os três formatos de imagem da web e a animação.',
  lessons: [
    {
      code: 'AP064.1-L1',
      title: 'Bitmap, resolução e os três formatos da web',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: ['AP064-2.1', 'AP064-2.14', 'AP064-2.12', 'AP064-2.13', 'AP064-2.15'],
      perguntas: 5,
      questions: [
        {
          id: 'AP064.1-L1-Q1', type: 'multiple_choice',
          prompt: 'O que é uma imagem bitmap?',
          data: { options: [
            { id: 'a', text: 'Uma imagem guardada ponto por ponto.', correct: true },
            { id: 'b', text: 'Uma imagem que guarda formas, como círculos e linhas, e cresce sem perder qualidade.',
              porque: 'Essa é a imagem vetorial. O bitmap guarda a cor de cada ponto, e por isso serrilha quando cresce.' },
            { id: 'c', text: 'Uma imagem que só existe dentro de um mapa.',
              porque: 'O "map" do nome é de "mapa de bits": a lista de pontos da imagem, e não um mapa de lugares.' },
            { id: 'd', text: 'Uma imagem que se mexe sozinha na página.',
              porque: 'Imagem que se mexe é animação. Bitmap diz como a imagem é guardada, e não se ela se mexe.' },
          ]},
          explanation: 'Foto, print e desenho de programa de pintura são bitmaps: cada pixel guarda a sua cor.',
        },
        {
          id: 'AP064.1-L1-Q2', type: 'multiple_choice',
          prompt: 'Uma foto de 4000 pontos de largura vai aparecer numa página com 800. O que acontece se ela entrar como está?',
          data: { options: [
            { id: 'a', text: 'O visitante baixa muito mais do que vê.', correct: true },
            { id: 'b', text: 'A foto aparece cinco vezes maior e sai pela lateral da página inteira.',
              porque: 'A página a mostra no tamanho do lugar dela. O problema é o peso que viaja, e não o tamanho na tela.' },
            { id: 'c', text: 'A foto fica serrilhada.',
              porque: 'Serrilhado é de imagem pequena esticada. Aqui sobra ponto, e o que sobra é peso.' },
            { id: 'd', text: 'Nada: o navegador manda só os pontos que cabem no lugar dela.',
              porque: 'O arquivo viaja inteiro. É por isso que a imagem entra na página do tamanho em que vai aparecer.' },
          ]},
          explanation: 'A resolução certa para a página é a do lugar onde a imagem aparece.',
        },
        {
          id: 'AP064.1-L1-Q3', type: 'matching',
          prompt: 'Ligue cada imagem ao formato que serve a ela.',
          data: { pairs: [
            { left: 'A foto da fogueira do acampamento', right: 'JPEG' },
            { left: 'O logotipo do clube em cima de uma faixa verde', right: 'PNG' },
            { left: 'Um ícone de bandeira que balança sem parar', right: 'GIF' },
          ]},
          explanation: 'Foto em JPEG, logotipo com fundo transparente em PNG, animação curta em GIF.',
        },
        {
          id: 'AP064.1-L1-Q4', type: 'multiple_choice',
          prompt: 'Por que o logotipo do clube, posto em cima de uma faixa colorida, deve ir em PNG?',
          data: { options: [
            { id: 'a', text: 'Porque o PNG aceita fundo transparente.', correct: true },
            { id: 'b', text: 'Porque o PNG é sempre o arquivo mais leve de todos os formatos, em qualquer imagem.',
              porque: 'Em foto o PNG é pesado. Ele vence no logotipo pela transparência e pelas bordas sem borrão.' },
            { id: 'c', text: 'Porque só o PNG funciona no navegador do celular.',
              porque: 'Os três formatos funcionam em qualquer navegador. A escolha é pelo que cada um guarda bem.' },
            { id: 'd', text: 'Porque o PNG faz o logotipo se mexer.',
              porque: 'Quem guarda animação é o GIF. O PNG é uma imagem parada.' },
          ]},
          explanation: 'Em JPEG o logotipo chegaria dentro de um retângulo branco e com as bordas borradas.',
        },
        {
          id: 'AP064.1-L1-Q5', type: 'true_false',
          prompt: 'Salvar a mesma foto em JPEG várias vezes seguidas faz ela perder um pouco de qualidade a cada vez.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: o JPEG compacta jogando detalhes fora, e cada nova compactação joga mais um pouco.' },
          ]},
          explanation: 'Por isso se guarda o original e se exporta o JPEG uma vez, no fim.',
        },
        {
          id: 'AP064.1-L1-Q6', type: 'multiple_choice',
          prompt: 'O que estraga uma foto guardada em GIF?',
          data: { options: [
            { id: 'a', text: 'O GIF só tem 256 cores.', correct: true },
            { id: 'b', text: 'O GIF não abre em nenhum navegador moderno, e a página fica com um buraco no lugar.',
              porque: 'O GIF abre em todo navegador. O que ele não tem é cor bastante para uma foto.' },
            { id: 'c', text: 'O GIF transforma a foto em vetor.',
              porque: 'GIF é bitmap, como JPEG e PNG. O problema dele em foto é o número de cores.' },
            { id: 'd', text: 'O GIF obriga a foto a se mexer.',
              porque: 'O GIF pode ter um quadro só. Ele aceita animação, mas não obriga.' },
          ]},
          explanation: 'Uma foto tem milhares de tons; com 256, o céu vira faixas e o rosto vira manchas.',
        },
        {
          id: 'AP064.1-L1-Q7', type: 'multiple_choice',
          prompt: 'Uma foto aparece bonita na tela e sai borrada impressa no tamanho de uma folha. Por quê?',
          data: { options: [
            { id: 'a', text: 'O papel pede mais pontos por polegada.', correct: true },
            { id: 'b', text: 'A impressora troca o formato da foto de JPEG para GIF antes de imprimir.',
              porque: 'A impressora não troca formato. Faltam pontos para o tamanho do papel.' },
            { id: 'c', text: 'A tela mostra cores que o papel não tem.',
              porque: 'Isso muda a cor, e não a nitidez. O borrão é falta de pontos.' },
            { id: 'd', text: 'A foto é vetorial.',
              porque: 'Foto é sempre bitmap. Se fosse vetorial, não borraria em tamanho nenhum.' },
          ]},
          explanation: 'A resolução que serve à tela pode não servir ao papel: impressão pede muito mais pontos no mesmo tamanho.',
        },
        {
          id: 'AP064.1-L1-Q8', type: 'multiple_choice',
          prompt: 'O que é a resolução de uma imagem?',
          data: { options: [
            { id: 'a', text: 'Quantos pontos ela tem de largura e de altura.', correct: true },
            { id: 'b', text: 'Quantas vezes ela foi salva desde que a foto foi tirada pelo celular.',
              porque: 'Isso não muda a resolução. Resolução é a contagem de pontos, como 1920 × 1080.' },
            { id: 'c', text: 'O formato do arquivo, como JPEG ou PNG.',
              porque: 'Formato é o jeito de guardar. Resolução é quantos pontos há para guardar.' },
            { id: 'd', text: 'Quantas cores ela usa.',
              porque: 'Número de cores é outra medida. Resolução conta os pontos.' },
          ]},
          explanation: 'Uma foto de 1920 × 1080 tem 1920 pontos de largura e 1080 de altura.',
        },
      ],
    },
    {
      code: 'AP064.1-L2',
      title: 'Animação na web',
      type: 'theory',
      content: conteudo_L2,
      requirementCodes: ['AP064-2.2'],
      perguntas: 5,
      questions: [
        {
          id: 'AP064.1-L2-Q1', type: 'multiple_choice',
          prompt: 'O que é animação numa página?',
          data: { options: [
            { id: 'a', text: 'O que muda na tela com o tempo, sozinho.', correct: true },
            { id: 'b', text: 'Qualquer imagem colorida que aparece no meio do texto da página.',
              porque: 'Imagem colorida parada não é animação. Animação é mudança com o tempo.' },
            { id: 'c', text: 'Uma página que se carrega de novo.',
              porque: 'Recarregar troca a página inteira. Animação muda uma parte dela sem recarregar.' },
            { id: 'd', text: 'Um link que leva a um vídeo.',
              porque: 'O link leva a outro lugar. A animação acontece na própria página.' },
          ]},
          explanation: 'Um ícone que gira, um botão que cresce, um menu que desliza: tudo é animação.',
        },
        {
          id: 'AP064.1-L2-Q2', type: 'matching',
          prompt: 'Ligue cada jeito de animar ao que ele faz.',
          data: { pairs: [
            { left: 'GIF animado', right: 'Traz os quadros prontos dentro da imagem' },
            { left: 'CSS', right: 'Muda cor, tamanho ou posição em tantos segundos' },
            { left: 'JavaScript', right: 'Muda a tela conforme o que a pessoa faz' },
            { left: 'Vídeo', right: 'Mostra movimento longo, gravado' },
          ]},
          explanation: 'O GIF já vem desenhado; no CSS e no JavaScript quem desenha cada quadro é o navegador.',
        },
        {
          id: 'AP064.1-L2-Q3', type: 'multiple_choice',
          prompt: 'O botão de inscrição deve crescer um pouco quando o mouse passa por cima. Qual é o jeito mais leve?',
          data: { options: [
            { id: 'a', text: 'Uma regra de CSS.', correct: true },
            { id: 'b', text: 'Um GIF animado do botão crescendo, posto no lugar do botão de verdade.',
              porque: 'O GIF pesa mais e cresce sem parar, com ou sem mouse. O CSS muda só quando o mouse passa.' },
            { id: 'c', text: 'Um vídeo do botão.',
              porque: 'Vídeo é para movimento gravado e longo. Um botão que cresce é uma mudança de estilo.' },
            { id: 'd', text: 'Recarregar a página.',
              porque: 'Recarregar troca tudo. O efeito de passar o mouse acontece sem recarregar nada.' },
          ]},
          explanation: 'Com CSS, quem desenha a mudança é o próprio navegador, e nada a mais precisa ser baixado.',
        },
        {
          id: 'AP064.1-L2-Q4', type: 'true_false',
          prompt: 'Toda animação deixa uma página mais fácil de usar.',
          data: { options: [
            { id: 'a', text: 'Falso', correct: true },
            { id: 'b', text: 'Verdadeiro', porque: 'Animação que só enfeita puxa o olho para longe do que a pessoa veio ler.' },
          ]},
          explanation: 'Animação boa diz alguma coisa: carregando, clicável, o menu abriu daqui.',
        },
        {
          id: 'AP064.1-L2-Q5', type: 'multiple_choice',
          prompt: 'Para que serve a regra prefers-reduced-motion no CSS?',
          data: { options: [
            { id: 'a', text: 'Para desligar animações de quem pediu menos movimento.', correct: true },
            { id: 'b', text: 'Para deixar todas as animações da página mais rápidas no celular.',
              porque: 'Ela não acelera nada. Ela atende a quem pediu ao sistema para ver menos movimento.' },
            { id: 'c', text: 'Para transformar um GIF em vídeo.',
              porque: 'Ela não converte formato. É uma pergunta ao sistema sobre a preferência de quem usa.' },
            { id: 'd', text: 'Para esconder as imagens da página.',
              porque: 'As imagens continuam. O que muda é o movimento.' },
          ]},
          explanation: 'Há quem sinta tontura com movimento na tela, e o sistema deixa pedir menos. A página bem feita obedece.',
        },
        {
          id: 'AP064.1-L2-Q6', type: 'multiple_choice',
          prompt: 'Por que nada na página deve piscar mais de três vezes por segundo?',
          data: { options: [
            { id: 'a', text: 'Pode provocar convulsão em quem tem epilepsia.', correct: true },
            { id: 'b', text: 'Porque o navegador trava quando a animação passa de três quadros por segundo.',
              porque: 'O navegador mostra animações muito mais rápidas. O limite protege a saúde de quem olha.' },
            { id: 'c', text: 'Porque gasta a bateria do celular.',
              porque: 'Pode gastar, mas a regra existe por outro motivo, mais sério: a saúde.' },
            { id: 'd', text: 'Porque o GIF não aceita mais de três quadros.',
              porque: 'O GIF aceita muitos quadros. A regra é de acessibilidade.' },
          ]},
          explanation: 'Luz piscando nesse ritmo pode provocar crise em quem tem epilepsia fotossensível.',
        },
        {
          id: 'AP064.1-L2-Q7', type: 'multiple_choice',
          prompt: 'O clube quer mostrar na página os melhores momentos do campori, com dois minutos de gravação. Qual formato?',
          data: { options: [
            { id: 'a', text: 'Vídeo.', correct: true },
            { id: 'b', text: 'Um GIF animado com todos os quadros da gravação inteira.',
              porque: 'Dois minutos em GIF dariam um arquivo enorme e sem som. Movimento longo é vídeo.' },
            { id: 'c', text: 'Uma animação de CSS.',
              porque: 'O CSS muda estilo de elementos; ele não reproduz uma gravação.' },
            { id: 'd', text: 'Uma foto em PNG.',
              porque: 'Uma foto é parada. A gravação tem movimento e som.' },
          ]},
          explanation: 'Animação de página é para efeitos curtos; gravação de verdade vai como vídeo.',
        },
        {
          id: 'AP064.1-L2-Q8', type: 'multiple_choice',
          prompt: 'Qual destas animações ajuda quem usa a página?',
          data: { options: [
            { id: 'a', text: 'Um ícone que gira enquanto a inscrição é enviada.', correct: true },
            { id: 'b', text: 'O logotipo girando sem parar no alto da página enquanto se lê o texto.',
              porque: 'Ela não diz nada e puxa o olho para longe do texto.' },
            { id: 'c', text: 'O texto do horário piscando em vermelho.',
              porque: 'Piscar atrapalha a leitura e pode fazer mal a quem tem epilepsia.' },
            { id: 'd', text: 'As letras do título pulando uma por uma.',
              porque: 'É enfeite: o título não fica mais fácil de ler por pular.' },
          ]},
          explanation: 'O ícone que gira diz "estou trabalhando, espere", e evita o segundo clique no botão.',
        },
      ],
    },
  ],
};
