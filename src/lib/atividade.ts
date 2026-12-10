import { getSpecialty, getAllSpecialties } from '../curriculum';
import { motorDoLaboratorio } from './motorDoLaboratorio';
import { VEREDAS, licoesDaVereda } from '../curriculum/veredas';
import type { Json, LabType } from '../types';

/*
 * O que dizer de cada coisa que a pessoa fez.
 *
 * O painel mostrava o `event_type` cru, com os sublinhados trocados por espaços:
 * "lesson completed", "certification issued", "file manager completed". Em
 * inglês, e sem dizer de qual trilha nem de qual lição — o que sobra é a data,
 * e a data sozinha não conta história nenhuma.
 *
 * Aqui cada evento vira uma frase com a trilha na frente e o nome da lição
 * dentro, quando dá para saber: "AP041 · Laboratório concluído: Mexendo em
 * pastas e arquivos".
 *
 * A trilha e a lição são deduzidas do que já está gravado, e não de campos
 * novos: os eventos antigos, que estão no banco desde antes, precisam continuar
 * legíveis. Por isso as várias tentativas em `trilhaDoEvento` e a busca da
 * lição pelo tipo de laboratório.
 */

export interface EventoDeAtividade {
  id?: string;
  event_type: string;
  /* `Json`, e não `Record<string, unknown>`: a coluna é jsonb, e jsonb aceita
     lista e escalar também. Prometer objeto era prometer o que o banco não
     garante — `objeto()` logo abaixo é quem resolve isso na leitura. */
  metadata?: Json | null;
  curriculum_version?: string | null;
  created_at?: string;
}

export interface AtividadeDescrita {
  /** O código da trilha, quando dá para saber. */
  trilha?: string;
  /** A frase principal, já em português. */
  texto: string;
  /** Um detalhe secundário — a nota, o código do certificado. */
  detalhe?: string;
}

const texto = (v: unknown): string | undefined =>
  typeof v === 'string' && v.trim() ? v.trim() : undefined;

/* Só objeto tem campo para ler. Lista, escalar e nulo viram {} e caem nos
   mesmos caminhos de "não sei" que já existiam. */
export const objeto = (v: Json | null | undefined): Record<string, unknown> =>
  v !== null && typeof v === 'object' && !Array.isArray(v) ? v : {};

/** O código da trilha, procurado em tudo o que o evento pode carregar. */
export function trilhaDoEvento(e: EventoDeAtividade): string | undefined {
  const m = objeto(e.metadata);
  const direto = texto(m.specialtyCode) ?? texto(m.especialidade);
  if (direto) return direto;

  /* A página de lição grava o código da trilha na coluna de versão do
     currículo — é onde ele coube quando a função foi escrita. */
  const naColuna = texto(e.curriculum_version);
  if (naColuna && /^AP\d{3}$/.test(naColuna)) return naColuna;

  /* Último recurso: o prefixo do código da lição ("AP041.5-L1") ou do
     requisito ("AP041-5.1"). */
  const codigo = texto(m.lessonCode) ?? texto(m.requirementCode);
  const casou = codigo?.match(/^(AP\d{3})[.-]/);
  return casou?.[1];
}

/**
 * De qual laboratório cada evento fala.
 *
 * Os laboratórios gravam o próprio nome no tipo do evento, mas não o código da
 * lição. Como cada trilha usa um laboratório uma vez só — há teste garantindo
 * isso em curriculum/index.test.ts —, o tipo do laboratório é suficiente para
 * achar a lição e, com ela, o título que a pessoa viu na tela.
 */
export const LABORATORIO_DO_EVENTO: Record<string, LabType> = {
  ai_lab_completed: 'ai_lab',
  code_lab_completed: 'code_lab',
  cuidados_concluido: 'computer_care',
  diagrama_concluido: 'diagrama_binario',
  file_manager_completed: 'file_manager',
  filipenses_completed: 'filipenses',
  formatacao_concluida: 'formatacao_texto',
  /* O evento antigo continua valendo, apontando para a metade que herdou o
     assunto: quem concluiu o laboratório de antes não perde o que fez. */
  image_lab_completed: 'image_compress',
  image_compress_completed: 'image_compress',
  image_create_completed: 'image_create',
  mail_lab_completed: 'mail_lab',
  operacoes_concluidas: 'operacoes_arquivo',
  pact_completed: 'pact_builder',
  pesquisa_concluida: 'pesquisa_web',
  site_lab_completed: 'site_lab',
  threat_lab_completed: 'threat_lab',
  web_lab_completed: 'web_lab',
};

