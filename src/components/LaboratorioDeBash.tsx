import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CheckCircle2, RotateCcw, TerminalSquare, FileCode2, Save, X, Mail, Clock } from 'lucide-react';
import LaboratorioEmTelaCheia from './LaboratorioEmTelaCheia';
import { novoTerminal, digitar } from '../labs/bashSimulado';
import { absoluto, acharSh, gravar, type Sistema } from '../labs/bashSistema';
import { passarTempo } from '../labs/bashCron';
import { formatarData } from '../labs/bashUtilitarios';
import { CASA_DO_CLUBE } from '../labs/computadorDaCcIe001';
import { LICOES_DA_CC_IE001, DIA, type ContextoDoBash, type ExecutadoNoBash } from '../labs/metasDaCcIe001';
import type { Shell } from '../labs/bashExecucao';
import type { LicaoDeVereda, Vereda } from '../curriculum/veredas';

/*
 * O terminal da CC-IE001: o bash de um Linux, com o editor ao lado e, nas
 * lições de agendar, o relógio.
 *
 * É o terminal da CC003 por fora — a tela preta, o prompt verde e azul, a
 * seta para cima no histórico, o `editar` que abre o arquivo ao lado — e o
 * bash simulado por dentro, que tem cano, redirecionamento, permissão e hora.
 * São dois componentes, e não um, porque são dois motores: o da CC003 fala
 * português e não tem cano nenhum, e um terminal que trocasse de motor
 * conforme a vereda mostraria a mesma tela respondendo duas línguas.
 *
 * ── O `nano` abre o editor ao lado ──────────────────────────────────────────
 * Todo tutorial de script manda abrir o arquivo com `nano`. Imitá-lo seria um
 * segundo editor dentro do terminal, com atalhos próprios, para ensinar o que
 * a vereda não pede; então `nano` e `editar` fazem a mesma coisa, e o editor
 * ao lado diz isso.
 *
 * ── O relógio é da plataforma ────────────────────────────────────────────────
 * Nenhum terminal tem um botão que passa a noite. Ele mora numa faixa em cima,
 * fora do terminal, como o telão da CC-ES011 mora no painel de tarefas: é a
 * plataforma deixando o tempo correr para o cron ter o que rodar. O correio,
 * esse, é do Linux — é para lá que vai a saída que ninguém redirecionou.
 */

const PROMPT_CASA = '~';
const enfeitar = (cwd: string) =>
  cwd === CASA_DO_CLUBE ? PROMPT_CASA : cwd.startsWith(`${CASA_DO_CLUBE}/`) ? `~/${cwd.slice(CASA_DO_CLUBE.length + 1)}` : cwd;

interface Linha {
  tipo: 'comando' | 'saida' | 'erro' | 'aviso';
  texto: string;
  prompt?: string;
}

const BOAS_VINDAS: Linha[] = [
  { tipo: 'aviso', texto: 'bash do computador do clube. editar <arquivo> abre o arquivo ao lado.' },
];

export type LicaoDeBash = Extract<LicaoDeVereda, { tipo: 'bash' }>;

