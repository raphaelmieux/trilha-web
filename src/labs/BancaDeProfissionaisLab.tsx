import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppWindow, Loader2, NotebookPen, RotateCcw, Users } from 'lucide-react';
import LaboratorioEmTelaCheia from '../components/LaboratorioEmTelaCheia';
import CampoComOrtografia from '../components/ui/CampoComOrtografia';
import { CSS_DO_EDITOR_DE_DESIGN, DesenhoDaPrancha, EditorDeDesign } from './editorDeDesign';
import type { Arte, Prancha } from './design';
import type { TipoDeDesenho } from './desenhosDaHm079';
import {
  DESENHOS_LEVADOS, LICAO_DO_DESENHO, METAS_DA_BANCA, NOME_DO_DESENHO, NOME_DO_PROFISSIONAL, NOME_DO_TIPO,
  PALAVRAS_DA_APRESENTACAO, PALAVRAS_DO_MOTIVO, QUEM_E, TIPOS_DE_COMENTARIO, TIPOS_DE_DESENHO,
  comentariosDaBanca, olharAgora, pranchaDaEntrega,
  type Comentario, type ContextoDaBanca, type Entrega, type Resposta, type TipoDoComentario,
} from './bancaDaHm079';
import { svgDaPrancha } from './svg';
import { carregarEntregasDoBanco, type Entregas } from './entregasDaBanca';
import { downloadBlob } from '../lib/imageTools';
import { useRascunhoLocal } from '../hooks/useRascunhoLocal';
import { lerRascunho, descartarRascunho } from '../lib/rascunho';
import {
  upsertRequirementProgress, getRequirementId, getSpecialtyId,
  ensureEnrollment, updateEnrollmentActivity, logActivity, registrarConclusaoDeLicao,
} from '../lib/progress';
import type { PropsDeLaboratorio } from './tipos';

/*
 * HM079 requisito 10 — a banca de profissionais.
 *
 * Os três desenhos entregues no módulo 5 vão a uma banca simulada: a
 * ilustradora, o designer e a gráfica dizem, cada um, uma coisa sobre cada
 * desenho, e o que eles dizem sai do desenho (`bancaDaHm079.ts`). O caderno é
 * da plataforma, porque nenhum programa de desenho guarda o comentário de
 * alguém e o porquê da decisão; a mudança se faz no editor de design, com cada
 * desenho levado numa prancha.
 *
 * O desenho é levado como estava no dia: a banca guarda a entrega daquele
 * momento, e é contra ela que o antes e o depois se mostram. O rosto não tem
 * arquivo — ver `DesenhoVetorialLab` —, e por isso a mudança dele se faz
 * refazendo a lição, e a banca lê a última entrega.
 */

interface Guardado {
  levados: Entrega[];
  arte: Arte;
  respostas: Record<string, Resposta>;
  apresentacao: Partial<Record<TipoDeDesenho, string>>;
}

const ARTE_VAZIA: Arte = {
  paleta: { fundo: '#FFFFFF', texto: '#1F2A24', destaque: '#C13516', apoio: '#2F6B4F', neutro: '#D9D9D9' },
  pranchas: [],
};
const NOVO: Guardado = { levados: [], arte: ARTE_VAZIA, respostas: {}, apresentacao: {} };

const AVISO = 'A banca é o ensaio: três profissionais comentam os seus três desenhos a partir do que eles têm. Se puder, leve os desenhos também a gente de verdade — no clube, na igreja, na gráfica das faixas.';

