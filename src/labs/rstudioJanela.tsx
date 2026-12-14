import { useEffect, useMemo, useRef, useState } from 'react';
import { csvDaTabela, nomeDeArquivoDeDados } from './rstudio';
import { ChevronLeft, ChevronRight, FileText, Table2, Trash2, Upload } from 'lucide-react';
import type { ItemDoAmbiente, LinhaDoConsole, TabelaVista } from './nucleoDoR';

/**
 * A janela do RStudio: os quatro painéis, sem estado do exercício.
 *
 * ── O arranjo é o do RStudio ─────────────────────────────────────────────
 * O script em cima à esquerda, o console embaixo dele, o Environment em cima
 * à direita e Files e Plots embaixo. É o arranjo que o desbravador vai abrir no
 * computador do clube, e é por isso que os nomes dos painéis ficam em inglês:
 * o RStudio não tem tradução para o português, e "Ambiente" na tela daqui
 * mandaria procurar uma aba que lá não existe. O que é da plataforma — o aviso,
 * a Nova tabela, as tarefas — fala português.
 *
 * ── O que é peça e o que é exercício ─────────────────────────────────────
 * Estas peças só desenham: quem guarda o console, os gráficos e os arquivos é
 * o laboratório. O console aqui recebe as linhas e devolve o que se digitou;
 * quem manda ao R é quem o montou.
 */

