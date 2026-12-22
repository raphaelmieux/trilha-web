import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, Cpu, Eraser, Gauge, Hammer, Lock, Play, RotateCcw, SearchCheck } from 'lucide-react';
import LaboratorioEmTelaCheia from './LaboratorioEmTelaCheia';
import { CSS_IDE, CabecalhoDaIde, LateralDaIde, EditorDeCodigo, StatusDaIde } from '../labs/ide';
import { contarLinhas } from '../labs/realce';
import { CSS_DO_SERVIDOR } from '../labs/cssDoServidor';
import type { LinguagemDoSistema } from '../labs/buscaDoSistema';
import {
  REGISTRO_VAZIO, conferirSistema, fontesDoPrograma, type ContextoDoSistema, type ExecucaoDoSistema, type RegistroDoSistema,
} from '../labs/projetoDeSistema';
import { RODAR_NO_SIMULADOR } from '../labs/sistemaNoSimulador';
import {
  argumentosDaLinha, estadoInicialDoSistema, executaveisDe, interpretarNoSistema, PASTA_DO_TERMINAL, type EstadoDoTerminalDoSistema,
} from '../labs/terminalDoSistema';
import { medirPython } from '../labs/medicaoDoSistema';
import { LINGUAGENS_DA_CC_SI005, licaoDoSistema, type LicaoDaCcSi005, type LicaoDoProjetoDeSistema } from '../labs/metasDaCcSi005';
import LaboratorioDeTerminal from './LaboratorioDeTerminal';
import { CadernoDoProjetoDeSistema } from '../labs/cadernoDoProjetoDeSistema';
import {
  contextoDoCadernoDaCcSi005, metasDoCadernoDaCcSi005, type ContextoDoCadernoDaCcSi005, type LicaoDoCadernoDaCcSi005,
} from '../labs/propostaDoSistema';
import { VERIFICACOES_DO_REPOSITORIO_DO_SISTEMA } from '../labs/repositorioDoSistema';
import { motorNoNavegador, type MotorDoFluxo } from '../labs/fluxoRuntime';
import { lerRascunho, descartarRascunho } from '../lib/rascunho';
import { useRascunhoLocal } from '../hooks/useRascunhoLocal';
import { useMontado } from '../hooks/useMontado';
import { useAgendar } from '../hooks/useAgendar';
import { nomeCompleto } from '../types';
import { getVereda, type Vereda } from '../curriculum/veredas';

/*
 * O laboratório da CC-SI005: a busca nas fichas do campori, na linguagem que
 * a pessoa escolheu, com o editor, o terminal da vereda de onde ela vem e a
 * conferência que roda o programa com outros arquivos.
 *
 * ── A escolha é limitada pelo requisito 1, e é lembrada ──────────────────
 * Só aparece liberada a linguagem cuja vereda a pessoa concluiu: o C++ pede a
 * CC-SI002, o Go a CC-SI003 e o Rust a CC-SI004. As outras aparecem
 * trancadas, com o nome da vereda que as abre. A escolha fica neste
 * navegador, por conta, pela decisão da CC-BE006: perdê-la só faz a pergunta
 * voltar, e cada linguagem guarda o próprio rascunho.
 *
 * ── O terminal é o da vereda de onde se vem ──────────────────────────────
 * O g++ e o Valgrind da CC-SI002, o go da CC-SI003, o cargo da CC-SI004, com
 * os mesmos comandos e as mesmas mensagens: o que esta tela acrescenta é o
 * `python`, que roda o gêmeo em Python no CPython do Pyodide, na lição de
 * medição. O que se fez no terminal fica no registro — o build, o
 * diagnóstico, as medidas —, e é o que as tarefas que a conferência não
 * refaz leem.
 *
 * ── A conferência é um botão, e envelhece ────────────────────────────────
 * Rodar a busca com quatro mil fichas leva alguns segundos no simulador, e
 * conferir a cada tecla travaria o editor. Conferir roda o programa com os
 * arquivos de teste, e a conferência vale para o código daquela hora: mudar
 * uma letra a deixa velha, e a tarefa diz para conferir de novo.
 */

const chaveDaEscolha = (userId: string) => `trilha:cc-si005:linguagem:${userId}`;
const IDS = LINGUAGENS_DA_CC_SI005.map(l => l.id) as string[];