/** Os que não concluem nada — são passos dentro de um laboratório. */
/*
  Os eventos de vereda, e por que eles precisavam de frase própria.

  O mural mostrava "Vereda teoria", "Vereda laboratorio" e "Vereda completed" —
  o `event_type` cru com os sublinhados trocados por espaços, que é o que a
  saída de último recurso faz com o que ninguém descreveu. Ao lado de "AP041 ·
  Laboratório concluído: Mexendo em pastas e arquivos", a mesma pessoa via as
  próprias catorze lições de vereda como catorze linhas iguais, sem dizer de
  qual vereda nem de qual lição — e a data sozinha não conta história nenhuma.

  Tudo o que a frase precisa já estava gravado: o evento carrega o **id** da
  vereda e o **id** da lição desde sempre. O nome antigo do campo também é
  lido, porque quando a vereda se chamava mini-trilha o id dela ia em `trilha`,
  e uma decisão nossa não se cobra de quem já andou.
*/
const EVENTOS_DE_VEREDA: Record<string, string> = {
  vereda_teoria: 'Teoria da vereda concluída',
  vereda_teoria_perfeita: 'Teoria da vereda refeita sem erro',
  vereda_laboratorio: 'Laboratório da vereda concluído',
  vereda_completed: 'Vereda concluída',
  mini_trilha_completed: 'Vereda concluída',
  vereda_topico: 'Tópico da vereda lido',
  mini_trilha_topico: 'Tópico da vereda lido',
};

/** A vereda de um evento, pelo id gravado — e pelo nome de campo antigo. */
function veredaDoEvento(m: Record<string, unknown>) {
  const id = texto(m.vereda) ?? texto(m.trilha);
  return id ? VEREDAS.find(v => v.id === id) : undefined;
}

const PASSOS: Record<string, string> = {
  mail_sent: 'E-mail enviado no laboratório',
  threat_sim_run: 'Simulação de ameaça executada',
  text_saved: 'Rascunho do texto salvo',
  redacao_montada: 'Texto da redação montado',
  ai_generation: 'Pedido feito à IA',
  ai_redacao: 'Resposta conferida na redação',
  /* Do laboratório de pré-requisito, aposentado quando o bloqueio da trilha
     passou a cumprir esse papel sozinho. Os eventos dele continuam no banco, e
     continuam legíveis. */
  prerequisite_verified: 'Pré-requisito conferido',
};

/**
 * De qual laboratório o evento fala, de verdade.
 *
 * O mapa acima resolve a maioria: um tipo de evento, um laboratório. Três
 * ficavam de fora, e o preço não era cosmético — `lab_text_editor`,
 * `lab_redacao_guiada` e `lab_table_challenge` existiam no catálogo de
 * insígnias e na tabela do banco, e nunca podiam ser conquistadas, porque o
 * critério delas espera um laboratório que este mapa nunca nomeava. (A
 * primeira foi aposentada depois: a lição dela passou à redação guiada.)
 *
 * `text_submitted` é gravado pela redação guiada e foi gravado, antes dela,
 * pelo editor de texto, que saiu do código junto com a insígnia. E
 * `table_challenge` é o CodeLab noutra variante, então grava
 * `code_lab_completed` igual à lição de HTML — as duas convivem na AP035.
 *
 * O que desempata já está gravado: `lessonCode`. Com ele, o laboratório sai da
 * própria lição no currículo, que é a fonte da verdade sobre qual mecânica
 * aquela lição usa. Sem ele — eventos antigos do editor de texto — resta a
 * trilha, e a lição de escrita dela hoje é a redação guiada: é a mesma
 * insígnia que a migration da aposentadoria deu a quem tinha a do editor, e
 * por isso o histórico e a estante dizem a mesma coisa.
 */
