import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  CheckCircle2, Play, RotateCcw, RotateCw, Power, Wifi, WifiOff, Network, Smartphone, Terminal as IconeDoTerminal, Bell,
} from 'lucide-react';
import LaboratorioEmTelaCheia from './LaboratorioEmTelaCheia';
import { CSS_IDE, CabecalhoDaIde, LateralDaIde, EditorDeCodigo, StatusDaIde } from '../labs/ide';
import { contarLinhas } from '../labs/realce';
import { AppFlutter, compilarFlutter, type Moldura, type Disco, type LinhaDoConsole, type NoDaArvore, type Orientacao } from '../labs/appFlutter';
import { Celular, CSS_DO_FLUTTER, TelaDoAplicativo, type AcoesDaTela } from '../labs/TelaDoFlutter';
import {
  LICOES_DA_CC_MB002, assinaturaDaPasta, type DefinicaoDaLicaoDeFlutter, type ContextoDoFlutter, type LicaoDaCcMb002, type TerminalDoFlutter,
} from '../labs/metasDaCcMb002';
import { lerRascunho, descartarRascunho } from '../lib/rascunho';
import { useRascunhoLocal } from '../hooks/useRascunhoLocal';
import type { LicaoDeVereda, Vereda } from '../curriculum/veredas';

const NOME_DO_APARELHO: Record<Moldura, string> = { android: 'Android', iphone: 'iPhone', tablet: 'tablet Android', ipad: 'iPad' };

/**
 * O laboratório de Flutter: o editor com o projeto, o celular ao lado e o
 * console embaixo dele.
 *
 * ── É o `flutter run` ────────────────────────────────────────────────────
 * Executar compila o projeto inteiro e abre o aplicativo no aparelho
 * escolhido. Com erro de compilação nada abre — o console mostra o erro,
 * como o `flutter run` mostra —, e é a diferença que a vereda anterior
 * ensinou. Todo Executar começa do zero: é o reinício completo do Flutter (o
 * R maiúsculo do terminal), e não a recarga que guarda o estado.
 *
 * ── O celular é de mentira, e o tempo é de verdade ───────────────────────
 * O relógio do aplicativo anda com o relógio da página: a resposta da rede
 * leva quase um segundo para chegar, e é nesse quase um segundo que o
 * indicador de carregamento aparece. As tarefas não esperam: elas abrem o
 * aplicativo escondido e pulam o relógio para a frente.
 *
 * O que fica em cima do celular é do aparelho, e não do aplicativo: girar,
 * desligar a rede, fechar o app. O disco do aparelho sobrevive a fechar e
 * a executar de novo — é o armazenamento local do requisito 4.6 — e só se
 * perde em Recomeçar, que é desinstalar.
 */
