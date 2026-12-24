import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { getProgressPercent, getProgressDetail, contagemDeRequisitos } from '../lib/progress';
import { getFamilias, preRequisitoCumprido } from '../curriculum';
import { useRequirementProgress } from '../hooks/useRequirementProgress';
import { useCertifications } from '../hooks/useCertifications';
import { useBadges } from '../hooks/useBadges';
import { useMinhasPosicoes } from '../hooks/useMinhasPosicoes';
import { useOfensiva } from '../hooks/useOfensiva';
import { useXp } from '../hooks/useXp';
import { useVeredas } from '../hooks/useVeredas';
import { useLicoesConcluidas } from '../hooks/useLicoesConcluidas';
import { getPublicName, nomeCompleto, ROTULO_DO_NIVEL, type Specialty, type Certification, type Tabela } from '../types';
import { coresDoProgresso, corDoPercentual } from '../lib/coresDoProgresso';
import { descreverAtividade } from '../lib/atividade';
import ProgressBar from '../components/ui/ProgressBar';
import Emblema from '../components/ui/Emblema';
import { EmptyState } from '../components/ui/PageState';
import { EsqueletoDoPainel } from '../components/ui/Esqueleto';
import SecaoDeVeredas from '../components/SecaoDeVeredas';
import ContinueAprendendo from '../components/ContinueAprendendo';
import type { ProgressMap } from '../lib/progress';
import { Lock, Award, Flame, Star, Clock, FileText, Medal, HardHat } from 'lucide-react';
import { MarcaEmTexto } from '../components/ui/BrandMark';
import TokenNoCartao from '../components/ui/TokenNoCartao';
import PainelDeTokens from '../components/ui/PainelDeTokens';
import { NOMES_DOS_EVENTOS_DAS_CURIOSIDADES } from '../lib/eventosDasCuriosidades';

/**
 * O card de uma trilha, em qualquer um dos seus três estados.
 *
 * Anunciada, bloqueada por pré-requisito, ou aberta. Antes eram dois cards
 * escritos à mão mais uma lista para "as outras", e cada estado repetia a mesma
 * marcação com pequenas diferenças. Aqui há um lugar só, e a trilha nova entra
 * sem que esta tela precise saber o nome dela.
 *
 * O código e o nível ficam numa linha própria, abaixo do nome. Estavam colados
 * ao nome com travessão — "AP034 — Internet" —, o que não é como nenhum
 * material de desbravador escreve.
 */
function CardDaTrilha({ e, progress, cert, liberada }: {
  e: Specialty;
  progress: ProgressMap;
  cert: Certification | undefined;
  liberada: boolean;
}) {
  const codes = e.requirements.map(r => r.code);
  const percent = getProgressPercent(codes, progress);
  const detalhe = getProgressDetail(codes, progress);
  const { feitos, total: totalDeRequisitos } = contagemDeRequisitos(codes, progress);
  const cores = coresDoProgresso(percent);

  const identificacao = (
    <div className="min-w-0">
      <h3 className="text-xl font-bold">{nomeCompleto(e)}</h3>
      <p className="text-sm mt-1" style={{ color: 'var(--color-text-dim)' }}>
        Nível {ROTULO_DO_NIVEL[e.level]}
      </p>
    </div>
  );

  /* Anunciada: o clube vê o que vem, acinzentado e sem link. */
  if (e.emConstrucao) {
    return (
      <div className="card p-6 opacity-60" style={{ border: '2px dashed var(--color-border)' }}>
        <div className="flex items-center gap-4 mb-3">
          <Emblema code={e.code} status="bloqueado" />
          {identificacao}
        </div>
        <span className="text-xs px-2 py-1 rounded inline-flex items-center gap-1 mb-2"
          style={{ backgroundColor: 'var(--color-secondary-a08)', color: 'var(--color-secondary)' }}>
          <HardHat className="w-3.5 h-3.5" /> Em construção
        </span>
        <p className="text-sm" style={{ color: 'var(--color-text-faint)' }}>{e.description}</p>
      </div>
    );
  }

  /* Bloqueada: o pré-requisito é cumprido pelo próprio bloqueio, e não por um
     módulo dentro da trilha pedindo prova do que a plataforma já sabe. */
  if (!liberada) {
    const anterior = e.preRequisito;
    return (
      <div className="card p-6 opacity-70">
        <div className="flex items-center gap-4 mb-3">
          <Emblema code={e.code} status="bloqueado" />
          {identificacao}
        </div>
        <p className="text-sm flex items-center gap-1.5" style={{ color: 'var(--color-text-faint)' }}>
          <Lock className="w-4 h-4" /> Conclua a {anterior} para abrir esta trilha.
        </p>
      </div>
    );
  }

  /*
    A caixa é um `<div>`, e não o `<Link>` que ela já foi.

    O certificado emitido virou um link próprio — e âncora dentro de âncora é
    HTML inválido: o navegador desmancha o encaixe e decide sozinho o que o
    clique de dentro faz. Então o cartão passou a ter dois links irmãos, um
    para a trilha e outro para o documento, e a moldura em volta deles não
    navega para lugar nenhum.
  */
  return (
    <div className="card p-6 transition"
      style={{ borderColor: percent === 100 ? 'var(--color-success-a20)' : 'var(--color-border)', transition: 'border-color 0.2s' }}
      onMouseEnter={ev => (ev.currentTarget.style.borderColor = cores.bordaAoPassar)}
      onMouseLeave={ev => (ev.currentTarget.style.borderColor = percent === 100 ? 'var(--color-success-a20)' : 'var(--color-border)')}>
      <Link to={`/especialidade/${e.code}`} className="block">
        <div className="flex items-center gap-4 mb-4">
          <Emblema
            code={e.code}
            status={cert ? 'certificado' : percent === 100 ? 'concluido' : 'em-andamento'}
          />
          {identificacao}
        </div>
        <div className="mb-3">
          <div className="flex justify-between text-sm mb-1">
            <span style={{ color: 'var(--color-text-muted)' }}>Progresso</span>
            <span className="font-semibold" style={{ color: corDoPercentual(percent) }}>{percent}%</span>
          </div>
          <ProgressBar percent={percent} partial={detalhe.parcial} color={cores.gradiente} />
        </div>
        <p className="text-xs" style={{ color: 'var(--color-text-dim)' }}>
          {feitos} de {totalDeRequisitos} requisitos concluídos
        </p>
      </Link>
      {cert && <TokenNoCartao cert={cert} />}
    </div>
  );
}

