import { andamentoDaClassificacao, acerto } from './andamentoDoConjunto';
import { dicasDaClassificacao } from './dicasDaTarefa';

/*
 * AP049 requisito 6 — os diagramas de um sistema do clube, desenhados.
 *
 * O sistema é o de empréstimo do almoxarifado: barraca, lanterna, corda e
 * panela que saem para a saída e voltam. A teoria do módulo percorre a
 * inscrição do acampamento, e por isso o exercício é outro sistema: os atores,
 * os casos de uso e a multiplicidade de lá seriam o gabarito daqui.
 *
 * ── Os nomes saem do pedido ─────────────────────────────────────────────
 * Num editor de UML o nome se digita. Aqui ele se escolhe entre os termos do
 * pedido da diretoria, e é decisão: o pedido é o que o sistema precisa fazer,
 * o diagrama fala a língua dele, e sem isso a conferência teria de adivinhar
 * se "Emprestar material" e "Registrar o empréstimo" são o mesmo caso de uso.
 * A lista mistura gente, ações, coisas e propriedades, e é por isso que ela
 * não entrega nada: escolher Barraca para um ator, ou Empréstimo para um caso
 * de uso, é o erro de modelagem que a lição existe para mostrar, e a lista
 * deixa cometê-lo. Ela vem em ordem de dicionário, e não agrupada: agrupar
 * escreveria na tela qual termo é ator.
 *
 * ── Duas trocas que a lição pega ────────────────────────────────────────
 * Ligar Desbravador direto a Material, com muitos de cada lado, é o primeiro
 * desenho de todo mundo. Ele não tem onde pôr a data de saída: quem liga os
 * dois é o empréstimo, e a conferência o recusa. E o "muitos" do lado do
 * empréstimo é *, e não 1..*: o pedido diz que quem acabou de entrar no clube
 * ainda não pegou nada.
 */

export type Aba = 'casos' | 'classes';
export type TipoDeElemento = 'ator' | 'caso' | 'classe';
export type Multiplicidade = '1' | '0..1' | '*' | '1..*';
export const MULTIPLICIDADES: Multiplicidade[] = ['1', '0..1', '*', '1..*'];

export interface Elemento {
  id: string;
  tipo: TipoDeElemento;
  /** Um termo do pedido, ou nulo enquanto ninguém escolheu. */
  nome: string | null;
  x: number;
  y: number;
  /** Só na classe. */
  atributos: string[];
  metodos: string[];
}

export interface Ligacao {
  id: string;
  de: string;
  para: string;
  /** A multiplicidade escrita perto de cada ponta; só no diagrama de classes. */
  multDe: Multiplicidade | null;
  multPara: Multiplicidade | null;
}

export interface Desenho { elementos: Elemento[]; ligacoes: Ligacao[] }
export interface ProjetoUml { casos: Desenho; classes: Desenho }

export const LARGURA = 820;
export const ALTURA = 500;

/** A fronteira do sistema no diagrama de casos de uso: o retângulo que separa quem usa do que é usado. */
export const FRONTEIRA = { x: 210, y: 40, largura: 400, altura: 430 };
export const NOME_DO_SISTEMA = 'Sistema de empréstimo do almoxarifado';

/** O tamanho do que se desenha, no espaço lógico da prancheta. */
export const ATOR = { largura: 90, altura: 96 };
export const CASO = { largura: 190, altura: 54 };
export const CLASSE_LARGURA = 196;
export const LINHA_DA_CLASSE = 18;
export const TOPO_DA_CLASSE = 30;

/** Altura da caixa de uma classe: o nome, os atributos e os métodos, cada parte com ao menos uma linha. */
export function alturaDaClasse(e: Pick<Elemento, 'atributos' | 'metodos'>): number {
  return TOPO_DA_CLASSE + (Math.max(1, e.atributos.length) + Math.max(1, e.metodos.length)) * LINHA_DA_CLASSE + 16;
}

export function tamanhoDe(e: Elemento): { largura: number; altura: number } {
  if (e.tipo === 'ator') return ATOR;
  if (e.tipo === 'caso') return CASO;
  return { largura: CLASSE_LARGURA, altura: alturaDaClasse(e) };
}

/* ── O pedido ──────────────────────────────────────────────────────────── */

