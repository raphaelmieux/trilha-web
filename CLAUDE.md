# Trilha.Web()

Plataforma de trilhas de especialidades dos Desbravadores. React 18 + TypeScript
+ Vite + Tailwind no frontend; Supabase (Postgres, Auth, Storage, Edge Functions)
atrás. Tudo sai de um push em `main`: o frontend vai para o GitHub Pages, e o
schema, as Edge Functions e os segredos delas vão pelo `supabase.yml`. Não há
passo manual nem CLI local em lugar nenhum do caminho.

O público é desbravador a partir de dez anos. Frase curta, exemplo do dia a dia
deles, e nada de conselho que ninguém segue no Brasil.

## A licença

A plataforma é **AGPL-3.0-only**, e não MIT como nasceu. Não foi escolha de
princípio: ela embute o `scratch-gui`, que é AGPL, e a AGPL exige que o
trabalho combinado saia sob ela. A titularidade continua sendo do autor — a
licença obriga quem recebe, não quem escreveu.

O que isso cobra de nós, na prática, é uma coisa só e todo dia: a seção 13 diz
que quem usa o programa **pela rede** precisa ter como obter a fonte
correspondente. É o `CodigoFonte`, no rodapé de toda tela, montado em `App` e
não em cada página — página que esquecesse o link seria tela servida sem
cumprir a licença.

E cobra uma coisa de cada dependência nova: ela precisa ser compatível com
AGPL. MIT, BSD e Apache-2.0 entram; licença proprietária, não.

## Como o trabalho fecha

**PR verde entra sozinho.** O dono da plataforma autorizou de forma permanente:
não se pergunta se pode dar merge, dá-se. Isso vale para todo PR aberto aqui,
sempre, e não uma vez.

Verde é a condição, e não uma formalidade a contornar: merge só depois de o
`ci.yml` fechar em sucesso no commit que está no topo do PR, e só com o PR
sem conflito. PR vermelho ou conflitado é trabalho, não é decisão a tomar —
conserta-se e então entra. Autorização para dar merge não é autorização para
dar merge no que está quebrado.

O job `swiftui`, de macOS, só roda no PR cujas mudanças alcançam o que ele
confere; nos outros ele sai pulado, e pulado não segura o merge. Onde ele roda,
ele é parte do verde. O porquê está em
[`docs/decisoes/mobile.md`](docs/decisoes/mobile.md).

Depois do merge: acompanhar o `deploy.yml` e, quando a mudança mexeu em
`supabase/`, o `supabase.yml`. Publicar e não olhar o resultado é entregar
pela metade.

## Comandos

```bash
npm install
npm run dev        # servidor local em :5173
npm test           # vitest, ~11.400 testes
npm run typecheck
npm run lint
npm run build
```

Precisa de um `.env` (veja `.env.example`) com `VITE_SUPABASE_URL` e
`VITE_SUPABASE_ANON_KEY`. Os dois são valores publicáveis — já vão dentro do
pacote servido a qualquer visitante, e quem protege os dados é o RLS. A chave
`service_role` **nunca** entra aqui, nem em variável de ambiente de sessão.

Sem `.env`, o app sobe e as telas de conteúdo funcionam; o que depende de login
e de banco, não.

**O `.env` nunca entra no repositório.** Ele já está no `.gitignore`, e mesmo
assim entrou uma vez — upload pela interface do GitHub não consulta o
`.gitignore`. Pior: uma vez rastreado, a regra para de valer para ele, e todo
push seguinte o carrega em silêncio. O `ci.yml` reprova se ele voltar.

## Onde as coisas moram

- `public/curriculum files/` — **os requisitos oficiais, em PDF, um por trilha e
  um para as veredas**. É daqui que sai toda trilha e toda vereda, anunciada ou
  não: os módulos, as lições e os laboratórios se constroem sobre esta lista, e
  nada além dela. Trilha nova que ainda não esteja aqui vai ser posta aqui — não
  se procura o documento em outro lugar, e muito menos se inventa a ementa: os
  títulos gravados no banco são os que o relatório entregue ao clube cita como
  oficiais, e `requisitosOficiais.test.ts` vigia essa coincidência.
- `src/curriculum/` — **o conteúdo é código**. Módulos, lições e questões em TS.
  O banco guarda identidade e progresso, nunca o conteúdo.
- `src/labs/` — os laboratórios, um arquivo por tipo (`LabType` em `src/types`).
- `src/curriculum/veredas.ts` — o registro das veredas; o conteúdo de cada uma
  num arquivo ao lado, como `sintaxeHtml.ts`.
- `public/assets/specialties/<CODIGO>.png` — o emblema, de trilha **e** de
  vereda, na mesma pasta e pelo mesmo componente (`Emblema`).
- `public/assets/certificates/<CODIGO>.png` — o fundo do certificado.

  **Estas duas pastas são a fonte da verdade da arte.** Quando alguém disser
  que a arte foi acrescentada, atualizada ou retirada, é aqui que se olha — e
  só aqui. Repare no nome: `specialties`, sem o "i" de *specialities*, que é o
  erro de digitação que manda procurar numa pasta que não existe.

  **Não há dicionário ligando código a arquivo, e é decisão.** O caminho é
  montado a partir do `code` em três lugares — `Emblema`, `CertificateCanvas`
  e `pdf.ts` —, então arte nova não pede alteração de código nenhuma: basta o
  arquivo estar na pasta com o nome do percurso. O que se confere depois de uma
  leva nova é outra coisa: se todo percurso registrado tem as duas imagens, se
  a forma de cada uma bate com o tipo, e se não sobrou arte sem percurso.
- `src/lib/` — regras puras, testáveis sem servidor.
- `src/types/index.ts` — os tipos do domínio, escritos à mão.
- `src/types/database.ts` — **gerado**, espelha o schema. Não edite: o
  `supabase.yml` regera a cada execução e reprova se divergir, publicando o
  arquivo corrigido como artifact para você commitar.
- `supabase/migrations/` — schema e seeds, em ordem de data.
- `supabase/functions/` — Edge Functions (Deno).

## Convenções

**Mensagens de commit em inglês; comentários de código e todo texto de tela em
português.** O commit explica *por que* a mudança existe e o que estava errado
antes, não o que o diff já mostra.

Comentário explica a decisão e o que ela evita — não repete o código.

## Armadilhas que já custaram caro

**Nível não é identidade.** `level` é `'basico' | 'intermediario' | 'avancado'`,
e várias trilhas compartilham o mesmo. Quem identifica é `code`. Esse erro
apareceu em nove lugares diferentes; se você estiver escrevendo
`level === 'avancado'` para dizer "a AP035", está reintroduzindo ele.

**Nome de trilha é sempre código + nome**, por `nomeCompleto()` em `src/types`.
Nunca interpole `e.name` sozinho, nem monte o par à mão.

**Não se edita migration já aplicada.** Escreva outra, idempotente. O `db push`
roda no `supabase.yml`, sem ninguém no meio, e seleciona pelas versões ausentes
da tabela de histórico — nunca reaplica o que já consta lá. Existe **uma**
exceção documentada, no topo da `20260821230000_ap041_licoes`, e o motivo está
escrito nela: aquele arquivo nunca chegou a executar.

**Migration que não analisa derruba a fila inteira.** Um delimitador errado
(`END $;` no lugar de `END $$;`) faz o Postgres recusar o arquivo, o `db push`
para ali, e as migrations seguintes nem são lidas. Em banco que já tem histórico
não se percebe; em banco novo — restauração, staging — o resultado é um banco
pela metade. `supabase/migrations/migrations.test.ts` pega isso — mas repare que
ele vive no `ci.yml`, que corre em paralelo com o `supabase.yml`, não antes
dele. Num PR isso reprova antes do merge; num push direto em `main`, os dois
começam juntos. Num branch o `ci.yml` corre sozinho — o `supabase.yml` só
dispara em `main` —, e é a única janela em que a migration é lida sem nada
correndo para aplicá-la: escreva no branch, deixe conferir, leve para `main`
depois.

