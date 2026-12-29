# As travas

Cada teste que guarda uma decisão, e o que ele reprova.

Este arquivo saiu do CLAUDE.md, que chegou a 748 KB e era lido inteiro em toda
sessão. As regras que valem para a plataforma inteira continuam lá; aqui fica
o porquê das decisões deste assunto, com as mesmas palavras de quando foram
tomadas. Decisão nova deste assunto entra aqui.

Quase todas nasceram de um erro que já aconteceu. Se uma delas reprovar, ela
está fazendo o trabalho dela: leia a mensagem antes de contorná-la.

| Onde | O que reprova |
| --- | --- |
| `supabase/migrations/migrations.test.ts` | migration que não fecha um bloco que abre; timestamp repetido |
| `supabase/migrations/migrations.test.ts` | `ON CONFLICT` citando coluna sem restrição UNIQUE, que derruba o arquivo inteiro |
| `supabase/migrations/regrasDeAcesso.test.ts` | regra de acesso nova com `auth.uid()` ou `is_admin()` solto, refeito a cada linha, ou `for all`, que junta a leitura à escrita |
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
| `src/lib/recomendacoes.test.ts` | trilha aberta que não aconselha vereda nenhuma ou que aconselha só veredas de entrada, vereda com origem numa trilha que essa trilha não recomenda, recomendada listada antes da vereda que a destranca, ou essencial sem o `porque` que a tela trancada mostra |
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
| `src/lib/viewportDoIphone.test.ts` | zoom ao focar voltando no iPhone, o limite da viewport escrito no `index.html` (que tira a pinça do Android), ou ajustado depois de a primeira tela montar |
| `src/lib/descricaoDaPlataforma.test.ts` | descrição do `index.html` e do `manifest.json` divergindo, ou citando código de trilha ou de vereda, que envelhece na próxima que abrir |
| `src/components/painelDoLaboratorio.test.ts` | botão que o laboratório entrega à moldura e não se lê no painel branco, ou classe de botão que não existe |
| `src/components/ui/PainelDeTokens.test.tsx` | uma das duas telas montando a própria lista de Token.Web(), ou o revogado contando como conquista |
| `src/components/ui/ExplicacaoDaInsignia.test.tsx` | cartão de explicação desenhado dentro de quem o chamou, onde o `backdrop-filter` prende o `fixed` |
| `src/lib/relatorioEmPdf.test.ts` | conquista sem data dizendo-se a primeira, ou sumário reservando menos folhas do que tem entradas |
| `src/lib/continuar.test.ts` | trilha terminada na fila, próxima lição que pula a que faltou, ou a mais antiga no topo |
| `src/lib/continuar.test.ts` | o "Continuar" e a linha das placas da tela da trilha apontando para outra lição que não a do cartão do painel, ou chegando à avaliação final antes de sobrar só ela |
| `src/lib/continuar.test.ts` | grupo parado sem o próximo passo, próximo passo trancado, grupo de trilha e de vereda de mesmo nome contados como um, o rótulo Fina Arte mudando a família e o código do Mestrado, ou divergindo do nome do Mestrado |
| `src/components/inicio/DestaqueDoInicio.test.tsx` | botão do passo, cartão pequeno ou emblema de começar levando a outro lugar que não a próxima lição, "Continue de onde parou" para quem nunca começou, ou o emblema de começar sem dizer em voz alta o que abre |
| `src/lib/mapaDoInicio.test.ts` | estado do mapa decidido na ordem errada (trancada atrás de em andamento), vereda posta na coluna da exigência mais rasa, linha da árvore apontando para trás, grupo de vereda que não se monta, pré-requisito de trilha fora da família da fileira, ou exigência em ciclo travando o mapa |
| `src/lib/faixa/ultimasDaFaixa.test.ts` | quadro da Faixa mostrando a peça mais antiga no lugar da mais nova, insígnia com duas peças, insígnia sem peça ocupando lugar, ou conquista sem data passando à frente das datadas |
| `src/lib/faixa/panoDaEntrada.test.ts` | pano da tela de entrar sem alguma peça da Faixa ou com peça repetida, coluna que não caiba dois patches um embaixo do outro, material amontoado num trecho da fila, ou volta que emende sem cobrir a tela |
| `src/lib/faixa/miniaturas.test.ts` | arte da Faixa numa pasta que o build das miniaturas não olha, miniatura menor que o dobro da peça no pano, miniatura que não se refaz quando a arte ou a altura mudam, ou miniatura que continua servida depois de a arte sair |
| `src/pages/LoginPage.test.tsx` | pano da tela de entrar lido em voz alta, com peça que recebe foco, desenhado dentro da página e não no body, servido a quem pediu para economizar dados, ou sem o lugar dele reservado no celular desde o primeiro quadro |
| `src/lib/ofensiva.test.ts` | semana da ofensiva começando fora do domingo, dia de outra semana aceso nela, dia que ainda não chegou desenhado como passado, ou o dia lido em voz alta sem dizer se houve estudo |
| `src/pages/DashboardPage.test.tsx` | painel desenhado com alguma consulta ainda no ar, trilha aberta que some do mapa, trilha com pré-requisito por cumprir aparecendo aberta, "Você está aqui" em outra que não a do passo de cima, ou as abas das veredas sem dizer qual está aberta |
| `src/hooks/useMinhasPosicoes.test.tsx` | posição no ranking dizendo "pronto" com a resposta da pergunta anterior |
| `src/lib/vizinhosNoRanking.test.ts` | posição no ranking contada da lista cortada em vez da inteira, vizinho inventado acima de quem está em primeiro, empate que manda ganhar XP, ou o que falta dito em menos lições do que é preciso |
| `src/pages/LeaderboardPage.test.tsx` | ranking que diz "fora do ranking" a quem só não pontuou na semana, que esconde de quem desligou que está fora, que lê o pódio fora da ordem, que pinta a subida além de quem lê, ou que mostra o anônimo como foto que falhou |
| `src/pages/VeredaPage.test.tsx` | `?licao=` ignorado, que manda o "Continuar" para a lista, ou deixado no endereço depois de sair |
| `src/pages/VeredaPage.test.tsx` | lição da vereda que abre ou fecha sem voltar ao topo, ou lista desenhada antes de o percurso chegar |
| `src/components/AoTopoAoNavegar.test.tsx` | tela que abre na rolagem da anterior, com o título acima da dobra |
| `src/components/AoTopoAoNavegar.test.tsx` | troca de página que desliza, ou que vai ao topo quando só a busca muda |
| `src/components/AoTopoAoNavegar.test.tsx` | ir ao topo escrito numa página em vez do `App`, que conserta uma e deixa doze |
| `src/lib/vocabulario.test.ts` | trilha ou vereda chamada de "percurso" em texto que chega à tela |
| `src/lib/vocabulario.test.ts` | insígnia chamada de "badge" ou ofensiva de "streak" no texto de JSX |
| `src/lib/licenca.test.ts` | README, LICENSE, package.json ou rodapé dizendo uma licença diferente da AGPL-3.0-only |
| `src/lib/atividade.test.ts` | evento de vereda que cai no mural com o nome cru do `event_type` |
| `src/lib/veredas.test.ts` | lição de vereda que não soma em escada nenhuma, ou módulo vazio contando como fechado |
| `src/lib/veredas.test.ts` | campo novo da conta das veredas que o resumo não soma, e que conta zero calado |
| `src/lib/formaDaArte.test.ts` | emblema de trilha quadrado ou de vereda deitado, que troca no painel o tipo do percurso |
| `src/lib/formaDaInsignia.test.ts` | glifo maior que o círculo inscrito do triângulo, que vaza só no Amigo e no Companheiro |
| `src/lib/formaDaInsignia.test.ts` | classe cujo glifo não se lê sobre a própria cor, ou ícone sem raio de tinta medido |
| `src/lib/insignias.test.ts` | ícone ou classe do catálogo divergindo do que a migration semeia |
| `src/lib/insignias.test.ts` | classe de insígnia de vereda ou de trilha divergindo da que a estante desenha |
| `src/lib/insignias.test.ts` | insígnia de laboratório cujo laboratório nenhuma lição aberta usa, que fica na estante sem ninguém poder ganhá-la |
| `src/pacoteDeEntrada.test.ts` | tela de laboratório, motor de linguagem, meta de laboratório ou o pano da tela de entrar que volte para o pacote que toda tela baixa antes de desenhar |
| `src/curriculum/tarefasDosProjetos.test.ts` | lista de tarefas escrita no currículo das veredas de projeto divergindo do que as metas dão |
| `src/hooks/escritaDepoisDoDesmonte.test.ts` | efeito que escreve estado depois de esperar sem saber se a tela ainda está lá |
| `src/hooks/escritaDepoisDoDesmonte.test.ts` | `setTimeout` que escreve estado fora de um efeito, sem `useAgendar` para cancelá-lo quando a tela sai |
| `src/lib/ofensiva.test.ts` | evento de laboratório que ninguém classificou, e que por isso não faria a ofensiva andar |
| `src/lib/ofensiva.test.ts` | a lista de eventos do banco divergindo da do navegador, que daria duas ofensivas à mesma pessoa |
| `src/lib/rankingPrivado.test.ts` | ranking que devolve o nome inteiro ou a foto de quem escolheu outra forma, ou que volta a responder a quem não entrou |
| `src/lib/fonteDeCodigo.test.ts` | letra do código trocada por um recorte, tela de código com outra letra na frente, ou saída juntando sinais |
| `src/lib/fonteDaPlataforma.test.ts` | arquivo da Archivo trocado, licença que reserve o nome do recorte, programa imitado herdando a letra nova, título do programa imitado ou do relatório virando placa, e a marca em caixa alta dentro de um título |
| `src/lib/fundoDaPlataforma.test.ts` | vermelho de destaque ou âmbar de estado abaixo de AA sobre o pior pixel do cartão |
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
| `src/labs/pesquisasDasLicoes.test.ts` | pesquisa de qualquer trilha cujo recorte vem todo em cima, sem uma das três espécies de página, com o primeiro resultado da busca óbvia confiável, ou sem trecho confiável que desminta o mito; relatório sem etapa para uma pergunta do recorte, na tela ou no servidor |
| `src/labs/pesquisaDasLinguagens.test.ts` | pesquisa da AP052 que a solução de referência não fecha, ficha do blog valendo por desmentido, ou vídeo com nome e data tratado como fonte |
| `src/labs/umlDoClube.test.ts` | diagrama da AP049 que abre com tarefa feita, ator repetido dizendo "confere", desbravador ligado direto ao material, ou dica da multiplicidade que escreve o número |
| `src/labs/UmlDoClubeLab.test.tsx` | lição de UML da AP049 impossível de vencer pela paleta, pelo painel e pela ferramenta Ligar, ou linha puxada entre dois atores |
| `src/labs/sprintDoClube.test.ts` | sprint da AP049 que abre com tarefa feita, devolução não testada aceita em Feito, pedido novo posto na sprint que acabou, retrospectiva que procura culpado, ou fala do terceiro dia que entrega quem tirava o obstáculo |
| `src/labs/SprintDoClubeLab.test.tsx` | sprint impossível de vencer do backlog à retrospectiva, ou planning que muda depois de a sprint começar |
| `src/labs/EstudoDeCasoLab.test.tsx` | estudo de caso que abre sem a sprint guardada, ou que aceita o evento de outra lição como diário |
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
| `src/curriculum/laboratoriosDePython.test.ts` | placar da AP052 que guarda a última prova, que aceita except sem nome, ou que sem o continue dá ao Falcão os pontos da prova anterior |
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
| `src/labs/compiladorReact.test.ts` | declaração do React no worker divergindo da lista do compilador (arquivo ou pasta), pasta de declaração do roteador sem o `index.d.ts`, roteador sem tipo (`Link` sem `to` passando calado), erro de tipo segurando a página, ou linha do erro sem voltar ao `.tsx` |
| `src/labs/roteadorDoNavegador.test.ts` | arquivo de navegador do roteador que leve um React próprio, que não deixe na janela o que as lições usam, ou que não seja o da versão instalada |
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
| `src/components/questions/MatchingQuestion.test.tsx` | questão de ligar cujo menu repete a mesma resposta uma vez para cada par que leva a ela |
| `src/labs/toqueLongo.test.ts` | toque longo que não vira botão direito, que abre menu no texto editável, ou cujo clique de soltar cai no menu |
| `src/labs/toqueLongo.test.ts` | contextmenu do próprio navegador sobre texto editável chegando à folha, que impede o sistema de selecionar |
| `src/components/LaboratorioEmTelaCheia.test.tsx` | moldura que deixa de instalar o toque longo, e com ela todo menu de contexto no celular |
| `src/labs/camadas.test.ts` | menu de contexto de programa imitado abaixo da bolha de tarefas, e menu ou diálogo da suíte de criação atrás dela |
| `src/labs/selecao.test.ts` | seta da lista que não anda, ou Shift+seta medido da âncora em vez da ponta |
| `src/components/LaboratorioDeExplorador.test.tsx` | Explorador que não anda pelas setas, não abre no Enter ou não volta no Backspace |
| `src/labs/planilha.test.ts` | dois cliques na alça que pulam o buraco da vizinha, ou preenchem sem vizinha nenhuma |
| `src/labs/PlanilhaLab.test.tsx` | Ctrl+− que exclui sem a linha inteira escolhida, ou que não exclui com ela |
| `src/labs/powerpoint.test.tsx` | miniatura que não se arrasta, ou que se arrasta na tira que só navega |
| `src/components/LaboratorioDaRevisao.test.tsx` | Ctrl+U que não abre o Localizar e Substituir |
| `src/labs/leitorDePdf.test.tsx` | Ctrl+F que deixa a busca do navegador abrir em cima do leitor |
| `src/labs/editorDeDesign.test.tsx` | Ctrl+X que não recorta, ou colar do recortado que o devolve deslocado |
| `src/labs/ferramentasVetoriais.test.ts` | lápis que entrega um nó por movimento, estrela fora da caixa, girar que não converte a forma ou gira o texto, tesoura que corta a ponta, borracha que apaga sem tocar ou abre furo onde passou duas vezes |
| `src/labs/editorDeDesign.ferramentas.test.tsx` | ferramenta nova que não chega ao desenho pela janela, ferramenta que avisa uso só por ter sido escolhida, atalho que avisa sem agir, guia que não encaixa ou não sai ao voltar para a régua |
| `src/labs/ferramentasDoPrograma.test.ts` | nome de ferramenta ou de atalho do catálogo da HM079 que o editor nunca avisa, escolha de programa que chama o pago de gratuito, ou tarefa que abre verde |
| `src/labs/FerramentasDoProgramaLab.test.tsx` | demonstração da HM079 impossível de vencer pela tela, ou contagem que some ao recarregar |
| `src/labs/desenhosDaHm079.test.ts` | desenho da HM079 que abre com tarefa feita, triângulo fora do eixo ou com outra largura contando como apoiado e medido, peça torta ou por baixo valendo como simétrica, desenho num canto valendo como prancha ocupada, brilho por baixo do olho contando, data só no título do cartaz, nome do molde convertido em curvas valendo por nome escrito, ou cinco cores no emblema do clube |
| `src/labs/desenhosDaHm079.test.ts` | rosto vetorizado sem a permissão, com a foto opaca, com oito cores, com mancha de um pixel ou sem contorno à mão contando como feito |
| `src/labs/DesenhoVetorialLab.test.tsx` | desenho da HM079 impossível de vencer pela tela — o lápis, a guia da régua, a caneta que gruda, o rastreador —, que some ao recarregar, foto escolhida antes da permissão, ou rosto guardado no navegador |
| `src/labs/rastreadorDeBitmap.test.ts` | disco que sai sem a área dele, anel sem o furo, mancha pequena que fica, menos cores que não dão menos camadas, alisamento que não tira nós, ou rastreio que muda de uma vez para outra |
| `src/labs/bancaDaHm079.test.ts` | comentário da banca que não sai do desenho, desenho pronto sem mudança proposta, dica de classificar que diz o tipo, problema respondido com motivo em vez de conserto, comentário que muda com o desenho de agora, ou banca com dois desenhos |
| `src/labs/BancaDeProfissionaisLab.test.tsx` | banca impossível de vencer pela tela — levar, classificar, consertar no programa, decidir, apresentar —, sem dizer qual lição falta quando não há três desenhos, ou que some ao recarregar |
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
| `src/components/ui/CampoComOrtografia.test.tsx` | palavra sublinhada que o toque do celular não corrige, menu fechado pelo `mousedown` do próprio toque, ou toque longo e clique do mouse abrindo sugestões |
| `src/labs/InsercaoTextoLab.test.tsx` | folha do Word em que o toque na palavra sublinhada não abre as sugestões, ou em que o toque longo, a palavra certa ou o mouse abrem menu |
| `src/labs/powerpoint.test.tsx` | corpo do slide em que o toque na palavra sublinhada não abre as sugestões |
| `src/labs/powerpoint.test.tsx` | título do slide com o corretor do navegador, fora de um `<span>`, ou que aceita uma segunda linha |
| `src/components/MeuDicionario.test.tsx` | lista do dicionário com cópia própria, que não acompanha o corretor, ou que aceita o que o banco recusaria |
| `src/curriculum/marcacaoDaProsa.test.ts` | texto de trilha ou de vereda com itálico de um asterisco só, que a tela imprime cru |
| `src/labs/FileManagerLab.test.tsx` | linha do Explorador que começa o arrasto sem gravar nada no `dataTransfer`, e que no Firefox não sai do lugar |
| `src/labs/terminalDaCc003.test.ts` | laboratório de terminal da CC003 que o passo a passo não fecha, comando da referência que dá erro, ou módulo de git que abre sem o repositório do módulo 3 |
| `src/labs/InsercaoTextoLab.test.tsx` | sugestão do botão direito que não troca a palavra inteira, que o Ctrl+Z não desfaz, ou Ignorar Tudo que vale só para um parágrafo |
| `src/labs/planilha.test.ts` | quebra de texto que deixa a faixa meio a meio, ou que grava `false` em vez de devolver a célula ao que era |
| `src/curriculum/laboratoriosPrevistos.test.ts` | trilha ou vereda anunciada sem laboratórios previstos, ou aberta com outro número, ou número da tabela que ninguém conferiu; tipo de laboratório em duas trilhas |
| `src/lib/curiosidades.test.ts` | curiosidade sem regra que a alcance, curiosidade de graça, ou semana do calendário e virada de turno fora de Brasília |
| `src/lib/xp.test.ts` | lição refeita rendendo XP de novo, trilhas abaixo de 75% do XP total, ou a conta do `leaderboard` divergindo da do painel |
| `src/lib/escadasAteOFim.test.ts` | degrau "tudo" alcançável com trilha ou vereda ainda anunciada, ou alcançado com um a menos que o total depois que tudo abriu — os dois estados conferidos, e não só o do dia —; topo aposentado da edição antiga voltando ao código ou ao banco |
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
| `src/lib/faixa/lugarVazioComAnunciada.test.ts` | trilha anunciada cujo lugar vazio leva a uma página que ainda não existe, ou laboratório previsto sem o aviso de que está sendo escrito — com a HM090 de volta à construção, porque a Faixa de verdade não tem mais anunciada nenhuma |
| `src/lib/curiosidades.test.ts` | contagem do "quanto falta" divergindo da regra que concede a curiosidade |
| `src/lib/mestrados.test.ts` | lista ou mínimo do ME006 diferente entre o aplicativo e a Edge Function que emite o certificado |
| `src/lib/logActivity.test.ts` | laboratório de trilha concluído que não avalia as insígnias depois de gravar o evento, ou avaliação concorrente que derruba o lote inteiro no UNIQUE |
| `src/lib/logActivity.test.ts` | tabela de lição para insígnia ou lista de eventos da `20261115190000` divergindo do código |
| `src/lib/faixa/exportarFaixa.test.ts` | Faixa exportada com peça partida na dobra, patch separado dos satélites, arte que não foi embutida, ou SVG que o XML recusa |
| `src/lib/mestrados.test.ts` | lista ou mínimo de um Mestrado diferente entre o aplicativo e a migration que o concedeu a quem já o tinha alcançado |
| `src/lib/gruposDeEscolha.test.ts` | trilha que pede "três dos seguintes" (ou dois, na HM090) exigindo todos, alternativa que sobra cobrada como lição por fazer, teoria que cita alternativa de grupo e a dá por feita, ou a lista da emissão do certificado divergindo da do aplicativo |
| `src/labs/obrasDeArteDigital.test.ts` | caderno das cinco obras que fecha com o link do buscador de imagens, a loja como fonte, a mesma obra duas vezes, a frase copiada de outra ficha, ou alguma meta verde antes de cinco obras com nome e autor |
| `src/labs/ObrasDeArteDigitalLab.test.tsx` | caderno das obras impossível de preencher pela tela, botão de abrir a fonte sem link, ou entrega sem as obras e sem a lição |
| `src/labs/projetoVetorialDaHm090.test.ts` | projeto de desenho vetorial que fecha com uma foto colada, sem curva feita à mão, com o cinza de fábrica valendo por cor escolhida, ou com o "Texto" da ferramenta valendo por assinatura |
| `src/labs/ProjetoVetorialLab.test.tsx` | projeto vetorial que abre a prancha de outro desenho, que não volta do rascunho, ou que se entrega sem o SVG e sem a lição da HM090 |
| `src/labs/projetoDeFotoDaHm090.test.ts` | recorte ou giro valendo por tratamento de luz e cor, foto exportada com o nome da original valendo por guardada, ou a foto viajando na entrega |
| `src/labs/ProjetoDeFotoLab.test.tsx` | projeto de fotografia impossível de vencer pela tela, ou entrega que leva a foto em vez das medidas |
| `src/labs/animacao.test.ts` | GIF que o navegador lê pela metade — o compressor que não volta ao que era, a tabela que enche e não recomeça, a paleta, o laço ou o tempo de cada quadro fora do lugar —, traço rápido que sai em contas, e balde que vaza pela linha |
| `src/labs/projetoDeAnimacaoDaHm090.test.ts` | animação que fecha com quadro em branco, com quadro duplicado e não mexido, com a casca de cebola contada no primeiro quadro ou num quadro excluído, ou com um GIF exportado antes da última mudança |
| `src/labs/ProjetoDeAnimacaoLab.test.tsx` | projeto de animação impossível de vencer pela tela, desfazer que não desfaz, entrega que leva os desenhos em vez das medidas, ou animação que não volta do rascunho |
| `src/labs/montagemDeVideo.test.ts` | linha do tempo que soma errado com o dissolver, cena que fica preta na borda exata entre duas, aparar que arrasta a outra ponta, dividir que perde um pedaço da foto, ou tempo escrito com vírgula que não se lê |
| `src/labs/projetoDeVideoDaHm090.test.ts` | vídeo que fecha sem aparar, com o título entrando tarde, com o crédito que ficou para trás quando a cena cresceu, com quem aparece sem licença, ou com o arquivo exportado antes da última mudança; entrega que leva o nome dos arquivos |
| `src/labs/ProjetoDeVideoLab.test.tsx` | projeto de vídeo impossível de vencer pela tela, Ctrl+K que não divide no indicador, Ctrl+Z que não junta, montagem que não volta do rascunho, mídia off-line que se exporta preta, ou o mesmo arquivo aberto de novo que entra duplicado em vez de religar |
| `ci.yml` | `.env` rastreado pelo git |
| `supabase.yml` | `src/types/database.ts` divergente do schema; função no repo que o workflow não publica; `Confirm email` religado no painel |
| `supabase.yml` | token posto e recusado pela Management API, que saía como "Unauthorized" do CLI e parecia projeto apagado |
| `src/lib/regraDaSenha.test.ts` | regra da senha da tela divergindo da que o `supabase.yml` grava ou das Edge Functions, senha gerada pela liderança que pode sair sem número, ou tela de senha com o mínimo escrito à mão |
| `supabase.yml` | regra da senha que a API não gravou, mesmo respondendo 200 |
