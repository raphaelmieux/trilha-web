import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CheckCircle2, Eraser, FilePlus2, ListChecks, Play, RotateCcw, TestTube2 } from 'lucide-react';
import LaboratorioEmTelaCheia from './LaboratorioEmTelaCheia';
import { CSS_IDE, CabecalhoDaIde, LateralDaIde, EditorDeCodigo, StatusDaIde } from '../labs/ide';
import { contarLinhas } from '../labs/realce';
import { CSS_DO_SERVIDOR } from '../labs/cssDoServidor';
import { tamanho } from '../labs/clienteHttp';
import { interpretarFluxo, PASTA_DO_TERMINAL_DO_FLUXO } from '../labs/terminalDoFluxo';
import type { MotorDoFluxo } from '../labs/fluxoRuntime';
import { comoExecucao } from '../labs/fluxoNoPython';
import type {
  ConferenciaDeDados, ContextoDosDados, EstadoDaPasta, LeituraDosDados, LicaoDeDados, MetaDosDados,
} from '../labs/projetoDoFluxoDeDados';
import type { ModoDaRede } from '../labs/redeExterna';
import type { MotorSqlJs } from '../labs/sqliteNoNode';
import { carregarSqlite as carregarSqliteDoNavegador } from '../labs/sqliteNoNavegador';
import { lerRascunho, descartarRascunho } from '../lib/rascunho';
import { useRascunhoLocal } from '../hooks/useRascunhoLocal';
import { useMontado } from '../hooks/useMontado';
import type { Vereda } from '../curriculum/veredas';

/**
 * O laboratório do fluxo de dados da CC-BE006, em Python ou em R.
 *
 * É o editor com a pasta do projeto e um terminal com o `python` de um
 * computador que tem o pandas, ou o `Rscript` de um que tem o jsonlite, o
 * RSQLite e o testthat: um botão roda o fluxo, outro roda os testes, e
 * `export` põe o token no ambiente. O que o fluxo
 * deixou — a coleta crua, a tabela, o banco, o relatório, o log — aparece na
 * pasta, só de leitura, e passa para a execução seguinte, como passaria num
 * computador: é assim que rodar duas vezes mostra se a segunda duplica.
 *
 * ── A internet tem um seletor ────────────────────────────────────────────
 * O requisito 4.3 pede tratar a falha do serviço externo, e o 7 pede
 * provocar uma falha na apresentação. O seletor da barra do terminal deixa a
 * associação fora do ar (503) ou tira a internet: é o cabo que se puxa na
 * frente do examinador, e não um botão da plataforma que acerta por ninguém.
 *
 * As tarefas são as da modalidade Dados, escritas uma vez para o Python e o
 * R, e o botão Conferir roda o fluxo escondido com os cenários delas. É um
 * componente para as duas linguagens pelo motivo de sempre: duas telas
 * divergiriam no primeiro ajuste, e a mesma lição pareceria outra conforme a
 * linguagem. O que muda entre elas é `LinguagemDoFluxo`.
 */

/** A definição de uma lição, igual nas duas linguagens. */
export interface DefinicaoDoFluxo {
  licao: LicaoDeDados;
  arquivos: Record<string, string>;
  editaveis: string[];
  criaveis: string[];
  abre: string;
  ambiente: Record<string, string>;
  metas: MetaDosDados[];
}

/** O que só a linguagem sabe: os comandos, o motor, a conferência e o realce. */
export interface LinguagemDoFluxo {
  terminal: 'python' | 'r';
  leitura: LeituraDosDados;
  passos: 'pandas' | 'r';
  comandoDoFluxo: string;
  /** O rótulo curto do botão dos testes; o botão digita `leitura.comandoDeTeste`. */
  rotuloDosTestes: string;
  /** O que lê e grava no banco, para a pasta explicar o binário. */
  leitorDoBanco: string;
  criarMotor: () => MotorDoFluxo;
  conferir: (licao: LicaoDeDados, motor: MotorDoFluxo, arquivos: Record<string, string>, ambiente: Record<string, string>) => Promise<ConferenciaDeDados>;
  realce: (nome: string) => 'python' | 'r' | 'json' | 'texto';
  nome: (arquivo: string) => string;
}

interface Guardado { arquivos: Record<string, string>; ambiente: Record<string, string> }

const REDES: { valor: ModoDaRede; rotulo: string }[] = [
  { valor: 'normal', rotulo: 'Internet normal' },
  { valor: 'fora-do-ar', rotulo: 'Associação fora do ar (503)' },
  { valor: 'sem-internet', rotulo: 'Sem internet' },
];

