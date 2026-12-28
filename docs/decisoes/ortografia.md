# A ortografia

O corretor (VERO no Hunspell), as palavras do clube e o dicionário pessoal.

Este arquivo saiu do CLAUDE.md, que chegou a 748 KB e era lido inteiro em toda
sessão. As regras que valem para a plataforma inteira continuam lá; aqui fica
o porquê das decisões deste assunto, com as mesmas palavras de quando foram
tomadas. Decisão nova deste assunto entra aqui.

**O Word sublinha de vermelho o que o dicionário não conhece.** O dicionário é o
VERO, o do LibreOffice para o português do Brasil (`dictionary-pt`, LGPL-3.0 ou
MPL-2.0), lido pelo próprio Hunspell compilado para WebAssembly
(`hunspell-wasm`). Os dois caminhos óbvios não cabem, e foram medidos: o nspell,
em JavaScript, não termina de carregar o VERO em três minutos, e expandi-lo numa
lista de palavras dá 83 milhões de formas (1,4 GB). O Hunspell o carrega em um
terço de segundo, e o `.wasm` e o dicionário só são baixados quando uma folha
editável abre. O servidor de desenvolvimento precisa de `optimizeDeps.exclude`
para ele: pré-empacotado, o módulo muda de pasta e o `new URL` do `.wasm` passa
a apontar para uma página de erro, e a folha ficava sem sublinhado só no
`npm run dev`.

As palavras saem do **modelo**, e não do texto da tela: o campo ("Figura 1") é
objeto, o texto riscado de uma revisão já saiu do documento, e nenhum dos dois
se confere. O sublinhado é pintado pela API de destaque do CSS
(`CSS.highlights`), que marca intervalos sem tocar no HTML — pôr um `<span>` em
volta da palavra faria a tela ter o que o documento não tem. Navegador sem a
API fica sem o vermelho e não baixa o dicionário. Quatro decisões erram calado
se invertidas:

- **o que o Word não confere, este também não**: palavra em MAIÚSCULAS, com
  número ou dentro de endereço, que são as três caixas que o Word traz
  marcadas. Sublinhar "PIX" ensinaria a ignorar o vermelho;
- **a palavra que se está digitando espera o espaço**: a que termina onde está
  o cursor, com a folha em foco, não fica vermelha a cada letra;
- **o botão direito pergunta pela palavra debaixo do ponteiro**, e não pela
  seleção guardada, que só chega depois — o menu abria sem as sugestões da
  palavra em que se clicou. A sugestão entra pelo comando `inserir` com `alvo`,
  e por isso passa pelo Ctrl+Z e pelo controle de alterações como uma tecla;
- **Ignorar Tudo vale para o documento; Adicionar ao Dicionário, para a
  pessoa**, em toda simulação — é o dicionário pessoal, logo abaixo.

`PALAVRAS_DO_CLUBE`, em `ortografia.ts`, é o dicionário personalizado da
plataforma: o que os documentos escrevem de propósito e o VERO não traz.
"Raphael" é a grafia do nome de quem fez a plataforma, e o VERO só conhece
"Rafael". `ortografia.test.ts` lê todo documento dos laboratórios de texto e
reprova palavra sublinhada — é erro de digitação no conteúdo, ou palavra que
falta no dicionário do clube —, e reprova palavra do clube que o VERO já
conheça, que estaria na lista à toa.

**O dicionário pessoal é um só, e vale em toda simulação.** São duas camadas
por cima do VERO, e não se misturam. `PALAVRAS_DO_CLUBE` é da plataforma: está
no código porque os documentos que ela entrega a escrevem, e entra por PR. O
**dicionário pessoal** é de cada pessoa: o que ela mandou aceitar com
"Adicionar ao Dicionário", em qualquer programa imitado. Nada dele é
compartilhado entre contas — termo de clube que todo mundo precisa vira
palavra do clube, por PR, e não voto de quem adicionou primeiro.

