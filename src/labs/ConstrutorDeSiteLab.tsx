import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlignCenter, AlignLeft, AlignRight, ArrowDown, ArrowUp, Code2, Download, FileCheck2, Globe, Heading1,
  ListChecks, Lock, Menu as IconeMenu, PanelBottom, Pilcrow, Plus, RotateCcw, Settings, Trash2, X,
} from 'lucide-react';
import LaboratorioEmTelaCheia from '../components/LaboratorioEmTelaCheia';
import type { RodarCenario } from '../components/LaboratorioDeDom';
import { CSS_IDE, EditorDeCodigo } from './ide';
import { montarPagina, type Arquivos, type ResultadoDoCenario } from './paginaViva';
import { CSS_DAS_ESCONDIDAS, usePaginasEscondidas } from './paginasEscondidas';
import {
  CENARIOS_DO_CONSTRUTOR, METAS_DO_CONSTRUTOR, NOMES_DOS_BLOCOS, NOMES_DOS_CAMPOS, SITE_INICIAL,
  adicionarBloco, exportadoEmDia, exportarSite, moverBloco, mudarBloco, mudarEstilo, removerBloco,
  type Bloco, type CampoDoFormulario, type ContextoDoConstrutor, type Site, type TipoDeBloco,
} from './construtorDeSite';
import { lerRascunho, descartarRascunho } from '../lib/rascunho';
import { useRascunhoLocal } from '../hooks/useRascunhoLocal';
import {
  upsertRequirementProgress, getRequirementId, getSpecialtyId,
  ensureEnrollment, updateEnrollmentActivity, logActivity, registrarConclusaoDeLicao,
} from '../lib/progress';
import type { PropsDeLaboratorio } from './tipos';

/*
 * AP064 requisito 5 — a página do requisito 4 montada num construtor visual,
 * exportada e aberta no navegador.
 *
 * A janela é um construtor de sites de navegador: os blocos na lateral, a
 * página no meio, as propriedades do bloco escolhido à direita, e a barra de
 * cima com as configurações da página, o código e o Exportar. Não há código
 * para escrever em lugar nenhum — é a matéria —, e o código que o construtor
 * escreveu se vê, só de leitura, em Ver código.
 *
 * Exportar é o gesto que confere. O construtor escreve os três arquivos, a
 * conferência roda nas páginas escondidas sobre eles, e o navegador abre o que
 * foi exportado. Mudar a página depois não muda o que foi exportado, e as
 * tarefas dizem isso.
 */

const ICONE: Record<TipoDeBloco, typeof IconeMenu> = {
  menu: IconeMenu, titulo: Heading1, texto: Pilcrow, formulario: ListChecks, rodape: PanelBottom,
};

const CORES = ['#1B4D3E', '#2F6F9F', '#9A3B2F', '#E8F0EC', '#FFF4D6', '#FFFFFF', '#1F2A24'];
const TAMANHO_DA_TELA = { pequeno: 14, medio: 17, grande: 30 } as const;
const PASTA = 'C:\\Users\\Desbravador\\Downloads\\site-do-clube';
const ENDERECO = 'file:///C:/Users/Desbravador/Downloads/site-do-clube/index.html';

type Aba = 'construtor' | 'navegador';
type Guardado = { site: Site };