export const CSS_DO_RSTUDIO = `
.rs { display: flex; flex-direction: column; height: 100%; background: #E1E2E5; color: #1F1F1F;
  font-family: 'Segoe UI', system-ui, -apple-system, Roboto, sans-serif; font-size: 13px; }
.rs h1, .rs h2, .rs h3, .rs h4 { color: #1F1F1F; }
.rs-menu { display: flex; gap: 1px; padding: 2px 6px; background: #F4F4F4; border-bottom: 1px solid #C9CBCF; flex-wrap: wrap; }
.rs-menu > div { position: relative; }
.rs-menu button { background: none; border: 0; padding: 3px 8px; color: #1F1F1F; font-size: 12.5px; border-radius: 2px; cursor: pointer; }
.rs-menu button:hover, .rs-menu button[aria-expanded='true'] { background: #D9E3EF; }
.rs-menu-lista { position: absolute; top: 100%; left: 0; z-index: 701; min-width: 280px; background: #FFFFFF;
  border: 1px solid #A9ACB2; box-shadow: 0 4px 12px rgba(0,0,0,.22); padding: 4px 0; }
.rs-menu-lista button { display: flex; width: 100%; justify-content: space-between; gap: 24px; padding: 5px 14px; text-align: left; }
.rs-menu-lista kbd { color: #5C5C5C; font: inherit; }
.rs-veu { position: fixed; inset: 0; z-index: 700; }
.rs-grade { flex: 1; min-height: 0; display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr;
  gap: 6px; padding: 6px; }
.rs-painel { display: flex; flex-direction: column; min-width: 0; min-height: 0; background: #FFFFFF;
  border: 1px solid #C9CBCF; border-radius: 3px; overflow: hidden; }
.rs-abas { flex: none; display: flex; align-items: stretch; background: #EEF0F3; border-bottom: 1px solid #C9CBCF;
  overflow-x: auto; }
.rs-aba { display: inline-flex; align-items: center; gap: 5px; padding: 5px 12px; border: 0; border-right: 1px solid #D7D9DD;
  background: none; color: #3F4245; font-size: 12px; cursor: pointer; white-space: nowrap; }
.rs-aba[aria-selected='true'] { background: #FFFFFF; color: #1F1F1F; font-weight: 600; box-shadow: inset 0 2px 0 #4A86C8; }
.rs-aba-fechar { margin-left: 4px; color: #5C5C5C; border-radius: 2px; padding: 0 3px; }
.rs-aba-fechar:hover { background: #D9E3EF; }
.rs-barra { flex: none; display: flex; align-items: center; gap: 4px; padding: 3px 6px; border-bottom: 1px solid #E3E5E8;
  background: #FAFAFB; min-height: 30px; flex-wrap: wrap; }
.rs-barra button { display: inline-flex; align-items: center; gap: 4px; height: 24px; padding: 0 8px; border: 1px solid transparent;
  border-radius: 3px; background: none; color: #1F1F1F; font-size: 12px; cursor: pointer; }
.rs-barra button:hover { background: #E6EDF6; border-color: #C3D3E6; }
.rs-barra button:disabled { color: #8A8D91; cursor: default; background: none; border-color: transparent; }
.rs-barra-direita { margin-left: auto; display: inline-flex; gap: 4px; align-items: center; color: #4B4E52; font-size: 12px; }
.rs-editor { flex: 1; min-height: 0; display: flex; }
.rs-editor > * { flex: 1; min-width: 0; }
/* O pé do console fica livre: a cápsula de volta da plataforma pousa no canto
   de baixo, e sem esta folga ela cobriria a linha em que se digita. */
.rs-console { flex: 1; min-height: 0; overflow: auto; padding: 6px 8px 64px; background: #FFFFFF;
  font-family: 'Cascadia Mono', Consolas, 'Courier New', monospace; font-variant-ligatures: none;
  font-size: 12.5px; line-height: 18px; cursor: text; }
.rs-linha { white-space: pre-wrap; overflow-wrap: anywhere; margin: 0; }
.rs-linha[data-tipo='entrada'] { color: #0A3FB0; }
.rs-linha[data-tipo='saida'] { color: #1F1F1F; }
.rs-linha[data-tipo='erro'] { color: #B00020; }
.rs-prompt-linha { display: flex; align-items: flex-start; }
.rs-prompt { color: #0A3FB0; white-space: pre; }
.rs-entrada { flex: 1; min-width: 0; border: 0; outline: none; padding: 0; margin: 0; resize: none; background: transparent;
  color: #0A3FB0; font: inherit; line-height: 18px; }
.rs-ocupado { color: #4B4E52; font-style: italic; }
.rs-lista { flex: 1; min-height: 0; overflow: auto; }
.rs-grupo { padding: 4px 8px; background: #F1F3F6; color: #3F4245; font-size: 11.5px; font-weight: 600; border-bottom: 1px solid #E3E5E8; }
.rs-item { display: grid; grid-template-columns: minmax(80px, 34%) 1fr auto; gap: 8px; align-items: center;
  padding: 3px 8px; border-bottom: 1px solid #F0F1F3; font-size: 12px; }
.rs-item-nome { font-family: 'Cascadia Mono', Consolas, monospace; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rs-item-resumo { color: #4B4E52; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rs-item button { border: 0; background: none; color: #2C5F9E; cursor: pointer; padding: 1px 3px; border-radius: 2px; }
.rs-item button:hover { background: #E6EDF6; }
.rs-vazio { padding: 14px; color: #4B4E52; font-size: 12px; }
.rs-arquivo { display: grid; grid-template-columns: 1fr auto; gap: 8px; padding: 3px 8px; border-bottom: 1px solid #F0F1F3;
  font-size: 12px; }
.rs-arquivo button { border: 0; background: none; color: #2C5F9E; text-align: left; cursor: pointer; padding: 0;
  display: inline-flex; gap: 5px; align-items: center; }
.rs-arquivo button:hover { text-decoration: underline; }
.rs-arquivo span:last-child { color: #4B4E52; font-variant-numeric: tabular-nums; }
.rs-grafico { flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; background: #FFFFFF; padding: 4px; }
.rs-grafico img { max-width: 100%; max-height: 100%; object-fit: contain; }
.rs-tabela { flex: 1; min-height: 0; overflow: auto; }
.rs-tabela table { border-collapse: collapse; font-size: 12px; font-variant-numeric: tabular-nums; }
.rs-tabela th, .rs-tabela td { border: 1px solid #E3E5E8; padding: 2px 8px; white-space: nowrap; text-align: left; }
.rs-tabela th { position: sticky; top: 0; background: #F1F3F6; color: #1F1F1F; }
.rs-tabela td.rs-num { text-align: right; }
.rs-tabela td.rs-linha-n { color: #4B4E52; background: #FAFAFB; }
.rs-rodape-tabela { flex: none; padding: 3px 8px; border-top: 1px solid #E3E5E8; color: #4B4E52; font-size: 11.5px; }
.rs-texto-arquivo { flex: 1; min-height: 0; overflow: auto; margin: 0; padding: 8px; font-family: 'Cascadia Mono', Consolas, monospace;
  font-variant-ligatures: none; font-size: 12px; white-space: pre; color: #1F1F1F; }
.rs-dialogo-fundo { position: fixed; inset: 0; z-index: 702; background: rgba(0,0,0,.35); display: flex; align-items: center;
  justify-content: center; padding: 16px; }
.rs-dialogo { background: #FFFFFF; color: #1F1F1F; border-radius: 4px; box-shadow: 0 10px 30px rgba(0,0,0,.3);
  width: min(720px, 100%); max-height: 100%; display: flex; flex-direction: column; }
.rs-dialogo h2 { margin: 0; padding: 10px 14px; font-size: 14px; border-bottom: 1px solid #E3E5E8; }
.rs-dialogo-corpo { padding: 10px 14px; overflow: auto; display: flex; flex-direction: column; gap: 8px; }
.rs-dialogo-corpo label { display: flex; flex-direction: column; gap: 3px; font-size: 12px; }
.rs-dialogo-corpo input { border: 1px solid #A9ACB2; border-radius: 3px; padding: 4px 6px; font: inherit; color: #1F1F1F; background: #FFFFFF; }
.rs-dialogo-corpo p { margin: 0; font-size: 12px; color: #3F4245; }
.rs-grade-dados { overflow: auto; }
.rs-grade-dados table { border-collapse: collapse; }
.rs-grade-dados td { border: 1px solid #C9CBCF; padding: 0; }
.rs-grade-dados input { width: 110px; border: 0; padding: 4px 6px; font-size: 12px; color: #1F1F1F; background: #FFFFFF; }
.rs-grade-dados thead input { font-weight: 600; background: #F1F3F6; }
.rs-dialogo-pe { display: flex; gap: 8px; justify-content: flex-end; padding: 10px 14px; border-top: 1px solid #E3E5E8; flex-wrap: wrap; }
.rs-dialogo-pe button { height: 28px; padding: 0 14px; border-radius: 3px; border: 1px solid #A9ACB2; background: #FFFFFF;
  color: #1F1F1F; font-size: 12.5px; cursor: pointer; }
.rs-dialogo-pe button.rs-principal { background: #2C5F9E; border-color: #2C5F9E; color: #FFFFFF; }
.rs-erro-dialogo { color: #B00020; }
@media (max-width: 900px) {
  .rs-grade { display: flex; flex-direction: column; overflow: auto; }
  .rs-painel { flex: none; height: 340px; }
  /* Empilhados, o console vem logo depois do script, e o Environment por
     último: no RStudio os dois ficam lado a lado, e a ordem da grade
     poria o Environment entre o código e a resposta dele. */
  .rs-grade > .rs-painel:nth-child(2) { order: 4; }
}
`;

