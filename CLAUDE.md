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

Depois do merge: acompanhar o `deploy.yml` e, quando a mudança mexeu em
`supabase/`, o `supabase.yml`. Publicar e não olhar o resultado é entregar
pela metade.

## Comandos

```bash
npm install
npm run dev        # servidor local em :5173
npm test           # vitest, ~10.900 testes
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

**O laboratório de vereda rende a sua, e ela nasce do currículo.** Fica fora
de `INSIGNIAS`, como as de trilha e de vereda: `insigniasDosLaboratoriosDeVereda`
monta uma por laboratório das veredas abertas, e o laboratório novo entra
sozinho. O código é `lab_vereda_<vereda>_<lição>`, dos **ids** — que nunca
mudam —, e não o `lab_` sozinho dos de trilha: aqueles nascem de um `LabType`,
e a trava que cobra laboratório no currículo para todo `lab_<tipo>` acusaria
estes de órfãos. A classe fica um patamar abaixo da vereda, pela régua que já
põe o laboratório de trilha abaixo da trilha, e Amigo é o chão. O nome é o
título da lição, e a descrição diz de qual vereda ele é.

A conta sai de `conquistasNasVeredas`, do mesmo laço que soma as lições — duas
leituras dos mesmos eventos discordariam no primeiro ajuste. A conta inclui
vereda em construção, que é o certo para as escadas; a concessão não, porque
seria dar insígnia que a estante não tem onde pôr. E o laboratório de vereda
**continua fora** da escada de Laboratórios: ela conta `LabType`, e somar
duzentos laboratórios numa escada que vai até 28 a esvaziaria de sentido.

**E cai na hora.** Vencer uma lição de vereda gravava o evento e parava: nada
chamava `evaluateBadges`, e o prêmio esperava a próxima atividade numa trilha,
que quem só percorre veredas pode nunca fazer. `vencerLicaoDaVereda` grava e
avalia, e mora num arquivo próprio porque `gamification.ts` importa de
`veredas.ts` — o laço de ESM devolveria `undefined` calado.

**Duzentas de uma vez é muro, e a estante as parte por vereda.** Uma fileira só
com os duzentos e dezenove lugares seria o muro dos trinta e dois cartões de
vereda outra vez. `FileiraDaEstante` ganhou `grupos`: fechado, cada vereda diz
quantos dos laboratórios dela já vieram; aberto, um de cada vez, mostra os
lugares. `lugares` continua sendo a lista inteira, porque é por ela que a
estante se confere contra o banco. O painel não tem mais quadro de
insígnias: ele repetia a Faixa, e só a colocação no ranking, que a Faixa não
mostra, ficou lá, ao lado do nome.

**Quem já tinha vencido recebeu pela migration, com a data de quando venceu.**
`evaluateBadges` concederia na próxima atividade de cada um, mas com a data de
hoje, o contexto da ação que a disparou e trinta avisos de uma vez para quem
voltasse depois de três veredas. A `20261027160000` concede a partir dos
eventos `vereda_laboratorio` já gravados, lendo também o campo antigo
`trilha`, e `insignias.test.ts` confere que a tabela que liga evento a
insígnia dentro do SQL aponta para o laboratório certo.

**Número guardado não responde por "hoje".** A ofensiva — dias seguidos de
atividade — ficou meses parada em "2 dias", e não era conta errada: era conta
que ninguém refazia. `enrollments.streak_days` era escrita na hora da
atividade e lida na tela, e número guardado só muda quando alguém o muda, então
quem parava de estudar continuava vendo a ofensiva do último dia em que
estudou, para sempre. Nada disso estoura: o contador mostra um número
plausível, que é o que se espera de um contador funcionando.

Zerar pedia alguém rodando à meia-noite, e não há onde — o frontend é estático
no Pages e não existe agendador neste Supabase. Hoje ela se **deriva na
leitura**, em `src/lib/ofensiva.ts`, dos eventos datados que já existem.
Parar de estudar zera sozinho, sem nada rodando enquanto ninguém olha.

**A ofensiva é da pessoa, e a matrícula é da trilha.** `enrollments` tem uma
linha por trilha (`UNIQUE(user_id, specialty_id)`), então `streak_days` era a
sequência *dentro de uma trilha*, e a tela mostrava a maior entre elas. Quem
estudasse AP034 na segunda e AP042 na terça tinha duas matrículas com
sequência 1 e via **1** — dois dias seguidos contados como um. A regra é
"qualquer módulo na plataforma", e quem responde por "qualquer" é
`activity_events`, que é da pessoa.

Por tabela nenhuma nova: é a mesma decisão de "lição vencida é um evento". De
lambuja, a **vereda passou a contar** — ela não tem linha em `specialties`,
logo nunca teve matrícula onde marcar dia, e vencer a teoria de uma vereda não
mexia na ofensiva. E o histórico de quem já percorreu entra junto, porque os
eventos sempre estiveram lá.

**A virada do dia é meia-noite em Brasília, e o fuso se diz pelo nome.**
`new Date().toISOString().split('T')[0]` é o dia em **UTC**, que vira às 21h
daqui: quem estudava às 20h e voltava às 22h da mesma noite ganhava dois dias
por uma noite só, e quem estuda à noite — que é quando o clube se reúne —
vivia um dia à frente do calendário, com toda comparação a "ontem" caindo no
lugar errado. O fuso é `America/Sao_Paulo` por `Intl`, e não `-3` escrito à
mão: o Brasil acabou com o horário de verão em 2019, mas propostas de trazê-lo
de volta aparecem, e um `-3` erraria calado quatro meses por ano.

Eram **três** definições de dia na mesma base: UTC na ofensiva, o fuso do
aparelho em `diasAtivos`/`horas`/`diasDaSemana`, e nenhuma delas Brasília — as
insígnias de horário premiavam a configuração da máquina do clube. Hoje é uma
só, e `ofensiva.ts` é dona dela.

E a conta de dia é `Date.UTC`, nunca `Date.now() - 86400000`: 1º de março
menos um dia é 28 ou 29 de fevereiro, e nenhuma subtração de milissegundos
sabe disso.

**Tentativa reprovada não é módulo vencido.** O laboratório grava o evento
depois do `setCompleted`, e a teoria da vereda só chama o registro acima do
`LIMIAR_DOMINIO` — os dois só existem vencidos. A lição de trilha e a prova
final, não: elas gravam **toda** tentativa, com a nota junto. Sem o corte,
errar tudo numa lição valia um dia de ofensiva, e "completou um módulo"
passava a querer dizer "abriu e respondeu qualquer coisa", que é a
autodeclaração que a plataforma inteira evita. A nota sai da metadata que já
era gravada, então nada novo é escrito e o corte vale para o histórico.

Por causa disso o `LIMIAR_DOMINIO` saiu de `progress.ts` para
`limiarDeDominio.ts`, e continua sendo reexportado de lá. `progress.ts` importa
a conta de dia de `ofensiva.ts`, e `gamification.ts` também lê a ofensiva: as
três se fechariam em laço. Ciclo de ESM não estoura — devolve `undefined` no
meio da inicialização, e limiar `undefined` reprovaria toda lição em silêncio.

**A lista de eventos que contam existe duas vezes, e é conferida.** O painel
calcula no navegador e o ranking do clube calcula no Postgres — `leaderboard`
cruza dados de todo mundo e roda `security definer`, então a conta dele tem de
acontecer lá. `EVENTOS_DA_OFENSIVA` e `public.eventos_da_ofensiva()` são a
mesma lista em dois lugares, e duas cópias divergem no primeiro ajuste: o
clube veria dois números para a mesma pessoa na mesma tarde, nenhum com cara
de errado. `ofensiva.test.ts` lê o SQL publicado e compara nome por nome — e
lê também toda chamada de `logActivity` do repositório, cobrando que cada
evento esteja classificado como módulo vencido ou como passo do meio do
caminho (`text_saved`, `mail_sent`). Laboratório novo reprova ali até alguém
decidir de que lado ele fica; sem isso a ofensiva não andaria na lição dele e
nada mais reprovaria.

**A insígnia tem sete classes, e elas são as dos Desbravadores.** Eram bronze,
prata e ouro — escala de pódio, que não diz nada sobre percurso e não tem
degrau nenhum entre "comecei" e "terminei". Hoje são Amigo, Companheiro,
Pesquisador, Pioneiro, Excursionista, Guia e Líder: a única escala de sete que
o clube não precisa aprender, porque já sabe ordenar de cor.

**Forma e cor, e não só cor.** Cada classe tem um polígono — triângulo para
cima, triângulo para baixo, losango, pentágono, hexágono, heptágono, octógono
—, e o número de lados cresce com a classe. Cor sozinha não se lê: quem não
distingue vermelho de verde via duas insígnias idênticas, e numa estante
impressa em preto e branco ninguém via nenhuma. É o mesmo motivo de
`MarcaDaLicao` ter ícone **e** disco.

**A cor preenche a forma; o glifo vai por cima.** A composição era disco
translúcido com o glifo traçado na cor do nível, e medida contra o cartão da
plataforma — que é escuro — cinco das sete cores ficavam entre 1,1:1 e 3,0:1.
O marinho do topo media **1,10:1**, que é invisível. Com a cor no
preenchimento e o glifo em branco ou quase-preto, nenhuma classe fica abaixo
de 5,2:1. Qual dos dois se usa sai de comparar as duas contas, e não de um
limiar de luminosidade: o cinza do Pioneiro fica logo abaixo de qualquer corte
plausível e receberia branco a 2,7:1.

**O triângulo é quem manda na geometria.** As sete formas têm a mesma altura,
então o círculo inscrito do triângulo — altura sobre três — é o menor dos
sete, e é ele que decide o glifo máximo. A 61,8% da altura em diâmetro sobram
7,9%; acima de 66,7% o desenho sai pelos lados do Amigo e do Companheiro, **e
só nesses dois** — nas outras cinco continua bonito, que é o que faria ninguém
perceber. E o glifo se centra no **centro do polígono**, que no triângulo é o
centroide e não o meio da caixa: centrar na caixa o empurra para fora pela
ponta.

**"Mesmo tamanho" é o disco que a tinta ocupa, e não o fator de escala.** Os
catorze desenhos preenchem a caixa de 24 de maneiras muito diferentes — de
10,00 a 12,81 de raio, 28%. Com um fator único a chama sai visivelmente menor
que o troféu e a fileira parece desalinhada sem nenhuma conta estar errada.
Cada glifo é normalizado por `RAIO_DA_TINTA`, e o traço desfaz a escala para
os catorze saírem com a mesma espessura. Esses números são medidos fora do
repositório; trocar um ícone por outro de tamanho parecido passa pela trava, e
aí o número tem de ser remedido à mão.

**O glifo tem uma fonte só, e é a do PDF.** Havia um mapa de componentes do
lucide na tela e os traçados crus em `badgeIcons.ts` — os mesmos desenhos
escritos duas vezes. Pior: um componente do lucide renderiza um `<svg>`
inteiro, e aninhado dentro do `<g>` que escala o glifo ele abriria viewport
próprio, ignoraria a escala e jogaria o ícone no canto em tamanho fixo. Hoje
os dois lados desenham de `iconShape`.

**Toda família de conquista vai de ponta a ponta da escala.** São treze
escadas de sete degraus — requisitos, lições, módulos, laboratórios, ofensiva,
constância, sem erro, avaliações, nota máxima, trilhas, veredas, Token.Web() e
XP. Antes cada família tinha o número de marcas que coubesse, e "quinze
módulos" e "cinquenta lições" eram as duas de ouro sem custar nem de longe o
mesmo.

As escadas foram montadas **em volta dos limiares que já existiam**: 5, 10, 25
e 50 lições continuam sendo 5, 10, 25 e 50, com os mesmos códigos e os mesmos
nomes. Nenhum dos 79 códigos antigos foi aposentado — 36 degraus herdam o que
havia, 55 são novos. E o topo mira a plataforma **escrita**, e não a de hoje:
os degraus altos existem antes de serem alcançáveis de propósito, porque é o
conteúdo que vai subir até eles.

**O sétimo degrau das escadas de conteúdo é "tudo".** Requisitos, Lições,
Módulos, Laboratórios, Sem erro, Token.Web() e XP terminam em "todos" — o
total da plataforma, tirado do registro por `totaisDaPlataforma.ts` —, e o
"tudo" só vale quando nada mais estiver anunciado: a Faixa fecha no fim da
plataforma escrita, e não no fim do que existe hoje. Os números fixos de antes
fechavam essas escadas em menos de um quinto do caminho. Lições, Módulos e
Requisitos aceitam também "concluiu todas as trilhas e veredas", porque um
buraco no histórico (laboratório antigo sem tentativa gravada) deixaria quem
fez tudo um número abaixo do total para sempre.

Os sete topos de antes (`requisitos_192`, `licoes_110`, `modulos_45`,
`laboratorios_28`, `semerro_90`, `tokens_40`, `xp_12000`) saíram das escadas e
ficaram um tempo no catálogo como **edição antiga**, só para quem os tinha. Não
acrescentavam nada à Faixa, e o dono da plataforma os aposentou **com** as
conquistas, em `20261115170000_aposenta_a_edicao_antiga`: cada um deles virou o
sexto degrau de uma escada que quem o tinha já tem. `escadasAteOFim.test.ts`
cobra que nenhum volte, ao código, às escadas ou ao banco.

**A classe da insígnia de identidade vem da dificuldade do que ela marca.** A
trilha pelo nível dela, o laboratório pelo nível da trilha a que pertence — um
patamar abaixo, porque um laboratório é uma lição dentro dela e não pode valer
o mesmo que fechá-la —, e a vereda pelo tamanho, que é a única medida honesta
dela: vereda não tem nível, grava `'basico'` justamente para não reivindicar
grau nenhum.

**As curiosidades ficam fora da escala.** São cinquenta e oito, em cinco
temas — calendário da computação, ritmo, jeito de estudar, explorador e
segredos — e medem **como** e **quando** se estuda, e não quanto: não são
acúmulo e não formam escada. Dar a elas uma das sete fingiria uma ordem que
não existe. Na estante vão em círculo off-white, a forma que nenhuma classe
usa; na Faixa, em pin recortado na forma do desenho.

O catálogo mora em `catalogoDeCuriosidades.ts` e as regras em
`curiosidades.ts`, separados para a tela que só quer um nome não arrastar o
currículo junto. Cada regra devolve **quando** foi alcançada, e
`evaluateBadges` grava essa data e anuncia só o que acabou de acontecer: quem
volta depois de um semestre não recebe trinta avisos sobre coisas que não
acabou de fazer. As regras existem uma vez só, em TypeScript — por isso nenhuma
migration concede curiosidade a partir do histórico.

Regra de toda curiosidade: **alcançável por quem percorre tudo, sem fazer nada
ruim.** Por ela a Coruja (estudar entre meia-noite e cinco) se aposentou —
quem a tinha recebeu o Madrugador, com a data original —, e ficaram de fora
"voltar depois de um mês parado" e "reprovar e depois vencer". O dia tem
quatro turnos, de Brasília: Madrugador (0h), Pessoa da Manhã (6h), Pessoa da
Tarde (12h) e Noturno (18h). O segredo vazio mostra a dica, e não o nome, que
é a resposta.

**As curiosidades gravam por uma porta só, e uma vez.** Metade delas nasce
em lugar que não sabe quem entrou — a moldura dos laboratórios, o terminal, a
grade do Excel, a página pública de verificação. `registrarCuriosidade`, em
`registroDeCuriosidades.ts`, é ligado pelo `AuthProvider` ao **id** da conta,
como o dicionário pessoal, e grava cada evento com o mesmo conteúdo uma vez por
conta neste navegador: abrir o menu do botão direito é gesto de todo minuto, e
cada um virando linha em `activity_events` encheria a tabela de coisa que a
regra lê uma vez. Sem ninguém entrado, não grava nada. Depois de gravar, avalia
as insígnias — senão o segredo achado só renderia na próxima lição.

Os nomes dos eventos moram em `eventosDasCuriosidades.ts`, sem importação
nenhuma, porque quem grava é o laboratório e `curiosidades.ts` importa o
currículo inteiro: importar as regras para saber um nome fecharia o laço de
ESM. Eles não são módulo vencido, não rendem XP e **ficam fora do mural** — o
filtro é na consulta, antes do `limit`, senão dez atalhos empurrariam para fora
o que a pessoa estudou.

O atalho e o menu se ouvem **na moldura**, e não em cada programa:
`curiosidadesDaMoldura.ts` conta o que o programa imitado *atendeu*, que é o
`preventDefault`, lido depois de o evento passar por todo mundo — um
laboratório que se inscreve na janela depois da moldura ouviria depois dela.

Os segredos existem de verdade nos programas: `--help`, `whoami` e `git
checkout <id>` no terminal (a visita ao commit antigo recusa commit até a
volta, porque commit em HEAD destacado é o que ninguém acha depois); os itens
ocultos e as extensões no Explorador da CC-ES001, que ganhou um bilhete oculto
em Documentos e um convite antigo na Lixeira — esvaziar continua contando só o
que a pessoa excluiu; `import this`, `sqlite_master`, Ctrl+↓ até a última
linha da grade, `=rand()` no Word, e a fantasia repintada no Scratch. O que
está em comentário ou em texto não conta, senão o enunciado de uma lição que
citasse o segredo o daria a quem a abrisse. O texto do `=rand()` é nosso — o do
Word é da Microsoft — e passa pelo corretor, como todo documento.

**A Faixa é a estante presa num tecido, e o desenho é o mesmo para todo
mundo.** Patches das trilhas, buttons das veredas e dos Mestrados, pins das
escadas, dos laboratórios e das curiosidades, numa faixa verde que corre na
horizontal. Todo lugar existe desde o primeiro dia, as anunciadas inclusive —
a largura é o que há para fazer —, e vai se acendendo.

Ela substituiu a página da Estante, e `/estante` continua respondendo com um
redirecionamento para `/faixa`, pelo motivo do `/admin`: o aviso de conquista,
o favorito e o botão voltar ainda apontam para lá. Link escrito numa tela, não:
ele aponta para o endereço de hoje, e `App.test.tsx` reprova o que voltar a
escrever `/estante`. `lib/estante.ts` ficou sem tela e continua sendo a régua —
o catálogo de lugares que se confere contra o banco e contra a Faixa.

Três peças, e nenhuma sabe de tela. `catalogoDaFaixa.ts` monta as unidades a
partir do registro, sem lista escrita à mão: trilha nova traz o patch e os
laboratórios, anunciada traz os previstos. `empacotarFaixa.ts` prende cada
unidade no lugar mais à esquerda do grupo dela em que nenhuma **peça** toca
peça de outra unidade — peça a peça, e não uma elipse em volta da unidade,
para o anel de uma vereda se encaixar no vão da vizinha —, com a altura
sorteada da chave dela por semente fixa. E `estadoDaFaixa.ts` acende cada peça
por uma pergunta só: a pessoa tem a insígnia dela? A exceção é o Token.Web()
revogado, que apaga a peça sem tirá-la do lugar (D6).

O que se conquista acende, e não se move: o empacotamento não lê nada da
pessoa, e todo lugar existe para todo mundo. `empacotarFaixa.test.ts` cobra que
nenhuma peça toque outra, que toda insígnia que a estante tem lugar para
receber tenha lugar na Faixa, e que duas chamadas deem o mesmo desenho.

Toda peça é botão, e a Faixa é uma parada de Tab só. A acesa abre o que
rendeu; o lugar vazio abre o que falta (`lugarVazio.ts`): o nome, a classe e a
família, como se conquista, o caminho até a trilha ou a vereda, e, no Mestrado,
a família inteira com o que já foi feito. Um quadro de metas que não diz qual é
a meta é só desenho — e por meses foi assim, com seiscentos contornos de giz
que não respondiam ao clique. São setecentas peças, e setecentas paradas de Tab
fariam a Faixa impossível de atravessar pelo teclado: o foco é itinerante, as
setas andam de peça em peça na ordem de leitura e Home e End vão às pontas.

O segredo vazio é anônimo até ser achado. Na Faixa é um "?" de giz do tamanho
de um pin, qualquer que seja a peça que ele vai virar — o ME006 é um patch, e a
forma dele seria metade da resposta —, e o cartão dele diz "Segredo" e a dica,
sem nome, sem família e sem caminho. `lugarVazio.test.ts` confere todo segredo
do catálogo.

**E o lugar vazio diz quanto falta, e não só o que é.** "Concluir a trilha
inteira" era a mesma frase para quem tinha feito onze das doze lições e para
quem nunca abriu a trilha, e "quanto falta?" ficava para a pessoa contar
abrindo trilha por trilha. Com o progresso da pessoa (`useProgressoDaFaixa`),
o cartão mostra a barra com o número, os módulos com o que falta em cada um
(cada um é link para a primeira lição que falta nele), o que tranca antes —
pré-requisito, veredas essenciais, veredas exigidas — e um botão até a
**próxima lição**, e não até a capa. Com tranca, o botão some: levaria a uma
lição que abre fechada. O laboratório leva à lição dele; o degrau, ao número
da escada; o Mestrado, a cada trilha que falta; a curiosidade de contagem, ao
que já veio ("faltam terça e sábado"); a de calendário, à próxima janela.

Nenhuma conta é escrita de novo. A da trilha e da vereda é a de `continuar.ts`,
a do degrau é a `medir` da escada, e a da curiosidade é a da própria regra: as
contagens moram numa tabela só em `curiosidades.ts`, lida por
`curiosidadesConquistadas` ("chegou?") e por `contagensDasCuriosidades`
("quanto falta?"), e a janela de calendário (`proximaJanela`) varre a mesma
`DATAS`. Duas cópias diriam "falta um" a quem a regra já premiou. O resumo e
a história saem de `montarResumoEHistoria`, a mesma passada de
`evaluateBadges`. Sem o progresso — antes de ele chegar, ou sem ninguém
entrado — o cartão diz o que dizia, e nenhum número é inventado; o segredo
continua sem número nenhum.

**A arte dos pins de curiosidade mora em `public/assets/pins/<code>.png`**, e o
nome do arquivo é o código, com sublinhado: a primeira leva chegou com
`arquivo-escondido.png`, que a Faixa nunca pediria. Todo pin cabe num quadrado
e a arte se ajusta dentro dele; a exceção é declarada em `tamanho`, no
catálogo, para a arte desenhada fora da tela regular de 641 pontos — a ponte,
o teclado, a semana, o bolo, o `fim_da_planilha`. Ela guarda a escala da arte
sobre essa tela, e não a do quadrado: espremida no quadrado, a ponte sairia com
dois terços do tamanho que tem ao lado das outras. E nenhuma sai menor que o
pin-padrão — a arte cujo lado maior não chega a 641 cresce até chegar. O número
é necessário antes de a imagem carregar, porque o empacotamento reserva o lugar
sem ler arte nenhuma, e `formaDoPin.test.ts` refaz a conta a partir do arquivo,
junto com o nome de cada arte e a dos segredos inteiros.

E toda arte maior que a tela declara o tamanho, por pouco que passe. A trava
conferia uma lista escrita à mão, e nove pins de 643 a 701 pontos ficaram fora
dela: espremidos no quadrado, saíam até 9% menores que os vizinhos, com o
contorno mais fino que o deles. Hoje ela lê o cabeçalho de cada arquivo, e a
leva do Calendário entrou com dez tamanhos declarados sem ninguém escrever a
lista.

O tamanho da arte é medida; o **destaque** é decisão. O Zen do Python e o Gato
Pintado saem no dobro do tamanho na Faixa porque o dono da plataforma pediu, e isso mora em
`destaque`, e não em `tamanho`: escrito ali, o dobro faria a trava do arquivo
acusar a arte de um tamanho que ela não tem. A lista de quem tem destaque é
fechada no teste — pin não cresce sem alguém decidir.

E os pins do mesmo cacho não se encostam. A espiral foi medida para o pin
redondo provisório; com a arte, deitada, em pé e larga, os segredos caíram uns
por cima dos outros. Cada pin desce pela própria direção da espiral até a caixa
dele, girada, sair das que vieram antes.

O overloque do patch sai **da arte**: o contorno traçado da transparência
(240 raios do centro) e a cor da beirada, lidos do arquivo por canvas em
`bordaDaArte.ts`. É a regra das pastas de arte — arte nova chega com a borda
certa sem ninguém mexer no código. Sem canvas, o oval vermelho de reserva.

O patch, o button e o patch do ME006 abrem o Token.Web() **emoldurado**, o
certificado de verdade (`CertificateCanvas`) numa moldura com passe-partout e
vidro, presa num prego, com Baixar PDF e Imprimir. Imprimir manda só o
certificado para o papel, em A4 deitado: a classe `imprimindo-token` vai no
documento durante a impressão e sai no `afterprint`, senão a próxima impressão
da plataforma sairia em branco.

**O ME006 emite Token.Web(), e a conta dele existe duas vezes.** A Faixa pede
o documento sozinha quando a insígnia `mestrado_me006` aparece e não há
documento nenhum — as guardas de `TokenDaVereda`, pelos motivos escritos lá —,
e a Edge Function confere sete certificados **ativos** da lista: o Mestrado
não pode valer mais do que as trilhas em que se apoia. A lista existe no
aplicativo e na função, e `mestrados.test.ts` compara as duas, com o mínimo.
A arte do certificado dele é escura, e o nome, o código e a data saem em
branco (`coresDoCertificado`), na tela e no PDF.

**Insígnia nova não chega a quem já a tinha alcançado e parou.** Os Mestrados
nasceram depois de alguém ter fechado as sete trilhas de Internet e de
Computação, e `evaluateBadges` só roda na próxima atividade: a Faixa mostrava os
dois Mestrados e o ME006 a giz, com as trilhas todas concluídas. A
`20261115130000` concede pelos requisitos já vencidos, com a data da trilha que
fechou cada um — é a decisão dos laboratórios de vereda, pelo motivo escrito
lá. As listas dela são as de `mestrados.ts`, e `mestrados.test.ts` compara.
Família de trilha que abrir depois disto não precisa de nada: ninguém a terá
fechado antes de existir.

**O laboratório de trilha concluído também ficava sem pin.** Os laboratórios
gravam o requisito antes do evento de conclusão, e a avaliação que o requisito
dispara rodava com o evento ainda fora do banco: a insígnia `lab_<tipo>` sai
do evento, e não achava nada. A pesquisa da AP045 foi entregue, o requisito
ficou verde, e o pin dela continuou a giz — sem erro em lugar nenhum, até a
pessoa fazer outra coisa, que para quem acabou de fechar a trilha é nunca.
Hoje `logActivity` avalia **depois** de gravar o evento que conclui um
laboratório — o que `laboratorioDoEvento` reconhece e a ofensiva conta como
módulo vencido —, e a `20261115190000` deu o pin a quem já tinha concluído,
com a data da primeira conclusão. A tabela de lição para insígnia e a lista de
eventos dela são conferidas contra o código em `logActivity.test.ts`.

As duas avaliações passam a correr juntas e acham a mesma insígnia, e com
`insert` puro a segunda batia no UNIQUE e o lote **inteiro** era recusado,
levando junto a insígnia que só ela tinha achado. A gravação é `upsert` com
`ignoreDuplicates`, e anuncia só o que de fato entrou.

**A Faixa sai em PDF, desenhada pela própria tela.** Ela é DOM e CSS — o patch
é a arte numa máscara, com os fios em `mix-blend-mode` e sombra em
`drop-shadow` —, e redesenhá-la num canvas seria escrever cada material duas
vezes. O html2canvas, que vem com o jsPDF, não entende máscara nem mistura.
`exportarFaixa.ts` copia o pano para dentro de um `foreignObject`, com
`CSS_DA_FAIXA` e cada arte embutida como `data:` — uma imagem SVG não busca
nada fora dela, e arte que ficasse como endereço sairia em branco —, e o
navegador o pinta num canvas como pinta a página.

Ela sai **dobrada em quatro fileiras**, porque a Faixa inteira tem vinte e
cinco vezes a altura em largura e não cabe em tela nenhuma. A dobra não é uma
reta: nas veredas os anéis se encaixam nos vãos dos vizinhos e não há reta que
passe sem partir alguém. Cada unidade vai inteira para a fileira do centro
dela, e cada fileira desenha só as suas peças. E é PDF, e não PNG, por
medida: a textura do tecido deu quinze megabytes em PNG e quatro em JPEG da
mesma qualidade visível, e a imagem dobrada tem quase a proporção de uma A4
deitada — sai pronta para imprimir.

**Os Mestrados fecham famílias.** Um por família de trilha e de vereda, ao
concluir todas as dela, e o **ME006**, oficial: sete das onze trilhas daqui que
estão na lista do Mestrado em Ciência e Tecnologia. A plataforma conta só as
trilhas que confere — Física e Química, que estão na lista, não existem aqui, e
dizer "eu fiz" seria autodeclaração. O da plataforma diz no cartão que é da
plataforma: o relatório não pode apresentá-lo como Mestrado da Divisão. O
código é `mestrado_<família>` com sublinhado, nunca hífen — o leitor das
migrations só reconhece `[a-z0-9_]`, e o código com hífen ficaria invisível
para as travas do catálogo.

**Cada tipo de laboratório pertence a uma trilha só.** A insígnia é
`lab_<tipo>`, do tipo e não da lição: um tipo em duas trilhas rende uma
insígnia só para as duas, e o pin dele não tem como orbitar dois patches na
Faixa. O **motor** pode ser o mesmo — a redação guiada monta o relatório da
AP034, da AP041 e da AP045 —; o tipo, não. `motorDoLaboratorio.ts` diz qual tela
monta cada tipo, e `laboratoriosPrevistos.test.ts` reprova o tipo repetido.

**As trilhas e veredas anunciadas declaram quantos laboratórios terão**, em
`laboratoriosPrevistos.ts`, porque a Faixa reserva o lugar dos satélites antes
de a lição existir. É compromisso: abrir com outro número reprova até a tabela
ser mudada junto.

**O XP é por vitória, cada uma uma vez.** Era 10 por atividade de trilha,
somado também na lição refeita, e a vereda não rendia nada. Hoje ele é
derivado das vitórias já gravadas em `activity_events` (`lib/xp.ts`): lição de
trilha 15, laboratório 30, prova final 60, trilha concluída 150; teoria de
vereda 1, laboratório de vereda 2, vereda concluída 4. As trilhas ficam com pelo
menos três quartos do XP total, e `xp.test.ts` confere — a vereda entrou no XP,
e continua sendo bônus. A vitória conta na data da primeira vez: refazer não
traz a lição para a semana do ranking. `enrollments.xp` e `xp_events` deixaram
de ser escritos e lidos.

A conta existe duas vezes: aqui, para o painel (`useXp`), e dentro do
`leaderboard`, no Postgres — **dentro**, e não numa função à parte, pelo motivo
da ofensiva: uma função solta com `security definer` responderia o XP de quem
desmarcou o ranking. `xp.test.ts` lê o SQL publicado e compara valores, chaves,
limiar e lista de eventos.

**A escada Sem erro conta a teoria de vereda feita sem errar.** O evento
`vereda_teoria` passou a gravar a nota, e a teoria já vencida refeita com nota
cheia grava `vereda_teoria_perfeita`: sem ele, quem venceu com 80% nunca
alcançaria o topo da escada, e a Faixa não fecharia para quem fez tudo certo
depois.

**A estante mostra o topo de cada família, e a escada abre no clique.** Com
treze escadas, quem está adiantado tem dezenas de insígnias, e despejar todas
daria noventa e uma numa tela — o muro que os trinta e dois cartões de vereda
já foram uma vez. Na escada aberta o degrau por vencer aparece em contorno
**com a forma da classe dele**, e não como silhueta genérica: ver que o
próximo é um pentágono é o que o degrau por vencer tem a dizer.

**O catálogo em TypeScript e o banco são conferidos tupla a tupla.** O `tier`
de `insignias.ts` **nunca era lido** — a tela lê o do banco —, então os dois
divergiram em silêncio por meses: `primeira_licao` era `theory` aqui e
`footprints` na migration; `licoes_5` era `theory` aqui e `layers` lá. A trava
antiga só conferia que o **código** existia nos dois lados.
`insignias.test.ts` passou a comparar ícone e classe também.

**Apagar linha de `badges` tira insígnia da estante de alguém, e não avisa.**
`user_badges.badge_id` é `REFERENCES badges(id) ON DELETE CASCADE`: o DELETE no
catálogo leva junto toda conquista pendurada nele, sem erro e sem sinal — a
pessoa abre o perfil com uma insígnia a menos e nada explica.

Apagar é legítimo quando a insígnia foi renomeada ou dividida, que foi o caso
de `mini_html` (a vereda de HTML de quando ela se chamava mini-trilha) e
`lab_image_lab` (o laboratório de imagens antes de virar dois). O que não é
legítimo é apagar **sem antes dar a de hoje a quem tem a de ontem**, com o
`awarded_at` original — reescrever a data faria o perfil dizer que a pessoa
conquistou hoje o que conquistou no ano passado.

A exceção é quando não há a de hoje e o dono da plataforma decide apagar a
conquista junto, que foi o caso da edição antiga. A migration declara isso numa
linha, `aposentadas sem herdeira: a, b`, e `migrations.test.ts` confere que ela
nomeia **exatamente** os códigos que o DELETE apaga: uma declaração genérica
viraria a porta por onde o próximo DELETE passaria sem ninguém decidir nada.

O destino de cada uma não foi escolha nova: `veredasConcluidas` já lê os
eventos de mini-trilha, e `LABORATORIO_DO_EVENTO` já traduz
`image_lab_completed` para `image_compress`. A migration só alcança quem não
voltou desde a mudança — `evaluateBadges` roda quando a pessoa faz alguma
coisa, e quem parou antes nunca foi reavaliado.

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

**Vereda é percurso curto que vale sozinho.** Vereda é o caminho estreito que
sai da trilha principal, e é isso que ela é: nasce de uma trilha completa e se
solta dela — a sintaxe do HTML saiu da AP035 porque quem escreve HTML precisa
dela, tenha ou não feito a especialidade de Internet; presa ali, só quem
estivesse naquela trilha a encontraria. Chamou-se "mini-trilha" por uma hora,
nome que dizia o tamanho e não dizia o que a coisa é.

**Tem a forma de uma trilha, e não o peso dela.** Módulos, cada um com uma
lição de teoria e um laboratório a vencer, e progresso à vista — porque é assim
que o desbravador já sabe percorrer uma coisa aqui, e inventar uma segunda
gramática de percurso só para o material curto seria pedir que ele aprendesse
duas. O que ela não tem é requisito oficial, nota, ou entrada em percentual
nenhum. É **bônus**: rende insígnia e uma seção própria no relatório.

**Não vira uma `Specialty`**, e é decisão, não preguiça: uma especialidade
precisa de linha em `specialties`, `modules`, `lessons` e `requirements` para
gravar progresso, e a partir daí entra no percentual, na família do painel e
nas insígnias de trilha — o contrário de bônus. (No XP ela entrou depois, por
decisão própria e com peso pequeno: ver "O XP é por vitória".) O progresso da vereda sai
de eventos de atividade, que é onde as insígnias já procuram tudo.

A vereda aparece no painel como **último bloco de cursos, antes das
certificações** — junto dos percursos, porque é um; depois deles, porque é o
extra. Ficou uma vez no pé da página, atrás do mural de atividade, onde
ninguém procura curso.

**A lição de teoria da vereda é uma lição da plataforma**, e não um leitor.
Abria em tela cheia, escura, com sumário e setas, e se vencia rolando até o
fim — a pessoa entrava numa coisa que não se parecia com nenhuma lição daqui, e
o que a conclusão media era rolagem. Hoje é `TeoriaDaVereda`: o conteúdo
primeiro, as questões depois, o mesmo `QuestionRenderer` da trilha, e o mesmo
`LIMIAR_DOMINIO` para vencer.

`LeitorDeVereda` continua existindo como **referência**, por cima do editor
pelo ícone de livro, e não grava nada. Os dois desenham o mesmo conteúdo:
referência que diverge do que o laboratório mostra é pior do que referência
nenhuma. Cada exemplo roda num iframe sem `allow-scripts`, e o realce sai do
mesmo `realce.ts` do editor.

**A marca da lição é a mesma na trilha e na vereda.** `MarcaDaLicao` — um disco
com o ícone do tipo — nasceu na vereda e virou padrão. A trilha mostrava quatro
ícones soltos que só diziam feito/não feito: play não é teoria, estrela não é
laboratório, e o mesmo triângulo servia para tudo o que faltava. Agora o
**ícone diz o tipo** e o **disco diz o estado**.

**E é a mesma na insígnia que a lição rendeu.** O módulo de laboratório saía com
o erlenmeyer e a insígnia do mesmo laboratório com a proveta reta — dois vidros
diferentes, nada ligando um ao outro. Eram dois mapas de ícone, e dois mapas
divergem: agora é um só, `ICONE_DA_LICAO` em `components/ui/`, de onde
`MarcaDaLicao` e `BadgeIcon` tiram o desenho. Por isso o nome do ícone no
catálogo é `lab` e `theory`, e não `flask` e `book`: escolhe-se "o ícone do
laboratório", e o desenho vem atrás.

O nome do ícone também mora no banco, em `badges.icon`, semeado por migration —
e o `supabase.yml` corre em paralelo com o frontend, nunca antes. `iconeCanonico`
em `badgeIcons.ts` traduz os nomes velhos justamente por causa dessa janela, e
de quem restaura um dump antigo.

O laboratório é o mesmo editor da trilha — as peças saem de `ide.tsx` —, e o
que ele cobra é uma lista de ids de `htmlValidator` escrita na lição. Assim um
laboratório novo é uma lista, e não uma tela.

**Lição vencida é um evento, e não tabela nova.** `vereda_teoria` e
`vereda_laboratorio` gravam cada lição na primeira vez; a vereda está concluída
quando todas apareceram — a teoria respondida **e** os laboratórios feitos. Fica no servidor, e não no navegador, porque quem lê
metade no celular e metade no computador do clube nunca chegaria ao fim se cada
aparelho contasse a sua metade. O mural de Atividade Recente não mostra o
evento de tópico: vinte e dois deles viraria o registro de rolagem de página de
alguém.

O registro antigo continua sendo **lido**: os nomes de quando a vereda se
chamava mini-trilha, e a regra de quando abrir todos os tópicos vencia a
teoria. Nada novo entra por esses caminhos — o evento de tópico deixou de ser
escrito —, mas quem percorreu a vereda antes não perde o que fez. Uma decisão
nossa não se cobra de quem já andou.

**Emblema de trilha é oval; o de vereda é círculo.** A arte da especialidade é
o patch que se costura na faixa, 710×558 deitado; a da vereda é um disco de
592×592. O `Emblema` travava largura e altura no mesmo número e espremia o oval
para dentro de um quadrado — a trilha saía como um círculo achatado, com o texto
do emblema estreitado junto, e ninguém tinha desenhado aquele círculo. Hoje a
proporção sai da própria imagem no `onLoad` e a moldura toma a forma dela:
`border-radius: 50%` numa caixa 1.27:1 é elipse, numa caixa 1:1 é círculo. Sem
lista de códigos por forma — arte nova, em qualquer proporção, chega certa.

O outro lado dessa decisão é que a **forma passou a ser responsabilidade do
arquivo**, e não do código. Emblema de trilha entregue quadrado não estoura
nada: é desenhado como um círculo perfeito, e o que o desbravador lê no painel é
"isto é uma vereda". O contrário também. Com quarenta e três desenhos no
repositório e mais por vir, conferir isso a olho é conferir a primeira leva e
confiar no resto — `formaDaArte.test.ts` lê o cabeçalho de cada PNG e compara a
proporção com o tipo do percurso. Ela olha só o que já chegou, porque arte é
condição para abrir e não para anunciar; quem cobra a existência do arquivo são
as travas de `index.test.ts` e `veredas.test.ts`.

O espaço reservado continua quadrado, para que as duas formas se alinhem na
mesma coluna. E o selo de estado pousa **sobre a curva, a 45°**, e não no canto
da caixa: no círculo o canto quase encosta na borda, na elipse fica longe dela.

**Cartão que anuncia um prêmio leva até ele, num clique.** O cartão da trilha
concluída mostrava "Token.Web() emitido!" num `<div>` dentro do `<Link>` do
cartão: um aviso com cara de botão, que fazia o que todo o resto do cartão faz —
abrir a trilha. Quem via o aviso clicava ali esperando o documento, chegava na
trilha, e só então achava o botão de verdade no cabeçalho. Dois cliques para o
certificado, e o primeiro deles parecendo o certo, que é pior do que não ter
botão nenhum: ensina que aquele caminho não funciona.

Por isso o cartão **deixou de ser um `<Link>` só**. Âncora dentro de âncora é
HTML inválido — o navegador desmancha o encaixe e decide sozinho o que o clique
de dentro faz —, então a caixa virou um `<div>` com dois links irmãos: um para o
percurso e outro para o documento. É o mesmo defeito do `<button>` dentro de
`<button>` que o laboratório de Configurações já teve.

O bloco é um só, em `TokenNoCartao`, e serve à trilha e à vereda: as duas emitem
o mesmo documento, e duas cópias divergem no primeiro ajuste — foi por serem
duas telas diferentes que a vereda ficou anos sem ele.

**E a vereda concluída mostrava um cartão de 100% sem prêmio nenhum à vista.**
Ela nem recebia a certificação: sem `cert`, o emblema nunca chegava a
`'certificado'` e o bloco não existia. Quem terminava via um cartão igual ao de
quem não tinha recebido nada, e o Token.Web() só aparecia entrando na vereda. A
seção passou a ler `useCertifications`, o mesmo gancho do painel — a emissão
grava o `code` da vereda em `curriculum_code`, então `getByCurriculum` acha o
dela sem nada novo.

**E o cabeçalho da página usa o `Emblema`, não um `<img>`.** O defeito voltou por
ali depois de corrigido no cartão: a tela da trilha desenhava a arte por conta
própria, num `w-14 h-14`, e o oval chegava espremido de novo. Quem sabe a forma
da arte é o componente — toda tela que mostra emblema passa por ele, no tamanho
do cartão do painel, para que a medalha que se clicou seja a que se reencontra.

**Vereda tem os campos de uma trilha, e o cartão de uma trilha.** `code`,
`name`, `familia`, `description`, `emConstrucao` — os mesmos nomes de
`Specialty`, para que `nomeCompleto` sirva aos dois e o cartão seja o mesmo
cartão. Quem aprendeu a ler o de uma trilha não deveria ter de aprender outro.

**O `id` da vereda é interno e nunca muda.** É por ele que a insígnia se chama
e que os eventos de percurso são gravados; o `code` da tela pode ser renomeado
— o da vereda de HTML já foi, de `VD01` para `CC-FE001` — sem que ninguém
perca o que percorreu. Por isso a de HTML ainda tem `id: 'html'` e insígnia
`vereda_html`.

**Vereda anunciada tem zero lições, e zero de zero é tudo.** As trinta e uma
por escrever apareciam concluídas para todo mundo, com insígnia, porque
"vencidas === total" é verdade quando os dois são zero. `veredasConcluidas`
exige que exista lição, e só olha para `veredasAbertas()` — a mesma armadilha
do "zero link não é zero link quebrado". As travas de conteúdo e a de insígnia
também só valem para as abertas: semear insígnia de percurso que não existe é
prometer prêmio por nada.

**Trinta e duas de uma vez é muro, não convite.** Eram duas, e listar tudo era
listar tudo. Com as seis famílias registradas a seção passou a despejar trinta e
dois cartões — dezesseis fileiras — em cima de quem só queria chegar às
certificações logo abaixo. Fechada, ela mostra quatro, e as **abertas vêm
primeiro**: resumo feito só de cartão cinza anuncia que ali não há o que fazer.
Aberta, volta a grade por família — fechado é o convite, aberto é o catálogo, e
catálogo sem família não se navega.

**A vereda emite Token.Web(), e é o mesmo documento.** O clube não tem por que
aprender dois: mesma tabela `certifications`, mesma verificação pública em
`/verificar`, mesmo PDF, e conta nas insígnias de certificado. O que impedia
era `specialty_id NOT NULL` — a vereda não tem linha em `specialties`, e não
ter é a decisão que a mantém fora do percentual. Nenhuma tela lia essa
coluna, então ela passou a aceitar nulo.

A emissão confere **o evento**, e não requisitos: a trilha guarda os requisitos
no banco, a vereda não guarda nada — o conteúdo é código. A confiança é a
mesma dos dois lados, porque `requirement_progress` também é escrito pelo
aplicativo de quem estuda; quem protege é a RLS.

**E sai sozinho, como o da trilha.** Era botão, e a razão de então era boa: o
pedido atravessa a rede, e falhar em silêncio na hora da vitória é a pior hora.
Só que silêncio não era a única saída, e o que o botão produzia era uma vereda
concluída com o prêmio parado atrás de um clique que quem terminou não tinha
razão nenhuma para saber que existia. Hoje `TokenDaVereda` emite ao aparecer, e
o que se temia continua coberto: a falha aparece escrita, com o botão de tentar
de novo ao lado, e voltar à vereda tenta outra vez sozinho.

Emitir sozinho cobra duas guardas que o clique não cobrava. Uma tentativa por
montagem, num `ref` — o `StrictMode` monta duas vezes de propósito, e duas
emissões simultâneas passariam as duas pela conferência de "já existe?" do
servidor, que é uma leitura seguida de uma escrita. E **revogado não se emite
de novo**: a conferência do servidor só enxerga os ativos, então olhar apenas
para o ativo devolveria um documento novo a cada visita — abrir a vereda
desfaria a revogação da liderança, e ninguém saberia. Por isso o cartão recebe
os certificados daquele percurso em **qualquer** estado, e só monta depois que
essa lista chegou.

**Quem escreve o mural é o servidor.** A emissão gravava `certification_issued`
dos dois lados — na Edge Function e no aplicativo —, e toda "Atividade Recente"
saía com duas linhas de "Certificado emitido" por certificado, uma com o código
e outra sem, porque os dois lados chamavam o campo por nomes diferentes. Com a
emissão tentando de novo sozinha isso viraria uma linha por tentativa. Só o
servidor escreve; `descreverAtividade` lê `code`, e continua lendo o `certCode`
antigo de quem já tem o registro gravado.

Vereda não tem nível, tem tamanho. Grava `'basico'` — o lado que reivindica
menos — e a tela pública não imprime grau nenhum para ela: escreve que é
vereda.

**Vereda com conteúdo é conferida, publicada ou não.** As travas olhavam para
`veredasAbertas()`, e uma vereda leva vários dias para ficar pronta: enquanto
`emConstrucao`, laboratório abrindo resolvido e questão repetida só reprovariam
no dia da abertura, com tudo já escrito. Hoje elas olham para
`veredasComConteudo()` — quem tem lição é conferido. Insígnia e certificado
continuam saindo das abertas: prometer prêmio por percurso que ninguém pode
percorrer é outra coisa.

**CSS não se vê sozinho, e não se verifica por busca de texto.** A lição de
laboratório diz a `linguagem` e traz a `marcacao` a que a folha se aplica —
fixa, aberta e só de leitura na lateral, porque sem ler o `class=` não há como
escrever seletor que acerte alguém. O validador (`cssValidator.ts`) analisa a
folha pelo CSSOM do próprio navegador: o que ele descarta não conta, que é
justamente a armadilha do CSS — `colr: red` não dá erro, some. E seletor que
não casa com a página não vale: regra para uma classe inexistente é CSS que não
pinta nada. `display: flex` sozinho também não passa — o requisito é
*alinhamento*, e quem alinha é a propriedade seguinte. E a propriedade se procura por
**família**, e não por nome exato: `border: 2px solid #333` não deixa nenhuma
declaração chamada `border` — o motor expande a forma curta, e cada um expande
de um jeito. A lista de nomes exatos passava no jsdom e reprovava no Chromium,
dizendo a quem escreveu a borda certa que ela não existe.

**O exemplo da teoria se desenha do jeito que o assunto é, e quem diz é o
tópico.** Havia um desenho só, e era o do W3Schools: "você escreve" à esquerda,
"o navegador mostra" à direita. Serve ao HTML, que foi onde a vereda nasceu, e
era aplicado a tudo — na CC001 o realce de HTML não achava tag nenhuma nas
pilhas de blocos e não pintava nada, e o quadro do navegador exibia o algoritmo
da bicicleta como parágrafo. `exemploComo` decide entre `html`, `css`, `blocos`
e `texto`, e é escrito à mão de propósito: adivinhar pelo conteúdo erraria
justamente nos casos mistos. Bloco vira bloco por `blocosDoScratch.ts`, com a
cor da categoria de verdade — cor errada manda procurar na gaveta errada da
paleta —, e o que não se reconhece sai cinza, porque cinza diz "não sei".

**Vereda que ensina interface mostra a interface: o exemplo é a tela.** As
veredas de escritório e de design nasceram com exemplos em `'texto'` — um
quadro em fonte de máquina de escrever com "Inserir › Tabela › 3 colunas × 5
linhas", uma tabela desenhada com traços, uma seta entre "18h" e "19h". Era o
molde do W3Schools sem o que ele tem de bom, que é o exemplo **rodar**: quem
lia via um esboço de algoritmo repetindo o parágrafo de cima, e não via o
programa. Nada estoura — o quadro aparece, bem formatado, e não ensina nada.

Hoje o exemplo de um tópico de interface é uma sequência de `telas`: a janela
do **próprio laboratório**, fotografada passo a passo, com o botão a apertar
circulado e uma legenda dizendo o que mudou. `PassoAPasso` as desenha uma por
vez, sobrepostas na mesma célula, para trocar de passo não esperar download nem
pular a página. Exemplo que só resumia a explicação saiu, e o que ele tinha de
útil foi para a explicação; `exemplo` passou a ser opcional por isso.

Não é captura de programa comercial, e é decisão: a licença do repositório não
comporta arte de terceiros, e a tela que importa é a que a pessoa vai encontrar
no laboratório, com os mesmos botões nos mesmos lugares. E o documento
fotografado **nunca é o do exercício** — o programa do campori, a lista da
cantina, a ata da diretoria —, porque fotografar o gesto no arquivo da lição
seria pôr o gabarito na teoria.

As imagens se refazem por receita, e não à mão. `exemplos.html` é uma página
de bastidor que só existe no servidor de desenvolvimento: monta uma cena de
`src/exemplos/cenas.tsx` — um laboratório aberto com o arquivo de exemplo, que
ele recebe por `inicial` — e `NoBastidor` tira de cena a moldura da plataforma.
`scripts/capturar-exemplos.mjs` segue os roteiros de `src/exemplos/roteiros/`,
clica e digita como o desbravador faria, e grava em
`public/assets/exemplos/<vereda>/<tópico>-<n>.png`. Imagem guardada sem
receita ficaria mostrando o programa de seis meses atrás no dia em que a faixa
mudasse, e referência que diverge do laboratório é pior do que nenhuma: mexeu
na janela, rode o script da vereda e confira as telas.

O nome de cada imagem sai de `telasDoTopico`, e não é escrito à mão, e mora em
`telas.ts` e não em `veredas.ts`: os arquivos de conteúdo são importados por
ela, e a função de volta fecharia o laço de ESM que devolve `undefined` calado.
`telasDasLicoes.test.ts` cobra que toda tela citada exista, que o roteiro
produza exatamente as telas do tópico, que nenhuma imagem sobre na pasta e que
toda tela tenha legenda **e** descrição diferentes — a descrição é o que o
leitor de tela lê, e igual à legenda ela diria a mesma frase duas vezes sem
nunca dizer o que a tela mostra.

Dois erros que só a tela mostrou. A teoria da substituição dizia que trocar
"ana" por "Ana" sem "palavras inteiras" transformava "manhã" em "mAnahã" — e
"manhã" não tem "ana" nenhum; o quadro de texto afirmava o que nenhum Word
faria. E a janela de 1100 px cortava as guias contextuais no fim da fileira,
que são justamente o assunto do tópico de tabela: o padrão é 1280, e os
roteiros de tabela fotografam a 1440.

As veredas de design seguem a mesma receita, com o editor de design montado
direto em `cenasDeDesign.tsx` — ele já é um programa inteiro e não precisa do
laboratório em volta. A paleta das telas da CC-DG001 é a da unidade Jatobá, e
não a do cartaz do laboratório: aquela é a resposta do módulo 4, e a teoria a
citava inteira, com as justificativas.

A primeira captura com Shift + clique mostrou um defeito do próprio editor: o
navegador pintava, por cima da peça, a faixa de texto entre um clique e outro.
A letra da prancha é desenho; a mesa tem `user-select: none`.

As da CC-DG002 acharam mais dois. Com zoom de 800% a prancha passava da mesa,
e o `justify-content: center` a empurrava para a esquerda além do alcance da
rolagem: a borda esquerda da peça ficava inalcançável, justamente a que a
lição de ampliar manda olhar. Ela se centra por `margin: auto`, que vira zero
quando não cabe. E um caminho sem preenchimento mostrava "Vários" no campo de
cor — que é o que o campo diz de uma seleção com cores diferentes —; sem
preenchimento o campo some, e a caixa "Sem preenchimento" diz o estado.

O roteiro também fala com o mouse: `ponto` aperta num lugar do elemento, em
fração da caixa dele, e solta ali ou depois de arrastar. É assim que a gota
das telas é desenhada com a caneta, nó por nó.

A CC-DG003 fotografa o editor de foto com fotos próprias — o lago e o emblema
de `src/exemplos/fotosDeExemplo.ts`, geradas pelo mesmo motor do laboratório
—, e não a do acampamento: a inclinação, o recorte e a cor da placa daquela
são a resposta das lições. O `ponto` passou a aceitar `com`, que segura o
Shift do clique que soma à seleção da varinha.

E a primeira captura achou um defeito do editor: digitar **-50** na
Temperatura gravava **50**. Com só o "-" no campo de número o navegador lê
vazio, `Number('')` é zero, e o React reescrevia o campo com o zero, apagando
o sinal — a foto esquentava em vez de esfriar, sem nada explicar. O campo
guarda o texto agora (`CampoDeNumero`), e `LaboratorioDeFoto.test.tsx` cobra.

A CC-DG004 era o caso mais claro de gabarito na teoria: o laboratório
constrói a marca da Ipê, e a teoria mostrava a Ipê pronta — o conceito, a
paleta inteira com os cinco códigos, o mínimo de 38. As telas usam a marca
da unidade Buriti, de `src/exemplos/marcaDoBuriti.ts`, com outras formas,
outras cores e outra letra, e `exemplosDaIdentidadeVisual.test.ts` reprova se
a paleta ou o mínimo das duas coincidirem. As questões continuam falando da
Ipê, e são conferidas contra ela.

A CC-DG005 fotografa o diagramador com o guia da caminhada ecológica, de
`src/exemplos/guiaDaCaminhada.ts`: três colunas de 36 mm em vez de duas de 57,
outros estilos, o lobo-guará a 191 e 293 ppi em vez da foto da unidade a 137 e
285, e outras cores na prova. `exemplosDaDiagramacao.test.ts` confere a teoria
contra o guia, as questões contra o boletim, e reprova se os dois passarem a
dividir uma malha, um par de ppi ou uma cor.

A primeira captura achou um defeito do diagramador: com a ferramenta de imagem
ou de texto na mão, clicar em cima de um quadro de texto não fazia nada. O
quadro engolia o clique para se deixar selecionar, e a página nunca o
recebia — a foto não se punha em cima de uma coluna de texto, que é
justamente onde ela vai, e o botão parecia quebrado. O laboratório não sentia
porque as fotos dele chegam postas. Com ferramenta de criar, o clique passa;
`LaboratorioDeDiagramacao.test.tsx` cobra.

A CC-DG006 tinha o caso mais grave: a teoria percorria o próprio convite do
Acampamento das Famílias, e os quadros traziam os três rascunhos, o motivo de
cada descarte, a hora que o público pede e os nomes dos finais — as respostas
dos módulos 6, 7 e 8. A teoria fala do mutirão do córrego, de
`src/exemplos/mutiraoDoCorrego.ts`, e os sete tópicos que ensinam um gesto
o mostram nas janelas das veredas exigidas: o editor de design para o
símbolo e o post, o de foto para exportar sem perder o original, o
diagramador para o vetor no papel e a nuvem para separar e nomear. Os tópicos
que só existem no caderno da lição ficam em prosa, porque o caderno lê as
imagens e as respostas do convite direto, e fotografá-lo seria mostrar o
gabarito. `EntregaNaNuvem` ganhou `pastaDoProjeto`, com a do convite por
padrão, para abrir na pasta de outro projeto.

A CC-ES001 tinha um quadro de texto em cada um dos vinte e três tópicos — a
listagem de pasta, a árvore desenhada com traços, o "ERRADO / CERTO" de dois
nomes —, que é o molde da CC003 e serve lá porque o terminal **é** texto. No
Explorador não serve: as telas mostram onze gestos no laboratório, e os doze
tópicos sem botão (formato aberto, 3-2-1, o que esvaziar deixa no disco)
ficaram em prosa. O computador fotografado é o notebook da unidade Tucano, de
`src/exemplos/discoDaUnidade.ts`, e não o do clube: lá os dez nomes da Área de
Trabalho, o relatório na versão errada e os inscritos que só sobraram na cópia
são as respostas. `LaboratorioDeExplorador` ganhou `disco` por isso, com o do
clube por padrão, e `exemplosDeArquivos.test.ts` reprova se os dois
computadores dividirem um nome.

A CC-ES003 era o caso mais grave: a teoria percorria a própria pasta do
acampamento que o laboratório arruma. A diária de 45, os doze inscritos, a
tabela de conselheiros sem a Arara e a lista da Onça que o FILTRO traz, os
gastos de 820, 910 e 1180 — tudo resposta de alguma lição. As telas fotografam
a excursão de outubro, de `src/exemplos/excursaoDeOutubro.ts`: a refeição a
18, dez participantes, uma tabela de ônibus em que a Jaguar não tem ônibus. `LaboratorioDePlanilha`
ganhou `inicial` e `arquivo` por isso, com a pasta do acampamento por padrão.

A primeira captura achou um defeito que valia para todo laboratório de
planilha: **nenhuma coluna cortava nada**. A grade tinha `table-layout: fixed`
e a célula tinha `overflow: hidden`, mas a tabela não tinha largura declarada —
e o navegador só obedece ao layout fixo com largura declarada. Sem ela, a
coluna se alargava até caber o conteúdo, e a tarefa do módulo 1 da CC-ES003,
que diz que "nenhum nome cabe na coluna A", aparecia em cima de uma tela com
todos os nomes inteiros. A tabela declara a soma das colunas agora, e o número
que não cabe vira cerquilhas, como no Excel. A medida do número
(`larguraDoNumero`) conta pontuação e espaço pela metade: contando tudo a sete,
como a conta dos dois cliques na borda (`larguraQuePede`), o total em moeda da
AP044 virava `####` numa coluna em que ele cabe com folga — e foi a trava que
clica daquele laboratório quem pegou. A do número nunca passa da outra, então a
coluna recém-ajustada nunca mostra `####` no número que a ajustou.

E o arrasto da alça, no roteiro, se mede contra a alça e não contra a célula:
o canto da célula fica por baixo da alça, mas o navegador entrega o clique à
célula, e o arrasto vira seleção em vez de preenchimento.

A CC-ES004 também citava a pasta do laboratório: a caixa de Imprimir desenhada
com colchetes em cima da ata, a procura por "Chácara" no recibo, o "Filcia"
que o reconhecimento grava, a pergunta da Tia Rute na margem. As telas
fotografam a gincana da primavera, de `src/exemplos/gincanaDaPrimavera.ts` —
outros arquivos, outro papel fotografado (a nota da papelaria) e outras
pessoas —, e `LaboratorioDePdf` ganhou `outra` para abrir nela: a pasta, a
atividade, o papel do digitalizador e quem assina e comenta, com os do
acampamento por padrão. `exemplosDePdf.test.ts` confere as legendas pelo
motor e reprova se as duas pastas dividirem um arquivo ou uma linha.

E a captura achou dois defeitos do laboratório, os dois invisíveis no jsdom.
**O digitalizador nunca teve moldura.** Os três embrulhos dele tinham nomes
que folha nenhuma definia, e a limpeza de classes da CC-ES012 os tirou com
razão — mas a folha do digitalizador desenha as mesmas peças com outros nomes,
`scan-celular`, `scan-palco` e `scan-controles`, que ninguém usava. O
aplicativo saía colado embaixo do leitor, sem a mesa em volta do papel, e
enquadrar perdia o sentido: a mesa é o que se tira da foto. Hoje ele abre por
cima do leitor, como o celular por cima da mesa.

**E o contador da procura ficava fora da tela.** A faixa do leitor não
quebrava linha e rolava de lado, e os onze comandos com nome já ocupam 1230
px: a caixa de procurar e o "1 página" ficavam além da borda direita em
qualquer notebook. É o número que o requisito 5 manda ler como prova, e ele
estava atrás de uma rolagem que ninguém faz. A faixa quebra linha agora.

A CC-ES005 fotografa as contas dos Aventureiros Estrela Guia, de
`src/exemplos/aventureirosEstrelaGuia.ts` — o clube das crianças menores, com
outra diretoria, outras senhas, outros aplicativos, outro vazamento e outras
mensagens —, e não as do Clube Pioneiros: lá a senha repetida em quatro
contas, o formulário no endereço da Marta, a FotoMágica que lê as mensagens e
a loja de camisetas que vazou são as respostas. São três programas, e a cena
escolhe qual pela lição, como o laboratório; `LaboratorioDeContas` ganhou
`outra` por isso, com as contas do clube por padrão, e
`exemplosDeContas.test.ts` reprova se os dois clubes dividirem um endereço,
uma senha, um aplicativo ou uma mensagem. A senha de lista fica de fora dessa
conta, de propósito: `Senha@123` está no cofre do laboratório porque todo
mundo a escolhe, e ensinar que ela está nas listas é a matéria.

O motor reconhece o aplicativo do intruso pelo **id**, `acesso-remoto`, e não
pelo nome. O exemplo nasceu com outro id, e a tela mostrava o aplicativo
estranho na lista enquanto `portasAbertas` dizia que só havia duas portas —
a legenda das três portas afirmava o que o motor não via. Apareceu
escrevendo a trava que conta as portas, antes de ela rodar.

A CC-ES007 fotografa a fanfarra do clube, de `src/exemplos/fanfarraDoClube.ts`
— a mesma secretaria cuidando de outra frente, com outras mensagens, outra
lista, outros eventos, outras pessoas e outra sala —, e não o acampamento: lá
as cinquenta e duas famílias no Cco, o Daniel que saiu da lista do Falcão e a
Helena que entrou, a reunião com o Acre às 15h, o endereço do Tio Samuel e o
Tio Márcio sem agenda compartilhada são as respostas. O que continua igual é
o programa: o endereço da secretaria e o domínio, que a pessoa reencontra no
laboratório. Esta vereda era a mais amarrada às constantes do clube — os
grupos do campo de endereço, quem cabe numa lista, o arquivo grande, a grade
de disponibilidade e as janelas da sala estavam escritos no componente —, e
`LaboratorioDeComunicacao` ganhou `outra` para cada uma, com as do clube por
padrão. `exemplosDaComunicacao.test.ts` reprova se a fanfarra dividir uma
mensagem, uma pessoa, um evento ou um endereço com o acampamento.

Escrever as legendas achou uma divergência: a teoria ensina três opções na
caixa de excluir um evento que se repete, e a caixa do laboratório tinha
duas. "Este e os seguintes" existia no motor (`mudarDaquiEmDiante`) e não na
tela, e é a opção que corta a série sem apagar o que já passou.
`LaboratorioDeComunicacao.test.tsx` cobra que ela corta julho e deixa junho.

E a captura passou a abrir o Chromium em português. O idioma da página não
mexe nos campos nativos de data e hora; quem manda é a variável `LANG` do
processo. Sem ela saíam "07/08/2026" e "07:00 PM" na tela do calendário, e
uma data digitada no roteiro caía com dia e mês trocados. Para campo de data
o roteiro usa `preencher`, que entrega o valor no formato da máquina.

A CC-ES006 fotografa a pasta da fanfarra na mesma nuvem, de
`src/exemplos/nuvemDaFanfarra.ts` — a Marta, o Ronaldo e a Cleide de sempre,
com outros arquivos e outros defeitos do mesmo tipo —, e não a do
acampamento: lá a lista de materiais que vai por anexo, as fichas médicas
abertas pela pasta, a pergunta sobre a Onça, o dia 17 contra o 19 e a ata que
perdeu as decisões são as respostas. `LaboratorioDaNuvem` ganhou `outra` por
isso: a nuvem de partida, o arquivo que abre, quem escreve junto e quem
provoca o conflito, com os do acampamento por padrão. O cursor da outra
pessoa estava preso à Marta e ao parágrafo do combinado, e passou a vir de
lá também. `exemplosDaNuvem.test.ts` confere as legendas pelo motor e
reprova se as duas pastas dividirem um arquivo ou uma linha.

Escrever as legendas achou duas divergências. A teoria falava em aceitar
todas as sugestões de uma vez, e o editor não tinha onde: o menu Ferramentas
ganhou "Aceitar todas" e "Rejeitar todas", como o editor de navegador de
verdade. E o histórico de versões listava as versões e nunca mostrava
nenhuma: escolher a de 4 de agosto deixava na folha o texto de agora, e a
lição de restaurar pedia para conferir o que a versão antiga dizia sem ter
onde ler. A versão escolhida aparece na folha, só para ler, e
`LaboratorioDaNuvem.test.tsx` cobra.

A CC-ES008 fotografa a encomenda da camiseta do clube, de
`src/exemplos/camisetaDoClube.ts` — o mesmo clube e as mesmas unidades,
pedindo outra coisa —, e não a inscrição do acampamento: lá o Falcão escrito
de quatro jeitos, a família sem unidade que é do Tucano, as diárias com ponto
e a agenda das vinte e cinco famílias são as respostas. As três telas do
laboratório aparecem, cada uma no seu tópico: o construtor, o Excel e o Bloco
de Notas. `LaboratorioDeDados` ganhou `outra`, com o contexto de partida, o
nome do arquivo na barra de título e o do CSV exportado, e
`exemplosDosDados.test.ts` confere as legendas pelos motores e reprova se a
encomenda dividir uma pessoa, um telefone ou um endereço com o laboratório. Os
três tópicos do dado pessoal ficam em prosa: classificar e escolher cuidado
são tela da plataforma, e não programa.

A primeira captura achou dois defeitos do construtor. **Visualizar empilhava a
prévia embaixo das perguntas**, numa faixa de meia tela: o campo recusado e a
recusa ficavam abaixo da dobra, e a recusa é o que o módulo 2 manda ver. A
prévia toma o lugar das perguntas agora, como o formulário aberto para quem
responde. E **o campo "Até" vazava pela borda direita** do diálogo de
validação: as duas metades da faixa guardavam a largura natural do campo, e só
`min-width: 0` as deixa encolher. `LaboratorioDeDados.test.tsx` cobra as duas.

A CC-ES011 fotografa a apresentação do Dia de Portas Abertas, de
`src/exemplos/diaDePortasAbertas.ts` — o mesmo clube apresentando outro
evento, com o laranja e o azul do cartaz no lugar do ouro e do verde —, e não
a do acampamento: lá os tópicos enxutos de cada slide, as cores escurecidas,
os custos que mudaram na planilha e os slides que se juntam no corte são as
respostas. Cada estado do evento parte do conserto do anterior, como as
lições. `LaboratorioDeApresentacao` ganhou `outra`, com o estado de partida e
o que a janela mostra com nome — o arquivo, a planilha, as fotos da pasta e os
tons do seletor de cor —, e `exemplosDasApresentacoes.test.ts` confere as
razões de contraste, as palavras da régua, os pixels e os megabytes das
legendas pelo motor, e reprova se as duas apresentações dividirem um título
ou um tópico em qualquer estado. Foi assim que o título "Programação" saiu.

O exemplo nasceu como a Feira de Especialidades, e não pode ser: a feira é o
projeto do laboratório da CC-ES012, no terceiro sábado de agosto, no salão da
igreja. Um exemplo com a mesma feira em outro dia e outro lugar faria duas
veredas contarem dois eventos com o mesmo nome. **Evento de exemplo não
reaproveita evento de laboratório de vereda nenhuma**, e não só da sua.

Da mesma volta: o aviso de Limpar Formatação dizia "saiu dos dezesseis", e
dezesseis é o tamanho da apresentação de partida — depois do corte, ou em
qualquer outra, o número mentia. Ele conta os slides que há.

A teoria ensinava a buscar escrevendo `tipo:imagem` na caixa, e a janela do
laboratório filtra numa caixa com Tipo e Data: a lição descrevia um gesto que
a pessoa não ia encontrar. E a primeira captura achou um defeito do
laboratório: no diálogo de versões anteriores o rótulo encostava na data —
"domingo28/10" —, porque `.win-bt` não é flex e o `space-between` escrito no
botão nunca valeu.

A CC-ES012 fotografa o conjunto do Dia de Portas Abertas, de
`src/exemplos/conjuntoDasPortas.ts` — o mesmo domingo que a CC-ES011
fotografa, agora com o regulamento, a planilha de controle, a inscrição de
barraca, a apresentação e as pastas dele —, e não a feira: lá a seção "Onde
está cada peça", os quatro nomes de pasta errados, o 240 digitado, o "seis" e
o "5 ou 6" e o Ronaldo na pasta da tesouraria são as respostas. As janelas
tinham a feira escrita dentro — o nome do arquivo na barra de título, a seção
que "Seção nova" escreve, as respostas que chegam depois de partir a
pergunta, os nomes das pastas no padrão —, e um clique da foto escreveria a
seção da feira no regulamento do outro evento. `ConteudoDoConjunto`, em
`metasDaCcEs012.ts`, é o que é da feira, com ela por padrão em toda
derivação; `LaboratorioDoProjeto` ganhou `outra`, e
`exemplosDoProjetoDocumental.test.ts` reprova se os dois conjuntos dividirem
uma linha, uma resposta, um slide ou uma pasta.

A primeira captura achou três defeitos do laboratório, os três invisíveis no
jsdom. **Os botões do repositório e os campos das instruções nunca
apareceram**: moravam dentro da régua de espaço usado da lateral, que tem
quatro pixels de altura e esconde o que transborda — as lições 8 e 9 tinham
os gestos no DOM e nada na tela. Hoje é `.nv-extra`, e os campos da
plataforma ali dizem a própria cor, porque pousam no branco da nuvem. **A
contagem que atravessa a aba saía zero na grade**: o Excel da CC-ES012 não
passava a pasta à `GradeDoExcel`, que lia `Respostas!B2:B20` contra a própria
aba — a tarefa fechava pelo motor e a célula mostrava 0 ao lado de seis
respostas. E **a régua do dossiê dizia "Página 0 de 5"**, com as origens no
id do motor, sem acento.

A CC-ES013 fotografa outra pergunta do mesmo clube — **quem passa mais tempo
no celular dorme menos?** —, sobre o questionário do sono de
`src/exemplos/telaESono.ts`, e não a chamada do semestre: lá a média de 15,39,
a mediana de 5 km, a Carla repetida, o 1.250 da Isabela e a correlação de
-0,70 são as respostas, e a teoria citava todos eles. A base de exemplo tem os
mesmos tipos de defeito em outros lugares — a grafia do Jaguar e do Falcão, a
Nina Oliveira repetida, dois João Victor Alves, "4 h" e "3.5", o 35 com
evidência e o 21 sem, três famílias sem resposta. As **questões** continuam
falando da chamada e são conferidas contra ela, como as da CC-DG004; a
**teoria** é conferida contra a base do sono, e
`exemplosDoProjetoDeDados.test.ts` reprova se ela voltar a citar um número ou
uma pessoa da chamada. `LaboratorioDoProjetoDeDados` ganhou `outra`.

A captura achou um defeito do motor da planilha, e ele valia para toda vereda:
**Classificar não era uma ordem** numa coluna com número e texto misturados.
Comparava número com número pelo valor e qualquer par com texto pela letra, e
isso não é transitivo — na coluna da tela, em ordem decrescente, o 5 ficava
acima do 35, e o impossível que a lição manda achar nas pontas não chegava a
ponta nenhuma. Hoje são três blocos, como no Excel: em ordem crescente o
número vem antes do texto, em decrescente o texto vem antes, e o vazio fica no
fim nos dois sentidos.

A CC-ES009 fotografa a inscrição do Campori de Primavera, de
`src/exemplos/camporiDePrimavera.ts` — o mesmo clube, os **mesmos campos** e
as mesmas abas do laboratório —, e não a do acampamento de inverno: lá os
12,40 anos, os 2,85 acampamentos, os 4,71 da Arara, os 81,25% do Falcão e o
1,05 do Davi são as respostas. A base de exemplo arma as mesmas lições com
outros números: a idade em que as três medidas concordam, os acampamentos em
que dois veteranos puxam a média, a altura com o 1,61 digitado 1,16, e o
Falcão deixando mais gente de fora e mobilizando melhor. `contextoInicial`
ganhou a base como parâmetro, `LaboratorioDaAnalise` ganhou `outra`, e
`exemplosDaAnalise.test.ts` confere a teoria contra o campori e as questões
contra o acampamento.

A CC-ES010 fotografa a mesma inscrição do campori, e pelo mesmo motivo: a
teoria citava o r de 0,91, a reta de 8,4 centímetros por ano, os 2,58 m aos
25 anos, o r² de 0,83 a 0,94 e a Arara contra a Águia, e todos são respostas
das lições. O campori tem o mesmo arranjo com outros números — o par espúrio
entre altura e acampamentos, um atípico só na altura, uma reta que extrapola
para o absurdo —, e o que a lição pergunta a teoria pergunta de outro jeito:
prevê para 12 e 22 anos, e não para 13 e 25, e embaralha a Arara com o
Jaguar, e não com a Águia. `contextoInicial` ganhou a base como parâmetro,
`LaboratorioDaEstatistica` ganhou `outra` — com o arquivo e as duas unidades
do embaralho —, e `exemplosDaEstatistica.test.ts` confere a teoria contra o
campori e as questões contra o acampamento.

O atípico do campori é uma digitação, o 1,61 trocado por 1,16, e não alguém
muito baixo. A teoria usa isso: o motivo de excluir é bom e mesmo assim se
relata, porque o r² que salta de 0,62 para 0,86 é o que alguém levaria para
a reunião sem dizer que saiu de quarenta e uma pessoas.

A foto do embaralho é cortada na altura do primeiro cartão. O segundo lista as
leituras do resultado, e elas citam a frequência e a diferença do
acampamento: são as alternativas da lição.

**A trilha também mostra a tela, e no meio do texto.** A teoria de trilha é
HTML corrido, e não tópicos: não havia onde pôr o passo a passo, e a AP034
explicava webmail, anexo e golpe por e-mail só em lista. O texto marca o lugar
com `<div data-telas="<id>"></div>`, e a lição diz em `telas` as imagens de
cada id. `partirNasTelas` (`lib/telasDaLicao.ts`) parte o HTML ali e a
`LessonPage` desenha o mesmo `PassoAPasso` das veredas entre os pedaços — no pé
da lição, o webmail apareceria três seções depois de alguém ter lido sobre
ele. A receita é a mesma: roteiro em `src/exemplos/roteiros/`, imagens em
`public/assets/exemplos/<código da trilha>/`, e `telasDasLicoes.test.ts` confere
as trilhas junto das veredas, mais o marcador sem telas e as telas sem marcador.
O marcador mora sozinho entre dois blocos, nunca dentro de lista ou parágrafo:
partir um `<ul>` no meio deixaria dois pedaços que o navegador fecharia cada um
do seu jeito.

A AP034 fotografa o webmail do laboratório de correio com a caixa do Davi, dos
Sentinelas do Cerrado (`src/exemplos/caixaDosSentinelas.ts`), e não a do
exercício: lá as cinco mensagens são a resposta de quais são golpe e qual anexo
é programa. O `MailLab` ganhou `outra` por isso, e a caixa do exercício saiu do
componente para `caixaDaAp034.ts`, onde `exemplosDoCorreio.test.ts` a compara
com a do exemplo e confere o que as legendas afirmam — o .scr, o link que diz
um domínio e leva a outro. O navegador e a busca ainda não têm tela na
teoria: o laboratório de navegação virou navegador depois (logo abaixo), e
fotografá-lo pede uma rede de exemplo que não seja a do exercício.

**O laboratório de navegação da AP034 é um navegador.** Era uma pilha de
cartões da plataforma: um campo para colar endereço, botões de "Digitaria a
senha", uma consulta que abria uma aba de verdade e cinco nomes de arquivo com
três botões cada. Ensinava a ler endereço sem nunca mostrar a barra de
endereço, e a decidir download sem nunca mostrar a janela de salvar — os dois
lugares onde a decisão acontece. Hoje `NavegadorLab` tem abas, voltar e
avançar, a barra com o cadeado e o "Não seguro", a estrela e a barra de
favoritos, o histórico (Ctrl+H) e o painel de Downloads (Ctrl+J), sobre uma
pequena internet em `navegacaoDaAp034.ts`: o buscador, o site do clube, uma
Bíblia em quatro versões, o fórum, a enciclopédia, uma livraria e um site de
"Bíblia grátis". Endereço que a rede não conhece responde como a internet
responde — não acha o site —, e o número no lugar do nome para no aviso de
certificado, como para de verdade.

Os três itens do requisito 6 acontecem pelos gestos do programa. O 6.1 é a
primeira página de três sites — a do caminho "/", e não uma de dentro; o
buscador não conta, porque é a página inicial. O 6.2 é chegar à Bíblia
**clicando num resultado** (digitar o endereço de cor não conta) e guardar nos
favoritos três textos em três versões. O 6.3 é salvar o estudo pela janela de
salvar e abri-lo pelo painel. As duas habilidades que os cartões ensinavam
continuam: digitar um endereço com caminho e consulta — e a pesquisa digitada
na barra não vale, porque o endereço dos resultados também tem caminho e
consulta —, e a enquete do fórum, onde cada link abre no navegador e se lê na
barra antes de votar.

Quatro decisões erram calado se invertidas:

- **os operadores mudam o resultado de verdade.** As aspas exigem a expressão
  nessa ordem (a NVI escreve "tudo o que *for* verdadeiro", e não aparece),
  `site:` só deixa aquele site, o menos tira a livraria. Sem isso, pesquisar
  com precisão seria preencher um campo;
- **a janela de salvar diz o Tipo, e o link mente.** O link do site de
  downloads diz "Bíblia completa em PDF"; a janela mostra o nome sem a última
  extensão, como o Windows, e "Aplicativo (\*.exe)" em Tipo. É o lugar onde o
  disfarce se desfaz na vida, e é por isso que a decisão mora ali;
- **o voto e o download não se corrigem na hora.** A tarefa diz quanto confere
  e dá a dica a pedido, como toda escolha exata; a resposta do moderador, com o
  porquê de cada link, aparece quando os seis conferem;
- **o painel, a janela do cadeado e a de salvar ficam acima da bolha de
  tarefas**, pela regra de `camadas.ts`.

Os versículos são citação breve, com o crédito de cada editora no pé do site,
e conferidos contra as edições: um versículo com uma palavra trocada, com o
nome da versão ao lado, ensinaria a confiar no que não confere. A evidência vai
no evento `web_lab_completed`, no formato que o relatório já lia.

A janela do navegador mora em `navegador.tsx`, sem estado e com cada gesto
entrando pela presença do setter, e a pesquisa da AP045 passou a vesti-la: eram
duas barras de navegador diferentes na mesma trilha.

**Os sites educativos da AP044 também são um navegador, e o WebLab saiu.** O
laboratório do requisito 5.1 — acessar e descrever cinco sites educativos —
abria o WebLab de cartões, e o WebLab era o da AP034: a Bíblia, a enquete de
senha e os downloads, que são o requisito 6 de outra trilha. A lição dizia
"você vai abrir os cinco e escrever a descrição", e a tela pedia outra coisa.
Nada estourava; a pessoa só fazia o laboratório errado.

Hoje `SitesEducativosLab` abre o mesmo navegador sobre outra rede
(`navegacaoDaAp044.ts`): o Buscador e dez sites. Sete ensinam; três falam de
escola, de estudo ou de jogo e não ensinam — um faz o trabalho no lugar de quem
estuda, um vende material escolar, um é só para jogar —, e dois deles vêm como
**Patrocinado**, em cima de tudo, nas mesmas pesquisas. "Não os cinco primeiros
que aparecerem" só se aprende onde os primeiros que aparecem não servem. A
teoria ganhou a frase que decide: educativo é o site que **ensina**, e falar de
escola não basta.

A descrição mora num caderno ao lado do navegador, pela decisão da pesquisa da
AP045: o navegador não tem onde guardar o que a pessoa pensou. Cada ficha
responde às três perguntas da teoria — assunto, para quem, o que dá para fazer
— em `CampoComOrtografia`, e vale quando dá para conferir sem ler pensamento:

- **a primeira página foi aberta**, a do caminho "/", como na AP034;
- **cada pergunta tem resposta**, com um mínimo de palavras por pergunta — o
  assunto pode ser uma palavra; "para quem" e "o que dá para fazer" não cabem
  numa;
- **não copia o site**: oito palavras seguidas do texto dele são frase, e não
  termo;
- **o assunto não é o nome do site**, e **dois sites não têm a mesma ficha**.

Anotar o site que não ensina **é possível**, e a tarefa fica vermelha com ele
no caderno: impedir o Anotar ali diria qual é qual. A tarefa diz quanto
confere — "4 de 5 descritos — 1 anotado não ensina" — e a dica, a pedido,
pergunta pelo que decide ("o site ensina ou vende?").

O que é do programa saiu antes de a segunda rede existir, pela decisão de
`word.tsx`: a busca e o que a barra entende do que se digita em
`redeDoNavegador.ts`, as abas e os atalhos em `abasDoNavegador.ts`, e o
Buscador, o histórico e as páginas de erro em `paginasDoNavegador.tsx`. Os
sites de cada rede ficam no laboratório dela.

**A pesquisa da AP045 abre o mesmo Buscador.** Ela vestia a janela e desenhava
uma busca própria: outra caixa, outra página de resultados, um endereço de
mentira na barra (`buscador.exemplo`) e um voltar que só sabia três telas. Na
mesma plataforma eram dois Buscadores, e as aspas que a AP034 ensina não
faziam nada na AP045. Hoje ela anda por endereços com `useAbasDoNavegador`,
numa aba só, e desenha `InicioDoBuscador` e `ResultadosDoBuscador`; a barra
aceita o que se digita, e página que a rede não tem responde como nas outras
duas. Três decisões erram calado se invertidas:

- **a ordem continua sendo da AP045.** `buscar` não virou `buscarNoIndice`:
  lá cada rede só filtra, e aqui a ordem é a lição — no empate a não confiável
  sobe, e o primeiro resultado não é o especializado. Os operadores, esses,
  são os mesmos (`analyzeQuery`), porque a página de resultados diz "confira
  as aspas e os operadores" quando não acha nada, e não podia estar mentindo;
- **nenhum resultado é Patrocinado.** O primeiro sobe pelo título escrito para
  ser clicado, e não por pagar: marcá-lo como anúncio seria dizer que ele não
  é confiável, que é o que a tela nunca diz;
- **a busca anotada é a que se pede, e não a que se revê.** O caderno conta
  a busca em `ir`; voltar e avançar não passam por ali, e a mesma busca
  revista pelo voltar não conta como nova.

A data vai na frente do resumo do resultado, como o buscador de verdade a
põe — é uma das pistas de quando a página foi escrita.

As duas telas gravam o mesmo evento, `web_lab_completed`, com a lição — e por
isso `motorDoLaboratorio.ts` continua dizendo que os sites da AP044 são do
motor do navegador: é por ele que um evento gravado sem a lição acha o tipo
pela trilha.

**E a evidência do relatório passou a ser por trilha.** O relatório lia só o
último `web_lab_completed` e o aplicava pelo **número** do item: os três sites
da AP034 apareciam escritos no requisito 6.1 da AP044, que é o banco de dados,
e quem fechasse a AP044 depois da AP034 perdia a Bíblia do relatório. Hoje
`evidenciaPorTrilha` guarda a conclusão mais nova de cada trilha, e cada
requisito se casa pelo código inteiro (`AP034-6.1`, `AP044-5.1`). O PDF da
ficha de pesquisa saiu junto com o WebLab: só ele o gerava.

**No CSS, o quadro do resultado precisa de uma página, e ela é escrita à mão.**
Folha de estilo posta dentro do `<body>` é só texto: o quadro mostrava a regra
escrita na tela em vez do efeito dela. Hoje a folha vai no `<style>` e o que ela
pinta é o `exemploMarcacao` do tópico — pequeno e específico, porque uma página
cheia esconderia o efeito da regra no meio de tudo o mais. Sem marcação não há
quadro nenhum: os tópicos de consulta de mídia não têm, porque um quadro de
largura fixa mostraria um estado só e ensinaria o contrário.

E a marcação erra em silêncio, que é o de sempre: as duas caixas continuam
aparecendo e a da direita mostra a página intacta. `exemplosDaTeoria.test.ts`
cobra que todo seletor da lição ache alguém — a mesma regra que o
`cssValidator` já cobra de quem estuda. Escrever a marcação obriga a olhar o
quadro: `#topo { background-color: rgb(27, 77, 62); }` saía com o texto escuro
padrão em cima do verde-escuro, e "a margem entre os dois cartões é a soma
destas duas" estava errado — margens verticais vizinhas se fundem numa só.

**Consertar é meia lição; a outra metade é dizer de que família era.** O
requisito 6 da CC002 pede identificar, corrigir **e classificar**. As duas
primeiras o computador já ajuda a fazer — o Python aponta a linha do erro de
sintaxe e escreve o traceback do de execução. Sobre o de lógica ele não escreve
nada, e é o de lógica que custa caro a vida inteira. Classificar é o que obriga
a olhar **quando** o erro apareceu, e é por aí que se acha o terceiro: é o que
sobra depois que o programa roda até o fim sem reclamar.

As famílias moram em `falhasDePython.ts`; as falhas de cada lição, no currículo,
em `falhas` — porque são conteúdo. O sintoma se escreve como quem vê a tela
veria: "a média sai sempre zero" é sintoma, "falta um int() na linha 4" é
gabarito, e gabarito faria o painel abrir resolvido.

**A classificação acontece no painel de Problemas, e não num formulário da
plataforma.** É a mesma regra do laboratório de IA, onde a avaliação crítica
mora no polegar que o próprio aplicativo tem. Todo editor de código tem um
painel de problemas embaixo — o que muda aqui é de quem é a resposta.

E quem erra recebe o que **teria visto** se a família marcada fosse a certa, e
nunca qual é a certa: com a resposta na tela, três botões viram três tentativas
e a tarefa passa a medir paciência. O painel tem altura fixa justamente porque
a moldura precisa desse número — a cápsula da plataforma sobe a altura do que o
programa imitado tem colado no pé, e painel que muda de tamanho com a tela não
dá número nenhum para subir.

**Escrever é meia lição; a outra metade é explicar o que se escreveu.** O
requisito 7 da CC002 pede um programa livre de quarenta linhas **e** apresentá-lo
dizendo o que cada parte faz — o mesmo requisito difícil da CC001, pela mesma
razão: escrever copiando é possível, explicar copiando não é. A apresentação
acontece fora do aplicativo e a plataforma não confere nada dela; o que ela faz
é preparar, lendo a estrutura e escrevendo em português o que cada pedaço faz,
para a pessoa treinar com o **próprio** programa na frente.

Quem lê o programa é o `ast`, dentro do Pyodide, e o que ele devolve é
estrutura — `esboco`, que vem junto dos achados porque as duas leituras são da
mesma árvore. As frases moram em `roteiroDePython.ts`, em TypeScript, onde se
testam sem subir doze megabytes de Pyodide. Primeira pessoa, porque é para
falar: "este laço soma as notas" se lê, "eu somo as notas" se fala.

Duas coisas que ele diz e que a árvore esconde: `x = x + 1` e `x += 1` viram a
mesma frase, porque quem escreveu a forma longa vai apresentar "somo 1"; e a
cadeia de `elif`, que na árvore é um `if` dentro do `else` do anterior, sai toda
no mesmo nível — falada, ela não é encaixada, é a próxima pergunta da mesma
série, e uma escada de degraus faria a pessoa dizer em voz alta a coisa errada
sobre o próprio programa. Função escrita e nunca chamada diz que nunca roda: é
a pilha sem chapéu da CC001, do outro lado da estante.

**O que a trava mede é a palavra da plataforma, e não a linha.** O roteiro cita
o código de quem escreveu, então uma variável chamada `faltaram` fazia a trava
do "descreve, e não julga" acusar a plataforma de uma palavra que ela não
disse. O esboço do teste é neutro por isso — um nó de cada tipo, com nomes que
não dizem nada.

**O nome do bloco na lição é o nome que está na paleta — sem tradução nossa.**
A CC001 abre o Scratch de verdade, em português, e as lições diziam
"quando a bandeira verde for clicada" (a paleta diz "quando ⚑ for clicado", com
a bandeira desenhada no lugar da palavra), "defina placar para 0" (é "mude
placar para 0"), "mude placar em 1" (é "adicione 1 a placar"), "pare tudo" (é
"pare todos"), "próximo traje" (é "próxima fantasia"), "suba 10 passos" (é
"adicione 10 a y"). E chamava o ator de "personagem", que é a palavra que a
tela não usa: sprite é **ator** no Scratch em português, costume é **fantasia**,
e o controle vermelho é um octógono de parar, e não uma bandeira.

Nada disso estoura. O desbravador lê a lição, vai procurar na gaveta, não acha,
e conclui que está no lugar errado — é o mesmo defeito de pintar o bloco da cor
errada, só que nas palavras.

A resposta vem de `scratch-l10n`, o arquivo de tradução do próprio MIT, que é o
que o editor embutido carrega; não há segunda fonte. `blocosDaLicao.test.ts`
confere cada bloco escrito nas lições contra ele, e confere também os rótulos do
editor de reserva — uma reserva com outros nomes ensinaria uma paleta que não
existe. O molde tem buracos (`mova %1 passos`), então a comparação é por padrão,
e o bloco de parar mostra que o item de menu é uma tradução à parte: o texto que
se lê é "pare" mais "todos".

**Em Python o resultado é o que sai escrito, e ele é conferido rodando.** O
tópico traz o código e, ao lado, a saída que ele produz — `exemploSaida`, com
`exemploEntrada` quando o exemplo pergunta alguma coisa. Escrever essa saída de
cabeça erra por pouco e com frequência: `10 / 3` não é 3.33, é
3.3333333333333335; `print("a", 1)` põe um espaço e `print("a" + "1")` não põe;
`input()` escreve a pergunta e não ecoa a resposta. Nada disso estoura, e quem
confere o próprio programa contra um exemplo errado conclui que o **seu**
programa é que está errado. `exemplosDePython.test.ts` roda cada exemplo no
Pyodide — o mesmo CPython do navegador — e compara linha por linha.

**As cores do realce moram num lugar só.** Elas eram do editor e ninguém mais as
tinha: o exemplo da teoria emitia as mesmas classes e nenhuma regra as pintava,
então todo bloco de código das lições saía cinza do primeiro ao último
caractere, em todas as veredas. `CORES_DO_REALCE` sai de `ide.tsx` e serve às
duas telas — duas cópias divergiriam no primeiro ajuste, e a lição passaria a
mostrar uma paleta que o editor não usa.

**Vereda em construção pode ter conteúdo, e a trava disso mudou.** A antiga
exigia que toda vereda `emConstrucao` estivesse vazia, o que deixou de ser
verdade quando a teoria da CC002 chegou antes dos laboratórios. O que continua
valendo são duas contas: vereda sem lição nenhuma nunca conta como concluída, e
vereda em construção não conta nem com tudo o que ela já tem vencido.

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

**"O programa roda até o fim" é verdade num arquivo só de comentários**, e por
isso `roda` quase não é cobrado: quem carrega o peso é `saidaEsperada`, que
exige rodar **e** acertar. Ele fica onde significa alguma coisa — no laboratório
de consertar, cujo modelo não roda mesmo, e no programa livre, que não tem saída
fixa para comparar. O enunciado mora dentro do próprio modelo, em comentário, e
não num cartão fora do editor: é onde ele fica à vista enquanto se escreve.

**A lição escreve código no meio da frase, e a tela precisa saber disso.** A
prosa das veredas nomeia código entre crases — `int`, `NameError`,
`placar = placar + 1` — e destaca uma palavra entre asteriscos, e a tela imprimia
tudo cru. Numa vereda de HTML isso aparecia três vezes e passava por descuido;
numa de Python aparece em quase todo parágrafo, porque é assim que se escreve
sobre código. `TextoDaLicao` entende as duas marcações, e só as duas — não é
markdown, e não vai ser: a lição já tem lugar próprio para título, exemplo e
aviso. Ele devolve um `span` só, porque a caixa de atenção é `display: flex` e
uma lista de pedaços soltos sai partida em linhas.

**Questão não desenha marcação nenhuma.** Ela vai para o mesmo
`QuestionRenderer` das provas das trilhas, que imprime texto puro — escrever
crase ali põe a crase na tela, e no arquivo ela parece certa.
`qualidade.test.ts` cobra.

**De onde a vereda saiu nem sempre é uma trilha.** A de CSS sai da de HTML, e a
de Python sai da de blocos; a tela dizia "saiu da trilha CC-FE001" de uma
vereda, e chamar de trilha o que não é ensina errado justamente sobre a
distinção que a plataforma passou meses estabelecendo. `textoDaOrigem` escolhe a
palavra procurando o código em `VEREDAS`, e `veredas.test.ts` cobra que toda
origem declarada exista de verdade.

**A exigência de uma vereda é uma lista, mesmo quando é uma só.** Era um campo
único, e bastava enquanto nenhuma vereda dependia de mais de uma. As de
escritório não são assim: Trabalho Compartilhado pede Editor de Texto **e**
Contas e Segurança, Dados e Formulários pede duas, Projeto Documental pede
três. Guardar só a primeira abriria a vereda para quem não fez as outras. É
lista sempre, e não "ou um ou vários": união de escalar e lista dá duas formas
para a mesma coisa e todo leitor precisa lembrar qual veio. `veredasQueFaltamAntes`
devolve **quais** faltam, porque com três exigências dizer "conclua a anterior"
manda a pessoa concluir uma e voltar para descobrir que falta outra — a tela
nomeia todas, e põe um botão para cada.

E o grafo não pode ter ciclo. A exigência de si mesma era o único caso
cobrado — o ciclo de tamanho um. Com dezenove veredas em grafo, um laço de três
passa por qualquer revisão e tranca todas as veredas dele para sempre, cada uma
esperando a seguinte. `veredas.test.ts` percorre e nomeia o caminho inteiro.

**Vereda pode exigir outra, e a exigência é por `id`.** A CC002 se apoia nos
blocos em toda página — "o sempre é o `while`", "a boca do bloco é o recuo" —, e
quem chega sem ter percorrido a CC001 lê comparações com uma coisa que não viu.
`preRequisitoDaVeredaCumprido` é a irmã de `preRequisitoCumprido` das trilhas, e
a diferença é o que ela recebe: o **id**, e não o código. Escrever
`preRequisito: 'CC001'` compila, passa por qualquer revisão, e tranca a vereda
seguinte para sempre — nenhum percurso é gravado com esse nome, então a resposta
é sempre não. `veredas.test.ts` cobra isso, mais o pré-requisito que aponta para
vereda em construção (que também nunca destrava) e o que aponta para si mesma.

E, enquanto o percurso carrega, a resposta é **sim**: responder "não" faria a
tela de quem já concluiu a CC001 piscar bloqueada, e ver "bloqueada" onde havia
acesso é a forma mais rápida de alguém achar que perdeu o que fez. O outro lado
do erro é inofensivo — quem não cumpriu vê a vereda um instante e ela se fecha.

O cartão bloqueado diz **qual** é a chave, e não só que está trancado: "em
construção" significa que não há o que fazer, e "conclua a CC001" significa que a
chave existe e é sua. Dois cartões cinzas sem essa diferença mandam alguém
esperar por uma coisa que já está pronta.

**O painel de certificações nomeia os dois currículos.** Ele chamava
`getSpecialty(cert.curriculum_code)` direto, que só conhece trilha: a linha de
uma vereda caía no `??` e saía escrita "CC001", só o código, ao lado de "AP034
Internet". Quem percorreu a vereda inteira via o documento dela sem nome
próprio, na única tela que lista os certificados. É a mesma falta que o painel
administrativo já teve, consertada lá e não aqui.

`percursoDoCertificado` já respondia pelos dois — é ela que a página pública
usa — e passou a escrever o par por `nomeCompleto`, e não montado à mão com
travessão. Sem isso, a vereda ganharia nome e o painel ficaria com dois
formatos na mesma grade.

**A contabilidade do clube conta vereda também.** O painel administrativo
listava uma linha por trilha aberta — e vereda não é `Specialty`, então ela
sumia: a que já tinha emitido Token.Web() aparecia com o código cru no lugar do
nome, e a que ainda não tinha emitido não aparecia de jeito nenhum. Vereda emite
o mesmo documento, pela mesma tabela; a lista sai dos dois currículos, com uma
coluna dizendo qual é qual.

E **contagem que falhou não pode parecer contagem zero**. A RPC é
`security definer` e reprova quem não for admin; num banco restaurado sem ela, a
resposta é 404. Nos dois casos o `data` volta vazio e a tabela saía com zero em
toda linha, igualzinha a um clube que ainda não certificou ninguém. O erro agora
aparece escrito, dizendo que os números não valem.

**O relatório fala das veredas, e não só das concluídas.** Ele citava vereda
apenas quando ela estava inteira — e quem está no meio de uma, que é quase todo
mundo, não aparecia: a seção sumia, e o documento entregue ao clube dizia por
omissão que a pessoa não fez nada além das trilhas. Pior, no PDF nem a versão
concluída entrava; a seção existia só na tela, e o papel é o que o clube
arquiva.

O texto mora em `relatorioDeVeredas.ts`, fora da tela, porque o texto é a
entrega. Ele abre explicando **o que é uma vereda** — quem lê conhece a ficha
das especialidades e nunca ouviu falar disto —, lista uma por uma com o ponto em
que a pessoa está, e fecha com o que o percurso rendeu. Desempenho aqui é
percurso, e não nota: a vereda não tem nota, os eventos gravam qual lição foi
vencida e nada mais, e inventar um número seria pior do que não ter. O que se
diz é quantas lições, de que metade — teoria ou prática —, e se saiu
Token.Web(). Vereda com zero lições vencidas não vira linha: um relatório de
aprendizagem fala do que foi feito.

**O relatório tem capa, sumário e páginas numeradas.** Ele é entregue impresso
à liderança e arquivado junto da ficha do desbravador, e começava no meio de um
bloco de identificação — a única linha que dizia de longe do que ele tratava
era `Trilha.Web() — Especialidades A, B e C`, escrita com um `doc.text` sem
quebra nenhuma: com três especialidades ela já saía pelas margens.

A capa responde ao que se pergunta **antes** de ler: de quem é, de que clube,
de quando, sobre quais trilhas — uma por linha, que é o que conserta a linha
estourada — e o que vem anexado. São trilhas e o rótulo diz trilhas: o
relatório cobre as especialidades escolhidas na tela, e as veredas entram numa
seção própria mais adiante. O que a capa não tem é emblema: eles são a arte dos
certificados e chegam inteiros, sangrados, nas folhas de anexo.

O sumário se escreve em folhas **reservadas antes** do corpo, porque só se sabe
em que página uma seção caiu depois de compor, e inserir folhas depois
empurraria todas as seguintes — todo número apontaria para a anterior à certa.
A reserva e a quebra contam **entradas**, e não milímetros, pelo mesmo motivo
que `sortearCobrindo` e `minimoParaCobrir` dividem o laço: duas contas
parecidas discordam um dia, e aí a última entrada cai numa folha que não existe.

A capa não se numera, que é a convenção de todo impresso, e as folhas de anexo
também não — carimbar número por cima da arte seria escrever no documento que
a pessoa vai emoldurar. Elas contam no total, porque quem recebe um documento
de nove folhas precisa saber que recebeu as nove.

E as conquistas saem **da mais antiga para a mais nova, com a data ao lado**.
`useBadges` traz decrescente, que é o certo na estante — lá a pergunta é "o que
eu ganhei agora?" —, mas o documento conta um percurso, e percurso se lê do
começo. A que não tiver data vai para o fim: pô-la no começo afirmaria que foi
a primeira, que é justamente o que não se sabe.

**Toda trilha e toda vereda registrada tem emblema e fundo de certificado.** A
regra foi esta, virou "arte é condição para abrir e não para anunciar", e
voltou — e o vaivém é o registro de uma circunstância, não de uma indecisão.

Ela valia para as anunciadas também, "porque a arte chega antes do conteúdo
para que o cartão anunciado mostre o que vem". As dezenove veredas de
escritório e de design, e as duas especialidades de Artes e Habilidades
Manuais, inverteram a ordem: os requisitos oficiais saíram e a arte ainda
estava sendo desenhada. Cobrar arte para anunciar deixava duas saídas ruins —
segurar o registro do percurso inteiro até o último desenho ficar pronto, ou
pôr no repositório vinte e uma imagens de mentira que alguém teria de lembrar
de trocar. Então as travas passaram a filtrar por `emConstrucao`.

A arte definitiva chegou inteira: **as sessenta e quatro** — treze trilhas e
cinquenta e uma veredas — têm as duas imagens. A exceção acabou junto com o
motivo dela, e o que se ganha voltando é o dia em que alguém registrar o
próximo percurso: com o filtro, ele entraria sem arte e ninguém saberia até o
dia de abrir, que é quando o desbravador já está dentro. Sem ele, a falta
aparece no primeiro `ci.yml`.

As duas travas continuam com a guarda contra o vazio: lista vazia deixaria a
build verde por não ter conferido nada, que é a armadilha do "zero link não é
zero link quebrado" aplicada à própria trava. E `formaDaArte.test.ts` ganhou a
dela na mesma volta — ela lia só o que existia, tolerância que virou buraco no
dia em que as outras duas passaram a cobrar de todo mundo: arte que sumisse
encolheria a lista de formas em silêncio. Hoje ela confere a lista contra o
registro inteiro antes de medir qualquer coisa.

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

**A janela do Explorador saiu do laboratório que era dono dela.** Ela morava
dentro de `FileManagerLab.tsx` — barra de endereço, painel de navegação,
cabeçalhos, linha, os dois menus e a barra de tarefas —, tudo privado ao
exercício da AP043. A CC-ES001 precisava de um segundo laboratório de
Explorador, e copiar a janela é como a plataforma já teve dois "Word"
diferentes uma vez. `explorer.tsx` é ela, extraída **antes** de a cópia
existir: a mesma decisão de `word.tsx` e de `excel.tsx`, pelo motivo escrito
nos dois.

O que ficou em `explorer.tsx` é do **programa** — como uma linha se desenha, o
que a barra de endereço tem. O que ficou em cada laboratório é do
**exercício** — que comandos a barra oferece, que tarefas se cobram, de que
disco se parte. Nenhuma peça
guarda estado: uma janela com estado próprio obrigaria os dois lados a
concordar sobre a mesma árvore, que é a forma mais rápida de mostrarem coisas
diferentes.

Por causa dela, `ehRaiz` passou a ler a árvore em vez de uma lista de três
nomes. A CC-ES001 acrescenta duas raízes — o pen drive e o disco de cópia de
segurança —, e a lista fixa diria que elas têm pai: arrastáveis, renomeáveis e
excluíveis. Arrastar o pen drive para dentro de Documentos não estoura nada.
Some o dispositivo, aparece uma pasta, e nada explica.

**Um computador, sete lições.** Os sete laboratórios da CC-ES001 são o mesmo
Explorador, e o disco de partida é um só — `discoDoClube()`. Quem abre o módulo
5 reencontra a mesma Área de Trabalho bagunçada que o módulo 1 deixou, e é dela
que a lição fala; sete discos diferentes ensinariam que cada exercício acontece
numa máquina de mentira. É o arranjo do terminal da CC003, e vale o que está
escrito lá: o disco não vem do currículo, porque um currículo que pudesse
descrevê-lo poderia descrevê-lo com a hierarquia já montada.

E o Explorador não ganha botão conforme o exercício: tem todos os comandos o
tempo todo, porque é assim que um programa é. Um que só mostrasse "Compactar"
na lição de compactar ensinaria a procurar o botão que a tarefa quer, e não a
procurar no programa.

**Três lugares onde o erro precisa poder acontecer.** "Abrir com" lista todos
os programas e abre no que se escolher — errado, aparecem os bytes lidos como
texto, que é o que de fato acontece, e não um aviso que o Windows não dá.
Puxar o pen drive fica ao lado de Ejetar, porque no computador de verdade
puxar não precisa de menu nenhum: é a mão, e esconder isso faria o requisito
4.6 virar um botão com um caminho só. E renomear com a extensão escondida
**guarda** a extensão, que é o que o Windows faz: gravar o que está no campo
tiraria o `.jpg` de dez arquivos em silêncio, que é o defeito que o requisito
4.4 existe para nomear.

**O padrão de nomeação é próprio, e mesmo assim se confere.** O requisito 5
pede padrão **próprio**, então a trava não pode ditar um. Ela reduz cada nome a
um molde — números viram `#`, letras viram uma letra — e cobra dez no mesmo
molde; **separadamente**, cobra de cada nome uma data e uma versão. As duas
contas são necessárias e não se substituem: o molde é justamente o que apaga a
diferença entre uma data e um número qualquer (`ata-2026-03-14-v01` e
`ata-1-2-3-v03` têm o mesmo molde), e dez datados em dez moldes não ordenam.

**Verificação que só existe como gesto é a exceção, e se justifica uma a uma.**
O validador do Explorador lê o disco, e não o clique — apertar "Compactar" sem
nada selecionado não faz pacote nenhum, e um teste de clique aprovaria. Quatro
fogem disso porque não deixam marca: extrair um pacote cujo original continua
lá dá uma árvore igual à de quem copiou à mão, restaurar da Lixeira devolve a
árvore ao que ela era, e "Salvar como" grava um arquivo que qualquer caminho
gravaria.

E o contexto carrega o disco de agora **e** o de quando a lição abriu. Sem
isso, o histórico de versões que o relatório já traz diria que alguém salvou
por cima de um arquivo que nem abriu.

**Escolher vários é uma ferramenta, e ela mora fora dos dois laboratórios.**
A lista aceitava um item por vez, e com isso metade do requisito 4.5 não tinha
gesto: "compactar um conjunto de arquivos" só se alcançava compactando uma
**pasta**, que é o caminho que não exercita a escolha. `selecao.ts` tem as
regras — Ctrl alterna, Shift pega a faixa, Ctrl+Shift soma uma segunda faixa,
Ctrl+A pega tudo — e os dois Exploradores as usam. Duas seleções ligeiramente
diferentes seriam dois Windows, que é a mesma razão de `explorer.tsx` existir.

Quatro detalhes dela erram calado, e é por isso que são funções puras e não um
`if` dentro de um `onClick`:

- **o intervalo do Shift corre a ordem da tela**, e não a da árvore. Depois de
  classificar por data as duas deixam de coincidir, e a faixa pegaria linhas que
  não estão entre as duas em que a pessoa clicou;
- **o botão direito numa linha já selecionada preserva a seleção.** Sem isso,
  escolher cinco e mandar compactar pelo menu encolhe para um no caminho: o
  pacote sai com um arquivo, e a tarefa diz "o pacote tem menos de três itens"
  — acusando a pessoa de um erro que a tela cometeu. Arrastar segue a mesma
  regra;
- **a âncora não se move com o Shift.** Movê-la faria a faixa caminhar, e
  encolher a seleção clicando mais perto do começo passaria a ser impossível;
- **a seleção é podada contra o que está à vista.** O id de um arquivo excluído
  continuaria lá, e o comando seguinte agiria sobre o que ninguém vê.

**No celular não há Ctrl nem Shift, e a resposta é a do Windows.** O menu
Exibir ganhou "Caixas de seleção de item", que é como o Explorer de verdade
resolve isso — e elas nascem ligadas quando `(pointer: coarse)` diz que não há
mouse. A pergunta é essa, e não a largura: um tablet de dez polegadas tem a
largura de um computador e o mesmo problema. É a regra de sempre — reduzir a
tela nunca reduz o que dá para fazer nela.

**E as teclas que a barra prometia passaram a existir.** "Copiar (Ctrl+C)",
"Renomear (F2)", "Excluir (Del)" estavam escritas nos botões dos dois
laboratórios desde sempre, e **nenhuma fazia nada**: não havia ouvinte de
teclado em lugar nenhum. Dica que nomeia um gesto que o programa não tem é pior
do que dica nenhuma — o desbravador aperta, nada acontece, e conclui que errou.
`useAtalhosDoExplorador` ignora o que vem de campo de texto, senão o Ctrl+A de
dentro do campo de renomear selecionaria a pasta em vez do texto, e o Del
apagaria o arquivo em vez da letra. E fica **acima** do `if (salvo)` do
`FileManagerLab`: hook depois de um return antecipado deixa de ser chamado em
algumas renderizações, e o React conta os hooks pela ordem.

**E a lista anda pelo teclado.** As teclas eram só as de comando; setas,
Enter e Backspace não faziam nada. Hoje `useAtalhosDoExplorador` tem as do
Explorador de verdade: setas, Home e End andam, e com Shift estendem a partir
da âncora (`aoAndar`, em `selecao.ts`, mede da ponta da faixa, senão o segundo
Shift+↓ repetiria o primeiro); Enter abre; Backspace e Alt+← voltam, Alt+→
avança, Alt+↑ sobe um nível. Elas não valem com o foco num botão ou num item
de menu, onde o Enter é apertar aquele botão.

**E escolhe pelo laço.** Arrastar a partir do vazio abaixo das linhas
desenha o retângulo azul do Windows, e toda linha que a faixa cruza é
escolhida; com Ctrl, soma ao que havia (`aoLacar`, em `selecao.ts`). O
Windows **inverte** cada linha cruzada com o Ctrl, e aqui é soma de propósito:
é a regra que não tira nada de quem cercou duas faixas seguidas. Ele começa no
vazio e só nele, porque arrastar uma linha é levar o arquivo para outra
pasta. Mora em `AreaDaLista`, de `explorer.tsx`, para os dois Exploradores
terem o mesmo, e entra pela presença de `aoSelecionar`. Três detalhes erram
calado: a faixa é medida no **conteúdo**, e não na tela, senão ela escorregaria
das linhas quando a lista rola; o clique que o navegador dispara ao soltar cai
no vazio e desfaria a seleção que o laço acabou de fazer, então ele é
engolido; e o dedo não começa laço — arrastar o vazio no celular é rolar, e
lá quem escolhe vários são as caixas de seleção de item.

O diagramador e a lista da nuvem não ganharam laço, e é decisão: os dois
escolhem um item por vez, e laço numa tela de seleção única prometeria um
gesto que não faz nada.

**Trava de motor não é trava de tela.** `exploradorValidator.test.ts` prova que
cada verificação pode ficar verde chamando o motor. Isso não prova que a janela
chama alguma delas: um botão sem `onClick`, um menu que não abre, uma caixa de
pesquisa que não pesquisa — o motor continua correto e o laboratório fica
impossível de vencer, que é pior do que um que abre resolvido. Por isso as sete
lições são levadas até o fim pelos mesmos cliques que o desbravador daria.

**Peça que só funciona numa largura de tela é peça que some.** A caixa de
pesquisa desaparece abaixo de 1024 px, e na AP043 isso é o certo — lá ela é
enfeite. Na CC-ES001 ela é o requisito 4.3 inteiro, e sumir junto tirava o
único caminho até a tarefa no celular. Ela encolhe para o ícone, como o
Explorador de verdade faz, e quem diz qual das duas é qual é a presença de
`aoBuscar`.

Do mesmo dia: o diálogo do sistema subiu no celular, porque a cápsula de
tarefas mora no canto de baixo e um diálogo centrado punha Cancelar e
Confirmar debaixo dela — via-se o formulário inteiro e não se via como
confirmar. A regra que o sobe vem **depois** da que o centra: as duas têm a
mesma especificidade, e escrita antes ela não valeria nada, sem nada estourar.
`explorer.test.ts` confere a ordem, e não só a existência da regra.

**O programa da lição pode ter mais de um arquivo.** `arquivosDoProjeto`, na
lição de laboratório de Python, é o que existe na pasta ao lado do que se
digita: o CSV que a lição entrega para ser lido (só de leitura, como a
`marcacao` do CSS) e o segundo arquivo-fonte do requisito 8 (`editavel`, porque
escrevê-lo é o exercício). Quem os escreve em disco antes de executar é
`preambuloDoProjeto`, e quatro coisas ali erram calado — todas porque o worker
é um só e o Pyodide vive entre execuções.

A pasta é apagada e refeita a cada execução: arquivo gravado numa execução
sobreviveria à seguinte, e um programa que grava errado, é corrigido para não
gravar mais nada e roda de novo passaria pela sobra. É o "laboratório que abre
resolvido" em outra roupa. Os módulos carregados de lá saem do `sys.modules`
antes: sem isso, editar o segundo arquivo-fonte e rodar de novo executa a
versão anterior dele, e quem está aprendendo a dividir um programa conclui que
dividir não funciona. O preâmbulo roda dentro de uma função, para os `import`
dele não valerem para quem estuda — um programa que esquecesse o `import json`
funcionaria aqui e estouraria no computador do clube. E ele sai da pasta antes
de apagá-la: o sistema de arquivos do Pyodide recusa remover o diretório de
trabalho atual, então a primeira execução funcionava e a **segunda** morria com
"Resource busy".

**A análise lê o projeto, e não o arquivo aberto.** Duas contas do requisito 8
não se respondem arquivo a arquivo — a definição da função mora num e as
chamadas moram no outro, e cada metade sozinha diz "não". O `ANALISADOR` recebe
todas as fontes por `preparoDaAnalise`, une os achados, e recalcula essas duas
sobre todas as árvores; o esboço e a lista de chamadas continuam saindo do
principal, porque servem ao roteiro da apresentação. E o erro de sintaxe passou
a dizer **em que arquivo**: num projeto de dois, apontar "programa.py, linha 4"
para um erro do `caixa.py` manda ler o arquivo errado.

**O `pip` mora no terminal da CC003, e não num segundo.** O requisito 7 da
CC004 pede demonstrar a instalação pelo gerenciador de pacotes, e ele vive na
linha de comando: um botão da plataforma ensinaria o gesto errado. Duas telas
de terminal diferentes ensinariam que cada vereda tem a sua, e ele é um só.

O `reqeusts` do catálogo é o `requests` com duas letras trocadas, e ele
**instala**, sem reclamar — porque é assim que a armadilha funciona: quem
publica pacote falso escolhe o erro de digitação comum. Se todo nome errado
respondesse "não encontrado", a lição seria a de que o pip protege, e ele não
protege. O que o denuncia está no `pip show` — autor desconhecido, quatro dias,
trinta e um downloads —, que é o que se leria na página do pacote, e não num
alerta escrito por cima.

**O fundo de toda tela é o moiré, e ele mora em dois arquivos.** Era uma
textura de globo em `body::before`, com vinheta em `body::after` — dois
pseudo-elementos e um SVG. O moiré precisa de cinco camadas, porque o que
produz o padrão é uma multiplicar contra a outra, e pseudo-elemento não dá
cinco.

A marcação ficou no `index.html`, e não num componente montado no `App` como o
`CodigoFonte`. São duas razões. O fundo é decoração do **documento**: não tem
estado, não tem texto, não muda de rota, e o que ele substitui também não
passava por React nenhum. E de lá ele é pintado no primeiro byte — montado no
`App`, toda abertura a frio começaria preta e ganharia o fundo depois que o
pacote de JavaScript baixasse e analisasse, que no computador do clube se vê.

O preço dessa escolha é que marcação e folha não sabem uma da outra. Apagar a
`div`, renomear uma classe ou tirar uma regra deixa a tela **preta** — e preto
é a cor que a plataforma já tinha, então ninguém estranha. `fundoDaPlataforma.test.ts`
compara os dois conjuntos de classes, com a guarda contra o vazio de sempre:
dois conjuntos vazios são iguais.

**O pixel mais claro do fundo é o que decide a escala de texto.** O card é
translúcido a 50%, então a superfície em que o texto pousa é metade da cor dele
mais metade do que passa por trás. O traço branco do globo chegava a
rgb(46,46,46) e punha o card em rgb(57,57,61); a base do moiré é rgb(29,29,29) e
põe em rgb(48.5,48.5,52.5) — por cima dela só há `multiply`, que nunca clareia, e
a vinheta, que vai de transparente a preto. Todas as razões de contraste
subiram meio ponto, e as declaradas ao lado de cada cor foram remedidas.

O granulado é a exceção: ele usa `screen`, que clareia, e está em opacidade
zero. A trava não o proíbe — ligá-lo é legítimo no dia em que uma tela de 8 bits
mostrar as faixas —, ela **inclui** a opacidade dele na conta. Clarear até o
texto cair abaixo de AA é que reprova.

E o fundo é de tela, nunca de papel: `position: fixed` cobrindo o viewport sai
no papel como um retângulo quase preto por cima da primeira página do que
alguém quis imprimir. A regra de `@media print` também é conferida.

**O que o Scratch pendura no `<body>` precisa passar por cima do `#root`.**
`#root` leva `position: relative; z-index: 1` para ficar acima do fundo, que é
`.moire` em 0, e isso o torna um contexto de empilhamento pintado depois de todo irmão
sem z-index próprio. O `scratch-gui` põe várias coisas ali fora — janelas em
510, menus e balões do Blockly em 1000 e acima —, e todas trazem o próprio
número. **Uma não traz**: o popover do `react-popover`, que é o seletor de
cores do editor de pintura. Ele existia, na posição certa e do tamanho certo, e
era desenhado debaixo do aplicativo inteiro: clicar em "Preencher" não mudava
nada na tela, o console ficava limpo, e trocar a cor de um ator — metade do que
se faz num editor de desenho — era impossível. `body > .Popover` sobe para 2 no
`index.css`, e `seletorDeCores.test.ts` compara os dois números na folha
publicada, não no arquivo de origem: quem um dia levantar o `#root` mexeria só
nele, e o seletor voltaria a sumir calado.

**O painel de tarefas é branco, e o que cai nele vem da plataforma.** `acoes`
é escrito pelo laboratório e desenhado pela moldura em **duas** superfícies: o
painel lateral do computador, branco como o do Word, e a bolha do celular, que é
escura. As classes de botão da plataforma foram medidas contra o aplicativo
escuro — `--color-text-soft` é 8.9:1 lá e **1.7:1** no branco, e
`--color-bg-hover` é branco a 9%, que sobre branco não é nada. "Recomeçar" saía
quase invisível em cinco laboratórios, sem erro em lugar nenhum, e "Recomeçar" é
a saída de quem estragou o exercício. Quem veste a superfície clara é a moldura,
em `CSS_DA_MOLDURA`, e só ela: na bolha escura as mesmas classes estão certas,
então a regra é escopada em `.lab-painel-claro` e não trocada em geral.

Pelo mesmo caminho apareceu `.btn-ghost`, que três laboratórios usavam e **não
existia em folha nenhuma** — saía como texto solto, sem área de clique. E o
parágrafo de ajuda do Explorador fixava `--color-text-dim`, que só podia acertar
numa das duas superfícies: hoje herda a cor de quem o desenha.
`painelDoLaboratorio.test.ts` refaz a conta sobre as folhas de verdade.

**A formatação direta é estado, e ela vence o estilo.** A CC-ES002 existe por
causa do requisito 6 — consertar um documento mal formatado trocando toda a
formatação direta por estilos, *sem alterar uma palavra do texto* —, e isso
pediu três coisas do modelo do documento.

O `Trecho` sabia carregar ênfase e sobrescrito, mas não o negrito-e-16pt que
alguém aplica apertando os botões da barra. Sem isso o documento não podia
**chegar** mal formatado, e o exercício ficaria dependendo de acreditar num
enunciado. E ela vence o estilo ao desenhar, como no Word: é essa precedência
que faz a lição existir — aplicar o estilo e nada mudar na tela significa que a
direta continua lá, ganhando.

**As definições de estilo moram no documento, e não num módulo.** Eram
constante global, o que basta enquanto ninguém as edita e fica impossível no
instante em que o requisito 8 pede para demonstrar que mudar um estilo muda o
documento inteiro. No Word o estilo é do arquivo — mexer em Título 1 aqui não
mexe no de outro documento —, e uma tabela global faria a plataforma inteira
trocar de aparência quando alguém editasse um exercício. `AjusteDeEstilo` não é
`CSSProperties` de propósito: a caixa "Modificar Estilo" oferece fonte, tamanho,
cor, negrito e itálico, e abrir a porta para qualquer propriedade CSS daria ao
laboratório poderes que o programa imitado não tem.

**"Sem alterar uma palavra" se mede contra o documento de partida.** Conferir
contra uma cópia tirada no meio do caminho deixaria passar o atalho mais rápido
e mais errado que existe: apagar o parágrafo feio e redigitá-lo — que num
documento de verdade é como se perde um parágrafo inteiro sem perceber.
`TEXTO_ORIGINAL` é derivado de `OFICIO_INICIAL`, e não escrito à parte: duas
cópias do mesmo texto divergiriam no primeiro ajuste de redação.

E é **condição, não tarefa**: viaja como conjunção de cada meta que mexe em
parágrafo. Como item próprio da lista ela abriria verde, que `veredas.test.ts`
reprova — e com razão, porque lista com item já marcado no segundo zero ensina a
não ler a lista.

**A folha desceu para `word.tsx`, e o tipo da lição não diz de que documento
ela parte.** O segundo laboratório de Word da vereda é outro componente
vestindo a mesma janela — `LaboratorioDeWord` é a **lição do módulo 1**, e não a
janela —, que é o arranjo de `FileManagerLab` e `LaboratorioDeExplorador` sobre
`explorer.tsx`. Então a folha, o parágrafo, a quebra de linha, as marcas e o
sumário desceram **antes** de a cópia existir.

E `tipo: 'word'` não basta para escolher a tela: os dois módulos abrem o Word e
partem de documentos diferentes. A lição diz `documento: 'oficio' | 'circular'`,
e é ele que o despacho lê — amarrar a tela ao **id** do módulo faria o terceiro
laboratório de Word pedir um `if` novo na página em vez de um campo no
currículo. É o mesmo campo que diz à trava de "abre sem nada consertado" qual
par documento/metas conferir: sem ele, ela olharia sempre para o primeiro e a
lição nova escaparia sem nada acusar — que é o defeito que o `switch` exaustivo
logo abaixo acabou de consertar do outro lado.

**Dois trechos sem quebra saem grudados, e é isso que um parágrafo é.** A
assinatura da circular tinha dois trechos e nenhuma quebra entre eles, e a tela
mostrou "PioneirosSobradinho" — que é exatamente o que um parágrafo sem quebra
de linha faz, e o defeito só apareceu no navegador. A correção não foi pôr a
quebra: com ela, o documento chegaria com a resposta do endereço desenhada
dentro dele. Virou uma linha só.

**Tabela e imagem não são parágrafo, e o bloco virou união.** O `Bloco` tinha
`trechos` e ponto, e o módulo 3 da CC-ES002 precisa dos dois. Pendurar
`tabela?:` dentro do parágrafo deixaria representável o parágrafo que é tabela
**e** tem trechos, que não existe, e cada leitor teria de lembrar qual dos dois
vale. Hoje `Bloco` é `Paragrafo | TabelaDoDoc | ImagemDoDoc`, discriminado por
`tipo`, com o que é comum — `id`, `secao`, `quebraDePagina` — numa base.

O compilador apontou os vinte e seis lugares que supunham parágrafo, e a
correção quase sempre foi pedir `paragrafos(d)` ao modelo em vez de
`d.blocos`. Dois deles importavam: `paragrafosVazios` contaria a imagem, que
não tem texto nenhum — e aí a meta do módulo 2 passaria a exigir que se
apagasse a foto para ficar verde; e `titulosDoDoc` leria estilo de um bloco que
não tem.

A legenda, essa, **é** parágrafo: no Word ela é um parágrafo de estilo Legenda
com um campo dentro. Pendurá-la na imagem tiraria dela o estilo, e com ele o
índice de figuras e metade do requisito 4.3.

**A legenda é campo, e campo não guarda número.** É a armadilha inteira do
requisito 4.3: quem digita "Figura 1" entrega um documento em que a Figura 2
vem antes da Figura 1 depois da primeira revisão, e nada avisa. `Trecho.campo`
é `'figura' | 'tabela'` e o `texto` dele fica **vazio** — o número sai de
`numeroDoCampo`, que é a posição dele entre os campos do mesmo tipo na ordem do
documento. Um campo que gravasse `'Figura 1'` seria texto digitado com outro
nome.

Figura e tabela contam em séries separadas, como no Word: a Figura 1 e a
Tabela 1 convivem, e contar tudo junto daria "Tabela 2" à primeira tabela do
documento — um número plausível apontando para nada.

São duas leituras, e é de propósito: `textoDoBloco` devolve o que foi
**digitado** (é ele que responde por "sem alterar uma palavra do texto") e
`textoDoTrecho` devolve o que se **lê**. A distância entre as duas é a lição —
na legenda digitada elas dizem a mesma coisa, e é por isso que ela não se
corrige sozinha.

E o que separa as duas na tela é o **sombreado cinza do campo**, que é do Word
e não nosso. Sem ele as duas legendas ficam idênticas e a diferença só existe
dentro do modelo; um aviso da plataforma poria na nossa tela a resposta que o
programa imitado já dá na dele.

**A tabulação some no HTML, e com ela o defeito que a lição mostra.** A lista
de inscritos do módulo 3 chega alinhada com Tab — é o defeito do requisito 4.2,
e o único dos três documentos da vereda que se vê na primeira olhada. Só que
`white-space: normal` colapsa `\t` num espaço, e a lista saía **reta**: o
exercício virava "converta porque a tarefa mandou".

O jsdom não denuncia — lá o `\t` continua no `textContent`, e a trava passava.
Quem viu foi o Chromium. `.wd-tab` liga `pre-wrap` e uma `tab-size` medida:
de 28 a 38 os quatro nomes curtos param na mesma coluna e só o comprido salta
para a parada seguinte. Ficou 32, no meio da faixa, porque o número depende da
métrica da fonte e um valor na beirada viraria "alinhado" noutra máquina sem
nada acusar.

**Float não vale em item de flex.** A folha é `display: flex` por causa da
altura mínima dela, e com os blocos soltos ali dentro o navegador ignora o
`float` — Quadrada e Próxima prometiam que o texto contorna a imagem e faziam
exatamente o que Acima e Abaixo faz. Três das seis disposições idênticas, sem
erro nenhum, numa lição cujo assunto **é** a diferença entre elas. Os blocos
moram num `.wd-corpo` comum dentro do flex, e o float volta a valer entre
irmãos.

Da mesma volta: a legenda de uma figura que flutua flutua junto, na largura
dela. Sem isso ela é um parágrafo comum depois do float, e o "Figura 1 — ..."
sai ao lado da foto em vez de embaixo — com cara de documento mal montado pelo
desbravador, e não de defeito nosso.

**"Ajustar ao texto" não é qualquer disposição.** Atrás e à frente tiram a
imagem da linha, o que parece resolver, e é o contrário do que o requisito
pede: elas fazem o texto **ignorar** a imagem. É a família do "abrir com" que
não é "definir padrão". As seis existem no menu, porque um programa tem todos
os comandos; a meta aceita as três que arrumam o texto em volta, e o
laboratório explica por que as outras duas não respondem — e as desenha
cobrindo o texto, porque desenhar as seis iguais faria a recusa parecer
capricho.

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

**A folha reparte de verdade, e foi o requisito 4.4 que cobrou.** Havia uma
folha só, e a quebra de página era uma régua tracejada desenhada no meio dela.
Servia enquanto nenhuma lição falava do que se repete **por página** — e a
partir do módulo 4 não serve: cabeçalho que se repete numa folha só não se
repete, e número de página que nunca muda não mostra a diferença entre o campo
e o número digitado, que é a lição inteira.

`paginasDoDoc` reparte pelas quebras que o documento carrega, e não pela altura
do que cabe. A diferença não custa a lição — o que os requisitos 4.4 e 4.5
pedem é ver a faixa se repetir e o número mudar, e para isso basta haver mais
de uma folha —, e simular o corte por altura pediria medir texto no modelo, que
é trabalho do navegador: daria uma paginação que muda com a fonte de quem está
olhando. A régua tracejada saiu junto, porque uma quebra que abre folha nova e
ainda desenha um aviso de quebra diz duas vezes a mesma coisa. Os três
laboratórios anteriores ganharam isso de lambuja, e o do módulo 2 passou a
mostrar duas folhas onde mostrava uma linha pontilhada — que é o que uma quebra
de página de fato faz.

**O número da página é campo, e é de outra natureza que os outros dois.**
Figura e Tabela contam quantos vieram antes no texto; o da página conta em que
folha ele está sendo desenhado, e a **mesma** ocorrência dele — uma só, no
rodapé — mostra um número diferente em cada página. No Word são dois campos
diferentes pelo mesmo motivo, SEQ e PAGE, e aqui `CAMPOS_EM_SERIE` separa os
dois comportamentos: `textoDoTrecho` recebe a folha e resolve o da página com
ela.

E ele **não é editável na tela**. Deixar digitar por cima ensinaria que dá para
consertar o número errado escrevendo o certo, que é exatamente o gesto que a
lição existe para desfazer — e o documento chega com "Página 2" digitado em
todas as quatro folhas, certo numa e errado em três.

**O sumário guarda a folha, e não a posição da linha.** Ele imprimia `i + 1`,
que é o índice da entrada: num documento de quatro folhas o sumário mandava
todo mundo para as folhas 1, 2, 3, 4 na ordem em que os títulos aparecem, o que
só por acaso bate com o papel. `ItemDeSumario` grava `pagina`, e
`sumarioAtualizado` compara também por ela — porque é o número de página que
envelhece primeiro num documento de verdade: acrescentar uma seção no meio
empurra todas as seguintes sem mudar uma palavra de título nenhum, e um sumário
que só comparasse texto e nível continuaria se dizendo em dia.

**E ele fica embaixo do título, e quem diz isso é a seção.** Ele abria a folha
1, acima do nome do documento: quem abre o relatório lia a lista das seções
antes de saber de que documento elas eram. `sumario` é campo do documento e não
bloco posicionado — ele guarda o que leu, e isso não muda —, então a posição sai
de uma regra, e a regra é a `secao`: o sumário fecha a **abertura**, que é o
título e as linhas que viajam com ele.

Ela não pergunta por título de propósito. O ofício do módulo 1 chega com os
cinco títulos em negrito à mão e nenhum com estilo — é o defeito que a lição
existe para mostrar —, e uma regra que procurasse estilo de título não acharia
nenhum: jogaria o sumário vazio no pé da última folha, que é justamente onde
ninguém lê "Nenhuma entrada de sumário foi encontrada". A `secao` responde o
mesmo antes e depois de os estilos entrarem, então o sumário também não muda de
lugar enquanto se trabalha nele.

E a trava é de **ordem no DOM**, e não de existência: voltar o sumário para o
topo deixa as cinco metas verdes, as folhas certas e nada mais reclamando.

**Faixa aberta e nunca escrita não conta.** Abrir o cabeçalho é um clique, e um
cabeçalho vazio se repete em toda folha dizendo nada. É "zero link não é zero
link quebrado" aplicado à faixa, e por isso `cabecalhoEscrito` olha o texto e
não a existência.

**O documento do módulo 5 tem duas autorias, e é o único.** Os quatro
anteriores chegam errados e quem conserta é quem abre; este chega **já mexido
por outra pessoa** — a liderança leu, marcou duas alterações e deixou uma
pergunta na margem. É o requisito 5, e ele só existe com duas pessoas, o que
obrigou `Autor` a entrar no modelo. Ele é união de dois valores e não o nome
de quem quer que seja: com nome livre, "aceite as marcas da liderança" viraria
comparação de texto, e um erro de digitação deixaria a tarefa impossível sem
nada acusar.

**A marca é do trecho, e não do parágrafo.** No Word o mesmo parágrafo tem
palavra inserida, palavra riscada e palavra intocada ao mesmo tempo. Marca por
parágrafo obrigaria a lição a riscar a frase inteira para trocar uma palavra,
que é o contrário do que o recurso mostra. E nada disso é definitivo: um
`'excluido'` continua na tela, riscado, e volta inteiro se for rejeitado — é a
distância entre `textoDoDoc`, que responde pelo que foi digitado, e
`textoVisivel`, que responde pelo que a página diz.

**Aceitar e rejeitar são a mesma operação espelhada, e por isso são uma
função.** Aceitar um inserido é tirar a marca e deixar o texto; aceitar um
excluído é apagar o trecho, e rejeitar troca os dois. Escritas como dois `if`
separados elas divergiram na primeira correção: aceitar deixou de apagar o
excluído, e o texto riscado ficava no documento final sem marca nenhuma
explicando por que estava ali.

**Uma marca certa e uma errada, para que os dois botões grossos falhem.**
Aceitar Todas e Rejeitar Todas estão na faixa porque um programa tem todos os
comandos. Com a correção de um erro de digitação e uma troca de data que o
próprio documento desmente em outros dois lugares, nenhum dos dois fecha a
tarefa — e é isso que põe o desbravador a percorrer marca a marca, que é o que
o recurso existe para ensinar. A evidência de qual rejeitar está **dentro do
documento**: sem ela, rejeitar seria adivinhação.

**A substituição precisa poder errar, e erra.** A teoria diz com todas as
letras que o programa não protege — ele oferece as caixas. O documento traz a
palavra no singular e no plural, e um Substituir Tudo sem "palavras inteiras"
deixa "desbravadors" em dois lugares, de uma vez, sem nada avisar. Há dois
caminhos certos, e não um: marcar a caixa e fazer duas passagens, ou trocar o
**plural primeiro**, que funciona com as caixas desmarcadas. As quatro frases
trocadas são escolhidas para sobreviver à troca — "cada", "quarenta e nove" e
"mais de trinta" não têm gênero, e uma frase mal escolhida entregaria
"Nenhuma desbravador", fazendo o exercício premiar um texto que ninguém
entregaria.

Três decisões da substituição são do Word e erram calado se invertidas. **O
que está riscado não se substitui**: ele já saiu do texto, e trocar palavra
dentro dele mudaria o texto que voltaria se alguém rejeitasse a marca. **Com o
controle ligado a troca sai marcada**, porque o controle marca toda edição,
inclusive a que se fez de uma vez em quatro lugares. E **o pedaço de antes fica
com o id original**: comentário se pendura em id de trecho, e renumerar tudo
faria a margem esvaziar sozinha na primeira substituição. Essa última só erra
quando a palavra abre o trecho **e** o controle está ligado — nas outras três
combinações o id sobrevive sozinho, e é por isso que ela se testa construída,
em `documento.test.ts`.

**Desfazer é peça desta lição, e não enfeite.** A teoria promete que o Ctrl+Z
desfaz um Substituir Tudo inteiro e é a primeira coisa a apertar quando o
documento fica estranho. Sem ele, a referência divergiria do que o laboratório
faz — que é pior do que referência nenhuma —, e quem estragasse o texto só
teria Recomeçar, que joga fora tudo o mais que já foi feito. A pilha guarda o
documento inteiro a cada comando: é barato, e não tem como divergir do que está
na tela.

**Resolver é um clique, e responder não.** O comentário da liderança faz uma
pergunta, e a meta exige a resposta **e** o resolvido: sem isso ela premiaria
fechar o assunto sem dizer nada a quem perguntou — "zero link não é zero link
quebrado" aplicado a uma conversa. Pelo mesmo motivo, rejeitar em silêncio não
basta: a outra meta pede um comentário próprio no parágrafo da data, porque
rejeitar sem explicar devolve o documento com a marca sumida e quem revisou
achando que você não viu.

**A cor do revisor vai inline, e a folha não alcança.** `aparenciaDoTrecho`
devolve `style` inline — é ela que carrega a formatação direta —, e estilo
inline vence classe. A regra de folha existia, media 7,3:1 e 5,4:1 sobre o
papel branco, e **nunca chegava à tela**: as duas marcas saíam na cor do corpo
do documento, com o traço e o sublinhado certos e a autoria dizendo nada. Quem
viu foi o Chromium; no jsdom não há cascata para atropelar, então o que se
testa é a promessa — a cor está no elemento, e não à espera de uma regra. É a
irmã do `float` ignorado em item de flex, e do `\t` colapsado.

E é riscado **e** sublinhado, além da cor: quem não distingue as duas cores
continua vendo o traço. Mesma razão de a insígnia ter forma e cor.

**A margem de revisão é irmã da folha, e não filha.** No Word os balões ficam
fora do papel: desenhá-los dentro faria o comentário sair na impressão e
empurrar o texto, que é justamente o que a lição diz que ele não faz. No
celular não há 210 px de sobra ao lado, e ela desce para baixo do papel
**inteira** — esconder os balões tiraria o único caminho até duas das cinco
tarefas, e reduzir a tela nunca reduz o que dá para fazer nela.

**O controle de alterações marca o que o Word marca, e no tamanho que o Word
marca.** Ele marcava texto digitado e texto apagado, e parava aí — e quatro
coisas erravam caladas, todas no motor (`edicao.ts`), e por isso em todo lugar
que o usa: a revisão e a entrega da CC-ES002 e o modo Sugestão da CC-ES006.

- **Cada tecla apagada virava uma marca.** Três Backspaces riscavam "ve " em
  três pedaços, a régua contava três marcas, Próxima andava letra por letra e
  Aceitar resolvia uma letra de cada vez. `fundirMarcas` junta a marca recém-
  feita com a vizinha igual — mesmo autor, mesmo tipo, mesma formatação —, e só
  a recém-feita: duas marcas que chegaram vizinhas no documento de partida
  continuam duas, porque uma meta pode seguir cada id. Quando funde, fica o id
  que já existia, e trecho com comentário nunca some;
- **o Enter não era marcado.** Partia o parágrafo, a contagem não mudava e nem
  Rejeitar Todas o desfazia. E o Backspace no começo de um parágrafo não fazia
  nada. A quebra é um caractere no Word, e aqui ela ganhou marca:
  `Paragrafo.revisaoDaQuebra`, a do ¶ que fecha o parágrafo. Inserida, ela se
  rejeita juntando os dois de volta, com o id de antes; excluída, os dois
  continuam separados na tela até alguém aceitar. Ela entra em
  `revisoesPendentes` como um trecho de um caractere com id `idDaQuebra`, para
  Próxima, Aceitar e Rejeitar a percorrerem sem cada laboratório saber que há
  dois tipos de marca, e aparece sempre, na cor de quem a fez;
- **apagar a sugestão de outra pessoa a transformava em texto comum riscado.**
  Rejeitar a própria exclusão devolvia o pedaço como se sempre tivesse estado
  ali, solto no meio da sugestão dela. `Revisao.sobre` guarda de quem era, e
  rejeitar devolve a sugestão;
- **o Delete sobre a própria inserção pulava a letra seguinte.** O texto sai de
  verdade, a letra de depois vem para debaixo do cursor, e andar a pularia.

Rejeitar Todas e Aceitar Todas refazem a lista a cada passo: resolver uma quebra
junta dois parágrafos, e a marca da quebra de baixo passa a morar no de cima,
com outro id — percorrida uma vez, a lista a deixaria de pé. E a marca em que o
cursor está saiu dos três laboratórios para `marcaEmVolta`: era a mesma conta
escrita três vezes, e nenhuma das três sabia da quebra.

**E marca formatação, com o estado de antes guardado.** O negrito aplicado com
o controle ligado entrava calado: nenhuma marca a mais na contagem, Rejeitar
Todas não o desfazia, e quem revisava recebia outro documento sem nada dizendo
onde. Hoje é o "Formatado: Negrito" do Word: `Trecho.formatacao` guarda quem
formatou e a aparência de **antes** — a exata, para Rejeitar devolver os 14 pt
que o trecho já tinha, e não um "sem negrito" genérico —, e
`Paragrafo.formatacaoDoParagrafo` guarda estilo e grupo Parágrafo. Na lista de
marcas elas entram com id próprio (`ƒ:` e `ƒ¶:`), como o ¶ da quebra: o
pedaço que a liderança inseriu e você pôs em negrito tem **duas** marcas, e
Aceitar uma não pode aceitar a outra.

Quem cria a marca é `comFormatacaoMarcada`, que compara o documento antes e
depois do comando, e não um parâmetro em cada botão. São quinze comandos de
formatar, e o que esquecesse de passar o autor adiante formataria calado — que
é o defeito inteiro. Quatro decisões dela erram calado se invertidas:

- **compara-se o trecho que cobria o mesmo lugar**, e não o do mesmo id:
  formatar meia palavra parte o trecho, e o pedaço novo nasce com outro id. Só
  vale em parágrafo cujo texto não mudou — e é por isso que Maiúsculas e
  Minúsculas, que troca as letras, fica de fora sozinha;
- **o antes é o da primeira mudança**: negrito e depois tirar o negrito não
  deixa rastro, como no Word;
- **o que a própria pessoa acabou de inserir não ganha marca de formatação**:
  aquilo ainda é proposta dela, e a formatação vai junto com a proposta;
- **pedaços vizinhos marcados no mesmo comando viram uma marca só**, senão
  Próxima andaria pedaço por pedaço.

Formatação não se lê no texto — o negrito novo é só negrito —, então ela tem
**balão na margem** (`BaloesDeFormatacao`), e o texto ganha um pontilhado na
cor de quem formatou, que é a linha que o Word puxa até o balão. Na nuvem, o
modo Sugestão mostra "Formatar: Negrito" no balão da sugestão. E a marca que
Próxima ou o balão escolheu vale enquanto a seleção estiver **dentro** dela, e
não igual a ela: a folha devolve a seleção que o navegador desenhou, e a do
parágrafo inteiro volta com outra ponta — medido no Chromium, onde Rejeitar
resolvia o negrito de dentro do parágrafo em vez do alinhamento dele.

**O Pincel de Formatação leva a aparência como ela se vê.** O botão estava na
faixa e só avisava que não fazia parte do exercício. Hoje um clique pega a
formatação de onde o cursor está e pinta o próximo trecho selecionado, e dois
cliques o deixam preso na mão até o Esc. Três decisões dele erram calado se
invertidas:

- **leva o efetivo, e não a direta**: um título é negrito pelo estilo, sem
  negrito direto nenhum, e copiar só a direta levaria nada — o pincel pareceria
  quebrado logo no primeiro uso, que é copiar a cara de um título;
- **grava como direta só o que difere do estilo de destino**: pintar a cara do
  Normal num Normal tira a direta em vez de gravar "negrito: falso", pela
  regra de tirar o negrito — senão a meta da CC-ES002 que pede o documento sem
  formatação direta nunca fecharia para quem usou o pincel para consertá-lo;
- **pinta quando o botão do mouse sobe**, e não a cada mudança de seleção: o
  `aoSoltar` da folha é chamado no clique que fecha o gesto, e pintar a cada
  `selectionchange` pintaria o caminho da mão em vez do que ela escolheu.

O parágrafo vai junto quando a origem é o cursor parado ou o parágrafo inteiro,
como no Word. Com o controle de alterações ligado, a pintura sai marcada como
formatação, porque passa pelo mesmo `comFormatacaoMarcada`.

**A contagem de palavras é uma peça só.** Cinco laboratórios de Word tinham a
sua conta e quatro não tinham nenhuma — a mesma barra de status dizendo uma
coisa num documento e calando no seguinte. `ContagemDePalavras` escreve "245
palavras", e com texto selecionado "12 de 245 palavras", como o Word. O texto
riscado de uma revisão não conta: quem corta com o controle ligado precisa ver
o número cair.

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

**O Explorador desfaz.** Ctrl+Z desfaz mover, copiar, renomear, excluir e criar
pasta, e Ctrl+Y refaz, nos dois Exploradores — antes, renomear errado só tinha
volta digitando o nome de antes de memória. `useDesfazerDoDisco` guarda o disco
inteiro a cada operação, pela razão do Ctrl+Z do Word: é barato, e não tem como
divergir do que está na tela. O que **não** entra: o que outro programa fez
(salvar no editor de texto, restaurar uma versão pelas Propriedades), porque o
Ctrl+Z do Explorador também não desfaz o Bloco de Notas. E esvaziar a Lixeira e
ligar ou tirar o pen drive **apagam a história**: desfazer até antes disso
ressuscitaria o que saiu para sempre, ou mexeria num dispositivo que não está
mais ali, e o Windows também não desfaz nenhum dos dois.

**Comando sem alvo escolhido não age.** Aceitar e Rejeitar sem marca
selecionada avisam, em vez de agir na primeira pendente: agir pareceria
funcionar e resolveria a marca errada — a pessoa clicaria pensando no nome do
clube e aceitaria a data. É a mesma decisão do "selecione primeiro" do
laboratório de Word e do cursor na célula do módulo 3, e nenhum teste de motor
a sente.

**O documento do módulo 6 chega pronto, e é o único.** As quatro peças que o
requisito 7 nomeia — sumário, cabeçalho, imagem legendada e tabela — já estão
lá, porque construí-las é o que os módulos 3 e 4 cobraram, e repetir a tarefa
aqui mediria de novo o que já foi medido. O que falta é a **entrega**, e quem
garante que as quatro peças estão no documento é a trava do repositório, e não
um item da lista: tarefa que abre verde ensina a não ler a lista.

**Duas coisas ficaram para trás, e nenhuma se vê.** Uma marca de revisão que
ninguém resolveu e o sumário, gerado quando o relatório tinha três folhas.
Exportar agora é o gesto que se faz sem pensar, e o PDF sai com as duas
dentro. As duas são uma meta só — "terminar antes de exportar" —, porque o
assunto dela é a **ordem**, e não cada um dos dois consertos; mas ela exige as
duas metades, senão a que ficasse de fora entraria no PDF com a lista verde.

**O PDF congela porque guarda um retrato, e o retrato não é só o texto.** Ele
inclui o sumário gravado e as marcas pendentes, porque as três coisas aparecem
no papel: marca não resolvida sai impressa, e sumário velho manda o leitor para
a folha errada. Um retrato só de texto deixaria as duas passarem, e o arquivo
entregue sairia errado com a tarefa verde. O conserto é exportar de novo — quem
conserta dentro do PDF acaba com dois documentos diferentes, e o editável, que é
o que vai ser usado no ano que vem, fica sendo o errado.

**A entrega dupla pede três coisas, e nenhuma se substitui**: os dois arquivos
existirem, terem o mesmo nome, e o **editável** estar em dia como o PDF. Um
.docx salvo antes de terminar ao lado de um PDF novo é o pior dos dois mundos —
o papel mostra o relatório pronto e o arquivo que a próxima diretoria abre é o
de antes, com os dois na pasta e o mesmo nome.

**O padrão de nome daqui é mais frouxo que o da CC-ES001, e é de propósito.**
Lá o requisito pede padrão **próprio**, e a conferência reduz dez nomes a um
molde comum. Aqui o que a teoria escreve é só "mesmo nome, mesma data, mesma
versão", e cobrar o molde de um nome só não mediria nada: um nome sozinho sempre
tem o próprio molde. Data e versão são duas contas separadas, porque faltar uma
ou faltar a outra são erros diferentes.

**A CC-ES002 abriu com doze lições, e a classe da insígnia saiu do tamanho.**
São seis módulos, cada um com teoria e laboratório; doze cai na faixa que vai
até treze, que é Pioneiro. Vereda não tem nível — grava `'basico'` justamente
para não reivindicar grau nenhum —, então o tamanho é a única medida honesta
dela, e escrever outra classe na migration não estouraria nada: a tela lê a do
banco, e `insignias.test.ts` compara as duas justamente porque elas já
divergiram em silêncio por meses.

**A janela compartilhada tinha dentro dela o documento de um exercício.** A
prévia de impressão de `BastidoresDoWord` era o texto do relatório da AP042,
escrito na janela: o segundo laboratório a abrir Imprimir mostraria a prévia do
documento do outro — prévia que diverge do documento é pior do que prévia
nenhuma, e é o mesmo defeito do `LeitorDeVereda` que discorda do laboratório.
Ela passou a vir de fora, e a AP042 leva a dela.

Pelo mesmo caminho, duas peças da janela passaram a decidir por **presença de
setter**, como o `aoBuscar` do Explorador: o nome do arquivo vira campo de
digitar quando o laboratório entrega `aoMudarNome` — na AP042 ele é enfeite, e
um campo editável ali prometeria um gesto que não muda nada; na CC-ES002 ele é o
requisito, e um campo travado tiraria o único caminho até a tarefa. E a guia
**Arquivo** abre os bastidores quando o laboratório entrega `aoAbrirArquivo`, em
vez de só avisar que não faz parte: sem isso, quem precisa da porta redesenha a
fileira de guias à mão — que foi o que o laboratório de operações fez, e é como
a plataforma ficou com dois "Words" uma vez.

**A régua de status conta o que está na pasta, e não julga o arquivo.** Ela diz
os nomes gravados e não escreve "PDF desatualizado": o Word não sabe disso, e
escrevê-lo poria na nossa tela a resposta que a lição existe para o desbravador
descobrir sozinho, olhando a ordem. É a mesma regra do polegar do laboratório de
IA e do painel de Problemas do de Python.

**Despacho de três telas não é ternário.** Com dois documentos de Word o
`documento === 'circular' ? A : B` funcionava; com três, o `else` passa a ser
"todo o resto" e um documento novo cairia calado no laboratório do módulo 1 —
o desbravador abriria a lição certa e encontraria o documento errado. Hoje é um
`Record` sobre a união, então a quarta lição de Word não compila até ter tela.
É a mesma decisão do `switch` exaustivo das travas da vereda, do outro lado da
mesma ponte.

**A planilha passou a calcular, e é um motor só.** Ela não calculava: `valorDe`
entendia exatamente `=SOMA(A1:B2)` e `=MÉDIA(A1:B2)` e devolvia `#NOME?` para
todo o resto, e o laboratório da AP044 confere a fórmula do total por **prefixo
de texto**. Bastava enquanto o que se cobrava era ter escrito a fórmula.

A CC-ES003 cobra outra coisa. O requisito 7 manda achar, numa planilha
defeituosa, um **número armazenado como texto** — e isso só significa alguma
coisa se a `SOMA` de fato pular a célula e mostrar um total plausível e errado.
O 4.3 manda mostrar *quando* a referência absoluta é necessária, o que só se
entende arrastando a fórmula e vendo as relativas andarem enquanto as travadas
ficam. Nenhuma das duas se mede comparando texto.

`formulas.ts` é o motor, e `valorDe` passou a chamar dele. Dois avaliadores na
mesma base seriam os dois "Word" outra vez, com a divergência aparecendo como
número plausível — a pior forma de aparecer.

**O apóstrofo é o requisito 7 inteiro.** `'1620` é o gesto do Excel para dizer
"isto é texto"; ele aparece na barra de fórmulas e **não** aparece na célula.
Sem essa distinção, "número armazenado como texto" seria um enunciado sem nada
por trás: a `SOMA` somaria tudo e o defeito que a lição manda achar não
existiria. O que denuncia são duas coisas independentes — o alinhamento e a
`CONT.NÚM`, que conta um a menos do que a `CONT.VALORES`. É forma **e** cor
outra vez.

**E o alinhamento perguntava à pessoa errada.** Ele se lia `ehNumero(mostrado)`,
em cima do texto **já impresso** — e imprimir joga fora justamente a distinção
de que ele precisa: um `'1620` imprime `1620`, que é caractere por caractere o
que um número de verdade imprime. Então o motor entendia texto, a `SOMA` pulava
a célula, e a célula ia para a direita com todas as outras.

O estrago era a primeira das duas pistas, que é a que se usa primeiro: a lição
manda olhar a coluna, quem olhava via doze números arrumados e concluía que não
havia defeito ali. Duas pistas existem porque uma sozinha escapa de quem não
repara — com uma só, o requisito 7 passava a depender de alguém lembrar da
`CONT.NÚM`. E nada estourava: coluna bonita, total plausível e errado, que é o
que esta vereda inteira existe para ensinar a desconfiar.

Hoje `alinhamentoDe` recebe o **`Valor`**, e `valorCalculado` é quem o entrega —
`valorDe` passou a ser ele mais `mostrar`. Trocar a assinatura em vez de
acrescentar uma segunda função é a decisão: a antiga era estruturalmente
incapaz de acertar, e deixada de pé seria chamada pelo laboratório seguinte.
O compilador apontou os três lugares.

Nenhum teste sentiu isso por meses porque a AP043 não tem número guardado como
texto — sem apóstrofo em lugar nenhum, `ehNumero(mostrado)` e o tipo do valor
concordam sempre.

**E texto numérico entra na conta e não entra na função.** `=D4+0` devolve 1620
e `=SOMA(D2:D13)` pula a célula. A assimetria é do Excel e não nossa, e é ela
que esconde o defeito: quem confere uma célula por vez não vê nada de errado.
A regra exata é "texto vindo de **faixa** se ignora; texto escrito **direto** no
argumento se converte", e as duas metades são conferidas.

**Três coisas do motor erram calado se escritas do jeito óbvio.** O menos unário
liga mais forte que a potência — `=-2^2` é 4 no Excel, e não −4: copiar a
matemática da escola faria a plataforma discordar do programa que ela imita. A
comparação de texto sai por `localeCompare` em pt-BR e nunca por `<` entre
strings, porque `á` vale 225 em UTF-16 e cairia depois de `z` — numa coluna de
unidades isso põe Águia atrás de Tucano, e quem paga é o PROCV aproximado, que
lê a coluna como ordenada e para na linha errada. E `PROCV` sem o quarto
argumento procura **aproximado**, que é o padrão do Excel: numa tabela fora de
ordem — que é toda tabela digitada à mão — ele devolve a linha errada com toda
a confiança, e acerta em algumas e erra em outras, que é pior do que errar
sempre.

**Referência circular não devolve zero.** O Excel recusa a fórmula numa caixa de
diálogo e deixa zero na célula, com um aviso na barra de status que ninguém lê.
Zero aqui seria o número plausível e errado que esta plataforma existe para não
mostrar, e quem digita `=A1` em A1 é justamente quem não faz ideia do que
aconteceu. A célula diz `Ref. circular` — e a guarda em si não é opcional: sem
ela a recursão trava a aba e leva junto o trabalho da lição inteira.

**O modelo da planilha desceu para `planilha.ts`.** A célula, a grade, a faixa
e o valor moravam em `metasDaAp043.ts`, junto das tarefas daquele laboratório —
e `planilha.ts`, que só tinha as operações, importava de lá: as contas
dependiam das metas de um exercício. Desceram no dia em que a CC-ES003 precisou
da mesma grade com formato de célula, formatação condicional e mais de uma aba,
e desceram **antes** de a cópia existir, que é a decisão de `word.tsx`, de
`explorer.tsx` e do próprio `excel.tsx`. O que ficou em `metasDaAp043.ts` é do
**exercício**: o conteúdo da planilha de partida e o que se cobra dela.

**Uma pasta de trabalho, sete lições.** As sete planilhas da CC-ES003 são abas
de um arquivo só — `Caderno` —, e é o arranjo do `discoDoClube()` da CC-ES001 e
do terminal da CC003, pelo motivo escrito nos dois: sete arquivos diferentes
ensinariam que cada exercício acontece numa planilha de mentira.

**Ordenar mexe nos dados; filtrar e congelar são de tela.** Filtro esconde
linha e nunca apaga nenhuma — e a escondida continua na `SOMA`, que é a lição
que a AP044 já cobra. Ordenar é o contrário: a linha troca de lugar de verdade,
e por isso ela anda **sempre inteira**. Ordenar só a coluna da chave embaralha
o cadastro — o nome de uma unidade passa a ficar ao lado do telefone de outra,
sem erro nenhum e sem volta. É também por isso que `tabela` é **declarada** na
planilha em vez de adivinhada pelo que está preenchido: uma planilha de verdade
tem título solto e bloco de cálculos ao lado, e ordenar "a tabela" adivinhada
levaria o título junto.

**O cabeçalho nunca é escondido pelo filtro.** Sem ele não haveria onde clicar
para tirar o filtro, e a tabela ficaria escondida para sempre — o desbravador
veria a planilha vazia e concluiria que apagou tudo.

**A célula vazia vale zero na formatação condicional, e isso é o Excel.** A
primeira versão a excluía, e estava errada nos dois sentidos. Era **código
morto** — a guarda de "regra sem valor de comparação" já cobria tudo o que ela
alcançava, e a mutação que a apagou não derrubou teste nenhum, que foi como ela
apareceu. E era mentira sobre o programa: no Excel, "menor que 10" pinta a
metade em branco da coluna, e é uma das reclamações mais antigas que a
formatação condicional tem. Simulação que "conserta" isso ensina errado — a
mesma regra no computador do clube acenderia a coluna inteira, sem nada aqui
tendo avisado. A lição de módulo 5 nomeia o caso: a faixa da regra vai até a
última linha com dado, e não até o fim da coluna.

O que **não** casa é a regra com o campo de comparação em branco, e essa guarda
é nossa: `Number('')` é **zero**, e não NaN, então "maior que" em branco
pintaria toda célula positiva da faixa e "igual a" em branco pintaria todas as
vazias. Nos dois casos a planilha fica colorida e a regra parece ter
funcionado. É "zero link não é zero link quebrado" outra vez.

**E vale a última regra que casa, não a primeira.** Regras se empilham, como no
Excel. Devolver a primeira faria a regra recém-criada não pintar nada, e quem
acabou de criá-la concluiria que ela não funciona.

**A CC-ES003 parte de uma pasta de trabalho, e cada lição parte de um estado
dela.** A pasta é uma só — `Inscrições`, `Custos`, `Unidades`, `Orçamento`,
`Conferir` —, mas o módulo 1 recebe a aba de inscrições bagunçada e o módulo 2
recebe a mesma aba **já arrumada**. Começar a segunda lição mandando refazer a
primeira ensinaria que o trabalho anterior não conta, e as quatro tarefas do
módulo 1 apareceriam cumpridas ou não ao acaso. É o campo `documento` da
CC-ES002 outra vez, pelo motivo escrito lá.

**A estrutura vem rotulada; a arrumação, não.** O requisito 3 pede explicar por
que a planilha separa dado bruto, cálculo e apresentação. "Organize como achar
melhor" mediria gosto; uma planilha que chegasse já separada não mediria nada.
Então a zona de Cálculos chega escrita, com os rótulos do que se quer, e o que
se cobra é pôr cada coisa na zona dela. A coluna entre os dois blocos fica
vazia de propósito: é a calha que os separa, e sem ela ordenar os dados levaria
os cálculos junto.

**Arrumar não é apagar.** A tarefa de limpar o bloco de dados exige que os doze
inscritos continuem lá. Sem isso, apagar a tabela inteira deixaria a tarefa
verde — o bloco ficaria "só com dado" por não ter dado nenhum. É "zero link não
é zero link quebrado" aplicado a uma limpeza, e numa lista de tarefas isso é
uma tarefa verde de graça.

**A tarefa confere a função e o resultado, nunca só um dos dois.** Conferir só
o texto deixaria passar `=SOMA(D3:D13)` — a função certa sobre o intervalo
errado, que é o erro de planilha mais comum que existe e o que o requisito 2.1
existe para evitar. Conferir só o número deixaria passar o número digitado.

**E o que separa a fórmula do número digitado é simular a mudança.** A tarefa
"ver a conta se refazer" muda uma diária **dentro da conferência**, olha se o
total acompanhou, e descarta a planilha alterada. Pedir que a mudança aconteça
de verdade obrigaria a lembrar de desfazer, e deixaria a tarefa verde numa
planilha alterada — a lição seguinte partiria de dados errados.

É a mesma conta no módulo 3, e lá ela pega o caso que mais ninguém pega:
`=B4*45`, com o valor da diária digitado dentro da fórmula, sai com os doze
valores certos e passa pelas duas primeiras tarefas. A planilha do ano que vem,
com a diária a 50, sairia inteira errada sem nada acusar.

**O cifrão que a trava cobra é o que a tarefa precisa, e não os dois.**
Arrastando **para baixo**, quem precisa ficar parada é a linha: `B$1` está
certo. Exigir `$B$1` reprovaria uma fórmula correta e ensinaria a decorar a
forma em vez de entender o que cada cifrão faz. A lição explica os dois.

**A função de procura é o PROCX, e o PROCV ficou para leitura.** O requisito
4.5 diz "função de procura" e não nomeia nenhuma. O módulo ensinava o PROCV, e
a lição inteira girava em volta do defeito dele: a tabela fora de ordem e o
quarto argumento que, esquecido, procura aproximado e devolve o conselheiro de
outra unidade. O PROCV é legado — só procura na primeira coluna da tabela,
conta a coluna da resposta por número e procura aproximado por padrão —, e o
PROCX aponta onde procurar e de onde trazer, procura exato sem pedir e tem um
argumento próprio para o que não achou. O dono da plataforma decidiu: a lição
e o laboratório cobram só o PROCX, e o PROCV aparece numa questão de **ler**
planilha antiga, porque é o que o desbravador vai encontrar nas do clube.

Três decisões do laboratório erram calado se invertidas:

- **a tabela vem com o conselheiro à esquerda da unidade**, que é como a
  secretaria a escreve. É a procura que o PROCV não faz sem reorganizar a
  tabela, e a tarefa recusa o PROCV mesmo assim: com a tabela reorganizada ao
  lado, ele acertaria os doze, e a lição deixaria de ser a do PROCX;
- **a Arara não está na tabela**, e o caso de "não encontrado" é por isso.
  Sem ele, o quarto argumento do PROCX seria uma frase que nunca aparece. A
  tarefa cobra o argumento escrito e **não vazio**: `""` deixa a célula em
  branco ao lado de dois desbravadores sem conselheiro, que parece dado que
  ninguém preencheu. A constante `CONSELHEIROS` continua inteira — o correio da
  CC-ES007 a lê —, e quem tira a Arara é o desenho da aba;
- **a lista do FILTRO lê K1**, e a conferência troca a unidade de K1 e olha
  se ela acompanhou. Os nomes digitados e o FILTRO com "Onça" escrito na
  fórmula acertam a primeira conta e erram a segunda. E a célula derramada se
  lê por `valorCalculado`, e não por `mostradoEm`: lida sozinha ela está
  vazia, e a lista teria um nome só.

O FILTRO está aqui, e não ao lado do filtro da guia Dados no módulo 5, porque
ele é procura — "quem é da Onça?" é a pergunta do PROCX com várias respostas.
A teoria e uma questão separam os dois: a função escreve a lista em outro
lugar, o filtro de tela esconde linhas.

**`usaFuncao` procura o nome seguido de parêntese, e não o nome.** `SOMA`
dentro de `SOMASE` casaria, e a tarefa da soma ficaria verde com uma fórmula
que soma condicionalmente — um número plausível a mais.

**A tarefa de formatação condicional confere o que ficou pintado, e não a
regra.** Há mais de uma regra certa — "menor que 3" e "igual a 2" acendem as
mesmas três linhas —, e cobrar uma delas mediria ter adivinhado a nossa. E
conferindo o resultado ela cobra de lambuja o detalhe que a lição existe para
ensinar: a faixa da regra para na última linha com dado. Esticada até o fim da
coluna, a metade em branco acende — célula vazia vale zero, e zero é menor que
três —, e planilha toda colorida não destaca coisa nenhuma.

**Ordenar sem levar a linha inteira não estoura, e não tem volta.** A tabela
continua com doze linhas, doze nomes e doze unidades, todos plausíveis, e cada
nome ao lado da unidade de outro. Por isso a tarefa não confere só que houve
ordenação: confere que os pares continuam de pé.

**O gráfico da CC-ES003 responde outra pergunta que o da AP044.** Lá é
evolução — como a inscrição cresceu mês a mês —, e só a linha responde. Aqui é
**composição**: para onde vai o dinheiro do acampamento, que é o que a pizza
responde. Repetir a pergunta mediria de novo o que já foi medido; ligar
Alimentação a Transporte com um traço afirma que uma virou a outra.

**Total que começa por igual ainda pode ser um número parado.**
`=820+910+1180` começa por `=`, devolve o número certo, e não acompanha nada;
`=33` é a versão curta do mesmo. O requisito 6 pede que nenhum total seja
digitado, e quem mede isso é **mexer num gasto dentro da conferência e olhar
se o total andou** — a mesma conta simulada do módulo 2 e do módulo 7.

**Os três defeitos do requisito 7 são de três naturezas, e é por isso que são
estes três.** A fórmula quebrada **grita**: `#REF!` aparece na célula e é o
único que se acha olhando a tela. O número guardado como texto **não grita**,
e tem duas pistas independentes — encosta à esquerda, e a `CONT.NÚM` conta onze
onde a `CONT.VALORES` conta doze; uma pista sozinha escaparia de quem não
repara em alinhamento. O total digitado à mão **não tem pista nenhuma**: está
certo hoje, e continua mostrando o número de hoje amanhã. É a família do
"número guardado não responde por hoje", a mesma da ofensiva parada em dois
dias.

**E apagar não é consertar.** Apagar a célula do número-como-texto tira o
apóstrofo junto e deixa a coluna com onze valores e um buraco — o defeito
"consertado" virando outro defeito. A conferência pede as duas coisas: sem
apóstrofo, **e** com o número lá.

**O exemplo da teoria declara resultado, e quem o confere é o motor.** É a
mesma trava de `exemplosDePython.test.ts`, pelo mesmo motivo escrito lá:
escrever de cabeça o que uma fórmula devolve erra por pouco e com frequência,
nada estoura, e quem confere a **própria** planilha contra um exemplo errado
conclui que a planilha dele é que está errada. Lá o resultado sai do CPython do
navegador; aqui sai de `formulas.ts`, que é o mesmo motor que responde ao
desbravador — lição e laboratório não podem discordar.

A diferença para a de Python é o contexto. Um programa traz tudo consigo; uma
fórmula só significa alguma coisa sobre uma planilha. A planilha do exemplo era
**desenhada** no texto, com setas, e a grade se declarava no teste; hoje o
exemplo é a tela do Excel fotografada sobre a pasta da excursão de outubro
(`src/exemplos/excursaoDeOutubro.ts`), e a conta se faz sobre essa pasta, pelo
motor. A divisão continua a mesma: a **conta** se faz no teste, e a
**afirmação** se lê da legenda. Mudar a pasta sem refazer as telas reprova, que
é a falha certa — a imagem continuaria mostrando a pasta antiga. E a guarda
contra o vazio cobra o número de tópicos com tela: sem elas, cada trava leria
texto vazio e passaria.

Ela achou, na primeira execução, o alinhamento que perguntava ao texto impresso.

**O roteiro da apresentação lê a forma da fórmula, e não uma árvore.** O
`roteiroDePython.ts` percorre o `ast` porque um programa tem forma livre; uma
fórmula de planilha, nesta vereda, tem um punhado de formas, e são as que as
lições ensinam. Descrever genericamente daria frases que ninguém diz em voz
alta — "aplico a função SOMA ao argumento D3:D14". O preço é que função nova
pede frase nova, e a trava cobra: toda fórmula que as sete lições produzem sai
com frase própria, nunca com a de último recurso.

E a coluna arrastada vira **uma** entrada, e não doze: doze frases idênticas
não são um roteiro, são o que faz alguém parar de ler. Ele fala em primeira
pessoa, porque é para falar, e **descreve sem julgar** — é a mesma trava do
roteiro de Python, pelo mesmo motivo escrito lá.

**A grade do Excel saiu do laboratório que era dono dela.** Ela morava dentro
de `PlanilhaLab.tsx` — cabeçalhos com letra e número, alças de redimensionar,
seleção de faixa por arrasto, edição na célula —, tudo privado à AP043. A
CC-ES003 precisa da mesma grade, e copiá-la é como a plataforma já teve dois
"Word". `GradeDoExcel` é ela, extraída **antes** de a cópia existir: a mesma
decisão de `word.tsx`, de `explorer.tsx` e do próprio `excel.tsx`.

O que ficou em `excel.tsx` é do **programa** — como uma célula se desenha, onde
ficam as alças, o que a faixa selecionada mostra. O que ficou em cada
laboratório é do **exercício**. E ela não guarda estado nenhum: uma grade com
seleção própria obrigaria os dois lados a concordar sobre a mesma célula ativa,
que é a forma mais rápida de mostrarem coisas diferentes.

**Formatação condicional, filtro e congelamento saem do modelo.** A planilha
guarda as regras, o filtro e quantas linhas estão congeladas, então a mesma
grade desenha as duas telas — e a da AP043 simplesmente não tem nenhuma das
três. Sem isso, cada laboratório teria de dizer à grade como pintar, e dois
laboratórios pintariam diferente, que é a razão de a grade existir.

**E as peças novas aparecem pela presença do setter.** É a regra do `aoBuscar`
do Explorador: a alça de preenchimento só existe quando o laboratório passa
`aoPreencher`, e a setinha do filtro quando ele passa `aoAbrirFiltro`. A AP043
não passa nenhum dos dois, e desenhá-los lá prometeria gestos que aquele
laboratório não faz — gesto sem efeito é o que ensina a desconfiar do programa.
A setinha, além disso, só nasce nas colunas da tabela **declarada**: pô-la em
toda coluna prometeria filtrar a coluna vazia da direita.

**Um componente para as sete lições da CC-ES003.** Elas abrem a mesma pasta de
trabalho e usam os mesmos comandos: o que muda é de que estado se parte e o que
se cobra. Sete componentes seriam sete Excel. É o arranjo do
`LaboratorioDeExplorador` sobre `explorer.tsx`, e a escolha do caderno sai de um
`Record` sobre a união — com dois cadernos um ternário funcionava; com sete, o
`else` vira "todo o resto" e a lição nova cai calada na aba do módulo 1. A
oitava não compila até dizer de onde parte e o que cobra.

E o mapa dos cadernos mora **fora do teste**, ao contrário do de Word: quem o
lê é a tela, que monta a lição, **e** a trava, que confere que nenhuma meta
abre verde. Escrito só no teste, a tela repetiria a escolha e as duas
divergiriam no primeiro caderno novo.

**A alça de preenchimento é arrasto, e não clique.** A primeira versão
preenchia no clique e exigia a faixa já selecionada — o gesto ao contrário, que
ninguém que conhece Excel descobriria. Hoje ela começa um arrasto, a faixa
cresce debaixo do ponteiro, e soltar preenche para o lado que andou mais:
arrastar na diagonal é um gesto que o Excel resolve de um jeito só, e adivinhar
o outro faria a coluna aparecer preenchida onde ninguém pediu.

**A AutoSoma para na primeira célula vazia subindo.** Somar tudo o que está
acima pegaria o cabeçalho e o título, e daria erro ou um número maior. É a
conta que o Excel faz, e escrever outra aqui ensinaria um botão que não existe.

**`onPointerEnter` não se testa com `pointerenter`.** O React não escuta esse
evento — ele não borbulha —, e implementa `onPointerEnter` a partir de
`pointerover` na raiz. Uma trava que despachasse `pointerenter` veria a janela
não reagir e acusaria o componente de um defeito que é do teste: foi assim que
a trava de tela da CC-ES003 nasceu vermelha com o navegador verde, em cinco das
sete lições. É irmã do `float` ignorado em item de flex e do `\t` colapsado — o
jsdom mentindo em cima de uma diferença que o navegador não tem.

**Os laboratórios de planilha avisam juntos.** A lembrança do aviso de tela
pequena é por programa imitado, e o da AP043 dizia `programa="planilha"`
enquanto o da AP044 dizia `"excel"`: quem dispensava o aviso num era avisado de
novo no outro. Eram três quando isto se escreveu e hoje são cinco — as duas
trilhas, a CC-ES003, a CC-ES008 e a CC-ES009 —, então o estrago de uma chave
por laboratório seria de cinco avisos, e aviso que volta é o que ensina a
pessoa a não ler avisos. O nome do programa é `"excel"` em todos, e
`gradeDoExcel.test.tsx` cobra de cada um os mesmos gestos de teclado pela mesma
razão.

**A dispersão era uma dispersão só de nome.** Ela desenhava os pontos em
posições igualmente espaçadas pela **ordem da linha**, com o rótulo da linha
embaixo — nunca lia a segunda variável. O sintoma é que ela **muda de forma
quando alguém ordena a tabela**, e a dispersão de verdade é imune a isso: é a
mesma nuvem em qualquer ordem, porque a posição de cada ponto sai do dado e não
da linha em que ele está. Com o índice no lugar do x, o requisito 5.1 da
CC-ES010 — "dispersão entre duas variáveis" — seria um tipo de gráfico que
nunca lê a segunda.

Nada disso estourava, que é a família inteira: um gráfico errado continua sendo
um gráfico. Por isso ela é o único tipo que **não lê rótulo** — nos outros três
a primeira coluna nomeia a categoria, nela as duas colunas são medidas —, e por
isso `pontosDaDispersao` é outra função e não um parâmetro de
`pontosDoGrafico`: os dois retornos têm formas diferentes, e uma união faria
cada leitor lembrar qual veio.

E os dois eixos dela começam no **menor valor observado**, e não em zero — que
é o contrário do que o eixo de uma coluna faz, e é o que o Excel faz numa
dispersão. Forçar o zero espremeria a nuvem de alturas entre 1,05 e 1,79 num
canto do desenho, e a relação que a lição manda ver sumiria.

**A linha de tendência é elemento do gráfico, e a equação é outra caixa.** No
Excel são duas: Elementos do Gráfico → Linha de Tendência, e "Exibir Equação no
gráfico". Dá para ver a reta sem nunca ler a equação dela, que é o que quase
todo mundo faz — e o requisito 5.3 pede as duas metades, "ajustar a linha **e
obter sua equação**". Uma dispersão que já viesse com a reta apagaria o
primeiro gesto; uma reta que já viesse com a equação apagaria o segundo.

Por causa disso o `aria-label` só dita a equação quando a caixa dela está
marcada. Ditá-la assim que a reta existe entregaria metade do requisito de
graça, e entregaria **só a quem usa leitor de tela** — que é a decisão da lista
da nuvem da CC-ES006, que não escreve o papel de ninguém nem como texto para
leitor de tela. Vendo ou ouvindo, recebe-se o mesmo: a reta sem a equação.

**A ordem dos argumentos da regressão é a armadilha, e ela é do Excel.**
`CORREL` é simétrica — trocar as duas faixas devolve o mesmo número, porque a
correlação não tem lado. `INCLINAÇÃO`, `INTERCEPÇÃO` e `RQUAD` não são: elas
recebem **o y primeiro**, e trocá-las devolve a reta ao contrário, com cara de
reta certa. Quem escreve `=INCLINAÇÃO(idades; alturas)` pensando "idade explica
altura" recebe a inclinação de idade sobre altura, que é outra reta, sem erro
nenhum. Escrever as quatro com a mesma ordem "arrumaria" isso e ensinaria uma
planilha que não existe.

`RQUAD` é o quadrado de `CORREL`, e não uma conta à parte — duas
implementações da mesma coisa divergiriam no primeiro ajuste, e a divergência
apareceria como dois números plausíveis para a mesma qualidade de ajuste. E
`PREVISÃO` responde para **qualquer** x, inclusive muito fora do intervalo
observado, com a mesma cara de certeza: é por ela que o requisito 5.4 acontece,
e recusar a extrapolação seria a plataforma protegendo de um erro que a
planilha do clube não protege.

O par cai **inteiro** quando qualquer um dos dois lados não é número, nos dois
lugares que fazem pares (`paresDe` em `formulas.ts` e `pontosDaDispersao` em
`planilha.ts`). Descartar meio par desalinharia todo o resto — a altura de uma
linha passaria a ser comparada com a idade da seguinte —, e substituir o lado
que falta por zero é a forma que mais engana: ela não desalinha nada e planta
um ponto em cima do eixo, que puxa a reta para baixo sem nada na tela
explicando. Faixas de tamanhos diferentes são `#N/D`, e não a conta do menor:
cortar no menor responderia sobre parte da base sem dizer que parte.

E a reta que a **janela** desenha não é a que o **motor** calcula: `excel.tsx`
é da janela e não importa o motor do exercício, então a conta está escrita nos
dois. Elas se conferem uma contra a outra, como número e não como texto — os
dois formatadores são outros, o do eixo dá uma casa e o da célula dá duas, e
comparar as cadeias conferiria a formatação em vez da conta.

**O PDF calcula, porque a CC-ES004 cobra o que não se vê.** O requisito 5
manda digitalizar um papel, reconhecer o texto e **comprovar o resultado
localizando uma palavra dentro do arquivo** — enunciado vazio se a procura
achar a palavra de qualquer jeito. O 4.4 manda reduzir o tamanho *explicando o
que se perde*, o que não se explica sem haver perda. O 6 manda distinguir a
assinatura colada da verificável, e as duas desenham o mesmo rabisco na mesma
página.

Então `documentoPdf.ts` é motor: a procura lê a camada de texto que existir, a
compressão tira nitidez de quem é imagem, o reconhecimento erra quando a
captura está ruim, e a assinatura verificável guarda o documento de quando foi
assinada.

**A página desenha igual, com texto dentro ou sem.** `linhas` é a tinta e
existe sempre; `texto` é a camada por baixo, e `undefined` nela é documento em
imagem. `procurar` lê `texto` e nunca `linhas` — lendo o desenho, a palavra
apareceria em qualquer documento, inclusive na foto de papel que não tem uma
letra dentro, e a comprovação do requisito 5 passaria a comprovar nada.

**O reconhecimento erra, e erra parecido.** Captura torta, escura ou sem
nitidez não devolve garrancho: devolve `Acarnpamento`, com o `m` virando `rn`,
que é a troca mais famosa que existe e a mais cruel — lida rápido, ela é a
palavra certa. Texto que **falta** se percebe olhando o tamanho; texto **quase
certo** não se percebe de jeito nenhum, e os dois falham na procura igual. Do
lado de fora o arquivo passou a ser "pesquisável", e é essa a parte que
engana.

**A ordem entre comprimir e reconhecer custa, e nada avisa.** A nitidez só
desce. Comprimir **antes** deixa o reconhecimento com menos do que ler e o
texto sai furado; comprimir **depois** não mexe no texto, que é leve e já está
gravado — o arquivo continua pesquisável e só a foto fica feia. Nos dois casos
o arquivo encolhe o mesmo tanto. É a família do sumário que guarda o que leu e
do PDF que congela.

**E a foto de papel pesar muito mais que a página digitada é premissa, não
constante solta.** É dela que sai por que comprimir um documento digitado não
adianta e comprimir um digitalizado adianta muito. Igualadas as duas, todas as
contas relativas continuariam passando e o requisito 4.4 viraria um botão que
mexe num número — por isso ela tem trava própria.

**Reconhecer não passa por cima de quem já tem texto**, e a trava disso precisa
de uma digitalizada **já reconhecida**, nunca de uma digital: a digital não tem
captura, então a primeira metade da guarda sozinha já a protege e a segunda
nunca é exercitada. O caso de verdade é o do requisito 8 — juntam-se cinco
documentos, manda-se reconhecer o dossiê inteiro, e as páginas que estavam
boas são relidas, trocando texto exato por texto adivinhado num arquivo que
continua dizendo "pesquisável".

**A assinatura colada e a verificável são iguais no dia de assinar.** O que
muda é **depois**: a verificável guarda a impressão do documento e quebra se
alguém mexer; a colada é um desenho, não tem o que comparar, e por isso nunca
acusa nada — que é exatamente por que ela não prova. Quem escolhe pela tela
escolhe no escuro. A impressão lê também os campos de formulário, senão daria
para assinar a ficha em branco e preencher depois.

**Juntar não leva assinatura adiante.** A verificável afirma sobre o documento
que foi assinado, e o juntado é outro: sobrevivendo à junção, ela estaria
afirmando sobre páginas que nunca viu, e mostrando "válida" para quem
conferisse.

**"Não permitir copiar" é pedido, e não trava.** O campo se chama
`pedeAoLeitor` por isso. `copiarTexto` devolve o texto **apesar** dele, de
propósito: fazer a simulação obedecer ensinaria que a restrição é uma trava —
que é a crença que o requisito 7 existe para desfazer — e ensinaria pela via
pior, a de quem confiou e mandou o documento adiante. Pelo mesmo motivo
`removerSenha` existe: quem sabe a senha salva sem senha, e a partir daí o
arquivo circula aberto. A ferramenta que faz isso não é de invasor, é o
próprio programa.

**O leitor de PDF saiu antes de a cópia existir.** A CC-ES004 abre o mesmo
leitor em cinco dos sete módulos — juntar, comprimir, preencher, assinar e
montar o dossiê. `leitorDePdf.tsx` é a janela, e é a mesma decisão de
`word.tsx`, `excel.tsx` e `explorer.tsx`, pelo motivo escrito nos três. Como
eles, ela exporta **peças sem estado**: quem guarda página ativa e documento é
o laboratório, que é quem responde à verificação.

**A folha desenha igual, e é a premissa da vereda.** As duas espécies de
página chegam ao desenho iguais, e nada na função que as pinta consegue
distingui-las — porque não há o que distinguir **na tinta**. Se a folha
marcasse na tela qual é qual, o requisito 5 não teria o que comprovar:
bastaria olhar.

O que muda é a foto de papel: a inclinação, a margem sobrando e o contraste
aparecem de verdade, senão corrigir o enquadramento seria um clique que não
muda nada na tela e a tarefa passaria a medir obediência.

**O aviso de digitalização some assim que existir qualquer texto.** Inclusive o
que um reconhecimento malfeito produziu — e é o que o leitor de verdade faz.
Um aviso que continuasse enquanto o texto estivesse ruim poria na nossa tela a
resposta que a lição existe para o desbravador achar sozinho, e faria a
procura virar enfeite. Conferido no Chromium: o aviso sai, o documento passa a
dizer "pesquisável", e a palavra continua sem aparecer.

**A marca de "imagem" na miniatura ficava com altura visível zero no
celular.** A tira tinha teto de altura, e a conta não fechava: prévia mais
número mais marca passavam do teto, e o que sobrava de fora era a última
linha — justamente a que diz que aquela página não tem texto dentro. Hoje a
tira encolhe a **prévia**, e não o painel. É "peça que só funciona numa largura
de tela é peça que some", e quem viu foi o navegador: no jsdom não há altura
nenhuma para estourar, então o que se testa é a promessa.

**E o nome do botão é o que ele faz.** Um comando da faixa nasceu com rótulo
"Organizar páginas" e dica "Extrair ou dividir páginas", e a trava reprovou na
hora — ela lê o **rótulo**, que é o que a pessoa lê, e não o `title`. Ler o
`title` deixaria passar um botão cujo nome na tela discordasse da dica.

**O digitalizador é arquivo à parte porque é outro programa**, e não porque
uma cópia esteja a caminho — hoje só a CC-ES004 digitaliza. A arquitetura da
casa separa o programa do exercício, e escrevê-lo dentro do componente da
lição faria daquele componente duas coisas. Ele imita o arranjo que o Adobe
Scan, o Microsoft Lens e a digitalização do Google Drive têm em comum: câmera
com a borda detectada sozinha, tela de recorte com quatro cantos, fileira de
filtros, e só então salvar.

**E ele chega errado de propósito.** O requisito 5 manda **corrigir**
enquadramento e contraste; um aplicativo que detectasse a borda certa e
escolhesse o filtro bom sozinho entregaria a lição resolvida — e aqui seria
pior do que de costume, porque o gesto que ele apagaria é o gesto que o
requisito nomeia. A detecção erra como erra de verdade: pega a beirada da mesa
em vez da folha.

**O filtro é como o celular corrige contraste, e ele muda o que dá para ler.**
Original deixa a foto acinzentada e o reconhecimento erra; Preto e branco lê o
texto inteiro. Se escolher um ou outro desse na mesma qualidade de leitura, a
fileira viraria enfeite e a metade do requisito 5 que fala de contraste
deixaria de existir. A ordem da fileira sobe em contraste, e o **primeiro** é o
pior — porque é onde a foto cai sozinha.

**E consertar metade não basta, que é o ponto.** Medido no Chromium: a foto
cai torta, com mesa em volta e sem contraste, e o aviso diz "ruim". Depois de
endireitar e enquadrar pelos cantos ela fica reta e sem margem — e o aviso
continua dizendo "ruim", porque o contraste ainda é o de Original. Só com o
filtro trocado ele passa a "bom". As duas metades do requisito precisam
acontecer, e a do meio é a honesta: arrumou e ainda não serve.

**Os cantos são botões, e não só alvos de arrasto.** No celular arrastar um
alvo de 26px é difícil, e quem navega por teclado não arrasta nada. Apertar o
canto encaixa, que é o mesmo resultado do arrasto bem-feito — "reduzir a tela
nunca reduz o que dá para fazer nela", e o teclado vale a mesma regra.

**O aviso de qualidade diz o que o aplicativo mediu, nunca se a tarefa está
cumprida.** Digitalizador de verdade avisa "imagem escura" e "endireite a
página"; nenhum diz "seu exercício está errado". É a regra da régua de status
do Word e do painel de Problemas do Python.

A trava disso nasceu grossa demais: ela proibia a palavra "errado" e reprovou
a frase **verdadeira** "o texto pode sair errado", que é o aplicativo relatando
o que mediu. Ela passou a procurar o vocabulário do **exercício** — tarefa,
lição, cumprida —, porque trava que mede vocabulário em vez de papel reprova
o certo e ensina a contorná-la.

**O modelo do scanner desceu para `capturaDoScanner.ts`, e o corte caiu onde o
ícone começa.** A lista de filtros é conteúdo — o nome, o contraste que deixa,
o que custa — e o desenho é aparência. `FILTROS` nasceu carregando o
componente de ícone, o que a tornava meio modelo e meio tela; o ícone ficou em
`digitalizador.tsx`, **sem sair dele**, porque exportar um mapa que ninguém de
fora lê é oferecer segunda fonte para a mesma coisa. É a divisão de
`iconesDeLicao.ts`, e foi o próprio lint que a apontou.

**`input.value = x` não chega ao React.** Ele guarda o último valor que ele
mesmo pôs e descarta o evento quando os dois batem, então uma trava que
escrevesse direto veria a régua não reagir e acusaria o componente de um
defeito que é do teste. Quem desfaz isso é o setter nativo do protótipo. É a
mesma família do `pointerenter` que o React não escuta.

**Uma pasta do clube, sete lições.** Os documentos da CC-ES004 moram em
`dossieDoClube.ts` e são os mesmos nas sete: a ata, o orçamento, a
apresentação, a circular, as fichas e o recibo. É o arranjo do
`cadernoDoClube()` da CC-ES003, do `discoDoClube()` da CC-ES001 e do terminal
da CC003, pelo motivo escrito nos três — sete pastas diferentes ensinariam que
cada exercício acontece num computador de mentira. E cada lição parte de um
**estado** dela: o módulo 2 recebe os três PDFs que o módulo 1 gerou, e o
módulo 7 recebe o dossiê quase montado. É o campo `documento` da CC-ES002 e o
`caderno` da CC-ES003 outra vez.

**O reconhecimento ruim precisa cobrir a língua, e o buraco não se via.** A
lista de trocas do OCR começou com quatro — `m`→`rn`, `l`→`I`, `0`→`O`,
`ç`→`c` —, que é a lista das confusões famosas, e parecia bastar. Só que a
troca é **uma por palavra**, e palavra sem nenhuma dessas quatro letras saía
**intacta** de um reconhecimento péssimo: de oito palavras portuguesas comuns,
cinco passavam ilesas, e entre elas estavam "Ficha", "Recibo" e "Chácara" —
que são exatamente as três que as lições mandam procurar.

O estrago é o de sempre: a página ficava mal lida e **perfeitamente
pesquisável**. O aviso de digitalização sumia, o leitor passava a dizer
"pesquisável", a procura achava a palavra, e a armadilha do módulo 3 — reduzir
antes de reconhecer — deixava de existir para metade das buscas. Nada
estourava, e o requisito 5 comprovava coisa nenhuma.

Hoje são doze trocas, todas confusões que o reconhecimento comete de verdade,
e a cobertura é **conferida**: `documentoPdf.test.ts` passa uma lista de
palavras portuguesas comuns e cobra que nenhuma escape. A trava nomeia a
palavra que escapou, porque "alguma escapou" não diz onde procurar.

**O dossiê abre com quatro documentos, e o quinto é o recibo do módulo 4.** Ele
abria com cinco, e a meta "reunir cinco" nascia verde — a própria trava de
"nenhuma meta abre verde" pegou o desenho de quem a escreveu. Consertar
mudando a meta para seis seria contornar a trava; o que estava errado era a
pasta. Reunir **é** metade do que o requisito 8 manda fazer, e o documento que
falta é justamente o que o desbravador digitalizou dois módulos atrás.

**O padrão de nome é o da CC-ES001, e as funções são as de lá.** O requisito 8
manda nomear "conforme o padrão adotado na vereda CC-ES001", e a lição repete
isso com todas as letras. Então `moldeDoNome` e `nomeTemDataEVersao` são
importadas, e não reescritas — e escritas aqui elas **já tinham divergido**:
as daqui aceitavam `v 2` com espaço e a data em dia-mês-ano, que as de lá
recusam. O desbravador levaria bronca num nome que a outra vereda aprovou, ou
o contrário, e nenhuma das duas telas teria como saber.

A mutação é que mostrou isso. Trocar `moldes.size === 1` por `>= 1` **não
derrubou teste nenhum**: o caso que eu tinha escrito para o molde divergente
vinha sem versão, então reprovava pela conta da versão e a do molde nunca era
exercitada. É a trava passando por acaso, que é indistinguível de estar certa.

**As duas descobertas do módulo 6 não deixam marca no documento.** Ver a
assinatura quebrar e copiar o texto apesar de "não permitir copiar" não mudam
nada no arquivo — são o desbravador **olhando**, e o requisito 6 e o 7 são
sobre isso. É a família das quatro verificações do Explorador que só existem
como gesto, e como lá se justifica uma a uma: `descobertas` é uma lista na
pasta, e não um campo do PDF, porque o que aconteceu foi com quem estuda.

Elas também não podem sair de graça: assinar não basta para "viu quebrar", e
pôr senha não basta para "senha não protege". Contá-las pelo estado do
documento premiaria o clique e não a descoberta, que é o contrário do que as
duas lições existem para mostrar.

**Juntar é juntar coisas diferentes.** A meta contava páginas, e o mesmo
documento combinado consigo mesmo três vezes dava um arquivo de três páginas
sem nada reunido. Ela conta origens distintas. É "zero link não é zero link
quebrado" na forma que mais engana: o número está certo, e não é o número que
a tarefa queria.

Pelo mesmo caminho, "o PDF congela" se mede pela **divergência** entre o PDF e
a origem, e não por "editou": um documento que voltasse ao texto original
depois da edição deixaria a tarefa verde sem ter mostrado nada.

**As sete lições da CC-ES004 são um componente só, e o mapa mora fora do
teste.** É o arranjo do `LaboratorioDePlanilha` sobre `excel.tsx` e do
`LaboratorioDeExplorador` sobre `explorer.tsx`, pelo motivo escrito nos dois:
sete componentes seriam sete leitores de PDF. `PASTAS_DA_CC_ES004` traz o
estado de partida **junto** das metas, e mora no mesmo arquivo que a tela lê —
escrito só na trava, como o de Word já foi, a tela repetiria a escolha e as
duas divergiriam na primeira pasta nova, com a trava continuando verde
conferindo uma pasta que a tela não abre.

**A tela inicial do leitor é do programa, e não do exercício.** Todo leitor de
PDF tem uma — Recentes no Acrobat, Início no Foxit —, então ela mora em
`leitorDePdf.tsx` e não dentro do laboratório. E ela **não** é uma janela do
Explorador: a CC-ES001 é a vereda do Explorador, e imitá-lo aqui seria a
terceira cópia de um programa que esta vereda não ensina. Os arquivos que ainda
não são PDF aparecem na mesma lista, porque é assim que a pasta do clube está —
esconder os outros formatos tiraria da tela o gesto inteiro do requisito 4.1,
que é partir de um arquivo que não é PDF.

**A lição de assinar era impossível de vencer, e as duas metas se excluíam.**
"Assinou" pede assinatura válida; "viu quebrar" pede ter mexido depois de
assinar, o que derruba a primeira. Quem fizesse as duas coisas ficaria com uma
lista que nunca fecha — e a trava de motor passava, porque a solução de
referência dela **pulava o meio do caminho**: assinava, protegia, e carimbava
as duas descobertas à mão.

O conserto não foi afrouxar a meta, e sim escrever a sequência que a pessoa
faz: assinar, mexer para ver o selo virar "não confere", e **assinar de novo**.
É o que se faz na vida, e entregar um documento com assinatura que não confere
é o contrário do que o requisito 6 ensina. A solução de referência passou a
fazer o mesmo — solução que pula o meio prova o fim e não prova o caminho.

Quem achou foi a trava que **clica**. É a diferença que `exploradorValidator`
já documentou: trava de motor não é trava de tela.

**Dois documentos com o mesmo nome: o segundo apaga o primeiro, calado.**
`comPdf` casa por nome, então a digitalização do módulo 4 substituía a foto que
o dossiê do módulo 7 já tinha — a pessoa punha o quinto documento na pasta e
continuava com quatro, sem nada na tela dizendo que alguma coisa sumiu. As duas
são fotos do mesmo celular, e agora têm a data de cada uma no nome:
`IMG_20260719_101204` para a lista de presença, `IMG_20260702_143512` para o
recibo.

**No celular o diálogo sobe, e a regra vem depois da que o centra.** A cápsula
de tarefas mora no canto de baixo: centrado, o diálogo mais alto — o de
Imprimir — terminava a **19px** do aviso de tela pequena. Dezenove pixels não
são uma decisão. É o conserto que a CC-ES001 já fez no diálogo do sistema, e a
ordem importa: as duas regras têm a mesma especificidade, e escrita antes a que
sobe não valeria nada, sem nada estourar. A trava lê a folha e confere a
**ordem**, e não só a existência.

**E a crase dentro de comentário de template de CSS fechou a string pela
quarta vez.** Um nome de arquivo entre crases num comentário de
`CSS_DO_LABORATORIO` virou erro de sintaxe, e o servidor de desenvolvimento
continuou servindo o módulo antigo — a tela parecia certa e a medida que se
fazia nela era de um arquivo que não existia mais. Está escrito acima e
continua valendo: rode o `tsc` **antes** de medir qualquer coisa no navegador.

**A classe da insígnia de vereda nunca era conferida, e este documento
afirmava que era.** Está escrito acima, na migration da CC-ES003 e na da
CC-ES002: "escrever outra classe na migration não estouraria nada — a tela lê
a do banco, e `insignias.test.ts` compara as duas". Ela não comparava. A trava
filtra por `INSIGNIAS`, e a insígnia de vereda **não está lá**: ela nasce da
estante, de `classeDaVereda` e do ícone `route`. O filtro passava por cima
dela em silêncio.

O efeito é o de sempre: qualquer classe escrita numa migration de vereda
passava, e a estante mostraria um degrau que a plataforma não calculou. Achou-se
mutando `excursionista` para `pioneiro` na migration da CC-ES004 — nenhum teste
caiu. E o sintoma de que alguma coisa estava errada estava à vista havia meses:
`classeDaVereda` é exportada de `insignias.ts` e **não é usada lá dentro**.

A comparação nova sai da **estante**, e não do catálogo, porque é a estante
que a tela desenha — e ela cobre de uma vez as três origens de insígnia:
degrau de escada, trilha e vereda. Família nova entra sozinha. Com a guarda
contra o vazio de sempre, que aqui é um piso de cinquenta: uma estante que
esvaziasse, ou um filtro que tirasse tudo, deixaria a trava verde por não ter
conferido nada.

**A janela do correio saiu antes da cópia, e a da AP034 não é uma janela.**
A CC-ES005 precisa de uma segunda caixa de correio — o requisito 5 manda
analisar três mensagens fraudulentas —, então `correio.tsx` saiu de
`CorreioLab.tsx` pelo motivo escrito em `word.tsx`, `excel.tsx`, `explorer.tsx`
e `leitorDePdf.tsx`: extrair **antes** de a cópia existir.

O laboratório de correio da AP034 ficou de fora por um tempo, como cartão da
plataforma que não imitava programa nenhum. Depois entrou: ver logo abaixo.

**Os quatro correios são uma caixa de entrada só, e ela é um correio de
verdade.** A janela tinha as peças e não tinha memória: a mensagem aberta
continuava igual à que ninguém abriu, não havia barra em cima da lista, não
havia como escolher várias, a estrela só avisava que não fazia parte do
exercício, e o MailLab da AP034 nem janela era — eram três cartões da
plataforma. Quem saía dali não reconhecia o correio do clube. Nada disso
estourava: as lições fechavam, e o que faltava era o programa.

Hoje a AP034, a AP044, a CC-ES005 e a CC-ES007 abrem a mesma caixa, e ela tem
o que todo correio de navegador tem: a não lida em negrito e contada na
lateral, a caixinha de cima com o menu de critérios, a barra que troca pelos
comandos da escolha quando há escolha, a estrela e a pasta Com estrela, o
Spam, a data na ponta da linha (a hora, se foi hoje), as ações que aparecem
ao passar o ponteiro, a mensagem com o círculo de quem mandou, o "para mim"
que abre os detalhes do envio, as setas para a vizinha com "2 de 5", os
anexos em cartão, Responder e Encaminhar embaixo, a janelinha que minimiza e
maximiza, o aviso com Desfazer e os atalhos de uma letra.

São três arquivos, e cada um tem um papel. `correio.tsx` desenha as peças e
só exporta componentes. `caixaDoCorreio.ts` guarda as regras puras e a
memória de cada mensagem — lida, estrela, escolhida, pasta. `caixaDeEntrada.tsx`
liga as duas: o que abrir faz com a lida, o que a caixinha escolhe, para onde
o `j` leva, o que volta com o Desfazer. São quarenta decisões pequenas, e
quatro laboratórios tomando cada uma do seu jeito dariam quatro correios. O
gancho do teclado e o do aviso moram em `comportamentoDoCorreio.ts`.

O laboratório entrega as mensagens já com a pasta em que estão, porque é o
exercício que sabe onde ela está: a AP044 guarda o arquivamento, a CC-ES007
guarda a pasta e a lida no contexto, a CC-ES005 e a AP034 guardam na memória
do correio. E `aoMover` é a única porta por onde uma mensagem muda de pasta,
que é por onde o laboratório decide as consequências. Quatro decisões erram
calado se invertidas:

- **a lida pode vir de fora** (`controle`): na CC-ES007 ela é do contexto, e
  arquivar a marca. Uma segunda cópia na memória do correio divergiria no
  primeiro clique;
- **nos dois laboratórios de golpe, denunciar spam é dar o veredito.** O
  "É golpe" do painel e o botão da barra levam a mensagem ao Spam; o "É
  verdadeira" a tira de lá. A pasta e o veredito discordando seria a pior
  lição possível sobre o que o Spam é. E o Desfazer devolve os dois juntos;
- **abrir não é ler, para a tarefa.** O MailLab registra a abertura à parte
  da marca de lida: marcar como não lida de novo, que é gesto de todo dia, não
  pode desfazer o "leu as cinco";
- **os atalhos nunca valem dentro de campo de texto**: o `e` de quem escreve
  "enviei" arquivaria a mensagem aberta.

Enviar continua sem Desfazer, de propósito: a lição da AP044 é que o que sai
não volta. Arquivar a mensagem aberta volta sozinho à lista, como no correio
de verdade. E o aviso fica no meio, embaixo, e não no canto esquerdo onde o
correio o põe: ali mora a cápsula de volta da moldura, numa camada acima, que
o cobriria inteiro.

Um tropeço do caminho: o MailLab nasceu com classes `ml-`, e esse é também o
prefixo do `ml-auto` do Tailwind. `classesDoPrograma.test.ts` passou a ler
`ml-` como prefixo de programa e acusou dez telas que usam `ml-auto`. É o caso
do `pl-` da planilha, e o MailLab trocou para `cm-`.

**A mensagem mostra o endereço inteiro, e é premissa da lição seguinte.** O
primeiro indício de uma mensagem fraudulenta é o domínio de quem a mandou —
"Banco do Brasil" escrevendo de `bancodobrasil-verificacao.com`. Um correio
que mostrasse só o nome de exibição apagaria esse indício da tela, e o
requisito 5 passaria a pedir que se apontasse o que não está à vista.
`correio.test.tsx` cobra.

**E a lateral deita no celular, que é comportamento novo.** Ela era uma coluna
de 190px ao lado da lista, e no celular isso deixava a mensagem sem largura
nenhuma — ler a mensagem é justamente o que a lição seguinte pede. Vira uma
fileira de 50px no alto, com as quatro pastas no lugar: reduzir a tela nunca
reduz o que dá para fazer nela. A trava confere que a regra não esconde pasta
nenhuma, e não só que ela existe.

**A CC-ES005 é a primeira vereda com três programas, e por isso o `tipo` é um
só.** Cofre de senhas, página de configurações da conta e correio. Um `tipo`
por programa daria três variantes quase iguais em `veredas.ts`, e o que muda
entre elas não é o que a lição **é** — é em qual janela ela abre, e isso já
está escrito em `LICOES_DA_CC_ES005`. Então o campo é `licao`, e é ele que diz
as duas coisas: de que estado se parte e qual programa abre. O componente
despacha por `switch` exaustivo com `never` no `default`.

O registro mora **fora do teste**, como o de planilha e o de PDF: quem o lê é
a tela, que monta a lição, **e** a trava, que confere que nenhuma meta abre
verde. Escrito só na trava, a tela repetiria a escolha e as duas divergiriam
na primeira lição nova, com a trava continuando verde conferindo uma lição
que a tela não abre.

**Reutilizar senha não é "quatro vezes pior".** O requisito 3 manda comparar
repetir a senha com usar uma senha curta num serviço só, e a assimetria é a
lição inteira: a curta depende de alguém escolher **você**; a repetida depende
de alguém escolher **qualquer um** dos serviços em que ela está. `cairiamJunto`
responde a metade que nenhuma entrada do cofre mostra sozinha — quem vazou foi
um serviço, e quem cai são todos os que repetem aquela senha, nenhum deles
atacado e nenhum deles com defeito.

E senha de lista é frágil por mais classes que tenha, antes de qualquer conta:
`Senha@123` tem as quatro, doze caracteres, e passa em qualquer cadastro.
Ninguém a adivinha — alguém a tenta. No resto quem manda é o comprimento, e
não a classe.

**De quem é a conta se declara, e não se adivinha pelo endereço.** Adivinhar
exigiria uma lista de nomes de gente, e erraria nos dois sentidos:
`tesouraria.pioneiros` parece nome de pessoa e é do clube. É a mesma decisão
da `tabela` declarada na planilha.

E as duas contas do requisito 7 **não se substituem**, que é o par inteiro:
conta no nome de uma pessoa que duas pessoas abrem continua morrendo com o
endereço dela, porque é para lá que vai a recuperação; conta do clube que só
uma pessoa abre continua se perdendo no dia em que essa pessoa some. Corrigir
uma e declarar o cofre resolvido é o que o par existe para não deixar
acontecer, e há trava para cada sentido.

**Tirar o acesso de quem saiu não apaga a senha da memória dela.** É a meta
silenciosa do módulo 8, e a mais fácil de escrever errado: o cofre passa a
dizer que a pessoa não tem acesso, ela continua entrando em tudo, e as duas
telas concordam. Saber **quais** senhas ela chegou a usar exige o cofre de
quando a lição abriu — é a mesma razão de a CC-ES001 carregar o disco de agora
e o de quando abriu.

**Ligar as duas etapas é um clique; ficar com a conta não é.** `ativa` e
`codigosGuardados` são campos separados de propósito. O serviço mostra os
códigos de reserva uma vez, fechar a caixa sem baixá-los é um clique, a tela
continua escrita "ativada", e a conta se perde no dia em que o telefone se
perder. É "zero link não é zero link quebrado" aplicado à caixa de duas etapas,
e a caixa **fecha sem guardar** de propósito: uma que só fechasse depois de
baixar apagaria o gesto que a lição existe para mostrar.

Os três métodos existem porque um programa tem todos os comandos, e cada um
traz **o que ele não cobre** escrito ao lado. Um método sem esse lado seria a
plataforma recomendando dentro do programa imitado, e a escolha do requisito
4.2 deixaria de ser da pessoa.

**O que se lê de um aplicativo autorizado é o último uso, e não um `emUso`.**
Um campo booleano seria a resposta impressa na tela: o desbravador leria "em
uso" e revogaria o resto sem ter olhado nada, que é o contrário de *revisar*.
E revogar todos é mais rápido e quebra a inscrição do acampamento, que passa
pelo aplicativo dos formulários — quem o desligou não vai desconfiar dele
quando as inscrições pararem de chegar.

**Meta de preservação abre verde, e por isso vira condição.** "Sem tirar o que
o clube usa" e "sem sumir da busca" são verdadeiras no segundo zero, e como
item próprio da lista ensinariam a não ler a lista. `metasDaCcEs005.test.ts`
reprovou as duas na primeira execução. Elas viajam como conjunção de cada meta
que revoga ou que fecha — a decisão de "sem alterar uma palavra do texto" na
CC-ES002 —, e aí "Deixar tudo privado" deixa as **duas** metas de privacidade
vermelhas, e não uma terceira que a pessoa leria como detalhe à parte.

**Consulta de vazamento que não acha nada não é atestado.** Ela responde sobre
as listas públicas que consultou, e o programa diz isso em vez de escrever
"você está seguro" — é o erro mais fácil de ensinar aqui. O que dá para onde ir
ao requisito 4.4 é `vazamentosQueAindaValem`: vazamento de 2022 cuja senha já
foi trocada é história, vazamento de abril cuja senha nunca mudou é a conta
aberta agora. A comparação é de mês, e as duas datas são `AAAA-MM` porque dia
e hora seriam precisão que a lista pública não tem.

**A ordem do requisito 6 custa, e a simulação deixa isso acontecer.** Encerrar
as sessões antes de trocar a senha põe para fora alguém que **ainda sabe a
senha**: ele volta no minuto seguinte, e o que se perdeu foi o celular de quem
trabalha no clube. Uma simulação que o mantivesse fora depois de um clique
ensinaria que a ordem dá na mesma, que é o que o requisito existe para
desmentir.

E `portasAbertas` nomeia as três que a senha nova **não** fecha — a recuperação
que ele trocou para o endereço dele, o crachá de aplicativo que é separado da
senha, e a regra de encaminhamento, que nem precisa que ele volte: a conta
manda tudo sozinha, todo dia, e a caixa de entrada continua exatamente igual.
Cada uma sobrevive ao fechamento das outras, e isso é testado nas três
direções.

**Os indícios de uma mensagem se comparam por conjunto igual, e não por
conjunto que contém.** Exigir só que os verdadeiros estejam marcados deixaria
"marque todos os sete em todas" passar com louvor. E há **mensagem verdadeira**
na caixa, pela mesma razão do Aceitar Todas: sem ela, "denuncie tudo" é a
resposta certa, e o que a lição ensina é desconfiar de toda mensagem — que é
inútil, porque ninguém vive assim e todo mundo volta a clicar em tudo na semana
seguinte.

As duas verdadeiras derrubam as duas regras erradas que alguém aprenderia
depressa: a da secretária **tem prazo** e não é golpe, porque o indício é a
ameaça junto do prazo; a do provedor **tem link** e não é golpe, porque o
indício é o link cujo texto discorda do destino. E o destino de verdade aparece
na barra de baixo ao apontar, como no navegador — escrevê-lo ao lado do link
poria na nossa tela a resposta que o programa imitado já dá na dele.

**Toda mensagem pede um veredito, e são dois botões e não um que alterna.** A
trava que clica achou isto: sem um gesto para "li e é verdadeira", a mensagem
honesta ficava sem análise nenhuma, e não ter opinião era indistinguível de
nunca ter aberto a mensagem — quem fizesse exatamente o que a lição pede não
conseguia fechá-la.

**O gerador entregava a mesma senha duas vezes.** Ele sorteava ao montar e
guardava o valor, então usar a senha gerada em duas contas punha a **mesma**
senha nas duas: o cofre da plataforma cometendo exatamente a reutilização que
a lição existe para desfazer, com o medidor dizendo "forte" nas duas. Um
gerenciador de verdade sorteia outra assim que a anterior é usada.

**A regra do botão desligado vem depois da do principal, e não antes.** Mesma
especificidade, então escrita primeiro ela perde: o botão principal desligado
saía azul e branco, com cara de clicável, e clicar não fazia nada — que é o que
ensina a desconfiar do programa. Estava nas **duas** janelas novas. É a mesma
ordem que o diálogo do celular precisou na CC-ES001 e na CC-ES004, e errá-la
não estoura nada; a trava lê a **ordem** na folha, e uma segunda cobra que o
desligado troque o fundo, porque um retângulo azul continua parecendo botão por
mais clara que fique a palavra dentro dele.

**E a crase dentro de comentário de template de CSS fechou a string pela
quinta vez**, no primeiro arquivo escrito no dia. Está escrito acima, aconteceu
de novo, e o `tsc` pegou — como sempre pega.

**A alternativa certa era a mais comprida em 79% das questões.** Não foi
descuido pontual: é um hábito de escrita, o de pôr o porquê dentro da
alternativa certa enquanto as erradas ficam secas. Quem nunca estudou passaria
escolhendo a mais longa, que é exatamente a estratégia que
`qualidade.test.ts` existe para reprovar — e ele reprovou. O porquê já tem
lugar próprio, o campo `explanation`, e a certa voltou a ser uma afirmação
curta: 79% viraram 4,7%.

**A CC-ES006 é um programa em duas telas, e por isso o `tipo` é um só.** A
lista de arquivos da nuvem e o editor de documento são duas telas do mesmo
serviço, como a tela inicial e o documento são duas telas do leitor de PDF — e
quase toda lição começa numa e termina na outra. Dois tipos diriam que são
dois programas, e a lição teria de escolher entre eles. O campo é `licao`,
como na CC-ES005, e um `Record` sobre a união faz a décima não compilar até
alguém dizer de que estado ela parte e que arquivo ela abre.

**O documento não nasce aqui.** É o `Doc` da CC-ES002, com os trechos, as
marcas de revisão por autor e os comentários com resposta e resolução — e o
papel continua sendo desenhado por `FolhaDoWord`. Não é economia: é a razão de
o requisito 1 pedir aquela vereda antes desta. O modo de sugestão do editor de
navegador **é** a marca de revisão do Word vista de outro ângulo, e os
comentários são os mesmos comentários. O que muda entre os dois programas é a
**casca**: o Word tem barra de título, faixa e guias; o editor de navegador
tem o nome do arquivo em cima, um menu de palavras e as bolhas de quem está
junto.

**E a folha passou a aceitar digitação, em `word.tsx`.** Os laboratórios da
CC-ES002 formatam, e nunca escrevem; esta vereda escreve. `aoEscreverNoParagrafo`
entra pela presença do setter, então aqueles quatro laboratórios não mudam —
e entra **na janela compartilhada**, e não numa segunda folha ao lado, pela
razão de `word.tsx` existir. Só parágrafo simples a aceita: digitar por cima
de um campo apagaria a diferença entre o número calculado e o digitado, e por
cima de uma marca de revisão desfaria calado a proposta de outra pessoa.

**A primeira vereda a abrir com duas exigências.** CC-ES002 e CC-ES005, e está
escrito no requisito 1. A lista já existia — as de escritório anunciadas
declaram duas e até três —, e esta é a primeira em que ela vale para alguém:
guardar só a primeira abriria a vereda para quem não fez a outra, e
`veredasQueFaltamAntes` nomeia as duas em vez de mandar a pessoa concluir uma
e voltar para descobrir que falta outra.

**A permissão da pasta alcança o que está dentro, e vence a do arquivo.**
`papelDe` toma o mais permissivo entre o que o arquivo dá e o que cada pasta
acima dele dá. O efeito é o que ninguém espera: pôr um arquivo restrito dentro
de uma pasta compartilhada com o clube **não o restringe** — ele continua com
o "só você" escrito na caixa dele, e todo mundo o abre. É a ficha médica das
crianças, e o conserto é **mover**: tirar o nome de cada pessoa da caixa do
arquivo não tira nada, porque não há nome nenhum lá.

**E a janela não pode contar isso.** A lista nunca escreve o papel de ninguém,
nem como texto para leitor de tela — resolveria o requisito 5 numa palavra, e
só para uma parte das pessoas. O selo "Compartilhado" lê o acesso **próprio**,
e não o efetivo: lido do efetivo, ele marcaria a ficha médica e diria em uma
sílaba o que a lição manda descobrir. E quem herda pela pasta aparece
**recolhido**, como a nuvem de verdade faz — expandido poria a resposta na
nossa tela, escondido faria o programa mentir. Recolhido, ninguém abre, que é
por que o arquivo fica aberto sem ninguém saber.

**Dar permissão de editar não é dar a conta.** O arquivo mora na conta do
dono, e some com ela — por mais gente que tenha acesso. Transferir a
propriedade é gesto separado, e mora **dentro** do seletor de papel, que é
onde a nuvem o esconde: é por isso que o requisito 4.6 existe como
demonstração. E transferir não é perder: quem entrega continua editor, senão
ninguém transferiria nunca e o clube ficaria com tudo na conta de uma pessoa.

**Restaurar uma versão não apaga as mais novas: acrescenta uma.** É a metade
do requisito 4.5 que decide se alguém usa o recurso — quem acha que restaurar
destrói o que veio depois nunca restaura, e refaz o trabalho à mão. O painel
**escreve** isso, e um painel sem essa linha funciona perfeitamente e ensina o
medo. E o histórico nomeia quem **escreveu**, nunca quem leu: um histórico que
contasse leitura deixaria "produzimos juntos" verdadeiro para quem só abriu, e
para quem colou o texto das outras duas.

**O conflito é do arquivo sincronizado, e a cópia vai para a lixeira.** No
navegador não há conflito: as duas edições entram e nada precisa ser
resolvido. O conflito nasce na pasta que sincroniza com o computador, quando a
internet de alguém volta — e a nuvem guarda as duas, com a segunda virando um
arquivo ao lado. O trabalho não se perde por ser sobrescrito: se perde por
ficar num arquivo que ninguém abre, na mesma pasta, com nome quase igual.

Resolver pede as duas metades, e a cópia vai para a **lixeira** em vez de
deixar de existir. Apagá-la de verdade deixaria a nuvem igualzinha à de quem
nunca teve conflito nenhum, e aí "não há cópia em conflito na pasta" seria
verdade no segundo zero: a meta abriria verde.

**A meta que apagava a própria prova.** "Provocar o conflito" lia
`copiasEmConflito`, e a meta duas linhas abaixo manda tirar a cópia da pasta —
quem fizesse tudo certo via a primeira tarefa ficar vermelha de novo no fim,
com uma lista que nunca fecha. É o defeito que a CC-ES004 teve na lição de
assinar, e desta vez a trava o achou antes de alguém clicar. "Propor em modo
de Sugestão" tinha a mesma forma, e lê a descoberta — que não sai de graça: ela
só é gravada quando o que se digita vira marca em vez de virar texto.

**As metas de preservação são condição, e não item da lista.** O link deixado
restrito, a pasta do clube deixada compartilhada, nenhuma cópia solta na mão
do Ronaldo — as três são verdadeiras antes de alguém fazer qualquer coisa, e
como item ensinariam a não ler a lista. Cada uma viaja conjugada com a meta que
de fato pede um gesto, de modo que o caminho rápido e errado deixa **aquela**
meta vermelha.

**Enter leva o cursor junto.** `paragrafoDepoisDe` devolve o id do parágrafo
novo, e o editor o seleciona. Sem isso aparece uma linha em branco e o que se
digita continua entrando na linha de cima: a tecla parece quebrada e nada
estoura. Foi a trava que clica quem achou, junto com "Mover para a lixeira"
travado por propriedade — a cópia em conflito é do dono do **original**, e não
de quem a provocou, então o único gesto que o requisito 6 pede vinha
desligado.

**E as outras pessoas escrevem depois da sua primeira edição, e não num
relógio.** Um temporizador faria a lição depender de esperar, e uma trava que
clica nunca saberia quanto. Além disso, o que o requisito 4.2 manda ver é que
as duas edições entram sem uma esperar a outra — o que só se vê quando a sua
já está lá. Cada consequência acontece uma vez: uma linha da Marta por tecla
seria um documento que ninguém lê.

**O contador de folhas media 2,64:1, desde a CC-ES002.** `#A19F9D` é o cinza
do Word, e ele funciona lá porque a interface inteira daquele programa é
clara; aqui ele pousa numa mesa mais escura, a 9px, e é a única legenda que a
folha tem. Hoje é `#706E6C`, a 5,08:1. E as bolhas de presença desenhavam
"Você" duas vezes, porque você costuma estar na lista de acesso **e** ser quem
abriu — duas bolhas iguais dizem que há duas pessoas com o seu nome dentro do
documento, numa lição cujo assunto é quem está ali.

**A correta mais comprida se mede na vereda, e não no corpus.** A trava de
`qualidade.test.ts` soma todas as lições de todas as trilhas e veredas, e
sessenta e uma questões novas se diluem em mil e quinhentas: a CC-ES006 abriu
com 18% das questões entregando a resposta pelo tamanho — a pior com sessenta
e quatro caracteres de vantagem — e a trava passou. Ela está certa sobre o
corpus e não diz nada sobre o arquivo novo. Medir o arquivo sozinho, antes de
abrir, é o que pega isso; 18% viraram 8,2%.

E medir à mão, quando alguém lembra, é o que esta casa converte em trava:
`qualidade.test.ts` passou a medir **cada vereda sozinha**, com a lista saindo
de `veredasComConteudo()`. A conta é a da **vantagem visível** — a correta ser
mais de doze caracteres mais longa que todas as outras —, e não a de "é a mais
comprida": ganhar por um caractere é ruído de redação, e num arquivo de
quarenta questões o ruído sozinho põe metade delas do lado da correta sem que
ninguém consiga ver isso de relance.

Ela reprovou **uma** vereda na primeira execução, e reprovou com razão: a
CC-ES004 estava em 43%, com dezoito questões em que a correta se lia de longe —
a pior com sessenta e três caracteres de vantagem. As outras treze passaram, a
pior delas em 21%. O conserto é sempre o mesmo: a correta volta a ser uma
afirmação curta e o porquê vai para o `explanation`, que é o lugar dele.

**A CC-ES007 mede a decisão, e a AP044 media o gesto.** A trilha já tem um
laboratório de correio, e ele cobra pôr a lista grande no Cco, anexar,
assinar, arquivar. Os requisitos 3 e 4.2 desta vereda pedem outra coisa, com
todas as letras: "explicar quando se deve usar", "justificando a escolha".

A diferença aparece em cada peça. O Cco tem um lado em que ele é a escolha
**errada** — os quatro da direção precisam responder uns aos outros, e
esconder qualquer um deles tira dele a conversa; quem responde a todos de
dentro do Cco entrega que estava ali. E a conta não é "o campo está
preenchido": é quantos endereços cada quem-recebe consegue ler. Uma família no
Cco e cinquenta e uma no Para tem o campo cheio e entregou tudo.

**Lista de distribuição não é privacidade, e as duas se confundem porque as
duas encurtam a digitação.** A lista é um apelido: na entrega ela abre nos
endereços de todo mundo, e quem acha que mandou "para a lista" acha que não
mostrou nada.

**E ela envelhece em dois sentidos.** O Daniel saiu em fevereiro e continua
nela; a Helena entrou em março e não está. Esquecer de tirar manda a conversa
interna da unidade para quem não está mais nela; esquecer de pôr deixa alguém
de fora de tudo. Nenhum dos dois volta com erro, e uma lista errada de um jeito
só deixaria metade do requisito 4.4 sem o que exercitar.

**O assunto e o pedido são duas contas cada, e o prazo mora na frase do
pedido.** "Reunião do ônibus" nomeia a matéria e continua sendo o assunto que
um clube semanal não distingue; "Confirmação para quarta" não é vago e não diz
do que trata. É o molde e a data da CC-ES001, duas vezes.

E medir o prazo no corpo inteiro engana: quase toda mensagem de clube cita uma
data — a do acampamento, a da reunião —, então "a saída é dia 3 de julho"
passaria por prazo numa mensagem que não pede nada a ninguém. `pedidoComPrazo`
procura as duas coisas na **mesma frase**. As duas contas soltas continuam
existindo porque elas nomeiam erros diferentes, e é isso que a lição ensina.

**Arquivar e excluir só se separam pela busca.** Ela lê o arquivado e não lê a
lixeira, como em todo provedor. Sem essa assimetria as duas são a mesma coisa
com dois nomes — e é por acreditar que tirar da entrada é perder que alguém
passa três anos com quatro mil mensagens nela. E o que decide o que fica na
entrada não é um campo `pedeAcao` na mensagem: isso seria a resposta impressa
na tela, que é a decisão do `emUso` que a CC-ES005 recusou. Quem sabe é a
meta, e `metasDaCcEs007.test.ts` cobra que as duas listas juntas cubram a caixa
inteira — mensagem nova sem classificação reprova ali, como em
`ofensiva.test.ts`.

**A resposta automática tem três guardas, e duas ninguém liga.** Sem `ate` ela
responde em março que você está de férias. Com `soParaContatos` desligado ela
responde a quem atirou no escuro — e responder confirma que o endereço existe
e que tem gente lendo, que é o que quem atirou queria saber. E
`dizComQuemFalar` é a metade que a torna útil: sem ela, a resposta informa que
não vai haver resposta e nada mais.

É o requisito 4.5 encostando na CC-ES005, que é a vereda exigida aqui: a
resposta de ausência é a única mensagem que se escreve para **quem quer que
escreva**, e dizer que a família inteira está viajando de 10 a 25 é dizer isso
a todo mundo.

**O fuso se diz pelo nome, e o que o torna concreto é Rio Branco ser do mesmo
país.** Ninguém desconfia do fuso quando a reunião é com gente do Brasil.
Combinar 15h com quem está lá e criar o evento no fuso de Brasília o põe às
13h — na agenda dele, sem erro nenhum, com os dois convites certos e as duas
agendas concordando. A conta sai do `Intl` com o nome IANA, e `instanteDe`
corrige duas vezes: a segunda passada é para a virada do horário de verão,
onde o deslocamento do palpite e o do instante de verdade são diferentes.

**E escrever "15h, horário do Acre" na descrição não põe nada no campo.** A
descrição fica certa, o campo fica errado, e quem lê confia no calendário — que
é o que o calendário existe para ser. É o "Figura 1" digitado da CC-ES002, com
outro assunto.

**"Aguardando" cobre duas situações e uma delas nunca muda.** Um convite
mandado para um endereço errado espera para sempre, e na tela isso é
exatamente o que se vê de quem recebeu e não decidiu. É por isso que o
requisito 5.2 diz *acompanhar as confirmações* e não *enviar os convites*, e
por isso `trocarConvidado` põe o endereço novo como **aguardando**: quem acabou
de receber ainda não respondeu.

**Cancelar um sábado e cancelar o ano são dois itens da mesma caixa em letra
miúda.** "Todos os eventos" apaga a série e não pergunta de novo, e o que sumiu
sumiu da agenda de todo mundo ao mesmo tempo. "Este e os seguintes" não pode
reescrever o passado: mudar o horário a partir de agosto não toca em junho.

E série sem fim declarado é infinita de verdade — é o que o calendário oferece
por padrão, e é o que põe a reunião de sábado do clube em 2075.

**Os quatro níveis de calendário não são quatro graus de confiança.**
`livre-ocupado` é para quem precisa marcar hora com você e não tem nada que ver
com o que você faz; `gerenciar` é o único que se propaga. Cada um traz escrito
o que **não** deixa fazer, como os métodos de duas etapas da CC-ES005 — sem
esse lado, a fileira é quatro palavras parecidas e a escolha vira "clicar na
primeira".

O atalho errado é dar "fazer alterações" a todo mundo: resolve a reclamação de
que ninguém consegue marcar nada e põe o acampamento ao alcance de trinta
pessoas. Ninguém apaga de propósito — apaga arrastando.

**E o calendário público leva a descrição de cada evento junto**, para qualquer
pessoa e para os buscadores. A descrição é onde se escreve o telefone de quem
abre o salão.

**A grade de disponibilidade responde sobre as agendas que ela conseguiu
consultar.** Quem não compartilhou aparece **sem informação** — hachurado, e
nunca branco: livre e desconhecido cabem no mesmo espaço em branco, e é aí que
o requisito 5.5 acontece. Tratar "sem acesso" como ocupado esvaziaria a grade e
ensinaria que não dá para marcar nada; devolver "livre" seria o programa
afirmando o que não tem como saber. O rótulo lido em voz alta diz a mesma
coisa: um que dissesse "livre" resolveria o requisito numa palavra, e
resolveria errado, e só para uma parte das pessoas.

A primeira janela que a grade oferece é justamente a que o Tio Márcio não pode,
para a lição não ser "clique no primeiro buraco". E ele trabalha até as
**quatro**, e não até as seis, para que as duas contas da meta tenham caso: com
o corte às dezoito, nenhum horário servia a ele e atropelava alguém visível ao
mesmo tempo, e a conta de atropelar seria código que nenhum teste exercita.

**Conduzir uma reunião quer dizer que as três coisas que dão errado podem dar
errado.** A fala carrega o estado do microfone do instante em que saiu, então
abri-lo depois não faz ninguém ouvir o que já foi dito — uma simulação que
bloqueasse a tentativa ensinaria que o programa avisa a tempo, que é o
contrário do que acontece. A tela inteira entrega a notificação que chega por
cima; a janela continua mostrando a janela depois que você foi olhar outra
coisa. E só a guia leva som, e só com a caixa marcada: pela janela do navegador
o vídeo chega mudo.

A mensagem que chega no meio da reunião é da tesouraria, sobre dinheiro de uma
família, e é de propósito **não** constrangedora: uma inventada para ser
vexatória ensinaria a rir, esta ensina que a tela inteira entrega o que estiver
lá.

**Duas metas que leem o estado de agora se excluem.** "Mostrou a planilha" e
"mostrou o vídeo" liam o que a sala está vendo, e só uma apresentação acontece
por vez: quem fizesse as duas ficava com uma lista que nunca fecha. É o defeito
da lição de assinar da CC-ES004, e desta vez apareceu escrevendo, e não
clicando. As duas contas são históricas, sobre `apresentacoes`.

E a escolha da tela inteira **fica no registro**: o que vazou vazou, do jeito
que uma mensagem enviada não volta. A meta não trava por causa dela — travar
deixaria a lição impossível de fechar —, ela mede a escolha: mostrar a planilha
pela tela inteira não fecha aquela tarefa nunca.

**A sala não guarda descobertas.** O que a pessoa viu é dela, e quem guarda é o
contexto da lição, que é o mesmo para os três programas. Um segundo campo em
`Reuniao` era segunda fonte para a mesma coisa, e as duas divergiram
imediatamente — a solução de referência anotava de um lado e a meta lia do
outro.

**O contexto da CC-ES007 é um só para três programas, e é o contrário da
CC-ES005.** Lá cada programa tinha o seu. Aqui a caixa, a agenda e a sala
viajam juntas porque o clube é um e as lições se atravessam: a reunião se
agenda no calendário, e quem não respondeu ao convite se cobra por mensagem.
Três contextos separados obrigariam cada lição a escolher um programa e ficar
nele, que não é como um clube trabalha.

E os gestos que atravessam moram onde o programa de verdade os põe: o
calendário escreve aos convidados, porque todo calendário tem esse envelope ao
lado da lista; a sala agenda no calendário, porque é o que o botão "Agendar" de
toda sala faz. Nenhum dos dois é a plataforma costurando dois programas.

**Meta que depende de um id que a tela nunca produz é impossível de fechar.**
`marcou-quando-todos-podem` exigia `id === 'conselheiros'`, e o calendário dá um
id novo a cada evento criado — como todo calendário. O motor fechava a lista e
a janela não. Ela procura pelo **dia** agora, que é a decisão que `regional` já
tinha tomado procurando pelo título. Quem achou foi a trava que clica: trava de
motor não é trava de tela.

**Dois botões com o mesmo nome, um atrás do diálogo, são ambíguos.** Escolher
"Este evento" e confirmar reabria a caixa em vez de confirmá-la, porque o
evento atrás dela também tem um botão "Excluir". Quem navega por teclado ou por
leitor de tela tem o mesmo problema, e o calendário de verdade confirma com OK.

**O cinza dos dias do mês vizinho media 2,53:1.** `#9AA0A6` é o cinza do
calendário de verdade, e num número de 12px que é a única coisa escrita na
célula ele some. E parece **certo**: dia de outro mês tem de sair apagado,
então ninguém estranha um apagado demais. É o contador de folhas da CC-ES002
outra vez, achado do mesmo jeito — no Chromium, porque o jsdom não calcula
contraste nenhum. Eles não são enfeite: é por eles que se lê que a semana
começa no dia 28 de junho.

**E a crase dentro de comentário de template de CSS fechou a string pela oitava
e pela nona vez**, as duas no mesmo dia, nos arquivos novos da CC-ES008 — e a
segunda custou como sempre custa: eu medi no navegador antes de rodar o `tsc`,
o servidor de desenvolvimento continuou servindo o módulo anterior, e a medida
era de um arquivo que não existia mais. Está escrito abaixo desde a quarta vez.

**E a crase dentro de comentário de template de CSS fechou a string pela sétima
vez** — e desta vez custou mais: eu medi no navegador **antes** de rodar o
`tsc`, então o servidor de desenvolvimento ainda servia o módulo anterior e a
medida era de um arquivo que não existia mais. Está escrito acima, e é
exatamente para isso: rode o `tsc` antes de medir qualquer coisa no navegador.

**A trava que mede o tamanho da alternativa certa precisa de um caso que só ela
reprove.** Duas mutações sobreviveram à primeira passada das metas, e nas duas
o que faltava era o caminho errado que distingue a conta: medir o vazamento por
"o Cco está preenchido" passava porque o meu caminho errado mandava com o Cco
vazio; e a conta de quem pode apagar o acampamento passava porque dar "fazer
alterações" a um conselheiro derruba também a conta dos conselheiros. Quem
recebe o acesso a mais tem de estar **fora** dos dois grupos que a meta já
confere.

**A CC-ES008 abre quatro telas, e a lição começa em uma delas.** Construtor de
formulários, planilha, editor de texto simples e a tela da plataforma do módulo
8. Onde a lição **começa** e onde ela **acaba** não são a mesma coisa: o módulo
6 parte da planilha, exporta o CSV e termina no editor, que é onde se vê o que
o arquivo de fato é. Por isso `LICOES_DA_CC_ES008` diz o programa de partida e
o componente guarda a tela de agora — um campo só diria que a lição acontece
num programa e ficaria mentindo na metade dela.

**Dois programas abertos querem dizer barra de tarefas.** É a regra do
laboratório de compactar da AP041, e só o módulo 6 a aciona: a planilha que
exporta e o editor que mostra o que saiu. Nas outras sete lições ela não
aparece, porque prometeria caminho para um programa que a lição não usa.

O editor é arquivo à parte — `blocoDeNotas.tsx` — pela razão do
`digitalizador.tsx`, e não porque uma cópia esteja a caminho: escrever um editor
de texto dentro do componente da lição faria daquele componente duas coisas. E
ele abre o arquivo **só de leitura**, por dois motivos que se somam: o CSV é o
retrato que saiu da planilha, e consertar dentro dele deixa os dois
discordando — é o PDF que congela, da CC-ES004 —; e num editor que aceitasse
digitação, digitar a aspa à mão fecharia a tarefa sem nada ter sido provocado.

**A fórmula passou a atravessar a aba, porque o requisito 3 manda.** Ele pede
a base numa aba e o total na outra, e `=SOMA(Respostas!E2:E17)` respondia
`#NOME?`: a lição pedia uma fórmula quebrada, e a tarefa ficava verde porque o
que ela confere é o texto. `Bruto` ganhou a aba — `(linha, coluna, aba?)` —,
`Ref` também, e a chave do cache junto; ausente, a aba continua sendo a de quem
escreveu, que é o que toda planilha de uma aba só sempre foi. O que separa
`Respostas!E2` de `SOMA(` é a exclamação, e é no tokenizador que se decide.

De lambuja apareceu a lição do módulo 5 inteira desenhada: a `SOMA` que
atravessa dá **38**, e o total digitado à mão ao lado dá **42**. Os dois
plausíveis, e a diferença são as duas diárias escritas com ponto.

**O relatório de tabela dinâmica recusa a digitação, e não a engole.** Ele é
desenhado por cima das células — está no modelo, como o filtro e a formatação
condicional, e por isso quem o pinta é a grade. Sem a guarda, digitar ali grava
por baixo: o texto entra na célula, o resumo continua desenhado em cima, e o
que foi escrito não aparece em lugar nenhum. `celulaProtegida` é opcional no
gancho, e só a CC-ES008 a passa; ela **avisa em vez de agir**, que é a decisão
do "selecione primeiro" do laboratório de Word.

**Três defeitos de layout que só o navegador mostra.** A área de trabalho era
`position: absolute` com inset zero, e inset mede o bloco de contenção — que
ali é a tela inteira, e não o miolo da moldura: o Excel passava **por baixo** do
painel de tarefas da plataforma, com a barra de tarefas atravessando a tela.
Depois de virar item de flex, ela precisou ser **coluna** e não fileira: numa
fileira o eixo principal é o horizontal, o item herda `min-width: auto` e se
recusa a encolher abaixo do conteúdo, e a grade larga empurrava a janela trinta
pixels para fora. E, sem barra de tarefas, a janela era filha de uma `div` sem
classe no meio do flex: ela parava vinte e quatro pixels antes do fim e as abas
das planilhas subiam para dentro da cápsula de tarefas — meio escondidas, numa
vereda cuja matéria é trocar de aba.

**O aviso de tela pequena mente numa tela que não imita programa.** Ele diz,
com todas as letras, que o laboratório imita um programa de computador e que no
celular os botões encolhem. O módulo 8 é uma lista de perguntas a classificar e
uma escolha a fazer: a frase é falsa, e ela manda a pessoa procurar um
computador para uma tela que funciona perfeitamente no telefone dela.
`imitaPrograma` é o que a moldura passou a perguntar, e é `true` por omissão —
laboratório que não imita nada continua sendo tela da plataforma, e tela da
plataforma não avisa nada sobre programa nenhum.

**A CC-ES009 abre duas telas, e a lição diz em qual ela começa.** A planilha é
o Excel de sempre — `excel.tsx` mais `useGradeDoExcel`, a base numa aba e os
cálculos na outra — e a outra é o **caderno da análise**, que é da plataforma.

Ele existe porque sete das dez lições terminam numa coisa que o Excel não tem
onde guardar: dizer em qual coluna a média descreve mal, julgar um valor de
ponta, escrever por que aquele gráfico responde àquela pergunta. Não há botão
de planilha nenhuma que faça isso, e desenhar um dentro da faixa seria pôr
coisa nossa dentro do programa imitado — o contrário do que a moldura existe
para fazer. É a razão pela qual o módulo 1 e os módulos 10 e 11 são tela da
plataforma inteira, como o módulo 8 da CC-ES008: laboratório que não imita nada
continua sendo tela da plataforma.

O caderno não é um sexto programa: é a folha ao lado da planilha, que é onde a
análise de verdade acontece. A travessia mora no painel de tarefas, onde as
coisas da plataforma já moram, e ela existe nos dois sentidos — quem escreve no
caderno cita números, e eles saem da aba Cálculos e não de memória. O módulo 2
não tem caderno, e por isso não oferece a travessia: um botão que abrisse uma
folha em branco prometeria trabalho que a lição não pede, que é a regra do
`aoBuscar` do Explorador aplicada à própria plataforma.

**A mudança do dado se vê num lugar só, e ele não é a célula.** A descoberta do
módulo 2 — ver a conta se refazer quando um dado muda — estava pendurada num
`aoConfirmar` da grade, que só enxerga a edição feita **dentro** da célula.
Quem escrevia pela barra de fórmulas, que é onde se escreve numa planilha,
passava por fora: a tarefa não fechava para ninguém, com o motor inteiramente
correto. Hoje a leitura está dentro do `mudar` do laboratório, por onde toda
mudança da planilha passa — e de lambuja ela cobre o Delete e o colar.

Quem achou foi a trava que clica, e é o defeito que ela existe para achar:
trava de motor não é trava de tela.

**Classificar a base não é mexer nela, e as duas contas são a mesma.** Duas
lições mandam ordenar a coluna e olhar as duas pontas, e ordenar leva a linha
inteira: nenhum registro muda, só a ordem deles. `assinaturaDaBase` compara as
linhas como **conjunto** por isso, e quem seguisse o passo a passo via duas
tarefas ficarem vermelhas por ter feito exatamente o que a lição pediu, sem
nada na tela explicando. Apagar uma linha, digitar por cima e limpar uma célula
continuam aparecendo, porque o conjunto muda nos três.

Ela é exportada, e é decisão: a meta pergunta "a base continua inteira?" e a
tela pergunta "o dado acabou de mudar?" — são a mesma leitura de dois lados, e
duas cópias divergiriam no primeiro ajuste com a divergência aparecendo como
tarefa que não fecha com a planilha certa na tela.

**O Ctrl+Z desfaz a planilha, e não o que a pessoa viu.** O gesto é da própria
lição: mexe-se num dado, olha-se a média andar, e devolve-se o dado ao que era.
Levando a descoberta junto, o passo final do passo a passo apagaria a única
coisa que a tarefa mede — a lista fechava e abria de novo no mesmo toque.

Gravar a descoberta fora do histórico não bastou, e é a parte que não se
adivinha: desfazer troca o presente **inteiro** pelo passado guardado, e o
passado é de antes de ela existir. As duas coisas são necessárias — fora do
histórico, para que um toque desfaça uma digitação só; e trazida adiante pelo
desfazer, porque descoberta é monotônica e o que se viu, viu-se.

**A caixa do gráfico abre com os eixos vazios.** O Excel nomeia a série pelo
cabeçalho da faixa e não escreve título de eixo nenhum — quem quer isso vai em
Elementos do Gráfico e digita. A primeira versão daqui trazia os cabeçalhos
prontos, o que entregava de graça a tarefa dos eixos, e ela existe justamente
porque gráfico sem eixo identificado não afirma nada. A pergunta da aba, essa,
a caixa repete: ela é o enunciado, e qual desenho a responde continua sendo
decisão de quem escolhe.

**A tabela dinâmica pousa ao lado do dado, e não em cima dele.**
`resumoConfere` não olha para `em`, então o relatório nascendo em A1 passava nas
travas — cobrindo o cabeçalho e as primeiras respostas da própria base que a
lição manda comparar com ele. A solução de referência o põe exatamente onde a
tela o põe: escrita de um jeito na trava e de outro na tela, é a divergência que
ninguém vê até alguém clicar.

**Os números que a teoria da CC-ES009 cita saem da base, e são conferidos.**
É a trava de `exemplosDePython.test.ts` e de `exemplosDePlanilha.test.ts` pela
terceira vez, e aqui a superfície é maior do que nas duas: esta vereda inteira
fala de números de uma base concreta. A média da idade aparece na teoria do
módulo 2, na do 3 e em três questões; a taxa do Falcão aparece na teoria do 6 e
em duas questões do 11. Mexer num inscrito muda todas, e nenhuma delas
reclamaria.

A divisão é a de `exemplosDePlanilha`: a **conta** se declara na trava e a
**afirmação** se lê da lição, então o número que o desbravador vê nunca é o que
o teste escreveu. O que ela não faz é varrer o texto atrás de números soltos —
isso seria máquina frágil que um dia para de achar o que procura e aprova tudo
calada. Cada afirmação é declarada, com piso na tabela e cobrança de que toda
entrada seja encontrada.

E há **duas** formas de número, de propósito. Onde ele é resultado que se
compara com a tela, a forma é a da plataforma — `mostrarNumero`, duas casas.
Onde ele só se lê na prosa, é a da prosa: a cerca de Tukey não aparece em
célula nenhuma, e cobrar "18,50" ali obrigaria a lição a escrever um zero que
ninguém escreve.

Ela achou três coisas na primeira execução, e a terceira não era de forma: a
questão sobre "quantos ficam **abaixo** da média" citava na explicação os
números de "quantos **chegam**" — 22 e 19 no lugar de 26 e 29 —, e a
alternativa certa dizia que os dois passam da metade, o que é verdade de um par
e falso do outro. Uma questão inteira em desacordo consigo mesma, com todos os
números plausíveis. Hoje as duas metades falam de "quantos chegam", que é a
conta que o laboratório de fato pede.

**Trilha nova não estende o laboratório da trilha anterior.** O requisito 7 da
AP044 pede nove coisas num editor de texto, e o caminho barato era acrescentar
nove tarefas ao laboratório de formatação da AP042. Seria mudar o que a trilha
anterior avalia como concluído: quem já entregou aquele documento veria tarefas
novas aparecerem num exercício que ele fechou. `EstilosTextoLab` é outro
laboratório, na **mesma janela** de `word.tsx` — o desbravador reencontra a
faixa que já conhece, com grupos novos onde eles de fato estão: Estilos em
Início, Colunas em Layout, Sumário e Nota de Rodapé em Referências, que é uma
guia que ele nunca teve motivo de abrir.

E o documento dele chega **escrito por inteiro**, o que é o contrário da regra
de sempre e é o ponto: título, três seções, oito itens, versículo. Na tela
parece um manual acabado, e é por isso que o painel abre com nove tarefas
vermelhas sem que se veja o que falta. O que falta aparece num clique — mandar
gerar o sumário, que sai vazio porque não há um único parágrafo marcado como
título.

**O sumário guarda o que leu, e é essa a metade da lição que ninguém conta.** No
Word ele não se refaz sozinho: trocar um título depois de gerar deixa o sumário
mostrando o texto velho, e nada na tela avisa. Se a tarefa apenas conferisse
"existe sumário", o desbravador entregaria um manual cujo sumário diz MANUAL DO
ACAMPAMENTO DE INVERNO em caixa alta — o título que ele consertou — e a
plataforma daria por bom. A trava confere que ele está em dia, e o botão
Atualizar Sumário existe porque é o que o alcança.

**Estilo de parágrafo e estilo de caractere não são a mesma coisa**, e não é
detalhe de implementação: é a razão de Ênfase não entrar no sumário e Título 2
entrar. Os dois moram lado a lado na mesma galeria, que é onde o Word os põe.
Realce entra pela mesma porta: ele pinta e não diz nada ao programa, então o
sumário não fica sabendo dele.

**Ninguém digita vinte e cinco fichas para provar que sabe montar um banco.**
O requisito 6 da AP044 pede uma agenda com nome, endereço, telefone e e-mail de
vinte e cinco pessoas, e digitar cem campos numa tela simulada ensina a digitar.
O que se mede é **montar**: declarar os campos, dizer o tipo de cada um, e então
pôr os dados lá dentro — e o jeito de verdade de pôr vinte e cinco pessoas num
banco é **importar**.

O assistente de importação é a teoria inteira virando gesto: ele pergunta,
coluna por coluna, a que campo ela corresponde. E ele **erra**, porque as
colunas do clube se chamam "Zap" e "Onde mora" — sem nome para casar, ele cai no
palpite por posição e troca duas. Assistente que chegasse certo seria uma tarefa
que abre resolvida; aceitar o palpite põe endereço no telefone e nada estoura,
que é exatamente o que a lição de teoria diz sobre o dado na coluna errada.

**Telefone parece número e é texto**, e escolher Número não estoura: a coluna
aceita, e o que se perde são os parênteses, o traço e o zero da frente. Aqui o
programa diz isso em vez de deixar acontecer calado — é a mesma decisão do
"selecione primeiro" do laboratório de Word. Por isso todo telefone da lista de
origem vem escrito `(61) 99999-0000`: sem parêntese e sem traço, a armadilha não
teria o que destruir, e `metasDaAp044.test.ts` cobra a forma.

**O tipo diz o que cabe; a regra de validação diz o que vale.** São tarefas
separadas porque são coisas separadas, e a teoria da CC-AP044 dizia que existia
um "tipo e-mail" — o que nem o Access nem o LibreOffice Base têm. Foi o
laboratório que expôs a divergência, e ela se corrige no lado da lição:
referência que diverge do que o laboratório mostra é pior do que referência
nenhuma. Uma ficha da lista tem e-mail sem arroba justamente para a regra ter o
que recusar; sem ela, escrever a regra seria um clique que não muda nada na
tela.

**O que não viaja dentro do arquivo não conta.** Inserir vídeo tem dois
caminhos que se parecem na hora de clicar: incorporar põe o arquivo dentro da
apresentação, vincular guarda só o endereço. Os dois se chamam "inserir", e a
diferença aparece longe de casa — no computador do clube, com o quadro preto e
ninguém entendendo por quê. Se a tarefa aceitasse os dois, o desbravador
entregaria uma apresentação que abre quebrada e a plataforma daria por boa.

A diferença é mostrada onde o PowerPoint de verdade a mostra: o vinculado
escreve o caminho do arquivo embaixo do quadro, que é o que o painel de
informações relata. Inventar um "prévia no pen drive" dentro do programa imitado
seria pôr coisa da plataforma dentro dele — o contrário do que a moldura existe
para fazer.

**Quatro gestos são quatro condições, e não um número de slides.** O item c) do
requisito 9 pede criar, duplicar, reorganizar e excluir. Contar slides deixaria
passar quem excluiu dois e criou dois: o total fecha e nada foi aprendido. Cada
gesto tem a marca dele — o vazio sumiu, o encerramento está no fim, existe cópia
de um slide que já existia, e existe um slide que ninguém tinha.

**E o PDF congela o que existir na hora**, como o sumário do Word guarda o que
leu. Exportar cedo e continuar mexendo é o que se faz sem pensar, e o PDF
entregue fica sem os slides que vieram depois, sem nada na tela dizendo isso.

**A janela do Excel saiu do laboratório e virou `excel.tsx`.** Ela morava
dentro de `PlanilhaLab.tsx`, e saiu no dia em que a AP044 precisou de um segundo
laboratório de planilha — antes de a cópia existir, e não depois. É a mesma
decisão de `word.tsx`, e pelo mesmo motivo escrito lá: duas cópias divergem no
primeiro ajuste, e a plataforma passa a mostrar dois "Excel" diferentes. O
`PlanilhaAvancadaLab.test.tsx` monta os dois laboratórios e compara a fileira de
guias, a barra de título, as abas do pé e a barra de status.

**Os dois números da planilha filtrada.** A tela mostra ao mesmo tempo a célula
do total, que é a `SOMA`, e a barra de status, que soma o que está à vista —
como o Excel de verdade faz. Com filtro aplicado eles **não batem**, e é aí que
a lição acontece: quem não sabe disso lê o número da célula e o manda para a
liderança. `SUBTOTAL` é a fórmula que respeita o filtro.

A tarefa exige as duas coisas — a fórmula trocada **e** um filtro aplicado.
Escrever `SUBTOTAL` numa planilha sem filtro é trocar uma coisa que não estava
errada, e a lição inteira é a diferença entre os dois números, que só existe com
linha escondida.

**E o tipo do gráfico sai da pergunta.** A pergunta aqui é de evolução — como a
inscrição cresceu mês a mês —, e só a linha responde. Pizza e colunas desenham
sem erro nenhum: se a tarefa aceitasse qualquer tipo, ela mediria ter clicado em
Inserir. O programa explica por que a escolha errada não responde, em vez de só
deixar a tarefa vermelha.

**Cco não é "o terceiro campo".** Uma mensagem com uma família no Cco e as
outras cinquenta e nove no Para tem o campo preenchido e vazou tudo. O que a
tarefa mede é o **vazamento não ter acontecido** — quantos endereços ficam
visíveis —, e não o Cco estar vazio ou não.

E enviar errado não é bloqueado: a prévia diz, antes do clique, quantos
endereços cada pessoa vai ver; depois do clique a mensagem está enviada, a
tarefa continua vermelha, e o jeito de consertar é escrever de novo. Simulação
que vira muro no primeiro desvio ensina a andar no trilho, e "o que sai não
volta" é a lição.

**A assinatura configurada e nunca usada não demonstra nada** — é a família do
"zero link não é zero link quebrado", e a tarefa exige que ela tenha saído numa
mensagem.

**A ferramenta é a mesma; o disco responde por si.** A máquina do laboratório de
Configurações tem um SSD e um HD, e é isso que faz a lição do requisito 13
existir: na janela de otimizar, a coluna "Tipo de mídia" diz qual é qual, e o
botão troca de nome sozinho — Otimizar no SSD, Desfragmentar no HD. Ensinar a
desfragmentar SSD é ensinar a gastar a vida útil do disco à toa, e o Windows de
verdade já mostra isso escrito ali. A tarefa exige passar pelos dois: com um
disco só, a diferença não é vista.

**E "abrir com" não é "definir padrão".** Um vale para aquele arquivo, desta
vez; o outro muda a regra para todos os arquivos daquele tipo. A tarefa do
"abrir com" só fecha se o padrão **não** tiver mudado junto — é a diferença que
faz alguém abrir uma foto no editor uma vez e passar a abrir todas ali.

**Word, Excel, PowerPoint e Access são uma janela só, e ela mora em
`office.tsx`.** Cada um desenhava a própria moldura, e as quatro já tinham
divergido onde mais se vê: o Word e o Excel tinham a barra de título clara do
Microsoft 365, o PowerPoint a tinha laranja e o Access vermelha, do tema
colorido do Office 2016. Quem saía da apresentação para a planilha via dois
pacotes Office no mesmo computador. É a decisão de `word.tsx`, um andar acima:
a barra de título com o acesso rápido (AutoSalvamento, Salvar, Desfazer,
Refazer), a fileira de guias com Comentários e Compartilhar na ponta, a faixa
em cartão branco de cantos redondos, a barra de status com os modos de exibição
e o zoom. O que muda é a cor e o que vai dentro da faixa.

As classes antigas continuam (`wd-guia`, `pl-titulo`, `pp-status`): as travas
de cada laboratório as procuram, e a peça nova as recebe por parâmetro em vez de
inventar outras.

**Guia que o exercício não usa abre assim mesmo.** Ela aparecia cinza, e o
clique respondia com um aviso. Programa nenhum tem guia cinza: quem abria
"Layout" por curiosidade recebia um muro, e muro ensina a andar no trilho.
Hoje toda guia abre a faixa inteira do programa de verdade — os grupos, os
nomes e os botões em português —, e o aviso só chega no botão. As faixas moram
em `faixasDoOffice.ts`, que é dado e não tela.

Isso acontece na fileira de guias, e não em cada laboratório. Ela guarda qual
guia está sendo espiada e desenha a faixa dela logo abaixo de si; a faixa do
laboratório, que vem logo depois na marcação, se esconde pela folha
(`.of-faixa-padrao + .wd-faixa`). Vinte e cinco laboratórios ganharam o
comportamento sem mudar uma linha — e por isso `office.test.tsx` lê o fonte de
cada um e cobra que a faixa seja a irmã seguinte da fileira: qualquer coisa
posta entre as duas mostraria duas faixas empilhadas, sem erro nenhum.

**E a faixa do laboratório é completada com os grupos que faltam.** Cada
laboratório desenha os grupos de que o exercício precisa, e só eles: a faixa de
Início do Word saía com quatro grupos onde o programa tem oito, e a do Excel
com seis botões sem nome. Faixa magra ensina que o resto não existe. A fileira
de guias lê os nomes dos grupos que a faixa irmã desenhou, põe os do programa
que não estão lá por portal dentro dela e ordena todos por `order`, na ordem do
programa de verdade. Três detalhes erram calado:

- **nome encurtado é o mesmo grupo.** "Classificar" é o começo de "Classificar
  e Filtrar", e "Editando" é o nome que o laboratório deu ao grupo Edição: pôr
  o do programa ao lado daria dois grupos para os mesmos botões;
- **comando que o laboratório já desenhou não se repete.** O do exercício é o
  que funciona; repeti-lo como enfeite poria na mesma faixa dois "Atualizar
  Tudo", um que faz e outro que avisa — e a trava que procura pelo `title`
  acharia o que avisa, que vem antes no DOM depois que a faixa troca de guia;
- **a faixa muda sem a fileira saber** — um grupo que aparece com o cursor na
  tabela —, e por isso um `MutationObserver` relê os nomes. Os grupos que ele
  mesmo pôs ficam fora da leitura, senão a releitura não pararia.

**Negrito é N, e Sublinhado é S.** O ícone de "bold" dos pacotes de ícones é um
B, e um B na faixa manda procurar uma letra que o computador do clube não
mostra. `IconeNegrito`, `IconeItalico` e `IconeSublinhado` moram em
`office.tsx`, e os atalhos escritos nas dicas são os do Office em português:
Ctrl+N, Ctrl+I, Ctrl+S, e Ctrl+B para salvar.

**A barra de status do Excel conta a seleção, e não escreve o endereço.** Ela
mostrava "A1" no canto, que é o que a caixa de nome já diz e o Excel não
repete. O que ele mostra ali, com mais de uma célula preenchida selecionada, é
Média, Contagem e Soma — e é o primeiro lugar em que o número guardado como
texto se denuncia sem fórmula nenhuma: a Contagem conta a célula e a Soma não.
`contaDaSelecao` mora em `planilha.ts`, e o `BarraDeStatusDoExcel` guarda o que
o laboratório escreve num bloco próprio, porque a trava da AP044 procura o
último `span` dele.

**O Word das operações de arquivo era um terceiro Word.** A janela do editor
dentro do laboratório de compactar desenhava a fileira de guias à mão, e a
primeira guia dela se chamava "Página Inicial" — em todo outro laboratório de
Word ela é "Início". Hoje é a `GuiasDoWord`, com a guia Arquivo abrindo os
bastidores.

**E a frase de "não faz parte" saía dobrada em seis laboratórios.** Eles
passavam à fileira de guias e aos enfeites da faixa uma função que embrulha um
**nome** numa frase, e as duas peças já entregavam a frase pronta: "Itálico
existe no Word de verdade, e está aqui para a faixa ficar igual — mas não faz
parte deste exercício. existe no Word de verdade…". Agora as peças do Office
têm os dois canais separados — `aoAvisar` recebe o recado pronto, e
`aoNaoFazParte`, quando o laboratório o entrega, recebe só o nome do comando.

**O Word se edita com cursor, e não escolhendo parágrafo.** Os laboratórios de
Word se pareciam com o Word e não funcionavam como ele: clicava-se num
parágrafo, ele ganhava um contorno, e os botões agiam sobre o parágrafo
inteiro. Juntar duas linhas do endereço com quebra de linha era um botão da
faixa, "Juntar com Quebra de Linha", porque não havia onde apertar Shift+Enter;
apagar um parágrafo vazio era outro botão, porque não havia Backspace. O
desbravador aprendia um programa que não existe, e o gesto que a lição pedia
nunca acontecia.

A folha agora é `contenteditable`, e o cursor é o do próprio navegador: setas,
Home, End, Shift+seta, clique duplo, arrasto e as alças de seleção do celular
fazem o que fazem no Word, de graça. O que o navegador **não** faz é escrever:
toda tecla que mudaria o texto é parada (`keydown` para Enter, Backspace,
Delete e Tab; `beforeinput` para o resto, que é por onde o teclado do celular
passa), vira um comando de `edicao.ts`, e a folha se redesenha do modelo. Se o
DOM fosse a fonte da verdade, o Ctrl+B do Chrome poria um `<b>` dentro de um
trecho, e as metas leriam um documento que a tela não mostra. A composição —
acento de tecla morta, teclado do celular — não se pode impedir: deixa-se
compor, o resultado entra pelo caminho de sempre e a folha é remontada.

`cursorNaFolha.ts` traduz o cursor do navegador para posição do modelo, e
`useEdicaoDoWord` guarda o cursor, a formatação pendente e o Ctrl+Z. O
laboratório continua dono do documento, e os comandos dele passam por `mudar`
para entrar no mesmo desfazer das teclas.

Três decisões do motor erram calado se invertidas:

- **a posição conta unidades**: letra, quebra de linha e campo valem uma cada.
  O campo é um só, e o cursor pula a "Figura 1" inteira — entrar nele e
  digitar apagaria a diferença entre o número calculado e o digitado;
- **o pedaço de antes fica com o id**: partir um trecho deixa o original à
  esquerda, e o Enter no começo de um parágrafo cria o vazio **antes** dele.
  Metas e comentários seguem id; com o texto empurrado para um id novo, abrir
  uma linha acima da assinatura faria a meta da assinatura deixar de achá-la;
- **tirar o negrito apaga o negrito direto**, em vez de gravar "negrito:
  falso". Gravar o falso deixaria formatação direta para sempre, e a meta que
  pede o documento sem ela nunca fecharia para quem desfez à mão.

A formatação vale para a seleção, como no Word: sem seleção, dentro de uma
palavra, vale para a palavra; num espaço, fica pendente para o que se digitar.
O estilo de parágrafo vale para todo parágrafo que a seleção toca. A borracha
("Limpar Toda a Formatação") tira também o estilo, e o Ctrl+Espaço tira só a de
caractere — a diferença é do programa, e a lição do módulo 1 da CC-ES002 a usa.
Com o controle de alterações ligado, o que se digita sai marcado e o que se
apaga sai riscado; o que o próprio autor acabou de inserir sai de verdade.

**As metas leem o texto, e não o id do trecho de partida.** Com seleção de
verdade, quem arrasta sobre "até 20 de junho" pega uma letra a mais ou a menos,
e o motor parte os trechos onde a seleção começa e acaba. Uma meta presa ao id
aprovaria quem pegou a mais e reprovaria quem começou um caractere depois.
Pelo mesmo motivo as soluções de referência das travas são feitas com as
mesmas chamadas do motor que as teclas fazem, e as travas que clicam digitam
por `tecladoDaFolha.ts`, que dispara os eventos que o navegador dispararia.

**A fonte do documento veste o papel, e não a janela.** Ela ia no `style` da
janela inteira, e escolher Georgia na circular trocava a letra da faixa, das
guias e da barra de título junto. A letra do papel também passou a ser medida
em pontos da folha: 11 no estilo é 11 pontos, e desenhado como 11 px o texto
saía do tamanho de uma folha com zoom de 80%.

**O ¶ da folha editável é desenhado pela folha de estilo.** Ele era um
elemento que não se edita no fim do parágrafo, e num parágrafo vazio o Chromium
tirava o cursor dali: o Enter abria a linha nova e o que se digitava ia para o
começo da de baixo. Quem viu foi o Chromium; no jsdom não há cursor para
empurrar.

**O botão da faixa não rouba o foco.** `BotaoDaFaixa` impede o `mousedown`,
senão clicar em Negrito tiraria o cursor do documento e a seleção sumiria antes
de o botão agir. Quem desenha botão de faixa à mão precisa fazer o mesmo.

**Os atalhos são os do programa imitado.** O Word em português é Ctrl+N, Ctrl+I
e Ctrl+S; o editor de navegador da CC-ES006 não traduz nada e é Ctrl+B, Ctrl+I
e Ctrl+U. A folha recebe `atalhos` do gancho, e o Ctrl+B do Word é parado sem
fazer nada — no Chrome ele escreveria `<b>` no DOM.

**A AP042 e a AP043 escrevem na mesma folha.** Os dois laboratórios de Word
das trilhas ficaram para trás quando a folha ganhou cursor: um escolhia
parágrafo num menu, o outro tinha painel próprio de margens fora da faixa. Hoje
os dois são a folha de `word.tsx` com `useEdicaoDoWord`, e as metas moram em
`metasDaAp042.ts` e `metasDaAp043.ts`, lendo o documento e não o clique.

**Parágrafo é formato do parágrafo, e lista é número calculado.** Alinhamento,
entrelinha, recuo e lista moram em `Paragrafo.formato`, e não nos trechos: no
Word eles valem para o parágrafo inteiro, e guardá-los letra a letra deixaria
meio parágrafo centralizado. O marcador e o número **não são texto** — saem de
`marcadorDaLista`, contando os vizinhos, e a folha os desenha por `::before` a
partir de `data-marcador`. Número digitado à mão é a armadilha do "Figura 1"
outra vez: apagar o item 2 deixaria um 1 e um 3.

E os comandos de parágrafo valem para **todo parágrafo que a seleção toca**, por
`paragrafosAlcancados`. Um clique triplo seleciona o título e pega o começo do
parágrafo seguinte na posição zero; contado como tocado, o Ctrl+E centralizava
os dois. Posição zero do último não conta, que é o que o Word faz.

**A folha tem tamanho, orientação e margem, e é do documento.** `Doc.pagina`,
com as medidas reais em centímetros: A4 é 21 × 29,7, Carta é 21,59 × 27,94, e
as margens Estreita, Moderada, Normal e Larga são as do Word. Um painel da
plataforma ao lado da folha ensinava a procurar margem no lugar errado; ela mora
em Layout › Configurar Página, e a folha muda de forma na hora.

**A área de transferência é do Word, e não do navegador.** Copiar guarda um
fragmento com a formatação (`fragmentoDaSelecao`), colar o insere pelo motor
(`colarFragmento`). O navegador colaria HTML de qualquer lugar e o modelo não o
leria — a tela mostraria o que o documento não tem.

**O botão direito da folha é o menu do Word, e não o do navegador.** Sem ele, o
clique direito abria "Salvar página como" e "Inspecionar" em cima do documento
— que é o primeiro lugar onde quem não sabe atalho procura Copiar. O menu traz a
mini barra (Negrito, Itálico, Sublinhado) e Recortar, Copiar e Colar, que
passam pelo motor como as teclas; Recortar e Copiar ficam desligados sem
seleção, porque é o que o Word faz e porque agir sobre nada pareceria funcionar.
Ele vai para o `body`, sem véu: não tem nada que precisar cobrir, e fecha no
clique fora, no Esc e na rolagem.

Três gestos que só se notam quando faltam:

- **arrastar numa linha só é seleção, e não clique.** A folha reconhecia o
  clique pela seleção "velha" e a recolhia: arrastar sobre duas palavras da
  mesma linha selecionava e desfazia no mesmo gesto. Hoje o `mousedown` guarda
  o ponto, e mais de três pixels até o `click` é arrasto;
- **Ctrl+] e Ctrl+[ mudam um ponto por vez**, e o Ctrl+Shift+> sobe pela escada
  de tamanhos. São dois atalhos no Word e os dois existem aqui. Voltar ao
  tamanho do estilo apaga a direta, pela regra de tirar o negrito;
- **na tabela, Tab anda e o Tab da última célula abre uma linha**, e as setas
  sobem e descem. O Tab saía da tabela e caía na faixa, e preencher uma tabela
  pedia o mouse a cada célula. Inserir a tabela já põe o cursor na primeira.

**O Excel tem modos, e a barra de status diz qual.** Pronto, Inserir, Editar e
Apontar, como no programa: de onde a edição começou decide o que a seta faz.
Escrevendo uma fórmula logo depois de `=`, de um operador, de `(` ou de `;`, a
seta e o clique **apontam** — escrevem a referência no texto, e cada referência
da fórmula ganha o contorno da sua cor na grade. Depois de um número, clicar
noutra célula é sair da edição. As regras puras moram em `teclasDaPlanilha.ts`:

- **F4 gira em quatro passos**, `A1` → `$A$1` → `A$1` → `$A1`, e não liga e
  desliga: o cifrão só da linha é o que a CC-ES003 cobra ao arrastar para
  baixo, e um botão de dois estados nunca o produziria. `LOG10(` não é
  referência, e o F4 não o toca;
- **Ctrl+seta para na borda do bloco de dados**, e não na da grade;
- **Tab e depois Enter volta à coluna de onde o Tab começou**, que é como se
  preenche uma tabela linha a linha sem tirar a mão do teclado.

**Copiar marca a origem, e recortar só tira quando cola.** O Excel desenha a
borda tracejada em volta do que foi copiado ou recortado, e o Esc a tira. O
recortado continua na origem até o Ctrl+V: recortar e desistir não custa o
dado, e a primeira versão daqui o apagava no Ctrl+X. Colar uma cópia transpõe as
referências relativas da fórmula pela distância, como arrastar a alça;
mover não transpõe, porque a fórmula que foi levada continua apontando para as
mesmas células. As bordas são `::after` com um lado por classe — escritas como
fundo, a segunda classe da mesma célula apagaria o lado da primeira.

**A planilha sabe o que é uma data, e data é número.** Ela não sabia: 08/11/2026
digitado ficava texto — encostava à esquerda, não ordenava (02/10 vinha antes
de 10/09, pela letra) e não fazia conta —, que é o número guardado como texto
da CC-ES003 com barras no meio. Hoje é como no Excel: a data é o número de
dias desde 30/12/1899, e o que a célula mostra é só o formato por cima. Mudar a
coluna para Geral faz aparecer 46334, e isso não é defeito, é o que a data é
por dentro. As regras moram em `datas.ts`, e o dia de hoje é o de Brasília, do
mesmo relógio da ofensiva — que saiu de `ofensiva.ts` para `diaEmBrasilia.ts`
e continua reexportado de lá, porque `ofensiva.ts` importa o currículo inteiro
e a planilha não pode arrastá-lo junto.

Cinco decisões erram calado se invertidas:

- **o dia que não existe continua texto.** 31/02/2026 não vira 03/03 calado:
  seria a planilha inventando uma data que ninguém escreveu;
- **o formato de data é gravado ao confirmar, e não deduzido ao mostrar.** A
  data digitada, o `=HOJE()`, o `=DATA(...)` e a data mais um número ganham o
  formato na célula, que fica nela — escrever 5 por cima de uma data mostra
  05/01/1900, como no Excel. Deduzido na hora de mostrar, ele passaria por
  cima de quem escolheu Geral de propósito, e o Ctrl+Shift+~ não mudaria nada
  na tela. Foi o Chromium que mostrou;
- **duas datas na mesma conta não herdam o formato.** `=B2-A2` é uma
  quantidade de dias, e mostrá-la como 03/01/1900 seria o defeito que todo
  mundo já viu e ninguém entendeu;
- **DIAS recebe o fim primeiro e DATADIF o começo**, cada uma com a sua ordem,
  como no Excel — arrumar uma para ficar igual à outra ensinaria uma planilha
  que não existe. E DATADIF conta anos **completos**: quem nasceu em
  14/11/2014 tem 11 anos em 08/11/2026, e `=ANO(B1)-ANO(A1)` dá 12, que é o
  número plausível e errado que ela existe para não dar. As unidades são as
  letras do inglês mesmo no Excel em português, "Y", "M" e "D", e "A" dá
  `#NÚM!` lá e aqui;
- **os números antes de março de 1900 carregam o dia que não existiu.** O
  Excel conta um 29/02/1900, e é ali que cai o número pequeno numa célula com
  formato de data: 5 é 05/01/1900 no Excel, e mostrar 04/01, que é o dia
  certo, faria a planilha discordar do programa justamente no caso que a
  pessoa vai encontrar.

Os gestos são os do Excel: o ano se completa ao confirmar (15/7 vira
15/07/2026, senão a célula mudaria de ano sozinha no réveillon), Ctrl+; escreve
a data de hoje, a alça **anda os dias** em vez de copiar a mesma data, e
Ctrl+Shift+#, $, % e ~ trocam o formato — lidos pela tecla física, porque o
til do teclado brasileiro é tecla morta. A lista de funções ganhou HOJE, DATA,
DIA, MÊS, ANO, DIAS e DIA.DA.SEMANA; DATADIF calcula e fica fora da lista,
porque o Excel a esconde.

**A lista de funções e a dica de sintaxe são do Excel.** Digitar `=SO` abre a
lista com SOMA e SOMASE; as setas escolhem, o Tab escreve o nome com o
parêntese aberto, e o Esc fecha só a lista — o segundo Esc desiste da edição.
Com o parêntese aberto aparece o molde, `SOMA(núm1; [núm2]; ...)`, com o
argumento da vez em negrito: é ali que o ponto e vírgula brasileiro está
escrito. O catálogo (`ajudaDeFormulas.ts`) é só o que `formulas.ts` calcula:
sugerir uma função que o motor responde com `#NOME?` seria a plataforma
ensinando a fórmula errada, e `ajudaDeFormulas.test.ts` confere cada nome.

**E a procura que a lista oferece é o PROCX, em toda planilha.** A lista ia em
ordem alfabética, e `=PROC` com Tab escrevia PROCV só porque V vem antes de X:
em todo simulador de Excel da plataforma — as duas trilhas e as veredas — o
atalho ensinava a função que a CC-ES003 manda deixar. A antiga declara
`substituidaPor` no catálogo, vai para o fim da lista e diz na descrição que é
antiga e qual usar. Ela continua no catálogo e no motor, porque as planilhas
do clube ainda a têm e quem as abre precisa ler o que está escrito.
`gradeDoExcel.test.tsx` cobra o Tab escrevendo PROCX em cada laboratório de
planilha da mesa.

**E a tarefa que pede procura recusa o PROCV, mesmo com o número certo.** A
CC-ES003 já recusava; a CC-ES009 aceitava, porque confere o resultado, e a
coluna Membros da adesão saía igual com `=PROCV(...;2;FALSO)`. Ali o número
bate por acaso — a unidade está na primeira coluna da tabela —, e aceitar
ensinaria que dá no mesmo, que numa tabela fora de ordem não dá. A recusa mora
em `contaConfere`, então vale para toda conta da vereda. O dono da plataforma
decidiu: o PROCX é o padrão, e o PROCV só aparece para ser lido.

**E toda menção ao PROCV diz qual usar.** A lista de funções avisa a quem a
abre, mas quem escreve `=PROCV(` de memória nunca a vê: a dica de sintaxe que
aparece enquanto se digita diz "Função antiga: prefira o PROCX", e sai de
`substituidaPor`, no catálogo. E o roteiro da apresentação, que descreve sem
julgar, tem uma exceção só, decidida pelo dono da plataforma: a frase do PROCV
diz que numa planilha nova se escreveria o PROCX. Ela fala da função, e não da
planilha de quem apresenta, e passa pela mesma trava de julgamento.

**O botão direito na grade abre Recortar, Copiar, Colar e Limpar** em toda
planilha, pelo gancho. A AP043 entrega o seu `aoContexto`, com inserir e excluir
linha, e aí desenha o seu; os outros recebem o básico. O menu e o véu ficam
**dentro** da janela: a moldura da plataforma é uma camada própria, e o véu
posto no `body` ficaria por baixo dela — o clique fora não fecharia nada. A
lista de funções vai para o `body`, porque não tem véu e a caixa que rola a
cortaria.

E, depois de um Esc, a edição seguinte não andava com o Tab: a marca de edição
já resolvida ficava de pé. Toda abertura de edição passa por `comecarEdicao`,
que a zera.

**Dois cliques na alça preenchem até onde a vizinha tem dado**, que é a regra
do Excel (`fimDoPreenchimento`): a coluna da esquerda, e vazia ela, a da
direita, até a primeira célula vazia — o Excel não pula buraco, e sem vizinho
não preenche nada, em vez de ir até o fim da planilha. Mora no gancho, e não
num `onDoubleClick` da grade: os laboratórios ganham o gesto sem passar nada
novo, e dois toques do dedo também valem — no celular arrastar a alça por
duzentas linhas é impossível.

**Ctrl++ e Ctrl+− inserem e excluem**, na AP043, que é a planilha que tem os
comandos. Como no Excel, agem sobre a linha ou a coluna **inteira**
selecionada (Shift+Espaço, Ctrl+Espaço); com uma célula só o Excel pergunta o
que deslocar, e aqui, sem deslocamento de células, o atalho diz o que
selecionar antes em vez de adivinhar e apagar a errada.

**Quebrar Texto Automaticamente e Alt+Enter existem em toda planilha.** Seis
dos oito laboratórios não desenhavam o grupo Alinhamento, e a faixa completada
o mostrava com botões que só avisavam que não faziam parte do exercício — num
programa em que alinhar e quebrar texto é gesto de todo dia. Os comandos moram
no gancho (`alinhar`, `quebrarTexto`), e `GrupoDeAlinhamentoDoExcel` é o grupo
dos seis; os dois que já tinham o seu, com o Mesclar do exercício, ganharam
`BotaoQuebrarTexto`. Três decisões erram calado se invertidas:

- **o campo da célula e a barra de fórmulas são `<textarea>`.** Um `<input>`
  tira as quebras de linha do valor por especificação: a célula de duas linhas,
  aberta na barra e confirmada, voltaria com uma só. O textarea abre com o
  cursor no começo, e por isso o da célula o põe no fim ao receber o foco —
  sem isso, começar a digitar por cima escrevia "na" antes do "A" da primeira
  tecla. Teste que escreve na barra usa o setter do **protótipo do elemento**,
  e não o de `HTMLInputElement`, que recusa um textarea;
- **desligar a quebra apaga o campo**, e não grava `false`: ligar e desligar
  devolve a célula ao que era, e conferências que comparam a grade inteira não
  acusam diferença onde nada mudou;
- **a linha cresce sozinha**, porque a altura de linha de tabela é um mínimo e
  não um teto — é o AutoAjuste que o Excel faz ao ligar a quebra. Confirmar
  texto com quebra de linha liga a quebra, como o Alt+Enter do Excel.

**A fórmula pode devolver uma tabela, e a tabela derrama.** É o Excel de hoje
e o Planilhas Google: `=C2:C40*D2:D40`, `=FILTRO(...)`, `=SEQUÊNCIA(5)` ocupam
as células abaixo e à direita de onde foram escritas, e só a de cima à
esquerda guarda a fórmula. A planilha não calculava isso — `=A1:A5+1` dava
#VALOR! —, e quem aprendia aqui levava ao computador do clube uma planilha de
dez anos atrás. As funções que vieram junto são as que só existem por causa
disso: PROCX, CORRESPX, FILTRO, CLASSIFICAR, CLASSIFICARPOR, ÚNICO, SEQUÊNCIA,
TRANSPOR, EMPILHARV e EMPILHARH, ESCOLHERCOLS e ESCOLHERLINS, APARARINTERVALO
e a ARRAYFORMULA do Google; e as que o par precisa, ÍNDICE, CORRESP, SEERRO e
SOMARPRODUTO. As de um valor só — SE, ANO, PROCV, CONT.SE — se aplicam a cada
elemento quando recebem uma coluna onde esperavam um valor.

A matriz é um tipo **do motor** e não sai dele. `valorDaCelula` continua
devolvendo um valor, o da célula pedida, e nenhuma meta de laboratório mudou;
quem quer saber de que fórmula um valor derramado veio pergunta à sessão.
Cinco decisões erram calado se invertidas:

- **escrever no caminho tranca, e não apaga.** Qualquer coisa escrita numa
  célula do caminho — um espaço, outra fórmula —, a borda da grade, ou outro
  derramamento que começa **antes** na ordem de leitura faz a fórmula dizer
  `#DESPEJAR!`. A ordem de leitura é regra nossa: o Excel decide pela ordem de
  cálculo, que ninguém vê, e a mesma planilha trancaria ora uma, ora a outra;
- **vazio na origem é 0 no derramamento**, como no Excel. É o zero que todo
  mundo já viu e ninguém entendeu, e é por ele que `A:.A` existe;
- **quem derrama se decide pela forma, sem calcular.** Para saber se uma
  célula vazia recebe valor, o motor olha as fórmulas acima e à esquerda que
  *podem* devolver matriz (`podeSerMatriz`). Calcular todas faria `=B5` em A1
  depender de A1 para saber se A1 derrama sobre B5 — um ciclo que não existe;
- **a fórmula que lê o próprio derramamento é circular**, e não um número. A
  célula vazia lida enquanto a fórmula ainda calcula fica anotada, e se no fim
  ela cair dentro do resultado a conta é recusada;
- **a sessão vale para um estado da planilha.** A grade desenha célula por
  célula, e cada uma, calculada do zero, refaria as fórmulas de matriz da aba
  inteira. `sessaoDaPlanilha` guarda o que calculou enquanto a planilha for o
  mesmo objeto, e as fórmulas de cada grade se guardam pela identidade dela —
  que vale porque nenhuma mudança da planilha é feita no lugar.

A constante de matriz separa colunas com **barra invertida**, `{1\2;3\4}`: a
vírgula já é a casa decimal e o ponto e vírgula já separa argumento, e é o que o
Excel e o Planilhas Google em português usam. `A3#` lê o derramamento inteiro,
`A:A` a coluna até a borda da grade, e `.:.`, `.:` e `:.` aparam as pontas
vazias — o ponto fica do lado aparado. Aparar uma faixa inteira vazia é
`#REF!`: uma SOMA zero ali pareceria verdadeira.

Na grade, a célula derramada mostra o valor e a barra mostra a fórmula de
origem **em cinza**, que é como se sabe que apagar ali não apaga nada; a faixa
ganha a borda azul, tracejada quando trancada, que é por onde se acha o que
está no caminho. A borda fica por dentro da célula: posta um pixel para fora,
como as formiguinhas do copiado, a célula a cortava inteira — e as
formiguinhas só sobrevivem porque têm dois.

O padrão de cada função é o do Excel, armadilha inclusive: PROCX e CORRESPX
procuram **exato**, CORRESP procura **aproximado**, como o PROCV, pelo motivo
escrito lá. O curinga existe só no modo 2 do PROCX e do CORRESPX, onde a
fórmula o pede pelo nome — no CONT.SE ele continua fora, pela decisão escrita
em `testarCriterio`. E a pesquisa binária é binária de verdade: numa lista fora
de ordem ela erra, que é o preço do modo rápido.

**O parêntese esquecido se fecha ao confirmar**, como no Excel:
`=MÁXIMO(PROCX(D9:D12;A3:A20;B3:B20` grava com os dois `)` no fim. Encaixar
uma função na outra é onde todo mundo perde a conta, e sem isso a fórmula
inteira virava `#NOME?`, que manda procurar um nome errado onde não há nenhum.
`fecharParenteses` só fecha o que dá para fechar sem adivinhar: parêntese
dentro de aspas não conta, e com aspas abertas ou `)` sobrando nada se mexe —
completar ali seria escolher por alguém onde o texto acaba.

Da mesma volta: **copiar uma fórmula perdia a aba.** `transporFormula`
reescrevia `=Respostas!E2` como `=E3`, e a cópia passava a ler a coluna E da
própria aba, com cara de cópia certa. A aba vai junto agora.

**A AP044 deixou de ter uma planilha só dela.** Ela desenhava uma tabela HTML,
com o total num painel ao lado e a fórmula num botão: as setas, o F2 e a barra
de fórmulas que a AP043 acabara de ensinar não existiam ali. Hoje é uma pasta de
verdade na `GradeDoExcel`, e por isso entrou na mesa de `gradeDoExcel.test.tsx`.
O total mora em D123, embaixo do que soma; os meses moram **noutra aba**, porque
o filtro esconde a linha inteira — uma tabela ao lado da lista sumiria junto, e
o gráfico perderia pontos sem explicação.

E ela achou quatro coisas que falhavam caladas em todas as planilhas:

- **o motor não tinha `SUBTOTAL`.** A tarefa conferia o texto da fórmula, e o
  número na célula vinha de outra conta. Hoje ele pergunta a `linhaEscondida` —
  a mesma pergunta que a grade faz para esconder a linha —, ignora outro
  `SUBTOTAL` dentro da faixa e trata 9 e 109 igual, porque a linha que o filtro
  esconde sai dos dois;
- **a Soma da barra de status contava as linhas escondidas**, e então nunca
  discordava do `=SOMA` — que é a discórdia que a lição manda notar;
- **o formato da célula era gravado e nunca desenhado.** Moeda não fazia nada
  na tela, em nenhuma vereda;
- **a linha congelada não ficava presa.** O `top` ia na `<tr>`, e quem gruda é
  a célula, que não o herda. E as letras das colunas rolavam embora — na linha
  80 ninguém sabia que coluna era qual.

**O gráfico flutua sobre as células, e não sobre a janela.** Pendurado na
janela, ele cobria a barra de título e a faixa — justamente onde mora Design do
Gráfico. Hoje vai por `sobreposicao`, dentro da caixa que rola, como no Excel,
e o que se faz nele (escrever o título) não vira tecla da grade. A guia
contextual só existe com o gráfico escolhido, e o título se escreve **no
gráfico**, com o convite cinza "Título do Gráfico" — que não conta como título.

**A setinha do filtro mora na célula do cabeçalho**, e não na letra da coluna:
é onde o Excel a põe e onde quem leu a teoria vai procurá-la. A lista abre
embaixo dela.

**O corpo do slide se escreve no slide.** Era um campo de texto à parte embaixo
do palco — um formulário da plataforma onde o PowerPoint tem o espaço
reservado. `FolhaDoSlide` recebe `aoEscreverNoCorpo` e desenha uma lista
editável com os marcadores: Enter abre o tópico seguinte, Backspace tira um, e
colar entra como texto. O DOM é de quem digita; o modelo só o reescreve quando
os dois discordam, e as duas leituras aparam as linhas vazias do fim **do mesmo
jeito** — senão o Enter no último tópico abria a linha, o modelo a aparava, e
ela sumia debaixo do cursor.

**A tira de miniaturas tem o teclado e o menu do PowerPoint.** Ela estava
escrita três vezes, e as três só sabiam ser clicadas. `TiraDeSlides`, em
`powerpoint.tsx`, é uma só: setas, Home e End andam; Enter cria o slide
seguinte, Delete apaga o escolhido, Ctrl+D duplica e Ctrl+seta move; o botão
direito abre Novo, Duplicar e Excluir. Só a miniatura atual fica na ordem do
Tab, e o foco acompanha o slide depois de criar ou excluir — senão a seta
seguinte cairia num botão que já saiu. Ctrl+M cria slide de qualquer ponto da
janela, com o cursor no título também. As ações entram pela presença de
`acoes`: a tira da CC-ES012 só navega, porque aquela apresentação não se monta.

**Tab rebaixa o tópico.** Ele tirava o cursor do slide e o levava para a faixa.
O nível mora no texto, como tabulações no começo da linha (`nivelDoTopico`, em
`apresentacao.ts`): `topicos` continua sendo uma lista de linhas, e as contas de
palavras e de tópicos não precisam saber de nível nenhum.

**F5 apresenta do começo, Shift+F5 do slide atual**, nos dois laboratórios que
apresentam; no telão as setas, o espaço e o Page Down andam, e o Esc sai. A AP044
ganhou a guia Apresentação de Slides, com os dois botões onde o PowerPoint os
põe.

**Arrastar a miniatura reordena**, com uma linha mostrando onde ela cai. Mover
passou a tirar e reinserir, e não a trocar com o destino: para uma posição dá
no mesmo, e arrastar três lugares para baixo leva só ela — trocar traria o
slide de lá para cá.

**A caixa desenhada à mão se arrasta, e arrastar não é aplicar layout.** O
primeiro clique escolhe a caixa, com as oito alças; arrastar a leva, as alças
dos lados mudam a largura (a altura acompanha o texto, como numa caixa de
texto do PowerPoint), as setas empurram — com Ctrl, de pouquinho —, o Delete
apaga, e o segundo clique, F2 ou Enter entram no texto. A tarefa do requisito
4.2 da CC-ES011 confere que não sobrou caixa nenhuma, e não que as caixas
estão na mesma altura: arrastar até parecer alinhado é o que todo mundo tenta
antes do layout, e a simulação deixa tentar. Proibir o arrasto ensinaria que
caixa solta não se mexe, e ela se mexe em todo programa. Entra pela presença
de `aoMexerNaCaixa`, e na miniatura ela continua sendo desenho.

**O PowerPoint desfaz.** Não desfazia: excluir o slide errado ou apagar uma
caixa só tinha Recomeçar como volta, e o Desfazer da barra de acesso rápido
dizia que não fazia parte do exercício. `useDesfazerDaApresentacao` guarda as
versões do modelo, do mestre e dos slides — e **não** o PDF exportado: Ctrl+Z
depois de exportar não apaga o arquivo da pasta, e desfazê-lo reabriria a
tarefa do PDF sem ninguém ter mexido nele. As letras de um título se juntam
num passo, senão o Ctrl+Z apagaria o título de trás para a frente; dois
comandos seguidos continuam sendo dois. Dentro de um campo de texto o Ctrl+Z é
do campo. Na CC-ES011 desfaz-se a apresentação e não o contexto: o que a
pessoa descobriu não volta com o Ctrl+Z.

**A lista da nuvem se comporta como a de uma nuvem.** Pastas primeiro, o resto
em ordem de dicionário (`emOrdemDaLista`, com número como número: Ata 9 antes de
Ata 10), e o cabeçalho do Nome inverte. O menu abre **onde se clicou** — abria
sempre no mesmo canto, longe da linha, sem dizer de qual arquivo falava — e não
sai da janela. Com um arquivo escolhido aparece a barra da seleção, que ocupa o
lugar mesmo vazia para a lista não pular a cada clique. O dono vem com a bolha
dele.

E o teclado é o da lista de arquivos: as setas, Home e End mudam a escolhida e
levam o foco junto, o Delete manda para a lixeira, e o Esc e o clique no vazio
desfazem a escolha. A vizinha é procurada no DOM, pela ordem da tela, como o
Shift da seleção do Explorador. O Delete entra pela presença de `aoExcluir`, e
o laboratório só o passa onde a lixeira existe e a pessoa pode editar — o mesmo
que desliga o item do menu. A vizinha se procura na lista inteira, e não entre
irmãs: a entrega da CC-DG006 e o repositório da CC-ES012 embrulham cada linha
numa caixa para pôr o campo de renomear no lugar dela, e lá a linha não tinha
irmã nenhuma — a seta não andava.

**Atalho anunciado é atalho que funciona.** O editor de foto escrevia Ctrl+D,
Ctrl+O, Ctrl+Shift+E e Alt+Ctrl+I ao lado dos itens do menu, e o teclado não
fazia nada com nenhum. Ao lado disso, três que faltavam no programa imitado: o
Ctrl+X do editor de design (recortar e colar devolve a peça ao mesmo lugar,
porque o deslocamento do colar existe para a cópia não cair em cima da
original), o Ctrl+L e o Ctrl+U do Word, que abrem o Localizar e Substituir onde
o laboratório tem a caixa (`aoLocalizar`), e o Ctrl+F do leitor de PDF, que
leva à caixa dele — a busca do navegador procura no desenho da página e
acharia a palavra no documento em imagem, que é o contrário da lição.

E o atalho é o do programa imitado: Ctrl+[ e Ctrl+] são um ponto de fonte no
Word e o recuo no editor de navegador, que é o que o botão de lá anuncia. O do
Word tinha vazado para a CC-ES006.

**Arrastar o texto selecionado move, e com Ctrl copia.** É o primeiro jeito
que muita gente tenta de trocar duas frases de lugar, e a folha o recusava. O
arrasto é do navegador, para o cursor de soltar aparecer onde a mão está; a
soltura é nossa — vira o comando `mover`, num passo de desfazer só, e o
desenho vem do modelo. Texto arrastado de outra janela entra como digitado.
Três decisões de `moverSelecao` erram calado se invertidas:

- **o destino se mede do fim do parágrafo**, e não do começo: o que vem
  depois da seleção não muda quando ela sai, com o controle de alterações ou
  sem ele, e contar do começo erraria num dos dois;
- **soltar dentro da seleção, ou na beirada dela, não faz nada**, que é o que
  acontece quando a mão treme no meio de um clique;
- **os espaços se acertam**, que é o recortar e colar inteligente ligado de
  fábrica no Word: o clique duplo pega a palavra sem o espaço, e sem o ajuste
  ficariam dois espaços onde ela estava e nenhum onde chegou. Com o controle de
  alterações o ajuste não acontece, porque cada espaço viraria mais uma marca.
  E vale também para recortar e colar (`recortarSelecao`, `colarSemGrudar`),
  como no Word: no celular não há arrasto, e a palavra vai pela barra do
  sistema — que dispara os mesmos `cut` e `paste` da folha.

**Editor de código não imita marca.** Word e Explorador são *aquele* programa;
editor de código não é — o desbravador pode encontrar o VS Code, o Notepad++ ou
o editor do celular. O que se repete entre os três é o arranjo, e é ele que
`src/labs/ide.tsx` desenha: lateral com os arquivos, guias, números de linha,
cores por tipo de coisa, prévia ao lado e régua de status. O realce mora em
`src/labs/realce.ts`, e o que ele devolve vai para a página como HTML — por
isso **todo texto passa por `escapar` antes de sair**, sem exceção.

Vale para laboratório que imita um programa. Os que não imitam nada — ordenar,
classificar, escrever — continuam sendo tela da plataforma, e moldura de
aplicativo neles seria fantasia sem ganho.

**A letra do código é a Cascadia Code, embutida, e as ligaduras dela são
matéria.** As pilhas de letra já pediam a Cascadia Code, mas ela só existia em
quem tinha o Windows 11: lá `>=` virava ≥ e `!=` virava ≠, e no celular, no Mac
e no Linux a pilha caía em outra letra, sem ligadura nenhuma. Metade da turma
via um editor e a outra metade via outro, e uma lição sobre o desenho seria
mentira para uma das metades. O dono da plataforma escolheu embutir a fonte, e
não desligar as ligaduras.

Os arquivos são os da Microsoft, inteiros (152 KB o regular, baixado só quando
uma tela de código aparece). A fonte tem "Cascadia Code" como nome reservado, e
a OFL não deixa uma versão modificada usar o nome — recortar o subconjunto
latino, de 29 KB, é modificar. `fonteDeCodigo.test.ts` confere a impressão de
cada arquivo.

A regra das pilhas é uma só: **código junta, saída não junta.** O editor, o
exemplo de código da teoria e o código no meio da frase põem a Cascadia Code em
primeiro lugar — com `ui-monospace` na frente, o Safari escolhe a letra do
sistema e o iPhone volta a ver outro editor. Terminal, console, grade de
resultado e o painel de saída do exemplo desligam as ligaduras
(`font-variant-ligatures: none`), como o Windows Terminal, que usa a Cascadia
Mono, a irmã sem ligaduras. A trava reprova a pilha que não fizer nem uma coisa
nem outra.

Quem apresenta a ligadura é a CC002, no tópico "O que a tela desenha" do módulo
4, logo depois das comparações: é ali que `>=` e `!=` aparecem pela primeira vez
no caminho de quem programa, e toda vereda de programação depois dela passa por
ela. O sinal da aula de matemática é a ponte, e cada um vem lido em palavras —
≥, ≤ e ≠ costumam chegar só no 6º ou 7º ano. Três coisas a lição mostra, e
nenhuma é opinião: a ligadura ocupa duas casas porque são dois caracteres; a
saída do mesmo texto mostra as duas teclas; e o ≥ copiado de um texto é um
caractere só, que o Python recusa (`invalid character '≥' (U+2265)`). A
Cascadia Code não junta `==`, e o tópico seguinte se aproveita disso. Ao
escrever o tópico, as teclas vão em crases separadas (`` `>` e `=` ``): juntas,
a própria lição as desenharia como ligadura.

**São duas marcas, e a regra é a mesma.** `Trilha.Web()` é a plataforma;
`Token.Web()` é o certificado que ela emite, de trilha e de vereda. As duas em
Space Mono Bold, e nas duas os parênteses em `#C13516` — que é o
`--color-primary` da plataforma, e não um hexadecimal escrito à parte. Os
parênteses são o que diz que o nome é uma chamada de função, e não uma frase
com pontuação sobrando; sem eles pintados a marca lê como um nome com um par de
parênteses vazios esquecido no fim.

A regra é uma só de propósito. O clube encontra os dois nomes na **mesma tela** —
a de entrada traz a plataforma no alto e "Recebeu um Token.Web()?" logo abaixo —,
e vestir um e não o outro ensinaria que um deles é nome próprio e o outro é
texto comum, quando os dois são a mesma ideia.

Vale **em toda parte**: a digitação da tela de entrada, a barra fixa, o nome
citado no meio de um parágrafo e os rodapés das fichas em PDF. O cursor da
digitação é do mesmo vermelho — era `currentColor`, que na barra fixa é branco.

**Nenhuma tela escreve nenhum dos dois à mão.** Eles moram partidos em
`src/lib/marca.ts`, em `MARCAS` — TypeScript puro, sem React, porque quem
desenha no papel é o jsPDF, que não lê folha de estilo. Na tela vem
`<MarcaEmTexto />` para a plataforma e `<MarcaEmTexto marca="token" />` para o
certificado, ou `comMarca(frase)` quando o nome chega no meio de um texto já
montado por interpolação: a frase continua sendo `string`, que é o que vai para
o PDF, e quem veste a marca é a tela na hora de desenhar. `partirNaMarca`
procura as duas numa alternação só, e não uma de cada vez — partir duas vezes
devolveria os pedaços fora de ordem na frase que cita as duas, e há uma dessas
na tela de entrada.

A trava de `marca.test.tsx` olha para o **texto do JSX**, e não para toda
ocorrência dos nomes — `pdf.ts`, `reportNarrative.ts`, `relatorioDeVeredas.ts` e
o `ReportPage` guardam o nome em literal de propósito. Atributo também é
literal, e é onde os dois seguem crus com razão: o `title` do selo do `Emblema`
e o `aria-label` da estante de insígnias são texto que o navegador **lê**, e não
texto que ele pinta — é também por isso que os nomes de insígnia no catálogo
(`Primeiro Token.Web()`) não pedem migration nova. Ela apaga comentários e
literais antes de procurar, e confere que ainda enxerga um nome plantado no meio
do JSX: um apagador que engolisse o arquivo inteiro aprovaria qualquer coisa,
calado.

**No PDF vem a cor e vem a fonte — e antes não vinha.** A decisão anterior era
"a cor vem, a fonte não": o jsPDF desenha em Helvetica, uma das 14 do padrão, e
embutir a Space Mono parecia caro para servir a três rodapés. A conta mudou
quando o relatório ganhou capa: a marca deixou de ser rodapé e passou a abrir o
documento que o clube arquiva, que é onde ela mais é vista fora da tela — e uma
marca em Helvetica no papel e em Space Mono na tela são duas marcas.

O custo também acabou. O TTF **não** entra no pacote: ele fica em
`public/assets/fonts/`, ao lado do woff2 que a folha de estilo já carrega, e
`marcaEmPdf.ts` o busca na hora de gerar o PDF — o mesmo caminho pelo qual a
arte do certificado já vem. Quem nunca gera um PDF nunca baixa a fonte. Se ela
não chegar, o documento sai em Helvetica com a cor certa: derrubar a emissão de
um certificado porque uma fonte não carregou é trocar defeito de estilo por
defeito de função, na hora da vitória de alguém.

A fonte veste o **nome inteiro**, e por isso `partirNaMarca` devolve três
partes e não duas: `fora`, `miolo` e `parenteses`. Com dois estados o miolo
vinha marcado como prosa comum e saía em Helvetica bem no meio da marca. E
medir passou a ser trabalho: a Space Mono é mais larga, então centralizar pela
largura em Helvetica tira a linha do meio da página — quem mede é
`larguraComMarca`, somando pedaço a pedaço com a fonte certa em cada um.

Centralizar já cobrava desenhar à mão: `align: 'center'` centraliza cada chamada
de `text` separadamente, então os pedaços sairiam empilhados no mesmo ponto. O
corpo do relatório em PDF continua de fora: lá o nome cai no meio de parágrafo
quebrado em linhas, e colorir dentro da quebra pediria reimplementar a quebra.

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

**O que a vereda rende não contava em escada nenhuma.** As escadas de Lições e
de Módulos se alimentam de duas coisas que a vereda não tem: `lesson_attempts`,
que só a lição de trilha escreve, e requisito cumprido, que ela não guarda de
propósito. O efeito era que catorze lições de vereda vencidas somavam **zero**
em toda escada menos a de Veredas — quem percorresse três veredas inteiras e
nenhuma trilha via a estante dizer que não tinha estudado. É a família do
"número guardado não responde por hoje": o contador mostra um número plausível,
que é o que se espera de um contador funcionando.

Contar o que a vereda tem não desfaz a decisão de ela não virar uma
`Specialty`. Requisito oficial ela continua não tendo, e inventar um a puxaria
para dentro do percentual e do XP, que é o contrário de bônus. O que ela tem
são lições a vencer e módulos a fechar, e é exatamente isso que essas escadas
contam.

**E a de Requisitos também, porque a trilha já a conta assim.** Lá, passar numa
lição grava o `requirement_progress` dos códigos que ela cita: a mesma lição
anda na escada de Lições **e** na de Requisitos. Deixar a vereda fora da
segunda não seria neutralidade, seria dar à lição dela metade do valor da lição
de trilha — pela falta de um código oficial que ela não vai ter. Quem responde
é a lição, que é a unidade que a vereda pede que se demonstre.

São dois nomes para o mesmo número hoje, e mesmo assim `requisitos` é campo
separado em `ConquistasNasVeredas`: somar `licoes` nas duas escadas lá dentro
do resumo esconderia a escolha numa linha com cara de erro de digitação. O
número alimenta uma escada só — `escadasDeInsignia` é o único leitor —, e não
entra em percentual nenhum.

`conquistasNasVeredas` mora em `lib/veredas.ts`, com as outras regras puras, e
não dentro de `montarResumo`: o resumo fala com o banco, e conta escondida lá
dentro só se testaria subindo um. Ela lê os mesmos eventos que o resumo já
buscou — nenhuma consulta nova, nenhum campo novo —, e o histórico de quem
percorreu vereda antes disto entra junto, porque os eventos sempre estiveram lá.

Duas guardas. Módulo sem lição nenhuma não conta, que é o "zero de zero é tudo"
de novo, agora premiando módulo que ninguém percorreu; e o registro de vereda é
**parâmetro** com o de verdade por padrão, porque hoje vereda anunciada vem com
a lista de módulos vazia e não com módulo vazio dentro — sem o parâmetro, a
guarda seria código que ninguém nunca leu e a trava passaria sem conferir nada.

E há um buraco entre a conta e a soma que é calado dos dois lados: campo novo
aqui vale zero na estante de todo mundo sem nada reprovar, porque toda trava
deste arquivo continua verde conferindo a conta, que está certa. A trava lê a
fonte de `montarResumo` e cobra **cada** campo do retorno — tirados do próprio
retorno, e não de uma lista escrita à mão, que é o que deixou de conferir a
AP043 e a AP044 no dia em que elas abriram.

**O mural mostrava "Vereda teoria".** Os eventos de vereda não tinham frase, e
caíam na saída de último recurso: o `event_type` cru com os sublinhados
trocados por espaço. Catorze lições viravam catorze linhas iguais, sem dizer de
qual vereda nem de qual lição, ao lado de "AP041 · Laboratório concluído:
Mexendo em pastas e arquivos" no mesmo mural, para a mesma pessoa.

Tudo o que a frase precisa já estava gravado: o **id** da vereda e o **id** da
lição. O nome de campo antigo também é lido — quando a vereda se chamava
mini-trilha o id dela ia em `trilha` —, pela regra de sempre: uma decisão nossa
não se cobra de quem já andou.

E a trava que cobra isso não procura a palavra "vereda" na frase, porque as
frases certas também a têm: ela compara com o que a saída de último recurso
produziria. Evento de vereda novo sem frase reprova ali.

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

**Um texto por projeto, e não por trilha.** `text_projects` era único em
`(user_id, specialty_code)`, e bastava enquanto toda trilha pedia uma redação
só. A AP045 pede duas — a evolução da computação e o bug do milênio —, e o
segundo upsert sobrescreveria o primeiro calado. A chave hoje é `projeto`: o
código da trilha quando ela pede um texto, um nome próprio quando pede mais
(`AP045-bug-do-milenio`). O roteiro da redação e o do servidor se acham pela
mesma chave, e o relatório entregue ao clube lista todos os textos da trilha.

**A pesquisa é um laboratório, e o relatório sai das fichas dela.** O requisito
6 da AP045 diz "sites especializados", e isso só se mede com páginas
confiáveis e não confiáveis misturadas no mesmo buscador, e com o primeiro
resultado sendo o que foi escrito para ser clicado. A tela nunca diz se uma
página é confiável — nem ao avaliar, nem ao fazer a ficha: dito na hora, dois
botões viram duas tentativas. O que ela diz é a conta, "6 de 8 conferem", e, a
pedido, a dica de uma página avaliada errado, que pergunta quem assina, quando
e o que cita; a `pista`, que é o veredito, continua só na tela de conclusão.
Antes era só vermelho, e a regra de toda escolha exata (ver "Toda escolha exata
diz quanto confere") vale também aqui. As fichas viajam no evento `pesquisa_concluida`, e o
relatório é a redação guiada com `projeto` e `fichas`: toda etapa de fato cita
ficha, cópia sem aspas trava a etapa, e as referências entram sozinhas e não
contam palavras.

**A ficha escolhe entre as sete perguntas, e não só entre as marcadas.** A
lista oferecia só o recorte, e quem chegava ao trecho antes de marcar — ou
tinha marcado outras — via "Escolha…" e mais nada: a ficha não se guardava, e
o aviso que explicava aparecia no painel de tarefas, longe, e sumia. Hoje as
marcadas vêm num grupo em cima e as outras embaixo; o grupo é a escolha da
pessoa, e não a certa, então não entrega o recorte. Ficha de pergunta fora do
recorte se guarda e não conta para a tarefa das fichas.

**O diagrama chega com uma seta ao contrário.** Monitor para CPU é o erro de
quem desenha isto pela primeira vez, e é ele que a simulação mostra parando. A
paleta lista as peças pelo nome, e não por papel: agrupar entrada e saída
escreveria na tela metade da resposta.

**A AP063 escreve a página no Bloco de Notas, e o Salvar como é a matéria.**
O requisito 3 diz "usando apenas o bloco de notas", e o Bloco de Notas faz
uma coisa que derruba a primeira página de todo mundo: com o tipo
"Documentos de texto", ele acrescenta `.txt` ao nome. A página sai
`contato.html.txt`, o Explorador esconde a última extensão e mostra
`contato.html`, e dois cliques abrem o arquivo como texto. O laboratório
(`PaginaNoBlocoDeNotasLab`) faz as três coisas acontecerem, e a tarefa da
extensão diz quando o nome terminou em `.html.txt`. O Salvar como mora em
`blocoDeNotas.tsx` e entra pela presença de `aoSalvarComo`: na CC-ES008 e na
CC-DG002 o editor continua como era.

Salvar não muda o navegador. A tarefa do navegador compara o que ele mostra
com o arquivo salvo, e só o F5 os junta — é o gesto que todo mundo esquece
na primeira vez e repete pelo resto da vida.

**As ferramentas da AP063 se apresentam em slides, e a tela se reconhece pela
captura.** O requisito 2 pede "ilustração ou multimídia", e o dono da
plataforma escolheu a apresentação: um slide por ferramenta, no PowerPoint da
AP044. A pasta Imagens traz quatro capturas com o nome que o Windows dá a uma
captura — data e hora —, e não "tela do Figma.png": com o nome dizendo de
quê, o slide certo sairia de ler o arquivo. Entre elas estão o Visual Studio
sem o Code, que é a confusão que a teoria nomeia, e o Bloco de Notas.

As capturas são desenhadas (`telasDeFerramentas.tsx`), e não fotografadas,
pela regra das telas da teoria: a licença não comporta captura de programa
comercial. O desenho guarda o que se reconhece e não leva logotipo nem o nome
do programa na barra de título. `FolhaDoSlide` ganhou `desenharImagem` para
isso, e sem ele a imagem continua o retângulo cinza da AP044.

A função se confere pela palavra do trabalho de cada uma — código para um,
desenho de tela para o outro — e por um mínimo de palavras, e não por uma
frase exata: o requisito diz "em frases suas". O mesmo corpo nos dois slides
não conta, porque a frase que fala das duas passaria nas duas. E apresentar
é ir do primeiro slide ao último, com o retrato do que foi mostrado: mexer
depois desfaz a tarefa.

**O laboratório de trilha novo que grava o evento de outro entra em
`motorDoLaboratorio.ts`.** A apresentação da AP063 grava
`apresentacao_concluida`, que é o da AP044, e a página grava
`site_lab_completed`, que é o da AP035. Com a lição no evento, o tipo sai
dela; sem a lição, é o motor que deixa a trilha desempatar.

**A AP064 abriu por partes, e a teoria veio primeiro.** Os oito módulos de
teoria e a prova entraram antes, conferidos pelas travas de currículo, que
olham `getAllSpecialties()` e não só as abertas; a trilha ficou `emConstrucao`
até os quatro laboratórios chegarem. Ela saiu de `anunciadas.ts` para
`ap064.ts` com o pré-requisito AP063 de sempre. As insígnias entraram no PR
que a abriu: semeadas antes, a estante cobraria lugar para laboratório de
trilha fechada.

**E abriu sem as veredas de HTML e de CSS como tranca.** Ela nasceu trancada
atrás das duas quando só se tinha o nome, como a AP063. Os requisitos dizem
outra coisa: a trilha ensina o que usa — o menu, o center e o footer, a
validação em JavaScript, o servidor com banco —, e o pré-requisito dela já
escreveu a página à mão. É a regra de `recomendacoes.ts`: trava só onde a
trilha supõe o que não ensina. As veredas de CSS, de DOM e de servidor ficam
recomendadas, e a trava de "a vereda concluída destrava" passou a usar a
AP049, que supõe programação e não a ensina.

**As folhas corrigidas das trilhas chegaram, e só uma mudou um requisito.**
As treze folhas de trilha voltaram com erros de digitação consertados — letra
de item, espaço sobrando, a palavra hifenizada —, e quase nada disso tinha
chegado à plataforma. Uma mudança chegou: a AP035-3.5 dizia "<i><li>", que o
seed leu como dois elementos, e a corrigida diz "<i></i>". O requisito passou
a ser só o itálico, e o laboratório de HTML deixou de cobrar o <li> como
"exigido pela especialidade". O título corrigido vai ao banco por migration, e
`requisitosOficiais.test.ts` aprendeu a ler os `UPDATE` de título escritos
depois do seed: sem isso, consertar o currículo pela folha reprovaria a trava,
e a saída fácil seria deixá-lo errado.

**Dois laboratórios de trilha não dividem o nome.** O da AP063 se chamava
"Página escrita à mão", como o de HTML da AP035, e na Faixa os dois pins
diziam a mesma coisa. Virou "Página no Bloco de Notas", com o mesmo código —
ninguém perde nada —, e `insignias.test.ts` cobra. As de laboratório de vereda
repetem nome de propósito: é o título da lição, e a descrição diz a vereda.

**A página com validação da AP064 é a mesa da CC-FE004.**
`LaboratorioDaPaginaViva`, em `LaboratorioDeDom.tsx`, é o editor de três
arquivos com o navegador e as ferramentas, sem saber se a lição é de trilha ou
de vereda; a vereda o chama por `LaboratorioDeDom`, e a AP064 por
`PaginaComValidacaoLab`, que grava os requisitos e o `site_lab_completed` com
a lição. As páginas escondidas da conferência moram em `paginasEscondidas.ts`,
para o construtor visual conferir a página que exporta com os mesmos cenários.

O e-mail errado da conferência é **"ana@gmail"**: tem arroba e passa pelo
`type="email"` do navegador, e não passa pela expressão que a lição ensina, que
pede o ponto. Com um e-mail sem arroba o navegador recusaria sozinho, o script
nunca seria chamado, e a tarefa aprovaria uma página sem script. É também o que
derruba o `includes('@')`. O alerta que sai igual nos dois casos é o que sai
sempre, e não conta como conferência.

**O bastidor anota o `alert()`.** A conferência roda sem `allow-modals`, onde
o navegador ignora o alerta calado, e o jsdom não o implementa; o bastidor
guarda o texto em `alertas`, antes de passar a chamada adiante — na prévia a
caixinha abre de verdade. O passo `preencher` enche os campos obrigatórios
vazios, senão um nome obrigatório deixado vazio faria o navegador recusar o
envio antes de o script do e-mail ser chamado.

**O construtor visual da AP064 é um programa, e o que se confere é o arquivo
que ele exporta.** O requisito 5.1 pede a mesma página feita numa ferramenta
gráfica e aberta no navegador. `ConstrutorDeSiteLab` imita o arranjo que o
Wix, o Google Sites e o Webflow têm em comum — blocos à esquerda, a página no
meio, propriedades à direita, Configurações da página e Exportar em cima —, e
`construtorDeSite.ts` guarda o modelo (blocos com texto e estilo) e o que ele
escreve: `index.html`, `estilo.css` e, com o formulário que confere, o
`script.js`. As tarefas leem a página exportada pelos mesmos cenários da página
escrita à mão, nas páginas escondidas de `paginasEscondidas.ts`: o construtor
que escrevesse um formulário sem script passaria se a conferência olhasse o
modelo, e não o arquivo.

Três decisões erram calado se invertidas:

- **a exportação é um retrato.** Mudar a página depois de exportar deixa o
  arquivo baixado para trás, e as tarefas pedem exportar de novo; abrir no
  navegador abre o arquivo, e não o construtor. É o PDF que congela, da
  CC-ES004;
- **o centro é CSS, e não `<center>`.** O requisito diz "usando o CSS", e é o
  que toda ferramenta gráfica escreve: o bloco centralizado ganha a classe
  `cv-centro` e a folha diz `text-align: center` para ela. O `<center>` é cobrado
  na página escrita à mão do requisito 4, e a lição de lá mostra os dois jeitos;
- **o código é só de leitura.** "Ver código" mostra os três arquivos no editor
  da plataforma, e quem escreve neles é o construtor: editável, a pessoa
  consertaria à mão o que a ferramenta não faz, e a lição deixaria de ser a da
  ferramenta.

O bloco novo entra depois do escolhido e já escolhido, e o id dele sai de um
`ref` com o site de agora, e não de dentro de um atualizador de `setState`: o
React pode rodar o atualizador de novo, e a primeira versão escolhia um bloco
que ainda não existia.

**A página dinâmica da AP064 é a mesa da CC-BE001, com um navegador no lugar
do cliente de testes.** O requisito 6.1 pede cadastro de usuário e formulário
de contato "usando PHP ou uma linguagem de sua preferência", e o dono da
plataforma escolheu Node com Express, o servidor simulado da vereda, com o
banco do node:sqlite. `LaboratorioDeServidor` passou a receber a lição de fora
(`definicao`), a trilha no lugar da vereda e `navegador`: a página dinâmica se
usa como um visitante a usaria, clicando no link e enviando o formulário, e o
cliente de testes mostraria o pedido cru. `SiteDinamicoLab` grava o requisito
e o `site_lab_completed` com a lição, como os outros laboratórios de site.

O servidor chega com o banco aberto num arquivo, as duas tabelas criadas e a
função que escreve a página; as rotas do cadastro e do contato se escrevem.
As tarefas sobem o servidor escondido com os pedidos que um navegador
mandaria, em `x-www-form-urlencoded`, e quatro decisões erram calado se
invertidas:

- **a contagem se confere com três cadastros, e não com um**: o "1" escrito à
  mão acerta um e erra três;
- **o que ficou gravado se lê nos bytes do arquivo do banco** no fim do
  cenário (`bancos`, no resultado de `rodarCenario`): a senha digitada não pode
  estar lá, nem em base64, nem em hex, nem de trás para a frente — e o e-mail
  precisa estar, senão "não achei a senha" seria verdade num banco vazio;
- **o e-mail repetido é a recusa que mais ensina**: o banco o recusa pelo
  UNIQUE, e sem tratar o servidor responde 500, que a tarefa nomeia;
- **o apóstrofo do "Zé d'Ávila" é a injeção de SQL** que a teoria descreve:
  com o SQL colado ele fecha o texto antes da hora, e com os pontos de
  interrogação passa inteiro.

O banco na memória grava e esquece ao parar, e a conferência sobe o servidor
de novo para ver o cadastro continuar lá. Sem arquivo de banco nenhum, as
tarefas dizem isso, e não "falta o INSERT", que mandaria procurar no lugar
errado.

**O Node simulado tem `node:crypto`, e as contas são as de verdade.** A teoria
diz que a senha nunca é guardada como foi digitada, e sem crypto o laboratório
só podia dizê-lo em palavras. `cryptoNoNode.ts` tem o `scryptSync`, o
`randomBytes`, o `timingSafeEqual`, o `createHash('sha256')` e o
`randomUUID`, e dá os mesmos bytes que o OpenSSL do Node: um hash gravado por
um servidor simulado é conferido pelo próximo que o laboratório sobe. O Buffer
aprendeu hex e base64 pelo mesmo motivo. Os erros que o Node lança de dentro
do C++ trazem o código e não o escrevem entre colchetes no cabeçalho — o
`timingSafeEqual` de tamanhos diferentes é "RangeError: Input buffers…" —, e
`DO_NUCLEO` marca quais são.

**O navegador fala com o servidor simulado por um bastidor dentro da página.**
O servidor não tem porta de verdade, e o iframe não pede nada a ele. A página
vai para o iframe com um script pequeno (`navegadorDoServidor.ts`) que ouve o
clique no link e o envio do formulário, impede a saída e conta à tela; a tela
manda o pedido, segue o redirecionamento e põe a resposta no lugar. Três
decisões erram calado se invertidas:

- **quem confere o campo obrigatório e o `type="email"` é o navegador de
  verdade**: o envio só chega ao bastidor se ele deixou, como no computador do
  clube;
- **depois do 301, do 302 e do 303 o navegador pede com GET**, e o 307 repete;
  repetir o POST depois de um 303 cadastraria duas vezes quem recarregou;
- **a folha do site vai para dentro da página**, no lugar do `<link>`: o
  iframe não alcança o servidor, e a página sairia sem estilo nenhum.

Voltar e avançar mostram a página guardada; recarregar pede de novo com GET.
Cada pedido do navegador passa pelo mesmo `enviar` do cliente de testes, e por
isso fica registrado com as fontes do servidor que respondeu: a tarefa do
cadastro pelo navegador não vale com o servidor de antes da mudança.

**O projeto escrito do site é um caderno, e o mapa é um mapa.** O requisito 7
pede capa, justificativa, objetivo, conclusão e "todos os elementos
necessários para o desenvolvimento do site". As partes do meio são as que a
teoria do módulo 7 ensina — público, mapa, conteúdo e quem escreve, layout,
tecnologia, domínio, cronograma e quem cuida —, e cada uma tem um lugar no
caderno (`ProjetoDoSiteLab`), porque um editor de texto não tem onde guardar o
mapa como mapa. "Ver o documento" monta a folha que a diretoria lê, e a
revisão vale para o projeto daquela hora: mexer depois a envelhece, pela
regra do sumário que guarda o que leu. Quatro contas erram calado se
invertidas (`projetoDoSite.ts`):

- **o mapa pede caminho, e não link direto**: toda página se alcança a partir
  do Início, por quantos links for. A primeira versão tirava da fila dentro
  do `find` — uma vez por página comparada —, e a página de segundo nível
  ficava solta com o mapa certo;
- **o objetivo não é a justificativa reescrita**, nem o desejo vago com
  enchimento: "mostrar o clube para todo mundo ver na internet" é "divulgar o
  clube" mais comprido. É heurística, e escrita para não reprovar o certo;
- **o domínio fica no nome do clube**, e as duas pessoas da lista estão ali de
  propósito: quem programou e o conselheiro que pagou;
- **o cronograma anda para a frente e testa antes de publicar.**

**Toda tela abre no começo dela.** Num aplicativo de uma página só, trocar de
rota **não** mexe na rolagem: o navegador guarda o ponto em que a pessoa estava
e a tela nova nasce ali. Quem rolasse o painel até as certificações e abrisse
uma trilha chegava na trilha já rolada — emblema, nome e progresso acima da
dobra, e o meio da página como primeira coisa a aparecer. Pior: a rolagem que
sobra não é nem a mesma, porque a página nova tem outra altura — medido no
Chromium, 2500 na saída viravam **2758** na chegada.

O `react-router` não faz isso sozinho, e o `HashRouter` menos ainda:
`ScrollRestoration` só existe nos roteadores de dados (`createBrowserRouter`),
que não é o daqui. Nada estoura, e é por isso que durou: a tela abre inteira,
certa, e no lugar errado — o desbravador conclui que a trilha começa no meio ou
que falta conteúdo em cima. E o sintoma **some de quem vai conferir**: abre-se a
página direto, ela está no topo, e nada parece errado; ele só existe para quem
chegou rolado, que é quem estava usando a plataforma.

`AoTopoAoNavegar` mora no `App`, e é a decisão do `CodigoFonte` pelo motivo
escrito lá: página que esquecesse seria página servida aberta no meio, e a
falta não aparece em lugar nenhum. Já havia começado a acontecer — a
`LessonPage` tinha a conta dela sozinha e as outras doze telas não tinham
nenhuma. (A da lição era outra coisa e continua: é o "refazer", gesto da pessoa
**dentro** da mesma página, e lá suave está certo.)

Três detalhes erram calado:

- **só o caminho, e não a busca.** Trocar um filtro ou uma aba pela query não é
  trocar de página, e jogar a pessoa ao topo a cada ajuste faria ela perder o
  lugar em que estava lendo — o conserto virando o defeito do outro lado;
- **`useLayoutEffect`, e não `useEffect`.** O layout corre antes de pintar. Com
  o efeito comum há um quadro em que a tela nova aparece na rolagem antiga e
  salta em seguida — um pisca que parece defeito, e que aparece justamente nas
  páginas longas, que são as que precisam do conserto;
- **`behavior: 'instant'` escrito, e não omitido.** Omitido, ele obedece ao
  `scroll-behavior` da folha, e o dia em que alguém escrever `smooth` ali a
  troca de página passa a **deslizar** dois mil pixels por um conteúdo que já
  não é o da tela em que se está — e passa a desobedecer a quem pediu menos
  movimento.

E **`history.scrollRestoration = 'manual'`**, senão o navegador devolve a
rolagem antiga *depois* do nosso efeito: o conserto funcionaria para a frente e
falharia no botão voltar, de maneira intermitente, que é a pior forma de falhar
porque tem cara de acaso.

O jsdom não rola nada — `window.scrollTo` não é implementado lá, e
`history.scrollRestoration` não existe —, então a trava confere a **promessa**:
o pedido que o componente faz e com que argumentos, com a propriedade declarada
no teste para a guarda ter o que escrever. Quem viu o defeito foi o Chromium,
como no `float` em item de flex e no `\t` colapsado.

**E a tela que troca sem trocar de caminho chama o mesmo conserto.** A lição
da vereda abre por estado dentro de `/vereda/:code`, então nem a entrada nem
a saída mudam o caminho, e o `AoTopoAoNavegar` nunca disparava ali: quem
terminava uma teoria lida até o fim voltava para a lista da vereda rolada até
a metade, e quem abria uma lição do pé da lista entrava nela pela metade. A
conta saiu do componente para `useAoTopo(chave)`, com os três detalhes
escritos lá, e a `VeredaPage` a chama com a lição aberta. Tela nova que troca
de conteúdo por estado chama `useAoTopo` com a chave do que está aberto — o
`App` não tem como saber dela.

**"Continue aprendendo" é uma fila só, e leva à lição.** O painel lista tudo
o que existe — treze trilhas por família, cinquenta e uma veredas —, e quem
está no meio de três coisas tinha de achar as três ali e, dentro de cada uma,
a lição que faltava. A seção do topo mostra o que está pela metade, da mais
recente para a mais antiga, trilha e vereda misturadas: separadas, "o que eu
estava fazendo?" teria duas respostas em dois lugares. A regra mora em
`lib/continuar.ts`, e a ordem sai do que já é gravado — o `updated_at` da
matrícula na trilha, o `created_at` do evento mais recente na vereda.

O cartão inteiro é um link para a **próxima lição**, e não para a trilha: é o
que ele promete. A próxima é a **primeira por fazer** na ordem do currículo, e
não a seguinte à última feita — quem pulou a lição 1 tem a 1 por fazer. Na
vereda, que abre lição por estado, o endereço ganhou `?licao=<id>`, lido só na
montagem e tirado ao sair: sem isso, recarregar reabriria a lição de que a
pessoa acabou de sair.

**A tela de carregamento é o esqueleto da tela, e a página entra inteira.**
O painel se desenhava aos pedaços: as trilhas logo, e o "Continue
aprendendo" — que mora **em cima** delas — bem depois, empurrando para baixo
a lista que a pessoa já estava lendo, às vezes no instante do clique. Os
contadores trocavam de 0 para o número de verdade, e a colocação no ranking
surgia embaixo do nome. Nada estourava: toda parte terminava certa, e o
caminho até lá era o defeito.

Hoje toda espera é um esqueleto (`components/ui/Esqueleto.tsx`): blocos
cinzas na forma do que vem, com o rótulo para o leitor de tela e o brilho
parado para quem pediu menos movimento. E a tela que depende de várias
consultas espera **todas** antes de se desenhar: o painel, a trilha, a
vereda, a Faixa, o relatório e o perfil. Por isso o "Continue aprendendo" e
as veredas do painel deixaram de buscar os próprios dados — recebem do
painel, que busca uma vez e põe tudo na mesma conta de `pronto`. Gancho novo
no painel entra nessa conta, senão a seção dele volta a chegar atrasada;
`DashboardPage.test.tsx` cobra uma por uma.

O `loading` de um gancho tem de valer para a pergunta de agora. O de
`useMinhasPosicoes` era o `false` da pergunta anterior no quadro em que o
painel descobria que a pessoa participa do ranking, e o painel se desenhava
sem a colocação e voltava ao esqueleto no quadro seguinte. Ele guarda para
qual chave a resposta vale.

A espera é só a primeira: o `recarregar` da vereda e o `refresh` dos
certificados não ligam `loading` de novo, e é de propósito — voltar de um
laboratório não deve apagar a lista para redesenhá-la.

**E o grupo parado oferece o próximo passo.** Só o que está pela metade
deixava de fora quem terminou uma coisa e não começou a seguinte: concluir a
CC-ES002 tirava as veredas de Escritório inteiras da seção, e a CC-ES003,
aberta e esperando, só se achava rolando o catálogo — a seção encolhia
justamente para quem estava avançando. Cada grupo — as famílias de trilha e as
de vereda, **separadas**, porque a trilha de Computação pela metade não diz
nada sobre as veredas de Computação — que não tem nada em andamento oferece a
primeira que dá para começar: liberada, nem começada nem concluída, na ordem
do grupo. Grupo com algo pela metade não oferece nada: dois caminhos para o
mesmo grupo dividiriam a pessoa. E "liberada" é a regra da tela inteira — o
pré-requisito e as veredas essenciais na trilha, as exigidas na vereda —,
porque o cartão que diz "Começar" não pode abrir num cadeado.

O cartão de começar é menor e não tem barra: uma fileira de trilhos em 0% diria
o que a pessoa não fez, que é o contrário de convite. Quem nunca começou nada
vê a seção também, com um começo por grupo — é quem mais precisa de por onde
começar.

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

**A janela do PowerPoint saiu antes da cópia, e o palco já era a cópia.** Ela
morava dentro de `ApresentacaoLab.tsx` — barra de título, as onze guias, a
faixa, a tira de slides, o palco, os bastidores —, tudo privado ao requisito 9
da AP044. A CC-ES011 é a vereda de Apresentações e precisa dela, então
`powerpoint.tsx` saiu pela decisão de `word.tsx`, `excel.tsx`, `explorer.tsx`,
`leitorDePdf.tsx` e `correio.tsx`.

E dentro dela o palco já era um **segundo desenho** do mesmo slide, já
divergido: ele fixava `alignItems: 'flex-start'` onde a tira lê
`imagensAlinhadas`, então um par de fotos desalinhadas aparecia diferente nos
dois lugares. Ele era um segundo desenho só porque precisava de um título
digitável — `FolhaDoSlide` recebe `aoEscreverNoTitulo`, que é a regra do
`aoBuscar` do Explorador, e palco, tira e prévia voltaram a ser um.

O modelo desceu junto, para `apresentacao.ts`: `Modelo`, `Layout`, `Slide` e as
cores dos temas moravam ao lado da apresentação de partida e das sete metas da
AP044, então o tipo de um slide dependia das metas de um exercício. É o encaixe
que `planilha.ts` tinha com `metasDaAp043.ts`. Na mesma volta `planilhaDe`
desceu de `cadernoDoClube.ts` para `planilha.ts`, porque uma planilha de custos
na CC-ES011 a importaria do caderno da CC-ES003.

**O slide mestre é o estilo da CC-ES002 pelo outro lado, e a direta vence os
dois.** É por isso que o requisito 1 exige aquela vereda. A aparência sai de
`SlideMestre` e a formatação aplicada à mão vence ela ao desenhar — e é essa
precedência que faz a lição existir: mexe-se no mestre, **nada muda na tela**,
porque a direta continua lá ganhando. Limpar Formatação não encosta no texto, e
redigitar o slide "também resolve", que é como se perde um slide inteiro sem
perceber. `FolhaDoSlide` recebe o mestre, e não uma tabela de cores: uma fonte
só de aparência, em vez de duas.

**O desalinho não existe num slide: existe na diferença entre dois.** Quem
desenha caixa de texto à mão acerta a posição de um e erra a do seguinte por
alguns milímetros; abra qualquer um, está bonito; passe de um para o outro, o
título pula. Por isso `desalinhoDasCaixas` mede a **diferença** e nunca a
posição: medir um slide aprovaria uma apresentação inteira torta desde que o
primeiro estivesse bom, que é exatamente como ela chega. E a descoberta sai de
ver dois slides seguidos, e não de entrar na apresentação — marcá-la na entrada
premiaria o clique e não a observação.

**A folha desenha igual com imagem boa ou ruim, e é essa a premissa.** Resolução
não aparece no desenho: a foto pequena esticada fica bonita no monitor e
serrilhada no telão, que é por que tanta apresentação chega assim. É a decisão
de `leitorDePdf.tsx` — a folha desenha igual com texto dentro ou sem —, e se a
tela marcasse qual é qual o requisito 4.3 não teria o que demonstrar. Quem
relata a medida é o programa, onde o PowerPoint a relata: o painel de
Acessibilidade, em Revisão, que escreve "contraste insuficiente" e nunca se a
tarefa está cumprida.

**E o ppi da caixa Compactar Imagens é por polegada de slide, não por pixel de
tela.** A primeira conta aqui dividia por 96, e dava 1760 pixels onde o
PowerPoint dá 1173. `POLEGADAS_DO_SLIDE` — 960 pontos a 72 por polegada — é a
ponte entre os dois números que o requisito fala, e com ela os três valores que
a caixa oferece custam coisas diferentes: 96 ppi serrilha, 150 e 220 não. Sem
ela, a escolha seria um número que não muda nada.

**O corpo do slide é uma caixa de texto só, e foi a trava que clica quem
cobrou.** Ele era um campo por tópico, e aí **não havia gesto nenhum para
apagar um**: a meta de seis tópicos por slide era impossível de fechar com o
motor inteiramente correto, que é pior do que uma tarefa que abre verde — uma
dá uma tarefa de graça, a outra deixa quem fez tudo certo olhando uma lista
vermelha sem nada na tela explicando. Uma caixa só é o que um espaço reservado
de conteúdo é, e dela o apagar sai de graça. As linhas vazias **do fim** saem,
porque Enter no fim da lista cria uma que ninguém vê; as do meio ficam, porque
linha em branco entre dois tópicos é escolha de quem escreve.

**As dez informações essenciais são declaradas, e há duas maneiras de carregar
uma.** Medir "perda de conteúdo essencial" lendo a prosa seria máquina frágil
que um dia para de achar o que procura e aprova tudo calada. Declaradas, a
lição pode **dizer** quais são — que é o que um examinador faz: ele não pede
para adivinhar o que considera essencial. E o custo deixa de ser texto no
módulo 7, quando a tabela digitada vira gráfico: procurar as dez no texto
acusaria de perda justamente quem cumpriu o requisito 4.4, então `peloGrafico`
é um campo e não uma exceção escondida numa condição.

**O telão com a luz da sala é da plataforma; o modo do apresentador é do
programa.** Nenhum programa simula projetor, então o botão que acende a luz
mora no painel de tarefas, onde as coisas da plataforma moram — é a decisão do
caderno da CC-ES009. O modo do apresentador é do PowerPoint e fica na faixa. A
mesma régua separou o caderno, que recebe a classificação dos três erros, a
justificativa de cada corte e a abertura da fala: três coisas que o PowerPoint
não tem onde guardar.

**E o painel desce para baixo do palco no celular, inteiro.** Ele é o único
lugar onde o programa relata o contraste, que é o caminho do requisito 2.5:
esconder o painel tiraria a tarefa da tela estreita. É a regra de sempre —
reduzir a tela nunca reduz o que dá para fazer nela —, e é o que a margem de
revisão da CC-ES002 faz do lado dela.

**Cortar slide e cortar palavra são duas contas, e as minhas duas soluções de
referência erraram as duas.** A que encurtava cada tópico nas oito primeiras
palavras jogou fora o "dezenove horas" da saída do ônibus; a que tirava tópicos
até o slide caber em vinte palavras jogou fora a Chácara Recanto Verde e o Pix.
Cortar palavra é **reescrever a linha mais curta**, e não apagar a linha — por
isso as dez essenciais viajam conjugadas com as metas que encurtam, e não só
com a do corte. E o corte entrega slides acima do orçamento de propósito: se
ele já resolvesse as vinte palavras, o módulo 10 abriria verde.

**Trava que mede vocabulário em vez de papel reprova o certo.**
`desenhoDoGrafico.test.ts` procurava o nome `DesenhoDoGrafico` em qualquer
lugar de um arquivo de tela, e reprovou `powerpoint.tsx` por um **comentário**
que diz de onde o desenho vem. Aquela janela não desenha gráfico nenhum. Hoje a
varredura procura a chamada de JSX no código já sem comentários, e a guarda do
apagador olha para o resto do arquivo. O jeito de satisfazer a versão antiga
seria apagar do comentário o nome do lugar onde o desenho mora, que é o defeito
que o aviso do digitalizador já teve.

**Trava cujo custo cresce com o repositório falha com cara de acaso.** Três
delas leem a folha **publicada** — a da marca, a do fundo e a do seletor de
cores do Scratch —, e compor a folha roda o Tailwind sobre o `content` inteiro.
A da marca a compunha duas vezes, uma por `it`, e no dia em que a CC-ES011
entrou as duas passagens cruzaram o limite de cinco segundos: vermelha sem
ninguém ter mexido na folha, passando numa máquina e perdendo noutra, e sem
ninguém desconfiar do código. `folhaPublicada` a compõe uma vez e a guarda, e
as três declaram o orçamento, porque ele é de um passo de build e não de uma
asserção.

**O vínculo entre duas peças não é de nenhuma das duas.** A CC-ES012 é a
vereda de integração: as cinco peças que o requisito 3 pede já foram
ensinadas, cada uma na vereda que o requisito 1 exige antes dela. O que ela
ensina é o que nenhuma podia ensinar sozinha — que as cinco são um conjunto, e
que um conjunto tem **uma** fonte da verdade.

Guardar o vínculo no documento faria `documento.ts` importar `planilha.ts`, e
a CC-ES002 passaria a depender da CC-ES003 por causa de uma vereda que vem
depois das duas. Guardá-lo na planilha seria pior: ela não sabe quem a lê, e é
isso que a torna fonte. Ele é do **conjunto**, e mora em `projetoDocumental.ts`.

**E as peças chegam quase prontas, de propósito.** Produzi-las é o que as
veredas do requisito 1 mediram, uma a uma, e repetir a tarefa aqui mediria de
novo o que já foi medido — é a decisão do módulo 6 da CC-ES004. O que falta em
cada uma é o que a faz parte de um conjunto: o documento não carrega a
identidade nem diz onde estão as outras quatro; a planilha calcula sobre
números digitados; o formulário coleta num formato que a planilha não lê sem
alguém redigitar; o gráfico da apresentação é figura colada; o dossiê não
existe. Nenhuma dessas faltas aparece olhando a peça sozinha, e é isso que
torna cinco arquivos soltos indistinguíveis de um conjunto. Por isso são
**premissas**, com trava própria: consertar uma por engano apagaria a lição
daquele módulo sem reprovar nada.

**`incorporado` lê diferente aqui, e não é contradição.** `ComoChegou` alarga a
`VindoDaPlanilha` da CC-ES011, e o quarto valor é o que o comentário dela nomeia
como "o que nenhuma delas é": digitar o número na peça. Lá `incorporado` é "a
única que acompanha e viaja sozinha", e continua sendo — para a pergunta de lá,
que é "o quadro mostra os números do ano passado?". A pergunta daqui é outra:
"mexer na planilha de controle chega até ele?". Não chega: o que ele acompanha é
a cópia que viaja dentro dele, que é uma segunda fonte. As duas leituras são
verdadeiras, e a distância entre elas é a vereda inteira.

**O `como` do gráfico é do gráfico, e virou segunda fonte por um dia.**
`GraficoNoSlide.como` é onde a CC-ES011 o pôs e de onde a janela do PowerPoint
o desenha; o conjunto guardava uma cópia no número. A derivação do módulo 6
vinculava o gráfico e deixava o número dizendo `imagem`, então o requisito 8
nunca fechava — com o gráfico certo na tela, lendo a planilha, e a conta do
conjunto chamando-o de figura. `comoChegou` pergunta a quem guarda a resposta.

**A conta da identidade pergunta por campo que a peça pode carregar.** Ela
perguntava por valor — "`undefined` não diverge" —, e aí um documento com a cor
certa e **nenhuma** fonte passava. Chave presente com `undefined` é "pode e não
carrega", e isso é divergir; chave ausente é "não tem onde guardar", e aí não há
o que comparar. A planilha carrega cor e mais nada, porque `Celula` tem cor e
negrito, que é o que a guia Início oferece por célula.

**O dono não é um acesso concedido.** `papelDe` inclui a propriedade, então
quem criou a pasta sempre "tem acesso" a ela e aparecia como fora da função — a
conta acusava a pessoa de ter criado a pasta. De quem é o conjunto é o
requisito 7, e é lá que a propriedade passa para a conta que fica no clube.

**Permissão por função é disciplina, e o que a torna conferível é a equipe
declarada.** A nuvem compartilha com pessoas: ela não sabe quem é tesoureiro.
"Por função" se confere comparando quem tem acesso a uma pasta com quem exerce
a função que ela serve — e as duas direções custam, por motivos diferentes:
acesso a mais é a pasta de contas aberta para quem não é dela, acesso a menos é
a tesoureira pedindo o arquivo por mensagem e criando a cópia que diverge.

**O dossiê é o que sai do clube, e o que sai é decisão.** O requisito 3.5 pede
reunir as peças **destinadas a distribuição**, e não as cinco. Juntar a planilha
de controle "porque faz parte do conjunto" entrega às famílias o que o clube
gasta e o nome de cada conselheiro. E reunir se conta por **origem**: o mesmo
documento combinado três vezes dá um arquivo de três páginas sem ter reunido
nada — o número está certo, e não é o número que a tarefa queria.

**A conta do total simula a mudança, porque nenhuma outra o separa.** `=240`
começa por igual, devolve o valor certo e não acompanha nada — é a família do
`=820+910+1180` da CC-ES003, e nenhuma conta sobre o estado de agora o distingue
de `=B3*B5`. A planilha alterada é descartada, pela razão escrita no módulo 2 da
CC-ES003.

**Conjunção redundante não mede nada, e mede errado onde as duas discordam.** A
meta do acesso por função carregava um segundo "a diretoria ainda acha o
conjunto", lido da lista de acesso da raiz. `acessosForaDaFuncao` já cobra isso,
porque a diretoria é a função que a raiz serve — e no dia em que a raiz fosse
dela, o dono não aparece na lista de acesso e a conjunção reprovaria um
repositório certo. Quem mostrou foi a mutação: ela sobreviveu.

**Classe de programa imitado usada na tela e definida em folha nenhuma.**
`.btn-ghost` é o caso que esta casa já pagou: três laboratórios o usavam e ele
não existia em folha nenhuma — saía como texto solto, sem área de clique, sem
erro no console. Escrevendo a CC-ES012 eu inventei oito nomes plausíveis
(`fb-barra-lab`, `fb-bt-lab`, `fb-tabela-respostas`, `fb-recado`,
`fb-tipo-fixo`, `pp-mini`, `pp-mini-numero`, `pp-regua`), com `tsc` e lint
verdes nos oito: no navegador a tela desenha quase certo, a barra sem fundo e a
tabela sem borda, e ninguém estranha porque ninguém sabe como devia ser.

`classesDoPrograma.test.ts` cobra isso. As do Tailwind ficam de fora — são
geradas e são milhares —, e o prefixo sai das folhas, para a janela nova ser
coberta no dia em que nascer. O sufixo numérico é pulado porque o prefixo da
planilha é `pl-`, que é também o `padding-left` do Tailwind: `pl-4` e `pl-bt`
dividem o prefixo e só um dos dois mora numa folha escrita à mão.

Ela achou oito pré-existentes, cada uma usada uma vez só. Sete eram embrulhos
cujo layout vem das peças de dentro, então a classe não pintava nada — e tirar
uma classe que folha nenhuma casa não muda o que se desenha, que é o único
conserto provável sem navegador. A oitava não era neutra: `wd-item` era item de
menu do Word, e `.wd-menu-item` é a classe que `word.tsx` define e que os outros
quatro laboratórios de Word usam. Aquele laboratório tinha nome próprio,
pintando nada, e o teste dele procurava por esse nome — a trava estava amarrada
ao defeito.

**A fileira de abas e a barra de fórmulas do Excel estavam escritas cinco vezes
cada.** A fileira morava em `excel.tsx` para a pasta de uma planilha só e à mão
dentro de quatro laboratórios para as de várias; a barra morava nos cinco e em
lugar nenhum. E as fileiras já tinham divergido no lugar mais visível: o botão
"+" aparecia em duas e faltava nas outras três, então a mesma suíte mostrava
dois Excel conforme a lição. `aoTrocar` entra pela presença do setter, como o
`aoBuscar` do Explorador: sem ele a pasta é de uma planilha só, e prometer o
gesto numa pasta de uma aba seria prometer um clique que não muda nada.

A `BarraDeTarefas` foi a terceira: ela tinha os dois nomes escritos dentro, e a
CC-ES012 abre o construtor de formulários com a planilha. A lista é parâmetro
agora, e mora no **laboratório** — quais programas estão abertos é decisão do
exercício, e não da janela.

**A primeira guia do Word é "Início"; a do Excel é "Página Inicial".** Escrever
a do Excel na lista de guias usáveis do Word não estoura nada: a guia sai
desenhada em cinza, avisando que não faz parte do exercício, e a faixa fica
**vazia** — porque a condição que escolhe o grupo compara com um nome que
nenhuma guia tem. Foi a trava que clica quem achou.

**Lição cujas metas moram em dois programas precisa dos dois abertos.** Duas das
três metas do módulo 5 são fórmulas na aba Controle, e a lição começa no
construtor, que é onde as respostas chegam. Com uma tela só ela era impossível
de vencer com o motor inteiramente correto — e a asserção fraca da trava que
clica ("fechou ao menos uma") escondia isso. Dois programas abertos querem dizer
barra de tarefas, que é a regra do laboratório de compactar da AP041.

**A transferência de propriedade sai da linha de quem recebe.** `SeletorDePapel`
desenha "Proprietário" na linha do dono e **descarta** o `aoTransferir`: no
Drive se transfere da linha de quem recebe, e é por isso que só se transfere
para quem já tem acesso. Pendurado na linha do dono, o único gesto que o
requisito 7 pede não desenhava nada. A caixa ganhou o passo de dar acesso que a
ordem de verdade exige.

**`setState` dentro do atualizador de outro não tem promessa.** O React pode
rodar o atualizador de novo e jogar o resultado fora, e o efeito colateral vai
junto. Nenhuma trava daqui separa as duas formas — a que clica passa com as
duas —, e é por isso que o comentário em `projetoNaPlanilha.tsx` diz que ela
não achou isto: o que decide é a regra, e não um teste.

**Seis superfícies e uma moldura.** As outras veredas abrem **um** programa, e
por isso cabem num componente. Esta abre seis, e um componente com os seis
dentro passaria de duas mil linhas e teria seis assuntos. Cada superfície mora
no arquivo da janela que ela veste; o que fica na moldura é o estado do
conjunto, a lista de tarefas, o aviso e o despacho — que é um `Record`, então a
décima primeira lição não compila até alguém dizer em que tela ela abre.

E os nomes de programa imitado são os **mesmos** das outras veredas — `word`,
`excel`, `powerpoint`, `leitor-de-pdf`, `nuvem`, `formulario-na-web` —, porque a
lembrança do aviso de tela pequena é por programa: nome próprio por vereda daria
seis avisos a quem já tinha dispensado os seis.

**A vantagem da correta se mede na vereda antes de abrir.** A CC-ES012 abriu com
seis questões em que a correta se lia pelo tamanho, a pior com dezenove
caracteres de vantagem — 8,6% das setenta. Diluída no corpus isso não diz nada
sobre o arquivo novo, e é por isso que `qualidade.test.ts` mede cada vereda
sozinha. As seis voltaram a ser afirmações curtas, e a conta foi a zero.

**A CC-ES013 é a primeira vereda em que a base chega suja, e a bruta continua
bruta.** A CC-ES009 e a CC-ES010 entregam a base fechada e arrumada: lá, mexer no
dado é o atalho que as duas existem para recusar. Aqui arrumá-la é o trabalho —
é o requisito 4 —, com uma condição que as anteriores não tinham como cobrar: o
requisito 9 pede a bruta **e** a tratada na entrega, e só entrega a bruta quem
limpou numa cópia. Por isso toda meta de limpeza viaja conjugada com
`brutaIntacta`, que compara a grade inteira — inclusive uma `CONT.VALORES`
escrita ao lado para conferir os sessenta, que já a deixa de ser como chegou.

**A base é o clube da CC-ES009, com folga de um.** Os mesmos sessenta e um
membros, com os nomes, as unidades e as idades de lá, cruzados com um
questionário de transporte — e a trava confere a idade de cada inscrito contra
a base do acampamento. A folga curta é a lição do requisito 4 encostando no 3:
excluir as quatro linhas de quem não respondeu derruba a base para cinquenta e
sete, abaixo do mínimo, e joga fora quatro presenças verdadeiras. As quatro
perdem as **duas** colunas do questionário juntas, e é isso que deixa a média
por grupo de `SOMASE ÷ CONT.SE` certa sem `MÉDIASE` — quem não tem grupo não
entra na soma nem na contagem de grupo nenhum.

**O certo e os defeitos se escrevem separados, e a bruta sai dos dois.**
`MEMBROS` é a base como devia ser; `DEFEITOS` é o que a exportação fez com ela.
Escrever a bruta e a tratada à mão seriam duas cópias da mesma gente, e a
primeira correção de um nome numa delas faria a trava cobrar um conserto que
não existe. E é `DEFEITOS` que diz o que cada conserto devia produzir —
inclusive quando o conserto certo é a célula **vazia**. A tratada se confere
por **pessoa**, nome e unidade, e não por linha: classificar a tratada é
legítimo, e há duas Ana Clara Ribeiro.

**Os quatro comandos de limpeza têm o caminho errado que o Excel tem.** Mover ou
Copiar com a caixa "Criar uma cópia" desmarcada, como ela nasce, só troca a aba
de lugar. Substituir Tudo com uma célula só selecionada procura na planilha
inteira, e sem "célula inteira" transforma o Pedro Aguiar em Pedro Águiar — com
a contagem de trocas parecendo a esperada. Remover Duplicatas compara o que
está escrito, então antes de padronizar não acha a Carla repetida, e com só o
nome marcado apaga uma das Anas. E o cabeçalho "Distância (km)" também tem
"km": quem seleciona a coluna pela letra apaga o do título junto.

Nenhum deles avisa, porque o Excel não avisa; quem avisa é a lista de tarefas.
E o último custou uma decisão: a aba tratada era achada pelo cabeçalho inteiro,
e o "km" apagado a fazia deixar de ser reconhecida — todas as metas da lição
apagavam sem nada na tela explicando. Hoje ela é achada pelo "Nome" em A1, e o
cabeçalho intacto é uma conta própria, que diz o que aconteceu.

**Dois impossíveis, duas decisões.** O 1.250 da Isabela é o único defeito que a
planilha aceita como número — mil duzentos e cinquenta — e puxa a média da
distância da bruta de seis para trinta quilômetros sem nenhuma célula com cara
de errada. Ele tem evidência do certo: ela vem a pé, e a mesma coluna tem outros
números com ponto no lugar da vírgula. O 41 da Ana Clara não tem — pode ser 11
ou 14 —, e o conserto certo é a célula vazia com a linha mantida. Adivinhar 14
reprova, e apagar a linha também.

**A conta confere a aba que ela lê, e não só o resultado.** A mediana da
presença sai **igual** na bruta e na tratada — a bruta só tem a linha repetida
a mais. Conferindo só o número, a conta sobre a base suja passaria, e é
justamente a que a limpeza existe para não deixar alguém fazer. É a terceira
metade da regra da CC-ES003 e da CC-ES009: a função, a aba e o resultado.

**O gráfico lia a conta que atravessa a aba contra a própria aba.**
`pontosDoGrafico` e `pontosDaDispersao` liam pela `valorDaGrade`, cujo acessador
ignora o nome antes da exclamação: uma tabela de `CONT.SE(Tratada!D2:D62;A2)`
resolvia a conta contra a própria aba de resumo, e o gráfico desenhava barras
plausíveis e erradas ao lado de células que mostravam o certo — porque a grade
já recebia a pasta e o desenho não. É o defeito que `contaConfere` da CC-ES009
registrou do lado da conferência, agora do lado do desenho. Os dois leem por
`valorCalculado` com a pasta junto, e sem a pasta a referência a outra aba lê
vazio, que é o que a célula também lê.

**O painel cobra a pergunta no título, e o tipo sai dela.** As regras de tipo
são as da CC-ES009, e não critério novo: linha nunca, porque a base não tem
tempo; pizza só sobre uma coluna de "Quantos", porque média não soma todo
nenhum; dispersão só sobre as duas medidas da tratada. As duas abas de resumo
que faltam chegam prontas, pela decisão do módulo 6 da CC-ES004 — as contas
delas são `CONT.SE` e `SOMASE`, que o módulo 6 já mediu.

**O rascunho da conclusão tinha 560 palavras, e a lição era sobre cortá-lo.** A
meta das duas páginas abria vermelha só porque a parte do "não permitem
afirmar" estava vazia; o rascunho cabia, e a lição de "duas páginas é o limite"
não tinha o que ensinar. Nenhuma trava de motor sentiu — quem viu foi a trava
que clica, lendo a régua de palavras. Hoje o rascunho reconta a limpeza e o
painel, que é como a primeira versão de todo relatório sai, e a premissa tem
trava própria.

**Duas conjunções das metas eram redundantes, e a mutação as achou.**
`nomesIntactos` repetia o que `colunaCerta` já cobra — a linha precisa designar
alguém que existe, e o Pedro Águiar não existe —, e `todoMundoNaBase` nas metas
dos impossíveis e das ausências repetia o que as próprias contas já exigiam da
linha delas. Saíram, e a guarda contra apagar alguém por engano foi para onde
ela significa alguma coisa: o "sem estragar o resto" da primeira meta de
número, que agora conta as sessenta e uma pessoas.

**O editor de design é um arranjo, e não uma marca.** A família de Design
abre um programa de desenho em quatro das seis veredas, e o desbravador pode
encontrar o Canva, o Figma ou o Inkscape. O que os três têm em comum é o
arranjo — prancha no meio, pranchas e camadas à esquerda, propriedades à
direita, barra de alinhar em cima —, e é ele que `editorDeDesign.tsx` desenha.
É a decisão do editor de código, pelo motivo escrito lá. A janela nasceu na
CC-DG001, **antes** de a cópia existir, pela decisão de `word.tsx`.

Ela guarda só o estado **da tela** — prancha à vista, seleção, menu aberto,
simulação de visão — e o histórico do Ctrl+Z, que é do programa em todo
programa. O arquivo é do laboratório: chega por `arte` e sai por `mudar`. O que
a pessoa viu sai por `aoVer` e `aoMedir`, e quem decide se aquilo conta para
alguma tarefa é o laboratório. Os dois avisos vão por ref: com a função na
lista de dependências, o efeito avisaria de novo a cada desenho.

**Cada princípio é uma conta, e a análise usa a mesma.** Hierarquia,
contraste, alinhamento, proximidade, repetição e espaço negativo são funções
de `design.ts`, e a lição que manda **criar** hierarquia no cartaz e a que
manda **julgar** a hierarquia de três peças prontas chamam a mesma. Uma conta
por lição divergiria na primeira, e a peça "bem resolvida" da análise passaria
a ser julgada por uma régua que o laboratório de refazer não usa. Por isso o
veredito da análise não está escrito à mão em lugar nenhum: a lição guarda a
classe de cada peça, e `arteDoClube.test.ts` confere que a bem resolvida passa
nos três, que a mal resolvida falha nos três, e que a discutível falha em um.

E quando falha, o elemento apontado tem de ser **o que falha**. Dizer que o
contraste do campori falha apontando o rodapé acerta a conclusão e erra o
lugar, e o lugar é o que se mostra ao examinador.

**O texto quebra pelo modelo.** `linhasDoTexto` quebra cada bloco com a
largura média do caractere de cada família, e o editor desenha **essas**
linhas, uma por elemento. Deixar o navegador quebrar daria uma altura na tela e
outra na conta, e a lição de proximidade mediria vãos que a pessoa não está
vendo. A largura por família é medida e não chutada: sem ela, trocar Times por
Verdana não mudaria a altura do bloco, e a lição de tipografia — que é sobre
isso — teria uma prancha que não reage.

**A simulação de daltonismo é a de Machado, em luz linear.** A matriz de
deuteranopia que circula pela internet, aplicada direto ao hexadecimal,
escurece o verde e clareia o vermelho: o par da escala da cantina, que quem tem
deuteranopia de fato confunde, saía da simulação a 3:1 — a lição mostrando o
problema resolvido justamente onde ele mora. É linear também que o
`feColorMatrix` trabalha por padrão, então o mesmo número serve à conta e ao
filtro da tela, e `arteDoClube.test.ts` confere que o verde e o vermelho de lá
viram a mesma cor depois dela.

**A prova de impressão é um modelo, e diz que é.** A fronteira de verdade do
que a tinta alcança depende do papel e da máquina. `foraDaGama` marca as cores
muito saturadas e de luminosidade média nas regiões em que a luz vai mais
longe que a tinta, que é o aviso que os programas de edição dão; a teoria
escreve que a prova é aproximação, e o que ela garante é dizer **qual** cor vai
perder o brilho.

**A peça desenhada leva a posição inline.** A tela de análise é da plataforma
e desenha a peça sem a folha do editor; com a posição só na folha, o campori
saiu com todos os blocos empilhados embaixo da foto. Quem viu foi o Chromium —
no jsdom não há layout para empilhar. Da mesma olhada: o título do campori
estava na metade escura da foto e se lia, e a peça "discutível" parecia bem
resolvida. Desceu para a metade das chamas, que é onde a medida dizia que ele
some.

**O medidor relata, e mede o que está à vista.** Ele grava a medida quando
mostra um texto, e não num botão a mais: abrir o plugin e clicar no texto é
medir, como num medidor de verdade. E diz a razão, o mínimo para aquele
tamanho de letra e se fica acima ou abaixo — nunca "tarefa cumprida".

**Clicar numa peça de uma seleção maior fica só com ela, e decide no soltar.**
Depois do Ctrl+A e do Alinhar do módulo 2, as oito linhas do aviso ficavam
selecionadas, e clicar numa delas na prancha não estreitava nada: o aperto
mantinha a seleção quando a peça já estava nela, para arrastar o grupo
inteiro. O Y digitado em seguida ia para as oito, e o aviso virava uma pilha
de texto num lugar só — a tarefa de proximidade era impossível pelo caminho
natural, e a trava que clica não sentia, porque escolhia as linhas pela lista
de camadas. Hoje o aperto continua sem estreitar, e o soltar sem arrasto fica
só com a peça clicada, que é o que todo editor de desenho faz.

**Linha encostada na entrelinha não está em cima da outra.** "Até ficarem
quase coladas", como o passo a passo diz, punha as caixas das linhas quatro
pixels uma sobre a outra — e a entrelinha é ar, não letra: na tela nada se
tocava. `textosSobrepostos` media pela caixa inteira, acusava encavalar, e as
duas tarefas do módulo ficavam vermelhas sem nada explicando por quê. Ele mede
pela caixa da tinta agora (`caixaDaTinta`), sem a meia entrelinha de cima e a
de baixo.

**A ferramenta de forma desenha em cima de outra forma, e arrastar dá o
tamanho.** Com a Elipse na mão, apertar sobre uma forma que já existe não
fazia nada: a de baixo engolia o clique para se deixar escolher, e o círculo
menor por cima do maior — o primeiro passo do logotipo da CC-DG002, e do
símbolo da Ipê — não aparecia. Hoje o aperto desenha onde estiver, e o arrasto
dá a caixa, como em todo programa de desenho; o clique sem arrasto continua
deixando o tamanho padrão, e o arrasto inteiro é um passo só no Ctrl+Z.

**O traço fino tem faixa de toque.** A trilha da CC-DG002 tem 2 px, e só um
clique em cima do pixel a escolhia: dois pixels ao lado caía na placa
embaixo, e a espessura digitada em seguida engrossava a placa. Todo caminho
ganha uma faixa invisível de `ALCANCE_DO_TRACO` pixels de tela em volta da
linha, qualquer que seja o zoom — no dedo, sem ela, a trilha nem se escolhia.

**E o segundo Ctrl+V desce mais doze.** Colar três vezes empilhava as três
cópias no mesmo ponto, e a tela mostrava uma só — a página de usos incorretos
do manual da CC-DG004 pede três lado a lado. A cópia desce de doze em doze até
não cair exatamente em cima de nada; em outra prancha, a primeira continua no
mesmo lugar.

**Arrastar no vazio desenha o laço.** Escolher vários objetos pedia Shift +
clique um por um, ou a lista de camadas, e as lições de alinhar e distribuir
pedem quase sempre vários. O laço começa no vazio da prancha **e** no da mesa
em volta dela — numa peça com fundo do tamanho da prancha, a mesa é o único
vazio que existe, como em todo editor de desenho —, e o Shift soma ao que já
estava. `objetosNoLaco`, em `design.ts`, pega o que fica **inteiro** dentro,
como no PowerPoint e no Inkscape, e não o que ele toca: com "tocou, pegou", o
fundo entraria em todo laço, e o Alinhar seguinte alinharia as linhas pela
borda dele. O grupo entra inteiro ou não entra, e a guia do examinador fica
de fora, como no Ctrl+A. No dedo o arrasto rola a mesa, o navegador cancela o
ponteiro e o laço some sem escolher nada.

**Os três programas de criação mostram o programa inteiro.** O editor de
design nasceu com cinco menus, o de foto com seis ferramentas e o diagramador
com três, e quem saía dali e abria o programa do clube achava dez menus de
trinta itens e uma coluna de vinte ferramentas que nunca tinha visto. É a
decisão das faixas do Office, trazida para o design: os menus inteiros e a
coluna de ferramentas de cada um moram em `menusDeCriacao.ts`, que é dado, e
as peças que os desenham — barra de menus, coluna de ferramentas com as cores
de preenchimento e traço embaixo, aba do documento e réguas — em
`suiteDeCriacao.tsx`, uma vez para os três. A janela entrega os comandos dela
**por rótulo**: o item que casa age, no lugar em que o programa o põe; o que
não casa avisa que existe no programa de verdade e não faz parte do exercício.
O que a janela tem e a lista não traz (os SVG para reabrir) entra logo depois
do último comando que casou, e nunca some.

Isso inverteu a regra da presença do setter **nos menus**: sem `aoExportar`, o
Exportar continua no menu Arquivo e avisa, em vez de o menu sumir. A regra
continua valendo para o que só faz sentido com o laboratório por trás — a
alça de preenchimento, a caixa de pesquisa do Explorador. Três decisões erram
calado se invertidas:

- **atalho só se escreve no item que funciona.** O dado traz os atalhos do
  programa de verdade, e a barra só os mostra no item que a janela faz agir:
  "Ctrl+N" ao lado de Novo abriria uma janela do navegador. Foi assim que o
  Shift+Ctrl+I de Inverter seleção apareceu escrito no editor de foto sem
  nada no teclado — hoje ele inverte;
- **o rótulo não se repete no mesmo menu**, senão o comando casa com o item
  errado. `suiteDeCriacao.test.tsx` confere;
- **a cor e a régua não são da janela.** As peças `cr-` leem a cor de
  destaque de `--cr-acento`, que cada janela declara, e a coluna vira fileira
  no celular por uma regra **na folha de cada janela**, dentro do corte de
  largura dela: os três cortam em larguras diferentes, e uma regra só viraria
  fileira dentro de uma janela ainda em colunas.

A régua é presa à prancha e começa no zero dela; no diagramador, a sangria
sai com número negativo, como nos programas de verdade. Ela não recebe
clique, senão engoliria o laço de quem começa a arrastar rente à borda, e
Ctrl+R a liga e desliga — o programa toma o atalho antes de o navegador
recarregar a página. O menu do editor de foto passou a se chamar
**Selecionar**, que é o nome nos programas de foto em português.

**A fonte se escolhe vendo a fonte.** A lista de famílias era um `<select>`,
e o `<select>` nativo escreve toda opção na letra do sistema: "Georgia —
serifada" e "Impact — decorativa" saíam iguais, e quem escolhia escolhia pelo
nome — o contrário do que a lição de tipografia pede. `SeletorDeFonte` desenha
cada nome na própria fonte, agrupado pela classificação (que deixou de ser
sufixo e virou o título do grupo), com uma prévia em cima: o texto que está
selecionado na prancha, escrito na fonte sob o ponteiro, sem mudar nada até o
clique. É um combobox: abre na seta, a caixa de procurar acha por nome e por
classificação, as setas andam, Enter escolhe e Esc fecha devolvendo o foco. As
contas moram em `listaDeFontes.ts`.

**A CC-DG002 desenha forma nova, e o editor ganhou o vetor de verdade.** A
CC-DG001 arruma peças que chegam prontas; esta desenha. As ferramentas entraram
na janela compartilhada, e não num segundo editor — a caneta, a edição de nós,
as três booleanas, o grupo, o traço com extremidade e o texto em curvas —,
porque a vereda de identidade visual vai abrir o mesmo programa. O modelo mora
em `vetor.ts`: nó com as alças em coordenada absoluta, curva cúbica, e nada
mais. Alça relativa ao nó economizaria uma soma e obrigaria cada leitor a
lembrar de que lado ela está.

**As booleanas achatam a curva antes de cortar.** Recortar curva contra curva
de forma exata é um problema que nenhuma biblioteca compatível com a AGPL
resolve; o `polygon-clipping` (MIT) recorta polígonos. O contorno é achatado em
dezesseis passos por curva, e o resultado volta como nós de canto. Na tela não
se vê, e o que a lição mede é a silhueta, não os nós: quem passa uma lua pela
subtração recebe a lua certa. O preço é que ela sai com mais nós que a de um
programa comercial, e `semPontosNaReta` tira os que sobram no meio das retas,
que são os únicos que se veriam ao editar.

**Subtrair corta a de baixo pela de cima, e o clique não decide.** No
Illustrator e no Inkscape é a ordem das camadas que manda, e a lição de lua
existe para mostrar isso: quem selecionou na ordem "certa" e viu a lua sumir
precisa aprender a olhar a lista, e não a clicar de novo noutra ordem.

**A forma que a meta cobra se compara por silhueta normalizada.** Desenhar a
lua um pouco maior ou noutro canto da prancha não é errar a lua, e conferir por
coordenada reprovaria quem desenhou certo em outro lugar. `coincidencia` é a
razão entre interseção e união das duas silhuetas, depois de levar cada uma à
origem e à mesma largura — escala **uniforme**, senão esticar passaria por
manter a proporção, que é o requisito 5 inteiro. O limiar do logotipo, 0,8, é
medido: um traçado humano erra dois a quatro pixels por borda, e isso dá 0,85.
Um limiar de 0,95 faria a lição medir mão firme.

**O texto vira curva letra por letra, e não pela linha inteira.** O `opentype.js`
(MIT) desenha a linha aplicando as substituições da fonte, e a Space Mono traz
uma que ele não implementa — o caminho da linha inteira estoura. `charToGlyph`
por letra não passa por elas, e uma fonte monoespaçada não tem ligadura que
mude o desenho. E os contornos de fonte TrueType nem sempre trazem o comando de
fechar: um novo `M` fecha o anterior, e o fim fecha o último, senão o O sai sem
o furo.

**Só converte a fonte cujo arquivo a plataforma tem.** É a Space Mono, que já
mora em `public/assets/fonts/` para o PDF. Converter Arial pediria embutir a
Arial, que não é livre; o editor recusa dizendo que o arquivo da fonte não está
no computador, que é exatamente o que um programa de verdade diz — e é a lição
do módulo 6 acontecendo do lado de cá.

**O nome do clube em curvas é gravado, e uma trava refaz a conta.** As metas
precisam do caminho que a conversão produz para provar que a meta fecha, e
converter no teste de motor exige baixar e analisar a fonte em cada execução.
`nomeDoClubeEmCurvas.ts` guarda o `d` que a fonte de verdade desenha, e
`nomeDoClubeEmCurvas.test.ts` converte de novo e compara: trocar a fonte ou o
texto sem regerar o arquivo reprova ali, e não em silêncio numa meta.

**O SVG exportado é para ser lido.** Um elemento por linha, o `id` e o nome da
camada em cada um, números curtos e caminhos em comandos absolutos. É o
requisito 7: abrir no editor de texto e **achar** a forma. Um SVG minificado
numa linha só, que é o que muito programa exporta, faria a lição ser sobre
achar agulha. A guia do examinador não sai no arquivo, porque é dele e não do
desenho.

E ler o arquivo de volta **recusa** o que não entende, dizendo em qual
elemento. Abrir vazio seria a pior resposta possível a quem acabou de apagar
uma aspa: o desenho some, e a pessoa conclui que mudar o número apagou tudo.

**O editor de texto edita só quando o laboratório deixa.** `aoSalvar` liga o
modo de escrever, pela regra do `aoBuscar` do Explorador: na CC-ES008 o CSV
continua só de leitura, pelo motivo escrito lá, e aqui o SVG se escreve. Os dois
leem a mesma pasta do laboratório, e é essa travessia que mostra o efeito do
número mudado. Exportar de novo **escreve por cima**, como em todo sistema: a
mudança feita à mão some, e a teoria diz isso.

**A caneta e os nós medem a prancha pela caixa dela.** No jsdom a caixa mede
zero, e a trava que clica passa com coordenada de prancha direta. Quem conferiu
a escala foi o Chromium, a 390 px de largura com o zoom em 84% — e o primeiro
roteiro errou por clicar fora da tela depois de o campo de Y rolar a mesa, não
por defeito do editor.

**A CC-DG003 trata foto, e o motor é de pixel de verdade.** Ela abre outro
programa — pontos, e não formas —, e por isso o editor de foto é arquivo
próprio, `editorDeFoto.tsx`, e não a janela de design com mais botões. O motor,
`raster.ts`, é feito de funções puras sobre `Uint8ClampedArray`: girar,
recortar, reamostrar, ajustar, carimbar, selecionar por cor, máscara. Nada
nele toca canvas, e é por isso que as metas se conferem sem navegador.

**A perda se mede, e não se declara.** O JPG daqui é um JPG pequeno de
verdade — blocos de 8×8, a transformada do cosseno, as tabelas do anexo K,
cor em 4:2:0 —, e o tamanho sai dos coeficientes que sobram. A "perda
perceptível" é uma semelhança estrutural em janelas de 8×8. Sem isso, "reduzir
sessenta por cento sem perda perceptível" seria um número escolhido por nós,
e baixar a qualidade até 5 passaria pela tarefa. O WEBP é premissa
declarada — o JPG vezes `FRACAO_DO_WEBP` mais o canal alfa — porque o
formato de verdade não cabe aqui, e a trava confere que a premissa continua
dizendo o que a lição diz.

**A foto leva a cena consigo.** Girar e recortar mudam onde está a barraca na
grade de pixels, e as metas precisam achá-la depois — "a barraca inteira no
quadro", "só a garrafa saiu". Cada imagem carrega o `mapa` afim da cena, que
os dois gestos compõem, como uma câmera grava a orientação no arquivo. Medir
por coordenada fixa reprovaria quem recortou com dez pixels de diferença.

**A foto chega com todos os defeitos, e cada lição parte do conserto da
anterior.** Torta, escura, acinzentada, azulada e com uma garrafa no chão, como
o celular a tira. O módulo 3 recebe a foto nivelada e o 4 a ajustada — mandar
refazer o recorte para poder ajustar a luz ensinaria que o trabalho anterior
não conta. É o campo `documento` da CC-ES002 outra vez.

**Três medidas que erravam pelo caminho óbvio.** O horizonte se lê em duas
colunas perto das bordas, e não no meio — no meio fica a copa da árvore, e a
sonda achava folha em vez de serra. O remendo se distingue pela **aspereza do
miolo** da área da garrafa contra a da grama: o desvio de uma caixa inteira
aprovava a mancha de pincel verde, porque a borda dela com a grama já dava
variação. E "o resto intacto" **conta pixels mudados**, e não a diferença
média: espalhada pela foto inteira, a média diluía uma pincelada de duzentos
pixels até ela sumir.

**A luz não tem teto, e o estouro é que é.** "Clarear até a luz da tarde" tem
mínimo e não tem máximo, porque quem passa do ponto passa estourando, e o
estouro já tem conta própria. Um teto de luminosidade média reprovaria uma foto
certa de dia claro.

**O diálogo de exportar não avisa que o JPG perde a transparência.** O
programa de verdade avisa em letra miúda, às vezes; o daqui não avisa, porque é
a lição do módulo 6 inteira: o fundo voltar branco no cartaz é o que se
descobre exportando. Avisar poria a resposta na nossa tela, que é a regra do
painel de Problemas e da régua de status.

**A pasta é do laboratório, e exportar com o mesmo nome escreve por cima.** É
o que torna verdadeira a tarefa de guardar o original — e o módulo 8 e o 10
cobram que ele continue lá. O diálogo diz que o nome existe e troca o botão
para "Substituir", como todo sistema; não impede.

**De quem é uma imagem se decide no caderno, e não no editor.** O requisito 6
é a decisão antes de baixar, e nenhum programa de foto tem onde guardá-la. Por
isso o módulo 9 é tela da plataforma inteira, como o módulo 8 da CC-ES008.

**Tela da plataforma dentro da moldura ia sobre a mesa clara.** A moldura
pintava tudo de `#E6E6E6`, que é a mesa de um programa de escritório e fica
coberta pela janela imitada. Tela da plataforma não cobre nada: os cartões são
translúcidos e o texto é quase branco, medido contra a base do moiré. Sobre o
cinza claro eles viravam um véu com letra branca — o caderno da CC-ES009, o da
CC-DG002 e o módulo 8 da CC-ES008 saíram assim por semanas, e nada estourou.
Quem viu foi o Chromium, abrindo o caderno desta vereda. Com `imitaPrograma`
falso o fundo agora é a base do moiré, e a trava amarra a cor à folha.

**No celular o corpo do editor rola inteiro.** Numa coluna de flex a barra de
ferramentas, que rola de lado, aceitava altura zero e sumia, e o painel de
ajustes empurrava a foto para cima dela. Nenhuma faixa encolhe ali: a mesa tem
altura própria, e o resto desce.

**A CC-DG004 constrói uma marca só, e é a da unidade Ipê.** O requisito 4
manda criar a identidade de uma unidade, projeto ou evento, e as nove lições
são etapas da mesma marca: o conceito, os dez rascunhos, o símbolo, as três
versões, a paleta, a proteção, as aplicações, o manual e a defesa. Cada lição
parte de onde a anterior chegou — o arranjo do `discoDoClube()` da CC-ES001
e do caderno da CC-ES003, pelo motivo escrito lá. A marca que a pessoa
defende diante do examinador é a dela; o que a vereda ensina é o caminho.

A copa é roxa, e não amarela. O ipê-amarelo seria o mais famoso, e amarelo
sobre branco dá 1,8:1: a versão colorida não passaria na conta de contraste da
marca no crachá, e a lição de versões teria de começar pedindo outra cor.

**A marca se acha pelo nome do logotipo.** Ela é um grupo com o texto "Ipê" e
pelo menos uma forma. Reconhecer pela silhueta falharia justamente nos usos
incorretos, que são a marca deformada; reconhecer pelo id falharia em toda
cópia colada, que ganha id novo. E um grupo com uma marca dentro é peça, e não
marca: a assinatura agrupada com o título de um cartaz continua sendo achada.

**Uso incorreto é medida, e não rótulo.** Esticada (a proporção do símbolo muda
mais de 4%), cor fora da paleta (preto e branco valem sempre), sem contraste
(a régua da marca é 3:1, a do texto grande), fonte trocada e vizinho na área
de proteção. Um "X" desenhado ao lado de uma marca intacta não ilustra nada.
Na página dos incorretos as marcas ficam lado a lado e invadiriam a área uma
da outra — cada exemplo ganharia de graça o defeito da proteção —, então ali
a vizinha não conta como invasão.

**A área de proteção é fração da altura do símbolo, e o fundo não invade.** Em
pixels ela serviria a um tamanho só. O que cobre a área inteira é fundo — a
cor da camiseta, a foto do post — e a marca pousa nele; o que entra pela
metade é vizinho. A borda da peça também conta.

**O tamanho mínimo declarado fica entre o medido e o dobro dele.** O medido é
o maior entre a largura em que a letra chega a 7 pixels e a em que a parte
mais fina do símbolo chega a 1,5; na Ipê é a letra que manda, com 38. Abaixo
do medido o mínimo permitiria uma marca ilegível; acima do dobro, proibiria a
marca no crachá, onde ela cabia.

**O editor ganhou copiar e colar, e o grupo passou a escalar.** Aplicar uma
marca é levar a mesma assinatura de prancha em prancha em tamanhos e cores
diferentes, e o editor não fazia nem uma coisa nem outra. Colar na mesma
prancha desloca a cópia doze pixels, senão ela some em cima da original e
parece que nada aconteceu. O grupo escala **por igual** pela largura — a letra
e o traço vão junto —, e `redimensionar` continua recusando o grupo: largura e
altura soltas obrigariam a escolher entre esticar a letra e mudar o corpo.
"Recolorir tudo" é o caminho até a versão de uma cor, e "Nova prancha" com
"Nome da prancha" é o caminho até as páginas do manual.

**Os rascunhos são à mão, e a plataforma só os registra.** Ela não tem como ver
papel. O que o caderno guarda é o que o requisito 7 pergunta: a ideia de cada
um, qual seguiu, e um motivo **próprio** para cada descarte — a mesma frase
nove vezes não justifica nenhum. Na defesa, o descarte contado não pode ser o
que seguiu, e o que ele ensinou não pode ser o motivo do caderno copiado.

**A CC-DG005 diagrama em milímetros, e o motor é dela.** O editor de design
mede em pixels de tela, e uma gráfica fala em milímetros, pontos e ppi: a
sangria são 3 mm, a letra do corpo é 9,5 pontos, a foto pede 300 ppi no
tamanho impresso. `diagramacao.ts` é outro modelo — malha, estilos de
parágrafo, quadros encadeados, página-mestre e o PDF com as opções da
gráfica —, e `diagramador.tsx` é outra janela, pela razão do editor de foto:
são pontos de outro programa, e não a janela de design com mais botões.

**O texto corre de quadro em quadro, e é por isso que o excedente existe.** A
matéria é uma só, os quadros têm ordem, e o fluxo quebra cada parágrafo na
largura do quadro com a largura média da família — a mesma decisão do
`linhasDoTexto` da CC-DG001, para a conta e a tela verem as mesmas linhas.
A foto **empurra** o texto: o quadro pula a faixa que ela ocupa, mais dois
milímetros de contorno. Sem isso, pôr a fogueira nas duas colunas não
mudaria nada no fluxo, e o "+" vermelho do módulo 3 seria enfeite. A matéria
foi medida para caber em seis quadros e não em cinco com a fogueira posta:
o quadro que falta na página 4 é a lição, e uma matéria curta demais a
apagaria sem reprovar nada.

**O ppi efetivo é do tamanho posto, e a escala é a de preencher.** A foto
enche o quadro sem distorcer, então a escala é a maior das duas razões e o
que sobra é cortado. Com a menor, um quadro largo e baixo daria à foto mais
ppi do que ela tem no papel. É a conta da CC-DG003 aplicada à página, e os
dois números da foto da unidade — 137 na largura da página, 285 numa
coluna — são a lição de resolução inteira.

**Número digitado e número de campo convivem, e é o defeito do módulo 4.**
Ligar o número automático na mestre não apaga os três que alguém digitou, e
a página sai com dois números um em cima do outro. A meta cobra as duas
metades — o campo ligado **e** nenhum digitado —, e a capa sem mestre é uma
terceira, porque com a mestre A ela sai com o número 1 por cima da foto.

**O PDF é retrato, e a sangria dele não inventa foto.** Exportar com 3 mm de
sangria um documento sem sangria dá 3 mm de branco em volta da capa: a meta
lê a sangria do PDF **e** a do documento. E o retrato envelhece como o da
CC-ES002: o PDF de antes de uma correção não vale pelo de depois.

**A gráfica é tela da plataforma, e a tabela dela é para aprender a ler.** O
requisito 5 manda consultar uma gráfica de verdade, e a plataforma não tem
como ver a resposta. A tabela de serviços da Gráfica Cerrado mistura o que se
pede do arquivo com o que ela não aceita, e a meta compara por **conjunto
igual**: marcar todas as exigências da lista passaria por quem leu, e não
leu. A gramatura vale por faixa, e não por um número — capa em 250 ou 300,
miolo em 75, 90 ou 120 —, porque a tabela oferece mais de um papel certo.

**O quadro se arrasta, e a borda encaixa na guia.** O diagramador escolhia o
quadro no clique e não o movia: a posição só mudava pelos campos, e quem
arrastava a foto até a coluna via a foto parada. Hoje ela anda com a mão, e
cada borda é puxada para a guia de coluna, a margem ou a linha da sangria
mais perto, a seis pixels de tela — a tolerância de `naMalha`, meio
milímetro, é menos que um pixel, e sem o ímã a malha só se alcançava pelos
campos.

**E a mesa recebe o foco no clique.** Clicar na página não dava o foco a nada,
e o Delete e o Ctrl+Z de quem acabou de escolher um quadro caíam no corpo da
página, longe da janela: "exclua o quadro do clipart" só funcionava pelo menu.

**O passo a passo do ppi dizia o que não funciona.** "Diminua a largura até
passar de 240" — e a foto enche o quadro, então quem decide a escala é a
maior das duas razões: com a altura parada em 70 mm, a foto da unidade ficava
em 174 ppi em qualquer largura. O passo manda pôr a largura de uma coluna e
apertar **Ajustar altura à foto**, que é o botão que a teoria já ensinava.

**A prova de cores reaproveita o `foraDaGama` da CC-DG001.** É o mesmo
modelo, com o mesmo aviso de que é aproximação, e as cores que perdem o
brilho na prova são as que ele marca. Escrever outra lista à mão para esta
vereda daria duas respostas para a mesma pergunta.

**A CC-DG006 não ensina programa nenhum, e por isso não tem janela nova.**
As quatro peças do requisito 3 já foram ensinadas, cada uma na vereda que o
requisito 1 exige antes: o símbolo no editor de vetor, a foto no editor de
pontos, o convite no programa de diagramação e o post no editor de design.
O que ela ensina é o que liga as quatro, e `projetoDeDesign.ts` guarda só
isso — a proposta aprovada antes, o símbolo que é o mesmo nas duas peças, a
origem de cada imagem, as versões, a pasta e o retorno. É a decisão do
`projetoDocumental.ts` da CC-ES012, pelo motivo escrito lá. As janelas ganharam
o que todo programa de verdade tem e o projeto precisou: a prancha muda de
tamanho para os formatos do feed, e o diagramador põe imagem vetorial e
acrescenta parágrafo.

**A versão descartada sai do arquivo, e não de uma lista.** O requisito 4 pede
apresentar as versões descartadas e a razão de cada uma, e uma lista escrita à
parte seria contar um processo, e não mostrá-lo. As versões são as pranchas
do arquivo que não são as duas peças finais: a primeira ideia do símbolo e o
post encolhido, que só existem porque alguém duplicou antes de refazer — e é
por isso que a meta do post cobra a prancha guardada.

**O post encolhido é o convite com outra largura, e é a lição inteira.**
Proporção de folha A5, que nenhum feed usa; a letra do papel, que no celular
chega a sete pixels; e o parágrafo inteiro. O post adaptado perde a hora no
corte — e é a hora que o público aponta no módulo 8. Essa premissa tem trava
própria: um post de referência que já trouxesse a hora apagaria o retorno sem
reprovar meta nenhuma.

**O post se mede pelo que sai nele.** Trocar o tamanho da prancha não move
nada, como em todo programa de desenho — e do convite em A5 para o quadrado
de 1080, o crédito miúdo e o clipart do pé ficam inteiros abaixo da borda,
cortados e invisíveis. Contados, eles deixavam "Letra de celular" vermelha por
um texto que não aparece na tela nem no arquivo exportado. As metas do post
leem `oQueSaiNoPost`: o que toca a prancha. O que está meio dentro continua
contando, porque esse aparece cortado.

**O retorno muda a peça, e o registro sozinho não fecha.** Cada comentário que
pede mudança traz a conta que diz se a peça o atende; elogio, gosto e opinião
de quem não é do público não trazem conta nenhuma, e por isso não fecham a
meta. Registrar "pus a hora" sem pôr não muda o post, e pôr a hora num
parágrafo que estoura as trinta palavras quebra o que a lição anterior fechou.

**Foto com `resolucao` é desenhada ponto a ponto.** O campo existe para a
imagem de poucos pontos da CC-DG002, cujo serrilhado é a lição. Posto numa
foto de 1640 pontos, o editor tentou desenhar dois milhões e setecentos mil
quadrados e o teste que clica morreu sem memória. A foto do post não o leva.

**O diálogo da nuvem também sobe no celular.** A caixa de mover ficava
centrada com o Concluído debaixo da cápsula de tarefas — o defeito que a
CC-ES001 e a CC-ES004 já tinham corrigido nas janelas delas, e que a nuvem
ainda carregava desde a CC-ES006. A regra que sobe vem depois da que centra,
e `nuvem.test.tsx` confere a ordem.

**A CC005 roda o SQLite do Python, e é um motor só.** O Pyodide traz o
`sqlite3` embutido, com o SQLite de verdade dentro — e o requisito 7 pede um
programa Python conectado a um banco. O editor de SQL dos outros oito
laboratórios usa o mesmo motor, pelo mesmo worker: a consulta que a pessoa
escreve no editor é lida por quem o `cursor.execute` dela vai usar no módulo 9.
Uma biblioteca de SQL em JavaScript ao lado seria o segundo "Word" — discordaria
no `= NULL`, na afinidade de tipo, na mensagem de erro, e a pessoa aprenderia
um SQL que o programa dela não fala. O código Python do motor é montado em
`sqlite.ts`, e o worker e as travas executam o **mesmo** texto.

**O banco volta ao estado da lição a cada execução.** É a pasta do Python da
CC004 outra vez: o arquivo `.sql` é a receita inteira, e rodá-lo duas vezes
não insere em dobro. No banco de verdade não há volta, e a lição do módulo 8 diz
isso — é por isso que se escreve o `WHERE` antes do `SET`, e é por isso que a
transação existe.

**A meta confere o que a consulta respondeu, e não como ela foi escrita.** Há
muitas consultas certas para a mesma pergunta, e cobrar uma delas mediria ter
adivinhado a nossa. As colunas se comparam pelo conteúdo, e não pelo nome nem
pela posição — `SELECT idade, nome` responde o mesmo que `SELECT nome, idade`.
Coluna a mais não passa onde ela muda a resposta (`SELECT *` não é "o nome e a
idade"), e passa onde não muda (o id ao lado da lista de inscritos). O resultado
errado aqui é sempre plausível: sessenta e uma linhas onde eram sessenta e duas,
trezentas e setenta e duas onde eram sessenta e uma, o Tucano com média 11.

**O banco é o clube das outras veredas, e as armadilhas já estavam nele.** As
duas Ana Clara Ribeiro são a razão de o nome não servir de chave e de o
`UPDATE ... WHERE nome = ...` mudar as duas; a idade em branco da do Tucano é o
`= NULL` que não acha ninguém e a média que `SUM / COUNT(*)` erra. O que entrou
de novo foi um recém-chegado sem unidade, que é o que faz a junção comum perder
alguém em silêncio, e o telefone antigo da Tia Rute copiado na lista do
acampamento, que é o problema real de dado repetido do requisito 4.

**O comando começa no código, e não no comentário de antes.** O corte entre
comandos é do próprio SQLite (`complete_statement`), e o pedaço entre dois
pontos e vírgulas trazia junto os comentários que vinham antes. Na aba
Mensagens isso punha o enunciado inteiro no lugar do comando, e a meta que
reconhece a recusa da chave estrangeira pelo começo do texto deixava de achar
o `INSERT` que vinha depois de um comentário. Quem viu foi o Chromium.

**Executar no primeiro segundo perdia o clique.** O worker atende um pedido por
vez e recusa o segundo, e a lateral pede o banco de partida assim que a tela
abre. Quem apertava Executar antes de essa abertura terminar via o botão não
fazer nada. A execução espera a abertura agora; o jsdom não sente isso, porque
lá o Python de teste responde na hora.

**A cardinalidade é um gesto, e a coluna é outro.** O requisito 5 pede o
diagrama "indicando chaves e cardinalidade". Um modelador que tirasse a
cardinalidade da coluna estrangeira sozinho nunca a teria indicada por
ninguém. Aqui a coluna diz para onde aponta e a ligação diz quantos de cada
lado, e a meta confere que as duas concordam — no um-para-muitos, quem aponta
é o lado muitos. A ligação N:N existe no menu, porque todo modelador a oferece,
e nunca concorda: nenhuma coluna guarda uma lista, e é a tabela do meio que o
módulo cobra. A janela **não pinta** a ligação incoerente, pela regra do painel
de Problemas.

**O diagrama chega com a chave errada.** Os membros vêm identificados pelo
nome, que é como a secretaria os identificaria numa conversa. É a primeira
tarefa, e é ela que impede o diagrama de abrir com "todas as tabelas têm
chave" já verde.

**O módulo 9 é o laboratório de Python, com o banco na pasta.** Uma terceira
janela de Python seria o segundo "Word". A lição declara `banco`, e o worker o
grava em `/projeto` antes do programa e o lê depois **por uma conexão nova** —
é essa leitura que separa quem fez commit de quem não fez, porque sem commit o
programa vê o registro novo na própria consulta e o arquivo não tem nada. O
nome do membro novo tem apóstrofo, e é o que separa o `?` do comando colado:
com f-string o `INSERT` quebra no meio do sobrenome. `usaParametros` também
recusa o comando de mudança com o valor escrito dentro, mesmo com a aspa
dobrada certinho — o requisito pede o valor separado, e o próximo virá de uma
variável.

**A CC006 não ensina ferramenta nova, e por isso não tem janela nova.** O
Python é o da CC004, o banco é o da CC005, o Git é o da CC003 — e as seis
lições de fazer que acontecem num programa abrem nos laboratórios deles. O que
ela ensina é o que liga os três: um programa proposto antes, escrito em
partes, versionado ao longo de dias, explicado e defendido. As três lições que
nenhum programa guarda — a proposta, o diário de bordo e o roteiro da
apresentação — são o caderno do projeto, tela da plataforma, pela regra do
caderno da CC-ES009.

**Um programa só, em quatro etapas, e a referência de uma é o modelo da
seguinte.** As versões do almoxarifado moram em `almoxarifado.ts`, e não no
teste: o esqueleto do módulo 2 é o modelo do 3, o CRUD do 3 é o do 4, e o
programa validado do 4 é o do 5. Mandar reescrever o esqueleto para poder
fazer o menu ensinaria que o trabalho anterior não conta. E o repositório das
lições de Git guarda **essas mesmas** versões, com a data em que cada uma foi
escrita — um projeto inventado para o terminal ensinaria que cada etapa
acontece num programa de mentira.

**O banco nasce vazio, e é o programa que cria a tabela.** É o que todo
programa com banco faz no computador de quem o baixa, e é o que separa o
`CREATE TABLE IF NOT EXISTS` do `CREATE TABLE`. Por isso o laboratório do
esqueleto não cobra `roda` — arquivo só de comentário roda —, e sim a tabela
estar no arquivo depois.

**O módulo 5 não cobra o banco, e é de propósito.** A primeira Corda entra
antes e depois do conserto: o banco no fim é o mesmo com o programa que cai e
com o que avisa, e cobrá-lo abriria verde. Quem separa os dois é rodar até o
fim **e** dizer as frases combinadas — `avisaOsErros`, que existe porque
tratar erro tem duas metades: não cair, e dizer. O programa que apanha o
`IntegrityError` e segue calado não cai, e quem tentou cadastrar sai achando
que cadastrou.

**O requisito 4 pede quatro dias, e a plataforma não faz o calendário andar.**
O que ela faz é o que acontece na vida: o almoxarifado foi escrito em três
dias, com onze commits, e a lição de versionar é o quarto — com quatro
mudanças feitas e não guardadas, a noite em que se escreveu e não se commitou.
Um repositório com quinze abriria a lição verde; um vazio pediria quinze
commits num dia só, que é o contrário do requisito. O terminal ganhou `hoje`
na máquina e a data em cada commit, e o `git log` passou a mostrá-la.

**E o terminal ganhou o `git diff`.** Um assunto por commit pede saber **o
que** mudou em cada arquivo, e o `git status` só diz o nome. Sem o diff, a
mensagem se escreve comparando o arquivo de memória — que é como se acaba
escrevendo "ajustes". A trava de "um assunto por commit" confere os commits de
hoje, e um `git add .` com as quatro mudanças deixa a árvore limpa, os quatro
dias certos e essa tarefa vermelha.

**Qual computador a lição de terminal abre é campo da lição, e o disco
continua fora do currículo.** `computador` escolhe numa tabela de
`computadores.ts` — um `Record` sobre a união, lido pela tela e pela trava de
"abre sem nada feito". É a razão de `maquinaInicial()` não vir do currículo,
de pé: o currículo diz qual máquina, e não o que há nela.

**A aprovação da proposta é véspera do primeiro commit.** 16 de outubro, e o
primeiro commit do almoxarifado é do dia 17: a ordem que o requisito 2 pede
está escrita na própria história do repositório, e uma trava confere as duas
datas. O "começar a programar" antes da aprovação é o `comecouAntes` da
CC-ES012, pelo motivo escrito lá.

**O verbo da funcionalidade se lê inteiro onde o começo engana.** A proposta
precisa das quatro operações, e o examinador as acha pelo verbo. "cri" acharia
"crianças" e "list" acharia "lista" — que aparece em funcionalidade de qualquer
operação —, e a proposta que esqueceu de prever o cadastro passaria por
completa.

**A CC-FE003 roda JavaScript no próprio navegador, imitando o Node.** A CC002
precisou de doze megabytes de Pyodide porque o navegador não fala Python;
JavaScript ele fala, e o V8 do Chrome é o mesmo do Node — as mensagens de erro
saem dele, com as mesmas palavras. O que falta é o que o Node põe em volta do
programa, e é só isso que `nodeSimulado.ts` monta: o `console.log` que escreve
texto, a pasta de mentira por trás do `fs`, o `require`, o `import` e o
`process`. Roda num worker, um por execução, pela razão do worker do Python: o
primeiro `while` de todo mundo não termina.

**O `console.log` do navegador não serve, e o do Node se imita.** O do navegador
desenha uma árvore clicável e não devolve texto; o do Node escreve
`{ nome: 'Ana', idade: 12 }`, com aspas simples e espaço dentro das chaves, quebra
em oitenta colunas e arruma em colunas o arranjo de mais de seis números. Um
laboratório que escrevesse outra coisa ensinaria a reconhecer uma saída que o
programa nunca vai produzir no terminal do clube. `inspecionar.ts` é a regra de
`util.inspect`, e `inspecionar.test.ts` compara com o `util.format` do próprio
Node. A quebra é em **oitenta**, e não nos 128 que a documentação sugere: quem
mostrou foi medir.

**O Node de hoje roda `import` num `.js` sem configuração, e a lição ensina
`import`.** Desde a versão 22 ele detecta o formato pelo arquivo: com `import`,
`export` ou `await` no topo, é módulo ES; sem, é CommonJS. `new Function` não
compila módulo, então `esm.ts` lê o arquivo pelo `acorn` e troca a sintaxe de
módulo por código comum **no mesmo lugar e com as mesmas linhas** — é o que
deixa o número da linha do erro bater com o que a pessoa escreveu. Os enganos
do caminho saem com as palavras do Node: `import` sem a extensão sugere o nome
certo, `require` num arquivo com `import` diz que não existe ali, e `require`
com `await` no topo recusa escolher.

**O relógio é de mentira.** `setTimeout` entra numa fila ordenada, e a fila anda
quando a parte síncrona termina e as promessas assentam — `Date.now()` anda
junto. Esperar três segundos devolve na hora, na mesma ordem em que o Node
devolveria. Sem isso a lição de assíncrono seria lição de paciência, e a trava
que roda os exemplos levaria minutos.

**Toda promessa sai `<pending>`.** O Node consulta o estado interno dela, que o
JavaScript não alcança. É o caso que importa — esquecer o `await` é o engano que
a lição mostra, e nele ela está pendente —, e o exemplo da teoria espera de
verdade antes de devolver, para os dois concordarem.

**A seta do erro vai onde o Node a põe, e isso depende de como o erro chegou.**
Num `throw` síncrono, o Node aponta o `throw`; numa promessa rejeitada — e o
corpo de um módulo ES é uma promessa —, aponta onde o erro foi criado. E quando
quem lança é uma função do próprio Node, o `readFileSync` que não acha o
arquivo, ele aponta para dentro de `node:fs`, numa linha que ninguém escreveu;
o simulado aponta a linha do programa que chamou, que é onde está o engano, e a
trava compara só a mensagem nesse caso.

**O simulado é conferido contra o Node de verdade, e não contra a memória de
quem o escreveu.** `nodeDeVerdade.ts` roda o mesmo programa no `node` da
máquina, numa pasta temporária, e as travas comparam saída, erro e a pasta
depois. São três: os enganos que as lições mostram (`nodeSimulado.test.ts`),
cada exemplo da teoria (`exemplosDeJavascript.test.ts`), e cada solução de
referência dos laboratórios (`laboratoriosDeJavascript.test.ts`). Se os dois
discordarem, o laboratório aprova um programa que lá fora faria outra coisa.

**A análise pede uso, e não a palavra.** Função que ninguém chama não conta;
`let` que nunca muda não mostra a diferença para `const`; método de seta não
tem `this`; `reduce` sem valor inicial estoura no dia em que o arranjo
filtrado vier vazio. E o `fs` se chama dos dois jeitos — `fs.readFileSync` e
`readFileSync` sozinho, depois de `import { readFileSync }`, que é o que a lição
ensina. A primeira versão só via o primeiro, e `javascriptAnalise.test.ts`, com
um caso que passa e um que quase passa por conta, achou.

**O terminal mostra o comando, e a lateral mostra a pasta depois.** O painel da
direita é um terminal com `~/projeto$ node programa.js` em cima da saída, porque
o requisito 7 pede um programa executado **fora** do navegador, e a primeira vez
diante do terminal do clube não deveria ser a primeira vez que se vê aquilo. O
JSON que o programa gravou aparece na lateral como ficou, e o arquivo que ele
criou aparece também: gravar só se confere abrindo o arquivo. Não há campo de
entrada — o programa de linha de comando daqui lê de arquivo, que é o que o
requisito 6 ensina.

**O laço que escreve sem parar enche a saída antes do prazo.** A saída é
cortada em vinte mil caracteres, e o corte diz por quê: um `while` cuja condição
nunca muda, com um `console.log` dentro, é o primeiro laço sem fim de todo
mundo, e "a saída foi cortada" sozinho deixaria a pessoa achando que o defeito é
o tamanho.

**A CC-FE004 roda a página de verdade, e a página não fala com a
plataforma.** O laboratório tem três arquivos — `index.html`, `estilo.css` e
`script.js` — e uma prévia sem servidor por trás: não há de onde baixar a folha
e o script que a página chama. `paginaViva.ts` os põe **no lugar em que a
pessoa os chamou**: a folha como `<style>`, o script como endereço `data:` com o
texto dentro. Embutido no fim, ele apagaria o primeiro erro de DOM de todo
mundo — o script no `<head>` sem `defer`, que roda antes de o `<body>` existir;
um `<script>` embutido perderia o `defer`, e o `data:` o mantém. O painel
Elementos desenha as duas tags como a pessoa as escreveu.

A prévia é um `iframe` com `sandbox` **sem** `allow-same-origin`: o script de
quem estuda roda numa origem opaca e não alcança a sessão nem o armazenamento
da plataforma. Tudo atravessa por `postMessage`, e a tela só ouve o que vem
daquele `iframe` — uma mensagem com cara de parada que chegue de outra janela
não vira descoberta, e `LaboratorioDeDom.test.tsx` cobra.

**O bastidor entra antes do que a pessoa escreveu.** `paginaViva.harness.js`
mora logo depois do `<head>`: anota o `console.log` com a forma do console do
navegador (`(3) [72, 38, 55]`, `<li#total>`), o erro com o arquivo e a linha, a
promessa rejeitada sem ninguém tratando ("Uncaught (in promise) TypeError:
Failed to fetch"), e o envio de formulário que ninguém impediu — que ele
impede, mas anota como recarga, e a prévia remonta a página: o efeito que a
pessoa vê é o de verdade, e a conferência sabe que aconteceu.

**A BrasilAPI responde de uma cópia guardada, e quem responde é a
plataforma.** `brasilApiGuardada.ts` tem os 27 estados e os feriados nacionais
de qualquer ano entre 1900 e 2199, calculados pela Páscoa como a API calcula,
com o 404 dela fora do intervalo. O `fetch` da página pergunta ao anfitrião por
mensagem e a resposta chega 120 ms depois — sem a espera, o "Carregando…" do
módulo 7 nunca apareceria. A página não sai para a internet por dois motivos:
o resultado tem de ser o mesmo todo dia, e a conferência não pode depender da
rede do computador do clube. "Sem conexão", no painel Rede, faz o `fetch`
rejeitar com "Failed to fetch", que é o que o requisito 5 manda tratar.

**A conferência roda a página, e a variante separa o certo do decorado.** Cada
meta lê o resultado de cenários — a página montada de novo num `iframe`
escondido, com cliques, digitação e leituras que o bastidor faz. Há muitos
scripts certos para a mesma tela, então o que se confere é o que aparece. E
quem escreveu `5` no contador ou os catorze feriados à mão acerta a página da
lição: a variante muda a página ou as constantes antes de rodar, e o decorado
erra a de seis avisos e o ano de 2025. O jsdom não faz o `<script>` externo
bloquear a leitura, então "o script mora no lugar certo" é conferido lendo o
HTML, e não rodando.

**A parada anota, e não congela.** No navegador de verdade o programa para na
linha. A prévia não tem como segurar a página no meio, então a linha ganha uma
chamada ao bastidor que anota as variáveis daquele instante, e o painel Fontes
mostra cada passagem — o que o navegador mostraria se tivesse parado, e a
teoria diz isso com essas palavras. A chamada entra **na mesma linha**, para o
número do erro continuar batendo com o que a pessoa vê, e lê cada variável sem
estourar a zona morta de um `let` ainda não declarado.

**Esperar é esperar a página terminar, e não um número de milissegundos.**
O passo `esperar` do bastidor esperava a rede e mais uns dez milissegundos. A
troca de rota do roteador é uma transição, e o React a desenha em fatias —
cada uma um `setTimeout` de zero no jsdom e uma mensagem de `MessageChannel`
no navegador —, com a tela nova entrando só na última. Com a máquina ocupada
as fatias demoram, e a leitura pegava a tela de antes: o `ci.yml` de `main`
reprovou a CC-FE007 com "A tela do evento mudou", com a página certa e um
merge que só trazia imagens. É flake só na aparência: num computador lento
do clube, o "Conferir" diria o mesmo à pessoa. O bastidor conta o
`setTimeout` curto que a página agenda (até 4 ms) e as mensagens que ela
manda por `MessagePort`, e `assentar` espera os dois acabarem, com o mesmo
teto de três segundos. Os temporizadores do próprio bastidor usam o
`setTimeout` de antes da troca, senão a espera contaria a si mesma.

**A setinha de escolher fica em toda guia**, como no navegador: escolher na
página é o caminho mais curto até Elementos, e quem está no Console não deveria
precisar abri-la antes. Ela nasceu só na guia Elementos, e o roteiro no
Chromium não a achou.

**A trava que clica roda a conferência no jsdom.** O jsdom não executa o
`srcdoc` de um `iframe` com sandbox, e `LaboratorioDeDom` recebe por
`rodarCenario` quem roda cada cenário — na tela, a página escondida; na trava,
`rodarPaginaNoJsdom` com a mesma página montada. As soluções de referência
moram em `referenciasDaCcFe004.ts`, como as da CC005, para a trava de motor e
a que clica escreverem o mesmo texto. As nove venceram também no Chromium, com
os `iframe` de verdade.

**Os exemplos da teoria rodam na mesma página viva.** `exemploComo: 'dom'`
desenha o código e, ao lado, a página do tópico com o script dele rodando e o
console embaixo; `exemplosDeDom.test.ts` roda cada um no jsdom, cobra que
nenhum dê erro e que o console diga o que o tópico declara. Achou o primeiro na
primeira execução: comparando com `<`, Paraná sai **antes** de Paraíba — o
`n` vem antes do `í` no código —, e a lição tinha escrito a ordem de cabeça.

**A CC-FE005 compila com o `tsc` de verdade, e ele só chega a quem abre a
vereda.** É a regra da CC002 e da CC005: o motor que confere é o que o
computador do clube vai usar, e um verificador de tipos escrito aqui
discordaria do TypeScript no primeiro caso que ninguém previu. O pacote é
Apache-2.0 e passou a `dependencies`, porque agora vai para quem usa a
plataforma. Tem nove megabytes: `typescriptWorker.ts` o importa na primeira
compilação, e cada `lib.*.d.ts` vira um pedaço baixado só quando uma
compilação o pede. Por isso os workers saem como módulo ES (`worker.format`
no `vite.config.ts`): o IIFE de fábrica recusa o import sob demanda, e todos
os workers já eram criados com `type: 'module'`.

`compiladorTs.ts` não importa o `typescript`, recebe o módulo — a tela que só
desenha a lição não o arrasta. As travas o leem do `node_modules` por
`compiladorNoNode.ts`, com as mesmas mensagens.

**As mensagens são as do próprio pacote, em português, e uma vem quebrada.**
`setLocalizedDiagnosticMessages` existe e não está nos tipos; `emPortugues` a
chama. A TS2820 — o "Diretor" com maiúscula do módulo de união — chega no
pacote com o primeiro valor perdido e os outros trocados: "O tipo '' não pode
ser atribuído ao tipo "Diretor" 'Cargo'". É a mensagem que aquela lição
existe para mostrar. `TRADUCOES_CONSERTADAS` a corrige, e
`exemplosDeTypescript.test.ts` confere a frase inteira.

**O programa roda no Node simulado, e o compilador só vê o que ele tem.** O
`.js` gerado roda no `nodeSimulado` da CC-FE003. Declarar o `@types/node`
inteiro diria ao compilador que existe o que o simulado não tem, e o programa
passaria pela verificação para estourar ao rodar. `tiposDoNodeSimulado.ts`
declara o `console`, o `process`, os temporizadores, o `fs` e o `path` que
ele de fato tem. Sem `lib` no tsconfig, o TypeScript escolheria a versão com
`.full`, que traz o DOM: fica a mesma versão sem o navegador, senão um
`document` passaria.

**O `tsc` avisa e não impede, e o terminal mostra isso.** Com erro de tipo, o
`tsc` de fábrica aponta e gera o `.js` mesmo assim, e o `node` roda o que foi
gerado. É o comportamento de verdade, e é a lição: `tsc && node programa.js`
não chega ao `node` porque o `tsc` sai com código diferente de zero, e
`noEmitOnError` faz o erro segurar a saída. O botão Executar **digita** essa
linha no terminal, em vez de esconder o que roda. Sem tsconfig, o `tsc`
mostra a ajuda; com o nome do arquivo na linha, ignora o projeto e compila
sem modo estrito — as duas coisas que o `tsc` de verdade faz.

Com `noEmitOnError`, a emissão devolve de novo os erros da verificação, e
somar as duas listas dizia "Encontrados 2 erros" de um erro só. Quem viu foi o
Chromium, no laboratório do campori. `compilarPasta` tira as repetições.

**Duas leituras do mesmo código.** O painel de Problemas é o compilador lendo
a cada pausa da digitação, como o editor do clube; o terminal é o `tsc` e o
`node` rodados. As tarefas leem as duas, e a saída só vale se o `tsc` e o
`node` rodaram sobre as fontes de agora — o `node` roda o `.js` do último
`tsc`, e um `.ts` mexido depois dele é outro programa (`saidaDeAgora`).

**Contar o que foi escrito, e não só se compila.** "Sem erro" passa num arquivo
cheio de `any`, e "o parâmetro tem tipo" passa num arquivo sem função.
`analiseTs.ts` lê a árvore do próprio compilador e conta os parâmetros sem
tipo, as interfaces, as uniões, os genéricos, o `any` escrito, o `as`, o `!`
e o `@ts-ignore`. Os três últimos e o `any` são o atalho que todo mundo tenta,
e cada tarefa que pede eliminar o erro os recusa: calar não é resolver.

**O programa a converter é o da CC-FE003, pela referência.** O requisito 6
pede o programa da vereda anterior, e o que a pessoa entregou lá não fica
guardado depois da entrega. A lição parte do programa de referência do
ranking da gincana, que faz a mesma coisa, com a mesma saída.

**A CC-FE006 roda o React de verdade na página viva da CC-FE004.** O projeto
é o que o `npm create vite` deixa — `index.html` com a `<div id="root">`,
`main.tsx` que monta o `App`, os componentes em `.tsx` —, e o `index.html`, o
`main.tsx`, a folha e o `dados.ts` chegam só de leitura: a lição é o
componente. `compiladorReact.ts` verifica com o TypeScript da CC-FE005 e as
declarações de verdade (`@types/react`, `@types/react-dom`, `csstype` e as do
`react-router-dom`), que o worker baixa só na primeira compilação de React, e
transforma cada arquivo em CommonJS com `jsx: react-jsx`. `paginaDeReact.ts`
troca o script do `index.html` pelos arquivos de navegador dos mesmos pacotes
(servidos pela plataforma por `?url`; nas travas, postos dentro da página), o
carregador `paginaDeReact.runtime.js` e cada módulo, e o resto é a página viva
de sempre — o mesmo bastidor, a mesma BrasilAPI guardada, os mesmos cenários.

Três decisões dele erram calado se invertidas:

- **a página roda com erro de tipo**, porque o Vite não espera a verificação; o
  painel de Problemas é o editor sublinhando. Só o erro de sintaxe a segura,
  com a tela vermelha do Vite por cima;
- **o `react/jsx-runtime` é um calço** que repassa ao `createElement` com os
  filhos como argumentos — `jsx` com um, `jsxs` com a lista espalhada. O React
  de desenvolvimento só confere a chave dos filhos que recebe como argumento:
  repassar `props.children` inteiro calaria o aviso de chave que a lição 5 lê;
- **o React é o de desenvolvimento**, dez vezes maior, porque é o que avisa da
  lista sem chave, do campo descontrolado e do `class`, e duas tarefas leem
  esses avisos.

**O roteador não roda num `about:srcdoc` sem dois consertos.** O `pushState`
do `HashRouter` resolve `#/rota` contra a base que o `iframe` herda de quem o
abriu, aponta para fora da origem opaca e é recusado — o `<Link>` caía num
`location.assign` que saía da página. A página leva `<base href="about:srcdoc">`.
E o roteador monta cada rota com `new URL('/rota', location.href)`, que contra
`about:srcdoc` é "Invalid URL": a primeira tela já saía em branco. O carregador
troca o `URL` por um que, **só** com base `about:`, usa uma base de mentira com
caminho. Quem viu os dois foi o Chromium; o jsdom das travas roda com o mesmo
endereço, `about:srcdoc`, e tropeçava igual. `BrowserRouter` não serve na
prévia, e a lição diz por que o `HashRouter` é o que a própria plataforma usa.

**O bastidor passou a servir aos dois laboratórios.** O campo se escreve pelo
setter do protótipo, e não por `el.value =`: o React guarda o último valor que
pôs num campo controlado, e um `el.value =` atualizaria a lembrança junto — o
`input` chegaria sem diferença e o `onChange` não dispararia. O console troca
`%s` como o do navegador, senão o aviso de chave sairia com "%s%s" no meio. A
barra de endereço acompanha o `pushState`, que não dispara `hashchange`. Os
arquivos da pessoa, para a linha de cada log, vêm da configuração; sem ela,
valem os `script*.js` da CC-FE004.

**A linha do erro volta ao `.tsx` pelo mapa de fontes.** O JSX gerado não fica
nas linhas do escrito, e a pilha que chega ao bastidor aponta o gerado. O
navegador de verdade traduz pelo mapa que o Vite serve; aqui quem traduz é a
tela, com o mapa que o TypeScript gerou (`mapaDeFontes.ts`) — na linha da
entrada do console, na pilha de componentes escrita no aviso, e no motivo das
tarefas.

**A tarefa confere a tela, e a árvore só onde a tela não responde.** A lista
montada pelo `document` aparece igual à descrita no JSX; o cartão que importa
os dados sozinho desenha certo; o título escrito no corpo do componente muda
certo. Para essas três, `analiseReact.ts` lê a árvore. O resto é cenário, com
variante trocando o `dados.ts`, e os caminhos errados que cada lição existe
para mostrar têm trava própria: a chave na posição deixa a marca de feito pular
para a vizinha, o efeito sem lista salva a cada letra da busca, o `fetch` sem
conferir `resposta.ok` deixa o 404 passar calado.

**O exemplo da teoria de React não é a página viva.** Montá-la pediria o
compilador de nove megabytes só para ler a teoria. O quadro mostra a página
linha a linha, e `exemplosDeReact.test.ts` compila cada exemplo, roda com o
React de verdade e compara — e cobra também zero problema e zero aviso, porque
o exemplo não pode ensinar o que o laboratório recusa. Ela achou um na primeira
execução: `presentes === 1` com `presentes` constante 4 é comparação que o
TypeScript recusa.

**A CC-FE007 não ensina ferramenta nova, e a aplicação é uma só.** O React é o
da CC-FE006, o TypeScript é o da CC-FE005, o Git é o da CC003: o que ela
ensina é o que liga os três, como a CC006 do lado da tela. A aplicação é a
agenda do clube — os eventos, a tela de cada evento e os feriados da
BrasilAPI —, e as versões dela moram em `agendaDoClube.ts`, uma por etapa: a
referência de uma lição é a partida da seguinte, e a trava confere que cada
uma fecha a outra. O laboratório de publicação põe no ar o repositório que as
lições de React deixaram, e o terminal guarda esse mesmo repositório, com a
data de cada pedaço. Um projeto à parte para cada tela ensinaria que cada
etapa acontece num programa de mentira.

**O responsivo se confere lendo a folha, e não rodando a página.** O jsdom não
avalia `@media` nem calcula largura, então "uma coluna no celular" rodado ali
seria verde em qualquer folha. `cssSimples.ts` lê as regras, a faixa de cada
consulta de mídia e o valor de uma propriedade numa largura dada — 375 e 1280
—, e as metas perguntam isso: a viewport no `index.html`, nenhuma largura fixa
maior que o celular, as colunas da `.lista` nas duas larguras e o cabeçalho
que empilha. `auto-fit` conta como zero colunas, de propósito: o número
depende da largura dos cartões, que a folha sozinha não diz.

**A publicação é o site do repositório, e as três armadilhas acontecem de
verdade.** `LaboratorioDeHospedagem` tem o código, as execuções da esteira e a
configuração do Pages, e numa guia ao lado o site publicado. O repositório
chega com um `evento.lugar` que o `npm run dev` deixava passar e o `tsc -b` do
build recusa — com o registro da execução dizendo o arquivo, a linha e o TS —;
publicar pelo ramo entrega o `index.html` pedindo `/main.tsx`; e a base de
fábrica deixa a página **em branco**, com o 404 só no console. É a página viva
da CC-FE006 quando funciona, e `paginaDoSite` monta a branca quando não: a
armadilha só custa se a tela mostrar o que de fato se vê. Calar o compilador
com `any` ou `@ts-ignore` deixa a esteira verde e a tarefa do build vermelha
(`caladoNoRepositorio`), e o link público só conta com visitas a um site que
funciona — pela barra de endereço, que é por onde o examinador chega, e é
também por onde a trava que clica chega, porque o `iframe` com sandbox não
roda no jsdom.

**O histórico chega com quinze, e o `git add .` chega a dezesseis.** O
requisito 5 pede vinte commits em cinco dias, e a plataforma não faz o
calendário andar: a agenda foi escrita em quatro dias, com quinze commits, e a
lição é o quinto, com cinco mudanças sem commit em cinco arquivos. Um commit
por mudança chega aos vinte e aos cinco dias juntos; o `git add .` chega aos
cinco dias com dezesseis — é a conta que separa os dois caminhos sem a trava
precisar adivinhar intenção. Os passos de `umAssuntoPorCommit` e
`mensagensQueDizem` deixaram de citar o `entrada.py` do almoxarifado: as duas
veredas os usam, e o passo a passo de uma não pode mandar abrir o arquivo da
outra.

**O README de um site traz o link, e uma decisão traz o que foi descartado.**
`leiameComLink` cobra o endereço público — sem ele, quem só queria ver a agenda
acha que precisa construí-la —, e o README se instala com `npm install` e roda
com `npm run dev`, com verificações próprias e não as do almoxarifado, cujos
passos falam de Python. O registro das decisões é o `DECISOES.md`: três seções,
cada uma dizendo o porquê **e** a alternativa (`decisaoCompleta`). Sem a
alternativa é descrição, e a trava tem o registro descritivo como caso que
reprova.

**O mapa de telas se percorre inteiro, e o rascunho tem por onde tocar.** O
caderno da proposta (`projetoDeInterface.ts`) não confere gosto: confere que
toda tela se alcança a partir da primeira, que é a de entrada, que cada tela
que leva a outra tem no rascunho um bloco que leva — menu, lista de cartões,
botão —, e que alguma tela prevê a mensagem de erro, que é o estado que
ninguém desenha e que o requisito 3.5 cobra depois. A aprovação antes de
programar é o `comecouAntes` da CC006. Na apresentação, a janela estreitada e
as capturas de tela existem como opções, porque são o que todo mundo pensa
primeiro; só o celular de verdade fecha, e captura não é plano B.

**A CC-MB001 roda num simulador de Dart, e o CI confere o simulador contra o
Dart oficial.** Não existe compilador de Dart que rode no navegador — o
DartPad compila num servidor do Google, e mandar o código de quem estuda
para fora a cada execução não é opção. O dono da plataforma escolheu o
caminho: um interpretador do pedaço da linguagem que a vereda ensina, em
TypeScript — `dartLexico.ts`, `dartSintaxe.ts`, `dartTipos.ts`,
`dartAnalisador.ts`, `dartExecucao.ts`, e `dartSimulado.ts` juntando os
cinco —, com as mensagens do `dart run` de verdade. O `ci.yml` instala o SDK
oficial, numa versão fixa, e três travas rodam nele o que rodam no simulador:
os casos de `dartSimulado.test.ts`, cada exemplo da teoria e cada solução de
referência. Divergência sai numa anotação só, que a API de Checks devolve.
Fora do `ci.yml` a conferência é pulada; **nele ela é obrigatória** —
`dartDisponivel` reprova quando `EXIGE_DART` está ligado e o `dart` não está,
para a trava nunca passar por não ter olhado. A variável é do `ci.yml`, e não
o `CI` que todo workflow liga: ela foi o `CI` por um merge, e o `deploy.yml`,
que roda os mesmos testes sem Dart, parou a publicação inteira. Kotlin e Swift vão pelo mesmo caminho, e o Flutter foi por ele (logo abaixo).

A versão fixa é decisão: as mensagens do compilador são parte do que as
lições ensinam, e uma versão nova mudando uma delas deve ser atualização
deliberada, e não build vermelho num PR que não tem nada com isso.

**O compilador vem antes, e é a matéria do requisito 2.1.** Com um erro de
tipo na linha 9, as linhas de 1 a 8 também não rodam — o terminal mostra o
erro e nenhuma linha de saída. É a diferença que a CC004 nunca pôde mostrar,
e o primeiro laboratório abre justamente com um programa que não compila.
O executor só roda o que o analisador aprovou.

**O `int` do Dart é `bigint`, e o `double` é `number`.** No JavaScript `4 / 2`
e `2.0` se escrevem `2`; no Dart, `2.0`, e `7 ~/ 2` é `int`. Guardar o `int`
como `bigint` deixa o tipo viver junto com o número, e o `print` acerta o `.0`
sem adivinhar. O literal inteiro escrito onde se pede `double` —
`double preco = 10;` — vira `double` pela marca que o analisador deixa
(`comoDouble`): a decisão é de tipo, e quem sabe o tipo é ele.

**O analisador erra só quando sabe.** O que ele não consegue tipar vira
`dynamic`, e `dynamic` não gera erro. Recusar um programa certo é pior do que
deixar passar um errado: o errado ainda estoura ao rodar, e o certo recusado
não tem conserto que a pessoa consiga achar. Pelo mesmo motivo, membro que
existe na linguagem e o simulador não implementou é recusado como **limite
do simulador** ("Fora do simulador", em português), e não com a mensagem do
Dart — `MEMBROS_REAIS` separa o erro de digitação (`lista.lenght`) do método
que existe e não está aqui.

**A promoção é a do Dart, e a do campo público não existe.** Depois de
`if (apelido != null)` a variável local é `String` dentro do bloco; um campo
público de classe não é promovido, porque outro pedaço do programa poderia
mudá-lo entre o teste e o uso — e é exatamente o erro que a lição de nulo
seguro mostra. O campo privado e final se promove, como no Dart 3.2. Dentro
de função anônima, só a variável que nunca é reatribuída mantém a promoção.

**Comparação com null passa pela condição, e só ela.** A primeira versão
mandava toda comparação `==` à análise de condição, que mandava de volta à
de expressão: recursão sem fim no primeiro `nome == 'Ana'`. A condição trata
o `null` literal — promovendo quando o outro lado é variável local — e as
outras comparações só analisam os dois lados.

**"roda" só se cobra onde o modelo não compila.** Um `main` vazio roda, e
"o programa roda até o fim" seria tarefa verde de graça. Os laboratórios que
abrem com erro de compilação (o 1 e o 3) cobram `roda`; os outros cobram a
saída, que exige rodar **e** acertar.

**A entrada é do teclado, e acabar é nulo.** `stdin.readLineSync()` lê uma
linha por chamada e devolve `null` quando as linhas acabam — é o nulo que a
lição manda tratar, e por isso o laboratório de nulo seguro lê do terminal.
A entrada fica em cima do terminal, como no laboratório de Python, e mudá-la
envelhece a lista.

**As soluções de referência moram em `referenciasDaCcMb001.ts`.** Duas travas
as usam — a que roda o motor e a que clica —, e escritas duas vezes elas
divergiriam no primeiro ajuste. Importar de um arquivo de teste puxaria os
testes dele para dentro do outro.

**O simulador de Dart passou a esperar: `async`, `await` e o laço de eventos.**
A CC-MB002 pede consumir uma API mostrando o carregamento (4.5) e guardar no
aparelho (4.6), e as duas coisas são `await`. O executor é uma árvore de
chamadas comuns do JavaScript, e para parar no meio só o corpo da função
`async` é percorrido por um gerador (`instrG` e `expG`): o que ela chama
continua síncrono, porque no Dart também é — uma função comum não tem como
esperar. A função `async` roda até o primeiro `await` na hora da chamada, e o
resto numa microtarefa, nunca na mesma hora, nem quando o futuro já está pronto.

O tempo é de mentira, pela decisão do relógio do Node simulado: `Future.delayed`,
o `Timer` e a resposta da rede marcam um instante, e o laço salta de um ao
seguinte. O `dart run` só termina quando não sobra nada marcado, como o de
verdade. Duas decisões erram calado se invertidas:

- **o lado que o `&&`, o `||`, o `??` e o `?:` podem pular só é esperado se for
  alcançado.** No resto, cada `await` é esperado antes da conta em que está, na
  ordem do texto, e a conta roda depois com os valores que chegaram — a única
  diferença para o Dart é um efeito colateral escrito *antes* do `await` na
  mesma expressão, que a vereda não ensina;
- **os valores esperados vivem num mapa por ativação**, trocado antes de cada
  conta síncrona e devolvido depois: duas chamadas da mesma função `async`
  intercaladas leriam uma o `await` da outra.

Erro de futuro que ninguém esperou encerra o `dart run` com "Unhandled
exception", como o de verdade; num aplicativo, vai para o console e a tela
continua aberta (`aoErroNaoTratado`), como no Flutter.

**As bibliotecas além do núcleo são escritas em Dart, e o compilador as lê como
lê o programa.** `Duration`, `Uri`, o `Timer` do `dart:async`, o `jsonDecode` do
`dart:convert`, o Flutter inteiro, o `http` e o `shared_preferences` moram em
`bibliotecasDart.ts` e `bibliotecasFlutter.ts`, como texto Dart. Escrevê-los em
TypeScript seria uma segunda fonte de tipos: um parâmetro nomeado a mais, um
`required` esquecido, o `build` que um `StatelessWidget` não implementou —
tudo sai aqui pela mesma conta que confere as classes de quem estuda, com a
mesma mensagem do compilador. O que não se escreve em Dart (o relógio, a rede,
o disco, a tela) passa por `__nativo`, que só esses arquivos podem chamar.

Elas entram pela leitura do programa (`lerPrograma`): o `dart:core` sempre, os
outros quando importados, e os pacotes só se o `pubspec.yaml` os declara —
importar sem declarar dá o "Couldn't resolve the package" do `flutter run`. A
árvore delas é lida uma vez e guardada; a análise de quem estuda
(`analisarProgramaDart`) as pula, senão um `final` dentro do `Duration`
contaria como a pessoa usando `final`. E o import relativo passou a ser
relativo de verdade: `telas.dart` importado de `lib/main.dart` é
`lib/telas.dart`.

**Escrever o núcleo em Dart achou um defeito antigo do analisador.** As tabelas
de membros do núcleo eram procuradas com `tab[nome]?.()`, e
`tab['toString']` acha o `toString` do protótipo do objeto: `x.toString()`
num `int` devolvia um "membro" sem tipo, e o analisador estourava. A CC-MB001
nunca escreveu `.toString()` num número; o `Duration` escreve na primeira
linha. A procura é por `hasOwnProperty` agora.

**O Flutter da CC-MB002 é um hospedeiro em cima do simulador, e o estado mora
no elemento.** `appFlutter.ts` faz o que o motor do Flutter faz na parte que a
vereda ensina: a árvore de elementos que guarda o `State` entre uma
reconstrução e outra, o `setState` que reconstrói só aquele elemento e os de
baixo, a pilha do `Navigator`, o disco do aparelho e a rede da BrasilAPI
guardada. O desenho é de `TelaDoFlutter.tsx`, que traduz para HTML o que cada
widget pediu, no visual do Material 3. Três decisões erram calado se invertidas:

- **o estado sobrevive enquanto o elemento ocupa o mesmo lugar, com a mesma
  classe e a mesma chave.** É isso que faz mudar a variável sem `setState` não
  mudar a tela — a armadilha do placar, que a lição 4 existe para mostrar;
- **`setState` não reconstrói a árvore inteira.** Daria o mesmo desenho e outro
  console: o `print` do `build` do pai sairia a cada toque no filho, e a lição
  do ciclo de vida mostraria uma ordem que o Flutter não tem;
- **nada roda enquanto se desenha.** O que um `await` deixou para depois espera
  o quadro terminar, e só então o laço anda.

As mensagens do Flutter aparecem quando ele as daria, porque saem do mesmo
lugar: a `ListView` direto na `Column` é "Vertical viewport was given unbounded
height" (a coluna não dá altura aos filhos, e é por isso que o `Expanded`
existe), o `Expanded` fora de uma coluna é "Incorrect use of ParentDataWidget",
o temporizador que sobrevive ao `dispose` é "setState() called after dispose()".
Nenhuma é inventada pela plataforma.

Simplificações declaradas, todas na direção de aceitar: o `State` não é genérico
— o tipo do `widget` sai do `extends State<Contador>`, num caso só do
analisador —, o `Navigator.push` devolve `Future<dynamic>`, e o `const` não é
conferido. Esta última é a perigosa — `const Scaffold(appBar: AppBar(...))` não
compila no Flutter, porque o construtor do `AppBar` não é `const`, e aqui passa
—, e é por isso que o `ci.yml` instala o Flutter e passa cada solução de
referência e cada exemplo da teoria no `flutter analyze` de verdade
(`flutterDeVerdade.test.ts`), além de conferir que cada programa que o
simulador recusa o Flutter recusa também. A versão é fixa, 3.24.5, que traz o
mesmo Dart 3.5.4 do passo de cima.

**Os ícones do `Icons` são uma lista só.** `iconesDoFlutter.ts` monta a classe
`Icons` da biblioteca em Dart e diz à tela o desenho de cada um. Duas listas —
uma para o compilador aceitar o nome, outra para a tela achar o desenho —
discordariam no primeiro ícone novo, e o `Icons.hiking` passaria pelo
compilador para virar um quadrado vazio.

**Os laboratórios da CC-MB002 conferem o aplicativo rodando.** Cada meta abre o
aplicativo do zero (`AppFlutter`), toca, digita, gira, desliga a rede, fecha e
reabre, deixa o tempo passar, e lê o que ficou na tela — é a regra da CC-FE004
e da CC-FE006. A **variante** troca o `lib/dados.dart` antes de abrir: quem
escreveu as três unidades à mão acerta a lição e erra a de quatro. As
armadilhas acontecem de verdade, cada uma na lição dela: o placar sem
`setState`, o cronômetro que cria um temporizador a cada `build` e passa a
contar cada vez mais depressa, a lista dentro da coluna, o pacote importado sem
estar no `pubspec`, o indicador que gira para sempre sem `try`, a chave gravada
com uma letra e lida com outra.

O tempo do laboratório é o da página: a resposta da rede leva quase um segundo,
e é nesse quase um segundo que o indicador aparece. As metas não esperam — elas
pulam o relógio para a frente. Todo Executar começa do zero, que é o reinício
completo do Flutter, e não a recarga que guarda o estado: a recarga de verdade
trocaria o código por baixo de objetos vivos, e um simulador que fingisse isso
ensinaria um comportamento que o Flutter não tem. O disco do aparelho
sobrevive a fechar o app e a executar de novo; só Recomeçar, que é desinstalar,
o apaga.

A lição do instalável tem terminal, com `flutter build apk` e `flutter install`,
e o APK guarda o código de quando foi gerado — mudou o código, a meta do APK
volta a vermelho, e o aplicativo instalado continua mostrando o de antes. O que
o terminal responde fora do Flutter de verdade (instalar antes de gerar) vem
marcado `[simulador]`, em português: uma mensagem em inglês inventada com cara
de `flutter` ensinaria a reconhecer o que o computador do clube não mostra.

**O exemplo de Flutter da teoria roda.** `exemploComo: 'flutter'` desenha o
código e, ao lado, o celular com o próprio exemplo rodando, que responde ao
toque — a lição de estado e a de navegação só se entendem tocando. O componente
(`ExemploDeFlutter`) é carregado só quando um exemplo de Flutter aparece, para
a teoria das outras veredas não baixar o simulador. `exemploTela` diz o que a
tela mostra nos três primeiros segundos, e `exemplosDeFlutter.test.ts` confere.

**As soluções de referência da CC-MB002 moram em `referenciasDaCcMb002.ts`**,
pelo motivo da CC-MB001: duas travas as usam, e o CI as passa no Flutter de
verdade.

**A CC-MB003 roda num simulador de Kotlin, e o Android dela é escrito em
Kotlin por cima.** É a decisão da CC-MB001, com a resposta do dono da
plataforma: um interpretador do pedaço da linguagem que a vereda ensina
(`kotlinLexico.ts`, `kotlinSintaxe.ts`, `kotlinTipos.ts`,
`kotlinAnalisador.ts`, `kotlinExecucao.ts`, juntados em `kotlinSimulado.ts`),
com as mensagens do `kotlinc` 2.0.21 — e o `ci.yml` instala esse `kotlinc` e
roda nele os casos de `kotlinSimulado.test.ts`, cada exemplo de console da
teoria e a referência do console (`EXIGE_KOTLIN`). Fora do CI o
`kotlinDeVerdade.ts` acha o compilador que vem dentro do Gradle, se houver.

O Android e o Compose moram em `bibliotecasAndroid.ts`, como texto Kotlin, pela
razão das bibliotecas do Flutter: o analisador os lê como lê o programa, e a
`@Composable` chamada fora de lugar sai com a mensagem do compilador. Os
pacotes e os nomes são os do Android de verdade, porque o `import` que se
escreve aqui é o que o Android Studio escreveria. E uma biblioteca escrita à
mão erra calada, então o `ci.yml` instala o Gradle e compila cada referência,
cada modelo e cada exemplo de Android num projeto com o Compose de verdade, e
confere que o que o simulador recusa o Kotlin também recusa
(`androidDeVerdade.test.ts`, `EXIGE_ANDROID`). O SDK é o que a imagem do runner
já traz.

As funções de ordem superior da biblioteca padrão herdam o contexto
`@Composable` de quem as chama — `foto?.let { Image(...) }` e
`nomes.forEach { Text(it) }` compilam —, porque no Kotlin elas são `inline`.
O `lazy` é a exceção, e é só ele que a regra (`emLinha`) separa.

**O hospedeiro do Android guarda cada coisa onde o Android guarda.**
`appAndroid.ts` faz o que o Android e o Compose fazem na parte que a vereda
ensina, e o requisito 5 inteiro está nas três saídas da tela: **girar** destrói
a atividade e mantém o processo — o `remember` some, o `rememberSaveable` e o
`ViewModel` ficam; o sistema **encerrar o processo** em segundo plano não chama
método nenhum — o `ViewModel` some, o `rememberSaveable` volta pelo pacote;
**fechar o app** descarta tudo, menos o disco. Quatro decisões erram calado se
invertidas:

- **o `remember` mora no lugar da chamada**: a chave é a posição na
  composição — o ponto do código e quantas vezes ele já apareceu ali —, e não
  o nome da variável. É isso que faz a marca da lista pular de pessoa sem a
  `key`, que é a armadilha da lição de estado;
- **recompõe quando um estado muda, e só então**: a variável comum muda no
  `onClick` e a tela fica com o número velho;
- **o pacote recusa o que o Compose recusa**: uma `SnapshotStateList` ou uma
  classe própria no `rememberSaveable` derruba o app ao girar, com a mensagem
  do `SaveableStateRegistry`. Aceitar faria a lição de `ViewModel` parecer
  desnecessária;
- **a permissão segue o Android de verdade**: sem a linha no manifesto o
  pedido volta não sem caixa; a segunda recusa vira permanente; revogar nas
  configurações mata o processo; e abrir a câmera com a permissão declarada e
  não concedida derruba o app com `SecurityException`, que é a armadilha da
  lição de permissão.

O app quebrado vira a caixa "Clube parou" e o `FATAL EXCEPTION` no Logcat, com
a linha do arquivo certo — o executor sabe de que arquivo é cada função,
função anônima e classe. A caixa do app é modal: tocar fora dela é o
`onDismissRequest`. O desenho é o de `TelaDoFlutter.tsx`, porque o Compose e o
Flutter usam o mesmo Material 3; o Android ganhou lá a imagem, o tocável e a
câmera do emulador.

**Os nove laboratórios da CC-MB003 conferem o app rodando**, pela regra da
CC-MB002: cada meta abre o app do zero, gira, manda para o início, deixa o
sistema encerrar o processo, responde à caixa de permissão, mexe na luz do
emulador, e lê o que ficou na tela. A **variante** troca o `Dados.kt`. Cada
modelo carrega a armadilha da sua lição, e `metasDaCcMb003.test.ts` roda cada
uma contra o modelo e confere que nenhuma meta abre verde e que a referência
fecha todas.

Três lições fogem do arranjo, e são o mesmo componente (`LaboratorioDeAndroid`):
o **console** do Kotlin, sem emulador, porque nada se escreve para o Android
sem a linguagem; o **projeto novo**, que começa sem projeto e sem emulador e os
cria pelos assistentes do Android Studio — o pacote é o requisito, e o
assistente propõe `com.example`, como o de verdade; e o **caderno** de nativo
e multiplataforma, que é tela da plataforma, pela régua do caderno da
CC-ES009. O caderno tem mitos ao lado das vantagens e desvantagens, e a meta
compara por conjunto igual: marcar tudo como vantagem não fecha nada.

O sensor do emulador entrega leituras a todo ouvinte registrado, inclusive ao
de uma atividade que já morreu, e conta essas (`leiturasPerdidas`): o sensor
registrado no `onCreate` e nunca desregistrado parece funcionar, e é a
contagem de ouvintes embaixo do emulador que mostra o vazamento.

**As soluções de referência da CC-MB003 moram em `referenciasDaCcMb003.ts`**,
pelo motivo da CC-MB002: três travas as usam — a do motor, a que clica e a do
Android de verdade.

**A CC-MB004 roda num simulador de Swift, e o SwiftUI dela é escrito em Swift
por cima.** É a decisão da CC-MB001 e da CC-MB003, com a resposta do dono da
plataforma: um interpretador do pedaço da linguagem que a vereda ensina
(`swiftLexico.ts`, `swiftSintaxe.ts`, `swiftTipos.ts`, `swiftAnalisador.ts`,
`swiftExecucao.ts`, juntados em `swiftSimulado.ts`), com as mensagens do
`swiftc` 6.0.3 — e o `ci.yml` baixa esse `swiftc` e roda nele os casos de
`swiftSimulado.test.ts`, cada exemplo de console da teoria e as três
referências de console (`EXIGE_SWIFT`). O módulo do programa é `clube`,
porque o terminal do laboratório compila com `swiftc main.swift -o clube`, e
é por isso que o erro fatal sai `clube/main.swift:3: Fatal error: …`.

O SwiftUI mora em `bibliotecasSwiftUI.ts`, como texto Swift, pela razão das
bibliotecas do Flutter e do Android. O SDK do iOS só existe no Mac, então a
conferência dele é um **job de macOS** no `ci.yml` (`swiftui`, Xcode 16.2,
`EXIGE_SWIFTUI`): `swiftuiDeVerdade.test.ts` passa no `swiftc -typecheck` do
Xcode cada referência, cada modelo de laboratório e cada exemplo da teoria, e
os enganos que as lições mostram, cobrando o mesmo destino e o mesmo
primeiro erro. É `-typecheck`, e não build: o que pode divergir é o que o
compilador aceita, e montar o app pediria assinatura sem conferir nada a mais.

Ele roda **só em pull request**. No push em `main` ele repetia o que o PR já
tinha conferido no mesmo código, e a fila de macOS do GitHub muitas vezes não
o atendia ("The job was not acquired by Runner of type hosted"): o job saía
cancelado, e `main` ficou vermelho em quatro de seis merges de dezembro de
2026 sem nenhum teste ter falhado. Vermelho que não quer dizer nada ensina a
não olhar a cor de `main`.

**E só no PR cujas mudanças alcançam o que ele confere.** A fila continuou
cancelando o job nos PRs, quase sempre na primeira tentativa e às vezes na
repetição também, e o merge da abertura da AP064 esperou por um job que não
tinha o que olhar: o PR não mexia em Swift. O dono da plataforma decidiu que
o macOS roda só quando precisa. O job `mudancas` passa a lista de arquivos do
PR por `scripts/precisaDoMacos.mjs`, que responde pelas importações do próprio
teste, lidas pelo esbuild, e não por uma lista escrita à mão: lista à mão
envelhece no primeiro arquivo novo, e o job deixaria de rodar justamente na
mudança que ele existia para pegar. O registro de veredas é fronteira — o
teste o importa só para achar a vereda de Swift, e por ele entrariam cento e
tantos arquivos de currículo —, e no lugar dele entra `swift.ts`. O workflow,
o `package.json`, o lockfile e o `vite.config.ts` sempre contam. Job pulado
não reprova a rodada; quando ele roda, o merge continua exigindo o verde
dele.

O parêntese esquecido no fim do arquivo ficou fora dos casos: o `swiftc`
6.0.3 o descreve só com uma nota, sem linha de erro que se compare.

**O hospedeiro do iPhone guarda cada coisa onde o iOS guarda.** `appIos.ts`
faz o que o SwiftUI faz na parte que a vereda ensina, e a lição de estado
está nas três saídas da tela: **girar** não recria nada — é a diferença para
o Android da CC-MB003, onde girar destrói a atividade —; **ir para o início**
deixa o app em segundo plano com tudo; **fechar pelo seletor** acaba com o
`@State`. Três decisões erram calado se invertidas:

- **o `@State` mora pela identidade na árvore**, o caminho mais o tipo, e não
  pelo nome da variável: a tela coberta pela navegação continua viva, e a
  que sai da pilha perde o dela;
- **o `body` só roda de novo quando o que ele lê mudou** — um estado dele, um
  objeto observado, ou o que a mãe passou. Rodar todos a cada toque daria o
  mesmo desenho e outro console, e a lição do ciclo de vida mostraria uma
  ordem que o SwiftUI não tem;
- **o `onAppear` e o `onDisappear` saem de comparar a árvore** antes e depois
  de cada desenho, e não de um evento do app: a tela que a navegação cobriu
  some, e a que volta aparece.

O print escreve `Optional(12)` porque o executor guarda o opcional achatado,
com um símbolo para o `nil`, e quem decide escrever a caixa é o tipo
estático — o mesmo que o compilador viu. Guardar caixas de verdade obrigaria
toda conta a abri-las, e o `if let` passaria a ser a única coisa que funciona.

**Os sete laboratórios são um componente só** (`LaboratorioDeXcode`): o
terminal do `swiftc` nas três lições da linguagem, com a entrada do
`readLine()` em cima, e o Xcode com o simulador de iPhone nas quatro do app,
pela régua do `LaboratorioDeAndroid`. A lição do projeto começa sem projeto,
e o assistente compõe o identificador do pacote com a organização e o nome,
como o Xcode — é ele que a App Store usa para dizer que dois envios são o
mesmo app. O console do Xcode recebe o `print` do app, e o app que cai mostra
a faixa vermelha "Thread 1" no editor, como no Xcode.

O requisito 3 — o que se exige para publicar — mora na teoria do módulo 4, e
não num laboratório: Mac, Xcode, Apple ID para rodar no próprio aparelho, e o
Apple Developer Program, pago por ano e assinado por um adulto, para a loja.
Não há programa que se imite para isso.

**As soluções de referência da CC-MB004 moram em `referenciasDaCcMb004.ts`**,
pelo motivo da CC-MB003: as travas do motor, a que clica, a do `swiftc` e a
do Xcode as usam.

**O aparelho dos três simuladores, para a CC-MB005.** A vereda de projeto
pede um app que guarde no aparelho, busque dados de fora com um
comportamento sem rede definido, use um recurso do aparelho e se adapte a
dois tamanhos de tela — na plataforma que a pessoa escolher. O dono da
plataforma escolheu as três e, como recurso, a **notificação**. Então os
três hospedeiros ganharam o mesmo aparelho, cada um do jeito do sistema
dele: o disco que sobrevive a fechar o app e some ao desinstalar, o modo
avião, a licença de notificar com a caixa do sistema, a faixa no alto da
tela, e o tablet (o iPad no iPhone). O relógio do aparelho anda com o da
página nos três laboratórios, até o próximo evento marcado — a resposta da
rede leva quase um segundo, e é nele que o "Carregando…" aparece.

Os programas que conferem cada aparelho moram num arquivo próprio
(`aparelhoIosDeExemplo.ts`, `aparelhoAndroidDeExemplo.ts`,
`aparelhoFlutterDeExemplo.ts`), porque duas travas os leem: a do simulador e
a do compilador de verdade no CI. A licença e os canais são do aparelho, e
não do app: executar de novo não os apaga.

**O Kotlin ganhou `suspend`, e o ponto de suspensão não tem palavra.** No
Swift e no Dart quem pausa é o `await`, que se lê no texto; no Kotlin é toda
chamada a função `suspend`, e só a análise sabe quais são
(`Analise.suspensoes`). O executor percorre o corpo suspenso por gerador,
como os outros dois, e espera os pontos de uma expressão antes de rodá-la —
os de dentro dos argumentos antes da chamada. O `if`, o `when`, o `try`, o
`?:` e o `&&` com suspensão dentro são percorridos pelo gerador, e não
pré-avaliados, porque só um dos lados deles roda. Função anônima colada no
lugar (`forEach`, `let`) não pausa no simulador, e a recusa diz que é limite
do simulador, e não erro do Kotlin.

Três decisões do Android erram calado se invertidas:

- **a rede na thread da tela derruba o app** com
  `NetworkOnMainThreadException`, como o Android faz: é por isso que o
  `withContext(Dispatchers.IO)` existe, e um simulador que deixasse passar
  ensinaria um código que quebra no primeiro celular;
- **girar cancela a corrotina do `LaunchedEffect`** e a começa de novo — a
  atividade morre na rotação —, e o `viewModelScope` só acaba com o
  `ViewModel`. O trabalho cancelado não volta mais, e o que ele escreveria na
  tela não escreve;
- **a notificação falha de três jeitos, e só um avisa**: sem ícone pequeno o
  app cai com `IllegalArgumentException`; sem canal ela some com uma linha de
  `NotificationService` no Logcat; sem a licença ela some calada. A caixa da
  licença de notificar tem dois botões, porque no Android 13 ela não tem "só
  desta vez".

No Flutter a licença vem do `permission_handler` e a notificação do
`flutter_local_notifications`, que cria o canal sozinho. No pacote de
verdade `request()` e `isGranted` são extensões; aqui são membros, que se
escrevem igual. O Android pergunta duas vezes e o iPhone uma; e, com o
manifesto no projeto, a linha de `POST_NOTIFICATIONS` que falta devolve
"negada para sempre" sem perguntar — é o que o pacote de verdade faz. O
`main` assíncrono, que espera o plugin antes do `runApp`, monta a tela quando
o `runApp` chega.

**A CC-MB005 é um aplicativo, e a pessoa escolhe em que plataforma.** O
requisito diz "construir um aplicativo", e não em qual; o dono da plataforma
decidiu que cada um faz o seu em Flutter, em Kotlin ou em Swift. As Saídas do
clube — os feriados da BrasilAPI, a anotação de cada um, o aviso e o tablet —
existem nas três (`saidasDoClubeFlutter.ts`, `saidasDoClubeAndroid.ts`,
`saidasDoClubeIos.ts`), etapa por etapa, e as tarefas são escritas **uma vez**:
elas falam com `AppDoProjeto`, que cada simulador atende do jeito dele, e cada
tarefa leva o passo a passo das três. Três listas de tarefas divergiriam no
primeiro ajuste. A escolha fica no navegador, por conta: perdê-la só faz a
pergunta voltar.

**Quatro das dez lições não acontecem dentro do app, e mesmo assim são da
plataforma escolhida.** A proposta e o teste de uso são caderno
(`projetoDeAplicativo.ts`), iguais para as três. As versões abrem o terminal da
CC003 no repositório da plataforma (`repositorioDasSaidas.ts`): a história é o
texto de cada etapa das lições, quinze commits em quatro dias, e cinco mudanças
de um assunto cada no quinto — a conta da agenda da CC-FE007. O README de um
aplicativo é cobrado pelo que o repositório pede, e não por uma lista escrita
à mão: as permissões saem das linhas `uses-permission` do manifesto, ou do
pedido de notificação no Swift (`permissoesDoApp`). E a instalação tem de trazer
o passo de permitir apps desconhecidos, porque é ali que quem recebe trava.

**O instalável vai ao celular de outra pessoa, e o que se confere é o celular
dela.** `instalavelDoApp.ts` tem o computador de um lado e o celular da Ana do
outro, e três armadilhas que acontecem de verdade: o APK da semana passada
na pasta de saída, com o mesmo nome do novo; o App Bundle, que o assistente do
Android Studio propõe primeiro e o celular não abre; e o convite do TestFlight
mandado antes de o build novo sair do processamento, que instala o velho. O app
que abre no celular da Ana é o simulador das lições na etapa do arquivo
instalado (`hospedeiroDoProjeto`), e é tocando num feriado sem o botão Avisar
que se descobre que ele era o velho.

**O servidor da CC-BE001 é o Express 5 escrito aqui, e conferido contra o
Express 5 de verdade.** O navegador não abre porta 3000 nenhuma, e o Express
de verdade vive de soquete e de quarenta pacotes. O que a vereda ensina é o
que se vê de fora — qual função responde a qual pedido, em que ordem os
middlewares rodam, o que volta quando ninguém responde, quando o erro é
tratado e quando derruba —, e isso mora em `servidorSimulado.ts`: o `http`, o
roteador, `express.json`, o tratador final com a página "Cannot GET" e o
ETag, e a sintaxe de caminho do Express 5 em `rotasDoExpress.ts`, que é a que
derruba o `app.get('*')` de tutorial antigo antes de o servidor ouvir.
`servidorSimulado.test.ts` sobe cada programa nos dois — aqui e no `node` da
máquina, com o `express` instalado como dependência de desenvolvimento, numa
porta livre trocada por um script que roda antes — e compara código,
cabeçalhos, corpo e terminal. A pilha do erro fica com as linhas do programa
da pessoa, e o lugar do erro que nasce dentro do Express aponta a linha que o
chamou, e não o `node_modules`: é a exceção declarada da comparação.

O processo não acaba quando o programa ouve numa porta: `iniciarNode` devolve
o processo vivo, e `pedir` é a única porta por onde o pedido chega — o laço de
eventos anda até a resposta sair. A rota sem `res.send` deixa o cliente
esperando com o servidor de pé; o erro que ninguém tratou derruba o processo,
e o pedido seguinte é recusado. São três coisas diferentes, e o cliente de
testes mostra três coisas diferentes. No navegador o processo mora num worker
(`servidorWorker.ts`) que vive entre os pedidos, com o prazo de
`servidorRuntime.ts` valendo para subir e para cada pedido.

**O `node:sqlite` é o sql.js, e não o SQLite do Pyodide.** O `DatabaseSync` é
síncrono, e doze megabytes de outra linguagem para responder a um JavaScript
seria pagar o motor inteiro pelo SQLite que vem dentro dele. O sql.js é o
mesmo SQLite em um megabyte, baixado só quando o programa importa
`node:sqlite`. O banco aberto por nome volta como bytes e sobrevive à
execução seguinte — é o requisito 4.4 —, e o `:memory:` não. Três decisões
erram calado se invertidas: a declaração é preparada de novo a cada uso, porque
exportar o banco fecha as declarações por dentro; o pragma de chave estrangeira
é religado depois de cada exportação, que o volta ao padrão; e `undefined` não
se liga a parâmetro nenhum — é o `req.body.nome` que não veio, e o Node recusa
em vez de gravar nulo.

**Os nove laboratórios da CC-BE001 são uma API só, e o servidor de pé não
muda sozinho.** Todos abrem a mesma janela (`LaboratorioDeServidor`): o
editor com a pasta do projeto, o terminal embaixo e o cliente de testes ao
lado, que pede ao localhost:3000. Cada lição parte da solução de referência da
anterior (`referenciasDaCcBe001.ts`), e a API dos membros do clube vai
crescendo. A primeira coisa estranha de um servidor é que o comando não
termina: `npm start` deixa o terminal sem prompt até o Ctrl+C, e mudar o
código não muda o que está respondendo. Por isso o pedido do cliente guarda
**as fontes do servidor que respondeu**, e a meta que pede o efeito de uma
mudança só aceita o pedido de uma subida feita depois dela. O terminal
(`terminalDoServidor.ts`) não roda nada, só diz o que subir. O `ls` esconde o
`.env`, como todo terminal, e a lição de ambiente conta com isso.

As tarefas leem duas coisas, como na CC-FE004. A **conferência** sobe o
programa de agora num processo escondido e manda os pedidos de cada cenário. A
**variante** troca os dados ou o `.env` antes de subir: a lista escrita dentro
da rota acerta o clube e erra a outra lista, e a chave escrita no código passa
na porta e não passa na chave. O **gesto** é o que a pessoa fez no cliente e no
terminal. Cada caminho errado que uma lição existe para mostrar tem trava
própria: o id comparado como texto, o middleware depois das rotas, o
`splice(-1)`, o corpo inteiro gravado com o `admin` do cliente, os membros
inseridos a cada subida, o `--env-file` esquecido. E cada referência é conferida
contra o Express de verdade em todo cenário. Na trava que clica, o servidor
sobe na mesma thread (`servidorNaMesmaThread.ts`), porque o jsdom não sobe
worker de módulo.

**O exemplo da teoria da CC-BE001 é a troca, e não o terminal.** Um servidor
não escreve a resposta na tela: ele a manda pela rede, e o terminal só diz
que subiu. `exemploComo: 'servidor'` mostra o código ao lado do que o
cliente de testes recebe, e `exemploPedidos` diz o que se pede a ele. A
transcrição mora em `exemploSaida`, e a monta `transcrever`, em
`exemploDeServidor.ts`: o comando, o terminal, e cada pedido com o código e o
corpo. O JSON vem arrumado para caber, com objeto raso numa linha e lista com
um item por linha. `exemplosDeServidor.test.ts` sobe cada exemplo no simulado
e cobra a transcrição caractere por caractere. Depois sobe no Express de
verdade e cobra as mesmas respostas, senão a lição mostraria uma troca que o
computador do clube não faria.

O exemplo é a cantina — lanches, preço —, e não os membros do clube que os
laboratórios constroem: exemplo que fosse o exercício viraria cópia. E um
exemplo está errado de propósito, o do `splice(-1)`, que apaga o suco de caju
ao remover um id que não existe. O aviso embaixo dele diz que é de propósito
e o que falta. Mostrar o defeito rodando ensina mais do que descrevê-lo, e a
trava confere que ele de fato acontece.

**A CC-BE002 roda num simulador de C#, e o CI o confere contra o .NET de
verdade.** O dono da plataforma escolheu o caminho das veredas de Dart, de
Kotlin e de Swift: um interpretador do pedaço da linguagem que a vereda
ensina, em TypeScript (`csharpLexico.ts`, `csharpSintaxe.ts`,
`csharpTipos.ts`, `csharpAnalisador.ts`, `csharpExecucao.ts`, juntados em
`csharpSimulado.ts`), e a biblioteca do .NET escrita em C# por cima
(`bibliotecasCsharp.ts`), com os corpos em `csharpNativos.ts`. O `ci.yml`
instala o SDK 8.0.134 e `csharpSimulado.test.ts` roda cada caso nos dois
(`EXIGE_DOTNET`); `csharpDeVerdade.ts` prende a versão com um `global.json`,
porque a imagem do runner já traz SDKs mais novos e o `dotnet` escolhe o mais
novo que achar.

**O computador é o do clube, e ele fala português pela metade.** O
compilador do .NET é traduzido: num computador em português ele escreve
`error CS1003: Erro de sintaxe, "," esperado`, e o simulador também — o dono
da plataforma decidiu, pelo motivo do TypeScript da CC-FE005. O runtime não é
traduzido: a exceção sai `Unhandled exception. System.FormatException: The
input string 'abc' was not in a correct format.`, em inglês, nos dois. E a
cultura é pt-BR, também por decisão: `Console.WriteLine(3.5)` escreve `3,5`,
dinheiro sai `R$ 10,50`, e `double.Parse("3.5")` devolve **35**, porque o
ponto é separador de milhar — a armadilha que todo programa brasileiro
encontra uma vez, e que acontece aqui de verdade. O teste liga as duas
coisas com `LANG` e `DOTNET_CLI_UI_LANGUAGE`, e desliga o servidor de
compilação antes, porque ele guarda a língua de quando subiu.

As mensagens em português têm as aspas do tradutor, e elas não são
uniformes: `‘string’ não contém uma definição para "Tamanho"` mistura aspas
curvas simples e retas duplas na mesma frase, e o CS8604 usa simples onde o
CS0029 usa duplas. Elas estão em `MSG` e `AVISO`, copiadas do compilador, e
nenhuma foi escrita de memória.

**Os números foram medidos, e não lembrados.** `csharpValores.ts` escreve o
`double` com os algarismos mais curtos que voltam ao mesmo número, e passa à
notação científica a partir do expoente 17 e abaixo de -4 (o `float`, a
partir do 9); o empate exato no `F2` vai para o par (`0,125` vira `0,12`,
porque o formato lê o valor exato do `double`); o `decimal` guarda a escala
(`10.50m` escreve `10,50`, e `10.50m / 3` dá `3,50`). E o `N` e o `P` sem
casas usam **três** em pt-BR no Linux — `1.234,500`, `25,600%` —, porque é o
que o ICU diz da cultura; no Windows seriam duas. O simulador segue o Linux,
que é contra quem ele é conferido.

**O `dotnet run` escreve os avisos, e eles são metade da lição.** O projeto
do `dotnet new console` liga `<Nullable>enable</Nullable>`, e a primeira
coisa que todo iniciante vê é `string nome = Console.ReadLine();` compilar
com o CS8600, e a classe com `public string Nome { get; set; }` compilar com
o CS8618. O analisador faz uma versão pequena da análise de nulo do
compilador: o estado de cada local dentro do método, estreitado por
`if (x != null)`, pelo `is not null` e pelo uso. Depois do CS8600 o local
continua talvez nulo — o compilador não o considera consertado pelo aviso —,
e usá-lo dá CS8602.

**A tentativa de uma sobrecarga não pode deixar rastro.** Para escolher entre
`WriteLine(int)` e `WriteLine(object)`, o analisador analisa cada argumento em
silêncio antes de decidir. A primeira versão silenciava só os problemas, e a
tentativa mudava o resto: declarava o `out var n` e o `is Conselheiro c` (a
passada de verdade os achava declarados e dava CS0128), marcava o `int x;`
como atribuído (o CS0165 nunca saía) e o `nome` como conferido (o CS8602
nunca saía). Hoje toda tentativa passa por `tentativa`, que analisa num
escopo jogado fora e devolve o estado de atribuição e de nulo ao de antes.

**Os diagnósticos se comparam como conjunto.** O compilador os escreve na
ordem em que as fases os acham — o CS0163 de fluxo depois dos de tipo,
mesmo estando antes no arquivo —, e o simulador os põe por linha e coluna,
que é como se leem. Comparar em ordem reprovaria o certo.

**`Task` e `Task<TResult>` são um tipo só na biblioteca.** Declarados como
dois, os dois se registravam com o mesmo nome, o de baixo virava mãe de si
mesmo, e todo laço que sobe pela herança girava para sempre: `Task.Delay(1)`
travava o analisador. Hoje é um `Task<TResult>`, que sem argumento é o
`Task` — e toda subida pela herança se protege de laço, porque uma
declaração errada não pode travar a aba de quem estuda.

O que o simulador não faz, e diz que não faz: a estrutura escrita por quem
estuda é copiada por referência, e não por valor; o `long` mora num número
do JavaScript, que guarda 53 bits; e o `async` roda até o fim na hora da
chamada, então duas tarefas esperando ao mesmo tempo não se intercalam. A
pilha da exceção traz só os quadros do programa, e não os do .NET por
dentro. Membro que existe no .NET e não está aqui é recusado como **limite
do simulador**, em português (`MEMBROS_REAIS`), e não como erro do programa.

**O servidor da CC-BE002 é o ASP.NET Core 8 escrito aqui, e conferido contra
ele.** O Minimal API mora em `aspnetSimulado.ts`, por cima do simulador de C#:
as assinaturas em `bibliotecasAspNet.ts`, como texto C#, e os corpos como
nativos que o executor recebe pela opção `nativos`. O programa roda de cima
para baixo até o `app.Run()`, que sai como `Ouvindo` pelo topo; as lambdas
das rotas continuam enxergando as variáveis do `Program.cs`, e cada pedido é
uma chamada a uma delas. `aspnetSimulado.test.ts` sobe cada caso de
`casosDoAspNet.ts` aqui e no ASP.NET de verdade (`aspnetDeVerdade.ts`, no
`ci.yml`, com o mesmo `EXIGE_DOTNET`), e compara o código, o tipo do
conteúdo, o `Location`, o `Allow`, o corpo e o terminal. Os casos levam os
dois `appsettings` do `dotnet new web` (`CONFIGURACAO_DO_MODELO`): sem eles o
log do ASP.NET fica em `Information` e cada pedido escreve quatro linhas.

Cinco regras do ASP.NET que erram calado se escritas do jeito óbvio:

- **ganha a rota mais específica, e não a primeira** (`rotasDoAspNet.ts`): o
  pedaço escrito vence o parâmetro com restrição, que vence o sem ela, e
  duas igualmente específicas são o `AmbiguousMatchException`. A restrição
  que não casa é 404, e não erro de conversão;
- **o parâmetro diz de onde vem, na ordem do `RequestDelegateFactory`**: o
  nome que está na rota, o tipo simples na busca, o serviço registrado no
  contêiner, o resto no corpo. É por isso que esquecer o `AddScoped` num GET
  dá "Body was inferred but the method does not allow inferred body
  parameters" — e dá em **todas** as rotas, porque o ASP.NET as monta juntas
  no primeiro pedido;
- **a raiz sai pelo tipo de verdade, e o que está dentro pelo declarado**: a
  lambda que diz devolver `Pessoa` manda o `Diretor` inteiro, e as
  propriedades da filha vêm antes das da mãe;
- **o JSON é o da web** (`jsonDoDotnet.ts`): camelCase pela regra do .NET
  (`URLBase` vira `urlBase`), número entre aspas lido como número, nome sem
  diferença de maiúscula, e o erro de sintaxe com o `Path` de onde o
  conversor estava e a posição contada em bytes de UTF-8;
- **o contêiner confere no `Build()`, no `Development`**: serviço que depende
  de quem ninguém registrou e singleton que guarda um scoped derrubam a
  subida com o `AggregateException` do .NET, e o scoped pedido à raiz é
  recusado.

A página de erro do `Development` e o log trazem os quadros do programa e
não os de dentro do ASP.NET; a comparação fica com o arquivo e a linha,
porque os nomes que o compilador dá às lambdas (`<>c.<<Main>$>b__0_6`)
dependem de quais capturam variável, e aqui saem pela ordem das rotas.

Três defeitos do simulador de C# apareceram escrevendo o servidor, e valiam
para todo programa: o `using` nunca chamava o `Dispose`; o genérico escrito
na chamada (`GetRequiredService<Contador>()`) era ignorado, e com ele o
`where` (o CS0311 do `AddScoped<IRepo, Repo>` com um `Repo` que não
implementa); e uma sobrecarga tentada em silêncio deixava a conversão dela
gravada na expressão — `lista.Max(m => m.Id) + 1` dava 0, porque o `m.Id`
ficava marcado para virar `decimal`. A sobrecarga com lambda também passou a
ser escolhida pelo que a lambda devolve.

**O EF Core da CC-BE002 traduz o LINQ para SQL, e o SQL roda no SQLite.**
`efCoreSimulado.ts` é o EF Core 8 com o provedor do SQLite, na parte que a
vereda ensina, e o caminho óbvio — rodar o `Where` na memória — daria a
lista certa na ordem errada: ordenar no SQLite segue a ordem dele
(maiúscula antes de minúscula, acento depois de tudo), e não a do C#. Então
a consulta vira o SQL que o EF Core escreveria, com os parâmetros dele
(`@__minimo_0`), roda no sql.js do `node:sqlite` da CC-BE001, e sai no
terminal como `Executed DbCommand`. O banco é o arquivo do `Data Source`, e
sobrevive a parar e subir o servidor. Os casos do EF moram em
`casosDoAspNet.ts`, com os outros, e `REINICIAR` entre dois pedidos é o
Ctrl+C e o `dotnet run` de novo, nos dois lados.

Seis coisas do EF Core erram calado se escritas do jeito óbvio:

- **o método do programa não traduz, e o EF Core recusa a consulta
  inteira** (`Util.Dobro(m.Idade)` no `Where`), com a mensagem dele. O que o
  tradutor daqui não sabe e o EF Core talvez saiba sai como limite do
  simulador, e não como recusa inventada;
- **o `decimal` é texto no SQLite**: ordenar e somar por ele é recusado, como
  no EF Core, porque a ordem de texto não é a de número;
- **o `SaveChanges` escreve só as colunas que mudaram**, na ordem do EF
  Core — as exclusões, as alterações e as inclusões —, e numa transação só
  quando há mais de um comando;
- **o contexto criado com `new` não escreve no log.** Só o que vem do
  `AddDbContext` usa o registro do ASP.NET; o do `OnConfiguring` usa o de
  dentro do EF Core, que não escreve em lugar nenhum. Mostrar o SQL dele
  ensinaria um terminal que o computador do clube não mostra;
- **o arquivo que já existe é perguntado se tem tabela, e o novo não**: o
  `EnsureCreated` da segunda subida escreve o `SELECT COUNT(*)` no
  `sqlite_master`, e o da primeira escreve o `PRAGMA journal_mode`;
- **a exceção no log do EF Core não tem os quadros do programa**, porque é
  escrita de dentro dele, antes de subir — e a interna do `DbUpdateException`
  nunca passa pelo programa.

E o `Date.UTC` do JavaScript lê os anos de 0 a 99 como 1900 a 1999: o
`DateTime` padrão, 01/01/0001, saía 1901 no JSON. Toda data do C# passa por
`utc`, em `csharpObjetos.ts`.

**O `dotnet test` da CC-BE002 roda dois projetos, e o que não é `public` num
não se vê no outro.** O requisito 5 pede testes automatizados, e eles moram
onde moram no computador do clube: `Clube/` é a API e `Clube.Testes/` é o
`dotnet new xunit` com `dotnet add reference ../Clube`. `xunitSimulado.ts`
compila os dois juntos, cada um com os seus `using` implícitos e o seu
`global using`, acha os testes pelos atributos e roda cada um num objeto
novo. O analisador ganhou a noção de projeto por isso — a pasta de cima do
arquivo —, porque o primeiro tropeço de quem escreve o primeiro teste é a
`class Conta` sem `public`, que é `internal` e dá CS0122 no teste.

O xUnit é o 2.4.2, que é o que o `dotnet new xunit` do SDK 8 instala, e as
mensagens do `Assert` são as dele, em inglês: o texto aponta a primeira letra
diferente com ↓ e ↑, a lista aponta o primeiro item, e o `double` sai com
dezessete algarismos — `0,1 + 0,2` aparece `0,30000000000000004`, e o `0,3`
esperado aparece `0,29999999999999999`. `xunitSimulado.test.ts` confere oito
casos contra o `dotnet test` de verdade, e quatro coisas erram calado se
escritas do jeito óbvio:

- **a ordem é a do arquivo aqui, e a de um hash lá.** O xUnit ordena os testes
  de uma classe pelo hash do nome; a comparação os põe em ordem de nome dos
  dois lados, e o simulador mostra a do arquivo, que é a que se lê;
- **`Assert.Equal(10, conta.Saldo)` é `Equal<decimal>`.** Com dois candidatos
  para o mesmo `T`, a inferência fica com o tipo para o qual o outro se
  converte — `unificar`, em `csharpTipos.ts`. Ficar com o primeiro recusava o
  teste mais comum que existe;
- **com erro nas declarações, o compilador não diz nada dos corpos.** Sem o
  `using Xunit`, o `[Fact]` não se acha e o `Assert` logo abaixo não é
  acusado: o Roslyn nem chega a conferir o corpo. O analisador lê os corpos
  calado quando há erro de declaração;
- **a pilha do `Assert.Throws` é a da exceção de dentro**, com a lambda nela e
  sem o método de teste, escrita duas vezes em volta do "Inner Stack Trace".

**Os oito laboratórios da CC-BE002 são uma janela só, e o terminal diz qual
dos três comandos.** `LaboratorioDeDotnet` é o editor com a pasta, o terminal
do `dotnet` embaixo e, nas três lições de API, o cliente de testes da CC-BE001
ao lado — o mesmo componente, `ClienteDeTestes`, porque dois clientes
divergiriam no primeiro ajuste. A lição diz o modo (`console`, `servidor` ou
`testes`), e o modo diz quais botões existem: o programa de console tem a
entrada do `Console.ReadLine()` em cima, o servidor tem o Parar, e a lição de
testes não tem `dotnet run`, porque o que se roda ali são os dois projetos.
Os três comandos são botões que **digitam** no terminal, pelo motivo do
Executar da CC-FE005: o `dotnet build` existe ao lado do `run` porque compilar
vem antes de rodar, e um programa que não compila não roda linha nenhuma.

O C# roda na mesma thread da tela, sem worker: o simulador conta passos e
para sozinho no laço sem fim, e o EF Core lê o banco pelo sql.js, que só baixa
na lição que tem servidor. As tarefas leem o código de agora — compilando,
rodando com a entrada da lição e uma variante, e subindo o servidor escondido
com o roteiro de cada uma —, e o registro do terminal e do cliente para o que
só acontece fazendo: ver o compilador recusar, ver a palavra derrubar o
`int.Parse`, ver o dado voltar depois de subir de novo. Cada caminho errado
tem trava em `metasDaCcBe002.test.ts`, e cada referência é conferida contra o
.NET de verdade em `referenciasDaCcBe002.test.ts`.

**O exemplo da teoria da CC-BE002 tem três quadros, e os três se conferem no
.NET de verdade.** `exemploComo: 'csharp'` mostra o terminal do `dotnet run`
— os avisos e os erros do compilador antes de qualquer saída, e, com erro,
nada mais, que é a lição da vereda —; `'aspnet'` mostra a troca com o cliente
de testes, pela decisão do exemplo de servidor da CC-BE001; e `'xunit'` mostra
o resumo do `dotnet test`. As três transcrições moram em `exemploDeCsharp.ts`,
e `exemplosDeCsharp.test.ts` as monta do simulador e do SDK, do ASP.NET e do
xUnit de verdade no CI. O quadro fica com o que a lição lê e tira o que muda
de máquina para máquina: a pilha da exceção (que traz a pasta de quem rodou),
as cinco linhas de registro do ASP.NET ao subir, a página de erro do
Development depois da primeira linha, e a versão e a duração do `dotnet test`.
O exemplo é a cantina, e não o clube dos laboratórios.

**A CC-BE003 roda num simulador de Java, e o CI o confere contra o JDK 21.**
É o caminho das veredas de Dart, de Kotlin, de Swift e de C#, pela escolha
do dono da plataforma: um interpretador do pedaço da linguagem que a vereda
ensina, em TypeScript (`javaLexico.ts`, `javaSintaxe.ts`, `javaTipos.ts`,
`javaAnalisador.ts`, `javaFluxo.ts`, `javaExecucao.ts`, `javaValores.ts`,
juntados em `javaSimulado.ts`), e a biblioteca escrita em Java por cima
(`bibliotecasJava.ts`), com os corpos `native` em `javaNativos.ts`. O
`ci.yml` instala o Temurin 21 ao lado do 17 que o Android pede, e
`javaSimulado.test.ts` roda cada caso nos dois (`EXIGE_JAVA`; fora do CI,
`JAVA_LOCAL` para quem tem o JDK). As expectativas foram tiradas do JDK, e
não escritas de memória.

O `javac` não tem tradução, então as mensagens saem em inglês, no formato
dele: o arquivo e a linha, a linha do código e o acento embaixo do lugar. O
computador é o do clube, em pt-BR: o `printf` escreve `3,50` e o `println`
escreve `3.5`, e o `Scanner` lê `3,5` e recusa `3.5` com
`InputMismatchException` — a mesma armadilha da CC-BE002, do outro lado.
Quatro coisas erram calado se escritas do jeito óbvio:

- **a análise de fluxo só roda na classe sem erro de tipo, e em quatro
  passadas sobre a classe inteira** — o alcançável, o atribuído, as
  exceções verificadas e as capturas, nesta ordem. A exceção não tratada só
  sai quando o método termina, então um "never thrown" da linha 21 vem antes
  de um "unreported exception" da linha 13, como no `javac`;
- **o texto do programa e o texto feito em tempo de execução são objetos
  diferentes**: o literal é a string do JavaScript, o lido do teclado é um
  `String` embrulhado, e é isso que faz `nome == "Ana"` dar `false` — a lição
  de `equals` existe para mostrar. O `Integer` guarda o cache de -128 a 127,
  pelo mesmo motivo;
- **o `HashMap` é o do Java, balde por balde**, para o `println(mapa)` sair
  na ordem que sai lá. O `merge` e o `computeIfAbsent` põem a chave nova na
  frente do balde e o `put` no fim — duas chaves no mesmo balde trocam de
  ordem conforme o método que as pôs;
- **o rastro da exceção mostra só os quadros do programa.** O `java` mostra
  também os de dentro do JDK (`java.base/...`), e a trava os tira do lado de
  lá antes de comparar.

A `NullPointerException` diz de onde veio o nulo, como o Java 21 diz — e o
nome da variável só aparece com `-g`, que é o padrão do Maven; sem ele,
`<local1>`. A conferência compila com `-g` por isso.

**O Maven da CC-BE003 é o 3.9.11, e o que se confere é a saída inteira.** O
requisito 5 pede demonstrar um gerenciador de dependências e uma ferramenta
de build, e o que se demonstra é o terminal: o cabeçalho do projeto, cada
plugin na ordem do ciclo de vida, o `BUILD SUCCESS` e, quando falha, o bloco
de `[ERROR]` com o `-> [Help 1]`. `mavenSimulado.ts` faz isso por cima do
compilador e do `java` do simulador, e `mavenSimulado.test.ts` roda as
mesmas sequências de comandos no Maven de verdade (`EXIGE_MAVEN`; fora do
CI, `MAVEN_LOCAL`) e compara linha por linha, sem as linhas de download e
de tempo dos dois lados. O `ci.yml` baixa exatamente o 3.9.11: cada
`--- compiler:3.13.0:compile` nomeia a versão de plugin que ele liga, e o
Maven da imagem do runner muda sem aviso. O `exec-maven-plugin` não vem com
o Maven — sem versão no `pom.xml` o prefixo busca a última publicada —, e
por isso as lições e os casos a fixam.

Cinco coisas erram calado se escritas do jeito óbvio:

- **as mensagens do `javac` dentro do Maven têm os nomes inteiros.** O
  plugin chama o compilador pela API `javax.tools`, que devolve a mensagem
  sem o acabamento da linha de comando: `java.lang.String cannot be converted
  to int`, `location: class clube.App`. `comNomesQualificados`, em
  `javaTipos.ts`, liga isso só durante a compilação que o Maven faz — o
  `javac` do terminal continua encurtando;
- **o `target` guarda o que foi compilado, e não o que está escrito.** Mudar
  o código e rodar `exec:java` sem compilar roda a versão de antes, e é por
  esse retrato que o plugin diz "Nothing to compile" ou "Recompiling the
  module because of changed source code". Depois de uma compilação que
  falha, o `target/classes` fica vazio, e o `exec:java` não acha a classe;
- **o computador já usou o Maven uma vez.** Os plugins estão no repositório
  local, e o que se baixa na frente de quem estuda é só a dependência do
  projeto, na primeira vez que o `pom.xml` a pede. As dezenas de downloads de
  plugin de um computador zerado ensinariam que o Maven é uma cachoeira de
  linhas, e não que ele busca o que o projeto declara;
- **o lançador do `java` fala português num computador em pt-BR**, e a
  exceção que escapa do `main`, não: "Erro: Não foi possível localizar nem
  carregar a classe principal", "nenhum atributo de manifesto principal em
  target/clube-1.0.jar", mas `Exception in thread "main"`. "Unable to access
  jarfile" vem do código em C do lançador e continua em inglês;
- **o erro de XML do `pom.xml` é o do MXParser**, com a descrição de posição
  dele — o trecho volta até o `<` mais de dez caracteres antes do começo do
  texto, e nunca mais de 65. A etiqueta fechada com outro nome é
  "Non-parseable", e o arquivo que termina com etiqueta aberta é
  "Non-readable", sem linha nem coluna.

O que o simulador não faz — site, deploy, testes em Java, plugin que não
seja `exec:java` ou `dependency:tree`, `pom.xml` sem
`<maven.compiler.release>21</maven.compiler.release>` — sai como limite dele,
`[simulador]`, em português. Sem a versão, o Maven compila como Java 8, e o
simulador só conhece o 21.

**O driver existe por causa do `pom.xml`.** `java.sql` está sempre na
biblioteca; `org.sqlite` só quando a dependência está no classpath — pelo
`pom.xml`, ou pelo jar do repositório local no `-cp` do `java`. Sem ela,
`import org.sqlite...` é `package org.sqlite does not exist` e o
`DriverManager` responde "No suitable driver found for jdbc:sqlite:clube.db".
É a lição do gerenciador de dependências inteira, e ela acontece de verdade.
O analisador passou a conferir os `import` por isso: antes, o pacote que não
existe só falhava no uso, e quem importava sem usar compilava.

**O JDBC é o sqlite-jdbc 3.47.1.0 por cima do sql.js, e as esquisitices
ficam.** `javaJdbc.ts` guarda e consulta no mesmo SQLite das CC-BE001 e
CC-BE002, e as conversões do `ResultSet` passam por ele: `getString` de um
real é o `CAST` que o SQLite faz (`7.0`, `1.0e+20`), e não uma conta em
TypeScript. As mensagens são as do driver, com o nome e a frase do
`SQLiteErrorCode` em volta da do SQLite —
`[SQLITE_CONSTRAINT_UNIQUE] A UNIQUE constraint failed (UNIQUE constraint
failed: membro.nome)` —, e o `UNIQUE` sobre a chave primária é
`SQLITE_CONSTRAINT_PRIMARYKEY`, decidido pela `PRAGMA table_info`. E o que o
driver faz de estranho, o simulador faz: ler antes do `next()` devolve a
primeira linha, ler depois do fim devolve nulo, executar de novo o mesmo
comando reaproveita o mesmo `ResultSet`, o `Statement` fechado continua
executando, `executeQuery` de um `INSERT` insere e só depois reclama, e a
chave estrangeira só vale com `PRAGMA foreign_keys = ON`. `javaJdbc.test.ts`
confere tudo isso contra o driver de verdade.

Duas conexões para o mesmo arquivo dividem o mesmo banco, porque é assim o
primeiro DAO de todo mundo, com uma conexão por método. O banco volta para
os bytes do projeto quando a última conexão fecha e no fim do programa, e o
que estava numa transação sem `commit` volta atrás, como volta quando o
processo termina.

**E elas se travam como no SQLite, porque o primeiro DAO trava.** A leitura
que ainda tem linha por ler segura o arquivo, e a escrita de outra conexão
espera os três segundos do driver e desiste com `SQLITE_BUSY`: contar as
linhas e, com o `ResultSet` aberto, inserir pelo método que abre a própria
conexão é o construtor de banco que todo mundo escreve. O simulador deixava
passar, e quem achou foi a referência da CC-BE006 subindo no Javalin de
verdade. Medido no driver: a leitura esgotada, vazia ou fechada solta o
arquivo; a da mesma conexão não atrapalha; dentro de uma transação escrever
só reserva, e quem espera a leitura alheia é o `commit`; e o `SELECT` que não
lê tabela não segura nada. O que lê e o que escreve sai do opcode
`Transaction` do `EXPLAIN`, e não do texto: o `CREATE TABLE IF NOT EXISTS` de
uma tabela que existe não escreve, e o de uma nova escreve. O que não se
imita: quem lê durante a transação de outra conexão vê aqui o que ainda não
teve `commit`, porque o banco do sql.js é um só.

**Os oito laboratórios da CC-BE003 são uma tela só, com dois terminais.**
`LaboratorioDeJava` é o editor com a pasta e o terminal: nas seis primeiras
lições, o `javac` e o `java` de um JDK; nas duas últimas, o `mvn` e o `java
-cp` de um projeto Maven, com o banco. A lição diz o modo, e o terminal
(`terminalDoJava.ts`) não guarda nada: recebe a pasta e o estado — o que o
`javac` deixou, o projeto do Maven — e devolve o que escreveria e o estado
novo.

**A JVM roda o que foi compilado, e a tela mostra isso.** `javac Main.java`
deixa os `.class` na lateral, e `java Main` roda esses, e não o `.java`
aberto no editor. Mudar o código e rodar sem compilar roda a versão de antes
— a primeira lição cobra esse gesto (`classe-antiga`), porque é a JVM se
explicando sozinha: ninguém precisa acreditar que existe um bytecode quando
viu ele ficar velho. Por isso os dois comandos são dois botões, e não um
"Executar". O `java Main.java`, o lançador de um arquivo só, compila na
memória aquele arquivo e não acha a classe do arquivo ao lado, como no JDK
21.

As tarefas leem o código de agora e o registro do terminal. O código se
confere compilando e rodando por baixo, com o `Main` da variante — quem
escreveu "Clube Pioneiros: 2 unidades" direto no `resumo()` acerta a lição e
erra a variante — e com programas de teste escondidos (o do caixa, o da
inscrição, o do DAO) que chamam as classes da pessoa com outros valores. O
registro é o que só acontece fazendo: ver o `javac` recusar, ver o campo
privado protegido pelo compilador, ver o `unreported exception` cobrar o
tratamento, ver o driver faltar sem a dependência e o banco guardar de uma
execução para a outra. `metasDaCcBe003.test.ts` leva cada lição pelo
terminal, como a pessoa levaria, e `referenciasDaCcBe003.test.ts` roda as
referências, as variantes e os testes escondidos no JDK e no Maven de
verdade: o texto que a tarefa espera é o que o Java escreve.

Dois detalhes que a primeira versão errou. O nome com apóstrofo, Zé
d'Ávila, está no teste do DAO de propósito: ele quebra o SQL colado com `+`
e passa pelo `PreparedStatement`, e é a diferença que a tarefa existe para
cobrar. E a tarefa de persistência conta só as linhas que o programa
escreveu: a primeira execução do Maven tem as quatro linhas de download a
mais, e contar tudo dizia que a segunda execução tinha encolhido.

**O exemplo da teoria da CC-BE003 é o terminal dos dois comandos.**
`exemploComo: 'java'` mostra o `javac Main.java` e o `java Main` um depois do
outro, e com erro de compilação o segundo nem aparece — é a lição da vereda,
dita pelo quadro: sem `.class`, a JVM não tem o que rodar. `'maven'` mostra um
dos dois arquivos de um projeto, o `pom.xml` ou o `App.java`
(`exemploArquivo`), e os comandos do terminal em `exemploPedidos`; o outro
arquivo é o da cantina, em `exemploDeJava.ts`. As linhas de download e de
tempo do Maven saem dos dois lados, e com elas o traço repetido que sobra.
`exemplosDeJava.test.ts` monta cada quadro do simulador e cobra o texto da
lição caractere por caractere, e no CI cobra o mesmo do JDK 21 e do Maven
3.9.11. O exemplo é a cantina, e não o clube dos laboratórios.

O exemplo do jar achou um defeito do simulador: `java -cp
target/cantina-1.0.jar cantina.App` respondia que não achava a classe. O jar
do projeto no caminho de classes não era lido — só a pasta `target/classes` —,
e é justamente o jeito de rodar o jar que não diz onde está o `main`, que a
lição do Maven ensina depois do "nenhum atributo de manifesto principal".

**Quem roda o Maven de verdade nas travas não pode segurar o worker.** A
comparação chamava cada `mvn` por `spawnSync`, e um caso de três passos leva
mais de um minuto no runner. O worker do vitest parado esse tempo todo não
responde ao processo principal, e a execução saiu vermelha por "Timeout
calling onTaskUpdate" com todos os testes passando: o arquivo simplesmente
nunca relatou. `rodarNoMaven` é assíncrono por isso. Ferramenta de verdade
que leva minutos se chama sem bloquear.

**A CC-BE004 roda o pandas de verdade, e as rodas moram no nosso domínio.**
O Pyodide que a plataforma já servia traz o pandas 3.0.2 e o matplotlib 3.10.8
no lock, e o dono da plataforma escolheu os dois de verdade, e não um
simulador. Só que o pacote do npm traz o interpretador e mais nada: as rodas
moram no CDN do Pyodide, e CDN bloqueado no computador do clube dá
laboratório que não abre. `scripts/pacotesDoPyodide.mjs` baixa as treze rodas
que os dois pedem, confere cada uma pelo sha256 do `pyodide-lock.json` e as
guarda em `.cache/pyodide-pacotes/`; o `copiar-assets.mjs` as põe em
`public/pyodide/`, ao lado do Pyodide, onde o lock as procura. As travas leem
o mesmo cache, e o `ci.yml` e o `deploy.yml` o guardam entre execuções.
Ninguém baixa os dezessete megabytes ao abrir a teoria: o worker carrega o que
os `import` da célula pedem, e o matplotlib quando a célula desenha
(`pacotesDaCelula`) — o `df.plot()` importa o matplotlib por dentro, e o
Pyodide só baixa o que vê escrito.

**O núcleo é o que o IPython põe em volta, e mora num worker que guarda
estado.** `nucleoDoCaderno.ts` é Python num texto, rodado igual pelo worker e
pelas travas: as variáveis valem de uma célula para a seguinte, a última
expressão aparece como `Out[n]` — o ponto e vírgula a cala, e a coluna do
`ast` é em bytes, senão um "preço" antes dele a deslocaria —, `display()`
mostra no meio, a figura sai no fim da célula ou no `plt.show()` por um
backend próprio (`trilha_inline`, o inline do Jupyter), e o erro mostra só as
linhas das células. Os avisos seguem os filtros do IPython: os do Python, mais
o `DeprecationWarning` da própria célula. Mostrar todos fazia o
`ResourceWarning` de uma conexão esquecida numa célula aparecer em outra.

O worker é outro, e não o do Python das veredas anteriores, porque aquele roda
cada programa do zero e pode ser encerrado à vontade; este, encerrado, leva as
variáveis junto. Sem SharedArrayBuffer não há como interromper só a célula:
"Interromper" e a célula que passa do prazo encerram o worker, a tela diz que
as variáveis se perderam, e o runtime devolve a pasta da lição ao núcleo novo.
Quem esperava a resposta é solto na hora, e não no fim do prazo de carga.

**A tabela chega como dado, e não como HTML.** O Jupyter desenha o
`_repr_html_` direto na página; aqui qualquer objeto poderia ter um que
devolvesse o que quisesse. O núcleo lê o HTML que o pandas gerou — que tem o
corte, o "…" e as dimensões iguais aos do Jupyter — e devolve as células como
texto, e o React desenha. O Markdown das células de texto também é React, e
nunca HTML: o `<img onerror>` escrito numa célula aparece como texto. Cada
figura chega com o que se lê nela — título, rótulos, limites, e quantas
barras, linhas, pontos e fatias —, e a dispersão conta só o ponto desenhado: a
de oito linhas com um ausente mostra sete.

**Os dados são reais em todos os laboratórios, e nada foi plantado.** O dono
da plataforma escolheu os municípios do IBGE, o Censo 2022 e o PIB dos
municípios, tirados da API de dados por `scripts/dados-do-ibge.mjs`, que roda
à mão. Os arquivos ficam versionados em `public/assets/dados/ibge/`, porque as
lições citam números deles e as travas os conferem. O que a API traz de
esquisito fica: o município que existe na lista e não no Censo (Boa Esperança
do Norte), o nome que o Censo escreve com " - UF", os 273 nomes repetidos,
São Paulo com onze milhões. É por eles que as lições de juntar, de ausentes e
de atípicos existem. `metasDaCcBe004.test.ts` confere os fatos que os
enunciados citam.

**As tarefas perguntam ao núcleo, e não impõem nome de variável.** Cada lição
declara `perguntas`, expressões em Python que o núcleo avalia depois de cada
célula sobre o espaço de nomes de agora, com `quadros()`, `series()` e
`linha()` à mão: "algum DataFrame tem as 246 linhas de Goiás, em ordem". As
outras duas leituras são o que o caderno mostrou — ter o `dtypes` na tela, e
não ter chamado a função — e o gesto: a proposta aprovada antes do primeiro
código e o "Reiniciar e executar tudo" sobre as fontes de agora. Reiniciar
esvazia o espaço de nomes e as tarefas que perguntam a ele voltam a vermelho,
de propósito: o caderno que só funciona na ordem em que alguém o rodou à mão
não funciona. Duas armadilhas da conta: o Censo sozinho tem 5.570 linhas sem
ausente, e por isso "tratou os ausentes" pede a coluna `uf`, que só a junção
tem; e rodar as células que a lição entrega já fecha as tarefas de ver o
erro, que são gestos — a trava de "abre sem nada feito" olha o caderno sem
nada rodado.

**O caderno é o JupyterLab, com as teclas dele.** Edição e comando, a barra
verde e a azul, Shift + Enter roda e desce, A e B abrem célula, D D apaga, M e
Y trocam o tipo. A saída fica na célula e esmaece quando o código muda, e
reiniciar a mantém na tela com as variáveis vazias, como lá. O exemplo da
teoria é a cantina — oito vendas com um ausente, um atípico e uma segunda
tabela —, e `exemploComo: 'pandas'` mostra a transcrição do que a célula
mostrou, com a tabela como o pandas a escreve; `exemplosDePandas.test.ts` roda
cada um no núcleo e compara caractere por caractere. Gerar os exemplos achou
os três defeitos do núcleo escritos acima.

**A CC-BE005 roda o R de verdade, e o console é o REPL dele.** O dono da
plataforma escolheu o webR — o R 4.6 compilado para WebAssembly — e não um
simulador. O pacote do npm traz o R inteiro (48 MB) e `copiar-assets.mjs` o
põe em `public/webr/`, ao lado do Pyodide; ninguém o baixa antes de abrir um
laboratório da vereda. A licença dos binários do webR é a GPL-3, que se
combina com a AGPL pela seção 13 das duas.

A sessão (`nucleoDoR.ts`) não avalia nada por conta própria: escreve uma linha
no console do R, lê o que ele escreveu até pedir a próxima, e só então manda a
seguinte. É por isso que o "+" da linha que continua, o "Warning message:"
depois do comando, o "There were 12 warnings" e o "Error: unexpected symbol
in" saem exatamente como no RStudio — quem os escreve é o R. E o "Source" manda
`source("analise.R")`, que é o que o botão do RStudio faz: o valor solto no
script não aparece, que é a primeira surpresa de quem sai do console.

Entre um comando e outro o worker do webR atende pedidos avulsos, e é assim que
a tela lê o Environment, os gráficos e as perguntas das tarefas sem nada passar
pelo console. O núcleo em R mora num ambiente anexado como `tools:trilha`, como
o RStudio pendura o dele: no caminho de busca e fora do `ls()`. Três decisões
erram calado se invertidas:

- **a função do gráfico se lê da pilha, e não de um embrulho.** Embrulhar
  `hist()` para saber quem desenhou mudaria o que o R diz: o objeto que não
  existe sairia "Error in eval(cl, parent.frame())" no lugar de "Error: object
  'x' not found". O gancho `before.plot.new` lê `sys.calls()`, e o título e os
  rótulos que saíram vêm da lista de desenho do dispositivo, o padrão
  inclusive. O ggplot se lê no gancho `before.grid.newpage`, pelo
  `get_last_plot()`;
- **a página aberta continua aberta.** O dispositivo é um `png()` com a lista
  de desenho ligada; depois de cada comando a página é gravada e reaberta com
  o mesmo desenho, senão o `abline()` do comando seguinte daria "plot.new has
  not been called yet". A reaberta sem nada novo não vira gráfico, e a que
  ganhou algo por cima vem marcada `continuacao`, para o painel Plots trocar a
  imagem em vez de acrescentar outra;
- **o comando que não termina reinicia o R.** O GitHub Pages não liga o
  isolamento de origem, o webR fala com o R por mensagens, e por mensagem a
  interrupção não chega. Passado o prazo, o worker é encerrado e um R novo
  sobe com a pasta do projeto de volta — e o console diz que as variáveis se
  perderam. No Node, onde o canal é o de memória compartilhada, a interrupção
  chega e o R continua com as variáveis.

**O ggplot2 vem do repositório do webR, e a lista é nossa.** O dono da
plataforma escolheu o R base mais o ggplot2. O ggplot2 compilado mora no
repositório do projeto webR, que guarda só a versão mais nova de cada pacote:
o que a plataforma usa — nome, versão, arquivo e MD5 — está fixado em
`scripts/pacotesDoR.json`, e a build baixa e confere por ele, como as rodas do
Pyodide pelo lock. Se uma versão sair do repositório, a build para dizendo
qual, e `node scripts/pacotesDoR.mjs --atualizar` refaz a lista com o fecho das
dependências.

Os .tgz se desempacotam em JavaScript (`tarDoR.ts`), na primeira linha que
pede o ggplot2, e não pelo `untar()` do R: no canal de mensagens ele não volta.
Do mesmo canal veio o defeito que mais custou achar: **o servidor de
desenvolvimento manda todo .gz com "Content-Encoding: gzip"**, o navegador
descomprime antes, e o webR recebe imagens da instalação do R que já não são
gzip — todo gráfico, de qualquer dispositivo, morria com um erro sem mensagem,
só no `npm run dev`. O `vite.config.ts` serve os .gz do webR como arquivo.

**O laboratório da CC-BE005 é o RStudio, e os nomes dos painéis ficam em
inglês.** Script em cima à esquerda, console embaixo, Environment em cima à
direita, Files e Plots embaixo — o arranjo que o desbravador abre no
computador do clube. O RStudio não tem tradução para o português, e
"Ambiente" na tela daqui mandaria procurar uma aba que lá não existe; o que é
da plataforma (a Nova tabela, os avisos, as tarefas) fala português. As peças
moram em `rstudioJanela.tsx`, sem estado; as regras puras, em `rstudio.ts`.

Três decisões erram calado se invertidas:

- **o Ctrl+Enter manda a instrução, e não a linha.** Um ggplot escrito em
  quatro linhas terminando em "+" vai inteiro, como no RStudio. Mandar só a
  linha do cursor deixaria o console no "+ ", esperando o resto, e o gráfico
  certo não sairia. A conta é a que o R faz para mostrar o "+ ": parêntese
  aberto, aspas abertas ou linha terminando em operador (`instrucoes`);
- **o Source limpo vale para o script de agora.** O registro guarda o texto
  que rodou inteiro sem erro, e mexer no script depois desfaz a prova: o que
  só rodou aos pedaços, numa ordem que ninguém anotou, não é análise que outra
  pessoa refaça. Aviso não conta como erro (`terminouSemErro`) — o
  `geom_smooth()` escreve no canal de erro que fórmula usou;
- **comando que não chega ao R devolve o console.** Um pacote que não baixou
  rejeita o pedido dentro da sessão, e sem o `catch` a tela ficava em "O R está
  trabalhando…" para sempre. Ela escreve o motivo no console, com
  `[plataforma]` na frente, porque não foi o R que disse.

O Upload e a Nova tabela gravam em `dados/`, e o nome de um arquivo da lição é
recusado: senão o Censo do exercício seria trocado pelo arquivo de alguém, e
os números esperados, que se calculam desses arquivos, mudariam junto.

**O primeiro ggplot de um R novo saía sem nada lido.** O ggplot chama
`grid.newpage()` antes de haver dispositivo: o gancho anotava "grid", e só
então o R abria o png — e a abertura zerava o tipo da página. As métricas
saíam de um gráfico de base vazio, e as tarefas de histograma e de dispersão
não fechavam para quem desenhasse no ggplot antes de qualquer `hist()`. A
trava de motor não sentia, porque as lições de referência rodavam um `hist()`
antes. Do mesmo dia: fechar o dispositivo com `dev.off()` deixava no disco o
png da página reaberta, e ele vinha casado por posição com as medidas do
gráfico seguinte. Hoje cada png se casa com a página pela abertura e pela
ordem dentro dela.

**E o ggplot2 sorteia uma dica de boas-vindas.** Anexado numa sessão
interativa, ele escreve uma dica uma vez em cada dez, e o console é comparado
com o texto da lição: o `ci.yml` reprovou o exemplo de R de um PR que não
mexia em R. O núcleo troca o `.onAttach` do pacote no gancho de carga, e a
trava fixa a semente que cai na dica.

**O editor de código tem um tema claro, e o caderno da CC-BE004 precisava
dele.** As cores do editor são do tema escuro, e a célula do Jupyter é
branca: o código do caderno saía em cinza-claro sobre quase branco, a 1,4:1.
Nada estourava — o texto estava lá, e o realce também. `.ide-claro` veste as
cores do tema claro do VS Code, e o RStudio e o Jupyter a usam;
`temaClaroDoEditor.test.ts` mede cada cor nos dois fundos.

**O exemplo de R é a cantina, e o mês dela é inventado de propósito.** A
teoria da CC-BE005 roda no R de verdade (`exemplosDeR.test.ts`), com o fim de
semana da CC-BE004 — para a lição de R e Python fazer a mesma conta sobre a
mesma tabela — e um mês de vendas com a temperatura de cada dia, porque oito
linhas não dão correlação, amostra nem regressão. A regra do mês é uma só: o
calor vende suco e vende sorvete, e nada mais liga os dois; entre dias de 22 a
26 graus a correlação deles cai de 0,89 para 0,03.

A primeira versão do mês tinha a chuva baixando as duas vendas, e aí a
ligação não sumia em faixa nenhuma; achar uma faixa estreita em que ela
sumisse seria escolher o recorte pelo resultado, que é o erro que o módulo
ensina a desconfiar. A faixa foi fixada antes, e o mês foi refeito até a
ilustração sair limpa — num exemplo inventado isso é montar a história, e o
comentário em `exemploDeR.ts` diz isso.

**Os números da prosa de R são conferidos, e não só os quadros.** Escrevendo a
teoria de memória, seis números saíram errados e plausíveis: a correlação, a
inclinação, o R², a previsão, a média da amostra. O quadro de cada exemplo é
comparado com o console; o que a prosa cita fora dele fica numa tabela em
`exemplosDeR.test.ts`, cada trecho com a conta em R que tem de dar o mesmo
número.

**A CC-BE006 tem duas modalidades e cinco linguagens, e as tarefas de cada
modalidade são escritas uma vez.** O requisito 1 deixa a pessoa fazer o
projeto em Serviço (Node, C# ou Java) ou em Dados (Pandas ou R), conforme a
vereda que concluiu, e o dono da plataforma decidiu que todas valem. É a
decisão da CC-MB005, um andar acima: `projetoDeServidor.ts` guarda o contrato
da API das saídas do clube, os cenários da conferência e as tarefas das seis
lições de construção, e cada tarefa lê só o que a API respondeu e o que ficou
no log. Cada linguagem entra por como sobe a API (`SubirApi`) e como roda os
testes; o passo a passo é dela. Três cópias das tarefas divergiriam no
primeiro ajuste, e a mesma lição cobraria coisas diferentes conforme a
linguagem.

As tarefas que abririam verdes — aceitar o certo da beirada, não duplicar as
saídas iniciais, ler sem chave, a API continuar respondendo depois dos testes
— viajam como condição da tarefa que pede a mudança, pela regra de sempre.

**A internet dos projetos é guardada, e falha de dois jeitos.** O `fetch` do
Node simulado ia ao `fetch` do navegador — à rede de verdade, de dentro de um
laboratório. Hoje ele responde do `localhost` (o servidor que o próprio
programa subiu, que é como um teste conversa com a API) e de `redeExterna.ts`,
que tem modo: **fora do ar** a BrasilAPI responde 503, e o pedido volta com
resposta; **sem internet** o nome nem se resolve, e o `fetch` rejeita com
`fetch failed`. São o `if (!resposta.ok)` e o `catch`, e cada um esquece um
deles. Os outros motores vão perguntar ao mesmo módulo.

**O `node --test` é o do Node 22, e o `node:assert` escreve as mensagens
dele.** Cada arquivo roda num processo só dele, a saída é a do repórter
`spec`, e a mensagem da asserção que falha segue as regras do Node — a forma
curta quando os dois valores cabem em doze caracteres, a diferença com
`+ actual - expected`, a seta embaixo da primeira letra diferente, o código do
`assert.ok` que falhou. `testesNoNode.test.ts` compara com o `node --test` de
verdade, tirando as durações e o rastro de dentro do Node. O arquivo que deixa
um servidor ouvindo faria o de verdade esperar para sempre; aqui ele é
encerrado e o terminal diz por quê, com `[simulador]`.

E o `fs` simulado passou a ter pastas — `mkdirSync` e arquivo em `logs/` —,
porque o log consultável do requisito 4.2 mora num arquivo, e o `require`
relativo passou a partir da pasta de quem pede: o teste em `test/` pede
`../validar`.

**Em C#, a mesma API em dois projetos, e a memória vira banco no contêiner.**
A solução é a da lição de testes da CC-BE002 — a API em `Clube/`, o xUnit em
`Clube.Testes/` —, e o terminal abre na pasta dela: o `dotnet run` pede o
`--project Clube`, com a frase do SDK, e o `dotnet test` acha os dois. As
rotas recebem um `IRepositorio`, e a lição do banco troca o
`AddSingleton<IRepositorio, Memoria>` pelo `AddScoped<IRepositorio, Banco>`
sem mexer em rota nenhuma — é a injeção da CC-BE002 servindo para alguma
coisa. O `AddScoped` na memória é o caminho errado da lição de rotas: cada
pedido ganha uma lista nova, e a saída criada some no pedido seguinte.

A chave é uma variável de ambiente, que é o que o requisito 4.1 diz: o
`export` do terminal a põe, o `IConfiguration` a lê sem código nenhum, e a
conferência troca o valor do ambiente. Na de Node ela mora no `.env`, porque o
Node tem `--env-file`; o .NET não lê `.env`. Chave no `appsettings.json`
funciona e reprova o segredo: o arquivo vai para o repositório.

Três coisas do ASP.NET que a validação precisou, conferidas contra o de
verdade. **A web lê `"10"` como 10** se ninguém disser nada: o
`ConfigureHttpJsonOptions` com `JsonNumberHandling.Strict` é o que faz a
"vaga como texto" ser recusada, e `jsonDoDotnet.ts` passou a obedecê-lo. **O
corpo quebrado é uma `BadHttpRequestException`** lançada antes da rota, que
no Development sai na página de exceção, em texto: quem a responde em JSON é
um middleware com `try`/`catch` em volta do `await proximo()`. Por isso o
`app.Use` entrou no simulador, com o `HttpContext` que ele lê — o método, o
caminho, o `StatusCode` —, e o erro que o próprio ASP.NET acha no pedido vira
exceção do .NET quando há middleware, em vez de página na hora. E a exceção
que atravessa o `await proximo()` ganha o quadro do middleware na pilha, como
no .NET. **A data se confere com `DateOnly.TryParseExact`**, que quer quatro,
dois e dois algarismos e um dia que exista.

O simulador de C# tinha quatro buracos que só um projeto de verdade achou: a
propriedade estática com corpo (`public static List<Saida> Saidas => new()
{...}`) devolvia nulo; o setter de uma propriedade da biblioteca nunca
chegava ao corpo nativo dela; o `ReadFromJsonAsync` de uma página HTML
estourava em JavaScript, em vez de lançar a `JsonException`; e o ano da data
saía sem os zeros (`01/01/1`). E o Kestrel recusa com 400, antes de qualquer
rota, o cabeçalho que não é ASCII.

Cada referência de C# responde, em todo cenário de rotas, entrada, banco e
acesso, o mesmo que o ASP.NET Core 8 de verdade (`metasDaCcBe006Csharp.test.ts`,
com `EXIGE_DOTNET`). O programa ouve na 3000, e o comparador tira o endereço
do `app.Run` para o de verdade subir na porta que ele escolhe.

**Em Java, a API é do Javalin 6.7.0, e o corpo se lê como árvore.** O projeto
é Maven, `mvn compile exec:java` sobe a API e não termina, e o terminal fica
sem prompt até o Ctrl+C, como no `dotnet run`. A chave vem do ambiente pelo
`System.getenv`, com `export`, que o terminal do Java e o do .NET leem do
mesmo `ambienteDoShell.ts` — duas cópias aceitariam o mesmo `export` num
laboratório e o recusariam no outro. O log que a API escreve aparece na
pasta, só de leitura.

A armadilha da entrada é a do C# do outro lado: ligar o corpo a um registro
deixa o Jackson converter `"10"` em 10 e 2.5 em 2, e a validação passa por
quem nunca validou. A referência lê `ctx.bodyAsClass(JsonNode.class)`, e a
leitura de um `JsonNode` não converte nada.

Na lição da falha o registro `Saida` ganha o feriado, e o `Dados.java`, que é
só de leitura, deixava de compilar — a trava de motor passava porque usava a
referência inteira, e só a lição clicada viu. O registro guarda um segundo
construtor, de quatro valores, que passa `null`: é como um registro cresce
sem quebrar quem o usa.

Cada referência de Java responde, em todo cenário de rotas, entrada, banco e
acesso, o mesmo que o Javalin, o Jackson e o sqlite-jdbc de verdade
(`metasDaCcBe006Java.test.ts`, com `EXIGE_MAVEN`), parando e subindo de novo
na mesma pasta quando o cenário pede. O `ci.yml` baixa antes o que esses
testes usam, porque três arquivos de teste baixando no mesmo `~/.m2` ao
mesmo tempo é o que já fez o do sqlite-jdbc ser baixado à parte.

**A modalidade Dados coleta de uma associação guardada, e o token escolhe o
clube.** O requisito 3.2 pede um fluxo que colete de fora, trate, guarde e
publique, e o fora é a API de inscrições do campori em `api.associacao.example`
(`associacaoGuardada.ts`), num domínio reservado para não parecer o sistema de
ninguém. Ela tem o que um formulário exportado tem: páginas de vinte, a mesma
inscrição no fim de uma página e no começo da seguinte, a unidade escrita de
cinco jeitos, a idade como texto ou nula e a data em dois formatos. E cada
clube tem o seu token: a conferência põe no ambiente o de outro clube, e quem
deixou o token no código, ou escreveu o relatório à mão, traz o clube errado.

As seis lições ocupam os lugares das do Serviço — a coleta no das rotas, o
tratamento no da entrada, o banco e o relatório no do banco, o segredo no do
acesso, a falha e o log no da falha, os testes no dos testes —, porque a vereda
tem nove laboratórios e as duas modalidades os dividem igual. As tarefas
moram em `projetoDoFluxoDeDados.ts` — e não em `projetoDeDados.ts`, que é o da
CC-ES013 — e leem só o que o fluxo deixou na pasta: a coleta crua, o CSV
tratado, a tabela do banco, o relatório e o log.

**O Python do fluxo é o de verdade; só a rede é guardada.** `fluxoDePython.ts`
roda `python fluxo.py` e `python -m unittest` no CPython do Pyodide, com o
pandas, e troca o `urlopen` por um que pergunta a `redeExterna.ts`. As exceções
são as classes do próprio `urllib`, e por isso as mensagens são as de verdade:
"HTTP Error 503: Service Unavailable" e `<urlopen error [Errno -3] Temporary
failure in name resolution>`. A armadilha do Python não é a do Node:
`HTTPError` é filha de `URLError`, e quem trata só o `HTTPError` cai sem
internet. O interpretador vive entre execuções, e três coisas dele viveriam
erradas: os módulos do projeto (o teste importaria o `fluxo.py` de antes), os
manipuladores do `logging` (o segundo `basicConfig` não faz nada, e o log iria
para o arquivo da primeira execução) e o diretório. As três se refazem a cada
comando. O rastro de erro fica com as linhas da pasta do projeto, pelo caminho
absoluto, como o Python escreve desde a 3.9.

O laboratório (`LaboratorioDoFluxoEmPython`) tem um seletor de rede na barra do
terminal — normal, associação fora do ar, sem internet —, porque falha que
nunca acontece não se trata, e o requisito 7 pede provocar uma na
apresentação. O que o fluxo deixou passa para a execução seguinte, como num
computador: é assim que rodar duas vezes mostra se a segunda duplica.

**O R do fluxo também é o de verdade, e o Rscript em volta dele é nosso.** Não
há processo para abrir no navegador, mas há o console do webR, e o Rscript é o
console lendo o arquivo: `rscript.ts` manda o programa ao console uma expressão
completa por vez, e quem escreve "Warning message:", "In addition:", "There
were 12 warnings" e o "Calls: f -> g" (a opção `showErrorCalls`, que o R só
liga sozinho fora do console) é o próprio R. `sys.nframe()` é 0 no nível de
cima, e é por isso que o `if (sys.nframe() == 0)` do fluxo — o `if __name__`
do R — funciona aqui como lá. O que o console não faz e o Rscript faz se faz
por cima: parar no primeiro erro com "Execution halted", `quit(status = n)`
(o `quit` do R encerraria o webR) e o "unexpected end of input" do arquivo que
acaba no meio de uma expressão. `rscriptDeVerdade.test.ts` compara tudo isso,
e o `download.file`, com o Rscript de verdade (`EXIGE_RSCRIPT`; o CI instala o
r-base-core do Ubuntu).

O `download.file` é trocado por um que lê da rede guardada, com as mensagens
do libcurl — "trying URL", a barra de cinquenta sinais de igual, e no 503 um
aviso com o status seguido do erro "cannot open URL". É essa ordem que faz a
armadilha do R: quem escreve `tryCatch(..., error = )` não cai, mas o 503 só
estava no aviso, e o log fica dizendo "cannot open URL" sem o porquê. O R, no
meio de um comando, não tem como esperar resposta de fora; então o endereço
que a tabela ainda não tem interrompe a execução (o "abort", que nenhum
`tryCatch` pega), a resposta entra na tabela, e a execução recomeça do zero
com a pasta como estava. Só a última volta aparece. A resposta de erro da
rede guardada vem sem Content-Length: com ele, o libcurl do R 4.3 põe antes um
aviso "downloaded length 0 != reported length 0", que é defeito daquela versão.
E o nome que não se resolve sai com a frase do libcurl de hoje, "Could not resolve
hostname": o R só repete a do libcurl instalado, e o de antes escrevia "Couldn't
resolve host name". A máquina que confere pode ter qualquer dos dois — o runner do CI
e a sessão de desenvolvimento, com o mesmo 8.5.0 no número, deram um cada —, e a
trava traduz a antiga antes de comparar.

Entre execuções o webR continua de pé, porque ligá-lo custa segundos, e o que
um Rscript novo não teria é limpo antes de cada uma: as variáveis, os pacotes
que o programa anexou, as opções, o ambiente, as conexões e a pasta. Só as
conexões que o programa abriu: `closeAllConnections()` fecharia as do webR, e
o R morre ali com "non-local transfer of control".

**O RSQLite, o bit e o bit64 vêm da pasta do R 4.5 do repositório do webR.**
Os da pasta 4.6 não carregam no webR que a plataforma usa — o carregador para
em `bit.so` —, e o "RSQLite" de lá nem é o de sempre: leva o número de versão
do SQLite e chama o libcurl. Os de 4.5 funcionam no R 4.6. `DA_PASTA`, em
`pacotesDoR.mjs`, diz quais, e cada pacote da lista guarda de quem depende,
para o R instalar só o fecho do que o programa pede: o ggplot2 da CC-BE005 não
arrasta o testthat, e o fluxo não arrasta o ggplot2.

Os testes do R são do testthat, em `tests/test-fluxo.R`, com `source("../fluxo.R")`
no começo — o `test_dir` roda de dentro da pasta tests —, e o terminal roda
`Rscript -e 'testthat::test_dir("tests")'`. O resumo do testthat conta
expectativas, e o requisito fala de testes: a conferência pede ao resultado do
`test_dir` quantos blocos `test_that` rodaram e quantos falharam. E sem token
o fluxo de R diz o que falta com `message()` e sai com `quit(status = 1)`: o
`stop()` sairia como "Error in token()" e "Execution halted", que é o programa
caindo.

A tela é uma só para as duas linguagens, `LaboratorioDoFluxoDeDados`, e o que
muda entre elas é `LinguagemDoFluxo`: os comandos, o motor, a conferência, o
realce e o passo a passo (`passos.pandas` e `passos.r`, que toda tarefa tem).
O R diz em que ordem a saída e o erro saíram, e o terminal os mostra
misturados como o Rscript os escreve.

**A CC-BE006 pede a CC006 e uma de cinco, e "uma destas" é campo próprio.**
O requisito 1 pede a CC006 **e**, conforme a modalidade, uma das cinco veredas
de Back-end. Em `preRequisitos` as cinco seriam exigidas juntas; sem elas, a
vereda abriria para quem não fez nenhuma. `umaDestas` guarda as alternativas,
e `alternativasQueFaltam` devolve as cinco quando nenhuma está concluída, e
nada quando uma está. A tela as nomeia ligadas por "uma destas", e nunca por
"e": com "e", a pessoa iria fazer as cinco. Não é uma lista de listas em
`preRequisitos`, pela razão escrita lá: duas formas para a mesma coisa.

Qual das cinco vale para qual modalidade quem decide é o laboratório
(`LaboratorioDoProjetoDeServidor`): ele só oferece a linguagem cuja vereda está
concluída, e mostra as outras trancadas com o nome da vereda que as abre.
Escondê-las faria a pessoa achar que a vereda tem uma linguagem só. A escolha
fica no navegador, por conta, como a plataforma da CC-MB005, e a escolha
guardada de uma linguagem que deixou de estar liberada volta à pergunta.

**Nove lugares, e as duas modalidades nos mesmos seis.** As seis lições de
construção de cada modalidade ocupam seis lugares, um assunto cada
(`LICAO_DO_LUGAR`, em `metasDaCcBe006.ts`): os dados chegando, conferir o que
chega, o banco, o segredo, a falha de fora e os testes. A teoria de cada lugar
fala das duas, e o laboratório abre a da pessoa. A insígnia é do laboratório,
e não da linguagem: fazer em Node ou em R rende a mesma. As outras três lições
são de todo mundo: a proposta e a apresentação são caderno
(`propostaDoServidor.ts`), e as versões são o terminal no repositório da
linguagem.

**A proposta só aceita a modalidade liberada, e a origem decide a
modalidade.** O caderno recebe as modalidades cujas veredas estão concluídas, e
o examinador devolve a proposta que escolhe outra, com o nome das veredas que
faltam. A origem dos dados é uma escolha, e não só um texto: um serviço recebe
de quem o usa, pelas rotas, e um fluxo busca numa fonte de fora. A planilha que
alguém do clube digita não é nenhuma das duas, e é a primeira em que todo mundo
pensa. Na apresentação, desligar o servidor e o vídeo gravado não valem como
falha provocada: o primeiro não tem reação para explicar, o segundo não é
provocado durante nada. E a reação explicada diz o que quem usava viu **e** a
linha do log — sem o log, é uma afirmação que ninguém na sala confere.

**O terminal obedece ao `.gitignore`, porque o requisito 4.1 é sobre ele.** O
terminal da CC003 não lia `.gitignore`, e o `git add .` levaria o `.env` de
todo mundo. Hoje o arquivo novo que o `.gitignore` da raiz esconde some do
`git status` e do `git add .`; pelo nome, o Git recusa e diz como forçar, e o
`git add -f` força. O que já está num commit continua acompanhado, como no Git:
pôr o `.env` no `.gitignore` depois de commitá-lo não o tira da história. As
regras moram em `gitignore.ts`, sem importar nada, porque o terminal e as
tarefas da CC-BE006 leem o mesmo arquivo.

**O repositório das versões é o projeto da pessoa, na linguagem dela, e o
segredo nunca esteve nele.** `repositorioDoServidor.ts` monta cinco histórias
com o texto de cada etapa das lições de construção, quinze commits em quatro
dias e cinco mudanças sem commit em cinco arquivos — a conta da CC-MB005. O
fluxo de dados tem menos arquivos que a API, e os cinco testes entram um por
commit. As lições de coleta começam com o token escrito no código; na história,
as versões de antes trazem um lugar marcado no lugar dele, porque um commit com
o token o deixaria no repositório para sempre e a tarefa do segredo nunca
fecharia. O `.env` do Node está no disco, como estaria na máquina de quem
escreveu, e o `.gitignore` o esconde.

**A árvore limpa daqui pede também o segredo fora de todo commit.** Como tarefa
própria ela abriria verde — a história chega limpa —, e por isso viaja junto da
árvore limpa (`arvoreLimpaSemSegredo`). Ela confere todo commit de todo ramo, o
arquivo `.env` ou `.Renviron` e o valor dele dentro de qualquer outro arquivo:
o token copiado para o `.Renviron.example` vaza por outra porta. E diz o
conserto que existe: apagar não tira da história, e o certo é trocar o segredo.

**O README da API é cobrado contra o código.** As rotas que ele descreve são as
que o código declara (Express, Minimal API e Javalin, cada um do seu jeito, com
`:id`, `{id}` e `{id:int}` comparados como a mesma coisa), e as variáveis de
ambiente são as que o código lê — `leituraDoRepositorioDeServidor.ts`. É a
decisão das permissões do README da CC-MB005. Num fluxo, que não declara rota,
o README descreve as quatro etapas. A variável vai pelo nome, e nunca pelo
valor: o README vai para o repositório. E a seção se acha pelo título dela, e
não pelo primeiro título que casa: "# Fluxo das inscrições do campori" casava
com "fluxo", e a trava lia a descrição como se fosse a seção das etapas.

**A CC-SI001 roda num simulador de C, e o CI o confere contra o gcc 13.3 e o
Valgrind 3.22.** É o caminho das veredas de Dart, de Kotlin, de Swift, de C#
e de Java, pela escolha do dono da plataforma: um interpretador do pedaço da
linguagem que a vereda ensina, em TypeScript (`cLexico.ts` com o
pré-processador, `cSintaxe.ts`, `cTipos.ts`, `cAnalisador.ts`,
`cDiagnosticos.ts`, `cMemoria.ts`, `cExecucao.ts`, `cFormatos.ts`, juntados em
`cSimulado.ts`). O comando é `gcc -Wall -g`, e as mensagens são as dele num
terminal em `C.UTF-8`, com as aspas curvas, a calha de cinco colunas, o til
embaixo do resto e os rótulos do aviso de formato descendo em escada. Os
casos de `casosDeC.ts` foram tirados do gcc e do Valgrind de verdade, e
`cSimulado.test.ts` roda cada um nos dois (`EXIGE_GCC`; fora do CI,
`GCC_LOCAL`).

**A versão do gcc é a da imagem, e a imagem se fixa pelo nome.** A conferência
mora num job próprio do `ci.yml`, o `c`, em `ubuntu-24.04`, que traz o gcc 13.3
e o Valgrind 3.22. Ela já esteve dentro do `check`, em `ubuntu-latest`, e a
imagem trocou de gcc por baixo dele: o PR do simulador ficou vermelho sem ter
mudado nada de C — o gcc 15 escreve outras mensagens. `ubuntu-latest` é um nome
que muda de dono, e versão de compilador conferida contra ele é versão que
ninguém escolheu.

**Cada variável mora num endereço, e a memória é de bytes.** É isso que faz o
ponteiro existir de verdade: `&x` é um número, `*p` lê os bytes que estão
lá, o arranjo que passa do fim escreve na variável do lado, e seguir o nulo
derruba o programa com "Segmentation fault (core dumped)" — porque o
endereço 0 não pertence a região nenhuma, e não porque alguém escreveu um
`if`. Os endereços são os de um executável PIE no Linux (0x5555… e 0x7fff…),
e o heap é o da glibc: o pedaço do `malloc`, o tcache que devolve o mesmo
endereço ao próximo do mesmo tamanho, e o bloco liberado com o próximo da
lista embaralhado pelo safe-linking — é por isso que ler depois do `free`
devolve 5, e não o que estava lá.

**A saída tem o buffer da glibc, e o buffer morre com o processo.** No
terminal ela sai a cada linha; num cano, só quando enche ou quando o
programa termina. O programa que escreve "antes" e cai mostra "antes" no
terminal do laboratório e não mostra nada no cano das travas, que é o que
acontece no computador do clube. O mesmo buffer entra na conta do Valgrind:
são os 1.024 ou 4.096 bytes a mais do "total heap usage", devolvidos quando
o processo termina direito e "still reachable" quando ele cai.

**O Valgrind é o heap dele.** Debaixo dele os blocos moram em 0x4a7c…, com
uma faixa vigiada de cada lado, e o acesso que cai fora de um bloco vivo vira
"Invalid read" ou "Invalid write", com onde o bloco foi alocado e onde foi
liberado; o erro repetido no mesmo lugar conta uma vez por contexto. O
vazamento se classifica como ele classifica: alcançável pelas globais é
"still reachable", alcançável só por um perdido é "indirectly lost", e o
resto é "definitely lost", agrupado pela pilha da alocação, do menor para o
maior. Duas coisas não se imitam e os casos dizem: o valor sem iniciar lido
dentro da glibc ("Conditional jump or move depends on uninitialised
value(s)", com os quadros de `__printf_buffer`), e a linha do estouro de
pilha, que varia de uma execução para outra no Valgrind de verdade.

**Os avisos saem na ordem do gcc, que são duas passadas.** Primeiro os da
leitura, função por função, com as variáveis sem uso no fim de cada uma, da
última declarada para a primeira. Depois os que vêm da otimização mesmo em
`-O0`, na unidade inteira: o valor usado sem ter recebido nenhum, o
ponteiro usado depois do `free`, a recursão infinita e o fim de função sem
`return`. E "unused" e "set but not used" são regras diferentes: a variável
iniciada e nunca lida é "unused"; a que recebeu valor depois — ela, um
elemento ou um campo — é "set but not used"; o valor de uma atribuição
usado numa condição conta como leitura.

**O analisador avisa só quando sabe.** A nota do gcc que aponta a linha do
cabeçalho do sistema (`/usr/include/string.h:407`) não sai, porque o
simulador não tem o cabeçalho; o aviso sai. E depois de um erro de sintaxe a
leitura pula até o próximo ponto e vírgula, como o gcc: o `int n = 3` sem
ponto e vírgula engole o `printf` seguinte, e o `n` sai como "unused".

**Esquecer o arquivo na linha do gcc é erro do ligador.** Cada `.c` é uma
unidade, com os próprios `#include`: o `main.c` compila sozinho com o
protótipo que o `lista.h` prometeu, e só ao juntar se descobre que ninguém
escreveu a função — "undefined reference to `soma'", com o caminho inteiro
que o `-g` grava e o `collect2` no fim.

**Acima do quadro do main há pilha, e o `%s` cai dentro do printf.** Duas
coisas que as primeiras lições acharam rodando contra o gcc de verdade. O main
começava colado no topo da pilha, e o primeiro índice além de um vetor local
derrubava o programa — no Linux ele lê o que o sistema empilhou antes do main
(o endereço de volta, os argumentos, o ambiente) e segue: o laço que passa um
do fim é o erro mais comum de C, e não costuma cair. E o texto ruim no `%s`
cai no `strlen` que o Valgrind põe no lugar do da glibc, de dentro dos quadros
do printf, e é esse o rastro que ele escreve.

E o `-fstack-protector` não se imita. O gcc do Ubuntu o liga sem ninguém
pedir: escrever além de um vetor local mata o programa na volta da função
com `*** stack smashing detected ***`. O simulador não tem o canário, e por
isso nenhuma lição escreve além de um vetor da pilha — a escrita além do
bloco se ensina no heap, onde o Valgrind a acusa igual nos dois.

O que o simulador não faz, e diz: o `long` mora num número do JavaScript, que
guarda 53 bits; a memória sem iniciar começa zerada; e a pilha comporta
`PROFUNDIDADE_MAXIMA` chamadas encaixadas — a de verdade comporta muito
mais, mas cada chamada de C gasta vários quadros do JavaScript, e o limite
fica abaixo do de qualquer navegador para a queda ser a mesma em todo lugar.
O que a linguagem tem e o simulador não (`goto`, inicializador com nome de
campo, literal composto) sai como `[simulador]`, em português.

**Os nove laboratórios da CC-SI001 são um terminal de Linux com o gcc e o
Valgrind.** `LaboratorioDeC` é o editor com a pasta e o terminal
(`terminalDoC.ts`): `gcc -Wall -g -o clube clube.c` deixa o executável na
pasta — ele aparece na lateral —, e `./clube` roda **o executável**, e não o
código do editor. Mudar e rodar sem compilar roda a versão de antes, e a
primeira lição cobra esse gesto (`velho`): é a diferença entre compilado e
interpretado, que a vereda existe para mostrar. Os botões digitam o comando,
pela razão do Executar da CC-FE005.

O gcc do terminal é sempre o `gcc -Wall -g`: a linha sem os dois é recusada
com `[simulador]`, e não compilada calada com os avisos de um gcc que a pessoa
não pediu. As mensagens do bash ficam em inglês, porque o terminal é um Linux
em `C.UTF-8` — é a língua das mensagens do gcc que o simulador imita.

**Cada modelo carrega o defeito da lição, e o defeito é o que o gcc de
verdade faz igual.** O laço das notas começa no 1 em vez de passar do fim, e o
vetor das idades recusa mais de cinco em vez de transbordar: escrever além de
um vetor da pilha encontra o `-fstack-protector`, que o simulador não imita, e
ler além dele lê o que o sistema pôs ali — no laboratório que nasceu com o
`<=`, o total saía certo no gcc de verdade, e a lição prometia um defeito que
não acontecia. `referenciasDaCcSi001.test.ts` roda cada modelo e cada
referência no gcc e no Valgrind de verdade, com toda entrada que as tarefas
usam, no job `c` do `ci.yml`.

As tarefas (`metasDaCcSi001.ts`) leem o código de agora, compilando e rodando
por baixo com entradas que a pessoa não escolheu, e o Valgrind por baixo
também: o programa que escreve as linhas certas vazando, ou escrevendo fora do
bloco, não fecha. Toda tarefa que confere o código cobra que ele compile sem
aviso. E "o programa pediu memória" se conta pelos blocos do próprio programa
(`blocosPedidos`, do executor), e não pelo resumo do Valgrind menos dois: os
dois blocos da glibc só existem se o programa leu do teclado e escreveu na
tela.

**O exemplo da teoria da CC-SI001 é o terminal dos dois comandos.**
`exemploComo: 'c'` mostra o gcc e o `./cantina` — ou o `valgrind
--leak-check=full ./cantina`, com `exemploValgrind` —, montados por
`exemploDeC.ts` do simulador com a saída na tela. `exemplosDeC.test.ts` cobra
o texto da lição, e roda cada programa no gcc e no Valgrind de verdade. Ela
achou três coisas: o `-Warray-compare` de dois vetores comparados com `==`, o
`p[0]` usado depois do `free` que o gcc aponta na chamada inteira, e a leitura
de um bloco devolvido que dá número sorteado — a glibc escreve nos primeiros
dezesseis bytes um ponteiro embaralhado e uma chave, e o exemplo lê depois
deles.

**A CC-SI002 roda num simulador de C++, e o CI o confere contra o g++ 13.3 e
o Valgrind 3.22.** É o caminho da CC-SI001, pela escolha do dono da
plataforma, e reaproveita dela o pré-processador, a memória de bytes e o heap
da glibc (`cMemoria.ts`): os blocos que o `new` pede são os mesmos pedaços, e
o resumo do Valgrind sai da mesma conta. Em cima vem o que é do C++
(`cppSintaxe.ts`, `cppTipos.ts`, `cppAnalisador.ts` com
`cppAnalisadorExpr.ts` e `cppAnalisadorStd.ts`, `cppExecucao.ts`,
`cppBiblioteca.ts`, juntados em `cppSimulado.ts`). O comando é
`g++ -Wall -g`, e `cppSimulado.test.ts` roda cada caso de `casosDeCpp.ts` nos
dois, no mesmo job `c` do `ci.yml`, com o mesmo `EXIGE_GCC` (fora do CI,
`GCC_LOCAL`). Os casos se geram rodando os programas no g++ de verdade, por
`gppDeVerdade.ts`, e não se escrevem à mão.

**A biblioteca é a libstdc++ por fora: o que se mede é o heap.** O Valgrind
de uma lição de C++ conta os bytes de cada `std::string`, de cada nó de
`map` e de cada bloco de controle de `shared_ptr`, então o simulador pede o
que ela pede. A string guarda até quinze letras dentro de si e, crescendo,
dobra a capacidade; o vector cresce para o dobro, e a lista entre chaves pede
o tamanho exato; o nó de `map` é 32 bytes mais o par, arredondado a oito; o
`make_shared` põe a contagem junto do objeto (16 + T) e o `shared_ptr(new T)`
a põe num bloco à parte de 24. A exceção mora num bloco de 128 + sizeof(T),
e a mensagem de um `runtime_error` num texto com contagem de referências, de
tamanho + 25. Tudo foi medido, e os casos cobram.

**O bloco de 72 KiB só existe quando o programa liga a libstdc++.** O g++ do
Ubuntu liga com `--as-needed`: o `#include <iostream>` sozinho já liga,
porque inicia os fluxos padrão, mas `<vector>` incluído e não usado, o `pair`
e os algoritmos, que moram todos no cabeçalho, não ligam nada. Contar pelo
`#include` punha o bloco num programa que não o tem. `marcarBiblioteca` liga
pelo uso: um tipo da biblioteca que apareça, um `new`, um `throw`.

**Uma exceção que ninguém pega não desfaz a pilha.** É a primeira fase do
Itanium ABI: antes de desfazer, o runtime procura quem pegue, e sem ninguém o
`terminate` roda ali mesmo, no `throw`. Nenhum destrutor roda, o buffer da
saída se perde no abort, e a pilha continua inteira para o Valgrind ler —
por isso o vector de `main` aparece "still reachable", e não perdido. O
objeto da exceção é "possibly lost", porque o runtime guarda um ponteiro
para o meio dele, e a mensagem é achada "via heuristic: stdstring". O
handler do terminate pede o nome demangled ao `__cxa_demangle`, que aloca a
menor potência de dois que caiba no nome, e o resumo conta esse bloco. A
mesma regra vale para toda queda: `morrendo` liga no sinal, e nenhum `finally`
do executor roda destrutor depois disso.

**A regra do aviso de variável sem uso é a do C++, e não a do C.** O `++` e o
`+=` contam como uso, e só o `=` puro deixa a variável "set but not used";
escrever por uma referência também conta. A referência sem uso avisa sempre;
o objeto de classe com destrutor nunca. A struct sem destrutor depende de como
começou: copiada de outro objeto é "set but not used", construída por um
construtor do programa não ganha aviso, porque a chamada conta como uso. E o
"set but not used" some da função que teve erro, enquanto o "unused" fica.
`casosDeCpp.ts` tem um caso para cada forma.

**O g++ dá nome de biblioteca ao elemento, e a dedução tira o nome.** `v[0] +
1` num vector de struct diz ‘__gnu_cxx::__alloc_traits<std::allocator<P>,
P>::value_type’ {aka ‘P’}, e o `m["a"]` diz o `mapped_type` do map
(`elementoDe`). O `auto` e o modelo deduzem o tipo de verdade, sem o apelido
(`semApelido`): `auto e = v[0]` é ‘P’, e o `[with T = P]`. Com `v[0]` de um
lado da conta, o g++ mostra a linha e não sabe onde pôr o acento — e o
simulador também não põe (`semMarca`). Dentro de um modelo, ele sublinha a
expressão inteira, sem rótulo.

**Duas conversões do programa não se encadeiam.** `U a("A")` com
`U(std::string)` é uma conversão da biblioteca dentro de um construtor
escolhido diretamente; como argumento de `U(const U&)` seriam duas, e o C++
proíbe. Sem essa regra o simulador acusava ambiguidade entre os dois
construtores num programa que o g++ compila calado.

**O relógio é de mentira e mede passos.** O `chrono::steady_clock::now()` lê
os passos do programa vezes `CUSTO_DO_PASSO_NS`, medido contra o g++ -O0 para
o número sair da mesma ordem de grandeza. O absoluto é da máquina; o que os
requisitos 5 e 6 pedem é a razão entre duas soluções, e o relógio guarda essa
razão sem depender de quem está rodando o navegador ao lado.

**E a biblioteca soma ao relógio o que os passos não contam.** Dentro de um
`std::set` há alocação, comparação e rebalanceamento, que no g++ -O0 custam
uns duzentos nanossegundos por elemento, e aqui seriam um passo só: a
primeira versão da lição de medir saía com o conjunto quatrocentas vezes mais
rápido que a lista, onde o computador do clube mostra sete. Os custos foram
medidos contra o g++ — procurar na árvore, pôr um nó novo, o `push_back`, a
volta do for de intervalo, que no -O0 são três chamadas ao iterador — e
entram em `gastar`, fora do limite de passos: o limite existe para o laço sem
fim, e não para o relógio. Com eles, a lista e o conjunto da lição saem a
1.840 e 312 µs, contra 1.756 e 263 no g++.

**Três defeitos do simulador que só os laboratórios acharam**, todos hoje com
caso em `casosDeCpp.ts`. O `std::ws` não existia, e é o que come o Enter que
o `cin >>` deixa antes do `getline`. Atribuir um temporário a uma struct
(`total = total + v`) saía ambíguo entre a atribuição por cópia e a por
movimento: o desempate da ligação de referência — a `&&` no temporário ganha
da `const&` — faltava (`rankDaReferencia`). E o `min_element` ignorava o
`operator<` que o programa escreveu, e comparava como se fosse número.

**Ler um double pelo `cin` pede memória, e o Valgrind conta.** O `num_get`
da libstdc++ junta os caracteres num texto do ABI antigo, com `reserve(32)`:
um bloco de 57 bytes por leitura que passa da sentinela, devolvido no fim, e
que dobra além de 32 caracteres. Sem isso, o "total heap usage" de qualquer
programa que lê nota saía com três blocos a menos que o do g++.

**A nota do `cout` cita a linha do `#include`.** "In file included from
main.cpp:2" é a linha onde o `<iostream>` entrou, e não a primeira do
arquivo: o modelo que abre com o enunciado num comentário mostrava o número
errado. O pré-processador guarda onde cada cabeçalho da biblioteca entrou
(`incluidoEm`).

**Os laboratórios da CC-SI002 são a tela da CC-SI001 com outro compilador.**
`LaboratorioDeC` virou `LaboratorioDeCompilador`, e o que muda de uma vereda
para a outra é a `Linguagem` — o comando, o realce, as extensões — e o
`Compilador` do terminal (`terminalDoC.ts`, com o `GPP` em
`terminalDoCpp.ts`). O executável velho, o ./ esquecido e o Valgrind são o
mesmo bash, e escritos duas vezes divergiriam no primeiro ajuste. Do mesmo
trabalho: o terminal escrevia as mensagens do driver com as do gcc antigo; o
de verdade diz `cc1plus: fatal error: x.cpp: No such file or directory`
(`cc1` no C), e as aspas do "missing filename after ‘-o’" são curvas.

As tarefas são o arranjo da CC-SI001: compilam e rodam o código de agora,
com uma **variante** de entrada, e o Valgrind por baixo onde a lição é de
memória. O que é do C++ se confere no código só onde a saída não responde,
porque a saída certa pelo jeito do C passaria em todas: a troca por
referência e não por ponteiro, a classe, o contêiner e não o vetor de
tamanho chutado, o modelo e não as três cópias, nenhum `new` nem `delete`.

**Privado é o que o g++ protege, e quem confere é ele.** A lição de classes
cola no fim do arquivo uma função que tenta mexer em `nome` e em `membros` de
fora (`ESPIA`) e cobra que o g++ recuse duas vezes, com "is private within
this context". Procurar `private:` no texto aprovaria a classe com os campos
depois do `public:`.

**O tempo medido se confere sem saber quanto ele vale.** A lição de medir
cobra que a lista maior leve mais tempo que a menor, e que o conjunto saia
mais rápido que a lista; a de desempenho, que dez mil passagens fiquem abaixo
de 10 ms e levem mais que cinco mil. O número escrito à mão passa na primeira
conta e cai na segunda. A justificativa mora num arquivo de texto ao lado do
código e tem de citar os tempos que o programa de agora mede.

**A lição pesada espera a pessoa parar de digitar.** Conferir roda o
programa com milhares de dados, e conferir a cada tecla travaria o editor:
`conferirDepoisDe` atrasa as tarefas, e `limiteDePassos` dá ao terminal o
teto da lição em que o programa demora de propósito — a conta de laço dentro
de laço com quinhentas passagens. Com dez mil, o terminal desiste e diz que o
laço "não termina, ou demora demais", que é a frase do simulador para os
dois casos.

**A teoria da CC-SI002 é a cantina, e cada exemplo roda no g++.** O
`exemploComo: 'cpp'` é o terminal da CC-SI001 com o g++ (`exemploDeCpp.ts`),
montado do simulador, e `exemplosDeCpp.test.ts` cobra o texto da lição e roda
cada programa no g++ e no Valgrind de verdade. O tempo é a exceção: o quadro
mostra o do relógio do simulador, e a comparação troca os números por N dos
dois lados. A teoria escreve isso para quem lê, no tópico do `std::chrono`:
no computador do clube o número muda, e a razão entre as soluções fica.
Escrever os exemplos achou um limite que ficou: o for de intervalo sobre uma
lista entre chaves, `for (int n : {100, 200, 400})`, sai como limite do
simulador.

O que o simulador não faz, e diz: herança e função virtual (a vereda trabalha
com classes que não herdam), as funções de entrada e saída do C (escreve-se
pelos fluxos), o `-Wuninitialized` (cuja posição sai da otimização, e cujo
valor lido é lixo que muda de execução para execução), e o inteiro de 64 bits
sem sinal perto de 2^64, onde o número do JavaScript colapsa os valores no
`npos`.

**A CC-SI003 roda num simulador de Go, e o CI o confere contra o Go 1.24.7.**
É o caminho das veredas de C, de C++, de C# e de Java, pela escolha do dono
da plataforma: um interpretador do pedaço da linguagem que a vereda ensina
(`goLexico.ts`, `goSintaxe.ts`, `goTipos.ts`, `goAnalisador.ts` com
`goAnalisadorExpr.ts`, `goValores.ts`, `goExecucao.ts`, juntados em
`goSimulado.ts`), e a biblioteca escrita em Go por cima (`goBiblioteca.ts`):
as funções sem corpo são as que o Go escreve em assembly ou no runtime, e o
executor as atende pelo nome, em `goNativos.ts`. É por ser Go de verdade que
`fmt.Println` "returns 2 values" na mensagem e `time.Duration` sai "int64 type
time.Duration": são as declarações, e não uma tabela ao lado. `casosDeGo.ts`
foi tirado do Go de verdade (`goDeVerdade.ts`, com o gerador fora do
repositório), e `goSimulado.test.ts` roda cada caso nos dois — no job `c` do
`ci.yml`, com `EXIGE_GO` (fora do CI, `GO_LOCAL`).

O que muda de máquina para máquina sai normalizado dos dois lados
(`normalizarGo`): a pasta, o `+0x…` de cada quadro, os argumentos em
hexadecimal, os quadros de dentro do próprio Go e o número das rotinas que não
são a main, que depende de quantas o runtime criou antes. O detector de
corrida de verdade escolhe qual acesso relata primeiro pela ordem em que as
rotinas rodaram; contra ele, os casos de corrida conferem só os avisos, as
linhas e o código de saída.

Quatro regras do Go que erram calado se escritas do jeito óbvio:

- **variável sem uso é erro, e só se acha no fim da função.** O compilador
  guarda os dez primeiros erros na ordem em que acha, ordena por linha e
  escreve "too many errors" com a posição do décimo; numa função cheia de
  erros, o "declared and not used" pode ficar de fora. E atribuir não é usar:
  `y = 2` deixa `y` sem uso, e `x++` conta como uso;
- **a constante é exata.** `0.1 + 0.2` é uma conta entre constantes, feita
  em fração (`racionalDe`), e vira 0.3 de float64: `x := 0.1 + 0.2` imprime
  0.3 e `x == 0.3` é verdade. Somar dois `float64` guardados em variáveis
  dá 0.30000000000000004, como em qualquer linguagem;
- **o `%v` de um float é o `%g` mais curto, com expoente a partir da sexta
  casa**, e não da vigésima primeira, como no JavaScript: `1e6` sai `1e+06` e
  `123456.0` sai `123456`. O `float32` sai pelo mais curto que volta ao mesmo
  float32 (0.33333334);
- **o `int` mora num número do JavaScript.** A conta que passa de 2^53 dá a
  volta pelos 64 bits em BigInt, e o `MaxInt64` se escreve certo, mas o número
  guardado perde os últimos bits — é limite do simulador.

**O escalonador tem quatro núcleos e um relógio por rotina.** Anda sempre a
rotina pronta que está mais atrás no tempo, no núcleo que se livra primeiro:
com até quatro rotinas, cada uma corre no seu núcleo e o tempo total é o da
mais lenta; com mais, elas disputam os quatro. Dormir é adiantar o próprio
relógio, e as esperas de rotinas diferentes se sobrepõem — três `Sleep` de
100 ms em fila dão 300 ms, em três rotinas dão 100. O custo de cada instrução
(`CUSTO_DA_INSTRUCAO_NS`) foi medido contra o Go num laço de primos: o
sequencial deu 1,07 ms aqui e 0,84 ms lá, e o ganho do concorrente, 2,4× nos
dois. O número absoluto é da máquina do simulador; o que o requisito 5 compara
é a razão.

A primeira versão andava em rodadas, um passo de cada rotina por vez, e a
rodada custava o passo mais caro dos quatro: as rotinas se dessincronizam, e
quatro rotinas de trabalho igual davam 2,8× em vez de quase 4.

**A corrida acontece de verdade, e é por onde a pausa cai.** Com mais de uma
rotina viva, toda instrução pausa, e o `total++` lê, pausa e escreve. A pausa
vem **antes** do custo da instrução: o trecho entre duas pausas paga o que ele
executa. Cobrada antes da pausa, a leitura ficava de graça, a rotina que
acabou de ler continuava sendo a mais atrasada e escrevia antes de qualquer
outra ler — e nenhum incremento se perdia, sem erro nenhum. Com `-race`, cada
célula guarda quem a escreveu e leu por último, com o relógio vetorial de cada
rotina; o canal, o `Mutex` e o `WaitGroup` sincronizam os relógios, e o
acesso sem ordem garantida com o anterior vira o "WARNING: DATA RACE", uma vez
por par de linhas, com "Found N data race(s)" e código 66 no fim.

**A rotina nova leva um microssegundo para entrar num núcleo**
(`PARTIDA_DA_ROTINA_NS`). Sem isso, `go fmt.Println("talvez nunca")` seguido
do fim da main imprimia as duas linhas, e o Go de verdade quase nunca imprime
a primeira: a main segue e termina antes. É a lição de o programa não esperar
quem ele criou.

E a ordem do `range` num mapa é sorteada a cada laço, como no Go, com
semente fixa: imprimir um mapa pelo `fmt` ordena as chaves, percorrer não.

**O `GOMAXPROCS` muda os núcleos do escalonador, e é o requisito 3 rodando.**
A função e a variável de ambiente (`GOMAXPROCS=1 ./clube`) mudam quantos dos
quatro núcleos as rotinas usam. Com um só, elas continuam existindo e se
revezando — concorrência —, e o tempo da versão concorrente volta a ser o da
sequencial, porque só uma anda de cada vez. É a diferença entre concorrência e
paralelismo medida no relógio, e não só dita numa frase.

**Os laboratórios da CC-SI003 são o Linux da CC-SI001 com o `go`.**
`terminalDoGo.ts` imita o `go mod init`, que escreve o `go.mod` na pasta, o
`go build`, que deixa ali um arquivo só com o nome do módulo, o `go run` e o
`./clube` — com as mensagens copiadas de uma execução do `go` de verdade: o
`go.mod` que falta, o "no go files listed", o "unknown command", e o
"exit status N" que só o `go run` escreve. O `./clube` roda o binário do
último `go build`, e não o código do editor. A variável na frente do comando
vale para aquela execução, e o `GOOS=windows go build` deixa um `clube.exe`
que o Linux recusa com "Exec format error" — é o binário único do requisito
2.5, um arquivo com tudo dentro, para outro sistema.

O que o programa escreve em arquivo volta para a pasta, e o terminal devolve a
pasta nova com o `go.mod` também: é a primeira tela de compilador em que o
comando muda os arquivos, e não só o estado.

As tarefas (`metasDaCcSi003.ts`) seguem o arranjo da CC-SI001, com três
diferenças. **A ordem das rotinas não se confere**: quatro avisos que chegam
juntos saem em qualquer ordem no Go de verdade, e a tarefa compara o conjunto.
**O tempo é medido, e a variante prova que é**: a mesma conta com um limite
maior tem de levar mais tempo, e o número escrito à mão não cresce. E **o texto
sobre o tempo cita o tempo de agora** — a comparação e a explicação têm de
trazer os números que o programa de agora mede, e não os do exemplo do
comentário, que são outros de propósito.

**A corrida nem sempre aparece no total do Go de verdade.** Dez mil
incrementos por rotina perdem somas no simulador, que pausa entre ler e
escrever; no computador do clube, quatro rotinas curtas muitas vezes terminam
uma antes de a outra começar, e o total sai 40000. A lição não promete o total
errado: ela manda procurar com o `-race`, que acusa a corrida pelo que o
programa pode fazer, e o passo a passo diz isso. A trava contra o Go de
verdade compara o relatório do detector, e não o total do modelo.

**O servidor do projeto da CC-SI003 é o `net/http` escrito na biblioteca do
simulador, e conferido contra o Go 1.24.7.** O requisito 6 deixa a pessoa
escolher entre uma ferramenta de linha de comando e um serviço, e o serviço
precisa de `net/http` e `encoding/json`. Eles moram em `goBibliotecaWeb.ts`,
escritos em Go onde a regra se escreve em Go — o `HandlerFunc` que chama a si
mesmo, o `Header` que é um mapa com métodos, o `Encoder` que escreve no
`io.Writer` que receber, o `io.ReadAll` —, e nativos em `goNativosWeb.ts` e
`goJson.ts` onde o Go de verdade usa reflexão ou o sistema. As funções da
biblioteca escritas em Go não aparecem na pilha de quem estuda (`biblioteca`,
no `FuncInfo`), como as do Go também saem da pilha que as travas comparam.

`ProcessoGo` (`goServidor.ts`) roda o programa até o `ListenAndServe` e para
ali, com a rotina principal em "IO wait": sem servidor, ninguém pronto é
impasse; com ele, é o processo esperando o próximo pedido. Cada pedido vira
uma rotina nova, criada "by net/http.(*Server).Serve in goroutine 1", como a
de cada conexão do Go. `goServidor.test.ts` sobe cada caso de
`casosDeGoHttp.ts` no simulador e, no job `c` do `ci.yml`, no Go de verdade
(`goHttpDeVerdade.ts`), e compara código, cabeçalhos na ordem em que o Go os
escreve, corpo e terminal. Quatro regras do `net/http` erram calado se
escritas do jeito óbvio, e todas foram medidas nele:

- **ganha o padrão mais específico, e não o primeiro registrado** — as regras
  do Go 1.22, com método, curinga, `{resto...}` e `{$}`. Dois padrões em que
  nenhum é mais específico que o outro derrubam o programa no registro, com a
  linha de cada um; o caminho sem a barra do fim é redirecionado com 301; e o
  caminho que existe com outro método responde 405 com `Allow`, e não 404;
- **os cabeçalhos valem no momento do `WriteHeader`**: mexer depois não muda
  nada, e o segundo `WriteHeader` não muda o código — escreve "superfluous
  response.WriteHeader call" no log, com a linha de quem chamou;
- **sem `Content-Type`, o tipo é adivinhado dos primeiros bytes**, e um JSON
  escrito à mão sai como `text/plain`. Acima de 2048 bytes o corpo vai em
  pedaços, sem `Content-Length`;
- **o pânico num handler não derruba o servidor**: o `net/http` o recupera,
  escreve "http: panic serving" com a pilha e fecha a conexão sem resposta. O
  `log.Fatal` e o `os.Exit` derrubam, de dentro de um handler ou não, e o
  pedido seguinte é recusado.

O JSON tem as regras dele, também medidas: só campo exportado entra, com o
nome da tag; as chaves do mapa saem em ordem; `<`, `>` e `&` saem escapados;
o número sai no formato mais curto, com expoente só fora de 1e-6 a 1e21; ler
casa a chave sem diferença de maiúscula, ignora o campo que não existe e
continua depois de um erro de tipo. O `Unmarshal` confere a sintaxe do
documento inteiro antes de escrever ("unexpected end of JSON input"), e o
`Decoder` lê um valor e para ("unexpected EOF", e "EOF" no fluxo vazio).

E o `Fprint` passou a escrever em qualquer `io.Writer`, chamando o `Write`
dele: antes ele só sabia de arquivo, e o `fmt.Fprintf(w, ...)` de todo handler
iria parar num arquivo com o nome do `ResponseWriter`. O `strings.Reader` e o
arquivo aberto passaram a ler de verdade — o `Read` deles devolvia zero para
sempre, e o primeiro `io.ReadAll` travaria a aba —, e o `bufio.Scanner` sobre
um arquivo aberto lê o arquivo, e não o teclado.

**A mensagem de pânico com várias linhas é recuada**, como o runtime do Go
faz: cada linha depois da primeira ganha um tab. O conflito de rotas é a
primeira mensagem de várias linhas que o simulador escreve.

**E uma linha do caso pode ser incerta no Go de verdade.** A rotina que a
`main` não espera às vezes chega a imprimir antes de o processo acabar,
conforme a carga da máquina — e com os servidores rodando ao lado, no mesmo
job, passou a chegar. O caso declara a linha em `talvez`: o simulador escreve
o caso comum, e a conferência contra o Go aceita a linha a mais.

**O projeto da CC-SI003 é uma lição com duas modalidades, e a escolha é da
pessoa.** O requisito 6 diz "um serviço ou uma ferramenta de linha de
comando", e o dono da plataforma decidiu que as duas valem. A lição pergunta
antes de abrir e lembra a resposta neste navegador, por conta, pela decisão da
CC-BE006; cada modalidade tem o próprio rascunho, e trocar leva ao projeto da
outra como ele ficou. As tarefas moram em `projetoDaCcSi003.ts`, e não em
`LICOES_DA_CC_SI003`: são duas listas para uma lição só, com ids próprios
(`cli-` e `http-`), e o tipo da lição é `LicaoDoGo`, as sete de cima mais
`'projeto'`.

As duas pedem a mesma coisa por baixo — um binário só, que lê o que vem de
fora, devolve o que se pediu e **diz** o que deu errado em vez de cair —, e
conferem o programa rodando, nunca o código:

- a **ferramenta** roda com as opções da lição e de novo com o arquivo de
  outro clube, por outro nome: a lista escrita à mão e o `"membros.csv"`
  escrito no código acertam a primeira e erram a segunda. O resumo vai na
  ordem em que a unidade aparece no arquivo, e não na alfabética: em bytes,
  "Águia" vem depois de "Tucano", e "ordem alfabética" no enunciado seria uma
  armadilha que o `sort.Strings` não resolve;
- o **serviço** sobe escondido, um processo novo por cenário, e recebe os
  pedidos que o examinador mandaria, de novo com o `dados.go` de outro clube.
  A lista de inscrições antes da primeira tem de ser `[]`: a nunca criada sai
  `null` em JSON, e o motivo diz isso. O pedido errado volta 400, 404 ou 409,
  e o `http.Error` sem `return` inscreve mesmo assim — o cenário confere que
  só a inscrição certa entrou.

O gesto é o que se apresenta: o binário rodado no terminal com `-arquivo`, ou
uma resposta ao cliente de testes vinda do servidor das fontes de agora. E o
README é o roteiro da apresentação: ele cita cada opção que o código declara
com o pacote `flag`, ou cada rota que ele registra, lidas do próprio código.

**No terminal do Go, o servidor fica de pé.** O programa que chega ao
`ListenAndServe` não volta para o prompt: `interpretarGo` devolve o
`ProcessoGo` em `servidor`, e a tela o guarda, manda a ele os pedidos do
cliente de testes da CC-BE001 e o derruba no Ctrl+C. O que ele escreve chega
ao terminal conforme os pedidos chegam. O Ctrl+C do `go run` escreve
"signal: interrupt" depois do ^C, e o do `./clube` não escreve nada — medido
no Go de verdade (`textoDoCtrlC`). O `log.Fatal` num handler derruba o
processo, o prompt volta, e o `go run` diz o "exit status 1".

O `ProcessoGo` passou a tratar o que o simulador não imita como o
`executarGo` trata: escreve o `[simulador]` e encerra o processo, em vez de
deixar a exceção subir até a tela.

**O exemplo da teoria da CC-SI003 é o terminal do laboratório, com a
cantina.** `exemploComo: 'go'` mostra o `main.go` do módulo `cantina` e os
comandos que se digitariam — `go build` e `./cantina`, ou os que o tópico
escrever em `exemploPedidos`. Um passo que começa por um método (`GET
/cardapio`) é um pedido ao serviço que o comando anterior deixou de pé, e sai
como a troca da CC-BE001. Os quadros saem de `exemploDeGo.ts`, que roda o
mesmo `interpretarGo` do laboratório, e `exemplosDeGo.test.ts` roda os mesmos
comandos e pedidos no Go 1.24.7 de verdade. O que muda de uma execução para
outra sai normalizado dos dois lados: o tempo medido, e o relatório da
corrida, de que se compara o que ele acusa — o Go de verdade conta ora uma
corrida, ora duas, a da leitura e a da escrita da mesma linha. Os exemplos
com rotinas escrevem cada resultado na sua posição e a `main` escreve
depois, porque a ordem em que as rotinas terminam muda de uma execução para
outra, e o exemplo da main que não espera faz a rotina dormir antes de
escrever: sem isso, o Go de verdade às vezes a deixa escrever.

**A CC-SI004 roda num simulador de Rust, e o CI o confere contra o Rust
1.97.0.** É o caminho das veredas de C, de C++ e de Go, pela escolha do dono
da plataforma: um interpretador do pedaço da linguagem que a vereda ensina
(`rustLexico.ts`, `rustSintaxe.ts`, `rustAnalisador.ts`, `rustVerificador.ts`
para os tipos, `rustEmprestimo.ts` para o verificador de empréstimos,
`rustLints.ts` para os avisos, `rustExecucao.ts`, `rustNativos.ts` e
`rustValores.ts`, juntados em `rustSimulado.ts` e `rustCompilador.ts`), e a
biblioteca escrita em Rust por cima (`rustBiblioteca.ts`): as assinaturas são
Rust, e o executor atende os corpos pelo nome. `casosDeRust.ts` foi tirado do
cargo de verdade, e `rustSimulado.test.ts` roda cada caso nos dois — no job
`c` do `ci.yml`, que instala o 1.97.0 pelo `rustup` e liga `EXIGE_RUST`
(fora do CI, `RUST_LOCAL`). A versão é fixa porque as mensagens do rustc e do
verificador são o que as lições ensinam, e mudam de uma versão para outra.

O programa é um arquivo só, o `src/main.rs`: `mod` sai como `[simulador]`. E
método da biblioteca que existe no Rust e não está aqui sai como limite do
simulador, em português (`rustMembrosReais.ts`), e não como o E0599 de um
erro de digitação.

Quatro regras do rustc erram calado se escritas do jeito óbvio, e todas foram
medidas nele:

- **a struct não é "never constructed" se o código vivo nomeia o tipo** — numa
  assinatura de função viva, no corpo, ou no campo de outra struct viva, em
  cadeia. O campo que ninguém lê continua avisando;
- **o E0277 de um limite de genérico aponta três lugares**: o argumento
  ("unsatisfied trait bound"), o tipo sem o `impl` e o limite que pediu. O que
  vem no meio depende de quantos `impl` o traço tem: nenhum ("this trait has
  no implementations"), um (aponta o cabeçalho dele) ou vários (lista os
  tipos);
- **o Display de uma referência nomeia o tipo de dentro**, com a nota
  "required for `&T` to implement `std::fmt::Display`";
- **o pânico de uma função da biblioteca aponta para dentro dela**, no
  caminho `/rustc/<commit>/library/...` da versão fixa — o `split_at` no meio
  de um "ã" diz em que bytes do texto a letra está.

**O cargo guarda o que compilou, e o terminal mostra isso.**
`terminalDoRust.ts` imita o `cargo init` (que mantém um `src/main.rs` que já
existe e escreve o `.gitignore` com `/target`), o `cargo build`, o `cargo
check` e o `cargo run`, com as mensagens copiadas do cargo de verdade em
`terminalDoRust.test.ts`. Build sem mudança não compila de novo: o cargo
repete os avisos que já tinha dado, sem a linha "Compiling" — e build que
falhou compila de novo na vez seguinte. O pânico sai com o código 101, e o
`cargo run` não acrescenta nada quando o programa sai com outro código que
zero. O `./target/debug/clube` roda o executável do último build, e não o
código do editor, que é a primeira lição: mudar e rodar sem compilar roda a
versão de antes.

**Os oito laboratórios da CC-SI004 são um terminal de Linux com o cargo.**
`LaboratorioDeRust` é o editor com o `Cargo.toml` e o `src/main.rs`, e o
terminal embaixo. Os modelos moram em `modelosDaCcSi004.ts`, as referências
em `referenciasDaCcSi004.ts` (lidas pela trava de motor e pela que clica), e
as tarefas em `metasDaCcSi004.ts`, que compilam e rodam o código de agora com
uma **variante** de entrada ou de `main` — o mural escrito à mão acerta a
lição e erra a variante. `referenciasDaCcSi004.test.ts` roda cada modelo e
cada referência, com toda entrada que as tarefas usam, no rustc de verdade.

Três decisões erram calado se invertidas:

- **toda lição traz o `Cargo.toml`.** Sem ele o cargo de verdade responde
  "could not find `Cargo.toml`", e a trava de motor não sente — ela monta a
  pasta sozinha. Quem achou foi a trava que clica;
- **as três recusas do módulo 6 se veem pelo código do erro**, os três num
  `cargo check` só (E0382, E0502 e E0597), e o conserto se confere pelo
  programa escrevendo as mesmas três linhas de antes. Consertar não basta para
  o requisito 4.5, que pede explicar cada um: a `EXPLICACAO.md` tem uma seção
  por erro, e cada seção precisa falar do motivo daquela recusa — a posse, o
  empréstimo, até onde o valor vive. No módulo 2 é o contrário: o `.clone()`
  é recusado, porque copiar a lista inteira cala o compilador sem ensinar o
  empréstimo;
- **a lista de chamada do módulo 7 é a do módulo 8 da CC-SI001**, reescrita
  com `Option<Box<No>>`. O requisito 5 pede comparar a gestão de memória, e a
  comparação é a `COMPARACAO.md` ao lado do código, com as seções Em C, Em
  Rust e O que muda para quem escreve, citando o malloc e o free de lá e a
  Box e o drop daqui.

**O exemplo da teoria da CC-SI004 é o terminal do cargo, com a cantina.**
`exemploComo: 'rust'` mostra o `src/main.rs` do pacote `cantina` e o que o
terminal escreve no `cargo run` — ou nos comandos que o tópico escrever em
`exemploPedidos`, como `cargo check` ou `cargo run -- pastel 3`. Com erro de
compilação, nada roda depois. Os quadros saem de `exemploDeRust.ts`, que
guarda o que já compilou como o cargo — a segunda execução não escreve
"Compiling" —, e `exemplosDeRust.test.ts` roda os mesmos comandos no cargo de
verdade, num pacote chamado `cantina`. O que muda de máquina para máquina sai
normalizado dos dois lados: a pasta, o tempo do "Finished", o número da
thread do pânico e o "Blocking waiting for file lock on package cache", que o
cargo escreve quando várias compilações correm juntas. Essa última custou um
`ci.yml` vermelho com todos os programas certos.

Escrever os exemplos achou um defeito do simulador: o `as_deref` de um
`Option<Box<T>>` devolvia a própria Box, e o `match` sobre o resultado
quebrava o executor. O tipo esperado unificava cedo demais com o retorno
genérico, antes do ajuste que a biblioteca faz (`AJUSTADOS_DEPOIS`, em
`rustVerificador.ts`), e o nativo não atravessava a Box.

**O simulador de Rust tem heap, e ele foi medido, e não lembrado.** A CC-SI005
pede comprovar que o programa não vaza (requisito 3.4) e comparar a memória
com a versão em Python (5), e para isso o Valgrind precisa contar os blocos
que o Rust de verdade pediria. Os valores do executor são objetos do
JavaScript e não têm bloco nenhum: `rustHeap.ts` conta, ao lado deles, o que o
cargo 1.97 pede, e as regras saíram de um alocador global que escreve cada
pedido, rodado contra cada operação:

- o que se faz de uma vez (`to_string`, `clone`, `vec![]`, `String::from`,
  `read_to_string`) pede o tamanho exato, e zero não pede nada;
- crescer pede o maior entre o dobro, o que falta e o mínimo do tipo — 8 para
  bytes, 4 para itens de até 1 KiB —, e é um `realloc`, que o Valgrind conta
  como um pedido e uma devolução;
- o `collect` de uma fonte confiável (um vetor, uma faixa, o `map` deles) pede
  o exato; o de `split`, `filter` e `lines` começa no mínimo e dobra. Por isso
  os iteradores levam a dica de tamanho (`dica`), e cada nativo que devolve um
  iterador diz se a guarda ou a perde (`dicaDoIterador`);
- o `format!` com todos os argumentos literais sai exato, porque o rustc os põe
  no texto; com variável, estima o dobro dos pedaços literais (ou zero, se o
  texto começa por um argumento e os pedaços somam menos de 16) e cresce a cada
  escrita;
- o `HashMap` pede baldes em potência de dois, um byte de controle por balde
  mais 16, e uma tabela nova e não um `realloc`;
- o std pede nove blocos antes do `main`, 1 KiB na primeira escrita na saída e
  8 KiB na primeira leitura da entrada, e deixa 544 bytes alcançáveis no fim.

Quem registra é o executor: todo objeto que sai de uma expressão sem
registro é registrado no tamanho exato pelo tipo estático dela, e depois de
todo nativo o que ele mudou cresce se não coube. Só quem nasce de outro jeito
— `format!`, `collect`, `with_capacity`, `replace`, o rascunho da ordenação —
registra antes de sair. Assim um nativo novo que cria texto ou vetor já entra
na conta sem ninguém lembrar dele.

Quem devolve é uma varredura dos quadros vivos, entre uma instrução e outra,
quando o que se pediu desde a última passa de meio KiB ou de 0,5% do que está
vivo. Não é o `drop` na hora: os totais saem exatos, porque o Rust devolve no
fim tudo o que ninguém vazou, e o pico do DHAT sai igual ou acima do de
verdade, no máximo 1 KiB ou 1% acima. A trava confere essa margem, e só nela;
o resto é igual linha por linha. Com a varredura a cada instrução o pico
batia em 32 bytes, e o teste levava vinte segundos.

O DHAT mede o `realloc` devolvendo o bloco velho antes de contar o novo: com
a ordem contrária, o vetor das fichas dobrando faz um pico com as duas cópias
juntas, que o DHAT de verdade não mostra. E vazar é decisão explícita no Rust
— `leak`, `Box::leak`, `mem::forget` —: o bloco vazado sai da varredura, é
"definitely lost", e o que ele alcança é "indirectly lost".

Os quadros do bloco perdido são os do programa — `<busca::Tabela>::inserir
(main.rs:34)`, `busca::main (main.rs:80)` —, com a linha da chamada em cada
um. Os de dentro do std (`alloc::raw_vec::...`) não saem: o Valgrind de
verdade os escreve, e a comparação os tira antes de comparar. O DHAT também
não conta leituras e escritas no heap, e diz isso numa linha `[simulador]` no
lugar das duas dele.

**O `Instant` anda pelos passos e pelos pedidos.** O relógio do Rust é
`passos × custo do passo + pedidos × custo do pedido`, um par para o
executável de depuração e outro para o otimizado (`RELOGIO_RUST`), medido na
busca do campori: carregar o arquivo pede um bloco a cada texto, e buscar
quase não pede nenhum. Com um custo só, uma das duas metades sairia com o
dobro do tempo da outra. E `cargo build --release` deixa
`target/release/<pacote>`, que roda no relógio otimizado.

O nome do pacote saiu do `Cargo.toml`: era `clube` escrito no terminal, e a
CC-SI005 chama o executável de `busca` nas três linguagens.

**O simulador de C++ abre arquivo, recebe argumentos e mede o pico.** A
busca da CC-SI005 lê as fichas com `std::ifstream`, escolhe o que fazer pela
linha de comando e se mede no DHAT. O `ifstream` pede o que a glibc pede — 472
bytes do `FILE` ao abrir, e 8 KiB de buffer só se abriu —, o `main` com dois
parâmetros recebe o `argv` no alto da pilha, como o Linux o põe, e o terminal
entende `-O2` e `valgrind --tool=dhat`. O pico sai da `Memoria` (`vivos` e
`pico`), que conta também os blocos da biblioteca: o DHAT os conta.
`cppMedicao.test.ts` compara a busca com o g++ e o Valgrind de verdade, linha a
linha no memcheck e nas três linhas do DHAT.

**O temporário que se rouba é o que a expressão produziu.** O executor movia
toda célula marcada como temporária, e um `const Ficha& f` ligado ao
`Ficha{...}` de quem chamou é a célula do temporário com nome de lvalue: o
`fichas.push_back(f)` movia em vez de copiar, e o Valgrind contava uma cópia
de texto a menos por ficha do que o g++ — 25.718 pedidos onde o de verdade fez
32.444. `temporarioDe` pergunta a categoria da expressão, e o que uma conversão
acabou de criar conta como temporário mesmo vindo de um lvalue: é o
`"texto"` que vira `std::string`.

**A conta de 64 bits que passaria de 2^53 para, e diz.** O `unsigned long`
mora num número do JavaScript, que guarda 53 bits: o djb2 em 64 bits perdia os
bits de baixo no terceiro caractere, e são eles que decidem o `% 1024`. As
quatro mil fichas caíam no balde zero, a tabela parecia lenta, e nada na tela
dizia por quê. Hoje a conta inteira de 8 bytes cujo resultado exato passa de
2^53 é `[simulador]`, e o recado manda fazer a dispersão em `std::uint32_t`,
que dá a volta igual no g++ e aqui. A busca de referência é escrita assim.
O simulador de Go tem a mesma guarda, na conta e no deslocamento à esquerda
(`deslocarAEsquerda`), com o recado do `uint32`. A pergunta é de exatidão
(`naoCabeNoNumero`), e não de faixa segura: uma potência de dois grande cabe
inteira no número, e `int64(-1) << 63` continua dando o menor int64.

**O nome do arquivo na linha "Command:" do Valgrind é escapado como ele
escapa.** O espaço vira `\ `, a barra invertida vira `\\`, e todo byte fora do
ASCII imprimível vira `_` — um por byte, então o "ã" de Kauã vira `__`. As
aspas ficam como estão. É uma regra só para C, C++ e Rust
(`argumentoNaLinhaDoValgrind`), porque é o Valgrind quem escreve a linha.

**O relógio do C++ cobra a biblioteca do texto, e tem duas tabelas.** Com os
custos da CC-SI002, que foram medidos em laços de inteiros e num `std::set`, a
busca saía três a onze vezes mais rápida que o g++ -O0 em tudo o que mexe com
`std::string`. Cada pedido ao heap, cada acréscimo e cada comparação de
textos, o `stoi`, o objeto que um vetor muda de buffer e o `getline` ganharam
custo próprio, medidos um a um no g++ -O0, e o nó novo do conjunto desceu de
60 para 44 porque o pedido dele passou a ser cobrado à parte: as duas lições
de tempo da CC-SI002 continuam saindo onde saíam. O `-O2` tem a sua tabela
(`CUSTOS_DO_O2`): o passo quase some, e o malloc e o `getline` custam o mesmo,
porque a glibc e a libstdc++ são as mesmas nos dois.

**O `HeapAlloc` do simulador de Go é o que se alcança, e não o que se
pediu.** O Go não conta bloco nenhum que o programa veja; depois de um
`runtime.GC()`, o `runtime.ReadMemStats` diz a soma dos objetos vivos, cada um
na classe de tamanho do alocador. `goHeap.ts` faz essa conta: percorre o que as
rotinas vivas e as globais do programa alcançam, e soma o runtime e os pacotes
importados como medidos no Go 1.24.7 (86.816 bytes, e o `net/http` acrescenta
47.944). A busca do campori sai a 527.360 bytes, e no Go a 528.776 a 534.024, conforme a
execução. Quatro coisas erram calado se feitas do jeito óbvio:

- **o pedaço guarda a linha inteira.** O `strings.Split` devolve fatias da
  linha, e não cópias: o nome de uma ficha segura os trinta bytes da linha de
  onde saiu. O texto do JavaScript não tem identidade, então os pedaços se
  registram pelo conteúdo, com a fila das linhas de onde saíram
  (`OrigensDeTexto`), e o pedaço vivo prefere a linha que outro pedaço já
  segura — sem isso, um nome repetido em duas fichas puxaria a linha da outra.
  Contando cada pedaço por si, a busca dava 8% a menos;
- **o objeto com ponteiros acima de 512 bytes leva um cabeçalho de 8.** É do
  Go 1.22 em diante, e muda a classe: uma fatia de fichas de 48 bytes cresce
  para 18 depois de 8, e para em 4.266 e não em 5.120. O `capacidadeNova` errava
  isso, e com ele o `cap()` que o programa imprime;
- **o mapa é uma tabela suíça**, de oito lugares por grupo e até 1024 por
  tabela, e cada pedaço dele se arredonda sozinho — arredondar a soma contava
  5% a mais;
- **o campo que o simulador não calcula é recusado.** O `MemStats` é declarado
  inteiro, para ter a forma de verdade, e ler `TotalAlloc` ou `Mallocs` sai
  como `[simulador]`: zero seria um número plausível e errado.

O que fica de fora, e por isso o número sai perto e não igual: a vivacidade das
variáveis (no Go, a que o resto da função não usa já não segura nada) e a
análise de escape. A trava, `goHeap.test.ts`, compara o crescimento das
fatias byte a byte, os pedaços e os mapas a 1% e 2%, e a busca a 2% e, com o Go
na máquina, a 3% dele.

**O relógio do Go cobra a biblioteca, como o do C++.** Sem custo nenhum fora
das instruções, carregar as fichas saía três vezes mais rápido que o Go. O
`Scan`, o `Text`, o `Split`, o `Atoi`, o pedido ao alocador, cada byte de
memória nova e a comparação de textos ganharam custo próprio
(`CUSTOS_DA_BIBLIOTECA_GO`, em `goValores.ts`, e não em `goExecucao.ts`: o
`goNativos.ts` o importa, e o laço de ESM devolveria `undefined`). Medidos fase
por fase no Go 1.24.7: a busca sai a 1.294 µs para carregar e 451 para as duas
mil consultas, e no Go, na mediana de quinze execuções, a 1.208 e 452. As lições
de tempo da CC-SI003 continuam onde estavam.

**A CC-SI005 é um programa, e a pessoa escolhe em que linguagem.** O
requisito 1 pede uma das veredas CC-SI002, CC-SI003 ou CC-SI004, e o dono da
plataforma decidiu que as três valem: a busca nas fichas do campori em C++, em
Go ou em Rust. As tarefas são escritas uma vez, em `projetoDeSistema.ts`, e
falam com o programa pelo que ele faz de fora — a saída, o erro, o código de
saída, o que o Valgrind e o runtime do Go dizem dele —, pela decisão da
CC-BE006. Cada linguagem entra por como compila e roda (`RodarSistema`, em
`sistemaNoSimulador.ts`), e o passo a passo é dela.

O programa de cada etapa sai de um molde só por linguagem
(`buscaDoSistema.ts`), e a etapa liga o que as lições anteriores consertaram:
sete textos à mão divergiriam no primeiro ajuste, e a lição seguinte desfaria
o que a pessoa já fez. Cada etapa traz a armadilha da lição seguinte, e cada
armadilha é a que a linguagem tem de verdade:

- **o erro.** O arquivo que falta derruba o Rust (o `unwrap`) e o Go (o
  `panic`), e passa calado no C++, que lê zero fichas e diz que deu certo. A
  idade "doze" derruba o C++ e o Rust, e no Go vira zero sem ninguém saber,
  porque o erro do `Atoi` foi jogado no `_`;
- **o vazamento.** No C++, a ficha pedida com `new` e nunca devolvida; no
  Rust, o `leak` que quem briga com o tempo de vida acaba escrevendo; no Go, a
  rotina do progresso esperando para sempre num canal que ninguém fecha. No Go
  a ferramenta é o próprio runtime: "rotinas: 2" na última linha;
- **a estrutura.** A lista que olha ficha por ficha demora quatro vezes mais
  com quatro vezes mais fichas, e a tabela de dispersão quase não muda. A
  tarefa confere essa razão, e não um tempo: o tempo é da máquina, a razão é
  da estrutura.

A linha em branco no arquivo de consultas é a armadilha da leitura nas três,
e o CRLF não é: o `lines()` do Rust e o Scanner do Go já tiram o `\r`, e só o
`getline` do C++ o deixa.

`referenciasDaCcSi005.test.ts` roda cada etapa, nas três linguagens e em cada
cenário da conferência, no g++ e no Valgrind, no Go e no cargo de verdade, e
compara saída, erro, código e o que ficou perdido de vez. Ela achou que o
`Debug` de um `io::Error` no simulador de Rust repetia o "(os error 2)" dentro
do `message`. Antes da lição de vazamentos, a rotina do progresso do Go
escreve quando o escalonador deixa — às vezes depois do resto, às vezes nem
antes do `os.Exit` —, e essas linhas saem da comparação dos dois lados.

**A medição compara com o Python de verdade, e o tempo dele é sem o
tracemalloc.** O requisito 5 pede tempo e memória contra uma versão em Python,
e ela é o CPython do Pyodide rodando `busca.py`, a mesma busca com a mesma
tabela, entregue só de leitura: a lição mede a comparação, e não a tradução. O
`python` do terminal passa pelo motor do fluxo da CC-BE006. O `tracemalloc`
deixa a carga das fichas uns cinco vezes mais lenta, então ele só liga com
`--memoria`, e tempo e memória são duas execuções — a regra do lado compilado,
onde o tempo vem de uma execução sem o Valgrind e a memória, do DHAT. E o
executável de depuração não vale: comparar o `-g` sem otimização com o Python
seria comparar com uma mão amarrada, e a tarefa pede o `-O2` e o `--release`.

O Pyodide vive entre execuções, e o `tracemalloc` ligado por uma continuava
ligado na seguinte: a medida de tempo sem `--memoria` saía mais lenta que a
com ele, e o pico subia de uma vez para outra. O harness do fluxo o desliga e
recolhe o lixo antes de cada execução, como um processo novo nasceria.

A tabela do `MEDICAO.md` vale se citar números que alguma das últimas medidas
deu — o tempo do Python muda a cada execução, como muda no computador do
clube —, e a conclusão diz quantas vezes um procura mais depressa que o outro,
conferida contra as medidas com folga de um quarto. Número que nenhuma
execução deu é número que ninguém mediu.

**A conferência da CC-SI005 é um botão, e envelhece.** Rodar a busca com
quatro mil fichas leva segundos no simulador, e conferir a cada tecla travaria
o editor. `Conferir` roda o programa com os arquivos de teste e vale para as
fontes daquela hora; mudar uma letra a deixa velha, e a tarefa manda conferir
de novo. O que só acontece no terminal — o build, o diagnóstico, as medidas —
fica no registro, e cada um vale só para o código de quando foi feito.

**A CC-SI005 pede uma das três, e nenhuma de todo mundo.** O requisito 1 é
"no mínimo uma" entre a CC-SI002, a CC-SI003 e a CC-SI004, sem obrigatória ao
lado. As três vão em `umaDestas`, `preRequisitos` fica de fora, e a origem é a
CC-SI001, de onde as três saem. É o campo da CC-BE006 sem a metade de cima, e
`preRequisitoDaVeredaCumprido` já dava conta: lista vazia de obrigatórias não
tranca nada, e nenhuma das três tranca tudo.

**A justificativa é do problema, e não da pessoa.** O requisito 2 pede por que
o problema exige uma linguagem de sistema — desempenho, memória, concorrência
ou o aparelho. "É a linguagem que eu sei" e "é a mais usada" estão na lista,
porque são a primeira resposta de todo mundo, e a proposta as devolve: elas
respondem por que esta das três, e não por que uma das três. E a razão marcada
precisa estar escrita na justificativa, com o vocabulário dela; marcar
"memória" e escrever sobre tempo não justifica a memória
(`propostaDoSistema.ts`).

**A medição da apresentação roda na hora, e é o requisito 8 inteiro.** "Executando
a medição durante a apresentação" exclui a tabela do `MEDICAO.md`, a captura de
tela e o executável de depuração, que compila mais depressa — os três aparecem
como opções porque são o que se faz quando o tempo aperta. Os comandos do
roteiro são conferidos: a compilação otimizada, o executável dela, o `busca.py`,
e o mesmo `--arquivo` nos dois, senão a diferença de tempo pode ser do arquivo.
E a leitura do número diz quantas vezes, de tempo e de memória, e por quê.

**O repositório das versões é a busca da pessoa, e o MEDICAO.md da história é
medido.** Os quinze commits trazem o programa de cada etapa das lições, o
ESTRUTURA.md e o MEDICAO.md como a referência os escreve
(`referenciasDaCcSi005.ts`, de onde a trava das metas também os lê), e as
cinco mudanças do quinto dia são as mesmas nas três linguagens. Uma tabela de
números na história seria o "número que ninguém mediu" que a lição da medição
recusa, então `repositorioDoSistema.test.ts` mede de novo: o lado compilado
sai igual, porque o simulador conta passos, e o do Python entra numa folga de
duas vezes, porque o relógio do Pyodide muda. O executável fica no
`.gitignore` desde o segundo commit: distribui-se o binário, e versiona-se o
que o produz.

**O README de um programa de sistema diz como compilar, como usar e o que ele
não faz.** É o requisito 7, e cada parte é cobrada contra o código
(`leituraDoRepositorioDoSistema.ts`): a compilação traz o comando da versão
otimizada, porque é a que se distribui e a que se mediu; o uso explica cada
opção que o programa lê — `opcao(..., "--x")` no C++ e no Rust, `flag.String`
no Go —; e as limitações são pelo menos duas, cada uma dizendo quando o
programa se sai mal, com "nenhuma" recusada. A leitura mora fora da do
servidor porque a pasta da busca tem o `busca.py`, e lida por lá ela seria um
fluxo de dados em Python.

**A CC-IE001 roda num simulador de bash, e o CI o confere contra o bash
5.2.21.** É o caminho das veredas de C, de Go e de Rust, pela escolha do dono
da plataforma, e não um Linux inteiro emulado: dezenas de megabytes e um boot
no computador do clube para mostrar a mesma tela. São sete arquivos —
`bashSintaxe.ts` (a leitura), `bashPadrao.ts` (curinga e expressão regular),
`bashSistema.ts` (o disco com dono, permissão e hora), `bashExecucao.ts` (o
shell), `bashUtilitarios.ts` (o coreutils, o grep, o sed e o find), `bashCron.ts`
e a porta, `bashSimulado.ts`. `casosDeBash.ts` foi tirado do bash, do coreutils
9.4, do grep 3.11 e do sed 4.9 do Ubuntu 24.04, e `bashSimulado.test.ts` roda
cada caso nos dois — no job `c` do `ci.yml`, com `EXIGE_BASH` (fora do CI,
`BASH_LOCAL`).

O terminal é um Linux em `C.UTF-8`, pela decisão das veredas de sistema, e as
mensagens saem em inglês, com as aspas de cada programa: o GNU escreve
`mkdir: cannot create directory ‘x’` com aspas curvas e `ls: cannot access 'x'`
com retas, e copiar uma regra só para os dois erra metade. A conferência roda
como `nobody` quando a máquina é root: o root lê o arquivo sem permissão de
leitura, e o runner do CI não é root — gerar os casos como root daria ao
requisito 4.4 a resposta errada.

Seis coisas do bash erram calado se escritas do jeito óbvio, e todas foram
medidas nele:

- **ele lê uma linha e roda antes de ler a seguinte.** O script com um `if` sem
  `fi` na linha 4 escreve o que as linhas 1 a 3 mandaram, e só então reclama
  da linha 5. Lido de uma vez, o erro do fim impediria o começo de rodar;
- **o erro da conta abandona a linha, e não o script.** `$((10/0))` desiste do
  resto da linha em que está e segue para a seguinte; o `set -u` com variável
  vazia sai do shell, com 127 num `-c` e 1 num script;
- **a atribuição na frente de um comando de dentro vale no shell enquanto ele
  roda.** `IFS=, read a b` grava `a` e `b` no shell de quem chamou, e a
  atribuição volta ao que era depois. Posta num shell de cópia, como a de um
  programa de fora, o `read` gravaria num shell que já não existe;
- **o `>` trunca antes de o comando rodar.** `sort lista > lista` deixa o
  arquivo vazio, sem erro nenhum, e é o primeiro desastre de redirecionamento
  de todo mundo;
- **o script com a quebra de linha do Windows não roda**, e o bash 5.2 diz só
  `cannot execute: required file not found`, com 127: o `\r` gruda no nome do
  interpretador;
- **cada lado do cano é um subshell.** `cat arquivo | while read` conta dentro
  do laço e perde a conta na saída, e `while read ... done < arquivo` guarda.

O que não se imita, e as travas sabem: a ordem em que `find` e `grep -r` andam
uma pasta (no disco de verdade é a da tabela da pasta, e aqui a alfabética; os
casos marcam `ordenar`), o dono e a hora do `ls -l` (trocados por USUARIO e
DATA dos dois lados), e o `ls` em colunas, que depende da largura do terminal.
O `awk` ficou de fora: o Ubuntu traz o mawk e o runner, o gawk.

**O cron não se confere contra o de verdade, e o que dele se conferiu foi
medido à mão.** É um serviço, e esperar um dia não cabe numa trava. As
mensagens do `crontab` são as do cron 3.0pl1 do Ubuntu 24.04, com o número de
linha estranho dele — conta as quebras que já passaram, então o erro no meio da
linha 1 sai como linha 0 —, e `bashCron.test.ts` as cobra. O tempo do
laboratório anda quando se pede (`passarTempo`), e cada minuto marcado roda o
comando como o cron roda: na casa, com o PATH curto, pelo `/bin/sh`, que no
Ubuntu é o dash e escreve `/bin/sh: 1: backup.sh: not found`. E o `%` corta a
linha: `date +%F` funciona no terminal e, no crontab, vira o comando `date +`
com o resto na entrada. A saída que ninguém redirecionou vai para o correio,
que ninguém lê, e o laboratório a mostra quando a pessoa pergunta por que
nada aconteceu.

**Os oito laboratórios da CC-IE001 são um computador só, e a tarefa refaz o
que se digitou.** `LaboratorioDeBash` é o terminal da CC003 sobre o bash
simulado, com um editor ao lado (`editar` ou `nano` abre o arquivo, e salvar
guarda o modo que ele tinha) e, nas lições de agendar, o relógio que faz o cron
rodar e o correio do sistema. O computador é o do clube, de
`computadorDaCcIe001.ts`, e cada lição parte de um estado dele: o módulo 6
recebe o script do 5 pronto e **sem o x**, que é a lição do 6.

As tarefas (`metasDaCcIe001.ts`) leem o disco, e não a tela: o arquivo que
ficou, o modo dele, a crontab instalada. E a contagem se confere **refazendo a
linha** que a pessoa digitou, no computador de outro clube: o número escrito à
mão num arquivo acerta a lição e erra a outra lista; o cano de três programas
acerta as duas. O script se confere rodando por baixo, com argumentos que a
pessoa não escolheu — sem nenhum, com um arquivo que não existe, e em dez dias
seguidos, que é quando o backup que não apaga a cópia de hoje copia uma para
dentro da outra e o que não apaga as velhas enche o disco. O que só acontece
fazendo — ver o "Permission denied" antes do `chmod`, ver o cron rodar sem
ninguém olhando — é **gesto** (`gesto: true`), e o que se fez fica feito; o
resto lê o disco de agora, e o script que funcionou e foi estragado depois
volta ao vermelho.

O requisito 6 é a cópia de segurança das fichas, e é decisão do dono da
plataforma: uma tarefa fixa do clube, a mesma para todo mundo, conferida em dias
simulados — a cópia com a data no nome, as sete mais novas, a linha no log, o
`--help` como documentação de uso, e a linha do cron que a agenda toda noite.

**O exemplo da teoria da CC-IE001 é o terminal, na pasta da cantina.**
`exemploComo: 'bash'` mostra as linhas digitadas e o que cada uma escreveu, ou,
com `exemploPedidos`, o script `fechamento.sh` e os comandos que o rodam.
`exemploDeBash.ts` monta o quadro do simulador, com a saída num cano para o `ls`
não depender da largura de quem lê, e `exemplosDeBash.test.ts` roda a mesma
sessão no bash de verdade, num processo só, para o `cd` e o `export` valerem de
uma linha para a outra. O prompt entre as linhas é um `printf`, e ele mudaria o
`$?` que o exemplo do código de saída lê: o código é guardado antes e devolvido
depois, e a primeira execução sem isso achou o zero onde o bash diz 2. Os três
tópicos do cron ficam em texto, pelo motivo do cron acima.

**A CC-IE002 roda num simulador de Docker, e o CI o confere contra o Docker
29.9.3.** É o caminho da CC-IE001, pela escolha do dono da plataforma: o
daemon, as imagens, o `docker build` e os volumes em TypeScript
(`dockerEstado.ts`, `dockerImagens.ts`, `dockerfile.ts`, `dockerBuild.ts`,
`dockerProcessos.ts`, `dockerServicos.ts`, `dockerCli.ts`, juntados em
`dockerSimulado.ts`), e o `docker` é um programa do bash da CC-IE001, ligado
pelo gancho `externos` do shell. Por isso o `-v "$PWD:/app"` se expande, o
`docker ps | grep` funciona e o `&&` encadeia. O que roda dentro do contêiner
é o bash da CC-IE001 (o `/bin/sh` de uma Debian é o dash) e o CPython do
Pyodide (`pythonNoContainer.ts`), que é o Python do almoxarifado da CC006.

O motor é síncrono, de propósito: o Pyodide é síncrono por dentro, e um
`python` chamado do meio de um `sh -c` precisa voltar antes de o shell seguir.
No navegador o motor inteiro mora num worker junto do Pyodide; nas travas, na
mesma thread.

`casosDeDocker.ts` tem cinquenta casos — linhas digitadas numa pasta de
projeto —, e `casosDeDockerEsperados.ts` o que o Docker de verdade deu para
cada linha, gerado rodando os casos nele (o comando está no topo de
`dockerSimulado.test.ts`). O job `docker` do `ci.yml` instala o 29.9.3 por apt,
porque o 28 da imagem do runner escreve o `docker images` e o fim do `docker
build` de outro jeito, e puxa as quatro imagens por digest do espelho do Google
(`mirror.gcr.io`): o Docker Hub limita quem puxa sem conta, e foi ele que
recusou com "429 Too Many Requests" no meio da medida. `EXIGE_DOCKER` torna a
conferência obrigatória; fora do CI, `DOCKER_LOCAL`.

`normalizarDocker` tira dos dois lados o que muda de máquina para máquina, e
três coisas dela não são cosmética. O BuildKit resolve os passos do cache em
paralelo e os escreve na ordem em que ficam prontos — a mesma construção sai
com o COPY antes do WORKDIR —, então os blocos só de CACHED se ordenam pelo
passo e os números dos blocos se refazem. O FROM de uma imagem que ainda não
foi desempacotada volta repetido em volta das linhas de "extracting". E o
Postgres escreve os pontos do "waiting for server to start" conforme o tempo.
A normalização tem de ser idempotente, e uma trava cobra: os esperados guardados
já passaram por ela.

Seis coisas do Docker que erram calado se escritas do jeito óbvio, todas medidas
nele:

- **o `run` prende o terminal ao servidor.** O nginx rodado sem `-d` não volta
  para o prompt: o motor marca `primeiroPlano`, e quem solta é o Ctrl+C
  (`interromperPrimeiroPlano`);
- **sem `-i`, a entrada está fechada.** O primeiro `input()` do almoxarifado
  cai com `EOFError`, e a pergunta sai antes da queda. O `input()` do Pyodide se
  acha num terminal e a pergunta se perdia; o harness o troca pelo de quem não
  está num terminal, e escreve a saída em bytes, porque o modo de linhas só
  entregava a linha que acabou;
- **o Pyodide é o Python 3.14 e a imagem é a 3.12.16.** O 3.14 desenha os `^` do
  traceback por outra regra; o harness desenha pela do 3.12, com as âncoras de
  operação e de índice e nenhuma de chamada. E o errno de um arquivo que falta é
  o 44 do Emscripten, que vira o 2 do Linux;
- **o `sleep` é o processo 1 e ignora o SIGTERM.** O `docker stop` espera dez
  segundos e mata, e o contêiner sai com 137, e não com 0;
- **volume novo recebe o que a imagem tem no lugar.** É por isso que o Postgres
  acha a pasta dos dados pronta na primeira vez e um banco na segunda, e o
  `PG_VERSION` é o que o entrypoint confere para pular a inicialização. O VOLUME
  que a imagem declara e ninguém montou vira volume anônimo, como no Docker;
- **o `transferring dockerfile` não é o tamanho do arquivo.** É o tamanho mais o
  cabeçalho com o nome, mais o tamanho escrito duas vezes em varint: 37 bytes a
  mais num Dockerfile pequeno, 39 num de mais de 127.

E a tabela do `docker ps` é o `tabwriter` do Go com largura mínima 10: é por isso
que a coluna PORTS vazia ocupa dez caracteres e o "DRIVER" do `docker volume ls`
ganha quatro espaços.

O que o simulador ainda não faz, e diz com `[simulador]`: o `inspect`, o `push`
e o programa que a Debian tem e o laboratório não roda. O `curl` do computador
só fala com um contêiner publicado. O índice do `pip` é guardado, pela razão da
BrasilAPI.

**O `docker compose` é o 5.7.1, e o compose de verdade roda em paralelo.** Ele
cria, inicia e para os recursos ao mesmo tempo, e as linhas de "Started" saem
numa ordem diferente a cada execução — comparar a saída seria sortear. A
conferência roda o compose de verdade com `COMPOSE_PARALLEL_LIMIT=1`, que o faz
terminar um recurso antes do seguinte, e o que ainda sobra de sorteio a
normalização desfaz: blocos vizinhos do mesmo tipo e com os mesmos passos se
ordenam pelo nome (`ordenarIrmaosDoCompose`), e as linhas do `--wait`, que
espera todos ao mesmo tempo mesmo com o limite, se agrupam por contêiner. O
simulador escreve uma das formas que o compose escreve. O `ci.yml` fixa o
compose e o buildx junto do Docker, porque o compose constrói pelo bake do
buildx e a saída do build muda com ele.

E a espera que um contêiner derruba tem um sorteio a mais. Quando o aplicativo
sai no meio do `--wait`, o compose para de esperar os outros, e o "Healthy" do
banco que ficou saudável naquele mesmo instante sai ou não conforme quem chegou
primeiro: a senha trocada só no `.env` reprovou o `ci.yml` assim, num PR que
não mexia em Docker. Nessa espera, o "Healthy" de quem não saiu sai da
comparação, dos dois lados; a espera que termina bem continua com ele, porque
é a que o `depends_on` lê.

O arquivo é lido em `composeArquivo.ts` pela biblioteca `yaml` (ISC), e as
recusas são as do go-yaml que o compose usa: "found character that cannot start
any token" para o tab, "mapping values are not allowed in this context" para o
recuo a mais, e a chave repetida com a linha em que ela apareceu primeiro.
Mensagem nossa no lugar dessas ensinaria a reconhecer o que o computador do
clube não escreve. As outras recusas são do compose, e erram calado se
"arrumadas": a chave desconhecida do serviço diz "false schema", a do topo diz
"additional properties", e o `environment: A=1` diz que devia ser um
"mapping" — que é metade da verdade, porque a lista também vale.

Quatro decisões do compose erram calado se invertidas, e foram medidas nele:

- **a variável que falta vira texto vazio, com um aviso**, e nada para. É por
  isso que a senha esquecida não derruba o `up`: quem recusa é o banco, depois.
  O `.env` da pasta vale abaixo do ambiente do terminal;
- **o serviço acha o outro pelo nome, e só na rede do projeto.** Cada projeto
  tem a sua (`<projeto>_default`, na faixa 172.18 em diante), e o `docker run`
  cai na bridge de fábrica, onde ninguém tem nome: o mesmo
  `gethostbyname('banco')` acha o vizinho no compose e dá
  `[Errno -2] Name or service not known` fora dele;
- **mudou a configuração, o `up` recria; não mudou, diz "Running".** A
  assinatura é a imagem mais o que vai no contêiner, e o volume nomeado
  (`<projeto>_<nome>`) sobrevive ao `down` — só o `down -v` o apaga;
- **o `service_healthy` sem healthcheck é erro, e não espera.** E o `--wait`
  trata o contêiner sem healthcheck como saudável assim que ele sobe.

O Python de dentro do contêiner resolve nomes pela tabela que a rede dá
(`nomesDaRede`, em `dockerProcessos.ts`), trocada no `socket` a cada execução.

**O almoxarifado na web é o http.server do Python falando com o Postgres pelo
psycopg, e os três são conferidos contra o Docker de verdade.** O aplicativo
que a vereda empacota com o banco ao lado é o da CC006 virado servidor, e não
tem framework nenhum: o `http.server` da biblioteca padrão e o `psycopg` 3.2.3.
Nada disso roda como processo — o Pyodide é um só, e síncrono —, e o que se
simula é o que fica de fora dele:

- **o `serve_forever` não termina, e o contêiner fica de pé.** O
  `TCPServer` não abre soquete nenhum; o `serve_forever` levanta uma exceção
  própria que o harness pega e guarda o servidor pelo id do contêiner
  (`pythonDoServidor.ts`). Cada `curl` vira os bytes de um pedido entregues
  ao handler (`atenderNoPython`), e o que ele escreve volta como a resposta;
- **o `print` sem `flush` de um servidor nunca chega ao `docker logs`**, nem
  depois do `stop`: fora de um terminal a saída do Python vai num bloco de 8
  KiB, e o servidor que ficou de pé guarda o bloco. É o mesmo do Docker de
  verdade, e é por isso que o aplicativo de referência escreve `flush=True`;
- **o handler que cai escreve o bloco do socketserver no log e não responde
  nada** — o curl diz `(52) Empty reply from server`. Os seis quadros do
  socketserver e do http.server do 3.12 são fixos (`QUADROS_DO_HANDLER`);
- **o servidor que ouve no 127.0.0.1 de dentro do contêiner não é alcançado
  de fora**: o Docker aceita na porta publicada e a conexão cai, e o curl diz
  `(56) Recv failure: Connection reset by peer`. É o "funciona no contêiner e
  não no navegador" de quem esqueceu o 0.0.0.0.

O `psycopg` é um calço em Python (`pythonDoServidor.ts`) que atravessa para
`dockerBanco.ts` em JSON, e lá o nome do serviço vira o endereço do vizinho
pela rede do projeto. As classes de exceção são as do pacote, escolhidas pelo
SQLSTATE, e as linhas de dentro dele que o traceback de verdade mostra vão
junto (`_trilha_quadros`). Três coisas do banco erram calado se invertidas:

- **o Postgres recusa a conexão enquanto inicializa** (`prontoEm`: dois
  segundos na primeira vez, um quando o volume já tem banco). Durante o
  `initdb` o servidor só ouve o soquete de dentro, e o aplicativo que sobe
  junto cai com `Connection refused` — é o `depends_on` sem `service_healthy`,
  e o `pg_isready` do healthcheck responde pela mesma conta;
- **a senha errada é FATAL do lado de lá**, e só o log do banco diz o porquê,
  com a linha do `pg_hba.conf`. O aplicativo diz que falhou; o banco diz onde
  procurar;
- **o cluster mora no arquivo da pasta dos dados**, lido uma vez por subida e
  gravado a cada comando: duas conexões abertas veem o mesmo, e é ele que
  sobrevive no volume ao `down`.

O `pip` passou a resolver dependências e extras como o de verdade: em
largura, com o caminho de cada pedido no "from", a barra de progresso da roda
de mais de um megabyte, a instalação de quem é pedido antes de quem pede e o
resumo em ordem de nome. O `typing-extensions` é fixado no
`requirements.txt` do aplicativo, porque sem versão o pip traria a mais nova
e o esperado mudaria sozinho.

O traceback desenha o acento a partir da linha **como está no arquivo**, com o
recuo, e não da linha que o 3.14 devolve já aparada: aparada, todo acento de
dentro de uma função saía quatro colunas para a direita. O `raise` não leva
acento, porque no 3.12 a posição dele é a instrução inteira, e o `KeyError` do
`os.environ` mostra o quadro `<frozen os>` do 3.12, sem a linha.

`GERAR_SO="nome|outro"` refaz só os esperados desses casos e guarda os outros
como estão: regravar os cinquenta e tantos casos para acrescentar um levava a
máquina inteira e mudava esperados que ninguém tinha mexido.

**Os nove laboratórios da CC-IE002 são um computador só, com o Docker e o
git.** `LaboratorioDeDocker` é o terminal do bash da CC-IE001 com o Docker e o
git ligados como programas (`externos`), o editor ao lado e uma guia GitHub.
Cada lição parte de um estado do computador do clube (`computadorDaCcIe002.ts`),
com o almoxarifado da CC006 na pasta: o módulo 6 recebe o Dockerfile do 2
pronto, o 7 recebe um projeto montado às pressas com quatro defeitos. O relógio
anda com o da página entre um comando e outro, porque o Postgres leva segundos
para atender e é nesses segundos que o `depends_on` sem condição cai.

As tarefas (`metasDaCcIe002.ts`) leem o que o Docker tem agora e o que a pessoa
fez: o contêiner de pé, o volume com o banco, o `docker logs` lido antes de
mexer. O que o projeto faz se confere **construindo de novo numa sessão
limpa**, com a pasta de agora: a imagem construída e o Dockerfile apagado
depois não valem, porque é o Dockerfile que vai para outra pessoa. A
conferência é guardada pela impressão da pasta, senão cada tecla reconstruiria
a imagem.

**O git do terminal é o 2.43 do Ubuntu 24.04, com os hashes de verdade.**
`gitNoBash.ts` calcula o SHA-1 do blob, da árvore e do commit como o git, e
`gitNoBash.test.ts` compara com o git de verdade: o job `docker` do `ci.yml`
volta antes ao git do noble, porque a imagem do runner traz um mais novo, de
outro arquivo, que escreve o `status` de outro jeito. O bloco de progresso do
push sai, porque depende da rede.

**O GitHub Actions da lição de integração roda de verdade, no simulador.**
`esteiraDoGithub.ts` lê os fluxos de `.github/workflows` a cada push, roda cada
`run:` no bash com `set -eo pipefail` numa máquina nova
(`/home/runner/work/almoxarifado/almoxarifado`) e marca o commit com o sinal.
Três decisões erram calado se invertidas:

- **a máquina chega vazia**: sem o `actions/checkout`, o build não acha o
  Dockerfile, como no GitHub;
- **o fluxo que só constrói fica verde**, e a tarefa reprova assim mesmo: ela
  roda o fluxo duas vezes, com o código como está e com o `banco.py` quebrado
  de propósito, e só fecha se a segunda reprovar;
- **o `python` solto na máquina do runner** ganha uma dica `[simulador]`: o
  Python que se confere é o da imagem, e um fluxo que rodasse os testes fora
  dela conferiria outro programa.

**Empacotar para outra pessoa se confere no computador dela.** A última tarefa
clona o que foi enviado ao GitHub, e não a pasta, e roda os comandos do README
um por um: o Dockerfile salvo e nunca commitado, o `-v` esquecido e o `-i` de
um programa que pergunta reprovam ali, cada um com o motivo dele.

**O exemplo da teoria é a cantina, e o terminal é o do laboratório.**
`exemploComo: 'docker'` mostra as linhas digitadas na pasta da cantina, ou o
arquivo do exemplo — o Dockerfile, o compose.yaml, o .dockerignore — e as
linhas digitadas depois de salvá-lo. As saídas não se escrevem à mão:
`saidasDosExemplosDeDocker.ts` sai do simulador
(`GERAR_EXEMPLOS_DOCKER=1 npx vitest run src/curriculum/exemplosDeDocker.test.ts`),
e `exemplosDeDocker.test.ts` cobra que ele continue escrevendo o mesmo e, no
job `docker`, que o Docker de verdade escreva o mesmo, normalizado. São dois
passos do job, e não um: os dois arquivos limpam o Docker de verdade entre um
caso e outro, e o vitest os rodaria ao mesmo tempo.

A pasta da cantina mora em `cantinaNoDocker.ts`, sem o motor: a lição importa
dali o Dockerfile e o compose que cita, e importar o simulador da lição o
levaria ao pacote de toda tela. Ficam em texto o YAML, que se lê e não se
roda, a máquina virtual e a esteira, que só roda depois de um push.

Escrever os exemplos achou três defeitos do simulador, os três calados:

- **a saída do Python redirecionada pelo `sh` do contêiner sumia.** O arquivo
  que o Python viu ao começar era o que o shell tinha acabado de esvaziar, e
  devolvê-lo depois da saída apagava o que ela tinha escrito nele: o
  `python total.py > resumo.txt` deixava o arquivo vazio. Os arquivos voltam
  antes da saída agora;
- **o `serve_forever` de um `python -c` derrubava o contêiner** em vez de
  deixá-lo de pé, e o servidor que a lição manda ouvir em 127.0.0.1 nem
  chegava a ouvir;
- **o `grep -A`, `-B` e `-C` não faziam nada**, sem erro: a opção era lida e
  ignorada. Elas escrevem o contexto agora, com o `-` no lugar do `:` e o `--`
  entre os grupos e entre os arquivos, conferidas contra o grep 3.11.

E a conferência achou um sorteio do BuildKit: o FROM e o "load build context"
correm juntos, e qualquer um dos dois sai primeiro. `normalizarDocker` põe o
contexto na frente, dos dois lados, antes de refazer os números dos blocos.

**A CC-IE003 põe o almoxarifado num servidor público, e o servidor é simulado.**
O dono da plataforma escolheu: só o almoxarifado da CC006 como projeto, um
servidor simulado e conferido no CI, e o Caddy para o certificado. Um VPS de
verdade por desbravador custaria dinheiro e um cartão de adulto, e o
Let's Encrypt de verdade não se chama de um teste — cada execução gastaria o
limite semanal de alguém. A internet mora em `internet.ts`: as máquinas, a
zona de DNS e a pergunta no meio do comando; `terminalEmRede.ts` é o terminal
que entra de uma máquina na outra, e `programasNaRede.ts` dá a cada máquina o
`docker` dela, o `ssh` e o `curl` que sai pela rede.

**O ssh é o OpenSSH 9.6 do Ubuntu 24.04, e as chaves são de verdade.**
`chavesSsh.ts` monta a chave no formato do OpenSSH, a impressão SHA256 e o
desenho da chave pelo algoritmo do próprio OpenSSH, e o known_hosts embaralha
os nomes com HMAC-SHA1 como o do Ubuntu. Três coisas erram calado se
invertidas: a chave privada que outros leem é **ignorada**, com o aviso de
UNPROTECTED PRIVATE KEY FILE, e o ssh segue para a próxima — copiar a chave
com `echo` para um arquivo novo deixa ela em 0644, e é por isso que o deploy
pela esteira falha; o servidor sem login por senha recusa com
`(publickey)`; e o servidor reconstruído tem outra chave de host, e o ssh
**recusa** com o bloco de REMOTE HOST IDENTIFICATION HAS CHANGED até o
`ssh-keygen -R`. A pergunta pelo host desconhecido para o comando e o refaz
com a resposta, pelo mecanismo de `perguntar`, que por isso só pergunta antes
de mexer em qualquer coisa. `sshDeVerdade.test.ts` compara contra dois
contêineres de `.github/rigs/openssh`, e o OpenSSH termina as linhas com
`\r\n`, que a comparação desfaz.

**O Caddy é o 2.10.2, e quem emite é um Let's Encrypt simulado.**
`caddySimulado.ts` lê o Caddyfile com as frases de erro do adaptador, sobe com
a sequência de log do Caddy de verdade e pede o certificado de cada nome de
site. A autoridade (`Internet.acme`) valida como a de verdade: resolve o nome
pela zona e bate na porta 80 da máquina pelo endereço. O DNS que não aponta,
a porta fechada e a porta de outro contêiner falham, e o Caddy tenta de novo
nos intervalos do certmagic, no ambiente de testes do Let's Encrypt a partir
da segunda tentativa. Quatro decisões erram calado se invertidas:

- **o certificado mora em `/data`, e a imagem não declara VOLUME.** Sem um
  volume ali, cada contêiner novo pede outro, e o sexto da semana para o mesmo
  nome é recusado com o 429 do Let's Encrypt — o site fica sem HTTPS até a
  semana passar, sem nada dizendo isso fora do log;
- **a porta 80 só redireciona**, com o 308 e os cabeçalhos do Caddy, e o
  HTTPS sai em HTTP/2, com os cabeçalhos em minúsculas e em ordem de nome,
  `via` acrescentado e a data no fim quando o upstream não a escreveu;
- **o upstream se acha pelo nome na rede do compose**: o que não está de pé
  dá 502 e a linha `http.log.error` com o "no such host" do resolvedor do
  Docker, e o `localhost` de dentro do contêiner do Caddy é o próprio Caddy;
- **o `caddy reload` recusa a configuração errada inteira** e deixa valendo
  a de antes; é o gesto de trocar sem tirar o site do ar.

As frases de erro do Let's Encrypt de produção (o NXDOMAIN, o 429) são as do
Boulder, e são a única parte que nenhuma trava confere: o Pebble, que é o
servidor de testes do próprio Let's Encrypt e o que o CI tem, escreve com
outras palavras. `caddyDeVerdade.test.ts` sobe o Caddy de verdade com o
Pebble no lugar do Let's Encrypt e o challtestsrv no lugar do DNS público, e
compara a sequência do log e o que o curl escreve. Três coisas saem da
comparação por serem corrida de goroutines no Caddy de verdade: a ordem das
linhas de subida, a limpeza do armazenamento, e por qual desafio ele começa
— começando pelo http-01 e falhando, ele tenta o tls-alpn-01; começando pelo
tls-alpn-01, para ali. E uma quarta, que só apareceu depois de dezenas de
execuções verdes: os dois avisos da porta 80, sem HTTP/2 e sem HTTP/3, saem no
mesmo instante em que o primeiro certificado é pedido, e vão para antes dele.

**A porta publicada tem endereço.** `127.0.0.1:8000:8000` só se alcança da
própria máquina, e é como o aplicativo fica atrás do Caddy sem ninguém de
fora o alcançar por baixo do HTTPS. Esquecer de tirar o `8000:8000` do
compose deixa o almoxarifado aberto em HTTP puro, ao lado do site certo.

**O curl de rede é o 8.5.0, e cada parada tem o erro dela.** `curlNaRede.ts`:
o nome sem registro é `(6)`, o endereço que ninguém tem espera mais de dois
minutos e é `(28)`, a porta sem ninguém é `(7)` na hora, o Caddy sem
certificado para o nome recusa o aperto de mão com `(35)`, e pedir pelo IP
nunca acha certificado. `pedirNaRede` é a mesma porta para o navegador do
laboratório.

**A esteira publica pelo ssh, e as três armadilhas acontecem nela.** O
GitHub Actions simulado entende `${{ secrets.X }}` e `${{ github.sha }}`, o
`needs:` (o trabalho que espera um que falhou é pulado) e põe o runner na
internet simulada, de onde o passo de publicar entra no servidor. O segredo
sai como `***` no log, linha a linha. A chave escrita com `echo` num arquivo
novo fica em 0644 e o ssh a ignora; sem o `ssh-keyscan` no known_hosts, o
runner não tem a quem perguntar e o ssh recusa; e o contexto escrito errado
(`secret.X`) reprova o arquivo inteiro com a linha, como no GitHub — sem isso
ele viraria texto vazio e o erro apareceria lá na frente, com cara de chave
errada.

**O erro de produção da vereda é um código de barras.** O almoxarifado só
confere que a quantidade é dígito, e `7891000315507` é dígito: o Postgres
recusa com "integer out of range", o psycopg levanta `NumericValueOutOfRange`,
ninguém apanha, e o handler cai — o visitante vê uma resposta vazia e o
`docker compose logs` mostra o traceback. O número que não cabe sai com as
duas frases do Postgres: o literal e o parâmetro dizem só "integer out of
range"; o texto convertido diz o valor e a posição.

**O pg_dump e o restauro são os do Postgres 16.16, byte a byte.** `pgDump.ts`
escreve o formato de texto com o `\restrict` de chave sorteada, o `COPY` dos
dados, o `setval` com o número gasto (e não com o maior id) e as restrições
só no fim. O `psql < backup.sql` lê o roteiro como o de verdade: o COPY leva
as linhas até o `\.`, a linha que falha leva o COPY inteiro com o
`CONTEXT:  COPY materiais, line 1`, e o psql **segue** depois de cada erro e
sai com zero. Isso arma a pegadinha do restauro: com o aplicativo já de pé, a
tabela vazia existe, e o restauro diz "already exists" em quase tudo e ainda
assim copia os dados — quem lê só o fim acha que falhou, e quem lê só o
código de saída acha que tudo deu certo.

**A senha do banco mora no volume, e o `.env` só vale na primeira vez.** O
`POSTGRES_PASSWORD` é lido pelo `initdb`, e o volume que já tem banco o
ignora: trocar a senha no `.env` e subir de novo não muda o que o banco
aceita. O simulado guarda a senha no cluster, e só o `ALTER USER ... PASSWORD`
a troca, com a tag `ALTER ROLE` do 16. E o caso que o Docker de verdade
escreveu ensinou a ordem: trocado só o `.env`, o aplicativo **morre ao
subir** — o `criar_tabela()` do começo não entra —, e depois do `ALTER USER`
ele continua morto até outro `up`. A lição de segredos manda fazer nessa
ordem, e o `down -v` que "resolve" recomeça o banco sem o material do clube.

**O mundo da CC-IE003 é um só: o computador de casa, a internet e três
painéis.** `mundoDaImplantacao.ts` tem as máquinas, a zona do domínio
`pioneiros.example` (o domínio reservado, que não é de ninguém), o GitHub que
todas as máquinas veem e os painéis — o do provedor, onde se cadastra a chave
e se cria o servidor; o do domínio, onde se cria o registro A; e os segredos
do GitHub. Os painéis são da plataforma, e não um programa imitado: cada
provedor desenha o seu, e o que eles pedem — a chave pública, o endereço, o
segredo pelo nome — é o que todos pedem. Três decisões erram calado se
invertidas:

- **o git é de cada máquina, e o GitHub é de todas.** Cada máquina tem o seu
  `EstadoDoGit`, com o mesmo objeto de `remotos`: o servidor reconstruído
  chega sem o clone de antes, e o push de casa é o que o servidor puxa;
- **o endereço do servidor novo é o seguinte da lista**, da faixa de
  documentação 203.0.113.0/24: reconstruir é ganhar outro IP, e o registro do
  domínio precisa mudar junto;
- **cada Docker tem a sua semente.** Com a mesma, dois daemons dariam os mesmos
  ids de contêiner, e o servidor do Python de um seria achado pelo outro.

As tarefas não batem no site para conferir. Cada pedido ao almoxarifado vira
uma linha no log dele, e o log é o que a lição 6 manda ler: uma tela que
conferisse batendo poria no log visitas que ninguém fez. O que se confere é o
que ficou no servidor (o disco, os contêineres, o cluster no volume), o que o
GitHub tem e já teve, e o gesto registrado — o `curl` de casa, a visita do
navegador.

**Cada lição parte do mundo que a anterior deixou, montado pelas
referências.** `mundoDaLicao` aplica as referências das lições de antes, e não
um estado escrito à parte: escrito duas vezes, o começo de uma divergiria do fim
da anterior no primeiro ajuste. A lição de segredos acrescenta o que aconteceu
na semana — alguém pôs o `.env` do servidor no repositório com um `git add -f`,
"para ninguém precisar perguntar a senha" —, e é por isso que tirar o arquivo
do main não basta: a senha está nos commits de antes, e quem clonou antes a tem.
A tarefa confere a senha que o **volume** aceita contra todo texto que já passou
por um commit.

E o `git pull` apaga o arquivo que saiu do repositório: o `.env` do servidor,
que estava acompanhado, some na hora em que o main deixa de tê-lo. A tarefa diz
isso quando o servidor fica sem `.env`, porque é a surpresa da lição.

**O `scp -r` copia a pasta, e sem o `-r` recusa com as palavras do OpenSSH.**
"local ... is not a regular file", código 1 e as outras fontes seguem. A lição
do servidor cobra o `git clone`, e a pasta copiada inteira chega sem o `.git` —
sem de onde se atualizar. `sshDeVerdade.test.ts` confere a ida e a volta.

**A cópia só vale se rodou sozinha, e se saiu do servidor.** A lição de backup
confere o gesto do cron, e não o script rodado à mão: a tarefa casa uma
execução do cron que saiu com zero com um dump cujo horário cai nela. Rodar o
`backup.sh` no terminal mostra que ele funciona; só o cron mostra que ele roda
sem ninguém olhando, com o PATH curto e o `%` cortando a linha. O tempo não
anda sozinho até as três da manhã, e por isso a lição tem o relógio do mundo e
os botões de esperar, que andam o relógio de todas as máquinas e rodam o cron
do servidor. E a cópia que só existe no servidor some com ele: a terceira
tarefa pede o arquivo no computador de casa.

**A recuperação se mede contra o relógio, e sem o histórico.** O requisito 6
pede derrubar o serviço por completo e restaurar só pela documentação, sem o
histórico de comandos. A lição começa do Destruir no painel do provedor, o
cronômetro conta dali, e a seta para cima do terminal não devolve nada nessa
lição: o que vale é o `OPERACAO.md` que a pessoa escreveu antes. Restaurar
pede o servidor novo, o registro do domínio apontando para o endereço novo (o
servidor reconstruído ganha outro IP), o banco de volta pelo `psql` e a chave
da esteira cadastrada de novo — sem ela, o próximo push não publica, e o site
parece de volta até a primeira mudança.

**O plano e a apresentação da CC-IE003 são caderno, e o plano é feito de
decisões.** O requisito 2 pede o plano aprovado antes de começar; o caderno
(`propostaDaImplantacao.ts`) tem sete decisões — onde roda, o banco, as
senhas, o endereço, o HTTPS, a publicação e a cópia —, e cada uma traz ao lado
a opção que se escolhe quando o tempo aperta: o banco no contêiner do
aplicativo, a senha no compose, o IP, o certificado autoassinado, o `git pull`
à mão, a cópia que fica no servidor. O examinador devolve com o que cada uma
custa, e não só dizendo que está errada. Implantar antes da aprovação é o
`comecouAntes` da CC006. O projeto é o almoxarifado, e escolhê-lo ainda é um
gesto, porque o requisito diz "um projeto concluído" e o plano diz qual.

Na apresentação, parar os contêineres, o servidor reserva e o vídeo aparecem
como opção e não derrubam nada: o `down` deixa servidor, volume e certificado
de pé, e a reserva restaura sem o manual, que é o que se veio mostrar. A
restauração se escreve um passo por linha, e a ordem se confere: o `.env`
antes de subir, a cópia depois de o banco estar de pé, e o domínio e a chave
da esteira depois de o servidor existir.

As duas lições moram no mesmo tipo `implantacao` das outras sete:
`LicaoDaImplantacao` é a união, e o laboratório desenha o caderno quando a
lição não é do mundo (`ehLicaoDoMundo`). Foi a última vereda anunciada, e o
ajudante `anunciada` saiu de `veredas.ts` com ela.

**Texto do banco vira união do domínio por `umDe`, nunca por `as`.** Não há enum
no Postgres aqui: `public_name_form`, `status`, `level` e `tier` são `text` com
CHECK, e chegam como `string`. `umDe` confere contra a lista e reclama no
console quando não reconhece. **O padrão sempre cai para o lado que reivindica
menos** — `'anonymous'`, `'revoked'`, `'basico'`, `'not_started'`. A assimetria é
o ponto: exibir como válido um certificado cujo estado não se conseguiu ler é
afirmar o que não foi conferido.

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

| Onde | O que reprova |
| --- | --- |
| `supabase/migrations/migrations.test.ts` | migration que não fecha um bloco que abre; timestamp repetido |
| `supabase/migrations/migrations.test.ts` | `ON CONFLICT` citando coluna sem restrição UNIQUE, que derruba o arquivo inteiro |
| `supabase/migrations/migrations.test.ts` | `DELETE FROM badges` sem reconceder a conquista antes, que apaga insígnia de quem a tinha, ou aposentadoria sem herdeira que não nomeia exatamente o que apaga |
| `src/lib/certificados.test.ts` | o padrão de um certificado ilegível — inverter para `'active'` reprova |
| `src/lib/insignias.test.ts` | insígnia com critério no código e sem linha no catálogo |
| `src/lib/insignias.test.ts` | laboratório de trilha sem a sua insígnia `lab_<tipo>`, que concluir não daria nada |
| `src/lib/insignias.test.ts` | laboratório de vereda aberta sem a sua insígnia semeada, ou semeada diferente do catálogo |
| `src/lib/insignias.test.ts` | concessão retroativa que liga o evento de um laboratório à insígnia de outro |
| `src/lib/vencerLicaoDaVereda.test.ts` | lição de vereda vencida que não avalia as insígnias, deixando o prêmio para a próxima trilha |
| `src/App.test.tsx` | `/estante` que deixa de levar à Faixa, ou tela que volta a escrever o link do endereço antigo |
| `src/labs/modeloInicial.test.ts` | laboratório de imagens que abre já atendendo ao requisito |
| `src/labs/desafioDeHtml.test.ts` | desafio de HTML que abre com verificação já verde, ou sem passo a passo |
| `src/labs/metasDaAp044.test.ts` | tarefa do laboratório de estilos que nasce verde, ou que ninguém consegue vencer |
| `src/labs/oficioDoClube.test.ts` | relatório que abre com estilo aplicado, ou meta que passa com o texto alterado |
| `src/components/LaboratorioDeWord.test.tsx` | caixa Modificar cujo OK não grava ou cujo Cancelar grava, ou os dois Words divergindo |
| `src/labs/circularDoClube.test.ts` | circular que chega com o endereço já junto, ou meta de quebra que aceita só apagar |
| `src/labs/relatorioDoAcampamento.test.ts` | legenda digitada valendo por campo, ou documento sem legenda nenhuma passando por legendado |
| `src/labs/relatorioDoAcampamento.test.ts` | coluna esvaziada valendo por coluna removida, ou disposição que cobre o texto valendo por ajuste |
| `src/labs/documento.test.ts` | imagem contada como parágrafo vazio, ou figura e tabela numerando na mesma série |
| `src/components/LaboratorioDoRelatorio.test.tsx` | tabulação colapsada, que apaga o único defeito visível do documento |
| `src/components/LaboratorioDoRelatorio.test.tsx` | bloco solto na folha de flex, onde o float é ignorado e três disposições viram uma |
| `src/labs/relatorioAnual.test.ts` | número de página digitado valendo por campo, ou cabeçalho vazio valendo por escrito |
| `src/labs/relatorioAnual.test.ts` | título empurrado de folha sem envelhecer o sumário, que passa a apontar para a folha errada |
| `src/labs/diaDoDesbravador.test.ts` | Aceitar Todas fechando a tarefa, ou documento sem plural para o Substituir Tudo estragar |
| `src/labs/diaDoDesbravador.test.ts` | comentário resolvido sem resposta, ou substituição que mexe no texto riscado |
| `src/labs/documento.test.ts` | substituição que renumera o trecho comentado e deixa a margem pendurada em nada |
| `src/components/LaboratorioDaRevisao.test.tsx` | Aceitar que age na primeira marca pendente em vez da escolhida |
| `src/components/LaboratorioDaRevisao.test.tsx` | cor do revisor que fica na folha e não no elemento, e some debaixo do estilo inline |
| `src/components/LaboratorioDaRevisao.test.tsx` | Substituir Tudo que não estraga na tela, ou Desfazer que não devolve o documento |
| `src/labs/entregaDoRelatorio.test.ts` | relatório de entrega sem uma das quatro peças do requisito 7, ou com menos de quatro folhas |
| `src/labs/entregaDoRelatorio.test.ts` | PDF que não congela, retrato que olha só o texto, ou editável velho valendo por entrega |
| `src/components/LaboratorioDaEntrega.test.tsx` | Salvar como que ignora o tipo escolhido, ou nome de arquivo que não se digita |
| `src/components/LaboratorioDaEntrega.test.tsx` | prévia de impressão mostrando o documento de outro laboratório |
| `src/components/LaboratorioDoRelatorioAnual.test.tsx` | folha que para de repartir, onde o cabeçalho não tem onde se repetir |
| `src/components/LaboratorioDoRelatorioAnual.test.tsx` | campo de página que aceita ser digitado por cima, ou posto ao lado do número errado |
| `src/components/LaboratorioDoRelatorioAnual.test.tsx` | sumário desenhado acima do título do documento, ou repetido em toda folha |
| `src/labs/documento.test.ts` | regra do sumário que só acha a abertura quando existe estilo de título |
| `src/components/LaboratorioDaCircular.test.tsx` | botão ¶ que liga o estado e não desenha marca nenhuma, ou Excluir que apaga parágrafo com texto |
| `src/labs/EstilosTextoLab.test.tsx` | botão do laboratório de estilos que não chega ao documento, ou sumário velho valendo por novo |
| `src/labs/BancoDeDadosLab.test.tsx` | assistente de importação que já chega com o mapeamento certo, ou relatório sem os quatro campos |
| `src/labs/apresentacaoDoClube.test.ts` | apresentação que abre sem os defeitos que as tarefas consertam, ou mídia vinculada valendo por incorporada |
| `src/labs/ApresentacaoLab.test.tsx` | operação de slide que age no slide errado, ou PDF velho valendo por novo |
| `src/labs/planilhaDoAcampamento.test.ts` | planilha pequena demais para o filtro fazer falta, ou SUBTOTAL escrito sem filtro nenhum |
| `src/labs/PlanilhaAvancadaLab.test.tsx` | os dois laboratórios de planilha mostrando janelas de Excel diferentes |
| `src/labs/documentoPdf.test.ts` | procura que lê o desenho da página, achando a palavra no documento em imagem |
| `src/labs/leitorDePdf.test.tsx` | folha que marca na tela qual página é imagem, ou que ignora a captura |
| `src/labs/digitalizador.test.tsx` | filtro que não muda o que o reconhecimento lê, ou fileira que abre no filtro bom |
| `src/labs/digitalizador.test.tsx` | papel que desenha igual torto e reto, ou canto que enquadra além do zero |
| `src/labs/digitalizador.test.tsx` | aviso do digitalizador que julga a tarefa em vez de relatar o que mediu |
| `src/labs/leitorDePdf.test.tsx` | aviso de digitalização que fica de pé depois de um reconhecimento malfeito |
| `src/labs/leitorDePdf.test.tsx` | comando da faixa que some em vez de ficar desligado, ou rótulo que discorda da dica |
| `src/labs/leitorDePdf.test.tsx` | selo da assinatura colada dizendo "válida", ou régua escrevendo veredito |
| `src/labs/leitorDePdf.test.tsx` | tira de miniaturas do celular com teto de altura, que corta a marca de "imagem" |
| `src/labs/documentoPdf.test.ts` | reconhecimento que acerta com a captura torta, ou que relê página já reconhecida |
| `src/labs/documentoPdf.test.ts` | comprimir antes de reconhecer saindo igual a comprimir depois |
| `src/labs/documentoPdf.test.ts` | foto de papel pesando como página digitada, que apaga o sentido de comprimir |
| `src/labs/documentoPdf.test.ts` | assinatura colada que quebra ao mexer no documento, ou verificável que não quebra |
| `src/labs/documentoPdf.test.ts` | "não permitir copiar" tratado como trava, ou PDF sem página dizendo-se pesquisável |
| `src/labs/documentoPdf.test.ts` | palavra portuguesa comum saindo intacta de um reconhecimento péssimo |
| `src/labs/metasDaCcEs004.test.ts` | meta da CC-ES004 que abre verde, ou que a solução de referência não fecha |
| `src/labs/metasDaCcEs004.test.ts` | dossiê nomeado em cinco moldes, ou num molde só e sem data nenhuma |
| `src/labs/metasDaCcEs004.test.ts` | nome que a CC-ES001 recusa passando aqui, que são duas contas do mesmo padrão |
| `src/labs/metasDaCcEs004.test.ts` | reduzir antes de reconhecer fechando a lição, com o arquivo leve e sem achar nada |
| `src/labs/metasDaCcEs004.test.ts` | balão da liderança contando como resposta, ou campo preenchido com espaço |
| `src/labs/metasDaCcEs004.test.ts` | descoberta do módulo 6 saindo do estado do documento em vez do gesto |
| `src/labs/metasDaCcEs004.test.ts` | documento combinado consigo mesmo valendo por três reunidos |
| `src/labs/metasDaCcEs004.test.ts` | quebrar a assinatura sem assinar de novo, que deixa a lição impossível de fechar |
| `src/components/LaboratorioDePdf.test.tsx` | lição da CC-ES004 impossível de vencer clicando |
| `src/components/LaboratorioDePdf.test.tsx` | faixa que muda conforme o exercício, ou comando que age sem documento escolhido |
| `src/components/LaboratorioDePdf.test.tsx` | diálogo centrado no celular, com Confirmar debaixo da cápsula de tarefas |
| `src/components/LaboratorioDePdf.test.tsx` | digitalizador fora das classes que a folha dele desenha, que o deixa colado embaixo do leitor sem mesa nem moldura |
| `src/labs/leitorDePdf.test.tsx` | faixa do leitor que rola de lado em vez de quebrar linha, escondendo o contador da procura |
| `src/curriculum/exemplosDePdf.test.ts` | legenda da teoria da CC-ES004 que a pasta da gincana não devolve, ou gincana que divide arquivo ou linha com a pasta do laboratório |
| `src/curriculum/exemplosDeContas.test.ts` | legenda da teoria da CC-ES005 que as contas dos Aventureiros não devolvem, ou os Aventureiros dividindo endereço, senha, aplicativo ou mensagem com o clube do laboratório |
| `src/curriculum/exemplosDaComunicacao.test.ts` | legenda da teoria da CC-ES007 que a fanfarra não devolve, ou a fanfarra dividindo mensagem, pessoa, evento ou endereço com o acampamento do laboratório |
| `src/components/LaboratorioDeComunicacao.test.tsx` | caixa de excluir sem "Este e os seguintes", ou com ela apagando o que veio antes |
| `src/curriculum/exemplosDaNuvem.test.ts` | legenda da teoria da CC-ES006 que a pasta da fanfarra não devolve, ou a fanfarra dividindo arquivo ou linha com a nuvem do acampamento |
| `src/components/LaboratorioDaNuvem.test.tsx` | versão escolhida no histórico que não aparece na folha, ou que aparece editável |
| `src/curriculum/exemplosDosDados.test.ts` | legenda da teoria da CC-ES008 que a encomenda da camiseta não devolve, ou a encomenda dividindo pessoa, telefone ou endereço com o acampamento do laboratório |
| `src/components/LaboratorioDeDados.test.tsx` | Visualizar que empilha a prévia embaixo das perguntas, ou faixa de validação que vaza do diálogo |
| `src/curriculum/exemplosDasApresentacoes.test.ts` | contraste, palavras, pixels ou megabytes da teoria da CC-ES011 que o motor não devolve, ou a feira dividindo um título ou um tópico com o acampamento do laboratório |
| `src/curriculum/exemplosDoProjetoDocumental.test.ts` | número, página ou pasta da teoria da CC-ES012 que o conjunto do Dia de Portas Abertas não devolve, ou o conjunto dividindo uma linha, uma resposta, um slide ou uma pasta com a feira do laboratório |
| `src/components/LaboratorioDoProjeto.test.tsx` | painel do repositório preso na régua de espaço usado, contagem entre abas que a grade mostra zero, ou régua do dossiê contando a página do zero |
| `src/curriculum/exemplosDoProjetoDeDados.test.ts` | número da teoria da CC-ES013 que a base do sono não devolve, questão que a chamada do laboratório não devolve, ou a teoria citando a chamada |
| `src/labs/planilha.test.ts` | classificar coluna com número e texto misturados sem separar os blocos, que deixa o maior valor fora da ponta |
| `src/curriculum/exemplosDaAnalise.test.ts` | número da teoria da CC-ES009 que o campori não devolve, questão que o acampamento não devolve, ou a teoria citando o acampamento |
| `src/curriculum/exemplosDaEstatistica.test.ts` | número da teoria da CC-ES010 que o campori não devolve, questão que o acampamento não devolve, ou a teoria citando o acampamento |
| `src/labs/formulas.test.ts` | SOMA que soma o número guardado como texto, apagando o defeito que o requisito 7 manda achar |
| `src/labs/formulas.test.ts` | PROCV exato por padrão, ou ordem de texto por UTF-16, que põe Águia depois de Tucano |
| `src/labs/formulas.test.ts` | cifrão ignorado ao arrastar a fórmula, que apaga a diferença entre relativa e absoluta |
| `src/labs/formulas.test.ts` | referência circular devolvendo zero, ou travando a aba |
| `src/labs/formulas.test.ts` | INCLINAÇÃO recebendo o x primeiro, que devolve a reta ao contrário sem erro |
| `src/labs/formulas.test.ts` | PREVISÃO recusando x fora do observado, que apaga o requisito 5.4 |
| `src/labs/formulas.test.ts` | meio par guardado numa das duas faixas, que desalinha todos os seguintes |
| `src/labs/desenhoDoGrafico.test.tsx` | dispersão desenhada pela ordem da linha, que muda de forma quando alguém ordena |
| `src/labs/desenhoDoGrafico.test.tsx` | tendência que aparece sem a caixa, ou equação ditada sem a dela |
| `src/labs/desenhoDoGrafico.test.tsx` | reta desenhada pela janela divergindo da que a INCLINAÇÃO devolve |
| `src/labs/metasDaAp043.test.ts` | segundo avaliador de fórmula escrito fora de `formulas.ts` |
| `src/labs/planilha.test.ts` | filtro que esconde o cabeçalho, deixando a tabela sem como voltar |
| `src/labs/planilha.test.ts` | ordenação que leva só a coluna da chave, embaralhando o cadastro |
| `src/labs/planilha.test.ts` | alça de preenchimento que copia a fórmula sem transpor a referência |
| `src/labs/planilha.test.ts` | regra condicional com o campo em branco pintando meia planilha |
| `src/labs/cadernoDoClube.test.ts` | tarefa da CC-ES003 que abre verde, ou que a solução de referência não fecha |
| `src/labs/cadernoDoClube.test.ts` | limpeza do bloco de dados que aceita a tabela apagada junto |
| `src/labs/cadernoDoClube.test.ts` | total digitado valendo por soma, ou intervalo que deixa um inscrito de fora |
| `src/labs/cadernoDoClube.test.ts` | valor da diária digitado dentro da fórmula, que erra calado no ano seguinte |
| `src/labs/cadernoDoClube.test.ts` | procura do módulo 4 que aceita PROCV, aspas vazias no quarto argumento do PROCX, tabela que inclui a Arara, ou lista do FILTRO que não acompanha K1 |
| `src/labs/cadernoDoClube.test.ts` | regra condicional esticada até o fim da coluna, que acende a metade em branco |
| `src/labs/cadernoDoClube.test.ts` | ordenação que deixa cada nome ao lado da unidade de outro |
| `src/labs/cadernoDoClube.test.ts` | total escrito como `=820+910+1180` ou `=33`, que começa por igual e não acompanha |
| `src/labs/cadernoDoClube.test.ts` | gráfico de tipo que não responde à pergunta, ou sem eixo identificado |
| `src/labs/cadernoDoClube.test.ts` | número-como-texto "consertado" apagando a célula |
| `src/labs/cadernoDoClube.test.ts` | fórmula das lições que sai no roteiro sem frase própria, ou coluna arrastada virando doze frases |
| `src/curriculum/exemplosDePlanilha.test.ts` | legenda da teoria cujo número a pasta da excursão não devolve pelo motor, ou pasta que passa a dividir nome, valor ou procura com a do laboratório |
| `src/curriculum/exemplosDePlanilha.test.ts` | número guardado como texto encostando à direita, que apaga a primeira pista do requisito 7 |
| `src/labs/metasDaAp043.test.ts` | alinhamento decidido pelo texto impresso, que já perdeu o tipo do valor |
| `src/labs/excel.test.tsx` | peça da grade que sumiu no recorte, ou que aparece sem o laboratório ter pedido |
| `src/labs/excel.test.tsx` | grade que guarda a própria seleção, em vez de desenhar a que o chamador diz |
| `src/labs/excel.test.tsx` | tabela da grade sem a largura declarada, onde a coluna estreita se alarga sozinha e nada se corta |
| `src/components/LaboratorioDePlanilha.test.tsx` | lição da CC-ES003 impossível de vencer clicando |
| `src/components/LaboratorioDePlanilha.test.tsx` | trocar de aba perdendo o que foi escrito, ou faixa que muda conforme o exercício |
| `src/labs/correioDoClube.test.ts` | Cco preenchido com a lista grande vazando pelo Para, ou assinatura configurada e nunca usada |
| `src/labs/maquinaDoClube.test.ts` | "abrir com" que mudou o padrão junto, ou usuário novo criado administrador |
| `src/labs/ConfiguracoesLab.test.tsx` | caminho de Configurações que não leva à tarefa, ou botão de otimizar com o nome errado para o disco |
| `src/lib/veredas.test.ts` | laboratório de vereda que abre resolvido, sem passo a passo, ou vereda sem emblema e sem certificado |
| `src/lib/exploradorValidator.test.ts` | verificação do Explorador que nasce verde no disco do clube, ou que ninguém consegue vencer |
| `src/labs/explorer.test.tsx` | peça da janela do Explorador que sumiu no recorte, ou pesquisa que some na tela estreita |
| `src/labs/correio.test.tsx` | peça da janela do correio que sumiu no recorte, ou que aparece sem o laboratório ter pedido |
| `src/labs/correio.test.tsx` | mensagem mostrando só o nome de exibição, que apaga o primeiro indício do golpe |
| `src/labs/correio.test.tsx` | lateral que guarda a própria pasta, ou que esconde pasta na tela estreita |
| `src/labs/correio.test.tsx` | link cujo destino sai escrito ao lado do texto, ou que não avisa ao ser apontado |
| `src/labs/nuvem.test.tsx` | linha da nuvem que escreve o papel de alguém, entregando o requisito 5 |
| `src/labs/nuvem.test.tsx` | selo de compartilhado lido do acesso efetivo, que marca a ficha médica |
| `src/labs/nuvem.test.tsx` | herança pela pasta desenhada já expandida, ou aberta sem ninguém dentro |
| `src/labs/nuvem.test.tsx` | "Transferir propriedade" ou "Remover acesso" oferecidos sem quem os atenda |
| `src/labs/editorNaNuvem.test.tsx` | painel de histórico que não diz que a versão de agora continua nele |
| `src/labs/editorNaNuvem.test.tsx` | versão sem os nomes de quem escreveu, que deixa o requisito 8 sem prova |
| `src/labs/editorNaNuvem.test.tsx` | Restaurar ligado na versão já aberta, que é botão que não faz nada |
| `src/labs/editorNaNuvem.test.tsx` | cursor do outro desenhado sem achar o parágrafo, apontando para o lugar errado |
| `src/labs/arquivoCompartilhado.test.ts` | permissão do arquivo vencendo a da pasta, que fecharia a ficha médica sozinha |
| `src/labs/arquivoCompartilhado.test.ts` | restaurar apagando as versões mais novas, que é o medo que trava o recurso |
| `src/labs/arquivoCompartilhado.test.ts` | cópia por anexo que se religa ao original, ou acesso que alcança a cópia |
| `src/labs/arquivoCompartilhado.test.ts` | link aberto entrando em `papelDe`, ou pasta movida para dentro dela mesma |
| `src/labs/metasDaCcEs006.test.ts` | meta da CC-ES006 que abre verde, ou que a solução de referência não fecha |
| `src/labs/metasDaCcEs006.test.ts` | link aberto para qualquer pessoa fechando a lição dos três níveis |
| `src/labs/metasDaCcEs006.test.ts` | fechar a pasta do clube valendo por tirar a ficha de dentro dela |
| `src/labs/metasDaCcEs006.test.ts` | apagar a cópia em conflito sem juntar, ou juntar sem tirá-la da pasta |
| `src/labs/metasDaCcEs006.test.ts` | comentário resolvido em silêncio, ou vínculo mandado junto de uma cópia |
| `src/components/LaboratorioDaNuvem.test.tsx` | lição da CC-ES006 impossível de vencer clicando |
| `src/components/LaboratorioDaNuvem.test.tsx` | Enter que deixa o cursor no parágrafo de cima, com a tecla parecendo quebrada |
| `src/components/LaboratorioDaNuvem.test.tsx` | linha da Marta chegando a cada tecla, ou escrita de comentarista virando texto |
| `src/labs/cofreDeSenhas.test.ts` | senha de lista dada por forte, ou comprimento que não vence classe de caractere |
| `src/labs/cofreDeSenhas.test.ts` | as duas contas do requisito 7 colapsadas numa, que deixa metade do defeito de pé |
| `src/labs/contaOnline.test.ts` | duas etapas que já nascem com os códigos de reserva guardados |
| `src/labs/contaOnline.test.ts` | consulta de vazamento sem o corte da senha ou o da data, que pede troca à toa |
| `src/labs/contaOnline.test.ts` | intruso que fica fora sem a senha ter mudado, ou porta que some de `portasAbertas` |
| `src/labs/contaOnline.test.ts` | "deixar tudo privado" poupando a busca, que apaga a decisão do requisito 4.5 |
| `src/labs/golpesDoClube.test.ts` | análise por conjunto que contém, que deixa marcar todos os indícios passar |
| `src/labs/golpesDoClube.test.ts` | caixa sem mensagem verdadeira, onde "denuncie tudo" é a resposta certa |
| `src/labs/golpesDoClube.test.ts` | indício que não aparece na mensagem, ou explicação que nomeia o remetente |
| `src/labs/golpesDoClube.test.ts` | mensagem que se deixa ler com um indício fora do gabarito, ou sem dica para algum dos sete |
| `src/components/LaboratorioDeContas.test.tsx` | análise errada sem dizer que não confere, ou dica que aparece sem ser pedida |
| `src/components/LaboratorioEmTelaCheia.test.tsx` | passo a passo que só a primeira tarefa oferece, ou tarefa de partes sem andamento |
| `src/labs/andamentoDoConjunto.test.ts` | andamento de conjunto exato que nomeia o que sobra ou o que falta |
| `src/labs/andamentoDoConjunto.test.ts` | classificação que conta a errada como sem resposta, ou escolha de três entre quatro certas dizendo "falta 1" |
| `src/labs/andamentoDasEscolhas.test.ts` | tarefa de escolha exata de trilha ou de vereda que fica vermelha sem dizer quanto já confere |
| `src/labs/andamentoDasEscolhas.test.ts` | tarefa de escolha exata sem dica pedida, ou dica que diz a classe certa do item |
| `src/labs/andamentoDasEscolhas.test.ts` | tarefa de escolha exata de trilha sem conta ou sem dica, página da AP045 cuja dica diz o veredito, ou dica do diagrama antes de alguém mexer nas setas |
| `src/labs/MailLab.test.tsx` | correio da AP034 em que denunciar tudo fecha a tarefa dos golpes, ou sem a dica da mensagem julgada errado |
| `src/labs/navegacaoDaAp034.test.ts` | pesquisa na barra valendo por endereço digitado, página de dentro valendo por primeira página, operador que não muda o resultado, ou dica que diz a resposta |
| `src/labs/NavegadorLab.test.tsx` | navegador da AP034 impossível de vencer pelos gestos, janela de salvar que não diz o Tipo, ou programa salvo que abre |
| `src/labs/navegacaoDaAp044.test.ts` | site que não ensina valendo no caderno, ficha que copia o site ou repete o nome dele, ficha sem a primeira página aberta, ou anúncio que não vem em cima |
| `src/labs/SitesEducativosLab.test.tsx` | sites educativos da AP044 impossíveis de vencer pelo Buscador e pelo caderno, ou caderno que não volta depois de recarregar |
| `src/lib/reportNarrative.test.ts` | evidência de um navegador escrita no requisito de mesmo número de outra trilha |
| `src/components/LaboratorioEmTelaCheia.test.tsx` | dica que abre sozinha, que vem mais de uma por pedido, ou a do item seguinte aparecendo quando o anterior é consertado |
| `src/labs/gerenciadorDeSenhas.test.tsx` | medidor que diz a força só pela cor, ou senha que abre à mostra no cofre |
| `src/labs/paginaDaConta.test.tsx` | método de duas etapas sem o lado que ele não cobre, ou escopo cru na tela |
| `src/labs/paginaDaConta.test.tsx` | consulta vazia virando atestado de segurança |
| `src/labs/gerenciadorDeSenhas.test.tsx` | regra do botão desligado escrita antes da do principal, que o deixa com cara de clicável |
| `src/labs/paginaDaConta.test.tsx` | a mesma ordem, na janela da conta |
| `src/labs/metasDaCcEs005.test.ts` | meta da CC-ES005 que abre verde, ou que a solução de referência não fecha |
| `src/labs/metasDaCcEs005.test.ts` | revogar todos os aplicativos ou fechar toda a privacidade fechando a lição |
| `src/labs/metasDaCcEs005.test.ts` | acesso tirado sem a senha trocada, que deixa quem saiu entrando em tudo |
| `src/components/LaboratorioDeContas.test.tsx` | lição da CC-ES005 impossível de vencer clicando |
| `src/components/LaboratorioDeContas.test.tsx` | gerador que entrega a mesma senha duas vezes, criando reutilização |
| `src/components/LaboratorioDeContas.test.tsx` | sessão encerrada antes da troca de senha sem o intruso voltar |
| `src/labs/selecao.test.ts` | faixa do Shift medida fora da ordem da tela, ou botão direito que encolhe a seleção |
| `src/components/LaboratorioDeExplorador.test.tsx` | Explorador que joga fora Ctrl e Shift no clique, ou um dos dois sem as caixas de seleção |
| `src/labs/roteiroDaEstrutura.test.ts` | roteiro da apresentação que julga a organização alheia, ou que lê os arquivos um por um |
| `src/components/LaboratorioDeExplorador.test.tsx` | lição da CC-ES001 impossível de vencer clicando, ou os dois Exploradores mostrando janelas diferentes |
| `src/labs/scratch/seletorDeCores.test.ts` | seletor de cores do Scratch empilhado abaixo do `#root`, que o faz sumir sem erro |
| `src/lib/fundoDaPlataforma.test.ts` | camada do fundo que existe na folha e não na marcação, ou o contrário, que deixa a tela preta |
| `src/lib/fundoDaPlataforma.test.ts` | fundo clareado a ponto de derrubar o texto abaixo de AA por trás do card, ou saindo no papel |
| `src/components/painelDoLaboratorio.test.ts` | botão que o laboratório entrega à moldura e não se lê no painel branco, ou classe de botão que não existe |
| `src/components/ui/TokenNoCartao.test.tsx` | cartão que anuncia certificado e não leva a ele, ou que volta a ser uma âncora em volta de tudo |
| `src/components/ui/PainelDeTokens.test.tsx` | uma das duas telas montando a própria lista de Token.Web(), ou o revogado contando como conquista |
| `src/components/ui/ExplicacaoDaInsignia.test.tsx` | cartão de explicação desenhado dentro de quem o chamou, onde o `backdrop-filter` prende o `fixed` |
| `src/lib/relatorioEmPdf.test.ts` | conquista sem data dizendo-se a primeira, ou sumário reservando menos folhas do que tem entradas |
| `src/lib/continuar.test.ts` | trilha terminada na fila, próxima lição que pula a que faltou, ou a mais antiga no topo |
| `src/lib/continuar.test.ts` | grupo parado sem o próximo passo, próximo passo trancado, grupo de trilha e de vereda de mesmo nome contados como um, o rótulo Fina Arte mudando a família e o código do Mestrado, ou divergindo do nome do Mestrado |
| `src/components/ContinueAprendendo.test.tsx` | cartão que não leva à próxima lição, ou grupo com algo pela metade ganhando também um de começar |
| `src/pages/DashboardPage.test.tsx` | painel desenhado com alguma consulta ainda no ar, ou "Continue aprendendo" chegando depois das trilhas |
| `src/hooks/useMinhasPosicoes.test.tsx` | posição no ranking dizendo "pronto" com a resposta da pergunta anterior |
| `src/pages/VeredaPage.test.tsx` | `?licao=` ignorado, que manda o "Continuar" para a lista, ou deixado no endereço depois de sair |
| `src/pages/VeredaPage.test.tsx` | lição da vereda que abre ou fecha sem voltar ao topo, ou lista desenhada antes de o percurso chegar |
| `src/components/AoTopoAoNavegar.test.tsx` | tela que abre na rolagem da anterior, com o título acima da dobra |
| `src/components/AoTopoAoNavegar.test.tsx` | troca de página que desliza, ou que vai ao topo quando só a busca muda |
| `src/components/AoTopoAoNavegar.test.tsx` | ir ao topo escrito numa página em vez do `App`, que conserta uma e deixa doze |
| `src/lib/vocabulario.test.ts` | trilha ou vereda chamada de "percurso" em texto que chega à tela |
| `src/lib/vocabulario.test.ts` | insígnia chamada de "badge" ou ofensiva de "streak" no texto de JSX |
| `src/lib/atividade.test.ts` | evento de vereda que cai no mural com o nome cru do `event_type` |
| `src/lib/veredas.test.ts` | lição de vereda que não soma em escada nenhuma, ou módulo vazio contando como fechado |
| `src/lib/veredas.test.ts` | campo novo da conta das veredas que o resumo não soma, e que conta zero calado |
| `src/lib/formaDaArte.test.ts` | emblema de trilha quadrado ou de vereda deitado, que troca no painel o tipo do percurso |
| `src/lib/formaDaInsignia.test.ts` | glifo maior que o círculo inscrito do triângulo, que vaza só no Amigo e no Companheiro |
| `src/lib/formaDaInsignia.test.ts` | classe cujo glifo não se lê sobre a própria cor, ou ícone sem raio de tinta medido |
| `src/lib/insignias.test.ts` | ícone ou classe do catálogo divergindo do que a migration semeia |
| `src/lib/insignias.test.ts` | classe de insígnia de vereda ou de trilha divergindo da que a estante desenha |
| `src/lib/insignias.test.ts` | insígnia de laboratório cujo laboratório nenhuma lição aberta usa, que fica na estante sem ninguém poder ganhá-la |
| `src/pacoteDeEntrada.test.ts` | tela de laboratório, motor de linguagem ou meta de laboratório que volte para o pacote que toda tela baixa antes de desenhar |
| `src/curriculum/tarefasDosProjetos.test.ts` | lista de tarefas escrita no currículo das veredas de projeto divergindo do que as metas dão |
| `src/hooks/escritaDepoisDoDesmonte.test.ts` | efeito que escreve estado depois de esperar sem saber se a tela ainda está lá |
| `src/hooks/escritaDepoisDoDesmonte.test.ts` | `setTimeout` que escreve estado fora de um efeito, sem `useAgendar` para cancelá-lo quando a tela sai |
| `src/lib/ofensiva.test.ts` | evento de laboratório que ninguém classificou, e que por isso não faria a ofensiva andar |
| `src/lib/ofensiva.test.ts` | a lista de eventos do banco divergindo da do navegador, que daria duas ofensivas à mesma pessoa |
| `src/lib/fonteDeCodigo.test.ts` | letra do código trocada por um recorte, tela de código com outra letra na frente, ou saída juntando sinais |
| `src/components/ui/marca.test.tsx` | `Trilha.Web()` ou `Token.Web()` escrito à mão no JSX, parênteses sem o vermelho da plataforma, ou o vermelho do PDF divergindo do token |
| `src/components/TokenDaVereda.test.tsx` | Token.Web() de vereda que espera clique, que pede duas vezes, ou que reemite um revogado |
| `src/labs/falhasDePython.test.ts` | painel de falhas que abre respondido, ou recado de erro que entrega a resposta |
| `src/labs/roteiroDePython.test.ts` | roteiro que julga o programa, ou que faz escada com a cadeia de elif |
| `src/labs/projetoDePython.test.ts` | pasta do projeto que guarda a sobra da execução anterior, ou que não relê o arquivo importado |
| `src/labs/pip.test.ts` | laboratório de instalar biblioteca que abre resolvido, ou requirements.txt gravado vazio valendo por lista |
| `src/components/LaboratorioDePython.test.tsx` | dado da lição que chega editável, ou segundo arquivo-fonte que muda sem envelhecer a lista |
| `src/curriculum/blocosDaLicao.test.ts` | bloco escrito na lição que não existe com essas palavras na paleta do Scratch |
| `src/curriculum/exemplosDePython.test.ts` | exemplo de Python cuja saída declarada não é a que o programa escreve |
| `src/curriculum/laboratoriosDePython.test.ts` | laboratório de Python impossível de vencer, ou cujo modelo já abre resolvido |
| `src/curriculum/index.test.ts` | trilha sem emblema ou sem fundo de certificado no repositório |
| `src/curriculum/index.test.ts` | trilha aberta com lição, módulo ou laboratório repetido, ou requisito sem lição |
| `src/curriculum/exemplosDaTeoria.test.ts` | seletor do exemplo de CSS que não acha ninguém na marcação do tópico |
| `src/curriculum/telasDasLicoes.test.ts` | tela de lição sem imagem no disco, imagem sem lição, roteiro que fotografa outro número de passos, ou tela sem descrição para o leitor de tela |
| `src/curriculum/telasDasLicoes.test.ts` | marcador de telas na teoria de trilha sem telas, telas de trilha sem marcador no texto, ou nenhuma trilha com telas |
| `src/curriculum/exemplosDoCorreio.test.ts` | caixa de exemplo da teoria da AP034 dividindo remetente, assunto ou anexo com a do laboratório, ou legenda que afirma o que a caixa não tem |
| `src/curriculum/qualidade.test.ts` | duas questões da mesma prova com o mesmo enunciado ou a mesma resposta certa |
| `src/curriculum/qualidade.test.ts` | lição ou prova que sorteia sem ter três questões de sobra |
| `src/curriculum/qualidade.test.ts` | questão de prova sem requisito, requisito de teoria sem questão, ou sorteio que não cabe a cobertura |
| `src/labs/correspondencia.test.ts` | lista de distribuição que não abre na entrega, escondendo o vazamento |
| `src/labs/correspondencia.test.ts` | vazamento medido por "o Cco está preenchido", que aprova cinquenta e um endereços à mostra |
| `src/labs/correspondencia.test.ts` | busca que lê a lixeira, que faz arquivar e excluir virarem a mesma coisa |
| `src/labs/correspondencia.test.ts` | ausência sem a guarda de contatos, ou sem a de fim de período |
| `src/labs/correspondencia.test.ts` | data da viagem valendo por prazo do pedido, numa frase que não pede nada |
| `src/labs/correspondencia.test.ts` | custo do envio que não multiplica pelas caixas que recebem |
| `src/labs/agenda.test.ts` | fuso do leitor ignorado, com todo mundo lendo a mesma hora |
| `src/labs/agenda.test.ts` | quem não compartilha a agenda aparecendo livre, ou apagando as janelas dos outros |
| `src/labs/agenda.test.ts` | cancelar uma ocorrência apagando a série, ou o corte engolindo o próprio dia |
| `src/labs/agenda.test.ts` | calendário público mostrando só o título, sem a descrição que vai junto |
| `src/labs/agenda.test.ts` | qualquer nível de acesso passando a poder apagar o acampamento |
| `src/labs/reuniaoRemota.test.ts` | fala que chega com o microfone fechado, ou janela que entrega a notificação |
| `src/labs/reuniaoRemota.test.ts` | janela do navegador levando o som, que só a guia leva |
| `src/labs/calendario.test.tsx` | grade que pinta de branco quem não compartilhou, ou rótulo que o diz livre |
| `src/labs/calendario.test.tsx` | grade do mês que não começa no domingo, com o dia na coluna errada |
| `src/labs/calendario.test.tsx` | cinza do dia de outro mês que deixa de se ler sobre o fundo dele |
| `src/labs/salaDeReuniao.test.tsx` | palco que desenha a sua janela em foco em vez do que a sala vê |
| `src/labs/salaDeReuniao.test.tsx` | abas de apresentar que não dizem o que cada uma leva junto |
| `src/labs/correio.test.tsx` | campo de endereço que despeja os cinquenta e dois, ou busca que vira campo sem `aoBuscar` |
| `src/labs/caixaDeEntrada.test.tsx` | correio que não marca a lida ao abrir, sem a barra da lista, sem estrela, sem a vizinha, sem Desfazer, ou atalho que vale dentro de campo de texto |
| `src/labs/caixaDoCorreio.test.ts` | "Todas" que escolhe o que não está à vista, data que não mostra a hora de hoje, ou Cco aparecendo para quem recebeu |
| `src/labs/MailLab.test.tsx` | correio da AP034 impossível de vencer clicando, golpe denunciado fora do Spam, ou "não lida" desfazendo a tarefa de ler |
| `src/components/LaboratorioDeContas.test.tsx` | golpe marcado que não vai para o Spam, verdadeira que fica lá, ou Desfazer que deixa o veredito de golpe |
| `src/labs/metasDaCcEs007.test.ts` | meta da CC-ES007 que abre verde, ou que a solução de referência não fecha |
| `src/labs/metasDaCcEs007.test.ts` | mensagem da caixa que ninguém classificou como pedindo ação ou não |
| `src/labs/metasDaCcEs007.test.ts` | esvaziar a entrada ou mandar para a lixeira valendo por arrumar |
| `src/labs/metasDaCcEs007.test.ts` | fuso escrito na descrição fechando a meta do fuso |
| `src/labs/metasDaCcEs007.test.ts` | um acesso a mais de "fazer alterações" passando pela conta de quem apaga |
| `src/labs/metasDaCcEs007.test.ts` | ata sem dono e sem prazo, ou pauta escrita em parágrafo |
| `src/components/LaboratorioDeComunicacao.test.tsx` | lição da CC-ES007 impossível de vencer clicando |
| `src/components/LaboratorioDeComunicacao.test.tsx` | comando do calendário que não chega ao evento, sem meta nenhuma exercitá-lo |
| `src/labs/gradeDoExcel.test.tsx` | laboratório de planilha que tecla diferente dos outros, ou que não entrou na mesa |
| `src/labs/excel.test.tsx` | resumo desenhado onde não é dele, ou guia Arquivo que abre sem ter o que abrir |
| `src/labs/tabelaDinamica.test.ts` | média de nada escrita como zero, ou retrato que escreve fora da própria faixa |
| `src/labs/formulas.test.ts` | fórmula que nomeia aba e não acha o que ler, ou nome de função lido como aba |
| `src/labs/metasDaCcEs008.test.ts` | meta da CC-ES008 que abre verde, ou que a solução de referência não fecha |
| `src/components/LaboratorioDeDados.test.tsx` | lição da CC-ES008 impossível de vencer clicando |
| `src/components/LaboratorioDeDados.test.tsx` | relatório de tabela dinâmica que engole a digitação em vez de recusá-la |
| `src/labs/metasDaCcEs009.test.ts` | base classificada valendo por base mexida, que reprova quem seguiu o passo a passo |
| `src/labs/metasDaCcEs009.test.ts` | membros trazidos pelo PROCV fechando a adesão, porque o número bateu |
| `src/components/LaboratorioDaAnalise.test.tsx` | lição da CC-ES009 impossível de vencer clicando |
| `src/components/LaboratorioDaAnalise.test.tsx` | dado mudado pela barra de fórmulas que não conta, ou Ctrl+Z que leva a descoberta junto |
| `src/components/LaboratorioDaAnalise.test.tsx` | classificar a base acendendo a descoberta do dado que muda |
| `src/components/LaboratorioDaAnalise.test.tsx` | caderno da análise oferecido na lição que não tem um, ou volta à planilha que falta |
| `src/curriculum/exemplosDaAnalise.test.ts` | número da teoria da CC-ES009 que a base não devolve, dos dois lados |
| `src/curriculum/exemplosDaAnalise.test.ts` | base em que a moda descreve gente nas duas colunas, ou em que a média engana em todas |
| `src/curriculum/exemplosDaAnalise.test.ts` | base em que quem mais deixou de fora não é quem mobilizou melhor, que apaga o requisito 4 |
| `src/curriculum/qualidade.test.ts` | vereda cuja alternativa correta se lê pelo tamanho, medida sozinha |
| `src/labs/apresentacao.test.ts` | formatação direta perdendo do mestre, que faz o requisito 4.1 parecer cumprido no primeiro clique |
| `src/labs/apresentacao.test.ts` | nota do apresentador entrando na conta de palavras, ou caixa à mão saindo dela |
| `src/labs/apresentacao.test.ts` | desalinho medido pela posição de um slide em vez da diferença entre dois |
| `src/labs/apresentacao.test.ts` | layout aplicado que deixa a caixa à mão por cima, com o texto duas vezes na tela |
| `src/labs/apresentacao.test.ts` | compactar ampliando a foto pequena, ou os três valores de ppi dando no mesmo |
| `src/labs/metasDaCcEs011.test.ts` | meta da CC-ES011 que abre verde, ou que a solução de referência não fecha |
| `src/labs/metasDaCcEs011.test.ts` | apresentação de partida sem o defeito que a lição manda consertar |
| `src/labs/metasDaCcEs011.test.ts` | título redigitado valendo por formatação limpa |
| `src/labs/metasDaCcEs011.test.ts` | preto no título ou cinza no corpo resolvendo a conta e jogando a identidade fora |
| `src/labs/metasDaCcEs011.test.ts` | gráfico colado como imagem valendo por acompanhar a planilha |
| `src/labs/metasDaCcEs011.test.ts` | nota que copia o próprio tópico, ou a fala colada no slide |
| `src/labs/metasDaCcEs011.test.ts` | oito slides alcançados excluindo, ou nove tópicos empilhados num |
| `src/labs/metasDaCcEs011.test.ts` | corte que perde o local, com o gráfico dos custos no lugar |
| `src/components/LaboratorioDeApresentacao.test.tsx` | lição da CC-ES011 impossível de vencer clicando |
| `src/components/LaboratorioDeApresentacao.test.tsx` | corpo do slide sem gesto para apagar um tópico |
| `src/components/LaboratorioDeApresentacao.test.tsx` | tom do seletor de cor divergindo do que o modelo mede como legível |
| `src/components/LaboratorioDeApresentacao.test.tsx` | painel de acessibilidade que julga a tarefa em vez de relatar a medida |
| `src/labs/roteiroDaApresentacao.test.ts` | roteiro que julga a apresentação, ou que transcreve a nota |
| `src/curriculum/qualidade.test.ts` | questão da CC-ES011 cuja correta se lê pelo tamanho, medida na vereda sozinha |
| `src/labs/diagramaDoComputador.test.ts` | meta do diagrama da AP045 que abre verde, seta ao contrário passando porque outro caminho chega, ou mover peça invalidando a simulação |
| `src/labs/pesquisaDoBug.test.ts` | página que responde às quatro perguntas sozinha, primeiro resultado confiável, ou ficha de fonte ruim valendo no caderno |
| `src/labs/relatorioDePesquisa.test.ts` | etapa de fato sem ficha citada, cópia sem aspas passando, ou referências contando palavras |
| `src/labs/laboratoriosDaAp045.test.tsx` | laboratório da AP045 impossível de vencer clicando, ou pesquisa que diz se a página é confiável |
| `src/labs/paginaNoBlocoDeNotas.test.ts` | página da AP063 salva como .html.txt valendo por .html, navegador mostrando a mudança sem o F5, ou formulário com campo sem `name` |
| `src/labs/PaginaNoBlocoDeNotasLab.test.tsx` | página da AP063 impossível de vencer clicando, ou .txt que o navegador abre |
| `src/labs/apresentacaoDeFerramentas.test.ts` | slide do Visual Studio sem o Code valendo pelo VS Code, tela trocada, rótulo no lugar da função, o mesmo corpo nos dois slides, ou apresentação mexida depois de apresentada |
| `src/labs/ApresentacaoDeFerramentasLab.test.tsx` | apresentação da AP063 impossível de vencer clicando, Delete da imagem que apaga o slide, ou passagem do slide atual valendo pela inteira |
| `src/labs/paginaComValidacao.test.ts` | página da AP064 que confere só a arroba, que alerta igual no certo e no errado, sem `preventDefault`, com o script no head sem `defer`, ou com enunciado em comentário fechando tarefa |
| `src/labs/PaginaComValidacaoLab.test.tsx` | página da AP064 impossível de vencer pela tela, entrega que não grava os seis requisitos e o evento com a lição, ou código mudado valendo pela conferência velha |
| `src/labs/construtorDeSite.test.ts` | site do construtor que exporta texto sem escapar, formulário sem script valendo pela conferência, centro sem a regra de CSS, ou exportação antiga valendo depois de a página mudar |
| `src/labs/ConstrutorDeSiteLab.test.tsx` | construtor da AP064 impossível de vencer pela tela, bloco novo que não fica escolhido, Ctrl+Z que não desfaz, ou navegador mostrando o construtor em vez do arquivo exportado |
| `src/labs/siteDinamico.test.ts` | página dinâmica da AP064 que abre feita, que a referência não fecha, que o Express de verdade responderia diferente, ou caminho errado — contagem escrita à mão, banco na memória, senha como veio ou em base64, e-mail repetido sem tratar, mensagem do contato na página pública, SQL colado, navegador com o servidor velho — passando |
| `src/labs/SiteDinamicoLab.test.tsx` | página dinâmica impossível de vencer pela tela, navegador que não segue o link ou não envia o formulário, folha do site que não entra na página, ou servidor de antes da mudança respondendo ao navegador sem ninguém ver |
| `src/lib/insignias.test.ts` | dois laboratórios de trilha com o mesmo nome, que a Faixa mostra como um só |
| `src/labs/precisaDoMacos.test.ts` | arquivo de Swift ou SwiftUI que o job do macOS deixaria de olhar, ou currículo de outra vereda que o faria rodar à toa |
| `src/curriculum/requisitosOficiais.test.ts` | título de requisito que diverge do que a última migration gravou, ou correção de título que a leitura deixa de achar |
| `src/labs/projetoDoSite.test.ts` | projeto do site da AP064 que abre feito, que a referência não fecha, ou caminho errado — página de segundo nível dada por solta, página sem dono, objetivo vago ou copiado da justificativa, domínio no nome de uma pessoa, cronograma que volta no tempo ou sem teste, conclusão sem próximo passo, documento revisado antes da última mudança — passando |
| `src/labs/ProjetoDoSiteLab.test.tsx` | projeto do site impossível de vencer pela tela, página tirada que deixa links para ela, rascunho que não volta ao recarregar, ou mudança depois de revisar que não envelhece o documento |
| `src/labs/navegadorDoServidor.test.ts` | formulário GET mandando os campos no corpo, POST repetido depois de um 303, endereço de outro site aberto como se fosse o do laboratório, ou folha do site que fica como `<link>` |
| `src/labs/nodeSimulado.test.ts` | `node:crypto` simulado dando outros bytes que o OpenSSL do Node no SHA-256 ou no scrypt, ou cabeçalho de erro com colchetes onde o Node não os escreve |
| `src/labs/pesquisaDoBug.test.ts` | pesquisa da AP045 em que as aspas, o `site:` ou o menos não mudam o resultado, página fora do seu endereço, ou resultado marcado como anúncio |
| `src/labs/projetoDocumental.test.ts` | número cuja fonte sumiu dado por desatualizado, que manda consertar o que alguém apagou |
| `src/labs/projetoDocumental.test.ts` | `incorporado` acompanhando a planilha de controle, que é a leitura da CC-ES011 fora de lugar |
| `src/labs/projetoDocumental.test.ts` | peça sem identidade nenhuma dada por coerente, que abre o 3.6 verde |
| `src/labs/projetoDocumental.test.ts` | dono acusado de acesso a mais na pasta que ele criou |
| `src/labs/projetoDocumental.test.ts` | resposta digitada à mão contando como importada, que é a redigitação que o 4 proíbe |
| `src/labs/projetoDocumental.test.ts` | nome de pasta que a CC-ES001 recusa passando aqui, que são duas contas do mesmo padrão |
| `src/labs/projetoDaFeira.test.ts` | peça que chega com o defeito já consertado, apagando a lição do módulo sem reprovar nada |
| `src/labs/projetoDaFeira.test.ts` | pasta do projeto que chega com data e versão, que tira a lição daquela pasta |
| `src/labs/projetoDaFeira.test.ts` | formulário sem resposta que a SOMA pule, que apaga o custo de trocar o tipo do campo |
| `src/labs/metasDaCcEs012.test.ts` | meta da CC-ES012 que abre verde, ou que a derivação da lição seguinte não fecha |
| `src/labs/metasDaCcEs012.test.ts` | proposta aprovada depois de a execução começar fechando a lição |
| `src/labs/metasDaCcEs012.test.ts` | total escrito como `=240`, que começa por igual e não acompanha |
| `src/labs/metasDaCcEs012.test.ts` | seção nova com o sumário velho, ou seções apagadas para o sumário bater |
| `src/labs/metasDaCcEs012.test.ts` | planilha de controle juntada no dossiê, ou peça juntada duas vezes valendo por duas |
| `src/labs/metasDaCcEs012.test.ts` | transferência que faz quem entrega perder o próprio acesso |
| `src/labs/metasDaCcEs012.test.ts` | dossiê gerado antes da mudança valendo por refeito |
| `src/components/LaboratorioDoProjeto.test.tsx` | lição da CC-ES012 impossível de vencer clicando, ou aberta na janela de outra |
| `src/components/LaboratorioDoProjeto.test.tsx` | guia nomeada pelo nome da guia de outro programa, que deixa a faixa vazia |
| `src/components/LaboratorioDoProjeto.test.tsx` | lição com metas em dois programas sem caminho entre eles |
| `src/components/LaboratorioDoProjeto.test.tsx` | transferência pendurada na linha do dono, onde o seletor a descarta |
| `src/labs/classesDoPrograma.test.ts` | classe de programa imitado usada na tela e definida em folha nenhuma |
| `src/labs/suiteDeCriacao.test.tsx` | programa de criação com menu ou coluna de ferramentas magra, item que não age sem avisar, atalho escrito em item que não funciona, ou rótulo repetido no mesmo menu |
| `src/labs/suiteDeCriacao.test.tsx` | lista de fontes que não desenha cada nome na própria fonte, prévia que muda a escolhida, ou que não se usa pelo teclado |
| `src/labs/edicao.test.ts` | Enter no começo que muda o id do parágrafo de texto, ou negrito desligado que deixa formatação direta |
| `src/labs/edicao.test.ts` | campo apagado letra por letra, ou controle de alterações que tira o texto em vez de riscar |
| `src/components/LaboratorioDaCircular.test.tsx` | circular que volta a precisar de botão que o Word não tem, ou fonte do documento vazando para a janela |
| `src/components/LaboratorioDaCircular.test.tsx` | zoom do rodapé que muda o número e não a folha |
| `src/components/LaboratorioDoRelatorio.test.tsx` | Converter Texto em Tabela que converte sem nada selecionado |
| `src/components/LaboratorioDaRevisao.test.tsx` | texto digitado com o controle ligado saindo sem marca |
| `src/labs/office.test.tsx` | guia do Office sem faixa padrão, que abriria um cartão vazio |
| `src/labs/office.test.tsx` | faixa do laboratório que deixou de ser a irmã seguinte da fileira de guias, e não se esconde ao espiar outra guia |
| `src/labs/office.test.tsx` | grupo completado que repete um que o laboratório já desenhou, ou B de "bold" no lugar do N |
| `src/labs/gradeDoExcel.test.tsx` | laboratório de planilha novo fora da mesa, teclando diferente dos outros |
| `src/labs/planilha.test.ts` | Mover ou Copiar que copia sem a caixa marcada, ou Substituir que ignora a seleção |
| `src/labs/matrizes.test.ts` | conta de faixa que mostra a primeira célula em vez de derramar, ou tamanhos diferentes esticados com zero em vez de #N/D |
| `src/labs/matrizes.test.ts` | derramamento que apaga o que está no caminho em vez de trancar, que passa da borda, ou que lê o próprio resultado sem dar circular |
| `src/labs/matrizes.test.ts` | PROCX aproximado por padrão, CORRESP exato por padrão, ou curinga fora do modo 2 |
| `src/labs/matrizes.test.ts` | FILTRO sem ninguém mostrando vazio em vez de #CALC!, ou faixa toda vazia aparada somando zero |
| `src/labs/matrizes.test.ts` | cópia de fórmula que perde a aba, a coluna inteira ou o `#` do derramamento |
| `src/labs/gradeDoExcel.test.tsx` | laboratório de planilha em que a matriz não derrama, a barra não mostra a fórmula de origem em cinza, ou escrever no caminho não tranca |
| `src/labs/ajudaDeFormulas.test.ts` | função de matriz fora da lista, ou na lista sem o motor entendê-la |
| `src/labs/ajudaDeFormulas.test.ts` | parêntese esquecido que não se fecha ao confirmar, ou fechamento que mexe em aspas abertas ou em parêntese de dentro de texto |
| `src/labs/planilha.test.ts` | Remover Duplicatas que acha a linha antes de padronizar, ou que junta homônimos com todas as colunas marcadas |
| `src/labs/planilha.test.ts` | gráfico que resolve a conta de outra aba contra a própria aba |
| `src/labs/chamadaDoClube.test.ts` | base da CC-ES013 sem um defeito de cada família, ou com folga que deixa excluir as linhas sem questionário |
| `src/labs/chamadaDoClube.test.ts` | tratada conferida por posição em vez de pessoa, ou ausência preenchida com a média passando |
| `src/labs/metasDaCcEs013.test.ts` | meta da CC-ES013 que abre verde, que a derivação não fecha, ou que a lição seguinte desfaz |
| `src/labs/metasDaCcEs013.test.ts` | conta sobre a bruta valendo pela da tratada, porque a mediana sai igual |
| `src/labs/metasDaCcEs013.test.ts` | idade adivinhada valendo por impossível tratado, ou o "km" do cabeçalho apagado sem reprovar |
| `src/labs/metasDaCcEs013.test.ts` | pizza de médias ou linha numa base sem tempo fechando o painel |
| `src/labs/metasDaCcEs013.test.ts` | bruta editada entregue no lugar da que ninguém abriu, ou pasta compartilhada para editar |
| `src/components/LaboratorioDoProjetoDeDados.test.tsx` | lição da CC-ES013 impossível de vencer clicando, ou caminho errado do Excel que a tela tornou impossível |
| `src/curriculum/exemplosDoProjetoDeDados.test.ts` | número da teoria ou das questões da CC-ES013 que a base não devolve |
| `src/labs/design.test.ts` | medida de princípio que lê a forma acima do texto como fundo dele, ou foto valendo pelo melhor tom |
| `src/labs/arteDoClube.test.ts` | peça da análise cujo veredito escrito diverge do que as medidas dão, ou peça que chega já consertada |
| `src/labs/arteDoClube.test.ts` | verde e vermelho da escala que continuam distintos na simulação de deuteranopia |
| `src/labs/metasDaCcDg001.test.ts` | meta da CC-DG001 que abre verde, ou que a solução de referência não fecha |
| `src/labs/design.test.ts` | linhas que só se encostam na entrelinha acusadas de estar uma em cima da outra |
| `src/components/LaboratorioDeDesign.test.tsx` | clique na prancha que mantém a seleção inteira, e o Y digitado empilhando todas as linhas |
| `src/labs/editorDeDesign.test.tsx` | ferramenta de forma que não desenha em cima de outra forma, ou arrasto que não dá o tamanho |
| `src/labs/editorDeDesign.test.tsx` | caminho sem faixa de toque, que só se escolhe com mira, ou Ctrl+V repetido empilhando as cópias |
| `src/labs/editorDeDesign.test.tsx` | arrasto no vazio da mesa ou da prancha que não desenha o laço, ou Shift que não soma |
| `src/labs/design.test.ts` | laço que pega o que só toca, levando o fundo do tamanho da prancha junto |
| `src/components/LaboratorioDeExplorador.test.tsx` | laço do Explorador que não escolhe as linhas cruzadas, ou Ctrl que não soma |
| `src/labs/explorer.test.tsx` | clique de soltar o laço desfazendo a seleção, ou laço que começa no dedo |
| `src/components/LaboratorioDeDiagramacao.test.tsx` | quadro que não se arrasta nem encaixa na guia, ou Delete e Ctrl+Z que não chegam à janela depois do clique |
| `src/components/LaboratorioDeDiagramacao.test.tsx` | passo a passo do ppi que só manda mexer na largura, que não sobe o ppi |
| `src/labs/metasDaCcDg006.test.ts` | texto ou clipart inteiro fora da prancha do post contando nas metas dele |
| `src/labs/metasDaCcDg001.test.ts` | elemento apontado que não é o que falha, ou "falha" em tudo valendo por análise |
| `src/labs/metasDaCcDg001.test.ts` | refazer sem guardar a de antes, ou apagando uma linha do convite |
| `src/components/LaboratorioDeDesign.test.tsx` | lição da CC-DG001 impossível de vencer clicando no editor |
| `src/components/LaboratorioDeDesign.test.tsx` | medidor de contraste que escreve sobre a tarefa em vez da medida |
| `src/curriculum/exemplosDosFundamentos.test.ts` | razão de contraste da teoria da CC-DG001 que o medidor não devolve |
| `src/labs/vetor.test.ts` | subtração que ignora a ordem, booleana que deixa nó no meio da reta, ou nó suave que solta a alça oposta |
| `src/labs/vetor.test.ts` | SVG que abre vazio no que não entende, ou número mudado que move mais de um nó |
| `src/labs/svg.test.ts` | SVG exportado numa linha só, sem o nome da camada, ou levando a guia do examinador |
| `src/labs/textoEmCurvas.test.ts` | letra convertida fora da caixa do texto, O sem furo, ou fonte sem arquivo convertida assim mesmo |
| `src/labs/nomeDoClubeEmCurvas.test.ts` | nome em curvas gravado que diverge do que a fonte desenha hoje |
| `src/labs/editorDeDesign.test.tsx` | caneta, nós, booleanas, grupo ou conversão que não chegam ao desenho pela janela |
| `src/labs/metasDaCcDg002.test.ts` | meta da CC-DG002 que abre verde, ou que a solução de referência não fecha |
| `src/labs/metasDaCcDg002.test.ts` | logotipo esticado passando por proporcional, ou detalhe de meio pixel passando em 16 |
| `src/labs/metasDaCcDg002.test.ts` | SVG mexido e não reaberto valendo por efeito visto, ou reaberto e desfeito no desenho |
| `src/components/LaboratorioVetorial.test.tsx` | lição da CC-DG002 impossível de vencer clicando, cópia convertida no lugar da original, ou SVG salvo sem mudança valendo por mexido |
| `src/curriculum/exemplosDoDesenhoVetorial.test.ts` | número da teoria da CC-DG002 que o motor não devolve, ou linha de SVG que o editor não exporta |
| `src/labs/raster.test.ts` | carimbo que pinta liso como o pincel, ou máscara que não acompanha o giro e o recorte |
| `src/labs/raster.test.ts` | premissa de formato que deixa a foto leve em PNG, o JPG com transparência, ou o WEBP maior que o JPG |
| `src/labs/metasDaCcDg003.test.ts` | meta da CC-DG003 que abre verde, ou que a solução de referência não fecha |
| `src/labs/metasDaCcDg003.test.ts` | mancha de pincel verde valendo por carimbo, ou contraste estourado valendo por devolvido |
| `src/labs/metasDaCcDg003.test.ts` | escudo exportado em JPG valendo por transparente, ou ppi subido reamostrando valendo por impressão |
| `src/labs/metasDaCcDg003.test.ts` | otimizada exportada por cima do original, ou qualidade 20 valendo por sem perda |
| `src/components/LaboratorioDeFoto.test.tsx` | lição da CC-DG003 impossível de vencer clicando, ou varinha que soma sem Shift |
| `src/components/LaboratorioEmTelaCheia.test.tsx` | tela da plataforma pintada sobre a mesa clara de programa, onde o cartão translúcido some |
| `src/curriculum/exemplosDaImagemDigital.test.ts` | pixel, centímetro ou quilobyte da teoria da CC-DG003 que o motor não devolve |
| `src/labs/identidade.test.ts` | colorida que se lê na camiseta escura, ou negativa que vale sobre fundo claro |
| `src/labs/identidade.test.ts` | estrago que acusa defeito que não é o dele, ou fundo inteiro contado como invasão |
| `src/labs/metasDaCcDg004.test.ts` | meta da CC-DG004 que abre verde, ou que a solução de referência não fecha |
| `src/labs/metasDaCcDg004.test.ts` | "todo mundo" valendo por público, ou o mesmo motivo nove vezes valendo por nove descartes |
| `src/labs/metasDaCcDg004.test.ts` | versão feita pintando a original, ou mínimo declarado abaixo do que se lê |
| `src/labs/metasDaCcDg004.test.ts` | três usos incorretos do mesmo jeito valendo por três, ou vizinhas do manual contadas como invasão |
| `src/components/LaboratorioDeIdentidade.test.tsx` | lição da CC-DG004 impossível de vencer clicando, ou colar sem copiar que cola alguma coisa |
| `src/curriculum/exemplosDaIdentidadeVisual.test.ts` | contraste, paleta ou tamanho mínimo da teoria da CC-DG004 que o motor não devolve |
| `src/labs/diagramacao.test.ts` | foto que não empurra o texto, ou sangria do PDF inventando a foto que o documento não sangrou |
| `src/labs/metasDaCcDg005.test.ts` | meta da CC-DG005 que abre verde, ou que a solução de referência não fecha |
| `src/labs/metasDaCcDg005.test.ts` | número automático com os digitados ainda lá, ou PDF velho valendo pelo novo |
| `src/labs/metasDaCcDg005.test.ts` | marcar todas as exigências da gráfica valendo por ter lido a tabela |
| `src/components/LaboratorioDeDiagramacao.test.tsx` | lição da CC-DG005 impossível de vencer clicando, ou Exportar PDF na lição que não exporta |
| `src/curriculum/exemplosDaDiagramacao.test.ts` | milímetro, ppi ou cor da teoria da CC-DG005 que o motor não devolve |
| `src/labs/acampamentoDasFamilias.test.ts` | peça de partida da CC-DG006 sem o defeito que a lição conserta, ou post adaptado que já traz o que o público vai pedir |
| `src/labs/metasDaCcDg006.test.ts` | meta da CC-DG006 que abre verde, que a referência não fecha, ou que a lição seguinte desfaz |
| `src/labs/metasDaCcDg006.test.ts` | aprovar depois de começar, apagar o clipart sem desenhar, exportar a foto por cima do original |
| `src/labs/metasDaCcDg006.test.ts` | post refeito sem guardar o encolhido, pasta toda em finais, ou comentário de gosto valendo por mudança |
| `src/components/LaboratorioDoProjetoDeDesign.test.tsx` | lição da CC-DG006 impossível de vencer clicando, em qualquer das cinco telas |
| `src/labs/nuvem.test.tsx` | caixa da nuvem centrada no celular, com o confirmar debaixo da cápsula de tarefas |
| `src/curriculum/exemplosDoProjetoDeDesign.test.ts` | proporção, letra do celular, símbolo pequeno ou frase do convite que a teoria cita e o motor não devolve |
| `src/labs/sqlite.test.ts` | ponto e vírgula dentro de texto cortando o comando, ou transação aberta que fica valendo |
| `src/labs/metasDaCc005.test.ts` | meta da CC005 que abre verde, ou que a solução de referência não fecha |
| `src/labs/metasDaCc005.test.ts` | produto cartesiano, junção pela coluna errada ou junção comum valendo pela lista de todos |
| `src/labs/metasDaCc005.test.ts` | média de `SUM / COUNT(*)`, ou cópias consertadas valendo por normalizar |
| `src/labs/metasDaCc005.test.ts` | UPDATE pelo nome mudando as duas Anas, ou DELETE que leva as conquistas dos outros |
| `src/labs/metasDaCc005.test.ts` | ligação N:N direta, ou estrangeira no lado um, fechando o diagrama |
| `src/components/LaboratorioDeBanco.test.tsx` | lição da CC005 impossível de vencer digitando e executando, ou arquivo mudado sem envelhecer a lista |
| `src/curriculum/exemplosDeSql.test.ts` | resultado da teoria da CC005 que o SQLite não devolve |
| `src/curriculum/laboratoriosDePython.test.ts` | cadastro sem commit valendo por gravado, ou comando colado valendo por parâmetro |
| `src/labs/repositorioDoAlmoxarifado.test.ts` | `git add .` fechando a lição de versionar, ou mensagem vaga valendo por uma que diz |
| `src/labs/repositorioDoAlmoxarifado.test.ts` | README sem uma das quatro partes, com exemplo inventado, ou mexido depois do commit |
| `src/labs/metasDaCc006.test.ts` | proposta aprovada sem uma das quatro operações, ou programação começada antes valendo por aprovada antes |
| `src/labs/metasDaCc006.test.ts` | o mesmo problema três vezes no diário, ou a solução que repete o problema |
| `src/labs/metasDaCc006.test.ts` | roteiro sem a decisão técnica, demonstração fora do centro, ou justificativa sem alternativa |
| `src/curriculum/laboratoriosDePython.test.ts` | almoxarifado com except sem nome valendo por validado, ou erro apanhado em silêncio valendo por avisado |
| `src/components/LaboratorioDoProjetoDePrograma.test.tsx` | lição da CC006 impossível de vencer clicando, ou terminal que abre no computador errado |
| `src/labs/nodeSimulado.test.ts` | Node simulado escrevendo saída, erro ou pasta diferentes do Node de verdade |
| `src/labs/inspecionar.test.ts` | console.log imitado quebrando linha ou arrumando colunas diferente do `util.format` |
| `src/labs/javascriptAnalise.test.ts` | palavra escrita valendo por uso: função nunca chamada, let que não muda, método de seta |
| `src/curriculum/exemplosDeJavascript.test.ts` | exemplo de JavaScript da teoria cuja saída declarada não é a do simulado ou a do Node |
| `src/curriculum/laboratoriosDeJavascript.test.ts` | laboratório da CC-FE003 que abre verde, que a solução não fecha, ou que o Node faria diferente |
| `src/curriculum/laboratoriosDeJavascript.test.ts` | var esquecido, reduce sem inicial ou JSON sem recuo passando com a saída certa |
| `src/components/LaboratorioDeJavascript.test.tsx` | terminal sem o comando, JSON gravado que não aparece na lateral, ou lista que não envelhece |
| `src/labs/paginaViva.test.ts` | `esperar` que lê a página antes de o trabalho curto que ela agendou acabar, ou que espera o temporizador longo |
| `src/labs/brasilApiGuardada.test.ts` | cópia da BrasilAPI divergindo da resposta gravada: feriado móvel na data errada, estado fora da ordem, ou ano fora do intervalo sem o 404 |
| `src/labs/paginaViva.test.ts` | script que perde o `defer` ou muda de lugar ao ser embutido, ou parada que muda o número da linha |
| `src/labs/metasDaCcFe004.test.ts` | meta da CC-FE004 que abre verde, que a solução não fecha, ou que o número decorado passa sem a variante |
| `src/curriculum/exemplosDeDom.test.ts` | exemplo de DOM da teoria que dá erro na página, ou cujo console não diz o que a lição declara |
| `src/components/LaboratorioDeDom.test.tsx` | lição da CC-FE004 impossível de vencer clicando, lista que não envelhece, ou parada que chega de outra janela contando como descoberta |
| `src/labs/metasDaCcFe005.test.ts` | meta da CC-FE005 que abre verde, que a solução não fecha, ou atalho de any, as, ! ou @ts-ignore valendo por erro eliminado |
| `src/labs/metasDaCcFe005.test.ts` | saída de um .ts mexido depois do último tsc valendo, ou o erro do noEmitOnError contado duas vezes |
| `src/curriculum/exemplosDeTypescript.test.ts` | exemplo de TypeScript da teoria cujo terminal não diz o que a lição declara, ou a TS2820 voltando quebrada em português |
| `src/components/LaboratorioDeTypescript.test.tsx` | lição da CC-FE005 impossível de vencer pelo terminal, Executar que não mostra o comando, ou .js gerado que se deixa editar |
| `src/labs/metasDaCcFe006.test.ts` | meta da CC-FE006 que abre verde, que a solução não fecha, ou caminho errado da lição — chave na posição, efeito sem lista, `document` no componente, 404 sem `resposta.ok` — passando |
| `src/labs/compiladorReact.test.ts` | declaração do React no worker divergindo da lista do compilador, erro de tipo segurando a página, ou linha do erro sem voltar ao `.tsx` |
| `src/curriculum/exemplosDeReact.test.ts` | exemplo de React da teoria cuja página não mostra o que o quadro diz, ou que compila com problema ou avisa no console |
| `src/components/LaboratorioDeReact.test.tsx` | lição da CC-FE006 impossível de vencer pela tela, ou código mudado depois de conferir valendo pela conferência velha |
| `src/labs/metasDaCcFe007.test.ts` | meta da CC-FE007 que abre verde, etapa da agenda que não fecha a lição, ou caminho errado — tela sem useParams, cartão usado num lugar só, any nas props, erro escrito à mão — passando |
| `src/components/LaboratorioDeReact.test.tsx` | lição de React da CC-FE007 impossível de vencer pela tela, ou arquivo que a referência muda e a lição não deixa escrever |
| `src/labs/hospedagem.test.ts` | build que aceita o erro de tipo, base de fábrica que abre o site, ou ramo publicado que constrói |
| `src/components/LaboratorioDeHospedagem.test.tsx` | publicação impossível de vencer clicando, compilador calado com any valendo por build consertado, ou link visitado num site em branco contando |
| `src/labs/repositorioDaAgenda.test.ts` | git add . das cinco mudanças chegando a vinte commits, README de site sem o link, ou decisão sem a alternativa valendo por registrada |
| `src/labs/projetoDeInterface.test.ts` | mapa com tela que a entrada não alcança, seta sem bloco que leve no rascunho, programar antes da aprovação, ou janela estreitada valendo por celular |
| `src/components/LaboratorioDoProjetoDeInterface.test.tsx` | caderno da CC-FE007 impossível de vencer clicando, ou tela tirada deixando setas para ela |
| `src/labs/dartSimulado.test.ts` | simulador de Dart escrevendo saída, erro de compilação ou exceção diferente do Dart oficial |
| `src/labs/dartSimulado.test.ts` | linha que roda antes de um erro de compilação, ou o que o simulador não tem chamado de erro do programa |
| `src/labs/dartAnalise.test.ts` | palavra escrita valendo por uso: classe nunca instanciada, "sem !" sem nulo nenhum, import sem uso |
| `src/curriculum/exemplosDeDart.test.ts` | exemplo de Dart da teoria cuja saída ou cujo erro não é o do simulador ou o do Dart oficial |
| `src/curriculum/laboratoriosDeDart.test.ts` | laboratório da CC-MB001 que abre verde, que a solução não fecha, ou que o Dart oficial faria diferente |
| `src/curriculum/laboratoriosDeDart.test.ts` | o ! no lugar do ??, a classe copiada no lugar do import, ou uma classe só passando por duas relacionadas |
| `src/components/LaboratorioDeDart.test.tsx` | terminal que mostra saída com erro de compilação, entrada que não chega ao readLineSync, ou segundo arquivo fora da execução |
| `src/labs/dartSimulado.test.ts` | `async` que não roda até o primeiro `await`, esperas fora de ordem, ou erro de futuro que ninguém espera passando calado |
| `src/labs/appFlutter.test.ts` | estado que se perde numa reconstrução, `setState` que reconstrói a árvore inteira, ou mensagem do Flutter que não aparece quando ele a daria |
| `src/labs/appFlutter.test.ts` | widget usado com parâmetro, tipo ou `required` que o Flutter recusa passando pelo compilador |
| `src/labs/metasDaCcMb002.test.ts` | meta da CC-MB002 que abre verde, que a solução não fecha, ou armadilha da lição — sem `setState`, temporizador no `build`, lista sem `Expanded`, sem `try`, chave trocada — passando |
| `src/curriculum/exemplosDeFlutter.test.ts` | exemplo de Flutter da teoria que não compila, que dá erro, ou cuja tela não mostra o que a lição diz |
| `src/components/LaboratorioDeFlutter.test.tsx` | lição da CC-MB002 impossível de vencer pelos botões, ou código mudado depois de executar valendo pela execução velha |
| `src/labs/flutterDeVerdade.test.ts` | solução ou exemplo que o `flutter analyze` de verdade recusa, ou programa que o simulador recusa e o Flutter aceita |
| `src/labs/appAndroid.test.ts` | `remember` que sobrevive a girar, `ViewModel` que sobrevive ao processo encerrado, estado da lista que fica com a posição mesmo com a `key`, ou permissão que pergunta sem a linha no manifesto |
| `src/labs/appAndroid.test.ts` | `rememberSaveable` que aceita o que o pacote do Android recusa, ou câmera aberta sem a permissão declarada que não derruba o app |
| `src/labs/metasDaCcMb003.test.ts` | meta da CC-MB003 que abre verde, que a referência não fecha, ou armadilha da lição — contador sem estado, câmera sem pedir, sensor que vaza, nome no `remember` — que não acontece |
| `src/components/LaboratorioDeAndroid.test.tsx` | lição da CC-MB003 impossível de vencer pelos botões, assistente que não cria o projeto, ou botão do emulador que não faz o que diz |
| `src/curriculum/exemplosDeKotlin.test.ts` | exemplo de Kotlin da teoria, ou a referência do console, que o simulador ou o `kotlinc` escrevem diferente da lição |
| `src/curriculum/exemplosDeAndroid.test.ts` | exemplo de Android da teoria que não compila, que cai, ou cuja tela não mostra o que a lição diz |
| `src/labs/androidDeVerdade.test.ts` | referência, modelo ou exemplo que o Compose de verdade não compila, ou programa que o simulador recusa e o Kotlin aceita |
| `src/labs/swiftSimulado.test.ts` | simulador de Swift escrevendo saída, erro de compilação ou erro fatal diferente do `swiftc` 6.0.3 |
| `src/labs/appIos.test.ts` | `@State` que some ao girar ou sobrevive a fechar o app, `body` que roda sem nada mudar, ou ciclo de vida fora da ordem da navegação |
| `src/labs/metasDaCcMb004.test.ts` | meta da CC-MB004 que abre verde, que a referência não fecha, ou armadilha da lição — o `!` no nil, a classe que copia, o contador sem `@State` — que não acontece |
| `src/components/LaboratorioDeXcode.test.tsx` | lição da CC-MB004 impossível de vencer pelos botões, assistente que não compõe o pacote, ou botão do simulador que não faz o que diz |
| `src/curriculum/exemplosDeSwift.test.ts` | exemplo de Swift da teoria, ou referência de console, que o simulador ou o `swiftc` escrevem diferente da lição |
| `src/curriculum/exemplosDeSwiftUI.test.ts` | exemplo de SwiftUI da teoria que não compila, que cai, ou cuja tela não mostra o que a lição diz |
| `src/labs/swiftuiDeVerdade.test.ts` | referência, modelo ou exemplo que o Xcode recusa, ou programa que o simulador recusa com outro erro ou que o Xcode aceita |
| `src/labs/appIos.test.ts` | `@AppStorage` que some ao fechar o app, notificação que chega sem licença ou com faixa por cima do app aberto, ou iPad compacto na largura |
| `src/labs/appAndroid.test.ts` | rede chamada da thread da tela sem derrubar o app, `delay` que congela, `LaunchedEffect` que sobrevive à rotação, ou notificação que aparece sem licença |
| `src/labs/appFlutter.test.ts` | licença perguntada de novo depois de negada para sempre, manifesto sem a linha que não nega, ou tablet estreito |
| `src/labs/kotlinSimulado.test.ts` | função suspensa chamada de onde o `kotlinc` recusa, ou `suspend fun main` que escreve diferente da JVM |
| `src/labs/repositorioDasSaidas.test.ts` | git add . das cinco mudanças chegando a vinte commits, README de app sem o passo de apps desconhecidos ou o TestFlight, ou permissão do manifesto sem dizer para que serve |
| `src/labs/projetoDeAplicativo.test.ts` | proposta aprovada com tela que recebe de ninguém ou permissão sem motivo, programar antes da aprovação, ou teste de uso feito por quem ajudou a programar |
| `src/labs/instalavelDoApp.test.ts` | APK da semana passada, App Bundle ou build do TestFlight ainda em processamento chegando ao celular da Ana como se fosse o de agora |
| `src/components/LaboratorioDoInstalavel.test.tsx` | instalável impossível de levar ao celular da Ana pelos botões, ou app aberto nele que não é o da etapa instalada |
| `src/labs/servidorSimulado.test.ts` | servidor simulado respondendo código, cabeçalho, corpo ou terminal diferente do Express 5 de verdade, ou banco que não sobrevive a parar e subir de novo |
| `src/labs/metasDaCcBe001.test.ts` | meta da CC-BE001 que abre verde, que a referência não fecha, referência que o Express de verdade responde diferente, ou caminho errado da lição — lista na rota, id como texto, `splice(-1)`, chave no código — passando |
| `src/components/LaboratorioDeServidor.test.tsx` | lição da CC-BE001 impossível de vencer pela tela, ou resposta que muda sem o servidor subir de novo |
| `src/curriculum/exemplosDeServidor.test.ts` | exemplo de servidor da teoria cuja troca não é a que a lição mostra, ou que o Express de verdade responde diferente |
| `src/labs/javaSimulado.test.ts` | simulador de Java escrevendo erro do `javac`, saída, exceção ou código de saída diferente do JDK 21 em pt-BR |
| `src/labs/mavenSimulado.test.ts` | Maven simulado escrevendo outro cabeçalho, outra frase de compilação incremental, outro bloco de erro ou outra saída do `exec:java` que o Maven 3.9.11 de verdade |
| `src/labs/mavenSimulado.test.ts` | código mudado sem compilar rodando a versão nova, ou o driver aparecendo sem a dependência no `pom.xml` |
| `src/labs/javaJdbc.test.ts` | JDBC simulado com outra mensagem, outra conversão do `ResultSet` ou outra esquisitice que o sqlite-jdbc 3.47.1.0 de verdade, banco que não sobrevive à execução seguinte, ou escrita que passa com a leitura de outra conexão ainda aberta |
| `src/labs/metasDaCcBe003.test.ts` | tarefa da CC-BE003 que abre feita, que a referência com os gestos não fecha, ou caminho errado — resumo escrito à mão, saldo que fica negativo, descrição copiada em vez do `super`, recusa não verificada, SQL colado com `+` — passando |
| `src/labs/referenciasDaCcBe003.test.ts` | referência, variante ou teste escondido da CC-BE003 que o JDK ou o Maven de verdade escrevem diferente do simulador |
| `src/components/LaboratorioDeJava.test.tsx` | lição da CC-BE003 impossível de vencer pelos botões, `.class` que não aparece depois do `javac`, JVM rodando o código do editor em vez do compilado, ou banco que não sobrevive à execução seguinte |
| `src/curriculum/exemplosDeJava.test.ts` | exemplo de Java da teoria cujo terminal do `javac` e do `java`, ou do Maven, não é o que a lição mostra, ou que o JDK e o Maven de verdade escrevem diferente |
| `src/labs/nucleoDoCaderno.test.ts` | núcleo do caderno que esquece a variável entre células, mostra o Out calado pelo ponto e vírgula, desenha a tabela como HTML, ou deixa o aviso de uma célula sair noutra |
| `src/labs/pacotesDoPyodide.test.ts` | roda do pandas ou do matplotlib fora do fecho do lock, que o navegador pediria ao nosso domínio e não acharia |
| `src/labs/metasDaCcBe004.test.ts` | tarefa da CC-BE004 que abre feita, que a referência não fecha, ou caminho errado — junção que perde o município, ordem ao contrário, média inventada, gráfico sem eixo, eixo que não chega ao zero, código antes da aprovação — passando |
| `src/components/LaboratorioDeCaderno.test.tsx` | lição da CC-BE004 impossível de vencer pelas teclas do Jupyter, Markdown que vira HTML, ou "Reiniciar e executar tudo" que não vale |
| `src/curriculum/exemplosDePandas.test.ts` | exemplo de pandas da teoria cujo quadro não é o que a célula mostra no pandas de verdade |
| `src/labs/csharpSimulado.test.ts` | simulador de C# escrevendo erro, aviso, saída ou exceção diferente do .NET SDK 8.0.134 em português |
| `src/labs/aspnetSimulado.test.ts` | servidor simulado respondendo código, tipo, `Location`, `Allow`, corpo ou terminal diferente do ASP.NET Core 8 de verdade |
| `src/labs/aspnetSimulado.test.ts` | EF Core simulado escrevendo outro SQL, outra exceção ou outro log que o EF Core 8 de verdade, ou banco que não sobrevive a subir de novo |
| `src/labs/xunitSimulado.test.ts` | `dotnet test` simulado escrevendo outro erro, outra mensagem do `Assert` ou outro resumo que o .NET 8 com xUnit 2.4.2 de verdade, ou classe sem `public` visível do projeto de testes |
| `src/labs/csharpValores.test.ts` | número escrito diferente do .NET em pt-BR: o expoente da notação científica, o empate do `F2`, a escala do decimal, o `Parse` com ponto |
| `src/labs/metasDaCcBe002.test.ts` | meta da CC-BE002 que abre verde, que a referência não fecha, ou caminho errado da lição — a idade escrita à mão, o Sacar que não lança, o repositório Scoped, o banco sem SaveChanges, os testes que não conferem nada — passando |
| `src/labs/referenciasDaCcBe002.test.ts` | referência da CC-BE002 que o .NET de verdade compila, roda ou testa diferente do simulador |
| `src/components/LaboratorioDeDotnet.test.tsx` | lição da CC-BE002 impossível de vencer pelos botões, programa que roda com erro de compilação, ou banco que não sobrevive a subir de novo |
| `src/curriculum/exemplosDeCsharp.test.ts` | exemplo de C# da teoria cujo terminal, troca ou `dotnet test` não é o que a lição mostra, ou que o .NET de verdade escreve diferente |
| `src/labs/testesNoNode.test.ts` | `node --test` simulado escrevendo outra linha, outro resumo ou outra mensagem de asserção que o Node 22 de verdade, ou `fetch` do localhost diferente do de verdade |
| `src/labs/metasDaCcBe006Servico.test.ts` | tarefa da API da CC-BE006 que abre verde, que a referência não fecha, que o Express de verdade responderia diferente, ou caminho errado — lista na rota, validação que recusa a beirada, iniciais duplicadas, chave no código, `.env` versionado, `catch` sem o 503, teste que não importa o projeto — passando |
| `src/labs/metasDaCcBe006Csharp.test.ts` | tarefa da API da CC-BE006 em C# que abre verde, que a referência não fecha, que o ASP.NET de verdade responderia diferente, ou caminho errado — memória `Scoped`, JSON que lê `"10"`, corpo quebrado sem middleware, chave no código ou no `appsettings.json`, 503 sem `EnsureSuccessStatusCode` — passando |
| `src/labs/javalinSimulado.test.ts` | Javalin simulado respondendo outro código, outro cabeçalho, outro corpo ou outro log que o Javalin 6.7.0 com o Jackson 2.18.3 de verdade |
| `src/labs/junitSimulado.test.ts` | `mvn test` simulado escrevendo outra ordem, outra mensagem do `Assertions` ou outro resumo que o JUnit 5.12.2 e o surefire 3.2.5 de verdade |
| `src/labs/metasDaCcBe006Dados.test.ts` | tarefa da modalidade Dados que abre verde, que a referência em Python não fecha, ou caminho errado — só a primeira página, o arquivo que acrescenta, a unidade com `title()`, a idade que falta virando zero, o `to_sql` com `append`, o token no código, o `except` só do `HTTPError`, o banco apagado antes de coletar, o log sem hora, o teste que copia a função ou que depende da internet — passando |
| `src/components/LaboratorioDoFluxoEmPython.test.tsx` | lição da modalidade Dados impossível de vencer pela tela, saída do fluxo que não aparece na pasta ou não passa para a execução seguinte, seletor de rede que não faz a coleta falhar, ou `python -m unittest` que não roda |
| `src/labs/rscriptDeVerdade.test.ts` | Rscript da CC-BE006 escrevendo outra saída, outro erro, outro aviso ou outro código de saída que o Rscript de verdade, no programa que para no erro, no `quit`, no fim de arquivo no meio da expressão ou no `download.file` |
| `src/labs/rscript.test.ts` | execução que herda variável, ambiente, opção ou arquivo da anterior, recomeço pela rede que aparece na tela, ou `tryCatch` que pega o recomeço |
| `src/labs/metasDaCcBe006DadosR.test.ts` | tarefa da modalidade Dados que a referência em R não fecha, tarefa sem passo a passo de R, ou caminho errado — só a primeira página, a coleta simplificada, a unidade com `toTitleCase`, a idade que falta virando zero, o `dbWriteTable` com `append`, o token no código, o `stop()` sem o token, o `tryCatch` que perde o 503 do log, o teste que copia a função ou que depende da internet — passando |
| `src/components/LaboratorioDoFluxoEmR.test.tsx` | lição da modalidade Dados em R impossível de vencer pela tela, saída e erro fora da ordem em que o R os escreveu, ou botão dos testes que não roda o `test_dir` |
| `src/labs/repositorioDoServidor.test.ts` | git add . das cinco mudanças chegando a vinte commits, README sem o comando que sobe o projeto, variável ou rota do código fora do README, ou o segredo entrando em commit pelo git add -f ou por outro arquivo |
| `src/labs/terminal.test.ts` | git add . levando o arquivo que o .gitignore esconde, git add pelo nome sem a recusa, ou arquivo já commitado deixando de ser acompanhado depois de ignorado |
| `src/labs/propostaDoServidor.test.ts` | proposta aprovada com a modalidade cuja vereda falta, com a planilha digitada como origem, ou programar antes da aprovação; desligar o servidor ou o vídeo valendo como falha provocada; reação explicada sem o log |
| `src/components/LaboratorioDoProjetoDeServidor.test.tsx` | linguagem oferecida sem a vereda dela concluída, escolha guardada de linguagem trancada abrindo o laboratório, ou versões no repositório de outra linguagem |
| `src/lib/veredas.test.ts` | "uma destas" exigindo as cinco, ou deixando de exigir a obrigatória; as cinco da CC-BE006 divergindo das que o laboratório oferece |
| `src/labs/pacotesDoR.test.ts` | pacote de R sem a pasta de onde vem quando não carrega da do 4.6, ou fecho do ggplot2 que arrasta o testthat |
| `src/labs/metasDaCcBe006Java.test.ts` | tarefa da API da CC-BE006 em Java que abre verde, que a referência não fecha, que o Javalin de verdade responderia diferente, ou caminho errado — corpo ligado ao registro, JSON quebrado sem tratador, memória no lugar do banco, chave no código, `catch` que não pega o 503 — passando |
| `src/components/LaboratorioDoProjetoEmJava.test.tsx` | lição da API da CC-BE006 em Java impossível de vencer pela tela, `mvn exec:java` que não deixa a API de pé até o Ctrl+C, `export` que não chega ao `System.getenv`, ou log da API que não aparece na pasta |
| `src/components/LaboratorioDoProjetoEmCsharp.test.tsx` | lição da API da CC-BE006 em C# impossível de vencer pela tela, `export` que não chega ao `dotnet run`, `dotnet run` sem `--project` na pasta da solução, ou log da API que não aparece na pasta |
| `src/components/LaboratorioDeServidorDoProjeto.test.tsx` | lição da API da CC-BE006 em Node impossível de vencer pela tela, `npm test` que não roda no terminal, ou log do servidor que não aparece na pasta |
| `src/labs/cSimulado.test.ts` | simulador de C escrevendo outra mensagem do gcc 13.3, outra saída, outro código de saída ou outro relatório do Valgrind 3.22 que os de verdade, ou um dos dois de verdade deixando de escrever o que o caso diz |
| `src/labs/cExecucao.test.ts` | linha escrita antes da queda que some no terminal, erro do Valgrind fora da ordem da saída, ou arquivo esquecido na linha do gcc dando erro de compilação em vez do ligador |
| `src/labs/metasDaCcSi001.test.ts` | tarefa da CC-SI001 que abre feita, que a referência pelo terminal não fecha, ou caminho errado — troca feita no main, laço que começa no 1, fgets sem tirar o Enter, malloc sem sizeof, vetor fixo grande, função escrita no main.c, free do vetor antes dos nomes, remover que esquece o primeiro — passando |
| `src/labs/referenciasDaCcSi001.test.ts` | modelo ou referência da CC-SI001 que o gcc e o Valgrind de verdade escrevem diferente do simulador, com alguma entrada que as tarefas usam |
| `src/components/LaboratorioDeC.test.tsx` | lição da CC-SI001 impossível de vencer pelos botões, executável que não aparece na pasta, ou ./clube rodando o código do editor em vez do compilado |
| `src/curriculum/exemplosDeC.test.ts` | exemplo de C da teoria cujo terminal não é o que a lição mostra, ou que o gcc e o Valgrind de verdade escrevem diferente |
| `src/labs/cppSimulado.test.ts` | simulador de C++ escrevendo outra mensagem do g++ 13.3, outra saída, outro código de saída ou outro relatório do Valgrind 3.22 que os de verdade, ou um dos dois de verdade deixando de escrever o que o caso diz |
| `src/labs/goSimulado.test.ts` | simulador de Go escrevendo outra mensagem do compilador, outra saída, outro pânico, outro impasse ou outro relatório de corrida que o Go 1.24.7 de verdade, ou o Go de verdade deixando de escrever o que o caso diz |
| `src/labs/goExecucao.test.ts` | quatro rotinas de trabalho igual sem ganho perto de 4×, esperas que não se sobrepõem, incremento sem mutex que nunca se perde, GOMAXPROCS=1 que não tira o ganho, ou laço sem fim que não para no limite |
| `src/labs/metasDaCcSi003.test.ts` | tarefa da CC-SI003 que abre feita, que a referência pelo terminal não fecha, ou caminho errado — o Atoi com o erro no _, a main que espera com time.Sleep, o placar para quatro unidades, a corrida "consertada" tirando as rotinas, o tempo escrito à mão ou copiado do comentário — passando |
| `src/labs/referenciasDaCcSi003.test.ts` | modelo ou referência da CC-SI003 que o Go 1.24.7 de verdade escreve diferente do simulador, com alguma entrada ou dados.go que as tarefas usam |
| `src/components/LaboratorioDeGo.test.tsx` | lição da CC-SI003 impossível de vencer pelos botões, go.mod ou binário que não aparecem na pasta, ou ./clube rodando o código do editor em vez do compilado; projeto sem perguntar a modalidade ou sem lembrá-la, servidor que volta para o prompt, Ctrl+C sem o "signal: interrupt" do go run, ou pedido que chega depois do Ctrl+C |
| `src/labs/goServidor.test.ts` | servidor do simulador de Go respondendo outro código, outra ordem de cabeçalhos, outro corpo, outra mensagem de JSON ou outro terminal que o `net/http` do Go 1.24.7, ou padrão de rota que o Go recusa registrado sem pânico |
| `src/labs/projetoDaCcSi003.test.ts` | tarefa do projeto da CC-SI003 que abre feita, que a referência pelo terminal e pelo cliente de testes não fecha, que o Go 1.24.7 de verdade responderia diferente, ou caminho errado — lista escrita à mão, arquivo fora da opção, resumo alfabético, panic no arquivo que falta, linha com defeito que derruba as outras, lista que sai null, http.Error sem return, porta errada, vagas que não acabam, README sem uma opção ou rota do código — passando |
| `src/curriculum/exemplosDeGo.test.ts` | exemplo de Go da teoria cujo terminal não é o que a lição mostra, ou que o Go 1.24.7 de verdade escreve ou responde diferente |
| `src/labs/rustSimulado.test.ts` | simulador de Rust escrevendo outra mensagem do rustc 1.97.0, outra saída, outro pânico ou outro código de saída que o cargo de verdade, ou o cargo de verdade deixando de escrever o que o caso diz |
| `src/labs/terminalDoRust.test.ts` | cargo que recompila sem mudança, que não recompila depois de uma falha, ou `cargo init` que sobrescreve o `src/main.rs` |
| `src/labs/metasDaCcSi004.test.ts` | tarefa da CC-SI004 que abre feita, que a referência pelo terminal não fecha, ou caminho errado — o valor usado depois de movido, o unwrap que cai, o mural escrito à mão, o clone que cala o verificador, a lista sem Box — passando |
| `src/labs/referenciasDaCcSi004.test.ts` | modelo ou referência da CC-SI004 que o rustc de verdade compila ou roda diferente do simulador, com alguma entrada que as tarefas usam |
| `src/components/LaboratorioDeRust.test.tsx` | lição da CC-SI004 impossível de vencer pelos botões, lição sem `Cargo.toml`, ou executável rodando o código do editor em vez do compilado |
| `src/curriculum/exemplosDeRust.test.ts` | exemplo de Rust da teoria cujo terminal não é o que a lição mostra, segunda execução que recompila, ou que o cargo de verdade escreve diferente |
| `src/labs/rustValgrind.test.ts` | heap do simulador de Rust contando outros blocos, outros bytes ou outro pico que o Valgrind 3.22 sobre o cargo 1.97, ou bloco perdido com outros quadros do programa |
| `src/labs/cppMedicao.test.ts` | busca do campori em C++ que o memcheck ou o DHAT do simulador escrevem diferente do Valgrind de verdade, ou cujo relógio sai da ordem de grandeza do g++ -O0 e do -O2 |
| `src/labs/terminalDoCpp.test.ts` | programa de C++ que não recebe os argumentos nem abre o arquivo da pasta, `-O2` que não marca o executável, ou `--tool=dhat` sem o pico |
| `src/labs/cppSimulado.test.ts` | conta de 64 bits que passa de 2^53 respondendo um número em vez de parar com `[simulador]` |
| `src/labs/goExecucao.test.ts` | conta ou deslocamento de 64 bits que passa de 2^53 respondendo um número, ou o menor int64 recusado |
| `src/labs/goHeap.test.ts` | fatia que cresce com outra capacidade que o Go, pedaço do Split que não segura a linha, mapa ou busca do campori com outro `HeapAlloc` ou outro tempo que o Go 1.24.7, ou campo do `MemStats` que o simulador não calcula lido como zero |
| `src/labs/metasDaCcSi005.test.ts` | tarefa da CC-SI005 que o programa de partida já fecha, que a referência não fecha, ou armadilha que não acontece — a lista que não demora mais com mais fichas, a linguagem que não tem passo a passo |
| `src/labs/referenciasDaCcSi005.test.ts` | etapa da busca da CC-SI005 que o g++ e o Valgrind, o Go ou o cargo de verdade escrevem diferente do simulador, em algum cenário da conferência |
| `src/labs/medicaoDoSistema.test.ts` | tempo do executável de depuração valendo, tempo medido debaixo do Valgrind ou com o tracemalloc, ou número na tabela que nenhuma execução deu |
| `src/components/LaboratorioDoProjetoDeSistema.test.tsx` | linguagem da CC-SI005 liberada sem a vereda dela, conferência que não envelhece quando o código muda, `python` do terminal que não chega ao CPython, ou as versões, a proposta e a apresentação que não abrem ou não se concluem pela tela |
| `src/labs/propostaDoSistema.test.ts` | proposta da CC-SI005 aprovada com a linguagem cuja vereda falta, com "a linguagem que eu sei" como justificativa, ou programar antes da aprovação; apresentação com a tabela pronta no lugar da medição, comandos sem o otimizado ou com arquivos diferentes, ou o número sem o porquê |
| `src/labs/repositorioDoSistema.test.ts` | git add . das cinco mudanças chegando a vinte commits, README que compila a versão de depuração, esquece uma opção do código ou diz "nenhuma" limitação, executável num commit, ou MEDICAO.md da história com números que o simulador e o Python não dão |
| `src/labs/metasDaCcSi002.test.ts` | tarefa da CC-SI002 que abre feita, que a referência pelo terminal não fecha, ou atalho do C — troca por ponteiro, campos abertos, vetor de tamanho chutado, modelo ao lado das cópias, delete antes do return, tempo escrito à mão — passando |
| `src/labs/referenciasDaCcSi002.test.ts` | modelo ou referência da CC-SI002 que o g++ e o Valgrind de verdade escrevem diferente do simulador, com alguma entrada que as tarefas usam |
| `src/components/LaboratorioDeCpp.test.tsx` | lição da CC-SI002 impossível de vencer pelos botões, ou tarefa pesada que não espera a pessoa parar de digitar |
| `src/curriculum/exemplosDeCpp.test.ts` | exemplo de C++ da teoria cujo terminal não é o que a lição mostra, ou que o g++ e o Valgrind de verdade escrevem diferente |
| `src/labs/bashSimulado.test.ts` | simulador de bash escrevendo outra saída, outro erro, outro código ou outro disco que o bash 5.2.21, o coreutils 9.4, o grep 3.11 e o sed 4.9 de verdade, ou eles deixando de escrever o que o caso diz |
| `src/labs/bashCron.test.ts` | crontab que aceita o que o do Ubuntu recusa ou com outro número de linha, linha que roda fora da hora, `%` que não corta o comando, ou cron que acha o script sem caminho |
| `src/labs/bashTerminal.test.ts` | terminal interativo com o número de linha do `-c`, que esquece o `cd` de uma linha para a outra, ou laço sem fim que trava em vez de ser interrompido |
| `src/labs/metasDaCcIe001.test.ts` | tarefa da CC-IE001 que abre feita, que a referência pelo terminal não fecha, ou caminho errado — a contagem escrita à mão, o cabeçalho contado, o `>` que apaga o relatório, o script sem o caso de nenhum arquivo, o `chmod 777`, o cron com o script sem caminho, o backup que copia para dentro da cópia ou que não apaga as velhas — passando |
| `src/components/LaboratorioDeBash.test.tsx` | lição da CC-IE001 impossível de vencer pelo terminal, editor que tira o x do script ao salvar, ou relógio que aparece fora das lições de agendar |
| `src/curriculum/exemplosDeBash.test.ts` | exemplo de Bash da teoria cujo terminal não é o que a lição mostra, ou que o bash 5.2.21 de verdade escreve diferente |
| `src/labs/dockerSimulado.test.ts` | simulador de Docker escrevendo outra saída, outro erro ou outro código que o Docker 29.9.3 de verdade numa linha dos casos, ou o Docker de verdade deixando de escrever o que o caso guarda |
| `src/labs/dockerSimulado.test.ts` | servidor rodado sem `-d` que devolve o prompt, `sleep` que acorda fora da hora, ou normalização que muda o que já normalizou, ou que mantém o "Healthy" que corre com a saída de outro contêiner na mesma espera |
| `src/labs/dockerSimulado.test.ts` | `docker compose` escrevendo outra saída que o Compose 5.7.1, YAML recusado com outra mensagem que a do go-yaml, `compose up` sem `-d` que devolve o prompt, ou Ctrl+C que não para os contêineres |
| `src/labs/dockerSimulado.test.ts` | almoxarifado na web respondendo, logando ou guardando diferente do http.server, do psycopg 3.2.3 e do Postgres 16 de verdade; aplicativo que acha o banco antes de ele aceitar conexão; senha errada sem o FATAL no log do banco; servidor do 127.0.0.1 alcançado de fora |
| `src/labs/metasDaCcIe002.test.ts` | tarefa da CC-IE002 que abre feita, que a referência pelo terminal não fecha, ou caminho errado — o Dockerfile apagado depois do build, o COPY antes do pip, o volume na pasta errada, o JSON no compose.yaml, o aplicativo que chega antes do banco, a senha no compose, o fluxo que só constrói, o README sem o volume, o Dockerfile nunca enviado — passando |
| `src/labs/gitNoBash.test.ts` | git do terminal escrevendo outro status, outro log ou outro hash que o git 2.43 do Ubuntu 24.04 |
| `src/components/LaboratorioDeDocker.test.tsx` | lição da CC-IE002 impossível de vencer pelo terminal, push que não aparece na guia GitHub, ou editor que salva calado numa pasta que não existe |
| `src/curriculum/exemplosDeDocker.test.ts` | exemplo de Docker da teoria cujo terminal não é o que a lição mostra, ou que o Docker 29.9.3 de verdade escreve diferente |
| `src/labs/sshSimulado.test.ts` | chave privada aberta usada assim mesmo, host reconstruído aceito sem o `ssh-keygen -R`, ou pergunta que mexe em alguma coisa antes de ser respondida |
| `src/labs/sshDeVerdade.test.ts` | ssh, scp, ssh-keygen ou ssh-keyscan escrevendo diferente do OpenSSH 9.6 do Ubuntu 24.04 |
| `src/labs/caddySimulado.test.ts` | certificado pedido de novo com o volume em /data, sexto certificado da semana emitido, porta 80 que serve em vez de redirecionar, ou porta do 127.0.0.1 alcançada de fora |
| `src/labs/caddyDeVerdade.test.ts` | Caddy simulado escrevendo outra sequência de log, outro redirecionamento ou outra resposta que o Caddy 2.10.2 com o Pebble, curl escrevendo diferente do 8.5.0, ou aviso da porta 80 que corre com o pedido do certificado reprovando a comparação |
| `src/labs/esteiraDeDeploy.test.ts` | segredo que aparece no log, chave sem chmod aceita pelo ssh, runner sem known_hosts que entra assim mesmo, trabalho do `needs:` que roda depois de o outro falhar, ou contexto escrito errado virando texto vazio |
| `src/labs/postgresSimulado.test.ts` | SERIAL que reaproveita o número da linha recusada, texto aceito em coluna de número, transação que segue depois do erro, ou o que ficou sem commit valendo para a próxima conexão |
| `src/labs/mundoDaImplantacao.test.ts` | chave privada aceita no painel do provedor, `.env` de casa indo para o GitHub, ou o caminho do servidor de ponta a ponta que deixa de responder de fora |
| `src/labs/metasDaCcIe003.test.ts` | tarefa da CC-IE003 que abre feita, que a referência não fecha, ou caminho errado — o `.env` de casa copiado com `scp`, a pasta copiada sem o git, a senha trocada só no `.env`, o `down -v`, o main limpo com a senha no histórico, o Caddy sem registro, o `%` no crontab, a cópia que só existe no servidor, o domínio que ainda aponta para o servidor destruído, a esteira sem a chave de volta — passando |
| `src/components/LaboratorioDeImplantacao.test.tsx` | lição da CC-IE003 impossível de vencer pela tela, pergunta do ssh que não se responde na linha de baixo, chave privada colada sem a recusa, relógio que não anda até a madrugada, ou histórico do terminal que volta no exercício de recuperação |
| `src/labs/propostaDaImplantacao.test.ts` | plano aprovado com uma decisão que custa caro, implantar antes da aprovação, parar os contêineres ou o servidor reserva valendo por derrubar, ou restauração com a cópia antes de o banco subir |
| `src/components/CadernoDaImplantacao.test.tsx` | plano ou apresentação da CC-IE003 impossíveis de vencer pela tela, ou plano devolvido sem o custo da decisão errada |
| `src/labs/nucleoDoR.test.ts` | console do R que não leva o prompt da linha, aviso ou erro fora da ordem do R, Source que imprime o valor solto, gráfico repetido a cada comando, abline que abre outro gráfico, ou comando sem fim que trava o console |
| `src/labs/tarDoR.test.ts` | pacote do ggplot2 desempacotado sem o DESCRIPTION ou o NAMESPACE, ou nome longo do tar cortado |
| `src/labs/pacotesDoR.test.ts` | pacote de R da lista sem MD5, com licença que a AGPL não aceita, ou fecho que segue o que vem com o R |
| `src/labs/metasDaCcBe005.test.ts` | tarefa da CC-BE005 que abre feita, que a referência não fecha no R de verdade, ou caminho errado — `mode()` pela moda, histograma sem log, junção sem o ano, sorteio sem semente, regressão sem log, média no lugar da mediana, dados do IBGE ou com vírgula valendo por dados próprios — passando |
| `src/labs/rstudio.test.ts` | Ctrl+Enter que manda só a linha de um ggplot em várias, ou que não desce; CSV da Nova tabela com linhas vazias no fim, ou nome de arquivo com acento |
| `src/components/LaboratorioDeR.test.tsx` | lição da CC-BE005 impossível de vencer pelas teclas do RStudio, gráfico que não vai para o Plots, Upload que troca um arquivo da lição, ou pacote que não baixa deixando o console ocupado |
| `src/labs/temaClaroDoEditor.test.ts` | código em programa claro com as cores do tema escuro, que somem no fundo branco |
| `src/curriculum/exemplosDeR.test.ts` | exemplo de R da teoria cujo console não é o que o R mostra, ou número citado na prosa que a conta em R não devolve |
| `src/labs/metasDaAp042.test.ts` | tarefa do laboratório de formatação que nasce verde, ou que ninguém consegue vencer |
| `src/labs/FormatacaoTextoLab.test.tsx` | margem fora da guia Layout, ou tarefa da AP042 que não fecha pelos gestos do Word |
| `src/labs/InsercaoTextoLab.test.tsx` | guia contextual da tabela que fica sem tabela, ou cabeçalho fechado que se escreve |
| `src/labs/edicao.test.ts` | comando de parágrafo que pega o vizinho na posição zero de um clique triplo |
| `src/labs/teclasDaPlanilha.test.ts` | F4 que liga e desliga em vez de girar, ou que mexe em nome de função |
| `src/labs/planilha.test.ts` | SUBTOTAL que soma a linha escondida, ou a SOMA que deixa de somá-la |
| `src/labs/planilhaDoAcampamento.test.ts` | barra de status que conta o escondido, ou SUBTOTAL de meia coluna fechando a tarefa |
| `src/labs/PlanilhaAvancadaLab.test.tsx` | AP044 fora da grade do Excel, ou Design do Gráfico que fica sem gráfico escolhido |
| `src/labs/powerpoint.test.tsx` | corpo do slide escrito fora do slide, ou Enter cuja linha some debaixo do cursor |
| `src/labs/nuvem.test.tsx` | lista fora da ordem da nuvem, ou menu que não abre onde se clicou |
| `src/labs/nuvem.test.tsx` | seta que não muda a escolhida nem leva o foco, ou Delete que age onde não há lixeira |
| `src/labs/InsercaoTextoLab.test.tsx` | Tab que sai da tabela, última célula que não abre linha, ou botão direito sem o menu do Word |
| `src/labs/edicao.test.ts` | Ctrl+] que pula pela escada de tamanhos, ou que deixa formatação direta ao voltar ao estilo |
| `src/labs/gradeDoExcel.test.tsx` | Ctrl+X que esvazia a origem antes de colar, ou cópia sem a borda tracejada que o Esc tira |
| `src/labs/gradeDoExcel.test.tsx` | planilha sem o menu do botão direito, ou sem a lista de funções que o Tab completa |
| `src/labs/planilha.test.ts` | colar uma cópia sem transpor a referência relativa, ou mover transpondo |
| `src/labs/ajudaDeFormulas.test.ts` | função sugerida na lista que o motor responde com `#NOME?`, ou referência abrindo a lista |
| `src/labs/gradeDoExcel.test.tsx` | lista de funções que oferece o PROCV antes do PROCX, ou função antiga sem dizer qual a substitui, na lista ou na dica de sintaxe |
| `src/labs/powerpoint.test.tsx` | tira de miniaturas que só se clica, ou Tab no corpo do slide que não rebaixa o tópico |
| `src/components/ui/ListaOrdenavel.test.tsx` | lista de ordenar que volta ao arrastar nativo do HTML, que o Firefox e o celular não começam, ou dedo no texto que arrasta em vez de rolar |
| `src/labs/toqueLongo.test.ts` | toque longo que não vira botão direito, que abre menu no texto editável, ou cujo clique de soltar cai no menu |
| `src/labs/toqueLongo.test.ts` | contextmenu do próprio navegador sobre texto editável chegando à folha, que impede o sistema de selecionar |
| `src/components/LaboratorioEmTelaCheia.test.tsx` | moldura que deixa de instalar o toque longo, e com ela todo menu de contexto no celular |
| `src/labs/camadas.test.ts` | menu de contexto de programa imitado abaixo da bolha de tarefas |
| `src/labs/selecao.test.ts` | seta da lista que não anda, ou Shift+seta medido da âncora em vez da ponta |
| `src/components/LaboratorioDeExplorador.test.tsx` | Explorador que não anda pelas setas, não abre no Enter ou não volta no Backspace |
| `src/labs/planilha.test.ts` | dois cliques na alça que pulam o buraco da vizinha, ou preenchem sem vizinha nenhuma |
| `src/labs/PlanilhaLab.test.tsx` | Ctrl+− que exclui sem a linha inteira escolhida, ou que não exclui com ela |
| `src/labs/powerpoint.test.tsx` | miniatura que não se arrasta, ou que se arrasta na tira que só navega |
| `src/components/LaboratorioDaRevisao.test.tsx` | Ctrl+U que não abre o Localizar e Substituir |
| `src/labs/leitorDePdf.test.tsx` | Ctrl+F que deixa a busca do navegador abrir em cima do leitor |
| `src/labs/editorDeDesign.test.tsx` | Ctrl+X que não recorta, ou colar do recortado que o devolve deslocado |
| `src/components/LaboratorioDeFoto.test.tsx` | atalho escrito no menu do editor de foto que o teclado não faz |
| `src/components/LaboratorioDaNuvem.test.tsx` | Ctrl+] do Word mudando a fonte no editor de navegador, onde é o recuo |
| `src/labs/nuvem.test.tsx` | seta que não anda quando cada linha mora numa caixa própria |
| `src/labs/edicao.test.ts` | texto arrastado que cai algumas letras longe de onde se soltou, ou palavra arrastada que deixa dois espaços para trás |
| `src/labs/edicao.test.ts` | palavra recortada que deixa dois espaços, ou colada que gruda na vizinha |
| `src/labs/edicao.test.ts` | tecla apagada com o controle ligado virando uma marca por letra, ou fusão que some com trecho comentado |
| `src/labs/edicao.test.ts` | Enter ou Backspace no começo do parágrafo sem marca, ou Rejeitar Todas que deixa uma quebra de pé |
| `src/labs/edicao.test.ts` | sugestão alheia apagada que volta como texto comum ao rejeitar a exclusão |
| `src/labs/edicao.test.ts` | formatação com o controle ligado que entra sem marca, ou rejeição que não devolve a aparência exata de antes |
| `src/labs/edicao.test.ts` | pedaço com duas marcas em que Próxima fica preso, ou a formatação da própria inserção ganhando marca |
| `src/components/LaboratorioDaRevisao.test.tsx` | negrito com o controle ligado sem balão na margem, ou que Rejeitar não tira |
| `src/labs/edicao.test.ts` | pincel que copia só a formatação direta, ou que deixa "negrito: falso" pintando a cara do Normal |
| `src/components/LaboratorioDaRevisao.test.tsx` | Pincel que não pinta ao soltar o mouse, que não solta depois de um uso, ou preso que o Esc não larga |
| `src/components/LaboratorioDaRevisao.test.tsx` | barra de status do Word sem a contagem de palavras, ou sem o "de" da seleção |
| `src/components/LaboratorioDeExplorador.test.tsx` | Explorador em que Ctrl+Z não desfaz renomear ou excluir, ou que ressuscita o que saiu da Lixeira |
| `src/labs/FormatacaoTextoLab.test.tsx` | arrastar a seleção que não move, que move sem desfazer num passo, ou que copia sem o Ctrl |
| `src/labs/powerpoint.test.tsx` | caixa à mão que não se escolhe, não se arrasta, não alarga pelas alças ou não sai pelo Delete |
| `src/labs/desfazerDaApresentacao.test.tsx` | Ctrl+Z que apaga o PDF exportado, que desfaz letra por letra, ou que rouba o desfazer do campo de texto |
| `src/components/LaboratorioDeApresentacao.test.tsx` | caixa arrastada até alinhar fechando a tarefa do layout, ou caixa apagada que o Ctrl+Z não devolve |
| `src/labs/datas.test.ts` | data com número diferente do Excel, dia inexistente virando data, DIAS ou DATADIF com a ordem trocada, ou idade contando o aniversário antes de ele chegar |
| `src/labs/planilha.test.ts` | formato de data deduzido ao mostrar, que desfaz o Geral escolhido, ou diferença de datas mostrada como data |
| `src/labs/planilha.test.ts` | alça que copia a mesma data em vez de andar os dias, ou datas ordenadas pela letra |
| `src/labs/gradeDoExcel.test.tsx` | planilha em que a data digitada não se completa, o Ctrl+; não escreve hoje, ou os atalhos de formato não chegam |
| `src/labs/gradeDoExcel.test.tsx` | planilha sem o botão Quebrar Texto, ou em que o Alt+Enter confirma em vez de quebrar a linha |
| `src/labs/ortografia.test.ts` | documento de laboratório que chega com palavra sublinhada, ou sigla, número e endereço sublinhados |
| `src/labs/ortografia.test.ts` | texto riscado ou campo conferido como palavra, ou palavra do clube que o dicionário já conhece |
| `src/lib/dicionarioPessoal.test.ts` | palavra acrescentada que some ao recarregar, ouvinte que não fica sabendo, ou palavra que o banco recusaria aceita no aparelho |
| `src/lib/dicionarioPessoal.test.ts` | palavra tirada noutro aparelho que ressuscita, palavra sem conta entrando na conta de quem entra, ou a de uma conta aparecendo para a seguinte |
| `src/labs/powerpoint.test.tsx` | corpo do slide com o corretor do navegador, sugestão que não volta ao modelo, ou palavra acrescentada noutra tela que continua vermelha |
| `src/components/ui/CampoComOrtografia.test.tsx` | campo de texto corrido com o corretor do navegador, sugestão que não volta pelo `onChange`, ou mudança de fora que não reescreve |
| `src/components/ui/CampoComOrtografia.test.tsx` | campo de uma linha que aceita quebra pelo Enter, pelo teclado do celular ou pelo colar |
| `src/labs/powerpoint.test.tsx` | título do slide com o corretor do navegador, fora de um `<span>`, ou que aceita uma segunda linha |
| `src/components/MeuDicionario.test.tsx` | lista do dicionário com cópia própria, que não acompanha o corretor, ou que aceita o que o banco recusaria |
| `src/labs/InsercaoTextoLab.test.tsx` | sugestão do botão direito que não troca a palavra inteira, que o Ctrl+Z não desfaz, ou Ignorar Tudo que vale só para um parágrafo |
| `src/labs/planilha.test.ts` | quebra de texto que deixa a faixa meio a meio, ou que grava `false` em vez de devolver a célula ao que era |
| `src/curriculum/laboratoriosPrevistos.test.ts` | trilha ou vereda anunciada sem laboratórios previstos, ou aberta com outro número; tipo de laboratório em duas trilhas |
| `src/lib/curiosidades.test.ts` | curiosidade sem regra que a alcance, curiosidade de graça, ou semana do calendário e virada de turno fora de Brasília |
| `src/lib/xp.test.ts` | lição refeita rendendo XP de novo, trilhas abaixo de 75% do XP total, ou a conta do `leaderboard` divergindo da do painel |
| `src/lib/escadasAteOFim.test.ts` | degrau "tudo" alcançável com trilha ou vereda ainda anunciada, ou topo aposentado da edição antiga voltando ao código ou ao banco |
| `src/lib/registroDeCuriosidades.test.ts` | curiosidade gravada a cada gesto, gravada sem conta, ou evento de curiosidade no mural, na ofensiva ou no XP |
| `src/lib/registroDeCuriosidades.test.ts` | atalho ou menu que o programa não atendeu contando como curiosidade |
| `src/labs/segredosDoCodigo.test.ts` | segredo achado em comentário ou texto, ou HEAD destacado que aceita commit e não volta pelo ramo |
| `src/labs/textoDeEnchimento.test.ts` | `=rand()` sem o padrão de cinco por três, sem teto, ou aceito no meio de uma frase |
| `src/components/LaboratorioDeExplorador.test.tsx` | arquivo oculto na lista antes do menu Exibir, ou o convite antigo da Lixeira fechando a tarefa de esvaziar |
| `src/lib/faixa/empacotarFaixa.test.ts` | peça da Faixa tocando outra, insígnia da estante sem lugar na Faixa, ou desenho que muda de uma vez para outra |
| `src/lib/faixa/empacotarFaixa.test.ts` | zonas fora da ordem Trilhas, Escadas, Curiosidades e Veredas |
| `src/lib/faixa/estadoDaFaixa.test.ts` | peça acesa sem a insígnia, ou Token.Web() revogado aparecendo como se valesse |
| `src/components/faixa/Faixa.test.tsx` | mais de uma peça na ordem do Tab, seta que não leva o foco à peça seguinte, lugar vazio que não abre, segredo mostrando a forma da peça, ou impressão que deixa a página em branco depois |
| `src/lib/formaDoPin.test.ts` | arte de pin com nome que não é código de curiosidade, segredo sem arte, arte maior que a tela regular sem o tamanho declarado, ou declarado diferente do arquivo, ou menor que o pin-padrão, ou pin com destaque que ninguém decidiu |
| `src/lib/faixa/empacotarFaixa.test.ts` | pin de curiosidade encostando no vizinho do mesmo cacho |
| `src/lib/faixa/lugarVazio.test.ts` | lugar vazio sem dizer como se conquista, segredo vazio que entrega o nome, ou Mestrado que não lista o que falta |
| `src/lib/faixa/lugarVazio.test.ts` | lugar vazio que não leva à próxima lição, que oferece lição atrás de uma tranca, que inventa número sem progresso, ou janela de calendário errada |
| `src/lib/curiosidades.test.ts` | contagem do "quanto falta" divergindo da regra que concede a curiosidade |
| `src/lib/mestrados.test.ts` | lista ou mínimo do ME006 diferente entre o aplicativo e a Edge Function que emite o certificado |
| `src/lib/logActivity.test.ts` | laboratório de trilha concluído que não avalia as insígnias depois de gravar o evento, ou avaliação concorrente que derruba o lote inteiro no UNIQUE |
| `src/lib/logActivity.test.ts` | tabela de lição para insígnia ou lista de eventos da `20261115190000` divergindo do código |
| `src/lib/faixa/exportarFaixa.test.ts` | Faixa exportada com peça partida na dobra, patch separado dos satélites, arte que não foi embutida, ou SVG que o XML recusa |
| `src/lib/mestrados.test.ts` | lista ou mínimo de um Mestrado diferente entre o aplicativo e a migration que o concedeu a quem já o tinha alcançado |
| `ci.yml` | `.env` rastreado pelo git |
| `supabase.yml` | `src/types/database.ts` divergente do schema; função no repo que o workflow não publica; `Confirm email` religado no painel |
| `supabase.yml` | token posto e recusado pela Management API, que saía como "Unauthorized" do CLI e parecia projeto apagado |

No `supabase.yml`, a checagem dos tipos e a do `Confirm email` rodam **depois**
dos deploys, de propósito: deixam a execução vermelha sem segurar o que já
estava pronto para subir. As duas foram parar ali por terem feito o contrário
uma vez.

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
