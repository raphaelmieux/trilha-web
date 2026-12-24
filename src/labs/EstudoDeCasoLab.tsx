import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, KanbanSquare } from 'lucide-react';
import { supabase } from '../lib/supabase';
import RedacaoGuiadaLab from './RedacaoGuiadaLab';
import { lerDiario } from './sprintDoClube';
import type { PropsDeLaboratorio as Props } from './tipos';

/*
 * O estudo de caso da sprint — AP049 requisito 7, a segunda metade.
 *
 * Não é um laboratório novo de escrita: é a redação guiada, com o roteiro da
 * AP049 e o diário da sprint ao lado de cada pergunta. É a decisão do
 * relatório da pesquisa da AP045, pelo motivo escrito lá — duas telas de
 * redação divergiriam no primeiro ajuste.
 *
 * O diário vem do evento que a sprint gravou ao ser guardada — "lição vencida
 * é um evento" —, do mais recente. Sem sprint guardada, a tela diz qual lição
 * falta, e leva até ela: um estudo de caso conta um projeto que aconteceu.
 */

const LICAO_DA_SPRINT = 'AP049.5-L2';
const MODULO_DA_SPRINT = 'AP049.5';

export default function EstudoDeCasoLab(props: Props) {
  const { userId, specialtyCode } = props;
  const [diario, setDiario] = useState<string[] | null>(null);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    /* A consulta pode voltar depois de a tela sair — ver `useMontado`. */
    let vivo = true;
    (async () => {
      const { data, error } = await supabase
        .from('activity_events')
        .select('metadata, created_at')
        .eq('user_id', userId)
        .eq('event_type', 'agenda_concluida')
        .order('created_at', { ascending: false })
        .limit(20);
      if (!vivo) return;
      if (error) { setErro(true); return; }
      const daSprint = (data ?? []).find(e => (e.metadata as Record<string, unknown> | null)?.lessonCode === LICAO_DA_SPRINT);
      setDiario(daSprint ? lerDiario(daSprint.metadata) : []);
    })();
    return () => { vivo = false; };
  }, [userId]);

  if (erro) {
    return (
      <div className="card p-6">
        <p style={{ color: 'var(--color-text-muted)' }}>
          Não foi possível buscar o diário da sua sprint agora. Tente de novo em instantes — a sprint continua guardada.
        </p>
      </div>
    );
  }

  if (diario === null) {
    return (
      <div className="card p-6 flex items-center gap-2" style={{ color: 'var(--color-text-muted)' }}>
        <Loader2 className="w-4 h-4 animate-spin" /> Buscando o diário da sua sprint...
      </div>
    );
  }

  if (diario.length === 0) {
    return (
      <div className="card p-6 text-center">
        <KanbanSquare className="w-12 h-12 mx-auto mb-3" style={{ color: 'var(--color-secondary)' }} />
        <h2 className="text-lg font-bold mb-2">Primeiro, a sprint</h2>
        <p style={{ color: 'var(--color-text-muted)' }}>
          O estudo de caso conta a sprint que você planejou e conduziu. Faça a sprint e guarde o diário dela:
          ele aparece ao lado de cada pergunta.
        </p>
        <Link to={`/licao/${specialtyCode}/${MODULO_DA_SPRINT}/${LICAO_DA_SPRINT}`} className="btn-primary mt-4 inline-flex">
          Ir para a sprint
        </Link>
      </div>
    );
  }

  return <RedacaoGuiadaLab {...props} material={{ titulo: 'Diário da sprint', itens: diario }} />;
}
