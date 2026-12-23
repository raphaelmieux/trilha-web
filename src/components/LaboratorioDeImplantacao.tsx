import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CheckCircle2, RotateCcw, TerminalSquare, FileCode2, Save, X, Loader2, Server, Globe, GitBranch, Lock, LockOpen, KeyRound, Trash2 } from 'lucide-react';
import LaboratorioEmTelaCheia from './LaboratorioEmTelaCheia';
import { CSS_DOCKER, PainelDoGithub } from './LaboratorioDeDocker';
import { absoluto } from '../labs/bashSistema';
import { LICOES_DA_CC_IE003, ehLicaoDoMundo, type LicaoDaCcIe003 } from '../labs/metasDaCcIe003';
import { CadernoDaImplantacao } from '../labs/cadernoDaImplantacao';
import { contextoDoCadernoDaCcIe003, metasDoCadernoDaCcIe003, type ContextoDoCadernoDaCcIe003, type LicaoDoCadernoDaCcIe003 } from '../labs/propostaDaImplantacao';
import { DOMINIO, SITE } from '../labs/mundoDaImplantacao';
import { motorDaImplantacaoNoNavegador, type FalhaDaImplantacao, type MotorDaImplantacao, type PedidoDaTela } from '../labs/implantacaoRuntime';
import type { PaginaNoNavegador, PedidoDoPainel, RespostaDaImplantacao, RetratoDaImplantacao } from '../labs/laboratorioDeImplantacao';
import type { LicaoDeVereda, Vereda } from '../curriculum/veredas';

/*
 * O mundo da CC-IE003: o terminal do computador de casa, que entra no servidor
 * pelo ssh, e quatro painéis — o provedor, o domínio, o GitHub e o navegador.
 *
 * O terminal é um só, e o prompt diz onde ele está: depois do ssh, cada linha
 * roda no servidor, e o editor ao lado abre os arquivos de lá. É a confusão
 * mais comum de quem implanta pela primeira vez — escrever no servidor o que
 * era para escrever em casa —, e o prompt é o que a desfaz.
 *
 * ── A pergunta do ssh ─────────────────────────────────────────────────────
 * Quando o ssh pergunta se confia no servidor, o comando para e a linha
 * seguinte é a resposta. O Ctrl+C desiste, como no terminal de verdade.
 *
 * ── Os painéis ────────────────────────────────────────────────────────────
 * Cada provedor desenha o seu painel de um jeito, e os que se ensinam aqui são
 * da plataforma: o que eles pedem — a chave pública, o registro A, o segredo
 * pelo nome — é o que todos os de verdade pedem.
 */

interface Linha {
  tipo: 'comando' | 'saida' | 'erro' | 'aviso';
  texto: string;
  prompt?: string;
}

const BOAS_VINDAS: Linha[] = [
  { tipo: 'aviso', texto: 'Terminal do computador do clube. O ssh leva este mesmo terminal ao servidor, e editar <arquivo> abre o arquivo ao lado, na máquina em que o terminal estiver.' },
];

type Aba = 'arquivos' | 'provedor' | 'dominio' | 'github' | 'navegador';

/** A hora do mundo como o relógio do computador a mostra, em Brasília. */
const HORA = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Quantos segundos faltam para a próxima vez que o relógio de Brasília marcar aquela hora. */
function ateAs(agora: number, hora: number, minuto: number): number {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date(agora * 1000)).map(x => [x.type, Number(x.value)]));
  const agoraNoDia = p.hour * 3600 + p.minute * 60 + p.second;
  const alvo = hora * 3600 + minuto * 60;
  return alvo > agoraNoDia ? alvo - agoraNoDia : 86400 - agoraNoDia + alvo;
}

export type LicaoDeImplantacao = Extract<LicaoDeVereda, { tipo: 'implantacao' }>;

