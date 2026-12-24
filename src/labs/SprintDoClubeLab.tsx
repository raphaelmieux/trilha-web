import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp, ArrowDown, ChevronLeft, ChevronRight, KanbanSquare, RotateCcw, FileCheck2, StickyNote, Play, SkipForward, Flag } from 'lucide-react';
import LaboratorioEmTelaCheia from '../components/LaboratorioEmTelaCheia';
import {
  BILHETE_DA_PO, CAPACIDADE, DESTINOS, DIAS_DA_SPRINT, EQUIPE, MELHORIAS, METAS_DA_SPRINT, METAS_POSSIVEIS,
  PEDIDO_DA_REVIEW, QUEM_TIRA_O_OBSTACULO, SAIDAS_DA_REVIEW, SPRINT_INICIAL,
  dailyDoDia, diarioDaSprint, emFeito, historia, planningFechada, pontosDe,
  type Coluna, type Destino, type Sprint,
} from './sprintDoClube';
import {
  upsertRequirementProgress, getRequirementId, getSpecialtyId,
  ensureEnrollment, updateEnrollmentActivity, logActivity, registrarConclusaoDeLicao,
} from '../lib/progress';
import type { PropsDeLaboratorio as Props } from './tipos';

/*
 * AP049 requisito 7 — a sprint do sistema de empréstimo, num quadro ágil.
 *
 * Não imita marca nenhuma. O arranjo — o backlog numa aba, a planning noutra,
 * o quadro com as três colunas e as cerimônias do fim — é o que as
 * ferramentas de Scrum têm em comum, e cada aba é um evento ou um artefato que
 * a teoria nomeia, na ordem em que acontecem.
 *
 * A sprint só começa com a planning fechada, e depois de começar o Sprint
 * Backlog não muda: no Scrum o que entra na sprint se decide na planning, e
 * deixar mexer depois ensinaria que a meta é uma sugestão.
 *
 * O modelo, as metas e as falas da daily moram em `sprintDoClube.ts`.
 */

type Aba = 'backlog' | 'planning' | 'quadro' | 'review' | 'retro';
const ABAS: { id: Aba; nome: string }[] = [
  { id: 'backlog', nome: 'Backlog' },
  { id: 'planning', nome: 'Planning' },
  { id: 'quadro', nome: 'Quadro' },
  { id: 'review', nome: 'Review' },
  { id: 'retro', nome: 'Retrospectiva' },
];
const COLUNAS: { id: Coluna; nome: string }[] = [
  { id: 'a-fazer', nome: 'A fazer' },
  { id: 'fazendo', nome: 'Fazendo' },
  { id: 'feito', nome: 'Feito' },
];

