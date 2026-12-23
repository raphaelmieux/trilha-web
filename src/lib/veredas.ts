import { supabase } from './supabase';
import { logActivity } from './progress';
import {
  VEREDAS, licoesDaVereda, codigoDaInsigniaDoLaboratorioDeVereda,
  type Vereda, type LicaoDeVereda,
} from '../curriculum/veredas';
import { objeto, type EventoDeAtividade } from './atividade';

/*
 * O que a plataforma guarda sobre o percurso de uma vereda.
 *
 * ── Nenhuma tabela nova ──────────────────────────────────────────────────
 * Cada tópico lido e cada laboratório vencido viram eventos em
 * `activity_events`, que é onde as insígnias já procuram tudo. Uma tabela
 * nova obrigaria a inventar histórico para quem já usa o aplicativo, e a
 * regra do catálogo de insígnias é justamente essa: todo critério sai do que
 * já é guardado.
 *
 * ── Por que no servidor, e não no navegador ──────────────────────────────
 * O rascunho de código fica no navegador porque é rascunho — some na entrega.
 * O percurso, não: quem lê metade no celular e metade no computador do clube
 * nunca chegaria ao fim se cada aparelho contasse a sua metade. E o clube
 * costuma ter um computador só, então o progresso não pode morar nele.
 *
 * ── O evento por tópico não vai para o mural ─────────────────────────────
 * Vinte e dois tópicos dariam vinte e duas linhas em "Atividade Recente", e
 * o mural viraria o registro de rolagem de página de alguém. Quem aparece lá
 * é o laboratório vencido e a vereda concluída.
 */

export const EVENTO_TOPICO = 'vereda_topico';
export const EVENTO_LABORATORIO = 'vereda_laboratorio';
export const EVENTO_TEORIA = 'vereda_teoria';
/*
  A teoria já vencida, refeita com todas as questões certas.

  A escada Sem erro conta a teoria de vereda feita sem errar nenhuma, e a
  vitória grava a nota só da primeira vez. Sem este evento, quem venceu com
  80% e voltou para fazer 100% nunca teria como registrar isso, e o topo da
  escada ficaria fora do alcance de quem fez tudo certo depois. Não é módulo
  vencido — o módulo já estava —, então não anda na ofensiva nem rende XP.
*/
export const EVENTO_TEORIA_PERFEITA = 'vereda_teoria_perfeita';
export const EVENTO_CONCLUSAO = 'vereda_completed';

/*
  Os nomes antigos continuam sendo lidos.

  A vereda se chamava mini-trilha por uma hora, e nessa hora houve quem lesse.
  Apagar o que essa pessoa fez para arrumar um nome seria cobrar dela o preço
  de uma decisão nossa. Grava-se o nome novo; leem-se os dois.
*/
const EVENTOS_DE_TOPICO = [EVENTO_TOPICO, 'mini_trilha_topico'];
const EVENTOS_DE_CONCLUSAO = [EVENTO_CONCLUSAO, 'mini_trilha_completed'];
const TODOS_OS_EVENTOS = [
  ...EVENTOS_DE_TOPICO, EVENTO_TEORIA, EVENTO_LABORATORIO, ...EVENTOS_DE_CONCLUSAO,
];

/** O que já foi vencido em cada vereda. */
export interface PercursoDeVereda {
  /** Lições vencidas, de qualquer tipo: teoria respondida, laboratório feito. */
  licoes: Set<string>;
  /*
    Tópicos abertos, do tempo em que abrir bastava para vencer a teoria.

    Não são mais gravados — a teoria agora se vence respondendo, como toda
    lição de teoria da plataforma. Continuam sendo lidos para que quem
    percorreu a vereda sob a regra antiga não perca o que fez: uma decisão
    nossa não se cobra de quem já andou.
  */
  topicos: Set<string>;
  /*
    Quando a pessoa venceu alguma coisa aqui pela última vez.

    É o que põe a vereda em ordem no "Continue aprendendo" do painel, ao
    lado das trilhas: quem estudou a CC002 ontem e a AP043 na semana passada
    precisa ver a CC002 primeiro. Sai do `created_at` dos mesmos eventos — nada
    novo é gravado, e o histórico de quem já percorreu entra junto.
  */
  ultimaVez?: string;
}