/** O pedido da diretoria, parágrafo por parágrafo, como a janela o mostra. */
export const PEDIDO: { titulo: string; itens: string[] }[] = [
  {
    titulo: 'O que o almoxarifado faz',
    itens: [
      'O almoxarifado do clube empresta barracas, lanternas, cordas e panelas para as saídas.',
    ],
  },
  {
    titulo: 'Quem usa o sistema',
    itens: [
      'O desbravador consulta os materiais disponíveis e pede o material de que precisa.',
      'O almoxarife registra o empréstimo e, quando o material volta, registra a devolução.',
      'O diretor, no fim do mês, vê a lista dos empréstimos atrasados.',
    ],
  },
  {
    titulo: 'O que o sistema guarda',
    itens: [
      'De cada desbravador: o nome e a unidade.',
      'De cada material: o nome e a quantidade que o clube tem.',
      'De cada empréstimo: a data de saída, a data de devolução e se o material voltou estragado.',
    ],
  },
  {
    titulo: 'O que o sistema sabe fazer',
    itens: [
      'Dizer se um empréstimo está atrasado, e registrar a devolução de um empréstimo.',
      'Dizer se um material está disponível.',
    ],
  },
  {
    titulo: 'As regras',
    itens: [
      'Cada empréstimo é de um desbravador e de um material. Quem leva barraca e lanterna faz dois empréstimos.',
      'Um desbravador pode fazer muitos empréstimos ao longo do ano — e quem acabou de entrar no clube ainda não fez nenhum.',
      'Um material pode ser emprestado muitas vezes — e o que acabou de chegar ainda não foi.',
    ],
  },
];

const emOrdem = (xs: string[]) => [...xs].sort((a, b) => a.localeCompare(b, 'pt-BR'));

export const ATORES = ['Desbravador', 'Almoxarife', 'Diretor'];
export const CASOS = [
  'Consultar materiais disponíveis', 'Pedir material', 'Registrar empréstimo',
  'Registrar devolução', 'Ver empréstimos atrasados',
];
/** Quem faz o quê: cada par é uma linha entre um ator e um caso de uso. */
export const QUEM_FAZ: [string, string][] = [
  ['Desbravador', 'Consultar materiais disponíveis'],
  ['Desbravador', 'Pedir material'],
  ['Almoxarife', 'Registrar empréstimo'],
  ['Almoxarife', 'Registrar devolução'],
  ['Diretor', 'Ver empréstimos atrasados'],
];

/** Os termos que dão nome a ator e caso de uso: os certos e os que o pedido também usa. */
export const TERMOS_DOS_CASOS = emOrdem([
  ...ATORES, ...CASOS,
  'Barraca', 'Material', 'Empréstimo', 'Gravar no banco de dados',
]);

export const CLASSES = ['Desbravador', 'Material', 'Empréstimo'];
export const TERMOS_DAS_CLASSES = emOrdem([...CLASSES, 'Almoxarife', 'Lanterna', 'Data de devolução']);

/** O que cada classe guarda, e o que ela sabe fazer. */
export const ATRIBUTOS_DA_CLASSE: Record<string, string[]> = {
  Desbravador: ['nome', 'unidade'],
  Material: ['nome', 'quantidade'],
  'Empréstimo': ['dataDeSaida', 'dataDeDevolucao', 'voltouEstragado'],
};
export const METODOS_DA_CLASSE: Record<string, string[]> = {
  Desbravador: [],
  Material: ['estaDisponivel()'],
  'Empréstimo': ['estaAtrasado()', 'registrarDevolucao()'],
};
export const ATRIBUTOS = ['dataDeDevolucao', 'dataDeSaida', 'nome', 'quantidade', 'unidade', 'voltouEstragado'];
export const METODOS = ['estaAtrasado()', 'estaDisponivel()', 'registrarDevolucao()'];

/** As duas ligações do diagrama de classes, com o que se escreve em cada ponta. */
export const ASSOCIACOES: { a: string; b: string; multA: Multiplicidade; multB: Multiplicidade }[] = [
  { a: 'Desbravador', b: 'Empréstimo', multA: '1', multB: '*' },
  { a: 'Material', b: 'Empréstimo', multA: '1', multB: '*' },
];

export const PROJETO_INICIAL: ProjetoUml = {
  casos: { elementos: [], ligacoes: [] },
  classes: { elementos: [], ligacoes: [] },
};

/* ── Leituras ──────────────────────────────────────────────────────────── */

