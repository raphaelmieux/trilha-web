/**
 * Módulo 4 da CC-ES003 — a planilha que decide e a que procura.
 *
 * Cobre os requisitos 4.4 (função condicional) e 4.5 (buscar informação em
 * outra tabela por meio de função de procura).
 *
 * ── A função de procura é o PROCX, e só ele ──────────────────────────────
 * O requisito 4.5 não nomeia a função. O PROCV é a que todo tutorial antigo
 * ensina, e é legado: ele só procura na primeira coluna da tabela, conta a
 * coluna a trazer por número e procura **aproximado** quando o último
 * argumento não é escrito. O PROCX aponta duas colunas — onde procurar e o que
 * trazer —, procura exato por padrão e tem um argumento próprio para o que não
 * foi achado. É ele que se cobra; o PROCV aparece na teoria só como leitura de
 * planilha antiga.
 *
 * A tabela de conselheiros vem com a pessoa em G e a unidade em H, que é a
 * ordem em que a secretaria a escreve. O PROCV não a lê sem reorganizar a
 * tabela, e a tarefa reprova a fórmula que o use mesmo assim: a lição é o
 * PROCX.
 *
 * ── O que a procura não acha ─────────────────────────────────────────────
 * A Arara ganhou conselheiro novo e a secretaria ainda não escreveu. A procura
 * dos dois inscritos dela devolve `#N/D`, que é um aviso honesto: diz que o
 * valor não está na tabela. O quarto argumento do PROCX troca o aviso por uma
 * frase que diz o que falta — e nunca por `""`, que deixaria a célula em
 * branco ao lado de dois desbravadores sem conselheiro, sem nada na tela
 * dizendo por quê. É o argumento que quase ninguém escreve, e por isso ele é
 * uma tarefa própria.
 *
 * ── A procura que devolve várias linhas ──────────────────────────────────
 * O PROCX traz uma resposta para cada valor procurado. Para "quem é da Onça?"
 * a resposta são várias linhas, e é o FILTRO: ele escreve a lista a partir da
 * célula dele e derrama para baixo. A lista lê a unidade escrita em K1, e a
 * tarefa troca essa unidade dentro da conferência e olha se a lista
 * acompanhou — senão os nomes digitados à mão, ou o FILTRO com "Onça" escrito
 * dentro da fórmula, passariam.
 */

import {
  type MetaDaPlanilha, abaDe, cadernoDoClube, CONSELHEIROS, comAba, escritoEm,
  indiceDaAba, INSCRITOS, mostradoEm, usaFuncao, UNIDADE_DA_LISTA, UNIDADE_SEM_CONSELHEIRO,
} from './cadernoDoClube';
import { type Caderno, type Planilha, escrever, mostrar, valorCalculado } from './planilha';

export const ABA = 'Unidades';

export const LINHA_DO_CABECALHO = 0;
export const PRIMEIRA_LINHA = 1;
export const ULTIMA_LINHA = PRIMEIRA_LINHA + INSCRITOS.length - 1;
export const COLUNA_DO_CONSELHEIRO = 3;
export const COLUNA_DO_ALMOCO = 4;

/** Onde a unidade da lista está escrita (K1), e onde a lista começa (J2). */
export const LINHA_DA_UNIDADE_DA_LISTA = 0;
export const COLUNA_DA_UNIDADE_DA_LISTA = 10;
export const LINHA_DA_LISTA = 1;
export const COLUNA_DA_LISTA = 9;

const CONSELHEIROS_NA_TABELA = CONSELHEIROS.filter(([u]) => u !== UNIDADE_SEM_CONSELHEIRO);
const ULTIMA_DA_TABELA = 1 + CONSELHEIROS_NA_TABELA.length;

/** Onde procurar (a coluna das unidades) e o que trazer (a dos conselheiros). */
export const COLUNA_DE_PROCURA = `$H$2:$H$${ULTIMA_DA_TABELA}`;
export const COLUNA_DE_RETORNO = `$G$2:$G$${ULTIMA_DA_TABELA}`;

/**
 * Quantas diárias quer dizer ficar até o domingo.
 *
 * Três noites é o acampamento inteiro; duas é sair no sábado. A pergunta da
 * coluna é essa, e não "tem mais de duas diárias": uma condição escrita sobre
 * o que o número **significa** é a que continua certa quando o acampamento
 * mudar de tamanho.
 */
export const DIARIAS_ATE_DOMINGO = 3;

export const cadernoDasUnidades = (): Caderno => cadernoDoClube(indiceDaAba(ABA));

const conselheiroDe = (unidade: string) =>
  CONSELHEIROS_NA_TABELA.find(([u]) => u === unidade)?.[1];

const NOMES_DE_CONSELHEIRO = new Set(CONSELHEIROS.map(([, c]) => c));

const linhas = () => INSCRITOS.map((i, n) => ({
  linha: PRIMEIRA_LINHA + n,
  conselheiro: conselheiroDe(i.unidade),
  almoca: i.diarias >= DIARIAS_ATE_DOMINGO ? 'Sim' : 'Não',
}));