export default function LaboratorioDeBash({ vereda, licao, aoVencer, aoSair, extra }: {
  vereda: Vereda;
  licao: LicaoDeBash;
  /** A conta de quem estuda: o terminal não grava nada, mas a página a passa a todo laboratório. */
  userId?: string;
  extra?: ReactNode;
  aoVencer: () => Promise<void> | void;
  aoSair: () => void;
}) {
  const def = LICOES_DA_CC_IE001[licao.licao];
  const shell = useRef<Shell>(novoTerminal(def.inicial(), CASA_DO_CLUBE));
  const [sis, setSis] = useState<Sistema>(() => shell.current.sis);
  const [cwd, setCwd] = useState(CASA_DO_CLUBE);
  const [linhas, setLinhas] = useState<Linha[]>(BOAS_VINDAS);
  const [entrada, setEntrada] = useState('');
  const [historico, setHistorico] = useState<string[]>([]);
  const [naHistoria, setNaHistoria] = useState(-1);
  const [executados, setExecutados] = useState<ExecutadoNoBash[]>([]);
  const [cron, setCron] = useState<ContextoDoBash['cron']>([]);
  const [editando, setEditando] = useState<{ caminho: string; texto: string } | null>(null);
  const [vendoCorreio, setVendoCorreio] = useState(false);
  const [gravando, setGravando] = useState(false);
  const [pronto, setPronto] = useState(false);
  const [jaFeitas, setJaFeitas] = useState<ReadonlySet<string>>(new Set());

  const fim = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => { fim.current?.scrollIntoView?.({ block: 'end' }); }, [linhas]);

  const metas = useMemo(() => def.metas.filter(m => licao.verificacoes.includes(m.id)), [def, licao.verificacoes]);
  const ctx: ContextoDoBash = useMemo(() => ({ sis, executados, cron }), [sis, executados, cron]);
  const estado = useMemo(() => metas.map(m => ({ meta: m, feita: m.feita(ctx) })), [metas, ctx]);

  /* O gesto feito fica feito; o disco, não — ver `gesto` em metasDaCcIe001.ts. */
  useEffect(() => {
    const novas = estado.filter(e => e.feita && e.meta.gesto && !jaFeitas.has(e.meta.id)).map(e => e.meta.id);
    if (novas.length) setJaFeitas(s => new Set([...s, ...novas]));
  }, [estado, jaFeitas]);

  const tarefas = estado.map(({ meta, feita }) => {
    const ok = feita || (meta.gesto === true && jaFeitas.has(meta.id));
    return { id: meta.id, titulo: meta.titulo, detalhe: ok ? undefined : meta.motivo?.(ctx), passos: meta.passos, feita: ok };
  });
  const tudoFeito = tarefas.length > 0 && tarefas.every(t => t.feita);

  const escrever = (novas: Linha[]) => setLinhas(atual => [...atual, ...novas]);
  const sincronizar = () => { setSis(shell.current.sis); setCwd(shell.current.cwd); };

  const enviar = (texto: string) => {
    const prompt = enfeitar(shell.current.cwd);
    setEntrada('');
    setNaHistoria(-1);
    if (texto.trim()) setHistorico(h => [...h, texto.trim()]);
    const partes = texto.trim().split(/\s+/);
    if (partes[0] === 'editar' || partes[0] === 'nano') {
      escrever([{ tipo: 'comando', texto, prompt }]);
      if (!partes[1]) { escrever([{ tipo: 'erro', texto: `${partes[0]}: falta o nome do arquivo` }]); return; }
      const caminho = absoluto(shell.current.cwd, partes[1].replace(/^~(?=\/|$)/, CASA_DO_CLUBE));
      const no = acharSh(shell.current.sis.disco, caminho);
      if (no?.tipo === 'pasta') { escrever([{ tipo: 'erro', texto: `${partes[0]}: ${partes[1]}: Is a directory` }]); return; }
      setEditando({ caminho, texto: no?.conteudo ?? '' });
      escrever([{ tipo: 'aviso', texto: `Abrindo ${partes[1]} no editor ao lado…` }]);
      return;
    }
    const antes = shell.current.cwd;
    const r = digitar(shell.current, texto);
    shell.current.sis = r.sistema;
    sincronizar();
    if (texto.trim()) setExecutados(e => [...e, { linha: texto.trim(), cwd: antes, codigo: r.codigo, saida: r.saida, erro: r.erro }]);
    if (r.saida.includes('\x00limpar')) { setLinhas([]); return; }
    escrever([{ tipo: 'comando', texto, prompt }, ...r.trechos.map(t => ({ tipo: t.fd === 1 ? 'saida' as const : 'erro' as const, texto: t.texto.replace(/\n$/, '') }))]);
  };

  const aoTeclar = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { enviar(entrada); return; }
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

  const salvarEdicao = () => {
    if (!editando) return;
    const r = gravar(shell.current.sis, editando.caminho, editando.texto);
    if (r !== 'ok') escrever([{ tipo: 'erro', texto: `${editando.caminho}: não foi possível salvar` }]);
    else escrever([{ tipo: 'aviso', texto: `${editando.caminho.split('/').pop()} salvo.` }]);
    shell.current.sis = { ...shell.current.sis };
    sincronizar();
    setEditando(null);
    campo.current?.focus();
  };

  const passar = (dias: number) => {
    const { sistema, execucoes } = passarTempo(shell.current.sis, shell.current.sis.agora + dias * DIA);
    shell.current.sis = sistema;
    sincronizar();
    setCron(c => [...c, ...execucoes]);
    const quando = formatarData(sistema.agora, '%d/%m %H:%M');
    const erros = execucoes.filter(x => x.codigo !== 0).length;
    escrever([{
      tipo: 'aviso',
      texto: execucoes.length
        ? `[o tempo passou até ${quando}: o cron rodou ${execucoes.length} vez${execucoes.length > 1 ? 'es' : ''}${erros ? `, e ${erros} terminou com erro` : ''}]`
        : `[o tempo passou até ${quando}: o cron não rodou nada]`,
    }]);
  };

  const recomecar = () => {
    shell.current = novoTerminal(def.inicial(), CASA_DO_CLUBE);
    sincronizar();
    setLinhas(BOAS_VINDAS);
    setHistorico([]);
    setExecutados([]);
    setCron([]);
    setJaFeitas(new Set());
    setEditando(null);
    setVendoCorreio(false);
  };

  const concluir = async () => {
    setGravando(true);
    await aoVencer();
    setGravando(false);
    setPronto(true);
  };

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
      <button onClick={recomecar} className="btn-secondary text-xs py-2 w-full justify-center inline-flex items-center gap-1">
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
      <style>{CSS_BASH}</style>
      <div className="bs-janela">
        <div className="bs-titulo">
          <TerminalSquare className="w-4 h-4" />
          <span>desbravador@clube: {enfeitar(cwd)}</span>
        </div>

        {def.relogio && (
          <div className="bs-relogio" aria-label="O relógio do computador">
            <Clock className="w-3.5 h-3.5" />
            <span>{formatarData(sis.agora, '%a %d/%m/%Y %H:%M')}</span>
            <button type="button" className="bs-bt" onClick={() => passar(1)}>Passar um dia</button>
            <button type="button" className="bs-bt" onClick={() => passar(7)}>Passar uma semana</button>
            <button type="button" className="bs-bt" onClick={() => setVendoCorreio(v => !v)} aria-pressed={vendoCorreio}>
              <Mail className="w-3.5 h-3.5" /> Correio ({sis.correio.length})
            </button>
          </div>
        )}

        <div className="bs-corpo">
          <div className="bs-tela" onClick={() => campo.current?.focus()}>
            {linhas.map((l, i) => (
              l.tipo === 'comando'
                ? (
                  <div key={i} className="bs-linha">
                    <span className="bs-prompt"><span className="bs-usuario">desbravador@clube</span>:<span className="bs-caminho">{l.prompt}</span>$&nbsp;</span>
                    <span>{l.texto}</span>
                  </div>
                )
                : <pre key={i} className={`bs-saida ${l.tipo}`}>{l.texto}</pre>
            ))}
            <div className="bs-linha">
              <span className="bs-prompt"><span className="bs-usuario">desbravador@clube</span>:<span className="bs-caminho">{enfeitar(cwd)}</span>$&nbsp;</span>
              <input
                ref={campo}
                className="bs-entrada"
                value={entrada}
                autoFocus
                spellCheck={false}
                autoComplete="off"
                autoCapitalize="off"
                aria-label="Linha de comando"
                onChange={e => setEntrada(e.target.value)}
                onKeyDown={aoTeclar}
              />
            </div>
            <div ref={fim} />
          </div>

          {editando && (
            <div className="bs-lado">
              <div className="bs-lado-topo">
                <FileCode2 className="w-3.5 h-3.5" />
                <span>{editando.caminho.replace(CASA_DO_CLUBE, '~')}</span>
                <button type="button" className="bs-bt" onClick={salvarEdicao}><Save className="w-3.5 h-3.5" /> Salvar</button>
                <button type="button" className="bs-bt" onClick={() => setEditando(null)} aria-label="Fechar sem salvar"><X className="w-3.5 h-3.5" /></button>
              </div>
              <textarea
                className="bs-campo"
                value={editando.texto}
                spellCheck={false}
                aria-label={`Conteúdo de ${editando.caminho}`}
                onChange={e => setEditando({ ...editando, texto: e.target.value })}
              />
              <p className="bs-pe">Salvar grava no disco e mantém a permissão que o arquivo tinha. O nano também abre aqui.</p>
            </div>
          )}

          {vendoCorreio && !editando && (
            <div className="bs-lado" aria-label="Correio do cron">
              <div className="bs-lado-topo">
                <Mail className="w-3.5 h-3.5" />
                <span>Correio de desbravador</span>
                <button type="button" className="bs-bt" onClick={() => setVendoCorreio(false)} aria-label="Fechar o correio"><X className="w-3.5 h-3.5" /></button>
              </div>
              <div className="bs-correio">
                {sis.correio.length
                  ? sis.correio.map((c, i) => <pre key={i} className="bs-mensagem">{c}</pre>)
                  : <p className="bs-pe">Nenhuma mensagem. O cron escreve aqui o que um comando agendado mostrou sem redirecionar.</p>}
              </div>
            </div>
          )}
        </div>
      </div>
    </LaboratorioEmTelaCheia>
  );
}

