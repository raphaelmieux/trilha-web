/**
 * O projeto de vídeo digital da HM090 — requisito 13.3.
 *
 * "Fazer um projeto digital de vídeo digital, 100% de sua autoria." O vídeo
 * aqui é o que se grava com o celular e se monta num editor: as cenas que a
 * pessoa gravou ou fotografou, cortadas, postas em ordem, ligadas por uma
 * transição, com título e créditos. É o que o editor em `montagemDeVideo.ts`
 * monta, e nada sai do aparelho: os arquivos se abrem no navegador e o vídeo
 * exportado se grava nele.
 *
 * ── O que se confere ─────────────────────────────────────────────────────
 * - três cenas, pelo menos, na linha do tempo: com uma só não há montagem;
 * - duas delas aparadas. Gravação de celular começa com o dedo chegando no
 *   botão e acaba com a câmera virando para o chão, e cortar isso é a
 *   primeira coisa que qualquer edição faz;
 * - uma transição que não seja corte seco;
 * - um título no começo e os créditos no fim: é ali que a obra diz o nome
 *   dela e de quem a fez;
 * - de dez segundos a três minutos. Menos que isso não conta nada, e mais
 *   do que isso, na primeira montagem, é quase sempre o que faltou cortar;
 * - o vídeo exportado é o da versão final;
 * - e o caderno: as cenas foram você que gravou, quem aparece deixou, e a
 *   obra tem nome e uma frase do que ela conta.
 */

import {
  cenasAparadas, duracaoTotal, formatarTempo, montagemVazia, transicoesVisiveis, type Montagem,
} from './montagemDeVideo';

export type QuemApareceNoVideo = '' | 'ninguem' | 'com-licenca' | 'sem-licenca';

export const QUEM_APARECE_NO_VIDEO: { id: Exclude<QuemApareceNoVideo, ''>; nome: string }[] = [
  { id: 'ninguem', nome: 'Ninguém aparece no vídeo' },
  { id: 'com-licenca', nome: 'Aparece alguém, e a pessoa (ou os pais dela) deixou' },
  { id: 'sem-licenca', nome: 'Aparece alguém, e ainda não pedi licença' },
];

/* Forma que vai para o rascunho é `type`, e não `interface`: é a regra do jsonb. */
export type ContextoDoVideo = {
  montagem: Montagem;
  /** Conta cada mudança da montagem; o vídeo exportado guarda a conta de quando saiu. */
  versao: number;
  exportada: number | null;
  nomeDoArquivo: string;
  minha: boolean;
  quemAparece: QuemApareceNoVideo;
  titulo: string;
  sobre: string;
};

export const CENAS_PEDIDAS = 3;
export const APARADAS_PEDIDAS = 2;
export const MENOR_VIDEO = 10;
export const MAIOR_VIDEO = 180;
export const PALAVRAS_DO_SOBRE = 12;

export function contextoInicial(): ContextoDoVideo {
  return {
    montagem: montagemVazia(), versao: 0, exportada: null, nomeDoArquivo: '',
    minha: false, quemAparece: '', titulo: '', sobre: '',
  };
}

const palavras = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
const letras = (s: string) => s.normalize('NFD').replace(/[^a-zA-Z]/g, '').length;

/** O título: um letreiro com palavra que entra no primeiro segundo. */
export const titulo = (m: Montagem) =>
  m.letreiros.find(l => letras(l.texto) >= 2 && l.inicio < 1);

/**
 * Os créditos: um letreiro com palavra que fica na tela até o fim. Meio
 * segundo de folga, porque é a cena que se apara depois que se escreve o
 * crédito, e não o contrário — e o letreiro não é o título, a não ser que o
 * vídeo inteiro caiba nele.
 */
export function creditos(m: Montagem) {
  const total = duracaoTotal(m);
  const t = titulo(m);
  return m.letreiros.find(l => letras(l.texto) >= 2 && l !== t && l.inicio + l.duracao >= total - 0.5 && l.inicio < total);
}

/** O letreiro mais tardio que não chega ao fim: é o crédito que ficou para trás quando o vídeo cresceu. */
function creditoQueFicouParaTras(m: Montagem) {
  const total = duracaoTotal(m);
  const t = titulo(m);
  return m.letreiros
    .filter(l => letras(l.texto) >= 2 && l !== t && l.inicio + l.duracao < total - 0.5)
    .sort((a, b) => b.inicio - a.inicio)[0];
}

