import { useCallback, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Download, Image as IconeDeImagem, ImagePlus, NotebookPen, RotateCcw } from 'lucide-react';
import LaboratorioEmTelaCheia from '../components/LaboratorioEmTelaCheia';
import CampoComOrtografia from '../components/ui/CampoComOrtografia';
import { CSS_DO_EDITOR_DE_FOTO, EditorDeFoto } from './editorDeFoto';
import { documentoDe, imagemDo, type Documento, type Imagem } from './raster';
import type { ArquivoDeImagem } from './formatosDeImagem';
import {
  CONTEXTO_INICIAL, METAS_DA_FOTO, QUEM_APARECE, medidasDoProjeto,
  type ContextoDoProjetoDeFoto, type QuemAparece,
} from './projetoDeFotoDaHm090';
import { imagemComoJpg, lerFotoPropria } from './fotoPropria';
import { downloadBlob } from '../lib/imageTools';
import { useAgendar } from '../hooks/useAgendar';
import { useMontado } from '../hooks/useMontado';
import {
  upsertRequirementProgress, getRequirementId, getSpecialtyId,
  ensureEnrollment, updateEnrollmentActivity, logActivity, registrarConclusaoDeLicao,
} from '../lib/progress';
import type { PropsDeLaboratorio } from './tipos';

/*
 * HM090 requisito 13.2 — o projeto de fotografia digital.
 *
 * É o editor de foto da CC-DG003 com a foto da pessoa, e as regras moram em
 * `projetoDeFotoDaHm090.ts`. A foto não sai do navegador, pela decisão do rosto
 * da HM079: fica só na memória da tela, não vira rascunho, e a entrega leva as
 * medidas do que foi feito. Recarregar a página perde a foto, e a tela diz isso
 * antes de a pessoa começar.
 *
 * A pasta é a da lição, como na CC-DG003: a original entra nela ao abrir, e
 * exportar com o nome dela escreve por cima — é o que torna verdadeira a
 * tarefa de guardar a original.
 */

const CAMPO = 'w-full rounded px-2 py-1.5 text-sm';
const ESTILO_DO_CAMPO = { background: 'var(--color-bg-input, rgba(255,255,255,.06))', border: '1px solid var(--color-border)', color: 'var(--color-text)' };