**`ON CONFLICT` cita a restrição que existe, e não a que faria sentido.**
`modules` tem `UNIQUE(specialty_id, code)`; `requirements` tem `UNIQUE` só em
`code`. Escrever `ON CONFLICT (specialty_id, code)` para requirements parece
simétrico, compila em lugar nenhum — SQL não compila — e o Postgres recusa com
"there is no unique or exclusion constraint matching the ON CONFLICT
specification". Como o corpo do seed é um bloco DO inteiro, que é uma instrução
só, nada entra: a trilha inteira fica de fora e o `db push` para ali.

É irmã do delimitador errado, e pior pelo mesmo motivo: o `ci.yml` não fala com
banco nenhum, então o erro só aparece quando o `supabase.yml` corre — depois do
merge, em `main`. `migrations.test.ts` passou a ler as restrições UNIQUE
declaradas nas próprias migrations e a conferir toda cláusula contra elas, sem
subir Postgres.

**Regra de acesso pergunta pela pessoa uma vez por consulta.** `auth.uid()`
solto numa regra é chamado para cada linha que a consulta toca; escrito
`(select auth.uid())`, o Postgres o calcula uma vez e reaproveita. O mesmo
vale para `is_admin()`. E regra `for all` inclui a leitura: na tabela que já
tem leitura pública, cada `select` avaliava duas regras. As regras de escrita
do administrador são três — inserir, mudar, apagar —, e `user_profiles` tem uma
leitura só, com as duas condições no `or`
(`20261223220000_regras_de_acesso_sem_reavaliar`, conferida num Postgres
descartável contra o comportamento de antes). Nada disso estoura: a resposta é
a mesma, só que mais devagar a cada linha. `regrasDeAcesso.test.ts` cobra das
migrations dali em diante.

**Publicação em paralelo, não em ordem.** O frontend e o Supabase saem do mesmo
push e correm ao mesmo tempo. Quando a mudança precisa do schema primeiro —
trilha nova, coluna nova que a tela já lê — separe em dois pushes: o de
`supabase/` antes, o da tela depois. O contrário abre a trilha com laboratório
quebrado.

**Insígnia sem linha na tabela `badges` é ignorada sem erro e sem prêmio.** O
critério mora em `src/lib/insignias.ts`; a linha, na migration do catálogo. Ao
abrir trilha nova, o código nasce sozinho (`codigoDaInsigniaDaTrilha`), mas a
linha ainda é à mão — `src/lib/insignias.test.ts` cobra.

**Todo laboratório concluído rende uma conquista.** É regra, e vale para
laboratório novo de trilha **e** de vereda: quem escreve o laboratório escreve,
no mesmo trabalho, a insígnia dele. Laboratório é a parte em que se faz alguma
coisa, com tela e retorno próprios, e vencê-lo sem que a estante registre
ensina que ali não havia nada a vencer — sem erro em lugar nenhum, porque
concluir simplesmente não dá nada.

Para um laboratório de trilha são quatro peças, e faltar qualquer uma deixa a
insígnia muda:

- o `LabType` novo e a entrada dele em `LABORATORIOS`, em `insignias.ts` — o
  código `lab_<tipo>` e a classe saem sozinhos, do nível da trilha;
- a linha `lab_<tipo>` numa migration nova de `badges`, com nome, descrição,
  ícone `lab` e a classe que `classeDoLaboratorio` calcula;
- o evento de conclusão gravando o `lessonCode` — é por ele que
  `laboratorioDoEvento` acha o tipo. Sem ele, o tipo do evento precisa de
  entrada em `LABORATORIO_DO_EVENTO`;
- e o evento classificado na ofensiva, que `ofensiva.test.ts` cobra.

A trava que conferia isto tinha um buraco do tamanho da regra: ela só olhava
os laboratórios que **já** tinham insígnia, e pulava calada todos os outros. Um
laboratório novo sem entrada no catálogo passava verde. Hoje
`insignias.test.ts` lista todo laboratório das trilhas abertas e reprova o que
não tiver a sua `lab_<tipo>`.

Varredura de outubro de 2026: os **29** laboratórios em uso nas trilhas
tinham insígnia, linha semeada e evento reconhecido. Os **219** das 26
veredas abertas não tinham nenhuma — a vereda rendia uma só, `vereda_<id>`, no
fim —, e quem venceu sete dos doze laboratórios de uma vereda não via nada na
estante dizendo isso. Passaram a ter, e as decisões estão logo abaixo.
E havia o caso inverso, `lab_text_editor`, insígnia de um laboratório que
nenhuma lição usava mais. Foi aposentada em
`20261027000000_aposenta_primeiro_relatorio`, que antes de apagar a linha dá
`lab_redacao_guiada` a quem a tinha, com o `awarded_at` original — apagar
linha de `badges` sem isso tira a conquista de quem a tem. `insignias.test.ts`
passou a cobrar os dois sentidos: laboratório sem insígnia e insígnia sem
laboratório. O editor saiu do código depois, com o `LabType` dele: os eventos
`text_submitted` antigos, gravados sem a lição, caem na redação guiada da
trilha, que é a mesma insígnia que a migration concedeu.

**Ordem de inicialização não avisa, quebra.** `INSIGNIAS` é um literal
avaliado quando o módulo carrega, e chama `classeDoLaboratorio` para cada
laboratório. Com as tabelas de classe declaradas **abaixo** dele, a chamada cai
na zona morta do `const` e o módulo inteiro estoura com "Cannot access before
initialization" — em toda tela que mostra insígnia. É a irmã do ciclo de ESM
que tirou o `LIMIAR_DOMINIO` de `progress.ts`.

**O pacote de entrada não leva laboratório.** Ele levava tudo: treze megabytes
minificados, 3,9 comprimidos, com as trinta telas de laboratório e os motores
de C, C++, Go, Rust, Java, C#, Kotlin, Swift, Dart, bash e Docker. A tela de
entrar e a de verificar um Token.Web() baixavam isso antes de desenhar o
primeiro botão, e no computador do clube e no celular isso se vê. Hoje as
páginas de quem entrou chegam por `lazy()` no `App`, e cada laboratório chega
por `lazy()` no despacho da `LessonPage` e da `VeredaPage`, com um `Suspense`
**dentro** da página: o do `App` trocaria a página inteira pelo esqueleto e,
ao voltar, a lição aberta voltaria fechada. O pacote de entrada ficou em 4,8
MB, 1,4 comprimido, e o que sobra é o currículo, que o painel precisa.

Volta calado, e por isso há trava. Os motores tinham entrado pelo currículo:
quatro veredas de projeto calculavam as tarefas de cada lição chamando as
metas, e as metas importam os motores. As listas agora são escritas no
currículo, e `tarefasDosProjetos.test.ts` as compara com as metas.
`pacoteDeEntrada.test.ts` monta o pacote com o esbuild e reprova tela de
laboratório, motor e meta que voltem a entrar. A regra que ela cobra: **o
currículo e a moldura importam do laboratório só tipo** (`import type`) e
dados pequenos, nunca função de meta nem motor.

**Laboratório que abre resolvido não ensina nada.** Já aconteceu duas vezes, e
das duas o erro é invisível de dentro: o painel mostra tarefas concluídas, que é
exatamente o que se espera de um laboratório funcionando.

O de desenhar imagens nascia com sigla curta, fundo transparente, contraste bom
e cinco rótulos preenchidos — bastava clicar em Baixar três vezes. O da tabela
abria com **oito das doze** verificações verdes. E o do site de quatro páginas
era o pior: **vinte e duas das vinte e seis**, porque as quatro páginas vinham
com esqueleto, título e o menu de navegação inteiro montado — e interligar as
páginas *é* o requisito, que chegava resolvido de fábrica.

Hoje só a página inicial do site traz o esqueleto, e as outras três chegam
vazias: copiar a estrutura de uma para as outras é o que se faz na vida, e é a
lição.

Por isso o modelo mora fora do componente nos dois — `src/labs/modeloInicial.ts`
e `src/labs/desafioDeHtml.ts` —, com um teste que confere item por item que ele
continua abrindo com tudo por fazer. Modelo é o que sai de quem aceita o que veio
na frente, e não o gabarito.

