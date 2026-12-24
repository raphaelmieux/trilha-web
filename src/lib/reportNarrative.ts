import { ROTULO_DO_NIVEL, type Specialty, type Certification, type Badge } from '../types';
import { contagemDeRequisitos, requisitoDispensado, type ProgressMap } from './progress';
import { TIER_LABELS } from './badgeIcons';
import { NIVEIS_DA_INSIGNIA } from './nivelDaInsignia';

// Turns curriculum data + a user's progress into plain Portuguese prose. This lives
// apart from the page component so the wording can be unit-tested and adjusted
// without touching layout — the text is the deliverable here, since a club leader
// reads it to decide on granting the offline certification.

export interface ModuleNarrative {
  title: string;
  paragraph: string;
  /**
   * One sentence per requirement, each naming its official code.
   *
   * The module paragraph alone was not enough for the document's purpose. A club
   * leader confers with the specialty sheet in hand and needs to walk it item by
   * item; "no módulo Navegação e Pesquisa demonstrou domínio de seu único
   * requisito" gave them nothing to tick off. These sentences cite 6.1, 6.2 and
   * 6.3 by number, so the report can be read against the printed sheet line for
   * line — still as prose, which is what was asked for, not a table.
   */
  requirements: string[];
}

/**
 * Evidence a lab recorded while the student worked.
 *
 * Some requirements are demonstrations rather than knowledge — visiting three
 * sites, finding three passages in three versions — and the sheet asks the
 * instructor to *see* the result. What the student registered is carried here so
 * the sentence can state it, which is how this club chose to run those checks.
 */
export interface LabEvidence {
  visits?: { url: string; note: string }[];
  passages?: { reference: string; version: string; text: string }[];
  bibleSite?: string;
}

/**
 * A evidência mais recente de cada trilha, dos eventos `web_lab_completed`
 * em ordem do mais novo para o mais antigo.
 *
 * O navegador da AP034 e os sites da AP044 gravam o mesmo evento, e o
 * relatório lia só o último: quem fechasse a AP044 depois da AP034 via os
 * sites educativos escritos no requisito dos três sites da AP034, e a Bíblia
 * sumia. A trilha vem gravada no próprio evento.
 */
export function evidenciaPorTrilha(eventos: unknown[]): Record<string, LabEvidence> {
  const porTrilha: Record<string, LabEvidence> = {};
  for (const e of eventos) {
    if (!e || typeof e !== 'object') continue;
    const trilha = (e as { specialtyCode?: unknown }).specialtyCode;
    if (typeof trilha !== 'string' || porTrilha[trilha]) continue;
    porTrilha[trilha] = e as LabEvidence;
  }
  return porTrilha;
}

export interface SpecialtyNarrative {
  code: string;
  name: string;
  levelLabel: string;
  completedCount: number;
  totalCount: number;
  percent: number;
  started: boolean;
  opening: string;
  modules: ModuleNarrative[];
  pending: string | null;
  certification: string | null;
  certificate: Certification | null;
}

/**
 * "Definir download." -> "definir download", so the text can be spliced into a
 * running sentence. Proper nouns and acronyms keep their capitals: lowercasing
 * "WebLab" into "webLab" or "JPEG" into "jPEG" would look like a typo in a
 * document meant to be handed to a club leader.
 */
function toClause(description: string): string {
  const text = description.trim().replace(/\.+$/, '');
  const firstWord = text.split(/[\s:,]/)[0] ?? '';
  const hasInnerCapital = /[A-ZÀ-Þ0-9]/.test(firstWord.slice(1));
  return hasInnerCapital ? text : text.charAt(0).toLowerCase() + text.slice(1);
}

/**
 * Curriculum descriptions come in two shapes: actions ("Definir download") and
 * bare topics ("Elemento html", "JPEG, PNG, botões e header"). Only the former
 * reads correctly after "ser capaz de", so they are described separately.
 * Portuguese infinitives end in -ar/-er/-ir, and the verb may trail a negation
 * ("Nunca revelar...", "Não responder..."), so the first two words are checked.
 */
