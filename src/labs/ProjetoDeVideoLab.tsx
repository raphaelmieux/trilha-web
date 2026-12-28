import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Film, NotebookPen, RotateCcw } from 'lucide-react';
import LaboratorioEmTelaCheia from '../components/LaboratorioEmTelaCheia';
import CampoComOrtografia from '../components/ui/CampoComOrtografia';
import { CSS_DO_EDITOR_DE_VIDEO, EditorDeVideo } from './editorDeVideo';
import { gravarMontagem, lerMidiaPropria, type Gravar, type MidiaLida } from './midiaDoVideo';
import type { Montagem } from './montagemDeVideo';
import {
  METAS_DO_VIDEO, QUEM_APARECE_NO_VIDEO, contextoInicial, medidasDoVideo, type ContextoDoVideo,
} from './projetoDeVideoDaHm090';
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
 * HM090 requisito 13.3 — o projeto de vídeo digital, montado com as cenas que
 * a própria pessoa gravou.
 *
 * O editor é o quinto programa da suíte de criação, em `editorDeVideo.tsx`,
 * e as tarefas moram em `projetoDeVideoDaHm090.ts`.
 *
 * ── O rascunho guarda a montagem, e não os arquivos ──────────────────────
 * A montagem é a lista das decisões — que trecho de qual arquivo, em que
 * ordem, com que letreiro —, e é ela que custa uma tarde. Os vídeos são do
 * celular de quem gravou, pesam centenas de megabytes e não cabem no
 * armazenamento do navegador; e mesmo que coubessem, guardar o rosto de
 * alguém no computador do clube não é decisão que a plataforma tome por
 * ninguém. Então a montagem volta, e a mídia volta off-line, até a pessoa
 * abrir os mesmos arquivos de novo — que é o que os programas de edição fazem
 * quando o disco com os vídeos não está ligado.
 */

const CAMPO = 'w-full rounded px-2 py-1.5 text-sm';
const ESTILO_DO_CAMPO = { background: 'var(--color-bg-input, rgba(255,255,255,.06))', border: '1px solid var(--color-border)', color: 'var(--color-text)' };

