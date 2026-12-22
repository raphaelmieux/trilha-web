import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Eraser, Hammer, Play, RotateCcw, SearchCheck } from 'lucide-react';
import LaboratorioEmTelaCheia from './LaboratorioEmTelaCheia';
import { CSS_IDE, CabecalhoDaIde, LateralDaIde, EditorDeCodigo, StatusDaIde } from '../labs/ide';
import { contarLinhas } from '../labs/realce';
import { CSS_DO_SERVIDOR } from '../labs/cssDoServidor';
import { estadoInicialRust, interpretarRust, PASTA_DO_TERMINAL_RUST, type EstadoDoRust, type ExecucaoDoRust, type PastaDoRust } from '../labs/terminalDoRust';
import { LICOES_DA_CC_SI004, type LicaoDaCcSi004 } from '../labs/metasDaCcSi004';
import { lerRascunho, descartarRascunho } from '../lib/rascunho';
import { useRascunhoLocal } from '../hooks/useRascunhoLocal';
import { useMontado } from '../hooks/useMontado';
import type { Vereda } from '../curriculum/veredas';

/**
 * O laboratório da CC-SI004: o editor com a pasta e o terminal de um Linux
 * com o Rust 1.97.0, e o cargo no comando.
 *
 * É a tela da CC-SI003 com o cargo no lugar do go. O que ela tem de próprio é
 * o que o cargo tem de próprio: o `cargo init` escreve o `Cargo.toml` na
 * pasta, o `cargo build` deixa o executável em `target/debug/clube` — que
 * aparece na lateral —, o `cargo check` confere sem gerar nada, e o build sem
 * mudança repete os avisos sem compilar de novo. `./target/debug/clube` roda o
 * executável que o último build deixou, e não o código do editor.
 *
 * Os botões da barra **digitam** no terminal, e são os da lição: a do
 * verificador tem o `cargo check`, que mostra as três recusas de uma vez, e o
 * projeto tem o `cargo run -- membros.csv`, com o arquivo. O comando fica
 * escrito, e é o mesmo que se digita no computador do clube.
 */

interface Guardado { arquivos: PastaDoRust; entrada: string }

type Props = {
  vereda: Vereda;
  licao: { id: string; titulo: string; licao: LicaoDaCcSi004 };
  userId: string;
  aoVencer: () => Promise<void> | void;
  aoSair: () => void;
};

/** A lupa é o check; o martelo, compilar; o play, rodar. */
const iconeDo = (cmd: string) => (cmd.includes('check') ? SearchCheck : /cargo (build|init)/.test(cmd) ? Hammer : Play);