export type PercursoDasVeredas = Record<string, PercursoDeVereda>;

export const percursoVazio = (): PercursoDeVereda => ({ licoes: new Set(), topicos: new Set() });

/** Monta o percurso a partir dos eventos que já se tem em mãos. */
export function percursoDosEventos(eventos: EventoDeAtividade[]): PercursoDasVeredas {
  const feito: PercursoDasVeredas = {};
  for (const e of eventos) {
    const m = objeto(e.metadata);
    const vereda = typeof m.vereda === 'string' ? m.vereda
      : typeof m.trilha === 'string' ? m.trilha : null;
    if (!vereda) continue;

    let registrou = false;
    if (EVENTOS_DE_TOPICO.includes(e.event_type)) {
      const topico = typeof m.topico === 'string' ? m.topico : null;
      if (topico) { (feito[vereda] ??= percursoVazio()).topicos.add(topico); registrou = true; }
    } else if (e.event_type === EVENTO_LABORATORIO || e.event_type === EVENTO_TEORIA) {
      const licao = typeof m.licao === 'string' ? m.licao : null;
      if (licao) { (feito[vereda] ??= percursoVazio()).licoes.add(licao); registrou = true; }
    }
    /* Comparação de texto, e não de `Date`: o ISO do Postgres ordena certo
       como texto, e a mais recente vence em qualquer ordem de chegada. */
    const quando = e.created_at;
    if (registrou && quando && (!feito[vereda].ultimaVez || quando > feito[vereda].ultimaVez!)) {
      feito[vereda].ultimaVez = quando;
    }
  }
  return feito;
}

/**
 * Uma lição está vencida?
 *
 * O evento dela basta, para os dois tipos. A teoria aceita também o registro
 * antigo — todos os tópicos abertos —, que é o que quem percorreu a vereda
 * antes das questões tem gravado. Nada novo entra por esse caminho: o evento
 * de tópico deixou de ser escrito.
 */
export function licaoVencida(licao: LicaoDeVereda, feito: PercursoDeVereda | undefined): boolean {
  if (!feito) return false;
  if (feito.licoes.has(licao.id)) return true;
  return licao.tipo === 'teoria' && licao.topicos.every(t => feito.topicos.has(t.id));
}

/** Quantas lições de uma vereda já foram vencidas. */
export function licoesVencidas(vereda: Vereda, feito: PercursoDeVereda | undefined): number {
  return licoesDaVereda(vereda).filter(l => licaoVencida(l, feito)).length;
}

/** O que as veredas renderam para as escadas de conquista. */
export interface ConquistasNasVeredas {
  /** Lições vencidas, somadas em todas as veredas. */
  licoes: number;
  /** Teorias de vereda feitas sem errar nenhuma questão — contam na escada Sem erro. */
  teoriasPerfeitas: number;
  /** Módulos com todas as lições vencidas. */
  modulos: number;
  /**
   * Requisitos cumpridos — hoje, o mesmo número de `licoes`, e de propósito.
   *
   * Não é conta duplicada: é o que a trilha **já faz**. Lá, passar numa lição
   * grava o `requirement_progress` dos códigos que ela cita, e a mesma lição
   * anda nas duas escadas — a de Lições e a de Requisitos. A vereda não tem
   * requisito oficial para citar, e não vai ter: inventar um a puxaria para
   * dentro do percentual e do XP, que é o contrário de bônus. O que ela tem é
   * a lição, que é a unidade que ela pede que se demonstre.
   *
   * Então são dois nomes para o mesmo número **hoje**, e o campo existe
   * separado para o dia em que deixarem de ser: somar `licoes` nas duas
   * escadas lá no resumo esconderia a escolha dentro de uma linha que parece
   * um erro de digitação.
   */
  requisitos: number;
  /**
   * Os laboratórios vencidos, pelo código da insígnia de cada um.
   *
   * Sai do mesmo laço que conta as lições, e não de um segundo: duas leituras
   * dos mesmos eventos discordariam no primeiro ajuste, e a estante diria que a
   * pessoa venceu sete laboratórios enquanto a escada de Lições contava seis.
   */
  laboratoriosDeVereda: string[];
}

