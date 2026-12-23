import { useNavigate } from 'react-router-dom';
import LaboratorioDeServidor from '../components/LaboratorioDeServidor';
import type { ServidorDaTela } from './servidorRuntime';
import { DEFINICAO_DO_SITE_DINAMICO as DEFINICAO } from './siteDinamico';
import {
  upsertRequirementProgress, getRequirementId, getSpecialtyId,
  ensureEnrollment, updateEnrollmentActivity, logActivity, registrarConclusaoDeLicao,
} from '../lib/progress';
import type { PropsDeLaboratorio } from './tipos';

/*
 * AP064 requisito 6 — a página dinâmica do clube, com cadastro de usuário e
 * formulário de contato.
 *
 * A mesa é a da CC-BE001 (`LaboratorioDeServidor`): o editor com a pasta, o
 * terminal onde o servidor sobe, e — no lugar do cliente de testes — o
 * navegador, porque a página dinâmica se usa como um visitante a usaria. O
 * que é da trilha mora aqui: gravar o requisito, a matrícula e o evento de
 * conclusão com o `lessonCode`.
 *
 * O evento é `site_lab_completed`, o dos outros laboratórios de site da
 * trilha: é a lista que a ofensiva e o XP já conhecem, e o `lessonCode` é
 * que diz de qual laboratório ele é.
 */

export default function SiteDinamicoLab({
  specialtyCode, lessonCode, lessonTitle, requirementCodes, userId, criarServidor,
}: PropsDeLaboratorio & { criarServidor?: () => ServidorDaTela }) {
  const navigate = useNavigate();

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
    <LaboratorioDeServidor vereda={{ code: specialtyCode }} licao={{ id: lessonCode, titulo: lessonTitle }}
      definicao={DEFINICAO} navegador userId={userId} criarServidor={criarServidor}
      voltarPara={`/especialidade/${specialtyCode}`} textoDaVolta="Voltar para a trilha"
      aoVencer={registrar} aoSair={() => navigate(`/especialidade/${specialtyCode}`)} />
  );
}
