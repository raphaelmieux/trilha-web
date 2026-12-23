import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CheckCircle2, Eraser, FilePlus2, Play, RotateCcw, Square } from 'lucide-react';
import ClienteDeTestes from './ClienteDeTestes';
import NavegadorDoServidor from './NavegadorDoServidor';
import { tamanho } from '../labs/clienteHttp';
import { CSS_DO_SERVIDOR } from '../labs/cssDoServidor';
import LaboratorioEmTelaCheia from './LaboratorioEmTelaCheia';
import { CSS_IDE, CabecalhoDaIde, LateralDaIde, EditorDeCodigo, StatusDaIde } from '../labs/ide';
import { contarLinhas } from '../labs/realce';
import { ServidorNoNavegador, type EstadoDoServidor, type ServidorDaTela } from '../labs/servidorRuntime';
import { lerArquivoDeAmbiente, type FalhaDoPedido, type Pasta } from '../labs/nodeSimulado';
import type { PedidoHttp, RespostaHttp } from '../labs/servidorSimulado';
import type { Bancos } from '../labs/sqliteNoNode';
import { interpretar } from '../labs/terminalDoServidor';
import {
  LICOES_DA_CC_BE001, fontesDe, rodarCenario,
  type ContextoDoServidor, type DefinicaoDaLicaoDeServidor, type ItemDaColecao, type LicaoDaCcBe001,
  type PedidoDoCliente, type ResultadoDoCenario, type Subir,
} from '../labs/metasDaCcBe001';
import { conferirNoNode, LEITURA_NODE, type ConferenciaNoNode, type DefinicaoDoProjetoNode } from '../labs/projetoDeServidorNode';
import type { ContextoDoServico } from '../labs/projetoDeServidor';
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

interface Guardado { arquivos: Pasta; modulos: Record<string, string>; colecao: ItemDaColecao[] }