/**
 * O que foi vencido nas veredas, para as escadas de Lições e de Módulos.
 *
 * ── Por que isto precisou existir ────────────────────────────────────────
 * As duas escadas se alimentam de coisas que a vereda não tem: `lesson_attempts`,
 * que só a lição de trilha escreve, e requisito cumprido, que a vereda não
 * guarda de propósito. O efeito é que catorze lições de vereda vencidas somavam
 * **zero** em toda escada menos a de Veredas — quem percorresse três veredas
 * inteiras e nenhuma trilha tinha a estante dizendo que não estudou nada.
 *
 * Contar o que a vereda tem não desfaz a decisão de ela não virar `Specialty`:
 * requisito oficial ela continua não tendo, e inventar um a puxaria para dentro
 * do percentual e do XP, que é o contrário de bônus. Lição e módulo ela tem, e
 * é o que estas escadas contam — a de Requisitos inclusa, pela razão escrita
 * no campo `requisitos` logo acima: na trilha, a lição também anda nas duas.
 *
 * ── E ela mora aqui, e não no resumo ─────────────────────────────────────
 * É regra pura sobre eventos, como tudo o mais neste arquivo: `montarResumo`
 * fala com o banco, e uma conta escondida lá dentro só se testaria subindo um.
 *
 * Vale para toda vereda **registrada**, e não só para as abertas: o evento é a
 * prova de que a pessoa fez, e fechar uma vereda depois não desfaz o que ela já
 * venceu ali.
 */
export function conquistasNasVeredas(
  eventos: EventoDeAtividade[],
  /*
    O registro é parâmetro, com o de verdade por padrão, por uma razão só: a
    guarda do módulo sem lição não tem como ser exercitada contra `VEREDAS`
    hoje — vereda anunciada vem com a lista de módulos vazia, e não com módulo
    vazio dentro. A guarda existe para o dia em que alguém registrar o
    esqueleto de um módulo antes de escrever as lições dele, que é como as
    veredas desta leva vêm sendo construídas; sem o parâmetro, ela seria código
    que ninguém nunca leu, e a trava passaria sem ter conferido nada.
  */
  registro: Vereda[] = VEREDAS,
): ConquistasNasVeredas {
  const percurso = percursoDosEventos(eventos);
  let licoes = 0;
  let modulos = 0;
  const laboratoriosDeVereda: string[] = [];

  for (const vereda of registro) {
    const feito = percurso[vereda.id];
    if (!feito) continue;
    for (const modulo of vereda.modulos) {
      /*
        Módulo sem lição nenhuma não conta. Vereda anunciada tem módulos por
        escrever, e "todas vencidas" é verdade quando não há nenhuma — seria o
        "zero de zero é tudo" que `veredasConcluidas` já teve de consertar uma
        vez, agora premiando módulo que ninguém percorreu.
      */
      if (modulo.licoes.length === 0) continue;
      const vencidas = modulo.licoes.filter(l => licaoVencida(l, feito));
      licoes += vencidas.length;
      for (const l of vencidas) {
        if (l.tipo !== 'teoria') laboratoriosDeVereda.push(codigoDaInsigniaDoLaboratorioDeVereda(vereda.id, l.id));
      }
      if (vencidas.length === modulo.licoes.length) modulos += 1;
    }
  }

  /* `requisitos` sai de `licoes` por escrito, e não por um segundo laço que
     contaria a mesma coisa e discordaria no primeiro ajuste. */
  /* As teorias feitas sem errar nenhuma: a vitória com nota cheia, ou a
     refeita depois com nota cheia. Só as que existem no registro, pela mesma
     razão de o resto daqui só olhar o registro. */
  const existe = new Set(registro.flatMap(v => licoesDaVereda(v).filter(l => l.tipo === 'teoria').map(l => `${v.id}/${l.id}`)));
  const perfeitas = new Set<string>();
  for (const e of eventos) {
    if (e.event_type !== EVENTO_TEORIA && e.event_type !== EVENTO_TEORIA_PERFEITA) continue;
    const m = objeto(e.metadata);
    const chave = `${m.vereda ?? m.trilha}/${m.licao}`;
    const cheia = e.event_type === EVENTO_TEORIA_PERFEITA
      || (typeof m.total === 'number' && m.total > 0 && m.score === m.total);
    if (cheia && existe.has(chave)) perfeitas.add(chave);
  }

  return { licoes, modulos, requisitos: licoes, laboratoriosDeVereda, teoriasPerfeitas: perfeitas.size };
}

