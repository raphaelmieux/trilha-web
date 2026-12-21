import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, Eraser, Globe, Hammer, Play, RotateCcw, Square, Terminal as IconeTerminal, Zap } from 'lucide-react';
import LaboratorioEmTelaCheia from './LaboratorioEmTelaCheia';
import ClienteDeTestes from './ClienteDeTestes';
import { CSS_IDE, CabecalhoDaIde, LateralDaIde, EditorDeCodigo, StatusDaIde } from '../labs/ide';
import { contarLinhas } from '../labs/realce';
import { CSS_DO_SERVIDOR } from '../labs/cssDoServidor';
import { estadoInicialGo, interpretarGo, textoDoCtrlC, PASTA_DO_TERMINAL_GO, type EstadoDoGo, type ExecucaoDoGo } from '../labs/terminalDoGo';
import { LICOES_DA_CC_SI003, type DefinicaoDaLicaoGo, type LicaoDoGo } from '../labs/metasDaCcSi003';
import {
  PROJETO_DA_CC_SI003, NOME_DA_MODALIDADE, PORTA_DO_SERVICO,
  type ContextoDoProjetoGo, type ModalidadeDoProjetoGo, type PedidoDoClienteGo,
} from '../labs/projetoDaCcSi003';
import type { ProcessoGo } from '../labs/goServidor';
import type { FalhaDoPedido } from '../labs/nodeSimulado';
import type { PedidoHttp, RespostaHttp } from '../labs/servidorSimulado';
import type { ItemDaColecao } from '../labs/clienteHttp';
import type { PastaGo } from '../labs/goSimulado';
import { lerRascunho, descartarRascunho } from '../lib/rascunho';
import { useRascunhoLocal } from '../hooks/useRascunhoLocal';
import { useMontado } from '../hooks/useMontado';
import type { Vereda } from '../curriculum/veredas';

/**
 * O laboratório da CC-SI003: o editor com a pasta e o terminal de um Linux
 * com o Go 1.24.7.
 *
 * É a tela da CC-SI001 com o `go` no lugar do gcc, e o que ela tem de próprio
 * é o que o Go tem de próprio: o `go mod init` escreve o `go.mod` na pasta, o
 * `go build` deixa ali **um arquivo só** — o binário, que aparece na lateral —,
 * e o programa pode escrever arquivos, que aparecem também. `./clube` roda o
 * binário que o último `go build` deixou, e não o código do editor: mudar e
 * rodar sem compilar roda a versão de antes.
 *
 * Os botões da barra **digitam** no terminal, e são os da lição: quem diz
 * quais é `botoes`, porque a lição de núcleos precisa do `GOMAXPROCS=1
 * ./clube` e a de corrida do `go run -race .`. O comando fica escrito, e é o
 * mesmo que se digita no computador do clube.
 *
 * ── O projeto, e o servidor de pé ─────────────────────────────────────────
 * A lição do projeto pergunta primeiro o que a pessoa vai construir — a
 * ferramenta de linha de comando ou o serviço HTTP —, e lembra a resposta
 * neste navegador, por conta, pela decisão da CC-BE006. No serviço, o
 * `./clube` não volta para o prompt: o processo fica de pé até o Ctrl+C, e o
 * cliente de testes da CC-BE001 manda os pedidos a ele. O que o servidor
 * escreve aparece no terminal conforme os pedidos chegam, e mudar o código não
 * muda o servidor de pé — o pedido guarda as fontes de quem respondeu.
 */

interface Guardado { arquivos: PastaGo; entrada: string; colecao?: ItemDaColecao[] }

const chaveDaEscolha = (userId: string) => `trilha:cc-si003:projeto:${userId}`;

function lerEscolha(userId: string): ModalidadeDoProjetoGo | null {
  try {
    const v = window.localStorage.getItem(chaveDaEscolha(userId));
    return v === 'cli' || v === 'http' ? v : null;
  } catch {
    return null;
  }
}

function guardarEscolha(userId: string, m: ModalidadeDoProjetoGo) {
  try {
    window.localStorage.setItem(chaveDaEscolha(userId), m);
  } catch {
    /* Sem armazenamento, a pergunta volta na próxima vez — é tudo o que se perde. */
  }
}

const DESCRICAO: Record<ModalidadeDoProjetoGo, string> = {
  cli: 'A ferramenta clube, que lê a lista de membros e responde pela linha de comando, com opções como -unidade e -resumo.',
  http: 'O serviço das inscrições do campori: fica de pé na porta 8080 e responde em JSON aos pedidos do cliente de testes.',
};

