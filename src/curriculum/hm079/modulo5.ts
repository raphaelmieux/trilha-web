import type { Module } from '../../types';

/*
 * HM079 módulo 5 — três desenhos à escolha.
 *
 * Requisito 9: completar três dos seis desenhos. O dono da plataforma decidiu
 * oferecer os seis, e cada um é um laboratório; a regra de "três" mora em
 * `gruposDeEscolha.ts`, e a tela da trilha a escreve no módulo.
 *
 * As três lições de teoria ensinam as técnicas que os desenhos pedem — guia e
 * régua, mão livre, detalhe, composição de cartaz, emblema e a passagem da foto
 * para o vetor — e não citam requisito nenhum: passar num questionário grava
 * "concluído" em todo requisito citado, e uma teoria que citasse os seis
 * desenhos os daria por feitos sem um traço. Quem cumpre o 9 são os
 * laboratórios.
 *
 * O emblema D1 é arte oficial do Clube de Desbravadores e não entra no
 * repositório: a lição fala de como um emblema assim se constrói sobre guias,
 * e o laboratório o desenha a partir dessa construção.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">Régua e linhas guia</h2>
<p class="mb-3">As <strong>réguas</strong> ficam na borda de cima e na da
esquerda da área de desenho e medem a posição de tudo. Das réguas se puxam as
<strong>linhas guia</strong>: linhas que aparecem na tela e não saem no
desenho, como os riscos de lápis que um desenhista faz antes de passar a
caneta.</p>
<p class="mb-3">Com a guia no lugar, os objetos <strong>grudam</strong> nela
quando se aproximam — o programa encaixa a borda ou o centro do objeto na
linha. É isso que deixa um desenho certo sem depender da firmeza da mão:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li>uma guia vertical no meio marca o <strong>eixo de simetria</strong>: o que
se desenha de um lado se espelha do outro;</li>
<li>guias horizontais marcam as <strong>alturas</strong> que se repetem — onde
começa o escudo, onde fica a faixa, onde termina a ponta;</li>
<li>a régua confere as <strong>medidas</strong>: se a faixa tem um terço da
altura do emblema, a régua mostra.</li>
</ul>
<p class="mb-3">Um emblema oficial, como o D1 do Clube de Desbravadores, é
construído assim: um eixo no centro, as alturas marcadas, e as formas apoiadas
nas guias. Desenhado no olho, ele sai torto; desenhado sobre guias, sai igual
toda vez.</p>

<h3 class="font-bold mt-4 mb-2">Mão livre</h3>
<p class="mb-3">A ferramenta de <strong>mão livre</strong> — o
<strong>lápis</strong> — desenha seguindo o mouse, o dedo ou a caneta da mesa
digitalizadora, como um lápis no papel. Ao soltar, o programa transforma o
traço num caminho com nós, e o traço continua sendo vetor: dá para mudar a cor,
a espessura e o tamanho depois.</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li>a <strong>suavização</strong> tira o tremido da mão: quanto mais alta, mais
o traço fica liso e menos ele segue cada tremidinha;</li>
<li><strong>simplificar</strong> o caminho depois tira nós sobrando, e o traço
fica mais leve sem mudar de forma;</li>
<li>a diferença para a <strong>caneta</strong>: com a caneta se põe cada nó de
propósito; com o lápis se desenha o gesto, e os nós vêm sozinhos.</li>
</ul>
<p class="mb-3">Mão livre é boa para o que tem gesto: uma assinatura, folhas, o
contorno solto de um bicho, uma letra feita à mão.</p>
`;

const conteudo_L2 = `
<h2 class="text-xl font-bold mb-3">Detalhe</h2>
<p class="mb-3">Um animal desenhado com uma forma só é uma silhueta. O que o faz
parecer vivo são os <strong>detalhes</strong>: formas menores por cima da
forma grande. O olho com um ponto de brilho, a sombra embaixo da barriga, as
listras, as penas, a textura do pelo.</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li>trabalhe <strong>do grande para o pequeno</strong>: primeiro o corpo, depois
as partes, por último os detalhes;</li>
<li>a <strong>ordem da pilha</strong> decide o que fica na frente: o brilho do
olho vai por cima do olho;</li>
<li>uma cor um pouco mais escura vira <strong>sombra</strong>, e uma mais clara
vira <strong>luz</strong>: três tons da mesma cor já dão volume;</li>
<li>o que se repete — escamas, penas — se desenha uma vez e se
<strong>duplica</strong>;</li>
<li>no fim, <strong>agrupe</strong> as partes, para o animal mudar de lugar
inteiro.</li>
</ul>

<h3 class="font-bold mt-4 mb-2">O cartaz de um evento</h3>
<p class="mb-3">O banner, a faixa e o cartaz têm uma tarefa só: alguém que passa
precisa entender, em poucos segundos, <strong>o que</strong> vai acontecer,
<strong>quando</strong> e <strong>onde</strong>.</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>hierarquia</strong>: o nome do evento é a coisa maior; a data e o
local vêm em seguida; o resto é menor;</li>
<li><strong>contraste</strong>: letra clara em fundo escuro ou o contrário — letra
amarela em fundo branco não se lê de longe;</li>
<li><strong>margem</strong>: nada encostado na borda, porque o corte da gráfica
não é perfeito e a faixa dobra na costura;</li>
<li><strong>pouco texto</strong>: o que não cabe numa olhada vai no folheto,
e não no cartaz.</li>
</ul>

<h3 class="font-bold mt-4 mb-2">O emblema do clube ou da unidade</h3>
<p class="mb-3">Um emblema vai ser usado pequeno, no crachá, e grande, na
bandeira. Por isso ele pede poucas cores, formas fortes e texto que se lê
pequeno. Antes de mandar para a gráfica, converta o texto em curvas: assim a
letra sai igual mesmo num computador que não tem a fonte instalada.</p>
`;

const conteudo_L3 = `
<h2 class="text-xl font-bold mb-3">Da foto ao vetor</h2>
<p class="mb-3">Uma foto é raster, e não tem formas para editar. Para
transformar o retrato de alguém num desenho vetorial há dois caminhos, e os
programas oferecem os dois.</p>

<h3 class="font-bold mt-4 mb-2">O rastreador de bitmap</h3>
<p class="mb-3">O <strong>rastreador de bitmap</strong> — no Inkscape,
"Vetorizar bitmap"; no Illustrator, "Rastreamento de imagem" — lê a foto e
desenha sozinho caminhos em volta das regiões de cor parecida. O resultado é um
punhado de formas de cor chapada, com cara de cartaz. Três controles mudam
tudo:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>cores</strong> (ou o limiar, no preto e branco): poucas cores dão
formas grandes e simples; muitas dão formas pequenas e um arquivo pesado;</li>
<li><strong>suavização</strong>: arredonda o serrilhado dos pixels da borda;</li>
<li><strong>manchas</strong>: descarta as regiões tão pequenas que só seriam
sujeira.</li>
</ul>

<h3 class="font-bold mt-4 mb-2">O decalque com transparência</h3>
<p class="mb-3">O outro caminho é desenhar por cima. A foto entra no desenho,
recebe um <strong>filtro de transparência</strong> — fica meio apagada, com a
opacidade baixa — e trava no lugar. Por cima dela, com a caneta, se contornam o
rosto, o cabelo, os olhos e a boca, cada um numa forma. É mais trabalho que o
rastreador, e o resultado tem os nós que você escolheu.</p>
<p class="mb-3">Os dois se juntam bem: o rastreador dá a mancha geral das cores, e
a caneta acerta o que ficou estranho, como o contorno do olho.</p>

<h3 class="font-bold mt-4 mb-2">De quem é o rosto</h3>
<p class="mb-3">Use uma foto sua, ou de alguém que deixou — e, se for de outra
criança ou adolescente, com a permissão de quem cuida dela. O rosto de uma
pessoa é dado pessoal: não se publica sem permissão, e a foto original não
precisa ir para lugar nenhum. Na plataforma, a foto é lida no seu navegador, e
não é enviada para o servidor.</p>
`;

export const modulo5: Module = {
  code: 'HM079.5',
  title: 'Três desenhos à escolha',
  description: 'As técnicas dos desenhos e seis desenhos, dos quais se completam três: o emblema D1, a mão livre, um animal, o cartaz de um evento, um rosto vetorizado e o emblema do clube.',
  lessons: [
    {
      code: 'HM079.5-L1',
      title: 'Linhas guia, régua e mão livre',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: [],
      perguntas: 4,
      questions: [
        {
          id: 'HM079.5-L1-Q1', type: 'multiple_choice',
          prompt: 'O que é uma linha guia?',
          data: { options: [
            { id: 'a', text: 'Uma linha que aparece na tela e não sai no desenho.', correct: true },
            { id: 'b', text: 'O contorno mais grosso do desenho.', porque: 'O contorno sai no desenho. A guia é só para orientar.' },
            { id: 'c', text: 'A primeira linha que se desenha com a caneta.', porque: 'A guia não é desenhada com a caneta: é puxada da régua.' },
            { id: 'd', text: 'Uma linha que o programa apaga sozinho.', porque: 'Ela fica lá até você tirar, só não sai no desenho final.' },
          ]},
          explanation: 'A guia é o risco de lápis do desenhista digital.',
        },
        {
          id: 'HM079.5-L1-Q2', type: 'scenario',
          prompt: 'O Caio quer que as duas asas do emblema fiquem iguais, uma de cada lado. O que ajuda?',
          data: { scenarios: [
            { id: 'a', text: 'Uma guia vertical no meio, como eixo de simetria.', correct: true },
            { id: 'b', text: 'Desenhar as duas no olho, com cuidado.', porque: 'No olho elas saem diferentes. A guia faz o eixo, e a asa se espelha nela.' },
            { id: 'c', text: 'Aumentar o zoom até 800%.', porque: 'O zoom ajuda a ver o detalhe, mas não garante que as duas fiquem iguais.' },
            { id: 'd', text: 'Usar a mão livre.', porque: 'A mão livre segue o gesto: é justamente o que não garante simetria.' },
          ]},
          explanation: 'O eixo no centro é a primeira guia de todo emblema simétrico.',
        },
        {
          id: 'HM079.5-L1-Q3', type: 'true_false',
          prompt: 'Com uma guia no lugar, os objetos grudam nela quando se aproximam.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: o programa encaixa a borda ou o centro do objeto na guia.' },
          ]},
          explanation: 'É o encaixe que deixa o desenho certo sem depender da mão.',
        },
        {
          id: 'HM079.5-L1-Q4', type: 'multiple_choice',
          prompt: 'Para que serve a régua da área de desenho?',
          data: { options: [
            { id: 'a', text: 'Para medir posições e puxar as guias.', correct: true },
            { id: 'b', text: 'Para desenhar linhas retas.', porque: 'Linha reta se desenha com a ferramenta de linha. A régua mede.' },
            { id: 'c', text: 'Para mudar a cor dos objetos.', porque: 'Cor é com o preenchimento e o contorno.' },
            { id: 'd', text: 'Para apagar o que ficou torto.', porque: 'A régua não apaga nada.' },
          ]},
          explanation: 'Das réguas saem as guias, e nelas se conferem as medidas.',
        },
        {
          id: 'HM079.5-L1-Q5', type: 'scenario',
          prompt: 'A Lia desenhou uma folha com o lápis e o traço saiu tremido. O que ela ajusta?',
          data: { scenarios: [
            { id: 'a', text: 'A suavização, ou simplifica o caminho depois.', correct: true },
            { id: 'b', text: 'A cor do contorno.', porque: 'A cor não muda o tremido. Quem o tira é a suavização.' },
            { id: 'c', text: 'O zoom.', porque: 'Ver de perto não alisa o traço.' },
            { id: 'd', text: 'Nada: traço de lápis é sempre tremido.', porque: 'A suavização existe justamente para isso.' },
          ]},
          explanation: 'Suavização alta segue menos a tremidinha; simplificar tira os nós sobrando.',
        },
        {
          id: 'HM079.5-L1-Q6', type: 'multiple_choice',
          prompt: 'Qual a diferença entre a caneta e o lápis?',
          data: { options: [
            { id: 'a', text: 'Na caneta se põe cada nó; no lápis os nós vêm do gesto.', correct: true },
            { id: 'b', text: 'Só a caneta faz vetor.', porque: 'O traço do lápis também vira um caminho vetorial.' },
            { id: 'c', text: 'O lápis só desenha retas.', porque: 'O lápis segue o mouse: faz curva, gesto, rabisco.' },
            { id: 'd', text: 'A caneta não deixa mudar a cor depois.', porque: 'As duas fazem caminhos com cor e espessura editáveis.' },
          ]},
          explanation: 'Caneta é precisão; lápis é gesto. As duas fazem vetor.',
        },
        {
          id: 'HM079.5-L1-Q7', type: 'true_false',
          prompt: 'Um traço feito com a ferramenta de mão livre continua sendo vetor: dá para mudar a espessura dele depois.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: ao soltar, o programa transforma o traço num caminho com nós.' },
          ]},
          explanation: 'Mão livre num editor vetorial faz caminho, e não pixel.',
        },
      ],
    },
    {
      code: 'HM079.5-L2',
      title: 'Detalhe, cartaz e emblema',
      type: 'theory',
      content: conteudo_L2,
      requirementCodes: [],
      perguntas: 4,
      questions: [
        {
          id: 'HM079.5-L2-Q1', type: 'ordering',
          prompt: 'Ordene os passos para desenhar uma coruja com detalhes.',
          data: { items: [
            { id: 'a', text: 'O corpo', order: 1 },
            { id: 'b', text: 'As asas e a cabeça', order: 2 },
            { id: 'c', text: 'Os olhos', order: 3 },
            { id: 'd', text: 'O brilho dos olhos', order: 4 },
            { id: 'e', text: 'Agrupar tudo', order: 5 },
          ]},
          explanation: 'Do grande para o pequeno, e agrupar no fim.',
        },
        {
          id: 'HM079.5-L2-Q2', type: 'scenario',
          prompt: 'O brilho do olho do animal sumiu atrás do olho. O que aconteceu?',
          data: { scenarios: [
            { id: 'a', text: 'Ele ficou embaixo do olho na ordem da pilha.', correct: true },
            { id: 'b', text: 'O brilho foi apagado.', porque: 'Ele ainda está lá: só ficou escondido pela forma de cima.' },
            { id: 'c', text: 'O programa não aceita formas pequenas.', porque: 'Aceita. O que decide o que aparece na frente é a ordem da pilha.' },
            { id: 'd', text: 'O brilho virou raster.', porque: 'Nada vira raster sozinho. É só a ordem dos objetos.' },
          ]},
          explanation: 'Trazer o brilho para a frente o põe por cima do olho.',
        },
        {
          id: 'HM079.5-L2-Q3', type: 'multiple_choice',
          prompt: 'O que um cartaz precisa dizer numa olhada?',
          data: { options: [
            { id: 'a', text: 'O que vai acontecer, quando e onde.', correct: true },
            { id: 'b', text: 'A história inteira do clube.', porque: 'Texto demais não se lê de passagem: vai no folheto.' },
            { id: 'c', text: 'O nome de todos os participantes.', porque: 'Isso não cabe numa olhada nem ajuda quem passa a decidir ir.' },
            { id: 'd', text: 'Só o desenho, sem texto.', porque: 'Sem data e local, quem viu não sabe aonde ir.' },
          ]},
          explanation: 'O quê, quando e onde: o resto é menor ou vai em outro lugar.',
        },
        {
          id: 'HM079.5-L2-Q4', type: 'scenario',
          prompt: 'No cartaz do campori, a data saiu em amarelo sobre fundo branco. Qual é o problema?',
          data: { scenarios: [
            { id: 'a', text: 'Falta contraste: de longe, a data some.', correct: true },
            { id: 'b', text: 'Amarelo não imprime.', porque: 'Imprime. O problema é o amarelo quase não se distinguir do branco.' },
            { id: 'c', text: 'A data devia ficar maior que o nome do evento.', porque: 'O nome é o maior. A data vem logo depois, e precisa se ler.' },
            { id: 'd', text: 'Nenhum: cor clara é mais bonita.', porque: 'Bonita ou não, se não se lê, o cartaz não cumpre a tarefa dele.' },
          ]},
          explanation: 'Letra clara em fundo escuro, ou o contrário.',
        },
        {
          id: 'HM079.5-L2-Q5', type: 'true_false',
          prompt: 'Num banner, deixar o texto encostado na borda é seguro, porque a gráfica corta exatamente na linha.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: o corte não é perfeito e a faixa dobra na costura. Por isso existe a margem.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'Nada importante encostado na borda.',
        },
        {
          id: 'HM079.5-L2-Q6', type: 'multiple_choice',
          prompt: 'Por que converter o texto do emblema em curvas antes de mandar para a gráfica?',
          data: { options: [
            { id: 'a', text: 'Para a letra sair igual num computador sem a fonte.', correct: true },
            { id: 'b', text: 'Para o arquivo ficar colorido.', porque: 'A cor não muda ao converter. Muda é não depender da fonte.' },
            { id: 'c', text: 'Para poder corrigir o texto depois.', porque: 'Convertido, o texto deixa de ser texto: corrigir fica mais difícil, e não mais fácil.' },
            { id: 'd', text: 'Porque a gráfica não aceita letras.', porque: 'Aceita, mas precisa da fonte. Em curvas, não precisa.' },
          ]},
          explanation: 'Em curvas, a letra vira forma, e a forma não depende da fonte instalada.',
        },
        {
          id: 'HM079.5-L2-Q7', type: 'scenario',
          prompt: 'O emblema da unidade tem oito cores e letras finas. Ele vai ser bordado pequeno no uniforme. O que muda?',
          data: { scenarios: [
            { id: 'a', text: 'Menos cores, formas mais fortes e letra que se lê pequena.', correct: true },
            { id: 'b', text: 'Nada: o vetor amplia e reduz sem perder.', porque: 'O vetor não perde nitidez, mas letra fina e muita cor não se leem pequenas, nem bordadas.' },
            { id: 'c', text: 'Mais cores, para chamar atenção.', porque: 'Pequeno, cor demais vira borrão.' },
            { id: 'd', text: 'Trocar o emblema por uma foto.', porque: 'Foto não se borda: o emblema precisa de forma e cor chapada.' },
          ]},
          explanation: 'Vetor não perde nitidez, mas o desenho precisa funcionar pequeno.',
        },
      ],
    },
    {
      code: 'HM079.5-L3',
      title: 'Da foto ao vetor',
      type: 'theory',
      content: conteudo_L3,
      requirementCodes: [],
      perguntas: 4,
      questions: [
        {
          id: 'HM079.5-L3-Q1', type: 'multiple_choice',
          prompt: 'O que faz o rastreador de bitmap?',
          data: { options: [
            { id: 'a', text: 'Lê a foto e desenha caminhos em volta das regiões de cor.', correct: true },
            { id: 'b', text: 'Aumenta a resolução da foto.', porque: 'Ele não mexe nos pixels: cria formas vetoriais a partir deles.' },
            { id: 'c', text: 'Imprime a foto em vetor.', porque: 'Ele não imprime. Ele transforma a foto em formas no desenho.' },
            { id: 'd', text: 'Procura fotos parecidas na internet.', porque: 'Rastrear aqui é contornar as cores da imagem, e não buscar outras.' },
          ]},
          explanation: 'No Inkscape é "Vetorizar bitmap"; no Illustrator, "Rastreamento de imagem".',
        },
        {
          id: 'HM079.5-L3-Q2', type: 'scenario',
          prompt: 'O rosto vetorizado saiu com milhares de formas minúsculas e o arquivo ficou pesado. O que ajustar?',
          data: { scenarios: [
            { id: 'a', text: 'Baixar o número de cores e descartar as manchas pequenas.', correct: true },
            { id: 'b', text: 'Aumentar o número de cores.', porque: 'Mais cores dá mais formas, ainda menores.' },
            { id: 'c', text: 'Aumentar a foto antes de rastrear.', porque: 'Uma foto maior tem mais pixels, e o rastreador faz mais formas.' },
            { id: 'd', text: 'Salvar em JPG.', porque: 'JPG é raster: acabaria com o vetor em vez de simplificá-lo.' },
          ]},
          explanation: 'Poucas cores dão formas grandes; o controle de manchas joga fora a sujeira.',
        },
        {
          id: 'HM079.5-L3-Q3', type: 'multiple_choice',
          prompt: 'Para que serve o filtro de transparência na foto, ao vetorizar um rosto?',
          data: { options: [
            { id: 'a', text: 'Para usá-la de molde e desenhar por cima com a caneta.', correct: true },
            { id: 'b', text: 'Para apagar o fundo da foto.', porque: 'A transparência deixa a foto toda meio apagada, e não só o fundo.' },
            { id: 'c', text: 'Para deixar a foto mais nítida.', porque: 'Ela fica mais apagada, e não mais nítida.' },
            { id: 'd', text: 'Para esconder o rosto de quem vê.', porque: 'Ela serve de molde enquanto se desenha, e depois sai.' },
          ]},
          explanation: 'Com a opacidade baixa, a foto vira o decalque e o traço novo aparece por cima.',
        },
        {
          id: 'HM079.5-L3-Q4', type: 'true_false',
          prompt: 'Rastreador e caneta podem ser usados juntos: um dá a mancha das cores, e a outra acerta os detalhes.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: o resultado do rastreador é vetor, e a caneta edita vetor.' },
          ]},
          explanation: 'O rastreador começa; a caneta termina.',
        },
        {
          id: 'HM079.5-L3-Q5', type: 'scenario',
          prompt: 'O Davi quer vetorizar a foto de um colega da unidade. O que ele faz antes?',
          data: { scenarios: [
            { id: 'a', text: 'Pede permissão ao colega e a quem cuida dele.', correct: true },
            { id: 'b', text: 'Nada: é só um desenho.', porque: 'O rosto é dado pessoal, mesmo virando desenho. Pedir permissão vem antes.' },
            { id: 'c', text: 'Publica a foto num grupo para todos aprovarem.', porque: 'Isso espalha o rosto antes da permissão: é o contrário do cuidado.' },
            { id: 'd', text: 'Usa uma foto da internet do colega.', porque: 'Ser fácil de achar não é ter permissão.' },
          ]},
          explanation: 'Rosto de pessoa só com permissão — e, de criança ou adolescente, de quem cuida dela.',
        },
        {
          id: 'HM079.5-L3-Q6', type: 'multiple_choice',
          prompt: 'Qual o resultado típico do rastreador com poucas cores?',
          data: { options: [
            { id: 'a', text: 'Formas grandes de cor chapada, com cara de cartaz.', correct: true },
            { id: 'b', text: 'Uma foto igual à original.', porque: 'Com poucas cores, os tons da foto viram poucas manchas.' },
            { id: 'c', text: 'Um desenho em preto e branco sempre.', porque: 'Preto e branco é uma opção, mas pode haver várias cores.' },
            { id: 'd', text: 'Um arquivo raster maior.', porque: 'O resultado é vetor, e com poucas cores fica leve.' },
          ]},
          explanation: 'É o estilo pôster: o rosto reconhecível em poucas manchas.',
        },
        {
          id: 'HM079.5-L3-Q7', type: 'true_false',
          prompt: 'Na plataforma, a foto do rosto é enviada para o servidor para ser vetorizada.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: a foto é lida no seu navegador e não vai para o servidor.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'O rosto não precisa ir para lugar nenhum para virar desenho.',
        },
      ],
    },
    {
      code: 'HM079.5-L4',
      title: 'Construindo o emblema D1 com guias e régua',
      type: 'lab',
      content: '',
      requirementCodes: ['HM079-9.1'],
      labType: 'emblema_d1',
    },
    {
      code: 'HM079.5-L5',
      title: 'Desenhando à mão livre',
      type: 'lab',
      content: '',
      requirementCodes: ['HM079-9.2'],
      labType: 'desenho_a_mao_livre',
    },
    {
      code: 'HM079.5-L6',
      title: 'Desenhando um animal em detalhe',
      type: 'lab',
      content: '',
      requirementCodes: ['HM079-9.3'],
      labType: 'animal_em_detalhe',
    },
    {
      code: 'HM079.5-L7',
      title: 'Criando o cartaz de um evento do clube',
      type: 'lab',
      content: '',
      requirementCodes: ['HM079-9.4'],
      labType: 'cartaz_do_evento',
    },
    {
      code: 'HM079.5-L8',
      title: 'Vetorizando a foto de um rosto',
      type: 'lab',
      content: '',
      requirementCodes: ['HM079-9.5'],
      labType: 'rosto_vetorizado',
    },
    {
      code: 'HM079.5-L9',
      title: 'Desenhando o emblema do clube',
      type: 'lab',
      content: '',
      requirementCodes: ['HM079-9.6'],
      labType: 'emblema_do_clube',
    },
  ],
};
