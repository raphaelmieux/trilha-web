import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CheckCircle2, RotateCcw, TerminalSquare, FileCode2, Save, X, Box, Loader2, Keyboard, GitBranch, XCircle, CircleDashed } from 'lucide-react';
import LaboratorioEmTelaCheia from './LaboratorioEmTelaCheia';
import { absoluto } from '../labs/bashSistema';
import { CASA_DA_CC_IE002, PROJETO_DA_CC_IE002 } from '../labs/computadorDaCcIe002';
import { LICOES_DA_CC_IE002 } from '../labs/metasDaCcIe002';
import { motorDoDockerNoNavegador, type FalhaDoDocker, type MotorDoDocker } from '../labs/dockerRuntime';
import type { RespostaDoDocker, RetratoDoDocker } from '../labs/laboratorioDeDocker';
import { DONO_DO_REPOSITORIO, NOME_DO_REPOSITORIO, type ExecucaoDaEsteira } from '../labs/esteiraDoGithub';
import type { LicaoDeVereda, Vereda } from '../curriculum/veredas';

/*
 * O computador da CC-IE002: o terminal do bash da CC-IE001 com o Docker
 * instalado, a pasta do projeto ao lado e o que o daemon tem — os
 * contêineres, as imagens e os volumes.
 *
 * O painel do daemon é o que o Docker Desktop mostra, e não um atalho: tudo o
 * que ele diz, o `docker ps -a`, o `docker images` e o `docker volume ls`
 * também dizem. Ele existe porque a vereda inteira é sobre coisas que não se
 * veem — o contêiner que ficou parado, o volume que sobreviveu —, e quem
 * esquece de olhar não percebe que elas estão lá.
 *
 * ── O teclado do contêiner ────────────────────────────────────────────────
 * O terminal não pausa no meio de um comando para esperar o que o programa
 * de dentro pergunta. O que se digita para ele vai antes, na caixa "O que o
 * teclado manda", e chega a quem ler — é o que o `-i` entrega. O cano
 * (`printf ... | docker run -i`) faz o mesmo sem a caixa.
 *
 * ── O Ctrl+C ──────────────────────────────────────────────────────────────
 * O `docker run` sem `-d` de um servidor e o `compose up` sem `-d` prendem o
 * terminal: o prompt só volta com o Ctrl+C, que solta e para o que subiu. O
 * botão faz o mesmo que as teclas.
 */

interface Linha {
  tipo: 'comando' | 'saida' | 'erro' | 'aviso';
  texto: string;
  prompt?: string;
}

const enfeitar = (cwd: string) =>
  cwd === CASA_DA_CC_IE002 ? '~' : cwd.startsWith(`${CASA_DA_CC_IE002}/`) ? `~/${cwd.slice(CASA_DA_CC_IE002.length + 1)}` : cwd;

const BOAS_VINDAS: Linha[] = [
  { tipo: 'aviso', texto: 'Terminal do computador do clube, com o Docker instalado. editar <arquivo> abre o arquivo ao lado.' },
];

export type LicaoDeDocker = Extract<LicaoDeVereda, { tipo: 'docker' }>;