E tirar o andaime só é honesto se o caminho ficar: as doze verificações da tabela
não tinham passo a passo nenhum, então o desafio que mais dava trabalho era o
único em que a moldura não tinha o que oferecer a quem travasse. Modelo vazio
pede `passos` completos, e o teste cobra os dois juntos.

**Questão de ordenar tem uma interface só**: `ListaOrdenavel`, com arrastar e
setas. A resposta sai do campo `order`, nunca da posição no array, porque os
itens são embaralhados antes de aparecer.

**E o arrasto dela é de ponteiro, e não o arrastar do HTML.** Ela nasceu com
`draggable` e `dragstart`, sem gravar nada em `dataTransfer` — e o Firefox só
começa o gesto se alguma coisa for gravada ali; em tela de toque o evento nem
existe. No Chrome funcionava, e em todo o resto a lista desenhava a alça, o
cursor de mão e "arraste para trocar de lugar" e não respondia, sem erro
nenhum: todas as questões de ordenar das trilhas, das veredas e das provas ao
mesmo tempo. Os testes disparavam `dragstart` à mão, que é justamente o que o
Firefox não faz, e passavam com a lista quebrada.

Hoje são eventos de ponteiro, os mesmos para mouse, caneta e dedo. O movimento
se ouve na janela, porque a linha arrastada muda de lugar no DOM a cada troca;
no dedo só a alça arrasta, com `touch-action: none` nela e só nela, senão uma
lista de cinco linhas prende a rolagem do celular; e o destino conta os meios
das outras linhas (`posicaoAoArrastar`), em vez de perguntar sobre qual o
ponteiro está — que faz a peça curta e a vizinha alta trocarem de lugar a cada
pixel.

**"Parecer um aplicativo" quer dizer a tela inteira.** Quando um laboratório
imita um programa, ele não é um cartão dentro da página: ocupa a tela e a
plataforma sai de cena. `LaboratorioEmTelaCheia` é a moldura que faz isso, e ela
devolve por cima o que é da plataforma — tarefas, progresso e o caminho de volta,
que sem ela ficaria só no botão voltar do navegador.

De preferência na forma que o próprio programa imitado usaria: no editor de
texto, a lista de tarefas é painel lateral, porque o Word tem painéis laterais.
No celular não cabe painel — vira bolha no canto, que recolhe. A escolha entre as
duas é do CSS, por largura.

O que a sobreposição não cobre: **barra de título e faixa de opções**. São elas
que o desbravador precisa reconhecer depois, e tapá-las para caber um aviso seria
esconder a matéria. Canto inferior e lateral são de quem sobrepõe — e quando o
programa imitado tem coisa própria colada no pé (barra de tarefas, régua de
status), o laboratório diz a altura dela em `rodape` e a cápsula sobe.

**Mais de um programa quer dizer área de trabalho, não sanfona.** O laboratório
de compactar precisa de quatro — Explorador, WinRAR, editor e Configurações —, e
empilhá-los em cartões faria um acordeão que não existe em computador nenhum.
Existe área de trabalho com janelas por cima e barra de tarefas embaixo. As peças
de janela moram em `src/labs/windows.tsx`, compartilhadas: duas cópias divergem
no primeiro ajuste, e a trilha passa a mostrar dois "Windows" diferentes.

**A janela encolhe como a de verdade encolhe.** Abaixo de 768 px o Explorador
tira o texto dos comandos, a caixa de pesquisa e as colunas do meio, e o painel
de navegação afina. Quando isso tira o único caminho até uma tarefa — ordenar por
data, que só existia no cabeçalho da coluna —, o caminho que falta é o que o
programa de verdade também tem: o menu Classificar. Reduzir a tela nunca reduz o
que dá para fazer nela.

A moldura avisa **uma vez por programa imitado**, no celular, que a experiência
é melhor em tela maior, e guarda a resposta em `programa` — cada laboratório
diz qual imita, e os dois que imitam o mesmo editor avisam juntos. A lembrança
já foi uma chave só para tudo, e aí quem dispensava o aviso no Explorador
entrava no editor de código sem ser avisado, que é onde escrever pelo celular
custa mais caro. Aviso que volta a cada lição é o que ensina a pessoa a não ler
avisos; aviso que nunca mais volta é o que deixa ela se prejudicar em silêncio.

Superfície clara dentro da moldura precisa **dizer a própria cor**: a plataforma
pinta `h1..h4` de quase branco, o que está certo num aplicativo escuro e some em
cima de painel branco.

**A simulação tem de aguentar curiosidade.** Ela é verdadeira no caminho
previsto e vira muro em todo o resto — dois cliques num .jpg respondendo "isto
abriria no programa do computador" —, e muro ensina a andar no trilho, que é o
que não existe fora daqui. Todo arquivo abre; todo passo que o programa de
verdade tem, aparece. Instalar não é um clique: é a página do produto, o
download, a permissão do sistema, o idioma, o contrato, a pasta, os atalhos e a
barra de progresso — e as escolhas valem, senão a caixinha que ninguém lê
continua não sendo lida.

**Quem trava precisa de saída.** O passo a passo de **toda** tarefa por fazer
está a um clique desde o começo, recolhido em "Como fazer?", e depois de
quarenta e cinco segundos sem nada concluído o da tarefa da vez ganha destaque
("Travou?"). É convite, não despejo: nada abre sozinho, e quem está achando
sozinho tem o direito de achar sozinho.

Era só o da tarefa da vez, e só depois de noventa segundos — e as duas coisas
custaram gente. Noventa segundos olhando uma lista vermelha é o tempo em que um
desbravador de dez anos fecha a aba, e quem empacava na terceira tarefa nunca
via ajuda nenhuma, porque o convite era sempre da primeira. O dono da
plataforma pediu, e a medida é retenção: laboratório em que a pessoa desiste
não ensina nada a ninguém.

**Tarefa feita de partes diz quanto já foi feito.** `andamento`, na tarefa da
moldura, aparece enquanto ela não está feita — "2 de 3 conferem", "4 marcadas —
1 a mais". Tarefa vermelha que cobre três coisas não diz se falta uma ou as
três, e quem já acertou duas relê as três, acha tudo certo e desiste. Nas
tarefas de conjunto exato a conta é `andamentoDoConjunto`, que **conta e não
nomeia**: dizer qual sobra seria a resposta, e não dizer nada era o que fazia
desistir.

**A análise de golpes diz, mensagem por mensagem, se confere.** A CC-ES005
cobrava o conjunto exato de indícios das três fraudulentas numa tarefa só, e a
tela não dizia qual estava errada: quem tinha acertado duas relia as três,
achava tudo certo, e parava ali. E três mensagens tinham leitura dupla de
verdade — o boleto abria com "Prezados," e a associação com "Olá!", saudações
genéricas que o gabarito dizia não ter, e o banco e o boleto pediam para
"confirmar" e "conferir os dados", que se lê como pedir dados. Quem lia direito
era reprovado. Os textos chamam o clube pelo nome agora (o que ensina de
lambuja que saber o nome não prova nada), e `golpesDoClube.test.ts` cobra que
nenhuma mensagem tenha indício que se leia nela sem estar no gabarito.

Depois do veredito, o pé da mensagem diz se a análise confere, e quantos
indícios sobram e faltam. Quem quiser mais pede uma dica, que vem uma de cada
vez e só sobre o que a pessoa errou: o que foi marcado a mais diz **por que
não** está ali, o que falta diz **onde olhar**. É o `porque` das alternativas
erradas das questões, e é o que faz o erro virar explicação em vez de
tentativa. As dicas moram em `dicas`, na mensagem, e as da caixa do clube são
cobradas para os sete indícios das cinco mensagens. Antes do veredito ela não
diz nada: corrigir enquanto a pessoa ainda marca seria responder por ela.