export default function LaboratorioDoFluxoDeDados({ vereda, licao, userId, aoVencer, aoSair, projeto, linguagem, motor: motorDeFora, carregarSqlite, extra }: {
  vereda: Vereda;
  licao: { id: string; titulo: string };
  userId: string;
  aoVencer: () => Promise<void> | void;
  aoSair: () => void;
  projeto: DefinicaoDoFluxo;
  linguagem: LinguagemDoFluxo;
  /** Quem roda o fluxo: o da linguagem, ou o das travas. */
  motor?: MotorDoFluxo;
  carregarSqlite?: () => Promise<MotorSqlJs>;
  /** O que o laboratório que o chama põe no fim do painel: na CC-BE006, o botão de trocar de linguagem. */
  extra?: ReactNode;
}) {
  const chave = `${vereda.code}-${licao.id}`;
  const montado = useMontado();
  const motor = useMemo(() => motorDeFora ?? linguagem.criarMotor(), [motorDeFora, linguagem]);
  useEffect(() => () => { if (!motorDeFora) motor.encerrar(); }, [motor, motorDeFora]);

  const [guardado] = useState(() => {
    const g = lerRascunho<Guardado>(userId, chave)?.conteudo;
    return g && typeof g === 'object' && g.arquivos ? g : null;
  });
  const [arquivos, setArquivos] = useState<Record<string, string>>(() => {
    const base = { ...projeto.arquivos };
    if (guardado) for (const [n, t] of Object.entries(guardado.arquivos)) if (typeof t === 'string' && projeto.editaveis.includes(n)) base[n] = t;
    return base;
  });
  const [ambiente, setAmbiente] = useState<Record<string, string>>(() => guardado?.ambiente ?? projeto.ambiente);
  const [aviso, setAviso] = useState(guardado ? 'Seu projeto voltou como você deixou.' : '');
  const [aberto, setAberto] = useState(projeto.abre);
  const [aba, setAba] = useState<'codigo' | 'terminal'>('codigo');
  const [entregue, setEntregue] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [rede, setRede] = useState<ModoDaRede>('normal');
  /* O que o fluxo deixou na pasta: passa para a execução seguinte, como num computador. */
  const [sobra, setSobra] = useState<EstadoDaPasta>({ arquivos: {}, binarios: {} });
  const [rodando, setRodando] = useState(false);
  const [sqlite, setSqlite] = useState<MotorSqlJs | undefined>(undefined);

  const paraGuardar = useMemo<Guardado>(() => ({
    arquivos: Object.fromEntries(Object.entries(arquivos).filter(([n]) => projeto.editaveis.includes(n))),
    ambiente,
  }), [arquivos, ambiente, projeto.editaveis]);
  useRascunhoLocal(userId, chave, paraGuardar, !entregue);

  /* O SQLite do navegador lê o banco que o fluxo deixou, para as tarefas. */
  useEffect(() => {
    let vivo = true;
    void (carregarSqlite ?? carregarSqliteDoNavegador)().then(m => { if (vivo) setSqlite(m); });
    return () => { vivo = false; };
  }, [carregarSqlite]);

  /* ── O terminal ──────────────────────────────────────────────────────── */

  const [tela, setTela] = useState<{ texto: string; tipo: 'prompt' | 'saida' | 'erro' }[]>([]);
  const [linha, setLinha] = useState('');
  const [anteriores, setAnteriores] = useState<string[]>([]);
  const escrever = (texto: string, tipo: 'prompt' | 'saida' | 'erro' = 'saida') => {
    if (texto) setTela(t => [...t, { texto, tipo }].slice(-400));
  };
  /* O R diz em que ordem as duas correntes saíram; o Python, não, e vai a saída e depois o erro. */
  const escreverLinhas = (linhas: { tipo: 'saida' | 'erro'; texto: string }[]) => {
    if (linhas.length) setTela(t => [...t, ...linhas.map(l => ({ texto: `${l.texto}\n`, tipo: l.tipo }))].slice(-400));
  };

  const rodar = async (texto: string) => {
    const l = texto.trim();
    if (rodando) return;
    escrever(`~/${PASTA_DO_TERMINAL_DO_FLUXO}$ ${l}\n`, 'prompt');
    if (!l) return;
    setAnteriores(a => [...a.filter(x => x !== l), l].slice(-30));
    const acao = interpretarFluxo(l, { arquivos: { ...sobra.arquivos, ...arquivos }, binarios: Object.keys(sobra.binarios), ambiente, linguagem: linguagem.terminal });
    if (acao.tipo === 'limpar') { setTela([]); return; }
    if (acao.tipo === 'ambiente') { setAmbiente(acao.ambiente); escrever(acao.texto); return; }
    if (acao.tipo === 'saida') { escrever(acao.texto, acao.codigo === 0 ? 'saida' : 'erro'); return; }
    setRodando(true);
    const r = comoExecucao(await motor.rodar({
      argumentos: acao.argumentos, arquivos: { ...sobra.arquivos, ...arquivos }, binarios: sobra.binarios, ambiente, rede,
    }));
    if (!montado.current) return;
    setRodando(false);
    if (r.linhas) escreverLinhas(r.linhas);
    else {
      escrever(r.saida);
      escrever(r.erro, 'erro');
    }
    if (r.arquivos && Object.keys(r.arquivos).length + Object.keys(r.binarios).length > 0) {
      setSobra({ arquivos: Object.fromEntries(Object.entries(r.arquivos).filter(([n]) => !(n in arquivos))), binarios: r.binarios });
    }
  };

  const terminalRef = useRef<HTMLPreElement>(null);
  useEffect(() => {
    const t = terminalRef.current;
    if (t) t.scrollTop = t.scrollHeight;
  }, [tela]);

  const aoTeclarNoTerminal = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { e.preventDefault(); const l = linha; setLinha(''); void rodar(l); }
    if (e.key === 'ArrowUp' && anteriores.length > 0) {
      e.preventDefault();
      const i = anteriores.indexOf(linha);
      setLinha(anteriores[i <= 0 ? anteriores.length - 1 : i - 1]);
    }
  };

  /* ── As tarefas ──────────────────────────────────────────────────────── */

  /* A conferência vale para as fontes e o ambiente de quando rodou: mudou, ficou velha. */
  const chaveDaConferencia = `${JSON.stringify(arquivos)}\u0000${JSON.stringify(ambiente)}`;
  const [conferida, setConferida] = useState<{ chave: string; r: ConferenciaDeDados } | null>(null);
  const [conferindo, setConferindo] = useState(false);
  const conferir = async () => {
    if (!sqlite) { setAviso('O banco ainda está carregando. Espere um instante e confira de novo.'); return; }
    setConferindo(true);
    setAviso('');
    const chaveAgora = chaveDaConferencia;
    const r = await linguagem.conferir(projeto.licao, motor, arquivos, ambiente);
    if (!montado.current) return;
    setConferida({ chave: chaveAgora, r });
    setConferindo(false);
  };

  const ctx = useMemo<ContextoDosDados | null>(() => (sqlite ? {
    arquivos, linguagem: linguagem.leitura, sqlite,
    conferencia: conferida && conferida.chave === chaveDaConferencia ? conferida.r : null,
  } : null), [arquivos, sqlite, conferida, chaveDaConferencia, linguagem.leitura]);

  const tarefas = useMemo(() => projeto.metas.map(m => {
    const feita = ctx ? m.feita(ctx) : false;
    return { id: m.id, titulo: m.titulo, passos: m.passos[linguagem.passos], feita, detalhe: feita || !ctx ? undefined : m.motivo(ctx) };
  }), [projeto.metas, ctx, linguagem.passos]);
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
    setArquivos({ ...projeto.arquivos });
    setAmbiente(projeto.ambiente);
    setSobra({ arquivos: {}, binarios: {} });
    setConferida(null);
    setRede('normal');
    setTela([]);
    setAberto(projeto.abre);
    setAviso('');
  };

  if (entregue) {
    return (
      <div className="card p-8 text-center">
        <CheckCircle2 className="w-16 h-16 mx-auto mb-4" style={{ color: 'var(--color-success)' }} />
        <h1 className="text-2xl font-bold mb-2">{licao.titulo} — vencido!</h1>
        <p className="mb-6" style={{ color: 'var(--color-text-muted)' }}>O fluxo faz o que devia.</p>
        <button onClick={aoSair} className="btn-primary">Voltar para a vereda</button>
      </div>
    );
  }

  const acoes = (
    <div className="flex flex-col gap-2">
      <button onClick={() => { void conferir(); }} disabled={conferindo || rodando}
        className="btn-secondary w-full inline-flex items-center justify-center gap-1.5 disabled:opacity-50">
        <ListChecks className="w-4 h-4" /> {conferindo ? 'Conferindo…' : 'Conferir'}
      </button>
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

  const deixados = Object.fromEntries(Object.entries(sobra.arquivos).filter(([n]) => !(n in arquivos)));
  const nomes = [
    ...Object.keys(arquivos).sort((a, b) => a.localeCompare(b)),
    ...Object.keys(deixados).sort((a, b) => a.localeCompare(b)),
    ...Object.keys(sobra.binarios).sort((a, b) => a.localeCompare(b)),
  ];
  const ehBanco = aberto in sobra.binarios;
  const ehDeixado = aberto in deixados;
  const podeEscrever = projeto.editaveis.includes(aberto) && aberto in arquivos;
  const conteudo = ehBanco
    ? `[banco de dados SQLite — ${tamanho(sobra.binarios[aberto].length)}]\n\nÉ um arquivo binário: o editor não o mostra.\nQuem lê e grava nele é o fluxo, pelo ${linguagem.leitorDoBanco}.\n`
    : ehDeixado ? deixados[aberto] : arquivos[aberto] ?? '';
  const criaveis = projeto.criaveis.filter(n => !(n in arquivos));

  return (
    <LaboratorioEmTelaCheia trilha={vereda.code} voltarPara={`/vereda/${vereda.code}`} titulo={licao.titulo}
      programa="editor-de-codigo" tarefas={tarefas} aviso={aviso} acoes={acoes} rodape={26}>
      <style>{CSS_IDE}</style>
      <style>{CSS_DO_SERVIDOR}</style>
      <style>{CSS_DO_FLUXO}</style>
      <div className="ide" data-aba={aba}>
        <CabecalhoDaIde arquivo={aberto} projeto="fluxo" aoAvisar={setAviso} />
        <div className="sv-abas" role="tablist" aria-label="Painéis">
          {(['codigo', 'terminal'] as const).map(a => (
            <button key={a} role="tab" aria-selected={aba === a} onClick={() => setAba(a)}>
              {a === 'codigo' ? 'Código' : 'Terminal'}
            </button>
          ))}
        </div>
        <div className="ide-corpo">
          <div className="sv-pasta">
            <LateralDaIde projeto="fluxo" arquivos={nomes.map(nome => ({ nome, problemas: 0 }))}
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
              <EditorDeCodigo codigo={conteudo} rotulo={aberto} linguagem={ehBanco ? 'texto' : linguagem.realce(aberto)} somenteLeitura={!podeEscrever}
                aoMudar={texto => { if (podeEscrever) setArquivos(p => ({ ...p, [aberto]: texto })); }} />
            </div>
            <div className="sv-terminal">
              <div className="sv-barra">
                <span className="sv-rotulo">Terminal</span>
                <span className={`sv-estado ${rodando ? 'sv-ouvindo' : ''}`}>{rodando ? 'rodando…' : ''}</span>
                <label className="fx-rede">
                  <span>Rede</span>
                  <select value={rede} onChange={e => setRede(e.target.value as ModoDaRede)} aria-label="Como está a internet">
                    {REDES.map(r => <option key={r.valor} value={r.valor}>{r.rotulo}</option>)}
                  </select>
                </label>
                <button onClick={() => { void rodar(linguagem.comandoDoFluxo); }} disabled={rodando} title={`Digita: ${linguagem.comandoDoFluxo}`}>
                  <Play className="w-3.5 h-3.5" /> {linguagem.comandoDoFluxo}
                </button>
                <button onClick={() => { void rodar(linguagem.leitura.comandoDeTeste); }} disabled={rodando}
                  title={`Digita: ${linguagem.leitura.comandoDeTeste}`} className="fx-secundario">
                  <TestTube2 className="w-3.5 h-3.5" /> {linguagem.rotuloDosTestes}
                </button>
                <button onClick={() => setTela([])} className="sv-limpar" title="Limpar o terminal" aria-label="Limpar o terminal">
                  <Eraser className="w-3.5 h-3.5" />
                </button>
              </div>
              <pre className="sv-saida" ref={terminalRef} aria-live="polite" tabIndex={0}>
                {tela.length === 0 && (
                  <span className="sv-nada">{`Digite um comando embaixo — ${linguagem.comandoDoFluxo}, os testes, export, ls, cat — ou use os botões.\n`}</span>
                )}
                {tela.map((t, i) => (
                  <span key={i} className={t.tipo === 'prompt' ? 'sv-prompt' : t.tipo === 'erro' ? 'sv-erro' : undefined}>{t.texto}</span>
                ))}
              </pre>
              <label className="sv-linha">
                <span className="sv-prompt">{`~/${PASTA_DO_TERMINAL_DO_FLUXO}$`}</span>
                <input value={linha} onChange={e => setLinha(e.target.value)} onKeyDown={aoTeclarNoTerminal}
                  disabled={rodando} aria-label="Linha de comando"
                  spellCheck={false} autoCapitalize="off" autoComplete="off" />
              </label>
            </div>
          </div>
        </div>
        <StatusDaIde problemas={0} linhas={contarLinhas(conteudo)} aoAvisar={setAviso}
          linguagem={linguagem.nome(aberto)} somenteLeitura={!podeEscrever} />
      </div>
    </LaboratorioEmTelaCheia>
  );
}

const CSS_DO_FLUXO = `
.sv-barra .fx-secundario { background: #2A2F3A; color: #D7DCE6; }
.fx-rede { display: inline-flex; align-items: center; gap: 5px; font-size: 11px; color: #A8B0C2; }
.fx-rede select { background: #0F1217; color: #D7DCE6; border: 1px solid #343A46; border-radius: 4px; padding: 2px 4px; font-size: 11px; }
`;
