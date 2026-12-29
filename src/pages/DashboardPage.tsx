import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { getProgressPercent } from '../lib/progress';
import { getFamilias, preRequisitoCumprido } from '../curriculum';
import { VEREDAS, veredasPorFamilia, preRequisitoDaVeredaCumprido, type Vereda } from '../curriculum/veredas';
import { useRequirementProgress } from '../hooks/useRequirementProgress';
import { useCertifications } from '../hooks/useCertifications';
import { useBadges } from '../hooks/useBadges';
import { useMinhasPosicoes } from '../hooks/useMinhasPosicoes';
import { useOfensiva } from '../hooks/useOfensiva';
import { useXp } from '../hooks/useXp';
import { useVeredas } from '../hooks/useVeredas';
import { useLicoesConcluidas } from '../hooks/useLicoesConcluidas';
import { useTelaEstreita } from '../hooks/useTelaEstreita';
import { getPublicName, type Specialty, type Tabela } from '../types';
import { descreverAtividade } from '../lib/atividade';
import { continueAprendendo } from '../lib/continuar';
import { trilhaTravada } from '../lib/recomendacoes';
import { noDaTrilha, noDaVereda } from '../lib/mapaDoInicio';
import { semanaDaOfensiva, FUSO_DE_BRASILIA } from '../lib/ofensiva';
import { ultimasDaFaixa } from '../lib/faixa/ultimasDaFaixa';
import { EmptyState } from '../components/ui/PageState';
import { EsqueletoDoPainel } from '../components/ui/Esqueleto';
import { Destaque, TambemEmAndamento, ParaComecar } from '../components/inicio/DestaqueDoInicio';
import { QuadroDaOfensiva, QuadroDoXp, QuadroDaFaixa } from '../components/inicio/QuadrosDoInicio';
import { MapaDasTrilhas, MapaDasVeredas } from '../components/inicio/MapaDoInicio';
import { Award, Clock, FileText } from 'lucide-react';
import { MarcaEmTexto } from '../components/ui/BrandMark';
import PainelDeTokens from '../components/ui/PainelDeTokens';
import { NOMES_DOS_EVENTOS_DAS_CURIOSIDADES } from '../lib/eventosDasCuriosidades';

/*
 * A página inicial de quem entrou.
 *
 * ── Do alto para baixo, do agora para o depois ───────────────────────────
 * Em cima, o próximo passo, grande, com os três quadros ao lado (ofensiva, XP
 * e as últimas peças da Faixa). Logo abaixo, o resto do que está pela metade,
 * pequeno, e um emblema por grupo parado para começar. Depois, os dois mapas:
 * o das trilhas e o das veredas, com a linha de cada exigência.
 *
 * Era uma lista de sessenta e quatro cartões do mesmo tamanho, cada um com a
 * sua barra, e tudo ali era verdade — mas nada dizia o que fazer agora nem o
 * que leva a quê, e o dono da plataforma a achou monótona, com razão. A conta
 * de cada parte continua a mesma (`continueAprendendo`, `preRequisitoCumprido`,
 * as veredas essenciais); o que mudou é a forma. O porquê de cada decisão de
 * desenho está em `docs/decisoes/interface.md`.
 *
 * Os Token.Web() e a atividade recente ficam no pé, como antes.
 */