export function laboratorioDoEvento(e: EventoDeAtividade): LabType | undefined {
  const m = objeto(e.metadata);

  /* A lição citada manda, quando existe: ela sabe a própria mecânica. */
  const codigo = texto(m.lessonCode);
  if (codigo) {
    for (const t of getAllSpecialties()) {
      const l = t.modules.flatMap(x => x.lessons).find(x => x.code === codigo);
      if (l?.labType) return l.labType;
    }
  }

  /* Entrega de texto sem lição: é a redação guiada da trilha, e só a trilha
     diz qual. */
  const entrega = e.event_type === 'text_submitted';
  const doMapa = LABORATORIO_DO_EVENTO[e.event_type] ?? (entrega ? 'redacao_guiada' : undefined);
  if (!doMapa) return undefined;

  /*
    Sem a lição, a trilha desempata — porque um mesmo motor serve a mais de uma
    trilha, cada uma com o seu tipo. O evento diz o motor (`web_lab_completed`
    é o do navegador); a lição da trilha com aquele motor diz o tipo. Sem isso, a
    visita aos sites da AP044 gravada sem a lição contaria como o laboratório
    de navegação da AP034.
  */
  const trilha = trilhaDoEvento(e);
  const t = trilha ? getSpecialty(trilha) : undefined;
  const daTrilha = t?.modules.flatMap(x => x.lessons)
    .find(x => x.labType && motorDoLaboratorio(x.labType) === motorDoLaboratorio(doMapa));
  if (daTrilha?.labType) return daTrilha.labType;
  return entrega ? undefined : doMapa;
}

/**
 * Onde mora o laboratório — quando dá para saber.
 *
 * Um mesmo tipo de laboratório pode servir a mais de uma trilha. A redação
 * guiada é a primeira: nasceu na AP041 e passou a montar também o relatório da
 * AP034, porque a mecânica é boa e o requisito das duas é o mesmo tipo de
 * texto.
 *
 * Isso torna o tipo, sozinho, insuficiente para achar a lição. Antes ele
 * bastava, e a função devolvia a primeira ocorrência do currículo inteiro — o
 * que, com dois usos, nomearia a lição de uma trilha para o evento da outra.
 *
 * Com a trilha conhecida, procura só dentro dela. Sem a trilha, só responde se
 * o laboratório existir num lugar só; havendo dois, devolve nada. O painel
 * então diz "Laboratório concluído", sem nomear a lição. Frase mais pobre e
 * verdadeira vale mais que frase completa e errada — é a mesma escolha do
 * certificado ilegível, que se declara revogado em vez de válido.
 */
function acharLicaoPorLaboratorio(lab: LabType, trilha?: string): { trilha: string; titulo: string } | undefined {
  const achados: { trilha: string; titulo: string }[] = [];
  for (const t of getAllSpecialties()) {
    if (trilha && t.code !== trilha) continue;
    const l = t.modules.flatMap(m => m.lessons).find(x => x.labType === lab);
    if (l) achados.push({ trilha: t.code, titulo: l.title });
  }
  return achados.length === 1 ? achados[0] : undefined;
}

function tituloDaLicao(trilha: string | undefined, achar: (l: { labType?: LabType; code: string }) => boolean): string | undefined {
  if (!trilha) return undefined;
  const t = getSpecialty(trilha);
  return t?.modules.flatMap(m => m.lessons).find(achar)?.title;
}