export default function LaboratorioDeRust({ vereda, licao, userId, aoVencer, aoSair }: Props) {
  const montado = useMontado();
  const definicao = LICOES_DA_CC_SI004[licao.licao];
  const chave = `${vereda.code}-${licao.id}`;

  const [guardado] = useState(() => {
    const g = lerRascunho<Guardado>(userId, chave)?.conteudo;
    return g && typeof g === 'object' && g.arquivos ? g : null;
  });
  const [arquivos, setArquivos] = useState<PastaDoRust>(() => {
    const base = { ...definicao.arquivos };
    if (guardado) {
      for (const [n, t] of Object.entries(guardado.arquivos)) {
        /* O Cargo.toml volta também: quem já rodou o cargo init não precisa rodar de novo. */
        if (typeof t === 'string' && (definicao.editaveis.includes(n) || n === 'Cargo.toml' || n === '.gitignore')) base[n] = t;
      }
    }
    return base;
  });
  const [entrada, setEntrada] = useState(() => guardado?.entrada ?? definicao.entrada ?? '');
  const [aviso, setAviso] = useState(guardado ? 'Seu código voltou como você deixou.' : '');
  const [aberto, setAberto] = useState(definicao.abre);
  const [entregue, setEntregue] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [aba, setAba] = useState<'codigo' | 'terminal'>('codigo');
  const [execucoes, setExecucoes] = useState<ExecucaoDoRust[]>([]);
  const [estado, setEstado] = useState<EstadoDoRust>(estadoInicialRust);

  const paraGuardar = useMemo<Guardado>(() => ({
    arquivos: Object.fromEntries(Object.entries(arquivos).filter(([n]) => definicao.editaveis.includes(n) || n === 'Cargo.toml' || n === '.gitignore')),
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
    escrever(`~/${PASTA_DO_TERMINAL_RUST}$ ${l}\n`, 'prompt');
    setAba('terminal');
    if (!l) return;
    setAnteriores(a => [...a.filter(x => x !== l), l].slice(-30));
    const r = interpretarRust(l, { arquivos, estado, entrada });
    if (r.limpar) { setTela([]); return; }
    for (const t of r.terminal) escrever(t.t, t.k === 'err' ? 'erro' : 'saida');
    setEstado(r.estado);
    if (r.arquivos) setArquivos(r.arquivos);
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

  const ctx = useMemo(() => ({ arquivos, execucoes }), [arquivos, execucoes]);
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
    setEstado(estadoInicialRust());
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
        <p className="mb-6" style={{ color: 'var(--color-text-muted)' }}>O programa faz o que devia, e o compilador concorda.</p>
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

  /* Os executáveis que o build deixou: abertos no editor, dizem o que são — o editor não lê código de máquina. */
  const gerados: Record<string, string> = Object.fromEntries(Object.keys(estado.executaveis).map(n => [n,
    `[executável — ${n}]\n\nÉ o que o cargo build gerou: o programa inteiro em instruções de máquina.\nEle roda sem o Rust instalado: ./${n}.\nMudou o código? Rode cargo build de novo, ou o ./${n} roda a versão de antes.\n`]));
  const ordem = (a: string, b: string) => a.localeCompare(b);
  const nomes = [...Object.keys(arquivos).filter(n => !n.startsWith('.')).sort(ordem), ...Object.keys(gerados).filter(n => !(n in arquivos)).sort(ordem)];
  const ehGerado = aberto in gerados && !(aberto in arquivos);
  const podeEscrever = definicao.editaveis.includes(aberto) && !ehGerado;
  const conteudo = ehGerado ? gerados[aberto] : arquivos[aberto] ?? '';
  const ehRust = aberto.endsWith('.rs');

  return (
    <LaboratorioEmTelaCheia trilha={vereda.code} voltarPara={`/vereda/${vereda.code}`} titulo={licao.titulo}
      programa="editor-de-codigo" tarefas={tarefas} aviso={aviso} acoes={acoes} rodape={26}>
      <style>{CSS_IDE}</style>
      <style>{CSS_DO_SERVIDOR}</style>
      <style>{CSS_DO_RUST}</style>
      <div className="ide" data-aba={aba}>
        <CabecalhoDaIde arquivo={aberto} projeto={PASTA_DO_TERMINAL_RUST} aoAvisar={setAviso} />
        <div className="sv-abas" role="tablist" aria-label="Painéis">
          {(['codigo', 'terminal'] as const).map(a => (
            <button key={a} role="tab" aria-selected={aba === a} onClick={() => setAba(a)}>
              {a === 'codigo' ? 'Código' : 'Terminal'}
            </button>
          ))}
        </div>
        <div className="ide-corpo">
          <div className="sv-pasta">
            <LateralDaIde projeto={PASTA_DO_TERMINAL_RUST} arquivos={nomes.map(nome => ({ nome, problemas: 0 }))}
              atual={aberto} aoAbrir={setAberto} aoAvisar={setAviso} />
          </div>
          <div className="sv-centro">
            <div className="sv-codigo">
              <EditorDeCodigo codigo={conteudo} rotulo={aberto} linguagem={ehRust ? 'rust' : 'texto'} somenteLeitura={!podeEscrever}
                aoMudar={texto => { if (podeEscrever) setArquivos(p => ({ ...p, [aberto]: texto })); }} />
            </div>
            <div className="sv-terminal">
              <div className="sv-barra">
                <span className="sv-rotulo">Terminal</span>
                <span className="sv-estado" />
                {definicao.botoes.map(cmd => {
                  const Icone = iconeDo(cmd);
                  return (
                    <button key={cmd} onClick={() => rodar(cmd)} title={`Digita: ${cmd}`} className={Icone === Play ? undefined : 'rs-compilar'}>
                      <Icone className="w-3.5 h-3.5" /> {cmd}
                    </button>
                  );
                })}
                <button onClick={() => setTela([])} className="sv-limpar" title="Limpar o terminal" aria-label="Limpar o terminal">
                  <Eraser className="w-3.5 h-3.5" />
                </button>
              </div>
              {definicao.entrada !== undefined && (
                <label className="rs-entrada">
                  <span>Entrada — o que o programa lê do teclado</span>
                  <textarea value={entrada} onChange={e => setEntrada(e.target.value)} rows={3} spellCheck={false}
                    aria-label="Entrada do programa" />
                </label>
              )}
              <pre className="sv-saida" ref={terminalRef} aria-live="polite" tabIndex={0}>
                {tela.length === 0 && (
                  <span className="sv-nada">Digite um comando embaixo — cargo build, cargo run, ./target/debug/clube, ls, cat — ou use os botões.{'\n'}</span>
                )}
                {tela.map((t, i) => (
                  <span key={i} className={t.tipo === 'prompt' ? 'sv-prompt' : t.tipo === 'erro' ? 'sv-erro' : undefined}>{t.texto}</span>
                ))}
              </pre>
              <label className="sv-linha">
                <span className="sv-prompt">{`~/${PASTA_DO_TERMINAL_RUST}$`}</span>
                <input value={linha} onChange={e => setLinha(e.target.value)} onKeyDown={aoTeclarNoTerminal}
                  aria-label="Linha de comando" spellCheck={false} autoCapitalize="off" autoComplete="off" />
              </label>
            </div>
          </div>
        </div>
        <StatusDaIde problemas={0} linhas={contarLinhas(conteudo)} aoAvisar={setAviso}
          linguagem={ehRust ? 'Rust' : 'Texto'} somenteLeitura={!podeEscrever} />
      </div>
    </LaboratorioEmTelaCheia>
  );
}

const CSS_DO_RUST = `
.sv-barra .rs-compilar { background: #2A2F3A; color: #D7DCE6; }
.rs-entrada { display: flex; flex-direction: column; gap: 3px; padding: 5px 10px; border-bottom: 1px solid #1F242D;
  font-size: 11px; color: #A8B0C2; }
.rs-entrada textarea { resize: vertical; min-height: 44px; background: #0F1217; color: #D7DCE6; border: 1px solid #343A46;
  border-radius: 4px; padding: 4px 6px; font-family: ui-monospace, monospace; font-size: 12px; }
`;
