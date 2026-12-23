import type { Module } from '../../types';

/*
 * AP064 módulo 3 — as outras seis definições do requisito 2: quem cuida de um
 * site e quem escreve as regras dele (Webmaster 2.6, W3C 2.7, UX/UI 2.8), e
 * três peças que um site maior usa (Drop-Down Menu 2.4, MySQL 2.5, CMS 2.9).
 *
 * As duas lições se apoiam no site do clube, que é o exemplo de toda a
 * trilha: o módulo 6 constrói a página dinâmica dele, com cadastro guardado
 * num banco, e o 7 escreve o projeto. Aqui se dá nome ao que vai aparecer lá.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">Quem cuida, quem decide as regras, e para quem se faz</h2>

<h3 class="font-bold mt-4 mb-2">Webmaster</h3>
<p class="mb-3"><strong>Webmaster</strong> é quem cuida de um site depois que
ele está no ar: publica as notícias, troca a foto da diretoria, confere se os
links funcionam, renova o domínio e a hospedagem, faz cópia de segurança e
responde quando alguém avisa que uma página quebrou. Num site grande são
várias pessoas, cada uma com uma parte; no site do clube costuma ser uma só,
muitas vezes a mesma que fez o site.</p>
<p class="mb-3">O site sem webmaster envelhece calado: o calendário mostra o
campori do ano passado, e quem procura o horário da reunião desiste.</p>

<h3 class="font-bold mt-4 mb-2">W3C</h3>
<p class="mb-3">O <strong>W3C</strong> (World Wide Web Consortium) é a
organização que escreve as regras da web — os <strong>padrões</strong>. É ele
que diz o que cada tag do HTML significa e como o CSS deve funcionar, e por
isso uma página escrita pelas regras abre igual em navegadores de empresas
diferentes. Foi fundado em 1994 por Tim Berners-Lee, o mesmo que criou a web.
O W3C também escreve as regras de acessibilidade, as que dizem como uma página
deve servir a quem não enxerga ou não usa o mouse.</p>
<p class="mb-3">O W3C não aprova sites nem dá licença para ninguém: ele publica
as regras, e quem faz páginas as segue.</p>

<h3 class="font-bold mt-4 mb-2">UX e UI</h3>
<p class="mb-3">As duas siglas andam juntas e não são a mesma coisa.</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>UI</strong> (User Interface, interface do usuário) é o que se vê e
se toca: os botões, as cores, as letras, os ícones, o tamanho de cada coisa na
tela.</li>
<li><strong>UX</strong> (User Experience, experiência do usuário) é como é usar:
se a pessoa acha o que procura, se entende o que fazer, se consegue terminar a
inscrição sem travar, se sai satisfeita.</li>
</ul>
<p class="mb-3">Uma página pode ter UI bonita e UX ruim: tudo lindo, e o botão
de inscrição escondido no fim da página. E pode ter UI simples e UX ótima. Para
saber como está a UX não basta olhar: é preciso ver alguém de fora usando a
página, sem ajuda, e reparar onde ele trava.</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> o webmaster cuida do site no
ar; o W3C escreve as regras da web; a UI é o que se vê, e a UX é como é
usar.</p>
</div>
`;

const conteudo_L2 = `
<h2 class="text-xl font-bold mb-3">Três peças de um site maior</h2>

<h3 class="font-bold mt-4 mb-2">Drop-Down Menu: o menu que se abre</h3>
<p class="mb-3">O <strong>menu suspenso</strong> (drop-down, "que cai") mostra
só o título, e as opções aparecem embaixo quando se passa o mouse ou se toca
nele. No site do clube, "Unidades" pode abrir uma lista com Águia, Falcão,
Tucano e Onça. Ele economiza espaço, e esconde — por isso o que todo mundo
procura (o horário, o contato) não deve morar dentro de um.</p>
<p class="mb-3">No celular não existe passar o mouse: o menu precisa abrir no
toque. E quem navega pelo teclado precisa conseguir abri-lo com Enter e andar
pelas opções. Dá para fazer o menu com CSS, ou com o elemento
<code>&lt;select&gt;</code> num formulário, que é o menu suspenso dos
campos de escolha.</p>

<h3 class="font-bold mt-4 mb-2">MySQL: o banco de dados</h3>
<p class="mb-3">O <strong>MySQL</strong> é um <strong>sistema de banco de
dados</strong>: um programa que guarda informação organizada em tabelas, com
linhas e colunas, e a devolve quando alguém pergunta. É de código aberto e um
dos mais usados do mundo em sites. Ele roda no servidor, e é nele que a
página dinâmica guarda o que precisa: os membros cadastrados, as mensagens do
formulário de contato, as inscrições do campori.</p>
<p class="mb-3">Quem pergunta ao MySQL é o programa do servidor, numa linguagem
chamada <strong>SQL</strong>. A página do navegador nunca fala com o banco
diretamente: se falasse, qualquer visitante poderia ler e apagar os dados de
todo mundo.</p>

<h3 class="font-bold mt-4 mb-2">CMS: o site que se edita sem programar</h3>
<p class="mb-3">Um <strong>CMS</strong> (Content Management System, sistema de
gerenciamento de conteúdo) é um programa instalado no servidor que deixa
publicar e editar o site por um painel, como quem escreve num editor de texto:
escreve-se a notícia, escolhe-se a foto, aperta-se Publicar. O WordPress é o
CMS mais conhecido, e quase todos guardam o conteúdo num banco como o MySQL.</p>
<p class="mb-3">O CMS é o que deixa o secretário do clube trocar o calendário
sem saber HTML. O preço é cuidar dele: o CMS precisa ser atualizado, senão vira
porta de entrada para invasão, e cada complemento instalado é mais uma coisa a
atualizar.</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> o menu suspenso esconde
opções debaixo de um título; o MySQL guarda os dados em tabelas no servidor; o
CMS deixa editar o site por um painel, sem programar.</p>
</div>
`;

export const modulo3: Module = {
  code: 'AP064.3',
  title: 'As pessoas, as regras e as peças de um site',
  description: 'Webmaster, W3C e UX/UI; menu suspenso, MySQL e CMS.',
  lessons: [
    {
      code: 'AP064.3-L1',
      title: 'Webmaster, W3C e UX/UI',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: ['AP064-2.6', 'AP064-2.7', 'AP064-2.8'],
      perguntas: 5,
      questions: [
        {
          id: 'AP064.3-L1-Q1', type: 'multiple_choice',
          prompt: 'O que faz o webmaster do site do clube?',
          data: { options: [
            { id: 'a', text: 'Cuida do site depois que ele está no ar.', correct: true },
            { id: 'b', text: 'Escreve as regras que dizem o que cada tag do HTML significa em todos os navegadores.',
              porque: 'Quem escreve as regras da web é o W3C. O webmaster cuida de um site.' },
            { id: 'c', text: 'Fabrica os computadores que guardam o site.',
              porque: 'O webmaster cuida do conteúdo e do funcionamento do site, e não do equipamento.' },
            { id: 'd', text: 'Vende domínios para os clubes.',
              porque: 'Quem cuida dos domínios .br é o Registro.br. O webmaster renova o do seu site.' },
          ]},
          explanation: 'Publicar, atualizar, conferir links, renovar domínio, fazer cópia: é o trabalho de quem mantém o site vivo.',
        },
        {
          id: 'AP064.3-L1-Q2', type: 'multiple_choice',
          prompt: 'O site do clube ainda anuncia o campori do ano passado. O que faltou?',
          data: { options: [
            { id: 'a', text: 'Alguém cuidando do site, um webmaster.', correct: true },
            { id: 'b', text: 'Registrar o site no W3C para ele se atualizar sozinho a cada ano que passa.',
              porque: 'O W3C não registra nem atualiza sites. Site parado precisa de alguém que o mantenha.' },
            { id: 'c', text: 'Um domínio mais curto.',
              porque: 'O nome não muda o conteúdo. O conteúdo velho é falta de manutenção.' },
            { id: 'd', text: 'Trocar o formato das fotos para PNG.',
              porque: 'O formato das fotos não muda as datas escritas na página.' },
          ]},
          explanation: 'O site sem webmaster envelhece calado, e quem procura informação desiste.',
        },
        {
          id: 'AP064.3-L1-Q3', type: 'multiple_choice',
          prompt: 'O que é o W3C?',
          data: { options: [
            { id: 'a', text: 'A organização que escreve os padrões da web.', correct: true },
            { id: 'b', text: 'A empresa dona de todos os navegadores e de todos os sites do mundo inteiro.',
              porque: 'Ninguém é dono da web inteira. O W3C escreve regras que todos podem seguir.' },
            { id: 'c', text: 'Um apelido do www.',
              porque: 'W3 é apelido da World Wide Web; o W3C é o consórcio que escreve as regras dela.' },
            { id: 'd', text: 'Um formato de imagem.',
              porque: 'Os formatos de imagem são JPEG, PNG e GIF. O W3C é uma organização.' },
          ]},
          explanation: 'É por causa dos padrões do W3C que a mesma página abre igual em navegadores diferentes.',
        },
        {
          id: 'AP064.3-L1-Q4', type: 'true_false',
          prompt: 'Para um site entrar no ar, ele precisa ser aprovado pelo W3C.',
          data: { options: [
            { id: 'a', text: 'Falso', correct: true },
            { id: 'b', text: 'Verdadeiro', porque: 'O W3C só publica as regras. Ninguém pede aprovação a ele para colocar um site no ar.' },
          ]},
          explanation: 'Seguir os padrões é escolha de quem faz o site, e é o que faz ele funcionar em todo navegador.',
        },
        {
          id: 'AP064.3-L1-Q5', type: 'matching',
          prompt: 'Ligue cada frase ao que ela descreve.',
          data: { pairs: [
            { left: 'O botão é verde e tem letra grande', right: 'UI' },
            { left: 'A pessoa terminou a inscrição sem travar', right: 'UX' },
            { left: 'Publica as notícias e troca as fotos', right: 'Webmaster' },
            { left: 'Escreve como cada tag deve funcionar', right: 'W3C' },
          ]},
          explanation: 'A UI é o que se vê; a UX é como é usar; o webmaster cuida; o W3C escreve as regras.',
        },
        {
          id: 'AP064.3-L1-Q6', type: 'multiple_choice',
          prompt: 'A página de inscrição é muito bonita, mas o botão de enviar fica escondido no fim. Isso é problema de quê?',
          data: { options: [
            { id: 'a', text: 'De UX.', correct: true },
            { id: 'b', text: 'De UI, porque o problema está na cor do botão e no tamanho das letras.',
              porque: 'A aparência está boa. O problema é a pessoa não conseguir terminar o que veio fazer.' },
            { id: 'c', text: 'Do DNS.',
              porque: 'O DNS só traduz o nome. O botão escondido é problema de experiência.' },
            { id: 'd', text: 'Do formato das imagens.',
              porque: 'Imagens não escondem o botão. É a arrumação da página que atrapalha o uso.' },
          ]},
          explanation: 'UI bonita não garante UX boa: o que importa é a pessoa conseguir fazer o que veio fazer.',
        },
        {
          id: 'AP064.3-L1-Q7', type: 'multiple_choice',
          prompt: 'Qual é o jeito mais confiável de saber se a UX da página está boa?',
          data: { options: [
            { id: 'a', text: 'Ver alguém de fora usando, sem ajuda.', correct: true },
            { id: 'b', text: 'Perguntar a quem fez a página se ela achou fácil de usar depois de pronta.',
              porque: 'Quem fez sabe onde fica tudo, e por isso não trava onde os outros travam.' },
            { id: 'c', text: 'Contar quantas cores a página tem.',
              porque: 'Cor é UI. A experiência se vê com alguém usando.' },
            { id: 'd', text: 'Conferir se o domínio é curto.',
              porque: 'O nome ajuda a chegar, mas não diz nada sobre usar a página.' },
          ]},
          explanation: 'Onde a pessoa de fora para, hesita ou pergunta é onde a UX precisa melhorar.',
        },
        {
          id: 'AP064.3-L1-Q8', type: 'multiple_choice',
          prompt: 'Por que uma página escrita pelos padrões do W3C abre igual em navegadores de empresas diferentes?',
          data: { options: [
            { id: 'a', text: 'Os navegadores seguem as mesmas regras.', correct: true },
            { id: 'b', text: 'Porque o W3C manda uma cópia da página para cada navegador antes de ela abrir.',
              porque: 'O W3C não toca nas páginas. Ele escreve regras que os navegadores seguem.' },
            { id: 'c', text: 'Porque todos os navegadores são da mesma empresa.',
              porque: 'São de empresas diferentes. O que eles dividem são os padrões.' },
            { id: 'd', text: 'Porque as páginas são todas iguais.',
              porque: 'As páginas são diferentes; as regras de como lê-las é que são as mesmas.' },
          ]},
          explanation: 'Padrão comum é o que deixa quem escreve a página não precisar escrever uma versão para cada navegador.',
        },
      ],
    },
    {
      code: 'AP064.3-L2',
      title: 'Menu suspenso, MySQL e CMS',
      type: 'theory',
      content: conteudo_L2,
      requirementCodes: ['AP064-2.4', 'AP064-2.5', 'AP064-2.9'],
      perguntas: 5,
      questions: [
        {
          id: 'AP064.3-L2-Q1', type: 'multiple_choice',
          prompt: 'O que é um drop-down menu?',
          data: { options: [
            { id: 'a', text: 'Um menu cujas opções aparecem ao abrir.', correct: true },
            { id: 'b', text: 'Uma lista de todas as páginas do site escrita no rodapé, sempre aberta e à vista.',
              porque: 'Isso é uma lista aberta. O drop-down esconde as opções debaixo de um título.' },
            { id: 'c', text: 'Um banco de dados.',
              porque: 'Banco de dados é o MySQL. O drop-down é uma peça da tela.' },
            { id: 'd', text: 'Uma animação que cai do alto.',
              porque: '"Cair" no nome é das opções que aparecem embaixo do título, e não de uma animação.' },
          ]},
          explanation: 'Ele mostra só o título; as opções aparecem embaixo quando se abre.',
        },
        {
          id: 'AP064.3-L2-Q2', type: 'multiple_choice',
          prompt: 'O que não deve ficar escondido dentro de um menu suspenso no site do clube?',
          data: { options: [
            { id: 'a', text: 'O horário da reunião e o contato.', correct: true },
            { id: 'b', text: 'A lista com o nome de cada unidade do clube, que só alguns visitantes procuram.',
              porque: 'Isso cabe bem num menu suspenso. O que todo mundo procura deve estar à vista.' },
            { id: 'c', text: 'As fotos antigas do acampamento.',
              porque: 'Arquivo antigo pode ficar mais fundo. O que esconder no menu é o que se procura menos.' },
            { id: 'd', text: 'A história do clube.',
              porque: 'A história é lida por poucos e pode ficar num submenu.' },
          ]},
          explanation: 'O menu suspenso economiza espaço escondendo; o que quase todo mundo procura fica à vista.',
        },
        {
          id: 'AP064.3-L2-Q3', type: 'true_false',
          prompt: 'Um menu que só abre quando o mouse passa por cima funciona igual no celular.',
          data: { options: [
            { id: 'a', text: 'Falso', correct: true },
            { id: 'b', text: 'Verdadeiro', porque: 'No celular não existe passar o mouse. O menu precisa abrir no toque.' },
          ]},
          explanation: 'E quem usa o teclado precisa abrir o menu com Enter e andar pelas opções.',
        },
        {
          id: 'AP064.3-L2-Q4', type: 'multiple_choice',
          prompt: 'O que é o MySQL?',
          data: { options: [
            { id: 'a', text: 'Um sistema de banco de dados.', correct: true },
            { id: 'b', text: 'Um programa para desenhar as telas do site antes de escrever o código delas.',
              porque: 'Isso é uma ferramenta de design, como o Figma. O MySQL guarda dados.' },
            { id: 'c', text: 'Uma linguagem para escrever páginas.',
              porque: 'Página se escreve em HTML. O MySQL guarda dados em tabelas.' },
            { id: 'd', text: 'Um navegador.',
              porque: 'O navegador abre páginas. O MySQL roda no servidor e guarda informação.' },
          ]},
          explanation: 'Ele guarda informação em tabelas, com linhas e colunas, e a devolve quando o programa do servidor pergunta.',
        },
        {
          id: 'AP064.3-L2-Q5', type: 'multiple_choice',
          prompt: 'Por que a página do navegador nunca deve falar direto com o banco de dados?',
          data: { options: [
            { id: 'a', text: 'Qualquer visitante poderia ler e apagar tudo.', correct: true },
            { id: 'b', text: 'Porque o navegador não sabe mostrar números, e o banco guarda tudo em número.',
              porque: 'O navegador mostra números sem problema. O risco é dar a qualquer um acesso aos dados.' },
            { id: 'c', text: 'Porque o banco só funciona de madrugada.',
              porque: 'O banco funciona o tempo todo. A regra é de segurança.' },
            { id: 'd', text: 'Porque o MySQL é pago.',
              porque: 'O MySQL é de código aberto. A regra existe para proteger os dados.' },
          ]},
          explanation: 'Quem fala com o banco é o programa do servidor, que decide o que cada um pode ver.',
        },
        {
          id: 'AP064.3-L2-Q6', type: 'multiple_choice',
          prompt: 'O secretário do clube quer trocar o calendário do site sem aprender HTML. O que resolve?',
          data: { options: [
            { id: 'a', text: 'Um CMS, como o WordPress.', correct: true },
            { id: 'b', text: 'Um drop-down menu com o calendário escondido dentro dele para ninguém mexer.',
              porque: 'Esconder o calendário não deixa ninguém editá-lo. O CMS dá um painel para editar.' },
            { id: 'c', text: 'Um domínio novo.',
              porque: 'Trocar o nome não ajuda a editar. O CMS é o painel de edição.' },
            { id: 'd', text: 'O FTP.',
              porque: 'O FTP envia arquivos já escritos. Para editar sem HTML, é o CMS.' },
          ]},
          explanation: 'No CMS se escreve, escolhe-se a foto e aperta-se Publicar, como num editor de texto.',
        },
        {
          id: 'AP064.3-L2-Q7', type: 'true_false',
          prompt: 'Um CMS instalado e nunca atualizado pode virar porta de entrada para invasão.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: falhas conhecidas de versões antigas são as primeiras que os invasores tentam.' },
          ]},
          explanation: 'O CMS poupa o HTML e cobra manutenção: ele e cada complemento precisam ser atualizados.',
        },
        {
          id: 'AP064.3-L2-Q8', type: 'matching',
          prompt: 'Ligue cada peça ao que ela faz no site do clube.',
          data: { pairs: [
            { left: 'Drop-down menu', right: 'Abre a lista das unidades debaixo de "Unidades"' },
            { left: 'MySQL', right: 'Guarda os membros cadastrados em tabelas' },
            { left: 'CMS', right: 'Deixa publicar a notícia por um painel' },
          ]},
          explanation: 'Uma peça de tela, uma de guardar dados e uma de editar o site sem programar.',
        },
      ],
    },
  ],
};
