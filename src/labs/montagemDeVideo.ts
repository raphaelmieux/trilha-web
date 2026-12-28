/**
 * A montagem do vídeo da HM090: o que se corta, em que ordem, com que
 * transição e com que letreiro.
 *
 * ── Dado, e não vídeo ────────────────────────────────────────────────────
 * Um editor de vídeo de verdade não mexe no arquivo gravado: guarda as
 * decisões — "deste vídeo, do segundo 2 ao 7" — e só escreve um vídeo novo na
 * exportação. É o que se chama edição não destrutiva, e é o que este arquivo
 * é. Por isso ele cabe no rascunho, e os vídeos não: a montagem de uma tarde
 * volta da página recarregada, e cada arquivo se abre de novo e volta ao seu
 * lugar pelo nome e pelo tamanho, como a mídia "off-line" dos programas de
 * edição.
 *
 * ── A linha do tempo é a soma das cenas, menos o que se sobrepõe ─────────
 * As cenas ficam uma depois da outra, sem buraco, na faixa de vídeo — a faixa
 * magnética dos editores de celular, e a que se monta primeiro em qualquer
 * programa. O corte seco e a passagem pelo preto não encurtam nada; o
 * dissolver, sim, porque durante ele as duas cenas estão na tela ao mesmo
 * tempo, uma sumindo e a outra aparecendo.
 *
 * Os letreiros moram na faixa de cima e são presos ao tempo do vídeo, e não
 * às cenas: excluir uma cena não leva o título junto.
 */

export type TipoDeMidia = 'video' | 'foto';

/* Formas que vão para o rascunho são `type`, e não `interface`: é a regra do jsonb. */
export type Midia = {
  id: string;
  nome: string;
  tipo: TipoDeMidia;
  /** Com o nome, é por ele que o arquivo aberto de novo volta ao seu lugar. */
  bytes: number;
  /** Em segundos. A foto não tem duração própria: quem a decide é a cena. */
  duracao: number | null;
  largura: number;
  altura: number;
  temAudio: boolean;
};

export type Transicao = 'corte' | 'dissolver' | 'preto';
export type Enquadramento = 'ajustar' | 'preencher';

export type Cena = {
  id: string;
  midia: string;
  /** No arquivo, em segundos. Na foto, a entrada é zero e a saída é a duração. */
  entrada: number;
  saida: number;
  /** De 0 a 1. */
  volume: number;
  mudo: boolean;
  enquadramento: Enquadramento;
  /** A transição que leva da cena de antes até esta. Na primeira, não há. */
  transicao: Transicao;
  duracaoDaTransicao: number;
};

export type PosicaoDoLetreiro = 'alto' | 'meio' | 'baixo';
export type TamanhoDoLetreiro = 'p' | 'm' | 'g';
export type CorDoLetreiro = 'branco' | 'amarelo' | 'preto';

export type Letreiro = {
  id: string;
  texto: string;
  /** No tempo do vídeo, em segundos. */
  inicio: number;
  duracao: number;
  posicao: PosicaoDoLetreiro;
  tamanho: TamanhoDoLetreiro;
  cor: CorDoLetreiro;
  /** Uma faixa escura atrás das letras, para elas se lerem em cima de qualquer cena. */
  faixa: boolean;
};

export type Formato = 'horizontal' | 'vertical';

export type Montagem = {
  formato: Formato;
  midias: Midia[];
  cenas: Cena[];
  letreiros: Letreiro[];
};

export const DIMENSOES: Record<Formato, { largura: number; altura: number; nome: string }> = {
  horizontal: { largura: 1280, altura: 720, nome: 'Horizontal 16:9 (1280 × 720)' },
  vertical: { largura: 720, altura: 1280, nome: 'Vertical 9:16 (720 × 1280)' },
};

export const QPS_DO_VIDEO = 30;
export const DURACAO_DA_FOTO = 3;
export const MENOR_CENA = 0.5;
export const MAIOR_FOTO = 60;
export const TRANSICAO_PADRAO = 1;
export const MAIOR_TRANSICAO = 2;
export const DURACAO_DO_LETREIRO = 3;
export const MENOR_LETREIRO = 0.5;

export const NOME_DA_TRANSICAO: Record<Transicao, string> = {
  corte: 'Corte seco', dissolver: 'Dissolver', preto: 'Passar pelo preto',
};

export const COR_DO_LETREIRO: Record<CorDoLetreiro, { nome: string; hex: string }> = {
  branco: { nome: 'Branco', hex: '#FFFFFF' },
  amarelo: { nome: 'Amarelo', hex: '#FFD43B' },
  preto: { nome: 'Preto', hex: '#111111' },
};

