import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { getOpenSpecialties } from '../curriculum';
import { nomeCompleto, type Tabela } from '../types';
import { useRequirementProgress } from '../hooks/useRequirementProgress';
import { useCertifications } from '../hooks/useCertifications';
import { useBadges } from '../hooks/useBadges';
import { useVeredas } from '../hooks/useVeredas';
import { veredasAbertas, licoesDaVereda } from '../curriculum/veredas';
import { licaoVencida } from '../lib/veredas';
import { comMarca } from '../components/ui/comMarca';
import { montarRelatorioDeVeredas } from '../lib/relatorioDeVeredas';
import { montarSecaoDoMe006, notaDeAnexo } from '../lib/relatorioDoMestrado';
import { buildSpecialtyNarrative, buildClosingParagraph, buildBadgeParagraph, evidenciaPorTrilha, type LabEvidence } from '../lib/reportNarrative';
import { EsqueletoDePagina } from '../components/ui/Esqueleto';
import CertificateCanvas from '../components/CertificateCanvas';
import BadgeIcon from '../components/ui/BadgeIcon';
import { exportReportPdf, type ReportSection } from '../lib/pdf';
import { emOrdemDeConquista } from '../lib/conquista';
import { dataPorExtenso } from '../lib/explicacaoDaInsignia';
import { Download, ArrowLeft, Loader2 } from 'lucide-react';
import { registrarCuriosidade } from '../lib/registroDeCuriosidades';

interface TextoEntregue { titulo: string; corpo: string }

/* Com dois relatórios na mesma trilha, "Relatório escrito pelo desbravador"
   duas vezes não diz qual é qual: o título que o laboratório gravou vai junto. */
const cabecalhoDoTexto = (t: TextoEntregue) =>
  t.titulo ? `Relatório escrito pelo desbravador: ${t.titulo}` : 'Relatório escrito pelo desbravador';

