import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Eraser, Hammer, Play, RotateCcw, Bug } from 'lucide-react';
import LaboratorioEmTelaCheia from './LaboratorioEmTelaCheia';
import { CSS_IDE, CabecalhoDaIde, LateralDaIde, EditorDeCodigo, StatusDaIde } from '../labs/ide';
import { contarLinhas } from '../labs/realce';
import { CSS_DO_SERVIDOR } from '../labs/cssDoServidor';
import { estadoInicialC, PASTA_DO_TERMINAL_C, type AcaoDoC, type ContextoDoTerminalC, type EstadoDoC, type ExecucaoDoC } from '../labs/terminalDoC';
import type { ContextoDoC, DefinicaoDaLicaoC } from '../labs/metasDaCcSi001';
import type { PastaC } from '../labs/cSimulado';
import { lerRascunho, descartarRascunho } from '../lib/rascunho';
import { useRascunhoLocal } from '../hooks/useRascunhoLocal';
import { useMontado } from '../hooks/useMontado';
import type { Vereda } from '../curriculum/veredas';

/**
 * O laboratório das veredas de Sistemas que compilam — a CC-SI001, em C, e a
 * CC-SI002, em C++: o editor com a pasta e o terminal de um Linux com o
 * compilador e o Valgrind. As duas são a mesma tela com outro compilador
 * (`Linguagem`), porque duas cópias divergiriam no primeiro ajuste.
 *
 * ── O que roda é o que foi compilado ─────────────────────────────────────
 * `gcc -Wall -g -o clube clube.c` deixa o executável na pasta — ele aparece
 * na lateral —, e `./clube` roda esse, e não o `.c` aberto no editor. Mudar o
 * código e rodar sem compilar roda a versão de antes. Por isso compilar e
 * rodar são dois botões, e não um "Executar": é a diferença entre linguagem
 * compilada e interpretada, que a vereda existe para mostrar.
 *
 * Os botões **digitam** no terminal, pela razão do Executar da CC-FE005: o
 * comando fica escrito, e é o mesmo que se digita no computador do clube.
 *
 * ── O que a pessoa fez ───────────────────────────────────────────────────
 * Cada comando fica registrado com as fontes de então e as que de fato
 * rodaram. As tarefas leem o código de agora — compilando e rodando por
 * baixo, com e sem o Valgrind — e o registro, para o que só acontece fazendo.
 */

interface Guardado { arquivos: PastaC; entrada: string }

/** O que muda de uma linguagem para a outra. */
export interface Linguagem {
  /** O comando do compilador: gcc, g++. */
  compilador: string;
  /** O nome na régua de status: C, C++. */
  nome: string;
  /** O realce do editor. */
  realce: 'c' | 'cpp';
  /** As fontes da linguagem, para a régua de status. */
  fontes: RegExp;
  /** A extensão das fontes, para o recado do executável. */
  extensao: string;
  interpretar: (linha: string, ctx: ContextoDoTerminalC) => AcaoDoC;
}