export interface AbaDoRstudio {
  id: string;
  rotulo: string;
  icone?: 'script' | 'tabela';
  fechar?: () => void;
}

export function AbasDoPainel({ abas, ativa, aoEscolher, rotulo }: {
  abas: AbaDoRstudio[]; ativa: string; aoEscolher: (id: string) => void; rotulo: string;
}) {
  return (
    <div className="rs-abas" role="tablist" aria-label={rotulo}>
      {abas.map(a => (
        <button key={a.id} role="tab" className="rs-aba" aria-selected={a.id === ativa} onClick={() => aoEscolher(a.id)}>
          {a.icone === 'tabela' ? <Table2 className="w-3.5 h-3.5" /> : a.icone === 'script' ? <FileText className="w-3.5 h-3.5" /> : null}
          {a.rotulo}
          {a.fechar && (
            <span role="button" tabIndex={0} aria-label={`Fechar ${a.rotulo}`} className="rs-aba-fechar"
              onClick={e => { e.stopPropagation(); a.fechar?.(); }}
              onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); a.fechar?.(); } }}>
              ×
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

/**
 * O console: o que o R escreveu e a linha em que se digita. As setas para
 * cima e para baixo andam pelo que já foi mandado, e Ctrl+L limpa a tela —
 * limpar a tela não apaga variável nenhuma, como no RStudio.
 */
export function ConsoleDoR({ linhas, prompt, ocupado, historico, aoMandar, aoLimpar }: {
  linhas: LinhaDoConsole[];
  prompt: string;
  ocupado: boolean;
  historico: string[];
  aoMandar: (texto: string) => void;
  aoLimpar: () => void;
}) {
  const [texto, setTexto] = useState('');
  const [passo, setPasso] = useState(-1);
  const caixa = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = caixa.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [linhas.length, ocupado]);

  const aoTeclar = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (ocupado) return;
      aoMandar(texto);
      setTexto('');
      setPasso(-1);
      return;
    }
    if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); aoLimpar(); return; }
    if (e.key === 'ArrowUp' && !texto.includes('\n')) {
      e.preventDefault();
      const p = Math.min(historico.length - 1, passo + 1);
      if (p >= 0) { setPasso(p); setTexto(historico[historico.length - 1 - p]); }
      return;
    }
    if (e.key === 'ArrowDown' && !texto.includes('\n')) {
      e.preventDefault();
      const p = passo - 1;
      setPasso(Math.max(-1, p));
      setTexto(p >= 0 ? historico[historico.length - 1 - p] : '');
    }
  };

  return (
    <div className="rs-console" ref={caixa} onClick={() => { if (!window.getSelection()?.toString()) campo.current?.focus(); }}>
      {linhas.map((l, i) => (
        <pre key={i} className="rs-linha" data-tipo={l.tipo}>{(l.prompt ?? '') + l.texto}</pre>
      ))}
      {ocupado ? (
        <p className="rs-ocupado" aria-live="polite">O R está trabalhando…</p>
      ) : (
        <div className="rs-prompt-linha">
          <span className="rs-prompt">{prompt}</span>
          <textarea ref={campo} className="rs-entrada" rows={Math.max(1, texto.split('\n').length)} value={texto}
            aria-label="Console do R" spellCheck={false} autoComplete="off"
            onChange={e => setTexto(e.target.value)} onKeyDown={aoTeclar} />
        </div>
      )}
    </div>
  );
}

