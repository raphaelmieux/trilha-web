import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CheckCircle2, Play, Square, RotateCcw, RotateCw, Circle, X, FilePlus2, AlertOctagon, Wifi, WifiOff, Bell } from 'lucide-react';
import LaboratorioEmTelaCheia from './LaboratorioEmTelaCheia';
import { CSS_IDE, CabecalhoDaIde, LateralDaIde, EditorDeCodigo, StatusDaIde } from '../labs/ide';
import { contarLinhas } from '../labs/realce';
import { AppIos, errosDeCompilacao, avisosDeCompilacao, SIMULADORES, PRODUTO, molduraDoSimulador } from '../labs/appIos';
import { executarProgramaSwift, type ResultadoDoSwift } from '../labs/swiftSimulado';
import { Celular, CSS_DO_FLUTTER } from '../labs/TelaDoFlutter';
import { TelaDoIos, CSS_DO_IOS, type AcoesDoIos } from '../labs/TelaDoSwiftUI';
import {
  LICOES_DA_CC_MB004, MODELOS_DO_XCODE, MAIN, assinaturaDoProjeto, projetoDaAssinatura, projetoDoAssistente, identificadorDoPacote,
  type DefinicaoDaLicaoDoXcode, type AssistenteDoXcode, type ContextoDoXcode, type LicaoDaCcMb004,
} from '../labs/metasDaCcMb004';
import { lerRascunho, descartarRascunho } from '../lib/rascunho';
import { useRascunhoLocal } from '../hooks/useRascunhoLocal';
import type { LicaoDeVereda, Vereda } from '../curriculum/veredas';

/**
 * O laboratório de Swift: o terminal com o `swiftc` nas três lições da
 * linguagem, e o Xcode com o simulador de iPhone nas quatro do aplicativo.
 *
 * ── É o Run do Xcode ─────────────────────────────────────────────────────
 * Executar compila o projeto inteiro e abre o app no simulador escolhido.
 * Com erro de compilação nada abre: o navegador de problemas lista os
 * erros, como o Xcode lista. Todo Run começa o app do zero — o processo
 * anterior acaba, e o `@State` vai junto.
 *
 * ── Os botões do simulador são do iPhone, e não do app ──────────────────
 * Girar, ir para o início e fechar o app pelo seletor de apps: são as três
 * saídas da tela que a lição de estado compara, e cada uma faz o que faz num
 * iPhone. Girar não recria nada — é a diferença para o Android da CC-MB003.
 *
 * ── O print de um app vai para o console ────────────────────────────────
 * Embaixo do editor, como no Xcode: é lá que o `onAppear` da lição de ciclo
 * de vida escreve, e é lá que o erro fatal aparece quando o app cai.
 */

interface Rascunho {
  arquivos: Record<string, string>;
  assistente: AssistenteDoXcode | null;
}

