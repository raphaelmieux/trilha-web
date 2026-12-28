import { useEffect, useState, useMemo, useCallback, lazy, Suspense } from 'react';
import { motorDoLaboratorio } from '../lib/motorDoLaboratorio';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getSpecialty } from '../curriculum';
import { nomeCompleto } from '../types';
import { sortearQuestoes } from '../lib/questoes';
import { partirNasTelas } from '../lib/telasDaLicao';
import { PassoAPasso } from '../components/ui/PassoAPasso';
import { EsqueletoDePagina } from '../components/ui/Esqueleto';

import type { RequirementStatus, RespostaDaQuestao } from '../types';
import {
  upsertRequirementProgress, logActivity, calculateMastery, melhorResultado, LIMIAR_DOMINIO,
  ensureEnrollment, updateEnrollmentActivity, getRequirementId, getLessonId, getSpecialtyId,
} from '../lib/progress';
import { useRequirementProgress } from '../hooks/useRequirementProgress';
import { checkAnswer } from '../lib/checkAnswer';
import { porqueDaEscolha } from '../lib/porque';
import { supabase } from '../lib/supabase';
import FinalExam from '../components/FinalExam';
import QuestionRenderer from '../components/questions/QuestionRenderer';
import { CheckCircle2, CircleX, ArrowRight, BookOpen, RefreshCw, Loader2, HardHat } from 'lucide-react';

/*
  Cada laboratório chega quando é aberto, e não com a página. Eles somavam
  mais de seis megabytes de simuladores no pacote de entrada, que toda tela
  baixava antes de desenhar a primeira coisa, a de login e a de verificar
  certificado inclusive: no computador do clube, e no celular, isso se vê.
  Quem espera o pedaço do laboratório é o Suspense do pé deste arquivo, e não
  o do App: o estado da página (a lição aberta) fica de pé enquanto ele chega.
*/
const RedacaoGuiadaLab = lazy(() => import('../labs/RedacaoGuiadaLab'));
const PactBuilderLab = lazy(() => import('../labs/PactBuilderLab'));
const ThreatLab = lazy(() => import('../labs/ThreatLab'));
const SitesEducativosLab = lazy(() => import('../labs/SitesEducativosLab'));
const NavegadorLab = lazy(() => import('../labs/NavegadorLab'));
const MailLab = lazy(() => import('../labs/MailLab'));
const FilipensesLab = lazy(() => import('../labs/FilipensesLab'));
const CodeLab = lazy(() => import('../labs/CodeLab'));
const ImageCompressLab = lazy(() => import('../labs/ImageCompressLab'));
const ImageCreateLab = lazy(() => import('../labs/ImageCreateLab'));
const SiteLab = lazy(() => import('../labs/SiteLab'));
const FileManagerLab = lazy(() => import('../labs/FileManagerLab'));
const ComputerCareLab = lazy(() => import('../labs/ComputerCareLab'));
const AILab = lazy(() => import('../labs/AILab'));
const FormatacaoTextoLab = lazy(() => import('../labs/FormatacaoTextoLab'));
const OperacoesArquivoLab = lazy(() => import('../labs/OperacoesArquivoLab'));
const InsercaoTextoLab = lazy(() => import('../labs/InsercaoTextoLab'));
const EstilosTextoLab = lazy(() => import('../labs/EstilosTextoLab'));
const BancoDeDadosLab = lazy(() => import('../labs/BancoDeDadosLab'));
const ApresentacaoLab = lazy(() => import('../labs/ApresentacaoLab'));
const PlanilhaAvancadaLab = lazy(() => import('../labs/PlanilhaAvancadaLab'));
const CorreioLab = lazy(() => import('../labs/CorreioLab'));
const ConfiguracoesLab = lazy(() => import('../labs/ConfiguracoesLab'));
const PlanilhaLab = lazy(() => import('../labs/PlanilhaLab'));
const AreaDeTrabalhoLab = lazy(() => import('../labs/AreaDeTrabalhoLab'));
const DiagramaBinarioLab = lazy(() => import('../labs/DiagramaBinarioLab'));
const PesquisaWebLab = lazy(() => import('../labs/PesquisaWebLab'));
const RelatorioDePesquisaLab = lazy(() => import('../labs/RelatorioDePesquisaLab'));
const ProgramaParaOClubeLab = lazy(() => import('../labs/ProgramaParaOClubeLab'));
const UmlDoClubeLab = lazy(() => import('../labs/UmlDoClubeLab'));
const FerramentasDoProgramaLab = lazy(() => import('../labs/FerramentasDoProgramaLab'));
const DesenhoVetorialLab = lazy(() => import('../labs/DesenhoVetorialLab'));
const BancaDeProfissionaisLab = lazy(() => import('../labs/BancaDeProfissionaisLab'));
const SprintDoClubeLab = lazy(() => import('../labs/SprintDoClubeLab'));
const EstudoDeCasoLab = lazy(() => import('../labs/EstudoDeCasoLab'));
const ObrasDeArteDigitalLab = lazy(() => import('../labs/ObrasDeArteDigitalLab'));
const ProjetoDeFotoLab = lazy(() => import('../labs/ProjetoDeFotoLab'));
const ProjetoDeVideoLab = lazy(() => import('../labs/ProjetoDeVideoLab'));
const ProjetoDeAnimacaoLab = lazy(() => import('../labs/ProjetoDeAnimacaoLab'));
const ApresentacaoDeFerramentasLab = lazy(() => import('../labs/ApresentacaoDeFerramentasLab'));
const PaginaNoBlocoDeNotasLab = lazy(() => import('../labs/PaginaNoBlocoDeNotasLab'));
const PaginaComValidacaoLab = lazy(() => import('../labs/PaginaComValidacaoLab'));
const ConstrutorDeSiteLab = lazy(() => import('../labs/ConstrutorDeSiteLab'));
const SiteDinamicoLab = lazy(() => import('../labs/SiteDinamicoLab'));
const ProjetoDoSiteLab = lazy(() => import('../labs/ProjetoDoSiteLab'));