export const umElemento = (d: Desenho, id: string) => d.elementos.find(e => e.id === id);

/** O ator fica fora da fronteira do sistema; o caso de uso, dentro. Mede-se pelo centro. */
export function dentroDoSistema(e: Pick<Elemento, 'x' | 'y'>): boolean {
  return e.x > FRONTEIRA.x && e.x < FRONTEIRA.x + FRONTEIRA.largura
    && e.y > FRONTEIRA.y && e.y < FRONTEIRA.y + FRONTEIRA.altura;
}

const nomesDo = (d: Desenho, tipo: TipoDeElemento) =>
  d.elementos.filter(e => e.tipo === tipo).map(e => e.nome ?? '(sem nome)');

const par = (a: string, b: string) => [a, b].sort((x, y) => x.localeCompare(y, 'pt-BR')).join(' — ');

/** As linhas do diagrama de casos de uso, lidas como "ator — caso", e as que ligam outra coisa. */
function linhasDosCasos(d: Desenho): string[] {
  return d.ligacoes.map(l => {
    const de = umElemento(d, l.de); const para = umElemento(d, l.para);
    if (!de || !para) return '(linha solta)';
    const ator = de.tipo === 'ator' ? de : para.tipo === 'ator' ? para : null;
    const caso = de.tipo === 'caso' ? de : para.tipo === 'caso' ? para : null;
    if (!ator || !caso) return `(${de.nome ?? 'sem nome'} — ${para.nome ?? 'sem nome'})`;
    return `${ator.nome ?? '(sem nome)'} → ${caso.nome ?? '(sem nome)'}`;
  });
}

const QUEM_FAZ_LIDO = QUEM_FAZ.map(([a, c]) => `${a} → ${c}`);

/** Classe por nome, quando há uma só com aquele nome: duas com o mesmo nome não se sabe qual vale. */
function classeChamada(d: Desenho, nome: string): Elemento | undefined {
  const achadas = d.elementos.filter(e => e.tipo === 'classe' && e.nome === nome);
  return achadas.length === 1 ? achadas[0] : undefined;
}

/** Os membros das classes que existem, lidos como "Classe.membro". */
function membrosLidos(d: Desenho): string[] {
  return d.elementos.filter(e => e.tipo === 'classe' && e.nome && CLASSES.includes(e.nome))
    .flatMap(e => [...e.atributos, ...e.metodos].map(m => `${e.nome}.${m}`));
}
const MEMBROS_CERTOS = CLASSES.flatMap(c => [...ATRIBUTOS_DA_CLASSE[c], ...METODOS_DA_CLASSE[c]].map(m => `${c}.${m}`));

/** As associações entre classes, lidas pelo par de nomes sem ordem. */
function associacoesLidas(d: Desenho): string[] {
  return d.ligacoes.map(l => {
    const de = umElemento(d, l.de); const para = umElemento(d, l.para);
    return de && para ? par(de.nome ?? '(sem nome)', para.nome ?? '(sem nome)') : '(linha solta)';
  });
}
const ASSOCIACOES_CERTAS = ASSOCIACOES.map(a => par(a.a, a.b));

/** A multiplicidade escrita perto de uma classe, na associação com a outra. */
export function multiplicidadeNaPonta(d: Desenho, perto: string, outra: string): Multiplicidade | null | undefined {
  const a = classeChamada(d, perto); const b = classeChamada(d, outra);
  if (!a || !b) return undefined;
  const l = d.ligacoes.find(x => (x.de === a.id && x.para === b.id) || (x.de === b.id && x.para === a.id));
  if (!l) return undefined;
  return l.de === a.id ? l.multDe : l.multPara;
}

/*
  A conta e as dicas de "ponha exatamente estes", para um desenho.

  Não é `andamentoDoConjunto`, e por um motivo só: no desenho o mesmo nome pode
  aparecer duas vezes — dois bonecos chamados Desbravador —, e a conta por
  conjunto diria "confere" ao lado de uma tarefa vermelha. Aqui o repetido
  conta como a mais, e ganha dica própria.
*/
export function contaDoDesenho(postos: readonly string[], certos: readonly string[], vazio: string): string {
  if (!postos.length) return vazio;
  const presentes = certos.filter(c => postos.includes(c)).length;
  const sobram = postos.length - presentes;
  if (presentes === certos.length && !sobram) return 'confere';
  const conta = `${presentes} de ${certos.length} ${presentes === 1 ? 'confere' : 'conferem'}`;
  return sobram ? `${conta} — ${sobram} a mais` : conta;
}