function lerEscolha(userId: string): LinguagemDoSistema | null {
  try {
    const v = window.localStorage.getItem(chaveDaEscolha(userId));
    return v && IDS.includes(v) ? (v as LinguagemDoSistema) : null;
  } catch {
    return null;
  }
}

function guardarEscolha(userId: string, l: LinguagemDoSistema) {
  try {
    window.localStorage.setItem(chaveDaEscolha(userId), l);
  } catch {
    /* Sem armazenamento, a pergunta volta na próxima lição — é tudo o que se perde. */
  }
}

type Props = {
  vereda: Vereda;
  licao: { id: string; titulo: string; resumo?: string; licao: LicaoDoProjetoDeSistema };
  userId: string;
  /** As linguagens cujas veredas a pessoa concluiu: o requisito 1. */
  liberadas: LinguagemDoSistema[];
  aoVencer: () => Promise<void> | void;
  aoSair: () => void;
  /** Quem roda o busca.py: o worker no navegador, o Pyodide de teste nas travas. */
  motorDoPython?: () => MotorDoFluxo;
};

/**
 * A proposta e a apresentação são tela da plataforma, e a mesma para as três
 * linguagens: não perguntam a escolha, e não imitam programa nenhum.
 */
function CadernoDaVereda({ vereda, licao, caderno, liberadas, aoVencer, aoSair }: Omit<Props, 'userId' | 'motorDoPython'> & { caderno: LicaoDoCadernoDaCcSi005 }) {
  const inicial = () => contextoDoCadernoDaCcSi005(liberadas);
  const [ctx, setCtx] = useState<ContextoDoCadernoDaCcSi005>(inicial);
  const [vida, setVida] = useState(0);
  const [salvando, setSalvando] = useState(false);
  const tarefas = useMemo(
    () => metasDoCadernoDaCcSi005(caderno).map(m => ({ id: m.id, titulo: m.titulo, detalhe: m.detalhe, onde: m.onde, passos: m.passos, feita: m.feita(ctx) })),
    [caderno, ctx],
  );
  const tudoFeito = tarefas.every(t => t.feita);
  const acoes = (
    <div className="flex flex-col gap-2">
      <button onClick={async () => { setSalvando(true); await aoVencer(); aoSair(); }} disabled={!tudoFeito || salvando}
        className="btn-primary text-sm w-full justify-center disabled:opacity-50">
        {tudoFeito ? 'Concluir a lição' : `Faltam ${tarefas.filter(t => !t.feita).length}`}
      </button>
      <button onClick={() => { setCtx(inicial()); setVida(v => v + 1); }}
        className="btn-ghost text-sm w-full inline-flex items-center justify-center gap-1.5">
        <RotateCcw className="w-3.5 h-3.5" /> Recomeçar
      </button>
    </div>
  );
  return (
    <LaboratorioEmTelaCheia trilha={vereda.code} voltarPara={`/vereda/${vereda.code}`} titulo={licao.titulo}
      programa="projeto-de-sistema" imitaPrograma={false} tarefas={tarefas} acoes={acoes} rodape={0}>
      {/* O fim da lista sobe acima da cápsula da plataforma, que mora no canto de baixo. */}
      <div className="p-4 sm:p-6 pb-24 overflow-auto h-full">
        <CadernoDoProjetoDeSistema key={vida} ctx={ctx} mudar={setCtx} licao={caderno} />
      </div>
    </LaboratorioEmTelaCheia>
  );
}

export default function LaboratorioDoProjetoDeSistema(props: Props) {
  const l = props.licao.licao;
  if (l === 'proposta' || l === 'apresentacao') return <CadernoDaVereda {...props} caderno={l} />;
  return <EscolhaDaLinguagem {...props} />;
}