export default function LaboratorioDeServidor({ vereda, licao, userId, aoVencer, aoSair, criarServidor, projeto, extra, definicao: propria, navegador = false, voltarPara, textoDaVolta = 'Voltar para a vereda' }: {
  /** De quem é a lição: a vereda, ou a trilha quando quem a monta é uma lição de trilha. */
  vereda: Pick<Vereda, 'code'>;
  /** A lição da CC-BE001, ou só o id e o título quando quem a monta é o projeto da CC-BE006. */
  licao: Pick<Extract<LicaoDeVereda, { tipo: 'servidor' }>, 'id' | 'titulo'> & { licao?: LicaoDaCcBe001 };
  userId: string;
  /** Devolve falso quando o progresso não foi guardado: a lição continua aberta, com o projeto no lugar. */
  aoVencer: () => Promise<void | boolean> | void | boolean;
  aoSair: () => void;
  /** Quem sobe o servidor: o worker na tela, o mesmo processo nas travas. */
  criarServidor?: () => ServidorDaTela;
  /**
   * O projeto da CC-BE006 em Node: a pasta de partida, e as tarefas escritas
   * uma vez para as três linguagens. A janela é a mesma da CC-BE001 — o
   * editor, o terminal e o cliente —, porque o programa é o mesmo.
   */
  projeto?: DefinicaoDoProjetoNode;
  /** Um botão a mais no painel de tarefas: o de trocar de linguagem. */
  extra?: ReactNode;
  /** A lição de fora da CC-BE001 — a página dinâmica da AP064 —, com a pasta, os cenários e as tarefas dela. */
  definicao?: DefinicaoDaLicaoDeServidor;
  /**
   * O navegador no lugar do cliente de testes. A página dinâmica se usa como
   * um visitante a usaria — clicando e preenchendo —, e é o que a lição de
   * trilha pede; a API da vereda se usa pelo pedido cru.
   */
  navegador?: boolean;
  voltarPara?: string;
  textoDaVolta?: string;
}) {
  const definicao: DefinicaoDaLicaoDeServidor = projeto
    ? { projeto: projeto.projeto, arquivos: projeto.arquivos, modulos: projeto.modulos, editaveis: projeto.editaveis, criaveis: projeto.criaveis, abre: projeto.abre, cenarios: [], metas: [] }
    : propria ?? LICOES_DA_CC_BE001[licao.licao!];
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
  const [aba, setAba] = useState<'codigo' | 'terminal' | 'cliente' | 'navegador'>('codigo');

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
  const [situacao, setSituacao] = useState<'parado' | 'subindo' | 'ouvindo' | 'parando' | 'testando'>('parado');
  /* O que o programa escreveu na pasta — o log —, só de leitura: é do programa, e não da pessoa. */
  const [criados, setCriados] = useState<Pasta>({});
  const servidor = useRef<ServidorDaTela | null>(null);
  const execucao = useRef<{ id: number; fontes: string; mostrado: number; erroMostrado: boolean; nomes: Set<string> } | null>(null);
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
    const novos = Object.entries(e.pasta).filter(([n]) => !x.nomes.has(n));
    if (novos.length > 0) setCriados(c => ({ ...c, ...Object.fromEntries(novos) }));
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
    execucao.current = { id: contador.current, fontes: fontesDe(arquivos), mostrado: 0, erroMostrado: false, nomes: new Set(Object.keys(arquivos)) };
    setSituacao('subindo');
    /* O log de antes continua no disco: o programa acrescenta a ele. */
    const e = await s.iniciar({ ...criados, ...arquivos }, principal, { modulos, env, bancos });
    if (!montado.current) return;
    acompanhar(e);
    if (e.vivo) setSituacao('ouvindo');
    else terminar();
  }, [criar, arquivos, criados, modulos, bancos, acompanhar, terminar, montado]);

  /** O node --test: um processo à parte, e o terminal volta quando ele acaba. */
  const testar = useCallback(async () => {
    setSituacao('testando');
    const s = criar();
    const r = await s.testar({ ...criados, ...arquivos }, { modulos, env: {}, bancos });
    s.encerrar();
    if (!montado.current) return;
    escrever(r.saida, r.codigo === 0 ? 'saida' : 'erro');
    setSituacao('parado');
  }, [criar, arquivos, criados, modulos, bancos, montado]);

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
    /* O cat lê também o que o programa escreveu — é assim que se consulta o log. */
    const acao = interpretar(l, { arquivos: { ...criados, ...arquivos }, modulos, bancos, projeto: definicao.projeto, criaveis: definicao.criaveis ?? [] }, lerArquivoDeAmbiente);
    if (acao.tipo === 'saida') {
      if (acao.limpar) { setTela([]); return; }
      escrever(acao.saida, acao.codigo === 0 ? 'saida' : 'erro');
      if (acao.arquivos) {
        const deles = acao.arquivos;
        setArquivos(Object.fromEntries(Object.entries(deles).filter(([n]) => !(n in criados) || n in arquivos)));
      }
      if (acao.modulos) setModulos(acao.modulos);
      if (acao.bancos) setBancos(acao.bancos);
      return;
    }
    escrever(acao.eco);
    if (acao.tipo === 'testar') { await testar(); return; }
    await subir(acao.como.principal, acao.env);
  }, [situacao, definicao.projeto, definicao.criaveis, arquivos, criados, modulos, bancos, subir, testar]);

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

  const [cliente, setCliente] = useState<PedidoDoCliente[]>([]);

  /** Manda um pedido ao servidor de pé, e o registra com as fontes dele. */
  const enviarPedido = useCallback(async (p: PedidoHttp, rodada?: number) => {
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

  /* ── A conferência ───────────────────────────────────────────────────── */

  const [cenarios, setCenarios] = useState<{ chave: string; r: Record<string, ResultadoDoCenario> } | null>(null);
  const [doProjeto, setDoProjeto] = useState<{ chave: string; r: ConferenciaNoNode } | null>(null);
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
    const chaveAgora = chaveDaConferencia;
    if (projeto) {
      const r = await conferirNoNode(projeto.licao, arquivos, modulos, criar);
      if (!montado.current) return;
      setDoProjeto({ chave: chaveAgora, r });
      setConferindo(false);
      return;
    }
    const r: Record<string, ResultadoDoCenario> = {};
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
  const ctxDoProjeto = useMemo<ContextoDoServico>(() => {
    const valida = doProjeto && doProjeto.chave === chaveDaConferencia ? doProjeto.r : null;
    return { arquivos, cenarios: valida?.cenarios ?? null, testes: valida?.testes ?? null, linguagem: LEITURA_NODE };
  }, [arquivos, doProjeto, chaveDaConferencia]);
  const tarefas = projeto
    ? projeto.metas.map(m => {
      const feita = m.feita(ctxDoProjeto);
      return { id: m.id, titulo: m.titulo, passos: m.passos.node, feita, detalhe: feita ? undefined : m.motivo?.(ctxDoProjeto) };
    })
    : definicao.metas.map(m => {
      const feita = m.feita(ctx);
      return { id: m.id, titulo: m.titulo, passos: m.passos, feita, detalhe: feita ? undefined : m.motivo?.(ctx) };
    });
  const faltam = tarefas.filter(t => !t.feita).length;

  const entregar = async () => {
    setSalvando(true);
    const guardou = await aoVencer();
    if (!montado.current) return;
    if (guardou === false) {
      setSalvando(false);
      setAviso('Não deu para guardar o seu progresso agora. Confira a conexão e tente de novo: o projeto continua aqui.');
      return;
    }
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
    setCenarios(null);
    setDoProjeto(null);
    setCriados({});
    setAberto(definicao.abre);
    setAviso('');
  };

  if (entregue) {
    return (
      <div className="card p-8 text-center">
        <CheckCircle2 className="w-16 h-16 mx-auto mb-4" style={{ color: 'var(--color-success)' }} />
        <h1 className="text-2xl font-bold mb-2">{licao.titulo} — vencido!</h1>
        <p className="mb-6" style={{ color: 'var(--color-text-muted)' }}>O servidor responde o que devia.</p>
        <button onClick={aoSair} className="btn-primary">{textoDaVolta}</button>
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
      {extra}
    </div>
  );

  /* ── A pasta ─────────────────────────────────────────────────────────── */

  const nomes = [
    ...Object.keys(arquivos).sort((a, b) => a.replace(/^\./, '').localeCompare(b.replace(/^\./, ''))),
    ...Object.keys(criados).filter(n => !(n in arquivos)).sort(),
    ...Object.keys(bancos).sort(),
  ];
  const ehBanco = aberto in bancos && !(aberto in arquivos);
  const ehCriado = aberto in criados && !(aberto in arquivos);
  const podeEscrever = definicao.editaveis.includes(aberto) && !ehBanco && !ehCriado;
  const conteudo = ehBanco
    ? `[banco de dados SQLite — ${tamanho(bancos[aberto].length)}]\n\nÉ um arquivo binário: o editor não o mostra.\nQuem lê e grava nele é o servidor, pelo node:sqlite.\n`
    : ehCriado ? criados[aberto] : arquivos[aberto] ?? '';
  const linguagem = aberto.endsWith('.js') ? 'javascript' : aberto.endsWith('.json') ? 'json' : 'texto';
  const nomeDaLinguagem = aberto.endsWith('.js') ? 'JavaScript' : aberto.endsWith('.json') ? 'JSON'
    : aberto.endsWith('.md') ? 'Markdown' : 'Texto';
  const criaveis = (definicao.criaveis ?? []).filter(n => !(n in arquivos));

  const ouvindo = situacao === 'ouvindo';

  return (
    <LaboratorioEmTelaCheia trilha={vereda.code} voltarPara={voltarPara ?? `/vereda/${vereda.code}`} titulo={licao.titulo}
      programa="editor-de-codigo" tarefas={tarefas} aviso={aviso} acoes={acoes} rodape={26}>
      <style>{CSS_IDE}</style>
      <style>{CSS_DO_SERVIDOR}</style>
      <div className="ide" data-aba={aba}>
        <CabecalhoDaIde arquivo={aberto} projeto={definicao.projeto} aoAvisar={setAviso} />
        <div className="sv-abas" role="tablist" aria-label="Painéis">
          {(['codigo', 'terminal', navegador ? 'navegador' : 'cliente'] as const).map(a => (
            <button key={a} role="tab" aria-selected={aba === a} onClick={() => setAba(a)}>
              {a === 'codigo' ? 'Código' : a === 'terminal' ? 'Terminal' : a === 'navegador' ? 'Navegador' : 'Cliente'}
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
                  {situacao === 'subindo' ? 'subindo…' : ouvindo ? 'servidor de pé' : situacao === 'parando' ? 'parando…' : situacao === 'testando' ? 'rodando os testes…' : ''}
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
                  placeholder={situacao === 'parado' ? '' : situacao === 'testando' ? 'Os testes estão rodando…' : 'O servidor está de pé — Ctrl+C para parar'}
                  spellCheck={false} autoCapitalize="off" autoComplete="off" />
              </label>
            </div>
          </div>
          {navegador
            ? <section className="sv-site" aria-label="Navegador"><NavegadorDoServidor enviar={enviarPedido} aoAvisar={setAviso} /></section>
            : <ClienteDeTestes porta={3000} colecao={colecao} aoMudarColecao={setColecao} enviar={enviarPedido} aoAvisar={setAviso} />}
        </div>
        <StatusDaIde problemas={0} linhas={contarLinhas(conteudo)} aoAvisar={setAviso}
          linguagem={nomeDaLinguagem} somenteLeitura={!podeEscrever} />
      </div>
    </LaboratorioEmTelaCheia>
  );
}
