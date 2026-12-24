/**
 * O programa para o clube — AP052 requisito 4.
 *
 * "Programar um software que possa ser útil para alguma atividade do seu
 * clube." A trilha não exige a CC002, só a recomenda, então o laboratório tem
 * de servir a quem nunca escreveu uma linha: ele parte de um programa que já
 * roda — o placar da gincana, que a secretaria soma à mão depois de cada
 * prova — e o que falta é o que faz dele um programa que alguém usaria.
 *
 * São três coisas, e cada uma é o que a teoria do módulo 6 ensina:
 *
 * - **a conta certa.** O modelo guarda os pontos com `placar[unidade] =
 *   pontos`, que troca o valor velho pelo novo: a unidade que ganhou em duas
 *   provas fica só com a segunda. É o erro de lógica que não estoura — o
 *   programa vai até o fim e escreve um placar plausível —, e a entrada da
 *   lição tem a Águia duas vezes justamente para ele aparecer;
 * - **o dado errado.** Alguém digita "doze" nos pontos, e o `int()` derruba o
 *   programa no meio da gincana. Testar com o dado errado é o passo 5 da
 *   teoria;
 * - **a resposta que se queria.** Quem pediu o programa quer saber quem
 *   ganhou, e a campeã sai de uma função — o pedaço que recebe o placar e
 *   devolve a resposta, sem imprimir nada.
 *
 * O laboratório é o de Python das veredas, com o mesmo interpretador da CC002:
 * duas telas de Python divergiriam no primeiro ajuste. O que é desta trilha é
 * só o que está aqui — o enunciado, a entrada, a saída e um passo a passo
 * escrito para quem nunca programou, no lugar do geral, que fala de banco de
 * dados e de menus.
 */

import type { LicaoDeVereda } from '../curriculum/veredas';

export type LicaoDePython = Extract<LicaoDeVereda, { tipo: 'laboratorio' }>;

const MODELO = `# Placar da gincana do clube
#
# Depois de cada prova da gincana, a secretaria soma à mão os pontos de
# cada unidade. Este programa faz a conta por ela.
#
# Ele pergunta o nome da unidade e os pontos da prova, uma prova de cada
# vez. Para terminar, deixe o nome da unidade em branco.
#
# O que falta, e está na lista de tarefas:
#   1. A mesma unidade ganha pontos em várias provas, e o total dela é a
#      SOMA dos pontos. Hoje o programa fica só com a última prova.
#   2. Se alguém digitar uma palavra nos pontos, o programa não pode parar:
#      ele escreve "Pontos inválidos: digite um número." e volta a
#      perguntar a unidade.
#   3. No fim, uma função campea(placar) devolve a unidade com mais pontos,
#      e o programa escreve:  Campeã: Águia com 45 pontos
#
# Não mude as perguntas: "Unidade: " e "Pontos: ".

placar = {}

while True:
    unidade = input("Unidade: ")
    if unidade == "":
        break
    pontos = int(input("Pontos: "))
    placar[unidade] = pontos

print("Placar da gincana")
for unidade in placar:
    print(unidade, placar[unidade])
`;

/*
  A entrada é a de uma gincana de verdade, com os dois tropeços da lição: a
  Águia aparece em duas provas, e alguém digitou "doze" nos pontos do Falcão
  antes de corrigir. A linha vazia no fim é o "terminar" do enunciado.
*/
const ENTRADA = ['Águia', '30', 'Falcão', 'doze', 'Falcão', '25', 'Águia', '15', 'Tucano', '40', ''];

/*
  Conferida rodando, em `laboratoriosDePython.test.ts`, como toda saída de
  Python daqui. As perguntas do `input()` saem coladas no começo porque o
  Python escreve a pergunta e não ecoa a resposta — é o que o painel mostra.
*/
const SAIDA = `Unidade: Pontos: Unidade: Pontos: Pontos inválidos: digite um número.
Unidade: Pontos: Unidade: Pontos: Unidade: Pontos: Unidade: Placar da gincana
Águia 45
Falcão 25
Tucano 40
Campeã: Águia com 45 pontos`;

export const PROGRAMA_PARA_O_CLUBE: LicaoDePython = {
  id: 'AP052.6-L2',
  tipo: 'laboratorio',
  titulo: 'Programando um software para o clube',
  resumo: 'O placar da gincana: somar as provas, aguentar o dado errado e dizer quem ganhou.',
  linguagem: 'python',
  arquivo: 'placar.py',
  projeto: 'gincana',
  modelo: MODELO,
  entradaPadrao: ENTRADA,
  saidaEsperada: SAIDA,
  saidaContem: ['Pontos inválidos: digite um número.'],
  verificacoes: ['saidaEsperada', 'tratouOErroCerto', 'avisaOsErros', 'funcaoComParametroERetorno'],
  /*
    O caminho, e nunca a resposta — a regra de `passosDePython.ts`. Aqui ele
    é mais miúdo que o geral, porque quem chega pela trilha pode nunca ter
    visto um `try`; e o geral do aviso fala de banco de dados, que esta lição
    não tem.
  */
  passos: {
    saidaEsperada: [
      'Clique em Executar com a entrada que já está no campo, e leia o painel de saída.',
      'O total de uma unidade é a soma das provas. A linha placar[unidade] = pontos troca o valor guardado pelo novo, e a primeira prova se perde.',
      'Para somar, parta do que a unidade já tem: placar.get(unidade, 0) devolve os pontos guardados, ou 0 se ela ainda não apareceu.',
      'Depois do placar, escreva a linha da campeã com print, separando as partes por vírgula, como o enunciado mostra.',
      'As perguntas do input() saem coladas no começo da saída. É assim mesmo, e é por isso que elas não podem mudar.',
    ],
    tratouOErroCerto: [
      'A linha que falha quando alguém digita "doze" é a do int(): só ela vai dentro do try.',
      'Escreva try: numa linha, e embaixo, recuada, a linha dos pontos.',
      'Logo depois, no mesmo recuo do try, escreva except ValueError: — ValueError é o nome do erro que o int() dá quando o texto não é número.',
      'Não deixe o except sem nome: ele esconderia também os erros de digitação do seu próprio programa.',
    ],
    avisaOsErros: [
      'Dentro do except, recuado, escreva o aviso com print, no texto exato do enunciado.',
      'Depois do aviso, escreva continue: ele volta para o começo do while, e o programa pergunta a unidade de novo.',
      'Sem o continue o programa não para: ele segue com os pontos da prova anterior, e a unidade ganha pontos que não fez.',
      'Execute: o programa precisa ir até o fim, e o aviso aparece uma vez, no lugar do "doze".',
    ],
    funcaoComParametroERetorno: [
      'Antes do while, escreva def campea(placar): e recue o que vier embaixo.',
      'Dentro da função, percorra o placar com for e guarde a unidade de maior pontuação vista até agora.',
      'Termine a função com return e a unidade. Devolver não é imprimir: quem imprime é o programa, depois.',
      'No fim do programa, chame campea(placar), guarde o que ela devolveu numa variável e use essa variável no print.',
    ],
  },
};

/**
 * Os laboratórios de Python das trilhas, pela lição.
 *
 * Mora aqui, e não no currículo da trilha: o currículo diz só o tipo do
 * laboratório, como toda lição de trilha, e o que o laboratório cobra é do
 * laboratório. As travas de Python leem esta lista junto com as das veredas.
 */
export const LABORATORIOS_DE_PYTHON_DAS_TRILHAS: Record<string, LicaoDePython> = {
  'AP052.6-L2': PROGRAMA_PARA_O_CLUBE,
};
