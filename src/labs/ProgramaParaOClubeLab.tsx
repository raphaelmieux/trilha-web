import { useNavigate } from 'react-router-dom';
import LaboratorioDePython from '../components/LaboratorioDePython';
import { LABORATORIOS_DE_PYTHON_DAS_TRILHAS } from './programaParaOClube';
import {
  upsertRequirementProgress, getRequirementId, getSpecialtyId,
  ensureEnrollment, updateEnrollmentActivity, logActivity, registrarConclusaoDeLicao,
} from '../lib/progress';
import type { PropsDeLaboratorio as Props } from './tipos';

/*
 * O laboratório de Python numa lição de trilha.
 *
 * A tela é a das veredas (`LaboratorioDePython`), e o que muda é quem grava a
 * vitória: a trilha guarda requisito cumprido e matrícula, a vereda não guarda
 * nenhum dos dois. É a separação que `PropsDeLaboratorio.aoVencer` já
 * descreve, do outro lado.
 *
 * O evento é `code_lab_completed`, com a lição: ele já conta na ofensiva e no
 * XP, e é pela lição que `laboratorioDoEvento` acha o tipo — um evento novo
 * pediria a mesma lista escrita de novo no Postgres, que o ranking lê.
 */
export default function ProgramaParaOClubeLab({ specialtyCode, lessonCode, lessonTitle, requirementCodes, userId }: Props) {
  const navigate = useNavigate();
  const licao = LABORATORIOS_DE_PYTHON_DAS_TRILHAS[lessonCode];
  const voltarPara = `/especialidade/${specialtyCode}`;

  if (!licao) {
    return (
      <div className="card p-6">
        <p>Este laboratório ainda não está pronto.</p>
      </div>
    );
  }

  const registrar = async () => {
    const specId = await getSpecialtyId(specialtyCode);
    if (specId) { await ensureEnrollment(userId, specId); await updateEnrollmentActivity(userId, specId); }
    await registrarConclusaoDeLicao(userId, lessonCode);
    let gravados = 0;
    for (const reqCode of requirementCodes) {
      const reqId = await getRequirementId(reqCode);
      if (!reqId) continue;
      await upsertRequirementProgress(userId, reqId, {
        status: 'completed', mastery_score: 100, checkpoint_passed: true,
        attempts: 1, correct_count: licao.verificacoes.length, total_questions: licao.verificacoes.length,
      }, specialtyCode);
      gravados++;
    }
    if (gravados < requirementCodes.length) {
      throw new Error('Seu programa passou, mas o progresso não pôde ser guardado agora. Avise a liderança do clube.');
    }
    await logActivity(userId, 'code_lab_completed', {
      specialtyCode, lessonCode, checksPassed: licao.verificacoes.length, total: licao.verificacoes.length,
    });
  };

  return (
    <LaboratorioDePython
      vereda={{ code: specialtyCode }}
      licao={{ ...licao, titulo: lessonTitle }}
      userId={userId}
      aoVencer={registrar}
      aoSair={() => navigate(voltarPara)}
      volta={{ para: voltarPara, rotulo: 'Voltar para a trilha' }}
    />
  );
}
