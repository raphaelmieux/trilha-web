import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  CheckCircle2, Play, RotateCcw, RotateCw, ArrowLeft, Circle, X, Skull, Smartphone, Sun, Camera, MonitorSmartphone, FilePlus2, Wifi, WifiOff, Bell,
} from 'lucide-react';
import LaboratorioEmTelaCheia from './LaboratorioEmTelaCheia';
import { CSS_IDE, CabecalhoDaIde, LateralDaIde, EditorDeCodigo, StatusDaIde } from '../labs/ide';
import { contarLinhas } from '../labs/realce';
import { AppAndroid, compilarAndroid, lerManifesto, MANIFESTO, type EstadoDaPermissao, type LinhaDoLogcat } from '../labs/appAndroid';
import { executarProgramaKotlin, type ResultadoDoKotlin } from '../labs/kotlinSimulado';
import { Celular, CSS_DO_FLUTTER, TelaDoAplicativo, type AcoesDaTela } from '../labs/TelaDoFlutter';
import {
  LICOES_DA_CC_MB003, AFIRMACOES, MODELOS_DO_ASSISTENTE, NIVEIS_DE_API, assinaturaDoProjeto, projetoDaAssinatura,
  projetoDoAssistente, pacoteProposto, PRINCIPAL_DO_CONSOLE,
  type DefinicaoDaLicaoDeAndroid, type Assistente, type Classificacao, type ContextoDoAndroid, type Emulador, type LicaoDaCcMb003,
} from '../labs/metasDaCcMb003';
import { lerRascunho, descartarRascunho } from '../lib/rascunho';
import { useRascunhoLocal } from '../hooks/useRascunhoLocal';
import type { LicaoDeVereda, Vereda } from '../curriculum/veredas';

/**
 * O laboratório de Android: o Android Studio com o projeto, o emulador ao lado
 * e o Logcat embaixo dele.
 *
 * ── É o Run do Android Studio ────────────────────────────────────────────
 * Executar compila o projeto inteiro, instala e abre o app no emulador. Com
 * erro de compilação nada abre — a aba Build mostra o erro, como o Gradle
 * mostra. Todo Run começa um processo novo, como o de verdade.
 *
 * ── Os botões do emulador são do Android, e não do app ───────────────────
 * Girar, voltar, ir para o início, tirar o app dos recentes e deixar o sistema
 * encerrar o processo em segundo plano: são as cinco saídas da tela que o
 * requisito 5 compara, e cada uma faz o que faz num celular. O Encerrar
 * processo só se aperta com o app em segundo plano, porque é só lá que o
 * Android o faz sozinho; o Android Studio o faz pelo botão vermelho do
 * Logcat, e é dele que o botão imita o nome.
 *
 * Três lições fogem do arranjo: a do console (o `kotlinc` num terminal, sem
 * emulador), a do projeto novo (começa sem projeto e sem emulador, e os dois
 * se criam pelos assistentes do Android Studio) e a do caderno, que é tela da
 * plataforma — comparar nativo e multiplataforma não acontece em programa
 * nenhum.
 */

interface Rascunho {
  arquivos: Record<string, string>;
  assistente: Assistente | null;
  emulador: Emulador | null;
  caderno: Record<string, Classificacao | undefined>;
}