export default function ConstrutorDeSiteLab({
  specialtyCode, lessonCode, lessonTitle, requirementCodes, userId, rodarCenario,
}: PropsDeLaboratorio & { rodarCenario?: RodarCenario }) {
  const chave = `${specialtyCode}-${lessonCode}`;
  const [site, setSite] = useState<Site>(() => lerRascunho<Guardado>(userId, chave)?.conteudo?.site ?? SITE_INICIAL);
  const [aviso, setAviso] = useState(() => (lerRascunho(userId, chave) ? 'A página voltou como você deixou.' : ''));
  const [escolhido, setEscolhido] = useState<number | null>(null);
  const [configuracoes, setConfiguracoes] = useState(false);
  const [vendoCodigo, setVendoCodigo] = useState(false);
  const [arquivoDoCodigo, setArquivoDoCodigo] = useState('index.html');
  const [aba, setAba] = useState<Aba>('construtor');
  const [exportado, setExportado] = useState<ContextoDoConstrutor['exportado']>(null);
  const [cenarios, setCenarios] = useState<Record<string, ResultadoDoCenario> | null>(null);
  const [janelaDeExportar, setJanelaDeExportar] = useState(false);
  const [aberto, setAberto] = useState<Arquivos | null>(null);
  const [versaoDoNavegador, setVersaoDoNavegador] = useState(0);
  const [entregue, setEntregue] = useState(false);
  const [gravando, setGravando] = useState(false);
  const [erro, setErro] = useState('');
  const historico = useRef<Site[]>([]);
  const refeitos = useRef<Site[]>([]);

  useRascunhoLocal<Guardado>(userId, chave, { site }, !entregue);

  const { caixa, rodar } = usePaginasEscondidas();

  /* Toda mudança passa por aqui, para o Ctrl+Z desfazer qualquer uma.

     A conta é feita sobre o site de agora, guardado num ref, e não dentro de
     um atualizador do `setState`: o React pode rodar o atualizador de novo, ou
     depois, e o histórico guardado ali dentro ganharia entradas em dobro — e o
     id do bloco novo, lido dele, chegaria tarde para ser escolhido. */
  const siteAgora = useRef(site);
  siteAgora.current = site;
  const trocar = useCallback((proximo: Site) => { siteAgora.current = proximo; setSite(proximo); }, []);
  const mudar = useCallback((novo: Site | ((s: Site) => Site)) => {
    const atual = siteAgora.current;
    const proximo = typeof novo === 'function' ? novo(atual) : novo;
    if (proximo === atual) return;
    historico.current = [...historico.current, atual].slice(-100);
    refeitos.current = [];
    trocar(proximo);
  }, [trocar]);
  const desfazer = useCallback(() => {
    const anterior = historico.current.pop();
    if (!anterior) return;
    refeitos.current = [...refeitos.current, siteAgora.current];
    trocar(anterior);
  }, [trocar]);
  const refazer = useCallback(() => {
    const proximo = refeitos.current.pop();
    if (!proximo) return;
    historico.current = [...historico.current, siteAgora.current];
    trocar(proximo);
  }, [trocar]);

  const bloco = site.blocos.find(b => b.id === escolhido) ?? null;

  /* O teclado do construtor: Delete tira o bloco escolhido, Ctrl+Z e Ctrl+Y
     desfazem e refazem. Nada disso vale dentro de um campo, onde as mesmas
     teclas são do texto. */
  useEffect(() => {
    const ouvir = (e: KeyboardEvent) => {
      const alvo = e.target;
      if (alvo instanceof Element && alvo.closest('input, textarea, select, [contenteditable="true"], [contenteditable="plaintext-only"]')) return;
      if (aba !== 'construtor') return;
      const ctrl = e.ctrlKey || e.metaKey;
      if (ctrl && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); desfazer(); return; }
      if (ctrl && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) { e.preventDefault(); refazer(); return; }
      if ((e.key === 'Delete' || e.key === 'Backspace') && escolhido !== null) {
        e.preventDefault();
        mudar(s => removerBloco(s, escolhido));
        setEscolhido(null);
      }
    };
    window.addEventListener('keydown', ouvir);
    return () => window.removeEventListener('keydown', ouvir);
  }, [aba, escolhido, desfazer, refazer, mudar]);

  const adicionar = (tipo: TipoDeBloco) => {
    const [novo, id] = adicionarBloco(siteAgora.current, tipo, escolhido);
    mudar(novo);
    setEscolhido(id);
    setConfiguracoes(false);
  };

  /* ── Exportar ────────────────────────────────────────────────────────── */

  const exportacao = useRef(0);
  const exportar = async () => {
    const vez = ++exportacao.current;
    const arquivos = exportarSite(site);
    setExportado({ site, arquivos });
    setCenarios(null);
    setJanelaDeExportar(true);
    setAviso('');
    const resultados: Record<string, ResultadoDoCenario> = {};
    for (const c of CENARIOS_DO_CONSTRUTOR) {
      resultados[c.id] = await (rodarCenario ?? rodar)(montarPagina(arquivos), c.passos);
      if (vez !== exportacao.current) return;
    }
    setCenarios(resultados);
  };

  const abrirNoNavegador = () => {
    if (!exportado) return;
    setAberto(exportado.arquivos);
    setVersaoDoNavegador(v => v + 1);
    setJanelaDeExportar(false);
    setAba('navegador');
  };

  /* ── As tarefas ──────────────────────────────────────────────────────── */

  const ctx = useMemo<ContextoDoConstrutor>(() => ({ site, exportado, cenarios, aberto }), [site, exportado, cenarios, aberto]);
  const tarefas = METAS_DO_CONSTRUTOR.map(m => {
    const feita = m.feita(ctx);
    return { id: m.id, titulo: m.titulo, passos: m.passos, feita, detalhe: feita ? undefined : m.motivo?.(ctx) };
  });
  const faltam = tarefas.filter(t => !t.feita).length;

  const registrar = async () => {
    setErro(''); setGravando(true);
    const specId = await getSpecialtyId(specialtyCode);
    if (specId) { await ensureEnrollment(userId, specId); await updateEnrollmentActivity(userId, specId); }
    await registrarConclusaoDeLicao(userId, lessonCode);
    let gravados = 0;
    for (const reqCode of requirementCodes) {
      const reqId = await getRequirementId(reqCode);
      if (!reqId) continue;
      await upsertRequirementProgress(userId, reqId, {
        status: 'completed', mastery_score: 100, checkpoint_passed: true,
        attempts: 1, correct_count: METAS_DO_CONSTRUTOR.length, total_questions: METAS_DO_CONSTRUTOR.length,
      }, specialtyCode);
      gravados++;
    }
    setGravando(false);
    if (gravados < requirementCodes.length) {
      setErro('Você montou a página, mas o progresso não pôde ser guardado agora. Avise a liderança do clube.');
      return;
    }
    await logActivity(userId, 'site_lab_completed', { specialtyCode, lessonCode });
    descartarRascunho(userId, chave);
    setEntregue(true);
  };

  const recomecar = () => {
    mudar(SITE_INICIAL);
    setEscolhido(null); setExportado(null); setCenarios(null); setAberto(null);
    setAba('construtor'); setJanelaDeExportar(false); setVendoCodigo(false); setAviso('');
  };

  if (entregue) {
    return (
      <div className="card p-6 text-center">
        <FileCheck2 className="w-16 h-16 mx-auto mb-3" style={{ color: 'var(--color-success)' }} />
        <h2 className="text-xl font-bold mb-2">{lessonTitle} — vencido!</h2>
        <p style={{ color: 'var(--color-text-muted)' }}>
          A mesma página do requisito 4, montada sem escrever código, exportada e
          aberta no navegador. Para mostrar ao examinador, faça o caminho de novo:
          monte, exporte e abra.
        </p>
        <Link to={`/especialidade/${specialtyCode}`} className="btn-primary mt-4 inline-flex">Voltar para a trilha</Link>
      </div>
    );
  }

  const acoes = (
    <div className="flex flex-col gap-2">
      {faltam === 0 && (
        <>
          {erro && <p style={{ fontSize: 11.5, color: 'var(--color-error)' }}>{erro}</p>}
          <button onClick={registrar} disabled={gravando} className="btn-primary text-sm w-full justify-center">
            {gravando ? 'Guardando…' : 'Entregar a página'}
          </button>
        </>
      )}
      <button onClick={recomecar} className="btn-secondary text-xs py-2 w-full justify-center inline-flex items-center gap-1">
        <RotateCcw className="w-3 h-3" /> Recomeçar do zero
      </button>
    </div>
  );

  const emDia = exportadoEmDia(ctx);

  return (
    <LaboratorioEmTelaCheia trilha={specialtyCode} voltarPara={`/especialidade/${specialtyCode}`} titulo={lessonTitle}
      programa="construtor-de-site" tarefas={tarefas} aviso={aviso} acoes={acoes}>
      <style>{CSS_IDE}</style>
      <style>{CSS_DO_CONSTRUTOR}</style>
      <style>{CSS_DAS_ESCONDIDAS}</style>
      <div className="cs">
        <div className="cs-abas" role="tablist" aria-label="Janelas abertas">
          <button role="tab" aria-selected={aba === 'construtor'} className={`cs-aba${aba === 'construtor' ? ' ativa' : ''}`}
            onClick={() => setAba('construtor')}>
            <Settings className="w-3.5 h-3.5" /> Construtor de sites
          </button>
          {aberto && (
            <button role="tab" aria-selected={aba === 'navegador'} className={`cs-aba${aba === 'navegador' ? ' ativa' : ''}`}
              onClick={() => setAba('navegador')}>
              <Globe className="w-3.5 h-3.5" /> {exportado?.site.titulo || 'index.html'}
            </button>
          )}
        </div>

        {aba === 'construtor' ? (
          <div className="cs-app">
            <header className="cs-topo">
              <span className="cs-marca">Construtor de sites</span>
              <span className="cs-nome" title="O nome da aba da página">{site.titulo}</span>
              <span className="cs-salvo">{emDia ? 'Exportado' : exportado ? 'Mudou desde a exportação' : 'Salvo no navegador'}</span>
              <div className="cs-topo-botoes">
                <button className={`cs-bt${configuracoes ? ' ligado' : ''}`} onClick={() => { setConfiguracoes(c => !c); setEscolhido(null); }}>
                  <Settings className="w-4 h-4" /> Configurações da página
                </button>
                <button className={`cs-bt${vendoCodigo ? ' ligado' : ''}`} onClick={() => setVendoCodigo(v => !v)}
                  title="O código que o construtor escreve, só de leitura">
                  <Code2 className="w-4 h-4" /> Ver código
                </button>
                <button className="cs-bt cs-principal" onClick={() => { void exportar(); }}>
                  <Download className="w-4 h-4" /> Exportar
                </button>
              </div>
            </header>
            <div className="cs-corpo">
              <aside className="cs-lateral" aria-label="Blocos">
                <p className="cs-rotulo">Blocos</p>
                {(Object.keys(NOMES_DOS_BLOCOS) as TipoDeBloco[]).map(t => {
                  const Icone = ICONE[t];
                  return (
                    <button key={t} className="cs-peca" onClick={() => adicionar(t)} aria-label={`Adicionar ${NOMES_DOS_BLOCOS[t]}`}>
                      <Icone className="w-4 h-4" /> {NOMES_DOS_BLOCOS[t]}
                      <Plus className="w-3.5 h-3.5 cs-mais" />
                    </button>
                  );
                })}
                <p className="cs-dica">O bloco novo entra depois do escolhido, ou no fim da página.</p>
              </aside>

              <main className="cs-mesa" onClick={() => setEscolhido(null)}>
                {vendoCodigo ? (
                  <CodigoExportado arquivos={exportarSite(site)} aberto={arquivoDoCodigo} aoAbrir={setArquivoDoCodigo} />
                ) : (
                  <div className="cs-pagina" aria-label="A página">
                    {site.blocos.length === 0 && (
                      <p className="cs-vazia">A página está vazia. Escolha um bloco na lateral para começar.</p>
                    )}
                    {site.blocos.map(b => (
                      <BlocoNaPagina key={b.id} bloco={b} escolhido={b.id === escolhido}
                        aoEscolher={() => { setEscolhido(b.id); setConfiguracoes(false); }} />
                    ))}
                  </div>
                )}
              </main>

              <aside className="cs-props" aria-label="Propriedades">
                {configuracoes || !bloco ? (
                  <PropriedadesDaPagina site={site} aoMudar={titulo => mudar(s => ({ ...s, titulo }))} />
                ) : (
                  <PropriedadesDoBloco bloco={bloco}
                    aoMudar={m => mudar(s => mudarBloco(s, bloco.id, m))}
                    aoMudarEstilo={m => mudar(s => mudarEstilo(s, bloco.id, m))}
                    aoMover={p => mudar(s => moverBloco(s, bloco.id, p))}
                    aoRemover={() => { mudar(s => removerBloco(s, bloco.id)); setEscolhido(null); }} />
                )}
              </aside>
            </div>

            {janelaDeExportar && exportado && (
              <div className="cs-veu" role="dialog" aria-label="Exportar" onClick={() => setJanelaDeExportar(false)}>
                <div className="cs-dialogo" onClick={e => e.stopPropagation()}>
                  <div className="cs-dialogo-topo">
                    <strong>Página exportada</strong>
                    <button aria-label="Fechar" className="cs-x" onClick={() => setJanelaDeExportar(false)}><X className="w-4 h-4" /></button>
                  </div>
                  <p>O construtor escreveu os arquivos na pasta</p>
                  <p className="cs-pasta">{PASTA}</p>
                  <ul className="cs-arquivos">
                    {Object.keys(exportado.arquivos).map(n => <li key={n}>{n}</li>)}
                  </ul>
                  <p className="cs-conferindo">{cenarios ? 'A página exportada foi conferida.' : 'Conferindo a página exportada…'}</p>
                  <div className="cs-dialogo-botoes">
                    <button className="cs-bt" onClick={() => setJanelaDeExportar(false)}>Fechar</button>
                    <button className="cs-bt cs-principal" onClick={abrirNoNavegador}><Globe className="w-4 h-4" /> Abrir no navegador</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="cs-navegador">
            <div className="cs-barra">
              <button aria-label="Recarregar a página" className="cs-recarregar" onClick={() => setVersaoDoNavegador(v => v + 1)}>
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <div className="cs-endereco"><Lock className="w-3 h-3 flex-none" /> <span className="truncate">{ENDERECO}</span></div>
            </div>
            {aberto && (
              <iframe key={versaoDoNavegador} title="A página exportada" srcDoc={montarPagina(aberto)}
                sandbox="allow-scripts allow-forms allow-modals" />
            )}
          </div>
        )}
      </div>
      <div ref={caixa} className="paginas-escondidas" aria-hidden="true" />
    </LaboratorioEmTelaCheia>
  );
}

/* ── A página no meio ───────────────────────────────────────────────────── */

function BlocoNaPagina({ bloco: b, escolhido, aoEscolher }: { bloco: Bloco; escolhido: boolean; aoEscolher: () => void }) {
  const estilo = {
    background: b.estilo.fundo || undefined,
    color: b.estilo.texto,
    textAlign: b.estilo.alinhamento === 'centro' ? 'center' : b.estilo.alinhamento === 'direita' ? 'right' : 'left',
    fontSize: TAMANHO_DA_TELA[b.estilo.tamanho],
  } as const;
  const conteudo = (() => {
    switch (b.tipo) {
      case 'menu':
        return (
          <ul className="cs-menu" style={{ justifyContent: b.estilo.alinhamento === 'centro' ? 'center' : b.estilo.alinhamento === 'direita' ? 'flex-end' : 'flex-start' }}>
            {b.itens.map((i, n) => <li key={n}><span className="cs-link">{i.texto || 'Item sem texto'}</span></li>)}
          </ul>
        );
      case 'titulo': return <h1 className="cs-h1">{b.texto}</h1>;
      case 'texto': return <p className="cs-p">{b.texto}</p>;
      case 'rodape': return <footer>{b.texto}</footer>;
      case 'formulario':
        return (
          <div className="cs-form">
            {b.campos.map(c => (
              <label key={c}>{NOMES_DOS_CAMPOS[c]}
                {c === 'mensagem' ? <span className="cs-campo cs-campo-alto" /> : <span className="cs-campo" />}
              </label>
            ))}
            <span className="cs-enviar">Enviar</span>
          </div>
        );
    }
  })();
  return (
    <div role="button" tabIndex={0} aria-pressed={escolhido} aria-label={`Bloco ${NOMES_DOS_BLOCOS[b.tipo]}`}
      className={`cs-bloco${escolhido ? ' escolhido' : ''}`} style={estilo}
      onClick={e => { e.stopPropagation(); aoEscolher(); }}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); aoEscolher(); } }}>
      <span className="cs-etiqueta">{NOMES_DOS_BLOCOS[b.tipo]}</span>
      {conteudo}
    </div>
  );
}