export default function LaboratorioDeFlutter({ vereda, licao, userId, aoVencer, aoSair, definicao, extra }: {
  vereda: Vereda;
  /* A lição de outra vereda pode trazer a definição pronta: é como a CC-MB005 abre o mesmo laboratório com o projeto dela. */
  licao: Extract<LicaoDeVereda, { tipo: 'flutter' }> | { id: string; titulo: string; licao?: undefined };
  userId: string;
  aoVencer: () => Promise<void> | void;
  aoSair: () => void;
  definicao?: DefinicaoDaLicaoDeFlutter;
  /** O que a vereda põe em cima dos botões do painel: na CC-MB005, a troca de plataforma. */
  extra?: ReactNode;
}) {
  const def = definicao ?? LICOES_DA_CC_MB002[licao.licao as LicaoDaCcMb002];
  const chave = `${vereda.code}-${licao.id}`;

  const [arquivos, setArquivos] = useState<Record<string, string>>(() => {
    const g = lerRascunho<Record<string, string>>(userId, chave);
    if (!g?.conteudo || typeof g.conteudo !== 'object') return def.arquivos;
    const daPessoa = Object.fromEntries(def.editaveis.filter(n => typeof g.conteudo[n] === 'string').map(n => [n, g.conteudo[n]]));
    return { ...def.arquivos, ...daPessoa };
  });
  const [voltou] = useState(() => !!lerRascunho(userId, chave));
  const [aberto, setAberto] = useState(def.abre);
  const [aparelho, setAparelho] = useState<Moldura>('android');
  const [orientacao, setOrientacao] = useState<Orientacao>('retrato');
  const [rede, setRede] = useState(true);
  const disco = useRef<Disco>(new Map());
  const app = useRef<AppFlutter | null>(null);
  const [, setVersao] = useState(0);
  const redesenhar = useCallback(() => setVersao(v => v + 1), []);
  const [consoleVisto, setConsoleVisto] = useState<LinhaDoConsole[]>([]);
  const [rodado, setRodado] = useState<string | null>(null);
  const [rodadoEm, setRodadoEm] = useState<Record<string, Moldura[]>>({});
  const [inspetor, setInspetor] = useState(false);
  const [inspetorEm, setInspetorEm] = useState<Set<string>>(new Set());
  const [terminal, setTerminal] = useState<TerminalDoFlutter>({ apk: null, instalado: null, abertoInstalado: false });
  const [linhasDoTerminal, setLinhasDoTerminal] = useState<{ texto: string; erro?: boolean }[]>([]);
  const [comando, setComando] = useState('');
  const [painel, setPainel] = useState<'console' | 'terminal'>('console');
  const [modo, setModo] = useState<'depuracao' | 'inicio' | 'instalado'>('depuracao');
  const [entregue, setEntregue] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [aviso, setAviso] = useState(voltou ? 'Seu código voltou como você deixou.' : '');

  useRascunhoLocal(userId, chave, arquivos, !entregue);

  const assinatura = assinaturaDaPasta(arquivos);
  const velha = rodado !== null && rodado !== assinatura;

  const sincronizar = useCallback(() => {
    if (app.current) setConsoleVisto([...app.current.console]);
    redesenhar();
  }, [redesenhar]);

  /* O relógio do aplicativo anda com o da página, até o próximo evento marcado. */
  const proximo = app.current?.proximoEvento ?? null;
  useEffect(() => {
    if (proximo === null || !app.current) return undefined;
    const espera = Math.max(16, Math.min(proximo, 1000));
    const t = setTimeout(() => {
      app.current?.avancar(espera);
      sincronizar();
    }, espera);
    return () => clearTimeout(t);
  });

  const abrirApp = useCallback((pasta: Record<string, string>) => {
    /* A licença de notificar é do aparelho: executar de novo não a apaga. */
    const licenca = app.current?.licenca;
    app.current = new AppFlutter(pasta, { aparelho, orientacao, disco: disco.current, rede });
    if (licenca) app.current.licenca = licenca;
    sincronizar();
    return app.current;
  }, [aparelho, orientacao, rede, sincronizar]);

  const executar = () => {
    setAviso('');
    setModo('depuracao');
    const a = abrirApp(arquivos);
    setRodado(assinatura);
    if (!a.erroDeCompilacao) {
      setRodadoEm(r => ({ ...r, [assinatura]: [...new Set([...(r[assinatura] ?? []), aparelho])] }));
    }
    if (inspetor && !a.erroDeCompilacao) setInspetorEm(s => new Set([...s, assinatura]));
  };

  const acoes: AcoesDaTela = useMemo(() => ({
    aoTocar: id => { app.current?.tocar(id); sincronizar(); },
    aoTocarItem: (id, i) => { app.current?.tocarItem(id, i); sincronizar(); },
    aoDigitar: (id, texto) => { app.current?.digitar(id, texto); sincronizar(); },
    aoEnviar: id => { app.current?.enviar(id); sincronizar(); },
    aoVoltar: () => { app.current?.voltar(); sincronizar(); },
  }), [sincronizar]);

  const girar = () => {
    const nova = orientacao === 'retrato' ? 'paisagem' : 'retrato';
    setOrientacao(nova);
    if (app.current?.rodando) app.current.girar();
    sincronizar();
  };

  const trocarRede = () => {
    setRede(r => !r);
    if (app.current) app.current.rede = !rede;
  };

  const fecharOuAbrir = () => {
    const a = app.current;
    if (!a) return;
    if (a.fechado) a.abrir(); else a.fechar();
    sincronizar();
  };

  const abrirInspetor = () => {
    const novo = !inspetor;
    setInspetor(novo);
    if (novo && app.current?.rodando && rodado === assinatura) setInspetorEm(s => new Set([...s, assinatura]));
  };

  /* ── O terminal da última lição ───────────────────────────────────── */

  const escreverNoTerminal = (linhas: { texto: string; erro?: boolean }[]) => setLinhasDoTerminal(l => [...l, ...linhas]);

  const rodarComando = (texto: string) => {
    const c = texto.trim().replace(/\s+/g, ' ');
    escreverNoTerminal([{ texto: `~/${def.projeto}$ ${texto}` }]);
    if (!c) return;
    if (c === 'clear') { setLinhasDoTerminal([]); return; }
    if (c === 'flutter build apk' || c === 'flutter build apk --release') {
      const r = compilarFlutter(arquivos);
      if (!r.ok) {
        escreverNoTerminal([
          { texto: r.erro ?? '', erro: true },
          { texto: "Target kernel_snapshot_program failed: Exception\n\nFAILURE: Build failed with an exception.\n\nBUILD FAILED in 9s", erro: true },
        ]);
        setTerminal(t => ({ ...t, apk: null }));
        return;
      }
      const tamanho = (17 + (assinatura.length % 30) / 10).toFixed(1);
      escreverNoTerminal([
        { texto: "Running Gradle task 'assembleRelease'...                         41,6s" },
        { texto: `✓ Built build/app/outputs/flutter-apk/app-release.apk (${tamanho}MB)` },
      ]);
      setTerminal(t => ({ ...t, apk: assinatura }));
      return;
    }
    if (c === 'flutter install') {
      if (!terminal.apk) {
        escreverNoTerminal([{ texto: '[simulador] Não há APK em build/app/outputs/flutter-apk: rode flutter build apk antes de instalar.', erro: true }]);
        return;
      }
      escreverNoTerminal([
        { texto: 'Installing app-release.apk to sdk gphone64 x86 64...' },
        { texto: 'Uninstalling old version...' },
        { texto: 'Installing build/app/outputs/flutter-apk/app-release.apk...          2,8s' },
      ]);
      setTerminal(t => ({ ...t, instalado: t.apk, abertoInstalado: false }));
      app.current = null;
      setModo('inicio');
      setAparelho('android');
      redesenhar();
      return;
    }
    if (c === 'flutter devices') {
      escreverNoTerminal([{ texto: 'Found 1 connected device:\n  sdk gphone64 x86 64 (mobile) • emulator-5554 • android-x64 • Android 15 (API 35) (emulator)' }]);
      return;
    }
    if (c === 'flutter --version') { escreverNoTerminal([{ texto: 'Flutter 3.24.5 • channel stable\nDart 3.5.4' }]); return; }
    if (c === 'ls') { escreverNoTerminal([{ texto: `lib  pubspec.yaml${terminal.apk ? '  build' : ''}` }]); return; }
    if (c === 'flutter run') {
      escreverNoTerminal([{ texto: '[simulador] O botão Executar faz o flutter run: use-o para rodar em modo de depuração.' }]);
      return;
    }
    escreverNoTerminal([{ texto: `bash: ${c.split(' ')[0]}: command not found`, erro: true }]);
  };

  const abrirInstalado = () => {
    if (!terminal.instalado) return;
    const pasta = Object.fromEntries((JSON.parse(terminal.instalado) as [string, string][]));
    app.current = new AppFlutter(pasta, { aparelho: 'android', orientacao, disco: disco.current, rede });
    setModo('instalado');
    setTerminal(t => ({ ...t, abertoInstalado: true }));
    sincronizar();
  };

  /* ── As tarefas ───────────────────────────────────────────────────── */

  const resultados = useMemo(() => {
    if (rodado === null) return def.metas.map(m => ({ meta: m, feita: false, motivo: undefined as string | undefined }));
    const pasta = Object.fromEntries((JSON.parse(rodado) as [string, string][]));
    const ctx: ContextoDoFlutter = {
      pasta, aparelhosRodados: new Set(rodadoEm[rodado] ?? []), inspetorAberto: inspetorEm.has(rodado), terminal,
    };
    return def.metas.map(m => {
      const feita = m.feita(ctx);
      return { meta: m, feita, motivo: feita ? undefined : m.motivo?.(ctx) };
    });
  }, [rodado, rodadoEm, inspetorEm, terminal, def.metas]);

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
        <p className="mb-6" style={{ color: 'var(--color-text-muted)' }}>
          {`Seu aplicativo passou nas ${resultados.length} verificações.`}
        </p>
        <button onClick={aoSair} className="btn-primary">Voltar para a vereda</button>
      </div>
    );
  }

  const tarefas = resultados.map(r => ({
    id: r.meta.id,
    titulo: r.meta.titulo,
    detalhe: r.feita ? undefined : r.motivo,
    passos: r.meta.passos,
    feita: r.feita && !velha,
  }));

  const recomecar = () => {
    setArquivos(def.arquivos);
    setAberto(def.abre);
    disco.current = new Map();
    app.current = null;
    setRodado(null);
    setConsoleVisto([]);
    setTerminal({ apk: null, instalado: null, abertoInstalado: false });
    setLinhasDoTerminal([]);
    setModo('depuracao');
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

  const todos = Object.keys(def.arquivos).sort((a, b) => (a === def.abre ? -1 : b === def.abre ? 1 : a.localeCompare(b)));
  const podeEscrever = def.editaveis.includes(aberto);
  const conteudo = arquivos[aberto] ?? '';
  const escrever = (texto: string) => { if (podeEscrever) setArquivos(a => ({ ...a, [aberto]: texto })); };
  const a = app.current;
  const arvore = a?.arvore() ?? null;
  const nomeDoApp = /^name:\s*(\S+)/m.exec(arquivos['pubspec.yaml'] ?? '')?.[1] ?? 'app';

  let tela;
  if (modo === 'inicio') {
    tela = (
      <div className="fl-inicio">
        <button type="button" className="fl-icone-do-app" onClick={abrirInstalado} disabled={!terminal.instalado}>
          <span><Smartphone size={26} aria-hidden /></span>
          {nomeDoApp}
        </button>
      </div>
    );
  } else if (!a) {
    tela = <div className="fl-vazio">Clique em Executar para abrir o aplicativo aqui.</div>;
  } else if (a.erroDeCompilacao) {
    tela = <div className="fl-vazio">O aplicativo não compilou. O erro está no console.</div>;
  } else if (a.fechado) {
    tela = (
      <div className="fl-inicio">
        <button type="button" className="fl-icone-do-app" onClick={fecharOuAbrir}>
          <span><Smartphone size={26} aria-hidden /></span>
          {nomeDoApp}
        </button>
      </div>
    );
  } else {
    tela = <TelaDoAplicativo arvore={arvore} acoes={acoes} release={modo === 'instalado'} />;
    if (a.pedindoLicenca) {
      const android = a.aparelho === 'android' || a.aparelho === 'tablet';
      tela = (
        <>
          {tela}
          <div className="flt-licenca-veu">
            <div className={android ? 'flt-licenca flt-licenca-android' : 'flt-licenca'} role="alertdialog" aria-label="Pedido de licença para notificar">
              <p className="flt-licenca-titulo">{android ? `Permitir que o app ${nomeDoApp} envie notificações?` : `“${nomeDoApp}” Deseja Enviar Notificações`}</p>
              <div className="flt-licenca-botoes">
                <button type="button" onClick={() => { a.responderLicenca(true); sincronizar(); }}>Permitir</button>
                <button type="button" onClick={() => { a.responderLicenca(false); sincronizar(); }}>Não permitir</button>
              </div>
            </div>
          </div>
        </>
      );
    }
  }
  const faixa = a?.faixas[a.faixas.length - 1];
  if (faixa) {
    tela = (
      <>
        {tela}
        <button type="button" className="flt-faixa" onClick={() => { a!.tocarFaixa(); sincronizar(); }}>
          <Bell className="w-3.5 h-3.5" aria-hidden />
          <span><strong>{faixa.titulo}</strong>{faixa.texto}</span>
        </button>
      </>
    );
  }

  return (
    <LaboratorioEmTelaCheia
      trilha={vereda.code}
      voltarPara={`/vereda/${vereda.code}`}
      titulo={licao.titulo}
      programa="editor-de-codigo"
      tarefas={tarefas}
      aviso={aviso}
      acoes={painelDeAcoes}
      rodape={26}
    >
      <style>{CSS_IDE}</style>
      <style>{CSS_DO_FLUTTER}</style>
      <style>{CSS_DO_LABORATORIO}</style>

      <div className="ide">
        <CabecalhoDaIde arquivo={aberto} projeto={def.projeto} aoAvisar={setAviso} />
        <div className="ide-corpo">
          <LateralDaIde
            projeto={def.projeto}
            arquivos={todos.map(nome => ({ nome, problemas: a?.erroDeCompilacao && !velha ? (a.erroDeCompilacao.split('\n').filter(l => l.startsWith(`${nome}:`)).length) : 0 }))}
            atual={aberto}
            aoAbrir={setAberto}
            aoAvisar={setAviso}
          />
          <EditorDeCodigo
            codigo={conteudo}
            aoMudar={escrever}
            rotulo={aberto}
            linguagem={aberto.endsWith('.dart') ? 'dart' : 'html'}
            somenteLeitura={!podeEscrever}
          />
          <div className="flt-lado">
            <div className="flt-barra" role="toolbar" aria-label="Aparelho">
              <button type="button" className="flt-executar" onClick={executar}><Play className="w-3.5 h-3.5" /> Executar</button>
              <select aria-label="Aparelho" value={aparelho} onChange={e => setAparelho(e.target.value as Moldura)}>
                <option value="android">Android</option>
                <option value="iphone">iPhone</option>
                <option value="tablet">Tablet Android</option>
                <option value="ipad">iPad</option>
              </select>
              <button type="button" onClick={girar} title="Girar o aparelho" aria-label="Girar o aparelho"><RotateCw className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={trocarRede} title={rede ? 'Desligar a rede' : 'Ligar a rede'} aria-pressed={!rede} aria-label={rede ? 'Desligar a rede' : 'Ligar a rede'}>
                {rede ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              </button>
              <button type="button" onClick={fecharOuAbrir} disabled={!a || !!a.erroDeCompilacao || modo === 'inicio'} title={a?.fechado ? 'Abrir o app' : 'Fechar o app'}>
                <Power className="w-3.5 h-3.5" /> {a?.fechado ? 'Abrir o app' : 'Fechar o app'}
              </button>
              <button type="button" onClick={abrirInspetor} aria-pressed={inspetor} title="Inspetor de widgets"><Network className="w-3.5 h-3.5" /> Inspetor</button>
            </div>
            {app.current && app.current.aparelho !== aparelho && modo === 'depuracao' && (
              <p className="flt-dica">O aplicativo aberto é o do {NOME_DO_APARELHO[app.current.aparelho]}. Clique em Executar para rodá-lo no aparelho escolhido.</p>
            )}
            <div className="flt-aparelho">
              {inspetor && a?.rodando ? (
                <ArvoreDoInspetor raiz={a.inspetor()} />
              ) : (
                <Celular aparelho={app.current?.aparelho ?? aparelho} orientacao={orientacao} alturaMaxima={560}>{tela}</Celular>
              )}
            </div>
            {def.terminal && (
              <div className="flt-abas" role="tablist">
                <button type="button" role="tab" aria-selected={painel === 'console'} onClick={() => setPainel('console')}>Console</button>
                <button type="button" role="tab" aria-selected={painel === 'terminal'} onClick={() => setPainel('terminal')}><IconeDoTerminal className="w-3 h-3" /> Terminal</button>
              </div>
            )}
            {painel === 'console' || !def.terminal ? (
              <pre className="flt-console" aria-live="polite" aria-label="Console de depuração">
                {consoleVisto.length === 0 ? <span className="flt-nada">O que o print escrever e os erros do aplicativo aparecem aqui.</span>
                  : consoleVisto.map((l, i) => <span key={i} className={l.tipo === 'erro' ? 'flt-erro' : l.tipo === 'sistema' ? 'flt-sistema' : undefined}>{`${l.texto}\n`}</span>)}
              </pre>
            ) : (
              <div className="flt-terminal">
                <pre aria-live="polite">{linhasDoTerminal.map((l, i) => <span key={i} className={l.erro ? 'flt-erro' : undefined}>{`${l.texto}\n`}</span>)}</pre>
                <form onSubmit={e => { e.preventDefault(); rodarComando(comando); setComando(''); }}>
                  <span>~/{def.projeto}$</span>
                  <input aria-label="Comando" value={comando} onChange={e => setComando(e.target.value)} spellCheck={false} autoCapitalize="off" />
                </form>
              </div>
            )}
            {velha && <p className="flt-velha">O código mudou depois da última execução. As tarefas mostram o resultado de antes — execute de novo.</p>}
          </div>
        </div>
        <StatusDaIde problemas={resultados.length - passaram} linhas={contarLinhas(conteudo)}
          aoAvisar={setAviso} linguagem={aberto.endsWith('.dart') ? 'Dart' : 'YAML'} somenteLeitura={!podeEscrever} />
      </div>
    </LaboratorioEmTelaCheia>
  );
}

/* O inspetor de widgets: a árvore inteira, com os widgets do programa em destaque. */
function ArvoreDoInspetor({ raiz }: { raiz: NoDaArvore | null }) {
  const no = (n: NoDaArvore, i: number): ReactNode => (
    <li key={i}>
      <span className={n.doPrograma ? 'flt-do-programa' : undefined}>{n.classe}</span>
      {n.comEstado && <span className="flt-estado"> (com estado)</span>}
      {n.filhos.length > 0 && <ul>{n.filhos.map(no)}</ul>}
    </li>
  );
  return (
    <div className="flt-inspetor" aria-label="Árvore de widgets">
      <p className="flt-legenda">A árvore de widgets do aplicativo. Os seus estão em destaque; os outros são do Flutter.</p>
      {raiz ? <ul>{no(raiz, 0)}</ul> : <p>Nada rodando.</p>}
    </div>
  );
}

const CSS_DO_LABORATORIO = `
.flt-lado { width: 420px; flex: none; display: flex; flex-direction: column; gap: 6px; padding: 8px;
  border-left: 1px solid var(--ide-borda, #2A2F3A); min-height: 0; overflow: auto; }
/* Na coluna, todo item encolhe por padrão: o lugar do celular era espremido
   e o aparelho caía por cima do console. Quem rola é a lateral. */
.flt-lado > * { flex: none; }
.flt-barra { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; }
.flt-barra button, .flt-barra select { display: inline-flex; align-items: center; gap: 4px; border: 1px solid #2A2F3A;
  border-radius: 4px; padding: 5px 8px; font-size: 12px; background: #1A1F2B; color: #D7DCE6; cursor: pointer; }
.flt-barra button[aria-pressed="true"] { background: #2B3550; border-color: #5B7BD5; }
.flt-barra button:disabled { opacity: .45; cursor: default; }
.flt-barra .flt-executar { background: #2E7D32; border-color: #2E7D32; color: #fff; font-weight: 700; }
.flt-dica { margin: 0; font-size: 11px; color: #E0A458; line-height: 1.5; }
.flt-aparelho { display: flex; justify-content: center; min-height: 200px; }
/* A caixa de licença é do sistema, e não do app: por cima de tudo, no desenho do aparelho. */
.flt-licenca-veu { position: absolute; inset: 0; z-index: 5; background: rgba(0, 0, 0, 0.35); display: flex; align-items: center; justify-content: center; padding: 20px; }
.flt-licenca { width: 100%; max-width: 280px; border-radius: 14px; background: #F2F2F7; color: #000; text-align: center; font: 13px system-ui, sans-serif; overflow: hidden; }
.flt-licenca-android { border-radius: 26px; background: #ECE6F0; color: #1D1B20; text-align: left; padding: 8px 4px; }
.flt-licenca-titulo { font-weight: 600; font-size: 15px; padding: 16px; margin: 0; }
.flt-licenca-botoes { display: flex; flex-direction: column; }
.flt-licenca-botoes button { border: 0; border-top: 1px solid #C6C6C8; background: transparent; padding: 11px 0; font: inherit; font-size: 15px; color: #0A63D8; cursor: pointer; }
.flt-licenca-android .flt-licenca-botoes button { border-top: 0; color: #6750A4; text-align: center; }
/* A faixa da notificação desce no alto da tela, sobre o app ou sobre a tela de início. */
.flt-faixa { position: absolute; top: 8px; left: 8px; right: 8px; z-index: 6; display: flex; gap: 8px; align-items: flex-start; text-align: left;
  border: 0; border-radius: 18px; padding: 10px 14px; background: #FFFFFF; color: #1D1B20; cursor: pointer;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.3); font: 12px system-ui, sans-serif; }
.flt-faixa strong { display: block; font-size: 13px; }
.flt-abas { display: flex; gap: 2px; }
.flt-abas button { border: 0; background: transparent; color: #8B93A7; font-size: 11px; padding: 4px 8px; display: inline-flex; gap: 4px; align-items: center;
  text-transform: uppercase; letter-spacing: .04em; cursor: pointer; border-bottom: 2px solid transparent; }
.flt-abas button[aria-selected="true"] { color: #D7DCE6; border-bottom-color: #5B7BD5; }
.flt-console, .flt-terminal pre { min-height: 110px; max-height: 220px; overflow: auto; margin: 0; padding: 8px; border: 1px solid #2A2F3A;
  border-radius: 4px; background: #0C0F14; color: #D7DCE6; font-family: ui-monospace, monospace; font-size: 11.5px; white-space: pre-wrap; }
.flt-terminal form { display: flex; gap: 6px; align-items: center; margin-top: 4px; font-family: ui-monospace, monospace; font-size: 12px; color: #7FB685; }
.flt-terminal input { flex: 1; min-width: 0; border: 1px solid #2A2F3A; border-radius: 4px; background: #10141C; color: #D7DCE6;
  font-family: inherit; font-size: 12px; padding: 5px 6px; }
.flt-erro { color: #F2A099; }
.flt-sistema { color: #8FB3E8; }
.flt-nada { color: #8B93A7; }
.flt-velha { margin: 0; font-size: 11px; color: #E0A458; line-height: 1.5; }
.flt-inspetor { width: 100%; background: #10141C; border: 1px solid #2A2F3A; border-radius: 6px; padding: 8px 10px; color: #D7DCE6;
  font-family: ui-monospace, monospace; font-size: 12px; max-height: 520px; overflow: auto; }
.flt-inspetor ul { list-style: none; margin: 0; padding-left: 14px; border-left: 1px dotted #3A4152; }
.flt-inspetor > ul { border-left: 0; padding-left: 0; }
.flt-do-programa { color: #7FD1A0; font-weight: 700; }
.flt-estado { color: #E0A458; }
.flt-legenda { margin: 0 0 6px; color: #8B93A7; font-family: system-ui, sans-serif; font-size: 11px; }
.fl-vazio { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; padding: 24px; text-align: center;
  color: #49454F; font-size: 14px; background: #FEF7FF; }
.fl-inicio { position: absolute; inset: 0; background: linear-gradient(160deg, #3B4A6B, #1F2A44); display: flex; align-items: flex-start;
  justify-content: flex-start; padding: 40px 24px; }
.fl-icone-do-app { display: flex; flex-direction: column; align-items: center; gap: 6px; border: 0; background: transparent; color: #fff;
  font: 12px Roboto, system-ui, sans-serif; cursor: pointer; }
.fl-icone-do-app span { width: 56px; height: 56px; border-radius: 16px; background: #E8F5E9; color: #1B5E20; display: flex; align-items: center; justify-content: center; }
.fl-icone-do-app:disabled { opacity: .5; cursor: default; }

@media (max-width: 900px) {
  .ide-corpo { flex-direction: column; overflow: auto; }
  .ide-codigo { min-height: 240px; }
  .flt-lado { width: 100%; flex: none; border-left: 0; border-top: 1px solid #2A2F3A; }
}
`;