/**
 * Os argumentos de primeiro nível da primeira chamada a `nome` na fórmula.
 *
 * Conta parênteses e respeita aspas: um `;` dentro de `"Sem conselheiro; ver
 * secretaria"` ou dentro de uma função encaixada não separa argumento.
 * Devolve `undefined` quando a fórmula não chama a função.
 */
export function argumentosDe(formula: string, nome: string): string[] | undefined {
  const sem = formula.toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const alvo = new RegExp(`(^|[^A-Z.])${nome}\\s*\\(`).exec(sem);
  if (!alvo) return undefined;
  let i = alvo.index + alvo[0].length;
  const args: string[] = [];
  let atual = '';
  let nivel = 0;
  let aspas = false;
  for (; i < formula.length; i++) {
    const ch = formula[i];
    if (ch === '"') aspas = !aspas;
    if (!aspas) {
      if (ch === '(') nivel++;
      else if (ch === ')') {
        if (nivel === 0) { args.push(atual.trim()); return args; }
        nivel--;
      } else if (ch === ';' && nivel === 0) { args.push(atual.trim()); atual = ''; continue; }
    }
    atual += ch;
  }
  /* Parêntese não fechado: a planilha fecharia ao confirmar. */
  args.push(atual.trim());
  return args;
}

/**
 * O que a célula mostra na tela, derramamento incluído.
 *
 * `mostradoEm` lê a célula como se ela estivesse sozinha, e a célula que
 * recebe a lista do FILTRO está **vazia**: o valor dela vem da fórmula de
 * cima. Lida assim, a lista teria um nome só.
 */
const naTela = (p: Planilha, l: number, c: number) =>
  mostrar(valorCalculado(p, l, c), p.celulas[l]?.[c]?.formato ?? 'geral');

/** A lista que derramou de J2, até a primeira célula vazia. */
function listaMostrada(p: Planilha): string[] {
  const saida: string[] = [];
  for (let l = LINHA_DA_LISTA; l < p.celulas.length; l++) {
    const visto = naTela(p, l, COLUNA_DA_LISTA);
    if (visto === '') break;
    saida.push(visto);
  }
  return saida;
}

const nomesDa = (unidade: string) => INSCRITOS.filter(i => i.unidade === unidade).map(i => i.nome);

/** Outra unidade para a conferência pôr em K1: a lista tem de acompanhar. */
export const UNIDADE_DA_CONFERENCIA = 'Tucano';

