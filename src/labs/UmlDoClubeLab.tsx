import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { MousePointer2, Cable, Trash2, RotateCcw, FileCheck2, User, Circle, Square, FileText, ChevronDown, ChevronUp, Shapes } from 'lucide-react';
import LaboratorioEmTelaCheia from '../components/LaboratorioEmTelaCheia';
import PranchetaDeUml from './editorDeUml';
import {
  ALTURA, ATRIBUTOS, FRONTEIRA, LARGURA, METAS_DA_UML, METODOS, MULTIPLICIDADES, PEDIDO, PROJETO_INICIAL,
  TERMOS_DAS_CLASSES, TERMOS_DOS_CASOS, roteiroDaUml, tamanhoDe, umElemento,
  type Aba, type Desenho, type Elemento, type Multiplicidade, type ProjetoUml, type TipoDeElemento,
} from './umlDoClube';
import {
  upsertRequirementProgress, getRequirementId, getSpecialtyId,
  ensureEnrollment, updateEnrollmentActivity, logActivity, registrarConclusaoDeLicao,
} from '../lib/progress';
import type { PropsDeLaboratorio as Props } from './tipos';

/*
 * AP049 requisito 6 — os diagramas do sistema de empréstimo do almoxarifado.
 *
 * Um editor de UML com duas abas, uma por diagrama, porque é assim que um
 * projeto de modelagem se organiza: o de casos de uso é da fase de requisitos
 * e o de classes é da análise e do projeto, e o requisito pede justamente o
 * uso da UML em cada fase. O pedido da diretoria fica no painel de baixo, que
 * é onde os editores de modelagem guardam a documentação do projeto.
 *
 * ── E o celular ─────────────────────────────────────────────────────────
 * A linha nasce em dois toques — Ligar, a peça de onde sai, a peça onde
 * chega —, como no editor de diagramas da AP045, e as peças andam pelas setas
 * do teclado: reduzir a tela nunca reduz o que dá para fazer nela.
 *
 * O modelo, as metas e o passo a passo moram em `umlDoClube.ts`.
 */

type Modo = 'mover' | 'ligar';

const PALETA: Record<Aba, { tipo: TipoDeElemento; nome: string; Icone: typeof User }[]> = {
  casos: [
    { tipo: 'ator', nome: 'Ator', Icone: User },
    { tipo: 'caso', nome: 'Caso de uso', Icone: Circle },
  ],
  classes: [{ tipo: 'classe', nome: 'Classe', Icone: Square }],
};
const NOME_DO_TIPO: Record<TipoDeElemento, string> = { ator: 'Ator', caso: 'Caso de uso', classe: 'Classe' };

/* Os lugares onde uma peça nova nasce, para não cair em cima de outra. */
const LUGARES: Record<TipoDeElemento, { x: number; y: number }[]> = {
  ator: [100, 720].flatMap(x => [100, 220, 340, 450].map(y => ({ x, y }))),
  caso: [95, 165, 235, 305, 375, 445].map(y => ({ x: FRONTEIRA.x + FRONTEIRA.largura / 2, y })),
  classe: [110, 340].flatMap(y => [130, 410, 690].map(x => ({ x, y }))),
};

let contador = 0;
const novoId = (prefixo: string) => `${prefixo}-${Date.now().toString(36)}-${(contador++).toString(36)}`;