export default function ReportPage() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const { progress, loading: progressLoading } = useRequirementProgress(profile?.id);
  const { certifications, loading: certsLoading } = useCertifications(profile?.id);
  const { badges, loading: badgesLoading } = useBadges(profile?.id);
  const { andamento, percursoDe, carregando: veredasLoading } = useVeredas(profile?.id);
  const [lessonAttempts, setLessonAttempts] = useState<Pick<Tabela<'lesson_attempts'>, 'score' | 'total'>[]>([]);
  const [evidencias, setEvidencias] = useState<Record<string, LabEvidence>>({});
  /* Os relatórios escritos nos laboratórios de redação, por código de trilha.
     São a prova do cumprimento do requisito, e por isso vão impressos.

     Uma lista, e não um texto por trilha: a AP045 pede dois relatórios, e um
     mapa de trilha para texto guardaria só o último que a consulta trouxesse —
     o documento entregue ao clube diria, por omissão, que o outro não foi
     escrito. */
  const [textos, setTextos] = useState<Record<string, TextoEntregue[]>>({});
  const [attemptsLoading, setAttemptsLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');
  /* As veredas entram na espera: sem elas a seção de veredas do relatório
     nasceria vazia e apareceria depois, empurrando o resto do documento. */
  const loading = progressLoading || certsLoading || attemptsLoading || badgesLoading || veredasLoading;

  useEffect(() => {
    if (!profile) return;
    /* A consulta pode voltar depois de a tela sair. Escrever estado em
       componente desmontado é desperdício no navegador e erro num ambiente já
       desmontado — ver `useMontado`, que conta a história inteira. */
    let vivo = true;
    (async () => {
      const { data: attempts } = await supabase
        .from('lesson_attempts')
        .select('score, total')
        .eq('user_id', profile.id);
      if (!vivo) return;
      setLessonAttempts(attempts || []);

      /* A conclusão mais recente de cada navegador traz o que a pessoa
         registrou — os sites e os textos da AP034, os sites da AP044. Lida
         aqui, e não guardada na linha do requisito, porque activity_events já
         é o registro do que aconteceu. Uma por trilha: as duas gravam o mesmo
         evento. */
      const { data: events } = await supabase
        .from('activity_events')
        .select('metadata')
        .eq('user_id', profile.id)
        .eq('event_type', 'web_lab_completed')
        .order('created_at', { ascending: false })
        .limit(50);
      if (!vivo) return;
      setEvidencias(evidenciaPorTrilha((events ?? []).map(e => e.metadata)));

      /*
        Os textos entregues, de qualquer laboratório de escrita.

        Todos gravam na mesma tabela, então quem escreveu na caixa de texto
        antiga e quem montou o relatório por etapas aparecem aqui do mesmo
        jeito. Só entram os que foram entregues: rascunho não é prova de
        cumprimento. Na ordem em que foram começados, que numa trilha com dois
        relatórios é a ordem dos requisitos.
      */
      const { data: projetos } = await supabase
        .from('text_projects')
        .select('specialty_code, title, body, status')
        .eq('user_id', profile.id)
        .eq('status', 'submitted')
        .order('created_at', { ascending: true });
      if (!vivo) return;
      const porTrilha: Record<string, TextoEntregue[]> = {};
      for (const p of projetos ?? []) {
        const corpo = (p.body ?? '').trim();
        if (!p.specialty_code || !corpo) continue;
        (porTrilha[p.specialty_code] ??= []).push({ titulo: (p.title ?? '').trim(), corpo });
      }
      setTextos(porTrilha);

      setAttemptsLoading(false);
    })();
    return () => { vivo = false; };
  }, [profile]);

  /*
    Nome completo, não a forma pública escolhida em Perfil.

    O relatório é entregue à liderança do clube e traz os certificados anexos,
    que a partir de agora saem sempre com o nome inteiro. Manter o corpo do
    documento com "RCM" enquanto o anexo diz "Raphael de Castro Miranda" seria
    incoerente dentro de uma mesma peça. A forma pública segue valendo onde ela
    existe para valer: ranking e perfil público.
  */
  const studentName = profile?.display_name ?? '';

  /*
    Todas as especialidades do currículo, não uma lista fixa: quando uma trilha
    nova entrar em `src/curriculum`, ela aparece aqui sozinha.
  */
  const todas = useMemo(() => {
    if (!profile || loading) return [];
    /* Só as trilhas abertas: uma especialidade anunciada e ainda não
       iniciável não tem o que relatar, e apareceria como caixa cinza
       inexplicável no seletor. */
    return getOpenSpecialties().map(s =>
      buildSpecialtyNarrative(s, progress, certifications, studentName, evidencias[s.code])
    );
  }, [profile, progress, certifications, loading, studentName, evidencias]);

  const iniciadas = useMemo(() => todas.filter(n => n.started).map(n => n.code), [todas]);

  /*
    `null` enquanto o progresso ainda não chegou — sem isso a seleção nasceria
    vazia e sobrescreveria o padrão assim que os dados carregassem.
  */
  const [escolhidas, setEscolhidas] = useState<string[] | null>(null);
  useEffect(() => {
    if (escolhidas === null && iniciadas.length > 0) setEscolhidas(iniciadas);
  }, [iniciadas, escolhidas]);

  const selecao = escolhidas ?? iniciadas;
  const narratives = useMemo(() => todas.filter(n => selecao.includes(n.code)), [todas, selecao]);

  const { attemptsCount, averageScore } = useMemo(() => {
    const n = lessonAttempts.length;
    return {
      attemptsCount: n,
      averageScore: n === 0 ? 0 : Math.round(
        lessonAttempts.reduce((sum, a) => sum + (a.total > 0 ? (a.score / a.total) * 100 : 0), 0) / n
      ),
    };
  }, [lessonAttempts]);

  const closing = useMemo(
    () => (narratives.length === 0 ? '' : buildClosingParagraph(narratives, studentName, attemptsCount, averageScore)),
    [narratives, studentName, attemptsCount, averageScore]);

  const alternar = (code: string) =>
    setEscolhidas(atual => {
      const base = atual ?? iniciadas;
      return base.includes(code) ? base.filter(c => c !== code) : [...base, code];
    });

  if (!profile || loading) return <EsqueletoDePagina rotulo="Montando relatório..." blocos={4} />;

  const today = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit', month: 'long', year: 'numeric',
  });
  const certsDasTrilhas = narratives.map(n => n.certificate).filter(c => !!c);
  /*
    O ME006 entra sempre que houver certificado ativo dele, e não pela seleção
    de trilhas: ele é do conjunto, e desmarcar uma das sete trilhas para um
    relatório mais curto não desfaz o Mestrado. Anexado por último, depois das
    trilhas que o sustentam — é a ordem em que se lê a explicação.
  */
  const secaoDoMe006 = montarSecaoDoMe006(certifications, studentName);
  const attachedCerts = [...certsDasTrilhas, ...(secaoDoMe006 ? [secaoDoMe006.certificado] : [])];

  /* "A", "A e B", "A, B e C" — o relatório cobre um conjunto escolhido, e a
     enumeração precisa crescer sem virar uma lista com vírgula solta no fim. */
  const enumerar = (itens: string[]) =>
    itens.length <= 1 ? (itens[0] ?? '')
      : `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`;

  const trilhasDoRelatorio = narratives.map(n => nomeCompleto(n));
  const nomeExtenso = enumerar(trilhasDoRelatorio);

  const intro = `Este documento descreve, em linguagem corrente, as competências efetivamente demonstradas por ${studentName} ao longo da Trilha.Web(), plataforma de estudo autônomo de especialidades do Clube de Desbravadores. Abrange ${narratives.length === 1 ? 'a especialidade' : 'as especialidades'} ${nomeExtenso}. Destina-se à apresentação à liderança do Clube, para subsidiar o reconhecimento e o registro ${narratives.length === 1 ? 'da especialidade' : 'das especialidades'} pelos canais oficiais do clube.`;

  const badgeIntro = buildBadgeParagraph(badges, studentName);

  /*
    Bônus, e por isso fora de toda a contabilidade acima: nada aqui entra em
    percentual de trilha, em requisito nem em nota.

    Mas dentro do relatório. Ele só citava vereda **concluída**, e quem estava no
    meio de uma — que é onde quase todo mundo está — não aparecia: a seção sumia
    inteira, e o documento dizia por omissão que a pessoa não fez nada além das
    trilhas.

    Quais lições foram vencidas sai de `licaoVencida`, e não do contador: é ela
    que conhece a regra antiga, de quando abrir todos os tópicos vencia a teoria.
    Uma segunda conta aqui deixaria de fora quem percorreu a vereda antes.
  */
  const abertas = veredasAbertas();
  const vencidasPorVereda = Object.fromEntries(abertas.map(v => {
    const feito = percursoDe(v.id);
    return [v.id, new Set(licoesDaVereda(v).filter(l => licaoVencida(l, feito)).map(l => l.id))];
  }));
  const relatorioDeVeredas = montarRelatorioDeVeredas(
    abertas, andamento, vencidasPorVereda, certifications, studentName);

  const annexNote = notaDeAnexo(certsDasTrilhas.length, !!secaoDoMe006);

  const handleDownload = async () => {
    setExporting(true);
    setExportError('');
    try {
      const sections: ReportSection[] = [
        ...narratives.map(n => ({
          heading: nomeCompleto(n),
          paragraphs: [
            n.opening,
            ...n.modules.flatMap(m => [m.paragraph, ...m.requirements]),
            ...(n.pending ? [n.pending] : []),
            ...(n.certification ? [n.certification] : []),
            /* O texto vai inteiro, e no PDF também: um relatório que prova o
               cumprimento na tela e não prova no papel não serve ao clube, que
               é quem recebe o papel. */
            ...(textos[n.code] ?? []).flatMap(t => [cabecalhoDoTexto(t), t.corpo]),
          ],
        })),
        /*
          As veredas também no papel.

          A seção existia só na tela: o PDF — que é o que o clube arquiva — não
          dizia uma palavra sobre elas. Um relatório que prova na tela e não
          prova no papel não serve a quem recebe o papel, que é a mesma razão
          pela qual o texto escrito pelo desbravador vai inteiro acima.
        */
        /* O Mestrado logo depois das trilhas que o sustentam, e antes das
           veredas, que não contam para ele. */
        ...(secaoDoMe006 ? [{ heading: secaoDoMe006.titulo, paragraphs: secaoDoMe006.paragrafos }] : []),
        ...(relatorioDeVeredas.percursos.length > 0 ? [{
          heading: 'Veredas',
          paragraphs: [
            relatorioDeVeredas.introducao,
            ...relatorioDeVeredas.percursos.map(p =>
              `${p.nome} (${p.code}, vereda de ${p.familia}) — ${p.descricao} ${p.frase}`),
            relatorioDeVeredas.conquistas,
          ],
        }] : []),
        { heading: 'Considerações finais', paragraphs: [closing] },
      ];

      await exportReportPdf({
        studentName,
        club: profile.club || '',
        unit: profile.unit || '',
        issuedOn: today,
        /* Uma por linha na capa. A frase única estourava a margem com três
           especialidades, e era justamente a linha que diz do que o documento
           trata. */
        trilhas: trilhasDoRelatorio,
        intro,
        sections,
        badgeIntro,
        badges,
        annexNote,
        certificates: attachedCerts as NonNullable<typeof attachedCerts[number]>[],
      });
      registrarCuriosidade('relatorio');
    } catch (err) {
      setExportError((err as Error).message || 'Não foi possível gerar o PDF.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <button onClick={() => navigate(-1)} className="btn-secondary">
          <ArrowLeft className="w-4 h-4 mr-1" /> Voltar
        </button>
        <button onClick={handleDownload} disabled={exporting || narratives.length === 0} className="btn-primary">
          {exporting
            ? <><Loader2 className="w-4 h-4 mr-1 animate-spin" /> Gerando PDF...</>
            : <><Download className="w-4 h-4 mr-1" /> Baixar PDF</>}
        </button>
      </div>

      {exportError && (
        <div className="card p-3 text-sm" style={{ color: 'var(--color-error)' }}>{exportError}</div>
      )}

      {/* A escolha do que entra no documento. A lista vem do currículo, então
          uma trilha nova aparece aqui sem que esta tela precise saber dela. */}
      <div className="card p-4 no-print">
        <p className="text-sm font-medium mb-1" style={{ color: 'var(--color-text)' }}>
          Especialidades neste relatório
        </p>
        <p className="text-xs mb-3" style={{ color: 'var(--color-text-dim)' }}>
          Marque as trilhas que devem ser descritas. O documento se ajusta ao que você escolher.
        </p>
        <div className="flex flex-wrap gap-2">
          {todas.map(n => {
            const marcada = selecao.includes(n.code);
            return (
              <label
                key={n.code}
                title={n.started ? undefined : 'Você ainda não iniciou esta trilha'}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm ${n.started ? 'cursor-pointer' : 'cursor-not-allowed'}`}
                style={{
                  backgroundColor: marcada ? 'var(--color-primary-a08)' : 'var(--color-bg-input)',
                  border: `1px solid ${marcada ? 'var(--color-primary-a30)' : 'var(--color-border)'}`,
                  opacity: n.started ? 1 : 0.45,
                }}
              >
                <input
                  type="checkbox"
                  checked={marcada}
                  disabled={!n.started}
                  onChange={() => alternar(n.code)}
                  className="w-4 h-4"
                  style={{ accentColor: 'var(--color-primary)' }}
                />
                <span style={{ color: 'var(--color-text)' }}>{n.code}</span>
                <span style={{ color: 'var(--color-text-dim)' }}>{n.name}</span>
                {!n.started && (
                  <span className="text-xs" style={{ color: 'var(--color-text-faint)' }}>· não iniciada</span>
                )}
              </label>
            );
          })}
        </div>
        {narratives.length === 0 && (
          <p className="text-xs mt-3" style={{ color: 'var(--color-secondary)' }}>
            {iniciadas.length === 0
              ? 'Conclua ao menos uma atividade para que haja o que relatar.'
              : 'Marque ao menos uma especialidade para montar o relatório.'}
          </p>
        )}
      </div>

      {narratives.length > 0 && (
      <article className="report-doc card">
        <header className="report-head">
          <h1>Relatório de Competências</h1>
          <p className="report-sub">{comMarca('Trilha.Web()')}</p>
          {/* Uma por linha, como na capa do PDF. Era uma frase só —
              "Especialidades A, B e C" —, e no papel ela estourava a margem
              justamente na linha que diz do que o documento trata. */}
          <ul className="report-trilhas">
            {trilhasDoRelatorio.map(t => <li key={t}>{t}</li>)}
          </ul>
        </header>

        <section className="report-id">
          <p><strong>Desbravador(a):</strong> {studentName}</p>
          <p><strong>Clube:</strong> {profile.club || '—'}</p>
          <p><strong>Unidade:</strong> {profile.unit || '—'}</p>
          <p><strong>Emitido em:</strong> {today}</p>
        </section>

        <section className="report-body">
          <p>{comMarca(intro)}</p>

          {narratives.map(n => (
            <div key={n.code} className="report-section">
              <h2>{nomeCompleto(n)}</h2>
              <p>{n.opening}</p>
              {n.modules.map(m => (
                <div key={m.title}>
                  <p>{m.paragraph}</p>
                  {m.requirements.map((sentence, i) => (
                    <p key={i} className="report-req">{sentence}</p>
                  ))}
                </div>
              ))}
              {n.pending && <p>{n.pending}</p>}
              {n.certification && <p>{n.certification}</p>}
              {(textos[n.code] ?? []).map((t, i) => (
                <div key={i} className="report-texto">
                  <h3>{cabecalhoDoTexto(t)}</h3>
                  <p className="report-texto-corpo">{t.corpo}</p>
                </div>
              ))}
            </div>
          ))}

          {secaoDoMe006 && (
            <div className="report-section">
              <h2>{secaoDoMe006.titulo}</h2>
              {secaoDoMe006.paragrafos.map((p, i) => <p key={i}>{comMarca(p)}</p>)}
            </div>
          )}

          {/*
            As veredas entram antes das Conquistas e depois das trilhas, porque
            é isso que elas são na ordem das coisas: não é requisito cumprido, e
            não é insígnia — é um percurso a mais que o desbravador fez por
            conta, e o relatório de aprendizagem existe para dizer o que a
            pessoa fez.
          */}
          {relatorioDeVeredas.percursos.length > 0 && (
            <div className="report-section">
              <h2>Veredas</h2>
              <p>{relatorioDeVeredas.introducao}</p>
              {relatorioDeVeredas.percursos.map(p => (
                <p key={p.code} className="report-req">
                  <strong>{p.nome}</strong> ({p.code}, vereda de {p.familia}) — {p.descricao}
                  {' '}{p.frase}
                </p>
              ))}
              <p>{relatorioDeVeredas.conquistas}</p>
            </div>
          )}

          {badges.length > 0 && (
            <div className="report-section">
              <h2>Conquistas</h2>
              <p>{badgeIntro}</p>
              {/* Na mesma ordem e com a mesma data do PDF: a tela é a prévia
                  do documento, e prévia que diverge do que sai impresso é pior
                  do que prévia nenhuma. */}
              <ul className="report-badges">
                {emOrdemDeConquista(badges).map(b => {
                  const quando = b.conquistadaEm ? dataPorExtenso(b.conquistadaEm) : undefined;
                  return (
                    <li key={b.id}>
                      <BadgeIcon badge={b} size="sm" />
                      <div>
                        <strong>{b.name}</strong>
                        {quando && <span className="report-badge-data"> · {quando}</span>}
                        <span> — {b.description}</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <div className="report-section">
            <h2>Considerações finais</h2>
            <p>{closing}</p>
          </div>
        </section>

        {annexNote && (
          <p className="report-annex-note">{comMarca(annexNote)}</p>
        )}
      </article>
      )}

      {attachedCerts.map(cert => (
        <div key={cert!.id} className="cert-page">
          <CertificateCanvas cert={cert!} studentName={studentName} />
        </div>
      ))}
    </div>
  );
}