/* ── As propriedades ────────────────────────────────────────────────────── */

function PropriedadesDaPagina({ site, aoMudar }: { site: Site; aoMudar: (titulo: string) => void }) {
  return (
    <div className="cs-grupo">
      <p className="cs-rotulo">Configurações da página</p>
      <label className="cs-campo-rotulo" htmlFor="cs-titulo">Título da página</label>
      <input id="cs-titulo" className="cs-entrada" value={site.titulo} onChange={e => aoMudar(e.target.value)} />
      <p className="cs-dica">É o nome que aparece na aba do navegador.</p>
    </div>
  );
}

function PropriedadesDoBloco({ bloco: b, aoMudar, aoMudarEstilo, aoMover, aoRemover }: {
  bloco: Bloco;
  aoMudar: (m: Partial<Bloco>) => void;
  aoMudarEstilo: (m: Partial<Bloco['estilo']>) => void;
  aoMover: (para: -1 | 1) => void;
  aoRemover: () => void;
}) {
  const id = `cs-b${b.id}`;
  return (
    <>
      <div className="cs-grupo">
        <p className="cs-rotulo">{NOMES_DOS_BLOCOS[b.tipo]}</p>
        <div className="cs-linha">
          <button className="cs-bt" onClick={() => aoMover(-1)} aria-label="Subir o bloco"><ArrowUp className="w-4 h-4" /></button>
          <button className="cs-bt" onClick={() => aoMover(1)} aria-label="Descer o bloco"><ArrowDown className="w-4 h-4" /></button>
          <button className="cs-bt" onClick={aoRemover} aria-label="Excluir o bloco"><Trash2 className="w-4 h-4" /></button>
        </div>
      </div>

      {(b.tipo === 'titulo' || b.tipo === 'texto' || b.tipo === 'rodape') && (
        <div className="cs-grupo">
          <label className="cs-campo-rotulo" htmlFor={`${id}-texto`}>Texto</label>
          <textarea id={`${id}-texto`} className="cs-entrada" rows={b.tipo === 'texto' ? 4 : 2} value={b.texto}
            onChange={e => aoMudar({ texto: e.target.value })} />
        </div>
      )}

      {b.tipo === 'menu' && (
        <div className="cs-grupo">
          <p className="cs-campo-rotulo">Itens do menu</p>
          {b.itens.map((item, n) => (
            <div key={n} className="cs-item">
              <input aria-label={`Texto do item ${n + 1}`} className="cs-entrada" value={item.texto}
                onChange={e => aoMudar({ itens: b.itens.map((x, k) => (k === n ? { ...x, texto: e.target.value } : x)) })} />
              <input aria-label={`Link do item ${n + 1}`} className="cs-entrada" value={item.link}
                onChange={e => aoMudar({ itens: b.itens.map((x, k) => (k === n ? { ...x, link: e.target.value } : x)) })} />
              <button className="cs-bt" aria-label={`Tirar o item ${n + 1}`} onClick={() => aoMudar({ itens: b.itens.filter((_, k) => k !== n) })}>
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          <button className="cs-bt" onClick={() => aoMudar({ itens: [...b.itens, { texto: 'Novo item', link: '#' }] })}>
            <Plus className="w-4 h-4" /> Adicionar item
          </button>
        </div>
      )}

      {b.tipo === 'formulario' && (
        <div className="cs-grupo">
          <p className="cs-campo-rotulo">Campos</p>
          {(Object.keys(NOMES_DOS_CAMPOS) as CampoDoFormulario[]).map(c => (
            <label key={c} className="cs-marcar">
              <input type="checkbox" checked={b.campos.includes(c)}
                onChange={e => aoMudar({
                  campos: e.target.checked
                    ? (Object.keys(NOMES_DOS_CAMPOS) as CampoDoFormulario[]).filter(x => x === c || b.campos.includes(x))
                    : b.campos.filter(x => x !== c),
                })} />
              {NOMES_DOS_CAMPOS[c]}
            </label>
          ))}
          <label className="cs-marcar">
            <input type="checkbox" checked={b.conferirEmail} onChange={e => aoMudar({ conferirEmail: e.target.checked })} />
            Conferir o formato do e-mail
          </label>
          <label className="cs-campo-rotulo" htmlFor={`${id}-aviso`}>Aviso depois do envio</label>
          <input id={`${id}-aviso`} className="cs-entrada" value={b.avisoFinal} placeholder="Nenhum aviso"
            onChange={e => aoMudar({ avisoFinal: e.target.value })} />
          <p className="cs-dica">O aviso abre numa caixinha do navegador quando o envio dá certo.</p>
        </div>
      )}

      <div className="cs-grupo">
        <p className="cs-campo-rotulo">Cor de fundo</p>
        <div className="cs-cores">
          <button className={`cs-cor cs-sem${b.estilo.fundo ? '' : ' ligada'}`} onClick={() => aoMudarEstilo({ fundo: '' })} aria-label="Sem cor de fundo" />
          {CORES.map(c => (
            <button key={c} className={`cs-cor${b.estilo.fundo === c ? ' ligada' : ''}`} style={{ background: c }}
              onClick={() => aoMudarEstilo({ fundo: c })} aria-label={`Fundo ${c}`} />
          ))}
        </div>
        <p className="cs-campo-rotulo">Cor do texto</p>
        <div className="cs-cores">
          {CORES.map(c => (
            <button key={c} className={`cs-cor${b.estilo.texto === c ? ' ligada' : ''}`} style={{ background: c }}
              onClick={() => aoMudarEstilo({ texto: c })} aria-label={`Texto ${c}`} />
          ))}
        </div>
        <p className="cs-campo-rotulo">Alinhamento</p>
        <div className="cs-linha" role="group" aria-label="Alinhamento">
          {([['esquerda', AlignLeft, 'Esquerda'], ['centro', AlignCenter, 'Centro'], ['direita', AlignRight, 'Direita']] as const).map(([v, Icone, nome]) => (
            <button key={v} className={`cs-bt${b.estilo.alinhamento === v ? ' ligado' : ''}`} aria-pressed={b.estilo.alinhamento === v}
              onClick={() => aoMudarEstilo({ alinhamento: v })} title={nome} aria-label={nome}>
              <Icone className="w-4 h-4" />
            </button>
          ))}
        </div>
        <p className="cs-campo-rotulo">Tamanho da letra</p>
        <div className="cs-linha" role="group" aria-label="Tamanho da letra">
          {([['pequeno', 'P'], ['medio', 'M'], ['grande', 'G']] as const).map(([v, rotulo]) => (
            <button key={v} className={`cs-bt${b.estilo.tamanho === v ? ' ligado' : ''}`} aria-pressed={b.estilo.tamanho === v}
              onClick={() => aoMudarEstilo({ tamanho: v })}>{rotulo}</button>
          ))}
        </div>
      </div>
    </>
  );
}

/* ── O código que o construtor escreveu ─────────────────────────────────── */

function CodigoExportado({ arquivos, aberto, aoAbrir }: { arquivos: Arquivos; aberto: string; aoAbrir: (n: string) => void }) {
  const nome = aberto in arquivos ? aberto : 'index.html';
  const linguagem = nome.endsWith('.css') ? 'css' : nome.endsWith('.js') ? 'javascript' : 'html';
  return (
    <div className="cs-codigo ide" onClick={e => e.stopPropagation()}>
      <div className="cs-codigo-abas">
        {Object.keys(arquivos).map(n => (
          <button key={n} className={`cs-codigo-aba${n === nome ? ' ativa' : ''}`} onClick={() => aoAbrir(n)}>{n}</button>
        ))}
        <span className="cs-codigo-nota">Só de leitura: quem escreve este código é o construtor.</span>
      </div>
      <EditorDeCodigo codigo={arquivos[nome]} rotulo={nome} linguagem={linguagem} somenteLeitura aoMudar={() => {}} />
    </div>
  );
}

/* Superfície clara: a página do construtor é branca, e diz a própria cor. */
const CSS_DO_CONSTRUTOR = `
.cs { position: absolute; inset: 0; display: flex; flex-direction: column; background: #F3F4F6; color: #1F2A24; font: 13px/1.4 system-ui, sans-serif; }
.cs-abas { display: flex; gap: 2px; padding: 6px 8px 0; background: #DADDE2; flex: none; }
.cs-aba { display: inline-flex; align-items: center; gap: 6px; padding: 6px 14px; border: 0; border-radius: 8px 8px 0 0; background: #C9CDD3; color: #1F2A24; cursor: pointer; max-width: 260px; }
.cs-aba.ativa { background: #FFFFFF; }
.cs-app { flex: 1; min-height: 0; display: flex; flex-direction: column; position: relative; background: #FFFFFF; }
.cs-topo { display: flex; align-items: center; gap: 12px; padding: 8px 12px; border-bottom: 1px solid #E2E5E9; flex-wrap: wrap; }
.cs-marca { font-weight: 700; color: #2F6F9F; }
.cs-nome { color: #1F2A24; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 260px; }
.cs-salvo { color: #5B6670; font-size: 12px; }
.cs-topo-botoes { margin-left: auto; display: flex; gap: 6px; flex-wrap: wrap; }
.cs-bt { display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px; border: 1px solid #C9CDD3; border-radius: 6px; background: #FFFFFF; color: #1F2A24; cursor: pointer; font: inherit; }
.cs-bt:hover { background: #F0F2F5; }
.cs-bt.ligado { background: #E3EEF7; border-color: #2F6F9F; }
.cs-bt.cs-principal { background: #2F6F9F; border-color: #2F6F9F; color: #FFFFFF; }
.cs-bt.cs-principal:hover { background: #245A82; }
.cs-bt:focus-visible, .cs-peca:focus-visible, .cs-bloco:focus-visible, .cs-cor:focus-visible { outline: 2px solid #2F6F9F; outline-offset: 2px; }
.cs-corpo { flex: 1; min-height: 0; display: grid; grid-template-columns: 180px 1fr 260px; }
.cs-lateral, .cs-props { overflow-y: auto; padding: 10px; background: #FAFAFB; }
.cs-lateral { border-right: 1px solid #E2E5E9; display: flex; flex-direction: column; gap: 6px; }
.cs-props { border-left: 1px solid #E2E5E9; }
.cs-rotulo { font-weight: 700; margin: 0 0 4px; color: #1F2A24; }
.cs-peca { display: flex; align-items: center; gap: 8px; padding: 8px; border: 1px solid #D5D9DE; border-radius: 6px; background: #FFFFFF; color: #1F2A24; cursor: pointer; font: inherit; text-align: left; }
.cs-peca:hover { border-color: #2F6F9F; }
.cs-mais { margin-left: auto; color: #5B6670; }
.cs-dica { color: #5B6670; font-size: 12px; margin: 4px 0 0; }
.cs-mesa { overflow: auto; padding: 18px; background: #E9ECEF; }
.cs-pagina { max-width: 760px; min-height: 100%; margin: 0 auto; background: #FFFFFF; box-shadow: 0 1px 4px rgba(0,0,0,.15); font-family: Arial, sans-serif; }
.cs-vazia { padding: 40px 24px; color: #5B6670; text-align: center; }
.cs-bloco { position: relative; padding: 12px 16px; outline: 1px dashed transparent; cursor: pointer; }
.cs-bloco:hover { outline-color: #9DB7CC; }
.cs-bloco.escolhido { outline: 2px solid #2F6F9F; }
.cs-etiqueta { position: absolute; top: 0; right: 0; font: 11px system-ui, sans-serif; background: #2F6F9F; color: #FFFFFF; padding: 1px 6px; display: none; }
.cs-bloco.escolhido .cs-etiqueta, .cs-bloco:hover .cs-etiqueta { display: block; }
.cs-menu { display: flex; gap: 16px; list-style: none; margin: 0; padding: 0; }
.cs-link { color: inherit; text-decoration: underline; }
/* A plataforma pinta h1..h4 de quase branco, que está certo no aplicativo
   escuro e some nesta página branca: o bloco diz a cor, e o título a herda. */
.cs-h1 { font-size: 1em; margin: 0; font-weight: 700; color: inherit; }
.cs-p { margin: 0; color: inherit; }
.cs-bloco footer { margin: 0; color: inherit; }
.cs-form { display: grid; gap: 6px; max-width: 420px; text-align: left; }
.cs-form label { display: grid; gap: 2px; font-size: 14px; }
.cs-campo { display: block; height: 26px; border: 1px solid #A9B0B8; border-radius: 3px; background: #FFFFFF; }
.cs-campo-alto { height: 60px; }
.cs-enviar { justify-self: start; padding: 4px 14px; border: 1px solid #767676; border-radius: 3px; background: #EFEFEF; font-size: 14px; color: #1F2A24; }
.cs-grupo { display: flex; flex-direction: column; gap: 6px; padding-bottom: 12px; margin-bottom: 12px; border-bottom: 1px solid #E2E5E9; }
.cs-campo-rotulo { font-size: 12px; color: #3F4A54; font-weight: 600; margin: 4px 0 0; }
.cs-entrada { width: 100%; padding: 5px 7px; border: 1px solid #C9CDD3; border-radius: 5px; font: inherit; color: #1F2A24; background: #FFFFFF; }
.cs-entrada:focus { outline: 2px solid #2F6F9F; outline-offset: 0; }
.cs-linha { display: flex; gap: 6px; flex-wrap: wrap; }
.cs-item { display: grid; grid-template-columns: 1fr 1fr auto; gap: 4px; }
.cs-marcar { display: flex; align-items: center; gap: 6px; color: #1F2A24; }
.cs-cores { display: flex; gap: 6px; flex-wrap: wrap; }
.cs-cor { width: 24px; height: 24px; border-radius: 50%; border: 1px solid #A9B0B8; cursor: pointer; }
.cs-cor.ligada { box-shadow: 0 0 0 2px #FFFFFF, 0 0 0 4px #2F6F9F; }
.cs-sem { background: linear-gradient(135deg, #FFFFFF 45%, #C0392B 45%, #C0392B 55%, #FFFFFF 55%); }
.cs-codigo { display: flex; flex-direction: column; height: 100%; min-height: 360px; background: #1E1E1E; border-radius: 6px; overflow: hidden; }
.cs-codigo-abas { display: flex; align-items: center; gap: 2px; background: #252526; padding: 4px; flex-wrap: wrap; }
.cs-codigo-aba { background: #2D2D2D; color: #CCCCCC; border: 0; padding: 4px 10px; cursor: pointer; font: 12px system-ui, sans-serif; }
.cs-codigo-aba.ativa { background: #1E1E1E; color: #FFFFFF; }
.cs-codigo-nota { margin-left: auto; color: #B0B0B0; font-size: 12px; padding: 0 8px; }
.cs-veu { position: absolute; inset: 0; background: rgba(0,0,0,.35); display: grid; place-items: center; z-index: 50; }
.cs-dialogo { width: min(440px, calc(100% - 32px)); background: #FFFFFF; color: #1F2A24; border-radius: 10px; padding: 16px; box-shadow: 0 8px 30px rgba(0,0,0,.3); display: flex; flex-direction: column; gap: 8px; }
.cs-dialogo-topo { display: flex; align-items: center; justify-content: space-between; }
.cs-x { background: none; border: 0; cursor: pointer; color: #1F2A24; }
.cs-pasta { font-family: ui-monospace, 'Cascadia Code', Consolas, monospace; font-variant-ligatures: none; font-size: 12px; background: #F3F4F6; padding: 4px 6px; border-radius: 4px; overflow-wrap: anywhere; }
.cs-arquivos { margin: 0; padding-left: 18px; }
.cs-conferindo { color: #5B6670; font-size: 12px; }
.cs-dialogo-botoes { display: flex; justify-content: flex-end; gap: 8px; }
.cs-navegador { flex: 1; min-height: 0; display: flex; flex-direction: column; background: #FFFFFF; }
.cs-barra { display: flex; align-items: center; gap: 8px; padding: 6px 8px; background: #F1F3F4; border-bottom: 1px solid #DADCE0; }
.cs-recarregar { background: none; border: 0; cursor: pointer; color: #3C4043; display: grid; place-items: center; }
.cs-endereco { flex: 1; min-width: 0; display: flex; align-items: center; gap: 6px; background: #FFFFFF; border-radius: 14px; padding: 4px 12px; color: #3C4043; font-size: 12px; }
.cs-navegador iframe { flex: 1; min-height: 0; width: 100%; border: 0; background: #FFFFFF; }
@media (max-width: 899px) {
  .cs-corpo { grid-template-columns: 1fr; grid-template-rows: auto 1fr auto; overflow-y: auto; }
  .cs-lateral { flex-direction: row; flex-wrap: wrap; border-right: 0; border-bottom: 1px solid #E2E5E9; }
  .cs-lateral .cs-dica, .cs-lateral .cs-rotulo { width: 100%; }
  .cs-props { border-left: 0; border-top: 1px solid #E2E5E9; }
  .cs-mesa { min-height: 320px; padding: 10px; }
}
`;
