import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Eraser, Hammer, Package, Play, RotateCcw, Network } from 'lucide-react';
import LaboratorioEmTelaCheia from './LaboratorioEmTelaCheia';
import { CSS_IDE, CabecalhoDaIde, LateralDaIde, EditorDeCodigo, StatusDaIde } from '../labs/ide';
import { contarLinhas } from '../labs/realce';
import { CSS_DO_SERVIDOR } from '../labs/cssDoServidor';
import { interpretarJava, estadoInicial, PASTA_DO_TERMINAL, type EstadoDoJava, type ExecucaoDoJava } from '../labs/terminalDoJava';
import { LICOES_DA_CC_BE003, type ContextoDoJava } from '../labs/metasDaCcBe003';
import { tamanho } from '../labs/clienteHttp';
import { carregarSqlite as carregarSqliteDoNavegador } from '../labs/sqliteNoNavegador';
import type { PastaJava } from '../labs/javaSimulado';
import type { MotorSqlJs } from '../labs/sqliteNoNode';
import { lerRascunho, descartarRascunho } from '../lib/rascunho';
import { useRascunhoLocal } from '../hooks/useRascunhoLocal';
import { useMontado } from '../hooks/useMontado';
import type { Vereda, LicaoDeVereda } from '../curriculum/veredas';

/**
 * O laboratório da CC-BE003: o editor com a pasta e o terminal de um JDK.
 *
 * ── O que roda é o que foi compilado ─────────────────────────────────────
 * No console, `javac Main.java` deixa os `.class` na pasta — eles aparecem
 * na lateral —, e `java Main` roda esses, e não o `.java` aberto no editor.
 * Mudar o código e rodar sem compilar roda a versão de antes. É a JVM se
 * explicando sozinha, e é por isso que os dois comandos são dois botões, e
 * não um "Executar".
 *
 * ── O projeto Maven ──────────────────────────────────────────────────────
 * Nas duas lições de Maven a pasta é a de um projeto: o `pom.xml`, o
 * `src/main/java` e, depois do primeiro build, o `target`. O terminal entende
 * `mvn` e o `java -cp`, e o banco é o arquivo `clube.db` da pasta, que
 * sobrevive de uma execução para a seguinte.
 *
 * ── O que a pessoa fez ───────────────────────────────────────────────────
 * Cada comando fica registrado com as fontes de então e as que de fato
 * rodaram. As tarefas leem o código de agora — compilando e rodando por
 * baixo — e o registro, para o que só acontece fazendo.
 */

interface Guardado { arquivos: PastaJava; entrada: string }