function EscolhaDaLinguagem(props: Props) {
  const { userId, liberadas, aoSair } = props;
  const [escolhida, setEscolhida] = useState<LinguagemDoSistema | null>(() => lerEscolha(userId));
  /* A escolha guardada de uma linguagem que deixou de estar liberada volta à pergunta. */
  const linguagem = escolhida && liberadas.includes(escolhida) ? escolhida : null;

  if (!linguagem) {
    return (
      <div className="card p-6 sm:p-8 max-w-2xl mx-auto">
        <button onClick={aoSair} className="btn-ghost text-sm inline-flex items-center gap-1.5 mb-4">
          <ArrowLeft className="w-4 h-4" /> Voltar para a vereda
        </button>
        <h1 className="text-2xl font-bold mb-2">Em que linguagem vai ser a busca?</h1>
        <p className="mb-6" style={{ color: 'var(--color-text-muted)' }}>
          O programa é o mesmo nas três: procurar fichas do campori pelo nome. Ficam liberadas as das veredas que
          você concluiu. Dá para trocar depois, pelo painel de tarefas.
        </p>
        <div className="grid gap-3">
          {LINGUAGENS_DA_CC_SI005.map(x => {
            const livre = liberadas.includes(x.id);
            const origem = getVereda(x.vereda);
            return (
              <button key={x.id} onClick={() => { guardarEscolha(userId, x.id); setEscolhida(x.id); }} disabled={!livre}
                className="card p-4 text-left hover:opacity-90 inline-flex items-start gap-3 disabled:opacity-50 disabled:cursor-not-allowed">
                {livre ? <Cpu className="w-5 h-5 mt-0.5 shrink-0" aria-hidden /> : <Lock className="w-5 h-5 mt-0.5 shrink-0" aria-hidden />}
                <span>
                  <span className="block font-bold">{x.nome}</span>
                  <span className="block text-sm" style={{ color: 'var(--color-text-muted)' }}>
                    {livre ? x.descricao : `Conclua ${origem ? nomeCompleto(origem) : x.vereda} para escolher.`}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }
  const trocar = () => setEscolhida(null);
  const l = props.licao.licao;
  /* As versões e o README são do repositório da linguagem escolhida, no terminal da CC003. */
  if (l === 'versoes') {
    const nome = LINGUAGENS_DA_CC_SI005.find(x => x.id === linguagem)!.nome;
    const terminal = {
      id: `${props.licao.id}-${linguagem}`, tipo: 'terminal' as const, titulo: props.licao.titulo, resumo: props.licao.resumo ?? '',
      computador: `sistema-${linguagem}` as const, verificacoes: VERIFICACOES_DO_REPOSITORIO_DO_SISTEMA,
    };
    const extra = (
      <button onClick={trocar} className="btn-ghost w-full text-sm inline-flex items-center justify-center gap-1.5">
        <Cpu className="w-3.5 h-3.5" /> Trocar de linguagem ({nome})
      </button>
    );
    return <LaboratorioDeTerminal key={linguagem} vereda={props.vereda} licao={terminal} aoVencer={props.aoVencer} aoSair={aoSair} extra={extra} />;
  }
  if (l === 'proposta' || l === 'apresentacao') return null;
  return <LaboratorioNaLinguagem key={linguagem} {...props} licao={{ ...props.licao, licao: l }} linguagem={linguagem} trocar={trocar} />;
}

interface Guardado { arquivos: Record<string, string> }

/** A conferência de uma hora: as execuções e as fontes que rodaram. */
interface Conferencia { fontes: Record<string, string>; execucoes: Record<string, ExecucaoDoSistema> }

const iguais = (a: Record<string, string>, b: Record<string, string>) =>
  Object.keys(a).length === Object.keys(b).length && Object.entries(a).every(([k, v]) => b[k] === v);

/** O ícone de cada botão: o martelo compila, o medidor mede, o play roda. */
const iconeDo = (cmd: string) => (/^(g\+\+|go build|cargo build)/.test(cmd) ? Hammer : /valgrind|python|--memoria/.test(cmd) ? Gauge : Play);

function LaboratorioNaLinguagem({ vereda, licao, userId, aoVencer, aoSair, motorDoPython, linguagem, trocar }: Omit<Props, 'licao'> & { licao: { id: string; titulo: string; licao: LicaoDaCcSi005 }; linguagem: LinguagemDoSistema; trocar: () => void }) {
  const montado = useMontado();
  const agendar = useAgendar();
  const definicao = useMemo(() => licaoDoSistema(licao.licao, linguagem), [licao.licao, linguagem]);
  const chave = `${vereda.code}-${licao.id}-${linguagem}`;
  const nomeDaLinguagem = LINGUAGENS_DA_CC_SI005.find(x => x.id === linguagem)!.nome;

  const [guardado] = useState(() => {
    const g = lerRascunho<Guardado>(userId, chave)?.conteudo;
    return g && typeof g === 'object' && g.arquivos ? g : null;
  });
  const [arquivos, setArquivos] = useState<Record<string, string>>(() => {
    const base = { ...definicao.arquivos };
    if (guardado) for (const [n, t] of Object.entries(guardado.arquivos)) if (typeof t === 'string' && definicao.editaveis.includes(n)) base[n] = t;
    return base;
  });
  const [aviso, setAviso] = useState(guardado ? 'Seu código voltou como você deixou.' : '');
  const [aberto, setAberto] = useState(definicao.abre);
  const [entregue, setEntregue] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [aba, setAba] = useState<'codigo' | 'terminal'>('codigo');
  const [estado, setEstado] = useState<EstadoDoTerminalDoSistema>(() => estadoInicialDoSistema(linguagem));
  const [registro, setRegistro] = useState<RegistroDoSistema>(REGISTRO_VAZIO);
  const [conferencia, setConferencia] = useState<Conferencia | null>(null);
  const [conferindo, setConferindo] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  const paraGuardar = useMemo<Guardado>(() => ({
    arquivos: Object.fromEntries(Object.entries(arquivos).filter(([n]) => definicao.editaveis.includes(n))),
  }), [arquivos, definicao.editaveis]);
  useRascunhoLocal(userId, chave, paraGuardar, !entregue);

  const motor = useRef<MotorDoFluxo | null>(null);
  useEffect(() => () => motor.current?.encerrar(), []);

  /* ── O terminal ──────────────────────────────────────────────────────── */

  const pasta = PASTA_DO_TERMINAL[linguagem];
  const [tela, setTela] = useState<{ texto: string; tipo: 'prompt' | 'saida' | 'erro' }[]>([]);
  const [linha, setLinha] = useState('');
  const [anteriores, setAnteriores] = useState<string[]>([]);
  const escrever = (texto: string, tipo: 'prompt' | 'saida' | 'erro' = 'saida') => {
    if (texto) setTela(t => [...t, { texto, tipo }].slice(-400));
  };

  const rodarPython = async (l: string) => {
    if (!/^python3? busca\.py\b/.test(l)) {
      escrever(l.split(/\s+/).length < 2 ? '[simulador] Este terminal roda o Python com um arquivo: python busca.py --arquivo fichas.csv ...\n' : `python: can't open file '${l.split(/\s+/)[1]}': [Errno 2] No such file or directory\n`, 'erro');
      return;
    }
    if (!('busca.py' in arquivos)) { escrever("python: can't open file 'busca.py': [Errno 2] No such file or directory\n", 'erro'); return; }
    const args = argumentosDaLinha(l);
    setOcupado(true);
    motor.current ??= (motorDoPython ?? motorNoNavegador)();
    const r = await motor.current.rodar({ argumentos: ['busca.py', ...args], arquivos });
    if (!montado.current) return;
    setOcupado(false);
    if ('limite' in r) { escrever(`[simulador] ${r.limite}\n`, 'erro'); return; }
    escrever(r.saida);
    escrever(r.erro, 'erro');
    setRegistro(g => medirPython(g, args, r.saida, r.codigo, arquivos['busca.py']));
  };

  const rodar = (texto: string) => {
    const l = texto.trim();
    escrever(`~/${pasta}$ ${l}\n`, 'prompt');
    setAba('terminal');
    if (!l) return;
    setAnteriores(a => [...a.filter(x => x !== l), l].slice(-30));
    if (/^python3?\b/.test(l)) { void rodarPython(l); return; }
    const r = interpretarNoSistema(l, arquivos, estado, registro);
    if (r.limpar) { setTela([]); return; }
    for (const t of r.terminal) escrever(t.t, t.k === 'err' ? 'erro' : 'saida');
    setEstado(r.estado);
    setRegistro(r.registro);
    if (r.arquivos) setArquivos(r.arquivos);
  };

  const terminalRef = useRef<HTMLPreElement>(null);
  useEffect(() => {
    const t = terminalRef.current;
    if (t) t.scrollTop = t.scrollHeight;
  }, [tela]);

  const aoTeclarNoTerminal = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { e.preventDefault(); if (ocupado) return; const l = linha; setLinha(''); rodar(l); }
    if (e.key === 'ArrowUp' && anteriores.length > 0) {
      e.preventDefault();
      const i = anteriores.indexOf(linha);
      setLinha(anteriores[i <= 0 ? anteriores.length - 1 : i - 1]);
    }
  };

  /* ── A conferência e as tarefas ──────────────────────────────────────── */

  const conferir = () => {
    setConferindo(true);
    const congeladas = arquivos;
    /* Um quadro para o botão dizer "Conferindo…" antes de o simulador ocupar a página. */
    agendar(() => {
      const execucoes = conferirSistema(licao.licao as Exclude<LicaoDaCcSi005, 'medicao'>, congeladas, RODAR_NO_SIMULADOR[linguagem]);
      setConferencia({ fontes: fontesDoPrograma(congeladas), execucoes });
      setConferindo(false);
    }, 30);
  };

  const fontes = useMemo(() => fontesDoPrograma(arquivos), [arquivos]);
  const ctx = useMemo<ContextoDoSistema>(() => ({
    linguagem, arquivos, registro,
    execucoes: conferencia && iguais(conferencia.fontes, fontes) ? conferencia.execucoes : null,
  }), [linguagem, arquivos, registro, conferencia, fontes]);
  const tarefas = useMemo(() => definicao.metas.map(m => {
    const feita = m.feita(ctx);
    return { id: m.id, titulo: m.titulo, passos: m.passos[linguagem], feita, detalhe: feita ? undefined : m.motivo?.(ctx) };
  }), [definicao.metas, ctx, linguagem]);
  const faltam = tarefas.filter(t => !t.feita).length;

  const entregar = async () => {
    setSalvando(true);
    await aoVencer();
    if (!montado.current) return;
    descartarRascunho(userId, chave);
    setSalvando(false);
    setEntregue(true);
  };

  const recomecar = () => {
    setArquivos({ ...definicao.arquivos });
    setEstado(estadoInicialDoSistema(linguagem));
    setRegistro(REGISTRO_VAZIO);
    setConferencia(null);
    setTela([]);
    setAberto(definicao.abre);
    setAviso('');
  };

  if (entregue) {
    return (
      <div className="card p-8 text-center">
        <CheckCircle2 className="w-16 h-16 mx-auto mb-4" style={{ color: 'var(--color-success)' }} />
        <h1 className="text-2xl font-bold mb-2">{licao.titulo} — vencido!</h1>
        <p className="mb-6" style={{ color: 'var(--color-text-muted)' }}>A busca faz o que devia, e a conferência concorda.</p>
        <button onClick={aoSair} className="btn-primary">Voltar para a vereda</button>
      </div>
    );
  }

  const acoes = (
    <div className="flex flex-col gap-2">
      {definicao.confere && (
        <button onClick={conferir} disabled={conferindo} className="btn-secondary w-full text-sm inline-flex items-center justify-center gap-1.5 disabled:opacity-50">
          <SearchCheck className="w-3.5 h-3.5" /> {conferindo ? 'Conferindo…' : 'Conferir'}
        </button>
      )}
      <button onClick={entregar} disabled={faltam > 0 || salvando} className="btn-primary w-full disabled:opacity-50">
        {salvando ? 'Salvando…' : faltam === 0 ? 'Concluir a lição' : `Faltam ${faltam}`}
      </button>
      <button onClick={recomecar} className="btn-ghost w-full text-sm inline-flex items-center justify-center gap-1.5">
        <RotateCcw className="w-3.5 h-3.5" /> Recomeçar do zero
      </button>
      <button onClick={trocar} className="btn-ghost w-full text-sm inline-flex items-center justify-center gap-1.5">
        <Cpu className="w-3.5 h-3.5" /> Trocar de linguagem ({nomeDaLinguagem})
      </button>
    </div>
  );

  /* ── A pasta ─────────────────────────────────────────────────────────── */

  /* Os executáveis que o build deixou: abertos no editor, dizem o que são — o editor não lê código de máquina. */
  const gerados: Record<string, string> = Object.fromEntries(executaveisDe(estado).map(n => [n,
    `[executável — ${n}]\n\nÉ o que o compilador gerou: o programa inteiro em instruções de máquina.\nMudou o código? Compile de novo, ou ele roda a versão de antes.\n`]));
  const ordem = (a: string, b: string) => a.localeCompare(b);
  const nomes = [...Object.keys(arquivos).filter(n => !n.startsWith('.')).sort(ordem), ...Object.keys(gerados).filter(n => !(n in arquivos)).sort(ordem)];
  const ehGerado = aberto in gerados && !(aberto in arquivos);
  const podeEscrever = definicao.editaveis.includes(aberto) && !ehGerado;
  const conteudo = ehGerado ? gerados[aberto] : arquivos[aberto] ?? '';
  const realce = aberto.endsWith('.cpp') ? 'cpp' : aberto.endsWith('.go') ? 'go' : aberto.endsWith('.rs') ? 'rust' : aberto.endsWith('.py') ? 'python' : 'texto';
  const nomeDoRealce: Record<string, string> = { cpp: 'C++', go: 'Go', rust: 'Rust', python: 'Python', texto: 'Texto' };

  return (
    <LaboratorioEmTelaCheia trilha={vereda.code} voltarPara={`/vereda/${vereda.code}`} titulo={licao.titulo}
      programa="editor-de-codigo" tarefas={tarefas} aviso={aviso} acoes={acoes} rodape={26}>
      <style>{CSS_IDE}</style>
      <style>{CSS_DO_SERVIDOR}</style>
      <style>{CSS_DO_SISTEMA}</style>
      <div className="ide" data-aba={aba}>
        <CabecalhoDaIde arquivo={aberto} projeto={pasta} aoAvisar={setAviso} />
        <div className="sv-abas" role="tablist" aria-label="Painéis">
          {(['codigo', 'terminal'] as const).map(a => (
            <button key={a} role="tab" aria-selected={aba === a} onClick={() => setAba(a)}>
              {a === 'codigo' ? 'Código' : 'Terminal'}
            </button>
          ))}
        </div>
        <div className="ide-corpo">
          <div className="sv-pasta">
            <LateralDaIde projeto={pasta} arquivos={nomes.map(nome => ({ nome, problemas: 0 }))}
              atual={aberto} aoAbrir={setAberto} aoAvisar={setAviso} />
          </div>
          <div className="sv-centro">
            <div className="sv-codigo">
              <EditorDeCodigo codigo={conteudo} rotulo={aberto} linguagem={realce} somenteLeitura={!podeEscrever}
                aoMudar={texto => { if (podeEscrever) setArquivos(p => ({ ...p, [aberto]: texto })); }} />
            </div>
            <div className="sv-terminal">
              <div className="sv-barra">
                <span className="sv-rotulo">Terminal</span>
                <span className="sv-estado">{ocupado ? 'O Python está rodando…' : ''}</span>
                {definicao.botoes.map(cmd => {
                  const Icone = iconeDo(cmd);
                  return (
                    <button key={cmd} onClick={() => rodar(cmd)} disabled={ocupado} title={`Digita: ${cmd}`} className={Icone === Play ? undefined : 'ss-compilar'}>
                      <Icone className="w-3.5 h-3.5" /> {cmd}
                    </button>
                  );
                })}
                <button onClick={() => setTela([])} className="sv-limpar" title="Limpar o terminal" aria-label="Limpar o terminal">
                  <Eraser className="w-3.5 h-3.5" />
                </button>
              </div>
              <pre className="sv-saida" ref={terminalRef} aria-live="polite" tabIndex={0}>
                {tela.length === 0 && (
                  <span className="sv-nada">Digite um comando embaixo — compilar, rodar, ls, cat — ou use os botões.{'\n'}</span>
                )}
                {tela.map((t, i) => (
                  <span key={i} className={t.tipo === 'prompt' ? 'sv-prompt' : t.tipo === 'erro' ? 'sv-erro' : undefined}>{t.texto}</span>
                ))}
              </pre>
              <label className="sv-linha">
                <span className="sv-prompt">{`~/${pasta}$`}</span>
                <input value={linha} onChange={e => setLinha(e.target.value)} onKeyDown={aoTeclarNoTerminal}
                  aria-label="Linha de comando" spellCheck={false} autoCapitalize="off" autoComplete="off" />
              </label>
            </div>
          </div>
        </div>
        <StatusDaIde problemas={0} linhas={contarLinhas(conteudo)} aoAvisar={setAviso}
          linguagem={nomeDoRealce[realce]} somenteLeitura={!podeEscrever} />
      </div>
    </LaboratorioEmTelaCheia>
  );
}

const CSS_DO_SISTEMA = `
.sv-barra .ss-compilar { background: #2A2F3A; color: #D7DCE6; }
.sv-barra button:disabled { opacity: 0.5; cursor: progress; }
`;