Ele mora em `lib/dicionarioPessoal.ts`, e é a **única** porta: o corretor
(`carregarCorretor`) o põe no Hunspell ao carregar e o **ouve**, e toda
superfície que sublinha o ouve também, para tirar o vermelho na hora em que
outra tela acrescenta a palavra. Um dicionário por programa seria o defeito de
sempre — a palavra aceita no Word continuaria vermelha no slide, e a pessoa
concluiria que adicionar não funciona. No Office também é um arquivo só.

Ele vale **na conta**, e não no aparelho: o desbravador estuda metade no
celular e metade no computador do clube, e o computador do clube é de todo
mundo — guardado só no navegador, a palavra de um passaria à próxima pessoa
que sentasse ali. A tabela é `dicionario_pessoal`
(`20261112170000_dicionario_pessoal`), com RLS de dono e o mesmo teto de
`palavraValida` — 64 caracteres, sem espaço —, para que nada aceito na tela
seja recusado calado no banco. Quem liga as duas pontas é o `AuthProvider`,
por `conectarDicionario`, pelo **id** da conta e não pela sessão — a sessão
troca de objeto a cada renovação de token, e releria a tabela à toa.

O navegador guarda uma cópia **por conta**, para valer antes de a rede
responder, e três decisões dela erram calado se invertidas:

- **o que se acrescentou sem rede é pendente, numa lista à parte**, e sobe na
  próxima conexão. Não é "o que está na cópia e falta no banco": essa conta
  acharia também a palavra tirada no outro aparelho, e a ressuscitaria;
- **a palavra acrescentada sem conta nunca entra na conta de quem entrar
  depois** — no computador do clube, quem não entrou é qualquer um;
- **sair apaga a cópia da conta neste navegador** (`esquecerDicionarioDoAparelho`,
  ao lado de `limparRascunhos`), e a leitura que chega depois de outra conta
  entrar é descartada: a resposta da Ana não escreve no dicionário da Bia.

`dicionarioNaConta.ts` não manda `user_id` em lugar nenhum: a coluna nasce de
`auth.uid()` e a RLS decide de quem é a linha. Mandar o id seria confiar no
navegador para dizer de quem é a palavra.

**Para pôr ortografia numa simulação nova**, a superfície escolhe uma de duas
peças, conforme quem guarda o texto enquanto se digita:

- **o modelo** (a folha do Word, desenhada do documento): `useOrtografia`, que
  lê as palavras do modelo e as pinta na tela;
- **o DOM** (o corpo do slide, uma lista editável que o modelo lê de volta):
  `useOrtografiaNoElemento`, que confere os nós de texto, refaz o sublinhado
  por `MutationObserver` e troca a palavra por `insertText` — o mesmo `input`
  de uma tecla, e por isso o mesmo Ctrl+Z.

E em qualquer das duas: `spellCheck={false}` no elemento, senão o corretor do
navegador sublinha por cima, com outro dicionário que não conhece o pessoal; o
vermelho é o `::highlight(ortografia)` do `index.css`, um só para a plataforma;
e **nunca** um dicionário próprio, nem uma lista de "palavras aceitas" ao lado.

`<input>` e `<textarea>` não recebem destaque — a API pinta intervalos do
documento, e o texto de um campo não está nele. Trazer um campo para o
dicionário pessoal pede trocá-lo por elemento editável, e não um contorno:
sobrepor uma camada pintada a um `<textarea>` desalinha na primeira quebra de
linha, que é o defeito que a régua do editor de código já ensinou.

**Onde se escreve texto corrido, o campo é `CampoComOrtografia`.** É o
`<textarea>` com outra pele — `value` e `onChange` de texto puro, `onBlur`,
`rows`, `placeholder` — e por dentro um elemento editável em `plaintext-only`,
com o corretor de `useOrtografiaNoElemento`. A redação guiada foi a primeira,
porque é onde o desbravador mais escreve. Três decisões erram calado se
invertidas:

