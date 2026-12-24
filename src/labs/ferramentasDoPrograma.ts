/**
 * HM079 requisito 8 — escolher um programa, dizer por quê, e demonstrar cinco
 * atalhos e vinte ferramentas.
 *
 * ── Duas partes, e cada uma no seu lugar ──────────────────────────────────
 * A escolha é de um programa **de verdade**, o que a pessoa usaria em casa ou
 * no clube, e mora num caderno da plataforma: nenhum editor tem onde guardar
 * por que foi escolhido. A demonstração acontece no editor da plataforma, que
 * segue o arranjo e as letras comuns aos programas vetoriais — o dono da
 * plataforma decidiu assim, e a teoria do módulo 4 avisa que cada programa
 * tem a sua lista.
 *
 * ── O que conta é o efeito ───────────────────────────────────────────────
 * Ferramenta conta quando faz alguma coisa no desenho, e atalho conta quando
 * age: o editor avisa por `aoUsar` e `aoAtalho` só nessa hora. Contar o clique
 * na coluna daria vinte ferramentas a quem passou o mouse por elas, que é o
 * "clicar no botão e não fazer nada" que a teoria diz não mostrar nada.
 *
 * ── A justificativa se confere pelo que dá para conferir ─────────────────
 * Gosto não se mede. O que se mede é se cada critério marcado aparece no
 * texto, e se o texto não afirma do programa o que ele não é: escrever que o
 * Illustrator é gratuito, ou que o CorelDRAW roda no Linux do clube, é o erro
 * que o examinador pegaria, e a lição pega antes.
 */

import { contarPalavras } from './redacaoGuiada';

export type ProgramaVetorial = 'inkscape' | 'illustrator' | 'coreldraw' | 'affinity';

export interface DadosDoPrograma {
  id: ProgramaVetorial;
  nome: string;
  /** Quanto custa, como a pessoa diria. */
  custo: string;
  gratuito: boolean;
  sistemas: string;
  roda: { windows: boolean; macos: boolean; linux: boolean };
  formato: string;
  idioma: string;
  quemUsa: string;
}

/*
  Os quatro de que a teoria fala, com o que vale no fim de 2026. O Affinity é
  da Canva desde 2024 e virou um programa só, gratuito, no fim de 2025 — a
  primeira versão desta tabela o chamava de pago, que era verdade um ano antes.
  Fato de programa envelhece: quem mexer aqui confere na página do produto.
*/
export const PROGRAMAS: DadosDoPrograma[] = [
  {
    id: 'inkscape', nome: 'Inkscape', custo: 'Gratuito, de código aberto', gratuito: true,
    sistemas: 'Windows, macOS e Linux', roda: { windows: true, macos: true, linux: true },
    formato: 'SVG; exporta PDF, EPS e PNG', idioma: 'Em português', quemUsa: 'Quem estuda, ONGs, clubes, artistas independentes',
  },
  {
    id: 'illustrator', nome: 'Adobe Illustrator', custo: 'Pago, por assinatura mensal ou anual', gratuito: false,
    sistemas: 'Windows e macOS', roda: { windows: true, macos: true, linux: false },
    formato: 'AI; exporta SVG, PDF e EPS', idioma: 'Em português', quemUsa: 'Agências e estúdios de design',
  },
  {
    id: 'coreldraw', nome: 'CorelDRAW', custo: 'Pago, por assinatura ou licença', gratuito: false,
    sistemas: 'Windows e macOS', roda: { windows: true, macos: true, linux: false },
    formato: 'CDR; exporta SVG, PDF, EPS e AI', idioma: 'Em português', quemUsa: 'Gráficas e comunicação visual no Brasil',
  },
  {
    id: 'affinity', nome: 'Affinity', custo: 'Gratuito, com conta da Canva', gratuito: true,
    sistemas: 'Windows e macOS', roda: { windows: true, macos: true, linux: false },
    formato: 'AF; exporta SVG, PDF, EPS e PNG', idioma: 'Em português', quemUsa: 'Designers que trabalham sozinhos e pequenos estúdios',
  },
];