export default function LaboratorioDeAndroid({ vereda, licao, userId, aoVencer, aoSair, definicao, extra }: {
  vereda: Vereda;
  /* A lição de outra vereda pode trazer a definição pronta: é como a CC-MB005 abre o mesmo laboratório com o projeto dela. */
  licao: Extract<LicaoDeVereda, { tipo: 'android' }> | { id: string; titulo: string; licao?: undefined };
  userId: string;
  aoVencer: () => Promise<void> | void;
  aoSair: () => void;
  definicao?: DefinicaoDaLicaoDeAndroid;
  /** O que a vereda põe em cima dos botões do painel: na CC-MB005, a troca de plataforma. */
  extra?: ReactNode;
}) {
  const def = definicao ?? LICOES_DA_CC_MB003[licao.licao as LicaoDaCcMb003];
  const chave = `${vereda.code}-${licao.id}`;
  const inicial: Rascunho = {
    arquivos: def.arquivos, assistente: null, caderno: {},
    emulador: def.assistente ? null : { aparelho: 'Pixel 8', api: 35 },
  };

  const [estado, setEstado] = useState<Rascunho>(() => {
    const g = lerRascunho<Rascunho>(userId, chave)?.conteudo;
    if (!g || typeof g !== 'object' || !g.arquivos) return inicial;
    const daPessoa = def.assistente ? g.arquivos
      : { ...def.arquivos, ...Object.fromEntries(def.editaveis.filter(n => typeof g.arquivos[n] === 'string').map(n => [n, g.arquivos[n]])) };
    return { ...inicial, ...g, arquivos: daPessoa };
  });
  const [voltou] = useState(() => !!lerRascunho(userId, chave));
  const { arquivos, assistente, emulador, caderno } = estado;
  const nomes = Object.keys(arquivos);
  const [aberto, setAberto] = useState(def.abre);
  const app = useRef<AppAndroid | null>(null);
  const [, setVersao] = useState(0);
  const redesenhar = useCallback(() => setVersao(v => v + 1), []);
  const [rede, setRede] = useState(true);
  const [aparelho, setAparelho] = useState<'android' | 'tablet'>('android');

  /* O relógio do emulador anda com o da página, até o próximo evento marcado: o delay, a resposta da rede. */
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
  const [rodado, setRodado] = useState<string | null>(null);
  const [rodadoNoEmulador, setRodadoNoEmulador] = useState<string | null>(null);
  const [painel, setPainel] = useState<'logcat' | 'build'>('logcat');
  const [build, setBuild] = useState<string>('');
  const [filtro, setFiltro] = useState('');
  const [execucao, setExecucao] = useState<ResultadoDoKotlin | null>(null);
  const [entrada, setEntrada] = useState((def.console?.entrada ?? []).join('\n'));
  const [assistenteAberto, setAssistenteAberto] = useState(false);
  const [dispositivosAberto, setDispositivosAberto] = useState(false);
  const [entregue, setEntregue] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [aviso, setAviso] = useState(voltou ? 'Seu trabalho voltou como você deixou.' : '');

  useRascunhoLocal(userId, chave, estado, !entregue);

  const mudar = (m: Partial<Rascunho>) => setEstado(e => ({ ...e, ...m }));
  const assinatura = assinaturaDoProjeto(arquivos);
  const velha = rodado !== null && rodado !== assinatura;
  const a = app.current;

  /* ── Executar ─────────────────────────────────────────────────────── */

  const executar = () => {
    setAviso('');
    if (def.console) {
      const linhas = entrada.split('\n').filter((l, i, todas) => l !== '' || i < todas.length - 1);
      setExecucao(executarProgramaKotlin(arquivos, PRINCIPAL_DO_CONSOLE, linhas));
      setRodado(assinatura);
      return;
    }
    setRodado(assinatura);
    const c = compilarAndroid(arquivos);
    if (!c.ok) {
      setBuild(`> Task :app:compileDebugKotlin FAILED\n${c.erro}\n\nBUILD FAILED in 4s`);
      setPainel('build');
      app.current = null;
      redesenhar();
      return;
    }
    setBuild('> Task :app:compileDebugKotlin\n> Task :app:assembleDebug\n\nBUILD SUCCESSFUL in 6s');
    if (!emulador) {
      setBuild(b => `${b}\n\nError running 'app': No target device found.\nCrie um dispositivo virtual no Device Manager.`);
      setPainel('build');
      app.current = null;
      redesenhar();
      return;
    }
    if (!c.manifesto.atividade) {
      setBuild(b => `${b}\n\nError running 'app': Default Activity not found`);
      setPainel('build');
      app.current = null;
      redesenhar();
      return;
    }
    const antes = app.current;
    app.current = new AppAndroid(arquivos, {
      disco: antes?.disco, permissoes: antes?.permissoes, luz: antes?.luz ?? 320, orientacao: antes?.orientacao, aparelho, rede,
    });
    /* Os canais de notificação são do app instalado: executar de novo não os apaga. */
    if (antes) for (const c of antes.canais) app.current.canais.add(c);
    app.current.abrir();
    setRodadoNoEmulador(assinatura);
    setPainel('logcat');
    redesenhar();
  };

  const acao = (f: (x: AppAndroid) => void) => { if (app.current) { f(app.current); redesenhar(); } };
  const acoesDaTela: AcoesDaTela = useMemo(() => ({
    aoTocar: id => { app.current?.tocar(id); redesenhar(); },
    aoTocarItem: () => undefined,
    aoDigitar: (id, texto) => { app.current?.digitar(id, texto); redesenhar(); },
    aoEnviar: () => undefined,
    aoVoltar: () => { app.current?.voltar(); redesenhar(); },
  }), [redesenhar]);

  /* ── As tarefas ───────────────────────────────────────────────────── */

  const resultados = useMemo(() => {
    const pronto = def.caderno || rodado !== null;
    if (!pronto) return def.metas.map(m => ({ meta: m, feita: false, motivo: undefined as string | undefined, andamento: undefined as string | undefined, dicas: undefined as string[] | undefined }));
    const ctx: ContextoDoAndroid = {
      arquivos: rodado ? projetoDaAssinatura(rodado) : arquivos, emulador, rodadoNoEmulador, assistente, caderno,
    };
    return def.metas.map(m => {
      const feita = m.feita(ctx);
      return { meta: m, feita, motivo: feita ? undefined : m.motivo?.(ctx), andamento: feita ? undefined : m.andamento?.(ctx), dicas: feita ? undefined : m.dicas?.(ctx) };
    });
  }, [def, rodado, arquivos, emulador, rodadoNoEmulador, assistente, caderno]);

  const passaram = resultados.filter(r => r.feita).length;
  const podeEntregar = passaram === resultados.length && !velha && (def.caderno || rodado !== null);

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
          {def.caderno ? 'Seu caderno passou nas três verificações.' : `Seu trabalho passou nas ${resultados.length} verificações.`}
        </p>
        <button onClick={aoSair} className="btn-primary">Voltar para a vereda</button>
      </div>
    );
  }

  const tarefas = resultados.map(r => ({
    id: r.meta.id, titulo: r.meta.titulo, detalhe: r.feita ? undefined : r.motivo, passos: r.meta.passos, feita: r.feita && !velha,
    andamento: r.andamento,
    dicas: r.dicas,
  }));

  const recomecar = () => {
    setEstado(inicial);
    setAberto(def.abre);
    app.current = null;
    setRodado(null);
    setRodadoNoEmulador(null);
    setExecucao(null);
    setBuild('');
    setEntrada((def.console?.entrada ?? []).join('\n'));
    redesenhar();
  };

  const painelDeAcoes = (
    <div className="flex flex-col gap-2">
      {extra}
      <button onClick={entregar} disabled={!podeEntregar || salvando} className="btn-primary w-full disabled:opacity-50">
        {salvando ? 'Salvando…' : velha ? 'Execute de novo' : !def.caderno && rodado === null ? 'Execute primeiro'
          : podeEntregar ? 'Entregar' : `Faltam ${resultados.length - passaram}`}
      </button>
      <button onClick={recomecar} className="btn-ghost w-full text-sm inline-flex items-center justify-center gap-1.5">
        <RotateCcw className="w-3.5 h-3.5" /> Recomeçar do zero
      </button>
    </div>
  );

  /* ── O caderno ────────────────────────────────────────────────────── */

  if (def.caderno) {
    const marcar = (id: string, c: Classificacao) => mudar({ caderno: { ...caderno, [id]: caderno[id] === c ? undefined : c } });
    const rotulo: Record<Classificacao, string> = { vantagem: 'Vantagem', desvantagem: 'Desvantagem', mito: 'Não é verdade' };
    const tudoCerto = passaram === resultados.length;
    return (
      <LaboratorioEmTelaCheia trilha={vereda.code} voltarPara={`/vereda/${vereda.code}`} titulo={licao.titulo}
        programa="caderno" imitaPrograma={false} tarefas={tarefas} aviso={aviso} acoes={painelDeAcoes}>
        <div className="mx-auto max-w-3xl p-4 sm:p-6">
          <h1 className="text-xl font-bold mb-1">Nativo ou multiplataforma?</h1>
          <p className="mb-5" style={{ color: 'var(--color-text-muted)' }}>
            Cada frase compara um app nativo de Android, em Kotlin, com um multiplataforma, como o da CC-MB002.
            Escolha três vantagens e três desvantagens do nativo, e marque o que não é verdade.
          </p>
          <ul className="flex flex-col gap-3">
            {AFIRMACOES.map(af => (
              <li key={af.id} className="card p-4">
                <p className="mb-3">{af.texto}</p>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Classificação">
                  {(Object.keys(rotulo) as Classificacao[]).map(c => (
                    <button key={c} type="button" aria-pressed={caderno[af.id] === c} onClick={() => marcar(af.id, c)}
                      className={caderno[af.id] === c ? 'btn-primary text-sm' : 'btn-secondary text-sm'}>
                      {rotulo[c]}
                    </button>
                  ))}
                </div>
                {tudoCerto && caderno[af.id] && <p className="mt-2 text-sm" style={{ color: 'var(--color-text-muted)' }}>{af.porque}</p>}
              </li>
            ))}
          </ul>
        </div>
      </LaboratorioEmTelaCheia>
    );
  }

  /* ── O Android Studio ─────────────────────────────────────────────── */

  const podeEscrever = def.assistente ? nomes.includes(aberto) : def.editaveis.includes(aberto);
  const conteudo = arquivos[aberto] ?? '';
  const escrever = (texto: string) => { if (podeEscrever) mudar({ arquivos: { ...arquivos, [aberto]: texto } }); };
  const linguagem = aberto.endsWith('.xml') ? 'html' : 'kotlin';
  const rotuloDoApp = lerManifesto(arquivos[MANIFESTO] ?? '').rotulo;
  const problemasDe = (nome: string) => (build.includes('FAILED') && !velha ? build.split('\n').filter(l => l.includes(`${nome}:`)).length : 0);

  const criarProjeto = (escolha: Assistente) => {
    const novos = projetoDoAssistente(escolha);
    mudar({ arquivos: novos, assistente: escolha });
    setAberto(Object.keys(novos).find(n => n.endsWith('MainActivity.kt')) ?? MANIFESTO);
    setAssistenteAberto(false);
    app.current = null;
    setRodado(null);
    redesenhar();
  };

  let tela;
  if (!a) {
    tela = <div className="fl-vazio">{emulador ? 'Clique em Run para instalar e abrir o app aqui.' : 'Nenhum emulador. Crie um no Device Manager.'}</div>;
  } else if (a.estado === 'aberto' || (a.estado === 'travou' && a.dialogo)) {
    tela = <TelaDoAplicativo arvore={a.arvore()} acoes={acoesDaTela} release />;
  } else {
    tela = (
      <div className="fl-inicio">
        <button type="button" className="fl-icone-do-app" onClick={() => acao(x => x.abrir())}>
          <span><Smartphone size={26} aria-hidden /></span>
          {a.manifesto.rotulo}
        </button>
      </div>
    );
  }

  const faixa = a?.faixas[a.faixas.length - 1];
  if (faixa) {
    tela = (
      <>
        {tela}
        <button type="button" className="and-faixa" onClick={() => acao(x => x.tocarNotificacao())}>
          <Bell className="w-3.5 h-3.5" aria-hidden />
          <span><strong>{faixa.titulo}</strong>{faixa.texto}</span>
        </button>
      </>
    );
  }

  const linhasDoLogcat = (a?.logcat ?? []).filter(l => !filtro || `${l.tag} ${l.texto}`.toLowerCase().includes(filtro.toLowerCase()));

  return (
    <LaboratorioEmTelaCheia trilha={vereda.code} voltarPara={`/vereda/${vereda.code}`} titulo={licao.titulo}
      programa="android-studio" tarefas={tarefas} aviso={aviso} acoes={painelDeAcoes} rodape={26}>
      <style>{CSS_IDE}</style>
      <style>{CSS_DO_FLUTTER}</style>
      <style>{CSS_DO_LABORATORIO}</style>

      <div className="ide">
        <CabecalhoDaIde arquivo={nomes.length ? aberto : 'Welcome to Android Studio'} projeto={nomes.length ? def.projeto : 'Android Studio'} aoAvisar={setAviso} />
        <div className="ide-corpo">
          {nomes.length > 0 && (
            <LateralDaIde projeto={def.projeto} arquivos={nomes.map(nome => ({ nome, problemas: problemasDe(nome.split('/').pop() ?? nome) }))}
              atual={aberto} aoAbrir={setAberto} aoAvisar={setAviso} />
          )}
          {nomes.length === 0 ? (
            <div className="and-boas-vindas">
              <p className="and-marca">Welcome to Android Studio</p>
              <button type="button" onClick={() => setAssistenteAberto(true)}><FilePlus2 className="w-4 h-4" /> New Project</button>
              <p className="and-dica">Um projeto novo começa por aqui: o assistente escreve o manifesto, o Gradle e a primeira atividade.</p>
            </div>
          ) : (
            <EditorDeCodigo codigo={conteudo} aoMudar={escrever} rotulo={aberto} linguagem={linguagem} somenteLeitura={!podeEscrever} />
          )}

          <div className="and-lado">
            <div className="and-barra" role="toolbar" aria-label="Executar">
              <button type="button" className="and-run" onClick={executar} disabled={nomes.length === 0}>
                <Play className="w-3.5 h-3.5" /> {def.console ? 'Executar' : 'Run'}
              </button>
              {!def.console && (
                <>
                  <span className="and-alvo">{emulador ? `${emulador.aparelho} API ${emulador.api}` : 'Nenhum dispositivo'}</span>
                  <button type="button" onClick={() => setDispositivosAberto(true)} title="Device Manager"><MonitorSmartphone className="w-3.5 h-3.5" /> Device Manager</button>
                </>
              )}
            </div>

            {def.console ? (
              <>
                <label className="and-rotulo" htmlFor="and-entrada">Entrada — uma linha por <code>readlnOrNull()</code></label>
                <textarea id="and-entrada" className="and-entrada" value={entrada} onChange={e => setEntrada(e.target.value)} spellCheck={false} />
                <div className="and-rotulo">Terminal</div>
                <pre className="and-terminal" aria-live="polite">
                  <span className="and-prompt">~/{def.projeto}$ </span>
                  {execucao ? `kotlinc ${PRINCIPAL_DO_CONSOLE} -include-runtime -d gincana.jar && java -jar gincana.jar\n` : '\n'}
                  {execucao === null ? 'Clique em Executar: é o mesmo que digitar o comando acima.' : execucao.saida}
                  {execucao?.erro && <span className="and-erro">{`${execucao.saida && !execucao.saida.endsWith('\n') ? '\n' : ''}${execucao.erro}\n`}</span>}
                  {execucao && !execucao.saida && !execucao.erro && <span className="and-nada">(o programa não escreveu nada)</span>}
                </pre>
              </>
            ) : (
              <>
                <div className="and-barra" role="toolbar" aria-label="Emulador">
                  <button type="button" onClick={() => acao(x => x.girar())} disabled={!a} title="Girar o aparelho"><RotateCw className="w-3.5 h-3.5" /> Girar</button>
                  <button type="button" onClick={() => acao(x => x.voltar())} disabled={!a} title="Voltar"><ArrowLeft className="w-3.5 h-3.5" /> Voltar</button>
                  <button type="button" onClick={() => acao(x => x.inicio())} disabled={!a} title="Início"><Circle className="w-3.5 h-3.5" /> Início</button>
                  <button type="button" onClick={() => acao(x => x.fecharApp())} disabled={!a} title="Tirar o app dos recentes"><X className="w-3.5 h-3.5" /> Fechar app</button>
                  <button type="button" onClick={() => acao(x => x.encerrarProcesso())} disabled={a?.estado !== 'segundoPlano'}
                    title="O sistema encerra o processo do app em segundo plano"><Skull className="w-3.5 h-3.5" /> Encerrar processo</button>
                  <button type="button" aria-pressed={!rede} title={rede ? 'Ligar o modo avião' : 'Desligar o modo avião'}
                    onClick={() => { setRede(!rede); if (app.current) app.current.rede = !rede; redesenhar(); }}>
                    {rede ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />} {rede ? 'Rede' : 'Modo avião'}
                  </button>
                  <label className="and-aparelho-escolha">
                    <span className="sr-only">Emulador</span>
                    <select value={aparelho} onChange={e => setAparelho(e.target.value as 'android' | 'tablet')} title="O aparelho do próximo Run">
                      <option value="android">Pixel 8 (celular)</option>
                      <option value="tablet">Pixel Tablet</option>
                    </select>
                  </label>
                </div>
                {def.controles?.includes('luz') && a && (
                  <label className="and-controle">
                    <Sun className="w-3.5 h-3.5" /> Luz: {a.luz} lx
                    <input type="range" min={0} max={2000} step={10} value={a.luz} onChange={e => acao(x => x.mudarLuz(Number(e.target.value)))} />
                    <span className="and-ouvintes">ouvintes: {a.ouvintesRegistrados}</span>
                  </label>
                )}
                {def.controles?.includes('permissoes') && a && (
                  <label className="and-controle">
                    <Camera className="w-3.5 h-3.5" /> Câmera, nas configurações do app:
                    <select value={a.estadoDaPermissao('android.permission.CAMERA')}
                      onChange={e => acao(x => x.mudarPermissao('android.permission.CAMERA', e.target.value as EstadoDaPermissao))}>
                      <option value="nunca">Perguntar sempre</option>
                      <option value="concedida">Permitida durante o uso</option>
                      <option value="umaVez">Permitida só desta vez</option>
                      <option value="negada">Não permitida</option>
                      <option value="negadaSempre">Não permitida (não pergunta mais)</option>
                    </select>
                  </label>
                )}
                <div className="and-aparelho">
                  <Celular aparelho={a?.aparelho ?? aparelho} orientacao={a?.orientacao ?? 'retrato'} alturaMaxima={480} rotulo={`Emulador: ${rotuloDoApp}`}>{tela}</Celular>
                </div>
                <div className="and-abas" role="tablist">
                  <button type="button" role="tab" aria-selected={painel === 'logcat'} onClick={() => setPainel('logcat')}>Logcat</button>
                  <button type="button" role="tab" aria-selected={painel === 'build'} onClick={() => setPainel('build')}>Build</button>
                </div>
                {painel === 'logcat' ? (
                  <>
                    <input className="and-filtro" aria-label="Filtrar o Logcat" placeholder="Filtrar: tag ou texto" value={filtro} onChange={e => setFiltro(e.target.value)} />
                    <pre className="and-terminal and-logcat" aria-live="polite" aria-label="Logcat">
                      {linhasDoLogcat.length === 0 ? <span className="and-nada">As linhas do Log e os erros do app aparecem aqui.</span>
                        : linhasDoLogcat.map((l, i) => <LinhaDeLog key={i} l={l} />)}
                    </pre>
                  </>
                ) : (
                  <pre className="and-terminal" aria-label="Build">{build || <span className="and-nada">O resultado do Gradle aparece aqui.</span>}</pre>
                )}
              </>
            )}
            {velha && <p className="and-velha">O código mudou depois da última execução. As tarefas mostram o resultado de antes — execute de novo.</p>}
          </div>
        </div>
        <StatusDaIde problemas={resultados.length - passaram} linhas={contarLinhas(conteudo)} aoAvisar={setAviso}
          linguagem={aberto.endsWith('.xml') ? 'XML' : 'Kotlin'} somenteLeitura={!podeEscrever} />
      </div>

      {assistenteAberto && <AssistenteDeProjeto aoCriar={criarProjeto} aoCancelar={() => setAssistenteAberto(false)} />}
      {dispositivosAberto && (
        <GerenciadorDeDispositivos atual={emulador} aoFechar={() => setDispositivosAberto(false)}
          aoCriar={e => { mudar({ emulador: e }); setDispositivosAberto(false); }} />
      )}
    </LaboratorioEmTelaCheia>
  );
}

