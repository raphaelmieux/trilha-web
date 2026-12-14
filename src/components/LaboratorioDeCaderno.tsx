import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown, ArrowUp, CheckCircle2, FastForward, Play, Plus, RotateCcw, RotateCw, Scissors, Square,
} from 'lucide-react';
import LaboratorioEmTelaCheia from './LaboratorioEmTelaCheia';
import { CSS_IDE, EditorDeCodigo } from '../labs/ide';
import { CSS_DO_JUPYTER, MarkdownDoCaderno, SaidaDaCelulaDeCodigo } from '../labs/jupyter';
import { celula, saidaVelha, type CelulaDoCaderno, type TipoDeCelula } from '../labs/cadernoDeAnalise';
import { NucleoNoWorker, type Nucleo } from '../labs/cadernoRuntime';
import type { ArquivoDoCaderno } from '../labs/nucleoDoCaderno';
import {
  caminhoNoCaderno, faltasDaProposta, impressaoDoCaderno, LICOES_DA_CC_BE004, perguntaDaProposta,
  type ArquivoDeDados, type ContextoDoCaderno, type LicaoDaCcBe004, type RegistroDoCaderno,
} from '../labs/metasDaCcBe004';
import { lerRascunho, descartarRascunho } from '../lib/rascunho';
import { useRascunhoLocal } from '../hooks/useRascunhoLocal';
import { useMontado } from '../hooks/useMontado';
import type { Vereda } from '../curriculum/veredas';

/**
 * O laboratório da CC-BE004: um caderno do Jupyter, com o pandas de verdade.
 *
 * ── O caderno se usa como o Jupyter ──────────────────────────────────────
 * Duas maneiras de estar numa célula, como lá: editando (o texto recebe as
 * teclas, a barra fica verde) e comandando (a célula escolhida, a barra
 * azul). Shift + Enter roda e desce; Esc sai da edição; no modo de comando,
 * A e B abrem célula acima e abaixo, D D apaga, M vira Markdown e Y volta a
 * código. São as teclas que o desbravador vai encontrar no Colab e no VS
 * Code, e um caderno que só andasse pelo mouse ensinaria outro programa.
 *
 * ── A saída fica, e envelhece ────────────────────────────────────────────
 * A saída guardada na célula é a da última execução. Mudar o código não a
 * apaga: ela fica esmaecida até a célula rodar de novo. Reiniciar o núcleo
 * também não a apaga, e esvazia as variáveis — a tela fica mostrando um
 * caderno que o núcleo de agora não conhece, como no Jupyter, e por isso o
 * "Reiniciar e executar tudo" é a prova de que ele funciona inteiro.
 *
 * ── O que se confere ─────────────────────────────────────────────────────
 * Depois de cada célula, o núcleo responde às perguntas da lição sobre o
 * espaço de nomes de agora; as tarefas leem essas respostas, as saídas
 * guardadas e o registro do que só existe fazendo. O que cada uma cobra está
 * em `metasDaCcBe004.ts`.
 */

interface Guardado {
  celulas: { id: string; tipo: TipoDeCelula; fonte: string }[];
  registro: RegistroDoCaderno;
}

type EstadoDoNucleo = 'iniciando' | 'ocioso' | 'ocupado';

const lerDado = async (arquivo: ArquivoDeDados): Promise<ArquivoDoCaderno> => {
  const r = await fetch(`${import.meta.env.BASE_URL}assets/dados/ibge/${arquivo}`);
  if (!r.ok) throw new Error(`não foi possível baixar ${arquivo}`);
  if (arquivo.endsWith('.db')) {
    const bytes = new Uint8Array(await r.arrayBuffer());
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return { base64: btoa(bin) };
  }
  return r.text();
};