export type Criterio = 'custo' | 'computador' | 'formato' | 'idioma' | 'desenho';

export interface DadosDoCriterio {
  id: Criterio;
  nome: string;
  pergunta: string;
  /** O vocabulário com que o critério aparece num texto: sem nenhuma destas palavras, ele foi marcado e não explicado. */
  palavras: RegExp;
}

/* As cinco perguntas da teoria do módulo 4, na mesma ordem. */
export const CRITERIOS: DadosDoCriterio[] = [
  { id: 'custo', nome: 'Quanto custa', pergunta: 'Dá para usar sem pagar, ou alguém vai pagar a licença?', palavras: /\b(grat[ui]+t[oa]|gr[áa]tis|de gra[çc]a|pag[oa]r?|pre[çc]o|cust[oa]|assinatura|licen[çc]a|dinheiro|caro|barato)\b/i },
  { id: 'computador', nome: 'Em que computador roda', pergunta: 'Roda no computador de casa ou do clube?', palavras: /\b(windows|mac|macos|linux|computador|notebook|sistema|roda|instala)/i },
  { id: 'formato', nome: 'Com quem o arquivo conversa', pergunta: 'A gráfica, o site ou quem vai receber abre o arquivo?', palavras: /\b(svg|ai|cdr|eps|pdf|png|formato|arquivo|gr[áa]fica|site|imprimir|impress)/i },
  { id: 'idioma', nome: 'Idioma e tutoriais', pergunta: 'Está em português? Há vídeos e tutoriais fáceis de achar?', palavras: /\b(portugu[êe]s|idioma|ingl[êe]s|tutoria|v[íi]deo|aprender|ajuda)/i },
  { id: 'desenho', nome: 'O que se vai desenhar', pergunta: 'Emblema, cartaz, ilustração, ou tela de aplicativo?', palavras: /\b(emblema|cartaz|logo|logotipo|ilustra|desenh|banner|faixa|camiseta|adesivo|[íi]cone)/i },
];

export interface Escolha {
  programa: ProgramaVetorial | null;
  criterios: Criterio[];
  porque: string;
}

export const ESCOLHA_VAZIA: Escolha = { programa: null, criterios: [], porque: '' };

/** O mínimo de palavras para a justificativa dizer alguma coisa sobre cada critério marcado. */
export const PALAVRAS_DO_PORQUE = 25;

/**
 * O que falta na escolha, cada falta numa frase que diz onde mexer.
 *
 * Lista vazia é escolha justificada. As duas conferências de fato — o custo e
 * o computador — só olham o que o texto **afirma**: dizer que o Illustrator é
 * pago e por isso não serve é justificar a escolha de outro, e é bom.
 */