function LinhaDeLog({ l }: { l: LinhaDoLogcat }) {
  return <span className={`and-log and-log-${l.nivel}`}>{`${l.nivel}  ${l.tag.padEnd(20)} ${l.texto}\n`}</span>;
}

/** O assistente de projeto novo, nos dois passos do Android Studio: o modelo e os dados do projeto. */
function AssistenteDeProjeto({ aoCriar, aoCancelar }: { aoCriar: (a: Assistente) => void; aoCancelar: () => void }) {
  const [passo, setPasso] = useState<1 | 2>(1);
  const [modelo, setModelo] = useState<string>('empty');
  const [nome, setNome] = useState('My Application');
  const [pacote, setPacote] = useState(pacoteProposto('My Application'));
  const [pacoteMexido, setPacoteMexido] = useState(false);
  const [minSdk, setMinSdk] = useState(24);
  const nivel = NIVEIS_DE_API.find(n => n.api === minSdk);
  const pacoteValido = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(pacote);
  return (
    <div className="and-veu" role="dialog" aria-label="New Project">
      <div className="and-dialogo">
        <p className="and-dialogo-titulo">New Project</p>
        {passo === 1 ? (
          <>
            <p className="and-dialogo-sub">Phone and Tablet</p>
            <div className="and-modelos">
              {MODELOS_DO_ASSISTENTE.map(m => (
                <button key={m.id} type="button" aria-pressed={modelo === m.id} onClick={() => setModelo(m.id)}>
                  <strong>{m.nome}</strong><span>{m.descricao}</span>
                </button>
              ))}
            </div>
            <div className="and-dialogo-acoes">
              <button type="button" onClick={aoCancelar}>Cancel</button>
              <button type="button" className="and-primario" onClick={() => setPasso(2)}>Next</button>
            </div>
          </>
        ) : (
          <>
            <p className="and-dialogo-sub">{MODELOS_DO_ASSISTENTE.find(m => m.id === modelo)?.nome}</p>
            <label className="and-campo">Name
              <input value={nome} onChange={e => { setNome(e.target.value); if (!pacoteMexido) setPacote(pacoteProposto(e.target.value)); }} />
            </label>
            <label className="and-campo">Package name
              <input value={pacote} onChange={e => { setPacote(e.target.value); setPacoteMexido(true); }} spellCheck={false} autoCapitalize="off" />
            </label>
            {!pacoteValido && <p className="and-erro-campo">O pacote é feito de nomes em minúsculas separados por ponto, como br.clube.app.</p>}
            <label className="and-campo">Minimum SDK
              <select value={minSdk} onChange={e => setMinSdk(Number(e.target.value))}>
                {NIVEIS_DE_API.map(n => <option key={n.api} value={n.api}>{n.nome}</option>)}
              </select>
            </label>
            {nivel && <p className="and-dialogo-sub">O app vai rodar em aproximadamente {nivel.alcance} dos aparelhos.</p>}
            <label className="and-campo">Build configuration language
              <select disabled value="kts"><option value="kts">Kotlin DSL (build.gradle.kts)</option></select>
            </label>
            <div className="and-dialogo-acoes">
              <button type="button" onClick={() => setPasso(1)}>Previous</button>
              <button type="button" onClick={aoCancelar}>Cancel</button>
              <button type="button" className="and-primario" disabled={!nome.trim() || !pacoteValido}
                onClick={() => aoCriar({ modelo, nome: nome.trim(), pacote, minSdk })}>Finish</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const APARELHOS = ['Pixel 8', 'Pixel 7', 'Medium Phone'];
const IMAGENS = [{ api: 35, nome: 'VanillaIceCream (API 35)' }, { api: 34, nome: 'UpsideDownCake (API 34)' }];

function GerenciadorDeDispositivos({ atual, aoCriar, aoFechar }: { atual: Emulador | null; aoCriar: (e: Emulador) => void; aoFechar: () => void }) {
  const [criando, setCriando] = useState(false);
  const [aparelho, setAparelho] = useState(APARELHOS[0]);
  const [api, setApi] = useState(35);
  return (
    <div className="and-veu" role="dialog" aria-label="Device Manager">
      <div className="and-dialogo">
        <p className="and-dialogo-titulo">{criando ? 'Virtual Device Configuration' : 'Device Manager'}</p>
        {!criando ? (
          <>
            {atual ? <p>{atual.aparelho} API {atual.api} — pronto para usar.</p> : <p className="and-dialogo-sub">Nenhum dispositivo virtual.</p>}
            <div className="and-dialogo-acoes">
              <button type="button" onClick={aoFechar}>Close</button>
              <button type="button" className="and-primario" onClick={() => setCriando(true)}>Create Virtual Device</button>
            </div>
          </>
        ) : (
          <>
            <label className="and-campo">Hardware
              <select value={aparelho} onChange={e => setAparelho(e.target.value)}>{APARELHOS.map(x => <option key={x}>{x}</option>)}</select>
            </label>
            <label className="and-campo">System Image
              <select value={api} onChange={e => setApi(Number(e.target.value))}>{IMAGENS.map(x => <option key={x.api} value={x.api}>{x.nome}</option>)}</select>
            </label>
            <div className="and-dialogo-acoes">
              <button type="button" onClick={() => setCriando(false)}>Cancel</button>
              <button type="button" className="and-primario" onClick={() => aoCriar({ aparelho, api })}>Finish</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const CSS_DO_LABORATORIO = `
.and-lado { width: 430px; flex: none; display: flex; flex-direction: column; gap: 6px; padding: 8px;
  border-left: 1px solid var(--ide-borda, #2A2F3A); min-height: 0; overflow: auto; }
.and-lado > * { flex: none; }
.and-barra { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; }
.and-barra button { display: inline-flex; align-items: center; gap: 4px; border: 1px solid #2A2F3A; border-radius: 4px;
  padding: 5px 8px; font-size: 12px; background: #1A1F2B; color: #D7DCE6; cursor: pointer; }
.and-barra button:disabled { opacity: .45; cursor: default; }
.and-barra .and-run { background: #2E7D32; border-color: #2E7D32; color: #fff; font-weight: 700; }
.and-alvo { font-size: 12px; color: #B8C0D2; padding: 0 4px; }
.and-controle { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; font-size: 12px; color: #D7DCE6; }
.and-controle input[type="range"] { flex: 1; min-width: 120px; }
.and-controle select { background: #1A1F2B; color: #D7DCE6; border: 1px solid #2A2F3A; border-radius: 4px; font-size: 12px; padding: 3px 4px; }
.and-aparelho-escolha select { background: #1A1F2B; color: #D7DCE6; border: 1px solid #2A2F3A; border-radius: 4px; font-size: 12px; padding: 3px 4px; }
/* A faixa da notificação desce no alto da tela, sobre o app ou sobre a tela de início, como a do Android. */
.and-faixa { position: absolute; top: 8px; left: 8px; right: 8px; z-index: 6; display: flex; gap: 8px; align-items: flex-start; text-align: left;
  border: 0; border-radius: 20px; padding: 10px 14px; background: #F3EDF7; color: #1D1B20; cursor: pointer;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.3); font: 12px Roboto, system-ui, sans-serif; }
.and-faixa strong { display: block; font-size: 13px; }
.and-ouvintes { color: #E0A458; font-family: ui-monospace, monospace; }
.and-aparelho { display: flex; justify-content: center; min-height: 200px; }
.and-abas { display: flex; gap: 2px; }
.and-abas button { border: 0; background: transparent; color: #8B93A7; font-size: 11px; padding: 4px 8px; text-transform: uppercase;
  letter-spacing: .04em; cursor: pointer; border-bottom: 2px solid transparent; }
.and-abas button[aria-selected="true"] { color: #D7DCE6; border-bottom-color: #5B7BD5; }
.and-filtro { border: 1px solid #2A2F3A; border-radius: 4px; background: #10141C; color: #D7DCE6; font-size: 12px; padding: 4px 6px; }
.and-rotulo { font-size: 11px; text-transform: uppercase; letter-spacing: .04em; color: #8B93A7; }
.and-rotulo code { text-transform: none; letter-spacing: 0; }
.and-entrada { height: 72px; resize: vertical; border: 1px solid #2A2F3A; border-radius: 4px; background: #10141C; color: #D7DCE6;
  font-family: ui-monospace, monospace; font-size: 12px; padding: 6px; }
.and-terminal { min-height: 120px; max-height: 240px; overflow: auto; margin: 0; padding: 8px; border: 1px solid #2A2F3A; border-radius: 4px;
  background: #0C0F14; color: #D7DCE6; font-family: ui-monospace, monospace; font-size: 11.5px; white-space: pre-wrap; }
.and-logcat { max-height: 260px; }
.and-prompt { color: #7FB685; }
.and-erro { color: #F2A099; }
.and-nada { color: #8B93A7; }
.and-log-E { color: #F2A099; }
.and-log-W { color: #E0C46C; }
.and-log-I { color: #A9C7F0; }
.and-log-D { color: #9FD0A5; }
.and-velha { margin: 0; font-size: 11px; color: #E0A458; line-height: 1.5; }
.and-boas-vindas { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; padding: 24px;
  color: #D7DCE6; text-align: center; }
.and-marca { font-size: 20px; margin: 0; color: #D7DCE6; }
.and-boas-vindas button { display: inline-flex; align-items: center; gap: 6px; border: 0; border-radius: 6px; padding: 8px 14px;
  background: #3574F0; color: #fff; font-weight: 600; cursor: pointer; }
.and-dica { max-width: 320px; font-size: 12px; color: #8B93A7; margin: 0; }
.and-veu { position: absolute; inset: 0; background: rgba(0,0,0,.55); display: flex; align-items: flex-start; justify-content: center;
  padding: 48px 16px 16px; z-index: 50; }
.and-dialogo { background: #2B2D30; color: #DFE1E5; border: 1px solid #43454A; border-radius: 8px; width: 100%; max-width: 520px;
  padding: 18px; display: flex; flex-direction: column; gap: 10px; font-size: 13px; max-height: calc(100% - 64px); overflow: auto; }
.and-dialogo p { margin: 0; color: #DFE1E5; }
.and-dialogo-titulo { font-size: 16px; font-weight: 600; }
.and-dialogo .and-dialogo-sub { color: #9DA0A8; }
.and-modelos { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; }
.and-modelos button { display: flex; flex-direction: column; gap: 4px; text-align: left; border: 1px solid #43454A; border-radius: 6px;
  background: #1E1F22; color: #DFE1E5; padding: 10px; cursor: pointer; font-size: 12px; }
.and-modelos button span { color: #9DA0A8; }
.and-modelos button[aria-pressed="true"] { border-color: #3574F0; background: #25324D; }
.and-campo { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: #9DA0A8; }
.and-campo input, .and-campo select { background: #1E1F22; color: #DFE1E5; border: 1px solid #43454A; border-radius: 4px; padding: 6px 8px; font-size: 13px; }
.and-erro-campo { color: #F2A099 !important; font-size: 12px; }
.and-dialogo-acoes { display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px; }
.and-dialogo-acoes button { border: 1px solid #43454A; border-radius: 4px; background: transparent; color: #DFE1E5; padding: 6px 14px; cursor: pointer; font-size: 13px; }
.and-dialogo-acoes .and-primario { background: #3574F0; border-color: #3574F0; color: #fff; }
.and-dialogo-acoes button:disabled { opacity: .45; cursor: default; }
.fl-vazio { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; padding: 24px; text-align: center;
  color: #49454F; font-size: 14px; background: #FEF7FF; }
.fl-inicio { position: absolute; inset: 0; background: linear-gradient(160deg, #3B4A6B, #1F2A44); display: flex; align-items: flex-start;
  justify-content: flex-start; padding: 40px 24px; }
.fl-icone-do-app { display: flex; flex-direction: column; align-items: center; gap: 6px; border: 0; background: transparent; color: #fff;
  font: 12px Roboto, system-ui, sans-serif; cursor: pointer; max-width: 80px; text-align: center; }
.fl-icone-do-app span { width: 56px; height: 56px; border-radius: 16px; background: #E8F5E9; color: #1B5E20; display: flex; align-items: center; justify-content: center; }

@media (max-width: 900px) {
  .ide-corpo { flex-direction: column; overflow: auto; }
  .ide-codigo { min-height: 240px; }
  .and-lado { width: 100%; flex: none; border-left: 0; border-top: 1px solid #2A2F3A; }
}
`;