export default function BancaDeProfissionaisLab({
  specialtyCode, lessonCode, lessonTitle, requirementCodes, userId, carregarEntregas = carregarEntregasDoBanco,
}: PropsDeLaboratorio & { carregarEntregas?: (userId: string) => Promise<Entregas> }) {
  const [inicio] = useState(() => lerRascunho<Guardado>(userId, lessonCode)?.conteudo);
  const [estado, setEstado] = useState<Guardado>(inicio ?? NOVO);
  const [entregas, setEntregas] = useState<Entregas | null>(null);
  const [erroAoCarregar, setErroAoCarregar] = useState(false);
  const [noEditor, setNoEditor] = useState(false);
  const [vida, setVida] = useState(0);
  const [pronto, setPronto] = useState(false);
  const [erro, setErro] = useState('');
  const [gravando, setGravando] = useState(false);
  const [aviso, setAviso] = useState(inicio ? 'A banca voltou de onde parou neste navegador.' : AVISO);

  useEffect(() => {
    /* A consulta pode voltar depois de a tela sair — ver `useMontado`. */
    let vivo = true;
    carregarEntregas(userId)
      .then(e => { if (vivo) setEntregas(e); })
      .catch(() => { if (vivo) setErroAoCarregar(true); });
    return () => { vivo = false; };
  }, [userId, carregarEntregas]);

  useRascunhoLocal<Guardado>(userId, lessonCode, estado, !pronto);

  const ctx: ContextoDaBanca = {
    levados: estado.levados, arte: estado.arte, respostas: estado.respostas, apresentacao: estado.apresentacao,
    rostoAgora: entregas?.rosto_vetorizado && 'medidas' in entregas.rosto_vetorizado ? entregas.rosto_vetorizado.medidas : undefined,
  };
  /* O comentário é da entrega levada, e não muda com o desenho: calcula-se uma vez por levada. */
  const comentarios = useMemo(() => comentariosDaBanca({ levados: estado.levados }), [estado.levados]);
  const tarefas = METAS_DA_BANCA.map(m => ({
    id: m.id, titulo: m.titulo, detalhe: m.detalhe, passos: m.passos,
    feita: m.feita(ctx, comentarios), andamento: m.andamento?.(ctx, comentarios), dicas: m.dicas?.(ctx, comentarios),
  }));
  const tudoFeito = tarefas.every(t => t.feita);

  const levar = (tipo: TipoDeDesenho, sim: boolean) => setEstado(s => {
    if (!sim) {
      return {
        ...s,
        levados: s.levados.filter(e => e.tipo !== tipo),
        arte: { ...s.arte, pranchas: s.arte.pranchas.filter(p => p.id !== tipo) },
      };
    }
    const e = entregas?.[tipo];
    if (!e || s.levados.some(x => x.tipo === tipo) || s.levados.length >= DESENHOS_LEVADOS) return s;
    const prancha = pranchaDaEntrega(e);
    return {
      ...s,
      levados: [...s.levados, e],
      arte: prancha ? { ...s.arte, pranchas: [...s.arte.pranchas, prancha] } : s.arte,
    };
  });
  const responder = (id: string, r: Partial<Resposta>) =>
    setEstado(s => ({ ...s, respostas: { ...s.respostas, [id]: { ...s.respostas[id], ...r } } }));

  const recomecar = () => {
    setEstado(NOVO); setVida(v => v + 1); setNoEditor(false); setAviso(AVISO);
    descartarRascunho(userId, lessonCode);
  };

  const registrar = async () => {
    setErro(''); setGravando(true);
    try {
      const specId = await getSpecialtyId(specialtyCode);
      if (specId) { await ensureEnrollment(userId, specId); await updateEnrollmentActivity(userId, specId); }
      await registrarConclusaoDeLicao(userId, lessonCode);
      let gravados = 0;
      for (const reqCode of requirementCodes) {
        const reqId = await getRequirementId(reqCode);
        if (!reqId) continue;
        await upsertRequirementProgress(userId, reqId, {
          status: 'completed', mastery_score: 100, checkpoint_passed: true,
          attempts: 1, correct_count: tarefas.length, total_questions: tarefas.length,
        }, specialtyCode);
        gravados++;
      }
      if (gravados < requirementCodes.length) {
        setErro('A banca está pronta, mas o progresso não pôde ser guardado agora. Avise a liderança do clube.');
        return;
      }
      /* O evento dos laboratórios de desenho, com a lição: é por ela que a
         insígnia acha o laboratório, e que a banca não se confunde com um
         desenho do módulo 5. O que vai é o que se apresenta ao instrutor. */
      await logActivity(userId, 'image_create_completed', {
        specialtyCode, lessonCode,
        desenhos: estado.levados.map(e => e.tipo),
        comentarios: comentarios.map(k => ({
          desenho: k.desenho, profissional: k.profissional, texto: k.texto,
          classe: estado.respostas[k.id]?.classe, segue: estado.respostas[k.id]?.segue, motivo: estado.respostas[k.id]?.motivo,
        })),
        apresentacao: estado.apresentacao,
        depois: Object.fromEntries(estado.arte.pranchas.map(p => [p.id, svgDaPrancha(p)])),
      });
      descartarRascunho(userId, lessonCode);
      setPronto(true);
    } catch {
      setErro('A banca está pronta, mas o progresso não pôde ser guardado agora. Tente de novo em instantes.');
    } finally {
      setGravando(false);
    }
  };

  if (pronto) {
    return (
      <div className="card p-6 text-center">
        <Users className="w-16 h-16 mx-auto mb-3" style={{ color: 'var(--color-success)' }} />
        <h2 className="text-xl font-bold mb-2">Banca concluída!</h2>
        <p style={{ color: 'var(--color-text-muted)' }}>
          Leve ao instrutor o antes e o depois de cada desenho, os comentários e o que você decidiu. E, se puder,
          mostre os desenhos também a um profissional de verdade: a conversa com ele é a parte que nenhuma tela substitui.
        </p>
        <Link to={`/especialidade/${specialtyCode}`} className="btn-primary mt-4 inline-flex">
          Voltar para a Trilha
        </Link>
      </div>
    );
  }

  if (erroAoCarregar) {
    return (
      <div className="card p-6">
        <p style={{ color: 'var(--color-text-muted)' }}>
          Não foi possível buscar os seus desenhos agora. Tente de novo em instantes — o que você entregou continua guardado.
        </p>
      </div>
    );
  }
  if (!entregas) {
    return (
      <div className="card p-6 flex items-center gap-2" style={{ color: 'var(--color-text-muted)' }}>
        <Loader2 className="w-4 h-4 animate-spin" /> Buscando os seus desenhos...
      </div>
    );
  }

  const comArquivo = estado.arte.pranchas.length > 0;
  const acoes = (
    <div className="flex flex-col gap-2">
      {comArquivo && (
        <button onClick={() => setNoEditor(v => !v)} className="btn-secondary text-sm w-full justify-center inline-flex items-center gap-1.5">
          {noEditor ? <><NotebookPen className="w-4 h-4" /> Voltar ao caderno da banca</> : <><AppWindow className="w-4 h-4" /> Abrir os desenhos no programa</>}
        </button>
      )}
      {tudoFeito && (
        <>
          {erro && <p style={{ fontSize: 11.5, color: 'var(--color-error)' }}>{erro}</p>}
          <button onClick={registrar} disabled={gravando} className="btn-primary text-sm w-full justify-center">
            {gravando ? 'Guardando…' : 'Concluir a banca'}
          </button>
        </>
      )}
      <button onClick={recomecar} className="btn-secondary text-xs py-2 w-full justify-center inline-flex items-center gap-1">
        <RotateCcw className="w-3 h-3" /> Recomeçar a banca
      </button>
    </div>
  );

  /* O editor continua montado enquanto o caderno está à frente: o desfazer e a seleção não se perdem. */
  const visivel = { display: noEditor ? 'flex' : 'none', flex: 1, minHeight: 0, flexDirection: 'column' as const, position: 'relative' as const };
  return (
    <LaboratorioEmTelaCheia
      trilha={specialtyCode}
      voltarPara={`/especialidade/${specialtyCode}`}
      titulo={lessonTitle}
      programa={noEditor ? 'editor-de-design' : 'banca-de-profissionais'}
      imitaPrograma={noEditor}
      tarefas={tarefas}
      aviso={aviso}
      acoes={acoes}
      rodape={noEditor ? 24 : 0}
    >
      <style>{CSS_DO_EDITOR_DE_DESIGN}</style>
      {comArquivo && (
        <div style={visivel}>
          <EditorDeDesign key={`e-${vida}`} arte={estado.arte} mudar={a => setEstado(s => ({ ...s, arte: a }))}
            pranchaInicial={estado.arte.pranchas[0].id} nomeDoArquivo="banca.svg"
            aoExportar={a => {
              if (a.tipo !== 'svg') { setAviso('Daqui o desenho sai em SVG, que é o arquivo do desenho vetorial.'); return; }
              downloadBlob(new Blob([a.conteudo], { type: 'image/svg+xml' }), a.nome);
            }} />
        </div>
      )}
      {!noEditor && (
        <div className="flex-1 overflow-y-auto p-4">
          <CadernoDaBanca ctx={ctx} entregas={entregas} comentarios={comentarios} levar={levar} responder={responder}
            apresentar={(tipo, v) => setEstado(s => ({ ...s, apresentacao: { ...s.apresentacao, [tipo]: v } }))}
            specialtyCode={specialtyCode} />
        </div>
      )}
    </LaboratorioEmTelaCheia>
  );
}