/* "Terça, 29 de dezembro" — o dia de Brasília, o mesmo relógio da ofensiva. */
const DIA_POR_EXTENSO = new Intl.DateTimeFormat('pt-BR', {
  timeZone: FUSO_DE_BRASILIA, weekday: 'long', day: 'numeric', month: 'long',
});
function hojePorExtenso() {
  const t = DIA_POR_EXTENSO.format(new Date()).replace('-feira', '');
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/* O que `select('*, specialties(*)')` traz: a matrícula e a trilha dela. */
type MatriculaComTrilha = Tabela<'enrollments'> & {
  specialties: Tabela<'specialties'> | null;
};

export default function DashboardPage() {
  const { profile } = useAuth();
  const { progress, loading: carregandoProgresso } = useRequirementProgress(profile?.id);
  const { certifications, loading: carregandoCertificados } = useCertifications(profile?.id);
  const { badges, loading: carregandoInsignias } = useBadges(profile?.id);
  const [enrollments, setEnrollments] = useState<MatriculaComTrilha[]>([]);
  const [recentEvents, setRecentEvents] = useState<Tabela<'activity_events'>[]>([]);
  const [noRanking, setNoRanking] = useState(false);
  const [loading, setLoading] = useState(true);
  const { posicoes, loading: carregandoPosicoes } = useMinhasPosicoes(profile?.id, noRanking);
  const { ofensiva, dias: diasDaOfensiva, loading: carregandoOfensiva } = useOfensiva(profile?.id);
  const estreita = useTelaEstreita();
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
  const percentDa = (e: Specialty) => getProgressPercent(e.requirements.map(r => r.code), progress);
  const concluiu = (code: string) => {
    const t = familias.flatMap(f => f.trilhas).find(x => x.code === code);
    return !!t && t.requirements.length > 0 && percentDa(t) === 100;
  };
  const veredasFeitas = veredas.andamento.filter(a => a.concluida).map(a => a.id);
  /* Liberada é a regra da tela da trilha inteira: o pré-requisito **e** as
     veredas essenciais. É a mesma para o destaque e para o mapa — com duas, o
     mapa desenharia aberta a trilha que o botão de começar leva a um cadeado. */
  const trilhaLiberada = (e: Specialty) =>
    !e.emConstrucao && preRequisitoCumprido(e, concluiu) && !trilhaTravada(e.code, veredasFeitas);
  const veredaLiberada = (v: Vereda) => !v.emConstrucao && preRequisitoDaVeredaCumprido(v, veredas.concluida);

  /* A última atividade de cada trilha é o `updated_at` da matrícula: toda
     lição e todo laboratório passam por `updateEnrollmentActivity`, e o
     gatilho do banco carimba a hora. É o que ordena a fila do destaque —
     `last_activity_date` ao lado só sabe o dia, e duas trilhas estudadas na
     mesma tarde empatariam. */
  const ultimaAtividade: Record<string, string> = {};
  for (const m of enrollments) {
    if (m.specialties?.code) ultimaAtividade[m.specialties.code] = m.updated_at;
  }

  const { emAndamento, paraComecar } = continueAprendendo({
    trilhas: familias,
    veredas: veredasPorFamilia(),
    progress,
    feitas: licoesFeitas,
    ultimaAtividade,
    percursoDe: veredas.percursoDe,
    trilhaLiberada,
    /* A vereda bloqueada fica de fora mesmo com lição vencida: ela pode ter
       ganhado uma exigência depois, e o cartão levaria a uma porta trancada. */
    veredaLiberada,
  });
  const destaque = emAndamento[0] ?? paraComecar[0];
  const comecando = paraComecar.filter(c => c !== destaque);
  const andando = new Set(emAndamento.map(c => `${c.tipo}:${c.code}`));

  const mapaDasTrilhas = familias.map(({ nome, trilhas }) => ({
    nome,
    nos: trilhas.map(e => noDaTrilha(e, {
      pct: percentDa(e),
      concluida: e.requirements.length > 0 && percentDa(e) === 100,
      liberada: trilhaLiberada(e),
      comecou: andando.has(`trilha:${e.code}`) || percentDa(e) > 0,
    })),
  }));
  const mapaDasVeredas = veredasPorFamilia().map(({ nome, veredas: lista }) => ({
    nome,
    nos: lista.map(v => {
      const a = veredas.andamento.find(x => x.id === v.id);
      const total = a?.total ?? 0;
      return noDaVereda(v, {
        pct: total ? Math.round(((a?.vencidas ?? 0) / total) * 100) : 0,
        concluida: veredas.concluida(v.id),
        liberada: veredaLiberada(v),
        comecou: (a?.vencidas ?? 0) > 0,
      });
    }),
  }));
  /* "Você está aqui" pousa no nó do destaque — a vereda aponta pelo `id`, que
     é por onde as exigências dela se ligam no mapa. */
  const aquiNaVereda = destaque?.tipo === 'vereda'
    ? VEREDAS.find(v => v.code === destaque.code)?.id : undefined;

  return (
    <div className="space-y-6">
      <div className="flex items-baseline justify-between flex-wrap gap-2">
        <h1 className="text-2xl font-bold">Olá, {getPublicName(profile)}!</h1>
        <p className="text-sm" style={{ color: 'var(--color-text-dim)' }}>{hojePorExtenso()}</p>
      </div>

      <div className="ini-topo">
        {destaque ? <Destaque c={destaque} estreita={estreita} /> : (
          <section className="card ini-destaque">
            <p className="text-sm" style={{ color: 'var(--color-text-dim)' }}>
              Tudo o que está aberto já foi concluído. Veja no mapa abaixo o que vem a seguir.
            </p>
          </section>
        )}
        <div className="ini-quadros">
          <QuadroDaOfensiva ofensiva={ofensiva} semana={semanaDaOfensiva(diasDaOfensiva)} />
          <QuadroDoXp xp={xp} posicoes={posicoes} />
          <QuadroDaFaixa pecas={ultimasDaFaixa(badges, 4)} total={badges.length} />
        </div>
      </div>

      <TambemEmAndamento lista={emAndamento.slice(1)} />
      <ParaComecar lista={comecando} />

      <MapaDasTrilhas familias={mapaDasTrilhas} estreita={estreita}
        aqui={destaque?.tipo === 'trilha' ? destaque.code : undefined} />
      <MapaDasVeredas grupos={mapaDasVeredas} estreita={estreita} aqui={aquiNaVereda} />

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
                      <span className="font-mono text-xs mr-1.5" style={{ color: 'var(--color-destaque)' }}>{a.trilha}</span>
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
