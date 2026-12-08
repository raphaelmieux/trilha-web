import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Eraser, FilePlus2, Play, RotateCcw, Send, Square, Trash2 } from 'lucide-react';
import LaboratorioEmTelaCheia from './LaboratorioEmTelaCheia';
import { CSS_IDE, CabecalhoDaIde, LateralDaIde, EditorDeCodigo, StatusDaIde } from '../labs/ide';
import { contarLinhas } from '../labs/realce';
import { ServidorNoNavegador, type EstadoDoServidor, type ServidorDaTela } from '../labs/servidorRuntime';
import { lerArquivoDeAmbiente, type FalhaDoPedido, type Pasta } from '../labs/nodeSimulado';
import type { PedidoHttp, RespostaHttp } from '../labs/servidorSimulado';
import type { Bancos } from '../labs/sqliteNoNode';
import { interpretar } from '../labs/terminalDoServidor';
import {
  LICOES_DA_CC_BE001, ehResposta, fontesDe, rodarCenario,
  type ContextoDoServidor, type ItemDaColecao, type PedidoDoCliente, type ResultadoDoCenario, type Subir,
} from '../labs/metasDaCcBe001';
import { lerRascunho, descartarRascunho } from '../lib/rascunho';
import { useRascunhoLocal } from '../hooks/useRascunhoLocal';
import { useMontado } from '../hooks/useMontado';
import type { Vereda, LicaoDeVereda } from '../curriculum/veredas';

/**
 * O laboratório da CC-BE001: o editor com a pasta do projeto, o terminal
 * embaixo dele e o cliente de testes ao lado.
 *
 * ── O servidor de pé ─────────────────────────────────────────────────────
 * `node servidor.js` não termina: o terminal fica ocupado, sem prompt, até o
 * Ctrl+C. Enquanto isso o cliente manda pedidos para o localhost:3000, e o
 * que o servidor escreve com console.log aparece no terminal, pedido a
 * pedido. Mudar o código **não** muda o servidor que está de pé — ele leu o
 * arquivo quando subiu —, e a lista de tarefas sabe disso: cada resposta vem
 * marcada com as fontes do servidor que a deu.
 *
 * ── O cliente é um programa, e não um formulário da plataforma ───────────
 * Método, endereço, corpo, cabeçalhos, a linha de status com o código e o
 * tamanho, e uma coleção de pedidos salvos que roda de uma vez — o arranjo
 * que todo cliente de testes de API tem, sem a marca de nenhum. É o
 * requisito 7, e é onde a pessoa vê cada código de status chegar.
 */

const CORES_DO_STATUS = (s: number) => (s >= 500 ? '#F2A099' : s >= 400 ? '#E8C468' : s >= 300 ? '#8EC5FF' : '#7FD08A');