/* ── O caderno ───────────────────────────────────────────────────────────── */

interface PropsDoCaderno {
  ctx: ContextoDaBanca;
  entregas: Entregas;
  comentarios: Comentario[];
  levar: (tipo: TipoDeDesenho, sim: boolean) => void;
  responder: (id: string, r: Partial<Resposta>) => void;
  apresentar: (tipo: TipoDeDesenho, texto: string) => void;
  specialtyCode: string;
}

const LADO_DA_MINIATURA = 180;
const escalaDe = (p: Prancha) => LADO_DA_MINIATURA / Math.max(p.largura, p.altura);

function CadernoDaBanca({ ctx, entregas, comentarios, levar, responder, apresentar, specialtyCode }: PropsDoCaderno) {
  const levados = ctx.levados.map(e => e.tipo);
  const cheio = levados.length >= DESENHOS_LEVADOS;
  const entregues = TIPOS_DE_DESENHO.filter(t => entregas[t]).length;
  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <h2 className="text-lg font-semibold">A banca de profissionais</h2>
      <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
        {Object.values(QUEM_E).join('; ')}. Cada um diz uma coisa sobre cada desenho.
      </p>

      <section className="card p-4 space-y-2" aria-label="Os desenhos que você leva">
        <h3 className="text-sm font-semibold">Os desenhos que você leva</h3>
        {entregues < DESENHOS_LEVADOS && (
          <p className="text-sm" style={{ color: 'var(--color-warning)' }}>
            A banca olha {DESENHOS_LEVADOS} desenhos, e você entregou {entregues}. Faça os que faltam no módulo 5 e volte.
          </p>
        )}
        {TIPOS_DE_DESENHO.map(t => {
          const entregue = !!entregas[t];
          const marcado = levados.includes(t);
          return (
            <div key={t} className="flex items-center justify-between gap-3 text-sm">
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" aria-label={`Levar: ${NOME_DO_DESENHO[t]}`} checked={marcado}
                  disabled={!entregue || (!marcado && cheio)} onChange={e => levar(t, e.target.checked)} />
                {NOME_DO_DESENHO[t]}
              </label>
              {!entregue && (
                <Link to={`/licao/${specialtyCode}/HM079.5/${LICAO_DO_DESENHO[t]}`} className="text-xs underline">
                  Ainda não entregue: abrir a lição
                </Link>
              )}
            </div>
          );
        })}
      </section>

      {ctx.levados.map(e => (
        <DesenhoNaBanca key={e.tipo} entrega={e} ctx={ctx} comentarios={comentarios.filter(k => k.desenho === e.tipo)} responder={responder} />
      ))}

      {ctx.levados.length > 0 && (
        <section className="card p-4 space-y-3" aria-label="O que você vai dizer ao instrutor">
          <h3 className="text-sm font-semibold">O que você vai dizer ao instrutor</h3>
          <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
            Para cada desenho: o que mudou, por causa de qual comentário, e o que ficou como estava, e por quê — em {PALAVRAS_DA_APRESENTACAO} palavras ou mais.
          </p>
          {ctx.levados.map(e => (
            <label key={e.tipo} className="block text-sm space-y-1">
              <span className="font-semibold">{NOME_DO_DESENHO[e.tipo]}</span>
              <CampoComOrtografia rotulo={`O que mudou: ${NOME_DO_DESENHO[e.tipo]}`} rows={3}
                value={ctx.apresentacao[e.tipo] ?? ''} onChange={v => apresentar(e.tipo, v)} />
            </label>
          ))}
        </section>
      )}
    </div>
  );
}