export function descreverAtividade(e: EventoDeAtividade): AtividadeDescrita {
  const m = objeto(e.metadata);
  const trilha = trilhaDoEvento(e);

  if (e.event_type === 'certification_issued') {
    /* `code` é como o servidor escreve, `certCode` como o aplicativo escrevia.
       O aplicativo parou — as duas linhas iguais no mural eram esta e a do
       servidor —, e o registro antigo continua sendo lido. */
    return { trilha, texto: 'Certificado emitido', detalhe: texto(m.code ?? m.certCode) };
  }

  if (e.event_type === 'final_exam_completed') {
    const nota = typeof m.score === 'number' && typeof m.total === 'number'
      ? `${m.score} de ${m.total}` : undefined;
    return { trilha, texto: 'Avaliação final concluída', detalhe: nota };
  }

  if (e.event_type === 'lesson_completed') {
    const codigo = texto(m.lessonCode);
    const titulo = tituloDaLicao(trilha, l => l.code === codigo);
    const nota = typeof m.score === 'number' && typeof m.total === 'number'
      ? `${m.score} de ${m.total}` : undefined;
    return {
      trilha,
      texto: titulo ? `Lição concluída: ${titulo}` : 'Lição concluída',
      detalhe: nota,
    };
  }

  if (e.event_type === 'text_submitted') {
    /* A lição gravada manda: a AP045 tem dois relatórios, e "a primeira lição
       de escrita da trilha" daria o nome do outro. Sem ela, eventos antigos,
       a trilha tinha um só. */
    const codigo = texto(m.lessonCode);
    const titulo = (codigo ? tituloDaLicao(trilha, l => l.code === codigo) : undefined)
      ?? tituloDaLicao(trilha, l => !!l.labType && motorDoLaboratorio(l.labType) === 'redacao_guiada');
    return { trilha, texto: titulo ? `Relatório enviado: ${titulo}` : 'Relatório enviado' };
  }

  const lab = LABORATORIO_DO_EVENTO[e.event_type];
  if (lab) {
    const codigo = texto(m.lessonCode);
    const porCodigo = codigo ? tituloDaLicao(trilha, l => l.code === codigo) : undefined;
    if (porCodigo) return { trilha, texto: `Laboratório concluído: ${porCodigo}` };

    /*
      Os eventos gravados antes de os laboratórios registrarem a trilha e a
      lição — e são a maioria do histórico de quem já usou a plataforma.

      Deles só vem o tipo do evento. Para quase todos os laboratórios isso
      basta, porque existem num lugar só: `file_manager` na AP041, `web_lab`
      na AP034. Para os que servem a mais de uma trilha, o tipo não decide, e
      aí a frase sai sem o nome da lição em vez de sair com o nome errado.
    */
    const achada = acharLicaoPorLaboratorio(lab, trilha);
    if (achada) return { trilha: trilha ?? achada.trilha, texto: `Laboratório concluído: ${achada.titulo}` };

    return { trilha, texto: 'Laboratório concluído' };
  }

  const daVereda = EVENTOS_DE_VEREDA[e.event_type];
  if (daVereda) {
    const vereda = veredaDoEvento(m);
    /*
      O código da vereda ocupa o mesmo lugar que o da trilha na linha do mural —
      é o rótulo que diz de onde a atividade veio, e a página pública já o usa
      assim para o certificado de vereda. Sem ele a linha fica dizendo
      "Laboratório da vereda concluído" sem dizer de qual.
    */
    const codigo = vereda?.code ?? texto(m.codigo);

    /* A lição, quando o evento diz qual. Nem todo evento de vereda tem uma: o
       de conclusão fala da vereda inteira. */
    const idDaLicao = texto(m.licao);
    const titulo = vereda && idDaLicao
      ? licoesDaVereda(vereda).find(l => l.id === idDaLicao)?.titulo
      : undefined;

    if (titulo) return { trilha: codigo, texto: `${daVereda}: ${titulo}` };
    return { trilha: codigo, texto: daVereda, detalhe: vereda?.name };
  }

  const passo = PASSOS[e.event_type];
  if (passo) return { trilha, texto: passo };

  /*
    O que ainda não tem frase própria.

    Um evento novo entra por aqui em vez de sumir da lista, e aparece legível o
    bastante para alguém perceber que falta descrevê-lo. Some o sublinhado e
    entra a maiúscula inicial — nada além disso, porque inventar tradução para
    um tipo desconhecido diria uma coisa que ninguém escreveu.
  */
  const cru = e.event_type.replace(/_/g, ' ');
  return { trilha, texto: cru.charAt(0).toUpperCase() + cru.slice(1) };
}
