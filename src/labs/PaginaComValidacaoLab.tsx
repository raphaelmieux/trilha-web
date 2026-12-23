import { useNavigate } from 'react-router-dom';
import { LaboratorioDaPaginaViva, type RodarCenario } from '../components/LaboratorioDeDom';
import { DEFINICAO_DA_PAGINA_COM_VALIDACAO as DEFINICAO } from './paginaComValidacao';
import {
  upsertRequirementProgress, getRequirementId, getSpecialtyId,
  ensureEnrollment, updateEnrollmentActivity, logActivity, registrarConclusaoDeLicao,
} from '../lib/progress';
import type { PropsDeLaboratorio } from './tipos';

/*
 * AP064 requisito 4 — a página escrita com HTML, CSS e JavaScript, com os
 * cinco elementos e o formulário que confere o e-mail.
 *
 * A mesa é a da CC-FE004 (`LaboratorioDaPaginaViva`): o editor com os três
 * arquivos, a página rodando ao lado e as ferramentas do navegador embaixo.
 * O que é da trilha mora aqui: gravar os requisitos, a matrícula e o evento
 * de conclusão com o `lessonCode`, que é por onde `laboratorioDoEvento` acha a
 * insígnia.
 *
 * O evento é `site_lab_completed`, o mesmo da página do Bloco de Notas da
 * AP063 e do site da AP035: é a lista que a ofensiva e o XP já conhecem, e o
 * `lessonCode` é que diz de qual laboratório ele é.
 */

export default function PaginaComValidacaoLab({
  specialtyCode, lessonCode, lessonTitle, requirementCodes, userId, rodarCenario,
}: PropsDeLaboratorio & { rodarCenario?: RodarCenario }) {
  const navigate = useNavigate();

  /* Devolve falso quando o progresso não foi guardado: a lição continua aberta,
     com o código no lugar, em vez de dizer "vencido" sem ter gravado nada. */
  const registrar = async (): Promise<boolean> => {
    const specId = await getSpecialtyId(specialtyCode);
    if (specId) { await ensureEnrollment(userId, specId); await updateEnrollmentActivity(userId, specId); }
    await registrarConclusaoDeLicao(userId, lessonCode);
    let gravados = 0;
    for (const reqCode of requirementCodes) {
      const reqId = await getRequirementId(reqCode);
      if (!reqId) continue;
      await upsertRequirementProgress(userId, reqId, {
        status: 'completed', mastery_score: 100, checkpoint_passed: true,
        attempts: 1, correct_count: DEFINICAO.metas.length, total_questions: DEFINICAO.metas.length,
      }, specialtyCode);
      gravados++;
    }
    if (gravados < requirementCodes.length) return false;
    await logActivity(userId, 'site_lab_completed', { specialtyCode, lessonCode });
    return true;
  };

  return (
    <LaboratorioDaPaginaViva definicao={DEFINICAO} chave={`${specialtyCode}-${lessonCode}`} userId={userId}
      titulo={lessonTitle} trilha={specialtyCode} voltarPara={`/especialidade/${specialtyCode}`}
      textoDaVolta="Voltar para a trilha" aoVencer={registrar}
      aoSair={() => navigate(`/especialidade/${specialtyCode}`)} rodarCenario={rodarCenario} />
  );
}
