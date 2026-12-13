import type { ReactNode } from 'react';
import { descricaoDaFigura } from './cadernoDeAnalise';
import type { SaidaDaCelula, TabelaDoCaderno } from './nucleoDoCaderno';

/**
 * As peças da janela do caderno: a célula, o que ela mostra, e o Markdown.
 *
 * É o arranjo do JupyterLab, que é o que o desbravador vai encontrar — o
 * Colab e o VS Code desenham o mesmo caderno com outra cor. O prompt
 * `In [n]:` na margem, a barra azul na célula escolhida, a tabela do pandas
 * com as linhas listradas e o número à direita, e o erro em fundo rosado.
 *
 * Nada aqui guarda estado: quem sabe qual célula está escolhida e o que cada
 * uma mostrou é o laboratório.
 */

/* ────────────────────────────────────────────────────────────────────────
   O Markdown das células de texto
   ──────────────────────────────────────────────────────────────────────── */

/**
 * O pedaço do Markdown que um relatório usa: títulos, parágrafos, listas,
 * negrito, itálico, código no meio da frase e bloco de código.
 *
 * Desenhado como elementos do React, e nunca como HTML: o texto é de quem
 * escreve, e um `<img onerror>` escrito numa célula de texto não pode virar
 * marcação na página da plataforma. O Jupyter aceita HTML no Markdown; aqui o
 * HTML aparece como texto, que é o que ele é para o relatório.
 */
export function MarkdownDoCaderno({ fonte }: { fonte: string }) {
  const blocos: ReactNode[] = [];
  const linhas = fonte.replace(/\r\n/g, '\n').split('\n');
  let i = 0;
  let k = 0;
  while (i < linhas.length) {
    const l = linhas[i];
    if (/^```/.test(l)) {
      const corpo: string[] = [];
      i++;
      while (i < linhas.length && !/^```/.test(linhas[i])) corpo.push(linhas[i++]);
      i++;
      blocos.push(<pre key={k++} className="jp-md-codigo">{corpo.join('\n')}</pre>);
      continue;
    }
    const titulo = /^(#{1,6})\s+(.*)$/.exec(l);
    if (titulo) {
      const nivel = Math.min(titulo[1].length, 4);
      const Tag = (`h${nivel}`) as 'h1' | 'h2' | 'h3' | 'h4';
      blocos.push(<Tag key={k++}>{emLinha(titulo[2])}</Tag>);
      i++;
      continue;
    }
    if (/^\s*([-*])\s+/.test(l) || /^\s*\d+[.)]\s+/.test(l)) {
      const numerada = /^\s*\d+[.)]\s+/.test(l);
      const itens: string[] = [];
      while (i < linhas.length && (numerada ? /^\s*\d+[.)]\s+/ : /^\s*[-*]\s+/).test(linhas[i])) {
        itens.push(linhas[i].replace(numerada ? /^\s*\d+[.)]\s+/ : /^\s*[-*]\s+/, ''));
        i++;
      }
      const Lista = numerada ? 'ol' : 'ul';
      blocos.push(<Lista key={k++}>{itens.map((t, j) => <li key={j}>{emLinha(t)}</li>)}</Lista>);
      continue;
    }
    if (l.trim() === '') { i++; continue; }
    const paragrafo: string[] = [];
    while (i < linhas.length && linhas[i].trim() !== '' && !/^(#{1,6}\s|```|\s*[-*]\s+|\s*\d+[.)]\s+)/.test(linhas[i])) {
      paragrafo.push(linhas[i++]);
    }
    blocos.push(<p key={k++}>{emLinha(paragrafo.join(' '))}</p>);
  }
  return <div className="jp-md">{blocos}</div>;
}