function dicasDoDesenho(
  postos: readonly string[], certos: readonly string[],
  aMais: (x: string) => string, falta: (x: string) => string, repetido: (x: string) => string,
): string[] {
  if (!postos.length) return [];
  const repetidos = certos.filter(c => postos.filter(x => x === c).length > 1);
  return [...new Set([
    ...postos.filter(x => !certos.includes(x)).map(aMais),
    ...repetidos.map(repetido),
    ...certos.filter(c => !postos.includes(c)).map(falta),
  ])];
}

/* ── As metas ──────────────────────────────────────────────────────────── */

export interface MetaDaUml {
  id: string;
  titulo: string;
  detalhe: string;
  onde: string;
  passos: string[];
  feita: (p: ProjetoUml) => boolean;
  andamento: (p: ProjetoUml) => string;
  dicas: (p: ProjetoUml) => string[];
}

/* As dicas do que sobra dizem por que não; as do que falta, onde olhar. */
const DICA_DO_ATOR_A_MAIS: Record<string, string> = {
  Barraca: 'Barraca não usa o sistema: é uma das coisas que ele empresta. Ator é quem age, de fora.',
  Material: 'Material não usa o sistema: é o que ele guarda. Ator é quem age, de fora.',
  'Empréstimo': 'Empréstimo é o que o sistema registra, e não alguém que o usa.',
  'Gravar no banco de dados': 'Gravar no banco de dados é o sistema por dentro, e não alguém que o usa.',
  '(sem nome)': 'Há um ator sem nome: clique nele e escolha, no painel Propriedades, quem ele é.',
};
const dicaDoAtorAMais = (n: string) => DICA_DO_ATOR_A_MAIS[n]
  ?? `"${n}" é uma ação, e não alguém. Ator é quem usa o sistema; o que ele faz é outra peça da paleta.`;

const DICA_DO_CASO_A_MAIS: Record<string, string> = {
  'Empréstimo': 'Caso de uso é o que o ator faz, e se escreve com verbo. "Empréstimo" é o nome de uma coisa.',
  'Gravar no banco de dados': 'Gravar no banco é o sistema por dentro. O diagrama de casos de uso mostra o que o ator faz, e não como o sistema guarda.',
  Barraca: 'Barraca é uma coisa, e não uma ação: o caso de uso se escreve com verbo.',
  Material: 'Material é uma coisa, e não uma ação: o caso de uso se escreve com verbo.',
  '(sem nome)': 'Há um caso de uso sem nome: clique na elipse e escolha o que ela é no painel Propriedades.',
};
const dicaDoCasoAMais = (n: string) => DICA_DO_CASO_A_MAIS[n]
  ?? `${n} é alguém, e não uma ação. O caso de uso é o que a pessoa faz; ela mesma é outra peça da paleta.`;

const atoresMalPostos = (p: ProjetoUml) => p.casos.elementos.filter(e => e.tipo === 'ator' && dentroDoSistema(e));
const casosMalPostos = (p: ProjetoUml) => p.casos.elementos.filter(e => e.tipo === 'caso' && !dentroDoSistema(e));

const DICA_DA_CLASSE_A_MAIS: Record<string, string> = {
  Almoxarife: 'O pedido não manda guardar nada do almoxarife: ele usa o sistema, e já é ator no outro diagrama.',
  Lanterna: 'Lanterna é um material: um objeto da classe Material, como a barraca. Classe é o molde, e não cada coisa.',
  'Data de devolução': 'A data de devolução é uma informação que alguma classe guarda: atributo, e não classe.',
  '(sem nome)': 'Há uma classe sem nome: clique nela e escolha o nome no painel Propriedades.',
};
const dicaDaClasseAMais = (n: string) => DICA_DA_CLASSE_A_MAIS[n] ?? `${n} não está no que o sistema guarda.`;

/* As dicas dos membros perguntam pelo que o pedido diz de cada um, e não dizem a classe certa. */
const dicaDoMembroAMais = (lido: string) => {
  const [classe, membro] = lido.split('.');
  return `${membro} está em ${classe}. Releia "O que o sistema guarda" e "O que o sistema sabe fazer": de quem o pedido diz que isso é?`;
};
const dicaDoMembroQueFalta = (lido: string) => {
  const [classe] = lido.split('.');
  return `Falta alguma coisa em ${classe}: releia o que o pedido diz que o sistema guarda e sabe fazer de cada ${classe.toLowerCase()}.`;
};

