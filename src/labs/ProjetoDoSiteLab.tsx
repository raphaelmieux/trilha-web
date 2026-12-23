import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, FileText, PencilLine, Plus, RotateCcw, X } from 'lucide-react';
import LaboratorioEmTelaCheia from '../components/LaboratorioEmTelaCheia';
import CampoComOrtografia from '../components/ui/CampoComOrtografia';
import {
  CONTEXTO_INICIAL, METAS_DO_PROJETO_DO_SITE, MINIMOS, ONDE_O_REGISTRO, palavras,
  type ContextoDoProjetoDoSite, type PaginaDoMapa, type ProjetoDoSite,
} from './projetoDoSite';
import { lerRascunho, descartarRascunho } from '../lib/rascunho';
import { useRascunhoLocal } from '../hooks/useRascunhoLocal';
import {
  upsertRequirementProgress, getRequirementId, getSpecialtyId,
  ensureEnrollment, updateEnrollmentActivity, logActivity, registrarConclusaoDeLicao,
} from '../lib/progress';
import type { PropsDeLaboratorio } from './tipos';

/*
 * AP064 requisito 7 — o projeto escrito do site do clube.
 *
 * É tela da plataforma, e não um programa imitado: o projeto tem partes que
 * se conferem — o mapa que alcança toda página, o cronograma em ordem, o
 * domínio no nome do clube —, e um editor de texto não tem onde guardar o
 * mapa como mapa. O caderno tem um lugar para cada parte, e "Ver o
 * documento" monta a folha que a diretoria vai ler, na ordem: capa, as partes
 * do meio e a conclusão.
 *
 * Nada aqui julga, pela regra dos cadernos: a tela conta palavras e mostra o
 * que se pediu, e quem diz se está feito é a lista de tarefas.
 */

/* O id sai fora do atualizador de estado: o React pode rodá-lo duas vezes, e o sorteio daria dois ids. */
const sorteioDeId = () => Math.random().toString(36).slice(2, 9);

function Contagem({ valor, minimo }: { valor: string; minimo: number }) {
  const n = palavras(valor).length;
  return <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{n} {n === 1 ? 'palavra' : 'palavras'} · mínimo {minimo}</span>;
}

function Parte({ titulo, ajuda, children }: { titulo: string; ajuda: string; children: React.ReactNode }) {
  return (
    <section className="card p-4 flex flex-col gap-2">
      <h2 className="text-lg font-bold">{titulo}</h2>
      <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>{ajuda}</p>
      {children}
    </section>
  );
}

const CAMPO = 'w-full rounded px-2 py-1.5 text-sm';
const ESTILO_DO_CAMPO = { background: 'var(--color-bg-input, rgba(255,255,255,.06))', border: '1px solid var(--color-border)', color: 'var(--color-text)' };