export function faltasDaEscolha(e: Escolha): string[] {
  const faltas: string[] = [];
  const p = PROGRAMAS.find(x => x.id === e.programa);
  if (!p) return ['Escolha o programa que você usaria.'];
  if (e.criterios.length < 2) faltas.push('Marque pelo menos dois critérios que pesaram na escolha.');
  const texto = e.porque;
  const n = contarPalavras(texto);
  if (n < PALAVRAS_DO_PORQUE) faltas.push(`Escreva por que, com pelo menos ${PALAVRAS_DO_PORQUE} palavras (agora são ${n}).`);
  const nomeCurto = p.nome.replace(/^Adobe /, '');
  if (!new RegExp(nomeCurto.normalize('NFD').replace(/[̀-ͯ]/g, ''), 'i').test(texto.normalize('NFD').replace(/[̀-ͯ]/g, ''))) {
    faltas.push(`Diga o nome do programa no texto: "escolhi o ${nomeCurto} porque…".`);
  }
  for (const c of e.criterios) {
    const d = CRITERIOS.find(x => x.id === c)!;
    if (!d.palavras.test(texto)) faltas.push(`Você marcou "${d.nome}", e o texto não fala disso.`);
  }
  const afirmaGratis = /\b(é|e|ele é|por ser|porque é|que é)\s+(grat[ui]+t[oa]|gr[áa]tis|de gra[çc]a)\b/i.test(texto);
  if (afirmaGratis && !p.gratuito && !/\b(n[ãa]o|nem)\s+(é|e)\s+(grat|gr[áa]t|de gra)/i.test(texto)) {
    faltas.push(`O ${p.nome} não é gratuito: ${p.custo.toLowerCase()}. Confira na tabela.`);
  }
  if (/\blinux\b/i.test(texto) && !p.roda.linux && !/\b(n[ãa]o|nem)\s+(roda|funciona|instala)[^.]{0,20}linux/i.test(texto)) {
    faltas.push(`O ${p.nome} não roda no Linux: ${p.sistemas}. Se o computador do clube é Linux, isso pesa contra.`);
  }
  return faltas;
}

/* ── As ferramentas ───────────────────────────────────────────────────────── */

export type FamiliaDeFerramenta = 'escolher' | 'desenhar' | 'pintar' | 'transformar' | 'combinar';

export const NOME_DA_FAMILIA: Record<FamiliaDeFerramenta, string> = {
  escolher: 'Escolher e ver', desenhar: 'Desenhar', pintar: 'Pintar', transformar: 'Transformar', combinar: 'Combinar',
};

export interface FerramentaQueConta {
  nome: string;
  familia: FamiliaDeFerramenta;
  /** Os nomes que o editor avisa por `aoUsar` e que contam como esta ferramenta. */
  usos: string[];
  /** Como se mostra, em uma frase: onde está e o que fazer até ela agir. */
  como: string;
}