function isActionDescription(description: string): boolean {
  const words = description.trim().toLowerCase().split(/[\s:,]+/).slice(0, 2);
  return words.some(w => w.length >= 4 && /(ar|er|ir)$/.test(w));
}

/** ["a", "b", "c"] -> "a; b; e c" */
function joinClauses(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  return `${items.slice(0, -1).join('; ')}; e ${items[items.length - 1]}`;
}

function plural(n: number, one: string, many: string): string {
  return n === 1 ? one : many;
}


/**
 * One sentence stating how a single requirement was met, opening with its
 * official number so the report can be read against the printed sheet.
 *
 * Where a lab recorded what the student produced, the sentence says it. Where it
 * did not, the requirement's own wording is the statement — which is honest:
 * claiming evidence that was never captured would be worse than citing the
 * curriculum.
 */
/*
  Os requisitos que a evidência de um laboratório comprova, pelo código
  inteiro. Era pelo número do item, e o número se repete entre trilhas: a
  visita aos três sites da AP034 aparecia escrita no requisito 6.1 da AP044,
  que é o banco de dados.
*/
const REQUISITOS_DAS_VISITAS = ['AP034-6.1', 'AP044-5.1'];
const REQUISITOS_DOS_TEXTOS = ['AP034-6.2'];

function describeRequirement(code: string, description: string, evidence: LabEvidence): string {
  const item = code.split('-')[1] ?? code;
  const lead = `Requisito ${item} — ${toClause(description)}`;

  if (REQUISITOS_DAS_VISITAS.includes(code) && evidence.visits?.length) {
    const listed = evidence.visits
      .filter(v => v.url.trim())
      .map(v => `${v.url} (${v.note})`);
    if (listed.length > 0) {
      return `${lead}: foram visitados e descritos ${joinClauses(listed)}.`;
    }
  }

  if (REQUISITOS_DOS_TEXTOS.includes(code) && evidence.passages?.length) {
    const listed = evidence.passages
      .filter(p => p.reference.trim() && p.version.trim())
      .map(p => `${p.reference} na versão ${p.version}`);
    if (listed.length > 0) {
      const site = evidence.bibleSite ? `, em ${evidence.bibleSite}` : '';
      return `${lead}: foram localizados ${joinClauses(listed)}${site}.`;
    }
  }

  return `${lead}: concluído e registrado pela plataforma.`;
}