export default function LaboratorioDeDocker({ vereda, licao, aoVencer, aoSair, extra, motor: motorDado }: {
  vereda: Vereda;
  licao: LicaoDeDocker;
  userId?: string;
  extra?: ReactNode;
  /** Quem roda o computador: o worker no navegador, a mesma thread nas travas. */
  motor?: MotorDoDocker;
  aoVencer: () => Promise<void> | void;
  aoSair: () => void;
}) {
  const def = LICOES_DA_CC_IE002[licao.licao];
  const motor = useMemo(() => motorDado ?? motorDoDockerNoNavegador(), [motorDado]);
  const [retrato, setRetrato] = useState<RetratoDoDocker | null>(null);
  const [falhaDeCarga, setFalhaDeCarga] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [linhas, setLinhas] = useState<Linha[]>(BOAS_VINDAS);
  const [entrada, setEntrada] = useState('');
  const [teclado, setTeclado] = useState('');
  const [historico, setHistorico] = useState<string[]>([]);
  const [naHistoria, setNaHistoria] = useState(-1);
  const [editando, setEditando] = useState<{ nome: string; texto: string } | null>(null);
  const [gravando, setGravando] = useState(false);
  const [pronto, setPronto] = useState(false);
  const [aba, setAba] = useState<'pasta' | 'github'>('pasta');
  const [aberta, setAberta] = useState<number | null>(null);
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

  /** Guarda o retrato novo, e escreve o que o comando escreveu. */
  const receber = (r: RespostaDoDocker | FalhaDoDocker, cabeca: Linha[] = []) => {
    if ('falha' in r) {
      escrever([...cabeca, { tipo: 'erro', texto: `[plataforma] ${r.falha}` }]);
      return;
    }
    setRetrato(r.retrato);
    const trechos = r.resultado?.trechos ?? [];
    escrever([...cabeca, ...trechos.map(t => ({ tipo: t.fd === 1 ? 'saida' as const : 'erro' as const, texto: t.texto.replace(/\n$/, '') })).filter(l => l.texto !== '')]);
  };

  const cwd = retrato?.cwd ?? PROJETO_DA_CC_IE002;

  const enviar = async (texto: string) => {
    if (!retrato || ocupado) return;
    const prompt = enfeitar(cwd);
    setEntrada('');
    setNaHistoria(-1);
    if (texto.trim()) setHistorico(h => [...h, texto.trim()]);
    const partes = texto.trim().split(/\s+/);
    const cabeca: Linha[] = [{ tipo: 'comando', texto, prompt }];
    if (partes[0] === 'editar' || partes[0] === 'nano') {
      if (!partes[1]) { escrever([...cabeca, { tipo: 'erro', texto: `${partes[0]}: falta o nome do arquivo` }]); return; }
      const caminho = absoluto(cwd, partes[1].replace(/^~(?=\/|$)/, CASA_DA_CC_IE002));
      if (!caminho.startsWith(`${PROJETO_DA_CC_IE002}/`)) {
        escrever([...cabeca, { tipo: 'erro', texto: `${partes[0]}: o editor ao lado abre os arquivos da pasta do projeto, ${enfeitar(PROJETO_DA_CC_IE002)}` }]);
        return;
      }
      const nome = caminho.slice(PROJETO_DA_CC_IE002.length + 1);
      const arquivo = retrato.arquivos.find(a => a.nome === nome);
      if (arquivo && arquivo.texto === null) { escrever([...cabeca, { tipo: 'erro', texto: `${partes[0]}: ${partes[1]} é um arquivo binário` }]); return; }
      setEditando({ nome, texto: arquivo?.texto ?? '' });
      escrever([...cabeca, { tipo: 'aviso', texto: `Abrindo ${nome} no editor ao lado…` }]);
      return;
    }
    if (texto.trim() === 'clear') { setLinhas([]); return; }
    setOcupado(true);
    escrever(cabeca);
    const r = await motor.digitar(texto, teclado);
    setOcupado(false);
    receber(r);
    campo.current?.focus();
  };

  const interromper = async () => {
    if (!retrato || ocupado) return;
    setOcupado(true);
    const r = await motor.interromper();
    setOcupado(false);
    receber(r);
    campo.current?.focus();
  };

  const aoTeclar = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'c' && e.ctrlKey) {
      e.preventDefault();
      if (retrato?.preso) void interromper();
      else { escrever([{ tipo: 'comando', texto: `${entrada}^C`, prompt: enfeitar(cwd) }]); setEntrada(''); }
      return;
    }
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
    const r = await motor.gravar(editando.nome, editando.texto);
    if ('falha' in r) escrever([{ tipo: 'erro', texto: `[plataforma] ${r.falha}` }]);
    else if (r.erro) { setRetrato(r.retrato); escrever([{ tipo: 'erro', texto: `${r.erro} — crie a pasta antes com mkdir -p` }]); return; }
    else { setRetrato(r.retrato); escrever([{ tipo: 'aviso', texto: `${editando.nome} salvo.` }]); }
    setEditando(null);
    campo.current?.focus();
  };

  const recomecar = async () => {
    setOcupado(true);
    const r = await motor.recomecar();
    setOcupado(false);
    if (!('falha' in r)) setRetrato(r.retrato);
    setLinhas(BOAS_VINDAS);
    setHistorico([]);
    setEditando(null);
    setTeclado('');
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
  const temGithub = licao.licao === 'integracao' || licao.licao === 'empacotar' || (retrato?.github.commits.length ?? 0) > 0;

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
        <RotateCcw className="w-3 h-3" /> Recomeçar o computador
      </button>
    </div>
  );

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
      <style>{CSS_DOCKER}</style>
      <div className="dk-janela">
        <div className="dk-titulo">
          <TerminalSquare className="w-4 h-4" />
          <span>desbravador@clube: {enfeitar(cwd)}</span>
          {retrato?.preso && (
            <button type="button" className="dk-bt dk-ctrlc" onClick={() => void interromper()} disabled={ocupado}>Ctrl+C</button>
          )}
        </div>

        <div className="dk-corpo">
          <div className="dk-coluna">
            <div className="dk-tela" onClick={() => campo.current?.focus()}>
              {linhas.map((l, i) => (
                l.tipo === 'comando'
                  ? (
                    <div key={i} className="dk-linha">
                      <span className="dk-prompt"><span className="dk-usuario">desbravador@clube</span>:<span className="dk-caminho">{l.prompt}</span>$&nbsp;</span>
                      <span>{l.texto}</span>
                    </div>
                  )
                  : <pre key={i} className={`dk-saida ${l.tipo}`}>{l.texto}</pre>
              ))}
              {!retrato && !falhaDeCarga && (
                <p className="dk-saida aviso"><Loader2 className="dk-girando" aria-hidden /> Ligando o computador e o Docker…</p>
              )}
              {falhaDeCarga && <pre className="dk-saida erro">[plataforma] {falhaDeCarga}</pre>}
              {retrato && !retrato.preso && (
                <div className="dk-linha">
                  <span className="dk-prompt"><span className="dk-usuario">desbravador@clube</span>:<span className="dk-caminho">{enfeitar(cwd)}</span>$&nbsp;</span>
                  <input
                    ref={campo}
                    className="dk-entrada"
                    value={entrada}
                    autoFocus
                    spellCheck={false}
                    autoComplete="off"
                    autoCapitalize="off"
                    disabled={ocupado}
                    aria-label="Linha de comando"
                    onChange={e => setEntrada(e.target.value)}
                    onKeyDown={aoTeclar}
                  />
                </div>
              )}
              {retrato?.preso && (
                <p className="dk-saida aviso">O terminal está preso ao contêiner da frente. Ctrl+C para soltar.</p>
              )}
              {ocupado && <p className="dk-saida aviso"><Loader2 className="dk-girando" aria-hidden /> rodando…</p>}
              <div ref={fim} />
            </div>
            <div className="dk-teclado">
              <label htmlFor="dk-teclado"><Keyboard className="w-3.5 h-3.5" /> O que o teclado manda ao programa que ler (com -i)</label>
              <textarea
                id="dk-teclado"
                className="dk-campo dk-campo-teclado"
                value={teclado}
                rows={2}
                spellCheck={false}
                placeholder={'Uma resposta por linha. Ex.: 1, Corda, 5, 2, 0'}
                onChange={e => setTeclado(e.target.value)}
              />
            </div>
          </div>

          <div className="dk-lado">
            {editando ? (
              <>
                <div className="dk-lado-topo">
                  <FileCode2 className="w-3.5 h-3.5" />
                  <span>{editando.nome}</span>
                  <button type="button" className="dk-bt dk-empurra" onClick={() => void salvarEdicao()}><Save className="w-3.5 h-3.5" /> Salvar</button>
                  <button type="button" className="dk-bt" onClick={() => setEditando(null)} aria-label="Fechar sem salvar"><X className="w-3.5 h-3.5" /></button>
                </div>
                <textarea
                  className="dk-campo"
                  value={editando.texto}
                  spellCheck={false}
                  aria-label={`Conteúdo de ${editando.nome}`}
                  onChange={e => setEditando({ ...editando, texto: e.target.value })}
                />
              </>
            ) : (
              <>
                {temGithub && (
                  <div className="dk-abas" role="tablist">
                    <button type="button" role="tab" aria-selected={aba === 'pasta'} className={`dk-aba ${aba === 'pasta' ? 'ativa' : ''}`} onClick={() => setAba('pasta')}>Pasta e Docker</button>
                    <button type="button" role="tab" aria-selected={aba === 'github'} className={`dk-aba ${aba === 'github' ? 'ativa' : ''}`} onClick={() => setAba('github')}>
                      GitHub{(retrato?.github.execucoes.length ?? 0) > 0 ? ` (${retrato!.github.execucoes.length})` : ''}
                    </button>
                  </div>
                )}
                {aba === 'github' && temGithub ? (
                  <PainelDoGithub github={retrato!.github} aberta={aberta} aoAbrir={n => setAberta(aberta === n ? null : n)} />
                ) : (
                  <>
                <div className="dk-lado-topo"><FileCode2 className="w-3.5 h-3.5" /><span>{enfeitar(PROJETO_DA_CC_IE002)}</span></div>
                <ul className="dk-arquivos" aria-label="Arquivos do projeto">
                  {(retrato?.arquivos ?? []).map(a => (
                    <li key={a.nome}>
                      <button type="button" className="dk-arquivo" disabled={a.texto === null}
                        title={a.texto === null ? 'Arquivo binário' : `Abrir ${a.nome} no editor`}
                        onClick={() => setEditando({ nome: a.nome, texto: a.texto ?? '' })}>
                        {a.nome}
                      </button>
                    </li>
                  ))}
                  <li>
                    <button type="button" className="dk-arquivo dk-novo" onClick={() => {
                      const nome = window.prompt('Nome do arquivo novo, na pasta do projeto:');
                      if (nome?.trim()) setEditando({ nome: nome.trim(), texto: '' });
                    }}>+ arquivo novo</button>
                  </li>
                </ul>
                <div className="dk-lado-topo"><Box className="w-3.5 h-3.5" /><span>Docker</span></div>
                <div className="dk-daemon" aria-label="O que o Docker tem">
                  <p className="dk-grupo">Contêineres</p>
                  {retrato?.containers.length
                    ? retrato.containers.map(c => (
                      <p key={c.nome} className="dk-item">
                        <span className={`dk-estado ${c.estado}`}>{c.estado === 'running' ? 'de pé' : c.estado === 'exited' ? 'parado' : 'criado'}</span>
                        {' '}<strong>{c.nome}</strong> <span className="dk-fraco">{c.imagem}{c.portas ? ` · ${c.portas}` : ''}</span>
                      </p>
                    ))
                    : <p className="dk-fraco">Nenhum.</p>}
                  <p className="dk-grupo">Imagens</p>
                  {(retrato?.imagens ?? []).map(i => <p key={i} className="dk-item">{i}</p>)}
                  <p className="dk-grupo">Volumes</p>
                  {retrato?.volumes.length ? retrato.volumes.map(v => <p key={v} className="dk-item">{v.length === 64 ? `${v.slice(0, 12)}… (anônimo)` : v}</p>) : <p className="dk-fraco">Nenhum.</p>}
                </div>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </LaboratorioEmTelaCheia>
  );
}

const ICONE = { sucesso: CheckCircle2, falha: XCircle, pulado: CircleDashed } as const;

/**
 * O repositório do clube no GitHub, como a página dele mostra: os commits do
 * main e a aba Actions, com cada execução abrindo nos passos e no log de cada
 * um. O resultado aparece ao lado do commit, que é como o GitHub diz a quem
 * enviou se o push passou.
 */
export function PainelDoGithub({ github, aberta, aoAbrir }: {
  github: Pick<RetratoDoDocker['github'], 'commits' | 'execucoes'>;
  aberta: number | null;
  aoAbrir: (numero: number) => void;
}) {
  const porCommit = new Map<string, ExecucaoDaEsteira['estado']>();
  for (const e of github.execucoes) {
    const ja = porCommit.get(e.commit);
    porCommit.set(e.commit, ja === 'falha' ? 'falha' : e.estado);
  }
  return (
    <div className="dk-github">
      <div className="dk-lado-topo"><GitBranch className="w-3.5 h-3.5" /><span>{DONO_DO_REPOSITORIO}/{NOME_DO_REPOSITORIO}</span></div>
      <p className="dk-grupo">Commits no main</p>
      {github.commits.length ? (
        <ul className="dk-lista" aria-label="Commits no main">
          {github.commits.map(c => {
            const estado = porCommit.get(c.hash);
            const Icone = estado ? ICONE[estado] : null;
            return (
              <li key={c.hash} className="dk-item">
                {Icone && <Icone className={`dk-icone ${estado}`} aria-label={estado === 'sucesso' ? 'passou' : 'falhou'} />}
                <code className="dk-hash">{c.hash.slice(0, 7)}</code> {c.mensagem}
              </li>
            );
          })}
        </ul>
      ) : <p className="dk-fraco">O repositório está vazio: nada foi enviado ainda.</p>}
      <p className="dk-grupo">Actions</p>
      {github.execucoes.length ? (
        <ul className="dk-lista" aria-label="Execuções">
          {[...github.execucoes].reverse().map(e => {
            const Icone = ICONE[e.estado];
            return (
              <li key={e.numero}>
                <button type="button" className="dk-execucao" aria-expanded={aberta === e.numero} onClick={() => aoAbrir(e.numero)}>
                  <Icone className={`dk-icone ${e.estado}`} aria-label={e.estado === 'sucesso' ? 'passou' : 'falhou'} />
                  <span><strong>{e.mensagem}</strong><span className="dk-fraco"> · {e.fluxo} #{e.numero}</span></span>
                </button>
                {aberta === e.numero && (
                  <div className="dk-detalhe">
                    {e.erro && <pre className="dk-saida erro">{e.erro}</pre>}
                    {e.trabalhos.map(t => (
                      <div key={t.id}>
                        <p className="dk-trabalho">{t.nome}</p>
                        {t.passos.map((p, i) => {
                          const IconeP = ICONE[p.estado];
                          return (
                            <details key={i} className="dk-passo" open={p.estado === 'falha'}>
                              <summary><IconeP className={`dk-icone ${p.estado}`} aria-hidden /> {p.nome}</summary>
                              {p.log && <pre className="dk-saida">{p.log.replace(/\n$/, '')}</pre>}
                            </details>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : <p className="dk-fraco">Nenhuma execução: a esteira roda quando um push traz um fluxo em .github/workflows.</p>}
    </div>
  );
}

/* As cores do terminal são as do CC003 e da CC-IE001: é o mesmo computador. */
export const CSS_DOCKER = `
.dk-janela {
  flex: 1; display: flex; flex-direction: column; min-height: 0;
  background: #1B1B1B; color: #D6D6D6;
  font-family: ui-monospace, 'Cascadia Code', 'DejaVu Sans Mono', Consolas, monospace;
  font-variant-ligatures: none;
}
.dk-titulo {
  display: flex; align-items: center; gap: 8px; padding: 6px 10px; flex: none;
  background: #2C2C2C; color: #D6D6D6; font-size: 12px;
  font-family: system-ui, 'Segoe UI', Roboto, sans-serif;
  border-bottom: 1px solid #3A3A3A; flex-wrap: wrap;
}
.dk-ctrlc { margin-left: auto; background: #5A2A2A; }
.dk-corpo { flex: 1; min-height: 0; display: flex; }
.dk-coluna { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.dk-tela { flex: 1; min-height: 0; overflow-y: auto; padding: 10px 12px 16px; font-size: 13px; line-height: 1.5; cursor: text; }
.dk-linha { display: flex; flex-wrap: wrap; word-break: break-word; }
.dk-prompt { white-space: nowrap; }
.dk-usuario { color: #8AE234; font-weight: 600; }
.dk-caminho { color: #729FCF; font-weight: 600; }
.dk-saida { margin: 0; white-space: pre-wrap; word-break: break-word; color: #D6D6D6; font: inherit; }
.dk-saida.erro { color: #EF9A9A; }
.dk-saida.aviso { color: #A8A8A8; font-style: italic; }
.dk-girando { display: inline-block; width: 12px; height: 12px; vertical-align: -2px; animation: dk-gira 1s linear infinite; }
@keyframes dk-gira { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .dk-girando { animation: none; } }
.dk-entrada { flex: 1; min-width: 120px; background: transparent; border: none; outline: none; color: #FFFFFF; font: inherit; padding: 0; caret-color: #8AE234; }
.dk-teclado { flex: none; border-top: 1px solid #3A3A3A; background: #232323; padding: 6px 10px; display: flex; flex-direction: column; gap: 4px; }
.dk-teclado label { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; color: #A8A8A8; font-family: system-ui, 'Segoe UI', Roboto, sans-serif; }
.dk-bt { display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px; border-radius: 4px; background: #3A3A3A; color: #D6D6D6; font-size: 11.5px; }
.dk-bt:hover { background: #474747; }
.dk-bt:focus-visible, .dk-arquivo:focus-visible { outline: 2px solid #729FCF; outline-offset: 1px; }
.dk-empurra { margin-left: auto; }
.dk-lado { width: 36%; min-width: 260px; flex: none; display: flex; flex-direction: column; border-left: 1px solid #3A3A3A; background: #232323; min-height: 0; overflow-y: auto; }
.dk-lado-topo { display: flex; align-items: center; gap: 8px; padding: 6px 10px; flex: none; background: #2C2C2C; border-bottom: 1px solid #3A3A3A; font-size: 12px; font-family: system-ui, 'Segoe UI', Roboto, sans-serif; }
.dk-campo { flex: 1; min-height: 0; resize: none; background: #1B1B1B; color: #D6D6D6; border: none; outline: none; padding: 10px 12px; font-family: inherit; font-size: 13px; line-height: 1.5; tab-size: 2; }
.dk-campo-teclado { flex: none; padding: 6px 8px; border: 1px solid #3A3A3A; border-radius: 4px; font-size: 12px; }
.dk-arquivos { list-style: none; margin: 0; padding: 6px 4px; }
.dk-arquivo { display: block; width: 100%; text-align: left; padding: 3px 8px; border-radius: 3px; color: #D6D6D6; font-size: 12.5px; }
.dk-arquivo:hover:not(:disabled) { background: #333333; }
.dk-arquivo:disabled { color: #8A8A8A; cursor: default; }
.dk-novo { color: #9ECBFF; }
.dk-daemon { padding: 6px 10px 12px; font-size: 12px; }
.dk-grupo { margin: 8px 0 2px; color: #A8A8A8; font-family: system-ui, 'Segoe UI', Roboto, sans-serif; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; }
.dk-item { margin: 2px 0; word-break: break-word; }
.dk-fraco { color: #9A9A9A; margin: 2px 0; }
.dk-estado { display: inline-block; padding: 0 5px; border-radius: 3px; font-size: 10.5px; background: #3A3A3A; color: #D6D6D6; }
.dk-estado.running { background: #24502B; color: #CFF3D2; }
.dk-estado.exited { background: #4A3A1E; color: #F5DFB0; }
.dk-abas { display: flex; flex: none; border-bottom: 1px solid #3A3A3A; }
.dk-aba { flex: 1; padding: 6px 8px; font-size: 12px; color: #BDBDBD; font-family: system-ui, 'Segoe UI', Roboto, sans-serif; border-bottom: 2px solid transparent; }
.dk-aba.ativa { color: #FFFFFF; border-bottom-color: #F78166; }
.dk-aba:focus-visible, .dk-execucao:focus-visible { outline: 2px solid #729FCF; outline-offset: -2px; }
.dk-github { padding: 0 0 12px; font-size: 12px; }
.dk-github .dk-grupo { padding: 0 10px; }
.dk-lista { list-style: none; margin: 0; padding: 0 6px; }
.dk-lista .dk-item { display: flex; align-items: center; gap: 6px; padding: 2px 4px; }
.dk-hash { color: #9ECBFF; font-family: inherit; }
.dk-icone { width: 14px; height: 14px; flex: none; }
.dk-icone.sucesso { color: #3FB950; }
.dk-icone.falha { color: #F85149; }
.dk-icone.pulado { color: #8B949E; }
.dk-execucao { display: flex; align-items: flex-start; gap: 6px; width: 100%; text-align: left; padding: 4px; border-radius: 3px; color: #D6D6D6; }
.dk-execucao:hover { background: #333333; }
.dk-detalhe { margin: 2px 0 8px 20px; }
.dk-trabalho { margin: 4px 0; color: #FFFFFF; font-weight: 600; }
.dk-passo summary { cursor: pointer; display: flex; align-items: center; gap: 6px; padding: 2px 0; }
.dk-passo pre { margin: 2px 0 6px 20px; font-size: 11.5px; background: #161616; padding: 6px 8px; border-radius: 3px; overflow-x: auto; }
@media (max-width: 860px) {
  .dk-corpo { flex-direction: column; }
  .dk-lado { width: 100%; min-width: 0; height: 42%; border-left: 0; border-top: 1px solid #3A3A3A; }
}
`;