**Toda escolha exata diz quanto confere e dá dica item por item, em todo
laboratório — de trilha e de vereda, dos que existem e dos que vão existir.** É
preferência permanente do dono da plataforma, e a medida é retenção: tarefa
que só fecha com o conjunto exato ou com cada item classificado certo leva,
no mesmo trabalho que a escreve, `andamento` (a conta de `andamentoDoConjunto.ts`
que serve à forma dela) e `dicas` (de `dicasDaTarefa.ts`, pedidas, uma por
vez, só sobre o que está errado agora e sem nunca dizer a resposta), e entra
na lista de `andamentoDasEscolhas.test.ts`. O laboratório em cartão que diz
na hora, item por item, "Correto" ou "Não é isso" com a explicação já cumpre
isto por outro caminho.

**E as outras escolhas exatas das veredas ganharam a conta junto.** Eram
vinte e duas tarefas em nove veredas — as dez colunas da CC-ES009, os seis usos da
CC-DG002, os oito achados da CC-ES010, as vantagens do nativo da CC-MB003 —, e
nenhuma dizia nada além de vermelho. São três formas, e cada uma tem a sua
conta em `andamentoDoConjunto.ts`, porque uma conta só erraria nas outras duas:
o **conjunto exato** diz quantas sobram e faltam; a **classificação** de cada
item diz quantos conferem e quantos estão sem resposta
(`andamentoDaClassificacao`); e a **escolha de N entre mais certas** — três
vantagens de quatro verdadeiras — diz quantas faltam e quantas escolhidas não
são o que a marca diz (`andamentoDaEscolha`). Com a conta do conjunto exato,
quem escolhesse três vantagens certas leria "falta 1" ao lado da tarefa verde.

A revisão achou textos de duas leituras, que é o defeito da CC-ES005 de novo. A
foto da gráfica pedia "sem perder nada", e o PNG também não perde: a opção diz
agora o que só o TIFF faz, que é o que a teoria ensina. O formulário da
CC-ES008 definia dado pessoal como "o que ela come", e a pergunta pessoal ali é
a observação, onde a família escreve a alergia e o remédio. E as duas coletas
que se parecem na CC-ES010 — a que não alcançou e a que ouviu quem se
apresentou — ganharam no passo a passo o critério que a teoria usa para
separá-las: quem ficou de fora teve escolha?

`andamentoDasEscolhas.test.ts` lista cada uma e reprova a que perder o
andamento. A lista é escrita à mão, e é decisão: "é uma escolha exata" não se lê
do código. Tarefa de escolha nova entra na lista no mesmo trabalho que a
escreve.

**E todas pedem dica item por item, como a caixa do clube.** A conta diz
quantos; quem leu "2 de 3 conferem" ainda não sabe qual reler, e reler tudo é
o caminho até desistir. `dicas`, na tarefa da moldura, é uma lista com uma dica
por item errado agora — o marcado a mais e o mal classificado dizem **por que
não**, o que falta diz **onde olhar** —, montada por `dicasDoConjunto` e
`dicasDaClassificacao`, em `dicasDaTarefa.ts`. A moldura desenha "Pedir uma
dica" no cartão da tarefa e mostra uma por vez, só a pedido.

Três decisões erram calado se invertidas. A moldura guarda as pedidas **pelo
texto**, e não por quantas: guardando a conta, consertar o item da primeira
dica faria a do item seguinte aparecer sem ninguém pedir, que é corrigir
enquanto a pessoa ainda pensa. Antes de qualquer resposta a lista é vazia e o
botão não existe. E a dica **pergunta pelo que decide**, e nunca diz a classe:
com duas opções qualquer dica aponta para um lado, e por isso a de "vetor ou
pontos" pergunta se o uso vai crescer, e não qual é o tipo. A CC-ES005 tem as
suas na própria mensagem, e continua com elas.

A CC-DG005 entrou na lista nesta volta: as exigências da gráfica e as cores que
mudam no papel tinham a conta e não estavam nela.

**E as trilhas também.** Os laboratórios das trilhas em cartão — as ameaças e
o pacto da AP034, o Filipenses, os cuidados com o computador, os sites da
AP035 — já respondiam item por item na hora. Os que abrem na moldura, não:
o correio da AP034 dizia "1 de 2 encontrados" sem dizer onde reler, os campos
do banco da AP044 não diziam qual tinha o tipo errado, e a pesquisa e o
diagrama da AP045 ficavam vermelhos sem conta nenhuma. Os quatro ganharam a
conta e a dica. As setas do diagrama não dão dica antes de alguém mexer
nelas: o rascunho chega com a seta ao contrário de propósito, e a dica antes
da primeira tentativa seria a resposta.

E o correio da AP034 tinha o buraco que a CC-ES005 fechou: "Identificar os
dois golpes" contava só os golpes achados, e denunciar as cinco mensagens
fechava a tarefa. Ela pede agora os dois golpes **e só eles**.

**Segurar o dedo é o botão direito.** É assim no Windows com tela de toque, no
Excel e no PowerPoint do tablet, e no Drive. No celular nenhum menu de contexto
abria: o Safari do iPhone nunca dispara `contextmenu` num toque longo, e o
Chrome do Android dispara só às vezes. E a lição dizia "no celular, segure o
item" — a ajuda do Explorador prometia um gesto que não existia.

O detector mora na moldura (`toqueLongo.ts`), e não em cada menu: meio segundo
de dedo parado dispara um `contextmenu` de verdade no ponto do dedo, e todo
`onContextMenu` que já existe o recebe como receberia do mouse. Menu novo
funciona no celular no dia em que nasce. Três decisões erram calado se
invertidas: **texto editável fica com o sistema**, que seleciona a palavra com
as alças dele; **o clique de soltar o dedo é engolido**, no documento inteiro e
não só na moldura, porque há menu que se desenha no `body` e o clique cairia no
item que acabou de abrir debaixo do dedo; e **se o navegador já disparou o
evento dele, o nosso não dispara**, senão o menu abriria duas vezes.

**E o texto editável fica com o sistema também quando quem dispara é o
navegador.** O detector não disparava nada sobre texto, mas o Chrome do
Android dispara o `contextmenu` dele num toque longo, e a folha do Word o
recebia como botão direito: chamava `preventDefault`, abria o menu dela, e o
sistema desistia de selecionar a palavra. Sem seleção não há Recortar — mover
uma frase pelo celular era impossível, e o desbravador via um menu com Copiar
desligado, sem nada explicando por quê. Medido no Chromium com toque emulado.
O evento nativo que nasce de um dedo em texto editável é parado no documento,
antes de chegar a qualquer `onContextMenu`, e o padrão dele — selecionar e
mostrar a barra — segue. Editável é decidido pelo `contenteditable` **mais
próximo**: a folha tem ilhas `false` (cabeçalho, tabela), onde o toque longo
volta a ser botão direito, e o corpo do slide é `plaintext-only`.

**E o que só o botão direito abria precisa de outro caminho no texto.** O
corretor sublinhava de vermelho e abria as sugestões só pelo botão direito; com
o toque longo do texto entregue ao sistema, no celular nada consertava a
palavra, nem "Adicionar ao Dicionário". Hoje o **toque curto** numa palavra
sublinhada abre as sugestões, como no Word e no Docs do celular
(`useToqueCurto`, em `toqueLongo.ts`). Menu novo que só exista no texto
editável segue o mesmo caminho, senão nasce sem chegada no celular. O porquê
mora em [`ortografia.md`](docs/decisoes/ortografia.md).

**O menu que acabou de abrir fica acima da plataforma.** A bolha de tarefas
ocupa a metade de baixo da tela do celular, na camada 600, e os menus dos
programas imitados estavam entre 40 e 80: o menu da linha do Explorador saía
com Excluir e Propriedades atrás da bolha. É a regra que a moldura já tinha
escrito para o menu do Scratch — cobrir o menu que alguém acabou de abrir é
trocar um defeito por outro. As camadas moram em `camadas.ts`, e
`camadas.test.ts` lê a folha de cada programa, e não a constante: é a folha que
o navegador lê.