/**
 * Quais veredas foram percorridas até o fim.
 *
 * Toda lição vencida — a teoria lida e o laboratório feito. Acrescentar uma
 * lição a uma vereda já concluída a reabre para quem a terminou, e isso é o
 * certo: existe material novo que essa pessoa não viu. A insígnia já
 * conquistada não se perde, porque insígnia não se perde.
 */
export function veredasConcluidas(
  eventos: EventoDeAtividade[],
  /* O registro inteiro, com as anunciadas: parâmetro para a trava ter onde pôr uma. */
  registro: Vereda[] = VEREDAS,
): string[] {
  const percurso = percursoDosEventos(eventos);
  /*
    Só as abertas, e só as que têm lição.

    Uma vereda anunciada tem zero lições, e "zero vencidas de zero" satisfazia
    a igualdade: as trinta e uma que ainda não existem apareciam concluídas
    para todo mundo, insígnia inclusa. É o mesmo vazio que já enganou a
    verificação de links quebrados — comparação que o nada satisfaz precisa
    exigir que algo exista primeiro.
  */
  return registro.filter(v => !v.emConstrucao)
    .filter(v => {
      const total = licoesDaVereda(v).length;
      return total > 0 && licoesVencidas(v, percurso[v.id]) === total;
    })
    .map(v => v.id);
}

/** Busca só os eventos de vereda de alguém. */
export async function buscarPercurso(userId: string): Promise<EventoDeAtividade[]> {
  const { data } = await supabase
    .from('activity_events')
    .select('event_type, metadata, created_at')
    .eq('user_id', userId)
    .in('event_type', TODOS_OS_EVENTOS);
  return (data ?? []) as EventoDeAtividade[];
}

/**
 * Grava a lição vencida, e a conclusão quando ela for a última.
 *
 * `feito` é o que a tela já sabe: sem isso, entregar a mesma lição duas vezes
 * gravaria duas, e a contagem de "quanto venci" viraria "quantas vezes cliquei".
 */
export async function registrarLicaoVencida(
  userId: string,
  vereda: Vereda,
  licao: LicaoDeVereda,
  feito: PercursoDeVereda,
  /** A nota da teoria, quando quem chama a tem. */
  nota?: { score: number; total: number },
): Promise<boolean> {
  const perfeita = !!nota && nota.total > 0 && nota.score === nota.total;
  if (licaoVencida(licao, feito)) {
    if (licao.tipo !== 'teoria' || !perfeita) return false;
    await logActivity(userId, EVENTO_TEORIA_PERFEITA, { vereda: vereda.id, licao: licao.id });
    return true;
  }

  const evento = licao.tipo === 'teoria' ? EVENTO_TEORIA : EVENTO_LABORATORIO;
  await logActivity(userId, evento, {
    vereda: vereda.id, licao: licao.id,
    ...(licao.tipo === 'teoria' && nota ? { score: nota.score, total: nota.total } : {}),
  });

  const depois: PercursoDeVereda = {
    licoes: new Set(feito.licoes).add(licao.id),
    topicos: feito.topicos,
  };
  if (licoesVencidas(vereda, depois) === licoesDaVereda(vereda).length) {
    await logActivity(userId, EVENTO_CONCLUSAO, {
      vereda: vereda.id, codigo: vereda.code, licoes: licoesDaVereda(vereda).length,
    });
  }
  return true;
}