/*
  As famílias são as da teoria do módulo 4. Unir, subtrair e intersectar são
  uma ferramenta só, a de combinar formas, como o painel Pathfinder é um só
  no Illustrator: contadas como três, encheriam a lista com o mesmo gesto.
  Agrupar e desagrupar também. Exportar fica de fora: é comando de arquivo, e
  não ferramenta de desenho.
*/
export const FERRAMENTAS_QUE_CONTAM: FerramentaQueConta[] = [
  { nome: 'Selecionar', familia: 'escolher', usos: ['Selecionar'], como: 'V, e arraste uma peça para outro lugar.' },
  { nome: 'Editar nós', familia: 'escolher', usos: ['Editar nós'], como: 'A, escolha um caminho e arraste um dos nós.' },
  { nome: 'Prancheta', familia: 'escolher', usos: ['Prancheta'], como: 'Shift+O, e arraste o canto da prancha.' },
  { nome: 'Mão', familia: 'escolher', usos: ['Mão'], como: 'H, ou segure o Espaço, e arraste a mesa.' },
  { nome: 'Zoom', familia: 'escolher', usos: ['Zoom'], como: 'Z, e clique na prancha; com Alt, afasta.' },
  { nome: 'Guias', familia: 'escolher', usos: ['Guias'], como: 'Puxe uma guia da régua de cima ou da esquerda.' },
  { nome: 'Caneta', familia: 'desenhar', usos: ['Caneta'], como: 'P, clique para pôr nós e Enter para terminar.' },
  { nome: 'Curvatura', familia: 'desenhar', usos: ['Curvatura'], como: 'Shift+~, clique por onde a linha passa.' },
  { nome: 'Lápis', familia: 'desenhar', usos: ['Lápis'], como: 'N, e risque arrastando.' },
  { nome: 'Pincel', familia: 'desenhar', usos: ['Pincel'], como: 'B, e pinte arrastando.' },
  { nome: 'Linha', familia: 'desenhar', usos: ['Linha'], como: 'Barra invertida, e arraste de uma ponta à outra.' },
  { nome: 'Retângulo', familia: 'desenhar', usos: ['Retângulo'], como: 'R, e arraste na prancha.' },
  { nome: 'Elipse', familia: 'desenhar', usos: ['Elipse'], como: 'E, e arraste na prancha; com Shift, sai um círculo.' },
  { nome: 'Triângulo', familia: 'desenhar', usos: ['Triângulo'], como: 'Na coluna de ferramentas, e arraste na prancha.' },
  { nome: 'Polígono', familia: 'desenhar', usos: ['Polígono'], como: 'Na coluna de ferramentas, e arraste na prancha.' },
  { nome: 'Estrela', familia: 'desenhar', usos: ['Estrela'], como: 'Na coluna de ferramentas, e arraste na prancha.' },
  { nome: 'Texto', familia: 'desenhar', usos: ['Texto'], como: 'T, e clique na prancha.' },
  { nome: 'Cor de preenchimento', familia: 'pintar', usos: ['Preenchimento'], como: 'Com uma forma escolhida, mude o Preenchimento em Propriedades.' },
  { nome: 'Cor e espessura do traço', familia: 'pintar', usos: ['Traço'], como: 'Com uma forma escolhida, mude a cor ou a espessura do traço.' },
  { nome: 'Conta-gotas', familia: 'pintar', usos: ['Conta-gotas'], como: 'Escolha a peça que recebe a cor, I, e clique na peça de onde ela vem.' },
  { nome: 'Copiar estilo', familia: 'pintar', usos: ['Copiar estilo'], como: 'Editar › Copiar estilo numa peça, e Colar estilo em outra.' },
  { nome: 'Girar', familia: 'transformar', usos: ['Girar'], como: 'Escolha uma forma, Girar, e arraste em volta dela.' },
  { nome: 'Refletir', familia: 'transformar', usos: ['Refletir'], como: 'Escolha uma forma, O, e clique.' },
  { nome: 'Escala', familia: 'transformar', usos: ['Escala'], como: 'Escolha uma forma, S, e arraste para longe do centro.' },
  { nome: 'Alinhar', familia: 'transformar', usos: ['Alinhar'], como: 'Escolha duas peças e um dos botões de alinhar, em cima.' },
  { nome: 'Distribuir', familia: 'transformar', usos: ['Distribuir'], como: 'Escolha três peças e Distribuir, em cima.' },
  { nome: 'Tesoura', familia: 'transformar', usos: ['Tesoura'], como: 'Escolha um caminho, C, e clique num nó.' },
  { nome: 'Borracha', familia: 'transformar', usos: ['Borracha'], como: 'Shift+E, e arraste por cima de uma forma preenchida.' },
  { nome: 'Agrupar e desagrupar', familia: 'combinar', usos: ['Agrupar', 'Desagrupar'], como: 'Escolha duas peças e Ctrl+G.' },
  { nome: 'Combinar formas', familia: 'combinar', usos: ['Unir', 'Subtrair', 'Intersectar'], como: 'Escolha duas formas e Unir, Subtrair ou Intersectar, em cima.' },
  { nome: 'Organizar a pilha', familia: 'combinar', usos: ['Organizar'], como: 'Escolha uma peça e Trazer para frente ou Enviar para trás.' },
  { nome: 'Converter em curvas', familia: 'combinar', usos: ['Converter em curvas'], como: 'Escolha uma forma ou um texto, e Objeto › Converter em curvas.' },
  { nome: 'Simplificar caminho', familia: 'transformar', usos: ['Simplificar'], como: 'Escolha um traço de lápis e Objeto › Simplificar caminho.' },
];

/** As ferramentas que já contam, pelo que o editor avisou. */
export function ferramentasMostradas(usos: readonly string[]): FerramentaQueConta[] {
  const vistos = new Set(usos);
  return FERRAMENTAS_QUE_CONTAM.filter(f => f.usos.some(u => vistos.has(u)));
}