const partesDoCaderno = (ctx: ContextoDoVideo) => [
  { ok: ctx.minha, falta: 'No caderno, marque que foi você quem gravou ou fotografou cada cena: é a declaração que nenhum programa faz por ninguém.' },
  {
    ok: ctx.quemAparece === 'ninguem' || ctx.quemAparece === 'com-licenca',
    falta: ctx.quemAparece === 'sem-licenca'
      ? 'Aparecer num vídeo é escolha de quem aparece. Peça licença antes de entregar, ou troque a cena.'
      : 'No caderno, diga se aparece alguém no vídeo.',
  },
  { ok: letras(ctx.titulo) >= 2, falta: 'Dê um nome ao vídeo, no caderno. Obra sem nome é "aquele do acampamento".' },
  { ok: palavras(ctx.sobre).length >= PALAVRAS_DO_SOBRE, falta: `Conte em pelo menos ${PALAVRAS_DO_SOBRE} palavras o que o vídeo mostra e por que as cenas estão nessa ordem.` },
];

export interface MetaDoVideo {
  id: string;
  titulo: string;
  passos: string[];
  feita: (ctx: ContextoDoVideo) => boolean;
  andamento?: (ctx: ContextoDoVideo) => string | undefined;
  dicas?: (ctx: ContextoDoVideo) => string[];
}

