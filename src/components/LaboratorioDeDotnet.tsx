import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CheckCircle2, Eraser, FilePlus2, Hammer, ListChecks, Play, RotateCcw, Square, TestTube2 } from 'lucide-react';
import LaboratorioEmTelaCheia from './LaboratorioEmTelaCheia';
import ClienteDeTestes from './ClienteDeTestes';
import { CSS_IDE, CabecalhoDaIde, LateralDaIde, EditorDeCodigo, StatusDaIde } from '../labs/ide';
import { contarLinhas } from '../labs/realce';
import { CSS_DO_SERVIDOR } from '../labs/cssDoServidor';
import { iniciarAspNet, CONFIGURACAO_DO_MODELO, type ProcessoAspNet } from '../labs/aspnetSimulado';
import { interpretarDotnet, fontesDoDotnet, diretorioDoTerminal, PASTA_DO_PROJETO, PROJETO_DA_API, type ExecucaoDoDotnet } from '../labs/terminalDoDotnet';
import { LICOES_DA_CC_BE002, type ContextoDoDotnet, type DefinicaoDaLicao, type LicaoDaCcBe002 } from '../labs/metasDaCcBe002';
import { conferirNoCsharp, arquivosDaApi, LEITURA_CSHARP, type ConferenciaNoCsharp, type DefinicaoDoProjetoCsharp } from '../labs/projetoDeServidorCsharp';
import { PORTA_DA_API, type ContextoDoServico } from '../labs/projetoDeServidor';
import { tamanho, type ItemDaColecao, type PedidoDoCliente } from '../labs/clienteHttp';
import { carregarSqlite as carregarSqliteDoNavegador } from '../labs/sqliteNoNavegador';
import type { PastaCs } from '../labs/csharpSimulado';
import type { FalhaDoPedido } from '../labs/nodeSimulado';
import type { PedidoHttp, RespostaHttp } from '../labs/servidorSimulado';
import type { Bancos, MotorSqlJs } from '../labs/sqliteNoNode';
import { lerRascunho, descartarRascunho } from '../lib/rascunho';
import { useRascunhoLocal } from '../hooks/useRascunhoLocal';
import { useMontado } from '../hooks/useMontado';
import type { Vereda } from '../curriculum/veredas';

/**
 * O laboratório da CC-BE002: o editor com a pasta do projeto, o terminal do
 * `dotnet` embaixo, e — nas lições de API — o cliente de testes ao lado.
 *
 * ── Compilar vem antes de rodar ──────────────────────────────────────────
 * O `dotnet run` de um programa que não compila não roda linha nenhuma: o
 * terminal mostra os erros, com o caminho, a linha e a coluna, e para. É a
 * diferença que a vereda inteira ensina, e por isso o terminal tem botões
 * para os três comandos — run, build e test —, e não um "Executar" só.
 *
 * ── O servidor de pé ─────────────────────────────────────────────────────
 * Nas lições de API o `dotnet run` não termina: o servidor fica ouvindo na
 * porta 5000 até o Ctrl+C, e mudar o código não muda o servidor que está de
 * pé. O simulador de C# roda na mesma thread da tela — ele conta passos e
 * para sozinho no laço sem fim —, e o banco é o arquivo `clube.db` da pasta,
 * que sobrevive a parar e subir de novo.
 *
 * ── O que a pessoa fez ───────────────────────────────────────────────────
 * Cada comando do terminal e cada pedido do cliente fica registrado com as
 * fontes de então. As tarefas leem o código de agora — compilando, rodando e
 * subindo o servidor escondido — e o registro, para o que só acontece
 * fazendo: ver o compilador recusar, ver o dado voltar depois de reiniciar.
 *
 * ── O projeto da CC-BE006 ────────────────────────────────────────────────
 * Com `projeto`, a pasta é a solução inteira — a API em `Clube/`, os testes
 * em `Clube.Testes/` — e o terminal abre nela: o `dotnet run` precisa do
 * `--project Clube`, o `dotnet test` acha os dois projetos, e o `export`
 * põe a chave no ambiente que o próximo `dotnet run` leva. A API ouve na
 * porta 3000, e o log e o banco que ela escreve aparecem na pasta, só de
 * leitura. As tarefas são as do Serviço, escritas uma vez para as três
 * linguagens, e o botão Conferir sobe a API escondida com os cenários delas.
 */