export default function LaboratorioDeXcode({ vereda, licao, userId, aoVencer, aoSair, definicao, extra }: {
  vereda: Vereda;
  /* A lição de outra vereda pode trazer a definição pronta: é como a CC-MB005 abre o mesmo laboratório com o projeto dela. */
  licao: Extract<LicaoDeVereda, { tipo: 'swift' }> | { id: string; titulo: string; licao?: undefined };
  userId: string;
  aoVencer: () => Promise<void> | void;
  aoSair: () => void;
  definicao?: DefinicaoDaLicaoDoXcode;
  /** O que a vereda põe em cima dos botões do painel: na CC-MB005, a troca de plataforma. */
  extra?: ReactNode;
}) {
  const def = definicao ?? LICOES_DA_CC_MB004[licao.licao as LicaoDaCcMb004];
  const chave = `${vereda.code}-${licao.id}`;
  const inicial: Rascunho = { arquivos: def.arquivos, assistente: null };

  const [estado, setEstado] = useState<Rascunho>(() => {
    const g = lerRascunho<Rascunho>(userId, chave)?.conteudo;
    if (!g || typeof g !== 'object' || !g.arquivos) return inicial;
    const daPessoa = def.assistente ? g.arquivos
      : { ...def.arquivos, ...Object.fromEntries(def.editaveis.filter(n => typeof g.arquivos[n] === 'string').map(n => [n, g.arquivos[n]])) };
    return { ...inicial, ...g, arquivos: daPessoa };
  });
  const [voltou] = useState(() => !!lerRascunho(userId, chave));
  const { arquivos, assistente } = estado;
  const nomes = Object.keys(arquivos);
  const [aberto, setAberto] = useState(def.abre || nomes.find(n => n.endsWith('ContentView.swift')) || nomes[0] || '');
  const app = useRef<AppIos | null>(null);
  const [, setVersao] = useState(0);
  const redesenhar = useCallback(() => setVersao(v => v + 1), []);
  const [rodado, setRodado] = useState<string | null>(null);
  const [rodadoNoSimulador, setRodadoNoSimulador] = useState<string | null>(null);
  const [painel, setPainel] = useState<'console' | 'problemas'>('console');
  const [problemas, setProblemas] = useState<string[]>([]);
  const [avisos, setAvisos] = useState<string[]>([]);
  const [simulador, setSimulador] = useState<string>(SIMULADORES[0]);
  const [rede, setRede] = useState(true);
  const [execucao, setExecucao] = useState<ResultadoDoSwift | null>(null);
  const [entrada, setEntrada] = useState((def.console?.entrada ?? []).join('\n'));
  const [assistenteAberto, setAssistenteAberto] = useState(false);
  const [entregue, setEntregue] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [aviso, setAviso] = useState(voltou ? 'Seu trabalho voltou como você deixou.' : '');

  useRascunhoLocal(userId, chave, estado, !entregue);

  const mudar = (m: Partial<Rascunho>) => setEstado(e => ({ ...e, ...m }));
  const assinatura = assinaturaDoProjeto(arquivos);
  const velha = rodado !== null && rodado !== assinatura;
  const a = app.current;
  const comando = `swiftc ${[MAIN, ...nomes.filter(n => n.endsWith('.swift') && n !== MAIN)].join(' ')} -o clube && ./clube`;

  /* ── Executar ─────────────────────────────────────────────────────── */

  const executar = () => {
    setAviso('');
    if (def.console) {
      const linhas = entrada.split('\n').filter((l, i, todas) => l !== '' || i < todas.length - 1);
      setExecucao(executarProgramaSwift(arquivos, MAIN, linhas));
      setRodado(assinatura);
      return;
    }
    setRodado(assinatura);
    const erros = errosDeCompilacao(arquivos);
    setAvisos(avisosDeCompilacao(arquivos));
    setProblemas(erros);
    if (erros.length) {
      setPainel('problemas');
      app.current = null;
      redesenhar();
      return;
    }
    /* O disco e a licença de notificar são do aparelho: executar de novo não desinstala. */
    const antes = app.current;
    app.current = new AppIos(arquivos, { simulador, orientacao: antes?.orientacao, disco: antes?.disco, rede });
    if (antes) app.current.permissaoDeNotificar = antes.permissaoDeNotificar;
    app.current.abrir();
    setRodadoNoSimulador(assinatura);
    setPainel('console');
    redesenhar();
  };

  const parar = () => { app.current?.encerrar(); redesenhar(); };

  /* O relógio do aparelho anda com o da página, até o próximo evento marcado: a resposta da rede, o Task.sleep, a notificação. */
  const proximo = app.current?.proximoEvento ?? null;
  useEffect(() => {
    if (proximo === null || !app.current) return undefined;
    const espera = Math.max(16, Math.min(proximo, 1000));
    const t = setTimeout(() => {
      app.current?.passarTempo(espera);
      redesenhar();
    }, espera);
    return () => clearTimeout(t);
  });

  const trocarRede = () => {
    setRede(r => !r);
    if (app.current) app.current.rede = !rede;
  };
  const acao = (f: (x: AppIos) => void) => { if (app.current) { f(app.current); redesenhar(); } };
  const acoesDaTela: AcoesDoIos = useMemo(() => ({
    aoTocar: id => { app.current?.tocar(id); redesenhar(); },
    aoAlternar: id => { app.current?.alternar(id); redesenhar(); },
    aoDigitar: (id, texto) => { app.current?.digitar(id, texto); redesenhar(); },
    aoPasso: (id, d) => { app.current?.passo(id, d); redesenhar(); },
    aoVoltar: () => { app.current?.voltar(); redesenhar(); },
  }), [redesenhar]);

  /* ── As tarefas ───────────────────────────────────────────────────── */

  const resultados = useMemo(() => {
    if (rodado === null) return def.metas.map(m => ({ meta: m, feita: false, motivo: undefined as string | undefined }));
    const ctx: ContextoDoXcode = { arquivos: projetoDaAssinatura(rodado), rodadoNoSimulador, assistente };
    return def.metas.map(m => {
      const feita = m.feita(ctx);
      return { meta: m, feita, motivo: feita ? undefined : m.motivo?.(ctx) };
    });
  }, [def, rodado, rodadoNoSimulador, assistente]);

  const passaram = resultados.filter(r => r.feita).length;
  const podeEntregar = passaram === resultados.length && !velha && rodado !== null;

  const entregar = async () => {
    setSalvando(true);
    await aoVencer();
    descartarRascunho(userId, chave);
    setSalvando(false);
    setEntregue(true);
  };

  if (entregue) {
    return (
      <div className="card p-8 text-center">
        <CheckCircle2 className="w-16 h-16 mx-auto mb-4" style={{ color: 'var(--color-success)' }} />
        <h1 className="text-2xl font-bold mb-2">{licao.titulo} — vencido!</h1>
        <p className="mb-6" style={{ color: 'var(--color-text-muted)' }}>Seu trabalho passou nas {resultados.length} verificações.</p>
        <button onClick={aoSair} className="btn-primary">Voltar para a vereda</button>
      </div>
    );
  }

  const tarefas = resultados.map(r => ({
    id: r.meta.id, titulo: r.meta.titulo, detalhe: r.feita ? undefined : r.motivo, passos: r.meta.passos, feita: r.feita && !velha,
  }));

  const recomecar = () => {
    setEstado(inicial);
    setAberto(def.abre);
    app.current = null;
    setRodado(null);
    setRodadoNoSimulador(null);
    setExecucao(null);
    setProblemas([]);
    setAvisos([]);
    setEntrada((def.console?.entrada ?? []).join('\n'));
    redesenhar();
  };

  const painelDeAcoes = (
    <div className="flex flex-col gap-2">
      {extra}
      <button onClick={entregar} disabled={!podeEntregar || salvando} className="btn-primary w-full disabled:opacity-50">
        {salvando ? 'Salvando…' : velha ? 'Execute de novo' : rodado === null ? 'Execute primeiro'
          : podeEntregar ? 'Entregar' : `Faltam ${resultados.length - passaram}`}
      </button>
      <button onClick={recomecar} className="btn-ghost w-full text-sm inline-flex items-center justify-center gap-1.5">
        <RotateCcw className="w-3.5 h-3.5" /> Recomeçar do zero
      </button>
    </div>
  );

  const podeEscrever = def.assistente ? nomes.includes(aberto) : def.editaveis.includes(aberto);
  const conteudo = arquivos[aberto] ?? '';
  const escrever = (texto: string) => { if (podeEscrever) mudar({ arquivos: { ...arquivos, [aberto]: texto } }); };
  const problemasDe = (nome: string) => (!velha ? problemas.filter(l => l.startsWith(`${nome.split('/').pop()}:`)).length : 0);

  const criarProjeto = (escolha: AssistenteDoXcode) => {
    const novos = projetoDoAssistente(escolha);
    mudar({ arquivos: novos, assistente: escolha });
    setAberto(Object.keys(novos).find(n => n.endsWith('ContentView.swift')) ?? Object.keys(novos)[0]);
    setAssistenteAberto(false);
    app.current = null;
    setRodado(null);
    redesenhar();
  };

  /* ── O terminal ───────────────────────────────────────────────────── */

  if (def.console) {
    return (
      <LaboratorioEmTelaCheia trilha={vereda.code} voltarPara={`/vereda/${vereda.code}`} titulo={licao.titulo}
        programa="xcode" tarefas={tarefas} aviso={aviso} acoes={painelDeAcoes} rodape={26}>
        <style>{CSS_IDE}</style>
        <style>{CSS_DO_LABORATORIO}</style>
        <div className="ide">
          <CabecalhoDaIde arquivo={aberto} projeto={def.projeto} aoAvisar={setAviso} />
          <div className="ide-corpo">
            {nomes.length > 1 && (
              <LateralDaIde projeto={def.projeto} arquivos={nomes.map(nome => ({ nome, problemas: 0 }))} atual={aberto} aoAbrir={setAberto} aoAvisar={setAviso} />
            )}
            <EditorDeCodigo codigo={conteudo} aoMudar={escrever} rotulo={aberto} linguagem="swift" somenteLeitura={!podeEscrever} />
            <div className="xc-lado">
              <div className="xc-barra" role="toolbar" aria-label="Executar">
                <button type="button" className="xc-run" onClick={executar}><Play className="w-3.5 h-3.5" /> Executar</button>
              </div>
              <label className="xc-rotulo" htmlFor="xc-entrada">Entrada — uma linha por <code>readLine()</code></label>
              <textarea id="xc-entrada" className="xc-entrada" value={entrada} onChange={e => setEntrada(e.target.value)} spellCheck={false} />
              <div className="xc-rotulo">Terminal</div>
              <pre className="xc-terminal" aria-live="polite">
                <span className="xc-prompt">~/{def.projeto}$ </span>
                {execucao ? `${comando}\n` : '\n'}
                {execucao === null ? 'Clique em Executar: é o mesmo que digitar o comando acima.' : execucao.saida}
                {execucao?.avisos.map((w, i) => <span key={i} className="xc-aviso">{`${w}\n`}</span>)}
                {execucao?.erro && <span className="xc-erro">{`${execucao.saida && !execucao.saida.endsWith('\n') ? '\n' : ''}${execucao.erro}\n`}</span>}
                {execucao && !execucao.saida && !execucao.erro && <span className="xc-nada">(o programa não escreveu nada)</span>}
              </pre>
              {velha && <p className="xc-velha">O código mudou depois da última execução. As tarefas mostram o resultado de antes — execute de novo.</p>}
            </div>
          </div>
          <StatusDaIde problemas={resultados.length - passaram} linhas={contarLinhas(conteudo)} aoAvisar={setAviso} linguagem="Swift" somenteLeitura={!podeEscrever} />
        </div>
      </LaboratorioEmTelaCheia>
    );
  }

  /* ── O Xcode ──────────────────────────────────────────────────────── */

  let tela;
  if (!a) {
    tela = <div className="xc-desligado">{nomes.length ? 'Clique em Run para abrir o app aqui.' : 'Crie um projeto para ter o que rodar.'}</div>;
  } else if (a.estado === 'aberto') {
    tela = <TelaDoIos arvore={a.arvore()} acoes={acoesDaTela} />;
    if (a.pedindoLicenca) {
      tela = (
        <>
          {tela}
          <div className="xc-licenca-veu">
            <div className="xc-licenca" role="alertdialog" aria-label="Pedido de licença para notificar">
              <p className="xc-licenca-titulo">“{PRODUTO}” Deseja Enviar Notificações</p>
              <p className="xc-licenca-texto">As notificações podem incluir alertas, sons e indicadores no ícone. Isso pode ser configurado nos Ajustes.</p>
              <div className="xc-licenca-botoes">
                <button type="button" onClick={() => acao(x => x.responderLicenca(false))}>Não Permitir</button>
                <button type="button" onClick={() => acao(x => x.responderLicenca(true))}>Permitir</button>
              </div>
            </div>
          </div>
        </>
      );
    }
  } else {
    tela = (
      <div className="xc-inicio">
        <button type="button" className="xc-icone-do-app" onClick={() => acao(x => x.abrir())}>
          <span aria-hidden>{PRODUTO[0]}</span>
          {Object.keys(arquivos)[0]?.split('/')[0] ?? PRODUTO}
        </button>
      </div>
    );
  }

  const faixa = a?.faixas[a.faixas.length - 1];
  if (faixa) {
    tela = (
      <>
        {tela}
        <button type="button" className="xc-faixa" onClick={() => acao(x => x.tocarFaixa())}>
          <Bell className="w-3.5 h-3.5" aria-hidden />
          <span><strong>{faixa.titulo}</strong>{faixa.corpo}</span>
        </button>
      </>
    );
  }

  const queda = a?.queda ?? null;

  return (
    <LaboratorioEmTelaCheia trilha={vereda.code} voltarPara={`/vereda/${vereda.code}`} titulo={licao.titulo}
      programa="xcode" tarefas={tarefas} aviso={aviso} acoes={painelDeAcoes} rodape={26}>
      <style>{CSS_IDE}</style>
      <style>{CSS_DO_FLUTTER}</style>
      <style>{CSS_DO_IOS}</style>
      <style>{CSS_DO_LABORATORIO}</style>

      <div className="ide">
        <CabecalhoDaIde arquivo={nomes.length ? aberto : 'Welcome to Xcode'} projeto={nomes.length ? def.projeto : 'Xcode'} aoAvisar={setAviso} />
        <div className="xc-barra xc-barra-xcode" role="toolbar" aria-label="Executar">
          <button type="button" className="xc-run" onClick={executar} disabled={!nomes.length} title="Run (⌘R)"><Play className="w-3.5 h-3.5" /> Run</button>
          <button type="button" onClick={parar} disabled={!a || a.estado === 'fechado'} title="Stop (⌘.)"><Square className="w-3.5 h-3.5" /> Stop</button>
          <label className="xc-destino">
            <span className="sr-only">Destino</span>
            <select value={simulador} onChange={e => setSimulador(e.target.value)} disabled={!nomes.length}>
              {SIMULADORES.map(s => <option key={s}>{s}</option>)}
            </select>
          </label>
        </div>
        <div className="ide-corpo">
          {nomes.length > 0 && (
            <LateralDaIde projeto={def.projeto} arquivos={nomes.map(nome => ({ nome, problemas: problemasDe(nome) }))} atual={aberto} aoAbrir={setAberto} aoAvisar={setAviso} />
          )}
          {nomes.length === 0 ? (
            <div className="xc-boas-vindas">
              <p className="xc-marca">Welcome to Xcode</p>
              <button type="button" onClick={() => setAssistenteAberto(true)}><FilePlus2 className="w-4 h-4" /> Create New Project…</button>
              <p className="xc-dica">Um projeto novo começa por aqui: o assistente escreve o app e a primeira tela.</p>
            </div>
          ) : (
            <div className="xc-editor">
              {queda && (
                <div className="xc-queda" role="alert">
                  <AlertOctagon className="w-4 h-4" /> Thread 1: {queda.mensagem}{queda.arquivo ? ` — ${queda.arquivo.split('/').pop()}, linha ${queda.linha}` : ''}
                </div>
              )}
              <EditorDeCodigo codigo={conteudo} aoMudar={escrever} rotulo={aberto} linguagem="swift" somenteLeitura={!podeEscrever} />
            </div>
          )}

          <div className="xc-lado">
            <div className="xc-barra" role="toolbar" aria-label="Simulador">
              <button type="button" onClick={() => acao(x => x.girar())} disabled={!a} title="Girar o iPhone"><RotateCw className="w-3.5 h-3.5" /> Girar</button>
              <button type="button" onClick={() => acao(x => x.inicio())} disabled={a?.estado !== 'aberto'} title="Tela de início"><Circle className="w-3.5 h-3.5" /> Início</button>
              <button type="button" onClick={() => acao(x => x.encerrar())} disabled={!a || a.estado === 'fechado'} title="Fechar o app pelo seletor de apps"><X className="w-3.5 h-3.5" /> Fechar app</button>
              <button type="button" onClick={trocarRede} aria-pressed={!rede} title={rede ? 'Ligar o modo avião' : 'Desligar o modo avião'}>
                {rede ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />} {rede ? 'Rede' : 'Modo avião'}
              </button>
            </div>
            <div className="xc-aparelho">
              <Celular aparelho={molduraDoSimulador(simulador)} orientacao={a?.orientacao ?? 'retrato'} alturaMaxima={470} rotulo={`Simulador: ${simulador}`}>{tela}</Celular>
            </div>
            <div className="xc-abas" role="tablist">
              <button type="button" role="tab" aria-selected={painel === 'console'} onClick={() => setPainel('console')}>Console</button>
              <button type="button" role="tab" aria-selected={painel === 'problemas'} onClick={() => setPainel('problemas')}>
                Problemas{problemas.length && !velha ? ` (${problemas.length})` : ''}
              </button>
            </div>
            {painel === 'console' ? (
              <pre className="xc-terminal" aria-live="polite" aria-label="Console">
                {!a?.console.length ? <span className="xc-nada">O que o app escreve com print aparece aqui.</span>
                  : a.console.map((l, i) => <span key={i} className={l.tipo === 'erro' ? 'xc-erro' : undefined}>{`${l.texto}\n`}</span>)}
              </pre>
            ) : (
              <pre className="xc-terminal" aria-label="Problemas">
                {!problemas.length && !avisos.length ? <span className="xc-nada">{rodado ? 'Build Succeeded' : 'Os erros de compilação aparecem aqui.'}</span> : null}
                {problemas.length > 0 && <span className="xc-erro">{`Build Failed\n\n${problemas.join('\n')}\n`}</span>}
                {avisos.map((w, i) => <span key={i} className="xc-aviso">{`${w}\n`}</span>)}
              </pre>
            )}
            {velha && <p className="xc-velha">O código mudou depois da última execução. As tarefas mostram o resultado de antes — execute de novo.</p>}
          </div>
        </div>
        <StatusDaIde problemas={resultados.length - passaram} linhas={contarLinhas(conteudo)} aoAvisar={setAviso} linguagem="Swift" somenteLeitura={!podeEscrever} />
      </div>

      {assistenteAberto && <AssistenteDoXcodeDialogo aoCriar={criarProjeto} aoCancelar={() => setAssistenteAberto(false)} />}
    </LaboratorioEmTelaCheia>
  );
}