/* As cores do terminal são as do CC003, e por isso o desbravador reconhece a mesma tela. */
const CSS_BASH = `
.bs-janela {
  flex: 1; display: flex; flex-direction: column; min-height: 0;
  background: #1B1B1B; color: #D6D6D6;
  font-family: ui-monospace, 'Cascadia Code', 'DejaVu Sans Mono', Consolas, monospace;
  font-variant-ligatures: none;
}
.bs-titulo, .bs-relogio {
  display: flex; align-items: center; gap: 8px; padding: 6px 10px; flex: none;
  background: #2C2C2C; color: #D6D6D6; font-size: 12px;
  font-family: system-ui, 'Segoe UI', Roboto, sans-serif;
  border-bottom: 1px solid #3A3A3A; flex-wrap: wrap;
}
.bs-relogio { background: #242424; }
.bs-corpo { flex: 1; min-height: 0; display: flex; }
.bs-tela { flex: 1; min-width: 0; overflow-y: auto; padding: 10px 12px 16px; font-size: 13px; line-height: 1.5; cursor: text; }
.bs-linha { display: flex; flex-wrap: wrap; word-break: break-word; }
.bs-prompt { white-space: nowrap; }
.bs-usuario { color: #8AE234; font-weight: 600; }
.bs-caminho { color: #729FCF; font-weight: 600; }
.bs-saida { margin: 0; white-space: pre-wrap; word-break: break-word; color: #D6D6D6; font: inherit; }
.bs-saida.erro { color: #EF9A9A; }
.bs-saida.aviso { color: #A8A8A8; font-style: italic; }
.bs-entrada { flex: 1; min-width: 120px; background: transparent; border: none; outline: none; color: #FFFFFF; font: inherit; padding: 0; caret-color: #8AE234; }
.bs-bt { display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px; border-radius: 4px; background: #3A3A3A; color: #D6D6D6; font-size: 11.5px; }
.bs-bt:hover { background: #474747; }
.bs-bt:focus-visible { outline: 2px solid #729FCF; outline-offset: 1px; }
.bs-lado { width: 42%; min-width: 260px; flex: none; display: flex; flex-direction: column; border-left: 1px solid #3A3A3A; background: #232323; }
.bs-lado-topo { display: flex; align-items: center; gap: 8px; padding: 6px 10px; flex: none; background: #2C2C2C; border-bottom: 1px solid #3A3A3A; font-size: 12px; font-family: system-ui, 'Segoe UI', Roboto, sans-serif; }
.bs-lado-topo .bs-bt:first-of-type { margin-left: auto; }
.bs-campo { flex: 1; min-height: 0; resize: none; background: #1B1B1B; color: #D6D6D6; border: none; outline: none; padding: 10px 12px; font-family: inherit; font-size: 13px; line-height: 1.5; tab-size: 2; }
.bs-pe { flex: none; margin: 0; padding: 5px 10px; font-size: 11px; color: #9A9A9A; background: #2C2C2C; border-top: 1px solid #3A3A3A; font-family: system-ui, 'Segoe UI', Roboto, sans-serif; }
.bs-correio { flex: 1; min-height: 0; overflow-y: auto; padding: 8px 10px; display: flex; flex-direction: column; gap: 8px; }
.bs-mensagem { margin: 0; padding: 8px; background: #1B1B1B; border: 1px solid #3A3A3A; border-radius: 4px; white-space: pre-wrap; word-break: break-word; font: inherit; font-size: 12px; }
@media (max-width: 860px) {
  .bs-corpo { flex-direction: column; }
  .bs-lado { width: 100%; min-width: 0; height: 45%; border-left: 0; border-top: 1px solid #3A3A3A; }
}
`;
