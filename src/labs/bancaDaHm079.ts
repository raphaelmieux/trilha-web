import {
  achatarObjetos, contrasteDoTexto, contrasteFunciona, contrasteMinimo, margemDe, margemMinima, margemPedida,
  objetosForaDaPrancha, sangra, textos, textosQueNaoSeLeem, type Arte, type Objeto, type Prancha,
} from './design';
import { DESENHOS, formasPintadas, type TipoDeDesenho } from './desenhosDaHm079';
import { pranchaDoSvg } from './svg';
import { acerto, andamentoDaClassificacao } from './andamentoDoConjunto';
import { dicasDaClassificacao } from './dicasDaTarefa';

/**
 * A banca de profissionais da HM079, que é o requisito 10.
 *
 * O dono da plataforma decidiu por uma banca simulada: três profissionais —
 * o ilustrador, o designer gráfico e quem trabalha numa gráfica — olham os
 * três desenhos entregues, e cada um diz uma coisa sobre cada desenho. Nada do
 * que eles dizem é sorteado nem escrito para o exercício: cada comentário sai
 * de uma conta sobre o que o desenho tem — o contraste que não chega ao
 * mínimo, a peça que passa da borda, o traço fino que some no papel, as cores
 * demais —, e o que não acha defeito nenhum diz um gosto, que é o que um
 * profissional diz quando o desenho funciona.
 *
 * O comentário sai do desenho **de quando ele foi levado**, e fica assim: é
 * por isso que dá para ver se a mudança foi feita. Recalculado sobre o
 * desenho de agora, o comentário sumiria no instante do conserto, e o antes e
 * o depois que o instrutor pede não existiriam.
 *
 * A lição recomenda levar os desenhos também a profissionais de verdade; a
 * banca é o ensaio e a parte que dá para conferir.
 */

export type Profissional = 'ilustrador' | 'designer' | 'grafica';
export const PROFISSIONAIS: Profissional[] = ['ilustrador', 'designer', 'grafica'];
export const NOME_DO_PROFISSIONAL: Record<Profissional, string> = {
  ilustrador: 'Ilustradora',
  designer: 'Designer gráfico',
  grafica: 'Gráfica',
};
export const QUEM_E: Record<Profissional, string> = {
  ilustrador: 'Marina, que ilustra livros infantis',
  designer: 'Otávio, que faz a identidade de lojas e eventos',
  grafica: 'Sueli, que prepara os arquivos na gráfica das faixas do clube',
};

export type TipoDoComentario = 'problema' | 'sugestao' | 'gosto';
export const TIPOS_DE_COMENTARIO: TipoDoComentario[] = ['problema', 'sugestao', 'gosto'];
export const NOME_DO_TIPO: Record<TipoDoComentario, string> = { problema: 'Problema', sugestao: 'Sugestão', gosto: 'Gosto' };

/** A lição de cada desenho: é pelo código dela que a entrega se acha. */
export const LICAO_DO_DESENHO: Record<TipoDeDesenho, string> = {
  emblema_d1: 'HM079.5-L4',
  desenho_a_mao_livre: 'HM079.5-L5',
  animal_em_detalhe: 'HM079.5-L6',
  cartaz_do_evento: 'HM079.5-L7',
  rosto_vetorizado: 'HM079.5-L8',
  emblema_do_clube: 'HM079.5-L9',
};
export const NOME_DO_DESENHO: Record<TipoDeDesenho, string> = {
  emblema_d1: 'O emblema D1',
  desenho_a_mao_livre: 'O desenho à mão livre',
  animal_em_detalhe: 'O animal em detalhe',
  cartaz_do_evento: 'O cartaz do evento',
  rosto_vetorizado: 'O rosto vetorizado',
  emblema_do_clube: 'O emblema do clube',
};
export const TIPOS_DE_DESENHO = Object.keys(LICAO_DO_DESENHO) as TipoDeDesenho[];
export const DESENHOS_LEVADOS = 3;

/** O que o rosto deixa na entrega: ele mesmo não sai do navegador de quem o fez. */
export interface MedidasDoRosto { cores: number; caminhos: number }