export default function LaboratorioDeCaderno({
  vereda, licao, userId, aoVencer, aoSair, criarNucleo, carregarDado,
}: {
  vereda: Vereda;
  licao: { id: string; titulo: string; licao: LicaoDaCcBe004 };
  userId: string;
  aoVencer: () => Promise<void> | void;
  aoSair: () => void;
  /** Quem roda o Python: o worker no navegador, o Pyodide da mesma thread nas travas. */
  criarNucleo?: () => Nucleo;
  /** Quem traz os arquivos do IBGE: o servidor no navegador, o disco nas travas. */
  carregarDado?: (a: ArquivoDeDados) => Promise<ArquivoDoCaderno>;
}) {
  const definicao = LICOES_DA_CC_BE004[licao.licao];
  const chave = `${vereda.code}-${licao.id}`;
  const montado = useMontado();

  const [guardado] = useState(() => {
    const g = lerRascunho<Guardado>(userId, chave)?.conteudo;
    return g && typeof g === 'object' && Array.isArray(g.celulas) ? g : null;
  });
  const [celulas, setCelulas] = useState<CelulaDoCaderno[]>(() =>
    guardado ? guardado.celulas.map(c => celula(c.tipo, c.fonte, c.id)) : definicao.partida.map(c => ({ ...c })));
  const [registro, setRegistro] = useState<RegistroDoCaderno>(() => guardado?.registro ?? {});
  const [respostas, setRespostas] = useState<Record<string, unknown>>({});
  const [escolhida, setEscolhida] = useState(0);
  const [modo, setModo] = useState<'comando' | 'edicao'>('comando');
  /* As células de texto que estão desenhadas, e não abertas para editar. */
  const [desenhadas, setDesenhadas] = useState<Set<string>>(() => new Set(
    (guardado ? guardado.celulas : definicao.partida).filter(c => c.tipo === 'texto').map(c => c.id)));
  const [estado, setEstado] = useState<EstadoDoNucleo>('iniciando');
  const [rodando, setRodando] = useState<string | null>(null);
  const [aviso, setAviso] = useState(guardado
    ? 'Seu caderno voltou como você deixou. O núcleo é novo: rode as células de novo, de cima para baixo.' : '');
  const [reinicio, setReinicio] = useState('');
  const [pasta, setPasta] = useState<{ nome: string; bytes: number }[]>([]);
  const [devolvida, setDevolvida] = useState<string[]>([]);
  const [entregue, setEntregue] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);

  const paraGuardar = useMemo<Guardado>(() => ({
    celulas: celulas.map(c => ({ id: c.id, tipo: c.tipo, fonte: c.fonte })),
    registro,
  }), [celulas, registro]);
  useRascunhoLocal(userId, chave, paraGuardar, !entregue);

  /* ── O núcleo ────────────────────────────────────────────────────────── */

  const nucleo = useRef<Nucleo | null>(null);
  const celulasRef = useRef(celulas);
  celulasRef.current = celulas;

  useEffect(() => {
    const n = (criarNucleo ?? (() => new NucleoNoWorker()))();
    nucleo.current = n;
    let vivo = true;
    void (async () => {
      try {
        const arquivos: Record<string, ArquivoDoCaderno> = {};
        for (const a of definicao.dados) arquivos[caminhoNoCaderno(a)] = await (carregarDado ?? lerDado)(a);
        await n.gravar(arquivos);
        const itens = await n.pasta();
        if (!vivo) return;
        setPasta(itens);
        setEstado('ocioso');
      } catch (e) {
        if (vivo) setAviso(`Os dados da lição não puderam ser carregados: ${String((e as Error)?.message ?? e)}`);
      }
    })();
    return () => { vivo = false; n.encerrar(); nucleo.current = null; };
  }, [definicao, criarNucleo, carregarDado]);

  const perguntar = useCallback(async () => {
    const n = nucleo.current;
    if (!n) return;
    const [r, p] = await Promise.all([n.perguntar(definicao.perguntas), n.pasta()]);
    if (!montado.current) return;
    setRespostas(r);
    setPasta(p);
  }, [definicao.perguntas, montado]);

  /** Roda uma célula de código; devolve se terminou sem erro. */
  const rodarCodigo = useCallback(async (id: string): Promise<boolean> => {
    const n = nucleo.current;
    const c = celulasRef.current.find(x => x.id === id);
    if (!n || !c) return false;
    setRodando(id);
    setEstado('ocupado');
    setRegistro(r => (r.primeiraExecucaoEm === undefined ? { ...r, primeiraExecucaoEm: Date.now() } : r));
    const fonte = c.fonte;
    const r = await n.rodar(fonte);
    if (!montado.current) return false;
    setRodando(null);
    setEstado('ocioso');
    if (!r.ok) {
      setReinicio(r.mensagem);
      if (r.reiniciado) setCelulas(cs => cs.map(x => ({ ...x, n: null })));
      await perguntar();
      return false;
    }
    setReinicio('');
    setCelulas(cs => cs.map(x => (x.id === id ? { ...x, saidas: r.resultado.saidas, n: r.resultado.n, rodouCom: fonte } : x)));
    await perguntar();
    return r.resultado.ok;
  }, [montado, perguntar]);

  /** Roda a célula: a de texto vira texto desenhado, a de código vai ao núcleo. */
  const rodar = useCallback(async (indice: number) => {
    const c = celulasRef.current[indice];
    if (!c) return;
    if (c.tipo === 'texto') {
      setDesenhadas(d => new Set(d).add(c.id));
      return;
    }
    await rodarCodigo(c.id);
  }, [rodarCodigo]);

  const reiniciar = async () => {
    const n = nucleo.current;
    if (!n) return;
    setEstado('ocupado');
    await n.reiniciar();
    if (!montado.current) return;
    setEstado('ocioso');
    setReinicio('');
    setCelulas(cs => cs.map(x => ({ ...x, n: null })));
    await perguntar();
  };

  const interromper = () => {
    /* Sem SharedArrayBuffer, interromper é encerrar o worker: a célula
       parada recebe o aviso, e o núcleo seguinte nasce limpo. */
    nucleo.current?.encerrar();
  };

  const reiniciarEExecutarTudo = async () => {
    const impressao = impressaoDoCaderno(celulasRef.current);
    await reiniciar();
    let limpo = true;
    for (const c of celulasRef.current) {
      if (c.tipo === 'texto') { setDesenhadas(d => new Set(d).add(c.id)); continue; }
      const ok = await rodarCodigo(c.id);
      if (!montado.current) return;
      if (!ok) { limpo = false; break; }
    }
    if (limpo && impressao === impressaoDoCaderno(celulasRef.current)) {
      setRegistro(r => ({ ...r, tudoLimpoCom: impressao }));
    }
  };

  /* ── Mexer nas células ───────────────────────────────────────────────── */

  const mudarFonte = (id: string, fonte: string) =>
    setCelulas(cs => cs.map(c => (c.id === id ? { ...c, fonte } : c)));

  const inserir = (onde: number, tipo: TipoDeCelula = 'codigo') => {
    const nova = celula(tipo, '');
    setCelulas(cs => [...cs.slice(0, onde), nova, ...cs.slice(onde)]);
    setEscolhida(onde);
    return nova;
  };

  const apagar = (i: number) => {
    setCelulas(cs => (cs.length === 1 ? [celula('codigo', '')] : cs.filter((_, j) => j !== i)));
    setEscolhida(e => Math.max(0, Math.min(e, celulasRef.current.length - 2)));
  };

  const mover = (i: number, passo: -1 | 1) => {
    const j = i + passo;
    if (j < 0 || j >= celulasRef.current.length) return;
    setCelulas(cs => {
      const n = [...cs];
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
    setEscolhida(j);
  };

  const trocarTipo = (i: number, tipo: TipoDeCelula) => {
    setCelulas(cs => cs.map((c, j) => (j === i && c.tipo !== tipo ? { ...c, tipo, saidas: [], n: null, rodouCom: undefined } : c)));
    const id = celulasRef.current[i]?.id;
    if (id) setDesenhadas(d => { const n = new Set(d); n.delete(id); return n; });
  };

  /* ── O teclado ───────────────────────────────────────────────────────── */

  const folha = useRef<HTMLDivElement>(null);
  const focarCelula = (i: number, editar: boolean) => {
    requestAnimationFrame(() => {
      const el = folha.current?.querySelectorAll<HTMLElement>('.jp-celula')[i];
      if (!el) return;
      const alvo = editar ? el.querySelector<HTMLElement>('textarea') : el;
      alvo?.focus();
      el.scrollIntoView?.({ block: 'nearest' });
    });
  };

  const editar = (i: number) => {
    const c = celulasRef.current[i];
    if (c?.tipo === 'texto') setDesenhadas(d => { const n = new Set(d); n.delete(c.id); return n; });
    setEscolhida(i);
    setModo('edicao');
    focarCelula(i, true);
  };

  const rodarEDescer = async (i: number) => {
    const ultima = i === celulasRef.current.length - 1;
    void rodar(i);
    if (ultima) inserir(i + 1);
    setEscolhida(i + 1);
    setModo(ultima ? 'edicao' : 'comando');
    focarCelula(i + 1, ultima);
  };

  const ultimaTecla = useRef<{ tecla: string; em: number } | null>(null);
  const aoTeclar = (e: React.KeyboardEvent<HTMLDivElement>, i: number) => {
    if (e.key === 'Enter' && e.shiftKey) { e.preventDefault(); void rodarEDescer(i); return; }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void rodar(i); setModo('comando'); focarCelula(i, false); return; }
    if (e.key === 'Enter' && e.altKey) {
      e.preventDefault();
      void rodar(i);
      inserir(i + 1);
      setModo('edicao');
      focarCelula(i + 1, true);
      return;
    }
    if (e.key === 'Escape') { e.preventDefault(); setModo('comando'); focarCelula(i, false); return; }
    if (modo === 'edicao' && (e.target as HTMLElement).tagName === 'TEXTAREA') return;

    /* Daqui para baixo, o modo de comando: as teclas são da célula, e não do texto. */
    const k = e.key.toLowerCase();
    const repetida = ultimaTecla.current?.tecla === k && Date.now() - ultimaTecla.current.em < 700;
    ultimaTecla.current = { tecla: k, em: Date.now() };
    if (e.key === 'Enter') { e.preventDefault(); editar(i); return; }
    if (e.key === 'ArrowUp' || k === 'k') { e.preventDefault(); const j = Math.max(0, i - 1); setEscolhida(j); focarCelula(j, false); return; }
    if (e.key === 'ArrowDown' || k === 'j') {
      e.preventDefault();
      const j = Math.min(celulasRef.current.length - 1, i + 1);
      setEscolhida(j);
      focarCelula(j, false);
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (k === 'a') { e.preventDefault(); inserir(i); focarCelula(i, false); return; }
    if (k === 'b') { e.preventDefault(); inserir(i + 1); focarCelula(i + 1, false); return; }
    if (k === 'm') { e.preventDefault(); trocarTipo(i, 'texto'); return; }
    if (k === 'y') { e.preventDefault(); trocarTipo(i, 'codigo'); return; }
    if (k === 'd' && repetida) { e.preventDefault(); ultimaTecla.current = null; apagar(i); focarCelula(Math.max(0, i - 1), false); }
  };

  /* ── As tarefas ──────────────────────────────────────────────────────── */

  const ctx = useMemo<ContextoDoCaderno>(() => ({ celulas, respostas, registro }), [celulas, respostas, registro]);
  const tarefas = useMemo(() => definicao.metas.map(m => {
    const feita = m.feita(ctx);
    return { id: m.id, titulo: m.titulo, passos: m.passos, feita, detalhe: feita ? undefined : m.motivo?.(ctx) };
  }), [definicao.metas, ctx]);
  const faltam = tarefas.filter(t => !t.feita).length;

  const pedirAprovacao = () => {
    const faltas = faltasDaProposta(celulasRef.current);
    setDevolvida(faltas);
    if (faltas.length) return;
    setRegistro(r => ({ ...r, aprovacao: { em: Date.now(), pergunta: perguntaDaProposta(celulasRef.current) } }));
  };

  const entregar = async () => {
    setSalvando(true);
    await aoVencer();
    if (!montado.current) return;
    descartarRascunho(userId, chave);
    setSalvando(false);
    setEntregue(true);
  };

  const recomecar = async () => {
    setCelulas(definicao.partida.map(c => ({ ...c })));
    setDesenhadas(new Set(definicao.partida.filter(c => c.tipo === 'texto').map(c => c.id)));
    setRegistro({});
    setDevolvida([]);
    setEscolhida(0);
    setAviso('');
    await reiniciar();
  };

  if (entregue) {
    return (
      <div className="card p-8 text-center">
        <CheckCircle2 className="w-16 h-16 mx-auto mb-4" style={{ color: 'var(--color-success)' }} />
        <h1 className="text-2xl font-bold mb-2">{licao.titulo} — vencido!</h1>
        <p className="mb-6" style={{ color: 'var(--color-text-muted)' }}>O caderno faz o que devia.</p>
        <button onClick={aoSair} className="btn-primary">Voltar para a vereda</button>
      </div>
    );
  }

  const aprovacao = registro.aprovacao;
  const acoes = (
    <div className="flex flex-col gap-2">
      {definicao.pedeAprovacao && (
        <div className="flex flex-col gap-1.5 text-sm">
          <button onClick={pedirAprovacao} className="btn-secondary w-full">
            {aprovacao ? 'Pedir aprovação de novo' : 'Pedir aprovação da proposta'}
          </button>
          {devolvida.length > 0 && (
            <div role="status">
              <p className="font-semibold">O examinador devolveu a proposta</p>
              <ul className="list-disc ml-4">{devolvida.map(f => <li key={f}>{f}</li>)}</ul>
            </div>
          )}
          {aprovacao && devolvida.length === 0 && (
            <p role="status">Proposta aprovada: “{aprovacao.pergunta}”</p>
          )}
        </div>
      )}
      <button onClick={entregar} disabled={faltam > 0 || salvando} className="btn-primary w-full disabled:opacity-50">
        {salvando ? 'Salvando…' : faltam === 0 ? 'Concluir a lição' : `Faltam ${faltam}`}
      </button>
      <button onClick={() => void recomecar()} className="btn-ghost w-full text-sm inline-flex items-center justify-center gap-1.5">
        <RotateCcw className="w-3.5 h-3.5" /> Recomeçar do zero
      </button>
    </div>
  );

  const atual = celulas[escolhida];
  const ocupado = estado !== 'ocioso';
  const MENUS: { nome: string; itens: { rotulo: string; tecla?: string; fazer: () => void }[] }[] = [
    { nome: 'Editar', itens: [
      { rotulo: 'Inserir célula abaixo', tecla: 'B', fazer: () => inserir(escolhida + 1) },
      { rotulo: 'Inserir célula acima', tecla: 'A', fazer: () => inserir(escolhida) },
      { rotulo: 'Apagar célula', tecla: 'D, D', fazer: () => apagar(escolhida) },
      { rotulo: 'Mover célula para cima', fazer: () => mover(escolhida, -1) },
      { rotulo: 'Mover célula para baixo', fazer: () => mover(escolhida, 1) },
    ] },
    { nome: 'Executar', itens: [
      { rotulo: 'Executar a célula e descer', tecla: 'Shift+Enter', fazer: () => void rodarEDescer(escolhida) },
      { rotulo: 'Executar a célula', tecla: 'Ctrl+Enter', fazer: () => void rodar(escolhida) },
      { rotulo: 'Executar todas as células', fazer: () => void (async () => {
        for (let i = 0; i < celulasRef.current.length; i++) await rodar(i);
      })() },
    ] },
    { nome: 'Núcleo', itens: [
      { rotulo: 'Interromper o núcleo', fazer: interromper },
      { rotulo: 'Reiniciar o núcleo', fazer: () => void reiniciar() },
      { rotulo: 'Reiniciar e executar tudo', fazer: () => void reiniciarEExecutarTudo() },
    ] },
  ];

  return (
    <LaboratorioEmTelaCheia trilha={vereda.code} voltarPara={`/vereda/${vereda.code}`} titulo={licao.titulo}
      programa="jupyter" tarefas={tarefas} aviso={aviso} acoes={acoes} rodape={24}>
      <style>{CSS_IDE}</style>
      <style>{CSS_DO_JUPYTER}</style>
      <div className="jp">
        <nav className="jp-menu" aria-label="Menus do caderno">
          {['Arquivo', ...MENUS.map(m => m.nome), 'Exibir', 'Ajuda'].map(nome => {
            const m = MENUS.find(x => x.nome === nome);
            return (
              <div key={nome} style={{ position: 'relative' }}>
                <button aria-expanded={menu === nome} aria-haspopup={m ? 'menu' : undefined}
                  onClick={() => (m ? setMenu(menu === nome ? null : nome)
                    : setAviso(`O menu ${nome} existe no Jupyter de verdade, mas não faz parte deste exercício.`))}>
                  {nome}
                </button>
                {m && menu === nome && (
                  <div className="jp-menu-lista" role="menu" style={{ top: '100%', left: 0 }}>
                    {m.itens.map(it => (
                      <button key={it.rotulo} role="menuitem" onClick={() => { setMenu(null); it.fazer(); }}>
                        <span>{it.rotulo}</span>{it.tecla && <kbd>{it.tecla}</kbd>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
        <div className="jp-corpo">
          <aside className="jp-lateral" aria-label="Arquivos">
            <h2>Arquivos</h2>
            {pasta.map(a => (
              <div key={a.nome} className="jp-arquivo"><span>{a.nome}</span><span>{tamanho(a.bytes)}</span></div>
            ))}
          </aside>
          <div className="jp-principal">
            <div className="jp-abas"><span className="jp-aba">{definicao.arquivo}</span></div>
            <div className="jp-ferramentas" role="toolbar" aria-label="Ferramentas do caderno">
              <button title="Inserir uma célula abaixo (B)" aria-label="Inserir uma célula abaixo" onClick={() => inserir(escolhida + 1)}>
                <Plus className="w-4 h-4" />
              </button>
              <button title="Apagar a célula (D, D)" aria-label="Apagar a célula" onClick={() => apagar(escolhida)}>
                <Scissors className="w-4 h-4" />
              </button>
              <button title="Mover para cima" aria-label="Mover a célula para cima" onClick={() => mover(escolhida, -1)}>
                <ArrowUp className="w-4 h-4" />
              </button>
              <button title="Mover para baixo" aria-label="Mover a célula para baixo" onClick={() => mover(escolhida, 1)}>
                <ArrowDown className="w-4 h-4" />
              </button>
              <button title="Executar a célula e descer (Shift+Enter)" aria-label="Executar a célula" disabled={estado === 'iniciando'}
                onClick={() => void rodarEDescer(escolhida)}>
                <Play className="w-4 h-4" />
              </button>
              <button title="Interromper o núcleo" aria-label="Interromper o núcleo" disabled={estado !== 'ocupado'} onClick={interromper}>
                <Square className="w-4 h-4" />
              </button>
              <button title="Reiniciar o núcleo" aria-label="Reiniciar o núcleo" disabled={ocupado} onClick={() => void reiniciar()}>
                <RotateCw className="w-4 h-4" />
              </button>
              <button title="Reiniciar e executar tudo" aria-label="Reiniciar e executar tudo" disabled={ocupado}
                onClick={() => void reiniciarEExecutarTudo()}>
                <FastForward className="w-4 h-4" />
              </button>
              <select aria-label="Tipo da célula" value={atual?.tipo ?? 'codigo'}
                onChange={e => trocarTipo(escolhida, e.target.value as TipoDeCelula)}>
                <option value="codigo">Código</option>
                <option value="texto">Markdown</option>
              </select>
              <span className="jp-nucleo" aria-live="polite">
                Python 3 (Pyodide)
                <span className="jp-nucleo-luz" data-estado={estado}
                  aria-label={estado === 'ocupado' ? 'Núcleo ocupado' : estado === 'iniciando' ? 'Núcleo iniciando' : 'Núcleo ocioso'} />
              </span>
            </div>
            <div className="jp-folha" ref={folha}>
              {celulas.map((c, i) => {
                const eEscolhida = i === escolhida;
                const editando = eEscolhida && modo === 'edicao';
                const desenhada = c.tipo === 'texto' && desenhadas.has(c.id) && !editando;
                return (
                  <div key={c.id} className="jp-celula" tabIndex={-1} data-escolhida={eEscolhida} data-modo={modo}
                    aria-label={`Célula ${i + 1}, ${c.tipo === 'codigo' ? 'código' : 'Markdown'}`}
                    onKeyDownCapture={e => aoTeclar(e, i)}
                    onMouseDown={() => { if (!eEscolhida) setEscolhida(i); }}
                    onFocus={e => {
                      setEscolhida(i);
                      setModo((e.target as HTMLElement).tagName === 'TEXTAREA' ? 'edicao' : 'comando');
                    }}
                    onDoubleClick={() => { if (desenhada) editar(i); }}>
                    <div className="jp-linha">
                      <div className="jp-prompt">
                        {c.tipo === 'codigo' ? `In [${rodando === c.id ? '*' : c.n ?? ' '}]:` : ''}
                      </div>
                      {desenhada ? (
                        c.fonte.trim()
                          ? <MarkdownDoCaderno fonte={c.fonte} />
                          : <div className="jp-md jp-md-vazio">Célula de texto vazia: dois cliques para escrever.</div>
                      ) : (
                        <div className="jp-entrada ide-claro">
                          <EditorDeCodigo codigo={c.fonte} rotulo={`Célula ${i + 1}`}
                            linguagem={c.tipo === 'codigo' ? 'python' : 'texto'} aoMudar={t => mudarFonte(c.id, t)} />
                        </div>
                      )}
                    </div>
                    {c.tipo === 'codigo' && c.saidas.length > 0 && (
                      <div className="jp-saidas" data-velha={saidaVelha(c)}>
                        {c.saidas.map((s, j) => <SaidaDaCelulaDeCodigo key={j} saida={s} n={c.n} />)}
                      </div>
                    )}
                  </div>
                );
              })}
              {reinicio && <p className="jp-aviso-reinicio" role="alert">{reinicio}</p>}
            </div>
          </div>
        </div>
        <div className="jp-status">
          <span>{modo === 'edicao' ? 'Modo: edição' : 'Modo: comando'}</span>
          <span>{`Célula ${escolhida + 1} de ${celulas.length}`}</span>
          <span>{estado === 'iniciando' ? 'Núcleo iniciando…' : estado === 'ocupado' ? 'Núcleo ocupado' : 'Núcleo ocioso'}</span>
        </div>
      </div>
    </LaboratorioEmTelaCheia>
  );
}

function tamanho(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