type Props = {
  vereda: Vereda;
  licao: { id: string; titulo: string; licao: LicaoDoGo };
  userId: string;
  aoVencer: () => Promise<void> | void;
  aoSair: () => void;
};

export default function LaboratorioDeGo(props: Props) {
  const { licao, userId, aoSair } = props;
  const [escolhida, setEscolhida] = useState<ModalidadeDoProjetoGo | null>(() => (licao.licao === 'projeto' ? lerEscolha(userId) : null));
  if (licao.licao !== 'projeto') return <LicaoDeGo {...props} definicao={LICOES_DA_CC_SI003[licao.licao]} chave={`${props.vereda.code}-${licao.id}`} />;

  if (!escolhida) {
    return (
      <div className="card p-6 sm:p-8 max-w-2xl mx-auto">
        <button onClick={aoSair} className="btn-ghost text-sm inline-flex items-center gap-1.5 mb-4">
          <ArrowLeft className="w-4 h-4" /> Voltar para a vereda
        </button>
        <h1 className="text-2xl font-bold mb-2">O que vai ser o seu projeto?</h1>
        <p className="mb-6" style={{ color: 'var(--color-text-muted)' }}>
          As duas pedem a mesma coisa por baixo: um binário só, que lê o que vem de fora, responde o que se pediu e diz o
          que deu errado em vez de cair. Dá para trocar depois, pelo painel de tarefas.
        </p>
        <div className="grid gap-3">
          {(['cli', 'http'] as const).map(m => {
            const Icone = m === 'cli' ? IconeTerminal : Globe;
            return (
              <button key={m} onClick={() => { guardarEscolha(userId, m); setEscolhida(m); }}
                className="card p-4 text-left hover:opacity-90 inline-flex items-start gap-3">
                <Icone className="w-5 h-5 mt-0.5 shrink-0" aria-hidden />
                <span>
                  <span className="block font-bold">{NOME_DA_MODALIDADE[m]}</span>
                  <span className="block text-sm" style={{ color: 'var(--color-text-muted)' }}>{DESCRICAO[m]}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const trocar = (
    <button onClick={() => setEscolhida(null)} className="btn-ghost w-full text-sm inline-flex items-center justify-center gap-1.5">
      {escolhida === 'cli' ? <IconeTerminal className="w-3.5 h-3.5" /> : <Globe className="w-3.5 h-3.5" />} Trocar ({NOME_DA_MODALIDADE[escolhida]})
    </button>
  );
  /* Cada modalidade guarda o próprio rascunho: trocar leva ao projeto da outra, como ele ficou. */
  return <LicaoDeGo key={escolhida} {...props} definicao={PROJETO_DA_CC_SI003[escolhida]} chave={`${props.vereda.code}-${licao.id}-${escolhida}`}
    servico={escolhida === 'http'} extra={trocar} />;
}

/** O raio é o detector de corrida; o martelo, compilar; o play, rodar. */
const iconeDo = (cmd: string) => (cmd.includes('-race') ? Zap : /go (build|mod)/.test(cmd) ? Hammer : Play);

function LicaoDeGo({ vereda, licao, userId, aoVencer, aoSair, definicao, chave, servico = false, extra }: Props & {
  definicao: DefinicaoDaLicaoGo;
  /** A chave do rascunho. */
  chave: string;
  /** A lição sobe um servidor: o terminal fica de pé, e o cliente de testes aparece. */
  servico?: boolean;
  extra?: React.ReactNode;
}) {
  const montado = useMontado();

  const [guardado] = useState(() => {
    const g = lerRascunho<Guardado>(userId, chave)?.conteudo;
    return g && typeof g === 'object' && g.arquivos ? g : null;
  });
  const [arquivos, setArquivos] = useState<PastaGo>(() => {
    const base = { ...definicao.arquivos };
    if (guardado) for (const [n, t] of Object.entries(guardado.arquivos)) if (typeof t === 'string' && definicao.editaveis.includes(n)) base[n] = t;
    return base;
  });
  const [entrada, setEntrada] = useState(() => guardado?.entrada ?? definicao.entrada ?? '');
  const [colecao, setColecao] = useState<ItemDaColecao[]>(() => (Array.isArray(guardado?.colecao) ? guardado!.colecao! : []));
  const [cliente, setCliente] = useState<PedidoDoClienteGo[]>([]);
  const [aviso, setAviso] = useState(guardado ? 'Seu código voltou como você deixou.' : '');
  const [aberto, setAberto] = useState(definicao.abre);
  const [entregue, setEntregue] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [aba, setAba] = useState<'codigo' | 'terminal' | 'cliente'>('codigo');
  const [execucoes, setExecucoes] = useState<ExecucaoDoGo[]>([]);
  const [estado, setEstado] = useState<EstadoDoGo>(estadoInicialGo);

  const paraGuardar = useMemo<Guardado>(() => ({
    arquivos: Object.fromEntries(Object.entries(arquivos).filter(([n]) => definicao.editaveis.includes(n))),
    entrada, ...(servico ? { colecao } : {}),
  }), [arquivos, entrada, colecao, servico, definicao.editaveis]);
  useRascunhoLocal(userId, chave, paraGuardar, !entregue);

  /* ── O terminal ──────────────────────────────────────────────────────── */

  const [tela, setTela] = useState<{ texto: string; tipo: 'prompt' | 'saida' | 'erro' }[]>([]);
  const [linha, setLinha] = useState('');
  const [anteriores, setAnteriores] = useState<string[]>([]);
  const escrever = (texto: string, tipo: 'prompt' | 'saida' | 'erro' = 'saida') => {
    if (texto) setTela(t => [...t, { texto, tipo }].slice(-400));
  };

  /* O servidor de pé: o processo, o que dele já foi mostrado, e de que comando e fontes ele veio. */
  const processo = useRef<{ p: ProcessoGo; mostrado: number; execucao: ExecucaoDoGo } | null>(null);
  const [ouvindo, setOuvindo] = useState<number | null>(null);
  useEffect(() => () => { processo.current?.p.parar(); }, []);

  /** O que o servidor escreveu desde a última vez; se ele caiu, o prompt volta. */
  const acompanhar = useCallback(() => {
    const x = processo.current;
    if (!x) return;
    const t = x.p.terminal;
    if (t.length > x.mostrado) {
      const novo = x.p.x.partes;
      let pos = 0;
      for (const q of novo) {
        const fim = pos + q.texto.length;
        if (fim > x.mostrado) escrever(q.texto.slice(Math.max(0, x.mostrado - pos)), q.canal === 'erro' ? 'erro' : 'saida');
        pos = fim;
      }
      x.mostrado = t.length;
    }
    if (x.p.estado === 'fim') {
      const r = x.p.resultado!;
      if (x.execucao.comando === 'run' && r.codigo !== 0 && r.codigo !== 130) escrever(`exit status ${r.codigo}\n`, 'erro');
      processo.current = null;
      setOuvindo(null);
    }
  }, []);

  const pararServidor = useCallback(() => {
    const x = processo.current;
    if (!x) return;
    x.p.parar();
    escrever(textoDoCtrlC(x.execucao), 'erro');
    processo.current = null;
    setOuvindo(null);
  }, []);

  const rodar = (texto: string) => {
    if (processo.current) return;
    const l = texto.trim();
    escrever(`~/${PASTA_DO_TERMINAL_GO}$ ${l}\n`, 'prompt');
    setAba('terminal');
    if (!l) return;
    setAnteriores(a => [...a.filter(x => x !== l), l].slice(-30));
    const r = interpretarGo(l, { arquivos, estado, entrada });
    if (r.limpar) { setTela([]); return; }
    for (const t of r.terminal) escrever(t.t, t.k === 'err' ? 'erro' : 'saida');
    setEstado(r.estado);
    if (r.arquivos) setArquivos(r.arquivos);
    if (r.execucao) setExecucoes(x => [...x, r.execucao!].slice(-60));
    if (r.servidor && r.execucao) {
      processo.current = { p: r.servidor, mostrado: r.servidor.terminal.length, execucao: r.execucao };
      setOuvindo(r.servidor.porta);
    }
  };

  const enviarPedido = useCallback(async (p: PedidoHttp): Promise<RespostaHttp | FalhaDoPedido> => {
    const x = processo.current;
    let r: RespostaHttp | FalhaDoPedido;
    if (!x) r = { falha: 'recusado', mensagem: `connect ECONNREFUSED 127.0.0.1:${p.porta}` };
    else {
      r = x.p.pedir(p);
      acompanhar();
    }
    setCliente(c => [...c, { pedido: p, resposta: r, fontes: x?.execucao.rodou ?? null }].slice(-200));
    return r;
  }, [acompanhar]);

  const terminalRef = useRef<HTMLPreElement>(null);
  useEffect(() => {
    const t = terminalRef.current;
    if (t) t.scrollTop = t.scrollHeight;
  }, [tela]);

  const aoTeclarNoPainel = (e: React.KeyboardEvent) => {
    if (e.ctrlKey && (e.key === 'c' || e.key === 'C') && ouvindo !== null) { e.preventDefault(); pararServidor(); }
  };

  const aoTeclarNoTerminal = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { e.preventDefault(); const l = linha; setLinha(''); rodar(l); }
    if (e.key === 'ArrowUp' && anteriores.length > 0) {
      e.preventDefault();
      const i = anteriores.indexOf(linha);
      setLinha(anteriores[i <= 0 ? anteriores.length - 1 : i - 1]);
    }
  };

  /* ── As tarefas ──────────────────────────────────────────────────────── */

  /* Nas lições que rodam o programa com milhares de contas, as tarefas esperam
     a pessoa parar de digitar: conferir a cada tecla travaria o editor. */
  const [conferidos, setConferidos] = useState(arquivos);
  useEffect(() => {
    if (!definicao.conferirDepoisDe) { setConferidos(arquivos); return; }
    const t = setTimeout(() => setConferidos(arquivos), definicao.conferirDepoisDe);
    return () => clearTimeout(t);
  }, [arquivos, definicao.conferirDepoisDe]);
  const ctx = useMemo<ContextoDoProjetoGo>(() => ({ arquivos: definicao.conferirDepoisDe ? conferidos : arquivos, execucoes, cliente }),
    [arquivos, conferidos, execucoes, cliente, definicao.conferirDepoisDe]);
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
    processo.current?.p.parar();
    setSalvando(false);
    setEntregue(true);
  };

  const recomecar = () => {
    processo.current?.p.parar();
    processo.current = null;
    setOuvindo(null);
    setCliente([]);
    setColecao([]);
    setArquivos({ ...definicao.arquivos });
    setEntrada(definicao.entrada ?? '');
    setEstado(estadoInicialGo());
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

  /* Os binários que o go build deixou: abertos no editor, dizem o que são — o editor não lê código de máquina. */
  const gerados: Record<string, string> = Object.fromEntries(Object.entries(estado.executaveis).map(([n, x]) => [n,
    x.sistema === 'linux'
      ? `[binário — ${n}]\n\nÉ o que o go build gerou: o programa inteiro, com o que ele usa da biblioteca\ndo Go, num arquivo só. Ele roda sem o Go instalado: ./${n}.\nMudou o código? Rode go build de novo, ou o ./${n} roda a versão de antes.\n`
      : `[binário — ${n}]\n\nGerado para ${x.sistema === 'windows' ? 'o Windows' : 'o macOS'}: um arquivo só, que roda lá sem o Go instalado.\nAqui ele não roda — são instruções para outro sistema.\n`]));
  const nomes = [...Object.keys(arquivos).sort((a, b) => a.localeCompare(b)), ...Object.keys(gerados).filter(n => !(n in arquivos)).sort((a, b) => a.localeCompare(b))];
  const ehGerado = aberto in gerados && !(aberto in arquivos);
  const podeEscrever = definicao.editaveis.includes(aberto) && !ehGerado;
  const conteudo = ehGerado ? gerados[aberto] : arquivos[aberto] ?? '';
  const ehGo = aberto.endsWith('.go');

  return (
    <LaboratorioEmTelaCheia trilha={vereda.code} voltarPara={`/vereda/${vereda.code}`} titulo={licao.titulo}
      programa="editor-de-codigo" tarefas={tarefas} aviso={aviso} acoes={acoes} rodape={26}>
      <style>{CSS_IDE}</style>
      <style>{CSS_DO_SERVIDOR}</style>
      <style>{CSS_DO_GO}</style>
      <div className="ide" data-aba={aba}>
        <CabecalhoDaIde arquivo={aberto} projeto={PASTA_DO_TERMINAL_GO} aoAvisar={setAviso} />
        <div className="sv-abas" role="tablist" aria-label="Painéis">
          {(servico ? (['codigo', 'terminal', 'cliente'] as const) : (['codigo', 'terminal'] as const)).map(a => (
            <button key={a} role="tab" aria-selected={aba === a} onClick={() => setAba(a)}>
              {a === 'codigo' ? 'Código' : a === 'terminal' ? 'Terminal' : 'Cliente'}
            </button>
          ))}
        </div>
        <div className="ide-corpo">
          <div className="sv-pasta">
            <LateralDaIde projeto={PASTA_DO_TERMINAL_GO} arquivos={nomes.map(nome => ({ nome, problemas: 0 }))}
              atual={aberto} aoAbrir={setAberto} aoAvisar={setAviso} />
          </div>
          <div className="sv-centro">
            <div className="sv-codigo">
              <EditorDeCodigo codigo={conteudo} rotulo={aberto} linguagem={ehGerado || !ehGo ? 'texto' : 'go'} somenteLeitura={!podeEscrever}
                aoMudar={texto => { if (podeEscrever) setArquivos(p => ({ ...p, [aberto]: texto })); }} />
            </div>
            <div className="sv-terminal" onKeyDown={aoTeclarNoPainel}>
              <div className="sv-barra">
                <span className="sv-rotulo">Terminal</span>
                <span className={`sv-estado ${ouvindo !== null ? 'sv-ouvindo' : ''}`}>{ouvindo !== null ? `servidor de pé em localhost:${ouvindo}` : ''}</span>
                {definicao.botoes.map(cmd => {
                  const Icone = iconeDo(cmd);
                  return (
                    <button key={cmd} onClick={() => rodar(cmd)} title={`Digita: ${cmd}`} disabled={ouvindo !== null}
                      className={Icone === Play ? undefined : 'go-compilar'}>
                      <Icone className="w-3.5 h-3.5" /> {cmd}
                    </button>
                  );
                })}
                {servico && (
                  <button onClick={pararServidor} disabled={ouvindo === null} title="Ctrl+C" className="sv-parar">
                    <Square className="w-3.5 h-3.5" /> Parar (Ctrl+C)
                  </button>
                )}
                <button onClick={() => setTela([])} className="sv-limpar" title="Limpar o terminal" aria-label="Limpar o terminal">
                  <Eraser className="w-3.5 h-3.5" />
                </button>
              </div>
              {definicao.entrada !== undefined && (
                <label className="go-entrada">
                  <span>Entrada — o que o programa lê do teclado</span>
                  <textarea value={entrada} onChange={e => setEntrada(e.target.value)} rows={3} spellCheck={false}
                    aria-label="Entrada do programa" />
                </label>
              )}
              <pre className="sv-saida" ref={terminalRef} aria-live="polite" tabIndex={0}>
                {tela.length === 0 && ouvindo === null && (
                  <span className="sv-nada">Digite um comando embaixo — go build, go run ., ./clube, ls, cat — ou use os botões.{'\n'}</span>
                )}
                {tela.map((t, i) => (
                  <span key={i} className={t.tipo === 'prompt' ? 'sv-prompt' : t.tipo === 'erro' ? 'sv-erro' : undefined}>{t.texto}</span>
                ))}
              </pre>
              <label className="sv-linha">
                <span className="sv-prompt">{ouvindo !== null ? '' : `~/${PASTA_DO_TERMINAL_GO}$`}</span>
                <input value={linha} onChange={e => setLinha(e.target.value)} onKeyDown={aoTeclarNoTerminal}
                  disabled={ouvindo !== null} placeholder={ouvindo !== null ? 'O servidor está de pé — Ctrl+C para parar' : ''}
                  aria-label="Linha de comando" spellCheck={false} autoCapitalize="off" autoComplete="off" />
              </label>
            </div>
          </div>
          {servico && (
            <ClienteDeTestes porta={PORTA_DO_SERVICO} colecao={colecao} aoMudarColecao={setColecao} enviar={enviarPedido} aoAvisar={setAviso} />
          )}
        </div>
        <StatusDaIde problemas={0} linhas={contarLinhas(conteudo)} aoAvisar={setAviso}
          linguagem={ehGo ? 'Go' : 'Texto'} somenteLeitura={!podeEscrever} />
      </div>
    </LaboratorioEmTelaCheia>
  );
}

const CSS_DO_GO = `
.sv-barra .go-compilar { background: #2A2F3A; color: #D7DCE6; }
.go-entrada { display: flex; flex-direction: column; gap: 3px; padding: 5px 10px; border-bottom: 1px solid #1F242D;
  font-size: 11px; color: #A8B0C2; }
.go-entrada textarea { resize: vertical; min-height: 44px; background: #0F1217; color: #D7DCE6; border: 1px solid #343A46;
  border-radius: 4px; padding: 4px 6px; font-family: ui-monospace, monospace; font-size: 12px; }
`;
