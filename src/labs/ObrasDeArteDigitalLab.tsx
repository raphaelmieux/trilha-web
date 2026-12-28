import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, ExternalLink, Plus, RotateCcw, Trash2 } from 'lucide-react';
import LaboratorioEmTelaCheia from '../components/LaboratorioEmTelaCheia';
import CampoComOrtografia from '../components/ui/CampoComOrtografia';
import LinkExterno from '../components/ui/LinkExterno';
import {
  CADERNO_INICIAL, METAS_DAS_OBRAS, ORIGENS, PEDIDAS, TIPOS, hostDo, obraVazia, obrasParaEntregar,
  palavras, type CadernoDeObras, type Obra, type OrigemDaFonte, type TipoDeArte,
} from './obrasDeArteDigital';
import { lerRascunho, descartarRascunho } from '../lib/rascunho';
import { useRascunhoLocal } from '../hooks/useRascunhoLocal';
import {
  upsertRequirementProgress, getRequirementId, getSpecialtyId,
  ensureEnrollment, updateEnrollmentActivity, logActivity, registrarConclusaoDeLicao,
} from '../lib/progress';
import type { PropsDeLaboratorio } from './tipos';

/*
 * HM090 requisito 8 — as cinco obras de arte digital.
 *
 * É tela da plataforma, e não um programa imitado: um caderno de pesquisa,
 * com uma ficha por obra. A imagem não mora aqui, pela decisão do dono da
 * plataforma — a obra é de quem a fez —, e por isso cada ficha tem o botão de
 * abrir a fonte: é por ele que o instrutor vê a imagem, e é por ele que quem
 * anota confere que o link leva mesmo à obra.
 *
 * Nada aqui julga, pela regra dos cadernos: a tela mostra o que se pediu, e
 * quem diz se está feito é a lista de tarefas, com a conta e a dica de cada
 * obra que não confere.
 *
 * O evento de entrega é `pesquisa_concluida`, com a lição: é uma pesquisa, e
 * esse evento já conta na ofensiva e no XP. O relatório da pesquisa da
 * história lê só o evento da lição dele, então os dois não se misturam.
 */

/* O id sai fora do atualizador de estado: o React pode rodá-lo duas vezes, e o sorteio daria dois ids. */
const sorteioDeId = () => `obra-${Math.random().toString(36).slice(2, 9)}`;

const CAMPO = 'w-full rounded px-2 py-1.5 text-sm';
const ESTILO_DO_CAMPO = { background: 'var(--color-bg-input, rgba(255,255,255,.06))', border: '1px solid var(--color-border)', color: 'var(--color-text)' };