/** A altura das letras, em fração da altura do vídeo. */
export const TAMANHO_DO_LETREIRO: Record<TamanhoDoLetreiro, { nome: string; fracao: number }> = {
  p: { nome: 'Pequeno', fracao: 0.045 },
  m: { nome: 'Médio', fracao: 0.07 },
  g: { nome: 'Grande', fracao: 0.11 },
};

export const montagemVazia = (): Montagem => ({ formato: 'horizontal', midias: [], cenas: [], letreiros: [] });

let contador = 0;
export const novoId = (prefixo: string) =>
  `${prefixo}${Date.now().toString(36)}${(contador++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const arredondar = (s: number) => Math.round(s * 1000) / 1000;
const limitar = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/* ── As medidas da linha do tempo ─────────────────────────────────────── */

export const duracaoDaCena = (c: Cena) => c.saida - c.entrada;

export const midiaDaCena = (m: Montagem, c: Cena) => m.midias.find(x => x.id === c.midia);

/**
 * A duração que a transição da cena `k` tem de fato: a que se pediu, até a
 * metade da cena mais curta das duas. Mais do que isso, o dissolver de uma
 * entraria no dissolver da outra, e o que se vê deixaria de ser uma passagem.
 */
export function transicaoEfetiva(m: Montagem, k: number): number {
  const c = m.cenas[k];
  if (!c || k === 0 || c.transicao === 'corte') return 0;
  const antes = m.cenas[k - 1];
  return arredondar(Math.max(0, Math.min(c.duracaoDaTransicao, duracaoDaCena(antes) / 2, duracaoDaCena(c) / 2)));
}

export type Posicao = { inicio: number; fim: number };

/** Onde cada cena começa e termina, no tempo do vídeo. */
export function posicoesDasCenas(m: Montagem): Posicao[] {
  const saida: Posicao[] = [];
  let fim = 0;
  m.cenas.forEach((c, k) => {
    const sobrepoe = c.transicao === 'dissolver' ? transicaoEfetiva(m, k) : 0;
    const inicio = arredondar(Math.max(0, fim - sobrepoe));
    fim = arredondar(inicio + duracaoDaCena(c));
    saida.push({ inicio, fim });
  });
  return saida;
}

export function duracaoTotal(m: Montagem): number {
  const p = posicoesDasCenas(m);
  return p.length ? p[p.length - 1].fim : 0;
}

/** Uma imagem que se desenha num instante: a cena, o ponto do arquivo, a opacidade e o som. */
export type Camada = { cena: Cena; indice: number; tempoNoArquivo: number; opacidade: number; ganho: number };

export type Instante = {
  /** Na ordem de desenhar: a de baixo primeiro. */
  camadas: Camada[];
  /** De 0 a 1: o preto por cima de tudo, na passagem pelo preto. */
  preto: number;
  letreiros: Letreiro[];
};

/**
 * O que está na tela no instante `t`. É a mesma conta para o monitor, para o
 * som e para a exportação: se cada um fizesse a sua, o vídeo exportado
 * poderia não ser o que se viu.
 */
export function instante(m: Montagem, t: number): Instante {
  const pos = posicoesDasCenas(m);
  const total = pos.length ? pos[pos.length - 1].fim : 0;
  const camadas: Camada[] = [];
  let preto = 0;
  m.cenas.forEach((c, k) => {
    const p = pos[k];
    const ultima = k === m.cenas.length - 1;
    if (t < p.inicio || t > p.fim || (t === p.fim && !ultima)) return;
    const local = t - p.inicio;
    let opacidade = 1;
    if (c.transicao === 'dissolver') {
      const d = transicaoEfetiva(m, k);
      if (d > 0 && local < d) opacidade = local / d;
    }
    if (c.transicao === 'preto') {
      const d = transicaoEfetiva(m, k);
      if (d > 0 && local < d / 2) preto = Math.max(preto, 1 - local / (d / 2));
    }
    const seguinte = m.cenas[k + 1];
    let saindo = 1;
    if (seguinte) {
      const d = transicaoEfetiva(m, k + 1);
      if (seguinte.transicao === 'preto' && d > 0 && p.fim - t < d / 2) preto = Math.max(preto, 1 - (p.fim - t) / (d / 2));
      if (seguinte.transicao === 'dissolver' && d > 0 && p.fim - t < d) saindo = (p.fim - t) / d;
    }
    const ganho = c.mudo ? 0 : c.volume * Math.min(opacidade, saindo);
    camadas.push({ cena: c, indice: k, tempoNoArquivo: arredondar(c.entrada + Math.min(local, duracaoDaCena(c))), opacidade, ganho });
  });
  const letreiros = t <= total || total === 0
    ? m.letreiros.filter(l => t >= l.inicio && t < l.inicio + l.duracao && l.texto.trim())
    : [];
  return { camadas, preto, letreiros };
}

/** A cena por baixo do indicador, quando há uma: a de cima, se duas se dissolvem. */
export function cenaNoTempo(m: Montagem, t: number): number {
  const c = instante(m, t).camadas;
  return c.length ? c[c.length - 1].indice : -1;
}

/* ── As mudanças ──────────────────────────────────────────────────────── */

const trocar = (m: Montagem, id: string, f: (c: Cena) => Cena): Montagem =>
  ({ ...m, cenas: m.cenas.map(c => (c.id === id ? f(c) : c)) });

export const mesmoArquivo = (a: Pick<Midia, 'nome' | 'bytes'>, b: Pick<Midia, 'nome' | 'bytes'>) =>
  a.nome === b.nome && a.bytes === b.bytes;

/** Põe a mídia no projeto. O mesmo arquivo aberto duas vezes é uma mídia só. */
export function adicionarMidia(m: Montagem, nova: Midia): { montagem: Montagem; id: string; repetida: boolean } {
  const ja = m.midias.find(x => mesmoArquivo(x, nova));
  if (ja) return { montagem: m, id: ja.id, repetida: true };
  return { montagem: { ...m, midias: [...m.midias, nova] }, id: nova.id, repetida: false };
}

/** Tira a mídia do projeto, e com ela as cenas que a usavam. */
export function excluirMidia(m: Montagem, id: string): Montagem {
  return { ...m, midias: m.midias.filter(x => x.id !== id), cenas: m.cenas.filter(c => c.midia !== id) };
}

export function cenaDaMidia(midia: Midia): Cena {
  return {
    id: novoId('c'), midia: midia.id, entrada: 0,
    saida: midia.tipo === 'video' ? arredondar(midia.duracao ?? DURACAO_DA_FOTO) : DURACAO_DA_FOTO,
    volume: 1, mudo: false, enquadramento: 'ajustar', transicao: 'corte', duracaoDaTransicao: TRANSICAO_PADRAO,
  };
}

/** Uma cena nova da mídia, depois da cena `depoisDe` (ou no fim). */
export function adicionarCena(m: Montagem, midiaId: string, depoisDe = m.cenas.length - 1): { montagem: Montagem; id: string } | null {
  const midia = m.midias.find(x => x.id === midiaId);
  if (!midia) return null;
  const c = cenaDaMidia(midia);
  const k = limitar(depoisDe + 1, 0, m.cenas.length);
  return { montagem: { ...m, cenas: [...m.cenas.slice(0, k), c, ...m.cenas.slice(k)] }, id: c.id };
}

/**
 * Apara a cena: muda onde ela entra e sai no arquivo. A cena nunca fica mais
 * curta que meio segundo nem passa do fim do vídeo; a foto não tem arquivo
 * para aparar, e o que se muda nela é quanto tempo fica na tela.
 */
export function aparar(m: Montagem, id: string, mudanca: { entrada?: number; saida?: number }): Montagem {
  return trocar(m, id, c => {
    const midia = midiaDaCena(m, c);
    if (!midia || midia.tipo === 'foto') {
      const saida = arredondar(limitar(mudanca.saida ?? c.saida, MENOR_CENA, MAIOR_FOTO));
      return { ...c, entrada: 0, saida };
    }
    const fim = midia.duracao ?? c.saida;
    /* Mexer numa ponta não arrasta a outra: puxar a entrada até a saída para
       meio segundo antes dela, como a alça do programa de verdade. */
    let entrada = c.entrada;
    let saida = c.saida;
    if (mudanca.entrada !== undefined && mudanca.saida !== undefined) {
      entrada = limitar(mudanca.entrada, 0, Math.max(0, fim - MENOR_CENA));
      saida = limitar(mudanca.saida, entrada + MENOR_CENA, fim);
    } else if (mudanca.entrada !== undefined) {
      entrada = limitar(mudanca.entrada, 0, Math.max(0, saida - MENOR_CENA));
    } else if (mudanca.saida !== undefined) {
      saida = limitar(mudanca.saida, Math.min(fim, entrada + MENOR_CENA), fim);
    }
    return { ...c, entrada: arredondar(entrada), saida: arredondar(saida) };
  });
}

/**
 * Divide no tempo `t` a cena que está debaixo do indicador. É a lâmina dos
 * programas de edição: uma cena vira duas, que se movem, aparam e excluem
 * cada uma por si. Perto demais da borda não há o que dividir.
 */
export function dividir(m: Montagem, t: number): { montagem: Montagem; id: string } | null {
  const k = cenaNoTempo(m, t);
  if (k < 0) return null;
  const c = m.cenas[k];
  const local = t - posicoesDasCenas(m)[k].inicio;
  if (local < 0.1 || duracaoDaCena(c) - local < 0.1) return null;
  const midia = midiaDaCena(m, c);
  const foto = !midia || midia.tipo === 'foto';
  const corte = arredondar(c.entrada + local);
  const primeira: Cena = foto ? { ...c, saida: arredondar(local) } : { ...c, saida: corte };
  const segunda: Cena = foto
    ? { ...c, id: novoId('c'), entrada: 0, saida: arredondar(duracaoDaCena(c) - local), transicao: 'corte' }
    : { ...c, id: novoId('c'), entrada: corte, transicao: 'corte' };
  return { montagem: { ...m, cenas: [...m.cenas.slice(0, k), primeira, segunda, ...m.cenas.slice(k + 1)] }, id: segunda.id };
}

export function excluirCena(m: Montagem, id: string): Montagem {
  return { ...m, cenas: m.cenas.filter(c => c.id !== id) };
}

/** Leva a cena para a posição `destino`, contando do zero. */
export function moverCena(m: Montagem, id: string, destino: number): Montagem {
  const k = m.cenas.findIndex(c => c.id === id);
  if (k < 0) return m;
  const d = limitar(destino, 0, m.cenas.length - 1);
  if (d === k) return m;
  const cenas = [...m.cenas];
  const [c] = cenas.splice(k, 1);
  cenas.splice(d, 0, c);
  return { ...m, cenas };
}

export function mudarCena(m: Montagem, id: string, parcial: Partial<Pick<Cena, 'volume' | 'mudo' | 'enquadramento' | 'transicao' | 'duracaoDaTransicao'>>): Montagem {
  return trocar(m, id, c => ({
    ...c, ...parcial,
    volume: limitar(parcial.volume ?? c.volume, 0, 1),
    duracaoDaTransicao: arredondar(limitar(parcial.duracaoDaTransicao ?? c.duracaoDaTransicao, 0.2, MAIOR_TRANSICAO)),
  }));
}

export function adicionarLetreiro(m: Montagem, inicio: number, texto = ''): { montagem: Montagem; id: string } {
  const l: Letreiro = {
    id: novoId('l'), texto, inicio: arredondar(Math.max(0, inicio)), duracao: DURACAO_DO_LETREIRO,
    posicao: 'meio', tamanho: 'g', cor: 'branco', faixa: false,
  };
  return { montagem: { ...m, letreiros: [...m.letreiros, l] }, id: l.id };
}

export function mudarLetreiro(m: Montagem, id: string, parcial: Partial<Omit<Letreiro, 'id'>>): Montagem {
  return {
    ...m,
    letreiros: m.letreiros.map(l => (l.id !== id ? l : {
      ...l, ...parcial,
      inicio: arredondar(Math.max(0, parcial.inicio ?? l.inicio)),
      duracao: arredondar(limitar(parcial.duracao ?? l.duracao, MENOR_LETREIRO, 600)),
    })),
  };
}

export function excluirLetreiro(m: Montagem, id: string): Montagem {
  return { ...m, letreiros: m.letreiros.filter(l => l.id !== id) };
}

/* ── O que as tarefas leem ────────────────────────────────────────────── */

/** As cenas aparadas: o vídeo que não vai do começo ao fim, a foto com outro tempo na tela. */
export function cenasAparadas(m: Montagem): Cena[] {
  return m.cenas.filter(c => {
    const midia = midiaDaCena(m, c);
    if (!midia || midia.tipo === 'foto') return Math.abs(duracaoDaCena(c) - DURACAO_DA_FOTO) > 0.05;
    return c.entrada > 0.05 || (midia.duracao ?? c.saida) - c.saida > 0.05;
  });
}

/** As transições que não são corte seco, e que de fato aparecem. */
export const transicoesVisiveis = (m: Montagem) =>
  m.cenas.filter((c, k) => k > 0 && c.transicao !== 'corte' && transicaoEfetiva(m, k) > 0);

/** O tempo como os programas de edição escrevem: minutos, segundos e o décimo. */
export function formatarTempo(s: number): string {
  const d = Math.max(0, Math.round(s * 10));
  const min = Math.floor(d / 600);
  const seg = Math.floor((d % 600) / 10);
  return `${min}:${String(seg).padStart(2, '0')},${d % 10}`;
}

/** Um número escrito por gente: "2,5" e "2.5" são o mesmo. Devolve null se não for número. */
export function lerSegundos(texto: string): number | null {
  const t = texto.trim().replace(',', '.');
  const partes = t.split(':');
  if (partes.length > 2 || !partes.every(p => /^\d*\.?\d+$/.test(p))) return null;
  const n = partes.length === 2 ? Number(partes[0]) * 60 + Number(partes[1]) : Number(partes[0]);
  return Number.isFinite(n) ? n : null;
}