export default function UmlDoClubeLab({ specialtyCode, lessonCode, lessonTitle, requirementCodes, userId }: Props) {
  const [p, setP] = useState<ProjetoUml>(PROJETO_INICIAL);
  const [aba, setAba] = useState<Aba>('casos');
  const [modo, setModo] = useState<Modo>('mover');
  const [selecionada, setSelecionada] = useState<string | null>(null);
  const [origem, setOrigem] = useState<string | null>(null);
  const [pedidoAberto, setPedidoAberto] = useState(true);
  const [aviso, setAviso] = useState('');
  const [pronto, setPronto] = useState(false);
  const [erro, setErro] = useState('');
  const [gravando, setGravando] = useState(false);
  const arrasto = useRef<{ id: string; dx: number; dy: number } | null>(null);
  const caixa = useRef<HTMLDivElement | null>(null);

  const desenho = p[aba];
  const mudarDesenho = (f: (d: Desenho) => Desenho) => setP(x => ({ ...x, [aba]: f(x[aba]) }));

  const tarefas = METAS_DA_UML.map(m => ({
    id: m.id, titulo: m.titulo, detalhe: m.detalhe, onde: m.onde, passos: m.passos,
    feita: m.feita(p), andamento: m.andamento(p), dicas: m.dicas(p),
  }));
  const tudoFeito = tarefas.every(t => t.feita);

  const elementoSel = selecionada ? umElemento(desenho, selecionada) : undefined;
  const ligacaoSel = desenho.ligacoes.find(l => l.id === selecionada);

  const trocarAba = (a: Aba) => {
    setAba(a); setSelecionada(null); setOrigem(null); setModo('mover');
    setAviso(a === 'casos' ? 'Diagrama de casos de uso: quem usa o sistema, e para quê.' : 'Diagrama de classes: o que o sistema guarda, e como se liga.');
  };

  /* ── Peças ──────────────────────────────────────────────────────────── */

  const porPeca = (tipo: TipoDeElemento) => {
    const ocupado = (l: { x: number; y: number }) => desenho.elementos.some(e => Math.abs(e.x - l.x) < 60 && Math.abs(e.y - l.y) < 50);
    const lugar = LUGARES[tipo].find(l => !ocupado(l)) ?? LUGARES[tipo][0];
    const id = novoId(tipo);
    const novo: Elemento = { id, tipo, nome: null, ...lugar, atributos: [], metodos: [] };
    mudarDesenho(d => ({ ...d, elementos: [...d.elementos, novo] }));
    setSelecionada(id); setModo('mover'); setOrigem(null);
    setAviso(`${NOME_DO_TIPO[tipo]} na prancheta. Escolha o nome no painel Propriedades.`);
  };

  const excluirPorId = (id: string) => {
    mudarDesenho(d => ({
      elementos: d.elementos.filter(e => e.id !== id),
      /* Linha sem uma das pontas não diz nada: sai junto da peça. */
      ligacoes: d.ligacoes.filter(l => l.id !== id && l.de !== id && l.para !== id),
    }));
    setSelecionada(null);
    setAviso('Excluído.');
  };
  const excluir = () => {
    if (!selecionada) { setAviso('Selecione uma peça ou uma linha antes de excluir.'); return; }
    excluirPorId(selecionada);
  };

  const mudarElemento = (id: string, m: Partial<Elemento>) =>
    mudarDesenho(d => ({ ...d, elementos: d.elementos.map(e => (e.id === id ? { ...e, ...m } : e)) }));

  const alternar = (e: Elemento, campo: 'atributos' | 'metodos', membro: string) => {
    const tem = e[campo].includes(membro);
    const ordem = campo === 'atributos' ? ATRIBUTOS : METODOS;
    const lista = tem ? e[campo].filter(x => x !== membro) : ordem.filter(x => x === membro || e[campo].includes(x));
    mudarElemento(e.id, { [campo]: lista } as Partial<Elemento>);
  };

  /* ── Linhas ─────────────────────────────────────────────────────────── */

  const ligar = (id: string) => {
    if (!origem) {
      setOrigem(id);
      setAviso(`A linha vai sair de ${umElemento(desenho, id)?.nome ?? 'uma peça sem nome'}. Agora toque na peça onde ela chega.`);
      return;
    }
    if (origem === id) { setOrigem(null); setAviso('Linha cancelada.'); return; }
    const a = umElemento(desenho, origem); const b = umElemento(desenho, id);
    if (!a || !b) { setOrigem(null); return; }
    /* No diagrama de casos de uso, a linha diz que alguém faz alguma coisa:
       ela vai de um ator a um caso de uso, e o editor não puxa outra. */
    if (aba === 'casos' && a.tipo === b.tipo) {
      setOrigem(null);
      setAviso(`No diagrama de casos de uso, a linha liga um ator a um caso de uso — e estas duas são ${a.tipo === 'ator' ? 'atores' : 'casos de uso'}.`);
      return;
    }
    if (desenho.ligacoes.some(l => (l.de === a.id && l.para === b.id) || (l.de === b.id && l.para === a.id))) {
      setOrigem(null);
      setAviso('Já existe uma linha entre essas duas.');
      return;
    }
    const nova = { id: novoId('l'), de: a.id, para: b.id, multDe: null, multPara: null };
    mudarDesenho(d => ({ ...d, ligacoes: [...d.ligacoes, nova] }));
    setOrigem(null);
    setSelecionada(nova.id);
    setAviso(aba === 'classes' ? 'Linha criada. Escreva a multiplicidade de cada ponta no painel Propriedades.' : 'Linha criada.');
  };

  const mudarMultiplicidade = (lado: 'multDe' | 'multPara', valor: string) => {
    if (!ligacaoSel) return;
    const m = (valor || null) as Multiplicidade | null;
    mudarDesenho(d => ({ ...d, ligacoes: d.ligacoes.map(l => (l.id === ligacaoSel.id ? { ...l, [lado]: m } : l)) }));
  };

  /* ── Arrasto e teclado ─────────────────────────────────────────────── */

  const pontoNaPrancheta = (e: { clientX: number; clientY: number }) => {
    const svg = caixa.current?.querySelector('svg');
    const ctm = svg?.getScreenCTM?.();
    if (!svg || !ctm) return null;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const q = pt.matrixTransform(ctm.inverse());
    return { x: q.x, y: q.y };
  };

  const limitarAoQuadro = (e: Elemento, x: number, y: number) => {
    const { largura, altura } = tamanhoDe(e);
    return { x: limitar(x, largura / 2, LARGURA - largura / 2), y: limitar(y, altura / 2, ALTURA - altura / 2) };
  };

  const aoApertar = (id: string, e: PointerEvent<SVGGElement>) => {
    e.stopPropagation();
    if (modo === 'ligar') { ligar(id); return; }
    setSelecionada(id);
    const ponto = pontoNaPrancheta(e);
    const el = umElemento(desenho, id);
    if (ponto && el) {
      arrasto.current = { id, dx: ponto.x - el.x, dy: ponto.y - el.y };
      caixa.current?.querySelector('svg')?.setPointerCapture?.(e.pointerId);
    }
  };
  const aoMover = (e: PointerEvent<SVGSVGElement>) => {
    const a = arrasto.current;
    if (!a) return;
    const ponto = pontoNaPrancheta(e);
    if (!ponto) return;
    mudarDesenho(d => ({ ...d, elementos: d.elementos.map(el => (el.id === a.id ? { ...el, ...limitarAoQuadro(el, ponto.x - a.dx, ponto.y - a.dy) } : el)) }));
  };
  const aoSoltar = () => { arrasto.current = null; };

  const aoTeclar = (id: string, e: KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (modo === 'ligar') ligar(id); else setSelecionada(id);
      return;
    }
    const passo: Record<string, [number, number]> = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] };
    const m = passo[e.key];
    if (m) {
      e.preventDefault();
      setSelecionada(id);
      mudarDesenho(d => ({ ...d, elementos: d.elementos.map(el => (el.id === id ? { ...el, ...limitarAoQuadro(el, el.x + m[0], el.y + m[1]) } : el)) }));
      return;
    }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); excluirPorId(id); }
  };

  /* ── Entrega ────────────────────────────────────────────────────────── */

  const recomecar = () => {
    setP(PROJETO_INICIAL);
    setSelecionada(null); setOrigem(null); setModo('mover'); setAviso('');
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
          attempts: 1, correct_count: METAS_DA_UML.length, total_questions: METAS_DA_UML.length,
        }, specialtyCode);
        gravados++;
      }
      if (gravados < requirementCodes.length) {
        setErro('Você desenhou os diagramas, mas o progresso não pôde ser guardado agora. Avise a liderança do clube.');
        return;
      }
      /* O evento do diagrama da AP045, com a lição: é por ela que a insígnia
         acha o laboratório, e o evento já conta na ofensiva e no XP. */
      await logActivity(userId, 'diagrama_concluido', {
        specialtyCode, lessonCode, metas: METAS_DA_UML.length, diagramas: ['casos de uso', 'classes'],
      });
      setPronto(true);
    } catch {
      setErro('Você desenhou os diagramas, mas o progresso não pôde ser guardado agora. Tente de novo em instantes.');
    } finally {
      setGravando(false);
    }
  };

  if (pronto) {
    return (
      <div className="card p-6 text-center">
        <FileCheck2 className="w-16 h-16 mx-auto mb-3" style={{ color: 'var(--color-success)' }} />
        <h2 className="text-xl font-bold mb-2">Diagramas prontos!</h2>
        <p style={{ color: 'var(--color-text-muted)' }}>
          Quem usa o sistema e para quê, e o que ele guarda e como se liga: duas
          fases do desenvolvimento, dois diagramas da UML. É com eles que você
          explica ao examinador.
        </p>
        <ol className="text-left text-sm mt-4 space-y-1 list-decimal pl-5" style={{ color: 'var(--color-text-muted)' }}>
          {roteiroDaUml().map((f, i) => <li key={i}>{f}</li>)}
        </ol>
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
            {gravando ? 'Guardando…' : 'Entregar os diagramas'}
          </button>
        </>
      )}
      <button onClick={recomecar} className="btn-secondary text-xs py-2 w-full justify-center inline-flex items-center gap-1">
        <RotateCcw className="w-3 h-3" /> Recomeçar os diagramas
      </button>
    </div>
  );

  const termos = aba === 'casos' ? TERMOS_DOS_CASOS : TERMOS_DAS_CLASSES;
  const nomeDe = (id: string) => umElemento(desenho, id)?.nome ?? '(sem nome)';

  return (
    <LaboratorioEmTelaCheia
      trilha={specialtyCode}
      voltarPara={`/especialidade/${specialtyCode}`}
      titulo={lessonTitle}
      programa="uml"
      tarefas={tarefas}
      aviso={aviso}
      acoes={acoes}
    >
      <style>{CSS_DO_EDITOR}</style>
      <div className="um-janela">
        <div className="um-titulo">
          <Shapes className="w-4 h-4" aria-hidden />
          <span>almoxarifado.uml — Editor de UML</span>
        </div>
        <div className="um-barra">
          <div className="um-abas" role="tablist" aria-label="Diagramas">
            {(['casos', 'classes'] as Aba[]).map(a => (
              <button key={a} type="button" role="tab" aria-selected={aba === a} className="um-aba" onClick={() => trocarAba(a)}>
                {a === 'casos' ? 'Casos de uso' : 'Classes'}
              </button>
            ))}
          </div>
          <div className="um-ferramentas" role="toolbar" aria-label="Ferramentas">
            <button type="button" className="um-bt" aria-pressed={modo === 'mover'} title="Selecionar e mover" aria-label="Selecionar"
              onClick={() => { setModo('mover'); setOrigem(null); }}>
              <MousePointer2 className="w-4 h-4" aria-hidden /> <span>Selecionar</span>
            </button>
            <button type="button" className="um-bt" aria-pressed={modo === 'ligar'} title="Ligar duas peças com uma linha" aria-label="Ligar"
              onClick={() => { setModo('ligar'); setOrigem(null); setAviso('Toque na peça de onde a linha sai.'); }}>
              <Cable className="w-4 h-4" aria-hidden /> <span>Ligar</span>
            </button>
            <button type="button" className="um-bt" title="Excluir o que está selecionado" aria-label="Excluir" onClick={excluir}>
              <Trash2 className="w-4 h-4" aria-hidden /> <span>Excluir</span>
            </button>
          </div>
        </div>

        <div className="um-corpo">
          <aside className="um-paleta" aria-label="Paleta">
            <p className="um-rotulo-painel">Paleta</p>
            <div className="um-paleta-lista">
              {PALETA[aba].map(({ tipo, nome, Icone }) => (
                <button key={tipo} type="button" className="um-paleta-item" onClick={() => porPeca(tipo)} title={`Pôr ${nome.toLowerCase()} na prancheta`}>
                  <Icone size={18} aria-hidden /> <span>{nome}</span>
                </button>
              ))}
            </div>
          </aside>

          <main className="um-palco">
            <div ref={caixa} className="um-folha">
              <PranchetaDeUml
                aba={aba} desenho={desenho} selecionada={selecionada} origem={origem}
                aoApertar={aoApertar} aoTeclar={aoTeclar}
                aoEscolherLigacao={id => { if (modo === 'ligar') return; setSelecionada(id); }}
                aoApertarFundo={() => { setSelecionada(null); if (modo === 'ligar' && origem) { setOrigem(null); setAviso('Linha cancelada.'); } }}
                aoMover={aoMover} aoSoltar={aoSoltar}
              />
            </div>

            <section className="um-doc" aria-label="Documentação do projeto">
              <button type="button" className="um-doc-topo" aria-expanded={pedidoAberto} onClick={() => setPedidoAberto(v => !v)}>
                <FileText className="w-4 h-4" aria-hidden />
                <span>Documentação — pedido da diretoria</span>
                {pedidoAberto ? <ChevronDown className="w-4 h-4" aria-hidden /> : <ChevronUp className="w-4 h-4" aria-hidden />}
              </button>
              {pedidoAberto && (
                <div className="um-doc-corpo">
                  {PEDIDO.map(s => (
                    <div key={s.titulo}>
                      <p className="um-doc-secao">{s.titulo}</p>
                      <ul>{s.itens.map(i => <li key={i}>{i}</li>)}</ul>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </main>

          <aside className="um-props" aria-label="Propriedades">
            <p className="um-rotulo-painel">Propriedades</p>
            {elementoSel && (
              <div className="um-props-corpo">
                <p><strong>{NOME_DO_TIPO[elementoSel.tipo]}</strong></p>
                <label className="um-campo">
                  Nome
                  <select value={elementoSel.nome ?? ''} onChange={e => mudarElemento(elementoSel.id, { nome: e.target.value || null })}>
                    <option value="">— escolha um termo do pedido —</option>
                    {termos.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </label>
                {elementoSel.tipo === 'classe' && (
                  <>
                    <fieldset className="um-membros">
                      <legend>Atributos</legend>
                      {ATRIBUTOS.map(a => (
                        <label key={a}>
                          <input type="checkbox" checked={elementoSel.atributos.includes(a)} onChange={() => alternar(elementoSel, 'atributos', a)} /> {a}
                        </label>
                      ))}
                    </fieldset>
                    <fieldset className="um-membros">
                      <legend>Métodos</legend>
                      {METODOS.map(m => (
                        <label key={m}>
                          <input type="checkbox" checked={elementoSel.metodos.includes(m)} onChange={() => alternar(elementoSel, 'metodos', m)} /> {m}
                        </label>
                      ))}
                    </fieldset>
                  </>
                )}
                <button type="button" className="um-bt" onClick={() => { setModo('ligar'); setOrigem(elementoSel.id); setAviso('Agora toque na peça onde a linha chega.'); }}>
                  <Cable className="w-4 h-4" aria-hidden /> Puxar linha daqui
                </button>
                <button type="button" className="um-bt" onClick={excluir}>
                  <Trash2 className="w-4 h-4" aria-hidden /> Excluir
                </button>
                <p className="um-dica">Arraste para mover, ou use as setas do teclado.</p>
              </div>
            )}
            {ligacaoSel && (
              <div className="um-props-corpo">
                <p><strong>Linha</strong></p>
                <p>{nomeDe(ligacaoSel.de)} — {nomeDe(ligacaoSel.para)}</p>
                {aba === 'classes' && (['multDe', 'multPara'] as const).map(lado => (
                  <label key={lado} className="um-campo">
                    Perto de {nomeDe(lado === 'multDe' ? ligacaoSel.de : ligacaoSel.para)}
                    <select value={ligacaoSel[lado] ?? ''} onChange={e => mudarMultiplicidade(lado, e.target.value)}>
                      <option value="">— multiplicidade —</option>
                      {MULTIPLICIDADES.map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </label>
                ))}
                <button type="button" className="um-bt" onClick={excluir}>
                  <Trash2 className="w-4 h-4" aria-hidden /> Excluir linha
                </button>
              </div>
            )}
            {!elementoSel && !ligacaoSel && (
              <p className="um-dica">Clique numa peça ou numa linha para ver as propriedades dela.</p>
            )}
          </aside>
        </div>
      </div>
    </LaboratorioEmTelaCheia>
  );
}

const limitar = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/*
  A folha do editor. Superfície clara dentro da moldura diz a própria cor em
  tudo, porque a plataforma pinta títulos de quase branco — certo num
  aplicativo escuro, invisível em cima de painel branco.
*/
const CSS_DO_EDITOR = `
.um-janela {
  background: #F2F4F7; color: #101828; flex: 1; min-height: 0;
  display: flex; flex-direction: column;
  font-family: system-ui, 'Segoe UI', Roboto, sans-serif; font-size: 13px;
}
.um-titulo {
  display: flex; align-items: center; gap: 8px; padding: 6px 12px;
  background: #1D2939; color: #FFFFFF; font-size: 12.5px;
}
.um-barra {
  display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 4px 8px;
  background: #FFFFFF; border-bottom: 1px solid #D0D5DD; flex-wrap: wrap;
}
.um-abas { display: flex; gap: 2px; }
.um-aba {
  background: none; border: none; border-bottom: 2px solid transparent; padding: 6px 12px;
  color: #344054; cursor: pointer;
}
.um-aba[aria-selected="true"] { border-bottom-color: #1570EF; color: #175CD3; font-weight: 600; }
.um-ferramentas { display: flex; gap: 4px; flex-wrap: wrap; }
.um-bt {
  display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px;
  background: #FFFFFF; color: #101828; border: 1px solid #D0D5DD; border-radius: 6px; cursor: pointer;
}
.um-bt:hover { background: #F9FAFB; }
.um-bt[aria-pressed="true"] { background: #EFF8FF; border-color: #1570EF; color: #175CD3; }
.um-corpo {
  flex: 1; min-height: 0; display: grid;
  grid-template-columns: 150px minmax(0, 1fr) 250px; gap: 0;
}
.um-paleta, .um-props { background: #FFFFFF; padding: 10px; overflow-y: auto; color: #101828; }
.um-paleta { border-right: 1px solid #D0D5DD; }
.um-props { border-left: 1px solid #D0D5DD; }
.um-rotulo-painel { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; color: #475467; margin-bottom: 6px; }
.um-paleta-lista { display: flex; flex-direction: column; gap: 4px; }
.um-paleta-item {
  display: flex; align-items: center; gap: 8px; padding: 6px 8px; text-align: left;
  background: #FFFFFF; border: 1px solid #EAECF0; border-radius: 6px; color: #101828; cursor: pointer;
}
.um-paleta-item:hover { background: #F9FAFB; border-color: #D0D5DD; }
.um-palco { overflow-y: auto; padding: 12px; display: flex; flex-direction: column; gap: 12px; }
.um-folha { background: #FFFFFF; border: 1px solid #D0D5DD; border-radius: 8px; }
.um-prancheta { display: block; width: 100%; height: auto; touch-action: none; user-select: none; }
.um-peca { cursor: grab; }
.um-peca:focus-visible { outline: 2px solid #1570EF; outline-offset: 2px; }
.um-linha { cursor: pointer; }
.um-linha:focus-visible { outline: 2px solid #1570EF; }
.um-nome { font-size: 13px; fill: #101828; }
.um-classe { font-weight: 700; }
.um-vazio { fill: #475467; font-style: italic; }
.um-membro { font: 12px ui-monospace, Consolas, monospace; fill: #101828; }
.um-mult { font: 700 13px ui-monospace, Consolas, monospace; fill: #175CD3; }
.um-sistema { font-size: 12.5px; font-weight: 600; fill: #344054; }
.um-doc { background: #FFFFFF; border: 1px solid #D0D5DD; border-radius: 8px; color: #101828; }
.um-doc-topo {
  display: flex; align-items: center; gap: 8px; width: 100%; padding: 8px 10px;
  background: none; border: none; color: #101828; cursor: pointer; font-weight: 600; text-align: left;
}
.um-doc-topo span { flex: 1; }
.um-doc-corpo { padding: 0 12px 12px; display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 8px 16px; }
.um-doc-secao { font-weight: 700; font-size: 12px; color: #344054; margin: 6px 0 2px; }
.um-doc-corpo ul { list-style: disc; padding-left: 18px; display: flex; flex-direction: column; gap: 2px; }
.um-props-corpo { display: flex; flex-direction: column; gap: 8px; }
.um-campo { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: #344054; }
.um-campo select { padding: 6px 8px; border: 1px solid #D0D5DD; border-radius: 6px; background: #FFFFFF; color: #101828; }
.um-membros { border: 1px solid #EAECF0; border-radius: 6px; padding: 6px 8px; display: flex; flex-direction: column; gap: 3px; }
.um-membros legend { font-size: 12px; font-weight: 600; color: #344054; padding: 0 4px; }
.um-membros label { display: flex; align-items: center; gap: 6px; font: 12px ui-monospace, Consolas, monospace; color: #101828; }
.um-dica { color: #475467; font-size: 12px; }
@media (max-width: 767px) {
  .um-corpo { grid-template-columns: minmax(0, 1fr); grid-auto-rows: auto; overflow-y: auto; }
  .um-paleta { border-right: none; border-bottom: 1px solid #D0D5DD; }
  .um-paleta-lista { flex-direction: row; overflow-x: auto; }
  .um-paleta-item { flex: 0 0 auto; }
  .um-props { border-left: none; border-top: 1px solid #D0D5DD; padding-bottom: 96px; }
  .um-palco { overflow: visible; }
  .um-ferramentas .um-bt span { display: none; }
}
`;