function FichaDaObra({ obra, numero, removivel, aoMudar, aoRemover }: {
  obra: Obra;
  numero: number;
  removivel: boolean;
  aoMudar: (f: (o: Obra) => Obra) => void;
  aoRemover: () => void;
}) {
  const host = hostDo(obra.link);
  const n = palavras(obra.porQue).length;
  return (
    <section className="card p-4 flex flex-col gap-3" aria-label={`Obra ${numero}`}>
      <header className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold">Obra {numero}</h2>
        {removivel && (
          <button onClick={aoRemover} className="btn-ghost text-sm inline-flex items-center gap-1" aria-label={`Tirar a obra ${numero}`}>
            <Trash2 className="w-3.5 h-3.5" /> Tirar
          </button>
        )}
      </header>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-semibold">Nome da obra</span>
          <input className={CAMPO} style={ESTILO_DO_CAMPO} value={obra.titulo} aria-label={`Nome da obra ${numero}`}
            onChange={e => { const v = e.target.value; aoMudar(o => ({ ...o, titulo: v })); }} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-semibold">Autor</span>
          <input className={CAMPO} style={ESTILO_DO_CAMPO} value={obra.autor} aria-label={`Autor da obra ${numero}`}
            onChange={e => { const v = e.target.value; aoMudar(o => ({ ...o, autor: v })); }} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-semibold">Ano</span>
          <input className={CAMPO} style={ESTILO_DO_CAMPO} value={obra.ano} inputMode="numeric" maxLength={4}
            aria-label={`Ano da obra ${numero}`}
            onChange={e => { const v = e.target.value; aoMudar(o => ({ ...o, ano: v })); }} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-semibold">Tipo de arte digital</span>
          <select className={CAMPO} style={ESTILO_DO_CAMPO} value={obra.tipo} aria-label={`Tipo da obra ${numero}`}
            onChange={e => { const v = e.target.value as TipoDeArte | ''; aoMudar(o => ({ ...o, tipo: v })); }}>
            <option value="">Escolha…</option>
            {TIPOS.map(t => <option key={t.id} value={t.id}>{t.nome}</option>)}
          </select>
        </label>
      </div>

      <label className="flex flex-col gap-1 text-sm">
        <span className="font-semibold">Link da fonte</span>
        <input className={CAMPO} style={ESTILO_DO_CAMPO} value={obra.link} inputMode="url" placeholder="https://"
          aria-label={`Link da fonte da obra ${numero}`}
          onChange={e => { const v = e.target.value; aoMudar(o => ({ ...o, link: v })); }} />
      </label>
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm flex-1 min-w-[14rem]">
          <span className="font-semibold">De onde é essa página</span>
          <select className={CAMPO} style={ESTILO_DO_CAMPO} value={obra.origem} aria-label={`De onde é a página da obra ${numero}`}
            onChange={e => { const v = e.target.value as OrigemDaFonte | ''; aoMudar(o => ({ ...o, origem: v })); }}>
            <option value="">Escolha…</option>
            {ORIGENS.map(x => <option key={x.id} value={x.id}>{x.nome}</option>)}
          </select>
        </label>
        <LinkExterno href={obra.link.trim()} disabled={!host} className="btn-secondary text-sm inline-flex items-center gap-1.5"
          title="Abre a fonte numa aba nova, para ver a obra e conferir o link">
          <ExternalLink className="w-3.5 h-3.5" /> Abrir a fonte
        </LinkExterno>
      </div>

      <div className="flex flex-col gap-1 text-sm">
        <CampoComOrtografia rotulo={`O que faz a obra ${numero} ser arte digital`} value={obra.porQue} rows={2}
          onChange={v => aoMudar(o => ({ ...o, porQue: v }))} />
        <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
          {n} {n === 1 ? 'palavra' : 'palavras'} · é o que você vai dizer ao apresentar a obra
        </span>
      </div>
    </section>
  );
}