**O aviso de conquista não cobre o menu, nem a matéria.** Fora do
laboratório ele pousa logo abaixo da barra de navegação, medida, e não em
`top: 0` por cima dela. Dentro da moldura o alto é a barra de título e a faixa
de opções, então ele vai para o pé, empilhado acima das peças da plataforma e
centrado na coluna do programa. A moldura marca o que ele mede
(`data-moldura-do-laboratorio`, `data-programa-da-moldura`,
`data-plataforma-no-pe`): peça flutuante nova no pé da moldura leva a marca,
senão o aviso cai em cima dela.

**O nome da lição desce do currículo.** Laboratório não escreve o próprio
título: recebe `lessonTitle`. Oito escreviam, e a lição "Montando um site de
quatro páginas" abria um cartão escrito "SiteLab — Site com quatro páginas".
`src/curriculum/titulos.test.ts` cobra.

**Um laboratório, um assunto.** 'Deixando as imagens leves' fazia quatro
coisas: espremer foto, desenhar logo, desenhar botões e desenhar header. São
dois assuntos — escolher o que jogar fora e escolher o que pôr —, e na vida são
dois programas. Viraram dois laboratórios, os dois apontando para o mesmo
requisito oficial, que continua sendo um só no documento.

**Webapp também é aplicativo.** Vale a mesma regra dos programas de Windows: o
compressor tem divisória arrastável entre antes e depois, porque comprimir só
ensina quando dá para ver o que se perdeu; o editor de imagens tem peças na
lateral, prancheta no meio e propriedades à direita; o de IA é a conversa do
Gemini, e a avaliação crítica acontece no polegar que o próprio aplicativo tem
embaixo de cada resposta — não num formulário da plataforma logo abaixo.

**No editor de código, a linha quebra — e a régua quebra junto.** Não quebrava,
e uma linha de `<img src="..." alt="...">` saía pela direita: no computador dava
para rolar de lado, no celular o desbravador escrevia às cegas o que já não
cabia. Quebrar custa a régua, porque uma coluna de alturas fixas ao lado
desalinha na primeira quebra — então cada linha lógica virou uma faixa de
grade, número numa célula e código na outra, e a faixa cresce com o que contém.
A faixa que continua uma linha não recebe número, e é por aí que se lê que ela é
continuação.

A continuação começa na margem, sem herdar o recuo: `<textarea>` é um bloco só,
e recuo pendente por linha não existe nele — se o realce recuasse e o campo não,
o cursor deixaria de cair em cima da letra que a pessoa vê. **Tab recua** dois
espaços, Enter repete o recuo da linha anterior e abre miolo entre uma tag e o
fechamento dela; **Esc sai do campo**, senão o Tab capturado prende quem navega
por teclado. Tudo escrito por `execCommand('insertText')`, obsoleto e ainda
assim o único jeito de não zerar o Ctrl+Z.

**Código escrito é trabalho de horas, e mora no navegador até a entrega.** Os
dois laboratórios de HTML gravam por `useRascunhoLocal` a cada pausa e na hora
em que a página some — recarregar sem querer apagava tudo, e quem perde meia
hora de trabalho não recomeça: desiste. Ao voltar, a tela **diz** que voltou,
porque encontrar o próprio texto sem explicação assusta mais do que ajuda. Na
entrega o rascunho é descartado: o computador do clube costuma ser de todo
mundo.

**Zero link não é zero link quebrado.** A verificação "sem links quebrados"
passava num site em que ninguém tinha escrito link nenhum — nada quebrado
porque nada existia. Numa lista de tarefas isso é uma tarefa verde de graça.
Toda verificação que pode ser satisfeita pelo vazio precisa exigir que algo
exista primeiro.

**Laboratório que ninguém consegue vencer é pior do que um que abre
resolvido.** Um abre com tarefa verde de graça; o outro deixa quem fez tudo
certo olhando uma lista vermelha sem nada na tela que explique — uma saída
esperada com um espaço a mais, um enunciado que pede o que a verificação não
aceita. Por isso cada laboratório de Python tem uma solução de referência em
`laboratoriosDePython.test.ts`, e ela precisa deixar a lista inteira verde. A
solução mora no teste, e não no currículo: gabarito no currículo fica a um
import de distância da tela.

E a trava de "abre sem verificação verde" precisou de uma segunda versão aqui.
A de `veredas.test.ts` não executa nada — em HTML e em CSS não há o que
executar —, então ela aprova qualquer modelo de Python, inclusive um que já
estivesse pronto. A daqui roda o modelo no Pyodide antes de conferir.

**Questão não desenha marcação nenhuma.** Ela vai para o mesmo
`QuestionRenderer` das provas das trilhas, que imprime texto puro — escrever
crase ali põe a crase na tela, e no arquivo ela parece certa.
`qualidade.test.ts` cobra.

**Para acrescentar uma vereda:** os módulos num arquivo como `sintaxeHtml.ts`,
a entrada em `VEREDAS` com o código dela, e a linha da insígnia
(`vereda_<id>`) numa migration nova — `insignias.test.ts` cobra, e só depois
que ela deixa de ser `emConstrucao`. E uma linha por laboratório dela, com o
código `lab_vereda_<vereda>_<lição>` e o nome, a descrição e a classe que
`insigniasDosLaboratoriosDeVereda` calcula — `insignias.test.ts` e
`estante.test.ts` cobram, nos dois sentidos. A arte vai em
`public/assets/specialties/<CODIGO>.png` e o fundo do certificado em
`public/assets/certificates/<CODIGO>.png`; `veredas.test.ts` cobra as duas. `veredas.test.ts` reprova laboratório que abra com verificação
já verde, verificação sem passo a passo, e módulo que repita o próprio nome
numa lição.

As questões da vereda passam pelas mesmas travas das provas: `qualidade.test.ts`
as inclui, então alternativa errada sem `porque`, correta sistematicamente mais
comprida e pergunta repetida reprovam ali também.

**A insígnia e a abertura saem no mesmo push, e é exceção consciente.** O
normal é `supabase/` antes e a tela depois. Aqui não dá: `estante.test.ts`
cobra que toda insígnia semeada no banco tenha lugar na estante, e o lugar da
vereda sai de `veredasAbertas()` — semear a linha com a vereda ainda
`emConstrucao` reprova ali, e com razão. O que sobra de risco é a janela de
alguns minutos em que o `deploy.yml` termina antes do `supabase.yml`, e ela não
alcança ninguém: a vereda leva catorze lições para ser concluída, e
`evaluateBadges` roda de novo na atividade seguinte de quem quer que seja.

**Comentário dentro de template de CSS não leva crase.** `CSS_WORD` e
`CSS_FOLHA` são template literals, e um `` `flex: 1` `` escrito dentro de um
comentário fecha a string no meio. Aconteceu três vezes num dia. O `tsc` pega —
é erro de sintaxe —, mas o servidor de desenvolvimento continua servindo o
módulo antigo, então a tela parece certa e a medida que se faz nela é de um
arquivo que não existe mais. Rode o `tsc` **antes** de medir qualquer coisa no
navegador.

**Escada de `if` por tipo de lição ignora em silêncio o tipo novo.** As travas
de vereda escolhiam o mapa de passo a passo com uma escada de `if` terminada em
`if (l.tipo !== 'laboratorio') return []`. O editor de texto entrou como sexto
tipo e **passou por três travas sem ser olhado**: não abriu resolvido por sorte,
não citou meta inexistente por sorte, e não ficou sem passo a passo por sorte. É
a mesma família do `describe.each` com quatro trilhas escritas à mão. Hoje é um
`switch` exaustivo com `never` no `default`: o sétimo tipo não compila até
alguém dizer de onde sai o passo a passo dele.

**Consulta que volta para tela que já saiu não avisa, e depois avisa errado.**
Efeito busca, a pessoa sai, a resposta chega e o `setX` cai num componente que
não existe mais. No navegador o React ignora e segue — é desperdício e nada
mais. Num ambiente já desmontado é **erro**: ele procura o `window` para
decidir a prioridade da atualização e não acha. O `ci.yml` reprovou duas vezes
assim, com todos os testes passando e nenhuma asserção quebrada — a execução
saía vermelha por uma rejeição não tratada depois do fim de um arquivo de
teste. É a pior forma de reprovar, porque tem cara de flake: ganha-se a corrida
numa máquina e perde-se noutra, e ninguém desconfia do código.