function DesenhoNaBanca({ entrega, ctx, comentarios, responder }: {
  entrega: Entrega; ctx: ContextoDaBanca; comentarios: Comentario[]; responder: PropsDoCaderno['responder'];
}) {
  const antes = useMemo(() => pranchaDaEntrega(entrega), [entrega]);
  const agora = olharAgora(ctx, entrega.tipo);
  return (
    <section className="card p-4 space-y-3" aria-label={NOME_DO_DESENHO[entrega.tipo]}>
      <h3 className="text-sm font-semibold">{NOME_DO_DESENHO[entrega.tipo]}</h3>
      {antes && agora.prancha ? (
        <div className="flex flex-wrap gap-4">
          <figure className="space-y-1">
            <DesenhoDaPrancha prancha={antes} escala={escalaDe(antes)} rotulo={`Antes: ${NOME_DO_DESENHO[entrega.tipo]}`} />
            <figcaption className="text-xs" style={{ color: 'var(--color-text-muted)' }}>Antes</figcaption>
          </figure>
          <figure className="space-y-1">
            <DesenhoDaPrancha prancha={agora.prancha} escala={escalaDe(agora.prancha)} rotulo={`Depois: ${NOME_DO_DESENHO[entrega.tipo]}`} />
            <figcaption className="text-xs" style={{ color: 'var(--color-text-muted)' }}>Agora</figcaption>
          </figure>
        </div>
      ) : 'medidas' in entrega && (
        <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
          Levado com {entrega.medidas.cores} cores e {entrega.medidas.caminhos} caminhos.
          {ctx.rostoAgora && ` Na última entrega: ${ctx.rostoAgora.cores} cores e ${ctx.rostoAgora.caminhos} caminhos.`}
          {' '}O rosto não fica guardado, e por isso a banca lê as medidas dele, e não o desenho.
        </p>
      )}
      {comentarios.map(k => <ComentarioDaBanca key={k.id} c={k} r={ctx.respostas[k.id]} agora={agora} responder={responder} />)}
    </section>
  );
}