export default function SprintDoClubeLab({ specialtyCode, lessonCode, lessonTitle, requirementCodes, userId }: Props) {
  const [s, setS] = useState<Sprint>(SPRINT_INICIAL);
  const [aba, setAba] = useState<Aba>('backlog');
  const [aviso, setAviso] = useState('');
  const [pronto, setPronto] = useState(false);
  const [erro, setErro] = useState('');
  const [gravando, setGravando] = useState(false);

  const tarefas = METAS_DA_SPRINT.map(m => ({
    id: m.id, titulo: m.titulo, detalhe: m.detalhe, onde: m.onde, passos: m.passos,
    feita: m.feita(s), andamento: m.andamento?.(s), dicas: m.dicas?.(s),
  }));
  const tudoFeito = tarefas.every(t => t.feita);
  const comecou = s.dia > 0;
  const acabou = s.dia >= DIAS_DA_SPRINT;

  /* ── Backlog e planning ─────────────────────────────────────────────── */

  const mover = (id: string, passo: -1 | 1) => {
    if (comecou) { setAviso('A sprint já começou: a ordem do backlog vale para a próxima planning.'); return; }
    setS(x => {
      const i = x.backlog.indexOf(id);
      const j = i + passo;
      if (j < 0 || j >= x.backlog.length) return x;
      const b = [...x.backlog];
      [b[i], b[j]] = [b[j], b[i]];
      return { ...x, backlog: b };
    });
  };

  const alternarNaSprint = (id: string) => {
    if (comecou) { setAviso('A sprint já começou: o Sprint Backlog foi decidido na planning.'); return; }
    setS(x => ({
      ...x,
      sprintBacklog: x.sprintBacklog.includes(id)
        ? x.sprintBacklog.filter(y => y !== id)
        : x.backlog.filter(y => y === id || x.sprintBacklog.includes(y)),
    }));
  };

  const comecar = () => {
    if (!planningFechada(s)) {
      setAviso('A planning ainda não fechou: o backlog em ordem, a meta e o que cabe na sprint. Veja as tarefas.');
      return;
    }
    setS(x => ({ ...x, dia: 1, quadro: Object.fromEntries(x.sprintBacklog.map(id => [id, 'a-fazer' as Coluna])) }));
    setAba('quadro');
    setAviso('A sprint começou. Leia a daily e mova os cartões conforme a equipe conta.');
  };

  /* ── Quadro ─────────────────────────────────────────────────────────── */

  const moverCartao = (id: string, passo: -1 | 1) => setS(x => {
    const ordem: Coluna[] = ['a-fazer', 'fazendo', 'feito'];
    const i = ordem.indexOf(x.quadro[id] ?? 'a-fazer');
    const j = Math.max(0, Math.min(ordem.length - 1, i + passo));
    return { ...x, quadro: { ...x.quadro, [id]: ordem[j] } };
  });

  const proximoDia = () => {
    if (s.dia === 2 && s.obstaculo === null) { setAviso('O Davi está parado. Escolha quem tira o obstáculo antes de passar o dia.'); return; }
    if (acabou) return;
    setS(x => ({ ...x, dia: x.dia + 1 }));
    setAviso('');
  };

  /* ── Entrega ────────────────────────────────────────────────────────── */

  const recomecar = () => { setS(SPRINT_INICIAL); setAba('backlog'); setAviso(''); };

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
          attempts: 1, correct_count: METAS_DA_SPRINT.length, total_questions: METAS_DA_SPRINT.length,
        }, specialtyCode);
        gravados++;
      }
      if (gravados < requirementCodes.length) {
        setErro('Você fez a sprint, mas o progresso não pôde ser guardado agora. Avise a liderança do clube.');
        return;
      }
      /* O evento do laboratório de agenda da AP044, com a lição: é por ela que
         a insígnia acha este laboratório, e o diário vai junto para o estudo de
         caso ler. O evento já conta na ofensiva e no XP. */
      await logActivity(userId, 'agenda_concluida', {
        specialtyCode, lessonCode, metas: METAS_DA_SPRINT.length, diario: diarioDaSprint(s),
      });
      setPronto(true);
    } catch {
      setErro('Você fez a sprint, mas o progresso não pôde ser guardado agora. Tente de novo em instantes.');
    } finally {
      setGravando(false);
    }
  };

  if (pronto) {
    return (
      <div className="card p-6 text-center">
        <FileCheck2 className="w-16 h-16 mx-auto mb-3" style={{ color: 'var(--color-success)' }} />
        <h2 className="text-xl font-bold mb-2">Sprint encerrada!</h2>
        <p style={{ color: 'var(--color-text-muted)' }}>
          O diário da sprint ficou guardado: é dele que você escreve o estudo de caso, na próxima lição.
        </p>
        <ul className="text-left text-sm mt-4 space-y-1 list-disc pl-5" style={{ color: 'var(--color-text-muted)' }}>
          {diarioDaSprint(s).map((f, i) => <li key={i}>{f}</li>)}
        </ul>
        <Link to={`/especialidade/${specialtyCode}`} className="btn-primary mt-4 inline-flex">
          Voltar para a Trilha
        </Link>
      </div>
    );
  }

  const acoes = (
    <div className="flex flex-col gap-2">
      {tudoFeito && (
        <>
          {erro && <p style={{ fontSize: 11.5, color: 'var(--color-error)' }}>{erro}</p>}
          <button onClick={registrar} disabled={gravando} className="btn-primary text-sm w-full justify-center">
            {gravando ? 'Guardando…' : 'Guardar o diário da sprint'}
          </button>
        </>
      )}
      <button onClick={recomecar} className="btn-secondary text-xs py-2 w-full justify-center inline-flex items-center gap-1">
        <RotateCcw className="w-3 h-3" /> Recomeçar a sprint
      </button>
    </div>
  );

  const bloqueada = (a: Aba) => (a === 'review' || a === 'retro') && !acabou;
  const daily = dailyDoDia(s.dia, s.obstaculo);

  return (
    <LaboratorioEmTelaCheia
      trilha={specialtyCode}
      voltarPara={`/especialidade/${specialtyCode}`}
      titulo={lessonTitle}
      programa="quadro-agil"
      tarefas={tarefas}
      aviso={aviso}
      acoes={acoes}
    >
      <style>{CSS_DO_QUADRO}</style>
      <div className="qa-janela">
        <div className="qa-titulo">
          <KanbanSquare className="w-4 h-4" aria-hidden />
          <span>Sistema de empréstimo do almoxarifado — Quadro ágil</span>
          <span className="qa-dia">{comecou ? `Sprint 1 · dia ${s.dia} de ${DIAS_DA_SPRINT}` : 'Sprint 1 · não começou'}</span>
        </div>
        <div className="qa-abas" role="tablist" aria-label="Partes da sprint">
          {ABAS.map(a => (
            <button key={a.id} type="button" role="tab" className="qa-aba" aria-selected={aba === a.id}
              aria-disabled={bloqueada(a.id)}
              onClick={() => {
                if (bloqueada(a.id)) { setAviso(`A ${a.nome.toLowerCase()} acontece no fim da sprint, depois do dia ${DIAS_DA_SPRINT}.`); return; }
                setAba(a.id);
              }}>
              {a.nome}
            </button>
          ))}
        </div>

        <div className="qa-corpo">
          {aba === 'backlog' && (
            <section aria-label="Product Backlog" className="qa-coluna-unica">
              <div className="qa-bilhete">
                <p className="qa-bilhete-topo"><StickyNote className="w-4 h-4" aria-hidden /> Bilhete de {EQUIPE.productOwner}, a Product Owner</p>
                <ul>{BILHETE_DA_PO.map(f => <li key={f}>{f}</li>)}</ul>
              </div>
              <h2 className="qa-h">Product Backlog</h2>
              <ol className="qa-lista">
                {s.backlog.map((id, i) => {
                  const h = historia(id);
                  return (
                    <li key={id} className="qa-historia">
                      <div className="qa-historia-texto">
                        <p>{h.texto}</p>
                        <p className="qa-meta-da-historia">
                          {h.pontos} pontos{h.dependeDe.length ? ` · depende de: ${h.dependeDe.map(d => historia(d).curto).join(', ')}` : ''}
                        </p>
                      </div>
                      <div className="qa-setas">
                        <button type="button" className="qa-bt" aria-label={`Subir "${h.curto}"`} disabled={i === 0 || comecou} onClick={() => mover(id, -1)}>
                          <ArrowUp className="w-4 h-4" aria-hidden />
                        </button>
                        <button type="button" className="qa-bt" aria-label={`Descer "${h.curto}"`} disabled={i === s.backlog.length - 1 || comecou} onClick={() => mover(id, 1)}>
                          <ArrowDown className="w-4 h-4" aria-hidden />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}

          {aba === 'planning' && (
            <section aria-label="Planning" className="qa-coluna-unica">
              <p className="qa-capacidade">
                A equipe — {EQUIPE.desenvolvedores.join(', ')} — disse que faz <strong>{CAPACIDADE} pontos</strong> nesta sprint de duas semanas.
              </p>
              <fieldset className="qa-grupo" disabled={comecou}>
                <legend>Meta da sprint</legend>
                {METAS_POSSIVEIS.map(m => (
                  <label key={m.id}>
                    <input type="radio" name="meta" checked={s.meta === m.id} onChange={() => setS(x => ({ ...x, meta: m.id }))} /> {m.texto}
                  </label>
                ))}
              </fieldset>
              <fieldset className="qa-grupo" disabled={comecou}>
                <legend>Sprint Backlog — marque o que entra</legend>
                {s.backlog.map(id => {
                  const h = historia(id);
                  return (
                    <label key={id}>
                      <input type="checkbox" checked={s.sprintBacklog.includes(id)} onChange={() => alternarNaSprint(id)} />
                      {' '}{h.curto} <span className="qa-pontos">{h.pontos} pts</span>
                    </label>
                  );
                })}
                <p className={pontosDe(s.sprintBacklog) > CAPACIDADE ? 'qa-soma qa-soma-passou' : 'qa-soma'}>
                  {pontosDe(s.sprintBacklog)} de {CAPACIDADE} pontos
                </p>
              </fieldset>
              {!comecou && (
                <button type="button" className="qa-bt qa-bt-principal" onClick={comecar}>
                  <Play className="w-4 h-4" aria-hidden /> Começar a sprint
                </button>
              )}
            </section>
          )}

          {aba === 'quadro' && (
            <section aria-label="Quadro da sprint" className="qa-quadro">
              {!comecou && <p className="qa-vazio">O quadro se monta quando a sprint começa, na aba Planning.</p>}
              {comecou && (
                <>
                  <div className="qa-daily" aria-live="polite">
                    <p className="qa-h">Daily do dia {s.dia}</p>
                    <ul>{daily.map((d, i) => <li key={i}><strong>{d.quem}:</strong> {d.fala}</li>)}</ul>
                    {s.dia >= 2 && (
                      <fieldset className="qa-grupo">
                        <legend>O Davi está parado. Quem tira o obstáculo do caminho?</legend>
                        {QUEM_TIRA_O_OBSTACULO.map(o => (
                          <label key={o.id}>
                            <input type="radio" name="obstaculo" checked={s.obstaculo === o.id} onChange={() => setS(x => ({ ...x, obstaculo: o.id }))} /> {o.texto}
                          </label>
                        ))}
                      </fieldset>
                    )}
                    <div className="qa-daily-botoes">
                      {!acabou && (
                        <button type="button" className="qa-bt qa-bt-principal" onClick={proximoDia}>
                          <SkipForward className="w-4 h-4" aria-hidden /> Passar para o dia {s.dia + 1}
                        </button>
                      )}
                      {acabou && (
                        <button type="button" className="qa-bt qa-bt-principal" onClick={() => { setAba('review'); setAviso('A sprint acabou. Na review, a Product Owner vê o que ficou pronto.'); }}>
                          <Flag className="w-4 h-4" aria-hidden /> Encerrar a sprint e abrir a review
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="qa-colunas">
                    {COLUNAS.map((c, ci) => (
                      <div key={c.id} className="qa-col" aria-label={c.nome} role="group">
                        <p className="qa-col-nome">{c.nome}</p>
                        {s.sprintBacklog.filter(id => (s.quadro[id] ?? 'a-fazer') === c.id).map(id => {
                          const h = historia(id);
                          return (
                            <div key={id} className="qa-cartao">
                              <p>{h.curto}</p>
                              <p className="qa-pontos">{h.pontos} pts</p>
                              <div className="qa-setas">
                                <button type="button" className="qa-bt" aria-label={`Voltar "${h.curto}" uma coluna`} disabled={ci === 0} onClick={() => moverCartao(id, -1)}>
                                  <ChevronLeft className="w-4 h-4" aria-hidden />
                                </button>
                                <button type="button" className="qa-bt" aria-label={`Avançar "${h.curto}" uma coluna`} disabled={ci === COLUNAS.length - 1} onClick={() => moverCartao(id, 1)}>
                                  <ChevronRight className="w-4 h-4" aria-hidden />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>
          )}

          {aba === 'review' && (
            <section aria-label="Review" className="qa-coluna-unica">
              <h2 className="qa-h">O incremento</h2>
              <ul className="qa-incremento">
                {emFeito(s).map(id => <li key={id}>{historia(id).curto}</li>)}
                {!emFeito(s).length && <li>Nada em Feito.</li>}
              </ul>
              <div className="qa-bilhete">
                <p className="qa-bilhete-topo"><StickyNote className="w-4 h-4" aria-hidden /> {EQUIPE.productOwner}, a Product Owner</p>
                <p>{PEDIDO_DA_REVIEW}</p>
              </div>
              <fieldset className="qa-grupo">
                <legend>O que sobrou da sprint: para onde vai cada um?</legend>
                {SAIDAS_DA_REVIEW.map(x => (
                  <label key={x.id} className="qa-saida">
                    <span>{x.texto}</span>
                    <select value={s.review[x.id] ?? ''} onChange={e => setS(y => ({ ...y, review: { ...y.review, [x.id]: (e.target.value || null) as Destino | null } }))}>
                      <option value="">— escolha —</option>
                      {DESTINOS.map(d => <option key={d.id} value={d.id}>{d.texto}</option>)}
                    </select>
                  </label>
                ))}
              </fieldset>
            </section>
          )}

          {aba === 'retro' && (
            <section aria-label="Retrospectiva" className="qa-coluna-unica">
              <h2 className="qa-h">Retrospectiva</h2>
              <p>Como a equipe pode trabalhar melhor na próxima sprint?</p>
              <fieldset className="qa-grupo">
                <legend>Marque as mudanças que a equipe vai fazer</legend>
                {MELHORIAS.map(m => (
                  <label key={m.id}>
                    <input type="checkbox" checked={s.melhorias.includes(m.id)}
                      onChange={() => setS(x => ({ ...x, melhorias: x.melhorias.includes(m.id) ? x.melhorias.filter(y => y !== m.id) : [...x.melhorias, m.id] }))} />
                    {' '}{m.texto}
                  </label>
                ))}
              </fieldset>
            </section>
          )}
        </div>
      </div>
    </LaboratorioEmTelaCheia>
  );
}

/*
  A folha do quadro. Superfície clara dentro da moldura diz a própria cor em
  tudo, porque a plataforma pinta títulos de quase branco.
*/
const CSS_DO_QUADRO = `
.qa-janela {
  background: #F4F5F7; color: #172B4D; flex: 1; min-height: 0;
  display: flex; flex-direction: column;
  font-family: system-ui, 'Segoe UI', Roboto, sans-serif; font-size: 13.5px;
}
.qa-titulo {
  display: flex; align-items: center; gap: 8px; padding: 6px 12px;
  background: #172B4D; color: #FFFFFF; font-size: 12.5px; flex-wrap: wrap;
}
.qa-dia { margin-left: auto; opacity: .9; }
.qa-abas { display: flex; gap: 2px; padding: 0 8px; background: #FFFFFF; border-bottom: 1px solid #DFE1E6; overflow-x: auto; }
.qa-aba {
  background: none; border: none; border-bottom: 2px solid transparent; padding: 9px 12px;
  color: #42526E; cursor: pointer; white-space: nowrap;
}
.qa-aba[aria-selected="true"] { border-bottom-color: #0052CC; color: #0747A6; font-weight: 600; }
.qa-aba[aria-disabled="true"] { color: #6B778C; }
.qa-corpo { flex: 1; min-height: 0; overflow-y: auto; padding: 16px; }
.qa-coluna-unica { max-width: 760px; margin: 0 auto; display: flex; flex-direction: column; gap: 12px; }
.qa-h { font-size: 15px; font-weight: 700; color: #172B4D; }
.qa-bilhete { background: #FFFAE6; border: 1px solid #FFE380; border-radius: 6px; padding: 10px 12px; color: #172B4D; }
.qa-bilhete-topo { display: flex; align-items: center; gap: 6px; font-weight: 700; margin-bottom: 4px; }
.qa-bilhete ul { list-style: disc; padding-left: 18px; display: flex; flex-direction: column; gap: 2px; }
.qa-lista { display: flex; flex-direction: column; gap: 6px; }
.qa-historia {
  display: flex; gap: 8px; align-items: center; background: #FFFFFF; border: 1px solid #DFE1E6;
  border-radius: 6px; padding: 8px 10px; color: #172B4D;
}
.qa-historia-texto { flex: 1; min-width: 0; }
.qa-meta-da-historia { font-size: 12px; color: #42526E; margin-top: 2px; }
.qa-setas { display: flex; gap: 4px; }
.qa-bt {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 5px 8px;
  background: #FFFFFF; color: #172B4D; border: 1px solid #C1C7D0; border-radius: 4px; cursor: pointer;
}
.qa-bt:hover { background: #F4F5F7; }
.qa-bt:disabled { color: #A5ADBA; border-color: #EBECF0; cursor: default; background: #FFFFFF; }
.qa-bt-principal { background: #0052CC; border-color: #0052CC; color: #FFFFFF; padding: 7px 12px; align-self: flex-start; }
.qa-bt-principal:hover { background: #0747A6; }
.qa-capacidade { background: #FFFFFF; border: 1px solid #DFE1E6; border-radius: 6px; padding: 10px 12px; color: #172B4D; }
.qa-grupo { background: #FFFFFF; border: 1px solid #DFE1E6; border-radius: 6px; padding: 8px 12px 10px; display: flex; flex-direction: column; gap: 6px; color: #172B4D; }
.qa-grupo legend { font-weight: 700; padding: 0 4px; color: #172B4D; }
.qa-grupo label { display: flex; align-items: flex-start; gap: 6px; }
.qa-grupo label input { margin-top: 3px; }
.qa-pontos { font-size: 12px; color: #42526E; }
.qa-soma { font-weight: 700; color: #172B4D; }
.qa-soma-passou { color: #BF2600; }
.qa-quadro { display: flex; flex-direction: column; gap: 12px; }
.qa-vazio { color: #42526E; }
.qa-daily { background: #FFFFFF; border: 1px solid #DFE1E6; border-radius: 6px; padding: 10px 12px; display: flex; flex-direction: column; gap: 8px; color: #172B4D; }
.qa-daily ul { display: flex; flex-direction: column; gap: 3px; }
.qa-daily-botoes { display: flex; gap: 8px; flex-wrap: wrap; }
.qa-colunas { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.qa-col { background: #EBECF0; border-radius: 6px; padding: 8px; display: flex; flex-direction: column; gap: 6px; min-height: 140px; }
.qa-col-nome { font-size: 11.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; color: #42526E; }
.qa-cartao { background: #FFFFFF; border-radius: 4px; padding: 8px; box-shadow: 0 1px 1px rgba(9,30,66,.25); color: #172B4D; display: flex; flex-direction: column; gap: 4px; }
.qa-incremento { list-style: disc; padding-left: 18px; color: #172B4D; }
.qa-saida { flex-direction: column; }
.qa-saida select { padding: 5px 8px; border: 1px solid #C1C7D0; border-radius: 4px; background: #FFFFFF; color: #172B4D; }
@media (max-width: 767px) {
  .qa-colunas { grid-template-columns: minmax(0, 1fr); }
  .qa-corpo { padding-bottom: 110px; }
}
`;