export default function LaboratorioDeJava({ vereda, licao, userId, aoVencer, aoSair, carregarSqlite }: {
  vereda: Vereda;
  licao: Extract<LicaoDeVereda, { tipo: 'java' }>;
  userId: string;
  aoVencer: () => Promise<void> | void;
  aoSair: () => void;
  /** Quem baixa o SQLite: o WebAssembly no navegador, o do Node nas travas. */
  carregarSqlite?: () => Promise<MotorSqlJs>;
}) {
  const definicao = LICOES_DA_CC_BE003[licao.licao];
  const { modo } = definicao;
  const chave = `${vereda.code}-${licao.id}`;
  const montado = useMontado();

  const [guardado] = useState(() => {
    const g = lerRascunho<Guardado>(userId, chave)?.conteudo;
    return g && typeof g === 'object' && g.arquivos ? g : null;
  });
  const [arquivos, setArquivos] = useState<PastaJava>(() => {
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
  const [execucoes, setExecucoes] = useState<ExecucaoDoJava[]>([]);
  const [estado, setEstado] = useState<EstadoDoJava>(() => estadoInicial(definicao.arquivos));
  const [sqlite, setSqlite] = useState<MotorSqlJs | undefined>(undefined);

  const paraGuardar = useMemo<Guardado>(() => ({
    arquivos: Object.fromEntries(Object.entries(arquivos).filter(([n]) => definicao.editaveis.includes(n))),
    entrada,
  }), [arquivos, entrada, definicao.editaveis]);
  useRascunhoLocal(userId, chave, paraGuardar, !entregue);

  /* O SQLite só baixa nas lições do Maven, que são as do banco. */
  useEffect(() => {
    if (modo !== 'maven') return;
    let vivo = true;
    void (carregarSqlite ?? carregarSqliteDoNavegador)().then(m => { if (vivo) setSqlite(m); });
    return () => { vivo = false; };
  }, [modo, carregarSqlite]);

  /* ── O terminal ──────────────────────────────────────────────────────── */

  const [tela, setTela] = useState<{ texto: string; tipo: 'prompt' | 'saida' | 'erro' }[]>([]);
  const [linha, setLinha] = useState('');
  const [anteriores, setAnteriores] = useState<string[]>([]);
  const escrever = (texto: string, tipo: 'prompt' | 'saida' | 'erro' = 'saida') => {
    if (texto) setTela(t => [...t, { texto, tipo }].slice(-400));
  };

  const rodar = (texto: string) => {
    const l = texto.trim();
    escrever(`~/${PASTA_DO_TERMINAL}$ ${l}\n`, 'prompt');
    if (!l) return;
    setAnteriores(a => [...a.filter(x => x !== l), l].slice(-30));
    if (modo === 'maven' && !sqlite && /^(mvn|java)\b/.test(l)) {
      escrever('[simulador] O banco ainda está carregando. Espere um instante e rode de novo.\n', 'erro');
      return;
    }
    const r = interpretarJava(l, { modo, arquivos, estado, sqlite, entrada: entrada.split('\n') });
    if (r.limpar) { setTela([]); return; }
    for (const t of r.terminal) escrever(t.t, t.k === 'err' ? 'erro' : 'saida');
    if (r.limiteDePassos) escrever('[simulador] O programa não terminou: parou no limite de passos. Procure um laço que nunca acaba.\n', 'erro');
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

  const ctx = useMemo<ContextoDoJava>(() => ({ arquivos, execucoes, sqlite }), [arquivos, execucoes, sqlite]);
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
    setEstado(estadoInicial(definicao.arquivos));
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

  const gerados = arquivosGerados(modo, estado);
  const nomes = [...Object.keys(arquivos).sort((a, b) => a.localeCompare(b)), ...Object.keys(gerados).sort((a, b) => a.localeCompare(b))];
  const ehGerado = aberto in gerados && !(aberto in arquivos);
  const podeEscrever = definicao.editaveis.includes(aberto) && !ehGerado;
  const conteudo = ehGerado ? gerados[aberto] : arquivos[aberto] ?? '';
  const principal = modo === 'console' ? 'Main' : 'clube.App';

  return (
    <LaboratorioEmTelaCheia trilha={vereda.code} voltarPara={`/vereda/${vereda.code}`} titulo={licao.titulo}
      programa="editor-de-codigo" tarefas={tarefas} aviso={aviso} acoes={acoes} rodape={26}>
      <style>{CSS_IDE}</style>
      <style>{CSS_DO_SERVIDOR}</style>
      <style>{CSS_DO_JAVA}</style>
      <div className="ide" data-aba={aba}>
        <CabecalhoDaIde arquivo={aberto} projeto="clube" aoAvisar={setAviso} />
        <div className="sv-abas" role="tablist" aria-label="Painéis">
          {(['codigo', 'terminal'] as const).map(a => (
            <button key={a} role="tab" aria-selected={aba === a} onClick={() => setAba(a)}>
              {a === 'codigo' ? 'Código' : 'Terminal'}
            </button>
          ))}
        </div>
        <div className="ide-corpo">
          <div className="sv-pasta">
            <LateralDaIde projeto="clube" arquivos={nomes.map(nome => ({ nome, problemas: 0 }))}
              atual={aberto} aoAbrir={setAberto} aoAvisar={setAviso} />
          </div>
          <div className="sv-centro">
            <div className="sv-codigo">
              <EditorDeCodigo codigo={conteudo} rotulo={aberto} linguagem={linguagemDe(aberto, ehGerado)} somenteLeitura={!podeEscrever}
                aoMudar={texto => { if (podeEscrever) setArquivos(p => ({ ...p, [aberto]: texto })); }} />
            </div>
            <div className="sv-terminal">
              <div className="sv-barra">
                <span className="sv-rotulo">Terminal</span>
                <span className="sv-estado" />
                {modo === 'console' ? (
                  <>
                    <button onClick={() => rodar('javac Main.java')} title="Digita: javac Main.java" className="jv-compilar">
                      <Hammer className="w-3.5 h-3.5" /> javac Main.java
                    </button>
                    <button onClick={() => rodar(`java ${principal}`)} title={`Digita: java ${principal}`}>
                      <Play className="w-3.5 h-3.5" /> java {principal}
                    </button>
                  </>
                ) : (
                  <>
                    <button onClick={() => rodar('mvn compile exec:java')} title="Digita: mvn compile exec:java">
                      <Play className="w-3.5 h-3.5" /> mvn compile exec:java
                    </button>
                    <button onClick={() => rodar('mvn package')} title="Digita: mvn package" className="jv-compilar">
                      <Package className="w-3.5 h-3.5" /> mvn package
                    </button>
                    <button onClick={() => rodar('mvn dependency:tree')} title="Digita: mvn dependency:tree" className="jv-compilar">
                      <Network className="w-3.5 h-3.5" /> dependency:tree
                    </button>
                  </>
                )}
                <button onClick={() => setTela([])} className="sv-limpar" title="Limpar o terminal" aria-label="Limpar o terminal">
                  <Eraser className="w-3.5 h-3.5" />
                </button>
              </div>
              {definicao.entrada !== undefined && (
                <label className="jv-entrada">
                  <span>Entrada — o que o Scanner lê, uma linha por vez</span>
                  <textarea value={entrada} onChange={e => setEntrada(e.target.value)} rows={2} spellCheck={false}
                    aria-label="Entrada do programa" />
                </label>
              )}
              <pre className="sv-saida" ref={terminalRef} aria-live="polite" tabIndex={0}>
                {tela.length === 0 && (
                  <span className="sv-nada">{modo === 'console'
                    ? 'Digite um comando embaixo — javac Main.java, java Main, ls, cat — ou use os botões.\n'
                    : 'Digite um comando embaixo — mvn compile, mvn exec:java, mvn package, java -cp — ou use os botões.\n'}</span>
                )}
                {tela.map((t, i) => (
                  <span key={i} className={t.tipo === 'prompt' ? 'sv-prompt' : t.tipo === 'erro' ? 'sv-erro' : undefined}>{t.texto}</span>
                ))}
              </pre>
              <label className="sv-linha">
                <span className="sv-prompt">{`~/${PASTA_DO_TERMINAL}$`}</span>
                <input value={linha} onChange={e => setLinha(e.target.value)} onKeyDown={aoTeclarNoTerminal}
                  aria-label="Linha de comando" spellCheck={false} autoCapitalize="off" autoComplete="off" />
              </label>
            </div>
          </div>
        </div>
        <StatusDaIde problemas={0} linhas={contarLinhas(conteudo)} aoAvisar={setAviso}
          linguagem={aberto.endsWith('.java') ? 'Java' : aberto.endsWith('.xml') ? 'XML' : 'Texto'} somenteLeitura={!podeEscrever} />
      </div>
    </LaboratorioEmTelaCheia>
  );
}

/**
 * O que o terminal deixou na pasta: os `.class` do `javac`, o jar do Maven e
 * o banco. Abertos no editor, dizem o que são — o editor não lê bytecode.
 */
function arquivosGerados(modo: 'console' | 'maven', estado: EstadoDoJava): Record<string, string> {
  const r: Record<string, string> = {};
  if (modo === 'console' && estado.compilado) {
    for (const [nome, fonte] of Object.entries(estado.compilado)) {
      for (const c of classesDeTopo(fonte)) {
        r[`${c}.class`] = `[bytecode da JVM — ${c}.class]\n\nÉ o que o javac gerou a partir do ${nome}: instruções para a JVM,\ne não para gente. O java ${c} roda este arquivo, e não o .java.\nMudou o .java? Compile de novo, ou a JVM roda a versão de antes.\n`;
      }
    }
  }
  if (modo === 'maven') {
    if (estado.projeto.alvo?.jar) r['target/clube-1.0.jar'] = '[arquivo jar]\n\nO projeto empacotado: as classes compiladas, juntas num arquivo só.\n';
    for (const [nome, bytes] of Object.entries(estado.projeto.bancos)) {
      r[nome] = `[banco de dados SQLite — ${tamanho(bytes.length)}]\n\nÉ um arquivo binário: o editor não o mostra.\nQuem lê e grava nele é o programa, pelo JDBC.\n`;
    }
  }
  return r;
}

function classesDeTopo(fonte: string): string[] {
  const sem = fonte.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:[^"\\\n]|\\.)*"/g, ' ');
  const r: string[] = [];
  let nivel = 0;
  const re = /[{}]|\b(?:class|interface|enum|record)\s+([A-Za-z_]\w*)/g;
  for (let m = re.exec(sem); m; m = re.exec(sem)) {
    if (m[0] === '{') nivel++;
    else if (m[0] === '}') nivel--;
    else if (nivel === 0) r.push(m[1]);
  }
  return r;
}

const CSS_DO_JAVA = `
.sv-barra .jv-compilar { background: #2A2F3A; color: #D7DCE6; }
.jv-entrada { display: flex; flex-direction: column; gap: 3px; padding: 5px 10px; border-bottom: 1px solid #1F242D;
  font-size: 11px; color: #A8B0C2; }
.jv-entrada textarea { resize: vertical; min-height: 34px; background: #0F1217; color: #D7DCE6; border: 1px solid #343A46;
  border-radius: 4px; padding: 4px 6px; font-family: ui-monospace, monospace; font-size: 12px; }
`;

/* O pom.xml é XML, e o realce de HTML pinta as etiquetas dele. */
function linguagemDe(nome: string, gerado: boolean): 'java' | 'html' | 'texto' {
  if (gerado) return 'texto';
  if (nome.endsWith('.java')) return 'java';
  if (nome.endsWith('.xml')) return 'html';
  return 'texto';
}
