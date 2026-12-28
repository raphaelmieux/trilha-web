import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Clapperboard, NotebookPen, RotateCcw } from 'lucide-react';
import LaboratorioEmTelaCheia from '../components/LaboratorioEmTelaCheia';
import CampoComOrtografia from '../components/ui/CampoComOrtografia';
import { CSS_DO_ANIMADOR, EditorDeAnimacao, type MudancaDaAnimacao } from './editorDeAnimacao';
import type { Animacao } from './animacao';
import {
  METAS_DA_ANIMACAO, contextoInicial, medidasDaAnimacao, type ContextoDaAnimacao,
} from './projetoDeAnimacaoDaHm090';
import { useAgendar } from '../hooks/useAgendar';
import { useMontado } from '../hooks/useMontado';
import { useRascunhoLocal } from '../hooks/useRascunhoLocal';
import { descartarRascunho, lerRascunho } from '../lib/rascunho';
import {
  upsertRequirementProgress, getRequirementId, getSpecialtyId,
  ensureEnrollment, updateEnrollmentActivity, logActivity, registrarConclusaoDeLicao,
} from '../lib/progress';
import type { PropsDeLaboratorio } from './tipos';

/*
 * HM090 requisito 13.4 — o projeto de animação digital, quadro a quadro.
 *
 * O animador é o quarto programa da suíte de criação, em `editorDeAnimacao.tsx`,
 * e as tarefas moram em `projetoDeAnimacaoDaHm090.ts`. Ao contrário da foto,
 * a animação vira rascunho: ela é desenho de quem faz, e não dado de ninguém,
 * e doze quadros desenhados à mão são trabalho de uma tarde, que uma página
 * recarregada não pode levar embora. Na entrega o rascunho se descarta, porque
 * o computador do clube é de todo mundo.
 */

const CAMPO = 'w-full rounded px-2 py-1.5 text-sm';
const ESTILO_DO_CAMPO = { background: 'var(--color-bg-input, rgba(255,255,255,.06))', border: '1px solid var(--color-border)', color: 'var(--color-text)' };