export default function LaboratorioDeCompilador({ vereda, licao, definicao, linguagem, userId, aoVencer, aoSair }: {
  vereda: Vereda;
  licao: { id: string; titulo: string };
  definicao: DefinicaoDaLicaoC;
  linguagem: Linguagem;
  userId: string;
  aoVencer: () => Promise<void> | void;
  aoSair: () => void;
}) {
  const chave = `${vereda.code}-${licao.id}`;
  const montado = useMontado();

  const [guardado] = useState(() => {
    const g = lerRascunho<Guardado>(userId, chave)?.conteudo;
    return g && typeof g === 'object' && g.arquivos ? g : null;
  });
  const [arquivos, setArquivos] = useState<PastaC>(() => {
    const base = { ...definicao.arquivos };
    if (guardado) for (const [n, t] of Object.entries(guardado.arquivos)) if (typeof t === 'string' && definicao.editaveis.includes(n)) base[n] = t;
    return base;
  });
  const [entrada, setEntrada] = useState(() => guardado?.entrada ?? definicao.entrada ?? '');
  const [aviso, setAviso] = useState(guardado ? 'Seu código voltou como você deixou.' : '');
  const [aberto, setAberto] = useState(definicao.abre);
  const [entregue, setEntregue] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [aba, setAba] = useState<'codigo' | 'terminal'>('codigo');
  const [execucoes, setExecucoes] = useState<ExecucaoDoC[]>([]);
  const [estado, setEstado] = useState<EstadoDoC>(estadoInicialC);

  const paraGuardar = useMemo<Guardado>(() => ({
    arquivos: Object.fromEntries(Object.entries(arquivos).filter(([n]) => definicao.editaveis.includes(n))),
    entrada,
  }), [arquivos, entrada, definicao.editaveis]);
  useRascunhoLocal(userId, chave, paraGuardar, !entregue);

  /* ── O terminal ──────────────────────────────────────────────────────── */

  const [tela, setTela] = useState<{ texto: string; tipo: 'prompt' | 'saida' | 'erro' }[]>([]);
  const [linha, setLinha] = useState('');
  const [anteriores, setAnteriores] = useState<string[]>([]);
  const escrever = (texto: string, tipo: 'prompt' | 'saida' | 'erro' = 'saida') => {
    if (texto) setTela(t => [...t, { texto, tipo }].slice(-400));
  };

  const rodar = (texto: string) => {
    const l = texto.trim();
    escrever(`~/${PASTA_DO_TERMINAL_C}$ ${l}\n`, 'prompt');
    setAba('terminal');
    if (!l) return;
    setAnteriores(a => [...a.filter(x => x !== l), l].slice(-30));
    const r = linguagem.interpretar(l, { arquivos, estado, entrada, ...(definicao.limiteDePassos ? { limiteDePassos: definicao.limiteDePassos } : {}) });
    if (r.limpar) { setTela([]); return; }
    for (const t of r.terminal) escrever(t.t, t.k === 'err' ? 'erro' : 'saida');
    setEstado(r.estado);
    if (r.execucao) setExecucoes(x => [...x, r.execucao!].slice(-60));
  };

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

  /* ── As tarefas ──────────────────────────────────────────────────────── */

  /* Nas lições que rodam o programa com milhares de dados, as tarefas esperam
     a pessoa parar de digitar: conferir a cada tecla travaria o editor. */
  const [conferidos, setConferidos] = useState(arquivos);
  useEffect(() => {
    if (!definicao.conferirDepoisDe) { setConferidos(arquivos); return; }
    const t = setTimeout(() => setConferidos(arquivos), definicao.conferirDepoisDe);
    return () => clearTimeout(t);
  }, [arquivos, definicao.conferirDepoisDe]);
  const ctx = useMemo<ContextoDoC>(() => ({ arquivos: definicao.conferirDepoisDe ? conferidos : arquivos, execucoes }),
    [arquivos, conferidos, execucoes, definicao.conferirDepoisDe]);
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
    setSalvando(false);
    setEntregue(true);
  };

  const recomecar = () => {
    setArquivos({ ...definicao.arquivos });
    setEntrada(definicao.entrada ?? '');
    setEstado(estadoInicialC());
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
    </div>
  );

  /* ── A pasta ─────────────────────────────────────────────────────────── */

  /* Os executáveis que o compilador deixou: abertos no editor, dizem o que são — o editor não lê código de máquina. */
  const { compilador, extensao } = linguagem;
  const gerados: Record<string, string> = Object.fromEntries(Object.keys(estado.executaveis).map(n => [n,
    `[executável — ${n}]\n\nÉ o que o ${compilador} gerou a partir do código: instruções para o processador,\ne não para gente. O ./${n} roda este arquivo, e não o ${extensao}.\nMudou o ${extensao}? Compile de novo, ou o ./${n} roda a versão de antes.\n`]));
  const nomes = [...Object.keys(arquivos).sort((a, b) => a.localeCompare(b)), ...Object.keys(gerados).filter(n => !(n in arquivos)).sort((a, b) => a.localeCompare(b))];
  const ehGerado = aberto in gerados && !(aberto in arquivos);
  const podeEscrever = definicao.editaveis.includes(aberto) && !ehGerado;
  const conteudo = ehGerado ? gerados[aberto] : arquivos[aberto] ?? '';
  const linhaDoGcc = `${compilador} -Wall -g -o clube ${definicao.compilar.join(' ')}`;

  return (
    <LaboratorioEmTelaCheia trilha={vereda.code} voltarPara={`/vereda/${vereda.code}`} titulo={licao.titulo}
      programa="editor-de-codigo" tarefas={tarefas} aviso={aviso} acoes={acoes} rodape={26}>
      <style>{CSS_IDE}</style>
      <style>{CSS_DO_SERVIDOR}</style>
      <style>{CSS_DO_C}</style>
      <div className="ide" data-aba={aba}>
        <CabecalhoDaIde arquivo={aberto} projeto={PASTA_DO_TERMINAL_C} aoAvisar={setAviso} />
        <div className="sv-abas" role="tablist" aria-label="Painéis">
          {(['codigo', 'terminal'] as const).map(a => (
            <button key={a} role="tab" aria-selected={aba === a} onClick={() => setAba(a)}>
              {a === 'codigo' ? 'Código' : 'Terminal'}
            </button>
          ))}
        </div>
        <div className="ide-corpo">
          <div className="sv-pasta">
            <LateralDaIde projeto={PASTA_DO_TERMINAL_C} arquivos={nomes.map(nome => ({ nome, problemas: 0 }))}
              atual={aberto} aoAbrir={setAberto} aoAvisar={setAviso} />
          </div>
          <div className="sv-centro">
            <div className="sv-codigo">
              <EditorDeCodigo codigo={conteudo} rotulo={aberto} linguagem={ehGerado || !linguagem.fontes.test(aberto) ? 'texto' : linguagem.realce} somenteLeitura={!podeEscrever}
                aoMudar={texto => { if (podeEscrever) setArquivos(p => ({ ...p, [aberto]: texto })); }} />
            </div>
            <div className="sv-terminal">
              <div className="sv-barra">
                <span className="sv-rotulo">Terminal</span>
                <span className="sv-estado" />
                <button onClick={() => rodar(linhaDoGcc)} title={`Digita: ${linhaDoGcc}`} className="cl-compilar">
                  <Hammer className="w-3.5 h-3.5" /> {linhaDoGcc}
                </button>
                <button onClick={() => rodar('./clube')} title="Digita: ./clube">
                  <Play className="w-3.5 h-3.5" /> ./clube
                </button>
                <button onClick={() => rodar('valgrind --leak-check=full ./clube')} title="Digita: valgrind --leak-check=full ./clube" className="cl-compilar">
                  <Bug className="w-3.5 h-3.5" /> valgrind
                </button>
                <button onClick={() => setTela([])} className="sv-limpar" title="Limpar o terminal" aria-label="Limpar o terminal">
                  <Eraser className="w-3.5 h-3.5" />
                </button>
              </div>
              {definicao.entrada !== undefined && (
                <label className="cl-entrada">
                  <span>Entrada — o que o programa lê do teclado</span>
                  <textarea value={entrada} onChange={e => setEntrada(e.target.value)} rows={3} spellCheck={false}
                    aria-label="Entrada do programa" />
                </label>
              )}
              <pre className="sv-saida" ref={terminalRef} aria-live="polite" tabIndex={0}>
                {tela.length === 0 && (
                  <span className="sv-nada">Digite um comando embaixo — {compilador}, ./clube, valgrind, ls, cat — ou use os botões.{'\n'}</span>
                )}
                {tela.map((t, i) => (
                  <span key={i} className={t.tipo === 'prompt' ? 'sv-prompt' : t.tipo === 'erro' ? 'sv-erro' : undefined}>{t.texto}</span>
                ))}
              </pre>
              <label className="sv-linha">
                <span className="sv-prompt">{`~/${PASTA_DO_TERMINAL_C}$`}</span>
                <input value={linha} onChange={e => setLinha(e.target.value)} onKeyDown={aoTeclarNoTerminal}
                  aria-label="Linha de comando" spellCheck={false} autoCapitalize="off" autoComplete="off" />
              </label>
            </div>
          </div>
        </div>
        <StatusDaIde problemas={0} linhas={contarLinhas(conteudo)} aoAvisar={setAviso}
          linguagem={linguagem.fontes.test(aberto) ? linguagem.nome : 'Texto'} somenteLeitura={!podeEscrever} />
      </div>
    </LaboratorioEmTelaCheia>
  );
}

const CSS_DO_C = `
.sv-barra .cl-compilar { background: #2A2F3A; color: #D7DCE6; }
.cl-entrada { display: flex; flex-direction: column; gap: 3px; padding: 5px 10px; border-bottom: 1px solid #1F242D;
  font-size: 11px; color: #A8B0C2; }
.cl-entrada textarea { resize: vertical; min-height: 44px; background: #0F1217; color: #D7DCE6; border: 1px solid #343A46;
  border-radius: 4px; padding: 4px 6px; font-family: ui-monospace, monospace; font-size: 12px; }
`;