São duas guardas, e qual usar depende de onde o `setX` mora. Dentro do próprio
efeito, `let vivo = true` com `return () => { vivo = false; }` ao lado. Quando a
função que escreve é **devolvida** ao chamador — o `refresh` de um gancho, que a
tela também chama —, a variável do efeito não a alcança, e aí é o ref de
`useMontado`. Ele nasce `true` e volta a `true` ao montar, porque o `StrictMode`
desmonta e remonta de propósito no mesmo fiber: guarda que só sabe descer
deixaria o gancho morto pelo resto da sessão, sem nada dizendo por quê.

E `setX(await f())` não tem onde receber guarda — a espera acontece dentro do
setter. Parte-se em duas linhas.

**O relógio solto é a mesma escrita, com outra espera.** Quinze laboratórios
escreviam o aviso que some sozinho como
`window.setTimeout(() => setAviso(...), 7000)`, solto num manipulador, sem
guardar o número do relógio. A publicação de 12 de novembro reprovou por um
deles: o relógio do laboratório de estatística disparou depois do fim do
arquivo de teste, e o React acusou "window is not defined" com os 6517 testes
passando. Fora de um efeito, o caminho é `useAgendar`, que guarda cada relógio
e cancela os que sobraram quando a tela sai; dentro de um efeito, quem cancela
é a limpeza dele. `escritaDepoisDoDesmonte.test.ts` reprova o relógio que
escreve estado fora dos dois.

**`position: fixed` só mede a janela enquanto nenhum ancestral filtrar.**
`transform`, `filter` e `backdrop-filter` viram bloco de contenção, e aí o
`inset: 0` de um modal passa a ser o retângulo daquele ancestral, e não a tela.
O `.card` da plataforma tem `backdrop-filter` — é o vidro fosco dele —, então o
cartão de explicação da insígnia, chamado de dentro de um cartão, escurecia só
a área daquele cartão e se centrava dentro dela: metade do cabeçalho saía por
cima da borda, levando junto o nome da insígnia e o botão de fechar.

Quem vê isso é navegador; o jsdom não calcula bloco de contenção nenhum, então
nenhum teste de unidade pega o sintoma. O que se testa é a promessa —
`ExplicacaoDaInsignia` se desenha no `body`, por `createPortal`, e não onde o
JSX o põe. Assim "ocupa a tela" é verdade seja de onde for que alguém o chame.

**O contador da home dizia o nome da tabela.** "890 XP", "3 dias", "82
**badges**" — o nome da tabela do banco, escrito na tela, ao lado de dois
rótulos em português. Não estoura e não confunde ninguém que já conheça a
plataforma; o que ele faz é dizer ao desbravador de dez anos que a coisa se
chama assim, e aí "insígnia" — a palavra que a estante, o relatório, o perfil e
o aviso de conquista usam — passa a parecer sinônimo de outra coisa.

`vocabulario.test.ts` ganhou a segunda regra, e ela olha para **menos** do que a
primeira, de propósito. "Percurso" é palavra portuguesa e só erra quando chega
à tela, então lá vale todo literal. "Badge" é nome de tabela e de campo, e
aparece com razão em `from('badges')`, em `badge_id` e no código de toda
insígnia do catálogo — procurar em todo literal daria dezenas de acusações a
código que está certo, e trava que se aprende a ignorar não é trava. Então ela
lê só o que é de fato pintado ou anunciado: texto de JSX e os atributos que o
navegador mostra ou lê em voz alta.

**Trilha se chama trilha; vereda se chama vereda.** No código as duas precisam
de um nome que sirva às duas — o certificado é o mesmo documento, o emblema é o
mesmo componente, o relatório lista as duas —, e "percurso" é esse nome. De
dentro do código ele escorregou para a tela: "Percurso bloqueado" no selo do
emblema, "Percurso" no cabeçalho da contabilidade do clube, "está em percurso"
no relatório entregue à liderança.

Nada disso estoura, e o estrago é lento: a plataforma passou meses
estabelecendo que as duas são coisas diferentes — vereda não tem requisito
oficial, não tem nota, não entra em percentual nenhum —, e uma terceira palavra
que cobre as duas desfaz isso em silêncio. Quem lê "percurso" não sabe qual das
duas está vendo.

Na tela, então, só trilha e vereda. Como nome de identificador a palavra
continua valendo, e é por isso que ela aparece tanto neste documento:
`percursoDoCertificado` responde pelos dois currículos e precisa de um nome que
sirva aos dois. `vocabulario.test.ts` lê a árvore do TypeScript e olha só para
texto de JSX e literais — comentário não é nó e fica de fora sozinho, e o miolo
de `${...}` também, porque ali dentro é código. A CC003 é a exceção declarada:
lá "o caminho absoluto diz o percurso inteiro" fala de pasta, e é português
comum.

**O grupo de HM079 e HM090 se chama Fina Arte na tela, e só na tela.** Na
classificação oficial a área é "Artes e Habilidades Manuais", e é de lá que vem
o HM do código; no painel o grupo se lê com o nome do Mestrado que o fecha
(`NOME_DO_MESTRADO`), para que o grupo e o prêmio dele não pareçam duas coisas.
Quem escreve o rótulo é `nomeDoGrupo`, em `curriculum/index.ts`, e a família no
registro continua a da área oficial: o código do Mestrado sai dela
(`slugDaFamilia`), e trocá-la tiraria do banco o
`mestrado_artes_e_habilidades_manuais` já semeado. Ele se chamou Design por um
dia, e saiu por isso também: é o nome do grupo de veredas, e `mestrado_design`
já é o código do Mestrado delas.

**Link externo é sempre `<a target="_blank">`**, pelo componente `LinkExterno`.
`window.open` funciona no computador e falha no celular.

**`select('*')` engole coluna que divide nome com função do schema.** Existe uma
função `is_admin()`, e o supabase-js lê nome de função como campo computado —
que só entra quando pedido. O `*` devolvia a linha inteira **menos** `is_admin`,
justamente o campo que libera o painel administrativo. O banco nunca errou: quem
parou de saber da coluna foi o compilador. Nomeie as colunas que a tela usa —
resolve isso e para de arrastar `security_answer_hash` para o navegador.

**Forma que vai para coluna jsonb é `type`, nunca `interface`.** O TypeScript só
dá index signature implícita a apelido de tipo, então a mesma forma é aceita
como `type` e recusada por `Json` como `interface`. Trocar de volta parece
inofensivo e quebra a gravação do rascunho. Está anotado em `ConferenciaEtapa`,
`RespostaEtapa` e `ParDeLigar`.

**Texto do banco vira união do domínio por `umDe`, nunca por `as`.** Não há enum
no Postgres aqui: `public_name_form`, `status`, `level` e `tier` são `text` com
CHECK, e chegam como `string`. `umDe` confere contra a lista e reclama no
console quando não reconhece. **O padrão sempre cai para o lado que reivindica
menos** — `'anonymous'`, `'revoked'`, `'basico'`, `'not_started'`. A assimetria é
o ponto: exibir como válido um certificado cujo estado não se conseguiu ler é
afirmar o que não foi conferido.

**Função que lista dado de outra pessoa entrega só o que ela escolheu mostrar,
e a escolha se aplica no banco.** O `leaderboard` devolvia o nome inteiro e a
forma escolhida ao lado, e quem aplicava a forma era a tela: o "Anônimo" e as
iniciais existiam só no desenho, e o nome completo estava na resposta, a uma
aba das ferramentas do navegador. E a função era concedida a `anon`, então a
chave publicável bastava para pedir a lista sem conta nenhuma. Nada disso
estoura, e a tela mostra o nome certo, que é por que durou. Hoje o nome sai
formatado de lá, a foto de quem é anônimo não sai, e só quem entrou chama
(`20261223200000_ranking_com_o_nome_publico`). Função `security definer` nova
que lê de outra pessoa segue a mesma régua: a tela é desenho, e o que a
resposta traz é o que se entregou. `rankingPrivado.test.ts` cobra.