function Conteudo() {
  const { specialtyCode, moduleCode, lessonCode } = useParams();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { progress, refresh: refreshProgress } = useRequirementProgress(profile?.id);
  const [answers, setAnswers] = useState<Record<string, RespostaDaQuestao>>({});
  const [showFeedback, setShowFeedback] = useState<Record<string, boolean>>({});
  const [completed, setCompleted] = useState(false);
  const [score, setScore] = useState<{ correct: number; total: number } | null>(null);
  /* Quantos requisitos da lição ficaram marcados como concluídos. `null`
     enquanto a gravação não terminou — a tela não pode afirmar nada antes. */
  const [resultado, setResultado] = useState<{ concluidos: number; total: number } | null>(null);

  const specialty = specialtyCode ? getSpecialty(specialtyCode) : undefined;
  const moduleData = specialty?.modules.find(m => m.code === moduleCode);
  const lesson = moduleData?.lessons.find(l => l.code === lessonCode);

  /* Uma função só para limpar, usada ao trocar de lição e ao refazer — dois
     lugares que precisam zerar exatamente o mesmo conjunto de estados. */
  const limpar = useCallback(() => {
    setAnswers({});
    setShowFeedback({});
    setCompleted(false);
    setScore(null);
    setResultado(null);
  }, []);

  useEffect(() => { limpar(); }, [lessonCode, limpar]);

  const refazer = () => {
    limpar();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Hooks must run unconditionally on every render, so this stays above the
  // "not found" early return below (it previously ran after it).
  /* Reembaralha a cada lição aberta: a dependência é a lição, então voltar a
     uma já vista devolve as alternativas e os itens em outra ordem. */
  /* Sorteia uma vez por entrada na lição: o `useMemo` segura o resultado
     enquanto a pessoa responde — reembaralhar a cada tecla trocaria as
     alternativas debaixo do dedo dela. Sair e voltar é outra tentativa, e
     outro sorteio. */
  const questions = useMemo(
    () => sortearQuestoes(lesson?.questions ?? [], lesson?.perguntas),
    [lesson],
  );

  if (specialty?.emConstrucao) return (
    <div className="max-w-lg mx-auto text-center py-12">
      <HardHat className="w-12 h-12 mx-auto mb-4" style={{ color: 'var(--color-secondary)' }} />
      <h1 className="text-xl font-bold mb-2">Esta trilha ainda está em construção</h1>
      <p style={{ color: 'var(--color-text-dim)' }}>
        Estamos preparando as lições. Ela aparece no painel assim que abrir.
      </p>
      <Link to="/" className="btn-primary mt-6 inline-flex">Voltar ao Início</Link>
    </div>
  );

  if (!specialty || !moduleData || !lesson || !profile) {
    return <div style={{ color: 'var(--color-text-muted)' }}>Lição não encontrada. <Link to="/" style={{ color: 'var(--color-primary)' }}>Voltar</Link></div>;
  }

  if (lesson.labType === 'final_exam') {
    return <FinalExam specialtyCode={specialty.code} specialtyName={specialty.name} userId={profile.id} />;
  }

  if (lesson.labType) {
    const labProps = {
      specialtyCode: specialty.code,
      /* O laboratório precisa saber qual lição ele é para registrar a própria
         conclusão — sem isso, o estado dele teria de ser deduzido do requisito,
         que é o que fazia a teoria ao lado marcá-lo como feito. */
      lessonCode: lesson.code,
      /* O nome vem daqui, e não escrito dentro de cada laboratório: eles
         divergiram uma vez, e quem estudava via dois nomes para a mesma lição. */
      lessonTitle: lesson.title,
      requirementCodes: lesson.requirementCodes,
      userId: profile.id,
    };
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-sm">
          <Link to={`/especialidade/${specialty.code}`} style={{ color: 'var(--color-text-dim)' }} className="hover:underline">{nomeCompleto(specialty)}</Link>
          <span style={{ color: 'var(--color-text-faint)' }}>/</span>
          <span className="font-medium" style={{ color: 'var(--color-text)' }}>{lesson.title}</span>
        </div>
        {/* O motor, e não o tipo, escolhe a tela: três tipos de laboratório
            usam a redação guiada. A navegação da AP034 e os sites educativos
            da AP044 abrem o mesmo navegador sobre redes diferentes, e cada uma
            tem a sua tela. */}
        {motorDoLaboratorio(lesson.labType) === 'redacao_guiada' && <RedacaoGuiadaLab {...labProps} />}
        {lesson.labType === 'pact_builder' && <PactBuilderLab {...labProps} />}
        {lesson.labType === 'threat_lab' && <ThreatLab {...labProps} />}
        {lesson.labType === 'web_lab' && <NavegadorLab {...labProps} />}
        {lesson.labType === 'sites_educativos' && <SitesEducativosLab {...labProps} />}
        {lesson.labType === 'mail_lab' && <MailLab {...labProps} />}
        {lesson.labType === 'filipenses' && <FilipensesLab {...labProps} />}
        {lesson.labType === 'code_lab' && <CodeLab {...labProps} variant="elementos" />}
        {lesson.labType === 'table_challenge' && <CodeLab {...labProps} variant="tabela" />}
        {lesson.labType === 'image_compress' && <ImageCompressLab {...labProps} />}
        {lesson.labType === 'image_create' && <ImageCreateLab {...labProps} />}
        {lesson.labType === 'site_lab' && <SiteLab {...labProps} />}
        {lesson.labType === 'file_manager' && <FileManagerLab {...labProps} />}
        {lesson.labType === 'computer_care' && <ComputerCareLab {...labProps} />}
        {lesson.labType === 'formatacao_texto' && <FormatacaoTextoLab {...labProps} />}
        {lesson.labType === 'operacoes_arquivo' && <OperacoesArquivoLab {...labProps} />}
        {lesson.labType === 'insercao_texto' && <InsercaoTextoLab {...labProps} />}
        {lesson.labType === 'estilos_texto' && <EstilosTextoLab {...labProps} />}
        {lesson.labType === 'banco_de_dados' && <BancoDeDadosLab {...labProps} />}
        {lesson.labType === 'apresentacao' && <ApresentacaoLab {...labProps} />}
        {lesson.labType === 'planilha_avancada' && <PlanilhaAvancadaLab {...labProps} />}
        {lesson.labType === 'correio_completo' && <CorreioLab {...labProps} />}
        {lesson.labType === 'configuracoes_sistema' && <ConfiguracoesLab {...labProps} />}
        {lesson.labType === 'planilha' && <PlanilhaLab {...labProps} />}
        {lesson.labType === 'area_de_trabalho' && <AreaDeTrabalhoLab {...labProps} />}
        {lesson.labType === 'ai_lab' && <AILab {...labProps} />}
        {lesson.labType === 'diagrama_binario' && <DiagramaBinarioLab {...labProps} />}
        {motorDoLaboratorio(lesson.labType) === 'pesquisa_web' && <PesquisaWebLab {...labProps} />}
        {motorDoLaboratorio(lesson.labType) === 'relatorio_de_pesquisa' && <RelatorioDePesquisaLab {...labProps} />}
        {lesson.labType === 'programa_para_o_clube' && <ProgramaParaOClubeLab {...labProps} />}
        {lesson.labType === 'uml_do_clube' && <UmlDoClubeLab {...labProps} />}
        {lesson.labType === 'sprint_do_clube' && <SprintDoClubeLab {...labProps} />}
        {lesson.labType === 'estudo_de_caso_agil' && <EstudoDeCasoLab {...labProps} />}
        {lesson.labType === 'obras_de_arte_digital' && <ObrasDeArteDigitalLab {...labProps} />}
        {lesson.labType === 'projeto_fotografia_digital' && <ProjetoDeFotoLab {...labProps} />}
        {lesson.labType === 'projeto_video_digital' && <ProjetoDeVideoLab {...labProps} />}
        {lesson.labType === 'projeto_animacao_digital' && <ProjetoDeAnimacaoLab {...labProps} />}
        {lesson.labType === 'ferramentas_do_programa' && <FerramentasDoProgramaLab {...labProps} />}
        {lesson.labType === 'emblema_d1' && <DesenhoVetorialLab desenho="emblema_d1" {...labProps} />}
        {lesson.labType === 'desenho_a_mao_livre' && <DesenhoVetorialLab desenho="desenho_a_mao_livre" {...labProps} />}
        {lesson.labType === 'animal_em_detalhe' && <DesenhoVetorialLab desenho="animal_em_detalhe" {...labProps} />}
        {lesson.labType === 'cartaz_do_evento' && <DesenhoVetorialLab desenho="cartaz_do_evento" {...labProps} />}
        {lesson.labType === 'rosto_vetorizado' && <DesenhoVetorialLab desenho="rosto_vetorizado" {...labProps} />}
        {lesson.labType === 'banca_de_profissionais' && <BancaDeProfissionaisLab {...labProps} />}
        {lesson.labType === 'emblema_do_clube' && <DesenhoVetorialLab desenho="emblema_do_clube" {...labProps} />}
        {lesson.labType === 'projeto_desenho_vetorial' && <DesenhoVetorialLab desenho="projeto_desenho_vetorial" {...labProps} />}
        {lesson.labType === 'pagina_no_bloco_de_notas' && <PaginaNoBlocoDeNotasLab {...labProps} />}
        {lesson.labType === 'apresentacao_de_ferramentas' && <ApresentacaoDeFerramentasLab {...labProps} />}
        {lesson.labType === 'pagina_com_validacao' && <PaginaComValidacaoLab {...labProps} />}
        {lesson.labType === 'construtor_de_site' && <ConstrutorDeSiteLab {...labProps} />}
        {lesson.labType === 'site_dinamico' && <SiteDinamicoLab {...labProps} />}
        {lesson.labType === 'projeto_do_site' && <ProjetoDoSiteLab {...labProps} />}
      </div>
    );
  }

  const handleAnswer = (questionId: string, answer: RespostaDaQuestao, _isCorrect: boolean) => {
    void _isCorrect;
    setAnswers(prev => ({ ...prev, [questionId]: answer }));
    setShowFeedback(prev => ({ ...prev, [questionId]: true }));
  };

  const handleComplete = async () => {
    const total = questions.length;
    const correct = questions.filter(q => checkAnswer(q, answers[q.id])).length;

    setScore({ correct, total });
    setResultado(null);
    setCompleted(true);

    const [lessonId, specId] = await Promise.all([
      getLessonId(lesson.code),
      getSpecialtyId(specialty.code),
    ]);

    if (specId) {
      await ensureEnrollment(profile.id, specId);
      await updateEnrollmentActivity(profile.id, specId);
    }

    if (lessonId) {
      await supabase.from('lesson_attempts').insert({
        user_id: profile.id,
        lesson_id: lessonId,
        score: correct,
        total,
        passed: total > 0 && (correct / total) * 100 >= LIMIAR_DOMINIO,
        answers,
        completed_at: new Date().toISOString(),
      });
    }

    const statusPorRequisito: RequirementStatus[] = [];

    for (const reqCode of lesson.requirementCodes) {
      const reqProgress = progress[reqCode];
      const existingCorrect = reqProgress?.correct_count || 0;
      const existingTotal = reqProgress?.total_questions || 0;

      /*
        Fica o melhor resultado, nunca o mais recente.

        O upsert sobrescrevia sem comparar: quem já tinha concluído um requisito
        e revisitava a lição por curiosidade, indo pior na segunda vez, era
        rebaixado para "a revisar" — progresso conquistado desaparecia. Refazer
        uma lição só pode ajudar.
      */
      const melhor = melhorResultado(
        { correct: existingCorrect, total: existingTotal },
        { correct, total },
      );

      const { score: masteryScore, status } = calculateMastery(
        melhor.correct, melhor.total,
        reqProgress?.retention_passed || false,
        reqProgress?.checkpoint_passed || false,
      );
      statusPorRequisito.push(status);

      const reqId = await getRequirementId(reqCode);
      if (reqId) {
        await upsertRequirementProgress(profile.id, reqId, {
          status, mastery_score: masteryScore,
          attempts: (reqProgress?.attempts || 0) + 1,
          correct_count: melhor.correct, total_questions: melhor.total,
        }, specialty.code);
      }
      await logActivity(profile.id, 'lesson_completed', {
        lessonCode: lesson.code, score: correct, total, requirementCode: reqCode,
      }, reqId || undefined, 'lesson', lessonId || undefined, specialty.code);
    }

    if (lesson.requirementCodes.length === 0) {
      await logActivity(profile.id, 'lesson_completed', {
        lessonCode: lesson.code, score: correct, total,
      }, undefined, 'lesson', lessonId || undefined, specialty.code);
    }

    setResultado({
      concluidos: statusPorRequisito.filter(st => st === 'completed').length,
      total: statusPorRequisito.length,
    });

    await refreshProgress();
  };

  const allAnswered = questions.length > 0 && questions.every(q => answers[q.id] !== undefined);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm">
        <Link to={`/especialidade/${specialty.code}`} style={{ color: 'var(--color-text-dim)' }} className="hover:underline">{nomeCompleto(specialty)}</Link>
        <span style={{ color: 'var(--color-text-faint)' }}>/</span>
        <span className="font-medium" style={{ color: 'var(--color-text)' }}>{lesson.title}</span>
      </div>

      <div className="card p-6">
        <div className="flex items-center gap-3 mb-2">
          <BookOpen className="w-6 h-6" style={{ color: 'var(--color-primary)' }} />
          <h1 className="text-2xl font-bold">{lesson.title}</h1>
        </div>
        <p style={{ color: 'var(--color-text-muted)' }}>
          Esta lição aborda: {lesson.requirementCodes.map(code => {
            const req = specialty.requirements.find(r => r.code === code);
            return req?.title;
          }).join(', ')}
        </p>
      </div>

      {lesson.content && (
        /* As telas entram no meio do texto, onde o marcador está: no pé da
           lição, o webmail apareceria três seções depois de alguém ter lido
           sobre ele. */
        <div className="card p-6 space-y-3">
          {partirNasTelas(lesson.content).map((p, i) => ('html' in p
            ? <div key={i} className="space-y-3" dangerouslySetInnerHTML={{ __html: p.html }} />
            : lesson.telas?.[p.telas]?.length
              ? <PassoAPasso key={i} telas={lesson.telas[p.telas]} titulo={lesson.title} />
              : null))}
        </div>
      )}

      {questions.map((q, idx) => (
        <div key={q.id} className="card p-6">
          <div className="flex items-start gap-3 mb-4">
            <span className="w-7 h-7 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0" style={{ backgroundColor: 'var(--color-primary-a20)', color: 'var(--color-primary)' }}>{idx + 1}</span>
            <p className="font-medium pt-0.5" style={{ color: 'var(--color-text)' }}>{q.prompt}</p>
          </div>
          <QuestionRenderer
            question={q}
            answer={answers[q.id]}
            showFeedback={showFeedback[q.id]}
            onAnswer={(answer) => handleAnswer(q.id, answer, checkAnswer(q, answer))}
          />
          {showFeedback[q.id] && q.explanation && (
            <div className="mt-4 p-3 rounded-lg text-sm" style={{ backgroundColor: checkAnswer(q, answers[q.id]) ? 'var(--color-success-a10)' : 'var(--color-error-a10)', color: checkAnswer(q, answers[q.id]) ? 'var(--color-success)' : 'var(--color-error)' }}>
              <div className="flex items-start gap-2">
                {checkAnswer(q, answers[q.id]) ? <CheckCircle2 className="w-5 h-5 flex-shrink-0" /> : <CircleX className="w-5 h-5 flex-shrink-0" />}
                <div>
                  {/* Primeiro o que houve com a escolha de quem responde, depois
                      a explicação da questão: quem errou precisa saber o que
                      confundiu antes de ler a definição correta. */}
                  {porqueDaEscolha(q, answers[q.id]) && (
                    <p className="mb-1.5 font-medium">{porqueDaEscolha(q, answers[q.id])}</p>
                  )}
                  <p>{q.explanation}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      ))}

      {!completed && questions.length > 0 && (
        <button onClick={handleComplete} disabled={!allAnswered} className="btn-primary w-full">
          {allAnswered ? 'Concluir Lição' : 'Responda todas as questões'}
        </button>
      )}

      {completed && score && (() => {
        /*
          A tela dizia "Lição Concluída!" com um visto verde qualquer que fosse a
          nota. Quem acertava 6 de 8 lia que tinha concluído, voltava para a
          trilha e não via nada mudar — e concluía, com razão, que o progresso
          não fora registrado. O que ela mostra agora é o que de fato ficou
          gravado nos requisitos.
        */
        const tudo = resultado !== null && resultado.concluidos === resultado.total;
        const nada = resultado !== null && resultado.concluidos === 0 && resultado.total > 0;
        const percentual = score.total > 0 ? Math.round((score.correct / score.total) * 100) : 0;
        return (
          <div className="card p-6 text-center">
            {resultado === null ? (
              <Loader2 className="w-16 h-16 mx-auto mb-3 animate-spin" style={{ color: 'var(--color-text-dim)' }} />
            ) : tudo ? (
              <CheckCircle2 className="w-16 h-16 mx-auto mb-3" style={{ color: 'var(--color-success)' }} />
            ) : (
              <RefreshCw className="w-16 h-16 mx-auto mb-3" style={{ color: 'var(--color-secondary)' }} />
            )}

            <h2 className="text-xl font-bold mb-2">
              {resultado === null ? 'Registrando...'
                : tudo ? 'Requisitos concluídos!'
                : nada ? 'Ainda falta pouco'
                : 'Parcialmente concluída'}
            </h2>

            <p style={{ color: 'var(--color-text-muted)' }}>
              Você acertou {score.correct} de {score.total} {score.total === 1 ? 'questão' : 'questões'} ({percentual}%).
            </p>

            {resultado !== null && resultado.total > 0 && (
              <p className="mt-2 text-sm" style={{ color: tudo ? 'var(--color-success)' : 'var(--color-secondary)' }}>
                {tudo
                  ? `${resultado.total === 1 ? 'O requisito desta lição foi marcado' : `Os ${resultado.total} requisitos desta lição foram marcados`} como concluído${resultado.total === 1 ? '' : 's'}.`
                  : `${resultado.concluidos} de ${resultado.total} ${resultado.total === 1 ? 'requisito' : 'requisitos'} ${resultado.total === 1 ? 'ficou marcado' : 'ficaram marcados'} como concluído${resultado.concluidos === 1 ? '' : 's'}. São necessários ${LIMIAR_DOMINIO}% de acerto — refaça a lição para completar o restante. Seu melhor resultado é o que vale.`}
              </p>
            )}

            <div className="flex gap-2 justify-center mt-4 flex-wrap">
              {resultado !== null && !tudo && (
                <button onClick={refazer} className="btn-primary">
                  <RefreshCw className="w-4 h-4 mr-1" /> Refazer a lição
                </button>
              )}
              <button onClick={() => navigate(`/especialidade/${specialty.code}`)} className={resultado !== null && !tudo ? 'btn-secondary' : 'btn-primary'}>
                Voltar para a Trilha <ArrowRight className="w-4 h-4 ml-1" />
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

export default function LessonPage() {
  return (
    <Suspense fallback={<EsqueletoDePagina rotulo="Abrindo a lição..." />}>
      <Conteudo />
    </Suspense>
  );
}
