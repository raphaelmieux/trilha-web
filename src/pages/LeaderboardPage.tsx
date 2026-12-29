import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { getPublicName, LEADERBOARD_PERIODS, umDe, FORMAS_DE_NOME, type LeaderboardEntry, type LeaderboardPeriod } from '../types';
import { EmptyState } from '../components/ui/PageState';
import { ListaEsqueleto } from '../components/ui/Esqueleto';
import { emLicoesDeTrilha, iniciaisDoNome, vizinhosNoRanking, type Vizinhanca } from '../lib/vizinhosNoRanking';
import { Podium, Flame, Award, MapPin, UserRound, ArrowUp, ArrowDown, EyeOff } from 'lucide-react';

/** Quantas linhas a subida desenha. A posição de quem lê vem da lista inteira. */
const LINHAS_NA_SUBIDA = 50;

/** "Você ainda não pontuou ___": a janela dita como se diz em voz alta. */
const NESTA_JANELA: Record<Exclude<LeaderboardPeriod, 'tudo'>, string> = {
  dia: 'hoje',
  semana: 'nesta semana',
  mes: 'neste mês',
};

export default function LeaderboardPage() {
  const { profile } = useAuth();
  const [linhas, setLinhas] = useState<LeaderboardEntry[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [periodo, setPeriodo] = useState<LeaderboardPeriod>('tudo');
  /* Se a pessoa ativou o ranking. Nula enquanto não se sabe: quem não aparece
     na lista de uma janela pode ter desligado o ranking ou só não ter pontuado
     nela, e as duas pedem frases diferentes. */
  const [participa, setParticipa] = useState<boolean | null>(null);

  useEffect(() => {
    let vivo = true;
    setCarregando(true);
    (async () => {
      /*
        Uma função, e não a view de antes: a janela de tempo precisa ser somada
        no banco. Trazer os eventos de todo mundo para o navegador filtrar seria
        mandar o histórico inteiro para desenhar uma página.
      */
      const { data } = await supabase.rpc('leaderboard', { p_periodo: periodo });
      if (!vivo) return;          // troca rápida de aba não pode embaralhar
      /* Mesma história da contagem de certificados: `returns table` entrega
         tudo anulável. O ranking só lista quem tem nome e forma de exibição,
         então a linha sem eles não teria o que mostrar. */
      /* O nome já chega na forma que cada um escolheu, e a forma que vem junto
         é a de mostrá-lo como veio: quem aplica a escolha é o banco, porque o
         que a resposta traz qualquer um lê, e o desenho não esconde nada. */
      setLinhas((data ?? []).map(l => ({
        id: l.id ?? '',
        display_name: l.display_name ?? '',
        public_name_form: umDe(FORMAS_DE_NOME, l.public_name_form ?? 'anonymous', 'anonymous'),
        avatar_url: l.avatar_url,
        club: l.club,
        club_city: l.club_city,
        total_xp: l.total_xp ?? 0,
        best_streak: l.best_streak ?? 0,
        badge_count: l.badge_count ?? 0,
      })));
      setCarregando(false);
    })();
    return () => { vivo = false; };
  }, [periodo]);

  const idDoPerfil = profile?.id;
  useEffect(() => {
    if (!idDoPerfil) return;
    let vivo = true;
    (async () => {
      const { data } = await supabase
        .from('privacy_preferences').select('show_on_leaderboard').eq('user_id', idDoPerfil).maybeSingle();
      if (!vivo) return;
      setParticipa(!!data?.show_on_leaderboard);
    })();
    return () => { vivo = false; };
  }, [idDoPerfil]);

  const rotulo = LEADERBOARD_PERIODS.find(p => p.value === periodo)!.label.toLowerCase();
  const viz = vizinhosNoRanking(linhas, profile?.id);
  /* Estar na lista já responde: quem aparece participa. A preferência só
     decide a frase de quem não aparece. */
  const participando = viz ? true : participa;
  const fora = participando === false;
  /* A página aparece inteira, e não em duas levas: o aviso de quem não está
     na lista chegaria depois do pódio e empurraria tudo para baixo. */
  const pronta = !carregando && (participando !== null || !profile);

  return (
    <div className="space-y-6">
      <div className="rk-cab">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Podium className="w-6 h-6" style={{ color: 'var(--color-destaque)' }} aria-hidden="true" /> Ranking
          </h1>
          {/* O ranking é opcional, e quem participa precisa saber de onde se
              sai dele: é criança mostrando o nome para gente que não conhece. */}
          {pronta && participando && (
            <p className="text-sm mt-1" style={{ color: 'var(--color-text-dim)' }}>
              Você aparece aqui porque ativou o ranking em{' '}
              <Link to="/perfil" className="underline underline-offset-2" style={{ color: 'var(--color-text-muted)' }}>Perfil → Privacidade</Link>.
            </p>
          )}
        </div>
        <div className="rk-abas" role="tablist" aria-label="Período do ranking">
          {LEADERBOARD_PERIODS.map(({ value, label }) => (
            <button key={value} type="button" role="tab" aria-selected={periodo === value}
              className="rk-aba" onClick={() => setPeriodo(value)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {!pronta ? (
        <div className="card p-6"><ListaEsqueleto linhas={6} rotulo="Carregando o ranking..." /></div>
      ) : linhas.length === 0 ? (
        <div className="card p-6">
          <EmptyState
            icon={<Podium className="w-10 h-10 mx-auto mb-3" style={{ color: 'var(--color-border-hover)' }} />}
            title={periodo === 'tudo' ? 'Ninguém no ranking ainda' : 'Ninguém pontuou neste período'}
            description={
              fora
                ? 'Ative "Aparecer no ranking" em Perfil → Privacidade para participar.'
                : periodo === 'tudo'
                  ? 'Seja o primeiro a ativar o ranking no seu perfil!'
                  : 'Conclua uma atividade para aparecer aqui — ou veja "Geral".'
            }
          />
        </div>
      ) : (
        <>
          {viz ? (
            <SuaPosicao viz={viz} eu={linhas[viz.posicao - 1]} rotulo={rotulo} />
          ) : fora ? (
            <div className="card p-4 text-sm flex items-start gap-3">
              <EyeOff className="w-5 h-5 flex-shrink-0 mt-0.5" style={{ color: 'var(--color-text-dim)' }} aria-hidden="true" />
              <p style={{ color: 'var(--color-text-muted)' }}>
                Você está fora do ranking. Para aparecer aqui, ative "Aparecer no ranking" em{' '}
                <Link to="/perfil" className="underline underline-offset-2" style={{ color: 'var(--color-text)' }}>Perfil → Privacidade</Link>.
              </p>
            </div>
          ) : periodo !== 'tudo' && (
            <div className="card p-4 text-sm">
              <p style={{ color: 'var(--color-text-muted)' }}>
                Você ainda não pontuou {NESTA_JANELA[periodo]}. Uma lição de trilha já põe você no ranking {rotulo}.
              </p>
            </div>
          )}

          <div className="card" style={{ paddingBottom: 0 }}>
            <p className="rk-eyebrow mb-4">{linhas.length >= 3 ? 'Os três primeiros' : 'O pódio'}</p>
            <ol className="rk-podio">
              {linhas.slice(0, 3).map((l, i) => (
                <li key={l.id} className="rk-lugar" data-lugar={i + 1}>
                  <Rosto linha={l} />
                  <span className="rk-lugar-nome">{getPublicName(l)}</span>
                  {l.id === profile?.id && <span className="rk-aqui">Você</span>}
                  <Xp valor={l.total_xp} />
                  <span className="rk-degrau" aria-hidden="true">
                    <span className="rk-degrau-num">{i + 1}</span>
                    <span className="rk-degrau-rot">lugar</span>
                  </span>
                </li>
              ))}
            </ol>
            <div className="rk-chao" />
          </div>

          {linhas.length > 3 && (
            <section aria-labelledby="rk-subida">
              <p id="rk-subida" className="rk-eyebrow mb-3">A subida</p>
              <ol className="placas rk-subida" start={4}>
                {linhas.slice(3, LINHAS_NA_SUBIDA).map((l, k) => {
                  const pos = k + 4;
                  const eu = l.id === profile?.id;
                  const andado = viz !== null && pos < viz.posicao;
                  return (
                    <li key={l.id} className={`placa${andado ? ' andado' : ''}${eu ? ' atual' : ''}`}
                      aria-current={eu ? 'true' : undefined}>
                      <span className="placa-no" aria-hidden="true" />
                      <span className="placa-braco" aria-hidden="true" />
                      <div className="card placa-card">
                        <div className="placa-poste" aria-hidden="true"><span className="placa-poste-num">{pos}</span></div>
                        <div className="placa-miolo">
                          <Rosto linha={l} />
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
                              <span className="sr-only">{pos}º lugar: </span>
                              <span className="rk-subida-nome">{getPublicName(l)}</span>
                              {eu && <span className="rk-aqui">Você está aqui</span>}
                            </div>
                            {/* Só aparece para quem marcou "mostrar meu clube";
                                para os demais a linha simplesmente não traz clube. */}
                            {l.club && (
                              <p className="rk-clube">
                                <MapPin className="w-3 h-3 flex-shrink-0" aria-hidden="true" />
                                <span className="truncate">{l.club}{l.club_city && ` · ${l.club_city}`}</span>
                              </p>
                            )}
                            <Numeros linha={l} />
                          </div>
                          <Xp valor={l.total_xp} />
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}
        </>
      )}
    </div>
  );
}

/** O alto da página: onde a pessoa está e quem está ao lado dela. */
function SuaPosicao({ viz, eu, rotulo }: { viz: Vizinhanca<LeaderboardEntry>; eu: LeaderboardEntry; rotulo: string }) {
  const { posicao, total, acima, abaixo, faltaParaSubir, folga } = viz;
  return (
    <div className="card">
      <div className="rk-voce">
        <div className="rk-grande">
          <p className="rk-eyebrow">Sua posição</p>
          <b>{posicao}<em>º</em></b>
          <small>de {total} no ranking {rotulo}</small>
        </div>
        <div className="rk-escada">
          {acima && <Vizinho linha={acima} pos={posicao - 1} />}
          <p className="rk-dist">
            {!acima ? (
              <span>Ninguém à sua frente: você está em primeiro lugar.</span>
            ) : faltaParaSubir === 0 ? (
              <><ArrowUp aria-hidden="true" style={{ color: 'var(--color-destaque)' }} /><span>Mesmo XP de quem está logo acima: {emLicoesDeTrilha(1)} põe você na frente.</span></>
            ) : (
              <><ArrowUp aria-hidden="true" style={{ color: 'var(--color-destaque)' }} /><span>Faltam <b>{faltaParaSubir} XP</b> para subir: {emLicoesDeTrilha(faltaParaSubir!)}.</span></>
            )}
          </p>
          <Vizinho linha={eu} pos={posicao} eu />
          {abaixo && (
            <>
              <p className="rk-dist">
                <ArrowDown aria-hidden="true" />
                <span>{folga === 0 ? 'Mesmo XP de quem vem logo atrás.' : `${folga} XP à frente de quem vem logo atrás.`}</span>
              </p>
              <Vizinho linha={abaixo} pos={posicao + 1} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Vizinho({ linha, pos, eu }: { linha: LeaderboardEntry; pos: number; eu?: boolean }) {
  return (
    <div className={`rk-viz${eu ? ' eu' : ''}`}>
      <span className="rk-viz-pos">{pos}º</span>
      <Rosto linha={linha} />
      <span className="rk-viz-nome">{eu ? 'Você' : getPublicName(linha)}</span>
      <Xp valor={linha.total_xp} />
    </div>
  );
}

/**
 * A foto, as iniciais ou a silhueta. A foto de quem escolheu ficar anônimo
 * nem chega do banco; a silhueta é para que o anônimo não pareça uma foto
 * que falhou ao carregar.
 */
function Rosto({ linha }: { linha: LeaderboardEntry }) {
  return (
    <span className="rk-rosto" aria-hidden="true">
      {linha.avatar_url ? <img src={linha.avatar_url} alt="" />
        : linha.public_name_form === 'anonymous' ? <UserRound />
          : iniciaisDoNome(getPublicName(linha))}
    </span>
  );
}

function Xp({ valor }: { valor: number }) {
  return <span className="rk-xp">{valor}<small>XP</small></span>;
}

function Numeros({ linha }: { linha: LeaderboardEntry }) {
  return (
    <span className="rk-mini">
      <span><Flame className="w-3 h-3" aria-hidden="true" />{linha.best_streak}d<span className="sr-only"> de melhor ofensiva</span></span>
      <span><Award className="w-3 h-3" aria-hidden="true" />{linha.badge_count}<span className="sr-only"> conquistas</span></span>
    </span>
  );
}