## Onde mora o resto

O porquê de cada decisão de assunto — de cada vereda, de cada programa
imitado, de cada motor — mora em `docs/decisoes/`, um arquivo por assunto, com
as palavras de quando a decisão foi tomada. **Antes de mexer num assunto, leia
o arquivo dele**: quase todo defeito que aparece ali já foi pago uma vez, e o
arquivo diz qual. Decisão nova de um assunto vai no arquivo dele; regra que
vale para a plataforma inteira vem para cá. Comentário de código que cita "o
CLAUDE.md" pode estar apontando para um desses arquivos, que nasceram dele.

- [`conquistas.md`](docs/decisoes/conquistas.md) — **As conquistas.** Insígnias de laboratório de vereda, ofensiva, XP, as sete classes, as escadas, as curiosidades, a Faixa e os Mestrados.
- [`veredas.md`](docs/decisoes/veredas.md) — **As veredas.** O que é uma vereda, como ela se registra, emite Token.Web(), exige outra e entra no relatório; a arte de trilha e de vereda.
- [`exemplos-da-teoria.md`](docs/decisoes/exemplos-da-teoria.md) — **Os exemplos da teoria.** As telas fotografadas do próprio laboratório, vereda por vereda, e o exemplo que não pode ser o gabarito.
- [`trilhas.md`](docs/decisoes/trilhas.md) — **Os laboratórios das trilhas.** O navegador da AP034 e da AP044, a pesquisa e o diagrama da AP045, os laboratórios de escritório da AP042 à AP044, a AP063 e a AP064, e a AP052.
- [`programacao.md`](docs/decisoes/programacao.md) — **Programação: CC001 a CC006.** Scratch, Python, o pip no terminal, o SQLite e o projeto de programa.
- [`explorador.md`](docs/decisoes/explorador.md) — **O Explorador: CC-ES001.** A janela do Explorador, a seleção, o laço, o teclado e o desfazer.
- [`interface.md`](docs/decisoes/interface.md) — **A interface da plataforma.** O fundo, o visual de placa e a letra, as cores de destaque e de estado, o painel de tarefas, o editor de código e a fonte, as duas marcas, a rolagem, o esqueleto de carregamento, o zoom do iPhone e a descrição da plataforma.
- [`word.md`](docs/decisoes/word.md) — **O Word: CC-ES002.** A folha, os estilos, a legenda e os campos, o controle de alterações, o pincel e a entrega.
- [`ortografia.md`](docs/decisoes/ortografia.md) — **A ortografia.** O corretor (VERO no Hunspell), as palavras do clube e o dicionário pessoal.
- [`planilha.md`](docs/decisoes/planilha.md) — **A planilha: CC-ES003.** O motor de fórmulas, a grade do Excel, a dispersão e a regressão.
- [`pdf.md`](docs/decisoes/pdf.md) — **Os documentos portáteis: CC-ES004.** O motor de PDF, o reconhecimento, a assinatura e o digitalizador.
- [`comunicacao.md`](docs/decisoes/comunicacao.md) — **Contas, nuvem e correio: CC-ES005 a CC-ES007.** O correio, o cofre e a conta, a nuvem, a agenda e a sala de reunião.
- [`dados.md`](docs/decisoes/dados.md) — **Dados: CC-ES008 e CC-ES009.** O formulário, a tabela dinâmica e o caderno da análise.
- [`office.md`](docs/decisoes/office.md) — **A janela do Office.** A casca comum do Word, do Excel, do PowerPoint e do Access, e a edição com cursor e teclado.
- [`apresentacoes-e-projetos.md`](docs/decisoes/apresentacoes-e-projetos.md) — **Apresentações e projetos: CC-ES011 a CC-ES013.** O PowerPoint, o projeto documental e o projeto de dados.
- [`design.md`](docs/decisoes/design.md) — **Design: CC-DG001 a CC-DG006.** O editor de design, o vetor, a foto, a identidade visual, a diagramação e o projeto.
- [`frontend.md`](docs/decisoes/frontend.md) — **Front-end: CC-FE003 a CC-FE007.** O Node simulado, a página viva, o TypeScript, o React e a publicação.
- [`mobile.md`](docs/decisoes/mobile.md) — **Mobile: CC-MB001 a CC-MB005.** Os simuladores de Dart, Kotlin e Swift, os aparelhos e o projeto mobile.
- [`backend.md`](docs/decisoes/backend.md) — **Back-end: CC-BE001 a CC-BE006.** Express, ASP.NET Core, Java, pandas, R e o projeto de servidor.
- [`sistemas.md`](docs/decisoes/sistemas.md) — **Sistemas: CC-SI001 a CC-SI005.** Os simuladores de C, C++, Go e Rust, o Valgrind e o projeto de sistema.
- [`infraestrutura.md`](docs/decisoes/infraestrutura.md) — **Infraestrutura: CC-IE001 a CC-IE003.** Bash, Docker, ssh, Caddy e a implantação.
- [`travas.md`](docs/decisoes/travas.md) — **As travas.** Cada teste que guarda uma decisão, e o que ele reprova.

## O que os testes cobram do currículo

`src/curriculum/qualidade.test.ts` reprova a build quando:

- a alternativa correta é sistematicamente a mais comprida (é a estratégia de
  quem não estudou);
- alguma alternativa errada não diz *por que* está errada (campo `porque`);
- a alternativa certa carrega `porque`;
- questão de ordenar traz o ano do próprio evento, ou numera fora de 1..n;
- verdadeiro/falso pende demais para um lado.

Questão nova: a definição vale uma vez. Depois dela vêm as que medem
entendimento — consequência, discriminação entre o que se confunde, e
diagnóstico. Cobrar melhor não é usar palavra difícil.

E a definição vale uma vez **na prova inteira**. A AP035 perguntava "O que é
Inteligência Artificial generativa?" e, sete questões depois, "O que é IA
generativa?" — mesmas alternativas, mesma explicação. Quem sabia uma acertava
duas, e a nota deixava de dizer o que dizia. O teste compara enunciados depois
de normalizar as siglas, e compara também a alternativa correta, que é o que a
repetição de fato entrega.

## Ninguém faz a mesma prova duas vezes

A ordem das questões era a mesma para todo mundo, e o conjunto perguntado era
o conjunto inteiro. "A terceira é a certa da segunda" é um recado que se passa
adiante em dez segundos e vale para sempre — e quem o recebe atravessa o módulo
sem ler uma linha. São três medidas, e as três se multiplicam:

- **as alternativas embaralham** — isto já existia, e o `porque` de cada errada
  continua colado nela porque o retorno é por id, e não por posição;
- **a ordem das questões embaralha** — quem decorou "a 5 é a do relógio" perde
  a referência;
- **o reservatório é maior do que a prova** — com x+3 escritas e x perguntadas,
  duas tentativas quase nunca trazem o mesmo conjunto.

Tudo isso mora em `sortearQuestoes`, em `src/lib/questoes.ts`, e vale para
lição de trilha, teoria de vereda e prova final — as três passam por ela.

**A lição diz quanto pergunta, e a prova diz numa tabela.** `perguntas` é um
campo da lição; a prova usa `PERGUNTAS_POR_PROVA`, em `finalExams.ts`. Sem
declarar nada, pergunta-se tudo — que é o que a plataforma sempre fez, e o que
continua acontecendo em lição que ainda não ganhou extras. **A mudança de
comportamento acompanha o conteúdo, e não a data do deploy.**

Declarar sem ter as extras seria pior do que não declarar: a lição encolheria
em silêncio, cobrando menos do que o requisito pede. `qualidade.test.ts` cobra
os dois lados — reservatório de pelo menos `perguntas + 3`, e nunca menos de
três perguntas, porque numa prova de duas questões cada acerto vale 50% e o
`LIMIAR_DOMINIO` para de medir qualquer coisa.