/** Um desenho como foi entregue na lição dele. */
export type Entrega = { tipo: TipoDeDesenho; svg: string } | { tipo: TipoDeDesenho; medidas: MedidasDoRosto };

/** O desenho como a banca o olha: a prancha, ou as medidas do rosto. */
export interface Olhar { prancha?: Prancha; medidas?: MedidasDoRosto }

export interface Comentario {
  id: string;
  desenho: TipoDeDesenho;
  profissional: Profissional;
  texto: string;
  tipo: TipoDoComentario;
  /** A mudança está no desenho de agora? Problema e sugestão têm; gosto não. */
  atendido?: (agora: Olhar) => boolean;
  /** A dica da classificação: pergunta pelo que decide, e nunca diz o tipo. */
  dica: string;
  /** Onde a mudança se faz, quando não é nesta tela. */
  ondeMudar?: string;
}

/* ── O desenho lido do arquivo ───────────────────────────────────────────── */

/** A prancha do desenho entregue, lida do SVG da entrega, com o id do tipo. */
export function pranchaDaEntrega(e: Entrega): Prancha | null {
  if (!('svg' in e)) return null;
  const desenho = DESENHOS[e.tipo];
  const molde = desenho.inicial.pranchas.find(p => p.id === desenho.prancha) ?? desenho.inicial.pranchas[0];
  const lida = pranchaDoSvg(e.svg, { ...molde, objetos: [] });
  if ('erro' in lida) return null;
  return { ...lida.prancha, id: e.tipo, nome: NOME_DO_DESENHO[e.tipo] };
}

export const olharDaEntrega = (e: Entrega): Olhar =>
  ('medidas' in e ? { medidas: e.medidas } : { prancha: pranchaDaEntrega(e) ?? undefined });

/** A arte que a banca abre no editor: uma prancha por desenho com arquivo. */
export function arteDaBanca(entregas: Entrega[]): Arte {
  return {
    paleta: { fundo: '#FFFFFF', texto: '#1F2A24', destaque: '#C13516', apoio: '#2F6B4F', neutro: '#D9D9D9' },
    pranchas: entregas.flatMap(e => { const p = pranchaDaEntrega(e); return p ? [p] : []; }),
  };
}

/* ── As medidas que os três usam ─────────────────────────────────────────── */

const semReferencia = (p: Prancha) => achatarObjetos(p.objetos).filter(o => o.tipo !== 'referencia');

/** As cores do desenho: preenchimento, traço e letra, sem o papel. */
export function tintasDe(p: Prancha): string[] {
  const cores = new Set<string>();
  for (const o of semReferencia(p)) {
    if ('preenchimento' in o && o.preenchimento) cores.add(o.preenchimento.toUpperCase());
    if ('traco' in o && o.traco) cores.add(o.traco.cor.toUpperCase());
    if (o.tipo === 'texto') cores.add(o.cor.toUpperCase());
  }
  return [...cores];
}

const tracados = (p: Prancha) =>
  semReferencia(p).flatMap(o => ('traco' in o && o.traco ? [{ o, espessura: o.traco.espessura }] : []));

const nosDe = (o: Objeto) => (o.tipo === 'caminho' ? o.contornos.reduce((n, k) => n + k.nos.length, 0) : 0);
const resumo = (s: string, max = 32) => (s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s);
const nomeDe = (o: Objeto) => (o.tipo === 'texto' ? resumo(o.texto) : o.nome);
const umaCasa = (n: number) => n.toFixed(1).replace('.', ',');