/* O que `select('*, specialties(*)')` traz: a matrícula e a trilha dela. */
type MatriculaComTrilha = Tabela<'enrollments'> & {
  specialties: Tabela<'specialties'> | null;
};

export default function DashboardPage() {
  const { profile } = useAuth();
  const { progress, loading: carregandoProgresso } = useRequirementProgress(profile?.id);
  const { certifications, getByCurriculum, loading: carregandoCertificados } = useCertifications(profile?.id);
  const { badges, loading: carregandoInsignias } = useBadges(profile?.id);
  const [enrollments, setEnrollments] = useState<MatriculaComTrilha[]>([]);
  const [recentEvents, setRecentEvents] = useState<Tabela<'activity_events'>[]>([]);
  const [noRanking, setNoRanking] = useState(false);
  const [loading, setLoading] = useState(true);
  const { posicoes, loading: carregandoPosicoes } = useMinhasPosicoes(profile?.id, noRanking);
  const { ofensiva, loading: carregandoOfensiva } = useOfensiva(profile?.id);
  /* O XP das vitórias, o mesmo do ranking — ver `useXp`. */
  const { xp, loading: carregandoXp } = useXp(profile?.id);
  /* O andamento das veredas e as lições vencidas moravam dentro das duas
     seções que os usam, cada uma com a sua consulta e o seu tempo de chegar.
     Aqui eles são buscados uma vez, e entram na mesma espera do resto. */
  const veredas = useVeredas(profile?.id);
  const { licoesFeitas, loading: carregandoLicoes } = useLicoesConcluidas(profile?.id);

  useEffect(() => {
    if (!profile) return;
    /* A consulta pode voltar depois de a tela sair. Escrever estado em
       componente desmontado é desperdício no navegador e erro num ambiente já
       desmontado — ver `useMontado`, que conta a história inteira. */
    let vivo = true;
    (async () => {
      const { data: enrolls } = await supabase.from('enrollments').select('*, specialties(*)').eq('user_id', profile.id);
      if (!vivo) return;
      setEnrollments(enrolls || []);
      /* As curiosidades gravam eventos que não são atividade de estudo — "Menu
         de contexto aberto" empurraria para fora do mural o que a pessoa fez.
         O filtro é na consulta, e não na tela: filtrar depois do `limit`
         deixaria o mural com duas linhas onde cabiam dez. */
      const { data: events } = await supabase.from('activity_events').select('*').eq('user_id', profile.id)
        .not('event_type', 'in', `(${NOMES_DOS_EVENTOS_DAS_CURIOSIDADES.join(',')})`)
        .order('created_at', { ascending: false }).limit(10);
      if (!vivo) return;
      setRecentEvents(events || []);
      /* A colocação só é buscada de quem optou por aparecer: para quem não
         optou, ela nem existe. */
      const { data: prefs } = await supabase
        .from('privacy_preferences').select('show_on_leaderboard').eq('user_id', profile.id).maybeSingle();
      if (!vivo) return;
      setNoRanking(!!prefs?.show_on_leaderboard);
      setLoading(false);
    })();
    return () => { vivo = false; };
  }, [profile]);

  /*
    O painel aparece inteiro, ou não aparece.

    Cada parte chegava no seu tempo: as trilhas logo, o "Continue aprendendo"
    bem depois — e ele nasce **em cima** das trilhas, então chegava empurrando
    para baixo a lista que a pessoa já estava lendo, às vezes no instante do
    clique. Os contadores do topo trocavam de 0 para o número de verdade, e a
    colocação no ranking surgia embaixo do nome.

    Enquanto qualquer consulta falta, a tela é o esqueleto dela. Quando a
    última chega, a página entra de uma vez, e nada muda de lugar depois.
  */
  const pronto = !!profile && !loading && !carregandoProgresso && !carregandoCertificados
    && !carregandoInsignias && !carregandoPosicoes && !carregandoOfensiva && !carregandoXp
    && !veredas.carregando && !carregandoLicoes;
  if (!profile || !pronto) return <EsqueletoDoPainel />;

  /*
    Tudo o que a tela precisa saber vem do currículo.

    Aqui havia seis constantes por trilha, escritas duas vezes — uma para a
    AP034 e outra para a AP035. Cada trilha nova pedia mais seis.
  */
  const familias = getFamilias();
  const concluiu = (code: string) => {
    const t = getFamilias().flatMap(f => f.trilhas).find(x => x.code === code);
    return !!t && t.requirements.length > 0
      && getProgressPercent(t.requirements.map(r => r.code), progress) === 100;
  };


  /* A última atividade de cada trilha é o `updated_at` da matrícula: toda
     lição e todo laboratório passam por `updateEnrollmentActivity`, e o
     gatilho do banco carimba a hora. É o que ordena o "Continue
     aprendendo" — `last_activity_date` ao lado só sabe o dia, e duas trilhas
     estudadas na mesma tarde empatariam. */
  const ultimaAtividade: Record<string, string> = {};
  for (const m of enrollments) {
    if (m.specialties?.code) ultimaAtividade[m.specialties.code] = m.updated_at;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold">Olá, {getPublicName(profile)}!</h1>
          {/* A colocação no ranking morava no quadro das insígnias, que saiu
              quando a Faixa passou a mostrar as conquistas inteiras. A Faixa
              não diz em que lugar a pessoa está no clube, então a linha fica
              aqui, ao lado do nome — sem ela, quem está no ranking só saberia
              abrindo a página dele. */}
          {posicoes.length > 0 && (
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1">
              {posicoes.map(({ periodo, rotulo, posicao, total: quantos }) => (
                <Link
                  key={periodo}
                  to="/ranking"
                  className="text-xs transition hover:opacity-80"
                  style={{ color: 'var(--color-text-dim)' }}
                >
                  {rotulo}:{' '}
                  {posicao === null ? (
                    /* Sem pontos na janela a pessoa nem entra na listagem —
                       dizer "último lugar" seria inventar uma colocação. */
                    <span style={{ color: 'var(--color-text-muted)' }}>sem pontos ainda</span>
                  ) : (
                    <span className="font-bold" style={{ color: 'var(--color-text)' }}>
                      {posicao}º de {quantos}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          )}
        </div>
        <div className="flex gap-4">
          <div className="card px-4 py-2 flex items-center gap-2">
            <Star className="w-5 h-5" style={{ color: 'var(--color-secondary)' }} />
            <div><span className="font-bold">{xp}</span> <span className="text-sm" style={{ color: 'var(--color-text-dim)' }}>XP</span></div>
          </div>
          <div className="card px-4 py-2 flex items-center gap-2">
            <Flame className="w-5 h-5" style={{ color: 'var(--color-primary)' }} />
            <div><span className="font-bold">{ofensiva}</span> <span className="text-sm" style={{ color: 'var(--color-text-dim)' }}>dias</span></div>
          </div>
          {/* Para a Faixa, e não para o perfil: o contador prometia insígnias
              e levava ao formulário de nome de usuário, que é onde elas
              deixaram de morar no dia em que as conquistas viraram página. */}
          <Link to="/faixa" className="card px-4 py-2 flex items-center gap-2 transition hover:opacity-80">
            <Medal className="w-5 h-5" style={{ color: 'var(--color-tertiary-light)' }} />
            <div><span className="font-bold">{badges.length}</span> <span className="text-sm" style={{ color: 'var(--color-text-dim)' }}>
              {badges.length === 1 ? 'insígnia' : 'insígnias'}
            </span></div>
          </Link>
        </div>
      </div>

      {/* Antes das listas: elas mostram tudo o que existe, e esta mostra o
          que a pessoa deixou pela metade e o próximo passo de cada grupo
          parado — ver ContinueAprendendo. */}
      <ContinueAprendendo
        progress={progress}
        ultimaAtividade={ultimaAtividade}
        liberada={e => preRequisitoCumprido(e, concluiu)}
        andamento={veredas.andamento}
        percursoDe={veredas.percursoDe}
        concluida={veredas.concluida}
        licoesFeitas={licoesFeitas}
      />

      {/*
        Uma seção por assunto, e dentro dela os níveis em ordem.

        Eram dois cards escritos à mão, AP034 e AP035, mais uma lista genérica
        para "as outras". Com sete trilhas e mais por vir, escrever cada uma é
        insustentável — e foi assim que a AP041 sumiu da tela no dia em que
        deixou de ser anunciada. Aqui não há trilha citada pelo nome: o que a
        tela sabe vem do currículo.
      */}
      {familias.map(({ nome, trilhas }) => (
        <section key={nome} className="space-y-3">
          <h2 className="text-lg font-bold" style={{ color: 'var(--color-text-soft)' }}>{nome}</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {trilhas.map(e => (
              <CardDaTrilha
                key={e.code}
                e={e}
                progress={progress}
                cert={getByCurriculum(e.code)}
                liberada={preRequisitoCumprido(e, concluiu)}
              />
            ))}
          </div>
        </section>
      ))}


      {/* Último bloco de cursos, antes das certificações: a mini-trilha é um
          percurso como os de cima, e por isso fica junto deles — depois, porque
          é o extra. Ficou uma vez no pé da página, atrás do mural de atividade,
          onde ninguém procura um curso. */}
      <SecaoDeVeredas andamento={veredas.andamento} concluida={veredas.concluida}
        getByCurriculum={getByCurriculum} />

      {/* O mesmo painel da Estante, pelo mesmo componente — ver PainelDeTokens. */}
      <PainelDeTokens certifications={certifications} />

      <div className="card p-6">
        <h2 className="font-bold mb-3 flex items-center gap-2">
          <Clock className="w-5 h-5" style={{ color: 'var(--color-success)' }} /> Atividade Recente
        </h2>
        {recentEvents.length === 0 ? (
          <EmptyState title="Nenhuma atividade ainda" description="Comece a estudar para ver seu progresso aqui!" />
        ) : (
          <ul className="space-y-2">
            {recentEvents.map(event => {
              const a = descreverAtividade(event);
              return (
                <li key={event.id} className="flex items-start gap-3 text-sm pb-2" style={{ borderBottom: '1px solid var(--color-bg-hover)' }}>
                  <span className="w-2 h-2 rounded-full flex-shrink-0 mt-1.5" style={{ backgroundColor: 'var(--color-primary)' }}></span>
                  <span className="min-w-0">
                    {a.trilha && (
                      <span className="font-mono text-xs mr-1.5" style={{ color: 'var(--color-secondary)' }}>{a.trilha}</span>
                    )}
                    <span className="font-medium" style={{ color: 'var(--color-text-soft)' }}>{a.texto}</span>
                    {a.detalhe && (
                      <span className="text-xs ml-1.5" style={{ color: 'var(--color-text-muted)' }}>({a.detalhe})</span>
                    )}
                  </span>
                  <span className="ml-auto text-xs flex-shrink-0 whitespace-nowrap" style={{ color: 'var(--color-text-faint)' }}>
                    {new Date(event.created_at).toLocaleString('pt-BR')}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="flex gap-3 flex-wrap">
        <Link to="/relatorio" className="btn-secondary"><FileText className="w-4 h-4 mr-1" /> Ver Relatório de Aprendizagem</Link>
        <Link to="/verificar" className="btn-secondary"><Award className="w-4 h-4 mr-1" /> Verificar <MarcaEmTexto marca="token" /></Link>
      </div>

    </div>
  );
}