export function buildSpecialtyNarrative(
  specialty: Specialty,
  progress: ProgressMap,
  certifications: Certification[],
  studentName: string,
  evidence: LabEvidence = {},
): SpecialtyNarrative {
  const levelLabel = ROTULO_DO_NIVEL[specialty.level];
  const requirements = specialty.requirements;
  const isDone = (code: string) => progress[code]?.status === 'completed';

  const completed = requirements.filter(r => isDone(r.code));
  /* O desenho que a pessoa não escolheu, depois de fazer os três que a folha
     pede, não está "em estudo": ver `gruposDeEscolha.ts`. */
  const pendingReqs = requirements.filter(r => !isDone(r.code) && !requisitoDispensado(r.code, progress));
  const contagem = contagemDeRequisitos(requirements.map(r => r.code), progress);
  const percent = contagem.total === 0
    ? 0
    : Math.round((contagem.feitos / contagem.total) * 100);
  const started = completed.length > 0;

  /* Pelo código da trilha, não pelo grau: três especialidades podem ser
     básicas, e procurar pelo grau anexaria ao relatório de uma o certificado
     de outra. */
  const certificate = certifications.find(c =>
    c.status === 'active' && c.curriculum_code === specialty.code
  ) || null;

  let opening: string;
  if (!started) {
    opening = `${studentName} ainda não registrou conclusão de requisitos na especialidade ${specialty.code} — ${specialty.name} (nível ${levelLabel.toLowerCase()}). Esta seção permanece em aberto e será preenchida à medida que a trilha for percorrida.`;
  } else if (percent === 100) {
    opening = `Na especialidade ${specialty.code} — ${specialty.name}, de nível ${levelLabel.toLowerCase()}, ${studentName} concluiu a integralidade dos ${contagem.total} requisitos previstos no currículo oficial, percorrendo todos os módulos teóricos e práticos da trilha. O detalhamento a seguir descreve, módulo a módulo, as competências efetivamente demonstradas.`;
  } else {
    opening = `Na especialidade ${specialty.code} — ${specialty.name}, de nível ${levelLabel.toLowerCase()}, ${studentName} concluiu ${contagem.feitos} ${plural(contagem.feitos, 'requisito', 'requisitos')} de um total de ${contagem.total} previstos no currículo oficial, o que corresponde a ${percent}% da trilha. O detalhamento a seguir descreve as competências já demonstradas e os pontos que seguem em estudo.`;
  }

  const modules: ModuleNarrative[] = [];
  for (const module of specialty.modules) {
    const moduleCodes = [...new Set(module.lessons.flatMap(l => l.requirementCodes))];
    if (moduleCodes.length === 0) continue;

    const moduleReqs = moduleCodes
      .map(code => requirements.find(r => r.code === code))
      .filter((r): r is NonNullable<typeof r> => !!r);
    const doneReqs = moduleReqs.filter(r => isDone(r.code));
    if (doneReqs.length === 0) continue;

    const allDone = doneReqs.length === moduleReqs.length;

    const scope = module.description
      ? `, que trata de ${toClause(module.description)},`
      : '';

    const coverage = allDone
      ? `demonstrou domínio de ${plural(moduleReqs.length, 'seu único requisito', `todos os ${moduleReqs.length} requisitos`)}`
      : `demonstrou domínio de ${doneReqs.length} dos ${moduleReqs.length} requisitos`;

    const actions = doneReqs.filter(r => isActionDescription(r.description));
    const topics = doneReqs.filter(r => !isActionDescription(r.description));

    const parts: string[] = [];
    if (actions.length > 0) {
      parts.push(`evidenciando ser capaz de: ${joinClauses(actions.map(r => toClause(r.description)))}`);
    }
    if (topics.length > 0) {
      // Standalone, this clause continues "demonstrou domínio de...", so it has to
      // stay in the gerund to agree with that verb. Following an action clause it
      // starts a new sentence and becomes finite instead.
      const lead = actions.length > 0
        ? 'domina ainda os seguintes conteúdos'
        : 'abrangendo os seguintes conteúdos';
      parts.push(`${lead}: ${joinClauses(topics.map(r => toClause(r.description)))}`);
    }

    const detail = parts.length === 2
      ? `${parts[0]}. ${parts[1].charAt(0).toUpperCase()}${parts[1].slice(1)}`
      : parts[0] ?? '';

    modules.push({
      title: module.title,
      paragraph: `No módulo ${module.title}${scope} ${coverage}, ${detail}.`,
      requirements: doneReqs.map(r => describeRequirement(r.code, r.description, evidence)),
    });
  }

  const pending = pendingReqs.length > 0 && started
    ? `Seguem em estudo, ainda sem registro de conclusão, os seguintes pontos do currículo: ${joinClauses(pendingReqs.map(r => toClause(r.description)))}.`
    : null;

  let certification: string | null = null;
  if (certificate) {
    const issued = new Date(certificate.issued_at).toLocaleDateString('pt-BR', {
      day: '2-digit', month: 'long', year: 'numeric',
    });
    certification = `A trilha foi encerrada com aprovação na avaliação final, o que resultou na emissão do Token.Web() de nível ${levelLabel.toLowerCase()}, registrado sob o código ${certificate.code} em ${issued}. O certificado correspondente segue anexo a este relatório e sua autenticidade pode ser conferida publicamente, a qualquer tempo, informando esse código na página de verificação da plataforma.`;
  } else if (percent === 100) {
    certification = `Embora todos os requisitos do currículo estejam concluídos, a avaliação final ainda não foi realizada ou não atingiu o aproveitamento mínimo exigido, de modo que o Token.Web() correspondente ainda não foi emitido.`;
  }

  return {
    code: specialty.code,
    name: specialty.name,
    levelLabel,
    completedCount: contagem.feitos,
    totalCount: contagem.total,
    percent,
    started,
    opening,
    modules,
    pending,
    certification,
    certificate,
  };
}