const CLASSES = { dados: 'Data', valor: 'Values', funcao: 'Functions' } as const;

/** O painel Environment: os objetos do ambiente global, agrupados como no RStudio. */
export function PainelDoAmbiente({ itens, aoVer }: { itens: ItemDoAmbiente[]; aoVer: (nome: string) => void }) {
  if (!itens.length) return <p className="rs-vazio">Environment is empty</p>;
  return (
    <div className="rs-lista" role="list" aria-label="Objetos do ambiente global">
      {(Object.keys(CLASSES) as (keyof typeof CLASSES)[]).map(tipo => {
        const doTipo = itens.filter(i => i.tipo === tipo);
        if (!doTipo.length) return null;
        return (
          <div key={tipo}>
            <div className="rs-grupo">{CLASSES[tipo]}</div>
            {doTipo.map(i => (
              <div key={i.nome} className="rs-item" role="listitem">
                <span className="rs-item-nome" title={i.nome}>{i.nome}</span>
                <span className="rs-item-resumo" title={i.resumo}>{i.resumo}</span>
                {tipo === 'dados'
                  ? <button aria-label={`Ver ${i.nome} como tabela`} title="View" onClick={() => aoVer(i.nome)}><Table2 className="w-3.5 h-3.5" /></button>
                  : <span />}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

export interface GraficoNaTela {
  url: string;
  titulo: string;
}

/** O painel Plots: um gráfico por vez, com as setas para o histórico. */
export function PainelDeGraficos({ graficos, atual, aoMudar, aoLimpar }: {
  graficos: GraficoNaTela[]; atual: number; aoMudar: (i: number) => void; aoLimpar: () => void;
}) {
  const g = graficos[atual];
  return (
    <>
      <div className="rs-barra" role="toolbar" aria-label="Plots">
        <button aria-label="Gráfico anterior" disabled={atual <= 0} onClick={() => aoMudar(atual - 1)}><ChevronLeft className="w-4 h-4" /></button>
        <button aria-label="Próximo gráfico" disabled={atual >= graficos.length - 1} onClick={() => aoMudar(atual + 1)}><ChevronRight className="w-4 h-4" /></button>
        <button aria-label="Apagar todos os gráficos" disabled={!graficos.length} onClick={aoLimpar}><Trash2 className="w-4 h-4" /></button>
        <span className="rs-barra-direita">{graficos.length ? `${atual + 1} / ${graficos.length}` : ''}</span>
      </div>
      <div className="rs-grafico">
        {g ? <img src={g.url} alt={g.titulo} /> : <p className="rs-vazio">Os gráficos aparecem aqui.</p>}
      </div>
    </>
  );
}

/** O painel Files: a pasta do projeto, com o Upload e a Nova tabela. */
export function PainelDeArquivos({ arquivos, aoAbrir, aoEnviar, aoNovaTabela }: {
  arquivos: { nome: string; bytes: number }[];
  aoAbrir: (nome: string) => void;
  aoEnviar: (arquivo: File) => void;
  aoNovaTabela: () => void;
}) {
  const seletor = useRef<HTMLInputElement>(null);
  return (
    <>
      <div className="rs-barra" role="toolbar" aria-label="Files">
        <button onClick={() => seletor.current?.click()}><Upload className="w-3.5 h-3.5" /> Upload</button>
        <button onClick={aoNovaTabela}><Table2 className="w-3.5 h-3.5" /> Nova tabela</button>
        <input ref={seletor} type="file" accept=".csv,text/csv" hidden aria-label="Escolher um arquivo CSV"
          onChange={e => { const f = e.target.files?.[0]; if (f) aoEnviar(f); e.target.value = ''; }} />
      </div>
      <div className="rs-lista" role="list" aria-label="Arquivos do projeto">
        {arquivos.map(a => (
          <div key={a.nome} className="rs-arquivo" role="listitem">
            <button onClick={() => aoAbrir(a.nome)}><FileText className="w-3.5 h-3.5" />{a.nome}</button>
            <span>{tamanho(a.bytes)}</span>
          </div>
        ))}
      </div>
    </>
  );
}

/** O que o View() mostra: a tabela, com a contagem embaixo, como o visualizador do RStudio. */
export function VisualizadorDeDados({ tabela }: { tabela: TabelaVista }) {
  const linhas = tabela.dados[0]?.length ?? 0;
  const numericas = useMemo(() => tabela.dados.map(c => c.every(v => v === 'NA' || /^-?\d/.test(v))), [tabela]);
  return (
    <>
      <div className="rs-tabela">
        <table aria-label={`Tabela ${tabela.nome}`}>
          <thead><tr><th scope="col" />{tabela.colunas.map(c => <th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>
            {Array.from({ length: linhas }, (_, i) => (
              <tr key={i}>
                <td className="rs-linha-n">{i + 1}</td>
                {tabela.dados.map((c, j) => <td key={j} className={numericas[j] ? 'rs-num' : undefined}>{c[i]}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="rs-rodape-tabela">
        {`Showing ${linhas === 0 ? 0 : 1} to ${linhas} of ${tabela.linhas} entries, ${tabela.colunas.length} total columns`}
      </p>
    </>
  );
}

function tamanho(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Marca que o editor desta janela é claro: ver `temaClaroDoEditor.test.ts`. */
export const CLASSE_DO_EDITOR = 'rs-editor ide-claro';

/**
 * A Nova tabela: digitar os próprios dados quando não há um CSV para enviar.
 *
 * Não é do RStudio — lá se digitaria num editor de planilha e se exportaria —,
 * e por isso fala português. Ela grava um CSV na pasta dados/, e a partir daí
 * é um arquivo como o enviado: quem o lê é o `read.csv()` que a pessoa
 * escreve no script.
 */
export function DialogoNovaTabela({ existentes, aoGravar, aoFechar }: {
  existentes: string[];
  aoGravar: (nome: string, csv: string) => void;
  aoFechar: () => void;
}) {
  const [nome, setNome] = useState('meus_dados');
  const [cabecalho, setCabecalho] = useState(['coluna1', 'coluna2']);
  const [linhas, setLinhas] = useState<string[][]>(() => Array.from({ length: 10 }, () => ['', '']));
  const arquivo = nomeDeArquivoDeDados(nome);
  const repetido = existentes.includes(arquivo);
  const virgula = linhas.some(l => l.some(v => /^-?\d+,\d+$/.test(v.trim())));

  const mudar = (i: number, j: number, v: string) =>
    setLinhas(ls => ls.map((l, a) => (a === i ? l.map((x, b) => (b === j ? v : x)) : l)));

  return (
    <div className="rs-dialogo-fundo" role="presentation" onKeyDown={e => { if (e.key === 'Escape') aoFechar(); }}>
      <div className="rs-dialogo" role="dialog" aria-modal="true" aria-labelledby="rs-nova-tabela">
        <h2 id="rs-nova-tabela">Nova tabela</h2>
        <div className="rs-dialogo-corpo">
          <label>
            Nome do arquivo
            <input value={nome} onChange={e => setNome(e.target.value)} aria-describedby="rs-nome-final" />
          </label>
          <p id="rs-nome-final">Vai ser gravado como dados/{arquivo}</p>
          <p>A primeira linha é o nome de cada coluna. Número com casa decimal se escreve com ponto: 1.5, e não 1,5.</p>
          {virgula && <p className="rs-erro-dialogo" role="status">Há número escrito com vírgula: o R vai ler essa coluna como texto.</p>}
          {repetido && <p className="rs-erro-dialogo" role="status">Já existe um arquivo com esse nome na pasta.</p>}
          <div className="rs-grade-dados">
            <table>
              <thead>
                <tr>{cabecalho.map((c, j) => (
                  <td key={j}><input aria-label={`Nome da coluna ${j + 1}`} value={c}
                    onChange={e => setCabecalho(cs => cs.map((x, b) => (b === j ? e.target.value : x)))} /></td>
                ))}</tr>
              </thead>
              <tbody>
                {linhas.map((l, i) => (
                  <tr key={i}>{l.map((v, j) => (
                    <td key={j}><input aria-label={`Linha ${i + 1}, ${cabecalho[j] || `coluna ${j + 1}`}`} value={v}
                      onChange={e => mudar(i, j, e.target.value)} /></td>
                  ))}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="rs-dialogo-pe">
          <button onClick={() => setLinhas(ls => [...ls, cabecalho.map(() => '')])}>Mais uma linha</button>
          <button onClick={() => { setCabecalho(cs => [...cs, `coluna${cs.length + 1}`]); setLinhas(ls => ls.map(l => [...l, ''])); }}>
            Mais uma coluna
          </button>
          <button onClick={aoFechar}>Cancelar</button>
          <button className="rs-principal" disabled={repetido} onClick={() => aoGravar(arquivo, csvDaTabela(cabecalho, linhas))}>
            Gravar
          </button>
        </div>
      </div>
    </div>
  );
}