type Metodo = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD';
const METODOS: Metodo[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD'];

interface LinhaDoCabecalho { chave: string; valor: string }

interface Guardado { arquivos: Pasta; modulos: Record<string, string>; colecao: ItemDaColecao[] }

/** O pedido que o cliente monta, a partir do formulário. */
function montarPedido(metodo: string, url: string, corpo: string, modo: 'nenhum' | 'json' | 'texto', linhas: LinhaDoCabecalho[]): PedidoHttp | FalhaDoPedido {
  let u: URL;
  try { u = new URL(/^https?:\/\//.test(url) ? url : `http://${url}`); } catch {
    return { falha: 'recusado', mensagem: `Endereço inválido: ${url}` };
  }
  if (u.protocol !== 'http:') {
    return { falha: 'recusado', mensagem: '[simulador] O servidor deste computador fala http, e não https: use http://localhost:3000.' };
  }
  if (!['localhost', '127.0.0.1', '[::1]'].includes(u.hostname)) {
    return { falha: 'recusado', mensagem: `[simulador] Este cliente só alcança o servidor deste computador — localhost —, e não ${u.hostname}.` };
  }
  const porta = Number(u.port || 80);
  const proprios = linhas.filter(l => l.chave.trim());
  const temTipo = proprios.some(l => l.chave.trim().toLowerCase() === 'content-type');
  const vaiCorpo = modo !== 'nenhum' && metodo !== 'GET' && metodo !== 'HEAD';
  const texto = vaiCorpo ? corpo : '';
  const cab: [string, string][] = [['host', u.host], ['user-agent', 'cliente-de-testes/1.0'], ['accept', '*/*']];
  if (vaiCorpo) {
    if (!temTipo) cab.push(['content-type', modo === 'json' ? 'application/json' : 'text/plain']);
    cab.push(['content-length', String(new TextEncoder().encode(texto).length)]);
  }
  for (const l of proprios) cab.push([l.chave.trim(), l.valor]);
  return { metodo, caminho: u.pathname + u.search, porta, cabecalhos: cab, corpo: texto };
}

const bonito = (r: RespostaHttp) => {
  const tipo = r.cabecalhos.find(([k]) => k.toLowerCase() === 'content-type')?.[1] ?? '';
  if (/json/.test(tipo)) {
    try { return JSON.stringify(JSON.parse(r.corpo), null, 2); } catch { return r.corpo; }
  }
  return r.corpo;
};

const tamanho = (b: number) => (b < 1024 ? `${b} B` : `${(b / 1024).toFixed(1).replace('.', ',')} KB`);

export default function LaboratorioDeServidor({ vereda, licao, userId, aoVencer, aoSair, criarServidor }: {
  vereda: Vereda;
  licao: Extract<LicaoDeVereda, { tipo: 'servidor' }>;
  userId: string;
  aoVencer: () => Promise<void> | void;
  aoSair: () => void;
  /** Quem sobe o servidor: o worker na tela, o mesmo processo nas travas. */
  criarServidor?: () => ServidorDaTela;
}) {
  const definicao = LICOES_DA_CC_BE001[licao.licao];
  const chave = `${vereda.code}-${licao.id}`;
  const criar = useMemo(() => criarServidor ?? (() => new ServidorNoNavegador()), [criarServidor]);
  const montado = useMontado();

  const [guardado] = useState(() => {
    const g = lerRascunho<Guardado>(userId, chave)?.conteudo;
    return g && typeof g === 'object' && g.arquivos ? g : null;
  });
  const [arquivos, setArquivos] = useState<Pasta>(() => {
    const base = { ...definicao.arquivos };
    if (guardado) {
      for (const [n, t] of Object.entries(guardado.arquivos)) {
        if (typeof t === 'string' && (definicao.editaveis.includes(n) || n === 'package.json')) base[n] = t;
      }
    }
    return base;
  });
  const [modulos, setModulos] = useState<Record<string, string>>(() => guardado?.modulos ?? { ...definicao.modulos });
  const [colecao, setColecao] = useState<ItemDaColecao[]>(() => guardado?.colecao ?? []);
  const [bancos, setBancos] = useState<Bancos>({});
  const [aviso, setAviso] = useState(guardado ? 'Seu projeto voltou como você deixou.' : '');
  const [aberto, setAberto] = useState(definicao.abre);
  const [entregue, setEntregue] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [aba, setAba] = useState<'codigo' | 'terminal' | 'cliente'>('codigo');

  const paraGuardar = useMemo<Guardado>(() => ({
    arquivos: Object.fromEntries(Object.entries(arquivos).filter(([n]) => definicao.editaveis.includes(n) || n === 'package.json')),
    modulos, colecao,
  }), [arquivos, modulos, colecao, definicao.editaveis]);
  useRascunhoLocal(userId, chave, paraGuardar, !entregue);

  /* ── O terminal e o servidor ─────────────────────────────────────────── */

  const [tela, setTela] = useState<{ texto: string; tipo: 'prompt' | 'saida' | 'erro' }[]>([]);
  const [linha, setLinha] = useState('');
  const [anteriores, setAnteriores] = useState<string[]>([]);
  const [comandos, setComandos] = useState<string[]>([]);
  const [situacao, setSituacao] = useState<'parado' | 'subindo' | 'ouvindo' | 'parando'>('parado');
  const servidor = useRef<ServidorDaTela | null>(null);
  const execucao = useRef<{ id: number; fontes: string; mostrado: number; erroMostrado: boolean } | null>(null);
  const contador = useRef(0);
  const escrever = (texto: string, tipo: 'prompt' | 'saida' | 'erro' = 'saida') => {
    if (texto) setTela(t => [...t, { texto, tipo }].slice(-400));
  };

  useEffect(() => () => { servidor.current?.encerrar(); }, []);

  /** O que o processo escreveu desde a última vez, e o erro se ele caiu. */
  const acompanhar = useCallback((e: EstadoDoServidor) => {
    const x = execucao.current;
    if (!x) return;
    if (e.saida.length > x.mostrado) { escrever(e.saida.slice(x.mostrado)); x.mostrado = e.saida.length; }
    if (e.erro && !x.erroMostrado) { escrever(`${e.erro}\n`, 'erro'); x.erroMostrado = true; }
    setBancos(e.bancos);
  }, []);

  const terminar = useCallback(() => {
    servidor.current?.encerrar();
    servidor.current = null;
    execucao.current = null;
    setSituacao('parado');
  }, []);

  const subir = useCallback(async (principal: string, env: Record<string, string>) => {
    const s = criar();
    servidor.current = s;
    contador.current += 1;
    execucao.current = { id: contador.current, fontes: fontesDe(arquivos), mostrado: 0, erroMostrado: false };
    setSituacao('subindo');
    const e = await s.iniciar(arquivos, principal, { modulos, env, bancos });
    if (!montado.current) return;
    acompanhar(e);
    if (e.vivo) setSituacao('ouvindo');
    else terminar();
  }, [criar, arquivos, modulos, bancos, acompanhar, terminar, montado]);

  const pararServidor = useCallback(async () => {
    if (!servidor.current) return;
    escrever('^C\n');
    setSituacao('parando');
    const e = await servidor.current.parar();
    if (!montado.current) return;
    if (e) setBancos(e.bancos);
    terminar();
  }, [terminar, montado]);

  const rodar = useCallback(async (texto: string) => {
    const l = texto.trim();
    if (situacao !== 'parado') return;
    escrever(`~/${definicao.projeto}$ ${l}\n`, 'prompt');
    if (!l) return;
    setAnteriores(a => [...a.filter(x => x !== l), l].slice(-30));
    setComandos(c => [...c, l].slice(-80));
    const acao = interpretar(l, { arquivos, modulos, bancos, projeto: definicao.projeto, criaveis: definicao.criaveis ?? [] }, lerArquivoDeAmbiente);
    if (acao.tipo === 'saida') {
      if (acao.limpar) { setTela([]); return; }
      escrever(acao.saida, acao.codigo === 0 ? 'saida' : 'erro');
      if (acao.arquivos) setArquivos(acao.arquivos);
      if (acao.modulos) setModulos(acao.modulos);
      if (acao.bancos) setBancos(acao.bancos);
      return;
    }
    escrever(acao.eco);
    await subir(acao.como.principal, acao.env);
  }, [situacao, definicao.projeto, definicao.criaveis, arquivos, modulos, bancos, subir]);

  const terminalRef = useRef<HTMLPreElement>(null);
  useEffect(() => {
    const t = terminalRef.current;
    if (t) t.scrollTop = t.scrollHeight;
  }, [tela]);

  const aoTeclarNoTerminal = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { e.preventDefault(); const l = linha; setLinha(''); void rodar(l); }
    if (e.key === 'ArrowUp' && anteriores.length > 0) {
      e.preventDefault();
      const i = anteriores.indexOf(linha);
      setLinha(anteriores[i <= 0 ? anteriores.length - 1 : i - 1]);
    }
  };
  /* O Ctrl+C vale com o foco em qualquer lugar do terminal, como num de verdade. */
  const aoTeclarNoPainel = (e: React.KeyboardEvent) => {
    if (e.ctrlKey && (e.key === 'c' || e.key === 'C') && situacao === 'ouvindo') {
      e.preventDefault();
      void pararServidor();
    }
  };

  /* ── O cliente ───────────────────────────────────────────────────────── */

  const [metodo, setMetodo] = useState<Metodo>('GET');
  const [url, setUrl] = useState('http://localhost:3000/');
  const [modo, setModo] = useState<'nenhum' | 'json' | 'texto'>('json');
  const [corpo, setCorpo] = useState('');
  const [linhasDoCabecalho, setLinhasDoCabecalho] = useState<LinhaDoCabecalho[]>([{ chave: '', valor: '' }]);
  const [abaDoPedido, setAbaDoPedido] = useState<'corpo' | 'cabecalhos' | 'colecao'>('corpo');
  const [abaDaResposta, setAbaDaResposta] = useState<'corpo' | 'cabecalhos'>('corpo');
  const [resposta, setResposta] = useState<{ r: RespostaHttp | FalhaDoPedido; ms: number } | null>(null);
  const [cliente, setCliente] = useState<PedidoDoCliente[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [nomeNovo, setNomeNovo] = useState('');
  const [resultadosDaRodada, setResultadosDaRodada] = useState<{ nome: string; r: RespostaHttp | FalhaDoPedido }[] | null>(null);
  const rodadas = useRef(0);

  /** Manda um pedido ao servidor de pé, e o registra com as fontes dele. */
  const enviarPedido = useCallback(async (p: PedidoHttp | FalhaDoPedido, rodada?: number) => {
    if ('falha' in p) return p;
    const x = execucao.current;
    let r: RespostaHttp | FalhaDoPedido;
    if (!servidor.current || !x || situacao !== 'ouvindo') {
      r = { falha: 'recusado', mensagem: `connect ECONNREFUSED 127.0.0.1:${p.porta}` };
    } else {
      const e = await servidor.current.pedir(p);
      acompanhar(e);
      r = e.resposta;
      if (!e.vivo) terminar();
    }
    setCliente(c => [...c, { pedido: p, resposta: r, execucao: x?.id ?? null, fontes: x?.fontes ?? null, ...(rodada ? { rodada } : {}) }].slice(-200));
    return r;
  }, [situacao, acompanhar, terminar]);

  const enviar = async () => {
    setEnviando(true);
    const inicio = performance.now();
    const p = montarPedido(metodo, url, corpo, modo, linhasDoCabecalho);
    const r = 'falha' in p ? p : await enviarPedido(p);
    if (!montado.current) return;
    setResposta({ r, ms: Math.max(1, Math.round(performance.now() - inicio)) });
    setEnviando(false);
  };

  const salvarNaColecao = () => {
    const nome = nomeNovo.trim() || `${metodo} ${url.replace(/^https?:\/\/[^/]+/, '') || '/'}`;
    setColecao(c => [...c, {
      nome, metodo, url, corpo: metodo === 'GET' || metodo === 'HEAD' || modo === 'nenhum' ? '' : corpo,
      cabecalhos: linhasDoCabecalho.filter(l => l.chave.trim()).map(l => [l.chave.trim(), l.valor] as [string, string]),
    }]);
    setNomeNovo('');
    setAviso(`"${nome}" foi para a coleção.`);
  };

  const abrirItem = (i: ItemDaColecao) => {
    setMetodo(i.metodo as Metodo);
    setUrl(i.url);
    setCorpo(i.corpo);
    setModo(i.corpo ? 'json' : 'nenhum');
    setLinhasDoCabecalho([...i.cabecalhos.map(([chave, valor]) => ({ chave, valor })), { chave: '', valor: '' }]);
    setAbaDoPedido('corpo');
  };

  const rodarColecao = async () => {
    rodadas.current += 1;
    const id = rodadas.current;
    setEnviando(true);
    const resultados: { nome: string; r: RespostaHttp | FalhaDoPedido }[] = [];
    for (const i of colecao) {
      const tipo = i.cabecalhos.find(([k]) => k.toLowerCase() === 'content-type');
      const p = montarPedido(i.metodo, i.url, i.corpo, i.corpo ? (tipo && !/json/.test(tipo[1]) ? 'texto' : 'json') : 'nenhum',
        i.cabecalhos.map(([chave, valor]) => ({ chave, valor })));
      const r = 'falha' in p ? p : await enviarPedido(p, id);
      if (!montado.current) return;
      resultados.push({ nome: i.nome, r });
    }
    setResultadosDaRodada(resultados);
    setEnviando(false);
  };

  /* ── A conferência ───────────────────────────────────────────────────── */

  const [cenarios, setCenarios] = useState<{ chave: string; r: Record<string, ResultadoDoCenario> } | null>(null);
  const [conferindo, setConferindo] = useState(false);
  const chaveDaConferencia = `${fontesDe(arquivos)}|${JSON.stringify(modulos)}`;

  const subirEscondido = useCallback<Subir>(async (pasta, principal, opcoes) => {
    const s = criar();
    let estado = await s.iniciar(pasta, principal, opcoes);
    return {
      pedir: async p => { const r = await s.pedir(p); estado = r; return r.resposta; },
      parar: async () => { const r = await s.parar(); if (r) estado = r; s.encerrar(); },
      estado: () => ({ saida: estado.saida, erro: estado.erro, bancos: estado.bancos, rotas: estado.rotas, vivo: estado.vivo }),
    };
  }, [criar]);

  const conferir = async () => {
    setConferindo(true);
    setAviso('');
    const r: Record<string, ResultadoDoCenario> = {};
    const chaveAgora = chaveDaConferencia;
    for (const c of definicao.cenarios) r[c.id] = await rodarCenario(c, arquivos, modulos, subirEscondido, lerArquivoDeAmbiente);
    if (!montado.current) return;
    setCenarios({ chave: chaveAgora, r });
    setConferindo(false);
  };

  /* ── As tarefas ──────────────────────────────────────────────────────── */

  const ctx = useMemo<ContextoDoServidor>(() => ({
    arquivos, modulos, cliente, comandos, colecao,
    cenarios: cenarios && cenarios.chave === chaveDaConferencia ? cenarios.r : null,
  }), [arquivos, modulos, cliente, comandos, colecao, cenarios, chaveDaConferencia]);
  const tarefas = definicao.metas.map(m => {
    const feita = m.feita(ctx);
    return { id: m.id, titulo: m.titulo, passos: m.passos, feita, detalhe: feita ? undefined : m.motivo?.(ctx) };
  });
  const faltam = tarefas.filter(t => !t.feita).length;

  const entregar = async () => {
    setSalvando(true);
    await aoVencer();
    descartarRascunho(userId, chave);
    servidor.current?.encerrar();
    setSalvando(false);
    setEntregue(true);
  };

  const recomecar = () => {
    servidor.current?.encerrar();
    servidor.current = null;
    execucao.current = null;
    setSituacao('parado');
    setArquivos({ ...definicao.arquivos });
    setModulos({ ...definicao.modulos });
    setBancos({});
    setColecao([]);
    setCliente([]);
    setComandos([]);
    setTela([]);
    setResposta(null);
    setResultadosDaRodada(null);
    setCenarios(null);
    setAberto(definicao.abre);
    setAviso('');
  };

  if (entregue) {
    return (
      <div className="card p-8 text-center">
        <CheckCircle2 className="w-16 h-16 mx-auto mb-4" style={{ color: 'var(--color-success)' }} />
        <h1 className="text-2xl font-bold mb-2">{licao.titulo} — vencido!</h1>
        <p className="mb-6" style={{ color: 'var(--color-text-muted)' }}>O servidor responde o que devia.</p>
        <button onClick={aoSair} className="btn-primary">Voltar para a vereda</button>
      </div>
    );
  }

  const acoes = (
    <div className="flex flex-col gap-2">
      <button onClick={() => { void conferir(); }} disabled={conferindo}
        className="btn-secondary w-full disabled:opacity-50">
        {conferindo ? 'Conferindo…' : 'Conferir'}
      </button>
      <button onClick={entregar} disabled={faltam > 0 || salvando}
        className="btn-primary w-full disabled:opacity-50">
        {salvando ? 'Salvando…' : faltam === 0 ? 'Concluir a lição' : `Faltam ${faltam}`}
      </button>
      <button onClick={recomecar} className="btn-ghost w-full text-sm inline-flex items-center justify-center gap-1.5">
        <RotateCcw className="w-3.5 h-3.5" /> Recomeçar do zero
      </button>
    </div>
  );

  /* ── A pasta ─────────────────────────────────────────────────────────── */

  const nomes = [
    ...Object.keys(arquivos).sort((a, b) => a.replace(/^\./, '').localeCompare(b.replace(/^\./, ''))),
    ...Object.keys(bancos).sort(),
  ];
  const ehBanco = aberto in bancos && !(aberto in arquivos);
  const podeEscrever = definicao.editaveis.includes(aberto) && !ehBanco;
  const conteudo = ehBanco
    ? `[banco de dados SQLite — ${tamanho(bancos[aberto].length)}]\n\nÉ um arquivo binário: o editor não o mostra.\nQuem lê e grava nele é o servidor, pelo node:sqlite.\n`
    : arquivos[aberto] ?? '';
  const linguagem = aberto.endsWith('.js') ? 'javascript' : aberto.endsWith('.json') ? 'json' : 'texto';
  const nomeDaLinguagem = aberto.endsWith('.js') ? 'JavaScript' : aberto.endsWith('.json') ? 'JSON'
    : aberto.endsWith('.md') ? 'Markdown' : 'Texto';
  const criaveis = (definicao.criaveis ?? []).filter(n => !(n in arquivos));

  const ouvindo = situacao === 'ouvindo';

  return (
    <LaboratorioEmTelaCheia trilha={vereda.code} voltarPara={`/vereda/${vereda.code}`} titulo={licao.titulo}
      programa="editor-de-codigo" tarefas={tarefas} aviso={aviso} acoes={acoes} rodape={26}>
      <style>{CSS_IDE}</style>
      <style>{CSS_DO_SERVIDOR}</style>
      <div className="ide" data-aba={aba}>
        <CabecalhoDaIde arquivo={aberto} projeto={definicao.projeto} aoAvisar={setAviso} />
        <div className="sv-abas" role="tablist" aria-label="Painéis">
          {(['codigo', 'terminal', 'cliente'] as const).map(a => (
            <button key={a} role="tab" aria-selected={aba === a} onClick={() => setAba(a)}>
              {a === 'codigo' ? 'Código' : a === 'terminal' ? 'Terminal' : 'Cliente'}
            </button>
          ))}
        </div>
        <div className="ide-corpo">
          <div className="sv-pasta">
            <LateralDaIde projeto={definicao.projeto} arquivos={nomes.map(nome => ({ nome, problemas: 0 }))}
              atual={aberto} aoAbrir={setAberto} aoAvisar={setAviso} />
            {criaveis.length > 0 && (
              <div className="sv-criar">
                {criaveis.map(n => (
                  <button key={n} onClick={() => { setArquivos(a => ({ ...a, [n]: '' })); setAberto(n); }}>
                    <FilePlus2 className="w-3.5 h-3.5" /> Novo: {n}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="sv-centro">
            <div className="sv-codigo">
              <EditorDeCodigo codigo={conteudo} rotulo={aberto} linguagem={linguagem} somenteLeitura={!podeEscrever}
                aoMudar={texto => { if (podeEscrever) setArquivos(p => ({ ...p, [aberto]: texto })); }} />
            </div>
            <div className="sv-terminal" onKeyDown={aoTeclarNoPainel}>
              <div className="sv-barra">
                <span className="sv-rotulo">Terminal</span>
                <span className={`sv-estado ${ouvindo ? 'sv-ouvindo' : ''}`}>
                  {situacao === 'subindo' ? 'subindo…' : ouvindo ? 'servidor de pé' : situacao === 'parando' ? 'parando…' : ''}
                </span>
                <button onClick={() => { void rodar('npm start'); }} disabled={situacao !== 'parado'} title="Digita: npm start">
                  <Play className="w-3.5 h-3.5" /> npm start
                </button>
                <button onClick={() => { void pararServidor(); }} disabled={!ouvindo} title="Ctrl+C" className="sv-parar">
                  <Square className="w-3.5 h-3.5" /> Parar (Ctrl+C)
                </button>
                <button onClick={() => setTela([])} className="sv-limpar" title="Limpar o terminal" aria-label="Limpar o terminal">
                  <Eraser className="w-3.5 h-3.5" />
                </button>
              </div>
              <pre className="sv-saida" ref={terminalRef} aria-live="polite" tabIndex={0}>
                {tela.length === 0 && situacao === 'parado' && (
                  <span className="sv-nada">{'Digite um comando embaixo — npm install, node servidor.js, ls -a, cat — ou clique em npm start.\n'}</span>
                )}
                {tela.map((t, i) => (
                  <span key={i} className={t.tipo === 'prompt' ? 'sv-prompt' : t.tipo === 'erro' ? 'sv-erro' : undefined}>{t.texto}</span>
                ))}
              </pre>
              <label className="sv-linha">
                <span className="sv-prompt">{situacao === 'parado' ? `~/${definicao.projeto}$` : ''}</span>
                <input value={linha} onChange={e => setLinha(e.target.value)} onKeyDown={aoTeclarNoTerminal}
                  disabled={situacao !== 'parado'} aria-label="Linha de comando"
                  placeholder={situacao === 'parado' ? '' : 'O servidor está de pé — Ctrl+C para parar'}
                  spellCheck={false} autoCapitalize="off" autoComplete="off" />
              </label>
            </div>
          </div>
          <section className="sv-cliente" aria-label="Cliente de testes">
            <form className="sv-pedido" onSubmit={e => { e.preventDefault(); void enviar(); }}>
              <select value={metodo} onChange={e => setMetodo(e.target.value as Metodo)} aria-label="Método"
                className={`sv-m-${metodo.toLowerCase()}`}>
                {METODOS.map(m => <option key={m}>{m}</option>)}
              </select>
              <input value={url} onChange={e => setUrl(e.target.value)} aria-label="Endereço" spellCheck={false} />
              <button type="submit" disabled={enviando} className="sv-enviar"><Send className="w-3.5 h-3.5" /> Enviar</button>
            </form>
            <div className="sv-guias" role="tablist" aria-label="Partes do pedido">
              <button role="tab" aria-selected={abaDoPedido === 'corpo'} onClick={() => setAbaDoPedido('corpo')}>Corpo</button>
              <button role="tab" aria-selected={abaDoPedido === 'cabecalhos'} onClick={() => setAbaDoPedido('cabecalhos')}>
                Cabeçalhos{linhasDoCabecalho.filter(l => l.chave.trim()).length > 0 ? ` (${linhasDoCabecalho.filter(l => l.chave.trim()).length})` : ''}
              </button>
              <button role="tab" aria-selected={abaDoPedido === 'colecao'} onClick={() => setAbaDoPedido('colecao')}>
                Coleção{colecao.length > 0 ? ` (${colecao.length})` : ''}
              </button>
            </div>
            {abaDoPedido === 'corpo' && (
              <div className="sv-corpo">
                <div className="sv-modos" role="radiogroup" aria-label="Tipo do corpo">
                  {(['nenhum', 'json', 'texto'] as const).map(m => (
                    <label key={m}>
                      <input type="radio" name="modo" checked={modo === m} onChange={() => setModo(m)} />
                      {m === 'nenhum' ? 'Nenhum' : m === 'json' ? 'JSON' : 'Texto'}
                    </label>
                  ))}
                </div>
                {modo !== 'nenhum' && (metodo === 'GET' || metodo === 'HEAD') && (
                  <p className="sv-nota">Um {metodo} não leva corpo: o que estiver aqui não vai junto.</p>
                )}
                <textarea value={corpo} onChange={e => setCorpo(e.target.value)} disabled={modo === 'nenhum'}
                  aria-label="Corpo do pedido" spellCheck={false} placeholder={modo === 'json' ? '{ "nome": "..." }' : ''} />
              </div>
            )}
            {abaDoPedido === 'cabecalhos' && (
              <div className="sv-cabecalhos">
                {linhasDoCabecalho.map((l, i) => (
                  <div key={i} className="sv-cab">
                    <input value={l.chave} placeholder="Nome" aria-label={`Nome do cabeçalho ${i + 1}`}
                      onChange={e => setLinhasDoCabecalho(ls => {
                        const n = ls.map((x, k) => (k === i ? { ...x, chave: e.target.value } : x));
                        return i === ls.length - 1 && e.target.value ? [...n, { chave: '', valor: '' }] : n;
                      })} />
                    <input value={l.valor} placeholder="Valor" aria-label={`Valor do cabeçalho ${i + 1}`}
                      onChange={e => setLinhasDoCabecalho(ls => ls.map((x, k) => (k === i ? { ...x, valor: e.target.value } : x)))} />
                    {i < linhasDoCabecalho.length - 1 && (
                      <button onClick={() => setLinhasDoCabecalho(ls => ls.filter((_, k) => k !== i))} aria-label={`Tirar o cabeçalho ${l.chave}`}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
            {abaDoPedido === 'colecao' && (
              <div className="sv-colecao">
                <div className="sv-salvar">
                  <input value={nomeNovo} onChange={e => setNomeNovo(e.target.value)} placeholder="Nome do pedido" aria-label="Nome do pedido" />
                  <button onClick={salvarNaColecao}>Salvar na coleção</button>
                </div>
                {colecao.length === 0 && <p className="sv-nota">Monte um pedido e salve: a coleção roda inteira de uma vez.</p>}
                <ol>
                  {colecao.map((i, k) => (
                    <li key={k}>
                      <button className="sv-item" onClick={() => abrirItem(i)}>
                        <span className={`sv-m sv-m-${i.metodo.toLowerCase()}`}>{i.metodo}</span> {i.nome}
                      </button>
                      <button onClick={() => setColecao(c => c.filter((_, x) => x !== k))} aria-label={`Tirar ${i.nome} da coleção`}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ol>
                {colecao.length > 0 && (
                  <button className="sv-rodar" onClick={() => { void rodarColecao(); }} disabled={enviando}>
                    <Play className="w-3.5 h-3.5" /> Rodar a coleção
                  </button>
                )}
                {resultadosDaRodada && (
                  <ul className="sv-rodada" aria-label="Resultado da rodada">
                    {resultadosDaRodada.map((x, k) => (
                      <li key={k}>
                        <span style={{ color: ehResposta(x.r) ? CORES_DO_STATUS(x.r.status) : '#F2A099' }}>
                          {ehResposta(x.r) ? x.r.status : 'erro'}
                        </span> {x.nome}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
            <div className="sv-resposta" aria-live="polite" aria-label="Resposta">
              {!resposta && <p className="sv-nota">A resposta aparece aqui.</p>}
              {resposta && !ehResposta(resposta.r) && (
                <p className="sv-falha">Erro: {resposta.r.mensagem}</p>
              )}
              {resposta && ehResposta(resposta.r) && (
                <>
                  <div className="sv-status">
                    <strong style={{ color: CORES_DO_STATUS(resposta.r.status) }}>{resposta.r.status} {resposta.r.mensagem}</strong>
                    <span>{resposta.ms} ms</span>
                    <span>{tamanho(resposta.r.bytes)}</span>
                  </div>
                  <div className="sv-guias" role="tablist" aria-label="Partes da resposta">
                    <button role="tab" aria-selected={abaDaResposta === 'corpo'} onClick={() => setAbaDaResposta('corpo')}>Corpo</button>
                    <button role="tab" aria-selected={abaDaResposta === 'cabecalhos'} onClick={() => setAbaDaResposta('cabecalhos')}>
                      Cabeçalhos ({resposta.r.cabecalhos.length})
                    </button>
                  </div>
                  {abaDaResposta === 'corpo'
                    ? <pre className="sv-corpo-resp">{bonito(resposta.r) || <span className="sv-nota">(sem corpo)</span>}</pre>
                    : (
                      <table className="sv-tab-cab">
                        <tbody>
                          {resposta.r.cabecalhos.map(([k, v], i) => <tr key={i}><th>{k}</th><td>{v}</td></tr>)}
                        </tbody>
                      </table>
                    )}
                </>
              )}
            </div>
          </section>
        </div>
        <StatusDaIde problemas={0} linhas={contarLinhas(conteudo)} aoAvisar={setAviso}
          linguagem={nomeDaLinguagem} somenteLeitura={!podeEscrever} />
      </div>
    </LaboratorioEmTelaCheia>
  );
}

const CSS_DO_SERVIDOR = `
.sv-abas { display: none; }
.sv-pasta { display: flex; flex-direction: column; flex: none; min-height: 0; }
.sv-pasta > .ide-lateral, .sv-pasta > :last-child { min-height: 0; }
.sv-criar { display: flex; flex-direction: column; gap: 4px; padding: 6px; border-top: 1px solid #2A2F3A; background: #1B1E24; }
.sv-criar button { display: inline-flex; align-items: center; gap: 5px; border: 0; border-radius: 4px; padding: 5px 8px;
  font-size: 12px; background: #2A2F3A; color: #D7DCE6; cursor: pointer; text-align: left; }
.sv-centro { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.sv-codigo { flex: 1; min-height: 0; display: flex; }
.sv-codigo > .ide-codigo { flex: 1; min-width: 0; }
.sv-terminal { height: 230px; flex: none; display: flex; flex-direction: column; border-top: 1px solid #2A2F3A; background: #0C0F14; }
.sv-barra { display: flex; align-items: center; gap: 6px; padding: 5px 8px; border-bottom: 1px solid #1F242D; }
.sv-rotulo { font-size: 11px; text-transform: uppercase; letter-spacing: .04em; color: #8B93A7; }
.sv-estado { font-size: 11px; color: #8B93A7; margin-right: auto; }
.sv-ouvindo { color: #7FD08A; }
.sv-barra button { display: inline-flex; align-items: center; gap: 5px; border: 0; border-radius: 4px; padding: 4px 9px;
  font-size: 12px; font-weight: 700; background: #2E7D32; color: #FFFFFF; cursor: pointer; }
.sv-barra button:disabled { opacity: .45; cursor: default; }
.sv-barra .sv-parar { background: #8E2B24; }
.sv-barra .sv-limpar { background: #2A2F3A; color: #D7DCE6; }
.sv-saida { flex: 1; min-height: 0; overflow: auto; margin: 0; padding: 6px 10px; color: #D7DCE6;
  font-family: ui-monospace, monospace; font-size: 12px; white-space: pre-wrap; word-break: break-word; }
.sv-nada { color: #8B93A7; }
.sv-prompt { color: #7FB685; }
.sv-erro { color: #F2A099; }
.sv-linha { display: flex; gap: 6px; align-items: center; padding: 5px 10px; border-top: 1px solid #1F242D;
  font-family: ui-monospace, monospace; font-size: 12px; }
.sv-linha input { flex: 1; min-width: 0; background: transparent; border: 0; outline: none; color: #D7DCE6; font: inherit; }
.sv-linha input::placeholder { color: #8B93A7; }
.sv-cliente { width: 400px; flex: none; display: flex; flex-direction: column; gap: 6px; padding: 8px;
  border-left: 1px solid #2A2F3A; background: #1B1E24; min-height: 0; overflow: auto; color: #D7DCE6; font-size: 12px; }
.sv-pedido { display: flex; gap: 4px; }
.sv-pedido select, .sv-pedido input, .sv-salvar input, .sv-cab input {
  background: #0F1217; color: #D7DCE6; border: 1px solid #343A46; border-radius: 4px; padding: 6px 7px; font: inherit;
  font-family: ui-monospace, monospace; }
.sv-pedido select { font-weight: 700; }
.sv-pedido input { flex: 1; min-width: 0; }
.sv-enviar { display: inline-flex; align-items: center; gap: 5px; border: 0; border-radius: 4px; padding: 6px 12px;
  font-weight: 700; background: #2563EB; color: #FFFFFF; cursor: pointer; }
.sv-enviar:disabled { opacity: .5; }
.sv-m-get { color: #7FD08A; } .sv-m-post { color: #E8C468; } .sv-m-put { color: #8EC5FF; }
.sv-m-patch { color: #C9A5FF; } .sv-m-delete { color: #F2A099; } .sv-m-head { color: #9AD8D2; }
.sv-guias { display: flex; gap: 2px; border-bottom: 1px solid #343A46; }
.sv-guias button { border: 0; background: none; color: #A8B0C2; padding: 5px 9px; font-size: 12px; cursor: pointer;
  border-bottom: 2px solid transparent; }
.sv-guias button[aria-selected="true"] { color: #FFFFFF; border-bottom-color: #2563EB; }
.sv-corpo { display: flex; flex-direction: column; gap: 5px; }
.sv-modos { display: flex; gap: 12px; }
.sv-modos label { display: inline-flex; align-items: center; gap: 4px; cursor: pointer; }
.sv-corpo textarea { min-height: 96px; resize: vertical; background: #0F1217; color: #D7DCE6; border: 1px solid #343A46;
  border-radius: 4px; padding: 6px; font-family: ui-monospace, monospace; font-size: 12px; }
.sv-corpo textarea:disabled { opacity: .5; }
.sv-nota { margin: 0; color: #A8B0C2; font-size: 12px; }
.sv-cabecalhos { display: flex; flex-direction: column; gap: 4px; }
.sv-cab { display: flex; gap: 4px; align-items: center; }
.sv-cab input { flex: 1; min-width: 0; }
.sv-cab button, .sv-colecao li > button:last-child { border: 0; background: none; color: #A8B0C2; cursor: pointer; padding: 4px; }
.sv-colecao { display: flex; flex-direction: column; gap: 6px; }
.sv-salvar { display: flex; gap: 4px; }
.sv-salvar input { flex: 1; min-width: 0; }
.sv-salvar button, .sv-rodar { border: 0; border-radius: 4px; padding: 6px 10px; background: #2A2F3A; color: #FFFFFF;
  font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; }
.sv-rodar { background: #2E7D32; align-self: flex-start; }
.sv-colecao ol { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; }
.sv-colecao li { display: flex; align-items: center; }
.sv-item { flex: 1; text-align: left; border: 0; background: #0F1217; color: #D7DCE6; padding: 5px 7px; border-radius: 4px; cursor: pointer; }
.sv-m { font-weight: 700; font-family: ui-monospace, monospace; }
.sv-rodada { list-style: none; margin: 0; padding: 6px; background: #0F1217; border-radius: 4px; font-family: ui-monospace, monospace; }
.sv-resposta { flex: 1; min-height: 160px; display: flex; flex-direction: column; gap: 5px; border-top: 1px solid #343A46; padding-top: 6px; }
.sv-status { display: flex; gap: 12px; align-items: baseline; }
.sv-status span { color: #A8B0C2; }
.sv-falha { margin: 0; color: #F2A099; font-family: ui-monospace, monospace; }
.sv-corpo-resp { margin: 0; flex: 1; min-height: 80px; overflow: auto; padding: 6px; background: #0F1217; border-radius: 4px;
  font-family: ui-monospace, monospace; font-size: 12px; white-space: pre-wrap; word-break: break-word; }
.sv-tab-cab { border-collapse: collapse; font-family: ui-monospace, monospace; font-size: 11px; }
.sv-tab-cab th { text-align: left; padding: 2px 8px 2px 0; color: #A8B0C2; font-weight: 400; white-space: nowrap; vertical-align: top; }
.sv-tab-cab td { padding: 2px 0; word-break: break-all; }

@media (max-width: 900px) {
  .sv-abas { display: flex; border-bottom: 1px solid #2A2F3A; background: #1B1E24; }
  .sv-abas button { flex: 1; border: 0; background: none; color: #A8B0C2; padding: 8px; font-size: 13px; cursor: pointer;
    border-bottom: 2px solid transparent; }
  .sv-abas button[aria-selected="true"] { color: #FFFFFF; border-bottom-color: #2563EB; }
  .ide-corpo { flex-direction: column; overflow: auto; }
  .sv-pasta { display: none; }
  .ide[data-aba="codigo"] .sv-pasta { display: flex; }
  .ide[data-aba="codigo"] .sv-terminal, .ide[data-aba="codigo"] .sv-cliente { display: none; }
  .ide[data-aba="terminal"] .sv-codigo, .ide[data-aba="terminal"] .sv-cliente { display: none; }
  .ide[data-aba="cliente"] .sv-centro { display: none; }
  .sv-codigo { min-height: 300px; }
  .ide[data-aba="terminal"] .sv-terminal { height: auto; flex: 1; min-height: 360px; }
  .sv-cliente { width: 100%; border-left: 0; flex: 1; }
}
`;
