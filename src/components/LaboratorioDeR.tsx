import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Play, RotateCcw, Save } from 'lucide-react';
import LaboratorioEmTelaCheia from './LaboratorioEmTelaCheia';
import { CSS_IDE, EditorDeCodigo } from '../labs/ide';
import {
  AbasDoPainel, CLASSE_DO_EDITOR, ConsoleDoR, CSS_DO_RSTUDIO, DialogoNovaTabela, PainelDeArquivos, PainelDeGraficos,
  PainelDoAmbiente, VisualizadorDeDados, type AbaDoRstudio, type GraficoNaTela,
} from '../labs/rstudioJanela';
import { nomeDeArquivoDeDados, trechoParaRodar } from '../labs/rstudio';
import type { ItemDoAmbiente, LinhaDoConsole, MetricasDoGrafico, RespostaDoR, SessaoDoR, TabelaVista } from '../labs/nucleoDoR';
import {
  arquivosDaLicao, caminhoNoProjeto, LICOES_DA_CC_BE005, terminouSemErro,
  type ArquivoDoIbge, type ContextoDoR, type LicaoDaCcBe005, type RegistroDoR,
} from '../labs/metasDaCcBe005';
import { descartarRascunho, lerRascunho } from '../lib/rascunho';
import { useRascunhoLocal } from '../hooks/useRascunhoLocal';
import { useMontado } from '../hooks/useMontado';
import type { Vereda } from '../curriculum/veredas';

/**
 * O laboratório da CC-BE005: o RStudio, com o R de verdade.
 *
 * ── Dois jeitos de rodar, e os dois existem ──────────────────────────────
 * Ctrl+Enter manda ao console a instrução em que o cursor está e desce, que é
 * como se explora: uma linha, olha o resultado, a próxima. O Source roda o
 * script inteiro do começo, que é a prova de que ele funciona sozinho — o que
 * só rodou aos pedaços, numa ordem que ninguém anotou, não é análise que outra
 * pessoa consiga refazer. As tarefas de "deixar reproduzível" pedem o Source
 * limpo do script de agora: mexer nele depois desfaz a prova.
 *
 * ── O console é o do R ───────────────────────────────────────────────────
 * O que aparece nele é o que o R escreveu, com o "+ " da linha que continua e
 * o erro com as palavras dele. A sessão está em `nucleoDoR.ts`; aqui só se
 * decide o que mandar e onde mostrar o que voltou.
 *
 * ── Os dados da pessoa ───────────────────────────────────────────────────
 * O Upload do painel Files grava o CSV na pasta dados/, e a Nova tabela grava
 * o que se digitou. Os dois viram arquivo: quem os lê é o `read.csv()` que a
 * pessoa escreve. Um nome igual ao de um arquivo da lição é recusado, senão o
 * Censo do exercício seria trocado pelo arquivo de alguém.
 */

interface Guardado {
  arquivos: Record<string, string>;
  registro: RegistroDoR;
}

type Estado = 'iniciando' | 'ocioso' | 'ocupado';

const DADOS_DO_IBGE: ArquivoDoIbge[] = ['municipios.csv', 'censo2022.csv', 'pib_municipios.csv'];
const TAMANHO_MAXIMO = 5 * 1024 * 1024;
const LINHAS_NA_TELA = 2000;

const baixarDado = async (arquivo: ArquivoDoIbge): Promise<Uint8Array> => {
  const r = await fetch(`${import.meta.env.BASE_URL}assets/dados/ibge/${arquivo}`);
  if (!r.ok) throw new Error(`não foi possível baixar ${arquivo}`);
  return new Uint8Array(await r.arrayBuffer());
};

const criarNoNavegador = async (): Promise<SessaoDoR> => (await import('../labs/sessaoDoRNoNavegador')).criarSessaoDoR();