export const METAS_DAS_UNIDADES: MetaDaPlanilha[] = [
  {
    id: 'procura',
    titulo: 'Trazer o conselheiro de cada unidade',
    detalhe: 'A tabela da secretaria está à direita: o conselheiro na coluna G e a unidade na H. Na coluna "Conselheiro", traga com PROCX o nome que corresponde à unidade de cada inscrito — sem digitar nenhum deles.',
    onde: 'Digitando =PROCX( na primeira célula da coluna Conselheiro, e arrastando para baixo',
    passos: [
      'Clique na primeira célula vazia da coluna "Conselheiro".',
      'Escreva =PROCX( e clique na célula da unidade daquela linha: é o valor que se procura.',
      `Ponto e vírgula, e selecione onde procurar: a coluna das unidades da tabela, ${COLUNA_DE_PROCURA}.`,
      `Ponto e vírgula, e selecione o que trazer: a coluna dos conselheiros, ${COLUNA_DE_RETORNO}.`,
      'Trave as duas faixas com cifrões (F4), senão elas descem quando você arrastar.',
      'Feche o parêntese, aperte Enter e arraste a alça do canto da célula até a última linha.',
      'Repare: o conselheiro está à esquerda da unidade. O PROCV só procura na primeira coluna da tabela e não consegue fazer isto — o PROCX procura de qualquer lado.',
    ],
    /*
      As linhas cuja unidade está na tabela precisam trazer o conselheiro
      certo. As da Arara não têm o que trazer, e aqui basta que não tragam o
      conselheiro **de outra unidade** — o que fazer com elas é a tarefa de
      baixo. E o PROCV é recusado mesmo encaixado em outra função: a lição é o
      PROCX.
    */
    feita: cad => {
      const p = abaDe(cad, ABA);
      return linhas().every(({ linha, conselheiro }) => {
        const f = escritoEm(p, linha, COLUNA_DO_CONSELHEIRO);
        if (!usaFuncao(f, 'PROCX') || usaFuncao(f, 'PROCV')) return false;
        const visto = mostradoEm(p, linha, COLUNA_DO_CONSELHEIRO);
        return conselheiro ? visto === conselheiro : !NOMES_DE_CONSELHEIRO.has(visto);
      });
    },
  },
  {
    id: 'naoEncontrada',
    titulo: 'Dizer o que a procura não achou',
    detalhe: `A ${UNIDADE_SEM_CONSELHEIRO} ainda não está na tabela, e a procura dos inscritos dela dá #N/D. Use o quarto argumento do PROCX para escrever uma frase que diga o que falta — nunca deixe a célula em branco.`,
    onde: 'No fim de cada PROCX, antes de fechar o parêntese',
    passos: [
      `Olhe as linhas da ${UNIDADE_SEM_CONSELHEIRO}: elas mostram #N/D, porque a unidade não está na tabela.`,
      'Clique na primeira célula da coluna "Conselheiro" e olhe a fórmula na barra.',
      'Antes do parêntese que fecha, acrescente ponto e vírgula e uma frase entre aspas — por exemplo, "Sem conselheiro ainda".',
      'Confirme e arraste de novo até a última linha.',
      'Não use "" (aspas vazias): a célula ficaria em branco, e ninguém saberia que falta um conselheiro.',
    ],
    /*
      Cobra o quarto argumento **escrito** em todas as doze, e a frase
      aparecendo nas linhas que a procura não acha. Qualquer frase serve:
      cobrar a nossa mediria ter adivinhado a palavra.
    */
    feita: cad => {
      const p = abaDe(cad, ABA);
      return linhas().every(({ linha, conselheiro }) => {
        const args = argumentosDe(escritoEm(p, linha, COLUNA_DO_CONSELHEIRO), 'PROCX');
        const quarto = args?.[3]?.trim() ?? '';
        if (quarto === '' || /^"\s*"$/.test(quarto)) return false;
        if (conselheiro) return true;
        const visto = mostradoEm(p, linha, COLUNA_DO_CONSELHEIRO).trim();
        return visto !== '' && !visto.startsWith('#') && !NOMES_DE_CONSELHEIRO.has(visto);
      });
    },
  },
  {
    id: 'lista',
    titulo: 'Listar quem é de uma unidade',
    detalhe: `Em J2, escreva um FILTRO que liste os nomes dos inscritos da unidade escrita em K1 (agora, ${UNIDADE_DA_LISTA}). A lista tem de mudar sozinha quando alguém trocar a unidade de K1.`,
    onde: 'Digitando =FILTRO( em J2, uma vez só — a lista desce sozinha',
    passos: [
      'Clique em J2.',
      'Escreva =FILTRO( e selecione a coluna dos nomes, de A2 a A13: é o que a lista vai mostrar.',
      'Ponto e vírgula, e a condição: a coluna das unidades, B2:B13, igual a K1 — escreva B2:B13=K1.',
      'Feche o parêntese e aperte Enter. Os nomes descem sozinhos para as células de baixo: é o derramamento.',
      `Troque ${UNIDADE_DA_LISTA} em K1 por outra unidade e veja a lista mudar. Se aparecer #DESPEJAR!, alguma coisa escrita está no caminho da lista.`,
    ],
    /*
      Confere a lista inteira na tela, e então troca a unidade de K1 **dentro
      da conferência** e confere de novo, sem tocar na planilha de verdade. Os
      nomes digitados à mão e o FILTRO com "Onça" escrito na fórmula acertam a
      primeira conta e erram a segunda.
    */
    feita: cad => {
      const p = abaDe(cad, ABA);
      if (!usaFuncao(escritoEm(p, LINHA_DA_LISTA, COLUNA_DA_LISTA), 'FILTRO')) return false;
      const unidade = escritoEm(p, LINHA_DA_UNIDADE_DA_LISTA, COLUNA_DA_UNIDADE_DA_LISTA);
      if (JSON.stringify(listaMostrada(p)) !== JSON.stringify(nomesDa(unidade))) return false;
      const outra = unidade === UNIDADE_DA_CONFERENCIA ? UNIDADE_DA_LISTA : UNIDADE_DA_CONFERENCIA;
      const trocada = abaDe(comAba(cad, escrever(p, LINHA_DA_UNIDADE_DA_LISTA, COLUNA_DA_UNIDADE_DA_LISTA, outra)), ABA);
      return JSON.stringify(listaMostrada(trocada)) === JSON.stringify(nomesDa(outra));
    },
  },
  {
    id: 'condicao',
    titulo: 'Deixar a planilha responder sozinha',
    detalhe: `Na coluna "Almoça no domingo?", responda Sim para quem tem ${DIARIAS_ATE_DOMINGO} diárias e Não para quem tem menos — com uma função condicional, e não olhando linha por linha.`,
    onde: 'Digitando =SE( na primeira célula da coluna, e arrastando para baixo',
    passos: [
      'Clique na primeira célula vazia da coluna "Almoça no domingo?".',
      `Escreva =SE( e clique na célula de diárias daquela linha, depois >=${DIARIAS_ATE_DOMINGO}`,
      'Ponto e vírgula, "Sim" entre aspas, ponto e vírgula, "Não" entre aspas.',
      'Feche o parêntese, aperte Enter e arraste a alça até a última linha.',
      'As aspas são o que diz à planilha que Sim é uma palavra, e não o nome de uma célula.',
    ],
    feita: cad => {
      const p = abaDe(cad, ABA);
      return linhas().every(({ linha, almoca }) =>
        usaFuncao(escritoEm(p, linha, COLUNA_DO_ALMOCO), 'SE')
        && mostradoEm(p, linha, COLUNA_DO_ALMOCO) === almoca);
    },
  },
];