**Na prova final, o sorteio cobre antes de completar.** Cada prova foi escrita
para cobrir os requisitos da trilha, e a nota é uma porcentagem sobre o que foi
sorteado — não uma marcação requisito a requisito. Enquanto nenhuma questão
dizia o que media, sortear era abrir buraco às cegas: requisito com uma questão
só podia não cair.

Hoje toda questão de prova declara em `requisitos` os códigos que ela mede — e
uma pode medir vários, como a de ligar sete termos às definições. `sortearCobrindo`
monta primeiro o conjunto que toca em todo requisito e só então completa ao
acaso; `minimoParaCobrir` conta esse conjunto sem sortear, e é o piso que a
trava confere. **As duas usam o mesmo laço**, de propósito: por uma hora foram
dois parecidos, e aí a trava passaria a conferir uma conta que o sorteio não
faz.

A lição não declara requisito, e não é esquecimento: as questões dela são todas
do mesmo assunto, que já está em `requirementCodes` — qualquer subconjunto
cobre o que ela ensina.

**Ligar as questões aos requisitos mostrou o que a prova não perguntava.** A da
AP034 nunca mencionava website, site de busca nem filtros de conteúdo; a da
AP042 nunca mencionava o tipo de monitor. Quatro requisitos de teoria que a
trilha ensina e a prova não cobrava — e as duas diziam, no próprio comentário,
que cobriam os requisitos. Ganharam questão, e a trava agora exige que todo
requisito que não seja de prática tenha pelo menos uma.

**E a prova cobra requisito de prática medindo o que governa o gesto.** As cinco
provas cobrem hoje todos os requisitos das suas trilhas, os de fazer inclusive —
o pacto de uso, as marcas de HTML escritas à mão, copiar e mover pasta, produzir
imagem com IA. Quem mede o gesto é o laboratório, que observa cada um acontecer;
a prova mede a decisão que está por trás dele. Não "você assinou o pacto", e sim
o que cada cláusula evita; não "você copiou uma pasta", e sim o que copiar e
mover deixam no lugar de origem; não "você baixou um arquivo", e sim o que um
nome terminado em .pdf.exe faz com quem lê só o começo. Escrever a pergunta como
autodeclaração — "você fez?" — seria devolver à prova exatamente o que a
plataforma inteira evita.

**Questão que mede vários requisitos é o que mantém a prova curta.** O piso do
sorteio não é o número de requisitos: é quantas questões bastam para tocar em
todos. Uma de associar que liga sete marcas ao que cada uma produz cobre sete
gastando uma vaga — e foi assim que as cinco provas passaram a cobrir tudo com o
piso **caindo**, e não subindo. É o que `minimoParaCobrir` conta, e a trava
confere.

**Trava que lê o sorteio não é trava.** Ligar o sorteio na prova fez dois testes
passarem a examinar uma amostra onde eles queriam examinar o que foi escrito: o
de enunciado repetido compararia o subconjunto do dia, e duas questões iguais
escapariam até o sorteio trazer as duas juntas; e o de variedade de tipos
perguntava se a prova da AP041 tem questão de ligar, que é uma só — a resposta
passou a depender do embaralhamento, e a build ficou vermelha sem ninguém ter
mexido em nada. Os dois leem `todasAsQuestoesDaProva`, que devolve o
reservatório sem sortear e existe para isso. O sorteio tem travas próprias, em
`index.test.ts`.

**Trava com lista de trilhas escrita à mão para de conferir sozinha.** As travas
estruturais do `index.test.ts` — código de lição repetido, requisito citado que
não existe, requisito sem lição, dois módulos apontando para o mesmo
laboratório — enumeravam quatro trilhas num `describe.each`. A AP043 abriu e não
entrou na lista; a AP044 também não. Nenhuma das duas omissões reprova coisa
alguma: a build segue verde conferindo as trilhas velhas, que é a pior forma de
falhar, porque é indistinguível de estar tudo certo. As listas saem de
`getOpenSpecialties()` hoje, e trilha aberta é conferida no dia em que abre. Com
a guarda contra o vazio junto, que é o de sempre — lista que esvaziasse deixaria
a build verde por não ter conferido nada.

## As outras travas

Quase todas nasceram de um erro que já aconteceu. Se uma delas reprovar, ela
está fazendo o trabalho dela — leia a mensagem antes de contorná-la. O `ci.yml`
roda em push de qualquer branch, então elas te encontram antes de existir PR.

A lista inteira, com o que cada uma reprova, mora em
[`docs/decisoes/travas.md`](docs/decisoes/travas.md).

No `supabase.yml`, a checagem dos tipos e a do `Confirm email` rodam **depois**
dos deploys, de propósito: deixam a execução vermelha sem segurar o que já
estava pronto para subir. As duas foram parar ali por terem feito o contrário
uma vez.

**A regra da senha mora no código, e o `supabase.yml` a grava no projeto.** São
nove caracteres com letras e números, em `src/lib/regraDaSenha.ts`. Escrita só no
painel, ela seria um número que ninguém daqui enxerga, e no dia em que a tela e o
servidor discordassem o formulário aceitaria a senha que o servidor recusa um
segundo depois — em inglês. É a única configuração de Auth que este repositório
**escreve**, e não só lê: o passo manda os dois campos e nada mais, porque um
PATCH deixa de fora o que o corpo não nomeia, e relê depois para não confiar num
200 que ignorou um campo. As duas Edge Functions que mexem em senha têm a sua
cópia da regra (Deno não importa de `src/`), e `regraDaSenha.test.ts` confere as
quatro pontas.

**Segredo posto não é segredo aceito.** O `supabase.yml` conferia que o
`SUPABASE_ACCESS_TOKEN` não estava **vazio**, e essa é outra pergunta. Token
posto e recusado morria lá embaixo, no `supabase link`, como `Unexpected error
retrieving remote project status: {"message":"Unauthorized"}` — frase que não diz
qual dos dois segredos, nem de que conta, nem para onde ir, e que de fora parece
projeto apagado. Aconteceu duas vezes seguidas, e a primeira já tinha sido
re-executada por alguém lendo aquilo como instabilidade. Tudo depois dele ficou
**pulado**: migrations, segredos das funções, os deploys e a conferência dos
tipos.

Agora há um passo antes do CLI, e ele reprova **só no 401** — a única resposta em
que o `link` vai falhar um segundo depois de qualquer jeito. É isso que o separa
da conferência dos tipos, que reporta lá de baixo justamente para não virar
portão: esta não segura nada, ela nomeia o que já ia acontecer. Em qualquer outra
resposta ela avisa e deixa correr, porque token com escopo que a sonda não previu,
ou instabilidade para alcançar a API, não podem deixar vermelha uma execução que
o CLI teria terminado. Duzentos com o projeto fora da lista é o erro vizinho —
token válido de uma conta que não enxerga este projeto — e também só avisa: um
token estreito o bastante responderia 200 com uma lista que a sonda lê como
vazia, e recusar deploy pelo formato de uma lista é o portão que ela não pode ser.

**E "não reprovei por isso" não é "conferi".** O passo do `Confirm email`
respondia 401 e saía **verde**, dizendo apenas que não ia reprovar: a trava
passando por não ter olhado, que é exatamente o que ela existe para impedir, com
a cara de uma trava funcionando. Ela continua não reprovando — o 401 já deixa a
execução vermelha lá em cima —, mas agora escreve que **não leu**, e a execução
deixa de afirmar nada sobre o painel.

**E a diferença dos tipos sai onde a API alcança.** A conferência dos tipos
escrevia a diferença no log do job e publicava o arquivo corrigido como
artifact — e os dois são servidos de um host de armazenamento fora de
`api.github.com`, que é o único que alguns clientes alcançam: o celular, e um
agente trabalhando pela API. Para eles a execução dizia que os tipos tinham
divergido e nada sobre como, e o conserto que o passo existe para entregar não
chegava. Aconteceu no merge da CC-ES012: o Supabase atualizou o PostgREST do
projeto de 14.5 para 14.15, o gerador carimba a versão em `__InternalSupabase`,
e a divergência era essa linha só — mas só deu para saber depois que a
diferença passou a sair também como anotação, que a API de Checks devolve como
toda outra mensagem do workflow.