/** Negrito, itálico e código, dentro de uma linha. */
function emLinha(t: string): ReactNode[] {
  const partes: ReactNode[] = [];
  const re = /`([^`]+)`|\*\*([^*]+)\*\*|\*([^*]+)\*|_([^_]+)_/g;
  let ultimo = 0;
  let k = 0;
  for (let m = re.exec(t); m; m = re.exec(t)) {
    if (m.index > ultimo) partes.push(t.slice(ultimo, m.index));
    if (m[1] !== undefined) partes.push(<code key={k++}>{m[1]}</code>);
    else if (m[2] !== undefined) partes.push(<strong key={k++}>{m[2]}</strong>);
    else partes.push(<em key={k++}>{m[3] ?? m[4]}</em>);
    ultimo = m.index + m[0].length;
  }
  if (ultimo < t.length) partes.push(t.slice(ultimo));
  return partes;
}

/* ────────────────────────────────────────────────────────────────────────
   O que a célula de código mostra
   ──────────────────────────────────────────────────────────────────────── */

/* Número à direita, como o pandas alinha no Jupyter. */
const pareceNumero = (t: string) => /^-?[\d.,]+(e[+-]?\d+)?$|^NaN$|^<NA>$/.test(t);

export function TabelaDoPandas({ tabela }: { tabela: TabelaDoCaderno }) {
  const rotulo = `Tabela de ${tabela.forma[0]} linhas e ${tabela.forma[1]} colunas`
    + (tabela.nomes.length ? `: ${tabela.nomes.join(', ')}` : '');
  return (
    <div className="jp-tabela-caixa">
      <table className="jp-tabela" aria-label={rotulo}>
        <thead>
          {tabela.cabecalho.map((linha, i) => (
            <tr key={i}>
              {linha.map((c, j) => (
                <th key={j} colSpan={c.colunas} rowSpan={c.linhas}>{c.texto}</th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {tabela.corpo.map((linha, i) => (
            <tr key={i}>
              {linha.indice.map((c, j) => <th key={`i${j}`} rowSpan={c.linhas}>{c.texto}</th>)}
              {linha.valores.map((c, j) => (
                <td key={j} className={pareceNumero(c.texto) ? 'jp-num' : undefined}>{c.texto}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {tabela.dimensoes && <p className="jp-dimensoes">{tabela.dimensoes}</p>}
    </div>
  );
}

export function SaidaDaCelulaDeCodigo({ saida, n }: { saida: SaidaDaCelula; n: number | null }) {
  const prompt = (resultado: boolean) => (
    <div className="jp-prompt jp-prompt-saida">{resultado && n !== null ? `Out[${n}]:` : ''}</div>
  );
  switch (saida.tipo) {
    case 'fluxo':
      return (
        <div className="jp-saida">
          {prompt(false)}
          <pre className={saida.fluxo === 'erro' ? 'jp-stderr' : 'jp-stdout'}>{saida.texto}</pre>
        </div>
      );
    case 'texto':
      return (
        <div className="jp-saida">
          {prompt(saida.resultado)}
          <pre className="jp-stdout">{saida.texto}</pre>
        </div>
      );
    case 'tabela':
      return (
        <div className="jp-saida">
          {prompt(saida.resultado)}
          <TabelaDoPandas tabela={saida.tabela} />
        </div>
      );
    case 'imagem':
      return (
        <div className="jp-saida">
          {prompt(false)}
          <img className="jp-figura" src={`data:image/png;base64,${saida.png}`} alt={descricaoDaFigura(saida.titulo, saida.eixos)} />
        </div>
      );
    case 'erro':
      return (
        <div className="jp-saida">
          {prompt(false)}
          <pre className="jp-erro" role="alert">{saida.traceback}</pre>
        </div>
      );
  }
}

/* ────────────────────────────────────────────────────────────────────────
   A folha
   ──────────────────────────────────────────────────────────────────────── */

export const CSS_DO_JUPYTER = `
.jp { display: flex; flex-direction: column; height: 100%; background: #FFFFFF; color: #212121;
  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; font-size: 13px; }