/** Closing paragraph that ties both specialties together for the club authority. */
/**
 * Introduces the achievements section in prose.
 *
 * A badge list on its own reads as decoration to someone outside the platform.
 * The sentence says what the badges are — earned by conduct over time, not
 * awarded for finishing — and counts them by tier, which is the part a club
 * leader can weigh.
 */
export function buildBadgeParagraph(badges: Badge[], studentName: string): string {
  if (badges.length === 0) return '';

  /* Da classe mais alta para a mais baixa, e a lista sai de
     `NIVEIS_DA_INSIGNIA` em vez de ser escrita aqui: eram três nomes à mão, e
     no dia em que viraram sete o relatório entregue ao clube continuaria
     contando três e somando doze insígnias como se fossem cinco. */
  const quantas = (tier: Badge['tier']) => badges.filter(b => b.tier === tier).length;
  const counts = [...NIVEIS_DA_INSIGNIA].reverse()
    .map(tier => ({ tier, n: quantas(tier) }))
    .filter(({ n }) => n > 0)
    .map(({ tier, n }) => `${n} de ${TIER_LABELS[tier]}`);

  const tally = counts.length === 1
    ? counts[0]
    : `${counts.slice(0, -1).join(', ')} e ${counts[counts.length - 1]}`;

  /* "em toda a plataforma", e não "nesta trilha": as insígnias premiam
     constância e desempenho que atravessam especialidades, então continuam as
     mesmas quando o relatório cobre só uma. Dizer isso evita que a liderança
     leia uma insígnia de sequência de estudo como prova da trilha em questão. */
  const opening = badges.length === 1
    ? `${studentName} conquistou uma insígnia em toda a sua trajetória na plataforma`
    : `${studentName} conquistou ${badges.length} insígnias em toda a sua trajetória na plataforma — ${tally}`;

  return `${opening}. As insígnias não são concedidas pela simples conclusão de atividades: cada uma reconhece um comportamento sustentado ao longo do tempo, como a constância de estudo em dias seguidos ou o desempenho máximo em uma avaliação. Por abrangerem tudo o que foi feito na plataforma, não se restringem às especialidades listadas acima. Seguem descritas abaixo.`;
}

export function buildClosingParagraph(
  narratives: SpecialtyNarrative[],
  studentName: string,
  attemptsCount: number,
  averageScore: number,
): string {
  const certified = narratives.filter(n => n.certificate);
  const fullyDone = narratives.filter(n => n.percent === 100);

  let text = '';

  if (certified.length === narratives.length && narratives.length > 0) {
    /* O relatório passou a cobrir um conjunto escolhido, que pode ser de uma
       só especialidade — "as duas" estava fixo aqui e mentiria nesse caso. */
    const quantas = narratives.length === 1
      ? `a especialidade ${narratives[0].code}`
      : `as ${narratives.length === 2 ? 'duas' : narratives.length} especialidades deste relatório`;
    const ambas = narratives.length === 1 ? 'obtendo a respectiva certificação' : 'obtendo certificação em todas';
    text += `${studentName} concluiu integralmente ${quantas}, ${ambas}. `;
  } else if (certified.length > 0) {
    text += `${studentName} obteve certificação em ${certified.length} ${plural(certified.length, 'especialidade', 'especialidades')} (${certified.map(n => n.code).join(' e ')}). `;
  } else if (fullyDone.length > 0) {
    text += `${studentName} completou os requisitos curriculares de ${fullyDone.map(n => n.code).join(' e ')}, restando a realização da avaliação final para a emissão da certificação. `;
  } else {
    text += `${studentName} encontra-se em estudo na Trilha.Web(). `;
  }

  if (attemptsCount > 0) {
    text += `Ao longo do estudo foram registradas ${attemptsCount} ${plural(attemptsCount, 'atividade avaliada', 'atividades avaliadas')}, com aproveitamento médio de ${averageScore}%. `;
  }

  text += `Todo o progresso descrito neste relatório foi registrado automaticamente pela plataforma no momento em que cada atividade foi realizada, não dependendo de autodeclaração. Este documento é apresentado à liderança do clube para subsidiar o reconhecimento das especialidades no registro oficial do Clube de Desbravadores.`;

  return text;
}