/** A cor mais usada nas formas pintadas, que é a que o designer tocaria. */
function corPrincipal(p: Prancha): string | null {
  const conta = new Map<string, number>();
  for (const f of formasPintadas(p)) {
    const cor = 'preenchimento' in f.o ? f.o.preenchimento?.toUpperCase() : undefined;
    if (cor) conta.set(cor, (conta.get(cor) ?? 0) + f.area);
  }
  return [...conta.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

const pranchaDe = (a: Olhar) => a.prancha;

/* ── O que cada um diz ───────────────────────────────────────────────────── */

const DICA_DO_PROBLEMA = 'Sem esta mudança, o desenho ainda cumpre o que ele precisa fazer?';
const DICA_DA_SUGESTAO = 'Isto impede o desenho de funcionar, ou só o deixaria melhor?';
const DICA_DO_GOSTO = 'Isto muda se o desenho funciona, ou é como essa pessoa prefere?';

type Parcial = Omit<Comentario, 'id' | 'desenho' | 'profissional'>;

function daGrafica(p: Prancha): Parcial {
  const fora = objetosForaDaPrancha(p)[0];
  if (fora) {
    return {
      tipo: 'problema', dica: DICA_DO_PROBLEMA,
      texto: `“${nomeDe(fora)}” passa da borda da página. Na impressão ele sai cortado: traga para dentro, ou faça ele ir de uma borda à outra.`,
      atendido: a => { const d = pranchaDe(a); return !!d && objetosForaDaPrancha(d).length === 0; },
    };
  }
  const fino = tracados(p).filter(t => t.espessura < 1).sort((a, b) => a.espessura - b.espessura)[0];
  if (fino) {
    return {
      tipo: 'problema', dica: DICA_DO_PROBLEMA,
      texto: `O traço de “${nomeDe(fino.o)}” tem ${umaCasa(fino.espessura)} px. Fino assim, ele some no papel: precisa de 1 px ou mais.`,
      atendido: a => { const d = pranchaDe(a); return !!d && tracados(d).every(t => t.espessura >= 1); },
    };
  }
  const letra = textos(p)[0];
  if (letra) {
    return {
      tipo: 'sugestao', dica: DICA_DA_SUGESTAO,
      texto: `“${resumo(letra.texto)}” ainda é texto, e não curva. Se a gráfica não tiver a fonte ${letra.familia}, a letra troca. Eu converteria em curvas, ou mandaria também um PDF com a fonte dentro.`,
      atendido: a => { const d = pranchaDe(a); return !!d && textos(d).length === 0; },
    };
  }
  const pesado = semReferencia(p).filter(o => o.tipo === 'caminho').sort((a, b) => nosDe(b) - nosDe(a))[0];
  const nos = pesado ? nosDe(pesado) : 0;
  if (pesado && nos > 60) {
    return {
      tipo: 'sugestao', dica: DICA_DA_SUGESTAO,
      texto: `“${pesado.nome}” tem ${nos} nós. Com Simplificar o arquivo fica mais leve, e a curva, mais lisa.`,
      atendido: a => {
        const d = pranchaDe(a);
        if (!d) return false;
        const agora = achatarObjetos(d.objetos).find(o => o.id === pesado.id);
        return !agora || nosDe(agora) <= Math.floor(nos * 0.75);
      },
    };
  }
  const temFundo = p.fundo.toUpperCase() !== '#FFFFFF' || p.objetos.some(o => o.tipo !== 'referencia' && sangra(p, o));
  return {
    tipo: 'gosto', dica: DICA_DO_GOSTO,
    texto: temFundo
      ? 'Eu prefiro receber o desenho sem a cor de fundo, só com as peças: o fundo eu ponho na hora de imprimir. Mas isso é jeito meu.'
      : `O arquivo está pronto para a máquina. Eu só gosto de receber as camadas com nome de verdade, e não “Caminho”: é jeito meu de trabalhar.`,
  };
}

function doDesigner(p: Prancha): Parcial {
  const apagado = textosQueNaoSeLeem(p)[0];
  if (apagado) {
    return {
      tipo: 'problema', dica: DICA_DO_PROBLEMA,
      texto: `“${resumo(apagado.texto)}” não se lê sobre o fundo: o contraste é de ${umaCasa(contrasteDoTexto(p, apagado))}:1, e essa letra pede ${umaCasa(contrasteMinimo(apagado))}:1.`,
      atendido: a => { const d = pranchaDe(a); return !!d && contrasteFunciona(d); },
    };
  }
  const pedida = margemPedida(p);
  const colado = p.objetos.filter(o => o.tipo !== 'referencia' && !sangra(p, o) && margemDe(p, o) >= 0 && margemDe(p, o) < pedida)
    .sort((a, b) => margemDe(p, a) - margemDe(p, b))[0];
  if (colado) {
    return {
      tipo: 'sugestao', dica: DICA_DA_SUGESTAO,
      texto: `“${nomeDe(colado)}” está a ${Math.round(margemDe(p, colado))} px da borda. Um respiro de ${pedida} px deixaria o desenho menos apertado.`,
      atendido: a => { const d = pranchaDe(a); return !!d && margemMinima(d) >= margemPedida(d); },
    };
  }
  const cores = tintasDe(p).length;
  if (cores > 5) {
    return {
      tipo: 'sugestao', dica: DICA_DA_SUGESTAO,
      texto: `São ${cores} cores. Com até cinco o desenho fica mais forte, e de longe se reconhece melhor.`,
      atendido: a => { const d = pranchaDe(a); return !!d && tintasDe(d).length <= 5; },
    };
  }
  const principal = corPrincipal(p);
  return {
    tipo: 'gosto', dica: DICA_DO_GOSTO,
    texto: principal
      ? `Funciona: lê-se bem e respira. Eu só teria usado um tom mais escuro no lugar do ${principal}, mas é gosto.`
      : 'Funciona: lê-se bem e respira. Eu teria usado mais cor, mas é gosto.',
  };
}

const GOSTO_DA_ILUSTRADORA: Record<TipoDeDesenho, string> = {
  emblema_d1: 'O emblema está bem construído. Eu teria feito o escudo um pouco mais largo, mas é gosto.',
  desenho_a_mao_livre: 'Gosto do traço. Eu deixaria ele mais solto, com menos suavização, mas é jeito meu de desenhar.',
  animal_em_detalhe: 'O bicho ficou vivo. Eu teria desenhado ele virado para o outro lado, mas é gosto.',
  cartaz_do_evento: 'O desenho do cartaz está bom. Eu teria posto uma ilustração maior no meio, mas é gosto.',
  rosto_vetorizado: 'Eu deixaria o fundo de fora: o rosto sozinho chama mais atenção. Mas é gosto.',
  emblema_do_clube: 'O emblema está forte. Eu usaria cantos mais arredondados, mas é gosto.',
};

function daIlustradora(tipo: TipoDeDesenho, p: Prancha): Parcial {
  const ts = tracados(p);
  const espessuras = new Set(ts.map(t => t.espessura));
  if (ts.length >= 3 && espessuras.size === 1) {
    return {
      tipo: 'sugestao', dica: DICA_DA_SUGESTAO,
      texto: `Todos os traços têm ${umaCasa(ts[0].espessura)} px. O contorno mais grosso e o detalhe mais fino dariam volume ao desenho.`,
      atendido: a => { const d = pranchaDe(a); return !!d && new Set(tracados(d).map(t => t.espessura)).size >= 2; },
    };
  }
  const formas = formasPintadas(p).length;
  if (formas < 6) {
    return {
      tipo: 'sugestao', dica: DICA_DA_SUGESTAO,
      texto: `${formas === 0 ? 'Não há forma pintada nenhuma' : formas === 1 ? 'Há uma forma pintada só' : `São só ${formas} formas pintadas`}. Dois detalhes a mais deixariam o desenho mais vivo.`,
      atendido: a => { const d = pranchaDe(a); return !!d && formasPintadas(d).length >= formas + 2; },
    };
  }
  return { tipo: 'gosto', dica: DICA_DO_GOSTO, texto: GOSTO_DA_ILUSTRADORA[tipo] };
}

/**
 * Se nenhum dos três achou o que mudar, a ilustradora propõe uma experiência.
 * Sem isso, o desenho que funciona inteiro chegaria à banca e sairia dela sem
 * uma mudança proposta, e o requisito pede as alterações.
 */
function experiencia(p: Prancha): Parcial {
  const cores = tintasDe(p).length;
  if (cores >= 2) {
    return {
      tipo: 'sugestao', dica: DICA_DA_SUGESTAO,
      texto: `Está pronto. Para aprender com ele, eu faria uma versão com uma cor a menos que as ${cores} de agora: dá para ver o que cada cor estava fazendo.`,
      atendido: a => { const d = pranchaDe(a); return !!d && tintasDe(d).length < cores && tintasDe(d).length >= 1; },
    };
  }
  const formas = formasPintadas(p).length;
  return {
    tipo: 'sugestao', dica: DICA_DA_SUGESTAO,
    texto: 'Está pronto. Para aprender com ele, eu acrescentaria um detalhe pequeno, e veria se o desenho aguenta.',
    atendido: a => { const d = pranchaDe(a); return !!d && formasPintadas(d).length > formas; },
  };
}

const ONDE_MUDAR_O_ROSTO = 'O rosto não fica guardado: para mudar, refaça a lição do rosto vetorizado e entregue de novo. A banca lê a última entrega.';

function doRosto(m: MedidasDoRosto): Record<Profissional, Parcial> {
  return {
    grafica: m.caminhos > 40
      ? {
        tipo: 'sugestao', dica: DICA_DA_SUGESTAO, ondeMudar: ONDE_MUDAR_O_ROSTO,
        texto: `São ${m.caminhos} caminhos: o arquivo fica pesado para a máquina de corte. Com mais Manchas no rastreador ele sai mais leve.`,
        atendido: a => !!a.medidas && a.medidas.caminhos < m.caminhos,
      }
      : { tipo: 'gosto', dica: DICA_DO_GOSTO, texto: 'O arquivo está leve. Eu prefiro rosto só em traço, sem mancha nenhuma, mas é gosto.' },
    designer: m.cores >= 5
      ? {
        tipo: 'sugestao', dica: DICA_DA_SUGESTAO, ondeMudar: ONDE_MUDAR_O_ROSTO,
        texto: `Com ${m.cores} cores o rosto fica parecido com a foto, e perde a força do desenho. Eu tentaria com três ou quatro.`,
        atendido: a => !!a.medidas && a.medidas.cores <= 4,
      }
      : { tipo: 'gosto', dica: DICA_DO_GOSTO, texto: 'Poucas cores, e o rosto se reconhece. Eu usaria cores de mentira, como azul e laranja, no lugar dos tons da pele, mas é gosto.' },
    ilustrador: { tipo: 'gosto', dica: DICA_DO_GOSTO, texto: GOSTO_DA_ILUSTRADORA.rosto_vetorizado },
  };
}

/** Os comentários da banca sobre um desenho, dos três, na ordem da banca. */
export function comentariosDoDesenho(e: Entrega): Comentario[] {
  const marcar = (profissional: Profissional, c: Parcial): Comentario =>
    ({ ...c, id: `${e.tipo}:${profissional}`, desenho: e.tipo, profissional });
  if ('medidas' in e) {
    const r = doRosto(e.medidas);
    return PROFISSIONAIS.map(pr => marcar(pr, r[pr]));
  }
  const p = pranchaDaEntrega(e);
  if (!p) return [];
  const ditos: Record<Profissional, Parcial> = {
    ilustrador: daIlustradora(e.tipo, p),
    designer: doDesigner(p),
    grafica: daGrafica(p),
  };
  if (PROFISSIONAIS.every(pr => ditos[pr].tipo === 'gosto')) ditos.ilustrador = experiencia(p);
  return PROFISSIONAIS.map(pr => marcar(pr, ditos[pr]));
}

/* ── O que a pessoa responde ─────────────────────────────────────────────── */

export interface Resposta {
  /** Como a pessoa classificou o comentário. */
  classe?: TipoDoComentario;
  /** Se ela vai seguir o comentário. */
  segue?: boolean;
  motivo?: string;
}

export const PALAVRAS_DO_MOTIVO = 6;
export const PALAVRAS_DA_APRESENTACAO = 12;
export const palavrasDe = (s = '') => s.trim().split(/\s+/).filter(Boolean).length;

/**
 * O comentário está respondido?
 *
 * O problema se conserta: dizer por que não seguir não o tira do desenho.
 * A sugestão se segue, com a mudança no desenho, ou se recusa com o motivo. O
 * gosto se ouve e se decide, e a decisão vem com o porquê, para os dois lados:
 * seguir o gosto de alguém sem saber por quê é o mesmo que não ter decidido.
 */
export function respondido(c: Comentario, r: Resposta | undefined, agora: Olhar): boolean {
  if (c.tipo === 'problema') return !!c.atendido?.(agora);
  if (c.tipo === 'sugestao') {
    if (r?.segue === true) return !!c.atendido?.(agora);
    return r?.segue === false && palavrasDe(r.motivo) >= PALAVRAS_DO_MOTIVO;
  }
  return r?.segue !== undefined && palavrasDe(r.motivo) >= PALAVRAS_DO_MOTIVO;
}

/** Uma mudança proposta pela banca que está no desenho: um problema consertado ou uma sugestão seguida. */
export const mudou = (c: Comentario, r: Resposta | undefined, agora: Olhar) =>
  (c.tipo === 'problema' || (c.tipo === 'sugestao' && r?.segue === true)) && !!c.atendido?.(agora);

/* ── As tarefas ──────────────────────────────────────────────────────────── */

export interface ContextoDaBanca {
  /** Os desenhos levados, como estavam no dia em que foram levados. */
  levados: Entrega[];
  /** O arquivo da banca: uma prancha por desenho com arquivo, com o id do tipo. */
  arte: Arte;
  /** O rosto da última entrega, que é onde a mudança dele aparece. */
  rostoAgora?: MedidasDoRosto;
  respostas: Readonly<Record<string, Resposta>>;
  apresentacao: Readonly<Partial<Record<TipoDeDesenho, string>>>;
}

export const comentariosDaBanca = (c: Pick<ContextoDaBanca, 'levados'>) => c.levados.flatMap(comentariosDoDesenho);

export const olharAgora = (c: ContextoDaBanca, tipo: TipoDeDesenho): Olhar =>
  (tipo === 'rosto_vetorizado' ? { medidas: c.rostoAgora } : { prancha: c.arte.pranchas.find(p => p.id === tipo) });

export interface MetaDaBanca {
  id: string;
  titulo: string;
  detalhe?: string;
  passos: string[];
  feita: (c: ContextoDaBanca, comentarios: Comentario[]) => boolean;
  andamento?: (c: ContextoDaBanca, comentarios: Comentario[]) => string | undefined;
  dicas?: (c: ContextoDaBanca, comentarios: Comentario[]) => string[];
}

const comArquivo = (c: ContextoDaBanca) => c.levados.filter(e => 'svg' in e).map(e => e.tipo);
const levouTres = (c: ContextoDaBanca) => c.levados.length === DESENHOS_LEVADOS;

export const METAS_DA_BANCA: MetaDaBanca[] = [
  {
    id: 'levar',
    titulo: `Levar ${DESENHOS_LEVADOS} desenhos à banca`,
    detalhe: 'Os três que você fez no módulo 5, entregues.',
    passos: [
      'No caderno da banca, marque os três desenhos que você vai levar.',
      'Só aparece o desenho que já foi entregue na lição dele. Falta algum? A lista diz qual lição abrir.',
    ],
    feita: levouTres,
    andamento: c => `${c.levados.length} de ${DESENHOS_LEVADOS}`,
  },
  {
    id: 'classificar',
    titulo: 'Separar problema, sugestão e gosto',
    detalhe: 'Em cada comentário dos três profissionais.',
    passos: [
      'Leia cada comentário, e escolha embaixo dele se é problema, sugestão ou gosto.',
      'Problema impede o desenho de cumprir o que ele precisa fazer. Sugestão o deixaria melhor. Gosto é como aquela pessoa prefere.',
    ],
    feita: (c, cs) => levouTres(c) && cs.length > 0 && cs.every(k => c.respostas[k.id]?.classe === k.tipo),
    andamento: (c, cs) => (levouTres(c)
      ? andamentoDaClassificacao(cs.map(k => acerto(c.respostas[k.id]?.classe, c.respostas[k.id]?.classe === k.tipo)))
      : undefined),
    dicas: (c, cs) => dicasDaClassificacao(cs.map(k => [
      acerto(c.respostas[k.id]?.classe, c.respostas[k.id]?.classe === k.tipo),
      `${NOME_DO_PROFISSIONAL[k.profissional]}, sobre ${NOME_DO_DESENHO[k.desenho].toLowerCase()}: ${k.dica}`,
    ] as const)),
  },
  {
    id: 'responder',
    titulo: 'Responder a cada comentário',
    detalhe: 'O problema se conserta. A sugestão se segue ou se recusa com motivo. O gosto se decide, e o porquê vem junto.',
    passos: [
      'Em cada comentário, escolha se vai seguir ou não, e escreva por quê.',
      'Vai seguir? Abra o programa, faça a mudança no desenho e volte: o caderno diz se a mudança já aparece.',
      `O motivo tem de ter ${PALAVRAS_DO_MOTIVO} palavras ou mais: "não quis" não diz nada a quem pergunta.`,
    ],
    feita: (c, cs) => levouTres(c) && cs.length > 0 && cs.every(k => respondido(k, c.respostas[k.id], olharAgora(c, k.desenho))),
    andamento: (c, cs) => {
      if (!levouTres(c)) return undefined;
      const n = cs.filter(k => respondido(k, c.respostas[k.id], olharAgora(c, k.desenho))).length;
      return `${n} de ${cs.length} respondidos`;
    },
    dicas: (c, cs) => cs.flatMap(k => {
      const r = c.respostas[k.id];
      if (r?.segue === undefined || respondido(k, r, olharAgora(c, k.desenho))) return [];
      const quem = `${NOME_DO_PROFISSIONAL[k.profissional]}, sobre ${NOME_DO_DESENHO[k.desenho].toLowerCase()}`;
      if (r.segue && k.atendido) return [`${quem}: você vai seguir, e a mudança ainda não aparece no desenho.`];
      if (!r.segue && k.tipo === 'problema') return [`${quem}: dá para o desenho ficar como está e ainda funcionar?`];
      return [`${quem}: o motivo ainda não diz por quê.`];
    }),
  },
  {
    id: 'mudar',
    titulo: 'Mudar cada desenho com o que a banca propôs',
    detalhe: 'Ao menos uma mudança em cada desenho com arquivo: um problema consertado, ou uma sugestão seguida.',
    passos: [
      'Abra o programa: cada desenho levado é uma prancha.',
      'Faça a mudança que o comentário pede, e volte ao caderno para ver se ela aparece.',
      'O rosto não fica guardado, e por isso não precisa: a mudança dele se faz refazendo a lição.',
    ],
    feita: (c, cs) => levouTres(c) && comArquivo(c).every(t =>
      cs.some(k => k.desenho === t && mudou(k, c.respostas[k.id], olharAgora(c, t)))),
    andamento: (c, cs) => {
      if (!levouTres(c)) return undefined;
      const ts = comArquivo(c);
      const n = ts.filter(t => cs.some(k => k.desenho === t && mudou(k, c.respostas[k.id], olharAgora(c, t)))).length;
      return `${n} de ${ts.length} desenhos mudados`;
    },
  },
  {
    id: 'apresentar',
    titulo: 'Preparar o que vai dizer ao instrutor',
    detalhe: 'Para cada desenho: o que mudou, por causa de qual comentário, e o que ficou como estava, e por quê.',
    passos: [
      'No fim do caderno, cada desenho tem o antes e o depois lado a lado.',
      `Escreva, em ${PALAVRAS_DA_APRESENTACAO} palavras ou mais, o que mudou e por quê — e o comentário que você decidiu não seguir.`,
    ],
    feita: c => levouTres(c) && c.levados.every(e => palavrasDe(c.apresentacao[e.tipo]) >= PALAVRAS_DA_APRESENTACAO),
    andamento: c => (levouTres(c)
      ? `${c.levados.filter(e => palavrasDe(c.apresentacao[e.tipo]) >= PALAVRAS_DA_APRESENTACAO).length} de ${DESENHOS_LEVADOS}`
      : undefined),
  },
];