export default function ProjetoDeAnimacaoLab({
  specialtyCode, lessonCode, lessonTitle, requirementCodes, userId,
}: PropsDeLaboratorio) {
  const navigate = useNavigate();
  const montado = useMontado();
  const agendar = useAgendar();
  const [voltou] = useState(() => lerRascunho<ContextoDaAnimacao>(userId, lessonCode)?.conteudo);
  /* O rascunho por cima do contexto novo: campo que nasceu depois do rascunho não chega vazio. */
  const [ctx, setCtx] = useState<ContextoDaAnimacao>(() => (voltou?.animacao?.quadros?.length ? { ...contextoInicial(), ...voltou } : contextoInicial()));
  const [noCaderno, setNoCaderno] = useState(false);
  const [vida, setVida] = useState(0);
  const [confirmando, setConfirmando] = useState(false);
  const [aviso, setAviso] = useState(voltou?.animacao?.quadros?.length
    ? 'A sua animação voltou de onde você parou: ela fica guardada neste navegador até a entrega.'
    : 'Desenhe o primeiro quadro. Depois, duplique e mude um pouquinho: é assim que se anima.');
  const [salvando, setSalvando] = useState(false);
  /* A linha do tempo e a barra de status, que o animador tem coladas no pé. */
  const [pe, setPe] = useState(0);
  const [entregue, setEntregue] = useState(false);

  useRascunhoLocal<ContextoDaAnimacao>(userId, lessonCode, ctx, !entregue);

  const avisar = useCallback((texto: string) => {
    setAviso(texto);
    agendar(() => setAviso(a => (a === texto ? '' : a)), 7000);
  }, [agendar]);

  const mudar = useCallback((animacao: Animacao, m?: MudancaDaAnimacao) => setCtx(c => ({
    ...c,
    animacao,
    versao: c.versao + 1,
    comCebola: m?.comCebola && m.desenhouEm && !c.comCebola.includes(m.desenhouEm) ? [...c.comCebola, m.desenhouEm] : c.comCebola,
  })), []);
  const aoTocarUmaVolta = useCallback(() => setCtx(c => (c.tocou ? c : { ...c, tocou: true })), []);
  const aoExportar = useCallback((nomeDoArquivo: string) => setCtx(c => ({ ...c, exportada: c.versao, nomeDoArquivo })), []);

  const tarefas = useMemo(() => METAS_DA_ANIMACAO.map(m => {
    const feita = m.feita(ctx);
    return {
      id: m.id, titulo: m.titulo, passos: m.passos, feita,
      andamento: feita ? undefined : m.andamento?.(ctx), dicas: feita ? [] : m.dicas?.(ctx),
    };
  }), [ctx]);
  const faltam = tarefas.filter(t => !t.feita).length;

  const recomecar = () => {
    if (!confirmando) { setConfirmando(true); agendar(() => setConfirmando(false), 5000); return; }
    setConfirmando(false);
    descartarRascunho(userId, lessonCode);
    setCtx(contextoInicial());
    setNoCaderno(false);
    setVida(v => v + 1);
    avisar('A animação foi apagada. Comece pelo primeiro quadro.');
  };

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
        attempts: 1, correct_count: METAS_DA_ANIMACAO.length, total_questions: METAS_DA_ANIMACAO.length,
      }, specialtyCode);
      gravados++;
    }
    if (!montado.current) return;
    if (gravados < requirementCodes.length) {
      setSalvando(false);
      setAviso('Não deu para guardar o seu progresso agora. Confira a conexão e tente de novo: a animação continua aqui.');
      return;
    }
    await logActivity(userId, 'image_create_completed', { specialtyCode, lessonCode, medidas: medidasDaAnimacao(ctx) });
    if (!montado.current) return;
    descartarRascunho(userId, lessonCode);
    setSalvando(false);
    setEntregue(true);
  };

  if (entregue) {
    return (
      <div className="card p-8 text-center">
        <CheckCircle2 className="w-16 h-16 mx-auto mb-4" style={{ color: 'var(--color-success)' }} />
        <h1 className="text-2xl font-bold mb-2">{lessonTitle} — vencido!</h1>
        <p className="mb-6" style={{ color: 'var(--color-text-muted)' }}>
          O projeto foi registrado. O GIF ficou no seu aparelho{ctx.nomeDoArquivo ? `, como ${ctx.nomeDoArquivo}` : ''}: mostre ao instrutor.
        </p>
        <button onClick={() => navigate(`/especialidade/${specialtyCode}`)} className="btn-primary">Voltar para a trilha</button>
      </div>
    );
  }

  const nome = ctx.titulo.trim() || 'minha-animacao';

  const acoes = (
    <div className="flex flex-col gap-2">
      <button onClick={() => { void registrar(); }} disabled={faltam > 0 || salvando} className="btn-primary text-sm w-full justify-center disabled:opacity-50">
        {salvando ? 'Salvando…' : faltam === 0 ? 'Entregar o projeto' : `Faltam ${faltam}`}
      </button>
      <button onClick={() => setNoCaderno(v => !v)} className="btn-secondary text-sm w-full justify-center inline-flex items-center gap-1.5">
        {noCaderno ? <><Clapperboard className="w-4 h-4" /> Voltar ao animador</> : <><NotebookPen className="w-4 h-4" /> Abrir o caderno</>}
      </button>
      <button onClick={recomecar} className="btn-secondary text-xs py-2 w-full justify-center inline-flex items-center gap-1">
        <RotateCcw className="w-3 h-3" /> {confirmando ? 'Apagar a animação inteira? Clique de novo' : 'Recomeçar do zero'}
      </button>
    </div>
  );

  return (
    <LaboratorioEmTelaCheia trilha={specialtyCode} voltarPara={`/especialidade/${specialtyCode}`} titulo={lessonTitle}
      programa="animador" imitaPrograma={!noCaderno} tarefas={tarefas} aviso={aviso} acoes={acoes}
      rodape={noCaderno ? 0 : pe}>
      <style>{CSS_DO_ANIMADOR}</style>
      {noCaderno && (
        <div className="p-4 sm:p-6 pb-24 overflow-auto h-full">
          <div className="max-w-2xl mx-auto flex flex-col gap-4">
            <section className="card p-4 flex flex-col gap-3">
              <h2 className="text-lg font-bold">A autoria</h2>
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" checked={ctx.minha} onChange={e => { const v = e.target.checked; setCtx(c => ({ ...c, minha: v })); }} />
                <span>Fui eu que desenhei cada quadro desta animação.</span>
              </label>
            </section>
            <section className="card p-4 flex flex-col gap-3">
              <h2 className="text-lg font-bold">A obra</h2>
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-semibold">Nome da animação</span>
                <input className={CAMPO} style={ESTILO_DO_CAMPO} value={ctx.titulo} aria-label="Nome da animação"
                  onChange={e => { const v = e.target.value; setCtx(c => ({ ...c, titulo: v })); }} />
              </label>
              <CampoComOrtografia rotulo="O que se move, e por que essa velocidade" value={ctx.sobre} rows={4}
                onChange={v => setCtx(c => ({ ...c, sobre: v }))} />
            </section>
          </div>
        </div>
      )}
      <div style={{ display: noCaderno ? 'none' : 'flex', flex: 1, minHeight: 0, flexDirection: 'column' }}>
        <EditorDeAnimacao key={`a-${vida}`} animacao={ctx.animacao} nome={nome} ativo={!noCaderno}
          mudar={mudar} aoTocarUmaVolta={aoTocarUmaVolta} aoExportar={aoExportar} aoAvisar={avisar} aoMedirOPe={setPe} />
      </div>
    </LaboratorioEmTelaCheia>
  );
}