export default function ProjetoDeVideoLab({
  specialtyCode, lessonCode, lessonTitle, requirementCodes, userId,
  lerMidia = lerMidiaPropria, gravar = gravarMontagem,
}: PropsDeLaboratorio & { lerMidia?: (arquivo: File) => Promise<MidiaLida>; gravar?: Gravar }) {
  const navigate = useNavigate();
  const montado = useMontado();
  const agendar = useAgendar();
  const [voltou] = useState(() => lerRascunho<ContextoDoVideo>(userId, lessonCode)?.conteudo);
  const temMontagem = !!voltou?.montagem?.midias?.length;
  /* O rascunho por cima do contexto novo: campo que nasceu depois do rascunho não chega vazio. */
  const [ctx, setCtx] = useState<ContextoDoVideo>(() => (temMontagem ? { ...contextoInicial(), ...voltou } : contextoInicial()));
  const [noCaderno, setNoCaderno] = useState(false);
  const [vida, setVida] = useState(0);
  const [confirmando, setConfirmando] = useState(false);
  const [aviso, setAviso] = useState(temMontagem
    ? 'A sua montagem voltou de onde você parou. Os vídeos e as fotos não ficam guardados no navegador: abra de novo, em Mídia do projeto, os que aparecem off-line.'
    : 'Importe os vídeos e as fotos que você gravou. Eles se abrem aqui no navegador e não saem do seu aparelho.');
  const [salvando, setSalvando] = useState(false);
  /* A linha do tempo e a barra de status, que o editor tem coladas no pé. */
  const [pe, setPe] = useState(0);
  const [entregue, setEntregue] = useState(false);

  useRascunhoLocal<ContextoDoVideo>(userId, lessonCode, ctx, !entregue);

  const avisar = useCallback((texto: string) => {
    setAviso(texto);
    agendar(() => setAviso(a => (a === texto ? '' : a)), 7000);
  }, [agendar]);

  const mudar = useCallback((montagem: Montagem) => setCtx(c => ({ ...c, montagem, versao: c.versao + 1 })), []);
  const aoExportar = useCallback((nomeDoArquivo: string) => setCtx(c => ({ ...c, exportada: c.versao, nomeDoArquivo })), []);

  const tarefas = useMemo(() => METAS_DO_VIDEO.map(m => {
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
    avisar('A montagem foi apagada. Os seus arquivos continuam no aparelho: importe-os de novo.');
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
        attempts: 1, correct_count: METAS_DO_VIDEO.length, total_questions: METAS_DO_VIDEO.length,
      }, specialtyCode);
      gravados++;
    }
    if (!montado.current) return;
    if (gravados < requirementCodes.length) {
      setSalvando(false);
      setAviso('Não deu para guardar o seu progresso agora. Confira a conexão e tente de novo: a montagem continua aqui.');
      return;
    }
    await logActivity(userId, 'image_create_completed', { specialtyCode, lessonCode, medidas: medidasDoVideo(ctx) });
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
          O projeto foi registrado. O vídeo ficou no seu aparelho{ctx.nomeDoArquivo ? `, como ${ctx.nomeDoArquivo}` : ''}: mostre ao instrutor.
        </p>
        <button onClick={() => navigate(`/especialidade/${specialtyCode}`)} className="btn-primary">Voltar para a trilha</button>
      </div>
    );
  }

  const nome = ctx.titulo.trim() || 'meu-video';

  const acoes = (
    <div className="flex flex-col gap-2">
      <button onClick={() => { void registrar(); }} disabled={faltam > 0 || salvando} className="btn-primary text-sm w-full justify-center disabled:opacity-50">
        {salvando ? 'Salvando…' : faltam === 0 ? 'Entregar o projeto' : `Faltam ${faltam}`}
      </button>
      <button onClick={() => setNoCaderno(v => !v)} className="btn-secondary text-sm w-full justify-center inline-flex items-center gap-1.5">
        {noCaderno ? <><Film className="w-4 h-4" /> Voltar ao editor</> : <><NotebookPen className="w-4 h-4" /> Abrir o caderno</>}
      </button>
      <button onClick={recomecar} className="btn-secondary text-xs py-2 w-full justify-center inline-flex items-center gap-1">
        <RotateCcw className="w-3 h-3" /> {confirmando ? 'Apagar a montagem inteira? Clique de novo' : 'Recomeçar do zero'}
      </button>
    </div>
  );

  return (
    <LaboratorioEmTelaCheia trilha={specialtyCode} voltarPara={`/especialidade/${specialtyCode}`} titulo={lessonTitle}
      programa="editor-de-video" imitaPrograma={!noCaderno} tarefas={tarefas} aviso={aviso} acoes={acoes}
      rodape={noCaderno ? 0 : pe}>
      <style>{CSS_DO_EDITOR_DE_VIDEO}</style>
      {noCaderno && (
        <div className="p-4 sm:p-6 pb-24 overflow-auto h-full">
          <div className="max-w-2xl mx-auto flex flex-col gap-4">
            <section className="card p-4 flex flex-col gap-3">
              <h2 className="text-lg font-bold">A autoria</h2>
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" checked={ctx.minha} onChange={e => { const v = e.target.checked; setCtx(c => ({ ...c, minha: v })); }} />
                <span>Fui eu que gravei ou fotografei cada cena deste vídeo.</span>
              </label>
              <fieldset className="flex flex-col gap-2 text-sm">
                <legend className="font-semibold mb-1">Quem aparece no vídeo?</legend>
                {QUEM_APARECE_NO_VIDEO.map(o => (
                  <label key={o.id} className="flex items-start gap-2">
                    <input type="radio" name="quem-aparece" checked={ctx.quemAparece === o.id}
                      onChange={() => setCtx(c => ({ ...c, quemAparece: o.id }))} />
                    <span>{o.nome}</span>
                  </label>
                ))}
              </fieldset>
            </section>
            <section className="card p-4 flex flex-col gap-3">
              <h2 className="text-lg font-bold">A obra</h2>
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-semibold">Nome do vídeo</span>
                <input className={CAMPO} style={ESTILO_DO_CAMPO} value={ctx.titulo} aria-label="Nome do vídeo"
                  onChange={e => { const v = e.target.value; setCtx(c => ({ ...c, titulo: v })); }} />
              </label>
              <CampoComOrtografia rotulo="O que o vídeo mostra, e por que as cenas estão nessa ordem" value={ctx.sobre} rows={4}
                onChange={v => setCtx(c => ({ ...c, sobre: v }))} />
            </section>
          </div>
        </div>
      )}
      <div style={{ display: noCaderno ? 'none' : 'flex', flex: 1, minHeight: 0, flexDirection: 'column' }}>
        <EditorDeVideo key={`v-${vida}`} montagem={ctx.montagem} nome={nome} ativo={!noCaderno}
          mudar={mudar} lerMidia={lerMidia} gravar={gravar} aoExportar={aoExportar} aoAvisar={avisar} aoMedirOPe={setPe} />
      </div>
    </LaboratorioEmTelaCheia>
  );
}