/** O assistente de projeto novo, nos dois passos do Xcode: o modelo e as opções do projeto. */
function AssistenteDoXcodeDialogo({ aoCriar, aoCancelar }: { aoCriar: (a: AssistenteDoXcode) => void; aoCancelar: () => void }) {
  const [passo, setPasso] = useState<1 | 2>(1);
  const [modelo, setModelo] = useState('app');
  const [nome, setNome] = useState('');
  const [organizacao, setOrganizacao] = useState('');
  const organizacaoValida = /^[A-Za-z][A-Za-z0-9-]*(\.[A-Za-z][A-Za-z0-9-]*)+$/.test(organizacao);
  return (
    <div className="xc-veu" role="dialog" aria-label="Choose options for your new project">
      <div className="xc-dialogo">
        {passo === 1 ? (
          <>
            <p className="xc-dialogo-titulo">Choose a template for your new project:</p>
            <p className="xc-dialogo-sub">iOS — Application</p>
            <div className="xc-modelos">
              {MODELOS_DO_XCODE.map(m => (
                <button key={m.id} type="button" aria-pressed={modelo === m.id} onClick={() => setModelo(m.id)} disabled={m.id !== 'app'}>
                  <strong>{m.nome}</strong><span>{m.id === 'app' ? m.descricao : `${m.descricao} Fica para outra vereda.`}</span>
                </button>
              ))}
            </div>
            <div className="xc-dialogo-acoes">
              <button type="button" onClick={aoCancelar}>Cancel</button>
              <button type="button" className="xc-primario" onClick={() => setPasso(2)}>Next</button>
            </div>
          </>
        ) : (
          <>
            <p className="xc-dialogo-titulo">Choose options for your new project:</p>
            <label className="xc-campo">Product Name
              <input value={nome} onChange={e => setNome(e.target.value)} spellCheck={false} />
            </label>
            <label className="xc-campo">Team
              <select value="none" disabled><option value="none">None</option></select>
            </label>
            <p className="xc-dialogo-sub">Para rodar no simulador não precisa de time. Para instalar num iPhone de verdade, entra a sua conta Apple; para publicar na App Store, a conta paga do Apple Developer Program.</p>
            <label className="xc-campo">Organization Identifier
              <input value={organizacao} onChange={e => setOrganizacao(e.target.value)} spellCheck={false} autoCapitalize="off" placeholder="br.clube" />
            </label>
            {!!organizacao && !organizacaoValida && <p className="xc-erro-campo">O identificador é um domínio ao contrário, com partes separadas por ponto, como br.clube.</p>}
            <label className="xc-campo">Bundle Identifier
              <input value={nome && organizacao ? identificadorDoPacote(organizacao, nome) : ''} readOnly tabIndex={-1} />
            </label>
            <label className="xc-campo">Interface
              <select value="SwiftUI" disabled><option>SwiftUI</option></select>
            </label>
            <label className="xc-campo">Language
              <select value="Swift" disabled><option>Swift</option></select>
            </label>
            <div className="xc-dialogo-acoes">
              <button type="button" onClick={() => setPasso(1)}>Previous</button>
              <button type="button" onClick={aoCancelar}>Cancel</button>
              <button type="button" className="xc-primario" disabled={!nome.trim() || !organizacaoValida}
                onClick={() => aoCriar({ modelo, nome: nome.trim(), organizacao, interface: 'SwiftUI' })}>Create</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const CSS_DO_LABORATORIO = `
.xc-lado { width: 420px; flex: none; display: flex; flex-direction: column; gap: 6px; padding: 8px;
  border-left: 1px solid var(--ide-borda, #2A2F3A); min-height: 0; overflow: auto; }
.xc-lado > * { flex: none; }
.xc-editor { flex: 1; min-width: 0; display: flex; flex-direction: column; min-height: 0; }
.xc-barra { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; }
.xc-barra-xcode { padding: 6px 8px; border-bottom: 1px solid #2A2F3A; background: #1E1F22; }
.xc-barra button { display: inline-flex; align-items: center; gap: 4px; border: 1px solid #2A2F3A; border-radius: 4px;
  padding: 5px 8px; font-size: 12px; background: #1A1F2B; color: #D7DCE6; cursor: pointer; }
.xc-barra button:disabled { opacity: .45; cursor: default; }
.xc-barra .xc-run { background: #2C6BED; border-color: #2C6BED; color: #fff; font-weight: 700; }
.xc-destino select { background: #1A1F2B; color: #D7DCE6; border: 1px solid #2A2F3A; border-radius: 4px; font-size: 12px; padding: 4px 6px; }
.xc-aparelho { display: flex; justify-content: center; min-height: 200px; }
.xc-abas { display: flex; gap: 2px; }
.xc-abas button { border: 0; background: transparent; color: #8B93A7; font-size: 11px; padding: 4px 8px; text-transform: uppercase;
  letter-spacing: .04em; cursor: pointer; border-bottom: 2px solid transparent; }
.xc-abas button[aria-selected="true"] { color: #D7DCE6; border-bottom-color: #2C6BED; }
.xc-rotulo { font-size: 11px; text-transform: uppercase; letter-spacing: .04em; color: #8B93A7; }
.xc-rotulo code { text-transform: none; letter-spacing: 0; }
.xc-entrada { height: 72px; resize: vertical; border: 1px solid #2A2F3A; border-radius: 4px; background: #10141C; color: #D7DCE6;
  font-family: ui-monospace, monospace; font-size: 12px; padding: 6px; }
.xc-terminal { min-height: 120px; max-height: 260px; overflow: auto; margin: 0; padding: 8px; border: 1px solid #2A2F3A; border-radius: 4px;
  background: #0C0F14; color: #D7DCE6; font-family: ui-monospace, monospace; font-size: 11.5px; white-space: pre-wrap; }
.xc-prompt { color: #7FB685; }
.xc-erro { color: #F2A099; }
.xc-aviso { color: #E0C46C; }
.xc-nada { color: #8B93A7; }
.xc-velha { margin: 0; font-size: 11px; color: #E0A458; line-height: 1.5; }
.xc-queda { display: flex; align-items: center; gap: 6px; padding: 6px 10px; background: #5A1F1C; color: #FFD8D3; font-size: 12px;
  font-family: ui-monospace, monospace; border-bottom: 1px solid #7A2E28; }
.xc-boas-vindas { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; padding: 24px;
  color: #D7DCE6; text-align: center; }
.xc-marca { font-size: 20px; margin: 0; color: #D7DCE6; }
.xc-boas-vindas button { display: inline-flex; align-items: center; gap: 6px; border: 0; border-radius: 6px; padding: 8px 14px;
  background: #2C6BED; color: #fff; font-weight: 600; cursor: pointer; }
.xc-dica { max-width: 320px; font-size: 12px; color: #8B93A7; margin: 0; }
.xc-veu { position: absolute; inset: 0; background: rgba(0,0,0,.55); display: flex; align-items: flex-start; justify-content: center;
  padding: 48px 16px 16px; z-index: 50; }
.xc-dialogo { background: #2B2D30; color: #DFE1E5; border: 1px solid #43454A; border-radius: 10px; width: 100%; max-width: 540px;
  padding: 18px; display: flex; flex-direction: column; gap: 10px; font-size: 13px; max-height: calc(100% - 64px); overflow: auto; }
.xc-dialogo p { margin: 0; color: #DFE1E5; }
.xc-dialogo-titulo { font-size: 15px; font-weight: 600; }
.xc-dialogo .xc-dialogo-sub { color: #9DA0A8; }
.xc-modelos { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; }
.xc-modelos button { display: flex; flex-direction: column; gap: 4px; text-align: left; border: 1px solid #43454A; border-radius: 6px;
  background: #1E1F22; color: #DFE1E5; padding: 10px; cursor: pointer; font-size: 12px; }
.xc-modelos button span { color: #9DA0A8; }
.xc-modelos button:disabled { opacity: .55; cursor: default; }
.xc-modelos button[aria-pressed="true"] { border-color: #2C6BED; background: #25324D; }
.xc-campo { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: #9DA0A8; }
.xc-campo input, .xc-campo select { background: #1E1F22; color: #DFE1E5; border: 1px solid #43454A; border-radius: 4px; padding: 6px 8px; font-size: 13px; }
.xc-campo input[readonly] { color: #9DA0A8; }
.xc-erro-campo { color: #F2A099 !important; font-size: 12px; }
.xc-dialogo-acoes { display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px; }
.xc-dialogo-acoes button { border: 1px solid #43454A; border-radius: 4px; background: transparent; color: #DFE1E5; padding: 6px 14px; cursor: pointer; font-size: 13px; }
.xc-dialogo-acoes .xc-primario { background: #2C6BED; border-color: #2C6BED; color: #fff; }
.xc-dialogo-acoes button:disabled { opacity: .45; cursor: default; }
.xc-desligado { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; padding: 24px; text-align: center;
  color: #3C3C43; font-size: 14px; background: #F2F2F7; }
.xc-inicio { position: absolute; inset: 0; background: linear-gradient(160deg, #3A7BD5, #1E3C72); display: flex; align-items: flex-start;
  justify-content: flex-start; padding: 40px 24px; }
.xc-icone-do-app { display: flex; flex-direction: column; align-items: center; gap: 6px; border: 0; background: transparent; color: #fff;
  font: 12px -apple-system, system-ui, sans-serif; cursor: pointer; max-width: 80px; text-align: center; }
.xc-icone-do-app span { width: 60px; height: 60px; border-radius: 14px; background: #FFFFFF; color: #2C6BED; font-size: 28px; font-weight: 700;
  display: flex; align-items: center; justify-content: center; }
/* A caixa de licença é do sistema, e não do app: o desenho é o do iOS, por cima de tudo. */
.xc-licenca-veu { position: absolute; inset: 0; z-index: 5; background: rgba(0, 0, 0, 0.35); display: flex; align-items: center; justify-content: center; padding: 24px; }
.xc-licenca { width: 100%; max-width: 270px; border-radius: 14px; background: rgba(242, 242, 247, 0.98); color: #000; text-align: center;
  font: 13px -apple-system, system-ui, sans-serif; overflow: hidden; }
.xc-licenca-titulo { font-weight: 600; font-size: 15px; padding: 18px 16px 4px; margin: 0; }
.xc-licenca-texto { padding: 0 16px 16px; margin: 0; color: #1C1C1E; }
.xc-licenca-botoes { display: grid; grid-template-columns: 1fr 1fr; border-top: 1px solid #C6C6C8; }
.xc-licenca-botoes button { border: 0; background: transparent; padding: 11px 0; font: inherit; font-size: 15px; color: #0A63D8; cursor: pointer; }
.xc-licenca-botoes button + button { border-left: 1px solid #C6C6C8; font-weight: 600; }
/* A faixa da notificação desce no alto da tela, sobre o app ou sobre a tela de início. */
.xc-faixa { position: absolute; top: 10px; left: 10px; right: 10px; z-index: 6; display: flex; gap: 8px; align-items: flex-start; text-align: left;
  border: 0; border-radius: 16px; padding: 10px 12px; background: rgba(255, 255, 255, 0.96); color: #000; cursor: pointer;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.25); font: 12px -apple-system, system-ui, sans-serif; }
.xc-faixa strong { display: block; font-size: 13px; }

@media (max-width: 900px) {
  .ide-corpo { flex-direction: column; overflow: auto; }
  .ide-codigo { min-height: 240px; }
  .xc-lado { width: 100%; flex: none; border-left: 0; border-top: 1px solid #2A2F3A; }
}
`;