export default function ObrasDeArteDigitalLab({ specialtyCode, lessonCode, lessonTitle, requirementCodes, userId }: PropsDeLaboratorio) {
  const navigate = useNavigate();
  const chave = `${specialtyCode}-${lessonCode}`;
  const [caderno, setCaderno] = useState<CadernoDeObras>(() => {
    const g = lerRascunho<CadernoDeObras>(userId, chave)?.conteudo;
    return g && Array.isArray(g.obras) && g.obras.length > 0 ? g : CADERNO_INICIAL;
  });
  const [entregue, setEntregue] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [aviso, setAviso] = useState('');
  useRascunhoLocal(userId, chave, caderno, !entregue);

  const tarefas = useMemo(() => METAS_DAS_OBRAS.map(m => {
    const feita = m.feita(caderno);
    return {
      id: m.id, titulo: m.titulo, passos: m.passos, feita,
      andamento: feita ? undefined : m.andamento(caderno),
      dicas: feita ? [] : m.dicas(caderno),
    };
  }), [caderno]);
  const faltam = tarefas.filter(t => !t.feita).length;

  const mudarObra = (id: string, f: (o: Obra) => Obra) =>
    setCaderno(c => ({ ...c, obras: c.obras.map(o => (o.id === id ? f(o) : o)) }));
  const acrescentar = () => {
    const id = sorteioDeId();
    setCaderno(c => ({ ...c, obras: [...c.obras, obraVazia(id)] }));
  };
  const tirar = (id: string) => setCaderno(c => ({ ...c, obras: c.obras.filter(o => o.id !== id) }));

  const registrar = async () => {
    setSalvando(true);
    const specId = await getSpecialtyId(specialtyCode);
    if (specId) { await ensureEnrollment(userId, specId); await updateEnrollmentActivity(userId, specId); }
    await registrarConclusaoDeLicao(userId, lessonCode);
    let gravados = 0;
    for (const reqCode of requirementCodes) {
      const reqId = await getRequirementId(reqCode);
      if (!reqId) continue;
      await upsertRequirementProgress(userId, reqId, {
        status: 'completed', mastery_score: 100, checkpoint_passed: true,
        attempts: 1, correct_count: METAS_DAS_OBRAS.length, total_questions: METAS_DAS_OBRAS.length,
      }, specialtyCode);
      gravados++;
    }
    if (gravados < requirementCodes.length) {
      setSalvando(false);
      setAviso('Não deu para guardar o seu progresso agora. Confira a conexão e tente de novo: o caderno continua aqui.');
      return;
    }
    await logActivity(userId, 'pesquisa_concluida', { specialtyCode, lessonCode, obras: obrasParaEntregar(caderno) });
    descartarRascunho(userId, chave);
    setSalvando(false);
    setEntregue(true);
  };

  if (entregue) {
    return (
      <div className="card p-8 text-center">
        <CheckCircle2 className="w-16 h-16 mx-auto mb-4" style={{ color: 'var(--color-success)' }} />
        <h1 className="text-2xl font-bold mb-2">{lessonTitle} — vencido!</h1>
        <p className="mb-6" style={{ color: 'var(--color-text-muted)' }}>
          As obras estão no caderno, cada uma com a fonte para o instrutor abrir.
        </p>
        <button onClick={() => navigate(`/especialidade/${specialtyCode}`)} className="btn-primary">Voltar para a trilha</button>
      </div>
    );
  }

  const acoes = (
    <div className="flex flex-col gap-2">
      <button onClick={() => { void registrar(); }} disabled={faltam > 0 || salvando} className="btn-primary w-full disabled:opacity-50">
        {salvando ? 'Salvando…' : faltam === 0 ? 'Entregar as obras' : `Faltam ${faltam}`}
      </button>
      <button onClick={() => setCaderno(CADERNO_INICIAL)} className="btn-ghost w-full text-sm inline-flex items-center justify-center gap-1.5">
        <RotateCcw className="w-3.5 h-3.5" /> Recomeçar do zero
      </button>
    </div>
  );

  return (
    <LaboratorioEmTelaCheia trilha={specialtyCode} voltarPara={`/especialidade/${specialtyCode}`} titulo={lessonTitle}
      programa="caderno-das-obras" imitaPrograma={false} tarefas={tarefas} aviso={aviso} acoes={acoes}>
      <div className="h-full overflow-auto">
        {/* O pé folgado deixa a última ficha rolar para cima da cápsula de volta. */}
        <div className="max-w-3xl mx-auto p-4 pb-24 flex flex-col gap-4">
          <header>
            <h1 className="text-2xl font-bold">Cinco obras de arte digital</h1>
            <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
              Para cada obra, anote o nome, o autor, o ano e o tipo, e cole o link da fonte oficial: é por ele que o
              instrutor vai ver a imagem. A plataforma não guarda a imagem de ninguém — a obra é de quem a fez.
            </p>
          </header>

          {caderno.obras.map((o, i) => (
            <FichaDaObra key={o.id} obra={o} numero={i + 1} removivel={caderno.obras.length > PEDIDAS}
              aoMudar={f => mudarObra(o.id, f)} aoRemover={() => tirar(o.id)} />
          ))}

          <button onClick={acrescentar} className="btn-secondary self-start inline-flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> Acrescentar outra obra
          </button>
        </div>
      </div>
    </LaboratorioEmTelaCheia>
  );
}