export const FERRAMENTAS_PEDIDAS = 20;
export const ATALHOS_PEDIDOS = 5;

/* ── Os atalhos ───────────────────────────────────────────────────────────── */

export interface AtalhoQueConta {
  /** Os nomes que o editor avisa por `aoAtalho` e que contam como este. */
  teclas: string[];
  escrito: string;
  faz: string;
}

/*
  Desfazer e refazer são dois atalhos; as duas teclas de refazer são uma.
  Cada letra de ferramenta é um atalho: é o tipo de atalho que a teoria diz
  mudar de programa para programa, e mostrar cinco delas é mostrar cinco.
*/
export const ATALHOS_QUE_CONTAM: AtalhoQueConta[] = [
  { teclas: ['Ctrl+Z'], escrito: 'Ctrl + Z', faz: 'desfaz o último passo' },
  { teclas: ['Ctrl+Shift+Z', 'Ctrl+Y'], escrito: 'Ctrl + Y', faz: 'refaz o que foi desfeito' },
  { teclas: ['Ctrl+C'], escrito: 'Ctrl + C', faz: 'copia o que está escolhido' },
  { teclas: ['Ctrl+X'], escrito: 'Ctrl + X', faz: 'recorta' },
  { teclas: ['Ctrl+V'], escrito: 'Ctrl + V', faz: 'cola' },
  { teclas: ['Ctrl+D'], escrito: 'Ctrl + D', faz: 'duplica' },
  { teclas: ['Ctrl+A'], escrito: 'Ctrl + A', faz: 'escolhe tudo da prancha' },
  { teclas: ['Ctrl+G'], escrito: 'Ctrl + G', faz: 'agrupa' },
  { teclas: ['Ctrl+Shift+G'], escrito: 'Ctrl + Shift + G', faz: 'desagrupa' },
  { teclas: ['Delete'], escrito: 'Delete', faz: 'apaga o que está escolhido' },
  { teclas: ['Setas'], escrito: 'Setas', faz: 'empurram a peça um ponto' },
  { teclas: ['Shift+setas'], escrito: 'Shift + setas', faz: 'empurram dez pontos' },
  { teclas: ['Ctrl+R'], escrito: 'Ctrl + R', faz: 'mostra e esconde as réguas' },
  { teclas: ['Ctrl++', 'Ctrl+-', 'Ctrl+0'], escrito: 'Ctrl + mais e Ctrl + menos', faz: 'aproximam e afastam' },
  { teclas: ['Esc'], escrito: 'Esc', faz: 'solta a seleção' },
  { teclas: ['Enter'], escrito: 'Enter', faz: 'termina o caminho da caneta' },
  { teclas: ['Shift+clique'], escrito: 'Shift + clique', faz: 'soma uma peça à seleção' },
  { teclas: ['Shift+arraste'], escrito: 'Shift + arrastar', faz: 'desenha a forma sem esticar' },
  { teclas: ['Alt+clique'], escrito: 'Alt + clique', faz: 'afasta com o zoom, reflete de cima para baixo' },
  { teclas: ['Espaço+arraste'], escrito: 'Espaço + arrastar', faz: 'move a vista sem trocar de ferramenta' },
  ...(['V', 'A', 'P', 'N', 'T', '\\', 'R', 'E', 'B', 'C', 'S', 'I', 'H', 'Z', 'O', 'Shift+E', 'Shift+O', 'Shift+~'].map(t => ({
    teclas: [t], escrito: t === '\\' ? 'Barra invertida' : t.replace('+', ' + '), faz: 'escolhe uma ferramenta',
  }))),
];

export function atalhosMostrados(teclas: readonly string[]): AtalhoQueConta[] {
  const vistos = new Set(teclas);
  return ATALHOS_QUE_CONTAM.filter(a => a.teclas.some(t => vistos.has(t)));
}

/* ── As tarefas ───────────────────────────────────────────────────────────── */