interface Guardado { arquivos: PastaCs; entrada: string; colecao: ItemDaColecao[]; ambiente?: Record<string, string> }

export default function LaboratorioDeDotnet({ vereda, licao, userId, aoVencer, aoSair, carregarSqlite, projeto, extra }: {
  vereda: Vereda;
  /** A lição da CC-BE002, ou só o id e o título quando quem a monta é o projeto da CC-BE006. */
  licao: { id: string; titulo: string; licao?: string };
  userId: string;
  aoVencer: () => Promise<void> | void;
  aoSair: () => void;
  /** Quem baixa o SQLite: o WebAssembly no navegador, o do Node nas travas. */
  carregarSqlite?: () => Promise<MotorSqlJs>;
  /** O projeto da CC-BE006 em C#: a solução de partida, o ambiente e as tarefas do Serviço. */
  projeto?: DefinicaoDoProjetoCsharp;
  /** O que o laboratório que o chama põe no fim do painel: na CC-BE006, o botão de trocar de linguagem. */
  extra?: ReactNode;
}) {
  const definicao: DefinicaoDaLicao = projeto
    ? { modo: 'solucao', arquivos: projeto.arquivos, editaveis: projeto.editaveis, abre: projeto.abre, metas: [] }
    : LICOES_DA_CC_BE002[licao.licao as LicaoDaCcBe002];
  const { modo } = definicao;
  const porta = projeto ? PORTA_DA_API : 5000;
  const chave = `${vereda.code}-${licao.id}`;
  const montado = useMontado();

  const [guardado] = useState(() => {
    const g = lerRascunho<Guardado>(userId, chave)?.conteudo;
    return g && typeof g === 'object' && g.arquivos ? g : null;
  });
  const [arquivos, setArquivos] = useState<PastaCs>(() => {
    const base = { ...definicao.arquivos };
    if (guardado) for (const [n, t] of Object.entries(guardado.arquivos)) if (typeof t === 'string' && definicao.editaveis.includes(n)) base[n] = t;
    return base;
  });
  const [entrada, setEntrada] = useState(() => guardado?.entrada ?? definicao.entrada ?? '');
  const [colecao, setColecao] = useState<ItemDaColecao[]>(() => guardado?.colecao ?? []);
  const [ambiente, setAmbiente] = useState<Record<string, string>>(() => guardado?.ambiente ?? projeto?.ambiente ?? {});
  const [aviso, setAviso] = useState(guardado ? 'Seu projeto voltou como você deixou.' : '');
  const [aberto, setAberto] = useState(definicao.abre);
  const [entregue, setEntregue] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [aba, setAba] = useState<'codigo' | 'terminal' | 'cliente'>('codigo');
  const [execucoes, setExecucoes] = useState<ExecucaoDoDotnet[]>([]);
  const [cliente, setCliente] = useState<PedidoDoCliente[]>([]);
  const [sqlite, setSqlite] = useState<MotorSqlJs | undefined>(undefined);

  const paraGuardar = useMemo<Guardado>(() => ({
    arquivos: Object.fromEntries(Object.entries(arquivos).filter(([n]) => definicao.editaveis.includes(n))),
    entrada, colecao, ambiente,
  }), [arquivos, entrada, colecao, ambiente, definicao.editaveis]);
  useRascunhoLocal(userId, chave, paraGuardar, !entregue);

  /* O SQLite só baixa na lição que tem servidor: a do banco precisa dele para subir, e as tarefas para conferir. */
  useEffect(() => {
    if (modo !== 'servidor' && modo !== 'solucao') return;
    let vivo = true;
    void (carregarSqlite ?? carregarSqliteDoNavegador)().then(m => { if (vivo) setSqlite(m); });
    return () => { vivo = false; };
  }, [modo, carregarSqlite]);

  /* ── O terminal ──────────────────────────────────────────────────────── */

  const [tela, setTela] = useState<{ texto: string; tipo: 'prompt' | 'saida' | 'erro' }[]>([]);
  const [linha, setLinha] = useState('');
  const [anteriores, setAnteriores] = useState<string[]>([]);
  const [ouvindo, setOuvindo] = useState(false);
  const processo = useRef<ProcessoAspNet | null>(null);
  const execucao = useRef<{ id: number; fontes: string; mostrado: number; erroMostrado: boolean } | null>(null);
  const contador = useRef(0);
  const bancos = useRef<Bancos>({});
  const [arquivosDoBanco, setArquivosDoBanco] = useState<Bancos>({});
  /* O que a API do projeto escreve no disco — o log —, que sobrevive a parar e subir. */
  const disco = useRef<Record<string, string>>({});
  const [escritos, setEscritos] = useState<Record<string, string>>({});
  const escrever = (texto: string, tipo: 'prompt' | 'saida' | 'erro' = 'saida') => {
    if (texto) setTela(t => [...t, { texto, tipo }].slice(-400));
  };
  const diretorio = diretorioDoTerminal(modo);

  useEffect(() => () => { processo.current?.parar(); }, []);

  /** O que o servidor escreveu desde a última vez, e o erro se ele caiu. */
  const acompanhar = useCallback(() => {
    const p = processo.current;
    const x = execucao.current;
    if (!p || !x) return;
    const e = p.estado();
    if (e.saida.length > x.mostrado) { escrever(e.saida.slice(x.mostrado)); x.mostrado = e.saida.length; }
    if (e.erro && !x.erroMostrado) { escrever(`${e.erro}\n`, 'erro'); x.erroMostrado = true; }
    setArquivosDoBanco({ ...bancos.current });
    disco.current = e.disco;
    setEscritos({ ...e.disco });
    if (!e.vivo) { processo.current = null; setOuvindo(false); }
  }, []);

  const subir = useCallback(() => {
    if (!sqlite && Object.values(arquivos).some(t => /UseSqlite/.test(t))) {
      escrever('[simulador] O banco ainda está carregando. Espere um instante e rode de novo.\n', 'erro');
      return;
    }
    contador.current += 1;
    execucao.current = { id: contador.current, fontes: fontesDoDotnet(arquivos), mostrado: 0, erroMostrado: false };
    const p = projeto
      ? iniciarAspNet(arquivosDaApi(arquivos), { sqlite, bancos: bancos.current, disco: disco.current, env: ambiente, pasta: `${PASTA_DO_PROJETO}/${PROJETO_DA_API}` })
      : iniciarAspNet({ ...CONFIGURACAO_DO_MODELO, ...arquivos }, { sqlite, bancos: bancos.current, pasta: PASTA_DO_PROJETO });
    const e = p.estado();
    if (!e.compilou) {
      escrever(`${e.erro ?? ''}\n\nOcorreu uma falha no build. Corrija os erros de build e execute novamente.\n`, 'erro');
      setExecucoes(x => [...x, { comando: 'run', fontes: execucao.current!.fontes, compilou: false, erros: (e.erro ?? '').split('\n'), avisos: e.avisos }]);
      execucao.current = null;
      return;
    }
    setExecucoes(x => [...x, { comando: 'run', fontes: execucao.current!.fontes, compilou: true, erros: [], avisos: e.avisos }]);
    processo.current = p;
    setOuvindo(e.vivo);
    acompanhar();
  }, [arquivos, sqlite, acompanhar, projeto, ambiente]);

  const pararServidor = useCallback(() => {
    const p = processo.current;
    if (!p) return;
    escrever('^C\n');
    p.parar();
    acompanhar();
    processo.current = null;
    execucao.current = null;
    setOuvindo(false);
  }, [acompanhar]);

  const rodar = useCallback((texto: string) => {
    const l = texto.trim();
    if (ouvindo) return;
    escrever(`~/${diretorio}$ ${l}\n`, 'prompt');
    if (!l) return;
    setAnteriores(a => [...a.filter(x => x !== l), l].slice(-30));
    /* O cat lê também o que a API escreveu — o log —, que mora na pasta do projeto dela. */
    const escritosNaPasta = projeto ? Object.fromEntries(Object.entries(disco.current).map(([n, t]) => [`${PROJETO_DA_API}/${n}`, t])) : {};
    const acao = interpretarDotnet(l, { arquivos: { ...escritosNaPasta, ...arquivos }, modo, entrada: entrada.split('\n'), ambiente });
    if (acao.tipo === 'servidor') { subir(); return; }
    if (acao.tipo === 'ambiente') { setAmbiente(acao.ambiente); escrever(acao.saida); return; }
    if (acao.limpar) { setTela([]); return; }
    escrever(acao.saida, acao.codigo === 0 ? 'saida' : 'erro');
    if (acao.execucao) setExecucoes(x => [...x, acao.execucao!].slice(-60));
  }, [ouvindo, diretorio, arquivos, modo, entrada, ambiente, subir, projeto]);

  const terminalRef = useRef<HTMLPreElement>(null);
  useEffect(() => {
    const t = terminalRef.current;
    if (t) t.scrollTop = t.scrollHeight;
  }, [tela]);

  const aoTeclarNoTerminal = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { e.preventDefault(); const l = linha; setLinha(''); rodar(l); }
    if (e.key === 'ArrowUp' && anteriores.length > 0) {
      e.preventDefault();
      const i = anteriores.indexOf(linha);
      setLinha(anteriores[i <= 0 ? anteriores.length - 1 : i - 1]);
    }
  };
  const aoTeclarNoPainel = (e: React.KeyboardEvent) => {
    if (e.ctrlKey && (e.key === 'c' || e.key === 'C') && ouvindo) { e.preventDefault(); pararServidor(); }
  };

  /* ── O cliente ───────────────────────────────────────────────────────── */

  const enviarPedido = useCallback(async (p: PedidoHttp, rodada?: number): Promise<RespostaHttp | FalhaDoPedido> => {
    const x = execucao.current;
    let r: RespostaHttp | FalhaDoPedido;
    if (!processo.current || !x) r = { falha: 'recusado', mensagem: `connect ECONNREFUSED 127.0.0.1:${p.porta}` };
    else {
      r = processo.current.pedir(p);
      acompanhar();
    }
    setCliente(c => [...c, { pedido: p, resposta: r, execucao: x?.id ?? null, fontes: x?.fontes ?? null, ...(rodada ? { rodada } : {}) }].slice(-200));
    return r;
  }, [acompanhar]);

  /* ── As tarefas ──────────────────────────────────────────────────────── */

  const ctx = useMemo<ContextoDoDotnet>(() => ({ arquivos, execucoes, cliente, sqlite }), [arquivos, execucoes, cliente, sqlite]);

  /* A conferência do projeto vale para as fontes e o ambiente de quando rodou: mudou, ficou velha. */
  const chaveDaConferencia = `${fontesDoDotnet(arquivos)}\u0000${JSON.stringify(ambiente)}`;
  const [doProjeto, setDoProjeto] = useState<{ chave: string; r: ConferenciaNoCsharp } | null>(null);
  const [conferindo, setConferindo] = useState(false);
  const conferir = async () => {
    if (!projeto) return;
    if (!sqlite) { setAviso('O banco ainda está carregando. Espere um instante e confira de novo.'); return; }
    setConferindo(true);
    setAviso('');
    const chaveAgora = chaveDaConferencia;
    const r = await conferirNoCsharp(projeto.licao, arquivos, { ambiente, sqlite });
    if (!montado.current) return;
    setDoProjeto({ chave: chaveAgora, r });
    setConferindo(false);
  };
  const ctxDoProjeto = useMemo<ContextoDoServico>(() => {
    const valida = doProjeto && doProjeto.chave === chaveDaConferencia ? doProjeto.r : null;
    return { arquivos, cenarios: valida?.cenarios ?? null, testes: valida?.testes ?? null, linguagem: LEITURA_CSHARP };
  }, [arquivos, doProjeto, chaveDaConferencia]);

  const tarefas = useMemo(() => (projeto
    ? projeto.metas.map(m => {
      const feita = m.feita(ctxDoProjeto);
      return { id: m.id, titulo: m.titulo, passos: m.passos.csharp ?? [], feita, detalhe: feita ? undefined : m.motivo?.(ctxDoProjeto) };
    })
    : definicao.metas.map(m => {
      const feita = m.feita(ctx);
      return { id: m.id, titulo: m.titulo, passos: m.passos, feita, detalhe: feita ? undefined : m.motivo?.(ctx) };
    })), [projeto, ctxDoProjeto, definicao.metas, ctx]);
  const faltam = tarefas.filter(t => !t.feita).length;

  const entregar = async () => {
    setSalvando(true);
    await aoVencer();
    if (!montado.current) return;
    descartarRascunho(userId, chave);
    processo.current?.parar();
    setSalvando(false);
    setEntregue(true);
  };

  const recomecar = () => {
    processo.current?.parar();
    processo.current = null;
    execucao.current = null;
    bancos.current = {};
    disco.current = {};
    setEscritos({});
    setAmbiente(projeto?.ambiente ?? {});
    setDoProjeto(null);
    setOuvindo(false);
    setArquivos({ ...definicao.arquivos });
    setEntrada(definicao.entrada ?? '');
    setArquivosDoBanco({});
    setColecao([]);
    setCliente([]);
    setExecucoes([]);
    setTela([]);
    setAberto(definicao.abre);
    setAviso('');
  };

  if (entregue) {
    return (
      <div className="card p-8 text-center">
        <CheckCircle2 className="w-16 h-16 mx-auto mb-4" style={{ color: 'var(--color-success)' }} />
        <h1 className="text-2xl font-bold mb-2">{licao.titulo} — vencido!</h1>
        <p className="mb-6" style={{ color: 'var(--color-text-muted)' }}>O programa faz o que devia.</p>
        <button onClick={aoSair} className="btn-primary">Voltar para a vereda</button>
      </div>
    );
  }

  const acoes = (
    <div className="flex flex-col gap-2">
      {projeto && (
        <button onClick={() => { void conferir(); }} disabled={conferindo}
          className="btn-secondary w-full inline-flex items-center justify-center gap-1.5 disabled:opacity-50">
          <ListChecks className="w-4 h-4" /> {conferindo ? 'Conferindo…' : 'Conferir'}
        </button>
      )}
      <button onClick={entregar} disabled={faltam > 0 || salvando} className="btn-primary w-full disabled:opacity-50">
        {salvando ? 'Salvando…' : faltam === 0 ? 'Concluir a lição' : `Faltam ${faltam}`}
      </button>
      <button onClick={recomecar} className="btn-ghost w-full text-sm inline-flex items-center justify-center gap-1.5">
        <RotateCcw className="w-3.5 h-3.5" /> Recomeçar do zero
      </button>
      {extra}
    </div>
  );

  /* ── A pasta ─────────────────────────────────────────────────────────── */

  /* O que o programa gravou mora na pasta de onde ele roda: a do projeto da API, no projeto da CC-BE006. */
  const naPasta = (n: string) => (projeto ? `${PROJETO_DA_API}/${n}` : n);
  const doBanco = Object.fromEntries(Object.entries(arquivosDoBanco).map(([n, b]) => [naPasta(n), b]));
  const doDisco = Object.fromEntries(Object.entries(escritos).map(([n, t]) => [naPasta(n), t]));
  const nomes = [
    ...Object.keys(arquivos).filter(n => !n.endsWith('appsettings.json') && !n.endsWith('appsettings.Development.json')).sort((a, b) => a.localeCompare(b)),
    ...Object.keys(doDisco).filter(n => !(n in arquivos)).sort(),
    ...Object.keys(doBanco).sort(),
  ];
  const ehBanco = aberto in doBanco && !(aberto in arquivos);
  const ehEscrito = aberto in doDisco && !(aberto in arquivos);
  const podeEscrever = definicao.editaveis.includes(aberto) && !ehBanco && !ehEscrito;
  const conteudo = ehBanco
    ? `[banco de dados SQLite — ${tamanho(doBanco[aberto].length)}]\n\nÉ um arquivo binário: o editor não o mostra.\nQuem lê e grava nele é o servidor, pelo Entity Framework.\n`
    : ehEscrito ? doDisco[aberto] : arquivos[aberto] ?? '';
  const comServidor = modo === 'servidor' || modo === 'solucao';
  /* Os arquivos que a lição pede para criar e que ainda não existem. */
  const criaveis = (projeto?.criaveis ?? []).filter(n => !(n in arquivos));
  const comandoDeRodar = projeto ? `dotnet run --project ${PROJETO_DA_API}` : 'dotnet run';

  return (
    <LaboratorioEmTelaCheia trilha={vereda.code} voltarPara={`/vereda/${vereda.code}`} titulo={licao.titulo}
      programa="editor-de-codigo" tarefas={tarefas} aviso={aviso} acoes={acoes} rodape={26}>
      <style>{CSS_IDE}</style>
      <style>{CSS_DO_SERVIDOR}</style>
      <style>{CSS_DO_DOTNET}</style>
      <div className="ide" data-aba={aba}>
        <CabecalhoDaIde arquivo={aberto} projeto="Clube" aoAvisar={setAviso} />
        <div className="sv-abas" role="tablist" aria-label="Painéis">
          {(comServidor ? (['codigo', 'terminal', 'cliente'] as const) : (['codigo', 'terminal'] as const)).map(a => (
            <button key={a} role="tab" aria-selected={aba === a} onClick={() => setAba(a)}>
              {a === 'codigo' ? 'Código' : a === 'terminal' ? 'Terminal' : 'Cliente'}
            </button>
          ))}
        </div>
        <div className="ide-corpo">
          <div className="sv-pasta">
            <LateralDaIde projeto="Clube" arquivos={nomes.map(nome => ({ nome, problemas: 0 }))}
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
              <EditorDeCodigo codigo={conteudo} rotulo={aberto} linguagem={linguagemDe(aberto, ehBanco)} somenteLeitura={!podeEscrever}
                aoMudar={texto => { if (podeEscrever) setArquivos(p => ({ ...p, [aberto]: texto })); }} />
            </div>
            <div className="sv-terminal" onKeyDown={aoTeclarNoPainel}>
              <div className="sv-barra">
                <span className="sv-rotulo">Terminal</span>
                <span className={`sv-estado ${ouvindo ? 'sv-ouvindo' : ''}`}>{ouvindo ? `servidor de pé em localhost:${porta}` : ''}</span>
                {modo !== 'testes' && (
                  <button onClick={() => rodar(comandoDeRodar)} disabled={ouvindo} title={`Digita: ${comandoDeRodar}`}>
                    <Play className="w-3.5 h-3.5" /> dotnet run
                  </button>
                )}
                <button onClick={() => rodar('dotnet build')} disabled={ouvindo} title="Digita: dotnet build" className="dn-build">
                  <Hammer className="w-3.5 h-3.5" /> dotnet build
                </button>
                {(modo === 'testes' || modo === 'solucao') && (
                  <button onClick={() => rodar('dotnet test')} disabled={ouvindo} title="Digita: dotnet test">
                    <TestTube2 className="w-3.5 h-3.5" /> dotnet test
                  </button>
                )}
                {comServidor && (
                  <button onClick={pararServidor} disabled={!ouvindo} title="Ctrl+C" className="sv-parar">
                    <Square className="w-3.5 h-3.5" /> Parar (Ctrl+C)
                  </button>
                )}
                <button onClick={() => setTela([])} className="sv-limpar" title="Limpar o terminal" aria-label="Limpar o terminal">
                  <Eraser className="w-3.5 h-3.5" />
                </button>
              </div>
              {modo === 'console' && (
                <label className="dn-entrada">
                  <span>Entrada — o que o Console.ReadLine() lê, uma linha por vez</span>
                  <textarea value={entrada} onChange={e => setEntrada(e.target.value)} rows={2} spellCheck={false}
                    aria-label="Entrada do programa" />
                </label>
              )}
              <pre className="sv-saida" ref={terminalRef} aria-live="polite" tabIndex={0}>
                {tela.length === 0 && !ouvindo && (
                  <span className="sv-nada">{`Digite um comando embaixo — ${modo === 'testes' ? 'dotnet test' : comandoDeRodar}, dotnet build, ${projeto ? 'dotnet test, export, ' : ''}ls, cat — ou use os botões.\n`}</span>
                )}
                {tela.map((t, i) => (
                  <span key={i} className={t.tipo === 'prompt' ? 'sv-prompt' : t.tipo === 'erro' ? 'sv-erro' : undefined}>{t.texto}</span>
                ))}
              </pre>
              <label className="sv-linha">
                <span className="sv-prompt">{ouvindo ? '' : `~/${diretorio}$`}</span>
                <input value={linha} onChange={e => setLinha(e.target.value)} onKeyDown={aoTeclarNoTerminal}
                  disabled={ouvindo} aria-label="Linha de comando"
                  placeholder={ouvindo ? 'O servidor está de pé — Ctrl+C para parar' : ''}
                  spellCheck={false} autoCapitalize="off" autoComplete="off" />
              </label>
            </div>
          </div>
          {comServidor && (
            <ClienteDeTestes porta={porta} colecao={colecao} aoMudarColecao={setColecao} enviar={enviarPedido} aoAvisar={setAviso} />
          )}
        </div>
        <StatusDaIde problemas={0} linhas={contarLinhas(conteudo)} aoAvisar={setAviso}
          linguagem={aberto.endsWith('.cs') ? 'C#' : 'Texto'} somenteLeitura={!podeEscrever} />
      </div>
    </LaboratorioEmTelaCheia>
  );
}

const CSS_DO_DOTNET = `
.sv-barra .dn-build { background: #2A2F3A; color: #D7DCE6; }
.dn-entrada { display: flex; flex-direction: column; gap: 3px; padding: 5px 10px; border-bottom: 1px solid #1F242D;
  font-size: 11px; color: #A8B0C2; }
.dn-entrada textarea { resize: vertical; min-height: 34px; background: #0F1217; color: #D7DCE6; border: 1px solid #343A46;
  border-radius: 4px; padding: 4px 6px; font-family: ui-monospace, monospace; font-size: 12px; }
`;

/* A cor de cada arquivo da pasta: o projeto é XML, as configurações são JSON. */
function linguagemDe(nome: string, ehBanco: boolean): 'csharp' | 'json' | 'html' | 'texto' {
  if (ehBanco) return 'texto';
  if (nome.endsWith('.cs')) return 'csharp';
  if (nome.endsWith('.json')) return 'json';
  if (nome.endsWith('.csproj')) return 'html';
  return 'texto';
}