const temSemNome = (lido: string) => lido.includes('(sem nome)') || lido.startsWith('(');

const dicaDaLinhaDosCasosAMais = (l: string) =>
  l.startsWith('(linha') ? 'Uma linha perdeu uma das pontas: apague-a.'
    : l.startsWith('(') ? 'Uma linha liga duas peças do mesmo tipo: no diagrama de casos de uso, a linha vai de um ator a um caso de uso.'
      : temSemNome(l) ? 'Uma linha chega em quem não tem nome: dê nome a ele, ou apague a linha.'
        : `A linha ${l.replace(' → ', ' — ')} não está no pedido: ele diz que é essa pessoa que faz isso?`;

const dicaDaAssociacaoAMais = (lido: string) =>
  lido === par('Desbravador', 'Material')
    ? 'Desbravador e Material não se ligam direto: onde ficaria a data de saída? Quem liga os dois é o empréstimo.'
    : temSemNome(lido)
      ? 'Uma linha chega numa classe sem nome: dê nome à classe, ou apague a linha.'
      : `A linha ${lido} não está no pedido: releia "As regras".`;
const dicaDaAssociacaoQueFalta = (lido: string) =>
  `Falta uma ligação entre ${lido.replace(' — ', ' e ')}: releia "As regras" — de quem cada empréstimo é?`;

/* As pontas: a pergunta que decide cada uma, sem a resposta. */
const PONTAS: { perto: string; outra: string; certa: Multiplicidade; dica: string }[] = [
  { perto: 'Desbravador', outra: 'Empréstimo', certa: '1',
    dica: 'Na ponta do Desbravador, na linha que vem do Empréstimo: de quantos desbravadores é um empréstimo?' },
  { perto: 'Empréstimo', outra: 'Desbravador', certa: '*',
    dica: 'Na ponta do Empréstimo, na linha que vem do Desbravador: quantos empréstimos um desbravador pode ter — e quem acabou de entrar no clube?' },
  { perto: 'Material', outra: 'Empréstimo', certa: '1',
    dica: 'Na ponta do Material, na linha que vem do Empréstimo: de quantos materiais é um empréstimo?' },
  { perto: 'Empréstimo', outra: 'Material', certa: '*',
    dica: 'Na ponta do Empréstimo, na linha que vem do Material: quantas vezes um material pode ser emprestado — e o que acabou de chegar?' },
];

const exatamente = (postos: readonly string[], certos: readonly string[]) =>
  postos.length === certos.length && certos.every(c => postos.includes(c));