- **o DOM é de quem digita**, e o valor só é reescrito quando os dois
  discordam — a decisão do corpo do slide, porque reescrever a cada tecla
  joga o cursor para o começo;
- **o campo esvaziado lê vazio**: o navegador deixa um `<br>` sozinho ali, o
  `innerText` o lê como uma quebra de linha, e a contagem de palavras e o
  convite cinza achariam que há texto;
- **o modo rico é a reserva, e não o padrão**: onde `plaintext-only` não
  existe, o campo cai em `true`, e aí o colar e o Enter são interceptados —
  senão chegaria HTML de outra página e o Enter abriria blocos que o texto
  não guarda.

E a redação dá ao campo a **etapa como `key`**: trocar de etapa é trocar de
texto, e o Ctrl+Z do navegador não pode desfazer a resposta da etapa anterior
dentro da seguinte.

O corpo da mensagem dos três correios (o da AP034, o da AP044 e o da CC-ES007)
e o título do slide vieram depois, do mesmo jeito. O título pediu
`linhaUnica`, que é o `CampoComOrtografia` no lugar do `<input>`, e duas
decisões dele erram calado se invertidas:

- **é um `<span>`, e não um `<div>`**: o título mora dentro do parágrafo do
  slide, e `<div>` dentro de `<p>` é HTML inválido que o navegador desmancha;
- **a quebra é recusada no `beforeinput`, e não só no `keydown`**: o Enter do
  teclado do celular chega como `insertParagraph` e nem sempre passa pelo
  `keydown`; o que se cola chega com as quebras trocadas por espaço, e o valor
  que sai é aparado também — um título com uma linha a mais seria um título que
  a lição mede e a tela mostra diferentes.

E o `<textarea>` rolava por dentro quando o texto passava da caixa; o elemento
editável cresce. No corpo do correio quem rola é a folha (`overflow-y: auto` em
`.co-texto`), senão a mensagem longa cobriria o botão Enviar.

**O dicionário pessoal se vê e se edita no perfil**, em `MeuDicionario`. Um
"Adicionar ao Dicionário" errado — em cima de "acampamneto", por pressa —
deixaria a palavra errada aceita para sempre, em toda simulação, sem nada
dizendo por quê. É a lista do dicionário personalizado do Word, e ela lê e ouve
o mesmo módulo do corretor, sem cópia própria: tirar uma palavra ali devolve o
vermelho na hora a qualquer folha aberta.

**No celular, tocar a palavra sublinhada abre as sugestões.** O menu do
corretor só abria pelo botão direito, e o celular não tem um: o Safari do
iPhone nunca dispara `contextmenu`, e dentro da moldura o do Android é parado
em texto editável, para que o sistema selecione a palavra (é a decisão de
`toqueLongo.ts`, e ela está certa). O vermelho aparecia debaixo da palavra e
nada o consertava — nem sugestão, nem "Adicionar ao Dicionário" —, que é pior
do que não sublinhar: aponta o erro e não oferece saída.

O caminho é o do Word e do Docs do celular: o **toque curto** em palavra
sublinhada abre as sugestões, e em qualquer outra só põe o cursor. O toque longo
continua do sistema. Vale nas três superfícies que sublinham — `CampoComOrtografia`,
o corpo do slide e a folha do Word —, pelo mesmo `useToqueCurto`, e duas decisões
erram calado se invertidas:

- **o toque não chama `preventDefault`**: o cursor vai para onde se tocou, como
  em todo editor do celular, e o menu abre junto;
- **o menu aberto pelo dedo ignora, por `JANELA_DO_TOQUE`, o `mousedown` e a
  rolagem que o mesmo toque produz depois** — o navegador manda o `mousedown`
  de compatibilidade fora do menu, e o teclado que sobe rola a página. Sem
  isso, o menu fechava antes de alguém vê-lo.

E ele abre logo abaixo do dedo, ou logo acima quando não cabe, medindo a área
visível e não a janela: com o teclado aberto, o Chrome do Android encolhe só a
primeira.