export interface Demonstracao {
  escolha: Escolha;
  usos: string[];
  atalhos: string[];
}

export const DEMONSTRACAO_VAZIA: Demonstracao = { escolha: ESCOLHA_VAZIA, usos: [], atalhos: [] };

export interface MetaDaDemonstracao {
  id: string;
  titulo: string;
  detalhe: string;
  onde: string;
  passos: string[];
  feita: (d: Demonstracao) => boolean;
  andamento: (d: Demonstracao) => string | undefined;
  dicas: (d: Demonstracao) => string[];
}

export const METAS_DA_DEMONSTRACAO: MetaDaDemonstracao[] = [
  {
    id: 'programa',
    titulo: 'Escolher o programa e dizer por quê',
    detalhe: 'O programa de verdade que você usaria, com os critérios que pesaram.',
    onde: 'No caderno',
    passos: [
      'Abra o caderno pelo painel de tarefas.',
      'Leia a tabela dos quatro programas e escolha o que você usaria em casa ou no clube.',
      'Marque pelo menos dois critérios que pesaram.',
      `Escreva o porquê, com pelo menos ${PALAVRAS_DO_PORQUE} palavras, dizendo o nome do programa e falando de cada critério marcado.`,
    ],
    feita: d => faltasDaEscolha(d.escolha).length === 0,
    andamento: d => {
      const f = faltasDaEscolha(d.escolha);
      return d.escolha.programa && f.length > 0 ? `${f.length === 1 ? 'Falta 1 coisa' : `Faltam ${f.length} coisas`}` : undefined;
    },
    /* Cada falta é uma dica: diz onde mexer e não escreve o texto por ninguém. */
    dicas: d => (d.escolha.programa ? faltasDaEscolha(d.escolha) : []),
  },
  {
    id: 'atalhos',
    titulo: `Mostrar ${ATALHOS_PEDIDOS} atalhos`,
    detalhe: 'De teclado ou de mouse, cada um fazendo alguma coisa no desenho.',
    onde: 'No editor',
    passos: [
      'Escolha uma peça e aperte Ctrl + C e depois Ctrl + V: a cópia aparece.',
      'Empurre a cópia com as setas, e com Shift + setas.',
      'Aperte Ctrl + Z para desfazer.',
      'Troque de ferramenta pela letra: V, R, E ou P.',
      'Um atalho só conta quando age: Ctrl + C sem nada escolhido não copia nada.',
    ],
    feita: d => atalhosMostrados(d.atalhos).length >= ATALHOS_PEDIDOS,
    andamento: d => {
      const n = atalhosMostrados(d.atalhos).length;
      return n > 0 && n < ATALHOS_PEDIDOS ? `${n} de ${ATALHOS_PEDIDOS}` : undefined;
    },
    dicas: () => [],
  },
  {
    id: 'ferramentas',
    titulo: `Mostrar ${FERRAMENTAS_PEDIDAS} ferramentas`,
    detalhe: 'Cada uma fazendo alguma coisa: escolher a ferramenta e não usar não conta.',
    onde: 'No editor',
    passos: [
      'A lista do caderno diz, para cada ferramenta, onde ela está e o que fazer até ela agir.',
      'Comece pelas de desenhar: retângulo, elipse, estrela, caneta e lápis.',
      'Depois transforme o que desenhou: girar, refletir, escala, alinhar.',
      'Pinte com o preenchimento, o traço e o conta-gotas.',
      'A régua de cima e a da esquerda puxam guias.',
    ],
    feita: d => ferramentasMostradas(d.usos).length >= FERRAMENTAS_PEDIDAS,
    andamento: d => {
      const n = ferramentasMostradas(d.usos).length;
      return n > 0 && n < FERRAMENTAS_PEDIDAS ? `${n} de ${FERRAMENTAS_PEDIDAS}` : undefined;
    },
    dicas: () => [],
  },
];