.jp h1, .jp h2, .jp h3, .jp h4 { color: #212121; }
.jp-menu { display: flex; gap: 2px; padding: 2px 8px; border-bottom: 1px solid #E0E0E0; background: #FFFFFF; }
.jp-menu button { background: none; border: 0; padding: 4px 8px; color: #212121; font-size: 13px; border-radius: 2px; cursor: pointer; }
.jp-menu button:hover, .jp-menu button[aria-expanded='true'] { background: #E8E8E8; }
.jp-menu-lista { position: absolute; z-index: 700; min-width: 260px; background: #FFFFFF; border: 1px solid #BDBDBD;
  box-shadow: 0 4px 10px rgba(0,0,0,.2); padding: 4px 0; }
.jp-menu-lista button { display: flex; width: 100%; justify-content: space-between; gap: 24px; padding: 5px 14px; }
.jp-menu-lista kbd { color: #757575; font: inherit; }
.jp-corpo { flex: 1; display: flex; min-height: 0; }
.jp-lateral { width: 220px; border-right: 1px solid #E0E0E0; background: #FAFAFA; overflow: auto; padding: 6px 0; }
.jp-lateral h2 { font-size: 11px; text-transform: uppercase; letter-spacing: .06em; color: #616161; padding: 4px 12px; margin: 0; }
.jp-arquivo { display: flex; justify-content: space-between; gap: 8px; padding: 3px 12px; color: #212121; }
.jp-arquivo span:last-child { color: #757575; font-variant-numeric: tabular-nums; }
.jp-principal { flex: 1; display: flex; flex-direction: column; min-width: 0; }
.jp-abas { display: flex; background: #EEEEEE; border-bottom: 1px solid #E0E0E0; }
.jp-aba { padding: 6px 14px; background: #FFFFFF; border-top: 2px solid #1976D2; font-size: 12px; }
.jp-ferramentas { display: flex; align-items: center; gap: 2px; padding: 3px 8px; border-bottom: 1px solid #E0E0E0; }
.jp-ferramentas button { display: inline-flex; align-items: center; justify-content: center; min-width: 28px; height: 26px;
  background: none; border: 0; border-radius: 2px; color: #424242; cursor: pointer; }
.jp-ferramentas button:hover { background: #E8E8E8; }
.jp-ferramentas button:disabled { color: #BDBDBD; cursor: default; background: none; }
.jp-ferramentas select { margin-left: 6px; height: 24px; border: 1px solid #BDBDBD; border-radius: 2px; background: #FFFFFF;
  color: #212121; font-size: 12px; }
.jp-nucleo { margin-left: auto; display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: #424242; }
.jp-nucleo-luz { width: 11px; height: 11px; border-radius: 50%; border: 2px solid #616161; }
.jp-nucleo-luz[data-estado='ocupado'] { background: #616161; }
.jp-nucleo-luz[data-estado='iniciando'] { border-style: dashed; }
.jp-folha { flex: 1; overflow: auto; padding: 12px 8px 120px; }
.jp-celula { position: relative; display: block; margin: 2px 0; padding: 4px 4px 4px 0; border-left: 4px solid transparent;
  outline: none; }
.jp-celula[data-escolhida='true'] { border-left-color: #1976D2; background: #F5F9FE; }
.jp-celula[data-escolhida='true'][data-modo='edicao'] { border-left-color: #43A047; background: #FFFFFF; }
.jp-linha { display: flex; gap: 6px; }
.jp-prompt { flex: 0 0 72px; text-align: right; font-family: ui-monospace, 'Cascadia Code', Consolas, monospace;
  font-variant-ligatures: none; font-size: 12px; color: #303F9F; padding-top: 6px; }
.jp-prompt-saida { color: #D84315; }
.jp-entrada { flex: 1; min-width: 0; border: 1px solid #E0E0E0; border-radius: 2px; background: #F7F7F7; }
.jp-celula[data-modo='edicao'][data-escolhida='true'] .jp-entrada { border-color: #66BB6A; }
.jp-entrada .ide-codigo { background: transparent; }
.jp-entrada .ide-num { display: none; }
.jp-md { flex: 1; min-width: 0; padding: 2px 8px; line-height: 1.55; }
.jp-md h1 { font-size: 22px; margin: 6px 0; } .jp-md h2 { font-size: 18px; margin: 6px 0; }
.jp-md h3 { font-size: 15px; margin: 5px 0; } .jp-md p { margin: 5px 0; }
.jp-md ul, .jp-md ol { margin: 4px 0 4px 22px; } .jp-md ul { list-style: disc; } .jp-md ol { list-style: decimal; }
.jp-md code { background: #EEEEEE; padding: 0 4px; border-radius: 2px; font-family: 'Cascadia Code', ui-monospace, monospace; font-size: 12px; }
.jp-md-codigo { background: #F5F5F5; padding: 6px 8px; font-family: 'Cascadia Code', ui-monospace, monospace; font-size: 12px; }
.jp-md-vazio { color: #757575; font-style: italic; }
.jp-saidas { margin-top: 2px; }
.jp-saida { display: flex; gap: 6px; }
.jp-saida > :last-child { flex: 1; min-width: 0; }
.jp-saidas[data-velha='true'] .jp-saida > :last-child { opacity: .55; }
.jp-stdout, .jp-stderr, .jp-erro { margin: 0; padding: 4px 6px; white-space: pre-wrap; word-break: break-word;
  font-family: ui-monospace, 'Cascadia Code', Consolas, monospace; font-variant-ligatures: none; font-size: 12px; }
.jp-stderr { background: #FDECEA; color: #5D2B2B; }
.jp-erro { background: #FDECEA; color: #7F1D1D; }
.jp-tabela-caixa { overflow-x: auto; padding: 4px 0; }
.jp-tabela { border-collapse: collapse; font-size: 12px; font-variant-numeric: tabular-nums; }
.jp-tabela th, .jp-tabela td { padding: 4px 9px; text-align: right; border: 0; white-space: nowrap; color: #212121; }
.jp-tabela thead th { border-bottom: 1px solid #9E9E9E; font-weight: 700; }
.jp-tabela tbody th { font-weight: 700; }
.jp-tabela tbody tr:nth-child(odd) { background: #F5F5F5; }
.jp-tabela tbody tr:hover { background: #E3F2FD; }
.jp-tabela td:not(.jp-num) { text-align: left; }
.jp-dimensoes { margin: 4px 0 0; color: #424242; font-size: 12px; }
.jp-figura { max-width: 100%; height: auto; background: #FFFFFF; }
.jp-status { display: flex; gap: 16px; padding: 3px 10px; border-top: 1px solid #E0E0E0; background: #F5F5F5;
  font-size: 11px; color: #424242; }
.jp-aviso-reinicio { margin: 6px 0 6px 78px; padding: 8px 10px; background: #FFF8E1; border: 1px solid #FFE082; color: #5D4037; }
@media (max-width: 760px) {
  .jp-lateral { display: none; }
  .jp-prompt { flex-basis: 40px; font-size: 10px; }
  .jp-aviso-reinicio { margin-left: 44px; }
}
`;