export default function ProjetoDeFotoLab({
  specialtyCode, lessonCode, lessonTitle, requirementCodes, userId, lerFoto = lerFotoPropria,
}: PropsDeLaboratorio & { lerFoto?: (arquivo: File) => Promise<Imagem> }) {
  const navigate = useNavigate();
  const montado = useMontado();
  const agendar = useAgendar();
  const [ctx, setCtx] = useState<ContextoDoProjetoDeFoto>(CONTEXTO_INICIAL);
  const [documento, setDocumento] = useState<Documento | null>(null);
  const [noCaderno, setNoCaderno] = useState(false);
  const [vida, setVida] = useState(0);
  const [aviso, setAviso] = useState('A foto fica só nesta tela: ela não sai do seu aparelho e some se a página recarregar. Exporte e baixe o que quiser guardar.');
  const [lendo, setLendo] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [entregue, setEntregue] = useState(false);
  const entrada = useRef<HTMLInputElement>(null);

  const avisar = useCallback((texto: string) => {
    setAviso(texto);
    agendar(() => setAviso(a => (a === texto ? '' : a)), 7000);
  }, [agendar]);

  const abrir = async (arquivo: File | undefined) => {
    if (!arquivo) return;
    setLendo(true);
    try {
      const imagem = await lerFoto(arquivo);
      if (!montado.current) return;
      const nome = arquivo.name || 'minha-foto.jpg';
      const original: ArquivoDeImagem & { original: boolean } = {
        nome, formato: 'jpg', qualidade: null, bytes: arquivo.size, imagem, original: true,
      };
      setDocumento(documentoDe(nome, imagem));
      setCtx(c => ({ ...c, original: imagem, atual: imagem, nomeOriginal: nome, pasta: [original] }));
      setVida(v => v + 1);
    } catch {
      if (montado.current) avisar('Não deu para abrir esse arquivo como foto. Tente um JPG ou PNG.');
    } finally {
      if (montado.current) setLendo(false);
    }
  };

  const mudar = useCallback((d: Documento) => {
    setDocumento(d);
    setCtx(c => ({ ...c, atual: imagemDo(d) }));
  }, []);
  const aoExportar = useCallback((a: ArquivoDeImagem) => setCtx(c => ({
    ...c, pasta: [...c.pasta.filter(x => x.nome !== a.nome), { ...a, original: false }],
  })), []);

  const tarefas = useMemo(() => METAS_DA_FOTO.map(m => {
    const feita = m.feita(ctx);
    return { id: m.id, titulo: m.titulo, passos: m.passos, feita, dicas: feita ? [] : m.dicas?.(ctx) };
  }), [ctx]);
  const faltam = tarefas.filter(t => !t.feita).length;

  const baixar = async () => {
    if (!ctx.atual) return;
    const blob = await imagemComoJpg(ctx.atual);
    if (!blob) { avisar('Este navegador não conseguiu gerar o arquivo. Tente outro navegador.'); return; }
    const base = (ctx.titulo.trim() || 'minha-foto').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase();
    downloadBlob(blob, `${base}.jpg`);
  };

  const recomecar = () => {
    setCtx(CONTEXTO_INICIAL);
    setDocumento(null);
    setNoCaderno(false);
    setVida(v => v + 1);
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
        attempts: 1, correct_count: METAS_DA_FOTO.length, total_questions: METAS_DA_FOTO.length,
      }, specialtyCode);
      gravados++;
    }
    if (!montado.current) return;
    if (gravados < requirementCodes.length) {
      setSalvando(false);
      setAviso('Não deu para guardar o seu progresso agora. Confira a conexão e tente de novo: a foto continua aqui.');
      return;
    }
    await logActivity(userId, 'image_create_completed', { specialtyCode, lessonCode, medidas: medidasDoProjeto(ctx) });
    if (!montado.current) return;
    setSalvando(false);
    setEntregue(true);
  };

  if (entregue) {
    return (
      <div className="card p-8 text-center">
        <CheckCircle2 className="w-16 h-16 mx-auto mb-4" style={{ color: 'var(--color-success)' }} />
        <h1 className="text-2xl font-bold mb-2">{lessonTitle} — vencido!</h1>
        <p className="mb-6" style={{ color: 'var(--color-text-muted)' }}>
          O projeto foi registrado. A foto ficou no seu aparelho: mostre ao instrutor o arquivo que você baixou.
        </p>
        <button onClick={() => navigate(`/especialidade/${specialtyCode}`)} className="btn-primary">Voltar para a trilha</button>
      </div>
    );
  }

  const acoes = (
    <div className="flex flex-col gap-2">
      <button onClick={() => { void registrar(); }} disabled={faltam > 0 || salvando} className="btn-primary text-sm w-full justify-center disabled:opacity-50">
        {salvando ? 'Salvando…' : faltam === 0 ? 'Entregar o projeto' : `Faltam ${faltam}`}
      </button>
      {documento && (
        <button onClick={() => setNoCaderno(v => !v)} className="btn-secondary text-sm w-full justify-center inline-flex items-center gap-1.5">
          {noCaderno ? <><IconeDeImagem className="w-4 h-4" /> Voltar ao editor</> : <><NotebookPen className="w-4 h-4" /> Abrir o caderno</>}
        </button>
      )}
      {ctx.atual && (
        <button onClick={() => { void baixar(); }} className="btn-secondary text-sm w-full justify-center inline-flex items-center gap-1.5">
          <Download className="w-4 h-4" /> Baixar a foto como está
        </button>
      )}
      <button onClick={recomecar} className="btn-secondary text-xs py-2 w-full justify-center inline-flex items-center gap-1">
        <RotateCcw className="w-3 h-3" /> Recomeçar com outra foto
      </button>
    </div>
  );

  return (
    <LaboratorioEmTelaCheia trilha={specialtyCode} voltarPara={`/especialidade/${specialtyCode}`} titulo={lessonTitle}
      programa="editor-de-foto" imitaPrograma={!!documento && !noCaderno} tarefas={tarefas} aviso={aviso} acoes={acoes}
      rodape={documento && !noCaderno ? 26 : 0}>
      <style>{CSS_DO_EDITOR_DE_FOTO}</style>
      {!documento && (
        <div className="p-4 sm:p-6 pb-24 overflow-auto h-full">
          <div className="card p-6 max-w-xl mx-auto text-center flex flex-col items-center gap-3">
            <ImagePlus className="w-12 h-12" style={{ color: 'var(--color-secondary)' }} />
            <h1 className="text-xl font-bold">Abra uma foto que você tirou</h1>
            <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
              Um lugar, um objeto, a natureza, um momento do clube. A foto é lida aqui mesmo, no seu aparelho, e não vai para
              servidor nenhum.
            </p>
            <input ref={entrada} type="file" accept="image/*" className="sr-only" aria-label="Escolher a foto"
              onChange={e => { void abrir(e.target.files?.[0]); e.target.value = ''; }} />
            <button onClick={() => entrada.current?.click()} disabled={lendo} className="btn-primary disabled:opacity-50">
              {lendo ? 'Abrindo…' : 'Abrir a minha foto'}
            </button>
          </div>
        </div>
      )}
      {documento && noCaderno && (
        <div className="p-4 sm:p-6 pb-24 overflow-auto h-full">
          <div className="max-w-2xl mx-auto flex flex-col gap-4">
            <section className="card p-4 flex flex-col gap-3">
              <h2 className="text-lg font-bold">A autoria</h2>
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" checked={ctx.minha} onChange={e => { const v = e.target.checked; setCtx(c => ({ ...c, minha: v })); }} />
                <span>Fui eu que tirei esta foto.</span>
              </label>
              <fieldset className="flex flex-col gap-1.5 text-sm">
                <legend className="font-semibold mb-1">Quem aparece na foto</legend>
                {QUEM_APARECE.map(q => (
                  <label key={q.id} className="flex items-start gap-2">
                    <input type="radio" name="quem-aparece" checked={ctx.quemAparece === q.id}
                      onChange={() => setCtx(c => ({ ...c, quemAparece: q.id as QuemAparece }))} />
                    <span>{q.nome}</span>
                  </label>
                ))}
              </fieldset>
            </section>
            <section className="card p-4 flex flex-col gap-3">
              <h2 className="text-lg font-bold">A obra</h2>
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-semibold">Nome da foto</span>
                <input className={CAMPO} style={ESTILO_DO_CAMPO} value={ctx.titulo} aria-label="Nome da foto"
                  onChange={e => { const v = e.target.value; setCtx(c => ({ ...c, titulo: v })); }} />
              </label>
              <CampoComOrtografia rotulo="O que você fotografou, o que mudou e por quê" value={ctx.sobre} rows={4}
                onChange={v => setCtx(c => ({ ...c, sobre: v }))} />
            </section>
          </div>
        </div>
      )}
      {documento && (
        <div style={{ display: noCaderno ? 'none' : 'flex', flex: 1, minHeight: 0, flexDirection: 'column', position: 'relative' }}>
          <EditorDeFoto key={`e-${vida}`} documento={documento} mudar={mudar} pasta={ctx.pasta}
            aoExportar={aoExportar} antes={ctx.original ?? undefined} aoAvisar={avisar} />
        </div>
      )}
    </LaboratorioEmTelaCheia>
  );
}