export default function LaboratorioDeR({
  vereda, licao, userId, aoVencer, aoSair, criarSessao, carregarDado,
}: {
  vereda: Vereda;
  licao: { id: string; titulo: string; licao: LicaoDaCcBe005 };
  userId: string;
  aoVencer: () => Promise<void> | void;
  aoSair: () => void;
  /** Quem roda o R: o webR servido pela plataforma no navegador, o do pacote do npm nas travas. */
  criarSessao?: () => Promise<SessaoDoR>;
  /** Quem traz os arquivos do IBGE: o servidor no navegador, o disco nas travas. */
  carregarDado?: (a: ArquivoDoIbge) => Promise<Uint8Array>;
}) {
  const definicao = LICOES_DA_CC_BE005[licao.licao];
  const chave = `${vereda.code}-${licao.id}`;
  const montado = useMontado();

  const [guardado] = useState(() => {
    const g = lerRascunho<Guardado>(userId, chave)?.conteudo;
    return g && typeof g === 'object' && g.arquivos && typeof g.arquivos === 'object' ? g : null;
  });
  const [arquivos, setArquivos] = useState<Record<string, string>>(() =>
    ({ ...arquivosDaLicao(definicao), ...(guardado?.arquivos ?? {}) }));
  const [registro, setRegistro] = useState<RegistroDoR>(() => guardado?.registro ?? {});
  const [estado, setEstado] = useState<Estado>('iniciando');
  const [linhasNaTela, setLinhasNaTela] = useState<LinhaDoConsole[]>([]);
  const [prompt, setPrompt] = useState('> ');
  const [historico, setHistorico] = useState<string[]>([]);
  const [graficos, setGraficos] = useState<(GraficoNaTela & { metricas: MetricasDoGrafico | null })[]>([]);
  const [graficoAtual, setGraficoAtual] = useState(0);
  const [ambiente, setAmbiente] = useState<ItemDoAmbiente[]>([]);
  const [vistas, setVistas] = useState<TabelaVista[]>([]);
  const [textosAbertos, setTextosAbertos] = useState<Record<string, string>>({});
  const [pasta, setPasta] = useState<{ nome: string; bytes: number }[]>([]);
  const [respostas, setRespostas] = useState<Record<string, unknown>>({});
  const [esperados, setEsperados] = useState<Record<string, unknown>>({});
  const [abaDaFonte, setAbaDaFonte] = useState(definicao.script);
  const [abaDeCima, setAbaDeCima] = useState<'environment' | 'history'>('environment');
  const [abaDeBaixo, setAbaDeBaixo] = useState<'files' | 'plots'>('files');
  const [novaTabela, setNovaTabela] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);
  const [aviso, setAviso] = useState(guardado
    ? 'Seu script voltou como você deixou. O R é novo: rode as linhas de novo, de cima para baixo.' : '');
  const [entregue, setEntregue] = useState(false);
  const [salvando, setSalvando] = useState(false);

  /* Tudo o que o console mostrou desde que a lição abriu, para as tarefas: o
     Ctrl+L limpa a tela, e não o que já aconteceu. */
  const consoleTodo = useRef<LinhaDoConsole[]>([]);
  const [versaoDoConsole, setVersaoDoConsole] = useState(0);
  const metricasTodas = useRef<MetricasDoGrafico[]>([]);

  const paraGuardar = useMemo<Guardado>(() => ({ arquivos, registro }), [arquivos, registro]);
  useRascunhoLocal(userId, chave, paraGuardar, !entregue);

  /* ── A sessão ──────────────────────────────────────────────────────── */

  const sessao = useRef<SessaoDoR | null>(null);
  const registroRef = useRef(registro);
  registroRef.current = registro;
  const arquivosRef = useRef(arquivos);
  arquivosRef.current = arquivos;
  const urls = useRef<string[]>([]);

  const escrever = useCallback((linhas: LinhaDoConsole[]) => {
    consoleTodo.current = [...consoleTodo.current, ...linhas];
    setVersaoDoConsole(v => v + 1);
    setLinhasNaTela(ls => [...ls, ...linhas].slice(-LINHAS_NA_TELA));
  }, []);

  const perguntar = useCallback(async () => {
    const s = sessao.current;
    if (!s) return;
    const [r, p] = await Promise.all([s.perguntar(definicao.perguntas(registroRef.current)), s.pasta()]);
    if (!montado.current) return;
    setRespostas(r);
    setPasta(p);
  }, [definicao, montado]);

  useEffect(() => {
    let vivo = true;
    void (async () => {
      try {
        const s = await (criarSessao ?? criarNoNavegador)();
        if (!vivo) { s.encerrar(); return; }
        sessao.current = s;
        const boasVindas = await s.iniciar();
        const dados: Record<string, Uint8Array> = {};
        for (const a of definicao.dados) dados[caminhoNoProjeto(a)] = await (carregarDado ?? baixarDado)(a);
        await s.gravar(dados);
        const e = definicao.esperados ? await s.perguntar(definicao.esperados) : {};
        if (!vivo) return;
        escrever(boasVindas);
        setEsperados(e);
        setEstado('ocioso');
        await perguntar();
      } catch (e) {
        if (vivo) setAviso(`O R não pôde ser iniciado: ${String((e as Error)?.message ?? e)}`);
      }
    })();
    return () => {
      vivo = false;
      sessao.current?.encerrar();
      sessao.current = null;
      for (const u of urls.current) URL.revokeObjectURL(u);
      urls.current = [];
    };
  }, [definicao, criarSessao, carregarDado, escrever, perguntar]);

  /** O que voltou de um comando: o console, os gráficos, o Environment e as tabelas do View(). */
  const receber = useCallback((r: RespostaDoR) => {
    escrever(r.linhas);
    setPrompt(r.prompt);
    setAmbiente(r.ambiente);
    if (r.graficos.length) {
      const novos = r.graficos.map(g => {
        const url = URL.createObjectURL(new Blob([g.png as BlobPart], { type: 'image/png' }));
        urls.current.push(url);
        if (g.metricas) metricasTodas.current = [...metricasTodas.current, g.metricas];
        return { url, titulo: g.metricas?.titulo || 'Gráfico', metricas: g.metricas };
      });
      setGraficos(gs => {
        let lista = [...gs];
        for (const g of novos) {
          /* O que se desenhou por cima do gráfico aberto troca a imagem, como no RStudio. */
          if (g.metricas?.continuacao && lista.length) lista = [...lista.slice(0, -1), g];
          else lista = [...lista, g];
        }
        setGraficoAtual(lista.length - 1);
        return lista;
      });
      setAbaDeBaixo('plots');
    }
    if (r.visualizar.length) {
      setVistas(vs => {
        let lista = [...vs];
        for (const v of r.visualizar) lista = [...lista.filter(x => x.nome !== v.nome), v];
        return lista;
      });
      setAbaDaFonte(`vista:${r.visualizar[r.visualizar.length - 1].nome}`);
    }
    if (r.reiniciado) setAviso('O comando passou do tempo e o R foi reiniciado: as variáveis se perderam.');
  }, [escrever]);

  /**
   * O que não chegou ao R: um pacote que não baixou, o R que não subiu. Sem
   * isto, o console ficaria em "O R está trabalhando…" para sempre, sem nada
   * dizendo que o pedido morreu no caminho.
   */
  const falhou = useCallback((e: unknown) => {
    const motivo = String((e as Error)?.message ?? e);
    escrever([{ tipo: 'erro', texto: `[plataforma] O comando não chegou ao R: ${motivo}` }]);
    setAviso(`O comando não chegou ao R: ${motivo}. Tente de novo; se continuar, recarregue a página.`);
  }, [escrever]);

  const mandar = useCallback(async (codigo: string) => {
    const s = sessao.current;
    if (!s || estado !== 'ocioso') return;
    if (codigo.trim()) setHistorico(h => [...h, codigo]);
    setEstado('ocupado');
    try {
      const r = await s.enviar(codigo);
      if (!montado.current) return;
      receber(r);
      await perguntar();
    } catch (e) {
      if (montado.current) falhou(e);
    } finally {
      if (montado.current) setEstado('ocioso');
    }
  }, [estado, falhou, montado, perguntar, receber]);

  const source = useCallback(async () => {
    const s = sessao.current;
    if (!s || estado !== 'ocioso') return;
    const nome = definicao.script;
    const texto = arquivosRef.current[nome] ?? '';
    setEstado('ocupado');
    try {
      const r = await s.executarArquivo(nome, texto);
      if (!montado.current) return;
      receber(r);
      if (terminouSemErro(r.linhas) && !r.reiniciado) {
        const novo = { ...registroRef.current, sourceLimpo: texto };
        registroRef.current = novo;
        setRegistro(novo);
      }
      await perguntar();
    } catch (e) {
      if (montado.current) falhou(e);
    } finally {
      if (montado.current) setEstado('ocioso');
    }
  }, [definicao.script, estado, falhou, montado, perguntar, receber]);

  const reiniciarR = useCallback(async () => {
    const s = sessao.current;
    if (!s || estado === 'iniciando') return;
    setEstado('ocupado');
    escrever([{ tipo: 'saida', texto: '\nRestarting R session...\n' }]);
    try {
      const boasVindas = await s.reiniciar();
      if (!montado.current) return;
      escrever(boasVindas);
      setPrompt('> ');
      setAmbiente([]);
      await perguntar();
    } catch (e) {
      if (montado.current) falhou(e);
    } finally {
      if (montado.current) setEstado('ocioso');
    }
  }, [escrever, estado, falhou, montado, perguntar]);

  /* ── O editor ──────────────────────────────────────────────────────── */

  const aoTeclarNoEditor = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const campo = e.target as HTMLTextAreaElement;
    if (campo.tagName !== 'TEXTAREA') return;
    const ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && e.shiftKey && (e.key === 'Enter' || e.key.toLowerCase() === 's')) {
      e.preventDefault(); e.stopPropagation();
      if (ehScript) void source();
      return;
    }
    if (ctrl && e.key === 'Enter') {
      e.preventDefault(); e.stopPropagation();
      if (!ehScript) return;
      const { codigo, cursor } = trechoParaRodar(campo.value, campo.selectionStart, campo.selectionEnd);
      campo.setSelectionRange(cursor, cursor);
      if (codigo) void mandar(codigo);
    }
  };

  const rodarSelecao = () => {
    const campo = document.querySelector<HTMLTextAreaElement>('.rs-editor textarea');
    if (!campo) return;
    const { codigo, cursor } = trechoParaRodar(campo.value, campo.selectionStart, campo.selectionEnd);
    campo.setSelectionRange(cursor, cursor);
    if (codigo) void mandar(codigo);
  };

  /* ── Os arquivos ───────────────────────────────────────────────────── */

  const nomesDaLicao = new Set<string>([...DADOS_DO_IBGE, ...definicao.dados]);

  const gravarProprio = async (nome: string, conteudo: Uint8Array | string) => {
    const s = sessao.current;
    if (!s) return;
    const arquivo = nomeDeArquivoDeDados(nome);
    if (nomesDaLicao.has(arquivo)) {
      setAviso(`Já existe ${arquivo} na pasta dados/, com os dados da lição. Dê outro nome ao seu arquivo.`);
      return;
    }
    try {
      await s.gravar({ [caminhoNoProjeto(arquivo)]: conteudo });
    } catch (e) {
      if (montado.current) falhou(e);
      return;
    }
    if (!montado.current) return;
    const novo = { ...registroRef.current, proprios: { arquivo } };
    registroRef.current = novo;
    setRegistro(novo);
    setAviso(`Gravado em dados/${arquivo}. Para ler no R: read.csv("dados/${arquivo}")`);
    setAbaDeBaixo('files');
    await perguntar();
  };

  const enviarArquivo = async (f: File) => {
    if (f.size > TAMANHO_MAXIMO) { setAviso('O arquivo passa de 5 MB: escolha um CSV menor.'); return; }
    await gravarProprio(f.name, new Uint8Array(await f.arrayBuffer()));
  };

  const abrirArquivo = async (nome: string) => {
    if (nome in arquivosRef.current) { setAbaDaFonte(nome); return; }
    const s = sessao.current;
    if (!s) return;
    const bytes = await s.ler(nome);
    if (!montado.current) return;
    const texto = new TextDecoder().decode(bytes.subarray(0, 200_000));
    setTextosAbertos(t => ({ ...t, [nome]: texto }));
    setAbaDaFonte(`arquivo:${nome}`);
  };

  /* ── As tarefas ────────────────────────────────────────────────────── */

  const ctx = useMemo<ContextoDoR>(() => ({
    arquivos, console: consoleTodo.current, graficos: metricasTodas.current, respostas, esperados, registro,
  // eslint-disable-next-line react-hooks/exhaustive-deps -- o console e os gráficos mudam junto com a versão
  }), [arquivos, respostas, esperados, registro, versaoDoConsole]);
  const tarefas = useMemo(() => definicao.metas.map(m => {
    const feita = m.feita(ctx);
    return { id: m.id, titulo: m.titulo, passos: m.passos, feita, detalhe: feita ? undefined : m.motivo?.(ctx) };
  }), [definicao.metas, ctx]);
  const faltam = tarefas.filter(t => !t.feita).length;

  const entregar = async () => {
    setSalvando(true);
    await aoVencer();
    if (!montado.current) return;
    descartarRascunho(userId, chave);
    setSalvando(false);
    setEntregue(true);
  };

  const recomecar = async () => {
    setArquivos(arquivosDaLicao(definicao));
    registroRef.current = {};
    setRegistro({});
    consoleTodo.current = [];
    metricasTodas.current = [];
    setLinhasNaTela([]);
    setGraficos([]);
    setVistas([]);
    setTextosAbertos({});
    setAbaDaFonte(definicao.script);
    setAviso('');
    await reiniciarR();
  };

  if (entregue) {
    return (
      <div className="card p-8 text-center">
        <CheckCircle2 className="w-16 h-16 mx-auto mb-4" style={{ color: 'var(--color-success)' }} />
        <h1 className="text-2xl font-bold mb-2">{licao.titulo} — vencido!</h1>
        <p className="mb-6" style={{ color: 'var(--color-text-muted)' }}>A análise faz o que devia.</p>
        <button onClick={aoSair} className="btn-primary">Voltar para a vereda</button>
      </div>
    );
  }

  const acoes = (
    <div className="flex flex-col gap-2">
      <button onClick={entregar} disabled={faltam > 0 || salvando} className="btn-primary w-full disabled:opacity-50">
        {salvando ? 'Salvando…' : faltam === 0 ? 'Concluir a lição' : `Faltam ${faltam}`}
      </button>
      <button onClick={() => void recomecar()} className="btn-ghost w-full text-sm inline-flex items-center justify-center gap-1.5">
        <RotateCcw className="w-3.5 h-3.5" /> Recomeçar do zero
      </button>
    </div>
  );

  const ocupado = estado !== 'ocioso';
  const ehScript = abaDaFonte === definicao.script;
  const ehTexto = abaDaFonte in arquivos;
  const vista = abaDaFonte.startsWith('vista:') ? vistas.find(v => `vista:${v.nome}` === abaDaFonte) : undefined;
  const arquivoAberto = abaDaFonte.startsWith('arquivo:') ? abaDaFonte.slice('arquivo:'.length) : undefined;

  const abasDaFonte: AbaDoRstudio[] = [
    ...Object.keys(arquivos).map(n => ({ id: n, rotulo: n, icone: 'script' as const })),
    ...Object.keys(textosAbertos).map(n => ({
      id: `arquivo:${n}`, rotulo: n.split('/').pop() ?? n, icone: 'script' as const,
      fechar: () => { setTextosAbertos(t => { const c = { ...t }; delete c[n]; return c; }); setAbaDaFonte(definicao.script); },
    })),
    ...vistas.map(v => ({
      id: `vista:${v.nome}`, rotulo: v.nome, icone: 'tabela' as const,
      fechar: () => { setVistas(vs => vs.filter(x => x.nome !== v.nome)); setAbaDaFonte(definicao.script); },
    })),
  ];

  const MENUS: { nome: string; itens: { rotulo: string; tecla?: string; fazer: () => void }[] }[] = [
    { nome: 'Code', itens: [
      { rotulo: 'Run Selected Line(s)', tecla: 'Ctrl+Enter', fazer: rodarSelecao },
      { rotulo: 'Source', tecla: 'Ctrl+Shift+S', fazer: () => void source() },
    ] },
    { nome: 'Plots', itens: [
      { rotulo: 'Previous Plot', fazer: () => setGraficoAtual(i => Math.max(0, i - 1)) },
      { rotulo: 'Next Plot', fazer: () => setGraficoAtual(i => Math.min(graficos.length - 1, i + 1)) },
      { rotulo: 'Clear All...', fazer: () => setGraficos([]) },
    ] },
    { nome: 'Session', itens: [
      { rotulo: 'Restart R', tecla: 'Ctrl+Shift+F10', fazer: () => void reiniciarR() },
      { rotulo: 'Clear Workspace...', fazer: () => void mandar('rm(list = ls())') },
    ] },
  ];
  const NOMES = ['File', 'Edit', 'Code', 'View', 'Plots', 'Session', 'Build', 'Debug', 'Profile', 'Tools', 'Help'];

  return (
    <LaboratorioEmTelaCheia trilha={vereda.code} voltarPara={`/vereda/${vereda.code}`} titulo={licao.titulo}
      programa="rstudio" tarefas={tarefas} aviso={aviso} acoes={acoes}>
      <style>{CSS_IDE}</style>
      <style>{CSS_DO_RSTUDIO}</style>
      <div className="rs" onKeyDownCapture={e => {
        if (e.key === 'F10' && e.ctrlKey && e.shiftKey) { e.preventDefault(); void reiniciarR(); }
      }}>
        <nav className="rs-menu" aria-label="Menus do RStudio">
          {NOMES.map(nome => {
            const m = MENUS.find(x => x.nome === nome);
            return (
              <div key={nome}>
                <button aria-expanded={menu === nome} aria-haspopup={m ? 'menu' : undefined}
                  onClick={() => (m ? setMenu(menu === nome ? null : nome)
                    : setAviso(`O menu ${nome} existe no RStudio de verdade, mas não faz parte deste exercício.`))}>
                  {nome}
                </button>
                {m && menu === nome && (
                  <>
                    <div className="rs-veu" onClick={() => setMenu(null)} />
                    <div className="rs-menu-lista" role="menu">
                      {m.itens.map(it => (
                        <button key={it.rotulo} role="menuitem" onClick={() => { setMenu(null); it.fazer(); }}>
                          <span>{it.rotulo}</span>{it.tecla && <kbd>{it.tecla}</kbd>}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </nav>
        <div className="rs-grade">
          <section className="rs-painel" aria-label="Source">
            <AbasDoPainel rotulo="Arquivos abertos" abas={abasDaFonte} ativa={abaDaFonte} aoEscolher={setAbaDaFonte} />
            {ehTexto && (
              <div className="rs-barra" role="toolbar" aria-label="Ferramentas do script">
                <button aria-label="Salvar" title="Salvar (o script já fica guardado sozinho)"
                  onClick={() => setAviso('O RStudio da plataforma guarda o script sozinho, a cada pausa.')}>
                  <Save className="w-3.5 h-3.5" />
                </button>
                {ehScript && (
                  <>
                    <button disabled={ocupado} onClick={rodarSelecao} title="Rodar a linha ou a seleção (Ctrl+Enter)">
                      <Play className="w-3.5 h-3.5" /> Run
                    </button>
                    <span className="rs-barra-direita">
                      <button disabled={ocupado} onClick={() => void source()} title="Rodar o script inteiro (Ctrl+Shift+S)">
                        Source
                      </button>
                    </span>
                  </>
                )}
              </div>
            )}
            {ehTexto ? (
              <div className={CLASSE_DO_EDITOR} onKeyDownCapture={aoTeclarNoEditor}>
                <EditorDeCodigo key={abaDaFonte} codigo={arquivos[abaDaFonte]} rotulo={abaDaFonte}
                  linguagem={abaDaFonte.endsWith('.R') ? 'r' : 'texto'}
                  aoMudar={t => setArquivos(a => ({ ...a, [abaDaFonte]: t }))} />
              </div>
            ) : vista ? (
              <VisualizadorDeDados tabela={vista} />
            ) : arquivoAberto !== undefined ? (
              <pre className="rs-texto-arquivo" aria-label={arquivoAberto}>{textosAbertos[arquivoAberto]}</pre>
            ) : null}
          </section>
          <section className="rs-painel" aria-label="Environment">
            <AbasDoPainel rotulo="Painéis de cima" ativa={abaDeCima} aoEscolher={id => setAbaDeCima(id as 'environment' | 'history')}
              abas={[{ id: 'environment', rotulo: 'Environment' }, { id: 'history', rotulo: 'History' }]} />
            {abaDeCima === 'environment'
              ? <PainelDoAmbiente itens={ambiente} aoVer={nome => void mandar(`View(${nome})`)} />
              : (
                <div className="rs-lista">
                  {historico.length
                    ? historico.map((h, i) => <pre key={i} className="rs-linha rs-item" data-tipo="saida">{h}</pre>)
                    : <p className="rs-vazio">Nada rodou ainda.</p>}
                </div>
              )}
          </section>
          <section className="rs-painel" aria-label="Console">
            <AbasDoPainel rotulo="Painéis de baixo" abas={[{ id: 'console', rotulo: 'Console' }]} ativa="console" aoEscolher={() => {}} />
            <ConsoleDoR linhas={linhasNaTela} prompt={prompt} ocupado={ocupado} historico={historico}
              aoMandar={t => void mandar(t)} aoLimpar={() => setLinhasNaTela([])} />
          </section>
          <section className="rs-painel" aria-label="Files e Plots">
            <AbasDoPainel rotulo="Files e Plots" ativa={abaDeBaixo} aoEscolher={id => setAbaDeBaixo(id as 'files' | 'plots')}
              abas={[{ id: 'files', rotulo: 'Files' }, { id: 'plots', rotulo: 'Plots' }]} />
            {abaDeBaixo === 'files' ? (
              <PainelDeArquivos arquivos={pasta} aoAbrir={n => void abrirArquivo(n)}
                aoEnviar={f => void enviarArquivo(f)} aoNovaTabela={() => setNovaTabela(true)} />
            ) : (
              <PainelDeGraficos graficos={graficos} atual={graficoAtual} aoMudar={setGraficoAtual} aoLimpar={() => setGraficos([])} />
            )}
          </section>
        </div>
        {novaTabela && (
          <DialogoNovaTabela existentes={[...nomesDaLicao]}
            aoFechar={() => setNovaTabela(false)}
            aoGravar={(nome, csv) => { setNovaTabela(false); void gravarProprio(nome, csv); }} />
        )}
      </div>
    </LaboratorioEmTelaCheia>
  );
}