function ComentarioDaBanca({ c, r, agora, responder }: {
  c: Comentario; r: Resposta | undefined; agora: ReturnType<typeof olharAgora>; responder: PropsDoCaderno['responder'];
}) {
  const sobre = `${NOME_DO_PROFISSIONAL[c.profissional]} sobre ${NOME_DO_DESENHO[c.desenho].toLowerCase()}`;
  return (
    <div className="rounded-lg p-3 space-y-2" style={{ background: 'var(--color-bg-hover)' }} data-comentario={c.id}>
      <p className="text-xs font-semibold">{NOME_DO_PROFISSIONAL[c.profissional]} — {QUEM_E[c.profissional]}</p>
      <p className="text-sm">“{c.texto}”</p>
      <div className="flex flex-wrap gap-2">
        <select className="input-field text-sm" aria-label={`Tipo: ${sobre}`} value={r?.classe ?? ''}
          onChange={e => responder(c.id, { classe: (e.target.value || undefined) as TipoDoComentario | undefined })}>
          <option value="">É problema, sugestão ou gosto?</option>
          {TIPOS_DE_COMENTARIO.map(t => <option key={t} value={t}>{NOME_DO_TIPO[t]}</option>)}
        </select>
        <select className="input-field text-sm" aria-label={`Decisão: ${sobre}`} value={r?.segue === undefined ? '' : r.segue ? 'sim' : 'nao'}
          onChange={e => responder(c.id, { segue: e.target.value === '' ? undefined : e.target.value === 'sim' })}>
          <option value="">O que você vai fazer?</option>
          <option value="sim">Vou seguir</option>
          <option value="nao">Não vou seguir</option>
        </select>
      </div>
      <CampoComOrtografia rotulo={`Por quê: ${sobre}`} rows={2} value={r?.motivo ?? ''}
        placeholder={`Por quê? (${PALAVRAS_DO_MOTIVO} palavras ou mais)`} onChange={v => responder(c.id, { motivo: v })} />
      {r?.segue && c.atendido && (
        <p className="text-xs" style={{ color: c.atendido(agora) ? 'var(--color-success)' : 'var(--color-text-muted)' }}>
          {c.atendido(agora) ? 'A mudança já aparece no desenho.' : 'A mudança ainda não aparece no desenho.'}
          {c.ondeMudar && !c.atendido(agora) && ` ${c.ondeMudar}`}
        </p>
      )}
    </div>
  );
}