export const METAS_DO_VIDEO: MetaDoVideo[] = [
  {
    id: 'cenas',
    titulo: `Montar ${CENAS_PEDIDAS} cenas suas na linha do tempo`,
    passos: [
      'Grave alguns trechos curtos com o celular, ou tire fotos: um passeio, uma atividade do clube, a natureza.',
      'Em Mídia do projeto, à esquerda, clique em Importar mídia… e escolha os arquivos. Eles não saem do seu aparelho.',
      'Clique no + de cada arquivo para pô-lo na linha do tempo, embaixo, na ordem em que a história acontece.',
      'Um vídeo comprido também vira várias cenas: divida-o com a Lâmina (C).',
    ],
    feita: ctx => ctx.montagem.cenas.length >= CENAS_PEDIDAS,
    andamento: ctx => `${Math.min(ctx.montagem.cenas.length, CENAS_PEDIDAS)} de ${CENAS_PEDIDAS} cenas`,
  },
  {
    id: 'aparar',
    titulo: `Cortar o que sobra em ${APARADAS_PEDIDAS} cenas`,
    passos: [
      'Clique numa cena da linha do tempo para selecioná-la.',
      'Arraste a borda da esquerda ou da direita da cena para dentro, ou escreva o Início e o Fim no painel Cena, à direita.',
      'Tire o começo em que a câmera ainda está chegando e o fim em que ela já está baixando.',
      'Numa foto, aparar é escolher quanto tempo ela fica na tela: mude a Duração.',
    ],
    feita: ctx => cenasAparadas(ctx.montagem).length >= APARADAS_PEDIDAS,
    andamento: ctx => `${Math.min(cenasAparadas(ctx.montagem).length, APARADAS_PEDIDAS)} de ${APARADAS_PEDIDAS} cenas aparadas`,
  },
  {
    id: 'transicao',
    titulo: 'Ligar duas cenas com uma transição',
    passos: [
      'Selecione a segunda cena, ou qualquer uma depois da primeira.',
      'No painel Cena, em Transição de entrada, escolha Dissolver ou Passar pelo preto.',
      'Ou use Sequência › Aplicar a transição padrão (Ctrl+D), que põe um dissolver de um segundo.',
      'Transição demais cansa: o corte seco é a regra, e a transição é para mudar de lugar ou de tempo.',
    ],
    feita: ctx => transicoesVisiveis(ctx.montagem).length > 0,
  },
  {
    id: 'letreiros',
    titulo: 'Abrir com um título e fechar com os créditos',
    passos: [
      'Escolha a ferramenta Texto (T) e clique na faixa de letreiros, em cima das cenas, no começo do vídeo.',
      'No painel Letreiro, escreva o nome do vídeo.',
      'Faça outro letreiro no fim com os créditos — "Gravado e editado por" e o seu nome —, e estique-o até o fim do vídeo.',
    ],
    feita: ctx => !!titulo(ctx.montagem) && !!creditos(ctx.montagem),
    andamento: ctx => `${[titulo(ctx.montagem), creditos(ctx.montagem)].filter(Boolean).length} de 2`,
    dicas: ctx => {
      const m = ctx.montagem;
      const dicas: string[] = [];
      if (!titulo(m)) {
        const tarde = m.letreiros.filter(l => letras(l.texto) >= 2).sort((a, b) => a.inicio - b.inicio)[0];
        dicas.push(tarde && tarde.inicio >= 1
          ? `O primeiro letreiro só entra em ${formatarTempo(tarde.inicio)}: o título é a primeira coisa que se vê. Leve o início dele para o zero.`
          : 'Falta o título: um letreiro com o nome do vídeo logo no começo.');
      }
      if (!creditos(m)) {
        const atras = creditoQueFicouParaTras(m);
        dicas.push(atras
          ? `O letreiro "${atras.texto.trim()}" termina em ${formatarTempo(atras.inicio + atras.duracao)}, e o vídeo vai até ${formatarTempo(duracaoTotal(m))}. Estique-o até o fim.`
          : 'Faltam os créditos: um letreiro no fim, que fique até o último instante, dizendo quem fez.');
      }
      return dicas;
    },
  },
  {
    id: 'duracao',
    titulo: `Deixar o vídeo entre ${MENOR_VIDEO} segundos e ${MAIOR_VIDEO / 60} minutos`,
    passos: [
      'A duração aparece embaixo do monitor, ao lado do tempo do indicador, e no pé da janela.',
      'Curto demais? Ponha mais uma cena, ou deixe as fotos mais tempo na tela.',
      'Comprido demais? Apare as cenas: quase sempre sobra começo e fim.',
    ],
    feita: ctx => {
      const d = duracaoTotal(ctx.montagem);
      return d >= MENOR_VIDEO && d <= MAIOR_VIDEO;
    },
    andamento: ctx => {
      const d = duracaoTotal(ctx.montagem);
      return d > 0 ? `${formatarTempo(d)} agora` : undefined;
    },
  },
  {
    id: 'exportar',
    titulo: 'Exportar o vídeo da versão final',
    passos: [
      'Abra Arquivo › Exportar vídeo… e dê um nome ao arquivo.',
      'A exportação toca o vídeo inteiro enquanto grava: deixe a aba aberta até acabar.',
      'Se mexer na montagem depois, exporte de novo: o arquivo baixado não muda sozinho.',
    ],
    feita: ctx => ctx.exportada !== null && ctx.exportada === ctx.versao && ctx.montagem.cenas.length >= CENAS_PEDIDAS,
    dicas: ctx => (ctx.exportada !== null && ctx.exportada !== ctx.versao
      ? ['Você mexeu na montagem depois de exportar: o arquivo baixado ficou com a versão antiga. Exporte de novo.']
      : []),
  },
  {
    id: 'caderno',
    titulo: 'Assinar e contar a obra no caderno',
    passos: [
      'Abra o caderno pelo botão ao lado.',
      'Marque que foi você quem gravou cada cena, e diga se aparece alguém.',
      `Dê um nome ao vídeo e conte em pelo menos ${PALAVRAS_DO_SOBRE} palavras o que ele mostra.`,
    ],
    feita: ctx => partesDoCaderno(ctx).every(p => p.ok),
    andamento: ctx => `${partesDoCaderno(ctx).filter(p => p.ok).length} de 4 conferem`,
    dicas: ctx => partesDoCaderno(ctx).filter(p => !p.ok).map(p => p.falta),
  },
];

/** O que vai na entrega: as medidas, e nunca os vídeos, as fotos nem os nomes dos arquivos. */
export function medidasDoVideo(ctx: ContextoDoVideo) {
  const m = ctx.montagem;
  const usadas = new Set(m.cenas.map(c => c.midia));
  const midias = m.midias.filter(x => usadas.has(x.id));
  return {
    cenas: m.cenas.length,
    segundos: Math.round(duracaoTotal(m) * 10) / 10,
    aparadas: cenasAparadas(m).length,
    transicoes: transicoesVisiveis(m).length,
    letreiros: m.letreiros.filter(l => l.texto.trim()).length,
    videos: midias.filter(x => x.tipo === 'video').length,
    fotos: midias.filter(x => x.tipo === 'foto').length,
    formato: m.formato,
    titulo: ctx.titulo.trim(),
  };
}