/** O prompt com as cores do bash: o usuário e a máquina em verde, a pasta em azul. */
function Prompt({ texto }: { texto: string }) {
  const m = /^([^:]+):(.*?)([$#]) $/.exec(texto);
  if (!m) return <span className="dk-prompt">{texto}</span>;
  return <span className="dk-prompt"><span className="dk-usuario">{m[1]}</span>:<span className="dk-caminho">{m[2]}</span>{m[3]}&nbsp;</span>;
}

type PropsDoLaboratorio = {
  vereda: Vereda;
  licao: LicaoDeImplantacao;
  userId?: string;
  extra?: ReactNode;
  /** Quem roda o mundo: o worker no navegador, a mesma thread nas travas. */
  motor?: MotorDaImplantacao;
  aoVencer: () => Promise<void> | void;
  aoSair: () => void;
};

/**
 * O plano e a apresentação são tela da plataforma: não abrem servidor nenhum,
 * e não imitam programa nenhum. As outras sete abrem o mundo.
 */
export default function LaboratorioDeImplantacao(props: PropsDoLaboratorio) {
  const l = props.licao.licao;
  if (ehLicaoDoMundo(l)) return <LaboratorioDoMundo {...props} licao={{ ...props.licao, licao: l }} />;
  return <CadernoDaVereda {...props} caderno={l} />;
}

function CadernoDaVereda({ vereda, licao, caderno, aoVencer, aoSair }: PropsDoLaboratorio & { caderno: LicaoDoCadernoDaCcIe003 }) {
  const [ctx, setCtx] = useState<ContextoDoCadernoDaCcIe003>(contextoDoCadernoDaCcIe003);
  const [vida, setVida] = useState(0);
  const [salvando, setSalvando] = useState(false);
  const tarefas = useMemo(
    () => metasDoCadernoDaCcIe003(caderno).map(m => ({ id: m.id, titulo: m.titulo, detalhe: m.detalhe, onde: m.onde, passos: m.passos, feita: m.feita(ctx) })),
    [caderno, ctx],
  );
  const tudoFeito = tarefas.every(t => t.feita);
  const acoes = (
    <div className="flex flex-col gap-2">
      <button onClick={async () => { setSalvando(true); await aoVencer(); aoSair(); }} disabled={!tudoFeito || salvando}
        className="btn-primary text-sm w-full justify-center disabled:opacity-50">
        {tudoFeito ? 'Concluir a lição' : `Faltam ${tarefas.filter(t => !t.feita).length}`}
      </button>
      <button onClick={() => { setCtx(contextoDoCadernoDaCcIe003()); setVida(v => v + 1); }}
        className="btn-ghost text-sm w-full inline-flex items-center justify-center gap-1.5">
        <RotateCcw className="w-3.5 h-3.5" /> Recomeçar
      </button>
    </div>
  );
  return (
    <LaboratorioEmTelaCheia trilha={vereda.code} voltarPara={`/vereda/${vereda.code}`} titulo={licao.titulo}
      programa="projeto-de-implantacao" imitaPrograma={false} tarefas={tarefas} acoes={acoes} rodape={0}>
      {/* O fim da lista sobe acima da cápsula da plataforma, que mora no canto de baixo. */}
      <div className="p-4 sm:p-6 pb-24 overflow-auto h-full">
        <CadernoDaImplantacao key={vida} ctx={ctx} mudar={setCtx} licao={caderno} />
      </div>
    </LaboratorioEmTelaCheia>
  );
}

function LaboratorioDoMundo({ vereda, licao, aoVencer, aoSair, extra, motor: motorDado }: Omit<PropsDoLaboratorio, 'licao'> & {
  licao: LicaoDeImplantacao & { licao: LicaoDaCcIe003 };
}) {
  const def = LICOES_DA_CC_IE003[licao.licao];
  const motor = useMemo(() => motorDado ?? motorDaImplantacaoNoNavegador(), [motorDado]);
  const [retrato, setRetrato] = useState<RetratoDaImplantacao | null>(null);
  const [falhaDeCarga, setFalhaDeCarga] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [linhas, setLinhas] = useState<Linha[]>(BOAS_VINDAS);
  const [entrada, setEntrada] = useState('');
  const [historico, setHistorico] = useState<string[]>([]);
  const [naHistoria, setNaHistoria] = useState(-1);
  const [editando, setEditando] = useState<{ caminho: string; texto: string } | null>(null);
  const [aba, setAba] = useState<Aba>('arquivos');
  const [gravando, setGravando] = useState(false);
  const [pronto, setPronto] = useState(false);
  const [erroDoPainel, setErroDoPainel] = useState<{ aba: Aba; texto: string } | null>(null);
  const [pagina, setPagina] = useState<PaginaNoNavegador | null>(null);
  const fim = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLInputElement>(null);

  useEffect(() => { fim.current?.scrollIntoView?.({ block: 'end' }); }, [linhas]);

  useEffect(() => {
    let vivo = true;
    void motor.abrir(licao.licao).then(r => {
      if (!vivo) return;
      if ('falha' in r) setFalhaDeCarga(r.falha);
      else setRetrato(r.retrato);
    });
    return () => { vivo = false; motor.encerrar(); };
  }, [motor, licao.licao]);

  const escrever = (novas: Linha[]) => setLinhas(atual => [...atual, ...novas]);

  /** Pede ao motor e guarda o retrato novo; a falha vai para o terminal, que é onde a pessoa está olhando. */
  const pedir = async (p: PedidoDaTela): Promise<RespostaDaImplantacao | null> => {
    setOcupado(true);
    const r: RespostaDaImplantacao | FalhaDaImplantacao = await motor.pedir(p);
    setOcupado(false);
    if ('falha' in r) { escrever([{ tipo: 'erro', texto: `[plataforma] ${r.falha}` }]); return null; }
    setRetrato(r.retrato);
    return r;
  };

  /* No exercício de recuperação o histórico do terminal está desligado: o que vale é o manual. */
  const semHistorico = licao.licao === 'recuperacao';
  const usuario = retrato?.prompt.split('@')[0] ?? 'desbravador';
  const casa = usuario === 'root' ? '/root' : `/home/${usuario}`;
  const caminhoDe = (c: string) => absoluto(retrato?.cwd ?? casa, c.replace(/^~(?=\/|$)/, casa));

  const abrirNoEditor = async (caminho: string) => {
    const r = await pedir({ tipo: 'ler', caminho });
    if (!r) return;
    if (r.erro) { escrever([{ tipo: 'erro', texto: r.erro }]); return; }
    setEditando({ caminho, texto: r.texto ?? '' });
    setAba('arquivos');
  };

  const enviar = async (texto: string) => {
    if (!retrato || ocupado) return;
    const prompt = retrato.perguntando ? '' : retrato.prompt;
    setEntrada('');
    setNaHistoria(-1);
    const partes = texto.trim().split(/\s+/);
    const cabeca: Linha[] = [{ tipo: 'comando', texto, prompt }];
    if (!retrato.perguntando && (partes[0] === 'editar' || partes[0] === 'nano')) {
      escrever(cabeca);
      if (!partes[1]) { escrever([{ tipo: 'erro', texto: `${partes[0]}: falta o nome do arquivo` }]); return; }
      await abrirNoEditor(caminhoDe(partes[1]));
      return;
    }
    if (!retrato.perguntando && texto.trim() === 'clear') { setLinhas([]); return; }
    if (texto.trim() && !retrato.perguntando && !semHistorico) setHistorico(h => [...h, texto.trim()]);
    escrever(cabeca);
    const r = await pedir({ tipo: 'digitar', linha: texto, entrada: '', agoraMs: Date.now() });
    const trechos = r?.resultado?.trechos ?? [];
    escrever(trechos.map(t => ({ tipo: t.fd === 1 ? 'saida' as const : 'erro' as const, texto: t.texto.replace(/\n$/, '') })).filter(l => l.texto !== ''));
    campo.current?.focus();
  };

  const desistir = async () => {
    if (!retrato) return;
    if (retrato.perguntando) {
      const r = await pedir({ tipo: 'desistir' });
      escrever((r?.resultado?.trechos ?? []).map(t => ({ tipo: 'saida' as const, texto: t.texto.replace(/\n$/, '') })));
    } else {
      escrever([{ tipo: 'comando', texto: `${entrada}^C`, prompt: retrato.prompt }]);
      setEntrada('');
    }
  };

  const aoTeclar = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'c' && e.ctrlKey) { e.preventDefault(); void desistir(); return; }
    if (e.key === 'Enter') { void enviar(entrada); return; }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!historico.length) return;
      const i = naHistoria < 0 ? historico.length - 1 : Math.max(0, naHistoria - 1);
      setNaHistoria(i);
      setEntrada(historico[i]);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (naHistoria < 0) return;
      const i = naHistoria + 1;
      if (i >= historico.length) { setNaHistoria(-1); setEntrada(''); return; }
      setNaHistoria(i);
      setEntrada(historico[i]);
    }
  };

  const salvarEdicao = async () => {
    if (!editando) return;
    const r = await pedir({ tipo: 'gravar', caminho: editando.caminho, texto: editando.texto });
    if (!r) return;
    if (r.erro) { escrever([{ tipo: 'erro', texto: `${r.erro} — crie a pasta antes com mkdir -p` }]); return; }
    escrever([{ tipo: 'aviso', texto: `${editando.caminho} salvo em ${r.retrato.maquina === 'clube' ? 'casa' : r.retrato.maquina}.` }]);
    setEditando(null);
    campo.current?.focus();
  };

  const noPainel = async (a: Aba, pedido: PedidoDoPainel) => {
    setErroDoPainel(null);
    const r = await pedir({ tipo: 'painel', pedido, agoraMs: Date.now() });
    if (r?.erro) { setErroDoPainel({ aba: a, texto: r.erro }); return false; }
    return !!r;
  };

  const visitar = async (url: string) => {
    if (!url.trim()) return;
    const r = await pedir({ tipo: 'visitar', url, agoraMs: Date.now() });
    if (r?.pagina) setPagina(r.pagina);
  };

  const esperar = async (segundos: number) => {
    const r = await pedir({ tipo: 'esperar', segundos });
    if (r) escrever([{ tipo: 'aviso', texto: `O relógio andou: agora é ${HORA.format(new Date(r.retrato.agora * 1000))}.` }]);
  };

  const recomecar = async () => {
    const r = await pedir({ tipo: 'recomecar' });
    if (r) setRetrato(r.retrato);
    setLinhas(BOAS_VINDAS);
    setHistorico([]);
    setEditando(null);
    setPagina(null);
    setErroDoPainel(null);
  };

  const concluir = async () => {
    setGravando(true);
    await aoVencer();
    setGravando(false);
    setPronto(true);
  };

  const metas = def.metas.filter(m => licao.verificacoes.includes(m.id));
  const tarefas = metas.map(m => {
    const r = retrato?.metas.find(x => x.id === m.id);
    return { id: m.id, titulo: m.titulo, detalhe: r?.feita ? undefined : r?.motivo, passos: m.passos, feita: !!r?.feita };
  });
  const tudoFeito = tarefas.length > 0 && tarefas.every(t => t.feita);

  if (pronto) {
    return (
      <div className="card p-6 text-center">
        <CheckCircle2 className="w-12 h-12 mx-auto mb-3" style={{ color: 'var(--color-success)' }} />
        <h2 className="text-xl font-bold mb-2">{licao.titulo}</h2>
        <p className="mb-4" style={{ color: 'var(--color-text-muted)' }}>
          Lição vencida. O que você fez aqui fica registrado na sua vereda.
        </p>
        <button onClick={aoSair} className="btn-primary">Voltar para a vereda</button>
      </div>
    );
  }

  const acoes = (
    <div className="flex flex-col gap-2">
      {extra}
      {tudoFeito && (
        <button onClick={concluir} disabled={gravando} className="btn-primary text-sm w-full justify-center">
          {gravando ? 'Guardando…' : 'Concluir a lição'}
        </button>
      )}
      <button onClick={recomecar} disabled={!retrato || ocupado} className="btn-secondary text-xs py-2 w-full justify-center inline-flex items-center gap-1">
        <RotateCcw className="w-3 h-3" /> Recomeçar a lição
      </button>
    </div>
  );

  const erroAqui = (a: Aba) => (erroDoPainel?.aba === a ? <p className="im-erro" role="alert">{erroDoPainel.texto}</p> : null);

  return (
    <LaboratorioEmTelaCheia
      trilha={vereda.code}
      voltarPara={`/vereda/${vereda.code}`}
      titulo={licao.titulo}
      programa="terminal"
      tarefas={tarefas}
      acoes={acoes}
      rodape={24}
    >
      <style>{CSS_DOCKER}{CSS_IMPLANTACAO}</style>
      <div className="dk-janela">
        <div className="dk-titulo">
          <TerminalSquare className="w-4 h-4" />
          <span>{retrato ? retrato.prompt.replace(/[$#] $/, '') : 'desbravador@clube'}</span>
          {retrato && !retrato.emCasa && <span className="im-selo">no servidor</span>}
          {retrato && <span className="im-relogio" aria-label="Hora do mundo">{HORA.format(new Date(retrato.agora * 1000))}</span>}
          {retrato?.derrubadoEm !== undefined && (
            <span className="im-cronometro" aria-label="Cronômetro da recuperação">⏱ {Math.floor((retrato.agora - retrato.derrubadoEm) / 60)} min</span>
          )}
          {licao.licao === 'backup' && retrato && (
            <>
              <button type="button" className="dk-bt" disabled={ocupado} onClick={() => void esperar(3600)}>Esperar 1 hora</button>
              <button type="button" className="dk-bt" disabled={ocupado} onClick={() => void esperar(ateAs(retrato.agora, 3, 10))}>Até as 3h10</button>
            </>
          )}
          {retrato?.perguntando && (
            <button type="button" className="dk-bt dk-ctrlc" onClick={() => void desistir()} disabled={ocupado}>Ctrl+C</button>
          )}
        </div>

        <div className="dk-corpo">
          <div className="dk-coluna">
            <div className="dk-tela" onClick={() => campo.current?.focus()}>
              {linhas.map((l, i) => (
                l.tipo === 'comando'
                  ? (
                    <div key={i} className="dk-linha">
                      {l.prompt ? <Prompt texto={l.prompt} /> : null}
                      <span>{l.texto}</span>
                    </div>
                  )
                  : <pre key={i} className={`dk-saida ${l.tipo}`}>{l.texto}</pre>
              ))}
              {!retrato && !falhaDeCarga && (
                <p className="dk-saida aviso"><Loader2 className="dk-girando" aria-hidden /> Ligando o computador e refazendo o que as lições anteriores deixaram…</p>
              )}
              {falhaDeCarga && <pre className="dk-saida erro">[plataforma] {falhaDeCarga}</pre>}
              {retrato && (
                <div className="dk-linha">
                  {!retrato.perguntando && <Prompt texto={retrato.prompt} />}
                  <input
                    ref={campo}
                    className="dk-entrada"
                    value={entrada}
                    autoFocus
                    spellCheck={false}
                    autoComplete="off"
                    autoCapitalize="off"
                    disabled={ocupado}
                    aria-label={retrato.perguntando ? 'Resposta à pergunta' : 'Linha de comando'}
                    onChange={e => setEntrada(e.target.value)}
                    onKeyDown={aoTeclar}
                  />
                </div>
              )}
              {ocupado && <p className="dk-saida aviso"><Loader2 className="dk-girando" aria-hidden /> rodando…</p>}
              <div ref={fim} />
            </div>
          </div>

          <div className="dk-lado">
            <div className="dk-abas im-abas" role="tablist">
              {([['arquivos', 'Arquivos'], ['provedor', 'Provedor'], ['dominio', 'Domínio'], ['github', 'GitHub'], ['navegador', 'Navegador']] as [Aba, string][]).map(([id, nome]) => (
                <button key={id} type="button" role="tab" aria-selected={aba === id} className={`dk-aba ${aba === id ? 'ativa' : ''}`} onClick={() => setAba(id)}>{nome}</button>
              ))}
            </div>

            {aba === 'arquivos' && (editando ? (
              <>
                <div className="dk-lado-topo">
                  <FileCode2 className="w-3.5 h-3.5" />
                  <span className="im-caminho">{editando.caminho}</span>
                  <button type="button" className="dk-bt dk-empurra" onClick={() => void salvarEdicao()}><Save className="w-3.5 h-3.5" /> Salvar</button>
                  <button type="button" className="dk-bt" onClick={() => setEditando(null)} aria-label="Fechar sem salvar"><X className="w-3.5 h-3.5" /></button>
                </div>
                <textarea
                  className="dk-campo"
                  value={editando.texto}
                  spellCheck={false}
                  aria-label={`Conteúdo de ${editando.caminho}`}
                  onChange={e => setEditando({ ...editando, texto: e.target.value })}
                />
              </>
            ) : (
              <>
                <div className="dk-lado-topo"><FileCode2 className="w-3.5 h-3.5" /><span>{retrato?.emCasa ? 'Em casa' : `No servidor ${retrato?.maquina ?? ''}`}: {retrato?.pasta}</span></div>
                {retrato && !retrato.arquivos.length
                  ? <p className="dk-fraco im-folga">A pasta do almoxarifado ainda não existe nesta máquina.</p>
                  : (
                    <ul className="dk-arquivos" aria-label="Arquivos do projeto">
                      {(retrato?.arquivos ?? []).map(a => (
                        <li key={a.nome}>
                          <button type="button" className="dk-arquivo" disabled={a.texto === null}
                            title={a.texto === null ? 'Arquivo binário' : `Abrir ${a.nome} no editor`}
                            onClick={() => setEditando({ caminho: `${retrato!.pasta}/${a.nome}`, texto: a.texto ?? '' })}>
                            {a.nome}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                <p className="dk-fraco im-folga">O editor abre os arquivos da máquina em que o terminal está. editar ~/.ssh/id_ed25519.pub abre o arquivo de qualquer pasta.</p>
              </>
            ))}

            {aba === 'provedor' && retrato && <PainelDoProvedor retrato={retrato} ocupado={ocupado} erro={erroAqui('provedor')} aoPedir={p => noPainel('provedor', p)} />}
            {aba === 'dominio' && retrato && <PainelDoDominio retrato={retrato} ocupado={ocupado} erro={erroAqui('dominio')} aoPedir={p => noPainel('dominio', p)} />}
            {aba === 'github' && retrato && (
              <>
                <PainelDoGithub github={retrato.github} aberta={null} aoAbrir={() => {}} />
                <PainelDeSegredos segredos={retrato.github.segredos} ocupado={ocupado} erro={erroAqui('github')} aoPedir={p => noPainel('github', p)} />
              </>
            )}
            {aba === 'navegador' && <Navegador pagina={pagina} ocupado={ocupado} aoVisitar={visitar} />}
          </div>
        </div>
      </div>
    </LaboratorioEmTelaCheia>
  );
}

/* ── O provedor ───────────────────────────────────────────────────────────── */

function PainelDoProvedor({ retrato, ocupado, erro, aoPedir }: {
  retrato: RetratoDaImplantacao;
  ocupado: boolean;
  erro: ReactNode;
  aoPedir: (p: PedidoDoPainel) => Promise<boolean>;
}) {
  const [nomeDaChave, setNomeDaChave] = useState('');
  const [linha, setLinha] = useState('');
  const [nome, setNome] = useState('vps-pioneiros');
  const [chave, setChave] = useState('');
  const escolhida = chave || retrato.provedor.chaves[0]?.nome || '';
  return (
    <div className="im-painel">
      <div className="dk-lado-topo"><Server className="w-3.5 h-3.5" /><span>Provedor de nuvem</span></div>
      {erro}
      <p className="dk-grupo">Chaves SSH</p>
      {retrato.provedor.chaves.length
        ? retrato.provedor.chaves.map(c => <p key={c.nome} className="dk-item"><KeyRound className="im-icone" aria-hidden /> <strong>{c.nome}</strong> <span className="dk-fraco">{c.impressao}</span></p>)
        : <p className="dk-fraco">Nenhuma chave cadastrada.</p>}
      <form className="im-form" onSubmit={async e => {
        e.preventDefault();
        if (await aoPedir({ tipo: 'cadastrar-chave', nome: nomeDaChave, linha })) { setNomeDaChave(''); setLinha(''); }
      }}>
        <label>Nome da chave<input className="im-input" value={nomeDaChave} onChange={e => setNomeDaChave(e.target.value)} placeholder="notebook do clube" /></label>
        <label>Chave pública<textarea className="im-input im-area" value={linha} onChange={e => setLinha(e.target.value)} placeholder="ssh-ed25519 AAAA… desbravador@clube" spellCheck={false} /></label>
        <button type="submit" className="dk-bt" disabled={ocupado}>Cadastrar chave</button>
      </form>

      <p className="dk-grupo">Servidores</p>
      {retrato.provedor.servidores.length ? retrato.provedor.servidores.map(s => (
        <div key={s.id} className="im-servidor">
          <p className="dk-item"><strong>{s.nome}</strong> · <code>{s.ip}</code> <span className="dk-fraco">· Ubuntu 24.04 · chave {s.chave}</span></p>
          <p className="dk-fraco">Impressões das chaves do servidor, como o console de boot as escreveu:</p>
          {s.impressoes.map(i => <p key={i.tipo} className="dk-item im-impressao">{i.tipo} {i.impressao}</p>)}
          <p className="dk-fraco">Contêineres: {s.containers.length ? s.containers.map(c => `${c.nome} (${c.estado === 'running' ? 'de pé' : 'parado'}${c.portas ? `, ${c.portas}` : ''})`).join('; ') : 'nenhum'}</p>
          <button type="button" className="dk-bt im-perigo" disabled={ocupado} onClick={() => {
            if (window.confirm(`Destruir ${s.nome}? O disco, os contêineres e os volumes vão junto, e não há volta.`)) void aoPedir({ tipo: 'destruir-servidor', id: s.id });
          }}><Trash2 className="w-3.5 h-3.5" /> Destruir</button>
        </div>
      )) : <p className="dk-fraco">Nenhum servidor.</p>}
      <form className="im-form" onSubmit={e => { e.preventDefault(); void aoPedir({ tipo: 'criar-servidor', nome, chave: escolhida }); }}>
        <label>Nome do servidor<input className="im-input" value={nome} onChange={e => setNome(e.target.value)} /></label>
        <label>Entrar com a chave
          <select className="im-input" value={escolhida} onChange={e => setChave(e.target.value)}>
            {!retrato.provedor.chaves.length && <option value="">nenhuma chave cadastrada</option>}
            {retrato.provedor.chaves.map(c => <option key={c.nome} value={c.nome}>{c.nome}</option>)}
          </select>
        </label>
        <p className="dk-fraco">Ubuntu 24.04 com o Docker · 1 vCPU · 1 GB · São Paulo</p>
        <button type="submit" className="dk-bt" disabled={ocupado}>Criar servidor</button>
      </form>
    </div>
  );
}

/* ── O domínio ────────────────────────────────────────────────────────────── */

function PainelDoDominio({ retrato, ocupado, erro, aoPedir }: {
  retrato: RetratoDaImplantacao;
  ocupado: boolean;
  erro: ReactNode;
  aoPedir: (p: PedidoDoPainel) => Promise<boolean>;
}) {
  const [nome, setNome] = useState('');
  const [ip, setIp] = useState('');
  return (
    <div className="im-painel">
      <div className="dk-lado-topo"><Globe className="w-3.5 h-3.5" /><span>Registros do domínio {DOMINIO}</span></div>
      {erro}
      <table className="im-tabela">
        <thead><tr><th>Tipo</th><th>Nome</th><th>Aponta para</th><th><span className="sr-only">Ações</span></th></tr></thead>
        <tbody>
          {retrato.zona.length ? retrato.zona.map(r => (
            <tr key={r.nome}>
              <td>A</td><td>{r.nome}</td><td><code>{r.ip}</code></td>
              <td><button type="button" className="dk-bt" aria-label={`Apagar o registro de ${r.nome}`} disabled={ocupado} onClick={() => void aoPedir({ tipo: 'apagar-registro', nome: r.nome })}><Trash2 className="w-3.5 h-3.5" /></button></td>
            </tr>
          )) : <tr><td colSpan={4} className="dk-fraco">Nenhum registro. Um domínio recém-registrado não aponta para lugar nenhum.</td></tr>}
        </tbody>
      </table>
      <form className="im-form" onSubmit={async e => {
        e.preventDefault();
        if (await aoPedir({ tipo: 'registro', nome, ip })) { setNome(''); setIp(''); }
      }}>
        <p className="dk-grupo">Novo registro A</p>
        <label>Nome<input className="im-input" value={nome} onChange={e => setNome(e.target.value)} placeholder="almoxarifado" /></label>
        <label>Endereço IPv4<input className="im-input" value={ip} onChange={e => setIp(e.target.value)} placeholder="203.0.113.10" /></label>
        <p className="dk-fraco">almoxarifado vira {SITE}; @ é o próprio {DOMINIO}.</p>
        <button type="submit" className="dk-bt" disabled={ocupado}>Salvar registro</button>
      </form>
    </div>
  );
}

/* ── Os segredos do GitHub ────────────────────────────────────────────────── */

function PainelDeSegredos({ segredos, ocupado, erro, aoPedir }: {
  segredos: string[];
  ocupado: boolean;
  erro: ReactNode;
  aoPedir: (p: PedidoDoPainel) => Promise<boolean>;
}) {
  const [nome, setNome] = useState('');
  const [valor, setValor] = useState('');
  return (
    <div className="im-painel">
      <div className="dk-lado-topo"><GitBranch className="w-3.5 h-3.5" /><span>Settings › Secrets and variables › Actions</span></div>
      {erro}
      {segredos.length
        ? segredos.map(s => (
          <p key={s} className="dk-item im-segredo">
            <Lock className="im-icone" aria-hidden /> <code>{s}</code>
            <button type="button" className="dk-bt" aria-label={`Apagar o segredo ${s}`} disabled={ocupado} onClick={() => void aoPedir({ tipo: 'apagar-segredo', nome: s })}><Trash2 className="w-3.5 h-3.5" /></button>
          </p>
        ))
        : <p className="dk-fraco">Nenhum segredo. O valor de um segredo não se lê de volta: só se troca.</p>}
      <form className="im-form" onSubmit={async e => {
        e.preventDefault();
        if (await aoPedir({ tipo: 'segredo', nome, valor })) { setNome(''); setValor(''); }
      }}>
        <label>Name<input className="im-input" value={nome} onChange={e => setNome(e.target.value)} placeholder="CHAVE_DO_SERVIDOR" /></label>
        <label>Secret<textarea className="im-input im-area" value={valor} onChange={e => setValor(e.target.value)} spellCheck={false} /></label>
        <button type="submit" className="dk-bt" disabled={ocupado}>Add secret</button>
      </form>
    </div>
  );
}

/* ── O navegador ──────────────────────────────────────────────────────────── */

function Navegador({ pagina, ocupado, aoVisitar }: {
  pagina: PaginaNoNavegador | null;
  ocupado: boolean;
  aoVisitar: (url: string) => void;
}) {
  const [url, setUrl] = useState(`https://${SITE}`);
  return (
    <div className="im-painel">
      <form className="im-barra" onSubmit={e => { e.preventDefault(); aoVisitar(url); }}>
        {pagina && (pagina.segura && !pagina.erro
          ? <Lock className="im-cadeado seguro" aria-label="Conexão segura" />
          : <LockOpen className="im-cadeado" aria-label="Não seguro" />)}
        <input className="im-input" value={url} onChange={e => setUrl(e.target.value)} aria-label="Endereço" spellCheck={false} />
        <button type="submit" className="dk-bt" disabled={ocupado}>Ir</button>
      </form>
      <p className="dk-fraco im-folga">O navegador do computador de casa: a página chega pela internet, como chega ao clube.</p>
      {pagina && (
        <div className="im-pagina" aria-label="Página">
          {pagina.erro
            ? <p className="im-erro">{pagina.erro}</p>
            : (
              <>
                {!pagina.segura && <p className="im-aviso">Não seguro: a página veio sem HTTPS, e qualquer um no caminho lê o que vai e vem.</p>}
                <p className="dk-fraco">{pagina.url} · {pagina.status}{pagina.tipo ? ` · ${pagina.tipo}` : ''}</p>
                <pre className="im-corpo">{pagina.corpo || '(página vazia)'}</pre>
              </>
            )}
        </div>
      )}
    </div>
  );
}

const CSS_IMPLANTACAO = `
.im-relogio { margin-left: auto; color: #BDBDBD; font-variant-numeric: tabular-nums; }
.im-cronometro { background: #24502B; color: #CFF3D2; border-radius: 3px; padding: 0 6px; font-variant-numeric: tabular-nums; }
.im-selo { background: #4A3A1E; color: #F5DFB0; border-radius: 3px; padding: 0 6px; font-size: 11px; }
.im-abas { flex-wrap: wrap; }
.im-abas .dk-aba { flex: 1 1 auto; min-width: 72px; }
.im-painel { padding: 0 0 12px; font-size: 12px; font-family: system-ui, 'Segoe UI', Roboto, sans-serif; }
.im-painel .dk-grupo, .im-painel > .dk-item, .im-painel > .dk-fraco { padding: 0 10px; }
.im-folga { padding: 6px 10px; }
.im-form { display: flex; flex-direction: column; gap: 6px; padding: 6px 10px 10px; border-bottom: 1px solid #3A3A3A; }
.im-form label { display: flex; flex-direction: column; gap: 2px; color: #BDBDBD; font-size: 11.5px; }
.im-form button { align-self: flex-start; }
.im-input { background: #1B1B1B; color: #E6E6E6; border: 1px solid #4A4A4A; border-radius: 4px; padding: 4px 6px; font: 12px ui-monospace, 'Cascadia Code', Consolas, monospace; font-variant-ligatures: none; min-width: 0; }
.im-input:focus-visible { outline: 2px solid #729FCF; outline-offset: 1px; }
.im-area { min-height: 64px; resize: vertical; word-break: break-all; }
.im-erro { margin: 6px 10px; padding: 6px 8px; border-radius: 4px; background: #4A1F1F; color: #FFD7D7; }
.im-aviso { margin: 6px 0; padding: 4px 6px; border-radius: 4px; background: #4A3A1E; color: #F5DFB0; }
.im-servidor { margin: 4px 10px 8px; padding: 6px 8px; border: 1px solid #3A3A3A; border-radius: 4px; display: flex; flex-direction: column; gap: 2px; }
.im-impressao { font-family: ui-monospace, 'Cascadia Code', Consolas, monospace; font-variant-ligatures: none; font-size: 11px; word-break: break-all; }
.im-perigo { align-self: flex-start; background: #5A2A2A; }
.im-icone { width: 12px; height: 12px; display: inline; vertical-align: -1px; }
.im-segredo { display: flex; align-items: center; gap: 6px; }
.im-segredo .dk-bt { margin-left: auto; }
.im-tabela { width: calc(100% - 20px); margin: 6px 10px; border-collapse: collapse; }
.im-tabela th, .im-tabela td { text-align: left; padding: 3px 4px; border-bottom: 1px solid #333333; color: #D6D6D6; }
.im-tabela th { color: #A8A8A8; font-weight: 500; }
.im-barra { display: flex; align-items: center; gap: 6px; padding: 8px 10px 4px; }
.im-barra .im-input { flex: 1; }
.im-cadeado { width: 14px; height: 14px; flex: none; color: #EF9A9A; }
.im-cadeado.seguro { color: #3FB950; }
.im-pagina { margin: 4px 10px; padding: 8px; background: #F7F7F7; color: #1B1B1B; border-radius: 4px; }
.im-pagina .dk-fraco { color: #555555; }
.im-pagina .im-erro { margin: 0; background: #FCE8E8; color: #7A1212; }
.im-pagina .im-aviso { background: #FFF4D6; color: #5A4200; }
.im-corpo { margin: 6px 0 0; white-space: pre-wrap; word-break: break-word; font: 12.5px ui-monospace, 'Cascadia Code', Consolas, monospace; font-variant-ligatures: none; color: #1B1B1B; }
.im-caminho { word-break: break-all; }
`;