export default function ProjetoDoSiteLab({ specialtyCode, lessonCode, lessonTitle, requirementCodes, userId }: PropsDeLaboratorio) {
  const navigate = useNavigate();
  const chave = `${specialtyCode}-${lessonCode}`;
  const [ctx, setCtx] = useState<ContextoDoProjetoDoSite>(() => {
    const g = lerRascunho<ContextoDoProjetoDoSite>(userId, chave)?.conteudo;
    return g && typeof g === 'object' && g.projeto ? g : CONTEXTO_INICIAL;
  });
  const [documento, setDocumento] = useState(false);
  const [entregue, setEntregue] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [aviso, setAviso] = useState('');
  const [novoGrupo, setNovoGrupo] = useState('');
  useRascunhoLocal(userId, chave, ctx, !entregue);
  /* Abrir o documento é abrir outra folha, e ela começa na capa: a rolagem do
     caderno deixaria a diretoria lendo do meio do cronograma. */
  const rolagem = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { if (rolagem.current) rolagem.current.scrollTop = 0; }, [documento]);

  const p = ctx.projeto;
  const editar = (f: (x: ProjetoDoSite) => ProjetoDoSite) => setCtx(c => ({ ...c, projeto: f(c.projeto) }));
  const editarPagina = (id: string, f: (x: PaginaDoMapa) => PaginaDoMapa) =>
    editar(x => ({ ...x, paginas: x.paginas.map(pg => (pg.id === id ? f(pg) : pg)) }));

  const tarefas = useMemo(() => METAS_DO_PROJETO_DO_SITE.map(m => {
    const feita = m.feita(ctx);
    return { id: m.id, titulo: m.titulo, passos: m.passos, feita, detalhe: feita ? undefined : m.motivo(ctx) };
  }), [ctx]);
  const faltam = tarefas.filter(t => !t.feita).length;

  const abrirDocumento = () => { setDocumento(true); setCtx(c => ({ ...c, revisado: c.projeto })); };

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
        attempts: 1, correct_count: METAS_DO_PROJETO_DO_SITE.length, total_questions: METAS_DO_PROJETO_DO_SITE.length,
      }, specialtyCode);
      gravados++;
    }
    if (gravados < requirementCodes.length) {
      setSalvando(false);
      setAviso('Não deu para guardar o seu progresso agora. Confira a conexão e tente de novo: o projeto continua aqui.');
      return;
    }
    await logActivity(userId, 'site_lab_completed', { specialtyCode, lessonCode });
    descartarRascunho(userId, chave);
    setSalvando(false);
    setEntregue(true);
  };

  if (entregue) {
    return (
      <div className="card p-8 text-center">
        <CheckCircle2 className="w-16 h-16 mx-auto mb-4" style={{ color: 'var(--color-success)' }} />
        <h1 className="text-2xl font-bold mb-2">{lessonTitle} — vencido!</h1>
        <p className="mb-6" style={{ color: 'var(--color-text-muted)' }}>O projeto do site está pronto para a diretoria ler.</p>
        <button onClick={() => navigate(`/especialidade/${specialtyCode}`)} className="btn-primary">Voltar para a trilha</button>
      </div>
    );
  }

  const acoes = (
    <div className="flex flex-col gap-2">
      <button onClick={documento ? () => setDocumento(false) : abrirDocumento} className="btn-secondary w-full inline-flex items-center justify-center gap-1.5">
        {documento ? <><PencilLine className="w-4 h-4" /> Voltar a escrever</> : <><FileText className="w-4 h-4" /> Ver o documento</>}
      </button>
      <button onClick={() => { void registrar(); }} disabled={faltam > 0 || salvando} className="btn-primary w-full disabled:opacity-50">
        {salvando ? 'Salvando…' : faltam === 0 ? 'Entregar o projeto' : `Faltam ${faltam}`}
      </button>
      <button onClick={() => { setCtx(CONTEXTO_INICIAL); setDocumento(false); }} className="btn-ghost w-full text-sm inline-flex items-center justify-center gap-1.5">
        <RotateCcw className="w-3.5 h-3.5" /> Recomeçar do zero
      </button>
    </div>
  );

  return (
    <LaboratorioEmTelaCheia trilha={specialtyCode} voltarPara={`/especialidade/${specialtyCode}`} titulo={lessonTitle}
      programa="projeto-do-site" imitaPrograma={false} tarefas={tarefas} aviso={aviso} acoes={acoes}>
      <div ref={rolagem} className="h-full overflow-auto">
        {/* O pé folgado deixa o fim da folha rolar para cima da cápsula de volta. */}
        <div className="max-w-3xl mx-auto p-4 pb-24 flex flex-col gap-4">
          {documento ? <Documento projeto={p} /> : (
            <>
              <header>
                <h1 className="text-2xl font-bold">O projeto do site do clube</h1>
                <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                  Cada parte vira uma seção do documento. Escreva, e depois clique em Ver o documento para ler como a diretoria vai ler.
                </p>
              </header>

              <Parte titulo="Capa" ajuda="De quem é o papel: o nome do projeto, o clube, quem escreveu, a cidade e a data.">
                {([['titulo', 'Nome do projeto'], ['clube', 'Clube'], ['autor', 'Quem escreveu'], ['cidade', 'Cidade']] as const).map(([k, rotulo]) => (
                  <label key={k} className="flex flex-col gap-1 text-sm">
                    <span className="font-semibold">{rotulo}</span>
                    <input className={CAMPO} style={ESTILO_DO_CAMPO} value={p.capa[k]} aria-label={rotulo}
                      onChange={e => { const v = e.target.value; editar(x => ({ ...x, capa: { ...x.capa, [k]: v } })); }} />
                  </label>
                ))}
                <label className="flex flex-col gap-1 text-sm">
                  <span className="font-semibold">Data</span>
                  <input type="date" className={CAMPO} style={ESTILO_DO_CAMPO} value={p.capa.data} aria-label="Data"
                    onChange={e => { const v = e.target.value; editar(x => ({ ...x, capa: { ...x.capa, data: v } })); }} />
                </label>
              </Parte>

              <Parte titulo="Justificativa" ajuda="Por que fazer o site: um problema de verdade do clube.">
                <CampoComOrtografia rotulo="Justificativa" value={p.justificativa} rows={5}
                  onChange={v => editar(x => ({ ...x, justificativa: v }))} />
                <Contagem valor={p.justificativa} minimo={MINIMOS.justificativa} />
              </Parte>

              <Parte titulo="Objetivo" ajuda="O que o site vai conseguir, numa frase que dê para conferir depois.">
                <CampoComOrtografia rotulo="Objetivo" value={p.objetivo} rows={2}
                  onChange={v => editar(x => ({ ...x, objetivo: v }))} />
                <Contagem valor={p.objetivo} minimo={MINIMOS.objetivo} />
              </Parte>

              <Parte titulo="Público" ajuda="Quem vai usar o site. Cada grupo procura uma coisa.">
                <ul className="flex flex-wrap gap-2">
                  {p.publico.map((g, i) => (
                    <li key={`${g}-${i}`} className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm" style={{ background: 'var(--color-bg-hover)' }}>
                      {g}
                      <button aria-label={`Tirar ${g}`} onClick={() => editar(x => ({ ...x, publico: x.publico.filter((_, j) => j !== i) }))}>
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
                <form className="flex gap-2" onSubmit={e => {
                  e.preventDefault();
                  const g = novoGrupo.trim();
                  if (g) { editar(x => ({ ...x, publico: [...x.publico, g] })); setNovoGrupo(''); }
                }}>
                  <input className={CAMPO} style={ESTILO_DO_CAMPO} value={novoGrupo} onChange={e => setNovoGrupo(e.target.value)}
                    placeholder="As famílias dos desbravadores" aria-label="Novo grupo do público" />
                  <button className="btn-secondary inline-flex items-center gap-1"><Plus className="w-4 h-4" /> Acrescentar</button>
                </form>
              </Parte>

              <Parte titulo="Mapa do site e conteúdo" ajuda="As páginas, a que cada uma leva, o que vai nela e quem escreve. A primeira é o Início.">
                {p.paginas.map((pg, i) => (
                  <div key={pg.id} role="group" aria-label={`Página ${pg.nome || i + 1}`} className="rounded p-3 flex flex-col gap-2" style={{ border: '1px solid var(--color-border)' }}>
                    <div className="flex items-center gap-2">
                      <input className={CAMPO} style={ESTILO_DO_CAMPO} value={pg.nome} aria-label={`Nome da página ${i + 1}`} disabled={i === 0}
                        onChange={e => { const v = e.target.value; editarPagina(pg.id, x => ({ ...x, nome: v })); }} />
                      {i > 0 && (
                        <button aria-label={`Tirar a página ${pg.nome || i + 1}`} className="btn-ghost"
                          onClick={() => editar(x => ({ ...x, paginas: x.paginas.filter(o => o.id !== pg.id).map(o => ({ ...o, levaA: o.levaA.filter(d => d !== pg.id) })) }))}>
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    {p.paginas.length > 1 && (
                      <fieldset className="text-sm flex flex-wrap gap-x-4 gap-y-1">
                        <legend className="font-semibold mb-1">Leva a</legend>
                        {p.paginas.filter(o => o.id !== pg.id).map(o => (
                          <label key={o.id} className="inline-flex items-center gap-1">
                            <input type="checkbox" checked={pg.levaA.includes(o.id)}
                              onChange={e => { const marcado = e.target.checked; editarPagina(pg.id, x => ({ ...x, levaA: marcado ? [...x.levaA, o.id] : x.levaA.filter(d => d !== o.id) })); }} />
                            {o.nome || 'sem nome'}
                          </label>
                        ))}
                      </fieldset>
                    )}
                    <CampoComOrtografia rotulo={`O que vai na página ${pg.nome || i + 1}`} value={pg.conteudo} rows={2}
                      placeholder="O que vai nesta página" onChange={v => editarPagina(pg.id, x => ({ ...x, conteudo: v }))} />
                    <Contagem valor={pg.conteudo} minimo={MINIMOS.conteudo} />
                    <label className="flex flex-col gap-1 text-sm">
                      <span className="font-semibold">Quem escreve e atualiza</span>
                      <input className={CAMPO} style={ESTILO_DO_CAMPO} value={pg.quemEscreve} aria-label={`Quem escreve a página ${pg.nome || i + 1}`}
                        onChange={e => { const v = e.target.value; editarPagina(pg.id, x => ({ ...x, quemEscreve: v })); }} />
                    </label>
                  </div>
                ))}
                <button className="btn-secondary self-start inline-flex items-center gap-1"
                  onClick={() => { const id = sorteioDeId(); editar(x => ({ ...x, paginas: [...x.paginas, { id, nome: '', levaA: [], conteudo: '', quemEscreve: '' }] })); }}>
                  <Plus className="w-4 h-4" /> Acrescentar página
                </button>
              </Parte>

              <Parte titulo="Layout" ajuda="A cara do site: as cores do clube, o emblema, e a tela no celular e no computador.">
                <CampoComOrtografia rotulo="Layout" value={p.layout} rows={3} onChange={v => editar(x => ({ ...x, layout: v }))} />
                <Contagem valor={p.layout} minimo={MINIMOS.layout} />
              </Parte>

              <Parte titulo="Tecnologia" ajuda="Com que se faz: HTML, CSS e JavaScript, um servidor para o cadastro, ou um CMS.">
                <CampoComOrtografia rotulo="Tecnologia" value={p.tecnologia} rows={2} onChange={v => editar(x => ({ ...x, tecnologia: v }))} />
              </Parte>

              <Parte titulo="Domínio e hospedagem" ajuda="O endereço do site, onde os arquivos moram, e no nome de quem o domínio fica.">
                <label className="flex flex-col gap-1 text-sm">
                  <span className="font-semibold">Endereço</span>
                  <input className={CAMPO} style={ESTILO_DO_CAMPO} value={p.dominio.endereco} aria-label="Endereço do site" placeholder="clubepioneiros.org.br"
                    onChange={e => { const v = e.target.value; editar(x => ({ ...x, dominio: { ...x.dominio, endereco: v } })); }} />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  <span className="font-semibold">Hospedagem</span>
                  <input className={CAMPO} style={ESTILO_DO_CAMPO} value={p.dominio.hospedagem} aria-label="Hospedagem"
                    onChange={e => { const v = e.target.value; editar(x => ({ ...x, dominio: { ...x.dominio, hospedagem: v } })); }} />
                </label>
                <fieldset className="text-sm flex flex-col gap-1">
                  <legend className="font-semibold mb-1">O domínio fica registrado</legend>
                  {ONDE_O_REGISTRO.map(o => (
                    <label key={o.id} className="inline-flex items-center gap-2">
                      <input type="radio" name="registro" checked={p.dominio.registradoEm === o.id}
                        onChange={() => editar(x => ({ ...x, dominio: { ...x.dominio, registradoEm: o.id } }))} />
                      {o.rotulo}
                    </label>
                  ))}
                </fieldset>
              </Parte>

              <Parte titulo="Cronograma" ajuda="As etapas, com as datas, da primeira à publicação.">
                {p.cronograma.map((e, i) => (
                  <div key={e.id} className="flex gap-2 items-center">
                    <input className={CAMPO} style={ESTILO_DO_CAMPO} value={e.nome} aria-label={`Etapa ${i + 1}`} placeholder="Testar com algumas famílias"
                      onChange={ev => { const v = ev.target.value; editar(x => ({ ...x, cronograma: x.cronograma.map(o => (o.id === e.id ? { ...o, nome: v } : o)) })); }} />
                    <input type="date" className={CAMPO} style={{ ...ESTILO_DO_CAMPO, maxWidth: 170 }} value={e.data} aria-label={`Data da etapa ${i + 1}`}
                      onChange={ev => { const v = ev.target.value; editar(x => ({ ...x, cronograma: x.cronograma.map(o => (o.id === e.id ? { ...o, data: v } : o)) })); }} />
                    <button aria-label={`Tirar a etapa ${i + 1}`} className="btn-ghost"
                      onClick={() => editar(x => ({ ...x, cronograma: x.cronograma.filter(o => o.id !== e.id) }))}>
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                <button className="btn-secondary self-start inline-flex items-center gap-1"
                  onClick={() => { const id = sorteioDeId(); editar(x => ({ ...x, cronograma: [...x.cronograma, { id, nome: '', data: '' }] })); }}>
                  <Plus className="w-4 h-4" /> Acrescentar etapa
                </button>
              </Parte>

              <Parte titulo="Responsáveis" ajuda="Quem cuida do site depois que ele estiver no ar.">
                <CampoComOrtografia rotulo="Quem cuida do site" value={p.manutencao} rows={2} onChange={v => editar(x => ({ ...x, manutencao: v }))} />
              </Parte>

              <Parte titulo="Conclusão" ajuda="O que se espera do site pronto, e o próximo passo: quem aprova e quando começa.">
                <CampoComOrtografia rotulo="Conclusão" value={p.conclusao} rows={4} onChange={v => editar(x => ({ ...x, conclusao: v }))} />
                <Contagem valor={p.conclusao} minimo={MINIMOS.conclusao} />
              </Parte>
            </>
          )}
        </div>
      </div>
    </LaboratorioEmTelaCheia>
  );
}

/* ── O documento ─────────────────────────────────────────────────────────── */

const dataPorExtenso = (d: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  const [a, m, dia] = d.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, dia)).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
};

/**
 * A folha que a diretoria lê: a capa numa página, as partes do meio e a
 * conclusão. É papel, então diz a própria cor — o texto da plataforma é quase
 * branco e sumiria no branco da folha.
 */
function Documento({ projeto: p }: { projeto: ProjetoDoSite }) {
  const nomeDe = (id: string) => p.paginas.find(x => x.id === id)?.nome || 'sem nome';
  const secao = (titulo: string, corpo: React.ReactNode) => (
    <section style={{ marginTop: 20 }}>
      <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 6, color: '#1B4D3E' }}>{titulo}</h3>
      {corpo}
    </section>
  );
  const texto = (t: string) => <p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.55 }}>{t || '—'}</p>;
  return (
    <article aria-label="O projeto como documento" style={{ background: '#FFFFFF', color: '#1F2A24', padding: '40px 44px', borderRadius: 6, boxShadow: '0 6px 24px rgba(0,0,0,.35)', fontFamily: 'Georgia, serif' }}>
      <div style={{ textAlign: 'center', borderBottom: '2px solid #1B4D3E', paddingBottom: 28, marginBottom: 12 }}>
        <p style={{ letterSpacing: '.08em', textTransform: 'uppercase', fontSize: 12, color: '#5B6670' }}>{p.capa.clube || 'Clube'}</p>
        <h2 style={{ fontSize: 28, fontWeight: 700, margin: '12px 0', color: '#1F2A24' }}>{p.capa.titulo || 'Projeto sem nome'}</h2>
        <p>{p.capa.autor || '—'}</p>
        <p style={{ color: '#5B6670' }}>{[p.capa.cidade, dataPorExtenso(p.capa.data)].filter(Boolean).join(', ')}</p>
      </div>
      {secao('Justificativa', texto(p.justificativa))}
      {secao('Objetivo', texto(p.objetivo))}
      {secao('Público', <p>{p.publico.join('; ') || '—'}</p>)}
      {secao('Mapa do site e conteúdo', (
        <ul style={{ paddingLeft: 18, listStyle: 'disc' }}>
          {p.paginas.map(pg => (
            <li key={pg.id} style={{ marginBottom: 8 }}>
              <strong>{pg.nome || 'sem nome'}</strong>
              {pg.levaA.length > 0 && <> — leva a {pg.levaA.map(nomeDe).join(', ')}</>}
              <br />{pg.conteudo || '—'}
              <br /><em>Quem escreve: {pg.quemEscreve || '—'}</em>
            </li>
          ))}
        </ul>
      ))}
      {secao('Layout', texto(p.layout))}
      {secao('Tecnologia', texto(p.tecnologia))}
      {secao('Domínio e hospedagem', (
        <dl style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '2px 12px' }}>
          <dt style={{ fontWeight: 700 }}>Endereço</dt><dd>{p.dominio.endereco || '—'}</dd>
          <dt style={{ fontWeight: 700 }}>Hospedagem</dt><dd>{p.dominio.hospedagem || '—'}</dd>
          <dt style={{ fontWeight: 700 }}>Registro</dt><dd>{ONDE_O_REGISTRO.find(o => o.id === p.dominio.registradoEm)?.rotulo || '—'}</dd>
        </dl>
      ))}
      {secao('Cronograma', (
        <table style={{ borderCollapse: 'collapse', width: '100%' }}>
          <tbody>
            {p.cronograma.map(e => (
              <tr key={e.id} style={{ borderBottom: '1px solid #D8DDD9' }}>
                <td style={{ padding: '4px 16px 4px 0', whiteSpace: 'nowrap', width: '1%', fontVariantNumeric: 'tabular-nums' }}>{dataPorExtenso(e.data)}</td>
                <td style={{ padding: '4px 0' }}>{e.nome}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ))}
      {secao('Responsáveis', texto(p.manutencao))}
      {secao('Conclusão', texto(p.conclusao))}
    </article>
  );
}