export const METAS_DA_UML: MetaDaUml[] = [
  {
    id: 'atores',
    titulo: 'Pôr os três atores, fora do sistema',
    detalhe: 'O pedido diz quem usa o sistema. Cada pessoa vira um ator — o boneco —, do lado de fora da fronteira.',
    onde: 'Aba Casos de uso › Paleta › Ator, e o painel Propriedades',
    passos: [
      'Na aba Casos de uso, clique em Ator na paleta: o boneco aparece fora do retângulo.',
      'No painel Propriedades, escolha o nome dele entre os termos do pedido.',
      'Releia "Quem usa o sistema": são três pessoas. Ponha um boneco para cada uma.',
      'Ator fica fora do retângulo do sistema: se ele entrou, arraste-o para fora.',
    ],
    feita: p => exatamente(nomesDo(p.casos, 'ator'), ATORES) && !atoresMalPostos(p).length,
    andamento: p => {
      const conta = contaDoDesenho(nomesDo(p.casos, 'ator'), ATORES, 'nenhum ator ainda');
      const dentro = atoresMalPostos(p).length;
      return dentro ? `${conta}; ${dentro} dentro do sistema` : conta;
    },
    dicas: p => [
      ...dicasDoDesenho(nomesDo(p.casos, 'ator'), ATORES, dicaDoAtorAMais,
        () => 'Falta um ator: releia "Quem usa o sistema" — são três pessoas.',
        n => `O ator ${n} aparece mais de uma vez: cada pessoa entra no diagrama uma vez só, ligada a tudo o que ela faz.`),
      ...atoresMalPostos(p).map(e => `O ator ${e.nome ?? 'sem nome'} está dentro do retângulo: ator é quem usa de fora, e fica do lado de fora.`),
    ],
  },
  {
    id: 'casos',
    titulo: 'Pôr os cinco casos de uso, dentro do sistema',
    detalhe: 'Cada coisa que alguém faz no sistema é um caso de uso: uma elipse, escrita com verbo, dentro da fronteira.',
    onde: 'Aba Casos de uso › Paleta › Caso de uso, e o painel Propriedades',
    passos: [
      'Clique em Caso de uso na paleta: a elipse aparece dentro do retângulo.',
      'No painel Propriedades, escolha o que ela é entre os termos do pedido.',
      'Releia "Quem usa o sistema" e conte os verbos: cada um é um caso de uso.',
      'O caso de uso se escreve com verbo. Coisa que o sistema guarda não é caso de uso.',
    ],
    feita: p => exatamente(nomesDo(p.casos, 'caso'), CASOS) && !casosMalPostos(p).length,
    andamento: p => {
      const conta = contaDoDesenho(nomesDo(p.casos, 'caso'), CASOS, 'nenhum caso de uso ainda');
      const fora = casosMalPostos(p).length;
      return fora ? `${conta}; ${fora} fora do sistema` : conta;
    },
    dicas: p => [
      ...dicasDoDesenho(nomesDo(p.casos, 'caso'), CASOS, dicaDoCasoAMais,
        () => 'Falta um caso de uso: releia "Quem usa o sistema" e conte os verbos.',
        n => `O caso de uso "${n}" aparece mais de uma vez: uma elipse basta, e várias linhas podem chegar a ela.`),
      ...casosMalPostos(p).map(e => `O caso de uso "${e.nome ?? 'sem nome'}" está fora do retângulo: o que o sistema faz fica dentro dele.`),
    ],
  },
  {
    id: 'quem-faz',
    titulo: 'Ligar cada ator ao que ele faz',
    detalhe: 'Uma linha entre o ator e o caso de uso diz que ele faz aquilo. Só as que o pedido diz.',
    onde: 'Ferramenta Ligar, na barra de cima',
    passos: [
      'Escolha Ligar, toque no ator e depois no caso de uso que ele faz.',
      'Releia "Quem usa o sistema" frase por frase: cada verbo é uma linha.',
      'Para tirar uma linha errada, toque nela e use Excluir.',
    ],
    /* Os cinco pares, e só eles: com "contém", ligar todo ator a todo caso de
       uso passaria, e o diagrama diria que o diretor registra devolução. */
    feita: p => exatamente(linhasDosCasos(p.casos), QUEM_FAZ_LIDO),
    andamento: p => contaDoDesenho(linhasDosCasos(p.casos), QUEM_FAZ_LIDO, 'nenhuma linha ainda'),
    dicas: p => dicasDoDesenho(linhasDosCasos(p.casos), QUEM_FAZ_LIDO, dicaDaLinhaDosCasosAMais,
      l => `Falta uma linha saindo de ${l.split(' → ')[0]}: releia o que o pedido diz que essa pessoa faz.`,
      () => 'Há duas linhas entre o mesmo ator e o mesmo caso de uso: uma basta.'),
  },
  {
    id: 'classes',
    titulo: 'Criar as três classes',
    detalhe: 'O diagrama de classes mostra o que o sistema guarda. Cada tipo de coisa guardada é uma classe.',
    onde: 'Aba Classes › Paleta › Classe, e o painel Propriedades',
    passos: [
      'Na aba Classes, clique em Classe na paleta.',
      'No painel Propriedades, escolha o nome entre os termos do pedido.',
      'Releia "O que o sistema guarda": cada "de cada…" é uma classe.',
      'Classe é o molde. Barraca e lanterna são materiais, e não classes novas.',
    ],
    feita: p => exatamente(nomesDo(p.classes, 'classe'), CLASSES),
    andamento: p => contaDoDesenho(nomesDo(p.classes, 'classe'), CLASSES, 'nenhuma classe ainda'),
    dicas: p => dicasDoDesenho(nomesDo(p.classes, 'classe'), CLASSES, dicaDaClasseAMais,
      () => 'Falta uma classe: releia "O que o sistema guarda" — são três "de cada".',
      n => `A classe ${n} aparece mais de uma vez: cada classe é um molde só.`),
  },
  {
    id: 'membros',
    titulo: 'Pôr cada atributo e cada método na sua classe',
    detalhe: 'A caixa da classe tem três partes: o nome, os atributos — o que ela guarda — e os métodos — o que ela sabe fazer.',
    onde: 'Aba Classes › painel Propriedades da classe',
    passos: [
      'Clique numa classe e marque, em Atributos, o que o pedido diz que ela guarda.',
      'Marque, em Métodos, o que o pedido diz que ela sabe fazer.',
      'O nome aparece em duas classes: o desbravador tem nome, e o material também.',
      'Uma classe pode não ter método nenhum: o pedido não diz que o desbravador sabe fazer alguma coisa.',
    ],
    feita: p => CLASSES.every(c => classeChamada(p.classes, c)) && exatamente(membrosLidos(p.classes), MEMBROS_CERTOS),
    andamento: p => contaDoDesenho(membrosLidos(p.classes), MEMBROS_CERTOS, 'nenhum atributo nem método ainda'),
    dicas: p => dicasDoDesenho(membrosLidos(p.classes), MEMBROS_CERTOS, dicaDoMembroAMais, dicaDoMembroQueFalta,
      () => 'Há duas classes com o mesmo nome, e o que está em uma não conta na outra: fique com uma só.'),
  },
  {
    id: 'associacoes',
    titulo: 'Ligar as classes que se ligam',
    detalhe: 'Uma linha entre duas classes diz que uma conhece a outra. Releia as regras: cada empréstimo é de quem?',
    onde: 'Aba Classes › ferramenta Ligar',
    passos: [
      'Escolha Ligar, toque numa classe e depois na outra.',
      'Releia "As regras": o empréstimo é de um desbravador e de um material.',
      'Desbravador e material não se ligam direto: é o empréstimo que guarda a data em que um levou o outro.',
    ],
    feita: p => exatamente(associacoesLidas(p.classes), ASSOCIACOES_CERTAS),
    andamento: p => contaDoDesenho(associacoesLidas(p.classes), ASSOCIACOES_CERTAS, 'nenhuma linha ainda'),
    dicas: p => dicasDoDesenho(associacoesLidas(p.classes), ASSOCIACOES_CERTAS, dicaDaAssociacaoAMais, dicaDaAssociacaoQueFalta,
      l => `Há duas linhas entre ${l.replace(' — ', ' e ')}: uma basta.`),
  },
  {
    id: 'multiplicidade',
    titulo: 'Escrever a multiplicidade nas pontas',
    detalhe: 'Perto de cada classe, a linha diz quantos daquela classe há para um da outra: 1, 0..1, * (nenhum ou muitos) ou 1..* (um ou muitos).',
    onde: 'Aba Classes › toque na linha › painel Propriedades',
    passos: [
      'Toque numa linha entre duas classes: o painel mostra as duas pontas.',
      'Para cada ponta, pergunte: para um da outra classe, quantos destes podem existir?',
      'Releia "As regras": é ali que o pedido diz quantos de cada lado — e se pode ser nenhum.',
    ],
    feita: p => PONTAS.every(x => multiplicidadeNaPonta(p.classes, x.perto, x.outra) === x.certa),
    andamento: p => andamentoDaClassificacao(PONTAS.map(x => {
      const m = multiplicidadeNaPonta(p.classes, x.perto, x.outra);
      return acerto(m ?? null, m === x.certa);
    })),
    dicas: p => dicasDaClassificacao(PONTAS.map(x => {
      const m = multiplicidadeNaPonta(p.classes, x.perto, x.outra);
      return [acerto(m ?? null, m === x.certa), x.dica] as const;
    })),
  },
];

/** O que se diz ao examinador apontando para cada diagrama — a fase de cada um, que é o requisito. */
export function roteiroDaUml(): string[] {
  return [
    'O diagrama de casos de uso é da fase de requisitos: mostra à diretoria quem usa o sistema e para quê, sem nada técnico.',
    `Os atores — ${ATORES.join(', ')} — ficam fora do retângulo; os casos de uso, dentro.`,
    'O diagrama de classes é da análise e do projeto: mostra a quem vai programar o que o sistema guarda e como as coisas se ligam.',
    'Cada empréstimo é de um desbravador e de um material: por isso o 1 perto deles e o * perto do empréstimo.',
    'Desbravador e material não se ligam direto: quem liga os dois é o empréstimo, que guarda as datas.',
  ];
}
